import { NextRequest, NextResponse } from "next/server";
import { authService } from "@/services/auth.service";

// Конфигурация для динамического рендеринга API роута
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const { email, password } = await request.json();

    // Валидация входных данных
    if (!email || !password) {
      console.error("❌ Missing credentials:", {
        email: !!email,
        password: !!password,
      });
      return NextResponse.json(
        { error: "Email и пароль обязательны" },
        { status: 400 }
      );
    }

    console.log("🔐 Sign-in attempt for:", email);
    console.log("🌍 Environment info:", {
      NODE_ENV: process.env.NODE_ENV,
      VERCEL_URL: process.env.VERCEL_URL,
      NEXT_PUBLIC_AUTH_API_URL: process.env.NEXT_PUBLIC_AUTH_API_URL,
      hasCredentials: !!email && !!password,
    });

    // Используем реальный API для авторизации
    const result = await authService.login({ email, password });

    if (!result.success) {
      console.error("❌ Authentication failed:", result.error);
      console.error("❌ Full result:", result);
      return NextResponse.json(
        { error: result.error || "Неверные учетные данные" },
        { status: 401 }
      );
    }

    console.log(
      "✅ Authentication successful for user:",
      result.data!.user.email
    );

    // Создаем ответ с токеном
    const response = NextResponse.json({
      token: result.data!.token,
      user: result.data!.user,
    });

    // Сохраняем токен в httpOnly cookie для дополнительной безопасности
    response.cookies.set("auth_token", result.data!.token, {
      httpOnly: true,
      secure:
        process.env.NODE_ENV === "production" && process.env.VERCEL_URL
          ? true
          : false,
      sameSite: "lax",
      maxAge: 24 * 60 * 60, // 24 часа
      domain: process.env.NODE_ENV === "production" ? undefined : "localhost",
    });

    return response;
  } catch (error) {
    console.error("❌ Sign in error:", error);
    return NextResponse.json(
      { error: "Ошибка сервера. Попробуйте позже." },
      { status: 500 }
    );
  }
}
