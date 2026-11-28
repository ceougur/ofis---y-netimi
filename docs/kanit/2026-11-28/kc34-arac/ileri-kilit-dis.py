#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Bakım 34: öz test §12 (e) İLERİ kilit değişmezinin DİŞİ — aynı denetim (kilit varken kontrolün önüne kilidi senaryonun bugününe İLERİ alan adım) yeni kâhinde ve mutant 424'te (S-T4-1-K-İ B) ile eski kâhinde
(t251-kseml — bakım 33) kaç kontrolde farklı çıkıyor. Beklenen: yeni kâhin 0 fark; mutant 424 ve eski kâhin > 0.
  python3 -I docs/kanit/2026-11-28/kc34-arac/ileri-kilit-dis.py <yeni cari klasörü> <eski cari klasörü>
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


def zincir(A):
    z = []
    for a in A:
        if a["islem"] == "donem_kilitle":
            t = a.get("tarih") or ""
            z = [] if not t else ([t] if (not z or t < z[-1]) else (z + [t] if t > z[-1] else z))
    return z


def say(M, mut, senler):
    fark = kontrol = 0
    for sen in senler:
        A = sen["adimlar"]
        for kk in ("k1", "k3"):
            ik = next((i for i, a in enumerate(A) if a.get("id") == kk), None)
            if ik is None:
                continue
            Z, D = zincir(A[:ik]), sen["bugun"]
            if not Z or D <= Z[-1] or any((a.get("tarih") or "") > D for a in A[:ik]):
                continue
            o0 = M.Model(dict(sen, adimlar=A[:ik + 1]), mut, "2.5.0").kos()["denetimler"]
            o1 = M.Model(dict(sen, adimlar=A[:ik] + [{"id": "kilitx", "islem": "donem_kilitle", "tarih": D}, dict(A[ik], id="kx")]), mut, "2.5.0").kos()["denetimler"]
            a0 = {x.split(":", 1)[1]: v["b"] for x, v in o0.items() if x.startswith(kk + ":")}
            a1 = {x.split(":", 1)[1]: v["b"] for x, v in o1.items() if x.startswith("kx:")}
            kontrol += 1
            fark += any(a0[x] != a1[x] for x in set(a0) & set(a1))
    return kontrol, fark


def main(argv):
    yeni, eski = argv[1], argv[2]
    Y, E = yukle(yeni, "k_y_ik"), yukle(eski, "k_e_ik")
    senler = []
    for ad in ("d66-c5c-m28-kilit-siniri-bag", "d71-c5c-mahsup-kilit-komsular", "d75-c5c-kilit-ileri-zincir"):
        with open(os.path.join(yeni, "senaryolar", ad + ".json"), encoding="utf-8") as f:
            senler.append(json.load(f))
    for t in (1, 2, 3, 4, 5):
        senler.append(json.loads(subprocess.run([sys.executable, "-I", os.path.join(yeni, "uretici.py"), "--tur", "m28", "--tohum", str(t), "--islem", "120"], capture_output=True, check=True).stdout))
    k0, f0 = say(Y, 0, senler)
    k4, f4 = say(Y, 424, senler)
    ke, fe = say(E, 0, [s for s in senler if s["ad"] != "d75-c5c-kilit-ileri-zincir"])
    print("yeni kâhin: %d kontrol, farklı %d · mutant 424: %d kontrol, farklı %d · eski kâhin (bakım 33; d75 hariç): %d kontrol, farklı %d" % (k0, f0, k4, f4, ke, fe))
    ok = f0 == 0 and f4 > 0 and fe > 0
    print("# tests 1")
    print("# pass %d" % ok)
    print("# fail %d" % (not ok))
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main(sys.argv))
