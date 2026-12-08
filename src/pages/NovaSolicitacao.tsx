import { useLanguage } from '@/contexts/LanguageContext';
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  Music, 
  FileMusic, 
  Upload, 
  X, 
  File, 
  Image, 
  FileAudio,
  AlertCircle,
  CheckCircle,
  FileText,
  Headphones,
  Send
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Layout } from '@/components/layout/Layout';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import {
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogHeader,
  ResponsiveDialogBody,
  ResponsiveDialogFooter,
  ResponsiveDialogTitle,
  ResponsiveDialogSection,
} from '@/components/ui/responsive-dialog';
import { Loader2 } from 'lucide-react';
import { FileDropzone } from '@/components/ui/file-dropzone';
import { UploadProgressList, type FileProgress } from '@/components/ui/upload-progress-list';
import { calculateTaskPrice } from '@/lib/taskPricing';

const ACCEPTED_FILE_TYPES = {
  audio: ['audio/mp3', 'audio/mpeg', 'audio/wav', 'audio/x-wav', 'audio/aac', 'audio/x-aac'],
  image: ['image/jpeg', 'image/jpg', 'image/png'],
  document: ['application/pdf'],
};

const MAX_FILE_SIZE = 20 * 1024 * 1024;
const MAX_FILES = 10;

interface UploadedFile {
  id: string;
  file: File;
  type: 'audio' | 'image' | 'document';
  preview: string;
}

