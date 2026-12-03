'use client';

import React, { useState } from 'react';
import { usePathname } from 'next/navigation';
import { LanguageProvider } from '@/src/context/LanguageContext';
import { AuthProvider } from '@/src/context/AuthContext';
import Preloader from '@/src/components/Preloader';

export default function AppProviders({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  // Enable preloader only when initial entry is the home route; preserve across SPA navigation
  const [initialIsHome] = useState(() => pathname === '/');

  return (
    <LanguageProvider>
      <Preloader enabled={initialIsHome}>
        <AuthProvider>{children}</AuthProvider>
      </Preloader>
    </LanguageProvider>
  );
}
