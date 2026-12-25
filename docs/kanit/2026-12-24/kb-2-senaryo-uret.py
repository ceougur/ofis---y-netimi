#!/usr/bin/env python3
"""Bakım 50 elle senaryolarını yazar (KARARLAR §62). Beklenenler ELLE hesaplandı; model çağrılmaz. Kullanım: kb-2-senaryo-uret.py <senaryolar klasörü>"""
import json, os, sys
HEDEF = sys.argv[1]
KIMLIK = "2.5.5 bakım 50 (KARARLAR §62): "


def yaz(ad, bugun, aciklama, dayanak, adimlar, elle, yok=(), belirsiz=(), sonra=(), en_son=()):
    cariler = [a for a in adimlar if a["islem"] == "cari_ac"]
    oteki = sorted((a for a in adimlar if a["islem"] != "cari_ac"), key=lambda a: a["tarih"])
    s = {"dil": "destekofis-cari/3", "ad": ad, "bugun": bugun, "aciklama": KIMLIK + aciklama, "dayanak": dayanak,
         "adimlar": cariler + oteki + list(en_son) + [{"id": "k1", "islem": "kontrol", "gecikmis": True}] + list(sonra), "elleBeklenen": elle}
    if yok:
        s["elleYok"] = list(yok)
    if belirsiz:
        s["elleBelirsiz"] = [list(b) for b in belirsiz]
    with open(os.path.join(HEDEF, ad + ".json"), "w", encoding="utf-8") as f:
        json.dump(s, f, ensure_ascii=False, indent=1)
        f.write("\n")


def cari(c):
    return {"id": "c-" + c, "islem": "cari_ac", "ad": c, "isim": "Kb50 " + c, "tarih": "2026-09-20"}


def fat(c, no, tutar, tarih, **ek):
    return dict({"id": "f%s-%s" % (no, c), "islem": "fatura", "ad": "F%s%s" % (no, c), "cari": c, "tutar": tutar, "tarih": tarih}, **ek)


def tah(c, no, tutar, tarih, **ek):
    return dict({"id": "t%s-%s" % (no, c), "islem": "tahsilat", "cari": c, "tutar": tutar, "tarih": tarih}, **ek)


def kart(c, no, tutar, n, ilk, tarih, mevcut=True, ek=""):
    return {"id": "k%s%s-%s" % (no, ek, c), "islem": "kart_ac", "ad": "K%s%s%s" % (no, ek, c), "cari": c, "tutar": tutar, "taksit": n, "ilkVade": ilk, "tarih": tarih, "mevcut": mevcut}


def alacak(c, tutar, tarih):
    return {"id": "y-" + c, "islem": "alacak", "cari": c, "tutar": tutar, "tarih": tarih}


# ── A1: k50-01
a, e, yok, son = [], {}, [], []
for c in ("GA", "GB", "GC"):
    a += [cari(c), fat(c, 1, "600", "2026-10-01"), fat(c, 2, "500", "2026-10-02"), {"id": "s-" + c, "islem": "supheli_al", "ad": "S" + c, "cari": c, "tutar": "1100", "tarih": "2026-10-06"}]
a += [tah("GA", 1, "600", "2027-01-05", fatura="F1GA"), tah("GA", 2, "200", "2027-01-05"), tah("GB", 1, "800", "2027-01-05"), tah("GC", 1, "1300", "2027-01-05"), fat("GC", 3, "300", "2027-01-10")]
a += [cari("GH"), fat("GH", 1, "500", "2026-10-01"), {"id": "s-GH", "islem": "supheli_al", "ad": "SGH", "cari": "GH", "tutar": "500", "tarih": "2026-10-06"},
      fat("GH", 2, "600", "2026-11-02"), fat("GH", 3, "400", "2026-11-03"), tah("GH", 1, "800", "2027-01-05", fatura="F2GH")]
for c, bak, acik, gec, sup in (("GA", 30000, (0, 30000), None, "300"), ("GB", 30000, (0, 30000), 0, "300"), ("GC", 10000, (0, 0, 10000), 10000, None), ("GH", 70000, (30000, 0, 40000), 20000, "500")):
    e["k1:cari:%s:bakiye" % c] = bak
    for i, x in enumerate(acik):
        e["k1:fatura:F%d%s:acik" % (i + 1, c)] = x
    if gec is None:
        yok.append("k1:cari:%s:gecikmis" % c)
    else:
        e["k1:cari:%s:gecikmis" % c] = gec
    for t in [x["id"] for x in a if x["islem"] == "tahsilat" and x["cari"] == c]:
        e["adim:%s:durum" % t] = "ok"
    son += [{"id": "d1-" + c, "islem": "degersiz", "supheli": "S" + c, "tutar": (sup or "0") + ",01"}]
    e["adim:d1-%s:durum" % c] = "ret"
    if sup:
        son.append({"id": "d2-" + c, "islem": "degersiz", "supheli": "S" + c, "tutar": sup})
        e["adim:d2-%s:durum" % c] = "ok"
