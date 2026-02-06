// middleware.ts
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { i18n } from "./i18n-config";
import { match as matchLocale } from "@formatjs/intl-localematcher";
import Negotiator from "negotiator";

function getLocale(request: NextRequest): string {
  const negotiatorHeaders: Record<string, string> = {};
  request.headers.forEach((value, key) => (negotiatorHeaders[key] = value));

  // @ts-expect-error locales are readonly
  const locales: string[] = i18n.locales;

  const languages = new Negotiator({ headers: negotiatorHeaders }).languages(locales);
  return matchLocale(languages, locales, i18n.defaultLocale);
}

function joinPath(...parts: string[]) {
  return parts.join("/").replace(/\/{2,}/g, "/");
}

export function middleware(request: NextRequest) {
  const url = request.nextUrl.clone();

  // ВАЖНО: Next сам хранит basePath здесь (если он включён в next.config)
  const basePath = url.basePath || ""; // например "/module-school-ranking"
  const fullPath = url.pathname;       // например "/module-school-ranking" или "/module-school-ranking/dashboard"

  // appPath = путь ВНУТРИ приложения (без basePath)
  const appPath =
      basePath && fullPath.startsWith(basePath)
          ? fullPath.slice(basePath.length) || "/"
          : fullPath;

  // --- пропускаем статику/внутренности ---
  const PUBLIC_FILE = /\.(?:svg|png|jpe?g|gif|webp|avif|ico|txt|xml|json|mp4|mp3)$/i;

  if (
      appPath.startsWith("/_next") ||
      appPath.startsWith("/api") ||
      appPath.startsWith("/favicon") ||
      appPath.startsWith("/static") ||
      appPath.startsWith("/assets") ||
      appPath.startsWith("/images") ||
      PUBLIC_FILE.test(appPath)
  ) {
    return NextResponse.next();
  }

  const locale = getLocale(request);

  const pathnameHasLocale = i18n.locales.some(
      (l) => appPath === `/${l}` || appPath.startsWith(`/${l}/`)
  );

  // 1) Корень модуля:
  // /module-school-ranking  или /module-school-ranking/
  // -> REWRITE на /{locale}/dashboard (но URL в браузере останется корнем)
  if (appPath === "/") {
    url.pathname = joinPath(basePath, `/${locale}/dashboard`);
    return NextResponse.rewrite(url);
  }

  // 2) Если локали нет — редиректим, но аккуратно, без дубля basePath
  // /module-school-ranking/dashboard -> /module-school-ranking/ru/dashboard
  if (!pathnameHasLocale) {
    url.pathname = joinPath(basePath, `/${locale}${appPath}`);
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|_next/webpack-hmr|favicon.ico|.*\\.(?:svg|png|jpe?g|gif|webp|avif|ico|txt|xml|json|mp4|mp3)).*)",
  ],
};
