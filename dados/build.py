"""Painel PombaTips: gera data/painel.json com os jogos das grandes ligas,
tendências de cada partida e dicas estatísticas.

Fonte: football-data.co.uk (CSV grátis, atualizado ~2x por semana; uso para previsão de jogos).
Sem dependências externas: só a biblioteca padrão do Python.

Uso:
    python build.py                 # baixa os dados e gera data/painel.json
    python build.py --local DIR     # usa CSVs já baixados em DIR (para testes)
"""
from __future__ import annotations

import argparse
import csv
import difflib
import os
import unicodedata
import io
import json
import math
import re
import sys
import time
import urllib.request
from collections import defaultdict
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from zoneinfo import ZoneInfo

BASE_URL = "https://www.football-data.co.uk"
LEAGUES = {
    "E0": "Premier League",
    "SP1": "La Liga",
    "I1": "Serie A",
    "D1": "Bundesliga",
    "F1": "Ligue 1",
    "P1": "Primeira Liga",
    "N1": "Eredivisie",
    "E1": "Championship",
}
COUNTRY = {"E0": "Inglaterra", "E1": "Inglaterra", "SP1": "Espanha", "I1": "Itália", "D1": "Alemanha",
           "F1": "França", "P1": "Portugal", "N1": "Holanda"}
UK = ZoneInfo("Europe/London")
BRT = ZoneInfo("America/Sao_Paulo")

SHRINK = 4.0          # jogos "fictícios" na média da liga, para não exagerar com poucos jogos
MIN_GAMES = 4         # mínimo de jogos de cada time para dar dicas
MIN_REF_GAMES = 4     # mínimo de jogos do árbitro para usar o perfil dele

FDORG_URL = "https://api.football-data.org/v4"
FDORG_LEAGUE = {"PL": "E0", "ELC": "E1", "PD": "SP1", "SA": "I1", "BL1": "D1", "FL1": "F1", "PPL": "P1", "DED": "N1"}
FDORG_EXTRA = {"CL": "Champions League", "EC": "Eurocopa", "WC": "Copa do Mundo"}

MIN_ODD = 1.50        # dica com odd conhecida abaixo disso não é publicada

AVISO = ("Proibido para menores de 18 anos. Dicas estatísticas calculadas a partir do histórico da temporada, "
         "sem garantia de resultado. Aposte com responsabilidade e só o que pode perder.")


# ---------------------------------------------------------------- download / leitura

def season_code(d: date) -> str:
    start = d.year if d.month >= 7 else d.year - 1
    return f"{start % 100:02d}{(start + 1) % 100:02d}"


def fetch(url: str, retries: int = 3) -> str | None:
    for attempt in range(retries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "painel-pombatips/1.0"})
            with urllib.request.urlopen(req, timeout=60) as r:
                raw = r.read()
            return raw.decode("utf-8-sig", errors="replace")
        except Exception as exc:  # noqa: BLE001
            print(f"aviso: falha ao baixar {url}: {exc}", file=sys.stderr)
            time.sleep(2 * (attempt + 1))
    return None


def read_csv_text(text: str | None) -> list[dict]:
    if not text:
        return []
    rows = []
    for row in csv.DictReader(io.StringIO(text)):
        row = {(k or "").strip(): (v or "").strip() for k, v in row.items()}
        if row.get("HomeTeam") and row.get("AwayTeam"):
            rows.append(row)
    return rows


def load_sources(local: Path | None, today: date):
    seasons = [season_code(today)]
    prev = today.replace(year=today.year - 1)
    seasons += [season_code(prev), season_code(prev.replace(year=prev.year - 1))]

    def get(path: str) -> str | None:
        if local:
            p = local / path.replace("/", "_")
            return p.read_text("utf-8-sig") if p.exists() else None
        return fetch(f"{BASE_URL}/{path}")

    results = {}
    for code in LEAGUES:
        results[code] = {s: read_csv_text(get(f"mmz4281/{s}/{code}.csv")) for s in seasons}
    fixtures = read_csv_text(get("fixtures.csv"))
    return seasons, results, fixtures


def fetch_fdorg(today: date) -> list[dict]:
    """Jogos dos próximos 7 dias na football-data.org (árbitros e Champions). Sem chave, devolve vazio."""
    key = os.environ.get("FOOTBALL_DATA_ORG_KEY", "").strip()
    if not key:
        return []
    url = f"{FDORG_URL}/matches?dateFrom={(today - timedelta(days=3)).isoformat()}&dateTo={(today + timedelta(days=7)).isoformat()}"
    try:
        req = urllib.request.Request(url, headers={"X-Auth-Token": key, "User-Agent": "painel-pombatips/1.0"})
        with urllib.request.urlopen(req, timeout=60) as r:
            data = json.loads(r.read().decode("utf-8"))
        return data.get("matches", []) or []
    except Exception as exc:  # noqa: BLE001
        print(f"aviso: football-data.org indisponível: {exc}", file=sys.stderr)
        return []


_STOP = {"fc", "cf", "afc", "sc", "ac", "as", "ss", "ssc", "us", "rc", "rcd", "cd", "ud", "sd", "club", "de", "fk",
         "sv", "vfb", "vfl", "tsg", "bv", "bsc", "1", "1899", "1846", "04", "05", "09", "sporting", "the", "calcio"}
_ALIAS = {"man": "manchester", "utd": "united", "nottm": "nottingham", "sp": "sporting", "wolves": "wolverhampton",
          "spurs": "tottenham", "inter": "internazionale", "ath": "athletic", "espanol": "espanyol", "psv": "psv",
          "paris": "paris", "sociedad": "sociedad", "leverkusen": "leverkusen", "m'gladbach": "monchengladbach",
          "gladbach": "monchengladbach", "betis": "betis", "celta": "celta"}


def norm_team(name: str) -> str:
    t = unicodedata.normalize("NFD", name or "").encode("ascii", "ignore").decode().lower().replace("'", "")
    t = re.sub(r"[^a-z0-9 ]", " ", t)
    words = [_ALIAS.get(w, w) for w in t.split()]
    return " ".join(w for w in words if w not in _STOP) or t.strip()


def team_similarity(a: str, b: str) -> float:
    na, nb = norm_team(a), norm_team(b)
    if not na or not nb:
        return 0.0
    if na == nb or na in nb or nb in na:
        return 1.0
    sa, sb = set(na.split()), set(nb.split())
    overlap = len(sa & sb) / max(1, min(len(sa), len(sb)))
    return max(overlap, difflib.SequenceMatcher(None, na, nb).ratio())


def fdorg_team(m: dict, side: str) -> str:
    t = m.get(side) or {}
    return t.get("shortName") or t.get("name") or ""


def fdorg_referee(m: dict) -> str | None:
    for r in m.get("referees") or []:
        if (r.get("type") or "REFEREE") == "REFEREE" and r.get("name"):
            return r["name"]
    return None


def ref_short(full: str | None) -> str | None:
    """'Michael Oliver' -> 'M Oliver' (formato do football-data.co.uk)."""
    if not full:
        return None
    parts = full.replace(".", " ").split()
    return full if len(parts) < 2 else f"{parts[0][0]} {' '.join(parts[1:])}"


def find_fdorg(fd_matches: list[dict], code: str, d: date, home: str, away: str) -> dict | None:
    best, best_score = None, 0.0
    for m in fd_matches:
        if FDORG_LEAGUE.get((m.get("competition") or {}).get("code")) != code:
            continue
        md = datetime.fromisoformat(m["utcDate"].replace("Z", "+00:00")).date()
        if abs((md - d).days) > 1:
            continue
        sc = min(team_similarity(home, fdorg_team(m, "homeTeam")), team_similarity(away, fdorg_team(m, "awayTeam")))
        if sc > best_score:
            best, best_score = m, sc
    return best if best_score >= 0.6 else None


# ---------------------------------------------------------------- utilidades

def num(v):
    try:
        return float(v) if v not in ("", None) else None
    except ValueError:
        return None


def parse_date(s: str) -> date | None:
    for fmt in ("%d/%m/%Y", "%d/%m/%y"):
        try:
            return datetime.strptime(s, fmt).date()
        except (ValueError, TypeError):
            pass
    return None




def odd(row: dict, *keys):
    for k in keys:
        v = num(row.get(k))
        if v and v > 1.0:
            return v
    return None


def row_odds(row: dict, closing_first: bool) -> dict:
    """Odds por mercado. Nos resultados usa a odd de fechamento; nos jogos futuros, a mais recente."""
    def pick(pre, close):
        keys = (close + pre) if closing_first else (pre + close)
        return odd(row, *keys)
    h = pick(("AvgH", "B365H", "PSH"), ("AvgCH", "B365CH", "PSCH"))
    d = pick(("AvgD", "B365D", "PSD"), ("AvgCD", "B365CD", "PSCD"))
    a = pick(("AvgA", "B365A", "PSA"), ("AvgCA", "B365CA", "PSCA"))
    ov = pick(("Avg>2.5", "B365>2.5", "P>2.5"), ("AvgC>2.5", "B365C>2.5", "PC>2.5"))
    un = pick(("Avg<2.5", "B365<2.5", "P<2.5"), ("AvgC<2.5", "B365C<2.5", "PC<2.5"))
    o = {}
    if h: o["casa"] = h
    if d: o["empate"] = d
    if a: o["fora"] = a
    if h and d: o["1x"] = round(1 / (1 / h + 1 / d), 2)
    if a and d: o["x2"] = round(1 / (1 / a + 1 / d), 2)
    if ov: o["over25"] = ov
    if un: o["under25"] = un
    return o


