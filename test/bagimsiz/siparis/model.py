#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Teklif ve Sipariş kâhini (2.5.8). Programın kodunu GÖRMEDEN, yalnız docs/devir/2.5.8-GOREVLER/T2-teklif-kahin-girdi.md'den yazıldı.

  python3 -I test/bagimsiz/siparis/model.py senaryo.json            # her olaydan sonra beklenen durum (JSON)
  python3 -I test/bagimsiz/siparis/model.py senaryo.json --son      # yalnız son durum
  python3 -I test/bagimsiz/siparis/model.py senaryo.json --denetle  # senaryodaki elle "bekle" değerleriyle karşılaştır

Olayların ve çıktının biçimi: OLAYLAR.md. Kural dizini ve SORU listesi: KARARLAR.md ("K3.1" gibi etiketler oradaki satırlardır).
Miktar binde bir, tutar kuruş tam sayısıyla yürür; ondalık sayı (float) kullanılmaz.
"""
import copy
import json
import sys
from datetime import date
from decimal import Decimal


class SenaryoHatasi(Exception):
    """Olay listesi kendi içinde bozuk (bilinmeyen ad, eksik alan). Programla ilgisi yok; koşu geçersizdir."""


class Red(Exception):
    def __init__(self, *nedenler):
        super().__init__(",".join(nedenler))
        self.nedenler = list(nedenler)


class Sus(Exception):
    """Girdi bu durumu söylemiyor: model susar, dokunulan belgeler o andan sonra karşılaştırılmaz."""


class IkiYolAyrildi(Exception):
    pass


# ---------------------------------------------------------------- sayılar

def _tam(deger, carpan):
    s = Decimal(str(deger)) * carpan
    if s != s.to_integral_value():
        raise SenaryoHatasi("fazla ondalık: %s" % deger)
    return int(s)


def miktar(deger):
    return _tam(deger, 1000)


def kurus(deger):
    return _tam(deger, 100)


def miktar_yaz(m):
    s = "%d.%03d" % (m // 1000, m % 1000)
    return s.rstrip("0").rstrip(".")


def tutar_yaz(k):
    return "%s%d.%02d" % ("-" if k < 0 else "", abs(k) // 100, abs(k) % 100)


def gun(metin):
    return date.fromisoformat(metin)


def ay_ekle(g, ay):
    n = g.year * 12 + g.month - 1 + ay
    return date(n // 12, n % 12 + 1, g.day)


# ---------------------------------------------------------------- para: tek yükümlülük sırası (K7.2)

def dagit(borclar, tahsilatlar, son_gun=None):
    """borclar: [(anahtar, belge günü, vade, tutar)] · tahsilatlar: [(gün, tutar)] → ({anahtar: kalan}, avans, belirsiz anahtarlar).

    Gün gün yürür: o günün borçları önce doğar, sonra elde bekleyen avans + o günün parası açık borçlara vade → belge günü sırasıyla gider.
    Vadesi de belge günü de aynı olan borçların kendi arasındaki sırası girdide yok: böyle bir küme yarım kapanmışsa üyeleri belirsizdir.
    """
    kume = {}
    for anahtar, belge, vade, tutar in borclar:
        if tutar > 0:
            kume.setdefault((vade, belge), []).append((anahtar, tutar))
    kalan = {k: sum(t for _, t in u) for k, u in kume.items()}
    gunler = sorted({k[1] for k in kume} | {g for g, _ in tahsilatlar})
    avans = 0
    acik = []
    for g in gunler:
        if son_gun is not None and g > son_gun:
            break
        acik += [k for k in kume if k[1] == g]
        acik.sort()
        avans += sum(t for tg, t in tahsilatlar if tg == g)
        for k in acik:
            d = min(avans, kalan[k])
            kalan[k] -= d
            avans -= d
    sonuc, belirsiz = {}, set()
    for k, uyeler in kume.items():
        tam = sum(t for _, t in uyeler)
        if len(uyeler) == 1:
            sonuc[uyeler[0][0]] = kalan[k]
        else:
            for a, t in uyeler:
                sonuc[a] = 0 if kalan[k] == 0 else t
                if 0 < kalan[k] < tam:
                    belirsiz.add(a)
    return sonuc, avans, belirsiz


def bol(tutar, adet):
    """K7.8: son dışındakiler eşit, fark sonda. Dönen ikinci değer: 'eşit' payın aşağı mı en yakına mı yuvarlandığı sonucu değiştiriyor mu (SORU 9)."""
    pay = tutar // adet
    return [pay] * (adet - 1) + [tutar - pay * (adet - 1)], 2 * (tutar % adet) >= adet


# ---------------------------------------------------------------- model

class Model:
    def __init__(self, iki_yol=True):
        self.iki_yol = iki_yol
        self.bugun = None
        self.cariler = {}
        self.teklifler = {}
        self.siparisler = {}
        self.faturalar = {}
        self.iadeler = {}
        self.borclar = {}
        self.tahsilatlar = {}
        self.sayac = {}          # (tür, yıl) → son verilen sıra
        self.sayac_sus = set()
        self.birikim = {}        # (sipariş, satır) → [faturalanan, taslakta]; birinci yol: olaydan biriktirme
        self.susan = {}          # (tür, ad) → neden
        self.susan_urun = {}
        self.kesim = None
        self.yenileme = False

    # ------------------------------ ortak

    def _al(self, tur, ad):
        if (tur, ad) in self.susan:
            raise Sus(self.susan[(tur, ad)])
        kutu = {"teklif": self.teklifler, "siparis": self.siparisler, "fatura": self.faturalar, "borc": self.borclar, "tahsilat": self.tahsilatlar,
                "iade": self.iadeler}[tur]
        if ad not in kutu:
            raise SenaryoHatasi("bilinmeyen %s: %s" % (tur, ad))
        return kutu[ad]

    def _diri(self, tur, ad):
        b = self._al(tur, ad)
        if b.get("silindi"):
            raise SenaryoHatasi("silinmiş %s: %s" % (tur, ad))
        return b

    def _yeni_ad(self, ad):
        for kutu in (self.teklifler, self.siparisler, self.faturalar, self.borclar, self.tahsilatlar, self.iadeler):
            if ad in kutu:
                raise SenaryoHatasi("ad kullanılmış: %s" % ad)
        return ad

    def _numara(self, tur, tarih):
        anahtar = (tur, tarih.year)
        self.sayac[anahtar] = self.sayac.get(anahtar, 0) + 1
        return {"yil": tarih.year, "sira": None if anahtar in self.sayac_sus else self.sayac[anahtar]}

    def _cari_var(self, ad):
        if ad not in self.cariler:
            raise SenaryoHatasi("bilinmeyen cari: %s" % ad)

    @staticmethod
    def _belge_satirlari(satirlar):
        sonuc = {}
        for s in satirlar:
            m = miktar(s["miktar"])
            if s["satir"] in sonuc:
                raise SenaryoHatasi("aynı satır adı iki kez: %s" % s["satir"])
            if m <= 0:
                raise Sus("miktarı sıfır olan sipariş / teklif satırı")
            sonuc[s["satir"]] = {"urun": s.get("urun"), "birim": s.get("birim", "Adet"), "miktar": m, "fiyat": s.get("birimFiyat")}
        if not sonuc:
            raise Sus("satırsız belge")
        return sonuc

    # ------------------------------ bağ sayımı (iki yol)

    def _birik(self, f, isaret):
        """Birinci yol: faturanın bağlı miktarlarını olay anında ekler / çıkarır."""
        if f["durum"] not in ("fatura", "taslak") or f["silindi"] or not f["siparis"]:
            return
        yer = 0 if f["durum"] == "fatura" else 1
        for satir, m in f["bag"].items():
            self.birikim.setdefault((f["siparis"], satir), [0, 0])[yer] += isaret * m

    def _say(self, siparis, satir, haric=None):
        """İkinci yol: yaşayan belgeleri baştan sayar → (faturalanan, taslakta)."""
        fat = tas = 0
        for ad, f in self.faturalar.items():
            if ad == haric or f["siparis"] != siparis or f["silindi"]:
                continue
            m = f["bag"].get(satir, 0)
            if f["durum"] == "fatura":
                fat += m
            elif f["durum"] == "taslak":
                tas += m
        return fat, tas

    def _bagli_belgeler(self, siparis, durumlar=("fatura", "taslak")):
        return [f for f in self.faturalar.values() if f["siparis"] == siparis and not f["silindi"] and f["durum"] in durumlar and f["bag"]]

    def _fazla_mi(self, siparis, bag, durum, haric=None, eski_bag=None):
        """K3.9: onay sorusu gerekir mi. eski_bag verilmişse (kaydedilmiş faturanın düzenlenmesi) yalnız miktarı ARTAN satır denetlenir."""
        for satir, m in bag.items():
            if eski_bag is not None and m <= eski_bag.get(satir, 0):
                continue
            fat, tas = self._say(siparis, satir, haric)
            toplam = fat + m + (tas if durum == "taslak" else 0)
            if toplam > self.siparisler[siparis]["satirlar"][satir]["miktar"]:
                return True
        return False

    def siparis_durumu(self, ad):
        s = self.siparisler[ad]
        faturali = bool(self._bagli_belgeler(ad, ("fatura",)))
        if s["kapali"]:
            return "Kapatıldı" if faturali else "İptal Edildi"
        if not faturali:
            return "Açık"
        if all(max(0, r["miktar"] - self._say(ad, k)[0]) == 0 for k, r in s["satirlar"].items()):
            return "Tamamlandı"
        return "Kısmen Faturalandı"

    def _teklifin_siparisi(self, ad):
        return [k for k, s in self.siparisler.items() if s["teklif"] == ad and not s["silindi"]]

    def teklif_durumu(self, ad):
        t = self.teklifler[ad]
        if t["red"]:
            return "Reddedildi"
        if self._teklifin_siparisi(ad):
            return "Kabul Edildi"
        if t["kabul"]:
            return "Kabul Edildi, Siparişi Yok"
        if t["gecerlilik"] and self.bugun > t["gecerlilik"]:
            return "Süresi Doldu"
        return "Bekliyor"

    # ------------------------------ yıl sonu denetimleri

    def _yazma_kapali(self):
        if self.yenileme:
            raise Red("yenileme")

    def _teklif_siparis_isi(self):
        if self.yenileme:
            raise Sus("yenileme çalışmasında teklif / siparişin yazma dışındaki işi (SORU 12)")

    def _gecmis_yil(self, tarih):
        if self.kesim and tarih <= self.kesim and not self.yenileme:
            raise Sus("devirden sonra geçen yılın kaydına yenileme çalışması dışında dokunma (SORU 11)")

    def _para_isi(self, *tarihler):
        if self.yenileme:
            raise Sus("yenileme çalışmasında bu iş (SORU 12)")
        for t in tarihler:
            self._gecmis_yil(t)

    # ------------------------------ cari ve para

    def o_gun_gecti(self, o):
        pass

    def o_cari_ac(self, o):
        if o["cari"] in self.cariler:
            raise SenaryoHatasi("cari var: %s" % o["cari"])
        self.cariler[o["cari"]] = {}

    def o_tahsilat(self, o):
        self._cari_var(o["cari"])
        self._para_isi(gun(o["tarih"]))
        self.tahsilatlar[self._yeni_ad(o["ad"])] = {"cari": o["cari"], "tarih": gun(o["tarih"]), "tutar": kurus(o["tutar"]), "silindi": False}

    def o_tahsilat_degistir(self, o):
        t = self._diri("tahsilat", o["tahsilat"])
        yeni = gun(o["tarih"]) if "tarih" in o else t["tarih"]
        self._para_isi(t["tarih"], yeni)
        t["tarih"] = yeni
        if "tutar" in o:
            t["tutar"] = kurus(o["tutar"])

    def o_tahsilat_sil(self, o):
        t = self._diri("tahsilat", o["tahsilat"])
        self._para_isi(t["tarih"])
        t["silindi"] = True

    def o_borc(self, o):
        self._cari_var(o["cari"])
        t = gun(o["tarih"])
        self._para_isi(t)
        self.borclar[self._yeni_ad(o["ad"])] = {"cari": o["cari"], "tarih": t, "tutar": kurus(o["tutar"]), "vade": gun(o["vade"]) if o.get("vade") else None,
                                                "plan": None, "silindi": False}

    def o_borc_degistir(self, o):
        b = self._diri("borc", o["borc"])
        if b["plan"]:
            raise SenaryoHatasi("taksit kartı elle değiştirilmez (kapsam dışı)")
        yeni = gun(o["tarih"]) if "tarih" in o else b["tarih"]
        self._para_isi(b["tarih"], yeni)
        b["tarih"] = yeni
        if "vade" in o:
            b["vade"] = gun(o["vade"]) if o["vade"] else None
        if "tutar" in o:
            b["tutar"] = kurus(o["tutar"])

    def o_borc_sil(self, o):
        b = self._diri("borc", o["borc"])
        if b["plan"]:
            raise SenaryoHatasi("taksit kartını silme kapsam dışı")
        self._para_isi(b["tarih"])
        b["silindi"] = True

    def o_taksit_karti(self, o):
        self._cari_var(o["cari"])
        t = gun(o["tarih"])
        self._para_isi(t)
        self.borclar[self._yeni_ad(o["ad"])] = {"cari": o["cari"], "tarih": t, "tutar": kurus(o["tutar"]), "vade": None, "plan": self._plan(o["taksit"]),
                                                "silindi": False}

    # ------------------------------ teklif

    def o_teklif_yaz(self, o):
        self._yazma_kapali()
        t = gun(o["tarih"])
        if o.get("cari"):
            self._cari_var(o["cari"])
        satirlar = self._belge_satirlari(o["satirlar"])
        self.teklifler[self._yeni_ad(o["ad"])] = {"cari": o.get("cari"), "tarih": t, "gecerlilik": gun(o["gecerlilik"]) if o.get("gecerlilik") else None,
                                                  "satirlar": satirlar, "red": False, "kabul": False, "silindi": False, "no": self._numara("teklif", t),
                                                  "paraBirimi": o.get("paraBirimi", "TL")}

    def _teklif_kilidi(self, ad, is_adi):
        d = self.teklif_durumu(ad)
        if d == "Kabul Edildi":
            raise Red("siparise_donmus")
        if d == "Kabul Edildi, Siparişi Yok":
            raise Sus("siparişi silinmiş teklifte %s (SORU 1)" % is_adi)
        return d

    def o_teklif_duzenle(self, o):
        t = self._diri("teklif", o["teklif"])
        self._teklif_siparis_isi()
        if self._teklif_kilidi(o["teklif"], "düzenleme") == "Reddedildi":
            raise Red("reddedilmis_teklif")
        satirlar = self._belge_satirlari(o["satirlar"]) if "satirlar" in o else t["satirlar"]
        if "tarih" in o:
            t["tarih"] = gun(o["tarih"])      # K5.4: numara değişmez
        if "gecerlilik" in o:
            t["gecerlilik"] = gun(o["gecerlilik"]) if o["gecerlilik"] else None
        if "cari" in o:
            if o["cari"]:
                self._cari_var(o["cari"])
            t["cari"] = o["cari"]
        t["satirlar"] = satirlar

    def o_teklif_sil(self, o):
        t = self._diri("teklif", o["teklif"])
        self._teklif_siparis_isi()
        if self._teklif_kilidi(o["teklif"], "silme") == "Reddedildi":
            raise Sus("reddedilmiş teklifi silme (SORU 2)")
        t["silindi"] = True

    def o_teklif_geri_yukle(self, o):
        t = self._al("teklif", o["teklif"])
        self._teklif_siparis_isi()
        if not t["silindi"]:
            raise SenaryoHatasi("teklif silinmemiş")
        t["silindi"] = False

    def o_teklif_reddet(self, o):
        t = self._diri("teklif", o["teklif"])
        self._teklif_siparis_isi()
        if self._teklif_kilidi(o["teklif"], "ret") == "Reddedildi":
            raise Red("reddedilmis_teklif")
        t["red"] = True

    def o_ret_geri_al(self, o):
        t = self._diri("teklif", o["teklif"])
        self._teklif_siparis_isi()
        if not t["red"]:
            raise Red("reddedilmis_degil")
        t["red"] = False

    def o_teklif_kabul(self, o):
        ad = o["teklif"]
        t = self._diri("teklif", ad)
        self._yazma_kapali()
        d = self.teklif_durumu(ad)
        if d == "Reddedildi":
            raise Red("reddedilmis_teklif")
        if d == "Kabul Edildi":
            raise Red("siparise_donmus")
        tarih = gun(o["tarih"])
        nedenler = []
        if t["gecerlilik"] and not o.get("onay"):
            bugunle, tarihle = self.bugun > t["gecerlilik"], tarih > t["gecerlilik"]
            if bugunle != tarihle:
                raise Sus("geçerlilik günü bugüne göre başka, sipariş tarihine göre başka (SORU 3)")
            if bugunle and t["kabul"]:
                raise Sus("siparişi silinmiş, süresi geçmiş teklifin onaysız yeniden kabulü (SORU 1)")
            if bugunle:
                nedenler.append("sure_onayi")
        satirlar = copy.deepcopy(t["satirlar"])
        for satir, m in (o.get("miktarlar") or {}).items():
            if satir not in satirlar:
                raise SenaryoHatasi("teklifte olmayan satır: %s" % satir)
            m = miktar(m)
            if m > t["satirlar"][satir]["miktar"] and "miktar_artisi" not in nedenler:
                nedenler.append("miktar_artisi")
            satirlar[satir]["miktar"] = m
        satirlar = {k: r for k, r in satirlar.items() if r["miktar"] > 0}
        if not satirlar:
            nedenler.append("bos_kabul")
        if nedenler:
            raise Red(*nedenler)
        cari = t["cari"]
        if cari is None:
            cari = o.get("cari")
            if not cari:
                raise SenaryoHatasi("carisiz teklifin kabulünde cari verilmeli")
            if o.get("yeniCari"):
                self.o_cari_ac({"cari": cari})
            else:
                self._cari_var(cari)
        elif o.get("cari", cari) != cari:
            raise SenaryoHatasi("teklifin carisi kabulde değiştirilemez")
        self._siparis_ekle(o["siparis"], cari, tarih, satirlar, ad, t["paraBirimi"])
        t["kabul"] = True

    # ------------------------------ sipariş

    def _siparis_ekle(self, ad, cari, tarih, satirlar, teklif, para):
        self.siparisler[self._yeni_ad(ad)] = {"cari": cari, "tarih": tarih, "satirlar": satirlar, "teklif": teklif, "kapali": False, "silindi": False,
                                              "paraBirimi": para, "no": self._numara("siparis", tarih)}

    def o_siparis_yaz(self, o):
        self._yazma_kapali()
        if not o.get("cari"):
            raise Red("cari_zorunlu")
        if o["cari"] not in self.cariler:
            raise Red("cari_yok")
        self._siparis_ekle(o["ad"], o["cari"], gun(o["tarih"]), self._belge_satirlari(o["satirlar"]), None, o.get("paraBirimi", "TL"))

    def o_siparis_duzenle(self, o):
        ad = o["siparis"]
        s = self._diri("siparis", ad)
        self._teklif_siparis_isi()
        if s["kapali"]:
            raise Red("siparis_kapali")
        if self.siparis_durumu(ad) == "Tamamlandı":
            raise Sus("tamamlanmış siparişi düzenleme (SORU 4)")
        nedenler = []
        bagli = self._bagli_belgeler(ad)
        if "cari" in o and o["cari"] != s["cari"]:
            self._cari_var(o["cari"])
            if bagli:
                nedenler.append("cari_degistirilemez")
        if "paraBirimi" in o and o["paraBirimi"] != s["paraBirimi"] and bagli:
            nedenler.append("para_birimi_degistirilemez")
        yeni = self._belge_satirlari(o["satirlar"]) if "satirlar" in o else s["satirlar"]
        belirsiz = None
        for k, r in s["satirlar"].items():
            fat, tas = self._say(ad, k)
            if k not in yeni:
                if fat or tas:
                    nedenler.append("faturali_satir_silinemez")
                elif any(k in f["bag"] for f in self.faturalar.values() if f["siparis"] == ad):
                    belirsiz = "yalnız iptal / silinmiş faturada geçen sipariş satırını silme (SORU 5)"
                continue
            if yeni[k]["miktar"] < fat:
                if yeni[k]["miktar"] < r["miktar"] or r["miktar"] >= fat:
                    nedenler.append("faturalananin_altinda")
                else:
                    belirsiz = "zaten fazla faturalanmış satırın miktarı faturalananın altında bırakılıyor (SORU 6)"
            if (yeni[k]["urun"], yeni[k]["birim"]) != (r["urun"], r["birim"]) and any(k in f["bag"] for f in self.faturalar.values() if f["siparis"] == ad):
                belirsiz = "faturada geçen sipariş satırının ürününü / birimini değiştirme (SORU 5)"
        if nedenler:
            raise Red(*dict.fromkeys(nedenler))
        if belirsiz:
            raise Sus(belirsiz)
        s["satirlar"] = yeni
        s["cari"] = o.get("cari", s["cari"])
        s["paraBirimi"] = o.get("paraBirimi", s["paraBirimi"])
        if "tarih" in o:
            s["tarih"] = gun(o["tarih"])      # K5.4: numara değişmez

    def o_kalani_kapat(self, o):
        s = self._diri("siparis", o["siparis"])
        self._teklif_siparis_isi()
        if self.siparis_durumu(o["siparis"]) not in ("Açık", "Kısmen Faturalandı"):
            raise Red("durum_uygun_degil")
        s["kapali"] = True

    def o_yeniden_ac(self, o):
        s = self._diri("siparis", o["siparis"])
        self._teklif_siparis_isi()
        if not s["kapali"]:
            raise Red("durum_uygun_degil")
        s["kapali"] = False

    def o_siparis_sil(self, o):
        s = self._diri("siparis", o["siparis"])
        self._teklif_siparis_isi()
        if self._bagli_belgeler(o["siparis"]):
            raise Red("yasayan_fatura")
        s["silindi"] = True

    def o_siparis_geri_yukle(self, o):
        s = self._al("siparis", o["siparis"])
        self._teklif_siparis_isi()
        if not s["silindi"]:
            raise SenaryoHatasi("sipariş silinmemiş")
        if s["teklif"]:
            self._al("teklif", s["teklif"])
            if self._teklifin_siparisi(s["teklif"]):
                raise Red("baska_siparis_yasiyor")
        s["silindi"] = False

    # ------------------------------ fatura

    @staticmethod
    def _plan(p):
        if not p:
            return None
        return {"adet": int(p["adet"]), "ilkVade": gun(p["ilkVade"]), "aralik": int(p.get("aralik", 1))}

    def _fatura_satirlari(self, siparis, satirlar, toplam):
        """Satır listesi → {sipariş satırı: miktar}. Ürünü ya da birimi siparişinkinden başka olan satır bağsızdır (K3.8)."""
        bag, tutar, fiyatli = {}, Decimal(0), True
        for r in satirlar:
            m = miktar(r["miktar"])
            if m <= 0:
                raise SenaryoHatasi("fatura satırının miktarı sıfır")
            fiyat = r.get("birimFiyat")
            if r.get("satir") is not None:
                if r.get("siparis", siparis) != siparis:
                    raise Red("karisik_siparis")
                if siparis is None:
                    raise SenaryoHatasi("siparişsiz faturada bağlı satır")
                sr = self.siparisler[siparis]["satirlar"].get(r["satir"])
                if sr is None:
                    raise SenaryoHatasi("siparişte olmayan satır: %s" % r["satir"])
                fiyat = sr["fiyat"] if fiyat is None else fiyat
                if r.get("urun", sr["urun"]) == sr["urun"] and r.get("birim", sr["birim"]) == sr["birim"]:
                    bag[r["satir"]] = bag.get(r["satir"], 0) + m
            if fiyat is None:
                fiyatli = False
            else:
                tutar += Decimal(str(fiyat)) * m / 1000
        if fiyatli and tutar != Decimal(toplam) / 100:
            raise SenaryoHatasi("toplam satırlarla tutmuyor: %s ≠ %s" % (tutar, tutar_yaz(toplam)))
        return bag

    def _siparise_yazilir_mi(self, siparis):
        s = self._al("siparis", siparis)
        if self.yenileme:
            raise Red("yenileme")
        if s["silindi"]:
            raise Red("siparis_silinmis")
        if s["kapali"]:
            raise Red("siparis_kapali")
        return s

    def _fatura_ekle(self, o, siparis, bag, toplam, cari, kaynak_satirlar):
        if o.get("tur", "fatura") not in ("fatura", "taslak"):
            raise SenaryoHatasi("tür: %s" % o["tur"])
        pesin, plan = kurus(o.get("pesin", 0)), self._plan(o.get("taksit"))
        if pesin > toplam or toplam <= 0:
            raise SenaryoHatasi("peşin / toplam")
        secim = o.get("onceAvansiDus")
        if secim is None:
            secim = bool(siparis)             # K7.4: siparişten kesilende işaretli gelir
        f = {"cari": cari, "siparis": siparis, "bag": bag, "tarih": gun(o["tarih"]), "durum": o.get("tur", "fatura"), "silindi": False, "toplam": toplam,
             "pesin": pesin, "plan": plan, "vade": gun(o["vade"]) if o.get("vade") else None, "secim": bool(secim and plan), "dusen": 0, "dusenSus": None,
             "satirlar": kaynak_satirlar}
        ad = self._yeni_ad(o["ad"])
        if f["durum"] == "fatura":
            self._avans_dus(f)
        self.faturalar[ad] = f
        self._birik(f, 1)

    def o_fatura_yaz(self, o):
        siparis = o.get("siparis")
        if siparis:
            s = self._siparise_yazilir_mi(siparis)
            cari = o.get("cari", s["cari"])
            if cari != s["cari"]:
                raise Red("cari_degistirilemez")
        else:
            self._para_isi(gun(o["tarih"]))
            cari = o["cari"]
            self._cari_var(cari)
        self._gecmis_yil(gun(o["tarih"]))
        toplam = kurus(o["toplam"])
        bag = self._fatura_satirlari(siparis, o["satirlar"], toplam)
        if siparis and self._fazla_mi(siparis, bag, o.get("tur", "fatura")) and not o.get("onay"):
            raise Red("fazla_onayi")
        self._fatura_ekle(o, siparis, bag, toplam, cari, o["satirlar"])

    def o_taslagi_kaydet(self, o):
        ad = o["fatura"]
        f = self._diri("fatura", ad)
        if f["durum"] != "taslak":
            raise SenaryoHatasi("taslak değil: %s" % ad)
        if f["siparis"] and f["bag"]:
            self._siparise_yazilir_mi(f["siparis"])
            self._gecmis_yil(f["tarih"])
            if self._fazla_mi(f["siparis"], f["bag"], "fatura", haric=ad) and not o.get("onay"):
                raise Red("fazla_onayi")
        else:
            self._para_isi(f["tarih"])
        self._birik(f, -1)
        f["durum"] = "fatura"
        self._avans_dus(f)
        self._birik(f, 1)

    def o_fatura_duzenle(self, o):
        ad = o["fatura"]
        f = self._diri("fatura", ad)
        if f["durum"] == "iptal":
            raise Sus("iptal edilmiş faturayı düzenleme (SORU 7)")
        if self.yenileme:
            raise Sus("yenileme çalışmasında fatura düzenleme (SORU 12)")
        self._gecmis_yil(f["tarih"])
        siparis, taslak = f["siparis"], f["durum"] == "taslak"
        if siparis:
            s = self._al("siparis", siparis)
            if taslak and s["kapali"]:
                raise Sus("kapatılmış siparişin taslağını düzenleme (SORU 8)")
        if "cari" in o and o["cari"] != f["cari"]:
            if f["bag"]:
                raise Red("cari_degistirilemez")
            self._cari_var(o["cari"])
        self._iadesiz(ad)
        yeni = dict(f)
        yeni["cari"] = o.get("cari", f["cari"])
        if "tarih" in o:
            yeni["tarih"] = gun(o["tarih"])
            self._gecmis_yil(yeni["tarih"])
        yeni["toplam"] = kurus(o["toplam"]) if "toplam" in o else f["toplam"]
        if "satirlar" in o:
            if "toplam" not in o:
                raise SenaryoHatasi("satır değişince toplam da verilir")
            yeni["bag"] = self._fatura_satirlari(siparis, o["satirlar"], yeni["toplam"])
            yeni["satirlar"] = o["satirlar"]
            if any(k not in f["bag"] for k in yeni["bag"]):
                raise Sus("var olan faturaya sonradan siparişe bağlı satır ekleme (SORU 10)")
            if siparis and self._fazla_mi(siparis, yeni["bag"], f["durum"], haric=ad, eski_bag=None if taslak else f["bag"]) and not o.get("onay"):
                raise Red("fazla_onayi")
        elif taslak and siparis and self._fazla_mi(siparis, f["bag"], "taslak", haric=ad) and not o.get("onay"):
            raise Red("fazla_onayi")
        if "pesin" in o:
            yeni["pesin"] = kurus(o["pesin"])
        if "vade" in o:
            yeni["vade"] = gun(o["vade"]) if o["vade"] else None
        if "taksit" in o:
            yeni["plan"] = self._plan(o["taksit"])
        if yeni["plan"] and not f["plan"] and "onceAvansiDus" not in o:
            raise SenaryoHatasi("sonradan taksitlenen faturada 'Önce Avansı Düş' açıkça verilir")
        if "onceAvansiDus" in o:
            yeni["secim"] = bool(o["onceAvansiDus"])
        yeni["secim"] = bool(yeni["secim"] and yeni["plan"])
        if yeni["pesin"] > yeni["toplam"] or yeni["toplam"] <= 0:
            raise SenaryoHatasi("peşin / toplam")
        self._birik(f, -1)
        degisti = any(yeni[a] != f[a] for a in ("toplam", "pesin", "plan", "secim"))
        yerinde = yeni["cari"] == f["cari"] and yeni["tarih"] == f["tarih"]
        f.update(yeni)
        if f["durum"] == "fatura":
            if degisti:
                self._avans_dus(f, haric=ad)
            elif not yerinde:
                self._ayni_kaldi_mi(f, ad, "yalnız tarihi / carisi değişen faturada düşen avans (SORU 13)")
        self._birik(f, 1)

    def _iadesiz(self, ad):
        if any(i["fatura"] == ad and not i["iptal"] for i in self.iadeler.values()):
            raise Sus("yaşayan iadesi olan faturaya dokunma (kapsam dışı)")

    def _pesin_sus(self, f):
        if f["durum"] == "fatura" and f["pesin"]:
            self.susan[("cari", f["cari"])] = "peşini olan faturanın iptali / silinmesi: peşin paranın yeri (SORU 14)"

    def o_fatura_iptal(self, o):
        f = self._diri("fatura", o["fatura"])
        if f["durum"] == "iptal":
            raise Red("zaten_iptal")
        if f["durum"] == "taslak":
            raise Sus("taslağı iptal etme (SORU 7)")
        if self.yenileme and f["tarih"] > self.kesim:
            raise Sus("yenileme çalışmasında yeni yılın faturası (SORU 12)")
        self._gecmis_yil(f["tarih"])
        self._iadesiz(o["fatura"])
        self._pesin_sus(f)
        self._birik(f, -1)
        f["durum"] = "iptal"

    def o_fatura_sil(self, o):
        f = self._diri("fatura", o["fatura"])
        if f["durum"] == "iptal":
            raise Sus("iptal edilmiş faturayı silme (SORU 7)")
        if self.yenileme:
            raise Sus("yenileme çalışmasında fatura silme (SORU 12)")
        self._gecmis_yil(f["tarih"])
        if f["siparis"] and f["durum"] == "taslak" and self._al("siparis", f["siparis"])["kapali"]:
            raise Sus("kapatılmış siparişin taslağını silme (SORU 8)")
        self._iadesiz(o["fatura"])
        self._pesin_sus(f)
        self._birik(f, -1)
        f["silindi"] = True

    def o_fatura_geri_yukle(self, o):
        ad = o["fatura"]
        f = self._al("fatura", ad)
        if not f["silindi"]:
            raise SenaryoHatasi("fatura silinmemiş")
        if self.yenileme:
            raise Sus("yenileme çalışmasında fatura geri yükleme (SORU 12)")
        self._gecmis_yil(f["tarih"])
        if f["siparis"] and f["bag"]:
            s = self._al("siparis", f["siparis"])
            if s["silindi"]:
                raise Red("siparis_silinmis")
            taslak = f["durum"] == "taslak"
            if taslak and s["kapali"]:
                raise Sus("kapatılmış siparişin silinmiş taslağını geri yükleme (SORU 8)")
            if self._fazla_mi(f["siparis"], f["bag"], f["durum"], haric=ad) and not o.get("onay"):
                if taslak:
                    raise Sus("silinmiş taslağın geri yüklenmesinde fazla sorusu (SORU 8)")
                raise Red("fazla_onayi")
        f["silindi"] = False
        if f["durum"] == "fatura":
            self._ayni_kaldi_mi(f, ad, "geri yüklenen faturada düşen avans (SORU 13)")
        self._birik(f, 1)

    def o_fatura_kopyala(self, o):
        """K3.7: kopya / tekrar bağ taşımaz; iptal edilmiş siparişli faturanın KOPYASI taşır."""
        k = self._diri("fatura", o["fatura"])
        bagli = k["durum"] == "iptal" and bool(k["bag"])
        if k["durum"] == "iptal" and o.get("yol", "kopya") != "kopya":
            raise Sus("iptal edilmiş faturayı tekrarlatma (SORU 7)")
        if o.get("taksit") and "onceAvansiDus" not in o:
            raise SenaryoHatasi("taksitli kopyada 'Önce Avansı Düş' açıkça verilir")
        siparis = None
        if bagli:
            siparis = k["siparis"]
            s = self._al("siparis", siparis)
            if s["silindi"]:
                raise Sus("siparişi silinmiş, iptal edilmiş faturanın kopyası (SORU 7)")
            self._siparise_yazilir_mi(siparis)
            if self._fazla_mi(siparis, k["bag"], o.get("tur", "fatura")) and not o.get("onay"):
                raise Red("fazla_onayi")
            if s["cari"] != k["cari"]:
                raise Sus("iptalden sonra carisi değişmiş siparişin faturasının kopyası (SORU 7)")
        else:
            self._para_isi(gun(o["tarih"]))
        self._gecmis_yil(gun(o["tarih"]))
        self._fatura_ekle(o, siparis, dict(k["bag"]) if bagli else {}, k["toplam"], k["cari"], k["satirlar"])

    def o_iade(self, o):
        f = self._diri("fatura", o["fatura"])
        if f["durum"] != "fatura":
            raise SenaryoHatasi("iade yalnız kaydedilmiş faturadan")
        self._para_isi(gun(o["tarih"]))
        self.iadeler[self._yeni_ad(o["ad"])] = {"fatura": o["fatura"], "iptal": False}
        self.susan[("cari", f["cari"])] = "iade kapora kapsamının dışında"

    def o_iade_iptal(self, o):
        i = self._al("iade", o["iade"])
        if i["iptal"]:
            raise Red("zaten_iptal")
        self._para_isi()
        i["iptal"] = True

    # ------------------------------ yıl sonu

    def o_yil_sonu_devri(self, o):
        if self.kesim:
            raise SenaryoHatasi("ikinci devir")
        self.kesim = gun(o["kesim"])

    def o_yenileme_baslat(self, o):
        if not self.kesim or self.yenileme:
            raise SenaryoHatasi("yenileme için devir gerekir")
        self.yenileme = True

    def o_yenileme_bitir(self, o):
        if not self.yenileme:
            raise SenaryoHatasi("yenileme sürmüyor")
        self.yenileme = False

    # ------------------------------ kapora

    @staticmethod
    def _taksitle(plan, tutar):
        """→ ([(vade, tutar)], belirsizlik nedeni)"""
        if tutar == 0:
            return [], None
        paylar, yuvarlama = bol(tutar, plan["adet"])
        if plan["ilkVade"].day > 28:
            return [], "ayın 29–31'inde vade (SORU 9)"
        return ([(ay_ekle(plan["ilkVade"], i * plan["aralik"]), p) for i, p in enumerate(paylar)],
                "taksit payının yuvarlanması (SORU 9)" if yuvarlama else None)

    def _yukumlulukler(self, cari, haric=None):
        """Carinin yaşayan borçları: [(anahtar, belge günü, vade, tutar)] + belirsizlik nedeni."""
        sonuc, sus = [], None
        for ad, b in self.borclar.items():
            if b["cari"] != cari or b["silindi"]:
                continue
            if b["plan"]:
                taksitler, neden = self._taksitle(b["plan"], b["tutar"])
                sus = sus or neden
                sonuc += [((ad, i + 1), b["tarih"], v, t) for i, (v, t) in enumerate(taksitler)]
            else:
                sonuc.append(((ad, 0), b["tarih"], b["vade"] or b["tarih"], b["tutar"]))
        for ad, f in self.faturalar.items():
            if ad == haric or f["cari"] != cari or f["silindi"] or f["durum"] != "fatura":
                continue
            sus = sus or f["dusenSus"]
            net = f["toplam"] - f["pesin"]
            if f["plan"]:
                taksitler, neden = self._taksitle(f["plan"], net - f["dusen"])
                sus = sus or neden
                sonuc.append(((ad, 0), f["tarih"], f["tarih"], f["dusen"]))
                sonuc += [((ad, i + 1), f["tarih"], v, t) for i, (v, t) in enumerate(taksitler)]
            else:
                sonuc.append(((ad, 0), f["tarih"], f["vade"] or f["tarih"], net))
        return sonuc, sus

    def _paralar(self, cari):
        return [(t["tarih"], t["tutar"]) for t in self.tahsilatlar.values() if t["cari"] == cari and not t["silindi"]]

    def _dusecek(self, f, haric):
        """K7.6: fatura taksitsiz ve vadesi kendi günü olan tek borç olsaydı, fatura gününe kadar alınmış paradan ona düşecek tutar."""
        borclar, sus = self._yukumlulukler(f["cari"], haric)
        net = f["toplam"] - f["pesin"]
        borclar = borclar + [("BU", f["tarih"], f["tarih"], net)]
        paralar = [(g, t) for g, t in self._paralar(f["cari"]) if g <= f["tarih"]]
        kalan, _, belirsiz = dagit(borclar, paralar, son_gun=f["tarih"])
        if "BU" in belirsiz:
            sus = sus or "aynı gün ve aynı vadeli iki borcun kendi arasındaki sırası (SORU 9)"
        return net - kalan.get("BU", 0), sus

    def _avans_dus(self, f, haric=None):
        f["dusen"], f["dusenSus"] = 0, None
        if f["plan"] and f["secim"]:
            f["dusen"], f["dusenSus"] = self._dusecek(f, haric)

    def _ayni_kaldi_mi(self, f, ad, neden):
        if f["plan"] and f["secim"] and self._dusecek(f, ad)[0] != f["dusen"]:
            f["dusenSus"] = neden

    def cari_borcu(self, cari):
        borc = sum(t for _, _, _, t in self._yukumlulukler(cari)[0])
        # belirsiz bölmede taksitler verilmeyebilir; toplam yine de kesindir → belgelerden toplanır
        belge = sum(b["tutar"] for b in self.borclar.values() if b["cari"] == cari and not b["silindi"])
        belge += sum(f["toplam"] - f["pesin"] for f in self.faturalar.values() if f["cari"] == cari and not f["silindi"] and f["durum"] == "fatura")
        if self.iki_yol and self._yukumlulukler(cari)[1] is None and borc != belge:
            raise IkiYolAyrildi("cari borcu: %s ≠ %s" % (borc, belge))
        return belge - sum(t for _, t in self._paralar(cari))

    # ------------------------------ çıktı

    def durum(self):
        if self.yenileme:
            return {"sus": "yenileme çalışması sürüyor"}
        c = {"teklifler": {}, "siparisler": {}, "sipariste": {}, "faturalar": {}, "digerBorclar": {}, "cariler": {}}
        for ad, t in self.teklifler.items():
            if ("teklif", ad) in self.susan:
                c["teklifler"][ad] = {"sus": self.susan[("teklif", ad)]}
            elif t["silindi"]:
                c["teklifler"][ad] = {"durum": "Silindi", "no": t["no"]}
            else:
                c["teklifler"][ad] = {"durum": self.teklif_durumu(ad), "no": t["no"]}
        sipariste, birimler = {}, {}
        for ad, s in self.siparisler.items():
            if ("siparis", ad) in self.susan:
                c["siparisler"][ad] = {"sus": self.susan[("siparis", ad)]}
                continue
            satirlar = {}
            for k, r in s["satirlar"].items():
                fat, tas = self._say(ad, k)
                if self.iki_yol and [fat, tas] != self.birikim.get((ad, k), [0, 0]):
                    raise IkiYolAyrildi("%s/%s: sayım %s, birikim %s" % (ad, k, [fat, tas], self.birikim.get((ad, k))))
                kalan = max(0, r["miktar"] - fat)
                satirlar[k] = {"miktar": miktar_yaz(r["miktar"]), "faturalanan": miktar_yaz(fat), "taslakta": miktar_yaz(tas), "kalan": miktar_yaz(kalan)}
                if r["urun"]:
                    sipariste.setdefault(r["urun"], 0)
                    if not s["kapali"] and not s["silindi"]:
                        sipariste[r["urun"]] += kalan
                        birimler.setdefault(r["urun"], set()).add(r["birim"])
            c["siparisler"][ad] = {"durum": "Silindi" if s["silindi"] else self.siparis_durumu(ad), "no": s["no"], "satirlar": satirlar}
        for u, m in sipariste.items():
            c["sipariste"][u] = None if u in self.susan_urun or len(birimler.get(u, ())) > 1 else miktar_yaz(m)
        for u in self.susan_urun:
            c["sipariste"][u] = None
        for cari in self.cariler:
            self._cari_yaz(c, cari)
        for ad in self.faturalar:
            if ("fatura", ad) in self.susan:
                c["faturalar"][ad] = {"sus": self.susan[("fatura", ad)]}
        return c

    def _cari_yaz(self, c, cari):
        neden = self.susan.get(("cari", cari))
        borclar, sus = self._yukumlulukler(cari)
        kalan, avans, belirsiz = dagit(borclar, self._paralar(cari))
        borc = None if neden else self.cari_borcu(cari)
        dagitim_sus = neden or sus
        c["cariler"][cari] = {"borc": None if neden else tutar_yaz(borc), "avans": None if dagitim_sus else tutar_yaz(avans)}
        if dagitim_sus:
            c["cariler"][cari]["sus"] = dagitim_sus
        elif self.iki_yol and sum(kalan.values()) - avans != borc and not belirsiz:
            raise IkiYolAyrildi("%s: açıklar − avans %s, borç %s" % (cari, sum(kalan.values()) - avans, borc))

        def oku(anahtar):
            return None if dagitim_sus or anahtar in belirsiz else tutar_yaz(kalan.get(anahtar, 0))

        def taksit_yaz(ad, plan, tutar):
            taksitler, n = self._taksitle(plan, tutar)
            return None if n else [{"vade": v.isoformat(), "tutar": tutar_yaz(t), "kalan": oku((ad, i + 1))} for i, (v, t) in enumerate(taksitler)]

        for ad, b in self.borclar.items():
            if b["cari"] == cari and not b["silindi"]:
                c["digerBorclar"][ad] = {"taksitler": taksit_yaz(ad, b["plan"], b["tutar"])} if b["plan"] else {"kalan": oku((ad, 0))}
        for ad, f in self.faturalar.items():
            if f["cari"] != cari:
                continue
            d = {"durum": "Silindi" if f["silindi"] else {"fatura": "Fatura", "taslak": "Taslak", "iptal": "İptal"}[f["durum"]], "siparis": f["siparis"] if f["bag"] else None}
            if f["durum"] == "fatura" and not f["silindi"]:
                net = f["toplam"] - f["pesin"]
                if f["plan"]:
                    bilinmez = neden or f["dusenSus"]
                    d["dusenAvans"] = None if bilinmez else tutar_yaz(f["dusen"])
                    d["taksitlenecek"] = None if bilinmez else tutar_yaz(net - f["dusen"])
                    d["dusenKisimKalan"] = oku((ad, 0))
                    d["taksitler"] = None if bilinmez else taksit_yaz(ad, f["plan"], net - f["dusen"])
                else:
                    d["kalan"] = oku((ad, 0))
            c["faturalar"][ad] = d

    # ------------------------------ yürütme

    def _sustur(self, o, neden):
        """Olayın dokunduğu belgeleri ve komşularını bundan sonra karşılaştırma dışına alır."""
        kume = set()
        for alan in ("teklif", "siparis", "fatura", "cari"):
            if o.get(alan):
                kume.add((alan, o[alan]))
        if o["olay"] in ("teklif_yaz", "siparis_yaz", "fatura_yaz", "fatura_kopyala") and o.get("ad"):
            kume.add(({"t": "teklif", "s": "siparis", "f": "fatura"}[o["olay"][0]], o["ad"]))
        parali = o["olay"].startswith(("fatura", "taslagi", "iade", "tahsilat", "borc", "taksit"))
        for tur, kutu in (("borc", self.borclar), ("tahsilat", self.tahsilatlar)):
            if o.get(tur) in kutu:
                kume.add(("cari", kutu[o[tur]]["cari"]))
        for tur, ad in list(kume):
            if tur == "fatura" and ad in self.faturalar:
                kume.add(("cari", self.faturalar[ad]["cari"]))
                if self.faturalar[ad]["siparis"]:
                    kume.add(("siparis", self.faturalar[ad]["siparis"]))
        for tur, ad in list(kume):
            if tur == "siparis" and ad in self.siparisler:
                if self.siparisler[ad]["teklif"]:
                    kume.add(("teklif", self.siparisler[ad]["teklif"]))
                if parali:
                    kume.add(("cari", self.siparisler[ad]["cari"]))
        if o["olay"] == "teklif_kabul":
            self.sayac_sus.add(("siparis", gun(o["tarih"]).year))
        for tur, ad in kume:
            if tur == "cari" and not parali:
                continue
            self.susan.setdefault((tur, ad), neden)
            belge = self.siparisler.get(ad) if tur == "siparis" else self.teklifler.get(ad) if tur == "teklif" else None
            for r in (belge or {"satirlar": {}})["satirlar"].values():
                if r["urun"]:
                    self.susan_urun.setdefault(r["urun"], neden)
        for r in o.get("satirlar") or ():
            if r.get("urun"):
                self.susan_urun.setdefault(r["urun"], neden)

    def uygula(self, o):
        """Bir olayı işler → {"sonuc": kabul | red | sus, "nedenler": [...]}. Reddedilen olay hiçbir şeyi değiştirmez."""
        islev = getattr(self, "o_" + o["olay"], None)
        if islev is None:
            raise SenaryoHatasi("bilinmeyen olay: %s" % o["olay"])
        g = gun(o["bugun"])
        if self.bugun and g < self.bugun:
            raise SenaryoHatasi("bugün geriye gidemez")
        self.bugun = g
        for alan in ("tarih",):
            if o.get(alan) and gun(o[alan]) > g:
                raise SenaryoHatasi("ileri tarihli kayıt girdide yok: %s" % o[alan])
        yedek = copy.deepcopy(self.__dict__)
        try:
            islev(o)
            return {"sonuc": "kabul", "nedenler": []}
        except Red as r:
            self.__dict__.update(yedek)
            return {"sonuc": "red", "nedenler": r.nedenler}
        except Sus as s:
            self.__dict__.update(yedek)
            self._sustur(o, str(s))
            return {"sonuc": "sus", "nedenler": [str(s)]}


def yurut(olaylar, iki_yol=True):
    m = Model(iki_yol)
    cikti = []
    for i, o in enumerate(olaylar):
        try:
            r = m.uygula(o)
            r = {"sira": i + 1, "olay": o["olay"], **r, "durum": m.durum()}
        except (SenaryoHatasi, IkiYolAyrildi) as h:
            raise type(h)("olay %d (%s): %s" % (i + 1, o["olay"], h)) from None
        cikti.append(r)
    return cikti


# ---------------------------------------------------------------- elle beklenen

def _sayi(x):
    return None if x is None else Decimal(str(x))


def denetle(senaryo, cikti):
    """Senaryodaki elle `bekle` değerleri ↔ modelin çıktısı → fark listesi, bakılan değer sayısı."""
    fark, sayi = [], 0

    def esit(yer, beklenen, bulunan):
        nonlocal sayi
        sayi += 1
        if beklenen != bulunan:
            fark.append("%s: beklenen %s, model %s" % (yer, beklenen, bulunan))

    for o, r in zip(senaryo["olaylar"], cikti):
        b = o.get("bekle")
        yer = "%s #%d %s" % (senaryo["ad"], r["sira"], o["olay"])
        esit(yer + " sonuç", (b or {}).get("sonuc", "kabul"), r["sonuc"])
        if not b:
            continue
        if "neden" in b:
            esit(yer + " neden", [b["neden"]] if isinstance(b["neden"], str) else b["neden"], r["nedenler"])
        d = r["durum"]
        for ad, v in b.get("teklif", {}).items():
            esit("%s %s" % (yer, ad), v, d["teklifler"].get(ad, {}).get("durum"))
        for ad, v in b.get("no", {}).items():
            n = (d["teklifler"].get(ad) or d["siparisler"].get(ad) or {}).get("no") or {}
            esit("%s %s no" % (yer, ad), v, "%s/%s" % (n.get("yil"), n.get("sira")))
        for ad, v in b.get("siparis", {}).items():
            for k, x in v.items():
                if k == "durum":
                    esit("%s %s durum" % (yer, ad), x, d["siparisler"].get(ad, {}).get("durum"))
                else:
                    s = d["siparisler"].get(ad, {}).get("satirlar", {}).get(k)
                    esit("%s %s/%s" % (yer, ad, k), [_sayi(q) for q in x], s and [_sayi(s[a]) for a in ("miktar", "faturalanan", "taslakta", "kalan")])
        for ad, v in b.get("sipariste", {}).items():
            esit("%s Siparişte %s" % (yer, ad), _sayi(v), _sayi(d["sipariste"].get(ad, "0")))
        for ad, v in b.get("cari", {}).items():
            esit("%s %s borç" % (yer, ad), _sayi(v), _sayi(d["cariler"].get(ad, {}).get("borc")))
        for ad, v in b.get("avans", {}).items():
            esit("%s %s avans" % (yer, ad), _sayi(v), _sayi(d["cariler"].get(ad, {}).get("avans")))
        for ad, v in b.get("borc", {}).items():
            x = d["digerBorclar"][ad]
            if isinstance(v, list):
                esit("%s %s taksit kalanları" % (yer, ad), [_sayi(q) for q in v], [_sayi(t["kalan"]) for t in x["taksitler"]])
            else:
                esit("%s %s kalan" % (yer, ad), _sayi(v), _sayi(x["kalan"]))
        for ad, v in b.get("fatura", {}).items():
            f = d["faturalar"].get(ad, {})
            for k, x in v.items():
                if k == "durum":
                    esit("%s %s durum" % (yer, ad), x, f.get("durum"))
                elif k in ("tutarlar", "kalanlar", "vadeler"):
                    alan = {"tutarlar": "tutar", "kalanlar": "kalan", "vadeler": "vade"}[k]
                    cevir = (lambda q: q) if k == "vadeler" else _sayi
                    esit("%s %s %s" % (yer, ad, k), [cevir(q) for q in x], [cevir(t[alan]) for t in f.get("taksitler") or []])
                else:
                    esit("%s %s %s" % (yer, ad, k), _sayi(x), _sayi(f.get(k)))
    return fark, sayi


def main():
    if len(sys.argv) < 2:
        print(__doc__)
        return 2
    with open(sys.argv[1], encoding="utf-8") as d:
        senaryo = json.load(d)
    cikti = yurut(senaryo["olaylar"])
    if "--denetle" in sys.argv:
        fark, sayi = denetle(senaryo, cikti)
        print("\n".join(fark) or "GEÇTİ: %d değer" % sayi)
        return 1 if fark else 0
    json.dump(cikti[-1] if "--son" in sys.argv else cikti, sys.stdout, ensure_ascii=False, indent=1)
    print()
    return 0


if __name__ == "__main__":
    sys.exit(main())
