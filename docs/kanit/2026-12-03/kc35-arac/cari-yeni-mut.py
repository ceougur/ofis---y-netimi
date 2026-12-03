"""kc35: cari kâhininin bakım 35 mutantlarını (426–447) bakım 35'in elle tablolarında AYRI koşar; her mutant için kırmızı tablo sayısı ve ilk farklar (beklenen neden okunur).
python3 -I cari-yeni-mut.py <cari klasörü> [ilk son]  — çıkış 1: yakalanmayan mutant var."""
import json
import os
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor

D = sys.argv[1]
ilk, son = (int(sys.argv[2]), int(sys.argv[3])) if len(sys.argv) > 3 else (426, 447)
MODEL = os.path.join(D, "model.py")
ADLAR = ["d17", "d18", "d22", "d23", "d26", "d33", "d71", "d72", "d76", "d77", "d78", "d79", "d80", "gp01", "gp02", "gp03"]
sd = os.path.join(D, "senaryolar")
SEN = sorted(os.path.join(sd, f) for f in os.listdir(sd) if f.endswith(".json") and f.split("-")[0] in ADLAR)
MUT = json.loads(subprocess.run([sys.executable, "-I", MODEL, "x", "--mutasyonlar"], capture_output=True, text=True, check=True).stdout)


def fark(p, n):
    sen = json.load(open(p, encoding="utf-8"))
    r = subprocess.run([sys.executable, "-I", MODEL, p, "--mutasyon", str(n)], capture_output=True, text=True)
    if r.returncode:
        return ["ÇÖKTÜ " + (r.stderr.strip().splitlines() or [""])[-1][:200]]
    d = json.loads(r.stdout)
    den = {k: v["b"] for k, v in d["denetimler"].items()}
    out = []
    for k, b in (sen.get("elleBeklenen") or {}).items():
        if den.get(k, "ANAHTAR YOK") != b:
            out.append("%s: elle %s ≠ %s" % (k, json.dumps(b, ensure_ascii=False), json.dumps(den.get(k, "ANAHTAR YOK"), ensure_ascii=False)))
    for k in sen.get("elleYok") or []:
        if k in den:
            out.append("YOK olmalı %s = %s" % (k, json.dumps(den[k], ensure_ascii=False)))
    for x in sen.get("elleBelirsiz") or []:
        x = x if isinstance(x, list) else [x]
        if not any(all(y in b for y in x) for b in d["belirsiz"]):
            out.append("BELİRSİZ yok %s" % x)
    return out


isler = [(n, p) for n in range(ilk, son + 1) for p in SEN]
with ThreadPoolExecutor(int(os.environ.get("PARALEL", "3"))) as ex:
    sonuc = dict(zip(isler, ex.map(lambda x: fark(x[1], x[0]), isler)))
yakalanmayan = []
for n in range(ilk, son + 1):
    kir = [(os.path.basename(p).split("-")[0], f) for p in SEN for f in [sonuc[(n, p)]] if f]
    print("mutasyon %d (%s): %s" % (n, MUT[str(n)], ("YAKALANDI — %d tablo: %s" % (len(kir), ", ".join(a for a, _ in kir))) if kir else "YAKALANMADI"))
    for a, f in kir[:3]:
        for x in f[:2]:
            print("    %s %s" % (a, x[:300]))
    if not kir:
        yakalanmayan.append(n)
print("# tests %d" % (son - ilk + 1))
print("# pass %d" % (son - ilk + 1 - len(yakalanmayan)))
print("# fail %d" % len(yakalanmayan))
sys.exit(1 if yakalanmayan else 0)
