import { islemler, sirketAc, devir, canli, acilislar, yenileBaslat, bitir, oturum, at, klasor, dosyaAc, yaz, kisa, removeTestDir } from "./ort.mjs";
import { H } from "./ort.mjs";
let D;
const secili = (process.env.HUCRE || "").split(",").filter(Boolean);
const HH = (kod, ad, gun, f) => (secili.length && !secili.includes(kod) ? null : H(`${kod} ${ad}`, async () => { D = await dosyaAc(gun, { surum: "v2.5.4" }); try { await f(); } finally { await D.close(); removeTestDir(D.yer.root); } }));
const yeniD = async () => { await D.close(); removeTestDir(D.yer.root); D = await dosyaAc("2026-10-01", { surum: "v2.5.4" }); };
const bak = async (C) => { const t = (await D.oku(`accounts/${C}`)).totals; return `bakiye ${t.balance} gecikmiş ${t.overdueDebt}`; };
const gid = p => D.satirlar("SELECT amount, kind, gl_reason AS tur FROM account_entries WHERE source = 'expense' AND source_id = ?", p).map(r => r.amount);
const eid = r => r.entry?.id || r.entryId || r.id;
const muh = async () => { const r = await D.oku("ledger/integrity"); return r.ok ? "mutabakat yeşil" : `KIRMIZI ${kisa(r.checks.filter(c => c.ok === false), 400)}`; };
const mal = async M => ({ kirmizi: await muh() });


const kasa = async () => (await D.oku("cash")).totals.balance;

const K = "2026-12-31";
const kur = async ({ iade, normal, tumSupheli }) => { await D.close(); removeTestDir(D.yer.root); D = await dosyaAc("2026-10-01", { surum: "v2.5.4" }); const M = await D.cari("Davalık"); const f1 = await D.fatura(M, "2026-10-01", { net: 1000, qty: 10 }); D.gun("2026-10-02"); const f2 = await D.fatura(M, "2026-10-02", { net: 500, qty: 5 });
  if (iade) { D.gun("2026-10-05"); const s = (await D.oku(`invoices/${f1}`)).lines[0].id; await D.yaz("iade", "invoices", { kind: "sale_return", accountId: M, issueDate: "2026-10-05", originalId: f1, lines: [{ name: "Hizmet", qty: 4, unitPrice: 100, discountRate: 0, vatRate: 0, originLineId: s }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true }); }
  D.gun("2026-10-06"); await D.supheli(M, iade ? 1100 : 1500, "2026-10-06"); if (normal) { D.gun("2026-10-08"); await D.fatura(M, "2026-10-08", { net: 400, qty: 4 }); } return { M, f1, f2, kalan: iade ? 600 : 1000 }; };
const sup = async M => { const { records } = await D.oku(`accounts/${M}/doubtful`); return `şüpheli ${records.reduce((s, r) => s + (r.status === "open" ? r.remainingMinor : 0), 0) / 100}`; };

await HH("DÇ2", "çek büyütme: iadesiz / iadeli × kilit", "2026-10-01", async () => {
  for (const iade of [false, true]) for (const kilit of ["yok", "önce çek sonra kilit", "önce kilit sonra çek"]) { const o = await kur({ iade, normal: false }); D.gun("2027-01-03"); if (kilit.startsWith("önce kilit")) await D.kilit(K);
    const c = await D.dene("cheques", { direction: "in", instrument: "cheque", amount: String(o.kalan), issueDate: "2027-01-03", dueDate: "2027-03-01", accountId: o.M, serialNo: "C1", bank: "Z", invoiceId: o.f1 }); if (c.status !== 200) { yaz("çek", c.status, c.error); continue; } D.gun("2027-01-05"); if (kilit.startsWith("önce çek")) await D.kilit(K); D.gun("2027-01-10"); const cc = await D.oku(`cheques/${c.data.id}`);
    const r = await D.dene(`cheques/${c.data.id}`, { ...(cc.cheque || cc), amount: String(o.kalan + 200) }, "put"); const f = await D.oku(`invoices/${o.f1}`); yaz(iade ? "iadeli" : "iadesiz", "· kilit", kilit, "·", o.kalan, "→", o.kalan + 200, r.status, r.code || "", (r.error || "").slice(0, 200), await bak(o.M), await sup(o.M), "fatura açık", f.open, await muh()); }
});
