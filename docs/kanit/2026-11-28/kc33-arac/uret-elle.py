#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Cari kâhini bakımı 33 (KARARLAR.md §45): yeni elle senaryolar d68–d72 ve d40 Q8'in elle tablosu (SK-59 = A).
Beklenenler ELLE — karar metinlerinden ve §45'ten; kâhin (model.py) bu senaryolarda KOŞULMADAN yazıldı. Hesaplar her satırın yorumunda.
  python3 -I docs/kanit/2026-11-28/kc33-arac/uret-elle.py test/bagimsiz/cari/senaryolar
"""
import json
import os
import sys

DIL = "destekofis-cari/3"


def yaz(d, ad, sen):
    with open(os.path.join(d, ad + ".json"), "w", encoding="utf-8") as f:
        json.dump(sen, f, ensure_ascii=False, indent=1)
        f.write("\n")


def d68():
    """SK-59 = A (§45 Y33-1) — bugün 15.06.2026. Kontrol d37 / d40 düzeniyle (gecikmiş, görünüm toplamı, açık toplamı)."""
    A, E, Y = [], {}, []
    for c, isim in (("Y1", "Yasemin S135 Örneği"), ("Y2", "Yavuz Sınır Aşan"), ("Y3", "Yıldız Kısmen Ödenmiş"), ("Y4", "Yonca Kısmen Aşan"),
                    ("Y5", "Yusuf İki Kart"), ("Y6", "Yaşar İki Kart Aşan")):
        A.append({"id": "c-" + c, "islem": "cari_ac", "ad": c, "isim": isim, "tarih": "2026-02-01"})
    # 01.03 satış faturaları (G1: seriden numara alan belgeler tarih sırasıyla)
    for c in ("Y1", "Y2", "Y3", "Y4", "Y5", "Y6"):
        A.append({"id": c.lower() + "f", "islem": "fatura", "ad": c + "F", "cari": c, "tutar": "600", "tarih": "2026-03-01"})
    for c in ("Y1", "Y2", "Y3", "Y4"):
        A.append({"id": c.lower() + "x", "islem": "borc", "cari": c, "tutar": "300", "tarih": "2026-03-02"})
    for c in ("Y1", "Y2", "Y3", "Y4"):
        A.append({"id": c.lower() + "b", "islem": "fatura", "ad": c + "B", "cari": c, "tutar": "300", "tarih": "2026-03-03", "taksit": {"sayi": 2, "ilkVade": "2026-03-03"}})
    # Y5 / Y6: önce Taksitler kartı KA (F'den 300 — S200), sonra taksitli fatura B (vadeler ileride) ve vadeli elle borç X
    for c in ("Y5", "Y6"):
        A.append({"id": "k" + c.lower() + "a", "islem": "kart_ac", "ad": "K" + c + "A", "cari": c, "tutar": "300", "taksit": 2, "ilkVade": "2026-07-01", "tarih": "2026-03-05", "mevcut": True})
    for c in ("Y5", "Y6"):
        A.append({"id": c.lower() + "b", "islem": "fatura", "ad": c + "B", "cari": c, "tutar": "300", "tarih": "2026-03-06", "taksit": {"sayi": 2, "ilkVade": "2026-08-01"}})
    for c in ("Y5", "Y6"):
        A.append({"id": c.lower() + "x", "islem": "borc", "cari": c, "tutar": "300", "tarih": "2026-03-07", "vade": "2026-09-30"})
    for c in ("Y3", "Y4"):
        A.append({"id": c.lower() + "t", "islem": "tahsilat", "cari": c, "tutar": "150", "tarih": "2026-03-10"})
    A += [
        {"id": "ky1", "islem": "kart_ac", "ad": "KY1", "cari": "Y1", "tutar": "900", "taksit": 3, "ilkVade": "2026-04-01", "tarih": "2026-03-15", "mevcut": True},
        {"id": "ky2", "islem": "kart_ac", "ad": "KY2", "cari": "Y2", "tutar": "900,01", "taksit": 3, "ilkVade": "2026-04-01", "tarih": "2026-03-15", "mevcut": True},
        {"id": "ky3", "islem": "kart_ac", "ad": "KY3", "cari": "Y3", "tutar": "750", "taksit": 3, "ilkVade": "2026-04-01", "tarih": "2026-03-15", "mevcut": True},
        {"id": "ky4", "islem": "kart_ac", "ad": "KY4", "cari": "Y4", "tutar": "750,01", "taksit": 3, "ilkVade": "2026-04-01", "tarih": "2026-03-15", "mevcut": True},
        {"id": "ky5b", "islem": "kart_ac", "ad": "KY5B", "cari": "Y5", "tutar": "600", "taksit": 2, "ilkVade": "2026-09-01", "tarih": "2026-03-15", "mevcut": True},
        {"id": "ky6b", "islem": "kart_ac", "ad": "KY6B", "cari": "Y6", "tutar": "600,01", "taksit": 2, "ilkVade": "2026-09-01", "tarih": "2026-03-15", "mevcut": True},
        {"id": "y1k", "islem": "kart_tahsilat", "kayit": "KY1", "tutar": "300", "tarih": "2026-04-10"},
        {"id": "k1", "islem": "kontrol", "gecikmis": True, "gorunumToplam": True, "acikToplam": True},
    ]
    # Y1 — S135 örneği AYNEN (karar A): bakiye 600 + 300 + 300 = 1.200 → sınır 1.200 − B'nin açık taksitleri 300 = 900 (bakiye okuması); kalem okuması: karta girmemiş açık borç F 600 + X 300 = 900 = T
    # → kart KABUL, F ile X'i S2 sırasıyla taşır (F vade 01.03, X 02.03). Karta 300 (10.04): S126 sırası (içine alma sırası) → F'den 300: F'in açığı 300, X'in Kalan'ı 300 (d37 L1 ile aynı düzen).
    # Kart 3 × 300 (01.04 / 01.05 / 01.06): taksit1 ödenen 300. Bakiye 1.200 − 300 = 900. Gecikmiş (15.06): kart t2 300 + t3 300 + B t1 150 (03.03) + B t2 150 (03.04) = 900. Açık toplamı 900 = bakiye.
    E.update({"adim:ky1:durum": "ok", "adim:y1k:durum": "ok", "k1:cari:Y1:bakiye": 90000, "k1:cari:Y1:gecikmis": 90000, "k1:cari:Y1:acikToplam": 90000, "k1:cari:Y1:acikEsitBakiye": True,
              "k1:fatura:Y1F:acik": 30000, "k1:takvim:fatura:Y1F": "yok", "k1:hareket:y1x:kalan": 30000, "k1:takvim:hareket:y1x": "yok", "k1:vadeTakip:hareket:y1x": "yok",
              "k1:projeksiyon:hareket:y1x": "yok", "k1:kart:KY1:var": True, "k1:kart:KY1:toplam": 90000, "k1:kart:KY1:odenen": 30000, "k1:kart:KY1:kalan": 60000, "k1:kart:KY1:mevcutBorc": True,
              "k1:kart:KY1:taksit1:odenen": 30000, "k1:kart:KY1:taksit2:odenen": 0, "k1:kart:KY1:taksit3:odenen": 0})
    # Y2 — 900,01 > sınır 900 (iki okumada da) → RET, kart yok. Bakiye 1.200; gecikmiş F 600 (01.03) + X 300 (02.03) + B 150 + 150 = 1.200; F açık 600, X Kalan 300.
    E.update({"adim:ky2:durum": "ret", "k1:cari:Y2:bakiye": 120000, "k1:cari:Y2:gecikmis": 120000, "k1:fatura:Y2F:acik": 60000, "k1:hareket:y2x:kalan": 30000})
    Y.append("k1:kart:KY2:var")
    # Y3 — 10.03 bağsız 150 → S2: F (vade 01.03) 450. Kartın gününde bakiye 1.050 − B 300 = 750; karta girmemiş F 450 + X 300 = 750 → 750 KABUL, F 450 + X 300'ü taşır.
    # Kart 3 × 250 (01.04 / 01.05 / 01.06), ödemesiz. Gecikmiş (15.06): 250 × 3 + B 300 = 1.050 = bakiye. F'in açığı 450 (kendi açığı: kuyruk 0 + kartın aldığı 450 − kartın ödenen payı 0), X Kalan 300.
    E.update({"adim:ky3:durum": "ok", "k1:cari:Y3:bakiye": 105000, "k1:cari:Y3:gecikmis": 105000, "k1:cari:Y3:acikToplam": 105000, "k1:cari:Y3:acikEsitBakiye": True,
              "k1:fatura:Y3F:acik": 45000, "k1:hareket:y3x:kalan": 30000, "k1:kart:KY3:var": True, "k1:kart:KY3:toplam": 75000, "k1:kart:KY3:odenen": 0, "k1:kart:KY3:kalan": 75000,
              "k1:kart:KY3:taksit1:odenen": 0, "k1:kart:KY3:taksit2:odenen": 0, "k1:kart:KY3:taksit3:odenen": 0})
    # Y4 — 750,01 > 750 → RET. Bakiye 1.050; gecikmiş F 450 + X 300 + B 300 = 1.050; F açık 450, X Kalan 300.
    E.update({"adim:ky4:durum": "ret", "k1:cari:Y4:bakiye": 105000, "k1:cari:Y4:gecikmis": 105000, "k1:fatura:Y4F:acik": 45000, "k1:hareket:y4x:kalan": 30000})
    Y.append("k1:kart:KY4:var")
    # Y5 — SK-57 + SK-59 birlikte: 05.03 KY5A 300 (açık borç F 600 > 300 → S200: F'den 300). 15.03 KY5B: bakiye 1.200 − KY5A açık 300 − B açık 300 = 600; karta girmemiş F'in kalan 300 + X 300 = 600
    # → 600 KABUL (F 300 + X 300). Bütün vadeler ileride (KY5A 01.07 / 01.08, B 01.08 / 01.09, KY5B 01.09 / 01.10) → gecikmiş 0. Ödeme yok.
    E.update({"adim:ky5a:durum": "ok", "adim:ky5b:durum": "ok", "k1:cari:Y5:bakiye": 120000, "k1:cari:Y5:gecikmis": 0, "k1:kart:KY5A:toplam": 30000, "k1:kart:KY5A:odenen": 0,
              "k1:kart:KY5A:kalan": 30000, "k1:kart:KY5B:toplam": 60000, "k1:kart:KY5B:odenen": 0, "k1:kart:KY5B:kalan": 60000})
    # Y6 — 600,01 > 600 → RET. Bakiye 1.200; F'in KY6A dışındaki 300'ü (vade 01.03) gecikmiş; X (vade 30.09), B ve KY6A ileride → gecikmiş 300.
    E.update({"adim:ky6a:durum": "ok", "adim:ky6b:durum": "ret", "k1:cari:Y6:bakiye": 120000, "k1:cari:Y6:gecikmis": 30000, "k1:kart:KY6A:odenen": 0, "k1:kart:KY6A:kalan": 30000})
    Y.append("k1:kart:KY6B:var")
    return {"dil": DIL, "ad": "d68-c5c-sk59-taksitli-fatura-kart", "bugun": "2026-06-15",
            "aciklama": "2.5.1 bakım 33 (KARARLAR.md §45 Y33-1 — SK-59 = A): Taksitler'den açılan elle Mevcut Borç kartı taksitli faturanın KENDİ taksitlerini de 'karta girmiş' sayar (O'ya ve tüketime katmaz). "
                        "Y1 S135'in kendi örneği AYNEN (kart F + X'i taşır, sınır 900, karta 300 → F açığı 300, X 300 açık), Y2 900,01 RET, Y3 / Y4 kısmen ödenmiş (sınır 750 kabul / 750,01 ret), "
                        "Y5 / Y6 öbür Taksitler kartı + taksitli fatura birlikte (SK-57 + SK-59: 600 kabul / 600,01 ret). Bugün 15.06.2026.",
            "dayanak": "KARARLAR.md §45 Y33-1; kc33-kararlar.md §1.1", "adimlar": A, "elleBeklenen": E, "elleYok": Y, "elleBelirsiz": []}


def d69():
    """S-DKM2-2 = A (§45 Y33-2) — bugün 15.10.2026. Taban (girdi AYNEN): F 2.900 (10.09) + Borç 3.400 (12.09) · 17.09 F'ye bağlı tahsilat 2.876,45 · 17.09 Şüpheliye Al 3.000 · Değersiz 3.000 @17.09."""
    A, E, Y, B = [], {}, [], []
    cariler = (("B1", "Berk İptal"), ("B2", "Beril İade"), ("B3", "Burak Sil İptal"), ("B4", "Banu Sil İade"), ("B5", "Bora Sıfıra İner"), ("B6", "Bade Kuruş Aşan"), ("B7", "Bülent Kısmi İade"),
               ("B8", "Betül Avanslı"), ("B9", "Bilge Geri Ödemeli İade"), ("B10", "Bahar Başka Fatura"), ("B12", "Burcu Düzenle"), ("B14", "Bekir İki Değersiz"), ("B15", "Benan Yeniden Yaz"))
    for c, isim in cariler:
        A.append({"id": "c-" + c.lower(), "islem": "cari_ac", "ad": c, "isim": isim, "tarih": "2026-09-01"})
    A.append({"id": "c-b11", "islem": "cari_ac", "ad": "B11", "isim": "Bekir Şüphesiz", "tarih": "2026-09-01"})
    T = [c for c, _ in cariler]
    for c in T:
        f = {"id": "f-" + c.lower(), "islem": "fatura", "ad": "F" + c, "cari": c, "tur": "satis", "tutar": "2900", "tarih": "2026-09-10"}
        if c in ("B7", "B12"):
            f["adet"] = 2
        A.append(f)
    A.append({"id": "f-b11", "islem": "fatura", "ad": "FB11", "cari": "B11", "tur": "satis", "tutar": "1000", "tarih": "2026-09-10"})
    for c in T:
        A.append({"id": "b-" + c.lower(), "islem": "borc", "cari": c, "tutar": "3400", "tarih": "2026-09-12"})
    A.append({"id": "t-b11", "islem": "tahsilat", "cari": "B11", "tutar": "1000", "tarih": "2026-09-12"})
    for c in T:
        A.append({"id": "t-" + c.lower(), "islem": "tahsilat", "cari": c, "tutar": "2876,45", "tarih": "2026-09-17", "fatura": "F" + c})
        A.append({"id": "s-" + c.lower(), "islem": "supheli_al", "ad": "S" + c, "cari": c, "tutar": "3000", "tarih": "2026-09-17"})
    tutar = {"B5": "523,55", "B6": "523,56"}
    for c in T:
        if c == "B14":
            A.append({"id": "b14d1", "islem": "degersiz", "supheli": "SB14", "tutar": "2000", "tarih": "2026-09-17"})
            A.append({"id": "b14d2", "islem": "degersiz", "supheli": "SB14", "tutar": "1000", "tarih": "2026-09-17"})
            continue
        A.append({"id": c.lower() + "d", "islem": "degersiz", "supheli": "S" + c, "tutar": tutar.get(c, "3000"), "tarih": "2026-09-17"})
    A += [
        {"id": "b8t", "islem": "tahsilat", "cari": "B8", "tutar": "1000", "tarih": "2026-09-20"},
        {"id": "f-gb10", "islem": "fatura", "ad": "GB10", "cari": "B10", "tur": "satis", "tutar": "1000", "tarih": "2026-09-20"},
        {"id": "b1i", "islem": "fatura_iptal", "fatura": "FB1"},
        {"id": "b2i", "islem": "iade", "ad": "IB2", "fatura": "FB2", "tarih": "2026-10-01"},
        {"id": "b3s", "islem": "degersiz_sil", "degersiz": "b3d"},
        {"id": "b3i", "islem": "fatura_iptal", "fatura": "FB3"},
        {"id": "b4s", "islem": "degersiz_sil", "degersiz": "b4d"},
        {"id": "b4i", "islem": "iade", "ad": "IB4", "fatura": "FB4", "tarih": "2026-10-01"},
        {"id": "b5i", "islem": "fatura_iptal", "fatura": "FB5"},
        {"id": "b6i", "islem": "fatura_iptal", "fatura": "FB6"},
        {"id": "b7i", "islem": "iade", "ad": "IB7", "fatura": "FB7", "adet": 1, "tarih": "2026-10-01"},
        {"id": "b8i", "islem": "fatura_iptal", "fatura": "FB8"},
        {"id": "b9i", "islem": "iade", "ad": "IB9", "fatura": "FB9", "geri": "nakit", "tarih": "2026-10-01"},
        {"id": "b10i", "islem": "fatura_iptal", "fatura": "GB10"},
        {"id": "b11i", "islem": "fatura_iptal", "fatura": "FB11"},
        {"id": "b12e", "islem": "fatura_duzenle", "fatura": "FB12", "adet": 1},
        {"id": "b14i1", "islem": "fatura_iptal", "fatura": "FB14"},
        {"id": "b14s2", "islem": "degersiz_sil", "degersiz": "b14d2"},
        {"id": "b14i2", "islem": "fatura_iptal", "fatura": "FB14"},
        {"id": "b14s1", "islem": "degersiz_sil", "degersiz": "b14d1"},
        {"id": "b14i3", "islem": "fatura_iptal", "fatura": "FB14"},
        {"id": "b15s", "islem": "degersiz_sil", "degersiz": "b15d"},
        {"id": "b15d2", "islem": "degersiz", "supheli": "SB15", "tutar": "3000", "tarih": "2026-09-17"},
        {"id": "b15i", "islem": "fatura_iptal", "fatura": "FB15"},
        {"id": "k1", "islem": "kontrol"},
    ]
    # Taban bakiye: 2.900 + 3.400 − 2.876,45 = 3.423,55; Değersiz 3.000 → 423,55 (Değersiz sınırı @17.09 = 3.000 — §42 A1).
    # B1 iptal: B' = 423,55 − 2.900 = −2.476,45 < 0, B' + ΣD = 523,55 ≥ 0 → RET (S-DKM2-2); bakiye 423,55.
    E.update({"adim:b1d:durum": "ok", "adim:b1i:durum": "ret", "adim:b1i:neden": "S-DKM2-2", "k1:cari:B1:bakiye": 42355})
    # B2 tam iade 2.900: aynı → RET; bakiye 423,55.
    E.update({"adim:b2i:durum": "ret", "adim:b2i:neden": "S-DKM2-2", "k1:cari:B2:bakiye": 42355})
    # B3 Değersiz silinir → bakiye 3.423,55; iptal: B' = 523,55 ≥ 0 → KABUL; bakiye 523,55.
    E.update({"adim:b3s:durum": "ok", "adim:b3i:durum": "ok", "k1:cari:B3:bakiye": 52355})
    # B4 Değersiz silinir → tam iade KABUL; bakiye 523,55.
    E.update({"adim:b4s:durum": "ok", "adim:b4i:durum": "ok", "k1:cari:B4:bakiye": 52355})
    # B5 Değersiz 523,55 (bakiye 2.900) → iptal: B' = 0 (eksi değil) → KABUL; bakiye 0.
    E.update({"adim:b5d:durum": "ok", "adim:b5i:durum": "ok", "k1:cari:B5:bakiye": 0})
    # B6 Değersiz 523,56 (bakiye 2.899,99) → iptal: B' = −0,01, B' + ΣD = 523,55 ≥ 0 → RET; bakiye 2.899,99.
    E.update({"adim:b6d:durum": "ok", "adim:b6i:durum": "ret", "adim:b6i:neden": "S-DKM2-2", "k1:cari:B6:bakiye": 289999})
    # B7 kısmi iade (2 adetten 1 — 1.450): B' = 423,55 − 1.450 = −1.026,45, B' + ΣD = 1.973,55 ≥ 0 → RET; bakiye 423,55.
    E.update({"adim:b7i:durum": "ret", "adim:b7i:neden": "S-DKM2-2", "k1:cari:B7:bakiye": 42355})
    # B8 Değersiz'den sonra bağsız 1.000 (20.09; açık şüpheli 0 — S155 bağlamaz, kabul; bakiye −576,45) → iptal: B' = −3.476,45, B' + ΣD = −476,45 < 0 → SK-62 SUS (durum ve bakiye iki dünyada farklı).
    E.update({"adim:b8t:durum": "ok"})
    Y += ["adim:b8i:durum", "k1:cari:B8:bakiye"]
    B.append(["cari B8", "SK-62"])
    # B9 geri ödemeli (nakit) iade: bakiye değişmez (iade 2.900 − geri 2.900) → kural bağlamaz, KABUL; bakiye 423,55.
    E.update({"adim:b9i:durum": "ok", "k1:cari:B9:bakiye": 42355})
    # B10 başka fatura (G 1.000, 20.09) iptali: B' = 423,55 ≥ 0 → KABUL; bakiye 423,55.
    E.update({"adim:b10i:durum": "ok", "k1:cari:B10:bakiye": 42355})
    # B11 Değersiz'siz cari: F 1.000 − bağsız 1.000 → iptal: B' = −1.000 → kural bağlamaz (Değersiz yok), KABUL; bakiye −1.000.
    E.update({"adim:b11i:durum": "ok", "k1:cari:B11:bakiye": -100000})
    # B12 Düzenle 2 → 1 adet (2.900 → 1.450): B' = −1.026,45 < 0, ΣD 3.000 → SK-61 SUS (durum ve bakiye yazılmaz).
    Y += ["adim:b12e:durum", "k1:cari:B12:bakiye"]
    B.append(["cari B12", "SK-61"])
    # B14 Değersiz 2.000 + 1.000 (bakiye 423,55): iptal 1 RET; 1.000'lik silinir (1.423,55); iptal 2: B' = −1.476,45, B' + ΣD (2.000) = 523,55 → RET; 2.000'lik silinir (3.423,55); iptal 3 KABUL → 523,55.
    E.update({"adim:b14d1:durum": "ok", "adim:b14d2:durum": "ok", "adim:b14i1:durum": "ret", "adim:b14i1:neden": "S-DKM2-2", "adim:b14s2:durum": "ok", "adim:b14i2:durum": "ret",
              "adim:b14i2:neden": "S-DKM2-2", "adim:b14s1:durum": "ok", "adim:b14i3:durum": "ok", "k1:cari:B14:bakiye": 52355})
    # B15 Değersiz silinir, yeniden 3.000 yazılır (sınır @17.09 yine 3.000; bakiye 423,55) → iptal RET; bakiye 423,55.
    E.update({"adim:b15s:durum": "ok", "adim:b15d2:durum": "ok", "adim:b15i:durum": "ret", "adim:b15i:neden": "S-DKM2-2", "k1:cari:B15:bakiye": 42355})
    return {"dil": DIL, "ad": "d69-c5c-dkm2-2-degersiz-iptal-iade", "bugun": "2026-10-15",
            "aciklama": "2.5.1 bakım 33 (KARARLAR.md §45 Y33-2 — S-DKM2-2 = A): Değersiz Alacak yazılmış caride sonucu cariyi Değersiz yüzünden eksiye düşürecek fatura iptali ve iadesi — ikisi de — RET (neden "
                        "S-DKM2-2); Değersiz satırı silinince (dil eki `degersiz_sil`) geçer. Taban girdinin örneği AYNEN (F 2.900 + Borç 3.400; 17.09 bağlı 2.876,45; Şüpheliye Al 3.000; Değersiz 3.000 @17.09). "
                        "B1 iptal / B2 iade RET, B3 / B4 silinince KABUL, B5 / B6 sınır (0 kabul, −0,01 ret), B7 kısmi iade, B8 SK-62 SUS, B9 geri ödemeli iade, B10 başka fatura, B11 Değersiz'siz cari, "
                        "B12 Düzenle SK-61 SUS, B14 iki Değersiz satırı, B15 sil + yeniden yaz. Bugün 15.10.2026.",
            "dayanak": "KARARLAR.md §45 Y33-2; kc33-kararlar.md §1.2", "adimlar": A, "elleBeklenen": E, "elleYok": Y, "elleBelirsiz": B}


