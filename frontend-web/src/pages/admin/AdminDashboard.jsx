import { useEffect, useState } from "react";
import { ArrowRight, ClipboardList, FileCheck, HandHeart, Users } from "lucide-react";
import { Link } from "react-router-dom";
import api from "@/api/axios";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { postTypes } from "@/lib/posts";

const metrics = [
  { key: "pending_posts", label: "Aguardando moderação", icon: ClipboardList },
  { key: "active_posts", label: "Anúncios publicados", icon: FileCheck },
  { key: "users", label: "Usuários cadastrados", icon: Users },
  { key: "completed_adoptions", label: "Adoções concluídas", icon: HandHeart },
];

const numberFormat = new Intl.NumberFormat("pt-BR");

export default function AdminDashboard() {
  const [summary, setSummary] = useState(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    api.get("/api/admin/dashboard", { signal: controller.signal })
      .then(({ data }) => setSummary(data))
      .catch(() => {
        if (!controller.signal.aborted) setError(true);
      });
    return () => controller.abort();
  }, [attempt]);

  if (error) {
    return (
      <div className="rounded-2xl bg-card p-6 shadow-xs">
        <p role="alert">Não foi possível carregar os indicadores.</p>
        <Button className="mt-3" variant="outline" onClick={() => {
          setError(false);
          setAttempt((current) => current + 1);
        }}>
          Tentar de novo
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6" aria-busy={!summary}>
      <dl className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map(({ key, label, icon: Icon }) => (
          <div key={key} className="min-w-0 rounded-2xl bg-card p-5 shadow-xs">
            <div className="mb-4 flex size-10 items-center justify-center rounded-xl bg-secondary text-foreground">
              <Icon className="size-5" aria-hidden="true" />
            </div>
            <dt className="text-sm text-muted-foreground">{label}</dt>
            <dd className="mt-1 font-heading text-4xl tabular-nums">
              {summary ? numberFormat.format(summary[key]) : <Skeleton className="h-10 w-16" />}
            </dd>
          </div>
        ))}
      </dl>
      <section className="rounded-2xl bg-card p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="font-heading text-2xl tracking-tight">Fila de moderação</h2>
          <Button asChild size="md">
            <Link to="/admin/moderation">Abrir fila <ArrowRight /></Link>
          </Button>
        </div>
        <ul className="mt-5 grid gap-3 sm:grid-cols-3">
          {Object.entries(postTypes).map(([type, { label }]) => (
            <li key={type}>
              <Link to={`/admin/moderation?type=${type}`} className="flex items-center justify-between gap-3 rounded-xl bg-secondary/50 px-4 py-3 text-sm transition-colors hover:bg-secondary">
                {label}
                {summary ? (
                  <span className="font-semibold tabular-nums">{numberFormat.format(summary.pending_by_type[type] ?? 0)}</span>
                ) : <Skeleton className="h-5 w-8" />}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
