import { useQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { ChevronRight, Search } from "lucide-react";
import type { ReactNode } from "react";

import {
  CardMarker,
  ErrorState,
  FormDots,
  LoadingState,
  Panel,
  TeamBadge,
} from "@/components/painel/ui";
import {
  agruparJogos,
  diaMes,
  filtrarJogos,
  fmtOdd,
  fmtPosicao,
  fmtProb,
  hojeBrasilia,
  ordenarDicas,
  painelQueryOptions,
  rotuloDia,
  somarDias,
  tempoAte,
  type Dica,
  type Jogo,
  type Painel,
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

/** "qua 16/12" -> ["qua", "16/12"]; Hoje/Amanhã ganham a data embaixo. */
function partesDia(data: string, hoje: string): [string, string] {
  const rotulo = rotuloDia(data, hoje);
  if (rotulo === "Hoje" || rotulo === "Amanhã") return [rotulo, diaMes(data)];
  const [semana, ...resto] = rotulo.split(" ");
  return [semana ?? rotulo, resto.join(" ") || diaMes(data)];
}

function Rolagem({ rotulo, children }: { rotulo: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={rotulo} className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
      {children}
    </div>
  );
}

function BotaoDia({
  ativo,
  onClick,
  cima,
  baixo,
}: {
  ativo: boolean;
  onClick: () => void;
  cima: string;
  baixo: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={ativo}
      onClick={onClick}
      className={cn(
        "flex min-w-[4.5rem] shrink-0 flex-col items-center rounded-xl px-3 py-2 transition-colors",
        ativo ? "bg-foreground text-background" : "bg-card text-foreground hover:bg-secondary",
      )}
    >
      <span className="text-sm font-semibold leading-tight">{cima}</span>
      <span className={cn("text-[11px] leading-tight", ativo ? "text-background/70" : "text-muted-foreground")}>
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
        "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1.5 text-sm transition-colors",
        ativo
          ? "border-primary bg-primary/15 font-semibold text-foreground"
          : "border-border text-muted-foreground hover:text-foreground",
      )}
    >
      {children}
      {contagem != null ? (
        <span className={cn("text-xs", ativo ? "text-primary" : "text-muted-foreground/80")}>{contagem}</span>
      ) : null}
    </button>
  );
}

type Modo = "todos" | "dica" | "alta";

