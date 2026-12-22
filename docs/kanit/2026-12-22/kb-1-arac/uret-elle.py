#!/usr/bin/env python3
"""Cari kâhini bakım 48 — k48-01 … k48-11 elle senaryoları. Beklenenler KARARLAR §60 elle tablolarından; model.py çağrılmaz.
Kullanım: python3 -I uret-elle.py <senaryolar klasörü>"""
import json, os, sys

HEDEF = sys.argv[1]


def T(x):  # lira → kuruş
    return int(round(x * 100))


class S:
    def __init__(self, ad, bugun, aciklama, dayanak):
        self.d = {"dil": "destekofis-cari/3", "ad": ad, "bugun": bugun, "aciklama": aciklama, "dayanak": dayanak, "adimlar": [], "elleBeklenen": {}}
        self.yok = []

    def a(self, id_, islem, **k):
        self.d["adimlar"].append(dict({"id": id_, "islem": islem}, **k))

    def b(self, k, **v):
        self.d["elleBeklenen"].update({k + ":" + x.replace("__", ":"): (T(y) if not isinstance(y, (str, bool)) else y) for x, y in v.items()})

    def ok(self, *idler):
        for i in idler:
            self.d["elleBeklenen"]["adim:%s:durum" % i] = "ok"

    def ret(self, *idler):
        for i in idler:
            self.d["elleBeklenen"]["adim:%s:durum" % i] = "ret"

    def yaz(self):
        if self.yok:
            self.d["elleYok"] = self.yok
        with open(os.path.join(HEDEF, self.d["ad"] + ".json"), "w", encoding="utf-8", newline="\n") as f:
            f.write(json.dumps(self.d, ensure_ascii=False, indent=1) + "\n")


TK = {"sayi": 3, "ilkVade": "2027-02-01"}


# ---------------------------------------------------------------- 1.1 (a) (b) (c)
def h11(ad, bugun, ek):
    s = S(ad, bugun,
          "2.5.4 bakım 48 (KARARLAR §60 Y48-1; KULLANICI S-DKKS413-1 = A): yıl devrinden önce, yeni yıl tarihiyle yazılmış KİLİTSİZ iade. F 01.12.2026 taksitli satış 900 (3 adet × 300; 01.02 / 01.03 / 01.04.2027); D 11.12 elle borç 1.000. "
          "A: 10.12 kart seçilmeden 300, 03.01.2027 iade 600 → açık 600 karttan çıkar: Toplam 300, Kalan 0, F ve iade açığı 0; bakiye 900 − 300 + 1.000 − 600 = 1.000; gecikmiş D 1.000. B: tahsilat 600, iade 300 → Toplam 600, Kalan 0, bakiye 1.000, "
          "gecikmiş 1.000. C1: A, D yok → bakiye 0. C2: A, tahsilat KARTTAN → A'nın sayıları. C3: A, D'nin vadesi 01.05.2027 → gecikmiş 0. Hangi taksitin kaldığı YAZILMAZ (S-KS47-1 = A — BİLİNEN SINIR); kendi kartın 'Ödenen'i kâhinde anahtar değil (elle 300 / 600). "
          "Beklenenler ELLE (kâhin koşulmadan). devir eşi: 31.12.2026, iade adımlarından (i-A, i-B, i-C1, i-C2, i-C3) sonra. "
          "DERS 59 — hangi yanlış kod bu testi geçerdi? " + ek,
          "KARARLAR §60 Y48-1, Y48-7; §36 Y24-4; §59 Y47-1")
    C = ["A", "B", "C1", "C2", "C3"]
    for c in C:
        s.a("c-" + c, "cari_ac", ad=c, isim="Kb48 " + c, tarih="2026-09-01")
    for c in C:
        s.a("f-" + c, "fatura", ad="F" + c, cari=c, tutar="900", tarih="2026-12-01", adet=3, taksit=dict(TK))
    for c in C:
        if c == "C2":
            s.a("t-C2", "kart_tahsilat", cari="C2", fatura="FC2", tutar="300", tarih="2026-12-10")
        else:
            s.a("t-" + c, "tahsilat", cari=c, tutar="600" if c == "B" else "300", tarih="2026-12-10")
    for c in ("A", "B", "C2"):
        s.a("d-" + c, "borc", cari=c, tutar="1000", tarih="2026-12-11")
    s.a("d-C3", "borc", cari="C3", tutar="1000", tarih="2026-12-11", vade="2027-05-01")
    for c in C:
        s.a("i-" + c, "iade", ad="I" + c, fatura="F" + c, adet=1 if c == "B" else 2, tarih="2027-01-03")
    s.a("k1", "kontrol", gecikmis=True)
    s.ok("t-C2", *["i-" + c for c in C])
    for c, top, bak, gec in (("A", 300, 1000, 1000), ("B", 600, 1000, 1000), ("C1", 300, 0, 0), ("C2", 300, 1000, 1000), ("C3", 300, 1000, 0)):
        s.b("k1:cari:" + c, bakiye=bak, gecikmis=gec)
        s.b("k1:kart:fatura:F" + c, toplam=top, kalan=0)
        s.b("k1:fatura:F" + c, acik=0)
        s.b("k1:fatura:I" + c, acik=0)
        if c != "C1":
            s.b("k1:hareket:d-" + c, kalan=1000)
    s.b("k1", kasa=300 * 4 + 600)
    s.yaz()


