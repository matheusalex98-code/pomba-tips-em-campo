import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";

import { EmptyState, ErrorState, LoadingState, Panel, Stat } from "@/components/painel/ui";
import { fmtInt, fmtNum, fmtPct, fmtSaldo, painelQueryOptions } from "@/lib/painel";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/ligas")({
  head: () => ({
    meta: [
      { title: "Ligas — PombaTips" },
      {
        name: "description",
        content: "Médias de gols, escanteios e cartões e a classificação das grandes ligas europeias.",
      },
      { property: "og:title", content: "Ligas — PombaTips" },
      {
        property: "og:description",
        content: "Médias de gols, escanteios e cartões e a classificação das grandes ligas europeias.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LigasPage,
});

function LigasPage() {
  const { data, isPending, refetch } = useQuery(painelQueryOptions);
  const [escolhida, setEscolhida] = useState<string | null>(null);
  if (!data) {
    return isPending ? <LoadingState /> : <ErrorState onRetry={() => void refetch()} />;
  }
  const ligas = data.ligas ?? [];
  if (ligas.length === 0) return <EmptyState>Nenhuma liga disponível agora.</EmptyState>;
  // Sem escolha, abre a liga com mais jogos nos próximos dias.
  const jogosPorLiga = new Map<string, number>();
  for (const j of data.jogos ?? []) jogosPorLiga.set(j.liga ?? "", (jogosPorLiga.get(j.liga ?? "") ?? 0) + 1);
  const padrao = [...ligas].sort((a, b) => (jogosPorLiga.get(b.codigo) ?? 0) - (jogosPorLiga.get(a.codigo) ?? 0))[0]!;
  const liga = ligas.find((l) => l.codigo === escolhida) ?? padrao;
  const m = liga.medias;
  const tabela = liga.classificacao ?? [];

  return (
    <div className="mx-auto max-w-2xl pt-3">
      <div role="tablist" aria-label="Escolher a liga" className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
        {ligas.map((l) => {
          const on = l.codigo === liga.codigo;
          return (
            <button
              key={l.codigo}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => setEscolhida(l.codigo)}
              className={cn(
                "shrink-0 whitespace-nowrap rounded-full border px-3 py-1.5 text-sm transition-colors",
                on
                  ? "border-primary bg-primary/15 font-semibold text-foreground"
                  : "border-border text-muted-foreground hover:text-foreground",
              )}
            >
              {l.nome ?? l.codigo}
              {jogosPorLiga.get(l.codigo) ? (
                <span className={cn("ml-1.5 text-xs", on ? "text-primary" : "text-muted-foreground/80")}>
                  {jogosPorLiga.get(l.codigo)}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      <h1 className="wide mt-6 px-1 text-3xl font-extrabold leading-none tracking-tight text-foreground">
        {liga.nome ?? liga.codigo}
      </h1>
      <p className="mt-2 px-1 text-sm text-muted-foreground">
        {liga.pais ? `${liga.pais}, ` : ""}temporada {data.temporada ?? "atual"},{" "}
        {fmtInt(liga.jogos_disputados)} jogos disputados
        {m?.gols_1t_pct != null ? `, ${fmtPct(m.gols_1t_pct)} dos gols no 1º tempo` : ""}
      </p>

      <Panel className="mt-5 grid grid-cols-3 gap-x-4 gap-y-6 p-5">
        <Stat valor={fmtNum(m?.gols, 2)} rotulo="gols por jogo" />
        <Stat valor={fmtNum(m?.escanteios)} rotulo="escanteios por jogo" />
        <Stat valor={fmtNum(m?.cartoes)} rotulo="cartões por jogo" />
        <Stat valor={fmtPct(m?.over25_pct)} rotulo="jogos com mais de 2,5 gols" />
        <Stat valor={fmtPct(m?.btts_pct)} rotulo="jogos com ambas marcando" />
        <Stat valor={fmtPct(m?.mandante_vence_pct)} rotulo="vitórias do mandante" />
      </Panel>

      <h2 className="mt-8 px-1 text-base font-semibold text-foreground">Classificação</h2>
      {tabela.length === 0 ? (
        <EmptyState>Classificação indisponível.</EmptyState>
      ) : (
        <Panel className="mt-3 px-4 pb-1 pt-2">
        <table className="w-full table-fixed text-sm">
          <thead>
            <tr className="border-b border-foreground/30 text-xs text-muted-foreground">
              <th scope="col" className="w-8 pb-2 text-left font-normal">
                #
              </th>
              <th scope="col" className="pb-2 text-left font-normal">
                Time
              </th>
              <th scope="col" className="w-10 pb-2 text-right font-normal">
                <abbr title="Jogos" className="no-underline">
                  J
                </abbr>
              </th>
              <th scope="col" className="w-12 pb-2 text-right font-normal">
                <abbr title="Saldo de gols" className="no-underline">
                  SG
                </abbr>
              </th>
              <th scope="col" className="w-12 pb-2 text-right font-normal">
                <abbr title="Pontos" className="no-underline">
                  Pts
                </abbr>
              </th>
            </tr>
          </thead>
          <tbody>
            {tabela.map((t, i) => (
              <tr key={t.time ?? i} className="border-b border-border last:border-0">
                <td className="py-2.5 tabular-nums text-muted-foreground">{fmtInt(t.pos)}</td>
                <td className="truncate py-2.5 font-medium text-foreground">{t.time ?? "–"}</td>
                <td className="py-2.5 text-right tabular-nums text-muted-foreground">{fmtInt(t.jogos)}</td>
                <td className="py-2.5 text-right tabular-nums text-muted-foreground">{fmtSaldo(t.saldo)}</td>
                <td className="wide py-2.5 text-right font-bold text-foreground">{fmtInt(t.pontos)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        </Panel>
      )}
    </div>
  );
}
