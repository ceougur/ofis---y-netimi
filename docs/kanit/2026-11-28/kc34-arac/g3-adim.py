#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Bakım 34: G3'te durumu değişen rastgele adımların SINIFI — adımın türü, hedefi (fatura / hareket / kart ve türü), carisi, carinin etkin Değersiz toplamı (adımdan önce), adımdan önceki ve
(eski kâhinde, adım kabul) sonraki bakiye; yeni kâhinin `adim:<id>:neden`'i. Yalnız kâhinlerin çıktısı ve senaryo (program koşulmaz).
  python3 -I docs/kanit/2026-11-28/kc34-arac/g3-adim.py <eski cari klasörü> <yeni cari klasörü> <tür> <tohum> <adım id> [<adım id> …]
"""
import importlib.util
import json
import os
import subprocess
import sys


def yukle(kok, ad):
    spec = importlib.util.spec_from_file_location(ad, os.path.join(kok, "model.py"))
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m


def main(argv):
    eski, yeni, tur, tohum = argv[1], argv[2], argv[3], argv[4]
    E, Y = yukle(eski, "k_eski_a"), yukle(yeni, "k_yeni_a")
    sen = json.loads(subprocess.run([sys.executable, "-I", os.path.join(yeni, "uretici.py"), "--tur", tur, "--tohum", tohum, "--islem", "120"], capture_output=True, check=True).stdout)
    A = sen["adimlar"]
    for aid in argv[5:]:
        i = next(j for j, a in enumerate(A) if a["id"] == aid)
        a = A[i]
        m0 = Y.Model(dict(sen, adimlar=A[:i]), 0, "2.5.0")
        m0.kos()
        hedef, cari, ht = None, None, None
        if a.get("fatura"):
            f = m0.faturalar.get(a["fatura"])
            hedef, cari, ht = a["fatura"], (f or {}).get("cari"), (f or {}).get("tur")
        elif a.get("hareket"):
            h = m0.hareketler.get(a["hareket"])
            hedef, cari, ht = a["hareket"], (h or {}).get("cari"), (h or {}).get("tur")
        elif a.get("kart"):
            k = m0.kartlar.get(a["kart"])
            hedef, cari, ht = a["kart"], (k or {}).get("cari"), "kart mevcut=%s" % (k or {}).get("mevcut")
        SD = sum(x["tutar"] for x in m0.kapaticilar.values() if x["aktif"] and x["cari"] == cari and x["tur"] == "degersiz") if cari else None
        B0 = m0.bakiye(cari) if cari in m0.cariler else None
        me = E.Model(dict(sen, adimlar=A[:i + 1]), 0, "2.5.0")
        oe = me.kos()["denetimler"]
        my = Y.Model(dict(sen, adimlar=A[:i + 1]), 0, "2.5.0")
        oy = my.kos()["denetimler"]
        print("%s %s: islem %s · hedef %s (%s) · cari %s · ΣD(önce) %s · bakiye önce %s · eski kâhin: durum %s, sonra %s · yeni kâhin: durum %s, neden %s, sonra %s" % (
            sen["ad"], aid, a["islem"], hedef, ht, cari, SD, B0, (oe.get("adim:%s:durum" % aid) or {}).get("b"), me.bakiye(cari) if cari in me.cariler else None,
            (oy.get("adim:%s:durum" % aid) or {}).get("b"), (oy.get("adim:%s:neden" % aid) or {}).get("b"), my.bakiye(cari) if cari in my.cariler else None))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
