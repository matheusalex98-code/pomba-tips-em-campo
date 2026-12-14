import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";

import { Card, EmptyState, ErrorState, LoadingState, StatTile } from "@/components/painel/ui";
import { fmtInt, fmtNum, fmtPct, fmtSaldo, painelQueryOptions } from "@/lib/painel";

export const Route = createFileRoute("/ligas")({
  head: () => ({
    meta: [
      { title: "Ligas — Painel PombaTips" },
      {
        name: "description",
        content:
          "Médias de gols, escanteios e cartões e a classificação das grandes ligas europeias.",
      },
      { property: "og:title", content: "Ligas — Painel PombaTips" },
      {
        property: "og:description",
        content:
          "Médias de gols, escanteios e cartões e a classificação das grandes ligas europeias.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LigasPage,
});

function LigasPage() {
  const { data, isPending, refetch } = useQuery(painelQueryOptions);
  if (!data) {
    return isPending ? <LoadingState /> : <ErrorState onRetry={() => void refetch()} />;
  }
  const ligas = data.ligas ?? [];
  return (
    <div>
      <h2 className="font-display text-2xl font-bold uppercase tracking-wide">
        Ligas
        {data.temporada ? (
          <span className="ml-2 text-base font-medium text-muted-foreground">
            Temporada {data.temporada}
          </span>
        ) : null}
      </h2>
      {ligas.length === 0 ? (
        <div className="mt-3">
          <EmptyState>Nenhuma liga disponível no momento.</EmptyState>
        </div>
      ) : (
        <div className="mt-3 space-y-4">
          {ligas.map((liga) => {
            const m = liga.medias;
            const tabela = liga.classificacao ?? [];
            return (
              <Card key={liga.codigo}>
                <h3 className="font-display text-2xl font-bold leading-none text-primary">
                  {liga.nome ?? liga.codigo}
                </h3>
                <p className="mt-1 text-xs text-muted-foreground">
                  {[
                    liga.pais,
                    liga.jogos_disputados != null
                      ? `${fmtInt(liga.jogos_disputados)} jogos disputados`
                      : null,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
                <div className="mt-3 grid grid-cols-3 gap-2">
                  <StatTile valor={fmtNum(m?.gols, 2)} rotulo="Gols por jogo" />
                  <StatTile valor={fmtNum(m?.escanteios)} rotulo="Escanteios por jogo" />
                  <StatTile valor={fmtNum(m?.cartoes)} rotulo="Cartões por jogo" />
                  <StatTile valor={fmtPct(m?.over25_pct)} rotulo="Mais de 2,5 gols" />
                  <StatTile valor={fmtPct(m?.btts_pct)} rotulo="Ambas marcam" />
                  <StatTile valor={fmtPct(m?.mandante_vence_pct)} rotulo="Vitória do mandante" />
                </div>
                {tabela.length > 0 ? (
                  <details className="group mt-4 border-t border-border pt-3">
                    <summary className="cursor-pointer text-sm font-semibold text-foreground marker:text-primary">
                      Classificação ({tabela.length} times)
                    </summary>
                    <table className="mt-3 w-full text-sm tabular-nums">
                      <thead>
                        <tr className="text-xs text-muted-foreground">
                          <th scope="col" className="w-8 pb-2 text-left font-medium">
                            #
                          </th>
                          <th scope="col" className="pb-2 text-left font-medium">
                            Time
                          </th>
                          <th scope="col" className="w-10 pb-2 text-right font-medium">
                            <abbr title="Pontos" className="no-underline">
                              Pts
                            </abbr>
                          </th>
                          <th scope="col" className="w-10 pb-2 text-right font-medium">
                            <abbr title="Jogos" className="no-underline">
                              J
                            </abbr>
                          </th>
                          <th scope="col" className="w-12 pb-2 text-right font-medium">
                            <abbr title="Saldo de gols" className="no-underline">
                              SG
                            </abbr>
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {tabela.map((t, i) => (
                          <tr key={t.time ?? i} className="border-t border-border">
                            <td className="py-2 text-muted-foreground">{fmtInt(t.pos)}</td>
                            <td className="py-2 font-medium text-foreground">{t.time ?? "–"}</td>
                            <td className="py-2 text-right font-display text-lg font-semibold text-foreground">
                              {fmtInt(t.pontos)}
                            </td>
                            <td className="py-2 text-right text-muted-foreground">
                              {fmtInt(t.jogos)}
                            </td>
                            <td className="py-2 text-right text-muted-foreground">
                              {fmtSaldo(t.saldo)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </details>
                ) : null}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
