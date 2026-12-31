// Ana oturum doğrulaması: Değersiz (6. iş) ve şüpheliden sonra eski tarihli borç; yetkisiz kullanıcı (11. iş)
process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
const [agac] = process.argv.slice(2);
const { startTestServer, loginAdmin, createUser } = await import(`${agac}/test/helpers.mjs`);
const { apiOf } = await import(`${agac}/test/banka-210-ortak.mjs`);
const W = "/api/workspace/"; const TL = v => Number(v || 0).toLocaleString("tr-TR", { maximumFractionDigits: 2 });
let g = "2026-04-01", t0 = Date.now(); const gun = x => { g = x; t0 = Date.now(); }; const now = () => new Date(new Date(`${g}T10:00:00`).getTime() + (Date.now() - t0));
const server = await startTestServer({ now, bankPickLegacy: true }); const api = apiOf(await loginAdmin(server));
const ok = async (ad, pr) => { const r = await pr; if (!(r.status >= 200 && r.status < 300)) throw new Error(`${ad}: ${r.status} ${JSON.stringify(r.data ?? r.error).slice(0, 400)}`); return r.data; };
const cari = async name => (await ok("cari", api.post(`${W}accounts`, { name, type: "customer", registeredOn: "2026-01-01" }))).id;
const fat = (C, date, lines, ek = {}) => ok("fatura", api.post(`${W}invoices`, { kind: "sale", accountId: C, issueDate: date, lines, payment: { cash: [], cheques: [], endorse: [], rest: "open", ...(ek.vade ? { dueDate: ek.vade } : {}) }, force: true, cashForce: true, similarOk: true, ...ek.govde }));
const L = (qty, unitPrice, vatRate) => ({ name: "Hizmet", unit: "Adet", qty, unitPrice, discountRate: 0, vatRate });
const bak = async C => Number((await ok("c", api.get(`${W}accounts/${C}`))).totals.balance);
const kdv191 = async () => { const { trial } = await ok("mizan", api.get(`${W}ledger`)); const a = trial.accounts.find(x => String(x.code) === "391"); return a ? `391 borç ${TL(a.debit)} alacak ${TL(a.credit)} kalan ${TL(a.balance)}` : "391 yok"; };
// 6. iş
{ const C = await cari("Mert"); const f = await fat(C, "2026-04-01", [L(10, 100, 20)]); await ok("borç", api.post(`${W}accounts/${C}/entries`, { kind: "debt", amount: "5000", date: "2026-04-01", dueDate: "2026-12-01", note: "elden borç", similarOk: true }));
  gun("2026-09-01"); await ok("şüpheli", api.post(`${W}accounts/${C}/doubtful`, { amount: "1200", date: "2026-09-01", reason: "other" })); const d = (await ok("ş", api.get(`${W}accounts/${C}/doubtful`))).records.find(x => x.status === "open");
  await ok("değersiz", api.post(`${W}accounts/${C}/doubtful/${d.id}/write-off`, { amount: "1200", date: "2026-09-01", vatShare: true })); const b1 = await bak(C), k1 = await kdv191();
  gun("2026-10-05"); const o = await ok("oku", api.get(`${W}invoices/${f.id}`)); const r = await api.post(`${W}invoices`, { kind: "sale_return", accountId: C, originalId: f.id, issueDate: "2026-10-05", lines: [{ originLineId: o.lines[0].id, ...L(5, 100, 20) }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true, cashForce: true });
  console.log(`6) 1.200 fatura (KDV 200) değersiz + 5.000 başka borç: bakiye ${TL(b1)}, ${k1} | 600 iade: ${r.status} ${r.error || ""} → bakiye ${TL(await bak(C))}, ${await kdv191()}`); }
// 13/7-1.11-6
{ gun("2026-11-10"); const C = await cari("Selim"); await fat(C, "2026-11-10", [L(10, 500, 20)], { vade: "2026-11-15" }); await fat(C, "2026-11-10", [L(10, 500, 10)], { vade: "2026-11-20" }); gun("2026-12-01"); await ok("şüpheli", api.post(`${W}accounts/${C}/doubtful`, { amount: "11500", date: "2026-12-01", reason: "other" })); const d = (await ok("ş", api.get(`${W}accounts/${C}/doubtful`))).records.find(x => x.status === "open");
  gun("2026-12-12"); await ok("eski borç", api.post(`${W}accounts/${C}/entries`, { kind: "debt", amount: "5000", date: "2026-11-10", dueDate: "2026-11-11", note: "unutulmuş", similarOk: true })); gun("2026-12-20");
  const w = await ok("değersiz", api.post(`${W}accounts/${C}/doubtful/${d.id}/write-off`, { amount: "11500", date: "2026-12-20", vatShare: true })); const db = server.app.store.get("SELECT vat_minor AS p FROM account_entries WHERE account_id = ? AND source = 'doubtful' ORDER BY rowid DESC", C); console.log(`13/6) 6.000 (KDV 1.000) + 5.500 (KDV 500) dava; eski tarihli 5.000 sonradan; 11.500 değersizin KDV payı ${TL((db?.p || 0) / 100)}`); }
// 11. iş
{ gun("2026-12-21"); const C = await cari("Hasan"); const k = await ok("kart", api.post(`${W}plans`, { name: "Araba Taksidi", registeredOn: "2026-12-21", total: "7777", accountId: C, mode: "auto", count: "7", firstDue: "2027-01-21" }));
  const c = apiOf(await createUser(server, api.client, { username: "kisi", role: "personel" })); const u = (await ok("u", api.get("/api/admin/users"))).find(x => x.username === "kisi"); const gr = await api.client.patch(`/api/admin/users/${u.id}`, { grants: { add: [], remove: ["plans.view", "plans.collect"] } });
  const p1 = await c.get(`${W}plans`), a = await c.get(`${W}accounts/${C}`), l = await c.get(`${W}accounts`); console.log(`11) yetki kaldırma ${gr.status}; Taksit Takibi ${p1.status}; cari kartı ${a.status}: plans alanı ${JSON.stringify(a.data?.plans || []).slice(0, 260)}; ekstre satırı ${JSON.stringify((a.data?.ledger || []).map(x => `${x.note} ${x.debit}`)).slice(0, 200)}; listede kart adı geçiyor mu ${JSON.stringify(l.data).includes("Araba Taksidi")}`); }
server.close(); process.exit(0);
