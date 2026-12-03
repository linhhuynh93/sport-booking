import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StrictMode, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './auth/AuthProvider';
import { MetaProvider } from './hooks/useMeta';
import { ConfirmProvider } from './ui/Confirm';
import { ToastProvider } from './ui/Toast';
import '@fontsource/inter-tight/400.css';
import '@fontsource/inter-tight/500.css';
import '@fontsource/inter-tight/600.css';
import '@fontsource/inter-tight/700.css';
import '@fontsource/oswald/500.css';
import '@fontsource/oswald/600.css';
import '@fontsource/oswald/700.css';
import './styles/global.css';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 15_000, refetchOnWindowFocus: true, retry: 1 },
  },
});

/** Khởi động 1 site với đủ provider dùng chung */
export function renderSite(app: ReactNode, basename = '/'): void {
  const container = document.getElementById('root');
  if (!container) throw new Error('Thiếu #root trong index.html');
  createRoot(container).render(
    <StrictMode>
      <QueryClientProvider client={queryClient}>
        <ToastProvider>
          <MetaProvider>
            <AuthProvider>
              <ConfirmProvider>
                <BrowserRouter basename={basename}>{app}</BrowserRouter>
              </ConfirmProvider>
            </AuthProvider>
          </MetaProvider>
        </ToastProvider>
      </QueryClientProvider>
    </StrictMode>,
  );
}
