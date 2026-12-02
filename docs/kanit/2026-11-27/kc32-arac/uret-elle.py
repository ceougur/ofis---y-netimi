#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Bakım 32: elle senaryolar ve ELLE beklenenler — kâhin KOŞULMADAN, KARARLAR.md §44 Y32-1 … Y32-4'ün sözünden (hesap yorumlarda).
  python3 -I docs/kanit/2026-11-27/kc32-arac/uret-elle.py test/bagimsiz/cari/senaryolar
Yazar: yeni d66-c5c-m28-kilit-siniri-bag.json; d64 / d65'in elle tablolarını SK-57 / SK-58 / SK-56 = A ile günceller (adımlar aynı).
"""
import json
import os
import sys

K = 100  # kuruş


def tl(x):
    return int(round(x * K))


def d66():
    A = []

    def a(**k):
        A.append(k)

    B = {}   # elleBeklenen
    Y = []   # elleYok
    L = "2026-12-31"
    for ad, isim, tur in (("T", "Tülin S-T4-1", None), ("F", "Ferda F1F2F3", None), ("K", "Kemal Kısmi", None), ("C", "Cem Kart Tahsilatı", None),
                          ("G", "Gül Aynı Gün", None), ("H", "Hakan Kilit Sonra", None), ("D", "Deniz Bağ Silindi", None), ("E", "Ece Evrak Bağı", None),
                          ("I", "İpek İade Bağı", None), ("A", "Arda Tedarik", "tedarikci")):
        x = {"id": "c-" + ad, "islem": "cari_ac", "ad": ad, "isim": isim, "tarih": "2026-10-01"}
        if tur:
            x["tur"] = tur
        a(**x)
    # ── KİLİTLİ DÖNEM (≤ L) ─────────────────────────────────────────────
    # T — S-T4-1 sorusunun örneği AYNEN (kayıtlar sorunun metninden; Y32-4 (ç) (2))
    a(id="tf", islem="fatura", ad="TF", cari="T", tutar="350,40", adet=2, tarih="2026-12-01")
    a(id="tb", islem="borc", cari="T", tutar="1245,40", tarih="2026-12-05", vade="2027-01-19")
    a(id="ti", islem="iade", ad="TI", fatura="TF", adet=1, tarih="2026-12-10")          # 175,20 — asıl fatura bağı
    a(id="th", islem="tahsilat", cari="T", tutar="175,20", tarih="2026-12-15", yol="havale")  # bağsız
    a(id="tf2", islem="fatura", ad="TF2", cari="T", tutar="408", tarih="2026-12-22")
    # F — EK-2B madde 28 / 2B-S2 örneği (F2'nin vadesi 31.03 → elle Borç; dilde faturanın ayrı vadesi yok)
    a(id="ff1", islem="fatura", ad="FF1", cari="F", tutar="10000", tarih="2026-11-01")
    a(id="fp", islem="tahsilat", cari="F", tutar="10000", tarih="2026-11-20")
    a(id="ff2", islem="borc", cari="F", tutar="10000", tarih="2026-12-05", vade="2027-03-31")
    # K — kilit anında KISMEN açık hedef + fazlası bağsız (ANINDA) + sonra doğan kalem
    a(id="kf1", islem="fatura", ad="KF1", cari="K", tutar="1000", tarih="2026-12-01")
    a(id="kb", islem="borc", cari="K", tutar="1000", tarih="2026-12-02", vade="2027-02-28")
    a(id="kp", islem="tahsilat", cari="K", tutar="600", tarih="2026-12-10")
    a(id="kf2", islem="fatura", ad="KF2", cari="K", tutar="500", tarih="2026-12-20")
    # C — kart tahsilatı (taksit başına L itibarıyla açık kısım)
    a(id="cf", islem="fatura", ad="CF", cari="C", tutar="900", tarih="2026-12-01")
    a(id="ck", islem="kart_ac", ad="CK", cari="C", tutar="900", taksit=3, ilkVade="2026-12-10", tarih="2026-12-02", mevcut=True)
    a(id="cx", islem="borc", cari="C", tutar="300", tarih="2026-12-03", vade="2027-01-05")
    a(id="cp", islem="tahsilat", cari="C", tutar="300", tarih="2026-12-15")
    # G — tarihi = L olan bağ (kilitli dönemin İÇİNDE — madde 24)
    a(id="gf1", islem="fatura", ad="GF1", cari="G", tutar="1000", tarih="2026-12-01")
    a(id="gb", islem="borc", cari="G", tutar="1000", tarih="2026-12-02", vade="2027-02-28")
    a(id="gp", islem="tahsilat", cari="G", tutar="1000", tarih="2026-12-10")
    a(id="gf2", islem="fatura", ad="GF2", cari="G", tutar="500", tarih="2026-12-20")
    a(id="gt", islem="tahsilat", cari="G", tutar="1000", tarih=L, fatura="GF1")
    # H — kilitten SONRA tarihli bağ, kilit adımından ÖNCE yazılmış (Y32-4 (ç) (1): tarihle okunur)
    a(id="hf1", islem="fatura", ad="HF1", cari="H", tutar="1000", tarih="2026-12-01")
    a(id="hb", islem="borc", cari="H", tutar="1000", tarih="2026-12-02", vade="2027-02-28")
    a(id="hp", islem="tahsilat", cari="H", tutar="1000", tarih="2026-12-10")
    a(id="hf2", islem="fatura", ad="HF2", cari="H", tutar="500", tarih="2026-12-20")
    a(id="ht", islem="tahsilat", cari="H", tutar="1000", tarih="2027-01-05", fatura="HF1")
    # D / E / I — aynı düzen (F1 1.000 · Borç 1.000 vade 28.02 · bağsız 1.000 · F2 500)
    for c, n in (("D", "d"), ("E", "e"), ("I", "i")):
        x = dict(id=n + "f1", islem="fatura", ad=c + "F1", cari=c, tutar="1000", tarih="2026-12-01")
        if c == "I":
            x["adet"] = 2
        a(**x)
        a(id=n + "b", islem="borc", cari=c, tutar="1000", tarih="2026-12-02", vade="2027-02-28")
        a(id=n + "p", islem="tahsilat", cari=c, tutar="1000", tarih="2026-12-10")
        a(id=n + "f2", islem="fatura", ad=c + "F2", cari=c, tutar="500", tarih="2026-12-20")
    # A — borç tarafı (S68 = A: aynı kural) — K'nin aynası
    a(id="af1", islem="fatura", ad="AF1", cari="A", tur="alis", tutar="1000", tarih="2026-12-01")
    a(id="ab", islem="alacak", cari="A", tutar="1000", tarih="2026-12-02", vade="2027-02-28")
    a(id="ap", islem="odeme", cari="A", tutar="600", tarih="2026-12-10")
    a(id="af2", islem="fatura", ad="AF2", cari="A", tur="alis", tutar="500", tarih="2026-12-20")
    # ── DÖNEM KİLİDİ ───────────────────────────────────────────────────
    a(id="kilit1", islem="donem_kilitle", tarih=L)
    # ── KİLİTTEN SONRA (> L) ───────────────────────────────────────────
    a(id="ff3", islem="fatura", ad="FF3", cari="F", tutar="10000", tarih="2027-01-05")
    a(id="ct", islem="kart_tahsilat", kayit="CK", tutar="300", tarih="2027-01-05")
    a(id="dt", islem="tahsilat", cari="D", tutar="1000", tarih="2027-01-05", fatura="DF1")
    a(id="ec", islem="evrak", ad="EC", cari="E", tutar="1000", tarih="2027-01-05", fatura="EF1")
    a(id="ii", islem="iade", ad="II", fatura="IF1", adet=1, tarih="2027-01-05")         # 500 — asıl fatura bağı
    a(id="tt", islem="tahsilat", cari="T", tutar="128", tarih="2027-01-06", fatura="TF")
    a(id="kt", islem="tahsilat", cari="K", tutar="1300", tarih="2027-01-08", fatura="KF1")
    a(id="at", islem="odeme", cari="A", tutar="1300", tarih="2027-01-08", fatura="AF1")
    a(id="ft", islem="tahsilat", cari="F", tutar="10000", tarih="2027-01-10", fatura="FF1")
    a(id="kf4", islem="fatura", ad="KF4", cari="K", tutar="300", tarih="2027-01-12")
    a(id="af4", islem="fatura", ad="AF4", cari="A", tur="alis", tutar="300", tarih="2027-01-12")
    a(id="dsil", islem="hareket_sil", hareket="dt")
    kisiler = ["T", "F", "K", "C", "G", "H", "D", "E", "I", "A"]
    a(id="k1", islem="kontrol", gecikmis=True, hatirlatma={"secim": kisiler, "elle": [], "dis": {}})
    a(id="kilit0", islem="donem_kilitle", tarih="")
    a(id="k2", islem="kontrol", gecikmis=True)
    a(id="kilit2", islem="donem_kilitle", tarih=L)
    a(id="k3", islem="kontrol", gecikmis=True)

    def b(k, v):
        B[k] = v

    # ── k1 (kilit L = 31.12.2026) — Y32-4 ──────────────────────────────
    # T: L itibarıyla TF 0 (iade 175,20 bağ + havale 175,20; TB doğmuş ama vadesi sonra), TB 1.245,40, TF2 408 → 06.01 bağ 128: TF'nin L açığı 0 →
    #    fazlası 128 bağsız 06.01'de açık kalemlere S2: TF2 (v 22.12) önce → 280; TB 1.245,40. Bakiye 1.525,40; gecikmiş (15.01) 280 (TB vadesi 19.01).
    for k in ("k1", "k3"):
        b(k + ":fatura:TF:acik", 0)
        b(k + ":fatura:TF2:acik", tl(280))
        b(k + ":hareket:tb:kalan", tl(1245.40))
        b(k + ":cari:T:bakiye", tl(1525.40))
        b(k + ":cari:T:gecikmis", tl(280))
    # F: L itibarıyla FF1 0 (fp 20.11), FF2 10.000 (v 31.03) → 05.01 FF3 · 10.01 ft 10.000 bağ FF1: L açığı 0 → bağsız 10.01'de: FF3 (v 05.01) önce → 0.
    b("k1:fatura:FF1:acik", 0)
    b("k1:hareket:ff2:kalan", tl(10000))
    b("k1:fatura:FF3:acik", 0)
    b("k1:cari:F:bakiye", tl(10000))
    b("k1:cari:F:gecikmis", 0)
    # K: L itibarıyla KF1 400 (kp 600 KF1'e — v 01.12 önce), KB 1.000, KF2 500 → 08.01 kt 1.300 bağ KF1: 400 KF1'e, fazlası 900 bağsız 08.01'de:
    #    KF2 (v 20.12) 500 → 0, KB (v 28.02) 400 → 600; 12.01 KF4 300 açık. Bakiye 900; gecikmiş KF4 300.
    b("k1:fatura:KF1:acik", 0)
    b("k1:hareket:kb:kalan", tl(600))
    b("k1:fatura:KF2:acik", 0)
    b("k1:fatura:KF4:acik", tl(300))
    b("k1:cari:K:bakiye", tl(900))
    b("k1:cari:K:gecikmis", tl(300))
    # C: kart CK 900 (CF'yi tüketir), taksitler 10.12 / 10.01 / 10.02 × 300; cx 300 (v 05.01, karttan sonra); cp 300 (15.12) bağsız → t1 (v 10.12) önce →
    #    L itibarıyla t1 0, t2 300, t3 300, cx 300 → 05.01 ct 300 kart tahsilatı: t1'in L açığı 0 → t2 300. Kart: ödenen 600 (300 / 300 / 0), kalan 300; cx 300 açık;
    #    bakiye 600; gecikmiş cx 300 (t3 vadesi 10.02).
    for k in ("k1", "k3"):
        b(k + ":kart:CK:odenen", tl(600))
        b(k + ":kart:CK:kalan", tl(300))
        b(k + ":kart:CK:taksit1:odenen", tl(300))
        b(k + ":kart:CK:taksit2:odenen", tl(300))
        b(k + ":kart:CK:taksit3:odenen", 0)
        # ELLE HESAP DÜZELTMESİ (kâhin ilk koşudan SONRA, açıkça): kartlı + faturalı caride elle kaydın Kalan'ı kâhinin tanım alanı DIŞINDA (C6 S1 / K6.5 (a) — yazılmaz) →
        # cx'in açık 300'ü hatırlatmanın {{3}} 2027-01-05'inden okunur; değer DEĞİŞMEDİ, yalnız anahtar elleYok'a
        Y.append(k + ":hareket:cx:kalan")
        b(k + ":cari:C:bakiye", tl(600))
        b(k + ":cari:C:gecikmis", tl(300))
    # G: gt tarihi = L → kilitli dönemin İÇİNDE (madde 24): GF1 bağla, gp 1.000 GB'ye (10.12'de tek açık) → GB 0, GF2 500 açık; gecikmiş 500.
    for k in ("k1", "k2"):
        b(k + ":fatura:GF1:acik", 0)
        b(k + ":hareket:gb:kalan", 0)
        b(k + ":fatura:GF2:acik", tl(500))
        b(k + ":cari:G:bakiye", tl(500))
        b(k + ":cari:G:gecikmis", tl(500))
    # H: ht tarihi 05.01 > L (kilit adımından ÖNCE yazılmış): L açığı HF1 0 → bağsız 05.01'de: HF2 (v 20.12) 500 → 0, HB 500.
    b("k1:fatura:HF1:acik", 0)
    b("k1:hareket:hb:kalan", tl(500))
    b("k1:fatura:HF2:acik", 0)
    b("k1:cari:H:bakiye", tl(500))
    b("k1:cari:H:gecikmis", 0)
    # D: dt silindi → bağ yok: DF1 0 (dp), DB 1.000, DF2 500; gecikmiş 500 (kilitli / kilitsiz aynı).
    for k in ("k1", "k2"):
        b(k + ":fatura:DF1:acik", 0)
        b(k + ":hareket:db:kalan", tl(1000))
        b(k + ":fatura:DF2:acik", tl(500))
        b(k + ":cari:D:bakiye", tl(1500))
        b(k + ":cari:D:gecikmis", tl(500))
    # E: ec 1.000 çek bağı EF1 (05.01): L açığı 0 → bağsız 05.01'de: EF2 500 → 0, EB 500.
    b("k1:fatura:EF1:acik", 0)
    b("k1:hareket:eb:kalan", tl(500))
    b("k1:fatura:EF2:acik", 0)
    b("k1:cari:E:bakiye", tl(500))
    b("k1:cari:E:gecikmis", 0)
    # I: ii iade 500 (asıl IF1, 05.01): L açığı 0 → artanı 500 bağsız 05.01'de: IF2 (v 20.12) → 0; IB 1.000.
    b("k1:fatura:IF1:acik", 0)
    b("k1:hareket:ib:kalan", tl(1000))
    b("k1:fatura:IF2:acik", 0)
    b("k1:cari:I:bakiye", tl(1000))
    b("k1:cari:I:gecikmis", 0)
    # A (borç tarafı, K'nin aynası): L itibarıyla AF1 400, AB 1.000, AF2 500 → at 1.300 bağ AF1: 400, fazlası 900 bağsız 08.01'de: AF2 0, AB 600; AF4 300.
    b("k1:fatura:AF1:acik", 0)
    b("k1:hareket:ab:kalan", tl(600))
    b("k1:fatura:AF2:acik", 0)
    b("k1:fatura:AF4:acik", tl(300))
    b("k1:cari:A:bakiye", -tl(900))
    b("k1:cari:A:gecikmis", 0)
    # k1 hatırlatma (Y31 aynen, tutarlar Y32-4 kuyruğundan)
    H = {
        "T": dict(gider=True, neden="", etiket="", vade="2026-12-22", tutar=tl(280), bakiye=tl(1525.40), kalemSayisi=1),
        "F": dict(gider=False, neden="Gecikmiş Borç Yok", etiket="Gecikmiş Borç Yok"),
        "K": dict(gider=True, neden="", etiket="", vade="2027-01-12", tutar=tl(300), bakiye=tl(900), kalemSayisi=1),
        "C": dict(gider=True, neden="", etiket="", vade="2027-01-05", tutar=tl(300), bakiye=tl(600), kalemSayisi=1),
        "G": dict(gider=True, neden="", etiket="", vade="2026-12-20", tutar=tl(500), bakiye=tl(500), kalemSayisi=1),
        "H": dict(gider=False, neden="Gecikmiş Borç Yok", etiket="Gecikmiş Borç Yok"),
        "D": dict(gider=True, neden="", etiket="", vade="2026-12-20", tutar=tl(500), bakiye=tl(1500), kalemSayisi=1),
        "E": dict(gider=False, neden="Gecikmiş Borç Yok", etiket="Gecikmiş Borç Yok"),
        "I": dict(gider=False, neden="Gecikmiş Borç Yok", etiket="Gecikmiş Borç Yok"),
        "A": dict(gider=False, neden="Tedarikçi", etiket="Tedarikçi"),
    }
    for c, r in H.items():
        for f, v in r.items():
            b("k1:hatirlatma:%s:%s" % (c, f), v)
        if not r["gider"]:
            for f in ("vade", "tutar", "bakiye", "kalemSayisi"):
                Y.append("k1:hatirlatma:%s:%s" % (c, f))
    b("k1:hatirlatma:giden", 5)
    for ne in ("Cari Silinmiş", "WhatsApp Mesajı İstemiyor", "Pasif Cari", "Numara", "Şüpheli Alacağı Var", "Ödeme Sözü Var", "Zaten Kuyrukta", "Sonucu Belirsiz",
               "Daha Önce Gönderildi"):
        b("k1:hatirlatma:elenen:" + ne, 0)
    b("k1:hatirlatma:elenen:Tedarikçi", 1)
    b("k1:hatirlatma:elenen:Gecikmiş Borç Yok", 4)
    b("k1:hatirlatma:bilgi:vadesiz", 4)   # T (TF2), K (KF4), G (GF2), D (DF2) — C'nin kalemi vadeli elle Borç
    b("k1:hatirlatma:bilgi:yeni", 4)      # C'nin açık kartının kendi tahsilatlı gecikmişi 300 > 0 (t2) → 2.5.0'da da giderdi
    # ── k2 (kilit KALDIRILDI — madde 24, bağ önceliği geri gelir) ──────
    # T: tt 128 TF'ye önce → TF 222,40; iade 175,20 → 47,20; th 175,20 (15.12): TF 47,20 + TB 128 → TB 1.117,40; TF2 408 açık; gecikmiş 408.
    b("k2:fatura:TF:acik", 0)
    b("k2:fatura:TF2:acik", tl(408))
    b("k2:hareket:tb:kalan", tl(1117.40))
    b("k2:cari:T:bakiye", tl(1525.40))
    b("k2:cari:T:gecikmis", tl(408))
    # F: ft FF1'e; fp 20.11'de açık borç yok → avans → 05.12 FF2'yi kapatır; FF3 açık → gecikmiş 10.000.
    b("k2:fatura:FF1:acik", 0)
    b("k2:hareket:ff2:kalan", 0)
    b("k2:fatura:FF3:acik", tl(10000))
    b("k2:cari:F:gecikmis", tl(10000))
    # K: kt 1.300 KF1'e 1.000 (fazlası 300 bağsız 08.01); kp 600 (10.12): KB 600 → 400; KF2 500 (20.12); 08.01 fazla 300 → KF2 200; KF4 300; gecikmiş 500.
    b("k2:fatura:KF1:acik", 0)
    b("k2:hareket:kb:kalan", tl(400))
    b("k2:fatura:KF2:acik", tl(200))
    b("k2:fatura:KF4:acik", tl(300))
    b("k2:cari:K:gecikmis", tl(500))
    # C: ct t1'e önce; cp 300 (15.12): açık cx (v 05.01) t2 (v 10.01)'den önce → cx 0; kart ödenen 300 (300 / 0 / 0), kalan 600; gecikmiş t2 300.
    b("k2:kart:CK:odenen", tl(300))
    b("k2:kart:CK:kalan", tl(600))
    b("k2:kart:CK:taksit1:odenen", tl(300))
    b("k2:kart:CK:taksit2:odenen", 0)
    b("k2:kart:CK:taksit3:odenen", 0)
    Y.append("k2:hareket:cx:kalan")  # ELLE HESAP DÜZELTMESİ (yukarıdaki gibi — tanım alanı)
    b("k2:cari:C:gecikmis", tl(300))
    # H: ht HF1'e; hp HB'ye → HB 0; HF2 500 açık; gecikmiş 500.
    b("k2:hareket:hb:kalan", 0)
    b("k2:fatura:HF2:acik", tl(500))
    b("k2:cari:H:gecikmis", tl(500))
    # E: ec EF1'e; ep EB'ye → EB 0; EF2 500.
    b("k2:hareket:eb:kalan", 0)
    b("k2:fatura:EF2:acik", tl(500))
    b("k2:cari:E:gecikmis", tl(500))
    # I: iade 500 IF1'e önce → IF1 500; ip 1.000: IF1 500 + IB 500 → IB 500; IF2 500; gecikmiş 500.
    b("k2:hareket:ib:kalan", tl(500))
    b("k2:fatura:IF2:acik", tl(500))
    b("k2:cari:I:gecikmis", tl(500))
    # A: at 1.300 AF1'e 1.000 (fazlası 300); ap 600 AB'ye → 400; AF2 500; fazla 300 (08.01) → AF2 200; AF4 300.
    b("k2:hareket:ab:kalan", tl(400))
    b("k2:fatura:AF2:acik", tl(200))
    b("k2:fatura:AF4:acik", tl(300))
    # G1 (bakım 7 senaryo düzeni): seriden numara alan belgeler adım listesinde TARİH sırasıyla — kilitli dönem bloğu (cari açılışlarından kilit adımına) tarihe göre (kararlı) sıralanır;
    # her carinin kendi kayıtları ayrı günlerde olduğu için değerler DEĞİŞMEZ (öz test G1 bulgusu, ilk koşudan sonra — açıkça)
    i0 = sum(1 for x in A if x["islem"] == "cari_ac")
    ik = next(i for i, x in enumerate(A) if x["id"] == "kilit1")
    A[i0:ik] = sorted(A[i0:ik], key=lambda x: x["tarih"])
    return {
        "dil": "destekofis-cari/3",
        "ad": "d66-c5c-m28-kilit-siniri-bag",
        "bugun": "2027-01-15",
        "aciklama": ("2.5.1 Ç5-C kilit sınırında bağ (KARARLAR.md §44 Y32-4; madde 28 / 2B-S2 = A + S-T4-1 = A): S-T4-1 sorusunun örneği (T: 280,00 / 1.245,40, gecikmiş 280, bakiye 1.525,40), "
                     "EK-2B madde 28 F1 / F2 / F3 örneği (F: gecikmiş 0), kilit anında kısmen açık hedef + fazlası ANINDA (K), kart tahsilatı (C), tarihi = L bağ (G, madde 24), kilit adımından önce yazılmış "
                     "> L bağ (H), silinen bağ (D), çek / senet bağı (E), iade bağı (I), borç tarafı (A); k2 kilit kaldırılınca bağ önceliği (madde 24), k3 kilit yeniden (bugün 15.01.2027)."),
        "dayanak": "KARARLAR.md §44 Y32-4; girdi c5c2-kararlar.md §1.3, §4; EK-2B madde 28 'KURAL (öneri A, kâhin biçimi)'",
        "adimlar": A,
        "elleBeklenen": B,
        "elleYok": Y,
    }


def guncelle_d64(sen):
    """SK-58 = A (Y32-3): SA'nın ikinci karttan sonraki değerleri (SUS → değer); sayılar (giden / elenen / bilgi) artık yazılır."""
    B, Y = sen["elleBeklenen"], sen["elleYok"]
    yeni = {
        "k1:kart:KSA:odenen": tl(300), "k1:kart:KSA:kalan": tl(300), "k1:kart:KSA:taksit1:odenen": tl(200), "k1:kart:KSA:taksit2:odenen": tl(100),
        "k1:kart:KSA:taksit3:odenen": 0, "k1:kart:KSA2:odenen": 0, "k1:kart:KSA2:kalan": tl(600), "k1:kart:KSA2:taksit1:odenen": 0, "k1:kart:KSA2:taksit2:odenen": 0,
        "k1:cari:SA:gecikmis": tl(400),
        "k1:hatirlatma:SA:gider": True, "k1:hatirlatma:SA:neden": "", "k1:hatirlatma:SA:etiket": "", "k1:hatirlatma:SA:vade": "2026-12-01", "k1:hatirlatma:SA:tutar": tl(400),
        "k1:hatirlatma:SA:bakiye": tl(900), "k1:hatirlatma:SA:kalemSayisi": 2,
        "k1:hatirlatma:giden": 3, "k1:hatirlatma:bilgi:vadesiz": 0, "k1:hatirlatma:bilgi:yeni": 0,
    }
    for ne in ("Cari Silinmiş", "WhatsApp Mesajı İstemiyor", "Pasif Cari", "Numara", "Tedarikçi", "Şüpheli Alacağı Var", "Ödeme Sözü Var", "Gecikmiş Borç Yok", "Zaten Kuyrukta",
               "Sonucu Belirsiz", "Daha Önce Gönderildi"):
        yeni["k1:hatirlatma:elenen:" + ne] = 0
    B.update(yeni)
    sen["elleYok"] = [x for x in Y if x not in yeni]
    sen["elleBelirsiz"] = []
    sen["aciklama"] = sen["aciklama"].replace("sonraki göstergeler S135 = C", "sonraki göstergeler SK-58 = A — ikinci kart karta girmemiş F2'yi taşır (KARARLAR.md §44 Y32-3)")
    if "§44" not in sen["dayanak"]:
        sen["dayanak"] = sen["dayanak"] + "; §44 Y32-2 / Y32-3 (SK-57 / SK-58 = A)"
    return sen


