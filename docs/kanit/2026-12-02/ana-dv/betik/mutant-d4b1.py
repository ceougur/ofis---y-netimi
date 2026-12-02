#!/usr/bin/env python3
# D4b tur 1 mutasyon koşusu: her mutant kopya ağaçta (mut/) TEK değişiklik; ilgili testler koşulur; KIRMIZI = yakalandı. Dosya her mutanttan sonra asıl içeriğine döner.
# Kullanım: python3 -I mutant.py <çıktı klasörü> [mutant adları...]
import json, os, subprocess, sys, time

S = "/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/d4b1"
TREE = "/dev/shm/sa-dv-mut"  # 2.5.2 ana oturum: kendi mutasyon kopyam
OUT = sys.argv[1]
ONLY = set(sys.argv[2:])
os.makedirs(OUT, exist_ok=True)

U = "test/devir-d4b1-uygula.test.mjs"
D = "test/devir-d4b1-durma.test.mjs"
C = "test/devir-d4b1-sinif.test.mjs"
MUTANTS = [
    ("M1-yeni-yil-budama-sinir", "server/lib/devir/apply.mjs",
     'for (const table of ["payments", "cash_entries", "account_entries", "stock_moves", "plan_entries", "fin_events", "vat_offsets", "invoice_offsets"]) del(table, `DELETE FROM ${table} WHERE date <= ?`, K);',
     'for (const table of ["payments", "cash_entries", "account_entries", "stock_moves", "plan_entries", "fin_events", "vat_offsets", "invoice_offsets"]) del(table, `DELETE FROM ${table} WHERE date < ?`, K);', [U]),
    ("M2-arsiv-budama-sinir", "server/lib/devir/apply.mjs",
     'for (const table of ["payments", "cash_entries", "account_entries", "stock_moves", "plan_entries", "fin_events", "vat_offsets", "invoice_offsets"]) del(table, `DELETE FROM ${table} WHERE date > ?`, K);',
     'for (const table of ["payments", "cash_entries", "account_entries", "stock_moves", "plan_entries", "fin_events", "vat_offsets", "invoice_offsets"]) del(table, `DELETE FROM ${table} WHERE date >= ?`, K);', [U]),
    ("M3-cari-acilis-tutari", "server/lib/devir/apply.mjs",
     'line.tutarMinor / 100, line.tarih || next',
     '(line.tutarMinor + 1) / 100, line.tarih || next', [U]),
    ("M4-kasa-acilis-tutari", "server/lib/devir/apply.mjs",
     'amount: Math.abs(cash.minor) / 100,',
     'amount: Math.abs(cash.minor) / 100 + 1,', [U]),
    ("M5-stok-acilis-miktari", "server/lib/devir/apply.mjs",
     '    const qty = Math.abs(row.miktar);\n',
     '    const qty = Math.abs(row.miktar) + 1;\n', [U]),  # 2.5.2 ana oturum: desen son koda uyarlandı (ajanın son commit'leri satırı değiştirdi)
    ("M6-kopya-silinmez", "server/routes/devir.mjs",
     'entry.calismaSilindi = existsSync(entry.workDir) ? removeWorkDir(entry.workDir) : true;',
     'entry.calismaSilindi = true;', [D]),
    ("M7-degismez-atlanir", "server/lib/devir/devir-worker.mjs",
     'if (bozuk.length) throw stop("degismez", { degismezler: bozuk, sonuc });',
     'if (false && bozuk.length) throw stop("degismez", { degismezler: bozuk, sonuc });', [D]),
    ("M8-kesintide-canliya-yazim", "server/lib/devir/devir-worker.mjs",
     'if (test?.kes === name) process.exit(7);',
     'if (test?.kes === name) { const live = openDatabase(livePath); live.exec("INSERT OR REPLACE INTO settings (key, value, updated_at) VALUES (\'mutant\', \'1\', \'x\')"); live.close(); process.exit(7); }', [D]),
    ("M9-evrak-devir-olayi-ani", "server/lib/devir/apply.mjs",
     'insertChequeEvent.run(row.kimlik, row.evrak, row.tarih || next, row.minor / 100, row.durum, `Devir · ${row.seriNo || ""}`.trim(), by, dayStart, runId);',
     'insertChequeEvent.run(row.kimlik, row.evrak, row.tarih || next, row.minor / 100, row.durum, `Devir · ${row.seriNo || ""}`.trim(), by, at, runId);', [U]),
    ("M10-fis-budama-sinir", "server/lib/ledger-vouchers.mjs",
     'const where = keep === "after" ? "date <= ?" : "date > ?";',
     'const where = keep === "after" ? "date < ?" : "date > ?";', [C, U]),
    ("M11-donmus-iz-eski-veri", "server/lib/ledger-snapshots.mjs",
     'lockDigestOf(store, cutoff, { version: LOCK_SQL_VERSION }), LOCK_SQL_VERSION, at, no,',
     '"", LOCK_SQL_VERSION, at, no,', [C]),
    ("M12-arsiv-kilit-geri-cekilmez", "server/lib/devir/apply.mjs",
     'if (before && before >= K) {',
     'if (before && before > K) {', [U]),
    ("M13-yeni-yil-kilit-K-ye-inmez", "server/lib/devir/apply.mjs",
     'if (lockBefore !== K) period.setLock(K);',
     'if (false) period.setLock(K);', [U]),
    ("M14-on-izleme-bayat-denetimi-yok", "server/routes/devir.mjs",
     'if (!stamp || devirVeriSurumu(target.store) !== stamp) throw',
     'if (false) throw', [D]),
    ("M15-arsiv-evrak-durumu-geri-kurulmaz", "server/lib/devir/apply.mjs",
     'WHERE EXISTS (SELECT 1 FROM cheque_events e WHERE e.cheque_id = cheques.id) AND (status <> ${last("to_status")} OR status_date > ?)`,',
     'WHERE 0 AND (status <> ${last("to_status")} OR status_date > ?)`,', [U]),
    ("M16-arsiv-kart-kapanisi-geri-alinmaz", "server/lib/devir/apply.mjs",
     "UPDATE plans SET status = 'active', closed_at = NULL WHERE status = 'closed' AND",
     "UPDATE plans SET closed_at = NULL WHERE status = 'closed' AND", [C]),
    ("M17-arsiv-tahsile-verme-geri-alinmaz", "server/lib/devir/apply.mjs",
     "UPDATE cheque_collections SET status = 'pending', closed_date = '', close_event_id = '' WHERE status <> 'pending' AND closed_date > ?",
     "UPDATE cheque_collections SET status = status WHERE 0 AND closed_date > ?", [C]),
    ("M18-arsiv-ters-kayit-durumu-kalir", "server/lib/devir/apply.mjs",
     "UPDATE fin_events SET status = 'active', reversed_by = '' WHERE status = 'reversed' AND date <= ? AND reversed_by IN (SELECT id FROM fin_events WHERE date > ?)",
     "UPDATE fin_events SET status = 'active', reversed_by = '' WHERE status = 'reversed' AND date <= ? AND reversed_by IN (SELECT id FROM fin_events WHERE date >= ?)", [C]),
    ("M19-stok-birim-fiyat-yuvarlanmis", "server/lib/devir/apply.mjs",
     "const unit = qty > 0 && Math.round(qty * plain * 100) !== valueMinor ? valueMinor / 100 / qty : plain;",
     "const unit = plain;", [C, U]),
]

