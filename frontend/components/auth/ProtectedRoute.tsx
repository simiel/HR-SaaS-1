'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/auth-store';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requirePlatform?: boolean;
  requireRoles?: string[];
}

export default function ProtectedRoute({
  children,
  requirePlatform = false,
  requireRoles = [],
}: ProtectedRouteProps) {
  const router = useRouter();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const isPlatformUser = useAuthStore((state) => state.isPlatformUser);
  const hasRole = useAuthStore((state) => state.hasRole);

  useEffect(() => {
    if (!isAuthenticated()) {
      router.push(requirePlatform ? '/platform/login' : '/login');
      return;
    }

    if (requirePlatform && !isPlatformUser()) {
      router.push('/dashboard');
      return;
    }

    if (requireRoles.length > 0) {
      const hasRequiredRole = requireRoles.some((role) => hasRole(role));
      if (!hasRequiredRole) {
        router.push('/dashboard');
        return;
      }
    }
  }, [isAuthenticated, isPlatformUser, requirePlatform, requireRoles, router, hasRole]);

  if (!isAuthenticated()) {
    return null;
  }

  if (requirePlatform && !isPlatformUser()) {
    return null;
  }

  if (requireRoles.length > 0) {
    const hasRequiredRole = requireRoles.some((role) => hasRole(role));
    if (!hasRequiredRole) {
      return null;
    }
  }

  return <>{children}</>;
}

