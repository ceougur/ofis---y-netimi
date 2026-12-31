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
GUN_PARASI = "        avans += sum(t for tg, t in tahsilatlar if tg == g)\n"
SECIM_HESABI = 'if g <= f["tarih"]]'
YENI_BORC = "acik += [k for k in kume if k[1] == g]"
# (ad, bozulan kural, [(eski metin, yeni metin), ...])
MUTASYONLAR = [
    ("m01", "K2.1 geçerlilik gününün kendisi geçersiz", [(SURE, SURE.replace(">", ">="))]),
    ("m02", "K2.1 son günün kabulü onay ister", [('self.bugun > t["gecerlilik"], tarih > t["gecerlilik"]', 'self.bugun >= t["gecerlilik"], tarih >= t["gecerlilik"]')]),
    ("m03", "K2.3 siparişe dönmüş teklif kilitsiz", [('if d == "Kabul Edildi":\n            raise Red("siparise_donmus")\n        if d == "Kabul Edildi, S', 'if d == "Kabul Edildi, S')]),
    ("m04", "K2.4 kabulde miktar 0,001 artırılabilir", [('if m > t["satirlar"][satir]["miktar"] and', 'if m > t["satirlar"][satir]["miktar"] + 1 and')]),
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
    ("m17", "K3.7 her kopya bağ taşır", [('bagli = k["durum"] == "iptal" and bool(k["bag"])', 'bagli = bool(k["bag"])')]),
    ("m18", "K3.7 iptal edilmişin kopyası bağ taşımaz", [('bagli = k["durum"] == "iptal" and bool(k["bag"])', "bagli = False")]),
    ("m19", "K3.8 ürünü değişen satır kopmaz", [('if r.get("urun", sr["urun"]) == sr["urun"] and', "if")]),
    ("m20", "K3.8 birimi değişen satır kopmaz", [(' and r.get("birim", sr["birim"]) == sr["birim"]:', ":")]),
    ("m21", "K3.11 geri yüklemede fazla sorulmaz", [('self._fazla_mi(f["siparis"], f["bag"], f["durum"], haric=ad) and not o.get("onay")', "False")]),
    ("m22", "K4.4 kapalı siparişe fatura yazılır", [('        if s["kapali"]:\n            raise Red("siparis_kapali")\n        return s', "        return s")]),
    ("m23", "K4.2 kapatılan her siparişin adı Kapatıldı", [('return "Kapatıldı" if faturali else "İptal Edildi"', 'return "Kapatıldı"')]),
    ("m24", "K4.2 tamamlanmış sipariş kapatılır", [('not in ("Açık", "Kısmen Faturalandı")', 'not in ("Açık", "Kısmen Faturalandı", "Tamamlandı")')]),
    ("m25", "K4.7 Siparişte kapatılmışı da sayar", [('if not s["kapali"] and not s["silindi"]:', 'if not s["silindi"]:')]),
    ("m26", "K4.7 Siparişte silinmişi de sayar", [('if not s["kapali"] and not s["silindi"]:', 'if not s["kapali"]:')]),
    ("m27", "K4.5 miktar faturalananın altına iner", [('if yeni[k]["miktar"] < fat:', 'if yeni[k]["miktar"] < fat - 1:')]),
    ("m28", "K4.5 taslaktaki satır silinir", [("if fat or tas:", "if fat:")]),
    ("m29", "K4.6 taslağı olan sipariş silinir", [('if self._bagli_belgeler(o["siparis"]):', 'if self._bagli_belgeler(o["siparis"], ("fatura",)):')]),
    ("m30", "K4.6 teklifin ikinci siparişi geri yüklenir", [('raise Red("baska_siparis_yasiyor")', "pass")]),
    ("m31", "K4.6 siparişi silinmiş fatura geri yüklenir", [('                raise Red("siparis_silinmis")\n            taslak', "                pass\n            taslak")]),
    ("m32", "K5.1 numara yazıldığı günün yılından", [('self._numara("teklif", t)', 'self._numara("teklif", self.bugun)')]),
    ("m33", "K5.2 silinen numara yeniden verilir", [('(SORU 2)")\n        t["silindi"] = True', '(SORU 2)")\n        t["silindi"] = True\n        self.sayac[("teklif", t["no"]["yil"])] -= 1')]),
    ("m34", "K6.1 geçen yılın faturası sayılmaz", [(SAY, SAY[:-1] + ' or (self.kesim and f["tarih"] <= self.kesim):')]),
    ("m35", "K6.2 yenileme çalışmasında teklif / sipariş yazılır", [('        if self.yenileme:\n            raise Red("yenileme")\n\n', "        return\n\n")]),
    ("m36", "K7.2 sıra belge tarihine göre", [("acik.sort()", "acik.sort(key=lambda k: (k[1], k[0]))")]),
    ("m37", "K7.2 eşit vadede yeni belge önce", [("acik.sort()", "acik.sort(key=lambda k: (k[0], -k[1].toordinal()))")]),
    ("m38", "K7.2 günü gelmemiş taksitler sıraya girmez", [("            d = min(avans, kalan[k])\n", "            d = min(avans, kalan[k]) if k[0] <= g else 0\n")]),
    ("m39", "K7.3 kapanmış borç sonraki borç yüzünden açılır", [(YENI_BORC, "acik = list(kume)")]),
    ("m40", "K7.3 aynı günde para önce sayılır", [(GUN_PARASI, "        gp = sum(t for tg, t in tahsilatlar if tg == g)\n        for k in acik:\n            if k[1] < g:\n"
                                                              "                d = min(gp, kalan[k])\n                kalan[k] -= d\n                gp -= d\n        avans += gp\n")]),
    ("m41", "K7.4 seçim siparişsizde de işaretli gelir", [("secim = bool(siparis)", "secim = True")]),
    ("m42", "K7.4 seçim siparişlide işaretsiz gelir", [("secim = bool(siparis)", "secim = False")]),
    ("m43", "K7.6 fatura günü alınan para sayılmaz", [(SECIM_HESABI, 'if g < f["tarih"]]')]),
    ("m44", "K7.6 sonradan alınan para da kaporadır", [(SECIM_HESABI, "if True]"), (', paralar, son_gun=f["tarih"])', ", paralar)")]),
    ("m45", "K7.6 eski borca bakılmaz", [("borclar = borclar + [", "borclar = [")]),
    ("m46", "K7.6 sınır peşin düşülmemiş toplam", [('        net = f["toplam"] - f["pesin"]\n        borclar = borclar', '        net = f["toplam"]\n        borclar = borclar')]),
    ("m47", "K7.7 düşen kısmın vadesi ilk taksit", [('sonuc.append(((ad, 0), f["tarih"], f["tarih"], f["dusen"]))', 'sonuc.append(((ad, 0), f["tarih"], f["plan"]["ilkVade"], f["dusen"]))')]),
    ("m48", "K7.8 kuruş farkı ilk taksitte", [("[pay] * (adet - 1) + [tutar - pay * (adet - 1)]", "[tutar - pay * (adet - 1)] + [pay] * (adet - 1)")]),
    ("m49", "K7.9 hiçbir şey değişmese de kart yeniden bölünür", [("            if degisti:\n", "            if True:\n")]),
    ("m50", "K7.9 toplam değişince düşen avans eski kalır", [("            if degisti:\n", "            if False:\n")]),
    ("m51", "K7.9 peşin değişikliği sayılmaz", [('for a in ("toplam", "pesin", "plan", "secim")', 'for a in ("toplam", "plan", "secim")')]),
    ("m52", "K7.5 taksitlenecekten peşin düşülmez", [('d["taksitlenecek"] = None if bilinmez else tutar_yaz(net - f["dusen"])', 'd["taksitlenecek"] = None if bilinmez else tutar_yaz(f["toplam"] - f["dusen"])')]),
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
    return hata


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
    """borclar: [[ad, belge, vade, tutar]] · paralar: [[gün, tutar]] → {ad: kalan}, artan"""
    olay = [(b[1], 0, b[2], i) for i, b in enumerate(borclar)] + [(p[0], 1, p[0], i) for i, p in enumerate(paralar)]
    kalan = [b[3] for b in borclar]
    dogan, kese = [], 0
    for _, tur, _, i in sorted(olay):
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
                j = min(acik, key=lambda q: (borclar[q][2], borclar[q][1]))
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
            k += [[(ad, i), b["tarih"], M.gun(t["vade"]), M.kurus(t["tutar"])] for i, t in enumerate(d["digerBorclar"][ad]["taksitler"], 1)]
        else:
            k.append([(ad, 0), b["tarih"], b["vade"] or b["tarih"], b["tutar"]])
    for ad, f in m.faturalar.items():
        if ad == haric or f["cari"] != cari or f["silindi"] or f["durum"] != "fatura":
            continue
        c = d["faturalar"][ad]
        if f["plan"]:
            k.append([(ad, 0), f["tarih"], f["tarih"], M.kurus(c["dusenAvans"])])
            k += [[(ad, i), f["tarih"], M.gun(t["vade"]), M.kurus(t["tutar"])] for i, t in enumerate(c["taksitler"], 1)]
        else:
            k.append([(ad, 0), f["tarih"], f["vade"] or f["tarih"], f["toplam"] - f["pesin"]])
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
        for cari in ("M1", "M2"):
            if cari not in m.cariler:
                continue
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
            bor = [b for b in cari_borclari(m, d, f["cari"], ad) if b[1] <= f["tarih"]] + [["BU", f["tarih"], f["tarih"], net]]
            par = [[t["tarih"], t["tutar"]] for t in m.tahsilatlar.values() if t["cari"] == f["cari"] and not t["silindi"] and t["tarih"] <= f["tarih"]]
            beklenen = net - saf(bor, par)[0]["BU"] if f["secim"] else 0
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
    kotu = elle(liste) + mutasyon(liste)
    sayac, hatalar = Counter(), []
    for t in range(1, a.tohum + 1):
        hatalar += rastgele(t, a.islem, sayac)
    for h in hatalar[:20]:
        print("  KIRMIZI", h)
    print("3. rastgele: %d tohum × %d işlem, %s, %d hata" % (a.tohum, a.islem, " · ".join("%s %d" % x for x in sorted(sayac.items())), len(hatalar)))
    kotu += len(hatalar)
    print("GEÇTİ" if not kotu else "KALDI: %d" % kotu)
    return 1 if kotu else 0


if __name__ == "__main__":
    sys.exit(main())
