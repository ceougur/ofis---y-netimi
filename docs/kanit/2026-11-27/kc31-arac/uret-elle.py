#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Bakım 31 (KARARLAR.md §43) elle senaryoları d63 / d64 / d65 — adımlar + ELLE beklenenler (kâhin koşulmadan; değerler aşağıda elle yazıldı, hesap yorumlarda).
  python3 -I docs/kanit/2026-11-27/kc31-arac/uret-elle.py <senaryolar klasörü>
"""
import json
import os
import sys

DIL = "destekofis-cari/3"
NEDENLER = ["Cari Silinmiş", "WhatsApp Mesajı İstemiyor", "Pasif Cari", "Numara", "Tedarikçi", "Şüpheli Alacağı Var", "Ödeme Sözü Var", "Gecikmiş Borç Yok",
            "Zaten Kuyrukta", "Sonucu Belirsiz", "Daha Önce Gönderildi"]


def kr(tl):
    return int(round(tl * 100))


def sirala(cariler, olaylar, sonra):
    """cari_ac'lar önde; olaylar tarihle (eşit tarihte yazıldığı sırayla); tarihsiz adımlar (pasife_al, cari_sil, kart_kapat) en sonda; kontrol en son."""
    return cariler + [x for _t, _i, x in sorted((o.get("tarih", "9999"), i, o) for i, o in enumerate(olaylar))] + sonra


