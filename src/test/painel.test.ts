import { describe, expect, it } from "vitest";

import {
  agruparJogos,
  atualizadoEm,
  combinarBilhete,
  montarBilheteDoDia,
  dadosVelhos,
  fmtRoi,
  fmtUnidades,
  tempoAte,
  filtrarJogos,
  fmtNum,
  fmtOdd,
  fmtProb,
  ordenarDicas,
  rotuloDia,
  placarDicas,
  tituloDia,
  resultadosPorDia,
  type Jogo,
  type JogoResultado,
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

describe("melhorias para o tipster", () => {
  it("ordena pela pontuação quando os dados trazem", () => {
    const dicas = [
      { mercado: "chance alta, sem valor", prob: 0.9, confianca: "alta", pontuacao: 0.1 },
      { mercado: "com valor", prob: 0.6, confianca: "média", pontuacao: 0.25 },
    ];
    expect(ordenarDicas(dicas).map((d) => d.mercado)).toEqual(["com valor", "chance alta, sem valor"]);
  });

  it("filtra por família de mercado e por nome de time sem acento", () => {
    const lista: Jogo[] = [
      { id: "x", mandante: "Atlético", visitante: "Sevilla", dicas: [{ familia: "escanteios do time", prob: 0.7 }] },
      { id: "y", mandante: "Porto", visitante: "Benfica", dicas: [{ familia: "cartões", prob: 0.7 }] },
    ];
    expect(filtrarJogos(lista, { familia: "escanteios" }).map((j) => j.id)).toEqual(["x"]);
    expect(filtrarJogos(lista, { busca: "atletico" }).map((j) => j.id)).toEqual(["x"]);
    expect(filtrarJogos(lista, { busca: "BENF" }).map((j) => j.id)).toEqual(["y"]);
  });

  it("formata lucro em unidades e retorno", () => {
    expect(fmtUnidades(3.24)).toBe("+3,2 u");
    expect(fmtUnidades(-1)).toBe("−1,0 u");
    expect(fmtRoi(0.123)).toBe("+12%");
    expect(fmtRoi(-0.06)).toBe("−6%");
    expect(fmtRoi(null)).toBe("–");
  });

  it("diz quanto falta para o jogo", () => {
    const agora = new Date("2026-12-14T15:00:00-03:00");
    expect(tempoAte("2026-12-14", "15:40", agora)).toBe("em 40 min");
    expect(tempoAte("2026-12-14", "18:00", agora)).toBe("em 3 h");
    expect(tempoAte("2026-12-14", "14:00", agora)).toBe("começou");
    expect(tempoAte("2026-12-16", "18:00", agora)).toBeNull();
  });

  it("avisa quando os dados estão velhos", () => {
    const agora = new Date("2026-12-16T12:00:00-03:00");
    expect(dadosVelhos("2026-12-14T06:17-03:00", agora)).toBe(true);
    expect(dadosVelhos("2026-12-16T06:17-03:00", agora)).toBe(false);
  });

  it("combina a múltipla e avisa seleção repetida no mesmo jogo", () => {
    const base = { mandante: "A", visitante: "B", data: "2026-12-14", hora: "17:00", mercado: "m", odd_minima: 1.5 };
    const r = combinarBilhete([
      { ...base, chave: "1", jogo_id: "j1", prob: 0.7, odd: 1.6 },
      { ...base, chave: "2", jogo_id: "j2", prob: 0.6, odd: 1.8 },
    ]);
    expect(r.prob).toBeCloseTo(0.42);
    expect(r.odd).toBeCloseTo(2.88);
    expect(r.mesmoJogo).toBe(false);
    const semOdd = combinarBilhete([
      { ...base, chave: "1", jogo_id: "j1", prob: 0.7, odd: null },
      { ...base, chave: "3", jogo_id: "j1", prob: 0.6, odd: 1.8 },
    ]);
    expect(semOdd.odd).toBeNull();
    expect(semOdd.mesmoJogo).toBe(true);
  });
});

describe("bilhete do dia", () => {
  const dica = (prob: number, acerto: number) => ({ mercado_id: `m${prob}`, prob, odd_justa: 1 / prob, acerto_teste: acerto, pontuacao: acerto });
  const jogos: Jogo[] = [
    { id: "ja", data: "2026-12-14", hora: "14:30", dicas: [dica(0.62, 0.6)] },
    { id: "jb", data: "2026-12-14", hora: "20:00", dicas: [dica(0.63, 0.66)] },
    { id: "jc", data: "2026-12-14", hora: "21:00", dicas: [dica(0.61, 0.62)] },
    { id: "jd", data: "2026-12-15", hora: "17:00", dicas: [dica(0.64, 0.6)] },
    { id: "je", data: "2026-12-15", hora: "19:00", dicas: [dica(0.6, 0.65)] },
  ];
  const agora = new Date("2026-12-14T17:19:00-03:00");

  it("usa só o dia escolhido", () => {
    const b = montarBilheteDoDia(jogos, "2026-12-15", agora);
    expect(b?.data).toBe("2026-12-15");
    expect(b?.itens.map((i) => i.jogo.id)).toEqual(["je", "jd"]);
  });

  it("deixa de fora jogo que já começou", () => {
    const b = montarBilheteDoDia(jogos, "2026-12-14", agora);
    expect(b?.itens.map((i) => i.jogo.id)).toEqual(["jb", "jc"]);
  });

  it("sem dia, pega o primeiro dia com jogos por começar; sem 2 jogos, não monta", () => {
    expect(montarBilheteDoDia(jogos, null, agora)?.data).toBe("2026-12-14");
    expect(montarBilheteDoDia(jogos, "2026-12-16", agora)).toBeNull();
  });
});

describe("resultados", () => {
  const res: JogoResultado[] = [
    { id: "a", data: "2026-12-14", hora: "17:00", dicas: [{ resultado: "green" }, { resultado: "red" }, { resultado: "green" }] },
    { id: "b", data: "2026-12-15", hora: "20:00", dicas: [{ resultado: null }, { resultado: "sem dado" }] },
    { id: "c", data: "2026-12-14", hora: "12:00", dicas: [{ resultado: "green" }] },
  ];
  it("conta greens, reds e aguardando", () => {
    expect(placarDicas(res)).toEqual({ greens: 3, reds: 1, aguardando: 1, taxa: 0.75 });
    expect(placarDicas([]).taxa).toBeNull();
  });
  it("agrupa por dia, mais recente primeiro e jogos por hora", () => {
    const dias = resultadosPorDia(res);
    expect(dias.map((d) => d.data)).toEqual(["2026-12-15", "2026-12-14"]);
    expect(dias[1]!.jogos.map((j) => j.id)).toEqual(["c", "a"]);
  });
});

describe("tituloDia", () => {
  it("mostra a data uma vez só", () => {
    expect(tituloDia("2026-12-15", "2026-12-15")).toBe("Hoje, 15/12");
    expect(tituloDia("2026-12-14", "2026-12-15")).toBe("Ontem, 14/12");
    expect(tituloDia("2026-12-18", "2026-12-15")).toBe("sex 18/12");
  });
});