results = []
for name, rel, old, new, tests in MUTANTS:
    if ONLY and name not in ONLY:
        continue
    path = os.path.join(TREE, rel)
    original = open(path, encoding="utf-8").read()
    count = original.count(old)
    if count != 1:
        results.append({"mutant": name, "durum": "UYGULANAMADI", "eslesme": count})
        print(name, "UYGULANAMADI", count, flush=True)
        continue
    open(path, "w", encoding="utf-8").write(original.replace(old, new))
    try:
        start = time.time()
        env = dict(os.environ, TZ=os.environ.get("TZ", "UTC"), HUKUK_LICENSE_URL="http://127.0.0.1:9")
        proc = subprocess.run(["node", "--disable-warning=ExperimentalWarning", "--test", "--test-concurrency=1", *tests], cwd=TREE, env=env, capture_output=True, text=True, timeout=1200)
        log = proc.stdout + proc.stderr
        open(os.path.join(OUT, f"{name}.log"), "w", encoding="utf-8").write(log)
        fails = [line.strip() for line in log.splitlines() if line.strip().startswith("not ok")]
        summary = {k: next((line.split()[-1] for line in log.splitlines() if line.startswith(f"# {k} ")), "?") for k in ("tests", "pass", "fail", "cancelled")}
        caught = proc.returncode != 0 and summary.get("fail") not in ("0", "?")
        results.append({"mutant": name, "dosya": rel, "testler": tests, "cikis": proc.returncode, **summary, "durum": "YAKALANDI" if caught else "YASADI", "ilk_kirmizi": fails[:3], "sure_sn": round(time.time() - start, 1)})
        print(name, results[-1]["durum"], summary, flush=True)
    finally:
        open(path, "w", encoding="utf-8").write(original)
json.dump(results, open(os.path.join(OUT, f"mutant-{os.environ.get('TZ', 'UTC').replace('/', '-')}.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("YAKALANAN", sum(1 for r in results if r["durum"] == "YAKALANDI"), "/", len(results))
