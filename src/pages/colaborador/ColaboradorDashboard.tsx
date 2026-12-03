import { useLanguage } from '@/contexts/LanguageContext';
import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  Wallet, 
  ArrowDownCircle, 
  ClipboardList,
  CheckCircle,
  Clock,
  XCircle,
  Loader2,
  Bell
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Layout } from '@/components/layout/Layout';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Badge } from '@/components/ui/badge';

interface Stats {
  balance: number;
  pendingAssignments: number;
  acceptedAssignments: number;
  completedAssignments: number;
  pendingWithdrawals: number;
}

export default function ColaboradorDashboard() {
  const { t } = useLanguage();
  const { user, profile, isCollaborator, isLoading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [stats, setStats] = useState<Stats>({
    balance: 0,
    pendingAssignments: 0,
    acceptedAssignments: 0,
    completedAssignments: 0,
    pendingWithdrawals: 0,
  });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!authLoading) {
      if (!user || !isCollaborator) {
        navigate('/dashboard');
        return;
      }
      fetchStats();
    }
  }, [user, isCollaborator, authLoading, navigate]);

  const fetchStats = async () => {
    if (!user) return;
    
    setIsLoading(true);
    try {
      // Get pending assignments
      const { count: pendingCount } = await supabase
        .from('task_assignments')
        .select('*', { count: 'exact', head: true })
        .eq('collaborator_id', user.id)
        .eq('status', 'pending');

      // Get accepted assignments (tasks still in progress)
      const { count: acceptedCount } = await supabase
        .from('task_assignments')
        .select('*', { count: 'exact', head: true })
        .eq('collaborator_id', user.id)
        .eq('status', 'accepted');

      // Get pending withdrawals
      const { count: withdrawalsCount } = await supabase
        .from('collaborator_withdrawals')
        .select('*', { count: 'exact', head: true })
        .eq('collaborator_id', user.id)
        .eq('status', 'pending');

      setStats({
        balance: profile?.credits || 0,
        pendingAssignments: pendingCount || 0,
        acceptedAssignments: acceptedCount || 0,
        completedAssignments: 0,
        pendingWithdrawals: withdrawalsCount || 0,
      });
    } catch (error) {
      console.error('Error fetching stats:', error);
    } finally {
      setIsLoading(false);
    }
  };

  if (authLoading || isLoading) {
    return (
      <Layout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </Layout>
    );
  }

  const quickLinks = [
    {
      title: 'Tarefas Atribuídas',
      description: `${stats.pendingAssignments} pendentes`,
      icon: ClipboardList,
      href: '/colaborador/tarefas',
      badge: stats.pendingAssignments > 0 ? stats.pendingAssignments : null,
      tone: 'orange',
    },
    {
      title: 'Solicitar Levantamento',
      description: 'Levantar saldo',
      icon: ArrowDownCircle,
      href: '/colaborador/levantamento',
      tone: 'green',
    },
    {
      title: 'Depositar Créditos',
      description: 'Adicionar saldo',
      icon: Wallet,
      href: '/deposito',
      tone: 'cyan',
    },
    {
      title: 'Notificações',
      description: 'Ver mensagens',
      icon: Bell,
      href: '/notificacoes',
      tone: 'violet',
    },
  ];

  return (
    <Layout>
      <div className="container mx-auto px-4 py-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-2xl md:text-3xl font-bold">
              {t("Olá,")} {profile?.full_name?.split(' ')[0]}! 👋
            </h1>
            <p className="text-muted-foreground mt-1">
              {t("Painel de Colaborador")}
            </p>
          </div>

          {/* Balance Card */}
          <div className="metric-card metric-card--blue p-6 mb-8">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-primary-foreground/85 mb-1">{t("Teu Saldo")}</p>
                <p className="text-4xl font-bold text-primary-foreground">
                  {stats.balance.toFixed(1)} <span className="text-xl">{t("créditos")}</span>
                </p>
                <p className="text-sm text-primary-foreground/85 mt-1">
                  ≈ {(stats.balance * 150).toLocaleString()} Kz
                </p>
              </div>
              <Wallet className="w-16 h-16 text-primary-foreground/35" />
            </div>
            
            {stats.pendingWithdrawals > 0 && (
              <div className="mt-4 pt-4 border-t border-primary/20">
                <Badge variant="secondary" className="gap-1">
                  <Clock className="w-3 h-3" />
                  {stats.pendingWithdrawals} levantamento{stats.pendingWithdrawals > 1 ? 's' : ''} pendente{stats.pendingWithdrawals > 1 ? 's' : ''}
                </Badge>
              </div>
            )}
          </div>

          {/* Stats */}
          <div className="collaborator-dashboard-stats-grid grid gap-4 mb-8">
            <div className="metric-card metric-card--orange p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-md bg-warning-foreground/15">
                  <Clock className="w-5 h-5 text-warning-foreground" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{stats.pendingAssignments}</p>
                  <p className="text-sm text-warning-foreground/85">{t("Pendentes")}</p>
                </div>
              </div>
            </div>
            
            <div className="metric-card metric-card--blue p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-md bg-primary-foreground/15">
                  <ClipboardList className="w-5 h-5 text-primary-foreground" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{stats.acceptedAssignments}</p>
                  <p className="text-sm text-primary-foreground/85">{t("Em Progresso")}</p>
                </div>
              </div>
            </div>
            
            <div className="metric-card metric-card--green p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-md bg-success-foreground/15">
                  <CheckCircle className="w-5 h-5 text-success-foreground" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{stats.completedAssignments}</p>
                  <p className="text-sm text-success-foreground/85">{t("Concluídas")}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Quick Links */}
          <h2 className="text-xl font-semibold mb-4">{t("Acesso Rápido")}</h2>
          <div className="collaborator-dashboard-actions grid gap-4">
            {quickLinks.map((link) => (
              <Link
                key={link.title}
                to={link.href}
                className={`brand-card brand-card--${link.tone} rounded-xl p-4 hover:border-primary/50 transition-colors group relative`}
              >
                <link.icon className="w-8 h-8 text-primary-foreground mb-3 group-hover:scale-110 transition-transform" />
                <p className="font-medium">{link.title}</p>
                <p className="brand-card-muted text-sm">{link.description}</p>
                {link.badge && (
                  <Badge className="absolute top-2 right-2" variant="destructive">
                    {link.badge}
                  </Badge>
                )}
              </Link>
            ))}
          </div>
        </motion.div>
      </div>
    </Layout>
  );
}