h11("k48-01-c5c-s-dkks413-1-yeni-yil-iadesi-20-01", "2027-01-20",
    "İadeyi asıl faturasına bağlamayıp 03.01'de bağsız dağıtan (505) A'da D'yi 400'e indirir → gecikmiş 400, Toplam 900; B'de 700. Karttan çıkan taksitleri D'ye kaydıran, iadeyi iki kez sayan ya da kartı büyük tutan yol Toplam / bakiyede ayrılır. "
    "Ayırt edemediği: iadenin hangi taksitten başladığı (bilerek).")
h11("k48-02-c5c-s-dkks413-1-yeni-yil-iadesi-02-04", "2027-04-02",
    "Kartı küçültmeyip taksitleri açık bırakan yol, üç vade de geçmiş olduğundan C1 ve C3'te gecikmiş 600 verir (beklenen 0). A'da bağsız dağıtan yolun gecikmişi bu günde beklenenle AYNI (1.000) → o yolu k48-01 ayırır; burada Toplam ayırır.")


# ---------------------------------------------------------------- 1.1 (d)
def h11d(ad, bugun):
    s = S(ad, bugun,
          "2.5.4 bakım 48 (KARARLAR §60 Y48-1; S-DKKS413-1 = A, (d) hücresi; S-T4-1-K = A AYNEN): KİLİTLİ. F 01.12.2026 TAKSİTSİZ 900; 10.12 bağsız 300 → F 600; D 11.12 elle borç 1.000; Dönem Kilidi 31.12.2026; 04.01.2027 F'ye bağlı "
          "('Kapatılacak Fatura') 600 = F'nin kilit günündeki açığı → F 0, D 1.000; bakiye 900 − 300 + 1.000 − 600 = 1.000; gecikmiş 1.000. Beklenenler ELLE (kâhin koşulmadan). devir eşi: 31.12.2026, t2-T adımından sonra. "
          "DERS 59 — hangi yanlış kod bu testi geçerdi? Bağı düşürüp 600'ü bağsız dağıtan yol F'yi (vadesi önce) yine kapatır → AYIRT EDİLMEZ; bağın yerini d66 ailesi ayırır. Kilitli dönemdeki 300'ü bağ fazlası sayıp D'ye kaydıran, 04.01 ödemesini D'ye yazan "
          "ya da iki kez sayan yol F açığı / D Kalan'ında ayrılır.",
          "KARARLAR §60 Y48-1; §44 Y32-4; §46 Y34-6")
    s.a("c-T", "cari_ac", ad="T", isim="Kb48 T", tarih="2026-09-01")
    s.a("f-T", "fatura", ad="FT", cari="T", tutar="900", tarih="2026-12-01", adet=3)
    s.a("t1-T", "tahsilat", cari="T", tutar="300", tarih="2026-12-10")
    s.a("d-T", "borc", cari="T", tutar="1000", tarih="2026-12-11")
    s.a("kilit", "donem_kilitle", tarih="2026-12-31")
    s.a("t2-T", "tahsilat", cari="T", tutar="600", tarih="2027-01-04", fatura="FT")
    s.a("k1", "kontrol", gecikmis=True)
    s.ok("t2-T")
    s.b("k1:cari:T", bakiye=1000, gecikmis=1000)
    s.b("k1:fatura:FT", acik=0)
    s.b("k1:hareket:d-T", kalan=1000)
    s.b("k1", kasa=900)
    s.yaz()


h11d("k48-03-c5c-s-dkks413-1-kilitli-bagli-tahsilat-20-01", "2027-01-20")
h11d("k48-04-c5c-s-dkks413-1-kilitli-bagli-tahsilat-02-04", "2027-04-02")

