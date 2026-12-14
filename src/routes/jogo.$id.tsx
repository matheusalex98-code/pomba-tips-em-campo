import { useQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";

import {
  Card,
  ConfidenceBadge,
  EmptyState,
  ErrorState,
  FormDots,
  LoadingState,
  ProbBar,
  Section,
  StatTile,
} from "@/components/painel/ui";
import {
  dataCompleta,
  diaMes,
  fmtInt,
  fmtNum,
  fmtOdd,
  fmtPct,
  fmtPosicao,
  fmtProb,
  hojeBrasilia,
  ordenarDicas,
  painelQueryOptions,
  rotuloDia,
  type Jogo,
} from "@/lib/painel";

export const Route = createFileRoute("/jogo/$id")({
  head: () => ({
    meta: [
      { title: "Detalhe do jogo — Painel PombaTips" },
      {
        name: "description",
        content:
          "Dicas, previsão, comparativo dos times, árbitro e confronto direto da partida.",
      },
      { property: "og:title", content: "Detalhe do jogo — Painel PombaTips" },
      {
        property: "og:description",
        content:
          "Dicas, previsão, comparativo dos times, árbitro e confronto direto da partida.",
      },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: JogoPage,
});

function Voltar() {
  return (
    <Link
      to="/"
      className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground transition-colors hover:text-primary"
    >
      <ArrowLeft className="size-4" aria-hidden="true" />
      Todos os jogos
    </Link>
  );
}

function JogoPage() {
  const { id } = Route.useParams();
  const { data, isPending, refetch } = useQuery(painelQueryOptions);

  if (!data) {
    return isPending ? <LoadingState /> : <ErrorState onRetry={() => void refetch()} />;
  }
  const jogo = (data.jogos ?? []).find((j) => j.id === id);
  if (!jogo) {
    return (
      <div>
        <Voltar />
        <div className="mt-4">
          <EmptyState>
            Este jogo não está mais na lista. Ele pode já ter acontecido ou saído da atualização
            mais recente.
          </EmptyState>
        </div>
      </div>
    );
  }
  return <Detalhe jogo={jogo} />;
}

function LinhaComparativo({
  rotulo,
  casa,
  fora,
}: {
  rotulo: string;
  casa: ReactNode;
  fora: ReactNode;
}) {
  return (
    <tr className="border-t border-border">
      <td className="py-2.5 text-left font-display text-lg font-semibold tabular-nums text-foreground">
        {casa}
      </td>
      <th scope="row" className="px-2 py-2.5 text-center text-xs font-normal text-muted-foreground">
        {rotulo}
      </th>
      <td className="py-2.5 text-right font-display text-lg font-semibold tabular-nums text-foreground">
        {fora}
      </td>
    </tr>
  );
}

function Detalhe({ jogo }: { jogo: Jogo }) {
  const dicas = ordenarDicas(jogo.dicas);
  const prev = jogo.previsao;
  const prob = prev?.prob;
  const casa = jogo.mandante_info;
  const fora = jogo.visitante_info;
  const arb = jogo.arbitro_info;
  const nomeArbitro = arb?.nome ?? jogo.arbitro ?? null;
  const confrontos = jogo.confronto_direto ?? [];
  const destaques = jogo.destaques ?? [];
  const nomeCasa = jogo.mandante ?? casa?.nome ?? "Mandante";
  const nomeFora = jogo.visitante ?? fora?.nome ?? "Visitante";
  const maior1x2 = Math.max(prob?.casa ?? 0, prob?.empate ?? 0, prob?.fora ?? 0);
  const nota = (odd: number | null | undefined) => (odd != null ? `odd ${fmtOdd(odd)}` : null);

  return (
    <article>
      <Voltar />

      <header className="mt-3 rounded-xl border border-border bg-card p-4">
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          {[jogo.liga_nome, jogo.pais].filter(Boolean).join(" · ")}
        </p>
        <div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3">
          <div className="min-w-0">
            <h2 className="font-display text-2xl font-bold leading-tight text-foreground">
              {nomeCasa}
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Em casa{casa?.posicao != null ? ` · ${fmtPosicao(casa.posicao)}` : ""}
            </p>
          </div>
          <div className="text-center">
            <div className="font-display text-3xl font-bold leading-none tabular-nums text-primary">
              {jogo.hora ?? "–"}
            </div>
            <div className="mt-1 text-xs text-muted-foreground">
              {jogo.data ? `${rotuloDia(jogo.data, hojeBrasilia())}, ${diaMes(jogo.data)}` : ""}
            </div>
          </div>
          <div className="min-w-0 text-right">
            <h2 className="font-display text-2xl font-bold leading-tight text-foreground">
              {nomeFora}
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Fora{fora?.posicao != null ? ` · ${fmtPosicao(fora.posicao)}` : ""}
            </p>
          </div>
        </div>
        <p className="mt-3 border-t border-border pt-3 text-sm text-muted-foreground">
          Árbitro:{" "}
          <span className="text-foreground">{nomeArbitro ?? "ainda não divulgado"}</span>
        </p>
        {jogo.dados_suficientes === false ? (
          <p className="mt-2 rounded-lg bg-warning/15 px-3 py-2 text-xs text-warning">
            Poucos jogos na temporada: os números desta partida são menos confiáveis.
          </p>
        ) : null}
      </header>

      <Section titulo="Dicas">
        {dicas.length === 0 ? (
          <EmptyState>Sem dica forte para este jogo.</EmptyState>
        ) : (
          <ul className="space-y-3">
            {dicas.map((d, i) => (
              <li key={d.mercado_id ?? i}>
                <Card>
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                    <div className="min-w-0">
                      <h3 className="text-base font-semibold leading-snug text-foreground">
                        {d.mercado ?? "Dica"}
                      </h3>
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <ConfidenceBadge confianca={d.confianca} />
                        {d.odd != null ? (
                          <span className="rounded-full border border-border px-2 py-0.5 text-xs font-semibold tabular-nums text-foreground">
                            Odd {fmtOdd(d.odd)}
                          </span>
                        ) : null}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-display text-4xl font-bold leading-none tabular-nums text-primary">
                        {fmtProb(d.prob)}
                      </div>
                      <div className="mt-1 text-[11px] uppercase tracking-wide text-muted-foreground">
                        chance
                      </div>
                    </div>
                  </div>
                  {d.motivos && d.motivos.length > 0 ? (
                    <ul className="mt-3 list-disc space-y-1 border-t border-border pt-3 pl-5 text-sm text-muted-foreground marker:text-primary">
                      {d.motivos.map((m, k) => (
                        <li key={k}>{m}</li>
                      ))}
                    </ul>
                  ) : null}
                </Card>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section titulo="Previsão">
        {!prev ? (
          <EmptyState>Previsão indisponível para este jogo.</EmptyState>
        ) : (
          <div className="space-y-3">
            <Card>
              <p className="text-xs uppercase tracking-wide text-muted-foreground">
                Placar esperado (gols)
              </p>
              <div className="mt-2 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3">
                <span className="truncate text-sm text-muted-foreground">{nomeCasa}</span>
                <span className="font-display text-5xl font-bold leading-none tabular-nums text-foreground">
                  {fmtNum(prev.gols_mandante, 2)}
                  <span className="mx-2 text-2xl text-muted-foreground">x</span>
                  {fmtNum(prev.gols_visitante, 2)}
                </span>
                <span className="truncate text-right text-sm text-muted-foreground">{nomeFora}</span>
              </div>
            </Card>

            <Card className="space-y-3">
              <h3 className="text-sm font-semibold text-foreground">Resultado (1X2)</h3>
              <ProbBar
                label={`Vitória ${nomeCasa}`}
                value={prob?.casa}
                nota={nota(jogo.odds?.casa)}
                destaque={prob?.casa != null && prob.casa === maior1x2}
              />
              <ProbBar
                label="Empate"
                value={prob?.empate}
                nota={nota(jogo.odds?.empate)}
                destaque={prob?.empate != null && prob.empate === maior1x2}
              />
              <ProbBar
                label={`Vitória ${nomeFora}`}
                value={prob?.fora}
                nota={nota(jogo.odds?.fora)}
                destaque={prob?.fora != null && prob.fora === maior1x2}
              />
            </Card>

            <Card className="space-y-3">
              <h3 className="text-sm font-semibold text-foreground">Gols</h3>
              <ProbBar label="Mais de 1,5 gols" value={prob?.over15} />
              <ProbBar label="Mais de 2,5 gols" value={prob?.over25} nota={nota(jogo.odds?.over25)} />
              <ProbBar label="Mais de 3,5 gols" value={prob?.over35} />
              <ProbBar label="Ambas marcam" value={prob?.btts} />
            </Card>

            <Card className="space-y-3">
              <div className="flex items-baseline justify-between gap-3">
                <h3 className="text-sm font-semibold text-foreground">Escanteios esperados</h3>
                <span className="font-display text-3xl font-bold leading-none tabular-nums text-foreground">
                  {fmtNum(prev.escanteios_esperados)}
                </span>
              </div>
              {prev.prob_escanteios ? (
                <>
                  <ProbBar label="Mais de 8,5" value={prev.prob_escanteios.over85} />
                  <ProbBar label="Mais de 9,5" value={prev.prob_escanteios.over95} />
                  <ProbBar label="Mais de 10,5" value={prev.prob_escanteios.over105} />
                </>
              ) : null}
            </Card>

            <Card className="space-y-3">
              <div className="flex items-baseline justify-between gap-3">
                <h3 className="text-sm font-semibold text-foreground">Cartões esperados</h3>
                <span className="font-display text-3xl font-bold leading-none tabular-nums text-foreground">
                  {fmtNum(prev.cartoes_esperados)}
                </span>
              </div>
              {prev.prob_cartoes ? (
                <>
                  <ProbBar label="Mais de 3,5" value={prev.prob_cartoes.over35} />
                  <ProbBar label="Mais de 4,5" value={prev.prob_cartoes.over45} />
                  <ProbBar label="Mais de 5,5" value={prev.prob_cartoes.over55} />
                </>
              ) : null}
            </Card>
          </div>
        )}
      </Section>

      <Section titulo="Comparativo">
        <Card>
          <table className="w-full table-fixed">
            <thead>
              <tr>
                <th scope="col" className="pb-2 text-left align-bottom">
                  <span className="block truncate text-sm font-semibold text-foreground">
                    {nomeCasa}
                  </span>
                  <span className="text-xs font-normal text-muted-foreground">em casa</span>
                </th>
                <td className="w-[32%]" />
                <th scope="col" className="pb-2 text-right align-bottom">
                  <span className="block truncate text-sm font-semibold text-foreground">
                    {nomeFora}
                  </span>
                  <span className="text-xs font-normal text-muted-foreground">fora</span>
                </th>
              </tr>
            </thead>
            <tbody>
              <LinhaComparativo
                rotulo="Posição"
                casa={fmtPosicao(casa?.posicao)}
                fora={fmtPosicao(fora?.posicao)}
              />
              <LinhaComparativo
                rotulo="Pontos"
                casa={fmtInt(casa?.pontos)}
                fora={fmtInt(fora?.pontos)}
              />
              <LinhaComparativo
                rotulo="Forma (últimos 5)"
                casa={<FormDots forma={casa?.forma} size="lg" />}
                fora={<FormDots forma={fora?.forma} size="lg" />}
              />
              <LinhaComparativo
                rotulo="Gols pró"
                casa={fmtNum(casa?.gols_pro, 2)}
                fora={fmtNum(fora?.gols_pro, 2)}
              />
              <LinhaComparativo
                rotulo="Gols contra"
                casa={fmtNum(casa?.gols_contra, 2)}
                fora={fmtNum(fora?.gols_contra, 2)}
              />
              <LinhaComparativo
                rotulo="Escanteios a favor"
                casa={fmtNum(casa?.escanteios_pro)}
                fora={fmtNum(fora?.escanteios_pro)}
              />
              <LinhaComparativo
                rotulo="Escanteios contra"
                casa={fmtNum(casa?.escanteios_contra)}
                fora={fmtNum(fora?.escanteios_contra)}
              />
              <LinhaComparativo
                rotulo="Cartões"
                casa={fmtNum(casa?.cartoes)}
                fora={fmtNum(fora?.cartoes)}
              />
              <LinhaComparativo
                rotulo="Chutes no gol"
                casa={fmtNum(casa?.chutes_no_gol)}
                fora={fmtNum(fora?.chutes_no_gol)}
              />
              <LinhaComparativo
                rotulo="% mais de 2,5 gols"
                casa={fmtPct(casa?.over25_pct)}
                fora={fmtPct(fora?.over25_pct)}
              />
              <LinhaComparativo
                rotulo="% ambas marcam"
                casa={fmtPct(casa?.btts_pct)}
                fora={fmtPct(fora?.btts_pct)}
              />
              <LinhaComparativo
                rotulo="% sem sofrer gol"
                casa={fmtPct(casa?.sem_sofrer_pct)}
                fora={fmtPct(fora?.sem_sofrer_pct)}
              />
            </tbody>
          </table>
          <p className="mt-3 text-xs text-muted-foreground">
            Médias por jogo: {nomeCasa} jogando em casa, {nomeFora} jogando fora.
          </p>
        </Card>
      </Section>

      <Section titulo="Árbitro">
        {arb ? (
          <Card>
            <p className="text-base font-semibold text-foreground">{nomeArbitro ?? "Árbitro"}</p>
            <div className="mt-3 grid grid-cols-3 gap-2">
              <StatTile valor={fmtNum(arb.cartoes_media)} rotulo="Cartões por jogo (ele)" />
              <StatTile valor={fmtNum(arb.liga_media)} rotulo="Média da liga" />
              <StatTile valor={fmtInt(arb.jogos)} rotulo="Jogos apitados" />
            </div>
            {arb.usado === false ? (
              <p className="mt-3 text-xs text-muted-foreground">
                Poucos jogos apitados: o árbitro não entrou no cálculo de cartões.
              </p>
            ) : null}
          </Card>
        ) : (
          <EmptyState>
            {nomeArbitro
              ? `${nomeArbitro}: ainda sem estatísticas nesta temporada.`
              : "Árbitro ainda não divulgado"}
          </EmptyState>
        )}
      </Section>

      <Section titulo="Destaques">
        {destaques.length === 0 ? (
          <EmptyState>Sem destaques para este jogo.</EmptyState>
        ) : (
          <ul className="space-y-2">
            {destaques.map((d, i) => (
              <li
                key={i}
                className="rounded-lg border-l-2 border-primary bg-card px-3 py-2.5 text-sm text-foreground"
              >
                {d}
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section titulo="Confronto direto">
        {confrontos.length === 0 ? (
          <EmptyState>Sem confrontos recentes entre os dois times.</EmptyState>
        ) : (
          <Card className="p-0">
            <ul className="divide-y divide-border">
              {confrontos.map((c, i) => (
                <li key={i} className="px-4 py-3">
                  <p className="text-xs text-muted-foreground">{dataCompleta(c.data)}</p>
                  <div className="mt-1 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3">
                    <span className="truncate text-sm font-medium text-foreground">
                      {c.mandante ?? "–"}
                    </span>
                    <span className="font-display text-2xl font-bold leading-none tabular-nums text-foreground">
                      {c.placar ?? "–"}
                    </span>
                    <span className="truncate text-right text-sm font-medium text-foreground">
                      {c.visitante ?? "–"}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Escanteios: {fmtInt(c.escanteios)} · Cartões: {fmtInt(c.cartoes)}
                  </p>
                </li>
              ))}
            </ul>
          </Card>
        )}
      </Section>
    </article>
  );
}