def d70():
    """S-DKM2-3 = C (§45 Y33-3) — bugün 15.10.2026."""
    A = [
        {"id": "c-z1", "islem": "cari_ac", "ad": "Z1", "isim": "Zeki İki Kayıt", "tarih": "2026-08-01"},
        {"id": "c-z2", "islem": "cari_ac", "ad": "Z2", "isim": "Zehra Tek Kayıt", "tarih": "2026-08-01"},
        {"id": "c-z3", "islem": "cari_ac", "ad": "Z3", "isim": "Zafer Önceki Tahsilat", "tarih": "2026-08-01"},
        {"id": "z1b", "islem": "borc", "cari": "Z1", "tutar": "6300", "tarih": "2026-09-01"},
        {"id": "z2b", "islem": "borc", "cari": "Z2", "tutar": "2000", "tarih": "2026-09-01"},
        {"id": "z3b", "islem": "borc", "cari": "Z3", "tutar": "6300", "tarih": "2026-09-01"},
        {"id": "z1s2", "islem": "supheli_al", "ad": "Z1S2", "cari": "Z1", "tutar": "1000", "tarih": "2026-09-10"},
        {"id": "z2s", "islem": "supheli_al", "ad": "Z2S", "cari": "Z2", "tutar": "1000", "tarih": "2026-09-10"},
        {"id": "z3s2", "islem": "supheli_al", "ad": "Z3S2", "cari": "Z3", "tutar": "1000", "tarih": "2026-09-10"},
        {"id": "z3t", "islem": "tahsilat", "cari": "Z3", "tutar": "1000", "tarih": "2026-09-10"},
        {"id": "z1s1", "islem": "supheli_al", "ad": "Z1S1", "cari": "Z1", "tutar": "3000", "tarih": "2026-09-11"},
        {"id": "z3s1", "islem": "supheli_al", "ad": "Z3S1", "cari": "Z3", "tutar": "3000", "tarih": "2026-09-11"},
        {"id": "z1t", "islem": "tahsilat", "cari": "Z1", "tutar": "1000", "tarih": "2026-09-12"},
        {"id": "z1d", "islem": "degersiz", "supheli": "Z1S1", "tutar": "3000", "tarih": "2026-09-20"},
        {"id": "z3d", "islem": "degersiz", "supheli": "Z3S1", "tutar": "3000", "tarih": "2026-09-20"},
        {"id": "z1sil", "islem": "supheli_sil", "supheli": "Z1S2"},
        {"id": "z2sil", "islem": "supheli_sil", "supheli": "Z2S"},
        {"id": "z3sil", "islem": "supheli_sil", "supheli": "Z3S2"},
        {"id": "k1", "islem": "kontrol"},
    ]
    # Z1 (girdinin sınıfı): 12.09 bağsız 1.000 en eski kayıt S2'yi kapatır; S1 3.000'e Değersiz 3.000 (@20.09: sınır 3.000, bakiye 6.300 − 1.000 − 3.000 = 2.300 ≥ 0) → KABUL. S2 silinirse tahsilat S1'e düşer
    # (S1 kalanı 3.000 − 1.000 − 3.000 = −1.000) → S-DKM2-3 = C SUS: adımın durumu yazılmaz; bakiye iki dünyada 2.300 → yazılır.
    # Z2: tek kayıt, Değersiz yok → silme yine SUS (kâhinin sınırı — kuralı yok); bakiye 2.000.
    # Z3: tahsilat S2'nin gününde (10.09) — S1'den (11.09) önce tarihli, silmeden sonra da S1'e düşmez → değişmez bozulmaz → SUS kodu Y33-3 (kâhinin sınırı); bakiye 2.300.
    E = {"adim:z1d:durum": "ok", "adim:z3d:durum": "ok", "adim:z1t:durum": "ok", "adim:z3t:durum": "ok",
         "k1:cari:Z1:bakiye": 230000, "k1:cari:Z2:bakiye": 200000, "k1:cari:Z3:bakiye": 230000}
    Y = ["adim:z1sil:durum", "adim:z2sil:durum", "adim:z3sil:durum"]
    B = [["cari Z1", "S-DKM2-3", "BİLİNEN SINIR"], ["cari Z2", "Y33-3", "kâhinin sınırı"], ["cari Z3", "Y33-3", "kâhinin sınırı"]]
    return {"dil": DIL, "ad": "d70-c5c-dkm2-3-supheli-sil", "bugun": "2026-10-15",
            "aciklama": "2.5.1 bakım 33 (KARARLAR.md §45 Y33-3 — S-DKM2-3 = C, BİLİNEN SINIR): şüpheli kaydın silinmesi (dil eki `supheli_sil`) — kâhin SUSAR (iki dünya); Z1 girdinin sınıfı (başka kayıttaki Değersiz'in "
                        "sınırı bozulur — kod S-DKM2-3), Z2 / Z3 öbür silmeler (kod Y33-3 — kâhinin sınırı). Bakiye iki dünyada aynı → yazılır. Bugün 15.10.2026.",
            "dayanak": "KARARLAR.md §45 Y33-3; kc33-kararlar.md §1.3", "adimlar": A, "elleBeklenen": E, "elleYok": Y, "elleBelirsiz": B}


