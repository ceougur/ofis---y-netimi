// sil-geri.mjs <kod kopyası> — üç fatura birlikte silinir, Silinenler'den geri yüklenir; bakiye, stok ve kart ne oluyor?
const agac = process.argv[2];
await import(`${agac}/test/fixtures/surec-saati-sabah.mjs`);
const { loginAdmin, startTestServer } = await import(`${agac}/test/helpers.mjs`);
const { addDays, motorNow } = await import(`${agac}/test/mutabakat/motor.mjs`);
const s = await startTestServer({ bankPickLegacy: true, now: motorNow() });
const api = await loginAdmin(s), W = "/api/workspace";
const ok = async (ad, p) => { const r = await p; if (r.status !== 200) throw new Error(ad + " " + r.status + " " + JSON.stringify(r.data).slice(0, 400)); return r.data.data ?? r.data; };
const gun = k => addDays(new Date(motorNow()).toISOString().slice(0, 10), -k);
const item = (await ok("ürün", api.post(W + "/stock", { name: "Ürün", unit: "Adet", salePrice: "10" }))).id;
await ok("stok", api.post(`${W}/stock/${item}/moves`, { kind: "in", qty: "1000", unitPrice: "1", pay: "none", date: gun(100) }));
const c = (await ok("cari", api.post(W + "/accounts", { name: "Deneme Müşterisi", type: "customer", registeredOn: gun(100) }))).id;
const fatura = (t, k, ek = {}) => ok("fatura", api.post(W + "/invoices", { kind: "sale", accountId: c, issueDate: gun(k), lines: [{ itemId: item, name: "", qty: t / 10, unitPrice: 10, discountRate: 0, vatRate: 0, withholdingCode: "" }], payment: { cash: [], cheques: [], endorse: [], rest: "open", ...ek }, force: true }));
const durum = async ad => { const d = await ok("kart", api.get(`${W}/accounts/${c}`)); const st = await ok("ürün oku", api.get(`${W}/stock/${item}`)); const l = await ok("liste", api.get(`${W}/invoices`)); const rows = l.rows || l.invoices || l.items || []; console.log(ad.padEnd(34), `bakiye ${d.totals.balance} · gecikmiş ${d.totals.overdue} · stok ${st.qty ?? st.item?.qty ?? st.balance ?? "?"} · kartlar ${d.plans.map(p => p.totals.total + "/" + p.status).join(",") || "yok"} · faturalar ${rows.map(r => `${r.number || r.displayNo}:${r.tryPayable ?? r.amount}:${r.status}`).join(" ")}`); return d; };
const f1 = await fatura(1000, 10); const id1 = f1.id || f1.invoice.id;
const f2 = await fatura(500, 8, { rest: "installments", installments: { count: 2, firstDue: gun(5), everyMonths: 1 } }); const id2 = f2.id || f2.invoice.id;
const f3 = await fatura(300, 6); const id3 = f3.id || f3.invoice.id;
await ok("tahsilat", api.post(`${W}/accounts/${c}/entries`, { kind: "in", amount: "400.00", method: "cash", date: gun(4) }));
await durum("silmeden önce");
const t = await api.post(`${W}/invoices/bulk-delete`, { ids: [id1, id2, id3], reason: "" });
console.log("toplu sil yanıtı:", t.status, JSON.stringify(t.data).slice(0, 420));
await durum("üçü birlikte silindi");
const cop = await ok("silinenler", api.get("/api/admin/trash")); const list = (cop.items || cop.rows || cop).filter(x => x.kind === "invoice");
console.log("Silinenler:", list.map(x => `${x.id.slice(0, 10)} ${x.label || x.title || x.name || ""}`).join(" | "));
for (const x of list) { const r = await api.post("/api/admin/trash/restore", { id: x.id }); console.log("geri yükle:", r.status, r.data?.data?.message || r.data?.message || r.data?.error); }
await durum("üçü geri yüklendi");
// yeni fatura kesilince numara?
const f4 = await fatura(700, 2); console.log("yeni fatura no:", f4.number || f4.invoice?.number);
await s.close(); process.exit(0);
