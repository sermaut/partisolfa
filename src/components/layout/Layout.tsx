import { ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { Header } from './Header';
import { Footer } from './Footer';
import { AppSidebar } from './AppSidebar';
import { useAuth } from '@/contexts/AuthContext';

interface LayoutProps {
  children: ReactNode;
  showFooter?: boolean;
}

const visualRefreshRoutes = new Set([
  '/servicos',
  '/nova-solicitacao',
  '/solicitacoes',
  '/deposito',
  '/perfil',
  '/admin/tarefas',
  '/admin/avaliacoes',
  '/admin/depositos',
  '/admin/usuarios',
  '/admin/referrals',
  '/admin/colaboradores',
  '/admin/levantamentos',
]);

export function Layout({ children, showFooter = true }: LayoutProps) {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const useVisualRefresh = visualRefreshRoutes.has(pathname);

  return (
    <div className={`min-h-screen flex flex-col bg-background ${useVisualRefresh ? 'visual-refresh' : ''}`}>
      <Header />
      <div className="flex flex-1 pt-16 md:pt-20">
        {user && <AppSidebar />}
        <div className="app-main-content flex min-w-0 flex-1 flex-col">
          <main className="min-w-0 flex-1 bg-background">
            {children}
          </main>
          {showFooter && <Footer />}
        </div>
      </div>
    </div>
  );
}