def d71():
    """Mahsup Et (Y33-5) ve kilit sınırının komşuları (Y33-6 (a)–(d)) — bugün 15.01.2027, L 31.12.2026."""
    A = []
    for c, isim, tur in (("M", "Melek Mahsup Kilit", None), ("M0", "Mert Mahsup", None), ("SK", "Selim S255 Kilit", None), ("IK", "İlker S234 Kilit", None),
                         ("EK", "Emel Karşılıksız Kilit", None), ("SS", "Sinan Satış Kartı", None)):
        A.append({"id": "c-" + c.lower(), "islem": "cari_ac", "ad": c, "isim": isim, "tarih": "2026-10-01"})
    A += [
        {"id": "mf1", "islem": "fatura", "ad": "MF1", "cari": "M", "tutar": "10000", "tarih": "2026-11-01"},
        {"id": "mp", "islem": "tahsilat", "cari": "M", "tutar": "10000", "tarih": "2026-11-20"},
        {"id": "skf", "islem": "fatura", "ad": "SKF", "cari": "SK", "tutar": "900", "tarih": "2026-12-01"},
        {"id": "ikf", "islem": "fatura", "ad": "IKF", "cari": "IK", "tutar": "900", "adet": 3, "tarih": "2026-12-01"},
        {"id": "ekf", "islem": "fatura", "ad": "EKF", "cari": "EK", "tutar": "1000", "tarih": "2026-12-01"},
        {"id": "ssf", "islem": "fatura", "ad": "SSF", "cari": "SS", "tutar": "600", "tarih": "2026-12-01"},
        {"id": "skk", "islem": "kart_ac", "ad": "KSK", "cari": "SK", "tutar": "600", "taksit": 3, "ilkVade": "2027-02-01", "tarih": "2026-12-02", "mevcut": True},
        {"id": "ikk", "islem": "kart_ac", "ad": "KIK", "cari": "IK", "tutar": "900", "taksit": 3, "ilkVade": "2027-02-01", "tarih": "2026-12-02", "mevcut": True},
        {"id": "ssk", "islem": "kart_ac", "ad": "KSS", "cari": "SS", "tutar": "600", "taksit": 2, "ilkVade": "2027-02-01", "tarih": "2026-12-02", "mevcut": True},
        {"id": "mb", "islem": "borc", "cari": "M", "tutar": "10000", "tarih": "2026-12-05", "vade": "2027-03-31"},
        {"id": "ekc", "islem": "evrak", "ad": "EKC", "cari": "EK", "tur": "cek", "tutar": "1000", "tarih": "2026-12-05"},
        {"id": "sss", "islem": "stok_satis_taksit", "ad": "KSS2", "cari": "SS", "tutar": "400", "taksit": 2, "ilkVade": "2027-03-01", "tarih": "2026-12-05"},
        {"id": "skt", "islem": "tahsilat", "cari": "SK", "tutar": "300", "tarih": "2026-12-10"},
        {"id": "ikt", "islem": "tahsilat", "cari": "IK", "tutar": "300", "tarih": "2026-12-10"},
        {"id": "ekk", "islem": "karsiliksiz", "evrak": "EKC", "tarih": "2026-12-20"},
        {"id": "kilit1", "islem": "donem_kilitle", "tarih": "2026-12-31"},
        {"id": "m0f", "islem": "fatura", "ad": "M0F", "cari": "M0", "tutar": "1000", "tarih": "2027-01-02"},
        {"id": "m0a", "islem": "fatura", "ad": "M0A", "cari": "M0", "tur": "alis", "tutar": "400", "tarih": "2027-01-03"},
        {"id": "m0m", "islem": "mahsup", "fatura": "M0F", "karsi": "M0A", "tutar": "400", "tarih": "2027-01-05"},
        {"id": "mf3", "islem": "fatura", "ad": "MF3", "cari": "M", "tutar": "10000", "tarih": "2027-01-05"},
        {"id": "skf2", "islem": "fatura", "ad": "SKF2", "cari": "SK", "tutar": "300", "tarih": "2027-01-05"},
        {"id": "ma", "islem": "fatura", "ad": "MA", "cari": "M", "tur": "alis", "tutar": "10000", "tarih": "2027-01-06"},
        {"id": "mm", "islem": "mahsup", "fatura": "MF1", "karsi": "MA", "tutar": "10000", "tarih": "2027-01-10"},
        {"id": "skb", "islem": "tahsilat", "cari": "SK", "tutar": "300", "tarih": "2027-01-10", "fatura": "SKF"},
        {"id": "iki", "islem": "iade", "ad": "IKI", "fatura": "IKF", "adet": 1, "tarih": "2027-01-10"},
        {"id": "ekt", "islem": "tahsilat", "cari": "EK", "tutar": "1000", "tarih": "2027-01-10", "fatura": "EKF"},
        {"id": "sst", "islem": "tahsilat", "cari": "SS", "tutar": "500", "tarih": "2027-01-10"},
        {"id": "k1", "islem": "kontrol", "gecikmis": True},
        {"id": "kilit0", "islem": "donem_kilitle", "tarih": ""},
        {"id": "k2", "islem": "kontrol", "gecikmis": True},
        {"id": "kilit2", "islem": "donem_kilitle", "tarih": "2026-12-31"},
        {"id": "k3", "islem": "kontrol", "gecikmis": True},
    ]
    E = {}
    # M (d66 F'nin aynası; bağ = Mahsup Et): 01.11 MF1 10.000 · 20.11 bağsız 10.000 (MF1'i kapatır) · 05.12 Borç 10.000 (vade 31.03) · L 31.12 · 05.01 MF3 10.000 (vadesiz) · 06.01 alış MA 10.000 ·
    # 10.01 Mahsup Et MF1 ↔ MA 10.000. Kilitli (k1 / k3): satış bağının hedefi MF1'in L itibarıyla açığı 0 → 10.000 bağsız alacak 10.01'de → açık MF3 (vade 05.01) Borç'tan (31.03) önce → MF3 kapanır;
    # alış bağı MA'yı (> L — kural yok) kapatır. MF1 0, Borç Kalan 10.000, MF3 0, MA 0, bakiye 30.000 − 10.000 − 10.000 = 10.000, gecikmiş 0.
    # Kilitsiz (k2 — madde 24): bağ MF1'i kapatır, 20.11'deki 10.000 serbest → avans → 05.12 Borç'u kapatır; MF3 açık → gecikmiş 10.000.
    for k in ("k1", "k3"):
        E.update({k + ":fatura:MF1:acik": 0, k + ":hareket:mb:kalan": 1000000, k + ":fatura:MF3:acik": 0, k + ":fatura:MA:acik": 0, k + ":cari:M:bakiye": 1000000, k + ":cari:M:gecikmis": 0})
    E.update({"k2:fatura:MF1:acik": 0, "k2:hareket:mb:kalan": 0, "k2:fatura:MF3:acik": 1000000, "k2:fatura:MA:acik": 0, "k2:cari:M:bakiye": 1000000, "k2:cari:M:gecikmis": 1000000})
    E.update({"adim:mm:durum": "ok", "adim:m0m:durum": "ok"})
    # M0 (kilitten sonra, kural yok): M0F 1.000 · alış M0A 400 · Mahsup Et 400 → M0F açık 600, M0A 0, bakiye 1.000 − 400 = 600 (mahsup bakiyeyi değiştirmez), gecikmiş (vade 02.01) 600.
    for k in ("k1", "k2", "k3"):
        E.update({k + ":fatura:M0F:acik": 60000, k + ":fatura:M0A:acik": 0, k + ":cari:M0:bakiye": 60000, k + ":cari:M0:gecikmis": 60000})
    # SK (S255 + kilit — Y33-6 (a)): SKF 900 · 02.12 kart 600 (açık borç 900 > 600 → S200: SKF'den 600; gösterilen açık 300) · 10.12 bağsız 300 → SKF'nin kuyruk kalanı (vade 01.12) kartın taksitlerinden (01.02…) önce
    # → L itibarıyla SKF'nin açığı 0 · 05.01 SKF2 300 (vadesiz) · 10.01 SKF'ye bağlı 300. Kilitli: bağ L itibarıyla açık 0'ı aşamaz → 300 bağsız 10.01'de → SKF2 (vade 05.01) kartın taksitlerinden önce → SKF2 kapanır;
    # kart ödenmemiş (Kalan 600), gecikmiş 0 (taksitler ileride). Kilitsiz (S255 + madde 24): bağ SKF'nin gösterilen açığını (300) kapatır, 10.12'deki 300 serbest → kart t1 200 + t2 100; SKF2 açık 300 → gecikmiş 300.
    # Bakiye 900 + 300 − 300 − 300 = 600.
    for k in ("k1", "k3"):
        E.update({k + ":kart:KSK:odenen": 0, k + ":kart:KSK:kalan": 60000, k + ":kart:KSK:taksit1:odenen": 0, k + ":kart:KSK:taksit2:odenen": 0, k + ":kart:KSK:taksit3:odenen": 0,
                  k + ":fatura:SKF2:acik": 0, k + ":cari:SK:gecikmis": 0, k + ":cari:SK:bakiye": 60000})
    E.update({"k2:kart:KSK:odenen": 30000, "k2:kart:KSK:kalan": 30000, "k2:kart:KSK:taksit1:odenen": 20000, "k2:kart:KSK:taksit2:odenen": 10000, "k2:kart:KSK:taksit3:odenen": 0,
              "k2:fatura:SKF2:acik": 30000, "k2:cari:SK:gecikmis": 30000, "k2:cari:SK:bakiye": 60000, "adim:skk:durum": "ok", "adim:skb:durum": "ok"})
    # IK (S234 + kilit — Y33-6 (b)): IKF 900 (3 adet) · 02.12 kart 900 (3 × 300, 01.02 / 01.03 / 01.04) IKF'yi taşır · 10.12 bağsız 300 → kart t1 · L · 10.01 iade 1 adet (300) → S234: kart küçülür, vadesi en
    # önce gelen AÇIK taksitten (t1 ödenmiş → t2 300 → 0); kural kilitten bağımsız (iade küçülmesi — ayrı kural yok). Kart toplam 600, ödenen 300 (t1), Kalan 300; bakiye 900 − 300 − 300 = 300; gecikmiş 0.
    # ELLE HESAP DÜZELTMESİ (açıkça — ilk kâhin koşusundan SONRA; değer değişmedi, tanım alanı): küçülmeyle tutarı 0'a inen taksitin satırı kâhinin tanım alanı dışında (§36 Y24-9 (iv) — taksit satırları
    # yazılmaz) → KIK'in taksit1..3 Ödenen'i `elleYok`'a; kart toplamı / ödenen / Kalan değerle kalır.
    YK, BK = [], []
    for k in ("k1", "k2", "k3"):
        E.update({k + ":kart:KIK:toplam": 60000, k + ":kart:KIK:odenen": 30000, k + ":kart:KIK:kalan": 30000, k + ":cari:IK:bakiye": 30000, k + ":cari:IK:gecikmis": 0})
        YK += [k + ":kart:KIK:taksit1:odenen", k + ":kart:KIK:taksit2:odenen", k + ":kart:KIK:taksit3:odenen"]
    BK.append(["kart KIK taksit satırları yazılmadı", "Y24-9 (iv)"])
    E.update({"adim:iki:durum": "ok"})
    # EK (karşılıksız ≤ L evrak + > L bağ — Y33-6 (c)): EKF 1.000 · 05.12 çek 1.000 (bağsız) · 20.12 karşılıksız (kapatıcı değil — S8) · L · 10.01 EKF'ye bağlı 1.000 → L itibarıyla EKF açığı 1.000 (karşılıksız sayılmaz)
    # → bağ EKF'yi kapatır. EKF açık 0; bakiye 1.000 − 1.000 + 1.000 − 1.000 = 0; gecikmiş 0 (kilitli ve kilitsiz aynı).
    for k in ("k1", "k2", "k3"):
        E.update({k + ":fatura:EKF:acik": 0, k + ":cari:EK:bakiye": 0, k + ":cari:EK:gecikmis": 0})
    # SS (satış kartı + öbür kart — Y33-6 (d)): SSF 600 · 02.12 Taksitler kartı KSS 600 (2 × 300, 01.02 / 01.03) SSF'yi taşır · 05.12 stoktan veresiye satış 400 + kendi kartı KSS2 (2 × 200, 01.03 / 01.04) — yalnız KENDİ
    # satışını tüketir · 10.01 bağsız 500 → S2: KSS t1 (01.02) 300; 01.03'te KSS t2 ile KSS2 t1 aynı vade → belge (kart) tarihi KSS (02.12) önce → KSS t2 200. KSS ödenen 500 (300 / 200), Kalan 100; KSS2 ödenen 0, Kalan 400;
    # bakiye 600 + 400 − 500 = 500; gecikmiş 0.
    # ELLE HESAP DÜZELTMESİ (açıkça — ilk kâhin koşusundan SONRA): satışla açılan kart + carinin başka Mevcut Borç kartı kâhinin tanım alanı DIŞINDA (bakım 7 Y7-2 (5) — carinin kuyruğu
    # tanımsız); satış kartının yalnız kendi satışını tüketmesi (Y33-6 (d)) bu kâhinde bu bileşimde denetlenemiyor → kart göstergeleri ve gecikmiş `elleYok`'a; bakiye değerle (500).
    for k in ("k1", "k2", "k3"):
        E.update({k + ":cari:SS:bakiye": 50000})
        YK += [k + ":kart:KSS:odenen", k + ":kart:KSS:kalan", k + ":kart:KSS2:odenen", k + ":kart:KSS2:kalan", k + ":cari:SS:gecikmis"]
    BK.append(["cari SS tanımsız", "Y7-2 (5)"])
    return {"dil": DIL, "ad": "d71-c5c-mahsup-kilit-komsular", "bugun": "2027-01-15",
            "aciklama": "2.5.1 bakım 33 (KARARLAR.md §45 Y33-5 / Y33-6): Mahsup Et (dil eki `mahsup` — iki bağ: satışa bağlı para dışı alacak + alışa bağlı para dışı ödeme; bakiye değişmez) ve kilit sınırı (M: EK-2B "
                        "madde 28 F1 / F2 / F3 örneğinin bağı Mahsup Et — kilitli gecikmiş 0, kilitsiz 10.000; M0 kilitsiz mahsup), S255 yolunda kilit (SK), S234 yolunda kilit (IK), karşılıksız ≤ L evrak + > L bağ (EK), "
                        "satış kartı öbür kartın taksitini almaz (SS). k1 kilitli, k2 kilit kaldırıldı, k3 kilit yeniden. Bugün 15.01.2027.",
            "dayanak": "KARARLAR.md §45 Y33-5, Y33-6; kc33-kararlar.md §2", "adimlar": A, "elleBeklenen": E, "elleYok": YK, "elleBelirsiz": BK}


