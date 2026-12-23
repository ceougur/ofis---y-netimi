// E1-4, E1-5, E1-7, E1-8, B2: iki sürümde yan yana (API). Kullanım: node yeni.mjs <veri adı>
import { readFileSync } from "node:fs";
import { K } from "/root/destek-ortam/s10/arac/kit.mjs";
const k = await new K(readFileSync(`/root/destek-ortam/s10/deneme/sunucu-${process.argv[2]}.url`, "utf8").trim()).giris();
const W = "/api/workspace", B = `${W}/bank`;
const dene = async (ad, is) => { try { await is(); } catch (e) { console.log(ad, "HATA", e.message.slice(0, 500)); } };
const fat = async id => { const g = await k.g_(`${W}/invoices/${id}`); return g.invoice || g; };
const cari = async id => { const g = await k.g_(`${W}/accounts/${id}`); return g; };
const govde = f => ({ kind: f.kind, scenario: f.scenario, accountId: f.accountId, originalId: "", issueDate: f.issueDate, issueTime: f.issueTime || "10:00", profile: f.profile || "KAGIT", currency: "TRY", rate: "", pricesIncludeVat: false, discountRate: "0", number: f.number, note: f.note || "",
  lines: f.lines.map(l => ({ itemId: l.itemId || "", name: l.name, code: l.code || "", unit: l.unit, qty: String(l.qty), unitPrice: String(l.unitPrice), discountRate: String(l.discountRate || 0), vatRate: String(l.vatRate || 0), originLineId: "", expenseCode: "" })), force: true });
