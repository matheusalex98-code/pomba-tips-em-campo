import { RefreshCw, TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";
import { fmtProb } from "@/lib/painel";

const NOME_RESULTADO: Record<string, string> = { V: "vitória", E: "empate", D: "derrota" };

export function FormDots({
  forma,
  size = "sm",
}: {
  forma: string | null | undefined;
  size?: "sm" | "lg";
}) {
  const letras = (forma ?? "")
    .toUpperCase()
    .split("")
    .filter((l) => l in NOME_RESULTADO);
  if (letras.length === 0) return <span className="text-xs text-muted-foreground">–</span>;
  return (
    <span
      role="img"
      aria-label={`Forma: ${letras.map((l) => NOME_RESULTADO[l] ?? l).join(", ")}`}
      className="inline-flex shrink-0 items-center gap-1"
    >
      {letras.map((l, i) => (
        <span
          key={i}
          aria-hidden="true"
          className={cn(
            "rounded-full",
            size === "lg"
              ? "grid size-5 place-items-center text-[10px] font-bold leading-none"
              : "size-2.5",
            l === "V" && "bg-success text-success-foreground",
            l === "E" && "bg-draw text-background",
            l === "D" && "bg-destructive text-destructive-foreground",
          )}
        >
          {size === "lg" ? l : null}
        </span>
      ))}
    </span>
  );
}

export function ConfidenceBadge({
  confianca,
  curto = false,
}: {
  confianca: string | null | undefined;
  curto?: boolean;
}) {
  if (!confianca) return null;
  const alta = confianca.toLowerCase() === "alta";
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide",
        alta
          ? "border-success/40 bg-success/15 text-success"
          : "border-warning/40 bg-warning/15 text-warning",
      )}
    >
      {curto ? "" : "Confiança "}
      {alta ? "alta" : "média"}
    </span>
  );
}

export function ProbBar({
  label,
  value,
  destaque = false,
  nota,
}: {
  label: string;
  value: number | null | undefined;
  destaque?: boolean;
  nota?: string | null;
}) {
  const largura = typeof value === "number" ? Math.max(0, Math.min(1, value)) * 100 : 0;
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <span className="min-w-0 text-sm text-muted-foreground">
          {label}
          {nota ? <span className="ml-2 text-xs text-muted-foreground/70">{nota}</span> : null}
        </span>
        <span
          className={cn(
            "shrink-0 font-display text-xl font-semibold tabular-nums",
            destaque ? "text-primary" : "text-foreground",
          )}
        >
          {fmtProb(value)}
        </span>
      </div>
      <div className="mt-1 h-2 overflow-hidden rounded-full bg-muted">
        <div
          className={cn("h-full rounded-full", destaque ? "bg-primary" : "bg-foreground/45")}
          style={{ width: `${largura}%` }}
        />
      </div>
    </div>
  );
}

export function Section({
  titulo,
  children,
  aside,
}: {
  titulo: string;
  children: ReactNode;
  aside?: ReactNode;
}) {
  return (
    <section className="mt-6">
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <h2 className="font-display text-xl font-semibold uppercase tracking-wide text-foreground">
          {titulo}
        </h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("rounded-xl border border-border bg-card p-4", className)}>{children}</div>
  );
}

export function StatTile({ valor, rotulo }: { valor: string; rotulo: string }) {
  return (
    <div className="rounded-lg bg-muted/60 px-3 py-2.5">
      <div className="font-display text-2xl font-semibold leading-none tabular-nums text-foreground">
        {valor}
      </div>
      <div className="mt-1 text-xs leading-tight text-muted-foreground">{rotulo}</div>
    </div>
  );
}

export function LoadingState() {
  return (
    <div role="status" aria-live="polite" className="space-y-3">
      <span className="sr-only">Carregando dados…</span>
      <p className="text-sm text-muted-foreground" aria-hidden="true">
        Carregando dados…
      </p>
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-36 animate-pulse rounded-xl border border-border bg-card" />
      ))}
    </div>
  );
}

export function ErrorState({ onRetry }: { onRetry: () => void }) {
  return (
    <div role="alert" className="rounded-xl border border-destructive/40 bg-destructive/10 p-5">
      <div className="flex items-center gap-2 text-destructive">
        <TriangleAlert className="size-5 shrink-0" aria-hidden="true" />
        <h2 className="font-semibold">Não foi possível carregar os dados</h2>
      </div>
      <p className="mt-2 text-sm text-muted-foreground">
        A fonte de dados do painel não respondeu. Tente de novo em instantes.
      </p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-4 inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
      >
        <RefreshCw className="size-4" aria-hidden="true" />
        Tentar novamente
      </button>
    </div>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
      {children}
    </div>
  );
}
