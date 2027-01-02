#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Elle doğrulanabilir küçük senaryolar (kâhin; kodu görmeden, kural kitabından).

Her senaryo iş olaylarıyla yazılır (API'den bağımsız: "satış faturası kaydet", "tahsilat al", "devir yap") ve "elle" bölümünde
ELLE HESAPLANMIŞ beklenen sayılar taşır (yorum satırlarında hesabın kendisi). Tutarlar kuruş (100000 = 1.000,00 TL).
uret_beklenen.py bunları senaryolar/<ad>.json (kendi kendine yeten, tanımlar dahil) ve senaryolar/beklenen/<ad>.json (modelin tam
çıktısı, her dal için) olarak yazar; test_model.py elle değerleri ve dosyaların güncelliğini denetler.

Elle yol biçimi: "rapor_adı/anahtar/anahtar…" (raporlar altında) ya da "redler" / "acilis_olabilir" (kök). Anahtarlar: bilanço kalemi
"I.A", mizan satırı "120|C1" (hesap|cari), gelir tablosu kalemi "A", "DNK" …
"""

TANIM = {
    "cariler": {"C1": {"ad": "Ahmet Yılmaz", "tur": "musteri"}, "C2": {"ad": "Ahmet Yılmaz", "tur": "musteri"},
                "C3": {"ad": "Kaya Market", "tur": "musteri"}, "T1": {"ad": "Demir Ltd", "tur": "tedarikci"},
                "T2": {"ad": "Ofis Kira", "tur": "tedarikci"}, "D1": {"ad": "Ali Veli", "tur": "diger"}},
    "bankalar": {"B1": {"ad": "Ziraat Vadesiz"}, "B2": {"ad": "İş Bankası Ticari"}},
    "poslar": {"POS1": {"ad": "Ziraat POS", "banka": "B1"}},
    "kartlar": {"KK1": {"ad": "Şirket Kartı"}},
    "krediler": {"KR1": {"ad": "Ticari Kredi", "banka": "B1"}},
    "urunler": {"U1": {"ad": "Kalem", "birim": "Adet", "alis_fiyati": 1000, "kdv_orani": 20},
                "U2": {"ad": "Defter", "birim": "Adet", "alis_fiyati": 2500, "kdv_orani": 20},
                "U3": {"ad": "Silgi", "birim": "Adet"}},
}


def o(tur, tarih=None, **kw):
    d = {"tur": tur}
    if tarih:
        d["tarih"] = tarih
    d.update(kw)
    return d


def R(ad, rapor, **kw):
    return dict({"tur": "rapor", "ad": ad, "rapor": rapor}, **kw)


def GT(ad, bas, son, **kw):
    return R(ad, "gelir_tablosu", bas=bas, son=son, **kw)


def BIL(ad, tarih, **kw):
    return R(ad, "bilanco", tarih=tarih, **kw)


def MZ(ad, bas, son, **kw):
    return R(ad, "mizan", bas=bas, son=son, **kw)


SENARYOLAR = []


def S(ad, kapsam, olaylar, elle, dallar=(), aciklama="", defter_turu="bilanco"):
    SENARYOLAR.append({"ad": ad, "aciklama": aciklama, "kapsam": list(kapsam), "defter_turu": defter_turu, "olaylar": olaylar,
                       "dallar": list(dallar), "elle": elle})


# ------------------------------------------------------------------------------------------------ S01
S("s01-satis-tahsilat-nakit", ["M-01", "F-01", "T-01", "§4", "§7.4"], [
    o("kasa_acilis", "2026-01-02", tutar=100000),
    o("satis_faturasi", "2026-03-10", id="F1", cari="C1", M=100000, K=20000),
    o("tahsilat", "2026-03-20", cari="C1", yol="nakit", tutar=120000, fatura="F1"),
    MZ("mz", "2026-01-01", "2026-12-31"), GT("gt", "2026-01-01", "2026-12-31"), BIL("bil", "2026-03-31"),
], {"A": {
    # 100: 100000 + 120000; 120|C1: 120000 borç, 120000 alacak; 391: −20000; 600: −100000; 519: −100000
    "mz/satirlar/100/bakiye": 220000, "mz/satirlar/120|C1/borc": 120000, "mz/satirlar/120|C1/alacak": 120000,
    "mz/satirlar/120|C1/bakiye": 0, "mz/satirlar/391/bakiye": -20000, "mz/satirlar/600/bakiye": -100000,
    "mz/satirlar/519/bakiye": -100000, "mz/toplam/borc": 340000, "mz/toplam/alacak": 340000,
    "gt/kalemler/A": 100000, "gt/kalemler/DNK": 100000, "gt/tahmini": False,
    "bil/aktif/I.A": 220000, "bil/pasif/III.I": 20000, "bil/pasif/V.G": 100000, "bil/pasif/V.F": 100000,
    "bil/aktif_toplam": 220000, "bil/pasif_toplam": 220000, "bil/kesin_degil": ["TAMAMLANMAMIS_ACILIS"],
    # bakım 25 İ25-4: tablo 31.03, Mart'ın son günü → Mart biten ay, 391 200 mahsupsuz
    "bil/bilgi": ["KDV_MAHSUBU_YAPILMAMIS:2026-03"],
}}, aciklama="Kasa açılışı 519'a; satış ve nakit tahsilat; G ≠ 0 → Kesin Değil.")

# ------------------------------------------------------------------------------------------------ S02
S("s02-ihracat-tevkifat", ["F-02", "F-03", "KG-24"], [
    o("satis_faturasi", "2026-04-05", id="F1", cari="C1", M=500000, K=0, ihracat=True),
    o("satis_faturasi", "2026-04-06", id="F2", cari="C3", M=100000, K=20000, T=10000),
    GT("gt", "2026-01-01", "2026-12-31"), BIL("bil", "2026-04-30"), MZ("mz", "2026-01-01", "2026-12-31"),
], {"A": {
    # F2: CH = M + K − T = 110000; 391 = K − T = 10000
    "gt/kalemler/A": 600000, "gt/hesaplar/601": 500000, "gt/hesaplar/600": 100000, "gt/kalemler/DNK": 600000,
    "mz/satirlar/120|C3/bakiye": 110000, "mz/satirlar/391/bakiye": -10000, "mz/satirlar/120|C1/bakiye": 500000,
    "bil/aktif/I.C": 610000, "bil/pasif/III.I": 10000, "bil/pasif/V.F": 600000, "bil/kesin_degil": [],
    # bakım 25 İ25-4: tablo 30.04; Nisan'ın 391'i 100 (200 − tevkifat 100) mahsupsuz
    "bil/bilgi": ["KDV_MAHSUBU_YAPILMAMIS:2026-04"],
}}, aciklama="İhracat 601; tevkifatlı satışta 391 = K − T.")

# ------------------------------------------------------------------------------------------------ S03
S("s03-alis-stok-tevkifat-havale", ["M-04", "F-05", "S-01", "T-05", "V-01", "V-02"], [
    o("banka_acilis", "2026-01-01", banka="B1", tutar=1000000),
    o("alis_faturasi", "2026-02-10", id="A1", cari="T1", fatura_turu="stok", M=200000, K=40000, T=20000, kalemler=[{"urun": "U1", "miktar": 20}]),
    o("odeme", "2026-02-20", cari="T1", yol="havale", banka="B1", tutar=220000, fatura="A1"),
    o("kdv_mahsup", ay="2026-02"),
    o("vergi_odeme", "2026-03-26", yol="havale", banka="B1", tutar=20000),
    BIL("bil", "2026-03-31"), MZ("mz", "2026-01-01", "2026-03-31"), GT("gt", "2026-01-01", "2026-03-31"),
], {"A": {
    # 191 tevkifatlıda TAMAMI (40000); CH = 200000 + 40000 − 20000 = 220000; 360 = T = 20000 → ödendi
    # Şubat mahsubu: H 0, İ 40000, D 0 → B 190 40000 / A 191 40000
    "mz/satirlar/102.B1/bakiye": 760000, "mz/satirlar/153/bakiye": 200000, "mz/satirlar/190/bakiye": 40000,
    "mz/satirlar/191/borc": 40000, "mz/satirlar/191/alacak": 40000, "mz/satirlar/360/borc": 20000, "mz/satirlar/360/alacak": 20000,
    "mz/satirlar/320|T1/bakiye": 0,
    # tahmini değerleme: 20 adet × 10000 = 200000 → satışların maliyeti 0
    "bil/aktif/I.A": 760000, "bil/aktif/I.E": 200000, "bil/aktif/I.H": 40000, "bil/pasif/V.G": 1000000,
    "bil/kesin_degil": ["SATISLARIN_MALIYETI_TAHMINI", "TAMAMLANMAMIS_ACILIS"], "gt/kalemler/D": 0, "gt/kalemler/DNK": 0,
}}, aciklama="Tevkifatlı stoklu alış; havale ödeme; KDV mahsubu net ≥ 0 (190).")

# ------------------------------------------------------------------------------------------------ S04
S("s04-gider-yansitma-stopaj-devir", ["F-06", "K-02", "N-02", "N-03", "N-04", "N-06", "N-07", "§7.1"], [
    o("kasa_acilis", "2026-01-01", tutar=5000000),
    o("alis_faturasi", "2026-05-02", id="G1", cari="T2", fatura_turu="gider", gider_turu="genel", M=1000000, K=0, S=200000),
    o("alis_faturasi", "2026-05-03", id="G2", cari="T1", fatura_turu="gider", gider_turu="satis", M=100000, K=20000),
    o("alis_faturasi", "2026-05-04", id="G3", cari="T1", fatura_turu="gider", gider_turu="finansman", M=50000, K=0),
    o("alis_faturasi", "2026-05-05", id="G4", cari="T1", fatura_turu="gider", gider_turu="demirbas", M=300000, K=60000),
    o("kasa_cikis", "2026-05-06", tutar=30000),
    GT("gt", "2026-01-01", "2026-12-31"), BIL("bil", "2026-05-31"), BIL("bil0630", "2026-06-30"),
    # bakım 16 — S-D4A2-1 = A (KULLANICI; README İ16-1): devredilen yılın mahsupsuz ayı (Mayıs) devri DURDURUR; Mayıs mahsup edilince devir yapılır
    o("devir", K="2026-12-31", ad="devir0"),
    o("kdv_mahsup", ay="2026-05"),
    o("devir", K="2026-12-31", ad="devir"),
    MZ("mz_arsiv", "2026-01-01", "2026-12-31", dosya="arsiv"), GT("gt_arsiv", "2026-01-01", "2026-12-31", dosya="arsiv"),
    BIL("bil_yeni", "2027-01-01"),
    o("kdv_mahsup", ay="2027-01"),
], {"A": {
    # E = 770 1000000 + 770.90 30000 + 760 100000 = 1130000; H = 780 50000; DNK = −1180000
    "gt/kalemler/E": 1130000, "gt/kalemler/H": 50000, "gt/kalemler/DNK": -1180000, "gt/hesaplar/770.90": 30000,
    "bil/aktif/I.A": 4970000, "bil/aktif/I.H": 80000, "bil/aktif/II.D": 300000, "bil/pasif/III.B": 1330000,
    "bil/pasif/III.F": 200000, "bil/pasif/V.G": 5000000, "bil/pasif/V.F": -1180000, "bil/aktif_toplam": 5350000,
    # kapanış: N-02 631 100000, 632 1030000, 660 50000; zarar 591'e
    "mz_arsiv/satirlar/631/borc": 100000, "mz_arsiv/satirlar/631/alacak": 100000, "mz_arsiv/satirlar/632/borc": 1030000,
    "mz_arsiv/satirlar/761/borc": 100000, "mz_arsiv/satirlar/761/alacak": 100000, "mz_arsiv/satirlar/770/bakiye": 0,
    "mz_arsiv/satirlar/591/bakiye": 1180000, "gt_arsiv/kalemler/DNK": -1180000,
    # bakım 16 (İ16-1) — ELLE: Mayıs mahsubu İ 80000 (G2 20000 + G4 60000), H 0, D 0 → 31.05 fişi B 190 80000 / A 191 80000; 191 sıfır, 190 80000 devreder
    "devir/yeni_acilis/100": 4970000, "devir/yeni_acilis/191": 0, "devir/yeni_acilis/190": 80000, "devir/yeni_acilis/255": 300000,
    "devir/yeni_acilis/320|T1": -530000, "devir/yeni_acilis/320|T2": -800000, "devir/yeni_acilis/360": -200000,
    "devir/yeni_acilis/519": -5000000, "devir/yeni_acilis/591": 1180000, "devir/kapanis/sonuc": -1180000,
    # K-D S-1 (bakım K-D KD1): önceki yıl zararı V.F'de değil, Geçmiş Yıllar Zararları'nda (eski: bil_yeni/pasif/V.F −1180000)
    "bil_yeni/pasif/V.F": 0, "bil_yeni/pasif/V.E": -1180000, "bil_yeni/detay/V.E/Önceki Yıl Zararı (2026)": -1180000, "bil_yeni/donem_net_kari": 0,
    # EK-1 M8-4 + EK-2 34 (bakım 2): dönemi önceki yılda kalan (mahsup edilmemiş) 191 brüt görünür + Kesin Değil "Önceki Yıl KDV Mahsubu
    # Yapılmamış" ay listesiyle (G2 / G4 Mayıs faturaları → 2026-05)
    # bakım 16 (İ16-1): Mayıs devirden önce mahsup edildi → yeni yılda önceki yılın mahsupsuz ayı yok (eski: "ONCEKI_YIL_KDV_MAHSUBU_YAPILMAMIS:2026-05" de vardı)
    "bil_yeni/kesin_degil": ["TAMAMLANMAMIS_ACILIS"],
    # EK-2 34: t'nin yılında biten mahsupsuz ay yalnız bilgi uyarısı (Kesin Değil değil): 30.06'da Mayıs bitti
    # bakım 25 İ25-4 (EK-2 34 + BAŞ MİMAR KARARI 24.12): tablo ayın son günündeyse o ay biten aydır → 31.05 tablosunda da Mayıs. Eski satır:
    # "bil0630/bilgi": ["KDV_MAHSUBU_YAPILMAMIS:2026-05"], "bil/bilgi": [],
    "bil0630/bilgi": ["KDV_MAHSUBU_YAPILMAMIS:2026-05"], "bil/bilgi": ["KDV_MAHSUBU_YAPILMAMIS:2026-05"],
    # bakım 16 (İ16-1): ilk devir denemesi RET DEVIR_KDV_MAHSUBU, aylar ["2026-05"] (K'nin yılı, ≤ K'nin ayı, 191 net 80000). Ocak 2027: H 0, İ 0, devreden 190
    # 80000 → net İ − H = 0 → fiş satırsız → KDV_MAHSUP_BOS (eski gerekçe: Aralık'ta mahsup edilmemiş 191 etiketsiz gelirdi — artık devir durur)
    # Ders 59 — hangi yanlış kod geçerdi: devri hiç durdurmayan eski kod ilk denemede RET vermez → kırmızı; ayı K'nin ayı (Aralık) ya da yalnız K ayına bakan kod
    # Mayıs'ı görmez → kırmızı; mahsuptan sonra da durduran (fişi saymayan) kod ikinci devirde RET → kırmızı (yeni_acilis/190 yok)
    "redler": ["DEVIR_KDV_MAHSUBU", "KDV_MAHSUP_BOS"], "redler/0/aylar": ["2026-05"],
}}, aciklama="Gider türleri 760/770/780/255, kira stopajı; 7/A yansıtma kapanışta; zarar 591.")

# ------------------------------------------------------------------------------------------------ S05
S("s05-iadeler", ["F-07", "F-08", "KG-8", "V-01", "§5"], [
    o("alis_faturasi", "2026-03-01", id="A1", cari="T1", fatura_turu="stok", M=100000, K=20000, kalemler=[{"urun": "U1", "miktar": 10}]),
    o("satis_faturasi", "2026-03-05", id="F1", cari="C1", M=150000, K=30000, kalemler=[{"urun": "U1", "miktar": 6}]),
    o("satis_iade_faturasi", "2026-03-08", id="I1", cari="C1", M=50000, K=10000, asil_fatura="F1", kalemler=[{"urun": "U1", "miktar": 2}]),
    o("alis_iade_faturasi", "2026-03-09", id="R1", cari="T1", M=20000, K=4000, asil_fatura="A1", kalemler=[{"urun": "U1", "miktar": 2}]),
    o("kdv_mahsup", ay="2026-03"),
    GT("gt", "2026-03-01", "2026-03-31"), BIL("bil", "2026-03-31"), MZ("mz", "2026-03-01", "2026-03-31"),
], {"A": {
    # H = 30000 + 4000 = 34000; İ = 20000 + 10000 = 30000; net −4000 → 360 4000
    "mz/satirlar/360/bakiye": -4000, "mz/satirlar/191/bakiye": 0, "mz/satirlar/391/bakiye": 0,
    # alış 10 adet 100000 − iade 2 adet 20000 → 8 adet 80000, birim 10000; miktar 10−6+2−2 = 4 → 40000; SMM = 80000 − 40000
    "gt/kalemler/A": 150000, "gt/kalemler/B": 50000, "gt/kalemler/C": 100000, "gt/kalemler/D": 40000, "gt/kalemler/DNK": 60000,
    "bil/aktif/I.C": 120000, "bil/aktif/I.E": 40000, "bil/pasif/III.B": 96000, "bil/pasif/III.F": 4000, "bil/pasif/V.F": 60000,
    "bil/kesin_degil": ["SATISLARIN_MALIYETI_TAHMINI"],
}}, aciklama="Satıştan iade 610/191, alıştan iade 153/391; mahsupta 360.")

# ------------------------------------------------------------------------------------------------ S06
S("s06-esmm-gelen-smm", ["F-10", "F-11", "V-05", "V-06", "§7.5"], [
    o("esmm", "2026-06-01", id="E1", cari="C1", brut=1000000, K=200000, S=200000),
    o("gelen_smm", "2026-06-02", id="S1", cari="T1", brut=300000, K=60000, S=60000),
    GT("gt", "2026-01-01", "2026-12-31"), BIL("bil", "2026-06-30"),
], {"A": {
    # E1: CH = 1000000 − 200000 + 200000 = 1000000; 193 200000; S1: CH = 300000 + 60000 − 60000 = 300000; 360 60000
    "gt/kalemler/A": 1000000, "gt/kalemler/E": 300000, "gt/kalemler/DNK": 700000, "gt/kesin_degil": ["BILGI_AMACLI"],
    "bil/aktif/I.C": 1000000, "bil/aktif/I.H": 260000, "bil/pasif/III.B": 300000, "bil/pasif/III.F": 60000,
    "bil/pasif/III.I": 200000, "bil/pasif/V.F": 700000, "bil/bilgi_amacli": True, "bil/kesin_degil": ["BILGI_AMACLI"],
    # bakım 25 İ25-4: tablo 30.06; Haziran 391 2.000, 191 600 mahsupsuz
    "bil/bilgi": ["KDV_MAHSUBU_YAPILMAMIS:2026-06"],
}}, aciklama="Serbest meslek makbuzu (stopaj 193) ve gelen SMM; Defter Türü Serbest Meslek → Bilgi Amaçlı.",
  defter_turu="serbest_meslek")

# ------------------------------------------------------------------------------------------------ S07
S("s07-duzenle-iptal-sil-kilit", ["F-14", "F-15", "F-12", "R-04", "G-7", "Ç3"], [
    o("satis_faturasi", "2026-07-01", id="F1", cari="C1", M=100000, K=20000),
    o("tahsilat", "2026-07-01", id="P1", cari="C1", yol="nakit", tutar=120000, fatura="F1", fatura_odemesi=True),
    o("satis_faturasi", "2026-07-02", id="F2", cari="C1", M=50000, K=10000),
    o("duzenle", kaynak="F2", degisiklik={"M": 80000, "K": 16000}),
    o("iptal", "2026-07-02", kaynak="F1"),
    o("satis_faturasi", "2026-07-03", id="F3", cari="C3", M=30000, K=6000),
    o("sil", kaynak="F3"), o("geri_yukle", kaynak="F3"),
    o("satis_faturasi", "2026-07-04", id="F4", cari="C3", M=10000, K=2000),
    o("sil", kaynak="F4"),
    o("donem_kilitle", tarih="2026-07-02"),
    o("duzenle", kaynak="F2", degisiklik={"M": 1}),
    o("borc_yaz", "2026-07-01", id="F5", cari="C1", tutar=100, aciklama="Fark"),   # kilitli tarihe yazım (seri dışı; VUK sıra-tarih karışmasın)
    o("sil", kaynak="F3"),
    MZ("mz", "2026-07-01", "2026-07-31"), GT("gt", "2026-07-01", "2026-07-31"),
], {"A": {
    # F1 iptal → peşin tahsilatı da yok; F2 düzenlendi 80000 + 16000; F3 geri yüklendi sonra (kilitten sonra) silindi; F4 silindi
    "mz/satirlar/120|C1/bakiye": 96000, "mz/satirlar/600/bakiye": -80000, "mz/satirlar/391/bakiye": -16000,
    # bakım 23 (S-MMI-1 = A; README İ23-1): F1'in asıl maddesi 1.200 + 02.07 ters maddesi 1.200 defterde kalır → toplam borç 960 + 2.400 (eski: 960)
    "mz/toplam/borc": 336000, "mz/satirlar/600/borc": 100000, "gt/kalemler/DNK": 80000,
    "redler": ["KILITLI_DONEM", "KILITLI_DONEM"],
}}, aciklama="Açık dönemde düzenle / iptal / sil / geri yükle maddeyi yeniden türetir; kilitli tarihe yazım 409.")

# ------------------------------------------------------------------------------------------------ S08
S("s08-pos-kg6", ["T-03", "D-01", "D-03", "D-04", "F-07", "KG-6"], [
    o("satis_faturasi", "2026-08-10", id="F1", cari="C1", M=100000, K=0),
    o("tahsilat", "2026-08-10", id="P1", cari="C1", yol="pos", pos="POS1", tutar=100000, komisyon=2500, valor="2026-08-12"),
    o("satis_faturasi", "2026-08-11", id="F2", cari="C3", M=50000, K=0),
    o("tahsilat", "2026-08-11", id="P2", cari="C3", yol="pos", pos="POS1", tutar=50000, komisyon=1000, valor="2026-08-13"),
    o("iptal", kaynak="P2"),
    BIL("bil10", "2026-08-10"), GT("gt10", "2026-08-01", "2026-08-10"), BIL("bil12", "2026-08-12"),
    o("satis_faturasi", "2026-08-20", id="F3", cari="C1", M=40000, K=0),
    o("tahsilat", "2026-08-20", id="P3", cari="C1", yol="pos", pos="POS1", tutar=40000, komisyon=1000, valor="2026-08-25"),
    o("satis_iade_faturasi", "2026-08-22", id="I3", cari="C1", M=10000, K=0, asil_fatura="F3"),
    o("pos_iade", "2026-08-22", tahsilat="P3", cari="C1", tutar=10000),
    MZ("mz", "2026-08-01", "2026-08-31"), GT("gt", "2026-08-01", "2026-08-31"), BIL("bil", "2026-08-31"),
], {"A": {
    # KG-6 A: komisyon satış günü → 08-10'da 108 = 97500, 653 2500
    "bil10/aktif/I.A": 97500, "bil10/pasif/V.F": 97500, "gt10/kalemler/G": 2500, "gt10/kalemler/DNK": 97500,
    "bil12/detay/I.A/102.B1": 97500,
    # P3: valörde net = 40000 − 10000 iade − 1000 komisyon = 29000
    "mz/satirlar/102.B1/bakiye": 126500, "mz/satirlar/108.POS1/bakiye": 0, "mz/satirlar/653/bakiye": 3500,
    "mz/satirlar/120|C1/bakiye": 0, "mz/satirlar/120|C3/bakiye": 50000, "mz/satirlar/610/bakiye": 10000,
    "gt/kalemler/A": 190000, "gt/kalemler/B": 10000, "gt/kalemler/G": 3500, "gt/kalemler/DNK": 176500,
    "bil/aktif/I.A": 126500, "bil/aktif/I.C": 50000, "bil/pasif/V.F": 176500,
}, "KG6=B": {
    # KG-6 B: komisyon valör günü → 08-10'da 108 brüt 100000, gider yok
    "bil10/aktif/I.A": 100000, "bil10/pasif/V.F": 100000, "gt10/kalemler/G": 0, "gt10/kalemler/DNK": 100000,
    "bil12/detay/I.A/102.B1": 97500,
    "mz/satirlar/102.B1/bakiye": 126500, "mz/satirlar/653/bakiye": 3500, "gt/kalemler/DNK": 176500,
}}, dallar=["KG6=B"], aciklama="POS brüt 108, komisyon (KG-6), valör, POS iptal, valörden önce iade.")

# ------------------------------------------------------------------------------------------------ S09
S("s09-cek-senet-alinan", ["T-04", "Ç-01", "Ç-02", "Ç-04", "Ç-05", "Ç-06", "T-08", "Ç-07", "Ç-08"], [
    o("satis_faturasi", "2026-09-01", id="F1", cari="C1", M=300000, K=0),
    o("alis_faturasi", "2026-09-01", id="A1", cari="T1", fatura_turu="gider", M=80000, K=0),
    o("tahsilat", "2026-09-02", cari="C1", yol="cek", evrak="CK1", tutar=100000),
    o("tahsilat", "2026-09-02", cari="C1", yol="senet", evrak="SN1", tutar=50000),
    o("tahsilat", "2026-09-02", cari="C1", yol="cek", evrak="CK2", tutar=80000),
    o("tahsilat", "2026-09-02", cari="C1", yol="cek", evrak="CK3", tutar=30000),
    o("evrak_tahsile_ver", "2026-09-05", evrak="CK1", banka="B1"),
    BIL("bil05", "2026-09-05"),
    o("evrak_tahsil", "2026-09-10", evrak="CK1"),
    o("evrak_tahsil", "2026-09-11", evrak="SN1", yol="kasa"),
    o("odeme", "2026-09-12", cari="T1", yol="ciro", evrak="CK2", tutar=80000),
    o("evrak_karsiliksiz", "2026-09-15", evrak="CK3"),
    o("evrak_karsiliksiz", "2026-09-20", evrak="CK2"),
    o("evrak_tahsile_ver", "2026-09-21", evrak="CK1", banka="B1"),
    MZ("mz", "2026-09-01", "2026-09-30"), BIL("bil", "2026-09-30"),
], {"A": {
    # 09-05: 101.01 = 80000 + 30000; 101.02 = 100000; 121.01 50000; C1 = 300000 − 260000 = 40000
    "bil05/aktif/I.A": 210000, "bil05/aktif/I.C": 90000, "bil05/pasif/III.B": 80000, "bil05/pasif/V.F": 220000,
    "bil05/detay/I.A/101.02": 100000,
    # son: karşılıksız CK3 (portföy) ve CK2 (cirodan dönen) müşteriyi yeniden borçlandırır
    "mz/satirlar/101.01/bakiye": 0, "mz/satirlar/101.02/bakiye": 0, "mz/satirlar/121.01/bakiye": 0,
    "mz/satirlar/102.B1/bakiye": 100000, "mz/satirlar/100/bakiye": 50000, "mz/satirlar/120|C1/bakiye": 150000,
    "mz/satirlar/320|T1/bakiye": -80000,
    "bil/aktif/I.A": 150000, "bil/aktif/I.C": 150000, "bil/pasif/III.B": 80000, "bil/pasif/V.F": 220000,
    "redler": ["EVRAK_DURUMU"],
}}, aciklama="Alınan çek / senet portföy → tahsilde → tahsil, ciro, karşılıksız (portföyden ve cirodan dönen).")

# ------------------------------------------------------------------------------------------------ S10
S("s10-cek-senet-verilen", ["T-07", "Ç-09", "Ç-10", "Ç-11"], [
    o("banka_acilis", "2026-01-01", banka="B1", tutar=500000),
    o("alis_faturasi", "2026-10-01", id="A1", cari="T1", fatura_turu="gider", M=200000, K=0),
    o("odeme", "2026-10-02", cari="T1", yol="cek", evrak="VC1", tutar=120000, banka="B1"),
    o("odeme", "2026-10-02", cari="T1", yol="senet", evrak="VS1", tutar=80000),
    BIL("bil10", "2026-10-10"),
    o("verilen_evrak_ode", "2026-10-20", evrak="VC1", banka="B1"),
    o("verilen_evrak_geri_al", "2026-10-21", evrak="VS1"),
    BIL("bil", "2026-10-31"), MZ("mz", "2026-01-01", "2026-10-31"),
], {"A": {
    # 103 (−) Hazır Değerler içinde eksi
    "bil10/aktif/I.A": 380000, "bil10/detay/I.A/103": -120000, "bil10/pasif/III.B": 80000, "bil10/pasif/V.G": 500000,
    "bil10/pasif/V.F": -200000,
    "mz/satirlar/102.B1/bakiye": 380000, "mz/satirlar/103/bakiye": 0, "mz/satirlar/321/bakiye": 0,
    "mz/satirlar/320|T1/bakiye": -80000, "bil/aktif/I.A": 380000, "bil/pasif/III.B": 80000,
}}, aciklama="Verilen çek 103, senet 321; ödeme ve geri alma.")

# ------------------------------------------------------------------------------------------------ S11
S("s11-kasa-carisiz-kg3", ["K-01", "K-02", "K-03", "K-04", "T-14", "K-14", "M-02", "KG-3"], [
    o("cari_acilis", "2025-12-01", cari="C1", yon="borc", tutar=7000),
    o("hesapsiz_hareket", "2025-12-20", cari="C1", yon="tahsilat", tutar=7000),   # açılıştan ÖNCE bankaya gelmiş (K-14)
    o("banka_acilis", "2026-01-01", banka="B1", tutar=100000),
    o("kasa_giris", "2026-01-05", tutar=20000),
    o("kayit_tahsilati", "2026-01-06", tutar=30000),
    o("kasa_cikis", "2026-01-07", tutar=5000),
    o("bankadan_kasaya", "2026-01-08", banka="B1", tutar=10000),
    o("kasadan_bankaya", "2026-01-09", banka="B1", tutar=4000),
    MZ("mz", "2026-01-01", "2026-01-31"), GT("gt", "2026-01-01", "2026-01-31"), BIL("bil", "2026-01-31"),
], {"A": {
    # KG-3 A = ürün sahibine gösterilen ve onaylanan metin (05.11 17:16): kayıt (dosya) tahsilatı gelir değil → 336.90
    # "Sınıflandırılmamış Tahsilatlar"; carisiz Kasa girişi 649'da (649.90) kalır.
    # kasa 20000 + 30000 − 5000 + 10000 − 4000 = 51000; banka 100000 − 10000 + 4000 = 94000
    "mz/satirlar/100/bakiye": 51000, "mz/satirlar/102.B1/bakiye": 94000, "mz/satirlar/649.90/bakiye": -20000,
    "mz/satirlar/336.90/bakiye": -30000, "mz/satirlar/770.90/bakiye": 5000, "mz/satirlar/519/bakiye": -100000,
    "mz/satirlar/120|C1/bakiye": 0, "gt/kalemler/F": 20000, "gt/kalemler/E": 5000, "gt/kalemler/DNK": 15000,
    "bil/aktif/I.A": 145000, "bil/pasif/III.C": 30000, "bil/pasif/V.G": 100000, "bil/pasif/V.F": 15000,
    "bil/kesin_degil": ["SINIFLANDIRILMAMIS_TAHSILAT", "TAMAMLANMAMIS_ACILIS"],
}, "KG3=KITAP": {
    # GEÇERSİZ (kullanıcı A'yı onayladı): kural kitabı §9 A — ikisi de 649.90
    "mz/satirlar/649.90/bakiye": -50000, "gt/kalemler/F": 50000, "gt/kalemler/DNK": 45000,
    "bil/pasif/V.F": 45000, "bil/kesin_degil": ["TAMAMLANMAMIS_ACILIS"],
}, "KG3=B": {
    # GEÇERSİZ: kitap B — ikisi de 336.90
    "mz/satirlar/336.90/bakiye": -50000, "gt/kalemler/F": 0, "gt/kalemler/DNK": -5000, "bil/pasif/III.C": 50000,
}}, dallar=["KG3=KITAP", "KG3=B"], aciklama="Carisiz kasa girişi / kayıt tahsilatı (KG-3), kasa ↔ banka, hesapsız tahsilat G'ye.")

# ------------------------------------------------------------------------------------------------ S12
S("s12-banka-islemleri", ["K-05", "K-06", "K-07", "K-08", "K-09", "K-10", "K-11", "K-12", "KG-19", "KG-22"], [
    o("banka_acilis", "2026-01-01", banka="B1", tutar=1000000),
    o("banka_acilis", "2026-01-01", banka="B2", tutar=200000),
    o("banka_transfer", "2026-02-01", gonderen="B1", alici="B2", tutar=100000, ucret=500, bsmv=25),
    o("banka_transfer", "2026-02-27", gonderen="B1", alici="B2", tutar=50000, valor="2026-03-02"),
    o("banka_masraf", "2026-02-28", banka="B1", tutar=1000, bsmv=50),
    o("banka_masraf_faturali", "2026-02-28", banka="B2", M=10000, K=2000),
    o("faiz_geliri", "2026-02-28", banka="B1", brut=30000, stopaj=4500),
    o("faiz_gideri", "2026-02-28", banka="B2", tutar=8000),
    o("banka_diger_gelir", "2026-02-28", banka="B1", tutar=2000),
    o("banka_diger_gider", "2026-02-28", banka="B2", tutar=1500),
    BIL("bil", "2026-02-28"), GT("gt", "2026-01-01", "2026-02-28"), BIL("bil2", "2026-03-02"),
], {"A": {
    # B1: 1000000 − 100000 − 525 − 50000 − 1050 + 25500 + 2000 = 875925; B2: 200000 + 100000 + 50000 − 12000 − 8000 − 1500 = 328500
    # bakım 12 (S175 = C, README Ş1): valörlü transfer 27.02'de doğrudan B2'ye — 108.90 yok (bakım 11'e kadar B2 278500, 108.90 50000)
    "bil/detay/I.A/102.B1": 875925, "bil/detay/I.A/102.B2": 328500, "bil/detay/I.A/108.90": 0,
    "bil/aktif/I.A": 1204425, "bil/aktif/I.H": 6500, "bil/pasif/V.G": 1200000, "bil/pasif/V.F": 10925,
    # E = 525 + 1050 + 10000; F = 30000 + 2000; G = 1500; H = 8000
    "gt/kalemler/E": 11575, "gt/kalemler/F": 32000, "gt/kalemler/G": 1500, "gt/kalemler/H": 8000, "gt/kalemler/DNK": 10925,
    "bil2/detay/I.A/102.B2": 328500, "bil2/aktif/I.A": 1204425,
}}, aciklama="Transfer + ücret/BSMV, valörlü transfer işlem gününde doğrudan alıcıya (S175 = C; 108.90 yok), masraf, faizler, diğer gelir/gider.")

# ------------------------------------------------------------------------------------------------ S13
S("s13-kart-kredi-ters-bakiye", ["M-04", "T-06", "D-05", "D-06", "D-07", "D-08", "D-09", "D-10", "T-11", "§7.3"], [
    o("banka_acilis", "2026-01-01", banka="B1", tutar=-50000),
    o("alis_faturasi", "2026-03-01", id="A1", cari="T1", fatura_turu="gider", M=100000, K=0),
    o("odeme", "2026-03-02", cari="T1", yol="kart", kart="KK1", tutar=110000),
    o("kart_harcama", "2026-03-03", kart="KK1", urun="U2", miktar=2, tutar=5000),
    o("kart_faiz", "2026-03-04", kart="KK1", tutar=2000),
    o("kredi_kullan", "2026-03-05", kredi="KR1", banka="B1", tutar=200000),
    o("kart_borc_odeme", "2026-03-06", kart="KK1", banka="B1", tutar=120000),
    o("kredi_odeme", "2026-03-07", kredi="KR1", banka="B1", anapara=50000, faiz=3000),
    BIL("bil07", "2026-03-07"),
    o("tahsilat", "2026-03-08", cari="T1", yol="kart", kart="KK1", tutar=10000),
    BIL("bil", "2026-03-31"), GT("gt", "2026-01-01", "2026-03-31"),
], {"A": {
    # 102.B1 = −50000 + 200000 − 120000 − 53000 = −23000 (KMH → 300); 309 = −110000 − 5000 − 2000 + 120000 = +3000 (→ 136);
    # T1 fazla ödendi +10000 (→ 159); 300.KR1 = −150000; 519 +50000 (V.G eksi)
    "bil07/pasif/III.A": 173000, "bil07/aktif/I.D": 3000, "bil07/aktif/I.E": 15000, "bil07/detay/I.E/320|T1": 10000,
    "bil07/pasif/V.G": -50000, "bil07/pasif/V.F": -105000, "bil07/aktif_toplam": 18000, "bil07/pasif_toplam": 18000,
    "bil/aktif/I.D": 13000, "bil/aktif/I.E": 5000, "bil/aktif_toplam": 18000,
    "gt/kalemler/E": 100000, "gt/kalemler/H": 5000, "gt/kalemler/DNK": -105000,
}}, aciklama="Şirket kartı, kredi, KMH ters bakiye (300), borçlu kart (136), borçlu tedarikçi (159), kredi kartına iade.")

# ------------------------------------------------------------------------------------------------ S14
S("s14-kdv-mahsup-360", ["V-01", "V-02", "V-03", "R-03", "KG-14"], [
    o("banka_acilis", "2026-01-01", banka="B1", tutar=100000),
    o("satis_faturasi", "2026-01-10", id="F1", cari="C1", M=100000, K=20000),
    o("alis_faturasi", "2026-01-11", id="A1", cari="T1", fatura_turu="gider", M=50000, K=10000),
    o("kdv_mahsup", ay="2026-01"),
    o("vergi_odeme", "2026-02-26", yol="havale", banka="B1", tutar=10000),
    o("alis_faturasi", "2026-02-05", id="A2", cari="T1", fatura_turu="gider", M=100000, K=20000),
    o("satis_faturasi", "2026-02-06", id="F2", cari="C1", M=50000, K=10000),
    o("kdv_mahsup", ay="2026-02"),
    o("satis_faturasi", "2026-03-10", id="F3", cari="C1", M=40000, K=8000),
    o("alis_faturasi", "2026-03-11", id="A3", cari="T1", fatura_turu="gider", M=20000, K=4000),
    o("kdv_mahsup", ay="2026-03"),
    R("bd190", "buyuk_defter", hesap="190", bas="2026-01-01", son="2026-03-31"),
    o("satis_faturasi", "2026-04-10", id="F4", cari="C1", M=100000, K=20000),
    o("kdv_mahsup", ay="2026-04"),
    o("kdv_mahsup", ay="2026-04"),
    o("kdv_mahsup_geri_al", ay="2026-04"),
    o("kdv_mahsup", ay="2026-04"),
    o("gecikme_zammi", "2026-05-02", yol="havale", banka="B1", tutar=500),
    o("vergi_odeme", "2026-05-02", yol="havale", banka="B1", tutar=16000),
    BIL("bil", "2026-05-31"), GT("gt", "2026-01-01", "2026-05-31"), MZ("mz", "2026-01-01", "2026-05-31"),
], {"A": {
    # Oca: H 20000 İ 10000 → 360 10000; Şub: İ 20000 H 10000 → 190 +10000; Mar: D 10000, İ 4000, H 8000 → 190 −4000 (6000);
    # Nis: D 6000, H 20000 → A 190 6000, A 360 14000; ödenen 16000 → 360 borçlu 2000 → 198 + BORCLU_360
    "bd190/son_bakiye": 6000, "bd190/toplam_borc": 10000, "bd190/toplam_alacak": 4000,
    "mz/satirlar/190/bakiye": 0, "mz/satirlar/360/bakiye": 2000, "mz/satirlar/191/bakiye": 0, "mz/satirlar/391/bakiye": 0,
    "mz/satirlar/102.B1/bakiye": 73500,
    "gt/kalemler/A": 290000, "gt/kalemler/E": 170000, "gt/kalemler/J": 500, "gt/kalemler/DNK": 119500,
    "bil/aktif/I.H": 2000, "bil/aktif/I.C": 348000, "bil/pasif/III.B": 204000, "bil/aktif_toplam": 423500,
    "bil/kesin_degil": ["BORCLU_360", "TAMAMLANMAMIS_ACILIS"],
    "redler": ["KDV_MAHSUP_TEKRAR"],
}}, aciklama="KDV mahsubu üç durum (360 / 190 artı / 190 eksi), aynı ay iki kez red, Geri Al (ters fiş) ve yeniden; borçlu 360.")

# ------------------------------------------------------------------------------------------------ S15
S("s15-supheli-alacak", ["J-01", "J-02", "J-03", "J-04", "J-05", "J-06", "T-13", "KG-21"], [
    o("satis_faturasi", "2026-01-10", id="F1", cari="C1", M=1000000, K=0),
    o("satis_faturasi", "2026-01-10", id="F2", cari="C2", M=200000, K=0),
    o("supheliye_al", "2026-02-01", id="S1", cari="C1", tutar=800000),
    o("supheliye_al", "2026-02-01", id="S2", cari="C2", tutar=150000),
    o("karsilik_ayir", "2026-02-02", cari="C1", tutar=600000, kayit="S1"),     # EK-2 31: işlemler kayıt başına
    o("karsilik_ayir", "2026-02-02", cari="C2", tutar=50000, kayit="S2"),
    o("karsilik_ayir", "2026-02-03", cari="C1", tutar=300000, kayit="S1"),
    o("tahsilat", "2026-03-01", cari="C1", yol="havale", banka="B1", tutar=300000, supheliden=True),
    BIL("bil03", "2026-03-01"),
    o("degersiz_yaz", "2026-04-01", cari="C1", kayit="S1"),
    o("supheliden_cikar", "2026-05-01", cari="C2", kayit="S2"),
    o("supheliye_al", "2026-06-01", id="S3", cari="C3", tutar=10000),
    BIL("bil", "2026-06-30"), GT("gt", "2026-01-01", "2026-06-30"), MZ("mz", "2026-01-01", "2026-06-30"),
], {"A": {
    # C1: kalan 800000 − 300000 = 500000 < karşılık 600000 → J-04 100000 → 644
    "bil03/aktif/I.C": 350000, "bil03/aktif/I.A": 300000, "bil03/detay/I.C/129|C1": -500000,
    "mz/satirlar/128|C1/bakiye": 0, "mz/satirlar/129|C1/bakiye": 0, "mz/satirlar/128|C2/bakiye": 0,
    "mz/satirlar/120|C2/bakiye": 200000, "mz/satirlar/644/bakiye": -150000, "mz/satirlar/654/bakiye": 650000,
    "gt/kalemler/F": 150000, "gt/kalemler/G": 650000, "gt/kalemler/DNK": 700000,
    "bil/aktif/I.A": 300000, "bil/aktif/I.C": 400000, "bil/pasif/V.F": 700000,
    "redler": ["KARSILIK_FAZLA", "SUPHELI_FAZLA"],
}}, aciklama="Şüpheliye al, karşılık, şüpheliden tahsilat + karşılık çözülmesi, değersiz yaz, şüpheliden çıkar.")

# ------------------------------------------------------------------------------------------------ S16
S("s16-stok-modulu-kg2-kg11", ["S-02", "S-03", "S-04", "S-05", "S-06", "KG-2", "KG-11", "§5"], [
    o("kasa_acilis", "2026-01-01", tutar=500000),
    o("stok_giris", "2026-01-05", urun="U1", miktar=10, tutar=120000, karsi="nakit"),
    o("stok_giris", "2026-01-06", urun="U1", miktar=10, tutar=100000, karsi="cari", cari="T1"),
    o("stok_cikis_satis", "2026-01-10", urun="U1", miktar=5, tutar=90000, karsi="nakit"),
    o("stok_musteri_iadesi", "2026-01-12", urun="U1", miktar=1, tutar=18000, karsi="nakit"),
    o("stok_tedarikci_iadesi", "2026-01-15", urun="U1", miktar=2, tutar=20000, karsi="cari", cari="T1"),
    o("stok_duzeltme", "2026-01-20", urun="U1", miktar=-1),
    GT("gt", "2026-01-01", "2026-01-31"), BIL("bil", "2026-01-31"), R("deg", "degerleme", tarih="2026-01-31"),
], {"A": {
    # birim = (220000 − 20000) / (20 − 2) = 200000/18; miktar 13 → 2600000/18 = 144444,4 → 144444; SMM = 200000 − 144444 = 55556
    "deg/toplam": 144444, "gt/kalemler/A": 90000, "gt/kalemler/B": 18000, "gt/kalemler/D": 55556, "gt/kalemler/DNK": 16444,
    "gt/hesaplar/600.90": 90000, "gt/hesaplar/610.90": 18000,
    "bil/aktif/I.A": 452000, "bil/aktif/I.E": 144444, "bil/pasif/III.B": 80000, "bil/pasif/V.F": 16444,
    "bil/aktif_toplam": 596444, "bil/pasif_toplam": 596444,
}, "KG2=B": {
    # iç yüzde: 90000 × 20/120 = 15000; 18000 × 20/120 = 3000
    "gt/kalemler/A": 75000, "gt/kalemler/B": 15000, "gt/kalemler/DNK": 4444, "bil/pasif/III.I": 15000, "bil/aktif/I.H": 3000,
}, "KG11=B": {
    # satışların maliyeti hesaplanmadı: GT'de D boş; Bilanço'da 153 alış toplamı
    "gt/kalemler/D": 0, "gt/kalemler/DNK": 72000, "bil/aktif/I.E": 200000, "bil/pasif/V.F": 72000,
    "bil/kesin_degil": ["SATISLARIN_MALIYETI_HESAPLANMADI", "TAMAMLANMAMIS_ACILIS"],
}}, dallar=["KG2=B", "KG11=B"], aciklama="Stok modülü (faturasız) belgesiz gelir 600.90; dönemsel ağırlıklı ortalama, tahmini SMM.")

# ------------------------------------------------------------------------------------------------ S17
S("s17-cari-duzeltme-kg16", ["C-01", "C-02", "M-02", "M-03", "KG-16", "KG-4"], [
    o("cari_acilis", "2026-01-01", cari="C2", yon="borc", tutar=200000, aciklama="Devreden bakiye"),
    # kâhin bakımı 8 (W1, G3): KG-16 adayları göç verisidir ("göçte" / "eski kayıt") → yedekten=True; sayılar S47 ile (aşağıda)
    o("borc_yaz", "2026-01-02", id="BY3", cari="C3", tutar=30000, aciklama="Açılış bakiyesi", onay=True, yedekten=True),
    o("borc_yaz", "2026-01-03", id="BY4", cari="C1", tutar=40000, aciklama="açılış farkı", yedekten=True),
    o("alacak_yaz", "2026-01-04", id="AY2", cari="T1", tutar=25000, aciklama="AÇILIŞ", onay=True, yedekten=True),
    o("borc_yaz", "2026-01-05", cari="C1", tutar=50000, aciklama="Fark faturası"),
    o("alacak_yaz", "2026-01-06", cari="C1", tutar=10000, aciklama="İndirim"),
    MZ("mz", "2026-01-01", "2026-01-31"), GT("gt", "2026-01-01", "2026-01-31"),
], {"A": {
    # is_opening (açıklaması "Açılış" değil) → 519; onaylı "Açılış Olabilir" → 519; ONAY BEKLEYEN (BY4) → 519 (S47 A; bakım 7'ye kadar 602.90)
    # 519 = −200000 − 30000 − 40000 + 25000 = −245000; 602.90 = −50000 (Fark faturası); DNK = 50000 − 10000 = 40000
    "mz/satirlar/519/bakiye": -245000, "mz/satirlar/602.90/bakiye": -50000, "mz/satirlar/770.90/bakiye": 10000,
    "mz/satirlar/120|C1/bakiye": 80000, "mz/satirlar/120|C2/bakiye": 200000, "mz/satirlar/120|C3/bakiye": 30000,
    "mz/satirlar/320|T1/bakiye": -25000, "gt/kalemler/A": 50000, "gt/kalemler/DNK": 40000,
    "acilis_olabilir": ["AY2", "BY3", "BY4"],
}, "KG16=B": {
    "mz/satirlar/519/bakiye": -200000, "mz/satirlar/602.90/bakiye": -120000, "mz/satirlar/770.90/bakiye": 35000,
    "gt/kalemler/DNK": 85000, "acilis_olabilir": [],
}}, dallar=["KG16=B"], aciklama="Borç / Alacak Yaz 602.90 / 770.90; açılış işaretiyle (açıklamadan değil) 519; KG-16.")

# ------------------------------------------------------------------------------------------------ S18
S("s18-acilislar-eslestirme", ["M-01", "M-02", "M-03", "M-04", "M-05", "M-06", "M-07", "M-08", "M-09", "M-11", "G-1"], [
    o("kasa_acilis", "2026-01-01", tutar=100000),
    o("banka_acilis", "2026-01-01", banka="B1", tutar=500000),
    o("kart_acilis", "2026-01-01", kart="KK1", tutar=30000),
    o("kredi_acilis", "2026-01-01", kredi="KR1", tutar=200000),
    o("cari_acilis", "2026-01-01", cari="C1", yon="borc", tutar=150000),
    o("cari_acilis", "2026-01-01", cari="T1", yon="alacak", tutar=80000),
    o("stok_acilis", "2026-01-01", kalemler=[{"urun": "U1", "miktar": 2, "birim_maliyet": "10000/3"},
                                            {"urun": "U2", "miktar": 4, "birim_maliyet": 2500}]),
    o("evrak_acilis", "2026-01-01", evrak="CK9", evrak_turu="cek", yon="alinan", durum="portfoy", tutar=40000, cari="C1"),
    o("evrak_acilis", "2026-01-01", evrak="SN9", evrak_turu="senet", yon="alinan", durum="tahsilde", tutar=25000, banka="B1", cari="C1"),
    o("evrak_acilis", "2026-01-01", evrak="VC9", evrak_turu="cek", yon="verilen", tutar=60000, cari="T1", banka="B1"),
    o("kasa_acilis", "2026-01-01", tutar=1),
    BIL("bil0", "2026-01-01"),
    o("acilis_eslestir", tarih="2026-01-01", satirlar=[{"hesap": "500", "alacak": 500000}]),
    o("acilis_eslestir", tarih="2026-01-01", satirlar=[{"hesap": "500", "alacak": 400000}, {"hesap": "570", "alacak": 61667}]),
    o("acilis_eslestir", tarih="2026-01-01", satirlar=[{"hesap": "500", "alacak": 1}]),
    BIL("bil", "2026-01-01"),
], {"A": {
    # stok açılışı: 2 × 10000/3 = 6666,67 → 6667; 4 × 2500 = 10000 → 16667. G = −(100000 + 500000 + 150000 + 16667 + 40000 + 25000)
    # + (30000 + 200000 + 80000 + 60000) = −461667
    "bil0/pasif/V.G": 461667, "bil0/detay/I.E/153 (Tahmini Değerleme)": 16667,
    "bil/aktif/I.A": 580000, "bil/aktif/I.C": 175000, "bil/aktif/I.E": 16667, "bil/pasif/III.A": 230000,
    "bil/pasif/III.B": 80000, "bil/pasif/V.A": 400000, "bil/pasif/V.D": 61667, "bil/aktif_toplam": 771667,
    "bil/kesin_degil": ["SATISLARIN_MALIYETI_TAHMINI"],
    "redler": ["KASA_ACILIS_TEKRAR", "ESLESTIRME_TERS", "ESLESTIRME_TERS"],
}}, aciklama="Bütün modül açılışları G'ye (evrak 602/770'e değil); açılış eşleştirme fişi G'yi kapatır, ters bakiyeye geçiremez.")

# ------------------------------------------------------------------------------------------------ S19
S("s19-taksit-kg5", ["H-01", "H-03", "H-04", "H-06", "M-10", "KG-2", "KG-5", "B1"], [
    o("taksit_karti", "2026-03-01", id="TK1", cari="C1", kaynak="yeni_borc", toplam=120000,
      taksitler=[{"vade": "2026-04-01", "tutar": 40000}, {"vade": "2026-05-01", "tutar": 40000}, {"vade": "2026-06-01", "tutar": 40000}]),
    o("tahsilat", "2026-04-01", cari="C1", yol="nakit", tutar=40000, taksit_karti="TK1"),
    o("taksit_excel", "2026-03-01", id="TE1", cari="C2", toplam=100000, odenen=30000,
      taksitler=[{"vade": "2026-04-01", "tutar": 35000}, {"vade": "2026-05-01", "tutar": 35000}, {"vade": "2026-06-01", "tutar": 30000}]),
    BIL("bil", "2026-04-30"), GT("gt", "2026-01-01", "2026-04-30"),
    R("gec1", "gecikmis", cari="C1", tarih="2026-06-15"), R("gec2", "gecikmis", cari="C2", tarih="2026-06-15"),
], {"A": {
    # H-03 → 600.90 120000; Excel kart (KG-5 A) açılış alacağı 70000 / 519
    "bil/aktif/I.A": 40000, "bil/aktif/I.C": 150000, "bil/pasif/V.G": 70000, "bil/pasif/V.F": 120000,
    "gt/hesaplar/600.90": 120000, "gt/kalemler/DNK": 120000,
    # C1: 04-01 ödendi; 05-01 + 06-01 gecikmiş = 80000. C2: önceden ödenen 30000 ilk taksitten düşer → 5000 + 35000 + 30000
    "gec1/gecikmis": 80000, "gec2/gecikmis": 70000,
}, "KG5=B": {
    "bil/aktif/I.C": 150000, "bil/pasif/V.G": -30000, "bil/pasif/V.F": 220000, "gt/hesaplar/600.90": 220000,
}}, dallar=["KG5=B"], aciklama="Taksit Yeni Borç (belgesiz gelir), taksit tahsilatı, Excel'den yüklenen kart (KG-5).")

# ------------------------------------------------------------------------------------------------ S20
S("s20-ters-bakiye-avans-ayni-ad", ["T-12", "T-09", "§7.3", "G-2"], [

    o("tahsilat", "2026-06-01", cari="C1", yol="nakit", tutar=100000),
    o("odeme", "2026-06-02", cari="D1", yol="nakit", tutar=20000),
    BIL("bil05", "2026-06-05"),
    o("satis_faturasi", "2026-06-10", id="F1", cari="C2", M=30000, K=6000),
    BIL("bil", "2026-06-30"),
], {"A": {
    # avans alacaklı 120|C1 → 340 (III.D); borçlu 336|D1 → 136 (I.D); aynı adlı C1 ve C2 netleşmez
    "bil05/aktif/I.A": 80000, "bil05/aktif/I.D": 20000, "bil05/pasif/III.D": 100000,
    "bil/aktif/I.C": 36000, "bil/pasif/III.D": 100000, "bil/detay/III.D/120|C1": 100000, "bil/detay/I.C/120|C2": 36000,
    "bil/pasif/V.F": 30000, "bil/aktif_toplam": 136000,
}}, aciklama="Avans tahsilatı satış değildir (340), Diğer cariye ödeme borçlu 336 → 136; aynı adlı iki cari ayrı.")

# ------------------------------------------------------------------------------------------------ S21
S("s21-devir-ayni-adli-iki-cari", ["N-09", "N-10", "N-13", "G2"], [
    o("satis_faturasi", "2026-11-01", id="F1", cari="C1", M=100000, K=0),
    o("satis_faturasi", "2026-11-02", id="F2", cari="C2", M=50000, K=0),
    o("tahsilat", "2026-11-05", cari="C2", yol="nakit", tutar=80000),
    o("devir", K="2026-12-31", ad="devir"),
    BIL("bil", "2027-01-01"), GT("gt", "2027-01-01", "2027-12-31"),
], {"A": {
    "devir/yeni_acilis/120|C1": 100000, "devir/yeni_acilis/120|C2": -30000, "devir/yeni_acilis/100": 80000,
    "devir/yeni_acilis/590": -150000, "devir/acilis/cariler/C2/acilis": -30000, "devir/acilis/cariler/C1/acilis": 0,
    "bil/aktif/I.C": 100000, "bil/pasif/III.D": 30000, "bil/kesin_degil": [], "gt/kalemler/DNK": 0,
    # K-D S-1 (KD1): eski bil/pasif/V.F 150000 → önceki yıl kârı Geçmiş Yıllar Kârları'nda
    "bil/pasif/V.F": 0, "bil/pasif/V.D": 150000, "bil/detay/V.D/Önceki Yıl Kârı — Dağıtılmamış (2026)": 150000,
}}, aciklama="Aynı adlı iki cari devirde ayrı; açık kalem F1, avanslı C2 net açılış.")

# ------------------------------------------------------------------------------------------------ S22
S("s22-devir-temel", ["N-01", "N-02", "N-03", "N-04", "N-06", "N-07", "N-09", "N-10", "N-13", "§5", "§6", "V-01"], [
    o("kasa_acilis", "2026-01-01", tutar=200000),
    o("banka_acilis", "2026-01-01", banka="B1", tutar=1000000),
    o("alis_faturasi", "2026-02-01", id="A1", cari="T1", fatura_turu="stok", M=100000, K=20000, kalemler=[{"urun": "U1", "miktar": 10}]),
    o("odeme", "2026-03-01", cari="T1", yol="havale", banka="B1", tutar=120000, fatura="A1"),
    o("alis_faturasi", "2026-06-01", id="A2", cari="T1", fatura_turu="stok", M=140000, K=28000, kalemler=[{"urun": "U1", "miktar": 10}]),
    o("satis_faturasi", "2026-07-01", id="F1", cari="C1", M=200000, K=40000, vade="2026-08-01", kalemler=[{"urun": "U1", "miktar": 8}]),
    o("tahsilat", "2026-08-01", cari="C1", yol="havale", banka="B1", tutar=240000, fatura="F1"),
    o("satis_faturasi", "2026-12-20", id="F2", cari="C3", M=150000, K=30000, vade="2027-01-20", kalemler=[{"urun": "U1", "miktar": 5}]),
    o("alis_faturasi", "2026-12-28", id="G1", cari="T2", fatura_turu="gider", M=60000, K=12000),
    o("kasa_cikis", "2026-12-31", tutar=10000),
    o("kdv_mahsup", ay="2026-02"), o("kdv_mahsup", ay="2026-06"), o("kdv_mahsup", ay="2026-07"), o("kdv_mahsup", ay="2026-12"),
    o("satis_faturasi", "2027-01-05", id="F3", cari="C1", M=30000, K=6000),
    o("tahsilat", "2027-01-10", cari="C3", yol="nakit", tutar=180000, fatura="F2"),
    GT("gt_canli", "2026-01-01", "2026-12-31"),
    o("devir", K="2026-12-31", ad="devir"),
    GT("gt_arsiv", "2026-01-01", "2026-12-31", dosya="arsiv"), MZ("mz_arsiv", "2026-01-01", "2026-12-31", dosya="arsiv"),
    BIL("bil_arsiv", "2026-12-31", dosya="arsiv"),
    BIL("bil", "2027-01-31"), GT("gt", "2027-01-01", "2027-01-31"), R("acik3", "acik_faturalar", cari="C3", tarih="2027-01-31"),
], {"A": {
    # ağırlıklı ortalama (100000 + 140000)/20 = 12000; kalan 7 → DSS 84000; SMM 156000; kâr 350000 − 156000 − 70000 = 124000
    "gt_canli/kalemler/D": 156000, "gt_canli/kalemler/DNK": 124000,
    "devir/kapanis/N01/2026": 156000, "devir/kapanis/DSS": 84000, "devir/kapanis/sonuc": 124000,
    "gt_arsiv/kalemler/A": 350000, "gt_arsiv/kalemler/D": 156000, "gt_arsiv/kalemler/E": 70000, "gt_arsiv/kalemler/DNK": 124000,
    "gt_arsiv/tahmini": False,
    "mz_arsiv/satirlar/621/borc": 156000, "mz_arsiv/satirlar/621/alacak": 156000, "mz_arsiv/satirlar/690/bakiye": 0,
    "mz_arsiv/satirlar/590/bakiye": -124000, "mz_arsiv/satirlar/600/borc": 350000,
    # EK-2 38 / E17 (bakım 2): belgeli gider alışında gider türü boş → 770 (770.90 yalnız tanınmayan değer ve belgesiz çıkış); N-03 ile kapanır.
    # G1 60000 → 770; kasa çıkışı 10000 → 770.90 (ilk commit'te 0 / 70000 yazılmıştı — kasa çıkışı unutulmuştu; elle yeniden hesap)
    "mz_arsiv/satirlar/770.90/borc": 10000, "mz_arsiv/satirlar/770/borc": 60000,
    "bil_arsiv/donem_net_kari": 0, "bil_arsiv/pasif/V.F": 124000, "bil_arsiv/kesin_degil": ["TAMAMLANMAMIS_ACILIS"],
    "devir/arsiv_kapanis/100": 190000, "devir/arsiv_kapanis/102.B1": 1120000, "devir/arsiv_kapanis/153": 84000,
    "devir/arsiv_kapanis/360": -10000, "devir/arsiv_kapanis/320|T1": -168000, "devir/arsiv_kapanis/320|T2": -72000,
    "devir/yeni_acilis/120|C3": 180000, "devir/yeni_acilis/153": 84000, "devir/yeni_acilis/519": -1200000,
    "devir/yeni_acilis/590": -124000,
    "devir/acilis/N13/360": -10000, "devir/acilis/N13/590": -124000, "devir/acilis/N13/519": 134000,
    "bil/aktif/I.A": 1490000, "bil/aktif/I.C": 36000, "bil/aktif/I.E": 84000, "bil/pasif/III.B": 240000,
    "bil/donem_net_kari": 30000, "bil/aktif_toplam": 1610000,
    # K-D S-1 (KD1): eski bil/pasif/V.F 154000 (= 124000 önceki yıl + 30000) → V.F 30000, V.D 124000
    "bil/pasif/V.F": 30000, "bil/pasif/V.D": 124000,
    "gt/kalemler/A": 30000, "gt/kalemler/D": 0, "gt/kalemler/DNK": 30000, "acik3": [],
    # T1: borç 120000 (ödeme); alacak 120000 + 168000 − açık A2 168000
    "devir/acilis/ekstre/T1/Borç Toplamı": 120000, "devir/acilis/ekstre/T1/Alacak Toplamı": 120000,
}}, aciklama="Tam devir: değerleme, 7/A yansıtma, 690 → 692 → 590, açık kalemler, K sonrası kayıtlar, Aralık KDV mahsubu.")

# ------------------------------------------------------------------------------------------------ S23
S("s23-devir-pos-valor-kg6", ["N-11", "KG-6", "D-01"], [
    o("satis_faturasi", "2026-12-30", id="F1", cari="C1", M=100000, K=0),
    o("tahsilat", "2026-12-30", id="P1", cari="C1", yol="pos", pos="POS1", tutar=100000, komisyon=3000, valor="2027-01-02"),
    o("devir", K="2026-12-31", ad="devir"),
    BIL("bil", "2027-01-31"), GT("gt", "2027-01-01", "2027-01-31"), GT("gt_arsiv", "2026-01-01", "2026-12-31", dosya="arsiv"),
], {"A": {
    "devir/yeni_acilis/108.POS1": 97000, "devir/yeni_acilis/590": -97000, "gt_arsiv/kalemler/G": 3000,
    "bil/detay/I.A/102.B1": 97000, "gt/kalemler/G": 0, "gt/kalemler/DNK": 0,
    "bil/pasif/V.F": 0, "bil/pasif/V.D": 97000,   # K-D S-1 (KD1): eski V.F 97000
}, "KG6=B": {
    "devir/yeni_acilis/108.POS1": 100000, "devir/yeni_acilis/590": -100000, "gt_arsiv/kalemler/G": 0,
    "bil/detay/I.A/102.B1": 97000, "gt/kalemler/G": 3000, "gt/kalemler/DNK": -3000,
    "bil/pasif/V.F": -3000, "bil/pasif/V.D": 100000,   # K-D S-1 (KD1): eski V.F 97000 (= 100000 − 3000)
}}, dallar=["KG6=B"], aciklama="Valörü K'den sonraya kalan POS: bekleyen kalem açılışı (KG-6'ya göre net).")

# ------------------------------------------------------------------------------------------------ S24
S("s24-devir-eksi-stok-kg9", ["KG-9", "KG-10", "N-01", "§5.2"], [
    o("alis_faturasi", "2026-03-01", id="A1", cari="T1", fatura_turu="stok", M=100000, K=0, kalemler=[{"urun": "U1", "miktar": 10}]),
    o("alis_faturasi", "2026-03-01", id="A2", cari="T1", fatura_turu="stok", M=50000, K=0, kalemler=[{"urun": "U2", "miktar": 2}]),
    o("satis_faturasi", "2026-06-01", id="F1", cari="C1", M=300000, K=0,
      kalemler=[{"urun": "U1", "miktar": 12}, {"urun": "U2", "miktar": 1}]),
    BIL("bil_arsiv_once", "2026-12-31"),
    o("devir", K="2026-12-31", ad="devir"),
    BIL("bil_arsiv", "2026-12-31", dosya="arsiv"),
    o("alis_faturasi", "2027-02-01", id="A3", cari="T1", fatura_turu="stok", M=120000, K=0, kalemler=[{"urun": "U1", "miktar": 10}]),
    GT("gt", "2027-01-01", "2027-02-28"), R("deg", "degerleme", tarih="2027-02-28"),
], {"A": {
    # KG-9 A: U1 −2 adet → 0; U2 1 × 25000 → DSS 25000; fark 150000 − 25000 = 125000; kâr 175000
    "devir/kapanis/DSS": 25000, "devir/kapanis/sonuc": 175000, "devir/yeni_acilis/153": 25000,
    "bil_arsiv/kesin_degil": ["EKSI_STOK"], "bil_arsiv_once/kesin_degil": ["EKSI_STOK", "SATISLARIN_MALIYETI_TAHMINI"],
    # 2027: U1 DBS (0, 0) + 10 adet 120000 → birim 12000, miktar 8 → 96000; U2 25000 → 121000; SMM = 145000 − 121000
    "deg/toplam": 121000, "gt/kalemler/D": 24000, "gt/kalemler/DNK": -24000,
}, "KG9=B": {
    # eksi değer −2 × 10000 = −20000 → DSS 5000; 2027 birim (−20000 + 120000)/(−2 + 10) = 12500 → 100000 + 25000
    "devir/kapanis/DSS": 5000, "devir/kapanis/sonuc": 155000, "deg/toplam": 125000, "gt/kalemler/D": 0,
}}, dallar=["KG9=B"], aciklama="Eksi miktarlı ürün değerlemesi (KG-9) ve sonraki yıl ortalamasına etkisi.")

# ------------------------------------------------------------------------------------------------ S25
S("s25-devir-onceki-yil-kg12", ["KG-12", "N-08", "§4", "§5.1"], [
    o("kasa_acilis", "2025-01-01", tutar=100000),
    o("alis_faturasi", "2025-03-01", id="A1", cari="T1", fatura_turu="stok", M=100000, K=0, kalemler=[{"urun": "U1", "miktar": 10}]),
    o("satis_faturasi", "2025-05-01", id="F1", cari="C1", M=90000, K=0, kalemler=[{"urun": "U1", "miktar": 6}]),
    o("kasa_cikis", "2025-06-01", tutar=5000),
    o("alis_faturasi", "2026-02-01", id="A2", cari="T1", fatura_turu="stok", M=180000, K=0, kalemler=[{"urun": "U1", "miktar": 12}]),
    o("satis_faturasi", "2026-04-01", id="F2", cari="C1", M=200000, K=0, kalemler=[{"urun": "U1", "miktar": 10}]),
    o("kasa_giris", "2026-05-01", tutar=30000),
    BIL("bil", "2026-12-31"),
    o("devir", K="2026-12-31", ad="devir"),
    GT("gt25", "2025-01-01", "2025-12-31", dosya="arsiv"), GT("gt26", "2026-01-01", "2026-12-31", dosya="arsiv"),
    BIL("bil_yeni", "2027-01-01"),
], {"A": {
    # 2025: SMM 60000, R 25000; 2026: birim (40000 + 180000)/16 = 13750, DSS 6 × 13750 = 82500, SMM 137500, R 92500
    "bil/donem_net_kari": 92500, "bil/gecmis_yillar_kapanmamis": 25000, "bil/pasif/V.K": 25000, "bil/aktif/I.E": 82500,
    "bil/aktif_toplam": 497500,
    "bil/kesin_degil": ["KAPANMAMIS_ONCEKI_YIL", "SATISLARIN_MALIYETI_TAHMINI", "TAMAMLANMAMIS_ACILIS"],
    # EK-1 M4: 2025 için fiş o yılın tarihine YAZILMAZ; K tarihli "Önceki Yıl Sonucu Fişi (2025)": SMM 60000, R 25000 → 570
    "devir/kapanis/onceki_yil/2025/SMM": 60000, "devir/kapanis/onceki_yil/2025/R": 25000, "devir/kapanis/N01/2026": 137500,
    # EK-2 26: yıl alt hesabı 570.2025
    "devir/yeni_acilis/570.2025": -25000, "devir/yeni_acilis/590": -92500,
    "gt25/kalemler/D": 60000, "gt25/kalemler/DNK": 25000, "gt25/tahmini": True, "gt26/kalemler/D": 137500, "gt26/kalemler/DNK": 92500,
    "gt26/tahmini": False,
    # K-D S-1 (KD1): eski V.D 25000 / V.F 92500 → 570.2025 25000 + "Önceki Yıl Kârı — Dağıtılmamış (2026)" 92500 V.D'de
    "bil_yeni/pasif/V.D": 117500, "bil_yeni/pasif/V.F": 0, "bil_yeni/detay/V.D/570.2025": 25000,
    "bil_yeni/detay/V.D/Önceki Yıl Kârı — Dağıtılmamış (2026)": 92500,
}, "KG12=B": {
    "bil/donem_net_kari": 117500, "bil/gecmis_yillar_kapanmamis": 0, "devir/yeni_acilis/590": -117500,
}}, dallar=["KG12=B"], aciklama="Devir yapılmamış önceki yıl: yıl yıl değerleme ve sonuç (KG-12 A: 570 / 580).")

# ------------------------------------------------------------------------------------------------ S26 (iki seçenek)
for _sec, _ad in (("borc_alacak", "s26a-devir-borc-ve-alacaklari-aktar"), ("sadece_bakiye", "s26b-devir-sadece-bakiyeyi-aktar")):
    # EK-1 M12: Borç Toplamı = ≤K borç (50000 + 100000 + 20000) − devreden açık borç kalemleri (F1 75000 + BY 20000) = 75000;
    # Alacak Toplamı = 70000 + 5000 = 75000; "Sadece Bakiyeyi Aktar"da Devir Bakiyesi = 95000 − 95000 = 0 → satır yazılmaz
    _ekstre = ({"devir/acilis/ekstre/C1/Borç Toplamı": 75000, "devir/acilis/ekstre/C1/Alacak Toplamı": 75000,
                "devir/acilis/ekstre/C1/satirlar/0/aciklama": "Devir — Borç Toplamı", "devir/acilis/ekstre/C1/satirlar/2/aciklama": "Devir: F1 (2026-03-01)",
                "devir/acilis/ekstre/C1/satirlar/3/bakiye": 95000}
               if _sec == "borc_alacak" else
               {"devir/acilis/ekstre/C1/Devir Bakiyesi": 0, "devir/acilis/ekstre/C1/satirlar/0/aciklama": "Devir: F1 (2026-03-01)",
                "devir/acilis/ekstre/C1/satirlar/1/aciklama": "Devir: BY (2026-04-01)", "devir/acilis/ekstre/C1/satirlar/1/bakiye": 95000})
    S(_ad, ["§11.2", "KG-17", "G14", "B1", "G2"], [
        o("cari_acilis", "2026-01-01", cari="C1", yon="borc", tutar=50000),
        o("satis_faturasi", "2026-03-01", id="F1", cari="C1", M=100000, K=0),
        o("tahsilat", "2026-03-10", cari="C1", yol="nakit", tutar=70000),
        o("borc_yaz", "2026-04-01", id="BY", cari="C1", tutar=20000, aciklama="Fark"),
        o("alacak_yaz", "2026-05-01", cari="C1", tutar=5000, aciklama="İndirim"),
        R("gec_once", "gecikmis", cari="C1", tarih="2026-12-31"),
        o("devir", K="2026-12-31", secenek=_sec, ad="devir"),
        R("gec_sonra", "gecikmis", cari="C1", tarih="2027-03-15"), R("acik", "acik_faturalar", cari="C1", tarih="2027-01-01"),
    ], {"A": dict({
        # TYK (EK-1 §1, S1, S2): 70000 → vadesi ilk gelen açılış (01-01) 50000 + F1 (vade = belge 03-01) 20000; Alacak Yaz 5000 → F1
        # → F1 kalan 75000; Borç Yaz (vadesiz → 04-01) 20000 açık. Devirde ikisi de AYRI açık kalem (M2) → net kalan 0.
        "devir/yeni_acilis/120|C1": 95000, "devir/yeni_acilis/100": 70000, "devir/yeni_acilis/519": -50000,
        "devir/yeni_acilis/590": -115000, "devir/acilis/cariler/C1/acilis": 0,
        "devir/acilis/acik_kalemler/0/k": "fatura:F1", "devir/acilis/acik_kalemler/1/k": "borc:BY",
        "devir/acilis/acik_kalemler/1/vade": "2026-04-01",
        # bakım 25 — karar (5) = A + S-KTAH-1 = A (README İ25-2; ELLE, modelin ilk koşusundan SONRA fark edildi — girdinin etkilenen listesinde yoktu): Açık Faturalar'da Alacak Yaz
        # satışı kendiliğinden kapatmaz → F1 100.000 − 20.000 (tahsilatın açılıştan artanı) = 80.000; net görünümde (devir açık kalemi) 75.000 aynı. Eski: "acik/0/kalan": 75000
        "acik/0/kalan": 80000, "acik/0/fatura": "F1", "devir/acilis/acik_kalemler/0/kalan": 75000,
        # S1: vadesiz Borç Yaz ertesi günden gecikmiş → 75000 + 20000; devirden sonra aynı (M2)
        "gec_once/gecikmis": 95000, "gec_sonra/gecikmis": 95000,
    }, **_ekstre)}, aciklama="Borç ve Alacakları Aktar / Sadece Bakiyeyi Aktar: defter aynı (cari başına net), ekstre farklı.")

# ------------------------------------------------------------------------------------------------ S27
S("s27-devir-yoldaki-supheli-evrak-taksit", ["N-11", "N-12", "K-07", "M-08", "M-09", "J-04", "H-04", "G3"], [
    o("banka_acilis", "2026-01-01", banka="B1", tutar=500000),
    o("satis_faturasi", "2026-10-01", id="F1", cari="C1", M=200000, K=0),
    o("supheliye_al", "2026-11-01", id="S1", cari="C1", tutar=150000),
    o("karsilik_ayir", "2026-11-02", cari="C1", tutar=100000, kayit="S1"),
    o("satis_faturasi", "2026-11-01", id="F2", cari="C2", M=40000, K=0),
    o("tahsilat", "2026-11-03", cari="C2", yol="cek", evrak="CK1", tutar=40000),
    o("evrak_tahsile_ver", "2026-12-01", evrak="CK1", banka="B1"),
    o("alis_faturasi", "2026-11-01", id="A1", cari="T1", fatura_turu="gider", M=60000, K=0),
    o("odeme", "2026-11-05", cari="T1", yol="cek", evrak="VC1", tutar=60000, banka="B1"),
    o("taksit_karti", "2026-11-10", id="TK1", cari="C3", kaynak="yeni_borc", toplam=90000,
      taksitler=[{"vade": "2026-12-10", "tutar": 30000}, {"vade": "2027-01-10", "tutar": 30000}, {"vade": "2027-02-10", "tutar": 30000}]),
    o("tahsilat", "2026-12-10", cari="C3", yol="nakit", tutar=30000, taksit_karti="TK1"),
    o("banka_transfer", "2026-12-31", gonderen="B1", alici="B2", tutar=100000, valor="2027-01-02"),
    o("devir", K="2026-12-31", ad="devir"),
    o("evrak_tahsil", "2027-01-15", evrak="CK1"),
    o("verilen_evrak_ode", "2027-01-20", evrak="VC1", banka="B1"),
    o("tahsilat", "2027-01-10", cari="C3", yol="nakit", tutar=30000, taksit_karti="TK1"),
    o("tahsilat", "2027-02-01", cari="C1", yol="havale", banka="B1", tutar=60000, supheliden=True),
    BIL("bil", "2027-02-28"), GT("gt", "2027-01-01", "2027-02-28"), R("gec3", "gecikmis", cari="C3", tarih="2027-02-15"),
], {"A": {
    # bakım 12 (S175 = C, README Ş1): 31.12 transferi (valör 02.01) işlem gününde doğrudan B2'ye — yoldaki transfer devri yok (bakım 11'e kadar 108.90 100000)
    "devir/arsiv_kapanis/108.90": 0, "devir/yeni_acilis/108.90": 0, "devir/arsiv_kapanis/102.B2": 100000, "devir/yeni_acilis/102.B2": 100000,
    "devir/yeni_acilis/128|C1": 150000,
    "devir/yeni_acilis/129|C1": -100000, "devir/yeni_acilis/101.02": 40000, "devir/yeni_acilis/103": -60000,
    "devir/yeni_acilis/120|C3": 60000, "devir/yeni_acilis/590": -170000, "devir/acilis/N13": {"590": -170000, "519": 170000},
    # 2027: kalan şüpheli 90000 < karşılık 100000 → 10000 → 644
    "gt/kalemler/F": 10000, "gt/kalemler/DNK": 10000,
    "bil/aktif/I.A": 600000, "bil/aktif/I.C": 80000, "bil/detay/I.A/102.B2": 100000, "bil/detay/I.A/102.B1": 440000,
    "bil/pasif/V.F": 10000, "bil/pasif/V.D": 170000, "gec3/gecikmis": 30000,   # K-D S-1 (KD1): eski V.F 180000 (= 170000 + 10000)
    # EK-1 M13: J-01 150000 F1'den çıkıp şüpheli kuyruğuna geçti; CH'de F1 50000 açık kalem; 128 ayrı (aynı tutar iki kez taşınmaz)
    "devir/acilis/acik_kalemler/0/k": "fatura:F1", "devir/acilis/acik_kalemler/0/kalan": 50000,
    "devir/acilis/supheli/C1/tutar": 150000, "devir/acilis/supheli/C1/kalemler/0/k": "fatura:F1",
    "devir/acilis/supheli/C1/kalemler/0/kalan": 150000,
    # taksit kartı açık taksitleriyle devreder (M1e / G3); net kalan 0
    "devir/acilis/kartlar/TK1/acik_taksitler/0/vade": "2027-01-10", "devir/acilis/kartlar/TK1/acik_taksitler/0/kalan": 30000,
    "devir/acilis/kartlar/TK1/acik_taksitler/1/kalan": 30000, "devir/acilis/cariler/C3/acilis": 0,
}}, aciklama="Yoldaki transfer, açık şüpheli, tahsildeki ve verilen çek, taksit kartı devirde; yeni yılda kapanışları.")

# ------------------------------------------------------------------------------------------------ S28
S("s28-devri-yenile-kg7", ["N-14", "KG-7", "G7", "G13", "V-01"], [
    o("banka_acilis", "2026-01-01", banka="B1", tutar=1000000),
    o("satis_faturasi", "2026-12-10", id="F1", cari="C1", M=100000, K=20000, vade="2027-01-10"),
    o("kdv_mahsup", ay="2026-12"),
    o("devir", K="2026-12-31", ad="devir"),
    o("tahsilat", "2027-01-15", cari="C1", yol="havale", banka="B1", tutar=60000, fatura="F1"),
    o("devri_yenile", ad="yenile", duzeltmeler=[
        o("alis_faturasi", "2026-12-28", id="G9", cari="T1", fatura_turu="gider", M=50000, K=10000, indirim_ayi="2027-01")]),
    o("kdv_mahsup", ay="2027-01"),
    BIL("bil", "2027-01-31"), MZ("mz", "2027-01-01", "2027-01-31"), R("acik", "acik_faturalar", cari="C1", tarih="2027-01-31"),
    o("devri_yenile", ad="yenile2", duzeltmeler=[
        o("satis_iade_faturasi", "2026-12-29", id="I9", cari="C1", M=100000, K=20000, asil_fatura="F1")]),
    BIL("bil_arsiv", "2026-12-31", dosya="arsiv"), R("af", "acilis_fisleri", tarih="2027-01-01"),
], {"A": {
    # bakım 2 — karar (7): yalnız devrin ürettiği fişler yeniden yazılır; yevmiyede TEK açılış fişi (iki yenilemeden sonra da)
    "af": ["devir_acilis:devir-2026-1"],
    "yenile/fark/590": 50000, "yenile/fark/191": 10000, "yenile/fark/320|T1": -60000,
    "yenile/acilis/N13/191@2027-01": 10000,
    # Ocak mahsubu: İ = devirle gelen, Ocak'a ertelenmiş 10000 → 190 10000
    "mz/satirlar/191/bakiye": 0, "mz/satirlar/190/bakiye": 10000, "mz/satirlar/120|C1/bakiye": 60000,
    "acik/0/kalan": 60000, "bil/pasif/V.F": 0, "bil/pasif/V.D": 50000,   # K-D S-1 (KD1): eski V.F 50000
    # ikinci yenileme: I9 F1'i kapatır, F1'in K sonrası bağı (60000) var → çakışma, hiçbir şey değişmez
    "redler": ["DEVIR_YENILE_CAKISMA"], "bil_arsiv/pasif/V.F": 50000,
}}, aciklama="Devri Yenile: geç gelen Aralık faturası (KDV indirimi Ocak'ta, KG-7); Devir Raporu farkı; çakışma listesi.")

# ------------------------------------------------------------------------------------------------ S29
S("s29-devri-geri-al", ["N-15"], [
    o("kasa_acilis", "2026-01-01", tutar=10000),
    o("satis_faturasi", "2026-06-01", id="F1", cari="C1", M=20000, K=0),
    o("satis_faturasi", "2027-01-05", id="F2", cari="C1", M=5000, K=0),
    o("devir", K="2026-12-31", ad="devir"),
    o("satis_faturasi", "2027-01-10", id="F3", cari="C1", M=3000, K=0),
    o("devri_geri_al", ad="geri"),
    MZ("mz", "2026-01-01", "2027-12-31"),
], {"A": {
    "mz/satirlar/120|C1/bakiye": 25000, "mz/satirlar/600/bakiye": -25000, "mz/satirlar/519/bakiye": -10000,
    "geri/kaybolan_hareketler": ["F3"],
}}, aciklama="Devri Geri Al devir öncesi kalıcı yedeğe döner; devirden sonra girilen kayıt kaybolur (BİLİNEN SINIR).")

# ------------------------------------------------------------------------------------------------ S30
S("s30-kilit-kural-farki-kg15", ["Ç3", "KG-15", "N-16", "KG-16"], [
    o("kasa_acilis", "2026-01-01", tutar=100000),
    o("evrak_acilis", "2026-01-01", evrak="CK1", evrak_turu="cek", yon="alinan", durum="portfoy", tutar=30000, cari="C1"),
    o("evrak_acilis", "2026-01-01", evrak="VC1", evrak_turu="cek", yon="verilen", tutar=20000, cari="T1", banka="B1"),
    o("cari_acilis", "2026-01-01", cari="C1", yon="borc", tutar=40000, aciklama="Devreden bakiye"),
    o("borc_yaz", "2026-01-02", id="BY2", cari="C2", tutar=50000, aciklama="Açılış bakiyesi", yedekten=True),   # bakım 8 W1: göç verisi
    o("satis_faturasi", "2026-02-01", id="F1", cari="C3", M=100000, K=0),
    o("donem_kilitle", tarih="2026-03-31", kural="2.4.9"),
    R("fark", "kural_farki"),
    o("satis_faturasi", "2026-03-15", id="FX", cari="C3", M=100, K=0),
    o("satis_faturasi", "2026-04-10", id="F2", cari="C3", M=50000, K=0),
    o("acilis_onayla", kaynak="BY2", karar="onay"),   # bakım 8 W4: kilitli (göçte donan) adayın onayı fişten ÖNCE (B16 sırası)
    o("kural_farki_duzelt"),
    BIL("bil", "2026-04-30"), GT("gt", "2026-01-01", "2026-04-30"), MZ("mz", "2026-01-01", "2026-04-30"),
    BIL("bil0331", "2026-03-31"),
], {"A": {
    "bil0331/pasif/V.A": 150000,
    # donmuş (2.4.9): açılışlar 500, alınan evrak 602, verilen evrak 770, cari açılışı açıklamadan (C1 "Devreden bakiye" → 602.90, BY2 → 500);
    # güncel: hepsi 519 — BY2 de (S47 A: onaya kadar 519, onaylı 519; bakım 7'ye kadar 602.90): 519 = −(100000 + 30000 − 20000 + 40000 + 50000)
    "fark/500": 150000, "fark/519": -200000, "fark/602": 30000, "fark/770": -20000, "fark/602.90": 40000,
    "mz/satirlar/500/bakiye": 0, "mz/satirlar/519/bakiye": -200000, "mz/satirlar/602/bakiye": 0,
    "mz/satirlar/602.90/bakiye": 0,
    "gt/kalemler/A": 150000, "gt/kalemler/E": 0, "gt/kalemler/DNK": 150000,
    "bil/aktif_toplam": 350000, "bil/pasif/V.G": 200000, "bil/kesin_degil": ["TAMAMLANMAMIS_ACILIS"],
    # bakım 25 İ25-3: 01.04 fişi farkı kapattı → 30.04 tablosunda bilgi satırı; 31.03 fişten önce → yok
    "bil/bilgi": ["KURAL_FARKI_DUZELTILDI"], "bil0331/bilgi": [],
    "redler": ["KILITLI_DONEM"], "acilis_olabilir": ["BY2"],
}, "KG15=B": {
    "mz/satirlar/500/bakiye": -150000, "mz/satirlar/519/bakiye": 0, "gt/kalemler/A": 220000, "gt/kalemler/E": 20000,
    "gt/kalemler/DNK": 200000, "bil/pasif/V.A": 150000, "bil/kesin_degil": ["KURAL_DEGISIKLIGI_FARKI"],
    "redler": ["KILITLI_DONEM", "KG15_B_DUZELTILMEZ"],
}}, dallar=["KG15=B"], aciklama="2.4.9 kuralıyla donmuş kilitli dönem; KG-15 A ilk açık güne Kural Farkı Düzeltme Fişi.")

# ------------------------------------------------------------------------------------------------ S31
S("s31-eslestirme-sonra-devir", ["M-11", "N-13", "§6.3"], [
    o("kasa_acilis", "2026-01-01", tutar=50000),
    o("cari_acilis", "2026-01-01", cari="C1", yon="borc", tutar=20000),
    o("acilis_eslestir", tarih="2026-01-01", satirlar=[{"hesap": "500", "alacak": 60000}, {"hesap": "570", "alacak": 10000}]),
    o("satis_faturasi", "2026-05-01", id="F1", cari="C3", M=10000, K=0),
    o("devir", K="2026-12-31", ad="devir"),
    BIL("bil", "2027-01-01"),
], {"A": {
    # EK-2 26: eşleştirmede yıl girilmeyen 570 → 570.0000 "Yılı Belirtilmemiş"
    "devir/yeni_acilis/500": -60000, "devir/yeni_acilis/570.0000": -10000, "devir/yeni_acilis/590": -10000,
    "devir/acilis/N13/519": 80000, "devir/acilis/N13/500": -60000, "bil/kesin_degil": [], "bil/pasif/V.A": 60000,
    # K-D S-1 (KD1): eski V.D 10000 / V.F 10000 → 570.0000 10000 + "Önceki Yıl Kârı — Dağıtılmamış (2026)" 10000
    "bil/pasif/V.D": 20000, "bil/pasif/V.F": 0,
}}, aciklama="Eşleştirilmiş açılış (G = 0) devirde de 0 kalır; 500 / 570 aynen açılır.")

# ------------------------------------------------------------------------------------------------ S32
S("s32-yil-donumu-29-subat", ["G-4", "V-01", "KG-12", "N-08", "M11"], [
    o("kasa_acilis", "2027-12-31", tutar=10000),
    o("satis_faturasi", "2027-12-31", id="F1", cari="C1", M=100000, K=20000),
    o("satis_faturasi", "2028-01-01", id="F2", cari="C1", M=50000, K=10000),
    o("alis_faturasi", "2028-02-29", id="A1", cari="T1", fatura_turu="gider", M=30000, K=6000),
    o("kdv_mahsup", ay="2027-12"), o("kdv_mahsup", ay="2028-01"), o("kdv_mahsup", ay="2028-02"),
    GT("gt27", "2027-01-01", "2027-12-31"), GT("gt28", "2028-01-01", "2028-12-31"), BIL("bil", "2028-02-29"),
    o("satis_faturasi", "2028-03-01", id="F3", cari="C1", M=10000, K=0),
    o("devir", K="2028-02-29", ad="devir_red"),                        # M11: K yalnız 31 Aralık → red
    o("devir", K="2028-12-31", bugun="2028-03-02", ad="devir_red2"),   # M11: K geçmiş bir yıl sonu olmalı → red
    o("devir", K="2027-12-31", ad="devir"),
    BIL("bil_yeni", "2028-03-01"),
    GT("gt_yeni", "2028-03-01", "2028-12-31"), R("yev", "yevmiye", bas="2028-03-01", son="2028-03-01"),
    R("yev29", "yevmiye", bas="2028-02-29", son="2028-02-29"),
], {"A": {
    "gt27/kalemler/DNK": 100000, "gt28/kalemler/DNK": 20000,
    "bil/donem_net_kari": 20000, "bil/gecmis_yillar_kapanmamis": 100000, "bil/aktif/I.H": 6000, "bil/pasif/III.F": 30000,
    "bil/aktif_toplam": 196000,
    "redler": ["DEVIR_K_31_ARALIK", "DEVIR_K_GELECEK"],
    # K = 2027-12-31: arşivde 2027 (F1 100000 → 590); yeni yıl 01.01.2028 açılışı; 2028 kayıtları yeni yılda
    "devir/yeni_acilis/590": -100000, "devir/yeni_acilis/120|C1": 120000, "devir/yeni_acilis/360": -20000,
    "devir/yeni_acilis/100": 10000, "devir/yeni_acilis/519": -10000,
    # 01.03.2028: 590 100000 (açılış) + hesaplanmış 2028 kârı 50000 − 30000 + 10000 = 30000 → V.F 130000
    # K-D S-1 (KD1): eski bil_yeni/pasif/V.F 130000 → 2027 kârı 100000 V.D "Önceki Yıl Kârı — Dağıtılmamış (2027)"; V.F yalnız 2028
    "bil_yeni/pasif/V.F": 30000, "bil_yeni/pasif/V.D": 100000, "bil_yeni/donem_net_kari": 30000, "bil_yeni/kesin_degil": ["TAMAMLANMAMIS_ACILIS"],
    "gt_yeni/kalemler/A": 10000, "yev/0/sinif": 1, "yev/-1/kaynak": "F3",
    # 29 Şubat 2028 mahsup fişi ayın son günü (dönem sonu sınıfı)
    "yev29/1/tur": "kdv_mahsup", "yev29/1/tarih": "2028-02-29", "yev29/1/sinif": 2,
}}, aciklama="Yıl dönümü (31.12 / 01.01), 29 Şubat 2028 mahsup tarihi; K yalnız geçmiş bir yılın 31 Aralık'ı (EK-1 M11).")

# ------------------------------------------------------------------------------------------------ S33
S("s33-gecikmis-b1", ["B1", "H-01", "T-04"], [
    o("satis_faturasi", "2026-01-10", id="F1", cari="C1", M=100000, K=0, vade="2026-02-10"),
    o("satis_faturasi", "2026-02-10", id="F2", cari="C1", M=60000, K=0, vade="2026-03-10"),
    o("satis_faturasi", "2026-03-01", id="F3", cari="C1", M=120000, K=0),
    o("taksit_karti", "2026-03-01", id="TK1", cari="C1", kaynak="fatura", fatura="F3", toplam=120000,
      taksitler=[{"vade": "2026-04-01", "tutar": 40000}, {"vade": "2026-05-01", "tutar": 40000}, {"vade": "2026-06-01", "tutar": 40000}]),
    o("tahsilat", "2026-03-15", cari="C1", yol="nakit", tutar=70000),
    o("tahsilat", "2026-03-20", cari="C1", yol="cek", evrak="CK1", tutar=60000, fatura="F2"),
    o("tahsilat", "2026-04-01", cari="C1", yol="nakit", tutar=40000, taksit_karti="TK1"),
    o("borc_yaz", "2026-04-05", cari="C1", tutar=10000, aciklama="Gecikme bedeli", vade="2026-04-20"),
    R("gec0401", "gecikmis", cari="C1", tarih="2026-04-01"), R("gec0501", "gecikmis", cari="C1", tarih="2026-05-01"),
    R("gec0515", "gecikmis", cari="C1", tarih="2026-05-15"),
], {"A": {
    # bağsız 70000 en eski faturaya (F1 → 30000); F2 çekle kapandı; F3 yalnız taksit (05-01 40000); vadeli borç 10000
    # 05-01'de 05-01 vadeli taksit henüz gecikmiş değil (vade < tarih)
    "gec0401/gecikmis": 30000, "gec0501/gecikmis": 40000, "gec0515/gecikmis": 80000,
}, "B1=B": {
    "gec0401/gecikmis": 0, "gec0501/gecikmis": 10000, "gec0515/gecikmis": 50000,
}}, dallar=["B1=B"], aciklama="Ortak gecikmiş borç (B1): vadesi geçmiş fatura kalanı, taksitli faturada taksit, çekle kapanan.")

# ------------------------------------------------------------------------------------------------ S34
S("s34-ocakta-aralik-iadesi", ["F-09", "G13.1", "N-10"], [
    o("alis_faturasi", "2026-11-01", id="A1", cari="T1", fatura_turu="stok", M=100000, K=20000, kalemler=[{"urun": "U1", "miktar": 10}]),
    o("satis_faturasi", "2026-12-15", id="F1", cari="C1", M=150000, K=30000, kalemler=[{"urun": "U1", "miktar": 5}]),
    o("kdv_mahsup", ay="2026-11"), o("kdv_mahsup", ay="2026-12"),
    o("devir", K="2026-12-31", ad="devir"),
    o("satis_iade_faturasi", "2027-01-10", id="I1", cari="C1", M=30000, K=6000, asil_fatura="F1", kalemler=[{"urun": "U1", "miktar": 1}]),
    o("kdv_mahsup", ay="2027-01"),
    R("acik", "acik_faturalar", cari="C1", tarih="2027-01-31"), GT("gt", "2027-01-01", "2027-01-31"), BIL("bil", "2027-01-31"),
], {"A": {
    "devir/kapanis/sonuc": 100000, "devir/yeni_acilis/360": -10000,
    "acik/0/kalan": 144000, "gt/kalemler/B": 30000, "gt/kalemler/D": -10000, "gt/kalemler/DNK": -20000,
    "bil/aktif/I.E": 60000, "bil/aktif/I.H": 6000, "bil/aktif_toplam": 210000,
    "bil/pasif/V.F": -20000, "bil/pasif/V.D": 100000,   # K-D S-1 (KD1): eski V.F 80000 (= 100000 − 20000)
}}, aciklama="Ocak'ta Aralık faturasının iadesi: açık kalemi önce kapatır; 610 / 191 yeni yılda; stok geri girer.")

# ------------------------------------------------------------------------------------------------ S35
S("s35-banka-ters-kayit", ["R-01", "R-02", "KG-18"], [
    o("banka_acilis", "2026-01-01", banka="B1", tutar=100000),
    o("banka_masraf", "2026-03-01", id="M1", banka="B1", tutar=5000),
    o("banka_diger_gider", "2026-03-02", id="M2", banka="B1", tutar=2000),
    BIL("bil04", "2026-03-04"),
    o("ters", "2026-03-05", hedef="M1"),
    o("ters", "2026-03-06", hedef="M2"),
    o("banka_masraf", "2026-03-06", banka="B1", tutar=2500),
    BIL("bil", "2026-03-31"), GT("gt", "2026-01-01", "2026-03-31"), MZ("mz", "2026-01-01", "2026-03-31"),
], {"A": {
    "bil04/aktif/I.A": 93000, "bil04/pasif/V.F": -7000,
    "bil/aktif/I.A": 97500, "gt/kalemler/E": 2500, "gt/kalemler/G": 0, "gt/kalemler/DNK": -2500,
    "mz/satirlar/770/borc": 7500, "mz/satirlar/770/alacak": 5000,
}}, aciklama="Banka ters kaydı girildiği gün; asıl ve ters madde ikisi de kalır; Düzelt = ters + doğrusu.")

# ------------------------------------------------------------------------------------------------ S36
S("s36-yuvarlama-kg2-ic-yuzde", ["G-1", "KG-2", "§5.2"], [
    o("kasa_acilis", "2026-01-01", tutar=10000),
    o("stok_giris", "2026-01-02", urun="U1", miktar=2, tutar=600, karsi="nakit"),
    o("stok_cikis_satis", "2026-01-03", urun="U1", miktar=1, tutar=1001, karsi="nakit"),
    o("stok_cikis_satis", "2026-01-04", urun="U1", miktar=1, tutar=999, karsi="nakit"),
    o("stok_giris", "2026-01-05", urun="U3", miktar=3, tutar=1000, karsi="nakit"),
    o("stok_cikis_satis", "2026-01-06", urun="U3", miktar=1, tutar=500, karsi="nakit"),
    GT("gt", "2026-01-01", "2026-01-31"), R("deg", "degerleme", tarih="2026-01-31"), MZ("mz", "2026-01-01", "2026-01-31"),
], {"A": {
    # U3: 2 × 1000/3 = 666,67 → 667; SMM = 1600 − 667 = 933
    "deg/toplam": 667, "gt/kalemler/A": 2500, "gt/kalemler/D": 933, "gt/kalemler/DNK": 1567, "mz/satirlar/100/bakiye": 10900,
}, "KG2=B": {
    # 1001 × 20/120 = 166,83 → 167; 999 × 20/120 = 166,5 → 167 (yarım yukarı)
    "mz/satirlar/391/bakiye": -334, "gt/kalemler/A": 2166, "gt/kalemler/DNK": 1233,
}}, dallar=["KG2=B"], aciklama="Yuvarlama kuralı (yarım yukarı, ürün başına) ve iç yüzde KDV.")

# ------------------------------------------------------------------------------------------------ S37
S("s37-kart-borcuna-aktar", ["K-15", "M-05"], [
    o("alis_faturasi", "2026-01-10", id="A1", cari="T1", fatura_turu="gider", M=50000, K=0),
    o("kart_borcuna_aktar", "2026-01-15", cari="T1", kart="KK1", tutar=20000, acilistan_once=True),
    o("kart_acilis", "2026-02-01", kart="KK1", tutar=100000),
    o("kart_borcuna_aktar", "2026-02-10", cari="T1", kart="KK1", tutar=30000),
    BIL("bil", "2026-02-28"), MZ("mz", "2026-01-01", "2026-02-28"),
], {"A": {
    "mz/satirlar/320|T1/bakiye": 0, "mz/satirlar/309.KK1/bakiye": -130000, "mz/satirlar/519/bakiye": 80000,
    "bil/pasif/III.A": 130000, "bil/pasif/V.G": -80000, "bil/pasif/V.F": -50000, "bil/aktif_toplam": 0,
}}, aciklama="Kart Borcuna Aktar: açılıştan önceki hareket G'ye, sonraki 309'a.")

# ------------------------------------------------------------------------------------------------ S38
S("s38-cari-tur-degistir", ["G-2", "KG-25"], [
    o("kasa_acilis", "2026-03-01", tutar=100000),
    o("odeme", "2026-03-01", cari="D1", yol="nakit", tutar=10000),
    o("borc_yaz", "2026-03-02", cari="D1", tutar=30000, aciklama="Bedel"),
    BIL("bil1", "2026-03-31"),
    o("cari_tur_degistir", cari="D1", yeni_tur="musteri"),
    MZ("mz", "2026-03-01", "2026-03-31"), BIL("bil2", "2026-03-31"),
    o("donem_kilitle", tarih="2026-03-31"),
    o("cari_tur_degistir", cari="D1", yeni_tur="tedarikci"),
], {"A": {
    "bil1/aktif/I.D": 40000, "bil1/detay/I.D/336|D1": 40000, "mz/satirlar/120|D1/bakiye": 40000, "bil2/aktif/I.C": 40000,
    "redler": ["KILITLI_DONEM"],
}}, aciklama="Diğer cari 336; açık dönemde tür değişince maddeler yeni hesapla; kilitliyken değişmez.")

# ------------------------------------------------------------------------------------------------ S39
S("s39-mahsup-acik-kalem", ["F-16", "G2", "N-10"], [
    o("satis_faturasi", "2026-03-01", id="F1", cari="C1", M=100000, K=0),
    o("satis_faturasi", "2026-03-10", id="F2", cari="C1", M=50000, K=0),
    o("alis_faturasi", "2026-03-15", id="A1", cari="C1", fatura_turu="gider", M=30000, K=0),
    o("mahsup", "2026-03-20", fatura1="F2", fatura2="A1", tutar=30000),
    R("acik", "acik_faturalar", cari="C1", tarih="2026-03-31"), MZ("mz", "2026-03-01", "2026-03-31"),
    o("devir", K="2026-12-31", ad="devir"),
], {"A": {
    # mahsup madde üretmez (cari içi kapama); açık kalem dağıtımında F2 ↔ A1 önce eşleşir, F1 dokunulmaz (FIFO olsaydı F1 70000 / F2 50000)
    "acik/0/fatura": "F1", "acik/0/kalan": 100000, "acik/1/fatura": "F2", "acik/1/kalan": 20000,
    "mz/satirlar/120|C1/bakiye": 120000, "mz/toplam/borc": 180000,
    "devir/yeni_acilis/120|C1": 120000, "devir/acilis/acik_kalemler/0/kalan": 100000, "devir/acilis/acik_kalemler/1/kalan": 20000,
}}, aciklama="Mahsup Et (aynı cari): madde yok; açık kalemler mahsuba göre.")

# ================================================================================================ EK-1 + kullanıcı kararları S1–S5 (05.11.2026)
# Bu bölümdeki beklenen sayılar model DEĞİŞTİRİLMEDEN ÖNCE elle yazıldı (EK-1 §1 Tek Yükümlülük Kuyruğu, M1–M14, S1–S5 A).
# TYK okuması (README "KARAR GEREKİYOR" 23): olaylar tarih sırasıyla işlenir; bağsız alacak, O ANDA açık borç kalemlerine vadesi ilk
# gelenden (eşitse belge tarihi, sonra giriş sırası) uygulanır; bağ (Kapatılacak Fatura, Mahsup Et, kart tahsilatı, iade) hedefini önce kapatır.

# ------------------------------------------------------------------------------------------------ S40
S("s40-s1-vadesiz-gecikmis", ["S1", "M1b", "M1c", "M1d", "M1f", "B1", "H-07", "Ç-07"], [
    o("cari_acilis", "2026-01-01", id="AC1", cari="C1", yon="borc", tutar=10000),
    o("satis_faturasi", "2026-01-31", id="F1", cari="C1", M=20000, K=0),
    o("borc_yaz", "2026-02-28", id="BY1", cari="C1", tutar=5000, aciklama="Fark"),
    o("satis_faturasi", "2026-03-01", id="F2", cari="C3", M=30000, K=0, vade="2026-06-30"),
    o("tahsilat", "2026-03-02", cari="C3", yol="cek", evrak="CK1", tutar=30000, fatura="F2"),
    o("evrak_karsiliksiz", "2026-03-31", evrak="CK1"),
    o("taksit_karti", "2026-11-01", id="TK1", cari="C2", kaynak="yeni_borc", toplam=60000,
      taksitler=[{"vade": "2026-12-01", "tutar": 30000}, {"vade": "2027-01-01", "tutar": 30000}]),
    o("tahsilat", "2026-12-01", cari="C2", yol="nakit", tutar=30000, taksit_karti="TK1"),
    R("g1", "gecikmis", cari="C1", tarih="2026-01-01"), R("g2", "gecikmis", cari="C1", tarih="2026-01-02"),
    R("g3", "gecikmis", cari="C1", tarih="2026-01-31"), R("g4", "gecikmis", cari="C1", tarih="2026-02-01"),
    R("g5", "gecikmis", cari="C1", tarih="2026-02-28"), R("g6", "gecikmis", cari="C1", tarih="2026-03-01"),
    R("g7", "gecikmis", cari="C3", tarih="2026-03-31"), R("g8", "gecikmis", cari="C3", tarih="2026-04-01"),
    R("g9", "gecikmis", cari="C2", tarih="2026-12-15"),
    o("taksit_kapat", "2026-12-31", kart="TK1"),
    R("g10", "gecikmis", cari="C2", tarih="2026-12-31"), R("g11", "gecikmis", cari="C2", tarih="2027-01-01"),
    R("h", "hatirlatma", tarih="2027-01-01"), R("g8b", "gecikmis", cari="C3", tarih="2026-07-01"),
], {"A": {
    # S1 A: vadesiz kalemin vadesi belge / işlem günü; M1f: vade günü gecikmiş DEĞİL, ertesi gün gecikmiş
    "g1/gecikmis": 0, "g2/gecikmis": 10000,                      # açılış 01-01
    "g3/gecikmis": 10000, "g4/gecikmis": 30000,                  # vadesiz fatura 31 Ocak (ay sonu) → 1 Şubat
    "g5/gecikmis": 30000, "g6/gecikmis": 35000,                  # vadesiz Borç Yaz 28 Şubat → 1 Mart
    # bakım 2 — S8 A (kullanıcı 21:08) + EK-2 K-1: F2'yi (vade 30.06) kapatan BAĞLI çek karşılıksız → F2 kendi vadesiyle yeniden açılır
    # (eski M1c beklentisi g8 30000 idi); 01.07'de gecikmiş
    "g7/gecikmis": 0, "g8/gecikmis": 0, "g8b/gecikmis": 30000,
    "g9/gecikmis": 0,                                            # kart açıkken 2027-01-01 taksiti henüz gelmedi
    # M1d: Kartı Kapat (31.12) → kalan 30000 kapatma tarihli tek kalem → yıl dönümünde (01.01) gecikmiş
    "g10/gecikmis": 0, "g11/gecikmis": 30000,
    "h/otomatik": {"C1": 35000, "C2": 30000, "C3": 30000}, "h/supheli_etiketli": [],
}}, aciklama="S1: vadesiz açılış / fatura / Borç Yaz / karşılıksız çek / kapatılan kart kalanı ertesi gün gecikmiş (ay sonu, yıl dönümü).")

# ------------------------------------------------------------------------------------------------ S41
S("s41-s2-vade-sirasi", ["S2", "M1a", "TBK 102"], [
    o("satis_faturasi", "2026-03-01", id="F1", cari="C1", M=50000, K=0, vade="2026-06-30"),
    o("satis_faturasi", "2026-03-01", id="F6", cari="C2", M=40000, K=0, vade="2026-06-30"),
    o("tahsilat", "2026-04-01", cari="C2", yol="nakit", tutar=40000),
    o("satis_faturasi", "2026-05-10", id="F2", cari="C1", M=30000, K=0),
    o("satis_faturasi", "2026-05-10", id="F7", cari="C2", M=40000, K=0),
    o("tahsilat", "2026-05-20", cari="C1", yol="nakit", tutar=30000),
    R("g1", "gecikmis", cari="C1", tarih="2026-05-21"), R("g2", "gecikmis", cari="C1", tarih="2026-07-01"),
    R("acik1", "acik_faturalar", cari="C1", tarih="2026-05-31"), R("g3", "gecikmis", cari="C2", tarih="2026-05-11"),
    o("satis_faturasi", "2026-08-01", id="F3", cari="C3", M=10000, K=0, vade="2026-09-30"),
    o("satis_faturasi", "2026-08-15", id="F4", cari="C3", M=10000, K=0, vade="2026-09-30"),
    o("borc_yaz", "2026-08-10", id="BY5", cari="C3", tutar=10000, aciklama="Fark", vade="2026-09-30"),
    o("tahsilat", "2026-08-20", cari="C3", yol="nakit", tutar=15000),
    R("ak3", "acik_kalemler", cari="C3", tarih="2026-08-31"),
], {"A": {
    # S2 A: bağsız 30000 vadesi ilk gelene → F2 (vade 05-10) kapanır, belge tarihi eski F1 (vade 06-30) açık kalır
    "g1/gecikmis": 0, "g2/gecikmis": 50000,
    "acik1": [{"fatura": "F1", "kalan": 50000, "vade": "2026-06-30", "tarih": "2026-03-01"}],
    # ödeme günü yalnız F6 vardı → F6 kapandı; sonra gelen vadesiz F7 ertesi gün gecikmiş (KARAR GEREKİYOR 23: "havuz" okumasında 0)
    "g3/gecikmis": 40000,
    # eşit vadede belge tarihi: F3 (08-01) 10000, BY5 (08-10) 5000 → açık BY5 5000, F4 10000 (giriş sırası F4 önce olsa da)
    "ak3/0/k": "borc:BY5", "ak3/0/kalan": 5000, "ak3/1/k": "fatura:F4", "ak3/1/kalan": 10000,
}}, aciklama="S2: bağsız ödeme vadesi en önce gelen borca (belge sırası ile vade sırası ayrışır); eşit vadede belge tarihi.")

# ------------------------------------------------------------------------------------------------ S42
S("s42-s3-supheli-hatirlatma", ["S3", "M13", "J-01", "J-06"], [
    o("satis_faturasi", "2026-01-10", id="F1", cari="C1", M=100000, K=0, vade="2026-02-10"),
    o("satis_faturasi", "2026-01-20", id="F2", cari="C1", M=50000, K=0, vade="2026-03-20"),
    o("satis_faturasi", "2026-01-25", id="F3", cari="C3", M=20000, K=0),
    o("supheliye_al", "2026-04-01", id="S1", cari="C1", tutar=120000),
    R("g1", "gecikmis", cari="C1", tarih="2026-04-02"), R("h1", "hatirlatma", tarih="2026-04-02"),
    o("tahsilat", "2026-04-10", cari="C1", yol="havale", banka="B1", tutar=30000, normal_cari=True),   # K3: 120'de kalır
    R("g2", "gecikmis", cari="C1", tarih="2026-04-11"), R("h2", "hatirlatma", tarih="2026-04-11"),
    o("supheliden_cikar", "2026-05-01", cari="C1", kayit="S1"),
    R("g3", "gecikmis", cari="C1", tarih="2026-05-01"), R("acik", "acik_faturalar", cari="C1", tarih="2026-05-01"),
    R("h3", "hatirlatma", tarih="2026-05-01"),
], {"A": {
    # M13: J-01 120000 vadesi ilk gelenden çıkar → F1 100000 + F2 20000 şüpheli kuyruğuna; CH'de F2 30000
    # bakım 2 — S7 A (kullanıcı 21:08, EK-2 29): şüpheli kaydı AÇIK müşteri otomatik listeye HİÇ girmez (eski: tutar bazında C1 30000);
    # etiketle görünür, elle seçilirse şüphelisiz gecikmiş (30000)
    "g1/gecikmis": 30000, "g1/supheli": 120000,
    "h1/otomatik": {"C3": 20000}, "h1/supheli_etiketli": ["C1"], "h1/elle": {"C1": 30000},
    "g2/gecikmis": 0, "g2/supheli": 120000,
    "h2/otomatik": {"C3": 20000}, "h2/supheli_etiketli": ["C1"],
    # Şüpheliden Çıkar'dan sonra kayıt kapalı → otomatik listeye döner
    "h3/otomatik": {"C1": 120000, "C3": 20000}, "h3/supheli_etiketli": [], "h3/elle": {},
    # J-06: kalemler KENDİ vadeleriyle (02-10, 03-20) CH kuyruğuna döner → 01.05'te gecikmiş
    "g3/gecikmis": 120000, "g3/supheli": 0,
    "acik/0/fatura": "F1", "acik/0/kalan": 100000, "acik/1/fatura": "F2", "acik/1/kalan": 20000,
}}, aciklama="S3 + M13: şüpheliye alınan borç gecikmiş / otomatik hatırlatma dışında; Şüpheliden Çıkar kalemleri kendi vadeleriyle döndürür.")

# ------------------------------------------------------------------------------------------------ S43
S("s43-s4-mahsuptan-sonra-ters", ["S4", "M8-6", "V-01", "R-01", "K-09", "KG-18"], [
    o("banka_acilis", "2026-01-01", banka="B1", tutar=100000),
    o("banka_masraf_faturali", "2026-03-10", id="M1", banka="B1", M=10000, K=2000),
    o("satis_faturasi", "2026-03-15", id="F1", cari="C1", M=50000, K=10000),
    o("kdv_mahsup", ay="2026-03"),
    o("ters", "2026-04-05", hedef="M1"),
    o("satis_faturasi", "2026-04-20", id="F2", cari="C1", M=20000, K=4000),
    o("kdv_mahsup", ay="2026-04"),
    MZ("mz", "2026-01-01", "2026-04-30"), BIL("bil", "2026-04-30"),
    # bakım 3 (ana oturum K6): eski {"K": 12000} 50.000 matraha %24 KDV'ydi (geçerli oranlar %0 / %1 / %10 / %20) → faturanın kendi oranıyla (%20)
    o("duzenle", kaynak="F1", degisiklik={"M": 60000, "K": 12000}),
    BIL("bil2", "2026-04-30"),
], {"A": {
    # Mart: H 10000, İ 2000 → A 360 8000. Ters kayıt (04-05) 191'i 2000 alacaklandırır → KENDİ ayına (Nisan) etiketlenir.
    # Nisan: H 4000, İ = net −2000, D 0 → net −6000 → B 391 4000, B 191 2000, A 360 6000. 191 eksiye düşmez.
    "mz/satirlar/191/bakiye": 0, "mz/satirlar/391/bakiye": 0, "mz/satirlar/190/bakiye": 0, "mz/satirlar/360/bakiye": -14000,
    "mz/satirlar/770/bakiye": 0,
    "bil/aktif/I.A": 100000, "bil/aktif/I.C": 84000, "bil/pasif/III.F": 14000, "bil/pasif/V.F": 70000,
    "bil/kesin_degil": ["TAMAMLANMAMIS_ACILIS"],
    # mahsubu yapılmış ayın kaydı düzenlendi → "KDV Mahsubu Güncel Değil" + Kesin Değil (engel yok)
    "bil2/kesin_degil": ["KDV_MAHSUBU_GUNCEL_DEGIL:2026-03", "TAMAMLANMAMIS_ACILIS"],
}}, aciklama="S4: mahsuptan sonra 191'i azaltan ters kayıt girildiği ayın mahsubunda (net hareket); düzenlenen ay için uyarı.")

# ------------------------------------------------------------------------------------------------ S44
S("s44-s5-iptalde-avans", ["S5", "M10", "F-15", "F-12"], [
    o("satis_faturasi", "2026-07-01", id="F1", cari="C1", M=100000, K=0, vade="2026-07-31"),
    o("tahsilat", "2026-07-01", id="P1", cari="C1", yol="nakit", tutar=30000, fatura="F1", fatura_odemesi=True),
    o("tahsilat", "2026-07-05", id="P2", cari="C1", yol="havale", banka="B1", tutar=20000, fatura="F1"),
    o("iptal", "2026-07-10", kaynak="F1"),
    MZ("mz", "2026-07-01", "2026-07-31"), BIL("bil", "2026-07-31"),
    R("acik1", "acik_faturalar", cari="C1", tarih="2026-07-31"), R("g1", "gecikmis", cari="C1", tarih="2026-08-15"),
    o("satis_faturasi", "2026-08-01", id="F2", cari="C1", M=50000, K=0),
    R("g2", "gecikmis", cari="C1", tarih="2026-08-02"), R("acik2", "acik_faturalar", cari="C1", tarih="2026-08-02"),
], {"A": {
    # S5 A: formdaki peşin (P1) faturayla düşer; ayrıca bağlanan P2 avans kalır (340)
    "mz/satirlar/120|C1/bakiye": -20000, "mz/satirlar/100/bakiye": 0, "mz/satirlar/102.B1/bakiye": 20000,
    "bil/aktif/I.A": 20000, "bil/pasif/III.D": 20000, "acik1": [], "g1/gecikmis": 0,
    # sonraki fatura avansla kendiliğinden kapanır: 50000 − 20000
    "g2/gecikmis": 30000, "acik2/0/fatura": "F2", "acik2/0/kalan": 30000,
}}, aciklama="S5: fatura iptalinde yalnız formdaki peşin ödeme düşer; ayrıca bağlanan tahsilat cariye avans kalır.")

# ------------------------------------------------------------------------------------------------ S45
S("s45-m2-devirde-gecikmis-ayni", ["M2", "M9", "N-10", "N-14", "G7", "S1", "S2"], [
    o("cari_acilis", "2026-01-01", id="AC1", cari="C1", yon="borc", tutar=10000),
    o("borc_yaz", "2026-11-01", id="BY1", cari="C1", tutar=20000, aciklama="Fark", vade="2027-02-15"),
    o("satis_faturasi", "2026-12-10", id="F1", cari="C1", M=30000, K=0, vade="2027-01-20"),
    o("tahsilat", "2026-12-20", cari="C1", yol="nakit", tutar=5000),
    o("satis_faturasi", "2027-01-05", id="F2", cari="C1", M=8000, K=0),
    o("tahsilat", "2027-01-10", cari="C1", yol="nakit", tutar=8000),
    R("gec_once", "gecikmis", cari="C1", tarih="2027-01-21"),
    o("devir", K="2026-12-31", ad="devir"),
    o("tahsilat", "2027-01-25", id="P9", cari="C1", yol="nakit", tutar=25000, fatura="F1"),
    R("gec0111", "gecikmis", cari="C1", tarih="2027-01-11"), R("gec0121", "gecikmis", cari="C1", tarih="2027-01-21"),
    R("gec0216", "gecikmis", cari="C1", tarih="2027-02-16"),
    # bakım 16 — S-YEN-1 = A (KULLANICI; README İ16-11): I9 F1'i 20000'e indirir, bağlı P9 25000 → Yenile DURUR (eski M9 okuması kabul ediyordu)
    o("devri_yenile", ad="yenile0", bugun="2027-02-16", duzeltmeler=[
        o("satis_iade_faturasi", "2026-12-28", id="I9", cari="C1", M=10000, K=0, asil_fatura="F1")]),
    # kısmi düşüş, bağlı ≤ yeni kalan → kabul (M9 A aynen)
    o("devri_yenile", ad="yenile", bugun="2027-02-16", duzeltmeler=[
        o("satis_iade_faturasi", "2026-12-28", id="I8", cari="C1", M=4000, K=0, asil_fatura="F1")]),
    R("gec_sonra", "gecikmis", cari="C1", tarih="2027-02-16"), R("acik", "acik_faturalar", cari="C1", tarih="2027-02-16"),
], {"A": {
    # K'de açık: açılış 5000 (vade 2026-01-01), F1 30000 (vade 2027-01-20), BY1 20000 (vade 2027-02-15) → her biri AYRI devir
    # açık kalemi kendi vadesiyle (M2 A); net kalan 0. Ocak: F2 8000, tahsilat 8000 → açılış 5000 + F2 3000.
    "gec_once/gecikmis": 35000,
    "devir/acilis/acik_kalemler/0/k": "acilis:AC1", "devir/acilis/acik_kalemler/0/kalan": 5000,
    "devir/acilis/acik_kalemler/0/vade": "2026-01-01", "devir/acilis/acik_kalemler/1/k": "fatura:F1",
    "devir/acilis/acik_kalemler/1/kalan": 30000, "devir/acilis/acik_kalemler/2/k": "borc:BY1",
    "devir/acilis/acik_kalemler/2/kalan": 20000, "devir/acilis/acik_kalemler/2/vade": "2027-02-15",
    "devir/acilis/cariler/C1/bakiye": 55000, "devir/acilis/cariler/C1/acilis": 0,
    "gec0111/gecikmis": 5000, "gec0121/gecikmis": 35000,
    # P9 25000 F1'e bağlı → F1 5000: 5000 (F2) + 5000 (F1) + 20000 (BY1)
    "gec0216/gecikmis": 30000,
    # bakım 16 (İ16-11) — ELLE: ilk Yenile (I9 10000) F1'in K kalanını 20000'e indirir; K sonrası bağlı P9 25000 > 20000 → RET DEVIR_YENILE_CAKISMA, çakışma satırı
    # (P9, 25.01, 25000, F1, yeni 20000); bakiye / kalemler değişmez (eski beklenti: P9 25000 → 20000, fazla 5000 F2'ye — M9 A okuması, kararla kalktı)
    "redler": ["DEVIR_YENILE_CAKISMA"],
    "redler/0/cakismalar": [{"tahsilat": "P9", "tarih": "2027-01-25", "tutar": 25000, "kalem": "fatura:F1", "yeni_tutar": 20000}],
    # ikinci Yenile (I8 4000): K'de AC1 5000, F1 26000, BY1 20000; Ocak: 8000 → AC1 5000 + F2 3000 (F2 5000 kalır); P9 25000 → F1 1000; 16.02: F2 5000 + F1 1000 +
    # BY1 20000 = 26000. Ders 59 — hangi yanlış kod geçerdi: B okuması (kalem kapanır, artan avans) ilk Yenile'de RET vermez → kırmızı; eski M9 (kısmi düşüşte kabul)
    # RET vermez → kırmızı; ikinci Yenile'yi de reddeden (her düşüşte duran) kod gec_sonra'da 30000 verir → kırmızı
    "yenile/gecikmis_degisen/C1/once": 30000, "yenile/gecikmis_degisen/C1/sonra": 26000,
    "gec_sonra/gecikmis": 26000,
    "acik": [{"fatura": "F2", "kalan": 5000, "tarih": "2027-01-05", "vade": "2027-01-05"}, {"fatura": "F1", "kalan": 1000, "tarih": "2026-12-10", "vade": "2027-01-20"}],
}}, aciklama="M2: devirde her açık kalem kendi vadesiyle — gecikmiş devirden önce ve sonra aynı; Devri Yenile: bağlı tahsilatın altına düşen kalem RET (S-YEN-1), kısmi düşüş kabul (M9).")

# ------------------------------------------------------------------------------------------------ S46
S("s46-m3-m12-tek-net-satir-ekstre", ["M3", "M12", "KG-17", "G14", "§11.3", "M14"], [
    o("kasa_acilis", "2026-01-01", tutar=100000),
    o("satis_faturasi", "2026-10-01", id="F1", cari="C1", M=40000, K=0, vade="2027-01-31"),
    o("satis_faturasi", "2026-11-01", id="F2", cari="C1", M=60000, K=0, vade="2027-02-28"),
    o("tahsilat", "2026-11-15", cari="C1", yol="nakit", tutar=10000),
    o("alis_faturasi", "2026-12-01", id="A1", cari="T1", fatura_turu="gider", gider_turu="genel", M=25000, K=0, vade="2027-01-15"),
    o("odeme", "2026-12-05", cari="T1", yol="nakit", tutar=5000),
    o("satis_faturasi", "2026-11-20", id="F9", cari="C3", M=10000, K=0),
    o("tahsilat", "2026-11-25", cari="C3", yol="nakit", tutar=10000, fatura="F9"),
    o("devir", K="2026-12-31", ad="devir"),
    R("bd120", "buyuk_defter", hesap="120", bas="2027-01-01", son="2027-01-01"),
    R("bd320", "buyuk_defter", hesap="320", bas="2027-01-01", son="2027-01-01"),
], {"A": {
    # M3: defterde cari başına TEK satır = K bakiyesi (açık kalemler dahil): C1 90000, T1 −20000; C3 (bakiye 0) satırsız
    "bd120/satir_sayisi": 1, "bd120/toplam_borc": 90000, "bd320/satir_sayisi": 1, "bd320/toplam_alacak": 20000,
    "devir/yeni_acilis/120|C1": 90000, "devir/yeni_acilis/320|T1": -20000, "devir/yeni_acilis/100": 115000,
    "devir/yeni_acilis/590": -85000,
    # M12: ekstre satırları K+1; Borç Toplamı = 100000 − (30000 + 60000); Alacak Toplamı = 10000; açık kalemler vade sırasıyla
    "devir/acilis/ekstre_cariler": ["C1", "T1"],
    # EK-2 27: toplam satırı K+1, VADESİZ
    "devir/acilis/ekstre/C1/satirlar/0/tarih": "2027-01-01", "devir/acilis/ekstre/C1/satirlar/0/borc": 10000,
    "devir/acilis/ekstre/C1/satirlar/0/vade": None, "devir/acilis/ekstre/C1/satirlar/1/vade": None,
    "devir/acilis/ekstre/C1/satirlar/1/alacak": 10000, "devir/acilis/ekstre/C1/satirlar/1/bakiye": 0,
    "devir/acilis/ekstre/C1/satirlar/2/aciklama": "Devir: F1 (2026-10-01)", "devir/acilis/ekstre/C1/satirlar/2/vade": "2027-01-31",
    "devir/acilis/ekstre/C1/satirlar/2/borc": 30000, "devir/acilis/ekstre/C1/satirlar/3/borc": 60000,
    "devir/acilis/ekstre/C1/satirlar/3/bakiye": 90000,
    # T1: borç 5000 − 0; alacak 25000 − açık A1 20000 = 5000; A1 kendi vadesiyle
    "devir/acilis/ekstre/T1/satirlar/0/borc": 5000, "devir/acilis/ekstre/T1/satirlar/1/alacak": 5000,
    "devir/acilis/ekstre/T1/satirlar/2/aciklama": "Devir: A1 (2026-12-01)", "devir/acilis/ekstre/T1/satirlar/2/alacak": 20000,
    "devir/acilis/ekstre/T1/satirlar/2/vade": "2027-01-15", "devir/acilis/ekstre/T1/satirlar/2/bakiye": -20000,
}}, aciklama="M3 defterde cari başına tek net satır; M12 ekstre satırları (K+1, Borç / Alacak Toplamı, açık kalemler); bakiyesi 0 cariye satır yok.")

# ------------------------------------------------------------------------------------------------ S47
S("s47-m4-onceki-yil-kilitli", ["M4", "KG-12", "N-08", "N-01", "§5.2", "Ç3"], [
    o("kasa_acilis", "2024-01-01", tutar=100000),
    o("kasa_cikis", "2024-03-01", tutar=3000),
    o("alis_faturasi", "2025-02-01", id="A1", cari="T1", fatura_turu="stok", M=50000, K=0, kalemler=[{"urun": "U1", "miktar": 10}]),
    o("satis_faturasi", "2025-06-01", id="F1", cari="C1", M=40000, K=0, kalemler=[{"urun": "U1", "miktar": 4}]),
    o("alis_faturasi", "2025-07-01", id="G1", cari="T1", fatura_turu="gider", gider_turu="genel", M=10000, K=0),
    o("donem_kilitle", tarih="2025-12-31"),
    o("alis_faturasi", "2026-03-01", id="A2", cari="T1", fatura_turu="stok", M=40000, K=0, kalemler=[{"urun": "U1", "miktar": 10}]),
    o("satis_faturasi", "2026-05-01", id="F2", cari="C1", M=20000, K=0, kalemler=[{"urun": "U1", "miktar": 12}]),
    o("kasa_cikis", "2026-06-01", tutar=5000),
    BIL("bil_once", "2026-12-31"),
    o("devir", K="2026-12-31", ad="devir"),
    MZ("mz_arsiv", "2026-01-01", "2026-12-31", dosya="arsiv"), R("yev25", "yevmiye", dosya="arsiv", bas="2025-12-31", son="2025-12-31"),
    GT("gt25", "2025-01-01", "2025-12-31", dosya="arsiv"), GT("gt26", "2026-01-01", "2026-12-31", dosya="arsiv"),
    BIL("bil_arsiv", "2026-12-31", dosya="arsiv"), R("yevK", "yevmiye", dosya="arsiv", bas="2026-12-31", son="2026-12-31"),
], {"A": {
    # bakım 2 — EK-2 25 / E13: K günü sıra Önceki Yıl Sonucu (2024, 2025; sınıf 4) → N-01 (sınıf 2) → N-02 … (sınıf 3)
    "yevK/0/tur": "onceki_yil_sonucu", "yevK/0/sinif": 4, "yevK/1/tur": "onceki_yil_sonucu", "yevK/1/sinif": 4,
    "yevK/2/tur": "stok_degerleme", "yevK/2/sinif": 2, "yevK/3/tur": "kapanis", "yevK/3/sinif": 3,
    # 2024 fişi (önce sonuç hesaplarının tersi, sonra 570 / 580): A 770.90 3000 / B 580.2024 3000 (SMM 0)
    "yevK/0/satirlar/0/h": "770.90", "yevK/0/satirlar/0/a": 3000, "yevK/0/satirlar/1/h": "580.2024", "yevK/0/satirlar/1/b": 3000,
    # 2024: R −3000 (zarar). 2025: SMM = 0 + 50000 − 6 × 5000 = 20000; R = 40000 − 10000 − 20000 = 10000 (kâr).
    # 2026: birim (30000 + 40000) / 16 = 4375; DSS 4 × 4375 = 17500; SMM 52500; R = 20000 − 5000 − 52500 = −37500.
    "bil_once/donem_net_kari": -37500, "bil_once/gecmis_yillar_kapanmamis": 7000, "bil_once/pasif/V.K": 7000,
    "bil_once/gecmis_yillar_kar": 10000, "bil_once/gecmis_yillar_zarar": 3000,
    # M4: önceki yıllar için K tarihli, kapanış sınıflı "Önceki Yıl Sonucu Fişi" (yıl yıl, 570 / 580 brüt); 2025 kilitli → o tarihe fiş YOK
    "devir/kapanis/onceki_yil/2024/R": -3000, "devir/kapanis/onceki_yil/2024/SMM": 0,
    "devir/kapanis/onceki_yil/2025/R": 10000, "devir/kapanis/onceki_yil/2025/SMM": 20000,
    "devir/kapanis/N01/2026": 52500, "devir/kapanis/sonuc": -37500,
    # EK-2 26: yıl alt hesapları; ana hesap tutarı aynı
    "mz_arsiv/satirlar/570.2025/bakiye": -10000, "mz_arsiv/satirlar/580.2024/bakiye": 3000, "mz_arsiv/ana/570/bakiye": -10000,
    "mz_arsiv/ana/580/bakiye": 3000, "mz_arsiv/satirlar/591/bakiye": 37500,
    "mz_arsiv/satirlar/153/bakiye": 17500, "mz_arsiv/satirlar/600/bakiye": 0, "mz_arsiv/satirlar/770/bakiye": 0,
    "yev25": [],
    "gt25/kalemler/D": 20000, "gt25/kalemler/DNK": 10000, "gt25/tahmini": True,
    "gt26/kalemler/A": 20000, "gt26/kalemler/D": 52500, "gt26/kalemler/E": 5000, "gt26/kalemler/DNK": -37500, "gt26/tahmini": False,
    "devir/yeni_acilis/570.2025": -10000, "devir/yeni_acilis/580.2024": 3000, "devir/yeni_acilis/591": 37500,
    "bil_arsiv/pasif/V.D": 10000, "bil_arsiv/pasif/V.E": -3000, "bil_arsiv/pasif/V.F": -37500,
}}, aciklama="M4: kapanmamış önceki yıllar (biri kilitli) K tarihli Önceki Yıl Sonucu Fişi ile; 570 / 580 yıl yıl brüt; N-01 = K yılının SMM'si.")

# ------------------------------------------------------------------------------------------------ S48
S("s48-m5-eksi-stok-devri", ["M5", "KG-9", "G3", "§6.4"], [
    o("alis_faturasi", "2026-03-01", id="A1", cari="T1", fatura_turu="stok", M=50000, K=0, kalemler=[{"urun": "U1", "miktar": 5}]),
    o("satis_faturasi", "2026-11-01", id="F1", cari="C1", M=100000, K=0, kalemler=[{"urun": "U1", "miktar": 8}]),
    o("devir", K="2026-12-31", ad="devir"),
    BIL("bil0101", "2027-01-01"),
    o("alis_faturasi", "2027-01-10", id="A2", cari="T1", fatura_turu="stok", M=36000, K=0, kalemler=[{"urun": "U1", "miktar": 3}]),
    R("deg", "degerleme", tarih="2027-01-31"), GT("gt", "2027-01-01", "2027-01-31"), BIL("bil", "2027-01-31"),
], {"A": {
    # K'de U1 −3 Adet: açılış miktarı −3 (eksi dahil), değeri 0 (KG-9 A); DSS 0 → N-01 = 50000, kâr 50000
    "devir/kapanis/DSS": 0, "devir/kapanis/N01/2026": 50000, "devir/kapanis/sonuc": 50000,
    "devir/acilis/eksi_stok": ["U1"], "devir/acilis/stok/U1/miktar": "-3", "devir/acilis/stok/U1/deger": 0,
    "bil0101/kesin_degil": ["EKSI_STOK"],
    # Ocak'ta gelen Aralık malı: −3 + 3 = 0 (hayalî stok yok); ortalamada eksi dönem başı 0 → birim 12000; SMM 36000
    "deg/urunler/U1/miktar": "0", "deg/urunler/U1/deger": 0, "deg/toplam": 0, "deg/eksi": [],
    "gt/kalemler/D": 36000, "gt/kalemler/DNK": -36000, "bil/kesin_degil": ["SATISLARIN_MALIYETI_TAHMINI"],
}}, aciklama="M5: eksi miktarlı ürün miktarıyla (eksi dahil), 0 değerle devreder; Ocak alışıyla sıfırlanır.")

# ------------------------------------------------------------------------------------------------ S49
S("s49-m7-kural-farki-671-681", ["M7", "KG-15", "N-16", "Ç3"], [
    o("kasa_acilis", "2026-01-01", tutar=100000),
    o("evrak_acilis", "2026-01-01", evrak="CK1", evrak_turu="cek", yon="alinan", durum="portfoy", tutar=30000, cari="C1"),
    o("evrak_acilis", "2026-01-01", evrak="VC1", evrak_turu="cek", yon="verilen", tutar=20000, cari="T1", banka="B1"),
    o("donem_kilitle", tarih="2026-12-31", kural="2.4.9"),
    o("kural_farki_duzelt"),
    GT("gt", "2027-01-01", "2027-12-31"), BIL("bil", "2027-01-01"), MZ("mz", "2026-01-01", "2027-01-01"),
], {"A": {
    # donmuş (2.4.9) 2026: 100 / 500 100000, 101.01 / 602 30000, 770 / 103 20000; güncel kural: hepsi 519.
    # Fiş 01.01.2027 (ilk açık gün, ÖNCEKİ mali yılın farkı): B 500 100000, B 681 30000 / A 519 110000, A 671 20000
    "mz/satirlar/500/bakiye": 0, "mz/satirlar/519/bakiye": -110000, "mz/satirlar/681/bakiye": 30000,
    "mz/satirlar/671/bakiye": -20000, "mz/satirlar/602/bakiye": -30000, "mz/satirlar/770/bakiye": 20000,
    "gt/kalemler/I": 20000, "gt/kalemler/J": 30000, "gt/kalemler/DNK": -10000, "gt/hesaplar/671": 20000, "gt/hesaplar/681": 30000,
    "gt/kalemler/A": 0, "gt/kalemler/E": 0,
    "bil/aktif/I.A": 110000, "bil/pasif/V.G": 110000, "bil/pasif/V.K": 10000, "bil/pasif/V.F": -10000,
    "bil/kesin_degil": ["KAPANMAMIS_ONCEKI_YIL", "TAMAMLANMAMIS_ACILIS"], "redler": [],
    # bakım 25 İ25-3: fiş 01.01.2027, tablo aynı gün (t ≥ fiş tarihi)
    "bil/bilgi": ["KURAL_FARKI_DUZELTILDI"],
}}, aciklama="M7: önceki mali yılın donmuş kural farkı 671 / 681 ile (aynı yılda eski hesabın tersi — s30).")

# ------------------------------------------------------------------------------------------------ S50
S("s50-m13-supheli-devir", ["M13", "J-01", "J-03", "J-06", "N-12", "§6.4"], [
    o("satis_faturasi", "2026-09-01", id="F1", cari="C1", M=60000, K=0, vade="2026-10-01"),
    o("satis_faturasi", "2026-10-01", id="F2", cari="C1", M=40000, K=0, vade="2026-11-01"),
    o("supheliye_al", "2026-12-01", id="S1", cari="C1", tutar=70000),
    o("devir", K="2026-12-31", ad="devir"),
    R("g1", "gecikmis", cari="C1", tarih="2027-01-02"),
    o("tahsilat", "2027-01-05", cari="C1", yol="nakit", tutar=20000, supheliden=True),
    o("supheliden_cikar", "2027-02-01", cari="C1", kayit="S1"),
    R("g2", "gecikmis", cari="C1", tarih="2027-02-01"), R("acik", "acik_faturalar", cari="C1", tarih="2027-02-01"),
    BIL("bil", "2027-02-28"),
], {"A": {
    # J-01 70000: F1 60000 + F2 10000 şüpheli kuyruğuna; CH'de F2 30000. Devirde CH açık kalemi F2 30000, 128 ayrı 70000
    "devir/yeni_acilis/120|C1": 30000, "devir/yeni_acilis/128|C1": 70000,
    "devir/acilis/acik_kalemler/0/k": "fatura:F2", "devir/acilis/acik_kalemler/0/kalan": 30000,
    "devir/acilis/supheli/C1/tutar": 70000, "devir/acilis/supheli/C1/kalemler/0/k": "fatura:F1",
    "devir/acilis/supheli/C1/kalemler/0/kalan": 60000, "devir/acilis/supheli/C1/kalemler/1/k": "fatura:F2",
    "devir/acilis/supheli/C1/kalemler/1/kalan": 10000,
    "g1/gecikmis": 30000, "g1/supheli": 70000,
    # J-03 20000 şüpheli kuyruğunda vadesi ilk gelen F1'den; J-06 F1 40000 + F2 10000'i kendi vadeleriyle döndürür
    "g2/gecikmis": 80000, "g2/supheli": 0,
    "acik/0/fatura": "F1", "acik/0/kalan": 40000, "acik/1/fatura": "F2", "acik/1/kalan": 40000,
    "bil/aktif/I.C": 80000, "bil/aktif/I.A": 20000,
}}, aciklama="M13: şüpheli kuyruğu devirde 128 olarak ayrı taşınır (CH açık kalemiyle çift sayılmaz); J-06 sonrası kendi vadeleri.")

# ------------------------------------------------------------------------------------------------ S51
S("s51-m1e-mevcut-borc-karti", ["M1e", "H-02", "H-04", "S2", "S110", "S120"], [
    o("satis_faturasi", "2026-01-10", id="F1", cari="C1", M=50000, K=0, vade="2026-02-10"),
    # bakım 13 (A7 s51, S120 = A; README Ü21): BY1 30000 → 70000 — eski hâl (elle borçlar kart tutarından az) S120'nin söylemediği alt durum (KULLANICIYA SORULMALI 1)
    o("borc_yaz", "2026-01-15", id="BY1", cari="C1", tutar=70000, aciklama="Fark", vade="2026-03-15"),
    o("taksit_karti", "2026-02-01", id="TK1", cari="C1", kaynak="mevcut_borc", toplam=60000,
      taksitler=[{"vade": "2026-03-01", "tutar": 30000}, {"vade": "2026-04-01", "tutar": 30000}]),
    R("g1", "gecikmis", cari="C1", tarih="2026-03-02"), R("g2", "gecikmis", cari="C1", tarih="2026-03-16"),
    R("acik", "acik_faturalar", cari="C1", tarih="2026-03-02"),
    o("tahsilat", "2026-03-20", cari="C1", yol="nakit", tutar=30000, taksit_karti="TK1"),
    R("g3", "gecikmis", cari="C1", tarih="2026-04-02"),
], {"A": {
    # bakım 13 — S120 = A (README Ü21): açık borç 120000 > kart 60000, karta eşit tek elle borç yok → kart yalnız ELLE borçları (BY1) eskiden yeniye tüketir:
    # BY1 70000 → 10000 (vade 15.03); F1 50000 kendi vadesiyle (10.02) ayrı. Eski (bakım 1–12, S2 sırası: F1 50000 + BY1 10000): g1 30000, g2 50000 (BY1 30000 iken), acik []
    # 02.03: F1 50000 + ilk taksit 30000 (01.03) = 80000; 16.03: + BY1 10000 = 90000; açık fatura F1 50000
    "g1/gecikmis": 80000, "g2/gecikmis": 90000,
    "acik": [{"fatura": "F1", "kalan": 50000, "vade": "2026-02-10", "tarih": "2026-01-10"}],
    # kart tahsilatı kartın ilk taksitini kapatır: 02.04'te F1 50000 + BY1 10000 + 04-01 taksiti 30000
    "g3/gecikmis": 90000,
}}, aciklama="M1e + S120 A: Carinin Mevcut Borcu kartı alttaki borcu tüketir (açık borç kart tutarından fazlaysa yalnız elle borçları, faturalar kendi vadesiyle); "
             "kart ile alttaki borç birlikte sayılmaz.")

# ================================================================================================ ana oturum ek maddeleri (05.11.2026 ~19:50)
# Kaynak: docs/2.3.0-SUPHELI-KABUL.md §1 K3 + §2 (kaynağı docs/BANKA-MODULU-PLAN.md §3.11b/2), kitap M-01 + G-7, docs/GECMIS-KARARLAR.md
# "Fatura listesinde SİLME" kararı. Beklenenler model bu kurallarla değiştirilmeden ÖNCE elle yazıldı.

# ------------------------------------------------------------------------------------------------ S52
S("s52-k3-supheli-caride-alacak-satirlari", ["K3 (2.3.0 şüpheli kabul)", "§3.11b/2", "T-13", "J-03", "J-04", "J-05", "K6"], [
    # Ana senaryo (kabul §2 adım 0–4)
    o("borc_yaz", "2026-10-01", cari="C1", tutar=10000, aciklama="Bedel"),
    o("supheliye_al", "2026-10-05", id="SA", cari="C1", tutar=4000),
    o("karsilik_ayir", "2026-10-06", cari="C1", tutar=2500, kayit="SA"),
    o("tahsilat", "2026-10-07", cari="C1", yol="nakit", tutar=3000),
    o("degersiz_yaz", "2026-10-08", cari="C1", kayit="SA"),
    # D: tahsilat şüpheliyi aşınca
    o("borc_yaz", "2026-10-01", cari="C3", tutar=10000, aciklama="Bedel"),
    o("supheliye_al", "2026-10-05", cari="C3", tutar=4000),
    o("tahsilat", "2026-10-07", cari="C3", yol="nakit", tutar=5000),
    # aynı gün: önce girilen tahsilat, sonra girilen şüpheli kaydı → bakım 27 (S-258-11 = A; README İ27-1): yazım sırası — tahsilat şüpheliden DÜŞMEZ
    # (eski: gün sırası al → alacak satırı; kart 3000'di = o günkü normal borcun tamamı, şimdi normal borç 2500 → kart 2500)
    o("tahsilat", "2026-10-10", cari="C3", yol="nakit", tutar=500),
    o("supheliye_al", "2026-10-10", cari="C3", tutar=2000),
    o("taksit_karti", "2026-10-15", id="TK3", cari="C3", kaynak="mevcut_borc", toplam=2500, taksitler=[{"vade": "2026-11-15", "tutar": 2500}]),
    o("tahsilat", "2026-11-15", cari="C3", yol="nakit", tutar=1000, taksit_karti="TK3"),
    # E: iki kayıt, en eskisi önce; Normal Cari Hesaba İşle + sınır; bağlı tahsilat; Alacak Yaz; iade; kayıttan sonra açılan kart
    o("borc_yaz", "2026-10-01", cari="C2", tutar=10000, aciklama="Bedel"),
    o("supheliye_al", "2026-10-03", cari="C2", tutar=2000),
    o("supheliye_al", "2026-10-04", cari="C2", tutar=3000),
    o("tahsilat", "2026-10-05", cari="C2", yol="nakit", tutar=2500),
    o("tahsilat", "2026-10-06", cari="C2", yol="nakit", tutar=1000, normal_cari=True),
    o("tahsilat", "2026-10-07", cari="C2", yol="nakit", tutar=4500, normal_cari=True),
    o("satis_faturasi", "2026-10-08", id="F7", cari="C2", M=3000, K=0),
    o("tahsilat", "2026-10-09", cari="C2", yol="nakit", tutar=3000, fatura="F7"),
    o("alacak_yaz", "2026-10-10", cari="C2", tutar=500, aciklama="İndirim"),
    o("satis_iade_faturasi", "2026-10-11", id="I7", cari="C2", M=400, K=0, asil_fatura="F7"),
    o("taksit_karti", "2026-10-12", id="TK7", cari="C2", kaynak="yeni_borc", toplam=1200, taksitler=[{"vade": "2026-11-01", "tutar": 1200}]),
    o("tahsilat", "2026-11-01", cari="C2", yol="nakit", tutar=1200, taksit_karti="TK7"),
    MZ("mz", "2026-10-01", "2026-11-30"), R("g3", "gecikmis", cari="C3", tarih="2026-11-16"),
], {"A": {
    # Ana (kabul §2 adım 4): 120 6000, 128 0, 129 0, 644 −1500, 654 2500, 659 0; tahsilat B 100 / A 128 3000, 644 = 2500 − 1000
    "mz/satirlar/120|C1/bakiye": 6000, "mz/satirlar/128|C1/bakiye": 0, "mz/satirlar/129|C1/bakiye": 0,
    "mz/satirlar/644/bakiye": -1500, "mz/satirlar/654/bakiye": 2500, "mz/satirlar/659/bakiye": 0,
    # C3: D → A 128 4000 + A 120 1000; 10.10 kayıt 2000, aynı günkü tahsilat 500 şüpheliden; Mevcut Borcu Taksitlendir kartının
    # taksiti her zaman şüpheliden (A 128 1000) → 120 3000, 128 500; taksit (11-15) CH'de ödenmedi → gecikmiş 3000
    # ESKİ (bakım 26'ya kadar): "120|C3" 3000, "128|C3" 500, g3 gecikmiş 3000, şüpheli 500.
    # YENİ — S-258-11 = A (bakım 27, İ27-1): 10.10 tahsilat 500 → 120 5000 − 500 = 4500; Al 2000 → 120 2500, 128 2000; kart 2500; taksit tahsilatı 1000 şüpheliden → 128 1000
    "mz/satirlar/120|C3/bakiye": 2500, "mz/satirlar/128|C3/bakiye": 1000, "g3/gecikmis": 2500, "g3/supheli": 1000,
    # C2: 2500 → kayıt1 2000 + kayıt2 500; normal 1000 (120); normal 4500 > 120 4000 → red; F7 bağlı 3000 normal; Alacak Yaz 500 ve
    # iade 400 şüpheliden; kayıttan SONRA açılan kartın taksiti normal → 120 4000, 128 1600
    "mz/satirlar/120|C2/bakiye": 4000, "mz/satirlar/128|C2/bakiye": 1600,
    "mz/satirlar/100/bakiye": 17200, "redler": ["SUPHELI_NORMAL_ASIM"],
}}, aciklama="K3: şüpheli kaydı açık müşteride alacak satırları önce şüpheliden (en eski kayıt önce); istisnalar ve sınır.")

# ------------------------------------------------------------------------------------------------ S53
S("s53-kasa-acilis-duzelt-fatura-sil-geri-yukle", ["M-01", "G-7", "R-04", "Fatura SİLME kararı"], [
    o("kasa_acilis", "2026-01-01", id="KA", tutar=10000),
    o("kasa_giris", "2026-01-05", tutar=5000),
    o("duzenle", kaynak="KA", degisiklik={"tutar": 12000}),
    o("kasa_acilis", "2026-01-02", tutar=3000),
    o("duzenle", kaynak="KA", degisiklik={"tarih": "2026-01-03"}),
    o("alis_faturasi", "2026-01-20", id="A1", cari="T1", fatura_turu="stok", M=5000, K=0, kalemler=[{"urun": "U1", "miktar": 5}]),
    o("satis_faturasi", "2026-02-01", id="F1", cari="C1", M=10000, K=2000, kalemler=[{"urun": "U1", "miktar": 1}]),
    o("tahsilat", "2026-02-01", id="P1", cari="C1", yol="nakit", tutar=12000, fatura="F1", fatura_odemesi=True),
    o("sil", kaynak="F1"), o("geri_yukle", kaynak="F1"),
    o("tahsilat", "2026-02-05", id="P2", cari="C3", yol="nakit", tutar=1000),
    o("sil", kaynak="P2"), o("geri_yukle", kaynak="P2"),
    o("taslak", "2026-02-10", id="TS1"), o("sil", kaynak="TS1"), o("geri_yukle", kaynak="TS1"),
    MZ("mz", "2026-01-01", "2026-02-28"), R("deg", "degerleme", tarih="2026-02-28"),
    R("yevA", "yevmiye", bas="2026-01-03", son="2026-01-03"),
    R("durum_F1", "kaynak_durumu", kaynak="F1"), R("durum_P2", "kaynak_durumu", kaynak="P2"), R("durum_TS1", "kaynak_durumu", kaynak="TS1"),
    # bakım 2 — EK-2B 33: açılış tarihi ilk Kasa hareketinden (kasa_giris 05.01) SONRAYA düzeltilemez; aynı gün olur
    o("duzenle", kaynak="KA", degisiklik={"tarih": "2026-01-06"}),
    R("yevB", "yevmiye", bas="2026-01-03", son="2026-01-03"),
    o("duzenle", kaynak="KA", degisiklik={"tarih": "2026-01-05"}),
    R("yevC", "yevmiye", bas="2026-01-05", son="2026-01-05"),
], {"A": {
    # M-01: ikinci açılış red; açılışın düzeltilmesi G-7 (tutar ve tarih yeniden türetilir); 06.01'e alma red (hiçbir şey değişmez), 05.01 kabul
    "redler": ["KASA_ACILIS_TEKRAR", "KASA_ACILIS_SONRA"], "yevA/0/kaynak": "KA", "yevA/0/satirlar/0/b": 12000,
    "yevB/0/kaynak": "KA", "yevB/0/satirlar/0/b": 12000,
    "yevC/0/kaynak": "KA", "yevC/0/sinif": 0, "yevC/1/tur": "kasa_giris",
    "mz/satirlar/519/bakiye": -12000, "mz/satirlar/649.90/bakiye": -5000,
    # silinen kaydedilmiş fatura geri yüklenince ETKİSİZ ("İptal Edildi"): cari, gelir, KDV, stok ve formdaki peşin yok
    "durum_F1": "iptal", "mz/satirlar/120|C1/bakiye": 0, "mz/satirlar/600/bakiye": 0, "mz/satirlar/391/bakiye": 0,
    "deg/urunler/U1/miktar": "5",
    # fatura dışı kayıt (R-04) geri yüklenince etkin; taslak taslak olarak döner
    "durum_P2": "aktif", "mz/satirlar/120|C3/bakiye": -1000, "durum_TS1": "aktif",
    "mz/satirlar/100/bakiye": 18000,
}}, aciklama="Kasa açılışı bir kez; düzeltmesi G-7. Silinen kaydedilmiş fatura geri yüklenince etkisiz (İptal Edildi).")

# ================================================================================================ KÂHİN BAKIMI 2 (05.11.2026)
# Kaynak: kullanıcı kararları 05.11 21:08 (S7, S8) ve 21:30 (1)–(7) (iş listesi D, AYNEN), EK-2B (23, 24, 28, 32, 33, 35, K-2, K-3), EK-2 (geçerli
# maddeler). Beklenenler model bu kurallarla değiştirilmeden ÖNCE elle yazıldı (README "Kâhin bakımı 2", R1…R21).

# ------------------------------------------------------------------------------------------------ S54
S("s54-r1-ayni-gun-borc-once", ["karar (1)", "EK-2B 23", "S2"], [
    o("satis_faturasi", "2026-03-01", id="F1", cari="C1", M=10000, K=0, vade="2026-06-30"),
    o("tahsilat", "2026-04-01", id="P1", cari="C1", yol="nakit", tutar=10000),      # aynı gün, faturadan ÖNCE girildi
    o("satis_faturasi", "2026-04-01", id="F2", cari="C1", M=10000, K=0),             # vadesiz → vade 04-01
    R("g1", "gecikmis", cari="C1", tarih="2026-04-02"), R("ak", "acik_kalemler", cari="C1", tarih="2026-04-02"),
    R("g2", "gecikmis", cari="C1", tarih="2026-07-01"),
], {"A": {
    # aynı gün önce borç kalemleri: P1'in günü (04-01) açık borçlar F1 (vade 06-30) ve F2 (vade 04-01) → vadesi önce gelen F2 kapanır
    # (giriş sırasıyla işlenseydi P1 F1'i kapatır, F2 02.04'te 10000 gecikmiş olurdu)
    "g1/gecikmis": 0, "ak": [{"k": "fatura:F1", "tur": "fatura", "kalan": 10000, "vade": "2026-06-30", "tarih": "2026-03-01"}],
    "g2/gecikmis": 10000,
}}, aciklama="Karar (1): bağsız ödeme kendi gününde açık borçlara; aynı gün önce borç kalemleri sayılır (giriş saatine bağlı değil).")

# ------------------------------------------------------------------------------------------------ S55
S("s55-r2-bag-kendi-tarihinde", ["karar (2)", "EK-2B 24"], [
    o("satis_faturasi", "2026-03-01", id="F1", cari="C1", M=10000, K=0, vade="2026-03-31"),
    o("satis_faturasi", "2026-03-05", id="F2", cari="C1", M=10000, K=0, vade="2026-12-31"),
    o("tahsilat", "2026-03-10", id="P1", cari="C1", yol="nakit", tutar=10000),
    o("satis_faturasi", "2026-04-01", id="F3", cari="C1", M=10000, K=0),
    R("g0", "gecikmis", cari="C1", tarih="2026-04-02"),
    o("tahsilat", "2026-05-01", id="L1", cari="C1", yol="nakit", tutar=10000, fatura="F1"),
    R("g1", "gecikmis", cari="C1", tarih="2026-05-02"), R("ak", "acik_kalemler", cari="C1", tarih="2026-05-02"),
    R("af", "acik_faturalar", cari="C1", tarih="2026-05-02"),
], {"A": {
    # bağdan önce (02.04): P1 vadesi önce gelen F1'i kapatmış; açık F2 (12-31) + F3 (04-01) → gecikmiş F3 10000
    "g0/gecikmis": 10000,
    # L1 "Kapatılacak Fatura: F1" F1'i kapatır; P1 serbest kalır ve KENDİ GÜNÜNDE (10.03) dağılır: o gün açık olan (ayrılmamış) tek borç F2
    # → F2 kapanır; F3 açık kalır → 02.05'te gecikmiş 10000. (Serbest kalanı bağ gününe dağıtan okuma F3'ü kapatır, gecikmiş 0 verirdi.)
    "g1/gecikmis": 10000,
    "ak": [{"k": "fatura:F3", "tur": "fatura", "kalan": 10000, "vade": "2026-04-01", "tarih": "2026-04-01"}],
    "af": [{"fatura": "F3", "kalan": 10000, "vade": "2026-04-01", "tarih": "2026-04-01"}],
}}, aciklama="Karar (2): bağ hedefini her durumda kapatır; hedefi kapatmış bağsız ödeme serbest kalır ve kendi tarihinde yeniden dağılır.")

# ------------------------------------------------------------------------------------------------ S56
S("s56-r3-kilitli-bag", ["karar (3)", "EK-2B 28", "G2", "M2"], [
    o("satis_faturasi", "2026-11-01", id="F1", cari="C1", M=10000, K=0, vade="2026-11-30"),
    o("tahsilat", "2026-11-20", id="P1", cari="C1", yol="nakit", tutar=10000),
    o("satis_faturasi", "2026-12-05", id="F2", cari="C1", M=10000, K=0, vade="2027-03-31"),
    o("donem_kilitle", tarih="2026-12-31"),
    # açık dönemde aynı desen (C3, kilitten sonra) → karar (2) geçerli
    o("satis_faturasi", "2027-01-02", id="F4", cari="C3", M=10000, K=0, vade="2027-01-20"),
    o("tahsilat", "2027-01-03", id="P2", cari="C3", yol="nakit", tutar=10000),
    o("satis_faturasi", "2027-01-04", id="F5", cari="C3", M=10000, K=0, vade="2027-03-31"),
    o("satis_faturasi", "2027-01-05", id="F3", cari="C1", M=10000, K=0),
    o("satis_faturasi", "2027-01-08", id="F6", cari="C3", M=10000, K=0),
    o("tahsilat", "2027-01-10", id="T1", cari="C1", yol="nakit", tutar=10000, fatura="F1"),
    o("tahsilat", "2027-01-10", id="T2", cari="C3", yol="nakit", tutar=10000, fatura="F4"),
    R("g1", "gecikmis", cari="C1", tarih="2027-01-11"), R("ak1", "acik_kalemler", cari="C1", tarih="2027-01-11"),
    R("not1", "kilit_bag_notu", cari="C1", tarih="2027-01-11"),
    R("g3", "gecikmis", cari="C3", tarih="2027-01-11"), R("ak3", "acik_kalemler", cari="C3", tarih="2027-01-11"),
    R("not3", "kilit_bag_notu", cari="C3", tarih="2027-01-11"),
    o("devir", K="2026-12-31", ad="devir"),
    R("g1d", "gecikmis", cari="C1", tarih="2027-01-11"), R("ak1d", "acik_kalemler", cari="C1", tarih="2027-01-11"),
    R("g3d", "gecikmis", cari="C3", tarih="2027-01-11"),
], {"A": {
    # C1 (EK-2B 2B-S2 örneği): F1 kilitli dönemde (20.11) bağsız P1 ile kapandı → T1'in bağı onu geri ALMAZ; T1 bağsız gibi 10.01'de açık
    # borçlara: F2 (vade 31.03), F3 (vadesiz 05.01) → F3 kapanır; F2 açık → 11.01'de gecikmiş 0; program kayıtta söyler
    "g1/gecikmis": 0,
    "ak1": [{"k": "fatura:F2", "tur": "fatura", "kalan": 10000, "vade": "2027-03-31", "tarih": "2026-12-05"}],
    "not1": [{"kaynak": "T1", "hedef": "fatura:F1", "tutar": 10000, "tarih": "2027-01-10"}],
    # C3 (açık dönem, karar (2)): T2 F4'ü kapatır; P2 kendi gününde (03.01) ayrılmamış açık borç bulamaz → avans → 04.01'de F5'i kapatır;
    # F6 (vadesiz 08.01) açık → 11.01'de gecikmiş 10000
    "g3/gecikmis": 10000,
    "ak3": [{"k": "fatura:F6", "tur": "fatura", "kalan": 10000, "vade": "2027-01-08", "tarih": "2027-01-08"}],
    "not3": [],
    # devirden sonra aynı (G2: kapanmış ≤K faturaya bağ arşiv başvurusu → bağsız; M2 devirli = aynı kilitli devirsiz)
    "g1d/gecikmis": 0,
    "ak1d": [{"k": "fatura:F2", "tur": "fatura", "kalan": 10000, "vade": "2027-03-31", "tarih": "2026-12-05"}],
    "g3d/gecikmis": 10000,
}}, aciklama="Karar (3): kilitli / devredilmiş dönemde bağsız kapanmış kalem kilitten sonraki bağla yeniden açılmaz; açık dönemde karar (2).")

# ------------------------------------------------------------------------------------------------ S57
_TK3x3000 = [{"vade": "2026-02-01", "tutar": 3000}, {"vade": "2026-03-01", "tutar": 3000}, {"vade": "2026-04-01", "tutar": 3000}]
S("s57-r4-kart-kucultme", ["karar (4)", "2B-S3", "EK-2B 32", "F-07", "T-09", "H-01"], [
    o("kasa_acilis", "2026-01-01", tutar=10000),
    o("satis_faturasi", "2026-01-01", id="F1", cari="C1", M=9000, K=0),
    o("taksit_karti", "2026-01-01", id="TK1", cari="C1", kaynak="fatura", fatura="F1", toplam=9000, taksitler=_TK3x3000),
    o("satis_faturasi", "2026-01-05", id="F2", cari="C3", M=5000, K=0),
    o("satis_faturasi", "2026-01-10", id="F3", cari="C3", M=6000, K=0),
    o("taksit_karti", "2026-01-10", id="TK3", cari="C3", kaynak="fatura", fatura="F3", toplam=6000,
      taksitler=[{"vade": "2026-05-01", "tutar": 3000}, {"vade": "2026-06-01", "tutar": 3000}]),
    o("satis_faturasi", "2026-02-01", id="F4", cari="C2", M=4000, K=0),
    o("taksit_karti", "2026-02-01", id="TK4", cari="C2", kaynak="fatura", fatura="F4", toplam=4000,
      taksitler=[{"vade": "2026-03-01", "tutar": 2000}, {"vade": "2026-04-01", "tutar": 2000}]),
    o("tahsilat", "2026-03-01", cari="C2", yol="nakit", tutar=2000, taksit_karti="TK4"),
    o("satis_iade_faturasi", "2026-03-15", id="I1", cari="C1", M=3000, K=0, asil_fatura="F1"),
    R("g1", "gecikmis", cari="C1", tarih="2026-03-15"),
    o("satis_iade_faturasi", "2026-03-16", id="I1P", cari="C1", M=1000, K=0, asil_fatura="F1", para_iadesi="nakit"),
    o("satis_iade_faturasi", "2026-03-20", id="I3", cari="C3", M=3000, K=0, asil_fatura="F3"),
    R("g3", "gecikmis", cari="C3", tarih="2026-03-21"),
    o("satis_iade_faturasi", "2026-03-25", id="I4", cari="C2", M=3000, K=0, asil_fatura="F4"),
    R("ak2", "acik_kalemler", cari="C2", tarih="2026-03-26"),
    o("satis_faturasi", "2026-04-10", id="F5", cari="C2", M=1000, K=0),
    R("g1b", "gecikmis", cari="C1", tarih="2026-04-02"), R("g2", "gecikmis", cari="C2", tarih="2026-04-11"),
    R("g3b", "gecikmis", cari="C3", tarih="2026-06-02"), R("kt1", "kartlar", cari="C1", tarih="2026-04-02"),
    MZ("mz", "2026-01-01", "2026-04-30"),
], {"A": {
    # C1 (2B-S3 örneği): borçtan düşülen 3000 iade kartı vadesi en önce gelen açık taksitten (01.02) küçültür → 15.03'te gecikmiş 01.03 taksiti 3000
    "g1/gecikmis": 3000,
    # paralı iade (iade + müşteriye nakit 1000) kartı DEĞİŞTİRMEZ → 02.04'te 01.03 + 01.04 = 6000
    "g1b/gecikmis": 6000,
    "kt1": {"TK1": {"kapali": False, "taksitler": [{"vade": "2026-03-01", "tutar": 3000, "kalan": 3000},
                                                   {"vade": "2026-04-01", "tutar": 3000, "kalan": 3000}]}},
    # C3 (EK-2B madde 32 örneği): kartın faturasından iade kartı küçültür (05.01 taksiti), eski fatura F2 AYNEN → 21.03'te gecikmiş 5000
    # (bağsız alacak gibi dağıtılsaydı F2'den düşer, 2000 olurdu)
    "g3/gecikmis": 5000, "g3b/gecikmis": 8000,
    # C2: kartın açık kalanı 2000 (01.04 taksiti); iade 3000 → kart 2000 küçülür, fazla 1000 carinin avansı; sonra gelen F5 avansla kapanır
    "ak2": [{"k": "iade:I4", "tur": "iade", "kalan": -1000, "vade": "2026-03-25", "tarih": "2026-03-25"}], "g2/gecikmis": 0,
    # cari bakiyeleri: C1 9000 − 3000 − 1000 + 1000 = 6000; C2 4000 − 2000 − 3000 + 1000 = 0; C3 11000 − 3000 = 8000; Kasa 10000 + 2000 − 1000
    "mz/satirlar/120|C1/bakiye": 6000, "mz/satirlar/120|C2/bakiye": 0, "mz/satirlar/120|C3/bakiye": 8000,
    "mz/satirlar/100/bakiye": 11000, "mz/satirlar/610/bakiye": 10000,
}}, aciklama="Karar (4): iade kartı en erken açık taksitten küçültür, aşarsa avans; paralı iadede kart değişmez; kart_fark yok.")

# ------------------------------------------------------------------------------------------------ S58
S("s58-r9-kartli-fatura-sil-iptal", ["EK-2B 35", "karar (4)", "F-15", "R-04", "H-02"], [
    o("satis_faturasi", "2026-01-10", id="F1", cari="C1", M=9000, K=0),
    o("taksit_karti", "2026-01-10", id="TK1", cari="C1", kaynak="fatura", fatura="F1", toplam=9000,
      taksitler=[{"vade": "2026-02-10", "tutar": 3000}, {"vade": "2026-03-10", "tutar": 3000}, {"vade": "2026-04-10", "tutar": 3000}]),
    o("satis_faturasi", "2026-01-15", id="F2", cari="C3", M=6000, K=0),
    o("taksit_karti", "2026-01-15", id="TK2", cari="C3", kaynak="fatura", fatura="F2", toplam=6000,
      taksitler=[{"vade": "2026-02-15", "tutar": 3000}, {"vade": "2026-03-15", "tutar": 3000}]),
    o("satis_faturasi", "2026-01-20", id="F3", cari="C2", M=4000, K=0),
    o("borc_yaz", "2026-01-21", id="BY", cari="C2", tutar=2000, aciklama="Fark"),
    o("taksit_karti", "2026-02-01", id="TK3", cari="C2", kaynak="mevcut_borc", toplam=6000,
      taksitler=[{"vade": "2026-03-01", "tutar": 3000}, {"vade": "2026-04-01", "tutar": 3000}]),
    o("tahsilat", "2026-02-15", id="P2", cari="C3", yol="nakit", tutar=3000, taksit_karti="TK2"),
    o("sil", kaynak="F1"),
    o("sil", kaynak="F2"),           # kartta tahsilat var → red
    o("iptal", "2026-02-20", kaynak="F2"),
    o("iptal", "2026-02-20", kaynak="F3"),
    R("g1", "gecikmis", cari="C1", tarih="2026-03-11"), R("kt1", "kartlar", cari="C1", tarih="2026-03-11"),
    R("ak3", "acik_kalemler", cari="C3", tarih="2026-03-20"), R("g3", "gecikmis", cari="C3", tarih="2026-03-20"),
    R("kt3", "kartlar", cari="C3", tarih="2026-03-20"),
    R("g2a", "gecikmis", cari="C2", tarih="2026-03-02"), R("g2b", "gecikmis", cari="C2", tarih="2026-04-02"),
    R("kt2", "kartlar", cari="C2", tarih="2026-04-02"),
    MZ("mz", "2026-01-01", "2026-04-30"),
], {"A": {
    "redler": ["FATURA_SIL_TAHSILATLI_KART"],
    # C1: tahsilatsız kartlı fatura silindi → kart faturayla kalkar; bakiye fatura öncesine (0); gecikmiş 0
    "g1/gecikmis": 0, "kt1": {}, "mz/satirlar/120|C1/bakiye": 0,
    # C3: silme reddedildi; iptal → kart tahsilatı P2 bağı çözülür, avans (−3000). Bakım 4 (S15 "kart kapanır", README Y9): tahsilatı olan kart
    # KAPALI görünür, açık taksiti yok (eski beklenti kt3 {} — kart kalkar)
    "ak3": [{"k": "tahsilat:P2", "tur": "tahsilat", "kalan": -3000, "vade": "2026-02-15", "tarih": "2026-02-15"}],
    "g3/gecikmis": 0, "kt3": {"TK2": {"kapali": True, "taksitler": []}}, "mz/satirlar/120|C3/bakiye": -3000,
    # C2: Mevcut Borç kartının tükettiği F3 iptal. Bakım 14 (S210 = A, S211 = A; README İ2 / İ3 — eski beklenti karar (4) R4: kart BY kadar kalır,
    # 4000 en erken taksitten küçülür, g2a 0, kt2 açık 01.04 taksiti 2000): kart KAPANIR (çok kalemli + tahsilatsız — iki kararın kesişimi), BY 2000 kendi
    # vadesiyle (belge günü 21.01) carinin kuyruğuna döner → 02.03'te ve 02.04'te gecikmiş 2000; kart kapalı, taksitsiz (S15 düzeni — bakım 4 Y9)
    "g2a/gecikmis": 2000, "g2b/gecikmis": 2000,
    "kt2": {"TK3": {"kapali": True, "taksitler": []}},
    "mz/satirlar/120|C2/bakiye": 2000,
}}, aciklama="EK-2B 35: faturanın kendi kartı faturayla kalkar; tahsilatlı kartta silme red, iptalde tahsilat avans; Mevcut Borç kartının faturası iptal → kart kapanır (S210 / S211).")

# ------------------------------------------------------------------------------------------------ S59
S("s59-r5-ayni-kisi-alis-satis", ["karar (5)", "EK-2B K-2", "F-16", "S9"], [
    o("satis_faturasi", "2026-03-01", id="S1", cari="C1", M=10000, K=0, vade="2026-03-31"),
    o("satis_faturasi", "2026-03-02", id="S3", cari="C3", M=10000, K=0, vade="2026-03-31"),
    o("alis_faturasi", "2026-03-10", id="P1", cari="C1", fatura_turu="gider", gider_turu="genel", M=6000, K=0, vade="2026-04-30"),
    o("alis_faturasi", "2026-03-11", id="P3", cari="C3", fatura_turu="gider", gider_turu="genel", M=12000, K=0, vade="2026-04-30"),
    R("g1", "gecikmis", cari="C1", tarih="2026-04-15"), R("af1", "acik_faturalar", cari="C1", tarih="2026-04-15"),
    R("g3", "gecikmis", cari="C3", tarih="2026-04-15"), R("af3", "acik_faturalar", cari="C3", tarih="2026-04-15"),
    R("h", "hatirlatma", tarih="2026-04-15"),
    o("mahsup", "2026-04-20", fatura1="S1", fatura2="P1", tutar=6000),
    R("af1b", "acik_faturalar", cari="C1", tarih="2026-04-21"), R("g1b", "gecikmis", cari="C1", tarih="2026-04-21"),
], {"A": {
    # "Bakiyeden Netleşsin": gecikmiş net borcu aşmaz → C1 10000 − 6000 = 4000; C3 bize 2000 alacaklı → 0, hatırlatma yok
    "g1/gecikmis": 4000, "g3/gecikmis": 0, "h/otomatik": {"C1": 4000}, "h/supheli_etiketli": [], "h/elle": {},
    # faturaların Açık / Ödendi durumu yalnız Mahsup Et ile (karşı yönlü faturalar birbirini kendiliğinden kapatmaz)
    "af1": [{"fatura": "S1", "kalan": 10000, "vade": "2026-03-31", "tarih": "2026-03-01"},
            {"fatura": "P1", "kalan": -6000, "vade": "2026-04-30", "tarih": "2026-03-10"}],
    "af3": [{"fatura": "S3", "kalan": 10000, "vade": "2026-03-31", "tarih": "2026-03-02"},
            {"fatura": "P3", "kalan": -12000, "vade": "2026-04-30", "tarih": "2026-03-11"}],
    # Mahsup Et 6000 → S1 4000 açık, P1 kapandı; gecikmiş değişmez
    "af1b": [{"fatura": "S1", "kalan": 4000, "vade": "2026-03-31", "tarih": "2026-03-01"}], "g1b/gecikmis": 4000,
}}, aciklama="Karar (5): aynı kişide alış borcumuz gecikmişten düşülür (net); fatura durumu yalnız Mahsup Et ile değişir.")

# ------------------------------------------------------------------------------------------------ S60
_TK12x1000 = [{"vade": f"2026-{a:02d}-15", "tutar": 1000} for a in range(1, 13)]
S("s60-r6-kart-kapat-borcta-kalir", ["karar (6)", "EK-2B K-3", "H-07", "KG-23", "S1", "M1d"], [
    o("taksit_karti", "2026-01-01", id="TK1", cari="C1", kaynak="yeni_borc", toplam=12000, taksitler=_TK12x1000),
    o("taksit_karti", "2026-01-01", id="TK2", cari="C2", kaynak="yeni_borc", toplam=12000, taksitler=_TK12x1000),
    o("tahsilat", "2026-06-01", cari="C1", yol="nakit", tutar=7000, taksit_karti="TK1"),
    o("tahsilat", "2026-06-01", cari="C2", yol="nakit", tutar=7000, taksit_karti="TK2"),
    o("taksit_kapat", "2026-06-15", kart="TK1"),
    o("taksit_kapat", "2026-06-15", kart="TK2", eski=True),     # 2.5.0'dan önce kapatılmış kart (göç verisi): olduğu gibi kalır
    R("g1a", "gecikmis", cari="C1", tarih="2026-06-15"), R("g1", "gecikmis", cari="C1", tarih="2026-06-16"),
    R("g2", "gecikmis", cari="C2", tarih="2026-06-16"), R("h", "hatirlatma", tarih="2026-06-16"),
    MZ("mz", "2026-01-01", "2026-06-30"), GT("gt", "2026-01-01", "2026-06-30"),
], {"A": {
    # Kartı Kapat yalnız planı bitirir: kalan 5000 borçta, kapatma günü vadeli tek kalem → 16.06'da gecikmiş, hatırlatma gider; defterde madde yok
    "g1a/gecikmis": 0, "g1/gecikmis": 5000, "h/otomatik": {"C1": 5000}, "mz/satirlar/120|C1/bakiye": 5000,
    # eski kapama (2.4.9 davranışı korunur): kalan 689'a gider, cari kapanır, hatırlatma yok
    "g2/gecikmis": 0, "mz/satirlar/120|C2/bakiye": 0, "mz/satirlar/689/bakiye": 5000,
    "gt/kalemler/A": 24000, "gt/kalemler/J": 5000, "gt/kalemler/DNK": 19000,
}}, aciklama="Karar (6): Kartı Kapat kalanı borçta kalır (ertesi gün gecikmiş); 2.5.0'dan önce kapatılmış kart 689'la olduğu gibi kalır.")

# ------------------------------------------------------------------------------------------------ S61
S("s61-r20-karsiliksiz-fatura-vadesi", ["S8", "EK-2 K-1", "E22", "Ç-07", "M1c"], [
    o("satis_faturasi", "2026-03-01", id="F1", cari="C1", M=20000, K=0, vade="2026-06-30"),
    o("satis_faturasi", "2026-03-01", id="F2", cari="C3", M=10000, K=0),
    o("satis_faturasi", "2026-03-02", id="F3", cari="C3", M=5000, K=0, vade="2026-06-30"),
    o("taksit_karti", "2026-03-01", id="TK", cari="C2", kaynak="yeni_borc", toplam=6000,
      taksitler=[{"vade": "2026-04-01", "tutar": 3000}, {"vade": "2026-05-01", "tutar": 3000}]),
    o("tahsilat", "2026-03-05", cari="C1", yol="cek", evrak="CK1", tutar=20000, fatura="F1"),
    o("tahsilat", "2026-03-06", cari="C3", yol="cek", evrak="CK2", tutar=10000),
    o("tahsilat", "2026-03-20", id="P3", cari="C3", yol="nakit", tutar=5000),
    o("tahsilat", "2026-04-01", cari="C2", yol="cek", evrak="CK3", tutar=3000, taksit_karti="TK"),
    R("g3a", "gecikmis", cari="C3", tarih="2026-04-30"), R("g1o", "gecikmis", cari="C1", tarih="2026-05-01"),
    o("evrak_karsiliksiz", "2026-04-20", evrak="CK3"),
    o("evrak_karsiliksiz", "2026-05-02", evrak="CK1"),
    o("evrak_karsiliksiz", "2026-05-02", evrak="CK2"),
    R("g1a", "gecikmis", cari="C1", tarih="2026-05-03"), R("g1b", "gecikmis", cari="C1", tarih="2026-07-01"),
    R("af1", "acik_faturalar", cari="C1", tarih="2026-05-03"),
    R("g3b", "gecikmis", cari="C3", tarih="2026-05-02"), R("g3c", "gecikmis", cari="C3", tarih="2026-07-01"),
    R("ak3", "acik_kalemler", cari="C3", tarih="2026-05-03"),
    R("g2a", "gecikmis", cari="C2", tarih="2026-04-20"), R("g2b", "gecikmis", cari="C2", tarih="2026-04-21"),
    R("g2c", "gecikmis", cari="C2", tarih="2026-05-02"),
    MZ("mz", "2026-03-01", "2026-05-31"),
], {"A": {
    # karşılıksızdan önce: CK2 F2'yi, P3 F3'ü kapatmış; CK1 F1'i (bağlı) kapatmış → 0
    "g3a/gecikmis": 0, "g1o/gecikmis": 0,
    # C1: bağlı çek karşılıksız → F1 kendi vadesiyle (30.06) yeniden açık: 03.05'te gecikmiş değil, 01.07'de 20000
    "g1a/gecikmis": 0, "g1b/gecikmis": 20000, "af1": [{"fatura": "F1", "kalan": 20000, "vade": "2026-06-30", "tarih": "2026-03-01"}],
    # C3: bağsız çek karşılıksız → kapattığı F2 (vadesiz 01.03) yeniden açılır; öteki bağsız ödeme P3 KENDİ gününde (20.03) vadesi önce gelen
    # F2'ye dağılır → F2 5000 + F3 5000 açık; vadesiz F2 karşılıksız günü zaten gecikmiş (02.05'te 5000); 01.07'de 10000
    "g3b/gecikmis": 5000, "g3c/gecikmis": 10000,
    "ak3": [{"k": "fatura:F2", "tur": "fatura", "kalan": 5000, "vade": "2026-03-01", "tarih": "2026-03-01"},
            {"k": "fatura:F3", "tur": "fatura", "kalan": 5000, "vade": "2026-06-30", "tarih": "2026-03-02"}],
    # C2: taksit kartı tahsilatı olan çek ("taksitli değişmez", M1c): taksit kapalı kalır, karşılıksız ayrı kalem vade 20.04 → 21.04'te 3000
    "g2a/gecikmis": 0, "g2b/gecikmis": 3000, "g2c/gecikmis": 6000,
    # cari bakiyesi ve yevmiye değişmez (Ç-07 maddesi aynen)
    "mz/satirlar/120|C1/bakiye": 20000, "mz/satirlar/120|C3/bakiye": 10000, "mz/satirlar/120|C2/bakiye": 6000,
    "mz/satirlar/101.01/bakiye": 0,
}}, aciklama="S8: karşılıksız evrakla yeniden açılan fatura kendi vadesiyle gecikir; öteki bağsız ödemeler kendi günlerinde yeniden dağılır.")

# ------------------------------------------------------------------------------------------------ S62
S("s62-r16-127-ters-bakiye", ["EK-2 36", "E14", "M-11", "§7.3", "S198"], [
    o("kasa_acilis", "2026-01-01", tutar=100000),
    # bakım 13 — S198 = A (README Ü16): 127 eşleştirmede hedef olamaz → bu eşleştirme (127 satırlı) RED, hiçbir satırı yazılmaz; 127'nin ters bakiye sınıflaması
    # (EK-2 36) carisiz Excel kartıyla kurulamıyor (dilde yok — DENENMEYEN) → birim testte elle fişle (test_EK2_36_127_ters_bakiye_brut)
    o("acilis_eslestir", tarih="2026-01-01", satirlar=[{"hesap": "127.K1", "alacak": 5000}, {"hesap": "127.K2", "borc": 8000},
                                                    {"hesap": "500", "alacak": 103000}]),
    o("acilis_eslestir", tarih="2026-01-01", satirlar=[{"hesap": "500", "alacak": 100000}]),
    BIL("bil", "2026-01-01"),
], {"A": {
    # eski (bakım 2–12): eşleştirme kabul — I.C 8000 (127.K2), III.D 5000 (127.K1), V.A 103000, toplam 108000
    "redler": ["ESLESTIRME_HESAP"],
    # yalnız 500'lü eşleştirme: 519 −100000 + 100000 = 0; Aktif I.A 100000 = Pasif V.A 100000; Kesin Değil yok
    "bil/aktif/I.A": 100000, "bil/pasif/V.A": 100000, "bil/aktif_toplam": 100000, "bil/pasif_toplam": 100000,
    "bil/kesin_degil": [],
}}, aciklama="S198 A: 127 Açılış Eşleştirme'de hedef olamaz (red); EK-2 36'nın 127 brüt sınıflaması birim testte.")

# ================================================================================================ KÂHİN BAKIMI 3 (06.11.2026)
# Kaynak: kullanıcı kararı 06.11 03:35 UTC "hepsi A" — S11, S12 (iş listesi D, AYNEN); S8 (05.11 21:08) ve karar (3) (05.11 21:30) ile birlikte.
# Beklenenler model bu kurallarla değiştirilmeden ÖNCE elle yazıldı (README "Kâhin bakımı 3", T1…T13).

# ------------------------------------------------------------------------------------------------ S63
S("s63-s11-kilitli-karsiliksiz", ["S11", "S8", "karar (3)", "EK-1 M1c", "Ç-07", "Ç-08", "M2", "G2"], [
    # C3: karşılıksız da kilitli dönemde (kilitten ÖNCE girildi) → S8 aynen (T3)
    o("satis_faturasi", "2026-10-01", id="F7", cari="C3", M=10000, K=0, vade="2027-03-31"),
    o("tahsilat", "2026-10-05", id="P7", cari="C3", yol="cek", evrak="CK7", tutar=10000, fatura="F7"),
    # C1: bağlı çeklerle kapanan iki fatura (biri ciro edildi); T1: ciro edilen çekle kapanan alış faturası
    o("satis_faturasi", "2026-11-01", id="F1", cari="C1", M=20000, K=0, vade="2026-11-30"),
    o("satis_faturasi", "2026-11-03", id="F6", cari="C1", M=7000, K=0),
    o("tahsilat", "2026-11-04", id="P6", cari="C1", yol="cek", evrak="CK6", tutar=7000, fatura="F6"),
    o("alis_faturasi", "2026-11-05", id="A1", cari="T1", fatura_turu="gider", gider_turu="genel", M=7000, K=0),
    o("odeme", "2026-11-06", id="O6", cari="T1", yol="ciro", evrak="CK6"),
    o("tahsilat", "2026-11-10", id="P1", cari="C1", yol="cek", evrak="CK1", tutar=20000, fatura="F1"),
    # C3: kısmi — bağsız çek faturanın bir kısmını kilitli dönemde kapatır (T7)
    o("satis_faturasi", "2026-11-15", id="F4", cari="C3", M=30000, K=0, vade="2027-02-28"),
    o("tahsilat", "2026-11-20", id="P4", cari="C3", yol="cek", evrak="CK4", tutar=12000),
    o("evrak_karsiliksiz", "2026-12-01", id="KS7", evrak="CK7"),
    # C2: kilit günü sınırı — çek KİLİT GÜNÜ (31.12) faturayı kapatır; ikinci çek L+1 (01.01) alınır (T3)
    o("satis_faturasi", "2026-12-20", id="F2", cari="C2", M=5000, K=0, vade="2027-03-31"),
    o("tahsilat", "2026-12-31", id="P2", cari="C2", yol="cek", evrak="CK2", tutar=5000),
    o("donem_kilitle", tarih="2026-12-31"),
    o("satis_faturasi", "2027-01-01", id="F5", cari="C2", M=8000, K=0, vade="2027-02-15"),
    o("tahsilat", "2027-01-01", id="P5", cari="C2", yol="cek", evrak="CK5", tutar=8000, fatura="F5"),
    o("evrak_karsiliksiz", "2027-01-01", id="KS2", evrak="CK2"),
    o("evrak_karsiliksiz", "2027-01-10", id="KS4", evrak="CK4"),
    o("evrak_karsiliksiz", "2027-01-12", id="KS5", evrak="CK5"),
    o("evrak_karsiliksiz", "2027-01-15", id="KS1", evrak="CK1"),
    o("evrak_karsiliksiz", "2027-01-20", id="KS6", evrak="CK6"),
    R("g1a", "gecikmis", cari="C1", tarih="2027-01-15"), R("g1b", "gecikmis", cari="C1", tarih="2027-01-16"),
    R("g1c", "gecikmis", cari="C1", tarih="2027-01-21"),
    R("ak1", "acik_kalemler", cari="C1", tarih="2027-01-21"), R("af1", "acik_faturalar", cari="C1", tarih="2027-01-21"),
    R("g2a", "gecikmis", cari="C2", tarih="2027-01-02"), R("g2b", "gecikmis", cari="C2", tarih="2027-01-13"),
    R("g2c", "gecikmis", cari="C2", tarih="2027-02-16"),
    R("ak2", "acik_kalemler", cari="C2", tarih="2027-01-13"), R("af2", "acik_faturalar", cari="C2", tarih="2027-01-13"),
    R("g3a", "gecikmis", cari="C3", tarih="2027-01-11"), R("g3b", "gecikmis", cari="C3", tarih="2027-03-01"),
    R("g3c", "gecikmis", cari="C3", tarih="2027-04-01"),
    R("ak3", "acik_kalemler", cari="C3", tarih="2027-01-11"), R("af3", "acik_faturalar", cari="C3", tarih="2027-01-11"),
    R("akT", "acik_kalemler", cari="T1", tarih="2027-01-21"), R("afT", "acik_faturalar", cari="T1", tarih="2027-01-21"),
    R("hat", "hatirlatma", tarih="2027-01-21"),
    MZ("mz", "2026-10-01", "2027-01-31"),
    o("devir", K="2026-12-31", ad="devir"),
    R("g1cd", "gecikmis", cari="C1", tarih="2027-01-21"), R("ak1d", "acik_kalemler", cari="C1", tarih="2027-01-21"),
    R("af1d", "acik_faturalar", cari="C1", tarih="2027-01-21"),
    R("g2ad", "gecikmis", cari="C2", tarih="2027-01-02"), R("g2bd", "gecikmis", cari="C2", tarih="2027-01-13"),
    R("af2d", "acik_faturalar", cari="C2", tarih="2027-01-13"),
    R("g3ad", "gecikmis", cari="C3", tarih="2027-01-11"), R("ak3d", "acik_kalemler", cari="C3", tarih="2027-01-11"),
    R("akTd", "acik_kalemler", cari="T1", tarih="2027-01-21"), R("afTd", "acik_faturalar", cari="T1", tarih="2027-01-21"),
    R("hatd", "hatirlatma", tarih="2027-01-21"),
], {"A": {
    # C1 (T1, T2): P1 (10.11, bağlı F1) ve P6 (04.11, bağlı F6) kilitli dönemde tamamen dağıldı; karşılıksızlar kilitten sonra → F1, F6
    # yeniden AÇILMAZ; KS1 20000 (vade 15.01) ve KS6 7000 (vade 20.01) ayrı borç. 15.01: KS1'in vadesi bugün → gecikmiş değil (M1f) → 0;
    # 16.01: 20000; 21.01: 27000. (S8 harfiyen olsaydı F1 (vade 30.11) 15.01'de 20000 gecikmiş olurdu.) Kâhin bu durumda SUSMAZ (kural).
    "g1a/gecikmis": 0, "g1a/kahin_susuyor": 0, "g1b/gecikmis": 20000, "g1c/gecikmis": 27000, "g1c/kahin_susuyor": 0,
    "ak1": [{"k": "karsiliksiz:KS1", "tur": "karsiliksiz", "kalan": 20000, "vade": "2027-01-15", "tarih": "2027-01-15"},
            {"k": "karsiliksiz:KS6", "tur": "karsiliksiz", "kalan": 7000, "vade": "2027-01-20", "tarih": "2027-01-20"}],
    "af1": [],
    # C2 (T3 kilit günü): P2 KİLİT GÜNÜ (31.12) F2'yi kapattı → S11: F2 kapalı, KS2 5000 ayrı borç (vade 01.01) → 02.01'de 5000.
    # P5 L+1 (01.01) alındı → S8: KS5 P5'i geri alır, F5 kendi vadesiyle (15.02) açık; 13.01'de gecikmiş yalnız KS2 5000; 16.02'de 13000
    "g2a/gecikmis": 5000, "g2b/gecikmis": 5000, "g2c/gecikmis": 13000,
    "ak2": [{"k": "karsiliksiz:KS2", "tur": "karsiliksiz", "kalan": 5000, "vade": "2027-01-01", "tarih": "2027-01-01"},
            {"k": "fatura:F5", "tur": "fatura", "kalan": 8000, "vade": "2027-02-15", "tarih": "2027-01-01"}],
    "af2": [{"fatura": "F5", "kalan": 8000, "vade": "2027-02-15", "tarih": "2027-01-01"}],
    # C3: KS7 (01.12) kilitli dönemde → S8: P7 geri alınır, F7 kendi vadesiyle (31.03) açık. P4 (20.11) o gün açık F7 (vade 31.03) ve F4
    # (vade 28.02) arasında vadesi önce gelen F4'ün 12000'ini kapattı (tamamen dağıldı) → KS4 kilitten sonra: F4'ün kapanan kısmı açılmaz;
    # F4 kalan 18000 (vade 28.02), KS4 12000 ayrı borç (vade 10.01). 11.01: 12000; 01.03: 12000 + 18000 = 30000; 01.04: + F7 = 40000
    "g3a/gecikmis": 12000, "g3a/kahin_susuyor": 0, "g3b/gecikmis": 30000, "g3c/gecikmis": 40000,
    "ak3": [{"k": "karsiliksiz:KS4", "tur": "karsiliksiz", "kalan": 12000, "vade": "2027-01-10", "tarih": "2027-01-10"},
            {"k": "fatura:F4", "tur": "fatura", "kalan": 18000, "vade": "2027-02-28", "tarih": "2026-11-15"},
            {"k": "fatura:F7", "tur": "fatura", "kalan": 10000, "vade": "2027-03-31", "tarih": "2026-10-01"}],
    "af3": [{"fatura": "F4", "kalan": 18000, "vade": "2027-02-28", "tarih": "2026-11-15"},
            {"fatura": "F7", "kalan": 10000, "vade": "2027-03-31", "tarih": "2026-10-01"}],
    # T1 (T2 tedarikçi tarafı): ciro ödemesi O6 (06.11) A1'i kilitli dönemde kapattı → A1 açılmaz; ciro dönüşü 7000 ayrı alacak (vade 20.01)
    "akT": [{"k": "ciro_donus:KS6", "tur": "ciro_donus", "kalan": -7000, "vade": "2027-01-20", "tarih": "2027-01-20"}],
    "afT": [],
    # T5 hatırlatma: ayrı borç otomatik listede (şüpheli kaydı yok): C1 27000, C2 5000 (F5 vadesi gelmedi), C3 12000 (F4, F7 gelmedi)
    "hat/otomatik": {"C1": 27000, "C2": 5000, "C3": 12000}, "hat/supheli_etiketli": [], "hat/elle": {},
    # T5 cari bakiyesi ve yevmiye S8 ile aynı (Ç-07 / Ç-08 maddeleri aynen): C1 = F1 20000 + F6 7000 − P1 20000 − P6 7000 + KS1 20000
    # + KS6 7000 = 27000; C2 = 5000 + 8000 − 5000 − 8000 + 5000 + 8000 = 13000;
    # C3 = 10000 − 10000 + 10000 + 30000 − 12000 + 12000 = 40000; T1 = −7000 + 7000 − 7000 = −7000; bütün çekler portföyden çıktı
    "mz/satirlar/120|C1/bakiye": 27000, "mz/satirlar/120|C2/bakiye": 13000, "mz/satirlar/120|C3/bakiye": 40000,
    "mz/satirlar/320|T1/bakiye": -7000, "mz/satirlar/101.01/bakiye": 0, "mz/satirlar/600/bakiye": -80000, "mz/satirlar/770/bakiye": 7000,
    # T6 devirli = devirsiz (aynı kilit L = K): devirde K'de açık yalnız C3'ün F4 (18000) ve F7 (10000) kalanları (kendi vadeleriyle, M2);
    # yeni yılda çeklerin tahsilatı arşivde → karşılıksızlar M1c ayrı kalem; bütün sayılar devirden önceyle AYNI
    "devir/acilis/acik_kalemler": [
        {"cari": "C3", "k": "fatura:F4", "tur": "fatura", "kalan": 18000, "vade": "2027-02-28", "belge_tarihi": "2026-11-15"},
        {"cari": "C3", "k": "fatura:F7", "tur": "fatura", "kalan": 10000, "vade": "2027-03-31", "belge_tarihi": "2026-10-01"}],
    "g1cd/gecikmis": 27000,
    "ak1d": [{"k": "karsiliksiz:KS1", "tur": "karsiliksiz", "kalan": 20000, "vade": "2027-01-15", "tarih": "2027-01-15"},
             {"k": "karsiliksiz:KS6", "tur": "karsiliksiz", "kalan": 7000, "vade": "2027-01-20", "tarih": "2027-01-20"}],
    "af1d": [], "g2ad/gecikmis": 5000, "g2bd/gecikmis": 5000,
    "af2d": [{"fatura": "F5", "kalan": 8000, "vade": "2027-02-15", "tarih": "2027-01-01"}],
    "g3ad/gecikmis": 12000,
    "ak3d": [{"k": "karsiliksiz:KS4", "tur": "karsiliksiz", "kalan": 12000, "vade": "2027-01-10", "tarih": "2027-01-10"},
             {"k": "fatura:F4", "tur": "fatura", "kalan": 18000, "vade": "2027-02-28", "tarih": "2026-11-15"},
             {"k": "fatura:F7", "tur": "fatura", "kalan": 10000, "vade": "2027-03-31", "tarih": "2026-10-01"}],
    "akTd": [{"k": "ciro_donus:KS6", "tur": "ciro_donus", "kalan": -7000, "vade": "2027-01-20", "tarih": "2027-01-20"}],
    "afTd": [], "hatd/otomatik": {"C1": 27000, "C2": 5000, "C3": 12000},
}}, aciklama="S11: kilitli dönemde çekle kapanan fatura kilitten sonraki karşılıksızla yeniden açılmaz; karşılıksız tutar ayrı borç (vade karşılıksız günü); "
             "kilit günü sınırı, kısmi kapanış, ciro (tedarikçi tarafı); devirli ve devirsiz aynı.")

# ------------------------------------------------------------------------------------------------ S64
S("s64-s12-kasa-acilistan-once", ["S12", "M-01", "EK-2B 33", "EK-2 §4 (8)", "G-4"], [
    # T11 açılışsız Kasa: kural yok
    o("kasa_giris", "2026-01-20", id="KG0", tutar=200),
    o("kasa_giris", "2026-02-01", id="KG1", tutar=1000),
    o("kasa_acilis", "2026-02-15", tutar=10000),                          # red KASA_ACILIS_SONRA (ilk hareket 20.01; R8 aynen)
    o("kasa_acilis", "2026-01-20", id="KA", tutar=10000),                 # kabul: ilk hareketle aynı gün
    # T10 açılış günü / bir gün önce
    o("kasa_giris", "2026-01-20", tutar=300),                             # kabul (aynı gün)
    o("kasa_giris", "2026-01-19", tutar=400),                             # red KASA_ACILIS_ONCE
    # T9 Kasa'ya yazan her kaynak
    o("tahsilat", "2026-01-10", cari="C1", yol="nakit", tutar=1000),      # red
    o("odeme", "2026-01-15", cari="T1", yol="nakit", tutar=500),          # red
    o("satis_faturasi", "2026-01-10", id="F1", cari="C1", M=1000, K=0),   # kabul (Kasa'ya dokunmaz)
    o("tahsilat", "2026-01-12", id="P1", cari="C3", yol="cek", evrak="CK1", tutar=4000),   # kabul (101, Kasa değil)
    o("evrak_tahsil", "2026-01-18", evrak="CK1", yol="kasa"),             # red (çek Kasa'dan tahsil)
    o("evrak_tahsil", "2026-01-25", evrak="CK1", yol="kasa"),             # kabul
    # T12 düzeltme
    o("kasa_giris", "2026-02-10", id="KG2", tutar=700),
    o("duzenle", kaynak="KG2", degisiklik={"tarih": "2026-01-19"}),       # red (KG2 10.02'de kalır)
    o("duzenle", kaynak="KG2", degisiklik={"tarih": "2026-01-20"}),       # kabul (aynı gün)
    # T11 açılışı öne almak serbest; kural yeni tarihle işler
    o("duzenle", kaynak="KA", degisiklik={"tarih": "2026-01-05"}),
    o("kasa_giris", "2026-01-06", tutar=50),                              # kabul
    o("kasa_giris", "2026-01-04", tutar=60),                              # red
    MZ("mz", "2026-01-01", "2026-02-28"),
    R("yev", "yevmiye", bas="2026-01-04", son="2026-01-06"), R("yev20", "yevmiye", bas="2026-01-20", son="2026-01-20"),
    R("mod19", "moduller", tarih="2026-01-19"), R("mod20", "moduller", tarih="2026-01-20"),
], {"A": {
    # red sırası: açılışın ilk hareketten sonraya girilmesi (R8) + altı "açılıştan önce" (Kasa Girişi, nakit tahsilat, nakit ödeme, çekin Kasa'dan
    # tahsili, düzeltme, öne alınan açılıştan önceki giriş)
    "redler": ["KASA_ACILIS_SONRA", "KASA_ACILIS_ONCE", "KASA_ACILIS_ONCE", "KASA_ACILIS_ONCE", "KASA_ACILIS_ONCE", "KASA_ACILIS_ONCE",
               "KASA_ACILIS_ONCE"],
    # Kasa = KG0 200 + KG1 1000 + KA 10000 + 300 + çek 4000 + KG2 700 + 50 = 16250; carisiz girişler 649.90'da (KG-3 A) 200+1000+300+700+50
    "mz/satirlar/100/bakiye": 16250, "mz/satirlar/649.90/bakiye": -2250, "mz/satirlar/519/bakiye": -10000,
    # reddedilen nakit tahsilat / ödeme cariye de yazılmaz (kaydın tamamı reddedilir)
    "mz/satirlar/120|C1/bakiye": 1000, "mz/satirlar/320|T1/bakiye": 0, "mz/satirlar/120|C3/bakiye": -4000, "mz/satirlar/101.01/bakiye": 0,
    # 04.01–06.01: yalnız öne alınan açılış (05.01, açılış sınıfı) ve 06.01 girişi; 04.01 girişi yok
    "yev/0/kaynak": "KA", "yev/0/tarih": "2026-01-05", "yev/0/sinif": 0, "yev/1/tur": "kasa_giris", "yev/1/tarih": "2026-01-06",
    "yev/1/satirlar/0/b": 50,
    # KG2 düzeltmeyle 20.01'de (aynı gün kabul): 20.01 maddeleri KG0, 300'lük giriş, KG2
    "yev20/2/kaynak": "KG2",
    # Kasa 19.01 = 10000 + 50; 20.01 = + 200 + 300 + 700
    "mod19/kasa": 10050, "mod20/kasa": 11250,
}}, aciklama="S12: Kasa açılışından önce tarihli Kasa hareketi (yeni ya da düzeltme) reddedilir; aynı gün olur; açılışsız Kasa'da kural yok.")

# ------------------------------------------------------------------------------------------------ S65
S("s65-m1f-vade-gunu", ["M1f", "B1", "S1", "H-03", "EK-1 §1 adım 5"], [
    o("taksit_karti", "2026-03-01", id="TK", cari="C1", kaynak="yeni_borc", toplam=9000,
      taksitler=[{"vade": "2026-04-01", "tutar": 3000}, {"vade": "2026-04-02", "tutar": 3000}, {"vade": "2026-04-03", "tutar": 3000}]),
    o("satis_faturasi", "2026-03-10", id="F1", cari="C3", M=5000, K=0, vade="2026-04-02"),
    o("satis_faturasi", "2026-12-01", id="F2", cari="C2", M=4000, K=0, vade="2026-12-31"),
    R("g1a", "gecikmis", cari="C1", tarih="2026-04-01"), R("g1b", "gecikmis", cari="C1", tarih="2026-04-02"),
    R("g1c", "gecikmis", cari="C1", tarih="2026-04-03"), R("g1d", "gecikmis", cari="C1", tarih="2026-04-04"),
    R("g3a", "gecikmis", cari="C3", tarih="2026-04-02"), R("g3b", "gecikmis", cari="C3", tarih="2026-04-03"),
    R("h1", "hatirlatma", tarih="2026-04-02"), R("h2", "hatirlatma", tarih="2026-04-03"),
    R("g2a", "gecikmis", cari="C2", tarih="2026-12-31"), R("g2b", "gecikmis", cari="C2", tarih="2027-01-01"),
], {"A": {
    # M1f: gecikmiş ⇔ vade < bugün. 01.04: ilk taksitin vadesi BUGÜN → 0; 02.04: 01.04'lük taksit DÜN → 3000 (02.04'lük bugün, sayılmaz);
    # 03.04: 6000; 04.04: 9000
    "g1a/gecikmis": 0, "g1b/gecikmis": 3000, "g1b/detay": [{"kalem": "kart:TK", "vade": "2026-04-01", "kalan": 3000}],
    "g1c/gecikmis": 6000, "g1d/gecikmis": 9000,
    # fatura da aynı: vade 02.04 → 02.04'te 0, 03.04'te 5000
    "g3a/gecikmis": 0, "g3b/gecikmis": 5000,
    # hatırlatma = gecikmiş: 02.04'te yalnız C1 3000 (C3'ün faturası vade gününde); 03.04'te C1 6000, C3 5000
    "h1/otomatik": {"C1": 3000}, "h2/otomatik": {"C1": 6000, "C3": 5000},
    # yıl dönümü: vade 31.12 → 31.12'de 0, 01.01'de 4000
    "g2a/gecikmis": 0, "g2b/gecikmis": 4000,
}}, aciklama="M1f: vadesi bugün olan gecikmiş değildir, gecikme ertesi gün başlar (taksit, fatura, yıl dönümü, hatırlatma).")

# ================================================================================================ KÂHİN BAKIMI 4 (06.11.2026)
# Kaynak: kullanıcı kararı 06.11 04:50 UTC S14, S15, S18, S19, S20, S21 ("hepsine A"; iş listesi D, AYNEN). Beklenenler model DEĞİŞTİRİLMEDEN ÖNCE elle yazıldı
# (README "Kâhin bakımı 4", Y1…Y23).

# ------------------------------------------------------------------------------------------------ S66
S("s66-s18-avans-evrak-karsiliksiz", ["S18", "S11", "EK-1 M1c", "Ç-07", "karar (1)", "M2", "G2"], [
    o("satis_faturasi", "2026-11-01", id="F0", cari="C3", M=6000, K=0, vade="2026-11-30"),
    # C1: çek kilitli dönemde alındı, o gün açık borç yok → L'de tamamı avans
    o("tahsilat", "2026-11-10", id="P1", cari="C1", yol="cek", evrak="CK1", tutar=10000),
    # C3: çek F0'ın 6000'ini kapattı (kilitli dönem), 4000 avans
    o("tahsilat", "2026-11-10", id="P3", cari="C3", yol="cek", evrak="CK3", tutar=10000),
    # C2: çek avans; karşılıksız anında hâlâ 4000'i dağılmamış olacak
    o("tahsilat", "2026-11-12", id="P2", cari="C2", yol="cek", evrak="CK2", tutar=10000),
    o("donem_kilitle", tarih="2026-12-31"),
    # avanslar kilitten SONRA faturaları kapatır
    o("satis_faturasi", "2027-01-05", id="F1", cari="C1", M=10000, K=0, vade="2027-03-31"),
    o("satis_faturasi", "2027-01-06", id="F3", cari="C3", M=4000, K=0, vade="2027-03-31"),
    o("satis_faturasi", "2027-01-07", id="F2", cari="C2", M=6000, K=0, vade="2027-03-31"),
    o("evrak_karsiliksiz", "2027-01-10", id="KS1", evrak="CK1"),
    o("evrak_karsiliksiz", "2027-01-10", id="KS3", evrak="CK3"),
    o("evrak_karsiliksiz", "2027-01-10", id="KS2", evrak="CK2"),
    R("g1a", "gecikmis", cari="C1", tarih="2027-01-10"), R("g1b", "gecikmis", cari="C1", tarih="2027-01-11"),
    R("ak1", "acik_kalemler", cari="C1", tarih="2027-01-11"), R("af1", "acik_faturalar", cari="C1", tarih="2027-01-11"),
    R("g3", "gecikmis", cari="C3", tarih="2027-01-11"), R("ak3", "acik_kalemler", cari="C3", tarih="2027-01-11"),
    R("af3", "acik_faturalar", cari="C3", tarih="2027-01-11"),
    R("g2", "gecikmis", cari="C2", tarih="2027-01-11"), R("ak2", "acik_kalemler", cari="C2", tarih="2027-01-11"),
    R("hat", "hatirlatma", tarih="2027-01-11"),
    MZ("mz", "2026-11-01", "2027-01-31"),
    o("devir", K="2026-12-31", ad="devir"),
    R("g1d", "gecikmis", cari="C1", tarih="2027-01-11"), R("g3d", "gecikmis", cari="C3", tarih="2027-01-11"),
    R("g2d", "gecikmis", cari="C2", tarih="2027-01-11"), R("ak2d", "acik_kalemler", cari="C2", tarih="2027-01-11"),
], {"A": {
    # S18 A: kilitli dönemde alınmış çekin TAMAMI ayrı borç (vade karşılıksız günü); kilitten sonra kapattığı fatura AÇILMAZ; kâhin susmaz.
    # C1: KS1 10000 vade 10.01 → 10.01'de vadesi bugün (M1f) 0; 11.01'de 10000; F1 Ödendi. (S18 B olsaydı F1 kendi vadesiyle (31.03) açılır → 0.)
    "g1a/gecikmis": 0, "g1b/gecikmis": 10000, "g1b/kahin_susuyor": 0,
    "ak1": [{"k": "karsiliksiz:KS1", "tur": "karsiliksiz", "kalan": 10000, "vade": "2027-01-10", "tarih": "2027-01-10"}],
    "af1": [],
    # C3: F0 (kilitten önce) ve F3 (kilitten sonra, avansla) kapalı kalır; KS3 10000 ayrı borç → 10000. (B: F3 4000 açılır + 6000 → 6000; S8 harfiyen:
    # F0 6000 (vade 30.11, gecikmiş) + F3 4000 (vade 31.03) → 6000.)
    "g3/gecikmis": 10000, "g3/kahin_susuyor": 0,
    "ak3": [{"k": "karsiliksiz:KS3", "tur": "karsiliksiz", "kalan": 10000, "vade": "2027-01-10", "tarih": "2027-01-10"}],
    "af3": [],
    # C2: KS2 10000 ayrı borç; çekin hâlâ dağılmamış 4000'i (avans) kendi kuyruğunda ona uygulanır → açık 6000 (vade 10.01); bakiye −10000 + 6000 + 10000
    "g2/gecikmis": 6000, "g2/kahin_susuyor": 0,
    "ak2": [{"k": "karsiliksiz:KS2", "tur": "karsiliksiz", "kalan": 6000, "vade": "2027-01-10", "tarih": "2027-01-10"}],
    "hat/otomatik": {"C1": 10000, "C2": 6000, "C3": 10000}, "hat/supheli_etiketli": [], "hat/elle": {},
    "mz/satirlar/120|C1/bakiye": 10000, "mz/satirlar/120|C3/bakiye": 10000, "mz/satirlar/120|C2/bakiye": 6000,
    "mz/satirlar/101.01/bakiye": 0, "mz/satirlar/600/bakiye": -26000,
    # devirli = devirsiz: K'de avanslar devir net satırıyla (evraka bağlanmadan) taşınır; karşılıksızlar M1c ayrı kalem → aynı sayılar
    "g1d/gecikmis": 10000, "g3d/gecikmis": 10000, "g2d/gecikmis": 6000,
    "ak2d": [{"k": "karsiliksiz:KS2", "tur": "karsiliksiz", "kalan": 6000, "vade": "2027-01-10", "tarih": "2027-01-10"}],
}}, aciklama="S18: kilitli dönemde alınıp kilit günü sonunda tamamen dağılmamış (avans) çek karşılıksız dönerse çekin tamamı ayrı borç; devirli = devirsiz.")

# ------------------------------------------------------------------------------------------------ S67
S("s67-s19-kilit-ilerletme", ["S19", "S11", "S8", "karar (2)", "karar (3)", "EK-2B 28", "M1c"], [
    o("satis_faturasi", "2026-11-01", id="F1", cari="C1", M=10000, K=0, vade="2027-03-31"),
    o("satis_faturasi", "2026-11-02", id="F3", cari="C3", M=10000, K=0, vade="2027-03-31"),
    o("satis_faturasi", "2026-11-03", id="F2", cari="C2", M=10000, K=0, vade="2026-11-30"),
    o("tahsilat", "2026-11-10", id="P3", cari="C3", yol="cek", evrak="CK3", tutar=10000, fatura="F3"),
    o("donem_kilitle", tarih="2026-11-30"),                                                       # L1
    o("satis_faturasi", "2026-12-05", id="F4", cari="C2", M=10000, K=0, vade="2027-03-31"),
    o("tahsilat", "2026-12-20", id="P1", cari="C1", yol="cek", evrak="CK1", tutar=10000, fatura="F1"),
    o("tahsilat", "2026-12-20", id="P2", cari="C2", yol="nakit", tutar=10000),                   # bağsız: o gün F2'yi kapatır
    o("satis_faturasi", "2027-01-05", id="F5", cari="C2", M=10000, K=0),                         # vadesiz → vade 05.01
    o("tahsilat", "2027-01-10", id="T2", cari="C2", yol="nakit", tutar=10000, fatura="F2"),       # bağ, L1 altında yazıldı
    o("evrak_karsiliksiz", "2027-01-15", id="KS1", evrak="CK1"),                                  # L1 altında yazıldı
    o("evrak_karsiliksiz", "2027-01-15", id="KS3", evrak="CK3"),                                  # L1 altında yazıldı
    R("g1a", "gecikmis", cari="C1", tarih="2027-02-01"), R("ak1a", "acik_kalemler", cari="C1", tarih="2027-02-01"),
    R("g3a", "gecikmis", cari="C3", tarih="2027-02-01"), R("ak3a", "acik_kalemler", cari="C3", tarih="2027-02-01"),
    R("g2a", "gecikmis", cari="C2", tarih="2027-02-01"), R("ak2a", "acik_kalemler", cari="C2", tarih="2027-02-01"),
    R("not2a", "kilit_bag_notu", cari="C2", tarih="2027-02-01"),
    o("donem_kilitle", tarih="2026-12-31"),                                                       # kilit P1 / P2 günlerini kapsayacak biçimde ilerler
    R("g1b", "gecikmis", cari="C1", tarih="2027-02-01"), R("g3b", "gecikmis", cari="C3", tarih="2027-02-01"),
    R("g2b", "gecikmis", cari="C2", tarih="2027-02-01"), R("not2b", "kilit_bag_notu", cari="C2", tarih="2027-02-01"),
    o("donem_kilitle", tarih="2027-01-31"),                                                       # karşılıksız ve bağ günlerini de kapsar
    R("g1c", "gecikmis", cari="C1", tarih="2027-02-01"), R("ak1c", "acik_kalemler", cari="C1", tarih="2027-02-01"),
    R("g3c", "gecikmis", cari="C3", tarih="2027-02-01"), R("ak3c", "acik_kalemler", cari="C3", tarih="2027-02-01"),
    R("g2c", "gecikmis", cari="C2", tarih="2027-02-01"), R("ak2c", "acik_kalemler", cari="C2", tarih="2027-02-01"),
    MZ("mz", "2026-11-01", "2027-02-28"),
], {"A": {
    # C1: KS1 yazılırken kilit 30.11; çek 20.12'de alındı (> kilit) → S8: P1 geri alınır, F1 kendi vadesiyle (31.03) açık → 01.02'de 0.
    # Kilit 31.12'ye (çeki kapsayacak) ve 31.01'e ilerletilse de karar DEĞİŞMEZ (S19 A). (Güncel kilitle okunsaydı 31.12 kilidinde S11 → 10000.)
    "g1a/gecikmis": 0, "g1b/gecikmis": 0, "g1c/gecikmis": 0,
    "ak1a": [{"k": "fatura:F1", "tur": "fatura", "kalan": 10000, "vade": "2027-03-31", "tarih": "2026-11-01"}],
    "ak1c": [{"k": "fatura:F1", "tur": "fatura", "kalan": 10000, "vade": "2027-03-31", "tarih": "2026-11-01"}],
    # C3: KS3 yazılırken kilit 30.11 ve çek 10.11'de (≤ kilit) → S11: F3 kapalı, KS3 10000 ayrı borç (vade 15.01) → 10000. Kilit 31.01'e (karşılıksızı da
    # kapsayacak) ilerletilse de S11 kalır. (Güncel kilitle okunsaydı 31.01 kilidinde S8 → F3 31.03 vadesiyle → 0.)
    "g3a/gecikmis": 10000, "g3b/gecikmis": 10000, "g3c/gecikmis": 10000,
    "ak3a": [{"k": "karsiliksiz:KS3", "tur": "karsiliksiz", "kalan": 10000, "vade": "2027-01-15", "tarih": "2027-01-15"}],
    "ak3c": [{"k": "karsiliksiz:KS3", "tur": "karsiliksiz", "kalan": 10000, "vade": "2027-01-15", "tarih": "2027-01-15"}],
    # C2 (R3, README Y12): T2 yazılırken kilit 30.11; P2'nin F2'yi kapatışı 20.12'de (> kilit) → karar (2): T2 F2'yi kapatır, P2 serbest kalır ve KENDİ
    # gününde (20.12) F4'ü kapatır; F5 (vade 05.01) açık → 10000; kilit notu yok. Kilit 31.12'ye ilerlese de değişmez. (Güncel kilitle okunsaydı 31.12
    # kilidinde R3: P2 F2'de kalır, T2 bağsız 10.01'de F5'i kapatır, F4 (31.03) açık → 0 + kilit notu.)
    # bakım 21 — kb2-6 = B + BAŞ MİMAR KARARI 12.12 (README İ21-6; ELLE, model değişmeden önce yorumdaki "güncel kilitle okunsaydı" hesabı): T2 Kapatılacak Fatura bağı →
    # GÜNCEL kilit. 31.12 kilidi P2'nin F2 kapanışını (20.12) kapsar, T2'nin gününü (10.01) kapsamaz → karar (3): P2 F2'de kalır, T2 bağsız gibi 10.01'de S2 sırasıyla F5'i
    # (vade 05.01) kapatır, F4 (31.03) açık → g2b 0 + kilit notu (T2 → F2 10000, 10.01). 31.01 kilidi T2'nin gününü de kapsar → bağ kilitli dönemin içinde, karar (2) → g2c 10000
    # (eski ile aynı). Ders 59: yazılış kilidinde kalan kod g2b 10000 / not2b [] verir.
    # bakım 25 — S-T4-1-K-İ = A (README İ25-1; ELLE): kilit yalnız İLERİ alındı (30.11 → 31.12 → 31.01). T2'nin gününden (10.01) önceki SON kilit günü 31.12; 31.01 kilidi T2'yi de
    # kapsasa da sınır 31.12 kalır → P2 F2'de kalır, T2 bağsız gibi F5'i (vade 05.01) kapatır, F4 (vade 31.03) açık → g2c 0. Eski satırlar (İ21-6 "kapsayınca karar (2)"):
    # "g2a/gecikmis": 10000, "g2b/gecikmis": 0, "g2c/gecikmis": 10000,
    # "ak2c": [{"k": "fatura:F5", "tur": "fatura", "kalan": 10000, "vade": "2027-01-05", "tarih": "2027-01-05"}],
    # Ders 59: güncel kilide bakan kod g2c 10000 verir.
    "g2a/gecikmis": 10000, "g2b/gecikmis": 0, "g2c/gecikmis": 0,
    "ak2a": [{"k": "fatura:F5", "tur": "fatura", "kalan": 10000, "vade": "2027-01-05", "tarih": "2027-01-05"}],
    "ak2c": [{"k": "fatura:F4", "tur": "fatura", "kalan": 10000, "vade": "2027-03-31", "tarih": "2026-12-05"}],
    "not2a": [], "not2b": [{"kaynak": "T2", "hedef": "fatura:F2", "tutar": 10000, "tarih": "2027-01-10"}],
    # bakiyeler kilitten bağımsız (kuyruk kuralı; yevmiye aynı)
    "mz/satirlar/120|C1/bakiye": 10000, "mz/satirlar/120|C3/bakiye": 10000, "mz/satirlar/120|C2/bakiye": 10000,
    "mz/satirlar/100/bakiye": 20000, "mz/satirlar/101.01/bakiye": 0,
}}, aciklama="S19: S11 / R3 kararı karşılıksızın (bağın) yazıldığı andaki kilide göre bir kez verilir; kilit sonradan ilerletilirse değişmez.")

# ------------------------------------------------------------------------------------------------ S68
S("s68-s14-supheli-caride-bagli-cek", ["S14", "K3", "§3.11b/2 (b)", "karar (2)", "J-01", "J-04", "J-06", "K6", "M13"], [
    o("satis_faturasi", "2026-03-01", id="F1", cari="C1", M=10000, K=0, vade="2026-03-31"),
    o("satis_faturasi", "2026-03-01", id="F4", cari="C3", M=10000, K=0, vade="2026-03-31"),
    o("satis_faturasi", "2026-03-01", id="F6", cari="C2", M=6000, K=0, vade="2026-03-31"),
    o("satis_faturasi", "2026-03-02", id="F5", cari="C3", M=10000, K=0, vade="2026-04-15"),
    o("satis_faturasi", "2026-03-02", id="F7", cari="C2", M=3000, K=0, vade="2026-04-05"),
    o("satis_faturasi", "2026-03-03", id="F8", cari="C2", M=2000, K=0, vade="2026-04-10"),
    o("satis_faturasi", "2026-03-05", id="F2", cari="C1", M=8000, K=0, vade="2026-04-30"),
    # C2: üç kayıt (SC → F6, SD → F7, SG → F8); SD Şüpheliden Çıkar ile döner
    o("supheliye_al", "2026-04-01", id="SC", cari="C2", tutar=6000),
    o("supheliye_al", "2026-04-05", id="SD", cari="C2", tutar=3000),
    o("supheliye_al", "2026-04-06", id="SG", cari="C2", tutar=2000),
    o("supheliden_cikar", "2026-04-10", cari="C2", kayit="SD"),
    o("tahsilat", "2026-04-20", id="P4", cari="C2", yol="cek", evrak="CK4", tutar=3000, fatura="F7"),
    o("tahsilat", "2026-04-22", id="P5", cari="C2", yol="senet", evrak="SN5", tutar=2000, fatura="F8"),
    # C1: SA → F1; karşılık; kayıttan SONRA kesilen F3
    o("supheliye_al", "2026-05-01", id="SA", cari="C1", tutar=10000),
    # C3: SB 15000 → F4 10000 + F5'in 5000'i (F5 kısmen aktarıldı)
    o("supheliye_al", "2026-05-01", id="SB", cari="C3", tutar=15000),
    o("karsilik_ayir", "2026-05-02", cari="C1", tutar=4000, kayit="SA"),
    o("satis_faturasi", "2026-05-10", id="F3", cari="C1", M=5000, K=0, vade="2026-06-30"),
    o("tahsilat", "2026-05-15", id="P2", cari="C1", yol="senet", evrak="SN2", tutar=5000, fatura="F3"),
    o("tahsilat", "2026-05-16", id="P1", cari="C1", yol="cek", evrak="CK1", tutar=10000, fatura="F1"),
    o("tahsilat", "2026-05-20", id="P3", cari="C3", yol="cek", evrak="CK3", tutar=10000, fatura="F5"),
    R("g1", "gecikmis", cari="C1", tarih="2026-06-01"), R("g3", "gecikmis", cari="C3", tarih="2026-06-01"),
    R("g2", "gecikmis", cari="C2", tarih="2026-05-01"),
    R("sk1", "supheli_kayitlari", cari="C1"), R("sk2", "supheli_kayitlari", cari="C2"), R("sk3", "supheli_kayitlari", cari="C3"),
    R("hat", "hatirlatma", tarih="2026-06-01"),
    R("yevP1", "yevmiye", bas="2026-05-16", son="2026-05-16"),
    MZ("mz", "2026-03-01", "2026-06-30"),
], {"A": {
    # S14 A: bağlı çek / senet bağlı faturanın DURDUĞU hesaptan düşer. Eski kâhin (bağlı tahsilat her zaman 120, sınırıyla) P1, P3, P5'i
    # SUPHELI_NORMAL_ASIM ile reddederdi; S14'te yalnız 120'ye kalan kısım sınıra girer → red yok.
    "redler": [],
    # C1: F1 SA ile şüpheliye aktarıldı → P1 A 128 10000 (SA); SA kalanı 0 → karşılık 4000 644'e (K6). F3 kayıttan SONRA kesildi → P2 A 120 5000.
    # 120 = 10000 + 8000 + 5000 − 10000 (J-01) − 5000 (P2) = 8000 (F2); 128 0; 129 0. Gecikmiş 01.06: F2 (vade 30.04) 8000; şüpheli 0
    "mz/satirlar/120|C1/bakiye": 8000, "mz/satirlar/128|C1/bakiye": 0, "mz/satirlar/129|C1/bakiye": 0,
    "mz/satirlar/644/bakiye": -4000, "mz/satirlar/654/bakiye": 4000,
    "g1/gecikmis": 8000, "g1/supheli": 0, "g1/kahin_susuyor": 0,
    "sk1/0/id": "SA", "sk1/0/kalan": 0, "sk1/0/karsilik": 0,
    "yevP1/0/kaynak": "P1", "yevP1/0/satirlar/0/h": "101.01", "yevP1/0/satirlar/0/b": 10000, "yevP1/0/satirlar/1/h": "128",
    "yevP1/0/satirlar/1/c": "C1", "yevP1/0/satirlar/1/a": 10000, "yevP1/1/tur": "karsilik_cozulme", "yevP1/1/satirlar/1/h": "644",
    # C3: F5 kısmen aktarıldı (5000 128'de, 5000 120'de); çek F5'in iki kısmının toplamı kadar (10000) → tek okuma: A 128 5000 (SB) + A 120 5000.
    # 120 = 20000 − 15000 − 5000 = 0; 128 = 15000 − 5000 = 10000 (F4). Sınır: normal kısım 5000 = 120 bakiyesi 5000 → red yok
    "mz/satirlar/120|C3/bakiye": 0, "mz/satirlar/128|C3/bakiye": 10000,
    "g3/gecikmis": 0, "g3/supheli": 10000, "g3/kahin_susuyor": 0, "sk3/0/kalan": 10000,
    # C2: SD Şüpheliden Çıkar ile döndü → F7 120'de → P4 A 120 3000 (açık kayıt SC, SG olsa da). F8 SG'de → P5 A 128 2000 SG'den (en eski açık kayıt
    # SC'den DEĞİL). 120 = 11000 − 11000 + 3000 − 3000 = 0; 128 = 11000 − 3000 − 2000 = 6000 (SC: F6)
    "mz/satirlar/120|C2/bakiye": 0, "mz/satirlar/128|C2/bakiye": 6000,
    "g2/gecikmis": 0, "g2/supheli": 6000,
    "sk2/0/id": "SC", "sk2/0/kalan": 6000, "sk2/1/id": "SD", "sk2/1/kalan": 0, "sk2/2/id": "SG", "sk2/2/kalan": 0,
    # hatırlatma (S7 A): C1'in açık şüpheli kaydı yok → otomatik 8000; C2, C3 etiketli, şüphesiz gecikmiş yok
    "hat/otomatik": {"C1": 8000}, "hat/supheli_etiketli": ["C2", "C3"], "hat/elle": {},
    # evrak portföyü: CK1 10000 + CK4 3000 + CK3 10000; senet SN2 5000 + SN5 2000
    "mz/satirlar/101.01/bakiye": 23000, "mz/satirlar/121.01/bakiye": 7000, "mz/satirlar/600/bakiye": -54000,
}}, aciklama="S14: şüpheli alacaklı caride faturaya bağlı çek / senet bağlı faturanın durduğu hesaptan düşer (aktarılmış 128 — o kalemin kaydından; "
             "sonradan kesilmiş ya da Şüpheliden Çıkar ile dönmüş 120); sınır yalnız normal kısma.")

# ------------------------------------------------------------------------------------------------ S69
S("s69-s15-kartli-fatura-iptal", ["S15", "S5", "EK-2B 35", "F-15", "G-7", "karar (1)", "H-01", "H-04"], [
    o("satis_faturasi", "2026-01-05", id="F0", cari="C1", M=4000, K=0, vade="2026-01-31"),
    o("satis_faturasi", "2026-01-10", id="F1", cari="C1", M=12000, K=0),
    o("tahsilat", "2026-01-10", id="P0", cari="C1", yol="havale", banka="B1", tutar=3000, fatura="F1", fatura_odemesi=True),   # formdaki peşin
    o("taksit_karti", "2026-01-10", id="TK1", cari="C1", kaynak="fatura", fatura="F1", toplam=9000,
      taksitler=[{"vade": "2026-02-10", "tutar": 3000}, {"vade": "2026-03-10", "tutar": 3000}, {"vade": "2026-04-10", "tutar": 3000}]),
    o("satis_faturasi", "2026-01-20", id="F2", cari="C3", M=6000, K=0),
    o("taksit_karti", "2026-01-20", id="TK2", cari="C3", kaynak="fatura", fatura="F2", toplam=6000,
      taksitler=[{"vade": "2026-02-20", "tutar": 3000}, {"vade": "2026-03-20", "tutar": 3000}]),
    o("tahsilat", "2026-02-10", id="P1", cari="C1", yol="havale", banka="B1", tutar=3000, taksit_karti="TK1"),
    o("tahsilat", "2026-02-20", id="P3", cari="C3", yol="havale", banka="B1", tutar=3000, taksit_karti="TK2"),
    o("tahsilat", "2026-03-12", id="P2", cari="C1", yol="havale", banka="B1", tutar=1000, taksit_karti="TK1"),   # kısmi
    R("g1a", "gecikmis", cari="C1", tarih="2026-03-15"), R("kt1a", "kartlar", cari="C1", tarih="2026-03-15"),
    o("iptal", "2026-03-16", kaynak="F1"),
    R("g1b", "gecikmis", cari="C1", tarih="2026-03-16"), R("ak1b", "acik_kalemler", cari="C1", tarih="2026-03-16"),
    R("kt1b", "kartlar", cari="C1", tarih="2026-03-16"), R("af1b", "acik_faturalar", cari="C1", tarih="2026-03-16"),
    o("donem_kilitle", tarih="2026-02-28"),
    o("iptal", "2026-03-16", kaynak="F2"),                                                  # kilitli dönemdeki fatura → red
    R("g3", "gecikmis", cari="C3", tarih="2026-03-21"), R("kt3", "kartlar", cari="C3", tarih="2026-03-21"),
    R("durum_F1", "kaynak_durumu", kaynak="F1"), R("durum_F2", "kaynak_durumu", kaynak="F2"),
    MZ("mz", "2026-01-01", "2026-04-30"),
], {"A": {
    # iptalden önce (15.03): F0 4000 (vade 31.01) + 2. taksitin kalanı 2000 (vade 10.03) → 6000
    "g1a/gecikmis": 6000,
    "kt1a": {"TK1": {"kapali": False, "taksitler": [{"vade": "2026-02-10", "tutar": 3000, "kalan": 0},
                                                    {"vade": "2026-03-10", "tutar": 3000, "kalan": 2000},
                                                    {"vade": "2026-04-10", "tutar": 3000, "kalan": 3000}]}},
    # S15 A: iptal KABUL; formdaki peşin P0 faturayla düşer (S5); kart kapanır; P1 (10.02, 3000) ve P2 (12.03, 1000) carinin bağsız alacağı olur ve
    # KENDİ günlerinde açık borcu (F0 4000, vade 31.01) kapatır (karar (1)) → açık kalem yok, gecikmiş 0, bakiye 0
    "redler": ["KILITLI_DONEM"], "durum_F1": "iptal",
    "g1b/gecikmis": 0, "ak1b": [], "af1b": [], "kt1b": {"TK1": {"kapali": True, "taksitler": []}},
    "mz/satirlar/120|C1/bakiye": 0,
    # C3: kilitli dönemdeki fatura iptal edilemez (F-15 / G-7) → kart sürer; 2. taksit (20.03) 3000 gecikmiş
    "durum_F2": "aktif", "g3/gecikmis": 3000, "mz/satirlar/120|C3/bakiye": 3000,
    "kt3": {"TK2": {"kapali": False, "taksitler": [{"vade": "2026-02-20", "tutar": 3000, "kalan": 0},
                                                   {"vade": "2026-03-20", "tutar": 3000, "kalan": 3000}]}},
    # banka: P1 3000 + P2 1000 + P3 3000 (P0 faturayla düştü); gelir yalnız F0 + F2
    "mz/satirlar/102.B1/bakiye": 7000, "mz/satirlar/600/bakiye": -10000,
}}, aciklama="S15: taksit kartında tahsilatı olan faturanın İptal Et'i kabul; kart kapanır, kart tahsilatları carinin bağsız alacağı (avans) olur; kilitli dönemde iptal yok.")

# ------------------------------------------------------------------------------------------------ S70
S("s70-s20-silinenlerden-geri-yukle-kasa", ["S20", "S12", "G-7", "R-04", "M-01", "EK-2B 33", "EK-2 §4 (8)"], [
    o("kasa_giris", "2026-01-10", id="KG1", tutar=1000),                  # açılış yokken: kabul
    o("kasa_cikis", "2026-01-12", id="KC1", tutar=200),
    o("sil", kaynak="KG1"), o("sil", kaynak="KC1"),
    o("kasa_acilis", "2026-01-15", id="KA", tutar=10000),                 # Kasa'da etkin hareket yok → kabul
    o("geri_yukle", kaynak="KG1"),                                        # S20: aynen geri gelir (10.01 < açılış 15.01)
    R("mu1", "mutabakat_uyarilari", tarih="2026-01-31"),
    o("kasa_giris", "2026-01-11", tutar=500),                             # YENİ kayıt → red KASA_ACILIS_ONCE
    o("geri_yukle", kaynak="KC1"),
    o("kasa_giris", "2026-01-15", id="KG2", tutar=700),                   # açılış günü → kabul
    o("duzenle", kaynak="KA", degisiklik={"tarih": "2026-01-16"}),        # R8: ilk Kasa hareketi (geri yüklenen KG1) 10.01 → red KASA_ACILIS_SONRA
    R("mu2", "mutabakat_uyarilari", tarih="2026-01-31"),
    MZ("mz", "2026-01-01", "2026-01-31"),
    R("mod14", "moduller", tarih="2026-01-14"), R("mod15", "moduller", tarih="2026-01-15"),
    R("durum_KG1", "kaynak_durumu", kaynak="KG1"),
], {"A": {
    "redler": ["KASA_ACILIS_ONCE", "KASA_ACILIS_SONRA"],
    "mu1": [{"kod": "KASA_ACILIS_ONCESI_HAREKET", "kaynak": "KG1", "tarih": "2026-01-10", "acilis": "2026-01-15"}],
    "mu2": [{"kod": "KASA_ACILIS_ONCESI_HAREKET", "kaynak": "KG1", "tarih": "2026-01-10", "acilis": "2026-01-15"},
            {"kod": "KASA_ACILIS_ONCESI_HAREKET", "kaynak": "KC1", "tarih": "2026-01-12", "acilis": "2026-01-15"}],
    # Kasa = 1000 − 200 + 10000 + 700 = 11500 (500'lük yeni giriş yok); 649.90 = 1000 + 700; 770.90 = 200
    "mz/satirlar/100/bakiye": 11500, "mz/satirlar/649.90/bakiye": -1700, "mz/satirlar/770.90/bakiye": 200, "mz/satirlar/519/bakiye": -10000,
    "mod14/kasa": 800, "mod15/kasa": 11500, "durum_KG1": "aktif",
    # değişmez kasa_acilis_ilk: geri yüklenen kayıt hata DEĞİL (uyarı) — her senaryoda koşan değişmez denetimi temiz olmalı (README Y17)
}}, aciklama="S20: Silinenler'den geri yüklenen, Kasa açılışından önce tarihli Kasa hareketi aynen gelir (G-7); S12 yalnız yeni kayıtta; Mutabakat Testi uyarı verir.")

# ------------------------------------------------------------------------------------------------ S71
S("s71-s20-yedekten-eski-veri-kasa", ["S20", "S12", "G-7", "M-01", "EK-2B 33"], [
    # geri yüklenen yedekteki (eski sürümün yazdığı) kayıtlar: açılış 01.02, ondan önce tarihli iki Kasa hareketi
    o("kasa_acilis", "2026-02-01", id="KA", tutar=10000, yedekten=True),
    o("kasa_giris", "2026-01-20", id="KY", tutar=300, yedekten=True),
    o("tahsilat", "2026-01-25", id="PY", cari="C1", yol="nakit", tutar=500, yedekten=True),
    o("kasa_giris", "2026-01-26", tutar=400),                             # YENİ kayıt → red KASA_ACILIS_ONCE
    o("kasa_giris", "2026-02-01", id="KG3", tutar=100),                   # açılış günü → kabul
    o("duzenle", kaynak="KA", degisiklik={"tarih": "2026-02-02"}),        # R8 → red KASA_ACILIS_SONRA
    R("mu1", "mutabakat_uyarilari", tarih="2026-02-28"),
    MZ("mz", "2026-01-01", "2026-02-28"), R("mod31", "moduller", tarih="2026-01-31"),
    o("duzenle", kaynak="KA", degisiklik={"tarih": "2026-01-19"}),        # öne alma serbest → uyarı kalkar
    R("mu2", "mutabakat_uyarilari", tarih="2026-02-28"), R("mod31b", "moduller", tarih="2026-01-31"),
    R("yev", "yevmiye", bas="2026-01-19", son="2026-01-19"),
], {"A": {
    "redler": ["KASA_ACILIS_ONCE", "KASA_ACILIS_SONRA"],
    "mu1": [{"kod": "KASA_ACILIS_ONCESI_HAREKET", "kaynak": "KY", "tarih": "2026-01-20", "acilis": "2026-02-01"},
            {"kod": "KASA_ACILIS_ONCESI_HAREKET", "kaynak": "PY", "tarih": "2026-01-25", "acilis": "2026-02-01"}],
    # Kasa = 10000 + 300 + 500 + 100 = 10900; cari C1 −500; 649.90 = 300 + 100
    "mz/satirlar/100/bakiye": 10900, "mz/satirlar/120|C1/bakiye": -500, "mz/satirlar/649.90/bakiye": -400, "mz/satirlar/519/bakiye": -10000,
    "mod31/kasa": 800, "mod31/cari|C1": -500,
    "mu2": [], "mod31b/kasa": 10800,
    "yev/0/kaynak": "KA", "yev/0/sinif": 0, "yev/0/satirlar/0/h": "100", "yev/0/satirlar/0/b": 10000,
}}, aciklama="S20: yedekten geri yüklenen eski sürüm verisindeki açılış öncesi Kasa hareketi aynen; yeni kayda S12; açılışı öne almak uyarıyı kaldırır.")

# ------------------------------------------------------------------------------------------------ S72
S("s72-s21-pos-valor-resmi-tatil", ["S21", "2429", "D-01", "D-04", "T-03", "KG-6", "N-11"], [
    # 23 Nisan 2026 Perşembe (resmî tatil) → valör 24 Nisan Cuma; tatil günü yapılan POS iadesi "valörden önce" (108'den)
    o("satis_faturasi", "2026-04-22", id="F1", cari="C1", M=50000, K=0),
    o("tahsilat", "2026-04-22", id="P1", cari="C1", yol="pos", pos="POS1", tutar=50000, komisyon=1000, valor="2026-04-23"),
    o("satis_iade_faturasi", "2026-04-23", id="I1", cari="C1", M=10000, K=0, asil_fatura="F1"),
    o("pos_iade", "2026-04-23", tahsilat="P1", cari="C1", tutar=10000),
    R("mod0423", "moduller", tarih="2026-04-23"), R("mod0424", "moduller", tarih="2026-04-24"),
    R("yev0424", "yevmiye", bas="2026-04-24", son="2026-04-24"),
    # 1 Mayıs 2026 Cuma (tatil) + hafta sonu → 4 Mayıs Pazartesi
    o("satis_faturasi", "2026-04-30", id="F2", cari="C3", M=30000, K=0),
    o("tahsilat", "2026-04-30", id="P2", cari="C3", yol="pos", pos="POS1", tutar=30000, komisyon=600, valor="2026-05-01"),
    R("mod0503", "moduller", tarih="2026-05-03"), R("mod0504", "moduller", tarih="2026-05-04"),
    # 29 Ekim 2026 Perşembe → 30 Ekim Cuma (çekim günü 28 Ekim yarım gün; kaydırma yolu ona değmez)
    o("satis_faturasi", "2026-10-28", id="F4", cari="C3", M=10000, K=0),
    o("tahsilat", "2026-10-28", id="P4", cari="C3", yol="pos", pos="POS1", tutar=10000, komisyon=200, valor="2026-10-29"),
    R("mod1029", "moduller", tarih="2026-10-29"), R("mod1030", "moduller", tarih="2026-10-30"),
    # 1 Ocak 2027 Cuma → 4 Ocak Pazartesi; K'den sonraya kalan bekleyen POS devirde açılır (N-11)
    o("satis_faturasi", "2026-12-30", id="F3", cari="C1", M=20000, K=0),
    o("tahsilat", "2026-12-30", id="P3", cari="C1", yol="pos", pos="POS1", tutar=20000, komisyon=400, valor="2027-01-01"),
    MZ("mz", "2026-01-01", "2026-12-31"),
    o("devir", K="2026-12-31", ad="devir"),
    R("mod0103", "moduller", tarih="2027-01-03"), R("mod0104", "moduller", tarih="2027-01-04"),
], {"A": {
    # 23.04: valör henüz olmadı → POS bekleyen 50000 − 1000 (KG-6 komisyon çekim günü) − 10000 (iade 108'den) = 39000; banka 0
    "mod0423/pos|POS1": 39000, "mod0423/banka|B1": 0,
    # 24.04: 108 → 102 net 39000 (D-01, etkin valör günü)
    "mod0424/pos|POS1": 0, "mod0424/banka|B1": 39000,
    "yev0424/0/kaynak": "P1", "yev0424/0/tur": "pos_valor", "yev0424/0/satirlar/0/h": "102.B1", "yev0424/0/satirlar/0/b": 39000,
    # 03.05 Pazar: P2 bekliyor 30000 − 600; 04.05: bankada
    "mod0503/pos|POS1": 29400, "mod0503/banka|B1": 39000, "mod0504/pos|POS1": 0, "mod0504/banka|B1": 68400,
    "mod1029/pos|POS1": 9800, "mod1029/banka|B1": 68400, "mod1030/pos|POS1": 0, "mod1030/banka|B1": 78200,
    # K (31.12): P3 bekliyor 20000 − 400 = 19600; komisyon toplamı 1000 + 600 + 200 + 400
    "mz/satirlar/102.B1/bakiye": 78200, "mz/satirlar/108.POS1/bakiye": 19600, "mz/satirlar/653/bakiye": 2200,
    "mz/satirlar/120|C1/bakiye": 0, "mz/satirlar/120|C3/bakiye": 0, "mz/satirlar/610/bakiye": 10000, "mz/satirlar/600/bakiye": -110000,
    "devir/yeni_acilis/108.POS1": 19600, "devir/yeni_acilis/102.B1": 78200,
    # yeni yıl: 03.01 Pazar hâlâ bekliyor; 04.01'de bankada
    "mod0103/pos|POS1": 19600, "mod0103/banka|B1": 78200, "mod0104/pos|POS1": 0, "mod0104/banka|B1": 97800,
}}, aciklama="S21: POS valörü resmî tatile düşerse bir sonraki iş gününe kayar (tatil + hafta sonu zinciri, yıl dönümü); iade ve devir etkin valöre göre.")

# ================================================================================================ kâhin bakımı 5 (README Z1–Z12)
# Beklenenler model DEĞİŞTİRİLMEDEN ÖNCE elle yazıldı (kullanıcı kararı 06.11 06:26 UTC S24–S27 = A); hesaplar yorum satırlarında.

# ------------------------------------------------------------------------------------------------ S73
S("s73-s24-devir-k-kilidi", ["S24", "S19", "S11", "S8", "karar (2)", "karar (3)", "G2", "EK-1 M1c", "M2"], [
    o("satis_faturasi", "2026-11-01", id="F1", cari="C1", M=10000, K=0, vade="2027-03-31"),
    o("satis_faturasi", "2026-11-03", id="F2", cari="C2", M=10000, K=0, vade="2026-11-30"),
    o("donem_kilitle", tarih="2026-11-30"),                                                       # L1
    o("satis_faturasi", "2026-12-05", id="F4", cari="C2", M=10000, K=0, vade="2027-03-31"),
    o("satis_faturasi", "2026-12-06", id="F3", cari="C3", M=10000, K=0, vade="2027-03-31"),
    # iş listesi C'deki S24 örneği (C1): 01.11 fatura 10.000 vade 31.03 · kilit 30.11 · 20.12 çek · 15.01 karşılıksız · 20.01 devir
    o("tahsilat", "2026-12-20", id="P1", cari="C1", yol="cek", evrak="CK1", tutar=10000, fatura="F1"),
    o("tahsilat", "2026-12-20", id="P2", cari="C2", yol="nakit", tutar=10000),                   # bağsız: o gün F2'yi kapatır (vade 30.11 önce)
    o("tahsilat", "2026-12-20", id="P3", cari="C3", yol="cek", evrak="CK3", tutar=10000, fatura="F3"),
    o("satis_faturasi", "2027-01-05", id="F5", cari="C2", M=10000, K=0),                         # vadesiz → vade 05.01
    o("tahsilat", "2027-01-10", id="T2", cari="C2", yol="nakit", tutar=10000, fatura="F2"),       # bağ — L1 altında, devirden önce yazıldı
    o("evrak_karsiliksiz", "2027-01-15", id="KS1", evrak="CK1"),                                  # karşılıksız — L1 altında, devirden önce yazıldı
    R("g1a", "gecikmis", cari="C1", tarih="2027-01-16"), R("g1a2", "gecikmis", cari="C1", tarih="2027-03-31"),
    R("g1a3", "gecikmis", cari="C1", tarih="2027-04-01"), R("ak1a", "acik_kalemler", cari="C1", tarih="2027-01-16"),
    R("g2a", "gecikmis", cari="C2", tarih="2027-02-01"), R("ak2a", "acik_kalemler", cari="C2", tarih="2027-02-01"),
    R("not2a", "kilit_bag_notu", cari="C2", tarih="2027-02-01"),
    o("donem_kilitle", tarih="2026-12-31"),                                                       # kilit devirden önce K'ye gelir
    o("evrak_karsiliksiz", "2027-01-15", id="KS3", evrak="CK3"),                                  # K kilidi altında yazıldı (Z1: listede yok)
    R("g1b", "gecikmis", cari="C1", tarih="2027-01-16"), R("g2b", "gecikmis", cari="C2", tarih="2027-02-01"),
    R("g3a", "gecikmis", cari="C3", tarih="2027-01-16"), R("ak3a", "acik_kalemler", cari="C3", tarih="2027-01-16"),
    R("hat_b", "hatirlatma", tarih="2027-01-16"),
    o("devir", K="2026-12-31", bugun="2027-01-20", ad="devir"),
    R("g1d", "gecikmis", cari="C1", tarih="2027-01-16"), R("g1d2", "gecikmis", cari="C1", tarih="2027-03-31"),
    R("g1d3", "gecikmis", cari="C1", tarih="2027-04-01"), R("ak1d", "acik_kalemler", cari="C1", tarih="2027-01-16"),
    R("af1d", "acik_faturalar", cari="C1", tarih="2027-01-16"),
    R("g2d", "gecikmis", cari="C2", tarih="2027-02-01"), R("ak2d", "acik_kalemler", cari="C2", tarih="2027-02-01"),
    R("not2d", "kilit_bag_notu", cari="C2", tarih="2027-02-01"),
    R("g3d", "gecikmis", cari="C3", tarih="2027-01-16"), R("ak3d", "acik_kalemler", cari="C3", tarih="2027-01-16"),
    R("hat_d", "hatirlatma", tarih="2027-01-16"),
    MZ("mzd", "2027-01-01", "2027-02-28"),
], {"A": {
    # DEVİRDEN ÖNCE (canlı; S19 A — yazılış kilidi): KS1 yazılırken kilit 30.11, CK1 20.12'de alındı (> kilit) → S8: P1 geri alınır, F1 kendi vadesiyle (31.03) açık.
    # 16.01 ve 31.03'te gecikmiş 0 (vade bugün gecikmiş değil, M1f), 01.04'te 10000
    "g1a/gecikmis": 0, "g1a2/gecikmis": 0, "g1a3/gecikmis": 10000,
    "ak1a": [{"k": "fatura:F1", "tur": "fatura", "kalan": 10000, "vade": "2027-03-31", "tarih": "2026-11-01"}],
    # C2: T2 yazılırken kilit 30.11; P2'nin F2'yi kapatışı 20.12 (> kilit) → karar (2): T2 F2'yi kapatır, P2 serbest kalır ve kendi gününde (20.12) F4'ü kapatır;
    # F5 (vade 05.01) açık → 01.02'de 10000; kilit notu yok
    "g2a/gecikmis": 10000,
    "ak2a": [{"k": "fatura:F5", "tur": "fatura", "kalan": 10000, "vade": "2027-01-05", "tarih": "2027-01-05"}],
    "not2a": [],
    # kilit 31.12'ye ilerledi: S19 — KS1'in kararı değişmez (yazılış kilidi 30.11). bakım 21 — kb2-6 = B (README İ21-6; ELLE): T2 Kapatılacak Fatura bağı GÜNCEL kilitle
    # (31.12 P2'nin 20.12 kapanışını kapsar, T2'nin 10.01'ini kapsamaz) → karar (3): P2 F2'de kalır, T2 10.01'de F5'i kapatır, F4 (31.03) açık → 01.02'de 0 (devirden sonraki
    # g2d ile AYNI sayı); hatırlatmadan C2 çıkar. Ders 59: yazılış kilidinde kalan kod g2b 10000 ve hat_b C2 10000 verir.
    "g1b/gecikmis": 0, "g2b/gecikmis": 0,
    # C3: KS3 K kilidi altında yazıldı, CK3 20.12 ≤ 31.12 → S11: F3 kapalı, KS3 10000 ayrı borç (vade 15.01) → 16.01'de 10000
    "g3a/gecikmis": 10000,
    "ak3a": [{"k": "karsiliksiz:KS3", "tur": "karsiliksiz", "kalan": 10000, "vade": "2027-01-15", "tarih": "2027-01-15"}],
    "hat_b/otomatik": {"C3": 10000}, "hat_b/supheli_etiketli": [], "hat_b/elle": {},
    # DEVİR (S24 A, README Z1–Z3): KS1 ve T2 devirden önce, kilit K'den gerideyken yazıldı → Devir Raporu listeler; KS3 K kilidiyle yazıldı → listede yok
    "devir/s19_devir": ["KS1", "T2"],
    # DEVİRDEN SONRA (yeni yıl; S24 A): devir KS1'i K kilidiyle değerlendirir → CK1'in tahsilatı ≤ K → S11: F1 arşivde kapalı, KS1 TAM tutar ayrı borç (vade 15.01).
    # 16.01–31.03 arası gecikmiş 10000 (iş listesi C: "A'da 10.000, B'de 0"); 01.04'te de 10000. (S24 B: F1 açık taşınır, vade 31.03 → 16.01 ve 31.03'te 0.)
    "g1d/gecikmis": 10000, "g1d2/gecikmis": 10000, "g1d3/gecikmis": 10000,
    "ak1d": [{"k": "karsiliksiz:KS1", "tur": "karsiliksiz", "kalan": 10000, "vade": "2027-01-15", "tarih": "2027-01-15"}],
    "af1d": [],
    # C2: devir T2'yi K kilidiyle değerlendirir → P2'nin F2 kapanışı (20.12 ≤ K) geri alınmaz (karar (3); F2 arşivde kapalı, G2) → K'de F4 açık devreder (vade 31.03);
    # T2 bağsız gibi 10.01'de açık borçlara S2 sırasıyla: F5 (vade 05.01) F4'ten (31.03) önce → F5 kapanır; F4 açık → 01.02'de 0 (devirden önce 10000).
    # Hedef (F2) yeni yıl dosyasında yok → kilit notu yazılmaz
    "g2d/gecikmis": 0,
    "ak2d": [{"k": "fatura:F4", "tur": "fatura", "kalan": 10000, "vade": "2027-03-31", "tarih": "2026-12-05"}],
    "not2d": [],
    "g3d/gecikmis": 10000,
    "ak3d": [{"k": "karsiliksiz:KS3", "tur": "karsiliksiz", "kalan": 10000, "vade": "2027-01-15", "tarih": "2027-01-15"}],
    # hatırlatma devirle değişir: C1 girer (10000), C2 çıkar (F4 vadesi gelmedi)
    "hat_d/otomatik": {"C1": 10000, "C3": 10000}, "hat_d/supheli_etiketli": [], "hat_d/elle": {},
    # bakiyeler devirle değişmez: C1 0 + KS1 10000; C2 K'de 10000 (F4) + F5 − T2 = 10000; C3 0 + KS3 10000; evrak portföyü boş; Kasa P2 + T2 = 20000
    "mzd/satirlar/120|C1/bakiye": 10000, "mzd/satirlar/120|C2/bakiye": 10000, "mzd/satirlar/120|C3/bakiye": 10000,
    "mzd/satirlar/101.01/bakiye": 0, "mzd/satirlar/100/bakiye": 20000,
}}, aciklama="S24: Ocak'ta devirden önce, kilit K'den gerideyken yazılmış karşılıksız / bağ devirde K kilidiyle değerlendirilir; fatura kapalı, karşılıksız "
             "ayrı borç; Devir Raporu bu kayıtları listeler (devirden önce canlıda S19 aynen).")

# ------------------------------------------------------------------------------------------------ S74
S("s74-s25-ab-kismi-ve-fazla", ["S25 (a)", "S25 (b)", "S14", "K3", "karar (1)", "karar (2)", "J-01", "J-04", "K6", "M13", "§7.3"], [
    o("satis_faturasi", "2026-03-01", id="F11", cari="C1", M=10000, K=0, vade="2026-03-31"),
    o("satis_faturasi", "2026-03-01", id="F21", cari="C2", M=8000, K=0, vade="2026-03-31"),
    o("satis_faturasi", "2026-03-01", id="F31", cari="C3", M=10000, K=0, vade="2026-03-31"),
    o("satis_faturasi", "2026-03-02", id="F12", cari="C1", M=10000, K=0, vade="2026-04-15"),
    o("satis_faturasi", "2026-03-02", id="F32", cari="C3", M=4000, K=0, vade="2026-04-10"),
    o("satis_faturasi", "2026-03-03", id="F22", cari="C2", M=6000, K=0, vade="2026-04-30"),
    o("satis_faturasi", "2026-03-04", id="F23", cari="C2", M=5000, K=0, vade="2026-05-31"),
    # C1: SA 15000 → F11 10000 + F12'nin 5000'i (F12 kısmen aktarıldı: 5000 128'de, 5000 120'de)
    o("supheliye_al", "2026-05-01", id="SA", cari="C1", tutar=15000),
    # C2: SC 6000 → F21'in 6000'i (F21: 6000 128'de, 2000 120'de); F22, F23 120'de
    o("supheliye_al", "2026-05-01", id="SC", cari="C2", tutar=6000),
    # C3: SB 12000 → F31 10000 + F32'nin 2000'i; karşılık 6000
    o("supheliye_al", "2026-05-01", id="SB", cari="C3", tutar=12000),
    o("karsilik_ayir", "2026-05-02", cari="C3", tutar=6000, kayit="SB"),
    o("tahsilat", "2026-05-10", id="PA1", cari="C1", yol="cek", evrak="CK11", tutar=3000, fatura="F12"),    # (a) küçük: şüpheli kısımdan da küçük
    o("tahsilat", "2026-05-10", id="PC1", cari="C2", yol="cek", evrak="CK21", tutar=10000, fatura="F21"),   # (b) fazla 2000, başka açık fatura var
    o("tahsilat", "2026-05-10", id="PB1", cari="C3", yol="cek", evrak="CK31", tutar=4000, fatura="F32"),    # (a) iki kısmın tam toplamı
    o("tahsilat", "2026-05-15", id="PA2", cari="C1", yol="cek", evrak="CK12", tutar=4000, fatura="F12"),    # (a) ortanca: kalan şüpheli 2000 + 120'den 2000
    o("tahsilat", "2026-05-20", id="PB2", cari="C3", yol="cek", evrak="CK32", tutar=10000, fatura="F31"),   # bakım 12: 13000 → 10000 (fazla 3000 S181 ↔ S159 alanı — SUS)
    R("g1", "gecikmis", cari="C1", tarih="2026-06-01"), R("ak1", "acik_kalemler", cari="C1", tarih="2026-06-01"),
    R("g2", "gecikmis", cari="C2", tarih="2026-06-01"), R("ak2", "acik_kalemler", cari="C2", tarih="2026-06-01"),
    R("g3", "gecikmis", cari="C3", tarih="2026-06-01"), R("ak3", "acik_kalemler", cari="C3", tarih="2026-06-01"),
    R("sk1", "supheli_kayitlari", cari="C1"), R("sk2", "supheli_kayitlari", cari="C2"), R("sk3", "supheli_kayitlari", cari="C3"),
    R("hat", "hatirlatma", tarih="2026-06-01"),
    R("yevPB2", "yevmiye", bas="2026-05-20", son="2026-05-20"),
    MZ("mz", "2026-03-01", "2026-06-30"), BIL("bil", "2026-06-01"),
], {"A": {
    # S25 (a) A (README Z5): önce şüpheli kısım (128), kalan 120. Eski kâhin aynı sayıları verip "S14_KISMI" ile susuyordu; S25 (b) fazlası (Z6) avans → red yok.
    "redler": [],
    # C1: PA1 3000 < F12'nin şüpheli kısmı 5000 → A 128 3000 (SA); PA2 4000: kalan şüpheli 2000 → A 128 2000, A 120 2000 (F12'nin 120 kısmı 5000 → 3000).
    # 128 = 15000 − 3000 − 2000 = 10000 (F11); 120 = 20000 − 15000 − 2000 = 3000 (F12, vade 15.04). (S25 (a) B "önce 120": 128 13000, 120 0.)
    "mz/satirlar/128|C1/bakiye": 10000, "mz/satirlar/120|C1/bakiye": 3000,
    "g1/gecikmis": 3000, "g1/supheli": 10000, "g1/kahin_susuyor": 0,
    "ak1": [{"k": "fatura:F12", "tur": "fatura", "kalan": 3000, "vade": "2026-04-15", "tarih": "2026-03-02"}],
    "sk1/0/id": "SA", "sk1/0/kalan": 10000,
    # C2: PC1 10000; F21'in açık kısmı 6000 (128) + 2000 (120) → A 128 6000 (SC kalan 0), A 120 4000: 2000 F21'i kapatır, FAZLA 2000 bağsız alacak → 10.05'te
    # açık borçlara S2 sırasıyla: F22 (vade 30.04) 6000 → 4000; F23 5000. 120 = 19000 − 6000 − 4000 = 9000. 01.06'da F22 4000 + F23 5000 (vade 31.05) gecikmiş
    "mz/satirlar/128|C2/bakiye": 0, "mz/satirlar/120|C2/bakiye": 9000,
    "g2/gecikmis": 9000, "g2/supheli": 0, "g2/kahin_susuyor": 0,
    "ak2": [{"k": "fatura:F22", "tur": "fatura", "kalan": 4000, "vade": "2026-04-30", "tarih": "2026-03-03"},
            {"k": "fatura:F23", "tur": "fatura", "kalan": 5000, "vade": "2026-05-31", "tarih": "2026-03-04"}],
    "sk2/0/id": "SC", "sk2/0/kalan": 0,
    # C3: PB1 4000 = F32'nin iki kısmının toplamı (2000 + 2000) → A 128 2000 (SB 12000 → 10000), A 120 2000. PB2 10000 (bakım 12: 13000'den — fazla 3000'in
    # 120'yi eksiye indirip açık şüpheliyi sıfırladığı alan S181 = B ↔ S159 = A ayrışması, README Ş15, KULLANICIYA SORULMALI 6): F31'in açık kısmı yalnız 128'de
    # 10000 → A 128 10000 (SB kalan 0; karşılık 6000 > 0 → K6: B 129 / A 644 6000); 120'ye bir şey düşmez.
    "mz/satirlar/128|C3/bakiye": 0, "mz/satirlar/129|C3/bakiye": 0, "mz/satirlar/120|C3/bakiye": 0,
    "mz/satirlar/644/bakiye": -6000, "mz/satirlar/654/bakiye": 6000,
    "g3/gecikmis": 0, "g3/supheli": 0, "g3/kahin_susuyor": 0,
    "ak3": [],
    "sk3/0/id": "SB", "sk3/0/kalan": 0, "sk3/0/karsilik": 0,
    "yevPB2/0/kaynak": "PB2", "yevPB2/0/satirlar/0/h": "101.01", "yevPB2/0/satirlar/0/b": 10000,
    "yevPB2/0/satirlar/1/h": "128", "yevPB2/0/satirlar/1/c": "C3", "yevPB2/0/satirlar/1/a": 10000,
    "yevPB2/1/tur": "karsilik_cozulme", "yevPB2/1/satirlar/1/h": "644", "yevPB2/1/satirlar/1/a": 6000,
    # hatırlatma (S7 A): C1'in açık kaydı var → etiketli, elle şüphesiz gecikmiş 3000; C2 kaydı kapandı → otomatik 9000; C3 gecikmiş yok
    "hat/otomatik": {"C2": 9000}, "hat/supheli_etiketli": ["C1"], "hat/elle": {"C1": 3000},
    # evrak portföyü 3000 + 10000 + 4000 + 4000 + 10000; gelir 53000
    "mz/satirlar/101.01/bakiye": 31000, "mz/satirlar/600/bakiye": -53000,
    # Bilanço: alacaklı müşteri yok (bakım 12: C3 avansı kalktı); I.C = 120 C1 3000 + 120 C2 9000 + 128 C1 10000
    "bil/pasif/III.D": 0, "bil/aktif/I.C": 22000, "bil/aktif/I.A": 31000,
}}, aciklama="S25 (a) kısmen şüpheliye aktarılmış faturaya küçük / ortanca / tam toplam çek: önce şüpheli kısım (128), kalan 120; (b) çekin faturanın açık "
             "kısmını aşan fazlası carinin bağsız alacağı (120): başka açık faturaya (bakım 12: S181 = B — fazla sınıra girer; açık borcu olmayan caride avans alanı SUS).")

# ------------------------------------------------------------------------------------------------ S75
S("s75-s25-c-nakit-havale-pos", ["S25 (c)", "S14", "K3", "T-01", "T-02", "T-03", "KG-6", "D-01", "J-01", "J-04", "K6", "M13"], [
    o("satis_faturasi", "2026-03-01", id="F41", cari="C1", M=10000, K=0, vade="2026-03-31"),
    o("satis_faturasi", "2026-03-01", id="F51", cari="C2", M=8000, K=0, vade="2026-03-31"),
    o("satis_faturasi", "2026-03-01", id="F61", cari="C3", M=20000, K=0, vade="2026-03-31"),
    o("satis_faturasi", "2026-03-02", id="F52", cari="C2", M=8000, K=0, vade="2026-04-15"),
    o("satis_faturasi", "2026-03-05", id="F42", cari="C1", M=6000, K=0, vade="2026-04-30"),
    o("supheliye_al", "2026-05-01", id="SA", cari="C1", tutar=10000),             # F41 tamamı
    o("supheliye_al", "2026-05-01", id="SC", cari="C2", tutar=12000),             # F51 8000 + F52'nin 4000'i
    o("supheliye_al", "2026-05-01", id="SB", cari="C3", tutar=20000),             # F61 tamamı
    o("karsilik_ayir", "2026-05-02", cari="C1", tutar=4000, kayit="SA"),
    o("tahsilat", "2026-05-10", id="PH", cari="C1", yol="havale", banka="B1", tutar=10000, fatura="F41"),
    o("tahsilat", "2026-05-10", id="PN1", cari="C2", yol="nakit", tutar=3000, fatura="F52"),             # şüpheli kısımdan (4000) küçük
    o("tahsilat", "2026-05-11", id="PP", cari="C3", yol="pos", pos="POS1", tutar=12000, komisyon=240, valor="2026-05-12", fatura="F61"),
    o("tahsilat", "2026-05-12", id="PN2", cari="C2", yol="nakit", tutar=3000, fatura="F52"),             # kalan şüpheli 1000 + 120'den 2000
    R("g1", "gecikmis", cari="C1", tarih="2026-06-01"), R("g2", "gecikmis", cari="C2", tarih="2026-06-01"),
    R("g3", "gecikmis", cari="C3", tarih="2026-06-01"), R("ak2", "acik_kalemler", cari="C2", tarih="2026-06-01"),
    R("sk1", "supheli_kayitlari", cari="C1"), R("sk2", "supheli_kayitlari", cari="C2"), R("sk3", "supheli_kayitlari", cari="C3"),
    R("hat", "hatirlatma", tarih="2026-06-01"),
    R("mod0511", "moduller", tarih="2026-05-11"), R("mod0512", "moduller", tarih="2026-05-12"),
    R("yevPP", "yevmiye", bas="2026-05-11", son="2026-05-11"),
    MZ("mz", "2026-03-01", "2026-05-31"),
], {"A": {
    # S25 (c) A (README Z7): nakit / havale / POS ile şüpheliye aktarılmış faturaya bağlı tahsilat S14 ile aynı. Eski kâhin (bağlı tahsilat 120, sınırıyla)
    # PH (10000 > 120 bakiyesi 6000), PP (12000 > 0) ve PN2 (3000 > 1000) için SUPHELI_NORMAL_ASIM verirdi.
    "redler": [],
    # C1: PH F41'in tamamı 128'de → A 128 10000 (SA kalan 0) → karşılık 4000 644'e (K6). 120 = 16000 − 10000 = 6000 (F42, vade 30.04) → gecikmiş 6000
    "mz/satirlar/128|C1/bakiye": 0, "mz/satirlar/129|C1/bakiye": 0, "mz/satirlar/120|C1/bakiye": 6000,
    "mz/satirlar/644/bakiye": -4000, "mz/satirlar/654/bakiye": 4000,
    "g1/gecikmis": 6000, "g1/supheli": 0, "sk1/0/kalan": 0, "sk1/0/karsilik": 0,
    # C2: PN1 3000 < F52'nin şüpheli kısmı 4000 → A 128 3000 (SC 12000 → 9000); PN2 3000: kalan şüpheli 1000 → A 128 1000, A 120 2000 (F52'nin 120 kısmı 4000 → 2000).
    # 128 = 12000 − 4000 = 8000 (F51); 120 = 16000 − 12000 − 2000 = 2000 → gecikmiş 01.06: F52 2000 (vade 15.04)
    "mz/satirlar/128|C2/bakiye": 8000, "mz/satirlar/120|C2/bakiye": 2000,
    "g2/gecikmis": 2000, "g2/supheli": 8000, "sk2/0/kalan": 8000,
    "ak2": [{"k": "fatura:F52", "tur": "fatura", "kalan": 2000, "vade": "2026-04-15", "tarih": "2026-03-02"}],
    # C3: PP (POS, brüt 12000) F61'in şüpheli kısmından → A 128 12000 (SB 20000 → 8000); komisyon çekim günü (KG-6), valör 12.05 net 11760 bankada
    "mz/satirlar/128|C3/bakiye": 8000, "mz/satirlar/120|C3/bakiye": 0,
    "g3/gecikmis": 0, "g3/supheli": 8000, "sk3/0/kalan": 8000,
    "yevPP/0/kaynak": "PP", "yevPP/0/satirlar/0/h": "108.POS1", "yevPP/0/satirlar/0/b": 12000,
    "yevPP/0/satirlar/1/h": "128", "yevPP/0/satirlar/1/c": "C3", "yevPP/0/satirlar/1/a": 12000,
    "yevPP/1/tur": "pos_komisyon", "yevPP/1/satirlar/0/h": "653", "yevPP/1/satirlar/0/b": 240,
    "mod0511/pos|POS1": 11760, "mod0511/banka|B1": 10000, "mod0512/pos|POS1": 0, "mod0512/banka|B1": 21760,
    # hatırlatma: C1 kaydı kapandı → otomatik 6000; C2, C3 açık kayıt → etiketli; C2 elle şüphesiz gecikmiş 2000
    "hat/otomatik": {"C1": 6000}, "hat/supheli_etiketli": ["C2", "C3"], "hat/elle": {"C2": 2000},
    "mz/satirlar/100/bakiye": 6000, "mz/satirlar/102.B1/bakiye": 21760, "mz/satirlar/653/bakiye": 240, "mz/satirlar/600/bakiye": -52000,
}}, aciklama="S25 (c): nakit / havale / POS ile şüpheliye aktarılmış faturaya bağlı tahsilat S14 ile aynı — şüpheli kısım 128'den (o kalemin kaydından), kalan 120.")

# ------------------------------------------------------------------------------------------------ S76
S("s76-s26-geri-yuklenen-kasa-tutar-duzelt", ["S26", "S20", "S12", "T12", "G-7", "R-04", "M-01", "EK-2 §4 (8)"], [
    o("kasa_giris", "2026-01-10", id="KG1", tutar=1000),                  # açılış yokken: kabul
    o("sil", kaynak="KG1"),
    o("kasa_acilis", "2026-01-15", id="KA", tutar=10000),                 # Kasa'da etkin hareket yok → kabul
    o("geri_yukle", kaynak="KG1"),                                        # S20: Silinenler'den aynen (10.01 < 15.01)
    o("kasa_giris", "2026-01-12", id="KY", tutar=300, yedekten=True),     # S20: yedekten gelen eski veri
    o("tahsilat", "2026-01-13", id="PY", cari="C1", yol="nakit", tutar=500, yedekten=True),
    o("tahsilat", "2026-01-11", id="HY", cari="C1", yol="havale", banka="B1", tutar=400, yedekten=True),   # Kasa'ya yazmıyor
    R("mu0", "mutabakat_uyarilari", tarih="2026-01-31"),
    o("duzenle", kaynak="KG1", degisiklik={"tutar": 1200}),               # S26 A: yalnız tutar → kabul (Silinenler'den geri yüklenmiş; Z9)
    o("duzenle", kaynak="KY", degisiklik={"tutar": 350}),                 # S26 A: kabul (yedekten)
    o("duzenle", kaynak="PY", degisiklik={"tutar": 600, "tarih": "2026-01-13"}),   # tarih aynı (açıkça verildi) → kabul
    o("duzenle", kaynak="KY", degisiklik={"tarih": "2026-01-14"}),        # tarih açılıştan önceki başka güne → T12 red
    o("duzenle", kaynak="PY", degisiklik={"tutar": 700, "tarih": "2026-01-11"}),   # tarih değişiyor → T12 red (tutar da değişmez)
    o("duzenle", kaynak="HY", degisiklik={"yol": "nakit"}),               # açılıştan önce Kasa'ya çevirme → T12 red
    R("mu1", "mutabakat_uyarilari", tarih="2026-01-31"), R("mod14", "moduller", tarih="2026-01-14"),
    o("duzenle", kaynak="KY", degisiklik={"tutar": 360, "tarih": "2026-01-20"}),   # açılıştan sonraya → genel kural, kabul; uyarı kalkar
    R("mu2", "mutabakat_uyarilari", tarih="2026-01-31"), R("mod14b", "moduller", tarih="2026-01-14"), R("mod31", "moduller", tarih="2026-01-31"),
    MZ("mz", "2026-01-01", "2026-01-31"),
], {"A": {
    # S26 A (README Z9): geri yüklenmiş, açılıştan önce tarihli Kasa kaydının yalnız tutarı düzeltilirse kabul; tarihi değiştiren düzeltme T12 ile red.
    # Eski kâhin (T12 her düzeltmede) KG1, KY ve PY'nin tutar düzeltmelerini de reddederdi (5 red, tutarlar eski).
    "redler": ["KASA_ACILIS_ONCE", "KASA_ACILIS_ONCE", "KASA_ACILIS_ONCE"],
    "mu0": [{"kod": "KASA_ACILIS_ONCESI_HAREKET", "kaynak": "KG1", "tarih": "2026-01-10", "acilis": "2026-01-15"},
            {"kod": "KASA_ACILIS_ONCESI_HAREKET", "kaynak": "KY", "tarih": "2026-01-12", "acilis": "2026-01-15"},
            {"kod": "KASA_ACILIS_ONCESI_HAREKET", "kaynak": "PY", "tarih": "2026-01-13", "acilis": "2026-01-15"}],
    # Mutabakat Testi uyarısı SÜRER (aynı kaynak ve tarih); 14.01'de Kasa = 1200 + 350 + 600 (HY havalede kaldı); cari C1 −600 − 400
    "mu1": [{"kod": "KASA_ACILIS_ONCESI_HAREKET", "kaynak": "KG1", "tarih": "2026-01-10", "acilis": "2026-01-15"},
            {"kod": "KASA_ACILIS_ONCESI_HAREKET", "kaynak": "KY", "tarih": "2026-01-12", "acilis": "2026-01-15"},
            {"kod": "KASA_ACILIS_ONCESI_HAREKET", "kaynak": "PY", "tarih": "2026-01-13", "acilis": "2026-01-15"}],
    "mod14/kasa": 2150, "mod14/cari|C1": -1000, "mod14/banka|B1": 400,
    # KY açılıştan sonraya alındı → uyarıdan çıkar
    "mu2": [{"kod": "KASA_ACILIS_ONCESI_HAREKET", "kaynak": "KG1", "tarih": "2026-01-10", "acilis": "2026-01-15"},
            {"kod": "KASA_ACILIS_ONCESI_HAREKET", "kaynak": "PY", "tarih": "2026-01-13", "acilis": "2026-01-15"}],
    "mod14b/kasa": 1800, "mod31/kasa": 12160, "mod31/banka|B1": 400,
    # Kasa = 10000 + 1200 + 360 + 600; 649.90 = 1200 + 360; 120|C1 = −600 − 400; 519 = −10000
    "mz/satirlar/100/bakiye": 12160, "mz/satirlar/649.90/bakiye": -1560, "mz/satirlar/120|C1/bakiye": -1000,
    "mz/satirlar/102.B1/bakiye": 400, "mz/satirlar/519/bakiye": -10000,
    # değişmez kasa_acilis_ilk: geri yüklenen kayıt düzeltildikten sonra da hata DEĞİL (uyarı; her senaryoda koşan değişmez denetimi temiz olmalı)
}}, aciklama="S26: geri yüklenmiş, Kasa açılışından önce tarihli Kasa kaydının yalnız tutarı düzeltilirse kabul (Mutabakat uyarısı sürer); tarihi değiştiren düzeltme T12 ile red.")

# ------------------------------------------------------------------------------------------------ S77
S("s77-s27-pos-valor-yarim-gun", ["S27", "S21", "2429", "D-01", "T-03", "KG-6"], [
    # 28 Ekim 2026 Çarşamba (yarım gün, 13:00'ten tatil) → İŞ GÜNÜ: valör kaymaz
    o("satis_faturasi", "2026-10-27", id="F1", cari="C1", M=10000, K=0),
    o("tahsilat", "2026-10-27", id="P1", cari="C1", yol="pos", pos="POS1", tutar=10000, komisyon=200, valor="2026-10-28"),
    R("mod1027", "moduller", tarih="2026-10-27"), R("mod1028", "moduller", tarih="2026-10-28"),
    R("yev1028", "yevmiye", bas="2026-10-28", son="2026-10-28"),
    # 28 Ekim 2027 Perşembe (yarım gün) → kaymaz; 29 Ekim 2027 Cuma (tam gün) + hafta sonu → 1 Kasım Pazartesi
    o("satis_faturasi", "2027-10-27", id="F2", cari="C3", M=20000, K=0),
    o("tahsilat", "2027-10-27", id="P2", cari="C3", yol="pos", pos="POS1", tutar=20000, komisyon=400, valor="2027-10-28"),
    o("satis_faturasi", "2027-10-28", id="F3", cari="C3", M=30000, K=0),
    o("tahsilat", "2027-10-28", id="P3", cari="C3", yol="pos", pos="POS1", tutar=30000, komisyon=600, valor="2027-10-29"),
    R("m271027", "moduller", tarih="2027-10-27"), R("m271028", "moduller", tarih="2027-10-28"),
    R("m271029", "moduller", tarih="2027-10-29"), R("m271031", "moduller", tarih="2027-10-31"), R("m271101", "moduller", tarih="2027-11-01"),
], {"A": {
    # S27 A (README Z11): yarım gün iş günüdür. 27.10.2026: P1 bekliyor 10000 − 200 (KG-6) = 9800; 28.10: bankada (S27 B olsaydı 29 tam gün → 30.10)
    "mod1027/pos|POS1": 9800, "mod1027/banka|B1": 0, "mod1028/pos|POS1": 0, "mod1028/banka|B1": 9800,
    "yev1028/0/kaynak": "P1", "yev1028/0/tur": "pos_valor", "yev1028/0/satirlar/0/h": "102.B1", "yev1028/0/satirlar/0/b": 9800,
    # 2027: P2 27.10'da bekliyor 19600; 28.10'da bankada (9800 + 19600); P3 28.10'da çekildi, bekliyor 29400 — valörü 29.10 tam gün → 30–31 hafta sonu → 01.11
    "m271027/pos|POS1": 19600, "m271027/banka|B1": 9800,
    "m271028/pos|POS1": 29400, "m271028/banka|B1": 29400,
    "m271029/pos|POS1": 29400, "m271029/banka|B1": 29400, "m271031/pos|POS1": 29400,
    "m271101/pos|POS1": 0, "m271101/banka|B1": 58800,
}}, aciklama="S27: POS valörü yarım güne (28 Ekim) düşerse yarım gün iş günüdür, valör kaymaz; tam gün tatil (29 Ekim) + hafta sonu atlanır.")

# ------------------------------------------------------------------------------------------------ S78 (kâhin bakımı 6; elle değerler model değiştirilmeden ÖNCE yazıldı)
S("s78-s39-kart-iade-supheli", ["S39", "S25 (a)", "S25 (b)", "S14", "T-11", "K3", "karar (1)", "J-01", "J-04", "K6", "M13", "P1-b"], [
    o("kart_acilis", "2026-01-02", tutar=50000, kart="KK1"),
    # bakım 13 (A7 s78, P1-b; README Ü18): müşteride "Kredi Kartına İade" yalnız caride kartla Ödeme varsa → her müşteriye önceden kart ödemesi + aynı gün eşit havale
    # tahsilatı (CH net 0; kuyruk ve şüpheli dağılımı değişmez): 309.KK1 −300, 102.B1 +300
    o("odeme", "2026-01-05", cari="C1", yol="kart", kart="KK1", tutar=100), o("tahsilat", "2026-01-05", cari="C1", yol="havale", banka="B1", tutar=100),
    o("odeme", "2026-01-05", cari="C2", yol="kart", kart="KK1", tutar=100), o("tahsilat", "2026-01-05", cari="C2", yol="havale", banka="B1", tutar=100),
    o("odeme", "2026-01-05", cari="C3", yol="kart", kart="KK1", tutar=100), o("tahsilat", "2026-01-05", cari="C3", yol="havale", banka="B1", tutar=100),
    o("satis_faturasi", "2026-03-01", id="F11", cari="C1", M=10000, K=0, vade="2026-03-31"),
    o("satis_faturasi", "2026-03-02", id="F12", cari="C1", M=10000, K=0, vade="2026-04-15"),
    o("satis_faturasi", "2026-03-03", id="F21", cari="C2", M=8000, K=0, vade="2026-03-31"),
    o("satis_faturasi", "2026-03-04", id="F22", cari="C2", M=6000, K=0, vade="2026-04-30"),
    o("satis_faturasi", "2026-03-05", id="F31", cari="C3", M=5000, K=0, vade="2026-03-31"),
    # C1: SA 15000 → F11 10000 + F12'nin 5000'i (J-01 vade sırasıyla; F12: 5000 128'de, 5000 120'de)
    o("supheliye_al", "2026-05-01", id="SA", cari="C1", tutar=15000),
    # C2: SC 8000 → F21'in tamamı (F21'in 120'de kısmı yok); F22 120'de; karşılık 3000
    o("supheliye_al", "2026-05-01", id="SC", cari="C2", tutar=8000),
    o("karsilik_ayir", "2026-05-02", cari="C2", tutar=3000, kayit="SC"),
    o("tahsilat", "2026-05-10", id="KI1", cari="C1", yol="kart", kart="KK1", tutar=3000, fatura="F12"),   # küçük: F12'nin şüpheli kısmından (5000) küçük
    R("sk1a", "supheli_kayitlari", cari="C1"), MZ("mz0511", "2026-01-01", "2026-05-11"),
    R("yev0510", "yevmiye", bas="2026-05-10", son="2026-05-10"),
    o("tahsilat", "2026-05-12", id="KI2", cari="C1", yol="kart", kart="KK1", tutar=7000, fatura="F12"),   # tam: kalan şüpheli 2000 + 120 kısmı 5000
    o("tahsilat", "2026-05-13", id="KI3", cari="C2", yol="kart", kart="KK1", tutar=10000, fatura="F21"),  # fazla: açık kısım 8000 (hepsi 128) → fazla 2000
    R("yev0513", "yevmiye", bas="2026-05-13", son="2026-05-13"),
    # C3: KI0 şüpheli kaydından ÖNCE → 120 (bağ); SB aynı gün KI4'ten önce (K3 gün sırası) → KI4 S39 ile 128'den
    o("tahsilat", "2026-05-15", id="KI0", cari="C3", yol="kart", kart="KK1", tutar=1000, fatura="F31"),
    o("supheliye_al", "2026-05-20", id="SB", cari="C3", tutar=4000),
    o("tahsilat", "2026-05-20", id="KI4", cari="C3", yol="kart", kart="KK1", tutar=2000, fatura="F31"),
    R("g1", "gecikmis", cari="C1", tarih="2026-06-01"), R("ak1", "acik_kalemler", cari="C1", tarih="2026-06-01"),
    R("g2", "gecikmis", cari="C2", tarih="2026-06-01"), R("ak2", "acik_kalemler", cari="C2", tarih="2026-06-01"),
    R("g3", "gecikmis", cari="C3", tarih="2026-06-01"), R("ak3", "acik_kalemler", cari="C3", tarih="2026-06-01"),
    R("sk1", "supheli_kayitlari", cari="C1"), R("sk2", "supheli_kayitlari", cari="C2"), R("sk3", "supheli_kayitlari", cari="C3"),
    R("hat", "hatirlatma", tarih="2026-06-01"), R("mod0531", "moduller", tarih="2026-05-31"),
    MZ("mz", "2026-01-01", "2026-06-30"),
], {"A": {
    # S39 A (README X1–X5): faturaya bağlı Kredi Kartına İade S25 / S14 ile aynı — önce şüpheli kısım (128, kalemi taşıyan kayıttan), kalanı 120; fazla bağsız alacak.
    # Eski kâhin (bakım 5 Z8): KI1'de senaryo hatası (susar). S39 B (120 + SUPHELI_NORMAL_ASIM): KI1 120'ye (normal 3000 ≤ 120 bakiyesi 5000), KI2 (7000 > 2000),
    # KI3 (10000 > 6000) ve KI4 (2000 > 0) reddedilirdi.
    "redler": [],
    # C1: KI1 3000 < F12'nin şüpheli kısmı 5000 → A 128 3000 (SA 15000 → 12000); 11.05'te 128 12000, 120 5000 (F12'nin 120 kısmı açık)
    "sk1a/0/id": "SA", "sk1a/0/kalan": 12000,
    "mz0511/satirlar/128|C1/bakiye": 12000, "mz0511/satirlar/120|C1/bakiye": 5000,
    # madde (X5): B 309.KK1 3000 / A 128 3000
    "yev0510/0/kaynak": "KI1", "yev0510/0/satirlar/0/h": "309.KK1", "yev0510/0/satirlar/0/b": 3000,
    "yev0510/0/satirlar/1/h": "128", "yev0510/0/satirlar/1/c": "C1", "yev0510/0/satirlar/1/a": 3000,
    # KI2 7000 = kalan şüpheli 2000 + 120 kısmı 5000 → A 128 2000 (SA → 10000), A 120 5000 (F12 kapanır). 128 = 15000 − 5000 = 10000 (F11), 120 = 20000 − 15000 − 5000 = 0
    "mz/satirlar/128|C1/bakiye": 10000, "mz/satirlar/120|C1/bakiye": 0,
    "g1/gecikmis": 0, "g1/supheli": 10000, "g1/kahin_susuyor": 0, "ak1": [],
    "sk1/0/id": "SA", "sk1/0/kalan": 10000,
    # C2: KI3 10000; F21'in açık kısmı yalnız 128'de 8000 → A 128 8000 (SC kalan 0; karşılık 3000 > 0 → K6: B 129 / A 644 3000); FAZLA 2000 A 120 bağsız alacak
    # → 13.05'te açık borç F22 (vade 30.04) 6000 → 4000. 120 = 14000 − 8000 − 2000 = 4000 → 01.06'da gecikmiş 4000
    "mz/satirlar/128|C2/bakiye": 0, "mz/satirlar/129|C2/bakiye": 0, "mz/satirlar/120|C2/bakiye": 4000,
    "mz/satirlar/644/bakiye": -3000, "mz/satirlar/654/bakiye": 3000,
    "g2/gecikmis": 4000, "g2/supheli": 0, "g2/kahin_susuyor": 0,
    "ak2": [{"k": "fatura:F22", "tur": "fatura", "kalan": 4000, "vade": "2026-04-30", "tarih": "2026-03-04"}],
    "sk2/0/id": "SC", "sk2/0/kalan": 0, "sk2/0/karsilik": 0,
    "yev0513/0/kaynak": "KI3", "yev0513/0/satirlar/0/h": "309.KK1", "yev0513/0/satirlar/0/b": 10000,
    "yev0513/0/satirlar/1/h": "128", "yev0513/0/satirlar/1/c": "C2", "yev0513/0/satirlar/1/a": 8000,
    "yev0513/0/satirlar/2/h": "120", "yev0513/0/satirlar/2/c": "C2", "yev0513/0/satirlar/2/a": 2000,
    "yev0513/1/tur": "karsilik_cozulme", "yev0513/1/satirlar/1/h": "644", "yev0513/1/satirlar/1/a": 3000,
    # C3: KI0 (15.05) açık kayıt yok → A 120 1000 bağla F31'i 4000'e indirir; SB 4000 (≤ borç bakiyesi 4000) F31'in kalanını 128'e taşır; KI4 aynı gün, kayıt önce →
    # A 128 2000 (SB → 2000). 128 = 2000, 120 = 5000 − 1000 − 4000 = 0
    "mz/satirlar/128|C3/bakiye": 2000, "mz/satirlar/120|C3/bakiye": 0,
    "g3/gecikmis": 0, "g3/supheli": 2000, "ak3": [],
    "sk3/0/id": "SB", "sk3/0/kalan": 2000,
    # hatırlatma (S7 A): C1, C3 açık kayıt → etiketli (şüphesiz gecikmiş yok); C2 kaydı kapandı → otomatik 4000
    "hat/otomatik": {"C2": 4000}, "hat/supheli_etiketli": ["C1", "C3"], "hat/elle": {},
    # şirket kartı (309.KK1): açılış 50000 + kart ödemeleri 300 (bakım 13, P1-b) − iadeler (1000 + 3000 + 7000 + 10000 + 2000 = 23000) = 27300 borç; kart modülü aynı
    "mz/satirlar/309.KK1/bakiye": -27300, "mod0531/kart|KK1": 27300, "mz/satirlar/102.B1/bakiye": 300,
    "mz/satirlar/519/bakiye": 50000, "mz/satirlar/600/bakiye": -39000,
}}, aciklama="S39: şüpheli caride faturaya bağlı Kredi Kartına İade S25 / S14 ile aynı — küçük iade tamamı 128, tam toplam iki kısmı kapatır, fazla bağsız "
             "alacak (başka açık faturaya); kayıttan önceki iade 120, aynı gün açılan kayıtta 128.")

# ------------------------------------------------------------------------------------------------ S79 (kâhin bakımı 6; elle değerler model değiştirilmeden ÖNCE yazıldı)
S("s79-s40-geri-yuklenen-kasa-tutar-disi-alan", ["S40", "S26", "Z9", "S20", "S12", "T12", "G-7", "R-04", "karar (1)", "M-01", "EK-2 §4 (8)"], [
    o("satis_faturasi", "2026-01-05", id="F1", cari="C1", M=1000, K=0, vade="2026-01-31"),
    o("satis_faturasi", "2026-01-06", id="F3", cari="C3", M=2000, K=0, vade="2026-01-20"),
    o("tahsilat", "2026-01-11", id="PS", cari="C1", yol="nakit", tutar=200),         # açılış yokken: kabul
    o("sil", kaynak="PS"),
    o("kasa_acilis", "2026-01-15", id="KA", tutar=10000),                             # Kasa'da etkin hareket yok → kabul
    o("geri_yukle", kaynak="PS"),                                                     # S20: Silinenler'den aynen (11.01 < 15.01)
    o("kasa_giris", "2026-01-10", id="KY", tutar=400, yedekten=True),                 # S20: yedekten gelen eski veri (carisiz → 649.90)
    o("tahsilat", "2026-01-12", id="PY", cari="C1", yol="nakit", tutar=500, yedekten=True),
    o("tahsilat", "2026-01-13", id="PZ", cari="C1", yol="nakit", tutar=300, yedekten=True),
    R("mu0", "mutabakat_uyarilari", tarih="2026-01-31"),
    R("g1a", "gecikmis", cari="C1", tarih="2026-02-01"), R("g3a", "gecikmis", cari="C3", tarih="2026-02-01"),
    o("duzenle", kaynak="KY", degisiklik={"aciklama": "Kasa sayım farkı"}),          # S40 A: yalnız açıklama → kabul (yedekten)
    o("duzenle", kaynak="PY", degisiklik={"aciklama": "Elden tahsilat"}),            # S40 A: kabul
    o("duzenle", kaynak="PS", degisiklik={"cari": "C3"}),                             # S40 A: cari → kabul (Silinenler'den geri yüklenmiş; Z9 BAŞ MİMAR KARARI)
    o("duzenle", kaynak="PZ", degisiklik={"tutar": 350, "aciklama": "Tutar düzeltmesi"}),   # S26 + S40: tutar ve açıklama birlikte → kabul
    o("duzenle", kaynak="PY", degisiklik={"aciklama": "Yanlış gün", "tarih": "2026-01-14"}),   # tarih açılıştan önceki başka güne → T12 red (açıklama da yazılmaz)
    o("duzenle", kaynak="PY", degisiklik={"cari": "C3", "tarih": "2026-01-09"}),     # tarih değişiyor → T12 red (cari de değişmez)
    R("mu1", "mutabakat_uyarilari", tarih="2026-01-31"), R("mod14", "moduller", tarih="2026-01-14"),
    R("g1", "gecikmis", cari="C1", tarih="2026-02-01"), R("ak1", "acik_kalemler", cari="C1", tarih="2026-02-01"),
    R("g3", "gecikmis", cari="C3", tarih="2026-02-01"), R("ak3", "acik_kalemler", cari="C3", tarih="2026-02-01"),
    R("hat", "hatirlatma", tarih="2026-02-01"),
    MZ("mz", "2026-01-01", "2026-01-31"),
], {"A": {
    # S40 A (README X7–X10): geri yüklenmiş, açılıştan önce tarihli Kasa kaydının açıklaması / carisi tarih değişmeden düzeltilirse kabul; Mutabakat uyarısı sürer.
    # Eski kâhin (bakım 5 Z10): ilk açıklama düzeltmesinde senaryo hatası (susar). S40 B (T12 ile red): KY, PY, PS ve PZ düzeltmeleri de reddedilir (6 red; Kasa 14.01'de
    # 1400, C1 gecikmiş 0, C3 2000).
    "redler": ["KASA_ACILIS_ONCE", "KASA_ACILIS_ONCE"],
    "mu0": [{"kod": "KASA_ACILIS_ONCESI_HAREKET", "kaynak": "KY", "tarih": "2026-01-10", "acilis": "2026-01-15"},
            {"kod": "KASA_ACILIS_ONCESI_HAREKET", "kaynak": "PS", "tarih": "2026-01-11", "acilis": "2026-01-15"},
            {"kod": "KASA_ACILIS_ONCESI_HAREKET", "kaynak": "PY", "tarih": "2026-01-12", "acilis": "2026-01-15"},
            {"kod": "KASA_ACILIS_ONCESI_HAREKET", "kaynak": "PZ", "tarih": "2026-01-13", "acilis": "2026-01-15"}],
    # düzeltmeden önce: C1 F1 1000 = PS 200 + PY 500 + PZ 300 (kendi günlerinde) → kapalı; C3 F3 2000 (vade 20.01) gecikmiş
    "g1a/gecikmis": 0, "g3a/gecikmis": 2000,
    # Mutabakat Testi uyarısı SÜRER: aynı dört kaynak, aynı tarih (PS carisi değişti, geri yüklenmiş kalır)
    "mu1": [{"kod": "KASA_ACILIS_ONCESI_HAREKET", "kaynak": "KY", "tarih": "2026-01-10", "acilis": "2026-01-15"},
            {"kod": "KASA_ACILIS_ONCESI_HAREKET", "kaynak": "PS", "tarih": "2026-01-11", "acilis": "2026-01-15"},
            {"kod": "KASA_ACILIS_ONCESI_HAREKET", "kaynak": "PY", "tarih": "2026-01-12", "acilis": "2026-01-15"},
            {"kod": "KASA_ACILIS_ONCESI_HAREKET", "kaynak": "PZ", "tarih": "2026-01-13", "acilis": "2026-01-15"}],
    # X9: PS C1 → C3; Kasa değişmez (200). 14.01'de Kasa = 400 + 200 + 500 + 350; cari C1 = 1000 − 500 − 350 = 150; C3 = 2000 − 200 = 1800
    "mod14/kasa": 1450, "mod14/cari|C1": 150, "mod14/cari|C3": 1800,
    # TYK (karar (1)): C1 F1 = 1000 − PY 500 (12.01) − PZ 350 (13.01) = 150 açık (vade 31.01) → 01.02'de gecikmiş 150; C3 F3 = 2000 − PS 200 (11.01) = 1800
    "g1/gecikmis": 150, "g3/gecikmis": 1800,
    "ak1": [{"k": "fatura:F1", "tur": "fatura", "kalan": 150, "vade": "2026-01-31", "tarih": "2026-01-05"}],
    "ak3": [{"k": "fatura:F3", "tur": "fatura", "kalan": 1800, "vade": "2026-01-20", "tarih": "2026-01-06"}],
    "hat/otomatik": {"C1": 150, "C3": 1800}, "hat/supheli_etiketli": [], "hat/elle": {},
    # Kasa = 10000 + 400 + 200 + 500 + 350; 649.90 = 400 (carisiz Kasa girişi); 120|C1 = 150; 120|C3 = 1800; 519 = −10000; 600 = −3000
    "mz/satirlar/100/bakiye": 11450, "mz/satirlar/649.90/bakiye": -400, "mz/satirlar/120|C1/bakiye": 150, "mz/satirlar/120|C3/bakiye": 1800,
    "mz/satirlar/519/bakiye": -10000, "mz/satirlar/600/bakiye": -3000,
    # değişmez kasa_acilis_ilk: geri yüklenmiş kayıtların düzeltmesinden sonra da hata DEĞİL (her senaryoda koşan değişmez denetimi temiz olmalı)
}}, aciklama="S40: geri yüklenmiş (yedekten / Silinenler'den), Kasa açılışından önce tarihli Kasa kaydının açıklaması ve carisi tarih değişmeden düzeltilirse kabul "
             "(cari değişince eski ve yeni carinin kalemleri yeniden dağılır); tutar + açıklama birlikte kabul; tarihi değiştiren düzeltme T12 ile red; uyarı sürer.")

# ------------------------------------------------------------------------------------------------ S80 (kâhin bakımı 7; elle değerler model değiştirilmeden ÖNCE yazıldı)
_MU80 = [{"kod": "KASA_ACILIS_ONCESI_HAREKET", "kaynak": "PA", "tarih": "2026-01-10", "acilis": "2026-01-15"},
         {"kod": "KASA_ACILIS_ONCESI_HAREKET", "kaynak": "PC", "tarih": "2026-01-10", "acilis": "2026-01-15"},
         {"kod": "KASA_ACILIS_ONCESI_HAREKET", "kaynak": "PB", "tarih": "2026-01-11", "acilis": "2026-01-15"},
         {"kod": "KASA_ACILIS_ONCESI_HAREKET", "kaynak": "OD", "tarih": "2026-01-12", "acilis": "2026-01-15"}]
_MZ80 = {  # bağ düzeltmesi defteri DEĞİŞTİRMEZ (T-01; README V2): Kasa = 10000 + PA 1000 + PC 1000 + PB 1000 − OD 1000; 120|C1 = 2000 − 1000; 120|C2 = 3000 − AY 600 − PC 1000;
    # 120|C3 = 2000 − 1000; 320|T1 = −2000 + 1000; 600 = −7 × 1000; 770 = A1 + A2 (genel gider); 770.90 = Alacak Yaz 600; 519 = −10000
    "satirlar/100/bakiye": 12000, "satirlar/120|C1/bakiye": 1000, "satirlar/120|C2/bakiye": 1400, "satirlar/120|C3/bakiye": 1000,
    "satirlar/320|T1/bakiye": -1000, "satirlar/600/bakiye": -7000, "satirlar/770/bakiye": 2000, "satirlar/770.90/bakiye": 600,
    "satirlar/519/bakiye": -10000,
    # toplam = HAREKET toplamı (bakiye değil; s01 gibi): borç KA 10000 + 7 satış 7000 + A1 / A2 2000 + AY 600 + PA / PC / PB 3000 + OD 1000 = 23600; alacak aynı
    # (bakım 7'de ilk yazılan 18000 bakiye toplamıydı — elle hesap hatası, model koşusunda görüldü, elle yeniden hesaplandı; README bakım 7)
    "toplam/borc": 23600, "toplam/alacak": 23600}
S("s80-s44-geri-yuklenen-kasa-fatura-bagi", ["S44", "S40", "S26", "Z9", "S20", "S12", "T12", "G-7", "R-04", "T-01", "T-05", "karar (1)", "karar (2)", "S2",
                                             "EK-2 Soru 23", "EK-2 Soru 24"], [
    o("satis_faturasi", "2026-01-05", id="F1", cari="C1", M=1000, K=0, vade="2026-01-20"),
    o("satis_faturasi", "2026-01-05", id="F3", cari="C3", M=1000, K=0, vade="2026-01-20"),
    o("satis_faturasi", "2026-01-05", id="F5", cari="C2", M=1000, K=0, vade="2026-01-25"),
    o("alis_faturasi", "2026-01-05", id="A1", cari="T1", fatura_turu="gider", gider_turu="genel", M=1000, K=0, vade="2026-01-20"),
    o("satis_faturasi", "2026-01-06", id="F2", cari="C1", M=1000, K=0, vade="2026-03-31"),
    o("satis_faturasi", "2026-01-06", id="F4", cari="C3", M=1000, K=0, vade="2026-03-31"),
    o("satis_faturasi", "2026-01-06", id="F6", cari="C2", M=1000, K=0, vade="2026-01-15"),
    o("alis_faturasi", "2026-01-06", id="A2", cari="T1", fatura_turu="gider", gider_turu="genel", M=1000, K=0, vade="2026-03-31"),
    o("satis_faturasi", "2026-01-07", id="F7", cari="C2", M=1000, K=0, vade="2026-03-31"),
    o("alacak_yaz", "2026-01-08", id="AY", cari="C2", tutar=600, aciklama="Fiyat farkı"),          # bağsız alacak (C-02)
    # C3: açılış yokken girilmiş, Silinenler'den geri yüklenecek bağlı tahsilat (Z9)
    o("tahsilat", "2026-01-11", id="PB", cari="C3", yol="nakit", tutar=1000, fatura="F4"),
    o("sil", kaynak="PB"),
    o("kasa_acilis", "2026-01-15", id="KA", tutar=10000),
    o("geri_yukle", kaynak="PB"),                                                                     # S20: aynen (11.01 < 15.01)
    o("tahsilat", "2026-01-10", id="PA", cari="C1", yol="nakit", tutar=1000, yedekten=True),        # S20: yedekten, bağsız
    o("tahsilat", "2026-01-10", id="PC", cari="C2", yol="nakit", tutar=1000, fatura="F5", yedekten=True),
    o("odeme", "2026-01-12", id="OD", cari="T1", yol="nakit", tutar=1000, fatura="A2", yedekten=True),
    R("mu0", "mutabakat_uyarilari", tarih="2026-01-31"), MZ("mz0", "2026-01-01", "2026-01-31"),
    R("ak1a", "acik_kalemler", cari="C1", tarih="2026-02-01"), R("g1a", "gecikmis", cari="C1", tarih="2026-02-01"),
    R("af1a", "acik_faturalar", cari="C1", tarih="2026-02-01"),
    R("ak2a", "acik_kalemler", cari="C2", tarih="2026-02-01"), R("g2a", "gecikmis", cari="C2", tarih="2026-01-16"),
    R("ak3a", "acik_kalemler", cari="C3", tarih="2026-02-01"), R("g3a", "gecikmis", cari="C3", tarih="2026-02-01"),
    R("akta", "acik_kalemler", cari="T1", tarih="2026-02-01"), R("hata", "hatirlatma", tarih="2026-02-01"),
    o("duzenle", kaynak="PA", degisiklik={"fatura": "F2"}),                  # S44 A: bağ EKLEME → kabul (yedekten)
    o("duzenle", kaynak="PC", degisiklik={"fatura": "F6"}),                  # S44 A: BAŞKA FATURAYA → kabul; F6'yı bağsız kapatmış AY serbest kalır (karar (2))
    o("duzenle", kaynak="PB", degisiklik={"fatura": None}),                  # S44 A: bağ KALDIRMA → kabul (Silinenler'den geri yüklenmiş; Z9)
    o("duzenle", kaynak="OD", degisiklik={"fatura": "A1"}),                  # S44 A: ödemenin alış faturası bağı başka faturaya → kabul
    o("duzenle", kaynak="PA", degisiklik={"fatura": "F1", "tarih": "2026-01-13"}),   # tarih de değişiyor (açılıştan önceki başka gün) → T12 red, bağ değişmez
    R("mu1", "mutabakat_uyarilari", tarih="2026-01-31"), MZ("mz", "2026-01-01", "2026-01-31"),
    R("ak1", "acik_kalemler", cari="C1", tarih="2026-02-01"), R("g1", "gecikmis", cari="C1", tarih="2026-02-01"),
    R("af1", "acik_faturalar", cari="C1", tarih="2026-02-01"),
    R("ak2", "acik_kalemler", cari="C2", tarih="2026-02-01"), R("g2", "gecikmis", cari="C2", tarih="2026-01-16"),
    R("g2b", "gecikmis", cari="C2", tarih="2026-02-01"),
    R("ak3", "acik_kalemler", cari="C3", tarih="2026-02-01"), R("g3", "gecikmis", cari="C3", tarih="2026-02-01"),
    R("akt", "acik_kalemler", cari="T1", tarih="2026-02-01"), R("hat", "hatirlatma", tarih="2026-02-01"),
], {"A": dict({
    # S44 A (README V1–V4): geri yüklenmiş, açılıştan önce tarihli Kasa kaydının fatura bağı tarih değişmeden düzeltilirse KABUL; kayıt kendi gününde yeni bağıyla
    # yeniden türetilir (G-7; karar (1), (2)); defter değişmez; Mutabakat uyarısı sürer. Eski kâhin (bakım 6 X11 (a)): ilk bağ düzeltmesinde senaryo hatası (susar).
    # S44 B (T12 ile red): dört düzeltme de reddedilirdi (5 red; açık kalemler düzeltme öncesindeki gibi kalırdı).
    "redler": ["KASA_ACILIS_ONCE"],
    "mu0": _MU80, "mu1": _MU80,
    # ÖNCE — C1: PA 1000 bağsız 10.01 → açık borçlar F1 (vade 20.01), F2 (vade 31.03) → S2: F1 kapanır; F2 açık
    "ak1a": [{"k": "fatura:F2", "tur": "fatura", "kalan": 1000, "vade": "2026-03-31", "tarih": "2026-01-06"}], "g1a/gecikmis": 0,
    "af1a": [{"fatura": "F2", "kalan": 1000, "vade": "2026-03-31", "tarih": "2026-01-06"}],
    # ÖNCE — C2: AY 600 bağsız 08.01 → vadesi ilk gelen F6 (15.01) 600 → F6 400; PC 10.01 F5'e bağlı → F5 kapanır. Açık F6 400, F7 1000; 16.01'de gecikmiş F6 400
    "ak2a": [{"k": "fatura:F6", "tur": "fatura", "kalan": 400, "vade": "2026-01-15", "tarih": "2026-01-06"},
             {"k": "fatura:F7", "tur": "fatura", "kalan": 1000, "vade": "2026-03-31", "tarih": "2026-01-07"}], "g2a/gecikmis": 400,
    # ÖNCE — C3: PB F4'e bağlı → F3 (vade 20.01) açık, 01.02'de gecikmiş 1000
    "ak3a": [{"k": "fatura:F3", "tur": "fatura", "kalan": 1000, "vade": "2026-01-20", "tarih": "2026-01-05"}], "g3a/gecikmis": 1000,
    # ÖNCE — T1: OD A2'ye bağlı → A1 açık (bizim borcumuz, alacak yönlü kalem)
    "akta": [{"k": "fatura:A1", "tur": "fatura", "kalan": -1000, "vade": "2026-01-20", "tarih": "2026-01-05"}],
    "hata/otomatik": {"C2": 400, "C3": 1000}, "hata/supheli_etiketli": [], "hata/elle": {},
    # SONRA — C1 (bağ ekleme): PA F2'ye bağlı (10.01; F2 06.01'de doğmuş) → F2 kapanır, F1 kendi vadesiyle (20.01) açık → 01.02'de gecikmiş 1000
    "ak1": [{"k": "fatura:F1", "tur": "fatura", "kalan": 1000, "vade": "2026-01-20", "tarih": "2026-01-05"}], "g1/gecikmis": 1000,
    "af1": [{"fatura": "F1", "kalan": 1000, "vade": "2026-01-20", "tarih": "2026-01-05"}],
    # SONRA — C2 (başka faturaya + karar (2)): PC F6'ya bağlı → F6'yı her durumda kapatır; F6'yı 08.01'de bağsız kapatmış AY 600 serbest kalır, KENDİ gününde (08.01)
    # açık F5 (vade 25.01) ve F7 (31.03) arasından S2 ile F5'e → F5 400 açık. 16.01'de gecikmiş 0 (F5 vadesi 25.01), 01.02'de 400
    "ak2": [{"k": "fatura:F5", "tur": "fatura", "kalan": 400, "vade": "2026-01-25", "tarih": "2026-01-05"},
            {"k": "fatura:F7", "tur": "fatura", "kalan": 1000, "vade": "2026-03-31", "tarih": "2026-01-07"}], "g2/gecikmis": 0, "g2b/gecikmis": 400,
    # SONRA — C3 (bağ kaldırma): PB bağsız 11.01 → S2: F3 (vade 20.01) kapanır, F4 (vade 31.03) açık → 01.02'de gecikmiş 0
    "ak3": [{"k": "fatura:F4", "tur": "fatura", "kalan": 1000, "vade": "2026-03-31", "tarih": "2026-01-06"}], "g3/gecikmis": 0,
    # SONRA — T1 (ödeme, başka alış faturasına): OD A1'e bağlı → A1 kapanır, A2 açık
    "akt": [{"k": "fatura:A2", "tur": "fatura", "kalan": -1000, "vade": "2026-03-31", "tarih": "2026-01-06"}],
    "hat/otomatik": {"C1": 1000, "C2": 400}, "hat/supheli_etiketli": [], "hat/elle": {},
}, **{"mz0/" + a: b for a, b in _MZ80.items()}, **{"mz/" + a: b for a, b in _MZ80.items()})},
  aciklama="S44: geri yüklenmiş (yedekten / Silinenler'den), Kasa açılışından önce tarihli Kasa kaydının Kapatılacak Fatura bağı tarih değişmeden eklenir / kaldırılır / "
           "başka faturaya alınırsa kabul; kayıt kendi gününde yeni bağıyla yeniden türetilir (karar (1), (2)), defter değişmez; tarih de değişirse T12 ile red; uyarı sürer.")

# ------------------------------------------------------------------------------------------------ S81 (kâhin bakımı 7; elle değerler model değiştirilmeden ÖNCE yazıldı)
_MU81 = [{"kod": "KASA_ACILIS_ONCESI_HAREKET", "kaynak": "PK", "tarih": "2026-01-10", "acilis": "2026-01-15"},
         {"kod": "KASA_ACILIS_ONCESI_HAREKET", "kaynak": "PN", "tarih": "2026-01-10", "acilis": "2026-01-15"},
         {"kod": "KASA_ACILIS_ONCESI_HAREKET", "kaynak": "PT", "tarih": "2026-01-11", "acilis": "2026-01-15"},
         {"kod": "KASA_ACILIS_ONCESI_HAREKET", "kaynak": "PM", "tarih": "2026-01-12", "acilis": "2026-01-15"}]
S("s81-s44-geri-yuklenen-kasa-taksit-normal-cari", ["S44", "S40", "Z9", "S20", "S12", "T12", "G-7", "R-04", "H-04", "M1e", "T-13", "K3", "J-01", "M13", "karar (1)",
                                                    "karar (2)", "S2", "S3", "S7"], [
    o("satis_faturasi", "2026-01-02", id="F1", cari="C1", M=3000, K=0),
    o("taksit_karti", "2026-01-02", id="TK1", cari="C1", kaynak="fatura", fatura="F1", toplam=3000,
      taksitler=[{"vade": "2026-02-01", "tutar": 1000}, {"vade": "2026-03-01", "tutar": 1000}, {"vade": "2026-04-01", "tutar": 1000}]),
    o("satis_faturasi", "2026-01-02", id="F3", cari="C2", M=2000, K=0),
    o("taksit_karti", "2026-01-02", id="TK2", cari="C2", kaynak="fatura", fatura="F3", toplam=2000,
      taksitler=[{"vade": "2026-02-01", "tutar": 1000}, {"vade": "2026-03-01", "tutar": 1000}]),
    o("satis_faturasi", "2026-01-02", id="F4", cari="C3", M=10000, K=0, vade="2026-01-31"),
    o("satis_faturasi", "2026-01-03", id="F2", cari="C1", M=1000, K=0, vade="2026-01-20"),
    o("taksit_karti", "2026-01-03", id="TK3", cari="C2", kaynak="yeni_borc", toplam=1000, taksitler=[{"vade": "2026-02-15", "tutar": 1000}]),
    o("satis_faturasi", "2026-01-03", id="F5", cari="C3", M=5000, K=0, vade="2026-02-28"),
    # C3: SA 8000 → J-01 açık borçlardan vade sırasıyla: F4'ün 8000'i şüpheli kuyruğunda (128); CH'de F4 2000 + F5 5000
    o("supheliye_al", "2026-01-05", id="SA", cari="C3", tutar=8000),
    # açılış yokken girilmiş, Silinenler'den geri yüklenecek kayıtlar (Z9)
    o("tahsilat", "2026-01-11", id="PT", cari="C2", yol="nakit", tutar=1000, taksit_karti="TK2"),
    o("tahsilat", "2026-01-12", id="PM", cari="C3", yol="nakit", tutar=1000, normal_cari=True),     # normal 1000 ≤ 120 bakiyesi 7000
    o("sil", kaynak="PT"), o("sil", kaynak="PM"),
    o("kasa_acilis", "2026-01-15", id="KA", tutar=10000),
    o("geri_yukle", kaynak="PT"), o("geri_yukle", kaynak="PM"),
    o("tahsilat", "2026-01-10", id="PK", cari="C1", yol="nakit", tutar=1000, yedekten=True),        # bağsız
    o("tahsilat", "2026-01-10", id="PN", cari="C3", yol="nakit", tutar=3000, yedekten=True),        # K3: önce 128
    R("mu0", "mutabakat_uyarilari", tarih="2026-01-31"), MZ("mz0", "2026-01-01", "2026-01-31"), R("mod0", "moduller", tarih="2026-01-31"),
    R("g1a", "gecikmis", cari="C1", tarih="2026-01-21"), R("g1b", "gecikmis", cari="C1", tarih="2026-02-02"), R("kt1a", "kartlar", cari="C1", tarih="2026-02-02"),
    R("g2a", "gecikmis", cari="C2", tarih="2026-02-02"), R("g2b", "gecikmis", cari="C2", tarih="2026-02-16"), R("kt2a", "kartlar", cari="C2", tarih="2026-02-16"),
    R("g3a", "gecikmis", cari="C3", tarih="2026-02-01"), R("sk3a", "supheli_kayitlari", cari="C3"), R("hata", "hatirlatma", tarih="2026-02-01"),
    o("duzenle", kaynak="PK", degisiklik={"taksit_karti": "TK1"}),       # S44 A: taksit kartı bağı EKLEME → kabul (yedekten)
    o("duzenle", kaynak="PT", degisiklik={"taksit_karti": "TK3"}),       # S44 A: BAŞKA KARTA → kabul (Silinenler'den; Z9)
    R("mod1", "moduller", tarih="2026-01-31"),
    R("g2c", "gecikmis", cari="C2", tarih="2026-02-02"), R("kt2c", "kartlar", cari="C2", tarih="2026-02-16"),
    o("duzenle", kaynak="PT", degisiklik={"taksit_karti": None}),        # S44 A: bağ KALDIRMA → kabul
    o("duzenle", kaynak="PN", degisiklik={"normal_cari": True}),         # S44 A: "Normal Cari Hesaba İşle" SEÇİLDİ → kabul (normal 3000 ≤ 120 bakiyesi 7000)
    o("duzenle", kaynak="PM", degisiklik={"normal_cari": False}),        # S44 A: seçim KALDIRILDI → kabul
    o("duzenle", kaynak="PK", degisiklik={"taksit_karti": None, "tarih": "2026-01-13"}),   # tarih de değişiyor → T12 red, bağ değişmez
    R("mu1", "mutabakat_uyarilari", tarih="2026-01-31"), MZ("mz", "2026-01-01", "2026-01-31"), R("mod", "moduller", tarih="2026-01-31"),
    R("g1", "gecikmis", cari="C1", tarih="2026-01-21"), R("g1c", "gecikmis", cari="C1", tarih="2026-02-02"), R("kt1", "kartlar", cari="C1", tarih="2026-02-02"),
    R("g2", "gecikmis", cari="C2", tarih="2026-02-02"), R("g2d", "gecikmis", cari="C2", tarih="2026-02-16"), R("kt2", "kartlar", cari="C2", tarih="2026-02-16"),
    R("g3", "gecikmis", cari="C3", tarih="2026-02-01"), R("g3b", "gecikmis", cari="C3", tarih="2026-03-01"), R("sk3", "supheli_kayitlari", cari="C3"),
    R("hat", "hatirlatma", tarih="2026-02-01"),
], {"A": {
    # S44 A (README V1–V4): taksit kartı bağı ve Normal Cari Hesaba İşle düzeltmesi de KABUL; kayıt kendi gününde yeniden türetilir (M1e, K3, karar (1), (2)).
    # Eski kâhin (bakım 6 X11 (a)): ilk düzeltmede senaryo hatası (susar). S44 B (T12 ile red): beş düzeltme de reddedilirdi (6 red; sayılar "önce" değerlerinde kalırdı).
    "redler": ["KASA_ACILIS_ONCE"],
    "mu0": _MU81, "mu1": _MU81,
    # ÖNCE — C1: TK1 F1'i tüketir (taksitler 01.02 / 01.03 / 01.04); PK 1000 bağsız 10.01 → S2: F2 (vade 20.01) kapanır. 21.01'de gecikmiş 0; 02.02'de 01.02 taksiti 1000
    "g1a/gecikmis": 0, "g1b/gecikmis": 1000,
    "kt1a": {"TK1": {"kapali": False, "taksitler": [{"vade": "2026-02-01", "tutar": 1000, "kalan": 1000}, {"vade": "2026-03-01", "tutar": 1000, "kalan": 1000},
                                                    {"vade": "2026-04-01", "tutar": 1000, "kalan": 1000}]}},
    # ÖNCE — C2: PT TK2'ye bağlı (11.01) → TK2'nin 01.02 taksiti kapanır; TK3 (Yeni Borç, 15.02) açık → 02.02'de 0, 16.02'de 1000
    "g2a/gecikmis": 0, "g2b/gecikmis": 1000,
    "kt2a": {"TK2": {"kapali": False, "taksitler": [{"vade": "2026-02-01", "tutar": 1000, "kalan": 0}, {"vade": "2026-03-01", "tutar": 1000, "kalan": 1000}]},
             "TK3": {"kapali": False, "taksitler": [{"vade": "2026-02-15", "tutar": 1000, "kalan": 1000}]}},
    "mod0/taksit_odenen|TK1": 0, "mod0/taksit_odenen|TK2": 1000, "mod0/taksit_odenen|TK3": 0,
    # ÖNCE — C3: PN 3000 K3 ile önce 128 (SA 8000 → 5000); PM 1000 Normal Cari → 120, bağsız 12.01 → F4'ün CH kısmı 2000 → 1000. 128 = 5000; 120 = 15000 − 8000 − 1000 = 6000
    "mz0/satirlar/128|C3/bakiye": 5000, "mz0/satirlar/120|C3/bakiye": 6000,
    "g3a/gecikmis": 1000, "g3a/supheli": 5000, "sk3a/0/id": "SA", "sk3a/0/kalan": 5000,
    "hata/otomatik": {}, "hata/supheli_etiketli": ["C3"], "hata/elle": {"C3": 1000},
    # ARA — PT TK3'e (başka karta): TK3'ün taksiti kapanır, TK2'nin iki taksiti açık → 02.02'de gecikmiş 1000; kart modülünde ödenen TK2 1000 → 0, TK3 0 → 1000
    "mod1/taksit_odenen|TK1": 1000, "mod1/taksit_odenen|TK2": 0, "mod1/taksit_odenen|TK3": 1000,
    "g2c/gecikmis": 1000,
    "kt2c": {"TK2": {"kapali": False, "taksitler": [{"vade": "2026-02-01", "tutar": 1000, "kalan": 1000}, {"vade": "2026-03-01", "tutar": 1000, "kalan": 1000}]},
             "TK3": {"kapali": False, "taksitler": [{"vade": "2026-02-15", "tutar": 1000, "kalan": 0}]}},
    # SONRA — C1 (kart bağı ekleme): PK TK1'in vadesi ilk gelen taksitini (01.02) kapatır; F2 kendi vadesiyle (20.01) açık → 21.01'de 1000, 02.02'de F2 1000
    "g1/gecikmis": 1000, "g1c/gecikmis": 1000,
    "kt1": {"TK1": {"kapali": False, "taksitler": [{"vade": "2026-02-01", "tutar": 1000, "kalan": 0}, {"vade": "2026-03-01", "tutar": 1000, "kalan": 1000},
                                                   {"vade": "2026-04-01", "tutar": 1000, "kalan": 1000}]}},
    # SONRA — C2 (bağ kaldırma): PT bağsız 11.01 → S2: açık kalemlerden vadesi ilk gelen TK2 01.02 taksiti kapanır (kural gereği aynı kartın taksiti); TK3 açık
    # → 02.02'de 0, 16.02'de 1000; kart modülünde ödenen TK2 = TK3 = 0 (tahsilat artık kart tahsilatı değil)
    "g2/gecikmis": 0, "g2d/gecikmis": 1000,
    "kt2": {"TK2": {"kapali": False, "taksitler": [{"vade": "2026-02-01", "tutar": 1000, "kalan": 0}, {"vade": "2026-03-01", "tutar": 1000, "kalan": 1000}]},
            "TK3": {"kapali": False, "taksitler": [{"vade": "2026-02-15", "tutar": 1000, "kalan": 1000}]}},
    "mod/taksit_odenen|TK1": 1000, "mod/taksit_odenen|TK2": 0, "mod/taksit_odenen|TK3": 0,
    # SONRA — C3: PN Normal Cari → A 120 3000, bağsız 10.01: F4'ün CH kısmı 2000 kapanır, F5 5000 → 4000; PM seçimsiz → K3 ile A 128 1000 (SA 8000 → 7000).
    # 128 = 7000; 120 = 15000 − 8000 − 3000 = 4000; 01.02'de gecikmiş 0, 01.03'te F5 4000; carinin toplamı (120 + 128) 11000 ve Kasa değişmedi
    "mz/satirlar/128|C3/bakiye": 7000, "mz/satirlar/120|C3/bakiye": 4000,
    "g3/gecikmis": 0, "g3/supheli": 7000, "g3b/gecikmis": 4000, "sk3/0/id": "SA", "sk3/0/kalan": 7000,
    "mod/cari|C3": 11000, "mod0/cari|C3": 11000, "mod/kasa": 16000, "mod0/kasa": 16000,
    # hatırlatma (S3 / S7): C1 F2 1000 otomatik; C3 şüpheli kaydı açık → etiketli, şüphesiz gecikmiş yok
    "hat/otomatik": {"C1": 1000}, "hat/supheli_etiketli": ["C3"], "hat/elle": {},
    # mizan: Kasa = 10000 + PK 1000 + PT 1000 + PN 3000 + PM 1000; 120|C1 = 4000 − 1000; 120|C2 = 3000 − 1000; 600 = −21000; 600.90 = −1000 (TK3 Yeni Borç, KG-2); 519 = −10000
    "mz/satirlar/100/bakiye": 16000, "mz/satirlar/120|C1/bakiye": 3000, "mz/satirlar/120|C2/bakiye": 2000,
    "mz/satirlar/600/bakiye": -21000, "mz/satirlar/600.90/bakiye": -1000, "mz/satirlar/519/bakiye": -10000,
    "mz0/satirlar/100/bakiye": 16000, "mz0/satirlar/120|C1/bakiye": 3000, "mz0/satirlar/120|C2/bakiye": 2000,
}}, aciklama="S44: geri yüklenmiş, Kasa açılışından önce tarihli Kasa kaydının taksit kartı bağı (ekleme / başka kart / kaldırma) ve Normal Cari Hesaba İşle seçimi "
             "(açma / kapama) tarih değişmeden düzeltilirse kabul; kart taksitleri, 120 / 128 ayrımı ve gecikmiş kayıt gününden yeniden kurulur; tarih de değişirse red.")

# ------------------------------------------------------------------------------------------------ S82 (kâhin bakımı 7; elle değerler model değiştirilmeden ÖNCE yazıldı)
_MU82 = [{"kod": "KASA_ACILIS_ONCESI_HAREKET", "kaynak": "PB", "tarih": "2026-01-10", "acilis": "2026-01-15"},
         {"kod": "KASA_ACILIS_ONCESI_HAREKET", "kaynak": "PT", "tarih": "2026-01-11", "acilis": "2026-01-15"}]
S("s82-s45-bagli-geri-yuklenen-kayit-cari", ["S45", "S44", "S40", "Z9", "S20", "S12", "T12", "G-7", "R-04", "H-04", "M1e", "karar (1)", "S2", "X9", "X10"], [
    o("satis_faturasi", "2026-01-05", id="F1", cari="C1", M=1000, K=0, vade="2026-01-31"),
    o("satis_faturasi", "2026-01-05", id="F4", cari="C2", M=2000, K=0),
    o("taksit_karti", "2026-01-05", id="TK1", cari="C2", kaynak="fatura", fatura="F4", toplam=2000,
      taksitler=[{"vade": "2026-02-01", "tutar": 1000}, {"vade": "2026-03-01", "tutar": 1000}]),
    o("satis_faturasi", "2026-01-06", id="F2", cari="C1", M=500, K=0, vade="2026-01-20"),
    o("satis_faturasi", "2026-01-06", id="F3", cari="C3", M=2000, K=0, vade="2026-01-20"),
    # C2: açılış yokken girilmiş taksit tahsilatı, Silinenler'den geri yüklenecek (Z9)
    o("tahsilat", "2026-01-11", id="PT", cari="C2", yol="nakit", tutar=1000, taksit_karti="TK1"),
    o("sil", kaynak="PT"),
    o("kasa_acilis", "2026-01-15", id="KA", tutar=10000),
    o("geri_yukle", kaynak="PT"),
    o("tahsilat", "2026-01-10", id="PB", cari="C1", yol="nakit", tutar=1000, fatura="F1", yedekten=True),   # Kapatılacak Fatura: F1
    R("mu0", "mutabakat_uyarilari", tarih="2026-01-31"), MZ("mz0", "2026-01-01", "2026-01-31"),
    R("g1a", "gecikmis", cari="C1", tarih="2026-01-21"), R("g3a", "gecikmis", cari="C3", tarih="2026-01-21"),
    R("g2a", "gecikmis", cari="C2", tarih="2026-02-02"), R("kt2a", "kartlar", cari="C2", tarih="2026-02-02"),
    o("duzenle", kaynak="PB", degisiklik={"cari": "C3"}),                                          # S45 A: bağlı → BAG_KALDIRILMALI
    o("duzenle", kaynak="PB", degisiklik={"cari": "C3", "tutar": 800, "aciklama": "Yanlış cari"}),  # S45 A: düzeltmenin TAMAMI red (tutar da yazılmaz)
    o("duzenle", kaynak="PB", degisiklik={"cari": "C3", "tarih": "2026-01-12"}),                   # tarih de değişiyor → T12 önce (KASA_ACILIS_ONCE)
    o("duzenle", kaynak="PT", degisiklik={"cari": "C1"}),                                          # S45 A: taksit kartıyla bağlı → BAG_KALDIRILMALI
    o("duzenle", kaynak="PB", degisiklik={"cari": "C1", "aciklama": "Kapatılacak fatura doğru"}),  # aynı cari: cari düzeltmesi değil → kabul (S40)
    R("mz1", "mizan", bas="2026-01-01", son="2026-01-31"), R("g1b", "gecikmis", cari="C1", tarih="2026-01-21"),
    R("g3b", "gecikmis", cari="C3", tarih="2026-01-21"), R("kt2b", "kartlar", cari="C2", tarih="2026-02-02"),
    o("duzenle", kaynak="PB", degisiklik={"fatura": None}),                                        # S44 A: önce bağ kaldırılır → kabul
    R("g1c", "gecikmis", cari="C1", tarih="2026-01-21"), R("ak1c", "acik_kalemler", cari="C1", tarih="2026-01-21"),
    o("duzenle", kaynak="PB", degisiklik={"cari": "C3"}),                                          # S40 A: artık bağsız → kabul
    o("duzenle", kaynak="PT", degisiklik={"taksit_karti": None}),                                  # S44 A: kart bağı kaldırılır → kabul
    R("mz3", "mizan", bas="2026-01-01", son="2026-01-31"), R("g1d", "gecikmis", cari="C1", tarih="2026-02-01"),
    R("g3d", "gecikmis", cari="C3", tarih="2026-01-21"), R("kt2d", "kartlar", cari="C2", tarih="2026-02-02"), R("mod3", "moduller", tarih="2026-01-31"),
    o("duzenle", kaynak="PT", degisiklik={"cari": "C1"}),                                          # S40 A: artık bağsız → kabul
    R("mu1", "mutabakat_uyarilari", tarih="2026-01-31"), MZ("mz", "2026-01-01", "2026-01-31"),
    R("g1", "gecikmis", cari="C1", tarih="2026-01-21"), R("g1e", "gecikmis", cari="C1", tarih="2026-02-01"), R("ak1", "acik_kalemler", cari="C1", tarih="2026-02-01"),
    R("g2", "gecikmis", cari="C2", tarih="2026-02-02"), R("kt2", "kartlar", cari="C2", tarih="2026-02-02"),
    R("g3", "gecikmis", cari="C3", tarih="2026-02-01"), R("ak3", "acik_kalemler", cari="C3", tarih="2026-02-01"),
    R("hat", "hatirlatma", tarih="2026-02-02"),
], {"A": {
    # S45 A (README V5–V8): geri yüklenmiş, açılış öncesi Kasa kaydı Kapatılacak Fatura ya da taksit kartıyla bağlıysa carisi "önce bağı kaldırın" ile RED (düzeltmenin tamamı);
    # bağ ayrı düzeltmeyle kaldırılınca (S44) cari düzeltmesi kabul (S40). Eski kâhin (bakım 6 X11 (b)): ilk cari düzeltmesinde senaryo hatası (susar).
    # S45 B (bağ düşer, kayıt yeni caride bağsız): ilk düzeltme kabul — PB C3'e geçer, F1 açılır; PT C1'e geçer, TK1'in 01.02 taksiti açılır (redler yalnız KASA_ACILIS_ONCE).
    "redler": ["BAG_KALDIRILMALI", "BAG_KALDIRILMALI", "KASA_ACILIS_ONCE", "BAG_KALDIRILMALI"],
    "mu0": _MU82, "mu1": _MU82,
    # ÖNCE: C1 PB F1'e bağlı → F1 kapalı, F2 500 (vade 20.01) açık; C3 F3 2000 açık; C2 PT TK1'in 01.02 taksitini kapatır
    "g1a/gecikmis": 500, "g3a/gecikmis": 2000, "g2a/gecikmis": 0,
    "kt2a": {"TK1": {"kapali": False, "taksitler": [{"vade": "2026-02-01", "tutar": 1000, "kalan": 0}, {"vade": "2026-03-01", "tutar": 1000, "kalan": 1000}]}},
    "mz0/satirlar/100/bakiye": 12000, "mz0/satirlar/120|C1/bakiye": 500, "mz0/satirlar/120|C2/bakiye": 1000, "mz0/satirlar/120|C3/bakiye": 2000,
    # REDLERDEN SONRA hiçbir şey değişmedi (tutar 800 de yazılmadı: Kasa 12000, 120|C1 500)
    "mz1/satirlar/100/bakiye": 12000, "mz1/satirlar/120|C1/bakiye": 500, "mz1/satirlar/120|C2/bakiye": 1000, "mz1/satirlar/120|C3/bakiye": 2000,
    "g1b/gecikmis": 500, "g3b/gecikmis": 2000,
    "kt2b": {"TK1": {"kapali": False, "taksitler": [{"vade": "2026-02-01", "tutar": 1000, "kalan": 0}, {"vade": "2026-03-01", "tutar": 1000, "kalan": 1000}]}},
    # bağ kaldırıldı (S44): PB bağsız 10.01 → S2: F2 (vade 20.01) 500 kapanır, F1 (vade 31.01) 500 açık → 21.01'de gecikmiş 0
    "g1c/gecikmis": 0, "ak1c": [{"k": "fatura:F1", "tur": "fatura", "kalan": 500, "vade": "2026-01-31", "tarih": "2026-01-05"}],
    # PB C3'e (S40, X9): C1 F1 1000 + F2 500 açık → 01.02'de 1500; C3 F3 − PB 1000 = 1000 → 21.01'de 1000. PT bağsız: S2 ile TK1'in 01.02 taksitini yine kapatır,
    # kart modülünde ödenen 0
    "mz3/satirlar/120|C1/bakiye": 1500, "mz3/satirlar/120|C3/bakiye": 1000, "mz3/satirlar/120|C2/bakiye": 1000,
    "g1d/gecikmis": 1500, "g3d/gecikmis": 1000,
    "kt2d": {"TK1": {"kapali": False, "taksitler": [{"vade": "2026-02-01", "tutar": 1000, "kalan": 0}, {"vade": "2026-03-01", "tutar": 1000, "kalan": 1000}]}},
    "mod3/taksit_odenen|TK1": 0,
    # SONRA: PT C1'e (S40): C1'de 11.01 bağsız 1000 → S2: F2 500 kapanır, F1 500 açık (vade 31.01) → 21.01'de 0, 01.02'de 500; C2'de TK1'in iki taksiti açık → 02.02'de 1000
    "g1/gecikmis": 0, "g1e/gecikmis": 500, "ak1": [{"k": "fatura:F1", "tur": "fatura", "kalan": 500, "vade": "2026-01-31", "tarih": "2026-01-05"}],
    "g2/gecikmis": 1000,
    "kt2": {"TK1": {"kapali": False, "taksitler": [{"vade": "2026-02-01", "tutar": 1000, "kalan": 1000}, {"vade": "2026-03-01", "tutar": 1000, "kalan": 1000}]}},
    "g3/gecikmis": 1000, "ak3": [{"k": "fatura:F3", "tur": "fatura", "kalan": 1000, "vade": "2026-01-20", "tarih": "2026-01-06"}],
    "hat/otomatik": {"C1": 500, "C2": 1000, "C3": 1000}, "hat/supheli_etiketli": [], "hat/elle": {},
    # mizan: Kasa = 10000 + 1000 + 1000; 120|C1 = 1500 − 1000; 120|C2 = 2000; 120|C3 = 2000 − 1000; 600 = −5500; 519 = −10000
    "mz/satirlar/100/bakiye": 12000, "mz/satirlar/120|C1/bakiye": 500, "mz/satirlar/120|C2/bakiye": 2000, "mz/satirlar/120|C3/bakiye": 1000,
    "mz/satirlar/600/bakiye": -5500, "mz/satirlar/519/bakiye": -10000,
}}, aciklama="S45: geri yüklenmiş, Kasa açılışından önce tarihli Kasa kaydı Kapatılacak Fatura ya da taksit kartıyla bağlıysa carisinin düzeltilmesi 'önce bağı kaldırın' "
             "ile reddedilir (tutar / açıklama da yazılmaz); aynı cari kabul; bağ ayrı düzeltmeyle kaldırılınca cari düzeltmesi kabul; tarih de değişirse T12 önce.")

# ================================================================================================ kâhin bakımı 8 (S47–S53, B5, B6, B11, B14)
# Elle değerler model DEĞİŞTİRİLMEDEN ÖNCE yazıldı (README "Kâhin bakımı 8" W1–W19); hesaplar yorum satırlarında.

# ------------------------------------------------------------------------------------------------ S83: S47 + B6 (KG-16 "Açılış Olabilir" bekleyişi)
_AO83 = [("BYA", "C1", "borc", 1000, "2026-01-02"), ("BYB", "C2", "borc", 2000, "2026-01-02"), ("BYC", "C3", "borc", 3000, "2026-01-03"),
         ("AYD", "T1", "alacak", 4000, "2026-01-03")]


def _ao(satirlar, durumlar):
    return [{"kaynak": k, "cari": c, "yon": y, "tutar": t, "tarih": d, "durum": durumlar[k]} for (k, c, y, t, d) in satirlar]


S("s83-s47-b6-acilis-olabilir-bekleyis", ["S47", "B6", "KG-16", "M-02", "M-03", "C-01", "C-02", "M-11", "§7.4", "W1", "W2", "W3", "W5"], [
    # göç verisi (yedekten): B6 eşleşmesi — baştaki boşluk, Türkçe küçük harf, ç / ı / ş katlama; "Devir" / "Devreden" / ortada "açılış" girmez
    o("borc_yaz", "2026-01-02", id="BYA", cari="C1", tutar=1000, aciklama="AÇILIŞ", yedekten=True),
    o("borc_yaz", "2026-01-02", id="BYB", cari="C2", tutar=2000, aciklama="  Açilis farkı", yedekten=True),
    o("borc_yaz", "2026-01-03", id="BYC", cari="C3", tutar=3000, aciklama="ACILIS", yedekten=True),
    o("alacak_yaz", "2026-01-03", id="AYD", cari="T1", tutar=4000, aciklama="Açılışlar", yedekten=True),
    o("borc_yaz", "2026-01-04", id="BYE", cari="C1", tutar=500, aciklama="Devir bakiyesi", yedekten=True),
    o("borc_yaz", "2026-01-04", id="BYF", cari="C2", tutar=700, aciklama="Devreden", yedekten=True),
    o("borc_yaz", "2026-01-05", id="BYG", cari="C3", tutar=300, aciklama="Yeniden açılış", yedekten=True),
    o("borc_yaz", "2026-01-06", id="BYH", cari="C1", tutar=900, aciklama="Açılış bakiyesi"),      # 2.5.0'da girildi: aday DEĞİL (W1)
    o("satis_faturasi", "2026-02-01", id="F1", cari="C1", M=5000, K=0, vade="2026-02-10"),
    MZ("mz0", "2026-01-01", "2026-02-28"), GT("gt0", "2026-01-01", "2026-02-28"), BIL("bil0", "2026-02-28"),
    R("ao0", "acilis_olabilir", tarih="2026-02-28"), R("g1a", "gecikmis", cari="C1", tarih="2026-02-11"),
    o("acilis_onayla", kaynak="BYA", karar="onay"),
    o("acilis_onayla", kaynak="BYB", karar="red"),
    o("acilis_onayla", kaynak="AYD", karar="red"),
    MZ("mz1", "2026-01-01", "2026-02-28"), BIL("bil1", "2026-02-28"), R("ao1", "acilis_olabilir", tarih="2026-02-28"),
    R("g1b", "gecikmis", cari="C1", tarih="2026-02-11"),
    o("acilis_onayla", kaynak="BYC", karar="onay"),
    BIL("bil2", "2026-02-28"), R("ao2", "acilis_olabilir", tarih="2026-02-28"),
    o("acilis_eslestir", tarih="2026-02-28", satirlar=[{"hesap": "500", "alacak": 4000}]),
    BIL("bil3", "2026-02-28"), GT("gt", "2026-01-01", "2026-02-28"),
], {"A": {
    # BEKLERKEN (S47 A, W2): dört aday 519'da — BYA 1000, BYB 2000, BYC 3000 borçlu (B CH / A 519), AYD 4000 alacaklı (B 519 / A 320|T1):
    # 519 = −1000 − 2000 − 3000 + 4000 = −2000. Aday olmayanlar C-01: BYE 500 + BYF 700 + BYG 300 + BYH 900 = 2400 → 602.90
    "mz0/satirlar/519/bakiye": -2000, "mz0/satirlar/602.90/bakiye": -2400, "mz0/satirlar/120|C1/bakiye": 7400,
    "mz0/satirlar/120|C2/bakiye": 2700, "mz0/satirlar/120|C3/bakiye": 3300, "mz0/satirlar/320|T1/bakiye": -4000, "mz0/satirlar/600/bakiye": -5000,
    "gt0/kalemler/A": 7400, "gt0/kalemler/DNK": 7400,
    # Bilanço: Aktif I.C 13400 = Pasif III.B 4000 + V.G 2000 + V.F 7400; Kesin Değil "Onay Bekliyor" (W3) + G ≠ 0
    "bil0/aktif/I.C": 13400, "bil0/pasif/III.B": 4000, "bil0/pasif/V.G": 2000, "bil0/pasif/V.F": 7400, "bil0/aktif_toplam": 13400,
    "bil0/kesin_degil": ["ACILIS_OLABILIR_ONAY_BEKLIYOR", "TAMAMLANMAMIS_ACILIS"],
    "ao0": _ao(_AO83, {"BYA": "bekliyor", "BYB": "bekliyor", "BYC": "bekliyor", "AYD": "bekliyor"}),
    # onay gecikmişi değiştirmez (CH satırı aynı): C1 BYA 1000 (01-02) + BYE 500 + BYH 900 + F1 5000 (vade 02-10) → 11.02'de 7400
    "g1a/gecikmis": 7400, "g1b/gecikmis": 7400,
    # BYA onay (519 kalır), BYB red → 602.90, AYD red → C-02 B 770.90 / A 320|T1 (T1 şüphelisiz: K3 yok); BYC bekliyor
    # 519 = −1000 − 3000 = −4000; 602.90 = −2400 − 2000 = −4400; 770.90 = 4000; V.F = 4400 + 5000 − 4000 = 5400
    "mz1/satirlar/519/bakiye": -4000, "mz1/satirlar/602.90/bakiye": -4400, "mz1/satirlar/770.90/bakiye": 4000, "mz1/satirlar/320|T1/bakiye": -4000,
    "bil1/pasif/V.G": 4000, "bil1/pasif/V.F": 5400, "bil1/kesin_degil": ["ACILIS_OLABILIR_ONAY_BEKLIYOR", "TAMAMLANMAMIS_ACILIS"],
    "ao1": _ao(_AO83, {"BYA": "onaylandi", "BYB": "reddedildi", "BYC": "bekliyor", "AYD": "reddedildi"}),
    # BYC onay: bekleyen kalmadı → "Onay Bekliyor" düşer; G = −4000 ≠ 0 kalır
    "bil2/pasif/V.G": 4000, "bil2/kesin_degil": ["TAMAMLANMAMIS_ACILIS"],
    "ao2": _ao(_AO83, {"BYA": "onaylandi", "BYB": "reddedildi", "BYC": "onaylandi", "AYD": "reddedildi"}),
    # eşleştirme 4000 → 500: G = 0 → Kesin Değil yok; Pasif III.B 4000 + V.A 4000 + V.F 5400 = 13400
    "bil3/kesin_degil": [], "bil3/pasif/V.A": 4000, "bil3/pasif/V.G": 0, "bil3/pasif_toplam": 13400,
    "gt/kalemler/A": 9400, "gt/kalemler/E": 4000, "gt/kalemler/DNK": 5400, "gt/hesaplar/602.90": 4400, "gt/hesaplar/770.90": 4000,
    "acilis_olabilir": ["AYD", "BYA", "BYB", "BYC"], "redler": [],
}}, aciklama="S47: göç verisindeki 'Açılış…' açıklamalı işaretsiz Borç / Alacak Yaz onaya kadar 519'da, Bilanço 'Kesin Değil — Onay Bekliyor'; onay 519, red 602.90 / 770.90; "
             "B6 eşleşmesi (Türkçe küçük harf + ç/ı/ş katlama; Devir / Devreden girmez); 2.5.0'da girilen 'Açılış…' Borç Yaz aday değil.")

# ------------------------------------------------------------------------------------------------ S84: S48 (karşılıksız dönen carisiz açılış evrakı)
S("s84-s48-carisiz-acilis-evraki-karsiliksiz", ["S48", "M-08", "Ç-07", "M-11", "M1c", "S1", "§7.4", "W6", "W7"], [
    o("evrak_acilis", "2026-01-01", evrak="CK1", evrak_turu="cek", yon="alinan", durum="portfoy", tutar=10000),
    o("evrak_acilis", "2026-01-01", evrak="CK2", evrak_turu="cek", yon="alinan", durum="tahsilde", tutar=5000, banka="B1"),
    o("evrak_acilis", "2026-01-01", evrak="SN1", evrak_turu="senet", yon="alinan", durum="portfoy", tutar=3000),
    o("evrak_acilis", "2026-01-01", evrak="CK3", evrak_turu="cek", yon="alinan", durum="portfoy", tutar=2000, cari="C2"),   # carili (keşideci eşleşmiş)
    o("acilis_eslestir", tarih="2026-01-01", satirlar=[{"hesap": "500", "alacak": 20000}]),
    BIL("bil0", "2026-01-01"),
    o("evrak_karsiliksiz", "2026-02-10", id="KC1", evrak="CK1", cari="C1"),      # program cariyi sordu: C1 seçildi
    o("evrak_karsiliksiz", "2026-02-15", id="KC2", evrak="CK2"),                 # seçilmedi (bankada tahsildeydi)
    o("evrak_karsiliksiz", "2026-02-20", id="KS1", evrak="SN1", cari="C3"),      # senet, C3 seçildi
    o("evrak_karsiliksiz", "2026-02-25", id="KC3", evrak="CK3"),                 # carili evrak: Ç-07 aynen (C2)
    MZ("mz", "2026-01-01", "2026-02-28"), GT("gt", "2026-01-01", "2026-02-28"), BIL("bil", "2026-02-28"),
    R("g1a", "gecikmis", cari="C1", tarih="2026-02-10"), R("g1b", "gecikmis", cari="C1", tarih="2026-02-11"),
    R("ak1", "acik_kalemler", cari="C1", tarih="2026-02-11"), R("hat", "hatirlatma", tarih="2026-02-28"),
    R("mod", "moduller", tarih="2026-02-28"),
], {"A": {
    # açılış: 101.01 12000 + 101.02 5000 + 121.01 3000 = 20000 / A 519; eşleştirme 519 → 500 (G = 0)
    "bil0/aktif/I.A": 17000, "bil0/aktif/I.C": 3000, "bil0/aktif_toplam": 20000, "bil0/pasif/V.A": 20000, "bil0/kesin_degil": [],
    # KC1: B 120|C1 / A 101.01 10000 (cari borçlanır); KC2: B 519 / A 101.02 5000 (açılış geri alınmış); KS1: B 120|C3 / A 121.01 3000; KC3: B 120|C2 / A 101.01 2000
    "mz/satirlar/101.01/bakiye": 0, "mz/satirlar/101.02/bakiye": 0, "mz/satirlar/121.01/bakiye": 0,
    "mz/satirlar/120|C1/bakiye": 10000, "mz/satirlar/120|C2/bakiye": 2000, "mz/satirlar/120|C3/bakiye": 3000,
    "mz/satirlar/519/bakiye": 5000, "mz/satirlar/500/bakiye": -20000, "mz/satirlar/770.90/bakiye": 0, "mz/satirlar/770/bakiye": 0,
    # gelir / gider yok (S48 B'nin 770.90'ı, C'nin 770'i değil)
    "gt/kalemler/A": 0, "gt/kalemler/E": 0, "gt/kalemler/DNK": 0,
    # Bilanço: Aktif I.C 15000 = Pasif V.A 20000 + V.G −5000 (519 borçlu); G ≠ 0 → Tamamlanmamış Açılış (eşleştirme yeniden gerekir)
    "bil/aktif/I.C": 15000, "bil/aktif_toplam": 15000, "bil/pasif/V.A": 20000, "bil/pasif/V.G": -5000, "bil/pasif_toplam": 15000,
    "bil/kesin_degil": ["TAMAMLANMAMIS_ACILIS"],
    # TYK: karşılıksız ayrı borç kalemi (M1c), vade = karşılıksız günü (S1 A) → 10.02'de 0, 11.02'de 10000
    "g1a/gecikmis": 0, "g1b/gecikmis": 10000,
    "ak1": [{"k": "karsiliksiz:KC1", "tur": "karsiliksiz", "kalan": 10000, "vade": "2026-02-10", "tarih": "2026-02-10"}],
    "hat/otomatik": {"C1": 10000, "C2": 2000, "C3": 3000}, "hat/supheli_etiketli": [], "hat/elle": {},
    "mod/cari|C1": 10000, "mod/cari|C2": 2000, "mod/cari|C3": 3000,
    "redler": [],
}}, aciklama="S48: karşılıksız dönen carisiz açılış evrakında program cariyi sorar — seçilirse cari borçlanır (Ç-07, ayrı borç kalemi), seçilmezse B 519 / A 101; "
             "carili açılış evrakı Ç-07 aynen.")

# ------------------------------------------------------------------------------------------------ S85: S49 (formdan carisiz evrak, açılış değil)
S("s85-s49-formdan-carisiz-evrak", ["S49", "KG-3", "K-02", "Ç-04", "Ç-06", "Ç-10", "G-8", "W8"], [
    o("banka_acilis", "2026-01-01", banka="B1", tutar=10000),
    o("carisiz_evrak", "2026-03-10", id="CE1", evrak="CK5", evrak_turu="cek", yon="alinan", tutar=5000),
    o("carisiz_evrak", "2026-03-11", id="CE2", evrak="SN5", evrak_turu="senet", yon="alinan", tutar=2000),
    o("carisiz_evrak", "2026-03-12", id="CE3", evrak="VC5", evrak_turu="cek", yon="verilen", tutar=3000, banka="B1"),
    o("carisiz_evrak", "2026-03-13", id="CE4", evrak="VS5", evrak_turu="senet", yon="verilen", tutar=1000),
    MZ("mz0", "2026-03-01", "2026-03-13"),
    o("odeme", "2026-03-15", cari="T1", yol="ciro", evrak="SN5"),
    o("evrak_tahsil", "2026-03-20", evrak="CK5", yol="kasa"),
    o("verilen_evrak_ode", "2026-03-25", evrak="VC5"),
    MZ("mz", "2026-01-01", "2026-03-31"), GT("gt", "2026-01-01", "2026-03-31"), BIL("bil", "2026-03-31"),
], {"A": {
    # alınan: B 101.01 5000 / A 649.90; B 121.01 2000 / A 649.90 · verilen: B 770.90 3000 / A 103; B 770.90 1000 / A 321
    "mz0/satirlar/101.01/bakiye": 5000, "mz0/satirlar/121.01/bakiye": 2000, "mz0/satirlar/649.90/bakiye": -7000,
    "mz0/satirlar/770.90/bakiye": 4000, "mz0/satirlar/103/bakiye": -3000, "mz0/satirlar/321/bakiye": -1000,
    # dönem içinde 519 hareketi yok (banka açılışı 01.01 devirde; ilk yazımda "519/bakiye": 0 yanlıştı — mizan bakiyesi devri içerir)
    "mz0/satirlar/519/alacak": 0, "mz0/satirlar/602/bakiye": 0, "mz0/satirlar/770/bakiye": 0,
    # sonra: SN5 T1'e ciro (B 320|T1 / A 121.01 2000), CK5 Kasa'dan tahsil (B 100 / A 101.01 5000), VC5 ödendi (B 103 / A 102.B1 3000)
    "mz/satirlar/102.B1/bakiye": 7000, "mz/satirlar/100/bakiye": 5000, "mz/satirlar/101.01/bakiye": 0, "mz/satirlar/121.01/bakiye": 0,
    "mz/satirlar/103/bakiye": 0, "mz/satirlar/321/bakiye": -1000, "mz/satirlar/320|T1/bakiye": 2000, "mz/satirlar/649.90/bakiye": -7000,
    "mz/satirlar/770.90/bakiye": 4000, "mz/satirlar/519/bakiye": -10000,
    # GT: F 7000 (649.90), E 4000 (770.90 → 632); DNK = 7000 − 4000 = 3000
    "gt/kalemler/F": 7000, "gt/kalemler/E": 4000, "gt/kalemler/DNK": 3000, "gt/hesaplar/649.90": 7000, "gt/hesaplar/770.90": 4000,
    # Bilanço: I.A 100 5000 + 102.B1 7000 = 12000; borçlu 320|T1 → I.E 2000 (159); Pasif III.B 321 1000 + V.G 10000 + V.F 3000
    "bil/aktif/I.A": 12000, "bil/aktif/I.E": 2000, "bil/aktif_toplam": 14000, "bil/pasif/III.B": 1000, "bil/pasif/V.G": 10000,
    "bil/pasif/V.F": 3000, "bil/kesin_degil": ["TAMAMLANMAMIS_ACILIS"], "redler": [],
}}, aciklama="S49: formdan carisiz (açılış dışı) alınan evrak 649.90, verilen 770.90; tahsil, ciro, ödeme cari gerektirmeden aynen.")

# ------------------------------------------------------------------------------------------------ S86: S50 (tek kuyruk — kart seçilmeden tahsilat taksiti kapatır)
S("s86-s50-tek-kuyruk-kart-taksiti", ["S50", "M1a", "M1e", "S2", "karar (1)", "H-03", "H-04", "H-06", "KG-5", "W11"], [
    # C2: iki ayrı kart, aynı vadeli (01.02) taksitler — eşit vadede belge (kart) tarihi
    o("taksit_karti", "2026-01-01", id="TKa", cari="C2", kaynak="yeni_borc", toplam=1200,
      taksitler=[{"vade": "2026-02-01", "tutar": 600}, {"vade": "2026-03-01", "tutar": 600}]),
    o("taksit_karti", "2026-01-05", id="TKb", cari="C2", kaynak="yeni_borc", toplam=800,
      taksitler=[{"vade": "2026-02-01", "tutar": 400}, {"vade": "2026-04-01", "tutar": 400}]),
    # C3: Excel kartı + fatura; üç kart seçilmeden tahsilat (sonuncusu vadesi GELMEMİŞ taksiti kapatır)
    o("taksit_excel", "2026-01-15", id="TE1", cari="C3", toplam=2000, odenen=0,
      taksitler=[{"vade": "2026-02-01", "tutar": 1000}, {"vade": "2026-03-01", "tutar": 1000}]),
    o("satis_faturasi", "2026-01-20", id="F3", cari="C3", M=1000, K=0, vade="2026-02-10"),
    o("tahsilat", "2026-02-05", id="P3a", cari="C3", yol="havale", banka="B1", tutar=1000),
    R("g3a", "gecikmis", cari="C3", tarih="2026-02-11"),
    o("tahsilat", "2026-02-20", id="P3b", cari="C3", yol="havale", banka="B1", tutar=1000),
    R("g3b", "gecikmis", cari="C3", tarih="2026-02-21"),
    o("tahsilat", "2026-02-22", id="P3c", cari="C3", yol="havale", banka="B1", tutar=500),
    # C1: Yeni Borç kartı + vadesi sonra gelen fatura
    o("taksit_karti", "2026-02-01", id="TK1", cari="C1", kaynak="yeni_borc", toplam=3000,
      taksitler=[{"vade": "2026-03-01", "tutar": 1000}, {"vade": "2026-04-01", "tutar": 1000}, {"vade": "2026-05-01", "tutar": 1000}]),
    o("satis_faturasi", "2026-02-01", id="F1", cari="C1", M=2000, K=0, vade="2026-03-15"),
    o("tahsilat", "2026-03-10", id="P1", cari="C1", yol="nakit", tutar=1500),
    o("tahsilat", "2026-03-10", id="P2a", cari="C2", yol="nakit", tutar=1500),
    o("tahsilat", "2026-03-15", id="P2b", cari="C2", yol="nakit", tutar=200, taksit_karti="TKb"),   # kart tahsilatı (bağ): TKb'nin ilk açık taksiti
    R("kt1", "kartlar", cari="C1", tarih="2026-03-10"), R("ak1", "acik_kalemler", cari="C1", tarih="2026-03-10"),
    R("g1a", "gecikmis", cari="C1", tarih="2026-03-16"), R("g1b", "gecikmis", cari="C1", tarih="2026-04-02"),
    R("kt3", "kartlar", cari="C3", tarih="2026-03-02"), R("g3c", "gecikmis", cari="C3", tarih="2026-03-02"),
    R("kt2", "kartlar", cari="C2", tarih="2026-03-16"), R("g2a", "gecikmis", cari="C2", tarih="2026-03-11"),
    R("g2b", "gecikmis", cari="C2", tarih="2026-04-02"),
    R("mod", "moduller", tarih="2026-03-31"), R("hat", "hatirlatma", tarih="2026-03-16"), MZ("mz", "2026-01-01", "2026-03-31"),
], {"A": {
    # C1: P1 1500 (10.03) açık borçlara S2 ile: TK1 01.03 taksiti 1000 (vadesi önce gelen) + F1 (vade 15.03) 500 → F1 1500 açık
    "kt1": {"TK1": {"kapali": False, "taksitler": [{"vade": "2026-03-01", "tutar": 1000, "kalan": 0}, {"vade": "2026-04-01", "tutar": 1000, "kalan": 1000},
                                                    {"vade": "2026-05-01", "tutar": 1000, "kalan": 1000}]}},
    "ak1": [{"k": "fatura:F1", "tur": "fatura", "kalan": 1500, "vade": "2026-03-15", "tarih": "2026-02-01"},
            {"k": "kart:TK1", "tur": "taksit", "kalan": 1000, "vade": "2026-04-01", "tarih": "2026-02-01"},
            {"k": "kart:TK1", "tur": "taksit", "kalan": 1000, "vade": "2026-05-01", "tarih": "2026-02-01"}],
    "g1a/gecikmis": 1500, "g1b/gecikmis": 2500,
    # C3: P3a → TE1 01.02 (vadesi geçmiş taksit, F3'ten önce); 11.02'de F3 1000 gecikmiş; P3b → F3; 21.02'de 0; P3c 500 → TE1 01.03 (vadesi GELMEMİŞ — tek kuyruk)
    "g3a/gecikmis": 1000, "g3b/gecikmis": 0,
    "kt3": {"TE1": {"kapali": False, "taksitler": [{"vade": "2026-02-01", "tutar": 1000, "kalan": 0}, {"vade": "2026-03-01", "tutar": 1000, "kalan": 500}]}},
    "g3c/gecikmis": 500,
    # C2: P2a 1500 → TKa 01.02 600 (kart 01.01) + TKb 01.02 400 (kart 01.05) + TKa 01.03 500; P2b 200 (TKb'ye bağlı) → TKb 04.01
    "kt2": {"TKa": {"kapali": False, "taksitler": [{"vade": "2026-02-01", "tutar": 600, "kalan": 0}, {"vade": "2026-03-01", "tutar": 600, "kalan": 100}]},
            "TKb": {"kapali": False, "taksitler": [{"vade": "2026-02-01", "tutar": 400, "kalan": 0}, {"vade": "2026-04-01", "tutar": 400, "kalan": 200}]}},
    "g2a/gecikmis": 100, "g2b/gecikmis": 300,
    # kart modülü sayacı yalnız karta bağlı tahsilat (W11)
    "mod/taksit_odenen|TKb": 200, "mod/taksit_odenen|TKa": 0, "mod/taksit_odenen|TK1": 0, "mod/taksit_odenen|TE1": 0,
    "hat/otomatik": {"C1": 1500, "C2": 100, "C3": 500}, "hat/supheli_etiketli": [], "hat/elle": {},
    "mz/satirlar/120|C1/bakiye": 3500, "mz/satirlar/120|C2/bakiye": 300, "mz/satirlar/120|C3/bakiye": 500, "mz/satirlar/600.90/bakiye": -5000,
    "mz/satirlar/600/bakiye": -3000, "mz/satirlar/519/bakiye": -2000, "mz/satirlar/100/bakiye": 3200, "mz/satirlar/102.B1/bakiye": 2500,
    "redler": [],
}}, aciklama="S50: kart seçilmeden alınan tahsilat tek kuyrukta vadesi önce gelen açık kalemi kapatır — ayrı taksit kartının vadesi gelmiş (ve S2 ile gelmemiş) taksiti dahil; "
             "kart tahsilatı kendi kartına; Taksitler (kartlar) ve gecikmiş bunu gösterir.")

# ------------------------------------------------------------------------------------------------ S87: S51 (Silinenler'den geri alınan açılış)
_AO87 = [("AC1", "C1", "borc", 5000, "2026-01-01"), ("AC4", "C2", "borc", 3000, "2026-01-01"), ("BY7", "C3", "borc", 800, "2026-01-06")]
S("s87-s51-geri-alinan-acilis", ["S51", "S47", "KG-16", "B8", "G-7", "R-04", "M-02", "M-03", "C-01", "W10"], [
    o("cari_acilis", "2026-01-01", id="AC1", cari="C1", yon="borc", tutar=5000),
    o("sil", kaynak="AC1"),
    o("cari_acilis", "2026-01-01", id="AC2", cari="C1", yon="borc", tutar=6000),
    o("geri_yukle", kaynak="AC1"),                  # cari başka açılışla (AC2) → "Açılış Olabilir"
    o("cari_acilis", "2026-01-01", id="AC3", cari="C3", yon="alacak", tutar=2000),
    o("sil", kaynak="AC3"),
    o("geri_yukle", kaynak="AC3"),                  # başka açılış yok → G-7 aynen (açılış; aday değil)
    o("cari_acilis", "2026-01-01", id="AC4", cari="C2", yon="borc", tutar=3000),
    o("sil", kaynak="AC4"),
    o("cari_acilis", "2026-01-01", id="AC5", cari="C2", yon="borc", tutar=1000),
    o("geri_yukle", kaynak="AC4"),                  # cari başka açılışla (AC5) → "Açılış Olabilir"
    o("borc_yaz", "2026-01-05", id="BY6", cari="C1", tutar=700, aciklama="Açılış farkı"),   # 2.5.0 kaydı: geri alınsa da aday değil (W1, W10)
    o("sil", kaynak="BY6"),
    o("geri_yukle", kaynak="BY6"),
    o("borc_yaz", "2026-01-06", id="BY7", cari="C3", tutar=800, aciklama="Açılış bakiyesi", yedekten=True),   # B8: eski kayıt, geri alınınca da aday
    o("sil", kaynak="BY7"),
    o("geri_yukle", kaynak="BY7"),
    MZ("mz0", "2026-01-01", "2026-01-31"), BIL("bil0", "2026-01-31"), R("ao0", "acilis_olabilir", tarih="2026-01-31"),
    o("acilis_onayla", kaynak="AC1", karar="red"),
    o("acilis_onayla", kaynak="AC4", karar="onay"),
    o("acilis_onayla", kaynak="BY7", karar="onay"),
    MZ("mz1", "2026-01-01", "2026-01-31"), BIL("bil1", "2026-01-31"), R("ao1", "acilis_olabilir", tarih="2026-01-31"),
    GT("gt1", "2026-01-01", "2026-01-31"), R("g1", "gecikmis", cari="C1", tarih="2026-02-01"),
], {"A": {
    # BEKLERKEN: AC1 5000, AC4 3000, BY7 800 adaylar 519'da (S47); AC2 6000, AC5 1000, AC3 −2000 açılış 519; BY6 602.90
    # 519 = −5000 − 6000 + 2000 − 3000 − 1000 − 800 = −13800
    "mz0/satirlar/519/bakiye": -13800, "mz0/satirlar/602.90/bakiye": -700, "mz0/satirlar/120|C1/bakiye": 11700,
    "mz0/satirlar/120|C2/bakiye": 4000, "mz0/satirlar/120|C3/bakiye": -1200,
    # Bilanço: Aktif I.C 15700 = Pasif III.D 1200 (alacaklı C3) + V.G 13800 + V.F 700
    "bil0/aktif/I.C": 15700, "bil0/pasif/III.D": 1200, "bil0/pasif/V.G": 13800, "bil0/pasif/V.F": 700,
    "bil0/kesin_degil": ["ACILIS_OLABILIR_ONAY_BEKLIYOR", "TAMAMLANMAMIS_ACILIS"],
    "ao0": _ao(_AO87, {"AC1": "bekliyor", "AC4": "bekliyor", "BY7": "bekliyor"}),
    # AC1 red → C-01 B 120|C1 / A 602.90 5000; AC4, BY7 onay → 519. 519 = −13800 + 5000 = −8800; 602.90 = −5700
    "mz1/satirlar/519/bakiye": -8800, "mz1/satirlar/602.90/bakiye": -5700,
    "bil1/pasif/V.G": 8800, "bil1/pasif/V.F": 5700, "bil1/kesin_degil": ["TAMAMLANMAMIS_ACILIS"],
    "ao1": _ao(_AO87, {"AC1": "reddedildi", "AC4": "onaylandi", "BY7": "onaylandi"}),
    "gt1/kalemler/A": 5700, "gt1/kalemler/DNK": 5700,
    "g1/gecikmis": 11700,
    "acilis_olabilir": ["AC1", "AC4", "BY7"], "redler": [],
}}, aciklama="S51: Silinenler'den geri alınan cari açılışı, carinin başka açılışı varken 'Açılış Olabilir' listesine girer (onaya kadar 519); başka açılış yoksa aynen; "
             "geri alınan 2.5.0 Borç Yaz'ı aday olmaz, eski kayıt (yedekten) aday kalır.")

# ------------------------------------------------------------------------------------------------ S88: S52 (Ödeme Sözü)
def _hat(t, oto, soz=None, sus=None):
    x = {"tarih": t, "otomatik": oto, "supheli_etiketli": [], "elle": {}}
    if soz:
        x["odeme_sozu_var"] = soz
    if sus:
        x["kahin_susuyor"] = [{"cari": c, "neden": n} for c, n in sus]
    return x


S("s88-s52-odeme-sozu", ["S52", "B1", "S1", "M1f", "G-5", "S7", "W12", "W13", "W14", "S72", "S73", "P1", "P2"], [
    o("satis_faturasi", "2026-02-01", id="F1", cari="C1", M=1000, K=0, vade="2026-03-01"),
    o("satis_faturasi", "2026-02-02", id="F2", cari="C2", M=800, K=0, vade="2026-03-01"),
    o("satis_faturasi", "2026-02-03", id="F3", cari="C3", M=500, K=0, vade="2026-02-15"),
    o("satis_faturasi", "2026-02-04", id="F4", cari="C3", M=300, K=0, vade="2026-03-25"),
    R("hat0", "hatirlatma", tarih="2026-03-09"),
    o("odeme_sozu", "2026-03-10", cari="C1", soz_tarihi="2026-03-20"),
    o("odeme_sozu", "2026-03-10", cari="C3", soz_tarihi="2026-04-10"),
    o("tahsilat", "2026-03-12", cari="C1", yol="nakit", tutar=400),
    R("hat1", "hatirlatma", tarih="2026-03-15"), R("g1", "gecikmis", cari="C1", tarih="2026-03-15"),
    R("hat2", "hatirlatma", tarih="2026-03-19"),   # C1: söz tarihi yarın
    R("hat3", "hatirlatma", tarih="2026-03-20"),   # C1: söz günü (bakım 9: S72 A — girmez)
    R("hat4", "hatirlatma", tarih="2026-03-21"),   # C1: söz dün geçti
    R("hat5", "hatirlatma", tarih="2026-03-26"),   # C3: söz süresinde F4 gecikti (bakım 9: S73 A — söz bütün borcu kapsar)
    R("g3", "gecikmis", cari="C3", tarih="2026-03-26"),
    o("odeme_sozu", "2026-03-27", cari="C1", soz_tarihi="2026-04-05"),   # yeni söz öncekinin yerine
    R("hat6", "hatirlatma", tarih="2026-03-28"),
    R("hat7", "hatirlatma", tarih="2026-03-09"),   # sözler 10.03'te girildi: 09.03'te söz yok
], {"A": {
    "hat0": _hat("2026-03-09", {"C1": 1000, "C2": 800, "C3": 500}),
    # 15.03: C1 söz etkin (10.03 ≤ t < 20.03), gecikmiş F1 1000 − 400 = 600 (vade 01.03 < söz 10.03); C3 söz etkin, F3 500 (vade 15.02); C2 sözsüz
    "hat1": _hat("2026-03-15", {"C2": 800}, {"C1": 600, "C3": 500}), "g1/gecikmis": 600,
    "hat2": _hat("2026-03-19", {"C2": 800}, {"C1": 600, "C3": 500}),
    # G3 (bakım 9, S72 A): 20.03 C1'in söz günü — eskiden kahin_susuyor S52_SOZ_GUNU; artık "Ödeme Sözü Var" 600
    "hat3": _hat("2026-03-20", {"C2": 800}, {"C1": 600, "C3": 500}),
    "hat4": _hat("2026-03-21", {"C1": 600, "C2": 800}, {"C3": 500}),
    # 26.03: C3'te F4 (vade 25.03 ≥ söz 10.03) gecikti; gecikmiş 800 sayılır
    # G3 (bakım 9, S73 A): eskiden kahin_susuyor S52_YENI_GECIKME; söz bütün borcu kapsar → "Ödeme Sözü Var" 500 + 300 = 800
    "hat5": _hat("2026-03-26", {"C1": 600, "C2": 800}, {"C3": 800}), "g3/gecikmis": 800,
    # 28.03: C1 yeni söz (27.03 → 05.04) etkin, F1 vade 01.03 < 27.03 → "Ödeme Sözü Var"; C3 söz sürüyor (G3, S73 A: eskiden susma) → 800
    "hat6": _hat("2026-03-28", {"C2": 800}, {"C1": 600, "C3": 800}),
    "hat7": _hat("2026-03-09", {"C1": 1000, "C2": 800, "C3": 500}),
    "redler": [],
}}, aciklama="S52: vadesi geçmiş borca ileri tarihli Ödeme Sözü — borç gecikmiş sayılır, söz tarihine kadar otomatik hatırlatmaya girmez ('Ödeme Sözü Var'); "
             "S72 / S73 (bakım 9): söz günü de girmez, söz süresinde geciken kalem de sözün kapsamında.")

# ------------------------------------------------------------------------------------------------ S89 / S90: S53 (kilitsiz / kilitli şirkette geçmiş yıl)
_GOC53 = [
    o("satis_faturasi", "2024-05-01", id="F0", cari="C3", M=4000, K=0, yedekten=True),
    o("kasa_acilis", "2025-01-01", tutar=10000, yedekten=True),
    o("evrak_acilis", "2025-01-01", evrak="CK1", evrak_turu="cek", yon="alinan", durum="portfoy", tutar=3000, cari="C1", yedekten=True),
    o("borc_yaz", "2025-01-02", id="BY1", cari="C2", tutar=2000, aciklama="Açılış bakiyesi", yedekten=True),
    o("satis_faturasi", "2025-06-01", id="F1", cari="C1", M=5000, K=0, yedekten=True),
]
_BILGI53 = [{"kod": "KILITSIZ_GECMIS_YIL_YENI_KURAL", "yil": 2025, "oneri": "YILI_KILITLEYIN"}]
S("s89-s53-kilitsiz-gecmis-yil", ["S53", "G-7", "M-01", "M-08", "KG-16", "S47", "KG-12", "W15"], _GOC53 + [
    R("dm0", "defter_mutabakati_bilgi", tarih="2025-12-31"),
    o("satis_faturasi", "2026-02-01", id="F2", cari="C1", M=1000, K=0),
    MZ("mz25", "2025-01-01", "2025-12-31"), GT("gt25", "2025-01-01", "2025-12-31"), BIL("bil", "2026-03-01"),
    R("dm", "defter_mutabakati_bilgi", tarih="2026-03-01"),
    o("donem_kilitle", tarih="2025-12-31"),         # "yılı kilitleyin" önerisi uygulandı (2.5.0'da konan kilit: güncel kuralla donar)
    R("dm2", "defter_mutabakati_bilgi", tarih="2026-03-01"), MZ("mz25b", "2025-01-01", "2025-12-31"),
], {"A": {
    # 31.12.2025'te 2025 henüz geçmiş yıl değil; 2024'te yalnız satış (iki kural aynı) → ölçülmeyen
    "dm0": {"bilgi": [], "olculmeyen": [2024]},
    # kilitsiz 2025 yeni kuralla: Kasa 10000, CK1 3000, BY1 (aday, bekliyor) 2000 → 519 −15000; 500 / 602 yok
    "mz25/satirlar/519/bakiye": -15000, "mz25/satirlar/500/bakiye": 0, "mz25/satirlar/602/bakiye": 0, "mz25/satirlar/600/alacak": 5000,
    "gt25/kalemler/A": 5000, "gt25/kalemler/DNK": 5000,
    # Bilanço 01.03.2026: Aktif I.A 13000 + I.C 12000 = Pasif V.G 15000 + V.K 9000 (2024 4000 + 2025 5000) + V.F 1000
    "bil/aktif_toplam": 25000, "bil/pasif/V.G": 15000, "bil/pasif/V.K": 9000, "bil/pasif/V.F": 1000,
    "bil/kesin_degil": ["ACILIS_OLABILIR_ONAY_BEKLIYOR", "KAPANMAMIS_ONCEKI_YIL", "TAMAMLANMAMIS_ACILIS"],
    "dm": {"bilgi": _BILGI53, "olculmeyen": [2024]},
    # kilit 31.12.2025: iki geçmiş yıl da kilitli → bilgi yok; defter aynı (güncel kuralla donar)
    "dm2": {"bilgi": [], "olculmeyen": []}, "mz25b/satirlar/519/bakiye": -15000,
    "redler": [],
}}, aciklama="S53: kilitsiz şirkette geçmiş yılın defteri yeni kuralla (519); Defter Mutabakatı bilgisi 'Kilitlenmemiş geçmiş yıl yeni kuralla hesaplandı' + 'yılı kilitleyin'; "
             "kilitlenince bilgi kalkar.")

S("s90-s53-kilitli-gecmis-yil", ["S53", "Ç3", "KG-15", "KG-16", "S47", "W4", "W15"], _GOC53 + [
    o("donem_kilitle", tarih="2025-12-31", kural="2.4.9"),     # göçteki kilit: 2.4.9 kuralıyla donar
    o("satis_faturasi", "2026-02-01", id="F2", cari="C1", M=1000, K=0),
    MZ("mz25", "2025-01-01", "2025-12-31"), GT("gt25", "2025-01-01", "2025-12-31"), BIL("bil", "2026-03-01"),
    R("dm", "defter_mutabakati_bilgi", tarih="2026-03-01"), R("fark", "kural_farki"),
], {"A": {
    # donmuş 2025 (2.4.9): Kasa açılışı 500 10000, BY1 açıklamadan 500 2000 → 500 −12000; CK1 602 −3000; 519 yok
    "mz25/satirlar/519/bakiye": 0, "mz25/satirlar/500/bakiye": -12000, "mz25/satirlar/602/bakiye": -3000, "mz25/satirlar/600/alacak": 5000,
    "gt25/kalemler/A": 8000, "gt25/kalemler/DNK": 8000,
    # Bilanço: V.A 12000 + V.K 12000 (2024 4000 + 2025 8000) + V.F 1000 = 25000; BY1 listede bekliyor; donmuş ≠ güncel
    "bil/aktif_toplam": 25000, "bil/pasif/V.A": 12000, "bil/pasif/V.K": 12000, "bil/pasif/V.F": 1000, "bil/pasif/V.G": 0,
    "bil/kesin_degil": ["ACILIS_OLABILIR_ONAY_BEKLIYOR", "KAPANMAMIS_ONCEKI_YIL", "KURAL_DEGISIKLIGI_FARKI"],
    "dm": {"bilgi": [], "olculmeyen": []},
    "fark": {"500": 12000, "519": -15000, "602": 3000},
    "redler": [],
}}, aciklama="S53: kilitli (göçte 2.4.9 kuralıyla donmuş) geçmiş yılın defteri değişmez, bilgi yok; fark Kural Değişikliği Farkı olarak görünür.")

# ------------------------------------------------------------------------------------------------ S91: B5 (KG-5 madde tarihi = içe aktarmanın yerel günü)
S("s91-b5-kg5-yukleme-yerel-gunu", ["B5", "KG-5", "H-06", "M-10", "G-4", "M1e", "S50", "W16"], [
    # Kayıt Tarihi 10.02; içe aktarma 09.03 22:30 UTC = 10.03 01:30 İstanbul → madde 10.03
    o("taksit_excel", "2026-02-10", id="TE1", cari="C1", toplam=3000, odenen=1000, yukleme_ani="2026-03-09T22:30:00Z",
      taksitler=[{"vade": "2026-03-01", "tutar": 1000}, {"vade": "2026-04-01", "tutar": 1000}, {"vade": "2026-05-01", "tutar": 1000}]),
    # gün sınırı: 20:59:59 UTC = 23:59:59 İstanbul (05.03); 21:00:00 UTC = 00:00:00 İstanbul (06.03)
    o("taksit_excel", "2026-03-05", id="TE2", cari="C3", toplam=500, odenen=0, yukleme_ani="2026-03-05T20:59:59Z",
      taksitler=[{"vade": "2026-04-01", "tutar": 500}]),
    o("taksit_excel", "2026-03-05", id="TE3", cari="C2", toplam=700, odenen=0, yukleme_ani="2026-03-05T21:00:00Z",
      taksitler=[{"vade": "2026-04-01", "tutar": 700}]),
    MZ("mz0", "2026-01-01", "2026-03-09"), MZ("mz1", "2026-03-05", "2026-03-05"), MZ("mz2", "2026-01-01", "2026-03-10"),
    R("mod0", "moduller", tarih="2026-03-01"), R("mod1", "moduller", tarih="2026-03-05"),
    R("g1a", "gecikmis", cari="C1", tarih="2026-03-11"),
    o("tahsilat", "2026-03-20", cari="C1", yol="nakit", tutar=500),
    R("g1b", "gecikmis", cari="C1", tarih="2026-04-02"), R("kt1", "kartlar", cari="C1", tarih="2026-04-02"),
], {"A": {
    # defter: TE1 10.03'te (09.03'e kadar yok), TE2 05.03, TE3 06.03 — B CH (T − P) / A 519
    # K-D 2 (S-KD-3 = B, README KD2-4): madde de Kayıt Tarihi'nde — yükleme anı yok sayılır (B5 kalktı): TE1 10.02, TE2 ve TE3 05.03
    # (eski B5 beklentisi: mz0 120|C1 0, 519 −1200; mz1 120|C2 borç 0, 519 alacak 500)
    "mz0/satirlar/120|C1/bakiye": 2000, "mz0/satirlar/120|C3/bakiye": 500, "mz0/satirlar/120|C2/bakiye": 700, "mz0/satirlar/519/bakiye": -3200,
    "mz1/satirlar/120|C3/borc": 500, "mz1/satirlar/120|C2/borc": 700, "mz1/satirlar/519/alacak": 1200,
    "mz2/satirlar/120|C1/bakiye": 2000, "mz2/satirlar/519/bakiye": -3200,
    # cari modülü (ekstre) Kayıt Tarihi'nde: 01.03'te C1 2000 (defterde de — K-D 2); 05.03'te C3 500, C2 700
    "mod0/cari|C1": 2000, "mod0/taksit_odenen|TE1": 1000, "mod0/cari|C3": 0,
    "mod1/cari|C1": 2000, "mod1/cari|C3": 500, "mod1/cari|C2": 700,
    # TYK: P 1000 ilk taksiti (01.03) karşılar; 11.03'te açık 01.04, 01.05 → gecikmiş 0; 20.03 tahsilat 500 → 01.04 (S50) → 02.04'te 500
    "g1a/gecikmis": 0, "g1b/gecikmis": 500,
    "kt1": {"TE1": {"kapali": False, "taksitler": [{"vade": "2026-04-01", "tutar": 1000, "kalan": 500}, {"vade": "2026-05-01", "tutar": 1000, "kalan": 1000}]}},
    "redler": [],
}}, aciklama="B5: Excel'den yüklenen kartın KG-5 açılış maddesi içe aktarma anının İstanbul yerel gününde; Kayıt Tarihi cari modülünde (ekstre ↔ defter ayrışması BİLİNEN SINIR).")

# ------------------------------------------------------------------------------------------------ S92: B11 (Kasa açılışından önceye alınan düzeltme red)
S("s92-b11-kasa-acilis-oncesi-duzeltme", ["B11", "T12", "S12", "S20", "S26", "Z9", "M-01", "EK-2 §4 (8)", "W17"], [
    o("kasa_acilis", "2026-01-10", id="KA", tutar=10000),
    o("tahsilat", "2026-01-20", id="P1", cari="C1", yol="nakit", tutar=1000),
    o("duzenle", kaynak="P1", degisiklik={"tarih": "2026-01-10"}),      # açılış günü: kabul
    o("duzenle", kaynak="P1", degisiklik={"tarih": "2026-01-09"}),      # açılıştan önce: B11 red
    o("tahsilat", "2026-01-05", id="P2", cari="C1", yol="havale", banka="B1", tutar=500),   # Kasa değil: kabul
    o("duzenle", kaynak="P2", degisiklik={"yol": "nakit"}),            # açılıştan önce Kasa'ya çevirme: red
    o("kasa_cikis", "2026-01-15", id="KC", tutar=300),
    o("duzenle", kaynak="KC", degisiklik={"tarih": "2026-01-12"}),      # açılıştan sonra: kabul
    o("duzenle", kaynak="KC", degisiklik={"tarih": "2026-01-08"}),      # açılıştan önce: red
    o("kasa_giris", "2026-01-05", id="KG1", tutar=200, yedekten=True),  # S20: yedekten aynen
    o("duzenle", kaynak="KG1", degisiklik={"tarih": "2026-01-06"}),     # geri yüklenmiş ama tarih açılış öncesi başka güne: red
    R("mu0", "mutabakat_uyarilari", tarih="2026-01-31"),
    o("duzenle", kaynak="KG1", degisiklik={"tutar": 250}),              # S26: tarih değişmeden tutar: kabul
    o("duzenle", kaynak="KG1", degisiklik={"tarih": "2026-01-11"}),     # açılıştan sonraya: kabul, uyarı kalkar
    R("mu1", "mutabakat_uyarilari", tarih="2026-01-31"),
    MZ("mz", "2026-01-01", "2026-01-31"), MZ("mzg", "2026-01-10", "2026-01-10"), MZ("mzk", "2026-01-12", "2026-01-12"),
], {"A": {
    "redler": ["KASA_ACILIS_ONCE", "KASA_ACILIS_ONCE", "KASA_ACILIS_ONCE", "KASA_ACILIS_ONCE"],
    "mu0": [{"kod": "KASA_ACILIS_ONCESI_HAREKET", "kaynak": "KG1", "tarih": "2026-01-05", "acilis": "2026-01-10"}], "mu1": [],
    # Kasa = 10000 + P1 1000 − KC 300 + KG1 250 = 10950; P2 havale 500; 120|C1 −1500; 770.90 300; 649.90 −250
    "mz/satirlar/100/bakiye": 10950, "mz/satirlar/102.B1/bakiye": 500, "mz/satirlar/120|C1/bakiye": -1500, "mz/satirlar/519/bakiye": -10000,
    "mz/satirlar/770.90/bakiye": 300, "mz/satirlar/649.90/bakiye": -250,
    "mzg/satirlar/100/borc": 11000,          # 10.01: açılış 10000 + P1 1000 (açılış gününe alındı)
    "mzk/satirlar/100/alacak": 300,          # 12.01: KC
}}, aciklama="B11: Kasa hareketini açılıştan önceye alan ya da açılış öncesi kaydı Kasa'ya çeviren düzeltme reddedilir; açılış günü kabul; geri yüklenmişte S26 aynen.")

# ------------------------------------------------------------------------------------------------ S93: B14 (alt defter hesabında kural farkı fişle düzeltilmez)
# bakım 13 (A7 s93; README Ü17): s93 (B14 — 2.4.9 donmuş dönemde S14 bağlı çek) KALDIRILDI — kâhinin 2.4.9 S14 türetmesi doğrulanmadı, kâhin susar; olayları
# test_model.Bakim13.test_A7_s93_2_4_9_S14_susar, B14'ün dişi test_B14_yalniz_alt_defter_red_ve_kesisen_susar (elle donmuş farkla)

# ================================================================================================ kâhin bakımı 8 ek kapsam (S54–S57; README U1–U8)
# Elle değerler S54–S57 için model DEĞİŞTİRİLMEDEN ÖNCE yazıldı; hesaplar yorum satırlarında.

# ------------------------------------------------------------------------------------------------ S94: S54 (geri yüklenmiş açılış öncesi kayıtta aynı düzeltmede bağ + cari)
_MU94 = [{"kod": "KASA_ACILIS_ONCESI_HAREKET", "kaynak": k, "tarih": t, "acilis": "2026-01-15"}
         for k, t in (("PA", "2026-01-10"), ("PB", "2026-01-11"), ("PC", "2026-01-12"), ("PD", "2026-01-12"))]
S("s94-s54-ayni-duzeltmede-bag-cari", ["S54", "S45", "S44", "S40", "S26", "Z9", "S20", "T12", "B11", "G-7", "karar (1)", "karar (2)", "M1e", "U1", "U2"], [
    o("satis_faturasi", "2026-01-05", id="F1", cari="C1", M=1000, K=0, vade="2026-01-31"),
    o("satis_faturasi", "2026-01-06", id="F3", cari="C3", M=600, K=0, vade="2026-01-20"),
    o("taksit_karti", "2026-01-07", id="TK3", cari="C3", kaynak="yeni_borc", toplam=400, taksitler=[{"vade": "2026-02-01", "tutar": 400}]),
    o("kasa_acilis", "2026-01-15", id="KA", tutar=10000),
    o("tahsilat", "2026-01-10", id="PA", cari="C1", yol="nakit", tutar=300, fatura="F1", yedekten=True),
    o("tahsilat", "2026-01-11", id="PB", cari="C1", yol="nakit", tutar=200, fatura="F1", yedekten=True),
    o("tahsilat", "2026-01-12", id="PC", cari="C1", yol="nakit", tutar=100, fatura="F1", yedekten=True),
    o("tahsilat", "2026-01-12", id="PD", cari="C1", yol="nakit", tutar=50, fatura="F1", yedekten=True),
    R("mu0", "mutabakat_uyarilari", tarih="2026-01-31"), R("g1a", "gecikmis", cari="C1", tarih="2026-02-01"),
    R("g3a", "gecikmis", cari="C3", tarih="2026-01-21"),
    o("duzenle", kaynak="PA", degisiklik={"cari": "C3", "fatura": "F3", "tutar": 350, "aciklama": "doğru cari"}),   # S54: yeni carinin faturasına (+ tutar, X10)
    o("duzenle", kaynak="PB", degisiklik={"cari": "C3", "fatura": None, "taksit_karti": "TK3"}),               # S54: yeni carinin kartına
    o("duzenle", kaynak="PC", degisiklik={"cari": "C2", "fatura": None}),                                     # S54: bağ kaldırıldı + cari
    o("duzenle", kaynak="PD", degisiklik={"cari": "C3"}),                       # bağ değişmedi → S45 BAG_KALDIRILMALI
    o("duzenle", kaynak="PD", degisiklik={"cari": "C3", "fatura": "F1"}),       # aynı bağ yeniden yazıldı (değişmedi) → S45 BAG_KALDIRILMALI
    o("duzenle", kaynak="PD", degisiklik={"cari": "C3", "fatura": "F3", "tarih": "2026-01-13"}),   # tarih de açılış öncesi başka güne → T12 / B11 önce
    R("mu1", "mutabakat_uyarilari", tarih="2026-01-31"), MZ("mz", "2026-01-01", "2026-01-31"),
    R("g1b", "gecikmis", cari="C1", tarih="2026-02-01"), R("g3b", "gecikmis", cari="C3", tarih="2026-01-21"),
    R("g3c", "gecikmis", cari="C3", tarih="2026-02-02"), R("ak3", "acik_kalemler", cari="C3", tarih="2026-02-02"),
    R("kt3", "kartlar", cari="C3", tarih="2026-02-02"), R("mod", "moduller", tarih="2026-01-31"), R("hat", "hatirlatma", tarih="2026-02-02"),
], {"A": {
    # ÖNCE: F1 1000 − (300 + 200 + 100 + 50) = 350 açık (vade 31.01); C3 F3 600 (vade 20.01), TK3 400
    "mu0": _MU94, "g1a/gecikmis": 350, "g3a/gecikmis": 600,
    "redler": ["BAG_KALDIRILMALI", "BAG_KALDIRILMALI", "KASA_ACILIS_ONCE"],
    # SONRA: PA 350 → C3, F3'e bağlı (F3 250 açık); PB 200 → C3, TK3'e bağlı (taksit 200 açık); PC 100 → C2 bağsız (avans); PD 50 C1'de F1'e bağlı kaldı
    # Kasa = 10000 + 350 + 200 + 100 + 50 = 10700; 120|C1 = 1000 − 50; 120|C3 = 600 + 400 − 350 − 200; 120|C2 = −100
    "mz/satirlar/100/bakiye": 10700, "mz/satirlar/120|C1/bakiye": 950, "mz/satirlar/120|C3/bakiye": 450, "mz/satirlar/120|C2/bakiye": -100,
    "mz/satirlar/600/bakiye": -1600, "mz/satirlar/600.90/bakiye": -400, "mz/satirlar/519/bakiye": -10000,
    "g1b/gecikmis": 950, "g3b/gecikmis": 250, "g3c/gecikmis": 450,
    "ak3": [{"k": "fatura:F3", "tur": "fatura", "kalan": 250, "vade": "2026-01-20", "tarih": "2026-01-06"},
            {"k": "kart:TK3", "tur": "taksit", "kalan": 200, "vade": "2026-02-01", "tarih": "2026-01-07"}],
    "kt3": {"TK3": {"kapali": False, "taksitler": [{"vade": "2026-02-01", "tutar": 400, "kalan": 200}]}},
    "mod/taksit_odenen|TK3": 200,
    # dört kayıt da geri yüklenmiş, açılış öncesi: Mutabakat uyarısı sürer (S20 / S40)
    "mu1": _MU94,
    "hat/otomatik": {"C1": 950, "C3": 450}, "hat/supheli_etiketli": [], "hat/elle": {},
}}, aciklama="S54: geri yüklenmiş, Kasa açılışından önce tarihli bağlı kayıtta aynı düzeltmede bağ + cari kabul — bağ yeni carinin faturasına / kartına ya da kaldırılır; "
             "bağ değişmeden cari değişirse S45 red; tarih de değişirse T12 önce.")

# ------------------------------------------------------------------------------------------------ S95: S55 (bağlanan hedef kayıttan SONRA tarihli)
S("s95-s55-bag-hedefi-sonra", ["S55", "S44", "Z9", "S20", "karar (1)", "karar (2)", "karar (5)", "M1e", "EK-2 Soru 24", "U3", "U4"], [
    o("satis_faturasi", "2026-01-05", id="F1", cari="C1", M=1000, K=0, vade="2026-01-15"),
    o("satis_faturasi", "2026-01-05", id="F3", cari="C3", M=400, K=0, vade="2026-01-08"),
    o("kasa_acilis", "2026-01-15", id="KA", tutar=10000),
    o("tahsilat", "2026-01-10", id="PY", cari="C1", yol="nakit", tutar=1000, yedekten=True),     # bağsız: F1'i kapatır
    o("satis_faturasi", "2026-01-20", id="F2", cari="C1", M=1000, K=0, vade="2026-03-31"),
    o("satis_faturasi", "2026-01-20", id="F5", cari="C2", M=500, K=0, vade="2026-01-20"),
    o("taksit_karti", "2026-01-25", id="TK7", cari="C3", kaynak="yeni_borc", toplam=400, taksitler=[{"vade": "2026-02-25", "tutar": 400}]),
    # olağan (geri yüklenmemiş) geriye tarihli tahsilatlar, sonradan tarihli karta / faturaya bağlı
    o("tahsilat", "2026-01-12", id="P3", cari="C3", yol="havale", banka="B1", tutar=400, taksit_karti="TK7"),
    o("tahsilat", "2026-01-10", id="P2", cari="C2", yol="havale", banka="B1", tutar=800, fatura="F5"),    # fazla 300 (U4 b)
    R("g1a", "gecikmis", cari="C1", tarih="2026-02-01"),
    o("duzenle", kaynak="PY", degisiklik={"fatura": "F2"}),                    # S44 + S55: hedef F2 (20.01) kayıttan (10.01) sonra
    R("g1b", "gecikmis", cari="C1", tarih="2026-02-01"), R("ak1", "acik_kalemler", cari="C1", tarih="2026-02-01"),
    R("g1x", "gecikmis", cari="C1", tarih="2026-01-20"), R("g1w", "gecikmis", cari="C1", tarih="2026-01-16"),
    R("g3", "gecikmis", cari="C3", tarih="2026-02-01"), R("ak3", "acik_kalemler", cari="C3", tarih="2026-03-01"),
    R("kt3", "kartlar", cari="C3", tarih="2026-03-01"), R("g2", "gecikmis", cari="C2", tarih="2026-02-01"),
    R("hat", "hatirlatma", tarih="2026-02-01"), MZ("mz", "2026-01-01", "2026-01-31"), R("mu", "mutabakat_uyarilari", tarih="2026-01-31"),
], {"A": {
    # ÖNCE (PY bağsız): F1 kapalı, F2 vadesi gelmemiş → 01.02'de 0
    "g1a/gecikmis": 0,
    # SONRA: bağ F2'nin doğduğu gün (20.01) uygulanır → F2 kapanır, F1 kendi vadesiyle (15.01) açık → 01.02'de 1000; 20.01'de de 1000 (susma yok)
    "g1b/gecikmis": 1000, "ak1": [{"k": "fatura:F1", "tur": "fatura", "kalan": 1000, "vade": "2026-01-15", "tarih": "2026-01-05"}],
    "g1x": {"cari": "C1", "tarih": "2026-01-20", "gecikmis": 1000, "supheli": 0, "detay": [{"kalem": "fatura:F1", "vade": "2026-01-15", "kalan": 1000}]},
    # 16.01: hedef henüz doğmadı → aradaki dönem kâhinde susar (U4 a, KULLANICIYA SORULMALI 6)
    "g1w/kahin_susuyor": [{"kaynak": "PY", "neden": "S55_BEKLEYEN_BAG", "tutar": 1000}],
    # C3 (olağan, kart bağı): P3 400 TK7'nin doğduğu gün (25.01) taksiti kapatır; F3 (vade 08.01) açık kalır → 01.02'de 400
    "g3": {"cari": "C3", "tarih": "2026-02-01", "gecikmis": 400, "supheli": 0, "detay": [{"kalem": "fatura:F3", "vade": "2026-01-08", "kalan": 400}]},
    "ak3": [{"k": "fatura:F3", "tur": "fatura", "kalan": 400, "vade": "2026-01-08", "tarih": "2026-01-05"}],
    "kt3": {"TK7": {"kapali": False, "taksitler": [{"vade": "2026-02-25", "tutar": 400, "kalan": 0}]}},
    # C2: P2 800 > F5 500 → fazla 300'ün dağılım günü belirsiz (U4 b, KULLANICIYA SORULMALI 7)
    "g2/kahin_susuyor": [{"kaynak": "P2", "neden": "S55_FAZLA", "tutar": 300}],
    "hat": {"tarih": "2026-02-01", "otomatik": {"C1": 1000, "C3": 400}, "supheli_etiketli": [], "elle": {},
            "kahin_susuyor": [{"cari": "C2", "neden": "S55_FAZLA"}]},
    # defter değişmez (bağ defter olayı değil, T-01): Kasa 11000; 102.B1 1200; 120|C1 1000; 120|C3 400; 120|C2 −300
    "mz/satirlar/100/bakiye": 11000, "mz/satirlar/102.B1/bakiye": 1200, "mz/satirlar/120|C1/bakiye": 1000, "mz/satirlar/120|C3/bakiye": 400,
    "mz/satirlar/120|C2/bakiye": -300, "mz/satirlar/600/bakiye": -2900, "mz/satirlar/600.90/bakiye": -400,
    "mu": [{"kod": "KASA_ACILIS_ONCESI_HAREKET", "kaynak": "PY", "tarih": "2026-01-10", "acilis": "2026-01-15"}],
    "redler": [],
}}, aciklama="S55: düzeltmeyle (ya da olağan kayıtta) bağlanan fatura / taksit kartı kayıttan sonra tarihliyse bağ hedefin doğduğu gün uygulanır; aradaki dönem ve fazla kâhinde susar.")

# ------------------------------------------------------------------------------------------------ S96: S56 (S44 düzeltmesi şüpheli-normal sınırını aşarsa red)
S("s96-s56-s44-normal-cari-siniri", ["S56", "S44", "Z9", "S20", "T-13", "K3", "J-01", "§3.11b/2", "U5"], [
    o("satis_faturasi", "2026-01-02", id="F4", cari="C3", M=10000, K=0),
    o("supheliye_al", "2026-01-05", id="SA", cari="C3", tutar=9000),
    o("kasa_acilis", "2026-01-15", id="KA", tutar=10000),
    o("tahsilat", "2026-01-10", id="PN", cari="C3", yol="nakit", tutar=3000, yedekten=True),   # K3: 128'den
    MZ("mz0", "2026-01-01", "2026-01-31"),
    o("duzenle", kaynak="PN", degisiklik={"normal_cari": True}),                       # 3000 > 120 bakiyesi 1000 → red
    o("duzenle", kaynak="PN", degisiklik={"normal_cari": True, "aciklama": "x"}),      # düzeltmenin TAMAMI red
    MZ("mz1", "2026-01-01", "2026-01-31"),
    o("duzenle", kaynak="PN", degisiklik={"normal_cari": True, "tutar": 1000}),        # 1000 = 1000 → kabul (sınır "aşamaz")
    MZ("mz2", "2026-01-01", "2026-01-31"), R("mu", "mutabakat_uyarilari", tarih="2026-01-31"),
], {"A": {
    # ÖNCE: Kasa 13000; 120|C3 = 10000 − 9000 = 1000; 128|C3 = 9000 − 3000 = 6000
    "mz0/satirlar/100/bakiye": 13000, "mz0/satirlar/120|C3/bakiye": 1000, "mz0/satirlar/128|C3/bakiye": 6000,
    "redler": ["SUPHELI_NORMAL_ASIM", "SUPHELI_NORMAL_ASIM"],
    "mz1/satirlar/100/bakiye": 13000, "mz1/satirlar/120|C3/bakiye": 1000, "mz1/satirlar/128|C3/bakiye": 6000,
    # eşitlik kabul: PN 1000 → 120; Kasa 11000; 120|C3 0; 128|C3 9000
    "mz2/satirlar/100/bakiye": 11000, "mz2/satirlar/120|C3/bakiye": 0, "mz2/satirlar/128|C3/bakiye": 9000,
    "mu": [{"kod": "KASA_ACILIS_ONCESI_HAREKET", "kaynak": "PN", "tarih": "2026-01-10", "acilis": "2026-01-15"}],
}}, aciklama="S56: geri yüklenmiş açılış öncesi kaydın S44 düzeltmesi şüpheli caride Normal Cari sınırını aşarsa SUPHELI_NORMAL_ASIM ile red (tamamı); eşitlik kabul.")

# ------------------------------------------------------------------------------------------------ S97: S57 (olağan bağlı kaydın carisi)
S("s97-s57-olagan-bagli-kayit-cari", ["S57", "S45", "G-7", "C-03", "T-01", "H-04", "M1e", "karar (1)", "U6"], [
    o("kasa_acilis", "2026-01-01", id="KA", tutar=1000),
    o("satis_faturasi", "2026-01-05", id="F1", cari="C1", M=1000, K=0, vade="2026-01-31"),
    o("satis_faturasi", "2026-01-06", id="F3", cari="C3", M=500, K=0, vade="2026-01-20"),
    o("taksit_karti", "2026-01-07", id="TK1", cari="C1", kaynak="yeni_borc", toplam=300, taksitler=[{"vade": "2026-02-01", "tutar": 300}]),
    o("tahsilat", "2026-01-10", id="PB", cari="C1", yol="havale", banka="B1", tutar=400, fatura="F1"),
    o("tahsilat", "2026-01-11", id="PT", cari="C1", yol="havale", banka="B1", tutar=300, taksit_karti="TK1"),
    o("tahsilat", "2026-01-12", id="PK", cari="C1", yol="nakit", tutar=200, fatura="F1", yedekten=True),   # geri yüklenmiş ama açılıştan SONRA: olağan
    R("g1a", "gecikmis", cari="C1", tarih="2026-02-02"), R("g3a", "gecikmis", cari="C3", tarih="2026-01-21"),
    o("duzenle", kaynak="PB", degisiklik={"cari": "C3"}),                    # S57: BAG_KALDIRILMALI
    o("duzenle", kaynak="PB", degisiklik={"cari": "C3", "tutar": 350}),      # düzeltmenin TAMAMI red
    o("duzenle", kaynak="PT", degisiklik={"cari": "C3"}),                    # taksit kartı bağlı: red
    o("duzenle", kaynak="PK", degisiklik={"cari": "C3"}),                    # açılış sonrası geri yüklenmiş = olağan: red
    o("duzenle", kaynak="PB", degisiklik={"cari": "C1", "aciklama": "aynı cari"}),   # aynı cari → kabul
    MZ("mz1", "2026-01-01", "2026-01-31"),
    o("duzenle", kaynak="PB", degisiklik={"fatura": None}),                  # önce bağ kaldırılır (olağan düzeltme)
    R("g1c", "gecikmis", cari="C1", tarih="2026-02-02"),
    o("duzenle", kaynak="PB", degisiklik={"cari": "C3"}),                    # artık bağsız → kabul
    MZ("mz", "2026-01-01", "2026-01-31"), R("g1", "gecikmis", cari="C1", tarih="2026-02-02"), R("g3", "gecikmis", cari="C3", tarih="2026-01-21"),
    R("ak3", "acik_kalemler", cari="C3", tarih="2026-01-21"), R("mu", "mutabakat_uyarilari", tarih="2026-01-31"),
], {"A": {
    # ÖNCE: F1 1000 − PB 400 − PK 200 = 400 (vade 31.01); TK1 taksiti PT ile kapalı → 02.02'de 400; C3 F3 500
    "g1a/gecikmis": 400, "g3a/gecikmis": 500,
    "redler": ["BAG_KALDIRILMALI", "BAG_KALDIRILMALI", "BAG_KALDIRILMALI", "BAG_KALDIRILMALI"],
    # redlerden sonra hiçbir şey değişmedi (tutar 350 yazılmadı): 120|C1 = 1000 + 300 − 400 − 300 − 200 = 400; 102.B1 700; Kasa 1200
    "mz1/satirlar/120|C1/bakiye": 400, "mz1/satirlar/120|C3/bakiye": 500, "mz1/satirlar/102.B1/bakiye": 700, "mz1/satirlar/100/bakiye": 1200,
    # bağ kaldırıldı: PB bağsız 10.01 → S2: F1 (vade 31.01) önce → yine F1 400 açık
    "g1c/gecikmis": 400,
    # PB C3'e: F3 500 − 400 = 100 (vade 20.01); C1: F1 1000 − PK 200 = 800
    "mz/satirlar/120|C1/bakiye": 800, "mz/satirlar/120|C3/bakiye": 100, "mz/satirlar/600/bakiye": -1500, "mz/satirlar/600.90/bakiye": -300,
    "g1/gecikmis": 800, "g3/gecikmis": 100,
    "ak3": [{"k": "fatura:F3", "tur": "fatura", "kalan": 100, "vade": "2026-01-20", "tarih": "2026-01-06"}],
    "mu": [],
}}, aciklama="S57: olağan kayıt Kapatılacak Fatura / taksit kartıyla bağlıyken carisi düzeltilirse 'önce bağı kaldırın' ile red (tamamı); aynı cari kabul; "
             "bağ ayrı düzeltmeyle kaldırılınca cari kabul.")

# ================================================================================================ kâhin bakımı 8 ikinci ek kapsam (S65, S66, S68; README Q1–Q5)
# Elle değerler S65–S68 için model DEĞİŞTİRİLMEDEN ÖNCE yazıldı; S67 kâhin dilinde yok (Q3).

# ------------------------------------------------------------------------------------------------ S98: S65 ("açılış" ortada geçen eski kayıt aday değil)
S("s98-s65-acilis-ortada", ["S65", "B6", "KG-16", "S47", "C-01", "Q1"], [
    o("borc_yaz", "2026-01-03", id="BY1", cari="C1", tutar=700, aciklama="2025 açılış farkı", yedekten=True),     # ortada: aday DEĞİL
    o("borc_yaz", "2026-01-04", id="BY2", cari="C2", tutar=300, aciklama="Açılış farkı 2025", yedekten=True),     # başta: aday (bekliyor)
    MZ("mz", "2026-01-01", "2026-01-31"), R("ao", "acilis_olabilir", tarih="2026-01-31"), BIL("bil", "2026-01-31"),
], {"A": {
    "mz/satirlar/602.90/bakiye": -700, "mz/satirlar/519/bakiye": -300,
    "ao": [{"kaynak": "BY2", "cari": "C2", "yon": "borc", "tutar": 300, "tarih": "2026-01-04", "durum": "bekliyor"}],
    "bil/kesin_degil": ["ACILIS_OLABILIR_ONAY_BEKLIYOR", "TAMAMLANMAMIS_ACILIS"], "bil/pasif/V.F": 700, "bil/pasif/V.G": 300,
    "acilis_olabilir": ["BY2"], "redler": [],
}}, aciklama="S65: 'Açılış Olabilir' listesine yalnız açıklaması 'Açılış…' ile başlayan eski kayıt girer; ortada geçen sıradan Borç Yaz (602.90).")

# ------------------------------------------------------------------------------------------------ S99: S66 (formdan carisiz alınan evrakın karşılıksızı)
S("s99-s66-formdan-carisiz-evrak-karsiliksiz", ["S66", "S49", "S48", "Ç-07", "Ç-02", "M1c", "S1", "Q2"], [
    o("carisiz_evrak", "2026-03-10", id="CE1", evrak="CK1", evrak_turu="cek", yon="alinan", tutar=5000),
    o("carisiz_evrak", "2026-03-11", id="CE2", evrak="CK2", evrak_turu="cek", yon="alinan", tutar=2000),
    o("evrak_tahsile_ver", "2026-03-12", evrak="CK2", banka="B1"),
    o("evrak_karsiliksiz", "2026-03-20", id="KC1", evrak="CK1", cari="C1"),      # program cariyi sordu: C1 seçildi → cari borçlanır
    o("evrak_karsiliksiz", "2026-03-21", id="KC2", evrak="CK2"),                 # seçilmedi → B 649.90 / A 101.02 (S49 geliri geri alınır)
    MZ("mz", "2026-01-01", "2026-03-31"), GT("gt", "2026-01-01", "2026-03-31"),
    R("g1a", "gecikmis", cari="C1", tarih="2026-03-20"), R("g1b", "gecikmis", cari="C1", tarih="2026-03-21"),
    R("ak1", "acik_kalemler", cari="C1", tarih="2026-03-21"), R("hat", "hatirlatma", tarih="2026-03-31"),
], {"A": {
    # giriş: 649.90 −(5000 + 2000); KC1 B 120|C1 / A 101.01 5000; KC2 B 649.90 / A 101.02 2000 → 649.90 −5000
    "mz/satirlar/101.01/bakiye": 0, "mz/satirlar/101.02/bakiye": 0, "mz/satirlar/120|C1/bakiye": 5000, "mz/satirlar/649.90/bakiye": -5000,
    "mz/satirlar/770.90/bakiye": 0, "mz/satirlar/519/bakiye": 0,
    "gt/kalemler/F": 5000, "gt/kalemler/E": 0, "gt/kalemler/DNK": 5000,
    "g1a/gecikmis": 0, "g1b/gecikmis": 5000,
    "ak1": [{"k": "karsiliksiz:KC1", "tur": "karsiliksiz", "kalan": 5000, "vade": "2026-03-20", "tarih": "2026-03-20"}],
    "hat/otomatik": {"C1": 5000}, "hat/supheli_etiketli": [], "hat/elle": {},
    "redler": [],
}}, aciklama="S66: formdan carisiz (açılış değil) alınan evrak karşılıksız dönerse cari seçilirse cari borçlanır (Ç-07), seçilmezse B 649.90 / A 101.")

# ------------------------------------------------------------------------------------------------ S100: S68 (bizim bağsız ödememiz vadesi en önce gelen kalemi kapatır)
S("s100-s68-bagsiz-odeme-vade-sirasi", ["S68", "S2", "karar (1)", "T-05", "T-08", "T-09", "F-05", "C-02", "Q4"], [
    # T1: tedarikçiye ödeme — eski tarihli ama uzun vadeli A1 yerine vadesi önce gelen A2 kapanır
    o("alis_faturasi", "2026-01-05", id="A1", cari="T1", fatura_turu="gider", gider_turu="genel", M=1000, K=0, vade="2026-03-31"),
    o("alis_faturasi", "2026-02-01", id="A2", cari="T1", fatura_turu="gider", gider_turu="genel", M=600, K=0, vade="2026-02-15"),
    o("odeme", "2026-02-10", cari="T1", yol="havale", banka="B1", tutar=600),
    # C1: müşteriye iade bedeli (T-09) — iki alacak kalemi, vadesi önce gelen AY2 kapanır
    o("alacak_yaz", "2026-01-05", id="AY1", cari="C1", tutar=300, aciklama="İndirim", vade="2026-03-31"),
    o("alacak_yaz", "2026-02-01", id="AY2", cari="C1", tutar=200, aciklama="İade bedeli", vade="2026-02-10"),
    o("odeme", "2026-02-15", cari="C1", yol="nakit", tutar=200),
    # T2: ciro — müşteriden alınan çek tedarikçiye ciro edildi; vadesi önce gelen A4 kapanır
    o("alis_faturasi", "2026-01-05", id="A3", cari="T2", fatura_turu="gider", gider_turu="genel", M=800, K=0, vade="2026-04-30"),
    o("alis_faturasi", "2026-01-20", id="A4", cari="T2", fatura_turu="gider", gider_turu="genel", M=500, K=0, vade="2026-02-20"),
    o("tahsilat", "2026-01-10", cari="C3", yol="cek", evrak="CK7", tutar=500),
    o("odeme", "2026-02-01", cari="T2", yol="ciro", evrak="CK7"),
    R("ak1", "acik_kalemler", cari="T1", tarih="2026-02-11"), R("akc", "acik_kalemler", cari="C1", tarih="2026-02-16"),
    R("ak2", "acik_kalemler", cari="T2", tarih="2026-02-02"), MZ("mz", "2026-01-01", "2026-02-28"),
], {"A": {
    "ak1": [{"k": "fatura:A1", "tur": "fatura", "kalan": -1000, "vade": "2026-03-31", "tarih": "2026-01-05"}],
    "akc": [{"k": "alacak:AY1", "tur": "alacak_yaz", "kalan": -300, "vade": "2026-03-31", "tarih": "2026-01-05"}],
    "ak2": [{"k": "fatura:A3", "tur": "fatura", "kalan": -800, "vade": "2026-04-30", "tarih": "2026-01-05"}],
    # defter değişmez (kapama sırası defter olayı değil)
    "mz/satirlar/320|T1/bakiye": -1000, "mz/satirlar/320|T2/bakiye": -800, "mz/satirlar/120|C1/bakiye": -300, "mz/satirlar/120|C3/bakiye": -500,
    "mz/satirlar/770/bakiye": 2900, "mz/satirlar/770.90/bakiye": 500, "mz/satirlar/102.B1/bakiye": -600, "mz/satirlar/100/bakiye": -200,
    "mz/satirlar/101.01/bakiye": 0, "redler": [],
}}, aciklama="S68: bizim bağlamadan yaptığımız ödeme (tedarikçiye, iade bedeli, ciro) vadesi en önce gelen alacak kalemini kapatır — S2'nin simetriği.")

# ================================================================================================ kâhin bakımı 9 (S72, S73, S79; README P1–P9)
# Elle değerler model DEĞİŞTİRİLMEDEN ÖNCE yazıldı (ders 40). S74–S78 = C: senaryo yok (BİLİNEN SINIR, kâhin susar).

# ------------------------------------------------------------------------------------------------ S101: S72 (söz günü de otomatik listeye girmez)
S("s101-s72-soz-gunu", ["S72", "S52", "M1f", "G-5", "W12", "W13", "P1", "P4"], [
    o("satis_faturasi", "2026-02-01", id="F1", cari="C1", M=1000, K=0, vade="2026-03-01"),
    o("satis_faturasi", "2026-02-02", id="F2", cari="C2", M=800, K=0, vade="2026-03-01"),
    o("satis_faturasi", "2026-02-03", id="F3", cari="C3", M=500, K=0, vade="2026-03-01"),
    o("odeme_sozu", "2026-03-10", cari="C1", soz_tarihi="2026-03-19"),
    o("odeme_sozu", "2026-03-10", cari="C2", soz_tarihi="2026-03-20"),
    o("odeme_sozu", "2026-03-10", cari="C3", soz_tarihi="2026-03-21"),
    R("h10", "hatirlatma", tarih="2026-03-10"),    # sözlerin girildiği gün: üçü de etkin
    R("h20", "hatirlatma", tarih="2026-03-20"),    # C1 söz dün · C2 söz bugün · C3 söz yarın
    R("g2", "gecikmis", cari="C2", tarih="2026-03-20"),
    R("h21", "hatirlatma", tarih="2026-03-21"),    # C2 söz dün (ertesi gün) · C3 söz bugün
    R("h22", "hatirlatma", tarih="2026-03-22"),    # üç söz de geçti
    R("h24", "hatirlatma", tarih="2026-03-24"),
    o("odeme_sozu", "2026-03-25", cari="C1", soz_tarihi="2026-03-31"),   # söz geçtikten sonra yeni söz; söz günü ay sonu
    R("h25", "hatirlatma", tarih="2026-03-25"),    # yeni söz girildiği gün etkin
    R("h31", "hatirlatma", tarih="2026-03-31"),    # yeni sözün günü (ay sonu)
    R("h01", "hatirlatma", tarih="2026-04-01"),    # ertesi gün, ay dönümü
    MZ("mz", "2026-01-01", "2026-04-30"),
], {"A": {
    # gecikmiş (vade 01.03 < t): C1 1000, C2 800, C3 500 — söz değiştirmez (S52)
    "h10": _hat("2026-03-10", {}, {"C1": 1000, "C2": 800, "C3": 500}),
    # 20.03: C1 söz tarihi 19.03 geçti → girer; C2 söz günü → girmez (S72 A); C3 söz yarın → girmez
    "h20": _hat("2026-03-20", {"C1": 1000}, {"C2": 800, "C3": 500}),
    "g2": {"cari": "C2", "tarih": "2026-03-20", "gecikmis": 800, "supheli": 0, "detay": [{"kalem": "fatura:F2", "vade": "2026-03-01", "kalan": 800}]},
    "h21": _hat("2026-03-21", {"C1": 1000, "C2": 800}, {"C3": 500}),
    "h22": _hat("2026-03-22", {"C1": 1000, "C2": 800, "C3": 500}),
    "h24": _hat("2026-03-24", {"C1": 1000, "C2": 800, "C3": 500}),
    "h25": _hat("2026-03-25", {"C2": 800, "C3": 500}, {"C1": 1000}),
    "h31": _hat("2026-03-31", {"C2": 800, "C3": 500}, {"C1": 1000}),
    "h01": _hat("2026-04-01", {"C1": 1000, "C2": 800, "C3": 500}),
    # söz defter olayı değil (G-5)
    "mz/satirlar/120|C1/bakiye": 1000, "mz/satirlar/120|C2/bakiye": 800, "mz/satirlar/120|C3/bakiye": 500, "mz/satirlar/600/bakiye": -2300,
    "redler": [],
}}, aciklama="S72: Ödeme Sözü'nün günü de cari otomatik hatırlatma listesine girmez ('Ödeme Sözü Var'); söz geçince (ertesi gün) girer — söz dün / bugün / yarın, "
             "girildiği gün, ay sonu sözü ve ay dönümü.")

# ------------------------------------------------------------------------------------------------ S102: S73 (söz carinin bütün borcunu kapsar)
S("s102-s73-soz-butun-borc", ["S73", "S72", "S52", "S2", "M1f", "G-5", "T-01", "P2", "P4"], [
    o("satis_faturasi", "2026-02-01", id="F1", cari="C1", M=1000, K=0, vade="2026-03-01"),   # söz öncesi gecikmiş
    o("satis_faturasi", "2026-02-02", id="F2", cari="C1", M=400, K=0, vade="2026-03-15"),    # söz sırasında gecikir
    o("satis_faturasi", "2026-02-03", id="F5", cari="C1", M=300, K=0, vade="2026-04-05"),    # söz bittikten sonra gecikir
    o("satis_faturasi", "2026-02-04", id="F3", cari="C2", M=600, K=0, vade="2026-03-10"),    # vade = sözün girildiği gün (söz anında gecikmemiş)
    o("satis_faturasi", "2026-02-05", id="F4", cari="C2", M=200, K=0, vade="2026-03-01"),    # söz anında gecikmiş
    o("satis_faturasi", "2026-02-06", id="F6", cari="C3", M=100, K=0, vade="2026-03-01"),    # sözsüz cari
    o("odeme_sozu", "2026-03-10", cari="C1", soz_tarihi="2026-03-31"),
    o("odeme_sozu", "2026-03-10", cari="C2", soz_tarihi="2026-03-20"),
    R("h12", "hatirlatma", tarih="2026-03-12"),
    R("h16", "hatirlatma", tarih="2026-03-16"), R("g16", "gecikmis", cari="C1", tarih="2026-03-16"),
    o("tahsilat", "2026-03-18", cari="C1", yol="havale", banka="B1", tutar=1000),   # bağsız → S2: F1 kapanır; yalnız söz sırasında geciken F2 kalır
    R("h20", "hatirlatma", tarih="2026-03-20"),
    R("h21", "hatirlatma", tarih="2026-03-21"),
    R("h31", "hatirlatma", tarih="2026-03-31"),
    R("h01", "hatirlatma", tarih="2026-04-01"),
    R("h06", "hatirlatma", tarih="2026-04-06"), R("g06", "gecikmis", cari="C1", tarih="2026-04-06"),
    MZ("mz", "2026-01-01", "2026-04-30"),
], {"A": {
    # 12.03: C1 F1 1000 (F2 vadesi 15.03 gelmedi); C2 F4 200 + F3 600 (vade 10.03 < 12.03) = 800 — ikisi de söz kapsamında; C3 sözsüz 100
    "h12": _hat("2026-03-12", {"C3": 100}, {"C1": 1000, "C2": 800}),
    # 16.03: C1'de F2 söz sırasında gecikti → söz bütün borcu kapsar (S73 A), tutar 1000 + 400
    "h16": _hat("2026-03-16", {"C3": 100}, {"C1": 1400, "C2": 800}),
    "g16": {"cari": "C1", "tarih": "2026-03-16", "gecikmis": 1400, "supheli": 0,
            "detay": [{"kalem": "fatura:F1", "vade": "2026-03-01", "kalan": 1000}, {"kalem": "fatura:F2", "vade": "2026-03-15", "kalan": 400}]},
    # 20.03: C1'de yalnız söz sırasında geciken F2 400 kaldı — söz sürer; C2 söz günü (S72)
    "h20": _hat("2026-03-20", {"C3": 100}, {"C1": 400, "C2": 800}),
    "h21": _hat("2026-03-21", {"C2": 800, "C3": 100}, {"C1": 400}),
    "h31": _hat("2026-03-31", {"C2": 800, "C3": 100}, {"C1": 400}),
    # 01.04: C1 söz geçti → bütün gecikmiş borcuyla girer; 06.04: söz bittikten sonra geciken F5 de
    "h01": _hat("2026-04-01", {"C1": 400, "C2": 800, "C3": 100}),
    "h06": _hat("2026-04-06", {"C1": 700, "C2": 800, "C3": 100}),
    "g06": {"cari": "C1", "tarih": "2026-04-06", "gecikmis": 700, "supheli": 0,
            "detay": [{"kalem": "fatura:F2", "vade": "2026-03-15", "kalan": 400}, {"kalem": "fatura:F5", "vade": "2026-04-05", "kalan": 300}]},
    # söz defter olayı değil (G-5): 120|C1 = 1000 + 400 + 300 − 1000
    "mz/satirlar/120|C1/bakiye": 700, "mz/satirlar/120|C2/bakiye": 800, "mz/satirlar/120|C3/bakiye": 100, "mz/satirlar/102.B1/bakiye": 1000,
    "mz/satirlar/600/bakiye": -2600, "redler": [],
}}, aciklama="S73: Ödeme Sözü carinin bütün borcunu kapsar — söz öncesi ve söz sırasında geciken kalem söz bitene kadar cariyi otomatik listeye sokmaz; "
             "söz bitince cari bütün gecikmiş borcuyla (sonra geciken dahil) girer.")

# ------------------------------------------------------------------------------------------------ S103: S79 (olağan bağlı kayıtta aynı düzeltmede bağ + cari)
S("s103-s79-olagan-bag-cari", ["S79", "S57", "S54", "S45", "U2", "G-7", "C-03", "T-01", "T-05", "H-04", "M1e", "karar (1)", "karar (2)", "S2", "P5", "P6"], [
    o("kasa_acilis", "2026-01-01", id="KA", tutar=1000),
    o("satis_faturasi", "2026-01-05", id="F1", cari="C1", M=1000, K=0, vade="2026-01-31"),
    o("satis_faturasi", "2026-01-06", id="F3", cari="C3", M=500, K=0, vade="2026-01-20"),
    o("satis_faturasi", "2026-01-06", id="F5", cari="C3", M=600, K=0, vade="2026-02-28"),
    o("taksit_karti", "2026-01-07", id="TK1", cari="C1", kaynak="yeni_borc", toplam=300, taksitler=[{"vade": "2026-02-01", "tutar": 300}]),
    o("taksit_karti", "2026-01-07", id="TK3", cari="C3", kaynak="yeni_borc", toplam=400, taksitler=[{"vade": "2026-02-01", "tutar": 400}]),
    o("alis_faturasi", "2026-01-05", id="A1", cari="T1", fatura_turu="gider", gider_turu="genel", M=1000, K=0, vade="2026-01-31"),
    o("alis_faturasi", "2026-01-05", id="A3", cari="T2", fatura_turu="gider", gider_turu="genel", M=800, K=0, vade="2026-02-28"),
    o("alis_faturasi", "2026-01-06", id="A4", cari="T2", fatura_turu="gider", gider_turu="genel", M=500, K=0, vade="2026-02-15"),
    # olağan (geri yüklenmemiş) bağlı kayıtlar
    o("tahsilat", "2026-01-10", id="PA", cari="C1", yol="havale", banka="B1", tutar=300, fatura="F1"),
    o("tahsilat", "2026-01-11", id="PB", cari="C1", yol="havale", banka="B1", tutar=200, fatura="F1"),
    o("tahsilat", "2026-01-12", id="PC", cari="C1", yol="havale", banka="B1", tutar=100, fatura="F1"),
    o("tahsilat", "2026-01-12", id="PD", cari="C1", yol="havale", banka="B1", tutar=50, fatura="F1"),
    o("tahsilat", "2026-01-13", id="PT", cari="C1", yol="havale", banka="B1", tutar=300, taksit_karti="TK1"),
    o("tahsilat", "2026-01-14", id="PK", cari="C1", yol="nakit", tutar=150, fatura="F1", yedekten=True),   # geri yüklenmiş ama açılıştan SONRA: olağan
    o("odeme", "2026-01-15", id="OA", cari="T1", yol="havale", banka="B1", tutar=400, fatura="A1"),
    R("g1a", "gecikmis", cari="C1", tarih="2026-02-02"), R("g3a", "gecikmis", cari="C3", tarih="2026-02-02"),
    R("akt2a", "acik_kalemler", cari="T2", tarih="2026-01-16"),
    o("duzenle", kaynak="PA", degisiklik={"cari": "C3", "fatura": "F5"}),                          # S79: yeni carinin (vadesi sonra gelen) faturasına
    o("duzenle", kaynak="PB", degisiklik={"cari": "C3", "fatura": None, "taksit_karti": "TK3"}),   # S79: yeni carinin kartına
    o("duzenle", kaynak="PC", degisiklik={"cari": "C2", "fatura": None}),                          # S79: bağ kaldırıldı + cari
    o("duzenle", kaynak="PD", degisiklik={"cari": "C3"}),                       # bağ değişmedi → S57 BAG_KALDIRILMALI
    o("duzenle", kaynak="PD", degisiklik={"cari": "C3", "fatura": "F1"}),       # aynı bağ yeniden yazıldı (değişmedi) → S57 BAG_KALDIRILMALI
    o("duzenle", kaynak="PT", degisiklik={"cari": "C3", "taksit_karti": None, "fatura": "F3"}),   # S79: kart bağından yeni carinin faturasına
    o("duzenle", kaynak="PK", degisiklik={"cari": "C3", "fatura": None, "tutar": 100, "aciklama": "doğru cari"}),   # S79 + tutar / açıklama (X10)
    o("duzenle", kaynak="OA", degisiklik={"cari": "T2", "fatura": "A3"}),       # S79 ödemede: yeni carinin (vadesi sonra gelen) alış faturasına
    MZ("mz", "2026-01-01", "2026-01-31"), R("mu", "mutabakat_uyarilari", tarih="2026-01-31"), R("mod", "moduller", tarih="2026-01-31"),
    R("g1b", "gecikmis", cari="C1", tarih="2026-02-02"), R("g3b", "gecikmis", cari="C3", tarih="2026-02-02"), R("g2b", "gecikmis", cari="C2", tarih="2026-02-02"),
    R("ak3", "acik_kalemler", cari="C3", tarih="2026-02-02"), R("kt3", "kartlar", cari="C3", tarih="2026-02-02"), R("kt1", "kartlar", cari="C1", tarih="2026-02-02"),
    R("akt1", "acik_kalemler", cari="T1", tarih="2026-01-16"), R("akt2", "acik_kalemler", cari="T2", tarih="2026-01-16"),
    R("hat", "hatirlatma", tarih="2026-02-02"),
], {"A": {
    # ÖNCE: F1 1000 − (300 + 200 + 100 + 50 + 150) = 200 açık (vade 31.01); TK1 taksiti PT ile kapalı → 02.02'de 200
    #       C3: F3 500 (vade 20.01) + TK3 400 (vade 01.02) = 900 gecikmiş (F5 vadesi 28.02); T2: A4 500, A3 800 açık
    "g1a/gecikmis": 200, "g3a/gecikmis": 900,
    "akt2a": [{"k": "fatura:A4", "tur": "fatura", "kalan": -500, "vade": "2026-02-15", "tarih": "2026-01-06"},
              {"k": "fatura:A3", "tur": "fatura", "kalan": -800, "vade": "2026-02-28", "tarih": "2026-01-05"}],
    "redler": ["BAG_KALDIRILMALI", "BAG_KALDIRILMALI"],
    # SONRA (kayıtlar kendi günlerinde yeni carileriyle yeniden türetilir, G-7):
    #   PA 300 → C3 F5 (bağ; bağsız olsaydı vadesi önce gelen F3 kapanırdı): F5 300 açık · PB 200 → C3 TK3: taksit 200 açık
    #   PT 300 → C3 F3: F3 200 · PK 100 (tutar düzeltildi) → C3 bağsız 14.01: S2 vadesi önce gelen F3 (20.01) → F3 100
    #   PC 100 → C2 bağsız (borcu yok → avans) · PD 50 C1'de F1'e bağlı kaldı · OA 400 → T2 A3 (bağ): A3 400, A4 500 açık; T1 A1 1000 açık
    #   C1: F1 1000 − 50 = 950 (vade 31.01) + TK1 300 yeniden açık (vade 01.02) → 02.02'de 1250
    # Kasa 100 = 1000 + 100; 102.B1 = 300 + 200 + 100 + 50 + 300 − 400 = 550
    "mz/satirlar/100/bakiye": 1100, "mz/satirlar/102.B1/bakiye": 550,
    "mz/satirlar/120|C1/bakiye": 1250, "mz/satirlar/120|C3/bakiye": 600, "mz/satirlar/120|C2/bakiye": -100,
    "mz/satirlar/320|T1/bakiye": -1000, "mz/satirlar/320|T2/bakiye": -900,
    "mz/satirlar/600/bakiye": -2100, "mz/satirlar/600.90/bakiye": -700, "mz/satirlar/770/bakiye": 2300, "mz/satirlar/519/bakiye": -1000,
    "mu": [], "mod/taksit_odenen|TK3": 200, "mod/taksit_odenen|TK1": 0,
    "g1b": {"cari": "C1", "tarih": "2026-02-02", "gecikmis": 1250, "supheli": 0,
            "detay": [{"kalem": "fatura:F1", "vade": "2026-01-31", "kalan": 950}, {"kalem": "kart:TK1", "vade": "2026-02-01", "kalan": 300}]},
    "g3b/gecikmis": 300, "g2b/gecikmis": 0,
    "ak3": [{"k": "fatura:F3", "tur": "fatura", "kalan": 100, "vade": "2026-01-20", "tarih": "2026-01-06"},
            {"k": "kart:TK3", "tur": "taksit", "kalan": 200, "vade": "2026-02-01", "tarih": "2026-01-07"},
            {"k": "fatura:F5", "tur": "fatura", "kalan": 300, "vade": "2026-02-28", "tarih": "2026-01-06"}],
    "kt3": {"TK3": {"kapali": False, "taksitler": [{"vade": "2026-02-01", "tutar": 400, "kalan": 200}]}},
    "kt1": {"TK1": {"kapali": False, "taksitler": [{"vade": "2026-02-01", "tutar": 300, "kalan": 300}]}},
    "akt1": [{"k": "fatura:A1", "tur": "fatura", "kalan": -1000, "vade": "2026-01-31", "tarih": "2026-01-05"}],
    "akt2": [{"k": "fatura:A4", "tur": "fatura", "kalan": -500, "vade": "2026-02-15", "tarih": "2026-01-06"},
             {"k": "fatura:A3", "tur": "fatura", "kalan": -400, "vade": "2026-02-28", "tarih": "2026-01-05"}],
    "hat": _hat("2026-02-02", {"C1": 1250, "C3": 300}),
}}, aciklama="S79: olağan bağlı kayıtta aynı düzeltmede bağ + cari S54 gibi kabul — bağ yeni carinin faturasına / kartına ya da kaldırılır (tahsilat ve ödeme); "
             "bağ değişmeden cari değişirse S57 red; geri yüklenmiş ama açılıştan sonra tarihli kayıt olağan.")

# ================================================================================================ kâhin bakımı 10 (S80, S81; README L1–L10)
# Elle değerler model DEĞİŞTİRİLMEDEN ÖNCE yazıldı (ders 40). Alış faturası formundaki peşin ödeme (L4) ve KS 2 / 3 durumları: senaryo yok (kâhin susar ya da karar dışı).

# ------------------------------------------------------------------------------------------------ S104: S80 (formdaki peşinin carisi düzeltilemez)
S("s104-s80-formdaki-pesin-cari", ["S80", "F-12", "F-14", "G-7", "S26", "S40", "S44", "S20", "T12", "B11", "X10", "L1", "L2", "L3"], [
    o("satis_faturasi", "2026-01-05", id="F1", cari="C1", M=1000, K=0, vade="2026-01-31"),
    o("tahsilat", "2026-01-05", id="P1", cari="C1", yol="havale", banka="B1", tutar=300, fatura="F1", fatura_odemesi=True),   # formdaki peşin (olağan)
    # bakım 13 (A7 s104; README Ü19): formdaki peşin faturayla aynı anda girilir → P2 F2'nin hemen ardında; P2 açılıştan önce tarihli Kasa hareketi olduğundan F2, P2 ve
    # Kasa açılışı (KA) aynı yedekten gelir (yedekten: true — R8 yedekten gelen veride uygulanmaz); değerler değişmez
    o("satis_faturasi", "2026-01-06", id="F2", cari="C1", M=800, K=0, vade="2026-01-31", yedekten=True),
    o("tahsilat", "2026-01-06", id="P2", cari="C1", yol="nakit", tutar=200, fatura="F2", fatura_odemesi=True, yedekten=True),  # geri yüklenmiş, açılıştan önce
    o("kasa_acilis", "2026-01-08", id="KA", tutar=1000, yedekten=True),
    o("satis_faturasi", "2026-01-07", id="F3", cari="C3", M=500, K=0, vade="2026-01-20"),
    R("g1a", "gecikmis", cari="C1", tarih="2026-02-01"), R("g3a", "gecikmis", cari="C3", tarih="2026-02-01"),
    o("duzenle", kaynak="P1", degisiklik={"cari": "C3"}),                              # S80: FATURA_DUZENLENMELI
    o("duzenle", kaynak="P1", degisiklik={"cari": "C3", "tutar": 250}),                # düzeltmenin TAMAMI red (tutar da yazılmaz)
    o("duzenle", kaynak="P1", degisiklik={"cari": "C3", "fatura": "F3"}),              # S79 formdaki peşine uygulanmaz: red
    o("duzenle", kaynak="P1", degisiklik={"cari": "C3", "fatura": None}),              # bağ kaldırılsa da red
    o("duzenle", kaynak="P1", degisiklik={"cari": "C3", "tarih": "2026-01-09"}),       # tarih de yazılmaz
    o("duzenle", kaynak="P2", degisiklik={"cari": "C3"}),                              # geri yüklenmiş, açılış öncesi (S40 yolu): red
    o("duzenle", kaynak="P2", degisiklik={"cari": "C3", "aciklama": "Yanlış cari"}),   # red (açıklama da yazılmaz)
    o("duzenle", kaynak="P2", degisiklik={"cari": "C3", "tarih": "2026-01-07"}),       # tarih açılıştan önceki başka güne: T12 önce → KASA_ACILIS_ONCE
    o("duzenle", kaynak="P2", degisiklik={"cari": "C3", "tarih": "2026-01-09"}),       # açılıştan sonraya alınsa da cari: red
    MZ("mz1", "2026-01-01", "2026-01-31"),
    o("duzenle", kaynak="P1", degisiklik={"tutar": 350, "aciklama": "Peşin düzeltme"}),   # carisi aynı: bugünkü kural (G-7) → kabul
    o("duzenle", kaynak="P2", degisiklik={"tutar": 250}),                              # S26 → kabul (uyarı sürer)
    o("duzenle", kaynak="P1", degisiklik={"cari": "C1", "aciklama": "Aynı cari"}),     # aynı cari: cari düzeltmesi değil → kabul
    MZ("mz2", "2026-01-01", "2026-01-31"),
    R("g1", "gecikmis", cari="C1", tarih="2026-02-01"), R("g3", "gecikmis", cari="C3", tarih="2026-02-01"),
    R("ak1", "acik_kalemler", cari="C1", tarih="2026-02-01"), R("mu", "mutabakat_uyarilari", tarih="2026-01-31"),
], {"A": {
    # ÖNCE: F1 1000 − P1 300 = 700, F2 800 − P2 200 = 600 (ikisi vade 31.01) → 01.02'de C1 1300; C3 F3 500 (vade 20.01)
    "g1a/gecikmis": 1300, "g3a/gecikmis": 500,
    "redler": ["FATURA_DUZENLENMELI"] * 7 + ["KASA_ACILIS_ONCE", "FATURA_DUZENLENMELI"],
    # redlerden sonra hiçbir şey değişmedi: 120|C1 = 1800 − 500 = 1300; 120|C3 500; Kasa 1000 + 200 = 1200; 102.B1 300
    "mz1/satirlar/120|C1/bakiye": 1300, "mz1/satirlar/120|C3/bakiye": 500, "mz1/satirlar/100/bakiye": 1200, "mz1/satirlar/102.B1/bakiye": 300,
    # kabul: P1 350 (F1 650 açık), P2 250 (F2 550 açık); 120|C1 = 1800 − 600 = 1200; Kasa 1250; 102.B1 350; C3 değişmez
    "mz2/satirlar/120|C1/bakiye": 1200, "mz2/satirlar/120|C3/bakiye": 500, "mz2/satirlar/100/bakiye": 1250, "mz2/satirlar/102.B1/bakiye": 350,
    "mz2/satirlar/600/bakiye": -2300,
    "g1/gecikmis": 1200, "g3/gecikmis": 500,
    "ak1": [{"k": "fatura:F1", "tur": "fatura", "kalan": 650, "vade": "2026-01-31", "tarih": "2026-01-05"},
            {"k": "fatura:F2", "tur": "fatura", "kalan": 550, "vade": "2026-01-31", "tarih": "2026-01-06"}],
    "mu": [{"kod": "KASA_ACILIS_ONCESI_HAREKET", "kaynak": "P2", "tarih": "2026-01-06", "acilis": "2026-01-08"}],
}}, aciklama="S80: fatura formunda alınan peşin tahsilatın carisi düzeltmeyle değiştirilemez — FATURA_DUZENLENMELI, düzeltmenin tamamı (olağan ve geri yüklenmiş "
             "açılış öncesi kayıtta; S79 uygulanmaz); carisi aynı peşinin tutarı / açıklaması bugünkü kuralla kabul.")

# ------------------------------------------------------------------------------------------------ S105: S81 (olağan düzeltmede Normal Cari sınırı)
S("s105-s81-olagan-normal-cari-siniri", ["S81", "S56", "S79", "S57", "T-13", "K3", "J-01", "§3.11b/2", "S14", "S25", "G-7", "L5", "L6", "L9"], [
    o("satis_faturasi", "2026-01-02", id="F6", cari="C2", M=19000, K=0, vade="2026-01-31"),
    o("supheliye_al", "2026-01-03", id="SA", cari="C2", tutar=9000),                   # C2: 128 9000, 120 10000
    o("satis_faturasi", "2026-01-04", id="F7", cari="C3", M=5000, K=0, vade="2026-01-31"),
    o("supheliye_al", "2026-01-05", id="SB", cari="C3", tutar=4000),                   # C3: 128 4000, 120 1000 (F7 kısmen aktarıldı)
    o("satis_faturasi", "2026-01-05", id="F1", cari="C1", M=40000, K=0, vade="2026-01-31"),
    o("tahsilat", "2026-01-10", id="PA", cari="C1", yol="havale", banka="B1", tutar=10001, fatura="F1"),
    o("tahsilat", "2026-01-10", id="PB", cari="C1", yol="havale", banka="B1", tutar=9999, fatura="F1"),
    o("tahsilat", "2026-01-11", id="PC", cari="C1", yol="havale", banka="B1", tutar=1, fatura="F1"),
    o("tahsilat", "2026-01-11", id="PD", cari="C1", yol="havale", banka="B1", tutar=5000, fatura="F1"),
    o("tahsilat", "2026-01-12", id="PN", cari="C1", yol="havale", banka="B1", tutar=500, normal_cari=True),   # bağsız, Normal Cari seçili (C1'de şüpheli yok)
    o("tahsilat", "2026-01-12", id="PK", cari="C2", yol="havale", banka="B1", tutar=300),    # C2'nin kendi tahsilatı: K3 → 128'den
    MZ("mz0", "2026-01-01", "2026-01-31"),
    o("duzenle", kaynak="PA", degisiklik={"cari": "C2", "fatura": None, "normal_cari": True}),                      # 10001 > 10000: bir kuruş üstü → red
    o("duzenle", kaynak="PA", degisiklik={"cari": "C2", "fatura": None, "normal_cari": True, "aciklama": "x"}),     # düzeltmenin TAMAMI red
    o("duzenle", kaynak="PA", degisiklik={"cari": "C2"}),                              # bağ değişmedi → S57 BAG_KALDIRILMALI önce
    MZ("mz1", "2026-01-01", "2026-01-31"),
    o("duzenle", kaynak="PB", degisiklik={"cari": "C2", "fatura": None, "normal_cari": True}),   # 9999 < 10000: bir kuruş altı → kabul (120|C2 1)
    o("duzenle", kaynak="PC", degisiklik={"cari": "C2", "fatura": None, "normal_cari": True}),   # 1 = 1: eşit → kabul (120|C2 0)
    o("duzenle", kaynak="PD", degisiklik={"cari": "C3", "fatura": "F7"}),             # fatura bağı: 4000 128'den (S25 a), 120'de kapanan 1000 = 1000 → kabul
    o("duzenle", kaynak="PN", degisiklik={"cari": "C2"}),                             # bağsız Normal Cari kaydı şüpheli cariye: 500 > 0 → red
    o("duzenle", kaynak="PK", degisiklik={"normal_cari": True}),                      # aynı cari (U5 boşluğu, L5 iii): 300 > 0 → red
    MZ("mz2", "2026-01-01", "2026-01-31"),
    R("g1", "gecikmis", cari="C1", tarih="2026-02-01"), R("g2", "gecikmis", cari="C2", tarih="2026-02-01"), R("g3", "gecikmis", cari="C3", tarih="2026-02-01"),
    R("ak2", "acik_kalemler", cari="C2", tarih="2026-02-01"),
], {"A": {
    # ÖNCE: 120|C1 = 40000 − (10001 + 9999 + 1 + 5000 + 500) = 14499; C2 120 10000, 128 9000 − 300 (PK) = 8700; C3 120 1000, 128 4000; 102.B1 25801
    "mz0/satirlar/120|C1/bakiye": 14499, "mz0/satirlar/120|C2/bakiye": 10000, "mz0/satirlar/128|C2/bakiye": 8700,
    "mz0/satirlar/120|C3/bakiye": 1000, "mz0/satirlar/128|C3/bakiye": 4000, "mz0/satirlar/102.B1/bakiye": 25801,
    "redler": ["SUPHELI_NORMAL_ASIM", "SUPHELI_NORMAL_ASIM", "BAG_KALDIRILMALI", "SUPHELI_NORMAL_ASIM", "SUPHELI_NORMAL_ASIM"],
    # ilk üç redden sonra hiçbir şey değişmedi
    "mz1/satirlar/120|C1/bakiye": 14499, "mz1/satirlar/120|C2/bakiye": 10000, "mz1/satirlar/128|C2/bakiye": 8700,
    # SONRA: PB 9999 + PC 1 C2'nin 120'sine (F6'nın 120'deki 10000'i kapandı) → 120|C2 0; PD C3'te F7'yi kapattı: 128|C3 0, 120|C3 0;
    #        PN, PK red (değişmedi): 120|C1 = 40000 − PA 10001 − PN 500 = 29499; 128|C2 8700
    "mz2/satirlar/120|C1/bakiye": 29499, "mz2/satirlar/120|C2/bakiye": 0, "mz2/satirlar/128|C2/bakiye": 8700,
    "mz2/satirlar/120|C3/bakiye": 0, "mz2/satirlar/128|C3/bakiye": 0, "mz2/satirlar/102.B1/bakiye": 25801,
    "g1/gecikmis": 29499, "g2/gecikmis": 0, "g2/supheli": 8700, "g3/gecikmis": 0, "g3/supheli": 0,
    "ak2": [],
}}, aciklama="S81: olağan tahsilatın düzeltmesi kaydı şüpheli kaydı açık bir carinin 120'sine (Normal Cari ya da fatura bağı) alıp 120 bakiyesini aşarsa "
             "SUPHELI_NORMAL_ASIM, tamamı; bir kuruş altı ve eşitlik kabul; fatura bağında 128'den düşen kısım sayılmaz; bağsız kaydın carisi ve aynı carinin seçimi de.")

# ------------------------------------------------------------------------------------------------ S106: S83 (alış faturası formundaki peşin ödemenin carisi)
S("s106-s83-alis-formundaki-pesin-odeme-cari", ["S83", "S80", "F-12", "F-14", "G-7", "T-05", "S26", "S40", "S20", "T12", "B11", "X10", "Ö1", "Ö2"], [
    o("kasa_acilis", "2026-01-08", id="KA", tutar=1000),
    o("alis_faturasi", "2026-01-06", id="A2", cari="T1", fatura_turu="gider", gider_turu="genel", M=800, K=0, vade="2026-01-31"),
    o("odeme", "2026-01-06", id="O2", cari="T1", yol="nakit", tutar=200, fatura="A2", fatura_odemesi=True, yedekten=True),   # geri yüklenmiş, açılıştan önce
    o("alis_faturasi", "2026-01-09", id="A1", cari="T1", fatura_turu="gider", gider_turu="genel", M=1000, K=0, vade="2026-01-31"),
    o("odeme", "2026-01-09", id="O1", cari="T1", yol="nakit", tutar=300, fatura="A1", fatura_odemesi=True),   # alış faturası formundaki peşin (olağan)
    o("alis_faturasi", "2026-01-10", id="A3", cari="T2", fatura_turu="gider", gider_turu="genel", M=500, K=0, vade="2026-01-20"),
    MZ("mz0", "2026-01-01", "2026-01-31"), R("ak1a", "acik_kalemler", cari="T1", tarih="2026-02-01"),
    o("duzenle", kaynak="O1", degisiklik={"cari": "T2"}),                              # S83: FATURA_DUZENLENMELI (tek başına)
    o("duzenle", kaynak="O1", degisiklik={"cari": "T2", "tutar": 250}),                # düzeltmenin TAMAMI red (tutar da yazılmaz)
    o("duzenle", kaynak="O1", degisiklik={"cari": "T2", "fatura": "A3"}),              # S79 formdaki peşin ödemeye uygulanmaz: red
    o("duzenle", kaynak="O1", degisiklik={"cari": "T2", "fatura": None}),              # bağ kaldırılsa da red
    o("duzenle", kaynak="O1", degisiklik={"cari": "T2", "tarih": "2026-01-12"}),       # tarih de yazılmaz
    o("duzenle", kaynak="O2", degisiklik={"cari": "T2"}),                              # geri yüklenmiş, açılış öncesi (S40 yolu): red
    o("duzenle", kaynak="O2", degisiklik={"cari": "T2", "aciklama": "Yanlış cari"}),   # red (açıklama da yazılmaz)
    o("duzenle", kaynak="O2", degisiklik={"cari": "T2", "tarih": "2026-01-07"}),       # tarih açılıştan önceki başka güne: T12 önce → KASA_ACILIS_ONCE
    o("duzenle", kaynak="O2", degisiklik={"cari": "T2", "tarih": "2026-01-09"}),       # açılıştan sonraya alınsa da cari: red
    MZ("mz1", "2026-01-01", "2026-01-31"), R("ak2b", "acik_kalemler", cari="T2", tarih="2026-02-01"),
    o("duzenle", kaynak="O1", degisiklik={"tutar": 350, "aciklama": "Peşin düzeltme"}),   # carisi aynı: bugünkü kural (G-7) → kabul
    o("duzenle", kaynak="O2", degisiklik={"tutar": 250}),                              # S26 → kabul (uyarı sürer)
    o("duzenle", kaynak="O1", degisiklik={"cari": "T1", "aciklama": "Aynı cari"}),     # aynı cari: cari düzeltmesi değil → kabul
    MZ("mz2", "2026-01-01", "2026-01-31"),
    R("ak1", "acik_kalemler", cari="T1", tarih="2026-02-01"), R("ak2", "acik_kalemler", cari="T2", tarih="2026-02-01"),
    R("mu", "mutabakat_uyarilari", tarih="2026-01-31"),
], {"A": {
    # ÖNCE: 320|T1 = −(800 + 1000) + 200 + 300 = −1300; 320|T2 −500; Kasa 1000 − 200 − 300 = 500. A2 800 − 200 = 600, A1 1000 − 300 = 700 açık (ikisi vade 31.01)
    "mz0/satirlar/320|T1/bakiye": -1300, "mz0/satirlar/320|T2/bakiye": -500, "mz0/satirlar/100/bakiye": 500,
    "ak1a": [{"k": "fatura:A2", "tur": "fatura", "kalan": -600, "vade": "2026-01-31", "tarih": "2026-01-06"},
             {"k": "fatura:A1", "tur": "fatura", "kalan": -700, "vade": "2026-01-31", "tarih": "2026-01-09"}],
    "redler": ["FATURA_DUZENLENMELI"] * 7 + ["KASA_ACILIS_ONCE", "FATURA_DUZENLENMELI"],
    # redlerden sonra hiçbir şey değişmedi; A3 (T2) açık 500
    "mz1/satirlar/320|T1/bakiye": -1300, "mz1/satirlar/320|T2/bakiye": -500, "mz1/satirlar/100/bakiye": 500,
    "ak2b": [{"k": "fatura:A3", "tur": "fatura", "kalan": -500, "vade": "2026-01-20", "tarih": "2026-01-10"}],
    # kabul: O1 350 (A1 650 açık), O2 250 (A2 550 açık); 320|T1 = −1800 + 600 = −1200; Kasa 1000 − 250 − 350 = 400; T2 değişmez
    "mz2/satirlar/320|T1/bakiye": -1200, "mz2/satirlar/320|T2/bakiye": -500, "mz2/satirlar/100/bakiye": 400,
    "ak1": [{"k": "fatura:A2", "tur": "fatura", "kalan": -550, "vade": "2026-01-31", "tarih": "2026-01-06"},
            {"k": "fatura:A1", "tur": "fatura", "kalan": -650, "vade": "2026-01-31", "tarih": "2026-01-09"}],
    "ak2": [{"k": "fatura:A3", "tur": "fatura", "kalan": -500, "vade": "2026-01-20", "tarih": "2026-01-10"}],
    "mu": [{"kod": "KASA_ACILIS_ONCESI_HAREKET", "kaynak": "O2", "tarih": "2026-01-06", "acilis": "2026-01-08"}],
}}, aciklama="S83: alış faturası formunda yapılan peşin ödemenin carisi düzeltmeyle değişmez — S80 ile aynı FATURA_DUZENLENMELI, düzeltmenin tamamı (olağan ve "
             "geri yüklenmiş açılış öncesi kayıtta; S79 uygulanmaz; T12 önce); carisi aynı peşin ödemenin tutarı / açıklaması bugünkü kuralla kabul.")

# ------------------------------------------------------------------------------------------------ S107: S84 (formdaki peşinin bağı, cari aynı)
S("s107-s84-formdaki-pesin-bagi", ["S84", "S80", "S83", "F-12", "F-14", "G-7", "T-01", "T-05", "H-04", "M1e", "S26", "S44", "S20", "T12", "B11", "Ö4", "Ö5"], [
    o("kasa_acilis", "2026-01-08", id="KA", tutar=1000),
    o("satis_faturasi", "2026-01-05", id="F1", cari="C1", M=1000, K=0, vade="2026-01-31"),
    o("tahsilat", "2026-01-05", id="P1", cari="C1", yol="havale", banka="B1", tutar=300, fatura="F1", fatura_odemesi=True),   # formdaki peşin (olağan)
    o("satis_faturasi", "2026-01-06", id="F2", cari="C1", M=800, K=0, vade="2026-01-31"),
    o("tahsilat", "2026-01-06", id="P2", cari="C1", yol="nakit", tutar=200, fatura="F2", fatura_odemesi=True, yedekten=True),  # geri yüklenmiş, açılıştan önce
    o("satis_faturasi", "2026-01-07", id="F4", cari="C1", M=400, K=0, vade="2026-01-15"),
    o("taksit_karti", "2026-01-07", id="TK1", cari="C1", kaynak="yeni_borc", toplam=100, taksitler=[{"vade": "2026-02-10", "tutar": 100}]),
    o("alis_faturasi", "2026-01-09", id="A1", cari="T1", fatura_turu="gider", gider_turu="genel", M=1000, K=0, vade="2026-01-31"),
    o("odeme", "2026-01-09", id="O1", cari="T1", yol="nakit", tutar=300, fatura="A1", fatura_odemesi=True),   # alış faturası formundaki peşin (olağan)
    o("alis_faturasi", "2026-01-10", id="A4", cari="T1", fatura_turu="gider", gider_turu="genel", M=600, K=0, vade="2026-01-20"),
    MZ("mz0", "2026-01-01", "2026-01-31"), R("g1a", "gecikmis", cari="C1", tarih="2026-02-01"),
    o("duzenle", kaynak="P1", degisiklik={"fatura": "F4"}),                            # S84: başka faturaya → FATURA_DUZENLENMELI
    o("duzenle", kaynak="P1", degisiklik={"fatura": None}),                            # bağ kaldırılır → red
    o("duzenle", kaynak="P1", degisiklik={"fatura": None, "taksit_karti": "TK1"}),     # taksit kartına çevrilir → red
    o("duzenle", kaynak="P1", degisiklik={"fatura": "F4", "tutar": 250, "aciklama": "x"}),   # düzeltmenin TAMAMI red
    o("duzenle", kaynak="P1", degisiklik={"fatura": "F4", "cari": "C1"}),              # cari aynı yazılmış: yine S84 → red
    o("duzenle", kaynak="P1", degisiklik={"fatura": None, "tarih": "2026-01-09"}),     # tarih de yazılmaz
    o("duzenle", kaynak="P2", degisiklik={"fatura": "F4"}),                            # geri yüklenmiş, açılış öncesi (S44 yolu): red (V3 (e) susması kalktı)
    o("duzenle", kaynak="P2", degisiklik={"fatura": None}),                            # red
    o("duzenle", kaynak="P2", degisiklik={"fatura": "F4", "tarih": "2026-01-07"}),     # tarih açılıştan önceki başka güne: T12 önce → KASA_ACILIS_ONCE
    o("duzenle", kaynak="P2", degisiklik={"fatura": None, "tarih": "2026-01-09"}),     # açılıştan sonraya alınsa da bağ: red
    o("duzenle", kaynak="O1", degisiklik={"fatura": "A4"}),                            # ödeme yönü (alış formundaki peşin, Ö4): red
    o("duzenle", kaynak="O1", degisiklik={"fatura": None}),                            # red
    MZ("mz1", "2026-01-01", "2026-01-31"), R("g1", "gecikmis", cari="C1", tarih="2026-02-01"),
    R("ak1", "acik_kalemler", cari="C1", tarih="2026-02-01"), R("akt1", "acik_kalemler", cari="T1", tarih="2026-02-01"),
    o("duzenle", kaynak="P1", degisiklik={"fatura": "F1", "aciklama": "Aynı fatura"}),   # aynı bağ yeniden yazıldı: değişiklik değil → kabul
    o("duzenle", kaynak="P2", degisiklik={"fatura": "F2", "tutar": 250}),              # aynı bağ + S26 tutarı → kabul (uyarı sürer)
    o("duzenle", kaynak="O1", degisiklik={"fatura": "A1", "tutar": 350}),              # aynı bağ + tutar (G-7) → kabul
    MZ("mz2", "2026-01-01", "2026-01-31"), R("g2", "gecikmis", cari="C1", tarih="2026-02-01"),
    R("ak2", "acik_kalemler", cari="C1", tarih="2026-02-01"), R("akt2", "acik_kalemler", cari="T1", tarih="2026-02-01"),
    R("mu", "mutabakat_uyarilari", tarih="2026-01-31"),
], {"A": {
    # ÖNCE: 120|C1 = 1000 + 800 + 400 + 100 − 300 − 200 = 1800; Kasa 1000 + 200 − 300 = 900; 102.B1 300; 320|T1 = −1600 + 300 = −1300
    "mz0/satirlar/120|C1/bakiye": 1800, "mz0/satirlar/100/bakiye": 900, "mz0/satirlar/102.B1/bakiye": 300, "mz0/satirlar/320|T1/bakiye": -1300,
    # 01.02'de gecikmiş (vade < 01.02): F1 700 + F2 600 + F4 400 = 1700 (TK1 taksidi 10.02)
    "g1a/gecikmis": 1700,
    "redler": ["FATURA_DUZENLENMELI"] * 8 + ["KASA_ACILIS_ONCE"] + ["FATURA_DUZENLENMELI"] * 3,
    # redlerden sonra hiçbir şey değişmedi (bağlar aynı: F4 400, F1 700, F2 600, TK1 100 açık; A4 600, A1 700 açık)
    "mz1/satirlar/120|C1/bakiye": 1800, "mz1/satirlar/100/bakiye": 900, "mz1/satirlar/102.B1/bakiye": 300, "mz1/satirlar/320|T1/bakiye": -1300,
    "g1/gecikmis": 1700,
    "ak1": [{"k": "fatura:F4", "tur": "fatura", "kalan": 400, "vade": "2026-01-15", "tarih": "2026-01-07"},
            {"k": "fatura:F1", "tur": "fatura", "kalan": 700, "vade": "2026-01-31", "tarih": "2026-01-05"},
            {"k": "fatura:F2", "tur": "fatura", "kalan": 600, "vade": "2026-01-31", "tarih": "2026-01-06"},
            {"k": "kart:TK1", "tur": "taksit", "kalan": 100, "vade": "2026-02-10", "tarih": "2026-01-07"}],
    "akt1": [{"k": "fatura:A4", "tur": "fatura", "kalan": -600, "vade": "2026-01-20", "tarih": "2026-01-10"},
             {"k": "fatura:A1", "tur": "fatura", "kalan": -700, "vade": "2026-01-31", "tarih": "2026-01-09"}],
    # kabul: P2 250 (F2 550 açık), O1 350 (A1 650 açık); 120|C1 1750; Kasa 1000 + 250 − 350 = 900; 320|T1 = −1600 + 350 = −1250
    "mz2/satirlar/120|C1/bakiye": 1750, "mz2/satirlar/100/bakiye": 900, "mz2/satirlar/102.B1/bakiye": 300, "mz2/satirlar/320|T1/bakiye": -1250,
    "g2/gecikmis": 1650,
    "ak2": [{"k": "fatura:F4", "tur": "fatura", "kalan": 400, "vade": "2026-01-15", "tarih": "2026-01-07"},
            {"k": "fatura:F1", "tur": "fatura", "kalan": 700, "vade": "2026-01-31", "tarih": "2026-01-05"},
            {"k": "fatura:F2", "tur": "fatura", "kalan": 550, "vade": "2026-01-31", "tarih": "2026-01-06"},
            {"k": "kart:TK1", "tur": "taksit", "kalan": 100, "vade": "2026-02-10", "tarih": "2026-01-07"}],
    "akt2": [{"k": "fatura:A4", "tur": "fatura", "kalan": -600, "vade": "2026-01-20", "tarih": "2026-01-10"},
             {"k": "fatura:A1", "tur": "fatura", "kalan": -650, "vade": "2026-01-31", "tarih": "2026-01-09"}],
    "mu": [{"kod": "KASA_ACILIS_ONCESI_HAREKET", "kaynak": "P2", "tarih": "2026-01-06", "acilis": "2026-01-08"}],
}}, aciklama="S84: formdaki peşinin carisi aynı kalıp bağı (başka fatura, kaldırma, taksit kartı) değiştirilmek istenirse FATURA_DUZENLENMELI, düzeltmenin tamamı — "
             "olağan ve geri yüklenmiş açılış öncesi kayıtta, tahsilat ve alış formundaki ödemede; T12 önce; aynı bağın yeniden yazılması değişiklik değil.")

# ------------------------------------------------------------------------------------------------ S108: S85 (Normal Cari kaydın yalnız tutar / tarih düzeltmesi, olağan)
S("s108-s85-normal-cari-tutar-tarih", ["S85", "S56", "S81", "K10-3", "T-13", "K3", "J-01", "H-03", "H-04", "M1e", "§3.11b/2", "G-7", "Ö7", "Ö9", "S155", "Ü20"], [
    o("satis_faturasi", "2026-01-02", id="F6", cari="C2", M=1000, K=0, vade="2026-01-31"),
    o("supheliye_al", "2026-01-03", id="SA", cari="C2", tutar=900),                    # C2: 128 900, 120 100
    o("satis_faturasi", "2026-01-04", id="F7", cari="C3", M=1000, K=0, vade="2026-01-31"),
    o("supheliye_al", "2026-01-05", id="SB", cari="C3", tutar=800),                    # C3: 128 800, 120 200
    o("satis_faturasi", "2026-01-05", id="F1", cari="C1", M=500, K=0, vade="2026-01-31"),
    o("tahsilat", "2026-01-07", id="PC1", cari="C1", yol="havale", banka="B1", tutar=100, normal_cari=True),   # C1'de şüpheli kaydı yok
    o("tahsilat", "2026-01-10", id="PN", cari="C2", yol="havale", banka="B1", tutar=50, normal_cari=True),     # C2: 120 50
    o("tahsilat", "2026-01-11", id="PK", cari="C2", yol="havale", banka="B1", tutar=300),                      # Normal Cari değil: K3 → 128'den (600)
    o("taksit_karti", "2026-01-12", id="TK3", cari="C3", kaynak="yeni_borc", toplam=300, taksitler=[{"vade": "2026-02-12", "tutar": 300}]),   # C3: 120 500
    o("tahsilat", "2026-01-16", id="PT", cari="C3", yol="havale", banka="B1", tutar=300, normal_cari=True),    # 300 ≤ 500 → C3: 120 200
    # bakım 13 (A7 s108, S155 = A; README Ü20): kart (12.01) SB'den sonra → 120'ye düşen 250 > 18.01'de 120|C3 (PKT hariç) 200 → RED (eski: kabul, 120 −50)
    o("tahsilat", "2026-01-18", id="PKT", cari="C3", yol="havale", banka="B1", tutar=250, taksit_karti="TK3"),
    MZ("mz0", "2026-01-01", "2026-01-31"),
    o("duzenle", kaynak="PN", degisiklik={"tutar": 101}),                              # 101 > 100 (PN hariç 10.01'de 120|C2): bir kuruş üstü → red
    MZ("mza", "2026-01-01", "2026-01-31"),
    o("duzenle", kaynak="PN", degisiklik={"tutar": 99, "aciklama": "Düzeltme"}),       # bir kuruş altı (açıklama birlikte) → kabul (120|C2 1)
    o("duzenle", kaynak="PN", degisiklik={"tutar": 100}),                              # eşit → kabul (120|C2 0)
    o("duzenle", kaynak="PK", degisiklik={"tutar": 400}),                              # Normal Cari değil: S85 dışı → kabul (K3: 128 500)
    o("duzenle", kaynak="PC1", degisiklik={"tutar": 500}),                             # şüpheli kaydı olmayan cari → kabul (120|C1 0)
    MZ("mz1", "2026-01-01", "2026-01-31"),
    o("duzenle", kaynak="PT", degisiklik={"tarih": "2026-01-10"}),                     # geri: 10.01'de 120|C3 (PT hariç) 200 < 300 → red
    MZ("mzb", "2026-01-01", "2026-01-12"),                                             # PT 16.01'de kaldı
    o("duzenle", kaynak="PT", degisiklik={"tarih": "2026-01-19"}),                     # ileri: 19.01'de 120|C3 (PT hariç) 500 (PKT reddedildi) ≥ 300 → KABUL (bakım 13; eski: red)
    MZ("mzc", "2026-01-01", "2026-01-17"),                                             # PT 19.01'e geçti (bakım 13)
    MZ("mz2", "2026-01-01", "2026-01-31"),
    o("duzenle", kaynak="PT", degisiklik={"tarih": "2026-01-13"}),                     # 13.01'de 500 → kabul
    o("duzenle", kaynak="PT", degisiklik={"tarih": "2026-01-19", "tutar": 250}),       # yeni günde 250 = 250 → kabul (sınır yeni günde, K10-3)
    MZ("mz3", "2026-01-01", "2026-01-31"),
    R("g2", "gecikmis", cari="C2", tarih="2026-02-01"), R("g3", "gecikmis", cari="C3", tarih="2026-02-15"),
    R("ak2", "acik_kalemler", cari="C2", tarih="2026-02-01"), R("ak3", "acik_kalemler", cari="C3", tarih="2026-02-15"),
], {"A": {
    # bakım 13 (A7 s108, S155 = A; README Ü20) — PKT RED (kart tahsilatının 120'ye düşen 250'si > 18.01'de 120|C3 200; toplam ölçü de 200): eski değerler parantezde
    # ÖNCE: 120|C2 = 1000 − 900 − 50 = 50, 128|C2 = 900 − 300 = 600; 120|C3 = 1000 − 800 + 300 − 300 = 200 (eski −50), 128|C3 800; 120|C1 400; 102.B1 = 100 + 50 + 300 + 300 = 750 (eski 1000)
    "mz0/satirlar/120|C2/bakiye": 50, "mz0/satirlar/128|C2/bakiye": 600, "mz0/satirlar/120|C3/bakiye": 200, "mz0/satirlar/128|C3/bakiye": 800,
    "mz0/satirlar/120|C1/bakiye": 400, "mz0/satirlar/102.B1/bakiye": 750,
    # redler: PKT (yeni), PN 101, PT geri 10.01 — PT ileri 19.01 artık kabul (eski: red)
    "redler": ["SUPHELI_NORMAL_ASIM"] * 3,
    # ilk PN reddinden sonra C2 değişmedi (PN 50)
    "mza/satirlar/120|C2/bakiye": 50, "mza/satirlar/102.B1/bakiye": 750,
    # geri reddinden sonra PT 16.01'de: 12.01'de 120|C3 = 1000 − 800 + 300 = 500, 102.B1 = 500 + 100 + 400 = 1000; ileri KABUL → PT 19.01: 17.01'de 120|C3 500 (eski 200),
    # 102.B1 1000 (eski 1300)
    "mzb/satirlar/120|C3/bakiye": 500, "mzb/satirlar/102.B1/bakiye": 1000, "mzc/satirlar/120|C3/bakiye": 500, "mzc/satirlar/102.B1/bakiye": 1000,
    # SONRA (C2 / C1): PN 100 → 120|C2 0; PK 400 → 128|C2 500; PC1 500 → 120|C1 0; 102.B1 = 500 + 100 + 400 + 300 = 1300 (eski 1550)
    "mz1/satirlar/120|C2/bakiye": 0, "mz1/satirlar/128|C2/bakiye": 500, "mz1/satirlar/120|C1/bakiye": 0, "mz1/satirlar/102.B1/bakiye": 1300,
    # PT 19.01'de: 120|C3 = 500 − 300 = 200 (eski −50)
    "mz2/satirlar/120|C3/bakiye": 200, "mz2/satirlar/128|C3/bakiye": 800, "mz2/satirlar/102.B1/bakiye": 1300,
    # SONRA (C3): PT 13.01 kabul, 19.01 + 250 kabul (19.01'de PT hariç 500 ≥ 250): 120|C3 = 500 − 250 = 250 (eski 0); 102.B1 = 500 + 100 + 400 + 250 = 1250 (eski 1500)
    "mz3/satirlar/120|C3/bakiye": 250, "mz3/satirlar/128|C3/bakiye": 800, "mz3/satirlar/120|C2/bakiye": 0, "mz3/satirlar/128|C2/bakiye": 500,
    "mz3/satirlar/102.B1/bakiye": 1250,
    # F6'nın 120'deki 100'ü PN ile kapandı; C3: PT 250 (bağsız Normal Cari) S2 sırasıyla F7'nin 120'deki 200'ünü ve TK3 taksidinin 50'sini kapatır → açık taksit 250
    # (vade 12.02) → 15.02'de gecikmiş 250 (eski 0: PKT 250 + PT 50 taksidi kapatıyordu)
    "g2/gecikmis": 0, "g2/supheli": 500, "g3/gecikmis": 250, "g3/supheli": 800,
    "ak2": [], "ak3": [{"k": "kart:TK3", "tur": "taksit", "kalan": 250, "vade": "2026-02-12", "tarih": "2026-01-12"}],
}}, aciklama="S85: şüpheli kaydı açık caride Normal Cari Hesaba İşle'li kaydın yalnız tutarı / tarihi düzeltilip 120 bakiyesi aşılırsa SUPHELI_NORMAL_ASIM (S56 ölçüsü; "
             "bir kuruş üstü red, altı ve eşitlik kabul); tarih değişirse sınır yeni günde (geri red, ileri ve aradaki gün kabul); Normal Cari olmayan ve şüphelisiz carinin kaydı kabul; "
             "S155 (bakım 13): taksit kartı tahsilatının 120'ye düşen kısmı da sınırda (PKT red).")

# ------------------------------------------------------------------------------------------------ S109: S85 (geri yüklenmiş, açılış öncesi Kasa kaydı — S26 tutarı, S40 yalnız cari)
S("s109-s85-geri-yuklenmis-cari-tutar", ["S85", "S56", "S40", "S26", "S20", "T-13", "K3", "J-01", "§3.11b/2", "G-7", "Ö7", "Ö8", "Ö9"], [
    o("kasa_acilis", "2026-01-20", id="KA", tutar=1000),
    o("satis_faturasi", "2026-01-02", id="F6", cari="C2", M=1000, K=0, vade="2026-01-31"),
    o("supheliye_al", "2026-01-03", id="SA", cari="C2", tutar=900),                    # C2: 128 900, 120 100
    o("satis_faturasi", "2026-01-04", id="F1", cari="C1", M=500, K=0, vade="2026-01-31"),
    o("satis_faturasi", "2026-01-05", id="F7", cari="C3", M=1000, K=0, vade="2026-01-31"),
    o("supheliye_al", "2026-01-06", id="SB", cari="C3", tutar=920),                    # C3: 128 920, 120 80
    o("tahsilat", "2026-01-08", id="PH", cari="C2", yol="nakit", tutar=20, normal_cari=True, yedekten=True),    # geri yüklenmiş, açılıştan önce
    o("tahsilat", "2026-01-10", id="PG1", cari="C1", yol="nakit", tutar=90, normal_cari=True, yedekten=True),
    o("tahsilat", "2026-01-12", id="PG2", cari="C1", yol="nakit", tutar=80, normal_cari=True, yedekten=True),
    MZ("mz0", "2026-01-01", "2026-01-31"),
    o("duzenle", kaynak="PH", degisiklik={"tutar": 101}),                              # S26 tutarı: 101 > 100 (PH hariç 08.01'de 120|C2) → red
    o("duzenle", kaynak="PH", degisiklik={"tutar": 101, "aciklama": "x"}),             # düzeltmenin TAMAMI red
    o("duzenle", kaynak="PG1", degisiklik={"cari": "C3"}),                             # S40 yalnız cari: 90 > 80 (10.01'de 120|C3) → red
    o("duzenle", kaynak="PG1", degisiklik={"cari": "C3", "aciklama": "Yanlış cari"}),  # red (açıklama da yazılmaz)
    MZ("mz1", "2026-01-01", "2026-01-31"),
    o("duzenle", kaynak="PH", degisiklik={"tutar": 99}),                               # bir kuruş altı → kabul (120|C2 1)
    o("duzenle", kaynak="PH", degisiklik={"tutar": 100}),                              # eşit → kabul (120|C2 0)
    o("duzenle", kaynak="PG2", degisiklik={"cari": "C3"}),                             # 80 = 80 → kabul (120|C3 0)
    o("duzenle", kaynak="PG1", degisiklik={"tutar": 95}),                              # C1'de şüpheli kaydı yok → kabul
    MZ("mz2", "2026-01-01", "2026-01-31"),
    R("g1", "gecikmis", cari="C1", tarih="2026-02-01"), R("g2", "gecikmis", cari="C2", tarih="2026-02-01"), R("g3", "gecikmis", cari="C3", tarih="2026-02-01"),
    R("mu", "mutabakat_uyarilari", tarih="2026-01-31"),
], {"A": {
    # ÖNCE: 120|C2 = 1000 − 900 − 20 = 80; 120|C3 = 1000 − 920 = 80; 120|C1 = 500 − 90 − 80 = 330; Kasa 1000 + 20 + 90 + 80 = 1190
    "mz0/satirlar/120|C2/bakiye": 80, "mz0/satirlar/128|C2/bakiye": 900, "mz0/satirlar/120|C3/bakiye": 80, "mz0/satirlar/128|C3/bakiye": 920,
    "mz0/satirlar/120|C1/bakiye": 330, "mz0/satirlar/100/bakiye": 1190,
    "redler": ["SUPHELI_NORMAL_ASIM"] * 4,
    "mz1/satirlar/120|C2/bakiye": 80, "mz1/satirlar/120|C3/bakiye": 80, "mz1/satirlar/120|C1/bakiye": 330, "mz1/satirlar/100/bakiye": 1190,
    # SONRA: PH 100 → 120|C2 0; PG2 C3'e → 120|C3 0; PG1 95 → 120|C1 = 500 − 95 = 405; Kasa 1000 + 100 + 95 + 80 = 1275; 128'ler değişmez
    "mz2/satirlar/120|C2/bakiye": 0, "mz2/satirlar/128|C2/bakiye": 900, "mz2/satirlar/120|C3/bakiye": 0, "mz2/satirlar/128|C3/bakiye": 920,
    "mz2/satirlar/120|C1/bakiye": 405, "mz2/satirlar/100/bakiye": 1275,
    "g1/gecikmis": 405, "g2/gecikmis": 0, "g2/supheli": 900, "g3/gecikmis": 0, "g3/supheli": 920,
    "mu": [{"kod": "KASA_ACILIS_ONCESI_HAREKET", "kaynak": "PH", "tarih": "2026-01-08", "acilis": "2026-01-20"},
           {"kod": "KASA_ACILIS_ONCESI_HAREKET", "kaynak": "PG1", "tarih": "2026-01-10", "acilis": "2026-01-20"},
           {"kod": "KASA_ACILIS_ONCESI_HAREKET", "kaynak": "PG2", "tarih": "2026-01-12", "acilis": "2026-01-20"}],
}}, aciklama="S85: geri yüklenmiş, Kasa açılışından önce tarihli Normal Cari kaydında S26 tutarı ya da S40 yalnız cari düzeltmesi şüpheli kaydı açık carinin 120 "
             "bakiyesini aşarsa SUPHELI_NORMAL_ASIM, tamamı; bir kuruş altı ve eşitlik kabul; Mutabakat Testi uyarısı sürer.")

# ================================================================================================ kâhin bakımı 12 (README Ş1–Ş17; elle değerler model DEĞİŞTİRİLMEDEN ÖNCE yazıldı)
# ------------------------------------------------------------------------------------------------ S110: S179 (K-14 / K-15 sınırı — o yolun EN GEÇ açılışı) + S183 (açık dönemde sonradan açılan hesap)
S("s110-s179-hesapsiz-sinir-en-gec-acilis", ["S179", "S183", "K-14", "K-15", "M-04", "M-05", "Ş3", "Ş4", "Ş9"], [
    o("banka_acilis", "2026-01-01", id="BA1", banka="B1", tutar=100000),
    o("banka_acilis", "2026-03-01", id="BA2", banka="B2", tutar=50000),         # banka hesaplarının EN GEÇ açılışı 01.03
    o("satis_faturasi", "2026-01-05", id="F1", cari="C1", M=50000, K=0),
    o("hesapsiz_hareket", "2026-02-10", id="H1", cari="C1", yon="tahsilat", tutar=20000),   # 10.02 < 01.03 (en geç) → 519; en erken (01.01) sınır olsaydı Hesabı Atanmamış
    o("alis_faturasi", "2026-01-10", id="A1", cari="T1", fatura_turu="gider", gider_turu="genel", M=80000, K=0),
    o("kart_borcuna_aktar", "2026-02-15", id="KB1", cari="T1", kart="KK1", tutar=30000),    # kart açılışı yok → sınır yok → 309.KK1
    MZ("mz1", "2026-01-01", "2026-03-31"),
    o("kart_acilis", "2026-03-01", id="KA1", kart="KK1", tutar=100000),       # S183 (açık dönem): kart hesaplarının en geç açılışı 01.03 → KB1 sınırın öncesine düşer → 519
    MZ("mz2", "2026-01-01", "2026-03-31"),
], {"A": {
    # mz1: 102.B1 100000, 102.B2 50000; 519 = −100000 − 50000 + 20000 (H1: banka tarafı yerine G, B 519) = −130000
    # 120|C1 = 50000 − 20000 = 30000; 600 −50000; 770 80000; 320|T1 = −80000 + 30000 = −50000; 309.KK1 −30000 (KB1 sınırdan sonra: A 309)
    "mz1/satirlar/102.B1/bakiye": 100000, "mz1/satirlar/102.B2/bakiye": 50000, "mz1/satirlar/519/bakiye": -130000,
    "mz1/satirlar/120|C1/bakiye": 30000, "mz1/satirlar/600/bakiye": -50000, "mz1/satirlar/770/bakiye": 80000,
    "mz1/satirlar/320|T1/bakiye": -50000, "mz1/satirlar/309.KK1/bakiye": -30000,
    # mz2: KA1 B 519 100000 / A 309.KK1 100000; KB1 artık B 320|T1 / A 519 30000 → 519 = −130000 + 100000 − 30000 = −60000; 309.KK1 = −100000 (yalnız açılış)
    "mz2/satirlar/519/bakiye": -60000, "mz2/satirlar/309.KK1/bakiye": -100000, "mz2/satirlar/320|T1/bakiye": -50000,
    "mz2/satirlar/120|C1/bakiye": 30000, "mz2/satirlar/102.B2/bakiye": 50000,
    "redler": [],
}}, aciklama="S179 A: hesabı atanmamış hareket o yolun EN GEÇ açılışından önceyse 519 (havale → banka hesapları, kart → kart hesapları); "
             "S183: sonradan açılan hesap sınırı ileri alır, önceki satır 519'a geçer (açık dönem).")

# ------------------------------------------------------------------------------------------------ S111: S174 = A + S180 = A (Kural Farkı Düzeltme Fişi kendi yılında; tersi asıl fişin yılına)
S("s111-s174-s180-kural-farki-kendi-yilinda", ["S174", "S180", "KG-15", "M7", "N-16", "R-03", "KG-16", "Ş10"], [
    o("borc_yaz", "2026-10-02", id="BY1", cari="C2", tutar=70000, aciklama="Açılış bakiyesi", yedekten=True),   # göç verisi (bakım 8 W1)
    o("donem_kilitle", tarih="2026-10-05", kural="2.4.9"),
    o("acilis_onayla", kaynak="BY1", karar="red"),       # S47: reddedilen aday 602.90 (C-01)
    R("fark0", "kural_farki"),
    o("kural_farki_duzelt"),                             # fiş 06.10.2026 (ilk açık gün, aynı mali yıl: eski hesabın tersi)
    R("fark1", "kural_farki"),
    o("donem_kilitle", tarih="2026-12-31"),              # S174: kilit yıl sonunu aşıyor
    o("kural_farki_duzelt"),                             # S174 A: yeni fiş ÖNERİLMEZ → red
    R("fark2", "kural_farki"),
    MZ("mz26", "2026-01-01", "2026-12-31"), MZ("mz27", "2027-01-01", "2027-12-31"),
    o("fis_ters", fis="fis2", tarih="2027-01-15"),       # S180: 2026'nın fişi 2027'de TERS kaydediliyor (fis2 = bu senaryonun Kural Farkı Düzeltme Fişi)
    R("fark3", "kural_farki"),
    o("kural_farki_duzelt"),                             # S197 = B (bakım 13, README Ü15): fark yeniden açıldı → yeni fiş 01.01.2027 (önceki mali yıl: 671) — eski (S180 okuması): red
    R("fark4", "kural_farki"),
    MZ("mz26b", "2026-01-01", "2026-12-31"), MZ("mz27b", "2027-01-01", "2027-12-31"),
], {"A": {
    # donmuş (2.4.9): BY1 B 120|C2 / A 500 70000; güncel (aday reddedildi): B 120|C2 / A 602.90 70000 → fark (güncel − donmuş): 500 +70000, 602.90 −70000
    "fark0": {"500": 70000, "602.90": -70000},
    # fiş 06.10.2026: B 500 70000 / A 602.90 70000 → kalan fark yok (alt defter farkı da yok)
    # bakım 13 — S197 = B (README Ü15): fişin tersi (15.01.2027) farkı YENİDEN açar (eski: fark3 {} ve ikinci KURAL_FARKI_YOK)
    "fark1": {}, "fark2": {}, "fark3": {"500": 70000, "602.90": -70000}, "fark4": {},
    "redler": ["KURAL_FARKI_YOK"],
    # 2026: 120|C2 70000, 500 0, 602.90 −70000; 2027'de (ters kayıttan önce) hareket yok: 602.90 borç / alacak 0 (devir −70000: kapanış yapılmamış dosyada mizan
    # bakiyesi birikimli — mizan "devir" sütunu), 671 0
    "mz26/satirlar/120|C2/bakiye": 70000, "mz26/satirlar/500/bakiye": 0, "mz26/satirlar/602.90/bakiye": -70000, "mz26/satirlar/671/bakiye": 0,
    "mz27/satirlar/602.90/borc": 0, "mz27/satirlar/602.90/alacak": 0, "mz27/satirlar/602.90/devir": -70000, "mz27/satirlar/671/bakiye": 0,
    "mz27/satirlar/500/bakiye": 0,
    # ters kayıt 15.01.2027: B 602.90 70000 / A 500 70000 (kendi gününde, defterde durur); 2026 değişmez. S197 = B: yeni fiş 01.01.2027 — fark (2026 yılı): 500 +70000,
    # 602.90 −70000 → önceki mali yılın sonuç farkı 671 (EK-1 M7): B 500 70000 / A 671 70000 → 2027'de 500 = 70000 − 70000 = 0 (eski −70000), 671 alacak 70000 (eski 0)
    "mz26b/satirlar/602.90/bakiye": -70000, "mz26b/satirlar/500/bakiye": 0,
    "mz27b/satirlar/602.90/borc": 70000, "mz27b/satirlar/602.90/alacak": 0, "mz27b/satirlar/602.90/bakiye": 0, "mz27b/satirlar/500/alacak": 70000,
    "mz27b/satirlar/500/borc": 70000, "mz27b/satirlar/500/bakiye": 0, "mz27b/satirlar/671/bakiye": -70000, "mz27b/satirlar/681/bakiye": 0,
}}, aciklama="S174 A: yazılmış Kural Farkı Düzeltme Fişi kendi yılında düzeltilmiş sayılır — kilit yıl sonunu aşınca yeni fiş yok; S197 = B (bakım 13): fişin sonraki "
             "yıldaki tersi farkı yeniden açar — yeni fiş ilk açık güne, önceki mali yılın farkı 671.")

# ------------------------------------------------------------------------------------------------ S112: S181 = B (faturaya bağlı evrak / tahsilatın 120'ye düşen kısmı — fazla dahil — şüpheli dışı borcu aşarsa red)
S("s112-s181-bagli-tahsilat-120-siniri", ["S181", "S168", "S155", "S14", "S25", "K3", "J-01", "T-13", "§3.11b/2", "Ş13", "Ş14"], [
    o("satis_faturasi", "2026-01-10", id="F1", cari="C1", M=100000, K=0),
    o("satis_faturasi", "2026-01-11", id="F3", cari="C3", M=100000, K=0),
    o("satis_faturasi", "2026-01-12", id="F4", cari="C3", M=50000, K=0),
    o("supheliye_al", "2026-02-01", id="SA1", cari="C1", tutar=100000),        # C1: 128 100000 (F1), 120 0
    o("satis_faturasi", "2026-02-10", id="F2", cari="C1", M=50000, K=0),       # kayıttan SONRA: şüpheli payı yok → 120 50000
    o("tahsilat", "2026-02-15", id="T1", cari="C1", yol="cek", evrak="CK1", tutar=90000, fatura="F2"),   # S181'in örneği: 90000 > 50000 → RED
    o("tahsilat", "2026-02-16", id="T2", cari="C1", yol="nakit", tutar=50000, fatura="F2"),   # eşit → KABUL (120 = 0)
    o("tahsilat", "2026-02-17", id="T3", cari="C1", yol="nakit", tutar=1, fatura="F2"),       # 1 > 0 (F2 kapandı; fazla 120'ye) → RED
    o("supheliye_al", "2026-02-01", id="SB", cari="C3", tutar=120000),         # M13: F3 100000 + F4'ün 20000'i şüpheli kuyruğuna; CH: F4 30000
    o("tahsilat", "2026-02-20", id="T4", cari="C3", yol="nakit", tutar=60000, fatura="F4"),   # pay 20000 (128); 120'ye 40000 > 30000 → RED (bakım 11: kabul, 120 −10000)
    o("tahsilat", "2026-02-21", id="T5", cari="C3", yol="nakit", tutar=50000, fatura="F4"),   # pay 20000 (128); 120'ye 30000 = 30000 → KABUL
    MZ("mz", "2026-01-01", "2026-02-28"),
    R("g3", "gecikmis", cari="C3", tarih="2026-03-01"),
], {"A": {
    "redler": ["SUPHELI_NORMAL_ASIM", "SUPHELI_NORMAL_ASIM", "SUPHELI_NORMAL_ASIM"],
    # C1: 128 100000; 120 = 50000 − 50000 (T2) = 0; çek alınmadı (T1 red) → 101.01 0
    "mz/satirlar/128|C1/bakiye": 100000, "mz/satirlar/120|C1/bakiye": 0, "mz/satirlar/101.01/bakiye": 0,
    # C3: 128 = 120000 − 20000 (T5 payı) = 100000; 120 = 150000 − 120000 − 30000 = 0
    "mz/satirlar/128|C3/bakiye": 100000, "mz/satirlar/120|C3/bakiye": 0,
    # Kasa: T2 50000 + T5 50000
    "mz/satirlar/100/bakiye": 100000, "mz/satirlar/600/bakiye": -300000,
    "g3/gecikmis": 0, "g3/supheli": 100000,
}}, aciklama="S181 B: faturaya bağlı evrak / tahsilatın 120'ye düşen kısmı (faturanın açığını aşan fazla dahil) carinin şüpheli dışı borcunu aşarsa red; "
             "eşitlik kabul; şüpheli payı (kâhinin kuyruğu, M13) 128'den.")

# ------------------------------------------------------------------------------------------------ S113: S87 = A (R8 Silinenler'den geri almada)
S("s113-s87-r8-geri-alma", ["S87", "R8", "M-01", "R-04", "G-7", "Y15", "Ş16"], [
    o("kasa_acilis", "2026-01-10", id="KA", tutar=10000),
    o("sil", kaynak="KA"),
    o("kasa_giris", "2026-01-05", id="KG1", tutar=2000),                       # açılış yok → hareket kabul (T11)
    o("geri_yukle", kaynak="KA"),                                              # açılış 10.01 > ilk Kasa hareketi 05.01 → RED (R8 geri almada da)
    MZ("mz0", "2026-01-01", "2026-01-31"),
    o("duzenle", kaynak="KG1", degisiklik={"tarih": "2026-01-10"}),            # hareket açılış gününe
    o("geri_yukle", kaynak="KA"),                                              # aynı gün → KABUL
    MZ("mz1", "2026-01-01", "2026-01-31"),
    R("mu", "mutabakat_uyarilari", tarih="2026-01-31"),
], {"A": {
    "redler": ["KASA_ACILIS_SONRA"],
    # mz0: Kasa 2000 (KG1), 649.90 −2000, 519 0 (açılış silinmiş kaldı)
    "mz0/satirlar/100/bakiye": 2000, "mz0/satirlar/649.90/bakiye": -2000, "mz0/satirlar/519/bakiye": 0,
    # mz1: Kasa 10000 + 2000; 519 −10000
    "mz1/satirlar/100/bakiye": 12000, "mz1/satirlar/519/bakiye": -10000, "mz1/satirlar/649.90/bakiye": -2000,
    "mu": [],
}}, aciklama="S87 A: Silinenler'den geri alınan Kasa açılışı ilk Kasa hareketinden sonraya düşüyorsa red (R8); aynı gün kabul.")

# ================================================================================================ kâhin bakımı 13 (README Ü1–Ü21)
# Elle değerler model DEĞİŞTİRİLMEDEN ÖNCE yazıldı (hesaplar yorum satırlarında).

# ------------------------------------------------------------------------------------------------ S114: A2 — kural geçiş günü (KG-3, KG-8, F-08) + B-6 mahsup kolu
S("s114-a2-kural-gecis-gunu", ["KG-3", "KG-8", "F-07", "F-08", "T-14", "V-01", "R-03", "KG-15", "Ç3", "M8", "Ü4", "Ü5", "Ü6"], [
    # güncellemeden ÖNCE (2.4.9 programı): üç kural eski yönde (satıştan iade B 391, alıştan iade A 191, kayıt tahsilatı 602.90)
    o("satis_faturasi", "2026-03-01", id="F1", cari="C1", M=100000, K=20000),
    o("alis_faturasi", "2026-03-05", id="A1", cari="T1", fatura_turu="gider", M=50000, K=10000),
    o("satis_iade_faturasi", "2026-03-10", id="I1", cari="C1", M=10000, K=2000, asil_fatura="F1"),
    o("alis_iade_faturasi", "2026-03-12", id="R1", cari="T1", fatura_turu="gider", M=5000, K=1000, asil_fatura="A1"),
    o("kayit_tahsilati", "2026-04-01", id="KT1", tutar=30000),
    o("kdv_mahsup", ay="2026-03"),                       # güncellemeden önce (eski yönle): H 18000, İ 9000 → 360 9000
    o("satis_faturasi", "2026-07-05", id="F2", cari="C1", M=50000, K=10000),
    o("satis_iade_faturasi", "2026-07-08", id="I2", cari="C1", M=5000, K=1000, asil_fatura="F2"),
    o("kdv_mahsup", ay="2026-07"),                       # güncellemeden önce: H 9000, İ 0 → 360 9000
    o("satis_faturasi", "2026-08-05", id="F3", cari="C1", M=40000, K=8000),
    o("satis_iade_faturasi", "2026-08-10", id="I3", cari="C1", M=4000, K=800, asil_fatura="F3"),
    o("kayit_tahsilati", "2026-08-12", id="KT2", tutar=20000),
    # GÜNCELLEME: göçteki kilit 30.06.2026 (2.4.9 kuralıyla donar) = KURAL GEÇİŞ GÜNÜ
    o("donem_kilitle", tarih="2026-06-30", kural="2.4.9"),
    R("kf", "kural_farki"),
    R("yev0310", "yevmiye", bas="2026-03-10", son="2026-03-10"), R("yev0312", "yevmiye", bas="2026-03-12", son="2026-03-12"),
    R("yev0331", "yevmiye", bas="2026-03-31", son="2026-03-31"), R("yev0401", "yevmiye", bas="2026-04-01", son="2026-04-01"),
    R("yev0708", "yevmiye", bas="2026-07-08", son="2026-07-08"), R("yev0810", "yevmiye", bas="2026-08-10", son="2026-08-10"),
    R("yev0812", "yevmiye", bas="2026-08-12", son="2026-08-12"),
    MZ("mzA", "2026-01-01", "2026-08-31"),
    o("kdv_mahsup_geri_al", ay="2026-07"),               # güncellemeden önceki Temmuz mahsubu ters → Temmuz yeni yöne
    R("yevG0708", "yevmiye", bas="2026-07-08", son="2026-07-08"),
    MZ("mzG", "2026-01-01", "2026-08-31"),
    o("kdv_mahsup", ay="2026-07"),                       # yeniden: yeni yönle H 10000, İ 1000 → 360 9000
    R("yev0731", "yevmiye", bas="2026-07-31", son="2026-07-31"),
    MZ("mzB", "2026-01-01", "2026-08-31"),
    o("donem_kilitle", tarih="2026-09-30"),              # sonraki 2.5.0 kilidi geçiş gününü değiştirmez
    MZ("mzC", "2026-01-01", "2026-09-30"), R("kf2", "kural_farki"),
], {"A": {
    "redler": [],
    # geçiş günü (30.06) ve öncesi: donmuş 2.4.9 türetmesi ve güncel türetme AYNI (eski yön) → kural farkı yok
    "kf": {}, "kf2": {},
    # I1 (10.03 ≤ geçiş): B 610 10000 / B 391 2000 / A 120|C1 12000
    "yev0310/0/kaynak": "I1", "yev0310/0/satirlar/0/h": "610", "yev0310/0/satirlar/0/b": 10000, "yev0310/0/satirlar/1/h": "391", "yev0310/0/satirlar/1/b": 2000,
    "yev0310/0/satirlar/2/h": "120", "yev0310/0/satirlar/2/c": "C1", "yev0310/0/satirlar/2/a": 12000,
    # R1 (12.03 ≤ geçiş): B 320|T1 6000 / A 770 5000 / A 191 1000
    "yev0312/0/kaynak": "R1", "yev0312/0/satirlar/0/h": "320", "yev0312/0/satirlar/0/b": 6000, "yev0312/0/satirlar/1/h": "770", "yev0312/0/satirlar/1/a": 5000,
    "yev0312/0/satirlar/2/h": "191", "yev0312/0/satirlar/2/a": 1000,
    # Mart mahsubu (güncellemeden önce, eski yönle): H = 20000 − 2000 = 18000; İ = 10000 − 1000 = 9000; 190 yok → B 391 18000 / A 191 9000 / A 360 9000
    "yev0331/0/tur": "kdv_mahsup", "yev0331/0/satirlar/0/h": "391", "yev0331/0/satirlar/0/b": 18000, "yev0331/0/satirlar/1/h": "191", "yev0331/0/satirlar/1/a": 9000,
    "yev0331/0/satirlar/2/h": "360", "yev0331/0/satirlar/2/a": 9000,
    # KT1 (01.04 ≤ geçiş): B 100 30000 / A 602.90 30000 (eski yön — BİLİNEN SINIR "602'de")
    "yev0401/0/kaynak": "KT1", "yev0401/0/satirlar/1/h": "602.90", "yev0401/0/satirlar/1/a": 30000,
    # I2 (08.07 > geçiş ama Temmuz'un mahsubu güncellemeden önce yazılmış, ters değil) → ESKİ yön B 391 1000
    "yev0708/0/kaynak": "I2", "yev0708/0/satirlar/1/h": "391", "yev0708/0/satirlar/1/b": 1000,
    # I3 (10.08 > geçiş, Ağustos'un güncelleme öncesi mahsubu yok) → YENİ yön B 191 800
    "yev0810/0/kaynak": "I3", "yev0810/0/satirlar/1/h": "191", "yev0810/0/satirlar/1/b": 800,
    # KT2 (12.08 > geçiş) → YENİ yön A 336.90 20000
    "yev0812/0/kaynak": "KT2", "yev0812/0/satirlar/1/h": "336.90", "yev0812/0/satirlar/1/a": 20000,
    # mzA: 391 = −20000 + 2000 + 18000 − 10000 + 1000 + 9000 − 8000 = −8000; 191 = 10000 − 1000 − 9000 + 800 = 800; 360 = −9000 − 9000 = −18000
    # 602.90 −30000; 336.90 −20000; 100 50000; 120|C1 = 120000 − 12000 + 60000 − 6000 + 48000 − 4800 = 205200; 600 −190000; 610 19000; 770 45000; 320|T1 −54000
    "mzA/satirlar/391/bakiye": -8000, "mzA/satirlar/191/bakiye": 800, "mzA/satirlar/360/bakiye": -18000, "mzA/satirlar/602.90/bakiye": -30000,
    "mzA/satirlar/336.90/bakiye": -20000, "mzA/satirlar/100/bakiye": 50000, "mzA/satirlar/120|C1/bakiye": 205200, "mzA/satirlar/600/bakiye": -190000,
    "mzA/satirlar/610/bakiye": 19000, "mzA/satirlar/770/bakiye": 45000, "mzA/satirlar/320|T1/bakiye": -54000,
    # Temmuz mahsubu ters (A 391 9000 / B 360 9000): Temmuz yeni yöne → I2 B 191 1000
    "yevG0708/0/kaynak": "I2", "yevG0708/0/satirlar/1/h": "191", "yevG0708/0/satirlar/1/b": 1000,
    # mzG: 391 = −20000 + 2000 + 18000 − 10000 + 9000 − 9000 − 8000 = −18000; 191 = 10000 − 1000 − 9000 + 1000 + 800 = 1800; 360 = −9000 − 9000 + 9000 = −9000
    "mzG/satirlar/391/bakiye": -18000, "mzG/satirlar/191/bakiye": 1800, "mzG/satirlar/360/bakiye": -9000,
    # yeniden Temmuz mahsubu (31.07'nin üçüncü maddesi: eski mahsup, ters, yeni): H = 10000, İ = 1000, 190 0 → B 391 10000 / A 191 1000 / A 360 9000
    "yev0731/2/tur": "kdv_mahsup", "yev0731/2/satirlar/0/h": "391", "yev0731/2/satirlar/0/b": 10000, "yev0731/2/satirlar/1/h": "191",
    "yev0731/2/satirlar/1/a": 1000, "yev0731/2/satirlar/2/h": "360", "yev0731/2/satirlar/2/a": 9000,
    # mzB: 391 −18000 + 10000 = −8000; 191 1800 − 1000 = 800; 360 −9000 − 9000 = −18000
    "mzB/satirlar/391/bakiye": -8000, "mzB/satirlar/191/bakiye": 800, "mzB/satirlar/360/bakiye": -18000,
    # 2.5.0 kilidi (30.09) geçişi değiştirmez: mzC = mzB (Eylül hareketi yok); KT2 336.90 kalır
    "mzC/satirlar/391/bakiye": -8000, "mzC/satirlar/191/bakiye": 800, "mzC/satirlar/336.90/bakiye": -20000, "mzC/satirlar/602.90/bakiye": -30000,
}}, aciklama="A2 (B-8 + B-6): kural geçiş günü (göçteki 2.4.9 kilidi) ve öncesindeki kayıtlarda KG-3 / KG-8 / F-08 eski yön (kural farkı yok); güncellemeden önce "
             "mahsubu yazılmış ayın iadesi eski yön, mahsup ters kaydedilince yeni yön; geçişten sonraki ve mahsupsuz ayın kayıtları yeni yön.")

# ------------------------------------------------------------------------------------------------ S115: A3 — KG-7 KDV İndirim Dönemi (dönem ↔ mahsup, sınırlar)
S("s115-a3-kg7-kdv-indirim-donemi", ["KG-7", "F-05", "F-06", "V-01", "M8", "Ç3", "Ü8"], [
    o("satis_faturasi", "2026-12-05", id="F1", cari="C1", M=100000, K=20000),
    o("alis_faturasi", "2026-12-10", id="A1", cari="T1", fatura_turu="gider", M=50000, K=10000),                        # dönem boş → belge ayı
    o("alis_faturasi", "2026-12-20", id="A2", cari="T1", fatura_turu="gider", M=30000, K=6000, indirim_ayi="2027-01"),  # Ocak'a alındı
    o("alis_faturasi", "2026-12-22", id="A3", cari="T1", fatura_turu="gider", M=10000, K=2000, indirim_ayi="2026-12"),  # dönem = belge ayı
    o("alis_faturasi", "2026-12-23", id="AX", cari="T1", fatura_turu="gider", M=1000, K=200, indirim_ayi="2026-11"),    # belge ayından ÖNCE → RED
    o("alis_faturasi", "2026-12-24", id="AY", cari="T1", fatura_turu="gider", M=1000, K=200, indirim_ayi="2028-01"),    # izleyen yılın Aralık'ından SONRA → RED
    o("alis_faturasi", "2026-12-26", id="A4", cari="T1", fatura_turu="gider", M=5000, K=1000, indirim_ayi="2027-12"),   # sınır (izleyen yılın Aralık'ı) → kabul
    o("kdv_mahsup", ay="2026-12"),
    R("yev1220", "yevmiye", bas="2026-12-20", son="2026-12-20"), R("yev1231", "yevmiye", bas="2026-12-31", son="2026-12-31"),
    MZ("mz12", "2026-12-01", "2026-12-31"),
    o("donem_kilitle", tarih="2026-12-31"),              # Aralık kilitli, Ocak açık
    o("satis_faturasi", "2027-01-10", id="F2", cari="C1", M=50000, K=10000),
    o("kdv_mahsup", ay="2027-01"),
    R("yev0131", "yevmiye", bas="2027-01-31", son="2027-01-31"),
    MZ("mz01", "2027-01-01", "2027-01-31"),
], {"A": {
    "redler": ["KDV_INDIRIM_DONEMI", "KDV_INDIRIM_DONEMI"],
    # A2'nin maddesi BELGE tarihinde (20.12): B 770 30000 / B 191 6000 (dönem 2027-01) / A 320|T1 36000
    "yev1220/0/kaynak": "A2", "yev1220/0/tarih": "2026-12-20", "yev1220/0/satirlar/1/h": "191", "yev1220/0/satirlar/1/b": 6000,
    "yev1220/0/satirlar/1/e/donem": "2027-01",
    # Aralık mahsubu: H = 20000; İ = A1 10000 + A3 2000 = 12000 (A2 Ocak'ta, A4 Aralık 2027'de); 190 yok → B 391 20000 / A 191 12000 / A 360 8000
    "yev1231/0/tur": "kdv_mahsup", "yev1231/0/satirlar/0/b": 20000, "yev1231/0/satirlar/1/h": "191", "yev1231/0/satirlar/1/a": 12000,
    "yev1231/0/satirlar/2/h": "360", "yev1231/0/satirlar/2/a": 8000,
    # 31.12'de 191 = 10000 + 6000 + 2000 + 1000 − 12000 = 7000 (eksi YOK: Ocak'a ve Aralık 2027'ye ertelenenler); 391 0; 360 −8000; 320|T1 −(60000 + 36000 + 12000 + 6000) = −114000
    "mz12/satirlar/191/bakiye": 7000, "mz12/satirlar/391/bakiye": 0, "mz12/satirlar/360/bakiye": -8000, "mz12/satirlar/320|T1/bakiye": -114000,
    "mz12/satirlar/770/bakiye": 95000,
    # Ocak mahsubu (Aralık kilitli): H = 10000; İ = A2 6000; 190 0 → B 391 10000 / A 191 6000 / A 360 4000
    "yev0131/0/tur": "kdv_mahsup", "yev0131/0/satirlar/0/b": 10000, "yev0131/0/satirlar/1/h": "191", "yev0131/0/satirlar/1/a": 6000,
    "yev0131/0/satirlar/2/h": "360", "yev0131/0/satirlar/2/a": 4000,
    # 31.01.2027: 191 = 7000 − 6000 = 1000 (A4, dönemi 2027-12); 360 −12000; 391 0
    "mz01/satirlar/191/bakiye": 1000, "mz01/satirlar/360/bakiye": -12000, "mz01/satirlar/391/bakiye": 0,
}}, aciklama="A3 (KG-7 A): alış faturasının KDV'si KDV İndirim Dönemi'nin mahsubunda (madde belge tarihinde); dönem belge ayından önce ya da izleyen yılın Aralık'ından "
             "sonra RED; kilitli Aralık, açık Ocak.")

# ------------------------------------------------------------------------------------------------ S116: A4 — S189 (aynı gün) + S190 (silinen hesabın açılışı)
S("s116-a4-s189-s190-sinir", ["K-14", "K-15", "S179", "S189", "S190", "M-04", "M-05", "Ü10", "Ü11"], [
    o("banka_acilis", "2026-04-01", banka="B1", tutar=100000),
    o("banka_acilis", "2026-05-01", id="BA2", banka="B2", tutar=50000),
    o("sil", kaynak="BA2"),                              # silinen hesabın açılışı en geç açılışa SAYILMAZ (S190) → sınır 01.04
    o("hesapsiz_hareket", "2026-03-15", cari="C1", yon="tahsilat", tutar=7000),   # 15.03 < 01.04 → 519
    o("kart_acilis", "2026-02-01", kart="KK1", tutar=1000),
    o("kart_borcuna_aktar", "2026-02-01", cari="T1", kart="KK1", tutar=20),        # açılışla AYNI gün → sınırın içi (S189) → 309.KK1
    o("kart_borcuna_aktar", "2026-01-20", cari="T1", kart="KK1", tutar=30),        # açılıştan önce → 519
    MZ("mz", "2026-01-01", "2026-12-31"),
], {"A": {
    "redler": [],
    # 519 = −100000 (B1) + 7000 (hesapsız tahsilat B 519) + 1000 (kart açılışı B 519) − 30 (eski kart hareketi A 519) = −92030
    "mz/satirlar/519/bakiye": -92030, "mz/satirlar/102.B1/bakiye": 100000, "mz/satirlar/120|C1/bakiye": -7000,
    # 309.KK1 = −1000 (açılış) − 20 (aynı gün aktarım) = −1020; 320|T1 = 20 + 30 = 50
    "mz/satirlar/309.KK1/bakiye": -1020, "mz/satirlar/320|T1/bakiye": 50,
}}, aciklama="S189 A: açılışla aynı günkü eski kart hareketi sınırın içinde (309); S190 A: silinen hesabın açılışı en geç açılışa sayılmaz (hesapsız havale 519).")

# ------------------------------------------------------------------------------------------------ S117: A5 — S192 = A (S168 = B'nin örneği; tek kuyruk payı)
S("s117-a5-s192-tek-kuyruk-payi", ["S192", "S168", "S181", "S14", "K3", "J-01", "M13", "Ü12"], [
    o("satis_faturasi", "2026-01-10", id="F1", cari="C1", M=1000, K=0),
    o("satis_faturasi", "2026-01-11", id="F3", cari="C3", M=1000, K=0),
    o("supheliye_al", "2026-02-01", id="S1", cari="C1", tutar=1000),
    o("supheliye_al", "2026-02-01", id="S3", cari="C3", tutar=1000),
    o("satis_faturasi", "2026-02-10", id="F2", cari="C1", M=500, K=0),
    o("satis_faturasi", "2026-02-11", id="F4", cari="C3", M=500, K=0),
    o("tahsilat", "2026-02-12", id="P1", cari="C1", yol="nakit", tutar=400, normal_cari=True),
    o("tahsilat", "2026-02-12", id="P3", cari="C3", yol="nakit", tutar=400, normal_cari=True),
    o("tahsilat", "2026-02-15", id="P2", cari="C1", yol="cek", evrak="CK1", tutar=300, fatura="F2"),   # kararın örneği (çek)
    o("tahsilat", "2026-02-15", id="P4", cari="C3", yol="nakit", tutar=300, fatura="F4"),              # aynı örnek (nakit)
    R("yev", "yevmiye", bas="2026-02-15", son="2026-02-15"),
    R("sk1", "supheli_kayitlari", cari="C1"), R("sk3", "supheli_kayitlari", cari="C3"),
    MZ("mz", "2026-01-01", "2026-02-28"),
], {"A": {
    # kararın örneği (S168 = B, S192 = A): tek kuyruk — 400 Normal Cari en eski faturaya (F1 → 600 açık); şüpheli 1000 açık kalemlere eskiden: F1 600 + F2 400 →
    # F2'ye bağlı 300'ün payı 300 (128'den); 120'ye düşen 0 ≤ 120 bakiyesi 100 → KABUL. 128 = 700, 120 = 100, bakiye 800 (her iki cari)
    "redler": [],
    "yev/0/kaynak": "P2", "yev/0/satirlar/0/h": "101.01", "yev/0/satirlar/0/b": 300, "yev/0/satirlar/1/h": "128", "yev/0/satirlar/1/c": "C1", "yev/0/satirlar/1/a": 300,
    "yev/1/kaynak": "P4", "yev/1/satirlar/0/h": "100", "yev/1/satirlar/0/b": 300, "yev/1/satirlar/1/h": "128", "yev/1/satirlar/1/c": "C3", "yev/1/satirlar/1/a": 300,
    "sk1/0/id": "S1", "sk1/0/kalan": 700, "sk3/0/id": "S3", "sk3/0/kalan": 700,
    "mz/satirlar/128|C1/bakiye": 700, "mz/satirlar/120|C1/bakiye": 100, "mz/satirlar/128|C3/bakiye": 700, "mz/satirlar/120|C3/bakiye": 100,
    "mz/satirlar/101.01/bakiye": 300, "mz/satirlar/100/bakiye": 1100, "mz/satirlar/600/bakiye": -3000,
}}, aciklama="S192 A: S168 = B'nin örneği — faturaya bağlı tahsilatın şüpheli payı tek kuyruk görünümünden; KABUL, 128 700, 120 100 (çek ve nakit).")

# ------------------------------------------------------------------------------------------------ S118: bakım 14 A1 — S200 = A (S120'nin ölçüsü)
S("s118-a1-s200-elle-once-sonra-fatura", ["S200", "S120", "S110", "M1e", "H-02", "C-01", "S2", "İ1"], [
    o("satis_faturasi", "2026-01-05", id="F2", cari="C3", M=40000, K=0, vade="2026-03-31"),
    o("satis_faturasi", "2026-01-10", id="F1", cari="C1", M=50000, K=0, vade="2026-02-10"),
    o("satis_faturasi", "2026-01-12", id="F3", cari="C3", M=20000, K=0, vade="2026-02-15"),
    o("borc_yaz", "2026-01-15", id="BY2", cari="C3", tutar=10000, aciklama="Fark"),
    o("borc_yaz", "2026-01-20", id="BY1", cari="C1", tutar=30000, aciklama="Fark", vade="2026-03-15"),
    o("taksit_karti", "2026-02-01", id="TK1", cari="C1", kaynak="mevcut_borc", toplam=60000,
      taksitler=[{"vade": "2026-03-01", "tutar": 30000}, {"vade": "2026-04-01", "tutar": 30000}]),
    o("taksit_karti", "2026-02-01", id="TK2", cari="C3", kaynak="mevcut_borc", toplam=40000, taksitler=[{"vade": "2026-03-10", "tutar": 40000}]),
    R("ak1", "acik_kalemler", cari="C1", tarih="2026-02-02"), R("kt1", "kartlar", cari="C1", tarih="2026-02-02"),
    R("g1", "gecikmis", cari="C1", tarih="2026-02-16"), R("af1", "acik_faturalar", cari="C1", tarih="2026-02-16"),
    R("g1b", "gecikmis", cari="C1", tarih="2026-03-02"),
    R("af3", "acik_faturalar", cari="C3", tarih="2026-02-20"), R("g3", "gecikmis", cari="C3", tarih="2026-02-20"),
    R("g3b", "gecikmis", cari="C3", tarih="2026-03-11"),
    MZ("mz", "2026-01-01", "2026-03-31"),
], {"A": {
    # C1 (kararın örneği): açık borç F1 50000 + BY1 30000 = 80000 > kart 60000; karta eşit tek elle borç yok; elle borçlar 30000 < 60000 → kart ÖNCE BY1 30000,
    # eksik 30000 F1'den; F1 açık 20000 (vade 10.02) → 16.02'de gecikmiş 20000 (kararın sayısı); 02.03'te F1 20000 + 01.03 taksiti 30000 = 50000.
    # Kart tutarı değişmez (60000 = 2 × 30000). Açık Faturalar: F1 20000 (kartın tükettiği kısım kapanmış — M1e)
    "ak1": [{"k": "fatura:F1", "tur": "fatura", "kalan": 20000, "vade": "2026-02-10", "tarih": "2026-01-10"},
            {"k": "kart:TK1", "tur": "taksit", "kalan": 30000, "vade": "2026-03-01", "tarih": "2026-02-01"},
            {"k": "kart:TK1", "tur": "taksit", "kalan": 30000, "vade": "2026-04-01", "tarih": "2026-02-01"}],
    "kt1": {"TK1": {"kapali": False, "taksitler": [{"vade": "2026-03-01", "tutar": 30000, "kalan": 30000},
                                                   {"vade": "2026-04-01", "tutar": 30000, "kalan": 30000}]}},
    "g1/gecikmis": 20000, "g1b/gecikmis": 50000,
    "af1": [{"fatura": "F1", "kalan": 20000, "vade": "2026-02-10", "tarih": "2026-01-10"}],
    # C3: açık F2 40000 (vade 31.03) + F3 20000 (vade 15.02) + BY2 10000 = 70000 > kart 40000; elle 10000 < 40000 → kart BY2 10000, eksik 30000 faturalardan
    # M1e'nin S2 sırasıyla (vadesi ilk gelen): F3 20000 (tamamı), F2 10000 → açık F2 30000 (vade 31.03). 20.02'de gecikmiş 0 (belge sırasıyla F2 önce alınsaydı F3 20000
    # açık kalır, gecikmiş 20000 olurdu — İ1 BAŞ MİMAR değerlendirir); 11.03'te 10.03 taksiti 40000
    "af3": [{"fatura": "F2", "kalan": 30000, "vade": "2026-03-31", "tarih": "2026-01-05"}],
    "g3/gecikmis": 0, "g3b/gecikmis": 40000,
    # bakiyeler kartla değişmez (Mevcut Borç kartı maddesiz): 120|C1 50000 + 30000; 120|C3 40000 + 20000 + 10000
    "mz/satirlar/120|C1/bakiye": 80000, "mz/satirlar/120|C3/bakiye": 70000,
}}, aciklama="S200 A: Mevcut Borç kartı önce elle borçları eskiden yeniye, eksik kısmı faturalardan (M1e S2 sırası) içine alır; kart tutarı değişmez; F1 açık 20000, 16.02'de gecikmiş 20000.")

# ------------------------------------------------------------------------------------------------ S119: bakım 14 A2 — S210 = A, S211 = A (kartın içine aldığı faturanın iptali)
_TK3x30 = [{"vade": "2026-05-01", "tutar": 30000}, {"vade": "2026-06-01", "tutar": 30000}, {"vade": "2026-07-01", "tutar": 30000}]
S("s119-a2-s210-s211-kart-kapanir", ["S210", "S211", "S206", "S15", "F-15", "H-02", "M1e", "İ2", "İ3"], [
    o("borc_yaz", "2026-03-01", id="BY1", cari="C1", tutar=40000, aciklama="Fark"),
    o("satis_faturasi", "2026-03-10", id="F1", cari="C1", M=50000, K=0),
    o("satis_faturasi", "2026-03-11", id="F3", cari="C3", M=60000, K=0),
    o("satis_faturasi", "2026-03-12", id="F2", cari="C2", M=90000, K=0),
    o("borc_yaz", "2026-03-13", id="BY3", cari="C3", tutar=20000, aciklama="Fark"),
    o("taksit_karti", "2026-03-15", id="TK1", cari="C1", kaynak="mevcut_borc", toplam=90000, taksitler=_TK3x30),
    o("taksit_karti", "2026-03-15", id="TK2", cari="C2", kaynak="mevcut_borc", toplam=90000, taksitler=_TK3x30),
    o("taksit_karti", "2026-03-15", id="TK3", cari="C3", kaynak="mevcut_borc", toplam=50000,
      taksitler=[{"vade": "2026-05-01", "tutar": 25000}, {"vade": "2026-06-01", "tutar": 25000}]),
    o("tahsilat", "2026-04-05", id="P1", cari="C1", yol="nakit", tutar=30000, taksit_karti="TK1"),
    o("satis_faturasi", "2026-04-10", id="F2b", cari="C2", M=20000, K=0),
    o("iptal", "2026-04-15", kaynak="F1"),
    o("iptal", "2026-04-15", kaynak="F2"),
    o("iptal", "2026-04-15", kaynak="F3"),
    R("g1", "gecikmis", cari="C1", tarih="2026-04-20"), R("ak1", "acik_kalemler", cari="C1", tarih="2026-04-20"),
    R("kt1", "kartlar", cari="C1", tarih="2026-04-20"),
    R("g2", "gecikmis", cari="C2", tarih="2026-04-20"), R("af2", "acik_faturalar", cari="C2", tarih="2026-04-20"),
    R("kt2", "kartlar", cari="C2", tarih="2026-04-20"),
    R("g3", "gecikmis", cari="C3", tarih="2026-04-20"), R("kt3", "kartlar", cari="C3", tarih="2026-04-20"),
    R("h", "hatirlatma", tarih="2026-04-20"),
    MZ("mz", "2026-01-01", "2026-04-30"),
], {"A": {
    # C1 (S210'un örneği): BY1 400 + F1 500 → kart 900 (açık borç = kart: M1e, ikisini de) → kart tahsilatı 300 → F1 iptal → kart KAPANIR; BY1 kendi vadesiyle
    # (belge günü 01.03) kuyrukta, kartın 300'ü bağsız alacak (05.04 — o gün açık BY1) → BY1 açık 100; bakiye 100, gecikmiş 100 (kararın sayıları)
    "g1/gecikmis": 10000,
    "ak1": [{"k": "borc:BY1", "tur": "borc_yaz", "kalan": 10000, "vade": "2026-03-01", "tarih": "2026-03-01"}],
    "kt1": {"TK1": {"kapali": True, "taksitler": []}},
    # C2 (S211'in örneği): F2 900 → kart 900 → F2 iptal (tahsilatsız) → kart KAPANIR (borçsuz açık kart kalmaz); sonra kesilen F2b 200 kendi başına açık (vade 10.04)
    "g2/gecikmis": 20000, "af2": [{"fatura": "F2b", "kalan": 20000, "vade": "2026-04-10", "tarih": "2026-04-10"}],
    "kt2": {"TK2": {"kapali": True, "taksitler": []}},
    # C3 (çok kalemli + tahsilatsız, kart faturanın YALNIZ bir kısmını almış): açık 80000 > kart 50000 → S200: BY3 20000 + F3'ün 30000'i; F3 iptal → kart KAPANIR,
    # BY3 kendi vadesiyle (13.03) → 20.04'te gecikmiş 20000
    "g3/gecikmis": 20000, "kt3": {"TK3": {"kapali": True, "taksitler": []}},
    "h/otomatik": {"C1": 10000, "C2": 20000, "C3": 20000},
    # defter değişmez (kart maddesiz, iptal edilen fatura ETKİSİZ): 120|C1 40000 − 30000; 120|C2 20000; 120|C3 20000; Kasa 30000
    "mz/satirlar/120|C1/bakiye": 10000, "mz/satirlar/120|C2/bakiye": 20000, "mz/satirlar/120|C3/bakiye": 20000, "mz/satirlar/100/bakiye": 30000,
}}, aciklama="S210 / S211 A: Mevcut Borç kartının içine aldığı fatura iptal edilince kart kapanır — elle borç kendi vadesiyle kuyruğa döner, kartın tahsilatı avans; tahsilatsız kart da kapanır.")

# ------------------------------------------------------------------------------------------------ S120: bakım 14 A3 — S213 = B (Açık Faturalar şüpheliye alınmış faturayı kalanıyla gösterir)
S("s120-a3-s213-acik-faturalar-supheli", ["S213", "J-01", "K3", "T-13", "M13", "karar (5)", "İ4"], [
    o("satis_faturasi", "2026-02-01", id="F1", cari="C1", M=100000, K=0, vade="2026-03-01"),
    o("satis_faturasi", "2026-02-10", id="F2", cari="C1", M=50000, K=0, vade="2026-04-10"),
    o("satis_faturasi", "2026-02-15", id="F3", cari="C3", M=40000, K=0, vade="2026-03-15"),
    o("supheliye_al", "2026-05-01", id="SA1", cari="C1", tutar=120000),
    o("supheliye_al", "2026-05-01", id="SC3", cari="C3", tutar=40000),
    R("af1a", "acik_faturalar", cari="C1", tarih="2026-05-02"),
    o("karsilik_ayir", "2026-05-02", cari="C3", tutar=40000, kayit="SC3"),
    o("degersiz_yaz", "2026-05-03", cari="C3", kayit="SC3"),
    o("tahsilat", "2026-05-10", id="P1", cari="C1", yol="nakit", tutar=30000),
    R("af1b", "acik_faturalar", cari="C1", tarih="2026-05-11"), R("g1", "gecikmis", cari="C1", tarih="2026-05-11"),
    MZ("mz", "2026-01-01", "2026-05-31"),
], {"A": {
    # J-01 120000: açık borçlardan vade sırasıyla F1 100000 + F2 20000 şüpheliye; CH'de F2 30000. Açık Faturalar şüpheli kısmı da gösterir (S213 = B):
    # F1 0 + 100000, F2 30000 + 20000 (eski kâhin: yalnız F2 30000)
    "af1a": [{"fatura": "F1", "kalan": 100000, "vade": "2026-03-01", "tarih": "2026-02-01"},
             {"fatura": "F2", "kalan": 50000, "vade": "2026-04-10", "tarih": "2026-02-10"}],
    # serbest nakit 30000 (K3): önce şüpheliden (B 100 / A 128), en eski şüpheli kalem F1 → F1 şüpheli 70000
    "af1b": [{"fatura": "F1", "kalan": 70000, "vade": "2026-03-01", "tarih": "2026-02-01"},
             {"fatura": "F2", "kalan": 50000, "vade": "2026-04-10", "tarih": "2026-02-10"}],
    "g1/gecikmis": 30000, "g1/supheli": 90000,
    "mz/satirlar/120|C1/bakiye": 30000, "mz/satirlar/128|C1/bakiye": 90000, "mz/satirlar/100/bakiye": 30000,
    # C3: karşılık 40000 → Değersiz → 128 = 129 = 0 (Açık Faturalar'ı İ4 SUS — birim testte `susmalar`)
    "mz/satirlar/128|C3/bakiye": 0, "mz/satirlar/120|C3/bakiye": 0,
}}, aciklama="S213 B: Açık Faturalar şüpheliye alınmış faturayı kalanıyla (CH + şüpheli kuyruğu) gösterir; şüpheliden düşen tahsilat kalanı azaltır.")

# ------------------------------------------------------------------------------------------------ S121: bakım 14 A5 — S205 = A + S220 = A (Kartı Kapat: önceden gecikmiş kalem kendi vadesinde)
_TK3x30b = [{"vade": "2026-03-01", "tutar": 30000}, {"vade": "2026-04-01", "tutar": 30000}, {"vade": "2026-05-01", "tutar": 30000}]
S("s121-a5-s220-kart-kapat-onceden-gecikmis", ["S220", "S205", "KG-23", "H-07", "M1d", "karar (6)", "İ8"], [
    o("taksit_karti", "2026-01-15", id="TK1", cari="C1", kaynak="yeni_borc", toplam=90000, taksitler=_TK3x30b),
    o("taksit_karti", "2026-01-15", id="TK2", cari="C2", kaynak="yeni_borc", toplam=90000, taksitler=_TK3x30b),
    o("tahsilat", "2026-03-01", id="P1", cari="C1", yol="nakit", tutar=30000, taksit_karti="TK1"),
    o("tahsilat", "2026-03-01", id="P2", cari="C2", yol="nakit", tutar=30000, taksit_karti="TK2"),
    o("taksit_kapat", "2026-03-15", kart="TK2"),
    R("g2", "gecikmis", cari="C2", tarih="2026-03-16"),
    R("g1z", "gecikmis", cari="C1", tarih="2026-04-09"),
    o("taksit_kapat", "2026-04-10", kart="TK1"),
    R("g1a", "gecikmis", cari="C1", tarih="2026-04-10"), R("h", "hatirlatma", tarih="2026-04-10"),
    R("g1b", "gecikmis", cari="C1", tarih="2026-04-11"), R("ak1b", "acik_kalemler", cari="C1", tarih="2026-04-11"),
    o("tahsilat", "2026-04-20", id="P3", cari="C1", yol="nakit", tutar=20000, taksit_karti="TK1"),
    R("g1c", "gecikmis", cari="C1", tarih="2026-04-21"), R("ak1c", "acik_kalemler", cari="C1", tarih="2026-04-21"),
    MZ("mz", "2026-01-01", "2026-04-30"),
], {"A": {
    # C2 (S205; önceden gecikmiş kalem yok): 15.03'te kapanış, kalan 01.04 + 01.05 = 60000 kapanış tarihli tek kalem → 16.03'te gecikmiş 60000
    "g2/gecikmis": 60000, "g2/detay": [{"kalem": "kart_kalani:TK2", "vade": "2026-03-15", "kalan": 60000}],
    # C1: 1. taksit ödendi; 09.04'te 01.04 taksiti gecikmiş 30000
    "g1z/gecikmis": 30000, "g1z/detay": [{"kalem": "kart:TK1", "vade": "2026-04-01", "kalan": 30000}],
    # 10.04 Kartı Kapat (S220 = A): 01.04 taksiti kapanıştan ÖNCE gecikmiş → kendi vadesinde (kapanış günü gecikmiş 0'a inmez); 01.05 taksiti kapanış gününe (10.04)
    "g1a/gecikmis": 30000, "g1a/detay": [{"kalem": "kart_kalani:TK1", "vade": "2026-04-01", "kalan": 30000}],
    "h/otomatik": {"C1": 30000, "C2": 60000},
    # ertesi gün kalanın tamamı (S205 — iki okumada aynı tutar; gecikme yaşı 01.04 kalemi için küçülmez)
    "g1b/gecikmis": 60000, "g1b/detay": [{"kalem": "kart_kalani:TK1", "vade": "2026-04-01", "kalan": 30000},
                                          {"kalem": "kart_kalani:TK1", "vade": "2026-04-10", "kalan": 30000}],
    # K-D 3 — S-SUR-2 = A (KULLANICI KARARI 27.11 16:16; README KD3-2): vadesi gelmemiş kalanın BELGE tarihi kartın kendi günü (15.01) — önceki beklenti 2026-04-10 (kapanış günü)
    "ak1b": [{"k": "kart_kalani:TK1", "tur": "kart_kalani", "kalan": 30000, "vade": "2026-04-01", "tarih": "2026-01-15"},
             {"k": "kart_kalani:TK1", "tur": "kart_kalani", "kalan": 30000, "vade": "2026-04-10", "tarih": "2026-01-15"}],
    # bakım 23 — KS41-5 = A (README İ23-16): Kartı Kapat görmüş karta tahsilat REDDEDİLİR, hiçbir şey değişmez (eski: 200 kabul, 01.04 kalemi 100'e iner, g1c 400).
    # Bağsız tahsilatlı eş: s231
    "redler": ["KART_KAPALI"], "g1c/gecikmis": 60000,
    "ak1c": [{"k": "kart_kalani:TK1", "tur": "kart_kalani", "kalan": 30000, "vade": "2026-04-01", "tarih": "2026-01-15"},
             {"k": "kart_kalani:TK1", "tur": "kart_kalani", "kalan": 30000, "vade": "2026-04-10", "tarih": "2026-01-15"}],
    # defter: madde yok (Kartı Kapat); 120|C1 90000 − 30000; 120|C2 90000 − 30000; Kasa 60000
    "mz/satirlar/120|C1/bakiye": 60000, "mz/satirlar/120|C2/bakiye": 60000, "mz/satirlar/100/bakiye": 60000,
}}, aciklama="S220 A: Kartı Kapat'ta önceden gecikmiş taksit kendi vadesinde kalır (kapanış günü gecikmiş 0'a inmez); vadesi gelmemişler kapanış gününe (S205: ertesi günden gecikmiş).")



# ================================================================================================ kâhin bakımı K-D (2.5.1; README "Kâhin bakımı K-D")
# Beklenenler ELLE (model koşulmadan) yazıldı; model değişmeden ÖNCE kaydedildi; hesap yorumda. Karar etiketleri: S-1 / S-2 / S-3 (kullanıcı 27.11, A),
# BM§2 (n) (baş mimar 27.11), sınıf §3 (n) (girdinin eksik sınıf listesi).
_ONCEKI = "Önceki Yıl Kârı — Dağıtılmamış ({})"
_ONCEKI_Z = "Önceki Yıl Zararı ({})"

# ------------------------------------------------------------------------------------------------ S122 — §3 (1) kredi devri
S("s122-kd-kredi-devri", ["§3 (1)", "M-06", "D-08", "D-09", "D-10", "N-09", "§6.4", "S-1"], [
    o("banka_acilis", "2026-01-01", banka="B1", tutar=500000),
    o("kredi_acilis", "2026-01-01", kredi="KR1", tutar=300000),
    o("kredi_kullan", "2026-03-01", kredi="KR1", banka="B1", tutar=200000),
    o("kredi_odeme", "2026-06-30", kredi="KR1", banka="B1", anapara=100000, faiz=15000),
    o("devir", K="2026-12-31", ad="devir"),
    GT("gt_arsiv", "2026-01-01", "2026-12-31", dosya="arsiv"),
    o("kredi_odeme", "2027-03-31", kredi="KR1", banka="B1", anapara=50000, faiz=7000),
    BIL("bil", "2027-03-31"), GT("gt", "2027-01-01", "2027-03-31"), R("mod", "moduller", tarih="2027-03-31"),
], {"A": {
    # 300.KR1: 300000 (M-06 açılış, karşısı 519) + 200000 (D-08) − 100000 (D-09) = 400000 alacak; 102.B1: 500000 + 200000 − 115000 = 585000
    # 519: −500000 (banka) + 300000 (kredi) = −200000; 2026 sonucu: faiz 15000 (780 → 660, GT H) → zarar 15000 → 591
    "devir/arsiv_kapanis/300.KR1": -400000, "devir/yeni_acilis/300.KR1": -400000, "devir/yeni_acilis/102.B1": 585000,
    "devir/yeni_acilis/519": -200000, "devir/yeni_acilis/591": 15000, "devir/kapanis/sonuc": -15000, "gt_arsiv/kalemler/H": 15000,
    # 2027: 300.KR1 400000 − 50000 = 350000; 102.B1 585000 − 57000 = 528000; GT H 7000
    "mod/kredi|KR1": 350000, "mod/banka|B1": 528000, "gt/kalemler/H": 7000, "gt/kalemler/DNK": -7000,
    # S-1: önceki yıl zararı Geçmiş Yıllar Zararları kaleminde ayrı satır; Dönem Net Kârı yalnız 2027 (−7000)
    # pasif: 350000 + V.G 200000 − 15000 − 7000 = 528000 = aktif
    "bil/aktif/I.A": 528000, "bil/detay/III.A/300.KR1": 350000, "bil/pasif/V.G": 200000, "bil/pasif/V.E": -15000,
    "bil/detay/V.E/" + _ONCEKI_Z.format(2026): -15000, "bil/pasif/V.F": -7000, "bil/donem_net_kari": -7000,
    "bil/onceki_yil_dagitilmamis/2026": -15000, "bil/pasif_toplam": 528000, "redler": [],
}}, aciklama="K-D §3 (1): kredi hesabı (300.NN) açılışı, kullanımı, anapara / faiz ödemesi; devirde 300.NN K bakiyesiyle açılır; S-1 zarar gösterimi.")

# ------------------------------------------------------------------------------------------------ S123 — §3 (2) hesapsız (açılıştan önce) hareket × devir
S("s123-kd-hesapsiz-acilis-oncesi-devir", ["§3 (2)", "K-14", "S179", "S189", "§6.2", "§6.3", "N-13"], [
    o("satis_faturasi", "2026-01-10", id="F1", cari="C1", M=50000, K=0),
    o("hesapsiz_hareket", "2026-02-10", cari="C1", yon="tahsilat", tutar=30000),
    o("banka_acilis", "2026-03-01", banka="B1", tutar=100000),
    o("devir", K="2026-12-31", ad="devir"),
    BIL("bil", "2027-01-01"), R("gec", "gecikmis", cari="C1", tarih="2027-01-02"),
], {"A": {
    # S179 = A: 10.02 < en geç banka açılışı 01.03 → banka tarafı yerine 519 (K-14): B 519 30000 / A 120|C1 30000
    # 519: −100000 (banka açılışı) + 30000 = −70000 — yeni yıl G = arşiv G (§6.3)
    "devir/arsiv_kapanis/519": -70000, "devir/yeni_acilis/519": -70000, "devir/yeni_acilis/102.B1": 100000,
    "devir/yeni_acilis/120|C1": 20000, "devir/yeni_acilis/590": -50000,
    # F1 vadesiz → vade = belge günü (BM§2 (2)); 30000 F1'i kapattı, 20000 açık kalem
    "devir/acilis/acik_kalemler/0/k": "fatura:F1", "devir/acilis/acik_kalemler/0/kalan": 20000,
    "devir/acilis/acik_kalemler/0/vade": "2026-01-10", "gec/gecikmis": 20000,
    "bil/aktif/I.A": 100000, "bil/aktif/I.C": 20000, "bil/pasif/V.G": 70000, "bil/pasif/V.D": 50000, "bil/pasif/V.F": 0,
    "bil/kesin_degil": ["TAMAMLANMAMIS_ACILIS"],
}}, aciklama="K-D §3 (2): banka açılışından önceki hesapsız tahsilat 519'la; devirde 519 (G) yeni yıla aynen.")

# ------------------------------------------------------------------------------------------------ S124 — S-2 / §3 (3) "Açılış Olabilir" × devir (iki karar)
for _karar, _ad in (("onay", "s124a-kd-acilis-olabilir-onay-devir"), ("red", "s124b-kd-acilis-olabilir-ret-devir")):
    # kararın örneği: "Açılış bakiyesi" açıklamalı 5.000 TL'lik eski Borç Yaz onay bekliyor → devir reddi; onay → 519'da açılış; ret → 2026 geliri 5.000 artar
    _ek = ({"devir/yeni_acilis/519": -500000, "devir/yeni_acilis/590": -100000, "gt_arsiv/kalemler/A": 100000, "gt_arsiv/kalemler/DNK": 100000,
            "bil/pasif/V.G": 500000, "bil/pasif/V.D": 100000, "bil/kesin_degil": ["TAMAMLANMAMIS_ACILIS"]}
           if _karar == "onay" else
           # ret: C-01 → 602.90 (A Brüt Satışlar): 2026 sonucu 100000 + 500000
           {"devir/yeni_acilis/519": 0, "devir/yeni_acilis/590": -600000, "gt_arsiv/kalemler/A": 600000, "gt_arsiv/kalemler/DNK": 600000,
            "bil/pasif/V.G": 0, "bil/pasif/V.D": 600000, "bil/kesin_degil": []})
    S(_ad, ["S-2", "§3 (3)", "KG-16", "S47", "W1", "W2", "N-13"], [
        o("borc_yaz", "2026-01-02", id="BY1", cari="C1", tutar=500000, aciklama="Açılış bakiyesi", yedekten=True),
        o("satis_faturasi", "2026-05-01", id="F1", cari="C3", M=100000, K=0),
        o("devir", K="2026-12-31", ad="devir_red"),
        o("acilis_onayla", kaynak="BY1", karar=_karar),
        o("devir", K="2026-12-31", ad="devir"),
        GT("gt_arsiv", "2026-01-01", "2026-12-31", dosya="arsiv"), BIL("bil", "2027-01-01"),
    ], {"A": dict({
        # S-2 = A: bekleyen aday varken devir RED (hiçbir şey değişmez); karar sonrası devir geçer
        "redler": ["DEVIR_ACILIS_OLABILIR"], "acilis_olabilir": [],
        "devir/yeni_acilis/120|C1": 500000, "devir/yeni_acilis/120|C3": 100000, "bil/aktif/I.C": 600000, "bil/pasif/V.F": 0,
    }, **_ek)}, aciklama=f"K-D S-2: onay bekleyen 'Açılış Olabilir' adayı devri durdurur; {_karar} sonrası devir geçer.")

# ------------------------------------------------------------------------------------------------ S125 — S-3 / §3 (4) Kural Değişikliği Farkı × devir
S("s125-kd-kural-farki-devir", ["S-3", "§3 (4)", "KG-15", "M7", "N-16", "Ç3"], [
    o("evrak_acilis", "2026-01-01", evrak="CK1", evrak_turu="cek", yon="alinan", durum="portfoy", tutar=300000, cari="C1"),
    o("donem_kilitle", tarih="2026-03-31", kural="2.4.9"),
    o("satis_faturasi", "2026-04-10", id="F1", cari="C3", M=1000000, K=0),
    o("devir", K="2026-12-31", ad="devir_red"),
    o("kural_farki_duzelt"),
    o("devir", K="2026-12-31", ad="devir"),
    GT("gt_arsiv", "2026-01-01", "2026-12-31", dosya="arsiv"), BIL("bil", "2027-01-01"), R("kf", "kural_farki"),
], {"A": {
    # kararın örneği: eski (2.4.9) kural açılış çekini 602'ye gelir yazmış (donmuş), yeni kural 519 → fark düzeltilmeden devir RED
    "redler": ["DEVIR_KURAL_FARKI"],
    # fiş kilidin ertesi günü (01.04.2026, aynı mali yıl → eski hesabın tersi): B 602 300000 / A 519 300000 → 2026 kârı 1300000 → 1000000
    "gt_arsiv/kalemler/A": 1000000, "gt_arsiv/kalemler/DNK": 1000000, "devir/kapanis/sonuc": 1000000,
    "devir/yeni_acilis/101.01": 300000, "devir/yeni_acilis/120|C3": 1000000, "devir/yeni_acilis/519": -300000, "devir/yeni_acilis/590": -1000000,
    "bil/pasif/V.G": 300000, "bil/pasif/V.D": 1000000, "bil/kesin_degil": ["TAMAMLANMAMIS_ACILIS"], "kf": {},
}}, aciklama="K-D S-3: düzeltilmemiş Kural Değişikliği Farkı devri durdurur; Kural Farkı Düzeltme Fişi kapanan yılda yazılınca geçer.")

# ------------------------------------------------------------------------------------------------ S126 — §3 (5) Excel kartı açıkken devir
S("s126-kd-excel-karti-devir", ["§3 (5)", "KG-5", "H-06", "M-10", "G3", "BM§2 (5)"], [
    o("taksit_excel", "2026-06-01", id="EX1", cari="C1", toplam=120000, odenen=20000,
      taksitler=[{"vade": "2026-10-01", "tutar": 40000}, {"vade": "2027-01-15", "tutar": 40000}, {"vade": "2027-03-15", "tutar": 40000}]),
    o("tahsilat", "2026-10-05", cari="C1", yol="nakit", tutar=20000, taksit_karti="EX1"),
    o("devir", K="2026-12-31", ad="devir"),
    R("g1", "gecikmis", cari="C1", tarih="2027-01-16"),
    o("tahsilat", "2027-01-20", cari="C1", yol="nakit", tutar=40000, taksit_karti="EX1"),
    R("g2", "gecikmis", cari="C1", tarih="2027-02-01"), R("kt", "kartlar", cari="C1", tarih="2027-02-01"),
    R("mod", "moduller", tarih="2027-02-01"), R("yev", "yevmiye", bas="2026-01-01", son="2026-12-31"),
], {"A": {
    # KG-5 A: B 120|C1 (T − P) 100000 / A 519 (açılış); önceden ödenen 20000 ilk taksitten düşer (40000 → 20000); 05.10'da 20000 → 1. taksit kapandı
    # K'de açık taksitler 15.01 ve 15.03 (40000'er) kendi vadeleriyle kartla yeni yıla (G3 "kart kalır"); net satır 0
    "devir/yeni_acilis/120|C1": 80000, "devir/yeni_acilis/100": 20000, "devir/yeni_acilis/519": -100000, "devir/kapanis/sonuc": 0,
    "devir/acilis/kartlar/EX1/acik_taksitler/0/vade": "2027-01-15", "devir/acilis/kartlar/EX1/acik_taksitler/0/kalan": 40000,
    "devir/acilis/kartlar/EX1/acik_taksitler/1/vade": "2027-03-15", "devir/acilis/kartlar/EX1/acik_taksitler/1/kalan": 40000,
    "devir/acilis/cariler/C1/acilis": 0,
    "g1/gecikmis": 40000, "g2/gecikmis": 0,
    "kt/EX1/kapali": False, "kt/EX1/taksitler/0/vade": "2027-01-15", "kt/EX1/taksitler/0/kalan": 0,
    "kt/EX1/taksitler/1/vade": "2027-03-15", "kt/EX1/taksitler/1/kalan": 40000,
    # taksit_odenen: 20000 (Excel önceden) + 20000 (05.10) TEK devir açılışı + 40000 (20.01)
    "mod/taksit_odenen|EX1": 80000,
    # BM§2 (5): yeni yıl dosyasında K ve öncesi tarihli madde YOK (Excel kartının 2026 maddesi arşivde)
    "yev": [],
}}, aciklama="K-D §3 (5): açık Excel taksit kartı (KG-5 A) devirde açık taksitleriyle; yeni yılda K öncesi madde yok; taksit tahsilatı yeni yılda.")

# ------------------------------------------------------------------------------------------------ S127 — BM§2 (4) / §3 (6) kapalı / ödenmiş taksit kartı × devir
S("s127-kd-kapali-odenmis-kart-devir", ["§3 (6)", "BM§2 (4)", "M1d", "S220", "S15", "H-01", "H-04", "H-07", "G3", "M12"], [
    o("satis_faturasi", "2026-02-01", id="F1", cari="C1", M=60000, K=0),
    o("taksit_karti", "2026-02-01", id="TK1", cari="C1", kaynak="fatura", fatura="F1", toplam=60000,
      taksitler=[{"vade": "2026-03-01", "tutar": 30000}, {"vade": "2026-04-01", "tutar": 30000}]),
    o("tahsilat", "2026-03-01", cari="C1", yol="nakit", tutar=30000, taksit_karti="TK1"),
    o("tahsilat", "2026-04-01", cari="C1", yol="nakit", tutar=30000, taksit_karti="TK1"),
    o("satis_faturasi", "2026-05-01", id="F2", cari="C3", M=90000, K=0),
    o("taksit_karti", "2026-05-01", id="TK2", cari="C3", kaynak="fatura", fatura="F2", toplam=90000,
      taksitler=[{"vade": "2026-06-01", "tutar": 30000}, {"vade": "2026-07-01", "tutar": 30000}, {"vade": "2027-02-01", "tutar": 30000}]),
    o("tahsilat", "2026-06-01", cari="C3", yol="nakit", tutar=30000, taksit_karti="TK2"),
    o("taksit_kapat", "2026-11-01", kart="TK2"),
    o("satis_faturasi", "2026-08-01", id="F3", cari="C2", M=40000, K=0),
    o("taksit_karti", "2026-08-01", id="TK3", cari="C2", kaynak="fatura", fatura="F3", toplam=40000,
      taksitler=[{"vade": "2026-09-01", "tutar": 20000}, {"vade": "2026-10-01", "tutar": 20000}]),
    o("tahsilat", "2026-09-01", cari="C2", yol="nakit", tutar=20000, taksit_karti="TK3"),
    o("iptal", "2026-11-02", kaynak="F3"),
    o("devir", K="2026-12-31", ad="devir"),
    R("kt1", "kartlar", cari="C1", tarih="2027-01-02"), R("kt3", "kartlar", cari="C3", tarih="2027-01-02"),
    R("kt2", "kartlar", cari="C2", tarih="2027-01-02"), R("gec3", "gecikmis", cari="C3", tarih="2027-01-02"),
    R("mod", "moduller", tarih="2027-01-02"),
], {"A": {
    # TK1 tamamen ödendi, C1 bakiyesi 0 → C1'e devir satırı YOK (M12) ama kart yeni yılda KALIR: kapanmamış, açık taksitsiz; tahsilatsız açık kart değil
    "kt1/TK1/kapali": False, "kt1/TK1/taksitler": [], "devir/acilis/kartlar/TK1/acik_taksitler": [],
    # TK2 Kartı Kapat (01.11): 01.07 taksiti kapanıştan önce gecikmiş → kendi vadesinde (S220); 01.02.2027 taksiti kapanış tarihli tek kalem (M1d)
    # kalan 60000 carinin açık borcu (iki ayrı devir açık kalemi, M2); kart kapalı, taksitsiz
    # bakım 25 — S-KD3-3 = a (README İ25-5; ELLE): devirsiz dosyada kapalı kartın kalanı kartın altında iki satırdır (01.07 vadeli 30.000, kapanış günü 01.11 vadeli 30.000) →
    # devirli dosyada da. Eski satır: "kt3/TK2/taksitler": []. Ders 59: her kapalı karta kalan yazan kod TK3'te (iptal) 20.000 gösterir; kt2 [] ayırır
    "kt3/TK2/kapali": True, "kt3/TK2/taksitler": [{"vade": "2026-07-01", "tutar": 30000, "kalan": 30000}, {"vade": "2026-11-01", "tutar": 30000, "kalan": 30000}],
    "devir/acilis/kartlar/TK2/acik_taksitler": [],
    "devir/acilis/acik_kalemler/0/k": "kart_kalani:TK2", "devir/acilis/acik_kalemler/0/vade": "2026-07-01",
    "devir/acilis/acik_kalemler/0/kalan": 30000, "devir/acilis/acik_kalemler/1/k": "kart_kalani:TK2",
    "devir/acilis/acik_kalemler/1/vade": "2026-11-01", "devir/acilis/acik_kalemler/1/kalan": 30000, "gec3/gecikmis": 60000,
    # TK3: faturası iptal → kart kapalı, taksitsiz (S15); 20000 tahsilat avans (C2 −20000) → kart yeni yılda kapalı olarak kalır
    "kt2/TK3/kapali": True, "kt2/TK3/taksitler": [], "devir/acilis/cariler/C2/acilis": -20000,
    # K'ye kadar ödenenler TEK açılış (taksit_odenen)
    "mod/taksit_odenen|TK1": 60000, "mod/taksit_odenen|TK2": 30000, "mod/taksit_odenen|TK3": 20000,
    "devir/yeni_acilis/120|C3": 60000, "devir/yeni_acilis/120|C2": -20000, "devir/yeni_acilis/120|C1": 0,
}}, aciklama="K-D BM§2 (4): ödenmiş kart (bakiyesi 0 cari), Kartı Kapat'lı kart ve iptalle kapanan kart (S15) yeni yılda kalır; tek açılış.")

# ------------------------------------------------------------------------------------------------ S128 — §3 (7) Değersiz Alacak K'den önce × devir
S("s128-kd-degersiz-alacak-devir", ["§3 (7)", "J-01", "J-02", "J-05", "KG-21", "M13", "N-12", "G3"], [
    o("satis_faturasi", "2026-03-01", id="F1", cari="C1", M=100000, K=0),
    o("supheliye_al", "2026-06-01", id="SA1", cari="C1", tutar=100000),
    o("karsilik_ayir", "2026-06-02", cari="C1", tutar=60000, kayit="SA1"),
    o("satis_faturasi", "2026-07-01", id="F2", cari="C1", M=20000, K=0),
    o("degersiz_yaz", "2026-11-01", cari="C1", kayit="SA1"),
    o("devir", K="2026-12-31", ad="devir"),
    GT("gt_arsiv", "2026-01-01", "2026-12-31", dosya="arsiv"),
    R("sk", "supheli_kayitlari", cari="C1"), R("g", "gecikmis", cari="C1", tarih="2027-01-02"), BIL("bil", "2027-01-31"),
], {"A": {
    # J-01 B 128 / A 120 100000; J-02 B 654 / A 129 60000; J-05 B 129 60000 + B 659 40000 / A 128 100000 → kayıt kapandı
    # GT: A 120000; G 654 60000 + 659 40000 = 100000 → DNK 20000
    "gt_arsiv/kalemler/A": 120000, "gt_arsiv/kalemler/G": 100000, "gt_arsiv/kalemler/DNK": 20000,
    # G3: kapanmış şüpheli kaydı yeni yıla TAŞINMAZ; 128 / 129 = 0; yalnız F2 (vadesiz, belge günü) açık kalem
    "devir/yeni_acilis/128|C1": 0, "devir/yeni_acilis/129|C1": 0, "devir/yeni_acilis/120|C1": 20000, "devir/acilis/supheli": {},
    "devir/acilis/acik_kalemler/0/k": "fatura:F2", "devir/acilis/acik_kalemler/0/vade": "2026-07-01",
    "sk": [], "g/gecikmis": 20000, "g/supheli": 0,
    "bil/aktif/I.C": 20000, "bil/pasif/V.D": 20000, "bil/pasif/V.F": 0,
}}, aciklama="K-D §3 (7): K'den önce Değersiz yazılan şüpheli kaydı yeni yıla taşınmaz; açık kalan normal alacak devreder.")

# ------------------------------------------------------------------------------------------------ S129 — BM§2 (6) / §3 (8) K ve öncesi kayıt: düzenle / iptal / sil / geri yükle × devir
S("s129-kd-k-oncesi-kayit-devir-tabani", ["§3 (8)", "BM§2 (6)", "R-04", "G-7", "F-14", "F-15", "C-03", "Ç3"], [
    o("kasa_acilis", "2026-01-01", tutar=100000),
    o("satis_faturasi", "2026-03-01", id="F1", cari="C1", M=50000, K=0),
    o("satis_faturasi", "2026-04-01", id="F2", cari="C1", M=30000, K=0),
    o("borc_yaz", "2026-05-01", id="BY1", cari="C3", tutar=10000, aciklama="Fark"),
    o("kasa_giris", "2026-06-01", id="KG1", tutar=20000),
    # devirden ÖNCE (açık dönem): K öncesi kayıtlar düzeltilebilir — sonuçları arşive geçer (G-7)
    o("sil", kaynak="KG1"), o("iptal", "2026-06-15", kaynak="F2"), o("duzenle", kaynak="BY1", degisiklik={"tutar": 15000}),
    o("devir", K="2026-12-31", ad="devir"),
    # devirden SONRA (yeni yıl): K ve öncesi kayıt arşivde — dördü de devir tabanı reddi; K öncesi YENİ kayıt kilit reddi
    o("geri_yukle", kaynak="KG1"), o("duzenle", kaynak="F1", degisiklik={"M": 60000}), o("sil", kaynak="BY1"), o("iptal", "2027-01-02", kaynak="F1"),
    o("kasa_giris", "2026-12-30", tutar=1000),
    GT("gt_arsiv", "2026-01-01", "2026-12-31", dosya="arsiv"), BIL("bil", "2027-01-01"), R("yev", "yevmiye", bas="2026-01-01", son="2026-12-31"),
], {"A": {
    "redler": ["DEVIR_TABANI", "DEVIR_TABANI", "DEVIR_TABANI", "DEVIR_TABANI", "KILITLI_DONEM"],
    # arşiv: F1 50000 + BY1 (düzeltilmiş) 15000 (602.90); KG1 silindi (649.90 yok), F2 iptal (etkisiz)
    "gt_arsiv/kalemler/A": 65000, "gt_arsiv/kalemler/F": 0, "gt_arsiv/kalemler/DNK": 65000,
    "devir/yeni_acilis/120|C1": 50000, "devir/yeni_acilis/120|C3": 15000, "devir/yeni_acilis/100": 100000,
    # bakım 23 (İ23-4): iptal edilen F2 (300) devir ekstresinin toplamlarında da yok; F1 500 açık kalem satırında (M12: toplam = açık kalemler düşülmüş) → 500 − 500 = 0
    "devir/acilis/ekstre/C1/Borç Toplamı": 0, "devir/acilis/ekstre/C1/Alacak Toplamı": 0,
    "devir/yeni_acilis/519": -100000, "devir/yeni_acilis/590": -65000,
    "bil/aktif/I.A": 100000, "bil/aktif/I.C": 65000, "bil/pasif/V.D": 65000, "bil/pasif/V.F": 0, "yev": [],
}}, aciklama="K-D BM§2 (6): devirden sonra K ve öncesi kayıt düzenlenemez / iptal edilemez / silinemez / Silinenler'den geri alınamaz.")

# ------------------------------------------------------------------------------------------------ S130 — §3 (9) e-SMM / gelen SMM ve Defter Türü × devir
S("s130-kd-esmm-defter-turu-devir", ["§3 (9)", "F-10", "F-11", "§7.5", "Ç4", "M8-4", "N-13"], [
    o("esmm", "2026-11-01", id="E1", cari="C1", brut=1000000, K=200000, S=200000),
    o("gelen_smm", "2026-11-02", id="S1", cari="T1", brut=300000, K=60000, S=60000),
    # bakım 16 — S-D4A2-1 = A (KULLANICI; README İ16-1): mahsupsuz Kasım devri DURDURUR; Kasım mahsup edilince devir yapılır
    o("devir", K="2026-12-31", ad="devir0"),
    o("kdv_mahsup", ay="2026-11"),
    o("devir", K="2026-12-31", ad="devir"),
    o("defter_turu_degistir", defter_turu="bilanco"),
    GT("gt_arsiv", "2026-01-01", "2026-12-31", dosya="arsiv"), BIL("bil_arsiv", "2026-12-31", dosya="arsiv"),
    GT("gt", "2027-01-01", "2027-01-31"), BIL("bil", "2027-01-31"),
], {"A": {
    # E1: CH = 1000000 − 200000 + 200000; 193 200000; 391 200000; S1: CH 300000 + 60000 − 60000; 191 60000; 360 60000; kâr 700000
    "devir/yeni_acilis/120|C1": 1000000, "devir/yeni_acilis/320|T1": -300000, "devir/yeni_acilis/193": 200000,
    # bakım 16 (İ16-1) — ELLE: Kasım mahsubu H 200000 (E1), İ 60000 (S1), D 0 → net −140000 → B 391 200000 / A 191 60000 / A 360 140000: 360 = −60000 − 140000
    "devir/yeni_acilis/360": -200000, "devir/yeni_acilis/191": 0, "devir/yeni_acilis/391": 0, "devir/yeni_acilis/590": -700000,
    # Ders 59: devri durdurmayan eski kod RET vermez; aylar listesinde Kasım yerine Aralık (K ayı) yazan kod kırmızı
    "redler": ["DEVIR_KDV_MAHSUBU"], "redler/0/aylar": ["2026-11"],
    "devir/acilis/acik_kalemler/0/k": "fatura:E1", "devir/acilis/acik_kalemler/0/kalan": 1000000,
    "devir/acilis/acik_kalemler/1/k": "fatura:S1", "devir/acilis/acik_kalemler/1/kalan": -300000,
    # arşiv kendi Defter Türü'nü (Serbest Meslek) taşır — yeni yılda tür değişse de "Bilgi Amaçlı" kalır
    "gt_arsiv/bilgi_amacli": True, "gt_arsiv/kesin_degil": ["BILGI_AMACLI"], "gt_arsiv/kalemler/DNK": 700000,
    "bil_arsiv/bilgi_amacli": True, "bil_arsiv/kesin_degil": ["BILGI_AMACLI"],
    # yeni yıl Bilanço Esası: Bilgi Amaçlı değil; önceki yılın mahsupsuz Kasım KDV'si (M8-4) Kesin Değil nedeni
    "gt/bilgi_amacli": False, "gt/kesin_degil": [], "bil/bilgi_amacli": False,
    # bakım 16 (İ16-1): Kasım devirden önce mahsup edildi → önceki yılın mahsupsuz ayı yok (eski: "ONCEKI_YIL_KDV_MAHSUBU_YAPILMAMIS:2026-11")
    "bil/kesin_degil": [], "bil/pasif/V.D": 700000,
}}, aciklama="K-D §3 (9): açık e-SMM / gelen SMM devri; arşiv kendi Defter Türü'nü korur, yeni yılda tür değişir.", defter_turu="serbest_meslek")

# ------------------------------------------------------------------------------------------------ S131 — §3 (10) cari türü değişimi × devir
S("s131-kd-cari-turu-devir", ["§3 (10)", "G-2", "KG-25", "§6.2"], [
    o("satis_faturasi", "2026-05-01", id="F1", cari="C1", M=40000, K=0),
    o("devir", K="2026-12-31", ad="devir"),
    o("cari_tur_degistir", cari="C1", yeni_tur="tedarikci"),
    o("cari_tur_degistir", cari="D1", yeni_tur="musteri"),
    o("borc_yaz", "2027-02-01", cari="D1", tutar=5000, aciklama="Fark"),
    BIL("bil_arsiv", "2026-12-31", dosya="arsiv"), MZ("mz", "2027-01-01", "2027-02-28"),
], {"A": {
    # G-2 kilitli dönemde tür değişmez: C1'in hareketi K öncesinde (arşivde) → RED (devirsiz eş aynı kilitle reddeder — genel ölçüt)
    "redler": ["KILITLI_DONEM"], "bil_arsiv/aktif/I.C": 40000,
    # D1'in K öncesi hareketi yok → türü değişir (336 → 120)
    "mz/satirlar/120|C1/bakiye": 40000, "mz/satirlar/120|D1/bakiye": 5000, "mz/satirlar/336|D1/bakiye": 0,
}}, aciklama="K-D §3 (10): arşivde hareketi olan carinin türü yeni yılda değişmez; hareketi olmayanın değişir.")

# ------------------------------------------------------------------------------------------------ S132 — BM§2 (3) / §3 (11) Ödeme Sözü × devir
S("s132-kd-odeme-sozu-devir", ["§3 (11)", "BM§2 (3)", "S52", "S72", "S73", "S67", "M2"], [
    o("satis_faturasi", "2026-10-01", id="F1", cari="C1", M=50000, K=0, vade="2026-11-01"),
    o("odeme_sozu", "2026-12-15", cari="C1", soz_tarihi="2027-01-20"),
    R("h0", "hatirlatma", tarih="2026-12-20"),
    o("devir", K="2026-12-31", ad="devir"),
    R("h1", "hatirlatma", tarih="2027-01-10"), R("h2", "hatirlatma", tarih="2027-01-20"), R("h3", "hatirlatma", tarih="2027-01-21"),
    R("g", "gecikmis", cari="C1", tarih="2027-01-10"),
], {"A": {
    # S52 / S72: söz sürerken (söz günü dahil) otomatik listede yok, "Ödeme Sözü Var"; söz yeni yıla taşınır (devirli = devirsiz)
    "h0/otomatik": {}, "h0/odeme_sozu_var": {"C1": 50000},
    "h1/otomatik": {}, "h1/odeme_sozu_var": {"C1": 50000}, "h2/otomatik": {}, "h2/odeme_sozu_var": {"C1": 50000},
    # söz geçince (ertesi gün) otomatik listeye girer
    "h3/otomatik": {"C1": 50000}, "g/gecikmis": 50000,
    "devir/acilis/acik_kalemler/0/vade": "2026-11-01",
}}, aciklama="K-D BM§2 (3): K öncesi verilen, yeni yıla uzanan Ödeme Sözü devirle taşınır; hatırlatma devirli = devirsiz.")

# ------------------------------------------------------------------------------------------------ S133 — §3 (12) Devri Geri Al → yeniden devir
_S133 = {"yeni_acilis/120|C1": 30000, "yeni_acilis/100": 50000, "yeni_acilis/519": -50000, "yeni_acilis/590": -30000,
         "acilis/acik_kalemler/0/k": "fatura:F1", "acilis/acik_kalemler/0/vade": "2027-01-31", "kapanis/sonuc": 30000}
S("s133-kd-geri-al-yeniden-devir", ["§3 (12)", "N-15", "G7", "§8.11"], [
    o("kasa_acilis", "2026-01-01", tutar=50000),
    o("satis_faturasi", "2026-06-01", id="F1", cari="C1", M=30000, K=0, vade="2027-01-31"),
    o("satis_faturasi", "2027-01-05", id="F2", cari="C1", M=10000, K=0),
    o("devir", K="2026-12-31", ad="devir1"),
    o("devri_geri_al", ad="geri"),
    o("devir", K="2026-12-31", ad="devir2"),
    BIL("bil", "2027-01-31"),
], {"A": dict({
    # K sonrası (devirden ÖNCE girilmiş) F2 yedekte → kaybolmaz; yeniden devir ilk devirle AYNI sonuç
    "geri/geri_alindi": "devir-2026-1", "geri/kaybolan_hareketler": [], "redler": [],
    "bil/aktif/I.A": 50000, "bil/aktif/I.C": 40000, "bil/pasif/V.G": 50000, "bil/pasif/V.D": 30000, "bil/pasif/V.F": 10000,
}, **{f"devir1/{k}": v for k, v in _S133.items()}, **{f"devir2/{k}": v for k, v in _S133.items()})},
  aciklama="K-D §3 (12): Devri Geri Al → yeniden devir ilk devirle aynı.")

# ------------------------------------------------------------------------------------------------ S134 — S-1 / §3 (13) ikinci yıl devri (kararın örneği: kâr → kâr)
S("s134-kd-ikinci-yil-devri-kar", ["S-1", "§3 (13)", "EK-1 M4", "EK-2 26", "N-07", "N-13", "§11.1"], [
    o("satis_faturasi", "2026-06-01", id="F1", cari="C1", M=10000000, K=0),
    o("devir", K="2026-12-31", ad="devir26"),
    o("satis_faturasi", "2027-06-01", id="F2", cari="C1", M=8000000, K=0),
    BIL("bil27", "2027-06-30"),
    o("devir", K="2027-12-31", ad="devir27"),
    BIL("bil_arsiv26", "2026-12-31", dosya="arsiv:0"), BIL("bil_arsiv27", "2027-12-31", dosya="arsiv"),
    R("yevK", "yevmiye", dosya="arsiv", bas="2027-12-31", son="2027-12-31"),
    BIL("bil28", "2028-01-01"), MZ("mz28", "2028-01-01", "2028-01-01"),
], {"A": {
    # kararın örneği (kuruşsuz → kuruş): 2026 kârı 100.000; 31.12.2026 devri; 2027 kârı 80.000
    "devir26/kapanis/sonuc": 10000000, "devir26/yeni_acilis/590": -10000000, "bil_arsiv26/pasif/V.F": 10000000,
    # 2027 içinde: Geçmiş Yıllar 100.000 ("Önceki Yıl Kârı — Dağıtılmamış (2026)"), Dönem Net Kârı 80.000; özkaynak katkısı 180.000
    "bil27/pasif/V.D": 10000000, "bil27/detay/V.D/" + _ONCEKI.format(2026): 10000000, "bil27/pasif/V.F": 8000000,
    "bil27/donem_net_kari": 8000000, "bil27/onceki_yil_dagitilmamis/2026": 10000000, "bil27/aktif/I.C": 18000000, "bil27/pasif_toplam": 18000000,
    # 31.12.2027 devri: ÖNCE B 590 / A 570.2026 100.000 (Önceki Yıl Sonucu Fişi (2026), sınıf 4), SONRA 2027 kapanışı (590 = yalnız 2027)
    "devir27/kapanis/aktarim/2026": 10000000, "devir27/kapanis/sonuc": 8000000,
    "yevK/0/tur": "onceki_yil_sonucu", "yevK/0/sinif": 4, "yevK/0/satirlar/0/h": "590", "yevK/0/satirlar/0/b": 10000000,
    "yevK/0/satirlar/1/h": "570.2026", "yevK/0/satirlar/1/a": 10000000, "yevK/1/tur": "kapanis",
    "devir27/arsiv_kapanis/570.2026": -10000000, "devir27/arsiv_kapanis/590": -8000000,
    "bil_arsiv27/pasif/V.D": 10000000, "bil_arsiv27/detay/V.D/570.2026": 10000000, "bil_arsiv27/pasif/V.F": 8000000,
    # 2028 açılışı: 570.2026 = 100.000, 590 = 80.000 (2028 Bilanço'sunda 590 "Önceki Yıl Kârı — Dağıtılmamış (2027)")
    "devir27/yeni_acilis/570.2026": -10000000, "devir27/yeni_acilis/590": -8000000,
    "mz28/satirlar/570.2026/bakiye": -10000000, "mz28/satirlar/590/bakiye": -8000000,
    "bil28/pasif/V.D": 18000000, "bil28/detay/V.D/570.2026": 10000000, "bil28/detay/V.D/" + _ONCEKI.format(2027): 8000000,
    "bil28/pasif/V.F": 0, "bil28/onceki_yil_dagitilmamis/2027": 8000000, "redler": [],
}}, aciklama="K-D S-1: ikinci yıl devri — önceki yılın 590'ı yeni yıl Bilanço'sunda Geçmiş Yıllar'da; sonraki devirde önce 570.<yıl>'a aktarılır.")

# ------------------------------------------------------------------------------------------------ S135 — S-1 / §3 (13) ikinci yıl devri (zarar → kâr)
S("s135-kd-ikinci-yil-devri-zarar", ["S-1", "§3 (13)", "EK-1 M4", "EK-2 26", "N-02", "N-07", "N-13"], [
    o("alis_faturasi", "2026-03-01", id="G1", cari="T1", fatura_turu="gider", gider_turu="genel", M=3000000, K=0),
    o("devir", K="2026-12-31", ad="devir26"),
    o("satis_faturasi", "2027-02-01", id="F1", cari="C1", M=5000000, K=0),
    BIL("bil27", "2027-03-31"),
    o("devir", K="2027-12-31", ad="devir27"),
    BIL("bil28", "2028-01-01"),
], {"A": {
    # 2026: 770 3000000 → N-02 632 → zarar 3000000 → 591
    "devir26/kapanis/sonuc": -3000000, "devir26/yeni_acilis/591": 3000000,
    # 2027 içinde: "Önceki Yıl Zararı (2026)" Geçmiş Yıllar Zararları (−) kaleminde; Dönem Net Kârı yalnız 2027 (5000000)
    "bil27/pasif/V.E": -3000000, "bil27/detay/V.E/" + _ONCEKI_Z.format(2026): -3000000, "bil27/pasif/V.F": 5000000,
    "bil27/onceki_yil_dagitilmamis/2026": -3000000, "bil27/aktif/I.C": 5000000, "bil27/pasif/III.B": 3000000, "bil27/pasif_toplam": 5000000,
    # 31.12.2027: ÖNCE B 580.2026 / A 591 3000000; SONRA 2027 kapanışı (590 5000000)
    "devir27/kapanis/aktarim/2026": -3000000, "devir27/kapanis/sonuc": 5000000,
    "devir27/yeni_acilis/580.2026": 3000000, "devir27/yeni_acilis/591": 0, "devir27/yeni_acilis/590": -5000000,
    "bil28/pasif/V.E": -3000000, "bil28/detay/V.E/580.2026": -3000000, "bil28/pasif/V.D": 5000000,
    "bil28/detay/V.D/" + _ONCEKI.format(2027): 5000000, "bil28/pasif/V.F": 0, "redler": [],
}}, aciklama="K-D S-1: ikinci yıl devri — önceki yıl zararı (591) yeni yılda Geçmiş Yıllar Zararları'nda; sonraki devirde 580.<yıl>'a.")


# ================================================================================================ kâhin bakımı K-D 2 (2.5.1; README "Kâhin bakımı K-D 2")
# Beklenenler ELLE (model koşulmadan) yazıldı; model değişmeden ÖNCE kaydedildi; hesap yorumda. Karar etiketleri: S-T2-1 = B, S-KD-1 = A, S-KD-2 = A, S-KD-3 = B,
# "DEVİR NEDEN DURDU" (kullanıcı 27.11), S184 / S215 (girdi §2), §3 madde 6 (BAŞ MİMAR KARARI 27.11 15:00). README KD2-1 … KD2-8.

# ------------------------------------------------------------------------------------------------ S136 — S-T2-1 = B, kararın örneği (alış yönü; devirli / devirsiz)
_S136 = [
    o("satis_faturasi", "2026-12-05", id="S1", cari="C1", M=40000, K=0, vade="2026-12-20"),
    o("alis_faturasi", "2026-12-10", id="A1", cari="C1", fatura_turu="gider", gider_turu="genel", M=15000, K=0, vade="2027-03-31"),
    o("satis_faturasi", "2027-01-10", id="S2", cari="C1", M=30000, K=0, vade="2027-01-30"),
    o("mahsup", "2027-01-17", fatura1="S2", fatura2="A1", tutar=15000),
]
_R136 = [R("g1", "gecikmis", cari="C1", tarih="2027-01-05"), R("g2", "gecikmis", cari="C1", tarih="2027-01-20"),
         R("g3", "gecikmis", cari="C1", tarih="2027-02-01"), R("af", "acik_faturalar", cari="C1", tarih="2027-01-20"), BIL("bil", "2027-01-31")]
# Ortak (iki dosya): 10.12'de A1 (150) bağsız S1'i kapatır (karar (1), K-2 A) → 05.01 itibarıyla S1 250 açık (mahsup 17.01'de doğar) → gecikmiş 25000.
# 17.01 Mahsup Et S2 ↔ A1: hedef A1'in bağsız kapanışı geri alınır (karar (2); mahsup kilitsiz yazıldı) → A1 baştan bu mahsuba ayrılı → S1 400 açık, S2 300 − 150 = 150.
# 20.01: gecikmiş S1 40000 (S2 vadesi 30.01 gelmedi); 01.02: 40000 + 15000 = 55000. Açık Faturalar (fatura görünümü): S1 40000, S2 15000. Bakiye 400 − 150 + 300 = 550.
_E136 = {"g1/gecikmis": 25000, "g2/gecikmis": 40000, "g3/gecikmis": 55000, "bil/aktif/I.C": 55000, "redler": [],
         "af": [{"fatura": "S1", "kalan": 40000, "vade": "2026-12-20", "tarih": "2026-12-05"}, {"fatura": "S2", "kalan": 15000, "vade": "2027-01-30", "tarih": "2027-01-10"}]}
S("s136a-kd2-mahsup-k-oncesi-alis-devirli", ["S-T2-1", "§3 madde 0", "F-16", "EK-2B 24", "EK-2B 28", "S24", "M2", "G2"],
  _S136 + [o("devir", K="2026-12-31", bugun="2027-02-01", ad="devir")] + _R136, {"A": dict(_E136, **{
      # S-T2-1 = B: devir K sonrası mahsubun K öncesi karşı belgesini (A1) o mahsuba ayırır → S1 40000 ve A1 −15000 AYRI açık kalem; defterde tek satır 25000 (M3)
      "devir/yeni_acilis/120|C1": 25000, "devir/acilis/acik_kalemler/0/k": "fatura:S1", "devir/acilis/acik_kalemler/0/kalan": 40000,
      "devir/acilis/acik_kalemler/0/vade": "2026-12-20", "devir/acilis/acik_kalemler/1/k": "fatura:A1", "devir/acilis/acik_kalemler/1/kalan": -15000,
      "devir/acilis/acik_kalemler/1/vade": "2027-03-31", "devir/acilis/cariler/C1/acilis": 0,
  })}, aciklama="K-D 2 S-T2-1 = B (kararın örneği): K sonrası Mahsup Et'in K öncesi alış faturası devirde o mahsuba ayrılır — devirli = devirsiz.")
S("s136b-kd2-mahsup-k-oncesi-alis-devirsiz", ["S-T2-1", "§3 madde 0", "F-16", "EK-2B 24"], _S136 + _R136, {"A": dict(_E136)},
  aciklama="K-D 2 S-T2-1: s136a'nın devirsiz eşi (aynı olaylar, devir yok) — aynı sayılar.")

# ------------------------------------------------------------------------------------------------ S137 — S-T2-1: kısmi mahsup, mahsubun silinmesi (devirden önce / sonra), kilit K iken yazılmış mahsup
for _kol, _ad in (("kismi", "s137a-kd2-mahsup-kismi"), ("sil_once", "s137b-kd2-mahsup-devirden-once-silindi"),
                  ("sil_sonra", "s137c-kd2-mahsup-devirden-sonra-silindi"), ("kilitli", "s137d-kd2-mahsup-kilit-K-iken-yazildi")):
    _ol = list(_S136[:3])
    if _kol == "kilitli":
        _ol.append(o("donem_kilitle", tarih="2026-12-31"))
    _ol.append(o("mahsup", "2027-01-17", id="M1", fatura1="S2", fatura2="A1", tutar=10000 if _kol == "kismi" else 15000))
    if _kol == "sil_once":
        _ol.append(o("sil", kaynak="M1"))
    _ol.append(o("devir", K="2026-12-31", bugun="2027-02-01", ad="devir"))
    if _kol == "sil_sonra":
        _ol.append(o("sil", kaynak="M1"))
    _ol += [R("g1", "gecikmis", cari="C1", tarih="2027-01-05"), R("g2", "gecikmis", cari="C1", tarih="2027-01-20"),
            R("g3", "gecikmis", cari="C1", tarih="2027-02-01")]
    if _kol == "kilitli":                             # bakım 16 (README İ16-13): açık kalemler (gecikmiş bu sınıfta SUSAR)
        _ol.append(R("ak", "acik_kalemler", cari="C1", tarih="2027-02-01"))
    if _kol == "kismi":
        # mahsup 100: A1'in 100'ü ayrılır, 50'si 10.12'de S1'i kapatır → K'de S1 35000, A1 10000 (ayrılı); 20.01: S1 35000 gecikmiş, S2 30000 − 10000 = 20000
        # 01.02: 35000 + 20000 = 55000
        _e = {"g1/gecikmis": 25000, "g2/gecikmis": 35000, "g3/gecikmis": 55000, "devir/acilis/acik_kalemler/0/kalan": 35000,
              "devir/acilis/acik_kalemler/1/k": "fatura:A1", "devir/acilis/acik_kalemler/1/kalan": -10000}
    elif _kol == "sil_sonra":
        # devir anında mahsup VAR → Devir Raporu ayrılmış durumu yazar (S1 40000, A1 −15000); sonra yeni yılda mahsup silinir → ayırma kalkar:
        # her t'de devirsizdeki gibi S1 250 açık, S2 300 (mahsup yok) → 20.01'de 25000, 01.02'de 25000 + 30000
        _e = {"g1/gecikmis": 25000, "g2/gecikmis": 25000, "g3/gecikmis": 55000, "devir/acilis/acik_kalemler/0/kalan": 40000,
              "devir/acilis/acik_kalemler/1/kalan": -15000}
    else:
        # sil_once: devir anında mahsup yok → ayırma yok (S1 25000 tek açık kalem); kilitli: mahsup kilit = K iken yazıldı → devirsiz eşte de 10.12'deki kilitli bağsız
        # kapanış geri alınmaz (karar (3)) → mahsup S2'yi kapatamaz (A1 açık değil) → S1 250, S2 300 her iki dosyada (KD2-1 (iv))
        _e = {"g1/gecikmis": 25000, "g2/gecikmis": 25000, "g3/gecikmis": 55000, "devir/acilis/acik_kalemler/0/kalan": 25000,
}
        if _kol == "kilitli":
            # bakım 16 — S-KS35-6 = A (KULLANICI; README İ16-13) + EK-1 M2 (devirli = devirsiz) — ELLE (kararın örneğinin kendisi, devirli): A1 (alış) K'de bağsız kapanmış
            # (kilitli) → Mahsup Et 17.01'de S2'yi yine 15000 kapatır; A1'in kesilen 15000'i bağsız ödeme gibi: açık ödenecek yok → borç yönlü kalem (Verilen Avans),
            # tarihi 17.01. 01.02 açık kalemler: S1 25000, avans 15000, S2 15000 (bakiye 55000 — kararın "S1 250, S2 150, Verilen Avans 150, bakiye 550").
            # 20.01 / 01.02 gecikmiş SUSAR (İKİ OKUMA: kuralın metniyle 400 + 150 = 550 / 400, kararın örneği 400 — KULLANICIYA SORULMALI); eski beklenti g2 25000, g3 55000
            # artık karşılaştırılmaz (SUS'a dönen anahtarlar: g2/gecikmis, g3/gecikmis). Ders 59 — hangi yanlış kod geçerdi: eski okuma (alış yönünde kesilen yok, karar (3))
            # ak'da S2 30000 ve avans yok verir → kırmızı; kesileni ALACAK yönlü sayan kod (S1'den düşen) ak/0/kalan 10000 verir → kırmızı; Mahsup Et'i devirli dosyada
            # hiç uygulamayan kod S2 30000 → kırmızı. AYIRAMADIĞI: avansın tarihi Mahsup Et günü mü devir günü mü — ak/1/vade ayırır (17.01).
            # bakım 17 — S-DKD1-1 = A (KULLANICI; README İ17-1): gecikmiş SUSMAZ; avans (vade 17.01) gecikmişe GİRER. ELLE: 20.01'de S1 25000 + avans 15000 = 40000
            # (S2 vadesi 30.01 gelmedi); 01.02'de 25000 + 15000 + 15000 = 55000 (kullanıcının örneği: bakiye 550, gecikmiş 550). Ders 59: avansı gecikmişe katmayan
            # kod (B151 — önceki "400" okuması) g2 25000 / g3 40000 verir → kırmızı; avansı yalnız Mahsup Et gününden SONRA değil devir gününden sayan kod g2'de
            # 25000 verir → kırmızı.
            _e.update({"g2/gecikmis": 40000, "g3/gecikmis": 55000})
            _e.update({"ak/0/k": "fatura:S1", "ak/0/kalan": 25000, "ak/1/k": "mahsup:M1", "ak/1/kalan": 15000, "ak/1/vade": "2027-01-17",
                       "ak/2/k": "fatura:S2", "ak/2/kalan": 15000})
    S(_ad, ["S-T2-1", "§3 madde 0", "F-16", "R-04", "EK-2B 28", "S19", "S24"], _ol,
      {"A": dict(_e, **{"devir/yeni_acilis/120|C1": 25000, "devir/acilis/acik_kalemler/0/k": "fatura:S1", "redler": []})},
      aciklama=f"K-D 2 S-T2-1 ({_kol}): K sonrası Mahsup Et × K öncesi karşı belge — kısmi / silinmiş / kilit = K iken yazılmış; devirli = devirsiz.")

# ------------------------------------------------------------------------------------------------ S138 — S-T2-1: satış yönü (K öncesi satış faturası K'de bağsız tahsilatla kapanmış)
_S138 = [
    o("satis_faturasi", "2026-11-05", id="S1", cari="C3", M=40000, K=0, vade="2026-11-30"),
    o("satis_faturasi", "2026-12-01", id="S3", cari="C3", M=10000, K=0, vade="2026-12-15"),
    o("tahsilat", "2026-12-10", id="T1", cari="C3", yol="nakit", tutar=40000),
    o("alis_faturasi", "2027-01-08", id="A2", cari="C3", fatura_turu="gider", gider_turu="genel", M=15000, K=0, vade="2027-02-28"),
    o("mahsup", "2027-01-12", fatura1="S1", fatura2="A2", tutar=15000),
]
_R138 = [R("g1", "gecikmis", cari="C3", tarih="2027-01-05"), R("g2", "gecikmis", cari="C3", tarih="2027-01-10"),
         R("af", "acik_faturalar", cari="C3", tarih="2027-01-20"), R("ak", "acik_kalemler", cari="C3", tarih="2027-01-20")]
# 05.01 itibarıyla (mahsup yok): T1 400 S1'i (vade 30.11) kapatır → S3 100 açık, vadesi 15.12 → gecikmiş 10000. 10.01: A2 150 (08.01) S3'ü kapatır → 0.
# 20.01 (mahsup var): S1'in 150'si mahsuba ayrılı → T1: S1 250 + S3 100, 50 artar (avans, T1'in tarihi / vadesi 10.12); A2 S1'le mahsupla kapanır →
# açık fatura yok (fatura görünümü), açık kalem yalnız 5000 alacak (vade 2026-12-10). Bakiye 400 + 100 − 400 − 150 = −50.
# bakım 21 — S-KSEML-1 = A + BAŞ MİMAR KARARI 04.12 (README İ21-7; ELLE): Mahsup Et 12.01'de GİRİLDİĞİ ANDA S1 (vade 30.11) T1 400 ile bağsız kapalı → S1'in açığı 0 < 150 → RET
# MAHSUP_ACIK_ASIMI (hiçbir şey yazılmaz). 20.01: fatura görünümü S3 100 açık (karşı yönlü A2 kapatmaz, karar (5)), A2 −150; TYK net: A2 150 S3'ü kapatır, A2'nin 50'si alacak
# (vade 28.02). Bakiye 400 + 100 − 400 − 150 = −50 (aynı). Ders 59: "bağlar önce" (şık B) okuyan ya da sınırı hiç uygulamayan kod eski sayıları (af [], ak T1 avansı) verir.
_E138 = {"g1/gecikmis": 10000, "g2/gecikmis": 0,
         "af": [{"fatura": "S3", "kalan": 10000, "vade": "2026-12-15", "tarih": "2026-12-01"}, {"fatura": "A2", "kalan": -15000, "vade": "2027-02-28", "tarih": "2027-01-08"}],
         "ak/0/k": "fatura:A2", "ak/0/kalan": -5000, "ak/0/vade": "2027-02-28", "redler": ["MAHSUP_ACIK_ASIMI"]}
S("s138a-kd2-mahsup-k-oncesi-satis-devirli", ["S-T2-1", "§3 madde 0", "F-16", "EK-2B 24", "M2", "M3", "G2"],
  _S138 + [o("devir", K="2026-12-31", bugun="2027-02-01", ad="devir")] + _R138, {"A": dict(_E138, **{
      # bakım 21 (README İ21-7; ELLE): Mahsup Et RET → K'de ayırma yok: S1 T1 ile kapalı, açık kalem yalnız S3 100 (vade 15.12); net satır yok (acilis 0); Devir Raporu
      # listesinde Mahsup Et yok; defterde 120|C3 10000 (M3, aynı)
      "devir/yeni_acilis/120|C3": 10000, "devir/acilis/acik_kalemler/0/k": "fatura:S3", "devir/acilis/acik_kalemler/0/kalan": 10000,
      "devir/acilis/cariler/C3/acilis": 0, "devir/s19_devir": [],
  })}, aciklama="K-D 2 S-T2-1 (satış yönü): K öncesi satış faturası K'de bağsız tahsilatla kapanmış; K sonrası alışla Mahsup Et → devir o kısmı ayırır.")
S("s138b-kd2-mahsup-k-oncesi-satis-devirsiz", ["S-T2-1", "§3 madde 0", "F-16"], _S138 + _R138, {"A": dict(_E138)},
  aciklama="K-D 2 S-T2-1: s138a'nın devirsiz eşi.")

# ------------------------------------------------------------------------------------------------ S139 — S-KD-2 = A: kilit K'de, düzeltme fişi K+1'e düşüyor
_S139 = [
    o("evrak_acilis", "2026-01-01", evrak="CK1", evrak_turu="cek", yon="alinan", durum="portfoy", tutar=300000, cari="C1"),
    o("satis_faturasi", "2026-04-10", id="F1", cari="C3", M=1000000, K=0),
    o("donem_kilitle", tarih="2026-12-31", kural="2.4.9"),
    o("devir", K="2026-12-31", ad="devir_r1"),
]
_R139 = [GT("gt_arsiv", "2026-01-01", "2026-12-31", dosya="arsiv"), BIL("bil", "2027-01-31"), GT("gt", "2027-01-01", "2027-01-31")]
# 2.4.9 kuralı açılış çekini 602'ye (gelir) yazmış, güncel kural 519 → fark (2026) 602 +300000 / 519 −300000. Kilit K'de: fiş yazılırsa 01.01.2027'ye düşer →
# devir RED, iki neden birlikte: düzeltilmemiş fark (S-3) + fiş yeni yıla düşer (S-KD-2).
# Sonuç (iki yol): 2026 kârı 1300000 − 300000 = 1000000; 2027 açılışı 101.01 300000, 120|C3 1000000, 519 −300000, 590 −1000000; 2027 Ocak sonucu 0
_E139 = {"gt_arsiv/kalemler/A": 1000000, "gt_arsiv/kalemler/DNK": 1000000, "devir/kapanis/sonuc": 1000000,
         "devir/yeni_acilis/101.01": 300000, "devir/yeni_acilis/120|C3": 1000000, "devir/yeni_acilis/519": -300000, "devir/yeni_acilis/590": -1000000,
         "bil/aktif/I.C": 1000000, "bil/pasif/V.G": 300000, "bil/pasif/V.D": 1000000, "bil/pasif/V.F": 0, "gt/kalemler/DNK": 0,
         "redler/0/nedenler": ["DEVIR_KURAL_FARKI", "DEVIR_KURAL_FARKI_YENI_YIL"]}
S("s139a-kd2-kilit-K-fis-yeni-yila", ["S-KD-2", "S-3", "§3 madde 2", "KG-15", "M7", "N-16", "Ç3", "EK-2B 28", "R-03", "S197"], _S139 + [
    o("kural_farki_duzelt", id="KF1"),                       # kilit 31.12 → fiş 01.01.2027 (önceki mali yılın gelir farkı → 681, M7)
    o("devir", K="2026-12-31", ad="devir_r2"),               # fark düzeltilmiş ama fiş K'den sonra → RED (yalnız S-KD-2 nedeni)
    o("fis_ters", fis="KF1", tarih="2027-01-01"),            # S197 = B: ters kaydedilen fiş düzeltmiş sayılmaz → fark yeniden açık
    o("donem_kilidi_ac", tarih="2026-11-30"),                # kilit yılın içine; 01.12 – 31.12 açılır (fark 01.01.2026'da — donmuş kalır)
    o("kural_farki_duzelt", id="KF2"),                       # fiş 01.12.2026 (aynı mali yıl → eski hesabın tersi): B 602 / A 519 300000
    o("donem_kilitle", tarih="2026-12-31"),
    o("devir", K="2026-12-31", ad="devir"),
] + _R139, {"A": dict(_E139, **{
    "redler": ["DEVIR_KURAL_FARKI", "DEVIR_KURAL_FARKI_YENI_YIL"], "redler/1/nedenler": ["DEVIR_KURAL_FARKI_YENI_YIL"],
    # KF1 (01.01.2027) ve tersi yeni yılda: B 681 / A 519 300000 + tersi → 2027'de net 0
    "gt/kalemler/J": 0,
})}, aciklama="K-D 2 S-KD-2 = A: kilit K'de fiş K+1'e düşüyor → devir durur; fiş ters, kilit geri, fiş eski yılda, yeniden kilit → devir geçer; 2026 kârı 300000 azalır.")
S("s139b-kd2-kilit-tamamen-acilir", ["S-KD-2", "S-KD-1", "§3 madde 2", "EK-2B 28", "Ç3", "B14"], _S139 + [
    o("donem_kilidi_ac"),                                    # kilit tamamen kalkar → 2.4.9 donmuş defteri kalkar, 2026 güncel kuralla (açılış çeki 519)
    o("donem_kilitle", tarih="2026-12-31"),                  # yeniden kilit (güncel kural) → fark yok
    o("devir", K="2026-12-31", ad="devir"),
    R("kf", "kural_farki"),
] + _R139, {"A": dict(_E139, **{"redler": ["DEVIR_KURAL_FARKI"], "kf": {}})},
  aciklama="K-D 2 S-KD-2 / 'Kilidi Aç → Yeniden Kilitle': kilit tamamen açılınca fark yeniden türetmeyle kapanır (kâr aynı tutarda azalır), devir geçer.")

# ------------------------------------------------------------------------------------------------ S140 — S-KD-3 = B: Excel kartı Kayıt Tarihi'yle (yükleme anı yok sayılır); K / K+1 sınırları
S("s140-kd2-excel-kayit-tarihi-devir", ["S-KD-3", "§3 madde 3", "KG-5", "H-06", "M-10", "B5", "G-4", "BM§2 (5)"], [
    o("taksit_excel", "2026-12-20", id="EX1", cari="C1", toplam=900000, odenen=0, yukleme_ani="2027-01-03T10:00:00+03:00",
      taksitler=[{"vade": "2027-02-01", "tutar": 900000}]),
    o("taksit_excel", "2026-12-31", id="EX2", cari="C3", toplam=100000, odenen=0, yukleme_ani="2027-01-02T09:00:00+03:00",
      taksitler=[{"vade": "2027-03-01", "tutar": 100000}]),
    o("taksit_excel", "2027-01-01", id="EX3", cari="C2", toplam=50000, odenen=0, yukleme_ani="2027-01-01T00:30:00+03:00",
      taksitler=[{"vade": "2027-03-01", "tutar": 50000}]),
    BIL("bil_K", "2026-12-31"),
    o("devir", K="2026-12-31", bugun="2027-01-10", ad="devir"),
    BIL("bil", "2027-01-31"), R("g", "gecikmis", cari="C1", tarih="2027-02-02"), R("yev", "yevmiye", bas="2026-01-01", son="2026-12-31"),
], {"A": {
    # S-KD-3 = B: kart VE madde Kayıt Tarihi'nde (yükleme anı yok sayılır): EX1 (20.12) ve EX2 (K günü 31.12) 2026'da → arşiv; EX3 (K+1 01.01.2027) yeni yılın kendi kaydı
    "bil_K/aktif/I.C": 1000000, "bil_K/pasif/V.G": 1000000,
    "devir/arsiv_kapanis/120|C1": 900000, "devir/arsiv_kapanis/120|C3": 100000, "devir/arsiv_kapanis/519": -1000000,
    "devir/yeni_acilis/120|C1": 900000, "devir/yeni_acilis/120|C3": 100000, "devir/yeni_acilis/519": -1000000, "devir/yeni_acilis/120|C2": 0,
    "devir/acilis/kartlar/EX1/acik_taksitler/0/kalan": 900000, "devir/acilis/kartlar/EX2/acik_taksitler/0/kalan": 100000,
    # 2027: 120 900000 + 100000 + 50000 (EX3 01.01.2027, B 120|C2 / A 519) ; 519 −1050000
    "bil/aktif/I.C": 1050000, "bil/pasif/V.G": 1050000, "g/gecikmis": 900000, "yev": [], "redler": [],
}}, aciklama="K-D 2 S-KD-3 = B: Excel'den yüklenen kart Kayıt Tarihi'ne göre yıla sayılır (yükleme anı değil); K günü arşive, K+1 günü yeni yıla.")

# ------------------------------------------------------------------------------------------------ S141 — DEVİR NEDEN DURDU: ret nedenleri KÜMESİ (üç → iki → bir → geçer); durdurmayan durum kümeye girmez
S("s141-kd2-ret-nedenleri-kumesi", ["DEVİR NEDEN DURDU", "§3 madde 4", "S-2", "S-3", "S-KD-2", "KG-16", "KG-9", "Ç3"], [
    o("evrak_acilis", "2026-01-01", evrak="CK1", evrak_turu="cek", yon="alinan", durum="portfoy", tutar=300000, cari="C1"),
    o("satis_faturasi", "2026-04-10", id="F1", cari="C3", M=1000000, K=0, kalemler=[{"urun": "U1", "miktar": 5}]),   # stoksuz satış → eksi stok (durdurmaz)
    o("donem_kilitle", tarih="2026-12-31", kural="2.4.9"),
    o("borc_yaz", "2027-01-05", id="BY9", cari="C1", tutar=100000, aciklama="Açılış bakiyesi", yedekten=True),   # "Açılış Olabilir" adayı (S-2)
    o("devir", K="2026-12-31", ad="r1"),                     # üç neden birlikte
    o("acilis_onayla", kaynak="BY9", karar="onay"),
    o("devir", K="2026-12-31", ad="r2"),                     # iki neden
    o("donem_kilidi_ac", tarih="2026-11-30"),
    o("devir", K="2026-12-31", ad="r3"),                     # bir neden (kilit artık K'de değil)
    o("kural_farki_duzelt"),
    o("donem_kilitle", tarih="2026-12-31"),
    o("devir", K="2026-12-31", ad="devir"),
], {"A": {
    "redler": ["DEVIR_ACILIS_OLABILIR", "DEVIR_KURAL_FARKI", "DEVIR_KURAL_FARKI"],
    "redler/0/nedenler": ["DEVIR_ACILIS_OLABILIR", "DEVIR_KURAL_FARKI", "DEVIR_KURAL_FARKI_YENI_YIL"],
    "redler/1/nedenler": ["DEVIR_KURAL_FARKI", "DEVIR_KURAL_FARKI_YENI_YIL"],
    "redler/2/nedenler": ["DEVIR_KURAL_FARKI"],
    # devir geçer; eksi stok (KG-9 A, Kesin Değil — durdurmayan) devrin açılışında listede
    "devir/acilis/eksi_stok": ["U1"], "devir/yeni_acilis/519": -300000, "devir/yeni_acilis/120|C3": 1000000, "devir/kapanis/sonuc": 1000000,
}}, aciklama="K-D 2 'DEVİR NEDEN DURDU': devir reddi o anda geçerli BÜTÜN durdurma nedenlerini birlikte verir; biri giderilince kalanlar; eksi stok kümeye girmez.")

# ------------------------------------------------------------------------------------------------ S142 — §3 madde 6 (BAŞ MİMAR KARARI): aynı yıl ikinci kez / önceki yıl devri reddi; Geri Al → yeniden devir
S("s142-kd2-ayni-yil-ikinci-devir", ["§3 madde 6", "N-15", "G7", "§8.11", "M11", "S-1"], [
    o("satis_faturasi", "2026-05-01", id="F1", cari="C1", M=100000, K=0),
    o("devir", K="2026-12-31", ad="d1"),
    o("devir", K="2026-12-31", ad="x1"),                     # bu yıl zaten devredildi
    o("devir", K="2025-12-31", ad="x2"),                     # sonraki yıl (2026) devredilmiş
    o("devir", K="2026-06-30", ad="x3"),                     # yıl ortası K + bu yıl devredildi (iki neden)
    o("devri_geri_al", ad="g"),
    o("devir", K="2026-12-31", ad="d2"),                     # Geri Al'dan sonra yeniden devir = ilk devir
    o("satis_faturasi", "2027-03-01", id="F2", cari="C1", M=50000, K=0),
    o("devir", K="2027-12-31", ad="d3"),
    o("devir", K="2026-12-31", ad="x4"),                     # 2026 devredildi VE 2027 devredildi
], {"A": {
    "redler": ["DEVIR_YIL_DEVREDILDI", "DEVIR_SONRAKI_YIL_DEVREDILDI", "DEVIR_K_31_ARALIK", "DEVIR_SONRAKI_YIL_DEVREDILDI"],
    "redler/0/nedenler": ["DEVIR_YIL_DEVREDILDI"], "redler/1/nedenler": ["DEVIR_SONRAKI_YIL_DEVREDILDI"],
    "redler/2/nedenler": ["DEVIR_K_31_ARALIK", "DEVIR_YIL_DEVREDILDI"], "redler/3/nedenler": ["DEVIR_SONRAKI_YIL_DEVREDILDI", "DEVIR_YIL_DEVREDILDI"],
    # d1 = d2: yinelenen açılış / çift açık kalem yok
    "d1/yeni_acilis/120|C1": 100000, "d2/yeni_acilis/120|C1": 100000, "d1/yeni_acilis/590": -100000, "d2/yeni_acilis/590": -100000,
    "d1/acilis/acik_kalemler": [{"cari": "C1", "k": "fatura:F1", "tur": "fatura", "kalan": 100000, "vade": "2026-05-01", "belge_tarihi": "2026-05-01"}],
    "d2/acilis/acik_kalemler": [{"cari": "C1", "k": "fatura:F1", "tur": "fatura", "kalan": 100000, "vade": "2026-05-01", "belge_tarihi": "2026-05-01"}],
    "g/kaybolan_hareketler": [],
    # 2027 devri: önce 590 → 570.2026 (S-1), sonra 2027 kapanışı
    "d3/kapanis/aktarim/2026": 100000, "d3/yeni_acilis/570.2026": -100000, "d3/yeni_acilis/590": -50000, "d3/yeni_acilis/120|C1": 150000,
}}, aciklama="K-D 2 §3 madde 6: aynı yıl ikinci kez ve devredilmiş yıldan önceki yıl devredilemez; Geri Al → yeniden devir ilk devirle aynı.")

# ------------------------------------------------------------------------------------------------ S143 — S184 / S215: hesapsız POS tahsilatı × Devir Kapanışı × devir
for _kap, _ad in ((False, "s143a-kd2-hesapsiz-pos-devir-kapanissiz"), (True, "s143b-kd2-hesapsiz-pos-devir-kapanisli")):
    _ol = [o("banka_acilis", "2026-01-01", banka="B1", tutar=100000),
           o("satis_faturasi", "2026-01-15", id="F1", cari="C1", M=50000, K=0),
           o("hesapsiz_pos", "2026-02-10", cari="C1", tutar=30000)]
    if _kap:
        _ol.append(o("devir_kapanisi", "2026-03-01", yol="pos"))
    _ol += [o("hesapsiz_pos", "2026-03-05", cari="C1", tutar=10000),
            o("devir", K="2026-12-31", ad="devir"),
            BIL("bil", "2027-01-31"), R("mod", "moduller", tarih="2027-01-31"), R("g", "gecikmis", cari="C1", tarih="2027-01-02")]
    if _kap:
        # 10.02 < Devir Kapanışı 01.03 → B 519 30000 / A 120|C1 (K-14); 05.03 → B 108.00 10000 / A 120|C1 (Hesabı Atanmamış)
        _e = {"devir/arsiv_kapanis/108.00": 10000, "devir/yeni_acilis/108.00": 10000, "devir/yeni_acilis/519": -70000, "mod/pos_atanmamis": 10000,
              "bil/aktif/I.A": 110000, "bil/pasif/V.G": 70000}
    else:
        # S184 = A: Devir Kapanışı yapılmamış → iki satır da 108.00 (40000); devirde 108.00 yeni yıla AYNEN (kapanış = açılış)
        _e = {"devir/arsiv_kapanis/108.00": 40000, "devir/yeni_acilis/108.00": 40000, "devir/yeni_acilis/519": -100000, "mod/pos_atanmamis": 40000,
              "bil/aktif/I.A": 140000, "bil/pasif/V.G": 100000}
    # ortak: 120|C1 50000 − 40000 = 10000 (F1 vadesiz → vade belge günü 15.01; gecikmiş 10000); 2026 kârı 50000 → 590
    S(_ad, ["S184", "S215", "S179", "S189", "K-14", "§3 madde 5", "§6.2", "N-13"], _ol,
      {"A": dict(_e, **{"devir/yeni_acilis/120|C1": 10000, "devir/yeni_acilis/102.B1": 100000, "devir/yeni_acilis/590": -50000,
                        "bil/aktif/I.C": 10000, "bil/pasif/V.D": 50000, "g/gecikmis": 10000, "redler": []})},
      aciklama="K-D 2 S184 / S215: hesapsız POS tahsilatı Devir Kapanışı gününden önceyse 519, değilse 108.00 (Hesabı Atanmamış); devirde 108.00 aynen açılır.")


# ================================================================================================ kâhin bakımı K-D 3 (2.5.1; README "Kâhin bakımı K-D 3")
# Beklenenler ELLE (model koşulmadan) yazıldı; model değişmeden ÖNCE kaydedildi; hesap yorumda. Karar etiketleri: S-SUR-1 = B, S-SUR-2 = A, S-UZ-1 = A, S-KD2-3 = A,
# S-T5-1 = A (kullanıcı 27.11), uzman görüşünün kâhin tarafı (1) / (4) / (5), karşılaştırmanın yedi maddesi, bakım 2'den kalanlar. README KD3-1 … KD3-17.

# ------------------------------------------------------------------------------------------------ S144 — S-SUR-1 = B: POS tahsilatının kısmi iadesi tahsilatı azaltır
S("s144-kd3-pos-iadesi-tahsilati-azaltir", ["S-SUR-1", "D-04", "T-03", "KG-6", "KG-20", "S2", "karar (2)", "EK-2 K-1"], [
    o("satis_faturasi", "2026-10-01", id="F1", cari="C1", M=357742, K=0, vade="2026-10-31"),
    o("satis_faturasi", "2026-10-15", id="F3", cari="C2", M=50000, K=0, vade="2026-11-30"),
    o("satis_faturasi", "2026-10-16", id="F2", cari="C3", M=10000, K=0),
    o("tahsilat", "2026-10-20", cari="C1", yol="havale", banka="B1", tutar=277079, fatura="F1"),
    o("tahsilat", "2026-11-02", id="P3", cari="C2", yol="pos", pos="POS1", tutar=50000, valor="2026-11-03", fatura="F3"),
    o("tahsilat", "2026-11-05", id="P1", cari="C1", yol="pos", pos="POS1", tutar=18900, valor="2026-11-16", fatura="F1"),
    o("tahsilat", "2026-11-10", id="P2", cari="C3", yol="pos", pos="POS1", tutar=15000, valor="2026-11-11"),
    o("pos_iade", "2026-11-12", tahsilat="P1", cari="C1", tutar=1000),        # valörden önce (108)
    o("pos_iade", "2026-11-20", tahsilat="P3", cari="C2", tutar=5000),        # valörden sonra (102)
    o("pos_iade", "2026-11-25", tahsilat="P2", cari="C3", tutar=3000),        # bağsız tahsilat, avansı vardı
    R("g1b", "gecikmis", cari="C1", tarih="2026-11-11"), R("g1", "gecikmis", cari="C1", tarih="2026-11-12"),
    R("ak1", "acik_kalemler", cari="C1", tarih="2026-11-12"), R("af1", "acik_faturalar", cari="C1", tarih="2026-11-12"),
    R("g2a", "gecikmis", cari="C2", tarih="2026-11-25"), R("g2b", "gecikmis", cari="C2", tarih="2026-12-01"),
    R("ak2", "acik_kalemler", cari="C2", tarih="2026-11-25"), R("ak3", "acik_kalemler", cari="C3", tarih="2026-11-30"),
    MZ("mz", "2026-01-01", "2026-12-31"),
], {"A": {
    # kararın örneği: F1 3.577,42; havale 2.770,79 + POS 189,00 bağlı → 11.11'de açık 617,63 (vade 31.10 geçti → gecikmiş 61763)
    "g1b/gecikmis": 61763,
    # 12.11 POS iadesi 10,00: P1 189,00 → 179,00 (iade gününden itibaren) → F1 627,63 açık, KENDİ vadesiyle (31.10) → 12.11'de gecikmiş 62763 (A şıkkında 61763 + ayrı 10,00 kalemi)
    "g1/gecikmis": 62763, "g1/detay": [{"kalem": "fatura:F1", "vade": "2026-10-31", "kalan": 62763}],
    "ak1": [{"k": "fatura:F1", "tur": "fatura", "kalan": 62763, "vade": "2026-10-31", "tarih": "2026-10-01"}],
    "af1": [{"fatura": "F1", "kalan": 62763, "vade": "2026-10-31", "tarih": "2026-10-01"}],
    # C2: F3 (vade 30.11) POS 500 bağlı; 20.11 valörden sonra 50 iade → F3 50 açık, vadesi 30.11 → 25.11'de gecikmiş 0 (A şıkkında 5000: iade kalemi 20.11 vadeli), 01.12'de 5000
    "g2a/gecikmis": 0, "g2b/gecikmis": 5000,
    "ak2": [{"k": "fatura:F3", "tur": "fatura", "kalan": 5000, "vade": "2026-11-30", "tarih": "2026-10-15"}],
    # C3: bağsız POS 150 F2'yi (100) kapattı, 50 avans; 30 iade → tahsilat 120 → F2 kapalı, avans 20 (tahsilatın günü / vadesi)
    "ak3": [{"k": "tahsilat:P2", "tur": "tahsilat", "kalan": -2000, "vade": "2026-11-10", "tarih": "2026-11-10"}],
    # defter AYNI (iki şıkta): 120|C1 357742 − 277079 − 18900 + 1000; 120|C2 50000 − 50000 + 5000; 120|C3 10000 − 15000 + 3000
    # 102.B1 = 277079 + (18900 − 1000) + 50000 + 15000 − 5000 − 3000; 108.POS1 = 0 (komisyon yok)
    "mz/satirlar/120|C1/bakiye": 62763, "mz/satirlar/120|C2/bakiye": 5000, "mz/satirlar/120|C3/bakiye": -2000,
    "mz/satirlar/102.B1/bakiye": 351979, "mz/satirlar/108.POS1/bakiye": 0, "redler": [],
}}, aciklama="K-D 3 S-SUR-1 = B: POS tahsilatının kısmi iadesi iade edilen tahsilatı azaltır; tahsilatın kapattığı fatura o kadar, KENDİ vadesiyle yeniden açılır.")

# ------------------------------------------------------------------------------------------------ S145 — S-SUR-2 = A: Borçta Kalsın kalanı kartın KENDİ belge tarihiyle
S("s145-kd3-kart-kapat-belge-tarihi", ["S-SUR-2", "S220", "S205", "H-07", "M1d", "KG-23", "S2", "M2", "M12"], [
    o("taksit_karti", "2026-05-01", id="TK1", cari="C1", kaynak="yeni_borc", toplam=90000,
      taksitler=[{"vade": "2026-06-01", "tutar": 30000}, {"vade": "2026-12-01", "tutar": 30000}, {"vade": "2027-03-01", "tutar": 30000}]),
    o("tahsilat", "2026-06-01", cari="C1", yol="havale", banka="B1", tutar=30000, taksit_karti="TK1"),
    o("borc_yaz", "2026-11-01", id="BY1", cari="C1", tutar=20000, aciklama="Fark", vade="2026-11-01"),
    o("taksit_kapat", "2026-11-01", kart="TK1"),
    R("ak0", "acik_kalemler", cari="C1", tarih="2026-11-01"),
    o("tahsilat", "2026-11-10", cari="C1", yol="havale", banka="B1", tutar=40000),
    R("ak1", "acik_kalemler", cari="C1", tarih="2026-11-10"), R("g", "gecikmis", cari="C1", tarih="2026-11-10"),
    o("devir", K="2026-12-31", bugun="2027-01-05", ad="devir"),
], {"A": {
    # 01.11 Kartı Kapat: 01.06 taksiti ödenmiş; 01.12 ve 01.03.2027 taksitleri vadesi gelmemiş → tek kalem 60000, vade kapanış günü 01.11 (S205 / S220),
    # BELGE tarihi kartın kendi günü 01.05 (S-SUR-2 = A). Borç Yaz BY1 aynı vade (01.11), belge 01.11.
    "ak0": [{"k": "kart_kalani:TK1", "tur": "kart_kalani", "kalan": 60000, "vade": "2026-11-01", "tarih": "2026-05-01"},
            {"k": "borc:BY1", "tur": "borc_yaz", "kalan": 20000, "vade": "2026-11-01", "tarih": "2026-11-01"}],
    # 10.11 bağsız 400 (S2: vade eşit → belge tarihi önce): kart kalanı (01.05) önce → 200 kalır; BY1 200 açık (B şıkkında BY1 önce kapanır, kart 400 kalırdı)
    "ak1": [{"k": "kart_kalani:TK1", "tur": "kart_kalani", "kalan": 20000, "vade": "2026-11-01", "tarih": "2026-05-01"},
            {"k": "borc:BY1", "tur": "borc_yaz", "kalan": 20000, "vade": "2026-11-01", "tarih": "2026-11-01"}],
    "g/gecikmis": 40000,
    # devir: iki ayrı açık kalem kendi belge tarihi / vadesiyle (M2); ekstrede "Devir: TK1 (2026-05-01)"
    # Borç Toplamı = 90000 + 20000 − 40000 = 70000; Alacak Toplamı = 30000 + 40000 = 70000
    "devir/acilis/acik_kalemler": [
        {"cari": "C1", "k": "kart_kalani:TK1", "tur": "kart_kalani", "kalan": 20000, "vade": "2026-11-01", "belge_tarihi": "2026-05-01"},
        {"cari": "C1", "k": "borc:BY1", "tur": "borc_yaz", "kalan": 20000, "vade": "2026-11-01", "belge_tarihi": "2026-11-01"}],
    "devir/acilis/ekstre/C1/satirlar/2/aciklama": "Devir: TK1 (2026-05-01)", "devir/acilis/ekstre/C1/satirlar/2/vade": "2026-11-01",
    "devir/yeni_acilis/120|C1": 40000, "redler": [],
}}, aciklama="K-D 3 S-SUR-2 = A: Kartı Kapat 'Borçta Kalsın' kalanı açık kalemde kartın KENDİ belge tarihini taşır; vade kapanış günü (S220 = A).")

# ------------------------------------------------------------------------------------------------ S146 — karşılaştırma §3 madde 1 BM-5: K'den sonra Borçta Kalsın ile kapanan kart (devirli / devirsiz)
_S146 = [
    o("taksit_karti", "2026-10-01", id="TK2", cari="C3", kaynak="yeni_borc", toplam=90000,
      taksitler=[{"vade": "2026-11-01", "tutar": 30000}, {"vade": "2027-01-01", "tutar": 30000}, {"vade": "2027-03-01", "tutar": 30000}]),
    o("tahsilat", "2026-11-01", cari="C3", yol="havale", banka="B1", tutar=30000, taksit_karti="TK2"),
]
_R146 = [o("taksit_kapat", "2027-01-15", kart="TK2"),
         R("g1", "gecikmis", cari="C3", tarih="2027-01-15"), R("g2", "gecikmis", cari="C3", tarih="2027-01-16"),
         R("ak", "acik_kalemler", cari="C3", tarih="2027-01-16")]
# 15.01.2027 Kartı Kapat: 01.01.2027 taksiti kapanıştan önce gecikmiş → kendi vadesinde (S220); 01.03.2027 taksiti kapanış günü vadeli; ikisinin de belge tarihi kartın günü 01.10.2026
# (S-SUR-2 = A). 15.01'de gecikmiş 30000, 16.01'de 60000 — devirli = devirsiz.
_E146 = {"g1/gecikmis": 30000, "g2/gecikmis": 60000, "redler": [],
         "ak": [{"k": "kart_kalani:TK2", "tur": "kart_kalani", "kalan": 30000, "vade": "2027-01-01", "tarih": "2026-10-01"},
                {"k": "kart_kalani:TK2", "tur": "kart_kalani", "kalan": 30000, "vade": "2027-01-15", "tarih": "2026-10-01"}]}
S("s146a-kd3-bm5-k-sonrasi-kart-kapat-devirli", ["BM-5", "§3 madde 1", "S220", "S-SUR-2", "M2", "BM§2 (4)"],
  _S146 + [o("devir", K="2026-12-31", bugun="2027-01-10", ad="devir")] + _R146,
  {"A": dict(_E146, **{"devir/acilis/kartlar/TK2/acik_taksitler": [{"vade": "2027-01-01", "kalan": 30000}, {"vade": "2027-03-01", "kalan": 30000}]})},
  aciklama="K-D 3 BM-5: K sonrası Borçta Kalsın ile kapanan devir kartının vadeleri ve belge tarihi devirsizle aynı.")
S("s146b-kd3-bm5-k-sonrasi-kart-kapat-devirsiz", ["BM-5", "§3 madde 1", "S220", "S-SUR-2"], _S146 + _R146, {"A": dict(_E146)},
  aciklama="K-D 3 BM-5: s146a'nın devirsiz eşi.")

# ------------------------------------------------------------------------------------------------ S147 — S-UZ-1 = A + uzmanın İLK KABUL TESTİ (AYNEN)
S("s147-kd3-uzman-ilk-kabul-raporlar", ["S-UZ-1", "uzman (1)", "03.10.2026", "KG-5", "M2", "G2", "N-10", "BM§2 (4)"], [
    o("taksit_excel", "2026-06-01", id="EX1", cari="C3", toplam=300000, odenen=100000,
      taksitler=[{"vade": "2026-07-01", "tutar": 100000}, {"vade": "2026-08-01", "tutar": 100000}, {"vade": "2027-02-01", "tutar": 100000}]),
    o("tahsilat", "2026-08-01", cari="C3", yol="havale", banka="B1", tutar=100000, taksit_karti="EX1"),
    # uzman: "Aralıkta 10.000 TL fatura kesilsin ve 4.000 TL tahsil edilsin"
    o("satis_faturasi", "2026-12-10", id="F1", cari="C1", M=1000000, K=0, vade="2026-12-25"),
    o("tahsilat", "2026-12-15", cari="C1", yol="havale", banka="B1", tutar=400000, fatura="F1"),
    # "Devirden önce 2 Ocak'a 1.000 TL banka tahsilatı girilsin" — "Devir 5 Ocak'ta çalıştırıldığında"
    o("tahsilat", "2027-01-02", cari="C1", yol="havale", banka="B1", tutar=100000),
    o("devir", K="2026-12-31", bugun="2027-01-05", ad="devir"),
    R("dt", "donem_toplamlari", bas="2027-01-01", son="2027-01-31"),
    R("dta", "donem_toplamlari", bas="2026-01-01", son="2026-12-31", dosya="arsiv"),
    R("ak", "acik_kalemler", cari="C1", tarih="2027-01-05"), R("g", "gecikmis", cari="C1", tarih="2027-01-05"),
    MZ("mz", "2027-01-01", "2027-01-31"),
], {"A": {
    # "açılış 6.000 TL": devirde C1'in K bakiyesi 10.000 − 4.000 = 6.000 — açık fatura kalemi 6.000 (asıl vade 25.12)
    "devir/acilis/cariler/C1/bakiye": 600000,
    "devir/acilis/acik_kalemler/0/k": "fatura:F1", "devir/acilis/acik_kalemler/0/kalan": 600000, "devir/acilis/acik_kalemler/0/vade": "2026-12-25",
    # S-UZ-1 = A: "Ocak tahsilatı 1.000 TL", Ocak satışı 0, açılış AYRI satırda (C1 6.000; C3 Excel kartının devir açılışı 1.000) — dönem toplamlarına GİRMEZ;
    # devir kartının K'ye kadar ödeneni (EX1: önceden 1.000 + 01.08 1.000) Ocak tahsilatına GİRMEZ
    "dt/satis": 0, "dt/tahsilat": 100000, "dt/excel_onceden_odenen": 0, "dt/odeme": 0,
    "dt/devir_acilis": {"C1": 600000, "C3": 100000}, "dt/devir_acilis_toplam": 700000,
    # arşivde (2026): satış 10.000; tahsilat 4.000 + 1.000 (EX1 taksiti) + 1.000 (03.10 kuralı: Excel'den gelen önceden ödenen DAHİL)
    "dta/satis": 1000000, "dta/tahsilat": 600000, "dta/excel_onceden_odenen": 100000, "dta/odeme": 0, "dta/devir_acilis_toplam": 0,
    # "güncel açık bakiye 5.000 TL"; "Yaşlandırma raporu da faturanın orijinal vadesini göstermeli" (25.12.2026)
    "mz/satirlar/120|C1/bakiye": 500000,
    "ak": [{"k": "fatura:F1", "tur": "fatura", "kalan": 500000, "vade": "2026-12-25", "tarih": "2026-12-10"}],
    "g/gecikmis": 500000, "g/detay": [{"kalem": "fatura:F1", "vade": "2026-12-25", "kalan": 500000}], "redler": [],
}}, aciklama="K-D 3 S-UZ-1 = A + uzmanın ilk kabul testi: devir açılışları yalnız bakiyede, dönem satış / tahsilat / ödeme toplamlarına girmez; yaşlandırma asıl vadeyle.")

# ------------------------------------------------------------------------------------------------ S148 — S-KD2-3 = A: etkin Kural Farkı Düzeltme Fişi varken Kilidi Aç REDDEDİLİR
S("s148a-kd3-kilidi-ac-etkin-fis-kilit-K-oncesi", ["S-KD2-3", "S185", "S197", "KG-15", "N-16", "R-03", "Ç3", "EK-2B 28", "DEVİR NEDEN DURDU"], [
    o("evrak_acilis", "2026-01-01", evrak="CK1", evrak_turu="cek", yon="alinan", durum="portfoy", tutar=300000, cari="C1"),
    o("donem_kilitle", tarih="2026-03-31", kural="2.4.9"),
    o("satis_faturasi", "2026-04-10", id="F1", cari="C3", M=1000000, K=0),
    o("kural_farki_duzelt", id="KF1"),                       # fiş 01.04.2026 (B 602 / A 519 300000) — ETKİN
    R("kf", "kural_farki"),
    o("donem_kilidi_ac", tarih="2026-02-28"),                # kısmi (donmuş satır düşürmez) — yine RED (kararın sözü koşulsuz)
    o("donem_kilidi_ac"),                                    # tamamen — RED
    o("fis_ters", fis="KF1", tarih="2026-04-02"),            # S197 = B: fark yeniden açık
    R("kf2", "kural_farki"),
    o("donem_kilidi_ac"),                                    # fiş ters kaydedildi → GEÇER; donmuş 2.4.9 defteri kalkar, 2026 güncel kuralla (açılış çeki 519)
    R("kf3", "kural_farki"),
    o("donem_kilitle", tarih="2026-12-31"),
    o("devir", K="2026-12-31", ad="devir"),
    GT("gt_arsiv", "2026-01-01", "2026-12-31", dosya="arsiv"),
], {"A": {
    "redler": ["KILIDI_AC_DUZELTME_FISI", "KILIDI_AC_DUZELTME_FISI"],
    # fark = güncel − donmuş: 519 −300000, 602 +300000; fiş etkinken kalan fark yok
    "kf": {}, "kf2": {"519": -300000, "602": 300000}, "kf3": {},
    # 2026: 600 1000000; KF1 + tersi net 0 → kâr 1000000; açılış çeki 519 (güncel kural)
    "gt_arsiv/kalemler/A": 1000000, "gt_arsiv/kalemler/DNK": 1000000,
    "devir/yeni_acilis/101.01": 300000, "devir/yeni_acilis/519": -300000, "devir/yeni_acilis/590": -1000000,
}}, aciklama="K-D 3 S-KD2-3 = A (kilit K'den önce): etkin düzeltme fişi varken Kilidi Aç reddedilir; fiş ters kaydedilince açılır, devir geçer.")
S("s148b-kd3-kilidi-ac-etkin-fis-kilit-K", ["S-KD2-3", "S-KD-2", "S197", "KG-15", "M7", "N-16", "R-03", "Ç3"], _S139 + [
    o("kural_farki_duzelt", id="KF1"),                       # kilit 31.12 → fiş 01.01.2027 (etkin)
    o("donem_kilidi_ac", tarih="2026-11-30"),                # RED: etkin fiş (S-KD2-3 = A) — kilit K'de kalır
    o("fis_ters", fis="KF1", tarih="2027-01-01"),
    o("donem_kilidi_ac", tarih="2026-11-30"),                # GEÇER
    o("kural_farki_duzelt", id="KF2"),                       # 01.12.2026 (aynı mali yıl)
    o("donem_kilitle", tarih="2026-12-31"),
    o("devir", K="2026-12-31", ad="devir"),
] + _R139, {"A": dict(_E139, **{"redler": ["DEVIR_KURAL_FARKI", "KILIDI_AC_DUZELTME_FISI"], "gt/kalemler/J": 0})},
  aciklama="K-D 3 S-KD2-3 = A (kilit K'de): etkin fiş (K+1) varken Kilidi Aç reddedilir; ters kayıttan sonra s139a'nın yolu.")

# ------------------------------------------------------------------------------------------------ S149 — S-T5-1 = A: bakiyesi 0 caride ayrılmış açık satış kalemi + avans net devir satırında
_S149 = [
    o("satis_faturasi", "2026-11-05", id="S1", cari="C3", M=40000, K=0, vade="2026-11-30"),
    o("tahsilat", "2026-12-10", id="T1", cari="C3", yol="havale", banka="B1", tutar=40000),
    o("alis_faturasi", "2027-01-08", id="A2", cari="C3", fatura_turu="gider", gider_turu="genel", M=15000, K=0),
    o("mahsup", "2027-01-12", fatura1="S1", fatura2="A2", tutar=15000),
]
_R149 = [R("ak1", "acik_kalemler", cari="C3", tarih="2027-01-10"), R("ak2", "acik_kalemler", cari="C3", tarih="2027-01-20"),
         R("af", "acik_faturalar", cari="C3", tarih="2027-01-20"), R("g", "gecikmis", cari="C3", tarih="2027-01-20")]
# K'de bakiye 0 (S1 400 − T1 400). 12.01 Mahsup Et S1 ↔ A2 150 (S-T2-1 = B): S1'in 150'si mahsuba ayrılır → K'de S1 150 açık, T1'in 150'si avans; bakiye 0.
# 10.01 (mahsuptan önce): yalnız A2 150 alacak açık. 20.01: A2 mahsupla kapalı, S1 kapalı → açık yalnız avans 150 (alacak; vade / belge 10.12). Açık fatura yok. Gecikmiş 0.
# bakım 21 — S-KSEML-1 = A + BAŞ MİMAR KARARI 04.12 (README İ21-7; ELLE): 12.01'de Mahsup Et girildiği anda S1 T1 400 ile bağsız kapalı → açık 0 < 150 → RET MAHSUP_ACIK_ASIMI.
# 20.01: açık yalnız A2 150 alacak (fatura, vade = belge 08.01); Açık Faturalar'da A2 −150 (S1 kapalı). Gecikmiş 0. Devir: K'de C3 bakiyesi 0, açık kalem YOK → devir açılışında C3
# hiç yok (cariler / ekstre boş; S-T5-1 sınıfı bu veride OLUŞMAZ — ayırmayı yapan Mahsup Et reddedildi). Ders 59: sınırı uygulamayan kod eski sayıları (S1 150 açık kalem,
# avans −150) verir.
_E149 = {"ak1": [{"k": "fatura:A2", "tur": "fatura", "kalan": -15000, "vade": "2027-01-08", "tarih": "2027-01-08"}],
         "ak2": [{"k": "fatura:A2", "tur": "fatura", "kalan": -15000, "vade": "2027-01-08", "tarih": "2027-01-08"}],
         "af": [{"fatura": "A2", "kalan": -15000, "vade": "2027-01-08", "tarih": "2027-01-08"}], "g/gecikmis": 0, "redler": ["MAHSUP_ACIK_ASIMI"]}
_D149 = {"devir/acilis/acik_kalemler": [], "devir/acilis/cariler": {}, "devir/acilis/ekstre": {}, "devir/acilis/ekstre_cariler": [], "devir/yeni_acilis/120|C3": 0,
         "devir/s19_devir": []}
S("s149a-kd3-st51-bakiye-sifir-sadece-bakiye", ["S-T5-1", "S-T2-1", "EK-1 M2", "M12", "M3", "§11.2"],
  _S149 + [o("devir", K="2026-12-31", bugun="2027-02-01", secenek="sadece_bakiye", ad="devir")] + _R149, {"A": dict(_E149, **_D149)},
  aciklama="K-D 3 S-T5-1 = A (Sadece Bakiyeyi Aktar) verisi; bakım 21 S-KSEML-1 = A: Mahsup Et kapalı faturaya girildiği için RET — ayırma oluşmaz, C3 devirde yok.")
S("s149b-kd3-st51-bakiye-sifir-borc-alacak", ["S-T5-1", "S-T2-1", "EK-1 M2", "M12", "M3", "§11.2"],
  _S149 + [o("devir", K="2026-12-31", bugun="2027-02-01", secenek="borc_alacak", ad="devir")] + _R149, {"A": dict(_E149, **_D149)},
  aciklama="K-D 3 S-T5-1 = A (Borç ve Alacakları Aktar) verisi; bakım 21 S-KSEML-1 = A: Mahsup Et RET — ayırma oluşmaz, C3 devirde yok.")
S("s149c-kd3-st51-bakiye-sifir-devirsiz", ["S-T5-1", "S-T2-1"], _S149 + _R149, {"A": dict(_E149)},
  aciklama="K-D 3 S-T5-1: s149a / s149b'nin devirsiz eşi — aynı sayılar (bakım 21: Mahsup Et RET).")

# ------------------------------------------------------------------------------------------------ S150 — uzman (4): stokta ürün ürün değişmez
S("s150-kd3-stok-urun-urun-devir", ["uzman (4)", "M5", "M-07", "N-01", "N-09", "KG-9", "KG-10", "§11.4"], [
    o("stok_acilis", "2026-01-01", kalemler=[{"urun": "U1", "miktar": 10, "birim_maliyet": 1000}, {"urun": "U2", "miktar": 6, "birim_maliyet": "10000/3"},
                                             {"urun": "U3", "miktar": 4, "birim_maliyet": 500}]),
    o("alis_faturasi", "2026-03-01", id="A1", cari="T1", fatura_turu="stok", M=20000, K=0, kalemler=[{"urun": "U1", "miktar": 10}]),
    o("satis_faturasi", "2026-04-01", id="F1", cari="C1", M=50000, K=0, kalemler=[{"urun": "U1", "miktar": 15}]),
    o("satis_faturasi", "2026-05-01", id="F2", cari="C1", M=30000, K=0, kalemler=[{"urun": "U2", "miktar": 3}]),
    o("satis_faturasi", "2026-06-01", id="F3", cari="C1", M=10000, K=0, kalemler=[{"urun": "U3", "miktar": 6}]),
    o("devir", K="2026-12-31", ad="devir"),
    R("dg", "degerleme", tarih="2027-01-01"),
], {"A": {
    # dönemsel ağırlıklı ortalama: U1 (10 × 1000 + 20000) / 20 = 1500 → K miktarı 10 + 10 − 15 = 5 → 7500
    # U2 açılış 6 × 10000/3 = 20000 → birim 10000/3 → K 3 → 10000; U3 4 − 6 = −2 (eksi) → değer 0 (KG-9 A)
    "devir/acilis/stok": {"U1": {"miktar": "5", "deger": 7500}, "U2": {"miktar": "3", "deger": 10000}, "U3": {"miktar": "-2", "deger": 0}},
    "devir/acilis/eksi_stok": ["U3"], "devir/arsiv_kapanis/153": 17500, "devir/yeni_acilis/153": 17500,
    # yeni yıl dönem başı = devir açılışı ürün ürün (eksi ürünün dönem başı miktarı 0, M5)
    "dg/urunler/U1/miktar": "5", "dg/urunler/U1/deger": 7500, "dg/urunler/U2/miktar": "3", "dg/urunler/U2/deger": 10000,
    "dg/urunler/U3/miktar": "-2", "dg/urunler/U3/deger": 0, "dg/toplam": 17500, "redler": [],
    # bakım 25 — S-KD3-3 = a + KG-10 (README İ25-7; ELLE): U3'ün kart fiyatı yok ama 2026 açılışı 4 × 5,00 → birim 500 yeni yılda bilinir, uyarı yok; değer yine 0. Ders 59: uyarıyı
    # yalnız gizleyen kod birimi "0" bırakır; eksi miktarı fiyatla çarpan kod −1.000 verir (deger 0 ayırır)
    "dg/urunler/U3/birim": "500", "dg/uyarilar": [],
}}, aciklama="K-D 3 uzman (4): arşiv K miktarı ve değeri = yeni yıl açılış miktarı ve değeri, ÜRÜN ÜRÜN (yalnız toplam değil).")

# ------------------------------------------------------------------------------------------------ S151 — uzman (5): çek / senet alınan ve verilen yön × her durum
S("s151-kd3-evrak-yon-durum-devir", ["uzman (5)", "M-08", "M-09", "N-09", "Ç-01…Ç-12", "T-04", "T-07", "T-08", "M1c", "§4.1"], [
    o("banka_acilis", "2026-01-01", banka="B1", tutar=1000000),
    o("satis_faturasi", "2026-02-01", id="F1", cari="C1", M=1000000, K=0),
    o("alis_faturasi", "2026-02-01", id="A1", cari="T1", fatura_turu="gider", gider_turu="genel", M=1000000, K=0),
    o("tahsilat", "2026-02-05", cari="C1", yol="cek", evrak="CA1", tutar=100000),       # alınan çek — portföyde kalır
    o("tahsilat", "2026-02-05", cari="C1", yol="senet", evrak="SA1", tutar=110000),     # alınan senet — portföyde kalır
    o("tahsilat", "2026-02-05", cari="C1", yol="cek", evrak="CA2", tutar=120000),       # alınan çek — tahsilde kalır
    o("tahsilat", "2026-02-05", cari="C1", yol="senet", evrak="SA2", tutar=130000),     # alınan senet — tahsilde kalır
    o("tahsilat", "2026-02-05", cari="C1", yol="cek", evrak="CA3", tutar=140000),       # alınan çek — ciro edilir
    o("tahsilat", "2026-02-05", cari="C1", yol="senet", evrak="SA3", tutar=150000),     # alınan senet — karşılıksız
    o("tahsilat", "2026-02-05", cari="C1", yol="cek", evrak="CA4", tutar=50000),        # alınan çek — tahsil edilir (kapanır)
    o("odeme", "2026-02-10", cari="T1", yol="cek", evrak="VC1", banka="B1", tutar=200000),    # verilen çek — verildi
    o("odeme", "2026-02-10", cari="T1", yol="senet", evrak="VS1", banka="B1", tutar=210000),  # verilen senet — verildi
    o("odeme", "2026-02-10", cari="T1", yol="cek", evrak="VC2", banka="B1", tutar=60000),     # verilen çek — ödenir (kapanır)
    o("odeme", "2026-02-15", cari="T1", yol="ciro", evrak="CA3"),
    o("evrak_tahsile_ver", "2026-03-01", evrak="CA2", banka="B1"),
    o("evrak_tahsile_ver", "2026-03-01", evrak="SA2", banka="B2"),
    o("evrak_tahsile_ver", "2026-03-20", evrak="CA4", banka="B1"),
    o("evrak_karsiliksiz", "2026-04-01", evrak="SA3"),
    o("evrak_tahsil", "2026-04-10", evrak="CA4"),
    o("verilen_evrak_ode", "2026-05-01", evrak="VC2"),
    o("devir", K="2026-12-31", ad="devir"),
    # K sonrası (yeni yılda) devirle gelen her açık evrakın işlemi
    o("evrak_tahsil", "2027-01-05", evrak="CA2"),
    o("evrak_tahsile_ver", "2027-01-06", evrak="CA1", banka="B1"),
    o("evrak_tahsil", "2027-01-07", evrak="SA2"),
    o("verilen_evrak_ode", "2027-01-08", evrak="VC1"),
    o("verilen_evrak_ode", "2027-01-09", evrak="VS1", banka="B1"),
    o("evrak_karsiliksiz", "2027-01-10", evrak="SA1"),
    o("evrak_karsiliksiz", "2027-01-12", evrak="CA3"),                                   # ciro edilmiş çek geri döner (Ç-08)
    MZ("mz", "2027-01-01", "2027-01-31"),
], {"A": {
    # K: alınan çek portföy 101.01 = CA1; tahsilde 101.02 = CA2; alınan senet portföy 121.01 = SA1; tahsilde 121.02 = SA2; verilen çek 103 = VC1; verilen senet 321 = VS1
    # (CA3 ciroda — defter bakiyesi yok, durumla gelir; SA3 karşılıksız — durumla; CA4 tahsil, VC2 ödendi — kapanmış, taşınmaz)
    "devir/arsiv_kapanis/101.01": 100000, "devir/arsiv_kapanis/101.02": 120000, "devir/arsiv_kapanis/121.01": 110000, "devir/arsiv_kapanis/121.02": 130000,
    "devir/arsiv_kapanis/103": -200000, "devir/arsiv_kapanis/321": -210000,
    "devir/yeni_acilis/101.01": 100000, "devir/yeni_acilis/101.02": 120000, "devir/yeni_acilis/121.01": 110000, "devir/yeni_acilis/121.02": 130000,
    "devir/yeni_acilis/103": -200000, "devir/yeni_acilis/321": -210000,
    # C1: 1000000 − 800000 (yedi evrak) + 150000 (SA3 karşılıksız) = 350000; T1: −1000000 + 200000 + 210000 + 60000 + 140000 = −390000
    # B1: 1000000 − 60000 (VC2) + 50000 (CA4) = 990000
    "devir/yeni_acilis/120|C1": 350000, "devir/yeni_acilis/320|T1": -390000, "devir/yeni_acilis/102.B1": 990000,
    # yeni yılda: CA2 tahsil (B1 +120000), CA1 tahsile (101.01 → 101.02), SA2 tahsil (B2 +130000), VC1 / VS1 ödendi (B1 −410000), SA1 karşılıksız (C1 +110000),
    # CA3 ciro dönüşü (C1 +140000 / T1 −140000)
    "mz/satirlar/101.01/bakiye": 0, "mz/satirlar/101.02/bakiye": 100000, "mz/satirlar/121.01/bakiye": 0, "mz/satirlar/121.02/bakiye": 0,
    "mz/satirlar/103/bakiye": 0, "mz/satirlar/321/bakiye": 0, "mz/satirlar/102.B1/bakiye": 700000, "mz/satirlar/102.B2/bakiye": 130000,
    "mz/satirlar/120|C1/bakiye": 600000, "mz/satirlar/320|T1/bakiye": -530000, "redler": [],
}}, aciklama="K-D 3 uzman (5): çek / senet × alınan / verilen × portföy / tahsilde / ciro / karşılıksız / kapanmış — devirde her biri kendi hesabı ve durumuyla.")

# ------------------------------------------------------------------------------------------------ S152 — karşılaştırma §3 madde 7 / BM-6: ödeme rolündeki açık kalem
S("s152-kd3-bm6-odeme-kalemi-devir", ["BM-6", "§3 madde 7", "M2", "S1", "M12", "T-05", "G2"], [
    o("alis_faturasi", "2026-11-01", id="A1", cari="T2", fatura_turu="gider", gider_turu="genel", M=50000, K=0, vade="2026-11-30"),
    o("satis_faturasi", "2026-12-01", id="F5", cari="C1", M=30000, K=0),
    o("tahsilat", "2026-12-02", cari="C1", yol="havale", banka="B1", tutar=30000, fatura="F5"),
    o("odeme", "2026-12-05", id="OD1", cari="T2", yol="havale", banka="B1", tutar=80000),     # tedarikçiye fazla ödeme (avans)
    o("odeme", "2026-12-20", id="OD2", cari="C1", yol="havale", banka="B1", tutar=5000),      # müşteriye ödeme
    o("devir", K="2026-12-31", bugun="2027-01-05", ad="devir"),
    o("alis_faturasi", "2027-01-10", id="A2", cari="T2", fatura_turu="gider", gider_turu="genel", M=20000, K=0),
    R("ak", "acik_kalemler", cari="T2", tarih="2027-01-15"),
], {"A": {
    # ödeme kalemi yeni yılda ÖDEME satırı (tur odeme, borç), vadesi asıl ödeme günü (S1: vadesiz → belge günü)
    "devir/acilis/acik_kalemler": [
        {"cari": "C1", "k": "odeme:OD2", "tur": "odeme", "kalan": 5000, "vade": "2026-12-20", "belge_tarihi": "2026-12-20"},
        {"cari": "T2", "k": "odeme:OD1", "tur": "odeme", "kalan": 30000, "vade": "2026-12-05", "belge_tarihi": "2026-12-05"}],
    # T2 ekstresi (Borç ve Alacakları Aktar): Borç Toplamı 80000 − 30000; Alacak Toplamı 50000; "Devir: OD1 (2026-12-05)" borç 30000
    "devir/acilis/ekstre/T2/satirlar": [
        {"tarih": "2027-01-01", "aciklama": "Devir — Borç Toplamı", "borc": 50000, "alacak": 0, "vade": None, "bakiye": 50000},
        {"tarih": "2027-01-01", "aciklama": "Devir — Alacak Toplamı", "borc": 0, "alacak": 50000, "vade": None, "bakiye": 0},
        {"tarih": "2027-01-01", "aciklama": "Devir: OD1 (2026-12-05)", "borc": 30000, "alacak": 0, "vade": "2026-12-05", "bakiye": 30000}],
    "devir/acilis/cariler/T2": {"bakiye": 30000, "acilis": 0},
    # 10.01 alış 200 avansı bağsız kapatır → 100 kalır
    "ak": [{"k": "odeme:OD1", "tur": "odeme", "kalan": 10000, "vade": "2026-12-05", "tarih": "2026-12-05"}], "redler": [],
}}, aciklama="K-D 3 BM-6: ödeme rolündeki açık kalem yeni yılda ödeme satırı olarak ve asıl vadesiyle taşınır.")

# ------------------------------------------------------------------------------------------------ S153 — karşılaştırma §3 madde 5: kalemsiz iadenin MİKTARI
S("s153-kd3-kalemsiz-iade-miktari", ["§3 madde 5", "F-07", "F-08", "S-04", "§5.1", "M-07"], [
    o("stok_acilis", "2026-01-01", kalemler=[{"urun": "U1", "miktar": 10, "birim_maliyet": 1000}]),
    o("satis_faturasi", "2026-02-01", id="F1", cari="C1", M=30000, K=0, kalemler=[{"urun": "U1", "miktar": 5}]),
    o("satis_iade_faturasi", "2026-02-10", id="I1", cari="C1", M=6000, K=0, asil_fatura="F1", miktar=2),
    o("alis_faturasi", "2026-03-01", id="A1", cari="T1", fatura_turu="stok", M=20000, K=0, kalemler=[{"urun": "U1", "miktar": 10}]),
    o("alis_iade_faturasi", "2026-03-05", id="I2", cari="T1", fatura_turu="stok", M=6000, K=0, asil_fatura="A1", miktar=3),
    o("satis_iade_faturasi", "2026-03-10", id="I3", cari="C1", M=6000, K=0, asil_fatura="F1"),   # miktarsız: bugünkü gibi stoğa dönmez
    R("dg", "degerleme", tarih="2026-12-31"),
], {"A": {
    # miktar 10 − 5 + 2 (satış iadesi) + 10 − 3 (alış iadesi) = 14; ortalama (10000 + 20000 − 6000) / (10 + 10 − 3) = 24000 / 17 → 14 × 24000 / 17 = 19764,7 → 19765
    "dg/urunler/U1/miktar": "14", "dg/urunler/U1/deger": 19765, "dg/toplam": 19765, "redler": [],
}}, aciklama="K-D 3 karşılaştırma §3 madde 5: kalemsiz iade faturasına isteğe bağlı miktar — verilirse stok miktarı ve değeri hesaplanır.")

# ------------------------------------------------------------------------------------------------ S155 — bakım 2 DENENMEYEN (i): Devri Yenile × S-T2-1
S("s155-kd3-devri-yenile-st21", ["S-T2-1", "N-14", "G7", "EK-1 M9", "M2", "K5"],
  _S136 + [o("devir", K="2026-12-31", bugun="2027-02-01", ad="devir"),
           o("devri_yenile", ad="yenile", duzeltmeler=[o("satis_faturasi", "2026-12-31", id="GEC1", cari="C1", M=10000, K=0, vade="2026-12-31")]),
           R("g1", "gecikmis", cari="C1", tarih="2027-01-05"), R("g2", "gecikmis", cari="C1", tarih="2027-01-20"),
           R("g3", "gecikmis", cari="C1", tarih="2027-02-01"), R("af", "acik_faturalar", cari="C1", tarih="2027-01-20")],
  {"A": {
      # devirsiz eşte: S1 400 (vade 20.12), A1 150 (10.12), GEC1 100 (31.12), S2 300 (10.01, vade 30.01), Mahsup 17.01 S2 ↔ A1 150.
      # 05.01 (mahsup yok): A1 S1'i kapatır → S1 250 + GEC1 100 gecikmiş = 35000. 20.01: A1 mahsuba ayrılı → S1 400 + GEC1 100 = 50000. 01.02: + S2 150 = 65000
      "g1/gecikmis": 35000, "g2/gecikmis": 50000, "g3/gecikmis": 65000,
      "af": [{"fatura": "S1", "kalan": 40000, "vade": "2026-12-20", "tarih": "2026-12-05"}, {"fatura": "GEC1", "kalan": 10000, "vade": "2026-12-31", "tarih": "2026-12-31"},
             {"fatura": "S2", "kalan": 15000, "vade": "2027-01-30", "tarih": "2027-01-10"}],
      "yenile/yeni_acilis/120|C1": 35000, "redler": [],
  }}, aciklama="K-D 3 (bakım 2 DENENMEYEN): Devri Yenile × S-T2-1 — yenilenen devir ayırmayı korur; devirli = devirsiz.")

# ------------------------------------------------------------------------------------------------ S156 — bakım 2 DENENMEYEN (ii): zincirleme (ikinci) devirde S-T2-1 ayırması
S("s156-kd3-zincirleme-devir-st21", ["S-T2-1", "S-1", "§3 (13)", "M2", "G2"], [
    o("satis_faturasi", "2026-05-01", id="F0", cari="C3", M=10000, K=0),
    o("devir", K="2026-12-31", ad="d1"),
    o("satis_faturasi", "2027-12-05", id="S1", cari="C1", M=40000, K=0, vade="2027-12-20"),
    o("alis_faturasi", "2027-12-10", id="A1", cari="C1", fatura_turu="gider", gider_turu="genel", M=15000, K=0, vade="2028-03-31"),
    o("satis_faturasi", "2028-01-10", id="S2", cari="C1", M=30000, K=0, vade="2028-01-30"),
    o("mahsup", "2028-01-17", fatura1="S2", fatura2="A1", tutar=15000),
    o("devir", K="2027-12-31", bugun="2028-02-01", ad="d2"),
    R("g1", "gecikmis", cari="C1", tarih="2028-01-05"), R("g2", "gecikmis", cari="C1", tarih="2028-01-20"),
    R("g3", "gecikmis", cari="C1", tarih="2028-02-01"), R("af", "acik_faturalar", cari="C1", tarih="2028-01-20"),
], {"A": {
    # s136'nın bir yıl sonrası, ikinci devirde: 05.01 S1 250 gecikmiş; 20.01 S1 400; 01.02 400 + 150
    "g1/gecikmis": 25000, "g2/gecikmis": 40000, "g3/gecikmis": 55000,
    "af": [{"fatura": "S1", "kalan": 40000, "vade": "2027-12-20", "tarih": "2027-12-05"}, {"fatura": "S2", "kalan": 15000, "vade": "2028-01-30", "tarih": "2028-01-10"}],
    "d2/acilis/acik_kalemler/0/k": "fatura:S1", "d2/acilis/acik_kalemler/0/kalan": 40000, "d2/acilis/acik_kalemler/1/k": "fatura:A1",
    "d2/acilis/acik_kalemler/1/kalan": -15000, "d2/acilis/acik_kalemler/2/k": "fatura:F0", "d2/acilis/acik_kalemler/2/kalan": 10000,
    # S-1: önce 2026 kârı 100 → 570.2026; 2027 kârı 400 − 150 = 250 → 590
    "d2/kapanis/aktarim/2026": 10000, "d2/yeni_acilis/570.2026": -10000, "d2/yeni_acilis/590": -25000, "d2/yeni_acilis/120|C1": 25000, "redler": [],
}}, aciklama="K-D 3 (bakım 2 DENENMEYEN): ikinci yıl devrinde K sonrası Mahsup Et'in K öncesi karşı belgesi ayrılır; devirli = devirsiz.")


# ================================================================================================ kâhin bakımı 15 (2.5.2; README "Kâhin bakımı 15")
# Beklenenler ELLE (model koşulmadan) yazıldı; model değişmeden ÖNCE kaydedildi; hesap yorumda. Karar etiketleri: S-PG-1 … S-PG-8 = A, S-PG-9 = B (Gider Ödemesi —
# YAPIM AŞAMASI: programda bugün yok, `gp` önekli senaryolar), S-KLDK-1 = A, S-KLDK-2 = A, S-K3-1 = A, S-K3-2 = A, S-SUR-1 = B (aşan iade RET). README İ15-1 … İ15-9.

# ------------------------------------------------------------------------------------------------ GP01 — Gider Ödemesi: ortak örnek, S-PG-3, aynı gün Borç Yaz, 760, RET'ler
S("gp01-b15-gider-odemesi-temel", ["S-PG-1", "S-PG-3", "G1", "G2", "G3", "G4", "G9", "M1", "M2", "M3"], [
    o("alacak_yaz", "2026-10-01", id="AY1", cari="T2", tutar=300000, aciklama="Eylül kirası"),
    o("odeme", "2026-10-16", id="O1", cari="D1", yol="havale", banka="B1", tutar=900000, gider_odemesi=True, gider_adi="Kira"),
    o("odeme", "2026-10-16", id="O2", cari="T2", yol="havale", banka="B1", tutar=1200000, gider_odemesi=True, gider_adi="Kira"),
    o("borc_yaz", "2026-10-20", id="BY1", cari="T1", tutar=200000),
    o("odeme", "2026-10-20", id="O3", cari="T1", yol="havale", banka="B1", tutar=500000, gider_odemesi=True, gider_adi="Nakliye ve Kargo"),
    o("alis_faturasi", "2026-11-01", id="A1", cari="T1", fatura_turu="gider", gider_turu="satis", M=100000, K=0),
    o("odeme", "2026-11-10", id="OM", cari="C1", yol="havale", banka="B1", tutar=100000, gider_odemesi=True, gider_adi="Kira"),
    o("odeme", "2026-11-10", id="OE", cari="T1", yol="cek", evrak="VC1", banka="B1", tutar=100000, gider_odemesi=True, gider_adi="Kira"),
    o("odeme", "2026-11-10", id="OB", cari="T1", yol="havale", banka="B1", tutar=100000, fatura="A1", gider_odemesi=True, gider_adi="Kira"),
    o("odeme", "2026-11-20", id="OD", cari="D1", yol="havale", banka="B1", tutar=50000, gider_odemesi=True, gider_adi="Demirbaş"),
    R("ak1", "acik_kalemler", cari="D1", tarih="2026-12-02"), R("ak2", "acik_kalemler", cari="T2", tarih="2026-12-02"),
    R("g1", "gecikmis", cari="D1", tarih="2026-12-02"),
    MZ("mz", "2026-01-01", "2026-12-31"), GT("gt", "2026-01-01", "2026-12-31"),
], {"A": {
    # ortak örnek (G4): D1 açık borcu yok → A 0, K 9.000: B 770 / A 336|D1 9.000; ödeme B 336|D1 / A 102.B1 9.000 → 336|D1 0, kalem yok
    "mz/satirlar/336|D1/bakiye": 0, "ak1": [], "g1/gecikmis": 0,
    # S-PG-3: AY1 3.000 açık → A 3.000, K 9.000 → 320|T2 −3.000 − 9.000 + 12.000 = 0; alacak kapanır
    "mz/satirlar/320|T2/bakiye": 0, "ak2": [],
    # aynı gün Borç Yaz (borç tarafı — ödenecek değil) → A 0, K 5.000 (Nakliye ve Kargo → 760); 320|T1 +2.000 − 5.000 + 5.000 − 1.000 (A1 alış) = 1.000
    "mz/satirlar/320|T1/bakiye": 100000,
    # gider hesapları: 770 Kira 9.000 + 9.000; 760 5.000 + A1 1.000; 770.90 yok
    "mz/satirlar/770/bakiye": 1800000, "mz/satirlar/760/bakiye": 600000,
    # banka: −9.000 − 12.000 − 5.000 (RET'li ödemeler yazılmadı)
    "mz/satirlar/102.B1/bakiye": -2600000,
    # Gelir Tablosu (M3): Faaliyet Giderleri (E) 760 6.000 + 770 18.000 + Alacak Yaz AY1'in 770.90'ı 3.000 = 27.000; Borç Yaz BY1 602.90 2.000 gelir → dönem net 25.000 zarar
    # (ELLE HESAP DÜZELTMESİ, ilk koşudan sonra: ilk elle hesapta kâhinin MEVCUT Alacak Yaz → 770.90 / Borç Yaz → 602.90 kuralı unutulmuştu (24.000 / −24.000); Gider Ödemesi kuralı değişmedi)
    "gt/kalemler/E": 2700000, "gt/kalemler/DNK": -2500000,
    # RET: Müşteri (G9), çek (S-PG-4 = A), faturaya bağlı (G9), listede olmayan tür (S-PG-1 = A)
    "redler": ["GIDER_ODEMESI_MUSTERI", "GIDER_ODEMESI_EVRAK", "GIDER_ODEMESI_BAGLI", "GIDER_TURU_YOK"],
}}, aciklama="Bakım 15 İ15-1 (Gider Ödemesi — YAPIM AŞAMASI): ortak örnek, S-PG-3 otomatik bölme, aynı gün Borç Yaz karşılığa dokunmaz, 760; RET'ler.")

# ------------------------------------------------------------------------------------------------ GP02 — Gider Ödemesi: geriye tarihli alış, düzeltme, sil / geri yükle, işaret kaldırma, kilit
S("gp02-b15-gider-odemesi-duzelt-sil-kilit", ["S-PG-8", "G5", "G6", "G11", "M1", "M4", "R-04"], [
    o("alacak_yaz", "2026-10-01", id="AY1", cari="T2", tutar=300000),
    o("odeme", "2026-10-16", id="O1", cari="D1", yol="havale", banka="B1", tutar=900000, gider_odemesi=True, gider_adi="Kira"),
    o("alis_faturasi", "2026-10-10", id="A2", cari="D1", fatura_turu="gider", gider_turu="genel", M=150000, K=0),
    o("odeme", "2026-10-16", id="O2", cari="T2", yol="havale", banka="B1", tutar=1200000, gider_odemesi=True, gider_adi="Kira"),
    o("duzenle", kaynak="O2", degisiklik={"tutar": 1000000}),
    o("odeme", "2026-10-16", id="O3", cari="T1", yol="havale", banka="B1", tutar=900000, gider_odemesi=True, gider_adi="Reklam ve Pazarlama"),
    MZ("mz0", "2026-01-01", "2026-12-31"),
    o("sil", kaynak="O3"),
    MZ("mz1", "2026-01-01", "2026-12-31"),
    o("geri_yukle", kaynak="O3"),
    o("duzenle", kaynak="O3", degisiklik={"gider_odemesi": False}),
    o("donem_kilitle", tarih="2026-10-31"),
    o("sil", kaynak="O2"),
    o("duzenle", kaynak="O2", degisiklik={"tutar": 800000}),
    o("odeme", "2026-10-25", id="O4", cari="D1", yol="havale", banka="B1", tutar=10000, gider_odemesi=True, gider_adi="Kira"),
    MZ("mz", "2026-01-01", "2026-12-31"),
], {"A": {
    # mz0: O3 760 9.000 → 320|T1 0
    "mz0/satirlar/760/bakiye": 900000, "mz0/satirlar/320|T1/bakiye": 0,
    # sil: çift birlikte yok → 760 0, banka geri
    "mz1/satirlar/760/bakiye": 0, "mz1/satirlar/320|T1/bakiye": 0, "mz1/satirlar/102.B1/bakiye": -1900000,
    # geri yükle → çift döner; sonra işaret kaldırıldı → karşılık yok, ödeme bağsız 9.000 (avans) → 320|T1 +9.000, 760 0
    "mz/satirlar/320|T1/bakiye": 900000, "mz/satirlar/760/bakiye": 0,
    # D1: ödemeden SONRA girilen, ödemeden önceye tarihli alış (10.10): A kayıtta sabit (0) → karşılık 9.000 kalır, fatura açık 1.500 → 336|D1 −1.500
    "mz/satirlar/336|D1/bakiye": -150000,
    # S-PG-8: O2 12.000 → 10.000; A 3.000 sabit → K 7.000 → 320|T2 −3.000 − 7.000 + 10.000 = 0
    "mz/satirlar/320|T2/bakiye": 0,
    # 770: O1 9.000 + A2 1.500 + O2 7.000 = 17.500
    "mz/satirlar/770/bakiye": 1750000,
    # banka: −9.000 − 10.000 − 9.000
    "mz/satirlar/102.B1/bakiye": -2800000,
    # kilit 31.10 (G11 / M4): kilitli dönemdeki çift silinemez / düzeltilemez; kilitli döneme işaretli ödeme yazılmaz
    "redler": ["KILITLI_DONEM", "KILITLI_DONEM", "KILITLI_DONEM"],
}}, aciklama="Bakım 15 İ15-1 (Gider Ödemesi — YAPIM AŞAMASI): ödemeden sonra girilen geriye tarihli alış, S-PG-8 düzeltme, sil / geri yükle, işaret kaldırma, Dönem Kilidi.")

# ------------------------------------------------------------------------------------------------ GP03 — Gider Ödemesi: sonradan Karşılığını Yaz (S-PG-5 kilit, kısmen kapanmış, çek)
S("gp03-b15-karsiligini-yaz", ["S-PG-5", "S-PG-6", "G7", "M6", "M1"], [
    o("odeme", "2026-10-16", id="O1", cari="D1", yol="havale", banka="B1", tutar=900000),
    o("alis_faturasi", "2026-11-01", id="A3", cari="T2", fatura_turu="gider", gider_turu="genel", M=400000, K=0),
    o("odeme", "2026-11-10", id="O2", cari="T2", yol="havale", banka="B1", tutar=900000),
    o("odeme", "2026-11-10", id="O3", cari="T1", yol="cek", evrak="VC1", banka="B1", tutar=200000),
    o("donem_kilitle", tarih="2026-10-31"),
    o("karsiligini_yaz", ad="ky1", odemeler=["O1"]),
    o("donem_kilidi_ac"),
    o("karsiligini_yaz", ad="ky2", odemeler=["O1"], gider_adi="Kira"),
    o("karsiligini_yaz", ad="ky3", odemeler=["O2", "O3"]),
    R("ak1", "acik_kalemler", cari="D1", tarih="2026-12-02"),
    MZ("mz", "2026-01-01", "2026-12-31"),
], {"A": {
    # S-PG-5: kilit 31.10 → O1 (16.10) yazılamaz, nedeni dönem kilitli; sayılar değişmez
    "ky1": {"yazilan": [], "yazilamayan": [{"odeme": "O1", "kod": "DONEM_KILITLI"}]},
    # kilit kalkınca: 16.10 tarihli karşılık 9.000 (Kira → 770) → 336|D1 0, kalem yok
    "ky2": {"yazilan": ["O1"], "yazilamayan": []}, "ak1": [], "mz/satirlar/336|D1/bakiye": 0,
    # O2: alış 4.000 önce kapanmış → kalan avans 5.000 → karşılık 5.000 (tür yok → 770.90); O3 çekle ödeme → yazılamaz
    "ky3": {"yazilan": ["O2"], "yazilamayan": [{"odeme": "O3", "kod": "CEK_SENET"}]},
    "mz/satirlar/320|T2/bakiye": 0, "mz/satirlar/770.90/bakiye": 500000,
    # 770: karşılık O1 9.000 + A3 4.000; T1 çek ödemesi avans 2.000 (karşılıksız)
    "mz/satirlar/770/bakiye": 1300000, "mz/satirlar/320|T1/bakiye": 200000,
    # banka: −9.000 − 9.000 (Karşılığını Yaz bankaya dokunmaz)
    "mz/satirlar/102.B1/bakiye": -1800000, "redler": [],
}}, aciklama="Bakım 15 İ15-1 (c) / M6 (Gider Ödemesi — YAPIM AŞAMASI): sonradan Karşılığını Yaz — kilitli dönem yazılamaz, kilit kalkınca ödemenin tarihiyle; kalanı kadar; çekle ödeme yazılamaz.")

# ------------------------------------------------------------------------------------------------ GP04 — Gider Ödemesi: devir bilgi satırı (S-PG-9 = B) ve devirden sonra Karşılığını Yaz
S("gp04-b15-devir-bilgi", ["S-PG-9", "G10", "M5", "M2 (devir)"], [
    o("odeme", "2026-10-16", id="O1", cari="D1", yol="havale", banka="B1", tutar=900000),
    o("odeme", "2026-10-16", id="O2", cari="T2", yol="havale", banka="B1", tutar=900000, gider_odemesi=True, gider_adi="Kira"),
    o("devir", K="2026-12-31", ad="devir"),
    o("karsiligini_yaz", ad="ky", odemeler=["O1"]),
], {"A": {
    # ≤ K karşılığı girilmemiş avans (D1 O1 9.000) açık kalem olarak geçer, devir durmaz, bilgi satırı; O2 çifti arşivde (net 0, kalem taşımaz)
    "devir/bilgi": [{"kod": "KARSILIGI_GIRILMEMIS_AVANS", "cari": "D1", "odeme": "O1", "kalan": 900000}],
    "devir/yeni_acilis/336|D1": 900000,
    # devirden sonra arşiv yılı kalemi için Karşılığını Yaz yok
    "ky": {"yazilan": [], "yazilamayan": [{"odeme": "O1", "kod": "DEVIR_ONCESI"}]}, "redler": [],
}}, aciklama="Bakım 15 İ15-2 (Gider Ödemesi — YAPIM AŞAMASI): S-PG-9 = B — devir bilgi satırı (durmaz); devirden sonra arşiv yılı kalemine Karşılığını Yaz yok.")

# ------------------------------------------------------------------------------------------------ GP05 — Gider Ödemesi komşuları (kc35 öz test: yaşayan mutantlar B132c / B132g / B136b / B139b)
S("gp05-b15-gider-odemesi-komsular", ["G2", "G3", "S-PG-9", "S-SUR-1", "M5"], [
    o("odeme", "2026-11-01", id="O0", cari="T1", yol="havale", banka="B1", tutar=100000),                     # işaretsiz, bağsız → Verilen Avans 1.000
    o("odeme", "2026-11-05", id="O1", cari="T1", yol="havale", banka="B1", tutar=500000, gider_odemesi=True, gider_adi="Kira"),
    o("tahsilat", "2026-11-01", cari="D1", yol="havale", banka="B1", tutar=200000),                             # Diğer cariden alınan avans 2.000
    o("odeme", "2026-11-05", id="O2", cari="D1", yol="havale", banka="B1", tutar=500000, gider_odemesi=True, gider_adi="Kira"),
    o("satis_faturasi", "2026-10-01", id="F2", cari="C2", M=50000, K=0),
    o("tahsilat", "2026-11-05", id="P2", cari="C2", yol="pos", pos="POS1", tutar=50000, valor="2026-11-16", fatura="F2"),
    o("pos_iade", "2026-11-12", id="PI1", tahsilat="P2", cari="C2", tutar=30000),
    o("sil", kaynak="PI1"),
    o("pos_iade", "2026-11-13", id="PI2", tahsilat="P2", cari="C2", tutar=30000),   # silinen iade sayılmaz: 300 ≤ 500 → KABUL
    o("odeme", "2026-12-10", id="OC", cari="C3", yol="havale", banka="B1", tutar=100000),                     # Müşteri'ye bağsız ödeme (iade bedeli)
    R("ak1", "acik_kalemler", cari="T1", tarih="2026-12-02"),
    MZ("mz", "2026-01-01", "2026-12-31"),
    o("devir", K="2026-12-31", ad="devir"),
], {"A": {
    # G3: O1'in karşılığı (A 0 → K 5.000) kuyruğa girmez, O1'in CH kalemi 5.000 azalır → O0'ın avansı 1.000 AÇIK kalır (karşılık O0'ı kapatmaz); 320|T1 1.000 + 5.000 − 5.000 = 1.000
    "ak1": [{"k": "odeme:O0", "tur": "odeme", "kalan": 100000, "vade": "2026-11-01", "tarih": "2026-11-01"}],
    "mz/satirlar/320|T1/bakiye": 100000,
    # G2: A'ya alınan avans (tahsilat) girmez → A 0, K 5.000; 336|D1 −2.000 + 5.000 − 5.000 = −2.000; 770 Kira 5.000 + 5.000
    "mz/satirlar/336|D1/bakiye": -200000, "mz/satirlar/770/bakiye": 1000000,
    # S-SUR-1: silinen iade toplama girmez → PI2 kabul; F2 500 − 500 + 300 = 300 açık; 120|C2 300
    "mz/satirlar/120|C2/bakiye": 30000, "redler": [],
    # M5: bilgi satırı yalnız Tedarikçi / Diğer carinin karşılığı girilmemiş avansı — T1 O0 1.000 (D1'in açığı tahsilat; C3 Müşteri → yazılmaz)
    "devir/bilgi": [{"kod": "KARSILIGI_GIRILMEMIS_AVANS", "cari": "T1", "odeme": "O0", "kalan": 100000}],
}}, aciklama="Bakım 15 (kc35 öz test): Gider Ödemesi karşılığı başka avansı kapatmaz (G3), A'ya alınan avans girmez (G2), silinen POS iadesi sınıra girmez (S-SUR-1), devir bilgisi Müşteri'yi yazmaz (M5).")

# ------------------------------------------------------------------------------------------------ S157 — S-KLDK-1 = A: düzeltme fişi varken kilit fişin düzelttiği güne kadar geri alınabilir
S("s157-b15-kldk1-kilidi-ac-duzelttigi-gun", ["S-KLDK-1", "S-KD2-3", "S197", "KG-15", "N-16"], [
    o("evrak_acilis", "2026-01-01", evrak="CK1", evrak_turu="cek", yon="alinan", durum="portfoy", tutar=300000, cari="C1"),
    o("donem_kilitle", tarih="2026-03-31", kural="2.4.9"),
    o("kural_farki_duzelt", id="KF1"),                       # fiş 01.04.2026; düzelttiği gün 31.03.2026
    R("kf0", "kural_farki"),
    o("donem_kilitle", tarih="2026-06-30"),
    o("donem_kilidi_ac", tarih="2026-04-30"),                # KABUL (S-KLDK-1 = A) — fiş yerinde, ikinci fiş yok
    R("kf1", "kural_farki"),
    o("donem_kilidi_ac", tarih="2026-02-28"),                # RED: düzelttiği günün öncesi
    o("donem_kilidi_ac"),                                    # RED: tarihsiz (kaldırma)
    o("donem_kilidi_ac", tarih="2026-03-31"),                # KABUL: düzelttiği gün (dahil) — üç adımın 1.si
    o("fis_ters", fis="KF1", tarih="2026-04-01"),            # 2.si: fişin KENDİ tarihiyle
    R("kf2", "kural_farki"),
    o("donem_kilidi_ac", tarih="2026-02-28"),                # 3.sü: KABUL (etkin fiş yok)
    R("kf3", "kural_farki"),
    o("kural_farki_duzelt", id="KF2"),                       # fark o dönemde var → yeni fiş (01.03.2026)
    R("kf4", "kural_farki"),
], {"A": {
    "redler": ["KILIDI_AC_DUZELTME_FISI", "KILIDI_AC_DUZELTME_FISI"],
    # fiş etkinken kalan fark yok; ters kaydedilince fark yeniden açık (519 −3.000 / 602 +3.000 — s148a ile aynı fark); 28.02'ye inince 01.01 açılış çeki donmuş kalır → fark sürer
    "kf0": {}, "kf1": {}, "kf2": {"519": -300000, "602": 300000}, "kf3": {"519": -300000, "602": 300000}, "kf4": {},
}}, aciklama="Bakım 15 İ15-4: S-KLDK-1 = A — etkin düzeltme fişi varken ret yalnız düzelttiği günün öncesine; o güne kadar kabul; üç adımlı yol.")

# ------------------------------------------------------------------------------------------------ S158 — S-KLDK-2 = A: kilitten sonra kilitli dönemdeki faturaya bağlı iade kartı küçültmez
S("s158-b15-kldk2-kilitten-sonra-bagli-iade", ["S-KLDK-2", "S-T4-1", "karar (3)", "karar (4)", "S19"], [
    o("satis_faturasi", "2026-12-01", id="SKF", cari="C1", M=90000, K=0),
    o("taksit_karti", "2026-12-02", id="KS", cari="C1", kaynak="mevcut_borc", toplam=60000,
      taksitler=[{"vade": "2027-02-01", "tutar": 20000}, {"vade": "2027-03-01", "tutar": 20000}, {"vade": "2027-04-01", "tutar": 20000}]),
    o("tahsilat", "2026-12-10", cari="C1", yol="havale", banka="B1", tutar=30000),
    o("donem_kilitle", tarih="2026-12-31"),
    o("satis_faturasi", "2027-01-05", id="SKF2", cari="C1", M=30000, K=0),
    o("satis_iade_faturasi", "2027-01-10", id="SI", cari="C1", M=30000, K=0, asil_fatura="SKF"),
    R("g", "gecikmis", cari="C1", tarih="2027-01-15"), R("kt", "kartlar", cari="C1", tarih="2027-01-15"),
    MZ("mz", "2026-01-01", "2027-12-31"),
], {"A": {
    # kararın örneği: 10.12 tahsilatın kapanışı yerinde; iade 300 bağsız gibi en eski açık borca → SKF2 kapanır; gecikmiş 0; kart 600 / ödenen 0
    "g/gecikmis": 0,
    "kt": {"KS": {"kapali": False, "taksitler": [{"vade": "2027-02-01", "tutar": 20000, "kalan": 20000}, {"vade": "2027-03-01", "tutar": 20000, "kalan": 20000},
                                                 {"vade": "2027-04-01", "tutar": 20000, "kalan": 20000}]}},
    # 120|C1: 900 + 300 − 300 − 300 = 600
    "mz/satirlar/120|C1/bakiye": 60000, "redler": [],
}}, aciklama="Bakım 15 İ15-6: S-KLDK-2 = A — iade yazıldığı anda kilit varsa ve asıl fatura kilitli dönemde ise karar (4) küçülmesi yok; S-T4-1 çizgisi.")

# ------------------------------------------------------------------------------------------------ S162 — S-KLDK-2 = A + S19 A: iadeden SONRA kilit ileri alınırsa küçülme yok (yazılış kilidi); kilit KALDIRILIRSA EK-2B 28 ile kural kalkar → küçülme (başlık elle hesap düzeltmesinden sonra düzeltildi)
S("s162-b15-kldk2-kilit-sonra-kalkar", ["S-KLDK-2", "S19", "EK-2B 28", "karar (4)"], [
    o("satis_faturasi", "2026-12-01", id="SKF", cari="C1", M=90000, K=0),
    o("taksit_karti", "2026-12-02", id="KS", cari="C1", kaynak="mevcut_borc", toplam=60000,
      taksitler=[{"vade": "2027-02-01", "tutar": 20000}, {"vade": "2027-03-01", "tutar": 20000}, {"vade": "2027-04-01", "tutar": 20000}]),
    o("tahsilat", "2026-12-10", cari="C1", yol="havale", banka="B1", tutar=30000),
    o("donem_kilitle", tarih="2026-12-31"),
    o("satis_faturasi", "2027-01-05", id="SKF2", cari="C1", M=30000, K=0),
    o("satis_iade_faturasi", "2027-01-10", id="SI", cari="C1", M=30000, K=0, asil_fatura="SKF"),
    o("donem_kilitle", tarih="2027-01-31"),                  # kilit iadeden SONRA ileri alınır
    R("g1", "gecikmis", cari="C1", tarih="2027-01-15"), R("kt1", "kartlar", cari="C1", tarih="2027-01-15"),
    o("donem_kilidi_ac"),                                    # kilit kaldırılır
    R("g2", "gecikmis", cari="C1", tarih="2027-01-15"),
    MZ("mz", "2026-01-01", "2027-12-31"),
], {"A": {
    # (1) S19 A (KULLANICI — muhasebe kuyruğunun kilit ölçüsü bağın YAZILDIĞI an; sonradan ilerleyen kilit değiştirmez): etkin L = min(31.12, 31.01) = 31.12 → s158 ile AYNI: gecikmiş 0, kart küçülmez
    "g1/gecikmis": 0,
    "kt1": {"KS": {"kapali": False, "taksitler": [{"vade": "2027-02-01", "tutar": 20000, "kalan": 20000}, {"vade": "2027-03-01", "tutar": 20000, "kalan": 20000},
                                                  {"vade": "2027-04-01", "tutar": 20000, "kalan": 20000}]}},
    # (2) Y11 / EK-2B 28 (kâhinin MEVCUT kuralı): kilit kaldırılınca kural o dönem için kalkar → iade kilitsiz yazılmış gibi: karar (4) küçülmesi (S-KLDK-2'nin B ailesi) → SKF2 300 açık, vadesi 05.01 → gecikmiş 300
    # (ELLE HESAP DÜZELTMESİ, ilk koşudan sonra: ilk elle hesap EK-2B 28'i unutup kaldırmadan sonra da s158 sayılarını yazmıştı — kural değişmedi; cari kâhini bu durumda SUSAR — §47 Y35-13 (b))
    "g2/gecikmis": 30000,
    # bakiye iki durumda da 900 + 300 − 300 − 300 = 600
    "mz/satirlar/120|C1/bakiye": 60000, "redler": [],
}}, aciklama="Bakım 15 (kc35 öz test): S-KLDK-2 = A + S19 A — iadeden sonra kilit ileri alınınca küçülme yine yok; kilit kaldırılınca EK-2B 28 ile kural kalkar (küçülme). Cari kâhini kaldırmada SUS.")

# ------------------------------------------------------------------------------------------------ S159 — S-K3-1 = A: kilitten SONRA yazılmış Mahsup Et (kapanmış satış faturası)
S("s159-b15-sk31-mahsup-kilitten-sonra", ["S-K3-1", "S-T4-1", "karar (3)", "S19"], [
    o("satis_faturasi", "2026-11-01", id="MHF1", cari="C1", M=1000000, K=0),
    o("tahsilat", "2026-11-20", cari="C1", yol="havale", banka="B1", tutar=1000000),
    o("borc_yaz", "2026-12-05", id="BY", cari="C1", tutar=1000000, vade="2027-03-31"),
    o("donem_kilitle", tarih="2026-12-31"),
    o("satis_faturasi", "2027-01-05", id="MHF3", cari="C1", M=1000000, K=0),
    o("alis_faturasi", "2027-01-06", id="MHA", cari="C1", fatura_turu="gider", gider_turu="genel", M=1000000, K=0),
    o("mahsup", "2027-01-07", fatura1="MHF1", fatura2="MHA", tutar=1000000),
    R("af", "acik_faturalar", cari="C1", tarih="2027-01-15"), R("g", "gecikmis", cari="C1", tarih="2027-01-15"),
    MZ("mz", "2026-01-01", "2027-12-31"),
], {"A": {
    # bakım 21 — S-KSEML-1 = A + BAŞ MİMAR KARARI 04.12 (README İ21-7; ELLE; kararın kendi metni "s159'un sırası RET"): Mahsup Et 07.01'de girildiği anda MHF1 bağsız tahsilatla
    # kapalı → açık 0 < 10.000 → RET MAHSUP_ACIK_ASIMI. 15.01: fatura görünümünde MHA (alacak fatura) Borç'u (borç yazma, fatura değil) kapatır, MHF3'ü kapatamaz (karar (5)) →
    # Açık Faturalar MHF3 10.000 (vade 05.01). TYK: MHA S2 sırasıyla MHF3'ü (vade 05.01) kapatır, Borç (31.03) açık → gecikmiş 0. Ders 59: eski A (kabul + kesilen) af [] verir.
    # bakım 25 — karar (5) = A + S-KTAH-1 = A (README İ25-2; ELLE): MHA (alış) Borç Yaz'ı da kendiliğinden kapatmaz → Açık Faturalar'da MHA −10.000 da durur; TYK aynı → gecikmiş 0.
    # Eski satır: "af": [{"fatura": "MHF3", "kalan": 1000000, "vade": "2027-01-05", "tarih": "2027-01-05"}]. Ders 59: karşı yönü yalnız fatura sayan kod MHA'yı göstermez
    "af": [{"fatura": "MHF3", "kalan": 1000000, "vade": "2027-01-05", "tarih": "2027-01-05"}, {"fatura": "MHA", "kalan": -1000000, "vade": "2027-01-06", "tarih": "2027-01-06"}], "g/gecikmis": 0,
    # 120|C1: 10.000 − 10.000 + 10.000 + 10.000 − 10.000 (MHA) = 10.000
    "mz/satirlar/120|C1/bakiye": 1000000, "redler": ["MAHSUP_ACIK_ASIMI"],
}}, aciklama="Bakım 15 İ15-7 verisi; bakım 21 S-KSEML-1 = A: bağsız tahsilatla ÖNCEDEN kapanmış faturaya sonradan girilen Mahsup Et RET.")

# ------------------------------------------------------------------------------------------------ S160 — S-K3-2 = A: geri alınmamış eski kilit günü bağın sınırında (bağ 31.03 kilidinden sonra yazıldı)
S("s160-b15-sk32-geri-alinmamis-kilit", ["S-K3-2", "S-T4-1", "karar (3)", "S19"], [
    o("satis_faturasi", "2026-03-01", id="TF", cari="C1", M=35040, K=0),
    o("borc_yaz", "2026-03-05", id="TB", cari="C1", tutar=124540, vade="2027-02-19"),
    o("satis_iade_faturasi", "2026-03-10", id="TI", cari="C1", M=17520, K=0, asil_fatura="TF"),
    o("tahsilat", "2026-03-15", cari="C1", yol="havale", banka="B1", tutar=17520),
    o("satis_faturasi", "2026-03-22", id="TF2", cari="C1", M=40800, K=0),
    o("donem_kilitle", tarih="2026-03-31"),
    o("tahsilat", "2026-05-15", cari="C1", yol="havale", banka="B1", tutar=12800, fatura="TF"),
    o("donem_kilitle", tarih="2026-12-31"),
    o("donem_kilidi_ac", tarih="2026-06-30"),
    R("af", "acik_faturalar", cari="C1", tarih="2027-01-15"), R("g", "gecikmis", cari="C1", tarih="2027-01-15"),
    MZ("mz", "2026-01-01", "2027-12-31"),
], {"A": {
    # (bakım 15, yazılış kilidi) 31.03'te TF kapalı (15.03 bağsız) → 15.05 bağının 128'i bağsız gibi en eski vadeye: TF2 (22.03) → 280.
    # bakım 21 — kb2-6 = B + BAŞ MİMAR KARARI 12.12 (README İ21-6; ELLE): 15.05 Kapatılacak Fatura bağı GÜNCEL kilitle — bakış anında kilit 30.06 (31.12'den geri alındı); 30.06
    # bağın gününü (15.05) de kapsar → bağ kilitli dönemin içinde, karar (2): bağ TF'nin 15.03 bağsız kapanışından 128'ini geri alır; 15.03 tahsilatının serbest kalan 128'i KENDİ
    # gününde (15.03) açık borca: TF2 henüz yok (22.03) → Borç TB (05.03); TF2 408 tam açık (vade 22.03) → Açık Faturalar ve gecikmiş 408. Bakiye aynı. KULLANICIYA SORULMALI
    # (teyit): bakım 15'in S-K3-2 = A beklentisi (280) bu sınıfta değişti. Ders 59: yazılış kilidinde kalan kod 280 verir.
    "af": [{"fatura": "TF2", "kalan": 40800, "vade": "2026-03-22", "tarih": "2026-03-22"}], "g/gecikmis": 40800,
    "mz/satirlar/120|C1/bakiye": 152540, "redler": [],
}}, aciklama="Bakım 15 İ15-8 verisi; bakım 21 kb2-6 = B: Kapatılacak Fatura bağı GÜNCEL kilitle (30.06 bağın gününü kapsar → karar (2)); S-K3-2 = A'nın 280'i 408 olur.")

# ------------------------------------------------------------------------------------------------ S161 — S-SUR-1 = B: aşan POS iadesi RET
S("s161-b15-pos-iade-asimi", ["S-SUR-1", "D-04", "İ15-9"], [
    o("satis_faturasi", "2026-10-01", id="F1", cari="C1", M=50000, K=0),
    o("tahsilat", "2026-11-05", id="P1", cari="C1", yol="pos", pos="POS1", tutar=18900, valor="2026-11-16", fatura="F1"),
    o("pos_iade", "2026-11-12", tahsilat="P1", cari="C1", tutar=1000),
    o("pos_iade", "2026-11-13", tahsilat="P1", cari="C1", tutar=18000),     # 1.000 + 18.000 > 18.900 → RED
    R("g", "gecikmis", cari="C1", tarih="2026-11-20"), MZ("mz", "2026-01-01", "2026-12-31"),
], {"A": {
    # F1 500 − 189 + 10 = 321 açık, vadesi (belge günü) geçmiş
    "g/gecikmis": 32100, "mz/satirlar/120|C1/bakiye": 32100, "redler": ["POS_IADE_ASIMI"],
}}, aciklama="Bakım 15 İ15-9: S-SUR-1 = B — POS iadelerinin toplamı tahsilatı aşamaz (RED); öncekiler aynen.")


# ================================================================================================ KÂHİN BAKIMI 16 / K-D 4 (README İ16-1 … İ16-17; girdi docs/devir/2.5.2-DEVAM/kc36-kararlar.md)
# Beklenenler model koşulmadan ÖNCE ELLE yazıldı; her senaryoda ders 59 yanıtı ("hangi yanlış kod bu testi geçerdi?").

# ------------------------------------------------------------------------------------------------ S163 — S-D4A2-1 = A (1.1 (a)): kararın Kasım / Aralık / Ocak örneği
S("s163-b16-kdv-mahsupsuz-aralik-devir", ["S-D4A2-1", "S-D4A8-2", "V-01", "M8-4", "N-13"], [
    o("satis_faturasi", "2026-11-05", id="SK", cari="C1", M=100000, K=20000),
    o("alis_faturasi", "2026-11-06", id="AK", cari="T1", fatura_turu="gider", gider_turu="genel", M=50000, K=10000),
    o("kdv_mahsup", ay="2026-11"),
    o("satis_faturasi", "2026-12-05", id="SA", cari="C1", M=200000, K=40000),
    o("alis_faturasi", "2026-12-06", id="AA", cari="T1", fatura_turu="gider", gider_turu="genel", M=400000, K=80000),
    o("alis_faturasi", "2026-12-20", id="AO", cari="T1", fatura_turu="gider", gider_turu="genel", M=30000, K=6000, indirim_ayi="2027-01"),
    o("devir", K="2026-12-31", ad="devir0"),               # Aralık mahsupsuz → RET
    o("kdv_mahsup", ay="2026-12"),
    o("devir", K="2026-12-31", ad="devir"),
    o("satis_faturasi", "2027-01-10", id="SO", cari="C1", M=70000, K=14000),
    o("kdv_mahsup", ay="2027-01"),
    MZ("mz", "2027-01-01", "2027-01-31"),
], {"A": {
    # ELLE: Kasım H 20000, İ 10000 → 360 10000 (ödenecek). Aralık H 40000, İ 80000 (AO'nun 6000'i Ocak dönemli — Aralık'a girmez), D 0 → 190 40000 (400 devreden).
    # Ocak: H 14000, İ 6000 (AO), D 40000 → İ + D − H = 32000 → 190 32000 (320 sonraki döneme). 360 −10000 (Kasım, ödenmedi).
    "redler": ["DEVIR_KDV_MAHSUBU"], "redler/0/aylar": ["2026-12"],
    "devir/yeni_acilis/190": 40000, "devir/yeni_acilis/191": 6000, "devir/yeni_acilis/391": 0, "devir/yeni_acilis/360": -10000,
    "mz/satirlar/190/bakiye": 32000, "mz/satirlar/191/bakiye": 0, "mz/satirlar/391/bakiye": 0, "mz/satirlar/360/bakiye": -10000,
    # Ders 59 — hangi yanlış kod geçerdi: devri durdurmayan (eski) kod → ilk devir kabul → redler boş → kırmızı; ayı TARİHLE ölçen kod Aralık mahsubundan sonra da
    # AO'nun 6000'i (Aralık tarihli) yüzünden durdurur → ikinci devir RET → kırmızı; mahsup fişini saymayan kod da ikinci devirde durdurur → kırmızı; Aralık'ın 400'ünü
    # Ocak'a getirmeyen devir 190'ı 0 açar → mz 190 −8000 / 360 farklı → kırmızı.
}}, aciklama="Bakım 16 İ16-1: devredilen yılın mahsupsuz ayı (Aralık) devri durdurur; mahsuptan sonra devir, Ocak devreden 400 → sonraki döneme 320 (kararın örneği).")

# ------------------------------------------------------------------------------------------------ S164 — S-D4A8-2 = B (1.1 (b)): önceki yılın mahsupsuz ayı devri durdurmaz
S("s164-b16-kdv-onceki-yil-bilgi", ["S-D4A8-2", "M8-4", "N-13"], [
    o("satis_faturasi", "2025-03-10", id="S25", cari="C1", M=100000, K=20000),
    o("satis_faturasi", "2026-06-10", id="S26", cari="C1", M=50000, K=10000),
    o("kdv_mahsup", ay="2026-06"),
    o("devir", K="2026-12-31", ad="devir"),
], {"A": {
    # ELLE: 2026 ayları mahsuplu (Haziran H 10000 → 360 10000); 2025-03 mahsupsuz (391 20000, dönem 2025-03) → devir SÜRER, Devir Raporu bilgisi; bakiyeler aynen
    "redler": [], "devir/bilgi/0/kod": "ONCEKI_YIL_KDV_MAHSUBU_YAPILMAMIS", "devir/bilgi/0/aylar": ["2025-03"],
    "devir/yeni_acilis/391": -20000, "devir/yeni_acilis/360": -10000, "devir/yeni_acilis/120|C1": 180000,
    # Ders 59: önceki yıllar da durdursun (A) diyen kod → RET → kırmızı; bilgi satırı yazmayan kod → devir/bilgi yok → kırmızı; önceki yılın 391'ini düşüren
    # (sessizce mahsup eden) kod → yeni_acilis/391 0 → kırmızı.
}}, aciklama="Bakım 16 İ16-2: devredilen yıldan önceki yılın mahsupsuz ayı devri durdurmaz; Devir Raporu'nda bilgi, 391 dönem etiketiyle yeni yıla.")

# ------------------------------------------------------------------------------------------------ S165 — S-D4A11-1 = A (1.1 (c)): Sırayla Mahsup Et (dil eki §4 (a))
S("s165-b16-kdv-sirayla-mahsup", ["S-D4A11-1", "S-D4A8-2", "V-01"], [
    o("alis_faturasi", "2026-03-10", id="AM", cari="T1", fatura_turu="gider", gider_turu="genel", M=50000, K=10000),
    o("satis_faturasi", "2026-05-10", id="SM", cari="C1", M=100000, K=20000),
    o("devir", K="2026-12-31", ad="devir0"),               # Mart ve Mayıs mahsupsuz → RET
    o("kdv_sirayla_mahsup", bugun="2027-01-15"),
    o("devir", K="2026-12-31", ad="devir"),
    o("kdv_sirayla_mahsup", bugun="2027-01-20"),           # 2026 devredildi → RET
    MZ("mz_mart", "2026-03-01", "2026-03-31", dosya="arsiv"),
], {"A": {
    # ELLE: en eskiden — Mart (31.03 fişi): H 0, İ 10000, D 0 → 190 10000; Mayıs (31.05 fişi): H 20000, İ 0, D 10000 → İ + D − H = −10000 → A 190 10000, A 360 10000
    "redler": ["DEVIR_KDV_MAHSUBU", "KDV_SIRAYLA_YIL_DEVREDILDI"], "redler/0/aylar": ["2026-03", "2026-05"],
    "devir/yeni_acilis/360": -10000, "devir/yeni_acilis/190": 0, "devir/yeni_acilis/191": 0, "devir/yeni_acilis/391": 0,
    "mz_mart/satirlar/190/bakiye": 10000, "mz_mart/satirlar/191/bakiye": 0,
    # Ders 59: ters sırayla (Mayıs önce) → Mayıs 360 20000, Mart 190 10000 → yeni_acilis/360 −20000 → kırmızı; TEK fişle (iki ay birden, Mayıs sonu) → Mart sonunda 191 10000,
    # 190 0 → mz_mart kırmızı; fişi bugünün tarihiyle (2027) yazan → ikinci devir de RET → kırmızı; devredilmiş yılda da çalışan düğme → ikinci RET yok → kırmızı.
}}, aciklama="Bakım 16 İ16-3: Sırayla Mahsup Et geçen yılın mahsupsuz aylarını en eskiden, her ayı kendi ay sonu fişiyle; yıl devredildiyse RET.")

# ------------------------------------------------------------------------------------------------ S166 — S-D4A4-1 / S-D4B1-1 = A (1.3): stok devri değeri kuruşu kuruşuna, K günü kart fiyatı
S("s166-b16-stok-deger-devir", ["S-D4A4-1", "S-D4B1-1", "KG-10", "N-01", "M5"], [
    o("kasa_acilis", "2026-01-01", tutar=100000),
    o("alis_faturasi", "2026-03-01", id="A1", cari="T1", fatura_turu="stok", M=100000, K=0, kalemler=[{"urun": "U1", "miktar": 300}]),
    o("stok_musteri_iadesi", "2026-04-01", urun="U2", miktar=7, tutar=7000, karsi="nakit"),   # yıl içinde açılış / alış yok → K değeri kart fiyatıyla
    o("devir", K="2026-12-31", ad="devir"),
    o("satis_faturasi", "2027-01-10", id="F1", cari="C1", M=10000, K=0, kalemler=[{"urun": "U1", "miktar": 1}]),
    R("dg", "degerleme", tarih="2027-01-31"),
], {"A": {
    # ELLE: U1 300 Adet / 1.000,00 → açılış değeri 100000 (birim 1000/3 yalnız gösterim); U2 7 × kart fiyatı 2500 = 17500 (kararın 100,00'ı yerine tanımdaki 25,00)
    "devir/acilis/stok/U1/miktar": "300", "devir/acilis/stok/U1/deger": 100000, "devir/acilis/stok/U2/miktar": "7", "devir/acilis/stok/U2/deger": 17500,
    "devir/arsiv_kapanis/153": 117500, "devir/yeni_acilis/153": 117500, "redler": [],
    # yeni yılda 1 Adet satış: 299 × 1000/3 = 99666,67 → 99667 (birimi 4 haneye yuvarlayan kod 299 × 333,33 = 99665,67 → 99666 verir)
    "dg/urunler/U1/miktar": "299", "dg/urunler/U1/deger": 99667, "dg/urunler/U2/deger": 17500,
    # Ders 59: miktar × yuvarlanmış birim fiyatla açan kod → 99999 → kırmızı; ürün başına iki satır (değer düzeltmesi) yazan kod toplamı tutturur ama yeni yılda U1'in
    # birimi 99999/300 + düzeltme ile 99667'yi ancak düzeltme miktarsız sayılırsa verir — dg/urunler ayırır; devir günü fiyatını kullanan kod bu tanımda (sabit fiyat)
    # AYIRT EDİLEMEZ (fiyat değiştiren olay dilde yok — 1.3 (c) SUS / DENENMEYEN).
}}, aciklama="Bakım 16 İ16-5: stok devri değeri kuruşu kuruşuna (300 Adet / 1.000,00); kart fiyatı tabanlı ürün K günü fiyatıyla.")

# ------------------------------------------------------------------------------------------------ S167 — S-D4A11-2 = A (1.5): bankaya geçmemiş POS satışı devirde iki satır
S("s167-b16-pos-devir-iki-satir", ["S-D4A11-2", "N-11", "KG-6", "D-01"], [
    o("satis_faturasi", "2026-12-30", id="F1", cari="C1", M=80000, K=0),
    o("tahsilat", "2026-12-30", id="P1", cari="C1", yol="pos", pos="POS1", tutar=80000, komisyon=2000, valor="2027-01-04"),
    o("devir", K="2026-12-31", ad="devir"),
    MZ("mz0", "2027-01-01", "2027-01-02"), MZ("mz1", "2027-01-01", "2027-01-31"),
], {"A": {
    # ELLE (KG-6 A — komisyon satışta): açılış B 108.POS1 80000 (brüt) / A 108.POS1 2000 (komisyonun tersi) / A 519 78000; 04.01 aktarım 78000 → 102.B1
    "devir/yeni_acilis/108.POS1": 78000, "redler": [],
    "mz0/satirlar/108.POS1/borc": 80000, "mz0/satirlar/108.POS1/alacak": 2000, "mz0/satirlar/108.POS1/bakiye": 78000,
    "mz1/satirlar/108.POS1/borc": 80000, "mz1/satirlar/108.POS1/alacak": 80000, "mz1/satirlar/108.POS1/bakiye": 0, "mz1/satirlar/102.B1/bakiye": 78000,
    # Ders 59: tek satır NET (B) → mz0 borç 78000 / alacak 0 → kırmızı; brüt tek satır (komisyonu düşmeyen) → bakiye 80000 → kırmızı; devri durduran eski kod → RET → kırmızı
}, "KG6=B": {
    # ELLE (komisyon aktarımda): tek satır brüt 80000; 04.01 aktarım 102.B1 78000 + 653 2000
    "devir/yeni_acilis/108.POS1": 80000, "redler": [],
    "mz0/satirlar/108.POS1/borc": 80000, "mz0/satirlar/108.POS1/alacak": 0, "mz0/satirlar/108.POS1/bakiye": 80000,
    "mz1/satirlar/108.POS1/bakiye": 0, "mz1/satirlar/102.B1/bakiye": 78000, "mz1/satirlar/653/bakiye": 2000,
}}, dallar=["KG6=B"], aciklama="Bakım 16 İ16-7: bankaya geçmemiş POS satışı — komisyon satışta ise brüt + ters komisyon iki satır (net 780); aktarımda ise tek satır brüt.")

# ------------------------------------------------------------------------------------------------ S168 — S-DKDV-1 = B (1.6): Açılış Eşleştirme'de 590 yılın kârının parçası
S("s168-b16-eslestirme-590-devir", ["S-DKDV-1", "M-11", "N-07", "N-13", "m4_m6"], [
    o("kasa_acilis", "2026-02-01", tutar=5000000),
    o("acilis_eslestir", tarih="2026-02-01", satirlar=[{"hesap": "500", "alacak": 4000000}, {"hesap": "590", "alacak": 1000000}]),
    o("satis_faturasi", "2026-05-10", id="F1", cari="C1", M=1237300, K=0),
    o("devir", K="2026-12-31", ad="devir"),
    GT("gt_arsiv", "2026-01-01", "2026-12-31", dosya="arsiv"), MZ("mz_arsiv", "2026-01-01", "2026-12-31", dosya="arsiv"),
], {"A": {
    # ELLE (kararın örneği): planın dönem sonucu 12.373,00; arşivde 590 = 10.000 + 12.373 = 22.373,00 (alacak); yeni yıla 22.373,00 geçmiş yıl kârı (590 açılışı)
    "redler": [], "gt_arsiv/kalemler/DNK": 1237300, "mz_arsiv/satirlar/590/bakiye": -2237300,
    "devir/kapanis/sonuc": 1237300, "devir/yeni_acilis/590": -2237300, "devir/yeni_acilis/500": -4000000,
    # Ders 59: A okuması (eşleştirmenin 590'ı önceki dönem kârı → 570) → yeni_acilis/590 −1237300 + 570 → kırmızı; eski m4_m6 (590 = yalnız N-07) → devir değişmezi
    # hata → test kırmızı; C (590 hedef olamaz) → eşleştirme RET → redler kırmızı.
}}, aciklama="Bakım 16 İ16-8: Açılış Eşleştirme'yle 590'a yazılan tutar yılın kârının parçası — arşiv 590 = 22.373,00, devir durmaz.")

# ------------------------------------------------------------------------------------------------ S169 — S-SONDA-K1 = A (1.7): Kural Farkı Düzeltme önerisi — fiş tamamen fazla (dil eki §4 (c))
S("s169-b16-kural-farki-fazla-fis", ["S-SONDA-K1", "KG-15", "N-16", "S-KD2-3"], [
    o("kasa_acilis", "2025-06-01", tutar=2230000),
    o("donem_kilitle", tarih="2025-12-31", kural="2.4.9"),     # göç kilidi: açılış 2.4.9'da 500, güncel kuralda 519
    R("kfo0", "kural_farki_onerisi"),
    o("kural_farki_duzelt"),
    R("kfo1", "kural_farki_onerisi"),
    o("donem_kilidi_ac", yedekten=True),                        # 2.5.1'in izin verdiği sıra: fiş → kilidi kaldır
    R("kfo2", "kural_farki_onerisi"),
    o("donem_kilitle", tarih="2025-12-31"),                     # → yeniden kilitle (güncel kural)
    R("kfo3", "kural_farki_onerisi"),
    o("fis_ters", fis="fis2"),                                   # kullanıcı önerinin dediğini yapar: fazla fişi Ters Kaydet (kimlik kurulum bilgisi)
    R("kfo4", "kural_farki_onerisi"), MZ("mz", "2025-01-01", "2026-12-31"),
], {"A": {
    # ELLE: fark (güncel − donmuş) 500 +2230000, 519 −2230000 → fiş önerisi; fişten sonra fark yok → öneri yok; kilit kalkınca ve güncel kuralla yeniden kilitlenince
    # fişin TAMAMI fazla → "fazla fiş" (yeni ters fiş DEĞİL)
    "kfo0/oneri": "yeni_fis", "kfo0/fark/500": 2230000, "kfo0/fark/519": -2230000,
    "kfo1/oneri": "yok", "kfo2/oneri": "fazla_fis", "kfo3/oneri": "fazla_fis", "redler": [],
    # Ters Kaydet'ten sonra öneri yok; defter güncel kuralla: 519 −2230000, 500 0 (fazla fişin Mutabakat bulgusu — değişmez kural_farki_yeni_kural — kapanır)
    "kfo4/oneri": "yok", "mz/satirlar/519/bakiye": -2230000, "mz/satirlar/500/bakiye": 0,
    # Ders 59: B (ikinci, ters yönlü fiş önerisi) → kfo3 "yeni_fis" (fark −2230000 / +2230000) → kırmızı; yalnız kilitliyken fazla diyen kod → kfo2 "yok" → kırmızı;
    # fişi hiç saymayan kod kfo1'de yine "yeni_fis" → kırmızı.
}}, aciklama="Bakım 16 İ16-9: etkin fişin tamamı fazlaysa öneri 'fazla fiş — Ters Kaydet' (kilitsizken de); 2.5.1 sırası fiş → kilidi kaldır → yeniden kilitle.")

# ------------------------------------------------------------------------------------------------ S170 — S-DKA611-1 = A (1.8 / 2.7) + S-SUR7-2 = A (2.6 (a)): Excel kartı × eski / yeni kurallı kilit
_S170_TK = [{"vade": "2026-07-15", "tutar": 60000}, {"vade": "2026-08-15", "tutar": 60000}, {"vade": "2026-09-15", "tutar": 60000}, {"vade": "2026-10-15", "tutar": 60000}]
for _kol, _ad, _kural in (("eski", "s170a-b16-excel-eski-kural-kilit", "2.4.9"), ("yeni", "s170b-b16-excel-yeni-kural-kilit", None)):
    _kl = {"kural": _kural} if _kural else {}
    S(_ad, ["S-DKA611-1", "S-SUR7-1", "S-SUR7-2", "KG-5", "EK-2B 28", "KD3-3"], [
        o("taksit_excel", "2026-06-15", id="TE1", cari="C1", toplam=240000, odenen=60000, yukleme_ani="2026-12-03T09:00:00+03:00", taksitler=_S170_TK),
        o("donem_kilitle", tarih="2026-11-30", **_kl),
        MZ("mz_k", "2026-01-01", "2026-11-30"), R("mod_k", "moduller", tarih="2026-11-30"),
        MZ("mz_y", "2026-01-01", "2026-12-03"), R("mod_y", "moduller", tarih="2026-12-03"),
        R("dt_haz", "donem_toplamlari", bas="2026-06-01", son="2026-06-30"), R("dt_ara", "donem_toplamlari", bas="2026-12-01", son="2026-12-31"),
    ], {"A": dict({
        # ELLE: 03.12'den sonra her iki kilitte 120|C1 = cari = 2400 − 600 = 1800; Tahsilat toplamı (önceden ödenen) YÜKLEME GÜNÜNDE (Aralık 600, Haziran 0)
        "mz_y/satirlar/120|C1/bakiye": 180000, "mod_y/cari|C1": 180000,
        "dt_haz/tahsilat": 0, "dt_ara/tahsilat": 60000, "dt_ara/excel_onceden_odenen": 60000, "redler": [],
    }, **({
        # eski (2.4.9) kurallı kilit: ödenen 600 defterde ve cari tarafta YÜKLEME GÜNÜNDE (03.12) → kilitli dönemin sonunda ikisi 2400 (2.5.1'deki gibi)
        "mz_k/satirlar/120|C1/bakiye": 240000, "mod_k/cari|C1": 240000,
    } if _kol == "eski" else {
        # yeni kurallı kilit: S-SUR7-1 = A — ödenen 600 Kayıt Tarihi'nde → kilitli dönemin sonunda ikisi 1800
        "mz_k/satirlar/120|C1/bakiye": 180000, "mod_k/cari|C1": 180000,
    }))},
      aciklama=f"Bakım 16 İ16-10 / İ16-16 ({_kol} kurallı kilit): Excel kartının ödeneni — eski kurallı kilitte yükleme gününde (defter + cari), yenide Kayıt Tarihi'nde; "
               "Tahsilat toplamı her durumda yükleme gününde.")
# Ders 59 (S170): her kartı Kayıt Tarihi'ne taşıyan kod (B) s170a'da mod_k 1800 → kırmızı; her kartı yükleme gününe koyan kod s170b'de mz_k / mod_k 2400 → kırmızı;
# Tahsilat toplamını Kayıt Tarihi'nde sayan kod dt_haz 60000 / dt_ara 0 → kırmızı; cariyi defterden ayrı (yeni düzende) bırakan kod s170a'da mod_k ≠ mz_k → kırmızı.

# ------------------------------------------------------------------------------------------------ S171 — S-YEN-1 = A (2.2): Devri Yenile — tahsilatın altına düşen kalem (kararın örneği)
S("s171-b16-yenile-tahsilat-cakismasi", ["S-YEN-1", "M9", "M2"], [
    o("satis_faturasi", "2026-12-10", id="F1", cari="C1", M=100000, K=0),
    o("devir", K="2026-12-31", ad="devir"),
    o("tahsilat", "2027-01-10", id="P1", cari="C1", yol="nakit", tutar=80000, fatura="F1"),
    o("devri_yenile", ad="yenile0", bugun="2027-02-10", duzeltmeler=[
        o("satis_iade_faturasi", "2026-12-20", id="I1", cari="C1", M=40000, K=0, asil_fatura="F1")]),
    MZ("mz0", "2027-01-01", "2027-02-28"),
    o("sil", kaynak="P1"),                                       # kullanıcı tahsilatın bağını düzeltir (sil + bağsız yeniden gir)
    o("tahsilat", "2027-01-10", id="P2", cari="C1", yol="nakit", tutar=80000),
    o("devri_yenile", ad="yenile", bugun="2027-02-10", duzeltmeler=[
        o("satis_iade_faturasi", "2026-12-20", id="I1", cari="C1", M=40000, K=0, asil_fatura="F1")]),
    MZ("mz1", "2027-01-01", "2027-02-28"), R("af", "acik_faturalar", cari="C1", tarih="2027-02-10"),
], {"A": {
    # ELLE: F1 1000 → I1 ile 600; 10.01 bağlı P1 800 > 600 → RET, çakışma (P1, 10.01, 800, F1, yeni 600); bakiye değişmez (1000 − 800 = 200)
    "redler": ["DEVIR_YENILE_CAKISMA"],
    "redler/0/cakismalar": [{"tahsilat": "P1", "tarih": "2027-01-10", "tutar": 80000, "kalem": "fatura:F1", "yeni_tutar": 60000}],
    "mz0/satirlar/120|C1/bakiye": 20000,
    # bağ düzeltildikten sonra kabul: K'de F1 600; P2 800 bağsız → F1 kapanır, 200 avans → bakiye −200, açık fatura yok
    "mz1/satirlar/120|C1/bakiye": -20000, "af": [],
    # Ders 59: B (kalem kapanır, artan avans) → ilk Yenile kabul → redler boş, mz0 −20000 → kırmızı; C / eski M9 (yalnız tamamen kapanan kalem durur) → kabul → kırmızı;
    # çakışma satırında eski tutarı (1000) yazan kod → cakismalar kırmızı.
}}, aciklama="Bakım 16 İ16-11: Devri Yenile, bağlı tahsilatın altına düşen kalemde DURUR (çakışma listesiyle); bağ düzeltilince kabul.")

# ------------------------------------------------------------------------------------------------ S172 — S-KS35-6 = A (2.3 (b)): Mahsup Et'in alış yönü — kararın örneği (devirsiz; devirlisi s137d)
S("s172-b16-mahsup-alis-yonu-kilit", ["S-KS35-6", "S-K3-1", "F-16", "karar (3)", "S2"], [
    o("satis_faturasi", "2026-12-05", id="S1", cari="C1", M=40000, K=0, vade="2026-12-20"),
    o("alis_faturasi", "2026-12-10", id="A1", cari="C1", fatura_turu="gider", gider_turu="genel", M=15000, K=0, vade="2027-03-31"),
    o("donem_kilitle", tarih="2026-12-31"),
    o("satis_faturasi", "2027-01-10", id="S2", cari="C1", M=30000, K=0, vade="2027-01-30"),
    R("g16", "gecikmis", cari="C1", tarih="2027-01-16"),
    o("mahsup", "2027-01-17", id="M1", fatura1="S2", fatura2="A1", tutar=15000),
    R("ak", "acik_kalemler", cari="C1", tarih="2027-02-01"), MZ("mz", "2026-01-01", "2027-02-01"),
    R("g20", "gecikmis", cari="C1", tarih="2027-01-20"), R("g01", "gecikmis", cari="C1", tarih="2027-02-01"),
], {"A": {
    # bakım 17 — S-DKD1-1 = A (KULLANICI; README İ17-1): gecikmiş artık SUSMAZ, avans (vade 17.01) girer. ELLE: 20.01 S1 25000 + avans 15000 = 40000 (S2 vadesi 30.01
    # gelmedi); 01.02 25000 + 15000 + 15000 = 55000 = bakiye (kullanıcının örneği "bakiye 550, gecikmiş 550"). Ders 59: avansı katmayan kod (önceki 400 okuması, B151)
    # g20 25000 / g01 40000 → kırmızı; avansın vadesini 01.02'den sonraya koyan kod g01 40000 → kırmızı; S2'yi vadesi gelmeden sayan kod g20 55000 → kırmızı.
    "g20/gecikmis": 40000, "g01/gecikmis": 55000,
    # ELLE (kararın örneği): 10.12 A1 150 bağsız S1'i kapatır (kilitli) → 16.01 gecikmiş S1 250 (S2 vadesi gelmedi). 17.01 Mahsup Et S2'yi 150 kapatır; A1'in kesilen 150'si
    # bağsız ödeme gibi → açık ödenecek yok → Verilen Avans 150 (tarih 17.01). 01.02: S1 250, avans 150, S2 150; bakiye 550. Gecikmiş SUSAR (İKİ OKUMA: 550 / 400).
    "g16/gecikmis": 25000,
    "ak/0/k": "fatura:S1", "ak/0/kalan": 25000, "ak/1/k": "mahsup:M1", "ak/1/kalan": 15000, "ak/1/vade": "2027-01-17", "ak/2/k": "fatura:S2", "ak/2/kalan": 15000,
    "mz/satirlar/120|C1/bakiye": 55000, "redler": [],
    # Ders 59: B (karar (3) — alış yönünde kesilen yok) → S2 30000 açık, avans yok → kırmızı; kesileni alacak yönlü sayan kod → S1 100 → kırmızı.
}}, aciklama="Bakım 16 İ16-13: S-K3-1'in alış yönü — kilitte kapanmış alışın Mahsup Et'teki kesilen kısmı bağsız ödeme gibi (Verilen Avans); gecikmiş avansı içerir (bakım 17, S-DKD1-1 = A).")

# ------------------------------------------------------------------------------------------------ S173 — S-KS35-2 = A (2.3 (a)): taksitli faturanın KENDİ kartı kilitten sonraki iadeyle küçülmez
S("s173-b16-taksitli-fatura-iadesi-kilit", ["S-KS35-2", "S-KLDK-2", "karar (4)", "S19"], [
    o("satis_faturasi", "2026-12-01", id="F1", cari="C1", M=90000, K=0),
    o("taksit_karti", "2026-12-01", id="KF", cari="C1", kaynak="fatura", fatura="F1", toplam=90000,
      taksitler=[{"vade": "2027-02-01", "tutar": 30000}, {"vade": "2027-03-01", "tutar": 30000}, {"vade": "2027-04-01", "tutar": 30000}]),
    o("tahsilat", "2026-12-10", cari="C1", yol="havale", banka="B1", tutar=30000),
    o("donem_kilitle", tarih="2026-12-31"),
    o("satis_iade_faturasi", "2027-01-10", id="I1", cari="C1", M=30000, K=0, asil_fatura="F1"),
    R("kt", "kartlar", cari="C1", tarih="2027-01-15"), MZ("mz", "2026-01-01", "2027-12-31"),
], {"A": {
    # ELLE (kararın örneği): 10.12 tahsilat 300 → taksit 1; iade (kilitten sonra, fatura kilitli) kartı küçültmez, en eski açık taksiti (2) kapatır → taksit 3 300 açık
    "kt": {"KF": {"kapali": False, "taksitler": [{"vade": "2027-02-01", "tutar": 30000, "kalan": 0}, {"vade": "2027-03-01", "tutar": 30000, "kalan": 0},
                                                 {"vade": "2027-04-01", "tutar": 30000, "kalan": 30000}]}},
    "mz/satirlar/120|C1/bakiye": 30000, "redler": [],
    # Ders 59: B (kendi kartı istisna, küçülür) → kart 600, açık taksit vadesi 01.03 → kırmızı; iadeyi en geç taksite koyan kod → taksit 2 açık → kırmızı.
}}, aciklama="Bakım 16 İ16-12: kilitten sonra yazılan iade, kilitli dönemdeki taksitli faturanın kendi kartını küçültmez (kart 900, taksit 3 açık).")


# ================================================================================================ kâhin bakımı 17 / K-D 5 (2.5.2; README "Kâhin bakımı 17 / K-D 5", İ17-1 … İ17-13)
# Beklenenler ELLE (bu senaryolar model koşulmadan ÖNCE yazıldı); hesap yorumda; her senaryoda "Ders 59 — hangi yanlış kod geçerdi?" yanıtı.
# Girdi: docs/devir/2.5.2-DEVAM/kc37-kararlar.md (S-K4B3-2 = B, S-K4B4-1 = A, S-D4A14-1 = C, S-D4A14-2 = B, S-D4A14-3 = A, S-D4A14-4 = A, S-DKD1-1 = A, S-DKK4A-1 = A …).
# 1.1 (S-DKD1-1 = A) s172 / s137d'ye eklendi (yukarıda).

# ------------------------------------------------------------------------------------------------ S174 — İ17-2 (1.2 (a)): devirden önce kilitsiz yazılmış iade, arşivdeki faturanın kartını küçültür (devirli = devirsiz)
_TK3 = [{"vade": "2027-02-01", "tutar": 30000}, {"vade": "2027-03-01", "tutar": 30000}, {"vade": "2027-04-01", "tutar": 30000}]
_S174 = [
    o("satis_faturasi", "2026-12-01", id="F1", cari="C1", M=90000, K=0),
    o("taksit_karti", "2026-12-01", id="KF", cari="C1", kaynak="fatura", fatura="F1", toplam=90000, taksitler=_TK3),
    o("tahsilat", "2026-12-10", cari="C1", yol="havale", banka="B1", tutar=30000, taksit_karti="KF"),
    o("satis_faturasi", "2026-12-20", id="F2", cari="C1", M=20000, K=0, vade="2027-01-05"),
    o("satis_iade_faturasi", "2027-01-03", id="I1", cari="C1", M=30000, K=0, asil_fatura="F1"),     # kilit YOKKEN yazıldı
    o("tahsilat", "2027-01-04", cari="C1", yol="havale", banka="B1", tutar=5000),                     # bağsız
]
_R174 = [R("g20", "gecikmis", cari="C1", tarih="2027-01-20"), R("g05", "gecikmis", cari="C1", tarih="2027-03-05"),
         R("ak", "acik_kalemler", cari="C1", tarih="2027-03-05"), MZ("mz", "2027-01-01", "2027-01-31")]
# ELLE: 10.12 tahsilat 300 KF'nin 1. taksitini (01.02) kapatır. 03.01 I1 300 (asıl F1 kartça tüketilmiş, açık kısmı yok) kilitsiz → kart küçülür, vadesi en önce gelen
# açık taksitten (R4): 01.03 taksiti düşer. 04.01 bağsız 50 → vadesi önce gelen açık kalem (W11): F2 (05.01) → F2 150 açık. Açık: F2 15000 (vade 05.01), taksit 01.04 30000.
# 20.01 gecikmiş: F2 15000 (taksit 01.04 gelmedi); 05.03: yine 15000 (01.03 taksiti küçüldü). Bakiye 900 + 200 − 300 − 300 − 50 = 450.
_E174 = {"g20/gecikmis": 15000, "g05/gecikmis": 15000, "ak/0/k": "fatura:F2", "ak/0/kalan": 15000, "ak/1/kalan": 30000, "ak/1/vade": "2027-04-01",
         "mz/satirlar/120|C1/bakiye": 45000, "redler": []}
# Ders 59: devirli dosyada küçültmeyen kod (B153 — iade arşivdeki karta ulaşamaz, bağsız alacak gibi en önce vadeli F2'yi 200 kapatır, 100'ü 01.03 taksitine) → 04.01 50
# 01.03'e → 20.01 gecikmiş 0, 05.03'te 01.03 taksiti 50 + … → g20 kırmızı, ak/0/k kırmızı; küçültmeyi en geç taksitten yapan kod → ak/1/vade 2027-03-01 → kırmızı; ölçüyü
# devrin K kilidinden okuyan kod (B152) → küçültmez → aynı kırmızılar. AYIRAMADIĞI: kart taksit listesinin devirli dosyadaki biçimi (kartlar raporu karşılaştırılmaz).
S("s174a-b17-kilitsiz-iade-devirli", ["S-K4B3-2", "R4", "W11", "S24", "EK-1 M2"],
  _S174 + [o("devir", K="2026-12-31", bugun="2027-01-10", ad="devir")] + _R174, {"A": dict(_E174)},
  aciklama="Bakım 17 İ17-2: K'den sonra, devirden ÖNCE kilitsiz yazılmış iade, arşivdeki faturanın kartını küçültür — devirli = devirsiz.")
S("s174b-b17-kilitsiz-iade-devirsiz", ["S-K4B3-2", "R4", "W11"], _S174 + _R174, {"A": dict(_E174, **{
    # devirsiz: kart görünümü (01.03 taksiti küçüldü — listeden düşer)
    "kt": {"KF": {"kapali": False, "taksitler": [{"vade": "2027-02-01", "tutar": 30000, "kalan": 0}, {"vade": "2027-04-01", "tutar": 30000, "kalan": 30000}]}},
})}, aciklama="Bakım 17 İ17-2: s174a'nın devirsiz eşi — aynı sayılar.")
SENARYOLAR[-1]["olaylar"].append(R("kt", "kartlar", cari="C1", tarih="2027-01-20"))

# ------------------------------------------------------------------------------------------------ S175 — S-K4B4-1 = A (1.2 (b)): kilitsiz yazılan iade sonra kilitlenip Düzenlenir — ölçü İLK yazılış (kart küçük kalır)
S("s175-b17-kilitsiz-iade-kilit-duzenle", ["S-K4B4-1", "S-KLDK-2", "S19", "R4"], [
    o("satis_faturasi", "2026-12-01", id="F1", cari="C1", M=90000, K=0),
    o("taksit_karti", "2026-12-01", id="KF", cari="C1", kaynak="fatura", fatura="F1", toplam=90000, taksitler=_TK3),
    o("tahsilat", "2026-12-10", cari="C1", yol="havale", banka="B1", tutar=30000, taksit_karti="KF"),
    o("satis_iade_faturasi", "2027-01-03", id="I1", cari="C1", M=60000, K=0, asil_fatura="F1"),     # kilit YOKKEN
    o("donem_kilitle", tarih="2026-12-31"),
    o("duzenle", kaynak="I1", degisiklik={"tarih": "2027-01-04"}),                                   # kilitten SONRA Düzenle (tarih açık dönemde)
    R("kt", "kartlar", cari="C1", tarih="2027-01-20"), R("g", "gecikmis", cari="C1", tarih="2027-05-01"), MZ("mz", "2026-01-01", "2027-12-31"),
], {"A": {
    # ELLE (kararın örneği "kart 300, cari bakiye 0"): 10.12 300 → 1. taksit; iade 600 ilk yazılışında kilitsiz → kart 01.03 ve 01.04 taksitleriyle küçülür (R4) → kart 300
    # (ödenmiş); Düzenle ölçüyü değiştirmez (S-K4B4-1 = A). Bakiye 900 − 300 − 600 = 0; gecikmiş 0.
    "kt": {"KF": {"kapali": False, "taksitler": [{"vade": "2027-02-01", "tutar": 30000, "kalan": 0}]}},   # ELLE HESAP DÜZELTMESİ (ilk koşudan sonra): `kapali` Kartı Kapat / iptal işaretidir (README Y9), ödenmiş kart AÇIK görünür — taksit sayıları değişmedi
    "g/gecikmis": 0, "mz/satirlar/120|C1/bakiye": 0, "redler": [],
    # Ders 59: ölçüyü son düzenleme anından okuyan kod (B — B159) → kart 900, 2. ve 3. taksit iadeyle Ödendi → kt kırmızı (bakiye aynı — yalnız kt ayırır, kararın notu);
    # Düzenle'de küçültmeyi geri alıp kartı açık bırakan kod → kt'de kalan 30000'li taksit → kırmızı.
}}, aciklama="Bakım 17 (1.2 (b)): S-K4B4-1 = A — kilitsizken yazılıp kilitten sonra Düzenlenen iade kartı küçültmeye devam eder (kart 300, bakiye 0).")

# ------------------------------------------------------------------------------------------------ S176 — İ17-7 (1.5): açık (kapanmamış) iade devirde AYRI kalem olarak taşınır — alıştan ve satıştan iade
# bakım 20 (README İ20-9 (a); girdi 5.1 (a) — senaryo hijyeni, konu numara DEĞİL): alıştan iade belgesi satış belgeleriyle AYNI numara serisinden numaralanır ("NUMARA" sıra-tarih
# kuralı — serideki sonraki belge öncekinden eski tarihli olamaz); eski sırada AI (05.12) S1'den (10.11) ÖNCE yazılıyordu. Satış tarafı öne alındı (S1 10.11 → SI 05.12 → AI 05.12);
# iki taraf ayrı cari ve ayrı belge — beklenenler DEĞİŞMEZ
_S176 = [
    o("satis_faturasi", "2026-11-10", id="S1", cari="C2", M=50000, K=0),
    o("tahsilat", "2026-11-20", cari="C2", yol="havale", banka="B1", tutar=50000, fatura="S1"),
    o("satis_iade_faturasi", "2026-12-05", id="SI", cari="C2", M=12000, K=0, asil_fatura="S1"),
    o("alis_faturasi", "2026-11-10", id="A1", cari="T1", fatura_turu="gider", gider_turu="genel", M=50000, K=0),
    o("odeme", "2026-11-20", cari="T1", yol="havale", banka="B1", tutar=50000, fatura="A1"),
    o("alis_iade_faturasi", "2026-12-05", id="AI", cari="T1", fatura_turu="gider", M=12000, K=0, asil_fatura="A1"),
]
_S176b = [o("tahsilat", "2027-01-10", cari="T1", yol="havale", banka="B1", tutar=5000), o("odeme", "2027-01-10", cari="C2", yol="havale", banka="B1", tutar=4000)]
_R176 = [R("akT", "acik_kalemler", cari="T1", tarih="2027-01-20"), R("akC", "acik_kalemler", cari="C2", tarih="2027-01-20"),
         R("gT", "gecikmis", cari="T1", tarih="2027-01-20"), R("gC", "gecikmis", cari="C2", tarih="2027-01-20"), MZ("mz", "2027-01-01", "2027-01-31")]
# ELLE: A1 500 ödendi; AI 120 (asıl kapalı) → T1 bize 120 borçlu (borç yönlü açık kalem, vade = belge tarihi 05.12). S1 500 tahsil edildi; SI 120 → C2'ye 120 borçluyuz
# (alacak yönlü açık kalem). 10.01: T1'den 50 tahsilat → AI 70; C2'ye 40 ödeme → SI −80. Gecikmiş: T1 7000 (vade 05.12 < 20.01), C2 0. 320|T1 +7000, 120|C2 −8000.
_E176 = {"akT/0/k": "iade:AI", "akT/0/kalan": 7000, "akC/0/k": "iade:SI", "akC/0/kalan": -8000, "gT/gecikmis": 7000, "gC/gecikmis": 0,
         "mz/satirlar/320|T1/bakiye": 7000, "mz/satirlar/120|C2/bakiye": -8000, "redler": []}
# Ders 59: açık iadeyi devirde karşı kalemle tek "devir_net" satırına katan kod (B154 — bakım 16'ya kadar satıştan iadede böyleydi) → akC/0/k "devir_net:C2" → kırmızı;
# iadeyi devirde düşüren kod → akT / akC boş → kırmızı; alıştan iadeyi alacak yönlü sayan kod → gT 0 → kırmızı.
S("s176a-b17-acik-iade-devirli", ["S-D4A14-2", "EK-1 M2", "M2", "S24"], _S176 + [o("devir", K="2026-12-31", ad="devir")] + _S176b + _R176, {"A": dict(_E176)},
  aciklama="Bakım 17 İ17-7: K'de açık alıştan / satıştan iade devirde ayrı kalem (devirli = devirsiz).")
S("s176b-b17-acik-iade-devirsiz", ["S-D4A14-2", "M2"], _S176 + _S176b + _R176, {"A": dict(_E176)}, aciklama="Bakım 17 İ17-7: s176a'nın devirsiz eşi.")

# ------------------------------------------------------------------------------------------------ S177 — 1.7: ödenmiş kartın faturasına iade — kilitten önce / sonra, Düzenle ile (kart değişmez)
for _kol, _ad in (("i", "s177a-b17-odenmis-kart-iade-kilitten-sonra"), ("ii", "s177b-b17-odenmis-kart-iade-kilitten-once")):
    _ol = [o("satis_faturasi", "2026-12-01", id="F1", cari="C1", M=90000, K=0),
           o("taksit_karti", "2026-12-01", id="KF", cari="C1", kaynak="fatura", fatura="F1", toplam=90000, taksitler=_TK3),
           o("tahsilat", "2026-12-10", cari="C1", yol="havale", banka="B1", tutar=95000)]
    _iade = o("satis_iade_faturasi", "2027-01-10", id="I1", cari="C1", M=30000, K=0, asil_fatura="F1")
    _ol += ([o("donem_kilitle", tarih="2026-12-31"), _iade] if _kol == "i" else [_iade, o("donem_kilitle", tarih="2026-12-31")])
    _ol += [R("ak0", "acik_kalemler", cari="C1", tarih="2027-01-20"), o("duzenle", kaynak="I1", degisiklik={"M": 20000}),
            R("kt", "kartlar", cari="C1", tarih="2027-01-20"), R("ak", "acik_kalemler", cari="C1", tarih="2027-01-20"),
            R("g", "gecikmis", cari="C1", tarih="2027-05-01"), MZ("mz", "2026-01-01", "2027-12-31")]
    S(_ad, ["S-D4A14-1", "S-K4B4-1", "R4", "W11", "karar (4)"], _ol, {"A": {
        # ELLE: 10.12 bağsız 950 → kartın üç taksiti (900) kapanır, 50 avans (alacak yönlü, 10.12). İade 300 (asıl F1 kartça tüketilmiş ve ödenmiş): küçülecek açık
        # taksit yok → paralı iade gibi alacak yönlü kalem (R4 "aşarsa fazlası avans"; kilitli de kilitsiz de AYNI). Düzenle 300 → 200. Bakiye 900 − 950 − 200 = −250.
        "ak0/0/kalan": -5000, "ak0/1/k": "iade:I1", "ak0/1/kalan": -30000, "ak/0/kalan": -5000, "ak/1/k": "iade:I1", "ak/1/kalan": -20000,
        # ELLE HESAP DÜZELTMESİ (ilk koşudan sonra): `kapali` Kartı Kapat / iptal işaretidir (README Y9), ödenmiş kart AÇIK görünür — taksitler değişmedi
        "kt": {"KF": {"kapali": False, "taksitler": [{"vade": "2027-02-01", "tutar": 30000, "kalan": 0}, {"vade": "2027-03-01", "tutar": 30000, "kalan": 0},
                                                    {"vade": "2027-04-01", "tutar": 30000, "kalan": 0}]}},
        "g/gecikmis": 0, "mz/satirlar/120|C1/bakiye": -25000, "redler": [],
        # Ders 59: ödenmiş kartı iadeyle küçültüp ödeneni avansa çeviren kod → kt'de 600 / avans −35000 tek kalem → kırmızı; kilitli kolda (i) iadeyi en eski açık
        # taksite yazmaya çalışan kod → (taksit yok) iade kalemi kaybolur → ak0/1 kırmızı; Düzenle'yi yok sayan kod → ak/1/kalan −30000 → kırmızı.
    }}, aciklama=f"Bakım 17 (1.7 ({_kol})): ödenmiş kartın faturasına iade (kilitten {'sonra' if _kol == 'i' else 'önce'}), sonra Düzenle — kart değişmez, iade alacak yönlü kalem.")

# ------------------------------------------------------------------------------------------------ S178 — S-DKK4A-1 = A (2.1): Kural Farkı Düzeltme Fişi engelinde ADIM DİZİSİ — Devir ön denetimi ve Dönem Kilidi AYNI
_S178 = [o("kasa_acilis", "2026-06-01", tutar=2230000), o("donem_kilitle", tarih="2026-12-31", kural="2.4.9"), o("kural_farki_duzelt", id="FIS1")]
# ELLE: 2.4.9 kurallı kilit 31.12 iken yazılan düzeltme fişi ilk açık gün 01.01.2027 tarihlidir (K'nin yılına düşmüyor → devri durdurur).
S("s178a-b17-kf-adim-bir-kilit", ["S-DKK4A-1", "S-KS35-4", "DEVİR NEDEN DURDU"], _S178 + [
    o("devir", K="2026-12-31", bugun="2027-01-10", ad="devir0"), o("donem_kilidi_ac", tarih="2026-11-30")], {"A": {
    # Devir: fişi Ters Kaydet → kilidi K'den ÖNCEYE geri al → Kural Farkını Düzelt (fiş K'nin yılına) ; Kilidi Aç (30.11'e): Ters Kaydet → kilidi 30.11'e geri al.
    "redler": ["DEVIR_KURAL_FARKI_YENI_YIL", "KILIDI_AC_DUZELTME_FISI"],
    "redler/0/adimlar": [{"adim": "ters_kaydet", "fis": "FIS1", "tarih": "2027-01-01"}, {"adim": "kilidi_geri_al", "once": "2026-12-31"}, {"adim": "kural_farki_duzelt"}],
    "redler/1/adimlar": [{"adim": "ters_kaydet", "fis": "FIS1", "tarih": "2027-01-01"}, {"adim": "kilidi_geri_al", "tarih": "2026-11-30"}],
    # Ders 59: adım dizisi taşımayan devir reddi (B156) → redler/0/adimlar [] → kırmızı; Ters Kaydet'i atlayan dizi (B157) → kırmızı.
}}, aciklama="Bakım 17 İ17-10: tek kilit, tek fiş — devir ön denetimi ve Kilidi Aç reddi ADIM DİZİSİ taşır (ilk adım Ters Kaydet).")
S("s178b-b17-kf-adim-kilit-ileride", ["S-DKK4A-1", "S-KS35-4"], _S178 + [
    o("donem_kilitle", tarih="2027-01-02"), o("devir", K="2026-12-31", bugun="2027-01-10", ad="devir0"),
    o("donem_kilidi_ac", tarih="2026-11-30"), o("donem_kilidi_ac")], {"A": {
    # Kilit 02.01.2027 (fişin günü 01.01 kilitli) → Ters Kaydet'ten ÖNCE kilidi fişin düzelttiği güne (31.12) geri al; sonra hedefe göre.
    "redler": ["DEVIR_KURAL_FARKI_YENI_YIL", "KILIDI_AC_DUZELTME_FISI", "KILIDI_AC_DUZELTME_FISI"],
    "redler/0/adimlar": [{"adim": "kilidi_geri_al", "tarih": "2026-12-31"}, {"adim": "ters_kaydet", "fis": "FIS1", "tarih": "2027-01-01"},
                         {"adim": "kilidi_geri_al", "once": "2026-12-31"}, {"adim": "kural_farki_duzelt"}],
    "redler/1/adimlar": [{"adim": "kilidi_geri_al", "tarih": "2026-12-31"}, {"adim": "ters_kaydet", "fis": "FIS1", "tarih": "2027-01-01"},
                         {"adim": "kilidi_geri_al", "tarih": "2026-11-30"}],
    "redler/2/adimlar": [{"adim": "kilidi_geri_al", "tarih": "2026-12-31"}, {"adim": "ters_kaydet", "fis": "FIS1", "tarih": "2027-01-01"}, {"adim": "kilidi_kaldir"}],
    # Ders 59: önek adımı olmayan kod (B155 — kilit fişin gününü kapsarken önce Ters Kaydet der) → üç dizi kırmızı; devirde Kilidi Aç'tan ayrı dizi veren kod → 0 kırmızı.
}}, aciklama="Bakım 17 İ17-10: kilit fişin gününden ileride (02.01.2027) — her dizi önce kilidi geri alır.")
S("s178c-b17-kf-adim-251-duzeni", ["S-DKK4A-1", "S-KS35-4", "2.5.1"], [
    o("kasa_acilis", "2026-06-01", tutar=2230000), o("donem_kilitle", tarih="2026-11-30", kural="2.4.9"), o("kural_farki_duzelt", id="FIS1"),
    o("donem_kilitle", tarih="2027-01-02"), o("donem_kilidi_ac")], {"A": {
    # 2.5.1 düzeni: 2.4.9 kilidi 30.11 + fiş 01.12.2026, sonra kilit 02.01.2027 → Kilidi Kaldır: kilidi 30.11'e geri al → Ters Kaydet → Kilidi Kaldır.
    "redler": ["KILIDI_AC_DUZELTME_FISI"],
    "redler/0/adimlar": [{"adim": "kilidi_geri_al", "tarih": "2026-11-30"}, {"adim": "ters_kaydet", "fis": "FIS1", "tarih": "2026-12-01"}, {"adim": "kilidi_kaldir"}],
    # Ders 59: önek adımını fişin tarihine (01.12) koyan kod → "tarih" 2026-12-01 → kırmızı (fiş açık kalmalı: kilit fişin DÜZELTTİĞİ gün 30.11).
}}, aciklama="Bakım 17 İ17-10: 2.5.1 düzeni (2.4.9 kilidi + fiş 01.12.2026 + kilit 02.01.2027) — Kilidi Kaldır'ın adım dizisi.")
S("s178d-b17-kf-adim-dizisi-yurur", ["S-DKK4A-1", "S-KS35-4", "İ16-9"], _S178 + [
    o("donem_kilitle", tarih="2027-01-02"),
    o("donem_kilidi_ac", tarih="2026-12-31"), o("fis_ters", fis="FIS1"), o("donem_kilidi_ac", tarih="2026-12-30"), o("kural_farki_duzelt", id="FIS2"),
    o("devir", K="2026-12-31", bugun="2027-01-10", ad="devir"), R("kfo", "kural_farki_onerisi"), MZ("mz", "2027-01-01", "2027-01-31")], {"A": {
    # s178b'nin dizisi adım adım yürünür → devir kabul; düzeltme fişi K'nin yılında (bir kez); yeni yılda öneri yok; 100 = 2230000, 519 = −2230000, 500 = 0.
    "redler": [], "kfo/oneri": "yok", "mz/satirlar/100/bakiye": 2230000, "mz/satirlar/519/bakiye": -2230000, "mz/satirlar/500/bakiye": 0,
    "devir/yeni_acilis/100": 2230000, "devir/yeni_acilis/519": -2230000,
    # Ders 59: düzeltme fişini devirde iki kez sayan kod → 519 −4460000 → kırmızı; dizinin bir adımı eksik / yanlış sırada → red → redler kırmızı.
}}, aciklama="Bakım 17 İ17-10 / İ17-12: adım dizisi yürününce devir geçer; fiş bir kez sayılır.")

# ------------------------------------------------------------------------------------------------ S179 — İ17-13 (2.4 (iii)): devredilmiş dönemdeki POS tahsilatının yeni yılda iadesi — defter (iki dal)
# SENARYO DÜZELTMESİ (öz test, SenaryoHijyeni VUK sıra-tarih): F0 (15.12) F1'den (30.12) önce girilir — sayılar değişmez.
_S179 = [o("satis_faturasi", "2026-12-15", id="F0", cari="C1", M=10000, K=0, vade="2027-01-25"),
         o("satis_faturasi", "2026-12-30", id="F1", cari="C1", M=80000, K=0),
         o("tahsilat", "2026-12-30", id="P1", cari="C1", yol="pos", pos="POS1", tutar=80000, komisyon=2000, valor="2027-01-05", fatura="F1")]
_R179 = [MZ("mz0", "2027-01-01", "2027-01-04"), MZ("mz5", "2027-01-01", "2027-01-05"),
         o("pos_iade", "2027-01-08", id="PI1", cari="C1", tahsilat="P1", tutar=20000), MZ("mz", "2027-01-01", "2027-01-31"),
         # bakım 18 (README İ18-1): cari kalem raporları (bakım 17'de KD3-1 (a) ile susuyordu)
         R("af8", "acik_faturalar", cari="C1", tarih="2027-01-08"), R("g8", "gecikmis", cari="C1", tarih="2027-01-08"),
         R("af20", "acik_faturalar", cari="C1", tarih="2027-01-20"), R("ak20", "acik_kalemler", cari="C1", tarih="2027-01-20"),
         R("g20", "gecikmis", cari="C1", tarih="2027-01-20"), R("g26", "gecikmis", cari="C1", tarih="2027-01-26")]
# ELLE — A (KG-6 A, banka POS'u: komisyon satışta): 30.12 108 net 780 (653 20); 05.01 valör 108 → 102 780; 08.01 iade 200: 120|C1 borç 200, 102 alacak 200.
# 04.01: 108 78000, 102 0, 120|C1 10000; 05.01: 108 0, 102 78000; Ocak sonu: 102 58000, 108 0, 120|C1 100 + 200 = 30000.
# KG6=B (ödeme kuruluşu: komisyon aktarımda): 30.12 108 brüt 800; 05.01 102 780 + 653 20, 108 alacak 800 → 04.01: 108 80000; sonrası A ile aynı.
_E179 = {"mz0/satirlar/108.POS1/bakiye": 78000, "mz0/satirlar/120|C1/bakiye": 10000, "mz5/satirlar/108.POS1/bakiye": 0, "mz5/satirlar/102.B1/bakiye": 78000,
         "mz/satirlar/102.B1/bakiye": 58000, "mz/satirlar/108.POS1/bakiye": 0, "mz/satirlar/120|C1/bakiye": 30000}
_E179B = dict(_E179, **{"mz0/satirlar/108.POS1/bakiye": 80000})
# bakım 18 (README İ18-1; S-KC37-1 = B) — ELLE, cari kalemleri. DEVİRLİ (s179a; tahsilat P1 devredilmiş yılda, F1'e bağlı): F1'in kapanışı DEĞİŞMEZ (P1'in kalemi azalmaz);
# iade 200 AYRI borç kalemi `odeme:PI1`, vadesi iade günü 08.01. F0 100 (vade 25.01) açık. 08.01: Açık Faturalar yalnız F0; gecikmiş 0 (iade kaleminin vadesi 08.01 — "vade < gün" değil);
# 20.01: gecikmiş 200 (iade); 26.01: 200 + F0 100 = 300. Açık kalemler (vade sırası): iade 200 (08.01), F0 100 (25.01). Bakiye 300 = açık kalemler.
# KİLİTSİZ İKİZ (s179b; kilit yok, devir yok → KD3-1 AYNEN): P1'in kalemi 200 azalır, F1 200 KENDİ vadesiyle (30.12) açılır → 08.01 Açık Faturalar F1 200 (vade 30.12) + F0 100;
# gecikmiş 08.01'de 200 (F1, 30.12 < 08.01), 20.01'de 200, 26.01'de 300.
_F0 = {"fatura": "F0", "kalan": 10000, "vade": "2027-01-25", "tarih": "2026-12-15"}
_E179K = {"af8": [_F0], "g8/gecikmis": 0, "af20": [_F0], "g20/gecikmis": 20000, "g26/gecikmis": 30000,
          "g20/detay": [{"kalem": "odeme:PI1", "vade": "2027-01-08", "kalan": 20000}],
          "ak20": [{"k": "odeme:PI1", "tur": "odeme", "kalan": 20000, "vade": "2027-01-08", "tarih": "2027-01-08"},
                   {"k": "fatura:F0", "tur": "fatura", "kalan": 10000, "vade": "2027-01-25", "tarih": "2026-12-15"}]}
_F1A = {"fatura": "F1", "kalan": 20000, "vade": "2026-12-30", "tarih": "2026-12-30"}
_E179KS = {"af8": [_F1A, _F0], "g8/gecikmis": 20000, "af20": [_F1A, _F0], "g20/gecikmis": 20000, "g26/gecikmis": 30000}
# Ders 59 (bakım 18): faturayı yeniden açan kod (A okuması — B160) devirli dosyada af8 F1 200 + g8 200 verir → kırmızı; iade kaleminin vadesini asıl tahsilat günü (30.12)
# yazan kod (B161) g8 200 → kırmızı; kilitsiz ikizde de ayrı kalem yazan kod s179b af8'de F1'i göstermez → kırmızı.
# Ders 59: komisyonu iki kez yazan kod → 102 57800 / 76000 → kırmızı; ödeme kuruluşunu banka POS'u gibi yazan kod → B dalında mz0 108 78000 → kırmızı; iadeyi ters
# yazmayan (102'ye borç) kod → mz 102 98000 → kırmızı; bütün senaryoyu susturan eski KD3-1 (a) (B158) → senaryo hatası → kırmızı.
S("s179a-b17-pos-iade-devirli", ["S-D4A14-3", "KG-6", "KD3-1", "S24", "EK-1 M2"], _S179 + [o("devir", K="2026-12-31", bugun="2027-01-02", ad="devir")] + _R179,
  {"A": dict(_E179, **_E179K), "KG6=B": dict(_E179B, **_E179K)}, dallar=["KG6=B"],
  aciklama="Bakım 17 İ17-13 + bakım 18 İ18-1: devredilmiş dönemdeki POS tahsilatının yeni yılda iadesi — defter sayıları devirsizle aynı; iade ayrı borç kalemi (S-KC37-1 = B).")
S("s179b-b17-pos-iade-devirsiz", ["KG-6", "S-SUR-1"], _S179 + _R179, {"A": dict(_E179, **_E179KS), "KG6=B": dict(_E179B, **_E179KS)}, dallar=["KG6=B"],
  aciklama="Bakım 17 İ17-13: s179a'nın kilitsiz (devirsiz) ikizi — defter aynı; bakım 18: kilitsiz ikizde KD3-1 aynen (F1 kendi vadesiyle açılır).")

# ------------------------------------------------------------------------------------------------ S180 — İ17-5 (1.3 KS36-2 = A): bakiyesi 0 ama K öncesinde hareketi olan carinin türü yeni yılda değişmez (devirli = devirsiz)
_S180 = [o("borc_yaz", "2026-11-05", id="BY1", cari="C2", tutar=10000, aciklama="Hizmet"),
         o("tahsilat", "2026-11-20", cari="C2", yol="havale", banka="B1", tutar=10000)]
_S180b = [o("cari_tur_degistir", cari="C2", yeni_tur="tedarikci"), o("cari_tur_degistir", cari="D1", yeni_tur="musteri"),
          o("borc_yaz", "2027-02-01", cari="D1", tutar=5000, aciklama="Fark"), MZ("mz", "2027-01-01", "2027-02-28")]
# ELLE: C2 K'de bakiye 0 (açılış satırı YOK) ama 05.11 / 20.11 hareketleri K öncesinde → G-2 / KD21: türü değişmez → RET KILITLI_DONEM; D1'in K öncesi hareketi yok → kabul
# (336 → 120): 120|D1 5000, 336|D1 0; 120|C2 0.
_E180 = {"redler": ["KILITLI_DONEM"], "mz/satirlar/120|D1/bakiye": 5000, "mz/satirlar/336|D1/bakiye": 0, "mz/satirlar/120|C2/bakiye": 0}
# Ders 59: "açılış satırı olmayan caride bugünkü gibi (kabul)" okuyan kod → redler [] → kırmızı; hareketsiz cariyi de reddeden kod → redler iki → kırmızı.
S("s180a-b17-sifir-bakiyeli-cari-turu-devirli", ["KS36-2", "KD21", "G-2", "§3 (10)"], _S180 + [o("devir", K="2026-12-31", ad="devir")] + _S180b, {"A": dict(_E180)},
  aciklama="Bakım 17 İ17-5: K'de bakiyesi 0 ama K öncesinde hareketi olan cari — yeni yılda türü değişmez (hareketsiz cari değişir).")
S("s180b-b17-sifir-bakiyeli-cari-turu-devirsiz", ["KS36-2", "KD21", "G-2"], _S180 + [o("donem_kilitle", tarih="2026-12-31")] + _S180b, {"A": dict(_E180)},
  aciklama="Bakım 17 İ17-5: s180a'nın devirsiz eşi (aynı kilit K) — aynı sonuç.")

# ------------------------------------------------------------------------------------------------ S181 — İ17-8 (1.6): Excel kartları (a) / (c) / öbür kart AYNI dosyada, 2.4.9 kilidi — ayırt edici günlerde defter = cari
_TK181 = [{"vade": "2027-02-15", "tutar": 60000}, {"vade": "2027-03-15", "tutar": 60000}, {"vade": "2027-04-15", "tutar": 60000}, {"vade": "2027-05-15", "tutar": 60000}]
_S181 = [
    o("taksit_excel", "2026-06-15", id="TE1", cari="C1", toplam=240000, odenen=60000, yukleme_ani="2026-12-03T09:00:00+03:00", taksitler=_S170_TK),   # (a) yükleme kilitten sonra
    o("taksit_excel", "2026-06-15", id="TE2", cari="C2", toplam=240000, odenen=60000, yukleme_ani="2026-11-20T09:00:00+03:00", taksitler=_S170_TK),   # (c) ikisi de kilit içinde
    o("donem_kilitle", tarih="2026-11-30", kural="2.4.9"),
    o("taksit_excel", "2026-12-01", id="TE3", cari="C3", toplam=240000, odenen=60000, yukleme_ani="2026-12-03T10:00:00+03:00", taksitler=_TK181),     # Kayıt Tarihi kilitten sonra
    MZ("mz31", "2026-01-01", "2026-10-31"), R("mod31", "moduller", tarih="2026-10-31"),
    MZ("mz30", "2026-01-01", "2026-11-30"), R("mod30", "moduller", tarih="2026-11-30"),
    MZ("mz02", "2026-01-01", "2026-12-02"), R("mod02", "moduller", tarih="2026-12-02"),
    MZ("mz03", "2026-01-01", "2026-12-03"), R("mod03", "moduller", tarih="2026-12-03"),
]
# ELLE (İ16-10 + S-DKA611-1 = A): Kayıt Tarihi 2.4.9 kilidinin içinde olan kartta T Kayıt Tarihi'nde, ödenen P YÜKLEME GÜNÜNDE (defter + cari): TE1 P 03.12, TE2 P 20.11.
# Kayıt Tarihi kilitten sonra olan TE3: S-KD-3 = B (KD2-4) — T ve P Kayıt Tarihi'nde (01.12). 31.10: C1 2400, C2 2400; 30.11: C1 2400, C2 1800; 02.12: C1 2400, C2 1800,
# C3 1800; 03.12: üçü 1800. Modül cari her gün defterle aynı.
_E181 = {}
for _g, _v in (("31", {"C1": 240000, "C2": 240000}), ("30", {"C1": 240000, "C2": 180000}), ("02", {"C1": 240000, "C2": 180000, "C3": 180000}),
               ("03", {"C1": 180000, "C2": 180000, "C3": 180000})):
    for _c, _t in _v.items():
        _E181[f"mz{_g}/satirlar/120|{_c}/bakiye"] = _t
        _E181[f"mod{_g}/cari|{_c}"] = _t
_E181["redler"] = []
# Ders 59: (c)'yi Kayıt Tarihi'ne taşıyan kod (B150 sınıfı) → mz31 / mod31 C2 1800 → kırmızı; (a)'yı Kayıt Tarihi'ne taşıyan → mz30 C1 1800 → kırmızı; kilitten sonraki kartın
# P'sini de yükleme gününe koyan kod → mz02 C3 2400 → kırmızı; cariyi defterden ayrı (Kayıt Tarihi) bırakan kod → mod31 / mod30 ≠ mz → kırmızı.
S("s181a-b17-excel-kartlari-tek-dosya-devirli", ["S-DKA611-1", "İ16-10", "S-KD-3", "KG-5", "EK-2B 28"], _S181 + [
    o("devir", K="2026-12-31", bugun="2027-01-05", ad="devir"), MZ("mzy", "2027-01-01", "2027-01-31"), R("mody", "moduller", tarih="2027-01-05")],
  {"A": dict(_E181, **{"mzy/satirlar/120|C1/bakiye": 180000, "mzy/satirlar/120|C2/bakiye": 180000, "mzy/satirlar/120|C3/bakiye": 180000,
                       "mody/cari|C1": 180000, "mody/cari|C2": 180000, "mody/cari|C3": 180000})},
  aciklama="Bakım 17 İ17-8: 2.4.9 kilidinde (a) / (c) / Kayıt Tarihi kilitten sonra Excel kartları aynı dosyada — ödenenin yeri; devirde üçü 1800.")
S("s181b-b17-excel-kartlari-tek-dosya-devirsiz", ["S-DKA611-1", "İ16-10", "S-KD-3"], _S181 + [MZ("mzy", "2027-01-01", "2027-01-31"), R("mody", "moduller", tarih="2027-01-05")],
  {"A": dict(_E181, **{"mzy/satirlar/120|C1/bakiye": 180000, "mzy/satirlar/120|C2/bakiye": 180000, "mzy/satirlar/120|C3/bakiye": 180000,
                       "mody/cari|C1": 180000, "mody/cari|C2": 180000, "mody/cari|C3": 180000})},
  aciklama="Bakım 17 İ17-8: s181a'nın devirsiz eşi.")

# ------------------------------------------------------------------------------------------------ S182 — İ17-11 (2.2): yeni yıl dosyasında ≤ K ayına KDV mahsubu RET, K sonrası ay kabul
S("s182-b17-kdv-mahsup-k-oncesi-ay", ["2.2 BAŞ MİMAR", "S-D4A8-2", "KILITLI_DONEM"], [
    o("satis_faturasi", "2025-11-10", id="F0", cari="C1", M=100000, K=20000),        # önceki yıl, mahsupsuz (S-D4A8-2 = B: devri durdurmaz)
    # SENARYO DÜZELTMESİ (ilk koşudan sonra; beklenen KDV mantığı aynı): ilk tasarım (yalnız 2025 satışı) kâhinin arşiv bilanço değişmezine (aktif_pasif −100000)
    # takıldı — 2025 kârı kapanmamış iki yıllık dosyanın devri; ESKİ modelde de aynı (kâhin sınırı, rapor "BAŞ MİMAR KARARI GEREKİYOR"). 2025 kârını 0 yapan alış eklendi.
    o("alis_faturasi", "2025-11-12", id="A0", cari="T1", fatura_turu="gider", gider_turu="genel", M=100000, K=20000),
    o("devir", K="2026-12-31", ad="devir"),
    MZ("mz0", "2027-01-01", "2027-01-31"),
    o("kdv_mahsup", ay="2025-11"),                                                    # ≤ K ayı → RET, fiş yok
    MZ("mz1", "2027-01-01", "2027-01-31"),
    o("satis_faturasi", "2027-01-10", id="F1", cari="C1", M=30000, K=6000),
    o("kdv_mahsup", ay="2027-01"),                                                    # K sonrası ay → kabul
    MZ("mz2", "2027-01-01", "2027-01-31"),
], {"A": {
    # ELLE: K = 31.12.2026 yeni dosyanın kilidi; 2025-11 mahsubunun fişi 30.11.2025 ≤ K → RET KILITLI_DONEM, 391 / 191 / 360 / 190 DEĞİŞMEZ (mz0 = mz1; 391 açılışı −20000).
    # Ocak: 391 6000 hesaplanan, indirilecek yok → mahsup 391 −6000 → 360 −6000 (ödenecek); 391 yine −20000 (2025 Kasım'ın mahsupsuz kalanı); 191 0, 190 0.
    "redler": ["KILITLI_DONEM"],
    # (düzeltilmiş tasarım: 2025 Kasım'da 191 de 20000 → açılışta 191 +20000, 391 −20000, ikisi mahsupsuz kalır)
    "mz0/satirlar/391/bakiye": -20000, "mz1/satirlar/391/bakiye": -20000, "mz1/satirlar/360/bakiye": 0, "mz1/satirlar/191/bakiye": 20000, "mz1/satirlar/190/bakiye": 0,
    "mz2/satirlar/391/bakiye": -20000, "mz2/satirlar/360/bakiye": -6000, "mz2/satirlar/191/bakiye": 20000, "mz2/satirlar/190/bakiye": 0,
    # Ders 59: ≤ K ayını kabul eden kod → redler [] ve mz1 391 0 / 360 −20000 → kırmızı; Ocak mahsubunu da reddeden kod → redler iki, mz2 360 0 → kırmızı.
}}, aciklama="Bakım 17 İ17-11: devirli dosyada K ve öncesindeki aya KDV mahsubu RET (KILITLI_DONEM); K sonrası ay kabul.")

# ------------------------------------------------------------------------------------------------ S183 — İ17-12 (2.3): 2.4.9 kilidi + Excel kartı + Kural Farkı Düzeltme Fişi, sonra devir (devirli = devirsiz)
_S183 = [o("kasa_acilis", "2026-06-01", tutar=2230000),
         o("taksit_excel", "2026-06-15", id="TE1", cari="C1", toplam=240000, odenen=60000, yukleme_ani="2026-12-03T09:00:00+03:00", taksitler=_S170_TK),
         o("donem_kilitle", tarih="2026-11-30", kural="2.4.9"), o("kural_farki_duzelt", id="FIS1")]
_R183 = [MZ("mz", "2027-01-01", "2027-01-31"), R("mod", "moduller", tarih="2027-01-05"), R("kfo", "kural_farki_onerisi")]
# ELLE: 100 2230000 (karşı 519); TE1: T 2400 Kayıt Tarihi'nde (B 120 / A 519), P 600 yükleme gününde (B 519 / A 120) → 120|C1 1800, 519 −2230000 − 240000 + 60000 = −2410000;
# düzeltme fişi kilitten sonraki ilk açık gün (01.12.2026) — K'nin yılında, devri durdurmaz; bir kez sayılır. Devirden sonra öneri 'yok'.
_E183 = {"redler": [], "mz/satirlar/100/bakiye": 2230000, "mz/satirlar/120|C1/bakiye": 180000, "mz/satirlar/519/bakiye": -2410000, "mz/satirlar/500/bakiye": 0,
         "mod/cari|C1": 180000, "kfo/oneri": "yok"}
# Ders 59: fişi devirde iki kez sayan kod → 519 / 500 farklı → kırmızı; fişin yılını K+1 sayıp devri durduran kod → redler kırmızı; Excel P'sini Kayıt Tarihi'ne koyan
# kod bu senaryoda AYIRT EDİLMEZ (K sonrası her iki yol 1800 — s181 ayırır).
S("s183a-b17-kf-fisi-excel-devirli", ["2.3 BAŞ MİMAR", "İ16-9", "İ16-10", "S-KS35-4"], _S183 + [o("devir", K="2026-12-31", bugun="2027-01-05", ad="devir")] + _R183,
  {"A": dict(_E183, **{"devir/yeni_acilis/100": 2230000, "devir/yeni_acilis/120|C1": 180000, "devir/yeni_acilis/519": -2410000})},
  aciklama="Bakım 17 İ17-12: Kural Farkı Düzeltme Fişi K'nin yılında — devir durmaz, fiş bir kez, devirli = devirsiz.")
S("s183b-b17-kf-fisi-excel-devirsiz", ["2.3 BAŞ MİMAR", "İ16-9", "İ16-10"], _S183 + _R183, {"A": dict(_E183)}, aciklama="Bakım 17 İ17-12: s183a'nın devirsiz eşi.")


# ================================================================================================ kâhin bakımı 18 / K-D 6 (2.5.2; README İ18-1 … İ18-8) — beklenenler ELLE (yorumlarda hesap)

# ------------------------------------------------------------------------------------------------ S184 — İ18-2 (1.2 S-KTAH-1 = A) + İ18-3 (1.3, tam Mahsup Et): devirli = devirsiz
# C1 (girdi 1.2'nin verisi): devredilen yılda F1 1.200 açık (vade 10.12.2026); 05.01.2027 A1 600 açık alış (vade 20.01); 06.01 Mahsup Et 600.
# C3 (girdi 1.3'ün verisi): Kasım F3 1.000 (vade 30.11) K'de açık; 05.01 A3 400 alış (vade 15.01); 06.01 Mahsup Et 400.
_S184 = [o("satis_faturasi", "2026-11-10", id="F1", cari="C1", M=120000, K=0, vade="2026-12-10"),
         o("satis_faturasi", "2026-11-15", id="F3", cari="C3", M=100000, K=0, vade="2026-11-30")]
_R184 = [o("alis_faturasi", "2027-01-05", id="A1", cari="C1", fatura_turu="gider", gider_turu="genel", M=60000, K=0, vade="2027-01-20"),
         o("alis_faturasi", "2027-01-05", id="A3", cari="C3", fatura_turu="gider", gider_turu="genel", M=40000, K=0, vade="2027-01-15"),
         R("af1", "acik_faturalar", cari="C1", tarih="2027-01-05"), R("af3", "acik_faturalar", cari="C3", tarih="2027-01-05"),
         o("mahsup", "2027-01-06", fatura1="F1", fatura2="A1", tutar=60000),
         o("mahsup", "2027-01-06", fatura1="F3", fatura2="A3", tutar=40000),
         R("af1b", "acik_faturalar", cari="C1", tarih="2027-01-06"), R("ak1b", "acik_kalemler", cari="C1", tarih="2027-01-06"), R("g1", "gecikmis", cari="C1", tarih="2027-01-25"),
         R("af3b", "acik_faturalar", cari="C3", tarih="2027-01-06"), R("ak3b", "acik_kalemler", cari="C3", tarih="2027-01-06"), R("g3", "gecikmis", cari="C3", tarih="2027-01-25")]
# ELLE (karar (5): karşı yönlü faturalar birbirini YALNIZ Mahsup Et ile kapatır — Açık Faturalar belge bazında):
#   05.01 (mahsuptan önce): C1 Açık Faturalar F1 1.200 (Açık Alacak) + A1 −600 (Açık Borç) — kararın A örneği 1.200 / 600; C3 F3 1.000 + A3 −400.
#   06.01 (mahsuptan sonra): C1 F1 600, A1 kapandı; C3 F3 600, A3 kapandı. Açık kalemler (TYK) aynı: F1 600 / F3 600 (vadeleri belgenin). Gecikmiş 25.01: C1 600 (10.12), C3 600 (30.11).
_E184 = {"redler": [],
         "af1": [{"fatura": "F1", "kalan": 120000, "vade": "2026-12-10", "tarih": "2026-11-10"}, {"fatura": "A1", "kalan": -60000, "vade": "2027-01-20", "tarih": "2027-01-05"}],
         "af3": [{"fatura": "F3", "kalan": 100000, "vade": "2026-11-30", "tarih": "2026-11-15"}, {"fatura": "A3", "kalan": -40000, "vade": "2027-01-15", "tarih": "2027-01-05"}],
         "af1b": [{"fatura": "F1", "kalan": 60000, "vade": "2026-12-10", "tarih": "2026-11-10"}],
         "ak1b": [{"k": "fatura:F1", "tur": "fatura", "kalan": 60000, "vade": "2026-12-10", "tarih": "2026-11-10"}], "g1/gecikmis": 60000,
         "af3b": [{"fatura": "F3", "kalan": 60000, "vade": "2026-11-30", "tarih": "2026-11-15"}],
         "ak3b": [{"k": "fatura:F3", "tur": "fatura", "kalan": 60000, "vade": "2026-11-30", "tarih": "2026-11-15"}], "g3/gecikmis": 60000}
# Ders 59: devirli dosyada karşı yönlü belgeleri net gösteren kod (B163; kararın B okuması) af1 = [F1 600] / af3 = [F3 600] → kırmızı; devirli dosyada Mahsup Et'i uygulamayan kod
# (B164) af1b = F1 1.200 + A1 −600 → kırmızı. Bakış günleri (05.01 / 06.01) mahsuptan önce / sonra AYRI ölçülür; vadeler belge vadesinden (devir günü değil) — devir gününü vade sayan kod
# ak1b / af1b vadelerinde 2027-01-01 verir → kırmızı.
S("s184a-b18-karsi-yonlu-mahsup-devirli", ["S-KTAH-1", "S-LIMIT-3", "karar (5)", "EK-1 M2"], _S184 + [o("devir", K="2026-12-31", ad="devir")] + _R184, {"A": dict(_E184)},
  aciklama="Bakım 18 İ18-2 / İ18-3: devirli dosyada karşı yönlü açık belgeler yalnız Mahsup Et ile kapanır — Açık Faturalar devirsizle aynı.")
S("s184b-b18-karsi-yonlu-mahsup-devirsiz", ["S-KTAH-1", "S-LIMIT-3", "karar (5)"], _S184 + [o("donem_kilitle", tarih="2026-12-31")] + _R184, {"A": dict(_E184)},
  aciklama="Bakım 18 İ18-2 / İ18-3: s184a'nın devirsiz eşi.")

# ------------------------------------------------------------------------------------------------ S185 — İ18-3 (1.3): kısmi ve alıştan büyük Mahsup Et — devirli = devirsiz
# C1: Kasım F1 1.000 (vade 30.11); 05.01 A1 400 (vade 15.01); 06.01 Mahsup Et 250 (kısmi). C3: Kasım F3 1.000; 05.01 A3 1.500 (vade 15.01); 06.01 Mahsup Et 1.000 (F3'ün tamamı).
_S185 = [o("satis_faturasi", "2026-11-15", id="F1", cari="C1", M=100000, K=0, vade="2026-11-30"),
         o("satis_faturasi", "2026-11-15", id="F3", cari="C3", M=100000, K=0, vade="2026-11-30")]
_R185 = [o("alis_faturasi", "2027-01-05", id="A1", cari="C1", fatura_turu="gider", gider_turu="genel", M=40000, K=0, vade="2027-01-15"),
         o("alis_faturasi", "2027-01-05", id="A3", cari="C3", fatura_turu="gider", gider_turu="genel", M=150000, K=0, vade="2027-01-15"),
         o("mahsup", "2027-01-06", fatura1="F1", fatura2="A1", tutar=25000),
         o("mahsup", "2027-01-06", fatura1="F3", fatura2="A3", tutar=100000),
         R("af1", "acik_faturalar", cari="C1", tarih="2027-01-20"), R("ak1", "acik_kalemler", cari="C1", tarih="2027-01-20"), R("g1", "gecikmis", cari="C1", tarih="2027-01-20"),
         R("af3", "acik_faturalar", cari="C3", tarih="2027-01-20"), R("ak3", "acik_kalemler", cari="C3", tarih="2027-01-20"), R("g3", "gecikmis", cari="C3", tarih="2027-01-20"),
         MZ("mz", "2027-01-01", "2027-01-31")]
# ELLE: C1 — Mahsup Et F1 ↔ A1 250 → Açık Faturalar F1 750, A1 −150 (belge bazında, kalanlar ayrı); açık kalemler TYK net (S92): F1 750 − A1 150 = F1 600 (A1'in günü 05.01'de netleşir);
#   bakiye 1.000 − 400 = 600; gecikmiş 20.01: F1 600 (vade 30.11). C3 — Mahsup Et 1.000 F3'ü kapatır, A3 1.500 − 1.000 = −500 açık (vade 15.01); bakiye −500; gecikmiş 0 (alacak yönü).
_E185 = {"redler": [],
         "af1": [{"fatura": "F1", "kalan": 75000, "vade": "2026-11-30", "tarih": "2026-11-15"}, {"fatura": "A1", "kalan": -15000, "vade": "2027-01-15", "tarih": "2027-01-05"}],
         "ak1": [{"k": "fatura:F1", "tur": "fatura", "kalan": 60000, "vade": "2026-11-30", "tarih": "2026-11-15"}], "g1/gecikmis": 60000,
         "af3": [{"fatura": "A3", "kalan": -50000, "vade": "2027-01-15", "tarih": "2027-01-05"}],
         "ak3": [{"k": "fatura:A3", "tur": "fatura", "kalan": -50000, "vade": "2027-01-15", "tarih": "2027-01-05"}], "g3/gecikmis": 0,
         "mz/satirlar/120|C1/bakiye": 60000, "mz/satirlar/120|C3/bakiye": -50000}
# Ders 59: Mahsup Et'i devirli dosyada uygulamayan kod (B164) af1 = F1 1.000 / A1 −400 ve af3 = F3 1.000 / A3 −1.500 → kırmızı; kısmi mahsubu tutarın tamamı yerine belgenin
# kalanıyla yazan kod af1'de F1 600 / A1 0 verir → kırmızı; alıştan büyük satışta mahsubu en küçük belgeyle sınırlamayan (F3'ü eksiye düşüren) kod af3'te F3 satırı verir → kırmızı.
S("s185a-b18-kismi-buyuk-mahsup-devirli", ["S-LIMIT-3", "KD2-1", "EK-1 M2"], _S185 + [o("devir", K="2026-12-31", ad="devir")] + _R185, {"A": dict(_E185)},
  aciklama="Bakım 18 İ18-3: devirli dosyada kısmi ve alıştan büyük Mahsup Et — devir kalemiyle yeni yılın alış faturası kapanır, devirsizle aynı.")
S("s185b-b18-kismi-buyuk-mahsup-devirsiz", ["S-LIMIT-3", "KD2-1"], _S185 + [o("donem_kilitle", tarih="2026-12-31")] + _R185, {"A": dict(_E185)},
  aciklama="Bakım 18 İ18-3: s185a'nın devirsiz eşi.")

# ------------------------------------------------------------------------------------------------ S186 — İ18-4 (1.4 / 2.2 S-DKD2-3 = A): devredilmiş yılın faturasına yeni yılda iade
_S186 = [o("alis_faturasi", "2026-11-01", id="A0", cari="T1", fatura_turu="stok", M=100000, K=20000, kalemler=[{"urun": "U1", "miktar": 10}]),
         o("satis_faturasi", "2026-11-01", id="F5", cari="C2", M=10000, K=0, vade="2026-12-31"),
         o("satis_faturasi", "2026-11-05", id="F0", cari="C1", M=10000, K=0, vade="2026-11-30"),
         o("kdv_mahsup", ay="2026-11"),
         o("satis_faturasi", "2026-12-01", id="F1", cari="C1", M=75000, K=15000, kalemler=[{"urun": "U1", "miktar": 2}]),
         o("taksit_karti", "2026-12-01", id="TK1", cari="C1", kaynak="fatura", fatura="F1", toplam=90000,
           taksitler=[{"vade": "2026-12-15", "tutar": 30000}, {"vade": "2027-01-15", "tutar": 30000}, {"vade": "2027-02-15", "tutar": 30000}]),
         o("satis_faturasi", "2026-12-01", id="F3", cari="C3", M=50000, K=10000, vade="2026-12-01", kalemler=[{"urun": "U1", "miktar": 1}]),
         o("alis_faturasi", "2026-12-01", id="A2", cari="T1", fatura_turu="stok", M=20000, K=4000, kalemler=[{"urun": "U1", "miktar": 2}]),
         o("satis_faturasi", "2026-12-10", id="F4", cari="C2", M=60000, K=0, vade="2027-01-31"),
         o("tahsilat", "2026-12-10", cari="C3", yol="nakit", tutar=40000, fatura="F3"),
         o("tahsilat", "2026-12-15", cari="C1", yol="nakit", tutar=30000, taksit_karti="TK1"),
         o("satis_iade_faturasi", "2026-12-20", id="I0", cari="C1", M=12500, K=2500, asil_fatura="F1"),
         o("kdv_mahsup", ay="2026-12")]
_R186 = [o("satis_iade_faturasi", "2027-01-04", id="I1", cari="C1", M=37500, K=7500, asil_fatura="F1", kalemler=[{"urun": "U1", "miktar": 1}]),
         o("satis_iade_faturasi", "2027-01-05", id="I3", cari="C3", M=50000, K=10000, asil_fatura="F3", kalemler=[{"urun": "U1", "miktar": 1}]),
         o("alis_iade_faturasi", "2027-01-06", id="R2", cari="T1", M=10000, K=2000, asil_fatura="A2", kalemler=[{"urun": "U1", "miktar": 1}]),
         o("satis_iade_faturasi", "2027-01-07", id="I4", cari="C2", M=30000, K=0, asil_fatura="F4"),
         o("kdv_mahsup", ay="2027-01"),
         R("af1", "acik_faturalar", cari="C1", tarih="2027-01-20"), R("ak1", "acik_kalemler", cari="C1", tarih="2027-01-20"), R("g1", "gecikmis", cari="C1", tarih="2027-01-20"),
         R("af3", "acik_faturalar", cari="C3", tarih="2027-01-20"), R("ak3", "acik_kalemler", cari="C3", tarih="2027-01-20"),
         R("aft", "acik_faturalar", cari="T1", tarih="2027-01-20"),
         R("af4", "acik_faturalar", cari="C2", tarih="2027-01-20"), R("g4", "gecikmis", cari="C2", tarih="2027-01-20"), MZ("mz", "2027-01-01", "2027-01-31")]
# ELLE — C1: F1 900 kartın içinde (TK1 3 × 300: 15.12 / 15.01 / 15.02); 15.12 kart tahsilatı 300 → 15.12 kapandı; 20.12 I0 150 (devirden ÖNCE, kilitsiz yazıldı) F1'e bağlı
#   → karar (4) / S234: kart vadesi en önce gelen açık taksitten küçülür: 15.01 → 150. 04.01 I1 450 kilitten / K'den SONRA yazıldı, asıl fatura (01.12) ≤ L → İ15-6 (S-KLDK-2 = A)
#   + İ17-2 (devirli = devirsiz, ölçü YAZILIŞ anındaki kilit — girdi 1.4 "S234 / S237 / Y35-13'ün kilit ölçüsü AYNEN"): kart KÜÇÜLMEZ; iade bağı karar (2): F1'in KENDİ açığı 0
#   (tamamı kartta) → 450'nin tamamı fazla, bağsız S2 sırası (vadesi ilk gelen): F0 100 (vade 30.11) kapanır, sonra kart 15.01 150 → 0, 15.02 300'ün 200'ü → 15.02 kalan 100.
#   Bakiye 100 + 900 − 300 − 150 − 450 = 100 (15.02 taksitinin kalanı). Açık Faturalar boş (F0 kapandı, F1 kartta). Gecikmiş 20.01: 0 (15.02 vadesi gelmedi).
#   (İlk elle hesapta İ15-6 unutulmuş, kart küçültülmüştü — model koşusunda fark görüldü, kural yeniden okundu: İ15-6 / İ17-2 yazılı kural; beklenen KURALDAN yeniden hesaplandı.)
# C3: F3 600 (vade 01.12) − 10.12 bağlı tahsilat 400 = 200 açık; 05.01 I3 600 F3'e bağlı → F3'ün KENDİ açığı 200 kapanır (karar (2); girdi 1.4 "açık kalem varsa önce onu kapatır"),
#   fazlası 400 bağsız; C3'te başka açık yok → açık iade kalemi (alacak yönü, vade 05.01). Bakiye −400. Açık Faturalar boş.
# C2 (ders 59 — bağlı ↔ bağsız ayırıcı, kart yok): F5 100 (vade 31.12) ve F4 600 (vade 31.01) açık; 07.01 I4 300 F4'e bağlı → F4 300 (karar (2)), F5 100 açık kalır;
#   20.01 gecikmiş 100 (F5). Bağsız (S2) dağıtım F5'i kapatıp F4'ü 400'e indirirdi.
# T1: A0 1.200 açık (vade 01.11), A2 240 açık; 06.01 R2 120 A2'ye bağlı (alış iadesi, asıl arşivde) → A2 120 açık. Açık Faturalar: A0 −1.200, A2 −120 (vade sırası).
# Defter (Ocak): 610 borç 375 + 500 + 300 = 1.175; KDV — Kasım: İ 200 → 190 200. Aralık: H = 150 + 100 = 250, İ = 40 + 25 = 65, D = 200 → devreden 15 → 190 15.
#   Ocak: H = 20 (alış iadesi 391), İ = 75 + 100 = 175 (satış iadeleri 191, iade ayı), D = 15 → devreden 170 → 190 170; 191 / 391 Ocak etiketi mahsupla 0.
#   Cari: 120|C1 100, 120|C3 −400, 120|C2 100 + 600 − 300 = 400, 320|T1 −1.200 − 120 = −1.320.
_E186 = {"redler": [],
         "af1": [], "ak1": [{"k": "kart:TK1", "tur": "taksit", "kalan": 10000, "vade": "2027-02-15", "tarih": "2026-12-01"}], "g1/gecikmis": 0,
         "af3": [], "ak3": [{"k": "iade:I3", "tur": "iade", "kalan": -40000, "vade": "2027-01-05", "tarih": "2027-01-05"}],
         "af4": [{"fatura": "F5", "kalan": 10000, "vade": "2026-12-31", "tarih": "2026-11-01"}, {"fatura": "F4", "kalan": 30000, "vade": "2027-01-31", "tarih": "2026-12-10"}],
         "g4/gecikmis": 10000,
         "aft": [{"fatura": "A0", "kalan": -120000, "vade": "2026-11-01", "tarih": "2026-11-01"}, {"fatura": "A2", "kalan": -12000, "vade": "2026-12-01", "tarih": "2026-12-01"}],
         "mz/satirlar/610/borc": 117500, "mz/satirlar/190/bakiye": 17000, "mz/satirlar/191/bakiye": 0, "mz/satirlar/391/bakiye": 0,
         "mz/satirlar/120|C1/bakiye": 10000, "mz/satirlar/120|C3/bakiye": -40000, "mz/satirlar/120|C2/bakiye": 40000, "mz/satirlar/320|T1/bakiye": -132000}
# Ders 59: iadeyi arşivdeki faturaya bağlamayan kod (B165 — bağsız S2) af4'te F5 kapanır / F4 400 → kırmızı (C1 bu ayrımı YAPMAZ: F1'in kendi açığı 0, iki yol aynı);
# devirli dosyada kilit ölçüsünü unutup kartı küçülten kod (İ15-6 yok) af1 = [F0] → kırmızı; geçen yılın faturasına iadeyi REDDEDEN kod (B166) → redler kırmızı;
# iade KDV'sini asıl faturanın ayına yazan kod (B167) Ocak mahsubu İ = 0 → 190 ≠ 170 → kırmızı; iade fişini arşiv yılına yazan kod Ocak 610'u 0 verir → kırmızı.
# AYIRAMADIĞI: kartın taksit listesinin devirli biçimi (İ17-4), stok değeri (153 — periyodik değerleme, M-dışı).
S("s186a-b18-gecen-yil-faturasina-iade-devirli", ["S-DKD2-3", "F-09", "G13.1", "İ17-2", "İ17-7", "EK-1 M2"], _S186 + [o("devir", K="2026-12-31", ad="devir")] + _R186,
  {"A": dict(_E186)}, aciklama="Bakım 18 İ18-4: devirli dosyada devredilmiş yılın satış / alış faturasına iade — açık kalemi kapatır, fazlası devirsizdeki gibi; 610 / 191 yeni yılda.")
S("s186b-b18-gecen-yil-faturasina-iade-devirsiz", ["S-DKD2-3", "F-09"], _S186 + [o("donem_kilitle", tarih="2026-12-31")] + _R186, {"A": dict(_E186)},
  aciklama="Bakım 18 İ18-4: s186a'nın devirsiz eşi.")

# ------------------------------------------------------------------------------------------------ S187 — İ18-5 (1.7 / 2.3 S-KTAX-1 = A; dil eki §4 (e)): yeni yıla taşınan POS tahsilatları
_S187 = [o("alis_faturasi", "2026-11-01", id="A0", cari="T1", fatura_turu="stok", M=100000, K=20000, kalemler=[{"urun": "U1", "miktar": 10}]),
         o("kdv_mahsup", ay="2026-11"),
         o("satis_faturasi", "2026-12-30", id="F1", cari="C1", M=80000, K=0),
         o("tahsilat", "2026-12-30", id="P1", cari="C1", yol="pos", pos="POS1", tutar=80000, komisyon=2000, valor="2027-01-05", fatura="F1"),
         o("tahsilat", "2026-12-30", id="P2", kaynak="kayit", yol="pos", pos="POS1", tutar=80000, komisyon=2000, valor="2027-01-05"),
         o("tahsilat", "2026-12-30", id="P3", kaynak="stok", yol="pos", pos="POS1", tutar=80000, komisyon=2000, valor="2027-01-05", urun="U1", miktar=1)]
_R187 = [MZ("mz4", "2027-01-01", "2027-01-04"),
         o("pos_iade", "2027-01-08", id="PI1", cari="C1", tahsilat="P1", tutar=20000),
         R("af20", "acik_faturalar", cari="C1", tarih="2027-01-20"), R("g20", "gecikmis", cari="C1", tarih="2027-01-20"), MZ("mz", "2027-01-01", "2027-01-31")]
# ELLE (KG-6 A — banka POS'u, komisyon satışta): her POS 800 brüt, 20 komisyon → 30.12'de 108 her biri 780 → K'de 108.POS1 2.340 (3 × 780); 653 60 (arşivde).
#   Devir YAPILIR (üç türde de; S-KTAX-1 = A): bekleyen POS açılışı İ16-7 — her biri brüt 800 borç + 20 ters (alacak) → 108 net 2.340 = arşiv kapanışı.
#   04.01: 108.POS1 2.340, 102.B1 0. 05.01 valör: 102 += 3 × 780 = 2.340, 108 → 0. 08.01 PI1 200 (P1 F1'e bağlı, valörden sonra — "geçmiş"): B 120|C1 200 / A 102 200 → 102 2.140.
#   Cari C1: F1 P1 ile kapalı (devredilmiş dönemde) → İ18-1: iade AYRI borç kalemi (vade 08.01) → Açık Faturalar boş; gecikmiş 20.01 200; 120|C1 200.
#   Devirli dosyanın Ocak mizanında 108 borç 3 × 800 = 2.400, alacak 3 × 20 + 2.340 = 2.400 (İ16-7 iki satır).
_E187 = {"redler": [], "mz4/satirlar/108.POS1/bakiye": 234000, "mz4/satirlar/102.B1/bakiye": 0,
         "mz/satirlar/102.B1/bakiye": 214000, "mz/satirlar/108.POS1/bakiye": 0, "mz/satirlar/120|C1/bakiye": 20000,
         "af20": [], "g20/gecikmis": 20000}
# Ders 59: türlerden birinde devri reddeden kod (B168) → redler kırmızı; bekleyen POS'u brüt açan kod (M22) mz4 108 2.400 → kırmızı; bankaya geçmiş tutarı da açılışa alan kod
# 102'yi iki kez sayar (mz 102 4.480) → kırmızı; kayıt / stok POS'unu cariye yazan kod 120|C1 ≠ 200 → kırmızı.
S("s187a-b18-pos-turleri-devirli", ["S-KTAX-1", "S-D4A11-2", "İ16-7", "dil eki §4 (e)", "EK-1 M2"], _S187 + [o("devir", K="2026-12-31", bugun="2027-01-02", ad="devir")] + _R187,
  {"A": dict(_E187, **{"devir/yeni_acilis/108.POS1": 234000, "mz/satirlar/108.POS1/borc": 240000, "mz/satirlar/108.POS1/alacak": 240000})},
  aciklama="Bakım 18 İ18-5: satış faturası / kayıt / stok POS tahsilatı K'de bankaya geçmemiş — devir yapılır, 108 / 102 devirsizle aynı; fatura POS'unun iadesi ayrı kalem.")
S("s187b-b18-pos-turleri-devirsiz", ["S-KTAX-1", "dil eki §4 (e)"], _S187 + [o("donem_kilitle", tarih="2026-12-31")] + _R187, {"A": dict(_E187)},
  aciklama="Bakım 18 İ18-5: s187a'nın devirsiz eşi.")

# ------------------------------------------------------------------------------------------------ S188 — İ18-6 (2.1 S-DKD2-2 = A): mahsuptan sonra değişen Aralık KDV'si devri durdurur
_S188 = [o("satis_faturasi", "2026-11-10", id="F1", cari="C1", M=100000, K=20000),
         o("kdv_mahsup", ay="2026-11"),
         o("satis_faturasi", "2026-12-05", id="F2", cari="C1", M=50000, K=10000),
         o("alis_faturasi", "2026-12-06", id="A1", cari="T1", fatura_turu="gider", gider_turu="genel", M=30000, K=6000),
         o("kdv_mahsup", ay="2026-12")]
# ELLE (girdinin verisi): Kasım H 200 → 360 200. Aralık mahsubu (H 100, İ 60) → 360 + 40. 28.12 satış 100 + 20 KDV mahsuptan SONRA → Aralık 391 etiketi −20 ≠ 0 → devir RET
# DEVIR_KDV_MAHSUBU (aylar 2026-12; fiş yazılmaz, yeni yıl açılmaz). Aralık mahsubu Geri Al (ters fiş) → yeniden mahsup: H 120, İ 60 → 360 + 60 → toplam 360 260.
# Devir: yeni yıl açılışında 191 / 391 / 190 YOK (devredilen dönem KDV'si açık kalmaz), 360 −260 = arşiv kapanışı; 120|C1 1.200 + 600 + 120 = 1.920; 320|T1 −360;
# 590 −(1.000 + 500 + 100 − 300) = −1.300.
_E188 = {"redler": ["DEVIR_KDV_MAHSUBU"], "redler/0/aylar": ["2026-12"],
         "d2/yeni_acilis": {"120|C1": 192000, "320|T1": -36000, "360": -26000, "590": -130000},
         "d2/arsiv_kapanis": {"120|C1": 192000, "320|T1": -36000, "360": -26000, "590": -130000}}
# Ders 59: mahsuptan sonra değişen ayı durdurmayan kod (B169; yalnız hiç mahsup fişi olmayan ayı durdurur) ilk devri geçirir → redler [] → kırmızı; Geri Al'ı yok sayan kod
# yeniden mahsupta KDV_MAHSUP_TEKRAR → redler kırmızı; açılışa 391 −20 taşıyan kod d2/yeni_acilis kırmızı.
S("s188-b18-mahsuptan-sonra-degisen-ay", ["S-DKD2-2", "İ16-1", "R-03", "V-01"], _S188 + [
    o("satis_faturasi", "2026-12-28", id="F3", cari="C1", M=10000, K=2000),
    o("devir", K="2026-12-31", ad="d1"),
    o("kdv_mahsup_geri_al", ay="2026-12"), o("kdv_mahsup", ay="2026-12"),
    o("devir", K="2026-12-31", ad="d2")], {"A": dict(_E188)},
  aciklama="Bakım 18 İ18-6: K yılının mahsuptan sonra değişmiş ayı devri durdurur; mahsup geri alınıp yeniden yapılınca devir yapılır, devredilen dönem KDV'si açık kalmaz.")

# ------------------------------------------------------------------------------------------------ S189 — İ18-6 (2.1, S-D4A8-2 bilgi kuralı AYNEN): önceki yılın mahsuptan sonra değişmiş ayı durdurmaz
# 2025: A0 gider 1.100 (2025 kârı 0 — kâhinin iki yıllık dosya sınırı, bakım 17 "Kâhin sınırı"), F0 1.000 + 200, Kasım 2025 mahsubu, mahsuptan SONRA F00 100 + 20 (2025-11 391 etiketi −20).
# 2026: s188'in F1 / F2 / A1 ve iki mahsubu (Aralık değişmez). Devir K 2026-12-31: RET YOK; Devir Raporu bilgi satırı ONCEKI_YIL_KDV_MAHSUBU_YAPILMAMIS 2025-11.
_E189 = {"redler": [], "d1/bilgi/0/kod": "ONCEKI_YIL_KDV_MAHSUBU_YAPILMAMIS", "d1/bilgi/0/aylar": ["2025-11"]}
# Ders 59: önceki yılın değişmiş ayını da durduran kod (B170) → redler DEVIR_KDV_MAHSUBU → kırmızı; bilgi satırı yazmayan kod d1/bilgi kırmızı.
S("s189-b18-onceki-yil-degisen-ay-bilgi", ["S-DKD2-2", "S-D4A8-2", "İ16-2"], [
    o("alis_faturasi", "2025-11-05", id="A0", cari="T1", fatura_turu="gider", gider_turu="genel", M=110000, K=0),
    o("satis_faturasi", "2025-11-10", id="F0", cari="C1", M=100000, K=20000),
    o("kdv_mahsup", ay="2025-11"),
    o("satis_faturasi", "2025-11-20", id="F00", cari="C1", M=10000, K=2000)] + _S188 + [o("devir", K="2026-12-31", ad="d1")], {"A": dict(_E189)},
  aciklama="Bakım 18 İ18-6: önceki yılın mahsuptan sonra değişmiş ayı devri durdurmaz — yalnız Devir Raporu bilgisi.")

# ------------------------------------------------------------------------------------------------ S190 — İ18-1 (1.1 (ii)): POS K'den ÖNCE bankaya geçmiş; yeni yılda iade + aşan iade RET
_S190 = [o("satis_faturasi", "2026-12-15", id="F0", cari="C1", M=10000, K=0, vade="2027-01-25"),
         o("satis_faturasi", "2026-12-30", id="F1", cari="C1", M=80000, K=0),
         o("tahsilat", "2026-12-30", id="P1", cari="C1", yol="pos", pos="POS1", tutar=80000, komisyon=2000, valor="2026-12-31", fatura="F1")]
_R190 = [o("pos_iade", "2027-01-08", id="PI1", cari="C1", tahsilat="P1", tutar=20000),
         o("pos_iade", "2027-01-09", id="PI2", cari="C1", tahsilat="P1", tutar=70000),
         R("g8", "gecikmis", cari="C1", tarih="2027-01-08"), R("af20", "acik_faturalar", cari="C1", tarih="2027-01-20"), R("g20", "gecikmis", cari="C1", tarih="2027-01-20"),
         MZ("mz", "2027-01-01", "2027-01-31")]
# ELLE: 31.12 valör → 102.B1 780 (K'de; POS devirle taşınmaz). 08.01 PI1 200 "geçmiş" → B 120|C1 200 / A 102 200 → 102 580. 09.01 PI2 700: iadeler 900 > tahsilat 800 →
# RET POS_IADE_ASIMI (S-SUR-1 = B; devirli dosyada da arşivdeki tahsilat ve iadeleri sayılır — İ18-1 (c)). Cari: F1 kapalı kalır, iade 200 ayrı kalem (vade 08.01) → 08.01 gecikmiş 0,
# 20.01 gecikmiş 200; Açık Faturalar yalnız F0 100; 120|C1 300.
_E190 = {"redler": ["POS_IADE_ASIMI"], "g8/gecikmis": 0, "g20/gecikmis": 20000, "af20": [{"fatura": "F0", "kalan": 10000, "vade": "2027-01-25", "tarih": "2026-12-15"}],
         "mz/satirlar/102.B1/bakiye": 58000, "mz/satirlar/108.POS1/bakiye": 0, "mz/satirlar/120|C1/bakiye": 30000}
# Ders 59: arşivdeki tahsilatı bulamayan kod (bakım 17 modeli) devirli dosyada çöker → kırmızı; aşan iadeyi devirli dosyada kabul eden kod (B172) redler [] → kırmızı;
# faturayı yeniden açan kod (B160) g8 200 → kırmızı.
S("s190a-b18-pos-gecmis-iade-devirli", ["S-KC37-1", "S-SUR-1", "KG-6", "EK-1 M2"], _S190 + [o("devir", K="2026-12-31", bugun="2027-01-02", ad="devir")] + _R190, {"A": dict(_E190)},
  aciklama="Bakım 18 İ18-1 (ii): K'den önce bankaya geçmiş POS tahsilatının yeni yıldaki iadesi — banka satırı, ayrı borç kalemi, aşan iade RET; devirsizle aynı.")
S("s190b-b18-pos-gecmis-iade-devirsiz", ["S-KC37-1", "S-SUR-1"], _S190 + [o("donem_kilitle", tarih="2026-12-31")] + _R190, {"A": dict(_E190)},
  aciklama="Bakım 18 İ18-1 (ii): s190a'nın devirsiz eşi.")

# ================================================================================================ BAKIM 19 / K-D 7 (README İ19-1 … İ19-7; girdi kc39-kararlar.md) — beklenenler ELLE
# ------------------------------------------------------------------------------------------------ S191 — İ19-1 (1.1 (i) / (ii) KS38-1 = A): kararın örneği AYNEN — bağsız POS
_S191 = [o("satis_faturasi", "2026-11-15", id="F1", cari="C1", M=30000, K=0, vade="2026-12-01"),
         o("satis_faturasi", "2026-11-20", id="F2", cari="C1", M=20000, K=0, vade="2026-12-10"),
         o("tahsilat", "2026-12-05", id="P1", cari="C1", yol="pos", pos="POS1", tutar=50000, komisyon=0, valor="2026-12-06")]
_R191 = [o("pos_iade", "2027-01-08", id="PI1", cari="C1", tahsilat="P1", tutar=20000),
         R("g8", "gecikmis", cari="C1", tarih="2027-01-08"), R("g20", "gecikmis", cari="C1", tarih="2027-01-20"),
         R("af20", "acik_faturalar", cari="C1", tarih="2027-01-20"), MZ("mz", "2027-01-01", "2027-01-31")]
# ELLE: 05.12 bağsız POS 500 S2 vade sırasıyla F1 300 (vade 01.12) ve F2 200 (vade 10.12) kapatır; valör 06.12 → 102.B1 500 (komisyon 0). Kilit / devir 31.12. 08.01 POS iadesi 200:
#   tahsilat kilitli / devredilmiş dönemde → KS38-1 = A: kapanışlar DEĞİŞMEZ (F1 / F2 kapalı), iade AYRI borç kalemi odeme:PI1 200, vadesi iade günü 08.01; defter B 120|C1 200 / A 102 200.
#   08.01'de gecikmiş 0 (vade 08.01 < 08.01 değil); 20.01'de 200; Açık Faturalar boş; 120|C1 200; 102.B1 500 − 200 = 300.
_E191 = {"redler": [], "g8/gecikmis": 0, "g20/gecikmis": 20000, "af20": [], "mz/satirlar/120|C1/bakiye": 20000, "mz/satirlar/102.B1/bakiye": 30000}
# Ders 59 — hangi yanlış kod geçerdi: SUS'u süren kod (bakım 18) g8 / g20 / af20 None → kırmızı; kapanışı geri açan kod (B173 — KS38-1 B) F2 200 açık (vade 10.12) → g8 200, af20 [F2] → kırmızı;
# kalemi tahsilat gününe (05.12) yazan kod g8 200 → kırmızı. Defter iki okumada AYNI (120 / 102 bu ayrımı YAPMAZ).
S("s191a-b19-bagsiz-pos-iade-devirli", ["KS38-1", "S-SUR-1", "EK-1 M2"], _S191 + [o("devir", K="2026-12-31", bugun="2027-01-02", ad="devir")] + _R191, {"A": dict(_E191)},
  aciklama="Bakım 19 İ19-1: kilitli / devredilmiş dönemdeki BAĞSIZ POS tahsilatının yeni yıldaki iadesi ayrı borç kalemi (vade iade günü), kapanışlar değişmez; devirli = devirsiz.")
S("s191b-b19-bagsiz-pos-iade-devirsiz", ["KS38-1", "S-SUR-1"], _S191 + [o("donem_kilitle", tarih="2026-12-31")] + _R191, {"A": dict(_E191)},
  aciklama="Bakım 19 İ19-1: s191a'nın devirsiz eşi.")

# ------------------------------------------------------------------------------------------------ S192 — İ19-1 (1.1 (iii)): taksit kartına bağlı POS tahsilatı
_S192 = [o("satis_faturasi", "2026-10-01", id="KF", cari="C1", M=60000, K=0),
         o("taksit_karti", "2026-10-01", id="TK1", cari="C1", kaynak="fatura", fatura="KF", toplam=60000,
           taksitler=[{"vade": "2026-11-01", "tutar": 20000}, {"vade": "2026-12-01", "tutar": 20000}, {"vade": "2027-01-01", "tutar": 20000}]),
         o("tahsilat", "2026-12-05", id="P1", cari="C1", yol="pos", pos="POS1", tutar=40000, komisyon=0, valor="2026-12-06", taksit_karti="TK1")]
_R192 = [o("pos_iade", "2027-01-08", id="PI1", cari="C1", tahsilat="P1", tutar=15000),
         R("g8", "gecikmis", cari="C1", tarih="2027-01-08"), R("g20", "gecikmis", cari="C1", tarih="2027-01-20"), MZ("mz", "2027-01-01", "2027-01-31")]
# ELLE: TK1 3 × 200; 05.12 kartın POS tahsilatı 400 → 01.11 ve 01.12 taksitleri kapanır; 01.01 200 açık. Kilit / devir 31.12. 08.01 iade 150 → KS38-1 = A (taksit kartlı da): kartın
#   kapanışları DEĞİŞMEZ, ayrı kalem 150 vade 08.01. 08.01 gecikmiş 200 (01.01 taksiti); 20.01 350; 120|C1 600 − 400 + 150 = 350; 102.B1 400 − 150 = 250. Kart (08.01): 0 / 0 / 200.
_E192 = {"redler": [], "g8/gecikmis": 20000, "g20/gecikmis": 35000, "mz/satirlar/120|C1/bakiye": 35000, "mz/satirlar/102.B1/bakiye": 25000}
# Ders 59 — hangi yanlış kod geçerdi: kartın taksitini yeniden açan kod (B173) 01.12 taksiti 150 açık → g8 350 → kırmızı; SUS'u süren kod g8 None → kırmızı; kalemi 05.12 vadeli yazan kod
# g8 350 → kırmızı. Kart taksitlerinin devirli gösterimi (İ17-4) yalnız devirsizde karşılaştırılır.
S("s192a-b19-kartli-pos-iade-devirli", ["KS38-1", "S-SUR-1", "EK-1 M2"], _S192 + [o("devir", K="2026-12-31", bugun="2027-01-02", ad="devir")] + _R192, {"A": dict(_E192)},
  aciklama="Bakım 19 İ19-1 (iii): taksit kartına bağlı POS tahsilatının devirden sonraki iadesi ayrı borç kalemi; kartın taksitleri açılmaz.")
S("s192b-b19-kartli-pos-iade-devirsiz", ["KS38-1", "S-SUR-1"], _S192 + [o("donem_kilitle", tarih="2026-12-31")] + _R192 + [R("kt", "kartlar", cari="C1", tarih="2027-01-08")],
  {"A": dict(_E192, kt={"TK1": {"kapali": False, "taksitler": [{"vade": "2026-11-01", "tutar": 20000, "kalan": 0}, {"vade": "2026-12-01", "tutar": 20000, "kalan": 0},
                                                                  {"vade": "2027-01-01", "tutar": 20000, "kalan": 20000}]}})},
  aciklama="Bakım 19 İ19-1 (iii): s192a'nın devirsiz eşi (kartın taksit listesiyle).")

# ------------------------------------------------------------------------------------------------ S193 — İ19-2 (1.2 KS38-2 = B): kilit kaldırılınca / tahsilattan önceye alınınca kalem kalkar
_S193 = [o("satis_faturasi", "2026-09-20", id="F2", cari="C1", M=50000, K=0, vade="2026-09-20"),
         o("tahsilat", "2026-10-05", id="P2", cari="C1", yol="pos", pos="POS1", tutar=50000, komisyon=0, valor="2026-10-06", fatura="F2"),
         o("donem_kilitle", tarih="2026-10-31"),
         o("pos_iade", "2026-11-05", id="PI2", cari="C1", tahsilat="P2", tutar=10000)]
_R193 = [R("g", "gecikmis", cari="C1", tarih="2026-12-02"), R("af", "acik_faturalar", cari="C1", tarih="2026-12-02"), MZ("mz", "2026-01-01", "2026-12-31")]
_F2A = [{"fatura": "F2", "kalan": 10000, "vade": "2026-09-20", "tarih": "2026-09-20"}]
# ELLE (girdi 1.2'nin d85 C2 örneği): 05.11 iade yazıldığında tahsilat (05.10) ≤ kilit 31.10 → ayrı kalem. (a) kilit 03.10'a geri alınır — tahsilat artık kilitli dönemde değil → KS38-2 = B:
#   kalem KALKAR, iade asıl faturayı açar (S-SUR-1 = B): F2 100 açık, KENDİ vadesi 20.09 → 02.12 gecikmiş 100; 120|C1 100. (b) kilit tamamen kaldırılır → (a) ile aynı.
#   (c) kilit 20.10'a geri alınır — tahsilat (05.10) hâlâ kilitli dönemde → kalem KALIR: Açık Faturalar boş, gecikmiş 100 (kalem vadesi 05.11). (ç) kilit 03.10'a geri alınıp yeniden 31.10'a
#   getirilir → kalemin geri dönmesi kararda yok — KULLANICIYA SORULMALI KS39-1, kâhin SUSAR (o carinin kalem raporları None); defter iki okumada aynı (120|C1 100).
# Ders 59 — hangi yanlış kod geçerdi: kalemi kilit değişse de tutan kod (B174 — KS38-2 A) (a) / (b)'de af boş → kırmızı; kilidin HER geri alınışında kalemi kaldıran kod (c)'de af [F2] →
# kırmızı; iki okumadan birini sessizce seçen kod (B175) (ç)'de değer yazar → kırmızı. Gecikmiş (a) ↔ (c) AYNI (100) — ayrım Açık Faturalar'da.
S("s193a-b19-kilit-tahsilattan-once", ["KS38-2", "S-SUR-1", "EK-2B 28"], _S193 + [o("donem_kilidi_ac", tarih="2026-10-03")] + _R193,
  {"A": {"redler": [], "g/gecikmis": 10000, "af": _F2A, "mz/satirlar/120|C1/bakiye": 10000}},
  aciklama="Bakım 19 İ19-2 (a): POS iadesinden sonra kilit tahsilattan önceye alınır — ayrı kalem kalkar, iade faturayı kendi vadesiyle açar.")
S("s193b-b19-kilit-kaldirilir", ["KS38-2", "S-SUR-1", "EK-2B 28"], _S193 + [o("donem_kilidi_ac")] + _R193,
  {"A": {"redler": [], "g/gecikmis": 10000, "af": _F2A, "mz/satirlar/120|C1/bakiye": 10000}},
  aciklama="Bakım 19 İ19-2 (b): POS iadesinden sonra kilit tamamen kaldırılır — (a) ile aynı.")
S("s193c-b19-kilit-araya-alinir", ["KS38-2", "S-SUR-1"], _S193 + [o("donem_kilidi_ac", tarih="2026-10-20")] + _R193,
  {"A": {"redler": [], "g/gecikmis": 10000, "af": [], "mz/satirlar/120|C1/bakiye": 10000}},
  aciklama="Bakım 19 İ19-2 (c): kilit tahsilatla iade arasına geri alınır — tahsilat kilitli dönemde kalır, ayrı kalem kalır.")
# bakım 20 — KS39-1 = A (KULLANICI 11.12; README İ20-7): SUS KALKTI. ELLE: kilit 03.10'dayken (ara rapor af1) tahsilat (05.10) kilitli dönemde değil → kalem kalkar, F2 100 açık (vade 20.09);
#   kilit yeniden 31.10 → tahsilat yine kilitli dönemde → ayrı kalem GERİ DÖNER (durum yalnız güncel kilide bakar — `min`): Açık Faturalar boş, gecikmiş 100 (kalem vadesi 05.11 < 02.12);
#   120|C1 100 (defter üç seçenekte aynı).
# Ders 59 — hangi yanlış kod geçerdi: "bir kez kalkan kalem kalıcı" (KS39-1 = B; mutant B183) son `af`'ı [F2 100] verir → kırmızı (gecikmiş AYIRMAZ: iki okumada 100 — F2 vadesi 20.09 da
#   02.12'den önce); kilidi hiç izlemeyen (yazılış kilidinde kalan — B174) kod ara `af1`'i [] verir → kırmızı; bakım 19'un SUS'u (B182) `g` / `af`'ı None verir → kırmızı.
S("s193d-b19-kilit-geri-sonra-ileri-sus", ["KS38-2", "KS39-1"],
  _S193 + [o("donem_kilidi_ac", tarih="2026-10-03"), R("af1", "acik_faturalar", cari="C1", tarih="2026-12-02"), o("donem_kilitle", tarih="2026-10-31")] + _R193,
  {"A": {"redler": [], "af1": _F2A, "g/gecikmis": 10000, "af": [], "mz/satirlar/120|C1/bakiye": 10000}},
  aciklama="Bakım 19 İ19-2 (ç) / bakım 20 İ20-7: kilit geri alınıp yeniden tahsilatı kapsayan güne getirilir — KS39-1 = A: ayrı kalem geri döner, fatura açık görünmez.")

# ------------------------------------------------------------------------------------------------ S194 — İ19-3 (1.5 S-KTAPOS-1 = B): devirli dosyada POS iadesinin üst sınırı kaydın bütünü
_S194 = [o("satis_faturasi", "2026-10-15", id="F1", cari="C1", M=120000, K=0),
         o("tahsilat", "2026-10-15", id="P1", cari="C1", yol="pos", pos="POS1", tutar=120000, komisyon=0, valor="2026-10-16", fatura="F1")]
_R194 = [o("pos_iade", "2027-01-10", id="PI1", cari="C1", tahsilat="P1", tutar=30000),
         o("pos_iade", "2027-01-15", id="PI2", cari="C1", tahsilat="P1", tutar=50000),
         o("pos_iade", "2027-01-20", id="PI3", cari="C1", tahsilat="P1", tutar=45000),
         R("g12", "gecikmis", cari="C1", tarih="2027-01-12"), R("g25", "gecikmis", cari="C1", tarih="2027-01-25"), MZ("mz", "2027-01-01", "2027-01-31")]
# ELLE (kararın sayıları; POS taksitli değil — taksit taksit valör dilde yok, tek valör 16.10 → tamamı 2026'da bankada, devirle hiçbir kısmı taşınmaz): 10.01 iade 300 ve 15.01 iade 500
#   kabul (toplam 800 ≤ kaydın bütünü 1.200); 20.01 iade 450 → 1.250 > 1.200 → RET POS_IADE_ASIMI. F1 kilitli / devredilmiş dönemde kapandı → iki ayrı kalem (vade 10.01 / 15.01):
#   12.01 gecikmiş 300; 25.01 800; 120|C1 800; 102.B1 1.200 − 800 = 400.
_E194 = {"redler": ["POS_IADE_ASIMI"], "g12/gecikmis": 30000, "g25/gecikmis": 80000, "mz/satirlar/120|C1/bakiye": 80000, "mz/satirlar/102.B1/bakiye": 40000}
# Ders 59 — hangi yanlış kod geçerdi: sınırı devirle taşınan kısımdan (0) alan kod (B176 — S-KTAPOS-1 A) devirli dosyada üç iadeyi de RET eder → redler / g12 / 120 kırmızı; sınırı
# sayıp arşivdeki iadeleri saymayan kod burada AYIRMAZ (iadeler yeni yılda) — o ayrım s190'da (B172).
S("s194a-b19-pos-iade-siniri-kaydin-butunu-devirli", ["S-KTAPOS-1", "S-SUR-1", "EK-1 M2"], _S194 + [o("devir", K="2026-12-31", bugun="2027-01-02", ad="devir")] + _R194, {"A": dict(_E194)},
  aciklama="Bakım 19 İ19-3: devirli dosyada POS iadelerinin üst sınırı tahsilat kaydının bütünü (taşınan kısım değil); aşan iade RET.")
S("s194b-b19-pos-iade-siniri-kaydin-butunu-devirsiz", ["S-KTAPOS-1", "S-SUR-1"], _S194 + [o("donem_kilitle", tarih="2026-12-31")] + _R194, {"A": dict(_E194)},
  aciklama="Bakım 19 İ19-3: s194a'nın devirsiz eşi.")

# ------------------------------------------------------------------------------------------------ S195 — İ19-4 (1.6 S-KTAPOS-2 = A): kayıt / stok POS'u yeni yıla taşınır (yakınsama)
_S195 = [o("alis_faturasi", "2026-11-01", id="A0", cari="T1", fatura_turu="stok", M=100000, K=0, kalemler=[{"urun": "U1", "miktar": 10}]),
         o("tahsilat", "2026-12-01", id="P1", kaynak="kayit", yol="pos", pos="POS1", tutar=30000, komisyon=0, valor="2026-12-20"),
         o("tahsilat", "2026-12-01", id="P2", kaynak="kayit", yol="pos", pos="POS1", tutar=60000, komisyon=0, valor="2027-01-20"),
         o("tahsilat", "2026-12-10", id="P3", kaynak="stok", yol="pos", pos="POS1", tutar=50000, komisyon=0, valor="2027-01-05", urun="U1", miktar=1)]
_R195 = [MZ("mz4", "2027-01-01", "2027-01-04"), MZ("mz", "2027-01-01", "2027-01-31")]
# ELLE (girdi 2.4'ün verisine yakınsama — kayıt POS'u 900 = 3 × 300 taksitli ve ilk taksit 20.12 bankada; dilde taksit taksit valör YOK → iki kayıt: 300 valörü 20.12, 600 valörü 2027;
#   stok POS 500 valörü 05.01.2027; komisyon 0): K'de 102.B1 300 (P1), 108.POS1 600 + 500 = 1.100. Devir YAPILIR (S-KTAPOS-2 = A); bekleyen POS açılışı yalnız bankaya GEÇMEMİŞ kısım:
#   108.POS1 1.100 (P1 bankada — açılışa girmez). 04.01: 108 1.100, 102 300. 05.01 P3 → 102 800; 20.01 P2 → 102 1.400, 108 0.
_E195 = {"redler": [], "mz4/satirlar/108.POS1/bakiye": 110000, "mz4/satirlar/102.B1/bakiye": 30000,
         "mz/satirlar/108.POS1/bakiye": 0, "mz/satirlar/102.B1/bakiye": 140000}
# Ders 59 — hangi yanlış kod geçerdi: bankaya geçmiş kaynaklı POS'u da açılışa alan kod (B177) 108 açılışı 1.400 → mz4 ve mz kırmızı; kaynaklı POS'ta devri reddeden kod (B168) redler kırmızı;
# bekleyen POS'u hiç taşımayan kod mz4 108 0 → kırmızı.
S("s195a-b19-kayit-stok-pos-devirli", ["S-KTAPOS-2", "S-KTAX-1", "İ16-7", "dil eki §4 (e)", "EK-1 M2"],
  _S195 + [o("devir", K="2026-12-31", bugun="2027-01-02", ad="devir")] + _R195, {"A": dict(_E195, **{"devir/yeni_acilis/108.POS1": 110000})},
  aciklama="Bakım 19 İ19-4: kayıt ve stok POS tahsilatlarının bankaya geçmemiş kısmı yeni yıla taşınır; bankaya geçmiş kısım açılışa girmez.")
S("s195b-b19-kayit-stok-pos-devirsiz", ["S-KTAPOS-2", "dil eki §4 (e)"], _S195 + [o("donem_kilitle", tarih="2026-12-31")] + _R195, {"A": dict(_E195)},
  aciklama="Bakım 19 İ19-4: s195a'nın devirsiz eşi.")

# ------------------------------------------------------------------------------------------------ S196 — İ19-7 (1.7 BAŞ MİMAR KARARI): K'de açık iade belgesi yeni yıla kendi kalemiyle
_S196 = [o("alis_faturasi", "2026-11-05", id="A1", cari="T1", fatura_turu="stok", M=40000, K=0, kalemler=[{"urun": "U1", "miktar": 4}]),
         o("satis_faturasi", "2026-11-10", id="F1", cari="C1", M=50000, K=0),
         o("satis_faturasi", "2026-11-10", id="F3", cari="C3", M=50000, K=0),
         o("tahsilat", "2026-11-20", cari="C1", yol="havale", banka="B1", tutar=50000, fatura="F1"),
         o("tahsilat", "2026-11-20", cari="C3", yol="havale", banka="B1", tutar=45000, fatura="F3"),
         o("odeme", "2026-11-20", cari="T1", yol="havale", banka="B1", tutar=40000, fatura="A1"),
         o("satis_iade_faturasi", "2026-12-01", id="I1", cari="C1", M=12000, K=0, asil_fatura="F1"),
         o("satis_iade_faturasi", "2026-12-01", id="I3", cari="C3", M=12000, K=0, asil_fatura="F3"),
         o("alis_iade_faturasi", "2026-12-05", id="R1", cari="T1", M=10000, K=0, asil_fatura="A1", kalemler=[{"urun": "U1", "miktar": 1}])]
_R196 = [R("ak1", "acik_kalemler", cari="C1", tarih="2027-01-10"), R("ak3", "acik_kalemler", cari="C3", tarih="2027-01-10"), R("akt", "acik_kalemler", cari="T1", tarih="2027-01-10"),
         R("ak1b", "acik_kalemler", cari="C1", tarih="2027-02-15"), R("akt2", "acik_kalemler", cari="T1", tarih="2027-02-15"), MZ("mz", "2027-01-01", "2027-01-31")]
# ELLE (girdi 1.7'nin verisi): (a) C1: F1 500, tahsilat 500 (bağlı) → F1 kapalı; 01.12 iade 120 F1'e bağlı → F1'in açığı 0, iadenin tamamı açık iade kalemi (alacak yönü) iade:I1 −120,
#   belge tarihi / vadesi 01.12. (b) C3: F3 500, tahsilat 450 → F3 50 açık; iade 120 → F3'ün açığı 50 kapanır (bağ), fazla 70 açık iade kalemi iade:I3 −70. (c) T1: alış 400, ödeme 400 →
#   A1 kapalı; 05.12 alıştan iade 100 → açık iade kalemi (borç yönü — tedarikçiden alacak) iade:R1 +100. Devir 31.12: üç iade belgesi kalemi AYRI, kendi kimliği / türü / tarihi / vadesiyle
#   (devirli = devirsiz; 1.7 BAŞ MİMAR — İ17-7). İki bakış günü aynı (vade geçmiş, hareket yok). 120|C1 −120, 120|C3 −70, 320|T1 +100.
_AK1 = [{"k": "iade:I1", "tur": "iade", "kalan": -12000, "vade": "2026-12-01", "tarih": "2026-12-01"}]
_AKT = [{"k": "iade:R1", "tur": "iade", "kalan": 10000, "vade": "2026-12-05", "tarih": "2026-12-05"}]
_E196 = {"redler": [], "ak1": _AK1, "ak1b": _AK1, "ak3": [{"k": "iade:I3", "tur": "iade", "kalan": -7000, "vade": "2026-12-01", "tarih": "2026-12-01"}],
         "akt": _AKT, "akt2": _AKT, "mz/satirlar/120|C1/bakiye": -12000, "mz/satirlar/120|C3/bakiye": -7000, "mz/satirlar/320|T1/bakiye": 10000}
# Ders 59 — hangi yanlış kod geçerdi: satıştan iade borcunu devirde net satıra katan kod (B179 — bakım 17 öncesi) devirli ak1 / ak3 = devir_net → kırmızı; iade belgesini devirde düşüren kod
# ak1 [] → kırmızı; (b)'de iadeyi bağsız dağıtan kod F3'ü kapatıp iade kalemini 70 yerine 70 bırakır — AYIRMAZ (tek açık kalem); fazlayı faturayı eksiye düşürerek gösteren kod ak3 'fatura:F3' → kırmızı.
S("s196a-b19-acik-iade-belgesi-devirli", ["1.7 BAŞ MİMAR", "İ17-7", "EK-1 M2"], _S196 + [o("devir", K="2026-12-31", bugun="2027-01-02", ad="devir")] + _R196, {"A": dict(_E196)},
  aciklama="Bakım 19 İ19-7: K'de açık iade belgesi (satıştan iki, alıştan bir) yeni yıla kendi kalemiyle geçer — devirli = devirsiz.")
S("s196b-b19-acik-iade-belgesi-devirsiz", ["1.7 BAŞ MİMAR", "İ17-7"], _S196 + [o("donem_kilitle", tarih="2026-12-31")] + _R196, {"A": dict(_E196)},
  aciklama="Bakım 19 İ19-7: s196a'nın devirsiz eşi.")

# ------------------------------------------------------------------------------------------------ S197 — İ19-6 (1.3 / 2.6 KS38-3 = A): kilitsiz iadede 'bağlar önce' — kart küçülmez
_S197 = [o("satis_faturasi", "2026-12-01", id="SKF", cari="C1", M=90000, K=0),
         o("taksit_karti", "2026-12-02", id="KS", cari="C1", kaynak="mevcut_borc", toplam=60000,
           taksitler=[{"vade": "2027-02-01", "tutar": 20000}, {"vade": "2027-03-01", "tutar": 20000}, {"vade": "2027-04-01", "tutar": 20000}]),
         o("tahsilat", "2026-12-10", cari="C1", yol="havale", banka="B1", tutar=30000),
         o("satis_faturasi", "2027-01-05", id="SKF2", cari="C1", M=30000, K=0),
         o("satis_iade_faturasi", "2027-01-10", id="SI", cari="C1", M=30000, K=0, asil_fatura="SKF")]
_R197 = [R("g15", "gecikmis", cari="C1", tarih="2027-01-15"), R("g0302", "gecikmis", cari="C1", tarih="2027-03-02"),
         R("g1503", "gecikmis", cari="C1", tarih="2027-03-15"), R("g1504", "gecikmis", cari="C1", tarih="2027-04-15"),
         R("ak", "acik_kalemler", cari="C1", tarih="2027-01-15")]
# ELLE (cari kâhininin d81 verisi; girdi 1.3 KS38-3 = A): SKF 900; KS 600 (3 × 200; 01.02 / 01.03 / 01.04) SKF'nin 600'ünü içine alır; 10.12 bağsız 300 SKF'nin kart dışı 300'ünü kapatır;
#   05.01 SKF2 300; 10.01 iade 300 kilit YOKKEN SKF'ye bağlı → 'bağlar önce' (karar (2) + EK-1 §1): iade SKF'nin kart dışındaki 300'ünü bağsız paradan önce kapatır, kart KÜÇÜLMEZ; 10.12 bağsız
#   300 sıradaki açık borca — kartın vadesi en önce gelen taksitlerine (01.02 200, 01.03 100) kayar. Kilit 31.12 iadeden SONRA (ölçü yazılış anı — S-K4B3-2 = B). Kart: 01.02 kalan 0,
#   01.03 100, 01.04 200 (tutarlar 200 — küçülme yok). Gecikmiş: 15.01 300 (SKF2); 02.03 400 (SKF2 + 01.03 100); 15.03 400; 15.04 600. Açık kalemler (15.01): SKF2 300, KS 100 (01.03), KS 200 (01.04).
_E197 = {"redler": [], "g15/gecikmis": 30000, "g0302/gecikmis": 40000, "g1503/gecikmis": 40000, "g1504/gecikmis": 60000,
         "ak": [{"k": "fatura:SKF2", "tur": "fatura", "kalan": 30000, "vade": "2027-01-05", "tarih": "2027-01-05"},
                {"k": "kart:KS", "tur": "taksit", "kalan": 10000, "vade": "2027-03-01", "tarih": "2026-12-02"},
                {"k": "kart:KS", "tur": "taksit", "kalan": 20000, "vade": "2027-04-01", "tarih": "2026-12-02"}],
         "kt": {"KS": {"kapali": False, "taksitler": [{"vade": "2027-02-01", "tutar": 20000, "kalan": 0}, {"vade": "2027-03-01", "tutar": 20000, "kalan": 10000},
                                                      {"vade": "2027-04-01", "tutar": 20000, "kalan": 20000}]}}}
# Ders 59 — hangi yanlış kod geçerdi: önce kartı küçülten eski sıra (B178 — bakım 18) kart taksitleri 0 / 100 / 200 TUTARLI, kalanlar aynı → gecikmiş AYNI; ayrım `kt` (taksit tutarları) ve
# `ak` (aynı) — kt kırmızı; bağsız parayı kartın SON taksitinden düşen kod 02.03'te 01.02 200 + 01.03 100 açık → g0302 600 → kırmızı; kilitsiz iadeye kilit kuralını uygulayan kod SKF2'yi kapatır →
# g15 0 → kırmızı.
S("s197-b19-kilitsiz-iade-baglar-once", ["KS38-3", "S-K4B3-2", "karar (2)", "karar (4)"], _S197 + [o("donem_kilitle", tarih="2026-12-31")] + _R197 + [R("kt", "kartlar", cari="C1", tarih="2027-01-15")],
  {"A": dict(_E197)}, aciklama="Bakım 19 İ19-6: kilitsiz yazılan iadede bağ hedefin bağsız kapanmış kısmını kart küçülmesinden önce geri alır — kart küçülmez, bağsız para taksitlere kayar.")


# ================================================================================================ kâhin bakımı 20 / K-D 8 (2.5.3; README İ20-1 … İ20-7)
# Beklenenler ELLE (model koşulmadan; hesap yorumlarda). K = 2026, devir günü 05.02.2027 (girdi 1.4). İki saat dilimi: tarihler saat taşımaz (dil gün düzeyinde); ay / yıl dönümü
# günleri (31.12, 01.01) bilerek kullanıldı (ders 13).
_K11 = [o("satis_faturasi", "2026-11-10", id="F1", cari="C1", M=100000, K=20000), o("kdv_mahsup", ay="2026-11")]
_K12 = [o("satis_faturasi", "2026-12-05", id="F2", cari="C1", M=50000, K=10000),
        o("alis_faturasi", "2026-12-06", id="A1", cari="T1", fatura_turu="gider", gider_turu="genel", M=30000, K=6000),
        o("kdv_mahsup", ay="2026-12")]
_F3 = o("satis_faturasi", "2027-01-10", id="F3", cari="C1", M=20000, K=4000)
_ADIM_K1 = [o("kdv_mahsup_geri_al", ay="2027-01"), o("kdv_mahsup_geri_al", ay="2026-12"), o("kdv_mahsup", ay="2026-12"), o("kdv_mahsup", ay="2027-01")]
_D1 = o("devir", K="2026-12-31", bugun="2027-02-05", ad="d1")
_D2 = o("devir", K="2026-12-31", bugun="2027-02-05", ad="d2")
_MZ27 = MZ("mz", "2027-01-01", "2027-02-05")
# bakım 23 (README İ23-2): 2.5.5'te mahsuplu Aralık'ın alışı iptal edilemez → bu bakım 20 – 22 senaryolarındaki iptal `yedekten` (güncellemeden ÖNCE iptal edilmiş; iz bırakmaz) — sayılar DEĞİŞMEDİ
# K kapanışı (iptal eşlerinde): Kasım H 200 → 360 200. Aralık ilk mahsup H 100, İ 60 → 360 40. A1 İPTAL (kayıt türetmeden düşer; mahsup fişinin A 191 60'ı kalır) → Aralık 191 etiketi −60.
# Adımlardan sonra Aralık yeniden mahsup: H 100, İ 0, D 0 → 360 100. K'de 360 −300, 191 / 391 / 190 0; 120|C1 1.200 + 600 = 1.800; 320|T1 0 (A1 iptal); 590 −(1.000 + 500) = −1.500.
_YA_IPTAL = {"120|C1": 180000, "360": -30000, "590": -150000}

# ------------------------------------------------------------------------------------------------ S198 — İ20-2 (1.2 S-KDVB-1 / S-DKDUZ-1 yolu (a)): Ocak mahsubu devirden önce, SONRA Aralık
# azalışı, SONRA Ocak'a mahsuptan sonra alış. ELLE (a1, alış 400 + 80): Ocak ilk mahsup H 40, İ 0 → 360 40 (Ocak etiketi; Aralık artığını DÜŞMEZ — M8-4 / §4 (10)). A1 iptal → Aralık 191 −60
#   → devir d1 RET DEVIR_KDV_MAHSUBU ["2026-12"] (İ16-1; Ocak'ın +80'i K+1 ayıdır, ölçüye girmez, "karşılama" YOK). Adımlar: Ocak Geri Al → Aralık Geri Al → Aralık yeniden (360 100) → Ocak
#   yeniden (H 40, İ 80, D 0 → net +40 → 190 borç 40 — devreden 40, ödenecek 0) → d2 GEÇER. Yeni yıl (devirli = devirsiz): 360 −300 (Ocak 0), 190 40, 191 / 391 0 (dönem etiketli artık yok),
#   120|C1 1.800 + 240 = 2.040, 320|T1 −480. Net KDV 300 − 40 = 260 = Hesaplanan 340 − İndirilecek 80 (girdinin S-DKDUZ-1 A sayısı).
#   (a2, alış 100 + 20): Ocak yeniden H 40, İ 20 → 360 +20 (ödenecek 20, devreden 0) → 360 −320, 190 0, 320|T1 −120.
# Ders 59 — hangi yanlış kod geçerdi: "K+1'e mahsuptan sonra gelen artış azalışı karşılar" kodu (B184) a1'de (80 ≥ 60) d1'i geçirir → redler kırmızı; a2'de (20 < 60) durdurur → a2 o kodu
#   AYIRMAZ (bilerek: a1 ↔ a2 o ölçüyü ayırır). "K+1 mahsubu varsa karşılandı" kodu (B181) ikisinde de d1'i geçirir. Adımlardan sonra da durduran kod (B187) d2'yi reddeder → redler kırmızı.
#   190 40 ↔ 360 −320: devreden ↔ ödenecek ayrımı (net / D formülü).
_S198 = _K11 + _K12 + [_F3, o("kdv_mahsup", ay="2027-01"), o("iptal", kaynak="A1", yedekten=True)]
_YA198 = dict(_YA_IPTAL)
S("s198a1-b20-ocak-mahsup-sonra-azalis-buyuk-alis", ["S-KDVB-1", "S-DKDUZ-1", "S-DKSON-1", "İ16-1", "M8-4"],
  _S198 + [o("alis_faturasi", "2027-01-20", id="A2", cari="T1", fatura_turu="gider", gider_turu="genel", M=40000, K=8000), _D1] + _ADIM_K1 + [_D2, _MZ27],
  {"A": {"redler": ["DEVIR_KDV_MAHSUBU"], "redler/0/aylar": ["2026-12"], "d2/yeni_acilis": _YA198, "d2/arsiv_kapanis": _YA198,
         "mz/satirlar/360/bakiye": -30000, "mz/satirlar/190/bakiye": 4000, "mz/satirlar/191/bakiye": 0, "mz/satirlar/391/bakiye": 0,
         "mz/satirlar/120|C1/bakiye": 204000, "mz/satirlar/320|T1/bakiye": -48000}},
  aciklama="Bakım 20 İ20-2 (a1): K+1 mahsubundan sonra Aralık azalışı + Ocak'a büyük alış — devir durur; adımlardan sonra devirli = devirsiz, yeni yılda Aralık artığı yok.")
S("s198a1d-b20-ocak-mahsup-sonra-azalis-buyuk-alis-devirsiz", ["S-KDVB-1", "S-DKDUZ-1"],
  _S198 + [o("alis_faturasi", "2027-01-20", id="A2", cari="T1", fatura_turu="gider", gider_turu="genel", M=40000, K=8000)] + _ADIM_K1 + [_MZ27],
  {"A": {"redler": [], "mz/satirlar/360/bakiye": -30000, "mz/satirlar/190/bakiye": 4000, "mz/satirlar/191/bakiye": 0, "mz/satirlar/391/bakiye": 0,
         "mz/satirlar/120|C1/bakiye": 204000, "mz/satirlar/320|T1/bakiye": -48000}},
  aciklama="Bakım 20 İ20-2 (a1): s198a1'in devirsiz eşi (aynı adımlar, devir yok).")
S("s198a2-b20-ocak-mahsup-sonra-azalis-kucuk-alis", ["S-KDVB-1", "S-DKDUZ-1", "S-DKSON-1", "İ16-1", "M8-4"],
  _S198 + [o("alis_faturasi", "2027-01-20", id="A2", cari="T1", fatura_turu="gider", gider_turu="genel", M=10000, K=2000), _D1] + _ADIM_K1 + [_D2, _MZ27],
  {"A": {"redler": ["DEVIR_KDV_MAHSUBU"], "redler/0/aylar": ["2026-12"], "d2/yeni_acilis": _YA198, "d2/arsiv_kapanis": _YA198,
         "mz/satirlar/360/bakiye": -32000, "mz/satirlar/190/bakiye": 0, "mz/satirlar/191/bakiye": 0, "mz/satirlar/391/bakiye": 0,
         "mz/satirlar/120|C1/bakiye": 204000, "mz/satirlar/320|T1/bakiye": -12000}},
  aciklama="Bakım 20 İ20-2 (a2): s198a1'in küçük alışlı eşi (azalıştan küçük artış) — devir durur; adımlardan sonra Ocak ödenecek 20.")
S("s198a2d-b20-ocak-mahsup-sonra-azalis-kucuk-alis-devirsiz", ["S-KDVB-1", "S-DKDUZ-1"],
  _S198 + [o("alis_faturasi", "2027-01-20", id="A2", cari="T1", fatura_turu="gider", gider_turu="genel", M=10000, K=2000)] + _ADIM_K1 + [_MZ27],
  {"A": {"redler": [], "mz/satirlar/360/bakiye": -32000, "mz/satirlar/190/bakiye": 0, "mz/satirlar/191/bakiye": 0, "mz/satirlar/391/bakiye": 0,
         "mz/satirlar/120|C1/bakiye": 204000, "mz/satirlar/320|T1/bakiye": -12000}},
  aciklama="Bakım 20 İ20-2 (a2): s198a2'nin devirsiz eşi.")

# ------------------------------------------------------------------------------------------------ S199 — İ20-2 (1.2 S-KDVB-1 yolu (b)): Aralık azalışı Ocak mahsubundan ÖNCE
# ELLE (b1): A1 iptal (Aralık mahsubundan sonra) → Aralık 191 −60; Ocak mahsubu H 40, İ 0 → 360 40 (Aralık artığını düşmez — M8-4; programın "Ocak'ta düşüldü / karşılandı" ölçümü kural değil)
#   → d1 RET ["2026-12"] (girdinin "bugün devir geçiyor" beklentisi → A'da DURUR). Adımlar → Aralık 100, Ocak 40 → d2 geçer. 360 −340 (= girdinin devirsiz sayısı), 190 0, 191 / 391 0.
#   (b2): Ocak mahsubundan sonra 01.01.2027 alış 100 + 20 (ay / yıl dönümü günü) → Ocak yeniden H 40, İ 20 → 360 +20 → 360 −320; 320|T1 −120.
# Ders 59: karşılama istisnası (B181 — "K+1 mahsubu yazıldıysa K'nin eksi artığı durdurmaz") b1 / b2'de d1'i geçirir → kırmızı; adımlardan sonra da durduran kod (B187) d2'yi reddeder.
_S199 = _K11 + _K12 + [o("iptal", kaynak="A1", yedekten=True), _F3, o("kdv_mahsup", ay="2027-01")]
S("s199b1-b20-azalis-ocak-mahsubundan-once", ["S-KDVB-1", "S-DKSON-1", "İ16-1", "M8-4"], _S199 + [_D1] + _ADIM_K1 + [_D2, _MZ27],
  {"A": {"redler": ["DEVIR_KDV_MAHSUBU"], "redler/0/aylar": ["2026-12"], "d2/yeni_acilis": _YA_IPTAL, "d2/arsiv_kapanis": _YA_IPTAL,
         "mz/satirlar/360/bakiye": -34000, "mz/satirlar/190/bakiye": 0, "mz/satirlar/191/bakiye": 0, "mz/satirlar/391/bakiye": 0, "mz/satirlar/120|C1/bakiye": 204000}},
  aciklama="Bakım 20 İ20-2 (b1): Aralık azalışını Ocak mahsubu 'karşılasa' da devir durur; adımlardan sonra devirli = devirsiz.")
S("s199b1d-b20-azalis-ocak-mahsubundan-once-devirsiz", ["S-KDVB-1"], _S199 + _ADIM_K1 + [_MZ27],
  {"A": {"redler": [], "mz/satirlar/360/bakiye": -34000, "mz/satirlar/190/bakiye": 0, "mz/satirlar/191/bakiye": 0, "mz/satirlar/391/bakiye": 0, "mz/satirlar/120|C1/bakiye": 204000}},
  aciklama="Bakım 20 İ20-2 (b1): s199b1'in devirsiz eşi.")
S("s199b2-b20-azalis-ocak-mahsubundan-once-gec-alis", ["S-KDVB-1", "S-DKSON-1", "İ16-1"],
  _S199 + [o("alis_faturasi", "2027-01-01", id="A2", cari="T1", fatura_turu="gider", gider_turu="genel", M=10000, K=2000), _D1] + _ADIM_K1 + [_D2, _MZ27],
  {"A": {"redler": ["DEVIR_KDV_MAHSUBU"], "redler/0/aylar": ["2026-12"], "d2/yeni_acilis": _YA_IPTAL,
         "mz/satirlar/360/bakiye": -32000, "mz/satirlar/190/bakiye": 0, "mz/satirlar/191/bakiye": 0, "mz/satirlar/391/bakiye": 0, "mz/satirlar/320|T1/bakiye": -12000}},
  aciklama="Bakım 20 İ20-2 (b2): s199b1 + Ocak mahsubundan sonra 01.01 tarihli alış — devir durur; adımlardan sonra Ocak ödenecek 20.")
S("s199b2d-b20-azalis-ocak-mahsubundan-once-gec-alis-devirsiz", ["S-KDVB-1"],
  _S199 + [o("alis_faturasi", "2027-01-01", id="A2", cari="T1", fatura_turu="gider", gider_turu="genel", M=10000, K=2000)] + _ADIM_K1 + [_MZ27],
  {"A": {"redler": [], "mz/satirlar/360/bakiye": -32000, "mz/satirlar/190/bakiye": 0, "mz/satirlar/191/bakiye": 0, "mz/satirlar/391/bakiye": 0, "mz/satirlar/320|T1/bakiye": -12000}},
  aciklama="Bakım 20 İ20-2 (b2): s199b2'nin devirsiz eşi.")

# ------------------------------------------------------------------------------------------------ S200 — İ20-3 (1.3 S-O1K-1 = A): K−1 ayının azalışı K mahsuplarından SONRA
# 2025: A0 gider 100 (2025 kârı 0 — kâhinin iki yıllık dosya sınırı, bakım 17), F0 100 + 20, A00 gider 50 + 10, Aralık 2025 mahsubu (H 20, İ 10 → 360 10). 2026: Kasım F1 1.000 + 200,
# A1 200 + 40 (H 200, İ 40 → 360 160); Aralık F2 500 + 100, A2 300 + 60 (H 100, İ 60 → 360 40). SONRA A00 İPTAL → 2025-12 191 etiketi −10 (2025-12'nin etkin mahsubu var).
# ELLE: d1 RET DEVIR_KDV_MAHSUBU, aylar ["2025-12"] (azalışın ayı — karar kaydı). Adımlar: Aralık 2026 mahsubu Geri Al → yeniden: H 100, İ 60 + 2025-12 artığı (−10) = 50, D 0 → 360 50
#   (fiş B 191 10 / dönem 2025-12 satırını içerir; "azalış devredilen yılın son mahsubunda düşülür") → 2025-12 191 0 → d2 GEÇER, bilgi satırı YOK.
#   K: 120|C1 120 + 1.200 + 600 = 1.920; 320|T1 −(100 + 240 + 360) = −700; 360 −(10 + 160 + 50) = −220; 590 −(1.500 − 500) = −1.000; 191 / 391 / 190 0 (açılışta dönem etiketli 191 yok).
# Ders 59 — hangi yanlış kod geçerdi: K−1 ayını yalnız bilgi sayan eski İ16-2 (B185) d1'i geçirir (bilgi ["2025-12"]) → redler kırmızı; Aralık mahsubu artığı düşmeyen kod (B186) d2'yi de
#   reddeder → redler kırmızı; artığı yeni yıla taşıyan (durdurmayan + düşmeyen) kod yeni açılışta 191 −10 ve 360 −210 verir → d2/yeni_acilis kırmızı. `aylar`'a yeniden yapılacak
#   mahsubun ayını (2026-12) yazan okuma redler/0/aylar'da kırmızı (İ20-12: tek okuma azalışın ayı).
_S200 = [o("alis_faturasi", "2025-12-01", id="A0", cari="T1", fatura_turu="gider", gider_turu="genel", M=10000, K=0),
         o("satis_faturasi", "2025-12-10", id="F0", cari="C1", M=10000, K=2000),
         o("alis_faturasi", "2025-12-11", id="A00", cari="T1", fatura_turu="gider", gider_turu="genel", M=5000, K=1000),
         o("kdv_mahsup", ay="2025-12"),
         o("satis_faturasi", "2026-11-10", id="F1", cari="C1", M=100000, K=20000),
         o("alis_faturasi", "2026-11-12", id="A1", cari="T1", fatura_turu="gider", gider_turu="genel", M=20000, K=4000),
         o("kdv_mahsup", ay="2026-11"),
         o("satis_faturasi", "2026-12-05", id="F2", cari="C1", M=50000, K=10000),
         o("alis_faturasi", "2026-12-06", id="A2", cari="T1", fatura_turu="gider", gider_turu="genel", M=30000, K=6000),
         o("kdv_mahsup", ay="2026-12"),
         o("iptal", kaynak="A00", yedekten=True)]
_YA200 = {"120|C1": 192000, "320|T1": -70000, "360": -22000, "590": -100000}
S("s200-b20-onceki-yil-azalis-k-mahsuplarindan-sonra", ["S-O1K-1", "S-DKSON-1", "S-D4A8-2", "İ16-2", "V-01"],
  _S200 + [_D1, o("kdv_mahsup_geri_al", ay="2026-12"), o("kdv_mahsup", ay="2026-12"), _D2],
  {"A": {"redler": ["DEVIR_KDV_MAHSUBU"], "redler/0/aylar": ["2025-12"], "d2/yeni_acilis": _YA200, "d2/arsiv_kapanis": _YA200, "d2/bilgi": 0}},
  aciklama="Bakım 20 İ20-3: önceki yılın mahsuplu ayında K mahsuplarından sonra İndirilecek KDV azalışı devri durdurur; K'nin Aralık mahsubu yeniden yapılınca düşülür, devir geçer.")
S("s200d-b20-onceki-yil-azalis-devirsiz", ["S-O1K-1", "V-01"],
  _S200 + [o("kdv_mahsup_geri_al", ay="2026-12"), o("kdv_mahsup", ay="2026-12"), MZ("mz", "2026-01-01", "2026-12-31")],
  {"A": {"redler": [], "mz/satirlar/360/bakiye": -22000, "mz/satirlar/191/bakiye": 0, "mz/satirlar/391/bakiye": 0, "mz/satirlar/190/bakiye": 0,
         "mz/satirlar/120|C1/bakiye": 192000, "mz/satirlar/320|T1/bakiye": -70000}},
  aciklama="Bakım 20 İ20-3: s200'ün devirsiz eşi (K Aralık mahsubu yeniden — 2025-12 azalışı düşülür).")

# ------------------------------------------------------------------------------------------------ S201 — İ20-1 (1.1 S-DKSON-1 = A, temel yol (d)): Ocak mahsubu YOK
# (a) iptal eşi: A1 iptal (Aralık mahsubundan sonra) → Aralık 191 −60 → d1 RET ["2026-12"] (İ16-1 — bakım 19'da da RET). Geri Al → yeniden (360 100) → d2 geçer: _YA_IPTAL.
# (b) ALIŞ İADESİ eşi (bakım 18'in İ18-6 SUS'lu kolu): 31.12.2026 alıştan iade R1 100 + 20 (A1'e bağlı; Aralık mahsubundan SONRA yazıldı; belge ayı Aralık) → Aralık 191 +60 − 60 − 20 = −20
#   → d1 RET ["2026-12"]. Geri Al → yeniden: H 100, İ 60 − 20 = 40 → 360 60 → K 360 −260; 320|T1 −360 + 120 = −240; 590 −(1.500 − 300 + 100) = −1.300.
# Ders 59: azaltan eşte SUS (B180 — bakım 18) (b)'de AssertionError → kırmızı; (a) AYIRMAZ (iptal kolu bakım 18'de de RET'ti). Adımlardan sonra da durduran kod (B187) d2'de kırmızı.
#   Yeniden mahsupta iadeyi saymayan kod 360 −280 → kırmızı.
S("s201a-b20-aralik-azalis-iptal", ["S-DKSON-1", "İ16-1", "R-03"], _K11 + _K12 + [o("iptal", kaynak="A1", yedekten=True), _D1, o("kdv_mahsup_geri_al", ay="2026-12"), o("kdv_mahsup", ay="2026-12"), _D2],
  {"A": {"redler": ["DEVIR_KDV_MAHSUBU"], "redler/0/aylar": ["2026-12"], "d2/yeni_acilis": _YA_IPTAL, "d2/arsiv_kapanis": _YA_IPTAL}},
  aciklama="Bakım 20 İ20-1: Aralık mahsubundan sonra Aralık alışı iptal — devir durur; Geri Al + yeniden mahsup sonrası devir geçer.")
_YA201B = {"120|C1": 180000, "320|T1": -24000, "360": -26000, "590": -130000}
S("s201b-b20-aralik-azalis-alis-iadesi", ["S-DKSON-1", "İ16-1", "İ18-6", "R-03", "F-09"],
  _K11 + _K12 + [o("alis_iade_faturasi", "2026-12-31", id="R1", cari="T1", fatura_turu="gider", M=10000, K=2000, asil_fatura="A1"), _D1,
                 o("kdv_mahsup_geri_al", ay="2026-12"), o("kdv_mahsup", ay="2026-12"), _D2],
  {"A": {"redler": ["DEVIR_KDV_MAHSUBU"], "redler/0/aylar": ["2026-12"], "d2/yeni_acilis": _YA201B, "d2/arsiv_kapanis": _YA201B}},
  aciklama="Bakım 20 İ20-1: Aralık mahsubundan sonra 31.12 alış iadesi (bakım 18'de SUS) — devir durur; adımlardan sonra devirli = devirsiz.")

# ------------------------------------------------------------------------------------------------ S202 — İ20-1 / İ20-3 karşı örnekler (e)
# (e1) ARTIŞ: Aralık mahsubundan sonra 31.12 alış 100 + 20 (İndirilecek ARTAR, 191 Aralık +20) → d1 RET ["2026-12"] (S-DKD2-2 = A — bugünkü gibi; s188 Hesaplanan artışı); adımlar → H 100, İ 80
#   → 360 20 → K 360 −220, 320|T1 −360 − 120 = −480, 590 −(1.500 − 300 − 100) = −1.100.
# (e2) azalış mahsuptan ÖNCE: A1 iptal, SONRA Aralık mahsubu (H 100, İ 0 → 360 100) → devir GEÇER, ret yok; _YA_IPTAL.
# (e3) mahsupsuz önceki yıl ayı (İ16-2 — DEĞİŞMEZ): 2025-12 F0 100 + 20 ve A0 gider 100, mahsup YOK → devir geçer, bilgi ONCEKI_YIL_KDV_MAHSUBU_YAPILMAMIS ["2025-12"];
#   açılışta 391 −20 dönem etiketli (N-13, M8-3).
# (e4) önceki yılın mahsuplu ayında azalış K'nin Aralık mahsubundan ÖNCE: s200'ün 2025'i; A00 iptal 2026 Kasım mahsubundan önce → Kasım mahsubu (Aralık değil) 2025-12 artığını DÜŞMEZ (V-01 /
#   M8-2); Aralık mahsubu düşer: H 100, İ 60 − 10 = 50 → 360 50 → devir GEÇER, ret yok, bilgi yok; K 360 −220 (s200 ile aynı son durum, adımsız).
# Ders 59: (e2) "azalışı mahsuptan önce de durduran" (her iptali sayan) kod redler kırmızı; (e3) "K−1'in mahsupsuz ayını da durduran" (B170) redler kırmızı; (e4) Aralık mahsubunun düşmesini
#   yalnız Geri Al'dan sonraki yeniden mahsuba bağlayan kod 2025-12 −10'u açılışa taşır / devri durdurur → kırmızı; "K−1 artığını her K mahsubu düşer" okuması (Kasım düşer) burada yıl
#   sonunda AYNI sayıyı verir — AYIRAMAZ (aylık 360 dağılımı mizanda görünmez; bilerek).
S("s202e1-b20-aralik-artis", ["S-DKD2-2", "İ16-1"],
  _K11 + _K12 + [o("alis_faturasi", "2026-12-31", id="A3", cari="T1", fatura_turu="gider", gider_turu="genel", M=10000, K=2000), _D1,
                 o("kdv_mahsup_geri_al", ay="2026-12"), o("kdv_mahsup", ay="2026-12"), _D2],
  {"A": {"redler": ["DEVIR_KDV_MAHSUBU"], "redler/0/aylar": ["2026-12"], "d2/yeni_acilis": {"120|C1": 180000, "320|T1": -48000, "360": -22000, "590": -110000}}},
  aciklama="Bakım 20 İ20-1 karşı örnek: mahsuptan sonra İndirilecek ARTIŞI devri durdurur (S-DKD2-2 = A, bugünkü gibi).")
S("s202e2-b20-azalis-mahsuptan-once", ["S-DKSON-1", "İ16-1"],
  _K11 + _K12[:2] + [o("iptal", kaynak="A1", yedekten=True), o("kdv_mahsup", ay="2026-12"), _D1],
  {"A": {"redler": [], "d1/yeni_acilis": _YA_IPTAL}},
  aciklama="Bakım 20 İ20-1 karşı örnek: azalış mahsuptan ÖNCE — devir durmaz.")
S("s202e3-b20-mahsupsuz-onceki-yil-bilgi", ["S-D4A8-2", "İ16-2"],
  [o("alis_faturasi", "2025-12-01", id="A0", cari="T1", fatura_turu="gider", gider_turu="genel", M=10000, K=0),
   o("satis_faturasi", "2025-12-10", id="F0", cari="C1", M=10000, K=2000)] + _K11 + _K12 + [_D1],
  {"A": {"redler": [], "d1/bilgi/0/kod": "ONCEKI_YIL_KDV_MAHSUBU_YAPILMAMIS", "d1/bilgi/0/aylar": ["2025-12"],
         "d1/yeni_acilis": {"120|C1": 192000, "320|T1": -46000, "391": -2000, "360": -24000, "590": -120000}}},
  aciklama="Bakım 20 İ20-3 karşı örnek: mahsupsuz önceki yıl ayı devri durdurmaz — bilgi (İ16-2 aynen).")
S("s202e4-b20-onceki-yil-azalis-k-mahsuplarindan-once", ["S-O1K-1", "V-01", "M8-2"],
  _S200[:4] + [o("iptal", kaynak="A00", yedekten=True)] + _S200[4:10] + [_D1],
  {"A": {"redler": [], "d1/yeni_acilis": _YA200, "d1/bilgi": 0}},
  aciklama="Bakım 20 İ20-3 karşı örnek: önceki yılın mahsuplu ayındaki azalış K'nin Aralık mahsubundan önce — Aralık mahsubunda düşülür, devir geçer.")

# ------------------------------------------------------------------------------------------------ S203 — İ20-5 (2 S-BRLD-1 = A): K'de açık ALIŞTAN İADE kaleminin günü belge günü
# ELLE (kararın verisi; KDV 0 — KDV ayı devri durdurmasın): A1 alış 1.000 (01.12), 02.12 havale 1.000 A1'e bağlı (kapalı); 16.12 alıştan iade R1 120 A1'e bağlı → A1'in kendi açığı 0, 120 bağsız
#   fazla, T1'de açık borç yok → açık İADE kalemi (borç yönlü: tedarikçi bize 120 borçlu; vade = belge günü 16.12 — S1 A). Devir açık kalemi `iade:R1` belge_tarihi 2026-12-16, vade 2026-12-16;
#   320|T1 +120. 05.01.2027 (rapor günü): açık kalemler [iade:R1 120, 16.12], gecikmiş 120 (vade 16.12 < 05.01); devirli = devirsiz.
# Ders 59 — hangi yanlış kod geçerdi: açık iade kaleminin gününü devir günü / rapor günü yazan kod (B189) belge_tarihi ve ak/0/tarih'te 2027-01-01 / 2027-01-05 → kırmızı; iade kalemini net satıra
#   katan kod (B179) k "devir_net:T1" → kırmızı; vadesini rapor gününe düşüren okuma gecikmişi 0 verir → kırmızı.
_S203 = [o("banka_acilis", "2026-01-01", banka="B1", tutar=500000),
         o("alis_faturasi", "2026-12-01", id="A1", cari="T1", fatura_turu="gider", gider_turu="genel", M=100000, K=0),
         o("odeme", "2026-12-02", cari="T1", yol="havale", banka="B1", tutar=100000, fatura="A1"),
         o("alis_iade_faturasi", "2026-12-16", id="R1", cari="T1", fatura_turu="gider", M=12000, K=0, asil_fatura="A1")]
_R203 = [R("ak", "acik_kalemler", cari="T1", tarih="2027-01-05"), R("g", "gecikmis", cari="T1", tarih="2027-01-05")]
_E203 = {"ak": [{"k": "iade:R1", "tur": "iade", "kalan": 12000, "vade": "2026-12-16", "tarih": "2026-12-16"}], "g/gecikmis": 12000}
S("s203a-b20-acik-alis-iadesi-belge-gunu-devirli", ["S-BRLD-1", "İ16-15", "İ17-7", "EK-1 M2"], _S203 + [o("devir", K="2026-12-31", bugun="2027-01-05", ad="devir")] + _R203,
  {"A": dict(_E203, **{"redler": [], "devir/acilis/acik_kalemler": [{"cari": "T1", "k": "iade:R1", "tur": "iade", "kalan": 12000, "vade": "2026-12-16", "belge_tarihi": "2026-12-16"}],
                       "devir/yeni_acilis/320|T1": 12000})},
  aciklama="Bakım 20 İ20-5: K'de açık alıştan iade belgesi devirde kendi belge günüyle açık kalem; devirli = devirsiz.")
S("s203b-b20-acik-alis-iadesi-belge-gunu-devirsiz", ["S-BRLD-1"], _S203 + _R203, {"A": dict(_E203, redler=[])},
  aciklama="Bakım 20 İ20-5: s203a'nın devirsiz eşi.")

# ------------------------------------------------------------------------------------------------ S204 — İ20-6 (2 S-BRLD-2 = A): şüpheli devir satırı KALEM KALEM
# ELLE (kararın verisi): F1 1.000 (20.08, vade 20.08), F2 1.000 (20.11, vade 20.11); 01.12 Şüpheliye Al 1.500 → M13 (EK-1 M13 A: M1 (a) sırası — vadesi ilk gelen önce): F1 1.000 tamamı + F2 500
#   şüpheli kuyruğuna; CH'de F2 500. Devir: şüpheli kalemleri [F1 1.000 (20.08), F2 500 (20.11)] (toplam 1.500 = şüpheli tutarı), CH açık kalemi F2 500 (20.11); 128|C1 1.500, 120|C1 500.
#   05.01.2027: gecikmiş 500 (F2), şüpheli 1.500; devirli = devirsiz.
# Ders 59 — hangi yanlış kod geçerdi: tek satırlı şüpheli devri (en eski kalemin günüyle; B188) kalemler/1 yok → kırmızı; orantılı dağılım (750 / 750) ve en yeni önce (F2 1.000 + F1 500)
#   kalemler kalanlarında kırmızı; şüpheliyi CH açık kalemi olarak da taşıyan kod (M13 B) 120|C1 2.000 → kırmızı.
_S204 = [o("satis_faturasi", "2026-08-20", id="F1", cari="C1", M=100000, K=0, vade="2026-08-20"),
         o("satis_faturasi", "2026-11-20", id="F2", cari="C1", M=100000, K=0, vade="2026-11-20"),
         o("supheliye_al", "2026-12-01", id="S1", cari="C1", tutar=150000)]
_R204 = [R("g", "gecikmis", cari="C1", tarih="2027-01-05")]
S("s204a-b20-supheli-kalem-kalem-devirli", ["S-BRLD-2", "M13", "N-12", "J-01"], _S204 + [o("devir", K="2026-12-31", bugun="2027-01-05", ad="devir")] + _R204,
  {"A": {"redler": [], "g/gecikmis": 50000, "g/supheli": 150000,
         "devir/acilis/supheli/C1/tutar": 150000,
         "devir/acilis/supheli/C1/kalemler": [{"k": "fatura:F1", "kalan": 100000, "vade": "2026-08-20", "tarih": "2026-08-20"},
                                             {"k": "fatura:F2", "kalan": 50000, "vade": "2026-11-20", "tarih": "2026-11-20"}],
         "devir/acilis/acik_kalemler": [{"cari": "C1", "k": "fatura:F2", "tur": "fatura", "kalan": 50000, "vade": "2026-11-20", "belge_tarihi": "2026-11-20"}],
         "devir/yeni_acilis/120|C1": 50000, "devir/yeni_acilis/128|C1": 150000}},
  aciklama="Bakım 20 İ20-6: şüpheli kısım devirde kalem kalem (her kalem kendi belge günü ve tutarıyla; dağılım vadesi ilk gelenden).")
S("s204b-b20-supheli-kalem-kalem-devirsiz", ["S-BRLD-2", "M13"], _S204 + _R204, {"A": {"redler": [], "g/gecikmis": 50000, "g/supheli": 150000}},
  aciklama="Bakım 20 İ20-6: s204a'nın devirsiz eşi.")

# ================================================================================================ kâhin bakımı 21 / K-D 9 (2.5.3; README İ21-1 … İ21-7)
# Beklenenler ELLE (model koşulmadan; hesap yorumlarda), model değişmeden ÖNCE commit'lendi. İki saat dilimi: tarihler saat taşımaz (dil gün düzeyinde); ay / yıl dönümü günleri (31.12, 01.01,
# 31.01) bilerek kullanıldı (ders 13).

# ------------------------------------------------------------------------------------------------ S205 — İ21-1 (1.1 kb2-1 = A): DEVİRSİZ, ADIMSIZ — Ocak mahsubu Aralık artığını İÇERMEZ
# ELLE: Kasım F1 1.000 + 200 → mahsup H 200 → 360 200. Aralık F2 500 + 100, A1 300 + 60 → mahsup H 100, İ 60 → 360 40. SONRA A1 İPTAL (madde düşer; mahsup fişinin A 191 60'ı kalır) → 191 etiketi
#   2026-12 −60. Geri Al YAPILMADAN Ocak F3 200 + 40 → Ocak mahsubu: H 40 (391@2027-01), İ 0 (191@2027-01), D 0 (190 yok) → net −40 → 360 40 (ödenecek 40, devreden 0); Aralık artığını
#   DÜŞMEZ (M8-4 / §4 (10)). Ocak mizanı (01.01–31.01): 360 devir −240, alacak 40, bakiye −280; 191 devir −60, borç 0, bakiye −60; 391 borç 40 / alacak 40, bakiye 0; 120|C1 1.200 + 600 + 240 = 2.040.
# Ders 59 — hangi yanlış kod geçerdi: kb2-1 B'yi (Ocak mahsubu Aralık'ın eksi artığını ekler) uygulayan kod Ocak'ta İ −60 → net −100 → 360 alacak 100 (bakiye −340), 191 borç 60 (bakiye 0)
#   → 360/alacak ve 191/bakiye kırmızı. "Her mahsup bütün eski artıkları düşer" okuması da aynı. Ayırt EDEMEDİĞİ: 120 / 391 (iki okumada aynı) — bilerek ayırıcı alan 360 / 191.
S("s205-b21-devirsiz-adimsiz-ocak-mahsubu-aralik-artigini-icermez", ["kb2-1 = A", "M8-4", "§4 (10)", "V-01", "S4"],
  _K11 + _K12 + [o("iptal", kaynak="A1", yedekten=True), _F3, o("kdv_mahsup", ay="2027-01"), MZ("mz", "2027-01-01", "2027-01-31")],
  {"A": {"redler": [], "mz/satirlar/360/alacak": 4000, "mz/satirlar/360/bakiye": -28000, "mz/satirlar/191/borc": 0, "mz/satirlar/191/bakiye": -6000,
         "mz/satirlar/391/bakiye": 0, "mz/satirlar/190/bakiye": 0, "mz/satirlar/120|C1/bakiye": 204000}},
  aciklama="Bakım 21 İ21-1 (kb2-1 = A): devirsiz dosyada mahsuptan sonra azalan Aralık İndirilecek KDV'si Geri Al yapılmadan Ocak mahsubuna EKLENMEZ — Aralık 191 −60 kalır.")

# ------------------------------------------------------------------------------------------------ S206 — İ21-2 (1.2 kb2-2 = A): K−2'nin mahsuplu ayındaki azalış K devrini durdurur
# 2024 (K−2): A0 gider 100 (K 0), F0 100 + 20, A00 gider 50 + 10, Aralık 2024 mahsubu (H 20, İ 10 → 360 10). 2025: hareket yok. 2026: Kasım F1 1.000 + 200, A1 200 + 40 (H 200, İ 40 → 360 160);
#   Aralık F2 500 + 100, A2 300 + 60 (H 100, İ 60 → 360 40). SONRA A00 İPTAL → 191 etiketi 2024-12 −10 (2024-12'nin etkin mahsubu var). (2024 kârı A00 iptalinden sonra 100 − 100 = 0 — kâhinin
#   önceki yıl kârı sınırı, bakım 17.)
# ELLE: devir d1 (K 31.12.2026) RET DEVIR_KDV_MAHSUBU, aylar ["2024-12"] (azalışın ayı; K / K−1'in ayı yok). Düşen fiş / adımlar İKİ OKUMA (İ21-9) → bu senaryoda adım YOK (o alanlar SUS —
#   BakimB21 birim testleri).
# Ders 59 — hangi yanlış kod geçerdi: kuralı yalnız K−1'e uygulayan kod d1'i GEÇİRİR (bilgi ONCEKI_YIL_KDV_MAHSUBU_YAPILMAMIS ["2024-12"]) → redler kırmızı; bakım 20'nin kodu SUSAR
#   (AssertionError "K−2 ve öncesinin…") → test kırmızı; `aylar`a yeniden yapılacak mahsubun ayını (2026-12 ya da 2025-12) yazan okuma redler/0/aylar'da kırmızı.
_S206 = [o("alis_faturasi", "2024-12-01", id="A0", cari="T1", fatura_turu="gider", gider_turu="genel", M=10000, K=0),
         o("satis_faturasi", "2024-12-10", id="F0", cari="C1", M=10000, K=2000),
         o("alis_faturasi", "2024-12-11", id="A00", cari="T1", fatura_turu="gider", gider_turu="genel", M=5000, K=1000),
         o("kdv_mahsup", ay="2024-12"),
         o("satis_faturasi", "2026-11-10", id="F1", cari="C1", M=100000, K=20000),
         o("alis_faturasi", "2026-11-12", id="A1", cari="T1", fatura_turu="gider", gider_turu="genel", M=20000, K=4000),
         o("kdv_mahsup", ay="2026-11"),
         o("satis_faturasi", "2026-12-05", id="F2", cari="C1", M=50000, K=10000),
         o("alis_faturasi", "2026-12-06", id="A2", cari="T1", fatura_turu="gider", gider_turu="genel", M=30000, K=6000),
         o("kdv_mahsup", ay="2026-12"),
         o("iptal", kaynak="A00", yedekten=True)]
S("s206-b21-k2-mahsuplu-ay-azalis-devri-durdurur", ["kb2-2 = A", "S-O1K-1", "İ20-3", "İ16-1"],
  _S206 + [_D1],
  {"A": {"redler": ["DEVIR_KDV_MAHSUBU"], "redler/0/aylar": ["2024-12"]}},
  aciklama="Bakım 21 İ21-2 (kb2-2 = A): K−2 yılının mahsuplu ayında mahsuptan sonra düşülmemiş İndirilecek KDV azalışı devri durdurur (aylar = azalışın ayı).")

# ------------------------------------------------------------------------------------------------ S207 — İ21-4 (1.4 kb2-4 = A): kalemsiz iade 999,99 TL %20 → 833,33 + 166,66
# ELLE: Kasım F1 1.000 + 200 (mahsup H 200 → 360 200). Aralık F2 1.000 + 200; 05.12 kalemsiz SATIŞ İADESİ I1 (F1'e bağlı) KDV dahil 999,99, %20: matrah = yuvarla(99.999 ÷ 1,20) = yuvarla(83.332,5)
#   = 83.333 kuruş (G-1 yarım yukarı), KDV = 99.999 − 83.333 = 16.666 → B 610 833,33, B 191 166,66 (KG-8 A), A 120|C1 999,99. Mizan 01.12–05.12: 610 borç 83.333, 191 borç 16.666, 120|C1 alacak 99.999.
#   Aralık mahsubu: H 200 (391@2026-12), İ 166,66 (191@2026-12), D 0 → net −33,34 → 360 33,34. Devir (05.01.2027): 120|C1 1.200 + 1.200 − 999,99 = 1.400,01; 360 −(200 + 33,34) = −233,34;
#   590 −(1.000 + 1.000 − 833,33) = −1.166,67. Açık kalemler (vadesi ilk gelen önce): F1 1.200 − 999,99 = 200,01 (iade asıl faturasını kapatır), F2 1.200.
# Ders 59 — hangi yanlış kod geçerdi: KDV'yi ÖNCE yuvarlayan bölme (şık B: KDV = yuvarla(99.999 × 20 / 120) = 16.667, matrah 83.332) ve yarım kuruşu AŞAĞI yuvarlayan bölme (83.332) bu
#   senaryonun M / K'sini üretmez → BakimB21 bölme değişmezi kırmızı; programda (sürücü 999,99 + %20 girer) 610 833,32 / 191 166,67, 360 −233,33, 590 −1.166,68 → kırmızı. 120 ve F1 kalanı
#   iki okumada AYNI (toplam aynı) — bilerek ayırıcı alan 610 / 191 / 360 / 590. s186'nın 150 = 125,00 + 25,00'ı iki okumada aynı (ayırmaz).
S("s207-b21-kalemsiz-iade-bolme-matrah-once", ["kb2-4 = A", "G-1", "F-07", "KG-8"],
  [o("satis_faturasi", "2026-11-10", id="F1", cari="C1", M=100000, K=20000), o("kdv_mahsup", ay="2026-11"),
   o("satis_faturasi", "2026-12-01", id="F2", cari="C1", M=100000, K=20000),
   o("satis_iade_faturasi", "2026-12-05", id="I1", cari="C1", M=83333, K=16666, asil_fatura="F1"),
   MZ("mz", "2026-12-01", "2026-12-05"), o("kdv_mahsup", ay="2026-12"), o("devir", K="2026-12-31", bugun="2027-01-05", ad="d1")],
  {"A": {"redler": [], "mz/satirlar/610/borc": 83333, "mz/satirlar/191/borc": 16666, "mz/satirlar/120|C1/alacak": 99999,
         "d1/yeni_acilis": {"120|C1": 140001, "360": -23334, "590": -116667},
         "d1/acilis/acik_kalemler/0/k": "fatura:F1", "d1/acilis/acik_kalemler/0/kalan": 20001, "d1/acilis/acik_kalemler/1/k": "fatura:F2",
         "d1/acilis/acik_kalemler/1/kalan": 120000}},
  aciklama="Bakım 21 İ21-4 (kb2-4 = A): kalemsiz iadede KDV dahil tutar bölünürken matrah önce yuvarlanır, KDV = toplam − matrah (999,99 %20 → 833,33 + 166,66).")

# ------------------------------------------------------------------------------------------------ S208 — İ21-5 (1.5 kb2-5 = A): K'nin Aralık mahsubu YOK → K−1 artığı devri durdurur; hareketsiz Aralık mahsubu düşer
# 2025: A0 gider 100 (K 0), F0 100 + 20, A00 gider 50 + 10, Aralık 2025 mahsubu (H 20, İ 10 → 360 10). 2026: YALNIZ Kasım: F1 1.000 + 200, A1 200 + 40 → Kasım mahsubu (H 200, İ 40 → 360 160);
#   Aralık 2026'da hareket YOK. SONRA A00 İPTAL → 191 etiketi 2025-12 −10.
# ELLE: d1 RET DEVIR_KDV_MAHSUBU, aylar ["2025-12"] (K'nin ayları temiz; Kasım mahsubu Aralık dışı — artığı DÜŞMEZ). Aralık 2026 mahsubu (Aralık hareketi YOK): H 0, İ 0 + 2025-12 artığı −10, D 0
#   → net −10 → fiş B 191 10 (dönem 2025-12) / A 360 10 (ödenecek 10); KDV_MAHSUP_BOS DEĞİL (artık satırı 10). d2 GEÇER, bilgi yok. Yeni açılış: 120|C1 120 + 1.200 = 1.320; 320|T1
#   −(100 + 240) = −340; 360 −(10 + 160 + 10) = −180; 590 −800 (2026 kârı 1.000 − 200; 2025 kârı 100 − 100 = 0). Devirsiz eş (aynı adım, devir yok): 2026 sonu mizanı aynı sayılar, 191 / 391 / 190 0.
# Ders 59 — hangi yanlış kod geçerdi: kb2-5 B'yi ("K'nin son yapılmış mahsubu — Kasım — K−1 artığını düşer") uygulayan kod d1'i GEÇİRİR → redler kırmızı; Aralık mahsubunu Aralık hareketi
#   olmadan reddeden kod (KDV_MAHSUP_BOS) d2'yi durdurur → redler kırmızı; artığı Aralık mahsubunda düşmeyen kod d2'yi de reddeder → kırmızı.
_S208 = [o("alis_faturasi", "2025-12-01", id="A0", cari="T1", fatura_turu="gider", gider_turu="genel", M=10000, K=0),
                     o("satis_faturasi", "2025-12-10", id="F0", cari="C1", M=10000, K=2000),
                     o("alis_faturasi", "2025-12-11", id="A00", cari="T1", fatura_turu="gider", gider_turu="genel", M=5000, K=1000),
                     o("kdv_mahsup", ay="2025-12"),
                     o("satis_faturasi", "2026-11-10", id="F1", cari="C1", M=100000, K=20000),
                     o("alis_faturasi", "2026-11-12", id="A1", cari="T1", fatura_turu="gider", gider_turu="genel", M=20000, K=4000),
                     o("kdv_mahsup", ay="2026-11"),
                     o("iptal", kaynak="A00", yedekten=True)]
_YA208 = {"120|C1": 132000, "320|T1": -34000, "360": -18000, "590": -80000}
S("s208-b21-k-aralik-mahsubu-yok-onceki-yil-artigi", ["kb2-5 = A", "S-O1K-1", "İ20-3", "V-01", "M8-2"],
  _S208 + [_D1, o("kdv_mahsup", ay="2026-12"), _D2],
  {"A": {"redler": ["DEVIR_KDV_MAHSUBU"], "redler/0/aylar": ["2025-12"], "d2/yeni_acilis": _YA208, "d2/arsiv_kapanis": _YA208, "d2/bilgi": 0}},
  aciklama="Bakım 21 İ21-5 (kb2-5 = A): K'nin yalnız Aralık dışı mahsubu varken K−1 artığı devri durdurur; Aralık hareketi olmadan yapılan Aralık mahsubu artığı düşer, devir geçer.")
S("s208d-b21-k-aralik-mahsubu-yok-onceki-yil-artigi-devirsiz", ["kb2-5 = A", "S-O1K-1", "V-01"],
  _S208 + [o("kdv_mahsup", ay="2026-12"), MZ("mz", "2026-01-01", "2026-12-31")],
  {"A": {"redler": [], "mz/satirlar/360/bakiye": -18000, "mz/satirlar/191/bakiye": 0, "mz/satirlar/391/bakiye": 0, "mz/satirlar/190/bakiye": 0,
         "mz/satirlar/120|C1/bakiye": 132000, "mz/satirlar/320|T1/bakiye": -34000}},
  aciklama="Bakım 21 İ21-5: s208'in devirsiz eşi (hareketsiz Aralık 2026 mahsubu 2025-12 artığını düşer).")

# ------------------------------------------------------------------------------------------------ S209 — İ21-6 (1.6 kb2-6 = B): aynı veride üç bağ — Kapatılacak Fatura GÜNCEL kilit; iade küçültmesi ve
# Mahsup Et YAZILIŞ kilidi. Kilit L1 31.12.2026 (bağlar bu kilit altında yazılır), sonra L2 31.01.2027'ye ilerletilir (her bağsız kapanışın gününü kapsar, bağların günlerinden ÖNCE kalır).
# C3 (Kapatılacak Fatura): KF1 03.01 100 (vade 15.01); KP 12.01 bağsız havale 100 → KF1'i kapatır; KT 05.02 havale 100 KF1'e BAĞLI (L1 altında yazıldı).
#   L1 iken (ak3a, 10.02): kapanış 12.01 > 31.12 → bağ geri alır (karar (2)): KT KF1'i kapatır, KP kendi gününde açık karşı kalem bulamaz → avans: [tahsilat:KP −100, 12.01]; not yok.
#   L2 iken (ak3b): GÜNCEL kilit 31.01 — kapanış 12.01 ≤ 31.01 < 05.02 → geri ALINMAZ (karar (3)): KF1 KP'yle kapalı, KT bağsız → avans [tahsilat:KT −100, 05.02]; not [KT → fatura:KF1 100, 05.02].
# C1 (iade küçültmesi — s162'nin verisi, YAZILIŞ kilidi): SKF 01.12 900; KS Mevcut Borç kartı 02.12 600 (3 × 200; 01.02 / 01.03 / 01.04) SKF'nin 600'ünü tüketir; 10.12 bağsız 300 SKF'nin dış 300'ünü
#   kapatır; L1; SKF2 05.01 300; SI 10.01 SKF'ye bağlı iade 300 (yazılış kilidi 31.12: SKF ≤ 31.12 < 10.01 → küçülme YOK, 10.12 kapanışı geri alınmaz) → bağsız gibi SKF2'yi kapatır. L2'den
#   sonra da yazılış kilidi 31.12 (min(31.12, 31.01)) → 10.02: gecikmiş 200 (01.02 taksiti), kart 3 × 200 kalan 200.
# C2 (Mahsup Et — YAZILIŞ kilidi): S1 05.01 400 (vade 20.01); A1 alış 10.01 150 (vade 31.03) bağsız S1'in 150'sini kapatır (kuyruk; karar (1)); S2 12.01 300 (vade 28.02); 05.02 Mahsup Et S2 ↔ A1
#   150 (L1 altında; girildiği anda Açık Faturalar'da S2 300, A1 150 açık → S-KSEML-1 sınırı içinde, KABUL). Yazılış kilidi 31.12: A1'in kapanışı 10.01 > 31.12 → geri alınır → A1 mahsuba ayrılı:
#   10.02 açık kalemler S1 400 (vade 20.01), S2 150 (vade 28.02); L2'den sonra AYNI (Mahsup Et yazılışta kalır).
# Mizan: 120|C1 900 + 300 − 300 − 300 = 600; 120|C2 400 + 300 − 150 = 550 (Mahsup Et maddesiz); 120|C3 100 − 100 − 100 = −100.
# Ders 59 — hangi yanlış kod geçerdi: HİÇBİR bağa güncel kilit (bakım 20'nin hâli) ak3b'de tahsilat:KP / 12.01 ve not [] verir → kırmızı; HER bağa güncel kilit (iade ve Mahsup Et dahil): C1'de
#   L2 (31.01) ≥ iade günü → küçülme kurulur (kart 300 küçülür, SKF2 açılır) → g1 / kt1 kırmızı; C2'de A1'in kapanışı 10.01 ≤ 31.01 < 05.02 → geri alınmaz (S-K3-1 kesilen: S1 250 + kesilen avans
#   150 + S2 150) → ak2 kırmızı. Ayırt EDEMEDİĞİ: C2'nin gecikmişi (iki okumada 400) ve Açık Faturalar'ı (fatura görünümünde A1 S1'i bağsız kapatmaz — iki okumada S1 400, S2 150) — bilerek
#   ayırıcı alan açık kalemler.
S("s209-b21-uc-bag-kilit-olcusu", ["kb2-6 = B", "BAŞ MİMAR 12.12", "S-T4-1-K", "S-K4B3-2 = B", "S-T2-1 = B", "Y11", "Y12", "karar (2)", "karar (3)", "karar (4)"], [
    o("satis_faturasi", "2026-12-01", id="SKF", cari="C1", M=90000, K=0),
    o("taksit_karti", "2026-12-02", id="KS", cari="C1", kaynak="mevcut_borc", toplam=60000,
      taksitler=[{"vade": "2027-02-01", "tutar": 20000}, {"vade": "2027-03-01", "tutar": 20000}, {"vade": "2027-04-01", "tutar": 20000}]),
    o("tahsilat", "2026-12-10", cari="C1", yol="havale", banka="B1", tutar=30000),
    o("donem_kilitle", tarih="2026-12-31"),                                                        # L1
    o("satis_faturasi", "2027-01-03", id="KF1", cari="C3", M=10000, K=0, vade="2027-01-15"),
    o("satis_faturasi", "2027-01-05", id="SKF2", cari="C1", M=30000, K=0),
    o("satis_faturasi", "2027-01-05", id="S1", cari="C2", M=40000, K=0, vade="2027-01-20"),
    o("satis_iade_faturasi", "2027-01-10", id="SI", cari="C1", M=30000, K=0, asil_fatura="SKF"),
    o("alis_faturasi", "2027-01-10", id="A1", cari="C2", fatura_turu="gider", gider_turu="genel", M=15000, K=0, vade="2027-03-31"),
    o("satis_faturasi", "2027-01-12", id="S2", cari="C2", M=30000, K=0, vade="2027-02-28"),
    o("tahsilat", "2027-01-12", id="KP", cari="C3", yol="havale", banka="B1", tutar=10000),        # bağsız: KF1'i kapatır
    o("tahsilat", "2027-02-05", id="KT", cari="C3", yol="havale", banka="B1", tutar=10000, fatura="KF1"),   # Kapatılacak Fatura bağı (L1 altında)
    o("mahsup", "2027-02-05", id="MH", fatura1="S2", fatura2="A1", tutar=15000),                   # Mahsup Et (L1 altında)
    R("ak3a", "acik_kalemler", cari="C3", tarih="2027-02-10"), R("not3a", "kilit_bag_notu", cari="C3", tarih="2027-02-10"),
    o("donem_kilitle", tarih="2027-01-31"),                                                        # L2: kapanış günlerini kapsar, bağ günlerinden önce
    R("ak3b", "acik_kalemler", cari="C3", tarih="2027-02-10"), R("not3b", "kilit_bag_notu", cari="C3", tarih="2027-02-10"),
    R("g1", "gecikmis", cari="C1", tarih="2027-02-10"), R("kt1", "kartlar", cari="C1", tarih="2027-02-10"),
    R("ak2", "acik_kalemler", cari="C2", tarih="2027-02-10"), R("af2", "acik_faturalar", cari="C2", tarih="2027-02-10"), R("g2", "gecikmis", cari="C2", tarih="2027-02-10"),
    MZ("mz", "2026-01-01", "2027-12-31"),
], {"A": {
    "redler": [],
    "ak3a": [{"k": "tahsilat:KP", "tur": "tahsilat", "kalan": -10000, "vade": "2027-01-12", "tarih": "2027-01-12"}], "not3a": [],
    "ak3b": [{"k": "tahsilat:KT", "tur": "tahsilat", "kalan": -10000, "vade": "2027-02-05", "tarih": "2027-02-05"}],
    "not3b": [{"kaynak": "KT", "hedef": "fatura:KF1", "tutar": 10000, "tarih": "2027-02-05"}],
    "g1/gecikmis": 20000,
    "kt1": {"KS": {"kapali": False, "taksitler": [{"vade": "2027-02-01", "tutar": 20000, "kalan": 20000}, {"vade": "2027-03-01", "tutar": 20000, "kalan": 20000},
                                                  {"vade": "2027-04-01", "tutar": 20000, "kalan": 20000}]}},
    "ak2": [{"k": "fatura:S1", "tur": "fatura", "kalan": 40000, "vade": "2027-01-20", "tarih": "2027-01-05"},
            {"k": "fatura:S2", "tur": "fatura", "kalan": 15000, "vade": "2027-02-28", "tarih": "2027-01-12"}],
    "af2": [{"fatura": "S1", "kalan": 40000, "vade": "2027-01-20", "tarih": "2027-01-05"}, {"fatura": "S2", "kalan": 15000, "vade": "2027-02-28", "tarih": "2027-01-12"}],
    "g2/gecikmis": 40000,
    "mz/satirlar/120|C1/bakiye": 60000, "mz/satirlar/120|C2/bakiye": 55000, "mz/satirlar/120|C3/bakiye": -10000,
}}, aciklama="Bakım 21 İ21-6 (kb2-6 = B): kilit bağlardan sonra ilerletilince Kapatılacak Fatura bağı GÜNCEL kilitle ölçülür; iade küçültmesi ve Mahsup Et yazılış kilidinde kalır.")

# ------------------------------------------------------------------------------------------------ S209K — İ21-6: kart tahsilatı bağı (taksit kartına bağlı tahsilat) GÜNCEL kilit
# ELLE: L1 31.12.2026. SKF 03.01 300; KS fatura kartı 03.01 (SKF'yi tüketir; 20.01 150, 20.02 150); KP 12.01 bağsız 150 → 20.01 taksiti kapatır; KT 05.02 kart tahsilatı 300 (KS'ye bağlı; L1
#   altında): açık 20.02 taksitini (150) kapatır, kalan 150 için 20.01 taksitinin bağsız kapanışını ister.
#   L1 iken (aka, 10.02): kapanış 12.01 > 31.12 → geri alınır: KT iki taksiti kapatır, KP avans [tahsilat:KP −150, 12.01].
#   L2 31.01 iken (akb): GÜNCEL kilit — 12.01 ≤ 31.01 < 05.02 → geri alınmaz: KT'nin kalan 150'si bağsız → avans [tahsilat:KT −150, 05.02]. Kart iki hâlde de 0 kalan; bakiye 300 − 150 − 300 = −150.
# Ders 59: güncel kilidi yalnız Kapatılacak Fatura'ya uygulayan (kart tahsilatını yazılışta bırakan) kod akb'de tahsilat:KP → kırmızı; bakım 20'nin hâli de aynı.
S("s209k-b21-kart-tahsilati-guncel-kilit", ["kb2-6 = B", "BAŞ MİMAR 12.12", "M1e", "karar (2)", "karar (3)"], [
    o("donem_kilitle", tarih="2026-12-31"),
    o("satis_faturasi", "2027-01-03", id="SKF", cari="C1", M=30000, K=0),
    o("taksit_karti", "2027-01-03", id="KS", cari="C1", kaynak="fatura", fatura="SKF", toplam=30000,
      taksitler=[{"vade": "2027-01-20", "tutar": 15000}, {"vade": "2027-02-20", "tutar": 15000}]),
    o("tahsilat", "2027-01-12", id="KP", cari="C1", yol="havale", banka="B1", tutar=15000),
    o("tahsilat", "2027-02-05", id="KT", cari="C1", yol="havale", banka="B1", tutar=30000, taksit_karti="KS"),
    R("aka", "acik_kalemler", cari="C1", tarih="2027-02-10"),
    o("donem_kilitle", tarih="2027-01-31"),
    R("akb", "acik_kalemler", cari="C1", tarih="2027-02-10"), R("g", "gecikmis", cari="C1", tarih="2027-02-10"),
    MZ("mz", "2027-01-01", "2027-02-28"),
], {"A": {
    "redler": [],
    "aka": [{"k": "tahsilat:KP", "tur": "tahsilat", "kalan": -15000, "vade": "2027-01-12", "tarih": "2027-01-12"}],
    "akb": [{"k": "tahsilat:KT", "tur": "tahsilat", "kalan": -15000, "vade": "2027-02-05", "tarih": "2027-02-05"}],
    "g/gecikmis": 0, "mz/satirlar/120|C1/bakiye": -15000,
}}, aciklama="Bakım 21 İ21-6 (kb2-6 = B): kart tahsilatı bağı da GÜNCEL kilitle — kilit kapanış gününü kapsayıp bağdan önce kalınca bağ kapanışı geri almaz.")

# ------------------------------------------------------------------------------------------------ S210 — İ21-7 (§2 S-KSEML-1 = A + BAŞ MİMAR 04.12): AYNI veri, iki sıra (+ karşı belge kolu)
# Veri: C1 MF1 satış 01.11 100 (vade 01.11); MA1 alış 25.11 100 (vade 25.11); bağsız havale MT 20.11 100; Mahsup Et MM 28.11 MF1 ↔ MA1 100.
# (a) S-KSEML-1 sırası (MT ÖNCE yazılır): Mahsup Et girildiği anda Açık Faturalar'da MF1 0 (MT kapattı) → tutar 100 > 0 → RET MAHSUP_ACIK_ASIMI; hiçbir şey yazılmaz. 10.12: Açık Faturalar [MA1 −100];
#   açık kalemler (kuyruk): MT MF1'i kapatır, MA1 alacak 100 açık → [fatura:MA1 −100, 25.11].
# (b) S-K3-1 sırası (Mahsup Et ÖNCE: MF1 100 / MA1 100 açık → KABUL; SONRA geriye tarihli MT 20.11; kilit EN SON 30.11): Mahsup Et kilitsiz yazıldı → MT'nin MF1 kapanışını geri alır
#   (karar (2)) → MF1 ↔ MA1 kapalı, MT avans → Açık Faturalar [], açık kalemler [tahsilat:MT −100, 20.11]; redler [].
# (c) karşı belge kolu: MA1 alış 05.11, bağsız ÖDEME MO 10.11 100 (Açık Faturalar'da MA1'i kapatır); Mahsup Et 28.11 → MA1 açığı 0 → RET; Açık Faturalar [MF1 100].
# Bakiye üç kolda da 100 − 100 − 100 (+ 100 ödeme kolunda) — mizan ayırmaz (bilerek yazılmadı).
# Ders 59 — hangi yanlış kod geçerdi: açık sınırı olmayan ("bağlar önce", şık B) kod (a)'yı KABUL eder (af [], ak [tahsilat:MT]) → redler / af / ak kırmızı; sırayı görmeyen (sınırı son durumla ya
#   da bakış anında ölçen) kod (b)'yi de reddeder → redler / af kırmızı; yalnız satış belgesine bakan kod (c)'yi kabul eder → redler kırmızı; S-K3-1 sırasında da reddeden kod (b)'de kırmızı.
_S210 = [o("satis_faturasi", "2026-11-01", id="MF1", cari="C1", M=10000, K=0),
         o("tahsilat", "2026-11-20", id="MT", cari="C1", yol="havale", banka="B1", tutar=10000),
         o("alis_faturasi", "2026-11-25", id="MA1", cari="C1", fatura_turu="gider", gider_turu="genel", M=10000, K=0),
         o("mahsup", "2026-11-28", id="MM", fatura1="MF1", fatura2="MA1", tutar=10000)]
_R210 = [R("af", "acik_faturalar", cari="C1", tarih="2026-12-10"), R("ak", "acik_kalemler", cari="C1", tarih="2026-12-10")]
S("s210a-b21-mahsup-acik-siniri-once-bagsiz", ["S-KSEML-1 = A", "BAŞ MİMAR 04.12", "F-16"], _S210 + _R210,
  {"A": {"redler": ["MAHSUP_ACIK_ASIMI"], "af": [{"fatura": "MA1", "kalan": -10000, "vade": "2026-11-25", "tarih": "2026-11-25"}],
         "ak": [{"k": "fatura:MA1", "tur": "fatura", "kalan": -10000, "vade": "2026-11-25", "tarih": "2026-11-25"}]}},
  aciklama="Bakım 21 İ21-7 (S-KSEML-1 = A): bağsız tahsilatla önceden kapanmış faturaya sonradan Mahsup Et — RET (açığı aşar).")
S("s210b-b21-mahsup-once-sonra-geriye-tarihli-bagsiz", ["S-KSEML-1 = A", "S-K3-1 = A", "BAŞ MİMAR 04.12", "karar (2)", "F-16"],
  [_S210[0], _S210[2], _S210[3], _S210[1], o("donem_kilitle", tarih="2026-11-30")] + _R210,
  {"A": {"redler": [], "af": [], "ak": [{"k": "tahsilat:MT", "tur": "tahsilat", "kalan": -10000, "vade": "2026-11-20", "tarih": "2026-11-20"}]}},
  aciklama="Bakım 21 İ21-7 (S-K3-1 = A sırası): Mahsup Et önce kabul, sonra geriye tarihli bağsız tahsilat, kilit en son — mahsup KABUL kalır.")
S("s210c-b21-mahsup-karsi-belge-bagsiz-odemeyle-kapali", ["S-KSEML-1 = A", "BAŞ MİMAR 04.12", "F-16"],
  [_S210[0], o("alis_faturasi", "2026-11-05", id="MA1", cari="C1", fatura_turu="gider", gider_turu="genel", M=10000, K=0),
   o("odeme", "2026-11-10", id="MO", cari="C1", yol="havale", banka="B1", tutar=10000), _S210[3], _R210[0]],
  {"A": {"redler": ["MAHSUP_ACIK_ASIMI"], "af": [{"fatura": "MF1", "kalan": 10000, "vade": "2026-11-01", "tarih": "2026-11-01"}]}},
  aciklama="Bakım 21 İ21-7: Mahsup Et'in karşı belgesi (alış) bağsız ödemeyle kapanmış — RET (sınır iki belgede).")

# ------------------------------------------------------------------------------------------------ S211 — bakım 21: S-T2-1 / S-T5-1 sınıfı S-K3-1 SIRASIYLA (tam mutasyonda KD2-03 / KD3-05 sağ kaldı)
# s138a / s149a İ21-7 ile RET'e düştüğü için devirli dosyada "K sonrası Mahsup Et × K öncesi bağsız kapanmış satış" ayırması elle senaryoda kalmamıştı. AYNI veri, yalnız YAZILIŞ SIRASI
# S-K3-1 = A'nınki (BAŞ MİMAR KARARI 04.12: Mahsup Et ÖNCE kabul, geriye tarihli bağsız tahsilat SONRA): Mahsup Et girildiği anda S1 400 ve A2 150 açık → KABUL. Kuyruk tarih sırasıyla
# oynatıldığından beklenenler s138a / s149a'nın K-D 2 / K-D 3 ELLE hesabının AYNISI (README KD2-1, KD3-5; hesap o senaryoların yorumlarında): ders 59 — sınırı "sırayı görmeden" uygulayan kod
# (mutant B19B) RET verir; ayırmayı yapmayan kod (KD2-03 / KD3-05) açık kalemleri / net satırı bozar.
S("s211a-b21-sk31-sirasi-bakiye-sifir-devirli", ["S-K3-1", "S-KSEML-1 = A", "S-T5-1", "S-T2-1", "EK-1 M2", "M12", "M3"],
  [_S149[0], _S149[2], _S149[3], _S149[1], o("devir", K="2026-12-31", bugun="2027-02-01", secenek="sadece_bakiye", ad="devir")] + _R149, {"A": {
      "ak1": [{"k": "fatura:A2", "tur": "fatura", "kalan": -15000, "vade": "2027-01-08", "tarih": "2027-01-08"}],
      "ak2/0/k": "devir_net:C3", "ak2/0/kalan": -15000, "ak2/0/vade": "2026-12-10", "af": [], "g/gecikmis": 0, "redler": [],
      "devir/acilis/acik_kalemler": [{"cari": "C3", "k": "fatura:S1", "tur": "fatura", "kalan": 15000, "vade": "2026-11-30", "belge_tarihi": "2026-11-05"}],
      "devir/acilis/cariler/C3": {"bakiye": 0, "acilis": -15000}, "devir/yeni_acilis/120|C3": 0,
      "devir/acilis/ekstre/C3": {"Devir Bakiyesi": -15000, "acik_kalemler": 1, "satirlar": [
          {"tarih": "2027-01-01", "aciklama": "Devir Bakiyesi", "borc": 0, "alacak": 15000, "vade": None, "bakiye": -15000},
          {"tarih": "2027-01-01", "aciklama": "Devir: S1 (2026-11-05)", "borc": 15000, "alacak": 0, "vade": "2026-11-30", "bakiye": 0}]}}},
  aciklama="Bakım 21: s149a'nın verisi S-K3-1 sırasıyla (Mahsup Et önce, geriye tarihli bağsız tahsilat sonra) — kabul; bakiyesi 0 caride ayrılmış açık satış kalemi ve avans net satırı.")
S("s211b-b21-sk31-sirasi-satis-devirli", ["S-K3-1", "S-KSEML-1 = A", "S-T2-1", "F-16", "M2", "M3", "G2"],
  [_S138[0], _S138[1], _S138[3], _S138[4], _S138[2], o("devir", K="2026-12-31", bugun="2027-02-01", ad="devir")] + _R138, {"A": {
      "g1/gecikmis": 10000, "g2/gecikmis": 0, "af": [], "ak/0/kalan": -5000, "ak/0/vade": "2026-12-10", "redler": [],
      "devir/yeni_acilis/120|C3": 10000, "devir/acilis/acik_kalemler/0/k": "fatura:S1", "devir/acilis/acik_kalemler/0/kalan": 15000,
      "devir/acilis/cariler/C3/acilis": -5000}},
  aciklama="Bakım 21: s138a'nın verisi S-K3-1 sırasıyla — kabul; devir S1'in 150'sini ayrılı açık kalem, T1'in artan 50'sini net satır taşır.")


# ================================================================================================ kâhin bakımı 22 / K-D 10 (2.5.3; README "Kâhin bakımı 22 / K-D 10")
# Beklenenler ELLE (model koşulmadan) yazıldı ve model değişmeden ÖNCE commit'lendi; hesap yorumda. Karar etiketleri: S-K2DUS-1 = A, S-K32-TEYIT = A, S-KSEML-S20 = B, S-KSEML-S20b = A,
# S-KD3AF-1 = A (kullanıcı 12.12.2026 15:58 / 15:59 "hepsinde önerin"). README İ22-1 … İ22-8.

# ------------------------------------------------------------------------------------------------ S212 — İ22-1 (1.1 S-K2DUS-1 = A): K−2 azalışını K'nin Aralık mahsubu düşer
# 2024 (K−2): A0 gider 100 (K 0), F0 100 + 20, A00 gider 50 + 10; Aralık 2024 mahsubu: H 20, İ 10, D 0 → B 391 20 / A 191 10 / A 360 10.
# 2025 (K−1): F5 100 + 20, A5 gider 100 + 10; Aralık 2025 mahsubu (azalıştan ÖNCE): H 20, İ 10 (2024-12 artığı o an 0 — düşecek bir şey yok) → B 391 20 / A 191 10 / A 360 10.
# 2026 (K): Kasım F1 1.000 + 200, A1 200 + 40 → A 360 160; Aralık F2 500 + 100, A2 300 + 60 → A 360 40. SONRA A00 İPTAL (kayıt türetmeden düşer) → 2024-12 191 etiketi: fişin A 10'u kalır,
#   A00'ın B 10'u gider → −10 (2024-12'nin etkin mahsubu var → mahsuplu azalış). 2024 kârı 100 − 100 = 0; 2025 kârı 100 − 100 = 0 (önceki yıl sonucu yok).
# ELLE (s212a): d1 RET DEVIR_KDV_MAHSUBU, aylar ["2024-12"] (s206 ile aynı ölçü). Adım (kararın yolu): 2026 Aralık mahsubu Geri Al → yeniden: H 100 (391@2026-12), İ 60 (191@2026-12) + 2024-12
#   artığı −10 = 50, D 0 → net 50 − 100 = −50 → fiş satırları: B 391 100 (2026-12), A 191 60 (2026-12), B 191 10 (2024-12 — İ20-3 (ii) düzeni: eksi artığı sıfırlayan satır BORÇ; şıkkın
#   "Al 191 10,00" yazılışı bu yönle çelişir, sayısı tutar), A 360 50 (eski 40 → 10 artar). 2025 fişi DEĞİŞMEZ. d2 GEÇER, bilgi yok.
#   K kapanışı = yeni açılış: 120|C1 120 + 120 + 1.200 + 600 = 2.040; 320|T1 −(100 + 110 + 240 + 360) = −810; 360 −(10 + 10 + 160 + 50) = −230; 590 −(1.500 − 500) = −1.000;
#   191 / 391 / 190 0. Denge: 2.040 − 810 − 230 − 1.000 = 0.
# ELLE (s212d, devirsiz eş): aynı adım, devir yok. Mizan 2026 (kümülatif): 360 −230, 191 / 391 / 190 0, 120|C1 2.040, 320|T1 −810. 31.12.2026 yevmiyesinin SON maddesi yeni fiş (satırlar
#   yukarıda); 31.12.2025 yevmiyesinin tek maddesi 2025 fişi: B 391 20 (2025-12), A 191 10 (2025-12), A 360 10 — 2024-12 satırı YOK.
# Ders 59 — hangi yanlış kod geçerdi: bakım 21 kodu yeniden mahsupta SUSAR (AssertionError (s1)) → kırmızı; K'nin Aralık'ının yalnız Y−1'i düştüğü kod (bakım 20 / şık B'nin "K−1'in mahsubu düşer"
#   okuması) yeni fişe 2024-12 satırını koymaz → yev26 satırları kırmızı, 360 −220 → mizan kırmızı, d2 yine RET → redler kırmızı. Ayırt EDEMEDİĞİ: yok (fiş, 360, devir üçü ayrı).
_S212 = [o("alis_faturasi", "2024-12-01", id="A0", cari="T1", fatura_turu="gider", gider_turu="genel", M=10000, K=0),
         o("satis_faturasi", "2024-12-10", id="F0", cari="C1", M=10000, K=2000),
         o("alis_faturasi", "2024-12-11", id="A00", cari="T1", fatura_turu="gider", gider_turu="genel", M=5000, K=1000),
         o("kdv_mahsup", ay="2024-12"),
         o("satis_faturasi", "2025-12-10", id="F5", cari="C1", M=10000, K=2000),
         o("alis_faturasi", "2025-12-11", id="A5", cari="T1", fatura_turu="gider", gider_turu="genel", M=10000, K=1000),
         o("kdv_mahsup", ay="2025-12"),
         o("satis_faturasi", "2026-11-10", id="F1", cari="C1", M=100000, K=20000),
         o("alis_faturasi", "2026-11-12", id="A1", cari="T1", fatura_turu="gider", gider_turu="genel", M=20000, K=4000),
         o("kdv_mahsup", ay="2026-11"),
         o("satis_faturasi", "2026-12-05", id="F2", cari="C1", M=50000, K=10000),
         o("alis_faturasi", "2026-12-06", id="A2", cari="T1", fatura_turu="gider", gider_turu="genel", M=30000, K=6000),
         o("kdv_mahsup", ay="2026-12"),
         o("iptal", kaynak="A00", yedekten=True)]
_ADIM212 = [o("kdv_mahsup_geri_al", ay="2026-12"), o("kdv_mahsup", ay="2026-12")]
_YA212 = {"120|C1": 204000, "320|T1": -81000, "360": -23000, "590": -100000}
_FIS212 = [{"h": "391", "b": 10000, "e": {"donem": "2026-12"}}, {"h": "191", "a": 6000, "e": {"donem": "2026-12"}},
           {"h": "191", "b": 1000, "e": {"donem": "2024-12"}}, {"h": "360", "a": 5000}]
S("s212a-b22-k2-azalis-k-araligi-duser-devirli", ["S-K2DUS-1 = A", "kb2-2 = A", "S-O1K-1", "İ20-3", "İ21-2", "V-01"],
  _S212 + [_D1] + _ADIM212 + [_D2],
  {"A": {"redler": ["DEVIR_KDV_MAHSUBU"], "redler/0/aylar": ["2024-12"], "d2/yeni_acilis": _YA212, "d2/arsiv_kapanis": _YA212, "d2/bilgi": 0}},
  aciklama="Bakım 22 İ22-1 (S-K2DUS-1 = A): K−2'nin mahsuplu ayındaki azalış devri durdurur; K'nin Aralık mahsubu Geri Al + yeniden yapılınca azalışı düşer, devir geçer; K−1 fişi değişmez.")
S("s212d-b22-k2-azalis-k-araligi-duser-devirsiz", ["S-K2DUS-1 = A", "İ20-3", "V-01"],
  _S212 + _ADIM212 + [MZ("mz", "2026-01-01", "2026-12-31"), R("yev26", "yevmiye", bas="2026-12-31", son="2026-12-31"),
                      R("yev25", "yevmiye", bas="2025-12-31", son="2025-12-31")],
  {"A": {"redler": [], "mz/satirlar/360/bakiye": -23000, "mz/satirlar/191/bakiye": 0, "mz/satirlar/391/bakiye": 0, "mz/satirlar/190/bakiye": 0,
         "mz/satirlar/120|C1/bakiye": 204000, "mz/satirlar/320|T1/bakiye": -81000,
         "yev26/-1/tur": "kdv_mahsup", "yev26/-1/satirlar": _FIS212,
         "yev25/0/tur": "kdv_mahsup", "yev25/0/satirlar": [{"h": "391", "b": 2000, "e": {"donem": "2025-12"}}, {"h": "191", "a": 1000, "e": {"donem": "2025-12"}},
                                                          {"h": "360", "a": 1000}]}},
  aciklama="Bakım 22 İ22-1: s212a'nın devirsiz eşi — K'nin yeniden yapılan Aralık fişi K−2 artığını ayrı satırla (borç 191, dönem 2024-12) düşer; K−1 fişi değişmez.")

# ------------------------------------------------------------------------------------------------ S213 — İ22-3 / İ22-4 (1.3 S-KSEML-S20 = B + 2.2 S-KSEML-S20b = A): B21 verisi
# C1: F1 satış 01.11 100 (K 0); T bağsız NAKİT tahsilat 10.11 100 (F1'i kapatır); A1 alış (gider, genel) 12.11 100 (K 0); yedekte (eski sürümden) 20.11 Mahsup Et MM F1 ↔ A1 100.
# Mahsup Et'ten ÖNCE (15.11): Açık Faturalar [A1 −100 (vade = belge günü 12.11)]; açık kalemler [fatura:A1 −100]; 120|C1 100 − 100 − 100 = −100.
# ELLE (S20 = B): yedekten gelen Mahsup Et açık sınırına girmez → KABUL (redler []). Karar (2): bağ F1'i önce kapatır, F1'in 10.11 bağsız kapanışı geri alınır → T serbest, KENDİ gününde (10.11)
#   açık borç yok → avans (açık alacak kalemi tahsilat:T −100, vade / belge günü 10.11); A1 Mahsup Et'le kapalı.
#   30.11: Açık Faturalar [] (S20b = A: F1 0 — eksi DEĞİL; A1 0); açık kalemler [tahsilat:T −100]; gecikmiş (15.12) 0. Mizan 01.11–30.11 (Mahsup Et maddesiz — F-16): 120|C1 borç 100, alacak
#   200, bakiye −100 (Mahsup Et öncesiyle AYNI); 100 +100; 600 −100; 770 +100. Bilanço 30.11: I.A (kasa) 100; carinin alacak bakiyesi Alınan Avanslar III.D 100 (s44 ile aynı sınıflama).
# Ders 59 — hangi yanlış kod geçerdi: S20 şık A (yedek Mahsup Et reddedilir) → redler ["MAHSUP_ACIK_ASIMI"], af [A1 −100], ak [fatura:A1 −100] → kırmızı; S20b şık B (F1 fazla kapanmış eksi
#   görünür) → af [F1 −100] → kırmızı; bakım 21 kodu SUSAR → kırmızı. Ayırt EDEMEDİĞİ: mizan ve bilanço (iki yanlışta da aynı — Mahsup Et maddesiz); bilerek ayırıcı alan af / ak / redler.
_S213 = [o("satis_faturasi", "2026-11-01", id="F1", cari="C1", M=10000, K=0),
         o("tahsilat", "2026-11-10", id="T", cari="C1", yol="nakit", tutar=10000),
         o("alis_faturasi", "2026-11-12", id="A1", cari="C1", fatura_turu="gider", gider_turu="genel", M=10000, K=0)]
S("s213-b22-yedekten-mahsup-acigi-asar-aynen", ["S-KSEML-S20 = B", "S-KSEML-S20b = A", "S20 A", "Y15", "S-KSEML-1 = A", "karar (2)", "karar (5)", "F-16"],
  _S213 + [R("af0", "acik_faturalar", cari="C1", tarih="2026-11-15"), R("ak0", "acik_kalemler", cari="C1", tarih="2026-11-15"),
           MZ("mz0", "2026-11-01", "2026-11-15"),
           dict(o("mahsup", "2026-11-20", id="MM", fatura1="F1", fatura2="A1", tutar=10000), yedekten=True),
           R("af", "acik_faturalar", cari="C1", tarih="2026-11-30"), R("ak", "acik_kalemler", cari="C1", tarih="2026-11-30"),
           R("g", "gecikmis", cari="C1", tarih="2026-12-15"), MZ("mz", "2026-11-01", "2026-11-30"), BIL("bil", "2026-11-30")],
  {"A": {"redler": [],
         "af0": [{"fatura": "A1", "kalan": -10000, "vade": "2026-11-12", "tarih": "2026-11-12"}],
         "ak0": [{"k": "fatura:A1", "tur": "fatura", "kalan": -10000, "vade": "2026-11-12", "tarih": "2026-11-12"}],
         "mz0/satirlar/120|C1/bakiye": -10000,
         "af": [], "ak": [{"k": "tahsilat:T", "tur": "tahsilat", "kalan": -10000, "vade": "2026-11-10", "tarih": "2026-11-10"}],
         "g/gecikmis": 0,
         "mz/satirlar/120|C1/borc": 10000, "mz/satirlar/120|C1/alacak": 20000, "mz/satirlar/120|C1/bakiye": -10000, "mz/satirlar/100/bakiye": 10000,
         "mz/satirlar/600/bakiye": -10000, "mz/satirlar/770/bakiye": 10000,
         "bil/aktif/I.A": 10000, "bil/pasif/III.D": 10000}},
  aciklama="Bakım 22 İ22-3 / İ22-4: yedekten gelen, açığı aşan Mahsup Et aynen kabul; alış kapanır, satış faturası 0 (eksi değil), fazla carinin alacak bakiyesinde avans; bakiye aynı.")

# ------------------------------------------------------------------------------------------------ S214 — İ22-5 (2.1 S-KD3AF-1 = A): devir açık faturayı fatura görünümü kalanıyla taşır (B16 / C8 türü)
# C1: S1 satış 05.12 400 (vade 20.12); A1 alış 10.12 150 (vade 31.03.2027) — TYK'de A1 S1'i bağsız kapatır (karar (1)) → K'de TYK S1 250; fatura görünümünde (karar (5)) S1 400, A1 −150.
#   K 31.12.2026. Yeni yıl: S2 10.01 300 (vade 30.01); M1 17.01 Mahsup Et S2 ↔ A1 100; M2 18.01 Mahsup Et S2 ↔ A1 60; M3 18.01 Mahsup Et S2 ↔ A1 50.
# ELLE (devirli = devirsiz; devirsiz eş AYNI kilitle 31.12): fatura görünümünde A1 150 açık → M1 KABUL (100 ≤ 150, 100 ≤ S2 300). 17.01 Açık Faturalar: S1 400 (vade 20.12, belge 05.12), S2 300 − 100 =
#   200 (vade 30.01), A1 −(150 − 100) = −50 (vade 31.03, belge 10.12) — sıra vadesi ilk gelen önce. M2: 60 > A1 açığı 50 → RET MAHSUP_ACIK_ASIMI (hiçbir şey yazılmaz). M3: 50 ≤ 50 → KABUL.
#   20.01 Açık Faturalar: S1 400, S2 150 (A1 0).
#   TYK (DEĞİŞMEZ): bakiye 400 − 150 + 300 = 550, açık alacak kalemi kalmaz (A1 tamamen kullanıldı; Mahsup Et'in kilitli kapanıştan kesilen kısmı — İ16-13 / İ17-1 — borç yönlü) → 01.02 gecikmiş = bütün açık
#   borçlar (vadeler 20.12, 17.01, 18.01, 30.01 ya da yeniden oynatmada 20.12, 30.01 — hepsi < 01.02) = 550; 20.01'de S2'nin vadesi (30.01) gelmedi: S1 kalanı + Mahsup Et'lerden doğan kalemler =
#   550 − 150 = 400. Devir: yeni açılış 120|C1 250 (K bakiyesi, M3); Devir Raporu açık kalemi TYK'den [fatura:S1 250] (DEĞİŞMEZ). Mizan Ocak 2027 (devirli dosyada): 120|C1 250 + 300 = 550.
# Ders 59 — hangi yanlış kod geçerdi: bakım 21 kodu (devir TYK kalanıyla; ayrışmada SUS) M1'de SUSAR → kırmızı; SUS'suz TYK taşıyan kod devirli dosyada A1 açığını 0 görür → M1 / M3 de RET → redler
#   ["MAHSUP_ACIK_ASIMI" × 3] ve af1 [S1 250, S2 300] → kırmızı; fatura görünümü ile TYK farkını cari bakiyesine yansıtan kod (devir satırı = açık borç faturaları toplamı 400) yeni açılış 120|C1 ve mizan
#   kırmızı. Ayırt EDEMEDİĞİ: gecikmiş (TYK; iki okumada aynı — bilerek, kararın "TYK değişmez" sözünün denetimi).
_S214 = [o("satis_faturasi", "2026-12-05", id="S1", cari="C1", M=40000, K=0, vade="2026-12-20"),
         o("alis_faturasi", "2026-12-10", id="A1", cari="C1", fatura_turu="gider", gider_turu="genel", M=15000, K=0, vade="2027-03-31")]
_Y214 = [o("satis_faturasi", "2027-01-10", id="S2", cari="C1", M=30000, K=0, vade="2027-01-30"),
         o("mahsup", "2027-01-17", id="M1", fatura1="S2", fatura2="A1", tutar=10000),
         R("af1", "acik_faturalar", cari="C1", tarih="2027-01-17"),
         o("mahsup", "2027-01-18", id="M2", fatura1="S2", fatura2="A1", tutar=6000),
         o("mahsup", "2027-01-18", id="M3", fatura1="S2", fatura2="A1", tutar=5000),
         R("af2", "acik_faturalar", cari="C1", tarih="2027-01-20"), R("g20", "gecikmis", cari="C1", tarih="2027-01-20"),
         R("g01", "gecikmis", cari="C1", tarih="2027-02-01"), MZ("mz", "2027-01-01", "2027-01-31")]
_E214 = {"redler": ["MAHSUP_ACIK_ASIMI"],
         "af1": [{"fatura": "S1", "kalan": 40000, "vade": "2026-12-20", "tarih": "2026-12-05"}, {"fatura": "S2", "kalan": 20000, "vade": "2027-01-30", "tarih": "2027-01-10"},
                 {"fatura": "A1", "kalan": -5000, "vade": "2027-03-31", "tarih": "2026-12-10"}],
         "af2": [{"fatura": "S1", "kalan": 40000, "vade": "2026-12-20", "tarih": "2026-12-05"}, {"fatura": "S2", "kalan": 15000, "vade": "2027-01-30", "tarih": "2027-01-10"}],
         "g20/gecikmis": 40000, "g01/gecikmis": 55000, "mz/satirlar/120|C1/bakiye": 55000}
S("s214a-b22-devir-acik-fatura-fatura-gorunumu-devirli", ["S-KD3AF-1 = A", "KD3-17 (iv)", "S-KSEML-1 = A", "karar (5)", "EK-1 M2", "M3", "G2"],
  _S214 + [o("devir", K="2026-12-31", ad="d")] + _Y214,
  {"A": dict(_E214, **{"d/yeni_acilis/120|C1": 25000,
                       "d/acilis/acik_kalemler": [{"cari": "C1", "k": "fatura:S1", "tur": "fatura", "kalan": 25000, "vade": "2026-12-20", "belge_tarihi": "2026-12-05"}]})},
  aciklama="Bakım 22 İ22-5 (S-KD3AF-1 = A): devirli dosyada Açık Faturalar devirsizle aynı (karşı yönlü fatura kendi kalanıyla); Mahsup Et sınırı devirli dosyada da aynı RET / KABUL.")
S("s214d-b22-devir-acik-fatura-fatura-gorunumu-devirsiz", ["S-KD3AF-1 = A", "S-KSEML-1 = A", "karar (5)"],
  _S214 + [o("donem_kilitle", tarih="2026-12-31")] + _Y214, {"A": dict(_E214)},
  aciklama="Bakım 22 İ22-5: s214a'nın devirsiz eşi (aynı kilit 31.12) — aynı Açık Faturalar, aynı RET / KABUL.")


# ================================================================================================ kâhin bakımı 23 / K-D 11 (2.5.5; README İ23-1 … İ23-16)
# Beklenenler ELLE (model değiştirilmeden ve koşulmadan ÖNCE yazıldı; hesap yorumlarda). Tutarlar kuruş; yorumda TL.
# ------------------------------------------------------------------------------------------------ S215 — S-MMI-1 (a): EK-3 §A0 + §D5 + §E örneği (Şubat iki satış, mahsup, Mart iptali, Mart mahsubu, iskonto, Gider Ödemesi)
S("s215-b23-iptal-ters-kayit-a0", ["S-MMI-1 = A", "S-MMI-2 = A", "EK-3 A0", "EK-3 D5", "EK-3 E", "S-PG-1", "V-01"], [
    o("kasa_acilis", "2027-01-01", tutar=2000000),
    o("acilis_eslestir", tarih="2027-01-01", satirlar=[{"hesap": "500", "alacak": 2000000}]),
    o("alis_faturasi", "2027-01-10", id="A1", cari="T1", fatura_turu="stok", M=1000000, K=200000, kalemler=[{"urun": "U1", "miktar": 100}]),
    o("kdv_mahsup", ay="2027-01"),
    o("satis_faturasi", "2027-02-10", id="F1", cari="C1", M=500000, K=100000, kalemler=[{"urun": "U1", "miktar": 40}]),
    o("satis_faturasi", "2027-02-20", id="F2", cari="C1", M=800000, K=160000, kalemler=[{"urun": "U1", "miktar": 50}]),
    o("kdv_mahsup", ay="2027-02"),
    o("iptal", "2027-03-05", kaynak="F1"),
    o("alacak_yaz", "2027-03-15", id="AY1", cari="C1", tutar=60000, neden="indirim", aciklama="Yıl içi iskonto"),
    o("vergi_odeme", "2027-03-26", yol="nakit", tutar=60000),
    o("kdv_mahsup", ay="2027-03"),
    o("odeme", "2027-04-10", id="O1", cari="D1", yol="nakit", tutar=300000, gider_odemesi=True, gider_adi="Kira"),
    MZ("mz2", "2027-01-01", "2027-02-28"), MZ("mz3", "2027-01-01", "2027-03-31"),
    R("ko2", "kdv_ozeti", ay="2027-02"), R("ko3", "kdv_ozeti", ay="2027-03"),
    GT("gt2", "2027-02-01", "2027-02-28"), GT("gt3", "2027-03-01", "2027-03-31"), GT("gt6", "2027-01-01", "2027-06-30"),
    BIL("bil2", "2027-02-28"), BIL("bil6", "2027-06-30"),
    R("bd", "buyuk_defter", hesap="120", bas="2027-03-01", son="2027-03-31", cari="C1"),
    R("mod2", "moduller", tarih="2027-02-28"), R("g2", "gecikmis", cari="C1", tarih="2027-02-28"),
    R("yev", "yevmiye", bas="2027-03-05", son="2027-03-05"),
], {"A": {
    "redler": [],
    # Ocak mahsubu: H 0, İ 2.000 → 190 2.000. Şubat: H 1.000 + 1.600 = 2.600, D 2.000 → 360 600 (iptalden SONRA da değişmez). 28.02 (EK-3 A0 tablosu): 120 15.600, 600 13.000, 391 0, 190 0, 360 600
    "mz2/satirlar/120|C1/bakiye": 1560000, "mz2/satirlar/600/bakiye": -1300000, "mz2/satirlar/391/bakiye": 0, "mz2/satirlar/190/bakiye": 0, "mz2/satirlar/360/bakiye": -60000,
    "ko2": {"ay": "2027-02", "hesaplanan": 260000, "indirilecek": 0}, "ko3": {"ay": "2027-03", "hesaplanan": -100000, "indirilecek": 0},
    # 31.03: Mart H = −1.000 → B 190 1.000 / A 391 1.000; 120 = 15.600 − 6.000 − 600 = 9.000; 600 8.000; 611 600; 360 ödendi
    "mz3/satirlar/120|C1/bakiye": 900000, "mz3/satirlar/600/bakiye": -800000, "mz3/satirlar/600/borc": 500000, "mz3/satirlar/391/bakiye": 0, "mz3/satirlar/190/bakiye": 100000,
    "mz3/satirlar/360/bakiye": 0, "mz3/satirlar/611/bakiye": 60000, "mz3/satirlar/610/bakiye": 0, "mz3/satirlar/770.90/bakiye": 0,
    # Şubat Gelir Tablosu: A 13.000; satılan 90 × 100 = 9.000 → 4.000. Mart: A −5.000, B 600, 40 adet stoğa 05.03'te döner → D −4.000 → −5.600 + 4.000 = −1.600
    "gt2/kalemler/A": 1300000, "gt2/kalemler/D": 900000, "gt2/kalemler/DNK": 400000,
    "gt3/kalemler/A": -500000, "gt3/kalemler/B": 60000, "gt3/kalemler/C": -560000, "gt3/kalemler/D": -400000, "gt3/kalemler/DNK": -160000,
    # EK-3 D5: A 8.000, B 600, C 7.400, D 5.000, BSK 2.400, E 3.000, FK = OK = DK = DNK −600
    "gt6/kalemler/A": 800000, "gt6/kalemler/B": 60000, "gt6/kalemler/C": 740000, "gt6/kalemler/D": 500000, "gt6/kalemler/BSK": 240000, "gt6/kalemler/E": 300000,
    "gt6/kalemler/FK": -60000, "gt6/kalemler/OK": -60000, "gt6/kalemler/DK": -60000, "gt6/kalemler/DNK": -60000,
    # Bilanço 28.02: kasa 20.000 + alıcılar 15.600 + stok 10 × 100 = 1.000 → 36.600; pasif 12.000 + 600 + 20.000 + 4.000
    "bil2/aktif/I.C": 1560000, "bil2/aktif/I.E": 100000, "bil2/aktif_toplam": 3660000, "bil2/pasif/V.F": 400000, "bil2/pasif/III.F": 60000,
    # Bilanço 30.06 (EK-3 D5): kasa 16.400, alıcılar 9.000, stok 5.000, devreden KDV 1.000 = 31.400; satıcılar 12.000, sermaye 20.000, dönem −600
    "bil6/aktif/I.A": 1640000, "bil6/aktif/I.C": 900000, "bil6/aktif/I.E": 500000, "bil6/aktif/I.H": 100000, "bil6/aktif_toplam": 3140000,
    "bil6/pasif/III.B": 1200000, "bil6/pasif/V.A": 2000000, "bil6/pasif/V.F": -60000, "bil6/pasif_toplam": 3140000, "bil6/kesin_degil": ["SATISLARIN_MALIYETI_TAHMINI"],
    # Büyük Defter 120 (EK-3 E): devreden 15.600 → 05.03 −6.000 → 9.600 → 15.03 −600 → 9.000; dönem borç 0, alacak 6.600
    "bd/devir": 1560000, "bd/satir_sayisi": 2, "bd/hareketler/0/tarih": "2027-03-05", "bd/hareketler/0/alacak": 600000, "bd/hareketler/0/bakiye": 960000,
    "bd/hareketler/1/alacak": 60000, "bd/toplam_borc": 0, "bd/toplam_alacak": 660000, "bd/son_bakiye": 900000,
    # KULLANICIYA GÖSTERİLEN: 28.02'de Ana Defter 15.600, Cari Mizanı 9.600
    "mod2/cari|C1": 960000, "g2/gecikmis": 960000,
    "yev/0/tur": "fatura_iptal", "yev/0/kaynak": "F1",
}}, aciklama="Bakım 23 İ23-1: iptal ters kaydı iptal gününde; Şubat değişmez, Mart eksi Hesaplanan KDV → devreden; Gelir Tablosu / Bilanço EK-3 D5 örneği; Büyük Defter örneği.")
# Ders 59 — hangi yanlış kod geçerdi: iptali iz bırakmadan silen (eski) kod mz2 120'de 9.600 verir → kırmızı; H'yi sıfıra kırpan mahsup 190'ı 0 bırakır; 610'a yazan kod B'yi 5.600 yapar; stoğu fatura
# gününde geri alan kod gt2 D'yi 5.000 yapar; ters maddeyi fatura ayının KDV'sine etiketleyen kod ko2'yi 1.600 yapar.

# ------------------------------------------------------------------------------------------------ S216 — (b) aynı ay, (c) aynı gün, (f) tevkifatlı, (g) çok oranlı, yurt dışı
S("s216-b23-iptal-ayni-ay-tevkifat-oranli", ["S-MMI-1 = A", "EK-3 A3.1", "F-02", "F-03"], [
    o("satis_faturasi", "2026-03-10", id="F1", cari="C1", M=100000, K=20000),
    o("satis_faturasi", "2026-03-12", id="F2", cari="C2", M=50000, K=10000),
    o("iptal", "2026-03-12", kaynak="F2"),
    o("satis_faturasi", "2026-03-15", id="F3", cari="C3", M=400000, K=80000, T=40000),
    o("satis_faturasi", "2026-03-20", id="F4", cari="D1", M=150000, K=25000),          # 1.000 × %20 + 500 × %10
    o("satis_faturasi", "2026-03-22", id="F5", cari="C1", M=70000, K=14000),
    o("iptal", "2026-03-25", kaynak="F1"),
    o("satis_faturasi", "2026-03-28", id="F6", cari="C2", M=90000, K=0, ihracat=True),
    o("iptal", "2026-04-10", kaynak="F3"), o("iptal", "2026-04-11", kaynak="F4"), o("iptal", "2026-04-12", kaynak="F6"),
    MZ("mz3", "2026-03-01", "2026-03-31"), MZ("mz4", "2026-03-01", "2026-04-30"),
    R("ko3", "kdv_ozeti", ay="2026-03"), R("ko4", "kdv_ozeti", ay="2026-04"),
    GT("gt3", "2026-03-01", "2026-03-31"), GT("gt4", "2026-04-01", "2026-04-30"),
    R("mod3", "moduller", tarih="2026-03-31"), R("g3", "gecikmis", cari="C3", tarih="2026-04-05"),
    R("af", "acik_faturalar", cari="C1", tarih="2026-03-31"), R("durum", "kaynak_durumu", kaynak="F1"),
], {"A": {
    "redler": [], "durum": "iptal",
    # C1: F1 1.200 + F5 840 borç, iptal 1.200 alacak; C2: F2 600 + F6 900 borç, iptal 600; C3: 4.000 + 800 − 400 = 4.400; D1 (336): 1.750
    "mz3/satirlar/120|C1/borc": 204000, "mz3/satirlar/120|C1/alacak": 120000, "mz3/satirlar/120|C1/bakiye": 84000,
    "mz3/satirlar/120|C2/borc": 150000, "mz3/satirlar/120|C2/alacak": 60000, "mz3/satirlar/120|C3/bakiye": 440000, "mz3/satirlar/336|D1/bakiye": 175000,
    # 600 alacak 1.000 + 500 + 4.000 + 1.500 + 700 = 7.700, borç 1.500; 391 alacak 200 + 100 + 400 + 250 + 140 = 1.090, borç 300; toplam borç = 8.790 + 900 + 1.800
    "mz3/satirlar/600/alacak": 770000, "mz3/satirlar/600/borc": 150000, "mz3/satirlar/391/alacak": 109000, "mz3/satirlar/391/borc": 30000, "mz3/satirlar/601/bakiye": -90000,
    "mz3/toplam/borc": 1149000,
    "ko3/hesaplanan": 79000, "ko4/hesaplanan": -65000,                    # Nisan: −(400 + 250)
    "mz4/satirlar/120|C1/bakiye": 84000, "mz4/satirlar/120|C2/bakiye": 0, "mz4/satirlar/120|C3/bakiye": 0, "mz4/satirlar/336|D1/bakiye": 0,
    "mz4/satirlar/600/bakiye": -70000, "mz4/satirlar/601/bakiye": 0, "mz4/satirlar/391/bakiye": -14000,
    "gt3/kalemler/A": 710000, "gt4/kalemler/A": -640000,
    "mod3/cari|C1": 84000, "mod3/cari|C2": 0, "mod3/cari|C3": 0, "mod3/cari|D1": 0, "g3/gecikmis": 0,
    "af": [{"fatura": "F5", "kalan": 84000, "vade": "2026-03-22", "tarih": "2026-03-22"}],
}}, aciklama="Bakım 23 İ23-1: aynı ay / aynı gün iptalde iki madde, net 0; tevkifatlı, çok oranlı ve yurt dışı satışta aynı hesaplar ters yönde.")
# Ders 59: aynı ayda ters madde yazmayan kod 600 borç 0 → kırmızı; tevkifatta 391'i K ile geri alan kod Nisan −1.050 verir; yurt dışını 600'den düşen kod mz4 601 ≠ 0.

# ------------------------------------------------------------------------------------------------ S217 — (d), (e) alış iptali: 191'in dönemi = max(iptal ayı, KDV İndirim Dönemi); stopajlı kira
S("s217-b23-alis-iptali-kdv-donemi", ["S-MMI-1 = A", "EK-3 A3.2", "KG-7", "F-06", "M8"], [
    o("alis_faturasi", "2026-09-10", id="A2", cari="T2", fatura_turu="gider", gider_turu="satis", M=50000, K=10000),
    o("alis_faturasi", "2026-09-15", id="A3", cari="T1", fatura_turu="gider", gider_turu="genel", M=40000, K=8000, indirim_ayi="2026-10"),
    o("kdv_mahsup", ay="2026-09"), o("kdv_mahsup", ay="2026-10"),
    o("alis_faturasi", "2026-11-10", id="A4", cari="T2", fatura_turu="gider", gider_turu="genel", M=1000000, K=0, S=200000),
    o("alis_faturasi", "2026-11-20", id="A1", cari="T1", fatura_turu="gider", gider_turu="genel", M=100000, K=20000, indirim_ayi="2026-12"),
    o("iptal", "2026-11-25", kaynak="A1"), o("iptal", "2026-11-26", kaynak="A2"), o("iptal", "2026-11-27", kaynak="A3"),
    R("ko9", "kdv_ozeti", ay="2026-09"), R("ko10", "kdv_ozeti", ay="2026-10"), R("ko11", "kdv_ozeti", ay="2026-11"), R("ko12", "kdv_ozeti", ay="2026-12"),
    o("kdv_mahsup", ay="2026-11"),
    o("iptal", "2026-12-03", kaynak="A4"),
    MZ("mz9", "2026-01-01", "2026-09-30"), MZ("mz11", "2026-01-01", "2026-11-30"), MZ("mz12", "2026-01-01", "2026-12-31"),
    GT("gt11", "2026-11-01", "2026-11-30"), GT("gt12", "2026-12-01", "2026-12-31"), R("mod11", "moduller", tarih="2026-11-30"),
    BIL("bil12", "2026-12-31"),
], {"A": {
    "redler": [],
    # Eylül: A2 100; Ekim: A3 80 (dönem Ekim). Kasım ters satırları: A2 −100, A3 −80 (iptal ayı indirim döneminden SONRA); A1 (dönem Aralık, iptal Kasım): Aralık 200 − 200 = 0, Kasım'a düşmez
    "ko9/indirilecek": 10000, "ko10/indirilecek": 8000, "ko11/indirilecek": -18000, "ko12/indirilecek": 0,
    # 30.09: 770 400 (A3), 760 500; 191 A3'ün 80'i (Ekim'i bekler), 190 100
    "mz9/satirlar/770/bakiye": 40000, "mz9/satirlar/760/bakiye": 50000, "mz9/satirlar/191/bakiye": 8000, "mz9/satirlar/190/bakiye": 10000,
    "mz9/satirlar/320|T1/bakiye": -48000, "mz9/satirlar/320|T2/bakiye": -60000,
    # Kasım mahsubu: H 0, İ −180, D 180 → devreden 0; 30.11: yalnız A4 (kira 10.000, stopaj 2.000, cari 8.000)
    "mz11/satirlar/191/bakiye": 0, "mz11/satirlar/190/bakiye": 0, "mz11/satirlar/770/bakiye": 1000000, "mz11/satirlar/760/bakiye": 0, "mz11/satirlar/320|T1/bakiye": 0,
    "mz11/satirlar/320|T2/bakiye": -800000, "mz11/satirlar/360/bakiye": -200000, "mod11/cari|T2": 0,
    # 03.12 A4 iptal: 360 da geri alınır; Kasım gideri 10.000 − 500 − 400 (+ A1 1.000 − 1.000) = 9.100; Aralık −10.000
    "gt11/kalemler/E": 910000, "gt12/kalemler/E": -1000000, "mz12/satirlar/360/bakiye": 0, "mz12/satirlar/320|T2/bakiye": 0, "mz12/satirlar/770/bakiye": 0, "bil12/kesin_degil": [],
}}, aciklama="Bakım 23 İ23-3: alış iptalinde İndirilecek KDV'nin dönemi iptal ayı ile İndirim Dönemi'nden geç olan; stopaj da geri alınır.")
# Ders 59: hep iptal ayına yazan kod ko11 −380 / ko12 200 verir; hep indirim dönemine yazan kod ko11 0, ko9 0 verir; 360'ı geri almayan kod madde dengesini bozar.

# ------------------------------------------------------------------------------------------------ S218 — (h), (j) yıl sınırı: ters kayıt 31.12, ilk maddenin hesapları; devir eşi
_S218 = [
    o("alis_faturasi", "2026-11-05", id="A0", cari="T1", fatura_turu="stok", M=300000, K=0, kalemler=[{"urun": "U1", "miktar": 30}]),
    o("satis_faturasi", "2026-11-20", id="F0", cari="C3", M=200000, K=40000),
    o("kdv_mahsup", ay="2026-11"),
    o("satis_faturasi", "2026-12-28", id="F1", cari="C1", M=500000, K=100000, kalemler=[{"urun": "U1", "miktar": 30}]),
    o("iptal", "2027-01-03", kaynak="F1"), o("iptal", "2027-01-03", kaynak="F0"),
    R("ko12", "kdv_ozeti", ay="2026-12"), R("ko1", "kdv_ozeti", ay="2027-01"),
    MZ("mz30", "2026-01-01", "2026-12-30"), GT("gt30", "2026-01-01", "2026-12-30"), GT("gt26", "2026-01-01", "2026-12-31"), GT("gt12", "2026-12-01", "2026-12-31"),
    R("mod30", "moduller", tarih="2026-12-30"),
    o("kdv_mahsup", ay="2026-12"),
    MZ("mz31", "2026-01-01", "2026-12-31"), BIL("bil31", "2026-12-31")]
_E218 = {
    # F0 (Kasım, mahsuplu) da 31.12'ye: Aralık H = 1.000 − 1.000 − 400 = −400; Ocak 0
    "ko12/hesaplanan": -40000, "ko1/hesaplanan": 0,
    # 30.12: 120 C1 6.000, C3 2.400 (cari görünümü 0); GT 7.000 − 3.000 = 4.000. 31.12: hepsi 0, 610 / 681 yok; Aralık −7.000 + (5.000) = −2.000
    "mz30/satirlar/120|C1/bakiye": 600000, "mz30/satirlar/120|C3/bakiye": 240000, "mod30/cari|C1": 0, "mod30/cari|C3": 0,
    "gt30/kalemler/A": 700000, "gt30/kalemler/D": 300000, "gt30/kalemler/DNK": 400000,
    "gt26/kalemler/A": 0, "gt26/kalemler/B": 0, "gt26/kalemler/D": 0, "gt26/kalemler/J": 0, "gt26/kalemler/DNK": 0, "gt12/kalemler/A": -200000,
    # Kasım mahsubu 360 400 değişmez; Aralık mahsubu H −400 → 190 400
    "mz31/satirlar/120|C1/bakiye": 0, "mz31/satirlar/120|C3/bakiye": 0, "mz31/satirlar/391/bakiye": 0, "mz31/satirlar/190/bakiye": 40000, "mz31/satirlar/360/bakiye": -40000,
    "mz31/satirlar/610/bakiye": 0, "mz31/satirlar/681/bakiye": 0, "mz31/satirlar/600/bakiye": 0,
    "bil31/aktif/I.E": 300000, "bil31/aktif/I.C": 0, "bil31/pasif/III.B": 300000, "bil31/pasif/V.F": 0, "bil31/kesin_degil": ["SATISLARIN_MALIYETI_TAHMINI"]}
_R218 = [o("satis_faturasi", "2027-01-15", id="F7", cari="C1", M=10000, K=2000), MZ("mz27", "2027-01-01", "2027-01-31"), GT("gt27", "2027-01-01", "2027-01-31"),
         R("ak", "acik_kalemler", cari="C1", tarih="2027-01-31")]
_E218B = {"mz27/satirlar/120|C1/bakiye": 12000, "mz27/satirlar/120|C3/bakiye": 0, "mz27/satirlar/190/bakiye": 40000, "mz27/satirlar/360/bakiye": -40000,
          "gt27/kalemler/A": 10000, "gt27/kalemler/B": 0, "gt27/kalemler/DNK": 10000,
          "ak": [{"k": "fatura:F7", "tur": "fatura", "kalan": 12000, "vade": "2027-01-15", "tarih": "2027-01-15"}]}
S("s218-b23-iptal-yil-siniri-devirli", ["S-255-1 = A", "S-MMI-1 = A", "S-KD3-3 = a"], _S218 + [o("devir", K="2026-12-31", bugun="2027-01-10", ad="d")] + _R218,
  {"A": dict(_E218, redler=[], **_E218B, **{"d/yeni_acilis": {"153": 300000, "190": 40000, "320|T1": -300000, "360": -40000}})},
  aciklama="Bakım 23 İ23-2: Aralık (ve Kasım) faturasının Ocak iptali 31 Aralık'a, ilk maddenin hesaplarıyla; Kasım mahsubu engel değil; devirli dosya.")
S("s218d-b23-iptal-yil-siniri-devirsiz", ["S-255-1 = A", "S-MMI-1 = A", "S-KD3-3 = a"], _S218 + _R218, {"A": dict(_E218, redler=[], **_E218B)}, aciklama="Bakım 23 İ23-2: s218'in devirsiz eşi.")
# Ders 59: iptal gününe (Ocak) yazan kod gt26 A 7.000 ve ko1 −1.400; 610'a yazan kod gt26 B 7.000 (kâr aynı!) → A / B ayrı okunur; Kasım faturasını Kasım sonuna yazan kod gt12 A 0 (Aralık −2.000 yerine).

# ------------------------------------------------------------------------------------------------ S219 — (i), (n), (o): iptal ve sil reddi
S("s219-b23-iptal-sil-redleri", ["S-255-1 = A", "S-255-2 = A", "S-255-3 = A", "EK-3 A3.6", "Ç3"], [
    o("satis_faturasi", "2026-11-10", id="F1", cari="C1", M=100000, K=20000),
    o("kdv_mahsup", ay="2026-11"),
    o("sil", kaynak="F1"),                                                 # RET: KDV'si mahsup edilmiş ay
    o("satis_faturasi", "2026-12-05", id="F2", cari="C1", M=50000, K=10000),
    o("satis_faturasi", "2026-12-06", id="F3", cari="C3", M=30000, K=6000),
    o("satis_faturasi", "2026-12-07", id="F4", cari="C2", M=20000, K=4000),
    o("satis_faturasi", "2026-12-08", id="F5", cari="C2", M=10000, K=2000),
    o("sil", kaynak="F5"),                                                 # mahsupsuz, kilitsiz ay → iz bırakmadan silinir
    o("iptal", "2026-12-20", kaynak="F3"),
    o("sil", kaynak="F3"),                                                 # RET: iptali deftere yazılmış
    o("satis_iade_faturasi", "2026-12-21", id="I4", cari="C2", M=5000, K=1000, asil_fatura="F4"),
    o("iptal", "2026-12-22", kaynak="F4"),                                 # RET: önce iadesi
    o("kdv_mahsup", ay="2026-12"),
    o("iptal", "2026-12-31", kaynak="F2"),                                 # RET: iptal günü 31.12, Aralık mahsuplu
    o("iptal", "2027-01-03", kaynak="F2"), o("iptal", "2027-01-03", kaynak="F1"),   # RET ×2: Aralık mahsuplu (F1 Kasım faturası)
    o("donem_kilitle", tarih="2026-11-30"),
    o("iptal", "2026-12-30", kaynak="F1"), o("sil", kaynak="F1"),         # RET ×2: faturanın ayı kilitli
    MZ("mz", "2026-01-01", "2026-12-31"), R("durum1", "kaynak_durumu", kaynak="F1"), R("durum3", "kaynak_durumu", kaynak="F3"), R("durum5", "kaynak_durumu", kaynak="F5"),
], {"A": {
    "redler": ["FATURA_SIL_KDV_MAHSUPLU", "FATURA_SIL_IPTAL_EDILMIS", "IPTAL_IADELI", "IPTAL_KDV_MAHSUPLU", "IPTAL_KDV_MAHSUPLU", "IPTAL_KDV_MAHSUPLU", "KILITLI_DONEM", "KILITLI_DONEM"],
    "durum1": "aktif", "durum3": "iptal", "durum5": "silindi",
    # 120|C1 1.200 + 600; C2 240 − 60; C3 360 − 360. 600 alacak 1.000 + 500 + 300 + 200 = 2.000 (F5 izsiz), borç 300. Kasım 360 200; Aralık H 100 + 60 − 60 + 40 = 140, İ 10 → 130
    "mz/satirlar/120|C1/bakiye": 180000, "mz/satirlar/120|C2/bakiye": 18000, "mz/satirlar/120|C3/bakiye": 0, "mz/satirlar/120|C3/borc": 36000,
    "mz/satirlar/600/alacak": 200000, "mz/satirlar/600/borc": 30000, "mz/satirlar/610/bakiye": 5000, "mz/satirlar/360/bakiye": -33000, "mz/satirlar/391/bakiye": 0, "mz/satirlar/191/bakiye": 0,
}}, aciklama="Bakım 23 İ23-2, -6, -7, -9: iptal ve silme redleri; mahsupsuz aydaki fatura iz bırakmadan silinir.")
# Ders 59: mahsup koşulunu fatura ayından okuyan kod F1'in Ocak iptalini "Kasım mahsuplu" diye reddeder (doğru sonuç, yanlış neden) → o kodu s218 (F0 kabul) yakalar.

# ------------------------------------------------------------------------------------------------ S220 — (k), (l): formdaki peşin kendi gününden kalkar; ayrı tahsilat avans
S("s220-b23-iptal-pesinli-ve-tahsilatli", ["S-255-2 = A", "S5 = A", "EK-3 A3.3"], [
    o("kasa_acilis", "2026-01-01", tutar=100000),
    o("satis_faturasi", "2026-02-10", id="F1", cari="C1", M=500000, K=100000),
    o("tahsilat", "2026-02-10", id="P1", cari="C1", yol="nakit", tutar=600000, fatura="F1", fatura_odemesi=True),
    o("satis_faturasi", "2026-02-11", id="F2", cari="C3", M=500000, K=100000),
    o("tahsilat", "2026-02-15", id="P2", cari="C3", yol="havale", banka="B1", tutar=600000, fatura="F2"),
    BIL("bil0", "2026-02-28"),
    o("iptal", "2026-03-05", kaynak="F1"), o("iptal", "2026-03-05", kaynak="F2"),
    BIL("bil2", "2026-02-28"), BIL("bil3", "2026-03-31"), MZ("mz2", "2026-01-01", "2026-02-28"), MZ("mz3", "2026-01-01", "2026-03-31"),
    R("mod2", "moduller", tarih="2026-02-28"), R("af", "acik_faturalar", cari="C3", tarih="2026-03-31"), R("yev", "yevmiye", bas="2026-03-05", son="2026-03-05"),
], {"A": {
    # iptalden ÖNCE alınan 28.02: kasa 1.000 + 6.000. İptalden sonra 28.02: peşin izsiz kalktı → kasa 1.000; defterde C1 6.000 borçlu (cari görünümü 0); C3 tahsil edilmiş, defterde 0 (cari görünümü −6.000)
    "bil0/detay/I.A/100": 700000, "bil0/aktif/I.C": 0,
    "bil2/detay/I.A/100": 100000, "bil2/detay/I.A/102.B1": 600000, "bil2/aktif/I.C": 600000, "bil2/pasif/III.I": 200000, "bil2/pasif/V.F": 1000000, "bil2/aktif_toplam": 1300000,
    "mz2/satirlar/120|C1/bakiye": 600000, "mz2/satirlar/120|C3/bakiye": 0, "mod2/cari|C1": 0, "mod2/cari|C3": -600000,
    # 31.03: C1 0; C3 6.000 alacaklı → Alınan Sipariş Avansları; kâr 0. Peşinin ters hareketi YOK (05.03'te yalnız iki iptal maddesi)
    "mz3/satirlar/120|C1/bakiye": 0, "mz3/satirlar/120|C3/bakiye": -600000, "mz3/satirlar/100/bakiye": 100000, "bil3/pasif/III.D": 600000, "bil3/pasif/V.F": 0, "bil3/aktif_toplam": 700000,
    "af": [], "yev/0/tur": "fatura_iptal", "yev/1/tur": "fatura_iptal", "mz3/satirlar/100/alacak": 0,
    # bakım 25 İ25-4: 28.02 tablosunda Şubat (391 2.000) biten ay; iptal 05.03 Mart'a −2.000 yazar → 31.03 tablosunda iki ay
    "bil0/bilgi": ["KDV_MAHSUBU_YAPILMAMIS:2026-02"], "bil2/bilgi": ["KDV_MAHSUBU_YAPILMAMIS:2026-02"],
    "bil3/bilgi": ["KDV_MAHSUBU_YAPILMAMIS:2026-02", "KDV_MAHSUBU_YAPILMAMIS:2026-03"],
}}, aciklama="Bakım 23 İ23-4, -5: formdaki peşin kendi gününden izsiz kalkar; ayrı girilmiş tahsilat kendi tarihinde kalır ve avans olur.")
# Ders 59: peşini iptal gününde ters kaydeden kod (EK-3 önerisi) bil2 kasası 7.000 → kırmızı; ayrı tahsilatı da kaldıran kod banka 0.

# ------------------------------------------------------------------------------------------------ S221 — (m) stoklu satış ve stoklu alış iptali
S("s221-b23-iptal-stoklu", ["S-MMI-1 = A", "EK-3 A3.5", "EK-3 A3.2", "§5"], [
    o("alis_faturasi", "2026-01-10", id="A1", cari="T1", fatura_turu="stok", M=100000, K=0, kalemler=[{"urun": "U1", "miktar": 10}]),
    o("alis_faturasi", "2026-02-05", id="A2", cari="T2", fatura_turu="stok", M=200000, K=0, kalemler=[{"urun": "U1", "miktar": 10}]),
    o("satis_faturasi", "2026-02-10", id="F1", cari="C1", M=100000, K=0, kalemler=[{"urun": "U1", "miktar": 4}]),
    o("satis_faturasi", "2026-02-12", id="F2", cari="C1", M=50000, K=0, kalemler=[{"urun": "U1", "miktar": 2}]),
    o("iptal", "2026-03-05", kaynak="F1"), o("iptal", "2026-03-10", kaynak="A2"),
    GT("gt2", "2026-02-01", "2026-02-28"), GT("gt3", "2026-03-01", "2026-03-31"), GT("gty", "2026-01-01", "2026-03-31"),
    R("d2", "degerleme", tarih="2026-02-28"), R("d3", "degerleme", tarih="2026-03-31"), BIL("bil3", "2026-03-31"),
], {"A": {
    # 28.02: (1.000 + 2.000) ÷ 20 = 150; kalan 14 → 2.100; Şubat D = 1.000 + 2.000 − 2.100 = 900; A 1.500 → 600
    "d2/urunler/U1/miktar": "14", "d2/toplam": 210000, "gt2/kalemler/A": 150000, "gt2/kalemler/D": 90000, "gt2/kalemler/DNK": 60000,
    # 31.03: alış iptali miktardan ve M'den düşer → 1.000 ÷ 10 = 100; miktar 20 − 6 + 4 − 10 = 8 → 800; Mart D = 2.100 − 2.000 − 800 = −700; A −1.000 → −300
    "d3/urunler/U1/miktar": "8", "d3/toplam": 80000, "gt3/kalemler/A": -100000, "gt3/kalemler/D": -70000, "gt3/kalemler/DNK": -30000,
    "gty/kalemler/A": 50000, "gty/kalemler/D": 20000, "gty/kalemler/DNK": 30000,
    "bil3/aktif/I.C": 50000, "bil3/aktif/I.E": 80000, "bil3/pasif/III.B": 100000, "bil3/pasif/V.F": 30000,
}}, aciklama="Bakım 23 İ23-8: satış iptalinde mal, alış iptalinde mal çıkışı ters kaydın gününde; ağırlıklı ortalama iptal edilen alışı düşer.")
# Ders 59: stoğu fatura gününde geri alan kod d2 18 / 10; alış iptalinde yalnız miktarı düşen kod birimi 300 yapar.

# ------------------------------------------------------------------------------------------------ S222 — S-MMI-2 = A: müşteride Alacak Yaz'ın nedeni
S("s222-b23-alacak-yaz-nedeni", ["S-MMI-2 = A", "EK-3 G", "C-02", "C-03"], [
    o("satis_faturasi", "2026-03-01", id="F1", cari="C1", M=800000, K=160000),
    o("satis_faturasi", "2026-03-02", id="F2", cari="C3", M=100000, K=0),
    o("satis_faturasi", "2026-03-03", id="F3", cari="C2", M=60000, K=0),
    o("alacak_yaz", "2026-03-15", id="Y1", cari="C1", tutar=175000, neden="indirim", aciklama="İskonto"),
    o("alacak_yaz", "2026-03-16", id="Y2", cari="C3", tutar=20000, neden="diger", aciklama="Fark"),
    o("alacak_yaz", "2026-03-17", id="Y3", cari="T1", tutar=5000, aciklama="Fark"),
    o("alacak_yaz", "2026-03-18", id="Y4", cari="C3", tutar=10000, aciklama="Fark"),
    o("alacak_yaz", "2026-03-19", id="Y5", cari="C2", tutar=6000, neden="diger", aciklama="Fark"),
    o("alacak_yaz", "2026-03-20", id="Y6", cari="C2", tutar=4000, neden="indirim", aciklama="Fark"),
    MZ("mz0", "2026-01-01", "2026-03-31"),
    o("duzenle", kaynak="Y5", degisiklik={"neden": "indirim"}), o("duzenle", kaynak="Y6", degisiklik={"neden": "diger"}),
    MZ("mz", "2026-01-01", "2026-03-31"), GT("gt", "2026-01-01", "2026-03-31"), R("ko", "kdv_ozeti", ay="2026-03"),
], {"A": {
    "redler": [],
    # düzeltmeden önce 611 1.750 + 40 = 1.790; 770.90 200 + 50 + 100 + 60 = 410. Sonra 611 1.750 + 60 = 1.810; 770.90 200 + 50 + 100 + 40 = 390
    "mz0/satirlar/611/bakiye": 179000, "mz0/satirlar/770.90/bakiye": 41000, "mz/satirlar/611/bakiye": 181000, "mz/satirlar/770.90/bakiye": 39000,
    "mz/satirlar/120|C1/bakiye": 785000, "mz/satirlar/120|C3/bakiye": 70000, "mz/satirlar/120|C2/bakiye": 50000, "mz/satirlar/320|T1/bakiye": -5000,
    "mz/satirlar/391/bakiye": -160000, "ko/hesaplanan": 160000, "ko/indirilecek": 0,
    # A 9.600, B 1.810, C 7.790, E 390 → 7.400
    "gt/kalemler/A": 960000, "gt/kalemler/B": 181000, "gt/kalemler/C": 779000, "gt/kalemler/E": 39000, "gt/kalemler/DNK": 740000,
}}, aciklama="Bakım 23 İ23-10: İndirim / İskonto → 611 (Satış İndirimleri), KDV değişmez; Diğer ve tedarikçi → 770.90; düzeltmede neden değişir.")
# Ders 59: KDV'yi içinden ayıran kod 611 1.458,33; bütün müşteri Alacak Yaz'larını 611'e yazan kod 2.200.

# ------------------------------------------------------------------------------------------------ S223 — S-MMI-4 = A: finansman, Diğer Giderler, tanınmayan tür + alıştan iadeleri (boş tür ATLANDI: İ23-11)
S("s223-b23-gider-turleri-ve-iadeleri", ["S-MMI-4 = A", "F-06", "F-08", "M14"], [
    o("alis_faturasi", "2026-03-05", id="A1", cari="T1", fatura_turu="gider", gider_turu="finansman", M=250000, K=50000),
    o("alis_faturasi", "2026-03-06", id="A2", cari="T1", fatura_turu="gider", gider_turu="diger", M=70000, K=0),
    o("alis_faturasi", "2026-03-07", id="A3", cari="T1", fatura_turu="gider", gider_turu="bilinmeyen_tur", M=30000, K=0),
    MZ("mz0", "2026-01-01", "2026-03-31"),
    o("alis_iade_faturasi", "2026-03-10", id="I1", cari="T1", fatura_turu="gider", gider_turu="finansman", M=50000, K=10000, asil_fatura="A1"),
    o("alis_iade_faturasi", "2026-03-11", id="I2", cari="T1", fatura_turu="gider", gider_turu="diger", M=20000, K=0, asil_fatura="A2"),
    o("alis_iade_faturasi", "2026-03-12", id="I3", cari="T1", fatura_turu="gider", gider_turu="bilinmeyen_tur", M=5000, K=0, asil_fatura="A3"),
    o("alis_faturasi", "2026-03-20", id="A4", cari="T1", fatura_turu="gider", gider_turu="genel", M=10000, K=0),
    o("duzenle", kaynak="A4", degisiklik={"gider_turu": "finansman"}),
    MZ("mz", "2026-01-01", "2026-03-31"), GT("gt", "2026-01-01", "2026-03-31"),
], {"A": {
    # S-MMI-4'ün örneği: B 780 2.500, B 191 500 / A 320 3.000
    "mz0/satirlar/780/bakiye": 250000, "mz0/satirlar/191/bakiye": 50000, "mz0/satirlar/770/bakiye": 70000, "mz0/satirlar/770.90/bakiye": 30000,
    # 780 2.500 − 500 + 100 (A4 düzeltmesi) = 2.100; 770 700 − 200; 770.90 300 − 50; 320 = −(3.000 − 600 + 700 − 200 + 300 − 50 + 100) = −3.250; iadenin KDV'si 391
    "mz/satirlar/780/bakiye": 210000, "mz/satirlar/770/bakiye": 50000, "mz/satirlar/770.90/bakiye": 25000, "mz/satirlar/320|T1/bakiye": -325000,
    "mz/satirlar/191/bakiye": 50000, "mz/satirlar/391/bakiye": -10000,
    "gt/kalemler/H": 210000, "gt/kalemler/E": 75000, "gt/kalemler/DNK": -285000,
}}, aciklama="Bakım 23 İ23-11: finansman 780 (Gelir Tablosu H), Diğer Giderler 770, tanınmayan 770.90; iade asıl kalemin hesabını alacaklandırır; Düzenle ile tür değişir.")

# ------------------------------------------------------------------------------------------------ S224 — S-MMI-5 = A: EK-3 §B1 tablosu (karşılık 0 / 6.000 / 9.000 / tam); kutu işaretsiz eş C3
for _har, _R224 in (("a", 0), ("b", 600000), ("c", 900000), ("d", 1008000)):
    # W 10.080, P = 10.080 × 1.680 ÷ 10.080 = 1.680. Kutulu (C1): Z = 8.400 − R → 659 ya da 644. Kutusuz (C3): 659 = 10.080 − R.
    # net gider her düzeyde: C1 8.400 + C3 10.080 = 18.480; satış 16.800 → DNK −1.680
    _659 = {0: 840000 + 1008000, 600000: 240000 + 408000, 900000: 0 + 108000, 1008000: 0}[_R224]
    _644 = {0: 0, 600000: 0, 900000: 60000, 1008000: 168000}[_R224]
    _GTG = {0: 1848000, 600000: 1848000, 900000: 1908000, 1008000: 2016000}[_R224]        # 654 (2 × R) + 659
    S(f"s224{_har}-b23-degersiz-kdv-payi-karsilik-{_R224 // 100}", ["S-MMI-5 = A", "EK-3 B1", "J-05", "KG-21"], [
        o("satis_faturasi", "2026-03-01", id="F1", cari="C1", M=840000, K=168000), o("satis_faturasi", "2026-03-02", id="F2", cari="C3", M=840000, K=168000),
        o("supheliye_al", "2026-06-01", id="S1", cari="C1", tutar=1008000), o("supheliye_al", "2026-06-01", id="S2", cari="C3", tutar=1008000)]
      + ([o("karsilik_ayir", "2026-06-02", cari="C1", tutar=_R224, kayit="S1"), o("karsilik_ayir", "2026-06-02", cari="C3", tutar=_R224, kayit="S2")] if _R224 else [])
      + [o("degersiz_yaz", "2026-11-10", id="D1", cari="C1", kayit="S1", kdv_payi=True), o("degersiz_yaz", "2026-11-10", id="D2", cari="C3", kayit="S2"),
         o("iptal", "2026-11-20", kaynak="F1"),                             # RET: Değersiz yazılmış cari (EK-3 A3.6)
         MZ("mz", "2026-01-01", "2026-12-31"), GT("gt", "2026-01-01", "2026-12-31"), R("ko", "kdv_ozeti", ay="2026-11"), R("yev", "yevmiye", bas="2026-11-10", son="2026-11-10")],
      {"A": {"mz/satirlar/191/bakiye": 168000, "ko/indirilecek": 168000, "mz/satirlar/128|C1/bakiye": 0, "mz/satirlar/128|C3/bakiye": 0,
             "mz/satirlar/129|C1/bakiye": 0, "mz/satirlar/129|C3/bakiye": 0, "mz/satirlar/659/bakiye": _659, "mz/satirlar/644/bakiye": -_644, "mz/satirlar/654/bakiye": 2 * _R224,
             "gt/kalemler/A": 1680000, "gt/kalemler/G": _GTG, "gt/kalemler/F": _644, "gt/kalemler/DNK": -168000, "yev/0/kaynak": "D1", "yev/1/kaynak": "D2", "redler": ["IPTAL_DEGERSIZ"]}},
      aciklama=f"Bakım 23 İ23-12: Değersiz Alacak'ta KDV payı, karşılık {_R224 // 100} TL; kutu işaretsiz eşi C3.")
# Ders 59: yalnız 6.000 karşılıkla sınayan test 644 dalını görmez (EK-3 §H); payı iç yüzdeyle (÷ 1,2) bulan kod burada AYNI çıkar → s226 (tevkifat, karışık oran) ayırır.

# ------------------------------------------------------------------------------------------------ S225 — EK-3 §B3.2, B3.3, B3.4: kısmi yazım, birikimli yuvarlama, Borç Yaz + fatura karışık
S("s225-b23-degersiz-kismi-kurus-karisik", ["S-MMI-5 = A", "EK-3 B3.2", "EK-3 B3.3", "EK-3 B3.4", "M13"], [
    o("satis_faturasi", "2026-03-01", id="F1", cari="C1", M=840000, K=168000),
    o("borc_yaz", "2026-03-01", id="BY", cari="C3", tutar=200000, aciklama="Fark"),
    o("satis_faturasi", "2026-03-02", id="F2", cari="C2", M=83333, K=16667),
    o("satis_faturasi", "2026-03-10", id="F3", cari="C3", M=500000, K=100000),
    o("supheliye_al", "2026-06-01", id="S1", cari="C1", tutar=1008000), o("supheliye_al", "2026-06-01", id="S2", cari="C2", tutar=100000),
    o("supheliye_al", "2026-06-01", id="S3", cari="C3", tutar=800000), o("karsilik_ayir", "2026-06-02", cari="C1", tutar=600000, kayit="S1"),
    o("degersiz_yaz", "2026-10-05", id="D1", cari="C1", kayit="S1", tutar=403200, kdv_payi=True),
    o("degersiz_yaz", "2026-10-06", id="K1", cari="C2", kayit="S2", tutar=33333, kdv_payi=True),
    o("degersiz_yaz", "2026-10-07", id="D3", cari="C3", kayit="S3", tutar=500000, kdv_payi=True),
    MZ("mz10", "2026-01-01", "2026-10-05"),
    o("degersiz_yaz", "2026-11-05", id="D2", cari="C1", kayit="S1", tutar=604800, kdv_payi=True),
    o("degersiz_yaz", "2026-11-06", id="K2", cari="C2", kayit="S2", tutar=33333, kdv_payi=True),
    o("degersiz_yaz", "2026-12-07", id="K3", cari="C2", kayit="S2", tutar=33334, kdv_payi=True),
    R("ko10", "kdv_ozeti", ay="2026-10"), R("ko11", "kdv_ozeti", ay="2026-11"), R("ko12", "kdv_ozeti", ay="2026-12"),
    MZ("mz", "2026-01-01", "2026-12-31"), R("g3", "gecikmis", cari="C3", tarih="2026-12-31"), GT("gt", "2026-01-01", "2026-12-31"),
], {"A": {
    "redler": [],
    # C1 (EK-3 B3.4): 05.10 W 4.032: B 129 4.032, B 191 672 / A 128 4.032, A 644 672; 05.11 W 6.048: B 129 1.968, B 191 1.008, B 659 3.072 / A 128 6.048
    "mz10/satirlar/128|C1/bakiye": 604800, "mz10/satirlar/129|C1/bakiye": -196800, "mz10/satirlar/191/bakiye": 67200, "mz10/satirlar/644/bakiye": -67200, "mz10/satirlar/659/bakiye": 0,
    # C2 (EK-3 B3.3): 333,33 → 55,56; birikimli 666,66 → 111,11 − 55,56 = 55,55; 1.000,00 → 166,67 − 111,11 = 55,56. C3 (EK-3 B3.2): 2.000 Borç Yaz (pay 0) + 3.000 fatura (pay 500)
    "ko10/indirilecek": 122756, "ko11/indirilecek": 106355, "ko12/indirilecek": 5556,           # 672 + 55,56 + 500 ; 1.008 + 55,55 ; 55,56
    "mz/satirlar/191/bakiye": 234667, "mz/satirlar/128|C1/bakiye": 0, "mz/satirlar/128|C2/bakiye": 0, "mz/satirlar/128|C3/bakiye": 300000, "g3/supheli": 300000,
    # 659: C1 3.072 + C2 (277,77 + 277,78 + 277,78 = 833,33) + C3 (5.000 − 500) = 8.405,33; 644 672; 654 6.000
    "mz/satirlar/659/bakiye": 840533, "mz/satirlar/644/bakiye": -67200, "mz/satirlar/654/bakiye": 600000, "mz/satirlar/129|C1/bakiye": 0,
    "gt/kalemler/G": 1440533, "gt/kalemler/F": 67200,
}}, aciklama="Bakım 23 İ23-12: iki parçada yazım (karşılık önce, fazlası 644), üç parçada birikimli kuruş, Borç Yaz + fatura karışık kalan.")
# Ders 59: her parçayı ayrı yuvarlayan kod 191'i 1 kuruş fazla (166,68) yapar; karışıkta orantıyı 5.000 ÷ 8.000 ile kuran kod 625 verir; faturayı önce kapatan kod 833,33.

# ------------------------------------------------------------------------------------------------ S226 — EK-3 §B3.1: tevkifatlı fatura; iadesi olan fatura
S("s226-b23-degersiz-tevkifat-ve-iade", ["S-MMI-5 = A", "EK-3 B3.1", "F-03", "F-07"], [
    o("satis_faturasi", "2026-03-01", id="F1", cari="C1", M=1000000, K=200000, T=100000),
    o("satis_faturasi", "2026-03-02", id="F2", cari="C2", M=500000, K=90000),             # 4.000 × %20 + 1.000 × %10
    o("satis_iade_faturasi", "2026-04-01", id="I2", cari="C2", M=100000, K=10000, asil_fatura="F2"),   # %10'luk kısmın iadesi
    o("supheliye_al", "2026-06-01", id="S1", cari="C1", tutar=1100000), o("supheliye_al", "2026-06-01", id="S2", cari="C2", tutar=480000),
    o("degersiz_yaz", "2026-11-05", cari="C1", kayit="S1", tutar=550000, kdv_payi=True), o("degersiz_yaz", "2026-11-06", cari="C2", kayit="S2", tutar=120000, kdv_payi=True),
    MZ("mz", "2026-01-01", "2026-12-31"), R("ko", "kdv_ozeti", ay="2026-11"),
], {"A": {
    # F1: beyan edilen 2.000 − 1.000 = 1.000, cari 11.000 → 5.500 × 1.000 ÷ 11.000 = 500. F2: iade düşülmüş KDV 900 − 100 = 800, tutar 5.900 − 1.100 = 4.800 → 1.200 × 800 ÷ 4.800 = 200
    "ko/indirilecek": 70000, "mz/satirlar/191/bakiye": 80000,                              # + Nisan iadesinin 100'ü
    "mz/satirlar/659/bakiye": 600000, "mz/satirlar/128|C1/bakiye": 550000, "mz/satirlar/128|C2/bakiye": 360000,
}}, aciklama="Bakım 23 İ23-12: pay tevkifatlı faturada beyan edilen KDV'den, iadeli faturada iade düşülmüş hâliyle.")
# Ders 59: tevkifatı düşmeyen kod 5.500 × 2.000 ÷ 11.000 = 1.000; iadeyi düşmeyen kod 1.200 × 900 ÷ 5.900 = 183,05.

# ------------------------------------------------------------------------------------------------ S227 — EK-3 §B3.5: devirden gelen fatura kaleminde pay asıl faturadan, arşivdeki birikimle; açılış kaleminde 0
_S227 = [
    o("cari_acilis", "2026-01-01", id="AC3", cari="C3", yon="borc", tutar=100000),
    o("satis_faturasi", "2026-03-01", id="F1", cari="C1", M=840000, K=168000), o("kdv_mahsup", ay="2026-03"),
    o("satis_faturasi", "2026-04-01", id="F2", cari="C2", M=100000, K=20000), o("kdv_mahsup", ay="2026-04"),
    o("supheliye_al", "2026-06-01", id="S1", cari="C1", tutar=1008000), o("karsilik_ayir", "2026-06-02", cari="C1", tutar=600000, kayit="S1"),
    o("degersiz_yaz", "2026-11-05", id="D1", cari="C1", kayit="S1", tutar=403200, kdv_payi=True), o("kdv_mahsup", ay="2026-11")]
_Y227 = [
    o("supheliye_al", "2027-01-15", id="S3", cari="C3", tutar=100000), o("supheliye_al", "2027-01-20", id="S2", cari="C2", tutar=120000),
    o("degersiz_yaz", "2027-02-10", id="D2", cari="C1", kayit="S1", tutar=604800, kdv_payi=True), o("degersiz_yaz", "2027-02-11", id="D3", cari="C3", kayit="S3", kdv_payi=True),
    o("degersiz_yaz", "2027-02-12", id="D4", cari="C2", kayit="S2", kdv_payi=True),
    R("ko", "kdv_ozeti", ay="2027-02"), GT("gt", "2027-01-01", "2027-02-28"), MZ("mz", "2027-01-01", "2027-02-28")]
_E227 = {
    "redler": [],
    # D2: birikim 10.080 → 1.680 − 672 = 1.008; karşılık 1.968 → 659 3.072. D3: açılış → 0, 659 1.000. D4: 1.200 × 200 ÷ 1.200 = 200, 659 1.000. Şubat İ 1.208; G 5.072
    "ko/indirilecek": 120800, "gt/kalemler/G": 507200, "gt/kalemler/F": 0, "gt/kalemler/DNK": -507200,
    # 360: Mart 1.680 + Nisan 200; 190: Kasım 672
    "mz/satirlar/191/bakiye": 120800, "mz/satirlar/190/bakiye": 67200, "mz/satirlar/360/bakiye": -188000,
    "mz/satirlar/128|C1/bakiye": 0, "mz/satirlar/128|C2/bakiye": 0, "mz/satirlar/128|C3/bakiye": 0, "mz/satirlar/129|C1/bakiye": 0}
S("s227-b23-degersiz-gecen-yilin-faturasi-devirli", ["S-MMI-5 = A", "EK-3 B3.5", "S-KD3-3 = a", "N-12", "M13"],
  _S227 + [o("devir", K="2026-12-31", bugun="2027-01-05", ad="d"), GT("gta", "2026-01-01", "2026-12-31", dosya="arsiv")] + _Y227,
  {"A": dict(_E227, **{"gta/kalemler/A": 940000, "gta/kalemler/G": 600000, "gta/kalemler/F": 67200, "gta/kalemler/DNK": 407200,
                       "d/yeni_acilis/128|C1": 604800, "d/yeni_acilis/129|C1": -196800, "d/yeni_acilis/190": 67200})},
  aciklama="Bakım 23 İ23-12: devirden gelen fatura kaleminde pay arşivdeki faturadan (arşivde yazılmış parçayla birikimli); açılıştan doğan alacakta 0.")
S("s227d-b23-degersiz-gecen-yilin-faturasi-devirsiz", ["S-MMI-5 = A", "EK-3 B3.5", "S-KD3-3 = a"], _S227 + _Y227, {"A": dict(_E227)}, aciklama="Bakım 23 İ23-12: s227'nin devirsiz eşi.")
# Ders 59: devirden gelen kaleme 0 yazan kod ko 0; arşivdeki birikimi unutan kod bu veride D2'yi aynı bulur (oran tam bölünür) → kuruş ayrımı test_model BakimB23'te.

# ------------------------------------------------------------------------------------------------ S228 — 1.8 (1), (3): işaretsiz ödemede kutu sonradan işaretlenir → kalanı kadar; sonra tutar düzeltilir → o kısım sabit
S("s228-b23-gider-odemesi-sonradan-isaret", ["S-PG-1", "S-PG-6", "S-PG-8", "EK-3 F", "İ15-1"], [
    o("alis_faturasi", "2026-10-10", id="A1", cari="D1", fatura_turu="gider", gider_turu="genel", M=300000, K=0),
    o("odeme", "2026-10-16", id="O1", cari="D1", yol="havale", banka="B1", tutar=1200000),
    o("alis_faturasi", "2026-10-20", id="A2", cari="D1", fatura_turu="gider", gider_turu="genel", M=200000, K=0),
    o("duzenle", kaynak="O1", degisiklik={"gider_odemesi": True, "gider_adi": "Reklam ve Pazarlama"}),
    MZ("mz1", "2026-01-01", "2026-10-31"), R("ak1", "acik_kalemler", cari="D1", tarih="2026-10-31"),
    o("duzenle", kaynak="O1", degisiklik={"tutar": 1300000}),
    MZ("mz2", "2026-01-01", "2026-10-31"), GT("gt", "2026-10-01", "2026-10-31"),
], {"A": {
    "redler": [],
    # ödeme 12.000: A1 3.000 + A2 2.000 kapandı → kalan 7.000 → B 760 7.000 / A 336. (ödeme gününün görüntüsüyle ölçen kod 9.000 yazar)
    "mz1/satirlar/760/bakiye": 700000, "mz1/satirlar/770/bakiye": 500000, "mz1/satirlar/336|D1/bakiye": 0, "ak1": [], "mz1/satirlar/102.B1/bakiye": -1200000,
    # tutar 13.000: açık borca giden 5.000 sabit → karşılık 8.000
    "mz2/satirlar/760/bakiye": 800000, "mz2/satirlar/336|D1/bakiye": 0, "gt/kalemler/E": 1300000,
}}, aciklama="Bakım 23 İ23-14: işaretsiz ödemede kutuyu sonradan işaretlemek kalanı kadar karşılık yazar; sonraki tutar düzeltmesinde açık borca giden kısım sabit.")

# ------------------------------------------------------------------------------------------------ S229 — 1.9: K-1, K-2, K-3 ve S-C6ON-1 = A
S("s229-b23-kural-farki-tablolarda", ["S-C6ON-1 = A", "K-1", "K-2", "K-3", "N-16", "S197"], [
    o("evrak_acilis", "2026-01-01", evrak="CK1", evrak_turu="cek", yon="alinan", durum="portfoy", tutar=300000, cari="C1"),
    o("donem_kilitle", tarih="2026-03-31", kural="2.4.9"),
    BIL("b0", "2026-04-30"), GT("g0", "2026-01-01", "2026-04-30"),
    o("kural_farki_duzelt", id="KF1"),                                     # fiş 01.04.2026: B 602 / A 519 3.000
    BIL("b1", "2026-04-30"), GT("g1", "2026-01-01", "2026-04-30"), BIL("b1m", "2026-03-31"), GT("g1m", "2026-01-01", "2026-03-31"), GT("g1n", "2026-04-01", "2026-04-30"),
    o("donem_kilidi_ac", yedekten=True),                                   # eski sürümde kaldırılmış kilit: fiş etkin, kilit yok
    BIL("b2", "2026-04-30"), GT("g2", "2026-01-01", "2026-04-30"), BIL("b2m", "2026-03-31"), GT("g2m", "2026-01-01", "2026-03-31"),
    o("fis_ters", fis="KF1", tarih="2026-04-01"),
    BIL("b3", "2026-04-30"), GT("g3", "2026-01-01", "2026-04-30"),
], {"A": {
    "redler": [],
    # fişten önce: donmuş 602 3.000 (eski kural) → iki tabloda da neden; 519 donmuş defterde 0
    "b0/kesin_degil": ["KURAL_DEGISIKLIGI_FARKI"], "g0/kesin_degil": ["KURAL_DEGISIKLIGI_FARKI"], "g0/kalemler/A": 300000,
    # K-1: fişle kapandı → neden yok (519 3.000 eşleşmemiş açılış kalır). K-2: 31.03 tablosunda ham fark. Yalnız Nisan aralığında neden yok (A = fişin −3.000'i)
    "b1/kesin_degil": ["TAMAMLANMAMIS_ACILIS"], "g1/kesin_degil": [], "g1/kalemler/A": 0,
    "b1m/kesin_degil": ["KURAL_DEGISIKLIGI_FARKI"], "g1m/kesin_degil": ["KURAL_DEGISIKLIGI_FARKI"], "g1m/kalemler/A": 300000, "g1n/kesin_degil": [], "g1n/kalemler/A": -300000,
    # S-C6ON-1: kilit yok, fiş geçerli → fişin tamamı fazla: iki tabloda da neden; fişten önceki günde yok
    "b2/kesin_degil": ["KURAL_DEGISIKLIGI_FARKI", "TAMAMLANMAMIS_ACILIS"], "g2/kesin_degil": ["KURAL_DEGISIKLIGI_FARKI"], "g2/kalemler/A": -300000,
    "b2m/kesin_degil": ["TAMAMLANMAMIS_ACILIS"], "g2m/kesin_degil": [],
    # ters kaydedilince neden kalkar
    "b3/kesin_degil": ["TAMAMLANMAMIS_ACILIS"], "g3/kesin_degil": [], "g3/kalemler/A": 0,
    # bakım 25 İ25-3: yalnız b1'de (fiş etkin, kilit var, kalan 0). b0 / b1m fişten önce; b2 / b2m kilit yok; b3 fiş ters kaydedildi
    "b1/bilgi": ["KURAL_FARKI_DUZELTILDI"], "b0/bilgi": [], "b1m/bilgi": [], "b2/bilgi": [], "b2m/bilgi": [], "b3/bilgi": [],
    # Ders 59: fişin varlığına bakan kod b2'de de yazar; fiş tarihine bakmayan kod b1m'de de yazar
}}, aciklama="Bakım 23 İ23-15: Kural Değişikliği Farkı nedeni iki tabloda; fişle kapanınca yok, fişten önceki günde ham fark; kilit yokken geçerli fiş → neden.")
S("s229b-b23-kural-farki-yalniz-bilanco-hesabi", ["K-3", "M-01"], [
    o("kasa_acilis", "2026-01-02", tutar=100000), o("donem_kilitle", tarih="2026-03-31", kural="2.4.9"), BIL("b", "2026-03-31"), GT("g", "2026-01-01", "2026-03-31"),
], {"A": {"b/kesin_degil": ["KURAL_DEGISIKLIGI_FARKI"], "g/kesin_degil": []}},       # fark 500 ↔ 519: gelir / gider hesabına düşen kısmı yok → Gelir Tablosu'nda neden yok
  aciklama="Bakım 23 İ23-15 (K-3): fark yalnız bilanço hesaplarındaysa Gelir Tablosu'nda neden yazılmaz.")

# ------------------------------------------------------------------------------------------------ S230 — 1.7: KDV İndirim Dönemi (EK-3 §C örnek 1 ve 2), devir eşi
_S230 = [
    o("satis_faturasi", "2026-11-05", id="F1", cari="C1", M=50000, K=10000),
    o("alis_faturasi", "2026-11-25", id="A2", cari="T1", fatura_turu="gider", gider_turu="satis", M=100000, K=20000, indirim_ayi="2026-12"),
    o("kdv_mahsup", ay="2026-11"), MZ("mz11", "2026-01-01", "2026-11-30"),
    o("alis_faturasi", "2026-12-28", id="A1", cari="T1", fatura_turu="gider", gider_turu="genel", M=400000, K=80000, indirim_ayi="2027-01"),
    R("ko12", "kdv_ozeti", ay="2026-12"), o("kdv_mahsup", ay="2026-12"), BIL("bil", "2026-12-31"), GT("gt", "2026-12-01", "2026-12-31")]
_Y230 = [o("alis_faturasi", "2027-01-10", id="A3", cari="T1", fatura_turu="gider", gider_turu="genel", M=100000, K=20000), R("ko1", "kdv_ozeti", ay="2027-01"),
         o("kdv_mahsup", ay="2027-01"), MZ("mz1", "2027-01-01", "2027-01-31")]
_E230 = {
    "redler": [],
    # Kasım mahsubu A2'nin 200'ünü ALMAZ: 360 100, 191 200. Aralık mahsubu alır → 190 200; A1'in 800'ü 191'de bekler. Bilanço 31.12 I.H 200 + 800 = 1.000; satıcılar 1.200 + 4.800
    "mz11/satirlar/191/bakiye": 20000, "mz11/satirlar/360/bakiye": -10000, "ko12/indirilecek": 20000,
    "bil/aktif/I.H": 100000, "bil/detay/I.H/191": 80000, "bil/pasif/III.B": 600000, "bil/kesin_degil": [], "gt/kalemler/E": 400000,
    # Ocak: 800 + 200 → 190 200 + 1.000 = 1.200
    "ko1/indirilecek": 100000, "mz1/satirlar/191/bakiye": 0, "mz1/satirlar/190/bakiye": 120000, "mz1/satirlar/360/bakiye": -10000}
S("s230-b23-kdv-indirim-donemi-devirli", ["KG-7", "EK-3 C", "M8", "S-KD3-3 = a"], _S230 + [o("devir", K="2026-12-31", bugun="2027-01-05", ad="d")] + _Y230,
  {"A": dict(_E230, **{"d/yeni_acilis/191": 80000, "d/yeni_acilis/190": 20000})}, aciklama="Bakım 23 (1.7): gider faturanın yılında, KDV seçilen ayda; arada 191'de bekler; devirli dosya.")
S("s230d-b23-kdv-indirim-donemi-devirsiz", ["KG-7", "EK-3 C", "M8", "S-KD3-3 = a"], _S230 + _Y230, {"A": dict(_E230)}, aciklama="Bakım 23 (1.7): s230'un devirsiz eşi.")

# ------------------------------------------------------------------------------------------------ S231 — KS41-5: s121'in kartsız (bağsız) tahsilatlı eşi — gecikmiş kalem önce kapanır
S("s231-b23-kapali-kart-bagsiz-tahsilat", ["KS41-5 = A", "S220", "S2"], [
    o("taksit_karti", "2026-01-15", id="TK1", cari="C1", kaynak="yeni_borc", toplam=90000, taksitler=_TK3x30b),
    o("tahsilat", "2026-03-01", id="P1", cari="C1", yol="nakit", tutar=30000, taksit_karti="TK1"),
    o("taksit_kapat", "2026-04-10", kart="TK1"),
    o("tahsilat", "2026-04-20", id="P3", cari="C1", yol="nakit", tutar=20000),
    R("g", "gecikmis", cari="C1", tarih="2026-04-21"), R("ak", "acik_kalemler", cari="C1", tarih="2026-04-21"), MZ("mz", "2026-01-01", "2026-04-30"),
], {"A": {
    "redler": [], "g/gecikmis": 40000,                                     # 01.04 kalemi 300 − 200 = 100; 10.04 kalemi 300
    "ak": [{"k": "kart_kalani:TK1", "tur": "kart_kalani", "kalan": 10000, "vade": "2026-04-01", "tarih": "2026-01-15"},
           {"k": "kart_kalani:TK1", "tur": "kart_kalani", "kalan": 30000, "vade": "2026-04-10", "tarih": "2026-01-15"}],
    "mz/satirlar/120|C1/bakiye": 40000, "mz/satirlar/100/bakiye": 50000,
}}, aciklama="Bakım 23 İ23-16: Kartı Kapat görmüş kartın carisine bağsız tahsilat kabul; önceden gecikmiş kalem önce kapanır (s121'in kartlı tahsilatı reddedilir).")

# ------------------------------------------------------------------------------------------------ S232 — S-MSUX-1 = A: devirden önce şüpheliye alınmış fatura yeni yılda Açık Faturalar'da kendi açığıyla
_S232 = [o("satis_faturasi", "2026-05-01", id="F1", cari="C1", M=100000, K=0), o("satis_faturasi", "2026-05-02", id="F2", cari="C3", M=50000, K=0),
         o("supheliye_al", "2026-06-01", id="S1", cari="C1", tutar=70000), o("supheliye_al", "2026-06-01", id="S2", cari="C3", tutar=50000)]
_Y232 = [R("af1", "acik_faturalar", cari="C1", tarih="2027-01-10"), R("af3", "acik_faturalar", cari="C3", tarih="2027-01-10"), R("ak1", "acik_kalemler", cari="C1", tarih="2027-01-10"),
         R("ak3", "acik_kalemler", cari="C3", tarih="2027-01-10"), R("g1", "gecikmis", cari="C1", tarih="2027-01-10"), MZ("mz", "2027-01-01", "2027-01-31")]
_E232 = {"redler": [], "af1": [{"fatura": "F1", "kalan": 100000, "vade": "2026-05-01", "tarih": "2026-05-01"}], "af3": [{"fatura": "F2", "kalan": 50000, "vade": "2026-05-02", "tarih": "2026-05-02"}],
         "ak1": [{"k": "fatura:F1", "tur": "fatura", "kalan": 30000, "vade": "2026-05-01", "tarih": "2026-05-01"}], "ak3": [], "g1/gecikmis": 30000, "g1/supheli": 70000,
         "mz/satirlar/120|C1/bakiye": 30000, "mz/satirlar/128|C1/bakiye": 70000, "mz/satirlar/128|C3/bakiye": 50000}
S("s232-b23-devirde-supheli-fatura-devirli", ["S-MSUX-1 = A", "S213 = B", "N-12"], _S232 + [o("devir", K="2026-12-31", bugun="2027-01-05", ad="d")] + _Y232, {"A": dict(_E232)},
  aciklama="Bakım 23 İ23-16: devirden önce şüpheliye alınmış fatura yeni yılda Açık Faturalar'da kendi açığının tamamıyla; açık kalem ve bakiyeye ek tutar yok.")
S("s232d-b23-devirde-supheli-fatura-devirsiz", ["S-MSUX-1 = A", "S213 = B"], _S232 + _Y232, {"A": dict(_E232)}, aciklama="Bakım 23 İ23-16: s232'nin devirsiz eşi.")


# ================================================================================================ kâhin bakımı 24 / K-D 12 (2.5.5; README İ24-1 … İ24-6)
# Beklenenler ELLE (model koşulmadan) yazıldı; model değişmeden ÖNCE kaydedildi; hesap yorumda.
# ------------------------------------------------------------------------------------------------ S233 — S-255-21 = A: üç yıl üst üste kâr, üç devir (iki yıllık örnek s134'te)
S("s233-b24-ucuncu-yil-devri-uc-kar", ["S-255-21 = A", "S-1", "EK-1 M4", "EK-2 26", "N-07", "N-13"], [
    o("satis_faturasi", "2026-06-01", id="F1", cari="C1", M=10000000, K=0), o("devir", K="2026-12-31", ad="devir26"),
    o("satis_faturasi", "2027-06-01", id="F2", cari="C1", M=8000000, K=0), o("devir", K="2027-12-31", ad="devir27"),
    o("satis_faturasi", "2028-06-01", id="F3", cari="C1", M=5000000, K=0), BIL("bil28", "2028-06-30"), o("devir", K="2028-12-31", ad="devir28"),
    R("yevK", "yevmiye", dosya="arsiv", bas="2028-12-31", son="2028-12-31"), BIL("bil29", "2029-01-01"), MZ("mz29", "2029-01-01", "2029-01-01"),
], {"A": {
    "redler": [],
    # 2028 içinde: 2026 100.000 (570.2026) + 2027 80.000 (Dağıtılmamış) = 180.000; yılın kendi kârı 50.000; alacak 230.000
    "bil28/pasif/V.D": 18000000, "bil28/detay/V.D/570.2026": 10000000, "bil28/detay/V.D/" + _ONCEKI.format(2027): 8000000, "bil28/pasif/V.F": 5000000, "bil28/pasif_toplam": 23000000,
    # 31.12.2028: YALNIZ 2027'nin 590'ı aktarılır (2026 zaten 570.2026'da), SONRA 2028 kapanışı
    "devir28/kapanis/aktarim": {"2027": 8000000}, "devir28/kapanis/sonuc": 5000000, "yevK/0/tur": "onceki_yil_sonucu", "yevK/1/tur": "kapanis",
    "yevK/0/satirlar/0/h": "590", "yevK/0/satirlar/0/b": 8000000, "yevK/0/satirlar/1/h": "570.2027", "yevK/0/satirlar/1/a": 8000000,
    "devir28/yeni_acilis": {"120|C1": 23000000, "570.2026": -10000000, "570.2027": -8000000, "590": -5000000},
    "mz29/satirlar/570.2026/bakiye": -10000000, "mz29/satirlar/570.2027/bakiye": -8000000, "mz29/satirlar/590/bakiye": -5000000,
    "bil29/pasif/V.D": 23000000, "bil29/detay/V.D/570.2026": 10000000, "bil29/detay/V.D/570.2027": 8000000, "bil29/detay/V.D/" + _ONCEKI.format(2028): 5000000, "bil29/pasif/V.F": 0,
}}, aciklama="Bakım 24 İ24-6: üçüncü yıl devri — 2026 ve 2027 kârı kendi yılının 570'inde, 2028 kârı 590'da.")
# Ders 59: bütün geçmişi tek 570 satırında toplayan (18.000.000), aktarımı kapanan yılın adına yazan (570.2028), üçüncü devirde aktarmayı atlayan (590 = 13.000.000) kod kırmızı.

# ------------------------------------------------------------------------------------------------ S234 — S-255-21 = A: 2026 zarar 30.000, 2027 kâr 80.000, 2028 kâr 50.000; t eşi: 2026 hiç devredilmemiş, tek devir 31.12.2027
_S234 = [o("alis_faturasi", "2026-03-01", id="G1", cari="T1", fatura_turu="gider", gider_turu="genel", M=3000000, K=0)]
_Y234 = [o("satis_faturasi", "2027-02-01", id="F1", cari="C1", M=8000000, K=0), o("devir", K="2027-12-31", ad="devir27"),
         BIL("bil28", "2028-01-01"), MZ("mz28", "2028-01-01", "2028-01-01"),
         o("satis_faturasi", "2028-02-01", id="F2", cari="C1", M=5000000, K=0), o("devir", K="2028-12-31", ad="devir28"), BIL("bil29", "2029-01-01")]
_E234 = {
    "redler": [], "devir27/kapanis/sonuc": 8000000,
    # 2028 açılışı: 580.2026 30.000 borç, 590 80.000 alacak — netleşmiş 50.000 DEĞİL
    "devir27/yeni_acilis": {"120|C1": 8000000, "320|T1": -3000000, "580.2026": 3000000, "590": -8000000},
    "mz28/satirlar/580.2026/bakiye": 3000000, "mz28/satirlar/590/bakiye": -8000000,
    "bil28/pasif/V.E": -3000000, "bil28/detay/V.E/580.2026": -3000000, "bil28/pasif/V.D": 8000000, "bil28/detay/V.D/" + _ONCEKI.format(2027): 8000000, "bil28/pasif/V.F": 0,
    "bil28/aktif/I.C": 8000000, "bil28/pasif/III.B": 3000000, "bil28/pasif_toplam": 8000000,
    # 2029 açılışı: 580.2026 30.000 (yerinde), 570.2027 80.000, 590 50.000
    "devir28/kapanis/aktarim": {"2027": 8000000}, "devir28/kapanis/sonuc": 5000000,
    "devir28/yeni_acilis": {"120|C1": 13000000, "320|T1": -3000000, "570.2027": -8000000, "580.2026": 3000000, "590": -5000000},
    "bil29/pasif/V.E": -3000000, "bil29/detay/V.E/580.2026": -3000000, "bil29/pasif/V.D": 13000000, "bil29/detay/V.D/570.2027": 8000000,
    "bil29/detay/V.D/" + _ONCEKI.format(2028): 5000000, "bil29/pasif/V.F": 0, "bil29/pasif_toplam": 13000000}
S("s234-b24-ikinci-yil-zarar-kar-kar", ["S-255-21 = A", "S-1", "EK-1 M4", "EK-2 26", "N-13"], _S234 + [o("devir", K="2026-12-31", ad="devir26")] + _Y234,
  {"A": dict(_E234, **{"devir26/yeni_acilis/591": 3000000, "devir27/kapanis/aktarim": {"2026": -3000000}})},
  aciklama="Bakım 24 İ24-6: zarar yılı 580.2026'da, kâr yılı 570.2027'de kendi yılıyla; netleştirilmez; üçüncü devirde yerlerinde.")
S("s234t-b24-ikinci-yil-tek-devir", ["S-255-21 = A", "KG-12", "EK-1 M4", "S-KD3-3 = a"], _S234 + _Y234,
  {"A": dict(_E234, **{"devir27/kapanis/onceki_yil/2026/R": -3000000})},
  aciklama="Bakım 24 İ24-6: s234'ün eşi — 2026 ayrıca devredilmeden 31.12.2027'de tek devir; 2028 ve 2029 açılışı aynı.")
# Ders 59: geçmiş yılları netleştiren kod 570 50.000 verir (özkaynak toplamı AYNI; yalnız hesap satırları ayırır). s135'in zarar 30.000 / kâr 50.000'i de ayırır; burada üçüncü yıl ve tek devir eklendi.

# ------------------------------------------------------------------------------------------------ S235 — S-255-28 = A: kart fiyatı olmayan ürün, o yıla tarihli son girişin fiyatı (10 halı × 25 TL)
S("s235-b24-fiyatsiz-urun-devir", ["S-255-28 = A", "KG-10", "S-02", "N-01", "M5"], [
    o("kasa_acilis", "2026-01-01", tutar=100000),
    o("stok_giris", "2027-01-05", urun="U3", miktar=10, tutar=40000, karsi="nakit"),          # K'den sonra, tanesi 40 TL → değeri ETKİLEMEZ
    o("stok_giris", "2026-12-20", urun="U3", miktar=10, tutar=25000, karsi="nakit"),          # Ocak'ta Aralık tarihiyle girilir
    o("devir", K="2026-12-31", bugun="2027-01-10", ad="devir"),
], {"A": {
    "redler": [], "devir/acilis/stok": {"U3": {"miktar": "10", "deger": 25000}}, "devir/arsiv_kapanis/153": 25000, "devir/yeni_acilis/153": 25000,
    "devir/yeni_acilis/100": 75000, "devir/kapanis/sonuc": 0,                                  # 1.000 − 250; stok değeri = 153 → N-01 farkı 0
}}, aciklama="Bakım 24 İ24-5: kartında fiyat olmayan ürün, o yıla tarihli girişin fiyatıyla (10 × 25 = 250 TL).")
# Ders 59: fiyatsız ürünü 0 ile açan (sonuç −25.000), en son girişi yılına bakmadan alan (10 × 40 = 40.000), iki girişin ortalamasını alan (32.500) kod kırmızı.
# Ağırlıklı ortalama ile "son giriş" burada AYNI: aynı yıl farklı fiyatlı giriş iki okumalı (README İ24-5 (c)), kurulmadı.

# ------------------------------------------------------------------------------------------------ S236 — S-255-3 = A: alış silmede ay = KDV İndirim Dönemi doluysa o, boşsa belge ayı
S("s236-b24-alis-silme-indirim-donemi", ["S-255-3 = A", "KG-7", "V-01", "R-03", "R-04"], [
    o("satis_faturasi", "2026-11-05", id="F1", cari="C1", M=300000, K=60000),
    o("alis_faturasi", "2026-10-20", id="A1", cari="T1", fatura_turu="gider", gider_turu="diger", M=100000, K=20000, indirim_ayi="2026-11"),
    o("alis_faturasi", "2026-11-10", id="A2", cari="T1", fatura_turu="gider", gider_turu="diger", M=50000, K=10000),
    o("alis_faturasi", "2026-11-20", id="A3", cari="T2", fatura_turu="gider", gider_turu="diger", M=40000, K=8000, indirim_ayi="2026-12"),
    o("kdv_mahsup", ay="2026-11"), MZ("mz0", "2026-01-01", "2026-12-31"),
    o("sil", kaynak="A1"),                                                                    # RET: Ekim faturası ama dönemi mahsuplu Kasım
    o("sil", kaynak="A2"),                                                                    # RET: dönem boş → belge ayı Kasım mahsuplu
    o("sil", kaynak="A3"),                                                                    # Kasım faturası ama dönemi mahsupsuz Aralık → silinir
    MZ("mz1", "2026-01-01", "2026-12-31"), R("ko11", "kdv_ozeti", ay="2026-11"), R("ko12", "kdv_ozeti", ay="2026-12"),
    o("kdv_mahsup_geri_al", ay="2026-11"), o("sil", kaynak="A1"), MZ("mz2", "2026-01-01", "2026-12-31"), R("ko11b", "kdv_ozeti", ay="2026-11"),
], {"A": {
    "redler": ["FATURA_SIL_KDV_MAHSUPLU", "FATURA_SIL_KDV_MAHSUPLU"],
    # Kasım mahsubu: H 600, İ 200 + 100 = 300 → 360 300; 191'de yalnız Aralık dönemli 80
    "mz0/satirlar/191/bakiye": 8000, "mz0/satirlar/391/bakiye": 0, "mz0/satirlar/360/bakiye": -30000, "mz0/satirlar/320|T1/bakiye": -180000, "mz0/satirlar/320|T2/bakiye": -48000,
    "mz0/satirlar/770/bakiye": 190000,
    "mz1/satirlar/191/bakiye": 0, "mz1/satirlar/360/bakiye": -30000, "mz1/satirlar/320|T1/bakiye": -180000, "mz1/satirlar/320|T2/bakiye": 0, "mz1/satirlar/770/bakiye": 150000,
    "ko11/hesaplanan": 60000, "ko11/indirilecek": 30000, "ko12/indirilecek": 0,
    # mahsup geri alındı, A1 silindi: 391 600 alacak, 191 yalnız A2'nin 100'ü, 320|T1 600, 770 500
    "mz2/satirlar/360/bakiye": 0, "mz2/satirlar/391/bakiye": -60000, "mz2/satirlar/191/bakiye": 10000, "mz2/satirlar/320|T1/bakiye": -60000, "mz2/satirlar/770/bakiye": 50000,
    "ko11b/indirilecek": 10000,
}}, aciklama="Bakım 24 İ24-2: mahsup edilmiş ayın alışı silinmez; ay = KDV İndirim Dönemi doluysa o, boşsa belge ayı.")
# Ders 59: belge ayına bakan kod A1'i siler, A3'ü reddeder (red sayısı 2 kalır; mz1 ayırır); "ikisinden biri mahsupluysa ret" diyen kod A3'ü de reddeder.

# ------------------------------------------------------------------------------------------------ S237 — B1 (4): Mevcut Borç kartının içindeki faturada KDV payı 0; faturanın kendi kartı (C3) aynen
_S237 = [
    o("satis_faturasi", "2026-03-01", id="F1", cari="C1", M=100000, K=20000), o("satis_faturasi", "2026-03-02", id="F3", cari="C3", M=100000, K=20000), o("kdv_mahsup", ay="2026-03"),
    o("taksit_karti", "2026-04-01", id="TK1", cari="C1", kaynak="mevcut_borc", toplam=120000, taksitler=[{"vade": "2026-05-01", "tutar": 120000}]),
    o("taksit_karti", "2026-04-01", id="TK3", cari="C3", kaynak="fatura", fatura="F3", toplam=120000, taksitler=[{"vade": "2026-05-01", "tutar": 120000}]),
    o("supheliye_al", "2026-06-01", id="S1", cari="C1", tutar=120000), o("supheliye_al", "2026-06-01", id="S3", cari="C3", tutar=120000),
    o("karsilik_ayir", "2026-06-02", cari="C1", tutar=50000, kayit="S1")]
_Y237 = [
    o("degersiz_yaz", "2027-02-10", id="D1", cari="C1", kayit="S1", kdv_payi=True), o("degersiz_yaz", "2027-02-11", id="D3", cari="C3", kayit="S3", kdv_payi=True),
    R("ko", "kdv_ozeti", ay="2027-02"), GT("gt", "2027-01-01", "2027-02-28"), MZ("mz", "2027-01-01", "2027-02-28")]
_E237 = {
    "redler": [],
    # D1: W 1.200, R 500, P 0 → 659 700. D3: W 1.200, R 0, P 200 → 659 1.000. Şubat İ 200; G 1.700; 360 Mart 400
    "ko/indirilecek": 20000, "mz/satirlar/191/bakiye": 20000, "gt/kalemler/G": 170000, "gt/kalemler/F": 0, "gt/kalemler/DNK": -170000, "mz/satirlar/360/bakiye": -40000,
    "mz/satirlar/128|C1/bakiye": 0, "mz/satirlar/128|C3/bakiye": 0, "mz/satirlar/129|C1/bakiye": 0}
S("s237-b24-mevcut-borc-karti-kdv-payi-devirli", ["S-MMI-5 = A", "B1 (4)", "H-02", "J-05", "S-KD3-3 = a"], _S237 + [o("devir", K="2026-12-31", bugun="2027-01-05", ad="d")] + _Y237,
  {"A": dict(_E237, **{"d/yeni_acilis/128|C1": 120000, "d/yeni_acilis/129|C1": -50000, "d/yeni_acilis/128|C3": 120000})},
  aciklama="Bakım 24 İ24-4: Mevcut Borç kartının içindeki faturada KDV payı 0 (kutu işaretli); faturanın kendi kartında pay aynen.")
S("s237d-b24-mevcut-borc-karti-kdv-payi-devirsiz", ["S-MMI-5 = A", "B1 (4)", "H-02", "J-05"], _S237 + _Y237, {"A": dict(_E237)}, aciklama="Bakım 24 İ24-4: s237'nin devirsiz eşi.")
# Ders 59: karttaki faturanın KDV'sini ayıran kod 191 400 (659 500); bütün kartlara 0 yazan kod 191 0.

# ------------------------------------------------------------------------------------------------ S238 — S-255-21 = A: kâr 100.000, sonuç 0, zarar 20.000 — sonucu 0 olan yıl için kayıt yok
S("s238-b24-sonucu-sifir-yil", ["S-255-21 = A", "S-1", "EK-1 M4", "N-07"], [
    o("satis_faturasi", "2026-06-01", id="F1", cari="C1", M=10000000, K=0), o("devir", K="2026-12-31", ad="devir26"),
    o("satis_faturasi", "2027-06-01", id="F2", cari="C1", M=4000000, K=0), o("alis_faturasi", "2027-06-02", id="G2", cari="T1", fatura_turu="gider", gider_turu="genel", M=4000000, K=0),
    o("devir", K="2027-12-31", ad="devir27"),
    o("alis_faturasi", "2028-06-02", id="G3", cari="T1", fatura_turu="gider", gider_turu="genel", M=2000000, K=0), o("devir", K="2028-12-31", ad="devir28"),
    R("yevK", "yevmiye", dosya="arsiv", bas="2028-12-31", son="2028-12-31"), BIL("bil29", "2029-01-01"),
], {"A": {
    "redler": [], "devir27/kapanis/aktarim": {"2026": 10000000}, "devir27/kapanis/sonuc": 0,
    "devir27/yeni_acilis": {"120|C1": 14000000, "320|T1": -4000000, "570.2026": -10000000},                             # 590 / 591 / 570.2027 satırı YOK
    # 31.12.2028: aktarılacak önceki yıl 590 / 591'i yok → ilk fiş doğrudan kapanış
    "yevK/0/tur": "kapanis", "devir28/kapanis/sonuc": -2000000,
    "devir28/yeni_acilis": {"120|C1": 14000000, "320|T1": -6000000, "570.2026": -10000000, "591": 2000000},
    "bil29/pasif/V.D": 10000000, "bil29/pasif/V.E": -2000000, "bil29/detay/V.E/" + _ONCEKI_Z.format(2028): -2000000, "bil29/pasif/V.F": 0,
}}, aciklama="Bakım 24 İ24-6: sonucu 0 olan yıl ne 570'te ne 580'de satır açar.")
# Ders 59: 2028 zararını 2026 kârından düşen kod 570.2026 8.000.000 verir; 0 yıl için boş satır yazan kod yeni_acilis kümesinde ve yevK/0'da görünür.

# ================================================================================================ Kâhin bakımı 25 / K-D 13 (2.5.5) — README İ25-1 … İ25-7. Beklenenler ELLE, model değişmeden önce.
def _s160(kilitler):
    """s160'ın verisi; 15.05 bağından sonraki kilit olayları değişir."""
    return [
        o("satis_faturasi", "2026-03-01", id="TF", cari="C1", M=35040, K=0),
        o("borc_yaz", "2026-03-05", id="TB", cari="C1", tutar=124540, vade="2027-02-19"),
        o("satis_iade_faturasi", "2026-03-10", id="TI", cari="C1", M=17520, K=0, asil_fatura="TF"),
        o("tahsilat", "2026-03-15", cari="C1", yol="havale", banka="B1", tutar=17520),
        o("satis_faturasi", "2026-03-22", id="TF2", cari="C1", M=40800, K=0),
        o("donem_kilitle", tarih="2026-03-31"),
        o("tahsilat", "2026-05-15", cari="C1", yol="havale", banka="B1", tutar=12800, fatura="TF"),
    ] + kilitler


_R160 = [R("af", "acik_faturalar", cari="C1", tarih="2027-01-15"), R("g", "gecikmis", cari="C1", tarih="2027-01-15"), R("ak", "acik_kalemler", cari="C1", tarih="2027-01-15")]
# TF 350,40 − iade 175,20 = 175,20; 15.03 tahsilatı kapatır. 31.03 kilidi bu kapanışı korur → 15.05'in 128'i bağsız gibi TF2'ye (22.03): 408 − 128 = 280; TB 1.245,40 (vade 19.02.2027)
_E160I = {
    "af": [{"fatura": "TF2", "kalan": 28000, "vade": "2026-03-22", "tarih": "2026-03-22"}], "g/gecikmis": 28000,
    "ak": [{"k": "fatura:TF2", "tur": "fatura", "kalan": 28000, "vade": "2026-03-22", "tarih": "2026-03-22"},
           {"k": "borc:TB", "tur": "borc_yaz", "kalan": 124540, "vade": "2027-02-19", "tarih": "2026-03-05"}], "redler": []}
_K160I = ["S-T4-1-K = A", "S-T4-1-K-İ = A", "karar (3)", "İ25-1"]
S("s160i-b25-kilit-yalniz-ileri", _K160I, _s160([o("donem_kilitle", tarih="2026-12-31")]) + _R160, {"A": dict(_E160I)},
  aciklama="Bakım 25 İ25-1: kilit 31.03 → 31.12 (geri alınmadan): bağın sınırı bağın gününden önceki son kilit günü (31.03) → 280,00 / 1.245,40.")
S("s160id-b25-kilit-yalniz-ileri-devirli", _K160I + ["S-KD3-3 = a"], _s160([o("devir", K="2026-12-31", ad="d")]) + _R160, {"A": dict(_E160I)},
  aciklama="Bakım 25 İ25-1: s160i'nin devirli eşi — kilidi 31.12'ye devir getirir; aynı sayılar.")
# geri alınan (30.06) kilit bağın gününü kapsar → 31.03 sınır olmaktan çıkar; kilit yeniden 31.12'ye alınsa da geri gelmez → karar (2): 128 TB'ye kayar: TF2 408, TB 1.117,40
S("s160y-b25-kilit-geri-sonra-ileri", ["S-K32-TEYIT = A", "S-P1B2-2 = A", "S-T4-1-K-İ = A", "İ25-1"],
  _s160([o("donem_kilitle", tarih="2026-12-31"), o("donem_kilidi_ac", tarih="2026-06-30"), o("donem_kilitle", tarih="2026-12-31")]) + _R160, {"A": {
      "af": [{"fatura": "TF2", "kalan": 40800, "vade": "2026-03-22", "tarih": "2026-03-22"}], "g/gecikmis": 40800,
      "ak": [{"k": "fatura:TF2", "tur": "fatura", "kalan": 40800, "vade": "2026-03-22", "tarih": "2026-03-22"},
             {"k": "borc:TB", "tur": "borc_yaz", "kalan": 111740, "vade": "2027-02-19", "tarih": "2026-03-05"}], "redler": []}},
  aciklama="Bakım 25 İ25-1 (ii): geri alınmış kilidin içinde kalan bağda eski kilit günü sınır olmaktan çıkar, yeniden ileri alınınca geri gelmez.")
# Ders 59: güncel kilide bakan kod s160i'de 408; yazılış kilidine bakan kod s160y'de 280; geri almada günleri silmeyen kod s160y'de 280; devirde K'yi tek sınır yapan kod s160id'de 408.

# ------------------------------------------------------------------------------------------------ S239 — karar (5): Açık Faturalar'da Alacak Yaz satışı, Borç Yaz alışı kendiliğinden kapatmaz
_S239 = [
    o("satis_faturasi", "2026-10-01", id="F1", cari="C1", M=100000, K=0), o("alacak_yaz", "2026-10-05", id="AY", cari="C1", tutar=30000, aciklama="Fark"),
    o("alis_faturasi", "2026-10-10", id="A1", cari="T1", fatura_turu="gider", gider_turu="genel", M=50000, K=0), o("borc_yaz", "2026-10-15", id="BY", cari="T1", tutar=20000, aciklama="Fark"),
    o("tahsilat", "2026-10-20", cari="C1", yol="havale", banka="B1", tutar=40000), o("odeme", "2026-11-05", cari="T1", yol="havale", banka="B1", tutar=10000),
    R("af1", "acik_faturalar", cari="C1", tarih="2026-12-30"), R("af2", "acik_faturalar", cari="T1", tarih="2026-12-30")]
_Y239 = [
    o("satis_faturasi", "2027-01-10", id="F2", cari="C1", M=20000, K=0), o("alis_faturasi", "2027-01-10", id="A2", cari="T1", fatura_turu="gider", gider_turu="genel", M=15000, K=0),
    R("af3", "acik_faturalar", cari="C1", tarih="2027-01-20"), R("af4", "acik_faturalar", cari="T1", tarih="2027-01-20"),
    R("ak3", "acik_kalemler", cari="C1", tarih="2027-01-20"), R("ak4", "acik_kalemler", cari="T1", tarih="2027-01-20"), R("g3", "gecikmis", cari="C1", tarih="2027-01-20")]


def _af(fid, kalan, gun_):
    return {"fatura": fid, "kalan": kalan, "vade": gun_, "tarih": gun_}


def _ak(k, tur, kalan, gun_):
    return {"k": k, "tur": tur, "kalan": kalan, "vade": gun_, "tarih": gun_}


_E239 = {
    "redler": [],
    # F1 1.000 − tahsilat 400 = 600 (Alacak Yaz 300 düşmez). A1 500 − ödeme 100 = 400 (Borç Yaz 200 düşmez). Yeni yıl belgeleri de tam açık
    "af1": [_af("F1", 60000, "2026-10-01")], "af2": [_af("A1", -40000, "2026-10-10")],
    "af3": [_af("F1", 60000, "2026-10-01"), _af("F2", 20000, "2027-01-10")], "af4": [_af("A1", -40000, "2026-10-10"), _af("A2", -15000, "2027-01-10")],
    # net görünüm DEĞİŞMEZ: F1 1.000 − 300 − 400 = 300; A1 500 − 200 − 100 = 200
    "ak3": [_ak("fatura:F1", "fatura", 30000, "2026-10-01"), _ak("fatura:F2", "fatura", 20000, "2027-01-10")],
    "ak4": [_ak("fatura:A1", "fatura", -20000, "2026-10-10"), _ak("fatura:A2", "fatura", -15000, "2027-01-10")], "g3/gecikmis": 50000}
S("s239-b25-acik-faturalar-borc-alacak-yaz-devirli", ["karar (5) = A", "S-KTAH-1 = A", "S-KD3AF-1 = A", "İ25-2"], _S239 + [o("devir", K="2026-12-31", ad="d")] + _Y239, {"A": dict(_E239)},
  aciklama="Bakım 25 İ25-2: Açık Faturalar'da Alacak Yaz satışı, Borç Yaz alışı kendiliğinden kapatmaz; net görünüm aynı; devirli = devirsiz.")
S("s239d-b25-acik-faturalar-borc-alacak-yaz-devirsiz", ["karar (5) = A", "S-KTAH-1 = A", "İ25-2"], _S239 + _Y239, {"A": dict(_E239)}, aciklama="Bakım 25 İ25-2: s239'un devirsiz eşi.")
# Ders 59: yalnız Borç Yaz'ı ayıran kod af1 300 verir; artan Alacak Yaz'ı devirde avansla birleştiren kod af3'te F1'i 300 gösterir; tahsilatı da ayıran kod af1 1.000 verir.


# ------------------------------------------------------------------------------------------------ GP06 – GP12 — Gider Ödemesi borç sırası (S-PG-3 = A, S-255-37 = A; girdinin altı örneği)
def _od(id, tarih, cari, tutar, gider=None):
    return o("odeme", tarih, id=id, cari=cari, yol="havale", banka="B1", tutar=tutar, **({"gider_odemesi": True, "gider_adi": gider} if gider else {}))


def _th(id, tarih, cari, tutar, **kw):
    return o("tahsilat", tarih, id=id, cari=cari, yol="havale", banka="B1", tutar=tutar, **kw)


def _isaretle(id, gider):
    return o("duzenle", kaynak=id, degisiklik={"gider_odemesi": True, "gider_adi": gider})


_KGP = ["S-PG-3 = A", "S-255-37 = A", "İ25-6"]
S("gp06-b25-gider-alinan-para-en-son", _KGP + ["örnek 1"], [
    _th("P1", "2026-09-01", "D1", 5000000), o("alacak_yaz", "2026-09-05", id="AY", cari="D1", tutar=800000, aciklama="Eylül kirası"),
    _od("O1", "2026-09-10", "D1", 2000000, "Kira"), _od("O2", "2026-10-10", "D1", 2000000, "Kira"), _od("O3", "2026-11-10", "D1", 2000000, "Kira"), _od("O4", "2026-12-10", "D1", 2000000, "Kira"),
    MZ("mz9", "2026-01-01", "2026-09-30"), MZ("mz10", "2026-01-01", "2026-10-31"), MZ("mz", "2026-01-01", "2026-12-31"),
    R("ak9", "acik_kalemler", cari="D1", tarih="2026-09-30"), R("ak12", "acik_kalemler", cari="D1", tarih="2026-12-30"),
], {"A": {
    "redler": [],
    # O1: Alacak Yaz 8.000 kapanır, gider 12.000; alınan 50.000 durur. O2 – O4: açık borç yok → gider 20.000'er. Bakiye: −50.000 − 8.000 + 20.000 − 12.000 = −50.000, sonra hep −50.000
    "mz9/satirlar/770/bakiye": 1200000, "mz9/satirlar/336|D1/bakiye": -5000000, "ak9": [_ak("tahsilat:P1", "tahsilat", -5000000, "2026-09-01")],
    "mz10/satirlar/770/bakiye": 3200000, "mz10/satirlar/336|D1/bakiye": -5000000,
    "mz/satirlar/770/bakiye": 7200000, "mz/satirlar/336|D1/bakiye": -5000000, "ak12": [_ak("tahsilat:P1", "tahsilat", -5000000, "2026-09-01")],
}}, aciklama="Bakım 25 İ25-6 örnek 1: işaretli ödeme önce açık borcu kapatır, alınan para borç kalır; sonraki aylarda tamamı gider.")
# Ders 59: kuyruğu en eskiden kapatan eski kod Alacak Yaz'ı açık bırakır → O2'de A yine 8.000 → mz10 770 24.000.

S("gp07-b25-gider-onceki-netlesme", _KGP + ["S95 = A", "örnek 2"], [
    o("satis_faturasi", "2026-09-01", id="F1", cari="D1", M=500000, K=0), o("alis_faturasi", "2026-09-05", id="A1", cari="D1", fatura_turu="gider", gider_turu="genel", M=800000, K=0),
    o("satis_faturasi", "2026-09-01", id="F2", cari="T2", M=500000, K=0), o("alis_faturasi", "2026-09-05", id="A2", cari="T2", fatura_turu="gider", gider_turu="genel", M=800000, K=0),
    _od("O1", "2026-09-10", "D1", 1000000, "Reklam ve Pazarlama"), _od("O2", "2026-09-10", "T2", 1000000), _isaretle("O2", "Diğer Giderler"),
    MZ("mz", "2026-01-01", "2026-09-30"),
    R("ak1", "acik_kalemler", cari="D1", tarih="2026-09-30"), R("ak2", "acik_kalemler", cari="T2", tarih="2026-09-30"), R("af1", "acik_faturalar", cari="D1", tarih="2026-09-30"),
    R("g1", "gecikmis", cari="D1", tarih="2026-09-30"),
], {"A": {
    "redler": [],
    # bakım 26 — S-PG-3 = A (README İ26-1; ELLE): satış 5.000 alışın 5.000'ini kapatmış → açık borç 3.000 (bakiye −3.000, denetim tutar). A 3.000, gider 7.000, bakiye
    # 5.000 − 8.000 + 10.000 − 7.000 = 0. Açık Faturalar'da satış 5.000 ve alış 8.000 − 3.000 = 5.000 açık (birbirini yalnız Mahsup Et kapatır). D1 baştan, T2 sonradan işaretli: aynı.
    # Eski satır (bakım 25, geri alınan yorum): A 8.000 (alış tamamen), gider 2.000; satış 5.000 açık; bakiye 5.000; ak1 / ak2 satış 5.000, af1 yalnız satış, g1 5.000
    "mz/satirlar/760/bakiye": 700000, "mz/satirlar/770.90/bakiye": 700000, "mz/satirlar/336|D1/bakiye": 0, "mz/satirlar/320|T2/bakiye": 0,
    "ak1": [], "ak2": [], "af1": [_af("F1", 500000, "2026-09-01"), _af("A1", -500000, "2026-09-05")], "g1/gecikmis": 0,
}}, aciklama="Bakım 26 İ26-1 örnek 2: kapanmış satış ↔ alış çifti yeniden açılmaz (gider 7.000); baştan işaretli = sonradan işaretli.")
# Ders 59: çifti yeniden açan (bakım 25) kod gider 2.000 / bakiye 5.000 verir; borcu Açık Faturalar görünümünden ölçen kod da (alış 8.000) aynı yanlışı yapar; A'yı bakiyeden değil P'den yazan kod af1'de alışı kapatır.

S("gp08-b25-gider-iade-borcu", _KGP + ["örnek 3"], [
    o("satis_faturasi", "2026-09-01", id="F1", cari="D1", M=1000000, K=0), o("satis_faturasi", "2026-09-01", id="F2", cari="T2", M=1000000, K=0),
    _th("P1", "2026-09-02", "D1", 1000000), _th("P2", "2026-09-02", "T2", 1000000, fatura="F2"),
    o("satis_iade_faturasi", "2026-09-05", id="I1", cari="D1", M=1000000, K=0, asil_fatura="F1"),
    o("satis_iade_faturasi", "2026-09-05", id="I2", cari="T2", M=1000000, K=0, asil_fatura="F2"),
    _od("O1", "2026-09-10", "D1", 1200000, "Reklam ve Pazarlama"), _od("O2", "2026-09-10", "T2", 1200000, "Kira"),
    MZ("mz", "2026-01-01", "2026-09-30"), R("ak1", "acik_kalemler", cari="D1", tarih="2026-09-30"), R("ak2", "acik_kalemler", cari="T2", tarih="2026-09-30"),
], {"A": {
    # A 10.000 (iade borcu), gider 2.000, bakiye 0 — tahsilat bağsız da bağlı da olsa
    "redler": [], "mz/satirlar/760/bakiye": 200000, "mz/satirlar/770/bakiye": 200000, "mz/satirlar/336|D1/bakiye": 0, "mz/satirlar/320|T2/bakiye": 0, "ak1": [], "ak2": [],
}}, aciklama="Bakım 25 İ25-6 örnek 3: iade borcu alınan para sayılmaz, önce kapanır.")
# Ders 59: iadenin serbest bıraktığı tahsilatı alınan para sayan kod D1'de gider 12.000, bakiye −10.000 verir (T2 doğru kalır — bağlı eş tek başına yakalamaz).

S("gp09-b25-gider-iki-odeme-sonradan", _KGP + ["örnek 4"], [
    _th("P1", "2026-10-10", "D1", 1000000), _od("O1", "2026-12-10", "D1", 800000), _od("O2", "2026-12-10", "D1", 800000), _isaretle("O1", "Kira"),
    MZ("mz", "2026-01-01", "2026-12-31"), R("ak", "acik_kalemler", cari="D1", tarih="2026-12-30"),
], {"A": {
    # O1 işaretlenince 8.000'in tamamı gider; O2 alınan paradan düşer: 10.000 − 8.000 = 2.000 borcumuz
    "redler": [], "mz/satirlar/770/bakiye": 800000, "mz/satirlar/336|D1/bakiye": -200000, "ak": [_ak("tahsilat:P1", "tahsilat", -200000, "2026-10-10")],
}}, aciklama="Bakım 25 İ25-6 örnek 4: sonradan işaretlenen ödeme alınan parayı kapatmaz; ikinci ödeme kapatır.")
# Ders 59: ödemenin kalanını ölçen eski kod O1'de kalan 0 bulur (susar); yalnız kapanmayan kısmı sayan kod 6.000 verir.

S("gp10-b25-gider-sonradan-alinan-para", _KGP + ["S-PG-6", "örnek 5"], [
    _od("O1", "2026-10-16", "D1", 900000), _th("P1", "2026-10-20", "D1", 400000), _isaretle("O1", "Kira"),
    _th("P2", "2026-10-10", "T1", 300000), _od("O2", "2026-10-16", "T1", 900000), _th("P3", "2026-10-20", "T1", 400000), _isaretle("O2", "Reklam ve Pazarlama"),
    MZ("mz", "2026-01-01", "2026-12-31"), R("ak1", "acik_kalemler", cari="D1", tarih="2026-12-30"),
], {"A": {
    # D1: ödemeden sonra alınan 4.000 avansın geri gelmesi → gider 5.000, bakiye 0
    "redler": [], "mz/satirlar/770/bakiye": 500000, "mz/satirlar/336|D1/bakiye": 0, "ak1": [],
    # T1: ödemeden önce alınan 3.000'i kapatan kısım gider, sonra alınan 4.000 değil → 3.000 + 2.000 = 5.000; bakiye −3.000 + 9.000 − 4.000 − 5.000 = −3.000
    "mz/satirlar/760/bakiye": 500000, "mz/satirlar/320|T1/bakiye": -300000,
}}, aciklama="Bakım 25 İ25-6 örnek 5: ödemeden sonra alınan para avansın geri gelmesidir, gider değil; önce alınan para borç kalır.")
# Ders 59: alınan paranın tamamını gidere katan kod D1 9.000 / T1 9.000; hiç katmayan (yalnız kalan) kod T1 2.000 verir.

S("gp11-b25-gider-onceki-avans", _KGP + ["örnek 6"], [
    _od("O0", "2026-09-01", "D1", 500000), o("alacak_yaz", "2026-09-05", id="AY", cari="D1", tutar=800000, aciklama="Eylül kirası"), _od("O1", "2026-09-10", "D1", 1000000, "Kira"),
    MZ("mz", "2026-01-01", "2026-12-31"), R("ak", "acik_kalemler", cari="D1", tarih="2026-12-30"),
], {"A": {
    # avans 5.000 borcun 5.000'ini kapatmıştı → A 3.000, gider 7.000, bakiye 0
    "redler": [], "mz/satirlar/770/bakiye": 700000, "mz/satirlar/336|D1/bakiye": 0, "ak": [],
}}, aciklama="Bakım 25 İ25-6 örnek 6: başka ödemenin kapattığı borç geri açılmaz.")
# Ders 59: bütün önceki kapanışları geri alan kod A 8.000 / gider 2.000 verir ve O0'ı yeniden avans gösterir.

_GP12 = [_th("P1", "2026-09-01", "D1", 5000000), o("alacak_yaz", "2026-11-05", id="AY", cari="D1", tutar=800000, aciklama="Kasım kirası")]
_GY12 = [_od("O1", "2027-01-10", "D1", 2000000, "Kira"), MZ("mz", "2027-01-01", "2027-01-31")]
# devirden gelen 58.000'in 50.000'i alınan para, 8.000'i borç → A 8.000, gider 12.000, bakiye −50.000
_GE12 = {"redler": [], "mz/satirlar/770/bakiye": 1200000, "mz/satirlar/336|D1/bakiye": -5000000}
S("gp12-b25-gider-alinan-para-devirli", _KGP + ["S-KD3-3 = a"], _GP12 + [o("devir", K="2026-12-31", ad="d")] + _GY12, {"A": dict(_GE12)}, aciklama="Bakım 25 İ25-6: alınan para devirden sonra da borç kalır.")
S("gp12d-b25-gider-alinan-para-devirsiz", _KGP, _GP12 + _GY12, {"A": dict(_GE12)}, aciklama="Bakım 25 İ25-6: gp12'nin devirsiz eşi.")
# Ders 59: devirden gelen avansın tamamını borç sayan kod gider 0 (A 20.000), tamamını alınan para sayan kod gider 20.000 verir.

# ================================================================================================ Kâhin bakımı 26 / K-D 14 (2.5.5) — README İ26-1 … İ26-6. Beklenenler ELLE, model değişmeden yazıldı
_KGP26 = ["S-PG-3 = A", "S-255-37 = A"]


def _ay(id, tarih, cari, tutar):
    return o("alacak_yaz", tarih, id=id, cari=cari, tutar=tutar, aciklama="Kira payı")


def _by(id, tarih, cari, tutar):
    return o("borc_yaz", tarih, id=id, cari=cari, tutar=tutar, aciklama="Fark")


# ------------------------------------------------------------------------------------------------ GP13 — örnek 2 yıl sınırında: iki fatura 2026'da, ödeme 10.01.2027'de; üç dosyada aynı
_GP13 = [o("satis_faturasi", "2026-09-01", id="F1", cari="D1", M=500000, K=0), o("alis_faturasi", "2026-09-05", id="A1", cari="D1", fatura_turu="gider", gider_turu="genel", M=800000, K=0)]
_GY13 = [_od("O1", "2027-01-10", "D1", 1000000, "Reklam ve Pazarlama"), MZ("mz", "2027-01-01", "2027-01-31"), R("ak", "acik_kalemler", cari="D1", tarih="2027-01-31"),
         R("af", "acik_faturalar", cari="D1", tarih="2027-01-31")]
# açık borç 8.000 − 5.000 = 3.000 → A 3.000, gider 7.000, bakiye −3.000 + 10.000 − 7.000 = 0; Açık Faturalar: satış 5.000, alış 5.000
_GE13 = {"redler": [], "mz/satirlar/760/bakiye": 700000, "mz/satirlar/336|D1/bakiye": 0, "ak": [], "af": [_af("F1", 500000, "2026-09-01"), _af("A1", -500000, "2026-09-05")]}
S("gp13-b26-gider-yil-siniri", _KGP26 + ["İ26-6", "örnek 2"], _GP13 + _GY13, {"A": dict(_GE13)}, aciklama="Bakım 26 İ26-6: yıl kilitli de devredilmiş de değilken gider 7.000.")
S("gp13k-b26-gider-yil-siniri-kilitli", _KGP26 + ["İ26-6", "örnek 2"], _GP13 + [o("donem_kilitle", tarih="2026-12-31")] + _GY13, {"A": dict(_GE13)}, aciklama="Bakım 26 İ26-6: gp13'ün kilitli eşi.")
S("gp13v-b26-gider-yil-siniri-devirli", _KGP26 + ["S-KD3-3 = a", "İ26-6", "örnek 2"], _GP13 + [o("devir", K="2026-12-31", ad="d")] + _GY13, {"A": dict(_GE13)}, aciklama="Bakım 26 İ26-6: gp13'ün devirli eşi.")
# Ders 59: çifti yeniden açan kod yalnız gp13'te kırmızıdır (gider 2.000) — kilitli ve devirli eş o kodda da 7.000 verir; üçü birlikte "aynı" sözünü tutar.

# ------------------------------------------------------------------------------------------------ GP14 — örnek 7: Borç Yaz ↔ Alacak Yaz kapanmış, bakiye 0
S("gp14-b26-gider-kapanmis-borc-alacak-yaz", _KGP26 + ["İ26-1", "İ26-3", "örnek 7"], [
    _by("B1", "2026-09-01", "D1", 500000), _ay("Y1", "2026-09-05", "D1", 500000), _od("O1", "2026-10-10", "D1", 300000, "Reklam ve Pazarlama"),
    _by("B2", "2026-09-01", "T2", 500000), _ay("Y2", "2026-09-05", "T2", 500000), _od("O2", "2026-10-10", "T2", 300000), _isaretle("O2", "Kira"),
    MZ("mz", "2026-01-01", "2026-12-31"), R("ak1", "acik_kalemler", cari="D1", tarih="2026-12-30"), R("ak2", "acik_kalemler", cari="T2", tarih="2026-12-30"),
], {"A": {
    # açık borç 0 → A 0, gider 3.000, bakiye 0, açık kalem yok; baştan = sonradan
    "redler": [], "mz/satirlar/760/bakiye": 300000, "mz/satirlar/770/bakiye": 300000, "mz/satirlar/336|D1/bakiye": 0, "mz/satirlar/320|T2/bakiye": 0, "ak1": [], "ak2": [],
}}, aciklama="Bakım 26 örnek 7: birbirini kapatmış Borç Yaz ↔ Alacak Yaz açık borç değildir, ödemenin tamamı gider.")
# Ders 59: çifti yeniden açan kod gider 0, bakiye +3.000 verir. Yalnız fatura ↔ fatura çiftini koruyan kodu gp07 geçirir, bu yakalar.

# ------------------------------------------------------------------------------------------------ GP15 — örnek 8 (sonucu girdide yok; hesap burada)
# 01.09 Borç Yaz 5.000 ↔ 03.09 Alacak Yaz 5.000 netleşir. 05.09 Tahsilat 50.000 açık alacak bulamaz → S95 = A: 03.09'un netleşmesi geri alınır; tahsilatın 5.000'i Borç Yaz'ı kapatır,
# Alacak Yaz 5.000 yeniden açılır, alınan para 45.000 kalır. Ödeme gününün sonunda açık borç 5.000 + alınan para 45.000 = alacaklı bakiye 50.000 (denetim tutar).
# P 8.000 → A 5.000, gider 3.000, bakiye 5.000 − 5.000 − 50.000 + 8.000 − 3.000 = −45.000. Ödemeden sonra açık kalem: tahsilatın 45.000'i.
# S95 = A'nın tam metni verilmedi (README İ26-5). Tahsilatı kapsamıyorsa A 0, gider 8.000, borcumuz 50.000 olur → raporda teyit istenir.
_KG15 = _KGP26 + ["S95 = A", "İ26-5", "örnek 8"]
S("gp15-b26-gider-s95-tahsilat", _KG15, [
    _by("B1", "2026-09-01", "D1", 500000), _ay("Y1", "2026-09-03", "D1", 500000), _th("P1", "2026-09-05", "D1", 5000000), _od("O1", "2026-10-10", "D1", 800000, "Reklam ve Pazarlama"),
    _by("B2", "2026-09-01", "T2", 500000), _ay("Y2", "2026-09-03", "T2", 500000), _th("P2", "2026-09-05", "T2", 5000000), _od("O2", "2026-10-10", "T2", 800000), _isaretle("O2", "Kira"),
    MZ("mz", "2026-01-01", "2026-12-31"), R("ak1", "acik_kalemler", cari="D1", tarih="2026-12-30"), R("ak2", "acik_kalemler", cari="T2", tarih="2026-12-30"),
], {"A": {
    "redler": [], "mz/satirlar/760/bakiye": 300000, "mz/satirlar/770/bakiye": 300000, "mz/satirlar/336|D1/bakiye": -4500000, "mz/satirlar/320|T2/bakiye": -4500000,
    "ak1": [_ak("tahsilat:P1", "tahsilat", -4500000, "2026-09-05")], "ak2": [_ak("tahsilat:P2", "tahsilat", -4500000, "2026-09-05")],
}}, aciklama="Bakım 26 örnek 8: S95 = A ile tahsilat Borç Yaz'ı kapatır, Alacak Yaz yeniden açık borçtur → A 5.000, gider 3.000.")
_GP15 = [_by("B1", "2026-09-01", "D1", 500000), _ay("Y1", "2026-09-03", "D1", 500000), _th("P1", "2026-09-05", "D1", 5000000)]
_GY15 = [_od("O1", "2027-01-10", "D1", 800000, "Reklam ve Pazarlama"), MZ("mz", "2027-01-01", "2027-01-31")]
_GE15 = {"redler": [], "mz/satirlar/760/bakiye": 300000, "mz/satirlar/336|D1/bakiye": -4500000}
S("gp15k-b26-gider-s95-tahsilat-kilitli", _KG15, _GP15 + [o("donem_kilitle", tarih="2026-12-31")] + _GY15, {"A": dict(_GE15)}, aciklama="Bakım 26 örnek 8'in yıl sınırındaki kilitli eşi: aynı sayılar.")
S("gp15v-b26-gider-s95-tahsilat-devirli", _KG15 + ["S-KD3-3 = a"], _GP15 + [o("devir", K="2026-12-31", ad="d")] + _GY15, {"A": dict(_GE15)}, aciklama="Bakım 26 örnek 8'in devirli eşi: aynı sayılar.")
# Ders 59: Tahsilat'ı S95'in dışında tutan kod gider 8.000 verir. Çifti ÖDEMEYE açan bakım 25 kodu gp15'te aynı sayıyı (3.000) verir — onu gp07 / gp14 yakalar; kilitli ve devirli eş (gp15k, gp15v) o kodda 8.000'dir.

# ------------------------------------------------------------------------------------------------ GP16 — örnek 9: kısmen tahsil edilmiş satışın tam iadesi; iade borcu yalnız alınmış para
def _gp16(bagli):
    C = (("D1", "1"), ("T2", "2"))
    out = [o("satis_faturasi", "2026-09-01", id="F" + n, cari=c, M=1000000, K=0) for c, n in C]
    out += [_th("P" + n, "2026-09-02", c, 600000, **({"fatura": "F" + n} if bagli else {})) for c, n in C]
    out += [o("satis_iade_faturasi", "2026-09-05", id="I" + n, cari=c, M=1000000, K=0, asil_fatura="F" + n) for c, n in C]
    return out + [_od("O1", "2026-09-10", "D1", 1200000, "Reklam ve Pazarlama"), _od("O2", "2026-09-10", "T2", 1200000), _isaretle("O2", "Kira"),
                  MZ("mz", "2026-01-01", "2026-12-31"), R("ak1", "acik_kalemler", cari="D1", tarih="2026-12-30"), R("ak2", "acik_kalemler", cari="T2", tarih="2026-12-30"),
                  R("af1", "acik_faturalar", cari="D1", tarih="2026-12-30"), R("af2", "acik_faturalar", cari="T2", tarih="2026-12-30")]


# iade 10.000: 4.000'i satışın tahsil edilmemiş kısmını kapatır, 6.000'i kişiden alınmış para → iade borcu 6.000. A 6.000, gider 6.000; bakiye 10.000 − 6.000 − 10.000 + 12.000 − 6.000 = 0
_GE16 = {"redler": [], "mz/satirlar/760/bakiye": 600000, "mz/satirlar/770/bakiye": 600000, "mz/satirlar/336|D1/bakiye": 0, "mz/satirlar/320|T2/bakiye": 0, "ak1": [], "ak2": [], "af1": [], "af2": []}
S("gp16-b26-gider-kismi-tahsilatli-iade-bagsiz", _KGP26 + ["İ26-2", "örnek 9"], _gp16(False), {"A": dict(_GE16)}, aciklama="Bakım 26 örnek 9 (bağsız tahsilat): iade borcu alınmış para kadar; baştan = sonradan.")
S("gp16b-b26-gider-kismi-tahsilatli-iade-bagli", _KGP26 + ["İ26-2", "örnek 9"], _gp16(True), {"A": dict(_GE16)}, aciklama="Bakım 26 örnek 9 (faturaya bağlı tahsilat): aynı sayılar.")
# Ders 59: iadenin tamamını borç sayan kod gider 2.000 (bakiye +4.000); serbest kalan tahsilatı alınan para sayan kod bağsızda gider 12.000 (bakiye −6.000) verir.

# ------------------------------------------------------------------------------------------------ GP17 — örnek 10: sonradan işaretleme; önce alınan para gider, sonraki alış avanstan
S("gp17-b26-gider-sonradan-once-alinan-sonra-alis", _KGP26 + ["S-PG-6", "İ26-3", "örnek 10"], [
    _th("P1", "2026-09-01", "D1", 1000000), _od("O1", "2026-09-16", "D1", 1200000), o("alis_faturasi", "2026-09-20", id="A1", cari="D1", fatura_turu="gider", gider_turu="genel", M=300000, K=0),
    _isaretle("O1", "Reklam ve Pazarlama"), MZ("mz", "2026-01-01", "2026-12-31"),
], {"A": {
    # ödeme günü açık borç yok; 10.000 alınan parayı kapatır, 2.000 avans → alış avansın tamamını kapatır. K = 0 + 10.000; bakiye −10.000 + 12.000 − 3.000 − 10.000 = −11.000
    "redler": [], "mz/satirlar/760/bakiye": 1000000, "mz/satirlar/336|D1/bakiye": -1100000,
}}, aciklama="Bakım 26 örnek 10: sonradan işaretlenen ödemede önce alınmış parayı kapatan kısım gider, sonraki alışı kapatan kısım borç ödemesidir.")
# Ders 59: ödeme gününün ölçüsünü (A 0) yazan kod gider 12.000; bugünkü bütün borcu düşen kod 9.000; yalnız avansın kalanını yazan kod 0 verir.

# ================================================================================================ bakım 27 (2.5.8; README İ27-1 … İ27-7) — beklenenler model değişmeden ÖNCE elle yazıldı
def _b27(id, c, t, tarih="2026-04-01"):
    return o("borc_yaz", tarih, id=id, cari=c, tutar=t, aciklama="Bedel")


def _al27(id, c, t, tarih="2026-05-05"):
    return o("supheliye_al", tarih, id=id, cari=c, tutar=t)


def _g27(ad, c, tarih="2026-05-06"):
    return R(ad, "gecikmis", cari=c, tarih=tarih)


def _nk27(id, tarih, c, t):
    return o("tahsilat", tarih, id=id, cari=c, yol="nakit", tutar=t)


_K27 = ["S-258-11", "K3", "J-01", "T-13"]

# ------------------------------------------------------------------------------------------------ S240 — örnek 1, örnek 2, çekle alınan
S("s240-b27-ayni-gun-odeme-sonra-supheli", _K27 + ["İ27-1", "İ27-2", "İ27-3", "örnek 1", "örnek 2"], [
    _b27("B1", "C1", 50000), _b27("B2", "C2", 50000), _b27("B3", "C3", 50000),
    # C1: sabah 100 ödedi, öğleden sonra kalan 400 şüpheliye; ertesi gün 100 daha ödedi
    _nk27("P1", "2026-05-05", "C1", 10000), _al27("S1", "C1", 40000), _g27("g1", "C1"), MZ("m1", "2026-01-01", "2026-05-05"),
    o("degersiz_yaz", "2026-05-05", cari="C1", kayit="S1", tutar=40001),
    _nk27("P1b", "2026-05-06", "C1", 10000), _g27("g1b", "C1", "2026-05-07"),
    # C2: önce 400 şüpheliye, sonra aynı gün 100 ödeme
    _al27("S2", "C2", 40000), _nk27("P2", "2026-05-05", "C2", 10000), _g27("g2", "C2"),
    # C3: aynı gün önce 100 liralık çek, sonra 400 şüpheliye (kararda "bugünkü sonuç sürer")
    o("tahsilat", "2026-05-05", id="P3", cari="C3", yol="cek", evrak="CK27", tutar=10000), _al27("S3", "C3", 40000), _g27("g3", "C3"),
    MZ("mz", "2026-01-01", "2026-05-31"),
], {"A": {
    # C1: 50000 − 10000 = 40000 → tamamı şüpheliye: şüpheli 40000, gecikmiş 0, bakiye 40000. Değersiz'in sınırı 40000 → 40001 red. Ertesi gün 10000 şüpheliden: 30000
    "g1/supheli": 40000, "g1/gecikmis": 0, "m1/satirlar/120|C1/bakiye": 0, "m1/satirlar/128|C1/bakiye": 40000,
    "g1b/supheli": 30000, "g1b/gecikmis": 0,
    # C2: şüpheli 40000 − 10000 = 30000, normal 50000 − 40000 = 10000 (vade 01.04 → gecikmiş)
    "g2/supheli": 30000, "g2/gecikmis": 10000,
    # C3 (çek, eski kural): şüpheliden düşer → 30000 / 10000
    "g3/supheli": 30000, "g3/gecikmis": 10000,
    "mz/satirlar/120|C1/bakiye": 0, "mz/satirlar/128|C1/bakiye": 30000, "mz/satirlar/120|C2/bakiye": 10000, "mz/satirlar/128|C2/bakiye": 30000,
    "mz/satirlar/120|C3/bakiye": 10000, "mz/satirlar/128|C3/bakiye": 30000, "mz/satirlar/100/bakiye": 30000, "redler": ["DEGERSIZ_FAZLA"],
}}, aciklama="Bakım 27 örnek 1, 2: aynı gün önce ödeme sonra Şüpheli Alacağa Al — ödeme şüpheliyi kapatmaz; sonra gelen ödeme şüpheliden düşer; çekte eski kural.")
# Ders 59: eski gün sırası C1'de 30000 / 10000 verir; aynı günkü HİÇBİR ödemeyi şüpheliden düşmeyen kod C2'de 40000 / 0; çeki de kapsayan kod C3'te 40000 / 0.

# ------------------------------------------------------------------------------------------------ S241 — hangi borç kapanır, İKİZ (sil / geri yükle), SK-55, iki Al, aynı günün borcu
S("s241-b27-ayni-gun-kalemler-ikiz-iki-kayit", _K27 + ["İ27-1", "İ27-2", "İ27-4", "İ27-5", "SK-55", "S14", "S25", "M13"], [
    o("satis_faturasi", "2026-03-10", id="F1", cari="C1", M=30000, K=0, vade="2026-04-10"), o("satis_faturasi", "2026-03-11", id="F2", cari="C1", M=40000, K=0, vade="2026-06-10"),
    o("tahsilat", "2026-05-05", id="P1", cari="C1", yol="havale", banka="B1", tutar=20000), _al27("S1", "C1", 30000),
    _g27("g1", "C1"), _g27("g1h", "C1", "2026-06-11"), R("af1", "acik_faturalar", cari="C1", tarih="2026-05-06"),
    o("sil", kaynak="S1"), _g27("g1s", "C1"), R("af1s", "acik_faturalar", cari="C1", tarih="2026-05-06"),
    o("geri_yukle", kaynak="S1"), _g27("g1y", "C1"), R("af1y", "acik_faturalar", cari="C1", tarih="2026-05-06"),
    # C2 (SK-55 = C): aynı gün faturaya bağlı 100 → faturasız 100 → kalan 300 şüpheliye
    o("satis_faturasi", "2026-04-01", id="F3", cari="C2", M=50000, K=0),
    o("tahsilat", "2026-05-05", id="L3", cari="C2", yol="nakit", tutar=10000, fatura="F3"), _nk27("P3", "2026-05-05", "C2", 10000), _al27("S2", "C2", 30000), _g27("g2", "C2"),
    # C3: hepsi aynı gün — borç 500, POS 100, Al 200, nakit 50, kalanın tamamı (200) Al
    _b27("B4", "C3", 50000, "2026-05-05"), o("tahsilat", "2026-05-05", id="P4", cari="C3", yol="pos", pos="POS1", tutar=10000, valor="2026-05-06"), _al27("S3", "C3", 20000),
    _nk27("P5", "2026-05-05", "C3", 5000), _al27("S4", "C3", 20000), _g27("g3", "C3"),
    MZ("mz", "2026-01-01", "2026-05-31"),
], {"A": {
    # C1: 20000 vadesi önce gelen F1'i kapatır (kalan 10000). Al 30000 = F1 10000 + F2 20000; normal F2 20000 (vade 10.06). Açık Faturalar şüpheli kısmı da gösterir (S213 = B)
    "g1/supheli": 30000, "g1/gecikmis": 0, "g1h/supheli": 30000, "g1h/gecikmis": 20000,
    "af1": [{"fatura": "F1", "kalan": 10000, "vade": "2026-04-10", "tarih": "2026-03-10"}, {"fatura": "F2", "kalan": 40000, "vade": "2026-06-10", "tarih": "2026-03-11"}],
    # İKİZ: Al silinince hiç alınmamış gibi (F1 10000 gecikmiş, F2 40000); geri yüklenince silinmemiş gibi
    "g1s/supheli": 0, "g1s/gecikmis": 10000,
    "af1s": [{"fatura": "F1", "kalan": 10000, "vade": "2026-04-10", "tarih": "2026-03-10"}, {"fatura": "F2", "kalan": 40000, "vade": "2026-06-10", "tarih": "2026-03-11"}],
    "g1y/supheli": 30000, "g1y/gecikmis": 0,
    "af1y": [{"fatura": "F1", "kalan": 10000, "vade": "2026-04-10", "tarih": "2026-03-10"}, {"fatura": "F2", "kalan": 40000, "vade": "2026-06-10", "tarih": "2026-03-11"}],
    # C2: faturasız 10000 Al'dan önce normal borcu kapatır; faturalı 10000 faturanın şüpheli kısmından (S25; SK-55 = C AYNEN) → 128 30000 − 10000, normal 50000 − 10000 − 30000
    # ESKİ (bakım 27, İ27-4): "g2/supheli": 20000, "g2/gecikmis": 10000, "120|C2" 10000, "128|C2" 20000.
    # YENİ — S-258-59 = A (bakım 28, İ28-1): bağlı 10000 de Al'dan önce → 50000 − 10000 − 10000 = 30000, tamamı şüpheliye: 30000 / 0
    "g2/supheli": 30000, "g2/gecikmis": 0, "mz/satirlar/120|C2/bakiye": 0, "mz/satirlar/128|C2/bakiye": 30000,
    # C3: 50000 − 10000 = 40000; Al 20000; 5000 S3'ten; Al 20000 → normal 0; şüpheli 15000 + 20000. Bakiye 35000
    "g3/supheli": 35000, "g3/gecikmis": 0, "mz/satirlar/120|C3/bakiye": 0, "mz/satirlar/128|C3/bakiye": 35000,
    "mz/satirlar/120|C1/bakiye": 20000, "mz/satirlar/128|C1/bakiye": 30000, "redler": [],
}}, aciklama="Bakım 27: aynı gün önce yazılan ödeme vadesi ilk gelen borcu kapatır, Al kalandan alır; Al silinip geri yüklenince ikiz; faturalı ödeme de aynı kuralda (bakım 28); aynı gün iki Al.")
# Ders 59: defteri düzeltip kuyrukta Al'ı önce işleyen kod af1'de F1 30000, F2 20000 verir; "aynı gün, sıraya bakmadan" kodu C3'te 40000 / 0 (P5 S3'ten düşmez);
# faturalı ödemeyi kapsamayan kod C2'de 20000 / 10000 (bakım 28); geri yüklemede yeni kayıt sayan ve sıra değiştiren kod g1y'de aynıyı verir (bu veride ayırt edilmez — Al zaten sonda).

# ------------------------------------------------------------------------------------------------ S242 — örnek 3 (adım adım, sınırlar) ve örnek 4
S("s242-b27-ayni-gun-bes-adim-ve-onceki-gun", _K27 + ["İ27-1", "İ27-5", "J-05", "örnek 3", "örnek 4"], [
    _b27("B1", "C1", 100000),
    _nk27("P1", "2026-05-05", "C1", 15000), _g27("a1", "C1"), MZ("m1", "2026-01-01", "2026-05-05"),
    o("tahsilat", "2026-05-05", id="P2", cari="C1", yol="havale", banka="B1", tutar=25000), _g27("a2", "C1"), MZ("m2", "2026-01-01", "2026-05-05"),
    _al27("SX", "C1", 60001), _al27("S1", "C1", 60000), _g27("a3", "C1"), MZ("m3", "2026-01-01", "2026-05-05"),
    _nk27("P3", "2026-05-05", "C1", 8000), _g27("a4", "C1"), MZ("m4", "2026-01-01", "2026-05-05"),
    o("degersiz_yaz", "2026-05-05", cari="C1", kayit="S1", tutar=52001), o("degersiz_yaz", "2026-05-05", id="D1", cari="C1", kayit="S1", tutar=52000),
    _g27("a5", "C1"), MZ("m5", "2026-01-01", "2026-05-05"),
    _b27("B2", "C2", 50000), _nk27("P4", "2026-05-04", "C2", 10000), _nk27("P5", "2026-05-05", "C2", 10000), _al27("S2", "C2", 30000), _g27("b", "C2"),
    MZ("mz", "2026-01-01", "2026-05-31"),
], {"A": {
    # örnek 3: normal 100000 − 15000 = 85000; − 25000 = 60000; Al 60001 red, 60000 → şüpheli 60000, normal 0; 8000 şüpheliden → 52000; Değersiz 52001 red, 52000 kabul → 0
    "a1/gecikmis": 85000, "a1/supheli": 0, "m1/satirlar/120|C1/bakiye": 85000, "a2/gecikmis": 60000, "a2/supheli": 0, "m2/satirlar/120|C1/bakiye": 60000,
    "a3/gecikmis": 0, "a3/supheli": 60000, "m3/satirlar/120|C1/bakiye": 0, "m3/satirlar/128|C1/bakiye": 60000,
    "a4/gecikmis": 0, "a4/supheli": 52000, "m4/satirlar/120|C1/bakiye": 0, "m4/satirlar/128|C1/bakiye": 52000,
    "a5/gecikmis": 0, "a5/supheli": 0, "m5/satirlar/120|C1/bakiye": 0, "m5/satirlar/128|C1/bakiye": 0, "m5/satirlar/659/bakiye": 52000,
    "redler": ["SUPHELI_FAZLA", "DEGERSIZ_FAZLA"],
    # örnek 4: önceki günün 10000'i ve aynı günün 10000'i normal borcu kapatır; kalan 30000'in tamamı şüphelide
    "b/gecikmis": 0, "b/supheli": 30000, "mz/satirlar/120|C2/bakiye": 0, "mz/satirlar/128|C2/bakiye": 30000,
    "mz/satirlar/100/bakiye": 43000, "mz/satirlar/102.B1/bakiye": 25000,
}}, aciklama="Bakım 27 örnek 3: aynı gün nakit, havale, Al, nakit, Değersiz — her adımın sonucu ve sınırların bir kuruş üstü; örnek 4: önceki gün ve bugün ödeme.")
# Ders 59: eski gün sırası a3'te 20000 / 40000 verir ve Değersiz 52000'i reddeder; yalnız SON ödemeye bakan kod a3'te 45000 / 15000; Değersiz'in tavanını Al tutarından okuyan kod 52001'i kabul eder.

# ------------------------------------------------------------------------------------------------ S243 — devirden sonraki ekstre: örnek 1, ikizi, yalnız Al
_KE27 = ["S-258-13", "M12", "İ27-6"]


def _bt27(borc, alacak):
    return [{"tarih": "2027-01-01", "aciklama": "Devir — Borç Toplamı", "borc": borc, "alacak": 0, "vade": None, "bakiye": borc},
            {"tarih": "2027-01-01", "aciklama": "Devir — Alacak Toplamı", "borc": 0, "alacak": alacak, "vade": None, "bakiye": borc - alacak}]


S("s243-b27-devir-ekstresi-supheli-toplamda-yok", _KE27 + ["örnek 1", "örnek 2"], [
    o("satis_faturasi", "2026-03-01", id="F1", cari="C1", M=360000, K=0, vade="2026-03-31"), o("satis_faturasi", "2026-03-01", id="F2", cari="C2", M=360000, K=0, vade="2026-03-31"),
    o("satis_faturasi", "2026-03-01", id="F3", cari="C3", M=360000, K=0, vade="2026-03-31"),
    _nk27("P1", "2026-04-01", "C1", 5000), _nk27("P2", "2026-04-01", "C2", 5000),
    _al27("S1", "C1", 300000, "2026-05-01"), _al27("S3", "C3", 100000, "2026-05-01"), o("degersiz_yaz", "2026-06-01", cari="C1", kayit="S1", tutar=50000),
    o("devir", K="2026-12-31", ad="devir"),
    _nk27("P3", "2027-01-10", "C1", 70000), _nk27("P4", "2027-01-10", "C2", 70000), MZ("mz", "2027-01-01", "2027-01-31"), _g27("g1", "C1", "2027-01-11"),
], {"A": {
    # C1: 120 = 360000 − 5000 − 300000 = 55000; 128 = 300000 − 50000 = 250000. Alacak Toplamı = 5000 + 50000 (Değersiz) = 55000 (Al sayılmaz);
    # Borç Toplamı = 360000 − açık 55000 − açık şüpheli 250000 = 55000. ESKİ (bakım 26): 305000 / 305000
    "devir/acilis/ekstre/C1/Borç Toplamı": 55000, "devir/acilis/ekstre/C1/Alacak Toplamı": 55000, "devir/acilis/supheli/C1/tutar": 250000,
    "devir/acilis/ekstre/C1/satirlar": _bt27(55000, 55000) + [{"tarih": "2027-01-01", "aciklama": "Devir: F1 (2026-03-01)", "borc": 55000, "alacak": 0, "vade": "2026-03-31", "bakiye": 55000}],
    # C2 (ikiz, şüpheli ve Değersiz yok): açık 355000; 5000 / 5000
    "devir/acilis/ekstre/C2/satirlar": _bt27(5000, 5000) + [{"tarih": "2027-01-01", "aciklama": "Devir: F2 (2026-03-01)", "borc": 355000, "alacak": 0, "vade": "2026-03-31", "bakiye": 355000}],
    # C3 (yalnız Al): kapanmış kalem yok → iki satır HİÇ yazılmaz, yalnız açık 260000 (ESKİ: 100000 / 100000)
    "devir/acilis/ekstre/C3/Borç Toplamı": 0, "devir/acilis/ekstre/C3/Alacak Toplamı": 0, "devir/acilis/supheli/C3/tutar": 100000,
    "devir/acilis/ekstre/C3/satirlar": [{"tarih": "2027-01-01", "aciklama": "Devir: F3 (2026-03-01)", "borc": 260000, "alacak": 0, "vade": "2026-03-31", "bakiye": 260000}],
    # Ocak 70000: C1 şüpheliden (250000 → 180000), bakiye 235000; C2 285000. Fark 50000 = Değersiz
    "mz/satirlar/120|C1/bakiye": 55000, "mz/satirlar/128|C1/bakiye": 180000, "mz/satirlar/120|C2/bakiye": 285000, "g1/gecikmis": 55000, "g1/supheli": 180000, "redler": [],
}}, aciklama="Bakım 27: devirle gelen iki toplam satırı Şüpheli Alacağa Al'ı saymaz, Değersiz'i sayar; kapanmış kalem yoksa satır yok. Yeni yılın ekstresi 3.600 / 1.250 (ikizi 3.600 / 750).")
# Ders 59: Al'ı sayan ve 128'i hiç okumayan kod C1'de 305000 / 305000, C3'te 100000 / 100000; Al'ı saymayıp 128'den düşenleri de saymayan kod C1'de 5000 / 5000 verir (Değersiz kaybolur).

# ------------------------------------------------------------------------------------------------ S244 — Şüpheliden Çıkar, ikinci devir, K günü aynı gün ödeme + Al
S("s244-b27-devir-ekstresi-cikar-ikinci-yil", _KE27 + ["İ27-1", "J-06", "M2"], [
    o("satis_faturasi", "2026-03-01", id="F1", cari="C1", M=360000, K=0, vade="2026-03-31"), _nk27("P1", "2026-04-01", "C1", 5000), _al27("S1", "C1", 300000, "2026-05-01"),
    o("degersiz_yaz", "2026-06-01", cari="C1", kayit="S1", tutar=50000),
    o("satis_faturasi", "2026-03-01", id="F2", cari="C2", M=360000, K=0, vade="2026-03-31"), _al27("S2", "C2", 100000, "2026-05-01"), _nk27("P2", "2026-06-01", "C2", 30000),
    o("supheliden_cikar", "2026-07-01", cari="C2", kayit="S2"),
    o("satis_faturasi", "2026-11-01", id="F3", cari="C3", M=50000, K=0), _nk27("P3", "2026-12-31", "C3", 10000), _al27("S3", "C3", 30000, "2026-12-31"),
    o("devir", K="2026-12-31", ad="devir"), _g27("g3", "C3", "2027-01-02"),
    _nk27("P4", "2027-01-10", "C1", 70000), _nk27("P5", "2027-01-10", "C3", 10000), _g27("g3b", "C3", "2027-01-11"),
    o("devir", K="2027-12-31", ad="devir2"),
], {"A": {
    "devir/acilis/ekstre/C1/Borç Toplamı": 55000, "devir/acilis/ekstre/C1/Alacak Toplamı": 55000,
    # C2: Al 100000, 30000 şüpheliden, 70000 Çıkar → 120 = 330000, 128 = 0. Yalnız 30000 kapandı: 30000 / 30000 (ESKİ: 100000 / 100000)
    "devir/yeni_acilis/120|C2": 330000, "devir/yeni_acilis/128|C2": 0, "devir/acilis/ekstre/C2/satirlar/0": _bt27(30000, 30000)[0], "devir/acilis/ekstre/C2/satirlar/1": _bt27(30000, 30000)[1],
    # C3: 31.12 önce 10000 ödedi, sonra 30000 şüpheliye → 120 10000, 128 30000 (İ27-1); toplamlar 10000 / 10000; Ocak 10000 şüpheliden → 20000
    "devir/yeni_acilis/120|C3": 10000, "devir/yeni_acilis/128|C3": 30000, "devir/acilis/ekstre/C3/Borç Toplamı": 10000, "devir/acilis/ekstre/C3/Alacak Toplamı": 10000,
    "g3/gecikmis": 10000, "g3/supheli": 30000, "g3b/gecikmis": 10000, "g3b/supheli": 20000,
    # ikinci devir: C1 2027'yi 55000 + 250000 ile açtı, 70000 ödedi → kapanan 70000 / 70000, açık F1 55000, şüpheli 180000 (ESKİ: 0 / 0 — şüpheliden düşen para hiç sayılmıyordu)
    "devir2/acilis/ekstre/C1/Borç Toplamı": 70000, "devir2/acilis/ekstre/C1/Alacak Toplamı": 70000, "devir2/yeni_acilis/120|C1": 55000, "devir2/yeni_acilis/128|C1": 180000,
    "devir2/acilis/ekstre/C2/Borç Toplamı": 0, "devir2/acilis/ekstre/C2/Alacak Toplamı": 0,
    "devir2/acilis/ekstre/C3/Borç Toplamı": 10000, "devir2/acilis/ekstre/C3/Alacak Toplamı": 10000, "redler": [],
}}, aciklama="Bakım 27: devir ekstresinin toplamları Şüpheliden Çıkar'ı da saymaz; ikinci yılda açılıştan gelen şüpheli tutar ve ondan düşen tahsilat sayılır; K günü ödeme + Al devirden sonra aynı.")
# Ders 59: yalnız Al'ı dışarıda bırakıp Çıkar'ı sayan kod C2'de 100000 / 100000; açılıştan gelen şüpheli tutarı Al gibi dışarıda bırakan kod devir2'de C1'i eksiye düşürür.

# ================================================================================================ bakım 28 (2.5.8; README İ28-1 … İ28-9) — beklenenler model değişmeden ÖNCE elle yazıldı
def _f28(id, c, t, vade="2026-04-20", tarih="2026-04-01"):
    return o("satis_faturasi", tarih, id=id, cari=c, M=t, K=0, vade=vade)


def _fb28(id, tarih, c, f, t):
    return o("tahsilat", tarih, id=id, cari=c, yol="nakit", tutar=t, fatura=f)


def _af28(*xs):
    return [{"fatura": f, "kalan": n, "vade": v, "tarih": "2026-04-01"} for f, n, v in xs]


_K28 = ["S-258-59", "K3", "J-01", "S14", "S25"]

# ------------------------------------------------------------------------------------------------ S245 — örnek 1, 2, 3
S("s245-b28-faturali-ayni-gun-odeme-ve-artan", _K28 + ["İ28-1", "İ28-2", "İ28-4", "örnek 1", "örnek 2", "örnek 3"], [
    _f28("F1", "C1", 50000), _f28("F2", "C2", 50000), _f28("F0", "C3", 30000), _al27("S0", "C3", 30000, "2026-04-25"), _f28("F3", "C3", 50000, vade="2026-05-02", tarih="2026-05-01"),
    # C1: sabah 100 F1'e, öğleden sonra kalan 400 şüpheliye (400,01 red); C2: önce 400 şüpheliye, sonra 100 F2'ye
    _fb28("P1", "2026-05-05", "C1", "F1", 10000), _al27("SX", "C1", 40001), _al27("S1", "C1", 40000), _g27("g1", "C1"),
    _al27("S2", "C2", 40000), _fb28("P2", "2026-05-05", "C2", "F2", 10000), _g27("g2", "C2"),
    # C3: geçen ay 300 şüphelide; bugün faturasız 400 (300'ü S0'ı, artan 100'ü F3'ü kapatır), sonra kalan 400 şüpheliye
    _nk27("P3", "2026-05-05", "C3", 40000), _al27("SY", "C3", 40001), _al27("S3", "C3", 40000), _g27("g3", "C3"),
    MZ("mz", "2026-01-01", "2026-05-31"),
], {"A": {
    # C1: 50000 − 10000 = 40000; Al 40000 → 40000 / 0, bakiye 40000. ESKİ (bakım 27, İ27-4): 30000 / 10000
    "g1/supheli": 40000, "g1/gecikmis": 0, "mz/satirlar/120|C1/bakiye": 0, "mz/satirlar/128|C1/bakiye": 40000,
    # C2: normal 10000, şüpheli 40000; bağlı 10000 önce F2'nin şüpheli kısmından → 30000 / 10000
    "g2/supheli": 30000, "g2/gecikmis": 10000, "mz/satirlar/120|C2/bakiye": 10000, "mz/satirlar/128|C2/bakiye": 30000,
    # C3: 40000 − 30000 (S0) = 10000 → F3 40000; Al 40000 → 40000 / 0, bakiye 80000 − 40000. ESKİ (İ27-3): 30000 / 10000
    "g3/supheli": 40000, "g3/gecikmis": 0, "mz/satirlar/120|C3/bakiye": 0, "mz/satirlar/128|C3/bakiye": 40000,
    "mz/satirlar/100/bakiye": 60000, "redler": ["SUPHELI_FAZLA", "SUPHELI_FAZLA"],
}}, aciklama="Bakım 28 örnek 1 – 3: aynı gün önce yazılmış faturaya bağlı ödeme ve eski şüpheli kaydı kısmen kapatmış ödemenin artanı, sonra yazılan şüpheli kaydı kapatmaz.")
# Ders 59: yalnız faturasızı kapsayan kod C1'de 30000 / 10000; sıraya bakmayan kod C2'de 40000 / 0; ödemenin TAMAMINI normal borca yazan kod C3'te S0'ı açık bırakır (Al 400'ü reddeder);
# artanı eski kurala bırakan kod C3'te 30000 / 10000.

# ------------------------------------------------------------------------------------------------ S246 — örnek 4, 5, 6 (İKİZ) ve ertesi ay Değersiz sınırı
_AF246 = {"tam": _af28(("F2", 22000, "2026-04-10"), ("F3", 40000, "2026-04-20")), "odemesiz": _af28(("F2", 22000, "2026-04-10"), ("F3", 50000, "2026-04-20"))}


def _r246(ad):
    return [_g27(ad + "1", "C1"), _g27(ad + "2", "C2"), R("af" + ad, "acik_faturalar", cari="C2", tarih="2026-05-06")]


def _b246(ad, c1, c2, af):
    return {ad + "1/supheli": c1[0], ad + "1/gecikmis": c1[1], ad + "2/supheli": c2[0], ad + "2/gecikmis": c2[1], "af" + ad: _AF246[af]}


S("s246-b28-iki-fatura-iki-kayit-sil-geri-yukle", _K28 + ["İ28-1", "İ28-3", "İ28-5", "İ28-8", "J-05", "S213", "örnek 4", "örnek 5", "örnek 6"], [
    _f28("F1", "C1", 50000), _f28("F2", "C2", 30000, vade="2026-04-10"), _f28("F3", "C2", 50000), _f28("F4", "C3", 100000),
    _fb28("P1", "2026-05-05", "C1", "F1", 10000), _al27("S1", "C1", 40000),
    _fb28("P2", "2026-05-05", "C2", "F3", 10000), _al27("S2", "C2", 70000), _nk27("N2", "2026-05-05", "C2", 8000),
    _al27("S3", "C3", 20000), o("tahsilat", "2026-05-05", id="P3", cari="C3", yol="pos", pos="POS1", tutar=10000, valor="2026-05-06", fatura="F4"), _al27("SX", "C3", 80001), _al27("S4", "C3", 80000),
] + _r246("a") + [_g27("a3", "C3"), o("degersiz_yaz", "2026-05-05", cari="C3", kayit="S3", tutar=10001), o("degersiz_yaz", "2026-05-05", cari="C3", kayit="S4", tutar=80001),
    # ödeme sil / geri yükle
    o("sil", kaynak="P1"), o("sil", kaynak="P2")] + _r246("b") + [o("geri_yukle", kaynak="P1"), o("geri_yukle", kaynak="P2")] + _r246("c") + [
    # şüpheli kayıt sil / geri yükle
    o("sil", kaynak="S1"), o("sil", kaynak="S2")] + _r246("d") + [o("geri_yukle", kaynak="S1"), o("geri_yukle", kaynak="S2")] + _r246("e") + [
    # ikisi birlikte; önce ödeme geri gelir
    o("sil", kaynak="P1"), o("sil", kaynak="S1"), o("sil", kaynak="P2"), o("sil", kaynak="S2")] + _r246("f") + [
    o("geri_yukle", kaynak="P1"), o("geri_yukle", kaynak="P2")] + _r246("h") + [o("geri_yukle", kaynak="S1"), o("geri_yukle", kaynak="S2")] + _r246("i") + [
    # ikisi birlikte; önce şüpheli kayıt geri gelir
    o("sil", kaynak="S1"), o("sil", kaynak="P1"), o("sil", kaynak="S2"), o("sil", kaynak="P2"), o("geri_yukle", kaynak="S1"), o("geri_yukle", kaynak="S2")] + _r246("j") + [
    o("geri_yukle", kaynak="P1"), o("geri_yukle", kaynak="P2")] + _r246("k") + [
    # ertesi ay Değersiz
    o("degersiz_yaz", "2026-06-03", cari="C2", kayit="S2", tutar=62001), o("degersiz_yaz", "2026-06-03", id="D2", cari="C2", kayit="S2", tutar=62000),
    o("degersiz_yaz", "2026-06-03", cari="C1", kayit="S1", tutar=40001), _g27("z2", "C2", "2026-06-04"), MZ("mz", "2026-01-01", "2026-06-30")], {"A": dict(
    # C2: F3 50000 − 10000 = 40000; Al 70000 = F2 30000 + F3 40000; 8000 şüpheliden, vadesi ilk gelen F2'den → 62000 / 0. ESKİ: 52000 / 10000
    **_b246("a", (40000, 0), (62000, 0), "tam"),
    # ödeme yok: normal C1 10000, C2 F3'te 10000
    **_b246("b", (40000, 10000), (62000, 10000), "odemesiz"), **_b246("c", (40000, 0), (62000, 0), "tam"),
    # Al yok: C1 40000; C2 F2 30000 − 8000 = 22000, F3 40000 → 62000
    **_b246("d", (0, 40000), (0, 62000), "tam"), **_b246("e", (40000, 0), (62000, 0), "tam"),
    # ikisi de yok: C1 50000; C2 22000 + 50000
    **_b246("f", (0, 50000), (0, 72000), "odemesiz"), **_b246("h", (0, 40000), (0, 62000), "tam"), **_b246("i", (40000, 0), (62000, 0), "tam"),
    **_b246("j", (40000, 10000), (62000, 10000), "odemesiz"), **_b246("k", (40000, 0), (62000, 0), "tam"), **{
        # C3: Al 20000 → normal 80000; bağlı 10000 kendinden önceki S3'ten → 10000; Al 80000 (80001 red) → 90000 / 0; kayıt başına sınır S3 10000, S4 80000
        "a3/supheli": 90000, "a3/gecikmis": 0, "mz/satirlar/120|C3/bakiye": 0, "mz/satirlar/128|C3/bakiye": 90000,
        # ertesi ay: 62001 red, 62000 kabul → 0; C1'de 40001 red
        "z2/supheli": 0, "z2/gecikmis": 0, "mz/satirlar/128|C2/bakiye": 0, "mz/satirlar/120|C2/bakiye": 0, "mz/satirlar/659/bakiye": 62000,
        "mz/satirlar/120|C1/bakiye": 0, "mz/satirlar/128|C1/bakiye": 40000, "mz/satirlar/100/bakiye": 28000,
        "redler": ["SUPHELI_FAZLA", "DEGERSIZ_FAZLA", "DEGERSIZ_FAZLA", "DEGERSIZ_FAZLA", "DEGERSIZ_FAZLA"]})},
  aciklama="Bakım 28 örnek 4 – 6: iki faturada bağlı ödeme, aynı gün iki şüpheli kayıt, ödeme ve şüpheli kayıt silinip geri yüklenince ikiz, ertesi ay Değersiz sınırı.")
# Ders 59: eski kural a2'de 52000 / 10000 ve Değersiz 62000'i reddeder; geri yüklenen ödemeyi yeni yazılmış sayan kod c1'de 30000 / 10000; aynı günkü her Al'ı "sonra" sayan kod a3'te
# 100000 / −10000'e gider; bağı düşürüp vadesi ilk geleni kapatan kod afd'de F2 12000 / F3 50000 verir.

# ------------------------------------------------------------------------------------------------ S247 — örnek 7; bağlı ödemenin artanı (kendinden önceki kayıt başka gün / aynı gün)
S("s247-b28-ertesi-ay-ve-bagli-artan", _K28 + ["İ28-1", "İ28-2", "İ28-3", "İ28-5", "örnek 7"], [
    _f28("F1", "C1", 50000), _f28("F2", "C2", 100000), _f28("F3", "C3", 50000), _al27("S0", "C3", 20000, "2026-04-25"),
    _fb28("P1", "2026-05-05", "C1", "F1", 10000), _al27("S1", "C1", 40000), _g27("a1", "C1"), _g27("a2", "C1", "2026-06-05"),
    _fb28("L1", "2026-06-10", "C1", "F1", 5000), _g27("a3", "C1", "2026-06-11"), _g27("a4", "C1", "2026-07-05"), o("degersiz_yaz", "2026-07-06", cari="C1", kayit="S1", tutar=35001),
    # C2: Al 200, bağlı 300 (200'ü o kayıttan, 100'ü normalden), kalanın tamamı 700 Al
    _al27("S2", "C2", 20000), _fb28("P2", "2026-05-05", "C2", "F2", 30000), _al27("S3", "C2", 70000), _g27("b1", "C2"),
    # C3: faturanın 200'ü geçen aydan şüphelide; bağlı 300; kalan 200 Al
    _fb28("P3", "2026-05-05", "C3", "F3", 30000), _al27("S4", "C3", 20000), _g27("c1", "C3"),
    MZ("mz", "2026-01-01", "2026-07-31"),
], {"A": {
    "a1/supheli": 40000, "a1/gecikmis": 0, "a2/supheli": 40000, "a2/gecikmis": 0,
    # 5000 sonra yazıldı → faturanın şüpheli kısmından: 35000 / 0
    "a3/supheli": 35000, "a3/gecikmis": 0, "a4/supheli": 35000, "a4/gecikmis": 0, "mz/satirlar/120|C1/bakiye": 0, "mz/satirlar/128|C1/bakiye": 35000,
    # C2: S2 20000 kapanır, normal 80000 − 10000 = 70000 → Al 70000: 70000 / 0, bakiye 70000. ESKİ: 60000 / 10000
    "b1/supheli": 70000, "b1/gecikmis": 0, "mz/satirlar/120|C2/bakiye": 0, "mz/satirlar/128|C2/bakiye": 70000,
    # C3: S0 20000 kapanır, normal 30000 − 10000 = 20000 → Al 20000: 20000 / 0. ESKİ: 10000 / 10000
    "c1/supheli": 20000, "c1/gecikmis": 0, "mz/satirlar/120|C3/bakiye": 0, "mz/satirlar/128|C3/bakiye": 20000,
    "mz/satirlar/100/bakiye": 75000, "redler": ["DEGERSIZ_FAZLA"],
}}, aciklama="Bakım 28 örnek 7: ertesi gün ve ertesi ay aynı sayı, araya giren bağlı tahsilat şüpheliden; bağlı ödeme önceki kaydı kapatır, artanı sonraki kaydı kapatmaz.")
# Ders 59: kuralı yalnız o gün uygulayan kod a2'de 30000 / 10000; "daha eski kayıt varsa kural yok" diyen kod b1 ve c1'de eski sayıları; bağlı ödemeyi önceki kayda da kapatmayan kod c1'de
# Al 20000'i (120 = 30000 − 30000) reddeder.

# ------------------------------------------------------------------------------------------------ S248 — ödemenin tutarı sonradan düzeltilir (İ28-7)
S("s248-b28-odeme-tutari-duzeltilir", _K28 + ["S-258-11", "İ28-7", "G-7"], [
    _f28("F1", "C1", 50000), _f28("F2", "C2", 50000), _b27("B3", "C3", 50000),
    _fb28("P1", "2026-05-05", "C1", "F1", 10000), _al27("S1", "C1", 30000), _g27("a1", "C1"),
    o("duzenle", kaynak="P1", degisiklik={"tutar": 20000}), _g27("a2", "C1"), o("duzenle", kaynak="P1", degisiklik={"tutar": 25000}), _g27("a3", "C1"),
    # C2: faturasız 100, bağlı 50, Al 350; bağlı ödeme 80'e çıkar
    _nk27("N2", "2026-05-05", "C2", 10000), _fb28("P2", "2026-05-05", "C2", "F2", 5000), _al27("S2", "C2", 35000), _g27("b1", "C2"),
    o("duzenle", kaynak="P2", degisiklik={"tutar": 8000}), _g27("b2", "C2"),
    # C3: faturasız 100, Al 400; önce 60'a iner, sonra 150'ye çıkar
    _nk27("N3", "2026-05-05", "C3", 10000), _al27("S3", "C3", 40000), o("duzenle", kaynak="N3", degisiklik={"tutar": 6000}), _g27("c1", "C3"),
    o("duzenle", kaynak="N3", degisiklik={"tutar": 15000}), _g27("c2", "C3"), MZ("mz", "2026-01-01", "2026-05-31"),
], {"A": {
    # C1: şüpheliye alınmayan 20000. 10000 → 30000 / 10000; 20000 sığar (eşit) → 30000 / 0; 25000 sığmaz → eski kural, şüpheliden: 5000 / 20000 (bakiye 25000)
    "a1/supheli": 30000, "a1/gecikmis": 10000, "a2/supheli": 30000, "a2/gecikmis": 0, "a3/supheli": 5000, "a3/gecikmis": 20000,
    # C2: 50000 − 10000 − 5000 = 35000 → 35000 / 0. 8000 sığmaz (yer 5000) → yalnız P2'de kural kalkar: normal 40000 − 35000 = 5000, şüpheli 35000 − 8000 = 27000
    "b1/supheli": 35000, "b1/gecikmis": 0, "b2/supheli": 27000, "b2/gecikmis": 5000,
    # C3: 6000 sığar → 40000 / 4000; 15000 sığmaz (yer 10000) → 25000 / 10000
    "c1/supheli": 40000, "c1/gecikmis": 4000, "c2/supheli": 25000, "c2/gecikmis": 10000,
    "mz/satirlar/120|C1/bakiye": 20000, "mz/satirlar/128|C1/bakiye": 5000, "mz/satirlar/120|C2/bakiye": 5000, "mz/satirlar/128|C2/bakiye": 27000,
    "mz/satirlar/120|C3/bakiye": 10000, "mz/satirlar/128|C3/bakiye": 25000, "mz/satirlar/100/bakiye": 58000, "redler": [],
}}, aciklama="Bakım 28: aynı gün ödemesinin tutarı düzeltilir — şüpheliye alınmayan borca sığarsa kural sürer, sığmazsa yalnız o ödemede kalkar; düzeltme reddedilmez.")
# Ders 59: düzeltmeyi reddeden kod redler'i doldurur; sığmayan ödemeyi normal borca yazan kod a3'te 30000 / −5000 (avans); kuralı o günün bütün ödemelerinden kaldıran kod b2'de 17000 / 15000;
# her düzeltmede kaldıran kod a2'de 10000 / 20000, c1'de 34000 / 10000; eşitliği sığmaz sayan kod a2'de 10000 / 20000.

# ------------------------------------------------------------------------------------------------ S249 — borcunun tamamı şüphelide olan carinin devir ekstresi: örnek 1, 2, 3; ikinci devir
_KE28 = ["S-258-60", "S-258-13", "M12", "İ28-9"]


def _tam28(t, gun="2027-01-01"):
    return {"Borç Toplamı": t, "Alacak Toplamı": t, "acik_kalemler": 0, "satirlar": [dict(x, tarih=gun) for x in _bt27(t, t)]}


S("s249-b28-devir-ekstresi-tamami-suphelide", _KE28 + ["örnek 1", "örnek 2", "örnek 3"], [
    _f28("F1", "C1", 100000), _f28("F2", "C2", 100000), _f28("F3", "C3", 100000), _f28("F4", "C3", 50000),
    _nk27("P1", "2026-04-25", "C1", 20000), _al27("S1", "C1", 80000), _nk27("P2", "2026-04-25", "C2", 20000), _al27("S2", "C2", 70000),
    _nk27("P3", "2026-04-25", "C3", 30000), _al27("S3", "C3", 70000), _al27("S4", "C3", 50000, "2026-06-01"), o("degersiz_yaz", "2026-07-01", cari="C3", kayit="S3", tutar=40000),
    o("devir", K="2026-12-31", ad="devir"),
    _nk27("P4", "2027-01-10", "C3", 25000), _g27("g3", "C3", "2027-01-11"), MZ("mz", "2027-01-01", "2027-01-31"), o("devir", K="2027-12-31", ad="devir2"),
], {"A": {
    # C1: Alacak Toplamı 20000; Borç Toplamı 100000 − açık şüpheli 80000 = 20000 → yeni yılın ekstresi 100000 / 20000 (ESKİ, İ27-7: iki satır yok, 80000 / 0)
    "devir/acilis/ekstre/C1": _tam28(20000), "devir/acilis/supheli/C1/tutar": 80000, "devir/yeni_acilis/120|C1": 0, "devir/yeni_acilis/128|C1": 80000,
    # C2: açık 10000, şüpheli 70000; 20000 / 20000 → 100000 / 20000
    "devir/acilis/ekstre/C2/satirlar": _bt27(20000, 20000) + [{"tarih": "2027-01-01", "aciklama": "Devir: F2 (2026-04-01)", "borc": 10000, "alacak": 0, "vade": "2026-04-20", "bakiye": 10000}],
    "devir/acilis/supheli/C2/tutar": 70000,
    # C3: 150000 − 30000 − Al 120000 = 0; 128 = 120000 − 40000 = 80000. Alacak 30000 + 40000 = 70000; Borç 150000 − 80000 = 70000. Ocak 25000 → 55000
    "devir/acilis/ekstre/C3": _tam28(70000), "devir/acilis/supheli/C3/tutar": 80000, "g3/supheli": 55000, "g3/gecikmis": 0,
    "mz/satirlar/128|C3/bakiye": 55000,
    "devir/acilis/ekstre_cariler": ["C1", "C2", "C3"], "devir/acilis/cariler": {"C2": {"bakiye": 10000, "acilis": 0}},
    # ikinci devir: C1'de 2027'de hareket yok → satır yok; C3 80000 açılış − 25000 → 25000 / 25000, açık şüpheli 55000
    "devir2/acilis/ekstre_cariler": ["C2", "C3"], "devir2/acilis/ekstre/C3": _tam28(25000, "2028-01-01"), "devir2/acilis/supheli/C3/tutar": 55000, "devir2/acilis/supheli/C1/tutar": 80000, "redler": [],
}}, aciklama="Bakım 28: borcunun tamamı şüphelide olan caride de devir ekstresinin iki toplam satırı yazılır (1.000 / 200; 1.500 / 700); ikinci devirde yılın kapanan tutarı.")
# Ders 59: satırı yalnız 120 bakiyesi varken yazan kod C1 ve C3'ü listeden düşürür; Al'ı sayan kod C1'de 100000 / 100000; Değersiz'i saymayan kod C3'te 30000 / 30000 verir;
# hareketsiz carisinde boş satır yazan kod devir2'de C1'i listeler.

# ------------------------------------------------------------------------------------------------ S250 — örnek 4, 5 (ikiz), 6 (ödeme aynı günün sabahında, faturaya bağlı; K günü)
S("s250-b28-devir-ekstresi-ikiz-ve-ayni-gun", _KE28 + ["S-258-59", "İ28-1", "örnek 4", "örnek 5", "örnek 6"], [
    _f28("F1", "C1", 100000), _al27("S1", "C1", 100000), _f28("F2", "C2", 100000), _nk27("P2", "2026-04-25", "C2", 20000), _f28("F3", "C3", 100000),
    _fb28("P3", "2026-12-31", "C3", "F3", 20000), _al27("S3", "C3", 80000, "2026-12-31"), o("devir", K="2026-12-31", ad="devir"),
    _g27("g1", "C1", "2027-01-02"), _g27("g2", "C2", "2027-01-02"), _g27("g3", "C3", "2027-01-02"), o("degersiz_yaz", "2027-01-05", cari="C3", kayit="S3", tutar=80001),
], {"A": {
    # C1: hiç ödeme yok → kapanmış kalem yok, ekstrede satır yok; yalnız açık şüpheli 100000
    "devir/acilis/supheli/C1/tutar": 100000, "g1/supheli": 100000, "g1/gecikmis": 0,
    # C2 (örnek 1'in ikizi, şüpheli yok): 20000 / 20000 + açık 80000 → 100000 / 20000: toplamlar s249 C1 ile aynı
    "devir/acilis/ekstre/C2/satirlar": _bt27(20000, 20000) + [{"tarih": "2027-01-01", "aciklama": "Devir: F2 (2026-04-01)", "borc": 80000, "alacak": 0, "vade": "2026-04-20", "bakiye": 80000}],
    "g2/supheli": 0, "g2/gecikmis": 80000,
    # C3: sabah 20000 bağlı, sonra Al 80000 (İ28-1) → 120 0, 128 80000; ekstre s249 C1 ile aynı. ESKİ: 120 20000, 128 60000
    "devir/acilis/ekstre/C3": _tam28(20000), "devir/yeni_acilis/120|C3": 0, "devir/yeni_acilis/128|C3": 80000, "g3/supheli": 80000, "g3/gecikmis": 0,
    "devir/acilis/ekstre_cariler": ["C2", "C3"], "devir/acilis/cariler": {"C2": {"bakiye": 80000, "acilis": 0}}, "redler": ["DEGERSIZ_FAZLA"],
}}, aciklama="Bakım 28: hiç ödeme yapmamış, tamamı şüphelide olan caride satır yok; ikizde toplamlar aynı; aynı gün önce yazılan bağlı ödemeyle devir.")
# Ders 59: kapanmış kalem aramadan satır yazan kod C1'i ekstreye alır; aynı gün kuralını devirde uygulamayan kod C3'te 120 20000 / 128 60000 verir.

# ================================================================================================ bakım 29 (2.5.8; README İ29-1 … İ29-13) — beklenenler model değişmeden ÖNCE elle yazıldı (kuruş)
def _f29(id, c, M_, K, vade, tarih="2026-01-10"):
    return o("satis_faturasi", tarih, id=id, cari=c, M=M_, K=K, vade=vade)


def _d29(id, tarih, c, kayit, t=None):
    return o("degersiz_yaz", tarih, id=id, cari=c, kayit=kayit, kdv_payi=True, **({"tutar": t} if t else {}))


def _by29(id, tarih, c, t, vade):
    return o("borc_yaz", tarih, id=id, cari=c, tutar=t, vade=vade, aciklama="İş bedeli")


def _ko29(ad, ay):
    return R(ad, "kdv_ozeti", ay=ay)


def _gd29(*xs):
    return [{"kalem": k, "vade": v, "kalan": n} for k, v, n in xs]


_K29 = ["S-258-120", "S-MMI-5", "J-01", "J-05", "M13"]

# ------------------------------------------------------------------------------------------------ S251 — tutarı bir faturanın açığına eşit kayıt: kararın örneği; aynı tutarda iki fatura; tek fatura = en eskilerin toplamı
S("s251-b29-degersiz-kendi-faturasindan", _K29 + ["S-258-28", "İ29-2", "İ29-3", "9c örnek", "9c (1)", "9c (2)"], [
    _f29("F1", "C1", 100000, 20000, "2026-02-15"), _f29("F2", "C1", 100000, 10000, "2026-06-15"),
    _f29("F3", "C2", 90000, 20000, "2026-02-15"), _f29("F4", "C2", 100000, 10000, "2026-06-15"),
    _f29("F5", "C3", 100000, 20000, "2026-02-15"), _f29("F6", "C3", 100000, 10000, "2026-03-15"), _f29("F7", "C3", 207000, 23000, "2026-06-15"),
    _al27("S1", "C1", 110000, "2026-04-01"), _al27("S2", "C2", 110000, "2026-04-01"), _al27("S3", "C3", 230000, "2026-04-01"),
    _g27("a1", "C1", "2026-04-05"), _g27("b1", "C2", "2026-04-05"), _g27("c1", "C3", "2026-04-05"),
    _d29("D1", "2026-04-10", "C1", "S1"), _d29("D2", "2026-05-10", "C2", "S2"), _d29("D3", "2026-06-10", "C3", "S3"),
    _g27("a2", "C1", "2026-04-11"), _g27("a3", "C1", "2026-07-01"), _g27("b2", "C2", "2026-05-11"), _g27("b3", "C2", "2026-07-01"), _g27("c2", "C3", "2026-06-11"), _g27("c3", "C3", "2026-07-01"),
    _ko29("ko4", "2026-04"), _ko29("ko5", "2026-05"), _ko29("ko6", "2026-06"), MZ("mz", "2026-01-01", "2026-12-31"),
], {"A": {
    # C1: 1.200 (KDV 200) ve 1.100 (KDV 100); yalnız 1.100 şüphelide. Beklerken kayıt en eskiyi tutar: gecikmiş 120000 − 110000 = 10000 (kararın "100"ü). Yazılınca F2 kapanır, F1 120000 açık
    "a1/supheli": 110000, "a1/gecikmis": 10000, "a2/supheli": 0, "a2/gecikmis": 120000, "a3/detay": _gd29(("fatura:F1", "2026-02-15", 120000)),
    "ko4/indirilecek": 10000,                                                    # F2'nin KDV'si; ESKİ: 110000 × 20000 ÷ 120000 = 18333
    # C2 (9c (1)): iki fatura da 1.100 → vadesi ilk gelen F3 (KDV 200); F4 110000 kalır
    "b1/gecikmis": 0, "b2/gecikmis": 0, "b3/detay": _gd29(("fatura:F4", "2026-06-15", 110000)), "ko5/indirilecek": 20000,
    # C3 (9c (2)): 2.300 hem F7'ye hem F5 + F6'ya eşit → tek fatura F7 (KDV 230); F5 120000 + F6 110000 açık kalır. Beklerken en eskiler tutulur: 0
    "c1/gecikmis": 0, "c2/gecikmis": 230000, "c3/detay": _gd29(("fatura:F5", "2026-02-15", 120000), ("fatura:F6", "2026-03-15", 110000)), "ko6/indirilecek": 23000,
    # 659: 100000 + 90000 + 207000; 191: 10000 + 20000 + 23000
    "mz/satirlar/659/bakiye": 397000, "mz/satirlar/191/bakiye": 53000, "mz/satirlar/120|C1/bakiye": 120000, "mz/satirlar/120|C2/bakiye": 110000, "mz/satirlar/120|C3/bakiye": 230000,
    "mz/satirlar/128|C1/bakiye": 0, "redler": [],
}}, aciklama="Bakım 29: şüpheliye alınan tutar bir faturanın açığına eşitse Değersiz o faturadan düşer, KDV payı onundur; beklerken Gecikmiş eskisi gibi.")
# Ders 59: eski sıra ko4 18333 / a2 10000; yalnız KDV'yi düzelten kod a2 10000; beklerken de faturayı tutan kod a1 120000; eşitlerde sonuncuyu seçen kod ko5 10000; toplamı tek faturaya yeğleyen kod ko6 30000.

# ------------------------------------------------------------------------------------------------ S252 — şüpheliden çıkarılan borç; kayıttan sonra kesilen eşit fatura
S("s252-b29-cikarilan-borc-ve-sonraki-fatura", _K29 + ["S-258-112", "J-06", "İ29-4", "İ29-5", "9b örnek", "9c (3)"], [
    _f29("F1", "C1", 100000, 20000, "2026-11-15", "2026-10-10"), _f29("F2", "C1", 100000, 10000, "2027-02-15", "2026-10-10"),
    _f29("F3", "C2", 100000, 20000, "2026-11-15", "2026-10-10"), _f29("F4", "C2", 95000, 15000, "2027-02-15", "2026-10-10"),
    _f29("F8", "C3", 100000, 10000, "2027-02-15", "2026-11-01"),
    _al27("S1", "C1", 120000, "2026-12-01"), _al27("S2", "C1", 110000, "2026-12-01"), _al27("S4", "C2", 110000, "2026-12-01"), _al27("S3", "C2", 120000, "2026-12-01"),
    _al27("S8", "C3", 110000, "2026-12-01"), _f29("F9", "C3", 90000, 20000, "2026-12-04", "2026-12-03"),
    o("supheliden_cikar", "2026-12-05", cari="C1", kayit="S1"), o("supheliden_cikar", "2026-12-05", cari="C2", kayit="S3"),
    _g27("a1", "C1", "2026-12-06"), _g27("b1", "C2", "2026-12-06"),
    _d29("D2", "2026-12-10", "C1", "S2"), _d29("D4", "2026-12-10", "C2", "S4"), _d29("D8", "2026-12-10", "C3", "S8"), _ko29("ko", "2026-12"),
    _g27("a2", "C1", "2026-12-11"), _g27("b2", "C2", "2026-12-11"), _g27("c2", "C3", "2026-12-11"),
    # çıkarılan 1.200 yeniden şüpheliye alınır ve yazılır
    _al27("S1b", "C1", 120000, "2026-12-12"), _d29("D1", "2026-12-13", "C1", "S1b"), _ko29("ko2", "2026-12"), _g27("a3", "C1", "2026-12-14"), MZ("mz", "2026-01-01", "2026-12-31"),
], {"A": {
    # C1 (kararın örneği): F1 çıkarıldı, F2 yazıldı → Gecikmiş 1.200, KDV 100
    "a1/gecikmis": 120000, "a1/supheli": 110000, "a2/gecikmis": 120000, "a2/supheli": 0,
    # C2: önce 1.100'ün (F4), sonra 1.200'ün (F3) kaydı; 1.200 çıkarılır → F3'ün tamamı döner (ESKİ: kaydın tuttuğu F3 10000 + F4 110000; gecikmiş 10000)
    "b1/gecikmis": 120000, "b1/supheli": 110000, "b2/gecikmis": 120000,
    # C3 (9c (3)): kayıttan sonra kesilen F9 da 1.100 ve vadesi önce; kayıt F8'indir → F9 110000 açık
    "c2/gecikmis": 110000, "c2/detay": _gd29(("fatura:F9", "2026-12-04", 110000)),
    "ko/indirilecek": 35000,                                                     # F2 10000 + F4 15000 + F8 10000
    "ko2/indirilecek": 55000, "a3/gecikmis": 0,                                  # + F1 20000
    "mz/satirlar/659/bakiye": 395000, "mz/satirlar/120|C1/bakiye": 0, "mz/satirlar/120|C2/bakiye": 120000, "mz/satirlar/120|C3/bakiye": 110000, "redler": [],
}}, aciklama="Bakım 29: şüpheliden çıkarılan borcu açık kalan kayıt tutmaz; kayıttan sonra kesilen aynı tutarlı fatura kaydın sayılmaz; çıkarılan kayıt yeniden alınınca borcu boştur.")
# Ders 59: Çıkar'da tutulan kalemi döndüren kod b1 10000, ko 18333'lü; eşitliği yazım gününde arayan kod c2 0; çıkarılmış kaydı borcunun sahibi sayan kod ko2'de F1'i bulamaz.

# ------------------------------------------------------------------------------------------------ S253 — S-258-28'in iki örneği: silinip yeniden alınan kayıt, sonradan girilen eski tarihli borç
S("s253-b29-kdv-payi-yeniden-alinan-ve-eski-tarihli", _K29 + ["S-258-28", "İ29-2", "İ29-4", "İ29-6", "6 (a)", "6 (b)"], [
    _f29("F1", "C1", 500000, 100000, "2026-02-15"), _f29("F2", "C1", 500000, 50000, "2026-03-15"),
    _f29("F3", "C2", 500000, 100000, "2026-02-15"), _f29("F4", "C2", 500000, 50000, "2026-03-15"),
    _f29("F5", "C3", 500000, 100000, "2026-02-15"), _f29("F6", "C3", 500000, 50000, "2026-03-15"),
    _al27("A1", "C1", 600000, "2026-04-01"), _al27("A2", "C1", 550000, "2026-04-01"), o("sil", kaynak="A1"), _al27("A1b", "C1", 600000, "2026-04-02"),
    _al27("A3", "C2", 1150000, "2026-04-01"), _al27("A5", "C3", 600000, "2026-04-01"), _al27("A6", "C3", 550000, "2026-04-01"),
    _by29("B2", "2026-01-05", "C2", 300000, "2026-01-20"), _by29("B3", "2026-01-05", "C3", 200000, "2026-01-20"),     # şüpheliden SONRA girilen eski tarihli borçlar
    _d29("D1", "2026-05-10", "C1", "A1b"), _d29("D2", "2026-06-10", "C1", "A2"), _d29("D3", "2026-07-10", "C2", "A3"), _d29("D5", "2026-08-10", "C3", "A5"), _d29("D6", "2026-09-10", "C3", "A6"),
    _ko29("ko5", "2026-05"), _ko29("ko6", "2026-06"), _ko29("ko7", "2026-07"), _ko29("ko8", "2026-08"), _ko29("ko9", "2026-09"),
    _g27("g2", "C2", "2026-07-11"), _g27("g3", "C3", "2026-09-11"), MZ("mz", "2026-01-01", "2026-12-31"),
], {"A": {
    # (b) 6.000 → 1.000, 5.500 → 500 (ESKİ: 583,33 ve 916,67); toplam 1.500
    "ko5/indirilecek": 100000, "ko6/indirilecek": 50000,
    # (a) tek kayıt 11.500 = F3 + F4, eski tarihli 3.000 borç sonra girildi: 1.500 (ESKİ: 0 + 1.000 + 2.500 × 500 ÷ 5.500 = 1.227,27). Açık kalan o borç
    "ko7/indirilecek": 150000, "g2/detay": _gd29(("borc:B2", "2026-01-20", 300000)),
    # (a) iki kayıt: 1.000 ve 500; açık kalan 2.000
    "ko8/indirilecek": 100000, "ko9/indirilecek": 50000, "g3/detay": _gd29(("borc:B3", "2026-01-20", 200000)),
    # 659: 3 × 1.000.000
    "mz/satirlar/659/bakiye": 3000000, "mz/satirlar/191/bakiye": 450000, "mz/satirlar/120|C1/bakiye": 0, "redler": [],
}}, aciklama="Bakım 29: şüpheli kaydı silinip yeniden alınan faturada KDV payı kendi faturasının KDV'si; şüpheliden sonra girilen eski tarihli borç payı değiştirmez.")
# Ders 59: eski sıra ko5 58333 / ko6 91667; birkaç faturanın toplamına bakmayan kod ko7 122727; yalnız toplam KDV'ye bakan test iki kodu ayıramaz → ko5 ile ko6 ayrı aylarda.

# ------------------------------------------------------------------------------------------------ S254 — S-258-128 (1) ve (2)
S("s254-b29-kayit-tarihi-ve-kalani-yeniden-alinan", _K29 + ["S-258-128", "İ29-4", "İ29-13", "9n (1)", "9n (2)"], [
    _f29("F4", "C2", 100000, 20000, "2026-02-15"), _f29("F5", "C2", 100000, 10000, "2026-03-15"),
    _f29("F1", "C1", 60000, 12000, "2026-11-10", "2026-11-02"), _f29("F2", "C1", 50000, 10000, "2026-11-12", "2026-11-03"), _f29("F3", "C1", 117000, 15000, "2027-01-10", "2026-12-10"),
    _al27("S1", "C1", 132000, "2026-11-20"), _d29("D1", "2026-12-16", "C1", "S1"), _ko29("ko12", "2026-12"), _g27("a1", "C1", "2026-12-17"), _g27("a2", "C1", "2027-01-11"),
    _al27("S2", "C2", 110000, "2026-04-01"), _d29("D2", "2026-04-10", "C2", "S2", 60000), _g27("b0", "C2", "2026-04-11"), o("supheliden_cikar", "2026-04-15", cari="C2", kayit="S2"),
    _g27("b1", "C2", "2026-04-16"), _al27("S3", "C2", 50000, "2026-04-20"), _d29("D3", "2026-05-10", "C2", "S3"), _g27("b2", "C2", "2026-05-11"),
    _ko29("ko4", "2026-04"), _ko29("ko5", "2026-05"), MZ("mz", "2026-01-01", "2026-12-31"),
], {"A": {
    # (1) kayıt tarihi 20.11: 720 + 600 = 1.320; 10.12'de kesilen 1.320 (KDV 150) kaydın değil → KDV 120 + 100 = 220, gecikmiş 0; Ocak'ta F3 1.320
    "ko12/indirilecek": 22000, "a1/gecikmis": 0, "a2/gecikmis": 132000,
    # (2) 600 yazıldı: 60000 × 10000 ÷ 110000 = 5454,5 → 5455 (ESKİ 10000). Kalan 500 beklerken en eskiyi tutar: F4 70000 + F5 50000 = 120000
    "ko4/indirilecek": 5455, "b0/supheli": 50000, "b0/gecikmis": 120000, "b0/detay": _gd29(("fatura:F4", "2026-02-15", 70000), ("fatura:F5", "2026-03-15", 50000)),
    "b1/gecikmis": 170000,                                                       # çıkarıldı: F4 120000 + F5 50000
    # 500 yeniden: F5'in açığı 50000'e eşit → F5; pay 10000 − 5455 = 4545 (ESKİ 8333). Gecikmiş F4 1.200
    "ko5/indirilecek": 4545, "b2/gecikmis": 120000, "b2/detay": _gd29(("fatura:F4", "2026-02-15", 70000), ("fatura:F4", "2026-02-15", 50000)),   # Çıkar'ın döndürdüğü 500 ayrı satır (M13) "mz/satirlar/120|C2/bakiye": 120000,
    "mz/satirlar/659/bakiye": 210000, "redler": [],                              # 110000 + 54545 + 45455
}}, aciklama="Bakım 29: ölçü şüpheli kaydın tarihi; kısmen yazılıp kalanı çıkarılan kayıt yeniden alınınca yine kendi faturasından düşer.")
# Ders 59: eşitliği kaydın girildiği günde arayan kod ko12 15000, a1 132000; eşitliği faturanın ilk tutarında arayan kod b2'de F4 70000 + F5 50000, ko5 8333.

# ------------------------------------------------------------------------------------------------ S255 — birkaç faturanın toplamı (en eskiler değil), kısmi yazım; hiçbirine eşit olmayan; ödemeden sonraki açığa eşit
S("s255-b29-toplama-esit-esit-olmayan-odenmis", _K29 + ["İ29-2"], [
    _f29("F1", "C1", 45000, 5000, "2026-02-01"), _f29("F2", "C1", 100000, 20000, "2026-02-15"), _f29("F3", "C1", 100000, 10000, "2026-03-15"),
    _f29("F4", "C2", 100000, 20000, "2026-02-15"), _f29("F5", "C2", 100000, 10000, "2026-03-15"),
    _f29("F6", "C3", 100000, 20000, "2026-02-15"), _f29("F7", "C3", 135000, 15000, "2026-03-15"), _fb28("P7", "2026-03-20", "C3", "F7", 40000),
    _al27("S1", "C1", 230000, "2026-04-01"), _al27("S2", "C2", 100000, "2026-04-01"), _al27("S3", "C3", 110000, "2026-04-01"),
    _d29("D1", "2026-04-10", "C1", "S1", 150000), _d29("D1b", "2026-05-10", "C1", "S1"), _d29("D2", "2026-06-10", "C2", "S2"), _d29("D3", "2026-07-10", "C3", "S3"),
    _ko29("ko4", "2026-04"), _ko29("ko5", "2026-05"), _ko29("ko6", "2026-06"), _ko29("ko7", "2026-07"),
    _g27("a1", "C1", "2026-05-11"), _g27("b1", "C2", "2026-06-11"), _g27("c1", "C3", "2026-07-11"), MZ("mz", "2026-01-01", "2026-12-31"),
], {"A": {
    # C1: 2.300 = F2 + F3 (500 + 1.200 = 1.700 ve 2.800 değil). 1.500: F2 1.200 (KDV 200) + F3 300 (27,27) = 22727; kalan 800 F3: 10000 − 2727 = 7273. Açık kalan F1 500
    "ko4/indirilecek": 22727, "ko5/indirilecek": 7273, "a1/detay": _gd29(("fatura:F1", "2026-02-01", 50000)),
    # C2: 1.000 hiçbirine eşit değil → eski kural, F4'ten: 100000 × 20000 ÷ 120000 = 16667; kalan F4 200 + F5 1.100
    "ko6/indirilecek": 16667, "b1/detay": _gd29(("fatura:F4", "2026-02-15", 20000), ("fatura:F5", "2026-03-15", 110000)),
    # C3: F7 1.500, 400'ü ödenmiş → açığı 1.100 = tutar: 110000 × 15000 ÷ 150000 = 11000 (ESKİ: F6'dan 18333). Açık kalan F6 1.200
    "ko7/indirilecek": 11000, "c1/detay": _gd29(("fatura:F6", "2026-02-15", 120000)),
    "mz/satirlar/191/bakiye": 57667, "mz/satirlar/120|C1/bakiye": 50000, "mz/satirlar/120|C2/bakiye": 130000, "mz/satirlar/120|C3/bakiye": 120000, "redler": [],
}}, aciklama="Bakım 29: tutar birkaç faturanın toplamına eşitse onlardan; hiçbirine eşit değilse en eski borçtan; ölçü faturanın ödenmemiş kısmı.")
# Ders 59: eski sıra ko4 21667 (F1 5000 + F2 16667); eşitliği faturanın ilk tutarıyla arayan kod ko7 18333; eşitlik yokken de en yakın faturayı seçen kod ko6 9091.

# ------------------------------------------------------------------------------------------------ S256 — taksitli borç: faturanın kendi kartı; kayıttan sonra taksite bölünen; Mevcut Borç kartı
S("s256-b29-taksitli-borcun-degersizi", _K29 + ["S-258-112", "İ24-4", "İ29-2", "5 (3)"], [
    _f29("F1", "C1", 100000, 20000, "2026-02-15"), _f29("F2", "C1", 100000, 10000, "2026-03-15"),
    o("taksit_karti", "2026-01-10", id="TK1", cari="C1", kaynak="fatura", fatura="F2", toplam=110000, taksitler=[{"vade": "2026-03-15", "tutar": 55000}, {"vade": "2026-06-15", "tutar": 55000}]),
    _f29("F3", "C2", 100000, 20000, "2026-02-15"), _f29("F4", "C2", 100000, 10000, "2026-03-15"),
    _by29("B6", "2026-01-10", "C3", 110000, "2026-03-15"), _f29("F5", "C3", 100000, 20000, "2026-02-15"),
    o("taksit_karti", "2026-01-12", id="TK3", cari="C3", kaynak="mevcut_borc", toplam=110000, taksitler=[{"vade": "2026-03-15", "tutar": 55000}, {"vade": "2026-06-15", "tutar": 55000}]),
    _al27("S1", "C1", 110000, "2026-04-01"), _al27("S2", "C2", 110000, "2026-04-01"), _al27("S3", "C3", 110000, "2026-04-01"),
    o("taksit_karti", "2026-04-05", id="TK2", cari="C2", kaynak="fatura", fatura="F4", toplam=110000, taksitler=[{"vade": "2026-05-15", "tutar": 55000}, {"vade": "2026-07-15", "tutar": 55000}]),
    _d29("D1", "2026-04-10", "C1", "S1"), _d29("D2", "2026-05-20", "C2", "S2"), _d29("D3", "2026-06-10", "C3", "S3"),
    _ko29("ko4", "2026-04"), _ko29("ko5", "2026-05"), _ko29("ko6", "2026-06"), _g27("a1", "C1", "2026-04-11"), _g27("a2", "C1", "2026-07-20"), _g27("b1", "C2", "2026-05-21"),
    _g27("b2", "C2", "2026-07-20"), _g27("c1", "C3", "2026-07-20"), MZ("mz", "2026-01-01", "2026-12-31"),
], {"A": {
    # C1: iki taksitin toplamı F2'nin açığı 1.100 → KDV 100; F1 1.200 açık, taksitler 0
    "ko4/indirilecek": 10000, "a1/gecikmis": 120000, "a2/detay": _gd29(("fatura:F1", "2026-02-15", 120000)),
    # C2: kayıttan sonra taksite bölünen F4 o kaydın borcudur → KDV 100; taksitler 0
    "ko5/indirilecek": 10000, "b1/detay": _gd29(("fatura:F3", "2026-02-15", 120000)), "b2/gecikmis": 120000,
    # C3: karta eşit elle borç 1.100 → kart; kayıt karta eşit → pay 0 (faturasız); F5 1.200 açık. 659'a 110000'in tamamı
    "ko6/indirilecek": 0, "c1/detay": _gd29(("fatura:F5", "2026-02-15", 120000)),
    "mz/satirlar/659/bakiye": 310000, "mz/satirlar/191/bakiye": 20000, "redler": [],
}}, aciklama="Bakım 29: taksitli borcun açığı bütün taksitleridir; kayıttan sonra taksite bölünen borç kaydın borcu kalır; faturasız kartta pay 0.")
# Ders 59: eski sıra ko4 = ko5 = ko6 = 18333; taksiti tek tek karşılaştıran kod eşitlik bulamaz → aynı; kartı açılınca kaydın borcunu unutan kod ko5 18333.

# ------------------------------------------------------------------------------------------------ S257 — devirli, devirsiz, ikinci yıl
_S257 = [
    _f29("F1", "C1", 100000, 20000, "2026-11-15", "2026-10-10"), _f29("F2", "C1", 100000, 10000, "2027-02-15", "2026-10-10"),
    _f29("F3", "C2", 100000, 20000, "2026-11-15", "2026-10-10"), _f29("F4", "C2", 100000, 10000, "2027-02-15", "2026-10-10"),
    _f29("F5", "C3", 100000, 20000, "2026-11-15", "2026-10-10"), _f29("F6", "C3", 100000, 10000, "2027-02-15", "2026-10-10"),
    _al27("S1", "C1", 110000, "2026-12-01"), _al27("S2", "C2", 110000, "2026-12-01"), _al27("S3", "C3", 110000, "2026-12-01"),
    _d29("D1", "2026-12-10", "C1", "S1", 40000), _ko29("ko26", "2026-12"), o("kdv_mahsup", ay="2026-10"), o("kdv_mahsup", ay="2026-12")]
_Y257 = [
    _g27("a0", "C1", "2027-01-05"), _d29("D1b", "2027-01-10", "C1", "S1"), _d29("D2", "2027-01-12", "C2", "S2"), _ko29("ko27", "2027-01"), _g27("a1", "C1", "2027-02-20"), _g27("b1", "C2", "2027-02-20"),
    o("kdv_mahsup", ay="2027-01"), _g27("c0", "C3", "2027-02-20")]
_Z257 = [_d29("D3", "2028-01-10", "C3", "S3"), _ko29("ko28", "2028-01"), _g27("c1", "C3", "2028-01-11"), MZ("mz", "2028-01-01", "2028-01-31")]
_E257 = {
    # D1 400: F2'den, 40000 × 10000 ÷ 110000 = 3636. Kalan 700 beklerken en eskiyi tutar: F1 500 açık. Ocak'ta kalan 700 F2'den: 10000 − 3636 = 6364
    "ko26/indirilecek": 3636, "a0/gecikmis": 50000, "a0/supheli": 70000, "a1/detay": _gd29(("fatura:F1", "2026-11-15", 120000)),
    "ko27/indirilecek": 16364, "b1/detay": _gd29(("fatura:F3", "2026-11-15", 120000)),                  # + F4 10000
    # C3 ikinci yıla kadar bekler: F5 100 + F6 1.100; 2028'de F6 yazılır
    "c0/gecikmis": 120000, "c0/supheli": 110000, "ko28/indirilecek": 10000, "c1/detay": _gd29(("fatura:F5", "2026-11-15", 120000)),
    "mz/satirlar/120|C1/bakiye": 120000, "mz/satirlar/120|C2/bakiye": 120000, "mz/satirlar/120|C3/bakiye": 120000, "mz/satirlar/191/bakiye": 10000, "redler": []}
S("s257-b29-degersiz-devirli-ikinci-yil", _K29 + ["S-KD3-3 = a", "N-12", "İ29-2", "5 (4)"],
  _S257 + [o("devir", K="2026-12-31", ad="devir")] + _Y257 + [o("devir", K="2027-12-31", ad="devir2")] + _Z257,
  {"A": dict(_E257, **{
      # devirde tutulan kalem F1 700 (beklerken en eski), açık F1 500 + F2 700
      "devir/acilis/supheli/C1/tutar": 70000, "devir/acilis/supheli/C1/kalemler/0/k": "fatura:F1", "devir/acilis/supheli/C1/kalemler/0/kalan": 70000,
      "devir/acilis/acik_kalemler/0/kalan": 50000, "devir/acilis/acik_kalemler/1/kalan": 70000, "devir/acilis/acik_kalemler/1/k": "fatura:F2", "devir2/acilis/supheli/C3/tutar": 110000})},
  aciklama="Bakım 29: kaydın borcu devirle taşınır — bir kısmı eski yılda, kalanı yeni yılda, üçüncüsü ikinci yılda yazılır; devirsiz eşiyle aynı.")
S("s257d-b29-degersiz-devirsiz", _K29 + ["S-KD3-3 = a", "İ29-2"], _S257 + _Y257 + _Z257, {"A": dict(_E257)}, aciklama="Bakım 29: s257'nin devirsiz eşi.")
# Ders 59: borcu devirde unutan kod ko27 = 70000 × 20000 ÷ 120000 + 18333, a1'de F1 50000 + F2 70000; birikimi unutan kod ko27 6364 yerine 6364'ü bulabilir (oran tam) → kuruşu s227'nin birim testi tutar.

# ------------------------------------------------------------------------------------------------ S258 — S-258-104: önceki tahsilat silinir; sonra gelen borç ve para; Değersiz'i sil / geri yükle
S("s258-b29-degersiz-yazildigi-borcta-durur", ["S-258-104", "S-258-50", "S-MMI-5", "İ29-7", "8m örnek", "G-7"], [
    _f29("F1", "C1", 250000, 40000, "2026-02-15"), _by29("B1", "2026-01-12", "C1", 340000, "2026-03-15"), _fb28("P1", "2026-03-20", "C1", "F1", 287645),
    _al27("S1", "C1", 300000, "2026-04-01"), _d29("D1", "2026-04-10", "C1", "S1"), _ko29("ko4", "2026-04"), _g27("a1", "C1", "2026-04-11"),
    o("sil", kaynak="P1"), _ko29("ko4b", "2026-04"), _g27("a2", "C1", "2026-04-11"), R("af", "acik_faturalar", cari="C1", tarih="2026-04-11"), MZ("mz1", "2026-01-01", "2026-04-30"),
    o("geri_yukle", kaynak="P1"), _ko29("ko4c", "2026-04"), _g27("a3", "C1", "2026-04-11"),
    # C2: 1.100 yazıldıktan SONRA eski tarihli 500 borç ve kayıttan önceki güne 300 ödeme girilir
    _f29("F2", "C2", 100000, 20000, "2026-02-15"), _f29("F3", "C2", 100000, 10000, "2026-03-15"), _al27("S2", "C2", 110000, "2026-04-01"), _d29("D2", "2026-05-10", "C2", "S2"),
    _by29("B2", "2026-01-05", "C2", 50000, "2026-01-20"), _nk27("P2", "2026-02-20", "C2", 30000), _ko29("ko5", "2026-05"), _g27("b1", "C2", "2026-05-11"),
    o("sil", kaynak="D2"), _ko29("ko5b", "2026-05"), _g27("b2", "C2", "2026-05-11"), o("geri_yukle", kaynak="D2"), _ko29("ko5c", "2026-05"), _g27("b3", "C2", "2026-05-11"),
    MZ("mz", "2026-01-01", "2026-12-31"),
], {"A": {
    # C1: F1 2.900 − 2.876,45 = 23,55. 3.000 hiçbir borca eşit değil → en eskiler: F1 23,55 + B1 2.976,45; B1 423,55 kalır. KDV: 2355 × 40000 ÷ 290000 = 324,8 → 325
    "ko4/indirilecek": 325, "a1/detay": _gd29(("borc:B1", "2026-03-15", 42355)),
    # tahsilat silindi: karar "fatura açık 2.876,45, öbür borç 423,55, toplam 3.300"; KDV payı AYNI (ESKİ: F1 2.900 + B1 100 → 40000, açık yalnız B1 3.300)
    "a2/detay": _gd29(("fatura:F1", "2026-02-15", 287645), ("borc:B1", "2026-03-15", 42355)), "a2/gecikmis": 330000, "ko4b/indirilecek": 325,
    "af": [{"fatura": "F1", "kalan": 287645, "vade": "2026-02-15", "tarih": "2026-01-10"}], "mz1/satirlar/659/bakiye": 299675, "mz1/satirlar/120|C1/bakiye": 330000,
    "a3/detay": _gd29(("borc:B1", "2026-03-15", 42355)), "ko4c/indirilecek": 325,
    # C2: D F3'ten, KDV 100 kalır. 300 ödeme vadesi ilk gelen B2'den → B2 200; F2 1.200: 1.400
    "ko5/indirilecek": 10000, "b1/detay": _gd29(("borc:B2", "2026-01-20", 20000), ("fatura:F2", "2026-02-15", 120000)),
    # D silinince kayıt yeniden bekler, en eskiyi tutar (B2 200 + F2 900): F2 300 + F3 1.100 = 1.400, KDV 0; geri yüklenince aynı
    "ko5b/indirilecek": 0, "b2/gecikmis": 140000, "b2/supheli": 110000, "b2/detay": _gd29(("fatura:F2", "2026-02-15", 30000), ("fatura:F3", "2026-03-15", 110000)),
    "ko5c/indirilecek": 10000, "b3/gecikmis": 140000, "b3/supheli": 0, "b3/detay": _gd29(("borc:B2", "2026-01-20", 20000), ("fatura:F2", "2026-02-15", 120000)),
    "mz/satirlar/659/bakiye": 399675, "redler": [],
}}, aciklama="Bakım 29: Değersiz yazılan tutar ve KDV payı yazıldığı borçta durur — önceki tahsilat silinse de, sonra eski tarihli borç ve para girilse de; satır silinince hiç yazılmamış gibi.")
# Ders 59: her okumada baştan bulan kod ko4b 40000, a2 yalnız B1 330000; yalnız KDV'yi saklayan kod a2'de ayrışır; yalnız eşit tutarda saklayan kod ko4b'de kırmızı (3.000 hiçbir borca eşit değil).

# ------------------------------------------------------------------------------------------------ S259 — S-258-99, S-258-116, S-258-128 (3): değersiz yazılmış borcun silinmesi, azaltılması, stok iadesi (başka borç var)
_SU29 = dict(urun="U1", karsi="cari")
S("s259-b29-degersiz-borc-silinmez-stok-iadesi", ["S-258-99", "S-258-116", "S-258-128", "S-04", "G-7", "İ29-8", "İ29-9", "8i örnek", "9f örnek", "9n (3)"], [
    o("stok_giris", "2026-01-02", urun="U1", miktar=100, tutar=100000, karsi="nakit"),
    _by29("B1", "2026-01-05", "C1", 500000, "2026-01-20"), _by29("B2", "2026-01-10", "C1", 120000, "2026-02-15"), _al27("S1", "C1", 120000, "2026-04-01"), _d29("D1", "2026-04-10", "C1", "S1"),
    o("sil", kaynak="B2"), o("duzenle", kaynak="B2", degisiklik={"tutar": 60000}), _g27("a1", "C1", "2026-04-11"),
    o("sil", kaynak="D1"), o("supheliden_cikar", "2026-04-12", cari="C1", kayit="S1"), o("duzenle", kaynak="B2", degisiklik={"tutar": 60000}), _g27("a2", "C1", "2026-04-13"),
    o("sil", kaynak="B2"), _g27("a3", "C1", "2026-04-13"),
    _by29("B3", "2026-01-05", "C2", 500000, "2026-01-08"), o("stok_cikis_satis", "2026-01-10", id="SS1", cari="C2", miktar=10, tutar=120000, **_SU29),
    _al27("S2", "C2", 120000, "2026-04-01"), _d29("D2", "2026-04-10", "C2", "S2"), o("stok_musteri_iadesi", "2026-04-11", id="MI1", cari="C2", miktar=5, tutar=60000, **_SU29), _g27("b1", "C2", "2026-04-12"),
    # aynı üründen değersiz yazılmamış ikinci satış: iade önce ondan sayılır, aşan 1 kuruş red
    o("stok_cikis_satis", "2026-04-13", id="SS2", cari="C2", miktar=3, tutar=40000, **_SU29), o("stok_musteri_iadesi", "2026-04-14", id="MI2", cari="C2", miktar=3, tutar=40001, **_SU29),
    o("stok_musteri_iadesi", "2026-04-14", id="MI3", cari="C2", miktar=3, tutar=40000, **_SU29), _g27("b2", "C2", "2026-04-15"),
    # 9n (3): satışın yarısı ödendi, yarısı değersiz; müşterinin 5.000 borcu var
    o("stok_cikis_satis", "2026-01-10", id="SS3", cari="C3", miktar=10, tutar=120000, **_SU29), _nk27("P3", "2026-01-11", "C3", 60000), _by29("B4", "2026-01-15", "C3", 500000, "2026-01-15"),
    _al27("S3", "C3", 60000, "2026-04-01"), _d29("D3", "2026-04-10", "C3", "S3"), o("stok_musteri_iadesi", "2026-04-11", id="MI4", cari="C3", miktar=5, tutar=60000, **_SU29), _g27("c1", "C3", "2026-04-12"),
    MZ("mz", "2026-01-01", "2026-12-31"),
], {"A": {
    # C1: silme ve 600'e düşürme red, borç 5.000. Değersiz silinip kayıt çıkarılınca ikisi de olur: 5.000 + 600, sonra 5.000
    "a1/gecikmis": 500000, "a1/supheli": 0, "a2/gecikmis": 560000, "a3/gecikmis": 500000,
    # C2: yarısının iadesi red, borç 5.000. İkinci satış 400: 40001 red, 40000 kabul → 5.000 + 400 − 400
    "b1/gecikmis": 500000, "b2/gecikmis": 500000,
    "c1/gecikmis": 500000,                                                       # C3: red, 5.000
    "redler": ["BORC_DEGERSIZ", "BORC_DEGERSIZ", "BORC_DEGERSIZ", "BORC_DEGERSIZ", "BORC_DEGERSIZ"],
    "redler/0/tur": "sil", "redler/1/tur": "duzenle", "mz/satirlar/120|C1/bakiye": 500000, "mz/satirlar/120|C2/bakiye": 500000, "mz/satirlar/120|C3/bakiye": 500000,
    "mz/satirlar/659/bakiye": 180000,                                            # C2 120000 + C3 60000; stok satışında fatura yok → pay 0
}}, aciklama="Bakım 29: değersiz yazılmış borç silinmez, azaltılmaz; değersiz yazılmış stok satışının malı stok kartından iade alınmaz; Değersiz satırı silinince serbest.")
# Ders 59: reddetmeyen kod a1'de 380000 / 440000, b1'de 440000; üründe Değersiz varsa her iadeyi durduran kod MI3'ü de reddeder (6 red); iadeyi D'siz satıştan saymayan kod da öyle; ödenmiş kısmı boş sayan kod c1'de 440000.

# ------------------------------------------------------------------------------------------------ S260 — değersiz yazılmamış kısım serbest: sınırlar; taksit kartı
S("s260-b29-degersiz-yazilmamis-kisim-serbest", ["S-258-99", "S-258-116", "İ29-8", "İ29-9", "H-02"], [
    o("stok_giris", "2026-01-02", urun="U1", miktar=100, tutar=100000, karsi="nakit"),
    o("stok_cikis_satis", "2026-01-10", id="SS1", cari="C1", miktar=12, tutar=120000, **_SU29), _al27("S1", "C1", 40000, "2026-04-01"), _d29("D1", "2026-04-10", "C1", "S1"),
    o("stok_musteri_iadesi", "2026-04-11", id="MI1", cari="C1", miktar=8, tutar=80001, **_SU29), _g27("a1", "C1", "2026-04-12"),
    o("stok_musteri_iadesi", "2026-04-11", id="MI2", cari="C1", miktar=8, tutar=80000, **_SU29), _g27("a2", "C1", "2026-04-12"),
    _by29("B1", "2026-01-10", "C2", 120000, "2026-02-15"), _al27("S2", "C2", 40000, "2026-04-01"), _d29("D2", "2026-04-10", "C2", "S2"),
    o("duzenle", kaynak="B1", degisiklik={"tutar": 39999}), _g27("b1", "C2", "2026-04-12"), o("duzenle", kaynak="B1", degisiklik={"tutar": 40000}), _g27("b2", "C2", "2026-04-12"),
    _by29("B2", "2026-01-10", "C3", 120000, "2026-02-15"),
    o("taksit_karti", "2026-01-12", id="TK1", cari="C3", kaynak="mevcut_borc", toplam=120000, taksitler=[{"vade": "2026-02-15", "tutar": 60000}, {"vade": "2026-03-15", "tutar": 60000}]),
    _al27("S3", "C3", 120000, "2026-04-01"), _d29("D3", "2026-04-10", "C3", "S3"), o("sil", kaynak="TK1"), o("sil", kaynak="B2"), _g27("c1", "C3", "2026-04-12"),
    MZ("mz", "2026-01-01", "2026-12-31"),
], {"A": {
    "a1/gecikmis": 80000, "a2/gecikmis": 0, "mz/satirlar/120|C1/bakiye": 0,      # 1.200 − 400: 800,01 red, 800 kabul
    "b1/gecikmis": 80000, "b2/gecikmis": 0, "mz/satirlar/120|C2/bakiye": 0,      # 399,99 red, 400 kabul
    "c1/gecikmis": 0, "mz/satirlar/120|C3/bakiye": 0,                            # kart da borç da silinmez
    "redler": ["BORC_DEGERSIZ", "BORC_DEGERSIZ", "BORC_DEGERSIZ", "BORC_DEGERSIZ"], "redler/0/tur": "stok_musteri_iadesi", "redler/1/tur": "duzenle", "redler/2/tur": "sil", "redler/3/tur": "sil",
    "mz/satirlar/659/bakiye": 200000,
}}, aciklama="Bakım 29: borç, değersiz yazılan tutarın altına inmedikçe azaltılır; stok iadesi değersiz yazılmamış kısma sığarsa serbest; bu borçla açılmış kart da silinmez.")
# Ders 59: her azaltmayı durduran kod 6 red; eşitliği de durduran kod a2 / b2'de 80000; kartı korumayan kod 3 red ve c1'de −120000.

# ------------------------------------------------------------------------------------------------ S261 — 6b: aynı gün kuralının uç hâlleri
S("s261-b29-ayni-gun-uc-haller", ["S-258-11", "S155", "İ28-7", "İ29-10", "İ29-11", "6b (1)", "6b (2)", "6b (3)"], [
    _f28("F1", "C1", 50000), _f28("F2", "C2", 50000), _f28("F3", "C3", 50000),
    _nk27("P1", "2026-05-05", "C1", 10000), _al27("S1", "C1", 40000), o("sil", kaynak="P1"), _al27("S1b", "C1", 10000), _g27("a0", "C1"), o("geri_yukle", kaynak="P1"), _g27("a1", "C1"), MZ("mz1", "2026-01-01", "2026-05-31"),
    o("sil", kaynak="S1b"), _g27("a2", "C1"),
    _nk27("P2", "2026-05-05", "C2", 10000), _al27("S2", "C2", 40000), o("duzenle", kaynak="F2", degisiklik={"M": 45000}), _g27("b1", "C2"),
    _nk27("P3", "2026-05-05", "C3", 10000), _al27("S3", "C3", 40000), o("duzenle", kaynak="P3", degisiklik={"tutar": 100000}), o("duzenle", kaynak="P3", degisiklik={"tutar": 10000}), _g27("c1", "C3"),
    MZ("mz", "2026-01-01", "2026-05-31"),
], {"A": {
    # (1) ödeme yokken 400 + 100 şüphelide; geri gelen 100 normal borca sığmaz (0) → şüpheliden: 400 / 0, bakiye 400. Sonra ikinci kayıt silinirse hiç alınmamış gibi: 500 − 100 = 400, tamamı S1 → 400 / 0
    "a0/supheli": 50000, "a0/gecikmis": 0, "a1/supheli": 40000, "a1/gecikmis": 0, "mz1/satirlar/120|C1/bakiye": 0, "mz1/satirlar/128|C1/bakiye": 40000, "a2/supheli": 40000, "a2/gecikmis": 0,
    # (2) 450 − 100 = 350 < 400 → red, sayılar aynı
    "redler": ["SUPHELI_NORMAL_ASIM"], "b1/supheli": 40000, "b1/gecikmis": 0, "mz/satirlar/120|C2/bakiye": 0, "mz/satirlar/128|C2/bakiye": 40000,
    # (3) 1.000'e çıkıp 100'e dönen ödeme: hiç düzeltilmemiş gibi
    "c1/supheli": 40000, "c1/gecikmis": 0, "mz/satirlar/120|C3/bakiye": 0, "mz/satirlar/128|C3/bakiye": 40000,
}}, aciklama="Bakım 29: geri yüklenen ödeme normal borca sığmazsa şüpheliden düşer; borcu açık şüphelinin altına indiren düzeltme reddedilir; yanlış tutardan dönen ödeme hiç değişmemiş gibi.")
# Ders 59: yazım sırasını aynen uygulayan kod a1'de 50000 ve mz1'de −10000 (fazla ödeme); kuralı geri dönülmez kaldıran kod a2 ve c1'de 30000 / 10000; düzeltmeyi kabul eden kod b1'de 30000 / 5000.


# ------------------------------------------------------------------------------------------------ S262a–e — 6c: eskiyen KDV mahsubu ve ikinci yıl devri
def _s262(ek, subat, sonra):
    """Aralık 2026 alış KDV'si 1.120 → devreden 1.120; Ocak 2027 satış KDV'si 1.500, mahsup; Devri Yenile devredeni değiştirir; Şubat satış KDV'si `subat`, mahsup; yıl sonu ve ikinci devir."""
    x = [o("alis_faturasi", "2026-12-10", id="A1", cari="T1", fatura_turu="gider", M=560000, K=112000), o("kdv_mahsup", ay="2026-12"), o("devir", K="2026-12-31", ad="devir"),
         o("satis_faturasi", "2027-01-15", id="F1", cari="C1", M=750000, K=150000), o("kdv_mahsup", ay="2027-01"),
         o("devri_yenile", ad="yenile", bugun="2027-02-05", duzeltmeler=[o("kdv_mahsup_geri_al", ay="2026-12")] + ek + [o("kdv_mahsup", ay="2026-12")])]
    if subat:
        x += [o("satis_faturasi", "2027-02-15", id="F2", cari="C1", M=5 * subat, K=subat), o("kdv_mahsup", ay="2027-02")]
    return x + [MZ("mz", "2027-01-01", "2027-12-31"), o("devir", K="2027-12-31", ad="devir2")] + sonra


_ART262 = [o("alis_faturasi", "2026-12-11", id="A2", cari="T1", fatura_turu="gider", M=160000, K=32000)]                # 1.120 → 1.440
_AZ262 = [o("duzenle", kaynak="A1", degisiklik={"K": 80000, "M": 400000})]                                             # 1.120 → 800
_YENI262 = [o("kdv_mahsup_geri_al", ay="2027-02"), o("kdv_mahsup_geri_al", ay="2027-01"), o("kdv_mahsup", ay="2027-01"), o("kdv_mahsup", ay="2027-02"), MZ("mz2", "2027-01-01", "2027-12-31"),
            o("devir", K="2027-12-31", ad="devir3")]
_K262 = ["S-258-67", "V-01", "M8", "N-14", "İ29-12"]
S("s262a-b29-eskiyen-mahsup-kismen-kullanilan", _K262 + ["6c (1)"], _s262(_ART262, 10000, _YENI262), {"A": {
    # Ocak 1.500 − 1.120 = 380 ödenecek; devreden sonradan 1.440 → artan 320. Şubat 100: 320 − 100 = 220 devreden, ödenecek yok → yıl sonu 220 / 380. Yenilenseydi 0 / 60 + 100 = 160 → devir durur
    "yenile/yeni_acilis/190": 144000, "mz/satirlar/190/bakiye": 22000, "mz/satirlar/360/bakiye": -38000,
    "redler": ["DEVIR_KDV_MAHSUBU_ESKI"], "redler/0/aylar": ["2027-01"],
    "mz2/satirlar/190/bakiye": 0, "mz2/satirlar/360/bakiye": -16000, "devir3/yeni_acilis/190": 0, "devir3/yeni_acilis/360": -16000,
}}, aciklama="Bakım 29: eskiyen Ocak mahsubunun farkı yıl içinde kısmen kullanıldı (Şubat KDV'si 100) — ikinci yıl devri durur, ayı yazar; mahsuplar yenilenince geçer.")
S("s262b-b29-eskiyen-mahsup-tam-kullanilan", _K262 + ["6c (1)"], _s262(_ART262, 32000, []), {"A": {
    # Şubat 320 = artan 320: 0 devreden; ödenecek 380. Yenilenseydi 60 + 320 = 380, 0 → aynı, durmaz
    "mz/satirlar/190/bakiye": 0, "mz/satirlar/360/bakiye": -38000, "redler": [], "devir2/yeni_acilis/190": 0, "devir2/yeni_acilis/360": -38000,
}}, aciklama="Bakım 29: fark Şubat'ta tam kullanıldı (320) — yıl sonu aynı, devir durmaz.")
S("s262c-b29-eskiyen-mahsup-fazla-kullanan", _K262 + ["6c (1)"], _s262(_ART262, 90000, []), {"A": {
    # Şubat 900 − 320 = 580: ödenecek 960. Yenilenseydi 60 + 900 = 960
    "mz/satirlar/190/bakiye": 0, "mz/satirlar/360/bakiye": -96000, "redler": [], "devir2/yeni_acilis/360": -96000,
}}, aciklama="Bakım 29: Şubat'ın KDV'si farktan büyük (900) — yıl sonu aynı, devir durmaz.")
S("s262d-b29-eskiyen-mahsup-devreden-azalir", _K262 + ["6c (2)"], _s262(_AZ262, 10000, []), {"A": {
    # devreden 800, Ocak 1.120 düşmüştü: −320. Şubat 100 + 320 = 420: ödenecek 380 + 420 = 800, devreden 0. Yenilenseydi 700 + 100 = 800 → durmaz
    "yenile/yeni_acilis/190": 80000, "mz/satirlar/190/bakiye": 0, "mz/satirlar/360/bakiye": -80000, "redler": [], "devir2/yeni_acilis/360": -80000,
}}, aciklama="Bakım 29: devreden azalınca eksik Şubat'ın mahsubunda tamamlanır; yıl sonu aynı, devir durmaz.")
S("s262e-b29-eskiyen-mahsup-sonraki-ay-yok", _K262 + ["6c (2)"], _s262(_AZ262, 0, []), {"A": {
    # Ocak'tan sonra mahsup yok: devreden −320, ödenecek 380. Yenilenseydi 0 / 700 → durur
    "mz/satirlar/190/bakiye": -32000, "mz/satirlar/360/bakiye": -38000, "redler": ["DEVIR_KDV_MAHSUBU_ESKI"], "redler/0/aylar": ["2027-01"],
}}, aciklama="Bakım 29: eksik hiçbir ayda tamamlanmadı — devir durur.")
# Ders 59: eskiyen her mahsupta duran kod b, c, d'yi de durdurur; hiç bakmayan kod a ve e'yi geçirir; yalnız devredene bakan kod bu veride aynı sonucu verir (190 ayrılınca 360 da ayrılır); son ayı yazan kod a'da 2027-02.

# ------------------------------------------------------------------------------------------------ S263 — taksit indirimi satırının fişi (eşit, son taksitten; silinmesi)
_TK29 = [{"vade": f"2026-{a:02d}-15", "tutar": 200000} for a in range(2, 8)]
S("s263-b29-taksit-indirimi-fisi", ["S-258-7", "C-02", "S-MMI-2", "İ29-1", "1 (1)", "1 (3)"], [
    _f29("F1", "C1", 1000000, 200000, "2026-02-15"), o("taksit_karti", "2026-01-12", id="T1", cari="C1", kaynak="mevcut_borc", toplam=1200000, taksitler=_TK29),
    _f29("F2", "C2", 1000000, 200000, "2026-02-15"), o("taksit_karti", "2026-01-12", id="T2", cari="C2", kaynak="mevcut_borc", toplam=1200000, taksitler=_TK29),
    _by29("B3", "2026-01-10", "C3", 100000, "2026-02-15"),
    o("taksit_karti", "2026-01-12", id="T3", cari="C3", kaynak="mevcut_borc", toplam=100000, taksitler=[{"vade": "2026-02-15", "tutar": 25000}, {"vade": "2026-03-15", "tutar": 30000}, {"vade": "2026-04-15", "tutar": 45000}]),
    _by29("B9", "2026-01-20", "C3", 40000, "2026-03-01"),
    o("tahsilat", "2026-02-10", cari="C1", yol="nakit", tutar=200000, taksit_karti="T1"), o("tahsilat", "2026-02-10", cari="C2", yol="nakit", tutar=200000, taksit_karti="T2"),
    o("tahsilat", "2026-02-01", cari="C3", yol="nakit", tutar=10000, taksit_karti="T3"),
    MZ("mz0", "2026-01-01", "2026-12-31"), GT("gt1", "2026-01-01", "2026-01-31"),
    o("alacak_yaz", "2026-03-05", id="I1", cari="C1", tutar=120000, neden="indirim", taksit_karti="T1", indirim_bicimi="esit"),
    o("alacak_yaz", "2026-03-05", id="I2", cari="C2", tutar=120000, neden="indirim", taksit_karti="T2", indirim_bicimi="son"),
    o("alacak_yaz", "2026-02-05", id="I3", cari="C3", tutar=9000, neden="indirim", taksit_karti="T3", indirim_bicimi="esit"),
    o("tahsilat", "2026-02-10", cari="C3", yol="nakit", tutar=20000, taksit_karti="T3"),
    _g27("a1", "C1", "2026-03-16"), _g27("a2", "C1", "2026-06-16"), _g27("a3", "C1", "2026-07-16"), _g27("b1", "C2", "2026-03-16"), _g27("b2", "C2", "2026-06-16"), _g27("b3", "C2", "2026-07-16"),
    _g27("c1", "C3", "2026-02-20"), _g27("c2", "C3", "2026-03-16"), _g27("c3", "C3", "2026-04-16"),
    _ko29("ko3", "2026-03"), MZ("mz", "2026-01-01", "2026-12-31"), GT("gt2", "2026-01-01", "2026-01-31"), GT("gt3", "2026-03-01", "2026-03-31"),
    o("sil", kaynak="I2"), _g27("b4", "C2", "2026-07-16"), MZ("mz2", "2026-01-01", "2026-12-31"),
], {"A": {
    # C1 eşit: 120000 ÷ 5 = 24000 → her taksit 176000. Mart sonu 1, Haziran 4, Temmuz 5 taksit: 176000 / 704000 / 880000
    "a1/gecikmis": 176000, "a2/gecikmis": 704000, "a3/gecikmis": 880000,
    # C2 son taksitten: 200000 × 4 + 80000
    "b1/gecikmis": 200000, "b2/gecikmis": 800000, "b3/gecikmis": 880000,
    # C3: 250 − 100 = 150 / 300 / 450; 90 eşit → 120 / 270 / 420; 200 ödeme 120'yi kapatır, 80'i ikinciden → 0 / 190 / 420. Kartsız 400 (vade 01.03) dokunulmadı
    "c1/gecikmis": 0, "c2/gecikmis": 59000, "c3/gecikmis": 101000, "c3/detay": _gd29(("borc:B9", "2026-03-01", 40000), ("kart:T3", "2026-03-15", 19000), ("kart:T3", "2026-04-15", 42000)),
    # fiş: 611 borç 249000 (120000 + 120000 + 9000) / 120; KDV'ye dokunmaz; Ocak'ın satışı aynı
    "mz0/satirlar/611/bakiye": 0, "mz/satirlar/611/bakiye": 249000, "mz/satirlar/391/bakiye": -400000, "ko3/hesaplanan": 0, "ko3/indirilecek": 0,
    "mz/satirlar/120|C1/bakiye": 880000, "mz/satirlar/120|C2/bakiye": 880000, "mz/satirlar/120|C3/bakiye": 101000, "gt1/kalemler/A": 2140000, "gt2/kalemler/A": 2140000, "gt3/kalemler/B": 240000,
    # C2'nin indirimi silinir: hiç yazılmamış gibi
    "b4/gecikmis": 1000000, "mz2/satirlar/611/bakiye": 129000, "redler": [],
}}, aciklama="Bakım 29: taksit indirimi satırı Alacak Yaz (İndirim / İskonto) ile aynı fişi yazar; taksitlere eşit ya da son taksitten düşer; satış ayına ve KDV'ye dokunmaz.")
# Ders 59: bağsız Alacak Yaz sayan kod C1'de 80000 (ilk taksit), C3'te c2 50000; indirimi KDV'li yazan kod ko3'te; kartın satışını azaltan kod gt2'de ayrışır.
