"""G3 (kc36): yeni muhasebe kâhini ↔ taban (t252-kc36-taban) beklenen dosyaları, senaryo senaryo. Her fark, önceden yazılmış BEKLENEN listesindeki kurala (README bakım 16) bağlanır;
bağlanamayan fark / yeni olmayan beklenmeyen senaryo / hata = BEKLENMEYEN. python3 -I -B g3denetle.py <yeni kâhin dizini (beklenen/ tabandan kopya)>"""
import json
import os
import re
import sys
import time

D = sys.argv[1]
sys.path.insert(0, D)
import uret_beklenen as U  # noqa: E402

TUM = r".*"
BEKLENEN = {   # senaryo → (kural, izinli anahtar deseni)
    "s04-gider-yansitma-stopaj-devir": ("İ16-1 (senaryo değişti: RET denemesi + Mayıs mahsubu + yeniden devir; beklentiler elle)", TUM),
    "s130-kd-esmm-defter-turu-devir": ("İ16-1 (senaryo değişti: RET denemesi + Kasım mahsubu + yeniden devir; beklentiler elle)", TUM),
    "s45-m2-devirde-gecikmis-ayni": ("İ16-11 (kısmi düşüşte çakışma RET; senaryoya düzeltilmiş ikinci Yenile eklendi)", TUM),
    "s28-devri-yenile-kg7": ("İ16-11 (red kaydına cakismalar ek alanı)", r"^/dallar/A/redler$"),
    "s137d-kd2-mahsup-kilit-K-iken-yazildi": ("İ16-13 (alış yönü kesilen; g2 / g3 gecikmiş İ16-13-gecikmis susmasında; ak eklendi)",
                                              r"^/dallar/A/(raporlar/(ak|g2/.*|g3/.*)|susmalar)$"),
    "rastgele-7": ("İ16-7 (KG-6 A bekleyen POS iki satır: 108.POS1 borç ve alacak eşit artar, bakiye aynı)",
                   r"^/dallar/A/raporlar/mz_yeni/(ana/108|satirlar/108\.POS1|toplam)/(borc|alacak)$"),
}
YENI = {"s163-b16-kdv-mahsupsuz-aralik-devir", "s164-b16-kdv-onceki-yil-bilgi", "s165-b16-kdv-sirayla-mahsup", "s166-b16-stok-deger-devir",
        "s167-b16-pos-devir-iki-satir", "s168-b16-eslestirme-590-devir", "s169-b16-kural-farki-fazla-fis", "s170a-b16-excel-eski-kural-kilit",
        "s170b-b16-excel-yeni-kural-kilit", "s171-b16-yenile-tahsilat-cakismasi", "s172-b16-mahsup-alis-yonu-kilit", "s173-b16-taksitli-fatura-iadesi-kilit"}


def duz(x, yol=""):
    if isinstance(x, dict):
        for k, v in x.items():
            yield from duz(v, f"{yol}/{k}")
    elif isinstance(x, list):
        yield yol, json.dumps(x, ensure_ascii=False, sort_keys=True)
    else:
        yield yol, x


t0 = time.time()
n = 0
beklenmeyen = []
gorulen = set()
for s in U.tum_senaryolar():
    n += 1
    ad = s["ad"]
    try:
        yeni = json.loads(U.metin(U.beklenen(s)))
    except Exception as e:  # noqa: BLE001
        beklenmeyen.append(f"HATA {ad}: {type(e).__name__}: {str(e)[:300]}")
        continue
    yol = os.path.join(U.BEK, ad + ".json")
    if not os.path.exists(yol):
        print(f"YENİ {ad}" + ("" if ad in YENI else "  ← BEKLENMEYEN"))
        if ad not in YENI:
            beklenmeyen.append(f"beklenmeyen yeni senaryo {ad}")
        gorulen.add(ad)
        continue
    eski = json.load(open(yol, encoding="utf-8"))
    if eski == yeni:
        continue
    gorulen.add(ad)
    a, b = dict(duz(eski)), dict(duz(yeni))
    df = [k for k in sorted(set(a) | set(b)) if a.get(k) != b.get(k)]
    kural, desen = BEKLENEN.get(ad, (None, None))
    print(f"FARK {ad}: {len(df)} anahtar — {kural or 'BEKLENMEYEN SENARYO'}")
    for k in df:
        ok = desen is not None and re.match(desen, k)
        print(f"   {'' if ok else 'BEKLENMEYEN '}{k}: {str(a.get(k))[:140]} -> {str(b.get(k))[:140]}")
        if not ok:
            beklenmeyen.append(f"{ad} {k}")
for ad in sorted((set(BEKLENEN) | YENI) - gorulen):
    beklenmeyen.append(f"beklenen fark görülmedi: {ad}")
print(f"senaryo {n}, farklı / yeni {len(gorulen)}, süre {time.time() - t0:.0f} sn")
for x in beklenmeyen:
    print("BEKLENMEYEN:", x)
print(f"# tests {n}\n# pass {n - len(beklenmeyen)}\n# fail {len(beklenmeyen)}\n# skipped 0")
sys.exit(1 if beklenmeyen else 0)
