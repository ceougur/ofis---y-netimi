#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Bakım 32 G3 (bakım 31 + 32 birlikte): eski kâhin (taban t251-m2-taban, ayrı kopya) ↔ yeni kâhin. Eski kopyanın BÜTÜN elle senaryoları + rastgele s1 / ux18 tohum 1–10 × 120 (eski ve yeni üreticinin dizisi aynı mı) —
2.5.0'da değişen / kalkan / yeni denetim (b ya da etiket), belirsiz farkı; eski kurallar (2.4.9 / 2.4.6 / 2.4.5; /1 /2 için 2.4.4) çıktı bayt bayt.
  python3 -I docs/kanit/2026-11-27/kc32-arac/g3.py <eski cari klasörü> <yeni cari klasörü>
"""
import importlib.util
import json
import os
import subprocess
import sys


def yukle_model(kok, ad):
    spec = importlib.util.spec_from_file_location(ad, os.path.join(kok, "model.py"))
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m


def kos(M, sen, kural):
    try:
        return json.dumps(M.Model(sen, 0, kural).kos(), ensure_ascii=False, sort_keys=True)
    except BaseException as e:  # noqa: BLE001
        return "HATA %r" % (e,)


def main(argv):
    eski_k, yeni_k = argv[1], argv[2]
    E, Y = yukle_model(eski_k, "kahin_eski32"), yukle_model(yeni_k, "kahin_yeni32")
    sen = []
    d = os.path.join(eski_k, "senaryolar")
    for f in sorted(os.listdir(d)):
        if f.endswith(".json"):
            with open(os.path.join(d, f), encoding="utf-8") as g:
                sen.append((f[:-5], json.load(g)))
    uret_esit = 0
    for tur in ("s1", "ux18"):
        for t in range(1, 11):
            ce = subprocess.run([sys.executable, "-I", os.path.join(eski_k, "uretici.py"), "--tur", tur, "--tohum", str(t), "--islem", "120"], capture_output=True, check=True).stdout
            cy = subprocess.run([sys.executable, "-I", os.path.join(yeni_k, "uretici.py"), "--tur", tur, "--tohum", str(t), "--islem", "120"], capture_output=True, check=True).stdout
            uret_esit += ce == cy
            sen.append(("rastgele-%s-%d" % (tur, t), json.loads(ce)))
    print("üretici: %d/20 aynı dizi" % uret_esit)
    eski_kural_esit = eski_kural_top = 0
    say = {"eski": 0, "yeni": 0, "degisen": 0, "kalkan": 0, "eklenen": 0, "etiket": 0, "belirsiz": 0}
    for ad, s in sen:
        kurallar = ["2.4.9", "2.4.6", "2.4.5"] + ([] if s.get("dil") == E.DIL else ["2.4.4"])
        for k in kurallar:
            eski_kural_top += 1
            eski_kural_esit += kos(E, s, k) == kos(Y, s, k)
        try:
            ro = E.Model(s, 0, "2.5.0").kos()
        except BaseException as e:  # noqa: BLE001
            ro = {"denetimler": {}, "belirsiz": ["HATA %r" % (e,)]}
        try:
            ry = Y.Model(s, 0, "2.5.0").kos()
        except BaseException as e:  # noqa: BLE001
            ry = {"denetimler": {}, "belirsiz": ["HATA %r" % (e,)]}
        do, dy = ro["denetimler"], ry["denetimler"]
        say["eski"] += len(do)
        say["yeni"] += len(dy)
        for x in sorted(set(do) | set(dy)):
            if x in do and x in dy:
                if do[x]["b"] != dy[x]["b"]:
                    say["degisen"] += 1
                    print("  DEĞİŞEN %s %s: %s → %s" % (ad, x, json.dumps(do[x]["b"], ensure_ascii=False), json.dumps(dy[x]["b"], ensure_ascii=False)))
                elif do[x]["e"] != dy[x]["e"]:
                    say["etiket"] += 1
                    print("  ETİKET %s %s: %s → %s" % (ad, x, do[x]["e"], dy[x]["e"]))
            elif x in do:
                say["kalkan"] += 1
                print("  KALKAN %s %s" % (ad, x))
            else:
                say["eklenen"] += 1
                print("  YENİ %s %s" % (ad, x))
        if ro["belirsiz"] != ry["belirsiz"]:
            say["belirsiz"] += 1
            print("  BELİRSİZ farkı %s" % ad)
    beklenmeyen = say["degisen"] + say["kalkan"] + say["eklenen"] + say["etiket"] + say["belirsiz"] + (20 - uret_esit) + (eski_kural_top - eski_kural_esit)
    print("eski kurallar: %d/%d bayt bayt aynı" % (eski_kural_esit, eski_kural_top))
    print("2.5.0: %d senaryo · eski %d denetim · yeni %d · değişen %d · kalkan %d · yeni %d · yalnız etiketi değişen %d · belirsiz farkı %d" % (
        len(sen), say["eski"], say["yeni"], say["degisen"], say["kalkan"], say["eklenen"], say["etiket"], say["belirsiz"]))
    print("BEKLENMEYEN %d" % beklenmeyen)
    n = len(sen) + 1
    print("# tests %d" % n)
    print("# pass %d" % (n if beklenmeyen == 0 else n - 1))
    print("# fail %d" % (0 if beklenmeyen == 0 else 1))
    print("%d/%d denetim geçti" % (n if beklenmeyen == 0 else n - 1, n))
    return 0 if beklenmeyen == 0 else 1


if __name__ == "__main__":
    sys.exit(main(sys.argv))