yaz("k50-01-c5c-s-255-31-supheli-secilen-fatura-ve-bagsiz-20-01", "2027-01-20",
    "S-255-31 = A. Faturası 600 ve 500, ikisi de şüpheli. GA: 600'lük faturaya 600 + bağsız 200; GB: fatura seçilmeden 800; ikisinde de öbür fatura 500 → 300, şüpheli 1.100 → 300. GC: fatura seçilmeden 1.300, "
    "bütün borçtan 200 fazla → avans; 10.01'de kesilen 300'lük fatura 100 açık kalır. GH: şüpheli 500, seçilen faturanın 200 fazlası carinin başka normal borcu 400'e sığar → alınır, şüpheli 500 durur "
    "(açıklar tek borç sırasından: A 300, C 400; gecikmiş 700 − 500 = 200). Şüpheli tutarı Değersiz Yaz'ın kabul / reddiyle ölçülür.",
    "KARARLAR §62 Y50-1; §31 Y20-2 / Y20-3; §28 Y17-1", a, e, yok, [["cari GA", "S138"]], son)

# ── C1 – C4: k50-02 … k50-04
GUN = ["2027-01-20", "2027-02-20", "2027-03-20"]
DOSYA = ["k50-02-c5c-kart-kalani-ve-yeni-kart-siniri-20-01", "k50-03-c5c-kart-kalani-ve-yeni-kart-siniri-20-02", "k50-04-c5c-kart-kalani-ve-yeni-kart-siniri-20-03"]


def c2(c):
    return [cari(c), fat(c, 1, "900", "2026-12-01"), kart(c, 1, "600", 3, "2027-02-01", "2026-12-02"), tah(c, 1, "600", "2026-12-05"), fat(c, 2, "600", "2026-12-10"),
            kart(c, 2, "600", 3, "2027-02-15", "2026-12-10")]


