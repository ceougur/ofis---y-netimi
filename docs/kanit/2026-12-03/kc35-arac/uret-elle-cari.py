"""kc35: cari kâhini bakım 35 elle senaryoları — beklenenler ELLE (kâhin koşulmadan; hesap yorumlarda). python3 -I uret-elle-cari.py <senaryolar klasörü>"""
import json
import os
import sys

HEDEF = sys.argv[1]
DIL = "destekofis-cari/3"


def yaz(ad, bugun, aciklama, dayanak, adimlar, beklenen, yok=None, belirsiz=None):
    d = {"dil": DIL, "ad": ad, "bugun": bugun, "aciklama": aciklama, "dayanak": dayanak, "adimlar": adimlar, "elleBeklenen": beklenen}
    if yok:
        d["elleYok"] = yok
    if belirsiz:
        d["elleBelirsiz"] = belirsiz
    with open(os.path.join(HEDEF, ad + ".json"), "w", encoding="utf-8") as f:
        f.write(json.dumps({k: d[k] for k in ("dil", "ad", "bugun", "aciklama", "dayanak")}, ensure_ascii=False)[:-1] + ', "adimlar": [\n')
        f.write(",\n".join(json.dumps(a, ensure_ascii=False) for a in adimlar) + "],\n")
        f.write(json.dumps({k: d[k] for k in d if k.startswith("elle")}, ensure_ascii=False)[1:] + "\n")


def cari(ad, isim, tur=None, tarih="2026-09-01"):
    a = {"id": "c-" + ad.lower(), "islem": "cari_ac", "ad": ad, "isim": isim, "tarih": tarih}
    if tur:
        a["tur"] = tur
    return a


def kalem(tutar, tarih, gun, cari_, kisi, etiket="Verilen Avans (Karşılığı Girilmedi)"):
    return {"amount": tutar, "dueDate": tarih, "direction": "in", "label": etiket, "state": "overdue" if gun < 0 else "today" if gun == 0 else "upcoming",
            "days": gun, "cari": cari_, "person": kisi}


# ───────────── gp01 — Gider Ödemesi: ortak örnek, S-PG-3, aynı gün Borç Yaz, geriye tarihli alış, RET'ler (bugün 02.12.2026)
A = [cari("E", "Ev Sahibi Kira", "diger"), cari("P", "Pınar Kira Aşan", "diger"), cari("B", "Bora Aynı Gün", "tedarikci"),
     cari("G", "Gül Geriye Tarihli Alış", "tedarikci"), cari("M", "Murat Müşteri"), cari("T", "Tuncay Bağlı", "tedarikci"),
     {"id": "pa", "islem": "alacak", "cari": "P", "tutar": "3000", "tarih": "2026-10-01"},
     {"id": "eo", "islem": "odeme", "cari": "E", "tutar": "9000", "tarih": "2026-10-16", "gider": True, "giderTuru": "Kira"},
     {"id": "po", "islem": "odeme", "cari": "P", "tutar": "12000", "tarih": "2026-10-16", "gider": True, "giderTuru": "Kira"},
     {"id": "bb", "islem": "borc", "cari": "B", "tutar": "2000", "tarih": "2026-10-20"},
     {"id": "bo", "islem": "odeme", "cari": "B", "tutar": "5000", "tarih": "2026-10-20", "gider": True, "giderTuru": "Nakliye ve Kargo"},
     {"id": "ta", "islem": "fatura", "ad": "TA", "cari": "T", "tur": "alis", "tutar": "2000", "tarih": "2026-11-01"},
     {"id": "go", "islem": "odeme", "cari": "G", "tutar": "4000", "tarih": "2026-11-05", "gider": True, "giderTuru": "Reklam ve Pazarlama"},
     {"id": "ga", "islem": "fatura", "ad": "GA", "cari": "G", "tur": "alis", "tutar": "1500", "tarih": "2026-11-01"},
     {"id": "mo", "islem": "odeme", "cari": "M", "tutar": "1000", "tarih": "2026-11-10", "gider": True},
     {"id": "to", "islem": "odeme", "cari": "T", "tutar": "2000", "tarih": "2026-11-10", "fatura": "TA", "gider": True},
     {"id": "dm", "islem": "odeme", "cari": "E", "tutar": "500", "tarih": "2026-11-20", "gider": True, "giderTuru": "Demirbaş"},
     {"id": "k1", "islem": "kontrol", "gecikmis": True}]
