#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Rastgele teklif / sipariş / kapora dizisi üretir (tohumlu, belirlenimli). Programdan hiçbir şey okunmaz; geçerlilik kısıtları model.py'den hesaplanır.

  python3 -I test/bagimsiz/siparis/uretici.py --tohum 3 --islem 120 > senaryo.json

İki ay grubu: Ekim–Aralık 2026, sonra yıl sonu devri (--devirsiz ile devirsiz ikizi: aynı dizi, yıl sonu olayı ve yenileme aralığı olmadan), Ocak–Mart 2027.
Cariler: M1, M2 iadesiz (kapora ve taksit bütün sayılarıyla izlenir); M3 iadeli (parası izlenmez, siparişi izlenir). Peşinli fatura iptal edilmez / silinmez (SORU 14).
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
        self.susulan = 0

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
            self.susulan += 1
            return None
        durum = m.durum()
        if self._belirsiz(m, durum):
            self.susulan += 1
            return None
        self.m = m
        self.olaylar.append(o)
        return s["sonuc"]

    @staticmethod
    def _belirsiz(m, durum):
        """M1 / M2'nin taksit bölmesi ya da aynı gün aynı vade yüzünden okunamayan sayısı doğuyorsa olay alınmaz."""
        if "sus" in durum:
            return False
        if any("sus" in durum["cariler"].get(c, {}) for c in ("M1", "M2")):
            return True
        belgeler = list(durum["digerBorclar"].values()) + [f for a, f in durum["faturalar"].items() if m.faturalar[a]["cari"] != "M3"]
        for b in belgeler:
            if b.get("dusenKisimKalan", 0) is None or b.get("kalan", 0) is None or any(t["kalan"] is None for t in b.get("taksitler") or ()):
                return True
        return False

    def sec(self, kutu, kosul=lambda ad, b: True):
        adlar = [a for a, b in kutu.items() if kosul(a, b)]
        return self.r.choice(adlar) if adlar else None

    def gecmis_gun(self, enfazla=20):
        """Bugün ya da birkaç gün öncesi; devirden sonra geçen yıla inmez."""
        g = self.gun - timedelta(days=self.r.choice([0, 0, 0, 1, 3, self.r.randint(4, enfazla)]))
        alt = KESIM + timedelta(days=1) if self.gun > KESIM else date(2026, 10, 1)
        return max(g, alt).isoformat()

    def mik(self):
        r = self.r
        return r.choice([r.randint(1, 20) * 1000, r.randint(1, 200) * 1000, r.randint(1, 80) * 250, r.randint(1, 30000)])

    def satirlar(self):
        r = self.r
        return [{"satir": str(i + 1), "urun": r.choice(URUNLER + [None]) if i else r.choice(URUNLER), "miktar": M.miktar_yaz(self.mik()),
                 "birimFiyat": str(120 * r.randint(1, 10))} for i in range(r.randint(1, 3))]

    def taksit(self):
        r = self.r
        ilk = self.gun + timedelta(days=r.randint(5, 45))
        return {"adet": r.randint(2, 9), "ilkVade": ilk.replace(day=min(ilk.day, 28)).isoformat(), "aralik": r.choice([1, 1, 2])}

    @staticmethod
    def toplam(satirlar, siparis=None):
        t = 0
        for s in satirlar:
            fiyat = s.get("birimFiyat") or siparis["satirlar"][s["satir"]]["fiyat"]
            t += M.miktar(s["miktar"]) * int(fiyat)          # binde × TL
        return M.tutar_yaz(t // 10)

    # ------------------------------ olaylar

    def teklif(self):
        r = self.r
        g = self.gecmis_gun()
        self.olay("teklif_yaz", ad=self.ad("T"), cari=r.choice(["M1", "M2", "M3", None]), tarih=g,
                  gecerlilik=r.choice([None, (self.gun + timedelta(days=r.randint(0, 12))).isoformat()]), satirlar=self.satirlar())

    def teklif_isi(self):
        r = self.r
        ad = self.sec(self.m.teklifler, lambda a, t: not t["silindi"])
        if not ad:
            return self.teklif()
        t = self.m.teklifler[ad]
        ne = r.choice(["kabul"] * 5 + ["duzenle", "duzenle", "ret", "ret_geri", "sil", "geri"])
        if ne == "kabul":
            k = {"teklif": ad, "siparis": self.ad("S"), "tarih": self.gun.isoformat()}
            if t["cari"] is None:
                k["cari"] = r.choice(["M1", "M2", "M3"])
            if r.random() < 0.5:
                k["miktarlar"] = {s: M.miktar_yaz(r.choice([0, v["miktar"], r.randint(0, v["miktar"]), v["miktar"] + (1 if r.random() < 0.3 else 0)]))
                                  for s, v in t["satirlar"].items()}
            if self.olay("teklif_kabul", **k) == "red" and r.random() < 0.7:
                k.pop("miktarlar", None)
                self.olay("teklif_kabul", onay=True, **k)
        elif ne == "duzenle":
            self.olay("teklif_duzenle", teklif=ad, satirlar=self.satirlar())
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
        self.olay("siparis_yaz", ad=self.ad("S"), cari=self.r.choice(["M1", "M1", "M2", "M2", "M3", None]), tarih=self.gecmis_gun(), satirlar=self.satirlar())

    def siparis_isi(self):
        r = self.r
        ad = self.sec(self.m.siparisler, lambda a, s: not s["silindi"])
        if not ad:
            return self.siparis()
        s = self.m.siparisler[ad]
        ne = r.choice(["duzenle"] * 4 + ["kapat", "kapat", "ac", "ac", "sil", "geri", "cari"])
        if ne == "duzenle":
            yeni = []
            for k, v in s["satirlar"].items():
                fat, _ = self.m._say(ad, k)
                if r.random() < 0.12 and len(s["satirlar"]) > 1:
                    continue
                m = r.choice([v["miktar"], fat or v["miktar"], max(1, fat - 1), v["miktar"] + r.randint(1, 9000), self.mik()])
                yeni.append({"satir": k, "urun": v["urun"], "miktar": M.miktar_yaz(m), "birimFiyat": v["fiyat"]})
            if r.random() < 0.2 or not yeni:
                yeni.append({"satir": str(max(int(k) for k in s["satirlar"]) + 10), "urun": r.choice(URUNLER), "miktar": M.miktar_yaz(self.mik()), "birimFiyat": "240"})
            self.olay("siparis_duzenle", siparis=ad, satirlar=yeni)
        elif ne == "cari":
            self.olay("siparis_duzenle", siparis=ad, cari=r.choice(["M1", "M2", "M3"]))
        elif ne == "kapat":
            self.olay("kalani_kapat", siparis=ad)
        elif ne == "ac":
            self.olay("yeniden_ac", siparis=self.sec(self.m.siparisler, lambda a, x: x["kapali"] and not x["silindi"]) or ad)
        elif ne == "sil":
            self.olay("siparis_sil", siparis=ad)
        else:
            ad = self.sec(self.m.siparisler, lambda a, x: x["silindi"])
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

    def para_kosulu(self, toplam, bagli):
        """Peşin, taksit planı, seçim."""
        r, k = self.r, {}
        if r.random() < 0.15:
            k["pesin"] = M.tutar_yaz(r.randint(0, M.kurus(toplam) // 1200) * 12 * 100)
        if r.random() < 0.65:
            k["taksit"] = self.taksit()
            if r.random() < 0.35:
                k["onceAvansiDus"] = r.random() < 0.5
        elif r.random() < 0.3:
            k["vade"] = (self.gun + timedelta(days=r.randint(0, 40))).isoformat()
        return k

    def fatura(self):
        r = self.r
        ad = self.sec(self.m.siparisler, lambda a, s: not s["silindi"] and (r.random() < 0.15 or not s["kapali"] and self.m.siparis_durumu(a) != "Tamamlandı"))
        ortak = {"ad": self.ad("F"), "tarih": self.gun.isoformat()}
        if ad is None or r.random() < 0.12:
            satirlar = [{"satir": None, "urun": r.choice(URUNLER), "miktar": M.miktar_yaz(self.mik()), "birimFiyat": str(120 * r.randint(1, 10))}]
            toplam = self.toplam(satirlar)
            self.olay("fatura_yaz", siparis=None, cari=r.choice(["M1", "M2", "M3"]), satirlar=satirlar, toplam=toplam, **ortak, **self.para_kosulu(toplam, False))
            return
        satirlar = self.bagli_satirlar(ad)
        if r.random() < 0.1:
            satirlar.append({"satir": None, "urun": r.choice(URUNLER), "miktar": "1", "birimFiyat": "120"})
        if not satirlar:
            return
        toplam = self.toplam(satirlar, self.m.siparisler[ad])
        k = dict(ortak, siparis=ad, satirlar=satirlar, toplam=toplam, tur=r.choice(["fatura"] * 3 + ["taslak"]), **self.para_kosulu(toplam, True))
        if self.olay("fatura_yaz", **k) == "red" and r.random() < 0.6:
            self.olay("fatura_yaz", onay=True, **k)

    def fatura_isi(self):
        r = self.r
        m = self.m
        ad = self.sec(m.faturalar, lambda a, f: not f["silindi"] and f["durum"] != "iptal" and not (m.kesim and f["tarih"] <= m.kesim))
        if not ad:
            return self.fatura()
        f = m.faturalar[ad]
        ne = r.choice(["duzenle"] * 5 + ["taksit", "taksit", "iptal", "iptal", "sil", "sil", "geri", "geri", "geri", "kaydet", "kaydet", "kaydet", "kopya", "kopya_iptal"])
        if ne == "kaydet":
            ad = self.sec(m.faturalar, lambda a, x: not x["silindi"] and x["durum"] == "taslak" and not (m.kesim and x["tarih"] <= m.kesim))
            if ad and self.olay("taslagi_kaydet", fatura=ad) == "red" and r.random() < 0.5:
                self.olay("taslagi_kaydet", fatura=ad, onay=True)
        elif ne == "duzenle":
            if f["siparis"]:
                satirlar = []
                for k, eski in f["bag"].items():
                    if r.random() < 0.15:
                        continue
                    s = m.siparisler[f["siparis"]]["satirlar"][k]
                    fat, _ = m._say(f["siparis"], k, ad)
                    y = r.choice([eski, max(1, eski // 2), max(1, s["miktar"] - fat), max(1, s["miktar"] - fat) + 1, eski + 1])
                    satir = {"satir": k, "miktar": M.miktar_yaz(y), "birimFiyat": s["fiyat"]}
                    if r.random() < 0.12:
                        satir["urun"] = r.choice([u for u in URUNLER if u != s["urun"]])
                    satirlar.append(satir)
                if not satirlar or r.random() < 0.15:
                    satirlar.append({"satir": None, "urun": r.choice(URUNLER), "miktar": M.miktar_yaz(self.mik()), "birimFiyat": "120"})
            else:
                satirlar = [{"satir": None, "urun": r.choice(URUNLER), "miktar": M.miktar_yaz(self.mik()), "birimFiyat": "240"}]
            toplam = self.toplam(satirlar)
            if M.kurus(toplam) < f["pesin"]:
                return
            k = {"fatura": ad, "satirlar": satirlar, "toplam": toplam}
            if self.olay("fatura_duzenle", **k) == "red" and r.random() < 0.6:
                self.olay("fatura_duzenle", onay=True, **k)
        elif ne == "taksit":
            k = r.choice([{"taksit": self.taksit(), "onceAvansiDus": r.random() < 0.6}, {"taksit": None}, {"onceAvansiDus": r.random() < 0.5} if f["plan"] else {"vade": None}])
            self.olay("fatura_duzenle", fatura=ad, **k)
        elif ne in ("iptal", "sil"):
            if f["pesin"] and f["cari"] != "M3" or ne == "iptal" and f["durum"] == "taslak":
                return
            self.olay("fatura_iptal" if ne == "iptal" else "fatura_sil", fatura=ad)
        elif ne == "geri":
            ad = self.sec(m.faturalar, lambda a, x: x["silindi"] and not (m.kesim and x["tarih"] <= m.kesim))
            if ad and self.olay("fatura_geri_yukle", fatura=ad) == "red" and r.random() < 0.5:
                self.olay("fatura_geri_yukle", fatura=ad, onay=True)
        else:
            if ne == "kopya_iptal":
                ad = self.sec(m.faturalar, lambda a, x: not x["silindi"] and x["durum"] == "iptal" and x["bag"]) or ad
            k = {"fatura": ad, "ad": self.ad("F"), "tarih": self.gun.isoformat()}
            if m.faturalar[ad]["durum"] != "iptal" and r.random() < 0.3:
                k["yol"] = "tekrar"
            if r.random() < 0.4:
                k.update(taksit=self.taksit(), onceAvansiDus=r.random() < 0.5)
            self.olay("fatura_kopyala", **k)

    def iade(self):
        r = self.r
        m = self.m
        ad = self.sec(m.iadeler, lambda a, i: not i["iptal"])
        if ad and r.random() < 0.6:
            return self.olay("iade_iptal", iade=ad)
        ad = self.sec(m.faturalar, lambda a, f: f["cari"] == "M3" and not f["silindi"] and f["durum"] == "fatura" and f["bag"]
                      and not (m.kesim and f["tarih"] <= m.kesim))
        if ad:
            k, v = r.choice(list(m.faturalar[ad]["bag"].items()))
            self.olay("iade", ad=self.ad("I"), fatura=ad, tarih=self.gun.isoformat(), satirlar=[{"satir": k, "miktar": M.miktar_yaz(max(1, v // 2))}])

    def para(self):
        r = self.r
        m = self.m
        kilitli = lambda a, x: not x["silindi"] and not (m.kesim and x["tarih"] <= m.kesim)  # noqa: E731
        cari = r.choice(["M1", "M2"])
        tutar = M.tutar_yaz(r.choice([r.randint(1, 400) * 10000, r.randint(1, 5000) * 1000, r.randint(1, 4000000)]))
        ne = r.choice(["tahsilat"] * 6 + ["borc", "borc", "kart", "t_degis", "t_sil", "b_degis", "b_sil"])
        if ne == "tahsilat":
            self.olay("tahsilat", ad=self.ad("P"), cari=cari, tarih=self.gecmis_gun(), tutar=tutar)
        elif ne == "borc":
            t = self.gecmis_gun()
            vade = None if r.random() < 0.5 else (date.fromisoformat(t) + timedelta(days=r.randint(0, 60))).isoformat()
            self.olay("borc", ad=self.ad("B"), cari=cari, tarih=t, vade=vade, tutar=tutar)
        elif ne == "kart":
            self.olay("taksit_karti", ad=self.ad("K"), cari=cari, tarih=self.gun.isoformat(), tutar=tutar, taksit=self.taksit())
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
                self.olay("borc_degistir", borc=ad, tutar=tutar)

    def yenileme(self):
        """Geçen yılın bir ya da iki faturasını iptal; arada reddedilmesi gereken yazmalar."""
        r = self.r
        m = self.m
        yasli = lambda a, f: (f["tarih"] <= KESIM and f["durum"] == "fatura" and not f["silindi"] and not f["pesin"]  # noqa: E731
                              and not any(i["fatura"] == a and not i["iptal"] for i in m.iadeler.values()))
        ad = self.sec(m.faturalar, lambda a, f: yasli(a, f) and f["bag"]) or self.sec(m.faturalar, yasli)
        if not ad:
            return
        yedek = (self.m, len(self.olaylar))
        self.olay("yenileme_baslat")
        if r.random() < 0.7:
            self.olay("siparis_yaz", ad=self.ad("S"), cari="M1", tarih=self.gun.isoformat(), satirlar=self.satirlar())
            self.olay("teklif_yaz", ad=self.ad("T"), cari="M1", tarih=self.gun.isoformat(), gecerlilik=None, satirlar=self.satirlar())
        s = self.sec(m.siparisler, lambda a, x: not x["silindi"])
        if s:
            k, v = next(iter(m.siparisler[s]["satirlar"].items()))
            satir = [{"satir": k, "miktar": "1"}]
            self.olay("fatura_yaz", ad=self.ad("F"), siparis=s, tarih=self.gun.isoformat(), satirlar=satir, toplam=self.toplam(satir, m.siparisler[s]), onay=True)
        self.olay("fatura_iptal", fatura=ad)
        if self.olay("yenileme_bitir") is None:           # sonucu belirsiz çalışma bütünüyle alınmaz
            self.m = yedek[0]
            del self.olaylar[yedek[1]:]

    def uret(self):
        r = self.r
        for c in ("M1", "M2", "M3"):
            self.olay("cari_ac", cari=c)
        isler = [self.teklif] * 3 + [self.teklif_isi] * 5 + [self.siparis] * 3 + [self.siparis_isi] * 5 + [self.fatura] * 8 + [self.fatura_isi] * 9 + [self.iade] * 2 + [self.para] * 7
        devir = self.islem * 6 // 10
        for i in range(self.islem):
            if i == devir:
                self.gun = max(self.gun, date(2027, 1, 2))
                self.olay("yil_sonu_devri", kesim=KESIM.isoformat())
            if r.random() < 0.6:
                sinir = date(2026, 12, 31) if i < devir else date(2027, 3, 31)
                self.gun = min(sinir, self.gun + timedelta(days=r.choice([1, 1, 2, 3, 5])))
            if i > devir and r.random() < 0.06:
                self.yenileme()
            r.choice(isler)()
        return self.olaylar


def ikiz(olaylar):
    """Devirsiz ikiz (K6.1): yıl sonu olayı ve yenileme aralığındaki reddedilecek yazmalar çıkar, geçen yılın iptali kalır."""
    sonuc, icinde = [], False
    for o in olaylar:
        if o["olay"] == "yenileme_baslat":
            icinde = True
        elif o["olay"] == "yenileme_bitir":
            icinde = False
        elif o["olay"] != "yil_sonu_devri" and not (icinde and o["olay"] != "fatura_iptal"):
            sonuc.append(o)
    return sonuc


def senaryo(tohum, islem, devirsiz=False):
    u = Uretici(tohum, islem)
    olaylar = u.uret()
    return {"ad": "rastgele-%d-%d%s" % (tohum, islem, "-devirsiz" if devirsiz else ""), "tohum": tohum, "islem": islem, "alinmayanOlay": u.susulan,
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
