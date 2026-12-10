import sys
R = sys.argv[1]
# (B) accounts.mjs
p = R + "/server/lib/accounts.mjs"; s = open(p, encoding="utf-8").read()
old = '      const excelPaid = excelOpening(entry) && opened < String(entry.date || "") && Number(plan.pinnedOld) !== 1;'
new = ('      // S7-B1 önerisi (S-SUR7-1 = A "modül = defter"; genel defter kartı her sırada Kayıt Tarihi\'nde T − P yazar — lib/general-ledger.mjs): Kayıt Tarihi yükleme gününden SONRA\n'
       '      // olan kartta da (Excel yüklemesinden sonra Kayıt Tarihi ileri düzeltilmiş — ters sıra) ödenmiş kısım cari defterde Kayıt Tarihi\'nde.\n'
       '      const excelPaid = excelOpening(entry) && opened !== String(entry.date || "") && Number(plan.pinnedOld) !== 1;')
assert s.count(old) == 1; s = s.replace(old, new); open(p, "w", encoding="utf-8").write(s)
# (A) integrity.mjs
p = R + "/server/lib/integrity.mjs"; s = open(p, encoding="utf-8").read()
i = s.index('checks.push({ code: "party:accounts-at-lock"')
j = s.index("\n", i)
line = s[i:j]
head = '        const day = lockDay.split("-").reverse().join(".");\n'
assert s[:i].endswith(head + "        ")
newblock = ('        // S7-B1 önerisi (BAŞ MİMAR KARARI GEREKİYOR): aynı taramada donmuş defter kaynağın kapı dışı değiştiğini bildiriyorsa (ledger:snapshot — uyarı) fark o olayın izidir:\n'
            '        // ağırlık ve öğüt onunla aynı (Kilidi Aç → Yeniden Kilitle farkı kapatır); bildirmiyorsa (program içi ayrışma) bugünkü gibi sapma.\n'
            '        const frozenChanged = checks.some(item => item.code === "ledger:snapshot" && !item.ok);\n'
            '        ')
newline = line.replace('lock: lockDay, hint: `', 'lock: lockDay, ...(frozenChanged ? { severity: "warning" } : {}), hint: frozenChanged ? `Kilitli dönemde carinin defteri ile cari ekstresi ayrıştı: ${wrong.length} carinin ${day} günündeki bakiyesi Ana Defter\'de ve Cari Ekstresi\'nde farklı. Kilitli dönemin kaynak kayıtları dondurmadan sonra programın dışından değişti (Donmuş Defter denetimi); yönetici kilidi açıp yeniden kilitleyince güncel veri donar.` : `', 1)
assert newline != line
s = s[:i] + newblock + newline + s[j:]
open(p, "w", encoding="utf-8").write(s)
# (C) t3hiz test
p = R + "/test/t3hiz-esdegerlik-250.test.mjs"; s = open(p, encoding="utf-8").read()
old = '    const integrity = (app(co).integrity.scan().findings || []).map(f => `${f.code} ${f.key || ""}`).sort();'
new = ('    // BEKLENTİ BİLEREK DEĞİŞTİ (2.5.2 KTB — party:accounts-at-lock, hakemden sonra eklenen tam tarama denetimi): hakem bu denetimden önce üretildi; karşılaştırmaya girmez,\n'
       '    // varlığı aşama başına ayrıca beklenir (KTB_BEKLENEN) — store dışı yazım kilitli dönemin cari bakiyesini değiştirir, denetim onu bulmalı.\n'
       '    const integrityAll = (app(co).integrity.scan().findings || []).map(f => `${f.code} ${f.key || ""}`).sort();\n'
       '    const integrity = integrityAll.filter(item => !item.startsWith("party:accounts-at-lock "));\n'
       '    if (!WRITE) assert.deepEqual(integrityAll.filter(item => item.startsWith("party:accounts-at-lock ")), KTB_BEKLENEN[name] || [], `${name}: Kilit Günündeki Cari Bakiyeleri denetimi`);')
assert s.count(old) == 1; s = s.replace(old, new)
anchor = '  async function stage(name, co = "") {'
assert s.count(anchor) == 1
s = s.replace(anchor, '  const KTB_BEKLENEN = { "5 store dışı yazım": ["party:accounts-at-lock "] };\n' + anchor)
open(p, "w", encoding="utf-8").write(s)
print("uygulandı")