def match_record(row: dict) -> dict | None:
    d = parse_date(row.get("Date", ""))
    hg, ag = num(row.get("FTHG")), num(row.get("FTAG"))
    if d is None or hg is None or ag is None:
        return None
    hy, ay, hr, ar = (num(row.get(k)) for k in ("HY", "AY", "HR", "AR"))
    cards_ok = hy is not None and ay is not None
    hxg, axg = num(row.get("HxG")), num(row.get("AxG"))
    return {
        "date": d,
        "home": row["HomeTeam"], "away": row["AwayTeam"],
        "hg": hg, "ag": ag,
        # medida de gols do modelo: metade gols, metade xG quando houver xG
        "hg_m": (hg + hxg) / 2 if hxg is not None else hg,
        "ag_m": (ag + axg) / 2 if axg is not None else ag,
        "xg": hxg is not None and axg is not None,
        "hthg": num(row.get("HTHG")), "htag": num(row.get("HTAG")),
        "hc": num(row.get("HC")), "ac": num(row.get("AC")),
        "hcards": (hy or 0) + (hr or 0) if cards_ok else None,
        "acards": (ay or 0) + (ar or 0) if cards_ok else None,
        "hst": num(row.get("HST")), "ast": num(row.get("AST")),
        "ref": row.get("Referee") or None,
        "odds": row_odds(row, closing_first=True),
    }


def mean(xs):
    xs = [x for x in xs if x is not None]
    return sum(xs) / len(xs) if xs else None


def shrunk(values, prior, k=SHRINK):
    vals = [v for v in values if v is not None]
    if prior is None:
        return mean(vals)
    return (sum(vals) + k * prior) / (len(vals) + k)


def pois_pmf(lam, k):
    return math.exp(-lam) * lam ** k / math.factorial(k)


def pois_over(lam, line):
    """P(X > line) para linha .5"""
    kmax = int(math.floor(line))
    return max(0.0, 1.0 - sum(pois_pmf(lam, k) for k in range(kmax + 1)))


def br(text: str) -> str:
    """1.5 -> 1,5 nos textos exibidos."""
    return re.sub(r"(\d)\.(\d)", r"\1,\2", text)


def r1(x, nd=1):
    return None if x is None else round(x, nd)


def pct(x):
    return None if x is None else round(100 * x)


def f1(x):
    return "–" if x is None else br(f"{x:.1f}")


# ---------------------------------------------------------------- modelo

class LeagueModel:
    """Médias da liga e dos times a partir de uma lista de jogos já disputados."""

    def __init__(self, matches: list[dict], ref_history: list[dict]):
        self.matches = matches
        self.n = len(matches)
        self.lg_hg = mean(m["hg"] for m in matches)
        self.lg_ag = mean(m["ag"] for m in matches)
        self.lg_hgm = mean(m["hg_m"] for m in matches)
        self.lg_agm = mean(m["ag_m"] for m in matches)
        self.lg_hc = mean(m["hc"] for m in matches)
        self.lg_ac = mean(m["ac"] for m in matches)
        self.lg_hcard = mean(m["hcards"] for m in matches)
        self.lg_acard = mean(m["acards"] for m in matches)
        self.lg_hst = mean(m["hst"] for m in matches)
        self.lg_ast = mean(m["ast"] for m in matches)
        ht = [m["hthg"] + m["htag"] for m in matches if m["hthg"] is not None and m["htag"] is not None]
        ft = [m["hg"] + m["ag"] for m in matches if m["hthg"] is not None and m["htag"] is not None]
        self.ht_ratio = (sum(ht) / sum(ft)) if ft and sum(ft) else None
        self.home = defaultdict(list)
        self.away = defaultdict(list)
        self.all = defaultdict(list)
        for m in matches:
            self.home[m["home"]].append(m)
            self.away[m["away"]].append(m)
            self.all[m["home"]].append(m)
            self.all[m["away"]].append(m)
        self.ref_games = defaultdict(list)
        for m in ref_history:
            if m["ref"] and m["hcards"] is not None:
                self.ref_games[m["ref"]].append(m["hcards"] + m["acards"])
        self.lg_cards_hist = mean([m["hcards"] + m["acards"] for m in ref_history if m["hcards"] is not None])

    def ok(self):
        return self.n >= 20 and self.lg_hgm and self.lg_agm

    def games(self, team):
        return len(self.all.get(team, []))

    def _factor(self, rows, key, prior):
        if prior in (None, 0):
            return 1.0
        return shrunk([r[key] for r in rows], prior) / prior

    def expected(self, home, away):
        H, A = self.home.get(home, []), self.away.get(away, [])
        out = {}
        lh = self.lg_hgm * self._factor(H, "hg_m", self.lg_hgm) * self._factor(A, "hg_m", self.lg_hgm)
        la = self.lg_agm * self._factor(A, "ag_m", self.lg_agm) * self._factor(H, "ag_m", self.lg_agm)
        out["lh"], out["la"] = min(max(lh, 0.15), 4.5), min(max(la, 0.15), 4.5)
        if self.lg_hc and self.lg_ac:
            ch = self.lg_hc * self._factor(H, "hc", self.lg_hc) * self._factor(A, "hc", self.lg_hc)
            ca = self.lg_ac * self._factor(A, "ac", self.lg_ac) * self._factor(H, "ac", self.lg_ac)
            out["corners_h"], out["corners_a"], out["corners"] = ch, ca, ch + ca
        if self.lg_hcard and self.lg_acard:
            kh = self.lg_hcard * self._factor(H, "hcards", self.lg_hcard) * self._factor(A, "hcards", self.lg_hcard)
            ka = self.lg_acard * self._factor(A, "acards", self.lg_acard) * self._factor(H, "acards", self.lg_acard)
            out["cards_h"], out["cards_a"] = kh, ka
        if self.lg_hst and self.lg_ast:
            sh = self.lg_hst * self._factor(H, "hst", self.lg_hst) * self._factor(A, "hst", self.lg_hst)
            sa = self.lg_ast * self._factor(A, "ast", self.lg_ast) * self._factor(H, "ast", self.lg_ast)
            out["shots_h"], out["shots_a"] = sh, sa
        return out

    def referee(self, name):
        if not name or not self.lg_cards_hist:
            return None
        games = self.ref_games.get(name, [])
        if not games:
            curto = ref_short(name)
            alvo = norm_team(curto or "")
            for k, v in self.ref_games.items():
                if k == curto or norm_team(k) == alvo:
                    games = v
                    break
        if len(games) < MIN_REF_GAMES:
            return {"nome": name, "jogos": len(games), "cartoes_media": r1(mean(games)),
                    "liga_media": r1(self.lg_cards_hist), "fator": 1.0, "usado": False}
        avg = shrunk(games, self.lg_cards_hist)
        return {"nome": name, "jogos": len(games), "cartoes_media": r1(mean(games)),
                "liga_media": r1(self.lg_cards_hist), "fator": avg / self.lg_cards_hist, "usado": True}


def score_matrix(lh, la, kmax=10):
    p = {"casa": 0.0, "empate": 0.0, "fora": 0.0, "over15": 0.0, "over25": 0.0, "over35": 0.0, "btts": 0.0}
    for i in range(kmax + 1):
        pi = pois_pmf(lh, i)
        for j in range(kmax + 1):
            pij = pi * pois_pmf(la, j)
            if i > j:
                p["casa"] += pij
            elif i == j:
                p["empate"] += pij
            else:
                p["fora"] += pij
            t = i + j
            if t > 1.5: p["over15"] += pij
            if t > 2.5: p["over25"] += pij
            if t > 3.5: p["over35"] += pij
            if i > 0 and j > 0: p["btts"] += pij
    return p


