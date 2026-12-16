import { queryOptions } from "@tanstack/react-query";

export const PAINEL_URL =
  "https://raw.githubusercontent.com/matheusalex98-code/pomba-tips-em-campo/main/dados/painel.json";

type Num = number | null;
type Txt = string | null;

export interface Medias {
  gols?: Num;
  escanteios?: Num;
  cartoes?: Num;
  over25_pct?: Num;
  btts_pct?: Num;
  mandante_vence_pct?: Num;
  gols_1t_pct?: Num;
}

export interface LinhaClassificacao {
  pos?: Num;
  time?: Txt;
  pontos?: Num;
  jogos?: Num;
  saldo?: Num;
}

export interface Liga {
  codigo: string;
  nome?: Txt;
  pais?: Txt;
  jogos_disputados?: Num;
  medias?: Medias | null;
  classificacao?: LinhaClassificacao[] | null;
}

export interface Dica {
  mercado_id?: Txt;
  mercado?: Txt;
  familia?: Txt;
  prob?: Num;
  frequencia_liga?: Num;
  odd?: Num;
  valor?: Num;
  confianca?: Txt;
  motivos?: string[] | null;
  riscos?: string[] | null;
  odd_justa?: Num;
  odd_minima?: Num;
  sem_odd?: boolean | null;
  pontuacao?: Num;
  /** acerto desse tipo de mercado no teste da temporada passada */
  acerto_teste?: Num;
  /** quantas vezes a linha bateu nos últimos jogos dos times (mandante em casa, visitante fora) e na liga */
  concordancia?: { times_ok?: Num; times_n?: Num; times?: Num; liga?: Num } | null;
}

export interface TimeInfo {
  nome?: Txt;
  posicao?: Num;
  pontos?: Num;
  jogos?: Num;
  forma?: Txt;
  forma_lado?: Txt;
  pontos_ultimos5?: Num;
  momento?: Num;
  jogos_lado?: Num;
  gols_pro?: Num;
  gols_contra?: Num;
  escanteios_pro?: Num;
  escanteios_contra?: Num;
  cartoes?: Num;
  chutes_no_gol?: Num;
  over25_pct?: Num;
  btts_pct?: Num;
  sem_sofrer_pct?: Num;
  gols_1t?: Num;
  /** liga nacional de onde vêm os números (jogos de copa) */
  liga_origem?: Txt;
}

export interface Previsao {
  gols_mandante?: Num;
  gols_visitante?: Num;
  prob?: {
    casa?: Num;
    empate?: Num;
    fora?: Num;
    over15?: Num;
    over25?: Num;
    over35?: Num;
    btts?: Num;
  } | null;
  escanteios_esperados?: Num;
  prob_escanteios?: { over85?: Num; over95?: Num; over105?: Num } | null;
  cartoes_esperados?: Num;
  prob_cartoes?: { over35?: Num; over45?: Num; over55?: Num } | null;
  gols_1t_esperados?: Num;
  prob_1t?: { over05?: Num; over15?: Num } | null;
  escanteios_mandante?: Num;
  escanteios_visitante?: Num;
  prob_escanteios_times?: { mandante_over45?: Num; visitante_over35?: Num } | null;
  cartoes_mandante?: Num;
  cartoes_visitante?: Num;
  prob_cartoes_times?: { mandante_over15?: Num; visitante_over15?: Num } | null;
  chutes_esperados?: Num;
  chutes_mandante?: Num;
  chutes_visitante?: Num;
  prob_chutes?: { over65?: Num; over75?: Num; over85?: Num; over95?: Num } | null;
  prob_chutes_times?: { mandante_over35?: Num; visitante_over35?: Num } | null;
}

export interface ArbitroInfo {
  nome?: Txt;
  jogos?: Num;
  cartoes_media?: Num;
  liga_media?: Num;
  usado?: boolean | null;
}

export interface Confronto {
  data?: Txt;
  mandante?: Txt;
  visitante?: Txt;
  placar?: Txt;
  escanteios?: Num;
  cartoes?: Num;
}

export interface Jogo {
  id: string;
  liga?: Txt;
  liga_nome?: Txt;
  pais?: Txt;
  data?: Txt;
  hora?: Txt;
  mandante?: Txt;
  visitante?: Txt;
  arbitro?: Txt;
  odds?: { casa?: Num; empate?: Num; fora?: Num; over25?: Num; under25?: Num } | null;
  previsao?: Previsao | null;
  mandante_info?: TimeInfo | null;
  visitante_info?: TimeInfo | null;
  arbitro_info?: ArbitroInfo | null;
  confronto_direto?: Confronto[] | null;
  dicas?: Dica[] | null;
  destaques?: string[] | null;
  dados_suficientes?: boolean | null;
  /** explicação quando o jogo não recebe dica automática (ex.: Champions League) */
  observacao?: Txt;
}

