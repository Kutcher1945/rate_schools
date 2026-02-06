// middleware.ts

import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { i18n } from "./i18n-config";
import { match as matchLocale } from "@formatjs/intl-localematcher";
import Negotiator from "negotiator";

const BASE_PATH = "/module-school-ranking";

function getLocale(request: NextRequest): string {
  const negotiatorHeaders: Record<string, string> = {};
  request.headers.forEach((value, key) => (negotiatorHeaders[key] = value));

  // @ts-expect-error locales are readonly
  const locales: string[] = i18n.locales;

  const languages = new Negotiator({ headers: negotiatorHeaders }).languages(locales);
  return matchLocale(languages, locales, i18n.defaultLocale);
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const authToken = request.cookies.get("auth_token")?.value;

  if (process.env.NODE_ENV === "production") {
    console.log("Middleware debug:", {
      pathname,
      hasAuthToken: !!authToken,
      cookies: Object.fromEntries(
          request.cookies.getAll().map((c) => [c.name, c.value.substring(0, 10) + "..."])
      ),
      host: request.headers.get("host"),
      userAgent: request.headers.get("user-agent")?.substring(0, 50),
    });
  }

  const PUBLIC_FILE = /\.(?:svg|png|jpe?g|gif|webp|avif|ico|txt|xml|json|mp4|mp3)$/i;

  // пропускаем статику и next internals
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

  // работаем только внутри модуля (basePath), иначе не мешаем остальному порталу
  if (!pathname.startsWith(BASE_PATH)) {
    return NextResponse.next();
  }

  const locale = getLocale(request);

  // /module-school-ranking или /module-school-ranking/  -> (rewrite) /module-school-ranking/{locale}/dashboard
  const isModuleRoot = pathname === BASE_PATH || pathname === `${BASE_PATH}/`;
  if (isModuleRoot) {
    const url = request.nextUrl.clone();
    url.pathname = `${BASE_PATH}/${locale}/dashboard`;
    return NextResponse.rewrite(url);
  }

  // проверяем наличие локали УЖЕ С УЧЕТОМ basePath
  const pathnameAfterBase = pathname.slice(BASE_PATH.length) || "/";
  const hasLocale = i18n.locales.some(
      (l) => pathnameAfterBase === `/${l}` || pathnameAfterBase.startsWith(`/${l}/`)
  );

  // если локали нет: /module-school-ranking/dashboard -> редирект на /module-school-ranking/{locale}/dashboard
  if (!hasLocale) {
    const url = request.nextUrl.clone();
    url.pathname = `${BASE_PATH}/${locale}${pathnameAfterBase.startsWith("/") ? "" : "/"}${pathnameAfterBase}`;
    return NextResponse.redirect(url);
  }

  // protected routes (проверяем по пути без basePath и без локали)
  const withoutLocale = pathnameAfterBase.replace(/^\/(ru|en|kz)(\/|$)/, "/");
  const protectedPaths = [
    "/admin",
    "/map",
    "/dashboard",
    "/schools",
    "/analytics",
    "/deficit",
    "/profile",
    "/schools/passport",
  ];
  const isProtectedRoute = protectedPaths.some((p) => withoutLocale.startsWith(p));

  if (isProtectedRoute) {
    return NextResponse.next();
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|_next/webpack-hmr|favicon.ico|.*\\.(?:svg|png|jpe?g|gif|webp|avif|ico|txt|xml|json|mp4|mp3)).*)",
  ],
};
