import { ArrowRight, ClipboardList, PawPrint } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { usePaginatedList } from "@/hooks/usePaginatedList";
import { animalSpecies, postTypes } from "@/lib/posts";

const dateFormat = new Intl.DateTimeFormat("pt-BR", { dateStyle: "medium" });

function QueueItem({ post, search }) {
  const type = postTypes[post.type];
  return (
    <li className="flex flex-wrap items-center gap-4 rounded-2xl bg-card p-4 shadow-xs">
      <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-secondary text-muted-foreground">
        {post.cover_url
          ? <img src={post.cover_url} alt="" loading="lazy" className="size-full object-cover" />
          : <PawPrint className="size-6" aria-hidden="true" />}
      </div>
      <div className="min-w-0 flex-1 basis-48">
        <Badge variant={type.variant}>{type.label}</Badge>
        <h2 className="mt-1 text-lg leading-tight wrap-break-word">{post.title}</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {animalSpecies[post.animal.species]} · {post.municipality.name}, {post.municipality.state}
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          {post.user.name} · Criado em {dateFormat.format(new Date(post.created_at))}
        </p>
      </div>
      <Button asChild variant="outline" size="md">
        <Link to={{ pathname: `/admin/moderation/${post.id}`, search }} aria-label={`Revisar anúncio: ${post.title}`}>
          Revisar <ArrowRight />
        </Link>
      </Button>
    </li>
  );
}

function QueueResults({ search }) {
  const { items, error, loading, loaded, hasMore, loadMore, retry } =
    usePaginatedList(`/api/admin/posts${search}`);

  return (
    <div className="flex flex-col gap-4" aria-busy={loading}>
      {loaded && items.length > 0 && (
        <ul className="grid gap-3">
          {items.map((post) => <QueueItem key={post.id} post={post} search={search} />)}
        </ul>
      )}
      {!loaded && loading && <Skeleton className="h-28 rounded-2xl" />}
      {loaded && items.length === 0 && (
        <Empty variant="card">
          <EmptyHeader>
            <EmptyMedia variant="brand"><ClipboardList /></EmptyMedia>
            <EmptyTitle>Nenhum anúncio pendente</EmptyTitle>
            <EmptyDescription>
              {search ? "Não há anúncios desse tipo na fila." : "Todos os anúncios da fila já foram revisados."}
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      )}
      {error ? (
        <div className="flex flex-wrap items-center gap-3" role="alert">
          <p>Não foi possível carregar a fila.</p>
          <Button variant="outline" onClick={retry}>Tentar de novo</Button>
        </div>
      ) : loaded && hasMore && (
        <Button className="self-start" variant="outline" onClick={loadMore} disabled={loading}>
          {loading ? "Carregando…" : "Carregar mais"}
        </Button>
      )}
    </div>
  );
}

export default function ModerationQueue() {
  const [params] = useSearchParams();
  const type = params.get("type");
  const activeType = Object.hasOwn(postTypes, type) ? type : "";
  const search = activeType ? `?type=${activeType}` : "";

  return (
    <div className="flex flex-col gap-4">
      <nav aria-label="Filtrar por tipo" className="flex flex-wrap gap-2">
        {Object.entries({ "": { label: "Todos" }, ...postTypes }).map(([value, { label }]) => (
          <Button asChild key={value} variant={value === activeType ? "default" : "outline"} size="md">
            <Link to={value ? `?type=${value}` : "/admin/moderation"} aria-current={value === activeType ? "true" : undefined}>
              {label}
            </Link>
          </Button>
        ))}
      </nav>
      <QueueResults key={search} search={search} />
    </div>
  );
}
