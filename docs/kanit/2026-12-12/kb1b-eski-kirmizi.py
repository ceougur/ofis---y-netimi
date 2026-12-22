#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Cari kâhini bakım 42 (2.5.3 kb1b) — ESKİ KÂHİN KIRMIZISI (ders 7 / 23 / 38). Program açılmaz.

  python3 -I -B kb1b-eski-kirmizi.py <eski model.py> <senaryo.json> [<senaryo.json> ...]

Her senaryo AYRI süreçte (biri çökerse öbürleri yine koşar) ESKİ kâhinle (bakım 41 — git archive 36a812c1d) koşulur; YENİ elle tablo (elleBeklenen / elleYok / elleBelirsiz) ile karşılaştırılır.
Beklenen: her yeni / değişen senaryo eski kâhinde KIRMIZI (değer farkı — neden yazılır) ya da 'eski modelde SUS — değer yok' (ANAHTAR YOK). Yeşil kalan senaryo = testin dişi yok → başarısız.
Çıktı: senaryo başına satır + nedenler; sonda '# tests / # pass / # fail'."""
import json
import os
import subprocess
import sys


def tek(model_yolu, senaryo_yolu):
    import importlib.util
    spec = importlib.util.spec_from_file_location("eski_model", model_yolu)
    M = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(M)
    s = json.load(open(senaryo_yolu, encoding="utf-8"))
    o = M.Model(s, 0, "2.5.0").kos()
    d = o["denetimler"]
    deger, sus, yok_ihlal, bel = [], [], [], []
    for k, b in (s.get("elleBeklenen") or {}).items():
        if k not in d:
            sus.append(k)
        elif d[k]["b"] != b:
            deger.append("%s elle %s · eski %s" % (k, json.dumps(b, ensure_ascii=False), json.dumps(d[k]["b"], ensure_ascii=False)))
    for k in s.get("elleYok") or []:
        if k in d:
            yok_ihlal.append("%s (elle: SUS) · eski %s" % (k, json.dumps(d[k]["b"], ensure_ascii=False)))
    for x in s.get("elleBelirsiz") or []:
        xs = x if isinstance(x, list) else [x]
        if not any(all(y in b for y in xs) for b in o["belirsiz"]):
            bel.append("+".join(xs))
    print(json.dumps({"deger": deger, "sus": sus, "yok": yok_ihlal, "belirsiz": bel}, ensure_ascii=False))


def main(argv):
    if len(argv) >= 2 and argv[1] == "--tek":
        tek(argv[2], argv[3])
        return 0
    model, senaryolar = argv[1], argv[2:]
    gecen = kalan = 0
    print("TZ=%s · eski model %s · %d senaryo" % (os.environ.get("TZ", "(yok)"), model, len(senaryolar)))
    for p in senaryolar:
        ad = os.path.basename(p)
        r = subprocess.run([sys.executable, "-I", "-B", os.path.abspath(__file__), "--tek", model, p], capture_output=True, text=True, timeout=600)
        if r.returncode != 0:
            print("ok %s — eski kâhin ÇÖKTÜ (kırmızı sayılır; neden: %s)" % (ad, (r.stderr.strip().splitlines() or ["?"])[-1][:300]))
            gecen += 1
            continue
        j = json.loads(r.stdout.strip().splitlines()[-1])
        kirmizi = j["deger"] or j["sus"] or j["yok"] or j["belirsiz"]
        if kirmizi:
            gecen += 1
            print("ok %s — eski kâhinde KIRMIZI: değer farkı %d · eski modelde SUS (değer yok) %d · eski değer yazıyor (yeni SUS) %d · belirsiz yok %d"
                  % (ad, len(j["deger"]), len(j["sus"]), len(j["yok"]), len(j["belirsiz"])))
            for x in j["deger"]:
                print("    DEĞER  " + x)
            for x in j["sus"]:
                print("    SUS    eski modelde SUS — değer yok: " + x)
            for x in j["yok"]:
                print("    YOK    " + x)
            for x in j["belirsiz"]:
                print("    BEL    eski modelde bu SUS kaydı yok: " + x)
        else:
            kalan += 1
            print("not ok %s — eski kâhinde YEŞİL (testin dişi yok)" % ad)
    print("# tests %d" % (gecen + kalan))
    print("# pass %d" % gecen)
    print("# fail %d" % kalan)
    return 0 if kalan == 0 and gecen > 0 else 1


if __name__ == "__main__":
    sys.exit(main(sys.argv))
