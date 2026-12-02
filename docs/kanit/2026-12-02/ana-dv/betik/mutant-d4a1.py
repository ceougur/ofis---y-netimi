#!/usr/bin/env python3
# D4a tur 1 — mutasyon koşucusu: /dev/shm/d4a1-mut kopyasında her mutasyonu uygular, ilgili testleri iki TZ'de koşar, dosyayı özgün hâline döndürür.
import os, shutil, subprocess, sys, json
W = "/dev/shm/sa-dv"  # 2.5.2 ana oturum: özgün dosyalar sınama ağacından
M = "/dev/shm/sa-dv-mut"  # 2.5.2 ana oturum: kendi mutasyon kopyam
OUT = sys.argv[1]
T = lambda *names: [f"test/devir-d4a1-{n}.test.mjs" for n in names]
MUTS = [
  ("M1 taban reddi kalksın", "server/lib/period.mjs", "    if (base && date && date <= base) throw devirClosedError(date, base, what);\n", "", T("taban")),
  ("M2 devir satırı düzenlenebilsin (koruma etkisiz)", "server/lib/devir/kurallar.mjs", "  if (!run) return;\n", "  return;\n", T("uzman", "modul")),
  ("M3 çek devir olayının adı kaybolsun", "server/lib/cheques.mjs", '  devir: "Devir",\n', "", T("modul")),
  ("M4 banka devir açılışı düzeltilebilsin", "server/lib/bank/accounts.mjs", '      assertNotDevirRow({ devirRun: devirRunOf(store, "fin_events", existing.eventId) }, { what: "Bu hesabın açılış bakiyesi", date: existing.date, action: "düzeltilemez" });\n', "", T("uzman")),
  ("M5 Cari Bazında Tahsilat devir açılışını içersin", "server/routes/report-center.mjs", " || devirLines.has(line.id)) continue;", ") continue;", T("modul")),
  ("M6 Cari Listesi dönem tahsilatı devir açılışını içersin", "server/lib/account-collections.mjs", "WHERE e.kind = 'in' AND e.devir_run = '' AND e.date >= ? AND e.date <= ? GROUP BY p.account_id", "WHERE e.kind = 'in' AND e.date >= ? AND e.date <= ? GROUP BY p.account_id", T("modul")),
  ("M7 Taksit Tahsilatları devir açılışını içersin", "server/routes/report-center.mjs", "WHERE e.devir_run = '' AND (? = '' OR e.date >= ?)", "WHERE (? = '' OR e.date >= ?)", T("modul")),
  ("M8 Kasa raporu devir açılışını dönem girişi saysın", "server/routes/cash.mjs", ' || (entry.date === from && entry.source === "manual" && devirOpenings.has(entry.id))', "", T("uzman", "modul")),
  ("M9 yaşlandırma devir kalemini K+1 günüyle yaşlandırsın", "server/lib/receivable-aging.mjs", "\"CASE WHEN devir_run <> '' AND due_date <> '' THEN due_date ELSE date END\"", '"date"', T("uzman")),
  ("M10 göç 55 rowid'leri korumasın", "server/lib/migrations.mjs", "INSERT INTO cheque_events_v55 (rowid, ${columns}) SELECT rowid, ${columns}", "INSERT INTO cheque_events_v55 (${columns}) SELECT ${columns}", T("goc")),
  ("M11 fiş defteri tabanı denetlemesin", "server/lib/ledger-vouchers.mjs", "    if (base && item.date <= base) throw devirClosedError(item.date, base, `${VOUCHER_TYPES[item.type].label}`);\n", "", T("taban")),
  ("M12 stok hareketi düzeltmesinde koruma kalksın", "server/routes/stock.mjs", 'assertNotDevirRow({ devirRun: devirRunOf(store, "stock_moves", opened.id) }, { what: "Bu stok hareketi", date: opened.date });\n', "\n", T("modul")),
  ("M13 Silinenler'den geri almada taban (restoreDate) etkisiz", "server/lib/period.mjs", "  function restoreDate(date, what = \"Bu hareket\") {\n    assertOpen(date, what);", "  function restoreDate(date, what = \"Bu hareket\") {\n    if (!devirBase() || date > devirBase()) assertOpen(date, what);", T("taban")),
]
env = dict(os.environ, TMPDIR="/dev/shm/dv-tmp", HUKUK_LICENSE_URL="http://127.0.0.1:9")
results = []
for name, rel, old, new, tests in MUTS:
    path = f"{M}/{rel}"
    src = open(path, encoding="utf-8").read()
    if src.count(old) != 1:
        results.append({"mutasyon": name, "hata": f"desen {src.count(old)} kez"})
        print(name, "DESEN BULUNAMADI", src.count(old), flush=True)
        continue
    open(path, "w", encoding="utf-8").write(src.replace(old, new))
    row = {"mutasyon": name, "dosya": rel, "testler": tests}
    try:
        for tz in ["UTC", "Europe/Istanbul"]:
            p = subprocess.run(["node", "--disable-warning=ExperimentalWarning", "--test", "--test-concurrency=1", "--test-timeout=200000", *tests], cwd=M, env=dict(env, TZ=tz), capture_output=True, text=True, timeout=900)
            out = p.stdout + p.stderr
            counts = {k: int(l.split()[-1]) for l in out.splitlines() for k in ["tests", "pass", "fail", "cancelled"] if l.startswith(f"# {k} ")}
            fails = [l.strip()[:200] for l in out.splitlines() if l.strip().startswith("not ok")][:4]
            row[tz] = {"cikis": p.returncode, **counts, "kirmizi": fails, "yakalandi": p.returncode != 0 and counts.get("fail", 0) > 0}
            open(f"{OUT}/d4a1-mutant-{name.split()[0]}-{tz.replace('/', '-')}.txt", "w", encoding="utf-8").write(out)
    finally:
        shutil.copyfile(f"{W}/{rel}", path)
    results.append(row)
    print(name, json.dumps({tz: (row[tz]["yakalandi"], row[tz].get("fail")) for tz in ["UTC", "Europe/Istanbul"]}), flush=True)
json.dump(results, open(f"{OUT}/d4a1-mutant-ozet.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("TOPLAM", sum(1 for r in results if all(r.get(tz, {}).get("yakalandi") for tz in ["UTC", "Europe/Istanbul"])), "/", len(results))
