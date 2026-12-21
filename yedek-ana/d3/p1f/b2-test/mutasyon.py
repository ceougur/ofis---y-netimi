# P1f B2 mutasyon koşusu (ana oturum): her mutasyon tek tek uygulanır, dar test kümesi koşulur, dosya geri yüklenir.
# Kullanım: python3 -I mutasyon.py <mutasyon ağacı> <çıktı klasörü>
import json, os, subprocess, sys

W, OUT = sys.argv[1], sys.argv[2]
INV = "server/routes/invoices.mjs"
HR = "server/lib/held-replay.mjs"
TESTS = ["test/p1f-iade-kayit-bagsiz-253.test.mjs", "test/p1-iade-kesim-kaydi-253.test.mjs", "test/p1-goc68-253.test.mjs"]
MUT = [
    ("M1-kart-tahsilati-yok", INV, "const { list } = heldTakes({ order, priors, collections, share, onNegative: \"back\" });", "const { list } = heldTakes({ order, priors, collections: [], share, onNegative: \"back\" });"),
    ("M2-onceki-kayit-yok", INV, "const { list } = heldTakes({ order, priors, collections, share, onNegative: \"back\" });", "const { list } = heldTakes({ order, priors: [], collections, share, onNegative: \"back\" });"),
    ("M3-pay-tek-adet", INV, "const { list } = heldTakes({ order, priors, collections, share, onNegative: \"back\" });", "const { list } = heldTakes({ order, priors, collections, share: Math.min(share, 30000), onNegative: \"back\" });"),
    ("M4-kilit-suzgeci-yok", INV, "priors = others.filter(row => underLock(bond, day, String(row.date || \"\"))).map(row => heldOf(row.j, planId));", "priors = others.map(row => heldOf(row.j, planId));"),
    ("M5-kendi-kesimi-suzgeci-yok", INV, "lockAwareOf(row.j) && !ownCutsOf(row.j, planId) && heldOf(row.j, planId)", "lockAwareOf(row.j) && heldOf(row.j, planId)"),
    ("M6-taksite-bagli-once-kendine-yok", HR, "const own = itemId && left.has(itemId) ? Math.min(left.get(itemId), amount) : 0;", "const own = 0;"),
    ("M7-cikis-dusulmez", HR, "    if (entry?.kind === \"out\") {\n      pool -= amount;\n      continue;\n    }", "    if (entry?.kind === \"out\") {\n      continue;\n    }"),
    ("M8-eksik-pay-yok", HR, "  spend(pool);\n  spend(missing);", "  spend(pool);"),
    ("M9-geri-acma-yok", HR, "      left.set(item.id, left.get(item.id) + back);", "      left.set(item.id, left.get(item.id));"),
    ("M10-once-kayit-sonra-tahsilat-ters", HR, "  let pool = 0;\n  const byCollection = new Map();", "  let pool = 0;\n  const byCollection = new Map();\n  for (const item of order) left.set(item.id, item.amount);"),
]
env = dict(os.environ, HUKUK_LICENSE_URL="http://127.0.0.1:9", TZ="Europe/Istanbul")
res = []
for name, rel, old, new in MUT:
    path = os.path.join(W, rel)
    src = open(path, encoding="utf-8").read()
    if src.count(old) != 1:
        res.append({"mutasyon": name, "durum": f"UYGULANAMADI ({src.count(old)} eşleşme)"})
        continue
    open(path, "w", encoding="utf-8").write(src.replace(old, new))
    try:
        log = os.path.join(OUT, f"{name}.txt")
        with open(log, "w", encoding="utf-8") as fh:
            code = subprocess.run(["timeout", "1800", "bash", "/root/destek-ortam/yuk-kilit.sh", "node", "--test", "--test-concurrency=1", "--test-reporter=tap", *TESTS], cwd=W, env=env, stdout=fh, stderr=subprocess.STDOUT).returncode
        text = open(log, encoding="utf-8").read()
        count = {k: next((line.split()[2] for line in text.splitlines() if line.startswith(f"# {k} ")), "?") for k in ("tests", "pass", "fail", "cancelled", "skipped")}
        failed = [line.strip() for line in text.splitlines() if line.lstrip().startswith("not ok")][:8]
        res.append({"mutasyon": name, "cikis": code, **count, "durum": "OLDU" if code != 0 and count["fail"] not in ("0", "?") else "YASADI", "kirmizi": failed})
    finally:
        open(path, "w", encoding="utf-8").write(src)
    print(json.dumps(res[-1], ensure_ascii=False), flush=True)
json.dump(res, open(os.path.join(OUT, "mutasyon-ozet.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
