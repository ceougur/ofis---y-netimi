"""G3 dökümü: verilen cari modeliyle bütün senaryoları mutant 0'da koşar; {senaryo: {"d": {anahtar: b}, "bel": [...] }} yazar.
Kullanım: python3 -I g3dump.py <model klasörü> <senaryo klasörü> <çıktı.json>"""
import sys, json, os, glob
sys.path.insert(0, sys.argv[1])
import model as M

out = {}
for yol in sorted(glob.glob(os.path.join(sys.argv[2], "*.json"))):
    ad = os.path.basename(yol)
    sen = json.load(open(yol, encoding="utf-8"))
    try:
        r = M.Model(sen, 0, "2.5.0").kos()
        out[ad] = {"d": {k: v.get("b") for k, v in r["denetimler"].items()}, "bel": r["belirsiz"]}
    except BaseException as e:
        out[ad] = {"hata": repr(e)[:300]}
json.dump(out, open(sys.argv[3], "w", encoding="utf-8"), ensure_ascii=False, default=str)
print("senaryo", len(out))
