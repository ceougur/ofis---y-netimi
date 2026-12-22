#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Cari kâhini bakım 42 (2.5.3 kb1b) — YENİ MUTANTLAR AYRI AYRI (ders 7 / 38). Program açılmaz.

  python3 -I -B kb1b-yeni-mutant.py <model.py> <senaryolar klasörü> <mutant> [<mutant> ...]

Her mutant için bütün /3 elle senaryolar (elleBeklenen / elleYok / elleBelirsiz) mutantlı kâhinle koşulur; elle tabloyu KIRMIZIYA çeviren senaryolar ve ilk kırmızı anahtarlar (elle ↔ mutant)
yazılır — iletisi okunur (beklenen neden). Çökme yakalama SAYILMAZ (değerle). Çıktı sonunda '# tests / # pass / # fail' (pass = mutant değerle yakalandı)."""
import importlib.util
import json
import os
import sys


def main(argv):
    spec = importlib.util.spec_from_file_location("kahin_model_42", argv[1])
    M = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(M)
    d = argv[2]
    dosyalar = [os.path.join(d, f) for f in sorted(os.listdir(d)) if f.endswith(".json")]
    sen = [(os.path.basename(p), json.load(open(p, encoding="utf-8"))) for p in dosyalar]
    sen = [(a, s) for a, s in sen if s.get("dil") == M.DIL and (s.get("elleBeklenen") or s.get("elleYok") or s.get("elleBelirsiz"))]
    gecen = kalan = 0
    print("TZ=%s · model %s · %d elle senaryo" % (os.environ.get("TZ", "(yok)"), argv[1], len(sen)))
    for n in [int(x) for x in argv[3:]]:
        yak = []
        for ad, s in sen:
            try:
                o = M.Model(s, n, "2.5.0").kos()
            except Exception as e:  # noqa: BLE001
                print("  mutant %d %s ÇÖKTÜ (değerle sayılmaz): %r" % (n, ad, e))
                continue
            dd = o["denetimler"]
            kir = ["%s elle %s · mutant %s" % (k, json.dumps(b, ensure_ascii=False), json.dumps(dd.get(k, {}).get("b", "ANAHTAR YOK"), ensure_ascii=False))
                   for k, b in (s.get("elleBeklenen") or {}).items() if dd.get(k, {}).get("b", "ANAHTAR YOK") != b]
            kir += ["%s elle SUS · mutant %s" % (k, json.dumps(dd[k]["b"], ensure_ascii=False)) for k in (s.get("elleYok") or []) if k in dd]
            if kir:
                yak.append((ad, kir))
        if yak:
            gecen += 1
            print("ok mutant %d (%s) — DEĞERLE YAKALANDI: %d elle senaryo" % (n, M.MUTASYONLAR.get(n, "?"), len(yak)))
            for ad, kir in yak[:4]:
                print("    %s: %s" % (ad, " | ".join(kir[:4])))
        else:
            kalan += 1
            print("not ok mutant %d (%s) — YAKALANMADI" % (n, M.MUTASYONLAR.get(n, "?")))
    print("# tests %d" % (gecen + kalan))
    print("# pass %d" % gecen)
    print("# fail %d" % kalan)
    return 0 if kalan == 0 else 1


if __name__ == "__main__":
    sys.exit(main(sys.argv))