# ---------------------------------------------------------------- 1.2
s = S("k48-05-c5c-s-msux-1-supheliye-alinmis-fatura", "2027-01-20",
      "2.5.4 bakım 48 (KARARLAR §60 Y48-2; KULLANICI S-MSUX-1 = A): Şüpheli Alacaklar'a alınmış fatura kendi numarası ve tutarıyla açık kalır; bakiye değişmez. X 3.600 (01.07.2026) ve Y 2.400 (01.08.2026; 4 adet × 600) — dilde faturanın vade alanı yok, "
      "vadesiz faturanın vadesi belge günüdür; şüpheliye alma 01.10.2026. Elle tablo KARARLAR §60 (SA … SK); şüpheli tutarı k1'den SONRA Değersiz Alacak denemesiyle ölçülür (sınır + 0,01 RET, sınır KABUL). SE: Y'nin şüpheli payı 1.400 → bağlı 2.000'in 1.400'ü "
      "şüpheliden → 3.600. Bağlı tahsilat / iade yazılan carilerde gecikmiş S138 = C ile yazılmaz (BİLİNEN SINIR). Beklenenler ELLE (kâhin koşulmadan). devir eşi: 31.12.2026 — SA, SB, SI, SJ, SK şüpheliye alma adımından (s-…) sonra; SC, SD, SE, SG 10.01 adımından "
      "ÖNCE; SF 04.01 tahsilatından (t-SF), SH 04.01 iadesinden (i-SH) sonra. DERS 59 — hangi yanlış kod bu testi geçerdi? Şüpheliyi belge açığından düşen yol (504) SA'da X 0; şüpheliyi yalnız sondaki faturadan düşen SB gecikmişinde ayrılır; "
      "bağlı ödemeyi hep en eskiden dağıtan SC / SE / SF'de X'i azaltır; bağsızı Y'ye yazan SD'de ayrılır; SE'nin payını tam tutar sayan yol 3.000, hiç saymayan 5.000 şüpheli bırakır → Değersiz sınırı. Ayırt edemediği: SI'de iki faturanın kendi "
      "aralarındaki sırası (ikisi de tümüyle şüphelide).",
      "KARARLAR §60 Y48-2; §25 S130 (Y14-1); §26 Y15-1 / Y15-4 / Y15-11; §31 Y20-2; §42 Y30-3")
CX = ["SA", "SB", "SC", "SD", "SE", "SF", "SG", "SH"]
for c in CX + ["SI", "SJ", "SK"]:
    s.a("c-" + c, "cari_ac", ad=c, isim="Kb48 " + c, tarih="2026-06-01")
for c in CX:
    s.a("x-" + c, "fatura", ad="X" + c, cari=c, tutar="3600", tarih="2026-07-01")
s.a("x-SI", "fatura", ad="XSI", cari="SI", tutar="500", tarih="2026-07-01")
s.a("y-SI", "fatura", ad="YSI", cari="SI", tutar="700", tarih="2026-07-01")
s.a("x-SJ", "fatura", ad="XSJ", cari="SJ", tutar="1800", tarih="2026-07-01")
s.a("b-SK", "borc", cari="SK", tutar="900", tarih="2026-07-01")
for c in CX:
    s.a("y-" + c, "fatura", ad="Y" + c, cari=c, tutar="2400", tarih="2026-08-01", adet=4)
s.a("x-SK", "fatura", ad="XSK", cari="SK", tutar="400", tarih="2026-08-01")
for c in CX:
    s.a("s-" + c, "supheli_al", ad="S" + c, cari=c, tutar="5000" if c in ("SB", "SE") else "6000", tarih="2026-10-01")