B = {
    # ortak örnek (G4): tam gider ödemesi — A 0, K 9.000, net 0 → bakiye 0, kalem yok; Kasa brüt −9.000
    "adim:eo:durum": "ok", "k1:cari:E:bakiye": 0, "k1:cari:E:gecikmis": 0, "k1:takvim:hareket:eo": "yok", "k1:vadeTakip:hareket:eo": "yok", "k1:projeksiyon:hareket:eo": "yok",
    # S-PG-3: 01.10 Alacak 3.000 + 16.10 ödeme 12.000 → A 3.000 (alacak kapanır), K 9.000 → bakiye −3.000 + 3.000 = 0
    "adim:po:durum": "ok", "k1:cari:P:bakiye": 0, "k1:hareket:pa:kalan": 0, "k1:takvim:hareket:po": "yok",
    # aynı gün Borç Yaz (carinin borcu — alacak tarafı) karşılığa dokunmaz: A 0 → K 5.000, net 0; Borç 2.000 açık, vadesiz → belge günü, gecikmiş
    "adim:bo:durum": "ok", "k1:cari:B:bakiye": 200000, "k1:hareket:bb:kalan": 200000, "k1:cari:B:gecikmis": 200000, "k1:takvim:hareket:bo": "yok",
    # ödemeden SONRA girilen, ödemeden önceye tarihli alış: A kayıtta sabit (0) → fatura açık 1.500, karşılık kapalı; bakiye −1.500
    "adim:go:durum": "ok", "adim:ga:durum": "ok", "k1:fatura:GA:acik": 150000, "k1:cari:G:bakiye": -150000, "k1:takvim:hareket:go": "yok",
    # RET'ler (G9 Müşteri; G9 faturaya bağlı; S-PG-1 listede olmayan tür) — hiçbir satır yazılmaz
    "adim:mo:durum": "ret", "adim:mo:neden": "G9", "k1:cari:M:bakiye": 0,
    "adim:to:durum": "ret", "adim:to:neden": "G9", "k1:fatura:TA:acik": 200000, "k1:cari:T:bakiye": -200000,
    "adim:dm:durum": "ret", "adim:dm:neden": "S-PG-1",
    # Kasa brüt: −9.000 − 12.000 − 5.000 − 4.000 = −30.000
    "k1:kasa": -3000000,
}
yaz("gp01-c5c-gider-odemesi-temel", "2026-12-02",
    "2.5.2 bakım 35 (KARARLAR.md §47 Y35-1 … Y35-3, Y35-7): Gider Ödemesi (YAPIM AŞAMASI — programda bugün yok) — ortak örnek (G4), S-PG-3 (G2), aynı gün Borç Yaz, ödemeden sonra girilen geriye tarihli alış, "
    "RET'ler (G9 Müşteri, G9 faturaya bağlı, S-PG-1 Demirbaş). Elle tablo kc35-a/arac/uret-elle-cari.py — kâhin koşulmadan.", "KARARLAR.md §47; kc35-kararlar.md §1.1", A, B)

