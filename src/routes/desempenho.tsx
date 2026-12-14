import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";

import { EmptyState, ErrorState, LoadingState, Meter, Panel } from "@/components/painel/ui";
import { fmtInt, fmtProb, painelQueryOptions } from "@/lib/painel";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/desempenho")({
  head: () => ({
    meta: [
      { title: "Acertos das dicas — PombaTips" },
      {
        name: "description",
        content: "Taxa de acerto das dicas no teste da temporada, no geral e por mercado.",
      },
      { property: "og:title", content: "Acertos das dicas — PombaTips" },
      {
        property: "og:description",
        content: "Taxa de acerto das dicas no teste da temporada, no geral e por mercado.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: DesempenhoPage,
});

function DesempenhoPage() {
  const { data, isPending, refetch } = useQuery(painelQueryOptions);
  if (!data) {
    return isPending ? <LoadingState /> : <ErrorState onRetry={() => void refetch()} />;
  }
  const d = data.desempenho;
  if (!d) return <EmptyState>O teste das dicas ainda não foi calculado.</EmptyState>;

  const desligados = new Set(d.mercados_desligados ?? []);
  const mercados = d.por_mercado ?? [];
  const ativos = mercados.filter((m) => !(m.ativo === false || (m.mercado_id != null && desligados.has(m.mercado_id))));
  const inativos = mercados.filter((m) => !ativos.includes(m));

  return (
    <div className="pt-4">
      <Panel className="p-5">
      <p className="text-sm text-muted-foreground">Acerto das dicas na temporada</p>
      <p className="wide mt-1 text-7xl font-extrabold leading-none tracking-tight text-primary">
        {fmtProb(d.taxa)}
      </p>
      <p className="mt-3 text-sm text-foreground">
        {fmtInt(d.acertos)} acertos em {fmtInt(d.dicas)} dicas
      </p>
      {d.descricao ? (
        <p className="mt-3 max-w-prose text-sm leading-relaxed text-muted-foreground">{d.descricao}</p>
      ) : null}
      </Panel>

      <h2 className="mt-8 px-1 text-base font-semibold text-foreground">Por mercado</h2>
      <p className="mt-1 px-1 text-xs text-muted-foreground">
        A barra é o acerto real. O risco branco é a chance que o modelo previa em média: barra
        passando do risco quer dizer que o modelo foi conservador.
      </p>
      {mercados.length === 0 ? (
        <EmptyState>Sem dados por mercado.</EmptyState>
      ) : (
        <Panel className="mt-3 px-4">
        <ul className="divide-y divide-border">
          {[...ativos, ...inativos].map((m, i) => {
            const off = inativos.includes(m);
            return (
              <li key={m.mercado_id ?? m.mercado ?? i} className="py-3">
                <div className="flex items-baseline gap-3">
                  <span className={cn("min-w-0 flex-1 text-sm", off ? "text-muted-foreground" : "text-foreground")}>
                    {m.mercado ?? "–"}
                    {off ? <span className="ml-2 text-xs">desligado</span> : null}
                  </span>
                  <span
                    className={cn(
                      "wide shrink-0 text-base font-bold",
                      off ? "text-muted-foreground" : "text-foreground",
                    )}
                  >
                    {fmtProb(m.taxa)}
                  </span>
                </div>
                <div className="mt-2">
                  <Meter value={m.taxa} destaque={!off} marca={m.chance_media_prevista} />
                </div>
                <p className="mt-1.5 text-xs text-muted-foreground">
                  {fmtInt(m.acertos)} de {fmtInt(m.dicas)} dicas, previsto {fmtProb(m.chance_media_prevista)}
                </p>
              </li>
            );
          })}
        </ul>
        </Panel>
      )}
    </div>
  );
}