s.a("s-SI", "supheli_al", ad="SSI", cari="SI", tutar="1200", tarih="2026-10-01")
s.a("s-SJ1", "supheli_al", ad="SSJ1", cari="SJ", tutar="1000", tarih="2026-10-01")
s.a("s-SJ2", "supheli_al", ad="SSJ2", cari="SJ", tutar="800", tarih="2026-10-02")
s.a("s-SK", "supheli_al", ad="SSK", cari="SK", tutar="1300", tarih="2026-10-01")
s.a("t-SF", "tahsilat", cari="SF", tutar="1000", tarih="2027-01-04", fatura="YSF")
s.a("i-SH", "iade", ad="ISH", fatura="YSH", adet=1, tarih="2027-01-04")
s.a("t-SC", "tahsilat", cari="SC", tutar="1000", tarih="2027-01-10", fatura="YSC")
s.a("t-SD", "tahsilat", cari="SD", tutar="1000", tarih="2027-01-10")
s.a("t-SE", "tahsilat", cari="SE", tutar="2000", tarih="2027-01-10", fatura="YSE")
s.a("i-SG", "iade", ad="ISG", fatura="YSG", adet=1, tarih="2027-01-10")
s.a("k1", "kontrol", gecikmis=True)
s.ok("t-SF", "i-SH", "t-SC", "t-SD", "t-SE", "i-SG", "s-SJ2")
for c, x, y, bak, gec, sup in (("SA", 3600, 2400, 6000, 0, "6000"), ("SB", 3600, 2400, 6000, 1000, "5000"), ("SC", 3600, 1400, 5000, None, "5000"), ("SD", 2600, 2400, 5000, 0, "5000"), ("SE", 3600, 400, 4000, None, "3600"),
                               ("SF", 3600, 1400, 5000, None, "5000"), ("SG", 3600, 1800, 5400, None, "5400"), ("SH", 3600, 1800, 5400, None, "5400"), ("SI", 500, 700, 1200, 0, "1200")):
    s.b("k1:fatura:X" + c, acik=x)
    s.b("k1:fatura:Y" + c, acik=y)
    s.b("k1:cari:" + c, bakiye=bak)
    if gec is None:
        s.yok.append("k1:cari:%s:gecikmis" % c)
    else:
        s.b("k1:cari:" + c, gecikmis=gec)
    s.a("w1-" + c, "degersiz", supheli="S" + c, tutar=sup + ",01", tarih="2027-01-20")
    s.a("w2-" + c, "degersiz", supheli="S" + c, tutar=sup, tarih="2027-01-20")
    s.ret("w1-" + c)
    s.ok("w2-" + c)
s.b("k1:fatura:XSJ", acik=1800)
s.b("k1:cari:SJ", bakiye=1800, gecikmis=0)
s.b("k1:hareket:b-SK", kalan=900)
s.b("k1:fatura:XSK", acik=400)
s.b("k1:cari:SK", bakiye=1300, gecikmis=0)
s.b("k1:fatura:ISG", acik=0)
s.b("k1:fatura:ISH", acik=0)
s.b("k1", kasa=1000 + 1000 + 1000 + 2000)
for i, kayit, sup in ((1, "SSJ1", "1000"), (2, "SSJ2", "800")):
    s.a("w1-SJ%d" % i, "degersiz", supheli=kayit, tutar=sup + ",01", tarih="2027-01-20")
    s.a("w2-SJ%d" % i, "degersiz", supheli=kayit, tutar=sup, tarih="2027-01-20")
    s.ret("w1-SJ%d" % i)
    s.ok("w2-SJ%d" % i)
s.a("w1-SK", "degersiz", supheli="SSK", tutar="1300,01", tarih="2027-01-20")
s.a("w2-SK", "degersiz", supheli="SSK", tutar="1300", tarih="2027-01-20")
s.ret("w1-SK")
s.ok("w2-SK")
s.yaz()

# ---------------------------------------------------------------- 1.4 + 1.5
VK = {"sayi": 3, "ilkVade": "2027-01-15"}
M59 = ("DERS 59 — hangi yanlış kod bu testi geçerdi? İadeyi karta tahsilattan ÖNCE yerleştiren (503) MB'de taksit Ödenen'i 100 / 0 yerine 0 / 100 verir (Kalan, bakiye, gecikmiş AYNI — yalnız taksit Ödenen ayırır); iadeyi son taksitten düşen yol 20.02 gecikmişinde "
       "ayrılır; kartı kilit varken küçülten yol Toplam 600 verir; tahsilatı görünen Kalan'dan değil kartın tutarından kapatan ME'de taksit 3 Ödenen 100 verir.")


def mb_kur(s, cariler, kilit):
    for c in cariler:
        s.a("c-" + c, "cari_ac", ad=c, isim="Kb48 " + c, tarih="2026-09-01")
    for c in cariler:
        s.a("f-" + c, "fatura", ad="F" + c, cari=c, tutar="900", tarih="2026-12-01", adet=3)
    for c in cariler:
        s.a("kt-" + c, "kart_ac", ad="K" + c, cari=c, tutar="900", taksit=3, ilkVade="2027-01-15", tarih="2026-12-02", mevcut=True)


