#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Bakım 34 (KARARLAR.md §46): elle senaryolar — kâhin KOŞULMADAN, karar metinlerinden (kc34-kararlar.md §1.1–§1.6, §2) ve §46 yorumundan elle hesaplanmış beklenenler (kuruş).
Yeni: d73 (Değersiz'li caride eksiye götüren değişiklik — S-M2T2-1 / S-M2T2-2 / S-DKM2T3-1, SK-64 SUS, ikinci şüpheli kaydın silinmesi), d74 (Mahsup Et açığı aşamaz — S-KSEML-1, alış kartından),
d75 (kilit zinciri — S-T4-1-K-İ = A, S-T4-1-K = A, SK-65 SUS; Mahsup Et + sonradan yazılan bağsız + kilit). Değişen ESKİ elle tablolar: d69 B8 / B12 (SK-62 / SK-61 SUS → RET), d71 M (Mahsup Et RET).
  python3 -I docs/kanit/2026-11-28/kc34-arac/uret-elle.py test/bagimsiz/cari/senaryolar

ELLE HESAP (kuruş; taban T = F 2.900 (10.09) + Borç 3.400 (12.09) · 17.09 F'ye bağlı 2.876,45 · 17.09 Şüpheliye Al 3.000 · Değersiz 3.000 @17.09):
  bakiye(T) = 290000 + 340000 − 287645 − 300000 = 42355; açık şüpheli 0 (aynı gün sırası al → Değersiz → alacak satırı — §42 Y30-1 / §8).
d73 (bugün 15.10.2026):
  E1  (S-M2T2-1 kararın örneği): + 05.10 bağsız 3.000 → 42355 − 300000 = −257645 (S159 = A kabul) · iptal → B' = −257645 − 290000 = −547645 < 0, < B, ΣD 300000 > 0 → RET (S-DKM2-2); bakiye −257645.
  E1B (aynı, tam iade 06.10) → RET; bakiye −257645.
  E2  (S-M2T2-2 kararın örneği): F 2.900 adet 29 → Düzenle adet 1 = 290000 × 1 / 29 = 10000 → B' = 42355 − 280000 = −237645 → RET; bakiye 42355.
  E2B Düzenle adet 28 = 280000 → B' = 42355 − 10000 = 32355 ≥ 0 → kabul; bakiye 32355.   E2C Düzenle adet 30 = 300000 (artış) → kabul; bakiye 52355.
  E3  (S-DKM2T3-1 kararın örneği): Borç 3.400 sil → B' = 42355 − 340000 = −297645 → RET; bakiye 42355.
  E4  Borç 3.400 → 100 → B' = 42355 − 330000 = −287645 → RET; bakiye 42355.   E5 Borç 3.400 → 3.000 → B' = 2355 ≥ 0 → kabul; bakiye 2355.
  E6  Değersiz'siz cari: F 2.900 + Borç 3.400 − 20.09 bağsız 6.000 = 30000 · Borç sil → −310000 → kabul (kural yalnız Değersiz'li caride).
  E7  kendi borcunu taşıyan kart 6.300 (mevcut değil) · Şüpheliye Al 3.000 · Değersiz 3.000 → 630000 − 300000 = 330000 · kart sil → B' = −300000 → RET; bakiye 330000.
  E8  (SK-64) + 20.09 bağsız 1.000 → −57645 · 21.09 Ödeme 500 → −7645 · Ödeme satırını sil → B' = −57645 < 0, < B → SUS (iki dünya: −57645 / −7645 → bakiye YAZILMAZ; adımın durumu yazılmaz).
  E9  (SK-64) + 20.09 Alacak 100 → 32355 · Alacak 100 → 1.000 → B' = 42355 − 100000 = −57645 → SUS (bakiye yazılmaz).
  E10 Değersiz silinir (bakiye 342355) · Borç 3.400 → 3.200 → 322355 (ΣD = 0 — kural bağlamaz; S155: açık şüpheli ≤ 12355 < 322355) → kabul.
  E11 + 20.09 bağsız 1.000 (−57645) · tam iade → B' = −347645 (B' + ΣD = −47645 < 0 — eski SK-62 alanı) → RET; bakiye −57645.
  E13 (§2 ikinci şüpheli kaydın silinmesi) Borç 6.300 · E13A 3.000 (10.09) · E13B 1.000 (11.09) · Değersiz 3.000 E13A @20.09 → 330000 · E13B (sonra yazılan) silinir → Y33-3 SUS (kâhinin sınırı;
      başka kayıtta Değersiz var ama E13A'nın kalanı 0 — eksiye inmez); iki dünyada bakiye 330000 → YAZILIR; adımın durumu yazılmaz.
d74 (bugün 15.01.2027; kilit yok):
  N1  (S-KSEML-1 kilitsiz) NF1 10.000 (01.11) · bağsız 10.000 (20.11 — NF1'i kapatır) · NA alış 10.000 (06.01) · Mahsup NF1 ↔ NA 10.000 → aS = 0 → RET; NF1 0, NA 1000000, bakiye −1000000.
  N2  (alış kartından) N2S 1.000 · N2A 400 · Mahsup {fatura N2A, karsi N2S} 400 → kabul; N2S 60000, N2A 0, bakiye 60000.
  N3  (alış kartından RET) N3S 1.000 · N3A 500 · bağsız Ödeme 500 (N3A'yı kapatır) · Mahsup {fatura N3A, karsi N3S} 500 → aA = 0 → RET; N3S 100000, N3A 0, bakiye 100000 − 50000 + 50000 = 100000.
  N4  N4S 1.000 · bağsız 700 → aS 300 · N4A 500 · Mahsup 300,01 → RET · Mahsup 300 → kabul; N4S 0, N4A 20000, bakiye −20000.
  N5  N5S 1.000 · N5A 500 · bağsız Ödeme 300 → aA 200 · Mahsup 250 → RET (alış tarafı) · Mahsup 200 → kabul; N5S 80000, N5A 0, bakiye 80000.
  N6  N6S 1.000 · N6S'ye bağlı 400 → aS 600 · N6A 1.000 · Mahsup 600 → kabul; N6S 0, N6A 40000, bakiye −40000.
  N7  N7S 1.000 (02.01) · N7A 1.000 (03.01) · bağsız 1.000 tarihi 10.01 (Mahsup'tan ÖNCE yazıldı) · Mahsup 1.000 tarihi 05.01 → adımın ANINDA aS = 0 (Y34-4 ölçüm anı) → RET; N7S 0, N7A 100000, bakiye −100000.
d75 (bugün 15.01.2027; kilit 31.12.2026 → k1 · İLERİ 10.01.2027 → k2 · GERİ 30.06.2026 → k3 · İLERİ 10.01.2027 → k4 · kaldır → k5):
  T   (S-T4-1 tohum 11 eşdeğeri — d66 T aynen): A (zincir [31.12]): TF 0, TF2 28000, tb 124540, gecikmiş 28000 · madde 24: TF 0, TF2 40800, tb 111740, gecikmiş 40800 · bakiye her yerde 152540.
      k1 A · k2 A (S-T4-1-K-İ = A: L_b(06.01) = 31.12) · k3 madde 24 (Z = [30.06], TF 01.12 > 30.06 — S-T4-1-K = A) · k4 SK-65 SUS (okuma (i) Z = [30.06, 10.01] → madde 24; (ii) {30.06, 31.12, 10.01} → A)
      · k5 madde 24 (kilit yok).
  F   (EK-2B madde 28 F1 / F2 / F3; F2 elle Borç vadeli 31.03): A: FF1 0, fb2 1000000, FF3 0, gecikmiş 0 · madde 24: FF1 0, fb2 0, FF3 1000000, gecikmiş 1000000 · bakiye 1000000. k1 A · k2 A · k3 m24 · k4 SUS · k5 m24.
  G   (bağsız; kilitten etkilenmez) GF 1.000 (01.12) · bağsız 400 (05.01) → GF 60000, gecikmiş 60000, bakiye 60000 her kontrolde (k4 dahil — SK-65 cari başına).
  MH  (Mahsup Et kabul → sonradan yazılan geriye tarihli bağsız → kilit; mutant 411'in dişi) MHF1 10.000 (01.11) · mb Borç 10.000 (05.12, vade 31.03) · MHF3 10.000 (05.01) · MHA alış 10.000 (06.01) ·
      Mahsup MHF1 ↔ MHA 10.000 (07.01; adım anında aS = aA = 10.000 → kabul) · bağsız 10.000 tarihi 20.11 (Mahsup'tan SONRA yazıldı) · kilit. A (L_b = 31.12): mahsubun satış bağı MHF1'in L itibarıyla açığı 0 →
      10.000 bağsız 07.01 → MHF3 kapanır; MHA bağla kapanır → MHF1 0, mb 1000000, MHF3 0, MHA 0, gecikmiş 0 · madde 24: mahsup MHF1'i kapatır, bağsız serbest → 20.11 açık yok → avans → mb (05.12) kapanır →
      MHF3 1000000 açık, gecikmiş 1000000 · bakiye 1000000. k1 A · k2 A · k3 m24 · k4 SUS · k5 m24.
d69 B8 (S-M2T2-1 = A): iptal RET (S-DKM2-2), bakiye −57645 (önceden SK-62 SUS). d69 B12 (S-M2T2-2 = A): Düzenle RET (S-DKM2-2), bakiye 42355 (önceden SK-61 SUS).
d71 M (S-KSEML-1 = A — kararın örneği AYNEN): mahsup RET (S-KSEML-1); k1 / k2 / k3: MF1 0, mb Kalan 1000000, MF3 1000000, MA 1000000, bakiye 1000000; gecikmiş 0 (MA 06.01'de MF3 ile netleşir — C16.2;
  mb vadesi 31.03).
"""
import json
import os
import sys

DIL = "destekofis-cari/3"


def yaz(d, ad, sen):
    with open(os.path.join(d, ad + ".json"), "w", encoding="utf-8") as f:
        json.dump(sen, f, ensure_ascii=False, indent=1)
        f.write("\n")


def taban(A, c, isim, fadet=None):
    """Taban T: F 2.900 (10.09) + Borç 3.400 (12.09) · 17.09 F'ye bağlı 2.876,45 · 17.09 Şüpheliye Al 3.000 · Değersiz 3.000 @17.09."""
    lc = c.lower()
    A.append({"id": "c-" + lc, "islem": "cari_ac", "ad": c, "isim": isim, "tarih": "2026-09-01"})
    f = {"id": "f-" + lc, "islem": "fatura", "ad": "F" + c, "cari": c, "tur": "satis", "tutar": "2900", "tarih": "2026-09-10"}
    if fadet:
        f["adet"] = fadet
    A.append(f)
    A.append({"id": "b-" + lc, "islem": "borc", "cari": c, "tutar": "3400", "tarih": "2026-09-12"})
    A.append({"id": "t-" + lc, "islem": "tahsilat", "cari": c, "tutar": "2876,45", "tarih": "2026-09-17", "fatura": "F" + c})
    A.append({"id": "s-" + lc, "islem": "supheli_al", "ad": "S" + c, "cari": c, "tutar": "3000", "tarih": "2026-09-17"})
    A.append({"id": "d-" + lc, "islem": "degersiz", "supheli": "S" + c, "tutar": "3000", "tarih": "2026-09-17"})


def d73():
    A, E, Y, B = [], {}, [], []
    taban(A, "E1", "Ece Avans İptal")
    taban(A, "E1B", "Efe Avans İade")
    taban(A, "E2", "Ela Düzenle Yüze", fadet=29)
    taban(A, "E2B", "Emre Düzenle Eksiye Değil", fadet=29)
    taban(A, "E2C", "Esra Düzenle Artış", fadet=29)
    taban(A, "E3", "Erdem Borç Sil")
    taban(A, "E4", "Eda Borç Yüze")
    taban(A, "E5", "Erol Borç Eksiye Değil")
    taban(A, "E8", "Ezgi Ödeme Sil")
    taban(A, "E9", "Emin Alacak Artır")
    taban(A, "E10", "Elif Değersiz Silinmiş")
    taban(A, "E11", "Engin Avans İade")
    # E6 Değersiz'siz cari
    A += [{"id": "c-e6", "islem": "cari_ac", "ad": "E6", "isim": "Ender Değersizsiz", "tarih": "2026-09-01"},
          {"id": "f-e6", "islem": "fatura", "ad": "FE6", "cari": "E6", "tur": "satis", "tutar": "2900", "tarih": "2026-09-10"},
          {"id": "b-e6", "islem": "borc", "cari": "E6", "tutar": "3400", "tarih": "2026-09-12"},
          {"id": "t-e6", "islem": "tahsilat", "cari": "E6", "tutar": "6000", "tarih": "2026-09-20"}]
    # E7 kendi borcunu taşıyan kart
    A += [{"id": "c-e7", "islem": "cari_ac", "ad": "E7", "isim": "Eser Kart Sil", "tarih": "2026-09-01"},
          {"id": "k-e7", "islem": "kart_ac", "ad": "KE7", "cari": "E7", "tutar": "6300", "taksit": 2, "ilkVade": "2026-11-12", "tarih": "2026-09-12", "mevcut": False},
          {"id": "s-e7", "islem": "supheli_al", "ad": "SE7", "cari": "E7", "tutar": "3000", "tarih": "2026-09-17"},
          {"id": "d-e7", "islem": "degersiz", "supheli": "SE7", "tutar": "3000", "tarih": "2026-09-17"}]
    # E13 iki şüpheli kayıt — sonra yazılanın silinmesi
    A += [{"id": "c-e13", "islem": "cari_ac", "ad": "E13", "isim": "Erkan İkinci Kayıt Sil", "tarih": "2026-08-01"},
          {"id": "b-e13", "islem": "borc", "cari": "E13", "tutar": "6300", "tarih": "2026-09-01"},
          {"id": "s-e13a", "islem": "supheli_al", "ad": "E13A", "cari": "E13", "tutar": "3000", "tarih": "2026-09-10"},
          {"id": "s-e13b", "islem": "supheli_al", "ad": "E13B", "cari": "E13", "tutar": "1000", "tarih": "2026-09-11"},
          {"id": "d-e13", "islem": "degersiz", "supheli": "E13A", "tutar": "3000", "tarih": "2026-09-20"}]
    # sonraki para satırları (tarih sırasıyla)
    A += [{"id": "t2-e8", "islem": "tahsilat", "cari": "E8", "tutar": "1000", "tarih": "2026-09-20"},
          {"id": "t2-e11", "islem": "tahsilat", "cari": "E11", "tutar": "1000", "tarih": "2026-09-20"},
          {"id": "a-e9", "islem": "alacak", "cari": "E9", "tutar": "100", "tarih": "2026-09-20"},
          {"id": "o-e8", "islem": "odeme", "cari": "E8", "tutar": "500", "tarih": "2026-09-21"},
          {"id": "t2-e1", "islem": "tahsilat", "cari": "E1", "tutar": "3000", "tarih": "2026-10-05"},
          {"id": "t2-e1b", "islem": "tahsilat", "cari": "E1B", "tutar": "3000", "tarih": "2026-10-05"}]
    # değişiklikler
    A += [{"id": "e1i", "islem": "fatura_iptal", "fatura": "FE1"},
          {"id": "e1bi", "islem": "iade", "ad": "IE1B", "fatura": "FE1B", "tarih": "2026-10-06"},
          {"id": "e2e", "islem": "fatura_duzenle", "fatura": "FE2", "adet": 1},
          {"id": "e2be", "islem": "fatura_duzenle", "fatura": "FE2B", "adet": 28},
          {"id": "e2ce", "islem": "fatura_duzenle", "fatura": "FE2C", "adet": 30},
          {"id": "e3s", "islem": "hareket_sil", "hareket": "b-e3"},
          {"id": "e4e", "islem": "hareket_duzenle", "hareket": "b-e4", "tutar": "100"},
          {"id": "e5e", "islem": "hareket_duzenle", "hareket": "b-e5", "tutar": "3000"},
          {"id": "e6s", "islem": "hareket_sil", "hareket": "b-e6"},
          {"id": "e7s", "islem": "kart_sil", "kart": "KE7"},
          {"id": "e8s", "islem": "hareket_sil", "hareket": "o-e8"},
          {"id": "e9e", "islem": "hareket_duzenle", "hareket": "a-e9", "tutar": "1000"},
          {"id": "e10s", "islem": "degersiz_sil", "degersiz": "d-e10"},
          {"id": "e10e", "islem": "hareket_duzenle", "hareket": "b-e10", "tutar": "3200"},
          {"id": "e11i", "islem": "iade", "ad": "IE11", "fatura": "FE11", "tarih": "2026-10-06"},
          {"id": "e13s", "islem": "supheli_sil", "supheli": "E13B"},
          {"id": "k1", "islem": "kontrol"}]
    for c in ("e1", "e1b", "e2", "e2b", "e2c", "e3", "e4", "e5", "e8", "e9", "e10", "e11", "e7", "e13"):
        E["adim:d-%s:durum" % c] = "ok"
    E.update({"adim:t2-e1:durum": "ok", "adim:t2-e1b:durum": "ok", "adim:t2-e8:durum": "ok", "adim:t2-e11:durum": "ok", "adim:a-e9:durum": "ok", "adim:o-e8:durum": "ok",
              "adim:e1i:durum": "ret", "adim:e1i:neden": "S-DKM2-2", "k1:cari:E1:bakiye": -257645,
              "adim:e1bi:durum": "ret", "adim:e1bi:neden": "S-DKM2-2", "k1:cari:E1B:bakiye": -257645,
              "adim:e2e:durum": "ret", "adim:e2e:neden": "S-DKM2-2", "k1:cari:E2:bakiye": 42355,
              "adim:e2be:durum": "ok", "k1:cari:E2B:bakiye": 32355,
              "adim:e2ce:durum": "ok", "k1:cari:E2C:bakiye": 52355,
              "adim:e3s:durum": "ret", "adim:e3s:neden": "S-DKM2-2", "k1:cari:E3:bakiye": 42355,
              "adim:e4e:durum": "ret", "adim:e4e:neden": "S-DKM2-2", "k1:cari:E4:bakiye": 42355,
              "adim:e5e:durum": "ok", "k1:cari:E5:bakiye": 2355,
              "adim:e6s:durum": "ok", "k1:cari:E6:bakiye": -310000,
              "adim:e7s:durum": "ret", "adim:e7s:neden": "S-DKM2-2", "k1:cari:E7:bakiye": 330000,
              "adim:e10s:durum": "ok", "adim:e10e:durum": "ok", "k1:cari:E10:bakiye": 322355,
              "adim:e11i:durum": "ret", "adim:e11i:neden": "S-DKM2-2", "k1:cari:E11:bakiye": -57645,
              "k1:cari:E13:bakiye": 330000})
    Y += ["adim:e8s:durum", "k1:cari:E8:bakiye", "adim:e9e:durum", "k1:cari:E9:bakiye", "adim:e13s:durum",
          "adim:e2be:neden", "adim:e2ce:neden", "adim:e5e:neden", "adim:e6s:neden", "adim:e10e:neden"]
    B += [["cari E8", "SK-64"], ["cari E9", "SK-64"], ["cari E13", "Y33-3", "kâhinin sınırı"]]
    return {"dil": DIL, "ad": "d73-c5c-m2t2-degersiz-eksi-degisiklik", "bugun": "2026-10-15",
            "aciklama": "2.5.1 bakım 34 (KARARLAR.md §46 Y34-1 / Y34-2 / Y34-3 / Y34-8 (a)): Değersiz Alacak satırı olan caride bakiyeyi düşürüp eksiye götüren iptal / iade (S-M2T2-1 = A — 'Değersiz yüzünden' koşulu yok), "
                        "Düzenle ile tutar düşürme (S-M2T2-2 = A), Borç Yaz silme / azaltma ve kendi borcunu taşıyan kartın silinmesi (S-DKM2T3-1 = A) RET (neden S-DKM2-2); artış ve eksiye götürmeyen azalış kabul; "
                        "Ödeme silme / Alacak artırma SK-64 SUS; carinin İKİNCİ şüpheli kaydının silinmesi (Y33-3 SUS). Elle tablo kc34-arac/uret-elle.py — kâhin koşulmadan.",
            "dayanak": "KARARLAR.md §46; kc34-kararlar.md §1.1–§1.3, §2", "adimlar": A, "elleBeklenen": E, "elleYok": Y, "elleBelirsiz": B}


def d74():
    A, E, Y = [], {}, []
    for c, isim in (("N1", "Nail Kapalı Fatura"), ("N2", "Nur Alış Kartından"), ("N3", "Nermin Alış Kapalı"), ("N4", "Necla Kısmi Satış"), ("N5", "Nevzat Kısmi Alış"),
                    ("N6", "Nazlı Bağlı Kısmi"), ("N7", "Nusret Sonra Tarihli Bağsız")):
        A.append({"id": "c-" + c.lower(), "islem": "cari_ac", "ad": c, "isim": isim, "tarih": "2026-10-01"})
    A += [{"id": "nf1", "islem": "fatura", "ad": "NF1", "cari": "N1", "tutar": "10000", "tarih": "2026-11-01"},
          {"id": "n1t", "islem": "tahsilat", "cari": "N1", "tutar": "10000", "tarih": "2026-11-20"},
          {"id": "n2s", "islem": "fatura", "ad": "N2S", "cari": "N2", "tutar": "1000", "tarih": "2027-01-02"},
          {"id": "n3s", "islem": "fatura", "ad": "N3S", "cari": "N3", "tutar": "1000", "tarih": "2027-01-02"},
          {"id": "n4s", "islem": "fatura", "ad": "N4S", "cari": "N4", "tutar": "1000", "tarih": "2027-01-02"},
          {"id": "n5s", "islem": "fatura", "ad": "N5S", "cari": "N5", "tutar": "1000", "tarih": "2027-01-02"},
          {"id": "n6s", "islem": "fatura", "ad": "N6S", "cari": "N6", "tutar": "1000", "tarih": "2027-01-02"},
          {"id": "n7s", "islem": "fatura", "ad": "N7S", "cari": "N7", "tutar": "1000", "tarih": "2027-01-02"},
          {"id": "n2a", "islem": "fatura", "ad": "N2A", "cari": "N2", "tur": "alis", "tutar": "400", "tarih": "2027-01-03"},
          {"id": "n3a", "islem": "fatura", "ad": "N3A", "cari": "N3", "tur": "alis", "tutar": "500", "tarih": "2027-01-03"},
          {"id": "n4t", "islem": "tahsilat", "cari": "N4", "tutar": "700", "tarih": "2027-01-03"},
          {"id": "n5a", "islem": "fatura", "ad": "N5A", "cari": "N5", "tur": "alis", "tutar": "500", "tarih": "2027-01-03"},
          {"id": "n6t", "islem": "tahsilat", "cari": "N6", "tutar": "400", "tarih": "2027-01-03", "fatura": "N6S"},
          {"id": "n7a", "islem": "fatura", "ad": "N7A", "cari": "N7", "tur": "alis", "tutar": "1000", "tarih": "2027-01-03"},
          {"id": "n3o", "islem": "odeme", "cari": "N3", "tutar": "500", "tarih": "2027-01-04"},
          {"id": "n4a", "islem": "fatura", "ad": "N4A", "cari": "N4", "tur": "alis", "tutar": "500", "tarih": "2027-01-04"},
          {"id": "n5o", "islem": "odeme", "cari": "N5", "tutar": "300", "tarih": "2027-01-04"},
          {"id": "n6a", "islem": "fatura", "ad": "N6A", "cari": "N6", "tur": "alis", "tutar": "1000", "tarih": "2027-01-04"},
          {"id": "na", "islem": "fatura", "ad": "NA", "cari": "N1", "tur": "alis", "tutar": "10000", "tarih": "2027-01-06"},
          {"id": "n7t", "islem": "tahsilat", "cari": "N7", "tutar": "1000", "tarih": "2027-01-10"},
          {"id": "n2m", "islem": "mahsup", "fatura": "N2A", "karsi": "N2S", "tutar": "400", "tarih": "2027-01-05"},
          {"id": "n3m", "islem": "mahsup", "fatura": "N3A", "karsi": "N3S", "tutar": "500", "tarih": "2027-01-05"},
          {"id": "n4m1", "islem": "mahsup", "fatura": "N4S", "karsi": "N4A", "tutar": "300,01", "tarih": "2027-01-05"},
          {"id": "n4m2", "islem": "mahsup", "fatura": "N4S", "karsi": "N4A", "tutar": "300", "tarih": "2027-01-06"},
          {"id": "n5m1", "islem": "mahsup", "fatura": "N5S", "karsi": "N5A", "tutar": "250", "tarih": "2027-01-05"},
          {"id": "n5m2", "islem": "mahsup", "fatura": "N5S", "karsi": "N5A", "tutar": "200", "tarih": "2027-01-06"},
          {"id": "n6m", "islem": "mahsup", "fatura": "N6S", "karsi": "N6A", "tutar": "600", "tarih": "2027-01-05"},
          {"id": "n7m", "islem": "mahsup", "fatura": "N7S", "karsi": "N7A", "tutar": "1000", "tarih": "2027-01-05"},
          {"id": "n1m", "islem": "mahsup", "fatura": "NF1", "karsi": "NA", "tutar": "10000", "tarih": "2027-01-10"},
          {"id": "k1", "islem": "kontrol"}]
    E.update({"adim:n1m:durum": "ret", "adim:n1m:neden": "S-KSEML-1", "k1:fatura:NF1:acik": 0, "k1:fatura:NA:acik": 1000000, "k1:cari:N1:bakiye": -1000000,
              "adim:n2m:durum": "ok", "k1:fatura:N2S:acik": 60000, "k1:fatura:N2A:acik": 0, "k1:cari:N2:bakiye": 60000,
              "adim:n3m:durum": "ret", "adim:n3m:neden": "S-KSEML-1", "k1:fatura:N3S:acik": 100000, "k1:fatura:N3A:acik": 0, "k1:cari:N3:bakiye": 100000,
              "adim:n4m1:durum": "ret", "adim:n4m1:neden": "S-KSEML-1", "adim:n4m2:durum": "ok", "k1:fatura:N4S:acik": 0, "k1:fatura:N4A:acik": 20000, "k1:cari:N4:bakiye": -20000,
              "adim:n5m1:durum": "ret", "adim:n5m1:neden": "S-KSEML-1", "adim:n5m2:durum": "ok", "k1:fatura:N5S:acik": 80000, "k1:fatura:N5A:acik": 0, "k1:cari:N5:bakiye": 80000,
              "adim:n6m:durum": "ok", "k1:fatura:N6S:acik": 0, "k1:fatura:N6A:acik": 40000, "k1:cari:N6:bakiye": -40000,
              "adim:n7m:durum": "ret", "adim:n7m:neden": "S-KSEML-1", "k1:fatura:N7S:acik": 0, "k1:fatura:N7A:acik": 100000, "k1:cari:N7:bakiye": -100000})
    Y += ["adim:n2m:neden", "adim:n4m2:neden", "adim:n5m2:neden", "adim:n6m:neden"]
    return {"dil": DIL, "ad": "d74-c5c-kseml-mahsup-acik-siniri", "bugun": "2027-01-15",
            "aciklama": "2.5.1 bakım 34 (KARARLAR.md §46 Y34-4 / Y34-8 (b)): Mahsup Et yalnız iki faturanın adım anındaki açığına (S-KSEML-1 = A) — aşarsa RET (neden S-KSEML-1); satış (N1, N4, N7) ve alış (N3, N5) tarafı, "
                        "kuruş sınırı, faturaya bağlı tahsilatla kısmen kapanmış fatura (N6), Mahsup Et'in ALIŞ faturasının kartından açılması (N2, N3 — `fatura` = formun açıldığı fatura). Kilit yok. "
                        "Elle tablo kc34-arac/uret-elle.py — kâhin koşulmadan.",
            "dayanak": "KARARLAR.md §46; kc34-kararlar.md §1.4, §2", "adimlar": A, "elleBeklenen": E, "elleYok": Y, "elleBelirsiz": []}


def d75():
    A, E, Y, B = [], {}, [], []
    for c, isim, t in (("T", "Tülin Kilit İleri", None), ("F", "Ferda Kilit İleri", None), ("G", "Gül Bağsız", None), ("MH", "Mahir Mahsup Sonra Bağsız", None)):
        A.append({"id": "c-" + c.lower(), "islem": "cari_ac", "ad": c, "isim": isim, "tarih": "2026-10-01"})
    # kilitten önce yazılanlar (tarih sırası; MH'nin > L mahsubu ve geriye tarihli bağsızı kilitten ÖNCE — d66 H düzeni)
    A += [{"id": "ff1", "islem": "fatura", "ad": "FF1", "cari": "F", "tutar": "10000", "tarih": "2026-11-01"},
          {"id": "mhf1", "islem": "fatura", "ad": "MHF1", "cari": "MH", "tutar": "10000", "tarih": "2026-11-01"},
          {"id": "fp", "islem": "tahsilat", "cari": "F", "tutar": "10000", "tarih": "2026-11-20"},
          {"id": "tf", "islem": "fatura", "ad": "TF", "cari": "T", "tutar": "350,40", "adet": 2, "tarih": "2026-12-01"},
          {"id": "gf", "islem": "fatura", "ad": "GF", "cari": "G", "tutar": "1000", "tarih": "2026-12-01"},
          {"id": "tb", "islem": "borc", "cari": "T", "tutar": "1245,40", "tarih": "2026-12-05", "vade": "2027-01-19"},
          {"id": "fb2", "islem": "borc", "cari": "F", "tutar": "10000", "tarih": "2026-12-05", "vade": "2027-03-31"},
          {"id": "mb", "islem": "borc", "cari": "MH", "tutar": "10000", "tarih": "2026-12-05", "vade": "2027-03-31"},
          {"id": "ti", "islem": "iade", "ad": "TI", "fatura": "TF", "adet": 1, "tarih": "2026-12-10"},
          {"id": "th", "islem": "tahsilat", "cari": "T", "tutar": "175,20", "tarih": "2026-12-15", "yol": "havale"},
          {"id": "tf2", "islem": "fatura", "ad": "TF2", "cari": "T", "tutar": "408", "tarih": "2026-12-22"},
          {"id": "mhf3", "islem": "fatura", "ad": "MHF3", "cari": "MH", "tutar": "10000", "tarih": "2027-01-05"},
          {"id": "mha", "islem": "fatura", "ad": "MHA", "cari": "MH", "tur": "alis", "tutar": "10000", "tarih": "2027-01-06"},
          {"id": "mhm", "islem": "mahsup", "fatura": "MHF1", "karsi": "MHA", "tutar": "10000", "tarih": "2027-01-07"},
          {"id": "mhp", "islem": "tahsilat", "cari": "MH", "tutar": "10000", "tarih": "2026-11-20"},
          {"id": "kilit1", "islem": "donem_kilitle", "tarih": "2026-12-31"},
          {"id": "ff3", "islem": "fatura", "ad": "FF3", "cari": "F", "tutar": "10000", "tarih": "2027-01-05"},
          {"id": "gt", "islem": "tahsilat", "cari": "G", "tutar": "400", "tarih": "2027-01-05"},
          {"id": "tt", "islem": "tahsilat", "cari": "T", "tutar": "128", "tarih": "2027-01-06", "fatura": "TF"},
          {"id": "ft", "islem": "tahsilat", "cari": "F", "tutar": "10000", "tarih": "2027-01-10", "fatura": "FF1"},
          {"id": "k1", "islem": "kontrol", "gecikmis": True},
          {"id": "kilit2", "islem": "donem_kilitle", "tarih": "2027-01-10"},
          {"id": "k2", "islem": "kontrol", "gecikmis": True},
          {"id": "kilit3", "islem": "donem_kilitle", "tarih": "2026-06-30"},
          {"id": "k3", "islem": "kontrol", "gecikmis": True},
          {"id": "kilit4", "islem": "donem_kilitle", "tarih": "2027-01-10"},
          {"id": "k4", "islem": "kontrol", "gecikmis": True},
          {"id": "kilit5", "islem": "donem_kilitle", "tarih": ""},
          {"id": "k5", "islem": "kontrol", "gecikmis": True}]
    TA = {"fatura:TF:acik": 0, "fatura:TF2:acik": 28000, "hareket:tb:kalan": 124540, "cari:T:gecikmis": 28000}
    TB = {"fatura:TF:acik": 0, "fatura:TF2:acik": 40800, "hareket:tb:kalan": 111740, "cari:T:gecikmis": 40800}
    FA = {"fatura:FF1:acik": 0, "hareket:fb2:kalan": 1000000, "fatura:FF3:acik": 0, "cari:F:gecikmis": 0}
    FB = {"fatura:FF1:acik": 0, "hareket:fb2:kalan": 0, "fatura:FF3:acik": 1000000, "cari:F:gecikmis": 1000000}
    MA = {"fatura:MHF1:acik": 0, "hareket:mb:kalan": 1000000, "fatura:MHF3:acik": 0, "fatura:MHA:acik": 0, "cari:MH:gecikmis": 0}
    MB = {"fatura:MHF1:acik": 0, "hareket:mb:kalan": 0, "fatura:MHF3:acik": 1000000, "fatura:MHA:acik": 0, "cari:MH:gecikmis": 1000000}
    G = {"fatura:GF:acik": 60000, "cari:G:gecikmis": 60000, "cari:G:bakiye": 60000}
    for k, durum in (("k1", "A"), ("k2", "A"), ("k3", "B"), ("k4", "SUS"), ("k5", "B")):
        for anahtar, v in G.items():
            E["%s:%s" % (k, anahtar)] = v
        for c, bak in (("T", 152540), ("F", 1000000), ("MH", 1000000)):
            E["%s:cari:%s:bakiye" % (k, c)] = bak
        for a_, b_ in ((TA, TB), (FA, FB), (MA, MB)):
            for anahtar in a_:
                if durum == "SUS":
                    Y.append("%s:%s" % (k, anahtar))
                else:
                    E["%s:%s" % (k, anahtar)] = (a_ if durum == "A" else b_)[anahtar]
    E["adim:mhm:durum"] = "ok"
    E["adim:tt:durum"] = "ok"
    E["adim:ft:durum"] = "ok"
    B += [["cari T", "SK-65"], ["cari F", "SK-65"], ["cari MH", "SK-65"]]
    return {"dil": DIL, "ad": "d75-c5c-kilit-ileri-zincir", "bugun": "2027-01-15",
            "aciklama": "2.5.1 bakım 34 (KARARLAR.md §46 Y34-6): kilit zinciri — S-T4-1-K-İ = A (kilit İLERİ alınınca bağın sınırı bağın tarihinden önceki son kilit günü: k2 = k1), S-T4-1-K = A (GERİ alınınca güncel kilit: "
                        "k3 madde 24; kaldırılınca k5 madde 24), SK-65 SUS (geri almadan sonra yeniden ileri: k4); T = S-T4-1'in tohum 11 eşdeğeri (d66 T), F = EK-2B madde 28 F1 / F2 / F3, G bağsız (k4'te de yazılır), "
                        "MH = Mahsup Et kabul → geriye tarihli bağsız → kilit (Y34-4 son paragraf; mutant 411'in dişi). Elle tablo kc34-arac/uret-elle.py — kâhin koşulmadan.",
            "dayanak": "KARARLAR.md §46; kc34-kararlar.md §1.6", "adimlar": A, "elleBeklenen": E, "elleYok": Y, "elleBelirsiz": B}


def d69_duzelt(d):
    p = os.path.join(d, "d69-c5c-dkm2-2-degersiz-iptal-iade.json")
    with open(p, encoding="utf-8") as f:
        s = json.load(f)
    E = s["elleBeklenen"]
    # S-M2T2-1 = A (§46 Y34-1): B8 — B' + ΣD < 0 (SK-62 SUS) → RET; bakiye −576,45 (taban 423,55 − 20.09 bağsız 1.000)
    E["adim:b8i:durum"] = "ret"
    E["adim:b8i:neden"] = "S-DKM2-2"
    E["k1:cari:B8:bakiye"] = -57645
    # S-M2T2-2 = A (§46 Y34-2): B12 — Düzenle 2 → 1 adet (2.900 → 1.450; B' = −1.026,45) → RET; bakiye 423,55
    E["adim:b12e:durum"] = "ret"
    E["adim:b12e:neden"] = "S-DKM2-2"
    E["k1:cari:B12:bakiye"] = 42355
    s["elleYok"] = [k for k in s["elleYok"] if k not in ("adim:b8i:durum", "k1:cari:B8:bakiye", "adim:b12e:durum", "k1:cari:B12:bakiye")]
    s["elleBelirsiz"] = [b for b in s["elleBelirsiz"] if b not in (["cari B8", "SK-62"], ["cari B12", "SK-61"])]
    with open(p, "w", encoding="utf-8") as f:
        json.dump(s, f, ensure_ascii=False, indent=1)
        f.write("\n")


def d71_duzelt(d):
    p = os.path.join(d, "d71-c5c-mahsup-kilit-komsular.json")
    with open(p, encoding="utf-8") as f:
        s = json.load(f)
    E = s["elleBeklenen"]
    # S-KSEML-1 = A (§46 Y34-4) — kararın örneği AYNEN: MF1 bağsız tahsilatla kapanmış → Mahsup Et RET; MA açık 10.000, MF3 açık 10.000, elle Borç Kalan 10.000
    E["adim:mm:durum"] = "ret"
    E["adim:mm:neden"] = "S-KSEML-1"
    for k in ("k1", "k2", "k3"):
        E["%s:fatura:MF1:acik" % k] = 0
        E["%s:hareket:mb:kalan" % k] = 1000000
        E["%s:fatura:MF3:acik" % k] = 1000000
        E["%s:fatura:MA:acik" % k] = 1000000
        E["%s:cari:M:bakiye" % k] = 1000000
        E["%s:cari:M:gecikmis" % k] = 0
    with open(p, "w", encoding="utf-8") as f:
        json.dump(s, f, ensure_ascii=False, indent=1)
        f.write("\n")


def main(argv):
    d = argv[1]
    for sen in (d73(), d74(), d75()):
        yaz(d, sen["ad"], sen)
    d69_duzelt(d)
    d71_duzelt(d)
    print("yazıldı: d73, d74, d75; düzeltildi: d69 B8 / B12, d71 M")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
