"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "../../contexts/auth-context"; // поправь путь под свой проект

type WithAuthOptions = {
  redirectTo?: string;
};

export function withAuth<P extends object>(
    WrappedComponent: React.ComponentType<P>,
    options: WithAuthOptions = {}
) {
  const { redirectTo = "/module-school-ranking/ru/sign-in" } = options;

  const ComponentWithAuth: React.FC<P> = (props) => {
    const auth = useAuth() as any; // чтобы не падать из-за отсутствующих полей
    const router = useRouter();

    const isAuthenticated: boolean = !!auth?.isAuthenticated;

    // поддержим разные варианты названий загрузки, если они есть
    const loading: boolean =
        !!auth?.loading || !!auth?.isLoading || !!auth?.isAuthLoading || false;

    useEffect(() => {
      // если загрузки нет вообще в контексте — считаем что "не грузится"
      if (!loading && !isAuthenticated) {
        router.replace(redirectTo);
      }
    }, [loading, isAuthenticated, router]);

    if (loading) return <div>Loading...</div>;
    if (!isAuthenticated) return null;

    return <WrappedComponent {...props} />;
  };

  ComponentWithAuth.displayName = `withAuth(${
      WrappedComponent.displayName || WrappedComponent.name || "Component"
  })`;

  return ComponentWithAuth;
}