# ───────────── gp02 — düzeltme, sil / geri al, karşılık kimliği (G5), işaret kaldırma, tarih / cari taşıma, kilit (G11)
A = [cari("P2", "Pelin Düzeltme", "diger"), cari("S", "Selin Sil", "diger"), cari("I", "İlker İşaret Kaldır", "diger"), cari("D", "Deniz Tarih Taşı", "diger"),
     cari("C1", "Cem Taşınan", "diger"), cari("C2", "Cenk Yeni Cari", "tedarikci"), cari("K", "Kemal Kilit", "diger"), cari("S2", "Sevda Kilitli Geri", "diger"),
     {"id": "p2a", "islem": "alacak", "cari": "P2", "tutar": "3000", "tarih": "2026-10-01"},
     {"id": "da", "islem": "alacak", "cari": "D", "tutar": "3000", "tarih": "2026-10-01"},
     {"id": "pd", "islem": "odeme", "cari": "P2", "tutar": "12000", "tarih": "2026-10-16", "gider": True, "giderTuru": "Kira"},
     {"id": "ss", "islem": "odeme", "cari": "S", "tutar": "9000", "tarih": "2026-10-16", "gider": True, "giderTuru": "Kira"},
     {"id": "ik", "islem": "odeme", "cari": "I", "tutar": "9000", "tarih": "2026-10-16", "gider": True, "giderTuru": "Kira"},
     {"id": "dt", "islem": "odeme", "cari": "D", "tutar": "12000", "tarih": "2026-10-16", "gider": True, "giderTuru": "Kira"},
     {"id": "ct", "islem": "odeme", "cari": "C1", "tutar": "9000", "tarih": "2026-10-16", "gider": True, "giderTuru": "Kira"},
     {"id": "kk", "islem": "odeme", "cari": "K", "tutar": "9000", "tarih": "2026-10-16", "gider": True, "giderTuru": "Kira"},
     {"id": "s2o", "islem": "odeme", "cari": "S2", "tutar": "9000", "tarih": "2026-10-16", "gider": True},
     {"id": "pdd", "islem": "odeme_duzenle", "odeme": "pd", "tutar": "10000"},
     {"id": "ssil", "islem": "hareket_sil", "hareket": "ss"},
     {"id": "g5a", "islem": "hareket_sil", "hareket": "dt:k"},
     {"id": "g5b", "islem": "hareket_duzenle", "hareket": "dt:k", "tutar": "100"},
     {"id": "ikd", "islem": "odeme_duzenle", "odeme": "ik", "gider": False},
     {"id": "dtd", "islem": "odeme_duzenle", "odeme": "dt", "tarih": "2026-10-20"},
     {"id": "ctd", "islem": "odeme_duzenle", "odeme": "ct", "cari": "C2"},
     {"id": "s2sil", "islem": "hareket_sil", "hareket": "s2o"},
     {"id": "k1", "islem": "kontrol", "gecikmis": True},
     {"id": "sgy", "islem": "hareket_geri_yukle", "hareket": "ss"},
     {"id": "kilit", "islem": "donem_kilitle", "tarih": "2026-10-31"},
     {"id": "kks", "islem": "hareket_sil", "hareket": "kk"},
     {"id": "kkd", "islem": "odeme_duzenle", "odeme": "kk", "tutar": "8000"},
     {"id": "kky", "islem": "odeme", "cari": "K", "tutar": "1000", "tarih": "2026-10-25", "gider": True},
     {"id": "s2g", "islem": "hareket_geri_yukle", "hareket": "s2o"},
     {"id": "dt2", "islem": "odeme_duzenle", "odeme": "dt", "tarih": "2026-11-05"},
     {"id": "k2", "islem": "kontrol", "gecikmis": True}]
B = {
    # S-PG-8: 12.000 → 10.000; A 3.000 sabit → K 7.000; bakiye 0; Kasa +2.000
    "adim:pdd:durum": "ok", "k1:cari:P2:bakiye": 0, "k1:hareket:p2a:kalan": 0, "k1:takvim:hareket:pd": "yok",
    # sil: çift birlikte (bakiye 0); geri yükle: çift birlikte döner (bakiye 0)
    "adim:ssil:durum": "ok", "k1:cari:S:bakiye": 0, "adim:sgy:durum": "ok", "k2:cari:S:bakiye": 0, "k2:takvim:hareket:ss": "yok",
    # G5: karşılık (`<ödeme>:k`) tek başına silinemez / düzeltilemez
    "adim:g5a:durum": "ret", "adim:g5a:neden": "G5", "adim:g5b:durum": "ret", "adim:g5b:neden": "G5",
    # işaret kaldırma: karşılık silinir, ödeme bağsız 9.000 → verilen avans (etiket G8; Diğer cari), bakiye +9.000
    "adim:ikd:durum": "ok", "k1:cari:I:bakiye": 900000,
    "k1:takvim:hareket:ik": kalem(900000, "2026-10-16", -47, "I", "İlker İşaret Kaldır"),
    "k1:vadeTakip:hareket:ik": {"amount": 900000, "date": "2026-10-16", "direction": "in"},
    # tarih taşıma: A 3.000 sabit; bakiye 0
    "adim:dtd:durum": "ok", "k1:cari:D:bakiye": 0, "k1:hareket:da:kalan": 0,
    # cari taşıma (A 0): çift birlikte C2'ye; C1 boş, C2 bakiye 0
    "adim:ctd:durum": "ok", "k1:cari:C1:bakiye": 0, "k1:cari:C2:bakiye": 0, "k1:takvim:hareket:ct": "yok",
    "adim:s2sil:durum": "ok", "k1:cari:S2:bakiye": 0,
    # Kasa k1: −(12 + 9 + 9 + 12 + 9 + 9 + 9) bin + 2.000 (düzeltme) + 9.000 (S sil) + 9.000 (S2 sil) = −49.000
    "k1:kasa": -4900000,
    # kilit 31.10 (G11): kilitli dönemdeki çift silinemez / düzeltilemez / geri yüklenemez; kilitli döneme işaretli ödeme yazılmaz; tarih ≤ L → RET
    "adim:kks:durum": "ret", "adim:kks:neden": "G11", "adim:kkd:durum": "ret", "adim:kkd:neden": "G11", "adim:kky:durum": "ret", "adim:kky:neden": "G11",
    "adim:s2g:durum": "ret", "adim:s2g:neden": "G11", "adim:dt2:durum": "ret", "adim:dt2:neden": "G11",
    "k2:cari:K:bakiye": 0, "k2:cari:S2:bakiye": 0, "k2:cari:D:bakiye": 0,
    # Kasa k2: −49.000 − 9.000 (S geri yüklendi) = −58.000
    "k2:kasa": -5800000,
}
yaz("gp02-c5c-gider-odemesi-duzelt-sil-kilit", "2026-12-02",
    "2.5.2 bakım 35 (KARARLAR.md §47 Y35-4, Y35-5, Y35-7, Y35-1 G11): Gider Ödemesi (YAPIM AŞAMASI) — düzeltme 12.000 → 10.000 (S-PG-8 = A, K 7.000), sil / geri al (çift birlikte), karşılık kimliği "
    "RET G5, işaret kaldırma (bağsız ödeme — G8 etiketi), tarih ve cari taşıma, Dönem Kilidi RET G11 (sil / düzelt / yeni / geri yükle). Elle tablo kc35-a/arac/uret-elle-cari.py — kâhin koşulmadan.",
    "KARARLAR.md §47; kc35-kararlar.md §1.1", A, B)

