#!/usr/bin/env python3
"""KÖR NOKTA ve SUSULAN SAYIMI (2.5.8, ikinci göz): üretici her kuralı kaç dizide, kaç olayda kuruyor? Neyi diziye almıyor?

  python3 -I sayim.py --tohum 1-5 --dizi 1000 --islem 60
G = T2-teklif-kahin-girdi.md satırı. Durumlar ikinci modelden okunur; üretici değiştirilmez, yalnız 'olay' çağrısı dışarıdan sayılır.
"""
import argparse
import collections
import copy
import importlib.util
import os
import re
import sys

sys.dont_write_bytecode = True
BURASI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, BURASI)
from ikinci_model import Ikinci, binde, kurus, yaz_t  # noqa: E402

_s = importlib.util.spec_from_file_location("uretici", os.path.normpath(os.path.join(BURASI, "../../../../test/bagimsiz/siparis/uretici.py")))
U = importlib.util.module_from_spec(_s)
_s.loader.exec_module(U)

KURALLAR = """G8 alıcısı yalnız yazılmış teklif|G8 carisiz teklifin kabulünde var olan cari seçilir|G8 carisiz teklifin kabulünde cari AÇILIR|G9 carisiz sipariş red|G9 olmayan cariyle sipariş red
G15 Süresi Doldu görünen teklif|G15 onaysız kabul red|G15 onayla kabul|G15 son gün (günün kendisi) kabul|G15 geçerlilik düzenlenir|G16 ret|G16 reddedilmişi kabul red|G16 reddedilmişi değiştirme red|G16 ret geri alma
G17 dönmüş teklifi değiştirme red|G17 dönmüş teklifi silme red|G17 dönmüş teklifi ret red|G17 ikinci kabul red|G17 Kabul Edildi, Siparişi Yok|G17 yeniden kabul|G18 azaltarak kabul|G18 sıfıra inen satır|G18 artırma red|G18 boş kabul red
G21 fazla faturalanmış satır (kalan 0)|G22 taslakta miktarı olan sipariş|G22 taslağın kaydı|G23 bağlı faturanın iptali|G23 bağlı faturanın silinmesi|G23 bağlı faturanın geri yüklenmesi
G24 bağlı satırın miktarı değişir|G24 bağlı satır silinir|G24 bağsız satır eklenir|G25 iade|G25 iade iptali|G26 kopya bağsız|G26 tekrar bağsız|G26 iptalin kopyası bağlı|G26 ürünü değişen satır kopar|G26 birimi değişen satır kopar
G28 fatura fazla red|G28 fatura tam sınırda, sorusuz|G28 fatura: taslaklar sayılmadığı için sorusuz|G29 taslak fazla red (öbür taslak yüzünden)|G30 düzenlemede artan red|G30 fazlası olan satır artmadan sorusuz|G31 geri yüklemede fazla red
G32 aynı satır bir faturada iki kez|G32 karışık sipariş red|G32 bağlı faturanın carisi red|G35 Açık|G35 Kısmen Faturalandı|G35 Tamamlandı|G35 Kapatıldı|G35 İptal Edildi|G35 Tamamlandı'da Kalanı Kapat red|G35 Yeniden Aç
G36 kapalıdan fatura red|G36 kapalıdan taslak red|G36 kapalının taslağını kaydetme red|G36 kapalıyı düzenleme red|G36 kapalıda fatura düzenleme|G36 kapalıda fatura iptali|G36 kapalıda fatura silme|G36 kapalıda fatura geri yükleme|G36 kapalıda düzenlemede fazla red
G37 sipariş düzenleme kabul|G37 faturalananın altına red|G37 tam faturalanana indirme|G37 faturalı satırı silme red|G37 yalnız taslaktaki satırı silme red|G37 faturalı siparişin carisi red|G37 faturasız siparişin carisi değişir|G37 para birimi red
G38 faturalı siparişi silme red|G38 yalnız taslağı olanı silme red|G38 iptal / silinmiş faturalı sipariş silinir|G38 sipariş geri yükleme|G38 başka sipariş yaşarken geri yükleme red|G38 siparişi silinmiş faturanın geri yüklenmesi red
G39 aynı ürün iki siparişte|G39 kapalı sipariş Siparişte'den düşer|G42 yeni yılda sıra 1'den|G42 belge yılı yazıldığı yıldan başka|G42 tarih başka yıla düzeltilir|G42 silinen numaradan sonra yeni belge
G45 eski yıl faturalı siparişe yeni yılda fatura|G46 yenilemede teklif / sipariş red|G46 yenilemede siparişten fatura red|G46 yenilemede iptal yeni yılın kalanını değiştirir
G51 geriye dönük tahsilat|G51 geriye dönük borç|G51 avans sonraki borca gider|G51 aynı gün borç ve tahsilat|G51 günü gelmemiş taksit kapanır|G51 eşit vade, belge tarihi ayrı
G52 siparişten taksitli, dokunulmamış (işaretli)|G52 siparişten, işaret kaldırılmış|G52 siparişsiz taksitli, dokunulmamış (işaretsiz)|G52 siparişsiz, işaretlenmiş|G53 işaretsiz, elde avans varken|G54 düşen avans > 0|G54 peşin + düşen avans birlikte
G55 eski borç kaporanın bir kısmını alır|G55 eski borç kaporanın hepsini alır, düşmez|G55 süren kart kaporayı alır|G55 fatura tarihinden sonra alınmış para var|G55 kapora fatura GÜNÜ alınmış|G55 geriye dönük tarihli taksitli fatura|G55 siparişten ikinci taksitli faturaya da avans düşer
G56 düşen kısım yeniden açılır|G57 taksitlenecek 0, kart yok|G57 kuruş farkı son taksitte|G57 ilk vade fatura günü
G58 toplam değişir, düşen avans değişir|G58 toplam değişir, düşen avans aynı|G58 peşin değişir|G58 plan değişir|G58 seçim değişir|G58 hiçbiri değişmez, tanım başka sayı verirdi: AYNEN|G58 yalnız fatura tarihi değişir|G58 taksitli taslağın kaydında avans düşer
N1 siparişi silinmiş teklif düzenlenir|N1 siparişi silinmiş teklif silinir|N1 siparişi silinmiş teklif reddedilir|N1 siparişi silinmiş teklifte süre sorusu|N2 reddedilmiş teklif silinir|N3 gecerlilik_once red|N3 bugün geçmiş, sipariş tarihi geçmemiş
N4 tamamlanmış sipariş artırılır|N5 faturalı satırın ürünü / birimi red|N5 geri yüklenen faturada satır bağsız döner|N6 fazla faturalanmış satır dururken düzenleme|N6 azaltma red
N7 kapalının taslağını düzenleme red|N7 kapalının taslağı silinir|N7 kapalının taslağı geri yüklenir|N7 silinmiş taslakta fazla red|N9 kapanmis_yil: fatura|N9 kapanmis_yil: tahsilat|N9 kapanmis_yil: borç|N9 kesim_oncesi_taslak
N10 yenilemede fatura silinir|N10 yenilemede fatura geri yüklenir|N10 yenilemede miktar azaltılır|N10 yenilemede siparişsiz fatura|N10 yenilemede tahsilat / borç|N10 yenilemede taslağı kaydetme red
N11 iptal_edilmis: düzenleme|N11 iptal_edilmis: silme|N11 iptal_edilmis: tekrar|N11 zaten_iptal|N11 taslak_iptal|N11 iade_var|N11 kopya bağsız: siparişi silinmiş|N11 kopya bağsız: carisi değişmiş|N11 kopyada satır bağsız: karşılığı kalmamış
N12 yeni fatura red|N12 taslağın kaydı red|N12 düzenleme red|N12 geri yükleme red|N12 taslağın tarihi değişip kaydı|N13 fatura red|N13 taslağın kaydı red|N13 borç red|N13 ilk vade önceki taslak yazılır|N13 tarih vadenin ötesine red
N14 peşinli fatura iptal / silinir|N14 peşinli fatura geri yüklenir|N15 payın kesirli olduğu bölme|N16 29–31 vadesi kısa aya düşer|N17 odeme_sayilmis|N17 sonradan taksitleme, seçim işaretli gelir|N17 sonradan taksitleme, seçim işaretsiz gelir|N17 taksitsize dönüş
N18 yalnız tarih: tanım başka sayı verirdi|N18 geri yükleme: tanım başka sayı verirdi|N18 carisi değişen taksitli fatura|N19 ilk vade fatura günü, düşen avans > 0|N20 vadesi ve günü eşit iki borç belgesi yarım kapanır
N21 bekleyen avans aynı gün birden çok belgeye, vade sırası ters|N22 aynı günde kardeşi olan borç / fatura düzenlenir|N22 taslak, yazıldığından sonraki sırada kaydedilir|N22 carisi değişen fatura sona girer|N23 birden çok neden birlikte"""
KURALLAR = [k for s in KURALLAR.split("\n") for k in s.split("|")]


