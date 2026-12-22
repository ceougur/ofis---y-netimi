#!/usr/bin/env python3
"""Yeni mutantların ve eski kâhinin BEKLENEN nedenle kırmızı olduğunu denetler. python3 -I kirmizi.py <yeni model> <eski model> <senaryo klasörü>; çıkış 0 = hepsi beklenen gibi."""
import glob, importlib.util, json, os, sys
def yukle(p, ad):
    s = importlib.util.spec_from_file_location(ad, p); m = importlib.util.module_from_spec(s); s.loader.exec_module(m); return m
Y, E = yukle(sys.argv[1], "yeni"), yukle(sys.argv[2], "eski")
S = {os.path.basename(p)[:6]: json.load(open(p, encoding="utf-8")) for p in sorted(glob.glob(os.path.join(sys.argv[3], "k48-*.json")))}
def farklar(M, mut):
    c = {}
    for ad, sen in S.items():
        o = M.Model(sen, mut, "2.5.0").kos()["denetimler"]
        f = {k: (v, o[k]["b"] if k in o else "YOK") for k, v in sen["elleBeklenen"].items() if k not in o or o[k]["b"] != v}
        f.update({k: ("yazılmamalı", o[k]["b"]) for k in sen.get("elleYok", []) if k in o})
        if f: c[ad] = f
    return c
# (model, mutant, senaryo, anahtar, elle, kırmızıda beklenen değer) — §60'ın planı; 506 ve eski kâhin: PC susar, PE'nin ikinci iadesi kartı küçültmez
BEKLENEN = [(Y, 502, "k48-10", "k2:kart:K1PA:toplam", 60000, 30000), (Y, 503, "k48-07", "k1:kart:KMB:taksit1:odenen", 10000, 0), (Y, 504, "k48-05", "k1:fatura:XSA:acik", 360000, 0),
            (Y, 505, "k48-01", "k1:cari:A:gecikmis", 100000, 40000), (Y, 506, "k48-10", "k2:kart:K1PE:toplam", 30000, 60000), (E, 0, "k48-10", "k2:kart:K1PE:toplam", 30000, 60000)]
kotu = 0
f = farklar(Y, 0); kotu += bool(f); print("yeni kâhin, mutantsız: %d senaryo, %d fark" % (len(S), sum(map(len, f.values()))))
for M, mut, sen, k, elle, kirmizi in BEKLENEN:
    f = farklar(M, mut); g = f.get(sen, {}).get(k); ok = g == (elle, kirmizi); kotu += not ok
    print("%s %s: %s %s elle %s, kırmızıda %s (beklenen %s) — %s" % ("eski kâhin" if M is E else "mutant", mut, sen, k, elle, g and g[1], kirmizi, "BEKLENEN NEDENLE KIRMIZI" if ok else "OLMADI"))
    print("    kırmızı senaryolar: " + ", ".join("%s %d" % (a, len(b)) for a, b in f.items()))
n = len(BEKLENEN) + 1; print("# olmayan %d" % kotu); print("%d/%d denetim geçti" % (n - kotu, n)); sys.exit(1 if kotu else 0)