def predict(model: LeagueModel, home, away, ref_name):
    e = model.expected(home, away)
    p = score_matrix(e["lh"], e["la"])
    pred = {"gols_mandante": r1(e["lh"], 2), "gols_visitante": r1(e["la"], 2),
            "prob": {k: round(v, 3) for k, v in p.items()}}
    probs = dict(p)
    if model.ht_ratio:
        lht = (e["lh"] + e["la"]) * model.ht_ratio
        pred["gols_1t_esperados"] = r1(lht, 2)
        pred["prob_1t"] = {"over05": round(pois_over(lht, 0.5), 3), "over15": round(pois_over(lht, 1.5), 3)}
        probs["ht_over05"], probs["ht_over15"] = pois_over(lht, 0.5), pois_over(lht, 1.5)
    if "corners" in e:
        c = e["corners"]
        pred["escanteios_esperados"] = r1(c)
        pred["escanteios_mandante"] = r1(e["corners_h"])
        pred["escanteios_visitante"] = r1(e["corners_a"])
        pc = {f"over{int(l*10)}": pois_over(c, l) for l in (8.5, 9.5, 10.5)}
        pred["prob_escanteios"] = {k: round(v, 3) for k, v in pc.items()}
        probs.update({"esc_" + k: v for k, v in pc.items()})
        probs["esc_casa_over45"] = pois_over(e["corners_h"], 4.5)
        probs["esc_fora_over35"] = pois_over(e["corners_a"], 3.5)
        pred["prob_escanteios_times"] = {"mandante_over45": round(probs["esc_casa_over45"], 3),
                                         "visitante_over35": round(probs["esc_fora_over35"], 3)}
    ref = model.referee(ref_name)
    if "cards_h" in e:
        fator = ref["fator"] if ref and ref["usado"] else 1.0
        kh, ka = e["cards_h"] * fator, e["cards_a"] * fator
        k = kh + ka
        pred["cartoes_esperados"] = r1(k)
        pred["cartoes_mandante"], pred["cartoes_visitante"] = r1(kh), r1(ka)
        pk = {f"over{int(l*10)}": pois_over(k, l) for l in (3.5, 4.5, 5.5)}
        pred["prob_cartoes"] = {kk: round(v, 3) for kk, v in pk.items()}
        probs.update({"card_" + kk: v for kk, v in pk.items()})
        probs["card_casa_over15"] = pois_over(kh, 1.5)
        probs["card_fora_over15"] = pois_over(ka, 1.5)
        pred["prob_cartoes_times"] = {"mandante_over15": round(probs["card_casa_over15"], 3),
                                      "visitante_over15": round(probs["card_fora_over15"], 3)}
    if "shots_h" in e:
        sh, sa = e["shots_h"], e["shots_a"]
        pred["chutes_esperados"], pred["chutes_mandante"], pred["chutes_visitante"] = r1(sh + sa), r1(sh), r1(sa)
        pred["prob_chutes"] = {f"over{int(l*10)}": round(pois_over(sh + sa, l), 3) for l in (6.5, 7.5, 8.5, 9.5)}
        pred["prob_chutes_times"] = {"mandante_over35": round(pois_over(sh, 3.5), 3),
                                     "visitante_over35": round(pois_over(sa, 3.5), 3)}
    return pred, probs, ref, e


def predict_all(model, home, away, ref_name):
    pred, probs, ref, e = predict(model, home, away, ref_name)
    return pred, candidates(probs, e, model, ref), ref


def _tot(a, b):
    return None if a is None or b is None else a + b


def _ht(m):
    return _tot(m["hthg"], m["htag"])


# ---------------------------------------------------------------- mercados por linha (alvo: odd justa ~1,60)

TARGET_ODD = 1.60
TARGET_P = 1 / TARGET_ODD          # 62,5%
WINDOW = (0.55, 0.70)              # chance aceita: odd justa entre ~1,43 e ~1,82
# Filtro de concordância (estudo de 16/12/2026, treino nas 2 temporadas passadas, teste na atual):
# a linha só vira dica se também bateu em >= 65% dos últimos jogos do mandante em casa + visitante fora
# e em >= 65% dos últimos 150 jogos da liga. Acerto no teste: 62,8% -> 69,0%.
CONCORDANCIA = 0.65
N_TIME = 8          # últimos jogos de cada time no mesmo mando
MIN_HIST_TIME = 8   # mínimo de jogos somando os dois times
N_LIGA = 150        # últimos jogos da liga
MIN_HIST_LIGA = 50

# estatística -> (família, rótulo-base, valor real no jogo, linhas)
STATS = {
    "gols_total": ("gols", "gols", lambda m: m["hg"] + m["ag"], (0.5, 1.5, 2.5, 3.5, 4.5)),
    "gols_1t": ("1º tempo", "gols no 1º tempo", _ht, (0.5, 1.5, 2.5)),
    "esc_total": ("escanteios", "escanteios", lambda m: _tot(m["hc"], m["ac"]), tuple(x + 0.5 for x in range(5, 14))),
    "esc_casa": ("escanteios do time", "escanteios", lambda m: m["hc"], tuple(x + 0.5 for x in range(1, 9))),
    "esc_fora": ("escanteios do time", "escanteios", lambda m: m["ac"], tuple(x + 0.5 for x in range(1, 8))),
    "card_total": ("cartões", "cartões", lambda m: _tot(m["hcards"], m["acards"]), tuple(x + 0.5 for x in range(1, 8))),
    "card_casa": ("cartões do time", "cartões", lambda m: m["hcards"], (0.5, 1.5, 2.5, 3.5)),
    "card_fora": ("cartões do time", "cartões", lambda m: m["acards"], (0.5, 1.5, 2.5, 3.5)),
    "chutes_total": ("chutes no gol", "chutes no gol", lambda m: _tot(m["hst"], m["ast"]),
                     tuple(x + 0.5 for x in range(3, 15))),
    "chutes_casa": ("chutes no gol do time", "chutes no gol", lambda m: m["hst"], tuple(x + 0.5 for x in range(1, 10))),
    "chutes_fora": ("chutes no gol do time", "chutes no gol", lambda m: m["ast"], tuple(x + 0.5 for x in range(1, 9))),
}
SPECIAL = {
    "btts|sim": ("ambas marcam", "Ambas marcam: Sim", lambda m: m["hg"] > 0 and m["ag"] > 0),
    "btts|nao": ("ambas marcam", "Ambas marcam: Não", lambda m: not (m["hg"] > 0 and m["ag"] > 0)),
    "res|casa": ("resultado", "Vitória do mandante", lambda m: m["hg"] > m["ag"]),
    "res|fora": ("resultado", "Vitória do visitante", lambda m: m["ag"] > m["hg"]),
    "res|1x": ("resultado", "Dupla chance: mandante ou empate", lambda m: m["hg"] >= m["ag"]),
    "res|x2": ("resultado", "Dupla chance: visitante ou empate", lambda m: m["ag"] >= m["hg"]),
}
ODD_KEY = {"res|casa": "casa", "res|fora": "fora", "res|1x": "1x", "res|x2": "x2",
           "gols_total|over|2.5": "over25", "gols_total|under|2.5": "under25"}
LEGACY = {"over15": "gols_total|over|1.5", "over25": "gols_total|over|2.5", "under25": "gols_total|under|2.5",
          "under35": "gols_total|under|3.5", "btts": "btts|sim", "nobtts": "btts|nao", "ht_over05": "gols_1t|over|0.5",
          "ht_over15": "gols_1t|over|1.5", "ht_under15": "gols_1t|under|1.5", "casa": "res|casa", "fora": "res|fora",
          "1x": "res|1x", "x2": "res|x2", "esc_over85": "esc_total|over|8.5", "esc_over95": "esc_total|over|9.5",
          "esc_under95": "esc_total|under|9.5", "esc_under105": "esc_total|under|10.5",
          "esc_casa_over45": "esc_casa|over|4.5", "esc_fora_over35": "esc_fora|over|3.5",
          "card_over35": "card_total|over|3.5", "card_over45": "card_total|over|4.5",
          "card_under45": "card_total|under|4.5", "card_casa_over15": "card_casa|over|1.5",
          "card_fora_over15": "card_fora|over|1.5"}
FAMILY_LABEL = {"gols": "Gols (total)", "1º tempo": "Gols no 1º tempo", "escanteios": "Escanteios (total)",
                "escanteios do time": "Escanteios de um time", "cartões": "Cartões (total)",
                "cartões do time": "Cartões de um time", "ambas marcam": "Ambas marcam", "resultado": "Resultado",
                "chutes no gol": "Chutes no gol (total)", "chutes no gol do time": "Chutes no gol de um time"}
SEMPRE_ATIVAS = set(FAMILY_LABEL)  # pedido do Matheus: todo tipo de mercado entra; o teste só ordena e informa
MIN_BT_TIPS = 60     # família com pelo menos isso de dicas no teste...
MIN_BT_RATE = 0.55   # ...e acerto abaixo disso deixa de ser sugerida


def linha_txt(x: float) -> str:
    return f"{x:.1f}".replace(".", ",")


def market_label(mid: str) -> str:
    if mid in SPECIAL:
        return SPECIAL[mid][1]
    stat, kind, line = mid.split("|")
    base = STATS[stat][1]
    txt = f"{'Mais' if kind == 'over' else 'Menos'} de {linha_txt(float(line))} {base}"
    if stat.endswith("_casa"):
        return f"Mandante: {txt[0].lower() + txt[1:]}"
    if stat.endswith("_fora"):
        return f"Visitante: {txt[0].lower() + txt[1:]}"
    return txt


def market_family(mid: str) -> str:
    return SPECIAL[mid][0] if mid in SPECIAL else STATS[mid.split("|")[0]][0]


def outcome(mid: str, m: dict):
    mid = LEGACY.get(mid, mid)
    if mid in SPECIAL:
        return SPECIAL[mid][2](m)
    try:
        stat, kind, line = mid.split("|")
        v = STATS[stat][2](m)
    except (ValueError, KeyError):
        return None
    if v is None:
        return None
    return v > float(line) if kind == "over" else v < float(line)


