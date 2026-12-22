"""KB-1 (cari kâhini bakım 41) — G3: bakım 40 kâhini (t253-taban kopyası) ↔ bakım 41 kâhini, bütün elle senaryolar × kural kipleri + rastgele üreticilerin tohum 1'i (girdi ESKİ üreticiden — iki kâhine aynı, eski dilde çalışan girdi; bakım 41'in yeni dil adımları elle senaryolarda).
Kullanım: python3 -I -B g3.py <eski kâhin klasörü> <yeni kâhin klasörü> > g3.json   (kâhinin kendi aracı; program değeri taşımaz)"""
import importlib.util, json, os, subprocess, sys, glob

def yukle_model(klasor, ad):
    sp = importlib.util.spec_from_file_location(ad, os.path.join(klasor, "model.py"))
    m = importlib.util.module_from_spec(sp); sp.loader.exec_module(m); return m

ESKI, YENI = sys.argv[1], sys.argv[2]
ME, MY = yukle_model(ESKI, "kahin_eski"), yukle_model(YENI, "kahin_yeni")
KIPLER = ["2.5.0", "2.4.9", "2.4.6", "2.4.5", "2.4.4"]

def kos(M, sen, kip):
    try:
        r = M.Model(sen, 0, kip).kos()
        return {"d": {k: v["b"] for k, v in r["denetimler"].items()}, "bel": r["belirsiz"]}
    except BaseException as e:  # noqa: BLE001
        return {"hata": repr(e)[:160]}

senaryolar = []
for p in sorted(glob.glob(os.path.join(YENI, "senaryolar", "*.json"))):
    with open(p, encoding="utf-8") as f:
        senaryolar.append((os.path.basename(p), json.load(f)))
for tur, n in (("c5c", 120), ("m28", 120), ("k40", 60), ("s1", 60), ("m2", 120)):
    r = subprocess.run([sys.executable, "-I", os.path.join(ESKI, "uretici.py"), "--tur", tur, "--tohum", "1", "--islem", str(n)], capture_output=True, check=True)
    senaryolar.append(("rastgele-%s-t1" % tur, json.loads(r.stdout)))
out = {"ozet": {}, "fark": []}
aynı = farkli = 0
for ad, sen in senaryolar:
    for kip in KIPLER:
        a, b = kos(ME, sen, kip), kos(MY, sen, kip)
        if a == b:
            aynı += 1; continue
        farkli += 1
        if "hata" in a or "hata" in b:
            out["fark"].append({"senaryo": ad, "kip": kip, "eski_hata": a.get("hata"), "yeni_hata": b.get("hata")}); continue
        ka, kb = a["d"], b["d"]
        ana = sorted(set(ka) | set(kb))
        deg = [[k, ka.get(k, "YOK"), kb.get(k, "YOK")] for k in ana if ka.get(k, "YOK") != kb.get(k, "YOK")]
        bel_e = sorted(set(a["bel"]) - set(b["bel"])); bel_y = sorted(set(b["bel"]) - set(a["bel"]))
        out["fark"].append({"senaryo": ad, "kip": kip, "anahtar": deg, "belirsiz_kalkan": [x[:240] for x in bel_e], "belirsiz_yeni": [x[:240] for x in bel_y]})
out["ozet"] = {"senaryo": len(senaryolar), "kip": len(KIPLER), "ayni": aynı, "farkli": farkli}
json.dump(out, sys.stdout, ensure_ascii=False, indent=1)
