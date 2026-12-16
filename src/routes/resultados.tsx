import { useQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import { useState, type ReactNode } from "react";

import { CardMarker, ErrorState, LoadingState, Panel, ResultadoIcone } from "@/components/painel/ui";
import {
  diaMes,
  fmtProb,
  hojeBrasilia,
  painelQueryOptions,
  placarDicas,
  resultadosPorDia,
  rotuloDia,
  type JogoResultado,
} from "@/lib/painel";
import { cn } from "@/lib/utils";

interface ResultadosSearch {
  dia?: string;
}

export const Route = createFileRoute("/resultados")({
  validateSearch: (search: Record<string, unknown>): ResultadosSearch =>
    typeof search["dia"] === "string" && search["dia"] ? { dia: search["dia"] } : {},
  head: () => ({
    meta: [
      { title: "Resultados das dicas — PombaTips" },
      { name: "description", content: "Cada jogo encerrado com as dicas publicadas e se deram green ou red." },
      { property: "og:title", content: "Resultados das dicas — PombaTips" },
      { property: "og:description", content: "Cada jogo encerrado com as dicas publicadas e se deram green ou red." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ResultadosPage,
});

function Numero({ valor, rotulo, cor }: { valor: ReactNode; rotulo: string; cor?: string }) {
  return (
    <div className="min-w-0">
      <div className={cn("wide text-3xl font-extrabold leading-none", cor ?? "text-foreground")}>{valor}</div>
      <div className="mt-1 text-xs text-muted-foreground">{rotulo}</div>
    </div>
  );
}

function ResumoDia({ jogos }: { jogos: JogoResultado[] }) {
  const p = placarDicas(jogos);
  const total = p.greens + p.reds;
  return (
    <Panel className="mt-4 p-4">
      <div className="grid grid-cols-4 gap-3">
        <Numero valor={p.greens} rotulo="greens" cor="text-primary" />
        <Numero valor={p.reds} rotulo="reds" cor="text-destructive" />
        <Numero valor={p.aguardando} rotulo="aguardando" cor={p.aguardando ? "text-warning" : "text-muted-foreground"} />
        <Numero valor={fmtProb(p.taxa)} rotulo="de acerto" />
      </div>
      {total > 0 ? (
        <div className="mt-4 flex h-2 overflow-hidden rounded-full bg-foreground/10" aria-hidden="true">
          <span className="bg-primary" style={{ width: `${(p.greens / total) * 100}%` }} />
          <span className="bg-destructive" style={{ width: `${(p.reds / total) * 100}%` }} />
        </div>
      ) : null}
      <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
        Para dar lucro apostando com odd perto de 1,60, o acerto precisa passar de 62,5%.
        {p.aguardando > 0
          ? " Gols e resultado são conferidos logo depois do jogo; escanteios, cartões e chutes, quando a planilha completa sai, em geral no dia seguinte."
          : ""}
      </p>
    </Panel>
  );
}

function linhaStat(rotulo: string, par: number[] | null | undefined) {
  if (!par || par.length < 2) return null;
  return (
    <div className="flex items-baseline justify-between gap-2">
      <span className="text-muted-foreground">{rotulo}</span>
      <span className="wide font-semibold text-foreground">
        {par[0]} x {par[1]}
      </span>
    </div>
  );
}

function CartaoResultado({ jogo }: { jogo: JogoResultado }) {
  const p = placarDicas([jogo]);
  const e = jogo.estatisticas;
  const [gols1, gols2] = (jogo.placar ?? "").split(" x ");
  const encerrado = jogo.situacao === "encerrado" && jogo.placar;
  return (
    <Panel className="overflow-hidden">
      <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-2 text-xs">
        <span className="font-semibold text-foreground">{jogo.liga_nome}</span>
        <span className={cn("font-semibold", encerrado ? "text-muted-foreground" : "text-warning")}>
          {encerrado ? `Encerrado, ${jogo.hora}` : jogo.situacao === "em andamento" ? "Em andamento" : "Aguardando placar"}
        </span>
      </div>
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 px-4 py-3.5">
        <p className="min-w-0 text-right text-base font-semibold leading-tight text-foreground">{jogo.mandante}</p>
        <p className="wide rounded-lg bg-background px-3 py-1 text-2xl font-extrabold leading-none text-foreground">
          {encerrado ? (
            <>
              {gols1}
              <span className="mx-1.5 text-muted-foreground">x</span>
              {gols2}
            </>
          ) : (
            <span className="text-base text-muted-foreground">x</span>
          )}
        </p>
        <p className="min-w-0 text-base font-semibold leading-tight text-foreground">{jogo.visitante}</p>
      </div>
      {e && (e.intervalo || e.escanteios || e.cartoes || e.chutes_no_gol) ? (
        <div className="mx-4 mb-3 grid grid-cols-2 gap-x-6 gap-y-1 rounded-xl bg-background/50 px-3 py-2 text-xs">
          {linhaStat("1º tempo", e.intervalo)}
          {linhaStat("Escanteios", e.escanteios)}
          {linhaStat("Cartões", e.cartoes)}
          {linhaStat("Chutes no gol", e.chutes_no_gol)}
        </div>
      ) : null}
      <ul className="divide-y divide-border border-t border-border">
        {(jogo.dicas ?? []).map((d, i) => (
          <li key={`${d.mercado_id}-${i}`} className="flex items-center gap-3 px-4 py-2.5">
            <ResultadoIcone resultado={d.resultado} />
            <div className="min-w-0 flex-1">
              <p
                className={cn(
                  "text-sm font-semibold leading-snug",
                  d.resultado === "red" ? "text-foreground/75" : "text-foreground",
                )}
              >
                {d.mercado}
              </p>
              <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
                <span>chance {fmtProb(d.prob)}</span>
                <CardMarker confianca={d.confianca} />
              </p>
            </div>
            <p
              className={cn(
                "shrink-0 text-right text-xs font-semibold",
                d.resultado === "green" && "text-primary",
                d.resultado === "red" && "text-destructive",
                d.resultado == null && "text-warning",
                d.resultado === "sem dado" && "text-muted-foreground",
              )}
            >
              {d.real ?? (d.resultado == null ? "aguardando" : d.resultado === "sem dado" ? "sem dado" : "")}
            </p>
          </li>
        ))}
      </ul>
      {p.greens + p.reds > 0 ? (
        <p className="border-t border-border px-4 py-2 text-xs text-muted-foreground">
          <span className="font-semibold text-primary">{p.greens} green{p.greens === 1 ? "" : "s"}</span>,{" "}
          <span className="font-semibold text-destructive">{p.reds} red{p.reds === 1 ? "" : "s"}</span> neste jogo
        </p>
      ) : null}
    </Panel>
  );
}

function ResultadosPage() {
  const { data, isPending, refetch } = useQuery(painelQueryOptions);
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const [soComResultado, setSoComResultado] = useState(false);
  if (!data) {
    return isPending ? <LoadingState /> : <ErrorState onRetry={() => void refetch()} />;
  }
  const hoje = hojeBrasilia();
  const dias = resultadosPorDia(data.resultados);
  const atual = dias.find((d) => d.data === search.dia) ?? dias[0];
  const geral = placarDicas(data.resultados);
  const jogos = (atual?.jogos ?? []).filter(
    (j) => !soComResultado || (j.dicas ?? []).some((d) => d.resultado === "green" || d.resultado === "red"),
  );

  return (
    <div className="pt-4">
      <h1 className="wide px-1 text-3xl font-extrabold text-foreground">Resultados</h1>
      <p className="mt-1 px-1 text-sm text-muted-foreground">
        As dicas publicadas antes de cada jogo, conferidas depois do apito final.
      </p>

      {dias.length === 0 ? (
        <Panel className="mt-5 px-5 py-8 text-center text-sm text-muted-foreground">
          Nenhum jogo com dica terminou ainda. Os resultados aparecem aqui assim que os jogos acabam.
        </Panel>
      ) : (
        <>
          <div role="group" aria-label="Escolher o dia" className="no-scrollbar -mx-4 mt-4 flex gap-2 overflow-x-auto px-4">
            {dias.map((d) => {
              const p = placarDicas(d.jogos);
              const on = d.data === atual?.data;
              return (
                <button
                  key={d.data}
                  type="button"
                  aria-pressed={on}
                  onClick={() => void navigate({ to: "/resultados", search: { dia: d.data }, replace: true, resetScroll: false })}
                  className={cn(
                    "flex min-w-[5rem] shrink-0 flex-col items-center rounded-xl border px-3 py-2 transition-colors",
                    on ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-foreground",
                  )}
                >
                  <span className="wide text-[15px] font-bold leading-tight">{rotuloDia(d.data, hoje)}</span>
                  <span className={cn("text-[11px] leading-tight", on ? "text-primary-foreground/75" : "text-muted-foreground")}>
                    {p.greens + p.reds ? `${p.greens} de ${p.greens + p.reds}` : diaMes(d.data)}
                  </span>
                </button>
              );
            })}
          </div>

          {atual ? <ResumoDia jogos={atual.jogos} /> : null}

          <div className="mt-5 flex items-center justify-between gap-3 px-1">
            <h2 className="wide text-xl font-bold text-foreground">
              {atual ? `${rotuloDia(atual.data, hoje)}, ${diaMes(atual.data)}` : ""}
            </h2>
            <label className="flex items-center gap-2 text-xs text-muted-foreground">
              <input
                type="checkbox"
                checked={soComResultado}
                onChange={(e) => setSoComResultado(e.target.checked)}
                className="size-4 accent-[var(--color-primary)]"
              />
              Só conferidos
            </label>
          </div>
          <div className="mt-3 grid items-start gap-3 lg:grid-cols-2">
            {jogos.map((j) => (
              <CartaoResultado key={j.id} jogo={j} />
            ))}
          </div>
        </>
      )}

      <Link
        to="/desempenho"
        className="mt-6 flex items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-3.5 transition-colors hover:border-foreground/25"
      >
        <div>
          <p className="text-[15px] font-semibold text-foreground">Acerto acumulado e teste da temporada</p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {geral.greens + geral.reds > 0
              ? `Últimos 10 dias: ${geral.greens} greens e ${geral.reds} reds (${fmtProb(geral.taxa)})`
              : "Como o método se saiu em cada mercado e liga"}
          </p>
        </div>
        <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
      </Link>
    </div>
  );
}
