// middleware.ts
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { i18n } from "./i18n-config";
import { match as matchLocale } from "@formatjs/intl-localematcher";
import Negotiator from "negotiator";

/**
 * ВАЖНО:
 * В проде у тебя включен next.config basePath = "/module-school-ranking"
 * Middleware получает pathname уже С basePath.
 * Поэтому мы:
 * 1) аккуратно "снимаем" basePath -> получаем appPath
 * 2) применяем i18n-логику к appPath
 * 3) перед ответом добавляем basePath обратно
 */
const BASE_PATH = "/module-school-ranking"; // фиксируем как в next.config.ts

function normalizePath(p: string) {
  if (!p) return "/";
  return p.startsWith("/") ? p : `/${p}`;
}

function stripBasePath(pathname: string) {
  const bp = BASE_PATH.replace(/\/$/, "");
  const pn = normalizePath(pathname);

  if (bp && (pn === bp || pn.startsWith(bp + "/"))) {
    const rest = pn.slice(bp.length);
    return rest === "" ? "/" : rest;
  }
  return pn; // если basePath нет — вернём как есть
}

function withBasePath(appPath: string) {
  const bp = BASE_PATH.replace(/\/$/, "");
  const ap = normalizePath(appPath);
  if (!bp) return ap;
  return ap === "/" ? `${bp}/` : `${bp}${ap}`;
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
  const url = request.nextUrl.clone();

  // pathname ВКЛЮЧАЕТ basePath в проде
  const fullPathname = url.pathname;               // например: /module-school-ranking/dashboard
  const appPathname = stripBasePath(fullPathname); // например: /dashboard

  // Пропуск внутренних/статики (учитываем и basePath, и appPath)
  const PUBLIC_FILE =
      /\.(?:svg|png|jpe?g|gif|webp|avif|ico|txt|xml|json|mp4|mp3)$/i;

  const isInternal =
      appPathname.startsWith("/_next") ||
      appPathname.startsWith("/api") ||
      appPathname.startsWith("/favicon") ||
      appPathname.startsWith("/static") ||
      appPathname.startsWith("/assets") ||
      appPathname.startsWith("/images") ||
      PUBLIC_FILE.test(appPathname);

  if (isInternal) {
    return NextResponse.next();
  }

  const locale = getLocale(request);

  const pathnameHasLocale = i18n.locales.some(
      (l) => appPathname === `/${l}` || appPathname.startsWith(`/${l}/`)
  );

  // --- 1) Корень модуля: /module-school-ranking/  (внутри appPath это "/")
  // Делает REWRITE на /{locale}/dashboard, но URL остаётся /module-school-ranking/
  if (appPathname === "/" || appPathname === "") {
    url.pathname = withBasePath(`/${locale}/dashboard`);
    return NextResponse.rewrite(url);
  }

  // --- 2) Если пользователь зашёл на /dashboard без локали — тоже не делаем "кривые" редиректы
  // Лучше сразу перенаправить на /{locale}/dashboard под basePath
  if (appPathname === "/dashboard" || appPathname.startsWith("/dashboard/")) {
    url.pathname = withBasePath(`/${locale}${appPathname}`);
    return NextResponse.redirect(url);
  }

  // --- 3) Если в пути нет локали — добавляем локаль, но НЕ дублируем basePath
  if (!pathnameHasLocale) {
    url.pathname = withBasePath(`/${locale}${appPathname}`);
    return NextResponse.redirect(url);
  }

  // --- 4) Остальное пропускаем
  return NextResponse.next();
}

export const config = {
  matcher: [
    // исключаем _next и статику
    "/((?!api|_next/static|_next/image|_next/webpack-hmr|favicon.ico|.*\\.(?:svg|png|jpe?g|gif|webp|avif|ico|txt|xml|json|mp4|mp3)).*)",
  ],
};
