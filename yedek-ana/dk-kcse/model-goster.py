import json, subprocess, sys
# kullanım: python3 -I model-goster.py <kök> <senaryo.json> [desen...]
kok, sen = sys.argv[1], sys.argv[2]
desen = sys.argv[3:]
out = subprocess.run(["python3", "-I", kok + "/test/bagimsiz/cari/model.py", sen, "--mutasyon", "0", "--kural", "2.5.0"], capture_output=True, text=True)
if out.returncode:
    print("model hata", out.stderr[-2000:]); sys.exit(1)
d = json.loads(out.stdout)
print("anahtarlar:", list(d.keys())[:12])
b = d.get("beklenen", d)
for k, v in (b.items() if isinstance(b, dict) else []):
    if not desen or any(x in k for x in desen):
        print(k, json.dumps(v, ensure_ascii=False)[:160])
for k in d:
    if k != "beklenen" and k not in ("program",):
        print("[%s]" % k, json.dumps(d[k], ensure_ascii=False)[:600])
