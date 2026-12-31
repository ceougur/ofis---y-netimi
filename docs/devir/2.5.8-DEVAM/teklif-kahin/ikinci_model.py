#!/usr/bin/env python3
"""Teklif / sipariş kâhininin İKİNCİ modeli (2.5.8, ikinci göz).

Yalnız T2-teklif-kahin-girdi.md (kural) ve OLAYLAR.md (olay biçimi) okunarak yazıldı; model.py açılmadan önce commit edildi.
Metnin söylemediği yerde model en düz okumayı uygular ve olaya "belirsiz" etiketi koyar; karşılaştırma bu etiketi ayrı sayar.

  python3 -I ikinci_model.py senaryo.json
"""
import copy
import json
import sys


def binde(m):
    tam, _, kes = str(m).partition(".")
    return int(tam) * 1000 + int((kes + "000")[:3])


def kurus(t):
    s = str(t)
    eksi = s.startswith("-")
    tam, _, kes = s.lstrip("-").partition(".")
    d = int(tam or 0) * 100 + int((kes + "00")[:2])
    return -d if eksi else d


def yaz_m(b):
    return (f"{b // 1000}.{b % 1000:03d}").rstrip("0").rstrip(".")


def yaz_t(k):
    return ("-" if k < 0 else "") + f"{abs(k) // 100}.{abs(k) % 100:02d}"


def ay_ekle(gun, ay):
    y, a, g = map(int, gun.split("-"))
    n = y * 12 + a - 1 + ay
    return f"{n // 12:04d}-{n % 12 + 1:02d}-{g:02d}"


def bol(tutar, plan):
    if tutar <= 0:
        return []
    n = int(plan["adet"])
    esit = tutar // n
    pay = [esit] * (n - 1) + [tutar - esit * (n - 1)]
    return [{"vade": ay_ekle(plan["ilkVade"], i * int(plan["aralik"])), "tutar": p} for i, p in enumerate(pay)]


TEKLIF_SIPARIS = {"teklif_yaz", "teklif_duzenle", "teklif_sil", "teklif_geri_yukle", "teklif_reddet", "ret_geri_al", "teklif_kabul",
                  "siparis_yaz", "siparis_duzenle", "siparis_sil", "siparis_geri_yukle", "kalani_kapat", "yeniden_ac"}


