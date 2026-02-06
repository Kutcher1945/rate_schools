import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { i18n } from "./i18n-config";
import { match as matchLocale } from "@formatjs/intl-localematcher";
import Negotiator from "negotiator";

function getLocale(request: NextRequest): string {
  const negotiatorHeaders: Record<string, string> = {};
  request.headers.forEach((value, key) => (negotiatorHeaders[key] = value));

  const locales = [...i18n.locales];
  const languages = new Negotiator({ headers: negotiatorHeaders }).languages(
      locales
  );

  return matchLocale(languages, locales, i18n.defaultLocale);
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // === ВАЖНО: игнорируем статику ===
  const PUBLIC_FILE =
      /\.(?:svg|png|jpe?g|gif|webp|avif|ico|txt|xml|json|mp4|mp3)$/i;

  if (
      pathname.startsWith("/_next") ||
      pathname.startsWith("/api") ||
      PUBLIC_FILE.test(pathname)
  ) {
    return NextResponse.next();
  }

  const BASE = "/module-school-ranking";

  // Проверяем, начинается ли путь с BASE
  if (!pathname.startsWith(BASE)) {
    return NextResponse.next();
  }

  // Убираем BASE из pathname для дальнейшей обработки
  const pathWithoutBase = pathname.replace(BASE, "") || "/";

  // Проверяем, есть ли локаль в пути
  const pathnameHasLocale = i18n.locales.some(
      (locale) =>
          pathWithoutBase.startsWith(`/${locale}/`) ||
          pathWithoutBase === `/${locale}`
  );

  // === КЕЙС 1: ОТКРЫВАЮТ РУТ МОДУЛЯ (корневой путь) ===
  if (pathWithoutBase === "/" || pathWithoutBase === "") {
    const locale = getLocale(request);
    const url = request.nextUrl.clone();
    // Редиректим на sign-in, так как авторизация проверяется на клиенте
    // Если пользователь авторизован, он будет перенаправлен на dashboard
    url.pathname = `${BASE}/${locale}/sign-in`;
    return NextResponse.redirect(url);
  }

  // === КЕЙС 2: НЕТ ЛОКАЛИ В ПУТИ → добавляем ===
  if (!pathnameHasLocale) {
    const locale = getLocale(request);
    // Убеждаемся, что путь начинается с /
    const cleanPath = pathWithoutBase.startsWith("/") 
      ? pathWithoutBase 
      : `/${pathWithoutBase}`;
    
    // Формируем новый URL с локалью
    const newPath = `${BASE}/${locale}${cleanPath}`;
    const url = request.nextUrl.clone();
    url.pathname = newPath;
    // Используем redirect для изменения URL в браузере
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/module-school-ranking/:path*",
  ],
};
