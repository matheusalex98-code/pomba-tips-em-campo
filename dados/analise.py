"""Estudo: como chegar a 66% de acerto. Treina as regras nas 2 temporadas passadas e testa na atual.

Uso: python dados/analise.py  (baixa os CSVs; roda no GitHub Actions)
"""
from __future__ import annotations

import json
import sys
from collections import defaultdict
from datetime import date, datetime, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import build as b  # noqa: E402

N_TIME = 8  # últimos jogos do time no mesmo mando


def coletar(matches, refs, code, season):
    """Uma linha por candidato (todas as linhas com chance entre 50% e 90%) em cada jogo já disputado."""
    ms = sorted(matches, key=lambda m: m["date"])
    refs = sorted(refs, key=lambda m: m["date"])
    out, cache = [], {}
    for m in ms:
        if m["date"] not in cache:
            past = [x for x in ms if x["date"] < m["date"]]
            cache[m["date"]] = (b.LeagueModel(past, [x for x in refs if x["date"] < m["date"]]), past) if len(past) >= 40 else None
        got = cache[m["date"]]
        if got is None:
            continue
        model, past = got
        if model.games(m["home"]) < b.MIN_GAMES or model.games(m["away"]) < b.MIN_GAMES:
            continue
        _, cands, _ = b.predict_all(model, m["home"], m["away"], m["ref"])
        casa = [x for x in past if x["home"] == m["home"]][-N_TIME:]
        fora = [x for x in past if x["away"] == m["away"]][-N_TIME:]
        liga = past[-150:]
        jid = f"{code}-{m['date']}-{m['home']}"
        for mid, p in cands.items():
            if not (0.50 <= p <= 0.92):
                continue
            res = b.outcome(mid, m)
            if res is None:
                continue
            hist = [r for r in (b.outcome(mid, x) for x in casa + fora) if r is not None]
            lg = [r for r in (b.outcome(mid, x) for x in liga) if r is not None]
            okey = b.ODD_KEY.get(mid)
            out.append({
                "s": season, "lg": code, "j": jid, "mid": mid, "fam": b.market_family(mid), "p": p, "hit": bool(res),
                "ft": sum(hist) / len(hist) if len(hist) >= 8 else None,
                "fl": sum(lg) / len(lg) if len(lg) >= 50 else None,
                "odd": m["odds"].get(okey) if okey else None,
            })
    return out


def calibrar(rows):
    agg = defaultdict(lambda: [0, 0.0])
    for r in rows:
        if 0.55 <= r["p"] <= 0.80:
            agg[r["fam"]][0] += r["hit"]
            agg[r["fam"]][1] += r["p"]
    return {f: max(0.75, min(1.15, h / ps)) for f, (h, ps) in agg.items() if ps > 30}


def escolher(rows, calib, alvo=0.625, janela=(0.57, 0.70), filtro=None, top=None, chave_ordem=None, fams=None):
    """Uma dica por família por jogo (a linha mais perto do alvo), com filtros opcionais."""
    por_jogo = defaultdict(dict)
    for r in rows:
        if fams is not None and r["fam"] not in fams:
            continue
        pc = min(0.97, r["p"] * calib.get(r["fam"], 1.0))
        if not (janela[0] <= pc <= janela[1]):
            continue
        if filtro and not filtro(r, pc):
            continue
        d = por_jogo[r["j"]]
        s = -abs(pc - alvo)
        if r["fam"] not in d or s > d[r["fam"]][0]:
            d[r["fam"]] = (s, pc, r)
    sel = []
    for d in por_jogo.values():
        itens = list(d.values())
        if top:
            itens.sort(key=lambda t: chave_ordem(t[2], t[1]) if chave_ordem else t[1], reverse=True)
            itens = itens[:top]
        sel.extend((pc, r) for _, pc, r in itens)
    return sel


def placar(sel):
    n = len(sel)
    if not n:
        return "  0 dicas"
    ok = sum(r["hit"] for _, r in sel)
    oj = sum(1 / pc for pc, _ in sel) / n
    jogos = len({r["j"] for _, r in sel})
    return f"{n:6d} dicas {jogos:5d} jogos  acerto {ok / n:6.1%}  odd justa média {oj:4.2f}  " \
           f"lucro se a casa pagar a justa média: {(ok / n) * oj - 1:+.1%}"


