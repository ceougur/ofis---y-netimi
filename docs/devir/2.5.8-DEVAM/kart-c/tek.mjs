// node tek.mjs <ağaç> <tohum> <adet> [işlemler] — tek borç, tek kart. M: alış + Mahsup Et; A: aynı tutarda Alacak Yaz (karşılaştırılan yol). Bakiye, Gecikmiş (dört gün) ve taksitlerin kalanı aynı olmalı.
import fs from "node:fs";
const [agac, tohum, adet, isl = "mahsup,mahsup,in,karttan,taksite,alacak,iade,stokiade,insil,mahsupsil,karttansil,alis"] = process.argv.slice(2);
const { boot } = await import(`${agac}/test/banka-210-ortak.mjs`); const { islemler, saat } = await import(`${agac}/test/fixtures/para-254-ortak.mjs`);
const { rng } = await import(`${agac}/test/mutabakat/motor.mjs`); const { createLogger } = await import(`${agac}/server/lib/logger.mjs`);
const s = saat("2026-09-01"); const side = await boot({ log: createLogger("silent"), now: s.now });
const company = (await side.api.post("/api/companies", { name: "Deneme" })).data.company.id; const p = islemler(side.api, company); const { api, w, ok } = p;
const gun = n => new Date(Date.UTC(2026, 8, 1) + n * 86400000).toISOString().slice(0, 10);
const urun = (await ok("ürün", api.post(w("stock"), { name: "Defter", unit: "Adet", unitPrice: "10", openingQty: "100000", openingCash: false, openingDate: "2026-09-01" }))).id;
const R = rng(Number(tohum)); const LIST = isl.split(","); const C = [];
for (let n = 0; n < Number(adet); n++) {
  const adim = []; let k = 1; const t = R.int(20, 90) * 10, v = R.int(20, 200);
  adim.push({ k: k += 1, a: "fatura", t, v }); if (R.chance(0.2)) adim.push({ k: k += 1, a: "in", t: R.int(1, 10) * 10 });
  const once = adim.filter(x => x.a === "in").reduce((a, x) => a + x.t, 0); const T = t - once;
  const bol = R.chance(0.6) ? T : Math.floor(T * R.int(2, 9) / 100) * 10; const c = R.int(1, 4), tak = []; let ilk = R.int(8, 60), kalan = bol;
  for (let j = 0; j < c; j++) { const x = j === c - 1 ? kalan : Math.floor(kalan / 10 * R.int(2, 6) / 10) * 10; if (x > 0) { tak.push([ilk, x]); kalan -= x; } ilk += R.int(5, 50); }
  adim.push({ k: k += 1, a: "kart", t: T, tak });
  for (let j = R.int(2, 7); j > 0; j--) adim.push({ k: k += R.int(1, 14), a: j === 1 && !adim.some(x => x.a === "mahsup") ? "mahsup" : R.pick(LIST), t: R.int(1, 30) * 10, r: R.int(0, 9) });
  for (const kim of ["M", "A"]) if (!process.env.TEK || process.env.TEK.split(",").includes(String(n))) C.push({ n, kim, adim, C: await p.cari(`Cari ${n} ${kim}`), h: [], m: [], kt: [], red: [] });
}
const dene = async (o, ad, pr) => { const r = await pr; if (r.status !== 200) { o.red.push(`${ad}:${r.status}:${r.data?.code || ""}`); return null; } return r.data; };
const alisYap = (o, x, d) => dene(o, "alis", api.post(w("invoices"), { kind: "purchase", accountId: o.C, issueDate: d, number: `A${o.C.slice(-9)}-${x.k}`, lines: [{ name: "H", qty: x.t / 10, unitPrice: 10, discountRate: 0, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true, cashForce: true }));
async function yap(o, x) {
  const d = gun(x.k), entry = (kind, t, ek = {}) => dene(o, kind, api.post(w(`accounts/${o.C}/entries`), { kind, amount: String(t), date: d, note: kind, method: "cash", similarOk: true, cashForce: true, ...ek }));
  switch (x.a) {
    case "fatura": o.f = { ...(await p.fatura(o.C, d, x.t / 10, { rest: "open" }, { fiyat: 10, vade: gun(x.v) })), t: x.t }; return;
    case "kart": { const r = await dene(o, "kart", api.post(w("plans"), { name: "K", registeredOn: d, total: String(x.t), accountId: o.C, mode: "manual", coversBalance: true })); o.k = r?.id; for (const [v, t] of x.tak) await dene(o, "taksit", api.post(w(`plans/${o.k}/items`), { dueDate: gun(v), amount: String(t) })); return; }
    case "in": { const r = await entry("in", x.t); if (r) o.h.push(r.entryId); return; }
    case "alacak": await entry("credit", x.t); return;
    case "alis": await alisYap(o, x, d); return;
    case "karttan": case "taksite": { const kd = (await ok("k", api.get(w(`plans/${o.k}`)))); const itemId = x.a === "taksite" && kd.items.length ? kd.items[x.r % kd.items.length].id : undefined; const r = await dene(o, x.a, api.post(w(`plans/${o.k}/entries`), { kind: "in", amount: String(x.t), method: "cash", date: d, similarOk: true, cashForce: true, ...(itemId ? { itemId } : {}) })); if (r) o.kt.push(r.entryId || r.entry?.id || r.id); return; }
    case "karttansil": if (o.kt.length) await dene(o, "karttansil", api.del(w(`plans/${o.k}/entries/${o.kt.splice(x.r % o.kt.length, 1)[0]}?cashForce=1`))); return;
    case "insil": if (o.h.length) await dene(o, "insil", api.del(w(`accounts/${o.C}/entries/${o.h.splice(x.r % o.h.length, 1)[0]}?cashForce=1`))); return;
    case "stokiade": await dene(o, "stokiade", api.post(w(`stock/${urun}/moves`), { kind: "in", reason: "return", qty: String(x.t / 10), unitPrice: "10", pay: "account", accountId: o.C, date: d })); return;
    case "iade": await dene(o, "iade", api.post(w("invoices"), { kind: "sale_return", accountId: o.C, originalId: o.f.id, issueDate: d, lines: [{ originLineId: o.f.line, name: "Hizmet", qty: Math.max(1, Math.floor(x.t / 10)), unitPrice: 10, discountRate: 0, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true, cashForce: true })); return;
    case "mahsup": {
      const o2 = C.find(y => y.n === o.n && y.kim !== o.kim) || o;
      if (o.kim === "M") { const d0 = await ok("aday", api.get(w(`invoices/${o.f.id}/offsets`))); x.y = Math.min(x.t, Math.floor((Number(d0.open) || 0) / 10) * 10); if (!(x.y > 0)) { x.y = 0; return; } const a = await alisYap(o, { ...x, t: x.y }, d); const r = await dene(o, "mahsup", api.post(w(`invoices/${o.f.id}/offsets`), { counterType: "invoice", counterId: a.id, amount: String(x.y), date: d })); const l = await ok("aday", api.get(w(`invoices/${o.f.id}/offsets`))); o.m.push({ a: a.id, off: l.offsets.at(-1)?.id, hep: l.offsets.map(z => z.id) }); }
      else if (x.y > 0) { const r = await entry("credit", x.y); if (r) o.m.push(r.entryId); }
      return; }
    case "mahsupsil": if (o.m.length) { const [m] = o.m.splice(x.r % o.m.length, 1); if (o.kim === "A") await dene(o, "sil", api.del(w(`accounts/${o.C}/entries/${m}?cashForce=1`))); else { const l = await ok("aday", api.get(w(`invoices/${m.a}/offsets`))); for (const z of l.offsets) await dene(o, "sil", api.del(w(`invoices/${m.a}/offsets/${z.id}`))); await dene(o, "sil", api.post(w(`invoices/${m.a}/cancel`), { reason: "x", force: true, cashForce: true, stockForce: true })); } } return;
  }
}
const son = Math.max(...C.flatMap(o => o.adim.map(x => x.k)));
for (let g = 1; g <= son; g++) { const is = C.filter(o => o.adim.some(x => x.k === g)); if (!is.length) continue; s.gun(gun(g)); for (const o of is) for (const x of o.adim) if (x.k === g) await yap(o, x); }
for (const g of [60, 110, 150, 220]) { s.gun(gun(Math.max(g, son + 1))); for (const o of C) { const c = await ok("c", api.get(w(`accounts/${o.C}`))); (o.gec ||= []).push(Number(c.totals.overdueDebt)); o.bak = Number(c.totals.balance); } }
for (const o of C) { const k = await ok("k", api.get(w(`plans/${o.k}`))); o.durum = k.status; o.ks = k.items.map(i => Number(i.remaining)).join(","); o.top = Number(k.totals.remaining); o.sat = ["total", "paid", "returned", "nettedNote", "nettedBuy", "remaining"].map(a => Number(k.totals[a] || 0)).join("/"); }
const cik = {}; let say = 0, fg = 0, fk = 0, ft = 0, at = 0;
for (let i = 0; i < C.length; i += 2) { const [m, a] = [C[i], C[i + 1]]; if (m.red.join() !== a.red.join()) { at++; cik[m.n] = { atla: `${m.red} ↔ ${a.red}` }; continue; } say++; const y = { gec: m.gec.join() !== a.gec.join() || m.bak !== a.bak, ks: m.ks !== a.ks, top: Math.abs(m.top - Math.max(0, m.bak)) > 0.005 && m.durum === "active" }; fg += y.gec; fk += y.ks; ft += y.top;
  cik[m.n] = { ...y, bak: `${m.bak} ${a.bak}`, gecM: m.gec.join(), gecA: a.gec.join(), ksM: m.ks, ksA: a.ks, satM: m.sat, satA: a.sat, adim: m.adim.map(x => `${x.k}:${x.a} ${x.t}${x.y !== undefined ? `(${x.y})` : ""}${x.v ? ` v${x.v}` : ""}${x.tak ? ` [${x.tak.map(z => z.join(":")).join(" ")}]` : ""}${x.r !== undefined ? ` r${x.r}` : ""}`).join(" · "), red: m.red.join() }; }
console.log(`tohum ${tohum}: ölçülen ${say} atlanan ${at} | Gecikmiş/bakiye ≠ ${fg} | taksit kalanı ≠ ${fk} | kart Kalan ≠ bakiye ${ft}`);
if (process.env.DOK) fs.writeFileSync(process.env.DOK, JSON.stringify(cik));
side.server.close(); process.exit(0);