# ───────────── gp03 — sonradan Karşılığını Yaz (tek / toplu; kısmen kapanmış; S-PG-5 kilit), SUS'lar (Y35-9 (a) Müşteri, (b) A > 0 cari taşıma)
A = [cari("A1", "Aslı Tek Kalem", "diger"), cari("A2", "Ayla Kısmi Kapanmış", "tedarikci"), cari("A3", "Ahmet Toplu", "diger"), cari("L1", "Leyla Kilitli", "diger"),
     cari("M1", "Mine Müşteri İade"), cari("X1", "Xenia Taşıma Açık", "diger"), cari("X2", "Xavier Yeni", "diger"),
     {"id": "l1o", "islem": "odeme", "cari": "L1", "tutar": "9000", "tarih": "2026-10-16"},
     {"id": "xa", "islem": "alacak", "cari": "X1", "tutar": "3000", "tarih": "2026-10-01"},
     {"id": "xo", "islem": "odeme", "cari": "X1", "tutar": "12000", "tarih": "2026-10-16", "gider": True, "giderTuru": "Kira"},
     {"id": "a2f", "islem": "fatura", "ad": "A2F", "cari": "A2", "tur": "alis", "tutar": "4000", "tarih": "2026-11-01"},
     {"id": "a3o", "islem": "odeme", "cari": "A3", "tutar": "2000", "tarih": "2026-11-05"},
     {"id": "a1o", "islem": "odeme", "cari": "A1", "tutar": "9000", "tarih": "2026-11-10"},
     {"id": "a2o", "islem": "odeme", "cari": "A2", "tutar": "9000", "tarih": "2026-11-10"},
     {"id": "m1o", "islem": "odeme", "cari": "M1", "tutar": "500", "tarih": "2026-11-10"},
     {"id": "k0", "islem": "kontrol", "gecikmis": True},
     {"id": "kilit", "islem": "donem_kilitle", "tarih": "2026-10-31"},
     {"id": "ky1", "islem": "karsiligini_yaz", "odemeler": ["l1o"]},
     {"id": "ky2", "islem": "karsiligini_yaz", "odemeler": ["a1o", "a2o", "a3o", "l1o"], "giderTuru": "Kira"},
     {"id": "k1", "islem": "kontrol", "gecikmis": True},
     {"id": "kilit0", "islem": "donem_kilitle", "tarih": ""},
     {"id": "ky3", "islem": "karsiligini_yaz", "odemeler": ["l1o"]},
     {"id": "kym", "islem": "karsiligini_yaz", "odemeler": ["m1o"]},
     {"id": "xd", "islem": "odeme_duzenle", "odeme": "xo", "cari": "X2"},
     {"id": "k2", "islem": "kontrol", "gecikmis": True}]