def candidates(probs_base: dict, e: dict, model, ref) -> dict:
    """Todas as linhas com sua chance pelo modelo: id -> chance."""
    out = {}
    lam = {"gols_total": e["lh"] + e["la"]}
    if model.ht_ratio:
        lam["gols_1t"] = (e["lh"] + e["la"]) * model.ht_ratio
    if "corners" in e:
        lam.update({"esc_total": e["corners"], "esc_casa": e["corners_h"], "esc_fora": e["corners_a"]})
    if "cards_h" in e:
        fator = ref["fator"] if ref and ref.get("usado") else 1.0
        kh, ka = e["cards_h"] * fator, e["cards_a"] * fator
        lam.update({"card_total": kh + ka, "card_casa": kh, "card_fora": ka})
    if "shots_h" in e:
        lam.update({"chutes_total": e["shots_h"] + e["shots_a"], "chutes_casa": e["shots_h"], "chutes_fora": e["shots_a"]})
    for stat, mu in lam.items():
        for line in STATS[stat][3]:
            po = pois_over(mu, line)
            out[f"{stat}|over|{line}"] = po
            out[f"{stat}|under|{line}"] = 1 - po
    out["btts|sim"], out["btts|nao"] = probs_base["btts"], 1 - probs_base["btts"]
    out["res|casa"], out["res|fora"] = probs_base["casa"], probs_base["fora"]
    out["res|1x"] = probs_base["casa"] + probs_base["empate"]
    out["res|x2"] = probs_base["fora"] + probs_base["empate"]
    return out


def league_freq(mid: str, matches: list[dict]) -> float | None:
    vals = [outcome(mid, m) for m in matches]
    vals = [v for v in vals if v is not None]
    return sum(vals) / len(vals) if len(vals) >= 15 else None


def recentes(past: list[dict], home: str, away: str):
    """Jogos que o filtro de concordância olha: mandante em casa, visitante fora e a liga."""
    return ([x for x in past if x["home"] == home][-N_TIME:], [x for x in past if x["away"] == away][-N_TIME:],
            past[-N_LIGA:])


def concordancia(mid: str, rec) -> dict | None:
    casa, fora, liga = rec
    ht = [r for r in (outcome(mid, x) for x in casa + fora) if r is not None]
    lg = [r for r in (outcome(mid, x) for x in liga) if r is not None]
    if len(ht) < MIN_HIST_TIME or len(lg) < MIN_HIST_LIGA:
        return None
    return {"times": sum(ht) / len(ht), "times_n": len(ht), "times_ok": sum(ht), "liga": sum(lg) / len(lg)}


def pick_tips(cands: dict, odds=None, limit=None, disabled=(), calib=None, reliability=None, matches=None, rec=None):
    """Para cada família, a linha cuja chance fica mais perto de 62,5% (odd justa ~1,60).

    Com odd real na fonte: a odd precisa ser >= 1,50 e pagar acima da chance (valor).
    As famílias que acertaram mais no teste da temporada passada vêm primeiro.
    """
    best = {}
    for mid, p in cands.items():
        fam = market_family(mid)
        if fam in disabled:
            continue
        if calib and fam in calib:
            p = min(0.97, p * calib[fam])
        if not (WINDOW[0] <= p <= WINDOW[1]):
            continue
        conc = concordancia(mid, rec) if rec is not None else None
        if rec is not None and (conc is None or conc["times"] < CONCORDANCIA or conc["liga"] < CONCORDANCIA):
            continue
        okey = ODD_KEY.get(mid)
        o = (odds or {}).get(okey) if okey else None
        value = None
        if o is not None:
            if o < MIN_ODD:
                continue
            value = p * o - 1
        score = -abs(p - TARGET_P) + (0.5 * value if value else 0)
        if fam not in best or score > best[fam]["_s"]:
            best[fam] = {"_s": score, "mercado_id": mid, "mercado": market_label(mid), "familia": fam,
                         "prob": round(p, 3), "odd": o, "valor": r1(value, 3) if value is not None else None,
                         "odd_justa": round(1 / p, 2), "odd_minima": round(1 / p, 2), "sem_odd": o is None,
                         "_conc": conc}
    rel = reliability or {}
    escolhidas = sorted(best.values(), key=lambda c: (rel.get(c["familia"], 0.0) + 0.5 * (c["valor"] or 0), c["_s"]),
                        reverse=True)[:limit]
    out = []
    for c in escolhidas:
        c.pop("_s")
        taxa = rel.get(c["familia"])
        conc = c.pop("_conc")
        if conc:
            c["concordancia"] = {"times_ok": conc["times_ok"], "times_n": conc["times_n"],
                                 "times": round(conc["times"], 3), "liga": round(conc["liga"], 3)}
            alta = conc["times"] >= 0.75 and conc["liga"] >= 0.70
        else:
            alta = taxa is not None and taxa >= 0.64
        c["confianca"] = "alta" if alta and (c["valor"] is None or c["valor"] >= 0) else "média"
        c["pontuacao"] = round((taxa or 0.5) + (c["valor"] or 0), 3)
        c["acerto_teste"] = round(taxa, 3) if taxa is not None else None
        if matches is not None:
            fr = league_freq(c["mercado_id"], matches)
            c["frequencia_liga"] = round(fr, 3) if fr is not None else None
        out.append(c)
    return out


# ---------------------------------------------------------------- informações de time

def standings(matches):
    t = defaultdict(lambda: {"j": 0, "pts": 0, "gp": 0, "gc": 0})
    for m in matches:
        h, a = t[m["home"]], t[m["away"]]
        h["j"] += 1; a["j"] += 1
        h["gp"] += m["hg"]; h["gc"] += m["ag"]; a["gp"] += m["ag"]; a["gc"] += m["hg"]
        if m["hg"] > m["ag"]: h["pts"] += 3
        elif m["hg"] < m["ag"]: a["pts"] += 3
        else: h["pts"] += 1; a["pts"] += 1
    order = sorted(t.items(), key=lambda kv: (-kv[1]["pts"], -(kv[1]["gp"] - kv[1]["gc"]), -kv[1]["gp"], kv[0]))
    return {name: dict(v, pos=i + 1) for i, (name, v) in enumerate(order)}


def result_letter(m, team):
    gf, ga = (m["hg"], m["ag"]) if m["home"] == team else (m["ag"], m["hg"])
    return "V" if gf > ga else ("E" if gf == ga else "D")


def team_info(model: LeagueModel, table, team, side):
    rows = model.home.get(team, []) if side == "casa" else model.away.get(team, [])
    allm = sorted(model.all.get(team, []), key=lambda m: m["date"])
    is_home = side == "casa"
    gf = [m["hg"] if is_home else m["ag"] for m in rows]
    ga = [m["ag"] if is_home else m["hg"] for m in rows]
    cf = [m["hc"] if is_home else m["ac"] for m in rows]
    cc = [m["ac"] if is_home else m["hc"] for m in rows]
    kd = [m["hcards"] if is_home else m["acards"] for m in rows]
    st = [m["hst"] if is_home else m["ast"] for m in rows]
    ht = [_ht(m) for m in rows]
    tot = [m["hg"] + m["ag"] for m in rows]
    last5 = allm[-5:]
    side5 = sorted(rows, key=lambda m: m["date"])[-5:]
    tb = table.get(team, {})
    pts5 = sum({"V": 3, "E": 1, "D": 0}[result_letter(m, team)] for m in last5)
    ppg = tb["pts"] / tb["j"] if tb.get("j") else None
    return {
        "nome": team,
        "posicao": tb.get("pos"), "pontos": tb.get("pts"), "jogos": tb.get("j"),
        "forma": "".join(result_letter(m, team) for m in last5),
        "forma_lado": "".join(result_letter(m, team) for m in side5),
        "pontos_ultimos5": pts5,
        "momento": None if ppg is None or not last5 else round(pts5 / len(last5) - ppg, 2),
        "jogos_lado": len(rows),
        "gols_pro": r1(mean(gf), 2), "gols_contra": r1(mean(ga), 2),
        "escanteios_pro": r1(mean(cf)), "escanteios_contra": r1(mean(cc)),
        "cartoes": r1(mean(kd)), "chutes_no_gol": r1(mean(st)),
        "gols_1t": r1(mean(ht), 2),
        "over25_pct": pct(mean([1 if t > 2.5 else 0 for t in tot])) if tot else None,
        "btts_pct": pct(mean([1 if (a > 0 and b > 0) else 0 for a, b in zip(gf, ga)])) if rows else None,
        "sem_sofrer_pct": pct(mean([1 if g == 0 else 0 for g in ga])) if rows else None,
    }


