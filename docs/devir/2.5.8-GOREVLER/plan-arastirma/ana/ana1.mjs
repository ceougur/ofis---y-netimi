// Ana oturum doğrulaması (2.5.8 soruları) — ajan betiklerinden bağımsız; yalnız programın kendi API'si. node ana1.mjs <ağaç> [süzgeç]
process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
const [agac, suz = ""] = process.argv.slice(2);
const { startTestServer, loginAdmin, createUser } = await import(`${agac}/test/helpers.mjs`);
const { apiOf } = await import(`${agac}/test/banka-210-ortak.mjs`);
const W = "/api/workspace/";
const TL = v => Number(v || 0).toLocaleString("tr-TR", { maximumFractionDigits: 2 });
async function ac(gun) {
  let g = gun, t0 = Date.now(); const now = () => new Date(new Date(`${g}T10:00:00`).getTime() + (Date.now() - t0));
  const server = await startTestServer({ now, bankPickLegacy: true }); const api = apiOf(await loginAdmin(server));
  const ok = async (ad, pr) => { const r = await pr; if (!(r.status >= 200 && r.status < 300)) throw new Error(`${ad}: ${r.status} ${JSON.stringify(r.data ?? r.error).slice(0, 400)}`); return r.data; };
  return { server, api, ok, gun: x => { g = x; t0 = Date.now(); }, kapat: () => server.close(),
    cari: async (name, type = "customer") => (await ok("cari", api.post(`${W}accounts`, { name, type, registeredOn: "2026-01-01" }))).id,
    c: C => ok("cari oku", api.get(`${W}accounts/${C}`)), k: id => ok("kart oku", api.get(`${W}plans/${id}`)),
    kayit: async (C, kind, amount, date, ek = {}) => (await ok(kind, api.post(`${W}accounts/${C}/entries`, { kind, amount: String(amount), date, method: "cash", similarOk: true, cashForce: true, note: ek.note || kind, ...ek }))).entryId,
    fat: (C, date, lines, payment = {}, ek = {}) => ok("fatura", api.post(`${W}invoices`, { kind: "sale", accountId: C, issueDate: date, lines, payment: { cash: [], cheques: [], endorse: [], rest: "open", ...payment }, force: true, cashForce: true, similarOk: true, ...ek })),
  };
}
const L = (name, qty, unitPrice, vatRate = 0, ek = {}) => ({ name, unit: "Adet", qty, unitPrice, discountRate: 0, vatRate, ...ek });
const T = {
  async indirim() {
    const P = await ac("2026-11-05"); const C = await P.cari("Ahmet"); await P.kayit(C, "debt", 12000, "2026-11-05");
    const k = await P.ok("kart", P.api.post(`${W}plans`, { name: "Mobilya", registeredOn: "2026-11-05", total: "12000", accountId: C, mode: "auto", count: "6", firstDue: "2026-12-20", coversBalance: true })); const id = k.id ?? k.plan.id;
    P.gun("2026-12-08"); await P.ok("ödeme", P.api.post(`${W}plans/${id}/entries`, { kind: "in", amount: "2000", method: "cash", date: "2026-12-08", similarOk: true, cashForce: true }));
    P.gun("2026-12-10"); const d = await P.api.put(`${W}plans/${id}`, { total: "10800" }); const y = async not => { const kk = await P.k(id), cc = await P.c(C); const wa = (await P.ok("hatırlatma", P.api.post(`${W}whatsapp/targets`, { ids: [C] }))).recipients[0]; console.log(`  ${not}: kart Toplam ${TL(kk.totals.total)} Kalan ${TL(kk.totals.remaining)} | cari bakiye ${TL(cc.totals.balance)} gecikmiş ${TL(cc.totals.overdueDebt)} | hatırlatmada geciken ${TL(wa?.overdue?.amount)} | taksitler ${kk.items.map(i => `${TL(i.amount)}→${TL(i.remaining)}`).join(" · ")}`); };
    console.log("  Düzenle → Toplam 10.800:", d.status); await y("indirimden sonra");
    for (const [gun, t] of [["2026-12-20", 0], ["2027-01-20", 2000], ["2027-02-20", 2000], ["2027-03-20", 2000], ["2027-04-20", 2000], ["2027-05-20", 800]]) { P.gun(gun); if (t) await P.ok(`tahsilat ${gun}`, P.api.post(`${W}plans/${id}/entries`, { kind: "in", amount: String(t), method: "cash", date: gun, similarOk: true, cashForce: true })); }
    P.gun("2027-05-28"); await y("kart bittikten sonra (28 Mayıs)"); await P.kapat();
  },
  async indirimAlacak() {
    const P = await ac("2026-11-05"); const C = await P.cari("Ahmet"); await P.kayit(C, "debt", 12000, "2026-11-05");
    const k = await P.ok("kart", P.api.post(`${W}plans`, { name: "Mobilya", registeredOn: "2026-11-05", total: "12000", accountId: C, mode: "auto", count: "6", firstDue: "2026-12-20", coversBalance: true })); const id = k.id ?? k.plan.id;
    P.gun("2026-12-08"); await P.ok("ödeme", P.api.post(`${W}plans/${id}/entries`, { kind: "in", amount: "2000", method: "cash", date: "2026-12-08", similarOk: true, cashForce: true }));
    P.gun("2026-12-10"); await P.kayit(C, "credit", 1200, "2026-12-10", { reason: "discount", note: "İndirim" }); const kk = await P.k(id), cc = await P.c(C);
    console.log(`  Alacak Yaz 1.200: kart Kalan ${TL(kk.totals.remaining)} cari ${TL(cc.totals.balance)} | ${kk.items.map(i => `${TL(i.amount)}→${TL(i.remaining)}`).join(" · ")}`); await P.kapat();
  },
  async kartGeri() {
    const P = await ac("2026-11-01"); const C = await P.cari("Ayşe"); await P.kayit(C, "debt", 900, "2026-11-01"); P.gun("2026-11-02");
    const k = await P.ok("kart", P.api.post(`${W}plans`, { name: "Taksit", registeredOn: "2026-11-02", total: "900", accountId: C, mode: "auto", count: "3", firstDue: "2026-12-01", coversBalance: true })); const id = k.id ?? k.plan.id;
    P.gun("2026-11-05"); await P.kayit(C, "in", 300, "2026-11-05"); const b1 = (await P.c(C)).totals.balance; await P.ok("sil", P.api.del(`${W}plans/${id}`)); const r = await P.api.post("/api/admin/trash/restore", { id: `plan:${id}` });
    console.log(`  borç 900, 300 ödendi (bakiye ${TL(b1)}), kart silindi → Geri Yükle: ${r.status} ${r.error || r.data?.message || ""}`); await P.kapat();
  },
  async faturaGeri() {
    const P = await ac("2026-10-01"); const C = await P.cari("Ali"); const I = (await P.ok("ürün", P.api.post(`${W}stock`, { name: "Masa", unit: "Adet", salePrice: "1200" }))).id; await P.ok("giriş", P.api.post(`${W}stock/${I}/moves`, { kind: "in", qty: "30", unitPrice: "500", pay: "none", date: "2026-09-15" }));
    const f = await P.fat(C, "2026-10-01", [{ ...L("", 10, 1200), itemId: I }], { cash: [{ method: "cash", amount: 2000 }], rest: "installments", installments: { count: 5, firstDue: "2026-11-01", everyMonths: 1 } });
    P.gun("2026-11-20"); const oku = async not => { const c = await P.c(C); const kasa = (await P.ok("kasa", P.api.get(`${W}cash?method=all`))).entries.reduce((n, e) => n + (e.kind === "in" ? 1 : -1) * Number(e.amount), 0); const st = (await P.ok("stok", P.api.get(`${W}stock`))).items[0]; const ff = (await P.ok("fat", P.api.get(`${W}invoices?tab=all&limit=50`))).invoices.map(x => `${x.number} ${x.status}`).join(", "); console.log(`  ${not}: bakiye ${TL(c.totals.balance)} gecikmiş ${TL(c.totals.overdueDebt)} Kasa ${TL(kasa)} stok ${st.qty} kart ${c.plans.length} fatura [${ff}]`); };
    await oku("silmeden önce"); await P.ok("sil", P.api.del(`${W}invoices/${f.id}?force=1&cashForce=1&reason=Yanlışlıkla`)); await oku("silinince"); const cop = (await P.ok("silinenler", P.api.get("/api/admin/trash"))).find(x => x.ref === f.id || x.id.endsWith(`:${f.id}`)); const r = await P.api.post("/api/admin/trash/restore", { id: cop.id, cashForce: true }); console.log("  Geri Yükle:", r.status, r.data?.message || r.error); await oku("geri yüklenince"); await P.kapat();
  },
  async stokGeri() {
    const P = await ac("2026-10-01"); const C = await P.cari("Ali"); const I = (await P.ok("ürün", P.api.post(`${W}stock`, { name: "Vida", unit: "Adet", salePrice: "10" }))).id; await P.ok("giriş", P.api.post(`${W}stock/${I}/moves`, { kind: "in", qty: "10", unitPrice: "5", pay: "none", date: "2026-09-15" })); const m = (await P.ok("satış", P.api.post(`${W}stock/${I}/moves`, { kind: "out", qty: "4", unitPrice: "250", pay: "account", accountId: C, date: "2026-10-01" }))).moveId;
    const b0 = (await P.c(C)).totals.balance; await P.ok("hareket sil", P.api.del(`${W}stock/${I}/moves/${m}?force=1`)); await P.ok("cari sil", P.api.del(`${W}accounts/${C}`)); const cop = await P.ok("silinenler", P.api.get("/api/admin/trash")); const h = cop.find(x => !x.id.startsWith("account:")); if (!h) { console.log("  Silinenler:", JSON.stringify(cop).slice(0, 400)); } const r = await P.api.post("/api/admin/trash/restore", { id: h.id }); const r2 = await P.api.post("/api/admin/trash/restore", { id: `account:${C}` });
    console.log(`  satış 1.000 (bakiye ${TL(b0)}) → ikisi silindi → satış geri: ${r.status} ${r.data?.message || r.error} → cari geri: ${r2.status} → bakiye ${TL((await P.c(C)).totals.balance)}`); await P.kapat();
  },
};
for (const [ad, f] of Object.entries(T)) { if (suz && !suz.split(",").includes(ad)) continue; console.log(`## ${ad}`); try { await f(); } catch (e) { console.log("  HATA", String(e.message).slice(0, 500)); } }
process.exit(0);
