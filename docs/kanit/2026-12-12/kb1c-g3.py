"""kb1c (cari kâhini bakımı 43) — G3: tabana (bakım 42, afbdac74d) göre tam fark dökümü.

Kullanım: python3 -I -B kb1c-g3.py <eski model.py> <yeni model.py> <senaryolar klasörü> <uretici.py>

Her elle senaryo (bütün dosyalar) + öz testin rastgele kümeleri (s1 1–8 × 60, ux18 1–3 × 60, m2 1–3 × 120, c5c 1–5 × 120,
m28 1–5 × 120, k40 1–20 × 60; üretici bakım 43'te DEĞİŞMEDİ, iki model aynı girdiyle koşar) × beş kip (2.4.4, 2.4.5, 2.4.6, 2.4.9, 2.5.0).
Her farkı sınıflar: DEĞER (değer ↔ değer), ÇIKAN (tabanda yok → yeni değer; SUS'tan çıkan), DÖNEN (tabanda değer → yeni yok; SUS'a dönen),
ETİKET (değer aynı, etiket / kural metni farklı — yalnız sayılır), BELİRSİZ+ / BELİRSİZ− (belirsiz satırı eklendi / kalktı), ÇÖKÜŞ (bir model çöktü).
Çıktının sonunda senaryo başına özet ve sınıf sayıları; TAP biçiminde her senaryo × kip bir satır ('ok' = fark yok, 'not ok' = fark var —
farkın beklenip beklenmediğine sürücü değil insan karar verir; bu araç yalnız döker). Çıkış kodu 0 (döküm aracı).
"""
import importlib.util
import json
import os
import subprocess
import sys

KIPLER = ("2.4.4", "2.4.5", "2.4.6", "2.4.9", "2.5.0")
RASTGELE = [("s1", t, 60) for t in range(1, 9)] + [("ux18", t, 60) for t in (1, 2, 3)] + [("m2", t, 120) for t in (1, 2, 3)] \
    + [("c5c", t, 120) for t in range(1, 6)] + [("m28", t, 120) for t in range(1, 6)] + [("k40", t, 60) for t in range(1, 21)]


def yukle_model(yol, ad):
    spec = importlib.util.spec_from_file_location(ad, yol)
    m = importlib.util.module_from_spec(spec)
    sys.modules[ad] = m
    spec.loader.exec_module(m)
    return m


def kos(M, sen, kip):
    try:
        o = M.Model(sen, 0, kip).kos()
        return o["denetimler"], list(o["belirsiz"]), None
    except SystemExit as e:
        return None, None, "GEÇERSİZ (%s)" % (e.code,)
    except BaseException as e:  # noqa: BLE001 — döküm aracı: çöküşü sınıflar
        return None, None, "ÇÖKTÜ %r" % (e,)


def main(argv):
    eski = yukle_model(argv[1], "kb1b_eski_model")
    yeni = yukle_model(argv[2], "kb1b_yeni_model")
    senaryolar = []
    for ad in sorted(os.listdir(argv[3])):
        if ad.endswith(".json"):
            with open(os.path.join(argv[3], ad), encoding="utf-8") as f:
                senaryolar.append((ad, json.load(f)))
    for tur, t, n in RASTGELE:
        r = subprocess.run([sys.executable, "-I", "-B", argv[4], "--tur", tur, "--tohum", str(t), "--islem", str(n)], capture_output=True, check=True)
        senaryolar.append(("rastgele-%s-%d" % (tur, t), json.loads(r.stdout)))
    sinif = {"DEĞER": 0, "ÇIKAN": 0, "DÖNEN": 0, "ETİKET": 0, "BELİRSİZ+": 0, "BELİRSİZ-": 0, "ÇÖKÜŞ": 0}
    farkli_senaryo = {}
    say = 0
    for ad, sen in senaryolar:
        for kip in KIPLER:
            say += 1
            de, be, he = kos(eski, sen, kip)
            dy, by, hy = kos(yeni, sen, kip)
            satir = []
            if he or hy:
                if he != hy:
                    sinif["ÇÖKÜŞ"] += 1
                    satir.append("ÇÖKÜŞ taban %s · yeni %s" % (he, hy))
            else:
                for k in sorted(set(de) | set(dy)):
                    a, b = de.get(k), dy.get(k)
                    if a is None:
                        sinif["ÇIKAN"] += 1
                        satir.append("ÇIKAN %s → %s (%s)" % (k, json.dumps(b["b"], ensure_ascii=False), b["k"][:160]))
                    elif b is None:
                        sinif["DÖNEN"] += 1
                        satir.append("DÖNEN %s %s → yok" % (k, json.dumps(a["b"], ensure_ascii=False)))
                    elif a["b"] != b["b"]:
                        sinif["DEĞER"] += 1
                        satir.append("DEĞER %s %s → %s (%s)" % (k, json.dumps(a["b"], ensure_ascii=False), json.dumps(b["b"], ensure_ascii=False), b["k"][:160]))
                    elif a != b:
                        sinif["ETİKET"] += 1
                for x in by:
                    if x not in be:
                        sinif["BELİRSİZ+"] += 1
                        satir.append("BELİRSİZ+ %s" % (x if isinstance(x, str) else json.dumps(x, ensure_ascii=False))[:260])
                for x in be:
                    if x not in by:
                        sinif["BELİRSİZ-"] += 1
                        satir.append("BELİRSİZ- %s" % (x if isinstance(x, str) else json.dumps(x, ensure_ascii=False))[:260])
            if satir:
                farkli_senaryo.setdefault(ad, []).append(kip)
                print("not ok %d - %s · %s (%d fark)" % (say, ad, kip, len(satir)))
                for x in satir:
                    print("    " + x)
            else:
                print("ok %d - %s · %s" % (say, ad, kip))
    print("# ÖZET: %d senaryo × %d kip = %d koşu; farklı senaryo %d" % (len(senaryolar), len(KIPLER), say, len(farkli_senaryo)))
    for ad, kipler in sorted(farkli_senaryo.items()):
        print("#   %s: %s" % (ad, ", ".join(kipler)))
    print("# SINIF: " + " · ".join("%s %d" % kv for kv in sinif.items()))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
