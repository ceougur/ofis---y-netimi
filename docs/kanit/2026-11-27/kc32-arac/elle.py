#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Bakım 32: elle tablolar ↔ kâhin (d63 / d64 / d65 / d66). `--model <model.py>` ile başka (eski) kâhin; `--kirmizi-bekle`: kırmızı sayısını yazar, çıkış 0.
  python3 -I docs/kanit/2026-11-27/kc32-arac/elle.py --model test/bagimsiz/cari/model.py --senaryolar test/bagimsiz/cari/senaryolar [--kirmizi-bekle]
"""
import importlib.util
import json
import os
import sys

ADLAR = ("d63-c5c-hatirlatma-kime", "d64-c5c-s260-yeni-kart-siniri", "d65-c5c-sus-sk56-sk57", "d66-c5c-m28-kilit-siniri-bag", "d67-c5c-m28-sk60-netlesmis-hedef")


def main(argv):
    mp = argv[argv.index("--model") + 1]
    sd = argv[argv.index("--senaryolar") + 1]
    spec = importlib.util.spec_from_file_location("kahin_c32", mp)
    M = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(M)
    gecen = kalan = 0
    for ad in ADLAR:
        with open(os.path.join(sd, ad + ".json"), encoding="utf-8") as f:
            sen = json.load(f)
        try:
            r = M.Model(sen, 0, "2.5.0").kos()
        except BaseException as e:  # noqa: BLE001 — eski kâhin yeni dili bilmeyebilir
            n = len(sen.get("elleBeklenen", {})) + len(sen.get("elleYok", [])) + len(sen.get("elleBelirsiz", []))
            print("  ✗ %s ÇALIŞMADI (%s) — %d denetim kırmızı" % (ad, repr(e)[:160], n))
            kalan += n
            continue
        out, bel = r["denetimler"], r["belirsiz"]
        for k, b in sen.get("elleBeklenen", {}).items():
            g = out.get(k, {}).get("b", "ANAHTAR YOK")
            if g == b:
                gecen += 1
            else:
                kalan += 1
                print("  ✗ %s %s elle %s · kâhin %s" % (ad, k, json.dumps(b, ensure_ascii=False), json.dumps(g, ensure_ascii=False)))
        for k in sen.get("elleYok", []):
            if k not in out:
                gecen += 1
            else:
                kalan += 1
                print("  ✗ %s %s yazılmamalıydı · kâhin %s" % (ad, k, json.dumps(out[k]["b"], ensure_ascii=False)))
        for p in sen.get("elleBelirsiz", []):
            p = p if isinstance(p, list) else [p]
            if any(all(x in b for x in p) for b in bel):
                gecen += 1
            else:
                kalan += 1
                print("  ✗ %s belirsiz kaydı yok: %s" % (ad, " + ".join(p)))
    print("# tests %d" % (gecen + kalan))
    print("# pass %d" % gecen)
    print("# fail %d" % kalan)
    print("%d/%d denetim geçti" % (gecen, gecen + kalan))
    if "--kirmizi-bekle" in argv:
        print("KIRMIZI %d / %d (eski kâhin — beklenen: > 0)" % (kalan, gecen + kalan))
        return 0 if kalan > 0 else 1
    return 0 if kalan == 0 else 1


if __name__ == "__main__":
    sys.exit(main(sys.argv))
