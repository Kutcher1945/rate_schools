"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from '@/contexts/auth-context';
type WithAuthOptions = {
  redirectTo?: string;
};

export function withAuth<P extends object>(
    WrappedComponent: React.ComponentType<P>,
    options: WithAuthOptions = {}
) {
  const { redirectTo = "/module-school-ranking/ru/sign-in" } = options;

  const ComponentWithAuth: React.FC<P> = (props) => {
    const { isAuthenticated, loading } = useAuth();
    const router = useRouter();

    useEffect(() => {
      if (!loading && !isAuthenticated) {
        router.replace(redirectTo);
      }
    }, [loading, isAuthenticated, router]);

    if (loading) return <div>Loading...</div>;
    if (!isAuthenticated) return null; // чтобы не мигало содержимое

    return <WrappedComponent {...props} />;
  };

  ComponentWithAuth.displayName = `withAuth(${
      WrappedComponent.displayName || WrappedComponent.name || "Component"
  })`;

  return ComponentWithAuth;
}
