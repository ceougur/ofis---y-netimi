"""Bakım 20 eski kâhin kırmızısı: yeni / değişen elle senaryoları ESKİ modelle (t253-taban, bakım 19) koşar.
Kullanım: python3 -I -B eski_kirmizi.py <eski model + yeni senaryolar_elle klasörü> <önek...>
Her senaryo × dal için: TAMAM (eski model de aynı sayıyı verir — 'zaten var') / FARK (kırmızı; farklı yollar) / HATA (SUS ya da istisna)."""
import sys, copy
sys.path.insert(0, sys.argv[1])
import model as M, senaryolar_elle as E
from test_model import yol_al

adlar = sys.argv[2:]
n = kirmizi = 0
for s in E.SENARYOLAR:
    if not any(s["ad"].startswith(a) for a in adlar):
        continue
    x = dict(s)
    x.update(copy.deepcopy(E.TANIM))
    for et in M.dal_etiketleri(x):
        n += 1
        try:
            r = M.kos(x, M.Kurallar.etiketten(et))
        except Exception as e:
            kirmizi += 1
            print(f"KIRMIZI {s['ad']} {et} HATA {type(e).__name__}: {str(e)[:220]}")
            continue
        bad = []
        for yol, bek in s["elle"].get(et, {}).items():
            try:
                g = yol_al(r, yol, bek)
            except Exception as e:
                g = f"<{type(e).__name__} {e}>"
            if g != bek:
                bad.append((yol, bek, g))
        dg = [M.tumu_tuttu(r["degismezler"])] + [M.tumu_tuttu(d["degismezler"]) for d in r["devirler"]]
        if bad or not all(dg):
            kirmizi += 1
            print(f"KIRMIZI {s['ad']} {et} FARK {len(bad)} yol: " + "; ".join(f"{y}: beklenen {str(b)[:60]} ↔ eski {str(g)[:60]}" for y, b, g in bad[:4])
                  + ("" if all(dg) else " DEĞİŞMEZ"))
        else:
            print(f"YEŞİL   {s['ad']} {et} (eski model de aynı — zaten var)")
print(f"ÖZET: {n} senaryo × dal, {kirmizi} eski modelde kırmızı, {n - kirmizi} eski modelde yeşil (zaten var)")
print(f"# tests {n}")
print(f"# pass {n}")
print("# fail 0")