def d72():
    """SK-63 (§45 Y33-6 (d)) — Tablodan Aktar'ın mevcut borç kartı öbür kartın açık taksitini içine alırsa kâhin SUSAR. Bugün 15.01.2027."""
    A = [
        {"id": "r0", "islem": "sunucu_yeniden", "anahtar": {"legacyTableTransfer": True}},
        {"id": "t", "islem": "tablo_yukle", "sekmeler": [{"ad": "Taksitler", "tur": "taksit", "kayitlar": [
            {"no": "T-1", "isim": "Tuna Aktar", "taksitler": [["2027-02-20", "300"], ["2027-03-20", "300"]]},
            {"no": "T-2", "isim": "Tülay Aktar", "taksitler": [["2027-02-20", "300"], ["2027-03-20", "300"]]}]}]},
        {"id": "c-ta", "islem": "cari_ac", "ad": "TA", "isim": "Tuna Aktar", "kayit": "T-1", "tarih": "2026-11-01"},
        {"id": "c-tb", "islem": "cari_ac", "ad": "TB", "isim": "Tülay Aktar", "kayit": "T-2", "tarih": "2026-11-01"},
        {"id": "tab", "islem": "borc", "cari": "TA", "tutar": "600", "tarih": "2026-12-01"},
        {"id": "tbb", "islem": "borc", "cari": "TB", "tutar": "600", "tarih": "2026-12-01"},
        # TEK taksit (mutasyon taramasından SONRA değişti — açıkça): iki taksitte Tablodan Aktar kartı iki kalem tüketiyor ve kâhinin eski "birden çok kalemi tüketti" susması (C13.4 (11)) SK-63'ü örtüyordu;
        # tek kalemde SK-63 susmasının dişi görünür (mutant 415). Elle değerler aynı.
        {"id": "kta", "islem": "kart_ac", "ad": "KTA", "cari": "TA", "tutar": "600", "taksit": 1, "ilkVade": "2027-02-01", "tarih": "2026-12-02", "mevcut": True},
        {"id": "xta", "islem": "aktar", "ad": "XTA", "kayitlar": ["T-1", "T-2"], "hesapIci": False, "mevcutBorc": True, "tarih": "2026-12-05"},
        {"id": "k1", "islem": "kontrol", "gecikmis": True},
    ]
    # TA: elle Borç 600 · Taksitler kartı KTA 600 Borç'u taşır · Tablodan Aktar T-1 (kalan 600) mevcut borç kartı: carinin bakiyesi 600 ≥ 600 → mevcut borç kartı; açık borç yalnız KTA'nın taksitleri
    # → kart öbür kartın açık taksitini içine alır → SK-63 SUS (carinin kuyruğu tanımsız: gecikmiş yazılmaz). Bakiye 600 (Mevcut Borç kartı borç yazmaz).
    # TB (eşi, öbür kart yok): Borç 600 · T-2 mevcut borç kartı Borç'u taşır → değer: gecikmiş 0 (taksitler ileride), bakiye 600, kart ödenen 0, Kalan 600.
    E = {"k1:cari:TA:bakiye": 60000, "k1:cari:TB:bakiye": 60000, "k1:cari:TB:gecikmis": 0, "k1:kart:T-2:odenen": 0, "k1:kart:T-2:kalan": 60000, "k1:kart:KTA:toplam": 60000}
    Y = ["k1:cari:TA:gecikmis"]
    B = [["SK-63", "T-1"]]
    return {"dil": DIL, "ad": "d72-c5c-sk63-tablodan-aktar-karti", "bugun": "2027-01-15",
            "aciklama": "2.5.1 bakım 33 (KARARLAR.md §45 Y33-6 (d) — SK-63, KULLANICIYA SORULMALI): Tablodan Aktar'ın mevcut borç kartı öbür kartın açık taksitini içine alıyorsa kâhin SUSAR (TA); öbür kart yoksa "
                        "değer (TB). Anahtar açık sunucu (legacyTableTransfer). Bugün 15.01.2027.",
            "dayanak": "KARARLAR.md §45 Y33-6 (d)", "adimlar": A, "elleBeklenen": E, "elleYok": Y, "elleBelirsiz": B}