def tanim(m, ad):
    """Düşen avans şimdi yeniden bulunsaydı kaç olurdu?"""
    y = copy.deepcopy(m)
    y.karti_kur(ad)
    return y.fat[ad]["dusen"]


def n_etiketleri(o, once, son, f0, f1, ol, ad, kab, neden, bagli0, kapali):
    """Girdinin 8. bölümü (N1–N14, N23): red sınıfları ve kabul edilen hâller."""
    e, n = set(), set(neden)
    if len(n) > 1:
        e.add("N23 birden çok neden birlikte")
    t = once.teklif.get(o.get("teklif"))
    if t and not t["silindi"]:
        yok = t["kabul"] and not once.teklif_siparisi(o["teklif"])
        ad_ = {"teklif_duzenle": "düzenlenir", "teklif_sil": "silinir", "teklif_reddet": "reddedilir"}.get(ol)
        if yok and kab and ad_:
            e.add("N1 siparişi silinmiş teklif " + ad_)
        if yok and "sure_onayi" in n:
            e.add("N1 siparişi silinmiş teklifte süre sorusu")
        if ol == "teklif_sil" and kab and t["ret"]:
            e.add("N2 reddedilmiş teklif silinir")
        if "sure_onayi" in n and o["tarih"] <= t["gecerlilik"]:
            e.add("N3 bugün geçmiş, sipariş tarihi geçmemiş")
    if "gecerlilik_once" in n:
        e.add("N3 gecerlilik_once red")
    if ol == "siparis_duzenle":
        k = o["siparis"]
        if kab and once.siparis_durumu(k) == "Tamamlandı" and son.siparis_durumu(k) == "Kısmen Faturalandı":
            e.add("N4 tamamlanmış sipariş artırılır")
        if "faturali_satir_urunu" in n:
            e.add("N5 faturalı satırın ürünü / birimi red")
        fazla = [q for q, r in once.sip[k]["satirlar"].items() if once.say(k, q, "Fatura") > r["miktar"]]
        if fazla and kab and any(q in son.sip[k]["satirlar"] and son.sip[k]["satirlar"][q]["miktar"] < once.say(k, q, "Fatura") for q in fazla):
            e.add("N6 fazla faturalanmış satır dururken düzenleme")
        if fazla and "faturalananin_altinda" in n:
            e.add("N6 azaltma red")
    taslak = bool(f0) and (f0["durum"] == "Taslak" or f0.get("onceki") == "Taslak" and f0["durum"] == "Silindi")
    if taslak and kapali:
        if ol == "fatura_duzenle" and "siparis_kapali" in n:
            e.add("N7 kapalının taslağını düzenleme red")
        if kab and ol in ("fatura_sil", "fatura_geri_yukle"):
            e.add("N7 kapalının taslağı " + ("silinir" if ol == "fatura_sil" else "geri yüklenir"))
    if taslak and ol == "fatura_geri_yukle" and "fazla_onayi" in n:
        e.add("N7 silinmiş taslakta fazla red")
    if "kapanmis_yil" in n:
        e.add("N9 kapanmis_yil: " + ("tahsilat" if ol.startswith("tahsilat") else "borç" if ol.startswith(("borc", "taksit")) else "fatura"))
    if "kesim_oncesi_taslak" in n:
        e.add("N9 kesim_oncesi_taslak")
    if once.yenileme:
        if kab and ol in ("fatura_sil", "fatura_geri_yukle", "fatura_duzenle"):
            e.add("N10 yenilemede " + {"fatura_sil": "fatura silinir", "fatura_geri_yukle": "fatura geri yüklenir", "fatura_duzenle": "miktar azaltılır"}[ol])
        if kab and ol == "fatura_yaz":
            e.add("N10 yenilemede siparişsiz fatura")
        if kab and ol.startswith(("tahsilat", "borc")):
            e.add("N10 yenilemede tahsilat / borç")
        if ol == "taslagi_kaydet":
            e.add("N10 yenilemede taslağı kaydetme red")
    if "iptal_edilmis" in n:
        e.add("N11 iptal_edilmis: " + {"fatura_duzenle": "düzenleme", "fatura_sil": "silme", "fatura_kopyala": "tekrar"}[ol])
    if ol == "fatura_iptal" and "zaten_iptal" in n:
        e.add("N11 zaten_iptal")
    for q in ("taslak_iptal", "iade_var"):
        if q in n:
            e.add("N11 " + q)
    if kab and bagli0 and ol in ("fatura_kopyala", "fatura_geri_yukle") and f0["durum"] in ("İptal", "Silindi"):
        s = once.sip[f0["siparis"]]
        kopuk = sum(1 for r in f0["satirlar"] if r["bag"]) > sum(1 for r in f1["satirlar"] if r["bag"])
        if ol == "fatura_geri_yukle":
            if kopuk:
                e.add("N5 geri yüklenen faturada satır bağsız döner")
        elif s["silindi"]:
            e.add("N11 kopya bağsız: siparişi silinmiş")
        elif s["cari"] != f0["cari"]:
            e.add("N11 kopya bağsız: carisi değişmiş")
        elif kopuk:
            e.add("N11 kopyada satır bağsız: karşılığı kalmamış")
    if "numara_tarih_sirasi" in n:
        e.add("N12 " + {"taslagi_kaydet": "taslağın kaydı red", "fatura_duzenle": "düzenleme red", "fatura_geri_yukle": "geri yükleme red"}.get(ol, "yeni fatura red"))
    if ol == "taslagi_kaydet" and kab and f0.get("tarihi_cekildi"):
        e.add("N12 taslağın tarihi değişip kaydı")
    if "vade_once" in n:
        e.add("N13 " + ("borç red" if ol.startswith("borc") else "taslağın kaydı red" if ol == "taslagi_kaydet" else "tarih vadenin ötesine red" if ol == "fatura_duzenle" and "tarih" in o else "fatura red"))
    if ol == "fatura_yaz" and kab and o.get("tur") == "taslak" and o.get("taksit") and o["taksit"]["ilkVade"] < o["tarih"]:
        e.add("N13 ilk vade önceki taslak yazılır")
    if kab and f0 and f0["pesin"] and ol in ("fatura_iptal", "fatura_sil", "fatura_geri_yukle") and not taslak:
        e.add("N14 peşinli fatura " + ("geri yüklenir" if ol == "fatura_geri_yukle" else "iptal / silinir"))
    if "odeme_sayilmis" in n:
        e.add("N17 odeme_sayilmis")
    if ol == "fatura_duzenle" and kab and not taslak:
        if f1["taksit"] and not f0["taksit"] and "onceAvansiDus" not in o:
            e.add("N17 sonradan taksitleme, seçim " + ("işaretli gelir" if f1["avansDus"] else "işaretsiz gelir"))
        if f0["taksit"] and not f1["taksit"]:
            e.add("N17 taksitsize dönüş")
    return e