def mb_adim(s, cariler):
    if "MD" in cariler:
        s.a("t-MD", "kart_tahsilat", kayit="KMD", tutar="100", tarih="2027-01-05")
        s.ok("t-MD")
    for c in cariler:
        s.a("i-" + c, "iade", ad="I" + c, fatura="F" + c, adet=1, tarih="2027-01-10")
        s.ok("i-" + c)
    for c, t in (("MB", "100"), ("MC", "1"), ("ME", "700"), ("MF", "100")):
        if c in cariler:
            ek = {"fazlasiniAvansYaz": True} if c == "ME" else {}
            s.a("t-" + c, "kart_tahsilat", kayit="K" + c, tutar=t, tarih="2027-01-15", **ek)
            s.ok("t-" + c)


MB = ["MA", "MB", "MC", "MD", "ME"]
# cari: bakiye, Ödenen, Kalan, taksit Ödenen'leri, gecikmiş 20.01, 20.02 (kilitli = kilit kalkmış)
MT = {"MA": (600, 0, 600, (0, 0, 0), 0, 300), "MB": (500, 100, 500, (100, 0, 0), 0, 200), "MC": (599, 1, 599, (1, 0, 0), 0, 299), "MD": (500, 100, 500, (100, 0, 0), 0, 200), "ME": (-100, 700, 0, (300, 300, 0), 0, 0)}


def mb_bekle(s, k, i, kilitli):
    for c in MB:
        bak, od, kal, tk, g1, g2 = MT[c]
        s.b("%s:cari:%s" % (k, c), bakiye=bak, gecikmis=(g1, g2)[i])
        s.b("%s:kart:K%s" % (k, c), toplam=900 if kilitli else 600, odenen=od, kalan=kal)
        if kilitli:
            for n, x in enumerate(tk):
                s.b("%s:kart:K%s:taksit%d" % (k, c, n + 1), odenen=x)
        s.b("%s:fatura:I%s" % (k, c), acik=0)


def mf_bekle(s, gec):
    s.b("k1:cari:MF", bakiye=500, gecikmis=gec)
    s.b("k1:kart:KMF", toplam=600, odenen=100, kalan=500)
    s.b("k1:fatura:IMF", acik=0)


s = S("k48-06-c5c-avans-payi-kilitsiz-ve-mf-20-01", "2027-01-20",
      "2.5.4 bakım 48 (KARARLAR §60 Y48-4, S-G1C-NOT-1 = B; Y48-5 (f)): KİLİTSİZ. VA / VB / VC: F 900 (01.12.2026) KENDİ kartı 3 × 300 (15.01 / 15.02 / 15.03.2027). VA: 10.01 bağsız 100 + 12.01 faturasız stok iadesi 300 → kapanan 400, avans payı ELLE 100. "
      "VB: 12.01 stok iadesi 300 → pay 0. VC: 12.01 alış faturası 250 → netleşme, pay 0; gecikmiş yazılmaz (taksitli fatura + karşı yönlü kalem, SK-15 — §18; elle okuma 50). Payın çıktı anahtarı YOK (SÜRÜCÜ İÇİN; KARARLAR §60 tablosu). MF: Mevcut Borç kartı 900, 10.01 iade 300, 15.01 karttan 100, kilit hiç yok → "
      "kart 600'e küçülür, Kalan 500. Beklenenler ELLE (kâhin koşulmadan). DERS 59 — hangi yanlış kod bu testi geçerdi? Stok iadesini ya da alış faturasını avans sayan cümle VA'da 400, VB'de 300, VC'de 250 der — bu senaryonun anahtarları onu AYIRT ETMEZ "
      "(pay anahtarı yok; sürücü cümleyi elle tabloyla karşılaştırır). Kilitsiz iadede kartı küçültmeyen yol MF Toplam 900 verir.",
      "KARARLAR §60 Y48-4, Y48-5; §13 C13.4 (4) / (5); §16 C16.2; §36 Y24-4")
for c in ("VA", "VB", "VC"):
    s.a("c-" + c, "cari_ac", ad=c, isim="Kb48 " + c, tarih="2026-09-01")
for c in ("VA", "VB", "VC"):
    s.a("f-" + c, "fatura", ad="F" + c, cari=c, tutar="900", tarih="2026-12-01", adet=3, taksit=dict(VK))
