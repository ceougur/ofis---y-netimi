#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Bakım 33: eski kâhinin (yeni dil adımlarını bilmeyen) kırmızısının NEDENİ — d69 / d71'den yeni dil adımlarına (degersiz_sil, supheli_sil, mahsup) dokunan carileri çıkarıp kalan carilerin elle
tablosunu eski ve yeni kâhinde koşar (kural kırmızısı ↔ dil kırmızısı ayrımı).
  python3 -I docs/kanit/2026-11-28/kc33-arac/eski-dil-disi.py <eski model.py> <yeni model.py> <senaryolar klasörü>
"""
import importlib.util
import json
import os
import sys

YENI_DIL = ("degersiz_sil", "supheli_sil", "mahsup")


def yukle(p, ad):
    spec = importlib.util.spec_from_file_location(ad, p)
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m


def cari_of(a, s):
    if a.get("cari"):
        return a["cari"]
    for x in s["adimlar"]:
        if x.get("ad") and x["ad"] in (a.get("fatura"), a.get("supheli")):
            return x.get("cari")
        if x["id"] == a.get("degersiz"):
            return cari_of(x, s)
    return None


def main(argv):
    E, Y = yukle(argv[1], "eski33"), yukle(argv[2], "yeni33")
    toplam = {"eski": 0, "yeni": 0, "n": 0}
    for ad in ("d69-c5c-dkm2-2-degersiz-iptal-iade", "d71-c5c-mahsup-kilit-komsular"):
        with open(os.path.join(argv[3], ad + ".json"), encoding="utf-8") as f:
            s = json.load(f)
        dis = {cari_of(a, s) for a in s["adimlar"] if a["islem"] in YENI_DIL}
        dis.discard(None)
        adim = [a for a in s["adimlar"] if a["islem"] not in YENI_DIL and cari_of(a, s) not in dis]
        ids = {a["id"] for a in adim}
        # çıkarılan carilerin kayıt adları (fatura / kart / şüpheli) ve hareket kimlikleri — anahtarın herhangi bir parçası bunlardansa anahtar çıkar
        sahip = set(dis) | {a.get("ad") for a in s["adimlar"] if cari_of(a, s) in dis} | {a["id"] for a in s["adimlar"] if cari_of(a, s) in dis}
        sahip.discard(None)

        def ilgili(k):
            p = k.split(":")
            if p[0] == "adim":
                return p[1] in ids
            return not any(x in sahip for x in p[1:])
        eb = {k: v for k, v in s["elleBeklenen"].items() if ilgili(k)}
        alt = dict(s, adimlar=adim)
        for et, M in (("eski", E), ("yeni", Y)):
            out = M.Model(alt, 0, "2.5.0").kos()["denetimler"]
            kir = [k for k, v in eb.items() if out.get(k, {}).get("b", "ANAHTAR YOK") != v]
            toplam[et] += len(kir)
            print("%s %s: %d / %d kırmızı%s" % (ad, et, len(kir), len(eb), (" — " + ", ".join(kir[:12])) if kir else ""))
        toplam["n"] += len(eb)
        print("  çıkarılan cariler (yeni dil adımı): %s" % ", ".join(sorted(dis)))
    print("TOPLAM eski %d / %d kırmızı · yeni %d / %d" % (toplam["eski"], toplam["n"], toplam["yeni"], toplam["n"]))
    print("# tests 1")
    ok = toplam["yeni"] == 0 and toplam["eski"] > 0
    print("# pass %d" % (1 if ok else 0))
    print("# fail %d" % (0 if ok else 1))
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main(sys.argv))
