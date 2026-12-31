#!/usr/bin/env python3
"""'Hangi yanlış program bu senaryolardan geçerdi?' (2.5.8, ikinci göz). Yanlış, model.py'nin bellekteki kopyasında yapılır; dosya değişmez.

  python3 -I yanlis_program.py --dizi 400        # elle senaryolar + yakalanmayanlar için rastgele diziler
Yakalandı = senaryodaki ELLE beklenenlerden en az biri tutmadı. Rastgele sütunu: bozuk model ile sağlam modelin çıktısı en az bir dizide ayrıldı.
"""
import argparse
import glob
import importlib.util
import json
import os
import sys
import types

sys.dont_write_bytecode = True
SIP = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../../test/bagimsiz/siparis"))
KAYNAK = open(os.path.join(SIP, "model.py"), encoding="utf-8").read()

YANLISLAR = [
    ("y01", "Fazla sorusu fatura satırını tek tek denetler: aynı sipariş satırı iki satıra bölünmüşse toplanmaz (G32)",
     [("        for satir, m in bag.items():\n            if eski_bag", "        for satir, m in getattr(bag, 'tek', bag).items():\n            if eski_bag"),
      ("        bag, tutar, fiyatli = {}, Decimal(0), True", "        class B(dict):\n            pass\n        bag, tutar, fiyatli = B(), Decimal(0), True\n        bag.tek = {}"),
      ("                    bag[r[\"satir\"]] = bag.get(r[\"satir\"], 0) + m", "                    bag[r[\"satir\"]] = bag.get(r[\"satir\"], 0) + m\n                    bag.tek[r[\"satir\"]] = max(bag.tek.get(r[\"satir\"], 0), m)")]),
    ("y02", "Tamamlandı, satır satır değil toplam miktardan bulunur: bir satırın fazlası öbürünün eksiğini örter (G35)",
     [('if all(max(0, r["miktar"] - self._say(ad, k)[0]) == 0 for k, r in s["satirlar"].items()):',
       'if sum(r["miktar"] - self._say(ad, k)[0] for k, r in s["satirlar"].items()) <= 0:')]),
    ("y03", "Siparişte toplamında eksi kalan 0 sayılmaz, başka satırdan düşer (G21, G39)",
     [('sipariste[r["urun"]] += kalan', 'sipariste[r["urun"]] += r["miktar"] - fat')]),
    ("y04", "Kapora iki kez düşer: ikinci taksitli fatura, birincinin düştüğü avansı görmez (G55)",
     [('        borclar = self._yukumlulukler(f["cari"], haric)\n', '        borclar = [b for b in self._yukumlulukler(f["cari"], haric) if b[0][0] not in self.faturalar]\n')]),
    ("y05", "Tahsilat silinince / değişince kartlar kendiliğinden yeniden bölünür (G56, G58)",
     [('        self._yil(n, t["tarih"])\n        self._red(n)\n        t["silindi"] = True\n', '        self._yil(n, t["tarih"])\n        self._red(n)\n        t["silindi"] = True\n        for a, f in self.faturalar.items():\n            if f["cari"] == t["cari"] and f["durum"] == "fatura" and not f["silindi"]:\n                self._avans_dus(f, haric=a)\n')]),
    ("y06", "Geriye dönük borç girilince kartlar kendiliğinden yeniden bölünür (G58 AYNEN)",
     [('"plan": None, "silindi": False, "yazim": self._sirala()}\n', '"plan": None, "silindi": False, "yazim": self._sirala()}\n        for a, f in self.faturalar.items():\n            if f["cari"] == o["cari"] and f["durum"] == "fatura" and not f["silindi"]:\n                self._avans_dus(f, haric=a)\n')]),
    ("y07", "Taslak fatura cari borcu ve para sırası sayılır (G22)",
     [('or f["cari"] != cari or f["silindi"] or f["durum"] != "fatura":\n                continue\n            net', 'or f["cari"] != cari or f["silindi"] or f["durum"] == "iptal":\n                continue\n            f = dict(f, yazim=f["yazim"] or 0)\n            net')]),
    ("y08", "Kapalı siparişin faturası iptal edilince sipariş kendiliğinden açılır (G36)",
     [('        f["durum"] = "iptal"', '        f["durum"] = "iptal"\n        if f["siparis"]:\n            self.siparisler[f["siparis"]]["kapali"] = False')]),
    ("y09", "Silinen kapalı sipariş açık olarak geri gelir (G38, Y4)",
     [('        self._red(n)\n        s["silindi"] = False\n', '        self._red(n)\n        s["silindi"] = s["kapali"] = False\n')]),
    ("y10", "Azaltarak kabul teklifin aslını da azaltır (G18)",
     [('        self._siparis_ekle(o["siparis"], cari, tarih, satirlar, ad, t["paraBirimi"])', '        t["satirlar"] = copy.deepcopy(satirlar)\n        self._siparis_ekle(o["siparis"], cari, tarih, satirlar, ad, t["paraBirimi"])')]),
    ("y11", "Tekliften doğan sipariş kendi sırasını değil teklifin numarasını alır (G42)",
     [('        t["kabul"], t["retDonus"] = True, False', '        t["kabul"], t["retDonus"] = True, False\n        self.siparisler[o["siparis"]]["no"] = dict(t["no"])')]),
    ("y12", "Taksit aralığı yok sayılır, her ay bir taksit (G58 plan)",
     [('"aralik": int(p.get("aralik", 1))}', '"aralik": 1}')]),
    ("y13", "Yalnız ilk vade değişince kart yeniden bölünmez (G58 taksit planı)",
     [('        degisti = tasindi or any(', '        ayni = yeni["plan"] and f["plan"] and yeni["plan"]["adet"] == f["plan"]["adet"]\n        yeni["plan"] = f["plan"] if ayni else yeni["plan"]\n        degisti = tasindi or any(')]),
    ("y14", "Düşen avans fatura TARİHİNE değil bugüne kadar alınan paradan bulunur; borçlar da bugüne kadar (G55)",
     [('if g <= f["tarih"]]\n', 'if g <= self.bugun]\n'), (', paralar, son_gun=f["tarih"])', ", paralar)")]),
    ("y15", "Fatura silinip geri yüklenince taslağa dönmüş gibi sayılır: miktar taslakta kalır (G23)",
     [('        f["silindi"], f["bag"] = False, bag ', '        f["durum"] = "taslak" if bag else f["durum"]\n        f["silindi"], f["bag"] = False, bag ')]),
    ("y16", "Yenileme bitince iptalin yeni yıldaki kalana yansıması unutulur (G46)",
     [('        self.yenileme = False\n\n    # ------------------------------ kapora',
       '        self.yenileme = False\n        for f in self.faturalar.values():\n            if f["durum"] == "iptal" and f["tarih"] <= self.kesim and f.get("calisma"):\n                f["durum"] = "fatura"\n\n    # ------------------------------ kapora'),
      ('        f["durum"] = "iptal"', '        f["durum"] = "iptal"\n        f["calisma"] = self.yenileme')]),
    ("y17", "Vadesi verilmiş taksitsiz borç da kendi gününe göre sıraya girer (G51)",
     [('sonuc.append(((ad, 0), b["tarih"], b["vade"] or b["tarih"],', 'sonuc.append(((ad, 0), b["tarih"], b["tarih"],')]),
    ("y18", "Vadeli taksitsiz FATURA kendi gününe göre sıraya girer (G51)",
     [('sonuc.append(((ad, 0), f["tarih"], f["vade"] or f["tarih"],', 'sonuc.append(((ad, 0), f["tarih"], f["tarih"],')]),
    ("y19", "Sipariş satırı düzenlenip artırılınca Tamamlandı'dan sonra eklenen satır kalanı saymaz: durum yalnız faturası olan satırlara bakar (G35)",
     [('if all(max(0, r["miktar"] - self._say(ad, k)[0]) == 0 for k, r in s["satirlar"].items()):',
       'if all(max(0, r["miktar"] - self._say(ad, k)[0]) == 0 for k, r in s["satirlar"].items() if self._say(ad, k)[0]):')]),
    ("y20", "Kopyada kaynağın iptal tarihi değil, siparişi KAPALI olsa da kopya yazılır (G36, Y9)",
     [('            siparis = k["siparis"]\n            self._sipariste_yazilamaz(siparis, n)\n', '            siparis = k["siparis"]\n')]),
    ("y21", "Yalnız TOPLAM değişince düşen avans yeniden bulunmaz, eski düşen avansla bölünür (G58)",
     [('            if degisti:                       # N18', '            if tasindi or any(yeni[a] != onceki[a] for a in ("pesin", "plan", "secim")):                       # N18'), ('        f.update(yeni)\n', '        onceki = dict(f)\n        f.update(yeni)\n')]),
    ("y22", "Yalnız PEŞİN değişince düşen avans yeniden bulunmaz (G58)",
     [('            if degisti:                       # N18', '            if tasindi or any(yeni[a] != onceki[a] for a in ("toplam", "plan", "secim")):                       # N18'), ('        f.update(yeni)\n', '        onceki = dict(f)\n        f.update(yeni)\n')]),
]