class Ikinci:
    def __init__(self):
        self.bugun = ""
        self.cari, self.teklif, self.sip, self.fat = {}, {}, {}, {}
        self.para, self.borc, self.kart, self.iade = {}, {}, {}, {}
        self.numara = {}
        self.yenileme = False
        self.sayac = 0
        self.belirsiz = []
        self.iadeli = set()

    # ---- ortak -------------------------------------------------------
    def sira(self):
        self.sayac += 1
        return self.sayac

    def no_ver(self, tur, tarih):
        yil = int(tarih[:4])
        self.numara[(tur, yil)] = self.numara.get((tur, yil), 0) + 1
        return {"yil": yil, "sira": self.numara[(tur, yil)]}

    def bilinmiyor(self, ne):
        self.belirsiz.append(ne)

    # ---- sipariş sayımı ------------------------------------------------
    @staticmethod
    def satir_toplami(f):
        t = {}
        for r in f["satirlar"]:
            if r["bag"]:
                t[r["bag"]] = t.get(r["bag"], 0) + r["miktar"]
        return t

    def bagli(self, f):
        return f["siparis"] is not None and any(r["bag"] for r in f["satirlar"])

    def say(self, s, satir, durum, haric=None):
        return sum(self.satir_toplami(f).get(satir, 0) for ad, f in self.fat.items()
                   if f["siparis"] == s and f["durum"] == durum and ad != haric)

    def yasayan(self, s, durumlar):
        return any(f["siparis"] == s and f["durum"] in durumlar and self.bagli(f) for f in self.fat.values())

    def siparis_durumu(self, ad):
        s = self.sip[ad]
        if s["silindi"]:
            return "Silindi"
        var = self.yasayan(ad, ("Fatura",))
        if s["kapali"]:
            return "Kapatıldı" if var else "İptal Edildi"
        if not var:
            return "Açık"
        if all(self.say(ad, k, "Fatura") >= r["miktar"] for k, r in s["satirlar"].items()):
            return "Tamamlandı"
        return "Kısmen Faturalandı"

    def teklif_siparisi(self, ad, haric=None):
        return [k for k, s in self.sip.items() if s["teklif"] == ad and not s["silindi"] and k != haric]

    def teklif_durumu(self, ad):
        t = self.teklif[ad]
        if t["silindi"]:
            return "Silindi"
        if self.teklif_siparisi(ad):
            return "Kabul Edildi"
        if t["ret"]:
            return "Reddedildi"
        if t["kabul"]:
            return "Kabul Edildi, Siparişi Yok"
        return "Süresi Doldu" if t["gecerlilik"] and t["gecerlilik"] < self.bugun else "Bekliyor"

    def fazla(self, s, f, durum, haric=None, satirlar=None):
        """Yazılan belgede siparişten fazla satır var mı? (durum: Fatura / Taslak)"""
        for satir, m in self.satir_toplami(f).items():
            if satirlar is not None and satir not in satirlar:
                continue
            if satir not in self.sip[s]["satirlar"]:
                self.bilinmiyor("faturanın sipariş satırı artık yok")
                continue
            n = self.say(s, satir, "Fatura", haric) + m
            if durum == "Taslak":
                n += self.say(s, satir, "Taslak", haric)
            if n > self.sip[s]["satirlar"][satir]["miktar"]:
                return True
        return False

    # ---- para -----------------------------------------------------------
    def borc_parcalari(self, cari, haric=None):
        p = []
        for ad, f in self.fat.items():
            if f["cari"] != cari or f["durum"] != "Fatura" or ad == haric:
                continue
            net = f["toplam"] - f["pesin"]
            if f["taksit"] is None:
                p.append((f["vade"] or f["tarih"], f["tarih"], f["sira"], 0, net, ("F", ad, "kalan")))
            else:
                p.append((f["tarih"], f["tarih"], f["sira"], 0, f["dusen"], ("F", ad, "dusen")))
                for i, t in enumerate(f["taksitler"]):
                    p.append((t["vade"], f["tarih"], f["sira"], i + 1, t["tutar"], ("F", ad, i)))
        for ad, b in self.borc.items():
            if b["cari"] == cari and not b["silindi"]:
                p.append((b["vade"] or b["tarih"], b["tarih"], b["sira"], 0, b["tutar"], ("B", ad, "kalan")))
        for ad, k in self.kart.items():
            if k["cari"] == cari:
                for i, t in enumerate(k["taksitler"]):
                    p.append((t["vade"], k["tarih"], k["sira"], i + 1, t["tutar"], ("K", ad, i)))
        return p

    def dagit(self, cari, son=None, haric=None, ek=None):
        """Gün gün: önce günün borçları, sonra eldeki avans + günün parası; vade, sonra belge tarihi sırası."""
        borclar = self.borc_parcalari(cari, haric) + ([ek] if ek else [])
        paralar = [(p["tarih"], p["tutar"]) for p in self.para.values() if p["cari"] == cari and not p["silindi"]]
        gunler = sorted({b[1] for b in borclar} | {g for g, _ in paralar})
        kalan, eldeki, acik, esit = {b[5]: b[4] for b in borclar}, 0, [], set()
        for g in gunler:
            if son and g > son:
                break
            acik += [b for b in borclar if b[1] == g]
            eldeki += sum(t for gg, t in paralar if gg == g)
            acik.sort(key=lambda b: b[:4])
            for b in acik:
                al = min(eldeki, kalan[b[5]])
                if al and al == eldeki:
                    ikiz = [c for c in acik if c[:2] == b[:2] and c[5][:2] != b[5][:2] and c[4]]
                    if ikiz and (al < kalan[b[5]] or any(kalan[c[5]] for c in ikiz)):
                        esit |= {b[5]} | {c[5] for c in ikiz}
                kalan[b[5]] -= al
                eldeki -= al
            acik = [b for b in acik if kalan[b[5]]]
        return kalan, eldeki, esit

    def karti_kur(self, ad):
        f = self.fat[ad]
        f["dusen"], f["taksitler"] = 0, []
        if f["taksit"] is None or f["durum"] != "Fatura":
            return
        net = f["toplam"] - f["pesin"]
        if f["avansDus"]:
            ek = (f["tarih"], f["tarih"], f["sira"], 0, net, ("F", ad, "tek"))
            kalan, _, esit = self.dagit(f["cari"], son=f["tarih"], haric=ad, ek=ek)
            f["dusen"] = net - kalan[ek[5]]
            if ek[5] in esit:
                self.bilinmiyor("düşen avans: aynı vade ve aynı belge tarihli iki borç")
        f["taksitler"] = bol(net - f["dusen"], f["taksit"])

    # ---- fatura satırları -------------------------------------------------
    def satirlari_al(self, s, liste):
        cikti = []
        for r in liste:
            sat = r.get("satir")
            ss = self.sip[s]["satirlar"].get(sat) if s and sat else None
            urun, birim, bag = r.get("urun"), r.get("birim"), None
            if ss:
                ayni = (urun is None or urun == ss["urun"]) and (birim is None or birim == ss["birim"])
                bag = sat if ayni else None
                urun, birim = urun or ss["urun"], birim or ss["birim"]
            elif s and sat:
                self.bilinmiyor("siparişte olmayan satır")
            cikti.append({"bag": bag, "miktar": binde(r["miktar"]), "urun": urun, "birim": birim})
        return cikti

    @staticmethod
    def karisik(s, liste):
        return any(r.get("siparis") not in (None, s) for r in liste)

    # ---- olaylar: her biri neden listesi döndürür; boşsa uygulandı ---------
    def o_gun_gecti(self, o):
        return []

    def o_cari_ac(self, o):
        self.cari[o["cari"]] = True
        return []

    def satir_sozlugu(self, liste):
        return {r["satir"]: {"urun": r.get("urun"), "miktar": binde(r["miktar"]), "birim": r.get("birim") or "Adet"} for r in liste}

    def o_teklif_yaz(self, o):
        self.teklif[o["ad"]] = {"cari": o.get("cari"), "tarih": o["tarih"], "gecerlilik": o.get("gecerlilik"), "satirlar": self.satir_sozlugu(o["satirlar"]),
                                "no": self.no_ver("T", o["tarih"]), "ret": False, "kabul": False, "silindi": False}
        return []

    def teklif_engeli(self, ad, ret=True):
        n = []
        if self.teklif_siparisi(ad):
            n.append("siparise_donmus")
        elif ret and self.teklif[ad]["ret"]:
            n.append("reddedilmis_teklif")
        elif self.teklif[ad]["kabul"]:
            self.bilinmiyor("Kabul Edildi, Siparişi Yok teklifte işlem")
        return n

    def o_teklif_duzenle(self, o):
        n = self.teklif_engeli(o["teklif"])
        if n:
            return n
        t = self.teklif[o["teklif"]]
        for a in ("tarih", "gecerlilik", "cari"):
            if a in o:
                t[a] = o[a]
        if "satirlar" in o:
            t["satirlar"] = self.satir_sozlugu(o["satirlar"])
        return []

    def o_teklif_sil(self, o):
        n = self.teklif_engeli(o["teklif"], ret=False)
        if not n:
            self.teklif[o["teklif"]]["silindi"] = True
        return n

    def o_teklif_geri_yukle(self, o):
        self.teklif[o["teklif"]]["silindi"] = False
        return []

    def o_teklif_reddet(self, o):
        n = self.teklif_engeli(o["teklif"])
        if not n:
            self.teklif[o["teklif"]]["ret"] = True
        return n

    def o_ret_geri_al(self, o):
        t = self.teklif[o["teklif"]]
        if not t["ret"]:
            return ["reddedilmis_degil"]
        t["ret"] = False
        return []

    def o_teklif_kabul(self, o):
        t, n = self.teklif[o["teklif"]], []
        d = self.teklif_durumu(o["teklif"])
        if d == "Kabul Edildi":
            n.append("siparise_donmus")
        if d == "Reddedildi":
            n.append("reddedilmis_teklif")
        gecti = t["gecerlilik"] and t["gecerlilik"] < self.bugun
        if d == "Süresi Doldu" and not o.get("onay"):
            n.append("sure_onayi")
        if d == "Kabul Edildi, Siparişi Yok" and gecti and not o.get("onay"):
            self.bilinmiyor("siparişi silinmiş, günü geçmiş teklifin yeniden kabulü")
        satir = {}
        for k, r in t["satirlar"].items():
            m = binde(o.get("miktarlar", {}).get(k, yaz_m(r["miktar"])))
            if m > r["miktar"]:
                n.append("miktar_artisi")
            if m:
                satir[k] = dict(r, miktar=m)
        if not satir:
            n.append("bos_kabul")
        cari = t["cari"] or o.get("cari")
        if not cari:
            n.append("cari_zorunlu")
        elif cari not in self.cari and not (o.get("yeniCari") and not t["cari"]):
            n.append("cari_yok")
        if n:
            return sorted(set(n))
        self.cari[cari] = True
        t["kabul"] = True
        self.siparis_ac(o["siparis"], cari, o["tarih"], satir, o["teklif"])
        return []

    def siparis_ac(self, ad, cari, tarih, satir, teklif):
        self.sip[ad] = {"cari": cari, "tarih": tarih, "satirlar": satir, "teklif": teklif, "no": self.no_ver("S", tarih),
                        "kapali": False, "silindi": False, "pb": "TL"}

    def o_siparis_yaz(self, o):
        if not o.get("cari"):
            return ["cari_zorunlu"]
        if o["cari"] not in self.cari:
            return ["cari_yok"]
        self.siparis_ac(o["ad"], o["cari"], o["tarih"], self.satir_sozlugu(o["satirlar"]), None)
        return []

    def o_siparis_duzenle(self, o):
        ad = o["siparis"]
        s, n = self.sip[ad], []
        if s["kapali"]:
            n.append("siparis_kapali")
        dolu = self.yasayan(ad, ("Fatura", "Taslak"))
        if dolu and o.get("cari", s["cari"]) != s["cari"]:
            n.append("cari_degistirilemez")
        if dolu and o.get("paraBirimi", s["pb"]) != s["pb"]:
            n.append("para_birimi_degistirilemez")
        yeni = self.satir_sozlugu(o["satirlar"]) if "satirlar" in o else s["satirlar"]
        for k, r in s["satirlar"].items():
            f, t = self.say(ad, k, "Fatura"), self.say(ad, k, "Taslak")
            if k not in yeni:
                if f or t:
                    n.append("faturali_satir_silinemez")
            elif yeni[k]["miktar"] < f:
                if yeni[k]["miktar"] < r["miktar"]:
                    n.append("faturalananin_altinda")
                else:
                    self.bilinmiyor("fazla faturalanmış satır düşürülmeden düzenlendi")
            if k in yeni and (f or t) and (yeni[k]["urun"], yeni[k]["birim"]) != (r["urun"], r["birim"]):
                self.bilinmiyor("faturalı sipariş satırının ürünü değişti")
        if n:
            return sorted(set(n))
        s.update(satirlar=yeni, cari=o.get("cari", s["cari"]), pb=o.get("paraBirimi", s["pb"]), tarih=o.get("tarih", s["tarih"]))
        return []

    def o_siparis_sil(self, o):
        if self.yasayan(o["siparis"], ("Fatura", "Taslak")):
            return ["yasayan_fatura"]
        self.sip[o["siparis"]]["silindi"] = True
        return []

    def o_siparis_geri_yukle(self, o):
        s = self.sip[o["siparis"]]
        if s["teklif"] and self.teklif_siparisi(s["teklif"], o["siparis"]):
            return ["baska_siparis_yasiyor"]
        if s["teklif"] and (self.teklif[s["teklif"]]["silindi"] or self.teklif[s["teklif"]]["ret"]):
            self.bilinmiyor("teklifi silinmiş / reddedilmiş siparişin geri yüklenmesi")
        s["silindi"] = False
        return []

    def o_kalani_kapat(self, o):
        if self.siparis_durumu(o["siparis"]) not in ("Açık", "Kısmen Faturalandı"):
            return ["durum_uygun_degil"]
        self.sip[o["siparis"]]["kapali"] = True
        return []

    def o_yeniden_ac(self, o):
        if self.siparis_durumu(o["siparis"]) not in ("Kapatıldı", "İptal Edildi"):
            return ["durum_uygun_degil"]
        self.sip[o["siparis"]]["kapali"] = False
        return []

    def fatura_ekle(self, o, s, cari, satirlar, toplam, vade=None):
        durum = "Taslak" if o.get("tur") == "taslak" else "Fatura"
        f = {"siparis": s, "cari": cari, "tarih": o["tarih"], "satirlar": satirlar, "toplam": toplam, "pesin": kurus(o.get("pesin") or "0"),
             "taksit": o.get("taksit"), "vade": vade, "durum": durum, "dusen": 0, "taksitler": []}
        f["avansDus"] = o["onceAvansiDus"] if o.get("onceAvansiDus") is not None else s is not None
        n = []
        if s:
            if self.sip[s]["silindi"]:
                n.append("siparis_silinmis")
            if self.sip[s]["kapali"]:
                n.append("siparis_kapali")
            if not o.get("onay") and self.fazla(s, f, durum):
                n.append("fazla_onayi")
        if n:
            return n
        f["sira"] = self.sira()
        self.fat[o["ad"]] = f
        self.karti_kur(o["ad"])
        return []

    def o_fatura_yaz(self, o):
        s = o.get("siparis")
        karisik = ["karisik_siparis"] if self.karisik(s, o["satirlar"]) else []
        cari = self.sip[s]["cari"] if s else o["cari"]
        if karisik:
            deneme = copy.deepcopy(self)
            alt = dict(o, satirlar=[r for r in o["satirlar"] if r.get("siparis") in (None, s)])
            return karisik + deneme.o_fatura_yaz(alt)
        return self.fatura_ekle(o, s, cari, self.satirlari_al(s, o["satirlar"]), kurus(o["toplam"]), o.get("vade"))

    def o_taslagi_kaydet(self, o):
        f, n = self.fat[o["fatura"]], []
        if self.bagli(f):
            if self.sip[f["siparis"]]["kapali"]:
                n.append("siparis_kapali")
            if not o.get("onay") and self.fazla(f["siparis"], f, "Fatura", o["fatura"]):
                n.append("fazla_onayi")
        if n:
            return n
        f["durum"] = "Fatura"
        self.karti_kur(o["fatura"])
        return []

    def o_fatura_duzenle(self, o):
        ad = o["fatura"]
        f, n = self.fat[ad], []
        s = f["siparis"]
        if self.bagli(f) and o.get("cari", f["cari"]) != f["cari"]:
            n.append("cari_degistirilemez")
        yeni = dict(f)
        if "satirlar" in o:
            if self.karisik(s, o["satirlar"]):
                n.append("karisik_siparis")
            yeni["satirlar"] = self.satirlari_al(s, [r for r in o["satirlar"] if r.get("siparis") in (None, s)])
        if s and not o.get("onay"):
            if f["durum"] == "Fatura":
                eski, t = self.satir_toplami(f), self.satir_toplami(yeni)
                if self.fazla(s, yeni, "Fatura", ad, {k for k in t if t[k] > eski.get(k, 0)}):
                    n.append("fazla_onayi")
            elif self.fazla(s, yeni, "Taslak", ad):
                n.append("fazla_onayi")
        if s and f["durum"] == "Taslak" and self.sip[s]["kapali"]:
            self.bilinmiyor("kapalı siparişin taslağı düzenlendi")
        if n:
            return n
        for a, cevir in (("tarih", str), ("cari", str), ("toplam", kurus), ("pesin", lambda x: kurus(x or "0")), ("taksit", lambda x: x),
                         ("onceAvansiDus", bool), ("vade", lambda x: x)):
            if a in o:
                yeni["avansDus" if a == "onceAvansiDus" else a] = cevir(o[a])
        imza = lambda x: (x["toplam"], x["pesin"], json.dumps(x["taksit"], sort_keys=True), bool(x["taksit"]) and x["avansDus"])
        degisti = imza(yeni) != imza(f)
        if not degisti and f["taksit"] and (yeni["tarih"], yeni["cari"]) != (f["tarih"], f["cari"]):
            self.bilinmiyor("taksitli faturanın yalnız tarihi / carisi değişti")
        self.fat[ad] = yeni
        if degisti:
            self.karti_kur(ad)
        return []

    def o_fatura_iptal(self, o):
        f = self.fat[o["fatura"]]
        if f["durum"] == "İptal":
            return ["zaten_iptal"]
        f["durum"] = "İptal"
        return []

    def o_fatura_sil(self, o):
        f = self.fat[o["fatura"]]
        f["onceki"], f["durum"] = f["durum"], "Silindi"
        return []

    def o_fatura_geri_yukle(self, o):
        f, n = self.fat[o["fatura"]], []
        s, d = f["siparis"], f["onceki"]
        if self.bagli(f):
            if self.sip[s]["silindi"]:
                n.append("siparis_silinmis")
            if d == "Taslak":
                self.bilinmiyor("silinmiş taslağın geri yüklenmesi")
            if self.sip[s]["cari"] != f["cari"]:
                self.bilinmiyor("faturası silikken siparişin carisi değişti")
            if d != "İptal" and not o.get("onay") and self.fazla(s, f, d, o["fatura"]):
                n.append("fazla_onayi")
        if not n:
            f["durum"] = d
        return n

    def o_fatura_kopyala(self, o):
        k = self.fat[o["fatura"]]
        tasir = k["durum"] == "İptal" and self.bagli(k)
        if tasir and o.get("yol") == "tekrar":
            self.bilinmiyor("iptal edilmiş faturanın tekrarı")
            tasir = False
        satirlar = [dict(r, bag=r["bag"] if tasir else None) for r in k["satirlar"]]
        return self.fatura_ekle(o, k["siparis"] if tasir else None, k["cari"], satirlar, k["toplam"])

    def o_iade(self, o):
        self.iade[o["ad"]] = {"fatura": o["fatura"], "iptal": False}
        self.iadeli.add(self.fat[o["fatura"]]["cari"])
        return []

    def o_iade_iptal(self, o):
        if self.iade[o["iade"]]["iptal"]:
            return ["zaten_iptal"]
        self.iade[o["iade"]]["iptal"] = True
        return []

    def o_tahsilat(self, o):
        self.para[o["ad"]] = {"cari": o["cari"], "tarih": o["tarih"], "tutar": kurus(o["tutar"]), "silindi": False}
        return []

    def degistir(self, k, o):
        for a in ("tarih", "tutar", "vade"):
            if a in o:
                k[a] = kurus(o[a]) if a == "tutar" else o[a]
        return []

    def o_tahsilat_degistir(self, o):
        return self.degistir(self.para[o["tahsilat"]], o)

    def o_tahsilat_sil(self, o):
        self.para[o["tahsilat"]]["silindi"] = True
        return []

    def o_borc(self, o):
        self.borc[o["ad"]] = {"cari": o["cari"], "tarih": o["tarih"], "tutar": kurus(o["tutar"]), "vade": o.get("vade"), "sira": self.sira(), "silindi": False}
        return []

    def o_borc_degistir(self, o):
        return self.degistir(self.borc[o["borc"]], o)

    def o_borc_sil(self, o):
        self.borc[o["borc"]]["silindi"] = True
        return []

    def o_taksit_karti(self, o):
        self.kart[o["ad"]] = {"cari": o["cari"], "tarih": o["tarih"], "sira": self.sira(), "taksitler": bol(kurus(o["tutar"]), o["taksit"])}
        return []

    def o_yil_sonu_devri(self, o):
        return []

    def o_yenileme_baslat(self, o):
        self.yenileme = True
        return []

    def o_yenileme_bitir(self, o):
        self.yenileme = False
        return []

    # ---- çalıştırma ----------------------------------------------------------
    def yenileme_engeli(self, o):
        if not self.yenileme:
            return False
        if o["olay"] in TEKLIF_SIPARIS:
            return True
        if o["olay"] == "fatura_yaz":
            return o.get("siparis") is not None
        if o["olay"] in ("taslagi_kaydet", "fatura_geri_yukle", "fatura_kopyala"):
            f = self.fat[o["fatura"]]
            return self.bagli(f) and (o["olay"] != "fatura_kopyala" or f["durum"] == "İptal")
        return False

    def uygula(self, o):
        self.bugun = o.get("bugun") or self.bugun
        self.belirsiz = []
        is_ = getattr(self, "o_" + o["olay"])
        if self.yenileme_engeli(o):
            deneme = copy.deepcopy(self)
            deneme.belirsiz = []
            return "red", ["yenileme"] + getattr(deneme, "o_" + o["olay"])(o)
        n = is_(o)
        return ("red", n) if n else ("kabul", [])

    def durum(self):
        if self.yenileme:
            return {"sus": "yenileme"}
        d = {"teklifler": {k: {"durum": self.teklif_durumu(k), "no": t["no"]} for k, t in self.teklif.items()},
             "siparisler": {}, "sipariste": {}, "faturalar": {}, "digerBorclar": {}, "cariler": {}}
        for ad, s in self.sip.items():
            satir = {}
            for k, r in s["satirlar"].items():
                f = self.say(ad, k, "Fatura")
                kal = max(0, r["miktar"] - f)
                satir[k] = {"miktar": yaz_m(r["miktar"]), "faturalanan": yaz_m(f), "taslakta": yaz_m(self.say(ad, k, "Taslak")), "kalan": yaz_m(kal)}
                if r["urun"] and kal and not s["kapali"] and not s["silindi"]:
                    d["sipariste"][r["urun"]] = d["sipariste"].get(r["urun"], 0) + kal
            d["siparisler"][ad] = {"durum": self.siparis_durumu(ad), "no": s["no"], "satirlar": satir}
        d["sipariste"] = {k: yaz_m(v) for k, v in d["sipariste"].items()}
        dag = {c: self.dagit(c) for c in self.cari}
        self.esit = {c: v[2] for c, v in dag.items() if v[2]}
        for ad, f in self.fat.items():
            x = {"durum": f["durum"], "siparis": f["siparis"] if self.bagli(f) else None}
            if f["durum"] == "Fatura":
                kalan, esit = dag[f["cari"]][0], dag[f["cari"]][2]
                al = lambda i: None if ("F", ad, i) in esit else yaz_t(kalan[("F", ad, i)])
                if f["taksit"] is None:
                    x["kalan"] = al("kalan")
                else:
                    x.update(dusenAvans=yaz_t(f["dusen"]), taksitlenecek=yaz_t(f["toplam"] - f["pesin"] - f["dusen"]), dusenKisimKalan=al("dusen"),
                             taksitler=[{"vade": t["vade"], "tutar": yaz_t(t["tutar"]), "kalan": al(i)} for i, t in enumerate(f["taksitler"])])
            d["faturalar"][ad] = x
        for ad, b in self.borc.items():
            if not b["silindi"]:
                v = dag[b["cari"]]
                d["digerBorclar"][ad] = {"kalan": None if ("B", ad, "kalan") in v[2] else yaz_t(v[0][("B", ad, "kalan")])}
        for ad, k in self.kart.items():
            v = dag[k["cari"]]
            d["digerBorclar"][ad] = {"taksitler": [{"vade": t["vade"], "tutar": yaz_t(t["tutar"]),
                                                    "kalan": None if ("K", ad, i) in v[2] else yaz_t(v[0][("K", ad, i)])} for i, t in enumerate(k["taksitler"])]}
        for c in self.cari:
            borc = sum(b[4] for b in self.borc_parcalari(c)) - sum(p["tutar"] for p in self.para.values() if p["cari"] == c and not p["silindi"])
            d["cariler"][c] = {"borc": yaz_t(borc), "avans": yaz_t(dag[c][1])}
        return d


def yurut(olaylar):
    m = Ikinci()
    for i, o in enumerate(olaylar, 1):
        sonuc, neden = m.uygula(o)
        yield {"sira": i, "olay": o["olay"], "sonuc": sonuc, "nedenler": neden, "belirsiz": list(m.belirsiz), "iadeli": sorted(m.iadeli), "durum": m.durum()}


if __name__ == "__main__":
    with open(sys.argv[1], encoding="utf-8") as d:
        json.dump(list(yurut(json.load(d)["olaylar"])), sys.stdout, ensure_ascii=False, indent=1)
