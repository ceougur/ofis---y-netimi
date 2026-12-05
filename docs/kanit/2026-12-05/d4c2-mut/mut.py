# D4c TUR 2 — mutasyon koşusu (ayrı kopyada). Çağrı: python3 -I mut.py <kopya kökü> <TZ> <çıktı klasörü> [mutant adları...]
# Her mutant: tek metin değişikliği (dosyada TAM BİR kez geçmeli), ilgili testler koşulur, dosya özgün içeriğe döndürülür.
import json, os, subprocess, sys, time

ROOT, TZV, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
ONLY = set(sys.argv[4:])
TZE = TZV.replace("/", "-")
Y = "test/devir-d4c2-yenile.test.mjs"
MUTANTS = [
    ("Y1-cakismada-durmaz", "server/lib/devir/renew.mjs", "if (conflicts.length) throw stop(", "if (false && conflicts.length) throw stop(", [Y]),
    ("Y2-kural-farkinda-durmaz", "server/routes/devir.mjs", "if ((entry.ledgerRule || LEDGER_RULE_VERSION) !== LEDGER_RULE_VERSION) throw", "if (false) throw", [Y]),
    ("Y2b-ilk-devir-kurali-yazmaz", "server/routes/devir.mjs", 'backup: entry.yedek || "", ledgerRule: LEDGER_RULE_VERSION };', 'backup: entry.yedek || "" };', [Y]),
    ("Y3-eski-calisma-kimligi", "server/routes/devir.mjs", "    const runId = newRunId(year);\n    const job = {\n      id: newRenewId(year)", "    const runId = entry.runId;\n    const job = {\n      id: newRenewId(year)", [Y]),
    ("Y4-geri-al-yenile-yedegi", "server/routes/devir.mjs", "renewedAt: at, renewedBy: job.adminName, ledgerRule: LEDGER_RULE_VERSION,", "renewedAt: at, renewedBy: job.adminName, backup: job.yedek, ledgerRule: LEDGER_RULE_VERSION,", [Y]),
    ("Y4b-geri-al-son-calisma", "server/lib/devir/undo.mjs", "item.runId === chain[0])", "item.runId === chain[chain.length - 1])", [Y]),
    ("Y5-iki-kilit", "server/routes/devir.mjs", "    renews.set(job.id, job);\n    devirIsi = job;", "    renews.set(job.id, job);\n    devirIsi = null;", [Y]),
    ("Y6-ikinci-onay-yok", "server/routes/devir.mjs", "if (needsSecondConfirm(today, year) && body.ikinciOnay !== true)", "if (false && needsSecondConfirm(today, year) && body.ikinciOnay !== true)", [Y]),
    ("D1-yazma-bayragi-acik", "server/app.mjs", 'if (archiveGate && req.method === "GET") archiveFlagsOff(res);', 'if (false && archiveGate && req.method === "GET") archiveFlagsOff(res);', ["test/devir-d4c2-d5-girdileri.test.mjs"]),
    ("D2-secicide-kalem-yok", "server/routes/invoices.mjs", "!offset ? devirItemsOf(query.account, query.side) : [];", "!offset ? [] : [];", ["test/devir-d4c2-d5-girdileri.test.mjs"]),
    ("B1-bag-bosalir", "server/routes/accounts.mjs", "if (keep && invoiceId === keep && item && item.accountId === accountId) return item.id;", 'if (keep && invoiceId === keep && item && item.accountId === accountId) return "";', ["test/devir-d4c2-b1-bag.test.mjs"]),
    ("G-silinen-sayilmaz", "server/lib/devir/undo.mjs", "silinen = Number(db.prepare(`SELECT COUNT(*) AS n FROM y.${t} b WHERE NOT EXISTS", "silinen = 0 * Number(db.prepare(`SELECT COUNT(*) AS n FROM y.${t} b WHERE NOT EXISTS", ["test/devir-d4c2-geri-al-sayim.test.mjs"]),
]

os.makedirs(OUT, exist_ok=True)
env = dict(os.environ, TZ=TZV, TMPDIR="/dev/shm/d4c2-tmp", HUKUK_LICENSE_URL="http://127.0.0.1:9")
results = []
for name, rel, old, new, tests in MUTANTS:
    if ONLY and name not in ONLY:
        continue
    path = os.path.join(ROOT, rel)
    original = open(path, encoding="utf-8").read()
    count = original.count(old)
    if count != 1:
        results.append({"mutant": name, "durum": f"UYGULANAMADI (metin {count} kez)"})
        print(name, "UYGULANAMADI", count, flush=True)
        continue
    open(path, "w", encoding="utf-8").write(original.replace(old, new))
    t0 = time.time()
    try:
        proc = subprocess.run(["timeout", "900", "node", "--test", "--test-concurrency=1", *tests], cwd=ROOT, env=env, capture_output=True, text=True)
        code, text = proc.returncode, proc.stdout + proc.stderr
    finally:
        open(path, "w", encoding="utf-8").write(original)
    log = os.path.join(OUT, f"mut-{name}-{TZE}.txt")
    open(log, "w", encoding="utf-8").write(text)
    counts = {}
    for line in text.splitlines():
        parts = line.strip().split()
        if len(parts) == 3 and parts[0] == "#" and parts[1] in ("tests", "pass", "fail", "cancelled", "skipped", "todo"):
            counts[parts[1]] = int(parts[2])
    failing = [line.strip()[len("not ok "):][:200] for line in text.splitlines() if line.strip().startswith("not ok ")]
    killed = code != 0 and counts.get("fail", 0) > 0
    row = {"mutant": name, "dosya": rel, "testler": tests, "cikis": code, "sayilar": counts, "durum": "ÖLDÜ" if killed else ("YAŞADI" if code == 0 else "BELİRSİZ"), "kirmizi": failing[:8], "sn": round(time.time() - t0)}
    results.append(row)
    print(json.dumps(row, ensure_ascii=False), flush=True)
json.dump(results, open(os.path.join(OUT, f"mutasyon-{TZE}.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
