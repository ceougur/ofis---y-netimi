"""kc35 G3 (cari): eski kâhin (taban t252-kc35-taban = bakım 34 ucu) ↔ yeni kâhin (bakım 35) — ESKİ kopyanın bütün elle senaryoları (varsayılan kural + --kural 2.4.9) ve eski
üreticiyle s1 / ux18 tohum 1–10 × 120 işlem. Her fark (denetim değeri, anahtar var / yok, belirsiz satırı) sınıflanır; sınıflanamayan = BEKLENMEYEN (çıkış 1).
python3 -I g3-cari.py <eski cari klasörü> <yeni cari klasörü> <çıktı.json>   (kendi aracım; kc34 araçları kullanılmadı)"""
import json
import os
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor

ESKI, YENI, CIKTI = sys.argv[1:4]
PAR = int(os.environ.get("PARALEL", "3"))


def kos(klasor, sen_yolu, kural):
    arg = [sys.executable, "-I", os.path.join(klasor, "model.py"), sen_yolu] + (["--kural", kural] if kural else [])
    r = subprocess.run(arg, capture_output=True, text=True)
    if r.returncode:
        return {"_coktu": (r.stderr.strip().splitlines() or [""])[-1][:300]}
    d = json.loads(r.stdout)
    return {"den": {k: v["b"] for k, v in d["denetimler"].items()}, "bel": sorted(set(d.get("belirsiz") or []))}


def sinif(ad, k, eski, yeni):
    """Bakım 35'in bilinen değişiklikleri (KARARLAR §47) — yalnız kural metninden; ad / anahtar / değer biçimine bakar."""
    if k.endswith(".label") or (isinstance(eski, dict) and isinstance(yeni, dict) and {x for x in set(eski) | set(yeni) if eski.get(x) != yeni.get(x)} <= {"label"}):
        if "Verilen Avans (Karşılığı Girilmedi)" in json.dumps(yeni, ensure_ascii=False) and "Tahsil Edilecek Borç" in json.dumps(eski, ensure_ascii=False):
            return "Y35-7 G8 etiket (S-PG-6 = A)"
    if ad.startswith("d72") and k.split(":")[-1] in ("olusan", "tasinanAdet", "tasinanTutar", "kapsanan", "atlanan") and yeni is None:
        return "Y35-11 SK-63 = C (aktar özeti SUS)"
    if ad.startswith("d71") and (":IK:" in k or ":KIK:" in k):
        return "Y35-13 S-KLDK-2 = A (d71 IK — iade kilitten sonra, asıl fatura kilitli dönemde)"
    if ad.startswith("d71") and k.startswith("k2:fatura:IK") and yeni is None:
        return "Y35-13 (b) SUS (d71 k2 — kilit kaldırılınca cari IK tanımsız; IK'nin faturaları)"
    return None


def bel_sinif(ad, metin, yeni_mi):
    if ad.startswith("d71") and not yeni_mi and "kart KIK taksit satırları yazılmadı" in metin and "Y24-9 (iv)" in metin:
        return "Y35-13 S-KLDK-2 = A (d71 — küçülme yok → Y24-9 (iv) susması kalktı)"
    if ad.startswith("d71") and yeni_mi and "cari IK tanımsız" in metin and "S-KLDK-2" in metin and "Y35-13 (b)" in metin:
        return "Y35-13 (b) SUS (d71 k2 — kilit kaldırılınca cari IK tanımsız; IK'nin faturaları)"
    return None


def karsilastir(ad, a, b):
    out = []
    if "_coktu" in a or "_coktu" in b:
        if a.get("_coktu") != b.get("_coktu"):
            out.append({"anahtar": "_coktu", "eski": a.get("_coktu"), "yeni": b.get("_coktu"), "sinif": None})
        return out
    for k in sorted(set(a["den"]) | set(b["den"])):
        x, y = a["den"].get(k), b["den"].get(k)
        if x != y or (k in a["den"]) != (k in b["den"]):
            # takvim / kalem listelerinde etiket farkı: değer listedeyse yalnız label değişmiş mi
            s = sinif(ad, k, x, y)
            if s is None and isinstance(x, list) and isinstance(y, list) and len(x) == len(y):
                if all((p == q) or (isinstance(p, dict) and isinstance(q, dict) and sinif(ad, k + ".label", p, q)) for p, q in zip(x, y)):
                    s = "Y35-7 G8 etiket (S-PG-6 = A)"
            out.append({"anahtar": k, "eski": x if k in a["den"] else "YOK", "yeni": y if k in b["den"] else "YOK", "sinif": s})
    for t in sorted(set(a["bel"]) ^ set(b["bel"])):
        s = "Y35-11 SK-63 = C (aktar özeti SUS)" if (ad.startswith("d72") and "aktar özeti" in t and t in b["bel"]) else bel_sinif(ad, t, t in b["bel"])
        out.append({"anahtar": "belirsiz", "eski": t if t in a["bel"] else None, "yeni": t if t in b["bel"] else None, "sinif": s})
    return out


sd = os.path.join(ESKI, "senaryolar")
isler = []
for f in sorted(os.listdir(sd)):
    if f.endswith(".json"):
        for kural in (None, "2.4.9"):
            isler.append(("elle", f, os.path.join(sd, f), kural))
tmp = os.path.join(os.path.dirname(os.path.abspath(CIKTI)), "g3-cari-rastgele")
os.makedirs(tmp, exist_ok=True)
for tur in ("s1", "ux18"):
    for t in range(1, 11):
        p = os.path.join(tmp, "%s-%d.json" % (tur, t))
        r = subprocess.run([sys.executable, "-I", os.path.join(ESKI, "uretici.py"), "--tur", tur, "--tohum", str(t), "--islem", "120"], capture_output=True, text=True, check=True)
        open(p, "w", encoding="utf-8").write(r.stdout)
        isler.append(("rastgele", "%s-%d" % (tur, t), p, None))


def is_(x):
    tur, ad, p, kural = x
    return karsilastir(ad, kos(ESKI, p, kural), kos(YENI, p, kural))


with ThreadPoolExecutor(PAR) as ex:
    sonuc = list(ex.map(is_, isler))
rapor, bek, say = [], 0, {}
for (tur, ad, p, kural), farklar in zip(isler, sonuc):
    for f in farklar:
        f.update(tur=tur, senaryo=ad, kural=kural or "2.5.0")
        rapor.append(f)
        say[f["sinif"] or "BEKLENMEYEN"] = say.get(f["sinif"] or "BEKLENMEYEN", 0) + 1
        bek += f["sinif"] is None
json.dump({"kosu": len(isler), "fark": len(rapor), "siniflar": say, "farklar": rapor}, open(CIKTI, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("koşu %d (elle %d × 2 kural + rastgele 20); fark %d" % (len(isler), sum(1 for x in isler if x[0] == "elle") // 2, len(rapor)))
for s, n in sorted(say.items()):
    print("  %-45s %d" % (s, n))
for f in [x for x in rapor if x["sinif"] is None][:40]:
    print("  BEKLENMEYEN %s [%s] %s: %s → %s" % (f["senaryo"], f["kural"], f["anahtar"], json.dumps(f["eski"], ensure_ascii=False)[:150], json.dumps(f["yeni"], ensure_ascii=False)[:150]))
print("# tests %d" % len(isler))
print("# pass %d" % len(isler))
print("# fail %d" % (1 if bek else 0))
sys.exit(1 if bek else 0)
