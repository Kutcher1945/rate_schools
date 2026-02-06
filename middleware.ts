// middleware.ts
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { i18n } from "./i18n-config";
import { match as matchLocale } from "@formatjs/intl-localematcher";
import Negotiator from "negotiator";

const PUBLIC_FILE =
    /\.(?:svg|png|jpe?g|gif|webp|avif|ico|txt|xml|json|mp4|mp3)$/i;

// ВАЖНО: basePath в проде. В dev обычно пустой.
const BASE_PATH =
    (process.env.NEXT_PUBLIC_BASE_PATH || "/module-school-ranking").replace(
        /\/$/,
        ""
    );

function getLocale(request: NextRequest): string {
  const negotiatorHeaders: Record<string, string> = {};
  request.headers.forEach((value, key) => (negotiatorHeaders[key] = value));

  // @ts-expect-error locales readonly
  const locales: string[] = i18n.locales;

  const languages = new Negotiator({ headers: negotiatorHeaders }).languages(
      locales
  );

  return matchLocale(languages, locales, i18n.defaultLocale);
}

function stripBasePath(pathname: string) {
  if (!BASE_PATH || BASE_PATH === "/") return pathname;
  if (pathname === BASE_PATH) return "/";
  if (pathname.startsWith(BASE_PATH + "/")) return pathname.slice(BASE_PATH.length);
  return pathname;
}

function withBasePath(pathname: string) {
  if (!BASE_PATH || BASE_PATH === "/") return pathname;
  if (pathname === "/") return BASE_PATH + "/";
  return BASE_PATH + (pathname.startsWith("/") ? "" : "/") + pathname;
}

export function middleware(request: NextRequest) {
  const url = request.nextUrl.clone();
  const originalPathname = url.pathname;

  // пропускаем next internals + статику
  if (
      originalPathname.startsWith("/_next") ||
      originalPathname.startsWith("/api") ||
      originalPathname.startsWith("/favicon") ||
      originalPathname.startsWith("/static") ||
      originalPathname.startsWith("/assets") ||
      originalPathname.startsWith("/images") ||
      PUBLIC_FILE.test(originalPathname)
  ) {
    return NextResponse.next();
  }

  // pathname БЕЗ basePath — так мы принимаем решения одинаково в dev/prod
  const pathname = stripBasePath(originalPathname);

  const pathnameHasLocale = i18n.locales.some(
      (locale) => pathname === `/${locale}` || pathname.startsWith(`/${locale}/`)
  );

  // 1) Если пришли на корень модуля (/module-school-ranking/ или /) — оставляем URL,
  // но ВНУТРИ отдаём /{locale}/dashboard
  const isModuleRoot = pathname === "/" || pathname === "";
  if (isModuleRoot) {
    const locale = getLocale(request);
    url.pathname = withBasePath(`/${locale}/dashboard`);
    return NextResponse.rewrite(url);
  }

  // 2) Если локали нет — добавляем локаль ПОСЛЕ basePath
  // Пример: /module-school-ranking/dashboard -> /module-school-ranking/ru/dashboard
  if (!pathnameHasLocale) {
    const locale = getLocale(request);
    const target = `/${locale}${pathname.startsWith("/") ? "" : "/"}${pathname}`;
    url.pathname = withBasePath(target);
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|_next/webpack-hmr|favicon.ico|.*\\.(?:svg|png|jpe?g|gif|webp|avif|ico|txt|xml|json|mp4|mp3)).*)",
  ],
};
