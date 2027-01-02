#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Muhasebe kâhin modelinin kendi testleri (python3 test/bagimsiz/muhasebe/test_model.py).

Beklenen değerler kural kitabından ELLE yazıldı (senaryolar_elle.py "elle" bölümleri ve aşağıdaki birim testleri; hesabın kendisi yorum
satırlarında); programdan ya da onun testlerinden alınmadı. mutasyon.py bu testleri bilerek bozulmuş modele karşı koşar (testin dişi).
Dosyalar sınıfı (diskteki senaryo / beklenen dosyalarının güncelliği) mutasyonda koşmaz.
"""

import copy
import os
import sys
import unittest
from fractions import Fraction

BURASI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, BURASI)
import model as M  # noqa: E402
import senaryolar_elle as E  # noqa: E402
import uretici as U  # noqa: E402
import uret_beklenen as UB  # noqa: E402

KOK = ("redler", "acilis_olabilir", "degismezler", "devirler")


def yol_al(sonuc, yol, beklenen):
    p = yol.split("/")
    x = sonuc if p[0] in KOK else sonuc["raporlar"]
    for i, seg in enumerate(p):
        if isinstance(x, list):
            x = x[int(seg)]
        elif seg in x:
            x = x[seg]
        elif beklenen == 0 and p[0] not in KOK:
            return 0                                    # sıfır bakiyeli satır / kalem raporda yer almaz
        else:
            raise KeyError(f"{yol}: '{seg}' yok")
    if p == ["redler"]:
        return [r["kod"] for r in x]
    return x


def senaryo(olaylar, **ek):
    s = {"olaylar": olaylar}
    s.update(copy.deepcopy(E.TANIM))
    s.update(ek)
    return s


def o(tur, tarih=None, **kw):
    return E.o(tur, tarih, **kw)


def yevmiye(olaylar, kurallar=None, **ek):
    r = M.kos(senaryo(olaylar + [E.R("yev", "yevmiye")], **ek), kurallar)
    return r["raporlar"]["yev"], r


def satirlar(m):
    """Maddeyi {hesap|cari: borç − alacak} sözlüğüne çevirir."""
    out = {}
    for s in m["satirlar"]:
        k = M.anahtar(s["h"], s.get("c"))
        out[k] = out.get(k, 0) + s.get("b", 0) - s.get("a", 0)
    return out


# ------------------------------------------------------------------------------------------------ yardımcılar
class Yardimci(unittest.TestCase):
    def test_yuvarla_yarim_yukari_G1(self):
        self.assertEqual([M.yuvarla(Fraction(x, 2)) for x in (1, 3, 5, -1, -3)], [1, 2, 3, -1, -2])
        self.assertEqual(M.yuvarla(Fraction(999 * 20, 120)), 167)       # 166,5 → 167 (bankacı yuvarlaması 166 verirdi)
        self.assertEqual(M.yuvarla(Fraction(20000, 3)), 6667)

    def test_tarih_29_subat_yil_donumu(self):
        self.assertEqual(M.ay_sonu("2028-02"), "2028-02-29")
        self.assertEqual(M.ay_sonu("2026-02"), "2026-02-28")
        self.assertEqual(M.ay_sonu("2026-12"), "2026-12-31")
        self.assertEqual(M.ertesi("2028-02-29"), "2028-03-01")
        self.assertEqual(M.ertesi("2026-12-31"), "2027-01-01")

    def test_acilis_aciklamasi_turkce_buyuk_harf(self):
        self.assertTrue(M.acilis_aciklamasi("AÇILIŞ"))
        self.assertTrue(M.acilis_aciklamasi("  Açılış bakiyesi"))
        self.assertFalse(M.acilis_aciklamasi("Devreden bakiye"))

    def test_kurallar_dallar(self):
        k = M.Kurallar()
        self.assertEqual({getattr(k, a) for a in M.IKI_DALLI}, {"A"})
        self.assertEqual(M.Kurallar.etiketten("KG6=B,KG3=KITAP").etiket(), "KG3=KITAP,KG6=B")
        with self.assertRaises(ValueError):
            M.Kurallar(KG3="SORU")                       # eski etiket: KG-3 onaylanan metin artık A
        with self.assertRaises(ValueError):
            M.Kurallar(KG6="C")

    def test_dengesiz_madde_reddi_G6(self):
        with self.assertRaises(AssertionError):
            M.madde_kur("x", "2026-01-01", 1, 1, "x", "t", [M.Bo("100", 5), M.Al("600", 4)])

    def test_hesap_plani_her_hesap_kalemde_C1(self):
        for kod, (ad, tur, kalem) in M.HESAPLAR.items():
            if tur in ("KP", "MAL") and kalem is None:
                continue
            self.assertIsNotNone(kalem, kod)
            if kod[0] in "12345":
                self.assertIn(kalem, M.BILANCO_KALEMLERI, kod)
            else:
                self.assertIn(kalem, M.GT_SIRA, kod)


# ------------------------------------------------------------------------------------------------ olay → madde (kural kitabı §3)
class OlayMaddeleri(unittest.TestCase):
    def test_F01_satis(self):
        yev, _ = yevmiye([o("satis_faturasi", "2026-03-10", id="F1", cari="C1", M=100000, K=20000)])
        self.assertEqual(satirlar(yev[0]), {"120|C1": 120000, "600": -100000, "391": -20000})
        self.assertEqual(yev[0]["sinif"], 1)

    def test_F05_tevkifatli_alis_191_tamami(self):
        yev, _ = yevmiye([o("alis_faturasi", "2026-02-10", cari="T1", M=200000, K=40000, T=20000, kalemler=[{"urun": "U1", "miktar": 2}])])
        self.assertEqual(satirlar(yev[0]), {"153": 200000, "191": 40000, "320|T1": -220000, "360": -20000})

    def test_F06_kira_stopaji(self):
        yev, _ = yevmiye([o("alis_faturasi", "2026-05-02", cari="T2", fatura_turu="gider", gider_turu="genel", M=1000000, S=200000)])
        self.assertEqual(satirlar(yev[0]), {"770": 1000000, "320|T2": -800000, "360": -200000})

    def test_F06_M14_gider_turu_esleme(self):
        # EK-1 M14: satış 760, genel 770, finansman 780, demirbaş 255, ceza 689; bakım 2 — EK-2 38 / E17: boş → 770 (varsayılan),
        # eşlemede olmayan değer → 770.90 (G-8). Eski beklenti: boş → 770.90.
        tur = [("satis", "760"), ("genel", "770"), ("finansman", "780"), ("demirbas", "255"), ("ceza", "689"), (None, "770"),
               ("bilinmeyen", "770.90")]
        ols = [o("alis_faturasi", "2026-05-02", cari="T1", fatura_turu="gider", M=100, **({"gider_turu": g} if g else {})) for g, _ in tur]
        yev, _ = yevmiye(ols)
        self.assertEqual([[h for h in satirlar(m) if h[0] in "267"] for m in yev], [[h] for _, h in tur])

    def test_F10_esmm_stopaj_193(self):
        yev, _ = yevmiye([o("esmm", "2026-06-01", cari="C1", brut=1000000, K=200000, S=200000)])
        self.assertEqual(satirlar(yev[0]), {"120|C1": 1000000, "193": 200000, "600": -1000000, "391": -200000})

    def test_T03_pos_komisyon_KG6(self):
        ols = [o("tahsilat", "2026-08-10", cari="C1", yol="pos", pos="POS1", tutar=100000, komisyon=2500, valor="2026-08-12")]
        yev, _ = yevmiye(ols)
        self.assertEqual([(m["tarih"], satirlar(m)) for m in yev],
                         [("2026-08-10", {"108.POS1": 100000, "120|C1": -100000}), ("2026-08-10", {"653": 2500, "108.POS1": -2500}),
                          ("2026-08-12", {"102.B1": 97500, "108.POS1": -97500})])
        yev, _ = yevmiye(ols, M.Kurallar(KG6="B"))
        self.assertEqual(satirlar(yev[-1]), {"102.B1": 97500, "653": 2500, "108.POS1": -100000})
        self.assertEqual(yev[-1]["tarih"], "2026-08-12")

    def test_V01_mahsup_net_eksi_190_ve_360(self):
        # D 6000, İ 0, H 20000 → B 391 20000 / A 190 6000, A 360 14000
        yev, _ = yevmiye([o("alis_faturasi", "2026-03-01", cari="T1", fatura_turu="gider", M=30000, K=6000), o("kdv_mahsup", ay="2026-03"),
                          o("satis_faturasi", "2026-04-10", cari="C1", M=100000, K=20000), o("kdv_mahsup", ay="2026-04")])
        m = [x for x in yev if x["tur"] == "kdv_mahsup"]
        self.assertEqual(satirlar(m[0]), {"190": 6000, "191": -6000})
        self.assertEqual(satirlar(m[1]), {"391": 20000, "190": -6000, "360": -14000})
        self.assertEqual((m[1]["tarih"], m[1]["sinif"]), ("2026-04-30", 2))

    def test_M01_M08_M09_acilis_karsisi_519(self):
        yev, _ = yevmiye([o("kasa_acilis", "2026-01-01", tutar=1000),
                          o("evrak_acilis", "2026-01-01", evrak="E1", evrak_turu="cek", yon="alinan", tutar=300, cari="C1"),
                          o("evrak_acilis", "2026-01-01", evrak="E2", evrak_turu="senet", yon="verilen", tutar=200, cari="T1")])
        self.assertEqual([satirlar(m) for m in yev], [{"100": 1000, "519": -1000}, {"101.01": 300, "519": -300}, {"519": 200, "321": -200}])
        self.assertTrue(all(m["sinif"] == 0 for m in yev))

    def test_C01_C02_borc_alacak_yaz_90(self):
        yev, _ = yevmiye([o("borc_yaz", "2026-01-05", cari="C1", tutar=500, aciklama="Fark"),
                          o("alacak_yaz", "2026-01-06", cari="C1", tutar=100, aciklama="İndirim")])
        self.assertEqual([satirlar(m) for m in yev], [{"120|C1": 500, "602.90": -500}, {"770.90": 100, "120|C1": -100}])

    def test_K02_K14_K07(self):
        # bakım 12: K-14 sınırı banka açılışlarının en geç tarihi (S179 — açılış 15.01, hareket 10.01 öncesinde); KG-19 = C (S175 — valörlü transfer işlem gününde doğrudan)
        yev, _ = yevmiye([o("kasa_cikis", "2026-01-07", tutar=50), o("hesapsiz_hareket", "2026-01-10", cari="C1", yon="odeme", tutar=70),
                          o("banka_acilis", "2026-01-15", banka="B1", tutar=1000),
                          o("banka_transfer", "2026-02-27", gonderen="B1", alici="B2", tutar=500, valor="2026-03-02")])
        self.assertEqual([satirlar(m) for m in yev], [{"770.90": 50, "100": -50}, {"120|C1": 70, "519": -70}, {"102.B1": 1000, "519": -1000},
                                                     {"102.B2": 500, "102.B1": -500}])

    def test_J04_karsilik_cozulmesi(self):
        yev, _ = yevmiye([o("satis_faturasi", "2026-01-10", cari="C1", M=1000), o("supheliye_al", "2026-02-01", id="S1", cari="C1", tutar=800),
                          o("karsilik_ayir", "2026-02-02", cari="C1", tutar=600, kayit="S1"),
                          o("tahsilat", "2026-03-01", cari="C1", yol="nakit", tutar=300, supheliden=True)])
        self.assertEqual(satirlar(yev[-1]), {"129|C1": 100, "644": -100})

    def test_S03_belgesiz_satis_KG2(self):
        yev, _ = yevmiye([o("stok_cikis_satis", "2026-01-10", urun="U1", miktar=1, tutar=1200, karsi="nakit")])
        self.assertEqual(satirlar(yev[0]), {"100": 1200, "600.90": -1200})
        yev, _ = yevmiye([o("stok_cikis_satis", "2026-01-10", urun="U1", miktar=1, tutar=1200, karsi="nakit")], M.Kurallar(KG2="B"))
        self.assertEqual(satirlar(yev[0]), {"100": 1200, "600.90": -1000, "391": -200})

    def test_H03_taksit_yeni_borc_ve_KG5(self):
        yev, _ = yevmiye([o("taksit_karti", "2026-03-01", id="TK1", cari="C1", kaynak="yeni_borc", toplam=900,
                            taksitler=[{"vade": "2026-04-01", "tutar": 900}]),
                          o("taksit_excel", "2026-03-01", id="TE1", cari="C2", toplam=1000, odenen=300)])
        self.assertEqual([satirlar(m) for m in yev], [{"120|C2": 700, "519": -700}, {"120|C1": 900, "600.90": -900}])

    def test_N_kapanis_sirasi_ve_siniflari(self):
        ols = [o("alis_faturasi", "2026-02-01", cari="T1", M=1000, kalemler=[{"urun": "U1", "miktar": 10}]),
               o("satis_faturasi", "2026-03-01", cari="C1", M=900, kalemler=[{"urun": "U1", "miktar": 6}]),
               o("kasa_cikis", "2026-03-02", tutar=10), o("kasa_giris", "2026-03-01", tutar=100),
               o("devir", K="2026-12-31"), E.R("yev", "yevmiye", dosya="arsiv", bas="2026-12-31", son="2026-12-31")]
        r = M.kos(senaryo(ols))
        yev = r["raporlar"]["yev"]
        adim = [(m["sinif"], m["tur"], sorted(satirlar(m))) for m in yev]
        # N-01 (dönem sonu) → N-02 → N-03 → N-04 → N-06 → N-07; hepsi K tarihli
        self.assertEqual(adim[0], (2, "stok_degerleme", ["153", "621"]))
        self.assertEqual([a[0] for a in adim[1:]], [3, 3, 3, 3, 3])
        self.assertEqual(adim[1][2], ["632", "771"])
        self.assertEqual(adim[2][2], ["770.90", "771"])
        self.assertEqual(adim[3][2], ["600", "621", "632", "649.90", "690"])
        self.assertEqual(adim[4][2], ["690", "692"])
        self.assertEqual(adim[5][2], ["590", "692"])
        self.assertEqual(satirlar(yev[5])["590"], -(900 + 100 - 600 - 10))

    def test_N10_acik_kalem_karsiligi_519_gelir_degil(self):
        ols = [o("satis_faturasi", "2026-12-15", id="F1", cari="C1", M=1000, vade="2027-01-15"), o("devir", K="2026-12-31", ad="dv"),
               E.R("yev", "yevmiye", bas="2027-01-01", son="2027-01-01"), E.R("ak", "acik_kalemler", cari="C1", tarih="2027-01-01")]
        r = M.kos(senaryo(ols))
        self.assertEqual([satirlar(m) for m in r["raporlar"]["yev"]], [{"120|C1": 1000, "519": -1000}, {"590": -1000, "519": 1000}])
        # M3: defter satırında vade yok (tek net satır); açık kalem cari modülünde kendi vadesiyle (M2)
        self.assertEqual(r["raporlar"]["yev"][0]["satirlar"][0]["e"]["tur"], "devir_cari")
        self.assertEqual(r["raporlar"]["ak"], [{"k": "fatura:F1", "tur": "fatura", "kalan": 1000, "vade": "2027-01-15", "tarih": "2026-12-15"}])

    def test_KG7_indirim_donemi(self):
        # Aralık faturası, KDV indirimi Ocak'ta: Aralık mahsubuna girmez, Ocak'ınkine girer
        ols = [o("satis_faturasi", "2026-12-01", cari="C1", M=10000, K=2000),
               o("alis_faturasi", "2026-12-28", cari="T1", fatura_turu="gider", M=5000, K=1000, indirim_ayi="2027-01"),
               o("kdv_mahsup", ay="2026-12"), o("kdv_mahsup", ay="2027-01"), E.R("yev", "yevmiye")]
        r = M.kos(senaryo(ols))
        m = [x for x in r["raporlar"]["yev"] if x["tur"] == "kdv_mahsup"]
        self.assertEqual(satirlar(m[0]), {"391": 2000, "360": -2000})
        self.assertEqual(satirlar(m[1]), {"190": 1000, "191": -1000})
        r = M.kos(senaryo(ols), M.Kurallar(KG7="B"))
        m = [x for x in r["raporlar"]["yev"] if x["tur"] == "kdv_mahsup"]
        self.assertEqual(satirlar(m[0]), {"391": 2000, "191": -1000, "360": -1000})
        self.assertEqual([x["kod"] for x in r["redler"]], ["KDV_MAHSUP_BOS"])

    def test_D02_komisyon_faturasi_kdv(self):
        yev, _ = yevmiye([o("pos_komisyon_faturasi", "2026-08-31", K=500),
                          o("pos_komisyon_faturasi", "2026-08-31", K=300, karsi="cari", cari="T1")])
        self.assertEqual([satirlar(m) for m in yev], [{"191": 500, "653": -500}, {"191": 300, "320|T1": -300}])

    def test_C03_C12_evrak_bankadan_geri_al_ve_islem_geri_al(self):
        ols = [o("tahsilat", "2026-09-02", cari="C1", yol="cek", evrak="CK1", tutar=1000),
               o("evrak_tahsile_ver", "2026-09-05", evrak="CK1", banka="B1"),
               o("evrak_bankadan_geri_al", "2026-09-06", evrak="CK1")]
        yev, _ = yevmiye(ols)
        self.assertEqual([satirlar(m) for m in yev[1:]], [{"101.02": 1000, "101.01": -1000}, {"101.01": 1000, "101.02": -1000}])
        yev, r = yevmiye(ols[:2] + [o("evrak_islem_geri_al", evrak="CK1")])
        self.assertEqual([satirlar(m) for m in yev], [{"101.01": 1000, "120|C1": -1000}])   # tahsile verme maddesi yok sayıldı
        self.assertEqual(r["redler"], [])

    def test_H02_H05_H07_taksit_maddesiz_ve_iade(self):
        ols = [o("borc_yaz", "2026-01-05", cari="C1", tutar=900, aciklama="Eski borç"),
               o("taksit_karti", "2026-01-06", id="TK1", cari="C1", kaynak="mevcut_borc", toplam=900,
                 taksitler=[{"vade": "2026-02-01", "tutar": 900}]),
               o("tahsilat", "2026-02-01", cari="C1", yol="nakit", tutar=900, taksit_karti="TK1"),
               o("odeme", "2026-02-02", cari="C1", yol="nakit", tutar=100, taksit_karti="TK1"),
               o("taksit_kapat", "2026-02-03", kart="TK1")]
        yev, r = yevmiye(ols)
        self.assertEqual([satirlar(m) for m in yev], [{"120|C1": 900, "602.90": -900}, {"100": 900, "120|C1": -900},
                                                     {"120|C1": 100, "100": -100}])
        self.assertTrue(M.tumu_tuttu(r["degismezler"]))

    def test_TYK_bag_hedefin_bagsiz_kapanisini_geri_alir(self):
        # EK-1 §1 adım 3 "bağlar önce" (README KARAR GEREKİYOR 24; mutasyon N25 için sonradan elle yazıldı): F1 bağsız P1 ile kapanmışken
        # P2 "Kapatılacak Fatura: F1" gelir → P2 F1'i kapatır, P1 serbest kalır ve avans olarak açık kalır (P2 değil)
        r = M.kos(senaryo([o("satis_faturasi", "2026-03-01", id="F1", cari="C1", M=10000, vade="2026-03-31"),
                           o("tahsilat", "2026-03-10", id="P1", cari="C1", yol="nakit", tutar=10000),
                           o("tahsilat", "2026-03-20", id="P2", cari="C1", yol="nakit", tutar=10000, fatura="F1"),
                           E.R("ak", "acik_kalemler", cari="C1", tarih="2026-03-31")]))
        self.assertEqual(r["raporlar"]["ak"], [{"k": "tahsilat:P1", "tur": "tahsilat", "kalan": -10000, "vade": "2026-03-10", "tarih": "2026-03-10"}])

    def test_K3_kabul_E_iki_kayit_en_eskisi_once(self):
        # docs/2.3.0-SUPHELI-KABUL.md §2 E (plandan elle): al 2.000 (03.10), al 3.000 (04.10) → tahsilat 2.500 (05.10)
        # → kayıt 1 kalan 0, kayıt 2 kalan 2.500; 128 = 2.500
        r = M.kos(senaryo([o("borc_yaz", "2026-10-01", cari="C1", tutar=1000000, aciklama="Bedel"),
                           o("supheliye_al", "2026-10-03", id="S1", cari="C1", tutar=200000),
                           o("supheliye_al", "2026-10-04", id="S2", cari="C1", tutar=300000),
                           o("tahsilat", "2026-10-05", cari="C1", yol="nakit", tutar=250000),
                           E.R("k", "supheli_kayitlari", cari="C1"), E.MZ("mz", "2026-10-01", "2026-10-31")]))
        self.assertEqual([(x["id"], x["kalan"]) for x in r["raporlar"]["k"]], [("S1", 0), ("S2", 250000)])
        self.assertEqual(r["raporlar"]["mz"]["satirlar"]["128|C1"]["bakiye"], 250000)

    # ---- kâhin bakımı 2 (beklenenler model değiştirilmeden ÖNCE elle yazıldı; README R1…R21)
    def test_R1_sonradan_dogan_borc_dagitimi_degistirmez(self):
        # karar (1) + EK-2 §4 (2): 01.04'teki bağsız ödeme o gün açık tek borç F1'i (vade 30.06) kapatır; sonra (10.05) gelen vadesiz
        # Borç Yaz ödemeyi kendine çekmez → F1 kapalı kalır, BY 10000 açık (eski dağıtım değişmez)
        ols = [o("satis_faturasi", "2026-03-01", id="F1", cari="C1", M=10000, vade="2026-06-30"),
               o("tahsilat", "2026-04-01", cari="C1", yol="nakit", tutar=10000)]
        r0 = M.kos(senaryo(ols + [E.R("ak", "acik_kalemler", cari="C1", tarih="2026-05-31")]))
        r1 = M.kos(senaryo(ols + [o("borc_yaz", "2026-05-10", id="BY", cari="C1", tutar=10000, aciklama="Fark"),
                                  E.R("ak", "acik_kalemler", cari="C1", tarih="2026-05-31"),
                                  E.R("g", "gecikmis", cari="C1", tarih="2026-05-31")]))
        self.assertEqual(r0["raporlar"]["ak"], [])
        self.assertEqual(r1["raporlar"]["ak"], [{"k": "borc:BY", "tur": "borc_yaz", "kalan": 10000, "vade": "2026-05-10", "tarih": "2026-05-10"}])
        self.assertEqual(r1["raporlar"]["g"]["gecikmis"], 10000)

    def test_N06_691_692ye_kapanir(self):
        # EK-2 40 / kitap N-06: 691 690'a değil 692'ye kapanır (692 = 690 − 691); 691 verisi elle (KG-13 A'da program yazmaz)
        m = M.Model(senaryo([o("satis_faturasi", "2026-05-01", cari="C1", M=5000)]))
        m.kos()
        m.canli.fis_ekle("2026-12-31", 1, "vergi_karsiligi", [M.Bo("691", 1000), M.Al("370", 1000)])
        m.devir({"K": "2026-12-31"})
        a = m.arsivler[0]
        bal = a.bakiyeler("2026-12-31")
        self.assertEqual([bal.get((h, None), 0) for h in ("690", "691", "692", "590")], [0, 0, 0, -4000])
        n4 = next(f for f in a.fisler if f.ek.get("adim") == "N-04")
        self.assertNotIn("691", [s["h"] for s in n4.satirlar])
        n6 = next(f for f in a.fisler if f.ek.get("adim") == "N-06")
        self.assertEqual(sorted((s["h"], s["b"] - s["a"]) for s in n6.satirlar), [("690", 5000), ("691", -1000), ("692", -5000), ("692", 1000)])
        self.assertEqual(m.devirler[0]["kapanis"]["sonuc"], 4000)
        self.assertTrue(M.tumu_tuttu(m.devirler[0]["degismezler"]), m.devirler[0]["degismezler"])

    def test_R18_R16_hesap_adlari(self):
        # EK-2 39 / E15: hesap adı "(Geçici)" eksiz; Bilanço satırında "(Geçici)". EK-2 36 / E14: 127 Diğer Ticari Alacaklar, I.C, ters → III.D
        self.assertEqual(M.HESAPLAR["519"][0], "Eşleştirilecek Açılış Bakiyeleri")
        self.assertEqual(M.BILANCO_KALEMLERI["V.G"], "Eşleştirilecek Açılış Bakiyeleri (Geçici)")
        self.assertEqual(M.HESAPLAR["127"], ("Diğer Ticari Alacaklar", "A", "I.C"))
        self.assertEqual(M.TERS["127"], "III.D")

    def test_R14_kayitsiz_supheli_islemi_senaryo_hatasi(self):
        # EK-2 31: Karşılık Ayır / Değersiz Alacak Yaz / Şüpheliden Çıkar kayıt başına; olay dili kaydı taşır, kayıtsız varsayılan yok
        bas = [o("satis_faturasi", "2026-01-10", cari="C1", M=1000), o("supheliye_al", "2026-02-01", id="S1", cari="C1", tutar=800)]
        for x in (o("karsilik_ayir", "2026-02-02", cari="C1", tutar=100), o("degersiz_yaz", "2026-02-02", cari="C1"),
                  o("supheliden_cikar", "2026-02-02", cari="C1")):
            with self.assertRaises(AssertionError, msg=x["tur"]):
                M.kos(senaryo(bas + [x, E.MZ("mz", "2026-01-01", "2026-12-31")]))
        r = M.kos(senaryo(bas + [o("karsilik_ayir", "2026-02-02", cari="C1", tutar=100, kayit="S1"),
                                 o("degersiz_yaz", "2026-02-03", cari="C1", kayit="YOK")]))
        self.assertEqual([x["kod"] for x in r["redler"]], ["SUPHELI_YOK"])

    # ---- kâhin bakımı 4 (beklenenler model değiştirilmeden ÖNCE elle yazıldı; README Y1…Y23)
    def test_S18_avans_evrak_tamami_ayri_borc(self):
        # S18 A (README Y10; bakım 3'ün test_S11_avans_kahin_susar'ının YERİNE): çek kilitli dönemde alındı ama o gün açık borç yoktu (L'de 10000 avans);
        # kilitten sonra F1'i kapattı; karşılıksız kilitten sonra → çekin TAMAMI ayrı borç (vade 10.01), F1 kapalı kalır; kâhin SUSMAZ.
        # Eski beklenti: kahin_susuyor [("S11_AVANS", 10000)] (iki okuma, kural sayılmıyordu).
        r = M.kos(senaryo([o("tahsilat", "2026-11-10", id="P1", cari="C1", yol="cek", evrak="CK1", tutar=10000),
                           o("donem_kilitle", tarih="2026-12-31"),
                           o("satis_faturasi", "2027-01-05", id="F1", cari="C1", M=10000, K=0, vade="2027-03-31"),
                           o("evrak_karsiliksiz", "2027-01-10", id="KS1", evrak="CK1"),
                           E.R("g", "gecikmis", cari="C1", tarih="2027-01-11"), E.R("ak", "acik_kalemler", cari="C1", tarih="2027-01-11")]))
        self.assertNotIn("kahin_susuyor", r["raporlar"]["g"])
        self.assertEqual(r["raporlar"]["g"]["gecikmis"], 10000)
        self.assertEqual([(a["k"], a["kalan"], a["vade"]) for a in r["raporlar"]["ak"]], [("karsiliksiz:KS1", 10000, "2027-01-10")])

    def test_S25_a_kismi_once_supheli(self):
        # S25 (a) A (kâhin bakımı 5, README Z5; bakım 4'ün test_S14_kismi_kahin_susar'ının YERİNE — eski beklenti: kahin_susuyor [("S14_KISMI", 6000)], iki okuma):
        # F5 kısmen aktarıldı (5000 128'de, 5000 120'de), bağlı çek 6000 < 10000 → ÖNCE şüpheli kısım: A 128 5000 (SB), kalan A 120 1000; F5'in 120 kısmı 4000 açık
        # (vade 15.04). 128 = 15000 − 5000 = 10000 (F4); 120 = 20000 − 15000 − 1000 = 4000; 01.06'da gecikmiş 4000, şüpheli 10000; kâhin SUSMAZ, red yok
        r = M.kos(senaryo([o("satis_faturasi", "2026-03-01", id="F4", cari="C3", M=10000, K=0, vade="2026-03-31"),
                           o("satis_faturasi", "2026-03-02", id="F5", cari="C3", M=10000, K=0, vade="2026-04-15"),
                           o("supheliye_al", "2026-05-01", id="SB", cari="C3", tutar=15000),
                           o("tahsilat", "2026-05-20", id="P3", cari="C3", yol="cek", evrak="CK3", tutar=6000, fatura="F5"),
                           E.R("g", "gecikmis", cari="C3", tarih="2026-06-01"), E.R("ak", "acik_kalemler", cari="C3", tarih="2026-06-01"),
                           E.MZ("mz", "2026-01-01", "2026-06-30")]))
        g = r["raporlar"]["g"]
        self.assertNotIn("kahin_susuyor", g)
        self.assertEqual((g["gecikmis"], g["supheli"]), (4000, 10000))
        self.assertEqual(r["raporlar"]["ak"], [{"k": "fatura:F5", "tur": "fatura", "kalan": 4000, "vade": "2026-04-15", "tarih": "2026-03-02"}])
        mz = r["raporlar"]["mz"]["satirlar"]
        self.assertEqual((mz["120|C3"]["bakiye"], mz["128|C3"]["bakiye"]), (4000, 10000))
        self.assertEqual(r["redler"], [])

    # ---- kâhin bakımı 6 (beklenenler model değiştirilmeden ÖNCE elle yazıldı; README X1…X13)
    def test_S39_kart_iade_s25_ile_ayni(self):
        # S39 A (README X1–X6; bakım 5'in test_S25_kart_kahin_susar'ının YERİNE — eski beklenti: açık şüpheli kaydında faturaya bağlı Kredi Kartına İade senaryo
        # hatası, kâhin susar): F4 10000'in tamamı şüpheliye aktarıldı (SB); faturaya bağlı kart iadesi 1000 → S25 / S14 ile aynı: A 128 1000 (SB 10000 → 9000),
        # faturanın 120'de kısmı yok; madde B 309.KK1 1000 / A 128 1000; red yok. S39 B (120 + sınır) olsaydı normal 1000 > 120 bakiyesi 0 → SUPHELI_NORMAL_ASIM
        # bakım 13 (A7 s78, P1-b; README Ü18): Kredi Kartına İade yalnız caride kartla Ödeme varsa → önceden kart ödemesi 100 + aynı gün havale tahsilatı 100 (309.KK1 −100)
        bas = [o("odeme", "2026-01-05", cari="C3", yol="kart", kart="KK1", tutar=100), o("tahsilat", "2026-01-05", cari="C3", yol="havale", banka="B1", tutar=100),
               o("satis_faturasi", "2026-03-01", id="F4", cari="C3", M=10000, K=0, vade="2026-03-31")]
        r = M.kos(senaryo(bas + [o("supheliye_al", "2026-05-01", id="SB", cari="C3", tutar=10000),
                                 o("tahsilat", "2026-05-10", id="KI", cari="C3", yol="kart", kart="KK1", tutar=1000, fatura="F4"),
                                 E.R("sk", "supheli_kayitlari", cari="C3"), E.R("yev", "yevmiye", bas="2026-05-10", son="2026-05-10"),
                                 E.MZ("mz", "2026-01-01", "2026-06-30")]))
        mz = r["raporlar"]["mz"]["satirlar"]
        self.assertEqual(r["redler"], [])
        self.assertEqual((mz["128|C3"]["bakiye"], mz.get("120|C3", {}).get("bakiye", 0), mz["309.KK1"]["bakiye"]), (9000, 0, 900))
        self.assertEqual(r["raporlar"]["sk"][0]["kalan"], 9000)
        self.assertEqual([satirlar(m) for m in r["raporlar"]["yev"]], [{"309.KK1": 1000, "128|C3": -1000}])
        # açık şüpheli kaydı yoksa bağlı kart iadesi 120'de (plan §3.11b/2 (b); DEĞİŞMEDİ)
        r = M.kos(senaryo(bas + [o("tahsilat", "2026-05-10", cari="C3", yol="kart", kart="KK1", tutar=1000, fatura="F4"),
                                 E.MZ("mz", "2026-01-01", "2026-06-30")]))
        self.assertEqual((r["redler"], r["raporlar"]["mz"]["satirlar"]["120|C3"]["bakiye"]), ([], 9000))
        # bağsız kart iadesi şüpheli caride K3 genel kuralıyla önce 128 (EK-2 Soru 31 (b); DEĞİŞMEDİ)
        r = M.kos(senaryo(bas + [o("supheliye_al", "2026-05-01", id="SB", cari="C3", tutar=6000),
                                 o("tahsilat", "2026-05-10", cari="C3", yol="kart", kart="KK1", tutar=1000),
                                 E.MZ("mz", "2026-01-01", "2026-06-30")]))
        mz = r["raporlar"]["mz"]["satirlar"]
        self.assertEqual((r["redler"], mz["128|C3"]["bakiye"], mz["120|C3"]["bakiye"]), ([], 5000, 4000))

    # ---- kâhin bakımı 7 (beklenenler model değiştirilmeden ÖNCE elle yazıldı; README V1…V10)
    def test_S40_S44_S45_kapsam_ve_susma(self):
        # Bakım 6'nın test_S40_kapsam_disi_kahin_susar'ının YERİNE (G3) — eski beklenti: PY {"fatura": "F1"} ve PY {"normal_cari": True} senaryo hatası (X11 (a)),
        # bağlı PB'nin {"cari": "C3"}'ü senaryo hatası (X11 (b)). Yeni: S44 A (README V1–V3) bağ / Normal Cari düzeltmesi KABUL; S45 A (V5) bağlı kaydın carisi
        # BAG_KALDIRILMALI ile RED; aynı cari kabul; S40 bölümleri (cari, açıklama, tutar + açıklama, tarih red) AYNEN. Kâhinin hâlâ sustuğu (senaryo hatası):
        # X11 (a)'nın kalanı (banka), V7 (aynı düzeltmede bağ + cari; KULLANICIYA SORULMALI 1), X11 (c) / V10 (carisiz Kasa kaydına cari ya da bağ), V3 (c) (hedef
        # kayıttan SONRA tarihli — KULLANICIYA SORULMALI 2; başka carinin faturası / kartı), V3 (e) (formdaki peşin), V3 (d) (SINIR aşımı — KULLANICIYA SORULMALI 3)
        # S40 bölümü (bakım 6'nın kabul ve tarih reddi beklentileri; AYNEN, eski veriyle)
        bas_eski = [o("satis_faturasi", "2026-01-20", id="F1", cari="C1", M=1000, K=0),
                    o("kasa_acilis", "2026-02-01", id="KA", tutar=10000, yedekten=True),
                    o("kasa_giris", "2026-01-24", id="KY", tutar=200, yedekten=True),
                    o("tahsilat", "2026-01-25", id="PY", cari="C1", yol="nakit", tutar=500, yedekten=True),
                    o("tahsilat", "2026-01-26", id="PB", cari="C1", yol="nakit", tutar=300, fatura="F1", yedekten=True)]
        r = M.kos(senaryo(bas_eski + [o("duzenle", kaynak="PY", degisiklik={"cari": "C3"}),
                                      o("duzenle", kaynak="KY", degisiklik={"aciklama": "sayım farkı"}),
                                      o("duzenle", kaynak="PB", degisiklik={"tutar": 400, "aciklama": "düzeltme"}),
                                      E.R("mu", "mutabakat_uyarilari", tarih="2026-02-28"), E.MZ("mz", "2026-01-01", "2026-02-28")]))
        # Kasa = 10000 + 200 + 500 + 400; 120|C1 = 1000 − 400 (PB, F1'e bağlı); 120|C3 = −500 (PY'nin carisi C3 oldu, C3'te açık borç yok → alacaklı); uyarı sürer
        s = r["raporlar"]["mz"]["satirlar"]
        self.assertEqual(r["redler"], [])
        self.assertEqual((s["100"]["bakiye"], s["120|C1"]["bakiye"], s["120|C3"]["bakiye"]), (11100, 600, -500))
        self.assertEqual([u["kaynak"] for u in r["raporlar"]["mu"]], ["KY", "PY", "PB"])
        self.assertTrue(M.tumu_tuttu(r["degismezler"]), r["degismezler"])
        bas = [o("satis_faturasi", "2026-01-20", id="F1", cari="C1", M=1000, K=0),
               o("satis_faturasi", "2026-01-21", id="F3", cari="C3", M=500, K=0),
               o("satis_faturasi", "2026-01-22", id="F5", cari="C1", M=400, K=0),
               o("taksit_karti", "2026-01-23", id="TK3", cari="C3", kaynak="yeni_borc", toplam=100, taksitler=[{"vade": "2026-02-23", "tutar": 100}]),
               o("kasa_acilis", "2026-02-01", id="KA", tutar=10000, yedekten=True),
               o("kasa_giris", "2026-01-24", id="KY", tutar=200, yedekten=True),
               o("tahsilat", "2026-01-22", id="PP", cari="C1", yol="nakit", tutar=400, fatura="F5", fatura_odemesi=True, yedekten=True),
               o("tahsilat", "2026-01-25", id="PY", cari="C1", yol="nakit", tutar=500, yedekten=True),
               o("tahsilat", "2026-01-26", id="PB", cari="C1", yol="nakit", tutar=300, fatura="F1", yedekten=True),
               o("satis_faturasi", "2026-01-28", id="F9", cari="C1", M=700, K=0),                  # kayıtlardan SONRA tarihli
               o("taksit_karti", "2026-01-28", id="TK9", cari="C1", kaynak="yeni_borc", toplam=100, taksitler=[{"vade": "2026-02-28", "tutar": 100}])]
        # kâhin bakımı 8 (G3, README U8): V7 (PB cari + bağ) → S54 KABUL, V3 (c) hedef kayıttan sonra (PY F9 / TK9) → S55 KABUL — aşağıda ayrı;
        # yeni susma örneği: yeni bağ eski carinin başka belgesine (PB cari C3 + F5)
        for kaynak, dg in (("PY", {"banka": "B1"}),                          # X11 (a)'nın kalanı
                           ("PB", {"cari": "C3", "fatura": "F5"}),           # V3 (c): yeni bağ başka (eski) carinin belgesine
                           ("KY", {"cari": "C1"}),                           # X11 (c)
                           ("KY", {"fatura": "F1"}),                         # V10: carisiz kayda bağ
                           ("PY", {"fatura": "F3"}),                         # V3 (c): başka carinin faturası
                           ("PY", {"taksit_karti": "TK3"})):                 # V3 (c): başka carinin kartı
            with self.assertRaises(AssertionError, msg=f"{kaynak} {dg}"):
                M.kos(senaryo(bas + [o("duzenle", kaynak=kaynak, degisiklik=dg)]))
        # kâhin bakımı 10 (G3, README L1): PP {"cari": "C3"} bakım 7–9'da V3 (e) senaryo hatasıydı → S80 A: FATURA_DUZENLENMELI ile RED (tamamı; Kasa ve 120 değişmez)
        # kâhin bakımı 11 (G3, README Ö4, Ö5): PP {"fatura": None} bakım 7–10'da V3 (e) senaryo hatasıydı (bakım 10 KS 2) → S84 A: FATURA_DUZENLENMELI ile RED (tamamı)
        for dg in ({"cari": "C3"}, {"fatura": None}, {"fatura": "F1"}):
            r = M.kos(senaryo(bas + [o("duzenle", kaynak="PP", degisiklik=dg), E.MZ("mz", "2026-01-01", "2026-02-28")]))
            self.assertEqual([x["kod"] for x in r["redler"]], ["FATURA_DUZENLENMELI"], dg)
            # 120|C1 = 1000 + 400 + 700 + 100 − 400 − 500 − 300 = 1000 (PP C1'de, F5'e bağlı kaldı); 120|C3 = 500 + 100 = 600
            self.assertEqual((r["raporlar"]["mz"]["satirlar"]["120|C1"]["bakiye"], r["raporlar"]["mz"]["satirlar"]["120|C3"]["bakiye"]), (1000, 600), dg)
        # S44 kabul + S45 red + aynı cari kabul
        r = M.kos(senaryo(bas + [o("duzenle", kaynak="PY", degisiklik={"fatura": "F1"}),
                                 o("duzenle", kaynak="PY", degisiklik={"normal_cari": True}),     # şüpheli kaydı yok → kabul, sonuç değişmez
                                 o("duzenle", kaynak="PB", degisiklik={"cari": "C3"}),            # S45: BAG_KALDIRILMALI
                                 o("duzenle", kaynak="PB", degisiklik={"cari": "C1"}),            # aynı cari → kabul
                                 E.R("mu", "mutabakat_uyarilari", tarih="2026-02-28"), E.MZ("mz", "2026-01-01", "2026-02-28"),
                                 E.R("ak", "acik_kalemler", cari="C1", tarih="2026-03-01")]))
        # Kasa = 10000 + 200 + 400 + 500 + 300; 120|C1 = 1000 + 400 + 700 + 100 − 400 − 500 − 300 = 1000; 120|C3 = 500 + 100; F1 = 1000 − PY 500 − PB 300 = 200 açık
        s = r["raporlar"]["mz"]["satirlar"]
        self.assertEqual([x["kod"] for x in r["redler"]], ["BAG_KALDIRILMALI"])
        self.assertEqual((s["100"]["bakiye"], s["120|C1"]["bakiye"], s["120|C3"]["bakiye"]), (11400, 1000, 600))
        self.assertEqual([u["kaynak"] for u in r["raporlar"]["mu"]], ["PP", "KY", "PY", "PB"])
        self.assertEqual(r["raporlar"]["ak"][0], {"k": "fatura:F1", "tur": "fatura", "kalan": 200, "vade": "2026-01-20", "tarih": "2026-01-20"})
        self.assertTrue(M.tumu_tuttu(r["degismezler"]), r["degismezler"])
        # bağsız kayıtta cari + yeni carinin faturasına bağ AYNI düzeltmede → kabul (S40 + S44; X10 ilkesi): PY C3'e, F3'e bağlı → F3 kapanır, açık yalnız TK3 taksiti
        r = M.kos(senaryo(bas + [o("duzenle", kaynak="PY", degisiklik={"cari": "C3", "fatura": "F3"}), E.MZ("mz", "2026-01-01", "2026-02-28"),
                                 E.R("ak", "acik_kalemler", cari="C3", tarih="2026-03-01")]))
        s = r["raporlar"]["mz"]["satirlar"]
        self.assertEqual(r["redler"], [])
        self.assertEqual((s["120|C1"]["bakiye"], s["120|C3"]["bakiye"]), (1500, 100))
        self.assertEqual(r["raporlar"]["ak"], [{"k": "kart:TK3", "tur": "taksit", "kalan": 100, "vade": "2026-02-23", "tarih": "2026-01-23"}])
        # tarih açılıştan önceki başka bir güne değişirse düzeltmenin TAMAMI T12 ile red (S40 açıklama aynen; S44 bağ da)
        for dg in ({"aciklama": "x", "tarih": "2026-01-27"}, {"fatura": "F1", "tarih": "2026-01-27"}):
            r = M.kos(senaryo(bas + [o("duzenle", kaynak="PY", degisiklik=dg)]))
            self.assertEqual([x["kod"] for x in r["redler"]], ["KASA_ACILIS_ONCE"], dg)
        # açılıştan sonraya alınan bağ düzeltmesi genel kural: kabul, PY uyarıdan çıkar (Z9 / X10 aynen)
        r = M.kos(senaryo(bas + [o("duzenle", kaynak="PY", degisiklik={"fatura": "F9", "tarih": "2026-02-05"}),
                                 E.R("mu", "mutabakat_uyarilari", tarih="2026-02-28")]))
        self.assertEqual((r["redler"], [u["kaynak"] for u in r["raporlar"]["mu"]]), ([], ["PP", "KY", "PB"]))
        # kâhin bakımı 8 — S54 A (README U1, U2): bağlı PB'nin AYNI düzeltmede carisi + bağı → KABUL (bakım 7'de V7 senaryo hatası). Bağ kaldırıldı ya da yeni
        # carinin faturasına: PB 300 C3'te F3'ü kapatır (bağsız da S2 ile F3) → C3 açık F3 200 + TK3 100; 120|C1 = 1000 + 400 + 700 + 100 − 400 − 500 = 1300, 120|C3 = 300
        for dg in ({"cari": "C3", "fatura": None}, {"cari": "C3", "fatura": "F3"}):
            r = M.kos(senaryo(bas + [o("duzenle", kaynak="PB", degisiklik=dg), E.MZ("mz", "2026-01-01", "2026-02-28"),
                                     E.R("ak", "acik_kalemler", cari="C3", tarih="2026-03-01")]))
            s = r["raporlar"]["mz"]["satirlar"]
            self.assertEqual(r["redler"], [], dg)
            self.assertEqual((s["120|C1"]["bakiye"], s["120|C3"]["bakiye"]), (1300, 300), dg)
            self.assertEqual(r["raporlar"]["ak"], [{"k": "fatura:F3", "tur": "fatura", "kalan": 200, "vade": "2026-01-21", "tarih": "2026-01-21"},
                                                   {"k": "kart:TK3", "tur": "taksit", "kalan": 100, "vade": "2026-02-23", "tarih": "2026-01-23"}], dg)
            self.assertTrue(M.tumu_tuttu(r["degismezler"]), r["degismezler"])
        # S55 A (README U3): hedef kayıttan SONRA (F9 28.01 > PY 25.01) → bağ hedefin doğduğu gün; PY F1'e gitmez → F1 1000 − PB 300 = 700, F9 700 − 500 = 200
        r = M.kos(senaryo(bas + [o("duzenle", kaynak="PY", degisiklik={"fatura": "F9"}), E.R("ak", "acik_kalemler", cari="C1", tarih="2026-03-01")]))
        self.assertEqual(r["redler"], [])
        self.assertEqual([(a["k"], a["kalan"]) for a in r["raporlar"]["ak"]], [("fatura:F1", 700), ("fatura:F9", 200), ("kart:TK9", 100)])
        self.assertTrue(M.tumu_tuttu(r["degismezler"]), r["degismezler"])
        # S55 A: kart TK9 (28.01) kayıttan sonra açılmış; tutar 100'e düzeltilir (S26) → PY TK9'un taksitini kapatır; F1 700, F9 700 açık
        r = M.kos(senaryo(bas + [o("duzenle", kaynak="PY", degisiklik={"taksit_karti": "TK9", "tutar": 100}),
                                 E.R("ak", "acik_kalemler", cari="C1", tarih="2026-03-01"), E.MZ("mz", "2026-01-01", "2026-02-28")]))
        self.assertEqual(r["redler"], [])
        self.assertEqual([(a["k"], a["kalan"]) for a in r["raporlar"]["ak"]], [("fatura:F1", 700), ("fatura:F9", 700)])
        self.assertEqual((r["raporlar"]["mz"]["satirlar"]["120|C1"]["bakiye"], r["raporlar"]["mz"]["satirlar"]["100"]["bakiye"]), (1400, 11000))
        self.assertTrue(M.tumu_tuttu(r["degismezler"]), r["degismezler"])
        # V3 (d) SINIR: F4 10000, SA 9000 → 120 bakiyesi 1000; PN 3000 128'den. Normal Cari ile 3000 > 1000 → bakım 8 S56 A (README U5): SUPHELI_NORMAL_ASIM ile
        # RED (bakım 7'de kâhin susuyordu — KULLANICIYA SORULMALI 3); tutar 1000'e düzeltilip Normal Cari seçilirse 1000 = 1000 → kabul (sınır "aşamaz"): 120|C3 0, 128|C3 9000, Kasa 11000
        bas2 = [o("satis_faturasi", "2026-01-02", id="F4", cari="C3", M=10000, K=0),
                o("supheliye_al", "2026-01-05", id="SA", cari="C3", tutar=9000),
                o("kasa_acilis", "2026-01-15", id="KA", tutar=10000),
                o("tahsilat", "2026-01-10", id="PN", cari="C3", yol="nakit", tutar=3000, yedekten=True)]
        r = M.kos(senaryo(bas2 + [o("duzenle", kaynak="PN", degisiklik={"normal_cari": True}), E.MZ("mz", "2026-01-01", "2026-01-31")]))
        self.assertEqual([x["kod"] for x in r["redler"]], ["SUPHELI_NORMAL_ASIM"])
        self.assertEqual(r["raporlar"]["mz"]["satirlar"]["128|C3"]["bakiye"], 6000)
        r = M.kos(senaryo(bas2 + [o("duzenle", kaynak="PN", degisiklik={"normal_cari": True, "tutar": 1000}), E.MZ("mz", "2026-01-01", "2026-01-31")]))
        s = r["raporlar"]["mz"]["satirlar"]
        self.assertEqual(r["redler"], [])
        self.assertEqual((s.get("120|C3", {}).get("bakiye", 0), s["128|C3"]["bakiye"], s["100"]["bakiye"]), (0, 9000, 11000))

    def test_S79_olagan_kayit_bag_cari(self):
        # kâhin bakımı 9 (README P5–P7; G3: bakım 8'in test_S57_olagan_kayit_susma'sının YERİNE — orada PB {C3, F3} ve PB {C3, null} senaryo hatasıydı,
        # S79 A ile KABUL). Bağ değişmeden cari → S57 red aynen. Susar (senaryo hatası): yeni bağ yeni carinin etkin belgesi / kartı değil (P7 a), ödemede
        # taksit kartı (P7 b); bakım 10'a kadar ayrıca formdaki peşin (P7 c; U7 (b)) ve yeni carinin açık şüpheli kaydıyla S56 sınırı aşılıyor (P7 d) — artık red (aşağıda)
        bas = [o("satis_faturasi", "2026-01-05", id="F1", cari="C1", M=1000, K=0), o("satis_faturasi", "2026-01-05", id="F2", cari="C1", M=300, K=0),
               o("satis_faturasi", "2026-01-06", id="F3", cari="C3", M=500, K=0), o("satis_faturasi", "2026-01-06", id="F6", cari="C2", M=1000, K=0),
               o("taksit_karti", "2026-01-07", id="TK1", cari="C1", kaynak="yeni_borc", toplam=300, taksitler=[{"vade": "2026-02-01", "tutar": 300}]),
               o("taksit_karti", "2026-01-07", id="TK3", cari="C3", kaynak="yeni_borc", toplam=400, taksitler=[{"vade": "2026-02-01", "tutar": 400}]),
               o("supheliye_al", "2026-01-08", id="SA", cari="C2", tutar=900),                 # C2: 128 900, 120 100
               o("alis_faturasi", "2026-01-05", id="A1", cari="T1", fatura_turu="gider", gider_turu="genel", M=1000, K=0),
               o("tahsilat", "2026-01-10", id="PB", cari="C1", yol="havale", banka="B1", tutar=400, fatura="F1"),
               o("tahsilat", "2026-01-06", id="PP", cari="C3", yol="havale", banka="B1", tutar=100, fatura="F3", fatura_odemesi=True),
               o("odeme", "2026-01-10", id="OA", cari="T1", yol="havale", banka="B1", tutar=400, fatura="A1")]

        def kos(kaynak, dg):
            return M.kos(senaryo(bas + [o("duzenle", kaynak=kaynak, degisiklik=dg)]))

        for kaynak, dg in (("PB", {"cari": "C3", "fatura": "F3"}), ("PB", {"cari": "C3", "fatura": None}),
                           ("PB", {"cari": "C3", "fatura": None, "taksit_karti": "TK3"}), ("PB", {"cari": "C3", "fatura": "F3", "tutar": 300}),
                           ("PB", {"cari": "C3", "fatura": "F3", "tarih": "2026-01-12"}), ("OA", {"cari": "T2", "fatura": None}),
                           ("PB", {"cari": "C2", "fatura": None}), ("PB", {"cari": "C2", "fatura": "F6"})):   # son ikisi: sınır aşılmıyor (K3 / S25 (a) 128'den)
            self.assertEqual([x["kod"] for x in kos(kaynak, dg)["redler"]], [], f"{kaynak} {dg}")
        for dg in ({"cari": "C3"}, {"cari": "C3", "fatura": "F1"}, {"cari": "C3", "tutar": 300}):
            self.assertEqual([x["kod"] for x in kos("PB", dg)["redler"]], ["BAG_KALDIRILMALI"], dg)
        for kaynak, dg in (("PB", {"cari": "C3", "fatura": "F2"}), ("PB", {"cari": "C3", "fatura": "F6"}),
                           ("PB", {"cari": "C3", "fatura": None, "taksit_karti": "TK1"}), ("OA", {"cari": "T2", "fatura": None, "taksit_karti": "TK3"})):
            with self.assertRaises(AssertionError, msg=f"{kaynak} {dg}"):
                kos(kaynak, dg)
        # kâhin bakımı 10 (G3, README L1, L2, L5, L6): bakım 9'da senaryo hatası olan P7 (c) PP (formdaki peşin) → S80 A: FATURA_DUZENLENMELI; P7 (d) PB → C2 Normal
        # Cari (400 > C2'nin 120 bakiyesi 100) → S81 A: SUPHELI_NORMAL_ASIM
        for kaynak, dg, kod in (("PP", {"cari": "C1"}, "FATURA_DUZENLENMELI"), ("PP", {"cari": "C1", "fatura": "F1"}, "FATURA_DUZENLENMELI"),
                                ("PB", {"cari": "C2", "fatura": None, "normal_cari": True}, "SUPHELI_NORMAL_ASIM")):
            self.assertEqual([x["kod"] for x in kos(kaynak, dg)["redler"]], [kod], f"{kaynak} {dg}")

    def test_S79_S54_ile_ayni(self):
        # kâhin bakımı 9 (README P8): aynı düzeltme olağan kayıtta (S79) ve geri yüklenmiş, Kasa açılışından önce tarihli kayıtta (S54) aynı cari / kuyruk /
        # kart / hatırlatma / mizan sonucunu verir; fark yalnız Mutabakat Testi uyarısı
        def kur(olagan):
            ek = {} if olagan else {"yedekten": True}
            return senaryo([
                o("satis_faturasi", "2026-01-05", id="F1", cari="C1", M=1000, K=0, vade="2026-01-31"),
                o("satis_faturasi", "2026-01-06", id="F3", cari="C3", M=600, K=0, vade="2026-01-20"),
                o("satis_faturasi", "2026-01-06", id="F5", cari="C3", M=500, K=0, vade="2026-02-28"),
                o("taksit_karti", "2026-01-07", id="TK3", cari="C3", kaynak="yeni_borc", toplam=400, taksitler=[{"vade": "2026-02-01", "tutar": 400}]),
                o("kasa_acilis", "2026-01-01" if olagan else "2026-01-15", id="KA", tutar=1000),
                o("tahsilat", "2026-01-10", id="PA", cari="C1", yol="nakit", tutar=300, fatura="F1", **ek),
                o("tahsilat", "2026-01-11", id="PB", cari="C1", yol="nakit", tutar=200, fatura="F1", **ek),
                o("tahsilat", "2026-01-12", id="PC", cari="C1", yol="nakit", tutar=100, fatura="F1", **ek),
                o("duzenle", kaynak="PA", degisiklik={"cari": "C3", "fatura": "F5", "tutar": 250}),
                o("duzenle", kaynak="PB", degisiklik={"cari": "C3", "fatura": None, "taksit_karti": "TK3"}),
                o("duzenle", kaynak="PC", degisiklik={"cari": "C2", "fatura": None}),
                E.MZ("mz", "2026-01-01", "2026-01-31"), E.R("hat", "hatirlatma", tarih="2026-02-02"), E.R("mu", "mutabakat_uyarilari", tarih="2026-01-31"),
            ] + [E.R(f"{r}-{c}", r, cari=c, tarih="2026-02-02") for r in ("gecikmis", "acik_kalemler", "kartlar") for c in ("C1", "C2", "C3")])
        r1, r2 = M.kos(kur(True)), M.kos(kur(False))
        self.assertEqual((r1["redler"], r2["redler"]), ([], []))
        self.assertEqual(r1["raporlar"]["mu"], [])
        self.assertEqual(len(r2["raporlar"]["mu"]), 3)
        self.assertEqual(r1["raporlar"]["gecikmis-C3"]["gecikmis"], 800)   # F3 600 (PA'nın bağı F5'e) + taksit 400 − 200 (PB); F5 vadesi 28.02
        for ad in r1["raporlar"]:
            if ad != "mu":
                self.assertEqual(r1["raporlar"][ad], r2["raporlar"][ad], ad)

    # ---------------------------------------------------------------------------------------- kâhin bakımı 10 (README L1–L10; beklenenler model değiştirilmeden ÖNCE)
    def test_S80_formdaki_pesin_cari(self):
        # S80 A (README L1–L4): formdaki peşin tahsilatın carisi düzeltilemez → FATURA_DUZENLENMELI, düzeltmenin TAMAMI (olağan ve geri yüklenmiş açılış öncesi kayıtta);
        # kilit ve T12 / B11 önce (L2); carisi aynı peşinin tutarı / açıklaması kabul (L3); alış faturası formundaki peşin ÖDEME kâhinde susar (L4, KS 1)
        bas = [o("satis_faturasi", "2026-01-05", id="F1", cari="C1", M=1000, K=0, vade="2026-01-31"),
               o("tahsilat", "2026-01-05", id="P1", cari="C1", yol="havale", banka="B1", tutar=300, fatura="F1", fatura_odemesi=True),
               o("satis_faturasi", "2026-01-06", id="F3", cari="C3", M=500, K=0),
               o("alis_faturasi", "2026-01-05", id="A1", cari="T1", fatura_turu="gider", gider_turu="genel", M=1000, K=0),
               o("alis_faturasi", "2026-01-06", id="A3", cari="T2", fatura_turu="gider", gider_turu="genel", M=800, K=0),
               o("odeme", "2026-01-05", id="O1", cari="T1", yol="havale", banka="B1", tutar=200, fatura="A1", fatura_odemesi=True)]

        def kos(dg, kaynak="P1", ek=(), b=bas):
            r = M.kos(senaryo(b + list(ek) + [o("duzenle", kaynak=kaynak, degisiklik=dg), E.MZ("mz", "2026-01-01", "2026-01-31"),
                                              E.R("mu", "mutabakat_uyarilari", tarih="2026-01-31")]))
            s = r["raporlar"]["mz"]["satirlar"]
            return [x["kod"] for x in r["redler"]], {h: s[h]["bakiye"] for h in s if h in ("100", "102.B1", "120|C1", "120|C3")}, r
        # olağan: red, kayıt değişmez — 120|C1 = 1000 − 300; 120|C3 500; 102.B1 = 300 − 200
        for dg in ({"cari": "C3"}, {"cari": "C3", "tutar": 250}, {"cari": "C3", "fatura": "F3"}, {"cari": "C3", "fatura": None},
                   {"cari": "C3", "aciklama": "x"}, {"cari": "C3", "tarih": "2026-01-09"}):
            kodlar, s, r = kos(dg)
            self.assertEqual((kodlar, s), (["FATURA_DUZENLENMELI"], {"102.B1": 100, "120|C1": 700, "120|C3": 500}), dg)
            self.assertTrue(M.tumu_tuttu(r["degismezler"]), r["degismezler"])
        self.assertEqual(kos({"cari": "C3"}, ek=[o("donem_kilitle", tarih="2026-01-07")])[0], ["KILITLI_DONEM"])   # kilit önce
        # bugünkü kural: tutar + açıklama kabul (F1 650 açık, 102.B1 150); aynı cari kabul
        self.assertEqual(kos({"tutar": 350, "aciklama": "Peşin"})[:2], ([], {"102.B1": 150, "120|C1": 650, "120|C3": 500}))
        self.assertEqual(kos({"cari": "C1", "aciklama": "Aynı cari"})[:2], ([], {"102.B1": 100, "120|C1": 700, "120|C3": 500}))
        # L4: alış faturası formundaki peşin ödeme — bakım 10'da karar metninde yoktu, kâhin susuyordu (senaryo hatası). Kâhin bakımı 11 (G3, README Ö1, Ö2): S83 A →
        # FATURA_DUZENLENMELI ile RED, düzeltmenin tamamı (102.B1 ve cariler değişmez)
        for dg in ({"cari": "T2"}, {"cari": "T2", "fatura": "A3"}, {"cari": "T2", "fatura": None}):
            kodlar, s, r = kos(dg, "O1")
            self.assertEqual((kodlar, s), (["FATURA_DUZENLENMELI"], {"102.B1": 100, "120|C1": 700, "120|C3": 500}), f"O1 {dg}")
        # geri yüklenmiş, Kasa açılışından önce tarihli peşin (S26 / S40 / S44 yolu): red aynı; tarih açılıştan önceki başka güne → T12 önce; açılıştan sonraya → red
        bas2 = [o("satis_faturasi", "2026-01-05", id="F1", cari="C1", M=1000, K=0, vade="2026-01-31"),
                o("kasa_acilis", "2026-01-08", id="KA", tutar=1000),
                o("tahsilat", "2026-01-06", id="P2", cari="C1", yol="nakit", tutar=200, fatura="F1", fatura_odemesi=True, yedekten=True),
                o("satis_faturasi", "2026-01-07", id="F3", cari="C3", M=500, K=0)]
        for dg, kod in (({"cari": "C3"}, "FATURA_DUZENLENMELI"), ({"cari": "C3", "tutar": 250}, "FATURA_DUZENLENMELI"),
                        ({"cari": "C3", "fatura": "F3"}, "FATURA_DUZENLENMELI"), ({"cari": "C3", "tarih": "2026-01-07"}, "KASA_ACILIS_ONCE"),
                        ({"cari": "C3", "tarih": "2026-01-09"}, "FATURA_DUZENLENMELI")):
            kodlar, s, r = kos(dg, "P2", b=bas2)
            self.assertEqual((kodlar, s), ([kod], {"100": 1200, "120|C1": 800, "120|C3": 500}), dg)
            self.assertEqual([u["kaynak"] for u in r["raporlar"]["mu"]], ["P2"], dg)
        kodlar, s, r = kos({"tutar": 250}, "P2", b=bas2)                                         # S26: kabul, uyarı sürer
        self.assertEqual((kodlar, s, [u["kaynak"] for u in r["raporlar"]["mu"]]), ([], {"100": 1250, "120|C1": 750, "120|C3": 500}, ["P2"]))
        # V3 (e): peşinin bağı (bakım 10 KS 2) bakım 10'da senaryo hatasıydı → kâhin bakımı 11 (G3, README Ö4, Ö5): S84 A — FATURA_DUZENLENMELI, kayıt değişmez, uyarı sürer
        kodlar, s, r = kos({"fatura": None}, "P2", b=bas2)
        self.assertEqual((kodlar, s, [u["kaynak"] for u in r["raporlar"]["mu"]]), (["FATURA_DUZENLENMELI"], {"100": 1200, "120|C1": 800, "120|C3": 500}, ["P2"]))

    def test_S81_olagan_duzeltme_siniri(self):
        # S81 A (README L5–L9): olağan tahsilatın düzeltmesi kaydı şüpheli kaydı açık carinin 120'sine (Normal Cari / fatura bağı) alıp 120 bakiyesini aşarsa
        # SUPHELI_NORMAL_ASIM (tamamı); eşitlik kabul; üç yol (S79, bağsız kaydın carisi, aynı carinin seçimi); fatura bağında 128'den düşen sayılmaz; tarih de değişirse
        # sınır YENİ günde (L7); S57 / S80 redleri önce. C2: F6 1000, SA 900 → 120 100, 128 900 (PK 12.01'de 128'den 100 → 800); F8 20.01 → 120 +500
        bas = [o("satis_faturasi", "2026-01-02", id="F6", cari="C2", M=1000, K=0, vade="2026-01-31"),
               o("supheliye_al", "2026-01-03", id="SA", cari="C2", tutar=900),
               o("satis_faturasi", "2026-01-05", id="F1", cari="C1", M=5000, K=0, vade="2026-01-31"),
               o("tahsilat", "2026-01-05", id="PP", cari="C1", yol="havale", banka="B1", tutar=50, fatura="F1", fatura_odemesi=True),
               o("satis_faturasi", "2026-01-20", id="F8", cari="C2", M=500, K=0, vade="2026-02-28"),
               o("tahsilat", "2026-01-10", id="PB", cari="C1", yol="havale", banka="B1", tutar=101, fatura="F1"),
               o("tahsilat", "2026-01-10", id="PE", cari="C1", yol="havale", banka="B1", tutar=100, fatura="F1"),
               o("tahsilat", "2026-01-10", id="PF", cari="C1", yol="havale", banka="B1", tutar=1000, fatura="F1"),
               o("tahsilat", "2026-01-10", id="PN", cari="C1", yol="havale", banka="B1", tutar=101, normal_cari=True),
               o("tahsilat", "2026-01-12", id="PK", cari="C2", yol="havale", banka="B1", tutar=100)]

        def kos(kaynak, dg, son="2026-01-15", ek=()):
            r = M.kos(senaryo(bas + list(ek) + [o("duzenle", kaynak=kaynak, degisiklik=dg), E.MZ("mz", "2026-01-01", son),
                                                E.R("ak", "acik_kalemler", cari="C2", tarih="2026-02-01")]))
            s = r["raporlar"]["mz"]["satirlar"]
            self.assertTrue(M.tumu_tuttu(r["degismezler"]), (kaynak, dg, r["degismezler"]))
            return [x["kod"] for x in r["redler"]], tuple(s.get(h, {}).get("bakiye", 0) for h in ("120|C2", "128|C2")), r
        for kaynak, dg in (("PB", {"cari": "C2", "fatura": None, "normal_cari": True}),                    # (i) S79: 101 > 100
                           ("PB", {"cari": "C2", "fatura": None, "normal_cari": True, "aciklama": "x"}),   # tamamı
                           ("PN", {"cari": "C2"}),                                                       # (ii) bağsız Normal Cari kaydın carisi
                           ("PK", {"normal_cari": True, "tutar": 101})):                                 # (iii) aynı cari (PK hariç 120 100)
            self.assertEqual(kos(kaynak, dg)[:2], (["SUPHELI_NORMAL_ASIM"], (100, 800)), f"{kaynak} {dg}")
        self.assertEqual(kos("PB", {"cari": "C2"})[0], ["BAG_KALDIRILMALI"])                              # S57 önce
        self.assertEqual(kos("PP", {"cari": "C2", "fatura": None, "normal_cari": True})[0], ["FATURA_DUZENLENMELI"])   # S80 önce
        pp2 = [o("tahsilat", "2026-01-05", id="PP2", cari="C1", yol="havale", banka="B1", tutar=150, fatura="F1", fatura_odemesi=True)]
        self.assertEqual(kos("PP2", {"cari": "C2", "fatura": None, "normal_cari": True}, ek=pp2)[0], ["FATURA_DUZENLENMELI"])   # 150 > 100 de olsa S80 önce (L6)
        self.assertEqual(kos("PB", {"cari": "C2", "tutar": 150})[0], ["BAG_KALDIRILMALI"])                # 150 > 100 de olsa S57 önce (L6)
        # kabul: eşitlik (PE 100 = 100; PK kendi 100'ü = 100), fatura bağında 128'den düşen sayılmaz (PB 101 tamamı 128'den), fatura bağında 120'de kapanan = 120 (PF:
        # 900 128'den, 100 120'den), şüpheli kaydı olmayan cari (C3)
        self.assertEqual(kos("PE", {"cari": "C2", "fatura": None, "normal_cari": True})[:2], ([], (0, 800)))
        self.assertEqual(kos("PK", {"normal_cari": True})[:2], ([], (0, 900)))
        self.assertEqual(kos("PB", {"cari": "C2", "fatura": "F6"})[:2], ([], (100, 699)))
        self.assertEqual(kos("PF", {"cari": "C2", "fatura": "F6"}, son="2026-01-11")[:2], ([], (0, 0)))
        self.assertEqual(kos("PB", {"cari": "C3", "fatura": None, "normal_cari": True})[0], [])
        # L7: tarih de değişirse sınır YENİ günde — 21.01'de 120|C2 600 → 101 kabul (eski günde 100 olurdu → red); PB F6'nın 120'deki 100'ünü, F8'den 1'i kapatır
        kodlar, s, r = kos("PB", {"cari": "C2", "fatura": None, "normal_cari": True, "tarih": "2026-01-21"}, son="2026-01-31")
        self.assertEqual((kodlar, s), ([], (499, 800)))
        self.assertEqual(r["raporlar"]["ak"], [{"k": "fatura:F8", "tur": "fatura", "kalan": 499, "vade": "2026-02-28", "tarih": "2026-01-20"}])
        # L7 ters yön: 15.01'de C2'nin Normal Cari tahsilatı PZ 50 → 16.01'de 120|C2 50; PE'yi 16.01'e alan düzeltme 100 > 50 → red (eski günde 100 = 100 kabul olurdu)
        pz = [o("tahsilat", "2026-01-15", id="PZ", cari="C2", yol="havale", banka="B1", tutar=50, normal_cari=True)]
        self.assertEqual(kos("PE", {"cari": "C2", "fatura": None, "normal_cari": True, "tarih": "2026-01-16"}, son="2026-01-16", ek=pz)[:2],
                         (["SUPHELI_NORMAL_ASIM"], (50, 800)))

    def test_S81_S56_ile_ayni(self):
        # kâhin bakımı 10 (README L10): aynı düzeltme olağan kayıtta (S81) ve geri yüklenmiş, Kasa açılışından önce tarihli kayıtta (S54 + S56) aynı red / kabul ve sayılar;
        # fark yalnız Mutabakat Testi uyarısı
        def kur(olagan):
            ek = {} if olagan else {"yedekten": True}
            return senaryo([
                o("satis_faturasi", "2026-01-02", id="F6", cari="C2", M=1000, K=0, vade="2026-01-31"),
                o("supheliye_al", "2026-01-03", id="SA", cari="C2", tutar=900),
                o("satis_faturasi", "2026-01-05", id="F1", cari="C1", M=5000, K=0, vade="2026-01-31"),
                o("kasa_acilis", "2026-01-01" if olagan else "2026-01-15", id="KA", tutar=1000),
                o("tahsilat", "2026-01-10", id="PA", cari="C1", yol="nakit", tutar=101, fatura="F1", **ek),
                o("tahsilat", "2026-01-10", id="PB", cari="C1", yol="nakit", tutar=60, fatura="F1", **ek),
                o("tahsilat", "2026-01-11", id="PC", cari="C1", yol="nakit", tutar=40, fatura="F1", **ek),
                o("duzenle", kaynak="PA", degisiklik={"cari": "C2", "fatura": None, "normal_cari": True}),   # 101 > 100 → red
                o("duzenle", kaynak="PB", degisiklik={"cari": "C2", "fatura": None, "normal_cari": True}),   # 60 ≤ 100 → kabul
                o("duzenle", kaynak="PC", degisiklik={"cari": "C2", "fatura": "F6"}),                         # 40 128'den → kabul
                E.MZ("mz", "2026-01-01", "2026-01-31"), E.R("mu", "mutabakat_uyarilari", tarih="2026-01-31"), E.R("hat", "hatirlatma", tarih="2026-02-02"),
            ] + [E.R(f"{r}-{c}", r, cari=c, tarih="2026-02-02") for r in ("gecikmis", "acik_kalemler") for c in ("C1", "C2")])
        r1, r2 = M.kos(kur(True)), M.kos(kur(False))
        self.assertEqual(([x["kod"] for x in r1["redler"]], [x["kod"] for x in r2["redler"]]), (["SUPHELI_NORMAL_ASIM"], ["SUPHELI_NORMAL_ASIM"]))
        self.assertEqual((r1["raporlar"]["mu"], len(r2["raporlar"]["mu"])), ([], 3))
        s = r1["raporlar"]["mz"]["satirlar"]
        # 120|C2 = 100 − 60; 128|C2 = 900 − 40; 120|C1 = 5000 − 101; Kasa = 1000 + 201
        self.assertEqual(tuple(s[h]["bakiye"] for h in ("120|C2", "128|C2", "120|C1", "100")), (40, 860, 4899, 1201))
        for ad in r1["raporlar"]:
            if ad != "mu":
                self.assertEqual(r1["raporlar"][ad], r2["raporlar"][ad], ad)

    # ---------------------------------------------------------------------------------------- kâhin bakımı 11 (README Ö1–Ö10; beklenenler model değiştirilmeden ÖNCE)
    def test_S83_S84_formdaki_pesin(self):
        # S83 A (README Ö1–Ö3): alış faturası formundaki peşin ödemenin carisi → FATURA_DUZENLENMELI, düzeltmenin TAMAMI; S79 uygulanmaz; kilit ve T12 / B11 önce.
        # S84 A (Ö4, Ö5): formdaki peşinin carisi aynı kalıp bağı (başka fatura / kaldırma) → FATURA_DUZENLENMELI; iki yönde (tahsilat, alış formundaki ödeme) ve iki yolda
        # (olağan, geri yüklenmiş açılış öncesi). Aynı değerin yazılması değişiklik değil. Susar: Ö3 satış iade formundaki ödemenin carisi (KS 1), V3 (f) ödemede taksit
        # kartı; Ö6 yalnız Normal Cari seçimi bugünkü gibi (olağan kabul, geri yüklenmiş açılış öncesi kayıtta susar — KS 2)
        bas = [o("satis_faturasi", "2026-01-05", id="F1", cari="C1", M=1000, K=0, vade="2026-01-31"),
               o("tahsilat", "2026-01-05", id="P1", cari="C1", yol="havale", banka="B1", tutar=300, fatura="F1", fatura_odemesi=True),
               o("satis_faturasi", "2026-01-06", id="F2", cari="C1", M=400, K=0, vade="2026-01-15"),
               o("alis_faturasi", "2026-01-05", id="A1", cari="T1", fatura_turu="gider", gider_turu="genel", M=1000, K=0, vade="2026-01-31"),
               o("alis_faturasi", "2026-01-06", id="A2", cari="T1", fatura_turu="gider", gider_turu="genel", M=600, K=0, vade="2026-01-20"),
               o("alis_faturasi", "2026-01-06", id="A3", cari="T2", fatura_turu="gider", gider_turu="genel", M=800, K=0),
               o("odeme", "2026-01-05", id="O1", cari="T1", yol="havale", banka="B1", tutar=200, fatura="A1", fatura_odemesi=True)]

        def kos(kaynak, dg, ek=(), b=bas):
            r = M.kos(senaryo(b + list(ek) + [o("duzenle", kaynak=kaynak, degisiklik=dg), E.MZ("mz", "2026-01-01", "2026-01-31"),
                                              E.R("ak", "acik_kalemler", cari="C1", tarih="2026-02-01"),
                                              E.R("akt", "acik_kalemler", cari="T1", tarih="2026-02-01")]))
            self.assertTrue(M.tumu_tuttu(r["degismezler"]), (kaynak, dg, r["degismezler"]))
            s = r["raporlar"]["mz"]["satirlar"]
            return ([x["kod"] for x in r["redler"]], {h: s.get(h, {}).get("bakiye", 0) for h in ("100", "102.B1", "120|C1", "320|T1", "320|T2")},
                    [(x["k"], x["kalan"]) for x in r["raporlar"]["ak"]], [(x["k"], x["kalan"]) for x in r["raporlar"]["akt"]])
        # 102.B1 = 300 − 200; 120|C1 = 1400 − 300; 320|T1 = −1600 + 200; açık: F2 400 (vade 15.01), F1 700; A2 600 (20.01), A1 800
        once = ({"100": 0, "102.B1": 100, "120|C1": 1100, "320|T1": -1400, "320|T2": -800}, [("fatura:F2", 400), ("fatura:F1", 700)],
                [("fatura:A2", -600), ("fatura:A1", -800)])
        # S83 (olağan): red, düzeltmenin tamamı
        for dg in ({"cari": "T2"}, {"cari": "T2", "tutar": 150}, {"cari": "T2", "fatura": "A3"}, {"cari": "T2", "fatura": None},
                   {"cari": "T2", "tarih": "2026-01-09"}, {"cari": "T2", "aciklama": "x"}):
            self.assertEqual(kos("O1", dg), (["FATURA_DUZENLENMELI"],) + once, f"O1 {dg}")
        self.assertEqual(kos("O1", {"cari": "T2"}, ek=[o("donem_kilitle", tarih="2026-01-07")])[0], ["KILITLI_DONEM"])   # kilit önce
        # S84 (olağan; iki yönde): red, düzeltmenin tamamı
        for kaynak, dg in (("P1", {"fatura": "F2"}), ("P1", {"fatura": None}), ("P1", {"fatura": "F2", "tutar": 250, "aciklama": "x"}),
                           ("P1", {"cari": "C1", "fatura": None}), ("P1", {"fatura": None, "tarih": "2026-01-09"}),
                           ("O1", {"fatura": "A2"}), ("O1", {"fatura": None}), ("O1", {"cari": "T1", "fatura": "A2", "tutar": 100})):
            self.assertEqual(kos(kaynak, dg), (["FATURA_DUZENLENMELI"],) + once, f"{kaynak} {dg}")
        # aynı değer (V3 (g)) değişiklik değil; carisi ve bağı aynı peşinin tutarı / açıklaması bugünkü kural (G-7) → kabul
        self.assertEqual(kos("O1", {"fatura": "A1", "cari": "T1", "tutar": 250}),
                         ([], {"100": 0, "102.B1": 50, "120|C1": 1100, "320|T1": -1350, "320|T2": -800}, once[1], [("fatura:A2", -600), ("fatura:A1", -750)]))
        self.assertEqual(kos("P1", {"fatura": "F1", "aciklama": "Peşin"}), ([],) + once)
        self.assertEqual(kos("P1", {"normal_cari": True}), ([],) + once)                     # Ö6 (KS 2): olağan kayıtta bugünkü gibi kabul, sonuç değişmez
        # susar: Ö3 satış iade faturası formundaki ödemenin carisi (KS 1); V3 (f) ödemede taksit kartı
        sif = [o("satis_iade_faturasi", "2026-01-07", id="SI1", cari="C1", M=100, K=0, asil_fatura="F1"),
               o("odeme", "2026-01-07", id="O9", cari="C1", yol="havale", banka="B1", tutar=100, fatura="SI1", fatura_odemesi=True)]
        with self.assertRaises(AssertionError):
            kos("O9", {"cari": "C3"}, ek=sif)
        with self.assertRaises(AssertionError):
            kos("O1", {"fatura": None, "taksit_karti": "TK9"})
        # geri yüklenmiş, Kasa açılışından önce tarihli peşinler (S26 / S40 / S44 yolu): aynı redler; tarih açılıştan önceki başka güne → T12 önce
        bas2 = [o("kasa_acilis", "2026-01-08", id="KA", tutar=1000)] + bas[:1] + [
                o("tahsilat", "2026-01-05", id="P2", cari="C1", yol="nakit", tutar=200, fatura="F1", fatura_odemesi=True, yedekten=True)] + bas[2:6] + [
                o("odeme", "2026-01-05", id="O2", cari="T1", yol="nakit", tutar=100, fatura="A1", fatura_odemesi=True, yedekten=True)]
        # Kasa = 1000 + 200 − 100; 120|C1 = 1400 − 200; 320|T1 = −1600 + 100; açık: F2 400, F1 800; A2 600, A1 900
        once2 = ({"100": 1100, "102.B1": 0, "120|C1": 1200, "320|T1": -1500, "320|T2": -800}, [("fatura:F2", 400), ("fatura:F1", 800)],
                 [("fatura:A2", -600), ("fatura:A1", -900)])
        for kaynak, dg, kod in (("O2", {"cari": "T2"}, "FATURA_DUZENLENMELI"), ("O2", {"cari": "T2", "tutar": 50}, "FATURA_DUZENLENMELI"),
                                ("O2", {"cari": "T2", "fatura": "A3"}, "FATURA_DUZENLENMELI"), ("O2", {"cari": "T2", "tarih": "2026-01-07"}, "KASA_ACILIS_ONCE"),
                                ("O2", {"cari": "T2", "tarih": "2026-01-09"}, "FATURA_DUZENLENMELI"),
                                ("P2", {"fatura": "F2"}, "FATURA_DUZENLENMELI"), ("P2", {"fatura": None}, "FATURA_DUZENLENMELI"),
                                ("O2", {"fatura": "A2"}, "FATURA_DUZENLENMELI"), ("O2", {"fatura": None}, "FATURA_DUZENLENMELI"),
                                ("P2", {"fatura": "F2", "tarih": "2026-01-07"}, "KASA_ACILIS_ONCE"), ("P2", {"fatura": None, "tarih": "2026-01-09"}, "FATURA_DUZENLENMELI")):
            self.assertEqual(kos(kaynak, dg, b=bas2), ([kod],) + once2, f"{kaynak} {dg}")
        # kabul: S26 tutarı, aynı cari / aynı bağ
        self.assertEqual(kos("O2", {"tutar": 150}, b=bas2),
                         ([], {"100": 1050, "102.B1": 0, "120|C1": 1200, "320|T1": -1450, "320|T2": -800}, once2[1], [("fatura:A2", -600), ("fatura:A1", -850)]))
        self.assertEqual(kos("O2", {"cari": "T1", "fatura": "A1", "aciklama": "x"}, b=bas2), ([],) + once2)
        with self.assertRaises(AssertionError):                                                 # Ö6 (KS 2): V3 (e)'nin Normal Cari kısmı aynen susar
            kos("P2", {"normal_cari": True}, b=bas2)

    def test_S85_tutar_tarih_siniri(self):
        # S85 A (README Ö7, Ö9): Normal Cari Hesaba İşle'li kaydın yalnız tutar / tarih düzeltmesi S56 ölçüsüyle — 120'ye yazılacak (düzeltme sonrası tutar) > kaydın
        # düzeltme sonrası günündeki 120 bakiyesi (kayıt hariç) → SUPHELI_NORMAL_ASIM, tamamı; eşitlik kabul; tarih değişirse yeni günde (K10-3); T12 / B11 önce (K10-1);
        # azaltma kabul. C2: F6 1000, SA 900 → 03.01'den 120 100; PN 10.01 50; F8 12.01 200 → 13.01'de (PN hariç) 300
        bas = [o("kasa_acilis", "2026-01-05", id="KA", tutar=1000),
               o("satis_faturasi", "2026-01-02", id="F6", cari="C2", M=1000, K=0, vade="2026-01-31"),
               o("supheliye_al", "2026-01-03", id="SA", cari="C2", tutar=900),
               o("tahsilat", "2026-01-10", id="PN", cari="C2", yol="nakit", tutar=50, normal_cari=True),
               o("satis_faturasi", "2026-01-12", id="F8", cari="C2", M=200, K=0, vade="2026-02-28")]

        def kos(dg):
            r = M.kos(senaryo(bas + [o("duzenle", kaynak="PN", degisiklik=dg), E.MZ("mz", "2026-01-01", "2026-01-31")]))
            self.assertTrue(M.tumu_tuttu(r["degismezler"]), (dg, r["degismezler"]))
            s = r["raporlar"]["mz"]["satirlar"]
            return [x["kod"] for x in r["redler"]], tuple(s.get(h, {}).get("bakiye", 0) for h in ("120|C2", "128|C2", "100"))
        degismez = (250, 900, 1050)                                          # 120|C2 = 1000 − 900 + 200 − 50; Kasa 1000 + 50
        for dg in ({"tutar": 101}, {"tutar": 101, "aciklama": "x"}, {"tarih": "2026-01-13", "tutar": 301}):
            self.assertEqual(kos(dg), (["SUPHELI_NORMAL_ASIM"], degismez), dg)
        self.assertEqual(kos({"tutar": 101, "tarih": "2026-01-04"}), (["KASA_ACILIS_ONCE"], degismez))   # K10-1: T12 önce (S85 de reddederdi)
        self.assertEqual(kos({"tutar": 100}), ([], (200, 900, 1100)))                                      # eşit
        self.assertEqual(kos({"tutar": 99, "aciklama": "Düzeltme"}), ([], (201, 900, 1099)))               # bir kuruş altı, açıklama birlikte
        self.assertEqual(kos({"tutar": 20}), ([], (280, 900, 1020)))                                       # azaltma
        self.assertEqual(kos({"tutar": 101, "tarih": "2026-01-13"}), ([], (199, 900, 1101)))               # yeni günde 300 (eski günde 100 → red olurdu)
        self.assertEqual(kos({"tarih": "2026-01-13", "tutar": 300}), ([], (0, 900, 1300)))                 # yeni günde eşit

    def test_S85_iki_yolda_ayni(self):
        # kâhin bakımı 11 (README Ö10): Normal Cari kaydın tutar düzeltmesi ve bağsız Normal Cari kaydın yalnız cari düzeltmesi olağan kayıtta (S85 / S81) ve geri yüklenmiş,
        # Kasa açılışından önce tarihli kayıtta (S85) aynı red / kabul ve sayıları verir; fark yalnız Mutabakat Testi uyarısı
        def kur(olagan):
            ek = {} if olagan else {"yedekten": True}
            return senaryo([
                o("satis_faturasi", "2026-01-02", id="F6", cari="C2", M=1000, K=0, vade="2026-01-31"),
                o("supheliye_al", "2026-01-03", id="SA", cari="C2", tutar=900),
                o("satis_faturasi", "2026-01-04", id="F1", cari="C1", M=500, K=0, vade="2026-01-31"),
                o("kasa_acilis", "2026-01-01" if olagan else "2026-01-15", id="KA", tutar=1000),
                o("tahsilat", "2026-01-10", id="PA", cari="C2", yol="nakit", tutar=30, normal_cari=True, **ek),
                o("tahsilat", "2026-01-11", id="PB", cari="C1", yol="nakit", tutar=60, normal_cari=True, **ek),
                o("tahsilat", "2026-01-12", id="PC", cari="C1", yol="nakit", tutar=10, normal_cari=True, **ek),
                o("duzenle", kaynak="PA", degisiklik={"tutar": 101}),        # 101 > 100 → red
                o("duzenle", kaynak="PB", degisiklik={"cari": "C2"}),        # 60 ≤ 70 (11.01'de PB hariç 120|C2) → kabul
                o("duzenle", kaynak="PA", degisiklik={"tutar": 40}),         # 40 ≤ 100 → kabul (11.01'de 120|C2 0)
                o("duzenle", kaynak="PC", degisiklik={"cari": "C2"}),        # 10 > 0 → red
                E.MZ("mz", "2026-01-01", "2026-01-31"), E.R("mu", "mutabakat_uyarilari", tarih="2026-01-31"), E.R("hat", "hatirlatma", tarih="2026-02-02"),
            ] + [E.R(f"{r}-{c}", r, cari=c, tarih="2026-02-02") for r in ("gecikmis", "acik_kalemler") for c in ("C1", "C2")])
        r1, r2 = M.kos(kur(True)), M.kos(kur(False))
        self.assertEqual(([x["kod"] for x in r1["redler"]], [x["kod"] for x in r2["redler"]]), (["SUPHELI_NORMAL_ASIM"] * 2, ["SUPHELI_NORMAL_ASIM"] * 2))
        self.assertEqual((r1["raporlar"]["mu"], len(r2["raporlar"]["mu"])), ([], 3))
        s = r1["raporlar"]["mz"]["satirlar"]
        # 120|C2 = 100 − 40 − 60 = 0; 128|C2 900; 120|C1 = 500 − 10 = 490; Kasa = 1000 + 40 + 60 + 10
        self.assertEqual(tuple(s[h]["bakiye"] for h in ("120|C2", "128|C2", "120|C1", "100")), (0, 900, 490, 1110))
        for ad in r1["raporlar"]:
            if ad != "mu":
                self.assertEqual(r1["raporlar"][ad], r2["raporlar"][ad], ad)

    def test_S72_S73_soz_kapsami(self):
        # kâhin bakımı 9 (README P1–P3): söz günü dahil etkin (S72); P3: söz girildiği gün carinin gecikmiş borcu yoksa da söz bütün borcu kapsar (S73) —
        # söz süresinde geciken kalem cariyi listeye sokmaz; söz geçince girer
        r = M.kos(senaryo([o("satis_faturasi", "2026-02-01", cari="C1", M=1000, K=0, vade="2026-03-15"),
                           o("odeme_sozu", "2026-03-10", cari="C1", soz_tarihi="2026-03-31"),
                           E.R("h1", "hatirlatma", tarih="2026-03-20"), E.R("h2", "hatirlatma", tarih="2026-03-31"),
                           E.R("h3", "hatirlatma", tarih="2026-04-01")]))["raporlar"]
        self.assertEqual((r["h1"]["otomatik"], r["h1"].get("odeme_sozu_var"), r["h1"].get("kahin_susuyor")), ({}, {"C1": 1000}, None))
        self.assertEqual((r["h2"]["otomatik"], r["h2"].get("odeme_sozu_var"), r["h2"].get("kahin_susuyor")), ({}, {"C1": 1000}, None))
        self.assertEqual((r["h3"]["otomatik"], r["h3"].get("odeme_sozu_var")), ({"C1": 1000}, None))

    def test_S14_hedef_kalem_kapanir(self):
        # README Y3 (bakım 4'te mutant tasarımında görülüp SONRADAN elle eklendi: şüpheli kuyruğunda hangi kalemin kapandığını hiçbir senaryo ölçmüyordu):
        # SB 15000 → şüpheli kuyruğu [F4 10000, F5 5000]; P3 (F5'e bağlı) 128'den 5000 düşer ve F5'in şüpheli kalemini kapatır (vadesi önce gelen F4'ü
        # DEĞİL). Şüpheliden Çıkar kalan kalemleri kendi vadeleriyle döndürür (M13) → açık kalem yalnız F4 10000 (vade 31.03)
        r = M.kos(senaryo([o("satis_faturasi", "2026-03-01", id="F4", cari="C3", M=10000, K=0, vade="2026-03-31"),
                           o("satis_faturasi", "2026-03-02", id="F5", cari="C3", M=10000, K=0, vade="2026-04-15"),
                           o("supheliye_al", "2026-05-01", id="SB", cari="C3", tutar=15000),
                           o("tahsilat", "2026-05-20", id="P3", cari="C3", yol="cek", evrak="CK3", tutar=10000, fatura="F5"),
                           o("supheliden_cikar", "2026-06-10", cari="C3", kayit="SB"),
                           E.R("ak", "acik_kalemler", cari="C3", tarih="2026-06-11"), E.MZ("mz", "2026-01-01", "2026-06-30")]))
        self.assertEqual(r["raporlar"]["ak"], [{"k": "fatura:F4", "tur": "fatura", "kalan": 10000, "vade": "2026-03-31", "tarih": "2026-03-01"}])
        self.assertEqual((r["raporlar"]["mz"]["satirlar"]["120|C3"]["bakiye"], r["raporlar"]["mz"]["satirlar"].get("128|C3", {}).get("bakiye", 0)),
                         (10000, 0))

    def test_S21_tatil_takvimi(self):
        # README Y19 / Y20 (S21 A): nominal valör tam gün resmî tatile (2429) ya da hafta sonuna (K3) düşerse ilk iş günü; tatil + hafta sonu zinciri
        self.assertEqual(M.pos_etkin_valor("2026-04-23"), "2026-04-24")      # 23 Nisan Perşembe → Cuma
        self.assertEqual(M.pos_etkin_valor("2026-05-01"), "2026-05-04")      # 1 Mayıs Cuma → Pazartesi
        self.assertEqual(M.pos_etkin_valor("2026-05-19"), "2026-05-20")
        self.assertEqual(M.pos_etkin_valor("2026-07-15"), "2026-07-16")
        self.assertEqual(M.pos_etkin_valor("2026-08-30"), "2026-08-31")      # Pazar ve tatil
        self.assertEqual(M.pos_etkin_valor("2026-10-29"), "2026-10-30")
        self.assertEqual(M.pos_etkin_valor("2027-01-01"), "2027-01-04")      # yıl dönümü: Cuma → Pazartesi
        self.assertEqual(M.pos_etkin_valor("2027-01-02"), "2027-01-04")      # Cumartesi
        self.assertEqual(M.pos_etkin_valor("2026-04-24"), "2026-04-24")      # iş günü aynen
        self.assertEqual(M.pos_etkin_valor("2026-04-23", tatil=False), "2026-04-23")   # 2.4.9 türetmesi: yalnız hafta sonu (Y22)
        # kâhin bakımı 5 (S27 A, README Z11): 28 Ekim yarım gün → "yarim" (İŞ GÜNÜ; eski beklenti "belirsiz", bakım 4 Y21); bayram takvimi bilinmeyen yılda 28 Ekim
        # belirsiz kalır (Z12)
        self.assertEqual([M.tatil_turu(x) for x in ("2026-04-23", "2026-10-28", "2026-05-27", "2026-04-24", "2028-04-23", "2028-06-01", "2027-10-28",
                                                    "2028-10-28")],
                         ["tam", "yarim", "belirsiz", None, "tam", "belirsiz", "yarim", "belirsiz"])
        self.assertEqual(M.pos_etkin_valor("2026-10-28"), "2026-10-28")      # yarım gün Çarşamba: kaymaz
        self.assertEqual(M.pos_etkin_valor("2027-10-28"), "2027-10-28")      # yarım gün Perşembe: kaymaz
        self.assertEqual(M.pos_etkin_valor("2027-10-29"), "2027-11-01")      # 29 Ekim Cuma (tam) + hafta sonu → Pazartesi
        self.assertEqual(M.pos_etkin_valor("2026-10-28", tatil=False), "2026-10-28")

    def test_S21_belirsiz_valor_kahin_susar(self):
        # README Y21 + kâhin bakımı 5 (S27, Z12): doğrulanmamış dinî bayram penceresi (arife dahil) — kâhin kural kurmaz (senaryo hatası). 28 Ekim artık
        # BELİRSİZ DEĞİL (S27 A: yarım gün iş günü; eski listede "2026-10-28" vardı ve M.kos örneği 28 Ekim valörüyle hata veriyordu)
        for v in ("2026-05-27", "2026-03-19", "2026-05-23", "2026-05-26", "2027-03-08", "2028-10-28"):   # 23.05 Cumartesi → kaydırma yolu pencereye (25.05) değer
            with self.assertRaises(AssertionError, msg=v):
                M.pos_etkin_valor(v)
        with self.assertRaises(AssertionError):
            M.kos(senaryo([o("tahsilat", "2026-05-25", cari="C1", yol="pos", pos="POS1", tutar=1000, valor="2026-05-26")]))
        r = M.kos(senaryo([o("tahsilat", "2026-10-27", cari="C1", yol="pos", pos="POS1", tutar=1000, valor="2026-10-28"),
                           E.R("m", "moduller", tarih="2026-10-28")]))
        self.assertEqual(r["raporlar"]["m"].get("banka|B1"), 1000)

    def test_S27_bayram_tarihleri(self):
        # README Z12 (kâhin bakımı 5): dinî bayram tarihleri yalnız resmî kaynaktan OKUNURSA kural olur. Bu bakımda Diyanet (vakithesaplama.diyanet.gov.tr: 403) ve
        # Resmî Gazete (arşiv sayfaları çoğunlukla zaman aşımı; okunan günlük fihristlerde bayram genelgesi yok) birincil tarih VERMEDİ, mevzuat.gov.tr açılmadı
        # → pencereler (arifeden bir gün önce – bayramdan bir gün sonra) BELİRSİZ kalır; pencere dışı aynen (iş günü). Haber sitesi tarihleri kullanılmadı.
        for s in ("2026-03-18", "2026-03-19", "2026-03-22", "2026-03-23", "2026-05-25", "2026-05-26", "2026-05-30", "2026-05-31",
                  "2027-03-07", "2027-03-08", "2027-03-12", "2027-05-14", "2027-05-15", "2027-05-20"):
            self.assertEqual(M.tatil_turu(s), "belirsiz", s)
        for s in ("2026-03-17", "2026-03-24", "2026-05-22", "2026-06-01", "2027-03-05", "2027-03-15", "2027-05-13", "2027-05-21"):
            self.assertIsNone(M.tatil_turu(s), s)

    def test_EK2_4_1_ayni_gun_yazim_sirasi_sonucu_degistirmez(self):
        # EK-2 §4 (1) (karar (1) ile): aynı gündeki kalemlerin yazım sırası ters çevrilince her carinin gecikmişi ve vade bazında açık
        # borç / alacak toplamları aynı (ders 31)
        guvenli = {"satis_faturasi", "alis_faturasi", "borc_yaz", "alacak_yaz"}

        def guvenli_mi(x):
            return x["tur"] in guvenli or (x["tur"] in ("tahsilat", "odeme") and x.get("yol") in ("nakit", "havale"))

        def ters_cevir(ols):
            out, i = [], 0
            while i < len(ols):
                j = i
                while j < len(ols) and guvenli_mi(ols[j]) and ols[j].get("tarih") == ols[i].get("tarih"):
                    j += 1
                if j - i > 1:
                    out += list(reversed(ols[i:j]))
                    i = j
                else:
                    out.append(ols[i])
                    i += 1
            return out

        def ozet(sen):
            m = M.Model(sen)
            m.kos()
            d, out = m.canli, {}
            tarihler = sorted({x["tarih"] for x in sen["olaylar"] if "tarih" in x and x["tur"] != "rapor"})
            for c in sorted(sen["cariler"]):
                for t in tarihler + [M.ertesi(tarihler[-1])]:
                    q = d.kuyruk(c, t)
                    vade = {}
                    for x in q.acik_ogeler():
                        vade[(x["taraf"], x["vade"])] = vade.get((x["taraf"], x["vade"]), 0) + x["kalan"]
                    out[(c, t)] = (d.gecikmis(c, t)["gecikmis"], vade)
            return out
        denenen = 0
        for s in E.SENARYOLAR:
            x = dict(s, **E.TANIM)
            if any(o_["tur"] in ("devir", "devri_yenile", "devri_geri_al") for o_ in x["olaylar"]):
                continue
            y = dict(x, olaylar=ters_cevir(x["olaylar"]))
            if y["olaylar"] == x["olaylar"]:
                continue
            denenen += 1
            self.assertEqual(ozet(x), ozet(y), s["ad"])
        self.assertGreaterEqual(denenen, 5)

    # ---------------------------------------------------------------------------------------- kâhin bakımı 8 (README W1–W19)
    def test_B6_kg16_eslesmesi(self):
        # W5 (BAŞ MİMAR KARARI B6): baştaki boşluk + Türkçe küçük harf + ç / ı / ş katlama; "Devir" / "Devreden" ve ortadaki "açılış" girmez
        for s in ("AÇILIŞ", "Açilis farkı", "ACILIS", "  açılış", "Açılışlar", "acilis bakiyesi", "AÇİLİŞ"):
            self.assertTrue(M.kg16_aciklamasi(s), s)
        for s in ("Devir bakiyesi", "Devreden", "Yeniden açılış", "Kapanış", "", None, "Aç ılış", "2025 açılış farkı"):   # S65 A: ortada geçen girmez
            self.assertFalse(M.kg16_aciklamasi(s), s)
        self.assertFalse(M.acilis_aciklamasi("Acilis"))            # donmuş 2.4.9 türetmesinin açıklamadan tanıması aynen (W5)

    def test_S47_W4_onay_kapsami(self):
        aday = o("borc_yaz", "2026-01-02", id="BY", cari="C1", tutar=100, aciklama="Açılış", yedekten=True)
        with self.assertRaises(AssertionError):                    # W4: 2.5.0'da konmuş kilidin içindeki adayın onayı → kâhin susar
            M.kos(senaryo([aday, o("donem_kilitle", tarih="2026-01-31"), o("acilis_onayla", kaynak="BY", karar="onay")]))
        with self.assertRaises(AssertionError):                    # W1: 2.5.0'da girilen "Açılış…" Borç Yaz aday değil — onaylanacak bir şey yok
            M.kos(senaryo([o("borc_yaz", "2026-01-02", id="BY", cari="C1", tutar=100, aciklama="Açılış"), o("acilis_onayla", kaynak="BY", karar="onay")]))
        with self.assertRaises(AssertionError):
            M.kos(senaryo([aday, o("acilis_onayla", kaynak="BY", karar="evet")]))
        # W4: göçte 2.4.9 kuralıyla donan dönemde red kabul — donmuş satır 500 kalır, güncel türetme 602.90 (kural farkı)
        r = M.kos(senaryo([aday, o("donem_kilitle", tarih="2026-01-31", kural="2.4.9"), o("acilis_onayla", kaynak="BY", karar="red"),
                           E.R("ao", "acilis_olabilir", tarih="2026-02-01"), E.MZ("mz", "2026-01-01", "2026-02-01"), E.R("f", "kural_farki")]))
        self.assertEqual(r["raporlar"]["ao"][0]["durum"], "reddedildi")
        self.assertEqual(r["raporlar"]["mz"]["satirlar"]["500"]["bakiye"], -100)
        self.assertEqual(r["raporlar"]["f"], {"500": 100, "602.90": -100})

    def test_S48_S49_donmus_2_4_9(self):
        # W7 / W8: donmuş 2.4.9 türetmesi — carisiz açılış evrakının seçilmeden karşılıksızı B 770 / A 101; formdan carisiz alınan A 602, verilen B 770
        r = M.kos(senaryo([
            o("evrak_acilis", "2026-01-01", evrak="CK2", evrak_turu="cek", yon="alinan", durum="portfoy", tutar=5000),
            o("evrak_karsiliksiz", "2026-02-15", evrak="CK2"),
            o("carisiz_evrak", "2026-03-01", evrak="CE1", evrak_turu="cek", yon="alinan", tutar=1000),
            o("carisiz_evrak", "2026-03-02", evrak="CE3", evrak_turu="cek", yon="verilen", tutar=700, banka="B1"),
            o("donem_kilitle", tarih="2026-03-31", kural="2.4.9"), E.R("f", "kural_farki")]))
        # güncel: 519 (açılış ↔ geri alma) 0, 649.90 −1000, 770.90 +700; donmuş: 602 −6000, 770 +5700
        self.assertEqual(r["raporlar"]["f"], {"602": 6000, "649.90": -1000, "770": -5700, "770.90": 700})
        self.assertEqual(r["redler"], [])

    def test_S48_S49_kapsam_susma(self):
        # W7 / W9: kâhinin sustuğu durumlar senaryo hatası (KULLANICIYA SORULMALI 3, 4); carili evrakta başka cari model dilinde yok
        ac = o("evrak_acilis", "2026-01-01", evrak="CK1", evrak_turu="cek", yon="alinan", durum="portfoy", tutar=500)
        ce = o("carisiz_evrak", "2026-01-02", evrak="CE1", evrak_turu="cek", yon="alinan", tutar=300)
        cv = o("carisiz_evrak", "2026-01-02", evrak="CV1", evrak_turu="cek", yon="verilen", tutar=200, banka="B1")
        # bakım 8 ikinci ek (S66 A, README Q2, G3 Q5): formdan carisiz alınan evrakın karşılıksızı artık KURAL (s99) — susma listesinden çıktı
        for ols in ([ce, o("odeme", "2026-01-03", cari="T1", yol="ciro", evrak="CE1"), o("evrak_karsiliksiz", "2026-01-05", evrak="CE1")],
                    [cv, o("verilen_evrak_geri_al", "2026-01-05", evrak="CV1")],
                    [ac, o("odeme", "2026-01-03", cari="T1", yol="ciro", evrak="CK1"), o("evrak_karsiliksiz", "2026-01-05", evrak="CK1", cari="C1")],
                    [dict(ac, cari="C2"), o("evrak_karsiliksiz", "2026-01-05", evrak="CK1", cari="C1")]):
            with self.assertRaises(AssertionError, msg=str(ols)):
                M.kos(senaryo(ols))

    def test_S52_soz_kapsami(self):
        # W12: söz ileri tarihli olmalı; W13: şüpheli kaydı açık caride S7 önce gelir (söz değerlendirilmez)
        f = o("satis_faturasi", "2026-02-01", cari="C1", M=1000, K=0, vade="2026-02-10")
        for st in ("2026-03-10", "2026-03-09"):
            with self.assertRaises(AssertionError):
                M.kos(senaryo([f, o("odeme_sozu", "2026-03-10", cari="C1", soz_tarihi=st)]))
        r = M.kos(senaryo([f, o("supheliye_al", "2026-03-01", id="S1", cari="C1", tutar=400),
                           o("odeme_sozu", "2026-03-10", cari="C1", soz_tarihi="2026-03-20"), E.R("h", "hatirlatma", tarih="2026-03-15")]))
        self.assertEqual(r["raporlar"]["h"], {"tarih": "2026-03-15", "otomatik": {}, "supheli_etiketli": ["C1"], "elle": {"C1": 600}})

    def test_B5_yerel_gun(self):
        # W16 (BAŞ MİMAR KARARI B5): içe aktarma anının Europe/Istanbul yerel günü — süreç saat diliminden bağımsız
        self.assertEqual(M.yerel_gun("2026-03-09T22:30:00Z"), "2026-03-10")
        self.assertEqual(M.yerel_gun("2026-03-05T20:59:59Z"), "2026-03-05")
        self.assertEqual(M.yerel_gun("2026-03-05T21:00:00+00:00"), "2026-03-06")
        self.assertEqual(M.yerel_gun("2026-12-31T23:30:00+03:00"), "2026-12-31")
        self.assertEqual(M.yerel_gun("2026-12-31T21:30:00Z"), "2027-01-01")
        with self.assertRaises(AssertionError):
            M.yerel_gun("2026-03-09T22:30:00")
        with self.assertRaises(AssertionError):                    # yükleme günü < Kayıt Tarihi (G-4: ileri tarih yok)
            M.kos(senaryo([o("taksit_excel", "2026-03-10", cari="C1", toplam=100, odenen=0, yukleme_ani="2026-03-01T10:00:00Z",
                             taksitler=[{"vade": "2026-04-01", "tutar": 100}])]))

    def test_ayni_gun_sirasi_acilis_olagan_donem_sonu(self):
        ols = [o("satis_faturasi", "2026-01-31", cari="C1", M=100, K=20), o("kdv_mahsup", ay="2026-01"),
               o("kasa_acilis", "2026-01-31", tutar=5), E.R("yev", "yevmiye")]
        r = M.kos(senaryo(ols))
        self.assertEqual([m["sinif"] for m in r["raporlar"]["yev"]], [0, 1, 2])


# ------------------------------------------------------------------------------------------------ kâhin bakımı 12 (README Ş1–Ş17; beklenenler karar metinlerinden ELLE, model değişmeden ÖNCE)
class Bakim12(unittest.TestCase):
    def sus(self, ols, metin, **ek):
        with self.assertRaises(AssertionError) as c:
            M.kos(senaryo(ols + [E.MZ("mz", "2026-01-01", "2026-12-31")], **ek))
        self.assertIn(metin, str(c.exception))

    def test_S175_KG19_valorlu_transfer_islem_gunu(self):
        # Ş1: valörlü kendi-hesap transferi işlem gününde B 102.alıcı / A 102.gönderen; 108.90 ve yoldaki modülü yok; alıcının banka modülü işlem gününde
        r = M.kos(senaryo([o("banka_acilis", "2026-01-01", banka="B1", tutar=1000), o("banka_transfer", "2026-02-27", gonderen="B1", alici="B2", tutar=500, valor="2026-03-02"),
                           E.MZ("mz", "2026-02-27", "2026-02-27"), E.R("yev", "yevmiye")]))
        self.assertEqual([satirlar(m) for m in r["raporlar"]["yev"] if m["tarih"] == "2026-02-27"], [{"102.B2": 500, "102.B1": -500}])
        self.assertEqual(r["raporlar"]["mz"]["satirlar"]["102.B2"]["bakiye"], 500)
        self.assertNotIn("108.90", r["raporlar"]["mz"]["satirlar"])
        self.assertEqual(M.Model(senaryo([o("banka_transfer", "2026-02-27", gonderen="B1", alici="B2", tutar=500, valor="2026-03-02")])).kos()["degismezler"]["canli"]["modul_defter"], [])
        self.assertTrue(M.tumu_tuttu(r["degismezler"]), r["degismezler"])

    def test_S179_K14_sinir_en_gec_banka_acilisi(self):
        # Ş3 / Ş5: sınır etkin banka açılışlarının EN GEÇ tarihi (kesin küçük → 519); sınırdan sonra (Hesabı Atanmamış — kitapta hesap yok), aynı gün ve açılışsız dosyada kâhin susar
        ac = [o("banka_acilis", "2026-01-01", banka="B1", tutar=1000), o("banka_acilis", "2026-03-01", banka="B2", tutar=500)]
        yev, _ = yevmiye(ac + [o("hesapsiz_hareket", "2026-02-10", cari="C1", yon="tahsilat", tutar=70),
                               o("hesapsiz_hareket", "2026-02-11", cari="C1", yon="odeme", tutar=30)])
        self.assertEqual([satirlar(m) for m in yev if m["sinif"] == 1], [{"519": 70, "120|C1": -70}, {"120|C1": 30, "519": -30}])
        self.sus(ac + [o("hesapsiz_hareket", "2026-03-05", cari="C1", yon="tahsilat", tutar=70)], "S179")
        self.sus(ac + [o("hesapsiz_hareket", "2026-03-01", cari="C1", yon="tahsilat", tutar=70)], "S179")
        self.sus([o("hesapsiz_hareket", "2026-02-10", cari="C1", yon="tahsilat", tutar=70)], "S179")

    def test_S179_silinmis_acilis_susar(self):
        # bakım 13 (S190 = A; README Ü11): silinmiş açılış SAYILMAZ — bakım 12 Ş6'nın susması kalktı. Sınır etkin B1 (01.01) → 10.02 sonrasında → Hesabı Atanmamış (Ş3: susar);
        # etkin açılış 01.03 + silinmiş 01.04 → 10.02 öncesinde → 519 (değer)
        self.sus([o("banka_acilis", "2026-01-01", banka="B1", tutar=1000), o("banka_acilis", "2026-03-01", id="BA2", banka="B2", tutar=500), o("sil", kaynak="BA2"),
                  o("hesapsiz_hareket", "2026-02-10", cari="C1", yon="tahsilat", tutar=70)], "Hesabı Atanmamış")
        yev, _ = yevmiye([o("banka_acilis", "2026-03-01", banka="B1", tutar=1000), o("banka_acilis", "2026-04-01", id="BA2", banka="B2", tutar=500), o("sil", kaynak="BA2"),
                          o("hesapsiz_hareket", "2026-02-10", cari="C1", yon="tahsilat", tutar=70)])
        self.assertEqual([satirlar(m) for m in yev if m["sinif"] == 1], [{"519": 70, "120|C1": -70}])

    def test_S179_K15_iki_okuma(self):
        # Ş4: kart yolunda S179 (bütün kartların en geç açılışı) ile kitap K-15 (olayın kendi kartının açılışı) ayrışırsa susar; ayrışmazsa değer
        kartlar = {"kartlar": {"KK1": {"ad": "Şirket Kartı"}, "KK2": {"ad": "İkinci Kart"}}}
        ac = [o("kart_acilis", "2026-02-01", kart="KK1", tutar=1000), o("kart_acilis", "2026-04-01", kart="KK2", tutar=500)]
        yev, _ = yevmiye(ac + [o("kart_borcuna_aktar", "2026-01-15", cari="T1", kart="KK1", tutar=20), o("kart_borcuna_aktar", "2026-03-10", cari="T1", kart="KK2", tutar=30),
                               o("kart_borcuna_aktar", "2026-04-02", cari="T1", kart="KK1", tutar=40)], **kartlar)
        self.assertEqual([satirlar(m) for m in yev if m["sinif"] == 1], [{"320|T1": 20, "519": -20}, {"320|T1": 30, "519": -30}, {"320|T1": 40, "309.KK1": -40}])
        self.sus(ac + [o("kart_borcuna_aktar", "2026-03-10", cari="T1", kart="KK1", tutar=20)], "S179", **kartlar)
        # alan artık açılışlardan türetilir: verilen acilistan_once türetilenle çelişirse senaryo hatası
        self.sus([o("kart_acilis", "2026-02-01", kart="KK1", tutar=1000), o("kart_borcuna_aktar", "2026-03-10", cari="T1", kart="KK1", tutar=20, acilistan_once=True)], "acilistan_once")

    def test_S183_kilitten_sonra_acilis_susar(self):
        # Ş9: kilitli dönemdeki hareketin sınıfını kilitten SONRA yazılan açılış değiştiriyorsa kâhin susar (2.5.0 ve 2.4.9 kilidi)
        for kural in (None, "2.4.9"):
            kl = o("donem_kilitle", tarih="2026-02-28", **({"kural": kural} if kural else {}))
            self.sus([o("kart_borcuna_aktar", "2026-02-15", cari="T1", kart="KK1", tutar=30), kl, o("kart_acilis", "2026-03-01", kart="KK1", tutar=1000)], "S183")
        # açılış kilitten ÖNCE yazıldıysa (kilit sırasında sınıf zaten 519) değer
        r = M.kos(senaryo([o("kart_borcuna_aktar", "2026-02-15", cari="T1", kart="KK1", tutar=30), o("kart_acilis", "2026-03-01", kart="KK1", tutar=1000),
                           o("donem_kilitle", tarih="2026-02-28"), E.MZ("mz", "2026-01-01", "2026-03-31")]))
        self.assertEqual(r["raporlar"]["mz"]["satirlar"]["519"]["bakiye"], 1000 - 30)

    def test_S127_tek_yazim_degismezi(self):
        # Ş12: Excel kartının maddeleri ya hep donmuş defterden ya hep güncel türetmeden; dişi: donmuş deftere elle konan madde → değişmez hata verir
        s = senaryo([o("taksit_excel", "2026-03-01", id="X1", cari="C1", toplam=1200, odenen=0, taksitler=[{"vade": "2026-04-01", "tutar": 1200}],
                       yukleme_ani="2026-03-05T10:00:00+03:00"),
                     o("donem_kilitle", tarih="2026-02-28", kural="2.4.9")])
        m = M.Model(s)
        r = m.kos()
        self.assertEqual(r["degismezler"]["canli"]["s127_tek_yazim"], [])
        d = m.canli
        x = next(mm for mm in d.gecis().maddeler if mm.kaynak == "X1")
        d.donmus = list(d.donmus) + [M.Madde(x.id, "2026-02-01", x.sinif, x.seq, x.kaynak, x.tur, x.satirlar, x.ek)]
        d.degisti()
        self.assertTrue(M.degismezler(d, "2026-12-31")["s127_tek_yazim"])

    def test_S181_S168_bagli_tahsilat(self):
        # Ş13: S181'in örneği RED (fazla 120'ye; 120 eksiye); eşitlik KABUL
        r = M.kos(senaryo([o("satis_faturasi", "2026-01-10", id="F1", cari="C1", M=1000, K=0), o("supheliye_al", "2026-02-01", id="S1", cari="C1", tutar=1000),
                           o("satis_faturasi", "2026-02-10", id="F2", cari="C1", M=500, K=0),
                           o("tahsilat", "2026-02-15", cari="C1", yol="cek", evrak="CK1", tutar=900, fatura="F2"),
                           o("tahsilat", "2026-02-16", cari="C1", yol="cek", evrak="CK2", tutar=500, fatura="F2"), E.MZ("mz", "2026-01-01", "2026-02-28")]))
        self.assertEqual([x["kod"] for x in r["redler"]], ["SUPHELI_NORMAL_ASIM"])
        s = r["raporlar"]["mz"]["satirlar"]
        self.assertEqual((s["128|C1"]["bakiye"], s["120|C1"]["bakiye"], s["101.01"]["bakiye"]), (1000, 0, 500))
        # bakım 13 — S192 = A (README Ü12): S168'in örneği AYNEN — tek kuyruk payı 300 → KABUL, 128 700, 120 100 (çek de nakit de; bakım 12'de susuyordu)
        for yol in ("nakit", "cek"):
            r = M.kos(senaryo([o("satis_faturasi", "2026-01-10", id="F1", cari="C1", M=1000, K=0), o("supheliye_al", "2026-02-01", id="S1", cari="C1", tutar=1000),
                               o("satis_faturasi", "2026-02-10", id="F2", cari="C1", M=500, K=0),
                               o("tahsilat", "2026-02-12", cari="C1", yol="nakit", tutar=400, normal_cari=True),
                               o("tahsilat", "2026-02-15", cari="C1", yol=yol, evrak="CK1", tutar=300, fatura="F2"), E.MZ("mz", "2026-01-01", "2026-02-28")]))
            s = r["raporlar"]["mz"]["satirlar"]
            self.assertEqual((r["redler"], s["128|C1"]["bakiye"], s["120|C1"]["bakiye"], r.get("susmalar", [])), ([], 700, 100, []))
        # Ş14: şüpheliden sonra kesilen faturanın vadesi şüpheli kalemden ÖNCE — iki görünümde pay farklı (M13 0, tek kuyruk 300) ama kabul / ret aynı → değer (M13) +
        # `susmalar` (kâhin bu carinin 120 / 128 ayrımında susar)
        r = M.kos(senaryo([o("satis_faturasi", "2026-01-10", id="F1", cari="C1", M=1000, K=0, vade="2026-06-30"), o("supheliye_al", "2026-02-01", id="S1", cari="C1", tutar=1000),
                           o("satis_faturasi", "2026-02-10", id="F2", cari="C1", M=500, K=0, vade="2026-03-01"),
                           o("tahsilat", "2026-02-15", id="T1", cari="C1", yol="nakit", tutar=300, fatura="F2"), E.MZ("mz", "2026-01-01", "2026-02-28")]))
        self.assertEqual([x["kod"] for x in r["redler"]], [])
        self.assertEqual(r["susmalar"], [{"kural": "S168", "kaynak": "T1", "cari": "C1", "tarih": "2026-02-15", "pay_m13": 0, "pay_tek_kuyruk": 300, "dosya": "canli"}])
        s = r["raporlar"]["mz"]["satirlar"]
        self.assertEqual((s["128|C1"]["bakiye"] + s["120|C1"]["bakiye"], s["100"]["bakiye"]), (1200, 300))
        # Ş15: payı açık şüphelinin tamamını kapatıp 120'yi eksiye indiren bağlı tahsilat (S181 ↔ S159) → susar
        self.sus([o("satis_faturasi", "2026-01-10", id="F1", cari="C1", M=1000, K=0), o("supheliye_al", "2026-02-01", id="S1", cari="C1", tutar=1000),
                  o("tahsilat", "2026-02-15", cari="C1", yol="nakit", tutar=1200, fatura="F1")], "S159")
        # Ş13 (KULLANICIYA SORULMALI 4): gün ölçüsü ile S155'in toplam ölçüsü ayrışıyor → susar
        self.sus([o("satis_faturasi", "2026-01-10", id="F1", cari="C1", M=1000, K=0), o("supheliye_al", "2026-03-01", id="S1", cari="C1", tutar=1000),
                  o("satis_faturasi", "2026-03-05", id="F2", cari="C1", M=500, K=0), o("satis_faturasi", "2026-03-20", id="F3", cari="C1", M=300, K=0),
                  o("tahsilat", "2026-03-10", cari="C1", yol="nakit", tutar=600, fatura="F2")], "S155")




# ------------------------------------------------------------------------------------------------ kâhin bakımı 13 (README Ü1–Ü21; beklenenler model değiştirilmeden ÖNCE elle yazıldı)
class Bakim13(unittest.TestCase):
    def sus(self, ols, metin, **ek):
        with self.assertRaises(AssertionError) as c:
            M.kos(senaryo(ols + [E.MZ("mz", "2026-01-01", "2026-12-31")], **ek))
        self.assertIn(metin, str(c.exception))

    @staticmethod
    def kalemler(r, ad):
        return sorted((x["k"], x["kalan"]) for x in r["raporlar"][ad])

    def test_A1_iade_kdv_yonu(self):
        # Ü1 (KG-8 A, F-07, F-08): mahsuptan ÖNCE — satıştan iade B 191, alıştan iade A 391 (s05 yalnız mahsup sonrasını denetliyordu)
        yev, r = yevmiye([o("alis_faturasi", "2026-03-01", id="A1", cari="T1", fatura_turu="gider", M=100000, K=20000),
                          o("satis_faturasi", "2026-03-05", id="F1", cari="C1", M=150000, K=30000),
                          o("satis_iade_faturasi", "2026-03-08", id="I1", cari="C1", M=50000, K=10000, asil_fatura="F1"),
                          o("alis_iade_faturasi", "2026-03-09", id="R1", cari="T1", fatura_turu="gider", M=20000, K=4000, asil_fatura="A1"),
                          E.MZ("mz", "2026-03-01", "2026-03-31")])
        d = {m["kaynak"]: satirlar(m) for m in yev}
        self.assertEqual(d["I1"], {"610": 50000, "191": 10000, "120|C1": -60000})
        self.assertEqual(d["R1"], {"320|T1": 24000, "770": -20000, "391": -4000})
        s = r["raporlar"]["mz"]["satirlar"]
        self.assertEqual((s["191"]["bakiye"], s["391"]["bakiye"]), (30000, -34000))

    def test_A2_kilitsiz_ve_250_kilidinde_gecis_yok(self):
        # Ü5: 2.4.9 kilidi (göç) yoksa geçiş YOK — kilitsiz ya da yalnız 2.5.0 kilidi: üç kural her kayıtta yeni yön; mahsup yeni yönle (H 20000, İ 2000)
        temel = [o("satis_faturasi", "2026-03-01", id="F1", cari="C1", M=100000, K=20000),
                 o("satis_iade_faturasi", "2026-03-10", id="I1", cari="C1", M=10000, K=2000, asil_fatura="F1"),
                 o("kayit_tahsilati", "2026-04-01", id="KT1", tutar=30000), o("kdv_mahsup", ay="2026-03")]
        for kilit in ([], [o("donem_kilitle", tarih="2026-06-30")]):
            yev, _ = yevmiye(temel + kilit)
            d = {(m["kaynak"], m["tur"]): satirlar(m) for m in yev}
            self.assertEqual(d[("I1", "satis_iade_faturasi")], {"610": 10000, "191": 2000, "120|C1": -12000})
            self.assertEqual(d[("KT1", "kayit_tahsilati")], {"100": 30000, "336.90": -30000})
            self.assertEqual([satirlar(m) for m in yev if m["tur"] == "kdv_mahsup"], [{"391": 20000, "191": -2000, "360": -18000}])

    def test_A3_kdv_indirim_donemi_sinirlari(self):
        # Ü8 (EK-1 M8 1.1 + KAPSAM): dönem belge ayından önce ya da izleyen yılın Aralık'ından sonra → RED KDV_INDIRIM_DONEMI (alanı taşıyan her olay türünde); sınırlar kabul
        r = M.kos(senaryo([o("gelen_smm", "2026-05-10", cari="T2", brut=10000, K=2000, S=2000, indirim_ayi="2026-04"),
                           o("alis_faturasi", "2026-12-15", cari="T1", fatura_turu="gider", M=1000, K=200, indirim_ayi="2028-01"),
                           o("alis_faturasi", "2026-12-16", cari="T1", fatura_turu="gider", M=1000, K=200, indirim_ayi="2027-12"),
                           o("alis_faturasi", "2026-12-17", cari="T1", fatura_turu="gider", M=1000, K=200, indirim_ayi="2026-12"),
                           E.MZ("mz", "2026-01-01", "2026-12-31")]))
        self.assertEqual([x["kod"] for x in r["redler"]], ["KDV_INDIRIM_DONEMI", "KDV_INDIRIM_DONEMI"])
        self.assertEqual(r["raporlar"]["mz"]["satirlar"]["191"]["bakiye"], 400)

    def test_A4_S189_ayni_gun(self):
        # Ü10: aynı gün sınırın İÇİ — K-15 309.<kart>; K-14 Hesabı Atanmamış (kitapta hesap yok → Ş3 ile susar; bakım 12'nin Ş5 "aynı gün" susması kalktı)
        yev, _ = yevmiye([o("kart_acilis", "2026-02-01", kart="KK1", tutar=1000), o("kart_borcuna_aktar", "2026-02-01", cari="T1", kart="KK1", tutar=20)])
        self.assertEqual([satirlar(m) for m in yev if m["sinif"] == 1], [{"320|T1": 20, "309.KK1": -20}])
        self.sus([o("banka_acilis", "2026-03-01", banka="B1", tutar=1000), o("hesapsiz_hareket", "2026-03-01", cari="C1", yon="tahsilat", tutar=70)], "Hesabı Atanmamış")

    def test_A5_S192_ozel_durumlar_susar(self):
        # Ü13 (iii): şüpheli açıkken açılan, alttaki kalemi TÜKETEN taksit kartı → tek kuyruk payı kâhinin kitabından kurulamaz → M13 değeri + `susmalar` (kabul / ret aynı)
        r = M.kos(senaryo([o("satis_faturasi", "2026-01-10", id="F1", cari="C1", M=1000, K=0), o("supheliye_al", "2026-02-01", id="S1", cari="C1", tutar=600),
                           o("satis_faturasi", "2026-02-05", id="F2", cari="C1", M=500, K=0),
                           o("taksit_karti", "2026-02-06", id="TK", cari="C1", kaynak="mevcut_borc", toplam=900, taksitler=[{"vade": "2026-03-01", "tutar": 900}]),
                           o("satis_faturasi", "2026-02-08", id="F3", cari="C1", M=300, K=0),
                           o("tahsilat", "2026-02-10", cari="C1", yol="nakit", tutar=200, normal_cari=True),
                           o("tahsilat", "2026-02-12", id="P", cari="C1", yol="nakit", tutar=100, fatura="F3"), E.MZ("mz", "2026-01-01", "2026-02-28")]))
        self.assertEqual(r["redler"], [])
        sus = [x for x in r.get("susmalar", []) if x["kural"] == "S168"]
        self.assertEqual([(x["kaynak"], x["pay_m13"]) for x in sus], [("P", 0)])
        self.assertEqual(r["raporlar"]["mz"]["satirlar"]["128|C1"]["bakiye"], 600)
        # Ü13 (i) + kabul / ret ayrışıyor: vade sırasıyla F2'nin payı 500 (tek kuyruk KABUL: 120'ye 100 ≤ 500), belge sırasıyla 0; M13 payı 0 → 600 > 120 bakiyesi 500 RED →
        # kâhin susar (bakım 13: mutasyon koşusunda B115'in dişi kalmamıştı — kararın örneği artık değer; bu durum eklendi)
        self.sus([o("satis_faturasi", "2026-01-10", id="F1", cari="C1", M=1000, K=0, vade="2026-06-30"), o("supheliye_al", "2026-02-01", id="S1", cari="C1", tutar=1000),
                  o("satis_faturasi", "2026-02-10", id="F2", cari="C1", M=500, K=0, vade="2026-03-01"),
                  o("tahsilat", "2026-02-15", cari="C1", yol="nakit", tutar=600, fatura="F2")], "S168")

    def test_A5_S192_kalem_raporu_susmasi_s42(self):
        # Ü14 (A7 s42): kalem raporlarında tek kuyruk ↔ M13 kalem dağılımı ayrışan carinin raporu `susmalar`'da (kural S192); toplamlar aynı
        s = next(dict(x, **E.TANIM) for x in E.SENARYOLAR if x["ad"].startswith("s42-"))
        r = M.kos(s)
        sus = sorted(x["rapor"] for x in r.get("susmalar", []) if x["kural"] == "S192" and x["cari"] == "C1")
        self.assertEqual(sus, ["acik", "g2", "g3", "h2", "h3"])
        self.assertEqual(sum(a["kalan"] for a in r["raporlar"]["acik"]), 120000)

    def test_A6_S198_127_eslestirme_hedefi_olamaz(self):
        # Ü16: 127 (carisiz taksit kartlarının alt defter hesabı) eşleştirmede hedef olamaz
        r = M.kos(senaryo([o("kasa_acilis", "2026-01-01", tutar=1000), o("acilis_eslestir", "2026-01-31", satirlar=[{"hesap": "127", "alacak": 100}]),
                           o("acilis_eslestir", "2026-01-31", satirlar=[{"hesap": "500", "alacak": 100}]), E.MZ("mz", "2026-01-01", "2026-01-31")]))
        self.assertEqual([x["kod"] for x in r["redler"]], ["ESLESTIRME_HESAP"])
        self.assertEqual(r["raporlar"]["mz"]["satirlar"]["519"]["bakiye"], -900)

    def test_EK2_36_127_ters_bakiye_brut(self):
        # Ü16 (S198 = A): s62'nin 127 dişi — 127 kart (alt hesap) bazında brüt, alacaklı 127 Pasif III.D; bakiye eşleştirmeyle kurulamadığı için deftere ELLE fiş konur
        m = M.Model(senaryo([o("kasa_acilis", "2026-01-01", tutar=100000)]))
        m.kos()
        d = m.canli
        d.fis_ekle("2026-01-01", 0, "test_127", [M.L("127.K1", -5000), M.L("127.K2", 8000), M.L("500", -103000), M.L("519", 100000)])
        b = d.bilanco("2026-01-01")
        self.assertEqual((b["aktif"]["I.A"], b["aktif"]["I.C"], b["pasif"]["III.D"], b["pasif"]["V.A"], b["aktif_toplam"], b["pasif_toplam"]),
                         (100000, 8000, 5000, 103000, 108000, 108000))
        self.assertEqual((b["detay"]["III.D"]["127.K1"], b["detay"]["I.C"]["127.K2"]), (5000, 8000))

    def test_A7_s93_2_4_9_S14_susar(self):
        # Ü17: eski s93'ün olayları — 2.4.9 kuralıyla donan dönemde şüpheli caride faturaya bağlı çek (S14 adayı) → kâhin susar
        self.sus([o("kasa_acilis", "2026-01-01", tutar=10000), o("satis_faturasi", "2026-02-01", id="F1", cari="C1", M=10000, K=0),
                  o("supheliye_al", "2026-03-01", id="SA1", cari="C1", tutar=10000),
                  o("tahsilat", "2026-03-10", id="P1", cari="C1", yol="cek", evrak="CK1", tutar=4000, fatura="F1"),
                  o("donem_kilitle", tarih="2026-03-31", kural="2.4.9"), o("kural_farki_duzelt")], "s93")

    def test_A7_P1b_kart_iadesi_kart_odemesi_gerekir(self):
        # Ü18: müşteride Kredi Kartına İade yalnız caride kartla Ödeme varsa — yoksa kurulamaz giriş (kâhin susar); varsa değer; tedarikçide P1-b yok
        f = o("satis_faturasi", "2026-03-01", id="F1", cari="C1", M=1000, K=0)
        self.sus([f, o("tahsilat", "2026-03-05", cari="C1", yol="kart", kart="KK1", tutar=100)], "P1-b")
        yev, _ = yevmiye([o("odeme", "2026-01-05", cari="C1", yol="kart", kart="KK1", tutar=50), f,
                          o("tahsilat", "2026-03-05", cari="C1", yol="kart", kart="KK1", tutar=100, fatura="F1")])
        self.assertEqual(satirlar(yev[-1]), {"309.KK1": 100, "120|C1": -100})
        yev, _ = yevmiye([o("tahsilat", "2026-03-05", cari="T1", yol="kart", kart="KK1", tutar=100)])
        self.assertEqual(satirlar(yev[-1]), {"309.KK1": 100, "320|T1": -100})

    def test_A7_S155_taksit_tahsilati_ve_oteki_turler(self):
        # Ü20: şüpheli caride taksit kartı tahsilatının 120'ye düşen kısmı sınırda (gün ölçüsü; toplamla ayrışırsa susar); öbür türlerde toplam 120 eksiye inerse susar
        bas = [o("satis_faturasi", "2026-01-04", id="F7", cari="C3", M=1000, K=0), o("supheliye_al", "2026-01-05", id="SB", cari="C3", tutar=800),
               o("taksit_karti", "2026-01-12", id="TK3", cari="C3", kaynak="yeni_borc", toplam=300, taksitler=[{"vade": "2026-02-12", "tutar": 300}])]
        r = M.kos(senaryo(bas + [o("tahsilat", "2026-01-18", cari="C3", yol="havale", banka="B1", tutar=500, taksit_karti="TK3"),
                                 E.MZ("mz", "2026-01-01", "2026-01-31")]))
        self.assertEqual((r["redler"], r["raporlar"]["mz"]["satirlar"].get("120|C3", {}).get("bakiye", 0)), ([], 0))
        r = M.kos(senaryo(bas + [o("tahsilat", "2026-01-18", cari="C3", yol="havale", banka="B1", tutar=501, taksit_karti="TK3"),
                                 E.MZ("mz", "2026-01-01", "2026-01-31")]))
        self.assertEqual(([x["kod"] for x in r["redler"]], r["raporlar"]["mz"]["satirlar"]["120|C3"]["bakiye"]), (["SUPHELI_NORMAL_ASIM"], 500))
        # gün ölçüsü (18.01'de 500) ↔ toplam (sonraki Borç Yaz 200 ile 700) ayrı sonuç → susar (bakım 12 KULLANICIYA SORULMALI 4)
        self.sus(bas + [o("borc_yaz", "2026-01-25", cari="C3", tutar=200, aciklama="Fark"),
                        o("tahsilat", "2026-01-18", cari="C3", yol="havale", banka="B1", tutar=600, taksit_karti="TK3")], "S155")
        # şüpheli kaydından ÖNCE tarihli serbest tahsilat (K3 dışında, 120'ye) toplam 120'yi eksiye indiriyor, şüpheli açık → susar
        self.sus(bas[:2] + [o("tahsilat", "2026-01-04", cari="C3", yol="havale", banka="B1", tutar=300)], "S155")

    def test_A7_S120_elle_borclar(self):
        # Ü21: Mevcut Borç kartı — S110 (karta eşit tek elle borç), S120 A örnekleri (a) (b) (c); kâhinin sustuğu üç durum
        def kart(ols, toplam):
            return M.kos(senaryo(ols + [o("taksit_karti", "2026-02-01", id="TK", cari="C1", kaynak="mevcut_borc", toplam=toplam,
                                          taksitler=[{"vade": "2026-03-01", "tutar": toplam}]),
                                        E.R("ak", "acik_kalemler", cari="C1", tarih="2026-02-02")]))
        F = lambda t, M_: o("satis_faturasi", t, id="F", cari="C1", M=M_, K=0)
        B = lambda i, t, x: o("borc_yaz", t, id=i, cari="C1", tutar=x, aciklama="Fark")
        # (a) F 600 + X 500 + Y 700, kart 900 → X 500 + Y'nin 400'ü kartta; açık F 600 + Y 300
        r = kart([F("2026-01-05", 600), B("X", "2026-01-10", 500), B("Y", "2026-01-15", 700)], 900)
        self.assertEqual(self.kalemler(r, "ak"), [("borc:Y", 300), ("fatura:F", 600), ("kart:TK", 900)])
        # (b) elle E 900 + F 600, kart 600 → açık E 300 + F 600
        r = kart([B("E", "2026-01-05", 900), F("2026-01-10", 600)], 600)
        self.assertEqual(self.kalemler(r, "ak"), [("borc:E", 300), ("fatura:F", 600), ("kart:TK", 600)])
        # (c) elle E 900 + F 600, kart 500 → açık E 400 + F 600
        r = kart([B("E", "2026-01-05", 900), F("2026-01-10", 600)], 500)
        self.assertEqual(self.kalemler(r, "ak"), [("borc:E", 400), ("fatura:F", 600), ("kart:TK", 500)])
        # S110: karta eşit TEK elle borç (E1 500) — daha eski E2 300 açık kalır
        r = kart([B("E2", "2026-01-05", 300), F("2026-01-06", 600), B("E1", "2026-01-07", 500)], 500)
        self.assertEqual(self.kalemler(r, "ak"), [("borc:E2", 300), ("fatura:F", 600), ("kart:TK", 500)])
        # açık borç ≤ kart: M1e aynen (hepsi) — F 600 + E 300 = 900
        r = kart([F("2026-01-05", 600), B("E", "2026-01-10", 300)], 900)
        self.assertEqual(self.kalemler(r, "ak"), [("kart:TK", 900)])
        # bakım 14 (S200 = A, README İ1): elle borçlar kart tutarından az → önce elle, eksik kısım faturadan (bakım 13'te SUS idi — KULLANICIYA SORULMALI 1)
        r = kart([B("E", "2026-01-05", 300), F("2026-01-10", 600)], 500)
        self.assertEqual(self.kalemler(r, "ak"), [("fatura:F", 400), ("kart:TK", 500)])
        # SUS: fatura olmayan başka borç kalemi; karta eşit iki elle kalem (KULLANICIYA SORULMALI 2)
        for ols, top in (([o("cari_acilis", "2026-01-01", cari="C1", yon="borc", tutar=400), F("2026-01-10", 600)], 500),
                         ([B("E1", "2026-01-05", 500), B("E2", "2026-01-06", 500), F("2026-01-10", 600)], 500)):
            with self.assertRaises(AssertionError) as c:
                kart(ols, top)
            self.assertIn("S120", str(c.exception))


class Bakim14(unittest.TestCase):
    """Kâhin bakımı 14 (README İ1–İ9): S200, S210 / S211, S213, S220 — beklenenler kararların sözünden ELLE."""

    @staticmethod
    def kalemler(r, ad):
        return sorted((x["k"], x["kalan"]) for x in r["raporlar"][ad])

    def sus(self, ols, metin):
        with self.assertRaises(AssertionError) as c:
            M.kos(senaryo(ols + [E.MZ("mz", "2026-01-01", "2026-12-31")]))
        self.assertIn(metin, str(c.exception))

    @staticmethod
    def F(i, t, M_, v=None, c="C1"):
        return o("satis_faturasi", t, id=i, cari=c, M=M_, K=0, **({"vade": v} if v else {}))

    @staticmethod
    def B(i, t, x, c="C1"):
        return o("borc_yaz", t, id=i, cari=c, tutar=x, aciklama="Fark")

    def test_S200_elle_once_eksik_faturadan(self):
        # İ1 (S200 = A): bakım 13'ün SUS'u ("elle borçlar kart tutarından az") artık DEĞER
        def kart(ols, toplam):
            return M.kos(senaryo(ols + [o("taksit_karti", "2026-02-01", id="TK", cari="C1", kaynak="mevcut_borc", toplam=toplam,
                                          taksitler=[{"vade": "2026-03-01", "tutar": toplam}]),
                                        E.R("ak", "acik_kalemler", cari="C1", tarih="2026-02-02"), E.R("af", "acik_faturalar", cari="C1", tarih="2026-02-02")]))
        # bakım 13'te susan örnek: E 300 + F 600, kart 500 → E 300 + F'nin 200'ü; açık F 400, kart tutarı 500 aynen
        r = kart([self.B("E", "2026-01-05", 300), self.F("F", "2026-01-10", 600)], 500)
        self.assertEqual(self.kalemler(r, "ak"), [("fatura:F", 400), ("kart:TK", 500)])
        self.assertEqual([(x["fatura"], x["kalan"]) for x in r["raporlar"]["af"]], [("F", 400)])
        # elle borç hiç yok: F1 600 (belge 05.01, vade 20.03) + F2 400 (belge 10.01, vade 15.02), kart 500 → M1e S2 (vade önce): F2 400 + F1'in 100'ü → açık F1 500
        r = kart([self.F("F1", "2026-01-05", 600, "2026-03-20"), self.F("F2", "2026-01-10", 400, "2026-02-15")], 500)
        self.assertEqual(self.kalemler(r, "ak"), [("fatura:F1", 500), ("kart:TK", 500)])
        # iki elle borç + fatura: E1 100 (12.01), E2 150 (08.01), F 600 (05.01), kart 400 → E2 150 + E1 100 + F'nin 150'si → açık F 450
        r = kart([self.F("F", "2026-01-05", 600), self.B("E2", "2026-01-08", 150), self.B("E1", "2026-01-12", 100)], 400)
        self.assertEqual(self.kalemler(r, "ak"), [("fatura:F", 450), ("kart:TK", 400)])
        # SUS kalır (bakım 13 KS 2 — yinelenmez): fatura / Borç Yaz dışı borç kalemi; karta eşit iki elle kalem
        for ols, top in (([o("cari_acilis", "2026-01-01", cari="C1", yon="borc", tutar=400), self.F("F", "2026-01-10", 600)], 500),
                         ([self.B("E1", "2026-01-05", 500), self.B("E2", "2026-01-06", 500), self.F("F", "2026-01-10", 600)], 500)):
            with self.assertRaises(AssertionError) as c:
                kart(ols, top)
            self.assertIn("S120", str(c.exception))

    def _s210(self, son, kartsiz_tahsilat=False):
        T3 = [{"vade": "2026-05-01", "tutar": 300}, {"vade": "2026-06-01", "tutar": 300}, {"vade": "2026-07-01", "tutar": 300}]
        ols = [self.B("BY", "2026-03-01", 400), self.F("F", "2026-03-10", 500),
               o("taksit_karti", "2026-03-15", id="TK", cari="C1", kaynak="mevcut_borc", toplam=900, taksitler=T3)]
        if not kartsiz_tahsilat:
            ols.append(o("tahsilat", "2026-04-05", id="P", cari="C1", yol="nakit", tutar=300, taksit_karti="TK"))
        return ols + son

    def test_S210_S211_kart_kapanir(self):
        rap = [E.R("ak", "acik_kalemler", cari="C1", tarih="2026-04-20"), E.R("kt", "kartlar", cari="C1", tarih="2026-04-20"),
               E.R("g", "gecikmis", cari="C1", tarih="2026-04-20"), E.MZ("mz", "2026-01-01", "2026-04-30")]
        # İ2 (S210'un örneği): kart kapanır, BY kendi vadesiyle, 300 avans → BY açık 100, gecikmiş 100; bakiye 100
        r = M.kos(senaryo(self._s210([o("iptal", "2026-04-15", kaynak="F")] + rap)))
        self.assertEqual(self.kalemler(r, "ak"), [("borc:BY", 100)])
        self.assertEqual(r["raporlar"]["kt"], {"TK": {"kapali": True, "taksitler": []}})
        self.assertEqual(r["raporlar"]["g"]["gecikmis"], 100)
        self.assertEqual(r["raporlar"]["mz"]["satirlar"]["120|C1"]["bakiye"], 100)
        self.assertTrue(M.tumu_tuttu(r["degismezler"]), r["degismezler"])
        # İ3 (çok kalemli + tahsilatsız): kart kapanır, BY 400 açık (vade 01.03) → gecikmiş 400
        r = M.kos(senaryo(self._s210([o("iptal", "2026-04-15", kaynak="F")] + rap, kartsiz_tahsilat=True)))
        self.assertEqual(self.kalemler(r, "ak"), [("borc:BY", 400)])
        self.assertEqual(r["raporlar"]["kt"], {"TK": {"kapali": True, "taksitler": []}})
        self.assertEqual(r["raporlar"]["g"]["gecikmis"], 400)
        # S211'in örneği: F 900 → kart 900 → F iptal → kart kapanır, kuyruk boş
        r = M.kos(senaryo([self.F("F", "2026-03-10", 900),
                           o("taksit_karti", "2026-03-15", id="TK", cari="C1", kaynak="mevcut_borc", toplam=900, taksitler=[{"vade": "2026-05-01", "tutar": 900}]),
                           o("iptal", "2026-04-15", kaynak="F")] + rap))
        self.assertEqual(r["raporlar"]["ak"], [])
        self.assertEqual(r["raporlar"]["kt"], {"TK": {"kapali": True, "taksitler": []}})
        self.assertEqual(r["raporlar"]["g"]["gecikmis"], 0)
        # iptal edilmeyen faturayı içine almış kart AÇIK kalır (yalnız iptal edilen faturanın kartı kapanır): C1'in kartı F, C3'ün kartı F3; yalnız F iptal
        r = M.kos(senaryo([self.F("F", "2026-03-10", 900), self.F("F3", "2026-03-11", 600, c="C3"),
                           o("taksit_karti", "2026-03-15", id="TK", cari="C1", kaynak="mevcut_borc", toplam=900, taksitler=[{"vade": "2026-05-01", "tutar": 900}]),
                           o("taksit_karti", "2026-03-15", id="TK3", cari="C3", kaynak="mevcut_borc", toplam=600, taksitler=[{"vade": "2026-05-01", "tutar": 600}]),
                           o("iptal", "2026-04-15", kaynak="F"), E.R("kt3", "kartlar", cari="C3", tarih="2026-04-20")]))
        self.assertEqual(r["raporlar"]["kt3"], {"TK3": {"kapali": False, "taksitler": [{"vade": "2026-05-01", "tutar": 600, "kalan": 600}]}})

    def test_S210_silme_karar4_aynen(self):
        # KULLANICIYA SORULMALI 1: Sil (İptal Et değil) → karar (4) R4 AYNEN: kart BY 400 kadar kalır, 500 en erken taksitlerden küçülür (05.01 300 → 0, 06.01 300 → 100);
        # kart tahsilatı 300 kartta: 06.01 100 + 07.01'in 200'ü → kart kalanı 100 (07.01)
        r = M.kos(senaryo(self._s210([o("sil", kaynak="F"), E.R("kt", "kartlar", cari="C1", tarih="2026-04-20"),
                                      E.R("g", "gecikmis", cari="C1", tarih="2026-04-20")])))
        self.assertEqual(r["raporlar"]["kt"], {"TK": {"kapali": False, "taksitler": [{"vade": "2026-06-01", "tutar": 100, "kalan": 0},
                                                                                     {"vade": "2026-07-01", "tutar": 300, "kalan": 100}]}})
        self.assertEqual(r["raporlar"]["g"]["gecikmis"], 0)

    def test_S210_sinir_susar(self):
        # KULLANICIYA SORULMALI 2: (a) iptalden önce Kartı Kapat; (b) carinin şüpheli kaydı var; (c) iptalden sonra kapanmış karta tahsilat / Kartı Kapat
        self.sus(self._s210([o("taksit_kapat", "2026-04-10", kart="TK"), o("iptal", "2026-04-15", kaynak="F")]), "S210")
        self.sus(self._s210([o("supheliye_al", "2026-04-06", id="SA", cari="C1", tutar=100), o("iptal", "2026-04-15", kaynak="F")]), "S210")
        self.sus(self._s210([o("iptal", "2026-04-15", kaynak="F"), o("tahsilat", "2026-04-25", cari="C1", yol="nakit", tutar=50, taksit_karti="TK")]), "S210")
        self.sus(self._s210([o("iptal", "2026-04-15", kaynak="F"), o("taksit_kapat", "2026-04-25", kart="TK")]), "S210")

    def test_S213_acik_faturalar_supheli_ve_degersiz_susmasi(self):
        # İ4: şüpheliye alınan kısım Açık Faturalar'da kalır (CH + şüpheli kalanı); karşılık kalanı değiştirmez; Değersiz yazılan carinin raporu `susmalar`'a (S213)
        ols = [self.F("F1", "2026-02-01", 1000, "2026-03-01"), self.F("F2", "2026-02-10", 500, "2026-04-10"), self.F("F3", "2026-02-15", 400, "2026-03-15", c="C3"),
               o("supheliye_al", "2026-05-01", id="SA", cari="C1", tutar=1200), o("supheliye_al", "2026-05-01", id="SC", cari="C3", tutar=300),
               o("karsilik_ayir", "2026-05-02", cari="C1", tutar=500, kayit="SA"),
               E.R("af1", "acik_faturalar", cari="C1", tarih="2026-05-03"), E.R("af3a", "acik_faturalar", cari="C3", tarih="2026-05-03"),
               o("karsilik_ayir", "2026-05-03", cari="C3", tutar=300, kayit="SC"), o("degersiz_yaz", "2026-05-04", cari="C3", kayit="SC"),
               E.R("af3", "acik_faturalar", cari="C3", tarih="2026-05-05")]
        r = M.kos(senaryo(ols))
        self.assertEqual([(x["fatura"], x["kalan"]) for x in r["raporlar"]["af1"]], [("F1", 1000), ("F2", 500)])
        # C3: F3 400 → şüpheliye 300 (F3'ün 300'ü) → Açık Faturalar F3 400 (CH 100 + şüpheli 300)
        self.assertEqual([(x["fatura"], x["kalan"]) for x in r["raporlar"]["af3a"]], [("F3", 400)])
        sus = [x for x in r.get("susmalar", []) if x.get("kural") == "S213"]
        self.assertEqual([(x["rapor"], x["cari"]) for x in sus], [("af3", "C3")])

    def test_S220_kismen_odenmis_ve_ayni_gun_vadeli(self):
        # İ8: kısmen ödenmiş önceden gecikmiş taksit (kalanıyla kendi vadesinde); vadesi kapanış günü olan taksit kapanış kalemine (o gün gecikmiş değil)
        T = [{"vade": "2026-03-01", "tutar": 300}, {"vade": "2026-04-01", "tutar": 300}, {"vade": "2026-04-10", "tutar": 300}]
        r = M.kos(senaryo([o("taksit_karti", "2026-01-15", id="TK", cari="C1", kaynak="yeni_borc", toplam=900, taksitler=T),
                           o("tahsilat", "2026-03-01", cari="C1", yol="nakit", tutar=400, taksit_karti="TK"),
                           o("taksit_kapat", "2026-04-10", kart="TK"),
                           E.R("g0", "gecikmis", cari="C1", tarih="2026-04-10"), E.R("g1", "gecikmis", cari="C1", tarih="2026-04-11")]))
        self.assertEqual((r["raporlar"]["g0"]["gecikmis"], r["raporlar"]["g0"]["detay"]),
                         (200, [{"kalem": "kart_kalani:TK", "vade": "2026-04-01", "kalan": 200}]))
        self.assertEqual((r["raporlar"]["g1"]["gecikmis"], [(x["vade"], x["kalan"]) for x in r["raporlar"]["g1"]["detay"]]),
                         (500, [("2026-04-01", 200), ("2026-04-10", 300)]))


# ------------------------------------------------------------------------------------------------ elle senaryolar

# ------------------------------------------------------------------------------------------------ kâhin bakımı K-D (2.5.1; README "Kâhin bakımı K-D")
class BakimKD(unittest.TestCase):
    """Kâhin bakımı K-D (README KD1–KD26): devir kararları S-1 / S-2 / S-3 = A ve BAŞ MİMAR §2 (1)–(7) — beklenenler kararların sözünden ELLE."""

    @staticmethod
    def model(olaylar, **ek):
        m = M.Model(senaryo(olaylar, **ek))
        r = m.kos()
        return m, r

    def test_KD2_aktarim_M4_kapanmamis_yildan_once_eskiden_yeniye(self):
        # 2026 kârı 100000 (devir K = 2026) → 2027 kârı 50000 (2027 devredilmedi) → 2028 kârı 20000, devir K = 2028:
        # K günü sıra: Önceki Yıl Sonucu Fişi (2026) [aktarım 590 → 570.2026] → Önceki Yıl Sonucu Fişi (2027) [M4: sonuç hesapları → 570.2027] → kapanış
        m, r = self.model([o("satis_faturasi", "2026-03-01", id="F1", cari="C1", M=100000, K=0), o("devir", K="2026-12-31", ad="d26"),
                           o("satis_faturasi", "2027-03-01", id="F2", cari="C1", M=50000, K=0),
                           o("satis_faturasi", "2028-03-01", id="F3", cari="C1", M=20000, K=0),
                           E.BIL("b28", "2028-06-30"), o("devir", K="2028-12-31", ad="d28"), E.BIL("b29", "2029-01-01")])
        self.assertEqual(r["redler"], [])
        b28 = r["raporlar"]["b28"]
        self.assertEqual((b28["onceki_yil_dagitilmamis"], b28["gecmis_yillar_kapanmamis"], b28["donem_net_kari"]), ({"2026": 100000}, 50000, 20000))
        a = m.arsivler[-1]
        oy = [f for f in sorted(a.fisler, key=lambda f: f.seq) if f.tur == "onceki_yil_sonucu"]
        self.assertEqual([(f.ek["yil"], bool(f.ek.get("aktarim"))) for f in oy], [(2026, True), (2027, False)])
        self.assertEqual(sorted((s["h"], s["b"] - s["a"]) for s in oy[0].satirlar), [("570.2026", -100000), ("590", 100000)])
        d28 = r["raporlar"]["d28"]
        self.assertEqual((d28["kapanis"]["aktarim"], d28["kapanis"]["onceki_yil"]["2027"]["R"], d28["kapanis"]["sonuc"]), ({"2026": 100000}, 50000, 20000))
        self.assertEqual({k: d28["yeni_acilis"].get(k) for k in ("570.2026", "570.2027", "590")}, {"570.2026": -100000, "570.2027": -50000, "590": -20000})
        self.assertTrue(M.tumu_tuttu(r["devirler"][-1]["degismezler"]), r["devirler"][-1]["degismezler"])
        b29 = r["raporlar"]["b29"]
        self.assertEqual((b29["pasif"]["V.D"], b29["pasif"].get("V.F", 0)), (170000, 0))

    def test_KD3_S2_bekleyen_aday_tarihinden_bagimsiz_durdurur(self):
        # kararın sözü: "listede onay bekleyen kayıt varken" — adayın tarihi K'den sonra da olsa (göçte gelen yeni yıl kaydı) devir durur
        m, r = self.model([o("borc_yaz", "2027-01-05", id="BY9", cari="C1", tutar=1000, aciklama="Açılış bakiyesi", yedekten=True),
                           o("satis_faturasi", "2026-05-01", cari="C3", M=5000, K=0), o("devir", K="2026-12-31", ad="d")])
        self.assertEqual([x["kod"] for x in r["redler"]], ["DEVIR_ACILIS_OLABILIR"])
        self.assertEqual((m.devirler, m.arsivler), ([], []))

    def test_KD4_S3_alt_defter_farki_ve_yeni_yila_dusen_fis_durdurur(self):
        # K-D 2 (README KD2-2, KD2-3): K-D'nin iki susması kalktı — S-KD-1 = A ve S-KD-2 = A ile ikisi de devir REDDİ
        # (a) yalnız alt defter farkı (120 ↔ 128; B14: fişle düzeltilmez) → RED DEVIR_KURAL_FARKI_ALT_DEFTER — test_B14 düzeni (donmuş deftere elle)
        temel = [o("satis_faturasi", "2026-02-01", id="F1", cari="C1", M=10000, K=0), o("supheliye_al", "2026-03-01", id="SA1", cari="C1", tutar=10000),
                 o("tahsilat", "2026-03-10", id="P1", cari="C1", yol="cek", evrak="CK1", tutar=4000, fatura="F1")]
        m, _ = self.model(temel)
        d = m.canli
        d.donmus = [M.Madde(x.id, x.tarih, x.sinif, x.seq, x.kaynak, x.tur,
                            [dict(sat, h="120") if sat["h"] == "128" else sat for sat in x.satirlar] if x.kaynak == "P1" else x.satirlar, x.ek)
                    for x in d.gecis().maddeler if x.tarih <= "2026-03-31"]
        d.donmus_sinir, d.donmus_kural, d.kilit = "2026-03-31", "2.4.9", "2026-03-31"
        d.degisti()
        with self.assertRaises(M.Red) as c:
            m.devir({"K": "2026-12-31"})
        self.assertEqual((c.exception.kod, c.exception.nedenler), ("DEVIR_KURAL_FARKI_ALT_DEFTER", ["DEVIR_KURAL_FARKI_ALT_DEFTER"]))
        self.assertEqual((m.devirler, m.arsivler), ([], []))
        # (b) kilit K'ye dayanmış: fiş ilk açık güne (K+1) düşer → RED (S-KD-2 = A): fişsiz iki neden, fişten sonra yalnız "fiş yeni yılda"
        ols = [o("evrak_acilis", "2026-01-01", evrak="CK1", evrak_turu="cek", yon="alinan", durum="portfoy", tutar=3000, cari="C1"),
               o("donem_kilitle", tarih="2026-12-31", kural="2.4.9"), o("devir", K="2026-12-31", ad="d0")]
        m, r = self.model(ols)
        self.assertEqual([(x["kod"], x["nedenler"]) for x in r["redler"]], [("DEVIR_KURAL_FARKI", ["DEVIR_KURAL_FARKI", "DEVIR_KURAL_FARKI_YENI_YIL"])])
        m, r = self.model(ols + [o("kural_farki_duzelt"), o("devir", K="2026-12-31", ad="d")])
        self.assertEqual([x["nedenler"] for x in r["redler"]], [["DEVIR_KURAL_FARKI", "DEVIR_KURAL_FARKI_YENI_YIL"], ["DEVIR_KURAL_FARKI_YENI_YIL"]])
        self.assertEqual(m.devirler, [])

    def test_KD9_excel_yukleme_K_sonrasi_kayit_tarihiyle(self):
        # K-D 2 (S-KD-3 = B, README KD2-4): kararın örneği — Kayıt Tarihi 20.12.2026, yükleme 03.01.2027, kart 9.000 → kart ve madde ESKİ yılda, yeni yıla devir
        # açılışıyla (K-D'de kâhin susuyordu)
        ols = [o("taksit_excel", "2026-12-20", id="EX1", cari="C1", toplam=900000, odenen=0, yukleme_ani="2027-01-03T10:00:00+03:00",
                 taksitler=[{"vade": "2027-02-01", "tutar": 900000}]), o("devir", K="2026-12-31", ad="d")]
        m, r = self.model(ols)
        self.assertEqual(r["redler"], [])
        d = r["raporlar"]["d"]
        self.assertEqual((d["arsiv_kapanis"].get("120|C1"), d["yeni_acilis"].get("120|C1"), d["yeni_acilis"].get("519")), (900000, 900000, -900000))
        self.assertTrue(M.tumu_tuttu(r["devirler"][0]["degismezler"]), r["devirler"][0]["degismezler"])

    def test_KD13_yeni_yilda_hesapsiz_hareket_susar(self):
        # yeni yılda banka hesabının açılışı devir açılışı (K+1) → yeni yılın hesapsız hareketi sınırdan önce olamaz → Hesabı Atanmamış → kâhin SUSAR
        with self.assertRaises(AssertionError) as c:
            self.model([o("banka_acilis", "2026-01-01", banka="B1", tutar=1000), o("devir", K="2026-12-31"),
                        o("hesapsiz_hareket", "2027-02-01", cari="C1", yon="tahsilat", tutar=100)])
        self.assertIn("S179", str(c.exception))

    def test_KD23_geri_al_yeniden_devir_raporu_ayni(self):
        ols = [o("kasa_acilis", "2026-01-01", tutar=5000), o("satis_faturasi", "2026-06-01", id="F1", cari="C1", M=3000, K=0, vade="2027-01-31"),
               o("borc_yaz", "2026-12-01", id="BY1", cari="C3", tutar=700, aciklama="Fark"), o("odeme_sozu", "2026-12-15", cari="C3", soz_tarihi="2027-01-10"),
               o("satis_faturasi", "2027-01-05", id="F2", cari="C1", M=1000, K=0)]
        _, r = self.model(ols + [o("devir", K="2026-12-31", ad="d1"), o("devri_geri_al", ad="g"), o("devir", K="2026-12-31", ad="d2")])
        self.assertEqual(r["raporlar"]["g"]["kaybolan_hareketler"], [])
        self.assertEqual(r["raporlar"]["d1"], r["raporlar"]["d2"])
        _, r1 = self.model(ols + [o("devir", K="2026-12-31", ad="d2"), E.R("h", "hatirlatma", tarih="2027-01-05")])
        _, r2 = self.model(ols + [o("devir", K="2026-12-31", ad="d1"), o("devri_geri_al", ad="g"), o("devir", K="2026-12-31", ad="d2"),
                                  E.R("h", "hatirlatma", tarih="2027-01-05")])
        self.assertEqual(r1["raporlar"]["h"], r2["raporlar"]["h"])
        self.assertEqual(r2["raporlar"]["h"]["odeme_sozu_var"], {"C3": 700})

    def test_KD5_KD6_iki_secenek_ayni_sayilar(self):
        # BM§2 (1): "Borç ve Alacakları Aktar" ile "Sadece Bakiyeyi Aktar" arasında gecikmiş, kalan ve bakiye AYNI (fark yalnız ekstre satırlarında)
        s = U.uret(1, yogunluk=1)                      # mutasyon süresi için düşük yoğunluk (README K-D)
        x = copy.deepcopy(s)
        for ol in x["olaylar"]:
            if ol["tur"] == "devir":
                self.assertEqual(ol["secenek"], "borc_alacak")
                ol["secenek"] = "sadece_bakiye"
        r1, r2 = M.kos(s), M.kos(x)
        for ad in ("gec_ocak", "gec_son", "bil_yeni", "mz_yeni", "gt_yeni"):
            self.assertEqual(r1["raporlar"][ad], r2["raporlar"][ad], ad)
        a1, a2 = r1["raporlar"]["devir"]["acilis"], r2["raporlar"]["devir"]["acilis"]
        self.assertEqual((a1["acik_kalemler"], a1["cariler"], a1["kartlar"]), (a2["acik_kalemler"], a2["cariler"], a2["kartlar"]))
        self.assertNotEqual(a1["ekstre"], a2["ekstre"])

    def test_KD7_soz_tasinmazsa_degismez_yakalar(self):
        m, r = self.model([o("satis_faturasi", "2026-10-01", cari="C1", M=5000, K=0, vade="2026-11-01"),
                           o("odeme_sozu", "2026-12-15", cari="C1", soz_tarihi="2027-01-20"), o("devir", K="2026-12-31")])
        self.assertEqual(r["devirler"][0]["degismezler"]["soz_hatirlatma_ayni"], [])
        kayit, yeni, arsiv = m.devirler[0], m.canli, m.arsivler[0]
        yeni.sozler = []
        yeni.degisti()
        d = M.devir_degismezleri(arsiv, yeni, kayit["K"], None, kayit["id"], devirsiz=M.kilitli_kopya(kayit["yedek"], yeni.kilit))
        self.assertTrue(d["soz_hatirlatma_ayni"])

    def test_KD18_590_yalniz_K_yili_degismezinin_disi(self):
        # EK-1 §4 (6) "590 / 591 = yalnız K yılı" (README KD2): ikinci devrin arşivine K tarihli fazladan 590 satırı konunca (aktarım fişleri aynı kalır) m4 yakalar
        m, r = self.model([o("satis_faturasi", "2026-06-01", cari="C1", M=1000, K=0), o("devir", K="2026-12-31"),
                           o("satis_faturasi", "2027-06-01", cari="C1", M=800, K=0), o("devir", K="2027-12-31")])
        kayit, arsiv, yeni = m.devirler[-1], m.arsivler[-1], m.canli
        self.assertEqual(r["devirler"][-1]["degismezler"]["m4_m6_kapanis"], [])
        arsiv.fis_ekle("2027-12-31", 3, "elle", [M.Bo("519", 10), M.Al("590", 10)])
        d = M.devir_degismezleri(arsiv, yeni, kayit["K"], None, kayit["id"], devirsiz=M.kilitli_kopya(kayit["yedek"], yeni.kilit),
                                 kapanis=kayit["kapanis"], acilis=kayit["acilis"])
        self.assertTrue(any("yalnız K yılı" in x for x in d["m4_m6_kapanis"]), d["m4_m6_kapanis"])

    def test_KD9_devir_tabani_degismezi_disi(self):
        m, r = self.model([o("satis_faturasi", "2026-05-01", cari="C1", M=1000, K=0), o("devir", K="2026-12-31")])
        self.assertEqual(r["degismezler"]["canli"]["devir_tabani"], [])
        m.canli.fis_ekle("2026-12-31", 1, "elle", [M.Bo("100", 10), M.Al("649", 10)])
        self.assertTrue(M.degismezler(m.canli, "2027-01-01")["devir_tabani"])


class BakimKD2(unittest.TestCase):
    """Kâhin bakımı K-D 2 (README KD2-1 … KD2-8): S-T2-1 = B, S-KD-1 = A, S-KD-2 = A, S-KD-3 = B, ret nedenleri kümesi, S184 / S215, §3 madde 6 — beklenenler ELLE."""

    @staticmethod
    def model(olaylar, **ek):
        m = M.Model(senaryo(olaylar, **ek))
        r = m.kos()
        return m, r

    TEMEL = [o("satis_faturasi", "2026-02-01", id="F1", cari="C1", M=10000, K=0), o("supheliye_al", "2026-03-01", id="SA1", cari="C1", tutar=10000),
             o("tahsilat", "2026-03-10", id="P1", cari="C1", yol="cek", evrak="CK1", tutar=4000, fatura="F1")]

    @staticmethod
    def alt_defter_farkli(m):
        # S-KD-1 kararının örneği: aynı caride müşteri hesabı +4.000 / şüpheli hesabı −4.000 (toplam 0). Alt defter farkı JSON dilinde yalnız S14 ailesinden doğar ve
        # 2.4.9 donmuş dönemde S14 adayı kâhinde SUSAR (bakım 13 Ü17) → test_B14 / K-D düzeni: P1'in donmuş maddesinde 128 yerine 120
        d = m.canli
        d.donmus = [M.Madde(x.id, x.tarih, x.sinif, x.seq, x.kaynak, x.tur,
                            [dict(sat, h="120") if sat["h"] == "128" else sat for sat in x.satirlar] if x.kaynak == "P1" else x.satirlar, x.ek)
                    for x in d.gecis().maddeler if x.tarih <= "2026-03-31"]
        d.donmus_sinir, d.donmus_kural, d.kilit = "2026-03-31", "2.4.9", "2026-03-31"
        d.degisti()
        return d

    def test_SKD1_alt_defter_farki_durdurur_kilidi_ac_yeniden_kilitle_gecer(self):
        m, _ = self.model(self.TEMEL)
        d = self.alt_defter_farkli(m)
        self.assertEqual(d.kural_farki(), {"120|C1": 4000, "128|C1": -4000})
        with self.assertRaises(M.Red) as c:
            m.devir({"K": "2026-12-31"})
        self.assertEqual(c.exception.nedenler, ["DEVIR_KURAL_FARKI_ALT_DEFTER"])
        # kilit yalnız 15.03'e geri alınır: P1 (10.03) donmuş kalır → fark sürer → yine RED
        m._o_donem_kilidi_ac({"tarih": "2026-03-15"}, d)
        self.assertEqual((d.kilit, d.kural_farki()), ("2026-03-15", {"120|C1": 4000, "128|C1": -4000}))
        with self.assertRaises(M.Red):
            m.devir({"K": "2026-12-31"})
        # Kilidi Aç (05.03'e: P1'in günü açılır, donmuş satırı kalkar) → Yeniden Kilitle → fark yok → devir GEÇER; arşivde 120 / 128 ayrımı güncel kuralla
        m._o_donem_kilidi_ac({"tarih": "2026-03-05"}, d)
        self.assertEqual(d.kural_farki(), {})
        m._o_donem_kilitle({"tarih": "2026-03-31"}, d)
        m.devir({"K": "2026-12-31", "ad": "dv"})
        kap = m.raporlar["dv"]["arsiv_kapanis"]
        # F1 10000 → Şüpheliye Al 10000 (120 → 128) → faturaya bağlı çek 4000 şüpheli kısımdan (S14): 128 6000, 120 0
        self.assertEqual((kap.get("128|C1"), kap.get("120|C1", 0)), (6000, 0))
        self.assertTrue(M.tumu_tuttu(m.devirler[0]["degismezler"]), m.devirler[0]["degismezler"])

    def test_SKD1_fark_yokken_ret_yok(self):
        # 2.4.9 kilidi var ama iki kural aynı defteri veriyor (satış faturası) → kural farkı yok → devir GEÇER
        m, r = self.model([o("satis_faturasi", "2026-02-01", cari="C1", M=1000, K=0), o("donem_kilitle", tarih="2026-03-31", kural="2.4.9"),
                           o("devir", K="2026-12-31")])
        self.assertEqual((r["redler"], len(m.devirler)), ([], 1))

    def test_KD2_8_kilit_ac_etkin_fisle_reddedilir_ve_devir_tabani(self):
        # (a) K-D 3 — S-KD2-3 = A (KULLANICI KARARI 27.11 18:16; README KD3-4): etkin Kural Farkı Düzeltme Fişi varken Kilidi Aç REDDEDİLİR ("önce düzeltme fişini ters
        # kaydedin"); hiçbir şey değişmez (K-D 2'de kâhin burada SUSUYORDU — S185)
        ols = [o("evrak_acilis", "2026-01-01", evrak="CK1", evrak_turu="cek", yon="alinan", durum="portfoy", tutar=3000, cari="C1"),
               o("donem_kilitle", tarih="2026-06-30", kural="2.4.9")]
        m, r = self.model(ols + [o("kural_farki_duzelt", id="KF"), o("donem_kilidi_ac")])
        self.assertEqual([x["kod"] for x in r["redler"]], ["KILIDI_AC_DUZELTME_FISI"])
        self.assertEqual((m.canli.kilit, m.canli.donmus_sinir, m.canli.aktif_kf(), m.canli.kural_farki()), ("2026-06-30", "2026-06-30", "KF", {}))
        # fiş ters kaydedilince (S197 = B) açılabilir; kilit tamamen kalkınca donmuş defter de kalkar, fark kalmaz
        m, r = self.model(ols + [o("kural_farki_duzelt", id="KF"), o("fis_ters", fis="KF", tarih="2026-07-01"), o("donem_kilidi_ac")])
        self.assertEqual((r["redler"], m.canli.kilit, m.canli.donmus, m.canli.kural_farki()), ([], None, None, {}))
        # (b) yeni yıl dosyasında kilit devir tabanının (K) altına inmez — BM§2 (6) "kilit kaldırılsa da"
        m, r = self.model([o("satis_faturasi", "2026-02-01", cari="C1", M=1000, K=0), o("devir", K="2026-12-31"), o("donem_kilidi_ac"),
                           o("borc_yaz", "2026-12-30", cari="C1", tutar=10, aciklama="Fark")])
        self.assertEqual((m.canli.kilit, [x["kod"] for x in r["redler"]]), ("2026-12-31", ["KILITLI_DONEM"]))
        # (c) kilitsiz dosyada ya da ileri tarihe açma senaryo hatası
        for x in ([o("donem_kilidi_ac")], [o("donem_kilitle", tarih="2026-03-31"), o("donem_kilidi_ac", tarih="2026-04-30")]):
            with self.assertRaises(AssertionError):
                self.model(x)

    def test_SKD3_yukleme_ani_yok_sayilir(self):
        # S-KD-3 = B: yükleme anı (yalnız hijyen) sayıları değiştirmez — aynı olaylar yükleme anıyla ve anısız koşulunca modelin BÜTÜN çıktısı aynı
        def ol(ani):
            x = o("taksit_excel", "2026-12-20", id="EX1", cari="C1", toplam=900000, odenen=100000, taksitler=[{"vade": "2027-02-01", "tutar": 900000}])
            if ani:
                x["yukleme_ani"] = ani
            return [x, E.MZ("mz", "2026-12-01", "2026-12-31"), o("devir", K="2026-12-31", ad="d"), E.R("g", "gecikmis", cari="C1", tarih="2027-02-02")]
        r0 = M.kos(senaryo(ol(None)))
        for ani in ("2027-01-03T10:00:00+03:00", "2026-12-20T20:59:00Z", "2026-12-31T21:30:00Z"):
            self.assertEqual(M.kos(senaryo(ol(ani))), r0, ani)
        self.assertEqual(r0["raporlar"]["mz"]["satirlar"]["120|C1"]["bakiye"], 800000)

    def test_ST21_devirsiz_es_mahsubu_K_kilidine_cekerse_m2_yakalar(self):
        # S-T2-1 = B (README KD2-1 (ii)): devirsiz eş mahsubu K kilidine ÇEKMEZ. Dişi: eşte mahsup da K kilidiyle yazılmış sayılınca (S24 = A'nın eski geniş okuması)
        # devirli (ayrılmış) ↔ devirsiz ayrışır → m2 değişmezi yakalar
        s = next(x for x in E.SENARYOLAR if x["ad"] == "s136a-kd2-mahsup-k-oncesi-alis-devirli")
        m = M.Model(dict(copy.deepcopy(s), **copy.deepcopy(E.TANIM)))
        m.kos()
        kayit, yeni, arsiv = m.devirler[0], m.canli, m.arsivler[0]
        self.assertEqual(kayit["degismezler"]["m2_gecikmis_ayni"], [])
        es = M.kilitli_kopya(kayit["yedek"], yeni.kilit)
        for k in es.kaynaklar.values():
            if k.tarih > kayit["K"]:
                k.kilit = kayit["K"]
        es.degisti()
        d = M.devir_degismezleri(arsiv, yeni, kayit["K"], None, kayit["id"], devirsiz=es)
        self.assertTrue(d["m2_gecikmis_ayni"])

    def test_ST21_bakiyesi_sifir_carinin_ayrilmis_kalemleri_devir_satirinda(self):
        # S-T2-1 × M12 — K-D 3: S-T5-1 = A (KULLANICI KARARI 27.11 20:12; README KD3-5; K-D 2'de kâhin burada SUSUYORDU): Kasım satışı 400 Aralık'ta bağsız tahsilatla
        # kapandı (K'de bakiye 0); Ocak alışıyla K öncesi satış 150 mahsup → açık satış kalemi 150 taşınır, avans 150 NET DEVİR SATIRINDA (Devir Bakiyesi alacak 150); bakiye 0
        # bakım 21 (README İ21-7, S-KSEML-1 = A): eski sıra (bağsız tahsilat ÖNCE yazılmış) artık RET → sınıfı korumak için S-K3-1 = A sırası: Mahsup Et ÖNCE (S1 400 açık → kabul),
        # 10.12 bağsız tahsilat SONRA (geriye tarihli); kuyruk tarih sırasıyla oynatıldığından sayılar aynı (yalnız yazılış sırası değişti)
        m, r = self.model([o("satis_faturasi", "2026-11-05", id="S1", cari="C3", M=40000, K=0, vade="2026-11-30"),
                           o("alis_faturasi", "2027-01-08", id="A2", cari="C3", fatura_turu="gider", gider_turu="genel", M=15000, K=0),
                           o("mahsup", "2027-01-12", fatura1="S1", fatura2="A2", tutar=15000),
                           o("tahsilat", "2026-12-10", cari="C3", yol="nakit", tutar=40000), o("devir", K="2026-12-31", secenek="sadece_bakiye", ad="d")])
        self.assertEqual(r["redler"], [])
        a = r["raporlar"]["d"]["acilis"]
        self.assertEqual((a["cariler"]["C3"], [(x["k"], x["kalan"]) for x in a["acik_kalemler"]], a["ekstre"]["C3"]["Devir Bakiyesi"]),
                         ({"bakiye": 0, "acilis": -15000}, [("fatura:S1", 15000)], -15000))
        self.assertTrue(M.tumu_tuttu(m.devirler[0]["degismezler"]), m.devirler[0]["degismezler"])

    def test_ret_nedenleri_kumesi_durdurmayan_girmez(self):
        # yalnız durdurmayan durumlar (eksi stok, eksi kasa) → devir GEÇER; K yıl ortası + bugünden ileri → İKİ neden birlikte
        # bakım 16 (README İ16-1, S-D4A2-1 = A): "Aralık KDV mahsubu yapılmamış" artık DURDURUR (DEVIR_KDV_MAHSUBU, aylar ["2026-12"]) — ELLE: önce mahsupsuz deneme RET, Aralık
        # mahsubundan (391 200 → 360 200) sonra devir geçer; eksi stok ve eksi kasa yine kümeye girmez
        ols = [o("satis_faturasi", "2026-12-10", cari="C1", M=1000, K=200, kalemler=[{"urun": "U1", "miktar": 3}]), o("kasa_cikis", "2026-12-11", tutar=50)]
        m, r = self.model(ols + [o("devir", K="2027-06-30", bugun="2027-02-01"), o("devir", K="2026-12-31", ad="d0"), o("kdv_mahsup", ay="2026-12"),
                                 o("devir", K="2026-12-31", ad="d")])
        self.assertEqual([(x["kod"], x["nedenler"]) for x in r["redler"]], [("DEVIR_K_31_ARALIK", ["DEVIR_K_31_ARALIK", "DEVIR_K_GELECEK"]),
                                                                             ("DEVIR_KDV_MAHSUBU", ["DEVIR_KDV_MAHSUBU"])])
        self.assertEqual(r["redler"][1]["aylar"], ["2026-12"])
        self.assertEqual(len(m.devirler), 1)

    def test_KD2_rastgele_tohum_ekleri(self):
        # K-D 2 rastgele ekleri (uretici KD2_TOHUMLAR: hesapsız POS × Devir Kapanışı; tohum 4 / 7'deki Excel kartına K sonrası yükleme anı), düşük yoğunluk: red yok,
        # değişmezler, devir şirketin durumunu değiştirmez (devirsiz eşle son bilanço aktifi ve gecikmiş aynı)
        s = U.uret(U.KD2_TOHUMLAR[0], yogunluk=1)
        self.assertTrue(any(x["tur"] == "hesapsiz_pos" for x in s["olaylar"]) and any(x["tur"] == "devir_kapanisi" for x in s["olaylar"]))
        r = M.kos(s)
        self.assertEqual([x["kod"] for x in r["redler"]], [])
        self.assertTrue(M.tumu_tuttu(r["degismezler"]), r["degismezler"])
        self.assertTrue(M.tumu_tuttu(r["devirler"][0]["degismezler"]), r["devirler"][0]["degismezler"])
        r2 = M.kos(U.devirsiz(s))
        self.assertEqual(r["raporlar"]["bil_yeni"]["aktif"], r2["raporlar"]["bil_yeni"]["aktif"])
        self.assertEqual(r["raporlar"]["gec_ocak"], r2["raporlar"]["gec_ocak"])
        self.assertEqual(r["raporlar"]["gec_son"], r2["raporlar"]["gec_son"])
        self.assertTrue(r["raporlar"]["mz_yeni"]["satirlar"].get("108.00"))


class BakimKD3(unittest.TestCase):
    """Kâhin bakımı K-D 3 (README KD3-1 … KD3-17): S-SUR-1 = B, S-SUR-2 = A, S-UZ-1 = A, S-KD2-3 = A, S-T5-1 = A, karşılaştırmanın yedi maddesi, bakım 2 kalanları —
    beklenenler ELLE."""

    @staticmethod
    def model(olaylar, **ek):
        m = M.Model(senaryo(olaylar, **ek))
        r = m.kos()
        return m, r

    POS = [o("satis_faturasi", "2026-12-01", id="F1", cari="C1", M=50000, K=0, vade="2026-12-15"),
           o("tahsilat", "2026-12-28", id="P1", cari="C1", yol="pos", pos="POS1", tutar=50000, valor="2027-01-04", fatura="F1")]

    def test_SSUR1_kilit_ya_da_devir_capraz_iade_susar(self):
        # KD3-1 (a): tahsilat kilitli dönemde (≤ L), kısmi iadesi kilitten sonra — S11 / karar (3) ile kararın genel sözü iki okuma → kâhin SUSAR (KULLANICIYA SORULMALI 1);
        # devirde tahsilat arşivde, iade yeni yılda — aynı sınıf
        # bakım 17 (README İ17-13): SUS DARALDI — senaryo bütünüyle değil, o carinin kalem raporu susar (`susmalar` kural KD3-1a, rapor None); defter karşılaştırılır
        # bakım 18 (README İ18-1; S-KC37-1 = B, KULLANICI 10.12): SUS yalnız BAĞSIZ (ve taksit kartlı) tahsilatta kalır (KULLANICIYA SORULMALI KS38-1); faturaya BAĞLI tahsilatın
        # iadesi SUS'tan ÇIKTI — fatura kapalı kalır, iade tutarında AYRI borç kalemi (vadesi iade günü). Eski beklenti (bakım 17): bağlı POS'ta da `g` None + KD3-1a susması.
        # bakım 19 (README İ19-1; KULLANICI KS38-1 = A): BAĞSIZ tahsilatta da SUS KALKTI — ELLE: F1 500 bağsız POS 500 ile 28.12'de kapandı (≤ L); 02.01 iade 10 → kapanış
        # değişmez, ayrı kalem odeme:PI0 10 (vade 02.01) → 03.01 gecikmiş 1000, susma yok. Eski beklenti (bakım 17 / 18): `g` None + KD3-1a susması.
        bagsiz = [self.POS[0], o("tahsilat", "2026-12-28", id="P1", cari="C1", yol="pos", pos="POS1", tutar=50000, valor="2027-01-04")]
        for ara in ([o("donem_kilitle", tarih="2026-12-31")], [o("devir", K="2026-12-31", bugun="2027-01-02")]):
            _, r = self.model(bagsiz + ara + [o("pos_iade", "2027-01-02", id="PI0", tahsilat="P1", cari="C1", tutar=1000), E.R("g", "gecikmis", cari="C1", tarih="2027-01-03")])
            self.assertEqual(r["raporlar"]["g"]["detay"], [{"kalem": "odeme:PI0", "vade": "2027-01-02", "kalan": 1000}])
            self.assertEqual(r.get("susmalar", []), [])
            # BAĞLI (F1): ELLE — F1 POS'la 28.12'de kapandı (≤ L); 02.01 iade 10 → F1 kapalı, ayrı kalem odeme:PI1 10 (vade 02.01) → 03.01 gecikmiş 1000, susma yok
            _, r = self.model(self.POS + ara + [o("pos_iade", "2027-01-02", id="PI1", tahsilat="P1", cari="C1", tutar=1000),
                                                E.R("g", "gecikmis", cari="C1", tarih="2027-01-03")])
            self.assertEqual(r["raporlar"]["g"]["detay"], [{"kalem": "odeme:PI1", "vade": "2027-01-02", "kalan": 1000}])
            self.assertEqual(r.get("susmalar", []), [])
        # kilit tahsilattan ÖNCE (≤ L değil) → kural geçer: F1 10,00 açık, KENDİ vadesiyle (15.12) → 03.01'de gecikmiş 1000
        m, r = self.model(self.POS + [o("donem_kilitle", tarih="2026-12-20"), o("pos_iade", "2027-01-02", tahsilat="P1", cari="C1", tutar=1000),
                                      E.R("g", "gecikmis", cari="C1", tarih="2027-01-02")])
        self.assertEqual(r["raporlar"]["g"]["detay"], [{"kalem": "fatura:F1", "vade": "2026-12-15", "kalan": 1000}])

    def test_SSUR1_iade_tahsilati_asarsa_susar_ve_coklu_iade_toplanir(self):
        # KD3-1 (b) → bakım 15 İ15-9 (S-SUR-1 = B; girdi §1.2 "aşan iade RET"): iade toplamı tahsilatın tutarını aşıyor → SUS'tan ÇIKTI: ikinci iade RET (POS_IADE_ASIMI), ilki yerinde
        # (F1 açık 300); iki kısmi iade (6 + 4) tek iade (10) ile aynı sonucu verir
        _, r = self.model(self.POS + [o("pos_iade", "2026-12-29", tahsilat="P1", cari="C1", tutar=30000), o("pos_iade", "2026-12-30", tahsilat="P1", cari="C1", tutar=30000),
                                      E.R("ak", "acik_kalemler", cari="C1", tarih="2026-12-31")])
        self.assertEqual([x["kod"] for x in r["redler"]], ["POS_IADE_ASIMI"])
        self.assertEqual(sum(x["kalan"] for x in r["raporlar"]["ak"] if x["k"] == "fatura:F1"), 30000)
        def g(iadeler):
            _, r = self.model(self.POS + iadeler + [E.R("g", "gecikmis", cari="C1", tarih="2026-12-31"), E.R("ak", "acik_kalemler", cari="C1", tarih="2026-12-31")])
            return r["raporlar"]["g"], r["raporlar"]["ak"]
        tek = g([o("pos_iade", "2026-12-30", tahsilat="P1", cari="C1", tutar=1000)])
        self.assertEqual(tek, g([o("pos_iade", "2026-12-29", tahsilat="P1", cari="C1", tutar=600), o("pos_iade", "2026-12-30", tahsilat="P1", cari="C1", tutar=400)]))
        self.assertEqual(tek[1], [{"k": "fatura:F1", "tur": "fatura", "kalan": 1000, "vade": "2026-12-15", "tarih": "2026-12-01"}])

    def test_SSUR1_supheliden_dusmus_tahsilatin_iadesi_ch_kalemini_asarsa_susar(self):
        # KD3-1 (b)'nin KALAN kolu (bakım 15; kc35 tam mutasyonunda KD3-01c YAŞADI — önceki öldüren test İ15-9 ile RET'e döndü): tahsilat TUTARINI aşan iade artık RET (İ15-9);
        # ama şüpheli caride bağsız POS tahsilatının bir kısmı şüpheliden düşer (K3) → CH kalemi tutardan küçük; iade tutarı aşmayıp CH kalemini aşarsa kâhin SUSAR (README KD3-1 (b)).
        # F1 1.000; 02.12 şüpheliye 800; 10.12 bağsız POS 1.000 → 800 şüpheliden, CH kalemi 200; iade 500 (≤ 1.000 → RET yok) > 200 → SUS; iade 150 ≤ 200 → susma yok
        ols = [o("satis_faturasi", "2026-12-01", id="F1", cari="C1", M=100000, K=0, vade="2026-12-15"),
               o("supheliye_al", "2026-12-02", id="S1", cari="C1", tutar=80000),
               o("tahsilat", "2026-12-10", id="P1", cari="C1", yol="pos", pos="POS1", tutar=100000, valor="2026-12-17")]
        with self.assertRaises(AssertionError) as c:
            self.model(ols + [o("pos_iade", "2026-12-20", tahsilat="P1", cari="C1", tutar=50000), E.R("g", "gecikmis", cari="C1", tarih="2026-12-31")])
        self.assertIn("CH kalemini", str(c.exception))
        _, r = self.model(ols + [o("pos_iade", "2026-12-20", tahsilat="P1", cari="C1", tutar=15000), E.R("g", "gecikmis", cari="C1", tarih="2026-12-31")])
        self.assertEqual(r["redler"], [])

    def test_SSUR1_bagsiz_tahsilattan_sonra_bagsiz_odeme_susar(self):
        # KD3-1 (KULLANICIYA SORULMALI 2, UÇ): F1 100 (vade 10.01), F2 100 (20.01), F3 100 (30.01); 15.01 bağsız POS 200 (F1 + F2); 18.01 bağsız havale 100 (F3); 22.01 POS
        # iadesi 50. Yeniden oynatma (kâhinin kodu): POS 150 → F1 + F2'nin 50'si; havale F2 50 + F3 50 → açık F3 50 (25.01 gecikmiş 0); "tahsilatın kapattığı fatura açılır"
        # okumasında F2 50 açık (25.01 gecikmiş 5000) → kâhin bu carinin dağılımında SUSAR (gecikmiş raporunda `kahin_susuyor`); sonraki bağsız ödeme yoksa susma yok
        ols = [o("satis_faturasi", "2026-01-02", cari="C1", M=10000, K=0, vade="2026-01-10"), o("satis_faturasi", "2026-01-03", cari="C1", M=10000, K=0, vade="2026-01-20"),
               o("satis_faturasi", "2026-01-04", cari="C1", M=10000, K=0, vade="2026-01-30"),
               o("tahsilat", "2026-01-15", id="P1", cari="C1", yol="pos", pos="POS1", tutar=20000, valor="2026-01-19")]
        son = [o("pos_iade", "2026-01-22", tahsilat="P1", cari="C1", tutar=5000), E.R("g", "gecikmis", cari="C1", tarih="2026-01-25")]
        _, r = self.model(ols + [o("tahsilat", "2026-01-18", cari="C1", yol="havale", banka="B1", tutar=10000)] + son)
        g = r["raporlar"]["g"]
        self.assertEqual((g["gecikmis"], [x["neden"] for x in g.get("kahin_susuyor", [])]), (0, ["SSUR1_SONRAKI_BAGSIZ"]))
        _, r = self.model(ols + son)
        self.assertEqual((r["raporlar"]["g"]["gecikmis"], r["raporlar"]["g"].get("kahin_susuyor")), (5000, None))

    def test_SKD23_kilidi_ac_red_hicbir_sey_degistirmez(self):
        # KD3-4: red kaydı, kilit / donmuş defter / fiş aynen; fiş ters kaydedilince aynı Kilidi Aç geçer
        ols = [o("evrak_acilis", "2026-01-01", evrak="CK1", evrak_turu="cek", yon="alinan", durum="portfoy", tutar=3000, cari="C1"),
               o("donem_kilitle", tarih="2026-06-30", kural="2.4.9"), o("kural_farki_duzelt", id="KF"), o("donem_kilidi_ac", tarih="2026-05-31")]
        m, r = self.model(ols)
        self.assertEqual(([x["kod"] for x in r["redler"]], m.canli.kilit, len(m.canli.donmus)), (["KILIDI_AC_DUZELTME_FISI"], "2026-06-30", 1))
        m, r = self.model(ols + [o("fis_ters", fis="KF", tarih="2026-07-02"), o("donem_kilidi_ac", tarih="2026-05-31")])
        self.assertEqual(([x["kod"] for x in r["redler"]], m.canli.kilit), (["KILIDI_AC_DUZELTME_FISI"], "2026-05-31"))

    def test_KD3_rastgele_tohum_ekleri(self):
        # KD3-15: rastgele tohum S-T2-1 ekleriyle (C6 bakiyesi 0 — S-T5-1; C7 bakiyeli), düşük yoğunluk: red yok, değişmezler, devirsiz eşle son bilanço ve gecikmiş aynı;
        # ayırma gerçekten oluşuyor (C6'nın açık satış kalemi 15000, avans net satırda; C7'nin satış kalemi 10000)
        # bakım 21 (README İ21-7, S-KSEML-1 = A; ELLE): üreticinin iki eki Mahsup Et'i bağsız tahsilattan SONRA girer → C6: ST21S1 400 − ST21T1 400 = açık 0 < 150 → RET;
        # C7: ST21S2 500 − ST21T2 450 = açık 50 < 100 → RET. K'de C6 bakiyesi 0, açık kalemi yok (devirde yok); C7 ST21S2 50 açık kalem, bakiye 50, net satır yok. Ayırma
        # (S-T5-1) bu tohumda artık OLUŞMAZ — sınıf elle s136 / s137 ve test_ST21_… (S-K3-1 sırası) ile sınanır. Üretici bu bakıma girmez (§4)
        s = U.uret(U.KD3_TOHUMLAR[0], yogunluk=1)
        r = M.kos(s)
        self.assertEqual([x["kod"] for x in r["redler"]], ["MAHSUP_ACIK_ASIMI", "MAHSUP_ACIK_ASIMI"])
        self.assertTrue(M.tumu_tuttu(r["degismezler"]), r["degismezler"])
        self.assertTrue(M.tumu_tuttu(r["devirler"][0]["degismezler"]), r["devirler"][0]["degismezler"])
        a = r["raporlar"]["devir"]["acilis"]
        self.assertEqual(sorted((x["cari"], x["k"], x["kalan"]) for x in a["acik_kalemler"] if x["cari"] in ("C6", "C7")), [("C7", "fatura:ST21S2", 5000)])
        self.assertEqual((a["cariler"].get("C6"), a["cariler"]["C7"]), (None, {"bakiye": 5000, "acilis": 0}))
        r2 = M.kos(U.devirsiz(s))
        self.assertEqual([x["kod"] for x in r2["redler"]], ["MAHSUP_ACIK_ASIMI", "MAHSUP_ACIK_ASIMI"])
        self.assertEqual(r["raporlar"]["bil_yeni"]["aktif"], r2["raporlar"]["bil_yeni"]["aktif"])
        self.assertEqual(r["raporlar"]["gec_ocak"], r2["raporlar"]["gec_ocak"])
        self.assertEqual(r["raporlar"]["gec_son"], r2["raporlar"]["gec_son"])

    def test_uretici_olaylari_tarih_sirasiyla(self):
        # KD3-11 (karşılaştırma §3 madde 6): üretici giriş olaylarını tarih sırasıyla yazar; yalnız açık "geriye tarihli giriş" sınıfı (Devri Yenile ve sonrası Ocak KDV
        # mahsubu yenilemesi — `geriye_tarihli`) ve rapor / devir olayları istisna
        for t in sorted(set(U.TOHUMLAR) | set(U.EKLI_TOHUMLAR) | set(U.KD2_TOHUMLAR) | set(U.KD3_TOHUMLAR)):
            s = U.uret(t, yogunluk=1 if t in U.KD2_TOHUMLAR + U.KD3_TOHUMLAR else 3)
            son, geri = "", 0
            for i, x in enumerate(s["olaylar"]):
                if x["tur"] in ("rapor", "devir", "devri_yenile", "devri_geri_al"):
                    continue
                g = x.get("tarih") or M.ay_sonu(x["ay"])
                if x.get("geriye_tarihli"):
                    geri += 1
                    continue
                self.assertGreaterEqual(g, son, f"tohum {t} olay {i + 1} {x['tur']} {g} < {son}")
                son = g
            self.assertEqual(geri, 2, t)

    def test_devir_kapanisi_pos_hesabi_duzeyi(self):
        # KD3-17 (iii): Devir Kapanışı POS hesabı düzeyinde (isteğe bağlı `pos`); hesapsız POS satırının hesabı yok → sınır S179 düzeniyle bütün POS hesaplarının
        # Devir Kapanışı günlerinin EN GEÇİ (POS1 01.03, POS2 01.05): 01.04 → 519; 10.05 → 108.00
        poslar = {"POS1": {"ad": "Ziraat POS", "banka": "B1"}, "POS2": {"ad": "İş POS", "banka": "B2"}}
        _, r = self.model([o("satis_faturasi", "2026-01-15", cari="C1", M=50000, K=0), o("devir_kapanisi", "2026-03-01", yol="pos", pos="POS1"),
                           o("devir_kapanisi", "2026-05-01", yol="pos", pos="POS2"), o("hesapsiz_pos", "2026-04-01", cari="C1", tutar=30000),
                           o("hesapsiz_pos", "2026-05-10", cari="C1", tutar=10000), E.MZ("mz", "2026-01-01", "2026-12-31")], poslar=poslar)
        st = r["raporlar"]["mz"]["satirlar"]
        self.assertEqual((st["519"]["bakiye"], st["108.00"]["bakiye"], st["120|C1"]["bakiye"]), (30000, 10000, 10000))
        with self.assertRaises(AssertionError):
            self.model([o("devir_kapanisi", "2026-03-01", yol="pos", pos="POS9")])

    def test_KD3_AF_kismi_mahsup_acik_faturalar_devirli_ayni(self):
        # KD3-17 (iv) → bakım 22 İ22-5 (S-KD3AF-1 = A): devir açık faturayı FATURA GÖRÜNÜMÜ kalanıyla taşır → yeni yılın Açık Faturalar'ı devirsizle AYNI (eski: devirli S1 35000 + S2 20000,
        # KD3-AF susması). ELLE: K'de fatura görünümü S1 400, A1 −150 (karşı yönlü faturalar birbirini kapatmaz); 17.01 Mahsup Et S2 ↔ A1 100 → 20.01: S1 400, S2 300 − 100 = 200, A1 −50.
        ol = list(E._S136[:3]) + [o("mahsup", "2027-01-17", id="M1", fatura1="S2", fatura2="A1", tutar=10000)]
        rap = [E.R("af", "acik_faturalar", cari="C1", tarih="2027-01-20")]
        bek = [{"fatura": "S1", "kalan": 40000, "vade": "2026-12-20", "tarih": "2026-12-05"},
               {"fatura": "S2", "kalan": 20000, "vade": "2027-01-30", "tarih": "2027-01-10"},
               {"fatura": "A1", "kalan": -5000, "vade": "2027-03-31", "tarih": "2026-12-10"}]
        _, r = self.model(ol + [o("devir", K="2026-12-31", bugun="2027-02-01")] + rap)
        self.assertEqual(r["raporlar"]["af"], bek)
        self.assertFalse([x for x in r.get("susmalar", []) if x["kural"] == "KD3-AF"])
        _, r2 = self.model(ol + rap)
        self.assertEqual(r2["raporlar"]["af"], bek)
        self.assertNotIn("susmalar", r2)
        # Mahsup Et devirden SONRA (yeni yılda, kilit K altında) girilse de aynı görünüm
        _, r3 = self.model(list(E._S136[:2]) + [o("devir", K="2026-12-31", bugun="2027-02-01"), E._S136[2],
                                                 o("mahsup", "2027-01-17", id="M1", fatura1="S2", fatura2="A1", tutar=10000)] + rap)
        self.assertEqual((r3["redler"], r3["raporlar"]["af"]), ([], bek))
        s = next(x for x in E.SENARYOLAR if x["ad"] == "s136a-kd2-mahsup-k-oncesi-alis-devirli")
        r4 = M.kos(dict(copy.deepcopy(s), **copy.deepcopy(E.TANIM)))
        self.assertFalse([x for x in r4.get("susmalar", []) if x["kural"] == "KD3-AF"])

    def test_kalemsiz_iade_miktari_cok_kalemli_asilda_urun_gerekir(self):
        # KD3-10: asıl fatura çok kalemliyse `urun` verilmeli (senaryo hatası); verilince o ürün döner
        ols = [o("stok_acilis", "2026-01-01", kalemler=[{"urun": "U1", "miktar": 10, "birim_maliyet": 1000}, {"urun": "U2", "miktar": 10, "birim_maliyet": 2000}]),
               o("satis_faturasi", "2026-02-01", id="F1", cari="C1", M=30000, K=0, kalemler=[{"urun": "U1", "miktar": 5}, {"urun": "U2", "miktar": 5}])]
        with self.assertRaises(AssertionError):
            self.model(ols + [o("satis_iade_faturasi", "2026-02-10", cari="C1", M=6000, K=0, asil_fatura="F1", miktar=2)])
        _, r = self.model(ols + [o("satis_iade_faturasi", "2026-02-10", cari="C1", M=6000, K=0, asil_fatura="F1", miktar=2, urun="U2"),
                                 E.R("dg", "degerleme", tarih="2026-12-31")])
        self.assertEqual((r["raporlar"]["dg"]["urunler"]["U1"]["miktar"], r["raporlar"]["dg"]["urunler"]["U2"]["miktar"]), ("5", "7"))

    def test_UZ1_iptal_edilen_tahsilat_toplama_girmez(self):
        # KD3-3: yalnız etkin kayıtlar; iptal edilen tahsilat ve silinen satış dönem toplamına girmez
        _, r = self.model([o("satis_faturasi", "2026-03-01", id="F1", cari="C1", M=10000, K=0), o("satis_faturasi", "2026-03-02", id="F2", cari="C1", M=5000, K=0),
                           o("tahsilat", "2026-03-05", id="P1", cari="C1", yol="havale", banka="B1", tutar=4000),
                           o("tahsilat", "2026-03-06", id="P2", cari="C1", yol="havale", banka="B1", tutar=1000), o("iptal", kaynak="P2"), o("sil", kaynak="F2"),
                           o("odeme", "2026-03-07", cari="T1", yol="havale", banka="B1", tutar=700),
                           E.R("dt", "donem_toplamlari", bas="2026-03-01", son="2026-03-31")])
        dt = r["raporlar"]["dt"]
        self.assertEqual((dt["satis"], dt["tahsilat"], dt["odeme"], dt["devir_acilis_toplam"]), (10000, 4000, 700, 0))


class ElleSenaryolar(unittest.TestCase):
    pass


def _senaryo_testi(s):
    def test(self):
        x = dict(s)
        x.update(copy.deepcopy(E.TANIM))
        for et in M.dal_etiketleri(x):
            r = M.kos(x, M.Kurallar.etiketten(et))
            for yol, bek in s["elle"].get(et, {}).items():
                gercek = yol_al(r, yol, bek)
                self.assertEqual(gercek, bek, f"{s['ad']} [{et}] {yol}")
            self.assertTrue(M.tumu_tuttu(r["degismezler"]), f"{s['ad']} [{et}] değişmez: {r['degismezler']}")
            for d in r["devirler"]:
                self.assertTrue(M.tumu_tuttu(d["degismezler"]), f"{s['ad']} [{et}] devir değişmezi: {d['degismezler']}")
            for ad, rap in r["raporlar"].items():
                if isinstance(rap, dict) and "degismezler" in rap:
                    self.assertTrue(M.tumu_tuttu(rap["degismezler"]), f"{s['ad']} [{et}] {ad}: {rap['degismezler']}")
    return test


for _s in E.SENARYOLAR:
    setattr(ElleSenaryolar, "test_" + _s["ad"].replace("-", "_"), _senaryo_testi(_s))


# ------------------------------------------------------------------------------------------------ rastgele (tohumlu)
class Rastgele(unittest.TestCase):
    pass


def _rastgele_testi(tohum):
    def test(self):
        s = U.uret(tohum)
        r = M.kos(s)
        self.assertEqual([x["kod"] for x in r["redler"]], [], "beklenmeyen red")
        self.assertTrue(M.tumu_tuttu(r["degismezler"]), r["degismezler"])
        self.assertTrue(M.tumu_tuttu(r["devirler"][0]["degismezler"]), r["devirler"][0]["degismezler"])
        self.assertTrue(M.tumu_tuttu(r["raporlar"]["yenile"]["degismezler"]), r["raporlar"]["yenile"]["degismezler"])
        # devirden önceki tahmini Gelir Tablosu = arşivin kesin Gelir Tablosu (aynı değerleme işlevi)
        self.assertEqual(r["raporlar"]["gt_canli"]["kalemler"], r["raporlar"]["gt_arsiv"]["kalemler"])
        # devir öncesi canlı bilanço (K) = arşiv bilançosu (K): aktif aynı; Dönem Net Kârı hesaplanmış satırdan 590'a geçer
        bc, ba = r["raporlar"]["bil_canli_K"], r["raporlar"]["bil_arsiv"]
        self.assertEqual(bc["aktif"], ba["aktif"])
        self.assertEqual(bc["donem_net_kari"], ba["pasif"].get("V.F", 0))
        # devir şirketin durumunu değiştirmez: aynı olaylar devirsiz koşulunca son bilanço aktifi ve 1–4 sınıfı bakiyeleri aynı
        r2 = M.kos(U.devirsiz(s))
        self.assertEqual(r["raporlar"]["bil_yeni"]["aktif"], r2["raporlar"]["bil_yeni"]["aktif"])
        b1 = {k: v for k, v in r["raporlar"]["mz_yeni"]["satirlar"].items() if k[0] in "1234" and k != "153" and v["bakiye"]}
        b2 = {k: v["bakiye"] for k, v in r2["raporlar"]["mz_yeni"]["satirlar"].items() if k[0] in "1234" and k != "153" and v["bakiye"]}
        self.assertEqual({k: v["bakiye"] for k, v in b1.items()}, b2)
        # EK-1 M2 + §4 (4): her carinin gecikmiş tutarı devirli ve devirsiz koşuda aynı (Devri Yenile sonrası dahil)
        self.assertEqual(r["raporlar"]["gec_ocak"], r2["raporlar"]["gec_ocak"])
        self.assertEqual(r["raporlar"]["gec_son"], r2["raporlar"]["gec_son"])
    return test


for _t in U.TOHUMLAR:
    setattr(Rastgele, f"test_tohum_{_t}", _rastgele_testi(_t))


# ------------------------------------------------------------------------------------------------ değişmez denetçileri (dişleri var mı)
class DegismezDenetcileri(unittest.TestCase):
    def _model(self, olaylar):
        m = M.Model(senaryo(olaylar))
        m.kos()
        return m

    def test_devir_tamamlayici_fis_eksikse_kapanis_acilis_tutmaz(self):
        m = self._model([o("satis_faturasi", "2026-05-01", cari="C1", M=1000), o("devir", K="2026-12-31")])
        yeni, arsiv = m.canli, m.arsivler[0]
        did = m.devirler[0]["id"]
        self.assertTrue(M.tumu_tuttu(M.devir_degismezleri(arsiv, yeni, "2026-12-31", None, did)))
        yeni.fisler = [f for f in yeni.fisler if f.tur != "devir_acilis"]
        yeni.degisti()
        d = M.devir_degismezleri(arsiv, yeni, "2026-12-31", None, did)
        self.assertTrue(d["kapanis_acilis"])
        self.assertTrue(d["g_eslesme"])

    def test_modulu_olmayan_madde_modul_defter_farki_verir(self):
        m = self._model([o("kasa_acilis", "2026-01-01", tutar=100)])
        m.canli.fis_ekle("2026-01-02", 1, "x", [M.Bo("100", 50), M.Al("500", 50)])
        self.assertTrue(M.modul_defter_farki(m.canli, "2026-12-31"))

    def test_gelir_tablosuna_dokunan_devir_maddesi_yakalanir(self):
        m = self._model([o("satis_faturasi", "2026-05-01", cari="C1", M=1000), o("devir", K="2026-12-31")])
        did = m.devirler[0]["id"]
        m.canli.fis_ekle("2027-01-01", 0, "devir_acilis", [M.Bo("519", 5), M.Al("600", 5)], kaynak=did)
        d = M.devir_degismezleri(m.arsivler[0], m.canli, "2026-12-31", None, did)
        self.assertTrue(d["yeni_gt_sifir"])

    def _devirli(self):
        m = self._model([o("cari_acilis", "2026-01-01", id="AC1", cari="C1", yon="borc", tutar=1000),
                         o("satis_faturasi", "2026-12-10", id="F1", cari="C1", M=3000, vade="2027-02-01"),
                         o("tahsilat", "2027-01-05", cari="C1", yol="nakit", tutar=500), o("devir", K="2026-12-31")])
        return m, m.canli, m.arsivler[0], m.devirler[0]["id"]

    def test_devreden_kalem_eksikse_m13_ve_tyk_yakalar(self):
        m, yeni, arsiv, did = self._devirli()
        self.assertTrue(M.tumu_tuttu(M.devir_degismezleri(arsiv, yeni, "2026-12-31", None, did)))
        self.assertEqual(M.tyk_degismezleri(yeni, "2027-01-31"), [])
        k = next(k for k in yeni.kaynaklar.values() if k.tur == "devir_cari")
        k.v["kalemler"] = k.v["kalemler"][1:]
        yeni.degisti()
        self.assertTrue(M.devir_degismezleri(arsiv, yeni, "2026-12-31", None, did)["m13_ayri"])
        self.assertTrue(M.tyk_degismezleri(yeni, "2027-01-31"))

    def test_devreden_kalemin_vadesi_degisirse_m2_yakalar(self):
        m, yeni, arsiv, did = self._devirli()
        devirsiz = M.devirsiz_dosya(arsiv, yeni, did)
        self.assertEqual(M.devir_degismezleri(arsiv, yeni, "2026-12-31", None, did, devirsiz=devirsiz)["m2_gecikmis_ayni"], [])
        k = next(k for k in yeni.kaynaklar.values() if k.tur == "devir_cari")
        k.v["kalemler"][-1]["vade"] = "2027-01-01"                  # M2 C: vadesiz / K+1
        yeni.degisti()
        self.assertTrue(M.devir_degismezleri(arsiv, yeni, "2026-12-31", None, did, devirsiz=devirsiz)["m2_gecikmis_ayni"])

    def test_kural_farki_fisi_yanlis_hesapta_yakalanir(self):
        m = self._model([o("kasa_acilis", "2026-01-01", tutar=100), o("donem_kilitle", tarih="2026-12-31", kural="2.4.9"),
                         o("kural_farki_duzelt")])
        d = m.canli
        self.assertEqual(M.degismezler(d, "2027-01-01")["kural_farki_yeni_kural"], [])
        f = next(f for f in d.fisler if f.tur == "kural_farki")
        f.satirlar = [M.L("101.01" if x["h"] == "500" else x["h"], x["b"] - x["a"], x["c"]) for x in f.satirlar]
        d.degisti()
        self.assertTrue(M.degismezler(d, "2027-01-01")["kural_farki_yeni_kural"])

    def test_tek_acilis_fisi_ikinci_fiste_yakalanir(self):
        # karar (7): yevmiyede tek açılış fişi — aynı devirden ikinci N-13 fişi değişmezi kırar
        m = self._model([o("satis_faturasi", "2026-05-01", cari="C1", M=1000), o("kasa_acilis", "2026-01-01", tutar=50),
                         o("devir", K="2026-12-31")])
        yeni, arsiv, did = m.canli, m.arsivler[0], m.devirler[0]["id"]
        self.assertEqual(M.devir_degismezleri(arsiv, yeni, "2026-12-31", None, did)["tek_acilis_fisi"], [])
        f = next(f for f in yeni.fisler if f.tur == "devir_acilis")
        yeni.fis_ekle(f.tarih, 0, "devir_acilis", [dict(s) for s in f.satirlar], dict(f.ek), kaynak=did)
        self.assertTrue(M.devir_degismezleri(arsiv, yeni, "2026-12-31", None, did)["tek_acilis_fisi"])

    def test_m27_net_satir_secimi_etkiliyse_yakalanir(self):
        # EK-2 27 / §4 (4): devir net satırının vade seçimi sonucu değiştirmemeli; borç gibi davranan (vadesi geçmiş) net satır yakalanır
        m = self._model([o("satis_faturasi", "2026-11-01", id="F1", cari="C1", M=10000), o("tahsilat", "2026-11-05", cari="C2", yol="nakit", tutar=8000),
                         o("devir", K="2026-12-31")])
        yeni, arsiv, did = m.canli, m.arsivler[0], m.devirler[0]["id"]
        self.assertEqual(M.devir_degismezleri(arsiv, yeni, "2026-12-31", None, did)["m27_net_satir"], [])
        k = next(k for k in yeni.kaynaklar.values() if k.tur == "devir_cari" and k.v["cari"] == "C2")
        for kl in k.v["kalemler"]:
            if kl["tur"] == "devir_net":
                kl.update(taraf="b", vade="2026-06-01")
        yeni.degisti()
        self.assertTrue(M.devir_degismezleri(arsiv, yeni, "2026-12-31", None, did)["m27_net_satir"])

    def test_kasa_acilis_ilk_hareketten_sonra_yakalanir(self):
        # EK-2 §4 (8): Kasa açılış tarihi ≤ ilk nakit hareketi. Kâhin bakımı 3 (S12 A, README T10): açılıştan önce tarihli hareket artık
        # REDDEDİLİR (eski: kabul + değişmez kırmızı, "KÂHİN SUSUYOR"); değişmezin dişi aynı durum modelin reddi atlanarak kurulunca görülür
        m = self._model([o("kasa_acilis", "2026-01-05", tutar=100), o("kasa_giris", "2026-01-03", tutar=10)])
        self.assertEqual([x["kod"] for x in m.redler], ["KASA_ACILIS_ONCE"])
        self.assertEqual(M.degismezler(m.canli, "2026-01-31")["kasa_acilis_ilk"], [])
        m.canli.kaynak_ekle("kasa_giris", "2026-01-03", {"tutar": 10})
        self.assertTrue(M.degismezler(m.canli, "2026-01-31")["kasa_acilis_ilk"])
        m = self._model([o("kasa_acilis", "2026-01-05", tutar=100), o("kasa_giris", "2026-01-05", tutar=10)])
        self.assertEqual(m.redler, [])
        self.assertEqual(M.degismezler(m.canli, "2026-01-31")["kasa_acilis_ilk"], [])

    def test_B5_pencere_kalkti_modul_defter(self):
        # K-D 2 (S-KD-3 = B, README KD2-4): madde de Kayıt Tarihi'nde → B5 penceresi YOK: cari modülü = defter her gün (eski: 01.03'te defter 0)
        m = self._model([o("taksit_excel", "2026-02-10", cari="C1", toplam=3000, odenen=1000, yukleme_ani="2026-03-09T22:30:00Z",
                           taksitler=[{"vade": "2026-04-01", "tutar": 3000}])])
        d = m.canli
        self.assertEqual(d.moduller("2026-03-01").get(("cari", "C1")), 2000)
        self.assertEqual(d.bakiyeler("2026-03-01").get(("120", "C1"), 0), 2000)
        self.assertEqual(M.modul_defter_farki(d, "2026-03-01"), [])
        self.assertEqual(M.modul_defter_farki(d, "2026-03-10"), [])
        d.fis_ekle("2026-02-20", 1, "x", [M.Bo("120", 50, "C1"), M.Al("500", 50)])   # dişi: pencerede başka fark yine yakalanır
        self.assertTrue(M.modul_defter_farki(d, "2026-03-01"))

    def test_B14_yalniz_alt_defter_red_ve_kesisen_susar(self):
        # W18: fark yalnız alt defterde (120 ↔ 128) → fiş yazılmaz, KURAL_FARKI_ALT_DEFTER. Bakım 13 (A7 s93; README Ü17): 2.4.9 donmuş dönemde S14 adayı kâhinde
        # SUSAR → fark DONMUŞ DEFTERE ELLE konur (test_S127 düzeni): P1'in donmuş maddesinde 128 yerine 120
        temel = [o("satis_faturasi", "2026-02-01", id="F1", cari="C1", M=10000, K=0), o("supheliye_al", "2026-03-01", id="SA1", cari="C1", tutar=10000),
                 o("tahsilat", "2026-03-10", id="P1", cari="C1", yol="cek", evrak="CK1", tutar=4000, fatura="F1")]
        m = self._model(temel)
        d = m.canli
        d.donmus = [M.Madde(x.id, x.tarih, x.sinif, x.seq, x.kaynak, x.tur,
                            [dict(sat, h="120") if sat["h"] == "128" else sat for sat in x.satirlar] if x.kaynak == "P1" else x.satirlar, x.ek)
                    for x in d.gecis().maddeler if x.tarih <= "2026-03-31"]
        d.donmus_sinir, d.donmus_kural, d.kilit = "2026-03-31", "2.4.9", "2026-03-31"
        d.degisti()
        self.assertEqual(d.kural_farki(), {"120|C1": 4000, "128|C1": -4000})
        with self.assertRaises(M.Red) as c:
            m._o_kural_farki_duzelt({}, d)
        self.assertEqual(c.exception.kod, "KURAL_FARKI_ALT_DEFTER")
        self.assertEqual([f for f in d.fisler if f.tur == "kural_farki"], [])
        # bakım 13 (s93'ün öbür dişi — B91b): fark alt defter + alt defter dışında (Kasa açılışı 2.4.9'da 500) → fiş yalnız 500 / 519'u düzeltir, alt defter farkı raporda KALIR
        m = self._model([o("kasa_acilis", "2026-01-01", tutar=10000)] + temel)
        d = m.canli
        d.donmus = [M.Madde(x.id, x.tarih, x.sinif, x.seq, x.kaynak, x.tur,
                            [dict(sat, h={"128": "120", "519": "500"}.get(sat["h"], sat["h"])) if x.kaynak in ("P1",) or x.tur == "kasa_acilis" else sat
                             for sat in x.satirlar] if (x.kaynak == "P1" or x.tur == "kasa_acilis") else x.satirlar, x.ek)
                    for x in d.gecis().maddeler if x.tarih <= "2026-03-31"]
        d.donmus_sinir, d.donmus_kural, d.kilit = "2026-03-31", "2.4.9", "2026-03-31"
        d.degisti()
        self.assertEqual(d.kural_farki(), {"120|C1": 4000, "128|C1": -4000, "500": 10000, "519": -10000})
        m._o_kural_farki_duzelt({}, d)
        self.assertEqual(d.kural_farki(), {"120|C1": 4000, "128|C1": -4000})
        # W19 / Ü17: 2.4.9 kilidinden önceki S14 adayı (karşılıklı ya da değil) → kâhin susar (s93 nedeniyle)
        for ek in ([], [o("karsilik_ayir", "2026-03-05", cari="C1", kayit="SA1", tutar=8000)]):
            with self.assertRaises(AssertionError) as c:
                self._model(temel[:2] + ek + temel[2:] + [o("donem_kilitle", tarih="2026-03-31", kural="2.4.9"), o("kural_farki_duzelt")])
            self.assertIn("s93", str(c.exception))

    def test_tumu_tuttu(self):
        self.assertTrue(M.tumu_tuttu({"a": [], "b": {"c": []}}))
        self.assertFalse(M.tumu_tuttu({"a": [], "b": {"c": [1]}}))


# ------------------------------------------------------------------------------------------------ senaryo hijyeni (mutasyonda koşmaz)
SERI = {"satis_faturasi": "satis", "satis_iade_faturasi": "satis", "esmm": "esmm"}


class SenaryoHijyeni(unittest.TestCase):
    """Senaryolar programın kabul edeceği sırada mı (ana oturum 05.11 ~19:50, K4 / K5)."""

    def _hepsi(self):
        return [dict(s, **E.TANIM) for s in E.SENARYOLAR] + [U.uret(t) for t in U.TOHUMLAR]

    def test_vuk_muteselsil_sira_tarih(self):
        # aynı seride (ve yılda) sonra girilen belgenin tarihi öncekinden önce olamaz (GECMIS-KARARLAR "NUMARA" sıra-tarih denetimi);
        # Devri Yenile düzeltmesi arşivdeki serinin son tarihinden önce olamaz
        for s in self._hepsi():
            son = {}
            for i, x in enumerate(s["olaylar"]):
                for y in ([x] if x["tur"] != "devri_yenile" else x["duzeltmeler"]):
                    seri = SERI.get(y["tur"])
                    if not seri:
                        continue
                    a = (seri, y["tarih"][:4])
                    self.assertGreaterEqual(y["tarih"], son.get(a, ""), f"{s['ad']} olay {i + 1} {y.get('id')}")
                    son[a] = y["tarih"]

    def test_hesapsiz_hareket_banka_acilisindan_once(self):
        # bakım 12 (S179 A, README Ş3): sınır banka açılışlarının EN GEÇ tarihi (önceden en erken açılıştan önce olmalıydı); sınırdan sonrası kâhinde susar
        for s in self._hepsi():
            acilis = [x["tarih"] for x in s["olaylar"] if x["tur"] == "banka_acilis"]
            for x in s["olaylar"]:
                if x["tur"] == "hesapsiz_hareket":
                    self.assertTrue(acilis, s["ad"])
                    self.assertLess(x["tarih"], max(acilis), s["ad"])

    def test_pos_valoru_is_gunu(self):
        import datetime as dt
        for s in [U.uret(t) for t in U.TOHUMLAR]:
            for x in s["olaylar"]:
                if x.get("yol") == "pos" and x.get("valor"):
                    self.assertLess(dt.date.fromisoformat(x["valor"]).weekday(), 5, s["ad"])

    def test_pos_valoru_belirsiz_gune_dusmez(self):
        # kâhin bakımı 4 (S21 A; README Y21, Y23; bakım 3'ün test_pos_valoru_resmi_tatile_dusmez'inin YERİNE): sabit resmî tatile düşen valör artık
        # SERBEST (model sonraki iş gününe kaydırır); valör, hafta sonu kaydırmasının geçtiği günler ve modelin kaydırma yolu BELİRSİZ güne (yarım gün /
        # doğrulanmamış dinî bayram) düşmez — kâhin orada kural kurmaz. En az bir senaryoda valör sabit tatile düşer (S21 sınanır)
        import datetime as dt
        n = tatil = 0
        for s in self._hepsi():
            for x in s["olaylar"]:
                if x.get("yol") == "pos" and x.get("valor"):
                    n += 1
                    self.assertTrue(U.valor_kesin(x["tarih"], dt.date.fromisoformat(x["valor"])), f"{s['ad']} {x.get('id')} {x['valor']}")
                    tatil += M.tatil_turu(x["valor"]) == "tam"
        self.assertGreater(n, 10)
        self.assertGreaterEqual(tatil, 4)
        # kâhin bakımı 5 (S27 A, README Z11): 28 Ekim yarım gün artık belirsiz DEĞİL (iş günü); doğrulanmamış dinî bayram belirsiz kalır (Z12)
        self.assertTrue(not U.belirsiz_mi(dt.date(2026, 10, 28)) and U.belirsiz_mi(dt.date(2026, 5, 27)) and not U.belirsiz_mi(dt.date(2026, 4, 23)))


# ------------------------------------------------------------------------------------------------ kâhin bakımı 16 / K-D 4 (README İ16-1 … İ16-17; beklenenler model değiştirilmeden ÖNCE elle yazıldı)
class BakimB16(unittest.TestCase):
    def test_B16_rastgele_tohum_ekleri(self):
        # İ16-3 + İ16-13: tohum 19 (düşük yoğunluk) — Nisan mahsubu yapılmadan Sırayla Mahsup Et (devir ön denetimi geçer); devirden sonra C8'de kilitli kapanmış alış ↔ yeni satış
        # Mahsup Et; red yok, değişmezler, devirsiz eşle son bilanço ve gecikmiş aynı; C8'in gecikmişi İKİ OKUMA → susma kaydı
        s = U.uret(U.B16_TOHUMLAR[0], yogunluk=1)
        self.assertEqual(sum(1 for x in s["olaylar"] if x["tur"] == "kdv_mahsup" and x.get("ay") == "2026-04"), 0)
        # bakım 22 (README İ22-5, S-KD3AF-1 = A): devir açık faturayı fatura görünümü kalanıyla taşır → C8'in Mahsup Et'inde (B16S2 ↔ B16A1 150) karşı belge B16A1 devirli Açık Faturalar'da da
        # 150 açık (devirsizle aynı) → KABUL; bakım 21'in "İ21-7 × KD3-AF" SUS'u kalktı. Tohumun BÜTÜN denetimleri o Mahsup Et'le
        self.assertTrue(any(x.get("id") == "B16M1" for x in s["olaylar"]))
        r = M.kos(s)
        self.assertEqual([x["kod"] for x in r["redler"]], [])
        self.assertTrue(M.tumu_tuttu(r["degismezler"]), r["degismezler"])
        self.assertTrue(M.tumu_tuttu(r["devirler"][0]["degismezler"]), r["devirler"][0]["degismezler"])
        # bakım 17 (README İ17-1, S-DKD1-1 = A): İ16-13-gecikmis susması KALKTI — C8'in gecikmişi artık hesaplanır ve devirsiz eşiyle aynı
        self.assertNotIn("İ16-13-gecikmis", [x.get("kural") for x in r.get("susmalar", [])])
        self.assertIsNotNone(r["raporlar"]["gec_son"])
        r2 = M.kos(U.devirsiz(s))
        self.assertEqual([x["kod"] for x in r2["redler"]], [])
        self.assertEqual(r["raporlar"]["bil_yeni"]["aktif"], r2["raporlar"]["bil_yeni"]["aktif"])
        self.assertEqual(r["raporlar"]["gec_son"], r2["raporlar"]["gec_son"])

    def test_B16_sirayla_mahsupsuz_ay_yoksa_susar(self):
        # İ16-3 YENİ SUS: düğmenin mahsupsuz ay yokken davranışı kararda yok
        with self.assertRaises(AssertionError):
            M.kos(senaryo([o("satis_faturasi", "2026-05-10", cari="C1", M=10000, K=2000), o("kdv_mahsup", ay="2026-05"),
                           o("kdv_sirayla_mahsup", bugun="2027-01-05")]))

    def test_B16_sirayla_kilitli_ay_susar(self):
        # İ16-3 YENİ SUS: sıradaki ay kilitli (KILITLI_DONEM) — kararda yok
        with self.assertRaises(AssertionError):
            M.kos(senaryo([o("satis_faturasi", "2026-05-10", cari="C1", M=10000, K=2000), o("donem_kilitle", tarih="2026-06-30"),
                           o("kdv_sirayla_mahsup", bugun="2027-01-05")]))

    def test_B16_onceki_yil_eslestirme_590_susar(self):
        # İ16-8 YENİ SUS: K'den ÖNCEKİ yılda eşleştirmeyle 590 (kararın sınıfı K yılındaki eşleştirme)
        with self.assertRaises(AssertionError):
            M.kos(senaryo([o("kasa_acilis", "2025-02-01", tutar=50000),
                           o("acilis_eslestir", tarih="2025-02-01", satirlar=[{"hesap": "500", "alacak": 40000}, {"hesap": "590", "alacak": 10000}]),
                           o("satis_faturasi", "2026-05-10", cari="C1", M=10000, K=0), o("devir", K="2026-12-31", ad="devir")]))

    def test_B16_devirli_mahsup_kismen_acik_belge_susar(self):
        # İ16-13: devirli dosyada arşivdeki alış K'de KISMEN açık (S1 100 < A1 150 → A1'in 50'si açık) ve Mahsup Et tutarı K kalanından büyük — kâhin kurmadı → SUS
        # bakım 21: SUS artık Mahsup Et girilirken İ21-7 × KD3-AF ile (devirli Açık Faturalar A1 50 → RET, devirsiz A1 150 → KABUL; iki okuma) — sonuç yine SUS
        with self.assertRaises(AssertionError):
            M.kos(senaryo([o("satis_faturasi", "2026-12-05", id="S1", cari="C1", M=10000, K=0, vade="2026-12-20"),
                           o("alis_faturasi", "2026-12-10", id="A1", cari="C1", fatura_turu="gider", gider_turu="genel", M=15000, K=0),
                           o("donem_kilitle", tarih="2026-12-31"), o("devir", K="2026-12-31", ad="devir"),
                           o("satis_faturasi", "2027-01-10", id="S2", cari="C1", M=30000, K=0),
                           o("mahsup", "2027-01-17", id="M1", fatura1="S2", fatura2="A1", tutar=15000),
                           E.R("g", "gecikmis", cari="C1", tarih="2027-02-01")]))

    def test_B16_yenile_bag_eski_kalani_asiyordu_susar(self):
        # İ16-11 YENİ SUS: K sonrası bağlı tahsilatlar düzeltmeden ÖNCE de eski kalanı aşıyordu (bağ fazlası bağsızdı) ve yeni kalan pozitif — kararda yok
        with self.assertRaises(AssertionError):
            M.kos(senaryo([o("satis_faturasi", "2026-12-10", id="F1", cari="C1", M=50000, K=0), o("devir", K="2026-12-31", ad="devir"),
                           o("tahsilat", "2027-01-10", id="P1", cari="C1", yol="nakit", tutar=60000, fatura="F1"),
                           o("devri_yenile", ad="yenile", bugun="2027-02-10", duzeltmeler=[
                               o("satis_iade_faturasi", "2026-12-20", id="I1", cari="C1", M=20000, K=0, asil_fatura="F1")])]))

    def test_B16_onceki_yil_mahsupsuz_ay_yeni_yil_bilancosunda_kesin_degil(self):
        # M8-4 / EK-2 34 (R15) + İ16-2: devri DURDURMAYAN önceki yılın mahsupsuz ayı (2025-03, 391 20.000 dönem etiketli) yeni yılın bilançosunda "Kesin Değil" — ay listesiyle.
        # ELLE (model koşulmadan): 2026 ayları mahsuplu, 2025-03 mahsupsuz → bil_yeni (2027-01-01) kesin_degil "ONCEKI_YIL_KDV_MAHSUBU_YAPILMAMIS:2025-03" içerir, 2026 ayı içermez.
        # Kod sırasında (tam mutasyon UTC p1 / p2): İ16-1 ile s04 / s130'un mahsupsuz ayı devirden önce mahsup edildiği için bu kuralı bekleyen başka senaryo kalmadı → N11 / B19 YAŞADI;
        # bu test kapatır (kural eski — eski kâhinde de yeşil; yalnız testin dişi)
        r = M.kos(senaryo([o("satis_faturasi", "2025-03-10", id="S25", cari="C1", M=100000, K=20000),
                           o("satis_faturasi", "2026-06-10", id="S26", cari="C1", M=50000, K=10000), o("kdv_mahsup", ay="2026-06"),
                           o("devir", K="2026-12-31", ad="devir"), E.BIL("bil_yeni", "2027-01-01")]))
        self.assertEqual([x["kod"] for x in r["redler"]], [])
        kd = r["raporlar"]["bil_yeni"]["kesin_degil"]
        self.assertIn("ONCEKI_YIL_KDV_MAHSUBU_YAPILMAMIS:2025-03", kd)
        self.assertFalse([x for x in kd if x.startswith("ONCEKI_YIL_KDV_MAHSUBU_YAPILMAMIS:2026")], kd)

    def test_B16_kural_farki_onerisi_kismi_fark_fisi(self):
        # İ16-9: etkin fiş varken fark fişle TUTMUYORSA (kısmen) öneri "fark_fisi" — tutarı programın; s169'un kısmi eşi: fişten sonra kilitli döneme yeni açılış farkı (kilidi aç
        # yedekten, 2025 içine ikinci açılış, 2.4.9 kuralıyla yeniden kilitle)
        r = M.kos(senaryo([o("kasa_acilis", "2025-06-01", tutar=2230000), o("donem_kilitle", tarih="2025-12-31", kural="2.4.9"), o("kural_farki_duzelt"),
                           o("donem_kilidi_ac", tarih="2025-06-30", yedekten=True),
                           o("cari_acilis", "2025-07-01", cari="C1", yon="borc", tutar=50000, aciklama="Devreden bakiye"),
                           o("donem_kilitle", tarih="2025-12-31", kural="2.4.9"), E.R("kfo", "kural_farki_onerisi")]))
        self.assertEqual(r["raporlar"]["kfo"]["oneri"], "fark_fisi")


# ------------------------------------------------------------------------------------------------ kâhin bakımı 18 / K-D 6 (README İ18-1 … İ18-8; beklenenler ELLE, model koşulmadan yorumda)
class BakimB18(unittest.TestCase):
    MAH = [o("satis_faturasi", "2026-11-10", id="F1", cari="C1", M=100000, K=20000), o("kdv_mahsup", ay="2026-11"),
           o("satis_faturasi", "2026-12-05", id="F2", cari="C1", M=50000, K=10000),
           o("alis_faturasi", "2026-12-06", id="A1", cari="T1", fatura_turu="gider", gider_turu="genel", M=30000, K=6000), o("kdv_mahsup", ay="2026-12")]

    def test_B18_mahsuptan_sonra_alis_iadesi_susar(self):
        # İ18-6 SUS'u bakım 20'de KALKTI (S-DKSON-1 = A; README İ20-1): Aralık mahsubundan SONRA Aralık tarihli alış iadesi (indirilecek KDV'yi azaltır) → İ16-1 ölçüsüyle
        # RET DEVIR_KDV_MAHSUBU [2026-12] (ELLE: Aralık 191 etiketi 60 − 60 − 10 = −10 ≠ 0). (Test adı G3 / kanıt sürekliliği için aynen.)
        r = M.kos(senaryo(self.MAH + [o("alis_iade_faturasi", "2026-12-28", id="R1", cari="T1", fatura_turu="gider", M=5000, K=1000, asil_fatura="A1"),
                                      o("devir", K="2026-12-31", ad="d")]))
        self.assertEqual([(x["kod"], x.get("aylar")) for x in r["redler"]], [("DEVIR_KDV_MAHSUBU", ["2026-12"])])
        # ELLE: aynı iade mahsuptan ÖNCE (mahsup onu içerir: H 100, İ 60 − 10 = 50 → 360 +50) → 191 / 391 Aralık etiketleri 0 → devir geçer
        r = M.kos(senaryo(self.MAH[:4] + [o("alis_iade_faturasi", "2026-12-28", id="R1", cari="T1", fatura_turu="gider", M=5000, K=1000, asil_fatura="A1"),
                                          o("kdv_mahsup", ay="2026-12"), o("devir", K="2026-12-31", ad="d")]))
        self.assertEqual([x["kod"] for x in r["redler"]], [])
        # ELLE: mahsuptan sonra SATIŞ iadesi (hesaplananı azaltır — 191 Aralık +10) → SUS değil, İ16-1 aynen RET DEVIR_KDV_MAHSUBU [2026-12]
        r = M.kos(senaryo(self.MAH + [o("satis_iade_faturasi", "2026-12-28", id="I1", cari="C1", M=5000, K=1000, asil_fatura="F2"), o("devir", K="2026-12-31", ad="d")]))
        self.assertEqual([(x["kod"], x.get("aylar")) for x in r["redler"]], [("DEVIR_KDV_MAHSUBU", ["2026-12"])])

    def test_B18_kaynakli_pos_iadesi_ve_carili_kaynak_susar(self):
        # İ18-5: kayıt / stok kaynaklı POS tahsilatının iadesi dilde yok (girdi 1.7 yalnız devri sorar) → susar; kaynaklı tahsilatta cari ya da POS dışı yol → senaryo hatası
        p = o("tahsilat", "2026-05-10", id="P2", kaynak="kayit", yol="pos", pos="POS1", tutar=80000, komisyon=2000, valor="2026-05-12")
        with self.assertRaises(AssertionError) as c:
            M.kos(senaryo([p, o("pos_iade", "2026-05-20", id="PI1", tahsilat="P2", cari="C1", tutar=1000)]))
        self.assertIn("İ18-5", str(c.exception))
        for yanlis in (dict(p, cari="C1"), dict(p, yol="nakit")):
            with self.assertRaises(AssertionError):
                M.kos(senaryo([yanlis]))

    def test_B18_kaynakli_pos_defteri(self):
        # İ18-5 (dil eki §4 (e)) ELLE — KG-6 A: kayıt POS'u 800 brüt / 20 komisyon, stok POS'u 1.200 / 30 komisyon, valör 12.05 → 102.B1 780 + 1.170 = 1.950, 653 50, 108 0,
        # cari yok; alacak tarafı (gelir / 391 — KG-2 dalı dahil) aynı tutarlı NAKİT kayıt tahsilatı ve nakit stok satışıyla AYNI hesaplar (yalnız para tarafı 100 yerine 108 → 102)
        pos = [o("tahsilat", "2026-05-10", id="P2", kaynak="kayit", yol="pos", pos="POS1", tutar=80000, komisyon=2000, valor="2026-05-12"),
               o("tahsilat", "2026-05-10", id="P3", kaynak="stok", yol="pos", pos="POS1", tutar=120000, komisyon=3000, valor="2026-05-12", urun="U1", miktar=1)]
        nakit = [o("kayit_tahsilati", "2026-05-10", tutar=80000), o("stok_cikis_satis", "2026-05-10", urun="U1", miktar=1, tutar=120000, karsi="nakit")]
        for kg2 in ("A", "B"):
            kural = M.Kurallar(KG2=kg2)
            sp = M.kos(senaryo(pos + [E.MZ("mz", "2026-05-01", "2026-05-31")]), kural)["raporlar"]["mz"]["satirlar"]
            sn = M.kos(senaryo(nakit + [E.MZ("mz", "2026-05-01", "2026-05-31")]), kural)["raporlar"]["mz"]["satirlar"]
            self.assertEqual((sp["102.B1"]["bakiye"], sp["653"]["bakiye"], sp.get("108.POS1", {}).get("bakiye", 0)), (195000, 5000, 0))
            self.assertFalse(any(k.startswith("120|") for k in sp))
            self.assertEqual({k: v["bakiye"] for k, v in sp.items() if k not in ("102.B1", "108.POS1", "653")},
                             {k: v["bakiye"] for k, v in sn.items() if k != "100"}, kg2)
            self.assertEqual("391" in sp, kg2 == "B")          # KG-2 B: U1 %20 iç yüzde → 391 −200; A: KDV ayrılmaz



# ------------------------------------------------------------------------------------------------ kâhin bakımı 20 / K-D 8 (README İ20-1, İ20-9 5.2, İ20-11 §7)
class BakimB20(unittest.TestCase):
    def test_B20_rastgele_mahsuptan_sonra_iptal_adimlarla(self):
        # §7 rastgele bölümü (İ20-1): B20 tohumları (düşük yoğunluk) — Aralık alışı Aralık mahsubundan SONRA iptal, Aralık Geri Al → yeniden mahsup; devir geçer, değişmezler,
        # devirsiz eşle son bilanço ve gecikmiş aynı
        for t in U.B20_TOHUMLAR:
            s = U.uret(t, yogunluk=1)
            ol = s["olaylar"]
            mah = [i for i, x in enumerate(ol) if x["tur"] == "kdv_mahsup" and x.get("ay") == "2026-12"]
            ipt = next(i for i, x in enumerate(ol) if x["tur"] == "iptal" and x.get("kaynak") == "B20A1")
            self.assertTrue(len(mah) == 2 and mah[0] < ipt < mah[1], (t, mah, ipt))      # iptal ilk Aralık mahsubundan SONRA, yeniden mahsuptan ÖNCE
            r = M.kos(s)
            self.assertEqual([x["kod"] for x in r["redler"]], [], t)
            self.assertTrue(M.tumu_tuttu(r["degismezler"]), r["degismezler"])
            self.assertTrue(M.tumu_tuttu(r["devirler"][0]["degismezler"]), r["devirler"][0]["degismezler"])
            r2 = M.kos(U.devirsiz(s))
            self.assertEqual([x["kod"] for x in r2["redler"]], [], t)
            self.assertEqual(r["raporlar"]["bil_yeni"]["aktif"], r2["raporlar"]["bil_yeni"]["aktif"], t)
            self.assertEqual(r["raporlar"]["gec_son"], r2["raporlar"]["gec_son"], t)

    def test_B20_rastgele_adimsiz_devir_durur(self):
        # İ20-1: aynı tohumlar Geri Al + yeniden mahsup ADIMSIZ → devir RET DEVIR_KDV_MAHSUBU, aylar ["2026-12"] (azalışın ayı)
        for t in U.B20_TOHUMLAR:
            s = U.uret(t, yogunluk=1, adimsiz=True)
            k = next(i for i, x in enumerate(s["olaylar"]) if x["tur"] == "devir")
            s["olaylar"] = s["olaylar"][:k + 1]
            r = M.kos(s)
            self.assertEqual([(x["kod"], x.get("aylar")) for x in r["redler"]], [("DEVIR_KDV_MAHSUBU", ["2026-12"])], t)

    def test_KG12_cok_yilli_arsiv_degismezi(self):
        # girdi 5.2 (DEVIR-PLANI KG-12 = A): çok yıllı devir zincirinde (iki devir) her arşiv yılı kendi içinde denk (aktif = pasif, mizan dengesi), arşivin kapanışı sonraki
        # yılın açılışına eşit, arşivde 6 / 7 sıfır, devir yapılmamış önceki yılların sonucu M4 / KG-12 A ile (m4_m6_kapanis)
        zincir = 0
        for sen in E.SENARYOLAR:
            x = dict(sen)
            x.update(copy.deepcopy(E.TANIM))
            for et in M.dal_etiketleri(x):
                try:
                    r = M.kos(x, M.Kurallar.etiketten(et))
                except AssertionError:
                    continue                                  # kâhinin SUS'u (senaryo hatası sınıfı)
                if len(r["devirler"]) < 2:
                    continue
                zincir += 1
                for ad, dg in r["degismezler"].items():
                    if ad.startswith("arsiv:"):
                        self.assertEqual((dg["aktif_pasif"], dg["mizan_dengesi"]), ([], []), (sen["ad"], ad))
                for dv in r["devirler"]:
                    d = dv["degismezler"]
                    self.assertEqual((d["kapanis_acilis"], d["m4_m6_kapanis"], d["arsiv_6_7_sifir"]), ([], [], []), (sen["ad"], dv["K"]))
        self.assertGreaterEqual(zincir, 4)                    # s134, s135, s142, s156 (+ bakım 20'nin iki devirli senaryoları)


# ------------------------------------------------------------------------------------------------ kâhin bakımı 21 / K-D 9 (README İ21-2, İ21-4, İ21-7)
class BakimB21(unittest.TestCase):
    def test_B22_K2_azalis_K_araligi_duser(self):
        # bakım 22 İ22-1 (S-K2DUS-1 = A; bakım 21'in (s1) SUS'u KALKTI): K'nin Aralık mahsubu Geri Al + yeniden → K−2 (2024-12) artığını ayrı satırla düşer. ELLE (_S206): H 100, İ 60 + (−10) = 50,
        # D 0 → B 391 100 / A 191 60 / B 191 10 (2024-12) / A 360 50; devir GEÇER
        r = M.kos(senaryo(E._S206 + [o("kdv_mahsup_geri_al", ay="2026-12"), o("kdv_mahsup", ay="2026-12"),
                                     E.R("yev", "yevmiye", bas="2026-12-31", son="2026-12-31"), o("devir", K="2026-12-31", bugun="2027-02-05", ad="d")]))
        self.assertEqual([x["kod"] for x in r["redler"]], [])
        self.assertEqual(r["raporlar"]["yev"][-1]["satirlar"], [{"h": "391", "b": 10000, "e": {"donem": "2026-12"}}, {"h": "191", "a": 6000, "e": {"donem": "2026-12"}},
                                                               {"h": "191", "b": 1000, "e": {"donem": "2024-12"}}, {"h": "360", "a": 5000}])
        self.assertEqual(r["raporlar"]["d"]["yeni_acilis"]["360"], -(1000 + 16000 + 5000))

    def test_B22_K2_azalis_K1_araligi_sonra_yazilinca_duser(self):
        # bakım 22 İ22-1 birleşik kural ("azalış ondan SONRA yazılan ilk Aralık mahsubunda düşülür"; bakım 21'in (s2) SUS'u KALKTI): K−1'in (2025) Aralık mahsubu azalıştan SONRA ilk kez yazılır →
        # 2024-12 artığı Y−1 artığıdır (İ20-3 (ii)) → düşer. ELLE: 2025 hareketsiz: H 0, İ 0 + (−10), D 0 → B 191 10 (2024-12) / A 360 10; K'nin Aralık fişi DEĞİŞMEZ; devir GEÇER
        r = M.kos(senaryo(E._S206 + [o("kdv_mahsup", ay="2025-12"), E.R("yev", "yevmiye", bas="2025-12-31", son="2025-12-31"),
                                     o("devir", K="2026-12-31", bugun="2027-02-05", ad="d")]))
        self.assertEqual([x["kod"] for x in r["redler"]], [])
        self.assertEqual([m["satirlar"] for m in r["raporlar"]["yev"]], [[{"h": "191", "b": 1000, "e": {"donem": "2024-12"}}, {"h": "360", "a": 1000}]])
        self.assertEqual(r["raporlar"]["d"]["yeni_acilis"]["360"], -(1000 + 16000 + 4000 + 1000))

    def test_B21_kalemsiz_iade_bolme_matrah_once(self):
        # İ21-4 (kb2-4 = A): matrah = yuvarla(toplam ÷ (1 + oran)) (G-1 yarım yukarı), KDV = toplam − matrah. ELLE: 999,99 %20 → 833,33 + 166,66 (B: 833,32 + 166,67);
        # 150,00 %20 → 125,00 + 25,00 (iki okumada aynı); 100,01 %10 → 90,92 + 9,09 (100,01 ÷ 1,10 = 90,918… → 90,92); 0,03 %20 → 0,03 + 0,00 (0,025 → yarım yukarı 0,03);
        # 1,00 %1 → 0,99 + 0,01 (0,990099… → 0,99)
        for (top, oran), bek in (((99999, 20), (83333, 16666)), ((15000, 20), (12500, 2500)), ((10001, 10), (9092, 909)), ((3, 20), (3, 0)), ((100, 1), (99, 1)), ((5000, 0), (5000, 0))):
            self.assertEqual(M.kalemsiz_iade_bol(top, oran), bek, (top, oran))

    def test_B21_kalemsiz_iade_degismezi_elle_senaryolarda(self):
        # İ21-4 DEĞİŞMEZ: her elle senaryonun kalemsiz iadesinde (M, K) = kalemsiz_iade_bol(M + K, r) olan bir yasal oran r bulunur (K = 0 ↔ r = 0) — sürücü programa KDV dahil
        # toplamı (M + K) ve oranı girer, program şık A ile böler; bu değişmez senaryonun M / K'sinin o bölmeyle tutarlı olduğunu söyler. s207 (999,99 %20) dahil.
        n = 0
        for s in E.SENARYOLAR:
            for x in s["olaylar"]:
                if x["tur"] in ("satis_iade_faturasi", "alis_iade_faturasi") and not x.get("kalemler"):
                    n += 1
                    M_, K_ = x["M"], x.get("K", 0)
                    self.assertTrue(any(M.kalemsiz_iade_bol(M_ + K_, r) == (M_, K_) for r in M.KDV_ORANLARI), (s["ad"], x.get("id"), M_, K_))
        self.assertGreaterEqual(n, 40)

    def test_B21_mahsup_devirden_once_kabul_devirde_I16_13_susar(self):
        # bakım 21 (README İ21-7; tam mutasyonda B149b sağ kaldı): Mahsup Et devirden ÖNCE girilir (devirsiz fatura görünümünde A1 150 açık → KABUL); devirden sonra arşivde A1'in K kalanı
        # 50 < 150 → İ16-13 SUS'u bu sırada hâlâ erişilir (devirden SONRA girilen aynı Mahsup Et İ21-7 × KD3-AF ile susar). ELLE devirsiz: A1 150'nin tamamı Mahsup Et'le S2'ye
        # bağlı (bağlar önce) → S1 100 (vade 20.12) + S2 300 − 150 = 150 (vade 10.01) açık, ikisi de 01.02'de vadesi geçmiş → gecikmiş 250,00
        ols = [o("satis_faturasi", "2026-12-05", id="S1", cari="C1", M=10000, K=0, vade="2026-12-20"),
               o("alis_faturasi", "2026-12-10", id="A1", cari="C1", fatura_turu="gider", gider_turu="genel", M=15000, K=0),
               o("donem_kilitle", tarih="2026-12-31"), o("satis_faturasi", "2027-01-10", id="S2", cari="C1", M=30000, K=0),
               o("mahsup", "2027-01-17", id="M1", fatura1="S2", fatura2="A1", tutar=15000)]
        r = M.kos(senaryo(ols + [E.R("g", "gecikmis", cari="C1", tarih="2027-02-01")]))
        self.assertEqual((r["redler"], r["raporlar"]["g"]["gecikmis"]), ([], 25000))
        with self.assertRaises(AssertionError) as cm:
            M.kos(senaryo(ols + [o("devir", K="2026-12-31", ad="devir"), E.R("g", "gecikmis", cari="C1", tarih="2027-02-01")]))
        self.assertIn("İ16-13", str(cm.exception))

    def test_B22_mahsup_acik_siniri_yedekten_aynen(self):
        # bakım 22 İ22-3 / İ22-4 (S-KSEML-S20 = B, S-KSEML-S20b = A; bakım 21'in "İ21-7 × S20" SUS'u KALKTI): yedekten gelen, açığı aşan Mahsup Et AYNEN kabul; F1 Açık Faturalar'da 0 (eksi değil),
        # A1 kapalı, tahsilat avans (açık kalem). Açığı aşmayan yedek Mahsup Et de kabul. ELLE: s213'ün verisi
        ols = [o("satis_faturasi", "2026-11-01", id="F1", cari="C1", M=10000, K=0), o("tahsilat", "2026-11-10", id="T", cari="C1", yol="nakit", tutar=10000),
               o("alis_faturasi", "2026-11-12", id="A1", cari="C1", fatura_turu="gider", gider_turu="genel", M=10000, K=0)]
        mm = dict(o("mahsup", "2026-11-20", id="MM", fatura1="F1", fatura2="A1", tutar=10000), yedekten=True)
        r = M.kos(senaryo(ols + [mm, E.R("af", "acik_faturalar", cari="C1", tarih="2026-11-30"), E.R("ak", "acik_kalemler", cari="C1", tarih="2026-11-30")]))
        self.assertEqual((r["redler"], r["raporlar"]["af"]), ([], []))
        self.assertEqual(r["raporlar"]["ak"], [{"k": "tahsilat:T", "tur": "tahsilat", "kalan": -10000, "vade": "2026-11-10", "tarih": "2026-11-10"}])
        # karşı örnek: aynı Mahsup Et YENİ girilirse (yedekten değil) S-KSEML-1 = A RET
        r = M.kos(senaryo(ols + [dict(mm, yedekten=False)]))
        self.assertEqual([x["kod"] for x in r["redler"]], ["MAHSUP_ACIK_ASIMI"])
        r = M.kos(senaryo([ols[0], ols[2], mm]))
        self.assertEqual(r["redler"], [])

    def test_B21_mahsup_acik_siniri_girildigi_an(self):
        # İ21-7 "girildiği an" TEK OKUMA: Mahsup Et'in TARİHİNDEN sonra tarihli ama ondan ÖNCE yazılmış bağsız tahsilat da açığı düşürür → RET (o ana kadar yazılmış bütün kayıtlar).
        # ELLE: MF1 01.11 100, MA1 25.11 100, MT 30.11 bağsız 100 (yazıldı), Mahsup Et 28.11 → MF1 açığı 0 → RET; tutar açığa eşitse KABUL, bir kuruş fazlası RET.
        mf, ma = E._S210[0], E._S210[2]
        r = M.kos(senaryo([mf, ma, dict(E._S210[1], tarih="2026-11-30"), E._S210[3]]))
        self.assertEqual([x["kod"] for x in r["redler"]], ["MAHSUP_ACIK_ASIMI"])
        r = M.kos(senaryo([mf, ma, dict(E._S210[1], tutar=4000), dict(E._S210[3], tutar=6000)]))
        self.assertEqual([x["kod"] for x in r["redler"]], [])
        r = M.kos(senaryo([mf, ma, dict(E._S210[1], tutar=4000), dict(E._S210[3], tutar=6001)]))
        self.assertEqual([x["kod"] for x in r["redler"]], ["MAHSUP_ACIK_ASIMI"])


# ------------------------------------------------------------------------------------------------ diskteki dosyalar (mutasyonda koşmaz)
class BakimB23(unittest.TestCase):
    """Kâhin bakımı 23 / K-D 11 (README İ23-1 … İ23-16). Beklenenler ELLE (hesap yorumda; kuruş)."""

    def F(self, id, tarih, M, K=0, c="C1", **kw):
        return o("satis_faturasi", tarih, id=id, cari=c, M=M, K=K, **kw)

    def kos(self, ols, **ek):
        r = M.kos(senaryo(ols, **ek))
        self.assertTrue(M.tumu_tuttu(r["degismezler"]), r["degismezler"])
        for d in r["devirler"]:
            self.assertTrue(M.tumu_tuttu(d["degismezler"]), d["degismezler"])
        return r

    def redler(self, r):
        return [x["kod"] for x in r["redler"]]

    def sus(self, ols, parca):
        with self.assertRaises(AssertionError) as c:
            M.kos(senaryo(ols + [E.R("yev", "yevmiye")]))
        self.assertIn(parca, str(c.exception))

    def test_iptal_maddeleri(self):
        # tevkifatlı satış 1.000 + 200 − 100: asıl B 120 1.100 / A 600 1.000 / A 391 100; iptal günü aynısı ters. Eski sürümün iptali (yedekten) iz bırakmaz
        for yedek in (False, True):
            yev, r = yevmiye([self.F("F", "2026-03-01", 1000, 200, T=100), o("iptal", "2026-04-02", kaynak="F", **({"yedekten": True} if yedek else {}))])
            if yedek:
                self.assertEqual(yev, [])
                continue
            self.assertEqual([(m["tarih"], m["tur"], satirlar(m)) for m in yev],
                             [("2026-03-01", "satis_faturasi", {"120|C1": 1100, "600": -1000, "391": -100}), ("2026-04-02", "fatura_iptal", {"120|C1": -1100, "600": 1000, "391": 100})])
        # e-SMM (stopaj 193) ve gelen SMM (360): aynı hesaplar ters yönde
        yev, _ = yevmiye([o("esmm", "2026-03-01", id="E", cari="C1", brut=1000, K=200, S=200), o("gelen_smm", "2026-03-02", id="G", cari="T1", brut=500, K=100, S=100),
                          o("iptal", "2026-03-05", kaynak="E"), o("iptal", "2026-03-06", kaynak="G")])
        self.assertEqual([satirlar(m) for m in yev[2:]], [{"120|C1": -1000, "193": -200, "600": 1000, "391": 200}, {"320|T1": 500, "360": 100, "770": -500, "191": -100}])
        # satıştan iade faturasının iptali: 610 / 191 geri alınır, para iadesi (formdaki) iz bırakmadan kalkar; önce iadesi iptal edilen fatura sonra iptal edilebilir
        yev, r = yevmiye([self.F("F", "2026-03-01", 1000, 200), o("satis_iade_faturasi", "2026-03-03", id="I", cari="C1", M=100, K=20, asil_fatura="F", para_iadesi="nakit"),
                          o("iptal", "2026-03-04", kaynak="F"), o("iptal", "2026-03-05", kaynak="I"), o("iptal", "2026-03-06", kaynak="F")])
        self.assertEqual(self.redler(r), ["IPTAL_IADELI"])
        self.assertEqual([(m["kaynak"], satirlar(m)) for m in yev[1:]], [("I", {"610": 100, "191": 20, "120|C1": -120}), ("I", {"610": -100, "191": -20, "120|C1": 120}),
                                                                         ("F", {"120|C1": -1200, "600": 1000, "391": 200})])

    def test_yil_siniri_ve_mahsup(self):
        # Kasım mahsuplu, Aralık mahsupsuz: 31.12'de iptal kabul (madde 31.12); 03.01'de iptal de 31.12
        for gun in ("2026-12-31", "2027-01-03", "2028-05-05"):
            yev, r = yevmiye([self.F("F", "2026-11-10", 1000, 200), o("kdv_mahsup", ay="2026-11"), o("iptal", gun, kaynak="F")])
            self.assertEqual((self.redler(r), yev[-1]["tarih"], yev[-1]["tur"]), ([], "2026-12-31", "fatura_iptal"))
        # alış 28.12 (dönem Aralık) 03.01'de iptal: ters 191 satırı Aralık'a (Aralık net 0, Ocak 0); dönem Ocak ise Ocak'a (800 − 800)
        for ia, ay in ((None, "2026-12"), ("2027-01", "2027-01")):
            r = self.kos([o("alis_faturasi", "2026-12-28", id="A", cari="T1", fatura_turu="gider", M=400, K=80, **({"indirim_ayi": ia} if ia else {})),
                          o("iptal", "2027-01-03", kaynak="A"), E.R("yev", "yevmiye"), E.R("k12", "kdv_ozeti", ay="2026-12"), E.R("k1", "kdv_ozeti", ay="2027-01")])
            self.assertEqual([r["raporlar"][x]["indirilecek"] for x in ("k12", "k1")], [0, 0])
            self.assertEqual({s["e"]["donem"] for m in r["raporlar"]["yev"] for s in m["satirlar"] if s["h"] == "191"}, {ay})

    def test_susmalar(self):
        F = self.F("F", "2026-03-01", 1000, 200)
        self.sus([F, o("iptal", kaynak="F")], "İ23-1")                                                    # iptal günü yok
        self.sus([F, o("iptal", "2026-02-01", kaynak="F")], "İ23-1")                                      # faturadan önce
        self.sus([F, self.F("F2", "2026-04-01", 100, 20), o("kdv_mahsup", ay="2026-04"), o("iptal", "2026-04-10", kaynak="F")], "İ23-3")
        self.sus([o("borc_yaz", "2026-03-01", cari="T1", tutar=100), o("alacak_yaz", "2026-03-02", cari="T1", tutar=10, neden="indirim")], "S-MMI-2")
        self.sus([o("esmm", "2026-03-01", id="E", cari="C1", brut=1000, K=200), o("supheliye_al", "2026-04-01", id="S", cari="C1", tutar=1200),
                  o("degersiz_yaz", "2026-05-01", cari="C1", kayit="S", kdv_payi=True)], "İ23-12")

    def test_cari_gorunumu_siniri(self):
        # İ23-4: F 1.200 (01.03) 05.04'te iptal; 15.03'te defterde 120 = 1.200, cari görünümü 0 → 15.03 tarihli Şüpheliye Al 100 reddedilir; ikinci fatura 300 kadar kabul
        ols = [self.F("F", "2026-03-01", 1000, 200), self.F("F2", "2026-03-02", 300), o("iptal", "2026-04-05", kaynak="F")]
        r = self.kos(ols + [o("supheliye_al", "2026-03-15", id="S", cari="C1", tutar=301), o("supheliye_al", "2026-03-15", id="S", cari="C1", tutar=300)])
        self.assertEqual(self.redler(r), ["SUPHELI_FAZLA"])

    def test_iptal_oncesi_raporlar_degismez(self):
        # EK-3 §H değişmez (1) / (2): t < iptal günü raporları iptalden önce alınanla aynı; ters gününden sonra defterin cari ve KDV toplamı fatura hiç girilmemiş gibi
        import random
        for tohum in (1, 2, 3):
            g = random.Random(tohum)
            ols, ipt, adet = [o("alis_faturasi", "2026-01-02", id="A0", cari="T1", fatura_turu="stok", M=100000, K=20000, kalemler=[{"urun": "U1", "miktar": 100}])], [], 0
            for ay in range(1, 7):
                for _ in range(4):
                    adet += 1
                    gun = f"2026-{ay:02d}-{4 + 6 * (_ % 4):02d}"
                    m = g.randrange(1000, 90000)
                    if g.random() < 0.6:
                        ols.append(self.F(f"X{adet}", gun, m, m * 2 // 10, c=g.choice(["C1", "C2", "C3"]), kalemler=[{"urun": "U1", "miktar": g.randrange(1, 4)}]))
                    else:
                        ols.append(o("alis_faturasi", gun, id=f"X{adet}", cari=g.choice(["T1", "T2"]), fatura_turu="stok", M=m, K=m * 2 // 10, kalemler=[{"urun": "U1", "miktar": g.randrange(1, 9)}]))
                    if g.random() < 0.4:
                        ipt.append(f"X{adet}")
            iptal = [o("iptal", f"2026-07-{5 + i:02d}", kaynak=x) for i, x in enumerate(ipt)]
            self.assertGreater(len(iptal), 3)
            rap = [x for a in range(1, 7) for x in (E.MZ(f"m{a}", "2026-01-01", M.ay_sonu(f"2026-{a:02d}")), E.GT(f"g{a}", "2026-01-01", M.ay_sonu(f"2026-{a:02d}")),
                                                   E.BIL(f"b{a}", M.ay_sonu(f"2026-{a:02d}")), E.R(f"k{a}", "kdv_ozeti", ay=f"2026-{a:02d}"))]
            once, sonra = self.kos(ols + rap)["raporlar"], self.kos(ols + iptal + rap)["raporlar"]
            self.assertEqual(once, sonra)
            son = [E.MZ("mz", "2026-01-01", "2026-07-31"), E.R("dg", "degerleme", tarih="2026-07-31")]
            a = self.kos(ols + iptal + son)["raporlar"]
            b = self.kos([x for x in ols if x["id"] not in ipt] + son)["raporlar"]
            self.assertEqual({k: v["bakiye"] for k, v in a["mz"]["satirlar"].items() if v["bakiye"]}, {k: v["bakiye"] for k, v in b["mz"]["satirlar"].items() if v["bakiye"]})
            self.assertEqual(a["dg"]["toplam"], b["dg"]["toplam"])

    def test_devri_yenile_iptal(self):
        # Devri Yenile oturumunda (iptal günü yeni yılda) 2026 faturasının iptali: ters madde 31.12.2026 → açılışta 120|C1 0, devirsiz eşle aynı
        ols = [self.F("F", "2026-12-28", 1000), self.F("F2", "2026-12-29", 500, c="C3")]
        r = self.kos(ols + [o("devir", K="2026-12-31", ad="d"), o("devri_yenile", ad="y", duzeltmeler=[o("iptal", "2027-01-05", kaynak="F")])])
        self.assertEqual(self.redler(r), [])
        self.assertEqual((r["raporlar"]["d"]["yeni_acilis"], r["raporlar"]["y"]["yeni_acilis"]), ({"120|C1": 1000, "120|C3": 500, "590": -1500}, {"120|C3": 500, "590": -500}))

    def test_kapali_kart(self):
        # KS41-5: kapanıştan önceki tarihle de reddedilir; Kartı Kapat kaydı kaldırılınca (Yeniden Aç) kabul; devirli dosyada da ret
        T = [{"vade": "2026-05-01", "tutar": 600}, {"vade": "2027-03-01", "tutar": 300}]
        ols = [o("taksit_karti", "2026-01-15", id="TK", cari="C1", kaynak="yeni_borc", toplam=900, taksitler=T), o("taksit_kapat", "2026-06-01", id="KP", kart="TK")]
        P = lambda gun: o("tahsilat", gun, cari="C1", yol="nakit", tutar=100, taksit_karti="TK")
        r = self.kos(ols + [P("2026-05-20"), P("2026-06-02"), o("sil", kaynak="KP"), P("2026-06-03"), E.MZ("mz", "2026-01-01", "2026-12-31")])
        self.assertEqual((self.redler(r), r["raporlar"]["mz"]["satirlar"]["120|C1"]["bakiye"]), (["KART_KAPALI", "KART_KAPALI"], 800))
        r = self.kos(ols + [o("devir", K="2026-12-31", ad="d"), P("2027-01-05"), E.MZ("mz", "2027-01-01", "2027-01-31")])
        self.assertEqual((self.redler(r), r["raporlar"]["mz"]["satirlar"]["120|C1"]["bakiye"]), (["KART_KAPALI"], 900))

    def test_degersiz_payi_koseleri(self):
        # (a) fazla tutar reddi; (b) faturanın KENDİ taksit kartında pay var, yeni borç kartında yok; (c) kutusu işaretsiz parça birikime girmez
        K = [{"vade": "2026-04-01", "tutar": 1200}]
        son = [E.R("k", "kdv_ozeti", ay="2026-06")]
        r = self.kos([self.F("F", "2026-03-01", 1000, 200), o("taksit_karti", "2026-03-01", id="TK", cari="C1", kaynak="fatura", fatura="F", toplam=1200, taksitler=K),
                      o("taksit_karti", "2026-03-02", id="TY", cari="C3", kaynak="yeni_borc", toplam=1200, taksitler=K),
                      o("supheliye_al", "2026-05-01", id="S1", cari="C1", tutar=1200), o("supheliye_al", "2026-05-01", id="S3", cari="C3", tutar=1200),
                      o("degersiz_yaz", "2026-06-01", cari="C1", kayit="S1", tutar=1201, kdv_payi=True), o("degersiz_yaz", "2026-06-01", cari="C1", kayit="S1", tutar=600),
                      o("degersiz_yaz", "2026-06-02", cari="C1", kayit="S1", tutar=600, kdv_payi=True), o("degersiz_yaz", "2026-06-02", cari="C3", kayit="S3", kdv_payi=True)] + son)
        self.assertEqual((self.redler(r), r["raporlar"]["k"]["indirilecek"]), (["DEGERSIZ_FAZLA"], 100))
        # (d) devirli birikim: 1.000,00 (KDV 166,67); 2026'da 333,33 → 55,56; 2027'de 333,33 → birikimli 111,11 − 55,56 = 55,55 (ayrı yuvarlansa 55,56), kalan 55,56
        ols = [self.F("F", "2026-03-01", 83333, 16667), o("kdv_mahsup", ay="2026-03"), o("supheliye_al", "2026-05-01", id="S", cari="C1", tutar=100000),
               o("degersiz_yaz", "2026-06-01", cari="C1", kayit="S", tutar=33333, kdv_payi=True), o("kdv_mahsup", ay="2026-06")]
        yy = [o("degersiz_yaz", "2027-02-01", cari="C1", kayit="S", tutar=33333, kdv_payi=True), o("degersiz_yaz", "2027-03-01", cari="C1", kayit="S", kdv_payi=True),
              E.R("k2", "kdv_ozeti", ay="2027-02"), E.R("k3", "kdv_ozeti", ay="2027-03")]
        for ara in ([], [o("devir", K="2026-12-31", ad="d")]):
            r = self.kos(ols + ara + yy)
            self.assertEqual((self.redler(r), r["raporlar"]["k2"]["indirilecek"], r["raporlar"]["k3"]["indirilecek"]), ([], 5555, 5556))
        # (e) ilk parça kutusuz: 333,33 (pay 0); ikincisi kutulu: birikim yalnız kendisi → 333,33 × 166,67 ÷ 1.000 = 55,56 (kutusuz parça birikime girseydi 111,11 − 55,56 = 55,55)
        r = self.kos(ols[:3] + [o("degersiz_yaz", "2026-06-01", cari="C1", kayit="S", tutar=33333), o("degersiz_yaz", "2026-06-02", cari="C1", kayit="S", tutar=33333, kdv_payi=True)] + son)
        self.assertEqual((self.redler(r), r["raporlar"]["k"]["indirilecek"]), ([], 5556))

    def test_alacak_yaz_indirim_supheli_caride(self):
        # K3: Alacak Yaz önce şüpheliden (128 700), kalan 120 200; 611 tutarın tamamı (900)
        yev, _ = yevmiye([self.F("F", "2026-03-01", 1000), o("supheliye_al", "2026-04-01", id="S", cari="C1", tutar=700),
                          o("alacak_yaz", "2026-04-02", id="Y", cari="C1", tutar=900, neden="indirim", aciklama="İskonto")])
        self.assertEqual(satirlar(yev[-1]), {"611": 900, "128|C1": -700, "120|C1": -200})


class BakimB24(unittest.TestCase):
    """Kâhin bakımı 24 / K-D 12 (README İ24-1 … İ24-6). Beklenenler ELLE (hesap yorumda; kuruş)."""

    kos, redler, sus, F = BakimB23.kos, BakimB23.redler, BakimB23.sus, BakimB23.F

    def test_gider_turu_yazilmamis(self):
        # İ24-1: alanın yokluğu = ekranda dokunulmayan "Diğer Giderler" → 770; listede olmayan değer → 770.90
        for v, h in (({}, "770"), ({"gider_turu": "diger"}, "770"), ({"gider_turu": "xyz"}, "770.90")):
            yev, _ = yevmiye([o("alis_faturasi", "2026-03-01", id="A", cari="T1", fatura_turu="gider", M=1000, K=200, **v)])
            self.assertEqual(satirlar(yev[0]), {h: 1000, "191": 200, "320|T1": -1200})

    def test_alis_silme_ayi(self):
        # İ24-2: Aralık faturası. (dönem, mahsup edilen ay) → red var mı; silinirse 320 0, silinmezse −1.200
        A = lambda **kw: o("alis_faturasi", "2026-12-20", id="A", cari="T1", fatura_turu="gider", M=1000, K=200, **kw)
        dolgu = [self.F("F1", "2026-12-01", 5000, 1000), self.F("F2", "2027-01-02", 5000, 1000)]
        for kw, ay, red in (({}, "2026-12", True), ({}, "2027-01", False), ({"indirim_ayi": "2027-01"}, "2026-12", False), ({"indirim_ayi": "2027-01"}, "2027-01", True),
                            ({"indirim_ayi": "2026-12"}, "2026-12", True)):
            r = self.kos([dolgu[0], A(**kw), dolgu[1], o("kdv_mahsup", ay=ay), o("sil", kaynak="A"), E.MZ("mz", "2026-01-01", "2027-01-31")])
            self.assertEqual((self.redler(r), yol_al(r, "mz/satirlar/320|T1/bakiye", 0)), (["FATURA_SIL_KDV_MAHSUPLU"], -1200) if red else ([], 0), (kw, ay))

    def test_fiyatsiz_urun_susmalari(self):
        # İ24-5 (b): U3'ün kart fiyatı yok. Fiyatsız açılış (yanında fiyatlı giriş olsa da) ve yalnız fiyat taşımayan giriş → devirde SUS; K miktarı 0 ise susma yok
        D = [o("devir", K="2026-12-31", ad="d")]
        AC = o("stok_acilis", "2026-01-01", kalemler=[{"urun": "U3", "miktar": 4, "birim_maliyet": 0}])
        G = o("stok_giris", "2026-05-01", urun="U3", miktar=2, tutar=600, karsi="nakit")
        kasa = o("kasa_acilis", "2026-01-01", tutar=10000)
        self.sus([kasa, AC] + D, "S-255-28")
        self.sus([kasa, AC, G] + D, "S-255-28")
        self.sus([kasa, o("stok_duzeltme", "2026-05-01", urun="U3", miktar=3)] + D, "S-255-28")
        r = self.kos([kasa, AC, o("stok_duzeltme", "2026-06-01", urun="U3", miktar=-4)] + D)
        self.assertEqual(r["raporlar"]["d"]["acilis"]["stok"], {})
        # kart fiyatı yazan üründe (U2 25,00) fiyat taşımayan giriş: 3 × 2.500 = 7.500 (S-D4B1-1, değişmez)
        r = self.kos([kasa, o("stok_duzeltme", "2026-05-01", urun="U2", miktar=3)] + D)
        self.assertEqual(r["raporlar"]["d"]["acilis"]["stok"], {"U2": {"miktar": "3", "deger": 7500}})

    def test_mevcut_borc_kartinda_borc_yaz_ve_fatura(self):
        # İ24-4: kart Borç Yaz 300 + fatura 1.200; tamamı değersiz: 191 0, 659 1.500
        yev, r = yevmiye([o("borc_yaz", "2026-03-01", cari="C1", tutar=300, aciklama="Fark"), self.F("F", "2026-03-02", 1000, 200),
                          o("taksit_karti", "2026-04-01", id="TK", cari="C1", kaynak="mevcut_borc", toplam=1500, taksitler=[{"vade": "2026-05-01", "tutar": 1500}]),
                          o("supheliye_al", "2026-06-01", id="S", cari="C1", tutar=1500), o("degersiz_yaz", "2026-06-02", id="D", cari="C1", kayit="S", kdv_payi=True)])
        self.assertEqual((self.redler(r), satirlar(yev[-1])), ([], {"659": 1500, "128|C1": -1500}))


class BakimB25(unittest.TestCase):
    """Kâhin bakımı 25 / K-D 13 (README İ25-1 … İ25-7). Beklenenler ELLE (hesap yorumda; kuruş)."""
    kos, redler = BakimB23.kos, BakimB23.redler

    def bakiye(self, r, hesap, ad="mz"):
        return r["raporlar"][ad]["satirlar"].get(hesap, {}).get("bakiye", 0)

    def test_bag_kilit_gunleri(self):
        # s160'ın verisi: 31.03'te korunan kapanış → 280; sınır yoksa 408
        def tf2(*kilit):
            return self.kos(E._s160(list(kilit)) + E._R160)["raporlar"]["g"]["gecikmis"]
        KL, AC = (lambda t: o("donem_kilitle", tarih=t)), (lambda t=None: o("donem_kilidi_ac", **({"tarih": t} if t else {})))
        self.assertEqual(tf2(), 28000)                                             # kilit 31.03'te
        self.assertEqual(tf2(KL("2026-04-30"), KL("2026-12-31")), 28000)           # son kilit günü 30.04 (15.05'ten önce) → kapanış 15.03 ≤ 30.04
        self.assertEqual(tf2(KL("2026-12-31"), AC("2026-04-30"), KL("2026-12-31")), 28000)   # geri alma bağın gününün ÖNCESİNE: sınır 30.04
        self.assertEqual(tf2(AC("2026-03-10"), KL("2026-12-31")), 40800)           # sınır 10.03 kapanıştan (15.03) önce → karar (2)
        self.assertEqual(tf2(AC(), KL("2026-12-31")), 40800)                       # kaldırılan kilit: 31.03 sınır değil; 31.12 bağdan sonra
        self.assertEqual(tf2(KL("2026-12-31"), AC("2026-06-30"), AC("2026-02-28"), KL("2026-03-31")), 28000)   # 31.03 YENİDEN kilitlendi: yeni kilit günüdür

    def test_kart_tahsilati_bagi_ileri_kilit(self):
        # kart taksitleri 100 (01.02), 100 (01.06); 15.03 bağsız 100 ilk taksiti kapatır; kilit 31.03; 15.05 karta 100. Kilit 31.12'ye ilerler: 15.03 kapanışı korunur → 15.05 ikinci taksite
        # gider, F2 (vade 01.04) … kart bağının hedefi iki taksit: açık olan (01.06) kapanır; F2 açık kalır — kilitsiz de aynı. Ayırt eden: ikinci taksit yokken
        B = [o("satis_faturasi", "2026-01-10", id="F1", cari="C1", M=10000, K=0),
             o("taksit_karti", "2026-01-10", id="TK", cari="C1", kaynak="fatura", fatura="F1", toplam=10000, taksitler=[{"vade": "2026-02-01", "tutar": 10000}]),
             o("tahsilat", "2026-03-15", cari="C1", yol="nakit", tutar=10000), o("borc_yaz", "2026-03-16", id="B1", cari="C1", tutar=30000, vade="2027-06-01"),
             o("satis_faturasi", "2026-03-20", id="F2", cari="C1", M=10000, K=0), o("donem_kilitle", tarih="2026-03-31"),
             o("tahsilat", "2026-05-15", cari="C1", yol="nakit", tutar=10000, taksit_karti="TK")]
        G = [E.R("g", "gecikmis", cari="C1", tarih="2026-12-01")]
        # kilit korursa 15.05 F2'yi kapatır → gecikmiş 0; geri alınırsa 15.03 tahsilatı kendi gününde borçsuz, 16.03'te B1'e gider → F2 100 açık
        self.assertEqual(self.kos(B + [o("donem_kilitle", tarih="2026-10-31")] + G)["raporlar"]["g"]["gecikmis"], 0)
        self.assertEqual(self.kos(B + [o("donem_kilidi_ac")] + G)["raporlar"]["g"]["gecikmis"], 10000)

    def test_acik_faturalar_borc_alacak_yaz_birbiri(self):
        # Borç Yaz ↔ Alacak Yaz birbirini kapatır (kapsam yalnız fatura ↔ Borç / Alacak Yaz); tahsilat faturayı kapatır: F1 1.000 − 300 = 700
        r = self.kos([o("borc_yaz", "2026-03-01", cari="C1", tutar=20000, aciklama="Fark"), o("alacak_yaz", "2026-03-02", cari="C1", tutar=20000, aciklama="Fark"), self.F("F1", "2026-03-03", 100000),
                      o("tahsilat", "2026-03-04", cari="C1", yol="nakit", tutar=30000), E.R("af", "acik_faturalar", cari="C1", tarih="2026-03-31")])
        self.assertEqual([(x["fatura"], x["kalan"]) for x in r["raporlar"]["af"]], [("F1", 70000)])

    F = BakimB23.F

    def test_gider_kilitli_netlesme_korunur(self):
        # örnek 2'nin verisi, 06.09 kilidi: 05.09 netleşmesi (satış 5.000 ↔ alış) kilitli → A 3.000, gider 7.000, bakiye 0. Bakım 26 (README İ26-6; ELLE): kilit ödemeden sonra
        # konsa da aynı (eski satır: A 8.000, gider 2.000, bakiye 5.000, satış 5.000 açık — geri alınan yorum)
        B = [self.F("F1", "2026-09-01", 500000, c="D1"), o("alis_faturasi", "2026-09-05", id="A1", cari="D1", fatura_turu="gider", gider_turu="satis", M=800000, K=0)]
        O = [E._od("O1", "2026-09-10", "D1", 1000000, "Kira")]
        Z = [E.MZ("mz", "2026-01-01", "2026-12-31"), E.R("ak", "acik_kalemler", cari="D1", tarih="2026-12-30")]
        r = self.kos(B + [o("donem_kilitle", tarih="2026-09-06")] + O + Z)
        self.assertEqual((self.bakiye(r, "770"), self.bakiye(r, "336|D1"), r["raporlar"]["ak"]), (700000, 0, []))
        r = self.kos(B + O + [o("donem_kilitle", tarih="2026-09-06")] + Z)
        self.assertEqual((self.bakiye(r, "770"), self.bakiye(r, "336|D1"), r["raporlar"]["ak"]), (700000, 0, []))

    def test_gider_devirden_once_yazilan(self):
        # örnek 2 yıl sınırında: 10.01.2027 ödemesi devirden (K = 31.12) ÖNCE, kilitsiz yazılır → A 3.000 sabit, gider 7.000; devirden sonra bakiye −3.000 + 10.000 − 7.000 = 0
        # (bakım 26, README İ26-6; eski satır: A 8.000, gider 2.000, bakiye 5.000)
        r = self.kos([self.F("F1", "2026-09-01", 500000, c="D1"), o("alis_faturasi", "2026-09-05", id="A1", cari="D1", fatura_turu="gider", gider_turu="satis", M=800000, K=0),
                      E._od("O1", "2027-01-10", "D1", 1000000, "Kira"), o("devir", K="2026-12-31", ad="d"), E.MZ("mz", "2027-01-01", "2027-01-31")])
        self.assertEqual((self.bakiye(r, "770"), self.bakiye(r, "336|D1")), (700000, 0))

    def test_gider_ayni_gun_netlesmesi_kesin(self):
        # alış ödemeyle AYNI gün: satış 5.000 o gün alışla netleşir, geri alınmaz → A 3.000, gider 7.000, bakiye 0
        r = self.kos([self.F("F1", "2026-09-01", 500000, c="D1"), o("alis_faturasi", "2026-09-10", id="A1", cari="D1", fatura_turu="gider", gider_turu="satis", M=800000, K=0),
                      E._od("O1", "2026-09-10", "D1", 1000000, "Kira"), E.MZ("mz", "2026-01-01", "2026-12-31")])
        self.assertEqual((self.bakiye(r, "770"), self.bakiye(r, "336|D1")), (700000, 0))
        # borç aynı günlü alacaklı AÇILIŞ ise günün sırasında ödemeden ÖNCE netleşir; o netleşme de kesin → aynı sayılar
        r = self.kos([self.F("F1", "2026-09-01", 500000, c="D1"), o("cari_acilis", "2026-09-10", cari="D1", yon="alacak", tutar=800000),
                      E._od("O1", "2026-09-10", "D1", 1000000, "Kira"), E.MZ("mz", "2026-01-01", "2026-12-31")])
        self.assertEqual((self.bakiye(r, "770"), self.bakiye(r, "336|D1")), (700000, 0))

    def test_gider_kismi_iade_ve_fazla_tahsilat(self):
        # satış 1.000, tahsilat 1.500 (500 alınan para), iade 600: borcumuz 1.100 = 600 iade borcu + 500 alınan. Ödeme 800 → A 600, gider 200, kalan borç 500
        r = self.kos([self.F("F1", "2026-09-01", 100000, c="D1"), E._th("P1", "2026-09-02", "D1", 150000), o("satis_iade_faturasi", "2026-09-05", id="I1", cari="D1", M=60000, K=0, asil_fatura="F1"),
                      E._od("O1", "2026-09-10", "D1", 80000, "Kira"), E.MZ("mz", "2026-01-01", "2026-12-31")])
        self.assertEqual((self.bakiye(r, "770"), self.bakiye(r, "336|D1")), (20000, -50000))

    def test_gider_cari_degisince_yeniden(self):
        # O1 9.000 D1'de A 0 (gider 9.000). T2'nin 3.000 Alacak Yaz borcu var → A 3.000, gider 6.000. Geri D1'e: A 0 → 9.000. Yalnız tutar düzeltmesinde A sabit
        B = [o("alacak_yaz", "2026-10-01", id="AY", cari="T2", tutar=300000, aciklama="Kira"), E._od("O1", "2026-10-16", "D1", 900000, "Kira"), o("duzenle", kaynak="O1", degisiklik={"cari": "T2"})]
        Z = [E.MZ("mz", "2026-01-01", "2026-12-31")]
        r = self.kos(B + Z)
        self.assertEqual((self.bakiye(r, "770"), self.bakiye(r, "320|T2"), self.bakiye(r, "336|D1")), (600000, 0, 0))
        r = self.kos(B + [o("duzenle", kaynak="O1", degisiklik={"tutar": 1000000})] + Z)
        self.assertEqual((self.bakiye(r, "770"), self.bakiye(r, "320|T2")), (700000, 0))
        r = self.kos(B + [o("duzenle", kaynak="O1", degisiklik={"cari": "D1"})] + Z)
        self.assertEqual((self.bakiye(r, "770"), self.bakiye(r, "320|T2"), self.bakiye(r, "336|D1")), (900000, -300000, 0))

    def test_gider_sonradan_kalan_yok(self):
        # ödeme borcu tam kapatmış (3.000 / 3.000): sonradan işaret → gider 0, bakiye 0
        r = self.kos([o("alacak_yaz", "2026-10-01", cari="T2", tutar=300000, aciklama="Kira"), E._od("O1", "2026-10-16", "T2", 300000), E._isaretle("O1", "Kira"), E.MZ("mz", "2026-01-01", "2026-12-31")])
        self.assertEqual((self.redler(r), self.bakiye(r, "770"), self.bakiye(r, "320|T2")), ([], 0, 0))

    def test_bilinen_birim_fiyat(self):
        # U3 (kart fiyatı yok) 4 × 5,00 açıldı, 4 satıldı (31.12 miktarı 0); yeni yıl 1 satış → −1: birim 500 bilinir, uyarı yok, değer 0. Fiyatı hiç yazılmamış üründe uyarı sürer
        def dg(birim, devir):
            r = self.kos([o("stok_acilis", "2026-01-01", kalemler=[{"urun": "U3", "miktar": 4, "birim_maliyet": birim}]), o("satis_faturasi", "2026-06-01", id="F1", cari="C1", M=10000, K=0, kalemler=[{"urun": "U3", "miktar": 4}])]
                         + ([o("devir", K="2026-12-31", ad="d")] if devir else [])
                         + [o("satis_faturasi", "2027-01-05", id="F2", cari="C1", M=2000, K=0, kalemler=[{"urun": "U3", "miktar": 1}]), E.R("dg", "degerleme", tarih="2027-01-31")])["raporlar"]["dg"]
            return r["urunler"]["U3"]["birim"], r["urunler"]["U3"]["deger"], r["uyarilar"]
        for devir in (False, True):
            self.assertEqual(dg(500, devir), ("500", 0, []))
            self.assertEqual(dg(0, devir), ("0", 0, ["KG10_ALIS_FIYATI_YOK:U3"]))


class BakimB26(unittest.TestCase):
    """Kâhin bakımı 26 / K-D 14 (README İ26-1 … İ26-6). Beklenenler ELLE (hesap yorumda; kuruş)."""
    kos, redler, bakiye, F = BakimB23.kos, BakimB23.redler, BakimB25.bakiye, BakimB23.F
    Z = [E.MZ("mz", "2026-01-01", "2026-12-31"), E.R("ak", "acik_kalemler", cari="D1", tarih="2026-12-30")]

    def acik(self, r, ad="ak"):
        return [(x["k"], x["kalan"]) for x in r["raporlar"][ad]]

    def test_borc_sonradan_silinirse_genel_sira(self):
        # satış 5.000 ↔ Alacak Yaz 5.000 kapalı; Alacak Yaz 3.000 açık; ödeme 3.000 → A 3.000, gider 0. O borç silinince ödemenin 3.000'i açık borç bulamaz → S95 = A: ilk Alacak Yaz'ın 3.000'ini
        # kapatır, satışın 3.000'i açılır. Gider 0 kalır, bakiye 5.000 − 5.000 + 3.000 = 3.000
        B = [self.F("F1", "2026-09-01", 500000, c="D1"), E._ay("Y1", "2026-09-05", "D1", 500000), E._ay("Y2", "2026-09-20", "D1", 300000), E._od("O1", "2026-10-10", "D1", 300000, "Kira")]
        r = self.kos(B + self.Z)
        self.assertEqual((self.bakiye(r, "770"), self.bakiye(r, "336|D1"), self.acik(r)), (0, 0, []))
        r = self.kos(B + [o("sil", kaynak="Y2")] + self.Z)
        self.assertEqual((self.bakiye(r, "770"), self.bakiye(r, "336|D1"), self.acik(r)), (0, 300000, [("fatura:F1", 300000)]))

    def test_ayni_gun_borcu_once_kapanir(self):
        # Borç Yaz 5.000 ↔ Alacak Yaz 5.000 kapalı; alış 3.000 ve işaretli ödeme 4.000 AYNI gün → A 3.000, gider 1.000. Açık Faturalar: ödeme aynı günün alışını kapatır, çifti açmaz → liste boş
        # (ilk yazılışta çift satış ↔ Alacak Yaz idi; o görünümde Alacak Yaz açıktır (İ25-2) ve ödeme vadesi önce gelen onu kapatır — beklenen modelin ilk koşusundan sonra düzeltildi)
        B = [E._by("B1", "2026-09-01", "D1", 500000), E._ay("Y1", "2026-09-05", "D1", 500000)]
        A, O = o("alis_faturasi", "2026-10-10", id="A1", cari="D1", fatura_turu="gider", gider_turu="satis", M=300000, K=0), E._od("O1", "2026-10-10", "D1", 400000, "Kira")
        r = self.kos(B + [A, O, E.R("af", "acik_faturalar", cari="D1", tarih="2026-12-30")] + self.Z)
        self.assertEqual((self.bakiye(r, "770"), self.bakiye(r, "336|D1"), self.acik(r), r["raporlar"]["af"]), (100000, 0, [], []))
        # alış ödemeden SONRA yazılırsa A kayıtta 0'dır (gider 4.000), alış açık kalır
        r = self.kos(B + [O, A] + self.Z)
        self.assertEqual((self.redler(r), self.bakiye(r, "770"), self.bakiye(r, "336|D1"), self.acik(r)), ([], 400000, -300000, [("fatura:A1", -300000)]))

    def test_ayni_gun_baska_odeme_once(self):
        # Alacak Yaz 3.000; aynı gün O1 3.000 ve O2 3.000 işaretsiz. O1 sonradan işaretlenir: "bu ödeme YOKKEN" O2 borcu kapatır → A 0, gider 3.000, bakiye 0
        r = self.kos([E._ay("Y1", "2026-09-05", "D1", 300000), E._od("O1", "2026-10-10", "D1", 300000), E._od("O2", "2026-10-10", "D1", 300000), E._isaretle("O1", "Kira")] + self.Z)
        self.assertEqual((self.bakiye(r, "770"), self.bakiye(r, "336|D1"), self.acik(r)), (300000, 0, []))

    def test_s95_satis_alis_ve_ayni_gun(self):
        # satış 5.000 ↔ alış 5.000 kapalı; sonra tahsilat 3.000: S95 = A ile satışın 3.000'ini kapatır, alışın 3.000'i açılır → ödeme 4.000: A 3.000, gider 1.000, bakiye 0
        def dene(alis, th):
            r = self.kos([self.F("F1", "2026-09-01", 500000, c="D1"), o("alis_faturasi", alis, id="A1", cari="D1", fatura_turu="gider", gider_turu="satis", M=500000, K=0),
                          E._th("P1", th, "D1", 300000), E._od("O1", "2026-10-10", "D1", 400000, "Kira")] + self.Z)
            return self.bakiye(r, "770"), self.bakiye(r, "336|D1")
        self.assertEqual(dene("2026-09-05", "2026-09-10"), (100000, 0))
        # alış tahsilatla AYNI gün: günün iki borç kapatanı (alış, tahsilat) giriş sırasıyla satışa gider — alış önce yazıldı, satışı kapatır; netleşme aynı günde olduğundan geri alınmaz (S97) → A 0
        self.assertEqual(dene("2026-09-10", "2026-09-10"), (400000, -300000))

    def test_s95_paranin_kapattigi_acilmaz(self):
        # avans 5.000, Alacak Yaz 5.000 avansı kapatır; tahsilat 3.000 o çifti açmaz (paranın kapattığı kalem) → açık borç 0, alınan para 3.000: ödeme 4.000 → gider 4.000, 3.000 borcumuz
        r = self.kos([E._od("O0", "2026-09-01", "D1", 500000), E._ay("Y1", "2026-09-05", "D1", 500000), E._th("P1", "2026-09-10", "D1", 300000), E._od("O1", "2026-10-10", "D1", 400000, "Kira")] + self.Z)
        self.assertEqual((self.bakiye(r, "770"), self.bakiye(r, "336|D1"), self.acik(r)), (400000, -300000, [("tahsilat:P1", -300000)]))

    def test_borc_silinince_baska_odemenin_kapattigi_acilmaz(self):
        # avans O0 5.000 ↔ Alacak Yaz 5.000 kapalı; O1 3.000 öbür Alacak Yaz'ı kapatır, o silinir → açıkta kalan O1'in 3.000'idir, O0 yeniden avans olmaz
        r = self.kos([E._od("O0", "2026-09-01", "D1", 500000), E._ay("Y1", "2026-09-05", "D1", 500000), E._ay("Y2", "2026-09-20", "D1", 300000), E._od("O1", "2026-10-10", "D1", 300000, "Kira"),
                      o("sil", kaynak="Y2")] + self.Z)
        self.assertEqual((self.bakiye(r, "770"), self.bakiye(r, "336|D1"), self.acik(r)), (0, 300000, [("odeme:O1", 300000)]))

    def test_s95_kilitli_netlesme_korunur(self):
        # örnek 8'in çifti 06.09 kilidinin içinde, tahsilat 10.09'da: karar (3) — kilitli kapanış geri alınmaz → A 0, gider 8.000, 50.000 borcumuz. Kilitsiz: A 5.000, gider 3.000, 45.000
        def dene(kilit):
            r = self.kos([E._by("B1", "2026-09-01", "D1", 500000), E._ay("Y1", "2026-09-03", "D1", 500000)] + kilit
                         + [E._th("P1", "2026-09-10", "D1", 5000000), E._od("O1", "2026-10-10", "D1", 800000, "Kira")] + self.Z)
            return self.bakiye(r, "770"), self.bakiye(r, "336|D1")
        self.assertEqual(dene([o("donem_kilitle", tarih="2026-09-06")]), (800000, -5000000))
        self.assertEqual(dene([]), (300000, -4500000))

    def test_iade_borcu_iki_odemede_bir_kez(self):
        # satış 1.000, tahsilat 1.500, iade 600: iade borcu 600, alınan para 500. O1 400 → A 400; O2 400 → A 200 (iade borcunun kalanı), gider 200; bakiye −1.100 + 800 − 200 = −500
        r = self.kos([self.F("F1", "2026-09-01", 100000, c="D1"), E._th("P1", "2026-09-02", "D1", 150000), o("satis_iade_faturasi", "2026-09-05", id="I1", cari="D1", M=60000, K=0, asil_fatura="F1"),
                      E._od("O1", "2026-09-10", "D1", 40000, "Kira"), E._od("O2", "2026-10-10", "D1", 40000, "Kira")] + self.Z)
        self.assertEqual((self.bakiye(r, "770"), self.bakiye(r, "336|D1")), (20000, -50000))

    def test_denetim_acik_borc_arti_alinan_para(self):
        # girdinin denetimi: ölçü anında açık borç + alınan para = carinin alacaklı bakiyesi (alacaklı değilse 0) — rastgele tohum 1 – 3'ün bütün işaretli ödemelerinde
        sayi = []
        eski = M.Model._gider_A

        def olc(d, c, tarih, P, kid=None):
            borc, alinan = M.Model._gider_olcu(d, c, tarih, kid)
            dd = d.kopya()
            if kid is not None:
                dd.kaynaklar.pop(kid)
                dd.degisti()
            bak = dd.bakiyeler(tarih).get((dd.cari_hesap(c), c), 0)
            sayi.append((borc, alinan, max(0, -bak)))
            return eski(d, c, tarih, P, kid)
        M.Model._gider_A = staticmethod(olc)
        try:
            for t in (1, 2, 3):
                M.kos(U.uret(t), M.Kurallar.etiketten("A"))
        finally:
            M.Model._gider_A = staticmethod(eski)
        self.assertGreater(len(sayi), 20)
        self.assertEqual([x for x in sayi if x[0] + x[1] != x[2]], [])


class BakimB27(unittest.TestCase):
    """Kâhin bakımı 27 / K-D 15 (README İ27-1 … İ27-7). Beklenenler ELLE (hesap yorumda; kuruş)."""
    kos = BakimB23.kos
    Z = [E.R("g", "gecikmis", cari="C1", tarih="2026-05-06"), E.MZ("mz", "2026-01-01", "2026-05-31")]
    B = E._b27("B", "C1", 50000)
    AL = E._al27("S", "C1", 40000)

    def sayi(self, ols, r=None):
        """(120, 128, gecikmiş, şüpheli) — son ikisi kuyruktan: defter ve kuyruk ayrı yoldan aynı sonucu vermeli."""
        r = r or self.kos(ols + self.Z)
        s = r["raporlar"]["mz"]["satirlar"]
        return tuple(s.get(h + "|C1", {}).get("bakiye", 0) for h in ("120", "128")) + (r["raporlar"]["g"]["gecikmis"], r["raporlar"]["g"]["supheli"])

    def test_kapsamdaki_uc_yol(self):
        # 500 − 100 = 400'ün tamamı şüpheliye → normal 0, şüpheli 400; sonra yazılırsa 100 / 300
        for ek in ({"yol": "nakit"}, {"yol": "havale", "banka": "B1"}, {"yol": "pos", "pos": "POS1", "valor": "2026-05-06"}):
            od = o("tahsilat", "2026-05-05", id="P", cari="C1", tutar=10000, **ek)
            self.assertEqual(self.sayi([self.B, od, self.AL]), (0, 40000, 0, 40000), ek)
            self.assertEqual(self.sayi([self.B, self.AL, od]), (10000, 30000, 10000, 30000), ek)

    def test_kapsam_disi_eski_kural(self):
        # taksit kartı, çek, senet, Kredi Kartına İade, faturaya bağlı çek, Alacak Yaz (faturaya bağlı havale bakım 28'de çıktı — S-258-59 = A): aynı gün önce yazılsa da şüpheliden düşer → 100 / 300
        F = o("satis_faturasi", "2026-04-01", id="F", cari="C1", M=50000, K=0)
        kart = o("taksit_karti", "2026-04-02", id="TK", cari="C1", kaynak="mevcut_borc", toplam=50000, taksitler=[{"vade": "2026-04-20", "tutar": 50000}])
        FK = [dict(F, M=40000), o("odeme", "2026-04-02", cari="C1", yol="kart", kart="KK1", tutar=10000)]     # Kredi Kartına İade ancak kartla ödeme varsa; borç yine 50000
        T = {"cari": "C1", "tutar": 10000}
        for bas, od in (([self.B, kart], o("tahsilat", "2026-05-05", yol="nakit", taksit_karti="TK", **T)), ([self.B], o("tahsilat", "2026-05-05", yol="cek", evrak="CK", **T)),
                        ([self.B], o("tahsilat", "2026-05-05", yol="senet", evrak="SN", **T)), ([F], o("tahsilat", "2026-05-05", yol="cek", evrak="CK", fatura="F", **T)), (FK, o("tahsilat", "2026-05-05", yol="kart", kart="KK1", fatura="F", **T)),
                        ([self.B], o("alacak_yaz", "2026-05-05", aciklama="İndirim", **T))):
            self.assertEqual(self.sayi(bas + [od, self.AL]), (10000, 30000, 10000, 30000), od)

    def test_eski_kaydi_kismen_kapatan_odemenin_artani(self):
        # 1.000 borç; 01.05 Al 200; 05.05 ödeme 300, sonra Al 400. Ödeme S1'in 200'ünü kapatır, artanı 100. ESKİ (bakım 27): S2'ye → şüpheli 300, normal 400.
        # YENİ — S-258-59 = A (bakım 28, İ28-2): artan normal borca → şüpheli 400, normal 1.000 − 200 − 100 − 400 = 300
        r = [E._b27("B", "C1", 100000), E._al27("S1", "C1", 20000, "2026-05-01"), E._nk27("P", "2026-05-05", "C1", 30000), self.AL]
        self.assertEqual(self.sayi(r), (30000, 40000, 30000, 40000))

    def test_al_dan_sonra_yazilan_ayni_gun_borcu(self):
        # 500 borcun vadesi 30.06. 05.05: 100 ödeme, Al 400, sonra 300 yeni borç (vadesi bugün). Yeni borç ne ödemeyle kapanır ne şüpheliye geçer: 06.05'te gecikmiş 300, şüpheli 400
        F = o("satis_faturasi", "2026-04-01", id="F", cari="C1", M=50000, K=0, vade="2026-06-30")
        self.assertEqual(self.sayi([F, E._nk27("P", "2026-05-05", "C1", 10000), self.AL, E._b27("B2", "C1", 30000, "2026-05-05")]), (30000, 40000, 30000, 40000))

    def test_yeni_yilin_ekstresi_kararin_sayilari(self):
        # karar örneği: Borç 3.600, Alacak 1.250, bakiye 2.350; ikizi (şüpheli ve Değersiz yok) 3.600 / 750 / 2.850. Ekstre = açılış satırları + açık şüpheli tutar + Ocak hareketi
        s = next(x for x in E.SENARYOLAR if x["ad"].startswith("s243-"))
        r = self.kos(s["olaylar"])["raporlar"]

        def ekstre(c, ocak):
            a, sup = r["devir"]["acilis"]["ekstre"][c]["satirlar"], r["devir"]["acilis"]["supheli"].get(c, {}).get("tutar", 0)
            b, al = sum(x["borc"] for x in a) + sup, sum(x["alacak"] for x in a) + ocak
            return b, al, b - al
        self.assertEqual(ekstre("C1", 70000), (360000, 125000, 235000))
        self.assertEqual(ekstre("C2", 70000), (360000, 75000, 285000))

    def test_borcunun_tamami_suphelide_satir_yok(self):
        # 1.000 borcun 300'ü ödendi, kalan 700 şüpheliye → 120 0, açık kalem yok. ESKİ (bakım 27, İ27-7): devir ekstresinde cari yok.
        # YENİ — S-258-60 = A (bakım 28, İ28-9): 30000 / 30000 yazılır; 128 700 ayrı taşınır. "Sadece Bakiyeyi Aktar"da toplam satırı olmadığından yine yok
        r = self.kos([E._b27("B", "C1", 100000), E._nk27("P", "2026-04-05", "C1", 30000), E._al27("S", "C1", 70000), o("devir", K="2026-12-31", ad="devir")])["raporlar"]["devir"]
        self.assertEqual({a: r["acilis"]["ekstre"]["C1"][a] for a in ("Borç Toplamı", "Alacak Toplamı")}, {"Borç Toplamı": 30000, "Alacak Toplamı": 30000})
        self.assertEqual(r["acilis"]["supheli"]["C1"]["tutar"], 70000)
        r = self.kos([E._b27("B", "C1", 100000), E._nk27("P", "2026-04-05", "C1", 30000), E._al27("S", "C1", 70000),
                      o("devir", K="2026-12-31", secenek="sadece_bakiye", ad="devir")])["raporlar"]["devir"]
        self.assertNotIn("C1", r["acilis"]["ekstre"])


class BakimB28(unittest.TestCase):
    """Kâhin bakımı 28 / K-D 16 (README İ28-1 … İ28-9). Beklenenler ELLE (kuruş)."""
    kos, sayi, Z, B, AL = BakimB23.kos, BakimB27.sayi, BakimB27.Z, BakimB27.B, BakimB27.AL
    F = o("satis_faturasi", "2026-04-01", id="F", cari="C1", M=50000, K=0)

    def od(self, **ek):
        return o("tahsilat", "2026-05-05", id="P", cari="C1", tutar=10000, fatura="F", **ek)

    def test_bagli_uc_yol_ve_pesin(self):
        # önce ödeme → 0 / 400; sonra ödeme → 100 / 300 (eski kural)
        for ek in ({"yol": "nakit"}, {"yol": "havale", "banka": "B1"}, {"yol": "pos", "pos": "POS1", "valor": "2026-05-06"}, {"yol": "nakit", "fatura_odemesi": True}):
            self.assertEqual(self.sayi([self.F, self.od(**ek), self.AL]), (0, 40000, 0, 40000), ek)
        self.assertEqual(self.sayi([self.F, self.AL, self.od(yol="nakit")]), (10000, 30000, 10000, 30000))

    def test_onceki_surumde_yazilmis_odeme_eski_kuralda(self):
        # S-258-63 = A ("Eskiler olduğu gibi kalsın"): bağsız ve bağlı → 100 / 300
        for od in (dict(self.od(yol="nakit"), yedekten=True), dict(E._nk27("P", "2026-05-05", "C1", 10000), yedekten=True)):
            self.assertEqual(self.sayi([self.F, od, self.AL]), (10000, 30000, 10000, 30000), od)

    def test_goctan_once_yazilmis_odeme_eski_kuralda(self):
        # 2.4.9'da yazılıp 2.4.9 kilidinden SONRAKİ günde duran ödeme + Al; ardından göç: bağsız ödemede donma yok, yine 100 / 300. Göçten sonra yazılan aynı dizi 0 / 400
        for once, bek in ((True, (10000, 30000, 10000, 30000)), (False, (0, 40000, 0, 40000))):
            goc, iki = o("donem_kilitle", "2026-04-30", kural="2.4.9"), [E._nk27("P", "2026-05-05", "C1", 10000), self.AL]
            self.assertEqual(self.sayi([self.B] + (iki + [goc] if once else [goc] + iki)), bek)

    def test_normal_cari_secili_duzeltme_siniri_aynen(self):
        # S85 AYNEN: Normal Cari Hesaba İşle seçili ödeme her zaman 120'ye yazılır; yer 100 iken 101'e çıkarılamaz
        r = self.kos([self.B, dict(E._nk27("P", "2026-05-05", "C1", 10000), normal_cari=True), self.AL, o("duzenle", kaynak="P", degisiklik={"tutar": 10001})] + self.Z)
        self.assertEqual((self.sayi(None, r), [x["kod"] for x in r["redler"]]), ((0, 40000, 0, 40000), ["SUPHELI_NORMAL_ASIM"]))

    def test_duzeltmede_sonradan_yazilan_borc_yer_acmaz(self):
        # 500 borç; Ö 100; Al 400; aynı gün 300 yeni borç. Ö 150: Al anındaki yer 100 → sığmaz → eski kural: 128 = 400 − 150 = 250, normal 100 + 300 = 400
        for bas, ek in ((self.B, {}), (self.F, {"fatura": "F"})):
            r = [bas, dict(E._nk27("P", "2026-05-05", "C1", 10000), **ek), self.AL, E._b27("B2", "C1", 30000, "2026-05-05"), o("duzenle", kaynak="P", degisiklik={"tutar": 15000})]
            self.assertEqual(self.sayi(r), (40000, 25000, 40000, 25000), ek)

    def test_baska_gunden_alinan_odeme_eski_borcu_kapatir(self):
        # bağsız 400: önceki ayın şüphelisi 300 + artan 100; Al'dan sonra gelen 60 yeni kayıttan → 340 / 0
        r = [E._b27("B0", "C1", 30000, "2026-03-01"), E._al27("S0", "C1", 30000, "2026-04-01"), E._b27("B", "C1", 50000, "2026-05-01"), E._nk27("P", "2026-05-05", "C1", 40000), self.AL,
             E._nk27("P2", "2026-05-05", "C1", 6000)]
        self.assertEqual(self.sayi(r), (0, 34000, 0, 34000))

    def test_artan_hangi_faturayi_kapatir(self):
        # geçen ayın şüphelisi 300 (B0). FA 300 (vade 10.04), FB 500 (vade 30.06). 05.05: bağsız 400 (300'ü B0'dan, artan 100 vadesi ilk gelen FA'dan → FA 200), Al 400 = FA 200 + FB 200.
        # Açık Faturalar (şüpheli kısım dahil): FA 200, FB 500; 06.05 gecikmiş 0 (normal FB 300, vadesi gelmedi), şüpheli 400. Al'ı önce işleyen kod FA 300, FB 400 verir
        r = self.kos([E._b27("B0", "C1", 30000, "2026-03-01"), E._al27("S0", "C1", 30000, "2026-03-15"), dict(self.F, id="FA", M=30000, vade="2026-04-10"),
                      dict(self.F, id="FB", vade="2026-06-30"), E._nk27("P", "2026-05-05", "C1", 40000), self.AL, E.R("af", "acik_faturalar", cari="C1", tarih="2026-05-06")] + self.Z)
        self.assertEqual(self.sayi(None, r), (30000, 40000, 0, 40000))
        self.assertEqual({x["fatura"]: x["kalan"] for x in r["raporlar"]["af"]}, {"FA": 20000, "FB": 50000})


class BakimB29(unittest.TestCase):
    """Kâhin bakımı 29 / K-D 17 (README İ29-1 … İ29-13). Beklenenler ELLE (kuruş)."""
    kos, redler, sus = BakimB23.kos, BakimB23.redler, BakimB23.sus
    F1, F2 = E._f29("F1", "C1", 100000, 20000, "2026-02-15"), E._f29("F2", "C1", 100000, 10000, "2026-03-15")
    AL, D = E._al27("S", "C1", 110000, "2026-04-01"), E._d29("D", "2026-05-10", "C1", "S")
    Z = [E._ko29("ko", "2026-05"), E.R("g", "gecikmis", cari="C1", tarih="2026-05-11")]

    def oku(self, ols):
        r = self.kos(ols + self.Z)
        acik = {}
        for x in r["raporlar"]["g"]["detay"]:        # Çıkar'ın döndürdüğü kısım ayrı satırdır
            acik[x["kalem"]] = acik.get(x["kalem"], 0) + x["kalan"]
        return r["raporlar"]["ko"]["indirilecek"], acik, self.redler(r)

    def test_onceki_surumun_satiri_eski_kuralda(self):
        # 1.100 = F2. Yeni: F2, KDV 100, F1 1.200 açık. Önceki sürümde yazılmış satır ("eskiler değişmez"): vadesi önce gelen F1'den: 110000 × 20000 ÷ 120000 = 18333; F1 100 + F2 1.100
        self.assertEqual(self.oku([self.F1, self.F2, self.AL, self.D]), (10000, {"fatura:F1": 120000}, []))
        self.assertEqual(self.oku([self.F1, self.F2, self.AL, dict(self.D, yedekten=True)]), (18333, {"fatura:F1": 10000, "fatura:F2": 110000}, []))

    def test_faturada_ret_ve_sinir(self):
        # 1.200'lüğün 400'ü değersiz, müşterinin 5.000 borcu var: 800,01 iade red, 800 kabul (sonra açık 0, borç 5.000); fatura 399,99'a inemez, 400'e iner; silinmez
        bas = [E._by29("B", "2026-01-05", "C1", 500000, "2026-06-30"), dict(self.F1, M=120000, K=0), E._al27("S", "C1", 40000, "2026-04-01"), dict(self.D, tutar=40000)]
        iade = o("satis_iade_faturasi", "2026-05-10", id="I", cari="C1", M=80001, K=0, asil_fatura="F1")
        self.assertEqual(self.oku(bas + [iade])[1:], ({"fatura:F1": 80000}, ["BORC_DEGERSIZ"]))
        self.assertEqual(self.oku(bas + [dict(iade, M=80000)])[1:], ({}, []))
        self.assertEqual(self.oku(bas + [dict(iade, M=30000), dict(iade, id="I2", M=50001)])[1:], ({"fatura:F1": 50000}, ["BORC_DEGERSIZ"]))
        self.assertEqual(self.oku(bas + [o("duzenle", kaynak="F1", degisiklik={"M": 39999})])[1:], ({"fatura:F1": 80000}, ["BORC_DEGERSIZ"]))
        self.assertEqual(self.oku(bas + [o("duzenle", kaynak="F1", degisiklik={"M": 40000})])[1:], ({}, []))
        self.assertEqual(self.oku(bas + [o("sil", kaynak="F1")])[1:], ({"fatura:F1": 80000}, ["BORC_DEGERSIZ"]))

    def test_suphelinin_altina_indiren_duzeltme(self):
        # 500 borç, 400 şüpheli (değersiz yok): 400'e iner (eşitlik), 399,99'a inmez; yukarı düzeltme serbest
        bas = [E._by29("B", "2026-01-05", "C1", 50000, "2026-01-20"), E._al27("S", "C1", 40000, "2026-04-01")]
        for t, bek in ((40000, ({}, [])), (39999, ({"borc:B": 10000}, ["SUPHELI_NORMAL_ASIM"])), (60000, ({"borc:B": 20000}, []))):
            self.assertEqual(self.oku(bas + [o("duzenle", kaynak="B", degisiklik={"tutar": t})])[1:], bek, t)

    def test_eslesmeyen_kayit_baskasinin_borcuna_yazilmaz(self):
        # F1 1.200 (KDV 200), F2 1.100 (KDV 100). S 1.100 = F2; S2 600 hiçbirine eşit değil. S2 Değersiz: F2 S'nindir → F1'den 600: 10000. Sonra S Değersiz: F2 → + 10000; F1 600 açık
        ols = [self.F1, self.F2, self.AL, E._al27("S2", "C1", 60000, "2026-04-01"), E._d29("D2", "2026-05-09", "C1", "S2")]
        self.assertEqual(self.oku(ols)[0], 10000)
        self.assertEqual(self.oku(ols + [self.D]), (20000, {"fatura:F1": 60000}, []))

    def test_kismi_yazilinca_kalan_en_eskiyi_tutar(self):
        # 1.100'ün 400'ü yazıldı (F2); kalan 700 beklerken F1'i tutar: F1 500 + F2 700. Sonra kalanı da: F2 0, F1 1.200; KDV 3636 + 6364
        a = dict(self.D, id="D0", tutar=40000)
        self.assertEqual(self.oku([self.F1, self.F2, self.AL, a]), (3636, {"fatura:F1": 50000, "fatura:F2": 70000}, []))
        self.assertEqual(self.oku([self.F1, self.F2, self.AL, a, self.D]), (10000, {"fatura:F1": 120000}, []))

    def test_cikarilan_kayit_kendi_borcunu_dondurur(self):
        # S 1.100 = F2 (F1'i tutar), S2 1.200 = F1 (F1 100 + F2 1.100 tutar). S2 çıkarılır → F1'in tamamı döner; önceki sürümün Çıkar'ında tuttukları döner
        for ek, bek in (({}, {"fatura:F1": 120000}), ({"yedekten": True}, {"fatura:F1": 10000, "fatura:F2": 110000})):
            r = [self.F1, self.F2, self.AL, E._al27("S2", "C1", 120000, "2026-04-01"), o("supheliden_cikar", "2026-05-09", cari="C1", kayit="S2", **ek)]
            self.assertEqual(self.oku(r)[1], bek, ek)

    def test_fatura_gorunumu_ayni_borctan(self):
        # bağsız 1.000 Alacak Yaz fatura görünümünde faturayı kapatmaz (İ25-2): orada F1 1.200, F2 1.100 açık; TYK'de F1 200. Al 1.100 = F2, Değersiz F2'den → Açık Faturalar yalnız F1
        r = self.kos([self.F1, self.F2, o("alacak_yaz", "2026-03-20", cari="C1", tutar=100000, aciklama="x"), self.AL, self.D, E.R("af", "acik_faturalar", cari="C1", tarih="2026-05-11")] + self.Z)
        self.assertEqual({x["fatura"]: x["kalan"] for x in r["raporlar"]["af"]}, {"F1": 120000})
        self.assertEqual({x["kalem"]: x["kalan"] for x in r["raporlar"]["g"]["detay"]}, {"fatura:F1": 20000})

    def test_sonraki_bagli_odeme_ayni_gorunumde(self):
        # Değersiz F2'den; sonra F1'e bağlı 1.200 çek: F1 kapanır, borç 0
        cek = o("tahsilat", "2026-05-11", cari="C1", yol="cek", evrak="CK", fatura="F1", tutar=120000)
        self.assertEqual(self.oku([self.F1, self.F2, self.AL, self.D, cek])[:2], (10000, {}))

    def test_taksit_indirimi_susar(self):
        bas = [E._by29("B", "2026-01-05", "C1", 90000, "2026-01-20"), o("taksit_karti", "2026-01-06", id="T", cari="C1", kaynak="mevcut_borc", toplam=90000,
                                                                      taksitler=[{"vade": "2026-02-15", "tutar": 10000}, {"vade": "2026-03-15", "tutar": 80000}])]
        ay = o("alacak_yaz", "2026-02-01", cari="C1", tutar=10001, neden="indirim", taksit_karti="T", indirim_bicimi="esit")
        self.sus(bas + [ay, E.R("g", "gecikmis", cari="C1", tarih="2026-05-11")], "İ29-1")                       # kuruş bölünmüyor
        self.sus(bas + [dict(ay, tutar=30000), E.R("g", "gecikmis", cari="C1", tarih="2026-05-11")], "İ29-1")     # eşit pay 150 > ilk taksit 100
        # son taksitten 850: 800 + 50 → ilk taksit 50
        self.assertEqual(self.oku(bas + [dict(ay, tutar=85000, indirim_bicimi="son")])[1], {"kart:T": 5000})

    def test_taksit_indirimi_devirli(self):
        # Aralık'ta 3 × 400'lük kart, Ocak'ta 300 eşit indirim: her taksit 300 → 16.02'de 600, 16.03'te 900; devirli = devirsiz; fiş Ocak'ta 611 300
        bas = [E._by29("B", "2026-12-05", "C1", 120000, "2026-12-20"), o("taksit_karti", "2026-12-06", id="T", cari="C1", kaynak="mevcut_borc", toplam=120000,
                                                                        taksitler=[{"vade": f"2027-0{a}-15", "tutar": 40000} for a in (1, 2, 3)])]
        son = [o("alacak_yaz", "2027-01-10", cari="C1", tutar=30000, neden="indirim", taksit_karti="T", indirim_bicimi="esit"), E.R("g1", "gecikmis", cari="C1", tarih="2027-02-16"),
               E.R("g2", "gecikmis", cari="C1", tarih="2027-03-16"), E.MZ("mz", "2027-01-01", "2027-01-31")]
        for dv in ([o("devir", K="2026-12-31")], []):
            r = self.kos(bas + dv + son)["raporlar"]
            self.assertEqual((r["g1"]["gecikmis"], r["g2"]["gecikmis"], r["mz"]["satirlar"]["611"]["bakiye"]), (60000, 90000, 30000), dv)


class Dosyalar(unittest.TestCase):
    def test_senaryo_ve_beklenen_dosyalari_guncel(self):
        self.assertEqual(UB.main(denetle=True), 0, "python3 test/bagimsiz/muhasebe/uret_beklenen.py ile yeniden yazın")

    def test_en_az_30_elle_senaryo(self):
        self.assertGreaterEqual(len(E.SENARYOLAR), 30)


if __name__ == "__main__":
    sonuc = unittest.main(verbosity=1, exit=False).result
    # kanıt aracı (tools/kanit.mjs) node:test biçimini okur
    kirmizi = len(sonuc.failures) + len(sonuc.errors)
    print(f"# tests {sonuc.testsRun}")
    print(f"# pass {sonuc.testsRun - kirmizi}")
    print(f"# fail {kirmizi}")
    print(f"# skipped {len(sonuc.skipped)}")
    sys.exit(1 if kirmizi or not sonuc.testsRun else 0)