mb_kur(s, ["MF"], False)
s.a("t-VA", "tahsilat", cari="VA", tutar="100", tarih="2027-01-10")
mb_adim(s, ["MF"])
s.a("r-VA", "stok_iade", cari="VA", tutar="300", tarih="2027-01-12")
s.a("r-VB", "stok_iade", cari="VB", tutar="300", tarih="2027-01-12")
s.a("a-VC", "fatura", ad="AVC", cari="VC", tur="alis", tutar="250", tarih="2027-01-12")
s.a("k1", "kontrol", gecikmis=True)
s.b("k1:cari:VA", bakiye=500, gecikmis=0)
s.b("k1:fatura:FVA", acik=500)
s.b("k1:cari:VB", bakiye=600, gecikmis=0)
s.b("k1:fatura:FVB", acik=600)
s.b("k1:cari:VC", bakiye=650)
s.yok.append("k1:cari:VC:gecikmis")
mf_bekle(s, 0)
s.b("k1", kasa=200)
s.yaz()

s = S("k48-07-c5c-kismi-kart-tahsilati-kilitli-20-01", "2027-01-20",
      "2.5.4 bakım 48 (KARARLAR §60 Y48-5 — KS41-2 = B, KS42-1 = A, KS42-2 = A; Y48-4 (d) (e)): KİLİTLİ (31.12.2026). M*: F 900 (01.12), Mevcut Borç kartı 900 (02.12; 15.01 / 15.02 / 15.03.2027), 10.01 iade 300 → kart küçülmez. Yerleşim k42-02 M2 ile aynı: kart "
      "tahsilatı vadesi ilk gelen taksitten, iade kalanını. MA tahsilatsız: Kalan 600. MB 15.01 karttan 100: t1 tahsilat 100 + iade 200, t2 iade 100 → Kalan 500. MC 1,00: Kalan 599. MD iadeden ÖNCE (05.01) 100: MB ile aynı. ME 700 'Fazlasını Avans Yaz': 600 karta, 100 avans, "
      "iade t3'te. VD (kendi kartı; kilitli iade 300 + 12.01 bağsız 100): kapanan 400, avans payı ELLE 100. VE (kilitli iade 300, 12.01 karttan 100, 14.01 stok iadesi 50): kapanan 450, pay ELLE 0. Beklenenler ELLE (kâhin koşulmadan). " + M59,
      "KARARLAR §60 Y48-4, Y48-5; §54 Y42-2; §55 Y43-1 / Y43-2; §56 Y44-1")
mb_kur(s, MB, True)
for c in ("VD", "VE"):
    s.a("c-" + c, "cari_ac", ad=c, isim="Kb48 " + c, tarih="2026-09-01")
for c in ("VD", "VE"):
    s.a("f-" + c, "fatura", ad="F" + c, cari=c, tutar="900", tarih="2026-12-01", adet=3, taksit=dict(VK))
s.a("kilit", "donem_kilitle", tarih="2026-12-31")
mb_adim(s, MB)
for c in ("VD", "VE"):
    s.a("i-" + c, "iade", ad="I" + c, fatura="F" + c, adet=1, tarih="2027-01-10")
s.a("t-VD", "tahsilat", cari="VD", tutar="100", tarih="2027-01-12")
s.a("t-VE", "kart_tahsilat", cari="VE", fatura="FVE", tutar="100", tarih="2027-01-12")
s.a("r-VE", "stok_iade", cari="VE", tutar="50", tarih="2027-01-14")
s.a("k1", "kontrol", gecikmis=True)
mb_bekle(s, "k1", 0, True)
s.b("k1:cari:VD", bakiye=500, gecikmis=0)
s.b("k1:kart:fatura:FVD", toplam=900, kalan=500)
s.b("k1:cari:VE", bakiye=450, gecikmis=0)
s.b("k1:kart:fatura:FVE", toplam=900, kalan=450)
s.b("k1", kasa=100 + 1 + 100 + 700 + 100 + 100)
s.yaz()

s = S("k48-08-c5c-kismi-kart-tahsilati-kilit-kalkar-20-02", "2027-02-20",
      "2.5.4 bakım 48 (KARARLAR §60 Y48-5; k48-07'nin M* carileri, bugün 20.02.2027 — t2 15.02 geçmiş): k1 kilitli, sonra kilit kaldırılır (girdinin (g) hücresi MB; 25.01), k2. k1 gecikmiş = t2'nin kalanı: MA 300, MB 200, MC 299, MD 200, ME 0. k2: kart iadenin yazıldığı "
      "andaki plana göre 600'e küçülür; Kalan, Ödenen, bakiye, gecikmiş AYNEN. Beklenenler ELLE (kâhin koşulmadan). " + M59 + " Kilit kalkınca kartı iki kez küçülten yol (502) k2 Toplam 300 verir.",
      "KARARLAR §60 Y48-5; §52 Y40-3; §56 Y44-2")