# ───────────────────────── d63 (bugün 08.10.2026)
def d63():
    bugun = "2026-10-08"
    C = []

    def cari(ad, isim, tur=None):
        x = {"id": "c-" + ad, "islem": "cari_ac", "ad": ad, "isim": isim, "tarih": "2026-05-01"}
        if tur:
            x["tur"] = tur
        C.append(x)

    O = []

    def ol(**x):
        O.append(x)

    S = []
    # A — N1 / N8: taksitsiz satış faturası (vadesiz → vade = belge günü 20.09, S1); kartı yok
    cari("A", "Ali Fatura"); ol(id="fa", islem="fatura", ad="FA", cari="A", tutar="1000", tarih="2026-09-20")
    # B — N1: vadeli elle Borç (vade 15.09); elle listesinde ama etiketi yok → elle etkisiz
    cari("B", "Banu Borç"); ol(id="b1", islem="borc", cari="B", tutar="500", tarih="2026-09-01", vade="2026-09-15")
    # C — N3: kartın taksitleri karta bağlanmadan tahsilatla kapandı → bakiye 0
    cari("C", "Can Sıfır"); ol(id="c1", islem="borc", cari="C", tutar="600", tarih="2026-08-01")
    ol(id="kc", islem="kart_ac", ad="KC", cari="C", tutar="600", taksit=2, ilkVade="2026-09-05", tarih="2026-08-02", mevcut=True)
    ol(id="c2", islem="tahsilat", cari="C", tutar="600", tarih="2026-09-10")
    # D — N3: kart + fazla tahsilat → bize 100 alacaklı
    cari("D", "Dilek Alacaklı"); ol(id="d1", islem="borc", cari="D", tutar="600", tarih="2026-08-01")
    ol(id="kd", islem="kart_ac", ad="KD", cari="D", tutar="600", taksit=2, ilkVade="2026-09-05", tarih="2026-08-02", mevcut=True)
    ol(id="d2", islem="tahsilat", cari="D", tutar="700", tarih="2026-09-20")
    # D2 — N3 / 2.4: satış 600 + alış 700 → net 100 alacaklı; D3 — satış 1.000 + alış 300 → net borç 700 (S92 / (5))
    cari("D2", "Duru Net Alacaklı"); ol(id="fd2a", islem="fatura", ad="FD2a", cari="D2", tutar="600", tarih="2026-09-01")
    ol(id="fd2b", islem="fatura", ad="FD2b", cari="D2", tur="alis", tutar="700", tarih="2026-09-05")
    cari("D3", "Derya Net Borçlu"); ol(id="fd3a", islem="fatura", ad="FD3a", cari="D3", tutar="1000", tarih="2026-09-01")
    ol(id="fd3b", islem="fatura", ad="FD3b", cari="D3", tur="alis", tutar="300", tarih="2026-09-05")
    # E — N4 / S-C5C-3: tedarikçiye verilmiş avans 1.000 (S93: Gecikmiş Borç 1.000) — elle listesinde de
    cari("E", "Ece Tedarikçi", "tedarikci"); ol(id="e1", islem="odeme", cari="E", tutar="1000", tarih="2026-09-01")
    # F (otomatik) / G (elle) — N5 / N9 / N11 / taslak 2.2: 300 (vade 05.09) + 300 (vade 05.10); 20.09 Şüpheliye Al 300 (en eskiden — S130)
    for ad, isim in (("F", "Fatma Şüpheli"), ("G", "Gül Şüpheli Elle")):
        cari(ad, isim)
        ol(id=ad.lower() + "1", islem="borc", cari=ad, tutar="300", tarih="2026-09-01", vade="2026-09-05")
        ol(id=ad.lower() + "2", islem="borc", cari=ad, tutar="300", tarih="2026-09-01", vade="2026-10-05")
        ol(id=ad.lower() + "s", islem="supheli_al", ad=ad + "S", cari=ad, tutar="300", tarih="2026-09-20")
    # H — 2.2 kayıt kapandı (tahsil): Borç 1.000 (vade 01.09) · 10.09 Şüpheli 400 · 12.09 tahsilat 400 (önce şüpheliden düşer → kayıt kalanı 0)
    cari("H", "Hakan Şüpheli Tahsil"); ol(id="h1", islem="borc", cari="H", tutar="1000", tarih="2026-08-20", vade="2026-09-01")
    ol(id="hs", islem="supheli_al", ad="HS", cari="H", tutar="400", tarih="2026-09-10")
    ol(id="h2", islem="tahsilat", cari="H", tutar="400", tarih="2026-09-12")
    # H2 — 2.2 kayıt kapandı (Değersiz 400)
    cari("H2", "Hale Şüpheli Değersiz"); ol(id="h21", islem="borc", cari="H2", tutar="1000", tarih="2026-08-20", vade="2026-09-01")
    ol(id="h2s", islem="supheli_al", ad="H2S", cari="H2", tutar="400", tarih="2026-09-10")
    ol(id="h2d", islem="degersiz", supheli="H2S", tutar="400", tarih="2026-09-12")
    # I (otomatik) / J (elle) — N6 / N7 / taslak 2.3: 600 (vade 15.09, söz 20.10) + 400 (vade 20.09, sözsüz)
    for ad, isim in (("I", "İpek Söz"), ("J", "Jale Söz Elle")):
        cari(ad, isim)
        ol(id=ad.lower() + "1", islem="borc", cari=ad, tutar="600", tarih="2026-09-01", vade="2026-09-15", beklenen="2026-10-20")
        ol(id=ad.lower() + "2", islem="borc", cari=ad, tutar="400", tarih="2026-09-01", vade="2026-09-20")
    # K — söz günü bugün (S72); L — söz dün (K9-1: ertesi takvim günü geçti)
    cari("K", "Kemal Söz Bugün"); ol(id="k_1", islem="borc", cari="K", tutar="500", tarih="2026-09-01", vade="2026-09-15", beklenen="2026-10-08")
    cari("L", "Leyla Söz Dün"); ol(id="l1", islem="borc", cari="L", tutar="500", tarih="2026-09-01", vade="2026-09-15", beklenen="2026-10-07")
    # M — N8 / S-C5C-1: dün kesilen vadesiz fatura; N — bugün kesilen vadesiz fatura; O — vade günü bugün (1.2)
    cari("M", "Mert Vadesiz Dün"); ol(id="fm", islem="fatura", ad="FM", cari="M", tutar="750", tarih="2026-10-07")
    cari("N", "Nil Vadesiz Bugün"); ol(id="fn", islem="fatura", ad="FN", cari="N", tutar="750", tarih="2026-10-08")
    cari("O", "Oya Vade Bugün"); ol(id="o1", islem="borc", cari="O", tutar="400", tarih="2026-09-01", vade="2026-10-08")
    # P — N9 / 3.2: 500 (vade 01.09) + 500 (vade 20.09); 25.09 tahsilat 300 → ilk kalem 200 açık (kısmen ödenmiş)
    cari("P", "Pınar Kısmi"); ol(id="p1", islem="borc", cari="P", tutar="500", tarih="2026-08-25", vade="2026-09-01")
    ol(id="p2", islem="borc", cari="P", tutar="500", tarih="2026-08-25", vade="2026-09-20")
    ol(id="p3", islem="tahsilat", cari="P", tutar="300", tarih="2026-09-25")
    # Q — N10 / 3.3 / S220: Borç 1.200 → kart 4 × 300 (05.08, 05.09, 05.10, 05.11); 05.08 Taksit Tahsilatı 300; bugün Kartı Kapat 'Borçta Kalsın'
    cari("Q", "Kader Kapalı Kart"); ol(id="q1", islem="borc", cari="Q", tutar="1200", tarih="2026-06-01")
    ol(id="kq", islem="kart_ac", ad="KQ", cari="Q", tutar="1200", taksit=4, ilkVade="2026-08-05", tarih="2026-06-02", mevcut=True)
    ol(id="q2", islem="kart_tahsilat", kayit="KQ", tutar="300", tarih="2026-08-05")
    # R — S-C5C-2: Diğer türü, vadeli Borç 300
    cari("R", "Rıza Diğer", "diger"); ol(id="r1", islem="borc", cari="R", tutar="300", tarih="2026-08-20", vade="2026-09-01")
    # S — çok neden: pasif + söz + şüpheli → Pasif Cari; T — şüpheli + söz → Şüpheli Alacağı Var (2.5 sırası)
    for ad, isim in (("S", "Selin Pasif"), ("T", "Tuna Şüpheli Söz")):
        cari(ad, isim)
        ol(id=ad.lower() + "1", islem="borc", cari=ad, tutar="600", tarih="2026-08-20", vade="2026-09-01", beklenen="2026-10-20")
        ol(id=ad.lower() + "s", islem="supheli_al", ad=ad + "S", cari=ad, tutar="200", tarih="2026-09-10")
    # V — Cari Silinmiş (hareketsiz cari silindi)
    cari("V", "Veli Silinmiş")
    # W1–W6 — WhatsApp tarafının nedenleri GİRDİ (dis); sırada yerleri
    cari("W1", "Wahap Gönderildi"); ol(id="w1", islem="borc", cari="W1", tutar="200", tarih="2026-08-20", vade="2026-09-01")
    cari("W2", "Wafa Belirsiz Söz"); ol(id="w2", islem="borc", cari="W2", tutar="200", tarih="2026-08-20", vade="2026-09-01", beklenen="2026-10-20")
    cari("W3", "Wilma İstemiyor", "tedarikci"); ol(id="w3", islem="odeme", cari="W3", tutar="100", tarih="2026-09-01")
    cari("W4", "Wanda Kuyrukta")
    cari("W5", "Walter Pasif Numara"); ol(id="w5", islem="borc", cari="W5", tutar="200", tarih="2026-08-20", vade="2026-09-01")
    cari("W6", "Wendy Tedarikçi Numara", "tedarikci")
    # X1 / X2 — aynı adlı iki kişi
    cari("X1", "Aynı Ad"); ol(id="x1", islem="borc", cari="X1", tutar="200", tarih="2026-08-20", vade="2026-09-01")
    cari("X2", "Aynı Ad")
    # Y — N2 / taslak "taksit + gecikmiş fatura": kart 4 × 300 (05.08 …), 05.08 Taksit Tahsilatı 300, 01.09 fatura 500
    cari("Y", "Yusuf Kart Fatura"); ol(id="y1", islem="borc", cari="Y", tutar="1200", tarih="2026-06-01")
    ol(id="ky", islem="kart_ac", ad="KY", cari="Y", tutar="1200", taksit=4, ilkVade="2026-08-05", tarih="2026-06-02", mevcut=True)
    ol(id="y2", islem="kart_tahsilat", kayit="KY", tutar="300", tarih="2026-08-05")
    ol(id="fy", islem="fatura", ad="FY", cari="Y", tutar="500", tarih="2026-09-01")
    # Z — 3.4 / S7-a: borcun tamamı şüpheliye alındı, elle seçildi → şüphesiz gecikmiş 0
    cari("Z", "Zeki Şüpheli Sıfır"); ol(id="z1", islem="borc", cari="Z", tutar="300", tarih="2026-08-20", vade="2026-09-01")
    ol(id="zs", islem="supheli_al", ad="ZS", cari="Z", tutar="300", tarih="2026-09-10")
    # AA — S73: söz vadesi gelmemiş kalemde (vade 20.10, söz 25.10), başka kalem gecikmiş (vade 10.09)
    cari("AA", "Ahu Söz Gelecek Kalem"); ol(id="aa1", islem="borc", cari="AA", tutar="300", tarih="2026-08-20", vade="2026-09-10")
    ol(id="aa2", islem="borc", cari="AA", tutar="200", tarih="2026-08-20", vade="2026-10-20", beklenen="2026-10-25")
    # AC — Y31-8: söz yalnız ALACAK yönlü (Ödenecek) kayıtta; net 200 alacaklı
    cari("AC", "Acar Söz Alacak"); ol(id="ac1", islem="borc", cari="AC", tutar="300", tarih="2026-08-20", vade="2026-09-01")
    ol(id="ac2", islem="alacak", cari="AC", tutar="500", tarih="2026-09-02", beklenen="2026-10-20")
    S += [{"id": "pa-s", "islem": "pasife_al", "cari": "S"}, {"id": "pa-w5", "islem": "pasife_al", "cari": "W5"}, {"id": "sil-v", "islem": "cari_sil", "cari": "V"},
          {"id": "kp-q", "islem": "kart_kapat", "kart": "KQ"}]
    secim = [x["ad"] for x in C]
    elle = ["G", "J", "E", "Z", "B"]
    dis = {"W1": ["Daha Önce Gönderildi"], "W2": ["Sonucu Belirsiz"], "W3": ["WhatsApp Mesajı İstemiyor"], "W4": ["Zaten Kuyrukta"], "W5": ["Numara"], "W6": ["Numara"]}
    S.append({"id": "k1", "islem": "kontrol", "gecikmis": True, "hatirlatma": {"secim": secim, "elle": elle, "dis": dis}})
    adimlar = sirala(C, O, S)

    # ── ELLE beklenenler (bugün 08.10.2026; hesap yorumlarda)
    E = {}
    # Gecikmiş Borç (C16.4 / S139) ve bakiye — tutarın kaynağı
    gec = {"A": 1000, "B": 500, "C": 0, "D": 0, "D2": 0, "D3": 700, "E": 1000, "F": 300, "G": 300, "H": 600, "H2": 600, "I": 1000, "J": 1000, "K": 500, "L": 500,
           "M": 750, "N": 0, "O": 0, "P": 700, "Q": 600, "R": 300, "S": 400, "T": 400, "W1": 200, "W2": 200, "W3": 100, "W4": 0, "W5": 200, "W6": 0, "X1": 200, "X2": 0,
           "Y": 1100, "Z": 0, "AA": 300, "AC": 0}
    # A 1.000 (FA vadesiz 20.09) · B 500 · C 0 (kart 300 + 300 tahsilatla kapandı) · D 0 (100 avans) · D2 0 (alış 700 satış 600'ü netler) · D3 1.000 − 300 = 700 · E avans 1.000 (S93) ·
    # F / G: şüpheli 300 en eski kalemden (05.09) → görünen 0 + 300 (05.10 < bugün) = 300 · H / H2: 1.000 − 400 = 600 (vade 01.09) · I / J 600 + 400 (söz gecikmişi silmez — S52) ·
    # K / L 500 · M 750 (dün) · N 0 (bugün) · O 0 (vade bugün) · P 200 + 500 · Q 05.09 300 + 05.10 300 (05.11 → min(05.11, 08.10) = bugün: değil) · R 300 · S / T 600 − 200 şüpheli = 400 ·
    # W1 / W2 / W5 / X1 200 · W3 avans 100 · Y FY 500 + 05.09 300 + 05.10 300 = 1.100 · Z 300 − 300 = 0 · AA 300 (20.10 vadesi gelmedi) · AC 300 − 500 → net alacak
    bak = {"A": 1000, "B": 500, "C": 0, "D": -100, "D2": -100, "D3": 700, "E": 1000, "F": 600, "G": 600, "H": 600, "H2": 600, "I": 1000, "J": 1000, "K": 500, "L": 500,
           "M": 750, "N": 750, "O": 400, "P": 700, "Q": 900, "R": 300, "S": 600, "T": 600, "W1": 200, "W2": 200, "W3": 100, "W4": 0, "W5": 200, "W6": 0, "X1": 200, "X2": 0,
           "Y": 1400, "Z": 300, "AA": 500, "AC": -200}
    for c, v in gec.items():
        E["k1:cari:%s:gecikmis" % c] = kr(v)
    for c, v in bak.items():
        E["k1:cari:%s:bakiye" % c] = kr(v)
    # alıcı işlevi: giden kişiler {ad: (vade {{3}}, tutar {{4}}, bakiye {{5}}, kalem sayısı, etiket)}
    giden = {
        "A": ("2026-09-20", 1000, 1000, 1, ""),
        "B": ("2026-09-15", 500, 500, 1, ""),
        "D3": ("2026-09-01", 700, 700, 1, ""),
        "G": ("2026-10-05", 300, 600, 1, "Şüpheli Alacağı Var"),
        "H": ("2026-09-01", 600, 600, 1, ""),
        "H2": ("2026-09-01", 600, 600, 1, ""),
        "J": ("2026-09-15", 1000, 1000, 2, "Ödeme Sözü Var"),
        "L": ("2026-09-15", 500, 500, 1, ""),
        "M": ("2026-10-07", 750, 750, 1, ""),
        "P": ("2026-09-01", 700, 700, 2, ""),
        "Q": ("2026-09-05", 600, 900, 2, ""),
        "R": ("2026-09-01", 300, 300, 1, ""),
        "X1": ("2026-09-01", 200, 200, 1, ""),
        "Y": ("2026-09-01", 1100, 1400, 3, ""),
    }
    elenen = {"V": "Cari Silinmiş", "W3": "WhatsApp Mesajı İstemiyor", "S": "Pasif Cari", "W5": "Pasif Cari", "W6": "Numara", "E": "Tedarikçi",
              "F": "Şüpheli Alacağı Var", "T": "Şüpheli Alacağı Var", "I": "Ödeme Sözü Var", "K": "Ödeme Sözü Var", "W2": "Ödeme Sözü Var", "AA": "Ödeme Sözü Var",
              "C": "Gecikmiş Borç Yok", "D": "Gecikmiş Borç Yok", "D2": "Gecikmiş Borç Yok", "N": "Gecikmiş Borç Yok", "O": "Gecikmiş Borç Yok", "W4": "Gecikmiş Borç Yok",
              "X2": "Gecikmiş Borç Yok", "Z": "Gecikmiş Borç Yok", "AC": "Gecikmiş Borç Yok", "W1": "Daha Önce Gönderildi"}
    assert set(giden) | set(elenen) == set(secim) and not set(giden) & set(elenen)
    for c, (v, t, b, n, et) in giden.items():
        E["k1:hatirlatma:%s:gider" % c] = True
        E["k1:hatirlatma:%s:neden" % c] = ""
        E["k1:hatirlatma:%s:etiket" % c] = et
        E["k1:hatirlatma:%s:vade" % c] = v
        E["k1:hatirlatma:%s:tutar" % c] = kr(t)
        E["k1:hatirlatma:%s:bakiye" % c] = kr(b)
        E["k1:hatirlatma:%s:kalemSayisi" % c] = n
    for c, ne in elenen.items():
        E["k1:hatirlatma:%s:gider" % c] = False
        E["k1:hatirlatma:%s:neden" % c] = ne
        E["k1:hatirlatma:%s:etiket" % c] = ne
    E["k1:hatirlatma:giden"] = 14
    sayi = {n: 0 for n in NEDENLER}
    sayi.update({"Cari Silinmiş": 1, "WhatsApp Mesajı İstemiyor": 1, "Pasif Cari": 2, "Numara": 1, "Tedarikçi": 1, "Şüpheli Alacağı Var": 2, "Ödeme Sözü Var": 4,
                 "Gecikmiş Borç Yok": 9, "Daha Önce Gönderildi": 1})
    assert sum(sayi.values()) + 14 == len(secim) == 36
    for n, v in sayi.items():
        E["k1:hatirlatma:elenen:%s" % n] = v
    # bilgi (a): giden ve {{3}} kalemlerinin hepsi vadesiz — A (FA), D3 (FD3a net), M (FM) → 3 (Y'nin kart taksitleri vadeli)
    E["k1:hatirlatma:bilgi:vadesiz"] = 3
    # bilgi (b): 2.5.0 basit işlevi (açık kartın kendi tahsilatlı taksit gecikmişi) > 0 olan tek giden Y (KY: 05.09 + 05.10 = 600) → 14 − 1 = 13 (Q'nun kartı kapalı)
    E["k1:hatirlatma:bilgi:yeni"] = 13
    E["adim:kc:durum"] = "ok"; E["adim:kd:durum"] = "ok"; E["adim:kq:durum"] = "ok"; E["adim:ky:durum"] = "ok"; E["adim:kp-q:durum"] = "ok"
    E["adim:sil-v:durum"] = "ok"; E["adim:pa-s:durum"] = "ok"; E["adim:pa-w5:durum"] = "ok"
    E["adim:fs:durum"] = "ok"; E["adim:gs:durum"] = "ok"; E["adim:hs:durum"] = "ok"; E["adim:h2s:durum"] = "ok"; E["adim:h2d:durum"] = "ok"; E["adim:zs:durum"] = "ok"
    yok = ["k1:hatirlatma:%s:%s" % (c, x) for c in elenen for x in ("vade", "tutar", "bakiye", "kalemSayisi")]
    return {"dil": DIL, "ad": "d63-c5c-hatirlatma-kime", "bugun": bugun,
            "aciklama": "2.5.1 Ç5-C (KARARLAR.md §43): Ödeme Hatırlatma alıcı işlevi — taslak §0 N1–N11, N26–N28 ve ek sınıflar (Diğer, tedarikçi avansı elle, söz günü / ertesi, şüpheli kaydın kapanması, "
                        "bize alacaklı, aynı adlı iki kişi, WhatsApp tarafı nedenlerinin sırası); bugün 08.10.2026, 36 kişi, elle 5 (G, J, E, Z, B).",
            "dayanak": "KARARLAR.md §43 Y31-1 … Y31-12; girdi c5c-kararlar.md §2 / §3", "adimlar": adimlar, "elleBeklenen": E, "elleYok": yok}


