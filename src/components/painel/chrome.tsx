import { useQuery } from "@tanstack/react-query";
import { Link, useRouterState } from "@tanstack/react-router";
import { ListOrdered, RefreshCw, Shirt, Target, Ticket } from "lucide-react";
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
    <header className="sticky top-0 z-20 bg-background/95 pt-[env(safe-area-inset-top)] backdrop-blur-md">
      <div className="flex items-center justify-between gap-3 px-4 pb-3 pt-4">
        <div className="min-w-0">
          <Link to="/" aria-label="PombaTips, início" className="flex items-center gap-2.5">
            <img src="/mascote.png" alt="" width={40} height={40} className="size-10 rounded-full object-cover ring-2 ring-primary/70" />
            <Logo className="h-10 w-auto" />
          </Link>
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
      {data && dadosVelhos(data.gerado_em) ? (
        <p role="status" className="mx-4 mt-2 rounded-lg bg-destructive/20 px-3 py-2 text-xs text-foreground">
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
  const itens = useBilhete();
  const [aberto, setAberto] = useState(false);
  const ativa = (to: string) =>
    to === "/" ? pathname === "/" || pathname.startsWith("/jogo/") : pathname.startsWith(to);
  const classe = (on: boolean) =>
    cn(
      "relative flex w-full flex-col items-center gap-1 py-2.5 text-xs font-medium transition-colors",
      on ? "text-primary" : "text-muted-foreground hover:text-foreground",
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
                  {on ? (
                    <span className="absolute inset-x-6 top-0 h-0.5 rounded-full bg-primary" aria-hidden="true" />
                  ) : null}
                  <Icone className="size-5" aria-hidden="true" />
                  {rotulo}
                </Link>
              </li>
            );
          })}
          <li>
            <button type="button" onClick={() => setAberto(true)} className={classe(aberto)}>
              <span className="relative">
                <Ticket className="size-5" aria-hidden="true" />
                {itens.length > 0 ? (
                  <span className="absolute -right-2.5 -top-1.5 grid size-4 place-items-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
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
