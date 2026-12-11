#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Bakım 34: yeni / yeniden tanımlanan mutantlar 413, 414, 417–425 — her biri elle senaryolarda (d69, d71, d73 … d75) DEĞERLE (ya da SUS kuralı mutantı `elleYok` / `elleBelirsiz` ile) kırmızı mı.
  python3 -I docs/kanit/2026-11-28/kc34-arac/yeni-mutant.py test/bagimsiz/cari
"""
import importlib.util
import json
import os
import sys

SUS = {420, 425}  # bakım 34: SK-64, SK-65 SUS kuralları


def main(argv):
    kok = argv[1]
    spec = importlib.util.spec_from_file_location("kahin_c34m", os.path.join(kok, "model.py"))
    M = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(M)
    sens = []
    for ad in ("d69-c5c-dkm2-2-degersiz-iptal-iade", "d71-c5c-mahsup-kilit-komsular", "d73-c5c-m2t2-degersiz-eksi-degisiklik", "d74-c5c-kseml-mahsup-acik-siniri", "d75-c5c-kilit-ileri-zincir"):
        with open(os.path.join(kok, "senaryolar", ad + ".json"), encoding="utf-8") as f:
            sens.append((ad, json.load(f)))
    gecen = kalan = 0
    for n in (413, 414) + tuple(range(417, 426)):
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
