"""gp03'ün GÖ'süz kopyasında kâhinin k0 / k1 / k2 projeksiyon anahtarları ve belirsiz listesi.
kullanım: python3 -I go-suz-tek.py <kök> <senaryo adı> <desen>"""
import json, subprocess, sys, os, tempfile
kok, ad, desen = sys.argv[1:4]
s = json.load(open(os.path.join(kok, "test/bagimsiz/cari/senaryolar", ad + ".json")))
go = set()
kalan = []
for a in s["adimlar"]:
    g = (a.get("islem") == "odeme" and a.get("gider") is True) or a.get("islem") in ("odeme_duzenle", "karsiligini_yaz") or (
        a.get("islem") in ("hareket_sil", "hareket_duzenle", "hareket_geri_yukle") and (str(a.get("hareket", "")).endswith(":k") or str(a.get("hareket")) in go))
    if g:
        go.add(str(a.get("id")))
    else:
        kalan.append(a)
fd, yol = tempfile.mkstemp(suffix=".json", dir=os.environ.get("TMPDIR", "/dev/shm"))
with os.fdopen(fd, "w") as f:
    json.dump(dict(s, adimlar=kalan), f, ensure_ascii=False)
for etiket, dosya in (("GÖ'süz", yol), ("asıl", os.path.join(kok, "test/bagimsiz/cari/senaryolar", ad + ".json"))):
    d = json.loads(subprocess.run(["python3", "-I", os.path.join(kok, "test/bagimsiz/cari/model.py"), dosya, "--mutasyon", "0", "--kural", "2.5.0"], capture_output=True, text=True).stdout)
    print("==", etiket, "GÖ adımları", sorted(go))
    for k, v in sorted(d["denetimler"].items()):
        if desen in k:
            print(" ", k, json.dumps(v.get("b"), ensure_ascii=False)[:120], "|", v.get("k", "")[:90])
    print("  belirsiz:", json.dumps(d.get("belirsiz"), ensure_ascii=False)[:900])
os.unlink(yol)
