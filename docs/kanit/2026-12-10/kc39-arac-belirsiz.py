"""Verilen cari senaryolarını verilen modelle koşar, belirsiz iletilerini (ilk 160 karakter) basar.
Kullanım: python3 -I bel.py <model klasörü> <senaryo json>…"""
import sys, json, os
sys.path.insert(0, sys.argv[1])
import model as M

for yol in sys.argv[2:]:
    sen = json.load(open(yol, encoding="utf-8"))
    r = M.Model(sen, 0, "2.5.0").kos()
    print("==", os.path.basename(yol))
    for b in r["belirsiz"][:4]:
        print("   ", b[:200])
