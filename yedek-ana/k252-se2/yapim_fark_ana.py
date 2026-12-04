"""2.5.2 ana oturum (04.12) — cari YAPIM AŞAMASI listesi fark dökümü (BM-SE2-1 (1): 'ana oturumun betiğiyle'; ajanın yapim_fark.py'si KULLANILMAZ).
Kullanım: python3 -I yapim_fark_ana.py <eski.json> <yeni.json>
Anahtar: (senaryo, anahtar). Değer: (beklenen, program). Ayrıca: paket / sınıf / not değişimi, 'AYRIŞTIRILMADI' sayısı, paket dağılımı."""
import json, sys, collections

def oku(yol):
    with open(yol, encoding="utf-8") as f:
        d = json.load(f)
    k = d["kayitlar"]
    m = {}
    for x in k:
        a = (x["senaryo"], x["anahtar"])
        if a in m:
            print(f"UYARI: yinelenen anahtar {a} ({yol})")
        m[a] = x
    return d, m

ed, e = oku(sys.argv[1])
yd, y = oku(sys.argv[2])
deger = lambda x: (json.dumps(x.get("beklenen"), ensure_ascii=False, sort_keys=True), json.dumps(x.get("program"), ensure_ascii=False, sort_keys=True))
yeni = sorted(a for a in y if a not in e)
kap = sorted(a for a in e if a not in y)
ortak = sorted(a for a in y if a in e)
deg = [a for a in ortak if deger(e[a]) != deger(y[a])]
pak = [a for a in ortak if e[a].get("paket") != y[a].get("paket")]
sin = [a for a in ortak if e[a].get("sinif") != y[a].get("sinif")]
aynen = [a for a in ortak if e[a] == y[a]]
print(f"ESKİ {len(e)} kayıt · YENİ {len(y)} kayıt")
print("eski paketler:", dict(sorted(collections.Counter(x.get("paket") for x in e.values()).items(), key=lambda t: str(t[0]))))
print("yeni paketler:", dict(sorted(collections.Counter(x.get("paket") for x in y.values()).items(), key=lambda t: str(t[0]))))
ayr = [a for a in y if "AYRIŞTIRILMADI" in json.dumps(y[a], ensure_ascii=False)]
print(f"FARK: yeni {len(yeni)} · kapanan {len(kap)} · değeri değişen {len(deg)} · paketi değişen {len(pak)} · sınıfı değişen {len(sin)} · aynen {len(aynen)} · AYRIŞTIRILMADI (yeni listede) {len(ayr)}")
print("yeni kayıtların paketleri:", dict(collections.Counter(y[a].get("paket") for a in yeni)))
print("kapananların paketleri:", dict(collections.Counter(e[a].get("paket") for a in kap)))
print("yeni kayıtların senaryo önekleri:", dict(collections.Counter(a[0].split("-")[0] for a in yeni)))
def kisa(x, n=110):
    b, p = deger(x)
    return f"kâhin {b[:n]} / program {p[:n]}"
print("\n== KAPANAN (hepsi)")
for a in kap:
    print(f"  − {a[0]} | {a[1]} | {kisa(e[a])} | paket {e[a].get('paket')}")
print("\n== DEĞERİ DEĞİŞEN (hepsi)")
for a in deg:
    print(f"  ~ {a[0]} | {a[1]} | ÖNCE {kisa(e[a], 80)} → SONRA {kisa(y[a], 80)} | paket {e[a].get('paket')} → {y[a].get('paket')}")
print("\n== PAKETİ DEĞİŞEN (değeri aynı)")
for a in sorted(set(pak) - set(deg)):
    print(f"  ≠ {a[0]} | {a[1]} | {e[a].get('paket')} → {y[a].get('paket')}")
print("\n== YENİ (hepsi; paket + sınıf)")
for a in yeni:
    print(f"  + {a[0]} | {a[1]} | {kisa(y[a], 70)} | paket {y[a].get('paket')} | sınıf {str(y[a].get('sinif'))[:60]}")
