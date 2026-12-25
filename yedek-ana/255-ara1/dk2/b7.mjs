import { islemler, sirketAc, devir, canli, acilislar, yenileBaslat, bitir, oturum, at, klasor, dosyaAc, yaz, kisa, removeTestDir } from "./ort.mjs";
import { H } from "./ort.mjs";
let D;
const secili = (process.env.HUCRE || "").split(",").filter(Boolean);
const HH = (kod, ad, gun, f) => (secili.length && !secili.includes(kod) ? null : H(`${kod} ${ad}`, async () => { D = await dosyaAc(gun); try { await f(); } finally { await D.close(); removeTestDir(D.yer.root); } }));
const yeniD = async () => { await D.close(); removeTestDir(D.yer.root); D = await dosyaAc("2026-10-01"); };
const bak = async (C) => { const t = (await D.oku(`accounts/${C}`)).totals; return `bakiye ${t.balance} gecikmiş ${t.overdueDebt}`; };
const gid = p => D.satirlar("SELECT amount, kind, gl_reason AS tur FROM account_entries WHERE source = 'expense' AND source_id = ?", p).map(r => r.amount);
const eid = r => r.entry?.id || r.entryId || r.id;
const muh = async () => { const r = await D.oku("ledger/integrity"); return r.ok ? "mutabakat yeşil" : `KIRMIZI ${kisa(r.checks.filter(c => c.ok === false), 400)}`; };
const mal = async M => ({ kirmizi: await muh() });


const kasa = async () => (await D.oku("cash")).totals.balance;

const K = "2026-12-31";
const kur = async ({ iade, normal, tumSupheli }) => { await D.close(); removeTestDir(D.yer.root); D = await dosyaAc("2026-10-01"); const M = await D.cari("Davalık"); const f1 = await D.fatura(M, "2026-10-01", { net: 1000, qty: 10 }); D.gun("2026-10-02"); const f2 = await D.fatura(M, "2026-10-02", { net: 500, qty: 5 });
  if (iade) { D.gun("2026-10-05"); const s = (await D.oku(`invoices/${f1}`)).lines[0].id; await D.yaz("iade", "invoices", { kind: "sale_return", accountId: M, issueDate: "2026-10-05", originalId: f1, lines: [{ name: "Hizmet", qty: 4, unitPrice: 100, discountRate: 0, vatRate: 0, originLineId: s }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true }); }
  D.gun("2026-10-06"); await D.supheli(M, iade ? 1100 : 1500, "2026-10-06"); if (normal) { D.gun("2026-10-08"); await D.fatura(M, "2026-10-08", { net: 400, qty: 4 }); } return { M, f1, f2, kalan: iade ? 600 : 1000 }; };
const sup = async M => { const { records } = await D.oku(`accounts/${M}/doubtful`); return `şüpheli ${records.reduce((s, r) => s + (r.status === "open" ? r.remainingMinor : 0), 0) / 100}`; };
for (const iade of [true, false]) for (const normal of [false, true]) await HH(`D-${iade ? "iadeli" : "iadesiz"}-${normal ? "normal borçlu" : "normal borçsuz"}`, "faturanın kalanından 200 fazla tahsilat, kilitli / kilitsiz", "2026-10-01", async () => {
  for (const kilit of [true, false]) { const o = await kur({ iade, normal }); D.gun("2027-01-05"); if (kilit) await D.kilit(K); D.gun("2027-01-10"); const pay = (a, inv) => D.dene(`accounts/${o.M}/entries`, { kind: "in", amount: String(a), date: "2027-01-10", method: "cash", similarOk: true, cashForce: true, ...(inv ? { invoiceId: inv } : {}) });
    const r = await pay(o.kalan + 200, o.f1); yaz(kilit ? "KİLİTLİ" : "kilitsiz", o.kalan + 200, r.status, r.code || "", (r.error || "").slice(0, 330), await bak(o.M), await sup(o.M));
    if (r.status !== 200) { const a = await pay(o.kalan, o.f1), b = await pay(200); yaz("  böl:", a.status, b.status, b.error || "", await bak(o.M), await sup(o.M)); } yaz("  ", await muh()); }
});
await HH("DÇ", "bağlı çekin tutarı kilitten sonra büyütülür", "2026-10-01", async () => {
  for (const iade of [true, false]) for (const normal of [true, false]) { const o = await kur({ iade, normal }); D.gun("2026-12-20"); const c = await D.yaz("çek", "cheques", { direction: "in", instrument: "cheque", amount: String(o.kalan), issueDate: "2026-12-20", dueDate: "2027-03-01", accountId: o.M, serialNo: "C1", bank: "Z", invoiceId: o.f1 });
    D.gun("2027-01-05"); await D.kilit(K); D.gun("2027-01-10"); const cc = await D.oku(`cheques/${c.id}`).catch(() => null); const r = await D.dene(`cheques/${c.id}`, { ...(cc?.cheque || cc || {}), amount: String(o.kalan + 200) }, "put"); yaz(iade ? "iadeli" : "iadesiz", normal ? "normal borçlu" : "normal borçsuz", r.status, (r.error || "").slice(0, 260), await bak(o.M), await sup(o.M), await muh()); }
});
