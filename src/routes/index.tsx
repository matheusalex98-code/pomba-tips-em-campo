import { useQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { ChevronRight, Search, SlidersHorizontal, X } from "lucide-react";
import { useState, type ReactNode } from "react";

import {
  CardMarker,
  ErrorState,
  FormDots,
  LoadingState,
  Panel,
} from "@/components/painel/ui";
import {
  agruparJogos,
  diaMes,
  filtrarJogos,
  fmtOdd,
  fmtPosicao,
  fmtProb,
  hojeBrasilia,
  montarBilheteDoDia,
  ordenarDicas,
  painelQueryOptions,
  placarDicas,
  resultadosPorDia,
  rotuloDia,
  tituloDia,
  somarDias,
  tempoAte,
  type Dica,
  type Jogo,
  type JogoResultado,
  type TimeInfo,
} from "@/lib/painel";
import { adicionarVarios } from "@/lib/bilhete";
import { cn } from "@/lib/utils";

interface JogosSearch {
  dia?: string;
  liga?: string;
  dica?: boolean;
  alta?: boolean;
  mercado?: string;
  q?: string;
}

interface Filtros {
  dia: string | null;
  liga: string | null;
  dica: boolean;
  alta: boolean;
  mercado: string | null;
  q: string | null;
}

function paraSearch(f: Filtros): JogosSearch {
  return {
    ...(f.dia ? { dia: f.dia } : {}),
    ...(f.liga ? { liga: f.liga } : {}),
    ...(f.dica ? { dica: true } : {}),
    ...(f.alta ? { alta: true } : {}),
    ...(f.mercado ? { mercado: f.mercado } : {}),
    ...(f.q ? { q: f.q } : {}),
  };
}

const FAMILIAS = [
  { valor: "gols", rotulo: "Gols" },
  { valor: "1º tempo", rotulo: "1º tempo" },
  { valor: "ambas marcam", rotulo: "Ambas marcam" },
  { valor: "resultado", rotulo: "Resultado" },
  { valor: "escanteios", rotulo: "Escanteios" },
  { valor: "cartões", rotulo: "Cartões" },
  { valor: "chutes no gol", rotulo: "Chutes no gol" },
];

const ligado = (v: unknown) => v === true || v === "true";
const texto = (v: unknown) => (typeof v === "string" && v !== "" ? v : null);

// The home route ships no og:image, so serve-time hosting can inject the
// project's social preview (explicit og:image or latest screenshot).
export const Route = createFileRoute("/")({
  validateSearch: (search: Record<string, unknown>): JogosSearch =>
    paraSearch({
      dia: texto(search["dia"]),
      liga: texto(search["liga"]),
      dica: ligado(search["dica"]),
      alta: ligado(search["alta"]),
      mercado: texto(search["mercado"]),
      q: texto(search["q"]),
    }),
  head: () => ({
    meta: [
      { title: "Jogos e dicas — PombaTips" },
      {
        name: "description",
        content:
          "Jogos dos próximos dias das grandes ligas europeias com tendências e dicas estatísticas de cada partida.",
      },
      { property: "og:title", content: "Jogos e dicas — PombaTips" },
      {
        property: "og:description",
        content:
          "Jogos dos próximos dias das grandes ligas europeias com tendências e dicas estatísticas de cada partida.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: JogosPage,
});

function Rolagem({ rotulo, children }: { rotulo: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={rotulo} className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-0.5">
      {children}
    </div>
  );
}

function BotaoDia({
  ativo,
  onClick,
  cima,
  baixo,
  vazio = false,
}: {
  ativo: boolean;
  onClick: () => void;
  cima: string;
  baixo: string;
  vazio?: boolean;
}) {
  return (
    <button
      type="button"
      aria-pressed={ativo}
      onClick={onClick}
      className={cn(
        "flex min-w-[4.25rem] shrink-0 flex-col items-center rounded-xl border px-3 py-2 transition-colors",
        ativo
          ? "border-primary bg-primary text-primary-foreground"
          : "border-border bg-card text-foreground hover:border-foreground/30",
        vazio && !ativo && "opacity-50",
      )}
    >
      <span className="wide text-[15px] font-bold leading-tight">{cima}</span>
      <span className={cn("text-[11px] leading-tight", ativo ? "text-primary-foreground/75" : "text-muted-foreground")}>
        {baixo}
      </span>
    </button>
  );
}

function Chip({
  ativo,
  onClick,
  children,
  contagem,
}: {
  ativo: boolean;
  onClick: () => void;
  children: ReactNode;
  contagem?: number;
}) {
  return (
    <button
      type="button"
      aria-pressed={ativo}
      onClick={onClick}
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1.5 text-sm font-medium transition-colors",
        ativo
          ? "border-foreground bg-foreground text-background"
          : "border-border text-muted-foreground hover:text-foreground",
      )}
    >
      {children}
      {contagem != null ? (
        <span className={cn("text-xs", ativo ? "text-background/60" : "text-muted-foreground/70")}>{contagem}</span>
      ) : null}
    </button>
  );
}

/** Odd da dica ou, sem odd na fonte, a odd justa. */
function textoOdd(d: Dica): string {
  return d.odd != null ? `odd ${fmtOdd(d.odd)}` : `odd justa ${fmtOdd(d.odd_justa ?? d.odd_minima ?? null)}`;
}

/** Faixa com o placar das dicas do último dia já conferido. Leva à aba Resultados. */
function UltimosResultados({ resultados, hoje }: { resultados: JogoResultado[]; hoje: string }) {
  const dias = resultadosPorDia(resultados);
  const dia = dias.find((d) => {
    const p = placarDicas(d.jogos);
    return p.greens + p.reds > 0;
  });
  if (!dia) return null;
  const p = placarDicas(dia.jogos);
  const total = p.greens + p.reds;
  return (
    <Link
      to="/resultados"
      search={{ dia: dia.data }}
      className="mt-4 flex items-center gap-4 rounded-2xl border border-border bg-card px-4 py-3.5 transition-colors hover:border-foreground/25"
    >
      <div className="min-w-0 flex-1">
        <p className="text-xs text-muted-foreground">
          Resultado das dicas de {tituloDia(dia.data, hoje).toLowerCase()}
        </p>
        <p className="mt-1 text-[15px] font-semibold text-foreground">
          <span className="text-primary">{p.greens} green{p.greens === 1 ? "" : "s"}</span>
          <span className="text-muted-foreground"> e </span>
          <span className="text-destructive">{p.reds} red{p.reds === 1 ? "" : "s"}</span>
          {p.aguardando > 0 ? <span className="text-muted-foreground">, {p.aguardando} aguardando</span> : null}
        </p>
        <div className="mt-2 flex h-1.5 overflow-hidden rounded-full bg-foreground/10" aria-hidden="true">
          <span className="bg-primary" style={{ width: `${(p.greens / total) * 100}%` }} />
          <span className="bg-destructive" style={{ width: `${(p.reds / total) * 100}%` }} />
        </div>
      </div>
      <div className="shrink-0 text-right">
        <p className="wide text-3xl font-extrabold leading-none text-foreground">{fmtProb(p.taxa)}</p>
        <p className="mt-1 inline-flex items-center text-xs font-semibold text-primary">
          Ver jogos <ChevronRight className="size-3.5" aria-hidden="true" />
        </p>
      </div>
    </Link>
  );
}

/** A dica mais forte do recorte atual (maior pontuação). */
function DicaDoDia({ jogos, titulo }: { jogos: Jogo[]; titulo: string }) {
  let melhor: { jogo: Jogo; dica: Dica } | null = null;
  for (const jogo of jogos) {
    const d = ordenarDicas(jogo.dicas)[0];
    if (!d || tempoAte(jogo.data, jogo.hora) === "começou") continue;
    const nota = (x: Dica) => x.pontuacao ?? x.prob ?? 0;
    if (!melhor || nota(d) > nota(melhor.dica)) melhor = { jogo, dica: d };
  }
  if (!melhor) return null;
  const { jogo, dica } = melhor;
  return (
    <Link
      to="/jogo/$id"
      params={{ id: jogo.id }}
      className="mt-4 block overflow-hidden rounded-2xl border border-primary/40 bg-card transition-colors hover:border-primary"
    >
      <div className="flex items-center justify-between gap-3 bg-primary/12 px-4 py-2">
        <p className="text-xs font-semibold text-primary">{titulo}</p>
        <CardMarker confianca={dica.confianca} />
      </div>
      <div className="flex items-end justify-between gap-4 px-4 pb-4 pt-3">
        <div className="min-w-0">
          <p className="wide text-[22px] font-bold leading-tight text-foreground">{dica.mercado ?? "Dica"}</p>
          <p className="mt-1.5 truncate text-sm text-muted-foreground">
            {jogo.mandante} x {jogo.visitante}, {jogo.hora}
          </p>
        </div>
        <div className="shrink-0 text-right">
          <p className="wide text-4xl font-extrabold leading-none text-primary">{fmtProb(dica.prob)}</p>
          <p className="mt-1 text-xs text-muted-foreground">{textoOdd(dica)}</p>
        </div>
      </div>
    </Link>
  );
}

function BilheteDoDiaPainel({ jogos, dia }: { jogos: Jogo[]; dia: string | null }) {
  const bilhete = montarBilheteDoDia(jogos, dia);
  if (!bilhete) return null;
  return (
    <Panel className="mt-4 overflow-hidden">
      <div className="flex items-baseline justify-between border-b border-border px-4 py-3">
        <h2 className="wide text-lg font-bold text-foreground">Bilhete do dia</h2>
        <span className="text-xs text-muted-foreground">
          {tituloDia(bilhete.data, hojeBrasilia())}
        </span>
      </div>
      <ul className="divide-y divide-border">
        {bilhete.itens.map(({ jogo, dica }) => (
          <li key={jogo.id}>
            <Link to="/jogo/$id" params={{ id: jogo.id }} className="flex items-center gap-3 px-4 py-3 hover:bg-foreground/[0.03]">
              <div className="min-w-0 flex-1">
                <p className="truncate text-[15px] font-semibold text-foreground">{dica.mercado}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {jogo.mandante} x {jogo.visitante}, {jogo.hora}
                </p>
              </div>
              <div className="shrink-0 text-right">
                <p className="wide text-base font-bold text-foreground">{fmtProb(dica.prob)}</p>
                <p className="text-[11px] text-muted-foreground">odd {fmtOdd(dica.odd ?? dica.odd_justa ?? null)}</p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
      <div className="grid grid-cols-2 gap-px border-t border-border bg-border">
        <div className="bg-card px-4 py-3">
          <p className="text-xs text-muted-foreground">Odd justa total</p>
          <p className="wide text-2xl font-extrabold leading-tight text-foreground">{fmtOdd(bilhete.oddJusta)}</p>
        </div>
        <div className="bg-card px-4 py-3">
          <p className="text-xs text-muted-foreground">Chance de bater tudo</p>
          <p className="wide text-2xl font-extrabold leading-tight text-foreground">{fmtProb(bilhete.prob)}</p>
        </div>
      </div>
      <button
        type="button"
        onClick={() => adicionarVarios(bilhete.itens)}
        className="w-full bg-primary px-4 py-3 text-sm font-bold text-primary-foreground transition-opacity hover:opacity-90"
      >
        Colocar no meu bilhete
      </button>
    </Panel>
  );
}

function ComoLer() {
  return (
    <details className="group mt-4 rounded-2xl border border-border px-4 py-3 text-sm">
      <summary className="cursor-pointer list-none font-medium text-foreground marker:hidden">
        Como ler o painel
        <span className="ml-1 font-normal text-muted-foreground group-open:hidden">(toque para abrir)</span>
      </summary>
      <ul className="mt-3 space-y-3 text-muted-foreground">
        <li>
          A porcentagem grande é a chance calculada da dica bater. O painel escolhe, em cada mercado, a linha com chance
          perto de 62%, que dá odd justa perto de 1,60. Se a casa pagar mais que a odd justa, a aposta tem valor.
        </li>
        <li>
          Uma dica só aparece quando três coisas concordam: o cálculo, os últimos jogos dos dois times (mandante em
          casa, visitante fora) e os últimos jogos da liga. "Bateu 12 de 16" quer dizer que a linha aconteceu em 12
          dos 16 jogos recentes dos times.
        </li>
        <li className="flex flex-wrap items-center gap-2">
          <CardMarker confianca="alta" /> e <CardMarker confianca="média" /> mostram a confiança da dica.
        </li>
        <li className="flex flex-wrap items-center gap-2">
          <FormDots forma="VED" /> são os últimos jogos do time, o mais recente à direita.
        </li>
        <li>Depois do jogo, a aba Resultados mostra cada dica com green ou red.</li>
      </ul>
    </details>
  );
}

function TimeLinha({ nome, info }: { nome: string | null | undefined; info: TimeInfo | null | undefined }) {
  return (
    <div className="flex items-center gap-3">
      <span className="min-w-0 flex-1 truncate text-base font-semibold text-foreground">{nome ?? "–"}</span>
      {info?.posicao != null ? (
        <span className="wide w-7 shrink-0 text-right text-sm font-semibold text-muted-foreground">
          {fmtPosicao(info.posicao)}
        </span>
      ) : null}
      <FormDots forma={info?.forma} />
    </div>
  );
}

function CartaoJogo({ jogo }: { jogo: Jogo }) {
  const dicas = ordenarDicas(jogo.dicas);
  const melhor = dicas[0];
  const extras = dicas.length - 1;
  const falta = tempoAte(jogo.data, jogo.hora);
  return (
    <Link
      to="/jogo/$id"
      params={{ id: jogo.id }}
      className="block overflow-hidden rounded-2xl border border-border bg-card transition-colors hover:border-foreground/25"
    >
      <div className="flex gap-3 px-4 pb-3 pt-3.5">
        <div className="w-12 shrink-0">
          <p className="wide text-lg font-bold leading-none text-foreground">{jogo.hora ?? "–"}</p>
          {falta ? (
            <p className={cn("mt-1 text-[11px] leading-tight", falta === "começou" ? "text-warning" : "text-muted-foreground")}>
              {falta}
            </p>
          ) : null}
        </div>
        <div className="min-w-0 flex-1 space-y-2">
          <TimeLinha nome={jogo.mandante} info={jogo.mandante_info} />
          <TimeLinha nome={jogo.visitante} info={jogo.visitante_info} />
        </div>
      </div>
      {melhor ? (
        <div className="flex items-center gap-3 border-t border-border bg-background/40 px-4 py-3">
          <div className="min-w-0 flex-1">
            <p className="text-[15px] font-semibold leading-snug text-foreground">{melhor.mercado ?? "Dica"}</p>
            <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
              <CardMarker confianca={melhor.confianca} />
              {melhor.concordancia?.times_n ? (
                <span>
                  bateu {melhor.concordancia.times_ok} de {melhor.concordancia.times_n}
                </span>
              ) : null}
              <span>{textoOdd(melhor)}</span>
              {extras > 0 ? <span className="text-foreground/80">+{extras} {extras === 1 ? "dica" : "dicas"}</span> : null}
            </p>
          </div>
          <p className="wide shrink-0 text-[28px] font-extrabold leading-none text-primary">{fmtProb(melhor.prob)}</p>
          <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        </div>
      ) : (
        <p className="border-t border-border px-4 py-3 text-sm text-muted-foreground">
          {jogo.observacao
            ? "Jogo de copa: sem dica automática"
            : "Sem dica: o cálculo, os times e a liga não concordaram em nenhum mercado"}
        </p>
      )}
    </Link>
  );
}

function JogosPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const { data, isPending, refetch } = useQuery(painelQueryOptions);
  const [filtrosAbertos, setFiltrosAbertos] = useState(false);

  if (!data) {
    return isPending ? <LoadingState /> : <ErrorState onRetry={() => void refetch()} />;
  }

  const filtros: Filtros = {
    dia: search.dia ?? null,
    liga: search.liga ?? null,
    dica: search.dica ?? false,
    alta: search.alta ?? false,
    mercado: search.mercado ?? null,
    q: search.q ?? null,
  };
  const aplicar = (mudanca: Partial<Filtros>) =>
    void navigate({
      to: "/",
      search: paraSearch({ ...filtros, ...mudanca }),
      replace: true,
      resetScroll: false,
    });

  const jogos = data.jogos ?? [];
  const hoje = hojeBrasilia();
  const amanha = somarDias(hoje, 1);
  const datas = new Set(jogos.map((j) => j.data ?? "").filter(Boolean));
  const dias = [hoje, amanha, ...[...datas].filter((d) => d !== hoje && d !== amanha).sort()];
  const porDia = new Map<string, number>();
  for (const j of jogos) porDia.set(j.data ?? "", (porDia.get(j.data ?? "") ?? 0) + 1);

  const doDia = filtrarJogos(jogos, { dia: filtros.dia });
  const contagemLiga = new Map<string, number>();
  for (const j of doDia) contagemLiga.set(j.liga ?? "", (contagemLiga.get(j.liga ?? "") ?? 0) + 1);
  const conhecidas = new Set((data.ligas ?? []).map((l) => l.codigo));
  const copas = [...new Map(jogos.filter((j) => j.liga && !conhecidas.has(j.liga)).map((j) => [j.liga ?? "", j.liga_nome ?? j.liga ?? ""]))]
    .map(([codigo, nome]) => ({ codigo, nome }));
  const ligas = [...copas, ...(data.ligas ?? []).map((l) => ({ codigo: l.codigo, nome: l.nome ?? l.codigo }))]
    .map((l) => ({ ...l, n: contagemLiga.get(l.codigo) ?? 0 }))
    .filter((l) => l.n > 0 || l.codigo === filtros.liga);

  const visiveis = filtrarJogos(jogos, {
    dia: filtros.dia,
    liga: filtros.liga,
    soComDica: filtros.dica,
    soAlta: filtros.alta,
    familia: filtros.mercado,
    busca: filtros.q,
  });
  const grupos = agruparJogos(visiveis);
  const nFiltros = [filtros.liga, filtros.mercado, filtros.alta || null].filter(Boolean).length;
  const temFiltro = filtros.dia || nFiltros > 0 || filtros.dica || filtros.q;
  const totalDicas = visiveis.reduce((n, j) => n + (j.dicas?.length ?? 0), 0);
  const tituloDestaque =
    filtros.dia === hoje
      ? "Dica mais forte de hoje"
      : filtros.dia
        ? `Dica mais forte de ${rotuloDia(filtros.dia, hoje).toLowerCase()}`
        : "Dica mais forte da semana";

  return (
    <div className="pt-4">
      <Rolagem rotulo="Escolher o dia">
        <BotaoDia ativo={!filtros.dia} onClick={() => aplicar({ dia: null })} cima="Semana" baixo={`${jogos.length} jogos`} />
        {dias.map((d) => {
          const n = porDia.get(d) ?? 0;
          const cima = rotuloDia(d, hoje);
          return (
            <BotaoDia
              key={d}
              ativo={filtros.dia === d}
              onClick={() => aplicar({ dia: d })}
              cima={cima}
              baixo={cima === "Hoje" || cima === "Amanhã" ? `${diaMes(d)}, ${n ? `${n} jogos` : "sem jogos"}` : n ? `${n} jogos` : "sem jogos"}
              vazio={n === 0}
            />
          );
        })}
      </Rolagem>

      <UltimosResultados resultados={data.resultados ?? []} hoje={hoje} />
      <DicaDoDia jogos={visiveis} titulo={tituloDestaque} />
      <BilheteDoDiaPainel jogos={jogos} dia={filtros.dia} />

      <div className="mt-6 flex gap-2">
        <label className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-border bg-card px-3 py-2.5">
          <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <span className="sr-only">Buscar time</span>
          <input
            type="search"
            value={filtros.q ?? ""}
            onChange={(e) => aplicar({ q: e.target.value || null })}
            placeholder="Buscar time"
            className="min-w-0 flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
          />
        </label>
        <button
          type="button"
          aria-expanded={filtrosAbertos}
          onClick={() => setFiltrosAbertos((v) => !v)}
          className={cn(
            "inline-flex shrink-0 items-center gap-2 rounded-xl border px-3.5 text-sm font-semibold transition-colors",
            filtrosAbertos || nFiltros > 0
              ? "border-foreground bg-foreground text-background"
              : "border-border bg-card text-foreground",
          )}
        >
          <SlidersHorizontal className="size-4" aria-hidden="true" />
          Filtros{nFiltros > 0 ? ` (${nFiltros})` : ""}
        </button>
      </div>

      {filtrosAbertos ? (
        <div className="mt-3 space-y-4 rounded-2xl border border-border bg-card p-4">
          <div>
            <p className="mb-2 text-xs font-semibold text-muted-foreground">Liga</p>
            <Rolagem rotulo="Escolher a liga">
              <Chip ativo={!filtros.liga} onClick={() => aplicar({ liga: null })} contagem={doDia.length}>
                Todas
              </Chip>
              {ligas.map((l) => (
                <Chip key={l.codigo} ativo={filtros.liga === l.codigo} onClick={() => aplicar({ liga: l.codigo })} contagem={l.n}>
                  {l.nome}
                </Chip>
              ))}
            </Rolagem>
          </div>
          <div>
            <p className="mb-2 text-xs font-semibold text-muted-foreground">Mercado</p>
            <Rolagem rotulo="Escolher o mercado">
              <Chip ativo={!filtros.mercado} onClick={() => aplicar({ mercado: null })}>
                Todos
              </Chip>
              {FAMILIAS.map((f) => (
                <Chip key={f.valor} ativo={filtros.mercado === f.valor} onClick={() => aplicar({ mercado: f.valor })}>
                  {f.rotulo}
                </Chip>
              ))}
            </Rolagem>
          </div>
          <label className="flex items-center justify-between gap-3">
            <span className="text-sm font-medium text-foreground">Só dicas de confiança alta</span>
            <input
              type="checkbox"
              checked={filtros.alta}
              onChange={(e) => aplicar({ alta: e.target.checked, dica: false })}
              className="size-5 accent-[var(--color-primary)]"
            />
          </label>
          {nFiltros > 0 ? (
            <button
              type="button"
              onClick={() => aplicar({ liga: null, mercado: null, alta: false, dica: false })}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary"
            >
              <X className="size-4" aria-hidden="true" /> Limpar filtros
            </button>
          ) : null}
        </div>
      ) : null}

      <p className="mt-4 px-1 text-xs text-muted-foreground" aria-live="polite">
        {visiveis.length} {visiveis.length === 1 ? "jogo" : "jogos"}, {totalDicas} {totalDicas === 1 ? "dica" : "dicas"}
      </p>

      {grupos.length === 0 ? (
        <Panel className="mt-3 px-5 py-8 text-center">
          <p className="text-sm text-foreground">
            Nenhum jogo {temFiltro ? "com esses filtros" : "nos próximos dias"}.
          </p>
          {temFiltro ? (
            <button
              type="button"
              onClick={() => aplicar({ dia: null, liga: null, dica: false, alta: false, mercado: null, q: null })}
              className="mt-3 text-sm font-semibold text-primary underline-offset-4 hover:underline"
            >
              Ver todos os jogos da semana
            </button>
          ) : null}
        </Panel>
      ) : (
        grupos.map((dia) => (
          <section key={dia.data} className="mt-5">
            <h2 className="wide px-1 py-2 text-2xl font-extrabold text-foreground">
              {tituloDia(dia.data, hoje)}
            </h2>
            <div className="mt-1 grid items-start gap-x-4 gap-y-5 lg:grid-cols-2">
              {dia.ligas.map((liga) => (
                <div key={liga.codigo}>
                  <h3 className="mb-2 flex items-baseline justify-between gap-3 px-1">
                    <span className="text-sm font-bold text-foreground">
                      {liga.nome}
                      {liga.pais ? <span className="ml-1.5 font-normal text-muted-foreground">{liga.pais}</span> : null}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {liga.jogos.length} {liga.jogos.length === 1 ? "jogo" : "jogos"}
                    </span>
                  </h3>
                  <ul className="space-y-2.5">
                    {liga.jogos.map((jogo) => (
                      <li key={jogo.id}>
                        <CartaoJogo jogo={jogo} />
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        ))
      )}

      <ComoLer />
    </div>
  );
}
