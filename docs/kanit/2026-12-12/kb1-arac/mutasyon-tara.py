"""KB-1 (cari kâhini bakım 41) — tam mutasyon taraması, PARÇALI (≤ 30 dk / parça): bütün elle senaryolar × kural kipleri + rastgele c5c / m28 (tohum 1 × 120) ve k40 (tohum 1 × 60).
Kullanım: python3 -I -B mutasyon-tara.py <kâhin klasörü> parca <n> <toplam>  > parca-n.json
          python3 -I -B mutasyon-tara.py <kâhin klasörü> birlestir parca-1.json … parca-N.json
Bir mutant, herhangi bir parçadaki herhangi bir dosyada (ilk kip) çıktıyı tabandan farklılaştırırsa (ya da modeli çökertirse) YAKALANDI; hiçbir parçada yakalanmayan YAŞAYAN. Kâhinin kendi aracı."""
import json, os, subprocess, sys, glob, tempfile

K = sys.argv[1]
KIP = {"destekofis-cari/3": ["2.5.0", "2.4.9"], "destekofis-cari/2": ["2.4.6", "2.4.5"], "destekofis-cari/1": ["2.4.4"]}

def liste():
    L = []
    for p in sorted(glob.glob(os.path.join(K, "senaryolar", "*.json"))):
        with open(p, encoding="utf-8") as f:
            dil = json.load(f).get("dil")
        L.append({"dosya": p, "kipler": KIP.get(dil, ["2.5.0"])})
    tmp = os.environ.get("TMPDIR", tempfile.gettempdir())
    for tur, n in (("c5c", 120), ("m28", 120), ("k40", 60)):
        q = os.path.join(tmp, "kb1-mut-rastgele-%s-t1.json" % tur)
        r = subprocess.run([sys.executable, "-I", os.path.join(K, "uretici.py"), "--tur", tur, "--tohum", "1", "--islem", str(n)], capture_output=True, check=True)
        with open(q, "wb") as f:
            f.write(r.stdout)
        L.append({"dosya": q, "kipler": ["2.5.0"]})
    return L

if sys.argv[2] == "parca":
    n, top = int(sys.argv[3]), int(sys.argv[4])
    L = liste()
    parca = [x for i, x in enumerate(L) if i % top == n - 1]
    q = os.path.join(os.environ.get("TMPDIR", tempfile.gettempdir()), "kb1-mut-liste-%d.json" % n)
    with open(q, "w", encoding="utf-8") as f:
        json.dump(parca, f)
    r = subprocess.run([sys.executable, "-I", "-B", os.path.join(K, "model.py"), "x", "--mutasyon-tara", q], capture_output=True, check=True)
    out = json.loads(r.stdout)
    json.dump({"parca": n, "toplam": top, "dosya_sayisi": len(parca), "sonuc": out}, sys.stdout, ensure_ascii=False)
    sys.stdout.write("\n")
    print("parça %d/%d: %d dosya, %d mutant, bu parçada yakalanan %d" % (n, top, len(parca), len(out), sum(1 for v in out.values() if v["yakalayan"])), file=sys.stderr)
elif sys.argv[2] == "birlestir":
    parcalar = [json.load(open(p, encoding="utf-8")) for p in sys.argv[3:]]
    top = {x["toplam"] for x in parcalar}
    nler = sorted(x["parca"] for x in parcalar)
    assert len(top) == 1 and nler == list(range(1, top.pop() + 1)), "eksik / yarım parça — sonuç BELİRSİZ (ders 2)"
    mut = {}
    for x in parcalar:
        for k, v in x["sonuc"].items():
            m = mut.setdefault(k, {"ad": v["ad"], "yakalayan": []})
            m["yakalayan"] += v["yakalayan"]
    yasayan = sorted((int(k) for k, v in mut.items() if not v["yakalayan"]))
    print("TAM MUTASYON: %d mutant, %d yakalandı, %d YAŞAYAN%s" % (len(mut), len(mut) - len(yasayan), len(yasayan), (": " + ", ".join("%d (%s)" % (k, mut[str(k)]["ad"][:90]) for k in yasayan)) if yasayan else ""))
    sys.exit(0 if not yasayan else 1)
