#!/usr/bin/env python3
"""Teklif / sipariş kâhininin İKİNCİ modeli (2.5.8, ikinci göz).

Yalnız T2-teklif-kahin-girdi.md (kural) ve OLAYLAR.md (olay biçimi) okunarak yazıldı; ilk hâli model.py açılmadan önce commit edildi.
31.12.2026: girdinin 8. bölümü (N1–N24) işlendi. Hesap yolları model.py'ninkinden ayrı tutuldu: para tek tek kese kese yürür (gün gün değil), numara
denetimi belge araya konup bütün dizi okunarak yapılır, nedenler "istek uygulansaydı hangi kural çiğnenirdi" sorusuyla toplanır.
Metnin söylemediği yerde en düz okumayı uygular ve olaya "belirsiz" etiketi koyar; karşılaştırma bu etiketi ayrı sayar.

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
    """N16: ayın günü korunur; o gün yoksa ayın son günü, sonraki ayda yine asıl gün."""
    y, a, g = map(int, gun.split("-"))
    n = y * 12 + a - 1 + ay
    y, a = n // 12, n % 12 + 1
    uzun = 29 if a == 2 and (y % 4 == 0 and y % 100 != 0 or y % 400 == 0) else 28 if a == 2 else 30 if a in (4, 6, 9, 11) else 31
    return f"{y:04d}-{a:02d}-{g if g <= uzun else uzun:02d}"


def bol(tutar, plan):
    if tutar <= 0:
        return []
    n = int(plan["adet"])
    esit = tutar // n  # N15: kuruşun altı atılır, fark son taksitte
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
        self.kesim = None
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
            n = self.say(s, satir, "Fatura", haric) + m
            if durum == "Taslak":
                n += self.say(s, satir, "Taslak", haric)
            if n > self.sip[s]["satirlar"][satir]["miktar"]:
                return True
        return False

    # ---- para -----------------------------------------------------------
    def borc_belgeleri(self, cari, haric=None):
        """Yaşayan her borç belgesi: (yazılış sırası, belge günü, [(vade, tutar, anahtar)…]); parçalar belgenin kendi ödenme sırasında (N19)."""
        b = [(k["sira"], k["tarih"], [(k["vade"] or k["tarih"], k["tutar"], ("B", ad, "kalan"))]) for ad, k in self.borc.items() if k["cari"] == cari and not k["silindi"]]
        b += [(k["sira"], k["tarih"], [(t["vade"], t["tutar"], ("K", ad, i)) for i, t in enumerate(k["taksitler"])]) for ad, k in self.kart.items() if k["cari"] == cari]
        for ad, f in self.fat.items():
            if f["cari"] != cari or f["durum"] != "Fatura" or ad == haric:
                continue
            if f["taksit"] is None:
                b.append((f["sira"], f["tarih"], [(f["vade"] or f["tarih"], f["toplam"] - f["pesin"], ("F", ad, "kalan"))]))
            else:
                b.append((f["sira"], f["tarih"], [(f["tarih"], f["dusen"], ("F", ad, "dusen"))] + [(t["vade"], t["tutar"], ("F", ad, i)) for i, t in enumerate(f["taksitler"])]))
        return b

    def borc_parcalari(self, cari, haric=None):
        return [(v, gun, sira, i, t, anahtar) for sira, gun, parcalar in self.borc_belgeleri(cari, haric) for i, (v, t, anahtar) in enumerate(parcalar)]

    def dagit(self, cari, son=None, haric=None, ek=None):
        """Zaman çizgisi: aynı günde önce belgeler (yazılış sırasıyla), sonra paralar.
        Belge doğunca bekleyen keseden kendi parçalarının sırasıyla öder (N21); para gelince açık parçalardan vadesi, belge günü, yazılışı en önde olanı kapatır (N20)."""
        belgeler = self.borc_belgeleri(cari, haric) + ([ek] if ek else [])
        cizgi = sorted([(gun, 0, sira, i) for i, (sira, gun, _) in enumerate(belgeler)]
                       + [(p["tarih"], 1, 0, k) for k, p in self.para.items() if p["cari"] == cari and not p["silindi"]], key=lambda z: z[:3])
        kalan, kese, acik = {a: t for _, _, pp in belgeler for _, t, a in pp}, 0, {}
        for gun, para_mi, _, kim in cizgi:
            if son and gun > son:
                break
            if not para_mi:
                sira, _, parcalar = belgeler[kim]
                for i, (v, t, a) in enumerate(parcalar):
                    al = min(kese, t)
                    kese, kalan[a] = kese - al, t - al
                    if kalan[a]:
                        acik[a] = (v, gun, sira, i)
                continue
            gelen = self.para[kim]["tutar"]
            while gelen and acik:
                a = min(acik, key=acik.get)
                al = min(gelen, kalan[a])
                gelen, kalan[a] = gelen - al, kalan[a] - al
                if not kalan[a]:
                    del acik[a]
            kese += gelen
        return kalan, kese

    def karti_kur(self, ad):
        f = self.fat[ad]
        f["dusen"], f["taksitler"] = 0, []
        if f["taksit"] is None or f["durum"] != "Fatura":
            return
        net = f["toplam"] - f["pesin"]
        if f["avansDus"]:
            kalan, _ = self.dagit(f["cari"], son=f["tarih"], haric=ad, ek=(f["sira"], f["tarih"], [(f["tarih"], net, "tek")]))
            f["dusen"] = net - kalan["tek"]
        f["taksitler"] = bol(net - f["dusen"], f["taksit"])

    # ---- kaydedilmiş faturanın tarih kuralları (N9, N12, N13) ----------------
    def gecmis(self, *tarihler):
        return ["kapanmis_yil"] if self.kesim and not self.yenileme and min(tarihler) <= self.kesim else []

    def sira_bozuk(self, tarih, no=None):
        """Belge kendi numarasıyla (yenisi en sona) diziye konur; tarihler azalmadan gidiyor mu?"""
        yil = int(tarih[:4])
        if no and no[0] != yil:
            return True
        dizi = {f["no"][1]: f["tarih"] for f in self.fat.values() if f.get("no") and f["durum"] != "Silindi" and f["no"][0] == yil}
        dizi[no[1] if no else 10 ** 9] = tarih
        t = [dizi[k] for k in sorted(dizi)]
        return t != sorted(t)

    def tarih_engeli(self, f, no=None):
        n = ["numara_tarih_sirasi"] if self.sira_bozuk(f["tarih"], no) else []
        vade = f["taksit"]["ilkVade"] if f["taksit"] else f["vade"]
        return n + (["vade_once"] if vade and vade < f["tarih"] else [])

    def fatura_oldu(self, f):
        """Taslak ya da yeni belge kaydedildi: numara ve yazılış sırası şimdi (N12, N22)."""
        n = self.no_ver("F", f["tarih"])
        f["no"], f["sira"], f["durum"] = (n["yil"], n["sira"]), self.sira(), "Fatura"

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

    @staticmethod
    def suresi_ters(tarih, gecerlilik):
        return ["gecerlilik_once"] if gecerlilik and gecerlilik < tarih else []

    def o_teklif_yaz(self, o):
        if self.suresi_ters(o["tarih"], o.get("gecerlilik")):
            return ["gecerlilik_once"]
        self.teklif[o["ad"]] = {"cari": o.get("cari"), "tarih": o["tarih"], "gecerlilik": o.get("gecerlilik"), "satirlar": self.satir_sozlugu(o["satirlar"]),
                                "no": self.no_ver("T", o["tarih"]), "ret": False, "kabul": False, "silindi": False}
        return []

    def teklif_engeli(self, ad, ret=True):
        n = ["siparise_donmus"] if self.teklif_siparisi(ad) else []
        return n + (["reddedilmis_teklif"] if ret and self.teklif[ad]["ret"] else [])

    def o_teklif_duzenle(self, o):
        t = self.teklif[o["teklif"]]
        yeni = dict(t, **{a: o[a] for a in ("tarih", "gecerlilik", "cari") if a in o})
        if "satirlar" in o:
            yeni["satirlar"] = self.satir_sozlugu(o["satirlar"])
        n = self.teklif_engeli(o["teklif"]) + self.suresi_ters(yeni["tarih"], yeni["gecerlilik"])
        if not n:
            self.teklif[o["teklif"]] = yeni
        return n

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
        t, n = self.teklif[o["teklif"]], self.teklif_engeli(o["teklif"])
        if t["gecerlilik"] and t["gecerlilik"] < self.bugun and not o.get("onay"):  # N1, N3
            n.append("sure_onayi")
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
        if o.get("cari") is None:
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
            elif yeni[k]["miktar"] < min(f, r["miktar"]):  # N6: azaltılmış VE faturalananın altında
                n.append("faturalananin_altinda")
            if k in yeni and (f or t) and any(yeni[k][a] != r[a] for a in ("urun", "birim")):
                n.append("faturali_satir_urunu")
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

    def yaz_engeli(self, s, f, durum, onay, haric=None):
        """Siparişe bağlı yeni belge / taslağın kaydı: sipariş uygun mu, fazla mı?"""
        n = (["siparis_silinmis"] if self.sip[s]["silindi"] else []) + (["siparis_kapali"] if self.sip[s]["kapali"] else [])
        return n + (["fazla_onayi"] if not onay and self.fazla(s, f, durum, haric) else [])

    def fatura_ekle(self, o, s, cari, satirlar, toplam, vade=None, n=()):
        durum = "Taslak" if o.get("tur") == "taslak" else "Fatura"
        f = {"siparis": s, "cari": cari, "tarih": o["tarih"], "satirlar": satirlar, "toplam": toplam, "pesin": kurus(o.get("pesin") or "0"),
             "taksit": o.get("taksit"), "vade": vade, "durum": durum, "dusen": 0, "taksitler": [], "no": None, "sira": None}
        f["avansDus"] = o["onceAvansiDus"] if o.get("onceAvansiDus") is not None else s is not None
        n = list(n) + self.gecmis(o["tarih"])
        if s:
            n += self.yaz_engeli(s, f, durum, o.get("onay"))
        if durum == "Fatura":
            n += self.tarih_engeli(f)
        if n:
            return n
        self.fat[o["ad"]] = f
        if durum == "Fatura":
            self.fatura_oldu(f)
            self.karti_kur(o["ad"])
        return []

    def o_fatura_yaz(self, o):
        s, n = o.get("siparis"), []
        if self.karisik(s, o["satirlar"]):
            n.append("karisik_siparis")
        cari = self.sip[s]["cari"] if s else o["cari"]
        if o.get("cari", cari) != cari:
            n.append("cari_degistirilemez")
        satirlar = self.satirlari_al(s, [r for r in o["satirlar"] if r.get("siparis") in (None, s)])
        return self.fatura_ekle(o, s, cari, satirlar, kurus(o["toplam"]), o.get("vade"), n)

    def o_taslagi_kaydet(self, o):
        ad = o["fatura"]
        f = self.fat[ad]
        n = self.gecmis(f["tarih"]) + self.tarih_engeli(f)
        if self.bagli(f):
            n += self.yaz_engeli(f["siparis"], f, "Fatura", o.get("onay"), ad)
        if not n:
            self.fatura_oldu(f)
            self.karti_kur(ad)
        return n

    def iade_yasiyor(self, ad):
        return ["iade_var"] if any(i["fatura"] == ad and not i["iptal"] for i in self.iade.values()) else []

    def o_fatura_duzenle(self, o):
        ad = o["fatura"]
        f = self.fat[ad]
        s, kayitli = f["siparis"], f["durum"] == "Fatura"
        n = self.gecmis(f["tarih"], o.get("tarih", f["tarih"]))
        if f["durum"] == "İptal":
            return n + ["iptal_edilmis"]
        n += self.iade_yasiyor(ad)
        if self.bagli(f):
            if o.get("cari", f["cari"]) != f["cari"]:
                n.append("cari_degistirilemez")
            if not kayitli and self.sip[s]["kapali"]:
                n.append("siparis_kapali")
        yeni = dict(f)
        for a, cevir in (("tarih", str), ("cari", str), ("toplam", kurus), ("pesin", lambda x: kurus(x or "0")), ("taksit", lambda x: x),
                         ("onceAvansiDus", bool), ("vade", lambda x: x)):
            if a in o:
                yeni["avansDus" if a == "onceAvansiDus" else a] = cevir(o[a])
        if "satirlar" in o:
            if self.karisik(s, o["satirlar"]):
                n.append("karisik_siparis")
            yeni["satirlar"] = self.satirlari_al(s, [r for r in o["satirlar"] if r.get("siparis") in (None, s)])
        if s and not o.get("onay"):
            eski, t = self.satir_toplami(f), self.satir_toplami(yeni)
            if self.fazla(s, yeni, f["durum"], ad, {k for k in t if t[k] > eski.get(k, 0)} if kayitli else None):
                n.append("fazla_onayi")
        if yeni["taksit"] and not f["taksit"]:  # N17: sonradan taksitlenen, ilk kayıttaki gibi
            if "onceAvansiDus" not in o:
                yeni["avansDus"] = s is not None
                if s and not self.bagli(f):
                    self.bilinmiyor("siparişten bütünüyle kopmuş faturada seçimin geliş hâli")
            if kayitli and self.dagit(f["cari"])[0][("F", ad, "kalan")] != f["toplam"] - f["pesin"]:
                n.append("odeme_sayilmis")
        if kayitli:
            n += self.tarih_engeli(yeni, f["no"])
        if n:
            return n
        imza = lambda x: (x["cari"], x["toplam"], x["pesin"], json.dumps(x["taksit"], sort_keys=True), bool(x["taksit"]) and x["avansDus"])
        if kayitli and yeni["cari"] != f["cari"]:
            yeni["sira"] = self.sira()  # N22: yeni caride sona girer
        self.fat[ad] = yeni
        if imza(yeni) != imza(f):  # N18: yalnız tarihi değişende kart aynen
            self.karti_kur(ad)
        return []

    def o_fatura_iptal(self, o):
        f = self.fat[o["fatura"]]
        n = self.gecmis(f["tarih"]) + self.iade_yasiyor(o["fatura"]) + {"İptal": ["zaten_iptal"], "Taslak": ["taslak_iptal"]}.get(f["durum"], [])
        if not n:
            f["durum"] = "İptal"
        return n

    def o_fatura_sil(self, o):
        f = self.fat[o["fatura"]]
        n = self.gecmis(f["tarih"]) + self.iade_yasiyor(o["fatura"]) + (["iptal_edilmis"] if f["durum"] == "İptal" else [])
        if not n:
            f["onceki"], f["durum"] = f["durum"], "Silindi"
        return n

    def kopar(self, f):
        """N5, N11: siparişte karşılığı (aynı ürün, aynı birim) kalmayan satırlar bağsız döner."""
        sr = self.sip[f["siparis"]]["satirlar"]
        return [dict(r, bag=r["bag"] if r["bag"] in sr and all(sr[r["bag"]][a] == r[a] for a in ("urun", "birim")) else None) for r in f["satirlar"]]

    def o_fatura_geri_yukle(self, o):
        f = self.fat[o["fatura"]]
        s, d, n, satirlar = f["siparis"], f["onceki"], self.gecmis(f["tarih"]), f["satirlar"]
        if d == "Fatura" and self.sira_bozuk(f["tarih"], f["no"]):
            n.append("numara_tarih_sirasi")
        if self.bagli(f):
            if self.sip[s]["silindi"]:
                n.append("siparis_silinmis")
            if self.sip[s]["cari"] != f["cari"]:
                self.bilinmiyor("faturası silikken siparişin carisi değişti")
            satirlar = self.kopar(f)
            if not o.get("onay") and self.fazla(s, dict(f, satirlar=satirlar), d, o["fatura"]):
                n.append("fazla_onayi")
        if not n:
            f["durum"], f["satirlar"] = d, satirlar
        return n

    def o_fatura_kopyala(self, o):
        k = self.fat[o["fatura"]]
        n, s = [], None
        satirlar = [dict(r, bag=None) for r in k["satirlar"]]
        if k["durum"] == "İptal":
            if o.get("yol") == "tekrar":
                n.append("iptal_edilmis")
            elif self.bagli(k) and not self.sip[k["siparis"]]["silindi"] and self.sip[k["siparis"]]["cari"] == k["cari"]:
                satirlar = self.kopar(k)
                s = k["siparis"] if any(r["bag"] for r in satirlar) else None
        return self.fatura_ekle(o, s, k["cari"], satirlar, k["toplam"], None, n)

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
        n = self.gecmis(o["tarih"])
        if not n:
            self.para[o["ad"]] = {"cari": o["cari"], "tarih": o["tarih"], "tutar": kurus(o["tutar"]), "silindi": False, "vade": None}
        return n

    def degistir(self, kutu, ad, o):
        yeni = dict(kutu[ad])
        for a in ("tarih", "tutar", "vade"):
            if a in o:
                yeni[a] = kurus(o[a]) if a == "tutar" else o[a]
        n = self.gecmis(kutu[ad]["tarih"], yeni["tarih"]) + (["vade_once"] if yeni["vade"] and yeni["vade"] < yeni["tarih"] else [])
        if not n:
            kutu[ad] = yeni
        return n

    def yok_et(self, k):
        n = self.gecmis(k["tarih"])
        k["silindi"] = k["silindi"] or not n
        return n

    def o_tahsilat_degistir(self, o):
        return self.degistir(self.para, o["tahsilat"], o)

    def o_tahsilat_sil(self, o):
        return self.yok_et(self.para[o["tahsilat"]])

    def o_borc(self, o):
        n = self.gecmis(o["tarih"]) + (["vade_once"] if o.get("vade") and o["vade"] < o["tarih"] else [])
        if not n:
            self.borc[o["ad"]] = {"cari": o["cari"], "tarih": o["tarih"], "tutar": kurus(o["tutar"]), "vade": o.get("vade"), "sira": self.sira(), "silindi": False}
        return n

    def o_borc_degistir(self, o):
        return self.degistir(self.borc, o["borc"], o)

    def o_borc_sil(self, o):
        return self.yok_et(self.borc[o["borc"]])

    def o_taksit_karti(self, o):
        n = self.gecmis(o["tarih"])
        if not n:
            self.kart[o["ad"]] = {"cari": o["cari"], "tarih": o["tarih"], "sira": self.sira(), "taksitler": bol(kurus(o["tutar"]), o["taksit"])}
        return n

    def o_yil_sonu_devri(self, o):
        if any(f["durum"] == "Taslak" and f["tarih"] <= o["kesim"] for f in self.fat.values()):
            return ["kesim_oncesi_taslak"]
        self.kesim = o["kesim"]
        return []

    def o_yenileme_baslat(self, o):
        self.yenileme = True
        return []

    def o_yenileme_bitir(self, o):
        self.yenileme = False
        return []

    # ---- çalıştırma ----------------------------------------------------------
    def kopya_bagli(self, o):
        k = self.fat[o["fatura"]]
        s = self.sip.get(k["siparis"])
        return bool(s) and self.bagli(k) and not s["silindi"] and s["cari"] == k["cari"] and any(r["bag"] for r in self.kopar(k))

    def yenileme_engeli(self, o):
        if not self.yenileme:
            return False
        if o["olay"] in TEKLIF_SIPARIS:
            return True
        if o["olay"] == "fatura_yaz":
            return o.get("siparis") is not None
        if o["olay"] == "taslagi_kaydet":
            return True
        if o["olay"] == "fatura_kopyala" and self.fat[o["fatura"]]["durum"] == "İptal" and o.get("yol") != "tekrar":
            return self.kopya_bagli(o)  # siparişe bağlanacak kopya, siparişten fatura yazmaktır
        return False

    def uygula(self, o):
        self.bugun = o.get("bugun") or self.bugun
        self.belirsiz = []
        is_ = getattr(self, "o_" + o["olay"])
        if self.yenileme_engeli(o):
            deneme = copy.deepcopy(self)
            deneme.belirsiz = []
            return "red", sorted({"yenileme", *getattr(deneme, "o_" + o["olay"])(o)})
        n = is_(o)
        return ("red", sorted(set(n))) if n else ("kabul", [])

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
        for ad, f in self.fat.items():
            x = {"durum": f["durum"], "siparis": f["siparis"] if self.bagli(f) else None}
            if f["durum"] == "Fatura":
                al = lambda i: yaz_t(dag[f["cari"]][0][("F", ad, i)])
                if f["taksit"] is None:
                    x["kalan"] = al("kalan")
                else:
                    x.update(dusenAvans=yaz_t(f["dusen"]), taksitlenecek=yaz_t(f["toplam"] - f["pesin"] - f["dusen"]), dusenKisimKalan=al("dusen"),
                             taksitler=[{"vade": t["vade"], "tutar": yaz_t(t["tutar"]), "kalan": al(i)} for i, t in enumerate(f["taksitler"])])
            d["faturalar"][ad] = x
        for ad, b in self.borc.items():
            if not b["silindi"]:
                v = dag[b["cari"]]
                d["digerBorclar"][ad] = {"kalan": yaz_t(v[0][("B", ad, "kalan")])}
        for ad, k in self.kart.items():
            v = dag[k["cari"]]
            d["digerBorclar"][ad] = {"taksitler": [{"vade": t["vade"], "tutar": yaz_t(t["tutar"]),
                                                    "kalan": yaz_t(v[0][("K", ad, i)])} for i, t in enumerate(k["taksitler"])]}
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