B = {
    # k0: karşılıksız ödemeler verilen avans (G8 etiketi — Diğer / Tedarikçi); A2: 9.000 − 4.000 (alış önce, ödeme kapatır) = 5.000 avans
    "k0:cari:A1:bakiye": 900000, "k0:takvim:hareket:a1o": kalem(900000, "2026-11-10", -22, "A1", "Aslı Tek Kalem"),
    "k0:cari:A2:bakiye": 500000, "k0:fatura:A2F:acik": 0, "k0:takvim:hareket:a2o": kalem(500000, "2026-11-10", -22, "A2", "Ayla Kısmi Kapanmış"),
    "k0:cari:A3:bakiye": 200000, "k0:cari:L1:bakiye": 900000, "k0:takvim:hareket:l1o": kalem(900000, "2026-10-16", -47, "L1", "Leyla Kilitli"),
    "k0:cari:X1:bakiye": 0, "k0:hareket:xa:kalan": 0,
    # S-PG-5: kilit 31.10 → l1o (16.10) YAZILAMAYAN (kilit); sayılar değişmez
    "adim:ky1:durum": "ok", "adim:ky1:yazilan": [], "adim:ky1:yazilamayan:l1o": "kilit",
    # toplu: a1o / a2o / a3o yazılır (tek adımda), l1o yazılamaz; a2o'nun karşılığı kalan 5.000 (faturayla kapanan 4.000 karşılığa girmez)
    "adim:ky2:durum": "ok", "adim:ky2:yazilan": ["a1o", "a2o", "a3o"], "adim:ky2:yazilamayan:l1o": "kilit",
    "k1:cari:A1:bakiye": 0, "k1:takvim:hareket:a1o": "yok", "k1:cari:A2:bakiye": 0, "k1:fatura:A2F:acik": 0, "k1:takvim:hareket:a2o": "yok",
    "k1:cari:A3:bakiye": 0, "k1:takvim:hareket:a3o": "yok", "k1:cari:L1:bakiye": 900000, "k1:takvim:hareket:l1o": kalem(900000, "2026-10-16", -47, "L1", "Leyla Kilitli"),
    # kilit kalkınca: 16.10 karşılık 9.000 → bakiye 0, kalem yok
    "adim:ky3:durum": "ok", "adim:ky3:yazilan": ["l1o"], "k2:cari:L1:bakiye": 0, "k2:takvim:hareket:l1o": "yok",
    # Kasa: −(9 + 12 + 2 + 9 + 9 + 0,5) bin = −41.500 (Karşılığını Yaz Kasa'ya dokunmaz)
    "k0:kasa": -4150000, "k1:kasa": -4150000, "k2:kasa": -4150000,
}
yaz("gp03-c5c-gider-odemesi-karsiligini-yaz", "2026-12-02",
    "2.5.2 bakım 35 (KARARLAR.md §47 Y35-6, Y35-7, Y35-9): Gider Ödemesi (YAPIM AŞAMASI) — sonradan Karşılığını Yaz: tek kalem, toplu (yazılabilenler tek adımda), faturayla kısmen kapanmış avans (kalanı kadar), "
    "S-PG-5 kilitli dönem YAZILAMAYAN → kilit kalkınca yazılır; SUS: Müşteri carisinde Karşılığını Yaz (Y35-9 (a)), açık borca gitmiş kısmı olan işaretli ödemenin cari taşıması (Y35-9 (b)). "
    "Elle tablo kc35-a/arac/uret-elle-cari.py — kâhin koşulmadan.", "KARARLAR.md §47; kc35-kararlar.md §1.1", A, B,
    yok=["adim:kym:durum", "adim:xd:durum"], belirsiz=[["kym", "Y35-9"], ["xd", "Y35-9"]])

# ───────────── d76 — POS iadesi (Y35-10 (a) / (b)): kararın örneği + bağsız POS iadesi + aşan iade RET (bugün 12.11.2026)
A = [cari("C1", "Canan POS Bağlı"), cari("C3", "Cüneyt POS Bağsız"),
     {"id": "f1", "islem": "fatura", "ad": "F1", "cari": "C1", "tutar": "3577,42", "tarih": "2026-10-01"},
     {"id": "f2", "islem": "fatura", "ad": "F2", "cari": "C3", "tutar": "100", "tarih": "2026-10-16"},
     {"id": "h1", "islem": "tahsilat", "cari": "C1", "tutar": "2770,79", "tarih": "2026-10-20", "yol": "havale", "fatura": "F1"},
     {"id": "p1", "islem": "tahsilat", "cari": "C1", "tutar": "189", "tarih": "2026-11-05", "yol": "pos", "fatura": "F1"},
     {"id": "p2", "islem": "tahsilat", "cari": "C3", "tutar": "150", "tarih": "2026-11-10", "yol": "pos"},
     {"id": "k0", "islem": "kontrol", "gecikmis": True},
     {"id": "i1", "islem": "tahsilat_iade", "tahsilat": "p1", "tutar": "10", "tarih": "2026-11-12"},
     {"id": "i2", "islem": "tahsilat_iade", "tahsilat": "p2", "tutar": "30", "tarih": "2026-11-11"},
     {"id": "i3", "islem": "tahsilat_iade", "tahsilat": "p1", "tutar": "180", "tarih": "2026-11-12"},
     {"id": "k1", "islem": "kontrol", "gecikmis": True}]
