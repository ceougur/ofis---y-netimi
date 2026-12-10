import sys
# KTA-2 (b) ÖNERİ YAMASI (plan-reader.mjs — KTA-POS'un dosyası; BAŞ MİMAR KARARI GEREKİYOR): olgu facts.kdvMahsupSonrasi.
p = sys.argv[1]
s = open(p, encoding='utf-8').read()
old = 'import { tersKayitKSonrasiOlgusu } from "./preflight.mjs";'
assert s.count(old) == 1
s = s.replace(old, 'import { kdvMahsupSonrasiAylar, tersKayitKSonrasiOlgusu } from "./preflight.mjs";')
old = '  facts.kdvMahsupsuz = kdvMahsupsuzAylar({ store, live, K });\n'
assert s.count(old) == 1
s = s.replace(old, '  const kdvTablo = {};\n  facts.kdvMahsupsuz = kdvMahsupsuzAylar({ store, live, K, tablo: kdvTablo });\n  // 2.5.2 KTA-2 (b) — S-DKD2-2 = A: mahsuptan sonra değişmiş aylar (preflight.mjs kdvMahsupSonrasiAylar; aynı ay tablosu).\n  facts.kdvMahsupSonrasi = kdvMahsupSonrasiAylar({ months: kdvTablo.months, active: kdvTablo.active, K, lock: kdvTablo.lock });\n')
old = 'export function kdvMahsupsuzAylar({ store, live, K }) {'
assert s.count(old) == 1
s = s.replace(old, 'export function kdvMahsupsuzAylar({ store, live, K, tablo = null }) {')
old = '  const out = [];\n  for (const [ay, own] of [...months].sort('
assert s.count(old) == 1
s = s.replace(old, '  if (tablo) Object.assign(tablo, { months, lock, active: has(store, "vat_offsets") ? store.all("SELECT month, out_minor AS outMinor, in_minor AS inMinor FROM vat_offsets WHERE status = \'active\' ORDER BY month") : [] });\n' + old)
open(p, 'w', encoding='utf-8').write(s)
