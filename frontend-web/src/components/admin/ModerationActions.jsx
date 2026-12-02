import { useState } from "react";
import { Check, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import api from "@/api/axios";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";

export default function ModerationActions({ post, queue, onRefresh }) {
  const navigate = useNavigate();
  const [action, setAction] = useState(null);
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const rejecting = action === "rejection";

  function open(nextAction) {
    setAction(nextAction);
    setReason("");
    setError("");
  }

  async function submit(event) {
    event.preventDefault();
    if (submitting || (rejecting && !reason.trim())) return;
    setError("");
    setSubmitting(true);

    try {
      await api.post(`/api/admin/posts/${post.id}/moderation`, {
        action,
        reason: rejecting ? reason.trim() : null,
        moderation_revision: post.moderation_revision,
      });
      toast.success(rejecting ? "Anúncio rejeitado." : "Anúncio aprovado e publicado.");
      navigate(queue, { replace: true });
    } catch (err) {
      const response = err.response;
      if (response?.status === 409 || response?.status === 404) {
        toast.warning(response.status === 404
          ? "Este anúncio não está mais disponível para revisão."
          : response.data.message);
        setAction(null);
        onRefresh();
      } else {
        setError(response?.data?.errors?.reason?.[0] ?? "Não foi possível registrar a decisão. Tente de novo.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="rounded-2xl bg-card p-5 shadow-xs" aria-labelledby="moderation-heading">
      <h2 id="moderation-heading" className="font-heading text-2xl tracking-tight">Decisão de moderação</h2>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button size="md" onClick={() => open("approval")}><Check /> Aprovar anúncio</Button>
        <Button size="md" variant="destructive" onClick={() => open("rejection")}><X /> Rejeitar anúncio</Button>
      </div>
      <Dialog open={action !== null} onOpenChange={(open) => !open && !submitting && setAction(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{rejecting ? "Rejeitar anúncio?" : "Aprovar anúncio?"}</DialogTitle>
            <DialogDescription>
              {rejecting
                ? "O motivo será exibido ao anunciante em Meus anúncios."
                : "O anúncio ficará disponível no catálogo."}
            </DialogDescription>
          </DialogHeader>
          <form className="flex flex-col gap-4" onSubmit={submit}>
            {rejecting && (
              <div className="grid gap-2">
                <Label htmlFor="moderation-reason">Motivo da rejeição</Label>
                <Textarea
                  id="moderation-reason"
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                  placeholder="Explique o que o anunciante precisa ajustar."
                  required
                  disabled={submitting}
                  maxLength={1000}
                />
              </div>
            )}
            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
            <DialogFooter className="mx-0 mb-0 rounded-none border-t-0 bg-transparent p-0">
              <Button type="button" variant="outline" size="md" disabled={submitting} onClick={() => setAction(null)}>
                Voltar
              </Button>
              <Button type="submit" variant={rejecting ? "destructive" : "default"} size="md" disabled={submitting || (rejecting && !reason.trim())}>
                {submitting && <Spinner />}
                {rejecting ? "Confirmar rejeição" : "Aprovar e publicar"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  );
}
