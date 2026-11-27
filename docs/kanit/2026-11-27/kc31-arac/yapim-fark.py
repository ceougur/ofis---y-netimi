#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Bakım 31: yapım aşaması listesinin eski ↔ yeni farkı — YALNIZ SAYILAR (yeni / kapanan / değeri değişen; senaryo ve paket başına). Değerler (beklenen / program) YAZDIRILMAZ —
içerik programla karşılaştırılmaz (görev metni: o iş ana oturumun).
  python3 -I docs/kanit/2026-11-27/kc31-arac/yapim-fark.py <eski.json> <yeni.json>
"""
import json
import sys
from collections import Counter


def yukle(p):
    with open(p, encoding="utf-8") as f:
        return {(e["senaryo"], e["anahtar"]): e for e in json.load(f).get("kayitlar", [])}


def main(argv):
    E, Y = yukle(argv[1]), yukle(argv[2])
    yeni = [k for k in Y if k not in E]
    kapanan = [k for k in E if k not in Y]
    degisen = [k for k in Y if k in E and (Y[k]["beklenen"] != E[k]["beklenen"] or Y[k]["program"] != E[k]["program"])]
    print("eski %d kayıt · yeni %d kayıt · YENİ %d · KAPANAN %d · DEĞERİ DEĞİŞEN %d" % (len(E), len(Y), len(yeni), len(kapanan), len(degisen)))
    for ad, L, kay in (("YENİ", yeni, Y), ("KAPANAN", kapanan, E), ("DEĞERİ DEĞİŞEN", degisen, Y)):
        if L:
            print("  %s — senaryo başına: %s" % (ad, dict(sorted(Counter(k[0] for k in L).items()))))
            print("  %s — paket etiketi: %s" % (ad, dict(sorted(Counter(kay[k]["paket"] for k in L).items()))))
            print("  %s — anahtar türü: %s" % (ad, dict(sorted(Counter(("hatirlatma" if ":hatirlatma:" in k[1] else "OKUMA HATASI" if k[1].startswith("OKUMA HATASI") else "öbür") for k in L).items()))))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