for gi, gun in enumerate(GUN):
    e, yok = {}, []

    def bek(c, bak, gec):
        e["k1:cari:%s:bakiye" % c] = bak * 100
        if gec is None:
            yok.append("k1:cari:%s:gecikmis" % c)
        else:
            e["k1:cari:%s:gecikmis" % c] = gec[gi] * 100

    def kbek(no, top, od, kal, taksit=None, mevcut=True):
        for ad, x in (("toplam", top), ("odenen", od), ("kalan", kal)):
            if x is None:
                yok.append("k1:kart:%s:%s" % (no, ad))
            else:
                e["k1:kart:%s:%s" % (no, ad)] = x * 100
        e["k1:kart:%s:mevcutBorc" % no] = mevcut
        for i, x in enumerate(taksit or ()):
            e["k1:kart:%s:taksit%d:odenen" % (no, i + 1)] = x * 100

    def dur(aid, d):
        e["adim:%s:durum" % aid] = d
    a = []
    # C1 (a) – (d)
    for c in ("CA", "CB", "CC"):
        a += [cari(c), kart(c, 1, "900", 3, "2027-02-01", "2026-12-01", mevcut=False)]
    a += [alacak("CA", "100", "2026-12-05"), tah("CA", 1, "200", "2026-12-10"), fat("CA", 9, "50", "2026-12-12", tur="alis")]
    a += [tah("CB", 1, "500", "2026-12-05"), alacak("CB", "700", "2026-12-10")]
    a += [alacak("CC", "100", "2026-12-05"), {"id": "t1-CC", "islem": "kart_tahsilat", "kayit": "K1CC", "tutar": "850", "tarih": "2026-12-10"}]
    a += [cari("CD"), fat("CD", 1, "900", "2026-12-01"), kart("CD", 1, "900", 3, "2027-02-01", "2026-12-01"), tah("CD", 1, "500", "2026-12-05"), alacak("CD", "100", "2026-12-10")]
    bek("CA", 550, (0, 0, 250)); kbek("K1CA", 900, 200, 550, (200, 0, 0), False)
    bek("CB", -300, (0, 0, 0)); kbek("K1CB", 900, 500, 0, (300, 200, 0), False)
    bek("CC", -50, (0, 0, 0)); kbek("K1CC", 900, 850, 0, (300, 300, 250), False); dur("t1-CC", "ok")
    bek("CD", 300, (0, 0, 0)); kbek("K1CD", 900, 500, 300, (300, 200, 0)); dur("k1-CD", "ok"); yok.append("k1:fatura:F1CD:acik")
    # C2 (a)
    x = c2("BA")
    a += x[:5] + [kart("BA", 2, "900", 3, "2027-02-15", "2026-12-10", ek="r1"), kart("BA", 2, "600,01", 3, "2027-02-15", "2026-12-10", ek="r2"), x[5]]
    dur("k2r1-BA", "ret"); dur("k2r2-BA", "ret"); dur("k2-BA", "ok")
    bek("BA", 900, (0, 200, 500)); kbek("K1BA", 600, 300, 300, (200, 100, 0)); kbek("K2BA", 600, 0, 600, (0, 0, 0))
    # (b) ve ek kurgu
    a += c2("BB") + [alacak("BB", "100", "2026-12-20"), kart("BB", 3, "100", 1, "2027-05-15", "2026-12-22", ek="r1")]
    dur("k3r1-BB", "ret"); bek("BB", 800, (0, 100, 400)); kbek("K1BB", 600, 300, 300, (200, 100, 0)); kbek("K2BB", 600, 0, 500, (0, 0, 0))
    a += c2("BH") + [alacak("BH", "100", "2026-12-20"), fat("BH", 3, "200", "2026-12-22"), kart("BH", 3, "200,01", 1, "2027-05-15", "2026-12-22", ek="r1"), kart("BH", 3, "200", 1, "2027-05-15", "2026-12-22")]
    dur("k3r1-BH", "ret"); dur("k3-BH", "ok"); bek("BH", 1000, (0, 100, 400)); kbek("K1BH", 600, 300, 300); kbek("K2BH", 600, 0, 500); kbek("K3BH", 200, 0, 200, (0,))
    # (c)
    a += [cari("BC"), fat("BC", 1, "600", "2026-12-10"), fat("BC", 2, "300", "2026-12-10"), fat("BC", 3, "300", "2026-12-10", taksit={"sayi": 1, "ilkVade": "2027-03-01"}),
          kart("BC", 1, "1200", 3, "2027-02-15", "2026-12-10", ek="r1"), kart("BC", 1, "900,01", 3, "2027-02-15", "2026-12-10", ek="r2"), kart("BC", 1, "900", 3, "2027-02-15", "2026-12-10")]
    dur("k1r1-BC", "ret"); dur("k1r2-BC", "ret"); dur("k1-BC", "ok"); bek("BC", 1200, (0, 300, 900)); kbek("K1BC", 900, 0, 900, (0, 0, 0))
    # (d)
    a += [cari("BD"), kart("BD", 1, "900", 3, "2027-02-01", "2026-12-01", mevcut=False), kart("BD", 2, "900", 3, "2027-04-15", "2026-12-10", ek="r1"),
          {"id": "b-BD", "islem": "borc", "cari": "BD", "tutar": "200", "tarih": "2026-12-12"}, kart("BD", 2, "200,01", 1, "2027-04-15", "2026-12-12", ek="r2"), kart("BD", 2, "200", 1, "2027-04-15", "2026-12-12")]
    dur("k2r1-BD", "ret"); dur("k2r2-BD", "ret"); dur("k2-BD", "ok"); bek("BD", 1100, (0, 300, 600)); kbek("K1BD", 900, 0, 900, (0, 0, 0), False); kbek("K2BD", 200, 0, 200, (0,))
    # (e)
    a += c2("BE") + [{"id": "kp-BE", "islem": "kart_kapat", "kart": "K2BE", "tarih": gun}, kart("BE", 3, "600", 1, "2027-05-15", gun, ek="r1")]
    dur("kp-BE", "ok"); dur("k3r1-BE", "ret"); bek("BE", 900, (0, 200, 500)); kbek("K1BE", 600, 300, 300); kbek("K2BE", 600, 0, 600); e["k1:kart:K2BE:kapali"] = True
    # (f)
    a += c2("BF") + [{"id": "ks-BF", "islem": "kart_sil", "kart": "K2BF", "tarih": "2027-01-11"}, {"id": "kg-BF", "islem": "kart_geri_yukle", "kart": "K2BF", "tarih": "2027-01-13"}]
    dur("kg-BF", "ok"); bek("BF", 900, (0, 200, 500)); kbek("K1BF", 600, 300, 300); kbek("K2BF", 600, 0, 600, (0, 0, 0))
    a += c2("BJ") + [{"id": "ks-BJ", "islem": "kart_sil", "kart": "K2BJ", "tarih": "2027-01-11"}, tah("BJ", 2, "400", "2027-01-12"), {"id": "kg-BJ", "islem": "kart_geri_yukle", "kart": "K2BJ", "tarih": "2027-01-13"}]
    bek("BJ", 500, None); yok += ["adim:kg-BJ:durum", "k1:kart:K1BJ:kalan", "k1:kart:K2BJ:kalan", "k1:fatura:F2BJ:acik"]
    # (g)
    a += [cari("BG"), fat("BG", 1, "900", "2026-12-01"), kart("BG", 1, "900", 3, "2027-02-01", "2026-12-01"), {"id": "t1-BG", "islem": "kart_tahsilat", "kayit": "K1BG", "tutar": "200", "tarih": "2026-12-10"},
          {"id": "kp-BG", "islem": "kart_kapat", "kart": "K1BG", "tarih": gun}, kart("BG", 2, "700", 1, "2027-05-15", gun, ek="r1"), {"id": "ky-BG", "islem": "kart_yeniden_ac", "kart": "K1BG", "tarih": gun},
          kart("BG", 2, "100", 1, "2027-05-15", gun, ek="r2")]
    dur("k2r1-BG", "ret"); dur("k2r2-BG", "ret"); bek("BG", 700, (0, 100, 400)); kbek("K1BG", 900, 200, 700, (200, 0, 0)); e["k1:kart:K1BG:kapali"] = False
    # C3
    a += c2("BI") + [{"id": "i-BI", "islem": "stok_iade", "cari": "BI", "tutar": "100", "tarih": "2026-12-20"}]
    # iki Mevcut Borç kartı + faturasız iade: hangi kartın küçüldüğü BİLİNEN SINIR (S254 = C) — kart anahtarları SUS, bakiye yazılır
    bek("BI", 800, None); yok += ["k1:kart:%s:%s" % (n, x) for n in ("K1BI", "K2BI") for x in ("toplam", "odenen", "kalan")]
    # C4
    a += [cari("DA"), fat("DA", 1, "250", "2026-11-11"), fat("DA", 2, "250", "2026-11-20", adet=5), kart("DA", 1, "300", 3, "2026-12-20", "2026-12-03"), tah("DA", 1, "100", "2026-12-13", fatura="F2DA"),
          {"id": "t2-DA", "islem": "kart_tahsilat", "kayit": "K1DA", "tutar": "50", "tarih": "2026-12-19"}, {"id": "i-DA", "islem": "iade", "ad": "IDA", "fatura": "F2DA", "adet": 4, "tarih": "2027-01-11"}]
    dur("k1-DA", "ok"); bek("DA", 150, None); yok += ["k1:kart:K1DA:%s" % x for x in ("toplam", "odenen", "kalan")]
    for c in ("DB", "DC"):
        a += [cari(c), kart(c, 1, "600", 3, "2027-01-10", "2026-11-10", mevcut=False), {"id": "e-" + c, "islem": "evrak", "ad": "E" + c, "cari": c, "tur": "cek", "tutar": "200", "tarih": "2026-12-12"}]
    a += [{"id": "x-DB", "islem": "karsiliksiz", "evrak": "EDB", "tarih": "2027-01-12"}, {"id": "x-DC", "islem": "tahsil", "evrak": "EDC", "tarih": "2027-01-15"}]
    bek("DB", 600, (200, 400, 600)); kbek("K1DB", 600, 0, 600, (0, 0, 0), False)
    bek("DC", 400, (0, 200, 400)); kbek("K1DC", 600, 200, 400, (200, 0, 0), False)
    yaz(DOSYA[gi], gun,
        "taksit kartının Kalan'ı (CA – CD) ve carinin mevcut borcuna açılan yeni kartın sınırı = bakiye − bütün kartların gösterilen Kalan'ı (BA – BJ), iki kartlı caride faturasız iade (BI), devir eşi kurguları (DA – DC). "
        "devir eşi: 31.12.2026, şu adımdan sonra: CA f9-CA; BA k2-BA; DA t2-DA (sonra i-DA); DB e-DB (sonra x-DB); DC e-DC (sonra x-DC). "
        "Elle: C2'de F 900, K 600 (F'den 600), bağsız 600 → F'nin kalan 300'ü + K'nın 300'ü; F2 600 → bakiye 900 − K Kalan 300 = sınır 600. BB: Alacak Yaz 100 K2'nin ilk taksitinden → 800 − 300 − 500 = 0; BH: +200 fatura → 200. "
        "BC: 1.200 − taksitli faturanın taksiti 300 = 900. BD: 900 − 900 = 0, borç 200'den sonra 200. BE / BG: kapalı kartın Kalan'ı da düşülür → 0. BJ (arada bağsız 400, kart geri yüklenir): SUS — geri yükleme anında 500 − 300 = 200 < 600. "
        "BI kartları SUS (S254 = C), DA kartı SUS (S244 = C); bakiyeleri yazılır. DA: 500 − 100 − 50 − 200 = 150. DB: çek karşılıksız → üç taksit de açık. Sayıların tamamı KARARLAR §62.",
        "KARARLAR §62 Y50-5 … Y50-7; §61 Y49-1; §44 Y32-2 / Y32-3; §45 Y33-1; §36 Y24-2; §28 Y17-5; §37 Y25-3 / Y25-4", a, e, yok, [["cari BI", "S254"], ["cari BJ", "kg-BJ"], ["F2DA", "S244"]])

