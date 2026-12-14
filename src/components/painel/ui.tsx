import { RefreshCw } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

const NOME_RESULTADO: Record<string, string> = { V: "vitória", E: "empate", D: "derrota" };

/** Forma recente: vitória = giz cheio, empate = só o contorno, derrota = vermelho. */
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
      aria-label={`Últimos jogos: ${letras.map((l) => NOME_RESULTADO[l] ?? l).join(", ")}`}
      className={cn("inline-flex shrink-0 items-center", size === "lg" ? "gap-1.5" : "gap-1")}
    >
      {letras.map((l, i) => (
        <span
          key={i}
          aria-hidden="true"
          className={cn(
            "rounded-full",
            size === "lg" ? "size-3" : "size-2",
            l === "V" && "bg-foreground",
            l === "E" && "border border-foreground/70",
            l === "D" && "bg-destructive",
          )}
        />
      ))}
    </span>
  );
}

const ESTRELA = "M0 -10 L2.9 -3.1 L10 -3.1 L4.3 1.4 L6.4 8.6 L0 4.2 L-6.4 8.6 L-4.3 1.4 L-10 -3.1 L-2.9 -3.1Z";

/** Confiança com as estrelas da marca: 3 cheias = alta, 2 cheias e 1 vazia = média. */
export function CardMarker({
  confianca,
  comTexto = false,
}: {
  confianca: string | null | undefined;
  comTexto?: boolean;
}) {
  if (!confianca) return null;
  const alta = confianca.toLowerCase() === "alta";
  const cheias = alta ? 3 : 2;
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5">
      <svg viewBox="0 0 66 22" aria-hidden="true" className="h-3 w-9 shrink-0">
        {[0, 1, 2].map((i) => (
          <path
            key={i}
            d={ESTRELA}
            transform={`translate(${11 + i * 22} 11)`}
            fill={i < cheias ? "var(--color-primary)" : "none"}
            stroke="var(--color-primary)"
            strokeWidth={i < cheias ? 0 : 1.6}
          />
        ))}
      </svg>
      <span className={cn(comTexto ? "text-xs text-muted-foreground" : "sr-only")}>
        {alta ? "Confiança alta" : "Confiança média"}
      </span>
    </span>
  );
}

/** Traço fino de 0 a 1. `marca` desenha um risco de referência (ex.: chance prevista). */
export function Meter({
  value,
  destaque = false,
  marca,
}: {
  value: number | null | undefined;
  destaque?: boolean;
  marca?: number | null | undefined;
}) {
  const pct = (v: number | null | undefined) =>
    typeof v === "number" && Number.isFinite(v) ? Math.max(0, Math.min(1, v)) * 100 : 0;
  return (
    <div className="relative h-1 w-full rounded-full bg-foreground/12" aria-hidden="true">
      <div
        className={cn("h-full rounded-full", destaque ? "bg-primary" : "bg-foreground/70")}
        style={{ width: `${pct(value)}%` }}
      />
      {typeof marca === "number" ? (
        <span
          className="absolute -top-1 h-3 w-px bg-foreground"
          style={{ left: `${pct(marca)}%` }}
        />
      ) : null}
    </div>
  );
}

/** Sigla do time como no placar da TV: "Juventus" -> "JUV", "Sp Braga" -> "SPB". */
export function siglaTime(nome: string | null | undefined): string {
  const limpo = (nome ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Za-z0-9 ]/g, " ").trim();
  if (!limpo) return "–";
  const partes = limpo.split(/\s+/);
  if (partes.length >= 2 && (partes[0]!.length <= 3 || partes[1]!.length <= 3)) {
    return (partes[0]!.slice(0, 2) + partes[1]!.slice(0, 1)).toUpperCase();
  }
  return partes[0]!.slice(0, 3).toUpperCase();
}

export function TeamBadge({ nome, size = "sm" }: { nome: string | null | undefined; size?: "sm" | "lg" }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "wide grid shrink-0 place-items-center rounded-full border border-foreground/25 bg-background/60 font-bold text-foreground",
        size === "lg" ? "size-14 text-sm" : "size-7 text-[9px]",
      )}
    >
      {siglaTime(nome)}
    </span>
  );
}

/** Bloco de conteúdo: superfície um tom acima do gramado. */
export function Panel({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("rounded-2xl bg-card", className)}>{children}</div>;
}

export function Section({
  titulo,
  children,
  aside,
  solto = false,
}: {
  titulo: string;
  children: ReactNode;
  aside?: ReactNode;
  /** true: os filhos já trazem seus próprios blocos. */
  solto?: boolean;
}) {
  return (
    <section className="mt-8">
      <div className="mb-3 flex items-baseline justify-between gap-3 px-1">
        <h2 className="text-base font-semibold text-foreground">{titulo}</h2>
        {aside ? <div className="text-xs text-muted-foreground">{aside}</div> : null}
      </div>
      {solto ? children : <Panel className="px-4 py-3">{children}</Panel>}
    </section>
  );
}

/** Número grande com rótulo embaixo, sem caixa em volta. */
export function Stat({ valor, rotulo }: { valor: string; rotulo: string }) {
  return (
    <div className="min-w-0">
      <div className="wide text-2xl font-bold leading-none text-foreground">{valor}</div>
      <div className="mt-1.5 text-xs leading-snug text-muted-foreground">{rotulo}</div>
    </div>
  );
}

export function LoadingState() {
  return (
    <div role="status" aria-live="polite" className="mt-6 space-y-5">
      <span className="sr-only">Carregando os jogos</span>
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="space-y-2" aria-hidden="true">
          <div className="h-4 w-2/3 animate-pulse rounded bg-foreground/10" />
          <div className="h-4 w-1/2 animate-pulse rounded bg-foreground/10" />
          <div className="h-3 w-1/3 animate-pulse rounded bg-foreground/10" />
        </div>
      ))}
    </div>
  );
}

export function ErrorState({ onRetry }: { onRetry: () => void }) {
  return (
    <div role="alert" className="mt-8 border-l-2 border-destructive pl-4">
      <h2 className="font-semibold text-foreground">Os dados não carregaram</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        O arquivo de jogos não respondeu. Verifique a internet e tente de novo.
      </p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-4 inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
      >
        <RefreshCw className="size-4" aria-hidden="true" />
        Tentar de novo
      </button>
    </div>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return <div className="py-6 text-sm text-muted-foreground">{children}</div>;
}
