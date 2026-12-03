#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""SÜRÜCÜ BAKIMI 7 — en küçük yeniden üretimler (rapor docs/devir/2.5.2-DEVAM/sur7-rapor.md §2 / §3). Kâhinin senaryo DİLİYLE küçük senaryolar kurulur (kâhinin elle senaryolarından
türetilir; kâhin klasörüne YAZILMAZ — ders 5, 40), kâhinin beklenenini kâhin modeli bellekte verir, program sürücüyle (program.mjs) koşulur, karşılaştırma karsilastir.py ile.

  python3 -I devir_uretim7.py --kok <depo> --cikti <klasör> [--program <sınanan programın kökü>] [--tz UTC,Europe/Istanbul] [--surucu <program.mjs'nin klasörü>] [--yalniz <ad,...>]
  --surucu: başka bir sürücü kopyasının program.mjs'i (ör. `git archive t252-sur7-taban test/bagimsiz` — s140'ın ESKİ yükleme anı çevirisi); karşılaştırma yine bu klasörün
  karsilastir.py + siniflama.json'uyla. --yalniz: yalnız adı verilen senaryolar koşulur.

Senaryolar:
  u-excel-odenen-k-sonrasi   Excel kartı Kayıt Tarihi 15.11.2026 (≤ K), Ödenen 100,00, yükleme 05.01.2027 (> K); bil_K + devir. P önerisi (P-D-EXCEL-ODENEN-YUKLEME-GUNU).
  u-excel-odenen-kayit-gunu  aynısı, yükleme Kayıt Tarihi'nde — DENETİM (fark yalnız yükleme gününden).
  u137d-devirsiz             s137d'nin devirsiz eşi (devir yerine 20.01 gecikmiş + Açık Faturalar) — fark devirde değil, kilitten sonraki Mahsup Et'in kuyruk kuralında (S-K3-1).
  u138a / u149a / u149b -mahsupsuz  programın reddettiği Mahsup Et çıkarılınca kalan her şey programla AYNI mı (K önerisi: S-KSEML-1 = A).
  u140-kayit-tarihi-k1       s140'ın EN KÜÇÜK eşi (rapor §3): yalnız EX3 (Kayıt Tarihi 01.01.2027 = K+1, yükleme anı 01.01.2027 00:30 İstanbul) + bil_K + devir. Kâhin: kart yeni
                             yılda (bil_K cari C2 0). Sürücünün ESKİ çevirisi (mutlak an) TZ=UTC'de programın "bugün"ünü 31.12.2026 yapar → program Kayıt Tarihi'ni bugüne çeker
                             (routes/plans.mjs scheduledStart: registeredOn > today() ise today()) → bil_K cari C2 500,00 (yalnız UTC). Yeni çeviri (İstanbul duvar saati) iki TZ'de AYNI.