# ── A1'in SUS alanları: k50-05 (kilitli), k50-06 (kilitsiz)
SUS = lambda *c: [x for c_ in c for x in ("adim:t1-%s:durum" % c_, "k1:cari:%s:bakiye" % c_)]
a = [cari("XA"), fat("XA", 1, "500", "2026-10-01"), {"id": "s-XA", "islem": "supheli_al", "ad": "SXA", "cari": "XA", "tutar": "500", "tarih": "2026-10-06"}, fat("XA", 2, "600", "2026-11-02"),
     fat("XA", 3, "400", "2026-11-03"), cari("XB"), fat("XB", 1, "600", "2026-10-01"), fat("XB", 2, "500", "2026-10-02"),
     {"id": "s-XB", "islem": "supheli_al", "ad": "SXB", "cari": "XB", "tutar": "1100", "tarih": "2026-10-06"},
     {"id": "kilit", "islem": "donem_kilitle", "tarih": "2026-12-31"}, {"id": "d-XB", "islem": "degersiz", "supheli": "SXB", "tutar": "100", "tarih": "2027-01-10"}]
yaz("k50-05-c5c-s-255-31-sus-alanlari-kilitli-20-01", "2027-01-20",
    "faturanın açığını aşan bağlı tahsilatta girdinin iki SUS alanı. XA: dönem kilidi + carinin başka normal borcu (A 500 şüpheli, B 600, C 400; B'ye 800). XB: Değersiz Yaz 10.01'den sonra girilip 05.01 "
    "tarihini taşıyan bağlı 800 (S-255-32). Adımların durumu ve bakiyeler yazılmaz.",
    "KARARLAR §62 Y50-2", a, {"adim:d-XB:durum": "ok"}, SUS("XA", "XB"), [["cari XA", "§62 Y50-2"], ["cari XB", "S-255-32"]],
    en_son=[tah("XA", 1, "800", "2027-01-05", fatura="F2XA"), tah("XB", 1, "800", "2027-01-05", fatura="F1XB")])
a = [cari("XC"), fat("XC", 1, "500", "2026-10-01"), fat("XC", 2, "1000", "2026-10-02", adet=5), {"id": "i-XC", "islem": "iade", "ad": "IXC", "fatura": "F2XC", "adet": 2, "tarih": "2026-10-05"},
     {"id": "s-XC", "islem": "supheli_al", "ad": "SXC", "cari": "XC", "tutar": "500", "tarih": "2026-10-06"}, fat("XC", 3, "100", "2026-11-03"), tah("XC", 1, "800", "2027-01-05", fatura="F2XC")]
yaz("k50-06-c5c-s-255-31-sus-alani-kismi-normal-borc-20-01", "2027-01-20",
    "XC: B 1.000 − iade 400 = 600 açık; B'ye 800 (faturanın tutarını aşmaz); fazla 200, carinin başka normal borcu C 100 → 100'ü mü 0'ı mı önce normal borçtan düşer kararda yok (S-255-29 geri alındı) → SUS.",
    "KARARLAR §62 Y50-1", a, {"adim:i-XC:durum": "ok"}, SUS("XC"), [["cari XC", "§62 Y50-1"]])
