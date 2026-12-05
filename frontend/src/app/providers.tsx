'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { AuthProvider } from '@/features/auth/AuthProvider';
import { CompetitionProvider } from '@/features/competitions/CompetitionContext';
import { ErrorProvider } from '@/features/errors/ErrorProvider';

export function Providers({ children }: { children: ReactNode }) {
  const [client] = useState(() => new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, retry: 1 } } }));
  return (
    <QueryClientProvider client={client}>
      <AuthProvider>
        <ErrorProvider>
          <CompetitionProvider>{children}</CompetitionProvider>
        </ErrorProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}