Çıkış 0 her koşu tamamlanırsa (sonuçlar karşılaştırma satırlarıyla yazılır; fark beklenen bulgudur).
"""
import argparse
import json
import os
import subprocess
import sys

sys.dont_write_bytecode = True
ap = argparse.ArgumentParser()
ap.add_argument("--kok", required=True)
ap.add_argument("--cikti", required=True)
ap.add_argument("--program", default="")
ap.add_argument("--tz", default="UTC,Europe/Istanbul")
ap.add_argument("--surucu", default="")
ap.add_argument("--yalniz", default="")
A = ap.parse_args()
KOK = os.path.abspath(A.kok)
HERE = os.path.dirname(os.path.abspath(__file__))
SURUCU = os.path.abspath(A.surucu) if A.surucu else HERE
sys.path.insert(0, os.path.join(KOK, "test", "bagimsiz", "muhasebe"))
import model as M  # noqa: E402

KS = os.path.join(KOK, "test", "bagimsiz", "muhasebe", "senaryolar")
SEN = os.path.join(A.cikti, "senaryo")
os.makedirs(os.path.join(SEN, "beklenen"), exist_ok=True)
oku = lambda ad: json.load(open(os.path.join(KS, ad + ".json"), encoding="utf-8"))
liste = []


def yaz(ad, s):
    s = dict(s, ad=ad)
    s.pop("elle", None)
    r = M.Model(s, M.Kurallar()).kos()
    json.dump(s, open(os.path.join(SEN, ad + ".json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    json.dump({"dallar": {"A": r}}, open(os.path.join(SEN, "beklenen", ad + ".json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1, default=str)
    if not A.yalniz or ad in A.yalniz.split(","):
        liste.append(ad)


s = oku("s140-kd2-excel-kayit-tarihi-devir")
kart = {"cari": "C1", "id": "EX1", "odenen": 10000, "taksitler": [{"tutar": 30000, "vade": "2026-12-15"}, {"tutar": 30000, "vade": "2027-01-15"}, {"tutar": 30000, "vade": "2027-02-15"}],
        "tarih": "2026-11-15", "toplam": 90000, "tur": "taksit_excel"}
son = [{"ad": "bil_K", "rapor": "bilanco", "tarih": "2026-12-31", "tur": "rapor"}, {"K": "2026-12-31", "ad": "devir", "bugun": "2027-01-10", "tur": "devir"}]
yaz("u-excel-odenen-k-sonrasi", dict(s, olaylar=[dict(kart, yukleme_ani="2027-01-05T10:00:00+03:00")] + son))
yaz("u-excel-odenen-kayit-gunu", dict(s, olaylar=[dict(kart, yukleme_ani="2026-11-15T10:00:00+03:00")] + son))
s = oku("s137d-kd2-mahsup-kilit-K-iken-yazildi")
yaz("u137d-devirsiz", dict(s, olaylar=[o for o in s["olaylar"] if o["tur"] not in ("devir", "rapor")] + [
    {"ad": "g", "cari": "C1", "rapor": "gecikmis", "tarih": "2027-01-20", "tur": "rapor"}, {"ad": "af", "cari": "C1", "rapor": "acik_faturalar", "tarih": "2027-01-20", "tur": "rapor"}]))
for ad in ("s138a-kd2-mahsup-k-oncesi-satis-devirli", "s149a-kd3-st51-bakiye-sifir-sadece-bakiye", "s149b-kd3-st51-bakiye-sifir-borc-alacak"):
    s = oku(ad)
    yaz("u" + ad[1:5] + "-mahsupsuz", dict(s, olaylar=[o for o in s["olaylar"] if o["tur"] != "mahsup"]))

s = oku("s140-kd2-excel-kayit-tarihi-devir")
yaz("u140-kayit-tarihi-k1", dict(s, olaylar=[o for o in s["olaylar"] if o.get("id") == "EX3"] + [o for o in s["olaylar"] if o.get("ad") in ("bil_K", "devir")]))

hata = 0
for tz in A.tz.split(","):
    et = tz.replace("/", "-")
    for ad in liste:
        prog = os.path.join(A.cikti, et, ad + ".program.json")
        fark = os.path.join(A.cikti, et, ad + ".fark.json")
        os.makedirs(os.path.dirname(prog), exist_ok=True)
        env = dict(os.environ, TZ=tz, HUKUK_LICENSE_URL="http://127.0.0.1:9")
        veri = os.path.join(A.cikti, "veri", f"{ad}-{et}")
        p = subprocess.run(["node", "--disable-warning=ExperimentalWarning", os.path.join(SURUCU, "program.mjs"), "--senaryo", os.path.join(SEN, ad + ".json"), "--cikti", prog, "--veri", veri]
                           + (["--program", os.path.abspath(A.program)] if A.program else []), env=env, capture_output=True, text=True)
        if p.returncode or not os.path.exists(prog):
            hata += 1
            print(f"{ad} [{tz}] PROGRAM KOŞUSU DÜŞTÜ: {(p.stdout + p.stderr)[-600:]}")
            continue
        k = subprocess.run([sys.executable, "-I", os.path.join(HERE, "karsilastir.py"), "--kok", KOK, "--senaryo", os.path.join(SEN, ad + ".json"), "--program", prog,
                            "--beklenen", os.path.join(SEN, "beklenen", ad + ".json"), "--cikti", fark, "--siniflama", os.path.join(HERE, "siniflama.json")], capture_output=True, text=True)
        print(k.stdout.strip().split("\n")[-1] if k.stdout.strip() else f"{ad} [{tz}] KARŞILAŞTIRMA DÜŞTÜ: {k.stderr[-600:]}")
        if not os.path.exists(fark):
            hata += 1
            continue
        f = json.load(open(fark, encoding="utf-8"))
        for r in f["redler"]:
            if r["sonuc"] != "AYNI":
                print(f"    RED #{r['no']} {r['tur']}: kâhin {(r.get('kahin') or {}).get('kod', 'kabul')} · program {(r.get('program') or {}).get('status', 'kabul')} {(r.get('program') or {}).get('ileti', '')[:120]}")
        for rad, rr in f["raporlar"].items():
            for x in rr["satirlar"]:
                if x["sinif"] not in ("AYNI", "U"):
                    print(f"    {rad} {x['alan']}:{x['anahtar']} → {x['sinif']} · program {json.dumps(x['program'], ensure_ascii=False)[:160]} · kâhin {json.dumps(x['kahin'], ensure_ascii=False)[:160]}")
print(f"\n# tests {len(liste) * len(A.tz.split(','))}\n# pass {len(liste) * len(A.tz.split(',')) - hata}\n# fail {hata}\n# cancelled 0\n# skipped 0\n# todo 0")
sys.exit(1 if hata else 0)
