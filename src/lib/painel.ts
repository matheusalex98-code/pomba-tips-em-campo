import { queryOptions } from "@tanstack/react-query";

export const PAINEL_URL =
  "https://raw.githubusercontent.com/matheusalex98-code/painel-pombatips/main/data/painel.json";

type Num = number | null;
type Txt = string | null;

export interface Medias {
  gols?: Num;
  escanteios?: Num;
  cartoes?: Num;
  over25_pct?: Num;
  btts_pct?: Num;
  mandante_vence_pct?: Num;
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
}

export interface MercadoDesempenho {
  mercado_id?: Txt;
  mercado?: Txt;
  dicas?: Num;
  acertos?: Num;
  taxa?: Num;
  chance_media_prevista?: Num;
  ativo?: boolean | null;
}

export interface Desempenho {
  dicas?: Num;
  acertos?: Num;
  taxa?: Num;
  descricao?: Txt;
  mercados_desligados?: string[] | null;
  por_mercado?: MercadoDesempenho[] | null;
}

export interface Painel {
  gerado_em?: Txt;
  temporada?: Txt;
  fonte?: Txt;
  aviso?: Txt;
  ligas?: Liga[] | null;
  jogos?: Jogo[] | null;
  desempenho?: Desempenho | null;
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
  const d = new Date(`${data}T12:00:00Z`);
  if (Number.isNaN(d.getTime())) return data;
  return `${DIAS_SEMANA[d.getUTCDay()] ?? ""} ${diaMes(data)}`.trim();
}

/** ISO com fuso -> "14/12 às 06:17" (Brasília). */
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

/** Melhor dica primeiro: confiança alta antes de média, depois a maior chance. */
export function ordenarDicas(dicas: Dica[] | null | undefined): Dica[] {
  return [...(dicas ?? [])].sort(
    (a, b) => Number(ehAlta(b)) - Number(ehAlta(a)) || (b.prob ?? 0) - (a.prob ?? 0),
  );
}

export interface FiltrosJogos {
  dia?: string | null;
  liga?: string | null;
  soComDica?: boolean;
  soAlta?: boolean;
}

export function filtrarJogos(jogos: Jogo[] | null | undefined, f: FiltrosJogos): Jogo[] {
  return (jogos ?? []).filter((j) => {
    const dicas = j.dicas ?? [];
    if (f.dia && j.data !== f.dia) return false;
    if (f.liga && j.liga !== f.liga) return false;
    if (f.soComDica && dicas.length === 0) return false;
    if (f.soAlta && !dicas.some(ehAlta)) return false;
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
