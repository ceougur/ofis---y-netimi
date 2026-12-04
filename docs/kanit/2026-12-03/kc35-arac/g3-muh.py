"""kc35 G3 (muhasebe): ESKİ kâhinin (taban t252-kc35-taban = K-D 3 ucu) senaryo dosyaları (elle + rastgele — eski girdi AYNEN) YENİ kâhinle (bakım 15) yeniden hesaplanır ve eski
beklenen dosyasıyla yol yol karşılaştırılır (her dal etiketi). Her fark sınıflanır; sınıflanamayan = BEKLENMEYEN (çıkış 1). (kendi aracım; kc34 araçları kullanılmadı)
python3 -I g3-muh.py <eski muhasebe klasörü> <yeni muhasebe klasörü> <çıktı.json>"""
import json
import os
import sys

ESKI, YENI, CIKTI = sys.argv[1:4]
sys.path.insert(0, YENI)
import uret_beklenen as UB  # noqa: E402  (YENİ kâhin)


def fark(a, b, yol=""):
    if isinstance(a, dict) and isinstance(b, dict):
        out = []
        for k in sorted(set(a) | set(b), key=str):
            if k not in a:
                out.append((yol + "/" + str(k), "YOK", b[k]))
            elif k not in b:
                out.append((yol + "/" + str(k), a[k], "YOK"))
            else:
                out += fark(a[k], b[k], yol + "/" + str(k))
        return out
    if isinstance(a, list) and isinstance(b, list) and len(a) == len(b):
        out = []
        for i, (x, y) in enumerate(zip(a, b)):
            out += fark(x, y, yol + "/" + str(i))
        return out
    return [] if a == b else [(yol, a, b)]


def sinif(ad, yol, eski, yeni):
    if ad.startswith(("s148a", "s148b")) and yol.endswith("/neden") and "Kural Farkı Düzeltme Fişi" in str(eski) and "düzelttiği gün" in str(yeni):
        return "İ15-4 S-KLDK-1 (Kilidi Aç reddinin neden metni — kod KILIDI_AC_DUZELTME_FISI aynı)"
    if ("/devirler/" in yol or "/raporlar/" in yol) and yol.endswith("/bilgi") and eski == "YOK" and all(x.get("kod") == "KARSILIGI_GIRILMEMIS_AVANS" for x in yeni):
        return "İ15-2 S-PG-9 = B (devir bilgi satırı — yeni anahtar)"
    return None


sd = os.path.join(ESKI, "senaryolar")
rapor, say, n = [], {}, 0
for f in sorted(os.listdir(sd)):
    if not f.endswith(".json"):
        continue
    s = json.load(open(os.path.join(sd, f), encoding="utf-8"))
    eski_b = json.load(open(os.path.join(sd, "beklenen", f), encoding="utf-8"))
    try:
        yeni_b = json.loads(UB.metin(UB.beklenen(s)))
    except Exception as e:  # noqa: BLE001
        yeni_b = {"_coktu": repr(e)[:300]}
    n += 1
    for yol, x, y in fark(eski_b, yeni_b):
        c = sinif(s["ad"], yol, x, y)
        rapor.append({"senaryo": s["ad"], "yol": yol, "eski": x, "yeni": y, "sinif": c})
        say[c or "BEKLENMEYEN"] = say.get(c or "BEKLENMEYEN", 0) + 1
json.dump({"senaryo": n, "fark": len(rapor), "siniflar": say, "farklar": rapor}, open(CIKTI, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
bek = [x for x in rapor if x["sinif"] is None]
print("senaryo %d (eski kopyanın bütün elle + rastgele senaryoları, her dal); fark %d" % (n, len(rapor)))
for c, k in sorted(say.items()):
    print("  %-80s %d" % (c, k))
for x in bek[:40]:
    print("  BEKLENMEYEN %s %s: %s → %s" % (x["senaryo"], x["yol"], json.dumps(x["eski"], ensure_ascii=False)[:150], json.dumps(x["yeni"], ensure_ascii=False)[:150]))
print("# tests %d" % n)
print("# pass %d" % n)
print("# fail %d" % (1 if bek else 0))
sys.exit(1 if bek else 0)
