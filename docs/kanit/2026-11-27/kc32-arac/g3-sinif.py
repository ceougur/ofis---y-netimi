#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Bakım 32: G3 dökümünün sınıflaması — her DEĞİŞEN / KALKAN / YENİ / ETİKET / BELİRSİZ satırı karar numarasına bağlanır; bağlanamayan = BEKLENMEYEN.
  python3 -I docs/kanit/2026-11-27/kc32-arac/g3-sinif.py <g3 dökümü.txt>
Sınıflar (KARARLARA göre önceden yazıldı — §44):
  SK-57 = A (Y32-2): d38 M14 — KM14 artık RET (kart adımı durumu, M14'ün gecikmiş / açık toplamı, KM14A göstergeleri YENİ; belirsiz kaydı kalktı).
"""
import re
import sys

SINIF = [
    ("SK-57 = A (§44 Y32-2) — d38 M14 KM14 RET", re.compile(r"^  (YENİ|DEĞİŞEN|KALKAN) d38-c5-s128-ozge-kalemli-kart (adim:km14:durum|k1:cari:M14:\w+|k1:kart:KM14A?:[\w:]+)")),
    ("SK-57 = A (§44 Y32-2) — d38 belirsiz kaydı (M14 susması kalktı)", re.compile(r"^  BELİRSİZ farkı d38-c5-s128-ozge-kalemli-kart$")),
]


def main(argv):
    say, beklenmeyen = {}, []
    for satir in open(argv[1], encoding="utf-8").read().splitlines():
        if not re.match(r"^  (YENİ|DEĞİŞEN|KALKAN|ETİKET|BELİRSİZ farkı) ", satir):
            continue
        for ad, rx in SINIF:
            if rx.match(satir):
                say[ad] = say.get(ad, 0) + 1
                break
        else:
            beklenmeyen.append(satir)
    for ad, n in say.items():
        print("  %s: %d" % (ad, n))
    for s in beklenmeyen:
        print("  BEKLENMEYEN:", s)
    print("sınıflanan %d · BEKLENMEYEN %d" % (sum(say.values()), len(beklenmeyen)))
    print("# tests 1")
    print("# pass %d" % (1 if not beklenmeyen else 0))
    print("# fail %d" % (1 if beklenmeyen else 0))
    return 0 if not beklenmeyen else 1


if __name__ == "__main__":
    sys.exit(main(sys.argv))
