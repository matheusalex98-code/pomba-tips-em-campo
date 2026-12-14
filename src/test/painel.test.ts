import { describe, expect, it } from "vitest";

import {
  agruparJogos,
  atualizadoEm,
  filtrarJogos,
  fmtNum,
  fmtOdd,
  fmtProb,
  ordenarDicas,
  rotuloDia,
  type Jogo,
} from "@/lib/painel";

const jogos: Jogo[] = [
  {
    id: "a",
    liga: "E0",
    liga_nome: "Premier League",
    data: "2026-12-15",
    hora: "17:00",
    dicas: [
      { mercado: "Média forte", prob: 0.95, confianca: "média" },
      { mercado: "Alta", prob: 0.8, confianca: "alta" },
    ],
  },
  { id: "b", liga: "I1", liga_nome: "Serie A", data: "2026-12-14", hora: "14:30", dicas: [] },
  {
    id: "c",
    liga: "I1",
    liga_nome: "Serie A",
    data: "2026-12-14",
    hora: "11:00",
    dicas: [{ mercado: "Só média", prob: 0.7, confianca: "média" }],
  },
  { id: "d", liga: "E0", data: "2026-12-14", hora: "16:00", dicas: null },
];

describe("formatação pt-BR", () => {
  it("usa vírgula decimal e traço para valores ausentes", () => {
    expect(fmtNum(2.75, 2)).toBe("2,75");
    expect(fmtNum(9)).toBe("9,0");
    expect(fmtOdd(1.8)).toBe("1,80");
    expect(fmtNum(null)).toBe("–");
    expect(fmtProb(undefined)).toBe("–");
  });

  it("mostra a chance (0 a 1) em porcentagem", () => {
    expect(fmtProb(0.908)).toBe("91%");
  });

  it("mostra a última atualização no horário de Brasília", () => {
    expect(atualizadoEm("2026-12-14T06:17-03:00")).toBe("14/12 às 06:17");
    expect(atualizadoEm("2026-12-14T09:17:00Z")).toBe("14/12 às 06:17");
    expect(atualizadoEm(null)).toBeNull();
  });
});

describe("regras do painel", () => {
  it("destaca primeiro a dica de confiança alta, depois a maior chance", () => {
    expect(ordenarDicas(jogos[0]?.dicas).map((d) => d.mercado)).toEqual(["Alta", "Média forte"]);
    expect(ordenarDicas(null)).toEqual([]);
  });

  it("filtra por dia, liga, só com dica e confiança alta", () => {
    const ids = (f: Parameters<typeof filtrarJogos>[1]) => filtrarJogos(jogos, f).map((j) => j.id);
    expect(ids({})).toEqual(["a", "b", "c", "d"]);
    expect(ids({ dia: "2026-12-14" })).toEqual(["b", "c", "d"]);
    expect(ids({ liga: "I1" })).toEqual(["b", "c"]);
    expect(ids({ soComDica: true })).toEqual(["a", "c"]);
    expect(ids({ soAlta: true })).toEqual(["a"]);
  });

  it("agrupa por dia e depois por liga, em ordem de horário", () => {
    const grupos = agruparJogos(jogos);
    expect(grupos.map((g) => g.data)).toEqual(["2026-12-14", "2026-12-15"]);
    expect(grupos[0]?.ligas.map((l) => [l.codigo, l.jogos.map((j) => j.id)])).toEqual([
      ["I1", ["c", "b"]],
      ["E0", ["d"]],
    ]);
  });

  it("chama os dias de Hoje e Amanhã", () => {
    expect(rotuloDia("2026-12-14", "2026-12-14")).toBe("Hoje");
    expect(rotuloDia("2026-12-15", "2026-12-14")).toBe("Amanhã");
    expect(rotuloDia("2026-12-16", "2026-12-14")).toBe("qua 16/12");
  });
});