B = {
    # k0: F1 3.577,42 − 2.770,79 − 189,00 = 617,63 açık (vade = belge günü 01.10 → gecikmiş)
    "k0:fatura:F1:acik": 61763, "k0:cari:C1:bakiye": 61763, "k0:cari:C1:gecikmis": 61763,
    # C3: bağsız POS 150 F2'yi (100) kapatır, 50 avans → bakiye −50
    "k0:fatura:F2:acik": 0, "k0:cari:C3:bakiye": -5000,
    # POS Kasa'ya girmez (havale de)
    "k0:kasa": 0,
    # 12.11 iade 10,00: P1 189 → 179 → F1 627,63 açık, KENDİ vadesiyle → gecikmiş 627,63 (kararın örneği)
    "adim:i1:durum": "ok", "k1:fatura:F1:acik": 62763, "k1:cari:C1:bakiye": 62763, "k1:cari:C1:gecikmis": 62763,
    # C3: iade 30 → tahsilat 120 → F2 kapalı, avans 20 → bakiye −20
    "adim:i2:durum": "ok", "k1:fatura:F2:acik": 0, "k1:cari:C3:bakiye": -2000,
    # aşan iade: 10 + 180 = 190 > 189 → RET S-SUR-1, hiçbir satır yazılmaz
    "adim:i3:durum": "ret", "adim:i3:neden": "S-SUR-1",
    "k1:kasa": 0,
}
yaz("d76-c5c-pos-iadesi", "2026-11-12",
    "2.5.2 bakım 35 (KARARLAR.md §47 Y35-10 (a) / (b); §46 Y34-7): POS iadesi tahsilatı azaltır, kapattığı fatura KENDİ vadesiyle yeniden açılır (kararın örneği 3.577,42 / 2.770,79 / 189,00 / 10,00 → 627,63 gecikmiş); "
    "bağsız POS iadesi; aşan iade RET S-SUR-1. Elle tablo kc35-a/arac/uret-elle-cari.py — kâhin koşulmadan.", "KARARLAR.md §46 Y34-7, §47 Y35-10; kc35-kararlar.md §1.2", A, B)

# ───────────── d77 — POS iadesinin SUS'ları (Y35-10 (c)): kilitli tahsilatın > L iadesi; bağsız POS'tan sonra başka bağsız tahsilat (bugün 02.12.2026)
A = [cari("C4", "Cahit Kilitli POS"), cari("C5", "Cemre Sonraki Bağsız"), cari("C6", "Ceyda Yalın"),
     {"id": "f4", "islem": "fatura", "ad": "F4", "cari": "C4", "tutar": "500", "tarih": "2026-10-01"},
     {"id": "f5", "islem": "fatura", "ad": "F5", "cari": "C5", "tutar": "500", "tarih": "2026-11-01"},
     {"id": "f5b", "islem": "fatura", "ad": "F5B", "cari": "C5", "tutar": "300", "tarih": "2026-11-03"},
     {"id": "f6", "islem": "fatura", "ad": "F6", "cari": "C6", "tutar": "500", "tarih": "2026-10-01"},
     {"id": "p4", "islem": "tahsilat", "cari": "C4", "tutar": "500", "tarih": "2026-10-05", "yol": "pos", "fatura": "F4"},
     {"id": "p5", "islem": "tahsilat", "cari": "C5", "tutar": "500", "tarih": "2026-11-05", "yol": "pos"},
     {"id": "t5", "islem": "tahsilat", "cari": "C5", "tutar": "300", "tarih": "2026-11-07", "yol": "havale"},
     {"id": "p6", "islem": "tahsilat", "cari": "C6", "tutar": "500", "tarih": "2026-11-05", "yol": "pos", "fatura": "F6"},
     {"id": "kilit", "islem": "donem_kilitle", "tarih": "2026-10-31"},
     {"id": "i4", "islem": "tahsilat_iade", "tahsilat": "p4", "tutar": "100", "tarih": "2026-11-05"},
     {"id": "i5", "islem": "tahsilat_iade", "tahsilat": "p5", "tutar": "100", "tarih": "2026-11-10"},
     {"id": "i6", "islem": "tahsilat_iade", "tahsilat": "p6", "tutar": "100", "tarih": "2026-11-10"},
     {"id": "k1", "islem": "kontrol", "gecikmis": True}]
