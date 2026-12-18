import { StrictMode, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { I18nextProvider } from 'react-i18next';
import { AppError } from '@woodcraft/shared-services';
import { i18n } from '@/services/i18n';
import { useAuth } from '@/stores/auth';
import { AppRouter } from '@/routes/AppRouter';
import { Toaster } from '@/components/ui';
import './styles/index.css';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: true,
      retry: (count, error) => !(error instanceof AppError && ['FORBIDDEN', 'NOT_FOUND', 'AUTH'].includes(error.code)) && count < 2,
    },
  },
});

function App() {
  const init = useAuth((s) => s.init);
  const status = useAuth((s) => s.status);
  useEffect(() => init(), [init]);
  // Never show one user's cached data to the next user on a shared device.
  useEffect(() => {
    if (status === 'signed-out') queryClient.clear();
  }, [status]);
  return (
    <>
      <AppRouter />
      <Toaster />
    </>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <I18nextProvider i18n={i18n}>
      <QueryClientProvider client={queryClient}>
        <App />
      </QueryClientProvider>
    </I18nextProvider>
  </StrictMode>,
);
