import { Check, Clock3, Minus, RefreshCw, X } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

const NOME_RESULTADO: Record<string, string> = { V: "vitória", E: "empate", D: "derrota" };

/** Forma recente em letras, como na tabela do jornal: V verde, E cinza, D vermelho. */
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
  if (letras.length === 0) return <span className="text-xs text-muted-foreground">sem jogos</span>;
  return (
    <span
      role="img"
      aria-label={`Últimos jogos: ${letras.map((l) => NOME_RESULTADO[l] ?? l).join(", ")}`}
      className="inline-flex shrink-0 items-center gap-[3px]"
    >
      {letras.map((l, i) => (
        <span
          key={i}
          aria-hidden="true"
          className={cn(
            "wide grid place-items-center rounded-[4px] font-bold leading-none",
            size === "lg" ? "size-6 text-xs" : "size-[18px] text-[10px]",
            l === "V" && "bg-primary text-primary-foreground",
            l === "E" && "bg-foreground/20 text-foreground",
            l === "D" && "bg-destructive text-white",
          )}
        >
          {l}
        </span>
      ))}
    </span>
  );
}

/** Confiança escrita por extenso: "Alta" em bloco branco, "Média" só com contorno. */
export function CardMarker({
  confianca,
}: {
  confianca: string | null | undefined;
  comTexto?: boolean;
}) {
  if (!confianca) return null;
  const alta = confianca.toLowerCase() === "alta";
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-md px-1.5 py-0.5 text-[11px] font-semibold leading-none",
        alta ? "bg-foreground text-background" : "border border-foreground/35 text-foreground/85",
      )}
    >
      <span className="sr-only">Confiança </span>
      {alta ? "Alta" : "Média"}
    </span>
  );
}

/** Ícone do resultado de uma dica: verde acertou, vermelho errou, âmbar ainda não conferida. */
export function ResultadoIcone({ resultado, size = "md" }: { resultado: string | null | undefined; size?: "sm" | "md" }) {
  const caixa = size === "sm" ? "size-5" : "size-7";
  const icone = size === "sm" ? "size-3" : "size-4";
  if (resultado === "green")
    return (
      <span className={cn("grid shrink-0 place-items-center rounded-full bg-primary text-primary-foreground", caixa)}>
        <Check className={icone} strokeWidth={3} aria-hidden="true" />
        <span className="sr-only">Green</span>
      </span>
    );
  if (resultado === "red")
    return (
      <span className={cn("grid shrink-0 place-items-center rounded-full bg-destructive text-white", caixa)}>
        <X className={icone} strokeWidth={3} aria-hidden="true" />
        <span className="sr-only">Red</span>
      </span>
    );
  if (resultado === "sem dado")
    return (
      <span className={cn("grid shrink-0 place-items-center rounded-full bg-foreground/15 text-muted-foreground", caixa)}>
        <Minus className={icone} strokeWidth={3} aria-hidden="true" />
        <span className="sr-only">Sem dado para conferir</span>
      </span>
    );
  return (
    <span className={cn("grid shrink-0 place-items-center rounded-full border-2 border-warning text-warning", caixa)}>
      <Clock3 className={icone} strokeWidth={2.5} aria-hidden="true" />
      <span className="sr-only">Aguardando resultado</span>
    </span>
  );
}

/** Barra de 0 a 1. `marca` desenha um risco de referência (ex.: chance prevista). */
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
    <div className="relative h-1.5 w-full rounded-full bg-foreground/10" aria-hidden="true">
      <div
        className={cn("h-full rounded-full", destaque ? "bg-primary" : "bg-foreground/60")}
        style={{ width: `${pct(value)}%` }}
      />
      {typeof marca === "number" ? (
        <span className="absolute -top-1 h-3.5 w-0.5 rounded bg-foreground" style={{ left: `${pct(marca)}%` }} />
      ) : null}
    </div>
  );
}

/** Sigla do time como no placar da TV: "Juventus" -> "JUV", "Sp Braga" -> "SPB". */
export function siglaTime(nome: string | null | undefined): string {
  const limpo = (nome ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^A-Za-z0-9 ]/g, " ").trim();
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
        "wide grid shrink-0 place-items-center rounded-lg bg-secondary font-bold text-foreground",
        size === "lg" ? "size-14 text-base" : "size-7 text-[10px]",
      )}
    >
      {siglaTime(nome)}
    </span>
  );
}

/** Bloco de conteúdo: superfície um tom acima do fundo. */
export function Panel({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("rounded-2xl border border-border bg-card", className)}>{children}</div>;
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
        <h2 className="wide text-xl font-bold text-foreground">{titulo}</h2>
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
      <div className="wide text-3xl font-bold leading-none text-foreground">{valor}</div>
      <div className="mt-1.5 text-xs leading-snug text-muted-foreground">{rotulo}</div>
    </div>
  );
}

export function LoadingState() {
  return (
    <div role="status" aria-live="polite" className="mt-6 space-y-3">
      <span className="sr-only">Carregando os jogos</span>
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="h-28 animate-pulse rounded-2xl bg-card" aria-hidden="true" />
      ))}
    </div>
  );
}

export function ErrorState({ onRetry }: { onRetry: () => void }) {
  return (
    <div role="alert" className="mt-8 rounded-2xl border border-destructive/40 bg-destructive/10 p-5">
      <h2 className="font-semibold text-foreground">Os dados não carregaram</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        O arquivo de jogos não respondeu. Verifique a internet e tente de novo.
      </p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-4 inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground"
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
