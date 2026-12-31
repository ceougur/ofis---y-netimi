// 11. iş: Taksit Kartlarını Görme yetkisi olmayan kullanıcının yanıtlarında kart adı / tutarı / notu taraması. node is11.mjs <ağaç>
const [agac] = process.argv.slice(2);
const { boot, apiOf, pdfText, xlsxSheets } = await import(`${agac}/test/banka-210-ortak.mjs`);
const { createUser, ADMIN_PASSWORD } = await import(`${agac}/test/helpers.mjs`);
const { createLogger } = await import(`${agac}/server/lib/logger.mjs`);
const { saat } = await import(`${agac}/test/fixtures/para-254-ortak.mjs`);
const s = saat("2026-11-01"); const side = await boot({ log: createLogger("silent"), now: s.now }); const api = side.api; const W = "/api/workspace";
const ok = async (ad, pr) => { const r = await pr; if (r.status !== 200) throw new Error(`${ad}: ${r.status} ${JSON.stringify(r.data).slice(0, 300)} ${r.error}`); return r.data; };
// Tablo kaydı (kayda bağlı kart ve cari)
const rec = await api.post(`${W}/records`, { values: { "Müvekkil": "Hasan Çınar", "Dosya No": "2026/9" }, tab: "" }); console.log("kayıt", rec.status, JSON.stringify(rec.error || rec.data).slice(0, 200));
const C = (await ok("cari", api.post(`${W}/accounts`, { name: "Hasan Çınar", type: "customer", phone: "0500 111 22 33" }))).id;
// Yeni Borç kartı 7.777 (adı GİZLİKART) + Mevcut Borç kartı 4.440 (SAKLIKART); taksitler tutarca ayırt edici
await ok("borç", api.post(`${W}/accounts/${C}/entries`, { kind: "debt", amount: "4440", date: "2026-11-01", note: "elle borç", similarOk: true }));
const y = await ok("kart", api.post(`${W}/plans`, { name: "GİZLİKART", registeredOn: "2026-11-01", total: "7777", accountId: C, mode: "manual" }));
for (const [d, t] of [["2026-11-05", "3333"], ["2026-12-20", "4444"]]) await ok("t", api.post(`${W}/plans/${y.id}/items`, { dueDate: d, amount: t, note: "GİZLİNOT" }));
const m = await ok("kart2", api.post(`${W}/plans`, { name: "SAKLIKART", registeredOn: "2026-11-01", total: "4440", accountId: C, mode: "manual", coversBalance: true }));
for (const [d, t] of [["2026-11-08", "2121"], ["2027-01-20", "2319"]]) await ok("t", api.post(`${W}/plans/${m.id}/items`, { dueDate: d, amount: t }));
s.gun("2026-11-06"); const tah = await ok("karttan", api.post(`${W}/plans/${y.id}/entries`, { kind: "in", amount: "1111", method: "cash", date: "2026-11-06", note: "GİZLİTAHSİLAT", similarOk: true }));
// taksitli fatura (kartı fatura açtı)
const C2 = (await ok("cari", api.post(`${W}/accounts`, { name: "Fatma Yurt", type: "customer" }))).id;
const f = await ok("fatura", api.post(`${W}/invoices`, { kind: "sale", accountId: C2, issueDate: "2026-11-06", lines: [{ name: "Hizmet", qty: 1, unitPrice: 6060, discountRate: 0, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "installments", installments: { count: 2, firstDue: "2026-12-06", everyMonths: 1 } }, force: true }));
const f2 = await ok("f oku", api.get(`${W}/invoices/${f.id}`)); await ok("ad", api.put(`${W}/plans/${f2.plan.id}`, { name: "ÖRTÜLÜKART" }));
// silinen kart
const C3 = (await ok("cari", api.post(`${W}/accounts`, { name: "Üçüncü Kişi", type: "customer" }))).id;
const sk = await ok("kart3", api.post(`${W}/plans`, { name: "SİLİNMİŞKART", registeredOn: "2026-11-06", total: "8181", accountId: C3, mode: "manual" })); await ok("sil", api.del(`${W}/plans/${sk.id}`));
s.gun("2026-11-10");
const ARA = [/GİZLİKART/, /SAKLIKART/, /ÖRTÜLÜKART/, /SİLİNMİŞKART/, /GİZLİNOT/, /GİZLİTAHSİLAT/, /3[.]?333\b/, /4[.]?444\b/, /7[.]?777\b/, /2[.]?121\b/, /2[.]?319\b/, /3[.]?030\b/, /2[.]?222\b/, /8[.]?181\b/, /1[.]?111\b/];
const izler = (v, yol = "", out = new Map()) => {
  if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) izler(x, `${yol}${Array.isArray(v) ? "[]" : (yol ? "." : "") + (/^[a-z-]+[_-][0-9a-f-]{8,}/i.test(k) ? "<id>" : k)}`, out);
  else if (v != null && !/(^|\.)(id|refNo|updatedAt|createdAt|version|planId|itemId)$/.test(yol)) for (const re of ARA) if (re.test(String(v))) { const a = out.get(yol) || new Set(); a.add(`${re.source.replace("[.]?", "")}⟵${String(v).slice(0, 70)}`); out.set(yol, a); }
  return out;
};
const mizan = await ok("merkez", api.get(`${W}/report-center`)); const raporlar = (mizan.reports || mizan).map(r => r.id);
const adres = [
  `${W}/accounts`, `${W}/accounts?q=GİZLİKART`, `${W}/accounts/search?q=Hasan`, `${W}/accounts/search?q=GİZLİKART`, `${W}/accounts/${C}`, `${W}/accounts/${C2}`, `${W}/accounts/${C}/open-payable`, `${W}/accounts/expense-candidates`, `${W}/accounts/group-summary`,
  `${W}/accounts/${C}/ekstre.pdf`, `${W}/accounts/export.xlsx`, `${W}/accounts/liste.pdf`, `${W}/accounts/group-summary.pdf`, `${W}/accounts/group-summary.xlsx`,
  `${W}/plans`, `${W}/plans/${y.id}`, `${W}/plans/groups`, `${W}/plans/imports`, `${W}/plans/taksitlendirilebilir`, `${W}/plans/${y.id}/ekstre.pdf`,
  `${W}/state`, `${W}/dues`, `${W}/tasks`, `${W}/records`, `${W}/reports`, `${W}/getting-started`, `${W}/alerts/dismissed`, `${W}/insight`, `${W}/messages`, `${W}/opening-review`, `${W}/deleted`, `${W}/doubtful?account=${C}`, `${W}/accounts/${C}/doubtful`,
  `${W}/overview`, `${W}/overview/mizan`, `${W}/overview/ekstre?account=${C}`, `${W}/overview/ekstre.pdf?account=${C}`, `${W}/overview/ekstre.xlsx?account=${C}`, `${W}/overview/nakit-akisi`, `${W}/overview/vade-takip?preset=open`,
  `${W}/cash`, `${W}/cash.pdf`, `${W}/bank/summary`, `${W}/bank/movements`, `${W}/bank/legacy`, `${W}/invoices`, `${W}/invoices/${f.id}`, `${W}/invoices/${f.id}/offsets`, `${W}/invoices/${f.id}/fatura.pdf`, `${W}/invoices/liste.pdf`, `${W}/invoices/export.xlsx`,
  `${W}/ledger`, `${W}/ledger/integrity`, "/api/admin/trash", "/api/admin/audit", `/api/admin/audit?q=GİZLİKART`, "/api/admin/audit/export.xlsx", "/api/admin/audit/where?q=G%C4%B0ZL%C4%B0KART", `${W}/cheques`, `${W}/stock`, `${W}/whatsapp/connection`, `${W}/whatsapp/history`,
  "/api/mobil/accounts", `/api/mobil/accounts/search?q=Hasan`, `/api/mobil/accounts/${C}`, `/api/mobil/accounts/${C}/statement.pdf`, "/api/mobil/plans", "/api/mobil/overview", "/api/mobil/cash",
  ...raporlar.flatMap(id => [`${W}/report-center/${id}?preset=all&account=${C}`, `${W}/report-center/${id}?preset=this-year`]),
];
const kisi = async (ad, role, remove) => { const c = apiOf(await createUser(side.server, api.client, { username: ad, role })); const id = (await ok("u", api.get("/api/admin/users"))).find(u => u.username === ad).id; const r = await api.client.patch(`/api/admin/users/${id}`, { grants: { add: [], remove } }); if (r.status !== 200) throw new Error("grant " + JSON.stringify(r.data)); return c; };
const roller = {}; for (const [ad, role] of [["muh", "muhasebe"], ["avk", "avukat"], ["per", "personel"]]) { roller[ad] = await kisi(`${ad}-dar`, role, ["plans.view", "plans.collect", ...(role === "personel" ? [] : ["plans.manage"])]); }
const c = roller.per; const g = async u => { const r = await c.get(encodeURI(u)); return r; };
const sec = x => Object.fromEntries(Object.entries(x || {}).filter(([k]) => /plan|next|overdue|install|balance|debit|credit|name/i.test(k)));
let r = await g(`${W}/accounts/search?q=Hasan`); console.log("ARAMA", r.status, JSON.stringify((r.data.accounts || r.data).map(sec)));
r = await g(`${W}/accounts/search?q=GİZLİKART`); console.log("ARAMA kart adı", r.status, (r.data.accounts || r.data).length);
r = await g(`${W}/accounts`); console.log("LİSTE", JSON.stringify(r.data.accounts.map(sec)), JSON.stringify(r.data.totals));
r = await g(`${W}/accounts?plan=has`); console.log("LİSTE süzgeç plan=has", r.data.accounts.length);
r = await g(`${W}/accounts/${C}`); console.log("CARİ KARTI toplam", JSON.stringify(sec(r.data.totals)), "\nplans", JSON.stringify(r.data.plans[0]), "\nledger", JSON.stringify(r.data.ledger.map(l => [l.date, l.type || l.source, l.note, l.debit, l.credit, l.label, l.title])));
r = await g(`${W}/accounts/group-summary`); console.log("GRUP", JSON.stringify(r.data.totals));
const x = await c.raw("GET", `${W}/accounts/export.xlsx`); console.log("EXCEL", JSON.stringify(xlsxSheets(Buffer.from(x.body || x.buffer || x.data)).Cari.slice(0, 3)));
const m2 = roller.muh; r = await m2.get(`${W}/invoices/${f.id}`); console.log("FATURA plan", JSON.stringify(r.data.plan), r.data.planId); r = await m2.get(`${W}/invoices`); console.log("FATURA LİSTE", JSON.stringify(sec(r.data.invoices[0])));
r = await m2.get(`${W}/report-center/vade-takip?preset=all`); console.log("rapor vade", r.status);
console.log("RAPORLAR", raporlar.join(" "));
const ref = (await api.get(`${W}/accounts`)).data.accounts[0]; console.log("ANAHTARLAR", Object.keys(ref).join(","));
side.server.close?.(); process.exit(0);
