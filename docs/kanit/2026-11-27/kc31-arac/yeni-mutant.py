#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Bakım 31: yeni mutantlar 376–396 — her biri elle senaryolarda (d63 / d64 / d65) DEĞERLE (ya da SUS kuralı mutantı `elleYok` / `elleBelirsiz` ile) kırmızı mı.
  python3 -I docs/kanit/2026-11-27/kc31-arac/yeni-mutant.py test/bagimsiz/cari
"""
import importlib.util
import json
import os
import sys

SUS = {395}


def main(argv):
    kok = argv[1]
    spec = importlib.util.spec_from_file_location("kahin_c31m", os.path.join(kok, "model.py"))
    M = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(M)
    sens = []
    for ad in ("d63-c5c-hatirlatma-kime", "d64-c5c-s260-yeni-kart-siniri", "d65-c5c-sus-sk56-sk57"):
        with open(os.path.join(kok, "senaryolar", ad + ".json"), encoding="utf-8") as f:
            sens.append((ad, json.load(f)))
    gecen = kalan = 0
    for n in range(376, 397):
        ilk = []
        for ad, sen in sens:
            try:
                r = M.Model(sen, n, "2.5.0").kos()
            except Exception as e:  # noqa: BLE001
                print("  mutasyon %d %s ÇÖKTÜ (değerle sayılmaz): %r" % (n, ad, e))
                continue
            out, bel = r["denetimler"], r["belirsiz"]
            k = [x for x, b in sen.get("elleBeklenen", {}).items() if out.get(x, {}).get("b", "ANAHTAR YOK") != b]
            if n in SUS:
                k += [x for x in sen.get("elleYok", []) if x in out]
                k += ["belirsiz:" + "+".join(p) for p in sen.get("elleBelirsiz", []) if not any(all(y in b for y in p) for b in bel)]
            if k:
                ilk.append("%s %s" % (ad, k[0]))
        ok = bool(ilk)
        gecen += ok
        kalan += not ok
        print("  mutasyon %d (%s): %s" % (n, M.MUTASYONLAR[n], ("YAKALANDI — ilk: " + ilk[0]) if ok else "YAKALANMADI"))
    print("# tests %d" % (gecen + kalan))
    print("# pass %d" % gecen)
    print("# fail %d" % kalan)
    print("%d/%d denetim geçti" % (gecen, gecen + kalan))
    return 0 if kalan == 0 else 1


if __name__ == "__main__":
    sys.exit(main(sys.argv))
