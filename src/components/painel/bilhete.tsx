import { Check, Share2, Trash2, X } from "lucide-react";
import { useState } from "react";

import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { limparBilhete, removerDoBilhete, useBilhete } from "@/lib/bilhete";
import { combinarBilhete, diaMes, fmtOdd, fmtProb } from "@/lib/painel";
import { cn } from "@/lib/utils";

/** Compartilha pelo menu do celular; sem ele, copia o texto. Devolve o que aconteceu. */
export async function compartilharTexto(texto: string): Promise<"compartilhado" | "copiado" | "falhou"> {
  try {
    if (typeof navigator !== "undefined" && "share" in navigator) {
      await navigator.share({ text: texto });
      return "compartilhado";
    }
  } catch {
    /* usuário fechou o menu: cai para copiar */
  }
  try {
    await navigator.clipboard.writeText(texto);
    return "copiado";
  } catch {
    return "falhou";
  }
}

export function BotaoCompartilhar({ texto, className }: { texto: string; className?: string }) {
  const [estado, setEstado] = useState<"parado" | "copiado" | "falhou">("parado");
  return (
    <button
      type="button"
      onClick={async () => {
        const r = await compartilharTexto(texto);
        if (r === "copiado" || r === "falhou") {
          setEstado(r);
          setTimeout(() => setEstado("parado"), 2000);
        }
      }}
      className={cn(
        "inline-flex items-center justify-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm text-foreground transition-colors hover:bg-foreground/5",
        className,
      )}
    >
      {estado === "copiado" ? <Check className="size-4" aria-hidden="true" /> : <Share2 className="size-4" aria-hidden="true" />}
      {estado === "copiado" ? "Copiado" : estado === "falhou" ? "Não deu para copiar" : "Compartilhar"}
    </button>
  );
}

export function BilheteDrawer({ aberto, onAbertoChange }: { aberto: boolean; onAbertoChange: (v: boolean) => void }) {
  const itens = useBilhete();
  const { prob, odd, mesmoJogo } = combinarBilhete(itens);
  const semOdd = itens.filter((i) => i.odd == null);
  const texto = [
    "🎟️ Múltipla PombaTips",
    ...itens.map(
      (i) =>
        `• ${i.mandante} x ${i.visitante} (${diaMes(i.data)} ${i.hora}): ${i.mercado}${i.odd != null ? ` @ ${fmtOdd(i.odd)}` : ""}`,
    ),
    odd != null ? `Odd total ${fmtOdd(odd)}, chance ${fmtProb(prob)}` : `Chance combinada ${fmtProb(prob)}`,
    "+18, aposte com responsabilidade.",
  ].join("\n");

  return (
    <Drawer open={aberto} onOpenChange={onAbertoChange} shouldScaleBackground={false}>
      <DrawerContent className="mx-auto max-h-[88vh] max-w-2xl border-border bg-background">
        <DrawerHeader className="text-left">
          <DrawerTitle className="text-lg">Bilhete</DrawerTitle>
          <DrawerDescription>
            {itens.length === 0
              ? "Toque em “Adicionar ao bilhete” numa dica para montar sua múltipla."
              : `${itens.length} ${itens.length === 1 ? "seleção" : "seleções"}, salvas só neste aparelho.`}
          </DrawerDescription>
        </DrawerHeader>

        {itens.length > 0 ? (
          <div className="overflow-y-auto px-4 pb-6">
            <ul className="divide-y divide-border rounded-2xl bg-card">
              {itens.map((i) => (
                <li key={i.chave} className="flex items-start gap-3 px-4 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-foreground">{i.mercado}</p>
                    <p className="mt-0.5 truncate text-xs text-muted-foreground">
                      {i.mandante} x {i.visitante}, {diaMes(i.data)} às {i.hora}
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      Chance {fmtProb(i.prob)},{" "}
                      {i.odd != null ? `odd ${fmtOdd(i.odd)}` : `sem odd na fonte (mínima ${fmtOdd(i.odd_minima)})`}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removerDoBilhete(i.chave)}
                    aria-label={`Tirar ${i.mercado} do bilhete`}
                    className="grid size-8 shrink-0 place-items-center rounded-full text-muted-foreground hover:text-foreground"
                  >
                    <X className="size-4" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>

            <div className="mt-4 grid grid-cols-2 gap-3 rounded-2xl bg-primary p-4 text-primary-foreground">
              <div>
                <p className="text-xs text-primary-foreground/75">Chance combinada</p>
                <p className="wide text-3xl font-extrabold leading-none">{fmtProb(prob)}</p>
              </div>
              <div className="text-right">
                <p className="text-xs text-primary-foreground/75">Odd total</p>
                <p className="wide text-3xl font-extrabold leading-none">{odd != null ? fmtOdd(odd) : "–"}</p>
              </div>
            </div>

            <ul className="mt-3 space-y-1.5 text-xs text-muted-foreground">
              {mesmoJogo ? (
                <li>Há mais de uma seleção do mesmo jogo: os resultados andam juntos e a chance real fica diferente da calculada.</li>
              ) : null}
              {semOdd.length > 0 ? (
                <li>
                  {semOdd.length} {semOdd.length === 1 ? "seleção não tem" : "seleções não têm"} odd na fonte. Confira na
                  casa antes de apostar.
                </li>
              ) : null}
              <li>Cada seleção a mais baixa a chance de acertar o bilhete inteiro.</li>
            </ul>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <BotaoCompartilhar texto={texto} />
              <button
                type="button"
                onClick={limparBilhete}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm text-muted-foreground hover:text-foreground"
              >
                <Trash2 className="size-4" aria-hidden="true" />
                Limpar bilhete
              </button>
            </div>
          </div>
        ) : (
          <div className="px-4 pb-8" />
        )}
      </DrawerContent>
    </Drawer>
  );
}
