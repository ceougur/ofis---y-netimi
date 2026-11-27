#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""SÜRÜCÜ BAKIMI 6 — devir farklarının EN KÜÇÜK yeniden üretimi (P / R önerileri). kos.mjs'in yazdığı program.json'dan programın plan satırını, kâhinin beklenen
dosyasından kâhinin satırını yan yana basar (beklenen HESAPLAMAZ). Program yeniden koşmak için: node test/bagimsiz/muhasebe-surucu/kos.mjs --senaryo <ad> --tz UTC --cikti <klasör>.

Kullanım: python3 -I devir_yeniden_uret.py --kok <depo> --cikti <kos.mjs çıktı klasörü> [--tz UTC]
"""
import argparse
import json
import os

ap = argparse.ArgumentParser()
ap.add_argument("--kok", required=True)
ap.add_argument("--cikti", required=True)
ap.add_argument("--tz", default="UTC")
A = ap.parse_args()
KAHIN = os.path.join(A.kok, "test", "bagimsiz", "muhasebe", "senaryolar")


def yukle(ad):
    p = json.load(open(os.path.join(A.cikti, A.tz, f"{ad}.program.json"), encoding="utf-8"))
    b = json.load(open(os.path.join(KAHIN, "beklenen", f"{ad}.json"), encoding="utf-8"))["dallar"]["A"]["raporlar"]
    s = json.load(open(os.path.join(KAHIN, f"{ad}.json"), encoding="utf-8"))
    return p, b, s


def cari_satirlari(p, ad_devir, cari):
    d = p["devirler"][ad_devir]
    plan = d["sonuclar"][d["secenek"]]["sonuc"]["plan"]
    for c in plan["newYear"]["cariler"]:
        if d["kimlik"]["cari"].get(c["cari"]) == cari:
            return c["satirlar"]
    return []


def bas(baslik, p_satir, k_satir, olaylar):
    print(f"\n=== {baslik}")
    print("  Olaylar (senaryo):")
    for o in olaylar:
        print("    ", json.dumps(o, ensure_ascii=False)[:220])
    print("  PROGRAM (DEVİR PLANI newYear.cariler[].satirlar, açık kalemler):")
    for x in p_satir:
        if x.get("tur") == "acik-kalem":
            print(f"     {x.get('yon'):6} {x.get('tutarMinor'):>9}  vade {x.get('vade')}  belge.tarih {(x.get('belge') or {}).get('tarih')}  sınıf {x.get('kalemSinifi')}  rol {x.get('rol')}  '{x.get('aciklama')}'")
    print("  KÂHİN (devir raporu acilis.acik_kalemler):")
    for x in k_satir:
        print(f"     {x.get('k'):18} kalan {x.get('kalan'):>9}  vade {x.get('vade')}  belge_tarihi {x.get('belge_tarihi')}  tür {x.get('tur')}")


# P-1: s127 — Kartı Kapat (Borçta Kalsın) kalanının vadesi gelmemiş kısmı: kâhin "kapanış tarihli tek kalem" (belge günü = kapanış), plan belge günü = kart günü
p, b, s = yukle("s127-kd-kapali-odenmis-kart-devir")
bas("P-1 (öneri) s127 TK2 — kart kalanının belge tarihi", cari_satirlari(p, "devir", "C3"), [x for x in b["devir"]["acilis"]["acik_kalemler"] if x["cari"] == "C3"],
    [o for o in s["olaylar"] if o.get("id") in ("F2", "TK2") or o.get("kart") == "TK2" or o.get("taksit_karti") == "TK2"])

# R-1: rastgele-2 — POS iadesi (pos_iade k629, 12.11.2026, 1.000,00): kâhin ayrı borç yönlü 'odeme' kalemi; plan F366'nın kalanına ekler
p, b, s = yukle("rastgele-2")
bas("R-1 rastgele-2 C1 — POS iadesi açık kalemde", cari_satirlari(p, "devir", "C1"), [x for x in b["devir"]["acilis"]["acik_kalemler"] if x["cari"] == "C1"],
    [o for o in s["olaylar"] if o.get("id") in ("F366", "P377") or (o.get("tur") == "pos_iade" and o.get("cari") == "C1")])