def n_para(o, once, son, f0, f1, ol, ad):
    """N15, N16, N18–N22: yalnız kabul edilen olayda."""
    e = set()
    if f1 and f1["durum"] == "Fatura" and f1["taksit"]:
        kalan = f1["toplam"] - f1["pesin"] - f1["dusen"]
        if 2 * (kalan % int(f1["taksit"]["adet"])) >= int(f1["taksit"]["adet"]):
            e.add("N15 payın kesirli olduğu bölme")
        if any(x["vade"][8:] != f1["taksit"]["ilkVade"][8:] for x in f1["taksitler"]):
            e.add("N16 29–31 vadesi kısa aya düşer")
        if f1["dusen"] and f1["taksitler"] and f1["taksit"]["ilkVade"] == f1["tarih"]:
            e.add("N19 ilk vade fatura günü, düşen avans > 0")
        if ol == "fatura_geri_yukle" and f1["avansDus"] and tanim(son, ad) != f1["dusen"]:
            e.add("N18 geri yükleme: tanım başka sayı verirdi")
        if ol == "fatura_duzenle" and f0["durum"] == "Fatura":
            if f1["cari"] != f0["cari"]:
                e.add("N18 carisi değişen taksitli fatura")
            elif f1["tarih"] != f0["tarih"] and f1["avansDus"] and f1["dusen"] == f0["dusen"] and set(o) == {"olay", "bugun", "fatura", "tarih"} and tanim(son, ad) != f1["dusen"]:
                e.add("N18 yalnız tarih: tanım başka sayı verirdi")
    if ol == "taslagi_kaydet" and any(x["sira"] and x["cari"] == f1["cari"] and x["tarih"] == f1["tarih"] for k, x in once.fat.items() if k != ad and x["durum"] == "Fatura"):
        e.add("N22 taslak, yazıldığından sonraki sırada kaydedilir")
    if ol == "fatura_duzenle" and f0["durum"] == "Fatura" and f1["cari"] != f0["cari"]:
        e.add("N22 carisi değişen fatura sona girer")
    duzen = f0 if ol == "fatura_duzenle" else once.borc.get(o.get("borc")) if ol == "borc_degistir" else None
    if duzen and duzen.get("sira") and any(x["sira"] and x["sira"] > duzen["sira"] and x["cari"] == duzen["cari"] and x["tarih"] == duzen["tarih"] for kutu in (son.fat, son.borc) for x in kutu.values()):
        e.add("N22 aynı günde kardeşi olan borç / fatura düzenlenir")
    c = o.get("cari") or (f1 or {}).get("cari")
    if c in son.cari and ol in ("borc", "tahsilat", "fatura_yaz", "taslagi_kaydet"):
        parca, kalan = [p for p in son.borc_parcalari(c) if p[4]], son.dagit(c)[0]
        esit = collections.defaultdict(list)
        for p in parca:
            esit[p[:2]].append(p)
        for g in esit.values():
            if len({p[2] for p in g}) > 1 and 0 < sum(kalan[p[5]] for p in g) < sum(p[4] for p in g):
                e.add("N20 vadesi ve günü eşit iki borç belgesi yarım kapanır")
        if ol != "tahsilat":
            t = o.get("tarih") or f1["tarih"]
            gunun = [p for p in parca if p[1] == t]
            onceki = max([p["tarih"] for p in son.para.values() if p["cari"] == c and not p["silindi"] and p["tarih"] < t], default=None)
            sirali = [p[0] for p in sorted(gunun, key=lambda p: (p[2], p[3]))]
            if onceki and len({p[2] for p in gunun}) > 1 and sirali != sorted(sirali):
                y = copy.deepcopy(son)
                y.para = {k: p for k, p in y.para.items() if p["tarih"] < t}
                y.borc = {k: b for k, b in y.borc.items() if b["tarih"] < t}
                y.fat = {k: x for k, x in y.fat.items() if x["tarih"] < t}
                y.kart = {k: x for k, x in y.kart.items() if x["tarih"] < t}
                if 0 < y.dagit(c)[1] < sum(p[4] for p in gunun):
                    e.add("N21 bekleyen avans aynı gün birden çok belgeye, vade sırası ters")
    return e


