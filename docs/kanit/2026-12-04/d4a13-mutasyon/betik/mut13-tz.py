# D4a TUR 13 — kanıt 8 mutasyon. Her mutant: kopyada (/dev/shm/d4a13-mut) dosyayı değiştir → ilgili testleri koş (UTC, yuk-kilit) → geri al. Sonuç: tablo (öldü = en az bir test kırmızı).
# Kullanım: python3 -I mut13.py
import json, os, re, subprocess, sys
M = "/dev/shm/d4a13-mut"
W = "/home/user/ofis---y-netimi/.claude/worktrees/agent-a507ce995fd66ff2e"
SP = "/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad"
TZV = sys.argv[1] if len(sys.argv) > 1 else "UTC"
OUT = W + "/docs/kanit/2026-12-04/d4a13-mutasyon/" + TZV.replace("/", "-")
os.makedirs(OUT, exist_ok=True)
O1 = ["test/devir-d4a13-o1.test.mjs"]
O2 = ["test/devir-d4a13-o2.test.mjs", "test/devir-d4a13-sifirla-kapsam.test.mjs", "test/devir-d4a4-kilit-istisna.test.mjs"]
MUTANTS = [
    ("M1", "O1 ayrımsız (bütün kartlar yeni kural = taban)", "server/lib/accounts.mjs", " && Number(plan.pinnedOld) !== 1;", ";", O1),
    ("M2", "O1 bütün kartlar eski kural (Excel'de ödenmiş hep kendi gününde)", "server/lib/accounts.mjs", " && opened < String(entry.date || \"\") && Number(plan.pinnedOld) !== 1;", " && opened < String(entry.date || \"\") && false;", O1),
    ("M3", "O1 ledgerPlansByAccount işaretlemez (Cari Mizanı / ekstre yolu)", "server/lib/account-lines.mjs", "FIRST:...(pinned.has(plan.id) ? { pinnedOld: 1 } : {})", "", O1),
    ("M4", "O1 ledgerPlansOf işaretlemez (şüpheli alacak yolu)", "server/lib/account-lines.mjs", "SECOND:...(pinned.has(plan.id) ? { pinnedOld: 1 } : {})", "", O1),
    ("M5", "O1 cari kartı (routes/plans forAccount) işaretlemez", "server/routes/plans.mjs", "...(pinned.has(plan.id) ? { pinnedOld: 1 } : {})", "", O1),
    ("M6", "O2 payment_openings sıfırlama listesinde yok", "server/app.mjs", "\"payment_openings\", \"vat_invoice_openings\"];", "\"vat_invoice_openings\"];", O2),
    ("M7", "O2 vat_invoice_openings sıfırlama listesinde yok", "server/app.mjs", "\"payment_openings\", \"vat_invoice_openings\"];", "\"payment_openings\"];", O2),
]
rows = []
for code, name, rel, old, new, tests in MUTANTS:
    path = os.path.join(M, rel)
    src = open(path, encoding="utf-8").read()
    which = None
    if old.startswith("FIRST:") or old.startswith("SECOND:"):
        which, old = old.split(":", 1)
    n = src.count(old)
    if which:
        assert n == 2, (code, n)
        i = src.find(old) if which == "FIRST" else src.find(old, src.find(old) + 1)
        mutated = src[:i] + new + src[i + len(old):]
    else:
        assert n == 1, (code, n)
        mutated = src.replace(old, new)
    open(path, "w", encoding="utf-8").write(mutated)
    try:
        env = dict(os.environ, TZ=TZV, HUKUK_LICENSE_URL="http://127.0.0.1:9", TMPDIR="/dev/shm/d4a13-tmp")
        cmd = ["bash", SP + "/yuk-kilit.sh", "timeout", "-k", "5", "900", "node", "--disable-warning=ExperimentalWarning", "--test", "--test-concurrency=1", *tests]
        p = subprocess.run(cmd, cwd=M, env=env, capture_output=True, text=True)
        out = p.stdout + p.stderr
        open(f"{OUT}/{code}.konsol", "w", encoding="utf-8").write(out)
        counts = {k: int(v) for k, v in re.findall(r"^# (tests|pass|fail|cancelled|skipped) (\d+)", out, re.M)}
        killed = p.returncode != 0 and counts.get("fail", 0) > 0
        fails = re.findall(r"^not ok \d+ - (.+)$", out, re.M)
        rows.append({"kod": code, "ad": name, "cikis": p.returncode, "sayilar": counts, "sonuc": "ÖLDÜ" if killed else ("YAŞADI" if p.returncode == 0 else "BELİRSİZ"), "kirmizi": fails[:6]})
        print(json.dumps(rows[-1], ensure_ascii=False), flush=True)
    finally:
        open(path, "w", encoding="utf-8").write(src)
json.dump(rows, open(f"{OUT}/mutasyon.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("MUT13 BITTI")