def d40_duzelt(d):
    """d40 Q8 — SK-59 = A (Y33-1): SUS → değer. Kurulum d68 Y1 ile AYNI (bugün 15.06.2026, aynı tarih ve tutarlar) → aynı elle değerler."""
    # dosyanın kendi biçimi korunur (satır düzenlemesi; JSON yeniden yazılmaz)
    p = os.path.join(d, "d40-c5-s130-sus-bilinen-sinir.json")
    with open(p, encoding="utf-8") as f:
        t = f.read()
    if "bakım 33 (§45 Y33-1" in t:
        return  # zaten güncellendi

    def bir(eski, yeni):
        nonlocal t
        if t.count(eski) != 1:
            raise SystemExit("d40: eşleşme %d — %r" % (t.count(eski), eski[:80]))
        t = t.replace(eski, yeni)

    bir(', "k1:cari:Q8:gecikmis", "k1:kart:KQ8:kalan", "k1:hareket:q8x:kalan", "k1:takvim:hareket:q8x"]', ']')
    bir(',\n  ["cari Q8 tanımsız", "SK-20", "S123 = C", "S135 = C"]\n ]', '\n ]')
    bir('  "k1:kart:KQ8:toplam": 90000,\n', '  "k1:kart:KQ8:toplam": 90000,\n  "k1:cari:Q8:gecikmis": 90000,\n  "k1:kart:KQ8:kalan": 60000,\n  "k1:kart:KQ8:odenen": 30000,\n'
        '  "k1:kart:KQ8:taksit1:odenen": 30000,\n  "k1:kart:KQ8:taksit2:odenen": 0,\n  "k1:kart:KQ8:taksit3:odenen": 0,\n  "k1:hareket:q8x:kalan": 30000,\n'
        '  "k1:takvim:hareket:q8x": "yok",\n  "k1:fatura:Q8F:acik": 30000,\n  "adim:kq8:durum": "ok",\n')
    bir('Q1 / Q1b / Q2 BİLİNEN SINIR",', "Q1 / Q1b / Q2 BİLİNEN SINIR · bakım 33 (§45 Y33-1 — SK-59 = A): Q8 S135'in kendi örneği artık DEĞERLE (kart F + X'i taşır; karta 300 → F açığı 300, "
        'X Kalan 300; gecikmiş 900)",')
    json.loads(t)
    with open(p, "w", encoding="utf-8") as f:
        f.write(t)


def main(argv):
    d = argv[1]
    for fn in (d68, d69, d70, d71, d72):
        sen = fn()
        yaz(d, sen["ad"], sen)
        print("%s: %d adım · %d elleBeklenen + %d elleYok + %d elleBelirsiz" % (sen["ad"], len(sen["adimlar"]), len(sen["elleBeklenen"]), len(sen["elleYok"]), len(sen["elleBelirsiz"])))
    d40_duzelt(d)
    print("d40 Q8 elle tablosu güncellendi (SK-59 = A)")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
