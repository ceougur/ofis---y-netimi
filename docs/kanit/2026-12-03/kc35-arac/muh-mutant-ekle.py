"""kc35: muhasebe mutasyon.py'ye bakım 15 mutantları (B132–B140) eklenir — her kural için ters mutant."""
import sys
p = sys.argv[1]
s = open(p, encoding="utf-8").read()
capa = """'x = {"tahsilat": 0, "excel_onceden_odenen": v.get("odenen", 0)}')]),
"""
assert s.count(capa) == 1
ek = r'''    # ---- kâhin bakımı 15 (2.5.2; README İ15-1 … İ15-9): Gider Ödemesi (S-PG-1/3/4/8/9), S-KLDK-1 = A, S-KLDK-2 = A, S-K3-1 = A (satış tarafı), S-SUR-1 = B (aşan POS iadesi RET).
    ("B132 İ15-1 S-PG-3: A ölçülmez (bütün ödeme gidere — açık borç payı yok)", [('            v["gider_A"] = self._gider_A(d, v["cari"], tarih, v["tutar"])', '            v["gider_A"] = 0')]),
    ("B132b İ15-1 (b): karşılık K = P (A düşülmez)", [('            K = max(0, t - v.get("gider_A", 0))', "            K = t")]),
    ("B132c İ15-1 (b) G3: karşılık satırı kuyruğa girer, ödeme kalemi azalmaz", [('            gk = (s["e"] or {}).get("gk_of")', "            gk = None")]),
    ("B132d İ15-1 (b) G3: ödemenin CH kalemi K kadar azalmaz (karşılık yine kuyruk dışı)",
     [('                    azalt[(mm.id, ii)] = azalt.get((mm.id, ii), 0) + s["a"]\n                    break', "                    pass\n                    break")]),
    ("B132e İ15-1 S-PG-1: Gider Türü yok sayılır — hep 770.90", [('                gh = GIDER_ODEMESI_HESAP.get(v.get("gider_adi"), SINIFLANDIRILMAMIS_GIDER)', "                gh = SINIFLANDIRILMAMIS_GIDER")]),
    ("B132f İ15-1 S-PG-1: Reklam / Nakliye 760 değil 770", [('+ [(a, "760") for a in ("Reklam ve Pazarlama"', '+ [(a, "770") for a in ("Reklam ve Pazarlama"')]),
    ("B132g İ15-1 G2: A'ya tahsilat kaynaklı alınan avans da girer", [('if a["taraf"] == "a" and a["tur"] != "tahsilat"))', 'if a["taraf"] == "a"))')]),
    ("B133 İ15-1 G9: Müşteri türlü caride işaret RET değil", [('        if self.tanim["cariler"][c]["tur"] == "musteri":\n            raise Red("GIDER_ODEMESI_MUSTERI"', '        if False:\n            raise Red("GIDER_ODEMESI_MUSTERI"')]),
    ("B133b İ15-1 S-PG-4: çek / senetle ödemede işaret RET değil", [('        if v.get("yol") in ("cek", "senet", "ciro"):\n            raise Red("GIDER_ODEMESI_EVRAK"', '        if False:\n            raise Red("GIDER_ODEMESI_EVRAK"')]),
    ("B133c İ15-1 G9: bağlı ödemede işaret RET değil", [('        if v.get("fatura") or v.get("taksit_karti") or v.get("fatura_odemesi"):\n            raise Red("GIDER_ODEMESI_BAGLI"',
                                                         '        if False:\n            raise Red("GIDER_ODEMESI_BAGLI"')]),
    ("B133d İ15-1 S-PG-1: listede olmayan Gider Türü RET değil", [("        if v.get(\"gider_adi\") is not None and v[\"gider_adi\"] not in GIDER_ODEMESI_HESAP:\n            raise Red(\"GIDER_TURU_YOK\"",
                                                                   "        if False:\n            raise Red(\"GIDER_TURU_YOK\"")]),
    ("B134 İ15-1 S-PG-8: düzeltmede A yeniden ölçülür (sabit değil)",
     [('        self._gider_denetle(d, dg.get("tarih", k.tarih), yeni)\n',
       '        self._gider_denetle(d, dg.get("tarih", k.tarih), yeni)\n        dg["gider_A"] = self._gider_A(d, yeni["cari"], dg.get("tarih", k.tarih), yeni["tutar"])\n')]),
    ("B134b İ15-1 S-PG-8: işaret kaldırılınca (gider_odemesi: false) karşılık kalır", [('        if v.get("gider_odemesi"):\n            # bakım 15', '        if "gider_odemesi" in v:\n            # bakım 15')]),
    ("B135 İ15-1 (c) M6: Karşılığını Yaz kilitli dönemdeki ödemeye de yazar", [('            if d.kilit is not None and k.tarih <= d.kilit:\n                yazilamayan.append({"odeme": oid, "kod": "DONEM_KILITLI"})',
                                                                              '            if False:\n                yazilamayan.append({"odeme": oid, "kod": "DONEM_KILITLI"})')]),
    ("B135b İ15-1 (c): Karşılığını Yaz ödemenin TAMAMINI gidere yazar (kalan değil)", [('            k.v.update(gider_odemesi=True, gider_A=k.v["tutar"] - K)', "            k.v.update(gider_odemesi=True, gider_A=0)")]),
    ("B135c İ15-2: arşivdeki ödemeye Karşılığını Yaz DEVIR_ONCESI değil (RED YOK)", [("                if d is self.canli and any(oid in a.kaynaklar for a in self.arsivler):", "                if False:")]),
    ("B135d İ15-1 (c): çek / senetle ödemeye Karşılığını Yaz yazılır", [('            if k.v.get("yol") in ("cek", "senet", "ciro"):\n                yazilamayan.append', '            if False:\n                yazilamayan.append')]),
    ("B135e İ15-1 (c): Karşılığını Yaz'ın Gider Türü ödemeye geçmez", [('            if ga is not None:\n                k.v["gider_adi"] = ga', '            if False:\n                k.v["gider_adi"] = ga')]),
    ("B136 İ15-2 S-PG-9 = B: devir bilgi satırı yazılmaz", [('        if bilgi:\n            r["bilgi"] = bilgi', '        if False:\n            r["bilgi"] = bilgi')]),
    ("B136b İ15-2: devir bilgi satırı Müşteri carinin ödemesini de yazar", [('self.tanim["cariler"][k.v["cari"]]["tur"] not in ("tedarikci", "diger")):', "False):")]),
    ("B137 İ15-4 S-KLDK-1 = A: etkin düzeltme fişinde Kilidi Aç her zaman RET (eski K-D 3 okuması)", [("            if dg_ is None or yeni is None or yeni < dg_:", "            if True:")]),
    ("B137b İ15-4 S-KLDK-1: kilidin tamamen kaldırılması (tarihsiz) kabul", [("            if dg_ is None or yeni is None or yeni < dg_:", "            if dg_ is None or (yeni is not None and yeni < dg_):")]),
    ("B137c İ15-4 S-KLDK-1: düzelttiği gün de RET (o gün dahil değil)", [("            if dg_ is None or yeni is None or yeni < dg_:", "            if dg_ is None or yeni is None or yeni <= dg_:")]),
    ("B138 İ15-6 S-KLDK-2 = B: kilitten sonra yazılan iade kilitli faturanın kartını küçültür", [("                if L_ is not None and y[\"tarih\"] <= L_ < self.simdi:\n                    continue", "                if False:\n                    continue")]),
    ("B138b İ15-6 S-KLDK-2: kilit iadenin yazılışından değil bugünden okunur (S19 A dışı)",
     [('            L_ = self.kilit_of(x["kaynak"]) if (self.kilit_of is not None and x.get("kaynak")) else self.kilit', "            L_ = self.kilit")]),
    ("B139 İ15-9 S-SUR-1 = B: aşan POS iadesi RET değil", [('            if tk is not None and onceki + v["tutar"] > tk.v["tutar"]:', "            if False:")]),
    ("B139b İ15-9: silinmiş POS iadesi de toplama sayılır", [('x.tur == "pos_iade" and x.durum == "aktif" and x.v.get("tahsilat") == v["tahsilat"]', 'x.tur == "pos_iade" and x.v.get("tahsilat") == v["tahsilat"]')]),
    ("B140 İ15-7 S-K3-1 = A: kilit anında kapanmış satışın Mahsup Et'i öbür belgeyi kapatmaz (eski okuma)", [("                    for s_, o_, ks in ((x, y, kx), (y, x, ky)):", "                    for s_, o_, ks in ():")]),
    ("B140b İ15-7: S-K3-1 alış tarafına da uygulanır (karar (3) okuması bozulur — s137d)", [('                        if s_["taraf"] != "b":\n                            continue', "                        if False:\n                            continue")]),
'''
s = s.replace(capa, capa + ek)
open(p, "w", encoding="utf-8").write(s)
