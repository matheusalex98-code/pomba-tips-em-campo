import { useQuery } from "@tanstack/react-query";
import { Link, useRouterState } from "@tanstack/react-router";
import { CalendarDays, RefreshCw, TrendingUp, Trophy } from "lucide-react";

import { cn } from "@/lib/utils";
import { atualizadoEm, painelQueryOptions } from "@/lib/painel";

export function TopBar() {
  const { data, isFetching, isError, refetch } = useQuery(painelQueryOptions);
  const quando = atualizadoEm(data?.gerado_em);
  return (
    <header className="sticky top-0 z-20 border-b border-border bg-background/90 backdrop-blur-md">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3">
        <div className="min-w-0">
          <h1 className="truncate font-display text-2xl font-bold uppercase leading-none tracking-wide">
            Painel <span className="text-primary">PombaTips</span>
          </h1>
          <p className="mt-1 truncate text-xs text-muted-foreground" aria-live="polite">
            {quando
              ? `Atualizado em ${quando}`
              : isError
                ? "Falha ao atualizar"
                : "Carregando…"}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void refetch()}
          disabled={isFetching}
          className="inline-flex shrink-0 items-center gap-2 rounded-full border border-border bg-card px-3.5 py-2 text-sm font-semibold text-foreground transition-colors hover:border-primary/60 hover:text-primary disabled:opacity-60"
        >
          <RefreshCw className={cn("size-4", isFetching && "animate-spin")} aria-hidden="true" />
          Atualizar
        </button>
      </div>
    </header>
  );
}

export function Footer() {
  const { data } = useQuery(painelQueryOptions);
  return (
    <footer className="mt-8 border-t border-border px-4 py-5 text-xs leading-relaxed text-muted-foreground">
      {data?.aviso ? <p>{data.aviso}</p> : null}
      <p className={cn(data?.aviso && "mt-2")}>Fonte: football-data.co.uk</p>
    </footer>
  );
}

const ABAS = [
  { to: "/", rotulo: "Jogos", Icone: CalendarDays },
  { to: "/ligas", rotulo: "Ligas", Icone: Trophy },
  { to: "/desempenho", rotulo: "Desempenho", Icone: TrendingUp },
] as const;

export function BottomNav() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const ativa = (to: string) =>
    to === "/" ? pathname === "/" || pathname.startsWith("/jogo/") : pathname.startsWith(to);
  return (
    <nav
      aria-label="Navegação principal"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md"
    >
      <ul className="mx-auto grid max-w-2xl grid-cols-3">
        {ABAS.map(({ to, rotulo, Icone }) => {
          const on = ativa(to);
          return (
            <li key={to}>
              <Link
                to={to}
                aria-current={on ? "page" : undefined}
                className={cn(
                  "flex flex-col items-center gap-1 py-2.5 text-xs font-semibold transition-colors",
                  on ? "text-primary" : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Icone className="size-5" aria-hidden="true" />
                {rotulo}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
