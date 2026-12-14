import { useSyncExternalStore } from "react";

import type { Dica, ItemBilhete, Jogo } from "@/lib/painel";

/** Bilhete (múltipla) montado pelo tipster. Fica só neste aparelho (localStorage). */
const CHAVE = "pombatips.bilhete.v1";
const ouvintes = new Set<() => void>();
let cache: ItemBilhete[] | null = null;
const VAZIO: ItemBilhete[] = [];

function ler(): ItemBilhete[] {
  if (cache) return cache;
  try {
    const bruto = typeof window === "undefined" ? null : window.localStorage.getItem(CHAVE);
    const lista: unknown = bruto ? JSON.parse(bruto) : [];
    cache = Array.isArray(lista) ? (lista as ItemBilhete[]) : [];
  } catch {
    cache = [];
  }
  return cache;
}

function gravar(itens: ItemBilhete[]) {
  cache = itens;
  try {
    window.localStorage.setItem(CHAVE, JSON.stringify(itens));
  } catch {
    /* sem armazenamento (aba anônima): o bilhete vale só nesta sessão */
  }
  ouvintes.forEach((f) => f());
}

function assinar(f: () => void) {
  ouvintes.add(f);
  return () => {
    ouvintes.delete(f);
  };
}

export function useBilhete(): ItemBilhete[] {
  return useSyncExternalStore(assinar, ler, () => VAZIO);
}

export function chaveDica(jogo: Jogo, dica: Dica): string {
  return `${jogo.id}|${dica.mercado_id ?? dica.mercado ?? ""}`;
}

export function alternarNoBilhete(jogo: Jogo, dica: Dica) {
  const chave = chaveDica(jogo, dica);
  const atual = ler();
  if (atual.some((i) => i.chave === chave)) {
    gravar(atual.filter((i) => i.chave !== chave));
    return;
  }
  gravar([
    ...atual,
    {
      chave,
      jogo_id: jogo.id,
      mandante: jogo.mandante ?? "",
      visitante: jogo.visitante ?? "",
      data: jogo.data ?? "",
      hora: jogo.hora ?? "",
      mercado: dica.mercado ?? "",
      prob: dica.prob ?? null,
      odd: dica.odd ?? null,
      odd_minima: dica.odd_minima ?? null,
    },
  ]);
}

/** Junta várias seleções de uma vez, sem repetir as que já estão no bilhete. */
export function adicionarVarios(pares: { jogo: Jogo; dica: Dica }[]) {
  const atual = ler();
  const novos = pares
    .filter(({ jogo, dica }) => !atual.some((i) => i.chave === chaveDica(jogo, dica)))
    .map(({ jogo, dica }) => ({
      chave: chaveDica(jogo, dica),
      jogo_id: jogo.id,
      mandante: jogo.mandante ?? "",
      visitante: jogo.visitante ?? "",
      data: jogo.data ?? "",
      hora: jogo.hora ?? "",
      mercado: dica.mercado ?? "",
      prob: dica.prob ?? null,
      odd: dica.odd ?? null,
      odd_minima: dica.odd_minima ?? null,
    }));
  if (novos.length) gravar([...atual, ...novos]);
}

export function removerDoBilhete(chave: string) {
  gravar(ler().filter((i) => i.chave !== chave));
}

export function limparBilhete() {
  gravar([]);
}