def main():
    hoje = datetime.now(timezone.utc).date()
    seasons, results, _ = b.load_sources(None, hoje)
    cur, prev, prev2 = seasons
    rows = []
    for code in b.LEAGUES:
        recs = {s: [r for r in (b.match_record(x) for x in results[code][s]) if r] for s in seasons}
        refs_all = recs[cur] + recs[prev] + recs[prev2]
        for s in (prev2, prev, cur):
            rows += coletar(recs[s], refs_all, code, s)
        print("coletado", code, len(rows), flush=True)
    treino = [r for r in rows if r["s"] != cur]
    teste = [r for r in rows if r["s"] == cur]
    calib = calibrar(treino)
    print("calibração", {k: round(v, 3) for k, v in calib.items()})

    def bloco(nome, **kw):
        fams = kw.pop("fams_fn", None)
        fs = fams(treino) if fams else None
        print(f"\n== {nome}")
        print("  treino:", placar(escolher(treino, calib, fams=fs, **kw)))
        print("  TESTE :", placar(escolher(teste, calib, fams=fs, **kw)))

    def concordam(q, qt=None):
        qt = q if qt is None else qt
        return lambda r, pc: r["ft"] is not None and r["fl"] is not None and r["ft"] >= qt and r["fl"] >= q

    bloco("atual (alvo 62,5%)")
    for q in (0.60, 0.625, 0.65, 0.66, 0.68, 0.70):
        bloco(f"times e liga >= {q:.1%}", filtro=concordam(q))
    for q, qt in ((0.625, 0.70), (0.65, 0.75), (0.60, 0.70)):
        bloco(f"liga >= {q:.1%} e times >= {qt:.0%}", filtro=concordam(q, qt))
    for k in (2, 3, 4):
        bloco(f"times e liga >= 62,5%, só as {k} melhores do jogo", filtro=concordam(0.625), top=k,
              chave_ordem=lambda r, pc: pc + 0.5 * (r["ft"] or 0) + 0.5 * (r["fl"] or 0))
    for alvo in (0.60, 0.65):
        bloco(f"alvo {alvo:.0%} + times e liga >= 62,5%", alvo=alvo, janela=(alvo - 0.05, alvo + 0.07), filtro=concordam(0.625))

    for nome, f in (("times e liga >= 62,5%", concordam(0.625)), ("times e liga >= 65%", concordam(0.65))):
        st, se = escolher(treino, calib, filtro=f), escolher(teste, calib, filtro=f)
        print(f"\n== por família, regra {nome} (treino | teste)")
        for fam in sorted({r["fam"] for r in rows}):
            a_ = [x for x in st if x[1]["fam"] == fam]
            c = [x for x in se if x[1]["fam"] == fam]
            if a_ and c:
                print(f"  {fam:24s} {sum(r['hit'] for _, r in a_) / len(a_):6.1%} ({len(a_):5d}) | "
                      f"{sum(r['hit'] for _, r in c) / len(c):6.1%} ({len(c):5d})")
        print(f"== por liga, regra {nome} (treino | teste)")
        for lg in b.LEAGUES:
            a_ = [x for x in st if x[1]["lg"] == lg]
            c = [x for x in se if x[1]["lg"] == lg]
            if a_ and c:
                print(f"  {lg:5s} {sum(r['hit'] for _, r in a_) / len(a_):6.1%} ({len(a_):5d}) | "
                      f"{sum(r['hit'] for _, r in c) / len(c):6.1%} ({len(c):5d})")
        print(f"== por mês no teste, regra {nome}")
        mes = defaultdict(lambda: [0, 0])
        for _, r in se:
            k = r["j"].split("-")[1][:7] if False else r["j"].split("-", 1)[1][:7]
            mes[k][0] += r["hit"]; mes[k][1] += 1
        for k in sorted(mes):
            h, n = mes[k]
            print(f"  {k} {h / n:6.1%} ({n})")
        com = [x for x in se if x[1]["odd"]]
        if com:
            ok = sum(r["hit"] for _, r in com)
            lucro = sum((r["odd"] - 1) if r["hit"] else -1 for _, r in com)
            print(f"  com odd real no teste: {len(com)} dicas, acerto {ok / len(com):.1%}, retorno {lucro / len(com):+.1%}")
    Path("analise.json").write_text(json.dumps({"n": len(rows)}), "utf-8")


if __name__ == "__main__":
    main()