export default function NovaSolicitacao() {
  const { t } = useLanguage();
  const { user, profile, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  

  const [serviceType, setServiceType] = useState<'arranjo' | 'transcricao' | null>(null);
  const [voiceCount, setVoiceCount] = useState('4');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [recommendations, setRecommendations] = useState('');
  const [resultFormat, setResultFormat] = useState<'pdf' | 'audio' | 'image'>('pdf');
  const [resultComment, setResultComment] = useState('');
  const [files, setFiles] = useState<UploadedFile[]>([]);
  const [selectedFileIds, setSelectedFileIds] = useState<string[]>([]);
  const filesRef = useRef<UploadedFile[]>([]);
  filesRef.current = files;
  useEffect(() => () => {
    filesRef.current.forEach((uploadedFile) => URL.revokeObjectURL(uploadedFile.preview));
  }, []);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showFormModal, setShowFormModal] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<FileProgress[]>([]);

  const normalizedVoiceCount = voiceCount.trim() === ''
    ? 4
    : Math.max(1, Math.floor(Number(voiceCount) || 4));
  const { credits: serviceCost, kz: serviceKz } = calculateTaskPrice(serviceType, normalizedVoiceCount);
  const hasEnoughCredits = (profile?.credits || 0) >= serviceCost && serviceCost > 0;

  // Allowed file types per service
  const allowedTypesForService = (st: typeof serviceType): Array<'audio' | 'image' | 'document'> => {
    if (st === 'arranjo') return ['audio', 'image', 'document'];
    if (st === 'transcricao') return ['audio', 'image'];
    return ['audio', 'image', 'document'];
  };
  const allowedAccept = serviceType === 'transcricao'
    ? '.mp3,.wav,.aac,.jpg,.jpeg,.png'
    : '.mp3,.wav,.aac,.pdf,.jpg,.jpeg,.png';


  const getFileType = (mimeType: string): 'audio' | 'image' | 'document' | null => {
    if (ACCEPTED_FILE_TYPES.audio.includes(mimeType)) return 'audio';
    if (ACCEPTED_FILE_TYPES.image.includes(mimeType)) return 'image';
    if (ACCEPTED_FILE_TYPES.document.includes(mimeType)) return 'document';
    return null;
  };

  const handleFilesSelected = (selectedFiles: File[]) => {
    const remainingSlots = MAX_FILES - files.length;
    if (selectedFiles.length > remainingSlots) {
      toast({
        title: 'Limite de ficheiros',
        description: `${t('Pode adicionar no máximo mais')} ${remainingSlots} ${t('ficheiro(s).')}`,
        variant: 'destructive',
      });
      return;
    }

    const newFiles: UploadedFile[] = [];
    selectedFiles.forEach((file) => {
      if (file.size > MAX_FILE_SIZE) {
        toast({ title: 'Ficheiro demasiado grande', description: `${file.name}: ${t('excede 20MB.')}`, variant: 'destructive' });
        return;
      }
      const fileType = getFileType(file.type);
      if (!fileType) {
        toast({ title: t('Tipo não suportado'), description: `${file.name}: ${t('não é permitido.')}`, variant: 'destructive' });
        return;
      }
      if (!allowedTypesForService(serviceType).includes(fileType)) {
        toast({
          title: 'Tipo não permitido para este serviço',
          description: serviceType === 'transcricao'
            ? t('Transcrição Musical aceita apenas imagens e áudios.')
            : `${file.name}: ${t('não é permitido.')}`,
          variant: 'destructive',
        });
        return;
      }
      const alreadyAdded = [...files, ...newFiles].some((existing) =>
        existing.file.name === file.name &&
        existing.file.size === file.size &&
        existing.file.lastModified === file.lastModified &&
        existing.file.type === file.type,
      );
      if (alreadyAdded) {
        toast({ title: 'Ficheiro duplicado', description: `${file.name}: ${t('já foi adicionado.')}`, variant: 'destructive' });
        return;
      }
      newFiles.push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
        file,
        type: fileType,
        preview: URL.createObjectURL(file),
      });
    });

    setFiles((prev) => [...prev, ...newFiles]);
  };

  const removeFiles = (ids: string[]) => {
    const idsToRemove = new Set(ids);
    setFiles((prev) => {
      prev.forEach((uploadedFile) => {
        if (idsToRemove.has(uploadedFile.id)) URL.revokeObjectURL(uploadedFile.preview);
      });
      return prev.filter((uploadedFile) => !idsToRemove.has(uploadedFile.id));
    });
    setSelectedFileIds((prev) => prev.filter((id) => !idsToRemove.has(id)));
  };

  const removeFile = (id: string) => removeFiles([id]);

  const removeAllFiles = () => {
    if (!window.confirm(t('Tem a certeza de que pretende remover todos os anexos?'))) return;
    removeFiles(files.map((uploadedFile) => uploadedFile.id));
    setUploadProgress([]);
  };

  const toggleFileSelection = (id: string, checked: boolean) => {
    setSelectedFileIds((prev) => checked ? [...prev, id] : prev.filter((item) => item !== id));
  };

  const toggleSelectAll = () => {
    setSelectedFileIds((prev) => prev.length === files.length ? [] : files.map((uploadedFile) => uploadedFile.id));
  };

  const getFileIcon = (type: 'audio' | 'image' | 'document') => {
    switch (type) {
      case 'audio': return <FileAudio className="w-5 h-5 text-primary" />;
      case 'image': return <Image className="w-5 h-5 text-success" />;
      case 'document': return <FileText className="w-5 h-5 text-primary" />;
    }
  };

  const openFormModal = () => {
    if (!serviceType) {
      toast({ title: t('Selecione um serviço'), description: t('Escolha o tipo de serviço primeiro.'), variant: 'destructive' });
      return;
    }
    if (!hasEnoughCredits) {
      toast({ title: 'Saldo insuficiente', description: t('Deposite créditos para continuar.'), variant: 'destructive' });
      return;
    }
    setShowFormModal(true);
  };

  const handleSubmit = async () => {
    if (!serviceType || !title || files.length === 0) {
      toast({ title: 'Campos obrigatórios', description: t('Preencha todos os campos e anexe ficheiros.'), variant: 'destructive' });
      return;
    }

    setIsSubmitting(true);
    setUploadProgress(files.map((f) => ({ name: f.file.name, status: 'uploading' })));
    try {
      const { data: task, error: taskError } = await supabase
        .from('tasks')
        .insert({
          user_id: user!.id,
          title,
          description,
          recommendations,
          service_type: serviceType,
          voice_count: normalizedVoiceCount,
          credits_used: serviceCost,
          result_format: resultFormat,
          result_comment: resultComment || null,
        })
        .select()
        .single();

      if (taskError) throw taskError;

      // Upload files in parallel with per-file status tracking
      const results = await Promise.allSettled(
        files.map(async (uploadedFile, idx) => {
          try {
            const fileExt = uploadedFile.file.name.split('.').pop();
            const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
            const filePath = `${user!.id}/${task.id}/${fileName}`;

            const { error: uploadError } = await supabase.storage
              .from('task-files')
              .upload(filePath, uploadedFile.file);
            if (uploadError) throw uploadError;

            const { error: insertError } = await supabase.from('task_files').insert({
              task_id: task.id,
              file_name: uploadedFile.file.name,
              file_path: filePath,
              file_type: uploadedFile.type,
              file_size: uploadedFile.file.size,
              is_result: false,
            });
            if (insertError) throw insertError;

            setUploadProgress((prev) =>
              prev.map((p, i) => (i === idx ? { ...p, status: 'success' } : p)),
            );
          } catch (err) {
            const message = err instanceof Error ? err.message : 'Falha desconhecida';
            setUploadProgress((prev) =>
              prev.map((p, i) => (i === idx ? { ...p, status: 'error', error: message } : p)),
            );
            throw err;
          }
        }),
      );

      const failed = results.filter((r) => r.status === 'rejected').length;
      if (failed === files.length) {
        toast({
          title: 'Falha no envio',
          description: t('Nenhum ficheiro foi enviado. Tente novamente.'),
          variant: 'destructive',
        });
        return;
      }
      if (failed > 0) {
        toast({
          title: 'Envio parcial',
          description: `${failed} ${t('ficheiro(s) falharam. A solicitação foi criada com os restantes.')}`,
          variant: 'destructive',
        });
      }

      // Notify all admins about the new task
      const { data: adminRoles } = await supabase
        .from('user_roles')
        .select('user_id')
        .eq('role', 'admin');

      if (adminRoles && adminRoles.length > 0) {
        const adminNotifications = adminRoles.map((r) => ({
          user_id: r.user_id,
          title: 'Nova solicitação recebida!',
          message: `${profile?.full_name || 'Um utilizador'} enviou uma nova solicitação: "${title}" (${files.length - failed} ficheiro${files.length - failed !== 1 ? 's' : ''}).`,
        }));
        await supabase.from('notifications').insert(adminNotifications);
      }

      await supabase
        .from('profiles')
        .update({ credits: (profile?.credits || 0) - serviceCost })
        .eq('user_id', user!.id);

      await refreshProfile();

      toast({ title: 'Solicitação enviada!', description: 'Receberá o resultado em breve.' });
      navigate('/dashboard');
    } catch (error) {
      console.error('Error submitting request:', error);
      toast({ title: 'Erro', description: t('Não foi possível enviar a solicitação.'), variant: 'destructive' });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!user) {
    navigate('/login');
    return null;
  }

  return (
    <Layout showFooter={false}>
      <div className="container mx-auto px-4 py-8 max-w-3xl">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="font-display text-3xl md:text-4xl font-bold mb-2">
            {t("Nova")} <span className="text-gradient-gold">{t("Solicitação")}</span>
          </h1>
          <p className="text-muted-foreground mb-8">
            {t("Envie os ficheiros e informações para o seu serviço musical.")} 
            <span className="text-primary font-medium"> {t("Prazo máximo de entrega: 3 dias.")}</span>
          </p>

          {/* Service Type Selection */}
          <div className="space-y-4 mb-8">
            <Label className="text-base">{t("Tipo de Serviço *")}</Label>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {([
                { key: 'arranjo' as const, label: 'Arranjo Musical', desc: 'Arranjo profissional com correcção harmónica', cost: '100 Kz por voz/partição · 2 créditos', icon: FileMusic },
                { key: 'transcricao' as const, label: 'Transcrição Musical', desc: 'Transcrição musical conforme as vozes ou partições solicitadas', cost: '50 Kz por voz/partição · 1 crédito', icon: Music },
              ]).map((service) => (
                <button
                  key={service.key}
                  type="button"
                  onClick={() => setServiceType(service.key)}
                  aria-pressed={serviceType === service.key}
                  className={`service-choice-card service-choice-card--${service.key} rounded-xl p-6 text-left relative ${
                    serviceType === service.key ? 'is-selected' : ''
                  }`}
                >
                  <div className="flex flex-col gap-3">
                    <div className="service-choice-icon w-12 h-12 rounded-xl flex items-center justify-center">
                      <service.icon className="w-6 h-6" />
                    </div>
                    <div>
                      <p className="font-semibold">{t(service.label)}</p>
                      <p className="text-sm text-muted-foreground">{t(service.desc)}</p>
                      <p className="service-choice-cost text-sm font-semibold mt-2">{t(service.cost)}</p>
                      <p className="text-xs text-muted-foreground mt-1">{t("Prazo máximo: 3 dias")}</p>
                      <p className="service-choice-hint">{t(serviceType === service.key ? 'Serviço selecionado' : 'Selecionar este serviço')}</p>
                    </div>
                  </div>
                  {serviceType === service.key && <CheckCircle className="service-choice-selected absolute top-4 right-4 w-5 h-5" />}
                </button>
              ))}
            </div>

          </div>

          {serviceType && (
            <div className="glass-card mb-6 rounded-xl border border-primary/30 p-4">
              <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_10rem] sm:items-end">
                <div>
                  <Label htmlFor="voice-count">{t("Número de vozes ou partições")}</Label>
                  <p className="mt-1 text-sm text-muted-foreground">{t("Padrão: 4 vozes. Se deixar vazio, serão consideradas 4 vozes.", "Par défaut : 4 voix. Si le champ reste vide, 4 voix seront prises en compte.")}</p>
                </div>
                <Input
                  id="voice-count"
                  type="number"
                  min={1}
                  step={1}
                  value={voiceCount}
                  onChange={(event) => setVoiceCount(event.target.value)}
                  className="bg-secondary border-border"
                  aria-describedby="voice-count-total"
                />
              </div>
              <p id="voice-count-total" className="mt-3 text-sm font-semibold text-primary" aria-live="polite">
                {t("Total:")} {serviceKz.toLocaleString('pt-AO')} Kz · {serviceCost} {serviceCost === 1 ? 'crédito' : 'créditos'}
              </p>
            </div>
          )}

          {!hasEnoughCredits && serviceType && (
            <div className="glass-card rounded-xl p-4 mb-6 border-warning/50 bg-warning/10">
              <div className="flex items-center gap-3">
                <AlertCircle className="w-5 h-5 text-warning" />
                <div>
                  <p className="font-medium text-warning">{t("Saldo insuficiente")}</p>
                  <p className="text-sm text-muted-foreground">
                    {t("Precisa de")} {serviceCost} créditos.{' '}
                    <Button variant="link" className="p-0 h-auto text-primary" onClick={() => navigate('/deposito')}>
                      {t("Depositar créditos")}
                    </Button>
                  </p>
                </div>
              </div>
            </div>
          )}

          {serviceType && hasEnoughCredits && (
            <Button variant="premium" size="lg" className="w-full" onClick={openFormModal}>
              <Send className="w-5 h-5 mr-2" />
              {t("Preencher Formulário")}
            </Button>
          )}
        </motion.div>
      </div>

      {/* Form Modal */}
      <ResponsiveDialog open={showFormModal} onOpenChange={setShowFormModal}>
        <ResponsiveDialogContent variant="premium" size="xl">
          <ResponsiveDialogHeader>
            <ResponsiveDialogTitle className="flex items-center gap-3">
              <div className="icon-container-premium">
              {serviceType === 'arranjo' ? <FileMusic className="w-5 h-5 text-primary" /> :
                 <Music className="w-5 h-5 text-primary" />}
              </div>
              {t("Nova Solicitação")}
            </ResponsiveDialogTitle>

          </ResponsiveDialogHeader>
          <ResponsiveDialogBody>
            <div className="space-y-5">
              <ResponsiveDialogSection delay={0.1}>
                <div className="space-y-2">
                  <Label htmlFor="modal-title">{t("Título *")}</Label>
                  <Input
                    id="modal-title"
                    placeholder={t('Ex: Arranjo para coro - Música Tradicional')}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="bg-secondary border-border"
                  />
                </div>
              </ResponsiveDialogSection>

              <ResponsiveDialogSection delay={0.15}>
                <div className="space-y-2">
                  <Label htmlFor="modal-desc">{t("Descrição")}</Label>
                  <Textarea
                    id="modal-desc"
                    placeholder={t("Descreva detalhadamente o que pretende...")}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="bg-secondary border-border min-h-[80px]"
                  />
                </div>
              </ResponsiveDialogSection>

              <ResponsiveDialogSection delay={0.2}>
                <div className="space-y-2">
                  <Label htmlFor="modal-rec">{t("Recomendações Específicas")}</Label>
                  <Textarea
                    id="modal-rec"
                    placeholder={t("Instrumentos, estilo, andamento, tonalidade...")}
                    value={recommendations}
                    onChange={(e) => setRecommendations(e.target.value)}
                    className="bg-secondary border-border min-h-[80px]"
                  />
                </div>
              </ResponsiveDialogSection>

              <ResponsiveDialogSection delay={0.3}>
                <div className="space-y-3">
                  <Label>{t("Formato do Resultado *")}</Label>
                  <RadioGroup value={resultFormat} onValueChange={(value) => {
                    if (value === 'pdf' || value === 'audio' || value === 'image') {
                      setResultFormat(value);
                    }
                  }} className="space-y-2">
                    {[
                      { value: 'pdf', label: 'Partitura PDF', icon: FileText },
                      { value: 'audio', label: 'Áudio', icon: Headphones },
                      { value: 'image', label: 'Partitura Imagem', icon: Image },
                    ].map((fmt) => (
                      <div key={fmt.value} className={`flex items-center space-x-3 p-3 rounded-xl border transition-colors cursor-pointer ${
                        resultFormat === fmt.value ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/30'
                      }`}>
                        <RadioGroupItem value={fmt.value} id={`modal-${fmt.value}`} />
                        <Label htmlFor={`modal-${fmt.value}`} className="flex items-center gap-2 cursor-pointer flex-1">
                          <fmt.icon className="w-4 h-4 text-muted-foreground" />
                          {fmt.label}
                        </Label>
                      </div>
                    ))}
                  </RadioGroup>
                </div>
              </ResponsiveDialogSection>


              <ResponsiveDialogSection delay={0.35}>
                <div className="space-y-2">
                  <Label htmlFor="modal-comment">{t("Comentário sobre o resultado")}</Label>
                  <Textarea
                    id="modal-comment"
                    placeholder={t("Observações adicionais...")}
                    value={resultComment}
                    onChange={(e) => setResultComment(e.target.value)}
                    className="bg-secondary border-border min-h-[60px]"
                  />
                </div>
              </ResponsiveDialogSection>

              <ResponsiveDialogSection delay={0.4}>
                <div className="space-y-3">
                  <Label htmlFor="task-files-input">{t('Ficheiros')} * (max. {MAX_FILES})</Label>
                  <FileDropzone
                    id="task-files-input"
                    label={t("Selecionar ficheiros")}
                    multiple
                    accept={allowedAccept}
                    maxSize={MAX_FILE_SIZE}
                    disabled={files.length >= MAX_FILES}
                    onFiles={handleFilesSelected}
                    hint={
                      serviceType === 'transcricao'
                        ? 'Apenas imagens e áudios (MP3, WAV, AAC, JPG, PNG) — máx. 20MB cada'
                        : 'PDFs, imagens e áudios (MP3, WAV, AAC, PDF, JPG, PNG) — máx. 20MB cada'
                    }
                  />

                  {files.length > 0 && (
                    <div className="space-y-2">
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                        <p className="text-xs text-muted-foreground">
                          {files.length} ficheiro{files.length > 1 ? 's' : ''} anexado{files.length > 1 ? 's' : ''} · {(files.reduce((total, item) => total + item.file.size, 0) / (1024 * 1024)).toFixed(1)} MB no total
                        </p>
                        <div className="flex flex-wrap items-center gap-2">
                          <Button type="button" variant="outline" size="sm" className="h-7 text-xs" onClick={toggleSelectAll} disabled={isSubmitting}>
                            {selectedFileIds.length === files.length ? t('Desmarcar todos') : t('Selecionar todos')}
                          </Button>
                          {selectedFileIds.length > 0 && (
                            <Button type="button" variant="ghost" size="sm" className="h-7 text-xs text-destructive hover:text-destructive" onClick={() => removeFiles(selectedFileIds)} disabled={isSubmitting}>
                              <X className="mr-1 h-3.5 w-3.5" /> Remover selecionados ({selectedFileIds.length})
                            </Button>
                          )}
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-7 text-xs text-destructive hover:text-destructive"
                          onClick={removeAllFiles}
                          disabled={isSubmitting}
                          aria-label={t("Remover todos os ficheiros selecionados")}
                        >
                          <X className="w-3.5 h-3.5 mr-1" />
                          {t("Remover todos")}
                        </Button>
                        </div>
                      </div>
                      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2" aria-label={t("Ficheiros selecionados")}>
                        {files.map((file) => (
                          <li key={file.id} className={`${file.type === 'audio' ? 'surface-violet' : file.type === 'image' ? 'surface-green' : 'surface-blue'} min-w-0 overflow-hidden rounded-xl border p-3`}>
                            <div className="mb-2 flex items-start gap-2">
                              <input
                                type="checkbox"
                                checked={selectedFileIds.includes(file.id)}
                                onChange={(event) => toggleFileSelection(file.id, event.target.checked)}
                                disabled={isSubmitting}
                                aria-label={`${t('Selecionar')} ${file.file.name}`}
                                className="mt-1 h-4 w-4 shrink-0 accent-primary"
                              />
                              <div className="flex min-w-0 flex-1 items-start gap-2">
                                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-card/70">{getFileIcon(file.type)}</div>
                                <div className="min-w-0 flex-1">
                                  <span className="block break-words text-sm font-semibold text-foreground">{file.file.name}</span>
                                  <span className="mt-0.5 block text-xs text-muted-foreground">{(file.file.size / (1024 * 1024)).toFixed(1)} MB · {file.type === 'audio' ? 'Áudio' : file.type === 'image' ? 'Imagem' : 'PDF'}</span>
                                </div>
                                <Button type="button" variant="ghost" size="icon" className="h-8 w-8 shrink-0" onClick={() => removeFile(file.id)} disabled={isSubmitting} aria-label={`${t('Remover')} ${file.file.name}`}>
                                  <X className="h-4 w-4" />
                                </Button>
                              </div>
                            </div>
                            {file.type === 'image' && (
                              <a href={file.preview} target="_blank" rel="noreferrer" aria-label={`${t('Ampliar imagem')} ${file.file.name}`} className="block overflow-hidden rounded-lg border border-border/70 bg-background/50">
                                <img src={file.preview} alt={file.file.name} className="h-40 w-full object-contain" />
                              </a>
                            )}
                            {file.type === 'document' && (
                              <iframe title={`${t('Pré-visualização do PDF')} — ${file.file.name}`} src={file.preview} className="h-56 w-full rounded-lg border border-border bg-background" />
                            )}
                            {file.type === 'audio' && (
                              <audio controls preload="metadata" src={file.preview} className="w-full" aria-label={`${t('Reproduzir')} ${file.file.name}`} />
                            )}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <UploadProgressList items={uploadProgress} />
                </div>
              </ResponsiveDialogSection>
            </div>
          </ResponsiveDialogBody>
          <ResponsiveDialogFooter>
            <Button variant="outline" onClick={() => setShowFormModal(false)} className="w-full sm:w-auto">
              {t("Cancelar")}
            </Button>
            <Button
              variant="premium"
              onClick={handleSubmit}
              disabled={isSubmitting || !title || files.length === 0}
              className="w-full sm:w-auto"
            >
              {isSubmitting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Enviar ({serviceCost} {serviceCost === 1 ? 'crédito' : 'créditos'} · {serviceKz} Kz)
            </Button>
          </ResponsiveDialogFooter>
        </ResponsiveDialogContent>
      </ResponsiveDialog>
    </Layout>
  );
}