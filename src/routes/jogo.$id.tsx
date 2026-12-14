import { useQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";

import {
  CardMarker,
  EmptyState,
  ErrorState,
  FormDots,
  LoadingState,
  Meter,
  Section,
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
          Este jogo saiu da lista. Ele já pode ter acontecido ou ficado de fora da última
          atualização.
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
    <div className="border-b border-border py-2.5">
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
  const quando = jogo.data ? `${rotuloDia(jogo.data, hojeBrasilia())}, ${diaMes(jogo.data)}` : "";

  return (
    <article className="pt-2">
      <Voltar />

      <header className="mt-2">
        <p className="text-sm text-muted-foreground">
          {[jogo.liga_nome, jogo.pais].filter(Boolean).join(", ")}
        </p>
        <div className="mt-3 space-y-1.5">
          {[
            { nome: nomeCasa, info: casa, lado: "em casa" },
            { nome: nomeFora, info: fora, lado: "fora" },
          ].map((t) => (
            <div key={t.lado} className="flex items-center gap-3">
              <h1 className="wide min-w-0 flex-1 text-[1.65rem] font-extrabold leading-tight tracking-tight text-foreground">
                {t.nome}
              </h1>
              <span className="shrink-0 text-right text-xs leading-tight text-muted-foreground">
                {fmtPosicao(t.info?.posicao)}
                <br />
                {t.lado}
              </span>
            </div>
          ))}
        </div>
        <p className="mt-4 flex flex-wrap items-baseline gap-x-4 gap-y-1 text-sm">
          <span className="wide font-bold text-primary">{jogo.hora ?? "–"}</span>
          <span className="text-muted-foreground">{quando}</span>
          <span className="text-muted-foreground">
            Árbitro: <span className="text-foreground">{nomeArbitro ?? "a definir"}</span>
          </span>
        </p>
        {jogo.dados_suficientes === false ? (
          <p className="mt-3 border-l-2 border-primary pl-3 text-xs text-muted-foreground">
            Um dos times tem poucos jogos na temporada. Os números desta partida são menos confiáveis.
          </p>
        ) : null}
      </header>

      <Section titulo="Dicas" aside={dicas.length > 0 ? `${dicas.length} de 3` : undefined}>
        {dicas.length === 0 ? (
          <EmptyState>Nenhum mercado passou no filtro de confiança para este jogo.</EmptyState>
        ) : (
          <ul className="space-y-6">
            {dicas.map((d, i) => (
              <li key={d.mercado_id ?? i}>
                <div className="flex items-center gap-3">
                  <CardMarker confianca={d.confianca} />
                  <h3 className="min-w-0 flex-1 text-base font-semibold leading-snug text-foreground">
                    {d.mercado ?? "Dica"}
                  </h3>
                  <span className="wide shrink-0 text-2xl font-extrabold leading-none text-primary">
                    {fmtProb(d.prob)}
                  </span>
                </div>
                <p className="mt-1 pl-[1.375rem] text-xs text-muted-foreground">
                  {(d.confianca ?? "").toLowerCase() === "alta" ? "Confiança alta" : "Confiança média"}
                  {d.odd != null ? `, odd ${fmtOdd(d.odd)}` : ""}
                </p>
                {d.motivos && d.motivos.length > 0 ? (
                  <ul className="ml-[0.3rem] mt-2.5 space-y-1.5 border-l border-foreground/25 pl-4 text-sm leading-snug text-muted-foreground">
                    {d.motivos.map((m, k) => (
                      <li key={k}>{m}</li>
                    ))}
                  </ul>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section titulo="Previsão">
        {!prev ? (
          <EmptyState>Previsão indisponível para este jogo.</EmptyState>
        ) : (
          <div>
            <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-end gap-3">
              <span className="truncate text-xs text-muted-foreground">{nomeCasa}</span>
              <span className="wide text-center text-4xl font-extrabold leading-none text-foreground">
                {fmtNum(prev.gols_mandante, 1)}
                <span className="mx-2 text-xl font-medium text-muted-foreground">x</span>
                {fmtNum(prev.gols_visitante, 1)}
              </span>
              <span className="truncate text-right text-xs text-muted-foreground">{nomeFora}</span>
            </div>
            <p className="mt-1.5 text-center text-xs text-muted-foreground">gols esperados</p>

            <div className="mt-6">
              <Barra1x2
                casa={prob?.casa}
                empate={prob?.empate}
                fora={prob?.fora}
                nomeCasa={nomeCasa}
                nomeFora={nomeFora}
              />
            </div>

            <h3 className="mt-7 text-sm font-semibold text-foreground">Gols</h3>
            <LinhaChance rotulo="Mais de 1,5 gols" valor={prob?.over15} />
            <LinhaChance rotulo="Mais de 2,5 gols" valor={prob?.over25} odd={jogo.odds?.over25} />
            <LinhaChance rotulo="Mais de 3,5 gols" valor={prob?.over35} />
            <LinhaChance rotulo="Ambas marcam" valor={prob?.btts} />

            {prev.prob_escanteios ? (
              <>
                <h3 className="mt-6 flex items-baseline justify-between text-sm font-semibold text-foreground">
                  Escanteios
                  <span className="text-xs font-normal text-muted-foreground">
                    esperados <span className="wide font-bold text-foreground">{fmtNum(prev.escanteios_esperados)}</span>
                  </span>
                </h3>
                <LinhaChance rotulo="Mais de 8,5" valor={prev.prob_escanteios.over85} />
                <LinhaChance rotulo="Mais de 9,5" valor={prev.prob_escanteios.over95} />
                <LinhaChance rotulo="Mais de 10,5" valor={prev.prob_escanteios.over105} />
              </>
            ) : null}

            {prev.prob_cartoes ? (
              <>
                <h3 className="mt-6 flex items-baseline justify-between text-sm font-semibold text-foreground">
                  Cartões
                  <span className="text-xs font-normal text-muted-foreground">
                    esperados <span className="wide font-bold text-foreground">{fmtNum(prev.cartoes_esperados)}</span>
                  </span>
                </h3>
                <LinhaChance rotulo="Mais de 3,5" valor={prev.prob_cartoes.over35} />
                <LinhaChance rotulo="Mais de 4,5" valor={prev.prob_cartoes.over45} />
                <LinhaChance rotulo="Mais de 5,5" valor={prev.prob_cartoes.over55} />
              </>
            ) : null}
          </div>
        )}
      </Section>

      <Section titulo="Mandante em casa, visitante fora">
        <div className="mb-1 grid grid-cols-2 gap-3 text-sm font-semibold">
          <span className="truncate text-foreground">{nomeCasa}</span>
          <span className="truncate text-right text-primary">{nomeFora}</span>
        </div>
        <div className="border-b border-border py-2.5">
          <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3">
            <FormDots forma={casa?.forma} size="lg" />
            <span className="text-center text-xs text-muted-foreground">últimos 5</span>
            <span className="flex justify-end">
              <FormDots forma={fora?.forma} size="lg" />
            </span>
          </div>
        </div>
        <LinhaEspelho rotulo="pontos" casa={casa?.pontos} fora={fora?.pontos} textoCasa={fmtInt(casa?.pontos)} textoFora={fmtInt(fora?.pontos)} />
        <LinhaEspelho rotulo="gols pró" casa={casa?.gols_pro} fora={fora?.gols_pro} textoCasa={fmtNum(casa?.gols_pro)} textoFora={fmtNum(fora?.gols_pro)} />
        <LinhaEspelho rotulo="gols contra" casa={casa?.gols_contra} fora={fora?.gols_contra} textoCasa={fmtNum(casa?.gols_contra)} textoFora={fmtNum(fora?.gols_contra)} />
        <LinhaEspelho rotulo="escanteios a favor" casa={casa?.escanteios_pro} fora={fora?.escanteios_pro} textoCasa={fmtNum(casa?.escanteios_pro)} textoFora={fmtNum(fora?.escanteios_pro)} />
        <LinhaEspelho rotulo="escanteios contra" casa={casa?.escanteios_contra} fora={fora?.escanteios_contra} textoCasa={fmtNum(casa?.escanteios_contra)} textoFora={fmtNum(fora?.escanteios_contra)} />
        <LinhaEspelho rotulo="cartões" casa={casa?.cartoes} fora={fora?.cartoes} textoCasa={fmtNum(casa?.cartoes)} textoFora={fmtNum(fora?.cartoes)} />
        <LinhaEspelho rotulo="chutes no gol" casa={casa?.chutes_no_gol} fora={fora?.chutes_no_gol} textoCasa={fmtNum(casa?.chutes_no_gol)} textoFora={fmtNum(fora?.chutes_no_gol)} />
        <LinhaEspelho rotulo="mais de 2,5 gols" casa={casa?.over25_pct} fora={fora?.over25_pct} textoCasa={fmtPct(casa?.over25_pct)} textoFora={fmtPct(fora?.over25_pct)} />
        <LinhaEspelho rotulo="ambas marcam" casa={casa?.btts_pct} fora={fora?.btts_pct} textoCasa={fmtPct(casa?.btts_pct)} textoFora={fmtPct(fora?.btts_pct)} />
        <LinhaEspelho rotulo="sem sofrer gol" casa={casa?.sem_sofrer_pct} fora={fora?.sem_sofrer_pct} textoCasa={fmtPct(casa?.sem_sofrer_pct)} textoFora={fmtPct(fora?.sem_sofrer_pct)} />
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
              <li key={i} className="border-b border-border py-3">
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