mb_kur(s, MB, True)
s.a("kilit", "donem_kilitle", tarih="2026-12-31")
mb_adim(s, MB)
s.a("k1", "kontrol", gecikmis=True)
s.a("kilit0", "donem_kilitle", tarih="")
s.a("k2", "kontrol", gecikmis=True)
mb_bekle(s, "k1", 1, True)
mb_bekle(s, "k2", 1, False)
s.b("k1", kasa=901)
s.b("k2", kasa=901)
s.yaz()

s = S("k48-09-c5c-kismi-kart-tahsilati-kilitsiz-20-02", "2027-02-20",
      "2.5.4 bakım 48 (KARARLAR §60 Y48-5 (f)): MB'nin KİLİTSİZ eşi, bugün 20.02.2027. F 900, Mevcut Borç kartı 900 (15.01 / 15.02 / 15.03), 10.01 iade 300 → t1 karttan çıkar (Toplam 600); 15.01 karttan 100 → t2; Kalan 500; gecikmiş t2'nin 200'ü. Beklenenler ELLE "
      "(kâhin koşulmadan). DERS 59 — hangi yanlış kod bu testi geçerdi? İadeyi son taksitten kesen yol t1 200 + t2 300 = 500 gecikmiş verir; kartı küçültmeyen Toplam 900.",
      "KARARLAR §60 Y48-5; §36 Y24-4; §51 Y39-3")
mb_kur(s, ["MF"], False)
mb_adim(s, ["MF"])
s.a("k1", "kontrol", gecikmis=True)
mf_bekle(s, 200)
s.b("k1", kasa=100)
s.yaz()


# ---------------------------------------------------------------- 1.6
def h16(ad, kilitli, aciklama):
    s = S(ad, "2027-02-15", aciklama, "KARARLAR §60 Y48-6; §52 Y40-3 / Y40-4; §55 KS42-4 = A; §59 Y47-3")
    P = ["PA", "PB", "PC", "PD", "PE"]
    for c in P:
        s.a("c-" + c, "cari_ac", ad=c, isim="Kb48 " + c, tarih="2026-09-01")
    for c in P:
        s.a("f1-" + c, "fatura", ad="F1" + c, cari=c, tutar="900", tarih="2026-12-03", adet=3)
        s.a("k1-" + c, "kart_ac", ad="K1" + c, cari=c, tutar="900", taksit=3, ilkVade="2027-02-01", tarih="2026-12-03", mevcut=True)
    for c in ("PC", "PD"):
        s.a("f2-" + c, "fatura", ad="F2" + c, cari=c, tutar="900", tarih="2026-12-03", adet=3)
        s.a("k2-" + c, "kart_ac", ad="K2" + c, cari=c, tutar="900", taksit=3, ilkVade="2027-05-01", tarih="2026-12-04", mevcut=True)
    if kilitli:
        s.a("kilit", "donem_kilitle", tarih="2026-12-31")
    for c in ("PB", "PD"):
        s.a("t-" + c, "kart_tahsilat", kayit="K1" + c, tutar="100", tarih="2027-01-10")
        s.ok("t-" + c)
    for c in ("PA", "PB"):
        s.a("f2-" + c, "fatura", ad="F2" + c, cari=c, tutar="900", tarih="2027-01-20", adet=3)
    for c in P:
        s.a("i1-" + c, "iade", ad="I1" + c, fatura="F1" + c, adet=1, tarih="2027-01-25")
        s.ok("i1-" + c)
    for c in ("PC", "PD"):
        s.a("i2-" + c, "iade", ad="I2" + c, fatura="F2" + c, adet=1, tarih="2027-01-25")
        s.ok("i2-" + c)
    s.a("i2-PE", "iade", ad="I2PE", fatura="F1PE", adet=1, tarih="2027-01-26")
    s.ok("i2-PE")
    for c in ("PA", "PB"):
        s.a("x-" + c, "fatura_iptal", fatura="F2" + c, tarih="2027-01-26")
        s.ok("x-" + c)

    def bekle(k, buyuk):
        for c, od, bak in (("PA", 0, 600), ("PB", 100, 500), ("PC", 0, 1200), ("PD", 100, 1100), ("PE", 0, 300)):
            iade1 = 600 if c in ("PC", "PD", "PE") and buyuk or c == "PE" else 300  # kilitli hâlde iki iadenin tamamı carinin vadesi en önce gelen taksitlerine (K1)
            s.b("%s:cari:%s" % (k, c), bakiye=bak, gecikmis=0)
            s.b("%s:kart:K1%s" % (k, c), toplam=900 if buyuk else 900 - iade1, odenen=od, kalan=900 - iade1 - od)
            if c in ("PC", "PD"):
                s.b("%s:kart:K2%s" % (k, c), toplam=900 if buyuk else 600, odenen=0, kalan=900 if buyuk else 600)
            if buyuk:
                for n in (1, 2, 3):
                    s.b("%s:kart:K1%s:taksit%d" % (k, c, n), odenen=od if n == 1 else 0)
                    if c in ("PC", "PD"):
                        s.b("%s:kart:K2%s:taksit%d" % (k, c, n), odenen=0)
        s.b(k, kasa=200)

    s.a("k1", "kontrol", gecikmis=True)
    if kilitli:
        bekle("k1", True)
        s.a("kilit0", "donem_kilitle", tarih="")
        s.a("k2", "kontrol", gecikmis=True)
        bekle("k2", False)
        s.a("kilit1", "donem_kilitle", tarih="2026-12-31")
        s.a("k3", "kontrol", gecikmis=True)
        bekle("k3", True)
    else:
        bekle("k1", False)
    s.yaz()


