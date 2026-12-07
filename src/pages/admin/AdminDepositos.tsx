import { useLanguage } from '@/contexts/LanguageContext';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  ArrowLeft,
  CreditCard,
  Clock, 
  CheckCircle, 
  XCircle,
  Eye,
  Loader2,
  FileImage,
  FileText,
  Download,
  RotateCw,
  ZoomIn,
  ZoomOut,
  Trash2,
  AlertTriangle
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Layout } from '@/components/layout/Layout';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogHeader,
  ResponsiveDialogBody,
  ResponsiveDialogFooter,
  ResponsiveDialogTitle,
} from '@/components/ui/responsive-dialog';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

interface Deposit {
  id: string;
  user_id: string;
  amount_kz: number;
  credits_amount: number;
  status: string;
  proof_file_path: string;
  proof_file_name: string;
  payment_method: string | null;
  admin_notes: string | null;
  created_at: string;
  proofPreviewUrl?: string;
  profiles?: {
    full_name: string;
    email: string;
    credits: number;
  };
}

const statusConfig = {
  pending: { label: 'Pendente', class: 'status-pending', cardTone: 'orange', icon: Clock },
  approved: { label: 'Aprovado', class: 'status-completed', cardTone: 'green', icon: CheckCircle },
  rejected: { label: 'Rejeitado', class: 'status-cancelled', cardTone: 'red', icon: XCircle },
};

const paymentMethodLabels: Record<string, string> = {
  bai: 'Transferência bancária · BAI',
  express: 'Multicaixa Express',
  unitel_money: 'Unitel Money',
};

const isImageProof = (fileName: string) => /\.(jpe?g|png)$/i.test(fileName);

