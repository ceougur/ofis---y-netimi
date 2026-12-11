"""(ANA OTURUM KOPYASI — D4a2345 AKIŞ; yollar sınama ağacına çevrildi) D4a TUR 5 — mutasyon: her düzeltilen kural için mutant; AYRI kopyada (/dev/shm/d4a5-mut/kopya), iki TZ.
Kullanım: python3 -I mutasyon.py <TZ> [mutant kimlikleri...]  — çıktı: <scratchpad>/d4a5/cikti/mutasyon-<TZ>.json
Kopya bu turun ucundan (worktree) bir kez kurulur; her mutant tek dosyayı değiştirir, testler koşar, dosya geri yazılır."""
import json, os, re, shutil, subprocess, sys, time

W = "/dev/shm/sa-d4a2345"
S = "/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad"
K = "/dev/shm/d4a5-ana-mut/kopya"
TZ = sys.argv[1]
ONLY = set(sys.argv[2:])
T_ATAN = "test/devir-d4a5-atanmamis.test.mjs"
T_SUP = "test/devir-d4a5-supheli.test.mjs"
T_EVR = "test/devir-d4a5-evrak.test.mjs"
T_TAK = "test/devir-d4b2-takas.test.mjs"
T_DON = "test/devir-d4a5-donem-sonucu.test.mjs"

M = [
    ("M01", "2a açılış yazılmaz", "server/lib/devir/apply.mjs", "        if (loose.length) {", "        if (false && loose.length) {", [T_ATAN]),
    ("M02", "2a takas reddi geri", "server/routes/devir.mjs", 'row.atanmamis && row.minor && !((row.hesap === "102" && row.alt === "102.00") || (row.hesap === "108" && row.alt === "108.00"))', "row.atanmamis && row.minor", [T_ATAN, T_TAK]),
    ("M03", "2b açık tutar devirden okunmaz", "server/lib/doubtful-gl.mjs", "const remaining = open === null ? record.amountMinor : open;", "const remaining = record.amountMinor;", [T_SUP]),
    ("M04", "2b Al ≤K tarihinde", "server/lib/doubtful-gl.mjs", "const takeDateOf = record => (devirOpenOf(record) === null ? record.date : record.devirDate);", "const takeDateOf = record => record.date;", [T_SUP]),
    ("M05", "2b devir alacağı tahsilat sayılır (JS)", "server/lib/doubtful-gl.mjs", "credit.skip || isDevirCredit(credit))", "credit.skip)", [T_SUP]),
    ("M06a", "2b ≤K karşılık ayırıcıda sayılır", "server/lib/doubtful-gl.mjs", "aşağıda).\n    if (devirOpenOf(record) !== null && item.date < record.devirDate) continue;\n", "aşağıda).\n", [T_SUP]),
    ("M06b", "2b ≤K karşılık maddesi yevmiyede üretilir", "server/lib/doubtful-gl.mjs", "    if (!record || !(item.amountMinor > 0)) continue;\n    if (devirOpenOf(record) !== null && item.date < record.devirDate) continue;\n", "    if (!record || !(item.amountMinor > 0)) continue;\n", [T_SUP]),
    ("M07", "2b karşılık açılışı yazılmaz", "server/lib/doubtful-gl.mjs", "if (minor > 0) entries.push({ ...seqOf(record), id: `doubtful-provision:devir:", "if (false) entries.push({ ...seqOf(record), id: `doubtful-provision:devir:", [T_SUP]),
    ("M08", "2b devir alacağı tahsilat sayılır (SQL)", "server/lib/bank/doubtful.mjs", " AND substr(e.id, 1, 6) <> 'devir-'", "", [T_SUP]),
    ("M09", "2b ≤K başlık denetimi arşive bırakılmaz", "server/lib/bank/doubtful.mjs", "const archived = row.devirDate && row.date < row.devirDate;", "const archived = false;", [T_SUP]),
    ("M10", "2b cari şüpheli satırı yazılmaz", "server/lib/devir/apply.mjs", "    if (row.kalanMinor > 0 && row.cari) {", "    if (false) {", [T_SUP]),
    ("M11", "2b 519 beklenene karşılık parçası girmez", "server/lib/ledger-opening.mjs", " + parts.devirCheques + (parts.doubtful || 0) + ", " + parts.devirCheques + ", [T_SUP]),
    ("M12", "3 kalan evrağın fatura bağı plana girmez", "server/lib/devir/plan-reader.mjs", "if (row.date > K || keptCheques.has(row.id)) add(", "if (row.date > K) add(", [T_EVR]),
    ("M13", "3 Mutabakat devir kalemini tanımaz", "server/lib/integrity.mjs", " AND d.id IS NULL LIMIT 5`,", " LIMIT 5`,", [T_EVR]),
    ("M14", "3 kart arşiv künyesini okumaz", "server/routes/cheques.mjs", "    if (cheque.invoiceNumber) return null;", "    return null;", [T_EVR]),
    ("M15", "3 devir kalemine yönelen evrak bağına başvuru yazılmaz", "server/lib/devir/apply.mjs", 'if (link.tur !== "acik-kalem" || link.tablo === "cheques") archiveRefs', 'if (link.tur !== "acik-kalem") archiveRefs', [T_EVR]),
    ("M16", "4 tahsildeki evrak taşınmaz", "server/lib/devir/apply.mjs", "    if (moved.length) {", "    if (false) {", [T_EVR]),
    ("M17", "S-DKDV-1 denetim eşleştirmeyi saymaz", "server/lib/devir/apply.mjs", "const want = -result + openingMatchResultOf(arsiv.store, K);", "const want = -result;", [T_DON]),
    ("M18", "S-DKDV-1 ters kaydı saymaz", "server/lib/devir/apply.mjs", "AND (v.type = 'opening-match' OR (v.type = 'reversal' AND v.reversal_of IN (SELECT id FROM ledger_vouchers WHERE type = 'opening-match')))", "AND v.type = 'opening-match'", [T_DON]),
    ("M19", "S-DKDV-1 her 590 / 591 satırını sayar (kapanış dahil)", "server/lib/devir/apply.mjs", "AND (v.type = 'opening-match' OR (v.type = 'reversal' AND v.reversal_of IN (SELECT id FROM ledger_vouchers WHERE type = 'opening-match')))", "", [T_DON]),
]

