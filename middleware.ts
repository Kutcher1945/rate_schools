// middleware.ts
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { i18n } from "./i18n-config";
import { match as matchLocale } from "@formatjs/intl-localematcher";
import Negotiator from "negotiator";

/**
 * ВАЖНО: basePath модуля (тот же что в next.config.ts)
 * Лучше держать одинаковым везде.
 */
const BASE_PATH = "/module-school-ranking";

/** Нормализуем basePath (без trailing slash) */
function normalizeBasePath(p: string) {
  if (!p) return "";
  if (p === "/") return "";
  return p.endsWith("/") ? p.slice(0, -1) : p;
}

const basePath = normalizeBasePath(BASE_PATH);

/** Возвращает pathname без basePath: "/module/.../x" -> "/x" */
function stripBasePath(pathname: string) {
  if (!basePath) return pathname || "/";
  if (pathname === basePath) return "/";
  if (pathname.startsWith(basePath + "/")) return pathname.slice(basePath.length) || "/";
  return pathname || "/";
}

/** Добавляет basePath обратно: "/ru/dashboard" -> "/module.../ru/dashboard" */
function withBasePath(pathname: string) {
  if (!basePath) return pathname;
  if (!pathname.startsWith("/")) pathname = "/" + pathname;
  return (basePath + pathname).replace(/\/{2,}/g, "/");
}

function getLocale(request: NextRequest): string {
  const negotiatorHeaders: Record<string, string> = {};
  request.headers.forEach((value, key) => (negotiatorHeaders[key] = value));

  // @ts-expect-error locales are readonly
  const locales: string[] = i18n.locales;

  const languages = new Negotiator({ headers: negotiatorHeaders }).languages(locales);
  return matchLocale(languages, locales, i18n.defaultLocale);
}

export function middleware(request: NextRequest) {
  const originalPathname = request.nextUrl.pathname; // может быть с basePath
  const pathname = stripBasePath(originalPathname);  // ВСЯ логика дальше — по пути внутри модуля

  // public/static файлы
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

  const locale = getLocale(request);

  // Есть ли локаль в path внутри модуля
  const pathnameHasLocale = i18n.locales.some(
      (l) => pathname === `/${l}` || pathname.startsWith(`/${l}/`)
  );

  /**
   * 1) Корень модуля:
   *    /module-school-ranking  или /module-school-ranking/
   *    -> rewrite на /module-school-ranking/{locale}/dashboard
   *    но URL в браузере останется /module-school-ranking
   */
  if (pathname === "/") {
    const url = request.nextUrl.clone();
    url.pathname = withBasePath(`/${locale}/dashboard`);
    return NextResponse.rewrite(url);
  }

  /**
   * 2) Если пришли без локали внутри модуля (например /dashboard),
   *    то делаем редирект на /{locale}/... ВАЖНО: с basePath
   */
  if (!pathnameHasLocale) {
    const url = request.nextUrl.clone();
    url.pathname = withBasePath(`/${locale}${pathname}`);
    return NextResponse.redirect(url);
  }

  // Остальное — пропускаем
  return NextResponse.next();
}

/**
 * matcher должен матчить и корень домена тоже, но middleware будет работать корректно,
 * потому что мы "stripBasePath" и дальше логика только внутри модуля.
 */
export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|_next/webpack-hmr|favicon.ico|.*\\.(?:svg|png|jpe?g|gif|webp|avif|ico|txt|xml|json|mp4|mp3)).*)",
  ],
};