B = {
    # C6 (tahsilat > L — SUS değil): F6 500 − 500 + 100 → 100 açık, kendi vadesiyle (01.10) gecikmiş
    "adim:i6:durum": "ok", "k1:fatura:F6:acik": 10000, "k1:cari:C6:bakiye": 10000, "k1:cari:C6:gecikmis": 10000,
    "k1:kasa": 0,
}
yaz("d77-c5c-pos-iadesi-sus", "2026-12-02",
    "2.5.2 bakım 35 (KARARLAR.md §47 Y35-10 (c)): POS iadesinin iki okumalı yerleri — kilitli dönemdeki (≤ L) POS tahsilatının > L iadesi (C4) ve bağsız POS tahsilatından sonra iadeye kadar başka bağsız "
    "tahsilat (C5) — kâhin SUSAR (adım kabul / adım yok dünyaları); kilitten sonraki POS tahsilatının iadesi (C6) yazılır. Elle tablo kc35-a/arac/uret-elle-cari.py — kâhin koşulmadan.",
    "KARARLAR.md §47 Y35-10 (c)", A, B,
    yok=["adim:i4:durum", "adim:i5:durum", "k1:fatura:F4:acik", "k1:cari:C4:bakiye", "k1:cari:C5:bakiye"],
    belirsiz=[["i4", "Y35-10"], ["i5", "Y35-10"]])

# ───────────── d78 — S-K3-2 = A: geri alınmamış eski kilit günü bağın sınırında sayılır (Y35-12) (bugün 15.01.2027)
A = [cari("T", "Tülin Kilit Zinciri"),
     {"id": "tf", "islem": "fatura", "ad": "TF", "cari": "T", "tutar": "350,40", "adet": 2, "tarih": "2026-03-01"},
     {"id": "tb", "islem": "borc", "cari": "T", "tutar": "1245,40", "tarih": "2026-03-05", "vade": "2027-02-19"},
     {"id": "ti", "islem": "iade", "ad": "TI", "fatura": "TF", "adet": 1, "tarih": "2026-03-10"},
     {"id": "th", "islem": "tahsilat", "cari": "T", "tutar": "175,20", "tarih": "2026-03-15", "yol": "havale"},
     {"id": "tf2", "islem": "fatura", "ad": "TF2", "cari": "T", "tutar": "408", "tarih": "2026-03-22"},
     {"id": "tt", "islem": "tahsilat", "cari": "T", "tutar": "128", "tarih": "2026-05-15", "fatura": "TF", "yol": "havale"},
     {"id": "kl1", "islem": "donem_kilitle", "tarih": "2026-03-31"},
     {"id": "k0", "islem": "kontrol", "gecikmis": True},
     {"id": "kl2", "islem": "donem_kilitle", "tarih": "2026-12-31"},
     {"id": "k1", "islem": "kontrol", "gecikmis": True},
     {"id": "kl3", "islem": "donem_kilitle", "tarih": "2026-06-30"},
     {"id": "k2", "islem": "kontrol", "gecikmis": True}]
# 31.03'te: TF 350,40 − 175,20 (iade) = 175,20 → 15.03 bağsız 175,20 kapatır (en eski vade); 15.05 bağ (> 31.03, TF ≤ 31.03): TF'nin 31.03 itibarıyla açığı 0 → 128 bağsız gibi 15.05'te
# en eski vadeye: TF2 (22.03) → 408 − 128 = 280; Borç 1.245,40 (vade 19.02.2027) aynen. Bakiye 350,40 + 1.245,40 + 408 − 175,20 − 175,20 − 128 = 1.525,40. Gecikmiş (15.01.2027): TF2 280.
B = {}
for k in ("k0", "k1", "k2"):
    B.update({k + ":fatura:TF:acik": 0, k + ":fatura:TF2:acik": 28000, k + ":hareket:tb:kalan": 124540, k + ":cari:T:bakiye": 152540, k + ":cari:T:gecikmis": 28000})
