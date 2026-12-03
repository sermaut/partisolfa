import { useLanguage } from '@/contexts/LanguageContext';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  Plus, 
  CreditCard, 
  Clock, 
  CheckCircle, 
  FileMusic,
  Wallet,
  History,
  Bell,
  TrendingUp,
  ArrowUpRight,
  PieChart,
  BarChart3,
  Gift,
  Users
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Layout } from '@/components/layout/Layout';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { UsageChart } from '@/components/dashboard/UsageChart';
import { ServiceDistributionChart } from '@/components/dashboard/ServiceDistributionChart';
import { StatusDistributionChart } from '@/components/dashboard/StatusDistributionChart';

interface Task {
  id: string;
  title: string;
  service_type: string;
  status: string;
  created_at: string;
  credits_used: number;
}

interface Notification {
  id: string;
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
}


export default function Dashboard() {
  const { t } = useLanguage();
  const { user, profile, isLoading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [allTasks, setAllTasks] = useState<Task[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [totalCreditsUsed, setTotalCreditsUsed] = useState(0);
  const [referralStats, setReferralStats] = useState({ total: 0, awarded: 0, bonusCredits: 0 });

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/login');
      return;
    }

    if (user) {
      fetchData();
    }
  }, [user, authLoading, navigate]);

  const fetchData = async () => {
    try {
      // Fetch all tasks for statistics
      const { data: allTasksData, error: allTasksError } = await supabase
        .from('tasks')
        .select('*')
        .order('created_at', { ascending: false });

      if (allTasksError) throw allTasksError;
      setAllTasks(allTasksData || []);

      // Calculate total credits used
      const total = (allTasksData || []).reduce((sum, task) => sum + (task.credits_used || 0), 0);
      setTotalCreditsUsed(total);

      // Fetch notifications
      const { data: notifData, error: notifError } = await supabase
        .from('notifications')
        .select('*')
        .eq('is_read', false)
        .order('created_at', { ascending: false })
        .limit(5);

      if (notifError) throw notifError;
      setNotifications(notifData || []);

      // Fetch referral stats
      if (user) {
        const { data: referralsData, error: referralsError } = await supabase
          .from('referrals')
          .select('*')
          .eq('referrer_id', user.id);

        if (!referralsError && referralsData) {
          const totalReferrals = referralsData.length;
          const awardedReferrals = referralsData.filter(r => r.bonus_awarded).length;
          const bonusCredits = referralsData
            .filter(r => r.bonus_awarded)
            .reduce((sum, r) => sum + (r.bonus_amount_kz / 150), 0);

          setReferralStats({
            total: totalReferrals,
            awarded: awardedReferrals,
            bonusCredits: bonusCredits
          });
        }
      }
    } catch (error) {
      console.error('Error fetching data:', error);
      toast({
        title: 'Erro',
        description: 'Não foi possível carregar os dados.',
        variant: 'destructive',
      });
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

  const pendingTasks = allTasks.filter(t => t.status === 'pending').length;
  const inProgressTasks = allTasks.filter(t => t.status === 'in_progress').length;
  const completedTasks = allTasks.filter(t => t.status === 'completed').length;

  return (
    <Layout showFooter={false}>
      <div className="container mx-auto px-4 py-8">
        {/* Welcome Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="font-display text-3xl md:text-4xl font-bold mb-2">
            {t("Olá,")} <span className="text-gradient-gold">{profile?.full_name?.split(' ')[0]}</span>!
          </h1>
          <p className="text-muted-foreground">
            {t("Bem-vindo ao seu painel de controlo. Gerencie as suas solicitações e créditos aqui.")}
          </p>
        </motion.div>

        <div className="dashboard-section-heading">
          <div>
            <p className="dashboard-section-eyebrow">{t("Resumo da conta")}</p>
            <h2 className="dashboard-section-title">{t("Indicadores informativos")}</h2>
            <p className="dashboard-section-description">{t("Consulte aqui o estado da sua conta e das suas solicitações.")}</p>
          </div>
          <span className="dashboard-section-tag">{t("Só para consulta")}</span>
        </div>

        {/* Stats Cards */}
        <div className="dashboard-stats-grid grid gap-4 mb-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="metric-card metric-card--blue p-4 md:p-6"
          >
            <div className="flex items-center gap-3 md:gap-4">
              <div className="w-10 h-10 md:w-12 md:h-12 rounded-md bg-primary-foreground/15 flex items-center justify-center">
                <Wallet className="w-5 h-5 md:w-6 md:h-6 text-primary-foreground" />
              </div>
              <div>
                <p className="text-xs md:text-sm text-primary-foreground/85">{t("Saldo")}</p>
                <p className="text-lg md:text-2xl font-display font-bold text-primary-foreground">
                  {profile?.credits?.toFixed(1)}
                </p>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="metric-card metric-card--violet p-4 md:p-6"
          >
            <div className="flex items-center gap-3 md:gap-4">
              <div className="w-10 h-10 md:w-12 md:h-12 rounded-md bg-report-foreground/15 flex items-center justify-center">
                <TrendingUp className="w-5 h-5 md:w-6 md:h-6 text-report-foreground" />
              </div>
              <div>
                <p className="text-xs md:text-sm text-report-foreground/85">{t("Total Gasto")}</p>
                <p className="text-lg md:text-2xl font-display font-bold">{totalCreditsUsed.toFixed(1)}</p>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="metric-card metric-card--orange p-4 md:p-6"
          >
            <div className="flex items-center gap-3 md:gap-4">
              <div className="w-10 h-10 md:w-12 md:h-12 rounded-md bg-warning-foreground/15 flex items-center justify-center">
                <Clock className="w-5 h-5 md:w-6 md:h-6 text-warning-foreground" />
              </div>
              <div>
                <p className="text-xs md:text-sm text-warning-foreground/85">{t("Pendentes")}</p>
                <p className="text-lg md:text-2xl font-display font-bold">{pendingTasks + inProgressTasks}</p>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25 }}
            className="metric-card metric-card--green p-4 md:p-6"
          >
            <div className="flex items-center gap-3 md:gap-4">
              <div className="w-10 h-10 md:w-12 md:h-12 rounded-md bg-success-foreground/15 flex items-center justify-center">
                <CheckCircle className="w-5 h-5 md:w-6 md:h-6 text-success-foreground" />
              </div>
              <div>
                <p className="text-xs md:text-sm text-success-foreground/85">{t("Concluídas")}</p>
                <p className="text-lg md:text-2xl font-display font-bold">{completedTasks}</p>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="metric-card metric-card--red p-4 md:p-6"
          >
            <div className="flex items-center gap-3 md:gap-4">
              <div className="w-10 h-10 md:w-12 md:h-12 rounded-md bg-destructive-foreground/15 flex items-center justify-center">
                <Bell className="w-5 h-5 md:w-6 md:h-6 text-destructive-foreground" />
              </div>
              <div>
                <p className="text-xs md:text-sm text-destructive-foreground/85">{t("Notificações")}</p>
                <p className="text-lg md:text-2xl font-display font-bold">{notifications.length}</p>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Referral Stats Card */}
        {referralStats.total > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.32 }}
            className="mb-8"
          >
            <Link to="/perfil" className="surface-violet rounded-xl border p-6 flex flex-col md:flex-row items-center justify-between gap-4 hover:border-primary/50 transition-colors block">
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-report/10 text-report">
                  <Gift className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-display font-semibold text-lg text-foreground">{t("Programa de Convites")}</h3>
                  <p className="text-muted-foreground text-sm">
                    {t("Convide amigos e ganhe créditos!")}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-6">
                <div className="text-center">
                  <div className="text-muted-foreground flex items-center gap-1">
                    <Users className="w-4 h-4" />
                    <span className="text-xs">{t("Convidados")}</span>
                  </div>
                  <p className="text-xl font-display font-bold">{referralStats.total}</p>
                </div>
                <div className="text-center">
                  <div className="text-muted-foreground flex items-center gap-1">
                    <CheckCircle className="w-4 h-4" />
                    <span className="text-xs">{t("Com Bónus")}</span>
                  </div>
                  <p className="text-xl font-display font-bold text-report">{referralStats.awarded}</p>
                </div>
                <div className="text-center">
                  <div className="text-muted-foreground flex items-center gap-1">
                    <Wallet className="w-4 h-4" />
                    <span className="text-xs">{t("Ganhos")}</span>
                  </div>
                  <p className="text-xl font-display font-bold text-report">
                    {referralStats.bonusCredits.toFixed(1)}
                  </p>
                </div>
              </div>
            </Link>
          </motion.div>
        )}
        {/* Charts hidden by design preference */}

        <div className="dashboard-section-heading dashboard-section-heading--actions">
          <div>
            <p className="dashboard-section-eyebrow">{t("Navegação direta")}</p>
            <h2 className="dashboard-section-title">{t("Acessos rápidos")}</h2>
            <p className="dashboard-section-description">{t("Selecione um cartão para abrir a respetiva área.")}</p>
          </div>
          <span className="dashboard-section-tag dashboard-section-tag--interactive">{t("Toque para abrir")} <ArrowUpRight className="w-3.5 h-3.5" /></span>
        </div>

        {/* Quick Actions */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="dashboard-quick-actions-grid grid gap-4 mb-8"
        >
          <Button 
            variant="premium" 
            size="lg" 
            asChild 
            className="dashboard-quick-action h-auto py-6 flex-col gap-2"
            disabled={(profile?.credits || 0) < 1}
          >
            <Link to="/nova-solicitacao">
              <Plus className="w-6 h-6" />
              <span>{t("Nova Solicitação")}</span>
              {(profile?.credits || 0) >= 1 && <span className="quick-action-hint">{t("Abrir")} <ArrowUpRight className="w-3.5 h-3.5" /></span>}
              {(profile?.credits || 0) < 1 && (
                <span className="text-xs opacity-70">{t("Saldo insuficiente")}</span>
              )}
            </Link>
          </Button>

          <Button variant="outline" size="lg" asChild className="dashboard-quick-action h-auto py-6 flex-col gap-2 border-info bg-info text-info-foreground hover:bg-info/90 hover:text-info-foreground">
            <Link to="/deposito">
              <CreditCard className="w-6 h-6" />
              <span>{t("Depositar Créditos")}</span>
              <span className="quick-action-hint">{t("Abrir")} <ArrowUpRight className="w-3.5 h-3.5" /></span>
            </Link>
          </Button>

          <Button variant="outline" size="lg" asChild className="dashboard-quick-action h-auto py-6 flex-col gap-2 border-report bg-report text-report-foreground hover:bg-report/90 hover:text-report-foreground">
            <Link to="/historico">
              <History className="w-6 h-6" />
              <span>{t("Ver Histórico")}</span>
              <span className="quick-action-hint">{t("Abrir")} <ArrowUpRight className="w-3.5 h-3.5" /></span>
            </Link>
          </Button>

          <Button variant="outline" size="lg" asChild className="dashboard-quick-action h-auto py-6 flex-col gap-2 border-destructive bg-destructive text-destructive-foreground hover:bg-destructive/90 hover:text-destructive-foreground">
            <Link to="/notificacoes">
              <Bell className="w-6 h-6" />
              <span>{t("Notificações")}</span>
              <span className="quick-action-hint">{t("Abrir")} <ArrowUpRight className="w-3.5 h-3.5" /></span>
            </Link>
          </Button>

          <Button variant="outline" size="lg" asChild className="dashboard-quick-action h-auto py-6 flex-col gap-2 border-success bg-success text-success-foreground hover:bg-success/90 hover:text-success-foreground">
            <Link to="/solicitacoes">
              <FileMusic className="w-6 h-6" />
              <span>{t("Solicitações Recentes")}</span>
              <span className="quick-action-hint">{t("Abrir")} <ArrowUpRight className="w-3.5 h-3.5" /></span>
            </Link>
          </Button>
        </motion.div>

      </div>
    </Layout>
  );
}
