import json, sys
for f in sys.argv[1:]:
    d = json.load(open(f))
    print("==", f)
    for k in ["devir", "kirmiziDevirSonrasi", "onKosulDegisen", "kirmiziYenileOncesi", "yenile", "kirmiziYenileSonrasi", "acilisOnce", "arsivCari", "arsivKasa", "yeniKasaAcilis", "hata"]:
        if k in d:
            print(" ", k, json.dumps(d[k], ensure_ascii=False)[:700])
    if "acilisSonra" in d:
        print("  acilisSonra.cari", json.dumps(d["acilisSonra"].get("cari"), ensure_ascii=False)[:900])
        print("  acilisSonra.fis", json.dumps(d["acilisSonra"].get("fis"), ensure_ascii=False)[:900])
