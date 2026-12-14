import { useQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { CardMarker, EmptyState, ErrorState, FormDots, LoadingState } from "@/components/painel/ui";
import {
  agruparJogos,
  diaMes,
  filtrarJogos,
  fmtPosicao,
  fmtProb,
  hojeBrasilia,
  ordenarDicas,
  painelQueryOptions,
  rotuloDia,
  somarDias,
  type Jogo,
  type TimeInfo,
} from "@/lib/painel";
import { cn } from "@/lib/utils";

interface JogosSearch {
  dia?: string;
  liga?: string;
  dica?: boolean;
  alta?: boolean;
}

interface Filtros {
  dia: string | null;
  liga: string | null;
  dica: boolean;
  alta: boolean;
}

function paraSearch(f: Filtros): JogosSearch {
  return {
    ...(f.dia ? { dia: f.dia } : {}),
    ...(f.liga ? { liga: f.liga } : {}),
    ...(f.dica ? { dica: true } : {}),
    ...(f.alta ? { alta: true } : {}),
  };
}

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
    <div role="group" aria-label={rotulo} className="no-scrollbar -mx-4 flex overflow-x-auto px-4">
      {children}
    </div>
  );
}

function BotaoDia({
  ativo,
  onClick,
  cima,
  baixo,
  quantidade,
}: {
  ativo: boolean;
  onClick: () => void;
  cima: string;
  baixo: string;
  quantidade: number;
}) {
  return (
    <button
      type="button"
      aria-pressed={ativo}
      onClick={onClick}
      className={cn(
        "relative mr-1 flex shrink-0 flex-col items-start rounded-md px-3 py-2 text-left transition-colors",
        ativo ? "bg-foreground text-background" : "text-foreground hover:bg-foreground/8",
      )}
    >
      <span className="text-sm font-semibold leading-tight">{cima}</span>
      <span className={cn("text-xs leading-tight", ativo ? "text-background/70" : "text-muted-foreground")}>
        {baixo}
        {quantidade > 0 ? `, ${quantidade} ${quantidade === 1 ? "jogo" : "jogos"}` : ""}
      </span>
    </button>
  );
}

function BotaoTexto({
  ativo,
  onClick,
  children,
}: {
  ativo: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={ativo}
      onClick={onClick}
      className={cn(
        "shrink-0 whitespace-nowrap border-b-2 px-2.5 py-2 text-sm transition-colors",
        ativo
          ? "border-primary font-semibold text-foreground"
          : "border-transparent text-muted-foreground hover:text-foreground",
      )}
    >
      {children}
    </button>
  );
}

function Interruptor({
  ativo,
  onClick,
  children,
}: {
  ativo: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={ativo}
      onClick={onClick}
      className="inline-flex items-center gap-2 text-sm text-foreground"
    >
      <span
        aria-hidden="true"
        className={cn(
          "relative h-5 w-9 rounded-full transition-colors",
          ativo ? "bg-primary" : "bg-foreground/20",
        )}
      >
        <span
          className={cn(
            "absolute top-0.5 size-4 rounded-full bg-foreground transition-[left]",
            ativo ? "left-[1.125rem] bg-primary-foreground" : "left-0.5",
          )}
        />
      </span>
      {children}
    </button>
  );
}