def etiketle(o, once, son, sonuc, neden):
    """Bu olayın kurduğu kural durumları."""
    e, ol, kab = set(), o["olay"], sonuc == "kabul"
    s_d = {k: son.siparis_durumu(k) for k in son.sip}
    red = lambda n: sonuc == "red" and n in neden
    tek = o.get("teklif")
    if ol == "teklif_yaz" and kab and not o.get("cari"):
        e.add("G8 alıcısı yalnız yazılmış teklif")
    if ol == "teklif_kabul":
        t = once.teklif[tek]
        once.bugun = o["bugun"]
        d = once.teklif_durumu(tek)
        if kab:
            if not t["cari"]:
                e.add("G8 carisiz teklifin kabulünde cari AÇILIR" if o.get("yeniCari") else "G8 carisiz teklifin kabulünde var olan cari seçilir")
            if d == "Süresi Doldu":
                e.add("G15 onayla kabul")
            if t["gecerlilik"] == o["bugun"]:
                e.add("G15 son gün (günün kendisi) kabul")
            if d.endswith("Yok"):
                e.add("G17 yeniden kabul")
            mk = o.get("miktarlar", {})
            if any(0 < binde(v) < t["satirlar"][k]["miktar"] for k, v in mk.items()):
                e.add("G18 azaltarak kabul")
            if any(binde(v) == 0 for v in mk.values()):
                e.add("G18 sıfıra inen satır")
        for n, k in (("sure_onayi", "G15 onaysız kabul red"), ("reddedilmis_teklif", "G16 reddedilmişi kabul red"), ("siparise_donmus", "G17 ikinci kabul red")):
            if red(n):
                e.add(k)
        if sonuc == "red" and set(neden) <= {"miktar_artisi", "sure_onayi"} and "miktar_artisi" in neden:
            e.add("G18 artırma red")
        if sonuc == "red" and set(neden) <= {"bos_kabul", "sure_onayi"} and "bos_kabul" in neden:
            e.add("G18 boş kabul red")
    if ol == "siparis_yaz" and red("cari_zorunlu"):
        e.add("G9 carisiz sipariş red")
    if ol == "siparis_yaz" and red("cari_yok"):
        e.add("G9 olmayan cariyle sipariş red")
    if ol == "teklif_duzenle" and kab and "gecerlilik" in o:
        e.add("G15 geçerlilik düzenlenir")
    if ol == "teklif_reddet" and kab:
        e.add("G16 ret")
    if ol == "ret_geri_al" and kab:
        e.add("G16 ret geri alma")
    if ol == "teklif_duzenle" and red("reddedilmis_teklif"):
        e.add("G16 reddedilmişi değiştirme red")
    if red("siparise_donmus") and ol in ("teklif_duzenle", "teklif_sil", "teklif_reddet"):
        e.add("G17 dönmüş teklifi " + {"teklif_duzenle": "değiştirme", "teklif_sil": "silme", "teklif_reddet": "ret"}[ol] + " red")
    for k in son.teklif:
        d = son.teklif_durumu(k)
        if d == "Süresi Doldu":
            e.add("G15 Süresi Doldu görünen teklif")
        if d.endswith("Siparişi Yok"):
            e.add("G17 Kabul Edildi, Siparişi Yok")
    urun = collections.Counter()
    for k, s in son.sip.items():
        if s["silindi"]:
            continue
        e.add("G35 " + s_d[k])
        for q, r in s["satirlar"].items():
            f = son.say(k, q, "Fatura")
            if f > r["miktar"]:
                e.add("G21 fazla faturalanmış satır (kalan 0)")
            if son.say(k, q, "Taslak"):
                e.add("G22 taslakta miktarı olan sipariş")
            if r["urun"] and not s["kapali"] and f < r["miktar"]:
                urun[(r["urun"], k)] = 1
    if max(collections.Counter(u for u, _ in urun).values(), default=0) > 1:
        e.add("G39 aynı ürün iki siparişte")
    if ol == "kalani_kapat" and kab:
        e.add("G39 kapalı sipariş Siparişte'den düşer")
    if ol == "kalani_kapat" and sonuc == "red" and once.siparis_durumu(o["siparis"]) == "Tamamlandı":
        e.add("G35 Tamamlandı'da Kalanı Kapat red")
    if ol == "yeniden_ac" and kab:
        e.add("G35 Yeniden Aç")
    # fatura
    ad = o.get("fatura") if ol != "fatura_yaz" else o.get("ad")
    f0, f1 = once.fat.get(ad), son.fat.get(ad)
    if ol == "fatura_kopyala":
        f1 = son.fat.get(o["ad"])
    bagli0 = bool(f0) and once.bagli(f0)
    kapali = bagli0 and once.sip[f0["siparis"]]["kapali"]
    if ol == "taslagi_kaydet" and kab:
        e.add("G22 taslağın kaydı")
        if f1["dusen"]:
            e.add("G58 taksitli taslağın kaydında avans düşer")
    if bagli0 and kab:
        ek = {"fatura_iptal": ("iptali", "iptali"), "fatura_sil": ("silinmesi", "silme"), "fatura_geri_yukle": ("geri yüklenmesi", "geri yükleme")}.get(ol)
        if ek:
            e.add("G23 bağlı faturanın " + ek[0])
            if kapali:
                e.add("G36 kapalıda fatura " + ek[1])
        if ol == "fatura_duzenle":
            if kapali:
                e.add("G36 kapalıda fatura düzenleme")
            a, b = once.satir_toplami(f0), son.satir_toplami(f1)
            if any(k in b and b[k] != v for k, v in a.items()):
                e.add("G24 bağlı satırın miktarı değişir")
            if "satirlar" in o:
                yazili = {r.get("satir") for r in o["satirlar"]}
                if any(k not in yazili for k in a):
                    e.add("G24 bağlı satır silinir")
                if None in yazili:
                    e.add("G24 bağsız satır eklenir")
                for r in o["satirlar"]:
                    if r.get("satir") in a and r["satir"] not in b:
                        e.add("G26 ürünü değişen satır kopar" if r.get("urun") else "G26 birimi değişen satır kopar")
                if f0["durum"] == "Fatura" and not o.get("onay") and any(v <= a.get(k, 0) and once.say(f0["siparis"], k, "Fatura", ad) + v > once.sip[f0["siparis"]]["satirlar"][k]["miktar"] for k, v in b.items()):
                    e.add("G30 fazlası olan satır artmadan sorusuz")
    if ol == "fatura_duzenle" and red("fazla_onayi") and f0["durum"] == "Fatura":
        e.add("G30 düzenlemede artan red")
        if kapali:
            e.add("G36 kapalıda düzenlemede fazla red")
    if ol == "fatura_duzenle" and red("cari_degistirilemez"):
        e.add("G32 bağlı faturanın carisi red")
    if red("karisik_siparis"):
        e.add("G32 karışık sipariş red")
    if ol == "iade" and kab:
        e.add("G25 iade")
    if ol == "iade_iptal" and kab:
        e.add("G25 iade iptali")
    if ol == "fatura_kopyala" and kab:
        if son.bagli(f1):
            e.add("G26 iptalin kopyası bağlı")
        elif bagli0:
            e.add("G26 tekrar bağsız" if o.get("yol") == "tekrar" else "G26 kopya bağsız")
    taslak = o.get("tur") == "taslak"
    if ol == "fatura_yaz" and o.get("siparis"):
        sp = o["siparis"]
        t = collections.Counter()
        for r in o["satirlar"]:
            if r.get("satir") and r.get("siparis", sp) == sp:
                t[r["satir"]] += binde(r["miktar"])
        if any(c > 1 for c in collections.Counter(r["satir"] for r in o["satirlar"] if r.get("satir")).values()):
            e.add("G32 aynı satır bir faturada iki kez")
        fat = {k: once.say(sp, k, "Fatura") + v - once.sip[sp]["satirlar"][k]["miktar"] for k, v in t.items()}
        if red("siparis_kapali"):
            e.add("G36 kapalıdan taslak red" if taslak else "G36 kapalıdan fatura red")
        elif red("fazla_onayi"):
            if not taslak:
                e.add("G28 fatura fazla red")
            elif max(fat.values(), default=0) <= 0:
                e.add("G29 taslak fazla red (öbür taslak yüzünden)")
        elif kab and not taslak and not o.get("onay"):
            if 0 in fat.values():
                e.add("G28 fatura tam sınırda, sorusuz")
            if any(v + once.say(sp, k, "Taslak") > 0 for k, v in fat.items()):
                e.add("G28 fatura: taslaklar sayılmadığı için sorusuz")
        if kab and any(f["siparis"] == sp and f["durum"] == "Fatura" and f["tarih"][:4] < o["tarih"][:4] and once.bagli(f) for f in once.fat.values()):
            e.add("G45 eski yıl faturalı siparişe yeni yılda fatura")
    if ol == "taslagi_kaydet" and red("siparis_kapali"):
        e.add("G36 kapalının taslağını kaydetme red")
    if ol == "fatura_geri_yukle" and red("fazla_onayi"):
        e.add("G31 geri yüklemede fazla red")
    if ol == "fatura_geri_yukle" and red("siparis_silinmis"):
        e.add("G38 siparişi silinmiş faturanın geri yüklenmesi red")
    if ol == "siparis_duzenle":
        s = once.sip[o["siparis"]]
        for n, k in (("siparis_kapali", "G36 kapalıyı düzenleme red"), ("faturalananin_altinda", "G37 faturalananın altına red"), ("para_birimi_degistirilemez", "G37 para birimi red")):
            if red(n):
                e.add(k)
        if red("cari_degistirilemez") and not s["kapali"]:
            e.add("G37 faturalı siparişin carisi red")
        if "satirlar" in o:
            yeni = {r["satir"]: binde(r["miktar"]) for r in o["satirlar"]}
            for k, r in s["satirlar"].items():
                f, t = once.say(o["siparis"], k, "Fatura"), once.say(o["siparis"], k, "Taslak")
                if red("faturali_satir_silinemez") and k not in yeni:
                    if f:
                        e.add("G37 faturalı satırı silme red")
                    elif t:
                        e.add("G37 yalnız taslaktaki satırı silme red")
                if kab and f and yeni.get(k) == f < r["miktar"]:
                    e.add("G37 tam faturalanana indirme")
        if kab:
            e.add("G37 sipariş düzenleme kabul")
            if o.get("cari", s["cari"]) != s["cari"]:
                e.add("G37 faturasız siparişin carisi değişir")
    if ol == "siparis_sil":
        if sonuc == "red" and not kab:
            e.add("G38 faturalı siparişi silme red" if once.yasayan(o["siparis"], ("Fatura",)) else "G38 yalnız taslağı olanı silme red")
        elif any(f["siparis"] == o["siparis"] and once.bagli(f) for f in once.fat.values()):
            e.add("G38 iptal / silinmiş faturalı sipariş silinir")
    if ol == "siparis_geri_yukle":
        e.add("G38 sipariş geri yükleme" if kab else "G38 başka sipariş yaşarken geri yükleme red")
    # numara
    if ol in ("teklif_yaz", "siparis_yaz", "teklif_kabul") and kab:
        kutu, a = (son.teklif, o["ad"]) if ol == "teklif_yaz" else (son.sip, o.get("ad") or o["siparis"])
        if kutu[a]["no"] == {"yil": 2027, "sira": 1}:
            e.add("G42 yeni yılda sıra 1'den")
        if o["tarih"][:4] != o["bugun"][:4]:
            e.add("G42 belge yılı yazıldığı yıldan başka")
        if any(b["silindi"] and b["no"]["yil"] == kutu[a]["no"]["yil"] for b in kutu.values()):
            e.add("G42 silinen numaradan sonra yeni belge")
    if ol in ("teklif_duzenle", "siparis_duzenle") and kab and "tarih" in o:
        b = (son.teklif if tek else son.sip)[tek or o["siparis"]]
        if int(b["tarih"][:4]) != b["no"]["yil"]:
            e.add("G42 tarih başka yıla düzeltilir")
    if red("yenileme"):
        e.add("G46 yenilemede siparişten fatura red" if ol == "fatura_yaz" else "G46 yenilemede teklif / sipariş red")
    if once.yenileme and ol == "fatura_iptal" and kab and bagli0:
        e.add("G46 yenilemede iptal yeni yılın kalanını değiştirir")
    e |= n_etiketleri(o, once, son, f0, f1, ol, ad, kab, neden, bagli0, kapali)
    # para (yenileme sırasında bakılmaz)
    if son.yenileme or not kab:
        return e
    if ol in ("tahsilat", "borc") and o["tarih"] < o["bugun"]:
        e.add("G51 geriye dönük " + ("tahsilat" if ol == "tahsilat" else "borç"))
    if ol in ("tahsilat", "borc", "fatura_yaz", "taksit_karti"):
        c = o.get("cari") or (f1 or {}).get("cari")
        parca = son.borc_parcalari(c)
        gunler = {p[1] for p in parca if p[4]}
        paralar = [p["tarih"] for p in son.para.values() if p["cari"] == c and not p["silindi"]]
        if gunler & set(paralar):
            e.add("G51 aynı gün borç ve tahsilat")
        v = collections.defaultdict(set)
        for p in parca:
            if p[4]:
                v[p[0]].add(p[1])
        if any(len(x) > 1 for x in v.values()):
            e.add("G51 eşit vade, belge tarihi ayrı")
        if ol != "tahsilat" and once.dagit(c)[1] > son.dagit(c)[1]:
            e.add("G51 avans sonraki borca gider")
        if ol == "tahsilat":
            a, b = once.dagit(c)[0], son.dagit(c)[0]
            if any(p[0] > o["bugun"] and b[p[5]] < a.get(p[5], 0) for p in parca):
                e.add("G51 günü gelmemiş taksit kapanır")
    kartli = f1 if ol in ("fatura_yaz", "fatura_kopyala", "taslagi_kaydet", "fatura_duzenle") and f1 and f1["durum"] == "Fatura" and f1["taksit"] else None
    yazilan = o.get("ad") if ol in ("fatura_yaz", "fatura_kopyala") else ad
    if kartli:
        f = kartli
        if ol == "fatura_yaz":
            e.add("G52 siparişten" + (" taksitli, dokunulmamış (işaretli)" if o.get("onceAvansiDus") is None else ", işaret kaldırılmış" if not o["onceAvansiDus"] else ""
                                      ) if f["siparis"] else "G52 siparişsiz" + (" taksitli, dokunulmamış (işaretsiz)" if o.get("onceAvansiDus") is None else ", işaretlenmiş" if o["onceAvansiDus"] else ""))
            e &= set(KURALLAR)
        elde = son.dagit(f["cari"], son=f["tarih"], haric=yazilan)[1]
        eski = {k: p for k, p in son.para.items() if p["cari"] == f["cari"] and not p["silindi"]}
        if not f["avansDus"] and elde and ol == "fatura_yaz":
            e.add("G53 işaretsiz, elde avans varken")
        if f["avansDus"] and ol != "fatura_duzenle":
            gun_gun = son.dagit(f["cari"], son=max([p["tarih"] for p in eski.values() if p["tarih"] <= f["tarih"]], default="0"), haric=yazilan)
            toplam_para = sum(p["tutar"] for p in eski.values() if p["tarih"] <= f["tarih"])
            if f["dusen"]:
                e.add("G54 düşen avans > 0")
                if f["pesin"]:
                    e.add("G54 peşin + düşen avans birlikte")
                if f["dusen"] < toplam_para and f["dusen"] < f["toplam"] - f["pesin"]:
                    e.add("G55 eski borç kaporanın bir kısmını alır")
                if any(p["tarih"] == f["tarih"] for p in eski.values()):
                    e.add("G55 kapora fatura GÜNÜ alınmış")
                if f["siparis"] and any(g is not f and g["siparis"] == f["siparis"] and g["dusen"] and g["durum"] == "Fatura" for g in son.fat.values()):
                    e.add("G55 siparişten ikinci taksitli faturaya da avans düşer")
            elif toplam_para:
                e.add("G55 eski borç kaporanın hepsini alır, düşmez")
            if toplam_para and any(k["cari"] == f["cari"] for k in son.kart.values()):
                e.add("G55 süren kart kaporayı alır")
            if any(p["tarih"] > f["tarih"] for p in eski.values()):
                e.add("G55 fatura tarihinden sonra alınmış para var")
            del gun_gun
        if f["tarih"] < o["bugun"] and ol != "fatura_duzenle":
            e.add("G55 geriye dönük tarihli taksitli fatura")
        if f["toplam"] - f["pesin"] == f["dusen"]:
            e.add("G57 taksitlenecek 0, kart yok")
        t = f["taksitler"]
        if t and t[0]["tutar"] != t[-1]["tutar"]:
            e.add("G57 kuruş farkı son taksitte")
        if f["taksit"]["ilkVade"] == f["tarih"]:
            e.add("G57 ilk vade fatura günü")
    if ol == "fatura_duzenle" and kartli and f0["durum"] == "Fatura":
        f = kartli
        if f0["taksit"]:
            if f["toplam"] != f0["toplam"] and f["avansDus"]:
                e.add("G58 toplam değişir, düşen avans " + ("değişir" if f["dusen"] != f0["dusen"] else "aynı"))
            if f["pesin"] != f0["pesin"]:
                e.add("G58 peşin değişir")
            if f["taksit"] != f0["taksit"]:
                e.add("G58 plan değişir")
            if f["avansDus"] != f0["avansDus"]:
                e.add("G58 seçim değişir")
            if all(f[a] == f0[a] for a in ("toplam", "pesin", "taksit", "avansDus")):
                if f["tarih"] != f0["tarih"]:
                    e.add("G58 yalnız fatura tarihi değişir")
                elif f["avansDus"] and tanim(son, ad) != f["dusen"]:
                    e.add("G58 hiçbiri değişmez, tanım başka sayı verirdi: AYNEN")
    e |= n_para(o, once, son, f0, f1, ol, ad)
    for c in son.cari:
        k = son.dagit(c)[0]
        if any(v and q[0] == "F" and q[2] == "dusen" for q, v in k.items()):
            e.add("G56 düşen kısım yeniden açılır")
    return e


