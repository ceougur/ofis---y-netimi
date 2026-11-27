#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Muhasebe kâhin modeli — MUTASYON testi (testin dişi, CLAUDE.md KANIT KURALI 3 / ders 7).

  python3 test/bagimsiz/muhasebe/mutasyon.py

Her mutant model.py KAYNAĞINDA tek bir kuralı bozar (metin değişikliği; değişecek parça kaynakta tam bir kez geçmeli), bozuk kaynak
"model" modülü olarak yüklenir ve test_model.py (diskteki dosyaların güncelliğini denetleyen Dosyalar sınıfı hariç) ona karşı koşar.
Her mutantı en az bir test yakalamalı ("ÖLDÜ"); sağ kalan mutant = eksik test. Önce bozulmamış model koşulur (yeşil olmalı).
Çıkış: 0 bütün mutantlar öldü ve temel yeşil · 1 aksi.
"""

import contextlib
import io
import os
import sys
import types
import unittest

BURASI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, BURASI)
MODEL = os.path.join(BURASI, "model.py")

# (ad, [(eski, yeni), …]) — eski kaynakta tam bir kez geçer
MUTANTLAR = [
    ("M01 açılış karşı hesabı 500 (30.10 düzeni, M-01…M-09)",
     [('return ESKI_ACILIS_KARSI if self.kural == "2.4.9" else G', 'return ESKI_ACILIS_KARSI')]),
    ("M03 7/A yansıtma 760 → 632 (N-02)", [('"760": ("631", "761")', '"760": ("632", "761")')]),
    ("M04 780 faaliyet giderine (H yerine E, §7.1)", [('"780": ("Finansman Giderleri", "MAL", "H")', '"780": ("Finansman Giderleri", "MAL", "E")')]),
    ("M05 alacaklı müşteri netleşir, 340 yok (§7.3)", [('"120": "III.D"', '"120": "KD"')]),
    ("M06 değerlemede dönem başı stok yok sayılır (§5.1)",
     [("dq = {u: dbs[u][0] for u in urunler}", "dq = {u: Fraction(0) for u in urunler}"),
      ("dv = {u: dbs[u][1] for u in urunler}", "dv = {u: 0 for u in urunler}")]),
    ("M07 alış iadesi ortalamaya girmez (§5.1)", [('elif tur in ("alis", "alis_iade"):', 'elif tur == "alis":')]),
    ("M08 eksi stok eksi değerle (KG-9 A)", [('deger = 0 if self.k.KG9 == "A" else yuvarla(miktar * birim)', 'deger = yuvarla(miktar * birim)')]),
    ("M09 kapanışta stok değerlemesi yok (N-01)",
     [('fark = arsiv.ana_bakiye("153", K) - arsiv.deger(K)', 'fark = 0')]),
    ("M10 tamamlayıcı açılış fişinde 360 unutulur (N-13, 519 eşleşmesi)",
     [('if not bilanco_hesabi(h) or ana(h) == G:\n                continue\n            fark = v - kars',
       'if not bilanco_hesabi(h) or ana(h) in (G, "360"):\n                continue\n            fark = v - kars')]),
    ("M11 tevkifatlı satışta 391 = K (F-03)", [('Al(gelir, M), Al("391", K - T)])', 'Al(gelir, M - T), Al("391", K)])')]),
    ("M12 KG-6 A'da komisyon satış günü yazılmaz", [('if yol == "pos" and self.k.KG6 == "A" and v.get("komisyon"):', 'if False:')]),
    ("M13 KDV mahsubu devreden KDV'yi (D) yok sayar (V-01)", [('D = d.bakiyeler(t).get(("190", None), 0)', 'D = 0')]),
    ("M15 gelir tablosu dönem sonu sınıfını (N-01) dışlar (§4)",
     [('if m.tarih < a or m.sinif in GT_DISI:\n                continue\n            for s in m.satirlar:\n                h = s["h"]',
       'if m.tarih < a or m.sinif in (2, 3, 4):\n                continue\n            for s in m.satirlar:\n                h = s["h"]')]),
    ("M16 bilançoda tahmini SMM yok, gelir tablosunda var (YÜKSEK-1)", [("R[y] -= smm", "pass")]),
    ("M18 G ≠ 0 iken Kesin Değil yok (§7.4)", [('if bal.get((G, None), 0):\n            kd.append', 'if False:\n            kd.append')]),
    ("M19 iç yüzde KDV aşağı yuvarlanır (G-1, KG-2 B)",
     [('return yuvarla(Fraction(k.v["tutar"]) * oran / (100 + oran))', 'return int(Fraction(k.v["tutar"]) * oran / (100 + oran))')]),
    ("M20 yarım yukarı yerine bankacı yuvarlaması (G-1)", [("return int(math.floor(x + Fraction(1, 2)))", "return round(x)")]),
    ("M21 kira stopajı 360'a değil cariye (F-06)",
     [("ch = M + K - T - S\n", "ch = M + K - T\n"), ('Al("360", T + S)])\n        self.m(k, k.tarih, ("cari", c), -ch)',
                                                     'Al("360", T)])\n        self.m(k, k.tarih, ("cari", c), -ch)')]),
    ("M22 bekleyen POS açılışı brüt (N-11, KG-6 A)",
     [('tutar = it["brut"] - it["iade"] - ((it["kom"] - it["kom_iade"]) if self.k.KG6 == "A" else 0)', 'tutar = it["brut"] - it["iade"]')]),
    ("M23 Devri Yenile eski devir satırlarını silmez (N-14)",
     [("for kid in [i for i, k in yeni.kaynaklar.items() if k.devir == did]:", "for kid in []:")]),
    ("M24 aynı gün sırası sınıfsız (G-4, ders 31)", [("return (m.tarih, SINIF_SIRASI[m.sinif], m.seq, m.id)", "return (m.tarih, m.seq, m.id)")]),
    ("M25 iptal edilen faturanın peşin ödemesi kalır (F-15)", [('return f is None or f.durum != "aktif"', "return False")]),
    ("M28 onaylı (ve bekleyen) 'Açılış Olabilir' 602.90'a (KG-16 A; bakım 8'de metni yeni koda taşındı)", [('acilis = v.get("onay") is not False', "acilis = False")]),
    ("M29 kilitli döneme yazım kabul (Ç3, 409)", [("if self.kilit is not None and tarih <= self.kilit:", "if False:")]),
    ("M30 POS valöründe iade düşülmez (D-04)",
     [('net = it["brut"] - it["iade"] - kom_kalan\n                self.madde(kk, it["valor"], 1, [Bo("102." + b, net), Al("108." + p, net)]',
       'net = it["brut"] - kom_kalan\n                self.madde(kk, it["valor"], 1, [Bo("102." + b, net), Al("108." + p, net)]')]),
    ("M33 devirde bekleyen POS açılmaz (N-11)", [('if it.get("gecersiz") or it["valor"] <= K:', "if True:")]),
    ("M34 açılış eşleştirme G'yi ters bakiyeye geçirebilir (M-11)",
     [("if g0 == 0 or (g0 > 0 and not 0 <= g1 < g0) or (g0 < 0 and not g0 < g1 <= 0):", "if g0 == 0:")]),
    ("M36 KG-3 A (onaylanan): kayıt tahsilatı gelire", [("return CARISIZ_PASIF if kayit else CARISIZ_GELIR", "return CARISIZ_GELIR")]),
    ("M37 borçlu 360 pasifte eksi kalır (KG-14)", [('if ters and tr == "KG14":', "if False:")]),
    ("M40 tahmini SMM'de dönem başı değeri yok (KG-11 A)", [("v0 = self.deger(onceki(ya))", "v0 = 0")]),
    ("M41 devirde açık şüpheli karşılığı açılmaz (N-12)",
     [('if P:\n            self.madde(k, k.tarih, 0, [Bo(G, P), Al("129", P, c)], alt=1)',
       'if False:\n            self.madde(k, k.tarih, 0, [Bo(G, P), Al("129", P, c)], alt=1)')]),
    # M42 (yoldaki transfer devirde açılmaz) KALKTI — bakım 12 S175 = C: 108.90 hiçbir senaryoda oluşmaz, kural yok (README bakım 12 Ş1)
    ("M43 POS komisyonu 760'a (2.5.1 kararı erken)", [('POS_KOMISYON = "653"', 'POS_KOMISYON = "760"')]),
    ("M44 103 düzenleyici değil, pasif (§7.2)",
     [('"103": ("Verilen Çekler ve Ödeme Emirleri (−)", "A-", "I.A")', '"103": ("Verilen Çekler ve Ödeme Emirleri (−)", "P", "III.A")')]),
    ("M45 Diğer cari 120'ye (KG-25 B)", [('"diger": "336"', '"diger": "120"')]),
    ("M47 Devri Yenile çakışma denetimi yok (G7)", [('if cakisma:\n                raise Red("DEVIR_YENILE_CAKISMA"', 'if False:\n                raise Red("DEVIR_YENILE_CAKISMA"')]),
    ("M48 Devri Geri Al devir öncesi yedeğe dönmez (N-15)", [('self.canli = kayit["yedek"]', "pass")]),
    ("M49 şüpheliye alma borç bakiyesiyle sınırlanmaz (J-01)", [('if v["tutar"] > bak:', "if False:")]),
    ("M51 kural farkı fişi kilit gününe (ilk açık gün değil, KG-15 A)",
     [('f = d.fis_ekle(ertesi(d.kilit), 1, "kural_farki", satirlar, id=o.get("id"))', 'f = d.fis_ekle(d.kilit, 1, "kural_farki", satirlar, id=o.get("id"))')]),
    ("M54 Excel kartında önceden ödenen taksitten düşülmez (KG-5 A, B1; TYK'de kart_ac)",
     [('P = kt.get("odenen", 0) if (kt["kaynak"] == "excel" and self.k.KG5 == "A") else 0', "P = 0")]),
    ("M55 kapanmış dosyada hesaplanmış Dönem Net Kârı satırı da yazılır (çift sayım)",
     [("if (c is not None and m.tarih <= c) or m.sinif in GT_DISI:", "if m.sinif in GT_DISI:")]),
    ("M02 açık kalemin defter karşılığı gelir / gider (G14, N-10, M3 satırı)",
     [('[L(self.ch(c), t, c, k="devir:" + c, tur="devir_cari"), L(G, -t)])', '[L(self.ch(c), t, c, k="devir:" + c, tur="devir_cari"), L("600" if t > 0 else "770", -t)])')]),
    ("M14 cari kalemleri açık kalemler düşülmeden (G2, M2 net kalan)",
     [('artik = ch_bal - sum(x["kalan"] if x["taraf"] == "b" else -x["kalan"] for x in ayri) - kart_top', "artik = ch_bal - kart_top")]),
    ("M17 KG-12 A'da önceki yıllar ayrılmaz (M4 fişi yok)",
     [('if self.k.KG12 == "A":                       # KG-12 A + M4', 'if False:                       # KG-12 A + M4')]),
    ("M26 karşılık çözülmesi yok (J-04 / K6)", [('if r["karsilik"] > r["kalan"]:           # J-04 / K6', "if False:           # J-04 / K6")]),
    ("M27 KG-5 A'da önceden ödenen de maddelenir",
     [('T - P, c, k="taksit:" + k.id, tur="taksit", vade=ilk, kart=k.id), Al(G, T - P)', 'T, c, k="taksit:" + k.id, tur="taksit", vade=ilk, kart=k.id), Al(G, T)')]),
    ("M31 bağ (Kapatılacak Fatura / iade / kart) hedefini kapatmaz (EK-1 §1 adım 3)",
     [('                        else:\n                            q.bagla(o, hed)', '                        else:\n                            pass')]),
    ("M32 vadesi bugün olan gecikmiş sayılır (M1f)", [('if o["vade"] < t:', 'if o["vade"] <= t:')]),
    ("M32b vadesi dün olan gecikmiş sayılmaz — gecikme ertesi gün değil iki gün sonra (M1f; bakım 3 E3)", [('if o["vade"] < t:', 'if o["vade"] < onceki(t):')]),
    ("M35 KG-7 A'da KDV indirim dönemi alanı yok sayılır",
     [('ia = e.get("indirim_ayi") if (s["h"] == "191" and kg7 == "A") else None', "ia = None")]),
    ("M38 kural farkı düzeltme fişi ters yönde (KG-15 A, N-16)",
     [("satirlar = [L(h, v, c) for (h, c), v in sorted(top.items()", "satirlar = [L(h, -v, c) for (h, c), v in sorted(top.items()")]),
    ("M39 ekstrede açık alış kalemi Alacak Toplamı'ndan düşülmez (M12)",
     [('at = ha - sum(x["kalan"] for x in ayri if x["taraf"] == "a")', "at = ha")]),
    ("M46 devir açılışında 191 dönem etiketi kaybolur (M8-3, M8-4)",
     [("tamam.append(L(h, x, None, donem=dn))", "tamam.append(L(h, x, None))")]),
    ("M50 hesapsız hareket banka hesabına (K-14)", [("+ sup + [L(G, -s)])", '+ sup + [L("102.B1", -s)])')]),
    ("M52 N-07 kâr / zarar hesabı ters (590 ↔ 591)",
     [('L("590" if sonuc > 0 else "591", -sonuc)', 'L("591" if sonuc > 0 else "590", -sonuc)')]),
    ("M53 gecikmişe fatura girmez (B1 A'ya aykırı)", [('if self.k.B1 != "A" and o["tur"] == "fatura":', 'if o["tur"] == "fatura":')]),
    ("M56 devirde 191 / 391 dönemlere bölünmez (M8-3)",
     [("if h in KDV_HESAPLARI:\n                for (hh, dn), x in sorted(et.items()", "if False:\n                for (hh, dn), x in sorted(et.items()")]),
    ("M57 açık kalem dağıtımında mahsup (F-16) yok sayılır",
     [("for (tarih, seq, k1, k2, tut, kid) in g.mahsup:", "for (tarih, seq, k1, k2, tut, kid) in []:")]),
    # ---- EK-1 + S1–S5 + KG-3 (bakım 05.11.2026)
    ("N01 S1: vadesiz kalem hiç gecikmez", [('"vade": vade or tarih, "sira": tuple(sira)', '"vade": vade or "9999-12-31", "sira": tuple(sira)')]),
    ("N02 S2: bağsız ödeme belge tarihi sırasıyla", [('return (o["vade"], o["tarih"], o["sira"])', 'return (o["tarih"], o["sira"])')]),
    ("N03 S2: eşit vadede giriş sırası (belge tarihi yok sayılır)", [('return (o["vade"], o["tarih"], o["sira"])', 'return (o["vade"], o["sira"])')]),
    ("N04 S3: şüpheli tutar gecikmişe girer", [('"gecikmis": top, "supheli": sup,', '"gecikmis": top + sup, "supheli": sup,')]),
    # N05 kaldırıldı: S7 A (kullanıcı 21:08) ile "cari bazında" artık DOĞRU davranış; tersi B17
    ("N06 M13: Şüpheliden Çıkar kalemleri çıkarma günü vadesiyle döner",
     [('self.ekle(x["k"], x["tur"], "b", x["kalan"], x["tarih"], x["vade"], x["sira"])', 'self.ekle(x["k"], x["tur"], "b", x["kalan"], tarih, tarih, sira)')]),
    ("N07 M13: J-01 şüpheli kuyruğuna taşımaz (bağsız alacak gibi)",
     [('q.supheliye(tutar, m.tarih, sira, e.get("kayit"))', 'q.ekle(None, "x", "a", tutar, m.tarih, None, sira)\n                    q.net()')]),
    ("N08 S4: mahsupta 191 brüt (eksi net hareket sayılmaz)", [('I = et.get(("191", ay), 0)', 'I = max(0, et.get(("191", ay), 0))')]),
    ("N09 S4: ters kayıt asıl kaydın ayına etiketlenir", [("k.tarih, zorla=k.tarih[:7])", "k.tarih)")]),
    ("N10 S4: KDV Mahsubu Güncel Değil uyarısı yok",
     [('if et.get(("191", ay), 0) or et.get(("391", ay), 0):\n                    kd.append(f"KDV_MAHSUBU_GUNCEL_DEGIL', 'if False:\n                    kd.append(f"KDV_MAHSUBU_GUNCEL_DEGIL')]),
    ("N11 M8-4 / EK-2 34: önceki yıl KDV mahsubu yapılmamış uyarısı yok",
     [("if v and dn and int(dn[:4]) < yil(t):       # M8-4", "if False:       # M8-4")]),
    ("N12 S5: ayrıca bağlanan tahsilat da faturayla düşer", [('if v.get("fatura") and v.get("fatura_odemesi"):', 'if v.get("fatura"):')]),
    ("N13 M2: devir açık kalemi K+1 vadesiyle",
     [('"tarih": o["tarih"],\n                         "vade": o["vade"], "sira": list(o["sira"])})', '"tarih": o["tarih"],\n                         "vade": t, "sira": list(o["sira"])})')]),
    ("N14 M2 B: yalnız faturalar ayrı açık kalem (Borç Yaz / açılış net satırda)",
     [('elif o["taraf"] == "b" or o["tur"] == "fatura":', 'elif o["tur"] == "fatura":')]),
    ("N15 M3 B: defterde her açık kalem ayrı satır",
     [('[L(self.ch(c), t, c, k="devir:" + c, tur="devir_cari"), L(G, -t)])',
       '[L(self.ch(c), x["kalan"] if x["taraf"] == "b" else -x["kalan"], c, k="devir:" + c, tur="devir_cari") for x in k.v.get("kalemler", [])]'
       ' + [L(self.ch(c), t - sum(x["kalan"] if x["taraf"] == "b" else -x["kalan"] for x in k.v.get("kalemler", [])), c, k="devir:" + c, tur="devir_cari"), L(G, -t)])')]),
    ("N16 M4 B: önceki yıl sonucu o yılın 31 Aralık'ına (kilitli döneme)",
     [('arsiv.fis_ekle(K, 4, "onceki_yil_sonucu"', 'arsiv.fis_ekle(yb, 4, "onceki_yil_sonucu"')]),
    ("N17 M4: 570 / 580 netleştirilir (yıl yıl brüt değil)", [('sat.append(L(f"570.{y}" if R > 0 else f"580.{y}", -R))', 'sat.append(L(f"570.{y}", -R))')]),
    ("N18 M5 B: eksi stok miktarı 0 devreder",
     [('kal = [{"urun": u, "miktar": x["miktar"], "deger": x["deger"]}', 'kal = [{"urun": u, "miktar": str(max(Fraction(x["miktar"]), Fraction(0))), "deger": x["deger"]}')]),
    ("N19 M7 B: önceki mali yılın farkı da 602 / 770'e", [("if sonuc_hesabi(h) and y < fis_yili:", "if False:")]),
    ("N20 M11: K 31 Aralık değilse de devir yapılır", [('if K[5:] != "12-31":', "if False:")]),
    ("N21 M11: ileri tarihli K kabul edilir", [('if bugun and K >= bugun:', "if False:")]),
    ("N22 M12: bakiyesi 0 cariye devir / ekstre satırı", [("if not ch_bal:                            # M12", "if False:                            # M12")]),
    ("N23 M1d: kapatılan kartın kalanı kuyruktan düşer", [('if top:\n            kk["kalani"].append', 'if False:\n            kk["kalani"].append')]),
    ("N24 M1e: Mevcut Borç kartı alttaki borcu tüketmez",
     [('for y in (secim if secim is not None else self.acik("b")):\n                    if y["kart"] or kalan <= 0 or y.get("bekle"):',
       'for y in []:\n                    if y["kart"] or kalan <= 0 or y.get("bekle"):')]),
    ("N25 bağ, hedefin bağsız kapanmış kısmını geri almaz (karar (2))",
     [('if x["tur"] != "kart_vazgec":                # 3. hedefin', 'if False:                # 3. hedefin')]),
    ("N27 M9: kısmi düşüşte de Devri Yenile çakışması",
     [("cakisma = [f for f, b in bagli.items() if b and not yeni_acik.get(f, 0)]", "cakisma = [f for f, b in bagli.items() if b and yeni_acik.get(f, 0) < b]")]),
    # ---- ana oturum ek maddeleri (K3 şüpheli alacak satırları, R-04 fatura geri yükleme)
    ("N28 K3: alacak satırı şüpheliden düşmez (tahsilat)",
     [("sup, cozulme, kalan = self._supheliden_dus(k, c, t, kart_t) if uygun else ([], [], t)", "sup, cozulme, kalan = ([], [], t)")]),
    ("N29 K3: Normal Cari Hesaba İşle yok sayılır", [('uygun = not v.get("normal_cari") and not v.get("fatura")', 'uygun = not v.get("fatura")')]),
    ("N30 K3: birden çok kayıtta en yeni önce", [('for r in self.supheli.get(c, []):\n            if kalan <= 0:', 'for r in reversed(self.supheli.get(c, [])):\n            if kalan <= 0:')]),
    ("N31 K3 (c): taksit tahsilatında kart tarihi kapısı yok",
     [('or (kart_tarihi is not None and kart_tarihi > r["tarih"]):', ":")]),
    ("N32 K3: Mevcut Borç kartının taksiti de tarih kapısına girer",
     [('if kt is not None and kt.get("ilk_kaynak", kt["kaynak"]) != "mevcut_borc":', "if kt is not None:")]),
    ("N33 K3 SINIR: normal tahsilat 120 bakiyesini aşabilir", [('elif acik and v["tutar"] > bak:', "elif False:")]),
    ("N34 K3: aynı gün sırası girilme sırasına göre (al → alacak satırı değil)", [('GUN_SINIFI = {"supheliye_al": 0,', 'GUN_SINIFI = {"supheliye_al": 3,')]),
    ("N35 K3: satıştan iade şüpheliden düşmez", [("sup, cozulme, kalan = self._supheliden_dus(k, c, M + K)", "sup, cozulme, kalan = ([], [], M + K)")]),
    ("N36 K3: Alacak Yaz şüpheliden düşmez",
     [("sup, cozulme, kalan = ([], [], t) if (borc or acilis) else self._supheliden_dus(k, c, t)", "sup, cozulme, kalan = ([], [], t)")]),
    ("N37 silinen kaydedilmiş fatura geri yüklenince etkin döner", [('k.durum = "iptal"                         # kaydedilmiş', 'k.durum = "aktif"                         # kaydedilmiş')]),
    ("N38 KG-3 A: carisiz Kasa girişi de 336.90'a (onaylanan metne aykırı)", [("return CARISIZ_PASIF if kayit else CARISIZ_GELIR", "return CARISIZ_PASIF")]),
    # ---- kâhin bakımı 2 (EK-2 / EK-2B + kullanıcı kararları 05.11 21:08 ve 21:30; README R1–R21)
    ("B01 R1 karar (1): aynı gün borç önce değil, giriş sırası", [('0 if s["b"] else 2, m.seq, m.id, i)', '2, m.seq, m.id, i)')]),
    ("B02 R2 karar (2): serbest kalan bağsız ödeme KENDİ tarihinde değil bağ gününde dağılır",
     [('self.cakisma[(self.ev, y["id"])] += n', 'self._eski_serbest(x, y, n) if x is not None else None')]),
    ("B03 R3 karar (3): kilitli dönemdeki bağsız kapanış kilitten sonraki bağla geri alınır",
     [("kilitli_bag = L is not None and self.simdi > L", "kilitli_bag = False")]),
    ("B03b R3 karar (3): kilit notu yazılmaz", [("if kil_f and gerek > 0:", "if False:")]),
    ("B03c R3 EK-2B §5.3: devir M2 karşılaştırmasında devirsiz eş kilitsiz", [("x.kilit = max(kilit, x.kilit) if x.kilit else kilit", "x.kilit = None")]),
    ("B04 R4 2B-S3: kart küçülmesi son taksitten (B dalı)",
     [('key=s2_anahtari):\n            if n <= 0:\n                break\n            m = min(n, o["kalan"])',
       'key=s2_anahtari, reverse=True):\n            if n <= 0:\n                break\n            m = min(n, o["kalan"])')]),
    ("B05 R4 32 (a): borçtan düşülen iade kartı küçültmez (bağsız alacak gibi)",
     [('if x["tur"] == "iade":                       # karar (4)', 'if False:                       # karar (4)')]),
    ("B05b R4 32 (a): kart alttaki borçtan büyük kalır (eski kart_fark avansı)",
     [("eksik = kalan if tuketen else 0",
       'eksik = 0\n        if tuketen and kalan:\n            self.ekle("kart_fark:" + kid, "kart_fark", "a", kalan, tarih, tarih, sira)')]),
    ("B06 R4: paralı iade de kartı küçültür", [('link = "iade_para:" + k.id               # iade kendi', 'link = "fatura:" + v["asil_fatura"]               # iade kendi')]),
    ("B07 R5 karar (5): fatura durumu net kuyruktan (karşı yönlü fatura kendiliğinden kapatır)",
     [("q = self.kuyruk(c, t, fg=True)\n", "q = self.kuyruk(c, t)\n")]),   # bakım 14: metin yeni koda taşındı (anlam aynı)
    ("B08 R5 karar (5) B: alış faturası gecikmişten düşülmez (yalnız Mahsup Et)",
     [('if self.fg and a["tur"] == "fatura" and b["tur"] == "fatura":', 'if a["tur"] == "fatura" and b["tur"] == "fatura":')]),
    ("B09 R6 karar (6): önceden kapatılmış kart da borçta kalır (eski 689 kaybolur)",
     [('if k.v.get("eski") or self.kural == "2.4.9":', 'if self.kural == "2.4.9":')]),
    ("B09b R6 karar (6) B: Kartı Kapat kalanı 689'la borçtan düşer", [('if k.v.get("eski") or self.kural == "2.4.9":', "if True:")]),
    ("B10 R7 karar (7): Devri Yenile eski açılış fişini silmez (iki açılış fişi)",
     [("yeni.fisler = [f for f in yeni.fisler if f.kaynak != did]", "yeni.fisler = list(yeni.fisler)")]),
    ("B11 R8 EK-2B 33: Kasa açılışı ilk hareketten sonraya düzeltilebilir", [('if ilk and dg["tarih"] > min(ilk):', "if False:")]),
    ("B12 R9 EK-2B 35: faturanın kendi kartı fatura iptal / silinince kalmaz değil (kalır)",
     [('if f is None or f.durum != "aktif":\n                self._kart_iptal(k, v, f)\n                return', 'if False:\n                self._kart_iptal(k, v, f)\n                return')]),
    ("B13 R9 EK-2B 35: tahsilatlı kartın faturası silinebilir", [('raise Red("FATURA_SIL_TAHSILATLI_KART", k.id)', "pass")]),
    ("B14 R10 EK-2 25: önceki yıl sonucu kapanış sırasında (N-01'den sonra; G-4 eski)", [("SINIF_SIRASI = {0: 0, 1: 1, 4: 2, 2: 3, 3: 4}", "SINIF_SIRASI = {0: 0, 1: 1, 4: 4, 2: 3, 3: 4}")]),
    ("B15 R11 EK-2 26: 570 / 580 yıl alt hesabı yok", [('sat.append(L(f"570.{y}" if R > 0 else f"580.{y}", -R))', 'sat.append(L("570" if R > 0 else "580", -R))')]),
    ("B15b R11 EK-2 26: eşleştirmede yılsız 570 .0000 almaz", [('if h in ("570", "580"):', "if False:")]),
    ("B16 R12 EK-2 27: ekstre toplam satırı vadeli (K)",
     [('satir.append({"tarih": t, "aciklama": aciklama, "borc": borc, "alacak": alacak, "vade": vade, "bakiye": bak})',
       'satir.append({"tarih": t, "aciklama": aciklama, "borc": borc, "alacak": alacak, "vade": vade or K, "bakiye": bak})')]),
    ("B17 R13 S7 B (eski N05'in tersi): şüpheli carisine şüphelisiz gecikmiş otomatik gider",
     [('elif g["gecikmis"] > 0:\n                oto[c] = g["gecikmis"]', 'if g["gecikmis"] > 0:\n                oto[c] = g["gecikmis"]')]),
    ("B18 R14 EK-2 31: kayıtsız şüpheli işleminde varsayılan kayıt (senaryo hatası değil)",
     [('if not v.get("kayit"):                       # EK-2 31', 'if False:                       # EK-2 31')]),
    ("B19 R15 EK-2 34: Kesin Değil eski ad, ay listesi yok",
     [('kd.append(f"ONCEKI_YIL_KDV_MAHSUBU_YAPILMAMIS:{dn}")', 'kd.append("ARALIK_KDV_MAHSUBU_YAPILMAMIS")')]),
    ("B19b R15 EK-2 34: t'nin yılındaki mahsupsuz ay bilgi uyarısı yok", [('bilgi.append(f"KDV_MAHSUBU_YAPILMAMIS:{dn}")', "pass")]),
    ("B20 R16 EK-2 36: alacaklı 127 340'a brütleşmez",
     [('"121": "KD", "127": "III.D",', '"121": "KD",')]),
    ("B21 R17 EK-2 38 (eski N26'nın tersi): gider türü boş → 770.90", [('if not g:\n        return "770"', "if not g:\n        return SINIFLANDIRILMAMIS_GIDER")]),
    ("B22 R18 EK-2 39: hesap adında (Geçici)",
     [('"519": ("Eşleştirilecek Açılış Bakiyeleri", "Ö", "V.G")', '"519": ("Eşleştirilecek Açılış Bakiyeleri (Geçici)", "Ö", "V.G")')]),
    ("B23 R19 EK-2 40: 691 N-04'te 690'a kapanır", [('ana(h) not in ("690", "691", "692") and v:', 'ana(h) not in ("690", "692") and v:')]),
    ("B23b R19 EK-2 40: 691 692'ye kapanmaz (açık kalır)", [('+ ([L("692", v691), L("691", -v691)] if v691 else [])', "")]),
    ("B24 R20 S8: karşılıksız evrak kapattığı faturayı yeniden açmaz (eski M1c)",
     [('if e.get("tur") == "karsiliksiz" and e.get("evrak_kaynak") and not e.get("kart_tahsilati"):', "if False:")]),
    ("B24b R20 S8 'taksitli değişmez' yok: kart tahsilatı çeki de taksiti yeniden açar",
     [('if e.get("tur") == "karsiliksiz" and e.get("evrak_kaynak") and not e.get("kart_tahsilati"):',
       'if e.get("tur") == "karsiliksiz" and e.get("evrak_kaynak"):')]),
    ("B30 R2 Mahsup Et hedefin bağsız kapanmış kısmını geri almaz",
     [("if tut > 0:\n                    self._ayir_iste([x], tut, kaynak)", "if False:\n                    self._ayir_iste([x], tut, kaynak)")]),
    # ---- kâhin bakımı 3 (README T1–T13): S11, S12
    ("B31 T1 S11 yok: kilitli dönemdeki kapanış da karşılıksızla geri alınır (S8 harfiyen)",
     [("if L is not None and es[0][0].tarih <= L < m.tarih:", "if False:")]),
    ("B31b T3 S11 kilit günü dahil değil (kilit günü alınan çek açık dönem sayılır)",
     [("es[0][0].tarih <= L < m.tarih:", "es[0][0].tarih < L < m.tarih:")]),
    ("B31c T2 S11 tedarikçi tarafı yok: ciro dönüşü kilitli alış kapanışını geri alır",
     [("es[0][0].tarih <= L < m.tarih:", 'es[0][0].tarih <= L < m.tarih and e.get("tur") == "karsiliksiz":')]),
    # B31d (S11 avansında kâhin susmaz) kâhin bakımı 4'te KALDIRILDI: S18 A ile susma yok → tersi B34
    ("B32 T2 M1c ayrı borcun vadesi karşılıksız günü değil (hiç gecikmez)",
     [('ek = {"evrak_kaynak": e.get("kaynak"), "kart_tahsilati": e.get("kart_tahsilati")}',
       'ek = {"evrak_kaynak": e.get("kaynak"), "kart_tahsilati": e.get("kart_tahsilati"), "vade": "9999-12-31"}')]),
    ("B33 T9 S12 yok: Kasa açılışından önce tarihli Kasa hareketi kabul", [("if a0 is None or tarih >= a0:\n            return", "if True:\n            return")]),
    ("B33b T10 S12 açılış günündeki Kasa hareketi de reddedilir",
     [("if a0 is None or tarih >= a0:", "if a0 is None or tarih > a0:"), ('anah == ("kasa",) and t < a0]', 'anah == ("kasa",) and t <= a0]')]),
    ("B33c T12 S12 düzeltmede yok: Kasa hareketi açılıştan önceye taşınabilir",
     [("self._kasa_acilis_oncesi(d, dg.get(\"tarih\", k.tarih), lambda dd: self._duzelt(dd.kaynaklar[k.id], dg))", "pass")]),
    ("B33d T9 S12 yalnız Kasa Giriş / Çıkış (nakit tahsilat, ödeme, çekin Kasa'dan tahsili Kasa hareketi sayılmaz)",
     [('if tur not in ("kasa_acilis", "devir_kasa") and not yedek:\n            self._kasa_acilis_oncesi(',
       'if tur in ("kasa_giris", "kasa_cikis") and not yedek:\n            self._kasa_acilis_oncesi(')]),
    # ---- kâhin bakımı 4 (README Y1–Y23): S14, S15, S18, S19, S20, S21
    ("B34 Y10 S18 B: L'de tamamen dağılmamış (avans) evrakın karşılıksızı S8 ile geri alınır (bakım 3'ün eski T1 okuması)",
     [("es[0][0].tarih <= L < m.tarih:", "es[0][0].tarih <= L < m.tarih and not self.l_sonu_acik(c, hedef, L):")]),
    ("B35 Y11 S19 B: S11 / R3 kararı güncel kilide göre (yazılış kilidi yok)", [("L = k.kilit if k is not None else self.kilit", "L = self.kilit")]),
    ("B35b Y12 S19 B (yalnız R3): bağ kararı güncel kilide göre",
     [("L = self.kilit_of(kaynak) if (self.kilit_of is not None and kaynak) else self.kilit", "L = self.kilit")]),
    ("B35c Y14: devir K sonrası kayıtları K kilidiyle değerlendirmez (devirsiz eş devirliden ayrışır)", [("            k.kilit = K\n", "            pass\n")]),
    ("B40 Y1 S14 yok: şüpheli faturaya bağlı çek / senet 120'de (eski plan (b))", [("if not uygun and self._s14_aday_mi(k, c, yol):", "if False:")]),
    ("B40b Y2 S14 B: bağlı çek / senet her durumda 128'den (en eski kayıt)",
     [('uygun = not v.get("normal_cari") and not v.get("fatura")', 'uygun = not v.get("normal_cari") and not (v.get("fatura") and yol not in ("cek", "senet"))')]),
    ("B40c Y4 S14 sınırı eski: SUPHELI_NORMAL_ASIM bağlı çekin tamamına",
     [('normal = v["tutar"] - sum(n for _, n in g.s14.get(kid, []))', 'normal = v["tutar"]')]),
    ("B40d Y3 S14: 128 kalemi taşıyan kayıttan değil en eski açık kayıttan",
     [('r = next((r for r in self.supheli.get(c, []) if r["id"] == kayit and r["kalan"] > 0), None)',
       'r = next((r for r in self.supheli.get(c, []) if r["kalan"] > 0), None)')]),
    # B40e (S14 kısmi aktarılmış faturada kâhin susmaz) kâhin bakımı 5'te KALDIRILDI: S25 (a) A ile susma yok → tersi B50c
    ("B40f Y3 S14: şüpheli kuyruğunda bağlı kalem değil vadesi ilk gelen kapanır",
     [('key=lambda x: (x["k"] != hedef,) + s2_anahtari(x)):', "key=s2_anahtari):")]),
    ("B41 Y8 S15 B: tahsilatlı kartın faturası iptal edilemez",
     [('k = self._hedef(o, d)\n        kartlar = self._s210_kartlar(d, k)',   # bakım 14: metin yeni koda taşındı (anlam aynı)
       'k = self._hedef(o, d)\n        if any(y.tur == "tahsilat" and y.durum == "aktif" and y.v.get("taksit_karti") in {x.id for x in d.kaynaklar.values() '
       'if x.tur == "taksit_karti" and x.v.get("kaynak") == "fatura" and x.v.get("fatura") == k.id} for y in d.kaynaklar.values()):\n'
       '            raise Red("FATURA_IPTAL_TAHSILATLI_KART", k.id)\n        kartlar = self._s210_kartlar(d, k)')]),
    ("B41b Y8 S15 / S5 B: kart tahsilatları iptal edilen faturayla düşer (avans olmaz)",
     [("        return False\n\n    def _link",
       '        kk = self.d.kaynaklar.get(v.get("taksit_karti") or "")\n        if kk is not None and kk.v.get("kaynak") == "fatura":\n'
       '            f = self.d.kaynaklar.get(kk.v.get("fatura"))\n            return f is None or f.durum != "aktif"\n        return False\n\n    def _link')]),
    ("B41c Y9 S15: tahsilatlı kart iptalde kapanmaz, kalkar (raporda yok)",
     [('                                                       for x in self.d.kaynaklar.values()):\n            self.kart_iptal[k.id] = {"cari": v["cari"], "tarih": k.tarih, "seq": k.seq}',
       '                                                       for x in self.d.kaynaklar.values()):\n            pass')]),   # bakım 14: S210'un aynı satırından ayırmak için bağlamla (anlam aynı)
    ("B42 Y15 S20 B: açılıştan önceye düşen Kasa kaydı Silinenler'den geri yüklenemez",
     [('if k.tur in FATURA_TURLERI and k.durum == "silindi":',
       'self._kasa_acilis_oncesi(d, k.tarih, lambda dd: (setattr(dd.kaynaklar[k.id], "durum", "aktif"), k.id)[1])\n'
       '        if k.tur in FATURA_TURLERI and k.durum == "silindi":')]),
    ("B42b Y15 S20 B: yedekten gelen eski veri de S12 ile reddedilir",
     [('if tur not in ("kasa_acilis", "devir_kasa") and not yedek:', 'if tur not in ("kasa_acilis", "devir_kasa"):')]),
    ("B42c Y17 S20: Mutabakat Testi uyarısı yok", [("out[x[5]] = min(out.get(x[5], x[0]), x[0])", "pass")]),
    ("B42d Y17 S20: değişmez geri yüklenen kaydı da hata sayar",
     [('\n           and not (acilis_geri or getattr(d.kaynaklar.get(x[5]), "geri", False))]', "]")]),
    ("B44 Y20 S21 yok: POS valörü resmî tatilde kaydırılmaz (yalnız hafta sonu)", [('tatil=self.kural != "2.4.9")', "tatil=False)")]),
    ("B44b Y20 S21: tatilden sonra gelen hafta sonu atlanmaz (tek gün kaydırma)",
     [('if g.weekday() < 5 and tt in (None, "yarim"):', 'if tt in (None, "yarim") and (g.weekday() < 5 or s != valor):')]),
    ("B44c Y20 S21: valör ÖNCEKİ iş gününe kayar", [("g += datetime.timedelta(days=1)", "g -= datetime.timedelta(days=1)")]),
    # ---- kâhin bakımı 5 (README Z1–Z12): S24, S25, S26, S27
    ("B50 Z5 S25 (a) B: kısmi aktarılmış faturada önce 120 kısmı, kalanı 128",
     [("kalan, p = pay, []                        # S25 (a) A: önce şüpheli kısım", 'kalan, p = max(0, pay - olcum.get("ch", 0)), []')]),
    ("B50b Z5 S25 (a) sınır: şüpheli kısımdan küçük tahsilat 128'e düşmez (yalnız kısmı tamamen kapatan)",
     [("                m = min(n, kalan)\n                if m > 0:", "                m = n if kalan >= n else 0\n                if m > 0:")]),
    ("B50c Z5 S25 (a) yok: kısmi aktarılmış faturada kâhin susar (bakım 4 Y5 S14_KISMI)",
     [('        self.s14_olcum[tid] = {"olc": olc, "ch": pch, "tutar": tut}',
       '        self.s14_olcum[tid] = {"olc": olc, "ch": pch, "tutar": tut}\n        if olc and pch and tut < sum(n for _, n in olc) + pch:\n'
       '            self.susulan_ek.append({"kaynak": tid, "neden": "S14_KISMI", "tutar": tut})')]),
    ("B51 Z6 S25 (b) B: faturanın açık kısmını aşan fazla reddedilir",
     [("        if not olcum:\n            return normal\n",
       '        if normal - sum(o["bagla"] for o in dd.kuyruk(v["cari"], tarih).ogeler if o["kaynak"] == kid and o["taraf"] == "a") > 0:\n'
       '            raise Red("S14_FAZLA", "fazla")\n        if not olcum:\n            return normal\n')]),
    # B51c (SUPHELI_NORMAL_ASIM fazlaya da uygulanır) bakım 12'de KURAL OLDU (S181 = B) — tersi B114
    ("B52 Z7 S25 (c) B: nakit / havale / POS bağlı tahsilat 120'de (bugünkü kural)",
     [('S14_YOLLARI = ("cek", "senet", "nakit", "havale", "pos", "kart")', 'S14_YOLLARI = ("cek", "senet", "kart")')]),
    ("B52b Z7 S25 (c) sınır: POS (brüt) kapsam dışı",
     [('S14_YOLLARI = ("cek", "senet", "nakit", "havale", "pos", "kart")', 'S14_YOLLARI = ("cek", "senet", "nakit", "havale", "kart")')]),
    ("B53 Z9 S26 B: geri yüklenmiş açılış öncesi Kasa kaydının tutar düzeltmesi de reddedilir",
     [("if not (k.geri and self._kasa_once_mi(d, k) and yeni_t == k.tarih):", "if True:")]),
    ("B53b Z9 S26 sınır: geri yüklenmiş kaydın tarihi açılıştan önceki başka güne de düzeltilir",
     [("if not (k.geri and self._kasa_once_mi(d, k) and yeni_t == k.tarih):", "if not (k.geri and self._kasa_once_mi(d, k)):")]),
    ("B53c Z9 S26 sınır: aynı tarihin açıkça yazılması 'tarih değişti' sayılır",
     [("if not (k.geri and self._kasa_once_mi(d, k) and yeni_t == k.tarih):", 'if not (k.geri and self._kasa_once_mi(d, k) and "tarih" not in dg):')]),
    ("B54 Z11 S27 B: yarım gün de tatil (valör sonraki iş gününe kayar)",
     [('if g.weekday() < 5 and tt in (None, "yarim"):', "if g.weekday() < 5 and tt is None:")]),
    ("B54b Z11 S27 sınır: yarım gün bir gün kayık (28 Ekim tam gün, 29 Ekim yarım gün)",
     [('"07-15", "08-30", "10-29")', '"07-15", "08-30", "10-28")'), ('RESMI_TATIL_YARIM = ("10-28",)', 'RESMI_TATIL_YARIM = ("10-29",)')]),
    ("B54c Z12 S27: doğrulanmamış dinî bayram penceresi iş günü sayılır (kâhin susmaz)",
     [("DINI_BAYRAM_DOGRULANMADI = ((", "DINI_BAYRAM_DOGRULANMADI = () and ((")]),
    ("B55 Z2 S24 B: S19 harfiyen — devir yazılış anındaki S8 sonucunu taşır (karşılıksız faturanın vadesiyle)",
     [("        s19 = s19_devir_kayitlari(yeni, K)\n", "        s19 = s19_devir_kayitlari(yeni, K)\n        self._s24_harfiyen(arsiv, yeni, s19)\n"),
      ('ek = {"evrak_kaynak": e.get("kaynak"), "kart_tahsilati": e.get("kart_tahsilati")}',
       'ek = {"evrak_kaynak": e.get("kaynak"), "kart_tahsilati": e.get("kart_tahsilati"), "vade": k.v.get("_s24_vade")}')]),
    ("B55b Z1 S24 sınır: kilit = K iken yazılmış K sonrası kayıt da Devir Raporu listesinde",
     [("(k.kilit is not None and k.kilit >= K)", "(k.kilit is not None and k.kilit > K)")]),
    # ---- kâhin bakımı 6 (README X1–X13): S39, S40, Z9
    ("B60 X1 S39 B: faturaya bağlı Kredi Kartına İade 120'de, şüpheli-normal aşım sınırına tabi",
     [('S14_YOLLARI = ("cek", "senet", "nakit", "havale", "pos", "kart")', 'S14_YOLLARI = ("cek", "senet", "nakit", "havale", "pos")')]),
    ("B61 X4 S39 sınır: aynı gün açılan şüpheli kaydına kart iadesi 120'de (kayıt tarihi < işlem)",
     [('            r["kalan"] > 0 and r["tarih"] <= k.tarih for r in self.supheli.get(c, []))',
       '            r["kalan"] > 0 and (r["tarih"] < k.tarih if yol == "kart" else r["tarih"] <= k.tarih) for r in self.supheli.get(c, []))')]),
    ("B62 X3 S39 sınır: kart iadesinin faturanın açık kısmını aşan fazlası reddedilir (S25 (b) karta uygulanmaz)",
     [("        if not olcum:\n            return normal\n",
       '        if v["yol"] == "kart" and normal - sum(o["bagla"] for o in dd.kuyruk(v["cari"], tarih).ogeler if o["kaynak"] == kid and o["taraf"] == "a") > 0:\n'
       '            raise Red("S39_FAZLA", "fazla")\n        if not olcum:\n            return normal\n')]),
    ("B63 X7 S40 B: geri yüklenmiş açılış öncesi Kasa kaydının açıklama / cari düzeltmesi T12 ile red",
     [("                self._s40_kapsam(k, dg)\n", '                if set(dg) - {"tarih", "tutar"}:\n                    raise\n                self._s40_kapsam(k, dg)\n')]),
    ("B64 X9 S40 sınır: cari düzeltmesi (para sonucu) red, açıklama kabul",
     [("                self._s40_kapsam(k, dg)\n", '                if "cari" in dg:\n                    raise\n                self._s40_kapsam(k, dg)\n')]),
    ("B65 X10 S40 sınır: tutar + açıklama aynı düzeltmede red (tek tek kabul)",
     [("                self._s40_kapsam(k, dg)\n", '                if "tutar" in dg and set(dg) - {"tarih", "tutar"}:\n                    raise\n                self._s40_kapsam(k, dg)\n')]),
    ("B66 X10 S40 sınır: tarih değişse de açıklama / cari düzeltmesi kabul",
     [("if not (k.geri and self._kasa_once_mi(d, k) and yeni_t == k.tarih):",
       'if not (k.geri and self._kasa_once_mi(d, k) and (yeni_t == k.tarih or bool(set(dg) & {"aciklama", "cari"}))):')]),
    ("B67 X12 Z9: S26 / S40 yalnız yedekten gelen kayıtta (Silinenler'den geri alınan T12 ile red)",
     [("        k.geri = True                                 # S20 A", '        k.geri = "silinenler"                         # S20 A'),
      ("if not (k.geri and self._kasa_once_mi(d, k) and yeni_t == k.tarih):", "if not (k.geri is True and self._kasa_once_mi(d, k) and yeni_t == k.tarih):")]),
    # ---- kâhin bakımı 7 (README V1–V10): S44, S45
    ("B70 V1 S44 B: geri yüklenmiş açılış öncesi Kasa kaydının bağ / Normal Cari düzeltmesi T12 ile red",
     [("                self._s40_kapsam(k, dg)\n", "                if set(dg) & set(S44_ALANLARI):\n                    raise\n                self._s40_kapsam(k, dg)\n")]),
    ("B71 V3 (a) S44 sınır: tarih değişse de bağ / Normal Cari düzeltmesi kabul",
     [("if not (k.geri and self._kasa_once_mi(d, k) and yeni_t == k.tarih):",
       "if not (k.geri and self._kasa_once_mi(d, k) and (yeni_t == k.tarih or bool(set(dg) & set(S44_ALANLARI)))):")]),
    ("B72 V1 S44 sınır: yalnız Kapatılacak Fatura bağı kabul; taksit kartı bağı ve Normal Cari T12 ile red",
     [("                self._s40_kapsam(k, dg)\n", '                if set(dg) & {"taksit_karti", "normal_cari"}:\n                    raise\n                self._s40_kapsam(k, dg)\n')]),
    ("B73 V5 S45 B: bağlı kaydın carisi değişince bağ düşer, kayıt yeni caride bağsız",
     [('            raise Red("BAG_KALDIRILMALI", "önce fatura / taksit kartı bağını kaldırın (S45 A; bağ sessizce kopmaz)")',
       "            return dict(dg, fatura=None, taksit_karti=None)")]),
    ("B74 V5 S45 sınır: yalnız Kapatılacak Fatura bağlı kayıt reddedilir (taksit kartı bağlı kabul)",
     [('return bool(k.v.get("fatura")) or bool(k.v.get("taksit_karti"))', 'return bool(k.v.get("fatura"))')]),
    ("B75 V5 S45 sınır: red yalnız cariye — aynı düzeltmedeki tutar / açıklama yazılır",
     [("                dg = self._s44_kapsam(d, k, dg)\n",
       "                try:\n                    dg = self._s44_kapsam(d, k, dg)\n                except Red:\n"
       '                    self._duzelt(k, {a: b for a, b in dg.items() if a != "cari"})\n                    d.degisti()\n                    raise\n')]),
    ("B76 V1 Z9 S44: bağ / Normal Cari düzeltmesi yalnız yedekten gelen kayıtta (Silinenler'den geri alınan T12 ile red)",
     [("        k.geri = True                                 # S20 A", '        k.geri = "silinenler"                         # S20 A'),
      ("                self._s40_kapsam(k, dg)\n",
       "                if k.geri is not True and set(dg) & set(S44_ALANLARI):\n                    raise\n                self._s40_kapsam(k, dg)\n")]),
    ("B77 V2 S44 sınır: bağ / seçim EKLEME kabul, KALDIRMA (null / false) T12 ile red",
     [("                self._s40_kapsam(k, dg)\n",
       "                if any(a in dg and dg[a] in (None, False) for a in S44_ALANLARI):\n                    raise\n                self._s40_kapsam(k, dg)\n")]),
    ("B78 V3 (d) / S56 sınır: şüpheli-normal aşım sınırında eşitlik de aşım (bakım 8: eşitlikte de SUPHELI_NORMAL_ASIM reddi)",
     [("        if normal > bak.get((dd.cari_hesap(c), c), 0):", "        if normal >= bak.get((dd.cari_hesap(c), c), 0):")]),
    ("B79 V5 S45 sınır: aynı carinin yeniden yazılması da cari düzeltmesi sayılır (red)",
     [('if "cari" in dg and dg["cari"] != k.v.get("cari") and self._bagli(k):', 'if "cari" in dg and self._bagli(k):')]),
    # ---------------------------------------------------------------------------------------- kâhin bakımı 8 (README W1–W19, U1–U8, Q1–Q5)
    ("B80 W2 S47 B: onay bekleyen aday sıradan Borç / Alacak Yaz (602.90 / 770.90)",
     [('acilis = v.get("onay") is not False', 'acilis = v.get("onay") is True')]),
    ("B80b W2 S47 sınır: reddedilen aday da 519'da kalır", [('acilis = v.get("onay") is not False', "acilis = True")]),
    ("B81 W3 S47: Bilanço 'Kesin Değil — Onay Bekliyor' yok", [('kd.append("ACILIS_OLABILIR_ONAY_BEKLIYOR")', "pass")]),
    ("B81b W3 S47 sınır: onaylanmış / reddedilmiş aday da 'Onay Bekliyor' sayılır",
     [('return any(a["onay"] is None and a["tarih"] <= t for a', 'return any(a["tarih"] <= t for a')]),
    ("B82 W1 S47 kapsam: göçten sonra girilen 'Açılış…' Borç Yaz da aday (eski kayıt şartı yok — bakım 1–7 davranışı)",
     [('and not k.v.get("acilis") and k.eski and kg16_aciklamasi', 'and not k.v.get("acilis") and kg16_aciklamasi')]),
    ("B83 W5 B6 yok: KG-16 eşleşmesi 2.4.9'un açıklamadan tanımasıyla (katlama yok)",
     [('    s = (s or "").lstrip().replace("İ", "i").replace("I", "ı").lower().translate(KG16_KATLAMA)\n    return s.startswith("acilis")',
       "    return acilis_aciklamasi(s)")]),
    ("B83b W5 B6 sınır: baştaki boşluk atılmaz", [('(s or "").lstrip().replace("İ", "i")', '(s or "").replace("İ", "i")')]),
    ("B83c W5 B6 sınır: 'Devir' / 'Devreden' de aday", [('    return s.startswith("acilis")', '    return s.startswith(("acilis", "devir", "devreden"))')]),
    ("B99 Q1 S65 B: açıklamanın içinde geçen 'açılış' da aday", [('    return s.startswith("acilis")', '    return "acilis" in s')]),
    ("B84 W7 S48 B: seçilmeyen carisiz açılış evrakının karşılıksızı gider 770.90",
     [('karsi = G if e.get("acilis") else CARISIZ_EVRAK_ALINAN', 'karsi = SINIFLANDIRILMAMIS_GIDER if e.get("acilis") else CARISIZ_EVRAK_ALINAN')]),
    ("B84b W7 S48 C: seçilmeyen carisiz açılış evrakının karşılıksızı bugünkü gibi 770",
     [('karsi = G if e.get("acilis") else CARISIZ_EVRAK_ALINAN', 'karsi = "770" if e.get("acilis") else CARISIZ_EVRAK_ALINAN')]),
    ("B84c W7 S48 / Q2 S66 sınır: program cariyi sorar ama seçilen cari yok sayılır", [("            if sec is None:\n", "            if True:\n")]),
    ("B100 Q2 S66 B: seçilmeyen formdan carisiz evrakın karşılıksızı gider 770.90",
     [('karsi = G if e.get("acilis") else CARISIZ_EVRAK_ALINAN', 'karsi = G if e.get("acilis") else SINIFLANDIRILMAMIS_GIDER')]),
    ("B100b Q2 S66 sınır: formdan carisiz evrakın karşılıksızı da 519 (S48 gibi)",
     [('karsi = G if e.get("acilis") else CARISIZ_EVRAK_ALINAN', "karsi = G")]),
    ("B85 W8 S49 B: formdan carisiz evrak 519'a",
     [('Al(ESKI_EVRAK_ALINAN if self.kural == "2.4.9" else CARISIZ_EVRAK_ALINAN, t)', 'Al(ESKI_EVRAK_ALINAN if self.kural == "2.4.9" else G, t)'),
      ('Bo(ESKI_EVRAK_VERILEN if self.kural == "2.4.9" else CARISIZ_EVRAK_VERILEN, t)', 'Bo(ESKI_EVRAK_VERILEN if self.kural == "2.4.9" else G, t)')]),
    ("B85b W8 S49 C: formdan carisiz evrak bugünkü gibi 602 / 770",
     [('Al(ESKI_EVRAK_ALINAN if self.kural == "2.4.9" else CARISIZ_EVRAK_ALINAN, t)', "Al(ESKI_EVRAK_ALINAN, t)"),
      ('Bo(ESKI_EVRAK_VERILEN if self.kural == "2.4.9" else CARISIZ_EVRAK_VERILEN, t)', "Bo(ESKI_EVRAK_VERILEN, t)")]),
    ("B85c W8 S49 sınır: alınan carisiz evrak alt hesapsız 649", [('CARISIZ_EVRAK_ALINAN = "649.90"', 'CARISIZ_EVRAK_ALINAN = "649"')]),
    ("B86 W11 S50 B: kart taksiti yalnız kart tahsilatıyla kapanır (bağsız kalem taksite gitmez)",
     [('B = sorted((o for o in self.ogeler if o["taraf"] == "b" and self.avail(o) > 0 and not o.get("bekle")), key=s2_anahtari)',
       'B = sorted((o for o in self.ogeler if o["taraf"] == "b" and self.avail(o) > 0 and not o.get("bekle") and not o["kart"]), key=s2_anahtari)')]),
    ("B86b W11 S50 sınır: bağsız tahsilat yalnız vadesi GELMİŞ taksiti kapatır",
     [('B = sorted((o for o in self.ogeler if o["taraf"] == "b" and self.avail(o) > 0 and not o.get("bekle")), key=s2_anahtari)',
       'B = sorted((o for o in self.ogeler if o["taraf"] == "b" and self.avail(o) > 0 and not o.get("bekle") and not (o["kart"] and o["vade"] >= self.simdi)), '
       'key=s2_anahtari)')]),
    ("B86c W11 S50 sınır: bağsız tahsilat önce kart dışı borçlara, taksite en son",
     [('B = sorted((o for o in self.ogeler if o["taraf"] == "b" and self.avail(o) > 0 and not o.get("bekle")), key=s2_anahtari)',
       'B = sorted((o for o in self.ogeler if o["taraf"] == "b" and self.avail(o) > 0 and not o.get("bekle")), key=lambda o: (bool(o["kart"]),) + s2_anahtari(o))')]),
    ("B101 Q4 S68 B: bağsız ödeme alacak kalemlerini kayıt tarihi + yazım sırasıyla kapatır",
     [('A = sorted((o for o in self.ogeler if o["taraf"] == "a" and self.avail(o) > 0 and not o.get("bekle")), key=s2_anahtari)',
       'A = sorted((o for o in self.ogeler if o["taraf"] == "a" and self.avail(o) > 0 and not o.get("bekle")), key=lambda o: (o["tarih"], o["sira"]))')]),
    ("B87 W10 S51 B: başka açılışı olan carinin açılışı Silinenler'den geri alınamaz",
     [("            k.s51 = True                              # S51 A", '            raise Red("ACILIS_VAR", "S51 B")  # S51 A')]),
    ("B87b W10 S51 C: geri alınan ikinci açılış sıradan Borç / Alacak Yaz (aday olmadan gelir / gider)",
     [("            return k.s51\n", '            if k.s51:\n                k.v["onay"] = False\n            return k.s51\n')]),
    ("B87c W10 S51 sınır: carinin başka açılışı yokken geri alınan açılış da aday",
     [('if k.tur == "cari_acilis" and any(', 'if k.tur == "cari_acilis" and True or any(')]),
    ("B87d W10 / B8 sınır: Silinenler'den geri alınan 2.5.0 Borç / Alacak Yaz'ı da aday",
     [("and not k.v.get(\"acilis\") and k.eski and kg16_aciklamasi", "and not k.v.get(\"acilis\") and (k.eski or k.geri) and kg16_aciklamasi")]),
    ("B88 W13 S52 B: söz tarihine kadar gecikmiş de sayılmaz",
     [('            if o["vade"] < t:\n                top += o["kalan"]',
       '            if o["vade"] < t and not (self.etkin_soz(c, t) and t < self.etkin_soz(c, t)["soz_tarihi"]):\n                top += o["kalan"]')]),
    ("B88b W13 S52 C: Ödeme Sözü hatırlatmayı değiştirmez", [("durum = self.soz_durumu(c, t, g)", "durum = None")]),
    # bakım 9 (G3): B88c ("söz günü de girmez") ve B88f ("söz süresinde geciken kalem de kapsamda") S72 / S73 A ile MODELİN KENDİSİ oldu — kaldırıldı;
    # B88d ("söz günü girer") S72'nin B'sidir → B102 adıyla aşağıda
    ("B88e W13 S52 sınır: söz tarihi geçmiş söz de etkin", [('or g["gecikmis"] <= 0 or t > s["soz_tarihi"]:', 'or g["gecikmis"] <= 0:')]),
    ("B88g W12 S52 sınır: ilk söz geçerli (yeni söz öncekinin yerine geçmez)", [("return ss[-1] if ss else None", "return ss[0] if ss else None")]),
    ("B88h W12 S52 sınır: söz, girildiği günden önceki tarihlerde de etkin",
     [('ss = [s for s in self.sozler if s["cari"] == c and s["tarih"] <= t]', 'ss = [s for s in self.sozler if s["cari"] == c]')]),
    ("B89 W15 S53 B: göçte son tamamlanmış yıla kendiliğinden kilit + eski kuralla dondurma", [("S53_OTO_KILIT = False", "S53_OTO_KILIT = True")]),
    ("B89b W15 S53 C: Defter Mutabakatı'nda kilitsiz geçmiş yıl bilgisi yok",
     [('                bilgi.append({"kod": "KILITSIZ_GECMIS_YIL_YENI_KURAL", "yil": y, "oneri": "YILI_KILITLEYIN"})', "                pass")]),
    ("B89c W15 S53 sınır: kilitli yıl da bilgi verir", [("if yil(m.tarih) < y0 and (L is None or m.tarih > L) and m.tarih <= t:", "if yil(m.tarih) < y0 and m.tarih <= t:")]),
    ("B89d W15 S53 sınır: t'nin yılı da geçmiş yıl sayılır",
     [("if yil(m.tarih) < y0 and (L is None or m.tarih > L) and m.tarih <= t:", "if yil(m.tarih) <= y0 and (L is None or m.tarih > L) and m.tarih <= t:")]),
    # K-D 2 (S-KD-3 = B, README KD2-4): B90 ("KG-5 maddesi Kayıt Tarihi'nde") artık KURAL — kaldırıldı; tersi KD2-08. B90c (pencere) kodu kalktı — kaldırıldı.
    ("B90b W16 B5 sınır: yükleme günü UTC günü (yerel değil)",
     [("return x.astimezone(ISTANBUL).date().isoformat()", "return x.astimezone(datetime.timezone.utc).date().isoformat()")]),
    ("B91 W18 B14 (b): Kural Farkı Düzeltme Fişi alt defter hesaplarını da düzeltir",
     [("        fark = {k: v for k, v in fark.items() if not alt_defter_mi(k[0])}\n", "")]),
    ("B91b W18 B14 sınır: fişten sonra kalan alt defter farkı raporlanmaz (Kesin Değil düşer)",
     [("            return {k: v for k, v in self._kural_farki_ham().items() if alt_defter_mi(k[0])}", "            return {}")]),
    ("B91c W18 B14 sınır: yalnız alt defter farkında red kodu KURAL_FARKI_YOK", [('raise Red("KURAL_FARKI_ALT_DEFTER"', 'raise Red("KURAL_FARKI_YOK"')]),
    ("B91d W18 B14 sınır: 128 alt defter sayılmaz", [('"121", "128", "129"', '"121", "129"')]),
    ("B95 U1 S54 B: aynı düzeltmede bağ + cari de 'önce bağı kaldırın' ile red",
     [('            if not any(a in dg and dg[a] != k.v.get(a) for a in ("fatura", "taksit_karti")):\n'
       '                raise Red("BAG_KALDIRILMALI", "önce fatura / taksit kartı bağını kaldırın (S45 A; bağ sessizce kopmaz)")',
       '            raise Red("BAG_KALDIRILMALI", "S54 B")')]),
    ("B95b U1 S54 sınır: yalnız bağın kaldırılması kabul, yeni carinin belgesine bağ red",
     [('            if not any(a in dg and dg[a] != k.v.get(a) for a in ("fatura", "taksit_karti")):\n',
       '            if not any(a in dg and dg[a] is None and k.v.get(a) for a in ("fatura", "taksit_karti")):\n')]),
    ("B96 U3 S55 B: hedefi sonra doğan bağ hedefsiz, tutar kendi gününde bağsız dağılır",
     [('if not hed and dogum.get(o["link"], -1) > ev:', "if False:")]),
    ("B96b U3 S55 sınır: yalnız fatura bağı bekler (sonra açılan karta bağ hedefsiz)",
     [('if not hed and dogum.get(o["link"], -1) > ev:', 'if not hed and dogum.get(o["link"], -1) > ev and o["link"].startswith("fatura:"):')]),
    ("B96c U4 S55: aradaki dönemde kâhin susmaz", [('q.susulan_ek.append({"kaynak": o["kaynak"], "neden": "S55_BEKLEYEN_BAG", "tutar": o["kalan"]})', "pass")]),
    ("B96d U4 S55: bağın fazlasında kâhin susmaz", [('self.susulan_ek.append({"kaynak": x["kaynak"], "neden": "S55_FAZLA", "tutar": x["kalan"]})', "pass")]),
    ("B97 U5 S56 B: S44 düzeltmesi şüpheli-normal sınırını aşsa da kabul",
     [('            raise Red("SUPHELI_NORMAL_ASIM", f"düzeltmeyle', '            return\n            raise Red("SUPHELI_NORMAL_ASIM", f"düzeltmeyle')]),
    ("B98 U6 S57 B: olağan bağlı kaydın carisi değişince bağ düşer, kayıt yeni caride bağsız",
     [("        if not s44_yolu:\n            self._s57_kapsam(d, k, dg)", "        if False:\n            self._s57_kapsam(d, k, dg)")]),
    ("B98b U6 S57 sınır: yalnız Kapatılacak Fatura bağlı olağan kayıt reddedilir (taksit kartı bağlı kabul)",
     [('if not ("cari" in dg and dg["cari"] != k.v.get("cari") and self._bagli(k)):',
       'if not ("cari" in dg and dg["cari"] != k.v.get("cari") and bool(k.v.get("fatura"))):')]),
    ("B98c U6 S57 sınır: geri yüklenmiş (açılıştan sonra tarihli) kayıt olağan sayılmaz",
     [('if not ("cari" in dg and dg["cari"] != k.v.get("cari") and self._bagli(k)):',
       'if k.geri or not ("cari" in dg and dg["cari"] != k.v.get("cari") and self._bagli(k)):')]),
    # ---- kâhin bakımı 9 (S72, S73, S79; README P1–P8)
    ("B102 P1 S72 B: söz günü otomatik listeye girer (bakım 8'in B88d'si)", [('or t > s["soz_tarihi"]:', 'or t >= s["soz_tarihi"]:')]),
    ("B102b P1 S72 sınır +1: söz bitişinin ertesi günü de listeye girmez", [('or t > s["soz_tarihi"]:', 'or t > ertesi(s["soz_tarihi"]):')]),
    ("B102c P1 S72 sınır −1: söz arifesinde (söz tarihinden bir gün önce) listeye girer", [('or t > s["soz_tarihi"]:', 'or t >= onceki(s["soz_tarihi"]):')]),
    ("B102d P1 / W13 sınır: söz girildiği gün henüz etkin değil",
     [('ss = [s for s in self.sozler if s["cari"] == c and s["tarih"] <= t]', 'ss = [s for s in self.sozler if s["cari"] == c and s["tarih"] < t]')]),
    ("B103 P2 S73 B: söz yalnız söz anındaki borcu kapsar — söz sırasında geciken kalemle cari listeye girer (bütün gecikmişle)",
     [('        return "soz"\n', '        if any(x["vade"] >= s["tarih"] for x in g["detay"]):\n            return None\n        return "soz"\n')]),
    ("B103b P2 S73 B: söz sırasında geciken kalemle cari listeye girer, tutar yalnız söz sonrası geciken kalemler",
     [('        return "soz"\n', '        if any(x["vade"] >= s["tarih"] for x in g["detay"]):\n            return "yeni"\n        return "soz"\n'),
      ('            elif g["gecikmis"] > 0:\n                oto[c] = g["gecikmis"]',
       '            elif durum == "yeni":\n                oto[c] = sum(x["kalan"] for x in g["detay"] if x["vade"] >= self.etkin_soz(c, t)["tarih"])\n'
       '            elif g["gecikmis"] > 0:\n                oto[c] = g["gecikmis"]')]),
    ("B104 P5 S79 B: olağan bağlı kayıtta aynı düzeltmede bağ + cari de 'önce bağı kaldırın' ile red",
     [("            self._s79_hedef(d, k, dg)\n            return\n", '            raise Red("BAG_KALDIRILMALI", "S79 B")\n')]),
    ("B104b P5 S79 sınır: yalnız bağın kaldırılması kabul, yeni carinin belgesine / kartına bağ red",
     [('        if any(a in dg and dg[a] != k.v.get(a) for a in ("fatura", "taksit_karti")):\n            self._s79_hedef(d, k, dg)',
       '        if all(dg.get(a) is None for a in ("fatura", "taksit_karti")) and any(a in dg and dg[a] != k.v.get(a) for a in ("fatura", "taksit_karti")):\n'
       '            self._s79_hedef(d, k, dg)')]),
    ("B104c P6 S79: kabul ama yeni bağ uygulanmaz — kayıt yeni caride bağsız (S57'nin B'si)",
     [("            self._s57_kapsam(d, k, dg)\n", "            dg = self._s57_kapsam(d, k, dg) or dg\n"),
      ("            self._s79_hedef(d, k, dg)\n            return\n", "            return dict(dg, fatura=None, taksit_karti=None)\n")]),
    ("B104d P5 S79 sınır: yalnız tahsilatta kabul (ödemede S57 red aynen)",
     [('        if any(a in dg and dg[a] != k.v.get(a) for a in ("fatura", "taksit_karti")):\n            self._s79_hedef(d, k, dg)',
       '        if k.tur == "tahsilat" and any(a in dg and dg[a] != k.v.get(a) for a in ("fatura", "taksit_karti")):\n            self._s79_hedef(d, k, dg)')]),
    # B104e (P7 (d) susma dişi) bakım 10'da KALKTI: susma S81 A ile kural oldu (B106 ailesi)
    ("B104f P7 (a) S79: yeni bağın hedefi denetlenmez (başka carinin belgesi de kabul)",
     [('            if f is None or f.durum != "aktif" or f.tur != tur or f.v.get("cari") != c:\n                raise AssertionError(f"senaryo hatası: S79 bağ hedefi',
       '            if False:\n                raise AssertionError(f"senaryo hatası: S79 bağ hedefi')]),
    # ---- kâhin bakımı 10 (S80, S81; README L1–L10)
    ("B105 L1 / L2 S80 B: formdaki peşinin carisi S79 gibi (bağ + cari kabul; bağ değişmeden S57 red)",
     [('            raise Red("FATURA_DUZENLENMELI", "formdaki peşin tahsilatın', '            return\n            raise Red("FATURA_DUZENLENMELI", "formdaki peşin tahsilatın')]),
    ("B105b L1 S80 sınır: yalnız olağan kayıtta — geri yüklenmiş açılış öncesi kayıtta S80 yok (S45 / S54 kuralları; bakım 11: S83 / S84 de yok)",
     [("        Model._s80_pesin(k, dg)                      # S80 A", "        pass                                         # S80 A")]),
    ("B105c L2 S80 sınır: yalnız tek başına cari düzeltmesi red (cari + başka alan S79 / S57 kurallarıyla)",
     [('        cari = "cari" in dg and dg["cari"] != k.v.get("cari")\n', '        cari = set(dg) == {"cari"} and dg["cari"] != k.v.get("cari")\n')]),
    ("B105d L1 S80 sınır: aynı carinin yeniden yazılması da red",
     [('        cari = "cari" in dg and dg["cari"] != k.v.get("cari")\n', '        cari = "cari" in dg\n')]),
    ("B105e L2 S80 sırası: FATURA_DUZENLENMELI T12 / B11'den önce (açılıştan önceki başka güne alınan peşinde de)",
     [("        s44_yolu = False\n", "        self._s80_pesin(k, dg)\n        s44_yolu = False\n")]),
    ("B105f L3 S80 genişletme: formdaki peşinin her düzeltmesi red (carisi aynı tutar / açıklama da)",
     [('        if not (cari or bag):\n            return\n', '        if not dg:\n            return\n')]),
    # B105g (L4 ödeme yönü susma dişi) bakım 11'de KALKTI: S83 A ile modelin kendisi oldu (B107 ailesi)
    ("B106 L5 S81 B: olağan düzeltmede sınır yok (aşsa da kabul)",
     [("            self._s81_sinir(d, k, dg)                # S81 A", "            pass                                     # S81 A")]),
    ("B106b L6 S81 sınır kayması: eşitlik de aşım (120'ye yazılan bir kuruş fazla sayılır)",
     [('            self._s44_sinir(d, k, v, dg.get("tarih", k.tarih))',
       '            self._s44_sinir(d, k, dict(v, tutar=v["tutar"] + 1), dg.get("tarih", k.tarih))')]),
    ("B106c L5 S81 kapsam: yalnız S79 düzeltmesi (cari + bağ birlikte); bağsız kaydın carisi ve aynı carinin seçimi denetlenmez",
     [('        if not s85 and not any(a in dg and dg[a] != k.v.get(a) for a in ("cari",) + S44_ALANLARI):',
       '        if not s85 and not ("cari" in dg and dg["cari"] != k.v.get("cari") and any(a in dg and dg[a] != k.v.get(a) for a in S44_ALANLARI)):')]),
    ("B106d L7 S81 tarih: sınır kaydın ESKİ gününde ölçülür",
     [('            self._s44_sinir(d, k, v, dg.get("tarih", k.tarih))', '            self._s44_sinir(d, k, v, k.tarih)')]),
    ("B106e L6 / L9 S81 fatura bağı: tutarın tamamı sayılır (128'den düşen ve fazla da)",
     [('            self._s44_sinir(d, k, v, dg.get("tarih", k.tarih))',
       '            self._s44_sinir(d, k, dict(v, fatura=None, normal_cari=True) if v.get("fatura") else v, dg.get("tarih", k.tarih))')]),
    ("B106f L5 (iii) S81 kapsam: cari değişmeli — aynı carinin kendi tahsilatında Normal Cari / bağ denetlenmez (U5 boşluğu açık)",
     [('        if not s85 and not any(a in dg and dg[a] != k.v.get(a) for a in ("cari",) + S44_ALANLARI):',
       '        if not s85 and not ("cari" in dg and dg["cari"] != k.v.get("cari")):')]),
    ("B106g L6 S81 sırası: sınır S57 / S80 redlerinden önce",
     [("            self._s57_kapsam(d, k, dg)\n            self._s81_sinir(d, k, dg)",
       "            self._s81_sinir(d, k, dg)\n            self._s57_kapsam(d, k, dg)")]),
    # ---- kâhin bakımı 11 (S83, S84, S85; README Ö1–Ö10)
    ("B107 Ö2 S83 B: alış formundaki peşin ödemenin carisi S79 / S57 kurallarıyla (bağ + cari kabul; bağ değişmeden BAG_KALDIRILMALI)",
     [('            raise Red("FATURA_DUZENLENMELI", "formdaki peşin ödemenin', '            return\n            raise Red("FATURA_DUZENLENMELI", "formdaki peşin ödemenin')]),
    ("B107b Ö1 S83 sınır: ödemede aynı carinin yeniden yazılması da red",
     [('        cari = "cari" in dg and dg["cari"] != k.v.get("cari")\n', '        cari = "cari" in dg and (dg["cari"] != k.v.get("cari") or k.tur == "odeme")\n')]),
    ("B107c Ö1 S83 kapsam: yalnız olağan kayıtta — geri yüklenmiş açılış öncesi peşin ödemede S83 / S84 yok (S45 / S54 kuralları)",
     [("        Model._s80_pesin(k, dg)                      # S80 A",
       '        if k.tur != "odeme":\n            Model._s80_pesin(k, dg)\n        pass                                         # S80 A')]),
    ("B107d Ö3 S83 genişletme: satış iade formundaki ödemenin carisi de red (kâhin susmaz)",
     [("        self._s83_susma(d, k, dg)                    # S83 A dışı", "        pass                                         # S83 A dışı")]),
    ("B108 Ö5 S84 B: formdaki peşinin bağı (cari aynı) değişebilir — kabul",
     [('        raise Red("FATURA_DUZENLENMELI", "formdaki peşinin bağı', '        return\n        raise Red("FATURA_DUZENLENMELI", "formdaki peşinin bağı')]),
    ("B108b Ö4 S84 kapsam: yalnız olağan kayıtta — geri yüklenmiş açılış öncesi kayıtta V3 (e) bağ susması sürer",
     [("        Model._s80_pesin(k, dg)                      # S80 A",
       '        if k.v.get("fatura_odemesi") and "cari" not in degisen and degisen & {"fatura", "taksit_karti"}:\n'
       '            raise AssertionError("mutant: V3 (e) bağ susması")\n        Model._s80_pesin(k, dg)                      # S80 A')]),
    ("B108c Ö4 S84 kapsam: yalnız tahsilatta — alış formundaki peşin ödemenin bağı kabul",
     [('        raise Red("FATURA_DUZENLENMELI", "formdaki peşinin bağı', '        if k.tur == "odeme":\n            return\n        raise Red("FATURA_DUZENLENMELI", "formdaki peşinin bağı')]),
    ("B108d Ö4 S84 sınır: aynı bağın yeniden yazılması da red",
     [('        bag = any(a in dg and dg[a] != k.v.get(a) for a in ("fatura", "taksit_karti"))\n', '        bag = any(a in dg for a in ("fatura", "taksit_karti"))\n')]),
    ("B109 Ö7 S85 B: olağan kayıtta Normal Cari kaydın yalnız tutar / tarih düzeltmesi denetlenmez (bugünkü)",
     [("        s85 = self._s85_tetik(k, dg, v)", "        s85 = False")]),
    ("B109b Ö8 S85 (b) B: geri yüklenmiş kayıtta yalnız cari (S40) düzeltmesi denetlenmez",
     [('for a in ("cari", "tutar")):', 'for a in ("tutar",)):')]),
    ("B109c Ö9 S85 (b) sınır kayması: geri yüklenmiş kayıtta eşitlik de aşım (bir kuruş fazla sayılır)",
     [('self._s44_sinir(d, k, dict(k.v, **{a: b for a, b in dg.items() if a != "tarih"}))   # S85 (b)',
       'self._s44_sinir(d, k, (lambda x: dict(x, tutar=x["tutar"] + 1))(dict(k.v, **{a: b for a, b in dg.items() if a != "tarih"})))   # S85 (b)')]),
    ("B109d Ö7 S85 kapsam: yalnız tutar — tarih düzeltmesi denetlenmez",
     [('for a in ("tutar", "tarih"))', 'for a in ("tutar",))')]),
    ("B109e Ö7 S85 kapsam: yalnız tarih — tutar düzeltmesi denetlenmez",
     [('for a in ("tutar", "tarih"))', 'for a in ("tarih",))')]),
    ("B109f Ö7 S85 genişletme: Normal Cari şartı yok — bağsız her tahsilatın tutar / tarihi Normal Cari sayılarak sınırda (K3 yolu da)",
     [('        return bool(v.get("normal_cari")) and any(', '        return any('),
      ('        if v.get("normal_cari") or v.get("fatura"):\n            self._s44_sinir(d, k, v, dg.get("tarih", k.tarih))',
       '        if v.get("normal_cari") or v.get("fatura") or s85:\n'
       '            self._s44_sinir(d, k, v if v.get("normal_cari") or v.get("fatura") else dict(v, normal_cari=True), dg.get("tarih", k.tarih))')]),
    ("B109g Ö7 / Ö8 S85 kapsam: geri yüklenmiş kayıtta S26 tutarı denetlenmez (yalnız cari)",
     [('for a in ("cari", "tutar")):', 'for a in ("cari",)):')]),
    # ---------------------------------------------------------------- kâhin bakımı 12 (README Ş1–Ş16)
    ("B110 Ş1 S175 = A: valörlü transfer 108.90 ile (çıkış / valör maddesi; KG-19 kitabın A'sı)",
     [('        self.madde(k, k.tarih, 1, [Bo("102." + a, t), Al("102." + g, t)])\n        self.m(k, k.tarih, ("banka", g), -t)\n        self.m(k, k.tarih, ("banka", a), t)\n',
       '        valor = v.get("valor") or k.tarih\n        if valor > k.tarih:\n            self.madde(k, k.tarih, 1, [Bo(YOLDAKI, t), Al("102." + g, t)])\n'
       '            self.madde(k, valor, 1, [Bo("102." + a, t), Al(YOLDAKI, t)], tur="transfer_valor", alt=1)\n            self.m(k, k.tarih, ("yoldaki",), t)\n'
       '            self.m(k, valor, ("yoldaki",), -t)\n            self.yoldaki[k.id] = {"alici": a, "tutar": t, "valor": valor, "cikis": k.tarih}\n'
       '        else:\n            self.madde(k, k.tarih, 1, [Bo("102." + a, t), Al("102." + g, t)])\n        self.m(k, k.tarih, ("banka", g), -t)\n        self.m(k, valor, ("banka", a), t)\n')]),
    ("B110b Ş1 S175 = B: alıcı bankanın modül hareketi valör gününde (defter işlem gününde)",
     [('        self.m(k, k.tarih, ("banka", a), t)\n', '        self.m(k, v.get("valor") or k.tarih, ("banka", a), t)\n')]),
    ("B111 Ş3 S179 sınırı EN ERKEN açılış", [('            sinir = max((x.tarih for x in liste), default=None)', '            sinir = min((x.tarih for x in liste), default=None)')]),
    ("B111b Ş3 K-14 sınırsız: hesapsız havale her zaman 519 (bakım 11 bayrak okuması)",
     [('        if not self._s179_sinif(k, "banka_acilis"):', '        if False:')]),
    ("B111c Ş4 K-15 iki okuma susması yok (yalnız bütün kartların en geç açılışı)", [('            if sinif(kendi) != once:', '            if False:')]),
    ("B111e Ş9 S183 susması yok (kilitten sonra yazılan açılış kilitli satırı sessizce yeniden sınıflar)",
     [('        if len(kilitsiz) != len(ac) and sinif(kilitsiz) != once:', '        if False:')]),
    ("B111f Ş4 K-15 sınırsız: eski kart hareketi her zaman 309 (açılıştan önce de)",
     [('        if once:\n            self.madde(k, k.tarih, 1, [Bo(self.ch(c), t, c, k="odeme:" + k.id, tur="odeme"), Al(G, t)])',
       '        if False:\n            self.madde(k, k.tarih, 1, [Bo(self.ch(c), t, c, k="odeme:" + k.id, tur="odeme"), Al(G, t)])')]),
    ("B112 Ş10 S174 = B: kilit fişin yılının sonunu aşınca fark yeniden açılır (ikinci fiş)",
     [('        if self.aktif_kf() is not None:            # bakım 13 — S197 = B: ters kaydedilen fiş farkı düzeltmiş sayılmaz (README Ü15)\n'
       '            return {k: v for k, v in self._kural_farki_ham().items() if alt_defter_mi(k[0])}',
       '        if self.aktif_kf() is not None and yil(next(f for f in self.fisler if f.id == self.kural_farki_fisi).tarih) == yil(ertesi(self.kilit)):\n'
       '            return {k: v for k, v in self._kural_farki_ham().items() if alt_defter_mi(k[0])}')]),
    ("B113 Ş12 S127 değişmezi dişsiz (donmuş + açık dönem çift yazımı görmez)",
     [('                s127.append(f"{kid}: donmuş defterde ve açık dönemde")', '                pass')]),
    ("B114 Ş13 S181 = A / bakım 11: fazla sınıra girmez (yalnız bağın 120'de kapattığı)",
     [('        normal = v["tutar"] - sum(n for _, n in g.s14.get(kid, []))',
       '        normal = sum(o["bagla"] for o in dd.kuyruk(v["cari"], tarih).ogeler if o["kaynak"] == kid and o["taraf"] == "a")')]),
    ("B114b Ş13 S181 eşitlik red", [('        if normal > bak:\n            if acik_sonra == 0:', '        if normal >= bak:\n            if acik_sonra == 0:')]),
    ("B114c Ş13 S155 ölçü susması yok (yalnız gün ölçüsü)",
     [('        if (normal > bak) != (normal > top):\n            raise AssertionError(f"senaryo hatası: S155 — 120\'ye düşen',
       '        if False:\n            raise AssertionError(f"senaryo hatası: S155 — 120\'ye düşen')]),
    ("B114d Ş15 S159 susması yok (S181 harfiyle red)", [('            if acik_sonra == 0:', '            if False:')]),
    ("B115 Ş14 S168 susması yok: tek kuyrukta kabul / ret ayrışsa da kâhinin kuyruğu (M13)",
     [('        if normal_tek is None or (normal_tek > bak) != (normal > bak):', '        if False:')]),
    ("B115b Ş14 S168 susmalar yazılmaz (iki görünümün payı ayrışsa da)", [('            if ozel and (pf is None or min(tut, pf) != pk):', '            if False:')]),
    ("B116 Ş16 S87 = B: Silinenler'den geri alınan Kasa açılışında R8 yok",
     [('        if k.tur == "kasa_acilis" and k.durum == "silindi" and any(', '        if False and any(')]),
    # ---- kâhin bakımı 13 (README Ü1–Ü21)
    ("B117 Ü1 KG-8 B: satıştan iade KDV'si hep 391", [('Bo("391" if self._eski_yon(k.tarih, k.tarih[:7]) else "191", K)', 'Bo("391", K)')]),
    ("B117b Ü1 F-08 eski: alıştan iade KDV'si hep 191", [('Al("191" if self._eski_yon(k.tarih, k.tarih[:7]) else "391", K)', 'Al("191", K)')]),
    ("B118 Ü5 geçiş günü yok sayılır — kilitli eski kayıtlar da yeni yön",
     [('        if d.gecis_gunu is not None and tarih <= d.gecis_gunu:\n            return True', '        if False:\n            return True')]),
    ("B118b Ü4 KG-3 eski yön yok — kayıt tahsilatı hep 336.90", [('Al(ESKI_KAYIT_TAHSILATI if self._eski_yon(k.tarih) else', 'Al(ESKI_KAYIT_TAHSILATI if False else')]),
    ("B118c Ü2 KG-3: kayıt tahsilatı gelire (649.90)", [('return CARISIZ_PASIF if kayit else CARISIZ_GELIR', 'return CARISIZ_GELIR')]),
    ("B118d Ü6 B-6 yok: güncellemeden önce mahsubu yazılmış ay da yeni yön",
     [('        return kdv_ayi is not None and kdv_ayi in d.eski_mahsup_aylari()', '        return False')]),
    ("B118e Ü6 mahsup ters kaydedilse de ay eski yönde kalır",
     [('f.ek.get("guncelleme_oncesi") and f.ters is None}', 'f.ek.get("guncelleme_oncesi")}')]),
    ("B118f Ü6 güncelleme öncesi dönem yeni yönle (eski mahsubun tutarları yeni yönle)",
     [('        if d.guncelleme_bekliyor:\n            return True', '        if False:\n            return True')]),
    ("B118g Ü5 geçiş günü sonraki 2.5.0 kilidiyle ilerler",
     [('        d.kilit = max(t, d.kilit) if d.kilit else t\n        d.degisti()',
       '        d.kilit = max(t, d.kilit) if d.kilit else t\n        if d.gecis_gunu:\n            d.gecis_gunu = d.kilit\n        d.degisti()')]),
    ("B119 Ü8 KG-7 B: KDV İndirim Dönemi yok sayılır — hep belge ayı",
     [('ia = e.get("indirim_ayi") if (s["h"] == "191" and kg7 == "A") else None', 'ia = None')]),
    ("B119b Ü8 dönem belge ayından önce kabul",
     [('if ia and (ia < tarih[:7] or ia > f"{int(tarih[:4]) + 1}-12"):', 'if ia and ia > f"{int(tarih[:4]) + 1}-12":')]),
    ("B119c Ü8 dönemin üst sınırı yok (izleyen yılın Aralık'ından sonra kabul)",
     [('if ia and (ia < tarih[:7] or ia > f"{int(tarih[:4]) + 1}-12"):', 'if ia and ia < tarih[:7]:')]),
    ("B120 Ü10 S189 B: açılışla aynı gün açılıştan önce (519)",
     [('            return sinir is not None and k.tarih < sinir    #', '            return sinir is not None and k.tarih <= sinir    #')]),
    ("B120b Ü11 S190 B: silinen hesabın açılışı en geç açılışa sayılır",
     [('        ac = [x for x in hepsi if x.durum == "aktif"]   # bakım 13', '        ac = list(hepsi)   # bakım 13')]),
    ("B121 Ü12 S192 B: pay hep M13 (kararın örneği RED)", [('            pay = pk if ozel else min(tut, pf)', '            pay = pk')]),
    ("B121b Ü13 S192 özel sınıflar da tek kuyruk payıyla (Şüpheliden Çıkar, vade ↔ belge, tüketen kart)",
     [('            ozel = pf is None or pfb != pf or self.s192_ozel(c, tarih)', '            ozel = pf is None')]),
    ("B121c Ü14 S192 kalem raporu susması yok", [('                if d.s192_ayrisma(c, t):', '                if False:')]),
    ("B122 Ü15 S197 A: Kural Farkı fişinin tersi farkı yeniden açmaz",
     [('        return None if (f is not None and f.ters is not None) else self.kural_farki_fisi', '        return self.kural_farki_fisi')]),
    ("B123 Ü16 S198 B: 127 eşleştirmede hedef olur", [('ana(h) in (G, "127")', 'ana(h) == G')]),
    ("B124 Ü17 s93: 2.4.9 donmuş dönemde S14 adayı sessizce (120)",
     [('        if not uygun and self.donma is not None and k.tarih <= self.donma and self._s14_aday_mi(k, c, yol):', '        if False:')]),
    ("B125 Ü18 P1-b denetimi yok (kart ödemesi olmayan müşteride Kredi Kartına İade)",
     [('if tur == "tahsilat" and v.get("yol") == "kart" and self.tanim["cariler"][v["cari"]]["tur"] == "musteri" and not any(',
       'if False and not any(')]),
    ("B126 Ü20 S155 B: taksit tahsilatı sınırsız",
     [('                if normal > bak:\n                    raise Red("SUPHELI_NORMAL_ASIM", f"taksit tahsilatının',
       '                if False:\n                    raise Red("SUPHELI_NORMAL_ASIM", f"taksit tahsilatının')]),
    ("B126b Ü20 taksit tahsilatında gün ↔ toplam ölçü susması yok",
     [('                if (normal > bak) != (normal > top):\n                    raise AssertionError(f"senaryo hatası: S155 — taksit',
       '                if False:\n                    raise AssertionError(f"senaryo hatası: S155 — taksit')]),
    ("B126c Ü20 S155 koruması yok (öbür kayıt türleri toplam 120'yi eksiye indirir)",
     [('and any(r["kalan"] > 0 for r in d.gecis().supheli.get(c, [])) and d.bakiyeler().get((d.cari_hesap(c), c), 0) < 0):', 'and False):')]),
    ("B127 Ü21 S120 B: Mevcut Borç kartı bütün borçları S2 sırasıyla tüketir", [('            if not self.fifo and sum(y["kalan"] for y in acik_b) > T:', '            if False:')]),
    ("B127b Ü21 S110 yok: karta eşit elle borç seçilmez (elle borçlar eskiden yeniye)", [('                if esit:\n                    secim = esit', '                if False:\n                    secim = esit')]),
    # bakım 14 (README İ1–İ9)
    ("B128 İ1 S200: kart önce faturaları alır (elle borçlar sonra)", [('secim = secim + [y for y in acik_b if y["tur"] == "fatura"]', 'secim = [y for y in acik_b if y["tur"] == "fatura"] + secim')]),
    ("B128b İ1 S200 B: kart elle borçların toplamına küçülür (faturalardan almaz)", [('secim = secim + [y for y in acik_b if y["tur"] == "fatura"]', 'pass')]),
    ("B128c İ1: eksik kısım faturalardan belge sırasıyla (M1e'nin S2'si yerine)", [('secim = secim + [y for y in acik_b if y["tur"] == "fatura"]', 'secim = secim + sorted([y for y in acik_b if y["tur"] == "fatura"], key=lambda y: (y["tarih"], y["sira"]))')]),
    ("B129 İ2 / İ3 S210 / S211 B: iptalde kart açık kalır, alttaki borç kadar küçülür (karar (4) R4)", [("x.s210 = True", "pass")]),
    ("B129b İ3 S211 yok: yalnız tahsilatlı Mevcut Borç kartı kapanır", [('        if v["kaynak"] == "mevcut_borc" and k.s210:',
      '        if v["kaynak"] == "mevcut_borc" and k.s210 and any(x.tur == "tahsilat" and x.durum == "aktif" and x.v.get("taksit_karti") == k.id for x in self.d.kaynaklar.values()):')]),
    ("B129c İ2: faturanın yalnız bir kısmını içine almış kart kapanmaz", [("                if n:\n                    kids.add(kid)", "                if n and n >= y[\"tutar\"]:\n                    kids.add(kid)")]),
    ("B129d İ2 susması yok: Kartı Kapat'lı kart da kapanır", [('            if any(y.tur == "taksit_kapat" and y.durum == "aktif" and y.v.get("kart") == kid for y in d.kaynaklar.values()):',
      '            if False:')]),
    ("B129e İ2 susması yok: şüpheli kayıtlı caride kart da kapanır", [('            if any(y.tur == "supheliye_al" and y.durum == "aktif" and y.v.get("cari") == c for y in d.kaynaklar.values()):',
      '            if False:')]),
    ("B129f İ2 susması yok: kapanmış karta sonradan tahsilat / Kartı Kapat", [("        if kk_ is not None and kk_.s210:", "        if False:")]),
    ("B130 İ4 S213 A: şüpheliye alınmış fatura Açık Faturalar'dan düşer", [('sup = [dict(x, taraf="b") for x in q.supheli if x["kalan"] > 0 and x["tur"] == "fatura"]', "sup = []")]),
    ("B130b İ4 susması yok: Değersiz yazılmış şüpheli faturalı cari de karşılaştırılır", [('return any(x.get("degersiz") and x["tur"] == "fatura" for x in self.kuyruk(c, t, fg=True).supheli)', "return False")]),
    ("B131 İ8 S220 B: önceden gecikmiş kalem de kapanış gününe çekilir", [('                if o["vade"] < tarih:\n                    # bakım 14', '                if False:\n                    # bakım 14')]),
    ("B131b İ8 S205 B: vadesi gelmemiş kalemler de kendi vadesinde", [('                if o["vade"] < tarih:\n                    # bakım 14', '                if True:\n                    # bakım 14')]),
    # ---- kâhin bakımı K-D (2.5.1; README KD1–KD26): devir kararları S-1 / S-2 / S-3 = A ve BAŞ MİMAR §2. "691, 690'a kapansın" = mevcut B23 / B23b.
    ("KD01 S-1: önceki yılın 590 kârı yeni yılda Dönem Net Kârı'nda (Geçmiş Yıllar satırı yok)",
     [("        oy = self.onceki_yil_sonuc(t)                 # K-D S-1 = A", "        oy = {}                 # K-D S-1 = A")]),
    ("KD02 S-1: ikinci yıl kapanışında 590 → 570.<yıl> aktarımı atlanır",
     [("        for (h, Y), v in sorted(arsiv.onceki_yil_sonuc(K).items(), key=lambda x: (x[0][1], x[0][0])):", "        for (h, Y), v in []:")]),
    ("KD03 S-2: bekleyen 'Açılış Olabilir' adayıyla devir geçer", [("        if bekleyen:                                 # S-2 = A", "        if False:                                 # S-2 = A")]),
    ("KD04 S-3: düzeltilmemiş Kural Değişikliği Farkıyla devir geçer",
     [("        if duz:                                      # S-3 = A", "        if False:                                      # S-3 = A")]),
    ("KD05 BM§2 (1): Borç / Alacak Toplamı satırları kuyruğa girer (Alacak Toplamı gecikmiş kalemi kapatır)",
     [("            ayri, kalemler, artik, sup = hr[\"ayri\"], h[\"kalemler\"], hr[\"artik\"], h[\"sup\"]\n",
       "            ayri, kalemler, artik, sup = hr[\"ayri\"], h[\"kalemler\"], hr[\"artik\"], h[\"sup\"]\n"
       "            if secenek == \"borc_alacak\":\n"
       "                _hb = sum(s[\"b\"] for m in arsiv.maddeler() if m.tarih <= K for s in m.satirlar if s[\"h\"] == ch and s[\"c\"] == c) - sum(x[\"kalan\"] for x in ayri if x[\"taraf\"] == \"b\")\n"
       "                _ha = sum(s[\"a\"] for m in arsiv.maddeler() if m.tarih <= K for s in m.satirlar if s[\"h\"] == ch and s[\"c\"] == c) - sum(x[\"kalan\"] for x in ayri if x[\"taraf\"] == \"a\")\n"
       "                if _hb and _ha:\n"
       "                    _art = artik - _hb + _ha\n"
       "                    kalemler = [x for x in kalemler if x[\"tur\"] != \"devir_net\"] + [{\"k\": \"devir_bt:\" + c, \"tur\": \"devir_net\", \"taraf\": \"b\", \"kalan\": _hb, \"tarih\": t, \"vade\": t, \"sira\": [0, 0, 0]},\n"
       "                                 {\"k\": \"devir_at:\" + c, \"tur\": \"devir_net\", \"taraf\": \"a\", \"kalan\": _ha, \"tarih\": t, \"vade\": t, \"sira\": [0, 0, 1]}]\n"
       "                    if _art:\n"
       "                        kalemler.append({\"k\": \"devir_net:\" + c, \"tur\": \"devir_net\", \"taraf\": \"b\" if _art > 0 else \"a\", \"kalan\": abs(_art), \"tarih\": t, \"vade\": t, \"sira\": [0, 0, 2]})\n")]),
    ("KD06 BM§2 (2): vadesiz açık kalem devirde vadesini kaybeder (K+1)",
     [('"vade": o["vade"], "sira": list(o["sira"])})', '"vade": t if o["vade"] == o["tarih"] else o["vade"], "sira": list(o["sira"])})')]),
    ("KD07 BM§2 (4): kapalı kart devirde K'ye kadar ödenen açılışını almaz",
     [('            ekle("devir_taksit", {"kart": kid, "kart_kaydi": kayit, "odenen": mod.get(("taksit_odenen", kid), 0)})\n            out["kartlar"][kid] = {"cari": kt["cari"]',
       '            ekle("devir_taksit", {"kart": kid, "kart_kaydi": kayit, "odenen": 0 if kt.get("kapali") else mod.get(("taksit_odenen", kid), 0)})\n            out["kartlar"][kid] = {"cari": kt["cari"]')]),
    ("KD08 BM§2 (6): K öncesi (arşivdeki) kayıt yeni yılda Silinenler'den geri alınır / düzenlenir",
     [('                raise Red("DEVIR_TABANI", f"{a.id} ({a.tarih}) devir tabanından önce (arşivde)")\n',
       '                d.kaynaklar[a.id] = copy.deepcopy(a)\n                d.degisti()\n                return d.kaynaklar[a.id]\n')]),
    ("KD10 BM§2 (3): Ödeme Sözü yeni yıla taşınmaz", [("        yeni.sozler = [dict(x) for x in canli.sozler]   # K-D", "        yeni.sozler = []   # K-D")]),
    ("KD11 §3 (10): cari türü değişiminde arşivdeki (K öncesi) hareket görülmez",
     [("        arsiv = [k for x in (self.arsivler if d is self.canli else []) for k in x.kaynaklar.values()]", "        arsiv = []")]),
    ("KD12 §3 (9): Defter Türü değişimi arşive de uygulanır",
     [('        d.defter_turu = o["defter_turu"]\n        d.degisti()\n', '        for x in [d] + self.arsivler:\n            x.defter_turu = o["defter_turu"]\n            x.degisti()\n')]),
    ("KD13 BM§2 (4): bakiyesi 0 carinin (ödenmiş) kartı yeni yılda görünmez",
     [('            if kt["cari"] == c and kt["kaynak"] == "devir" and kid not in q.kartlar:\n', "            if False:\n")]),
    ("KD14 BM§2 (4): iptalle kapanan (S15) kart devirde taşınmaz", [("        for kid, ki in sorted(ga.kart_iptal.items()):", "        for kid, ki in []:")]),
    ("KD15 S-1: aktarım kapanan yılın alt hesabına (570.<K yılı>)",
     [('L(f"570.{Y}" if h == "590" else f"580.{Y}", v)', 'L(f"570.{yk}" if h == "590" else f"580.{yk}", v)')]),
    ("KD16 S-2: yalnız K öncesi tarihli bekleyen aday devri durdurur",
     [('bekleyen = sorted(i for i, a in canli.gecis().kg16.items() if a["onay"] is None)',
       'bekleyen = sorted(i for i, a in canli.gecis().kg16.items() if a["onay"] is None and a["tarih"] <= K)')]),
    ("KD17 BM§2 (5): devir tabanı değişmezi dişsiz", [('        out["devir_tabani"] = [m.id for m in d.maddeler() if m.tarih <= d.taban]', '        out["devir_tabani"] = []')]),
    ("KD18 S-1: kapanıştan sonra 590 = yalnız K yılı denetimi yok",
     [("            if -(bk.get((\"590\", None), 0) + bk.get((\"591\", None), 0)) != n7:", "            if False:")]),
    # ---- kâhin bakımı K-D 2 (2.5.1; README KD2-1 … KD2-8): S-T2-1 = B, S-KD-1 = A, S-KD-2 = A, S-KD-3 = B, ret nedenleri kümesi, S184 / S215, §3 madde 6, Kilidi Aç.
    ("KD2-01 S-T2-1: devir K sonrası mahsubun K öncesi karşı belgesini AYIRMAZ (Devir Raporu / ekstre)",
     [('            qr = st21_kuyruk(arsiv, tam, c, K, "9999-12-31") if tam is not None else None', "            qr = None")]),
    ("KD2-01b S-T2-1: yeni yıl kuyruğu ayrılmış K durumunu hiç yüklemez",
     [("        if st is None or t is None:\n            return temel", "        if True:\n            return temel")]),
    ("KD2-02 S-T2-1: devirsiz eş (ve yeni yıl) mahsubu K kilidine çeker (S24 = A'nın eski geniş okuması)",
     [('and k.tur != "mahsup":   # K-D 2 S-T2-1 = B', ':   # K-D 2 S-T2-1 = B')]),
    ("KD2-03 S-T2-1: yeni yıl kuyruğu ayrılmış durumu mahsubun gününden önce de yükler (t itibarıyla okuma bozulur)",
     [('x.devir is None and K < x.tarih <= t for x in self.kaynaklar.values()', 'x.devir is None and K < x.tarih for x in self.kaynaklar.values()'),
      ("qr = st21_kuyruk(arsiv, devirsiz_dosya(arsiv, self, k.devir), c, K, t)", 'qr = st21_kuyruk(arsiv, devirsiz_dosya(arsiv, self, k.devir), c, K, "9999-12-31")')]),
    ("KD2-04 S-KD-1: kural farkı yalnız TOPLAMDAN aranır (toplam 0 alt defter farkı devri durdurmaz)",
     [("        if alt:                                      # S-KD-1 = A", "        if alt and sum(alt.values()):                                      # S-KD-1 = A")]),
    ("KD2-05 S-KD-1: alt defter farkı devri durdurmaz", [("        if alt:                                      # S-KD-1 = A", "        if False:                                      # S-KD-1 = A")]),
    ("KD2-06 S-KD-2: kilit K'deyken fiş K+1'e yazılınca devir geçer",
     [("        if kf is not None and next(f for f in canli.fisler if f.id == kf).tarih > K:   # S-KD-2 = A", "        if False:   # S-KD-2 = A")]),
    ("KD2-07 S-KD-2: kilit K'de ve fiş yazılmamışken 'fiş yeni yıla düşer' nedeni yazılmaz",
     [("            if canli.kilit is not None and ertesi(canli.kilit) > K:    # S-KD-2 = A", "            if False:    # S-KD-2 = A")]),
    ("KD2-08 S-KD-3: Excel kartının maddesi yükleme anının gününde (B5 geri)",
     [("        yg = k.tarih\n", '        yg = yerel_gun(v["yukleme_ani"]) if v.get("yukleme_ani") else k.tarih\n')]),
    ("KD2-09 DEVİR NEDEN DURDU: ret ilk nedende kesilir (küme tek neden)", [("nedenler=[a for a, _ in nedenler])", "nedenler=[nedenler[0][0]])")]),
    ("KD2-10 DEVİR NEDEN DURDU: durdurmayan durum (eksi stok, Kesin Değil) ret kümesine girer",
     [("        return sorted(out.items())", '        if canli.degerleme(K)["eksi"]:\n            out["DEVIR_EKSI_STOK"] = "eksi stok"\n        return sorted(out.items())')]),
    ("KD2-11 S184: Devir Kapanışı yapılmamış hesapsız POS tahsilatı 519'a geçer",
     [('once = self._s179_sinif(k, "devir_kapanisi")', 'once = self._s179_sinif(k, "devir_kapanisi") or not any(x.tur == "devir_kapanisi" for x in self.d.kaynaklar.values())')]),
    ("KD2-12 S215: devirde 108.00 Hesabı Atanmamış kovası açılmaz", [('            elif anah[0] == "pos_atanmamis":', "            elif False:")]),
    ("KD2-13 §3 madde 6: aynı yılın ikinci devri geçer", [('        if any(yil(x["K"]) == yk for x in self.devirler):', "        if False:")]),
    ("KD2-14 §3 madde 6: devredilmiş yıldan önceki yılın devri geçer", [('        if any(yil(x["K"]) > yk for x in self.devirler):', "        if False:")]),
    ("KD2-15 Kilidi Aç: açılan dönemin donmuş satırları düşmez",
     [("            if yeni is None:\n                d.donmus = d.donmus_sinir = d.donmus_kural = None\n            else:\n                d.donmus = [m for m in d.donmus if m.tarih <= yeni]\n"
       "                d.donmus_sinir = yeni\n", "            pass\n")]),
    ("KD2-16 Kilidi Aç: yeni yıl dosyasında kilit devir tabanının altına iner",
     [("        if d.taban is not None and (yeni is None or yeni < d.taban):\n            yeni = d.taban\n", "")]),
    ("KD2-17 S-T2-1: m2 değişmezi mahsup gününü denetlemez", [("            for tt in sorted(set(sorted(tarihler)[:10]) | mg):", "            for tt in sorted(tarihler)[:10]:")]),
    ("KD2-18 S-T2-1: bakiyesi 0 caride ayrılmış açık kalem susması yok", [('    if not ch_bal and hr["kalemler"]:', "    if False:")]),
    ("KD2-19 S184: hesapsız POS Hesabı Atanmamış kovası (modül) yazılmaz", [('            self.m(k, k.tarih, ("pos_atanmamis",), t)\n', "            pass\n")]),
    ("KD2-20 §3 madde 6: Devri Geri Al devri kayıttan düşmez (yeniden devir 'yıl devredildi' reddi)", [("        kayit = self.devirler.pop()", "        kayit = self.devirler[-1]")]),

]


def mutant_kaynak(src, degisiklikler):
    for eski, yeni in degisiklikler:
        n = src.count(eski)
        if n != 1:
            raise SystemExit(f"mutant parçası kaynakta {n} kez geçiyor (1 olmalı): {eski[:80]!r}")
        src = src.replace(eski, yeni)
    return src


def yukle(src):
    m = types.ModuleType("model")
    m.__file__ = MODEL
    exec(compile(src, MODEL, "exec"), m.__dict__)
    sys.modules["model"] = m
    for ad in ("test_model", "uretici", "uret_beklenen", "senaryolar_elle"):
        sys.modules.pop(ad, None)
    import test_model
    return test_model


def kos(src):
    tm = yukle(src)
    yukleyici = unittest.defaultTestLoader
    suite = unittest.TestSuite()
    for sinif in (tm.Yardimci, tm.OlayMaddeleri, tm.Bakim12, tm.Bakim13, tm.Bakim14, tm.BakimKD, tm.BakimKD2, tm.BakimKD3, tm.ElleSenaryolar, tm.Rastgele, tm.DegismezDenetcileri):  # SenaryoHijyeni, Dosyalar hariç (Bakim12 / Bakim13 / Bakim14 / BakimKD / BakimKD2 / BakimKD3: bakım 12 / 13 / 14 / K-D / K-D 2 / K-D 3)
        suite.addTests(yukleyici.loadTestsFromTestCase(sinif))
    with contextlib.redirect_stderr(io.StringIO()), contextlib.redirect_stdout(io.StringIO()):
        # K-D 2: MUTASYON_HIZLI=1 ilk kırmızıda durur (failfast; ölü mutantın kırmızı test sayısı 1 görünür, sağ kalan yine bütün testleri koşar) — yüklü makinede
        # 40 dk parçaya sığmak için; varsayılan (değişkensiz) eski davranış
        r = unittest.TextTestRunner(stream=io.StringIO(), verbosity=0, failfast=os.environ.get("MUTASYON_HIZLI") == "1").run(suite)
    adlar = [t.id().split(".")[-1] for t, _ in r.failures + r.errors]
    return r.testsRun, adlar


def _mutant_kos(is_):
    src, degisiklikler = is_
    return kos(mutant_kaynak(src, degisiklikler))


def main():
    import multiprocessing
    with open(MODEL, encoding="utf-8") as f:
        src = f.read()
    n, kirmizi = kos(src)
    print(f"temel (bozulmamış model): {n} test, {len(kirmizi)} kırmızı")
    if kirmizi or n == 0:
        print("  TEMEL KIRMIZI:", kirmizi)
        return 1
    for _, degisiklikler in MUTANTLAR:                # parçalar önce denetlenir (tam bir kez geçmeli)
        mutant_kaynak(src, degisiklikler)
    # bakım 14: MUTASYON_ARALIK="a:b" yalnız MUTANTLAR[a:b] dilimini koşar (kanıt koşusunu ≤ 40 dk parçalara bölmek için; varsayılan hepsi)
    aralik = os.environ.get("MUTASYON_ARALIK")
    secili = MUTANTLAR[slice(*[int(x) if x else None for x in aralik.split(":")])] if aralik else MUTANTLAR
    if aralik:
        print(f"aralık {aralik}: {len(secili)} / {len(MUTANTLAR)} mutant")
    sag = []
    # her mutant ayrı süreçte (fork) koşar; sonuç sırası korunur. MUTASYON_PARALEL=1 sıralı koşar.
    paralel = int(os.environ.get("MUTASYON_PARALEL", os.cpu_count() or 1))
    isler = [(src, d) for _, d in secili]
    if paralel > 1:
        havuz = multiprocessing.get_context("fork").Pool(paralel)
        sonuclar = havuz.imap(_mutant_kos, isler)
    else:
        havuz, sonuclar = None, map(_mutant_kos, isler)
    for (ad, degisiklikler), (n, kirmizi) in zip(secili, sonuclar):
        durum = "ÖLDÜ" if kirmizi else "SAĞ KALDI"
        print(f"{ad:<78} {durum:<10} ({len(kirmizi)}/{n} test kırmızı: {', '.join(kirmizi[:3])}{' …' if len(kirmizi) > 3 else ''})")
        if not kirmizi:
            sag.append(ad)
    if havuz is not None:
        havuz.close()
        havuz.join()
    yukle(src)
    print(f"# tests {len(secili)}")
    print(f"# pass {len(secili) - len(sag)}")
    print(f"# fail {len(sag)}")
    if sag:
        print("SAĞ KALAN:", "; ".join(sag))
    return 1 if sag else 0


if __name__ == "__main__":
    sys.exit(main())
