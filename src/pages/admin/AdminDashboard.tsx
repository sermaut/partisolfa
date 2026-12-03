import { useLanguage } from '@/contexts/LanguageContext';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  LayoutDashboard,
  ClipboardList,
  CreditCard,
  Users,
  ArrowRight,
  Clock,
  CheckCircle,
  AlertCircle,
  Gift,
  UserCog,
  Wallet,
  MessageSquare
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Layout } from '@/components/layout/Layout';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface Stats {
  pendingTasks: number;
  inProgressTasks: number;
  completedTasks: number;
  pendingDeposits: number;
  totalUsers: number;
  totalReferrals: number;
  awardedReferrals: number;
  totalCollaborators: number;
  pendingWithdrawals: number;
}

export default function AdminDashboard() {
  const { t } = useLanguage();
  const { user, isAdmin, isLoading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [stats, setStats] = useState<Stats>({
    pendingTasks: 0,
    inProgressTasks: 0,
    completedTasks: 0,
    pendingDeposits: 0,
    totalUsers: 0,
    totalReferrals: 0,
    awardedReferrals: 0,
    totalCollaborators: 0,
    pendingWithdrawals: 0,
  });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!authLoading) {
      if (!user) {
        navigate('/login');
        return;
      }
      if (!isAdmin) {
        toast({
          title: 'Acesso negado',
          description: 'Você não tem permissão para aceder a esta área.',
          variant: 'destructive',
        });
        navigate('/dashboard');
        return;
      }
      fetchStats();
    }
  }, [user, isAdmin, authLoading, navigate, toast]);

  const fetchStats = async () => {
    try {
      // Fetch pending tasks count
      const { count: pendingTasks } = await supabase
        .from('tasks')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'pending');

      // Fetch in progress tasks count
      const { count: inProgressTasks } = await supabase
        .from('tasks')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'in_progress');

      // Fetch completed tasks count
      const { count: completedTasks } = await supabase
        .from('tasks')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'completed');

      // Fetch pending deposits count
      const { count: pendingDeposits } = await supabase
        .from('deposits')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'pending');

      // Fetch total users count
      const { count: totalUsers } = await supabase
        .from('profiles')
        .select('*', { count: 'exact', head: true });

      // Fetch total referrals count
      const { count: totalReferrals } = await supabase
        .from('referrals')
        .select('*', { count: 'exact', head: true });

      // Fetch awarded referrals count
      const { count: awardedReferrals } = await supabase
        .from('referrals')
        .select('*', { count: 'exact', head: true })
        .eq('bonus_awarded', true);

      // Fetch total collaborators count
      const { count: totalCollaborators } = await supabase
        .from('user_roles')
        .select('*', { count: 'exact', head: true })
        .eq('role', 'collaborator');

      // Fetch pending withdrawals count
      const { count: pendingWithdrawals } = await supabase
        .from('collaborator_withdrawals')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'pending');

      setStats({
        pendingTasks: pendingTasks || 0,
        inProgressTasks: inProgressTasks || 0,
        completedTasks: completedTasks || 0,
        pendingDeposits: pendingDeposits || 0,
        totalUsers: totalUsers || 0,
        totalReferrals: totalReferrals || 0,
        awardedReferrals: awardedReferrals || 0,
        totalCollaborators: totalCollaborators || 0,
        pendingWithdrawals: pendingWithdrawals || 0,
      });
    } catch (error) {
      console.error('Error fetching stats:', error);
    } finally {
      setIsLoading(false);
    }
  };

  if (authLoading || isLoading) {
    return (
      <Layout showFooter={false}>
        <div className="min-h-[80vh] flex items-center justify-center">
          <div className="music-wave">
            <span></span>
            <span></span>
            <span></span>
            <span></span>
            <span></span>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout showFooter={false}>
      <div className="container mx-auto px-4 py-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div className="flex items-center gap-3 mb-8">
            <div className="w-12 h-12 rounded-xl bg-primary/20 flex items-center justify-center">
              <LayoutDashboard className="w-6 h-6 text-primary" />
            </div>
            <div>
              <h1 className="font-display text-3xl font-bold">
                {t("Painel")} <span className="text-gradient-gold">{t("Administrativo")}</span>
              </h1>
              <p className="text-muted-foreground">{t("Gerencie solicitações, depósitos e usuários")}</p>
            </div>
          </div>

          {/* Stats Cards */}
          <div className="admin-dashboard-stats-grid grid gap-3 sm:gap-4 mb-8">
            <div className="metric-card metric-card--orange p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="w-10 h-10 rounded-md bg-primary-foreground/15 flex items-center justify-center">
                  <Clock className="w-5 h-5 text-primary-foreground" />
                </div>
                <span className="text-3xl font-display font-bold">{stats.pendingTasks}</span>
              </div>
              <p className="text-sm text-primary-foreground/85">{t("Tarefas Pendentes")}</p>
            </div>

            <div className="metric-card metric-card--blue p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="w-10 h-10 rounded-md bg-primary-foreground/15 flex items-center justify-center">
                  <AlertCircle className="w-5 h-5 text-primary-foreground" />
                </div>
                <span className="text-3xl font-display font-bold">{stats.inProgressTasks}</span>
              </div>
              <p className="text-sm text-primary-foreground/85">{t("Em Progresso")}</p>
            </div>

            <div className="metric-card metric-card--green p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="w-10 h-10 rounded-md bg-success-foreground/15 flex items-center justify-center">
                  <CheckCircle className="w-5 h-5 text-success-foreground" />
                </div>
                <span className="text-3xl font-display font-bold">{stats.completedTasks}</span>
              </div>
              <p className="text-sm text-success-foreground/85">{t("Concluídas")}</p>
            </div>

            <div className="metric-card metric-card--violet p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="w-10 h-10 rounded-md bg-report-foreground/15 flex items-center justify-center">
                  <CreditCard className="w-5 h-5 text-report-foreground" />
                </div>
                <span className="text-3xl font-display font-bold">{stats.pendingDeposits}</span>
              </div>
              <p className="text-sm text-report-foreground/85">{t("Depósitos Pendentes")}</p>
            </div>
          </div>

          {/* Quick Links */}
          <Link to="/admin/avaliacoes" className="brand-card brand-card--violet p-5 mb-5 flex items-center justify-between hover:border-primary/50"><span className="flex items-center gap-3"><MessageSquare className="text-report-foreground" /><span><strong>{t("Avaliações dos clientes")}</strong><span className="brand-card-muted block text-sm">{t("Gerir comentários e satisfação")}</span></span></span><ArrowRight className="text-report-foreground" /></Link>
          <div className="admin-dashboard-actions grid gap-4">
            <Link
              to="/admin/tarefas"
              className="brand-card brand-card--blue p-6 hover:border-primary/50 transition-colors group"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="brand-card-icon w-12 h-12 rounded-md flex items-center justify-center group-hover:bg-primary-foreground/20 transition-colors">
                    <ClipboardList className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-semibold">{t("Gerir Tarefas")}</h3>
                    <p className="brand-card-muted text-sm">
                      {t("Ver e processar solicitações")}
                    </p>
                  </div>
                </div>
                <ArrowRight className="w-5 h-5 brand-card-muted transition-colors" />
              </div>
            </Link>

            <Link
              to="/admin/depositos"
              className="brand-card brand-card--orange p-6 hover:border-primary/50 transition-colors group"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="brand-card-icon w-12 h-12 rounded-md flex items-center justify-center group-hover:bg-primary-foreground/20 transition-colors">
                    <CreditCard className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-semibold">{t("Gerir Depósitos")}</h3>
                    <p className="brand-card-muted text-sm">
                      {t("Aprovar pedidos de depósito")}
                    </p>
                  </div>
                </div>
                <ArrowRight className="w-5 h-5 brand-card-muted transition-colors" />
              </div>
            </Link>

            <Link
              to="/admin/usuarios"
              className="brand-card brand-card--green p-6 hover:border-primary/50 transition-colors group"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="brand-card-icon w-12 h-12 rounded-md flex items-center justify-center group-hover:bg-primary-foreground/20 transition-colors">
                    <Users className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-semibold">{t("Usuários")}</h3>
                    <p className="brand-card-muted text-sm">
                      {stats.totalUsers} usuários registados
                    </p>
                  </div>
                </div>
                <ArrowRight className="w-5 h-5 brand-card-muted transition-colors" />
              </div>
            </Link>

            <Link
              to="/admin/referrals"
              className="brand-card brand-card--violet p-6 hover:border-primary/50 transition-colors group"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="brand-card-icon w-12 h-12 rounded-md flex items-center justify-center group-hover:bg-primary-foreground/20 transition-colors">
                    <Gift className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-semibold">{t("Referências")}</h3>
                    <p className="brand-card-muted text-sm">
                      {stats.awardedReferrals}/{stats.totalReferrals} com bónus
                    </p>
                  </div>
                </div>
                <ArrowRight className="w-5 h-5 brand-card-muted transition-colors" />
              </div>
            </Link>

            <Link
              to="/admin/colaboradores"
              className="brand-card brand-card--cyan rounded-xl p-6 hover:border-primary/50 transition-colors group"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="brand-card-icon w-12 h-12 rounded-md flex items-center justify-center group-hover:bg-primary-foreground/20 transition-colors">
                    <UserCog className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-semibold">{t("Colaboradores")}</h3>
                    <p className="brand-card-muted text-sm">
                      {stats.totalCollaborators} colaborador{stats.totalCollaborators !== 1 ? 'es' : ''}
                    </p>
                  </div>
                </div>
                <ArrowRight className="w-5 h-5 brand-card-muted transition-colors" />
              </div>
            </Link>

            <Link
              to="/admin/levantamentos"
              className="brand-card brand-card--orange rounded-xl p-6 hover:border-primary/50 transition-colors group"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="brand-card-icon w-12 h-12 rounded-md flex items-center justify-center group-hover:bg-primary-foreground/20 transition-colors">
                    <Wallet className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-semibold">{t("Levantamentos")}</h3>
                    <p className="brand-card-muted text-sm">
                      {stats.pendingWithdrawals} pendente{stats.pendingWithdrawals !== 1 ? 's' : ''}
                    </p>
                  </div>
                </div>
                <ArrowRight className="w-5 h-5 brand-card-muted transition-colors" />
              </div>
            </Link>
          </div>
        </motion.div>
      </div>
    </Layout>
  );
}
