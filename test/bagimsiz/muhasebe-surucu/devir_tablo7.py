#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""SÜRÜCÜ BAKIMI 7 — sonuç tablosu ve DEVİR NEDEN DURDU dökümü (rapor docs/devir/2.5.2-DEVAM/sur7-rapor.md §6 / §7). Yalnız kos.mjs'in çıktısını OKUR (program.json +
fark.json); programa ve kâhine dokunmaz.

  python3 -I devir_tablo7.py --cikti <kos.mjs çıktı klasörü>[,<öbür TZ'nin klasörü>] [--yeni <senaryo,...>] [--neden 1]

Yazdıkları:
  (1) senaryo × sınıf (her TZ; 'yeni' ve 'eski' ayrı): fark.json 'ozet' sayıları + red farkları (sınıflı / sınıfsız) + uygulanamayan olaylar (sınıfına göre) + adım farkı.
  (2) bekleyen (U) kurallar: kimlik → senaryo sayısı / satır sayısı (uygulanamayan olaylar ve rapor satırları).
  (3) --neden 1: programın DURDURDUĞU her devir ön izlemesinin DURDURUR maddeleri (kod → başlık → cümle → gidilecek yer) — cümle eksik, iç kod / İngilizce gösteren ya da
      ne yapılacağını söylemeyen madde 'EKSİK İLETİ' diye işaretlenir; ön denetim dışı ret (POST reddi) iletisiyle.
"""
import argparse
import collections
import glob
import json
import os
import re

ap = argparse.ArgumentParser()
ap.add_argument("--cikti", required=True)
ap.add_argument("--yeni", default="")
ap.add_argument("--neden", default="0")
A = ap.parse_args()
YENI = set(x for x in A.yeni.split(",") if x)
SINIF = ["AYNI", "U", "P", "K", "R", "SUSMA", "OLCULEMEDI", "SINIFLANMADI"]
# İç kod / İngilizce izi: kebab-case anahtar, alt çizgili tanımlayıcı, yaygın İngilizce sözcük (kullanıcıya giden cümlede olmamalı).
IC_KOD = re.compile(r"\b[a-z]+(?:-[a-z0-9]+){1,}\b|\b[a-z]+_[a-z0-9_]+\b|\b(?:error|failed|invalid|not found|undefined|null|NaN|conflict)\b", re.I)


def tz_klasorleri(kok):
    return [d for d in sorted(glob.glob(os.path.join(kok, "*"))) if os.path.isdir(d) and glob.glob(os.path.join(d, "*.fark.json"))]


toplam = collections.defaultdict(collections.Counter)
bekleyen = collections.defaultdict(lambda: [set(), 0])
for kok in A.cikti.split(","):
    for d in tz_klasorleri(kok):
        tz = os.path.basename(d)
        satirlar = []
        for f in sorted(glob.glob(os.path.join(d, "*.fark.json"))):
            ad = os.path.basename(f)[:-10]
            x = json.load(open(f, encoding="utf-8"))
            oz = x.get("ozet") or {}
            red_s = collections.Counter((r.get("sinif") or "SINIFLANMADI") for r in x["redler"] if r["sonuc"] != "AYNI")
            uyg = collections.Counter(u.get("sinif") or "?" for u in x.get("uygulanamayan") or [])
            adim = len([a for a in x.get("adim_farklari") or [] if not a.get("sinif")])
            grup = "yeni" if ad in YENI else "eski"
            c = toplam[(tz, grup)]
            for s in SINIF:
                c[s] += oz.get(s, 0)
            for s, n in red_s.items():
                c["red:" + s] += n
            for s, n in uyg.items():
                c["olay:" + s] += n
            c["adim_sinifsiz"] += adim + oz.get("adim_sinifsiz", 0)
            c["senaryo"] += 1
            for u in x.get("uygulanamayan") or []:
                if u.get("sinif") == "U":
                    k = u.get("kimlik") or u.get("neden") or "?"
                    k = " · ".join(map(str, k)) if isinstance(k, list) else str(k)
                    bekleyen[k][0].add(ad)
                    bekleyen[k][1] += 1
            for rr in x["raporlar"].values():
                for s in rr["satirlar"]:
                    if s["sinif"] == "U":
                        k = s.get("kimlik") or s.get("kural") or "U (rapor satırı)"
                        k = " · ".join(map(str, k)) if isinstance(k, list) else str(k)
                        bekleyen[k][0].add(ad)
                        bekleyen[k][1] += 1
            fark_say = sum(oz.get(s, 0) for s in ("P", "K", "R", "SINIFLANMADI"))
            satirlar.append((grup, ad, " ".join(f"{s}={oz.get(s, 0)}" for s in SINIF if oz.get(s, 0)),
                             " ".join(f"red-{s}={n}" for s, n in sorted(red_s.items())), " ".join(f"olay-{s}={n}" for s, n in sorted(uyg.items())), adim, fark_say))
        print(f"\n## {tz} — senaryo × sınıf")
        for g in ("yeni", "eski"):
            print(f"### {g}")
            for gr, ad, s1, s2, s3, adim, _ in satirlar:
                if gr == g:
                    print(f"| {ad} | {s1} | {s2 or '—'} | {s3 or '—'} | {adim} |")

print("\n## Toplamlar (tz, grup)")
for (tz, g), c in sorted(toplam.items()):
    print(f"{tz} {g}: " + " ".join(f"{k}={v}" for k, v in sorted(c.items())))

print("\n## Bekleyen (U) — kimlik → senaryo sayısı · satır / olay sayısı (verilen BÜTÜN TZ klasörlerinin toplamı)")
for k, (s, n) in sorted(bekleyen.items(), key=lambda kv: -kv[1][1]):
    print(f"- {k} → {len(s)} senaryo · {n}")

if A.neden == "1":
    print("\n## DEVİR NEDEN DURDU — programın DURDURUR maddeleri (ilk TZ klasörü; cümleler saat diliminden bağımsız olmalı)")
    gorulen = {}
    for kok in A.cikti.split(",")[:1]:   # yalnız ilk klasörün ilk TZ'si (aynı madde iki kez sayılmasın)
        for d in tz_klasorleri(kok)[:1]:
            for f in sorted(glob.glob(os.path.join(d, "*.program.json"))):
                ad = os.path.basename(f)[:-13]
                if YENI and ad not in YENI:
                    continue
                p = json.load(open(f, encoding="utf-8"))
                for x in p.get("olaylar") or []:
                    if x.get("tur") != "devir" or x.get("durum") != "red":
                        continue
                    dv = (p.get("devirler") or {}).get(x.get("devir")) or {}
                    od = []
                    for sec, so in (dv.get("sonuclar") or {}).items():
                        od += [(sec, m) for m in (((so or {}).get("sonuc") or {}).get("onDenetim") or {}).get("durdurur") or []]
                    if not od:
                        print(f"- {ad} olay {x['no']} ({x.get('devir')}): ÖN DENETİM DIŞI RET {x.get('status')} {x.get('kod', '')} — ileti: {x.get('ileti', '')!r}"
                              + ("  ⟶ EKSİK İLETİ (ileti yok)" if not x.get("ileti") else ""))
                        continue
                    for sec, m in od:
                        anahtar = (m.get("kod"), m.get("metin"))
                        if anahtar in gorulen:
                            gorulen[anahtar].append(f"{ad}#{x['no']}/{sec}")
                            continue
                        gorulen[anahtar] = [f"{ad}#{x['no']}/{sec}"]
                        eksik = []
                        metin = m.get("metin") or ""
                        if not metin or not m.get("baslik"):
                            eksik.append("cümle / başlık yok")
                        if not m.get("neYapmali"):
                            eksik.append("ne yapmalı yok")
                        if not ((m.get("nereye") or {}).get("ekran") or (m.get("git") or {}).get("ekran")):
                            eksik.append("gidilecek yer yok")
                        iz = sorted(set(IC_KOD.findall(" ".join([m.get("baslik") or "", metin]))))
                        if iz:
                            eksik.append("iç kod / İngilizce izi: " + ", ".join(iz))
                        print(f"- [{m.get('kod')}] {m.get('baslik')} — {metin} ⟶ gidilecek yer: {(m.get('nereye') or {}).get('ekran', '—')}"
                              + (f"  ⟶ EKSİK İLETİ ({'; '.join(eksik)})" if eksik else ""))
    print("\n### Maddelerin görüldüğü yerler")
    for (kod, _), yer in gorulen.items():
        print(f"- {kod}: {', '.join(yer)}")
