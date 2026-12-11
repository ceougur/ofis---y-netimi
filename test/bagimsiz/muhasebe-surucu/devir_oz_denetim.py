#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""SÜRÜCÜ BAKIMI 6 — devir karşılaştırmasının ÖZ DENETİMİ (sürücünün dişi; ders 7). Programın KODU DEĞİŞMEZ: kos.mjs'in yazdığı program.json'lar okunur, karşılaştırıcıya
(karsilastir.py --boz <ad>) bellekte BOZULMUŞ plan verilir; her bozma KIRMIZI vermeli (bozmasız koşuya göre en az bir yeni SINIFLANMADI / P / K / R satırı ya da red farkı).

Bozmalar (görev metni İş 3): vade (bir açık kalemin vadesi +1 gün) · isaret (bir carinin net / toplam satırının yönü ters) · sira (kapanış fişlerinin sırası değişir) ·
aktarim (önceki yıl sonucu fişi çıkarılır) · kart (kapalı / ödenmiş kart listeden düşer) · ondenetim (durdurması gereken DURDURUR maddesi kaldırılır → devir geçer).
SÜRÜCÜ BAKIMI 7: redkod (programın `kural-farki-kilit` maddesi tek nedenli okunur — ret nedenleri kümesi eşlemesi) · olayatla (yeni olay türü — hesapsiz_pos / donem_kilidi_ac /
devir_kapanisi — atlanır; olayatla_kilit / olayatla_kapanis her türü ayrı) · kayitgunu (s140: K+1 Kayıt Tarihli Excel kartı bir gün kayar, maddesi K kapanışına eklenir).