def yukle(ad, kaynak):
    m = types.ModuleType(ad)
    exec(compile(kaynak, ad, "exec"), m.__dict__)
    return m


def yurut(mod, olaylar):
    m, c = mod.Model(iki_yol=False), []
    for i, o in enumerate(olaylar):
        try:
            c.append({"sira": i + 1, "olay": o["olay"], **m.uygula(o), "durum": m.durum()})
        except Exception:  # noqa: BLE001 — bozuk model yoldan çıktı; buraya kadarki değerlere bakılır
            break
    return c


def ana():
    p = argparse.ArgumentParser()
    p.add_argument("--dizi", type=int, default=400)
    p.add_argument("--yalniz", default="", help="ör. y04,y21")
    a = p.parse_args()
    senaryolar = [json.load(open(y, encoding="utf-8")) for y in sorted(glob.glob(os.path.join(SIP, "senaryolar", "*.json")))]
    saglam = yukle("saglam", KAYNAK)
    sp = importlib.util.spec_from_file_location("uretici", os.path.join(SIP, "uretici.py"))
    U = importlib.util.module_from_spec(sp)
    sp.loader.exec_module(U)
    diziler = [U.senaryo(900000 + i, 60)["olaylar"] for i in range(a.dizi)]
    dogru = [yurut(saglam, d) for d in diziler]
    kacan = 0
    for ad, anlam, degisim in YANLISLAR:
        if a.yalniz and ad not in a.yalniz.split(","):
            continue
        k = KAYNAK
        for eski, yeni in degisim:
            if k.count(eski) != 1:
                sys.exit(f"{ad}: bozulacak metin {k.count(eski)} kez bulundu: {eski}")
            k = k.replace(eski, yeni)
        mod = yukle(ad, k)
        yakalayan = [s["ad"].split("-")[0] for s in senaryolar if mod.denetle(s, yurut(mod, s["olaylar"]))[0]]
        n = sum(yurut(mod, d) != c for d, c in zip(diziler, dogru))
        kacan += not yakalayan
        print(f"{ad} {'yakalandı' if yakalayan else 'KAÇTI'}  senaryo: {' '.join(yakalayan) or '-'}  · rastgele {n}/{a.dizi}  · {anlam}", flush=True)
    print(f"{len(a.yalniz.split(',')) if a.yalniz else len(YANLISLAR)} yanlış program, senaryolardan geçen {kacan}")


if __name__ == "__main__":
    ana()
