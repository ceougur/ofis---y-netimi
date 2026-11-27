#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Bakım 32: elle senaryo d67 — SK-60 (KULLANICIYA SORULMALI; kâhin SUSAR) ve karşılaştırma için netleşmesiz eşi. Kâhin KOŞULMADAN, KARARLAR.md §44'ün sözünden.
  python3 -I docs/kanit/2026-11-27/kc32-arac/uret-d67.py test/bagimsiz/cari/senaryolar
N (yalın, net görünüm): 01.12 fatura NF 1.000 · 05.12 elle Alacak NA 400 (karşı yönlü yükümlülük — S92: NF ile netleşir) · L 31.12 · 10.01 tahsilat 1.000 "Kapatılacak Fatura: NF".
  L itibarıyla NF'nin açığı netleşmeli okumada 600, netleşmesiz okumada 1.000 → bağın kapattığı ve kalanlar okumaya bağlı → SUS (SK-60); yazılan: bakiye −400.
P (eşi — karşı yönlü kalem YOK): 01.12 fatura PF 1.000 · 05.12 bağsız tahsilat 400 · L · 10.01 bağlı 1.000 PF'ye: L itibarıyla açık 600 → 600 bağ, fazlası 400 bağsız 10.01'de: açık borç yok → avans;
  PF 0, bakiye −400, gecikmiş 0.
"""
import json
import os
import sys


def main(argv):
    A = [
        {"id": "c-N", "islem": "cari_ac", "ad": "N", "isim": "Nur Netleşmiş", "tarih": "2026-10-01"},
        {"id": "c-P", "islem": "cari_ac", "ad": "P", "isim": "Pelin Eşi", "tarih": "2026-10-01"},
        {"id": "nf", "islem": "fatura", "ad": "NF", "cari": "N", "tutar": "1000", "tarih": "2026-12-01"},
        {"id": "na", "islem": "alacak", "cari": "N", "tutar": "400", "tarih": "2026-12-05"},
        {"id": "pf", "islem": "fatura", "ad": "PF", "cari": "P", "tutar": "1000", "tarih": "2026-12-01"},
        {"id": "pp", "islem": "tahsilat", "cari": "P", "tutar": "400", "tarih": "2026-12-05"},
        {"id": "kilit1", "islem": "donem_kilitle", "tarih": "2026-12-31"},
        {"id": "nt", "islem": "tahsilat", "cari": "N", "tutar": "1000", "tarih": "2027-01-10", "fatura": "NF"},
        {"id": "pt", "islem": "tahsilat", "cari": "P", "tutar": "1000", "tarih": "2027-01-10", "fatura": "PF"},
        {"id": "k1", "islem": "kontrol", "gecikmis": True},
    ]
    sen = {
        "dil": "destekofis-cari/3",
        "ad": "d67-c5c-m28-sk60-netlesmis-hedef",
        "bugun": "2027-01-15",
        "aciklama": "2.5.1 kilit sınırında bağ (KARARLAR.md §44 SK-60): kilitli dönemde karşı yönlü kalemle netleşmiş faturaya kilitten sonra bağlı tahsilat — L itibarıyla açık kısım okumaya bağlı, kâhin SUSAR (N); "
                    "eşi karşı yönlü kalemsiz (P: değer).",
        "dayanak": "KARARLAR.md §44 Y32-4, SK-60",
        "adimlar": A,
        # ELLE HESAP DÜZELTMESİ (kâhin ilk koşusundan SONRA, açıkça): C16.2 'tanımsız' düzeninde belge durumu YAZILIR (§25 Y14-13) ve NF'nin belge açığı iki okumada da 0
        # (netleşmesiz: bağ 1.000; netleşmeli: bağ 600 + fazlası 400 bağsız 10.01'de NF'ye) → elleYok'tan elleBeklenen'e
        "elleBeklenen": {"k1:cari:N:bakiye": -40000, "k1:cari:P:bakiye": -40000, "k1:fatura:PF:acik": 0, "k1:cari:P:gecikmis": 0, "k1:fatura:NF:acik": 0},
        "elleYok": ["k1:cari:N:gecikmis", "k1:hareket:na:kalan"],
        "elleBelirsiz": [["N", "SK-60"]],
    }
    with open(os.path.join(argv[1], sen["ad"] + ".json"), "w", encoding="utf-8") as f:
        json.dump(sen, f, ensure_ascii=False, indent=1)
        f.write("\n")
    print("yazıldı:", sen["ad"])
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