KURGU = ("f1 03.12.2026 900 (3 adet × 300), Mevcut Borç kartı K1 900 (03.12; 01.02 / 01.03 / 01.04.2027), 25.01.2027 f1'den 300 iade. PA: 20.01 tarihli ikinci satış f2 900, 26.01'de iptal. PB: PA + 10.01 K1'den 100. PC: f2 03.12 900 + ikinci kart K2 900 "
         "(04.12; 01.05 / 01.06 / 01.07), f2'den de 300 iade. PD: PC + 10.01 K1'den 100. PE: tek kart, f1'den iki ayrı iade (25.01 ve 26.01, 300 + 300). ")
h16("k48-10-c5c-s-p1-ikikez-kilit-kalkar-yeniden", True,
    "2.5.4 bakım 48 (KARARLAR §60 Y48-6; KULLANICI S-P1-IKIKEZ = A): kilit varken iade yazılmış Mevcut Borç kartı, kilit kalkınca iki kez küçülmez — 900'lük kart 600 olur (300 değil). KİLİTLİ (31.12.2026). " + KURGU +
    "k1 kilitli: kart 900; iadenin faturada kapatacağı açık yok (tamamı kartta) → kendi gününde bağsız, carinin vadesi en önce gelen taksitine (S-KLDK-2 = A, §47 Y35-13 (a)): Kalan PA 600, PB 500; PC iki iade de K1'in taksitlerine → K1 300, K2 900; PD K1 200, K2 900; PE 300. k2 kilit kalkmış (10.02): her iade KENDİ kartını bir kez küçültür — 600 (PE 300), Kalan PA 600, PB 500, PC 600 / 600, PD 500 / 600, PE 300 — kilitsiz eşi k48-11; k3 kilit yeniden (12.02): k1. Bakiye PA 600, PB 500, PC 1.200, PD 1.100, PE 300; gecikmiş her hâlde 0 (t1 01.02 kapalı). Beklenenler ELLE (kâhin "
    "koşulmadan). DERS 59 — hangi yanlış kod bu testi geçerdi? İki kez küçülten (502) k2 Toplam 300; iptal edilen satışı kartın dışı açık sayıp küçülmeyi ona yazan yol k2 Toplam 900; iadeleri tek karta yığan yol PC'de k2 300 / 900; iki ayrı iadeyi tek sayan PE'de k2 600; yeniden konunca büyütmeyen k3 600; "
    "iadeyi karta bağlamayan t1'i açık bırakır → gecikmiş 300.")
h16("k48-11-c5c-s-p1-ikikez-kilitsiz-esi", False,
    "2.5.4 bakım 48 (KARARLAR §60 Y48-6; S-P1-IKIKEZ = A): k48-10'un hiç kilit konmamış eşi. " + KURGU + "Kart 600 (PE 300), Kalan 600 (PB / PD K1 500, PE 300); bakiye 600 / 500 / 1.200 / 1.100 / 300; gecikmiş 0. Beklenenler ELLE (kâhin koşulmadan). DERS 59 — hangi yanlış kod bu testi "
    "geçerdi? k48-10'un k2'si bununla aynı sayılardır: kilitli ve kilitsiz yolu birlikte yanlış yapan (iki yolda da 300) burada kırılır.")