def sh(cmd, **kw):
    return subprocess.run(cmd, check=True, **kw)

if not os.path.isdir(K):
    os.makedirs(K)
    for part in ["server", "client", "test", "tools", "package.json", "package-lock.json"]:
        src = os.path.join(W, part)
        if os.path.isdir(src):
            shutil.copytree(src, os.path.join(K, part), symlinks=True)
        else:
            shutil.copy2(src, os.path.join(K, part))
    os.symlink("/home/user/ofis---y-netimi/node_modules", os.path.join(K, "node_modules"))

def counts(out):
    r = {}
    for key in ["tests", "pass", "fail", "cancelled"]:
        m = re.search(r"^# %s (\d+)" % key, out, re.M)
        r[key] = int(m.group(1)) if m else None
    return r

env = dict(os.environ, TZ=TZ, HUKUK_LICENSE_URL="http://127.0.0.1:9")
results = []
for mid, ad, path, old, new, tests in M:
    if ONLY and mid not in ONLY:
        continue
    full = os.path.join(K, path)
    orig = open(full, encoding="utf-8").read()
    n = orig.count(old)
    if n != 1:
        results.append({"mutant": mid, "ad": ad, "hata": f"eşleşme {n}"})
        print(mid, "EŞLEŞME", n, flush=True)
        continue
    open(full, "w", encoding="utf-8").write(orig.replace(old, new))
    t0 = time.time()
    try:
        p = subprocess.run(["timeout", "-k", "5", "600", "node", "--test", "--test-concurrency=1", *tests], cwd=K, env=env, capture_output=True, text=True)
        out = p.stdout + p.stderr
    finally:
        open(full, "w", encoding="utf-8").write(orig)
    c = counts(out)
    fails = re.findall(r"^not ok \d+ - (.*)$", out, re.M)
    sub_fails = re.findall(r"^\s+not ok \d+ - (.*)$", out, re.M)
    killed = (p.returncode != 0) and (c.get("fail") or 0) > 0
    results.append({"mutant": mid, "ad": ad, "dosya": path, "testler": tests, "cikis": p.returncode, **c, "olduruldu": killed, "kirmizi": sub_fails[:6], "sn": round(time.time() - t0, 1)})
    print(mid, "ÖLDÜ" if killed else "YAŞADI", c, p.returncode, flush=True)
json.dump({"tz": TZ, "sonuc": results}, open(f"{S}/k252-d4a2345/kanit/d4a5-mut-{TZ.replace('/', '-')}.json", "w"), ensure_ascii=False, indent=1)