export interface MercadoDesempenho {
  mercado_id?: Txt;
  mercado?: Txt;
  dicas?: Num;
  acertos?: Num;
  taxa?: Num;
  chance_media_prevista?: Num;
  ativo?: boolean | null;
  com_odd?: Num;
  lucro_unidades?: Num;
  roi?: Num;
  roi_160?: Num;
}

export interface BilheteDoDia {
  data?: Txt;
  prob?: Num;
  odd_justa?: Num;
  itens?: {
    jogo_id?: Txt;
    mercado_id?: Txt;
    mandante?: Txt;
    visitante?: Txt;
    liga_nome?: Txt;
    data?: Txt;
    hora?: Txt;
    mercado?: Txt;
    prob?: Num;
    odd?: Num;
    odd_justa?: Num;
  }[] | null;
}

export interface Desempenho {
  dicas?: Num;
  acertos?: Num;
  taxa?: Num;
  descricao?: Txt;
  mercados_desligados?: string[] | null;
  por_mercado?: MercadoDesempenho[] | null;
  com_odd?: Num;
  lucro_unidades?: Num;
  roi?: Num;
  por_liga?: { liga?: Txt; dicas?: Num; acertos?: Num; taxa?: Num; roi_160?: Num }[] | null;
  /** só a primeira dica de cada jogo (a que aparece na lista) */
  principal?: { dicas?: Num; acertos?: Num; taxa?: Num; roi_160?: Num } | null;
  /** retorno se todas as dicas fossem apostadas na odd-alvo (1,60) */
  roi_160?: Num;
  odd_alvo?: Num;
}

export interface DicaPublicada {
  data?: Txt;
  hora?: Txt;
  liga_nome?: Txt;
  mandante?: Txt;
  visitante?: Txt;
  mercado?: Txt;
  prob?: Num;
  odd?: Num;
  confianca?: Txt;
  resultado?: Txt;
  placar?: Txt;
}

export interface Historico {
  inicio?: Txt;
  publicadas?: Num;
  fechadas?: Num;
  pendentes?: Num;
  greens?: Num;
  reds?: Num;
  taxa?: Num;
  com_odd?: Num;
  lucro_unidades?: Num;
  roi?: Num;
  por_mercado?: { mercado?: Txt; dicas?: Num; greens?: Num; taxa?: Num }[] | null;
  ultimas?: DicaPublicada[] | null;
}

export interface DicaResultado {
  mercado_id?: Txt;
  mercado?: Txt;
  prob?: Num;
  odd?: Num;
  confianca?: Txt;
  /** "green", "red", "sem dado" ou null (aguardando) */
  resultado?: Txt;
  /** o que aconteceu no jogo: "11 escanteios", "2 x 1" */
  real?: Txt;
}

export interface JogoResultado {
  id: string;
  liga?: Txt;
  liga_nome?: Txt;
  data?: Txt;
  hora?: Txt;
  mandante?: Txt;
  visitante?: Txt;
  placar?: Txt;
  situacao?: Txt;
  estatisticas?: {
    intervalo?: number[] | null;
    escanteios?: number[] | null;
    cartoes?: number[] | null;
    chutes_no_gol?: number[] | null;
  } | null;
  dicas?: DicaResultado[] | null;
}

export interface Painel {
  resultados?: JogoResultado[] | null;
  gerado_em?: Txt;
  temporada?: Txt;
  fonte?: Txt;
  aviso?: Txt;
  ligas?: Liga[] | null;
  jogos?: Jogo[] | null;
  desempenho?: Desempenho | null;
  historico?: Historico | null;
  bilhete_do_dia?: BilheteDoDia | null;
  dados_ate?: Txt;
  odd_minima?: Num;
  xg_jogos?: Num;
}

export const DEZ_MINUTOS = 10 * 60 * 1000;

export const painelQueryOptions = queryOptions({
  queryKey: ["painel"],
  queryFn: async ({ signal }): Promise<Painel> => {
    const resposta = await fetch(PAINEL_URL, { signal, cache: "no-store" });
    if (!resposta.ok) {
      throw new Error(`A fonte de dados do painel respondeu com erro ${resposta.status}.`);
    }
    const json: unknown = await resposta.json();
    if (typeof json !== "object" || json === null) {
      throw new Error("A fonte de dados do painel devolveu um conteúdo inesperado.");
    }
    return json as Painel;
  },
  refetchInterval: DEZ_MINUTOS,
  staleTime: DEZ_MINUTOS / 2,
});