// E1-4: iki kişi aynı faturayı düzenler
await dene("E1-4", async () => {
  const c = await k.cari("Ege Yapı", {}); const f0 = await k.fatura(c, "2026-12-01", "2026-12-20", 500); const f = await fat(f0.id);
  const ikinci = govde(f); const birinci = govde(f); birinci.lines[0].unitPrice = "640";
  const pay = f.payment || {}; for (const g of [birinci, ikinci]) { g.dueDate = f.dueDate || "2026-12-20"; g.payment = { cash: [], cheques: [], endorse: [], rest: "open", dueDate: g.dueDate }; }
  const a = await k.i("POST", `${W}/invoices/${f0.id}/edit`, birinci, true); const s1 = (await cari(c)).totals.balance;
  ikinci.note = "Aralık teslimi"; const b = await k.i("POST", `${W}/invoices/${f0.id}/edit`, ikinci, true); const s2 = (await cari(c)).totals.balance;
  console.log("E1-4 birinci", a.s, "borç", s1, "| ikinci (yalnız not)", b.s, "borç", s2, a.s >= 400 ? JSON.stringify(a.j).slice(0, 200) : "");
});
// E1-5: çekin yalnız vadesi / no'su düzeltilir
await dene("E1-5", async () => {
  const c = await k.cari("Deniz Mobilya", {}); await k.borc(c, "2026-12-01", 1000, "2026-12-20");
  const r = await k.cek(c, "2026-12-02", "2027-02-17", "400,40", { bank: "Akbank Kızılay" }); const q = r.cheque || r;
  const not = async () => ((await cari(c)).entries || []).filter(e => /Çek/.test(e.note || e.label || e.description || "")).map(e => e.note || e.label || e.description);
  const once = await not(); const g = await k.i("PUT", `${W}/cheques/${q.id}`, { dueDate: "2027-02-19", serialNo: "AK-900", bank: "Akbank Kızılay", drawer: "", note: "" }, true);
  console.log("E1-5 önce", JSON.stringify(once), "| düzelt", g.s, "| sonra", JSON.stringify(await not()));
});
// E1-7: iki POS; faturanın formu posId göndermez
await dene("E1-7", async () => {
  const h = await k.p(`${B}/accounts`, { bankName: "Ziraat", name: "Vadesiz", kind: "demand", currency: "TRY", openingBalance: "1000", openingDate: "2026-11-02", usePos: true }); const H = (h.account || h).id;
  for (const ad of ["Ziraat POS", "Garanti POS"]) { const p = await k.i("POST", `${B}/pos`, { name: ad, accountId: H, openingDate: "2026-11-02", rates: [{ installments: 1, rate: "2,5", valorDays: 1 }, { installments: 3, rate: "6", valorDays: 1 }] }, true); if (p.s >= 400) console.log("POS", ad, p.s, JSON.stringify(p.j).slice(0, 260)); }
  const c = await k.cari("Pos Müşterisi", {}); const f = await k.fatura(c, "2026-12-01", "2026-12-20", 500);
  const r = await k.i("POST", `${W}/accounts/${c}/entries`, { kind: "in", amount: "60", method: "card", date: "2026-12-05", note: "", invoiceId: f.id, similarOk: true }, true);
  console.log("E1-7 fatura formunun gövdesi (POS seçilmeden)", r.s, r.s >= 400 ? (r.j.error?.message || r.j.message || JSON.stringify(r.j)).slice(0, 200) : "yazıldı");
});
// E1-8: Alacak Yaz ve faturanın Açık'ı
await dene("E1-8", async () => {
  const c = await k.cari("Kaya Cafe", {}); await k.borc(c, "2026-12-01", 200, "2026-12-02"); const f = await k.fatura(c, "2026-12-05", "2026-12-06", 500);
  await k.p(`${W}/accounts/${c}/entries`, { kind: "credit", amount: "61,20", date: "2026-12-05", note: "İskonto", similarOk: true }); await k.tahsil(c, "2026-12-06", 300, { similarOk: true });
  const t = (await cari(c)).totals; const x = await fat(f.id); console.log("E1-8 bakiye", t.balance, "gecikmiş", t.overdueDebt, "| faturada Açık", x.open ?? x.openAmount ?? x.remaining);
});
// B2: taksitli faturanın fiyatı düzeltilince kart
await dene("B2", async () => {
  const c = await k.cari("Ege Lokanta", {}); const f0 = await k.fatura(c, "2026-12-05", "2026-12-12", 839.94, { pay: { cash: [], cheques: [], endorse: [], rest: "installments", installments: { count: 3, firstDue: "2026-12-12", everyMonths: 1 } } });
  const f = await fat(f0.id); const plan = f.planId || f.plan?.id || (await k.g_(`${W}/plans?limit=50`)).plans?.find(p => p.accountId === c)?.id;
  const oku = async ad => { const g = await k.g_(`${W}/plans?limit=50`); const p = (g.plans || g.rows || []).find(p => p.accountId === c); const d = await k.g_(`${W}/plans/${p.id}`); const q = d.plan || d; console.log(ad.padEnd(22), (d.items || q.items).map(i => `${i.dueDate} ${i.amount} ${i.note || ""}`).join(" | "), "| not:", q.note, "| tel:", q.phone, "| grup:", q.groupName ?? q.group ?? ""); return { p, d }; };
  const { p, d } = await oku("B2 ilk"); const it = d.items || d.plan.items;
  const u = await k.i("PUT", `${W}/plans/${p.id}/items/${it[1].id}`, { dueDate: "2027-01-25", amount: it[1].amount, note: "söz verdi", rowVersion: it[1].rowVersion }, true); if (u.s >= 400) console.log("taksit", u.s, JSON.stringify(u.j).slice(0, 300));
  const pp = (await k.g_(`${W}/plans/${p.id}`)); const v = await k.i("PUT", `${W}/plans/${p.id}`, { note: "kefil: Ali", rowVersion: (pp.plan || pp).rowVersion }, true); if (v.s >= 400) console.log("kart", v.s, JSON.stringify(v.j).slice(0, 300));
  await oku("B2 elle düzenlenmiş");
  const g = govde(await fat(f0.id)); g.lines[0].unitPrice = "851.94"; g.payment = { cash: [], cheques: [], endorse: [], rest: "installments", installments: { count: 3, firstDue: "2026-12-12", everyMonths: 1 } };
  const e = await k.i("POST", `${W}/invoices/${f0.id}/edit`, g, true); if (e.s >= 400) console.log("düzenle", e.s, JSON.stringify(e.j).slice(0, 400));
  await oku("B2 fiyat değişince");
});
