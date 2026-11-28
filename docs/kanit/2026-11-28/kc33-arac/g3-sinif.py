#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Bakım 33: G3 dökümünün sınıflaması — her DEĞİŞEN / KALKAN / YENİ / ETİKET / BELİRSİZ satırı karar numarasına bağlanır; bağlanamayan = BEKLENMEYEN.
  python3 -I docs/kanit/2026-11-28/kc33-arac/g3-sinif.py <g3 dökümü.txt>
Sınıflar (KARARLARA göre G3 koşusundan ÖNCE yazıldı — §45 kural başına yorum tablosu):
  SK-59 = A (Y33-1): d40 Q8 (S135'in kendi örneği) — SUS → değer (Q8 / KQ8 / Q8F / Q8B / q8x anahtarları YENİ ya da DEĞİŞEN; belirsiz kaydı kalkar).
  SK-60 = C (Y33-4): d67 — yalnız belirsiz metni (KULLANICIYA SORULMALI → BİLİNEN SINIR).
"""
import re
import sys

SINIF = [
    ("SK-59 = A (§45 Y33-1) — d40 Q8 SUS → değer", re.compile(r"^  (YENİ|DEĞİŞEN|KALKAN|ETİKET) d40-c5-s130-sus-bilinen-sinir k1:\S*(Q8|q8)\S*(:|$)")),
    ("SK-59 = A (§45 Y33-1) — d40 belirsiz kaydı (Q8 susması kalktı)", re.compile(r"^  BELİRSİZ farkı d40-c5-s130-sus-bilinen-sinir$")),
    # öz testin ilk koşusunda görüldü (G3'ten ÖNCE): d38 M15 da S135 ailesi (taksitli faturanın taksiti kartın içinde — SK-26 / SK-18 susması) — SK-59 = A ile kart RET, M15 değerle
    ("SK-59 = A (§45 Y33-1) — d38 M15 SUS → değer (KM15 RET)", re.compile(r"^  (YENİ|DEĞİŞEN|KALKAN|ETİKET) d38-c5-s128-ozge-kalemli-kart (adim:km15:\w+|k1:\S*(M15|m15)\S*)(:|$)")),
    ("SK-59 = A (§45 Y33-1) — d38 belirsiz kaydı (M15 susması kalktı)", re.compile(r"^  BELİRSİZ farkı d38-c5-s128-ozge-kalemli-kart$")),
    ("SK-60 = C (§45 Y33-4) — d67 belirsiz metni", re.compile(r"^  BELİRSİZ farkı d67-c5c-m28-sk60-netlesmis-hedef$")),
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
