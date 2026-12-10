import { Link, useNavigate, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  Menu, 
  X, 
  Music2, 
  LogOut, 
  User, 
  Settings,
  Bell,
  FileText,
  CreditCard,
  PlusCircle,
  LayoutDashboard,
  History,
  Users
} from 'lucide-react';
import { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { LanguageSwitcher } from './LanguageSwitcher';
import { useLanguage } from '@/contexts/LanguageContext';

export function Header() {
  const [isMenuOpen, setIsMenuOpen] = useState(true);
  const { t } = useLanguage();
  const [unreadCount, setUnreadCount] = useState(0);
  const { user, profile, isAdmin, isCollaborator, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const isActivePath = (path: string) => location.pathname === path || (path !== '/' && location.pathname.startsWith(`${path}/`));
  const mobileLinkClass = (path: string) => `mobile-menu-item${isActivePath(path) ? ' is-active' : ''}`;

  useEffect(() => {
    if (user) fetchUnreadCount();
  }, [user]);

  useEffect(() => {
    if (!isMenuOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsMenuOpen(false);
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', closeOnEscape);
    };
  }, [isMenuOpen]);

  const previousPath = useRef(location.pathname);

  useEffect(() => {
    // Keep the initial drawer open; close it only when the route actually changes.
    if (previousPath.current !== location.pathname) {
      previousPath.current = location.pathname;
      setIsMenuOpen(false);
    }
  }, [location.pathname]);

  useEffect(() => {
    const desktopNavigation = window.matchMedia('(min-width: 1024px)');
    const closeDrawerOnDesktop = () => {
      if (desktopNavigation.matches) setIsMenuOpen(false);
    };

    desktopNavigation.addEventListener('change', closeDrawerOnDesktop);
    closeDrawerOnDesktop();
    return () => desktopNavigation.removeEventListener('change', closeDrawerOnDesktop);
  }, []);

  const fetchUnreadCount = async () => {
    if (!user) return;
    try {
      const { count } = await supabase
        .from('notifications')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', user.id)
        .eq('is_read', false);
      
      setUnreadCount(count || 0);
    } catch (error) {
      console.error('Error fetching unread count:', error);
    }
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  const avatarUrl = profile?.avatar_url;

  return (
    <header className="fixed top-0 left-0 right-0 z-[100] border-b border-sidebar-border bg-sidebar text-sidebar-foreground shadow-md">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16 md:h-20">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2 group">
            <motion.div
              whileHover={{ rotate: 360 }}
              transition={{ duration: 0.5 }}
              className="w-10 h-10 rounded-md bg-primary flex items-center justify-center"
            >
              <Music2 className="w-5 h-5 text-primary-foreground" />
            </motion.div>
            <span className="font-display text-xl md:text-2xl font-bold text-white">
              PARTISOLFA
            </span>
          </Link>

          <div className="hidden md:block"><LanguageSwitcher /></div>

          {/* Desktop Navigation - Always show "Nossos Serviços" */}
          <nav className="hidden md:flex items-center gap-8">
            {!user && (
              <Link
                to="/"
                className="text-base text-sidebar-foreground/85 hover:text-sidebar-primary transition-colors py-2"
              >
                {t("Início")}
              </Link>
            )}
            <Link
              to="/servicos"
              className="text-base text-sidebar-foreground/85 hover:text-sidebar-primary transition-colors py-2"
            >
              {t("Nossos Serviços")}
            </Link>
            {!user && (
              <Link
                to="/termos-uso"
                className="text-base text-sidebar-foreground/85 hover:text-sidebar-primary transition-colors py-2"
              >
                {t("Termos")}
              </Link>
            )}
          </nav>


          {/* Auth Buttons */}
          <div className="hidden lg:flex items-center gap-4">
            {user ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="glass" className="gap-2 h-11 px-4">
                    <Avatar className="w-7 h-7">
                      <AvatarImage src={avatarUrl} alt={profile?.full_name} />
                      <AvatarFallback className="text-xs bg-primary/20 text-primary">
                        {profile?.full_name?.charAt(0)?.toUpperCase() || 'U'}
                      </AvatarFallback>
                    </Avatar>
                    <span className="max-w-[120px] truncate font-medium">
                      {profile?.full_name || 'Minha Conta'}
                    </span>
                    {unreadCount > 0 && (
                      <Badge variant="destructive" className="h-5 min-w-5 px-1.5 text-xs">
                        {unreadCount > 9 ? '9+' : unreadCount}
                      </Badge>
                    )}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-64 bg-card border-border">
                  <div className="px-4 py-3">
                    <p className="font-semibold text-base">{profile?.full_name}</p>
                    <p className="text-sm text-muted-foreground">{profile?.email}</p>
                    <p className="text-base text-primary font-bold mt-2">
                      {profile?.credits?.toFixed(1)} {t("créditos")}
                    </p>
                  </div>
                  <DropdownMenuSeparator className="bg-border" />
                  
                  <DropdownMenuItem asChild>
                    <Link to="/dashboard" className="cursor-pointer py-3 text-base">
                      <LayoutDashboard className="w-5 h-5 mr-3" />
                      {t("Painel")}
                    </Link>
                  </DropdownMenuItem>
                  
                  <DropdownMenuItem asChild>
                    <Link to="/servicos" className="cursor-pointer py-3 text-base">
                      <FileText className="w-5 h-5 mr-3" />
                      {t("Nossos Serviços")}
                    </Link>
                  </DropdownMenuItem>

                  <DropdownMenuItem asChild>
                    <Link to="/nova-solicitacao" className="cursor-pointer py-3 text-base">
                      <PlusCircle className="w-5 h-5 mr-3" />
                      {t("Nova Solicitação")}
                    </Link>
                  </DropdownMenuItem>

                  
                  <DropdownMenuItem asChild>
                    <Link to="/notificacoes" className="cursor-pointer py-3 text-base relative">
                      <Bell className="w-5 h-5 mr-3" />
                      Notificações
                      {unreadCount > 0 && (
                        <Badge variant="destructive" className="ml-auto h-5 min-w-5 px-1.5 text-xs">
                          {unreadCount > 9 ? '9+' : unreadCount}
                        </Badge>
                      )}
                    </Link>
                  </DropdownMenuItem>
                  
                  <DropdownMenuItem asChild>
                    <Link to="/solicitacoes" className="cursor-pointer py-3 text-base">
                      <History className="w-5 h-5 mr-3" />
                      {t("Solicitações Feitas")}
                    </Link>
                  </DropdownMenuItem>
                  
                  <DropdownMenuItem asChild>
                    <Link to="/deposito" className="cursor-pointer py-3 text-base">
                      <CreditCard className="w-5 h-5 mr-3" />
                      {t("Depositar Créditos")}
                    </Link>
                  </DropdownMenuItem>
                  
                  <DropdownMenuItem asChild>
                    <Link to="/perfil" className="cursor-pointer py-3 text-base">
                      <User className="w-5 h-5 mr-3" />
                      {t("Meu Perfil")}
                    </Link>
                  </DropdownMenuItem>
                  
                  {isAdmin && (
                    <>
                      <DropdownMenuSeparator className="bg-border" />
                      <DropdownMenuItem asChild>
                        <Link to="/admin" className="cursor-pointer py-3 text-base">
                          <Settings className="w-5 h-5 mr-3" />
                          {t("Administração")}
                        </Link>
                      </DropdownMenuItem>
                    </>
                  )}
                  
                  {isCollaborator && (
                    <>
                      <DropdownMenuSeparator className="bg-border" />
                      <DropdownMenuItem asChild>
                        <Link to="/colaborador" className="cursor-pointer py-3 text-base">
                          <Users className="w-5 h-5 mr-3" />
                          {t("Painel Colaborador")}
                        </Link>
                      </DropdownMenuItem>
                    </>
                  )}
                  
                  <DropdownMenuSeparator className="bg-border" />
                  <DropdownMenuItem 
                    onClick={handleSignOut}
                    className="cursor-pointer text-destructive focus:text-destructive py-3 text-base"
                  >
                    <LogOut className="w-5 h-5 mr-3" />
                    {t("Sair")}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <>
                <Button variant="ghost" size="lg" asChild>
                  <Link to="/login">{t("Entrar", "Connexion")}</Link>
                </Button>
                <Button variant="premium" size="lg" asChild>
                  <Link to="/registar">{t("Criar Conta", "Créer un compte")}</Link>
                </Button>
              </>
            )}
          </div>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            className="lg:hidden p-2.5 text-sidebar-foreground rounded-md border border-sidebar-foreground/30 bg-sidebar-accent hover:bg-sidebar-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:ring-offset-2 focus-visible:ring-offset-sidebar"
            aria-label={isMenuOpen ? 'Fechar menu' : 'Abrir menu'}
            aria-expanded={isMenuOpen}
          >
            {isMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {/* Global mobile menu overlay and drawer */}
        {isMenuOpen && (
          <>
            <button
              type="button"
              aria-label="Fechar menu e voltar à página"
              onClick={() => setIsMenuOpen(false)}
              className="mobile-menu-backdrop"
            />
            <aside
              className="mobile-menu-drawer"
              aria-label="Menu principal"
              aria-modal="true"
              role="dialog"
            >
              <div className="mobile-menu-heading">
                <Link to="/" onClick={() => setIsMenuOpen(false)} className="flex items-center gap-3 min-w-0">
                  <span className="mobile-menu-logo"><Music2 className="w-6 h-6" /></span>
                  <span className="font-bold text-xl tracking-tight">PARTISOLFA</span>
                </Link>
                <button
                  type="button"
                  onClick={() => setIsMenuOpen(false)}
                  aria-label={t("Fechar menu")}
                  className="mobile-menu-close"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="flex justify-center px-5 pt-4"><LanguageSwitcher /></div>
              <nav className="mobile-menu-nav" aria-label={t("Navegação principal", "Navigation principale")}>
                {!user && (
                  <>
                    <Link to="/" onClick={() => setIsMenuOpen(false)} className={mobileLinkClass('/')}>
                      <LayoutDashboard className="w-5 h-5" /> <span>{t("Início")}</span>
                    </Link>
                    <Link to="/servicos" onClick={() => setIsMenuOpen(false)} className={mobileLinkClass('/servicos')}>
                      <FileText className="w-5 h-5" /> <span>{t("Nossos Serviços")}</span>
                    </Link>
                    <Link to="/termos-uso" onClick={() => setIsMenuOpen(false)} className={mobileLinkClass('/termos-uso')}>
                      <FileText className="w-5 h-5" /> <span>{t("Termos")}</span>
                    </Link>
                  </>
                )}

                {user && (
                  <>
                    <div className="mobile-menu-profile">
                      <Avatar className="w-12 h-12 border-2 border-amber-400/70">
                        <AvatarImage src={avatarUrl} alt={profile?.full_name} />
                        <AvatarFallback className="bg-primary text-primary-foreground">
                          {profile?.full_name?.charAt(0)?.toUpperCase() || 'U'}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <p className="font-bold truncate">{profile?.full_name || 'Minha Conta'}</p>
                        <p className="text-sm font-semibold text-amber-300">{profile?.credits?.toFixed(1)} {t("créditos")}</p>
                      </div>
                    </div>

                    <Link to="/dashboard" onClick={() => setIsMenuOpen(false)} className={mobileLinkClass('/dashboard')}>
                      <LayoutDashboard className="w-5 h-5" /><span>{t("Painel")}</span>
                    </Link>
                    <Link to="/servicos" onClick={() => setIsMenuOpen(false)} className={mobileLinkClass('/servicos')}>
                      <FileText className="w-5 h-5" /><span>{t("Nossos Serviços")}</span>
                    </Link>
                    <Link to="/nova-solicitacao" onClick={() => setIsMenuOpen(false)} className={mobileLinkClass('/nova-solicitacao')}>
                      <PlusCircle className="w-5 h-5" /><span>{t("Nova Solicitação")}</span>
                    </Link>
                    <Link to="/notificacoes" onClick={() => setIsMenuOpen(false)} className={mobileLinkClass('/notificacoes')}>
                      <Bell className="w-5 h-5" /><span>{t("Notificações")}</span>
                      {unreadCount > 0 && <Badge variant="destructive" className="ml-auto">{unreadCount > 9 ? '9+' : unreadCount}</Badge>}
                    </Link>
                    <Link to="/solicitacoes" onClick={() => setIsMenuOpen(false)} className={mobileLinkClass('/solicitacoes')}>
                      <History className="w-5 h-5" /><span>{t("Solicitações Feitas")}</span>
                    </Link>
                    <Link to="/deposito" onClick={() => setIsMenuOpen(false)} className={mobileLinkClass('/deposito')}>
                      <CreditCard className="w-5 h-5" /><span>{t("Depositar Créditos")}</span>
                    </Link>
                    <Link to="/perfil" onClick={() => setIsMenuOpen(false)} className={mobileLinkClass('/perfil')}>
                      <User className="w-5 h-5" /><span>{t("Meu Perfil")}</span>
                    </Link>
                    {isAdmin && (
                      <Link to="/admin" onClick={() => setIsMenuOpen(false)} className={mobileLinkClass('/admin')}>
                        <Settings className="w-5 h-5" /><span>{t("Administração")}</span>
                      </Link>
                    )}
                    {isCollaborator && (
                      <Link to="/colaborador" onClick={() => setIsMenuOpen(false)} className={mobileLinkClass('/colaborador')}>
                        <Users className="w-5 h-5" /><span>{t("Painel Colaborador")}</span>
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={() => { void handleSignOut(); setIsMenuOpen(false); }}
                      className="mobile-menu-item mobile-menu-logout"
                    >
                      <LogOut className="w-5 h-5" /><span>{t("Sair")}</span>
                    </button>
                  </>
                )}

                {!user && (
                  <div className="grid grid-cols-1 gap-3 pt-4">
                    <Button variant="outline" size="lg" asChild className="w-full border-2">
                      <Link to="/login" onClick={() => setIsMenuOpen(false)}>{t("Entrar")}</Link>
                    </Button>
                    <Button variant="premium" size="lg" asChild className="w-full">
                      <Link to="/registar" onClick={() => setIsMenuOpen(false)}>{t("Criar Conta")}</Link>
                    </Button>
                  </div>
                )}
              </nav>
              <div className="mobile-menu-footer">PARTISOLFA · Serviços Musicais</div>
            </aside>
          </>
        )}
      </div>
    </header>
  );
}