/* ---------- Formatação (sempre pt-BR, vírgula decimal) ---------- */

const VAZIO = "–";

function ehNumero(v: unknown): v is number {
  return typeof v === "number" && Number.isFinite(v);
}

export function fmtNum(v: number | null | undefined, casas = 1): string {
  if (!ehNumero(v)) return VAZIO;
  return v.toLocaleString("pt-BR", {
    minimumFractionDigits: casas,
    maximumFractionDigits: casas,
  });
}

export function fmtInt(v: number | null | undefined): string {
  return fmtNum(v, 0);
}

/** Probabilidade de 0 a 1 -> "91%". */
export function fmtProb(v: number | null | undefined): string {
  if (!ehNumero(v)) return VAZIO;
  return `${Math.round(v * 100)}%`;
}

/** Percentual que já vem de 0 a 100 -> "86%". */
export function fmtPct(v: number | null | undefined): string {
  if (!ehNumero(v)) return VAZIO;
  return `${Math.round(v)}%`;
}

export function fmtOdd(v: number | null | undefined): string {
  return fmtNum(v, 2);
}

export function fmtPosicao(v: number | null | undefined): string {
  return ehNumero(v) ? `${v}º` : VAZIO;
}

export function fmtSaldo(v: number | null | undefined): string {
  if (!ehNumero(v)) return VAZIO;
  return v > 0 ? `+${v}` : `${v}`;
}

/* ---------- Datas (horário de Brasília) ---------- */

export function hojeBrasilia(agora: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(agora);
}

export function somarDias(data: string, dias: number): string {
  const d = new Date(`${data}T12:00:00Z`);
  if (Number.isNaN(d.getTime())) return data;
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}

const DIAS_SEMANA = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];

/** "2026-12-14" -> "14/12" */
export function diaMes(data: string | null | undefined): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(data ?? "");
  return m ? `${m[3]}/${m[2]}` : (data ?? VAZIO);
}

/** "2026-05-02" -> "02/05/2026" */
export function dataCompleta(data: string | null | undefined): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(data ?? "");
  return m ? `${m[3]}/${m[2]}/${m[1]}` : (data ?? VAZIO);
}

export function rotuloDia(data: string, hoje: string): string {
  if (data === hoje) return "Hoje";
  if (data === somarDias(hoje, 1)) return "Amanhã";
  if (data === somarDias(hoje, -1)) return "Ontem";
  const d = new Date(`${data}T12:00:00Z`);
  if (Number.isNaN(d.getTime())) return data;
  return `${DIAS_SEMANA[d.getUTCDay()] ?? ""} ${diaMes(data)}`.trim();
}

/** ISO com fuso -> "14/12 às 06:17" (Brasília). */
/** Dia com a data sempre visível e sem repetir: "Hoje, 15/12", "sex 18/12". */
export function tituloDia(data: string, hoje: string): string {
  const r = rotuloDia(data, hoje);
  return r === "Hoje" || r === "Amanhã" || r === "Ontem" ? `${r}, ${diaMes(data)}` : r;
}

export function atualizadoEm(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  const partes = new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Sao_Paulo",
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(d);
  const pega = (tipo: string) => partes.find((p) => p.type === tipo)?.value ?? "";
  return `${pega("day")}/${pega("month")} às ${pega("hour")}:${pega("minute")}`;
}

/* ---------- Regras do painel ---------- */

export function ehAlta(dica: Dica): boolean {
  return (dica.confianca ?? "").toLowerCase() === "alta";
}

/**
 * Melhor dica primeiro. Com `pontuacao` (valor da odd + vantagem sobre a liga, calculada nos dados),
 * ordena por ela; sem pontuação, confiança alta antes de média e depois a maior chance.
 */
export function ordenarDicas(dicas: Dica[] | null | undefined): Dica[] {
  const lista = [...(dicas ?? [])];
  if (lista.some((d) => ehNumero(d.pontuacao))) {
    return lista.sort((a, b) => (b.pontuacao ?? -Infinity) - (a.pontuacao ?? -Infinity));
  }
  return lista.sort((a, b) => Number(ehAlta(b)) - Number(ehAlta(a)) || (b.prob ?? 0) - (a.prob ?? 0));
}

