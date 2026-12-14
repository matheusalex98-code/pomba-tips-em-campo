import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";

import { Card, EmptyState, ErrorState, LoadingState } from "@/components/painel/ui";
import { fmtInt, fmtProb, painelQueryOptions } from "@/lib/painel";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/desempenho")({
  head: () => ({
    meta: [
      { title: "Desempenho das dicas — Painel PombaTips" },
      {
        name: "description",
        content: "Taxa de acerto das dicas no teste histórico, no geral e por mercado.",
      },
      { property: "og:title", content: "Desempenho das dicas — Painel PombaTips" },
      {
        property: "og:description",
        content: "Taxa de acerto das dicas no teste histórico, no geral e por mercado.",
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
  if (!d) return <EmptyState>Desempenho ainda não disponível.</EmptyState>;

  const desligados = new Set(d.mercados_desligados ?? []);
  const mercados = d.por_mercado ?? [];

  return (
    <div>
      <h2 className="font-display text-2xl font-bold uppercase tracking-wide">Desempenho</h2>

      <Card className="mt-3">
        <p className="text-xs uppercase tracking-wide text-muted-foreground">
          Taxa geral de acerto no teste
        </p>
        <p className="mt-1 font-display text-7xl font-bold leading-none tabular-nums text-primary">
          {fmtProb(d.taxa)}
        </p>
        <p className="mt-2 text-sm text-foreground">
          {fmtInt(d.acertos)} acertos em {fmtInt(d.dicas)} dicas
        </p>
        {d.descricao ? (
          <p className="mt-3 border-t border-border pt-3 text-sm leading-relaxed text-muted-foreground">
            {d.descricao}
          </p>
        ) : null}
      </Card>

      <h3 className="mt-6 mb-2 font-display text-xl font-semibold uppercase tracking-wide">
        Por mercado
      </h3>
      {mercados.length === 0 ? (
        <EmptyState>Sem dados por mercado.</EmptyState>
      ) : (
        <Card className="px-3">
          <table className="w-full text-sm tabular-nums">
            <thead>
              <tr className="text-xs text-muted-foreground">
                <th scope="col" className="pb-2 text-left font-medium">
                  Mercado
                </th>
                <th scope="col" className="pb-2 pl-2 text-right font-medium">
                  Dicas
                </th>
                <th scope="col" className="pb-2 pl-2 text-right font-medium">
                  Acertos
                </th>
                <th scope="col" className="pb-2 pl-2 text-right font-medium">
                  Taxa
                </th>
                <th scope="col" className="pb-2 pl-2 text-right font-medium">
                  Chance prevista
                </th>
              </tr>
            </thead>
            <tbody>
              {mercados.map((m, i) => {
                const off =
                  m.ativo === false ||
                  (m.mercado_id != null && desligados.has(m.mercado_id)) ||
                  (m.mercado != null && desligados.has(m.mercado));
                return (
                  <tr key={m.mercado_id ?? m.mercado ?? i} className="border-t border-border">
                    <th scope="row" className="py-2.5 text-left font-medium">
                      <span className={cn(off ? "text-muted-foreground" : "text-foreground")}>
                        {m.mercado ?? "–"}
                      </span>
                      {off ? (
                        <span className="ml-2 inline-block rounded-full border border-border bg-muted px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                          desligado
                        </span>
                      ) : null}
                    </th>
                    <td className="py-2.5 pl-2 text-right text-muted-foreground">
                      {fmtInt(m.dicas)}
                    </td>
                    <td className="py-2.5 pl-2 text-right text-muted-foreground">
                      {fmtInt(m.acertos)}
                    </td>
                    <td
                      className={cn(
                        "py-2.5 pl-2 text-right font-display text-lg font-semibold",
                        off ? "text-muted-foreground" : "text-primary",
                      )}
                    >
                      {fmtProb(m.taxa)}
                    </td>
                    <td className="py-2.5 pl-2 text-right text-muted-foreground">
                      {fmtProb(m.chance_media_prevista)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}
