# KTA-X mutasyon koşucusu (2. sürüm: MUT_TZ ile saat dilimi, M13 grup kuralı, çıktı adı TZ ekli): her mutant için kaynak dosyayı (çalışma ağacından) mutant kopyasına yazar, TEK düzenleme uygular, testi koşar, dosyayı geri yükler.
# Kullanım: python3 -I mutant.py <kaynak kök> <mutant kök> <çıktı klasörü> [mutant adları...]
import os, subprocess, sys, json, time
src, dst, outdir = sys.argv[1:4]
only = set(sys.argv[4:])
os.makedirs(outdir, exist_ok=True)
TEST = "test/devir-kta-x-pos.test.mjs"
M = {
  "M1-B-net": ("server/routes/ledger.mjs", [
    ("        const minor = Math.round(Math.abs(Number(row.amount) || 0) * 100);\n        if (!minor) return;",
     "        const sig = Number(store.get(\"SELECT COALESCE(SUM((CASE WHEN i.role = 'refund' THEN -1 ELSE 1 END) * i.commission_minor), 0) AS n FROM pos_items i JOIN pos_sales s ON s.id = i.sale_id WHERE s.event_id = (SELECT event_id FROM account_entries WHERE id = ?1 UNION ALL SELECT event_id FROM plan_entries WHERE id = ?1 LIMIT 1) AND s.tax_kind <> 'vat'\", row.id)?.n) || 0;\n        const minor = Math.round(Math.abs(Number(row.amount) || 0) * 100) - Math.abs(sig);\n        if (!minor) return;"),
    ("            if (!kept.has(row.saleId)) return row;", "            if (kept.has(row.saleId)) return null;\n            return row;"),
    ("          });\n        }\n      }\n      if (opened.length) out.vouchers", "          }).filter(Boolean);\n        }\n      }\n      if (opened.length) out.vouchers"),
  ]),
  "M2-ters-satir-yok": ("server/routes/ledger.mjs", [
    ("            if (!kept.has(row.saleId)) return row;", "            if (kept.has(row.saleId)) return null;\n            return row;"),
    ("          });\n        }\n      }\n      if (opened.length) out.vouchers", "          }).filter(Boolean);\n        }\n      }\n      if (opened.length) out.vouchers"),
  ]),
  "M3-komisyon-iki-kez": ("server/routes/ledger.mjs", [
    ('parts.map(([event, minor]) => [event, minor, "519"])', "parts"),
  ]),
  "M4-liste-izi-sayar": ("server/routes/accounts.mjs", [
    ("    if (sums.size && posTraceReady()) {", "    if (false && sums.size && posTraceReady()) {"),
  ]),
  "M5-kart-izi-sayar": ("server/lib/accounts.mjs", [
    ('      ...(entry.devirRole === "pos" ? {', '      ...(false ? {'),
  ]),
  "M6-kart-acilisi-azalmaz": ("server/lib/devir/apply.mjs", [
    (" - (posIzOfCard.get(row.kart) || 0)) / 100", ") / 100"),
  ]),
  "M7-yaslandirma-ozet": ("server/lib/receivable-aging.mjs", [
    ("\" AND devir_role <> 'pos'\" : \"\"", "\"\" : \"\""),
  ]),
  "M8-mutabakat-519": ("server/lib/integrity.mjs", [
    ("      if (posTrace.sales.size) want[519] -= posTrace.grossMinor - posTrace.sigmaMinor;", "      if (false) want[519] -= 0;"),
  ]),
  "M9-desteklenmeyen-durdurmaz": ("server/lib/devir/preflight.mjs", [
    ("  if (posStop.length) stop.push(", "  if (false) stop.push("),
  ]),
  "M10-tahsilat-izi-sayar": ("server/lib/accounts.mjs", [
    ("    const posIz = entry => devirCard && !entry.opening && String(entry.date || \"\") < String(devirEntry.date || \"\");", "    const posIz = () => false;"),
  ]),
  "M11-K-gunu-acilis": ("server/routes/ledger.mjs", [
    ("      const day = nextDayOf(posBase);", "      const day = posBase;"),
  ]),
  "M12-iz-budanir": ("server/lib/devir/apply.mjs", [
    ("  const posKept = runId ? keepPosTrace(store, K, runId) : 0;", "  const posKept = 0;"),
  ]),
  "M13-iz-devir-net-grubuna": ("server/routes/ledger.mjs", [
    ('            if (devirRoles.get(row.id) === "pos") {', '            if (false) {'),
  ]),
  "M14-valor-gunu-acilis": ("server/routes/ledger.mjs", [
    ("      const day = nextDayOf(posBase);", "      const day = nextDayOf(nextDayOf(nextDayOf(nextDayOf(posBase))));"),
  ]),
}
TZ = os.environ.get("MUT_TZ", "UTC")
TZE = TZ.replace("/", "-")
results = []
for name, (rel, edits) in M.items():
    if only and name not in only: continue
    sp, dp = os.path.join(src, rel), os.path.join(dst, rel)
    orig = open(sp, encoding="utf-8").read()
    s = orig
    ok = True
    for old, new in edits:
        if s.count(old) != 1:
            ok = False; print(name, "UYGULANAMADI", repr(old[:70]), s.count(old), flush=True); break
        s = s.replace(old, new)
    if not ok:
        results.append({"mutant": name, "durum": "uygulanamadi"}); continue
    open(dp, "w", encoding="utf-8").write(s)
    # testi de güncel çalışma ağacından
    open(os.path.join(dst, TEST), "w", encoding="utf-8").write(open(os.path.join(src, TEST), encoding="utf-8").read())
    t0 = time.time()
    env = dict(os.environ, TZ=TZ, HUKUK_LICENSE_URL="http://127.0.0.1:9", TMPDIR="/dev/shm/kta-x-tmp")
    p = subprocess.run(["timeout", "-k", "5", "600", "node", "--test", TEST], cwd=dst, env=env, capture_output=True, text=True)
    out = p.stdout + p.stderr
    open(os.path.join(outdir, f"{name}-{TZE}.txt"), "w", encoding="utf-8").write(out)
    def num(k):
        for line in out.splitlines():
            if line.startswith(f"# {k} "): return int(line.split()[-1])
        return None
    fails = [l.strip() for l in out.splitlines() if l.strip().startswith("not ok")]
    r = {"mutant": name, "dosya": rel, "cikis": p.returncode, "tests": num("tests"), "pass": num("pass"), "fail": num("fail"), "cancelled": num("cancelled"), "sure_sn": round(time.time() - t0), "ilk_kirmizi": fails[:3], "olduruldu": p.returncode != 0, "tz": TZ}
    results.append(r)
    print(json.dumps(r, ensure_ascii=False), flush=True)
    open(dp, "w", encoding="utf-8").write(open(sp, encoding="utf-8").read())
json.dump(results, open(os.path.join(outdir, f"ozet-{TZE}.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
