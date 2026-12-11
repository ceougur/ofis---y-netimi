# D4a TUR 12 — İş 7 hız tablosu: python3 -I hiz-tablo.py  (hiz12-<kip>-<eski|yeni>-<TZ>.json)
import json, os
D = "/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/k252-a12/hiz/out"
rows = {}
for kip in ("sifirla-devirsiz", "devirli"):
    for tz in ("UTC", "Europe-Istanbul"):
        for et in ("eski", "yeni"):
            f = f"{D}/a12hiz-{kip}-{et}-{tz}.json"
            if not os.path.exists(f):
                print("EKSİK", f); continue
            d = json.load(open(f))
            for tag, v in d["olcum"].items():
                rows.setdefault((tz, tag), {})[et] = v
            rows.setdefault((tz, f"{kip}:yük"), {})[et] = {"ms": [d.get("load", "")], "medyan": d.get("loadEnd", ""), "status": "", "ozet": ""}
print("| TZ | yol | eski (taban) ms 3 çağrı · medyan · döngü en çok · özet / durum | yeni ms 3 çağrı · medyan · döngü en çok · özet / durum | medyan farkı |")
print("|---|---|---|---|---|")
for (tz, tag), v in rows.items():
    def cell(x):
        if not x: return "—"
        extra = x.get("ozet") or " ".join(str(x.get(k, "")) for k in ("kod", "kilit", "vat") if x.get(k) not in (None, ""))
        return f"{' / '.join(map(str, x.get('ms', [])))} · {x.get('medyan', '')} · {x.get('donguEnCok', '')} · {x.get('status', '')} {extra}".strip()
    a, b = v.get("eski"), v.get("yeni")
    fark = ""
    try:
        ma = a.get("medyan") if a.get("medyan") not in (None, "") else a["ms"][0]
        mb = b.get("medyan") if b.get("medyan") not in (None, "") else b["ms"][0]
        fark = f"{(mb - ma) / ma * 100:+.1f}%" if isinstance(ma, (int, float)) and ma else ""
    except Exception:
        pass
    print(f"| {tz} | {tag} | {cell(a)} | {cell(b)} | {fark} |")