def reasons(tip, pred, hi, ai, ref, model):
    f, mid = tip["familia"], tip["mercado_id"]
    out = []
    c = tip.get("concordancia")
    if c:
        out.append(f"Bateu em {c['times_ok']} dos {c['times_n']} últimos jogos ({hi['nome']} em casa e "
                   f"{ai['nome']} fora) e em {round(c['liga'] * 100)}% dos últimos jogos da liga")
    gm, gv = pred["gols_mandante"], pred["gols_visitante"]
    if f in ("gols", "ambas marcam"):
        out.append(f"Gols esperados: {f1(gm)} x {f1(gv)}")
        if hi["gols_pro"] is not None:
            out.append(f"{hi['nome']} em casa: {f1(hi['gols_pro'])} gols pró e {f1(hi['gols_contra'])} contra por jogo")
        if ai["gols_pro"] is not None:
            out.append(f"{ai['nome']} fora: {f1(ai['gols_pro'])} gols pró e {f1(ai['gols_contra'])} contra por jogo")
        if mid.startswith("gols_total") and hi["over25_pct"] is not None and ai["over25_pct"] is not None:
            out.append(f"Mais de 2,5 gols em {hi['over25_pct']}% dos jogos do mandante em casa e "
                       f"{ai['over25_pct']}% do visitante fora")
    elif f == "1º tempo":
        out.append(f"Gols esperados no 1º tempo: {f1(pred.get('gols_1t_esperados'))}")
        if model.ht_ratio:
            out.append(f"Nesta liga, {round(model.ht_ratio * 100)}% dos gols saem no 1º tempo")
        if hi.get("gols_1t") is not None and ai.get("gols_1t") is not None:
            out.append(f"Gols no 1º tempo por jogo: {hi['nome']} em casa {f1(hi['gols_1t'])}, "
                       f"{ai['nome']} fora {f1(ai['gols_1t'])}")
    elif f == "resultado":
        out.append(f"Gols esperados: {f1(gm)} x {f1(gv)}")
        out.append(f"Tabela: {hi['nome']} {hi['posicao']}º ({hi['pontos']} pts), {ai['nome']} {ai['posicao']}º ({ai['pontos']} pts)")
        out.append(f"Últimos 5: {hi['nome']} {hi['forma'] or '-'}, {ai['nome']} {ai['forma'] or '-'}")
    elif f in ("escanteios", "escanteios do time"):
        lg = (model.lg_hc or 0) + (model.lg_ac or 0)
        out.append(f"Escanteios esperados: {f1(pred.get('escanteios_esperados'))} no jogo "
                   f"({f1(pred.get('escanteios_mandante'))} do mandante, {f1(pred.get('escanteios_visitante'))} do visitante); "
                   f"média da liga {f1(lg)}")
        if hi["escanteios_pro"] is not None and ai["escanteios_pro"] is not None:
            out.append(f"{hi['nome']} em casa: {f1(hi['escanteios_pro'])} a favor e {f1(hi['escanteios_contra'])} contra")
            out.append(f"{ai['nome']} fora: {f1(ai['escanteios_pro'])} a favor e {f1(ai['escanteios_contra'])} contra")
    elif f in ("chutes no gol", "chutes no gol do time"):
        out.append(f"Chutes no gol esperados: {f1(pred.get('chutes_esperados'))} no jogo "
                   f"({f1(pred.get('chutes_mandante'))} do mandante, {f1(pred.get('chutes_visitante'))} do visitante)")
        if hi["chutes_no_gol"] is not None and ai["chutes_no_gol"] is not None:
            out.append(f"Chutes no gol por jogo: {hi['nome']} em casa {f1(hi['chutes_no_gol'])}, "
                       f"{ai['nome']} fora {f1(ai['chutes_no_gol'])}")
    elif f in ("cartões", "cartões do time"):
        lg = (model.lg_hcard or 0) + (model.lg_acard or 0)
        out.append(f"Cartões esperados: {f1(pred.get('cartoes_esperados'))} no jogo "
                   f"({f1(pred.get('cartoes_mandante'))} do mandante, {f1(pred.get('cartoes_visitante'))} do visitante); "
                   f"média da liga {f1(lg)}")
        if ref and ref.get("usado"):
            out.append(f"Árbitro {ref['nome']}: {f1(ref['cartoes_media'])} cartões por jogo em {ref['jogos']} jogos "
                       f"(liga {f1(ref['liga_media'])})")
        if hi["cartoes"] is not None and ai["cartoes"] is not None:
            out.append(f"Cartões por jogo: {hi['nome']} em casa {f1(hi['cartoes'])}, {ai['nome']} fora {f1(ai['cartoes'])}")
    return [br(x) for x in out]


def risks(tip, hi, ai, ref):
    """O que pode dar errado: contrapontos honestos para cada dica."""
    f, mid = tip["familia"], tip["mercado_id"]
    out = []
    if tip["sem_odd"]:
        minima = f"{tip['odd_minima']:.2f}"
        out.append(f"A fonte não tem odd para este mercado: procure na casa a odd perto de {minima} ou maior")
    for t, lado in ((hi, "em casa"), (ai, "fora")):
        if t["jogos_lado"] is not None and t["jogos_lado"] < 6:
            out.append(f"Poucos jogos de {t['nome']} {lado} na temporada ({t['jogos_lado']}): a média ainda oscila")
            break
    if f in ("gols", "ambas marcam") and ("|over|" in mid or mid == "btts|sim"):
        fraco = min((hi, ai), key=lambda t: t["gols_pro"] if t["gols_pro"] is not None else 9)
        if fraco["gols_pro"] is not None and fraco["gols_pro"] < 1.1:
            out.append(f"{fraco['nome']} marca pouco: {f1(fraco['gols_pro'])} gol por jogo")
    if f in ("gols", "ambas marcam") and ("|under|" in mid or mid == "btts|nao"):
        alto = max((hi, ai), key=lambda t: t["over25_pct"] if t["over25_pct"] is not None else -1)
        if alto["over25_pct"] is not None and alto["over25_pct"] >= 55:
            out.append(f"{alto['nome']} teve mais de 2,5 gols em {alto['over25_pct']}% dos jogos")
    if f == "resultado":
        fav_home = mid in ("res|casa", "res|1x")
        rival = ai if fav_home else hi
        if rival["momento"] is not None and rival["momento"] >= 0.5:
            out.append(f"{rival['nome']} vem em alta: {rival['pontos_ultimos5']} pontos nos últimos 5 jogos")
        if rival["forma"] and rival["forma"].count("V") >= 3:
            out.append(f"{rival['nome']} venceu {rival['forma'].count('V')} dos últimos 5")
    if f in ("cartões", "cartões do time"):
        if not ref:
            out.append("Árbitro ainda não divulgado: um juiz rigoroso ou tranquilo muda muito a contagem")
        elif not ref.get("usado"):
            out.append(f"Árbitro {ref['nome']} com poucos jogos no histórico: perfil não entrou na conta")
        out.append("Cartões dependem do clima do jogo, como rivalidade e placar apertado, que o modelo não vê")
    if tip["valor"] is not None and tip["valor"] < 0:
        out.insert(0, f"A odd da casa ({tip['odd']:.2f}) está abaixo da justa ({tip['odd_justa']:.2f}): hoje essa aposta não tem valor")
    if f in ("chutes no gol", "chutes no gol do time"):
        out.append("Chutes no gol oscilam muito: um time que sai na frente costuma recuar e chutar menos")
    if f in ("escanteios", "escanteios do time"):
        out.append("Escanteios variam muito de jogo para jogo: um gol cedo muda o ritmo")
    if f == "1º tempo":
        out.append("Primeiros tempos costumam ser mais estudados: poucos lances mudam o resultado")
    out.append("O modelo não sabe de lesões, suspensões, escalação nem rodízio de titulares")
    return [br(x) for x in out[:3]]


def highlights(hi, ai, ref):
    out = []
    for t, lado in ((hi, "em casa"), (ai, "fora")):
        if t["forma"].endswith("VVV"):
            out.append(f"{t['nome']} vem de {len(t['forma']) - len(t['forma'].rstrip('V'))} vitórias seguidas")
        if t["forma"].endswith("DDD"):
            out.append(f"{t['nome']} vem de {len(t['forma']) - len(t['forma'].rstrip('D'))} derrotas seguidas")
        if t["momento"] is not None and t["momento"] >= 0.8:
            out.append(f"{t['nome']} em alta: rendimento recente bem acima da média da temporada")
        if t["momento"] is not None and t["momento"] <= -0.8:
            out.append(f"{t['nome']} em baixa: rendimento recente bem abaixo da média da temporada")
        if t["sem_sofrer_pct"] is not None and t["jogos_lado"] >= 4 and t["sem_sofrer_pct"] >= 50:
            out.append(f"{t['nome']} não sofreu gol em {t['sem_sofrer_pct']}% dos jogos {lado}")
    if ref and ref.get("usado") and ref["liga_media"]:
        diff = ref["cartoes_media"] - ref["liga_media"]
        if diff >= 0.8:
            out.append(f"Árbitro {ref['nome']} costuma dar muitos cartões ({f1(ref['cartoes_media'])} por jogo)")
        elif diff <= -0.8:
            out.append(f"Árbitro {ref['nome']} costuma dar poucos cartões ({f1(ref['cartoes_media'])} por jogo)")
    return [br(x) for x in out[:4]]


# ---------------------------------------------------------------- teste (backtest)

def backtest(matches_by_league, ref_hist_by_league, calib=None, disabled=(), reliability=None, extra=None,
             filtro=True):
    """extra (opcional): dict que recebe acerto por liga ("liga:<código>") e da dica principal ("principal")."""
    """Para cada jogo, usa só os jogos anteriores, escolhe as dicas como faria no dia e confere."""
    stats = defaultdict(lambda: {"n": 0, "ok": 0, "psum": 0.0, "n_odd": 0, "lucro": 0.0})
    for code, matches in matches_by_league.items():
        ms = sorted(matches, key=lambda m: m["date"])
        refs = sorted(ref_hist_by_league[code], key=lambda m: m["date"])
        cache = {}
        for m in ms:
            if m["date"] not in cache:
                past = [x for x in ms if x["date"] < m["date"]]
                if len(past) < 40:
                    cache[m["date"]] = None
                else:
                    prev_ref = [x for x in refs if x["date"] < m["date"]]
                    cache[m["date"]] = (LeagueModel(past, prev_ref), past)
            got = cache[m["date"]]
            if got is None:
                continue
            model, _ = got
            if model.games(m["home"]) < MIN_GAMES or model.games(m["away"]) < MIN_GAMES:
                continue
            _, cands, _ = predict_all(model, m["home"], m["away"], m["ref"])
            rec = recentes(got[1], m["home"], m["away"]) if filtro else None
            for i, t in enumerate(pick_tips(cands, m["odds"], disabled=disabled, calib=calib, reliability=reliability,
                                            rec=rec)):
                res = outcome(t["mercado_id"], m)
                if res is None:
                    continue
                if extra is not None:
                    for chave in ([f"liga:{code}"] + (["principal"] if i == 0 else [])):
                        e2 = extra.setdefault(chave, {"n": 0, "ok": 0})
                        e2["n"] += 1
                        e2["ok"] += int(bool(res))
                s = stats[t["familia"]]
                s["n"] += 1
                s["ok"] += int(bool(res))
                s["psum"] += t["prob"]
                if t["odd"]:
                    s["n_odd"] += 1
                    s["lucro"] += (t["odd"] - 1) if res else -1
    return stats