yaz("d78-c5c-s-k3-2-geri-alinmamis-kilit-gunu", "2027-01-15",
    "2.5.2 bakım 35 (KARARLAR.md §47 Y35-12; S-K3-2 = A): kilit 31.03 → 31.12 → 30.06'ya GERİ; hiç geri alınmamış 31.03 kilit günü 15.05 tarihli bağın (tahsilatın TF'ye bağlanması) sınırında SAYILIR → "
    "TF2 280,00 / Borç 1.245,40 (B: 408,00 / 1.117,40); bakiye aynı. Elle tablo kc35-a/arac/uret-elle-cari.py — kâhin koşulmadan.", "KARARLAR.md §46 Y34-6, §47 Y35-12; kc35-kararlar.md §1.4", A, B)

# ───────────── d79 — S-KLDK-2 = A: kilitten SONRA, kilitli dönemdeki faturaya BAĞLI iade kartı küçültmez (Y35-13 (a)) (bugün 15.01.2027)
A = [cari("S", "Sevgi Kilit İade"),
     {"id": "skf", "islem": "fatura", "ad": "SKF", "cari": "S", "tutar": "900", "adet": 3, "tarih": "2026-12-01"},
     {"id": "ks", "islem": "kart_ac", "ad": "KS", "cari": "S", "tutar": "600", "taksit": 3, "ilkVade": "2027-02-01", "tarih": "2026-12-02", "mevcut": True},
     {"id": "st", "islem": "tahsilat", "cari": "S", "tutar": "300", "tarih": "2026-12-10"},
     {"id": "kilit", "islem": "donem_kilitle", "tarih": "2026-12-31"},
     {"id": "skf2", "islem": "fatura", "ad": "SKF2", "cari": "S", "tutar": "300", "tarih": "2027-01-05"},
     {"id": "si", "islem": "iade", "ad": "SI", "fatura": "SKF", "adet": 1, "tarih": "2027-01-10"},
     {"id": "k1", "islem": "kontrol", "gecikmis": True}]
# kararın örneği: kilit anındaki kapanış (10.12 tahsilatı SKF'nin kart dışı 300'ü) yerinde kalır; iadenin 300'ü bağsız gibi en eski açık borca: SKF2 (05.01) → kapanır; kart 600 / ödenen 0
B = {"adim:si:durum": "ok", "k1:fatura:SKF2:acik": 0, "k1:cari:S:gecikmis": 0, "k1:kart:KS:toplam": 60000, "k1:kart:KS:kalan": 60000, "k1:kart:KS:odenen": 0, "k1:cari:S:bakiye": 60000}
yaz("d79-c5c-s-kldk-2-kilitten-sonra-bagli-iade", "2027-01-15",
    "2.5.2 bakım 35 (KARARLAR.md §47 Y35-13 (a); S-KLDK-2 = A): Dönem Kilidi'nden sonra kilitli dönemdeki faturaya bağlı iade kilitten sonra bağlanan tahsilat gibi — kartı küçültmez; kilit anındaki kapanış "
    "yerinde, iadenin tutarı bağsız gibi en eski açık borca (SKF2 kapanır, gecikmiş 0, kart 600 / ödenen 0; bakiye 600). Elle tablo kc35-a/arac/uret-elle-cari.py — kâhin koşulmadan.",
    "KARARLAR.md §47 Y35-13; kc35-kararlar.md §1.6", A, B)

# ───────────── d80 — S-KLDK-2 (b): iadeden SONRA kilit kaldırılır → SUS (bugün 15.01.2027)
A = [dict(x) for x in A if x["id"] != "k1"] + [{"id": "kilit0", "islem": "donem_kilitle", "tarih": ""}, {"id": "k1", "islem": "kontrol", "gecikmis": True}]
yaz("d80-c5c-s-kldk-2-kilit-kalkinca-sus", "2027-01-15",
    "2.5.2 bakım 35 (KARARLAR.md §47 Y35-13 (b)): d79'un iadesinden SONRA kilit kaldırılır — iade artık > L_b bağı değil; küçülmenin sonradan kurulup kurulmayacağı kararda yok → cari S tanımsız (SUS). "
    "Elle tablo kc35-a/arac/uret-elle-cari.py — kâhin koşulmadan.", "KARARLAR.md §47 Y35-13 (b)", A, {"adim:si:durum": "ok", "k1:cari:S:bakiye": 60000},
    yok=["k1:cari:S:gecikmis", "k1:fatura:SKF2:acik"], belirsiz=[["cari S", "S-KLDK-2"]])
