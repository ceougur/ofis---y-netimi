#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Bakım 34: G3'te değişen RASTGELE senaryoların neden ayrımı (S-DKM2T3-1 = A — §46 Y34-3). Her rastgele s1 / ux18 senaryosunda R = yeni kâhinin S-DKM2-2 ile REDDETTİĞİ, eski kâhinin kabul ettiği adımlar;
B = R'nin kaydına başvuran sonraki adımlar (ör. silinen hareketin geri yüklenmesi — yeni kâhinde silinmediği için reddedilir). Eski kâhin R ∪ B ÇIKARILMIŞ senaryoyla koşulunca yeni kâhinin çıktısıyla —
R ∪ B'nin kendi `adim:` anahtarları dışında — bayt bayt (değer + etiket) aynı olmalı, ve R'nin her adımı türü + koşuluyla S-DKM2T3-1 sınıfında olmalı (elle Borç silme / azaltma ya da kart silme; adımdan
önce carinin etkin Değersiz toplamı > 0; eski kâhinde adımdan sonra bakiye < 0 ve < önceki). Çıktı: doğrulanan senaryolar (g3-sinif.py `--dogrulanmis` girdisi) + sayılar.
  python3 -I docs/kanit/2026-11-28/kc34-arac/g3-neden.py <eski cari klasörü> <yeni cari klasörü> <çıktı json>
"""
import importlib.util
import json
import os
import subprocess
import sys


def yukle(kok, ad):
    spec = importlib.util.spec_from_file_location(ad, os.path.join(kok, "model.py"))
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m


def main(argv):
    eski, yeni, cikti = argv[1], argv[2], argv[3]
    E, Y = yukle(eski, "k_eski_n"), yukle(yeni, "k_yeni_n")
    dogrulanan, sorunlu, toplam_r = [], [], 0
    for tur in ("s1", "ux18"):
        for t in range(1, 11):
            sen = json.loads(subprocess.run([sys.executable, "-I", os.path.join(yeni, "uretici.py"), "--tur", tur, "--tohum", str(t), "--islem", "120"], capture_output=True, check=True).stdout)
            A = sen["adimlar"]
            oe = E.Model(sen, 0, "2.5.0").kos()
            oy = Y.Model(sen, 0, "2.5.0").kos()
            if json.dumps(oe, sort_keys=True, ensure_ascii=False) == json.dumps(oy, sort_keys=True, ensure_ascii=False):
                continue
            de, dy = oe["denetimler"], oy["denetimler"]
            R = [a["id"] for a in A if (dy.get("adim:%s:neden" % a["id"]) or {}).get("b") == "S-DKM2-2" and (de.get("adim:%s:durum" % a["id"]) or {}).get("b") == "ok"]
            ok = bool(R)
            sinif_ = []
            for aid in R:
                i = next(j for j, a in enumerate(A) if a["id"] == aid)
                a = A[i]
                m0 = E.Model(dict(sen, adimlar=A[:i]), 0, "2.5.0")
                m0.kos()
                if a["islem"] in ("hareket_sil", "hareket_duzenle"):
                    h = m0.hareketler.get(a["hareket"])
                    tur_ok, c = bool(h and h["tur"] == "borc"), (h or {}).get("cari")
                elif a["islem"] == "kart_sil":
                    k = m0.kartlar.get(a["kart"])
                    tur_ok, c = bool(k and not k["mevcut"]), (k or {}).get("cari")
                else:
                    tur_ok, c = False, None
                SD = sum(x["tutar"] for x in m0.kapaticilar.values() if x["aktif"] and x["cari"] == c and x["tur"] == "degersiz") if c else 0
                B0 = m0.bakiye(c) if c in m0.cariler else 0
                m1 = E.Model(dict(sen, adimlar=A[:i + 1]), 0, "2.5.0")
                m1.kos()
                B1 = m1.bakiye(c) if c in m1.cariler else 0
                kosul = tur_ok and SD > 0 and B1 < 0 and B1 < B0
                sinif_.append("%s %s %s ΣD %d bakiye %d → %d %s" % (aid, a["islem"], a.get("hareket") or a.get("kart"), SD, B0, B1, "S-DKM2T3-1" if kosul else "SINIF DIŞI"))
                ok = ok and kosul
            ilk_ = {}
            for j, a in enumerate(A):
                if a["id"] in R:
                    ilk_.setdefault(a.get("hareket") or a.get("kart"), j)
            Bg = [a["id"] for j, a in enumerate(A) if a["id"] not in R and any((a.get("hareket") == k_ or a.get("kart") == k_) and j > j0 for k_, j0 in ilk_.items())]  # yalnız SONRAKİ adımlar
            cik = set(R) | set(Bg)
            oe2 = E.Model(dict(sen, adimlar=[a for a in A if a["id"] not in cik]), 0, "2.5.0").kos()
            d2 = oe2["denetimler"]
            haric = lambda k_: any(k_.startswith("adim:%s:" % x) for x in cik)  # noqa: E731
            fark = [k_ for k_ in sorted(set(d2) | set(dy)) if not haric(k_) and d2.get(k_) != dy.get(k_)]
            bel_fark = oe2["belirsiz"] != oy["belirsiz"]
            ok = ok and not fark and not bel_fark
            print("  %s: R = %s · bağımlı %s · eski kâhin (R ∪ bağımlı çıkarılmış) ↔ yeni: fark %d, belirsiz farkı %s · %s" % (
                sen["ad"], ",".join(R) or "YOK", ",".join(Bg) or "yok", len(fark), bel_fark, "DOĞRULANDI" if ok else "SORUNLU"))
            for x in sinif_:
                print("      " + x)
            for k_ in fark[:5]:
                print("      fark %s: %s ↔ %s" % (k_, json.dumps(d2.get(k_), ensure_ascii=False)[:120], json.dumps(dy.get(k_), ensure_ascii=False)[:120]))
            toplam_r += len(R)
            (dogrulanan if ok else sorunlu).append(sen["ad"])
    with open(cikti, "w", encoding="utf-8") as f:
        json.dump({"dogrulanan": dogrulanan, "sorunlu": sorunlu}, f, ensure_ascii=False, indent=1)
    print("değişen rastgele senaryo %d · doğrulanan %d · sorunlu %d · S-DKM2T3-1 reddi %d adım" % (len(dogrulanan) + len(sorunlu), len(dogrulanan), len(sorunlu), toplam_r))
    print("# tests %d" % (len(dogrulanan) + len(sorunlu)))
    print("# pass %d" % len(dogrulanan))
    print("# fail %d" % len(sorunlu))
    return 0 if not sorunlu else 1


if __name__ == "__main__":
    sys.exit(main(sys.argv))