def summarize(stats):
    por, n, ok, n_odd, lucro = [], 0, 0, 0, 0.0
    for mid, s in sorted(stats.items(), key=lambda kv: -kv[1]["n"]):
        n += s["n"]; ok += s["ok"]; n_odd += s["n_odd"]; lucro += s["lucro"]
        por.append({"mercado_id": mid, "mercado": FAMILY_LABEL.get(mid, mid), "dicas": s["n"], "acertos": s["ok"],
                    "taxa": round(s["ok"] / s["n"], 3) if s["n"] else None,
                    "chance_media_prevista": round(s["psum"] / s["n"], 3) if s["n"] else None,
                    "com_odd": s["n_odd"], "lucro_unidades": round(s["lucro"], 2),
                    "roi": round(s["lucro"] / s["n_odd"], 3) if s["n_odd"] else None,
                    "roi_160": round((s["ok"] * (TARGET_ODD - 1) - (s["n"] - s["ok"])) / s["n"], 3) if s["n"] else None})
    return {"dicas": n, "acertos": ok, "taxa": round(ok / n, 3) if n else None,
            "roi_160": round((ok * (TARGET_ODD - 1) - (n - ok)) / n, 3) if n else None,
            "com_odd": n_odd, "lucro_unidades": round(lucro, 2), "roi": round(lucro / n_odd, 3) if n_odd else None,
            "por_mercado": por}


def calibration_from(stats):
    calib, disabled, reliability = {}, [], {}
    for fam, s in stats.items():
        if s["n"] >= 30 and s["psum"] > 0:
            calib[fam] = max(0.75, min(1.15, s["ok"] / s["psum"]))
        if s["n"]:
            reliability[fam] = s["ok"] / s["n"]
        if s["n"] >= MIN_BT_TIPS and s["ok"] / s["n"] < MIN_BT_RATE and fam not in SEMPRE_ATIVAS:
            disabled.append(fam)
    return calib, disabled, reliability


def fdorg_rows(fd_matches: list[dict], code: str, fixtures: list[dict], cur_matches: list[dict]) -> list[dict]:
    """Jogos da liga que a football-data.org já tem e o fixtures.csv ainda não, no mesmo formato do CSV
    (data e hora de Londres). Os nomes dos times são trocados pelos do football-data.co.uk."""
    nomes = sorted({m["home"] for m in cur_matches} | {m["away"] for m in cur_matches})

    def nome_local(t: str) -> str | None:
        melhor = max(nomes, key=lambda n: team_similarity(t, n), default=None)
        return melhor if melhor and team_similarity(t, melhor) >= 0.75 else None

    existentes = [(parse_date(r.get("Date", "")), r["HomeTeam"], r["AwayTeam"]) for r in fixtures if r.get("Div") == code]
    out = []
    for m in fd_matches:
        if FDORG_LEAGUE.get((m.get("competition") or {}).get("code")) != code:
            continue
        if (m.get("status") or "") not in ("SCHEDULED", "TIMED"):
            continue
        h, a = nome_local(fdorg_team(m, "homeTeam")), nome_local(fdorg_team(m, "awayTeam"))
        if not h or not a or h == a:
            continue
        quando = datetime.fromisoformat(m["utcDate"].replace("Z", "+00:00")).astimezone(UK)
        if any(d and abs((d - quando.date()).days) <= 1 and eh == h and ea == a for d, eh, ea in existentes):
            continue
        out.append({"Div": code, "Date": quando.strftime("%d/%m/%Y"), "Time": quando.strftime("%H:%M"),
                    "HomeTeam": h, "AwayTeam": a, "Referee": ref_short(fdorg_referee(m)) or ""})
    return out


def find_domestic(team: str, cur_by_league: dict) -> tuple[str | None, str | None]:
    """Acha o time numa das ligas acompanhadas: (código da liga, nome no football-data.co.uk)."""
    best, score = (None, None), 0.0
    for code, ms in cur_by_league.items():
        for name in {m["home"] for m in ms}:
            sc = team_similarity(team, name)
            if sc > score:
                best, score = (code, name), sc
    return best if score >= 0.75 else (None, None)


def extra_competitions(fd_matches, cur_by_league, refhist_by_league, now_utc) -> list[dict]:
    """Champions e seleções: jogo com os números de cada time na própria liga, sem dica automática
    (forças de ligas diferentes não são comparáveis no modelo)."""
    out = []
    agora = now_utc.astimezone(BRT)
    for m in fd_matches:
        comp = (m.get("competition") or {}).get("code")
        if comp not in FDORG_EXTRA:
            continue
        kick = datetime.fromisoformat(m["utcDate"].replace("Z", "+00:00")).astimezone(BRT)
        if kick < agora - timedelta(hours=2):
            continue
        home, away = fdorg_team(m, "homeTeam"), fdorg_team(m, "awayTeam")
        infos = []
        for team, lado in ((home, "casa"), (away, "fora")):
            code, dom = find_domestic(team, cur_by_league)
            if code:
                model = LeagueModel(cur_by_league[code], refhist_by_league[code])
                info = team_info(model, standings(cur_by_league[code]), dom, lado)
                info["nome"] = team
                info["liga_origem"] = LEAGUES[code]
            else:
                info = {"nome": team, "liga_origem": None}
            infos.append(info)
        ref = fdorg_referee(m)
        out.append({
            "id": f"{comp}-{kick.date().isoformat()}-{home}-{away}".replace(" ", "_"),
            "liga": comp, "liga_nome": FDORG_EXTRA[comp], "pais": "Europa" if comp == "CL" else None,
            "data": kick.date().isoformat(), "hora": kick.strftime("%H:%M"),
            "mandante": home, "visitante": away, "arbitro": ref,
            "odds": {}, "previsao": None,
            "mandante_info": infos[0], "visitante_info": infos[1],
            "arbitro_info": None, "confronto_direto": [], "dicas": [], "destaques": [],
            "dados_suficientes": False,
            "observacao": ("Times de ligas diferentes: o modelo não compara forças entre campeonatos, então não há "
                           "dica automática. Os números de cada time são da sua liga nacional, quando ela é acompanhada."),
        })
    return out


# ---------------------------------------------------------------- histórico real das dicas publicadas

def real_text(mid: str, m: dict) -> str | None:
    """O que aconteceu de fato no mercado: '11 escanteios', '2 x 1'."""
    mid = LEGACY.get(mid, mid)
    if mid in SPECIAL:
        return f"{int(m['hg'])} x {int(m['ag'])}"
    try:
        stat = mid.split("|")[0]
        v = STATS[stat][2](m)
        rot = STATS[stat][1]
    except (ValueError, KeyError, IndexError):
        return None
    if v is None:
        return None
    v = int(v)
    if rot == "gols" and v == 1:
        rot = "gol"
    elif rot == "gols no 1º tempo" and v == 1:
        rot = "gol no 1º tempo"
    elif v == 1:
        rot = {"escanteios": "escanteio", "cartões": "cartão", "chutes no gol": "chute no gol"}.get(rot, rot)
    return f"{v} {rot}"


def match_stats(m: dict) -> dict:
    def par(a, b):
        return None if m.get(a) is None or m.get(b) is None else [int(m[a]), int(m[b])]
    return {"intervalo": par("hthg", "htag"), "escanteios": par("hc", "ac"),
            "cartoes": par("hcards", "acards"), "chutes_no_gol": par("hst", "ast")}


def fdorg_partial(fm: dict) -> dict | None:
    """Placar da football-data.org para fechar gols e resultado antes da planilha completa chegar."""
    if fm.get("status") != "FINISHED":
        return None
    sc = fm.get("score") or {}
    ft, ht = sc.get("fullTime") or {}, sc.get("halfTime") or {}
    if ft.get("home") is None or ft.get("away") is None:
        return None
    return {"hg": ft["home"], "ag": ft["away"], "hthg": ht.get("home"), "htag": ht.get("away"),
            "hc": None, "ac": None, "hcards": None, "acards": None, "hst": None, "ast": None}


