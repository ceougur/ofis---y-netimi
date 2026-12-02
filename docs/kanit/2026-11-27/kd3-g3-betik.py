#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""K-D 3 G3 (bir önceki bakım = t251-kd2 ↔ yeni): senaryolar/*.json ve senaryolar/beklenen/*.json yaprak yaprak karşılaştırılır; her değişen yaprak
bir karar numarasına bağlanır, bağlanamayan BEKLENMEYEN sayılır (çıkış 1). Rastgele tohum senaryo dosyalarında olay SIRASI değişir (KD3-11): olaylar
çoklu küme olarak karşılaştırılır (sıra dışında aynı olay kümesi), sıra farkı ayrı sayılır.

  python3 -I docs/kanit/2026-11-27/kd3-g3-betik.py <eski senaryolar klasörü> <yeni senaryolar klasörü> <döküm.json>

Eski klasör: bakımdan önce (t251-kd2, kendi model commit'im yokken) çalışma ağacından kopyalanan senaryolar/ (git geçmişi okunmadı).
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


YENI_SEN = re.compile(r"^s1(4[4-9]|5[0-6])[a-d]?-kd3-")
GERIYE = re.compile(r"^olaylar/\d+/geriye_tarihli$")
KART_KALANI_TARIH = re.compile(r"^dallar/A/raporlar/(ak1b|ak1c)/1/tarih$")
S121_ELLE = re.compile(r"^elle/A/(ak1b|ak1c)/1/tarih$")
S127 = re.compile(r"^dallar/A/raporlar/devir/acilis/(acik_kalemler/1/belge_tarihi|ekstre/C3/satirlar/\d+/aciklama)$")
DEVIR_S127 = re.compile(r"^dallar/A/(devirler/0/)?.*$")


def kanonik(o):
    return json.dumps(o, sort_keys=True, ensure_ascii=False)


ACILIS_YOL = re.compile(r"^dallar/A/raporlar/(devir|yenile)/acilis/(acik_kalemler|ekstre)/")


def rastgele_acilis_denetimi(eb, yb, ysen):
    """Rastgele tohumun Devir / Yenile raporunda açık kalem farkı yalnız (a) KD3-1 S-SUR-1 = B — POS iadesinin ayrı 'odeme' kalemi kalkar, aynı carinin bir faturası o
    kadar açılır — ve (b) KD3-11 tarih sırası — otomatik kaynak kimlikleri (k<n>) yeniden numaralanır (cari, tür, kalan, vade, belge tarihi aynı) olabilir.
    Dönüş: (geçti mi, açıklama)."""
    iadeler = [(o["cari"], o["tarih"], o["tutar"]) for o in ysen["olaylar"] if o["tur"] == "pos_iade"]
    notlar = []
    for rap in ("devir", "yenile"):
        e, y = eb["dallar"]["A"]["raporlar"][rap]["acilis"], yb["dallar"]["A"]["raporlar"][rap]["acilis"]
        ek = [dict(x) for x in e["acik_kalemler"]]
        kalkan = [x for x in ek if x["tur"] == "odeme" and (x["cari"], x["belge_tarihi"], x["kalan"]) in iadeler]
        for x in kalkan:
            ek.remove(x)
            adaylar = [z for z in ek if z["cari"] == x["cari"] and z["tur"] == "fatura"
                       and any(w["k"] == z["k"] and w["kalan"] == z["kalan"] + x["kalan"] for w in y["acik_kalemler"])]
            if len(adaylar) != 1:
                return False, f"{rap}: {x['k']} kalktı ama açılan fatura bulunamadı"
            adaylar[0]["kalan"] += x["kalan"]
            notlar.append(f"{rap}: {x['cari']} {x['k']} ({x['kalan']}) kalktı → {adaylar[0]['k']} +{x['kalan']}")

        def kume(xs):
            return sorted((z["cari"], z["tur"], z["kalan"], z["vade"], z["belge_tarihi"]) for z in xs)
        if kume(ek) != kume(y["acik_kalemler"]):
            return False, f"{rap}: açık kalem kümesi farklı"
        ad = sorted({(a["k"], b["k"]) for a in ek for b in y["acik_kalemler"]
                     if a["k"] != b["k"] and (a["cari"], a["tur"], a["kalan"], a["vade"], a["belge_tarihi"]) == (b["cari"], b["tur"], b["kalan"], b["vade"], b["belge_tarihi"])
                     and not any(c["k"] == a["k"] for c in y["acik_kalemler"])})
        if any(not re.fullmatch(r"\w+:k\d+", a) or not re.fullmatch(r"\w+:k\d+", b) for a, b in ad):
            return False, f"{rap}: otomatik olmayan kimlik değişti {ad}"
        if ad:
            notlar.append(f"{rap}: kimlik yeniden numaralandı {ad}")
        for c in set(e["ekstre"]) | set(y["ekstre"]):
            se, sy = e["ekstre"].get(c, {}).get("satirlar", []), y["ekstre"].get(c, {}).get("satirlar", [])
            if (se[-1]["bakiye"] if se else 0) != (sy[-1]["bakiye"] if sy else 0):
                return False, f"{rap}: {c} ekstre son bakiyesi farklı"
    return True, "; ".join(notlar)


def neden(dosya, ad, yol, eski, yeni, sira_ayni_kume, acilis_notu=None):
    if acilis_notu and dosya == "beklenen" and ACILIS_YOL.match(yol):
        return acilis_notu
    if YENI_SEN.match(ad):
        return "YENI (K-D 3 senaryosu)"
    if ad == "s121-a5-s220-kart-kapat-onceden-gecikmis" and ((dosya == "beklenen" and KART_KALANI_TARIH.match(yol)) or (dosya == "senaryo" and S121_ELLE.match(yol))):
        return "KD3-2 S-SUR-2 = A: Kartı Kapat kalanının belge tarihi kartın kendi günü (2026-04-10 → 2026-01-15)"
    if ad == "s127-kd-kapali-odenmis-kart-devir" and dosya == "beklenen" and S127.match(yol):
        return "KD3-2 S-SUR-2 = A: devir açık kalemi kart_kalani:TK2 belge tarihi 2026-11-01 → 2026-05-01 (ekstre açıklaması)"
    if ad.startswith("rastgele-") and dosya == "senaryo" and GERIYE.match(yol) and eski is None:
        return "KD3-11: Devri Yenile sonrası Ocak KDV mahsubu yenilemesi `geriye_tarihli` (açık sınıf)"
    if ad.startswith("rastgele-") and dosya == "senaryo" and yol.startswith("olaylar/") and sira_ayni_kume:
        return "KD3-11: üretici tarih sırası (olay kümesi aynı, yalnız sıra)"
    return None


def main(eski_k, yeni_k, cikti):
    sayac, dokum, beklenmeyen, toplam, anlam = Counter(), [], [], 0, []
    for alt, dosya in (("", "senaryo"), ("beklenen", "beklenen")):
        e_kl, y_kl = os.path.join(eski_k, alt), os.path.join(yeni_k, alt)
        adlar = sorted({f for f in os.listdir(e_kl) if f.endswith(".json")} | {f for f in os.listdir(y_kl) if f.endswith(".json")})
        for f in adlar:
            ad = f[:-5]
            e = json.load(open(os.path.join(e_kl, f), encoding="utf-8")) if os.path.exists(os.path.join(e_kl, f)) else {}
            y = json.load(open(os.path.join(y_kl, f), encoding="utf-8")) if os.path.exists(os.path.join(y_kl, f)) else {}
            kume = False
            if dosya == "senaryo" and ad.startswith("rastgele-") and e and y:
                ye = [{a: b for a, b in o.items() if a != "geriye_tarihli"} for o in y["olaylar"]]
                kume = sorted(map(kanonik, e["olaylar"])) == sorted(map(kanonik, ye))
                sayac["rastgele olay kümesi aynı" if kume else "rastgele olay kümesi FARKLI"] += 1
            notu = None
            if dosya == "beklenen" and ad.startswith("rastgele-") and e and y and e != y:
                ysen = json.load(open(os.path.join(yeni_k, f), encoding="utf-8"))
                gecti, aciklama = rastgele_acilis_denetimi(e, y, ysen)
                anlam.append({"dosya": ad, "gecti": gecti, "aciklama": aciklama})
                if gecti:
                    notu = ("KD3-1 S-SUR-1 = B (POS iadesi tahsilatı azaltır) + KD3-11 (kimlik yeniden numaralandı): " if "kalktı" in aciklama
                            else "KD3-11 tarih sırası (otomatik kimlik yeniden numaralandı): ") + aciklama
            ey, yy = dict(yapraklar(e)), dict(yapraklar(y))
            toplam += len(set(ey) | set(yy))
            for yol in sorted(set(ey) | set(yy)):
                a, b = ey.get(yol), yy.get(yol)
                if yol in ey and yol in yy and a == b:
                    continue
                n = neden(dosya, ad, yol, a, b, kume, notu)
                sayac[n or "BEKLENMEYEN"] += 1
                kayit = {"dosya": f"{dosya}/{ad}", "yol": yol, "eski": a, "yeni": b, "neden": n or "BEKLENMEYEN"}
                if n is None:
                    beklenmeyen.append(kayit)
                if not YENI_SEN.match(ad) and not (n or "").startswith("KD3-11: üretici"):
                    dokum.append(kayit)
    with open(cikti, "w", encoding="utf-8") as fh:
        json.dump({"toplam_yaprak": toplam, "sayac": dict(sayac), "rastgele_anlam_denetimi": anlam, "eski_senaryolarda_degisen": dokum, "beklenmeyen": beklenmeyen}, fh,
                  ensure_ascii=False, indent=1, sort_keys=True)
        fh.write("\n")
    print(f"toplam yaprak {toplam}")
    for k, v in sorted(sayac.items()):
        print(f"  {v:6d}  {k}")
    for x in anlam:
        print(f"  anlam denetimi {x['dosya']}: {'GEÇTİ' if x['gecti'] else 'GEÇMEDİ'} — {x['aciklama']}")
    print(f"BEKLENMEYEN {len(beklenmeyen)}")
    for x in beklenmeyen[:40]:
        print("   ", x["dosya"], x["yol"], repr(x["eski"])[:80], "→", repr(x["yeni"])[:80])
    print(f"# tests 1\n# pass {0 if beklenmeyen else 1}\n# fail {1 if beklenmeyen else 0}")
    return 1 if beklenmeyen else 0


if __name__ == "__main__":
    sys.exit(main(*sys.argv[1:4]))
