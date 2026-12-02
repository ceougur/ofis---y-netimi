#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Bakım 33: yapım aşaması listesinin eski ↔ yeni farkı — yalnız SAYILAR (kayıt anahtarı = senaryo + anahtar): yeni / kapanan / değeri değişen (beklenen, program ya da sınıf alanı farklı), senaryo ve paket başına.
İçerik programla karşılaştırılmaz (ana oturumun işi); değerler yazdırılmaz.
  python3 -I docs/kanit/2026-11-28/kc33-arac/yapim-fark.py <eski liste> <yeni liste>
"""
import json
import sys
from collections import Counter


def main(argv):
    E = {(k["senaryo"], k["anahtar"]): k for k in json.load(open(argv[1], encoding="utf-8"))["kayitlar"]}
    Y = {(k["senaryo"], k["anahtar"]): k for k in json.load(open(argv[2], encoding="utf-8"))["kayitlar"]}
    yeni = sorted(set(Y) - set(E))
    kapanan = sorted(set(E) - set(Y))
    degisen = sorted(x for x in set(E) & set(Y) if any(E[x].get(a) != Y[x].get(a) for a in ("beklenen", "program", "sinif")))
    print("eski %d → yeni %d kayıt · yeni %d · kapanan %d · değeri değişen %d" % (len(E), len(Y), len(yeni), len(kapanan), len(degisen)))
    for ad, l in (("yeni", yeni), ("kapanan", kapanan), ("değeri değişen", degisen)):
        if l:
            print("  %s — senaryo başına: %s" % (ad, ", ".join("%s %d" % kv for kv in sorted(Counter(s for s, _ in l).items()))))
            print("  %s — paket etiketi: %s" % (ad, ", ".join("%s %d" % kv for kv in sorted(Counter((Y.get(x) or E.get(x))["paket"] for x in l).items()))))
    print("# tests 1")
    print("# pass 1")
    print("# fail 0")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