export default function AdminDepositos() {
  const { t } = useLanguage();
  const { user, isAdmin, isLoading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [deposits, setDeposits] = useState<Deposit[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>('pending');
  const [selectedDeposit, setSelectedDeposit] = useState<Deposit | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [adminNotes, setAdminNotes] = useState('');
  const [proofUrl, setProofUrl] = useState<string | null>(null);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  const [isProofLoading, setIsProofLoading] = useState(false);
  const [proofZoom, setProofZoom] = useState(1);
  const [proofRotation, setProofRotation] = useState(0);
  const [deleteDeposit, setDeleteDeposit] = useState<Deposit | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    if (!authLoading) {
      if (!user || !isAdmin) {
        navigate('/dashboard');
        return;
      }
      fetchDeposits();
    }
  }, [user, isAdmin, authLoading, navigate, statusFilter]);

  const fetchDeposits = async () => {
    setIsLoading(true);
    try {
      let query = supabase
        .from('deposits')
        .select('*')
        .order('created_at', { ascending: false });

      if (statusFilter !== 'all') {
        query = query.eq('status', statusFilter as 'pending' | 'approved' | 'rejected');
      }

      const { data, error } = await query;
      if (error) throw error;

      const rows = data || [];
      const userIds = [...new Set(rows.map((deposit) => deposit.user_id))];
      const imageProofs = rows.filter((deposit) => isImageProof(deposit.proof_file_name));

      const profilesRequest = userIds.length
        ? supabase.from('profiles').select('user_id, full_name, email, credits').in('user_id', userIds)
        : Promise.resolve({ data: [], error: null });
      const previewsRequest = imageProofs.length
        ? supabase.storage.from('deposit-proofs').createSignedUrls(
            imageProofs.map((deposit) => deposit.proof_file_path),
            3600,
          )
        : Promise.resolve({ data: [], error: null });

      const [profilesResult, previewsResult] = await Promise.all([profilesRequest, previewsRequest]);
      if (profilesResult.error) throw profilesResult.error;

      const profilesByUser = new Map(
        (profilesResult.data || []).map((profile) => [profile.user_id, profile] as const),
      );
      const previewsByPath = new Map<string, string>();
      if (!previewsResult.error) {
        for (const preview of previewsResult.data || []) {
          if (preview.path && preview.signedUrl) previewsByPath.set(preview.path, preview.signedUrl);
        }
      }

      setDeposits(rows.map((deposit) => ({
        ...deposit,
        profiles: profilesByUser.get(deposit.user_id),
        proofPreviewUrl: previewsByPath.get(deposit.proof_file_path),
      })));
    } catch (error) {
      console.error('Error fetching deposits:', error);
      toast({
        title: 'Erro',
        description: 'Não foi possível carregar os depósitos.',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const openDepositDetail = async (deposit: Deposit) => {
    setSelectedDeposit(deposit);
    setAdminNotes(deposit.admin_notes || '');
    setProofUrl(null);
    setDownloadUrl(null);
    setProofZoom(1);
    setProofRotation(0);
    setIsProofLoading(true);

    try {
      const storage = supabase.storage.from('deposit-proofs');
      const [previewResult, downloadResult] = await Promise.all([
        storage.createSignedUrl(deposit.proof_file_path, 3600),
        storage.createSignedUrl(deposit.proof_file_path, 3600, { download: deposit.proof_file_name }),
      ]);

      if (previewResult.error) throw previewResult.error;
      if (!previewResult.data) throw new Error('Proof preview is unavailable');
      setProofUrl(previewResult.data.signedUrl);
      if (downloadResult.data?.signedUrl) setDownloadUrl(downloadResult.data.signedUrl);
    } catch (error) {
      console.error('Error loading deposit proof:', error);
      toast({
        title: t('Erro'),
        description: t('Não foi possível carregar o comprovativo.'),
        variant: 'destructive',
      });
    } finally {
      setIsProofLoading(false);
    }
  };

  const closeDialog = () => {
    setSelectedDeposit(null);
    setProofUrl(null);
    setDownloadUrl(null);
    setAdminNotes('');
    setProofZoom(1);
    setProofRotation(0);
  };

  const processDeposit = async (action: 'approve' | 'reject') => {
    if (!selectedDeposit) return;

    setIsProcessing(true);
    try {
      const newStatus = action === 'approve' ? 'approved' : 'rejected';

      // The database applies approved credits atomically with this status change.
      const { data: processedDeposit, error: depositError } = await supabase
        .from('deposits')
        .update({ 
          status: newStatus,
          admin_notes: adminNotes || null
        })
        .eq('id', selectedDeposit.id)
        .eq('status', 'pending')
        .select('id')
        .maybeSingle();

      if (depositError) throw depositError;
      if (!processedDeposit) {
        toast({
          title: t('Depósito já processado'),
          description: t('Este pedido já não está pendente. A lista foi actualizada.'),
        });
        closeDialog();
        await fetchDeposits();
        return;
      }

      // Notify the customer after the atomic database update succeeds.
      if (action === 'approve') {
        await supabase.from('notifications').insert({
          user_id: selectedDeposit.user_id,
          title: 'Depósito aprovado!',
          message: `O seu depósito de ${selectedDeposit.amount_kz} Kz foi aprovado. ${selectedDeposit.credits_amount} créditos foram adicionados à sua conta.`,
        });
      } else {
        // Send rejection notification
        await supabase.from('notifications').insert({
          user_id: selectedDeposit.user_id,
          title: 'Depósito não aprovado',
          message: `O seu pedido de depósito de ${selectedDeposit.amount_kz} Kz não foi aprovado. ${adminNotes ? `Motivo: ${adminNotes}` : 'Entre em contacto para mais informações.'}`,
        });
      }

      toast({
        title: action === 'approve' ? 'Depósito aprovado' : 'Depósito rejeitado',
        description: action === 'approve' 
          ? `${selectedDeposit.credits_amount} créditos foram adicionados à conta do usuário.`
          : 'O usuário foi notificado.',
      });

      closeDialog();
      void fetchDeposits();
    } catch (error) {
      console.error('Error processing deposit:', error);
      toast({
        title: 'Erro',
        description: 'Não foi possível processar o depósito.',
        variant: 'destructive',
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDeleteDeposit = async () => {
    if (!deleteDeposit) return;

    setIsDeleting(true);
    try {
      // Delete proof file from storage
      await supabase.storage
        .from('deposit-proofs')
        .remove([deleteDeposit.proof_file_path]);

      // Delete deposit record
      const { error } = await supabase
        .from('deposits')
        .delete()
        .eq('id', deleteDeposit.id);

      if (error) throw error;

      toast({
        title: 'Depósito eliminado',
        description: 'O registo do depósito foi eliminado com sucesso.',
      });

      setDeleteDeposit(null);
      fetchDeposits();
    } catch (error) {
      console.error('Error deleting deposit:', error);
      toast({
        title: 'Erro',
        description: 'Não foi possível eliminar o depósito.',
        variant: 'destructive',
      });
    } finally {
      setIsDeleting(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('pt-AO', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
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
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate('/admin')}
            className="mb-4"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            {t("Voltar ao painel")}
          </Button>

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
            <h1 className="font-display text-3xl font-bold">
              {t("Gerir")} <span className="text-gradient-gold">{t("Depósitos")}</span>
            </h1>

            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full bg-secondary sm:w-[180px]">
                <SelectValue placeholder={t("Filtrar por estado")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("Todos")}</SelectItem>
                <SelectItem value="pending">{t("Pendentes")}</SelectItem>
                <SelectItem value="approved">{t("Aprovados")}</SelectItem>
                <SelectItem value="rejected">{t("Rejeitados")}</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Deposits List */}
          {deposits.length === 0 ? (
            <div className="glass-card rounded-xl p-12 text-center">
              <CreditCard className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="font-display text-lg font-semibold mb-2">
                {t("Nenhum depósito encontrado")}
              </h3>
              <p className="text-muted-foreground">
                {t("Não existem depósitos com o estado selecionado.")}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {deposits.map((deposit) => {
                const status = statusConfig[deposit.status as keyof typeof statusConfig];
                const StatusIcon = status.icon;

                return (
                  <div
                    key={deposit.id}
                    className={`brand-card brand-card--${status.cardTone} rounded-xl p-5`}
                  >
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                      <div className="flex items-start gap-4">
                        <div className="brand-card-icon w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0">
                          <CreditCard className="w-6 h-6" />
                        </div>
                        <div>
                          <h3 className="font-semibold">
                            {deposit.amount_kz.toLocaleString()} Kz → {deposit.credits_amount} {t("créditos")}
                          </h3>
                          <p className="brand-card-muted text-sm">
                            {formatDate(deposit.created_at)}
                          </p>
                          <p className="brand-card-muted text-sm mt-1">
                            {deposit.profiles?.full_name} ({deposit.profiles?.email})
                          </p>
                          <p className="brand-card-muted text-sm mt-1">
                            Método: {t(paymentMethodLabels[deposit.payment_method || ''] || 'Transferência bancária (registo antigo)')}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <span className={`px-3 py-1 rounded-full text-xs font-medium ${status.class}`}>
                          <StatusIcon className="w-3 h-3 inline mr-1" />
                          {status.label}
                        </span>

                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => openDepositDetail(deposit)}
                        >
                          <Eye className="w-4 h-4 mr-2" />
                          {t("Ver detalhes")}
                        </Button>

                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                          onClick={() => setDeleteDeposit(deposit)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </motion.div>
      </div>

      {/* Deposit Detail Dialog */}
      <ResponsiveDialog open={!!selectedDeposit} onOpenChange={(open) => !open && closeDialog()}>
        <ResponsiveDialogContent className="max-w-xl bg-card">
          <ResponsiveDialogHeader>
            <ResponsiveDialogTitle className="font-display text-xl">
              {t("Detalhes do Depósito")}
            </ResponsiveDialogTitle>
          </ResponsiveDialogHeader>

          {selectedDeposit && (
            <>
              <ResponsiveDialogBody>
                <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-muted-foreground">{t("Valor")}</p>
                  <p className="font-medium text-lg">{selectedDeposit.amount_kz.toLocaleString()} Kz</p>
                </div>
                <div>
                  <p className="text-muted-foreground">{t("Créditos")}</p>
                  <p className="font-medium text-lg text-primary">{selectedDeposit.credits_amount}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">{t("Método de pagamento")}</p>
                  <p className="font-medium">{paymentMethodLabels[selectedDeposit.payment_method || ''] || 'Transferência bancária (registo antigo)'}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">{t("Usuário")}</p>
                  <p className="font-medium">{selectedDeposit.profiles?.full_name}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">{t("E-mail")}</p>
                  <p className="font-medium">{selectedDeposit.profiles?.email}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">{t("Data")}</p>
                  <p className="font-medium">{formatDate(selectedDeposit.created_at)}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">{t("Saldo Actual")}</p>
                  <p className="font-medium">{selectedDeposit.profiles?.credits?.toFixed(1)} {t("créditos")}</p>
                </div>
              </div>

              {/* Proof Image */}
              <div>
                <Label className="text-muted-foreground mb-3 block">{t("Comprovativo")}</Label>
                {proofUrl ? (
                  <div className="relative">
                    {selectedDeposit.proof_file_name.toLowerCase().endsWith('.pdf') ? (
                      <div className="bg-secondary rounded-lg p-4 flex items-center gap-3">
                        <FileImage className="w-8 h-8 text-primary" />
                        <div>
                          <p className="font-medium">{selectedDeposit.proof_file_name}</p>
                          <a
                            href={proofUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-sm text-primary hover:underline"
                          >
                            {t("Abrir PDF")}
                          </a>
                        </div>
                      </div>
                    ) : (
                      <img
                        src={proofUrl}
                        alt={t("Comprovativo")}
                        className="w-full rounded-lg border border-border"
                      />
                    )}
                  </div>
                ) : (
                  <div className="bg-secondary rounded-lg p-8 text-center">
                    <Loader2 className="w-8 h-8 animate-spin mx-auto text-muted-foreground" />
                  </div>
                )}
              </div>

              {/* Admin Notes */}
              {selectedDeposit.status === 'pending' && (
                <div>
                  <Label htmlFor="notes">{t("Notas (opcional)")}</Label>
                  <Textarea
                    id="notes"
                    placeholder="Adicionar notas sobre este depósito..."
                    value={adminNotes}
                    onChange={(e) => setAdminNotes(e.target.value)}
                    className="bg-secondary border-border mt-2"
                  />
                </div>
              )}

              {selectedDeposit.admin_notes && selectedDeposit.status !== 'pending' && (
                <div>
                  <Label className="text-muted-foreground">{t("Notas do Administrador")}</Label>
                  <p className="mt-1 text-sm bg-secondary/50 rounded-lg p-3">
                    {selectedDeposit.admin_notes}
                  </p>
                </div>
              )}

                </div>
              </ResponsiveDialogBody>

              {/* Actions */}
              {selectedDeposit.status === 'pending' && (
                <ResponsiveDialogFooter className="gap-2">
                  <Button
                    variant="outline"
                    onClick={() => processDeposit('reject')}
                    disabled={isProcessing}
                    className="text-destructive hover:bg-destructive/10"
                  >
                    {isProcessing ? (
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    ) : (
                      <XCircle className="w-4 h-4 mr-2" />
                    )}
                    Rejeitar
                  </Button>
                  <Button
                    variant="premium"
                    onClick={() => processDeposit('approve')}
                    disabled={isProcessing}
                  >
                    {isProcessing ? (
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    ) : (
                      <CheckCircle className="w-4 h-4 mr-2" />
                    )}
                    Aprovar
                  </Button>
                </ResponsiveDialogFooter>
              )}
            </>
          )}
        </ResponsiveDialogContent>
      </ResponsiveDialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deleteDeposit} onOpenChange={(open) => !open && setDeleteDeposit(null)}>
        <AlertDialogContent className="bg-card">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="w-5 h-5" />
              {t("Eliminar Depósito")}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t('Tem a certeza que deseja eliminar este depósito de')} <strong>{deleteDeposit?.amount_kz.toLocaleString()} Kz</strong>?
              <br /><br />
              {t("Esta acção irá eliminar permanentemente o registo do depósito e o ficheiro comprovativo.")}
              <br /><br />
              <strong className="text-destructive">{t("Esta acção não pode ser desfeita.")}</strong>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>{t("Cancelar")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteDeposit}
              disabled={isDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Trash2 className="w-4 h-4 mr-2" />
              )}
              Eliminar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Layout>
  );
}