Kullanım: python3 -I devir_oz_denetim.py --kok <depo> --cikti <kos.mjs çıktı klasörü> [--tz UTC,Europe-Istanbul]
Çıkış 0 yalnız bütün bozmalar her saat diliminde KIRMIZI ise. Sonda node:test biçiminde özet.
"""
import argparse
import json
import os
import subprocess
import sys

ap = argparse.ArgumentParser()
ap.add_argument("--kok", required=True)
ap.add_argument("--cikti", required=True)
ap.add_argument("--tz", default="UTC,Europe-Istanbul")
A = ap.parse_args()
HERE = os.path.dirname(os.path.abspath(__file__))
KAHIN = os.path.join(A.kok, "test", "bagimsiz", "muhasebe", "senaryolar")
BOZMALAR = [
    ("vade", ["s22-devir-temel", "s26a-devir-borc-ve-alacaklari-aktar"]),
    ("isaret", ["s22-devir-temel", "s26a-devir-borc-ve-alacaklari-aktar"]),
    ("sira", ["s22-devir-temel", "s47-m4-onceki-yil-kilitli"]),
    ("aktarim", ["s47-m4-onceki-yil-kilitli", "s25-devir-onceki-yil-kg12"]),
    ("kart", ["s127-kd-kapali-odenmis-kart-devir", "s27-devir-yoldaki-supheli-evrak-taksit"]),
    ("ondenetim", ["s124a-kd-acilis-olabilir-onay-devir", "s125-kd-kural-farki-devir"]),
    # SÜRÜCÜ BAKIMI 7 (görev metni İş 4): yeni red kodu eşlemesi bozulur · yeni olay türü atlanır · s140 sınıfında Kayıt Tarihi bir gün kayar.
    ("redkod", ["s139a-kd2-kilit-K-fis-yeni-yila", "s148b-kd3-kilidi-ac-etkin-fis-kilit-K"]),
    ("olayatla", ["s143a-kd2-hesapsiz-pos-devir-kapanissiz", "s139b-kd2-kilit-tamamen-acilir"]),
    ("olayatla_kilit", ["s139b-kd2-kilit-tamamen-acilir", "s148a-kd3-kilidi-ac-etkin-fis-kilit-K-oncesi"]),
    ("olayatla_kapanis", ["s143b-kd2-hesapsiz-pos-devir-kapanisli"]),
    ("kayitgunu", ["s140-kd2-excel-kayit-tarihi-devir"]),
    # SÜRÜCÜ BAKIMI 8 (2.5.2 SE2 — görev metni İş 7): POS_IADE_ASIMI kod eşlemesi bozulur · Gider Ödemesi olayı sessizce atlanır.
    ("poskod", ["s161-b15-pos-iade-asimi", "gp05-b15-gider-odemesi-komsular"]),
    ("olayatla_go", ["gp01-b15-gider-odemesi-temel", "gp02-b15-gider-odemesi-duzelt-sil-kilit"]),
    # SÜRÜCÜ BAKIMI 8 (2.5.2 — görev metni 4. adım): her yeni eşlemeye bir bozma (devir_karsilastir.boz).
    ("kdvaylar", ["s04-gider-yansitma-stopaj-devir", "s163-b16-kdv-mahsupsuz-aralik-devir"]),
    ("olayatla_sirayla", ["s165-b16-kdv-sirayla-mahsup"]),
    ("olayatla_kaynakpos", ["s187a-b18-pos-turleri-devirli", "s187b-b18-pos-turleri-devirsiz"]),
    ("olayatla_iadeduzen", ["s177a-b17-odenmis-kart-iade-kilitten-sonra", "s175-b17-kilitsiz-iade-kilit-duzenle"]),
    ("iadekalem", ["s176a-b17-acik-iade-devirli", "s176b-b17-acik-iade-devirsiz"]),
    ("altdefter", ["s187a-b18-pos-turleri-devirli"]),
    ("atlandi", ["s181a-b17-excel-kartlari-tek-dosya-devirli", "s181b-b17-excel-kartlari-tek-dosya-devirsiz"]),
]


def kirmizi(fark):
    n = 0
    for r in fark["raporlar"].values():
        n += sum(1 for x in r["satirlar"] if any(c in str(x["sinif"]).split("/") for c in ("SINIFLANMADI", "P", "K", "R")))
    n += sum(1 for r in fark["redler"] if r["sonuc"] != "AYNI" and not r.get("sinif"))
    n += sum(1 for x in fark["uygulanamayan"] if x.get("sinif") == "SINIFLANMADI")   # SÜRÜCÜ BAKIMI 7: atlanan olay
    return n


def kos(ad, tzdir, boz, cikti):
    prog = os.path.join(A.cikti, tzdir, f"{ad}.program.json")
    if not os.path.exists(prog):
        return None, f"program.json yok: {prog}"
    cmd = [sys.executable, "-I", os.path.join(HERE, "karsilastir.py"), "--kok", A.kok, "--senaryo", os.path.join(KAHIN, f"{ad}.json"), "--program", prog,
           "--beklenen", os.path.join(KAHIN, "beklenen", f"{ad}.json"), "--cikti", cikti, "--siniflama", os.path.join(HERE, "siniflama.json")] + (["--boz", boz] if boz else [])
    p = subprocess.run(cmd, capture_output=True, text=True)
    if p.returncode == 3:
        return None, p.stdout.strip()
    if not os.path.exists(cikti):
        return None, (p.stdout + p.stderr)[-400:]
    return json.load(open(cikti, encoding="utf-8")), ""


gecen = dus = 0
satirlar = []
tmp = os.path.join(A.cikti, "oz-denetim")
os.makedirs(tmp, exist_ok=True)
for tzdir in A.tz.split(","):
    for boz, adaylar in BOZMALAR:
        sonuc = None
        for ad in adaylar:
            temel, h1 = kos(ad, tzdir, "", os.path.join(tmp, f"{tzdir}-{ad}-temel.json"))
            if temel is None:
                continue
            bozuk, h2 = kos(ad, tzdir, boz, os.path.join(tmp, f"{tzdir}-{ad}-{boz}.json"))
            if bozuk is None:
                continue
            k0, k1 = kirmizi(temel), kirmizi(bozuk)
            yeni = []
            for rad, r in bozuk["raporlar"].items():
                for x in r["satirlar"]:
                    if any(c in str(x["sinif"]).split("/") for c in ("SINIFLANMADI", "P", "K", "R")):
                        yeni.append(f"{rad} {x['alan']}:{x['anahtar']}")
            yeni += [f"RED #{r['no']} {r['sonuc']}" for r in bozuk["redler"] if r["sonuc"] != "AYNI" and not r.get("sinif")]
            yeni += [f"OLAY #{x['no']} {x['tur']} {x['durum']}" for x in bozuk["uygulanamayan"] if x.get("sinif") == "SINIFLANMADI"]
            sonuc = (ad, bozuk.get("bozma"), k0, k1, "KIRMIZI" if k1 > k0 else "YAKALANMADI", yeni[:6])
            break
        if sonuc is None:
            satirlar.append((tzdir, boz, "-", "bozulacak yer bulunamadı", "-", "-", "UYGULANAMADI", []))
            dus += 1
            continue
        satirlar.append((tzdir, boz) + sonuc)
        if sonuc[4] == "KIRMIZI":
            gecen += 1
        else:
            dus += 1
for s in satirlar:
    print(f"{s[0]:18} {s[1]:10} {s[2]:40} {s[6]:12} kırmızı {s[4]} → {s[5]} · {s[3]}")
    for y in s[7]:
        print(f"{'':30}{y}")
print(f"\n# tests {gecen + dus}\n# pass {gecen}\n# fail {dus}\n# cancelled 0\n# skipped 0\n# todo 0")
sys.exit(0 if dus == 0 else 1)
