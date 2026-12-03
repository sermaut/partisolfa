import { useLanguage } from '@/contexts/LanguageContext';
import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  ArrowLeft,
  Clock, 
  CheckCircle, 
  AlertCircle,
  Music,
  FileMusic,
  Download,
  Calendar,
  FileAudio,
  Image,
  File,
  FileText,
  Loader2
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Layout } from '@/components/layout/Layout';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { TaskReview } from '@/components/TaskReview';

interface Task {
  id: string;
  title: string;
  service_type: string;
  status: string;
  created_at: string;
  updated_at: string;
  credits_used: number;
  voice_count: number | null;
  description: string | null;
  recommendations: string | null;
}

interface TaskFile {
  id: string;
  file_name: string;
  file_path: string;
  file_type: string;
  file_size: number | null;
  is_result: boolean;
  created_at: string;
}

const statusConfig = {
  pending: { label: 'Pendente', class: 'status-pending', surfaceTone: 'orange', icon: Clock, description: 'A sua solicitação está na fila para processamento.' },
  in_progress: { label: 'Em Progresso', class: 'status-progress', surfaceTone: 'blue', icon: AlertCircle, description: 'A sua solicitação está a ser processada.' },
  completed: { label: 'Concluída', class: 'status-completed', surfaceTone: 'green', icon: CheckCircle, description: 'O resultado está disponível para download.' },
  cancelled: { label: 'Cancelada', class: 'status-cancelled', surfaceTone: 'pink', icon: AlertCircle, description: 'Esta solicitação foi cancelada.' },
};

const serviceLabels: Record<string, string> = {
  aperfeicoamento: 'Aperfeiçoamento (legado)',
  arranjo: 'Arranjo Musical',
  transcricao: 'Transcrição Musical',
  transposicao: 'Transposição Musical (registo antigo)',
  acc: 'Criação de ACCs (legado)',
};


