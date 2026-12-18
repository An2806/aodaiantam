'use client';

import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';

export function AuthRecoveryRedirect() {
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (pathname === '/admin/reset-password') return;
    const hash = window.location.hash || '';
    const params = new URLSearchParams(window.location.search);
    const code = params.get('code');

    if (hash.includes('type=recovery')) {
      router.replace(`/admin/reset-password${hash}`);
      return;
    }

    if (code && pathname === '/') {
      router.replace(`/admin/reset-password?code=${encodeURIComponent(code)}`);
    }
  }, [pathname, router]);

  return null;
}
