"""kc35: kâhin çıktısını kısaca gösterir (python3 -I goster.py <model.py> <senaryo> [süzgeç...])."""
import json
import subprocess
import sys

r = subprocess.run([sys.executable, "-I", sys.argv[1], sys.argv[2]] + [x for x in sys.argv[3:] if x.startswith("--")], capture_output=True, text=True)
if r.returncode:
    print(r.stderr[-3000:])
    sys.exit(r.returncode)
d = json.loads(r.stdout)
suz = [x for x in sys.argv[3:] if not x.startswith("--")]
for k, v in d["denetimler"].items():
    if not suz or any(s in k for s in suz):
        print(k, json.dumps(v["b"], ensure_ascii=False), v["e"])
for b in d["belirsiz"]:
    print("BELİRSİZ:", b[:400])