function TimeLinha({ nome, info }: { nome: string | null | undefined; info: TimeInfo | null | undefined }) {
  return (
    <div className="flex items-center gap-3">
      <span className="min-w-0 flex-1 truncate text-[15px] font-semibold text-foreground">
        {nome ?? "–"}
        {info?.posicao != null ? (
          <span className="ml-1.5 text-xs font-normal text-muted-foreground">
            {fmtPosicao(info.posicao)}
          </span>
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
      className="grid grid-cols-[3.75rem_minmax(0,1fr)] gap-x-3 border-b border-border py-3.5 transition-colors hover:bg-foreground/[0.03]"
    >
      <span className="wide pt-0.5 text-base font-bold leading-none text-foreground">
        {jogo.hora ?? "–"}
      </span>
      <div className="min-w-0 space-y-1">
        <TimeLinha nome={jogo.mandante} info={jogo.mandante_info} />
        <TimeLinha nome={jogo.visitante} info={jogo.visitante_info} />
        {melhor ? (
          <div className="flex items-center gap-2 pt-1.5">
            <CardMarker confianca={melhor.confianca} />
            <span className="min-w-0 flex-1 truncate text-sm text-foreground">
              {melhor.mercado ?? "Dica"}
              {extras > 0 ? (
                <span className="ml-1.5 text-xs text-muted-foreground">
                  e mais {extras}
                </span>
              ) : null}
            </span>
            <span className="wide shrink-0 text-base font-bold text-primary">
              {fmtProb(melhor.prob)}
            </span>
          </div>
        ) : (
          <p className="pt-1.5 text-sm text-muted-foreground">Sem dica forte</p>
        )}
      </div>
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
  const contagem = new Map<string, number>();
  for (const j of jogos) contagem.set(j.data ?? "", (contagem.get(j.data ?? "") ?? 0) + 1);
  const dias = [
    hoje,
    amanha,
    ...Array.from(contagem.keys())
      .filter((d) => d !== "" && d !== hoje && d !== amanha)
      .sort(),
  ];
  const ligasDosJogos = new Map(jogos.map((j) => [j.liga ?? "", j.liga_nome ?? j.liga ?? ""]));
  const ligas =
    data.ligas && data.ligas.length > 0
      ? data.ligas.map((l) => ({ codigo: l.codigo, nome: l.nome ?? l.codigo }))
      : [...ligasDosJogos].filter(([c]) => c !== "").map(([codigo, nome]) => ({ codigo, nome }));

  const visiveis = filtrarJogos(jogos, {
    dia: filtros.dia,
    liga: filtros.liga,
    soComDica: filtros.dica,
    soAlta: filtros.alta,
  });
  const grupos = agruparJogos(visiveis);
  const temFiltro = filtros.dia || filtros.liga || filtros.dica || filtros.alta;
  const totalDicas = visiveis.reduce((n, j) => n + (j.dicas?.length ?? 0), 0);

  return (
    <div>
      <div className="space-y-1 pt-3">
        <Rolagem rotulo="Escolher o dia">
          <BotaoDia
            ativo={!filtros.dia}
            onClick={() => aplicar({ dia: null })}
            cima="Todos"
            baixo="7 dias"
            quantidade={0}
          />
          {dias.map((d) => {
            const [cima, baixo] = partesDia(d, hoje);
            return (
              <BotaoDia
                key={d}
                ativo={filtros.dia === d}
                onClick={() => aplicar({ dia: d })}
                cima={cima}
                baixo={baixo}
                quantidade={contagem.get(d) ?? 0}
              />
            );
          })}
        </Rolagem>
        <Rolagem rotulo="Escolher a liga">
          <BotaoTexto ativo={!filtros.liga} onClick={() => aplicar({ liga: null })}>
            Todas as ligas
          </BotaoTexto>
          {ligas.map((l) => (
            <BotaoTexto
              key={l.codigo}
              ativo={filtros.liga === l.codigo}
              onClick={() => aplicar({ liga: l.codigo })}
            >
              {l.nome}
            </BotaoTexto>
          ))}
        </Rolagem>
        <div className="flex flex-wrap gap-x-6 gap-y-2 pt-2">
          <Interruptor ativo={filtros.dica} onClick={() => aplicar({ dica: !filtros.dica })}>
            Só com dica
          </Interruptor>
          <Interruptor ativo={filtros.alta} onClick={() => aplicar({ alta: !filtros.alta })}>
            Só confiança alta
          </Interruptor>
        </div>
      </div>

      <p className="mt-5 flex items-center gap-4 text-xs text-muted-foreground" aria-live="polite">
        <span>
          {visiveis.length} {visiveis.length === 1 ? "jogo" : "jogos"}, {totalDicas}{" "}
          {totalDicas === 1 ? "dica" : "dicas"}
        </span>
        <span className="ml-auto inline-flex items-center gap-3">
          <CardMarker confianca="alta" comTexto />
          <CardMarker confianca="média" comTexto />
        </span>
      </p>

      {grupos.length === 0 ? (
        <EmptyState>
          <p>Nenhum jogo {temFiltro ? "com esses filtros" : "nos próximos dias"}.</p>
          {temFiltro ? (
            <button
              type="button"
              onClick={() => aplicar({ dia: null, liga: null, dica: false, alta: false })}
              className="mt-3 font-semibold text-primary underline-offset-4 hover:underline"
            >
              Limpar filtros
            </button>
          ) : (
            <p className="mt-1">A lista é atualizada às 6h e às 12h.</p>
          )}
        </EmptyState>
      ) : (
        grupos.map((dia) => (
          <section key={dia.data} className="mt-6">
            <h2 className="wide text-2xl font-extrabold tracking-tight text-foreground">
              {rotuloDia(dia.data, hoje)}
              {dia.data === hoje || dia.data === amanha ? (
                <span className="ml-2 text-base font-medium text-muted-foreground">
                  {diaMes(dia.data)}
                </span>
              ) : null}
            </h2>
            {dia.ligas.map((liga) => (
              <div key={liga.codigo} className="mt-4">
                <h3 className="flex items-baseline gap-2 border-b border-foreground/30 pb-1.5 text-sm font-semibold text-foreground">
                  {liga.nome}
                  {liga.pais ? (
                    <span className="text-xs font-normal text-muted-foreground">{liga.pais}</span>
                  ) : null}
                </h3>
                <ul>
                  {liga.jogos.map((jogo) => (
                    <li key={jogo.id}>
                      <LinhaJogo jogo={jogo} />
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </section>
        ))
      )}
    </div>
  );
}
