"""kc35 (§47 Y35-7, G8): eski elle tablolarda Tedarikçi / Diğer carinin ÖDEME hareketinin takvim kalemi etiketi "Tahsil Edilecek Borç" → "Verilen Avans (Karşılığı Girilmedi)".
Kâhin koşulmadan, yalnız senaryonun kendi adımlarından (ödeme adımı + carinin türü). Değişen dosya / anahtarları yazar. Biçim: dosyanın kendi girintisi korunur (1 ya da satır düzeni)."""
import glob
import json
import os
import re
import sys

ESKI, YENI = "Tahsil Edilecek Borç", "Verilen Avans (Karşılığı Girilmedi)"
for p in sorted(glob.glob(os.path.join(sys.argv[1], "*.json"))):
    ham = open(p, encoding="utf-8").read()
    d = json.loads(ham)
    tur = {}
    odeme_cari = {}
    for a in d["adimlar"]:
        if a["islem"] == "cari_ac":
            tur[a["ad"]] = a.get("tur", "musteri")
        elif a["islem"] == "odeme":
            odeme_cari[a["id"]] = a["cari"]
    degisen = []
    for k, v in d.get("elleBeklenen", {}).items():
        m = re.match(r"^[^:]+:takvim:hareket:(.+)$", k)
        if m and isinstance(v, dict) and v.get("label") == ESKI and m.group(1) in odeme_cari and tur.get(odeme_cari[m.group(1)]) in ("tedarikci", "diger"):
            degisen.append(k)
    if not degisen:
        continue
    yeni = ham
    for k in degisen:
        # anahtarın değer nesnesindeki etiketi (aynı satırda ya da girintili) değiştir — anahtarın değeri ile sınırlı
        i = yeni.index('"%s":' % k)
        j = yeni.index("}", i)
        parca = yeni[i:j]
        assert parca.count(ESKI) == 1, (p, k)
        yeni = yeni[:i] + parca.replace(ESKI, YENI) + yeni[j:]
    assert json.loads(yeni)["elleBeklenen"] == {k: (dict(v, label=YENI) if k in degisen else v) for k, v in d["elleBeklenen"].items()}
    open(p, "w", encoding="utf-8").write(yeni)
    print(os.path.basename(p), len(degisen), " ".join(degisen))
