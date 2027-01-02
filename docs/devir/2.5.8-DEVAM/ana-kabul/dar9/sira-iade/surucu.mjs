// node surucu.mjs <ağaç> <kip: acik|kilit|devir|kalk> <tarihce.json> <cikti.json>
import fs from "node:fs";
const [tree, kip, girdi, cikti] = process.argv.slice(2);
const { boot } = await import(`${tree}/test/banka-210-ortak.mjs`);
const { islemler, saat, hucreKurus, kurus } = await import(`${tree}/test/fixtures/para-254-ortak.mjs`);
const { devret } = await import(`${tree}/test/fixtures/ikiz-255-ortak.mjs`);
const { createLogger } = await import(`${tree}/server/lib/logger.mjs`);
const H = JSON.parse(fs.readFileSync(girdi, "utf8")); // { ad: [op…] }
const OKU = process.env.OKU ? process.env.OKU.split(",") : ["2026-11-20", "2027-01-20", "2027-02-20", "2027-05-12"];
const s = saat("2026-09-01");
const side = await boot({ log: createLogger("silent"), now: s.now });
const out = {};
let seri = 0;
try {
  const company = (await side.api.post("/api/companies", { name: "Dar" })).data.company.id;
  const p = islemler(side.api, company);
  const O = {};
  for (const [ad, ops] of Object.entries(H)) O[ad] = { ad: `Cari ${ad}`, C: await p.cari(`Cari ${ad}`, ops.some(x => x.k === "exp") ? "other" : "customer"), f: {}, e: {}, k: {}, i: {}, hata: [], oku: {} };
  const inv = async (o, x, kind, payment) => {
    const r = await p.ok(kind, side.api.post(p.w("invoices"), { kind, accountId: o.C, issueDate: x.d, ...(kind === "purchase" ? { number: `A${++seri}` } : {}), lines: [{ name: "Hizmet", qty: x.amt / 10, unitPrice: 10, discountRate: 0, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "open", ...payment, ...(x.due ? { dueDate: x.due } : {}) }, force: true, cashForce: true }));
    const f = await p.ok("oku", side.api.get(p.w(`invoices/${r.id}`)));
    o.f[x.id] = { id: r.id, line: f.lines[0].id, kind, no: f.number, fiyat: 10 };
    if (f.planId) o.k[x.id] = f.planId;
  };
  const urun = {};
  const F = {
    sale: (o, x) => inv(o, x, "sale", x.cash ? { cash: [{ method: "cash", amount: x.cash }] } : {}),
    purchase: (o, x) => inv(o, x, "purchase", x.cash ? { cash: [{ method: "cash", amount: x.cash }] } : {}),
    salei: (o, x) => inv(o, { ...x, due: "" }, "sale", { rest: "installments", installments: { count: x.n, firstDue: x.first, everyMonths: 1 } }),
    cover: async (o, x) => { const { id } = await p.ok("kart", side.api.post(p.w("plans"), { name: o.ad, registeredOn: x.d, total: String(x.amt), accountId: o.C, mode: "manual", coversBalance: true })); o.k[x.id] = id; for (const [v, t] of x.items) await p.ok("taksit", side.api.post(p.w(`plans/${id}/items`), { dueDate: v, amount: String(t) })); },
    in: async (o, x) => { o.e[x.id] = (await p.kayit(o.C, "in", x.amt, x.d, { method: x.m || "cash", ...(x.f ? { invoiceId: await hedef(o, x.f) } : {}) })).entryId; },
    out: async (o, x) => { o.e[x.id] = (await p.kayit(o.C, "out", x.amt, x.d, { method: x.m || "cash", ...(x.f ? { invoiceId: await hedef(o, x.f) } : {}) })).entryId; },
    kin: (o, x) => p.karttan(o.C, x.amt, x.d, o.k[x.c]),
    exp: async (o, x) => { o.e[x.id] = (await p.kayit(o.C, "out", x.amt, x.d, { expense: true, expenseCode: "rent" })).entryId; },
    credit: async (o, x) => { o.e[x.id] = (await p.kayit(o.C, "credit", x.amt, x.d, x.due ? { dueDate: x.due } : {})).entryId; },
    debt: async (o, x) => { o.e[x.id] = (await p.kayit(o.C, "debt", x.amt, x.d, x.due ? { dueDate: x.due } : {})).entryId; },
    chin: (o, x) => p.ok("çek", side.api.post(p.w("cheques"), { direction: "in", instrument: "cheque", accountId: o.C, amount: String(x.amt), issueDate: x.d, dueDate: x.due, serialNo: `C${++seri}`, bank: "Ziraat" })),
    chout: (o, x) => p.ok("çek", side.api.post(p.w("cheques"), { direction: "out", instrument: "cheque", accountId: o.C, amount: String(x.amt), issueDate: x.d, dueDate: x.due, serialNo: `C${++seri}`, bank: "Ziraat" })),
    ret: async (o, x) => { o.i[x.id] = await p.iade(o.C, o.f[x.f], x.d, x.amt / 10); },
    cancel: (o, x) => p.iptal(o.i[x.r] || o.f[x.r].id),
    redit: (o, x) => p.ok("iade düzenle", side.api.post(p.w(`invoices/${o.i[x.r]}/edit`), { kind: "sale_return", accountId: o.C, originalId: o.f[x.f].arsiv || o.f[x.f].id, issueDate: x.gun, lines: [{ originLineId: o.f[x.f].line, name: "Hizmet", qty: String(x.amt / 10), unit: "Adet", price: "10", discountRate: "0", vatRate: "0" }], payment: { cash: [], rest: "open" }, force: true, cashForce: true, stockForce: true })),
    stin: async (o, x) => stok(o, x, "in", "return"),
    stout: async (o, x) => stok(o, x, "out", "preturn"),
    mahsup: (o, x) => p.mahsup(o.f[x.s].id, "invoice", o.f[x.p].id, x.amt, x.d),
    doubt: (o, x) => p.supheli(o.C, x.amt, x.d),
    writeoff: (o, x) => p.degersiz(o.C, x.amt, x.d),
    del: (o, x) => p.ok("sil", side.api.del(p.w(`accounts/${o.C}/entries/${o.e[x.e]}?cashForce=1`))),
  };
  const hedef = async (o, fid) => { const r = (await p.secici(o.C, o.f[fid].kind)).find(row => row.no === o.f[fid].no); if (!r) throw new Error("seçicide yok"); return r.id; };
  const stok = async (o, x, kind, reason) => {
    urun.id ||= (await p.ok("ürün", side.api.post(p.w("stock"), { name: "Mal", unit: "Adet", unitPrice: "10", openingQty: "100000", openingCash: false, openingDate: "2026-09-01" }))).id;
    await p.ok("stok", side.api.post(p.w(`stock/${urun.id}/moves`), { kind, reason, qty: String(x.amt / 10), unitPrice: "10", pay: "account", accountId: o.C, date: x.d, force: true }));
  };
  const oku = async gun => {
    const acik = {};
    for (const o of Object.values(O)) {
      const r = await p.rapor("acik-faturalar", `account=${o.C}`);
      const col = ad => r.headers.indexOf(ad);
      for (const row of r.rows) acik[row[col("Fatura No")]] = hucreKurus(row[col("Kalan")]) / 100;
    }
    const dues = (await p.ok("takvim", side.api.get(p.w("dues")))).items;
    const vtr = await p.ok("vt", side.api.get(p.w("overview/vade-takip?preset=open&limit=5000"))); const vt = vtr.rows; if (!oku.y) { oku.y = 1; console.log("vt", vt.length, JSON.stringify(vtr).replace(/"rows":\[.*?\]/, "").slice(0, 300)); }
    const kisi = {};
    for (const [ad, liste] of [["tk", dues], ["vt", vt]]) for (const x of liste) { const k = x.person || x.party; if (/^cheque/.test(x.source)) continue; ((kisi[k] ||= {})[ad] ||= []).push(`${x.dueDate || x.date} ${(x.kind === "payable" || x.direction === "out" ? -1 : 1) * Number(x.amount)}`); }
    for (const o of Object.values(O)) {
      const c = await p.ok("cari", side.api.get(p.w(`accounts/${o.C}`)));
      const k = {};
      for (const [id, plan] of Object.entries(o.k)) { const r2 = await side.api.get(p.w(`plans/${plan}`)); k[id] = r2.status === 200 ? r2.data.items.map(i => `${i.dueDate.slice(5)}:${Number(i.remaining)}`).join(",") : `yok${r2.status}`; }
      const f = {};
      for (const [id, v] of Object.entries(o.f)) f[id] = o.k[id] ? "kart" : acik[v.no] || 0;
      o.oku[gun] = { bak: c.totals.balance, gec: c.totals.overdueDebt, hat: c.totals.reminderDebt, f, k, tk: (kisi[o.ad]?.tk || []).sort(), vt: (kisi[o.ad]?.vt || []).sort(), ...(Object.values(H[o.ad.slice(5)]).some(x => x.k === "exp") ? { ent: (c.entries || c.ledger || []).filter(e => e.source === "expense").reduce((a, e) => a + Number(e.amount ?? e.debit ?? 0), 0) } : {}) };
    }
  };
  const gunler = [...new Set([...Object.values(H).flat().map(x => x.d), ...OKU, "2027-01-05"])].sort();
  for (const gun of gunler) {
    s.gun(gun);
    const yap = async erken => { for (const [ad, ops] of Object.entries(H)) for (const x of ops) if (x.d === gun && Boolean(x.once) === erken) { try { await F[x.k](O[ad], x); } catch (err) { O[ad].hata.push(`${x.d} ${x.k} ${x.id || ""}: ${String(err.message).slice(0, 220)}`); } } };
    await yap(true);
    if (gun === "2027-01-05") {
      if (kip === "devir") { await devret(side.api, company); for (const o of Object.values(O)) for (const f of Object.values(o.f)) f.arsiv ||= `arsiv:2026:${f.id}`; }
      else if (kip === "kilit" || kip === "kalk") await p.kilit("2026-12-31");
    }
    await yap(false);
    if (kip === "kalk" && gun === OKU.at(-1)) await p.kilit("");
    if (OKU.includes(gun)) await oku(gun);
  }
  try { await p.mutabakat("son"); } catch (err) { out["#mutabakat"] = String(err.message).slice(0, 900); }
  for (const [ad, o] of Object.entries(O)) out[ad] = { hata: o.hata, ...o.oku };
} finally { await side.server.close(); }
fs.writeFileSync(cikti, JSON.stringify(out, null, 1));
console.log("bitti", kip, Object.keys(H).length, "hatalı", Object.values(out).filter(o => o.hata?.length).length, out["#mutabakat"] || "");
