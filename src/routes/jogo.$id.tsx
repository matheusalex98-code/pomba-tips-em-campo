import { useQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowLeft, Check, Plus } from "lucide-react";
import { useState, type ReactNode } from "react";

import { BotaoCompartilhar } from "@/components/painel/bilhete";
import { alternarNoBilhete, chaveDica, useBilhete } from "@/lib/bilhete";

import {
  CardMarker,
  EmptyState,
  ErrorState,
  FormDots,
  LoadingState,
  Meter,
  Panel,
  Section,
  TeamBadge,
} from "@/components/painel/ui";
import {
  dataCompleta,
  fmtInt,
  fmtNum,
  fmtOdd,
  fmtPct,
  fmtPosicao,
  fmtProb,
  hojeBrasilia,
  ordenarDicas,
  painelQueryOptions,
  tituloDia,
  tempoAte,
  textoDica,
  type Jogo,
} from "@/lib/painel";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/jogo/$id")({
  head: () => ({
    meta: [
      { title: "Detalhe do jogo — PombaTips" },
      {
        name: "description",
        content: "Dicas, previsão, comparativo dos times, árbitro e confronto direto da partida.",
      },
      { property: "og:title", content: "Detalhe do jogo — PombaTips" },
      {
        property: "og:description",
        content: "Dicas, previsão, comparativo dos times, árbitro e confronto direto da partida.",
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
      className="-ml-1 inline-flex items-center gap-1.5 py-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
    >
      <ArrowLeft className="size-4" aria-hidden="true" />
      Jogos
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
      <div className="pt-2">
        <Voltar />
        <EmptyState>
          {(data.resultados ?? []).some((r) => r.id === id) ? (
            <>
              Este jogo já começou.{" "}
              <Link
                to="/resultados"
                search={(() => {
                  const d = (data.resultados ?? []).find((r) => r.id === id)?.data;
                  return d ? { dia: d } : {};
                })()}
                className="font-semibold text-primary underline-offset-4 hover:underline"
              >
                Ver o resultado das dicas
              </Link>
            </>
          ) : (
            "Este jogo saiu da lista. Ele já pode ter acontecido ou ficado de fora da última atualização."
          )}
        </EmptyState>
      </div>
    );
  }
  return <Detalhe jogo={jogo} />;
}

/** Linha "mercado ........ 62%" com traço de probabilidade embaixo. */
function LinhaChance({
  rotulo,
  valor,
  odd,
  destaque = false,
}: {
  rotulo: string;
  valor: number | null | undefined;
  odd?: number | null | undefined;
  destaque?: boolean;
}) {
  return (
    <div className="py-2">
      <div className="flex items-baseline gap-3">
        <span className="min-w-0 flex-1 text-sm text-foreground">{rotulo}</span>
        {odd != null ? (
          <span className="shrink-0 text-xs text-muted-foreground">odd {fmtOdd(odd)}</span>
        ) : null}
        <span
          className={cn(
            "wide w-12 shrink-0 text-right text-sm font-bold",
            destaque ? "text-primary" : "text-foreground",
          )}
        >
          {fmtProb(valor)}
        </span>
      </div>
      <div className="mt-1.5">
        <Meter value={valor} destaque={destaque} />
      </div>
    </div>
  );
}

function BlocoMercado({
  titulo,
  esperado,
  children,
}: {
  titulo: string;
  esperado?: string;
  children: ReactNode;
}) {
  return (
    <Panel className="px-4 pb-2 pt-3.5">
      <div className="flex items-baseline justify-between">
        <h3 className="text-sm font-semibold text-foreground">{titulo}</h3>
        {esperado ? (
          <span className="text-xs text-muted-foreground">
            esperados <span className="wide text-base font-bold text-foreground">{esperado}</span>
          </span>
        ) : null}
      </div>
      <div className="mt-1">{children}</div>
    </Panel>
  );
}

/** Barra única dividida em vitória do mandante, empate e vitória do visitante. */
function Barra1x2({
  casa,
  empate,
  fora,
  nomeCasa,
  nomeFora,
}: {
  casa: number | null | undefined;
  empate: number | null | undefined;
  fora: number | null | undefined;
  nomeCasa: string;
  nomeFora: string;
}) {
  const v = (x: number | null | undefined) => (typeof x === "number" && x > 0 ? x : 0);
  const total = v(casa) + v(empate) + v(fora) || 1;
  const partes = [
    { chave: "casa", rotulo: nomeCasa, valor: casa, cor: "bg-foreground" },
    { chave: "empate", rotulo: "Empate", valor: empate, cor: "bg-foreground/35" },
    { chave: "fora", rotulo: nomeFora, valor: fora, cor: "bg-primary" },
  ];
  return (
    <div>
      <div className="flex h-2.5 overflow-hidden rounded-full" aria-hidden="true">
        {partes.map((p) => (
          <div key={p.chave} className={p.cor} style={{ width: `${(v(p.valor) / total) * 100}%` }} />
        ))}
      </div>
      <dl className="mt-2.5 grid grid-cols-3 gap-2">
        {partes.map((p, i) => (
          <div key={p.chave} className={cn("min-w-0", i === 1 && "text-center", i === 2 && "text-right")}>
            <dt className="truncate text-xs text-muted-foreground">{p.rotulo}</dt>
            <dd className="wide text-lg font-bold text-foreground">{fmtProb(p.valor)}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/** Comparativo espelhado: barra do mandante cresce para a esquerda, a do visitante para a direita. */
function LinhaEspelho({
  rotulo,
  casa,
  fora,
  textoCasa,
  textoFora,
}: {
  rotulo: string;
  casa?: number | null | undefined;
  fora?: number | null | undefined;
  textoCasa: ReactNode;
  textoFora: ReactNode;
}) {
  const a = typeof casa === "number" ? casa : null;
  const b = typeof fora === "number" ? fora : null;
  const max = Math.max(a ?? 0, b ?? 0) || 1;
  const temBarra = a != null || b != null;
  return (
    <div className="border-b border-border py-2.5 last:border-0">
      <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3">
        <span className="wide text-base font-bold text-foreground">{textoCasa}</span>
        <span className="text-center text-xs text-muted-foreground">{rotulo}</span>
        <span className="wide text-right text-base font-bold text-foreground">{textoFora}</span>
      </div>
      {temBarra ? (
        <div className="mt-1.5 grid grid-cols-2 gap-1" aria-hidden="true">
          <div className="flex justify-end">
            <div className="h-1 rounded-full bg-foreground/70" style={{ width: `${((a ?? 0) / max) * 100}%` }} />
          </div>
          <div className="flex">
            <div className="h-1 rounded-full bg-primary" style={{ width: `${((b ?? 0) / max) * 100}%` }} />
          </div>
        </div>
      ) : null}
    </div>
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
  const falta = tempoAte(jogo.data, jogo.hora);
  const quando = jogo.data
    ? `${tituloDia(jogo.data, hojeBrasilia())}${falta ? `, ${falta}` : ""}`
    : "";
  const bilhete = useBilhete();
  const [aba, setAba] = useState<"geral" | "ataque" | "defesa" | "disciplina">("geral");
  const [todas, setTodas] = useState(false);
  const visiveis = todas ? dicas : dicas.slice(0, 4);

  return (
    <article className="mx-auto max-w-2xl pt-2">
      <Voltar />

      <Panel className="mt-2 px-4 pb-4 pt-3">
        <p className="text-center text-xs text-muted-foreground">
          {[jogo.liga_nome, jogo.pais].filter(Boolean).join(", ")}
        </p>
        <div className="mt-4 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-start gap-2">
          {[
            { nome: nomeCasa, info: casa, lado: "em casa" },
            null,
            { nome: nomeFora, info: fora, lado: "fora" },
          ].map((t, i) =>
            t ? (
              <div key={t.lado} className="flex min-w-0 flex-col items-center text-center">
                <TeamBadge nome={t.nome} size="lg" />
                <h1 className="mt-2 w-full text-base font-bold leading-tight text-foreground">{t.nome}</h1>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {t.info?.liga_origem
                    ? `${fmtPosicao(t.info.posicao)} na ${t.info.liga_origem}`
                    : jogo.observacao
                      ? "liga não acompanhada"
                      : `${fmtPosicao(t.info?.posicao)} ${t.lado}`}
                </p>
                <div className="mt-2">
                  <FormDots forma={t.info?.forma} />
                </div>
              </div>
            ) : (
              <div key={i} className="flex flex-col items-center pt-2.5">
                <span className="wide text-3xl font-extrabold leading-none text-foreground">{jogo.hora ?? "–"}</span>
                <span className="mt-1.5 text-xs text-muted-foreground">{quando}</span>
              </div>
            ),
          )}
        </div>
        <p className="mt-4 rounded-xl bg-background/55 px-3 py-2 text-center text-xs text-muted-foreground">
          Árbitro: <span className="text-foreground">{nomeArbitro ?? "a definir"}</span>
          {arb?.usado ? `, ${fmtNum(arb.cartoes_media)} cartões por jogo` : ""}
        </p>
        {jogo.observacao ? (
          <p className="mt-3 rounded-xl border border-dashed border-border px-3 py-2.5 text-xs leading-relaxed text-muted-foreground">
            {jogo.observacao}
          </p>
        ) : jogo.dados_suficientes === false ? (
          <p className="mt-3 text-center text-xs text-muted-foreground">
            Um dos times tem poucos jogos na temporada: números menos confiáveis.
          </p>
        ) : null}
      </Panel>

      <Section titulo="Dicas" solto>
        {dicas.length === 0 ? (
          <EmptyState>Nenhum mercado passou no filtro: o cálculo, os últimos jogos dos times e a liga não concordaram.</EmptyState>
        ) : (
          <ul className="space-y-3">
            {visiveis.map((d, i) => (
              <li key={d.mercado_id ?? i}>
                <Panel className="p-4">
                  <div className="flex items-start gap-3">
                    <span className="pt-1">
                      <CardMarker confianca={d.confianca} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <h3 className="text-base font-semibold leading-snug text-foreground">{d.mercado ?? "Dica"}</h3>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {d.concordancia?.times_n
                          ? `Bateu em ${d.concordancia.times_ok} dos ${d.concordancia.times_n} jogos recentes dos times e em ${fmtProb(d.concordancia.liga ?? null)} na liga`
                          : d.acerto_teste != null
                            ? `Esse tipo de dica acertou ${fmtProb(d.acerto_teste)} no teste da temporada passada`
                            : "Chance calculada da dica bater"}
                      </p>
                    </div>
                    <span className="wide shrink-0 text-3xl font-extrabold leading-none text-primary">
                      {fmtProb(d.prob)}
                    </span>
                  </div>
                  <div className="mt-4">
                    <Meter value={d.prob} destaque marca={d.frequencia_liga} />
                    <p className="mt-1.5 text-[11px] text-muted-foreground">
                      {d.frequencia_liga != null
                        ? `O risco marca quanto essa linha acontece na liga: ${fmtProb(d.frequencia_liga)}`
                        : "Sem histórico suficiente dessa linha na liga"}
                    </p>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                    {d.odd != null ? (
                      <>
                        <div className="rounded-lg bg-background/55 px-3 py-2">
                          <p className="text-muted-foreground">Odd do mercado</p>
                          <p className="wide text-base font-bold text-foreground">{fmtOdd(d.odd)}</p>
                        </div>
                        <div className="rounded-lg bg-background/55 px-3 py-2">
                          <p className="text-muted-foreground">Valor sobre a odd justa ({fmtOdd(d.odd_justa ?? null)})</p>
                          <p className={cn("wide text-base font-bold", (d.valor ?? 0) < 0 ? "text-destructive" : "text-primary")}>
                            {d.valor != null ? `${d.valor >= 0 ? "+" : "−"}${Math.abs(Math.round(d.valor * 100))}%` : "–"}
                          </p>
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="rounded-lg bg-background/55 px-3 py-2">
                          <p className="text-muted-foreground">Odd na fonte</p>
                          <p className="text-sm font-semibold text-foreground">não tem, confira na casa</p>
                        </div>
                        <div className="rounded-lg bg-background/55 px-3 py-2">
                          <p className="text-muted-foreground">Odd justa (acima dela, tem valor)</p>
                          <p className="wide text-base font-bold text-primary">{fmtOdd(d.odd_justa ?? d.odd_minima ?? null)}</p>
                        </div>
                      </>
                    )}
                  </div>
                  {d.motivos && d.motivos.length > 0 ? (
                    <ul className="mt-4 space-y-2 border-t border-border pt-3 text-sm leading-snug text-muted-foreground">
                      <li className="text-xs font-semibold text-foreground">Por que</li>
                      {d.motivos.map((m, k) => (
                        <li key={k} className="flex gap-2.5">
                          <span aria-hidden="true" className="mt-[0.45rem] size-1 shrink-0 rounded-full bg-foreground/50" />
                          {m}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                  {d.riscos && d.riscos.length > 0 ? (
                    <ul className="mt-3 space-y-2 text-sm leading-snug text-muted-foreground">
                      <li className="text-xs font-semibold text-foreground">O que pode dar errado</li>
                      {d.riscos.map((m, k) => (
                        <li key={k} className="flex gap-2.5">
                          <span aria-hidden="true" className="mt-[0.45rem] size-1 shrink-0 rounded-full bg-destructive" />
                          {m}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                  <div className="mt-4 grid grid-cols-2 gap-2">
                    {(() => {
                      const no = bilhete.some((b) => b.chave === chaveDica(jogo, d));
                      return (
                        <button
                          type="button"
                          aria-pressed={no}
                          onClick={() => alternarNoBilhete(jogo, d)}
                          className={cn(
                            "inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold transition-colors",
                            no ? "bg-foreground text-background" : "bg-primary text-primary-foreground",
                          )}
                        >
                          {no ? <Check className="size-4" aria-hidden="true" /> : <Plus className="size-4" aria-hidden="true" />}
                          {no ? "No bilhete" : "Adicionar"}
                        </button>
                      );
                    })()}
                    <BotaoCompartilhar texto={textoDica(jogo, d)} />
                  </div>
                </Panel>
              </li>
            ))}
          </ul>
        )}
        {dicas.length > 4 ? (
          <button
            type="button"
            onClick={() => setTodas(!todas)}
            className="mt-3 w-full rounded-xl border border-border py-2.5 text-sm text-foreground hover:bg-foreground/5"
          >
            {todas ? "Mostrar só as 4 melhores" : `Ver todas as ${dicas.length} dicas deste jogo`}
          </button>
        ) : null}
      </Section>

      <Section titulo="Previsão" solto>
        {!prev ? (
          <EmptyState>Previsão indisponível para este jogo.</EmptyState>
        ) : (
          <div className="space-y-3">
            <Panel className="p-4">
              <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3">
                <span className="truncate text-xs text-muted-foreground">{nomeCasa}</span>
                <span className="wide text-center text-4xl font-extrabold leading-none text-foreground">
                  {fmtNum(prev.gols_mandante, 1)}
                  <span className="mx-2 text-xl font-medium text-muted-foreground">x</span>
                  {fmtNum(prev.gols_visitante, 1)}
                </span>
                <span className="truncate text-right text-xs text-muted-foreground">{nomeFora}</span>
              </div>
              <p className="mt-1.5 text-center text-xs text-muted-foreground">gols esperados</p>
              <div className="mt-5">
                <Barra1x2
                  casa={prob?.casa}
                  empate={prob?.empate}
                  fora={prob?.fora}
                  nomeCasa={nomeCasa}
                  nomeFora={nomeFora}
                />
              </div>
            </Panel>

            <BlocoMercado titulo="Gols">
              <LinhaChance rotulo="Mais de 1,5 gols" valor={prob?.over15} />
              <LinhaChance rotulo="Mais de 2,5 gols" valor={prob?.over25} odd={jogo.odds?.over25} />
              <LinhaChance rotulo="Mais de 3,5 gols" valor={prob?.over35} />
              <LinhaChance rotulo="Ambas marcam" valor={prob?.btts} />
            </BlocoMercado>

            {prev.prob_1t ? (
              <BlocoMercado titulo="1º tempo" esperado={fmtNum(prev.gols_1t_esperados)}>
                <LinhaChance rotulo="Gol no 1º tempo" valor={prev.prob_1t.over05} />
                <LinhaChance rotulo="Mais de 1,5 gols no 1º tempo" valor={prev.prob_1t.over15} />
              </BlocoMercado>
            ) : null}

            {prev.prob_escanteios ? (
              <BlocoMercado titulo="Escanteios" esperado={fmtNum(prev.escanteios_esperados)}>
                <LinhaChance rotulo="Mais de 8,5" valor={prev.prob_escanteios.over85} />
                <LinhaChance rotulo="Mais de 9,5" valor={prev.prob_escanteios.over95} />
                <LinhaChance rotulo="Mais de 10,5" valor={prev.prob_escanteios.over105} />
                {prev.prob_escanteios_times ? (
                  <>
                    <LinhaChance
                      rotulo={`${nomeCasa}: mais de 4,5 (esperados ${fmtNum(prev.escanteios_mandante)})`}
                      valor={prev.prob_escanteios_times.mandante_over45}
                    />
                    <LinhaChance
                      rotulo={`${nomeFora}: mais de 3,5 (esperados ${fmtNum(prev.escanteios_visitante)})`}
                      valor={prev.prob_escanteios_times.visitante_over35}
                    />
                  </>
                ) : null}
              </BlocoMercado>
            ) : null}

            {prev.prob_chutes ? (
              <BlocoMercado titulo="Chutes no gol" esperado={fmtNum(prev.chutes_esperados)}>
                <LinhaChance rotulo="Mais de 6,5" valor={prev.prob_chutes.over65} />
                <LinhaChance rotulo="Mais de 7,5" valor={prev.prob_chutes.over75} />
                <LinhaChance rotulo="Mais de 8,5" valor={prev.prob_chutes.over85} />
                <LinhaChance rotulo="Mais de 9,5" valor={prev.prob_chutes.over95} />
                {prev.prob_chutes_times ? (
                  <>
                    <LinhaChance
                      rotulo={`${nomeCasa}: mais de 3,5 (esperados ${fmtNum(prev.chutes_mandante)})`}
                      valor={prev.prob_chutes_times.mandante_over35}
                    />
                    <LinhaChance
                      rotulo={`${nomeFora}: mais de 3,5 (esperados ${fmtNum(prev.chutes_visitante)})`}
                      valor={prev.prob_chutes_times.visitante_over35}
                    />
                  </>
                ) : null}
              </BlocoMercado>
            ) : null}

            {prev.prob_cartoes ? (
              <BlocoMercado titulo="Cartões" esperado={fmtNum(prev.cartoes_esperados)}>
                <LinhaChance rotulo="Mais de 3,5" valor={prev.prob_cartoes.over35} />
                <LinhaChance rotulo="Mais de 4,5" valor={prev.prob_cartoes.over45} />
                <LinhaChance rotulo="Mais de 5,5" valor={prev.prob_cartoes.over55} />
                {prev.prob_cartoes_times ? (
                  <>
                    <LinhaChance
                      rotulo={`${nomeCasa}: mais de 1,5 (esperados ${fmtNum(prev.cartoes_mandante)})`}
                      valor={prev.prob_cartoes_times.mandante_over15}
                    />
                    <LinhaChance
                      rotulo={`${nomeFora}: mais de 1,5 (esperados ${fmtNum(prev.cartoes_visitante)})`}
                      valor={prev.prob_cartoes_times.visitante_over15}
                    />
                  </>
                ) : null}
              </BlocoMercado>
            ) : null}
          </div>
        )}
      </Section>

      <Section titulo="Mandante em casa, visitante fora">
        <div className="mb-1 grid grid-cols-2 gap-3 text-sm font-semibold">
          <span className="truncate text-foreground">{nomeCasa}</span>
          <span className="truncate text-right text-primary">{nomeFora}</span>
        </div>
        <div className="border-b border-border py-2.5 last:border-0">
          <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3">
            <FormDots forma={casa?.forma} size="lg" />
            <span className="text-center text-xs text-muted-foreground">últimos 5</span>
            <span className="flex justify-end">
              <FormDots forma={fora?.forma} size="lg" />
            </span>
          </div>
        </div>
        <div role="tablist" aria-label="Tipo de comparação" className="my-2 grid grid-cols-4 rounded-lg bg-background/55 p-1 text-xs">
          {(
            [
              ["geral", "Geral"],
              ["ataque", "Ataque"],
              ["defesa", "Defesa"],
              ["disciplina", "Cartões"],
            ] as const
          ).map(([v, r]) => (
            <button
              key={v}
              type="button"
              role="tab"
              aria-selected={aba === v}
              onClick={() => setAba(v)}
              className={cn(
                "rounded-md py-1.5 transition-colors",
                aba === v ? "bg-card font-semibold text-foreground" : "text-muted-foreground",
              )}
            >
              {r}
            </button>
          ))}
        </div>
        {aba === "geral" ? (
          <>
            <LinhaEspelho rotulo="pontos" casa={casa?.pontos} fora={fora?.pontos} textoCasa={fmtInt(casa?.pontos)} textoFora={fmtInt(fora?.pontos)} />
            <LinhaEspelho rotulo="mais de 2,5 gols" casa={casa?.over25_pct} fora={fora?.over25_pct} textoCasa={fmtPct(casa?.over25_pct)} textoFora={fmtPct(fora?.over25_pct)} />
            <LinhaEspelho rotulo="ambas marcam" casa={casa?.btts_pct} fora={fora?.btts_pct} textoCasa={fmtPct(casa?.btts_pct)} textoFora={fmtPct(fora?.btts_pct)} />
          </>
        ) : null}
        {aba === "ataque" ? (
          <>
            <LinhaEspelho rotulo="gols pró" casa={casa?.gols_pro} fora={fora?.gols_pro} textoCasa={fmtNum(casa?.gols_pro)} textoFora={fmtNum(fora?.gols_pro)} />
            <LinhaEspelho rotulo="gols no 1º tempo" casa={casa?.gols_1t} fora={fora?.gols_1t} textoCasa={fmtNum(casa?.gols_1t)} textoFora={fmtNum(fora?.gols_1t)} />
            <LinhaEspelho rotulo="chutes no gol" casa={casa?.chutes_no_gol} fora={fora?.chutes_no_gol} textoCasa={fmtNum(casa?.chutes_no_gol)} textoFora={fmtNum(fora?.chutes_no_gol)} />
            <LinhaEspelho rotulo="escanteios a favor" casa={casa?.escanteios_pro} fora={fora?.escanteios_pro} textoCasa={fmtNum(casa?.escanteios_pro)} textoFora={fmtNum(fora?.escanteios_pro)} />
          </>
        ) : null}
        {aba === "defesa" ? (
          <>
            <LinhaEspelho rotulo="gols contra" casa={casa?.gols_contra} fora={fora?.gols_contra} textoCasa={fmtNum(casa?.gols_contra)} textoFora={fmtNum(fora?.gols_contra)} />
            <LinhaEspelho rotulo="sem sofrer gol" casa={casa?.sem_sofrer_pct} fora={fora?.sem_sofrer_pct} textoCasa={fmtPct(casa?.sem_sofrer_pct)} textoFora={fmtPct(fora?.sem_sofrer_pct)} />
            <LinhaEspelho rotulo="escanteios contra" casa={casa?.escanteios_contra} fora={fora?.escanteios_contra} textoCasa={fmtNum(casa?.escanteios_contra)} textoFora={fmtNum(fora?.escanteios_contra)} />
          </>
        ) : null}
        {aba === "disciplina" ? (
          <>
            <LinhaEspelho rotulo="cartões por jogo" casa={casa?.cartoes} fora={fora?.cartoes} textoCasa={fmtNum(casa?.cartoes)} textoFora={fmtNum(fora?.cartoes)} />
            <LinhaEspelho rotulo="cartões esperados hoje" casa={prev?.cartoes_mandante} fora={prev?.cartoes_visitante} textoCasa={fmtNum(prev?.cartoes_mandante)} textoFora={fmtNum(prev?.cartoes_visitante)} />
          </>
        ) : null}
        <p className="mt-2 text-xs text-muted-foreground">Médias por jogo nesta temporada.</p>
      </Section>

      <Section titulo="Árbitro">
        {arb ? (
          <div>
            <p className="text-base font-semibold text-foreground">{nomeArbitro ?? "Árbitro"}</p>
            <div className="mt-3 flex items-end gap-6">
              <div>
                <div className="wide text-3xl font-extrabold leading-none text-foreground">
                  {fmtNum(arb.cartoes_media)}
                </div>
                <div className="mt-1 text-xs text-muted-foreground">cartões por jogo</div>
              </div>
              <div>
                <div className="wide text-xl font-bold leading-none text-muted-foreground">
                  {fmtNum(arb.liga_media)}
                </div>
                <div className="mt-1 text-xs text-muted-foreground">média da liga</div>
              </div>
              <div>
                <div className="wide text-xl font-bold leading-none text-muted-foreground">
                  {fmtInt(arb.jogos)}
                </div>
                <div className="mt-1 text-xs text-muted-foreground">jogos no histórico</div>
              </div>
            </div>
            {arb.usado === false ? (
              <p className="mt-3 text-xs text-muted-foreground">
                Poucos jogos no histórico: o árbitro não entrou no cálculo de cartões.
              </p>
            ) : null}
          </div>
        ) : (
          <EmptyState>
            {nomeArbitro
              ? `${nomeArbitro} ainda não tem estatísticas no histórico.`
              : "O árbitro ainda não foi divulgado. Os cartões foram calculados só com os times."}
          </EmptyState>
        )}
      </Section>

      {destaques.length > 0 ? (
        <Section titulo="Destaques">
          <ul className="space-y-2.5">
            {destaques.map((d, i) => (
              <li key={i} className="flex gap-3 text-sm text-foreground">
                <span aria-hidden="true" className="mt-2 size-1.5 shrink-0 rounded-full bg-primary" />
                {d}
              </li>
            ))}
          </ul>
        </Section>
      ) : null}

      <Section titulo="Confronto direto" aside="últimas 3 temporadas">
        {confrontos.length === 0 ? (
          <EmptyState>Os dois times não se enfrentaram nas últimas temporadas.</EmptyState>
        ) : (
          <ul>
            {confrontos.map((c, i) => (
              <li key={i} className="border-b border-border py-3 last:border-0">
                <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3">
                  <span className="truncate text-sm text-foreground">{c.mandante ?? "–"}</span>
                  <span className="wide text-lg font-bold leading-none text-foreground">
                    {c.placar ?? "–"}
                  </span>
                  <span className="truncate text-right text-sm text-foreground">{c.visitante ?? "–"}</span>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  {dataCompleta(c.data)}. {fmtInt(c.escanteios)} escanteios, {fmtInt(c.cartoes)} cartões.
                </p>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </article>
  );
}
