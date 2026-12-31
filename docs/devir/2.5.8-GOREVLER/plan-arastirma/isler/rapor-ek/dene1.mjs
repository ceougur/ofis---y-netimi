// ET-10, 11, 19, 44: bugünkü davranış (ve kopyada deneme). node dene1.mjs <ağaç>
process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
const agac = process.argv[2];
const { boot } = await import(`${agac}/test/banka-210-ortak.mjs`);
const { islemler, saat } = await import(`${agac}/test/fixtures/para-254-ortak.mjs`);
const { createLogger } = await import(`${agac}/server/lib/logger.mjs`);
const s = saat("2026-11-02"); const side = await boot({ log: createLogger("silent"), now: s.now });
const company = (await side.api.post("/api/companies", { name: "Deneme" })).data.company.id;
const p = islemler(side.api, company);
const yaz = (ad, r) => { console.log(`\n## ${ad}`); console.log(r.headers.join(" | ")); for (const x of r.rows) console.log("  " + x.join(" | ")); for (const x of r.footers || []) console.log("  F " + x.join(" | ")); console.log("  özet", JSON.stringify(r.summary), JSON.stringify(r.notes || [])); };
const raw = async (ad, pr) => { const r = await pr; console.log(ad, r.status, JSON.stringify(r.data).slice(0, 420)); return r; };
// ---- ET-10
const ev = await p.cari("Ev Sahibi", "supplier"), mus = await p.cari("Hasan Çınar"), ted = await p.cari("Elektrik A.Ş.", "supplier");
await p.kayit(ev, "out", 10000, "2026-11-02", { expense: true, expenseCode: "rent" });
await p.kayit(mus, "debt", 5000, "2026-11-02"); await p.kayit(mus, "credit", 50, "2026-11-02"); await p.kayit(mus, "credit", 30, "2026-11-02", { reason: "discount" });
const banka = (await raw("banka hesabı", p.api.post(p.w("bank/accounts"), { bankName: "Ziraat Bankası", name: "Ana Hesap", kind: "demand", currency: "TRY", opening: { date: "2026-11-01", amount: "100.000", confirmed: true } }))).data;
const bid = banka?.data?.id || banka?.id || banka?.account?.id;
await raw("diğer gider", p.api.post(p.w("bank/vouchers"), { type: "other_out", accountId: bid, amount: "400", date: "2026-11-02", description: "Aidat" }));
await raw("kasa çıkışı", p.api.post(p.w("cash"), { kind: "out", amount: "70", date: "2026-11-02", description: "Kargo", cashForce: true }));
// ---- ET-11
await p.kayit(ted, "out", 1200, "2026-11-02", { expense: true, expenseCode: "utilities" });
const fat = { kind: "purchase", accountId: ted, issueDate: "2026-11-02", number: "ELK2026000000001", lines: [{ name: "Elektrik", qty: 1, unitPrice: 1000, vatRate: 20, goods: false, expenseCode: "utilities" }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true };
s.gun("2026-11-05"); fat.issueDate = "2026-11-05";
const calc = await raw("fatura ön hesap", p.api.post(p.w("invoices/calc"), fat)); console.log("uyarılar:", JSON.stringify(calc.data?.warnings));
await raw("fatura kaydı", p.api.post(p.w("invoices"), fat));
console.log("Elektrik A.Ş. bakiye", (await p.oku(ted)).bakiye / 100);
yaz("Gider Raporu", await p.rapor("gider-raporu", "from=2026-11-01&to=2026-11-30"));
const gt = await p.rapor("gelir-tablosu", "from=2026-01-01&to=2026-12-31"); console.log("\n## Gelir Tablosu"); for (const x of gt.rows) if (x.at(-1) !== "0,00 TL" && x.at(-1) !== "") console.log("  " + x.join(" | "));
// ---- ET-44
const k1 = await p.cari("Kartlı Müşteri"); await p.kayit(k1, "debt", 600, "2026-11-05", { dueDate: "2026-12-01" }); await p.kart(k1, "2026-11-05", 600, 3, "2026-12-01", true);
await p.kayit(k1, "in", 100, "2026-11-05"); s.gun("2026-11-06"); await p.kayit(k1, "credit", 150, "2026-11-06");
yaz("Taksit Kartları", await p.rapor("taksit-kartlari"));
await side.server.close?.(); process.exit(0);