# ───────────────────────── d64 (bugün 05.12.2026) — S-C5C-4 (taslak 3.6 örneği) + N29
# ELLE HESAP DÜZELTMESİ (açıkça; ilk kâhin koşusundan SONRA): ilk yazımda SA'nın K2'den sonraki göstergeleri / gecikmişi / hatırlatması M1e'nin S2 sırasıyla (K2 = F2) yazılmıştı. Kâhinin
# KENDİ önceki kullanıcı kararları bu durumu çözmüyor: kart açılırken açık borç (F2 600 + K'nin açık taksitleri 300 = 900) kart tutarından (600) FAZLA → S110 A ("kart KENDİ borcunu taşır")
# alanı; "öbür kartların açık taksitleri sayılmasa açık borç kart tutarına eşit" dalı S135 = C (BİLİNEN SINIR — §25 Y14-14). Doğru elle beklenen: kartın KABULÜ değer (S-C5C-4 A), sonraki
# kuyruk göstergeleri SUS (elleYok + elleBelirsiz "S135"). Programın davranışı bu düzeltmede kullanılmadı (program koşulmadı). → §43 SK-58.
# N29'un değerli sınaması SD'de: K'nin taksitleri cari tahsilatıyla TAMAMEN kapandı (tek sıra kalanı 0, kendi hesabı 600), F2 600 → K2 600 (açık borç = kart tutarı).
def d64():
    bugun = "2026-12-05"
    C = [{"id": "c-SA", "islem": "cari_ac", "ad": "SA", "isim": "Sabri Örnek", "tarih": "2026-08-01"},
         {"id": "c-SB", "islem": "cari_ac", "ad": "SB", "isim": "Seda Aşan", "tarih": "2026-08-01"},
         {"id": "c-SD", "islem": "cari_ac", "ad": "SD", "isim": "Sedat Tam Ödedi", "tarih": "2026-08-01"}]
    O = []
    for c, f, k, t, tah, f2, k2, tut2 in (("SA", "SAF", "KSA", "sa", "600", "SAF2", "KSA2", "600"), ("SB", "SBF", "KSB", "sb", "600", "SBF2", "KSB2", "900,01"),
                                         ("SD", "SDF", "KSD", "sd", "900", "SDF2", "KSD2", "600")):
        O += [{"id": t + "f", "islem": "fatura", "ad": f, "cari": c, "tutar": "900", "tarih": "2026-09-01"},
              {"id": t + "k", "islem": "kart_ac", "ad": k, "cari": c, "tutar": "600", "taksit": 3, "ilkVade": "2026-11-01", "tarih": "2026-09-02", "mevcut": True},
              {"id": t + "t", "islem": "tahsilat", "cari": c, "tutar": tah, "tarih": "2026-09-05"},
              {"id": t + "f2", "islem": "fatura", "ad": f2, "cari": c, "tutar": "600", "tarih": "2026-09-10"},
              {"id": t + "k2", "islem": "kart_ac", "ad": k2, "cari": c, "tutar": tut2, "taksit": 2, "ilkVade": "2026-12-01", "tarih": "2026-09-10", "mevcut": True}]
    S = [{"id": "k1", "islem": "kontrol", "gecikmis": True, "hatirlatma": {"secim": ["SA", "SB", "SD"], "elle": [], "dis": {}}}]
    adimlar = sirala(C, O, S)
    E = {}
    # SA (taslak örneği): K 600 F'nin 600'ünü tüketir (F 300 açık) · 05.09 tahsilat 600: F 300 + K#1 200 + K#2 100 → K'nin tek sıra kalanı 300, bakiye 300 · F2 600 → bakiye 900 ·
    # K2 600: bakiye 900 − K'nin tek sıra kalanı 300 = 600 ≥ 600 (bakiye okuması) ve açık kalemler 900 ≥ 600 (kalem okuması) → KABUL (S-C5C-4 A)
    E["adim:sak:durum"] = "ok"; E["adim:sak2:durum"] = "ok"; E["adim:sbk:durum"] = "ok"; E["adim:sdk:durum"] = "ok"; E["adim:sdk2:durum"] = "ok"
    # SB: K2 900,01 > açık borç 900 (iki okumada) → RET
    E["adim:sbk2:durum"] = "ret"
    E["k1:cari:SA:bakiye"] = kr(900); E["k1:cari:SB:bakiye"] = kr(900); E["k1:cari:SD:bakiye"] = kr(600)
    E["k1:kart:KSA:toplam"] = kr(600); E["k1:kart:KSA2:toplam"] = kr(600)
    # SB (K2 yok): K Ödenen 300 / Kalan 300; gecikmiş F2 600 (vadesiz 10.09) + K#2 100 (01.12) = 700 → hatırlatma 700, vade 10.09
    E["k1:kart:KSB:odenen"] = kr(300); E["k1:kart:KSB:kalan"] = kr(300)
    E["k1:cari:SB:gecikmis"] = kr(700)
    # SD (N29): 05.09 tahsilat 900: F 300 + K#1..#3 600 → K Ödenen 600 / Kalan 0 (kendi hesabı 600 — 2.5.0 bu kartı 400 gecikmiş gösterirdi); bakiye 0 · F2 600 · K2 600 (açık borç 600 = kart tutarı;
    # bakiye 600 − K'nin tek sıra kalanı 0 = 600 ≥ 600) KABUL, F2'yi tüketir · 05.12: K2#1 300 (01.12) gecikmiş → hatırlatma 300, vade 01.12, bakiye 600
    E["k1:kart:KSD:odenen"] = kr(600); E["k1:kart:KSD:kalan"] = 0
    E["k1:kart:KSD:taksit1:odenen"] = kr(200); E["k1:kart:KSD:taksit2:odenen"] = kr(200); E["k1:kart:KSD:taksit3:odenen"] = kr(200)
    E["k1:kart:KSD2:toplam"] = kr(600); E["k1:kart:KSD2:odenen"] = 0; E["k1:kart:KSD2:kalan"] = kr(600)
    E["k1:cari:SD:gecikmis"] = kr(300)
    for c, v, t, b, n in (("SB", "2026-09-10", 700, 900, 2), ("SD", "2026-12-01", 300, 600, 1)):
        E["k1:hatirlatma:%s:gider" % c] = True
        E["k1:hatirlatma:%s:neden" % c] = ""
        E["k1:hatirlatma:%s:etiket" % c] = ""
        E["k1:hatirlatma:%s:vade" % c] = v
        E["k1:hatirlatma:%s:tutar" % c] = kr(t)
        E["k1:hatirlatma:%s:bakiye" % c] = kr(b)
        E["k1:hatirlatma:%s:kalemSayisi" % c] = n
    # SA'nın K2'den sonraki kuyruk göstergeleri S135 = C (BİLİNEN SINIR) → SUS; o yüzden kontrolün sayıları da yazılmaz
    yok = ["k1:kart:KSB2:var"]
    yok += ["k1:kart:KSA:%s" % x for x in ("odenen", "kalan", "taksit1:odenen", "taksit2:odenen", "taksit3:odenen")] + ["k1:kart:KSA2:odenen", "k1:kart:KSA2:kalan", "k1:cari:SA:gecikmis"]
    yok += ["k1:hatirlatma:SA:%s" % x for x in ("gider", "neden", "etiket", "vade", "tutar", "bakiye", "kalemSayisi")]
    yok += ["k1:hatirlatma:giden", "k1:hatirlatma:bilgi:vadesiz", "k1:hatirlatma:bilgi:yeni"] + ["k1:hatirlatma:elenen:%s" % n for n in NEDENLER]
    return {"dil": DIL, "ad": "d64-c5c-s260-yeni-kart-siniri", "bugun": bugun,
            "aciklama": "2.5.1 Ç5-C S-C5C-4 = A (KARARLAR.md §43 Y31-14): taslak 3.6 örneği (F 900, kart 600, karta bağlanmadan tahsilat 600, F2 600 → 600'lük kart AÇILIR; sonraki göstergeler S135 = C) + "
                        "900'ü aşan kart RET; SD: N29 taksit kartı ↔ cari kartı ↔ yeni kart sınırı ↔ hatırlatma aynı borç (kartın kendi hesabı değil) (bugün 05.12.2026).",
            "dayanak": "KARARLAR.md §43 Y31-14, SK-58; §19 Y7-3 (G2 (b)); §25 Y14-14 (S135 = C)", "adimlar": adimlar, "elleBeklenen": E, "elleYok": yok,
            "elleBelirsiz": [["SA", "S135"], ["SA", "hatırlatma tanımsız"]]}


