# P1f B4 (+ B1 K3) mutasyon koşusu (ana oturum): her mutasyon tek tek uygulanır, iki P1f testi koşulur, dosya geri yüklenir.
# Kullanım: python3 -I mutasyon.py <geliştirme ağacı> <çıktı klasörü>
import json, os, subprocess, sys

W, OUT = sys.argv[1], sys.argv[2]
PL = "server/routes/plans.mjs"
ACC = "server/routes/accounts.mjs"
TESTS = ["test/p1f-whatsapp-gecikmis-253.test.mjs", "test/p1f-kapali-kart-buyutme-253.test.mjs"]
MUT = [
    ("M0-mutasyonsuz", PL, None, None),
    ("MB4a-eski-kod-guncelleme-serbest", PL, '    if (row.status === "closed") {\n      const what', '    if (row.status === "closed" && op !== "update") {\n      const what'),
    ("MB4b-kapali-kartta-her-duzeltme-reddedilir", PL, 'if (previous.kind === "in" && !previous.opening && toMinor(input.amount) > toMinor(Number(previous.amount) || 0)) assertRoom(', 'if (previous.kind === "in" && !previous.opening) assertRoom('),
    ("MB4c-avans-yaz-kurali-asar", PL, '    if (row.status === "closed") {\n      const what', '    if (row.status === "closed" && !overpay) {\n      const what'),
    ("MB8-kapali-kart-sayilir", ACC, '      if (plan.status === "closed") continue;\n      const view = views?.get(plan.id);', '      const view = views?.get(plan.id);'),
]
env = dict(os.environ, HUKUK_LICENSE_URL="http://127.0.0.1:9", TZ="Europe/Istanbul")
res = []
for name, rel, old, new in MUT:
    path = os.path.join(W, rel)
    src = open(path, encoding="utf-8").read()
    if old is not None and src.count(old) != 1:
        res.append({"mutasyon": name, "durum": f"UYGULANAMADI ({src.count(old)} eşleşme)"})
        print(json.dumps(res[-1], ensure_ascii=False), flush=True)
        continue
    if old is not None:
        open(path, "w", encoding="utf-8").write(src.replace(old, new))
    try:
        log = os.path.join(OUT, f"{name}.txt")
        with open(log, "w", encoding="utf-8") as fh:
            code = subprocess.run(["timeout", "1800", "bash", "/root/destek-ortam/yuk-kilit.sh", "node", "--test", "--test-concurrency=1", "--test-reporter=tap", *TESTS], cwd=W, env=env, stdout=fh, stderr=subprocess.STDOUT).returncode
        text = open(log, encoding="utf-8").read()
        count = {k: next((line.split()[2] for line in text.splitlines() if line.startswith(f"# {k} ")), "?") for k in ("tests", "pass", "fail", "cancelled", "skipped")}
        failed = [line.strip()[:150] for line in text.splitlines() if line.lstrip().startswith("not ok")][:8]
        if old is None:
            durum = "TEMEL YEŞİL" if code == 0 and count["fail"] == "0" else "TEMEL KIRMIZI"
        else:
            durum = "OLDU" if code != 0 and count["fail"] not in ("0", "?") else "YASADI"
        res.append({"mutasyon": name, "cikis": code, **count, "durum": durum, "kirmizi": failed})
    finally:
        open(path, "w", encoding="utf-8").write(src)
    print(json.dumps(res[-1], ensure_ascii=False), flush=True)
json.dump(res, open(os.path.join(OUT, "mutasyon-ozet.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
