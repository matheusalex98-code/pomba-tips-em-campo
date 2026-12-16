import { useQuery } from "@tanstack/react-query";
import { Link, useRouterState } from "@tanstack/react-router";
import { CalendarDays, CircleCheckBig, ListOrdered, RefreshCw, Ticket } from "lucide-react";
import { useState } from "react";

import { BilheteDrawer } from "@/components/painel/bilhete";
import { Logo } from "@/components/painel/logo";
import { useBilhete } from "@/lib/bilhete";
import { cn } from "@/lib/utils";
import { atualizadoEm, dadosVelhos, painelQueryOptions } from "@/lib/painel";

export function TopBar() {
  const { data, isFetching, isError, refetch } = useQuery(painelQueryOptions);
  const quando = atualizadoEm(data?.gerado_em);
  return (
    <header className="sticky top-0 z-20 border-b border-border bg-background/90 pt-[env(safe-area-inset-top)] backdrop-blur-md">
      <div className="flex items-center justify-between gap-3 px-4 py-2.5">
        <Link to="/" aria-label="PombaTips, início" className="flex min-w-0 items-center gap-2.5">
          <img src="/mascote.png" alt="" width={36} height={36} className="size-9 shrink-0 rounded-full object-cover" />
          <span className="min-w-0">
            <Logo className="block h-7 w-auto" />
            <span className="mt-0.5 block truncate text-[11px] text-muted-foreground" aria-live="polite">
              {quando ? `Atualizado ${quando}` : isError ? "Não foi possível atualizar" : "Carregando"}
            </span>
          </span>
        </Link>
        <button
          type="button"
          onClick={() => void refetch()}
          disabled={isFetching}
          aria-label="Atualizar os dados"
          className="grid size-10 shrink-0 place-items-center rounded-full bg-card text-muted-foreground transition-colors hover:text-foreground disabled:opacity-60"
        >
          <RefreshCw className={cn("size-[18px]", isFetching && "animate-spin")} aria-hidden="true" />
        </button>
      </div>
      {data && dadosVelhos(data.gerado_em) ? (
        <p role="status" className="mx-4 mb-2.5 rounded-lg bg-warning/15 px-3 py-2 text-xs text-foreground">
          Os dados não são atualizados há mais de um dia e meio. Confira os jogos na casa antes de apostar.
        </p>
      ) : null}
    </header>
  );
}

export function Footer() {
  const { data } = useQuery(painelQueryOptions);
  return (
    <footer className="mx-4 mt-12 border-t border-border py-5 text-xs leading-relaxed text-muted-foreground">
      {data?.aviso ? <p>{data.aviso}</p> : null}
      <p className={cn(data?.aviso && "mt-2")}>Dados: football-data.co.uk e football-data.org</p>
    </footer>
  );
}

const ABAS = [
  { to: "/", rotulo: "Jogos", Icone: CalendarDays },
  { to: "/resultados", rotulo: "Resultados", Icone: CircleCheckBig },
  { to: "/ligas", rotulo: "Ligas", Icone: ListOrdered },
] as const;

export function BottomNav() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const itens = useBilhete();
  const [aberto, setAberto] = useState(false);
  const ativa = (to: string) =>
    to === "/"
      ? pathname === "/" || pathname.startsWith("/jogo/")
      : to === "/resultados"
        ? pathname.startsWith("/resultados") || pathname.startsWith("/desempenho")
        : pathname.startsWith(to);
  const classe = (on: boolean) =>
    cn(
      "relative flex w-full flex-col items-center gap-1 pb-2 pt-2.5 text-[11px] font-semibold transition-colors",
      on ? "text-foreground" : "text-muted-foreground hover:text-foreground",
    );
  return (
    <>
      <nav
        aria-label="Navegação principal"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md"
      >
        <ul className="mx-auto grid max-w-2xl grid-cols-4">
          {ABAS.map(({ to, rotulo, Icone }) => {
            const on = ativa(to);
            return (
              <li key={to}>
                <Link to={to} aria-current={on ? "page" : undefined} className={classe(on)}>
                  <span
                    className={cn(
                      "grid h-7 w-12 place-items-center rounded-full transition-colors",
                      on && "bg-primary text-primary-foreground",
                    )}
                  >
                    <Icone className="size-[18px]" aria-hidden="true" />
                  </span>
                  {rotulo}
                </Link>
              </li>
            );
          })}
          <li>
            <button type="button" onClick={() => setAberto(true)} className={classe(aberto)}>
              <span className={cn("relative grid h-7 w-12 place-items-center rounded-full", aberto && "bg-primary text-primary-foreground")}>
                <Ticket className="size-[18px]" aria-hidden="true" />
                {itens.length > 0 ? (
                  <span className="absolute -right-0.5 -top-1 grid size-4 place-items-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
                    {itens.length}
                  </span>
                ) : null}
              </span>
              Bilhete
              <span className="sr-only">{`, ${itens.length} seleções`}</span>
            </button>
          </li>
        </ul>
      </nav>
      <BilheteDrawer aberto={aberto} onAbertoChange={setAberto} />
    </>
  );
}
