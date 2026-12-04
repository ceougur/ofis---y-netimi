"""kc35: rastgele c5c / m28 senaryolarını üretip kâhini koşar (çökme ve yeni adım sayısı). python3 -I rastgele-dene.py <cari klasörü> <çıktı klasörü> <tohum sayısı>"""
import json
import os
import subprocess
import sys

kl, out, n = sys.argv[1], sys.argv[2], int(sys.argv[3])
os.makedirs(out, exist_ok=True)
YENI = ("karsiligini_yaz", "tahsilat_iade", "odeme_duzenle")
kotu = 0
for tur in ("c5c", "m28"):
    for t in range(1, n + 1):
        r = subprocess.run([sys.executable, "-I", os.path.join(kl, "uretici.py"), "--tur", tur, "--tohum", str(t), "--islem", "120"], capture_output=True, text=True)
        if r.returncode:
            print("ÜRETİM HATASI", tur, t, r.stderr[-500:])
            kotu += 1
            continue
        p = os.path.join(out, "%s-%d.json" % (tur, t))
        open(p, "w", encoding="utf-8").write(r.stdout)
        sen = json.loads(r.stdout)
        say = {}
        for a in sen["adimlar"]:
            k = a["islem"] if a["islem"] in YENI else ("gider" if a.get("gider") else ("pos" if a.get("yol") == "pos" else None))
            if k:
                say[k] = say.get(k, 0) + 1
        m = subprocess.run([sys.executable, "-I", os.path.join(kl, "model.py"), p], capture_output=True, text=True)
        if m.returncode:
            print("ÇÖKTÜ", tur, t, m.stderr[-400:])
            kotu += 1
            continue
        d = json.loads(m.stdout)
        ret = sum(1 for k, v in d["denetimler"].items() if k.startswith("adim:") and k.endswith(":durum") and v["b"] == "ret")
        y35 = sum(1 for b in d["belirsiz"] if "Y35" in b or "S-KLDK-2" in b)
        print(tur, t, "yeni adım", say, "ret", ret, "Y35/S-KLDK-2 belirsiz", y35)
sys.exit(1 if kotu else 0)
