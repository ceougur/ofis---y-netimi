#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Bakım 33: d38 M15'in elle tablosu (SK-59 = A — §45 Y33-1). Dosyanın kendi biçimi korunur (satır düzenlemesi).
ELLE HESAP (karar metninden; AÇIKÇA: öz testin ilk koşusu M15'in artık susmadığını gösterdi ve hata çıktısında M15'in dört değeri elle hesaptan ÖNCE görüldü):
  M15T taksitli fatura 400 (2 × 200: 01.03 / 01.04) · 02.03 Borç X 300 (vadesiz) · 15.03 Taksitler kartı KM15 700. SK-59 = A: M15T'nin taksitleri 'karta girmiş' → sınır = bakiye 700 − M15T açık taksitleri 400 = 300
  (bakiye okuması) ve karta girmemiş açık borç X 300 (kalem okuması) → 700 > 300 → iki okumada RET (SK-18 / SK-26 susması kalkar). 10.04 bağsız 300 → S2: M15T t1 200 (vade 01.03), X 100 (vade 02.03) → X Kalan 200.
  Bakiye 700 − 300 = 400. Gecikmiş (15.04): X 200 + M15T t2 200 (01.04) = 400. M15T açığı 200. Kart yok (KM15 `var` / `kalan` yazılmaz — elleYok'ta kalır).
  python3 -I docs/kanit/2026-11-28/kc33-arac/d38-duzelt.py test/bagimsiz/cari/senaryolar
"""
import json
import os
import sys


def main(argv):
    p = os.path.join(argv[1], "d38-c5-s128-ozge-kalemli-kart.json")
    with open(p, encoding="utf-8") as f:
        t = f.read()
    if "bakım 33 (§45 Y33-1" in t:
        print("zaten güncellendi")
        return 0

    def bir(eski, yeni):
        nonlocal t
        if t.count(eski) != 1:
            raise SystemExit("d38: eşleşme %d — %r" % (t.count(eski), eski[:80]))
        t = t.replace(eski, yeni)

    bir('"k1:cari:M15:gecikmis", "k1:kart:KM15:var", "k1:kart:KM15:kalan", "k1:fatura:M15T:acik", "k1:hareket:m15x:kalan", "k1:takvim:hareket:m15x"',
        '"k1:kart:KM15:var", "k1:kart:KM15:kalan"')
    bir('  ["cari M15 tanımsız", "SK-26", "BİLİNEN SINIR", "S131 = C"],\n  ["cari M15", "KM15", "SK-18"],\n', '')
    bir('  "k1:cari:M15:bakiye": 40000,\n', '  "k1:cari:M15:bakiye": 40000,\n  "adim:km15:durum": "ret",\n  "k1:cari:M15:gecikmis": 40000,\n  "k1:fatura:M15T:acik": 20000,\n  "k1:hareket:m15x:kalan": 20000,\n')
    s = json.loads(t)
    s_ac = s["aciklama"]
    bir(json.dumps(s_ac, ensure_ascii=False)[1:-1] + '"', json.dumps(s_ac + " · bakım 33 (§45 Y33-1 — SK-59 = A): M15'in kartı (700) karta girmemiş borcu (300) aştığı için iki okumada RET; M15 değerle", ensure_ascii=False)[1:])
    json.loads(t)
    with open(p, "w", encoding="utf-8") as f:
        f.write(t)
    print("d38 M15 güncellendi")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
