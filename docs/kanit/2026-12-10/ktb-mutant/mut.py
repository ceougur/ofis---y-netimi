#!/usr/bin/env python3
# KTB mutant uygulayıcı: mut.py <ağaç> <mutant>  — her değişiklik TAM BİR KEZ eşleşmeli (yoksa çıkış 3).
import sys

root, name = sys.argv[1], sys.argv[2]

M = {
    # (a) önceki yıla dokunur: geçen yılın ayları yerine geçen yıl VE öncesi
    "a1-onceki-yil": [("server/routes/tax.mjs", "MONTH.test(month) && month.slice(0, 4) === year && !done.has(month)", "MONTH.test(month) && month.slice(0, 4) <= year && !done.has(month)")],
    # (a) aynı ayı iki kez mahsup eder: işlemin içindeki etkin fiş denetimi kalkar
    "a2-iki-kez": [("server/routes/tax.mjs", "if (store.get(\"SELECT 1 AS found FROM vat_offsets WHERE status = 'active' AND month = ?\", month)) {", "if (false && store.get(\"SELECT 1 AS found FROM vat_offsets WHERE status = 'active' AND month = ?\", month)) {")],
    # (a) engelde önceki ayları geri alır
    "a3-geri-alir": [("server/routes/tax.mjs", "            durdu = sequenceStop(month, error.extra?.blocks?.length ? error.extra.blocks : [error.message]);\n            break;", "            durdu = sequenceStop(month, error.extra?.blocks?.length ? error.extra.blocks : [error.message]);\n            for (const row of yapilan) store.run(\"DELETE FROM vat_offsets WHERE month = ?\", row.month);\n            yapilan.length = 0;\n            break;")],
    # (b) kilit günü yerine bugün
    "b1-bugun": [
        ("server/lib/integrity.mjs", "partyBalances(service.book({ to: lockDay, live: lastEntries }).filter(entry => String(entry.date || \"\") <= lockDay))", "partyBalances(service.book({ to: period()?.today?.() || now.today(), live: lastEntries }).filter(entry => String(entry.date || \"\") <= (period()?.today?.() || now.today())))"),
        ("server/lib/integrity.mjs", "for (const line of ledgers.lines.get(account.id) || []) if (String(line.date || \"\") <= lockDay) cari +=", "for (const line of ledgers.lines.get(account.id) || []) if (String(line.date || \"\") <= (period()?.today?.() || now.today())) cari +="),
    ],
    # (b) yalnız tutar (tarihsiz toplam) — yeri kaçırır
    "b2-yalniz-tutar": [
        ("server/lib/integrity.mjs", "partyBalances(service.book({ to: lockDay, live: lastEntries }).filter(entry => String(entry.date || \"\") <= lockDay))", "partyBalances(lastEntries)"),
        ("server/lib/integrity.mjs", "for (const line of ledgers.lines.get(account.id) || []) if (String(line.date || \"\") <= lockDay) cari +=", "for (const line of ledgers.lines.get(account.id) || []) cari +="),
    ],
    # (c) 002'nin sıfırlaması 001'in (ortak katman) dosyasına dokunur
    "c1-oteki-sirket": [("server/app.mjs", "resetData: (company, ...args) => appFor(company).resetData(...args),", "resetData: (company, ...args) => { const out = appFor(company).resetData(...args); store.run(\"DELETE FROM account_entries WHERE rowid = (SELECT MAX(rowid) FROM account_entries)\"); return out; },")],
    # (d) devir satırı yine önce (yaşlandırma)
    "d1-devir-once": [("server/lib/receivable-aging.mjs", "const summaryLast = hasDevirRows ? \"CASE WHEN devir_run <> '' AND due_date = '' THEN 1 ELSE 0 END, \" : \"\";", "const summaryLast = \"\";")],
}

if name not in M:
    print("bilinmeyen mutant", name)
    sys.exit(2)
for rel, old, new in M[name]:
    path = f"{root}/{rel}"
    text = open(path, encoding="utf-8").read()
    if text.count(old) != 1:
        print(f"EŞLEŞMEDİ ({text.count(old)}): {rel}: {old[:80]}")
        sys.exit(3)
    open(path, "w", encoding="utf-8").write(text.replace(old, new))
print("uygulandı", name)
