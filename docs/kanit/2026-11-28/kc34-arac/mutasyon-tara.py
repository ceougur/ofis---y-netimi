#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Bakım 34: tam mutasyon taraması (kos.mjs düzeni — `model.py --mutasyon-tara`): bütün elle senaryolar (/3: 2.5.0 + 2.4.9 + 2.4.6 + 2.4.5; /1 /2: 2.4.5 + 2.4.4) + rastgele c5c tohum 1 × 120;
her mutant en az bir dosyada çıktıyı değiştirmeli.
  python3 -I docs/kanit/2026-11-28/kc34-arac/mutasyon-tara.py test/bagimsiz/cari <çalışma klasörü>
"""
import json
import os
import subprocess
import sys


def main(argv):
    kok, is_ = argv[1], argv[2]
    os.makedirs(is_, exist_ok=True)
    liste = []
    d = os.path.join(kok, "senaryolar")
    for f in sorted(os.listdir(d)):
        if not f.endswith(".json"):
            continue
        p = os.path.join(d, f)
        with open(p, encoding="utf-8") as g:
            dil = json.load(g).get("dil")
        liste.append({"dosya": p, "kipler": ["2.5.0", "2.4.9", "2.4.6", "2.4.5"] if dil == "destekofis-cari/3" else ["2.4.5", "2.4.4"]})
    r = subprocess.run([sys.executable, "-I", os.path.join(kok, "uretici.py"), "--tur", "c5c", "--tohum", "1", "--islem", "120"], capture_output=True, check=True)
    rp = os.path.join(is_, "rastgele-c5c-1.json")
    with open(rp, "wb") as g:
        g.write(r.stdout)
    liste.append({"dosya": rp, "kipler": ["2.5.0"]})
    r = subprocess.run([sys.executable, "-I", os.path.join(kok, "uretici.py"), "--tur", "m28", "--tohum", "1", "--islem", "120"], capture_output=True, check=True)  # bakım 32
    rp = os.path.join(is_, "rastgele-m28-1.json")
    with open(rp, "wb") as g:
        g.write(r.stdout)
    liste.append({"dosya": rp, "kipler": ["2.5.0"]})
    lp = os.path.join(is_, "liste.json")
    with open(lp, "w", encoding="utf-8") as g:
        json.dump(liste, g)
    r = subprocess.run([sys.executable, "-I", os.path.join(kok, "model.py"), "--mutasyon-tara", lp], capture_output=True, check=True)
    out = json.loads(r.stdout)
    yak = sum(1 for v in out.values() if v["yakalayan"])
    for n, v in sorted(out.items(), key=lambda x: int(x[0])):
        if not v["yakalayan"]:
            print("  YAKALANMADI %s %s" % (n, v["ad"]))
    yeni = {n: v for n, v in out.items() if int(n) in (411, 413, 414) or int(n) >= 417}  # bakım 34 (411 dişi d75 MH, 413 / 414 yeniden, 417–425)
    for n, v in sorted(yeni.items(), key=lambda x: int(x[0])):
        print("  %s: %s" % (n, ", ".join("%s (%s)" % (os.path.basename(x["dosya"]), x["kip"]) for x in v["yakalayan"]) or "YOK"))
    print("%d dosya · %d mutant · yakalanan %d" % (len(liste), len(out), yak))
    print("# tests %d" % len(out))
    print("# pass %d" % yak)
    print("# fail %d" % (len(out) - yak))
    print("%d/%d denetim geçti" % (yak, len(out)))
    return 0 if yak == len(out) else 1


if __name__ == "__main__":
    sys.exit(main(sys.argv))
