import { useLanguage } from '@/contexts/LanguageContext';
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, MessageSquare, Star, Trash2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Layout } from "@/components/layout/Layout";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

type Review = {
  id: string;
  task_id: string;
  user_id: string;
  rating: number;
  comment: string;
  created_at: string;
  taskTitle: string | null;
  clientName: string | null;
};

export default function AdminAvaliacoes() {
  const { t } = useLanguage();
  const { user, isAdmin, isLoading } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [items, setItems] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState<string | null>(null);

  useEffect(() => {
    if (isLoading) return;
    if (!user) { navigate("/login"); return; }
    if (!isAdmin) { navigate("/dashboard"); return; }
    const loadReviews = async () => {
      try {
        const { data: reviewData, error: reviewError } = await supabase
          .from("task_reviews")
          .select("*")
          .order("created_at", { ascending: false });

        if (reviewError) throw reviewError;

        const reviews = reviewData ?? [];
        if (reviews.length === 0) {
          setItems([]);
          return;
        }

        const taskIds = [...new Set(reviews.map((review) => review.task_id))];
        const userIds = [...new Set(reviews.map((review) => review.user_id))];
        const [{ data: tasks, error: tasksError }, { data: profiles, error: profilesError }] = await Promise.all([
          supabase.from("tasks").select("id, title").in("id", taskIds),
          supabase.from("profiles").select("user_id, full_name").in("user_id", userIds),
        ]);

        if (tasksError || profilesError) {
          toast({ title: "Aviso", description: "Alguns nomes ou títulos não puderam ser carregados.", variant: "destructive" });
        }

        const taskTitles = new Map((tasks ?? []).map((task) => [task.id, task.title]));
        const clients = new Map((profiles ?? []).map((profile) => [profile.user_id, profile]));
        setItems(reviews.map((review) => {
          const client = clients.get(review.user_id);
          return {
            ...review,
            taskTitle: taskTitles.get(review.task_id) ?? null,
            clientName: client?.full_name ?? null,
          };
        }));
      } catch {
        toast({ title: "Erro", description: "Não foi possível carregar as avaliações.", variant: "destructive" });
      } finally {
        setLoading(false);
      }
    };

    void loadReviews();
  }, [user, isAdmin, isLoading, navigate, toast]);

  const remove = async (id: string) => {
    setDeleting(id);
    const { error } = await supabase.from("task_reviews").delete().eq("id", id);
    if (error) toast({ title: "Não foi possível eliminar", description: "Apenas a administração pode eliminar comentários.", variant: "destructive" });
    else { setItems(rows => rows.filter(row => row.id !== id)); toast({ title: "Comentário eliminado" }); }
    setDeleting(null);
  };

  return <Layout showFooter={false}><div className="container mx-auto max-w-5xl px-4 py-8">
    <Button variant="outline" size="sm" onClick={() => navigate("/admin")} className="mb-5"><ArrowLeft className="mr-2 h-4 w-4" />{t("Painel administrativo")}</Button>
    <div className="mb-7 flex items-center gap-3"><div className="rounded-2xl bg-gradient-to-br from-emerald-800 to-amber-500 p-3 text-white"><MessageSquare /></div><div><h1 className="text-3xl font-bold">{t("Avaliações dos clientes")}</h1><p className="text-muted-foreground">{t("Comentários e níveis de satisfação.")}</p></div></div>
    {loading ? <div className="flex justify-center py-16"><Loader2 className="animate-spin" /></div> : items.length === 0 ? <div className="surface-solid rounded-2xl p-10 text-center">{t("Ainda não existem avaliações.")}</div> : <div className="space-y-4">{items.map(item => <article key={item.id} className="surface-solid rounded-2xl p-5">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-3"><div className="min-w-0"><p className="font-semibold">{item.taskTitle || `${t("Tarefa")} ${item.task_id.slice(0, 8)}`}</p><p className="text-sm text-muted-foreground">{t("Cliente")}: {item.clientName || "—"}</p><p className="text-xs text-muted-foreground">{t("Tarefa")} {item.task_id.slice(0, 8)} · {new Date(item.created_at).toLocaleString("pt-AO")}</p></div><div className="flex shrink-0 text-amber-600" aria-label={item.rating + " de 5 estrelas"}>{Array.from({ length: 5 }, (_, i) => <Star key={i} size={18} className={i < item.rating ? "fill-current" : "opacity-25"} />)}</div></div>
      <p className="whitespace-pre-wrap">{item.comment}</p><div className="mt-4 flex justify-end"><Button variant="destructive" size="sm" disabled={deleting === item.id} onClick={() => void remove(item.id)}>{deleting === item.id ? <Loader2 className="animate-spin" /> : <Trash2 className="mr-2 h-4 w-4" />}{t('Eliminar comentário')}</Button></div>
    </article>)}</div>}
  </div></Layout>;
}