function Segmentado({ modo, onChange }: { modo: Modo; onChange: (m: Modo) => void }) {
  const opcoes: { valor: Modo; rotulo: string }[] = [
    { valor: "todos", rotulo: "Todos" },
    { valor: "dica", rotulo: "Com dica" },
    { valor: "alta", rotulo: "Confiança alta" },
  ];
  return (
    <div role="radiogroup" aria-label="Quais jogos mostrar" className="grid grid-cols-3 rounded-xl bg-card p-1">
      {opcoes.map((o) => {
        const on = o.valor === modo;
        return (
          <button
            key={o.valor}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(o.valor)}
            className={cn(
              "rounded-lg py-1.5 text-sm transition-colors",
              on ? "bg-background font-semibold text-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {o.rotulo}
          </button>
        );
      })}
    </div>
  );
}

/** Odd da dica ou, sem odd na fonte, a odd mínima que a casa precisa pagar. */
function textoOdd(d: Dica): string {
  return d.odd != null ? `odd ${fmtOdd(d.odd)}` : `sem odd, justa ${fmtOdd(d.odd_justa ?? d.odd_minima ?? null)}`;
}

/** A dica mais forte do recorte atual (maior pontuação: valor da odd + vantagem sobre a liga). */
function DicaDoDia({ jogos, titulo }: { jogos: Jogo[]; titulo: string }) {
  let melhor: { jogo: Jogo; dica: Dica } | null = null;
  for (const jogo of jogos) {
    const d = ordenarDicas(jogo.dicas)[0];
    if (!d) continue;
    const nota = (x: Dica) => x.pontuacao ?? x.prob ?? 0;
    if (!melhor || nota(d) > nota(melhor.dica)) melhor = { jogo, dica: d };
  }
  if (!melhor) return null;
  const { jogo, dica } = melhor;
  return (
    <Link
      to="/jogo/$id"
      params={{ id: jogo.id }}
      className="mt-5 block rounded-2xl bg-primary p-5 text-primary-foreground transition-transform active:scale-[0.99]"
    >
      <p className="text-sm font-medium text-primary-foreground/75">{titulo}</p>
      <div className="mt-3 flex items-end justify-between gap-4">
        <p className="min-w-0 text-xl font-bold leading-tight">{dica.mercado ?? "Dica"}</p>
        <p className="wide shrink-0 text-5xl font-extrabold leading-none tracking-tight">{fmtProb(dica.prob)}</p>
      </div>
      <div className="mt-4 flex items-center justify-between gap-3 border-t border-primary-foreground/15 pt-3 text-sm">
        <span className="min-w-0 truncate font-semibold">
          {jogo.mandante} x {jogo.visitante}
        </span>
        <span className="shrink-0 text-primary-foreground/75">
          {jogo.hora}, {textoOdd(dica)}
        </span>
      </div>
    </Link>
  );
}

function BilheteDoDiaPainel({ bilhete, jogos }: { bilhete: NonNullable<Painel["bilhete_do_dia"]>; jogos: Jogo[] }) {
  const itens = bilhete.itens ?? [];
  if (itens.length < 2) return null;
  const pares = itens
    .map((i) => {
      const jogo = jogos.find((j) => j.id === i.jogo_id);
      const dica = jogo?.dicas?.find((d) => d.mercado_id === i.mercado_id);
      return jogo && dica ? { jogo, dica } : null;
    })
    .filter((x): x is { jogo: Jogo; dica: Dica } => x !== null);
  return (
    <Panel className="mt-4 overflow-hidden">
      <div className="flex items-baseline justify-between border-b border-border px-4 py-3">
        <h2 className="text-sm font-semibold text-foreground">Bilhete do dia</h2>
        <span className="text-xs text-muted-foreground">{rotuloDia(bilhete.data ?? "", hojeBrasilia())}</span>
      </div>
      <ul className="divide-y divide-border">
        {itens.map((i, k) => (
          <li key={k} className="flex items-center gap-3 px-4 py-2.5">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-foreground">{i.mercado}</p>
              <p className="truncate text-xs text-muted-foreground">
                {i.mandante} x {i.visitante}, {i.hora}
              </p>
            </div>
            <span className="wide shrink-0 text-sm font-bold text-foreground">{fmtOdd(i.odd ?? i.odd_justa ?? null)}</span>
          </li>
        ))}
      </ul>
      <div className="flex items-center justify-between gap-3 bg-primary px-4 py-3 text-primary-foreground">
        <div>
          <p className="text-[11px] text-primary-foreground/75">Odd justa total</p>
          <p className="wide text-xl font-extrabold leading-none">{fmtOdd(bilhete.odd_justa ?? null)}</p>
        </div>
        <div className="text-right">
          <p className="text-[11px] text-primary-foreground/75">Chance de bater tudo</p>
          <p className="wide text-xl font-extrabold leading-none">{fmtProb(bilhete.prob)}</p>
        </div>
      </div>
      {pares.length > 0 ? (
        <button
          type="button"
          onClick={() => adicionarVarios(pares)}
          className="w-full border-t border-border px-4 py-2.5 text-sm font-semibold text-primary hover:bg-foreground/5"
        >
          Usar no meu bilhete
        </button>
      ) : null}
    </Panel>
  );
}

function ComoLer() {
  return (
    <details className="group mt-4 rounded-xl bg-card px-4 py-3 text-sm">
      <summary className="cursor-pointer list-none text-muted-foreground marker:hidden">
        <span className="text-foreground">Como ler o painel</span>
        <span className="ml-1 group-open:hidden">(toque para abrir)</span>
      </summary>
      <ul className="mt-3 space-y-2.5 text-muted-foreground">
        <li className="flex items-center gap-2.5">
          <CardMarker confianca="alta" /> 3 estrelas: confiança alta. <CardMarker confianca="média" /> 2 estrelas: média.
        </li>
        <li className="flex items-center gap-2.5">
          <FormDots forma="VED" /> Últimos 5 jogos, o mais recente à direita: cheio vitória, contorno empate, vermelho derrota.
        </li>
        <li>Siglas como JUV e MON são abreviações dos times, como no placar da TV.</li>
        <li>
          Para cada jogo, o painel procura em cada tipo de mercado a linha com chance perto de 62%, ou seja, odd justa
          perto de 1,60. A porcentagem é essa chance. Se a casa pagar mais que a odd justa, a aposta tem valor.
        </li>
      </ul>
    </details>
  );
}

function TimeLinha({ nome, info }: { nome: string | null | undefined; info: TimeInfo | null | undefined }) {
  return (
    <div className="flex items-center gap-2.5">
      <TeamBadge nome={nome} />
      <span className="min-w-0 flex-1 truncate text-[15px] font-semibold text-foreground">
        {nome ?? "–"}
        {info?.posicao != null ? (
          <span className="ml-1.5 text-xs font-normal text-muted-foreground">{fmtPosicao(info.posicao)}</span>
        ) : null}
      </span>
      <FormDots forma={info?.forma} />
    </div>
  );
}

function LinhaJogo({ jogo }: { jogo: Jogo }) {
  const dicas = ordenarDicas(jogo.dicas);
  const melhor = dicas[0];
  const extras = dicas.length - 1;
  return (
    <Link
      to="/jogo/$id"
      params={{ id: jogo.id }}
      className="block px-4 py-3.5 transition-colors hover:bg-foreground/[0.03]"
    >
      <div className="mb-2.5 flex items-center justify-between">
        <span className="wide text-sm font-bold text-foreground">
          {jogo.hora ?? "–"}
          {tempoAte(jogo.data, jogo.hora) ? (
            <span className="ml-2 font-sans text-xs font-normal text-primary" style={{ fontStretch: "100%" }}>
              {tempoAte(jogo.data, jogo.hora)}
            </span>
          ) : null}
        </span>
        <span className="inline-flex items-center gap-0.5 text-xs text-muted-foreground">
          Ver jogo
          <ChevronRight className="size-3.5" aria-hidden="true" />
        </span>
      </div>
      <div className="space-y-2">
        <TimeLinha nome={jogo.mandante} info={jogo.mandante_info} />
        <TimeLinha nome={jogo.visitante} info={jogo.visitante_info} />
      </div>
      {melhor ? (
        <div className="mt-3 flex items-center gap-2.5 rounded-xl bg-background/55 px-3 py-2.5">
          <CardMarker confianca={melhor.confianca} />
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-medium leading-snug text-foreground">{melhor.mercado ?? "Dica"}</span>
            <span className="block text-xs text-muted-foreground">
              {textoOdd(melhor)}
              {extras > 0 ? `, mais ${extras} ${extras === 1 ? "dica" : "dicas"}` : ""}
            </span>
          </span>
          <span className="wide shrink-0 text-lg font-extrabold text-primary">{fmtProb(melhor.prob)}</span>
        </div>
      ) : (
        <p className="mt-3 rounded-xl border border-dashed border-border px-3 py-2.5 text-sm text-muted-foreground">
          {jogo.observacao ? "Jogo de copa: sem dica automática" : "Sem dica forte neste jogo"}
        </p>
      )}
    </Link>
  );
}

function JogosPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const { data, isPending, refetch } = useQuery(painelQueryOptions);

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
  const modo: Modo = filtros.alta ? "alta" : filtros.dica ? "dica" : "todos";

  const jogos = data.jogos ?? [];
  const hoje = hojeBrasilia();
  const amanha = somarDias(hoje, 1);
  const datas = new Set(jogos.map((j) => j.data ?? "").filter(Boolean));
  const dias = [hoje, amanha, ...[...datas].filter((d) => d !== hoje && d !== amanha).sort()];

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
  const temFiltro = filtros.dia || filtros.liga || filtros.dica || filtros.alta || filtros.mercado || filtros.q;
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
        <BotaoDia ativo={!filtros.dia} onClick={() => aplicar({ dia: null })} cima="Todos" baixo="7 dias" />
        {dias.map((d) => {
          const [cima, baixo] = partesDia(d, hoje);
          return (
            <BotaoDia
              key={d}
              ativo={filtros.dia === d}
              onClick={() => aplicar({ dia: d })}
              cima={cima}
              baixo={baixo}
            />
          );
        })}
      </Rolagem>

      <DicaDoDia jogos={visiveis} titulo={tituloDestaque} />
      {data.bilhete_do_dia ? <BilheteDoDiaPainel bilhete={data.bilhete_do_dia} jogos={jogos} /> : null}
      <ComoLer />

      <div className="mt-6 space-y-3">
        <Segmentado
          modo={modo}
          onChange={(m) => aplicar({ dica: m === "dica", alta: m === "alta" })}
        />
        <label className="flex items-center gap-2 rounded-xl bg-card px-3 py-2.5">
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
        <Rolagem rotulo="Escolher o mercado">
          <Chip ativo={!filtros.mercado} onClick={() => aplicar({ mercado: null })}>
            Todos os mercados
          </Chip>
          {FAMILIAS.map((f) => (
            <Chip key={f.valor} ativo={filtros.mercado === f.valor} onClick={() => aplicar({ mercado: f.valor })}>
              {f.rotulo}
            </Chip>
          ))}
        </Rolagem>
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

      <div className="mt-5 flex items-center justify-between px-1 text-xs text-muted-foreground" aria-live="polite">
        <span>
          {visiveis.length} {visiveis.length === 1 ? "jogo" : "jogos"}, {totalDicas}{" "}
          {totalDicas === 1 ? "dica" : "dicas"}
        </span>
        <span className="inline-flex items-center gap-3">
          <CardMarker confianca="alta" comTexto />
          <CardMarker confianca="média" comTexto />
        </span>
      </div>

      {grupos.length === 0 ? (
        <Panel className="mt-4 px-5 py-8 text-center">
          <p className="text-sm text-foreground">
            Nenhum jogo {temFiltro ? "com esses filtros" : "nos próximos dias"}.
          </p>
          {temFiltro ? (
            <button
              type="button"
              onClick={() => aplicar({ dia: null, liga: null, dica: false, alta: false, mercado: null, q: null })}
              className="mt-3 text-sm font-semibold text-primary underline-offset-4 hover:underline"
            >
              Limpar filtros
            </button>
          ) : (
            <p className="mt-1 text-sm text-muted-foreground">A lista é atualizada às 6h e às 12h.</p>
          )}
        </Panel>
      ) : (
        grupos.map((dia) => (
          <section key={dia.data} className="mt-6">
            <h2 className="wide px-1 text-2xl font-extrabold tracking-tight text-foreground">
              {rotuloDia(dia.data, hoje)}
              {dia.data === hoje || dia.data === amanha ? (
                <span className="ml-2 text-base font-medium text-muted-foreground">{diaMes(dia.data)}</span>
              ) : null}
            </h2>
            <div className="mt-3 grid items-start gap-4 lg:grid-cols-2">
              {dia.ligas.map((liga) => (
                <Panel key={liga.codigo} className="overflow-hidden">
                  <div className="flex items-baseline justify-between gap-3 border-b border-border px-4 py-3">
                    <h3 className="text-sm font-semibold text-foreground">
                      {liga.nome}
                      {liga.pais ? (
                        <span className="ml-2 text-xs font-normal text-muted-foreground">{liga.pais}</span>
                      ) : null}
                    </h3>
                    <span className="text-xs text-muted-foreground">
                      {liga.jogos.length} {liga.jogos.length === 1 ? "jogo" : "jogos"}
                    </span>
                  </div>
                  <ul className="divide-y divide-border">
                    {liga.jogos.map((jogo) => (
                      <li key={jogo.id}>
                        <LinhaJogo jogo={jogo} />
                      </li>
                    ))}
                  </ul>
                </Panel>
              ))}
            </div>
          </section>
        ))
      )}
    </div>
  );
}