def update_history(hist: list[dict], games: list[dict], cur_by_league: dict, now_utc: datetime,
                   fd_matches: list[dict] | None = None) -> list[dict]:
    agora = now_utc.astimezone(BRT)
    futuros = [g for g in games
               if datetime.fromisoformat(f"{g['data']}T{g['hora']}").replace(tzinfo=BRT) > agora]
    ids_futuros = {g["id"] for g in futuros}
    # jogo que ainda não começou: vale a última versão das dicas publicada antes do apito
    hist = [h for h in hist if h["jogo_id"] not in ids_futuros or h["resultado"] is not None]
    for g in futuros:
        for t in g["dicas"]:
            hist.append({"chave": f"{g['id']}|{t['mercado_id']}", "jogo_id": g["id"], "liga": g["liga"],
                         "liga_nome": g["liga_nome"], "data": g["data"], "hora": g["hora"],
                         "mandante": g["mandante"], "visitante": g["visitante"],
                         "mercado_id": t["mercado_id"], "mercado": t["mercado"], "prob": t["prob"], "odd": t["odd"],
                         "odd_minima": t["odd_minima"], "confianca": t["confianca"],
                         "publicado_em": agora.isoformat(timespec="minutes"),
                         "resultado": None, "placar": None})
    fd = fd_matches or []
    for h in hist:
        if h["resultado"] in ("green", "red", "sem dado") and (h.get("estatisticas") or {}).get("escanteios"):
            continue
        d = date.fromisoformat(h["data"])
        if (agora.date() - d).days > 12:
            continue
        m = next((m for m in cur_by_league.get(h["liga"], [])
                  if m["home"] == h["mandante"] and m["away"] == h["visitante"] and abs((m["date"] - d).days) <= 1),
                 None)
        if m:
            res = outcome(h["mercado_id"], m)
            h["placar"] = f"{int(m['hg'])} x {int(m['ag'])}"
            h["estatisticas"] = match_stats(m)
            h["real"] = real_text(h["mercado_id"], m)
            h["resultado"] = "sem dado" if res is None else ("green" if res else "red")
            continue
        fm = find_fdorg(fd, h["liga"], d, h["mandante"], h["visitante"]) if fd else None
        part = fdorg_partial(fm) if fm else None
        if h["resultado"] in ("green", "red", "sem dado"):
            continue
        if part:
            h["placar"] = f"{part['hg']} x {part['ag']}"
            if part["hthg"] is not None:
                h.setdefault("estatisticas", {})["intervalo"] = [part["hthg"], part["htag"]]
            res = outcome(h["mercado_id"], part)
            if res is not None:
                h["resultado"] = "green" if res else "red"
                h["real"] = real_text(h["mercado_id"], part)
        elif (agora.date() - d).days > 7:
            h["resultado"] = "sem dado"   # adiado ou fora da base
    hist.sort(key=lambda h: (h["data"], h["hora"]), reverse=True)
    return hist


def dedupe_hist(hist: list[dict]) -> list[dict]:
    """Uma dica por tipo de mercado em cada jogo: a última publicada antes do apito."""
    melhor: dict[tuple, dict] = {}
    for h in hist:
        mid = LEGACY.get(h["mercado_id"], h["mercado_id"])
        fam = SPECIAL[mid][0] if mid in SPECIAL else mid.split("|")[0]
        k = (h["jogo_id"], fam)
        if k not in melhor or (h.get("publicado_em") or "") > (melhor[k].get("publicado_em") or ""):
            melhor[k] = h
    keep = {id(h) for h in melhor.values()}
    return [h for h in hist if id(h) in keep]


def resultados_recentes(hist: list[dict], now_utc: datetime, dias: int = 10) -> list[dict]:
    """Jogos que já começaram, com cada dica publicada e se deu green ou red."""
    agora = now_utc.astimezone(BRT)
    limite = (agora.date() - timedelta(days=dias)).isoformat()
    jogos: dict[str, dict] = {}
    for h in dedupe_hist(hist):
        if h["data"] < limite:
            continue
        kick = datetime.fromisoformat(f"{h['data']}T{h['hora']}").replace(tzinfo=BRT)
        if kick > agora:
            continue
        g = jogos.setdefault(h["jogo_id"], {
            "id": h["jogo_id"], "liga": h["liga"], "liga_nome": h["liga_nome"], "data": h["data"],
            "hora": h["hora"], "mandante": h["mandante"], "visitante": h["visitante"],
            "placar": None, "estatisticas": None, "dicas": [],
            "situacao": "em andamento" if agora - kick < timedelta(hours=2, minutes=15) else "aguardando resultado"})
        if h.get("placar"):
            g["placar"] = h["placar"]
            g["situacao"] = "encerrado"
        if h.get("estatisticas") and (not g["estatisticas"] or len(h["estatisticas"]) > len(g["estatisticas"])):
            g["estatisticas"] = h["estatisticas"]
        g["dicas"].append({"mercado_id": h["mercado_id"], "mercado": h["mercado"], "prob": h["prob"],
                           "odd": h["odd"], "confianca": h["confianca"], "resultado": h["resultado"],
                           "real": h.get("real")})
    out = sorted(jogos.values(), key=lambda g: (g["data"], g["hora"]), reverse=True)
    for g in out:
        g["dicas"].sort(key=lambda t: -(t["prob"] or 0))
    return out


def history_summary(hist: list[dict]) -> dict:
    hist = dedupe_hist(hist)
    fechadas = [h for h in hist if h["resultado"] in ("green", "red")]
    greens = sum(1 for h in fechadas if h["resultado"] == "green")
    com_odd = [h for h in fechadas if h["odd"]]
    lucro = sum((h["odd"] - 1) if h["resultado"] == "green" else -1 for h in com_odd)
    por = defaultdict(lambda: [0, 0])
    for h in fechadas:
        por[h["mercado"]][0] += 1
        por[h["mercado"]][1] += int(h["resultado"] == "green")
    return {
        "inicio": min((h["data"] for h in hist), default=None),
        "publicadas": len(hist), "fechadas": len(fechadas), "pendentes": sum(1 for h in hist if h["resultado"] is None),
        "greens": greens, "reds": len(fechadas) - greens,
        "taxa": round(greens / len(fechadas), 3) if fechadas else None,
        "com_odd": len(com_odd), "lucro_unidades": round(lucro, 2),
        "roi": round(lucro / len(com_odd), 3) if com_odd else None,
        "por_mercado": [{"mercado": k, "dicas": v[0], "greens": v[1], "taxa": round(v[1] / v[0], 3)}
                        for k, v in sorted(por.items(), key=lambda kv: -kv[1][0])],
        "ultimas": [{k: h[k] for k in ("data", "hora", "liga_nome", "mandante", "visitante", "mercado", "prob",
                                       "odd", "confianca", "resultado", "placar")} for h in hist[:60]],
    }


# ---------------------------------------------------------------- principal

