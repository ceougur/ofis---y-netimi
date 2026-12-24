// Devredilen yılın avansı: Devri Yenile oturumunda Karşılığını Yaz → yeni yılda kalem kapanır mı
import path from "node:path"; import { pathToFileURL } from "node:url";
const A = process.env.AGAC; const al = f => import(pathToFileURL(path.join(A, f)).href);
const { kos } = await al("test/fixtures/ikiz-255-ortak.mjs"); const { bitir, oturum, yenileBaslat } = await al("test/fixtures/d4c2-yenile-ortak.mjs"); const { islemler } = await al("test/fixtures/para-254-ortak.mjs");
const { ek } = await kos({ devirli: true, raporlu: false, okumalar: ["2027-01-20"],
  hucreler: { A: { adim: [["2026-12-10", async (p, o) => { o.T = await p.cari("Ev Sahibi", "other"); await p.kayit(o.T, "out", 900, "2026-12-10"); }]] }, B: { adim: [["2026-12-10", async (p, o) => { o.T = await p.cari("Kısmi", "supplier"); await p.kayit(o.T, "credit", 400, "2026-12-01"); await p.kayit(o.T, "out", 1000, "2026-12-10"); }]] } },
  sonra: async ({ p, O, side, company }) => {
    const oku = async ad => { const r = {}; for (const no of ["A", "B"]) { const k = await p.ok("kart", p.api.get(p.w(`accounts/${O[no].T}`))); r[no] = [k.totals.balance, k.entries.filter(e => ["out", "credit", "debt"].includes(e.kind)).map(e => `${e.kind} ${e.amount} ${e.date} ${e.note || ""}`)]; } const zil = (await p.ok("zil", p.api.get(p.w("dues")))).items.filter(i => [O.A.T, O.B.T].includes(i.accountId)).map(i => `${i.label} ${i.amount}`); console.log(ad, JSON.stringify(r), "zil", JSON.stringify(zil)); };
    await oku("yeni yıl, önce ");
    const job = await yenileBaslat(side.api, company); const o = islemler(side.api, company, url => oturum(url, company, job));
    const aday = await o.ok("adaylar", o.api.get(o.w("accounts/expense-candidates"))); console.log("oturumda adaylar", JSON.stringify(aday.items.map(i => [i.accountName, i.amount, i.code, i.reason])));
    const lock = await o.api.get(o.w("ledger/lock")); console.log("oturumun kilidi", JSON.stringify(lock.data).slice(0, 200));
    let yaz = aday.items.filter(i => !i.code);
    if (!yaz.length) { const k = await side.api.put(oturum("/api/admin/period-lock", company, job), { lockedUntil: "2026-10-31", force: true }); console.log("kilit açma", k.status); const a2 = await o.ok("adaylar", o.api.get(o.w("accounts/expense-candidates"))); console.log("kilit açılınca adaylar", JSON.stringify(a2.items.map(i => [i.accountName, i.amount, i.code, i.reason]))); yaz = a2.items.filter(i => !i.code); }
    const r = await o.api.post(o.w("accounts/expense-offsets"), { items: yaz.map(i => ({ entryId: i.entryId, amount: i.amount, expenseCode: "rent" })) }); console.log("oturumda yazım", r.status, JSON.stringify(r.data).slice(0, 300), r.error || "");
    const son = await bitir(side.api, job); console.log("Devri Yenile", son.state, JSON.stringify(son.nedenler || []).slice(0, 700)); if (son.state !== "done") await side.api.post(`/api/admin/devir/yenile/${job.id}/vazgec`, {});
    await oku("yeni yıl, sonra"); await p.mutabakat("sonra"); return 1;
  } });
process.exit(0);