/** "+3,2 u" / "−1,0 u" */
export function fmtUnidades(v: number | null | undefined): string {
  if (!ehNumero(v)) return VAZIO;
  const t = Math.abs(v).toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  return `${v > 0 ? "+" : v < 0 ? "−" : ""}${t} u`;
}

/** Retorno sobre o apostado: 0.123 -> "+12%" */
export function fmtRoi(v: number | null | undefined): string {
  if (!ehNumero(v)) return VAZIO;
  const p = Math.round(v * 100);
  return `${p > 0 ? "+" : p < 0 ? "−" : ""}${Math.abs(p)}%`;
}

function semAcento(t: string): string {
  return t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

/** Quanto falta para o jogo: "em 40 min", "em 3 h"; null se já começou ou falta mais de 1 dia. */
export function tempoAte(data: string | null | undefined, hora: string | null | undefined, agora: Date = new Date()): string | null {
  if (!data || !hora) return null;
  const inicio = new Date(`${data}T${hora}:00-03:00`);
  if (Number.isNaN(inicio.getTime())) return null;
  const min = Math.round((inicio.getTime() - agora.getTime()) / 60000);
  if (min <= 0) return "começou";
  if (min < 60) return `em ${min} min`;
  if (min < 24 * 60) return `em ${Math.floor(min / 60)} h`;
  return null;
}

/** Dados velhos: gerados há mais de `horas`. */
export function dadosVelhos(geradoEm: string | null | undefined, agora: Date = new Date(), horas = 36): boolean {
  if (!geradoEm) return false;
  const t = new Date(geradoEm).getTime();
  return !Number.isNaN(t) && agora.getTime() - t > horas * 3600 * 1000;
}

export interface ItemBilhete {
  chave: string;
  jogo_id: string;
  mandante: string;
  visitante: string;
  data: string;
  hora: string;
  mercado: string;
  prob: number | null;
  odd: number | null;
  odd_minima: number | null;
}

/** Múltipla: chance e odd combinadas. A odd só sai quando todas as seleções têm odd. */
export function combinarBilhete(itens: ItemBilhete[]): {
  prob: number | null;
  odd: number | null;
  mesmoJogo: boolean;
} {
  if (itens.length === 0) return { prob: null, odd: null, mesmoJogo: false };
  const prob = itens.every((i) => ehNumero(i.prob)) ? itens.reduce((p, i) => p * (i.prob ?? 1), 1) : null;
  const odd = itens.every((i) => ehNumero(i.odd)) ? itens.reduce((p, i) => p * (i.odd ?? 1), 1) : null;
  const ids = itens.map((i) => i.jogo_id);
  return { prob, odd, mesmoJogo: new Set(ids).size !== ids.length };
}

export interface SelecaoDoDia {
  jogo: Jogo;
  dica: Dica;
}

/**
 * Bilhete do dia: a dica principal de até `tamanho` jogos diferentes do dia escolhido que ainda não começaram,
 * preferindo os tipos de mercado que mais acertaram no teste. Sem dia, usa o primeiro dia com jogos por começar.
 */
export function montarBilheteDoDia(
  jogos: Jogo[] | null | undefined,
  dia: string | null | undefined,
  agora: Date = new Date(),
  tamanho = 3,
): { data: string; itens: SelecaoDoDia[]; prob: number; oddJusta: number } | null {
  const futuros = (jogos ?? []).filter((j) => {
    if (!j.data || !j.hora || !(j.dicas && j.dicas.length)) return false;
    const inicio = new Date(`${j.data}T${j.hora}:00-03:00`).getTime();
    return !Number.isNaN(inicio) && inicio > agora.getTime();
  });
  const alvo = dia ?? futuros.map((j) => j.data ?? "").sort()[0];
  if (!alvo) return null;
  const opcoes = futuros
    .filter((j) => j.data === alvo)
    .map((jogo) => ({ jogo, dica: ordenarDicas(jogo.dicas)[0]! }))
    .sort((a, b) => (b.dica.acerto_teste ?? 0) + (b.dica.valor ?? 0) - ((a.dica.acerto_teste ?? 0) + (a.dica.valor ?? 0)));
  const itens = opcoes.slice(0, tamanho);
  if (itens.length < 2) return null;
  const prob = itens.reduce((p, i) => p * (i.dica.prob ?? 1), 1);
  const oddJusta = itens.reduce((p, i) => p * (i.dica.odd_justa ?? (i.dica.prob ? 1 / i.dica.prob : 1)), 1);
  return { data: alvo, itens, prob, oddJusta };
}

/** Texto pronto para colar no Telegram/WhatsApp. */
export function textoDica(jogo: Jogo, dica: Dica): string {
  const odd = ehNumero(dica.odd) ? `Odd ${fmtOdd(dica.odd)}` : `Odd justa ${fmtOdd(dica.odd_justa ?? dica.odd_minima ?? null)}`;
  return [
    `⚽ ${jogo.mandante ?? ""} x ${jogo.visitante ?? ""}`,
    `🏆 ${jogo.liga_nome ?? ""}, ${diaMes(jogo.data)} às ${jogo.hora ?? ""}`,
    `🎯 ${dica.mercado ?? ""}`,
    `📊 Chance ${fmtProb(dica.prob)}, ${odd}`,
    "PombaTips. +18, aposte com responsabilidade.",
  ].join("\n");
}

export interface FiltrosJogos {
  dia?: string | null;
  liga?: string | null;
  soComDica?: boolean;
  soAlta?: boolean;
  /** só jogos com alguma dica desta família (gols, escanteios, cartões...) */
  familia?: string | null;
  /** parte do nome de um dos times, sem diferenciar acento ou maiúscula */
  busca?: string | null;
}

export function filtrarJogos(jogos: Jogo[] | null | undefined, f: FiltrosJogos): Jogo[] {
  return (jogos ?? []).filter((j) => {
    const dicas = j.dicas ?? [];
    if (f.dia && j.data !== f.dia) return false;
    if (f.liga && j.liga !== f.liga) return false;
    if (f.soComDica && dicas.length === 0) return false;
    if (f.soAlta && !dicas.some(ehAlta)) return false;
    if (f.familia && !dicas.some((d) => (d.familia ?? "").startsWith(f.familia ?? ""))) return false;
    if (f.busca) {
      const q = semAcento(f.busca.trim());
      if (q && !semAcento(`${j.mandante ?? ""} ${j.visitante ?? ""}`).includes(q)) return false;
    }
    return true;
  });
}

export interface GrupoLiga {
  codigo: string;
  nome: string;
  pais: string | null;
  jogos: Jogo[];
}

export interface GrupoDia {
  data: string;
  ligas: GrupoLiga[];
}

/** Agrupa por dia (crescente) e, dentro do dia, por liga; jogos por hora. */
export function agruparJogos(jogos: Jogo[]): GrupoDia[] {
  const ordenados = [...jogos].sort(
    (a, b) =>
      (a.data ?? "").localeCompare(b.data ?? "") || (a.hora ?? "").localeCompare(b.hora ?? ""),
  );
  const dias: GrupoDia[] = [];
  for (const jogo of ordenados) {
    const data = jogo.data ?? "";
    let dia = dias.find((d) => d.data === data);
    if (!dia) {
      dia = { data, ligas: [] };
      dias.push(dia);
    }
    const codigo = jogo.liga ?? jogo.liga_nome ?? "";
    let liga = dia.ligas.find((l) => l.codigo === codigo);
    if (!liga) {
      liga = { codigo, nome: jogo.liga_nome ?? codigo, pais: jogo.pais ?? null, jogos: [] };
      dia.ligas.push(liga);
    }
    liga.jogos.push(jogo);
  }
  return dias;
}

export interface Placar {
  greens: number;
  reds: number;
  aguardando: number;
  /** acerto entre as dicas já conferidas; null sem nenhuma conferida */
  taxa: number | null;
}

/** Conta greens, reds e dicas ainda sem conferência numa lista de jogos encerrados. */
export function placarDicas(jogos: JogoResultado[] | null | undefined): Placar {
  let greens = 0;
  let reds = 0;
  let aguardando = 0;
  for (const j of jogos ?? []) {
    for (const d of j.dicas ?? []) {
      if (d.resultado === "green") greens += 1;
      else if (d.resultado === "red") reds += 1;
      else if (d.resultado == null) aguardando += 1;
    }
  }
  const total = greens + reds;
  return { greens, reds, aguardando, taxa: total ? greens / total : null };
}

/** Resultados por dia, do mais recente ao mais antigo. */
export function resultadosPorDia(jogos: JogoResultado[] | null | undefined): { data: string; jogos: JogoResultado[] }[] {
  const mapa = new Map<string, JogoResultado[]>();
  for (const j of jogos ?? []) {
    const d = j.data ?? "";
    if (!d) continue;
    mapa.set(d, [...(mapa.get(d) ?? []), j]);
  }
  return [...mapa.entries()]
    .sort((a, b) => b[0].localeCompare(a[0]))
    .map(([data, lista]) => ({
      data,
      jogos: [...lista].sort((a, b) => (a.hora ?? "").localeCompare(b.hora ?? "")),
    }));
}
