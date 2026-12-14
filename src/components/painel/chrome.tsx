import { useQuery } from "@tanstack/react-query";
import { Link, useRouterState } from "@tanstack/react-router";
import { Target, ListOrdered, RefreshCw, Shirt } from "lucide-react";

import { cn } from "@/lib/utils";
import { atualizadoEm, painelQueryOptions } from "@/lib/painel";

export function TopBar() {
  const { data, isFetching, isError, refetch } = useQuery(painelQueryOptions);
  const quando = atualizadoEm(data?.gerado_em);
  return (
    <header className="sticky top-0 z-20 bg-background/95 pt-[env(safe-area-inset-top)] backdrop-blur-md">
      <div className="flex items-center justify-between gap-3 px-4 pb-3 pt-4">
        <div className="min-w-0">
          <p className="wide truncate text-xl font-extrabold leading-none tracking-tight text-foreground">
            PombaTips
          </p>
          <p className="mt-1.5 truncate text-xs text-muted-foreground" aria-live="polite">
            {quando
              ? `Dados de ${quando}`
              : isError
                ? "Não foi possível atualizar"
                : "Carregando os jogos"}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void refetch()}
          disabled={isFetching}
          aria-label="Atualizar os dados"
          className="grid size-10 shrink-0 place-items-center rounded-full text-muted-foreground transition-colors hover:text-foreground disabled:opacity-60"
        >
          <RefreshCw className={cn("size-5", isFetching && "animate-spin")} aria-hidden="true" />
        </button>
      </div>
      <div className="mx-4 h-px bg-foreground/25" aria-hidden="true" />
    </header>
  );
}

export function Footer() {
  const { data } = useQuery(painelQueryOptions);
  return (
    <footer className="mx-4 mt-12 border-t border-border py-5 text-xs leading-relaxed text-muted-foreground">
      {data?.aviso ? <p>{data.aviso}</p> : null}
      <p className={cn(data?.aviso && "mt-2")}>Dados: football-data.co.uk</p>
    </footer>
  );
}

const ABAS = [
  { to: "/", rotulo: "Jogos", Icone: Shirt },
  { to: "/ligas", rotulo: "Ligas", Icone: ListOrdered },
  { to: "/desempenho", rotulo: "Acertos", Icone: Target },
] as const;

export function BottomNav() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const ativa = (to: string) =>
    to === "/" ? pathname === "/" || pathname.startsWith("/jogo/") : pathname.startsWith(to);
  return (
    <nav
      aria-label="Navegação principal"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md"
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
                  "relative flex flex-col items-center gap-1 py-2.5 text-xs font-medium transition-colors",
                  on ? "text-primary" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {on ? (
                  <span className="absolute inset-x-8 top-0 h-0.5 rounded-full bg-primary" aria-hidden="true" />
                ) : null}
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