def build(local: Path | None, now_utc: datetime, history: list[dict]):
    today_brt = now_utc.astimezone(BRT).date()
    seasons, results, fixtures = load_sources(local, today_brt)
    fd_matches = fetch_fdorg(today_brt) if not local else []
    cur, prev = seasons[0], seasons[1]
    out_leagues, games = [], []
    cur_by_league, prev_by_league, refhist_by_league = {}, {}, {}
    for code in LEAGUES:
        cur_by_league[code] = [r for r in (match_record(x) for x in results[code][cur]) if r]
        prev_by_league[code] = [r for r in (match_record(x) for x in results[code][prev]) if r]
        refhist_by_league[code] = [r for s in seasons for r in (match_record(x) for x in results[code][s]) if r]

    # 1) calibra na temporada passada (fora da amostra) ...
    # sem o filtro de concordância: a correção mede só o cálculo; o filtro é avaliado depois, na temporada atual
    prev_stats = backtest(prev_by_league, refhist_by_league, filtro=False)
    calib, disabled_list, reliability = calibration_from(prev_stats)
    disabled = set(disabled_list)
    # 2) ... e avalia na temporada atual já com a correção, como o painel publica hoje
    extra = {}
    perf = summarize(backtest(cur_by_league, refhist_by_league, calib=calib, disabled=disabled,
                              reliability=reliability, extra=extra))
    perf["por_liga"] = sorted(
        [{"liga": LEAGUES[k.split(":", 1)[1]], "dicas": v["n"], "acertos": v["ok"],
          "taxa": round(v["ok"] / v["n"], 3) if v["n"] else None,
          "roi_160": round((v["ok"] * (TARGET_ODD - 1) - (v["n"] - v["ok"])) / v["n"], 3) if v["n"] else None}
         for k, v in extra.items() if k.startswith("liga:")],
        key=lambda x: -(x["taxa"] or 0))
    pr = extra.get("principal")
    if pr and pr["n"]:
        perf["principal"] = {"dicas": pr["n"], "acertos": pr["ok"], "taxa": round(pr["ok"] / pr["n"], 3),
                             "roi_160": round((pr["ok"] * (TARGET_ODD - 1) - (pr["n"] - pr["ok"])) / pr["n"], 3)}
    prev_summary = summarize(prev_stats)
    for item in perf["por_mercado"]:
        item["ativo"] = item["mercado_id"] not in disabled
    ativos = {i["mercado_id"] for i in perf["por_mercado"]}
    for mid in disabled:
        if mid not in ativos:
            antes = next((i for i in prev_summary["por_mercado"] if i["mercado_id"] == mid), None)
            if antes:
                perf["por_mercado"].append(dict(antes, ativo=False))

    xg_jogos = 0
    for code, name in LEAGUES.items():
        cur_matches, hist = cur_by_league[code], refhist_by_league[code]
        xg_jogos += sum(1 for m in cur_matches if m["xg"])
        model = LeagueModel(cur_matches, hist)
        rates = {k: league_freq(v, cur_matches) for k, v in
                 (("over25", "gols_total|over|2.5"), ("btts", "btts|sim"), ("casa", "res|casa"))}
        table = standings(cur_matches)
        out_leagues.append({
            "codigo": code, "nome": name, "pais": COUNTRY[code], "jogos_disputados": len(cur_matches),
            "medias": {
                "gols": r1((model.lg_hg or 0) + (model.lg_ag or 0), 2) if model.n else None,
                "escanteios": r1((model.lg_hc or 0) + (model.lg_ac or 0)) if model.lg_hc else None,
                "cartoes": r1((model.lg_hcard or 0) + (model.lg_acard or 0)) if model.lg_hcard else None,
                "over25_pct": pct(rates.get("over25")), "btts_pct": pct(rates.get("btts")),
                "mandante_vence_pct": pct(rates.get("casa")),
                "gols_1t_pct": pct(model.ht_ratio) if model.ht_ratio else None,
            },
            "classificacao": [{"pos": v["pos"], "time": k, "pontos": v["pts"], "jogos": v["j"],
                               "saldo": int(v["gp"] - v["gc"])}
                              for k, v in sorted(table.items(), key=lambda kv: kv[1]["pos"])],
        })
        if not model.ok():
            continue
        for row in fixtures + fdorg_rows(fd_matches, code, fixtures, cur_matches):
            if row.get("Div") != code:
                continue
            d = parse_date(row.get("Date", ""))
            if not d:
                continue
            hh, mm = 15, 0
            try:
                hh, mm = (int(x) for x in (row.get("Time") or "15:00").split(":")[:2])
            except ValueError:
                pass
            kick = datetime(d.year, d.month, d.day, hh, mm, tzinfo=UK).astimezone(BRT)
            if kick.date() < today_brt or kick.date() > today_brt + timedelta(days=7):
                continue
            home, away, ref_name = row["HomeTeam"], row["AwayTeam"], row.get("Referee") or None
            if not ref_name and fd_matches:
                fdm = find_fdorg(fd_matches, code, d, home, away)
                ref_name = fdorg_referee(fdm) if fdm else None
            pred, cands, ref = predict_all(model, home, away, ref_name)
            hi = team_info(model, table, home, "casa")
            ai = team_info(model, table, away, "fora")
            odds = row_odds(row, closing_first=False)
            enough = model.games(home) >= MIN_GAMES and model.games(away) >= MIN_GAMES
            tips = pick_tips(cands, odds, disabled=disabled, calib=calib, reliability=reliability,
                             matches=cur_matches,
                             rec=recentes(sorted(cur_matches, key=lambda x: x["date"]), home, away)) if enough else []
            for t in tips:
                t["motivos"] = reasons(t, pred, hi, ai, ref, model)
                t["riscos"] = risks(t, hi, ai, ref)
            h2h = sorted([m for m in refhist_by_league[code]
                          if {m["home"], m["away"]} == {home, away}], key=lambda m: m["date"], reverse=True)[:5]
            games.append({
                "id": f"{code}-{d.isoformat()}-{home}-{away}".replace(" ", "_"),
                "liga": code, "liga_nome": name, "pais": COUNTRY[code],
                "data": kick.date().isoformat(), "hora": kick.strftime("%H:%M"),
                "mandante": home, "visitante": away,
                "arbitro": ref_name,
                "odds": {k: v for k, v in odds.items() if k in ("casa", "empate", "fora", "over25", "under25")},
                "previsao": pred,
                "mandante_info": hi, "visitante_info": ai,
                "arbitro_info": ({k: v for k, v in ref.items() if k != "fator"} if ref else None),
                "confronto_direto": [{"data": m["date"].isoformat(), "mandante": m["home"], "visitante": m["away"],
                                      "placar": f"{int(m['hg'])} x {int(m['ag'])}",
                                      "escanteios": None if m["hc"] is None else int(m["hc"] + m["ac"]),
                                      "cartoes": None if m["hcards"] is None else int(m["hcards"] + m["acards"])}
                                     for m in h2h],
                "dicas": tips,
                "destaques": highlights(hi, ai, ref),
                "dados_suficientes": enough,
            })
    games.extend(extra_competitions(fd_matches, cur_by_league, refhist_by_league, now_utc))
    games.sort(key=lambda g: (g["data"], g["hora"], g["liga"]))
    history = update_history(history, games, cur_by_league, now_utc, fd_matches)
    bilhete = bilhete_do_dia(games, now_utc)
    dados_ate = max((m["date"] for ms in cur_by_league.values() for m in ms), default=None)
    painel = {
        "gerado_em": now_utc.astimezone(BRT).isoformat(timespec="minutes"),
        "dados_ate": dados_ate.isoformat() if dados_ate else None,
        "temporada": f"20{cur[:2]}/{cur[2:]}",
        "fonte": "football-data.co.uk",
        "odd_minima": MIN_ODD,
        "xg_jogos": xg_jogos,
        "fonte_extra": "football-data.org" if fd_matches else None,
        "aviso": AVISO,
        "ligas": out_leagues,
        "jogos": games,
        "desempenho": dict(perf, mercados_desligados=sorted(disabled), odd_alvo=TARGET_ODD, descricao=(
            "Para cada jogo e cada tipo de mercado, o painel escolhe a linha cuja chance fica perto de 62,5%, "
            "ou seja, odd justa perto de 1,60, e só publica se essa linha também bateu em pelo menos 65% dos últimos "
            "jogos dos dois times (mandante em casa, visitante fora) e dos últimos jogos da liga. O teste refaz isso em cada jogo já disputado desta temporada, "
            "usando só os jogos anteriores. A correção das chances e os tipos de mercado desligados vêm da temporada "
            "passada; resultado e gols ficam sempre ligados. Para dar lucro apostando a 1,60, o acerto precisa passar "
            "de 62,5%.")),
        "historico": history_summary(history),
        "resultados": resultados_recentes(history, now_utc),
        "bilhete_do_dia": bilhete,
    }
    validate(painel)
    return painel, history


def bilhete_do_dia(games: list[dict], now_utc: datetime, tamanho: int = 3) -> dict | None:
    """Múltipla automática: a dica principal de jogos diferentes do primeiro dia com jogos ainda por começar,
    escolhendo as de tipo de mercado que mais acertou no teste."""
    agora = now_utc.astimezone(BRT)
    futuros = [g for g in games if g["dicas"]
               and datetime.fromisoformat(f"{g['data']}T{g['hora']}").replace(tzinfo=BRT) > agora]
    if len(futuros) < 2:
        return None
    dia = min(g["data"] for g in futuros)
    do_dia = [g for g in futuros if g["data"] == dia]
    if len(do_dia) < 2:
        do_dia = futuros
    opcoes = []
    for g in do_dia:
        t = g["dicas"][0]
        opcoes.append(((t.get("acerto_teste") or 0) + (t.get("valor") or 0), g, t))
    opcoes.sort(key=lambda x: x[0], reverse=True)
    itens, prob, odd_justa = [], 1.0, 1.0
    for _, g, t in opcoes[:tamanho]:
        itens.append({"jogo_id": g["id"], "mercado_id": t["mercado_id"], "mandante": g["mandante"],
                      "visitante": g["visitante"], "liga_nome": g["liga_nome"], "data": g["data"], "hora": g["hora"],
                      "mercado": t["mercado"], "prob": t["prob"], "odd": t["odd"], "odd_justa": t["odd_justa"]})
        prob *= t["prob"]
        odd_justa *= t["odd_justa"]
    return {"data": dia, "itens": itens, "prob": round(prob, 3), "odd_justa": round(odd_justa, 2)}


def validate(p: dict):
    ids = [j["id"] for j in p["jogos"]]
    assert len(ids) == len(set(ids)), "jogos repetidos"
    for j in p["jogos"]:
        for v in (j["previsao"].get("prob") or {}).values():
            assert 0 <= v <= 1, f"probabilidade fora de 0..1 em {j['id']}"
        for t in j["dicas"]:
            assert 0 < t["prob"] <= 1, f"chance inválida em {j['id']}"
            assert t["odd"] is None or t["odd"] >= MIN_ODD, f"odd abaixo do mínimo em {j['id']}"
    json.dumps(p, ensure_ascii=False)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--local", type=Path)
    ap.add_argument("--out", type=Path, default=Path(__file__).resolve().parent / "painel.json")
    ap.add_argument("--now", help="data/hora UTC ISO para testes")
    a = ap.parse_args()
    now = datetime.fromisoformat(a.now).replace(tzinfo=timezone.utc) if a.now else datetime.now(timezone.utc)
    hist_path = a.out.parent / "historico.json"
    history = json.loads(hist_path.read_text("utf-8")) if hist_path.exists() else []
    data, history = build(a.local, now, history)
    if not any(l["jogos_disputados"] for l in data["ligas"]):
        print("erro: nenhum resultado baixado; nada foi salvo", file=sys.stderr)
        sys.exit(1)
    a.out.parent.mkdir(parents=True, exist_ok=True)
    a.out.write_text(json.dumps(data, ensure_ascii=False, indent=1), "utf-8")
    hist_path.write_text(json.dumps(history, ensure_ascii=False, indent=1), "utf-8")
    jogos, d, h = data["jogos"], data["desempenho"], data["historico"]
    print(f"ok: {len(jogos)} jogos, {sum(len(j['dicas']) for j in jogos)} dicas | teste {d['acertos']}/{d['dicas']} "
          f"roi {d['roi']} | histórico {h['publicadas']} publicadas, {h['fechadas']} fechadas | xG em {data['xg_jogos']} jogos")


if __name__ == "__main__":
    main()