# ───────────────────────── d65 (bugün 08.10.2026) — kâhinin SUSTUĞU durumlar (SK-56, SK-57)
def d65():
    bugun = "2026-10-08"
    C = [{"id": "c-AB", "islem": "cari_ac", "ad": "AB", "isim": "Aslı Söz Kapandı", "tarih": "2026-08-01"},
         {"id": "c-SC", "islem": "cari_ac", "ad": "SC", "isim": "Sami Arada", "tarih": "2026-08-01"},
         {"id": "c-AD", "islem": "cari_ac", "ad": "AD", "isim": "Ada Söz Elle Kapandı", "tarih": "2026-08-01"}]
    O = [{"id": "ab1", "islem": "borc", "cari": "AB", "tutar": "300", "tarih": "2026-09-01", "vade": "2026-09-01", "beklenen": "2026-10-20"},
         {"id": "ab2", "islem": "borc", "cari": "AB", "tutar": "200", "tarih": "2026-09-01", "vade": "2026-09-10"},
         {"id": "ab3", "islem": "tahsilat", "cari": "AB", "tutar": "300", "tarih": "2026-09-15"},
         {"id": "ad1", "islem": "borc", "cari": "AD", "tutar": "300", "tarih": "2026-09-01", "vade": "2026-09-01", "beklenen": "2026-10-20"},
         {"id": "ad2", "islem": "borc", "cari": "AD", "tutar": "200", "tarih": "2026-09-01", "vade": "2026-09-10"},
         {"id": "ad3", "islem": "tahsilat", "cari": "AD", "tutar": "300", "tarih": "2026-09-15"},
         {"id": "scf", "islem": "fatura", "ad": "SCF", "cari": "SC", "tutar": "900", "tarih": "2026-09-01"},
         {"id": "sck", "islem": "kart_ac", "ad": "KSC", "cari": "SC", "tutar": "600", "taksit": 3, "ilkVade": "2026-11-01", "tarih": "2026-09-02", "mevcut": True},
         {"id": "sct", "islem": "tahsilat", "cari": "SC", "tutar": "600", "tarih": "2026-09-05"},
         {"id": "scf2", "islem": "fatura", "ad": "SCF2", "cari": "SC", "tutar": "600", "tarih": "2026-09-10"},
         {"id": "sck2", "islem": "kart_ac", "ad": "KSC2", "cari": "SC", "tutar": "600,01", "taksit": 2, "ilkVade": "2026-12-01", "tarih": "2026-09-10", "mevcut": True}]
    S = [{"id": "k1", "islem": "kontrol", "gecikmis": True, "hatirlatma": {"secim": ["AB", "SC", "AD"], "elle": ["AD"], "dis": {}}}]
    adimlar = sirala(C, O, S)
    E = {}
    # AB / AD: 01.09 Borç 300 (vade 01.09, söz 20.10) + Borç 200 (vade 10.09); 15.09 tahsilat 300 → ilk kalem (vade önce) kapanır → gecikmiş 200, bakiye 200
    E["k1:cari:AB:gecikmis"] = kr(200); E["k1:cari:AB:bakiye"] = kr(200)
    E["k1:cari:AD:gecikmis"] = kr(200); E["k1:cari:AD:bakiye"] = kr(200)
    # AD elle eklendi: iki okumada da GİDER (elle seçim sözü aşar) — tutar 200, vade 10.09; etiket iki okumada farklı ("" / "Ödeme Sözü Var") → yazılmaz
    E["k1:hatirlatma:AD:gider"] = True; E["k1:hatirlatma:AD:neden"] = ""; E["k1:hatirlatma:AD:vade"] = "2026-09-10"
    E["k1:hatirlatma:AD:tutar"] = kr(200); E["k1:hatirlatma:AD:bakiye"] = kr(200); E["k1:hatirlatma:AD:kalemSayisi"] = 1
    # SC: bakiye kart kabulünden bağımsız (kart borç yazmaz): 900 − 600 + 600 = 900 — iki dünyada aynı
    E["k1:cari:SC:bakiye"] = kr(900)
    yok = ["k1:hatirlatma:AB:%s" % x for x in ("gider", "neden", "etiket", "vade", "tutar", "bakiye", "kalemSayisi")]
    yok += ["k1:hatirlatma:AD:etiket", "k1:hatirlatma:giden", "k1:hatirlatma:bilgi:vadesiz", "k1:hatirlatma:bilgi:yeni"]
    yok += ["k1:hatirlatma:elenen:%s" % n for n in NEDENLER]
    yok += ["adim:sck2:durum", "k1:hatirlatma:SC:gider", "k1:hatirlatma:SC:tutar", "k1:cari:SC:gecikmis"]
    belirsiz = [["AB", "SK-56"], ["sck2", "SK-18"]]
    return {"dil": DIL, "ad": "d65-c5c-sus-sk56-sk57", "bugun": bugun,
            "aciklama": "2.5.1 Ç5-C (KARARLAR.md §43): kâhinin SUSTUĞU durumlar — SK-56 (söz verilen kalem kapandı, söz günü gelmedi, başka gecikmiş borç var; elle eklenen kişide iki okuma aynı), SK-57 / SK-18 "
                        "(taslak 3.6 örneğinde 600'ü aşan, 900'ü aşmayan yeni kart).",
            "dayanak": "KARARLAR.md §43 Y31-8, Y31-14", "adimlar": adimlar, "elleBeklenen": E, "elleYok": yok, "elleBelirsiz": belirsiz}


def main(argv):
    klasor = argv[1]
    for sen in (d63(), d64(), d65()):
        with open(os.path.join(klasor, sen["ad"] + ".json"), "w", encoding="utf-8") as f:
            f.write(json.dumps(sen, ensure_ascii=False, indent=1) + "\n")
        print(sen["ad"], len(sen["adimlar"]), "adım", len(sen["elleBeklenen"]), "elleBeklenen", len(sen.get("elleYok", [])), "elleYok", len(sen.get("elleBelirsiz", [])), "elleBelirsiz")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