def ana():
    p = argparse.ArgumentParser()
    p.add_argument("--tohum", default="1-5")
    p.add_argument("--dizi", type=int, default=1000)
    p.add_argument("--islem", type=int, default=60)
    a = p.parse_args()
    ilk, _, son = a.tohum.partition("-")
    dizi, olay, atilan, tur = collections.Counter(), collections.Counter(), collections.Counter(), collections.Counter()
    asil = U.Uretici.olay

    def saran(self, ol, /, **k):
        r = asil(self, ol, **k)
        if r is None:
            o = {"olay": ol, "bugun": self.gun.isoformat(), **k}
            m = copy.deepcopy(self.m)
            s = m.uygula(o)
            if s["sonuc"] == "sus":
                n = s["nedenler"][0]
            else:
                c = m.durum()
                n = "sayı okunamıyor: " + next((c["cariler"][q]["sus"] for q in ("M1", "M2") if "sus" in c["cariler"].get(q, {})), "aynı gün ve aynı vadeli iki borç (SORU 9)")
            atilan[(re.sub(r"\s+", " ", n), ol)] += 1
        return r

    U.Uretici.olay = saran
    n = toplam = 0
    for t in range(int(ilk), int(son or ilk) + 1):
        for i in range(a.dizi):
            olaylar = U.senaryo(t * 100000 + i, a.islem)["olaylar"]
            n += 1
            m, gorulen = Ikinci(), set()
            for o in olaylar:
                toplam += 1
                once = copy.deepcopy(m)
                sonuc, neden = m.uygula(o)
                if o["olay"] == "fatura_duzenle" and sonuc == "kabul" and "tarih" in o and m.fat[o["fatura"]]["durum"] == "Taslak":
                    m.fat[o["fatura"]]["tarihi_cekildi"] = True
                tur[(o["olay"], sonuc)] += 1
                e = etiketle(o, once, m, sonuc, neden)
                olay.update(e)
                gorulen |= e
            dizi.update(gorulen)
    print(f"{n} dizi, {toplam} olay\n\nkural | dizi | olay")
    for k in KURALLAR:
        print(f"{k} | {dizi[k]} | {olay[k]}" + ("  <-- KÖR" if dizi[k] < 20 else ""))
    print("\nüreticinin diziye almadığı (modelin sustuğu) denemeler:", sum(atilan.values()))
    neden = collections.Counter()
    for (q, _), v in atilan.items():
        neden[q] += v
    for q, v in neden.most_common():
        print(f"  {v:6d}  {q}   [{', '.join(f'{o} {w}' for (z, o), w in atilan.most_common() if z == q)[:160]}]")
    print("\nolay türü:", ", ".join(f"{o} {s} {v}" for (o, s), v in sorted(tur.items())))


if __name__ == "__main__":
    ana()
