// middleware.ts
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { i18n } from "./i18n-config";
import { match as matchLocale } from "@formatjs/intl-localematcher";
import Negotiator from "negotiator";

// В проде у тебя basePath = /module-school-ranking
// Берём из env, но даём дефолт (чтобы локально тоже работало).
const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || "/module-school-ranking";

function getLocale(request: NextRequest): string {
  const negotiatorHeaders: Record<string, string> = {};
  request.headers.forEach((value, key) => (negotiatorHeaders[key] = value));

  // @ts-expect-error locales are readonly
  const locales: string[] = i18n.locales;

  const languages = new Negotiator({ headers: negotiatorHeaders }).languages(locales);
  return matchLocale(languages, locales, i18n.defaultLocale);
}

function hasBasePath(pathname: string) {
  return pathname === BASE_PATH || pathname.startsWith(`${BASE_PATH}/`);
}

function stripBasePath(pathname: string) {
  if (!hasBasePath(pathname)) return pathname;
  const rest = pathname.slice(BASE_PATH.length);
  return rest === "" ? "/" : rest;
}

function withBasePath(pathname: string) {
  // pathname должен начинаться с /
  const p = pathname.startsWith("/") ? pathname : `/${pathname}`;
  return `${BASE_PATH}${p}`.replace(/\/{2,}/g, "/");
}

export function middleware(request: NextRequest) {
  const originalPathname = request.nextUrl.pathname;

  // pathname внутри приложения (без basePath)
  const pathname = stripBasePath(originalPathname);

  // --- Пропускаем статику/внутренности Next ---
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

  // Есть ли локаль в пути (/ru, /kz, и т.п.)
  const pathnameHasLocale = i18n.locales.some(
      (locale) => pathname === `/${locale}` || pathname.startsWith(`/${locale}/`)
  );

  // Защищённые роуты (проверяем по пути без локали/без basePath — достаточно includes)
  const protectedPaths = [
    "/admin",
    "/map",
    "/dashboard",
    "/schools",
    "/analytics",
    "/deficit",
    "/profile",
  ];
  const isProtectedRoute = protectedPaths.some((p) => pathname.includes(p));

  // --- 1) Корень модуля: /module-school-ranking или /module-school-ranking/ ---
  // Делаем REWRITE на /{locale}/dashboard, но URL в браузере оставляем корневой.
  if (pathname === "/") {
    const locale = getLocale(request);
    const url = request.nextUrl.clone();
    url.pathname = withBasePath(`/${locale}/dashboard`);
    return NextResponse.rewrite(url);
  }

  // --- 2) Если локали нет — добавляем её, но НЕ ДУБЛИРУЕМ basePath ---
  // Пример:
  // /module-school-ranking/dashboard -> redirect -> /module-school-ranking/ru/dashboard
  if (!pathnameHasLocale) {
    const locale = getLocale(request);
    const url = request.nextUrl.clone();
    url.pathname = withBasePath(`/${locale}${pathname}`);
    return NextResponse.redirect(url);
  }

  // --- 3) Protected routes: ты писал что проверку куков убираешь и всё решает клиент ---
  if (isProtectedRoute) {
    return NextResponse.next();
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    // Исключаем внутренности Next и статику
    "/((?!api|_next/static|_next/image|_next/webpack-hmr|favicon.ico|.*\\.(?:svg|png|jpe?g|gif|webp|avif|ico|txt|xml|json|mp4|mp3)).*)",
  ],
};