def guncelle_d65(sen):
    """SK-56 = A (Y32-1): AB gider, AD etiket ""; SK-57 = A (Y32-2): sck2 600,01 RET, SC'nin değerleri."""
    B = sen["elleBeklenen"]
    yeni = {
        "k1:hatirlatma:AB:gider": True, "k1:hatirlatma:AB:neden": "", "k1:hatirlatma:AB:etiket": "", "k1:hatirlatma:AB:vade": "2026-09-10", "k1:hatirlatma:AB:tutar": tl(200),
        "k1:hatirlatma:AB:bakiye": tl(200), "k1:hatirlatma:AB:kalemSayisi": 1,
        "k1:hatirlatma:AD:etiket": "",
        "adim:sck2:durum": "ret",
        "k1:cari:SC:gecikmis": tl(600),
        "k1:hatirlatma:SC:gider": True, "k1:hatirlatma:SC:neden": "", "k1:hatirlatma:SC:etiket": "", "k1:hatirlatma:SC:vade": "2026-09-10", "k1:hatirlatma:SC:tutar": tl(600),
        "k1:hatirlatma:SC:bakiye": tl(900), "k1:hatirlatma:SC:kalemSayisi": 1,
        "k1:hatirlatma:giden": 3, "k1:hatirlatma:bilgi:vadesiz": 1, "k1:hatirlatma:bilgi:yeni": 3,
    }
    for ne in ("Cari Silinmiş", "WhatsApp Mesajı İstemiyor", "Pasif Cari", "Numara", "Tedarikçi", "Şüpheli Alacağı Var", "Ödeme Sözü Var", "Gecikmiş Borç Yok", "Zaten Kuyrukta",
               "Sonucu Belirsiz", "Daha Önce Gönderildi"):
        yeni["k1:hatirlatma:elenen:" + ne] = 0
    B.update(yeni)
    sen["elleYok"] = [x for x in sen["elleYok"] if x not in yeni and x != "k1:kart:KSC2:var"] + ["k1:kart:KSC2:var"]  # yeniden koşuda da aynı (eşgüçlü)
    sen["elleBelirsiz"] = []
    sen["aciklama"] = ("2.5.1 Ç5-C (KARARLAR.md §43, §44): bakım 31'de kâhinin SUSTUĞU iki durum, bakım 32'de kullanıcı kararıyla tek davranış — SK-56 = A (söz verilen kalem kapandı, söz günü gelmedi, "
                       "başka gecikmiş borç var → söz biter, 200 için hatırlatma gider; elle eklenen kişide etiket yok), SK-57 = A (taslak 3.6 örneğinde 600'ü aşan yeni kart RET).")
    if "§44" not in (sen.get("dayanak") or ""):
        sen["dayanak"] = sen["dayanak"] + "; §44 Y32-1 / Y32-2 (SK-56 / SK-57 = A)" if sen.get("dayanak") else "KARARLAR.md §44 Y32-1 / Y32-2"
    return sen


def main(argv):
    d = argv[1]
    with open(os.path.join(d, "d66-c5c-m28-kilit-siniri-bag.json"), "w", encoding="utf-8") as f:
        json.dump(d66(), f, ensure_ascii=False, indent=1)
        f.write("\n")
    for ad, fn in (("d64-c5c-s260-yeni-kart-siniri", guncelle_d64), ("d65-c5c-sus-sk56-sk57", guncelle_d65)):
        p = os.path.join(d, ad + ".json")
        with open(p, encoding="utf-8") as f:
            sen = json.load(f)
        sen = fn(sen)
        with open(p, "w", encoding="utf-8") as f:
            json.dump(sen, f, ensure_ascii=False, indent=1)
            f.write("\n")
    print("yazıldı: d66 (yeni), d64 / d65 (elle tablo güncellendi)")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
