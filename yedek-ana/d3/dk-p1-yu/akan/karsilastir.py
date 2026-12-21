#!/usr/bin/env python3
# 2.5.3 dk-p1: sabit saat (ajanın betikleri, ../<b>-<ağaç>-<tz>.json) ↔ akan saat (bu klasör) ve akan saatte ağaçlar arası fark.
# Kullanım: python3 -I karsilastir.py <tz-adı: UTC | Europe-Istanbul>
import json, sys, os, re
tz = sys.argv[1] if len(sys.argv) > 1 else "UTC"
AK = os.path.dirname(os.path.abspath(__file__)); SB = os.path.dirname(AK)
RASTGELE = re.compile(r"(trash|account|invoice|plan|stock|iline|entry|offset|cheque|pentry|item)[-:][0-9a-f-]{8,}")
def yukle(p):
    if not os.path.exists(p): return None
    s = open(p, encoding="utf-8").read()
    i = s.find("{")
    if i < 0: return {"_okunamadi": s[-300:]}
    try: return json.loads(s[i:])
    except Exception as e: return {"_okunamadi": f"{e} {s[-300:]}"}
def gez(x, y, yol, out):
    if yol.endswith(".tree"): return
    if isinstance(x, dict) and isinstance(y, dict):
        for k in sorted(set(x) | set(y), key=str): gez(x.get(k), y.get(k), f"{yol}.{k}", out)
    elif isinstance(x, list) and isinstance(y, list):
        if len(x) != len(y): out.append(f"  {yol}: uzunluk {len(x)} | {len(y)}")
        for i, (p, q) in enumerate(zip(x, y)): gez(p, q, f"{yol}[{i}]", out)
    else:
        a, b = RASTGELE.sub("<id>", json.dumps(x, ensure_ascii=False)), RASTGELE.sub("<id>", json.dumps(y, ensure_ascii=False))
        if a != b: out.append(f"  {yol}: {a[:150]} | {b[:150]}")
ADLAR = ["gecikmis", "kapsayan", "kapali", "hucre", "goc-yerli"]
print(f"=== SABİT ↔ AKAN ({tz}) ===")
for b in ADLAR:
    for ag in ("c030", "p1e", "a"):
        s, a = yukle(f"{SB}/{b}-{ag}-{tz}.json"), yukle(f"{AK}/{b}-{ag}-{tz}.json")
        if s is None or a is None: print(f"{b} {ag}: dosya yok (sabit {s is not None}, akan {a is not None})"); continue
        out = []; gez(s, a, "", out)
        print(f"{b} {ag}: {'AYNI' if not out else f'{len(out)} fark'}")
        for l in out[:40]: print(l)
        if len(out) > 40: print(f"  … {len(out) - 40} fark daha")
print(f"\n=== AKAN SAATTE AĞAÇLAR ARASI ({tz}) ===")
for b in ADLAR + ["kapsayan-k4202"]:
    for x, y in (("c030", "p1e"), ("p1e", "a")):
        p, q = yukle(f"{AK}/{b}-{x}-{tz}.json"), yukle(f"{AK}/{b}-{y}-{tz}.json")
        if p is None or q is None: print(f"{b} {x}↔{y}: dosya yok"); continue
        out = []; gez(p, q, "", out)
        print(f"{b} {x}↔{y}: {'AYNI' if not out else f'{len(out)} fark'}")
        for l in out[:40]: print(l)
        if len(out) > 40: print(f"  … {len(out) - 40} fark daha")
