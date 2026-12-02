#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Bakım 32: d38 M14'ün eski elle tablosu SK-57 = A ile DEĞİŞİR (G3 değişen beklenti — nedeni karar numarasıyla; değerler ELLE, aşağıdaki hesapla).
  python3 -I docs/kanit/2026-11-27/kc32-arac/d38-duzelt.py test/bagimsiz/cari/senaryolar
M14 (bugün 15.04.2026): KM14A Yeni Borç kartı 400 (Taksitler'den, 2 taksit 01.03 / 01.04 × 200) · 02.03 elle Borç m14x 300 · 15.03 KM14 "Carinin Mevcut Borcunu Taksitlendir" 700 · 10.04 bağsız
tahsilat 300.
  Bakım 14–31: KM14'ün kabulü iki okumalı (kalem okuması KM14A'nın taksitlerini de sayar → 700 KABUL; bakiye okuması 700 − KM14A'nın tek sıra kalanı 400 = 300 → RET) → SK-18 + SK-26 / S131 = C SUS.
  SK-57 = A (§44 Y32-2): öbür kartın açık taksitleri ikinci kez taksitlendirilmez — sınır 300 (bakiye okuması); kalem okuması da yalnız karta girmemiş m14x 300'ü sayar → iki okuma RET → kart OLUŞMAZ.
  Sonra: tahsilat 300 (10.04) S2 sırasıyla KM14A t1 (v 01.03) 200 → 0, m14x (v 02.03) 100 → 200; t2 (v 01.04) 200 açık. KM14A ödenen 200 (taksit1 200, taksit2 0), kalan 200;
  gecikmiş (15.04) = m14x 200 + t2 200 = 400 = min(bakiye 400, 400).
"""
import json
import os
import sys


def yaz(sen):
    """Dosyanın kendi düzeni (fark küçük kalsın): sözlükler satır satır, adımlar / belirsiz satırları birer satır, öbür listeler tek satır."""
    J = lambda x: json.dumps(x, ensure_ascii=False)  # noqa: E731
    out, items = ["{"], list(sen.items())
    for i, (k, v) in enumerate(items):
        c = "," if i < len(items) - 1 else ""
        if isinstance(v, dict):
            out.append(" %s: {\n%s\n }%s" % (J(k), ",\n".join("  %s: %s" % (J(a), J(b)) for a, b in v.items()), c))
        elif k in ("adimlar", "elleBelirsiz"):
            out.append(" %s: [\n%s\n ]%s" % (J(k), ",\n".join("  " + J(x) for x in v), c))
        else:
            out.append(" %s: %s%s" % (J(k), J(v), c))
    return "\n".join(out + ["}"]) + "\n"


def main(argv):
    p = os.path.join(argv[1], "d38-c5-s128-ozge-kalemli-kart.json")
    with open(p, encoding="utf-8") as f:
        sen = json.load(f)
    B = sen["elleBeklenen"]
    B.update({"adim:km14:durum": "ret", "k1:cari:M14:gecikmis": 40000, "k1:kart:KM14A:odenen": 20000, "k1:kart:KM14A:kalan": 20000,
              "k1:kart:KM14A:taksit1:odenen": 20000, "k1:kart:KM14A:taksit2:odenen": 0})
    sen["elleYok"] = [x for x in sen.get("elleYok", []) if x not in B]
    sen["elleBelirsiz"] = [x for x in sen.get("elleBelirsiz", []) if not (isinstance(x, list) and "KM14" in x) and not (isinstance(x, list) and "cari M14 tanımsız" in x)]
    if "§44" not in sen.get("dayanak", ""):
        sen["dayanak"] = sen.get("dayanak", "") + "; §44 Y32-2 (SK-57 = A: M14'ün KM14'ü RET — bakım 32)"
    with open(p, "w", encoding="utf-8") as f:
        f.write(yaz(sen))
    print("d38 M14 güncellendi")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
