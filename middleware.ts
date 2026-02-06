// middleware.ts
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { i18n } from "./i18n-config";
import { match as matchLocale } from "@formatjs/intl-localematcher";
import Negotiator from "negotiator";

/**
 * ВАЖНО:
 * В проде у тебя Next работает с basePath "/module-school-ranking".
 * Middleware видит pathname УЖЕ с basePath, поэтому i18n-логика должна
 * работать с "внутренним" путём (без basePath), иначе появляются дубли:
 * /module-school-ranking/module-school-ranking/... или /ru/... без basePath.
 */
const BASE_PATH = process.env.NODE_ENV === "production" ? "/module-school-ranking" : "";

function getLocale(request: NextRequest): string {
  const negotiatorHeaders: Record<string, string> = {};
  request.headers.forEach((value, key) => (negotiatorHeaders[key] = value));

  // @ts-expect-error locales are readonly
  const locales: string[] = i18n.locales;

  const languages = new Negotiator({ headers: negotiatorHeaders }).languages(locales);
  return matchLocale(languages, locales, i18n.defaultLocale);
}

function stripBasePath(pathname: string): string {
  if (!BASE_PATH) return pathname;

  // ровно "/module-school-ranking" или "/module-school-ranking/..."
  if (pathname === BASE_PATH) return "/";
  if (pathname.startsWith(BASE_PATH + "/")) return pathname.slice(BASE_PATH.length) || "/";

  // если пришёл вообще не наш basePath — оставляем как есть
  return pathname;
}

function withBasePath(pathname: string): string {
  if (!BASE_PATH) return pathname;
  if (pathname === "/") return BASE_PATH;
  return `${BASE_PATH}${pathname.startsWith("/") ? "" : "/"}${pathname}`;
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // --- пропускаем статику/внутренности ---
  const PUBLIC_FILE = /\.(?:svg|png|jpe?g|gif|webp|avif|ico|txt|xml|json|mp4|mp3)$/i;

  if (
      pathname.startsWith("/_next") ||
      pathname.startsWith("/api") ||
      pathname.startsWith("/favicon") ||
      pathname.startsWith("/static") ||
      pathname.startsWith("/assets") ||
      pathname.startsWith("/images") ||
      PUBLIC_FILE.test(pathname)
  ) {
    return NextResponse.next();
  }

  // --- работаем с "внутренним" путём (без basePath) ---
  const innerPath = stripBasePath(pathname);

  // если запрос вообще не к нашему basePath в проде — не трогаем
  if (BASE_PATH && !pathname.startsWith(BASE_PATH)) {
    return NextResponse.next();
  }

  const locale = getLocale(request);

  const pathnameHasLocale = i18n.locales.some(
      (loc) => innerPath === `/${loc}` || innerPath.startsWith(`/${loc}/`)
  );

  // --- корень модуля: /module-school-ranking или /module-school-ranking/ ---
  // Делаем REWRITE (а не redirect), чтобы URL в iframe оставался красивым:
  // /module-school-ranking/  -> (внутри) /module-school-ranking/ru/dashboard
  const isModuleRoot =
      innerPath === "/" || innerPath === "" || innerPath === "/";

  if (isModuleRoot) {
    const url = request.nextUrl.clone();
    url.pathname = withBasePath(`/${locale}/dashboard`);
    return NextResponse.rewrite(url);
  }

  // --- если нет локали, добавляем (НО правильно, внутри basePath) ---
  if (!pathnameHasLocale) {
    const url = request.nextUrl.clone();
    // innerPath уже начинается с "/"
    url.pathname = withBasePath(`/${locale}${innerPath}`);
    return NextResponse.redirect(url);
  }

  // --- protected routes: проверку auth ты делаешь на клиенте, тут пропускаем ---
  return NextResponse.next();
}

export const config = {
  matcher: [
    // матчим всё кроме внутренних next/api/static файлов
    "/((?!api|_next/static|_next/image|_next/webpack-hmr|favicon.ico|.*\\.(?:svg|png|jpe?g|gif|webp|avif|ico|txt|xml|json|mp4|mp3)).*)",
  ],
};