export default function TarefaDetalhe() {
  const { t, language } = useLanguage();
  const { id } = useParams<{ id: string }>();
  const { user, isLoading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  
  const [task, setTask] = useState<Task | null>(null);
  const [files, setFiles] = useState<TaskFile[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [downloadingFile, setDownloadingFile] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/login');
      return;
    }

    if (user && id) {
      fetchTaskDetails();
    }
  }, [user, authLoading, id, navigate]);

  const fetchTaskDetails = async () => {
    try {
      // Fetch task
      const { data: taskData, error: taskError } = await supabase
        .from('tasks')
        .select('*')
        .eq('id', id)
        .single();

      if (taskError) throw taskError;
      setTask(taskData);

      // Fetch files
      const { data: filesData, error: filesError } = await supabase
        .from('task_files')
        .select('*')
        .eq('task_id', id)
        .order('is_result', { ascending: false })
        .order('created_at', { ascending: true });

      if (filesError) throw filesError;
      setFiles(filesData || []);
    } catch (error) {
      console.error('Error fetching task:', error);
      toast({
        title: 'Erro',
        description: 'Não foi possível carregar os detalhes da tarefa.',
        variant: 'destructive',
      });
      navigate('/historico');
    } finally {
      setIsLoading(false);
    }
  };

  const downloadFile = async (file: TaskFile) => {
    setDownloadingFile(file.id);
    try {
      const bucket = file.is_result ? 'result-files' : 'task-files';
      const { data, error } = await supabase.storage
        .from(bucket)
        .download(file.file_path);

      if (error) throw error;

      const url = URL.createObjectURL(data);
      const a = document.createElement('a');
      a.href = url;
      a.download = file.file_name;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      toast({
        title: 'Download concluído',
        description: `${file.file_name} foi descarregado.`,
      });
    } catch (error) {
      console.error('Download error:', error);
      toast({
        title: 'Erro no download',
        description: 'Não foi possível descarregar o ficheiro.',
        variant: 'destructive',
      });
    } finally {
      setDownloadingFile(null);
    }
  };

  const getFileIcon = (type: string) => {
    switch (type) {
      case 'audio':
        return <FileAudio className="w-5 h-5 text-report" />;
      case 'image':
        return <Image className="w-5 h-5 text-success" />;
      case 'document':
        return <FileText className="w-5 h-5 text-primary" />;
      default:
        return <File className="w-5 h-5 text-info" />;
    }
  };

  const getFileSurface = (type: string) => {
    switch (type) {
      case 'audio':
        return 'surface-violet';
      case 'image':
        return 'surface-green';
      case 'document':
        return 'surface-blue';
      default:
        return 'surface-cyan';
    }
  };

  const getFileTypeLabel = (type: string) => {
    switch (type) {
      case 'audio':
        return 'Áudio';
      case 'image':
        return 'Imagem';
      case 'document':
        return 'Documento PDF';
      default:
        return 'Ficheiro';
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString(language === 'fr' ? 'fr-FR' : 'pt-AO', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatFileSize = (size: number | null) => {
    if (!size) return '';
    if (size < 1024) return `${size} B`;
    if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
    return `${(size / 1024 / 1024).toFixed(2)} MB`;
  };

  const limitTitleWords = (title: string, maxWords = 12) => {
    const words = title.trim().split(/\s+/);
    if (words.length <= maxWords) return title;
    return words.slice(0, maxWords).join(' ') + '…';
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

  if (!task) return null;

  const status = statusConfig[task.status as keyof typeof statusConfig];
  const StatusIcon = status.icon;
  const uploadedFiles = files.filter((f) => !f.is_result);
  const resultFiles = files.filter((f) => f.is_result);

  return (
    <Layout showFooter={false}>
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          {/* Header */}
          <div className="mb-8">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate('/historico')}
              className="mb-4"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              {t("Voltar ao histórico")}
            </Button>

            <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
              <div className="flex items-start gap-4 min-w-0 flex-1">
                <div className="w-14 h-14 rounded-xl bg-gradient-gold/20 flex items-center justify-center flex-shrink-0">
                  {task.service_type === 'arranjo' ? (
                    <FileMusic className="w-7 h-7 text-primary" />
                  ) : (
                    <Music className="w-7 h-7 text-primary" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <h1 className="font-display text-2xl md:text-3xl font-bold mb-1 line-clamp-2 break-words" title={task.title}>
                    {limitTitleWords(task.title)}
                  </h1>
                  <p className="text-muted-foreground">
                    {t(serviceLabels[task.service_type as keyof typeof serviceLabels] || task.service_type)}
                  </p>
                </div>
              </div>

              <span className={`self-start md:self-auto flex-shrink-0 px-4 py-2 rounded-full text-sm font-medium ${status.class} flex items-center gap-2`}>
                <StatusIcon className="w-4 h-4" />
                {t(status.label)}
              </span>
            </div>

          </div>

          {/* Status Message */}
          <div className={`surface-${status.surfaceTone} rounded-xl border p-4 sm:p-5 mb-6`}>
            <div className="flex items-start gap-3">
              <div className="mt-0.5 rounded-lg bg-card/70 p-2 text-primary">
                <StatusIcon className="h-5 w-5" />
              </div>
              <p className="min-w-0 flex-1 pt-1 leading-relaxed text-foreground">{t(status.description)}</p>
            </div>
          </div>

          {/* Result Files */}
          {resultFiles.length > 0 && (
            <section className="surface-green rounded-2xl border p-4 sm:p-6 mb-6">
              <div className="mb-4 flex items-center gap-3">
                <div className="icon-container-success flex h-11 w-11 shrink-0 items-center justify-center rounded-xl">
                  <Download className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <h2 className="font-display text-lg font-semibold text-foreground">{t("Resultado Disponível")}</h2>
                  <p className="mt-0.5 text-sm text-muted-foreground">{t("Os ficheiros do seu resultado estão prontos para descarregar.")}</p>
                </div>
              </div>
              <div className="space-y-3">
                {resultFiles.map((file) => (
                  <div
                    key={file.id}
                    className={`${getFileSurface(file.file_type)} flex flex-col gap-3 rounded-xl border p-3 sm:flex-row sm:items-center sm:justify-between sm:p-4`}
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-card/70 shadow-sm">
                        {getFileIcon(file.file_type)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="break-words font-semibold text-foreground" title={file.file_name}>{file.file_name}</p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {formatFileSize(file.file_size)} · {t(getFileTypeLabel(file.file_type))}
                        </p>
                      </div>
                    </div>
                    <Button
                      variant="premium"
                      size="sm"
                      onClick={() => downloadFile(file)}
                      disabled={downloadingFile === file.id}
                      className="min-h-11 w-full shrink-0 sm:w-auto"
                    >
                      {downloadingFile === file.id ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <>
                          <Download className="w-4 h-4 mr-2" />
                          {t("Descarregar")}
                        </>
                      )}
                    </Button>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Collapsible sections - other details */}
          <details className="surface-blue mb-4 overflow-hidden rounded-xl border group" open={resultFiles.length === 0}>
            <summary className="flex cursor-pointer items-center justify-between gap-3 p-5 font-display text-lg font-semibold text-foreground">
              {t("Detalhes da Solicitação")}
              <span className="text-sm text-muted-foreground transition-transform group-open:rotate-180">▼</span>
            </summary>
            <div className="px-5 pb-5 grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <div className="flex items-center gap-2 mb-1 text-sm text-muted-foreground">
                  <Calendar className="w-4 h-4" /> {t('Data de Criação')}
                </div>
                <p className="text-sm">{formatDate(task.created_at)}</p>
              </div>
              <div>
                <div className="flex items-center gap-2 mb-1 text-sm text-muted-foreground">
                  <Clock className="w-4 h-4" /> {t("Última Actualização")}
                </div>
                <p className="text-sm">{formatDate(task.updated_at)}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground mb-1">{t("Prazo máximo")}</p>
                <p className="text-sm font-medium">{t('Até 3 dias após a criação')}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground mb-1">{t('Vozes ou partições')}</p>
                <p className="text-sm font-medium">{task.voice_count ?? '—'}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground mb-1">{t("Créditos utilizados")}</p>
                <p className="text-sm font-medium">{task.credits_used}</p>
              </div>
            </div>
          </details>

          {task.description && (
            <details className="surface-cyan mb-4 overflow-hidden rounded-xl border group">
              <summary className="flex cursor-pointer items-center justify-between gap-3 p-5 font-display text-lg font-semibold text-foreground">
                {t("Descrição")}
                <span className="text-sm text-muted-foreground group-open:rotate-180 transition-transform">▼</span>
              </summary>
              <p className="px-5 pb-5 text-muted-foreground whitespace-pre-wrap">{task.description}</p>
            </details>
          )}

          {task.recommendations && (
            <details className="surface-violet mb-4 overflow-hidden rounded-xl border group">
              <summary className="flex cursor-pointer items-center justify-between gap-3 p-5 font-display text-lg font-semibold text-foreground">
                {t("Recomendações")}
                <span className="text-sm text-muted-foreground group-open:rotate-180 transition-transform">▼</span>
              </summary>
              <p className="px-5 pb-5 text-muted-foreground whitespace-pre-wrap">{task.recommendations}</p>
            </details>
          )}

          <TaskReview taskId={id!} taskStatus={task.status} />

          {/* Uploaded Files */}
          {uploadedFiles.length > 0 && (
            <details className="surface-green mb-4 overflow-hidden rounded-xl border group">
              <summary className="flex cursor-pointer items-center justify-between gap-3 p-5 font-display text-lg font-semibold text-foreground">
                {t('Ficheiros Enviados')} ({uploadedFiles.length})
                <span className="text-sm text-muted-foreground group-open:rotate-180 transition-transform">▼</span>
              </summary>
              <div className="px-5 pb-5 space-y-3">
                {uploadedFiles.map((file) => (
                  <div
                    key={file.id}
                    className={`${getFileSurface(file.file_type)} flex flex-col gap-3 rounded-xl border p-3 sm:flex-row sm:items-center sm:justify-between sm:p-4`}
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-card/70 shadow-sm">
                        {getFileIcon(file.file_type)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="break-words font-semibold text-foreground" title={file.file_name}>{file.file_name}</p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {formatFileSize(file.file_size)} · {getFileTypeLabel(file.file_type)}
                        </p>
                      </div>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => downloadFile(file)}
                      disabled={downloadingFile === file.id}
                      className="min-h-11 w-full shrink-0 sm:w-auto"
                    >
                      {downloadingFile === file.id ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Download className="w-4 h-4" />
                      )}
                    </Button>
                  </div>
                ))}

              </div>
            </details>
          )}

        </motion.div>
      </div>
    </Layout>
  );
}
