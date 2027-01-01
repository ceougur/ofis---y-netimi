#!/usr/bin/env python3
"""uretici.py'nin hiç kurmadığı ya da seyrek kurduğu hâlleri üreten ikinci göz üreticisi; iki model adım adım birlikte yürür (2.5.8).

  python3 -I kor_nokta.py --tohum 1-3 --dizi 1000 --islem 40
Üretici model.py'den bağımsız seçer (geçerlilik ikinci modelden). İlk modelin SUSTUĞU ya da 'senaryo bozuk' dediği olay iki modelden de geri alınır ve nedeniyle sayılır.
"""
import argparse
import collections
import copy
import importlib.util
import json
import os
import random
import sys
from datetime import date, timedelta

sys.dont_write_bytecode = True
BURASI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, BURASI)
import karsilastir as K  # noqa: E402
from ikinci_model import Ikinci, binde, yaz_m, yaz_t  # noqa: E402

_s = importlib.util.spec_from_file_location("ilk_model", os.path.join(K.SIP, "model.py"))
M = importlib.util.module_from_spec(_s)
_s.loader.exec_module(M)


class Dizi:
    def __init__(self, tohum):
        self.r = random.Random("ikinci-goz-%d" % tohum)
        self.a, self.b = M.Model(), Ikinci()
        self.gun = date(2026, 11, 25)
        self.olaylar, self.sayac, self.fark = [], collections.Counter(), []
        self.red_sebep = collections.Counter()
        self.sus = collections.Counter()
        self.kuruldu = set()

    def ad(self, h):
        self.sayac[h] += 1
        return f"{h}{self.sayac[h]}"

    def dene(self, olay, etiket=None, **k):
        o = {"olay": olay, "bugun": self.gun.isoformat(), **k}
        a, b = copy.deepcopy(self.a), copy.deepcopy(self.b)
        try:
            x = a.uygula(o)
            dx = a.durum()
        except M.SenaryoHatasi as h:
            self.sus["SENARYO BOZUK: " + str(h).split(":")[0]] += 1
            return None
        except M.IkiYolAyrildi as h:
            self.fark.append(("iki yol ayrıldı " + str(h), self.olaylar + [o]))
            return None
        if x["sonuc"] == "sus":
            self.sus[x["nedenler"][0]] += 1
            return None
        s, n = b.uygula(o)
        self.a, self.b = a, b
        self.olaylar.append(o)
        if etiket:
            self.kuruldu.add(etiket + (" (red)" if s == "red" else ""))
        if s != x["sonuc"]:
            self.fark.append((f"sonuc:{olay} ilk {x['sonuc']} {x['nedenler']} ikinci {s} {n}", list(self.olaylar)))
        elif set(x["nedenler"]) != set(n):
            self.red_sebep[f"{olay}: ilk {x['nedenler']} ikinci {n}"] += 1
        for yol, p, q in K.farklar(dx, b.durum()):
            self.fark.append((K.sinif((0, "durum", yol, p, q)) + f" {olay}", list(self.olaylar)))
            break
        return s

    def sec(self, kutu, kosul=lambda x: True):
        a = [k for k, v in kutu.items() if kosul(v)]
        return self.r.choice(a) if a else None

    def tarih(self):
        return max(date(2026, 11, 20), self.gun - timedelta(days=self.r.choice([0, 0, 1, 4, 9]))).isoformat()

    def satirlar(self):
        r = self.r
        return [{"satir": str(i + 1), "urun": r.choice(["A", "B", None]), "miktar": yaz_m(r.choice([5000, 10000, 2500])), "birimFiyat": "120"} for i in range(r.randint(1, 2))]

    def plan(self, t):
        return {"adet": self.r.choice([2, 4, 5]), "ilkVade": max("2026-11-15", (date.fromisoformat(t).replace(day=min(28, int(t[8:]))) + timedelta(days=self.r.choice([0, 0, 0, -3, 1]))).isoformat()), "aralik": self.r.choice([1, 2])} \
            if date.fromisoformat(t).day <= 27 else {"adet": 2, "ilkVade": t[:8] + "28", "aralik": 1}

    def adim(self):
        r, b = self.r, self.b
        if r.random() < 0.5:
            self.gun += timedelta(days=r.choice([1, 2, 5]))
        sip = self.sec(b.sip, lambda s: not s["silindi"])
        fat = self.sec(b.fat, lambda f: f["durum"] in ("Fatura", "Taslak"))
        tek = self.sec(b.teklif, lambda t: not t["silindi"])
        ne = r.choice("teklif kabul kabul tek_gec sip sip_cari sip_pb sip_sil sip_sil sip_geri sip_tarih fat fat fat fat taslak taslak kaydet kaydet f_pesin f_tarih f_birim f_cari f_karisik f_plan f_toplam f_iptal f_sil f_geri f_geri kopya para para para borc kapat ac bosluk".split())
        t = self.tarih()
        if ne == "teklif":
            self.dene("teklif_yaz", "belge yılı başka" if t[:4] != str(self.gun.year) else None, ad=self.ad("T"), cari=r.choice(["M1", None]), tarih=t,
                      gecerlilik=(self.gun + timedelta(days=r.randint(0, 3))).isoformat(), satirlar=self.satirlar())
        elif ne == "kabul" and tek:
            k = {} if b.teklif[tek]["cari"] else r.choice([{"cari": "M1"}, {"cari": self.ad("Y"), "yeniCari": True}])
            self.dene("teklif_kabul", "yeni cari açılır" if k.get("yeniCari") else "kabul son gün" if b.teklif[tek]["gecerlilik"] == self.gun.isoformat() else "kabul", teklif=tek, siparis=self.ad("S"),
                      tarih=self.gun.isoformat(), **k, **({"onay": True} if r.random() < 0.7 else {}))
        elif ne == "tek_gec" and tek:
            self.dene("teklif_duzenle", "geçerlilik / tarih düzenleme", teklif=tek, gecerlilik=(self.gun + timedelta(days=r.randint(-2, 3))).isoformat(), tarih=t)
        elif ne == "sip":
            self.dene("siparis_yaz", ad=self.ad("S"), cari=r.choice(["M1", "M1", "M2", "HAYALET"]), tarih=t, satirlar=self.satirlar())
        elif ne == "sip_cari" and sip:
            self.dene("siparis_duzenle", "sipariş carisi", siparis=sip, cari=r.choice(["M1", "M2"]))
        elif ne == "sip_pb" and sip:
            self.dene("siparis_duzenle", "sipariş para birimi", siparis=sip, paraBirimi=r.choice(["TL", "USD"]))
        elif ne == "sip_tarih" and sip:
            self.dene("siparis_duzenle", "sipariş tarihi", siparis=sip, tarih=t)
        elif ne == "sip_sil" and sip:
            self.dene("siparis_sil", "sipariş silme", siparis=self.sec(b.sip, lambda s: not s["silindi"] and s["teklif"]) or sip)
        elif ne == "sip_geri":
            s = self.sec(b.sip, lambda s: s["silindi"])
            if s:
                self.dene("siparis_geri_yukle", "sipariş geri yükleme", siparis=s)
        elif ne in ("fat", "taslak"):
            sip = self.sec(b.sip, lambda s: not s["silindi"] and not s["kapali"]) or sip
            if not sip:
                return
            sat = [{"satir": k, "miktar": yaz_m(r.choice([v["miktar"], v["miktar"] // 2]))} for k, v in b.sip[sip]["satirlar"].items()]
            top = sum(binde(x["miktar"]) for x in sat) * 12
            k = {"tur": "taslak"} if ne == "taslak" else {}
            if r.random() < 0.75:
                k["taksit"] = self.plan(t)
                if k["taksit"]["ilkVade"] <= t:
                    e = f"{'taslak' if ne == 'taslak' else 'fatura'}: ilk vade fatura gününde / öncesinde"
                else:
                    e = "geriye dönük taksitli" if t < self.gun.isoformat() else None
            else:
                e = None
                if r.random() < 0.5:
                    k["vade"] = (date.fromisoformat(t) + timedelta(days=12)).isoformat()
            if r.random() < 0.3:
                k["pesin"] = yaz_t(top // 4)
            self.dene("fatura_yaz", e, ad=self.ad("F"), siparis=sip, tarih=t, satirlar=sat, toplam=yaz_t(top), **k, **({"onay": True} if r.random() < 0.6 else {}))
        elif ne == "kaydet":
            f = self.sec(b.fat, lambda f: f["durum"] == "Taslak")
            if f:
                self.dene("taslagi_kaydet", "taslağın kaydı" + (", taksitli" if b.fat[f]["taksit"] else ""), fatura=f, onay=True)
        elif ne == "f_pesin" and fat:
            self.dene("fatura_duzenle", "peşin değişir", fatura=fat, pesin=yaz_t(b.fat[fat]["toplam"] // r.choice([2, 3, 10**9])))
        elif ne == "f_tarih" and fat:
            self.dene("fatura_duzenle", "fatura tarihi değişir", fatura=fat, tarih=t)
        elif ne == "f_toplam" and fat and b.fat[fat]["siparis"]:
            sat = [{"satir": k, "miktar": yaz_m(max(500, v // 2))} for k, v in b.satir_toplami(b.fat[fat]).items()]
            top = sum(binde(x["miktar"]) for x in sat) * 12
            if sat and top >= b.fat[fat]["pesin"]:
                self.dene("fatura_duzenle", "toplam ve tarih birlikte değişir", fatura=fat, satirlar=sat, toplam=yaz_t(top), tarih=t)
        elif ne == "f_birim" and fat and b.fat[fat]["siparis"]:
            sat = [{"satir": k, "miktar": yaz_m(v), "birim": "Kg" if i == 0 else "Adet"} for i, (k, v) in enumerate(b.satir_toplami(b.fat[fat]).items())]
            if sat:
                self.dene("fatura_duzenle", "birimi değişen satır", fatura=fat, satirlar=sat, toplam=yaz_t(sum(binde(x["miktar"]) for x in sat) * 12))
        elif ne == "f_cari" and fat:
            self.dene("fatura_duzenle", "fatura carisi", fatura=fat, cari="M2")
        elif ne == "f_karisik" and fat and b.fat[fat]["siparis"] and sip:
            sat = [{"satir": k, "miktar": yaz_m(v)} for k, v in b.satir_toplami(b.fat[fat]).items()] + [{"satir": "1", "miktar": "1", "siparis": sip}]
            if sip != b.fat[fat]["siparis"]:
                self.dene("fatura_duzenle", "karışık sipariş", fatura=fat, satirlar=sat, toplam=yaz_t(sum(binde(x["miktar"]) for x in sat) * 12), onay=True)
        elif ne == "f_plan" and fat:
            self.dene("fatura_duzenle", "plan / seçim değişir", fatura=fat, onceAvansiDus=r.random() < 0.7, taksit=r.choice([None, self.plan(b.fat[fat]["tarih"]), self.plan(b.fat[fat]["tarih"])]))
        elif ne in ("f_iptal", "f_sil") and fat:
            self.dene({"f_iptal": "fatura_iptal", "f_sil": "fatura_sil"}[ne], fatura=fat)
        elif ne == "f_geri":
            f = self.sec(b.fat, lambda f: f["durum"] == "Silindi")
            if f:
                self.dene("fatura_geri_yukle", "siparişi silinmiş fatura" if b.fat[f]["siparis"] and b.sip[b.fat[f]["siparis"]]["silindi"] else "fatura geri yükleme", fatura=f, onay=r.random() < 0.5)
        elif ne == "kopya":
            f = self.sec(b.fat, lambda f: f["durum"] == "İptal") or fat
            if f:
                self.dene("fatura_kopyala", "iptalin kopyası", fatura=f, ad=self.ad("F"), tarih=t, taksit=self.plan(t), onceAvansiDus=r.random() < 0.7, onay=True)
        elif ne == "para":
            self.dene("tahsilat", ad=self.ad("P"), cari=r.choice(["M1", "M1", "M2"]), tarih=t, tutar=yaz_t(r.choice([30000, 50000, 120000, 70000])))
        elif ne == "borc":
            self.dene("borc", ad=self.ad("B"), cari="M1", tarih=t, vade=(date.fromisoformat(t) + timedelta(days=r.randint(0, 9))).isoformat(), tutar=yaz_t(r.choice([20000, 45000])))
        elif ne == "kapat" and sip:
            self.dene("kalani_kapat", siparis=sip)
        elif ne == "ac":
            s = self.sec(b.sip, lambda s: s["kapali"] and not s["silindi"])
            if s:
                self.dene("yeniden_ac", siparis=s)


def ana():
    p = argparse.ArgumentParser()
    p.add_argument("--tohum", default="1-3")
    p.add_argument("--dizi", type=int, default=1000)
    p.add_argument("--islem", type=int, default=40)
    a = p.parse_args()
    ilk, _, son = a.tohum.partition("-")
    n = olay = farkli = 0
    kur, sebep, sus, sinif = collections.Counter(), collections.Counter(), collections.Counter(), {}
    for t in range(int(ilk), int(son or ilk) + 1):
        for i in range(a.dizi):
            d = Dizi(t * 100000 + i)
            d.dene("cari_ac", cari="M1")
            d.dene("cari_ac", cari="M2")
            for _ in range(a.islem):
                d.adim()
                if d.fark:  # ilk farktan sonra iki model ayrı yürür; dizi biter
                    break
            n += 1
            olay += len(d.olaylar)
            kur.update(d.kuruldu)
            sebep.update(d.red_sebep)
            sus.update(d.sus)
            if d.fark:
                farkli += 1
                s, o = d.fark[0]
                e = sinif.setdefault(s, [0, o])
                e[0] += 1
                if len(o) < len(e[1]):
                    e[1] = o
    print(f"{n} dizi, {olay} olay, sayısı / hükmü ayrılan dizi {farkli}")
    for s, (k, o) in sorted(sinif.items(), key=lambda x: -x[1][0]):
        print(f"\n== {s} ×{k}")
        hedef = s.rsplit(" ", 1)[0] if s.startswith("durum") else None
        for x in (K.kucult(o, hedef) if hedef else o):
            print("   ", json.dumps(x, ensure_ascii=False))
    print("\nkurulan hâl (dizi):", ", ".join(f"{k} {v}" for k, v in kur.most_common()))
    print("\nneden listesi farkı:", *[f"\n  {v} {k}" for k, v in sebep.most_common(25)])
    print("\nilk modelin sustuğu / durduğu:", *[f"\n  {v} {k}" for k, v in sus.most_common()])
    print("\nnull / susulan:", {k: v for k, v in K.SAYAC.items()})


if __name__ == "__main__":
    ana()
