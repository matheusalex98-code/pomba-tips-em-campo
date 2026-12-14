import { useQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import type { ReactNode } from "react";

import { ConfidenceBadge, EmptyState, ErrorState, FormDots, LoadingState } from "@/components/painel/ui";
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
      { title: "Jogos e dicas — Painel PombaTips" },
      {
        name: "description",
        content:
          "Jogos dos próximos dias das grandes ligas europeias com tendências e dicas estatísticas de cada partida.",
      },
      { property: "og:title", content: "Jogos e dicas — Painel PombaTips" },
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

function Chip({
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
        "shrink-0 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-sm font-semibold transition-colors",
        ativo
          ? "border-primary bg-primary text-primary-foreground"
          : "border-border bg-card text-muted-foreground hover:text-foreground",
      )}
    >
      {children}
    </button>
  );
}

function ChipRow({ rotulo, children }: { rotulo: string; children: ReactNode }) {
  return (
    <div
      role="group"
      aria-label={rotulo}
      className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4"
    >
      {children}
    </div>
  );
}

function TimeLinha({ nome, info }: { nome: string | null | undefined; info: TimeInfo | null | undefined }) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
      <div className="flex min-w-0 items-baseline gap-2">
        <span className="truncate text-base font-semibold text-foreground">{nome ?? "–"}</span>
        {info?.posicao != null ? (
          <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
            {fmtPosicao(info.posicao)}
          </span>
        ) : null}
      </div>
      <FormDots forma={info?.forma} />
    </div>
  );
}

function JogoCard({ jogo }: { jogo: Jogo }) {
  const dicas = ordenarDicas(jogo.dicas);
  const melhor = dicas[0];
  const extras = dicas.length - 1;
  return (
    <Link
      to="/jogo/$id"
      params={{ id: jogo.id }}
      className="block rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/50"
    >
      <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3">
        <span className="font-display text-2xl font-semibold leading-none tabular-nums text-foreground">
          {jogo.hora ?? "–"}
        </span>
        <span className="truncate text-xs font-medium uppercase tracking-wide text-muted-foreground">
          {jogo.liga_nome ?? jogo.liga ?? ""}
        </span>
        <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
      </div>

      <div className="mt-3 space-y-1.5">
        <TimeLinha nome={jogo.mandante} info={jogo.mandante_info} />
        <TimeLinha nome={jogo.visitante} info={jogo.visitante_info} />
      </div>

      {melhor ? (
        <div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-lg border border-primary/25 bg-primary/10 p-3">
          <div className="min-w-0">
            <p className="text-sm font-semibold leading-snug text-foreground">
              {melhor.mercado ?? "Dica"}
            </p>
            <div className="mt-1.5 flex flex-wrap items-center gap-2">
              <ConfidenceBadge confianca={melhor.confianca} />
              {extras > 0 ? (
                <span className="text-xs font-medium text-muted-foreground">
                  +{extras} {extras === 1 ? "dica" : "dicas"}
                </span>
              ) : null}
            </div>
          </div>
          <span className="font-display text-4xl font-bold leading-none tabular-nums text-primary">
            {fmtProb(melhor.prob)}
          </span>
        </div>
      ) : (
        <p className="mt-3 rounded-lg bg-muted/50 px-3 py-2.5 text-sm text-muted-foreground">
          Sem dica forte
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
  const dias = [
    hoje,
    amanha,
    ...Array.from(new Set(jogos.map((j) => j.data ?? "")))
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

  return (
    <div>
      <div className="space-y-2.5">
        <ChipRow rotulo="Filtrar por dia">
          <Chip ativo={!filtros.dia} onClick={() => aplicar({ dia: null })}>
            Todos os dias
          </Chip>
          {dias.map((d) => (
            <Chip key={d} ativo={filtros.dia === d} onClick={() => aplicar({ dia: d })}>
              {rotuloDia(d, hoje)}
            </Chip>
          ))}
        </ChipRow>
        <ChipRow rotulo="Filtrar por liga">
          <Chip ativo={!filtros.liga} onClick={() => aplicar({ liga: null })}>
            Todas
          </Chip>
          {ligas.map((l) => (
            <Chip
              key={l.codigo}
              ativo={filtros.liga === l.codigo}
              onClick={() => aplicar({ liga: l.codigo })}
            >
              {l.nome}
            </Chip>
          ))}
        </ChipRow>
        <ChipRow rotulo="Filtrar por dica">
          <Chip ativo={filtros.dica} onClick={() => aplicar({ dica: !filtros.dica })}>
            Só com dica
          </Chip>
          <Chip ativo={filtros.alta} onClick={() => aplicar({ alta: !filtros.alta })}>
            Confiança alta
          </Chip>
        </ChipRow>
      </div>

      <p className="mt-4 text-xs text-muted-foreground" aria-live="polite">
        {visiveis.length} {visiveis.length === 1 ? "jogo" : "jogos"}
      </p>

      {grupos.length === 0 ? (
        <div className="mt-3">
          <EmptyState>
            <p>Nenhum jogo encontrado{temFiltro ? " com esses filtros" : ""}.</p>
            {temFiltro ? (
              <button
                type="button"
                onClick={() => aplicar({ dia: null, liga: null, dica: false, alta: false })}
                className="mt-3 font-semibold text-primary underline-offset-4 hover:underline"
              >
                Limpar filtros
              </button>
            ) : null}
          </EmptyState>
        </div>
      ) : (
        grupos.map((dia) => (
          <section key={dia.data} className="mt-4">
            <h2 className="font-display text-2xl font-bold uppercase tracking-wide text-foreground">
              {rotuloDia(dia.data, hoje)}
              {dia.data === hoje || dia.data === amanha ? (
                <span className="ml-2 text-base font-medium text-muted-foreground">
                  {diaMes(dia.data)}
                </span>
              ) : null}
            </h2>
            {dia.ligas.map((liga) => (
              <div key={liga.codigo} className="mt-3">
                <h3 className="mb-2 flex items-baseline gap-2 text-sm font-semibold text-primary">
                  {liga.nome}
                  {liga.pais ? (
                    <span className="text-xs font-normal text-muted-foreground">{liga.pais}</span>
                  ) : null}
                </h3>
                <ul className="space-y-3">
                  {liga.jogos.map((jogo) => (
                    <li key={jogo.id}>
                      <JogoCard jogo={jogo} />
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
