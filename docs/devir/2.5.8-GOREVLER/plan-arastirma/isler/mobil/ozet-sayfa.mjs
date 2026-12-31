// Çevrimdışı liste (client/mobil/ozet.js data): node ozet-sayfa.mjs <ozet.js"in .mjs uzantılı kopyası> (iki sürümün çıktısı: ozet-sayfa.txt)
const oge = { classList: { add() {}, remove() {}, toggle() {} }, set textContent(x) {}, addEventListener() {} }; globalThis.document = { getElementById: () => oge };
const o = await import(process.argv[2]); o.bagla({ setAuth() {}, serverState() {}, state: {} });
const veri = n => ({ uretim: "2026-12-31T10:00:00Z", oturum: { company: "c1" }, sirketler: { c1: { "/accounts": { accounts: Array.from({ length: Math.min(n, 500) }, (_, i) => ({ id: `a${i}`, name: `Cari ${i}` })), total: n, offset: 0, limit: 500, hasMore: n > 500 } } } });
for (const n of [60, 500, 2000]) { o.enter(veri(n)); for (const off of [0, 50, 450, 500]) { const r = o.api(`/accounts?limit=50&offset=${off}&company=c1`); console.log(`N=${n} offset=${off}: ${r.accounts.length} satır, total ${r.total}, hasMore ${r.hasMore}`); } }
for (const q of ["Cari 499", "Cari 501"]) { const r = o.api(`/accounts?limit=50&company=c1&q=${encodeURIComponent(q)}`); console.log(`N=2000 arama '${q}': ${r.accounts.length} satır, total ${r.total}`); }
