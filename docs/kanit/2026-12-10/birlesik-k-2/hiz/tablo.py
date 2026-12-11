import json, sys, os
# Kullanım: tablo.py <etiket> <TZE> — oncesi / eski / yeni JSON'larını yan yana yazar.
B = "/root/destek-ortam/birlesik-k/hiz"
et, tze = sys.argv[1], sys.argv[2]
d = {}
for k in ("oncesi", "eski", "yeni"):
    p = f"{B}/hiz-{et}-{k}-{tze}.json"
    d[k] = json.load(open(p)) if os.path.exists(p) else {"olcum": {}}
print(f"### {et} ({tze}) — yük başta oncesi {d['oncesi'].get('load')} · eski {d['eski'].get('load')} · yeni {d['yeni'].get('load')}; sonda {d['oncesi'].get('loadEnd')} · {d['eski'].get('loadEnd')} · {d['yeni'].get('loadEnd')}")
print("| ölçüm | s7-öncesi ms | taban ms | sen ms | sen − taban % | sen − öncesi % | döngü en çok ö / t / s | yanıt (ö = t = s) |")
print("|---|---|---|---|---|---|---|---|")
keys = list(d["yeni"]["olcum"].keys() or d["eski"]["olcum"].keys())
for key in keys:
    row = [d[k]["olcum"].get(key, {}) for k in ("oncesi", "eski", "yeni")]
    ms = [r.get("medyan", (r.get("ms") or [None])[0]) for r in row]
    def pct(a, b):
        return "—" if not a or b is None else f"{round((b - a) * 100 / a):+d}"
    oz = [r.get("ozet") or ("|".join(r.get("denetim", [])) if r.get("denetim") else None) for r in row]
    same = "—" if not any(oz) else ("AYNI" if len(set(oz)) == 1 else "FARKLI " + " / ".join(str(x)[:16] for x in oz))
    extra = ""
    if "kapiYolu" in row[2]:
        extra = f" (kapı {row[0].get('kapiYolu')}/{row[1].get('kapiYolu')}/{row[2].get('kapiYolu')} · {row[0].get('kapiMs')}/{row[1].get('kapiMs')}/{row[2].get('kapiMs')} ms)"
    loops = "/".join(str(r.get("donguEnCok", "")) for r in row)
    print(f"| {key}{extra} | {ms[0]} | {ms[1]} | {ms[2]} | {pct(ms[1], ms[2])} | {pct(ms[0], ms[2])} | {loops} | {same} |")
lists = [d[k]["olcum"].get("kilitli-integrityRun", {}).get("denetim") for k in ("oncesi", "eski", "yeni")]
print()
print(f"Kilitli denetim listesi (kod:ok, sıralı): öncesi {len(lists[0] or [])} · taban {len(lists[1] or [])} · sen {len(lists[2] or [])} · sen = öncesi: {lists[0] == lists[2]} · taban = öncesi: {lists[0] == lists[1]}")
if lists[0] != lists[2]:
    print("  yalnız öncesinde:", sorted(set(lists[0] or []) - set(lists[2] or [])), "yalnız sende:", sorted(set(lists[2] or []) - set(lists[0] or [])))
ml = [d[k]["olcum"].get("kilitli-mutabakat", {}).get("denetim") for k in ("oncesi", "eski", "yeni")]
print(f"Kilitli Mutabakat API denetim listesi: sen = öncesi: {ml[0] == ml[2]} · başarısız öncesi {d['oncesi']['olcum'].get('kilitli-mutabakat', {}).get('basarisiz')} · sen {d['yeni']['olcum'].get('kilitli-mutabakat', {}).get('basarisiz')}")
