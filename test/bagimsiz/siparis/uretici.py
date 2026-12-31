#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Rastgele teklif / sipariş / kapora dizisi üretir (tohumlu, belirlenimli). Programdan hiçbir şey okunmaz; geçerlilik kısıtları model.py'den hesaplanır.

  python3 -I test/bagimsiz/siparis/uretici.py --tohum 3 --islem 120 > senaryo.json

İki ay grubu: Ekim–Aralık 2026, sonra yıl sonu devri (--devirsiz ile devirsiz ikizi: aynı dizi, yıl sonu / yenileme olayları ve onların reddettiği işlemler olmadan), Ocak–Mart 2027.
Cariler: M1, M2 ve kabulde açılan Y… iadesiz (kapora ve taksit bütün sayılarıyla izlenir); M3 iadeli (parası izlenmez, siparişi izlenir).
Beklenen sonuç dosyaya YAZILMAZ; koşucu onu model.py'den alır. Dizide bilerek reddedilecek işlemler de vardır; modelin susacağı olay üretilmez.
"""
import argparse
import copy
import importlib.util
import json
import os
import random
import sys
from datetime import date, timedelta

sys.dont_write_bytecode = True
BURASI = os.path.dirname(os.path.abspath(__file__))
_spec = importlib.util.spec_from_file_location("kahin_siparis_model", os.path.join(BURASI, "model.py"))
M = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(M)

URUNLER = ["A", "B", "C", "D"]
KESIM = date(2026, 12, 31)


class Uretici:
    def __init__(self, tohum, islem):
        self.r = random.Random("siparis-%d" % tohum)
        self.islem = islem
        self.m = M.Model()
        self.olaylar = []
        self.gun = date(2026, 10, 1)
        self.sayi = {}
        self.susulan = {}
        self.son_neden = []

    # ------------------------------ yardımcılar

    def ad(self, harf):
        self.sayi[harf] = self.sayi.get(harf, 0) + 1
        return "%s%d" % (harf, self.sayi[harf])

    def olay(self, olay, **k):
        """Olayı modelde dener; model susacaksa diziye almaz."""
        o = {"olay": olay, "bugun": self.gun.isoformat(), **k}
        m = copy.deepcopy(self.m)
        s = m.uygula(o)
        if s["sonuc"] == "sus":
            self.susulan[s["nedenler"][0]] = self.susulan.get(s["nedenler"][0], 0) + 1
            return None
        self.m = m
        self.olaylar.append(o)
        self.son_neden = s["nedenler"]
        return s["sonuc"]

    def onayla(self, olay, olasilik=0.6, **k):
        """Önce onaysız; yalnız soru geldiyse bazen 'Yine de Kaydet'."""
        s = self.olay(olay, **k)
        if s == "red" and "fazla_onayi" in self.son_neden and self.r.random() < olasilik:
            s = self.olay(olay, onay=True, **k)
        return s

    def sec(self, kutu, kosul=lambda ad, b: True):
        adlar = [a for a, b in kutu.items() if kosul(a, b)]
        return self.r.choice(adlar) if adlar else None

    def eski(self, tarih):
        return bool(self.m.kesim) and tarih <= self.m.kesim

    def gecmis_gun(self, enfazla=20, eskiye=0.04):
        """Bugün ya da birkaç gün öncesi; devirden sonra seyrek olarak geçen yıla da iner (para kaydında red, teklif / siparişte geçen yılın numarası)."""
        if self.gun > KESIM and self.r.random() < eskiye:
            return (KESIM - timedelta(days=self.r.randint(0, 25))).isoformat()
        g = self.gun - timedelta(days=self.r.choice([0, 0, 0, 1, 3, self.r.randint(4, enfazla)]))
        alt = KESIM + timedelta(days=1) if self.gun > KESIM else date(2026, 10, 1)
        return max(g, alt).isoformat()

    def son_fatura(self):
        t = [f["tarih"] for f in self.m.faturalar.values() if f["no"] and not f["silindi"] and f["tarih"].year == self.gun.year]
        return max(t) if t else date(self.gun.year, 1 if self.gun > KESIM else 10, 1)

    def fatura_gunu(self):
        """Çoğu kez bugün; bazen son numaralı fatura ile bugün arasında; seyrek olarak ondan eski (N12 reddi) ya da geçen yıl (N9 reddi)."""
        r = self.r
        s = self.son_fatura()
        x = r.random()
        if x < 0.75:
            return self.gun
        if x < 0.93:
            return s + timedelta(days=r.randint(0, max(0, (self.gun - s).days)))
        return s - timedelta(days=r.randint(1, 6))

    def mik(self):
        r = self.r
        return r.choice([r.randint(1, 20) * 1000, r.randint(1, 200) * 1000, r.randint(1, 80) * 250, r.randint(1, 30000)])

    def satirlar(self):
        r = self.r
        return [{"satir": str(i + 1), "urun": r.choice(URUNLER + [None]) if i else r.choice(URUNLER), "miktar": M.miktar_yaz(self.mik()),
                 "birimFiyat": str(120 * r.randint(1, 10))} for i in range(r.randint(1, 3))]

    def taksit(self, t, once=0.03):
        """t: belge günü. İlk vade çoğu kez sonra; %15 belge günü, %25 ayın 29–31'i, seyrek olarak belge gününden önce (red)."""
        r = self.r
        x = r.random()
        if x < once:
            ilk = t - timedelta(days=r.randint(1, 5))
        elif x < 0.18:
            ilk = t
        else:
            ilk = t + timedelta(days=r.randint(5, 45))
            while x > 0.75 and ilk.day < 29:
                ilk += timedelta(days=1)
        return {"adet": r.randint(2, 9), "ilkVade": ilk.isoformat(), "aralik": r.choice([1, 1, 2, 3])}

    @staticmethod
    def toplam(satirlar, siparis=None):
        t = 0
        for s in satirlar:
            fiyat = s.get("birimFiyat") or siparis["satirlar"][s["satir"]]["fiyat"]
            t += M.miktar(s["miktar"]) * int(fiyat)          # binde × TL
        return M.tutar_yaz(t // 10)

    def paralilar(self):
        """Parası izlenen cariler (M3 iadelidir)."""
        return [c for c in self.m.cariler if c != "M3"]

    # ------------------------------ olaylar

    def gecerlilik(self, t):
        r = self.r
        return r.choice([None] + [(self.gun + timedelta(days=r.randint(0, 12))).isoformat()] * 3 + ([(t - timedelta(days=1)).isoformat()] if r.random() < 0.25 else []))

    def teklif(self):
        g = self.gecmis_gun(eskiye=0.1)
        self.olay("teklif_yaz", ad=self.ad("T"), cari=self.r.choice(["M1", "M2", "M3", None]), tarih=g, gecerlilik=self.gecerlilik(date.fromisoformat(g)), satirlar=self.satirlar())

    def teklif_isi(self):
        r = self.r
        ad = self.sec(self.m.teklifler, lambda a, t: not t["silindi"])
        if r.random() < 0.15:                                 # siparişi silinmiş teklif (N1)
            ad = self.sec(self.m.teklifler, lambda a, t: not t["silindi"] and t["kabul"] and not self.m._teklifin_siparisi(a)) or ad
        if not ad:
            return self.teklif()
        t = self.m.teklifler[ad]
        ne = r.choice(["kabul"] * 5 + ["duzenle", "duzenle", "ret", "ret_geri", "sil", "geri"])
        if ne == "kabul":
            k = {"teklif": ad, "siparis": self.ad("S"), "tarih": self.gecmis_gun(6) if r.random() < 0.3 else self.gun.isoformat()}
            if t["cari"] is None:
                if r.random() < 0.15:
                    k.update(cari=self.ad("Y"), yeniCari=True)
                else:
                    k["cari"] = r.choice(["M1", "M2", "M3"])
            if r.random() < 0.5:
                k["miktarlar"] = {s: M.miktar_yaz(r.choice([0, v["miktar"], r.randint(0, v["miktar"]), v["miktar"] + (1 if r.random() < 0.3 else 0)]))
                                  for s, v in t["satirlar"].items()}
            if self.olay("teklif_kabul", **k) == "red" and r.random() < 0.7:
                k.pop("miktarlar", None)
                self.olay("teklif_kabul", onay=True, **k)
        elif ne == "duzenle":
            tarih = self.gecmis_gun(eskiye=0.15)
            self.olay("teklif_duzenle", teklif=ad, **r.choice([{"satirlar": self.satirlar()}, {"satirlar": self.satirlar()}, {"tarih": tarih},
                                                               {"tarih": tarih, "gecerlilik": self.gecerlilik(date.fromisoformat(tarih))},
                                                               {"gecerlilik": self.gecerlilik(t["tarih"])}, {"cari": r.choice(["M1", "M2", None])}]))
        elif ne == "ret":
            self.olay("teklif_reddet", teklif=ad)
        elif ne == "ret_geri":
            self.olay("ret_geri_al", teklif=self.sec(self.m.teklifler, lambda a, x: x["red"] and not x["silindi"]) or ad)
        elif ne == "sil":
            self.olay("teklif_sil", teklif=ad)
        else:
            ad = self.sec(self.m.teklifler, lambda a, x: x["silindi"])
            if ad:
                self.olay("teklif_geri_yukle", teklif=ad)

    def siparis(self):
        self.olay("siparis_yaz", ad=self.ad("S"), cari=self.r.choice(["M1", "M1", "M1", "M2", "M2", "M2", "M3", "M3", None, "HAYALET"]),
                  tarih=self.gecmis_gun(eskiye=0.1), satirlar=self.satirlar())

    def siparis_isi(self):
        r = self.r
        m = self.m
        ad = self.sec(m.siparisler, lambda a, s: not s["silindi"])
        if not ad:
            return self.siparis()
        ne = r.choice(["duzenle"] * 5 + ["kapat", "kapat", "ac", "ac", "sil", "geri", "cari", "tarih", "para"])
        if ne == "duzenle":
            if r.random() < 0.25:                             # tamamlanmış siparişin artırılması (N4)
                ad = self.sec(m.siparisler, lambda a, x: not x["silindi"] and m.siparis_durumu(a) == "Tamamlandı") or ad
            s = m.siparisler[ad]
            yeni = []
            for k, v in s["satirlar"].items():
                fat, tas = m._say(ad, k)
                if r.random() < 0.12 and len(s["satirlar"]) > 1:
                    continue
                adet = r.choice([v["miktar"], v["miktar"], fat or v["miktar"], max(1, fat - 1), v["miktar"] + r.randint(1, 9000), self.mik()])
                satir = {"satir": k, "urun": v["urun"], "miktar": M.miktar_yaz(adet), "birimFiyat": v["fiyat"]}
                if v["birim"] != "Adet" or (fat or tas) and r.random() < 0.04:
                    satir["birim"] = "Kg"                     # birimi yalnız reddedilecek yerde değişir: karışık birimli "Siparişte" toplamı kurulmaz
                elif r.random() < 0.10:
                    satir["urun"] = r.choice(URUNLER)
                if r.random() < 0.1:
                    satir["birimFiyat"] = str(120 * r.randint(1, 10))
                yeni.append(satir)
            if r.random() < 0.2 or not yeni:
                yeni.append({"satir": str(max(int(k) for k in {*s["satirlar"], *s["silinenSatir"]}) + 10), "urun": r.choice(URUNLER), "miktar": M.miktar_yaz(self.mik()),
                             "birimFiyat": "240"})
            self.olay("siparis_duzenle", siparis=ad, satirlar=yeni)
        elif ne == "cari":
            self.olay("siparis_duzenle", siparis=ad, cari=r.choice(["M1", "M2", "M3"]))
        elif ne == "tarih":
            self.olay("siparis_duzenle", siparis=ad, tarih=self.gecmis_gun(eskiye=0.3))
        elif ne == "para":                                    # yalnız reddedilecek yerde (döviz kapsam dışı)
            ad = self.sec(m.siparisler, lambda a, x: not x["silindi"] and m._bagli_belgeler(a))
            if ad:
                self.olay("siparis_duzenle", siparis=ad, paraBirimi="USD")
        elif ne == "kapat":
            self.olay("kalani_kapat", siparis=ad)
        elif ne == "ac":
            self.olay("yeniden_ac", siparis=self.sec(m.siparisler, lambda a, x: x["kapali"] and not x["silindi"]) or ad)
        elif ne == "sil":
            self.olay("siparis_sil", siparis=r.choice([ad, self.sec(m.siparisler, lambda a, x: not x["silindi"] and not m._bagli_belgeler(a)) or ad]))
        else:
            ad = self.sec(m.siparisler, lambda a, x: x["silindi"])
            if ad:
                self.olay("siparis_geri_yukle", siparis=ad)

    def bagli_satirlar(self, ad, haric=None, azalt=False):
        """Siparişin satırlarından fatura satırı: çoğu kez kalan kadar ya da altında, bazen tam sınır + 0,001 ya da fazlası."""
        r = self.r
        sonuc = []
        for k, v in self.m.siparisler[ad]["satirlar"].items():
            fat, tas = self.m._say(ad, k, haric)
            kalan = max(0, v["miktar"] - fat)
            if r.random() < 0.25:
                continue
            m = r.choice([kalan, kalan, kalan // 2, max(0, kalan - tas), r.randint(0, kalan), kalan + 1, kalan + r.randint(1, 5000) if r.random() < 0.4 else kalan // 3])
            if m <= 0:
                continue
            if m > 3 and r.random() < 0.15:                  # aynı sipariş satırı iki fatura satırında
                sonuc.append({"satir": k, "miktar": M.miktar_yaz(m // 3)})
                m -= m // 3
            sonuc.append({"satir": k, "miktar": M.miktar_yaz(m)})
        return sonuc

    def vade(self, t):
        return (t + timedelta(days=self.r.randint(0, 40) if self.r.random() > 0.05 else -2)).isoformat()

    def para_kosulu(self, toplam, t):
        """Peşin, taksit planı, seçim."""
        r, k = self.r, {}
        if r.random() < 0.15:
            k["pesin"] = M.tutar_yaz(r.randint(0, M.kurus(toplam) // 1200) * 12 * 100)
        if r.random() < 0.6:
            k["taksit"] = self.taksit(t)
            if r.random() < 0.35:
                k["onceAvansiDus"] = r.random() < 0.5
        elif r.random() < 0.4:
            k["vade"] = self.vade(t)
        return k

    def baska_siparisin_satiri(self, ad):
        b = self.sec(self.m.siparisler, lambda a, x: a != ad and not x["silindi"])
        if not b:
            return None
        k = next(iter(self.m.siparisler[b]["satirlar"]))
        return {"satir": k, "siparis": b, "miktar": "1", "birimFiyat": self.m.siparisler[b]["satirlar"][k]["fiyat"]}

    def bagsiz_satir(self, miktar=None):
        return {"satir": None, "urun": self.r.choice(URUNLER), "miktar": miktar or M.miktar_yaz(self.mik()), "birimFiyat": str(120 * self.r.randint(1, 10))}

    def fatura(self):
        r = self.r
        ad = self.sec(self.m.siparisler, lambda a, s: not s["silindi"] and (r.random() < 0.15 or not s["kapali"] and self.m.siparis_durumu(a) != "Tamamlandı"))
        t = self.fatura_gunu()
        ortak = {"ad": self.ad("F"), "tarih": t.isoformat(), "tur": r.choice(["fatura"] * 3 + ["taslak"])}
        if ad is None or r.random() < 0.15:
            satirlar = [self.bagsiz_satir()]
            toplam = self.toplam(satirlar)
            return self.olay("fatura_yaz", siparis=None, cari=r.choice(["M1", "M2", "M3"]), satirlar=satirlar, toplam=toplam, **ortak, **self.para_kosulu(toplam, t))
        satirlar = self.bagli_satirlar(ad)
        if r.random() < 0.1:
            satirlar.append(self.bagsiz_satir("1"))
        yabanci = self.baska_siparisin_satiri(ad) if r.random() < 0.03 else None
        if yabanci:
            satirlar.append(yabanci)
        if not satirlar:
            return None
        toplam = self.toplam(satirlar, self.m.siparisler[ad])
        k = dict(ortak, siparis=ad, satirlar=satirlar, toplam=toplam, **self.para_kosulu(toplam, t))
        if r.random() < 0.02:
            k["cari"] = r.choice(["M1", "M2"])
        return self.onayla("fatura_yaz", **k)

    def taslak_kaydet(self, ad):
        """N12 yüzünden reddedilen taslağın yarısında tarih bugüne çekilir, yeniden kaydedilir."""
        r = self.r
        s = self.onayla("taslagi_kaydet", 0.5, fatura=ad)
        if s == "red" and {"numara_tarih_sirasi", "vade_once"} & set(self.son_neden) and r.random() < 0.5:
            f = self.m.faturalar[ad]
            k = {"fatura": ad, "tarih": self.gun.isoformat()}
            if f["plan"] and f["plan"]["ilkVade"] < self.gun:
                k["taksit"] = self.taksit(self.gun, 0)
            elif not f["plan"] and f["vade"] and f["vade"] < self.gun:
                k["vade"] = None
            if self.onayla("fatura_duzenle", 1, **k) == "kabul":
                s = self.onayla("taslagi_kaydet", 1, fatura=ad)
        return s

    def duzenle_satir(self, ad):
        """Faturanın satırlarını yeniden yazar: miktar, silme, ürün / birim değişimi (kopar), bağsız satır, seyrek olarak başka siparişin satırı."""
        r, m = self.r, self.m
        f = m.faturalar[ad]
        satirlar = []
        for k, eski in f["bag"].items():
            if r.random() < 0.15:
                continue
            s = m.siparisler[f["siparis"]]["satirlar"][k]
            fat, _ = m._say(f["siparis"], k, ad)
            y = r.choice([eski, max(1, eski // 2), max(1, s["miktar"] - fat), max(1, s["miktar"] - fat) + 1, eski + 1])
            satir = {"satir": k, "miktar": M.miktar_yaz(y), "birimFiyat": s["fiyat"]}
            x = r.random()
            if x < 0.10:
                satir["urun"] = r.choice([u for u in URUNLER if u != s["urun"]])
            elif x < 0.14:
                satir["birim"] = "Kg"
            satirlar.append(satir)
        if not satirlar or r.random() < 0.15:
            satirlar.append(self.bagsiz_satir())
        yabanci = self.baska_siparisin_satiri(f["siparis"]) if f["bag"] and r.random() < 0.03 else None
        if yabanci:
            satirlar.append(yabanci)
        toplam = self.toplam(satirlar)
        if M.kurus(toplam) < f["pesin"]:
            return None
        return self.onayla("fatura_duzenle", fatura=ad, satirlar=satirlar, toplam=toplam)

    def taksit_duzenle(self, ad):
        r = self.r
        f = self.m.faturalar[ad]
        if not f["plan"]:                                     # sonradan taksitleme (N17)
            k = {"taksit": self.taksit(f["tarih"])}
            if r.random() < 0.4:
                k["onceAvansiDus"] = r.random() < 0.6
            if self.olay("fatura_duzenle", fatura=ad, **k) is None and "onceAvansiDus" not in k:
                self.olay("fatura_duzenle", fatura=ad, onceAvansiDus=r.random() < 0.5, **k)
            return
        self.olay("fatura_duzenle", fatura=ad, **r.choice([{"taksit": self.taksit(f["tarih"]), "onceAvansiDus": r.random() < 0.6}, {"taksit": self.taksit(f["tarih"])},
                                                           {"taksit": None, "vade": r.choice([None, self.vade(f["tarih"])])}, {"onceAvansiDus": r.random() < 0.5}]))

    def fatura_isi(self):
        r = self.r
        m = self.m
        eskiye = r.random() < 0.08                            # devirden sonra geçen yılın faturasına dokunma (N9)
        uygun = lambda x: eskiye or not self.eski(x["tarih"])  # noqa: E731
        ad = self.sec(m.faturalar, lambda a, f: not f["silindi"] and f["durum"] != "iptal" and uygun(f))
        if not ad:
            return self.fatura()
        f = m.faturalar[ad]
        ne = r.choice(["duzenle"] * 5 + ["taksit"] * 3 + ["tarih"] * 3 + ["iptal", "iptal", "sil", "sil", "geri", "geri", "geri", "kaydet", "kaydet", "kaydet", "kaydet", "kopya", "kopya_iptal",
                                                          "pesin", "cari", "kapali_taslak", "kapali_taslak", "dokunulmaz"])
        if ne == "kaydet":
            ad = self.sec(m.faturalar, lambda a, x: not x["silindi"] and x["durum"] == "taslak")
            if ad:
                self.taslak_kaydet(ad)
        elif ne == "duzenle":
            self.duzenle_satir(ad)
        elif ne == "taksit":
            self.taksit_duzenle(ad)
        elif ne == "tarih":                                   # yalnız tarih (N12, N13, N18)
            t = r.choice([self.gun, f["tarih"] + timedelta(days=r.randint(-6, 6)), f["tarih"] + timedelta(days=r.randint(-2, 2))])
            if r.random() < 0.06:
                t = KESIM - timedelta(days=r.randint(0, 9)) if self.gun > KESIM else t
            self.olay("fatura_duzenle", fatura=ad, tarih=max(date(2026, 10, 1), min(self.gun, t)).isoformat())
        elif ne == "pesin":
            self.olay("fatura_duzenle", fatura=ad, pesin=M.tutar_yaz(r.choice([0, f["toplam"] // 4, f["toplam"] // 2])))
        elif ne == "cari":
            ad = self.sec(m.faturalar, lambda a, x: not x["silindi"] and x["durum"] != "iptal" and uygun(x) and (not x["bag"] or r.random() < 0.15)) or ad
            self.olay("fatura_duzenle", fatura=ad, cari=r.choice(["M1", "M2", "M3"]))
        elif ne in ("iptal", "sil"):
            self.olay("fatura_iptal" if ne == "iptal" else "fatura_sil", fatura=ad)
        elif ne == "geri":
            ad = self.sec(m.faturalar, lambda a, x: x["silindi"] and uygun(x))
            if ad:
                self.onayla("fatura_geri_yukle", 0.5, fatura=ad)
        elif ne == "kapali_taslak":                           # kapatılmış siparişin duran / silinmiş taslağı (N7)
            ad = self.sec(m.faturalar, lambda a, x: x["durum"] == "taslak" and x["bag"] and m.siparisler[x["siparis"]]["kapali"] and not m.siparisler[x["siparis"]]["silindi"])
            if not ad:
                ad = self.sec(m.faturalar, lambda a, x: x["durum"] == "taslak" and not x["silindi"] and x["bag"])
                if ad and not m.siparisler[m.faturalar[ad]["siparis"]]["kapali"]:
                    self.olay("kalani_kapat", siparis=m.faturalar[ad]["siparis"])
            elif m.faturalar[ad]["silindi"]:
                self.onayla("fatura_geri_yukle", 0.7, fatura=ad)
            else:
                r.choice([lambda: self.duzenle_satir(ad), lambda: self.taslak_kaydet(ad), lambda: self.olay("fatura_sil", fatura=ad)])()
        elif ne == "dokunulmaz":                              # iptal edilmiş ve yaşayan iadesi olan fatura (N11)
            ad = self.sec(m.faturalar, lambda a, x: not x["silindi"] and uygun(x) and (x["durum"] == "iptal" or m._iadeli(a) or x["durum"] == "taslak"))
            if ad:
                k = {"fatura": ad}
                ne = r.choice(["fatura_duzenle", "fatura_sil", "fatura_iptal"] + ["fatura_kopyala"] * (m.faturalar[ad]["durum"] == "iptal"))
                if ne == "fatura_duzenle":
                    k["tarih"] = m.faturalar[ad]["tarih"].isoformat()
                elif ne == "fatura_kopyala":
                    k.update(ad=self.ad("F"), tarih=self.gun.isoformat(), yol="tekrar")
                self.olay(ne, **k)
        else:
            if ne == "kopya_iptal":
                ad = self.sec(m.faturalar, lambda a, x: not x["silindi"] and x["durum"] == "iptal" and x["bag"]) or ad
            t = self.fatura_gunu()
            k = {"fatura": ad, "ad": self.ad("F"), "tarih": t.isoformat(), "tur": r.choice(["fatura", "fatura", "fatura", "taslak"])}
            if m.faturalar[ad]["durum"] != "iptal" and r.random() < 0.3:
                k["yol"] = "tekrar"
            if r.random() < 0.4:
                k.update(taksit=self.taksit(t), onceAvansiDus=r.random() < 0.5)
            self.onayla("fatura_kopyala", **k)

    def zincir(self):
        """Tek tek seçimle seyrek kurulan art arda işler: (a) siparişi silinen teklif, (b) faturası iptal / silinmiş siparişin değişmesi, (c) kapalı siparişin silinmiş taslağı,
        (d) silinen fatura araya eski borç ya da daha eski tarihli fatura girdikten sonra geri gelir, (e) kapalı siparişin faturasında fazla."""
        r, m = self.r, self.m
        ne = r.choice("abbbcdde")
        if ne == "a":
            s = self.sec(m.siparisler, lambda a, x: not x["silindi"] and x["teklif"] and not m._bagli_belgeler(a))
            if not s or self.olay("siparis_sil", siparis=s) != "kabul":
                return
            t = self.m.siparisler[s]["teklif"]
            if r.random() < 0.5:
                ne = r.choice(["teklif_duzenle", "teklif_duzenle", "teklif_reddet", "teklif_sil"])
                self.olay(ne, teklif=t, **({"satirlar": self.satirlar()} if ne == "teklif_duzenle" else {}))
            if self.m.teklifler[t]["cari"] and not self.m.teklifler[t]["silindi"]:
                self.olay("teklif_kabul", teklif=t, siparis=self.ad("S"), tarih=self.gun.isoformat(), onay=r.random() < 0.7)
            self.olay("siparis_geri_yukle", siparis=s)
        elif ne == "b":
            f = self.sec(m.faturalar, lambda a, x: x["bag"] and not x["silindi"] and x["durum"] == "fatura" and not self.eski(x["tarih"]) and not m._iadeli(a)
                         and not m.siparisler[x["siparis"]]["kapali"] and len(m._bagli_belgeler(x["siparis"])) == 1)
            if not f:
                return
            iptal, s = r.random() < 0.6, m.faturalar[f]["siparis"]
            self.olay("fatura_iptal" if iptal else "fatura_sil", fatura=f)
            sr = self.m.siparisler[s]
            x = r.random()
            if x < 0.4:
                self.olay("siparis_sil", siparis=s)
            elif x < 0.6 and iptal:                           # silinmiş fatura + değişen cari SORU 1'dir
                self.olay("siparis_duzenle", siparis=s, cari=r.choice([c for c in ("M1", "M2") if c != sr["cari"]]))
            else:
                satirlar = [{"satir": k, "urun": v["urun"], "miktar": M.miktar_yaz(v["miktar"]), "birimFiyat": v["fiyat"], **({"birim": v["birim"]} if v["birim"] != "Adet" else {})}
                            for k, v in sr["satirlar"].items()]
                q = r.choice(satirlar)
                q["urun"] = r.choice([u for u in URUNLER if u != q["urun"]])
                self.olay("siparis_duzenle", siparis=s, satirlar=satirlar)
            if iptal:
                self.onayla("fatura_kopyala", fatura=f, ad=self.ad("F"), tarih=self.gun.isoformat())
            else:
                self.onayla("fatura_geri_yukle", fatura=f)
            if self.m.siparisler[s]["silindi"] and r.random() < 0.7:
                self.olay("siparis_geri_yukle", siparis=s)
        elif ne == "d":
            uygun = lambda x: not x["silindi"] and x["durum"] == "fatura" and x["cari"] != "M3" and not self.eski(x["tarih"])  # noqa: E731
            f = self.sec(m.faturalar, lambda a, x: uygun(x) and x["dusen"]) or self.sec(m.faturalar, lambda a, x: uygun(x))
            if not f:
                return
            x = m.faturalar[f]
            self.olay("fatura_sil", fatura=f)
            if r.random() < 0.6:
                self.olay("borc", ad=self.ad("B"), cari=x["cari"], tarih=max(date(2026, 10, 1), KESIM + timedelta(days=1) if self.m.kesim else x["tarih"] - timedelta(days=9)).isoformat(),
                          vade=None, tutar=self.tutar())
            else:
                satirlar = [self.bagsiz_satir()]
                self.olay("fatura_yaz", ad=self.ad("F"), siparis=None, cari=x["cari"], satirlar=satirlar, toplam=self.toplam(satirlar),
                          tarih=max(self.son_fatura(), x["tarih"] - timedelta(days=2)).isoformat())
            self.onayla("fatura_geri_yukle", fatura=f)
        elif ne == "e":
            f = self.sec(m.faturalar, lambda a, x: x["bag"] and not x["silindi"] and x["durum"] == "fatura" and not self.eski(x["tarih"]) and not m._iadeli(a))
            if not f:
                return
            s = m.faturalar[f]["siparis"]
            if not m.siparisler[s]["kapali"]:
                self.olay("kalani_kapat", siparis=s)
            k = next(iter(m.faturalar[f]["bag"]))
            sr = m.siparisler[s]["satirlar"][k]
            satirlar = [{"satir": k, "miktar": M.miktar_yaz(max(m.faturalar[f]["bag"][k], sr["miktar"]) + r.choice([0, 1, 500])), "birimFiyat": sr["fiyat"]}]
            toplam = self.toplam(satirlar)
            if M.kurus(toplam) >= m.faturalar[f]["pesin"]:
                self.onayla("fatura_duzenle", 0.4, fatura=f, satirlar=satirlar, toplam=toplam)
        else:
            f = self.sec(m.faturalar, lambda a, x: x["bag"] and not x["silindi"] and x["durum"] == "taslak" and not m.siparisler[x["siparis"]]["silindi"])
            if not f:
                return
            s = m.faturalar[f]["siparis"]
            if not m.siparisler[s]["kapali"]:
                self.olay("kalani_kapat", siparis=s)
            self.olay("fatura_sil", fatura=f)
            self.onayla("fatura_geri_yukle", fatura=f)

    def iade(self):
        r = self.r
        m = self.m
        ad = self.sec(m.iadeler, lambda a, i: not self.eski(i["tarih"]) and (not i["iptal"] or r.random() < 0.05))
        if ad and r.random() < 0.6:
            return self.olay("iade_iptal", iade=ad)
        ad = self.sec(m.faturalar, lambda a, f: f["cari"] == "M3" and not f["silindi"] and f["durum"] == "fatura" and f["bag"] and not self.eski(f["tarih"]) and not m._iadeli(a))
        if ad:
            k, v = r.choice(list(m.faturalar[ad]["bag"].items()))
            self.olay("iade", ad=self.ad("I"), fatura=ad, tarih=self.gun.isoformat(), satirlar=[{"satir": k, "miktar": M.miktar_yaz(max(1, v // 2))}])

    def tutar(self):
        r = self.r
        return M.tutar_yaz(r.choice([r.randint(1, 400) * 10000, r.randint(1, 5000) * 1000, r.randint(1, 4000000)]))

    def para(self):
        r = self.r
        m = self.m
        kilitli = lambda a, x: not x["silindi"] and (not self.eski(x["tarih"]) or r.random() < 0.08)  # noqa: E731
        cari = r.choice(["M1", "M2", "M1", "M2", "M1", "M2", r.choice(self.paralilar())])
        tutar = self.tutar()
        ne = r.choice(["tahsilat"] * 6 + ["borc", "borc", "ayni_gun", "ayni_gun", "kart", "t_degis", "t_sil", "b_degis", "b_sil"])
        if ne == "tahsilat":
            self.olay("tahsilat", ad=self.ad("P"), cari=cari, tarih=self.gecmis_gun(), tutar=tutar)
        elif ne == "borc":
            t = self.gecmis_gun()
            self.olay("borc", ad=self.ad("B"), cari=cari, tarih=t, vade=None if r.random() < 0.5 else self.vade(date.fromisoformat(t)), tutar=tutar)
        elif ne == "ayni_gun":
            self.ayni_gun(cari)
        elif ne == "kart":
            self.olay("taksit_karti", ad=self.ad("K"), cari=cari, tarih=self.gun.isoformat(), tutar=tutar, taksit=self.taksit(self.gun, 0))
        elif ne in ("t_degis", "t_sil"):
            ad = self.sec(m.tahsilatlar, kilitli)
            if ad and ne == "t_sil":
                self.olay("tahsilat_sil", tahsilat=ad)
            elif ad:
                self.olay("tahsilat_degistir", tahsilat=ad, **r.choice([{"tutar": tutar}, {"tarih": self.gecmis_gun()}]))
        else:
            ad = self.sec(m.borclar, lambda a, x: kilitli(a, x) and not x["plan"])
            if ad and ne == "b_sil":
                self.olay("borc_sil", borc=ad)
            elif ad:
                t = self.gecmis_gun()
                self.olay("borc_degistir", borc=ad, **r.choice([{"tutar": tutar}, {"tarih": t}, {"tarih": t, "vade": self.vade(date.fromisoformat(t))}]))

    def ayni_gun(self, cari):
        """N20, N21: önceki günden bekleyen avans, sonra AYNI GÜN doğan iki üç borç / fatura; vadeler yazılış sırasına ters; bazen o gün de para."""
        r = self.r
        t = self.gun
        self.olay("tahsilat", ad=self.ad("P"), cari=cari, tarih=(t - timedelta(days=1)).isoformat(), tutar=self.tutar())
        elde = M.dagit(self.m._yukumlulukler(cari), self.m._paralar(cari), t - timedelta(days=1))[1]
        ay = r.randint(1, 3)
        for i in range(r.randint(2, 3)):
            vade = (t + timedelta(days=max(0, 30 * (ay - i)))).isoformat() if r.random() < 0.85 else (t + timedelta(days=30)).isoformat()
            if r.random() < 0.5:
                pay = max(100, elde * r.choice([3, 6, 9]) // 10) if elde else r.randint(100, 900000)
                self.olay("borc", ad=self.ad("B"), cari=cari, tarih=t.isoformat(), vade=vade, tutar=M.tutar_yaz(pay))
            else:
                satirlar = [self.bagsiz_satir()]
                k = r.choice([{"vade": vade}, {"taksit": self.taksit(t, 0)}, {"taksit": self.taksit(t, 0), "onceAvansiDus": True}])
                self.olay("fatura_yaz", ad=self.ad("F"), siparis=None, cari=cari, tarih=t.isoformat(), satirlar=satirlar, toplam=self.toplam(satirlar), **k)
        if r.random() < 0.4:
            self.olay("tahsilat", ad=self.ad("P"), cari=cari, tarih=t.isoformat(), tutar=self.tutar())

    def yenileme(self):
        """Geçen yılın faturalarında iptal / silme / geri yükleme / azaltma, geçen yıl tarihli para ve siparişsiz fatura; arada reddedilmesi gereken yazmalar."""
        r = self.r
        m = self.m
        if not any(self.eski(f["tarih"]) for f in m.faturalar.values()):
            return
        self.olay("yenileme_baslat")
        for _ in range(r.randint(2, 6)):
            r.choice([self.yenilemede_red, self.yenilemede_fatura, self.yenilemede_fatura, self.yenilemede_para])()
        self.olay("yenileme_bitir")

    def yenilemede_red(self):
        r, m = self.r, self.m
        s = self.sec(m.siparisler, lambda a, x: not x["silindi"])
        t = self.sec(m.teklifler, lambda a, x: not x["silindi"])
        d = self.sec(m.faturalar, lambda a, x: not x["silindi"] and x["durum"] == "taslak")
        isler = [lambda: self.olay("siparis_yaz", ad=self.ad("S"), cari="M1", tarih=self.gun.isoformat(), satirlar=self.satirlar()),
                 lambda: self.olay("teklif_yaz", ad=self.ad("T"), cari="M1", tarih=self.gun.isoformat(), gecerlilik=None, satirlar=self.satirlar())]
        if s:
            k = next(iter(m.siparisler[s]["satirlar"]))
            satir = [{"satir": k, "miktar": "1"}]
            isler += [lambda: self.olay("fatura_yaz", ad=self.ad("F"), siparis=s, tarih=self.gun.isoformat(), tur=r.choice(["fatura", "taslak"]), satirlar=satir,
                                        toplam=self.toplam(satir, m.siparisler[s]), onay=True)] * 2
            isler += [lambda: self.olay(r.choice(["siparis_sil", "kalani_kapat", "yeniden_ac"]), siparis=s),
                      lambda: self.olay("siparis_duzenle", siparis=s, tarih=self.gun.isoformat())]
        if t:
            isler += [lambda: self.olay(r.choice(["teklif_sil", "teklif_reddet", "ret_geri_al"]), teklif=t), lambda: self.olay("teklif_duzenle", teklif=t, satirlar=self.satirlar())]
            if m.teklifler[t]["cari"]:
                isler.append(lambda: self.olay("teklif_kabul", teklif=t, siparis=self.ad("S"), tarih=self.gun.isoformat()))
        if d:
            isler.append(lambda: self.olay("taslagi_kaydet", fatura=d))
        r.choice(isler)()

    def yenilemede_fatura(self):
        r, m = self.r, self.m
        eski = lambda x: self.eski(x["tarih"]) and x["durum"] == "fatura"  # noqa: E731
        ad = self.sec(m.faturalar, lambda a, f: eski(f) and not f["silindi"] and f["bag"]) or self.sec(m.faturalar, lambda a, f: eski(f) and not f["silindi"])
        silik = self.sec(m.faturalar, lambda a, f: eski(f) and f["silindi"])
        ne = r.choice(["iptal", "iptal", "sil", "geri", "geri", "azalt", "azalt"])
        if ne == "geri" and silik:
            self.onayla("fatura_geri_yukle", fatura=silik)
        elif ad and ne in ("iptal", "sil"):
            self.olay("fatura_" + ne, fatura=ad)
        elif ad and m.faturalar[ad]["bag"]:
            f = m.faturalar[ad]
            satirlar = [{"satir": k, "miktar": M.miktar_yaz(max(1, v // r.choice([1, 2, 3]))), "birimFiyat": m.siparisler[f["siparis"]]["satirlar"][k]["fiyat"]} for k, v in f["bag"].items()]
            toplam = self.toplam(satirlar)
            if M.kurus(toplam) >= f["pesin"]:
                self.olay("fatura_duzenle", fatura=ad, satirlar=satirlar, toplam=toplam)

    def yenilemede_para(self):
        r, m = self.r, self.m
        t = (KESIM - timedelta(days=r.randint(0, 40))).isoformat()
        cari = r.choice(["M1", "M2"])
        para = self.sec(m.tahsilatlar, lambda a, x: not x["silindi"] and self.eski(x["tarih"]))
        borc = self.sec(m.borclar, lambda a, x: not x["silindi"] and self.eski(x["tarih"]) and not x["plan"])
        ne = r.choice(["tahsilat", "borc", "fatura", "fatura", "t_degis", "b_degis", "sil"])
        if ne == "tahsilat":
            self.olay("tahsilat", ad=self.ad("P"), cari=cari, tarih=t, tutar=self.tutar())
        elif ne == "borc":
            self.olay("borc", ad=self.ad("B"), cari=cari, tarih=t, vade=None, tutar=self.tutar())
        elif ne == "fatura":
            satirlar = [self.bagsiz_satir()]
            t = r.choice([date.fromisoformat(t), KESIM, KESIM])
            self.olay("fatura_yaz", ad=self.ad("F"), siparis=None, cari=cari, tarih=t.isoformat(), satirlar=satirlar, toplam=self.toplam(satirlar),
                      **r.choice([{}, {"taksit": self.taksit(t, 0), "onceAvansiDus": r.random() < 0.6}]))
        elif ne == "t_degis" and para:
            self.olay("tahsilat_degistir", tahsilat=para, tutar=self.tutar())
        elif ne == "b_degis" and borc:
            self.olay("borc_degistir", borc=borc, tutar=self.tutar())
        elif ne == "sil" and (para or borc):
            self.olay(*(("tahsilat_sil",) if para else ("borc_sil",)), **({"tahsilat": para} if para else {"borc": borc}))

    def devret(self):
        """Yıl sonu. Kesimden eski taslak varken önce reddi denenir (N9), sonra taslaklar kaydedilir, tarihi çekilir ya da silinir."""
        r = self.r
        if self.olay("yil_sonu_devri", kesim=KESIM.isoformat()) == "kabul":
            return
        for ad in [a for a, f in self.m.faturalar.items() if f["durum"] == "taslak" and not f["silindi"] and f["tarih"] <= KESIM]:
            if r.random() < 0.3 or self.taslak_kaydet(ad) != "kabul" and self.m.faturalar[ad]["tarih"] <= KESIM:
                self.olay("fatura_sil", fatura=ad)
        self.olay("yil_sonu_devri", kesim=KESIM.isoformat())

    def uret(self):
        r = self.r
        for c in ("M1", "M2", "M3"):
            self.olay("cari_ac", cari=c)
        isler = [self.teklif] * 3 + [self.teklif_isi] * 5 + [self.siparis] * 3 + [self.siparis_isi] * 5 + [self.fatura] * 8 + [self.fatura_isi] * 11 + [self.iade] * 2 + [self.para] * 7 + [self.zincir] * 2
        devir = self.islem * 6 // 10
        for i in range(self.islem):
            if i == devir:
                self.gun = max(self.gun, date(2027, 1, 2))
                self.devret()
            if r.random() < 0.6:
                sinir = date(2026, 12, 31) if i < devir else date(2027, 3, 31)
                self.gun = min(sinir, self.gun + timedelta(days=r.choice([1, 1, 2, 3, 5])))
            if i > devir and r.random() < 0.08:
                self.yenileme()
            r.choice(isler)()
        return self.olaylar


def ikiz(olaylar):
    """Devirsiz ikiz (K6.1): yıl sonu ve yenileme olayları ile YALNIZ devir / yenileme yüzünden reddedilen işlemler çıkar, geri kalan her şey kalır."""
    m, sonuc = M.Model(iki_yol=False), []
    for o in olaylar:
        n = m.uygula(o)["nedenler"]
        if o["olay"] not in ("yil_sonu_devri", "yenileme_baslat", "yenileme_bitir") and not {"kapanmis_yil", "yenileme"} & set(n):
            sonuc.append(o)
    return sonuc


def senaryo(tohum, islem, devirsiz=False):
    u = Uretici(tohum, islem)
    olaylar = u.uret()
    return {"ad": "rastgele-%d-%d%s" % (tohum, islem, "-devirsiz" if devirsiz else ""), "tohum": tohum, "islem": islem, "alinmayanOlay": sum(u.susulan.values()), "alinmayanNeden": u.susulan,
            "olaylar": ikiz(olaylar) if devirsiz else olaylar}


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--tohum", type=int, default=1)
    p.add_argument("--islem", type=int, default=120)
    p.add_argument("--devirsiz", action="store_true")
    a = p.parse_args()
    json.dump(senaryo(a.tohum, a.islem, a.devirsiz), sys.stdout, ensure_ascii=False, indent=1)
    print()


if __name__ == "__main__":
    main()
