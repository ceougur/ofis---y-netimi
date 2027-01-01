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
from datetime import date, timedelta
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
    """N16: ilk vadenin ay günü korunur; o gün ayda yoksa ayın son günüdür."""
    n = g.year * 12 + g.month - 1 + ay
    son = (date((n + 1) // 12, (n + 1) % 12 + 1, 1) - timedelta(days=1)).day
    return date(n // 12, n % 12 + 1, min(g.day, son))


# ---------------------------------------------------------------- para: tek yükümlülük sırası (K7.2)

def dagit(borclar, tahsilatlar, son_gun=None):
    """borclar: [((ad, parça), belge günü, vade, yazılış sırası, tutar)] · tahsilatlar: [(gün, tutar)] → ({(ad, parça): kalan}, avans).

    Gün gün yürür. O günün borçları önce doğar; ÖNCEKİ günlerden bekleyen avans onlara yazılış sırasıyla, belge belge gider (N21);
    sonra o günün parası bütün açık borçlara vade → belge günü → yazılış sırasıyla gider (K7.2, N20). Düşen kısım (parça 0) kendi taksitlerinden öncedir (N19).
    """
    kalan = {b[0]: b[4] for b in borclar}
    avans, acik = 0, []

    def ode(para, sira):
        for b in sira:
            d = min(para, kalan[b[0]])
            kalan[b[0]] -= d
            para -= d
        return para

    for g in sorted({b[1] for b in borclar} | {t[0] for t in tahsilatlar}):
        if son_gun is not None and g > son_gun:
            break
        dogan = [b for b in borclar if b[1] == g]
        avans = ode(avans, sorted(dogan, key=lambda b: (b[3], b[0][1])))
        acik = sorted(acik + dogan, key=lambda b: (b[2], b[1], b[3], b[0][1]))
        avans += ode(sum(t for tg, t in tahsilatlar if tg == g), acik)
        acik = [b for b in acik if kalan[b[0]]]
    return kalan, avans


def bol(tutar, adet):
    """K7.8, N15: pay aşağı kesilir, son dışındakiler eşit, fark sonda."""
    pay = tutar // adet
    return [pay] * (adet - 1) + [tutar - pay * (adet - 1)]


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
        self.yazim = 0           # yazılış sırası (N22)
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

    def _yil(self, n, *tarihler):
        """N9, N10: kesim gününe kadarki kayda yeni yılda dokunulmaz; yenileme çalışması ise yalnız o kayıtlardır."""
        if self.yenileme:
            if any(t > self.kesim for t in tarihler):
                raise SenaryoHatasi("yenileme çalışmasında yalnız kesim gününe kadarki tarihli kayıt vardır (N10)")
        elif self.kesim and any(t <= self.kesim for t in tarihler):
            n.append("kapanmis_yil")

    @staticmethod
    def _red(n):
        """N23: aynı anda geçerli bütün nedenler birlikte."""
        if n:
            raise Red(*dict.fromkeys(n))

    def _sirala(self):
        """N22: kaydın yazılış sırası."""
        self.yazim += 1
        return self.yazim

    # ------------------------------ cari ve para

    def o_gun_gecti(self, o):
        pass

    def o_cari_ac(self, o):
        if o["cari"] in self.cariler:
            raise SenaryoHatasi("cari var: %s" % o["cari"])
        self.cariler[o["cari"]] = {}

    def o_tahsilat(self, o):
        self._cari_var(o["cari"])
        n = []
        self._yil(n, gun(o["tarih"]))
        self._red(n)
        self.tahsilatlar[self._yeni_ad(o["ad"])] = {"cari": o["cari"], "tarih": gun(o["tarih"]), "tutar": kurus(o["tutar"]), "silindi": False}

    def o_tahsilat_degistir(self, o):
        t, n = self._diri("tahsilat", o["tahsilat"]), []
        yeni = gun(o["tarih"]) if "tarih" in o else t["tarih"]
        self._yil(n, t["tarih"], yeni)
        self._red(n)
        t["tarih"] = yeni
        if "tutar" in o:
            t["tutar"] = kurus(o["tutar"])

    def o_tahsilat_sil(self, o):
        t, n = self._diri("tahsilat", o["tahsilat"]), []
        self._yil(n, t["tarih"])
        self._red(n)
        t["silindi"] = True

    def o_borc(self, o):
        self._cari_var(o["cari"])
        t, vade, n = gun(o["tarih"]), gun(o["vade"]) if o.get("vade") else None, []
        self._yil(n, t)
        if vade and vade < t:
            n.append("vade_once")
        self._red(n)
        self.borclar[self._yeni_ad(o["ad"])] = {"cari": o["cari"], "tarih": t, "tutar": kurus(o["tutar"]), "vade": vade,
                                                "plan": None, "silindi": False, "yazim": self._sirala()}

    def o_borc_degistir(self, o):
        b, n = self._diri("borc", o["borc"]), []
        if b["plan"]:
            raise SenaryoHatasi("taksit kartı elle değiştirilmez (kapsam dışı)")
        yeni = gun(o["tarih"]) if "tarih" in o else b["tarih"]
        vade = b["vade"] if "vade" not in o else gun(o["vade"]) if o["vade"] else None
        self._yil(n, b["tarih"], yeni)
        if vade and vade < yeni:
            n.append("vade_once")
        self._red(n)
        b["tarih"], b["vade"] = yeni, vade
        if "tutar" in o:
            b["tutar"] = kurus(o["tutar"])

    def o_borc_sil(self, o):
        b, n = self._diri("borc", o["borc"]), []
        if b["plan"]:
            raise SenaryoHatasi("taksit kartını silme kapsam dışı")
        self._yil(n, b["tarih"])
        self._red(n)
        b["silindi"] = True

    def o_taksit_karti(self, o):
        self._cari_var(o["cari"])
        t, plan, n = gun(o["tarih"]), self._plan(o["taksit"]), []
        self._yil(n, t)
        self._red(n)
        if plan["ilkVade"] < t:
            raise SenaryoHatasi("kartın ilk vadesi kartın gününden önce: girdi yalnız faturayı ve borcu söylüyor (N13)")
        self.borclar[self._yeni_ad(o["ad"])] = {"cari": o["cari"], "tarih": t, "tutar": kurus(o["tutar"]), "vade": None, "plan": plan,
                                                "silindi": False, "yazim": self._sirala()}

    # ------------------------------ teklif

    def _ts_nedenleri(self):
        """N10: yenileme çalışmasında teklif ve siparişte hiçbir değişiklik yapılmaz."""
        return ["yenileme"] if self.yenileme else []

    def o_teklif_yaz(self, o):
        n, t, son = self._ts_nedenleri(), gun(o["tarih"]), gun(o["gecerlilik"]) if o.get("gecerlilik") else None
        if o.get("cari"):
            self._cari_var(o["cari"])
        satirlar = self._belge_satirlari(o["satirlar"])
        if son and son < t:
            n.append("gecerlilik_once")
        self._red(n)
        self.teklifler[self._yeni_ad(o["ad"])] = {"cari": o.get("cari"), "tarih": t, "gecerlilik": son, "satirlar": satirlar, "red": False, "kabul": False,
                                                  "retDonus": False, "silindi": False, "no": self._numara("teklif", t), "paraBirimi": o.get("paraBirimi", "TL")}

    def _teklif_kilidi(self, ad, red_de=True):
        """Siparişi silinmiş teklif Bekliyor gibidir (N1): kilidi yoktur."""
        n = self._ts_nedenleri()
        if self._teklifin_siparisi(ad):
            n.append("siparise_donmus")
        if red_de and self.teklifler[ad]["red"]:
            n.append("reddedilmis_teklif")
        return n

    def o_teklif_duzenle(self, o):
        t = self._diri("teklif", o["teklif"])
        n = self._teklif_kilidi(o["teklif"])
        satirlar = self._belge_satirlari(o["satirlar"]) if "satirlar" in o else t["satirlar"]
        tarih = gun(o["tarih"]) if "tarih" in o else t["tarih"]
        son = t["gecerlilik"] if "gecerlilik" not in o else gun(o["gecerlilik"]) if o["gecerlilik"] else None
        if son and son < tarih:
            n.append("gecerlilik_once")
        self._red(n)
        if "cari" in o:
            if o["cari"]:
                self._cari_var(o["cari"])
            t["cari"] = o["cari"]
        t["satirlar"], t["tarih"], t["gecerlilik"] = satirlar, tarih, son      # K5.4: numara değişmez

    def o_teklif_sil(self, o):
        t = self._diri("teklif", o["teklif"])
        self._red(self._teklif_kilidi(o["teklif"], red_de=False))              # N2: reddedilmiş teklif silinir
        t["silindi"] = True

    def o_teklif_geri_yukle(self, o):
        t = self._al("teklif", o["teklif"])
        if not t["silindi"]:
            raise SenaryoHatasi("teklif silinmemiş")
        self._red(self._ts_nedenleri())
        t["silindi"] = False

    def o_teklif_reddet(self, o):
        t = self._diri("teklif", o["teklif"])
        self._red(self._teklif_kilidi(o["teklif"]))
        t["red"] = True

    def o_ret_geri_al(self, o):
        t, n = self._diri("teklif", o["teklif"]), self._ts_nedenleri()
        if not t["red"]:
            n.append("reddedilmis_degil")
        self._red(n)
        t["red"] = False
        t["retDonus"] = t["kabul"]            # görünen adı SORU 3; işlemleri iki okumada da aynıdır

    def o_teklif_kabul(self, o):
        ad = o["teklif"]
        t = self._diri("teklif", ad)
        n = self._teklif_kilidi(ad)
        tarih = gun(o["tarih"])
        if t["gecerlilik"] and self.bugun > t["gecerlilik"] and not o.get("onay"):       # N3: siparişin tarihine değil bugüne bakılır
            n.append("sure_onayi")
        satirlar = copy.deepcopy(t["satirlar"])
        for satir, m in (o.get("miktarlar") or {}).items():
            if satir not in satirlar:
                raise SenaryoHatasi("teklifte olmayan satır: %s" % satir)
            m = miktar(m)
            if m > t["satirlar"][satir]["miktar"]:
                n.append("miktar_artisi")
            satirlar[satir]["miktar"] = m
        satirlar = {k: r for k, r in satirlar.items() if r["miktar"] > 0}
        if not satirlar:
            n.append("bos_kabul")
        self._red(n)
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
        t["kabul"], t["retDonus"] = True, False

    # ------------------------------ sipariş

    def _siparis_ekle(self, ad, cari, tarih, satirlar, teklif, para):
        self.siparisler[self._yeni_ad(ad)] = {"cari": cari, "tarih": tarih, "satirlar": satirlar, "teklif": teklif, "kapali": False, "silindi": False,
                                              "paraBirimi": para, "no": self._numara("siparis", tarih), "silinenSatir": set()}

    def o_siparis_yaz(self, o):
        n = self._ts_nedenleri()
        if not o.get("cari"):
            n.append("cari_zorunlu")
        elif o["cari"] not in self.cariler:
            n.append("cari_yok")
        satirlar = self._belge_satirlari(o["satirlar"])
        self._red(n)
        self._siparis_ekle(o["ad"], o["cari"], gun(o["tarih"]), satirlar, None, o.get("paraBirimi", "TL"))

    def o_siparis_duzenle(self, o):
        ad = o["siparis"]
        s, n = self._diri("siparis", ad), self._ts_nedenleri()
        if s["kapali"]:
            n.append("siparis_kapali")
        bagli = self._bagli_belgeler(ad)
        if "cari" in o and o["cari"] != s["cari"]:
            self._cari_var(o["cari"])
            if bagli:
                n.append("cari_degistirilemez")
        if "paraBirimi" in o and o["paraBirimi"] != s["paraBirimi"] and bagli:
            n.append("para_birimi_degistirilemez")
        yeni = self._belge_satirlari(o["satirlar"]) if "satirlar" in o else s["satirlar"]
        if s["silinenSatir"] & set(yeni):
            raise SenaryoHatasi("silinmiş sipariş satırının adı yeniden kullanılmış")
        for k, r in s["satirlar"].items():
            fat, tas = self._say(ad, k)                                        # iptal edilmiş / silinmiş fatura satırı bağlamaz (N5)
            if k not in yeni:
                if fat or tas:
                    n.append("faturali_satir_silinemez")
                continue
            if yeni[k]["miktar"] < r["miktar"] and yeni[k]["miktar"] < fat:    # N6: yalnız azaltılan satır
                n.append("faturalananin_altinda")
            if (fat or tas) and (yeni[k]["urun"], yeni[k]["birim"]) != (r["urun"], r["birim"]):
                n.append("faturali_satir_urunu")
        self._red(n)
        s["silinenSatir"] |= set(s["satirlar"]) - set(yeni)
        s["satirlar"] = yeni
        s["cari"] = o.get("cari", s["cari"])
        s["paraBirimi"] = o.get("paraBirimi", s["paraBirimi"])
        if "tarih" in o:
            s["tarih"] = gun(o["tarih"])      # K5.4: numara değişmez

    def o_kalani_kapat(self, o):
        s, n = self._diri("siparis", o["siparis"]), self._ts_nedenleri()
        if self.siparis_durumu(o["siparis"]) not in ("Açık", "Kısmen Faturalandı"):
            n.append("durum_uygun_degil")
        self._red(n)
        s["kapali"] = True

    def o_yeniden_ac(self, o):
        s, n = self._diri("siparis", o["siparis"]), self._ts_nedenleri()
        if not s["kapali"]:
            n.append("durum_uygun_degil")
        self._red(n)
        s["kapali"] = False

    def _ret_donusu_biter(self, s):
        if s["teklif"]:
            self.teklifler[s["teklif"]]["retDonus"] = False

    def o_siparis_sil(self, o):
        s, n = self._diri("siparis", o["siparis"]), self._ts_nedenleri()
        if self._bagli_belgeler(o["siparis"]):
            n.append("yasayan_fatura")
        self._red(n)
        s["silindi"] = True
        self._ret_donusu_biter(s)

    def o_siparis_geri_yukle(self, o):
        s, n = self._al("siparis", o["siparis"]), self._ts_nedenleri()
        if not s["silindi"]:
            raise SenaryoHatasi("sipariş silinmemiş")
        if s["teklif"]:
            t = self._al("teklif", s["teklif"])
            if self._teklifin_siparisi(s["teklif"]):
                n.append("baska_siparis_yasiyor")
            if not n and (t["red"] or t["silindi"]):
                raise Sus("teklifi sonradan reddedilmiş ya da silinmiş siparişi geri yükleme (SORU 2)")
        self._red(n)
        s["silindi"] = False
        self._ret_donusu_biter(s)

    # ------------------------------ fatura

    @staticmethod
    def _plan(p):
        if not p:
            return None
        return {"adet": int(p["adet"]), "ilkVade": gun(p["ilkVade"]), "aralik": int(p.get("aralik", 1))}

    def _fatura_satirlari(self, siparis, satirlar, toplam, n):
        """Satır listesi → {sipariş satırı: miktar}. Ürünü ya da birimi siparişinkinden başka olan satır bağsızdır (K3.8)."""
        bag, tutar, fiyatli = {}, Decimal(0), True
        for r in satirlar:
            m = miktar(r["miktar"])
            if m <= 0:
                raise SenaryoHatasi("fatura satırının miktarı sıfır")
            fiyat = r.get("birimFiyat")
            if r.get("satir") is not None:
                if r.get("siparis", siparis) != siparis:
                    n.append("karisik_siparis")
                    fiyatli = False
                    continue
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

    def _bag_urunu(self, siparis, bag):
        return {k: (self.siparisler[siparis]["satirlar"][k]["urun"], self.siparisler[siparis]["satirlar"][k]["birim"]) for k in bag}

    def _karsiligi_olan(self, f):
        """N5, N11: faturanın, siparişte ürünü ve birimiyle hâlâ duran satırları."""
        sr = self.siparisler[f["siparis"]]["satirlar"]
        return {k: m for k, m in f["bag"].items() if k in sr and (sr[k]["urun"], sr[k]["birim"]) == f["bagUrun"][k]}

    def _sipariste_yazilamaz(self, siparis, n):
        s = self._al("siparis", siparis)
        if s["silindi"]:
            n.append("siparis_silinmis")
        if s["kapali"]:
            n.append("siparis_kapali")

    def _numara_tarih(self, tarih, no=None):
        """N12: numara sırası ile tarih sırası uyuşmuyor mu? no: düzenlenen / geri yüklenen faturanın kendi numarası."""
        if no and tarih.year != no["yil"]:
            return True
        dizi = [(f["no"]["sira"], f["tarih"]) for f in self.faturalar.values()
                if f["no"] and not f["silindi"] and f["no"]["yil"] == tarih.year and not (no and f["no"]["sira"] == no["sira"])]
        if no is None:
            return bool(dizi) and max(dizi)[1] > tarih
        once, sonra = [x for x in dizi if x[0] < no["sira"]], [x for x in dizi if x[0] > no["sira"]]
        return bool(once) and max(once)[1] > tarih or bool(sonra) and min(sonra)[1] < tarih

    @staticmethod
    def _vade_once(f):
        vade = f["plan"]["ilkVade"] if f["plan"] else f["vade"]
        return bool(vade) and vade < f["tarih"]

    def _kayit_nedenleri(self, f, n, no=None):
        """Kaydedilmiş fatura olacak belgenin tarih denetimleri; taslakta bakılmaz (N12, N13)."""
        if self._numara_tarih(f["tarih"], no):
            n.append("numara_tarih_sirasi")
        if self._vade_once(f):
            n.append("vade_once")

    def _fatura_ekle(self, o, siparis, bag, toplam, cari, kaynak_satirlar, n):
        if o.get("tur", "fatura") not in ("fatura", "taslak"):
            raise SenaryoHatasi("tür: %s" % o["tur"])
        pesin, plan = kurus(o.get("pesin", 0)), self._plan(o.get("taksit"))
        if pesin > toplam or toplam <= 0:
            raise SenaryoHatasi("peşin / toplam")
        secim = o.get("onceAvansiDus")
        if secim is None:
            secim = bool(siparis)             # K7.4: siparişten kesilende işaretli gelir
        f = {"cari": cari, "siparis": siparis, "bag": bag, "bagUrun": self._bag_urunu(siparis, bag), "tarih": gun(o["tarih"]), "durum": o.get("tur", "fatura"),
             "silindi": False, "toplam": toplam, "pesin": pesin, "plan": plan, "vade": gun(o["vade"]) if o.get("vade") else None, "secim": bool(secim and plan),
             "dusen": 0, "satirlar": kaynak_satirlar, "no": None, "yazim": None}
        if f["durum"] == "fatura":
            self._kayit_nedenleri(f, n)
        self._red(n)
        ad = self._yeni_ad(o["ad"])
        if f["durum"] == "fatura":
            self._faturaya_don(f)
        self.faturalar[ad] = f
        self._birik(f, 1)

    def _faturaya_don(self, f, ad=None):
        """Numara ve yazılış sırası KAYDEDİLDİĞİ anda verilir (N12, N22); düşen avans da o an bulunur."""
        f["durum"], f["no"], f["yazim"] = "fatura", self._numara("fatura", f["tarih"]), self._sirala()
        self._avans_dus(f, haric=ad)

    def o_fatura_yaz(self, o):
        siparis, n = o.get("siparis"), []
        if siparis:
            s = self._al("siparis", siparis)
            if self.yenileme:
                n.append("yenileme")
            else:
                self._yil(n, gun(o["tarih"]))
            self._sipariste_yazilamaz(siparis, n)
            cari = o.get("cari", s["cari"])
            if cari != s["cari"]:
                n.append("cari_degistirilemez")
        else:
            self._yil(n, gun(o["tarih"]))
            if self.yenileme and o.get("tur") == "taslak":
                raise SenaryoHatasi("yenileme çalışmasında geçen yıla taslak yazma olay dilinde yok")
            cari = o["cari"]
            self._cari_var(cari)
        toplam = kurus(o["toplam"])
        bag = self._fatura_satirlari(siparis, o["satirlar"], toplam, n)
        if siparis and self._fazla_mi(siparis, bag, o.get("tur", "fatura")) and not o.get("onay"):
            n.append("fazla_onayi")
        self._fatura_ekle(o, siparis, bag, toplam, cari, o["satirlar"], n)

    def o_taslagi_kaydet(self, o):
        ad, n = o["fatura"], []
        f = self._diri("fatura", ad)
        if f["durum"] != "taslak":
            raise SenaryoHatasi("taslak değil: %s" % ad)
        if self.yenileme:
            n.append("yenileme")
        else:
            self._yil(n, f["tarih"])
        if f["bag"]:
            self._sipariste_yazilamaz(f["siparis"], n)
            if self._fazla_mi(f["siparis"], f["bag"], "fatura", haric=ad) and not o.get("onay"):
                n.append("fazla_onayi")
        self._kayit_nedenleri(f, n)
        self._red(n)
        self._birik(f, -1)
        self._faturaya_don(f, ad)
        self._birik(f, 1)

    def _iadeli(self, ad):
        return any(i["fatura"] == ad and not i["iptal"] for i in self.iadeler.values())

    def o_fatura_duzenle(self, o):
        ad, n = o["fatura"], []
        f = self._diri("fatura", ad)
        yeni = dict(f)
        if "tarih" in o:
            yeni["tarih"] = gun(o["tarih"])
        self._yil(n, f["tarih"], yeni["tarih"])
        if f["durum"] == "iptal":
            n.append("iptal_edilmis")
            self._red(n)
        if self._iadeli(ad):
            n.append("iade_var")
        siparis, taslak = f["siparis"], f["durum"] == "taslak"
        if self.yenileme and (taslak or set(o) - {"olay", "bugun", "fatura", "satirlar", "toplam", "onay", "bekle"}):
            raise SenaryoHatasi("yenileme çalışmasında yalnız kaydedilmiş faturanın satırları düzenlenir (N10)")
        if taslak and f["bag"] and self._al("siparis", siparis)["kapali"]:
            n.append("siparis_kapali")
        if "cari" in o and o["cari"] != f["cari"]:
            self._cari_var(o["cari"])
            yeni["cari"] = o["cari"]
            if f["bag"]:
                n.append("cari_degistirilemez")
        yeni["toplam"] = kurus(o["toplam"]) if "toplam" in o else f["toplam"]
        if "satirlar" in o:
            if "toplam" not in o:
                raise SenaryoHatasi("satır değişince toplam da verilir")
            yeni["bag"] = self._fatura_satirlari(siparis, o["satirlar"], yeni["toplam"], n)
            yeni["satirlar"] = o["satirlar"]
            if any(k not in f["bag"] for k in yeni["bag"]):
                raise SenaryoHatasi("düzenlenen faturaya siparişe bağlı satır eklenmez (N8)")
            yeni["bagUrun"] = self._bag_urunu(siparis, yeni["bag"])
            if self.yenileme and any(m > f["bag"][k] for k, m in yeni["bag"].items()):
                raise Sus("yenileme çalışmasında bağlı satırın miktarını artırma (N10: kapsam dışı)")
        if siparis and self._fazla_mi(siparis, yeni["bag"], f["durum"], haric=ad, eski_bag=None if taslak else f["bag"]) and not o.get("onay"):
            n.append("fazla_onayi")
        if "pesin" in o:
            yeni["pesin"] = kurus(o["pesin"])
        if "vade" in o:
            yeni["vade"] = gun(o["vade"]) if o["vade"] else None
        if "taksit" in o:
            yeni["plan"] = self._plan(o["taksit"])
            if f["plan"] and not yeni["plan"] and f["vade"] and "vade" not in o:
                raise SenaryoHatasi("taksitsize dönen, eskiden vadesi olan faturada vade açıkça verilir")
        if "onceAvansiDus" in o:
            yeni["secim"] = bool(o["onceAvansiDus"])
        elif yeni["plan"] and not f["plan"]:                                   # N17: ilk kayıttaki gibi gelir
            if siparis and not f["bag"]:
                raise Sus("bütün satırları siparişten kopmuş fatura sonradan taksitlenirken seçimin geliş hâli (SORU 4)")
            yeni["secim"] = bool(siparis)
        yeni["secim"] = bool(yeni["secim"] and yeni["plan"])
        if yeni["pesin"] > yeni["toplam"] or yeni["toplam"] <= 0:
            raise SenaryoHatasi("peşin / toplam")
        if not taslak:
            if yeni["plan"] and not f["plan"] and self._odeme_sayilmis(f, ad):
                n.append("odeme_sayilmis")
            self._kayit_nedenleri(yeni, n, f["no"])
        self._red(n)
        self._birik(f, -1)
        tasindi = yeni["cari"] != f["cari"]
        degisti = tasindi or any(yeni[a] != f[a] for a in ("toplam", "pesin", "plan", "secim"))
        f.update(yeni)
        if tasindi and not taslak:
            f["yazim"] = self._sirala()       # N22: yeni caride o an yazılmış gibi
        if not taslak:
            if degisti:                       # N18: yalnız tarihi değişen faturanın kartı ve düşen avansı AYNEN kalır
                self._avans_dus(f, haric=ad)
        self._birik(f, 1)

    def _odeme_sayilmis(self, f, ad):
        """N17: taksitsiz faturaya kendi peşini dışında para gitmiş mi (düzenlemeden önceki hâl)."""
        if ("cari", f["cari"]) in self.susan:
            raise Sus("iadeli carinin faturasına para sayılmış mı (kapsam dışı)")
        kalan, _ = dagit(self._yukumlulukler(f["cari"]), self._paralar(f["cari"]))
        return kalan[(ad, 0)] < f["toplam"] - f["pesin"]

    def o_fatura_iptal(self, o):
        f, n = self._diri("fatura", o["fatura"]), []
        self._yil(n, f["tarih"])
        if f["durum"] == "iptal":
            n.append("zaten_iptal")
        if f["durum"] == "taslak":
            n.append("taslak_iptal")
        if self._iadeli(o["fatura"]):
            n.append("iade_var")
        self._red(n)
        self._birik(f, -1)
        f["durum"] = "iptal"

    def o_fatura_sil(self, o):
        f, n = self._diri("fatura", o["fatura"]), []
        self._yil(n, f["tarih"])
        if f["durum"] == "iptal":
            n.append("iptal_edilmis")
        if self._iadeli(o["fatura"]):
            n.append("iade_var")
        self._red(n)
        self._birik(f, -1)
        f["silindi"] = True

    def o_fatura_geri_yukle(self, o):
        ad, n = o["fatura"], []
        f = self._al("fatura", ad)
        if not f["silindi"]:
            raise SenaryoHatasi("fatura silinmemiş")
        self._yil(n, f["tarih"])
        taslak, bag = f["durum"] == "taslak", f["bag"]
        if taslak and self.yenileme:
            raise SenaryoHatasi("yenileme çalışmasında geçen yılın taslağı olay dilinde yok")
        if bag:
            s = self._al("siparis", f["siparis"])
            if s["silindi"]:
                n.append("siparis_silinmis")
            elif s["cari"] != f["cari"]:
                raise Sus("siparişin carisi değiştikten sonra silinmiş faturasını geri yükleme (SORU 1)")
            bag = self._karsiligi_olan(f)
            if self._fazla_mi(f["siparis"], bag, f["durum"], haric=ad) and not o.get("onay"):
                n.append("fazla_onayi")       # N7: taslakta taslak kuralı
        if not taslak and self._numara_tarih(f["tarih"], f["no"]):
            n.append("numara_tarih_sirasi")
        self._red(n)
        f["silindi"], f["bag"] = False, bag   # N18, N22: kartı, düşen avansı ve yazılış sırası aynen döner
        self._birik(f, 1)

    def o_fatura_kopyala(self, o):
        """K3.7, N11: kopya / tekrar bağ taşımaz; iptal edilmiş siparişli faturanın KOPYASI, karşılığı duran satırlarıyla taşır."""
        k, n = self._diri("fatura", o["fatura"]), []
        tekrar = o.get("yol", "kopya") == "tekrar"
        if k["durum"] == "iptal" and tekrar:
            n.append("iptal_edilmis")
        if o.get("taksit") and "onceAvansiDus" not in o:
            raise SenaryoHatasi("taksitli kopyada 'Önce Avansı Düş' açıkça verilir")
        siparis, bag = None, {}
        if k["durum"] == "iptal" and k["bag"] and not tekrar:
            s = self._al("siparis", k["siparis"])
            if not s["silindi"] and s["cari"] == k["cari"]:
                bag = self._karsiligi_olan(k)
        if bag:
            siparis = k["siparis"]
            self._sipariste_yazilamaz(siparis, n)
            if self._fazla_mi(siparis, bag, o.get("tur", "fatura")) and not o.get("onay"):
                n.append("fazla_onayi")
        if bag and self.yenileme:
            n.append("yenileme")
        else:
            self._yil(n, gun(o["tarih"]))
            if self.yenileme and o.get("tur") == "taslak":
                raise SenaryoHatasi("yenileme çalışmasında geçen yıla taslak yazma olay dilinde yok")
        self._fatura_ekle(o, siparis, bag, k["toplam"], k["cari"], k["satirlar"], n)

    def _iade_gunu(self, *tarihler):
        if self.yenileme or self.kesim and any(t <= self.kesim for t in tarihler):
            raise SenaryoHatasi("devredilmiş yılın faturasından / iadesinden işlem olay dilinde yok")

    def o_iade(self, o):
        f = self._diri("fatura", o["fatura"])
        if f["durum"] != "fatura":
            raise SenaryoHatasi("iade yalnız kaydedilmiş faturadan")
        self._iade_gunu(gun(o["tarih"]), f["tarih"])
        self.iadeler[self._yeni_ad(o["ad"])] = {"fatura": o["fatura"], "tarih": gun(o["tarih"]), "iptal": False}
        self.susan[("cari", f["cari"])] = "iade kapora kapsamının dışında"

    def o_iade_iptal(self, o):
        i = self._al("iade", o["iade"])
        self._iade_gunu(i["tarih"])
        if i["iptal"]:
            raise Red("zaten_iptal")
        i["iptal"] = True

    # ------------------------------ yıl sonu

    def o_yil_sonu_devri(self, o):
        if self.kesim:
            raise SenaryoHatasi("ikinci devir")
        kesim = gun(o["kesim"])
        if any(f["durum"] == "taslak" and not f["silindi"] and f["tarih"] <= kesim for f in self.faturalar.values()):
            raise Red("kesim_oncesi_taslak")
        self.kesim = kesim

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
        """→ [(vade, tutar)]; tutar 0 ise kart yoktur (K7.8)."""
        if tutar == 0:
            return []
        return [(ay_ekle(plan["ilkVade"], i * plan["aralik"]), p) for i, p in enumerate(bol(tutar, plan["adet"]))]

    def _yukumlulukler(self, cari, haric=None):
        """Carinin yaşayan borçları: [((ad, parça no), belge günü, vade, yazılış sırası, tutar)]. Parça 0 düşen kısım / taksitsiz borç, 1… taksitler."""
        sonuc = []
        for ad, b in self.borclar.items():
            if b["cari"] != cari or b["silindi"]:
                continue
            if b["plan"]:
                sonuc += [((ad, i + 1), b["tarih"], v, b["yazim"], t) for i, (v, t) in enumerate(self._taksitle(b["plan"], b["tutar"]))]
            else:
                sonuc.append(((ad, 0), b["tarih"], b["vade"] or b["tarih"], b["yazim"], b["tutar"]))
        for ad, f in self.faturalar.items():
            if ad == haric or f["cari"] != cari or f["silindi"] or f["durum"] != "fatura":
                continue
            net = f["toplam"] - f["pesin"]
            if f["plan"]:
                sonuc.append(((ad, 0), f["tarih"], f["tarih"], f["yazim"], f["dusen"]))
                sonuc += [((ad, i + 1), f["tarih"], v, f["yazim"], t) for i, (v, t) in enumerate(self._taksitle(f["plan"], net - f["dusen"]))]
            else:
                sonuc.append(((ad, 0), f["tarih"], f["vade"] or f["tarih"], f["yazim"], net))
        return sonuc

    def _paralar(self, cari):
        return [(t["tarih"], t["tutar"]) for t in self.tahsilatlar.values() if t["cari"] == cari and not t["silindi"]]

    def _avans_dus(self, f, haric=None):
        """K7.6: fatura taksitsiz ve vadesi kendi günü olan tek borç olsaydı, fatura gününe kadar alınmış paradan ona düşecek tutar.
        haric: faturanın kendi adı; kendi taksitleri sıraya GİRMEZ (IKINCI-GOZ B1)."""
        f["dusen"] = 0
        if not (f["plan"] and f["secim"]):
            return
        borclar = self._yukumlulukler(f["cari"], haric)
        net = f["toplam"] - f["pesin"]
        borclar = borclar + [(("BU", 0), f["tarih"], f["tarih"], f["yazim"], net)]
        paralar = [(g, t) for g, t in self._paralar(f["cari"]) if g <= f["tarih"]]
        kalan, _ = dagit(borclar, paralar, son_gun=f["tarih"])
        f["dusen"] = net - kalan[("BU", 0)]

    def cari_borcu(self, cari):
        borc = sum(b[4] for b in self._yukumlulukler(cari))
        belge = sum(b["tutar"] for b in self.borclar.values() if b["cari"] == cari and not b["silindi"])
        belge += sum(f["toplam"] - f["pesin"] for f in self.faturalar.values() if f["cari"] == cari and not f["silindi"] and f["durum"] == "fatura")
        if self.iki_yol and borc != belge:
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
                d = self.teklif_durumu(ad)
                bilinmez = t["retDonus"] and d == "Kabul Edildi, Siparişi Yok"       # SORU 3
                c["teklifler"][ad] = {"durum": None if bilinmez else d, "no": t["no"]}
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
        kalan, avans = dagit(self._yukumlulukler(cari), self._paralar(cari))
        borc = self.cari_borcu(cari)
        c["cariler"][cari] = {"borc": None if neden else tutar_yaz(borc), "avans": None if neden else tutar_yaz(avans)}
        if neden:
            c["cariler"][cari]["sus"] = neden
        elif self.iki_yol and sum(kalan.values()) - avans != borc:
            raise IkiYolAyrildi("%s: açıklar − avans %s, borç %s" % (cari, sum(kalan.values()) - avans, borc))

        def oku(anahtar):
            return None if neden else tutar_yaz(kalan[anahtar])

        def taksit_yaz(ad, plan, tutar):
            return [{"vade": v.isoformat(), "tutar": tutar_yaz(t), "kalan": oku((ad, i + 1))} for i, (v, t) in enumerate(self._taksitle(plan, tutar))]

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
                    d["dusenAvans"] = None if neden else tutar_yaz(f["dusen"])
                    d["taksitlenecek"] = None if neden else tutar_yaz(net - f["dusen"])
                    d["dusenKisimKalan"] = oku((ad, 0))
                    d["taksitler"] = None if neden else taksit_yaz(ad, f["plan"], net - f["dusen"])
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
            esit(yer + " neden", sorted([b["neden"]] if isinstance(b["neden"], str) else b["neden"]), sorted(r["nedenler"]))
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
                if k in ("durum", "siparis"):
                    esit("%s %s %s" % (yer, ad, k), x, f.get(k))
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
