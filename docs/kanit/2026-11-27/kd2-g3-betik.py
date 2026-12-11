#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""K-D 2 G3 (bir önceki bakım = t251-kd-tur1 ↔ yeni): senaryolar/*.json ve senaryolar/beklenen/*.json yaprak yaprak karşılaştırılır; her değişen yaprak
bir karar numarasına bağlanır, bağlanamayan BEKLENMEYEN sayılır (çıkış 1).

  python3 -I docs/kanit/2026-11-27/kd2-g3-betik.py <eski senaryolar klasörü> <yeni senaryolar klasörü> <döküm.json>

Eski klasör: bakımdan önce (t251-kd-tur1, kendi commit'im yokken) çalışma ağacından kopyalanan senaryolar/ (git geçmişi okunmadı).
"""
import json
import os
import re
import sys
from collections import Counter


def yapraklar(x, yol=""):
    if isinstance(x, dict):
        if not x:
            yield yol, {}
        for k, v in x.items():
            yield from yapraklar(v, f"{yol}/{k}" if yol else str(k))
    elif isinstance(x, list):
        if not x:
            yield yol, []
        for i, v in enumerate(x):
            yield from yapraklar(v, f"{yol}/{i}")
    else:
        yield yol, x


YENI_SEN = re.compile(r"^s1(3[6-9]|4[0-3])[a-d]?-kd2-")
NEDENLER = re.compile(r"^dallar/[^/]+/redler/\d+/nedenler/\d+$")
S91_BEK = re.compile(r"^dallar/A/raporlar/mz[01]/(satirlar/(120\|C[123]|519)/(borc|alacak|bakiye|devir)|toplam/(borc|alacak)|ana/(120|519)/(borc|alacak|bakiye|devir))$")
NEDEN_METNI = re.compile(r"^dallar/[^/]+/redler/\d+/neden$")
S91_ELLE = re.compile(r"^elle/A/mz[01]/satirlar/(120\|C[12]|519)/(bakiye|borc|alacak)$")
YUKLEME = re.compile(r"^olaylar/\d+/yukleme_ani$")


def neden(dosya, ad, yol, eski, yeni):
    if YENI_SEN.match(ad):
        return "YENI (K-D 2 senaryosu)"
    if dosya == "beklenen" and NEDENLER.match(yol) and eski is None:
        return "KD2-5 ret nedenleri kümesi: devir red kaydına `nedenler` (tek neden = kod)"
    if dosya == "beklenen" and NEDEN_METNI.match(yol) and isinstance(eski, str) and isinstance(yeni, str) and yeni.endswith(eski) and ": " in yeni:
        return "KD2-5 ret nedenleri kümesi: devir red metni 'KOD: neden' (nedenler birleşik metinde)"
    if ad.startswith("s91-") and ((dosya == "beklenen" and S91_BEK.match(yol)) or (dosya == "senaryo" and S91_ELLE.match(yol))):
        return "KD2-4 S-KD-3 = B: Excel kartının maddesi Kayıt Tarihi'nde (B5 kalktı)"
    if ad == "rastgele-7" and dosya == "senaryo" and YUKLEME.match(yol) and eski is None:
        return "KD2-4 S-KD-3 = B: tohum 7 EXD1'e K sonrası yükleme anı (yok sayılır; beklenen değişmez)"
    return None


def main(eski_k, yeni_k, cikti):
    sayac, dokum, beklenmeyen, toplam = Counter(), [], [], 0
    for alt, dosya in (("", "senaryo"), ("beklenen", "beklenen")):
        e_kl, y_kl = os.path.join(eski_k, alt), os.path.join(yeni_k, alt)
        adlar = sorted({f for f in os.listdir(e_kl) if f.endswith(".json")} | {f for f in os.listdir(y_kl) if f.endswith(".json")})
        for f in adlar:
            ad = f[:-5]
            e = json.load(open(os.path.join(e_kl, f), encoding="utf-8")) if os.path.exists(os.path.join(e_kl, f)) else {}
            y = json.load(open(os.path.join(y_kl, f), encoding="utf-8")) if os.path.exists(os.path.join(y_kl, f)) else {}
            ey, yy = dict(yapraklar(e)), dict(yapraklar(y))
            toplam += len(set(ey) | set(yy))
            for yol in sorted(set(ey) | set(yy)):
                a, b = ey.get(yol), yy.get(yol)
                if yol in ey and yol in yy and a == b:
                    continue
                n = neden(dosya, ad, yol, a, b)
                sayac[n or "BEKLENMEYEN"] += 1
                kayit = {"dosya": f"{dosya}/{ad}", "yol": yol, "eski": a, "yeni": b, "neden": n or "BEKLENMEYEN"}
                if n is None:
                    beklenmeyen.append(kayit)
                if not YENI_SEN.match(ad):
                    dokum.append(kayit)
    with open(cikti, "w", encoding="utf-8") as fh:
        json.dump({"toplam_yaprak": toplam, "sayac": dict(sayac), "eski_senaryolarda_degisen": dokum, "beklenmeyen": beklenmeyen}, fh,
                  ensure_ascii=False, indent=1, sort_keys=True)
        fh.write("\n")
    print(f"toplam yaprak {toplam}")
    for k, v in sorted(sayac.items()):
        print(f"  {v:6d}  {k}")
    print(f"# tests {len(sayac)}")
    print(f"# pass {len(sayac) - (1 if beklenmeyen else 0)}")
    print(f"# fail {1 if beklenmeyen else 0}")
    return 1 if beklenmeyen else 0


if __name__ == "__main__":
    sys.exit(main(*sys.argv[1:4]))
