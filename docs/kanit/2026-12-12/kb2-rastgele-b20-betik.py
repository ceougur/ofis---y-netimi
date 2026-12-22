"""Bakım 20 §7 rastgele bölümü: B20 tohumlarını (düşük yoğunluk) koşar — tohum başına olay / işlem sayısı ve süre; adımlı (devir geçer) ve adımsız (devir durur).
Kullanım: python3 -I -B rastgele_b20.py <kâhin klasörü>"""
import sys, time
sys.path.insert(0, sys.argv[1])
import model as M, uretici as U

n = gecen = 0
for t in U.B20_TOHUMLAR:
    t0 = time.monotonic()
    s = U.uret(t, yogunluk=1)
    islem = sum(1 for x in s["olaylar"] if x["tur"] != "rapor")
    r = M.kos(s)
    r2 = M.kos(U.devirsiz(s))
    sure = time.monotonic() - t0
    ok = (not r["redler"] and not r2["redler"] and M.tumu_tuttu(r["degismezler"]) and M.tumu_tuttu(r["devirler"][0]["degismezler"])
          and r["raporlar"]["bil_yeni"]["aktif"] == r2["raporlar"]["bil_yeni"]["aktif"] and r["raporlar"]["gec_son"] == r2["raporlar"]["gec_son"])
    n += 1
    gecen += ok
    print(f"tohum {t} adımlı: {len(s['olaylar'])} olay ({islem} işlem, rapor hariç), devirli + devirsiz koşu {sure:.1f} sn — {'GEÇTİ' if ok else 'KALDI'}")
    t0 = time.monotonic()
    s = U.uret(t, yogunluk=1, adimsiz=True)
    k = next(i for i, x in enumerate(s["olaylar"]) if x["tur"] == "devir")
    s["olaylar"] = s["olaylar"][:k + 1]
    r = M.kos(s)
    red = [(x["kod"], x.get("aylar")) for x in r["redler"]]
    ok = red == [("DEVIR_KDV_MAHSUBU", ["2026-12"])]
    n += 1
    gecen += ok
    print(f"tohum {t} adımsız: {len(s['olaylar'])} olay (devire kadar), {time.monotonic() - t0:.1f} sn — ret {red} — {'GEÇTİ' if ok else 'KALDI'}")
print(f"# tests {n}")
print(f"# pass {gecen}")
print(f"# fail {n - gecen}")
sys.exit(0 if gecen == n else 1)
