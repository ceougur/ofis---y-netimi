#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Teklif / sipariş kâhininin programsız öz denetimi. Program AÇILMAZ.

  python3 -I test/bagimsiz/siparis/oz-test.py [--tohum 20] [--islem 150]

1. Elle senaryolar (senaryolar/*.json): elle hesaplanmış `bekle` değerleri ↔ model.
2. Mutasyon: model.py'nin bir kuralı metinde bozulur; en az bir elle senaryoda DEĞER farkı çıkmalı (çökme yakalama sayılmaz).
3. Rastgele dizi (uretici.py): reddedilen olay hiçbir şeyi değiştirmez; kalan iki yoldan aynı (model içinde); para sırası bu dosyada AYRI yazılmış ikinci
   bir hesapla (para para, borç borç) aynı; düşen avans + taksitler + peşin = fatura toplamı; devirli dizi = devirsiz ikizi.
"""
import argparse
import copy
import glob
import importlib.util
import json
import os
import sys
import types
from collections import Counter

sys.dont_write_bytecode = True
BURASI = os.path.dirname(os.path.abspath(__file__))


def yukle(ad, dosya):
    s = importlib.util.spec_from_file_location(ad, os.path.join(BURASI, dosya))
    m = importlib.util.module_from_spec(s)
    s.loader.exec_module(m)
    return m


U = yukle("kahin_siparis_uretici", "uretici.py")
M = U.M
with open(os.path.join(BURASI, "model.py"), encoding="utf-8") as _d:
    KAYNAK = _d.read()

SURE = 't["gecerlilik"] and self.bugun > t["gecerlilik"]:'
SAY = 'if ad == haric or f["siparis"] != siparis or f["silindi"]:'
SECIM_HESABI = 'if g <= f["tarih"]]'
# (ad, bozulan kural, [(eski metin, yeni metin), ...])
MUTASYONLAR = [
    ("m01", "K2.1 geçerlilik gününün kendisi geçersiz", [(SURE, SURE.replace(">", ">="))]),
    ('m02', 'K2.1 son günün kabulü onay ister', [('self.bugun > t["gecerlilik"] and not o', 'self.bugun >= t["gecerlilik"] and not o')]),
    ('m03', 'K2.3 siparişe dönmüş teklif kilitsiz', [('            n.append("siparise_donmus")', '            pass')]),
    ('m04', 'K2.4 kabulde miktar 0,001 artırılabilir', [('if m > t["satirlar"][satir]["miktar"]:', 'if m > t["satirlar"][satir]["miktar"] + 1:')]),
    ("m05", "K2.4 kabul teklifin aslını değiştirir", [('copy.deepcopy(t["satirlar"])', 't["satirlar"]')]),
    ("m06", "K3.3 taslak faturalanan sayılır", [("tas += m", "fat += m")]),
    ("m07", "K3.2 kalan eksi gösterilir", [('kalan = max(0, r["miktar"] - fat)', 'kalan = r["miktar"] - fat')]),
    ("m08", "K4.1 bir satırın fazlası öbürünün kalanını kapatır", [('all(max(0, r["miktar"] - self._say(ad, k)[0]) == 0 for k, r in s["satirlar"].items())',
                                                                   'sum(r["miktar"] - self._say(ad, k)[0] for k, r in s["satirlar"].items()) <= 0')]),
    ("m09", "K3.4 iptal edilen fatura kalandan düşmeye devam eder", [('            if f["durum"] == "fatura":\n                fat += m', '            if f["durum"] in ("fatura", "iptal"):\n                fat += m')]),
    ("m10", "K3.4 silinen fatura sayılır", [(SAY, 'if ad == haric or f["siparis"] != siparis:')]),
    ("m11", "K3.9 taslak yazarken öbür taslaklar sayılmaz", [('(tas if durum == "taslak" else 0)', "0")]),
    ("m12", "K3.9 fatura yazarken taslaklar da sayılır", [('(tas if durum == "taslak" else 0)', "tas")]),
    ("m13", "K3.10 düzenlemede artmayan satır da sorulur", [("if eski_bag is not None and m <= eski_bag.get(satir, 0):", "if False:")]),
    ("m14", "K3.9 belge kendini de sayar", [(SAY, 'if f["siparis"] != siparis or f["silindi"]:')]),
    ("m15", "K3.9 fazla sınırı bir binde kayık", [('if toplam > self.siparisler[siparis]["satirlar"][satir]["miktar"]:', 'if toplam > self.siparisler[siparis]["satirlar"][satir]["miktar"] + 1:')]),
    ("m16", "K3.6 iade kalana döner", [('self.susan[("cari", f["cari"])] = "iade', 'f["bag"] = {k: v - 1000 for k, v in f["bag"].items()}\n        self.susan[("cari", f["cari"])] = "iade')]),
    ('m17', 'K3.7 her kopya bağ taşır', [('if k["durum"] == "iptal" and k["bag"] and not tekrar:', 'if k["bag"]:')]),
    ('m18', 'K3.7 iptal edilmişin kopyası bağ taşımaz', [('if k["durum"] == "iptal" and k["bag"] and not tekrar:', 'if False:')]),
    ("m19", "K3.8 ürünü değişen satır kopmaz", [('if r.get("urun", sr["urun"]) == sr["urun"] and', "if")]),
    ("m20", "K3.8 birimi değişen satır kopmaz", [(' and r.get("birim", sr["birim"]) == sr["birim"]:', ":")]),
    ('m21', 'K3.11 geri yüklemede fazla sorulmaz', [('if self._fazla_mi(f["siparis"], bag, f["durum"], haric=ad) and not o.get("onay"):', 'if False:')]),
    ('m22', 'K4.4 kapalı siparişe fatura yazılır', [('            n.append("siparis_silinmis")\n        if s["kapali"]:\n            n.append("siparis_kapali")', '            n.append("siparis_silinmis")')]),
    ("m23", "K4.2 kapatılan her siparişin adı Kapatıldı", [('return "Kapatıldı" if faturali else "İptal Edildi"', 'return "Kapatıldı"')]),
    ("m24", "K4.2 tamamlanmış sipariş kapatılır", [('not in ("Açık", "Kısmen Faturalandı")', 'not in ("Açık", "Kısmen Faturalandı", "Tamamlandı")')]),
    ("m25", "K4.7 Siparişte kapatılmışı da sayar", [('if not s["kapali"] and not s["silindi"]:', 'if not s["silindi"]:')]),
    ("m26", "K4.7 Siparişte silinmişi de sayar", [('if not s["kapali"] and not s["silindi"]:', 'if not s["kapali"]:')]),
    ('m27', 'K4.5 miktar faturalananın altına iner', [('yeni[k]["miktar"] < fat:', 'yeni[k]["miktar"] < fat - 1:')]),
    ("m28", "K4.5 taslaktaki satır silinir", [("if fat or tas:", "if fat:")]),
    ("m29", "K4.6 taslağı olan sipariş silinir", [('if self._bagli_belgeler(o["siparis"]):', 'if self._bagli_belgeler(o["siparis"], ("fatura",)):')]),
    ('m30', 'K4.6 teklifin ikinci siparişi geri yüklenir', [('n.append("baska_siparis_yasiyor")', 'pass')]),
    ('m31', 'K4.6 siparişi silinmiş fatura geri yüklenir', [('                n.append("siparis_silinmis")\n            elif', '                pass\n            elif')]),
    ("m32", "K5.1 numara yazıldığı günün yılından", [('self._numara("teklif", t)', 'self._numara("teklif", self.bugun)')]),
    ('m33', 'K5.2 silinen numara yeniden verilir', [('# N2: reddedilmiş teklif silinir\n', '# N2\n        self.sayac[("teklif", t["no"]["yil"])] -= 1\n')]),
    ("m34", "K6.1 geçen yılın faturası sayılmaz", [(SAY, SAY[:-1] + ' or (self.kesim and f["tarih"] <= self.kesim):')]),
    ('m35', 'K6.2, N10 yenilemede teklif / sipariş yazılır', [('return ["yenileme"] if self.yenileme else []', 'return []')]),
    ('m36', 'K7.2 sıra belge tarihine göre', [('key=lambda b: (b[2], b[1], b[3], b[0][1])', 'key=lambda b: (b[1], b[2], b[3], b[0][1])')]),
    ('m37', 'K7.2 eşit vadede yeni belge önce', [('key=lambda b: (b[2], b[1], b[3], b[0][1])', 'key=lambda b: (b[2], -b[1].toordinal(), b[3], b[0][1])')]),
    ('m38', 'K7.2 günü gelmemiş taksitler sıraya girmez', [('d = min(para, kalan[b[0]])', 'd = min(para, kalan[b[0]]) if b[2] <= g else 0')]),
    ('m39', 'K7.3 kapanmış borç sonraki borç yüzünden açılır', [('acik = sorted(acik + dogan,', 'acik = sorted([b for b in borclar if kalan[b[0]]],')]),
    ('m40', 'K7.3 aynı günde para önce sayılır', [('        avans = ode(avans, sorted(dogan, key=lambda b: (b[3], b[0][1])))\n', '        avans = ode(avans + ode(sum(t for tg, t in tahsilatlar if tg == g), acik), sorted(dogan, key=lambda b: (b[3], b[0][1])))\n'), ('        avans += ode(sum(t for tg, t in tahsilatlar if tg == g), acik)\n', '')]),
    ("m41", "K7.4 seçim siparişsizde de işaretli gelir", [("secim = bool(siparis)", "secim = True")]),
    ("m42", "K7.4 seçim siparişlide işaretsiz gelir", [("secim = bool(siparis)", "secim = False")]),
    ("m43", "K7.6 fatura günü alınan para sayılmaz", [(SECIM_HESABI, 'if g < f["tarih"]]')]),
    ("m44", "K7.6 sonradan alınan para da kaporadır", [(SECIM_HESABI, "if True]"), (', paralar, son_gun=f["tarih"])', ", paralar)")]),
    ("m45", "K7.6 eski borca bakılmaz", [("borclar = borclar + [", "borclar = [")]),
    ("m46", "K7.6 sınır peşin düşülmemiş toplam", [('        net = f["toplam"] - f["pesin"]\n        borclar = borclar', '        net = f["toplam"]\n        borclar = borclar')]),
    ('m47', 'K7.7 düşen kısmın vadesi ilk taksit', [('sonuc.append(((ad, 0), f["tarih"], f["tarih"], f["yazim"], f["dusen"]))', 'sonuc.append(((ad, 0), f["tarih"], f["plan"]["ilkVade"], f["yazim"], f["dusen"]))')]),
    ("m48", "K7.8 kuruş farkı ilk taksitte", [("[pay] * (adet - 1) + [tutar - pay * (adet - 1)]", "[tutar - pay * (adet - 1)] + [pay] * (adet - 1)")]),
    ('m49', 'K7.9 hiçbir şey değişmese de kart yeniden bölünür', [('            if degisti:                       # N18', '            if True:                       # N18')]),
    ('m50', 'K7.9 toplam değişince düşen avans eski kalır', [('            if degisti:                       # N18', '            if False:                       # N18')]),
    ("m51", "K7.9 peşin değişikliği sayılmaz", [('for a in ("toplam", "pesin", "plan", "secim")', 'for a in ("toplam", "plan", "secim")')]),
    ('m52', 'K7.5 taksitlenecekten peşin düşülmez', [('d["taksitlenecek"] = None if neden else tutar_yaz(net - f["dusen"])', 'd["taksitlenecek"] = None if neden else tutar_yaz(f["toplam"] - f["dusen"])')]),
    ('m53', 'N1 siparişi silinmiş teklif kilitli kalır', [('        if self._teklifin_siparisi(ad):\n            n.append', '        if self._teklifin_siparisi(ad) or self.teklifler[ad]["kabul"]:\n            n.append')]),
    ('m54', 'N2 reddedilmiş teklif silinmez', [('self._teklif_kilidi(o["teklif"], red_de=False)', 'self._teklif_kilidi(o["teklif"])')]),
    ('m55', 'N3 geçerlilik siparişin tarihine göre', [('self.bugun > t["gecerlilik"] and not o', 'tarih > t["gecerlilik"] and not o')]),
    ('m56', 'N3 düzenlemede geçerlilik tarihten önce olabilir', [('if son and son < tarih:', 'if False:')]),
    ('m57', 'N4 tamamlanmış sipariş düzenlenmez', [('        bagli = self._bagli_belgeler(ad)\n        if "cari" in o and', '        if self.siparis_durumu(ad) == "Tamamlandı":\n            n.append("siparis_kapali")\n        bagli = self._bagli_belgeler(ad)\n        if "cari" in o and')]),
    ('m58', 'N5 faturalı satırın ürünü değişir', [('if (fat or tas) and (yeni[k]["urun"]', 'if False and (yeni[k]["urun"]')]),
    ('m59', 'N5 karşılığı kalmayan satır bağlı döner', [('if k in sr and (sr[k]["urun"], sr[k]["birim"]) == f["bagUrun"][k]}', 'if k in sr}')]),
    ('m60', 'N6 azaltılmayan satır da faturalanana bakar', [('if yeni[k]["miktar"] < r["miktar"] and yeni', 'if yeni')]),
    ('m61', 'N7 silinmiş taslakta fazla sorusu fatura kuralıyla', [('self._fazla_mi(f["siparis"], bag, f["durum"], haric=ad)', 'self._fazla_mi(f["siparis"], bag, "fatura", haric=ad)')]),
    ('m62', 'N7 kapalı siparişin taslağı düzenlenir', [('if taslak and f["bag"] and self._al("siparis", siparis)["kapali"]:', 'if False:')]),
    ('m63', 'N9 kesim gününün kendisi açık', [('elif self.kesim and any(t <= self.kesim', 'elif self.kesim and any(t < self.kesim')]),
    ('m64', 'N9 kesimden eski taslakla devir yapılır', [('            raise Red("kesim_oncesi_taslak")', '            pass')]),
    ('m65', 'N10 yenilemede siparişten fatura kesilir', [('            s = self._al("siparis", siparis)\n            if self.yenileme:\n                n.append("yenileme")', '            s = self._al("siparis", siparis)\n            if self.yenileme:\n                pass')]),
    ('m66', 'N11 iadeli faturaya dokunulur', [('return any(i["fatura"] == ad and not i["iptal"] for i in self.iadeler.values())', 'return False')]),
    ('m67', 'N11 carisi değişmiş siparişe kopya bağlanır', [('if not s["silindi"] and s["cari"] == k["cari"]:', 'if not s["silindi"]:')]),
    ('m68', 'N11 iptal edilmiş fatura silinir', [('            n.append("iptal_edilmis")\n        if self._iadeli(o["fatura"]):', '            pass\n        if self._iadeli(o["fatura"]):')]),
    ('m69', 'N12 silinmiş fatura da sırada sayılır', [('if f["no"] and not f["silindi"] and', 'if f["no"] and')]),
    ('m70', 'N12 iptal edilmiş fatura sırada sayılmaz', [('if f["no"] and not f["silindi"] and', 'if f["no"] and not f["silindi"] and f["durum"] != "iptal" and')]),
    ('m71', 'N12 düzenlemede bir sonraki faturaya bakılmaz', [(' or bool(sonra) and min(sonra)[1] < tarih', '')]),
    ('m72', 'N13 ilk vade fatura günü de reddedilir', [('return bool(vade) and vade < f["tarih"]', 'return bool(vade) and vade <= f["tarih"]')]),
    ('m73', 'N13 taslak yazılırken de bakılır', [('        if f["durum"] == "fatura":\n            self._kayit_nedenleri(f, n)', '        if True:\n            self._kayit_nedenleri(f, n)')]),
    ('m74', 'N14 iptal edilenin peşini alacak kalır', [('return belge - sum(t for _, t in self._paralar(cari))', 'return belge - sum(t for _, t in self._paralar(cari)) - sum(f["pesin"] for f in self.faturalar.values() if f["cari"] == cari and (f["silindi"] or f["durum"] == "iptal"))')]),
    ('m75', 'N15 taksit payı en yakına yuvarlanır', [('pay = tutar // adet', 'pay = (2 * tutar + adet) // (2 * adet)')]),
    ('m76', "N16 vade günü 28'e çekilir", [('min(g.day, son)', 'min(g.day, 28)')]),
    ('m77', 'N17 para sayılmış fatura taksitlenir', [('n.append("odeme_sayilmis")', 'pass')]),
    ('m78', 'N17 kendi peşini de engel sayılır', [('return kalan[(ad, 0)] < f["toplam"] - f["pesin"]', 'return kalan[(ad, 0)] < f["toplam"]')]),
    ('m79', 'N17 sonradan taksitlemede seçim işaretsiz gelir', [('            yeni["secim"] = bool(siparis)', '            yeni["secim"] = False')]),
    ('m80', 'N18 yalnız tarihi değişende düşen avans yeniden bulunur', [('for a in ("toplam", "pesin", "plan", "secim")', 'for a in ("toplam", "pesin", "plan", "secim", "tarih")')]),
    ('m81', 'N18 carisi değişende düşen avans eski kalır', [('degisti = tasindi or any', 'degisti = any')]),
    ('m82', 'N19 düşen kısım kendi ilk taksitinden sonra', [('key=lambda b: (b[2], b[1], b[3], b[0][1])', 'key=lambda b: (b[2], b[1], b[3], -b[0][1])')]),
    ('m83', 'N20 eşitlikte sonra yazılan önce', [('key=lambda b: (b[2], b[1], b[3], b[0][1])', 'key=lambda b: (b[2], b[1], -b[3], b[0][1])')]),
    ('m84', 'N21 bekleyen avans vade sırasıyla gider', [('        avans = ode(avans, sorted(dogan, key=lambda b: (b[3], b[0][1])))\n', '        avans = ode(avans, sorted(dogan, key=lambda b: (b[2], b[3], b[0][1])))\n')]),
    ('m85', 'N22 düzenlenen borç sona gider', [('b["tarih"], b["vade"] = yeni, vade\n', 'b["tarih"], b["vade"], b["yazim"] = yeni, vade, self._sirala()\n')]),
    ('m86', 'N22 geri yüklenen fatura sona gider', [('f["silindi"], f["bag"] = False, bag ', 'f["yazim"], f["silindi"], f["bag"] = self._sirala(), False, bag ')]),
    ('m87', 'N22 carisi değişen fatura eski sırasını korur', [('if tasindi and not taslak:', 'if False:')]),
    ('m88', 'N22 taslak yazıldığı andaki sırayı alır', [('"no": None, "yazim": None}', '"no": None, "yazim": self._sirala()}'), ('f["durum"], f["no"], f["yazim"] = "fatura", self._numara("fatura", f["tarih"]), self._sirala()', 'f["durum"], f["no"] = "fatura", self._numara("fatura", f["tarih"])')]),
    ('m89', 'N23 yalnız ilk neden yazılır', [('raise Red(*dict.fromkeys(n))', 'raise Red(n[0])')]),
]


def senaryolar():
    for yol in sorted(glob.glob(os.path.join(BURASI, "senaryolar", "*.json"))):
        with open(yol, encoding="utf-8") as d:
            yield json.load(d)


def elle(liste):
    hata = degerler = 0
    for s in liste:
        fark, sayi = M.denetle(s, M.yurut(s["olaylar"]))
        degerler += sayi
        for f in fark:
            print("  KIRMIZI", f)
        hata += len(fark)
    print("1. elle senaryo: %d dosya, %d değer, %d fark" % (len(liste), degerler, hata))
    return hata, degerler


def mutasyon(liste):
    yasayan = 0
    for ad, kural, degisim in MUTASYONLAR:
        kaynak = KAYNAK
        for eski, yeni in degisim:
            if kaynak.count(eski) != 1:
                raise SystemExit("%s: bozulacak metin %d kez bulundu: %s" % (ad, kaynak.count(eski), eski))
            kaynak = kaynak.replace(eski, yeni)
        mod = types.ModuleType("mutant")
        exec(compile(kaynak, ad, "exec"), mod.__dict__)
        degerle, cokme = [], []
        for s in liste:
            m, cikti, durdu = mod.Model(iki_yol=False), [], None
            for i, o in enumerate(s["olaylar"]):
                try:
                    cikti.append({"sira": i + 1, "olay": o["olay"], **m.uygula(o), "durum": m.durum()})
                except Exception as h:  # noqa: BLE001 — mutant yoldan çıkınca senaryonun devamı kurulamaz; buraya kadarki DEĞERLERE bakılır
                    durdu = "%s (%s)" % (s["ad"].split("-")[0], type(h).__name__)
                    break
            fark, _ = mod.denetle(s, cikti)
            if fark:
                degerle.append(s["ad"].split("-")[0])
            elif durdu:
                cokme.append(durdu)
        yasayan += not degerle
        print("  %s %-9s %s → %s%s" % (ad, "yakalandı" if degerle else "YAŞIYOR", kural, " ".join(degerle), " · çökme: " + ", ".join(cokme) if cokme else ""))
    print("2. mutasyon: %d, yakalanan %d, yaşayan %d" % (len(MUTASYONLAR), len(MUTASYONLAR) - yasayan, yasayan))
    return yasayan


# ------------------------------ ikinci para hesabı (model.dagit'ten ayrı düzen: tek tek para, tek tek borç)

def saf(borclar, paralar):
    """borclar: [[(ad, parça), belge, vade, tutar, yazılış]] · paralar: [[gün, tutar]] → {(ad, parça): kalan}, artan. Doğan borca kese yazılış sırasıyla (N21)."""
    olay = [(b[1], 0, b[4], b[0][1], i) for i, b in enumerate(borclar)] + [(p[0], 1, 0, 0, i) for i, p in enumerate(paralar)]
    kalan = [b[3] for b in borclar]
    dogan, kese = [], 0
    for _, tur, _, _, i in sorted(olay):
        if tur == 0:
            v = min(kese, kalan[i])
            kese -= v
            kalan[i] -= v
            dogan.append(i)
        else:
            para = paralar[i][1]
            while para:
                acik = [j for j in dogan if kalan[j]]
                if not acik:
                    break
                j = min(acik, key=lambda q: (borclar[q][2], borclar[q][1], borclar[q][4], borclar[q][0][1]))
                v = min(para, kalan[j])
                kalan[j] -= v
                para -= v
            kese += para
    return {b[0]: k for b, k in zip(borclar, kalan)}, kese


def cari_borclari(m, d, cari, haric=None):
    """Borç listesi modelin iç hesabından değil, ÇIKTISINDAKİ taksitlerden kurulur."""
    k = []
    for ad, b in m.borclar.items():
        if b["cari"] != cari or b["silindi"]:
            continue
        if b["plan"]:
            k += [[(ad, i), b["tarih"], M.gun(t["vade"]), M.kurus(t["tutar"]), b["yazim"]] for i, t in enumerate(d["digerBorclar"][ad]["taksitler"], 1)]
        else:
            k.append([(ad, 0), b["tarih"], b["vade"] or b["tarih"], b["tutar"], b["yazim"]])
    for ad, f in m.faturalar.items():
        if ad == haric or f["cari"] != cari or f["silindi"] or f["durum"] != "fatura":
            continue
        c = d["faturalar"][ad]
        if f["plan"]:
            k.append([(ad, 0), f["tarih"], f["tarih"], M.kurus(c["dusenAvans"]), f["yazim"]])
            k += [[(ad, i), f["tarih"], M.gun(t["vade"]), M.kurus(t["tutar"]), f["yazim"]] for i, t in enumerate(c["taksitler"], 1)]
        else:
            k.append([(ad, 0), f["tarih"], f["vade"] or f["tarih"], f["toplam"] - f["pesin"], f["yazim"]])
    return k


def rastgele(tohum, islem, sayac):
    s = U.senaryo(tohum, islem)
    m, hata, onceki, son = M.Model(), [], None, None
    for i, o in enumerate(s["olaylar"]):
        r = m.uygula(o)
        d = m.durum()
        sayac["olay"] += 1
        sayac[r["sonuc"]] += 1
        yer = "tohum %d olay %d %s" % (tohum, i + 1, o["olay"])
        if r["sonuc"] == "sus":
            hata.append(yer + ": üretici susulacak olay üretti")
        if r["sonuc"] == "red" and onceki is not None:
            gun_farki = copy.deepcopy(d)
            for ad, t in gun_farki.get("teklifler", {}).items():          # gün ilerlemesi yalnız Bekliyor → Süresi Doldu yapar
                if t.get("durum") == "Süresi Doldu" and onceki["teklifler"][ad]["durum"] == "Bekliyor":
                    t["durum"] = "Bekliyor"
            if gun_farki != onceki:
                hata.append(yer + ": reddedilen olay durumu değiştirdi")
        onceki = d
        if "sus" in d:
            continue
        son = d
        for cari in [c for c in m.cariler if c != "M3"]:
            bor = cari_borclari(m, d, cari)
            par = [[t["tarih"], t["tutar"]] for t in m.tahsilatlar.values() if t["cari"] == cari and not t["silindi"]]
            kal, artan = saf(bor, par)
            sayac["cari"] += 1
            if M.tutar_yaz(artan) != d["cariler"][cari]["avans"] or M.tutar_yaz(sum(b[3] for b in bor) - sum(p[1] for p in par)) != d["cariler"][cari]["borc"]:
                hata.append("%s: %s avans / borç ikinci hesapla ayrı" % (yer, cari))
            for (ad, n), v in kal.items():
                c = d["faturalar"].get(ad) or d["digerBorclar"][ad]
                mv = c["taksitler"][n - 1]["kalan"] if n else c.get("dusenKisimKalan", c.get("kalan"))
                sayac["kalem"] += 1
                if mv != M.tutar_yaz(v):
                    hata.append("%s: %s/%d kalan model %s, ikinci hesap %s" % (yer, ad, n, mv, M.tutar_yaz(v)))
        for ad, f in m.faturalar.items():
            c = d["faturalar"][ad]
            if f["durum"] == "fatura" and not f["silindi"] and f["plan"] and f["cari"] != "M3":
                if sum(M.kurus(t["tutar"]) for t in c["taksitler"]) + M.kurus(c["dusenAvans"]) + f["pesin"] != f["toplam"]:
                    hata.append("%s: %s taksitler + düşen + peşin ≠ toplam" % (yer, ad))
        # yeni kesilen taksitli faturanın düşen avansı: tanımın kendisi, ikinci hesapla
        ad = o.get("ad") if o["olay"] in ("fatura_yaz", "fatura_kopyala") else o.get("fatura") if o["olay"] == "taslagi_kaydet" else None
        f = m.faturalar.get(ad)
        if r["sonuc"] == "kabul" and f and f["durum"] == "fatura" and f["plan"] and f["cari"] != "M3":
            net = f["toplam"] - f["pesin"]
            bor = [b for b in cari_borclari(m, d, f["cari"], ad) if b[1] <= f["tarih"]] + [[("BU", 0), f["tarih"], f["tarih"], net, f["yazim"]]]
            par = [[t["tarih"], t["tutar"]] for t in m.tahsilatlar.values() if t["cari"] == f["cari"] and not t["silindi"] and t["tarih"] <= f["tarih"]]
            beklenen = net - saf(bor, par)[0][("BU", 0)] if f["secim"] else 0
            sayac["dusen"] += 1
            sayac["dusenSifirdanBuyuk"] += beklenen > 0
            if M.tutar_yaz(beklenen) != d["faturalar"][ad]["dusenAvans"]:
                hata.append("%s: %s düşen avans model %s, ikinci hesap %s" % (yer, ad, d["faturalar"][ad]["dusenAvans"], M.tutar_yaz(beklenen)))
    ikiz = M.yurut(U.ikiz(s["olaylar"]))[-1]["durum"]
    if ikiz != son:
        hata.append("tohum %d: devirli dizinin sonu devirsiz ikizinden ayrı" % tohum)
    sayac["alınmayan"] += s["alinmayanOlay"]
    return hata


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--tohum", type=int, default=20)
    p.add_argument("--islem", type=int, default=150)
    a = p.parse_args()
    liste = list(senaryolar())
    kotu, denetim = elle(liste)
    kotu += mutasyon(liste)
    sayac, hatalar = Counter(), []
    for t in range(1, a.tohum + 1):
        hatalar += rastgele(t, a.islem, sayac)
    for h in hatalar[:20]:
        print("  KIRMIZI", h)
    print("3. rastgele: %d tohum × %d işlem, %s, %d hata" % (a.tohum, a.islem, " · ".join("%s %d" % x for x in sorted(sayac.items())), len(hatalar)))
    kotu += len(hatalar)
    denetim += len(MUTASYONLAR) + sayac["cari"] + sayac["kalem"] + sayac["dusen"]
    print("GEÇTİ" if not kotu else "KALDI: %d" % kotu)
    print("%d/%d denetim geçti" % (denetim - kotu, denetim))  # tools/kanit.mjs bu satırı okur
    return 1 if kotu else 0


if __name__ == "__main__":
    sys.exit(main())
