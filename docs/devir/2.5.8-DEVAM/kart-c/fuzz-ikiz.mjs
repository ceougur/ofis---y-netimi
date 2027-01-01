// node fuzz-ikiz.mjs <ağaç> <tohum> <adet> [işlemler]  — her borç kendi kartında. K: kartlar kısmen / hiç bölünmüş. T: aynı dizi, bölünmemiş pay borcun kendi vadesinde TEK taksit (bugün de doğru sayan yol).
// Kâhin (elle, koddan bağımsız): bütün borç kartlarda → açık kartların Kalan toplamı = max(0, bakiye). İkiz: Gecikmiş ve kart kart sayılar aynı.
import fs from "node:fs";
const [agac, tohum, adet, isl = "in,in,in,alacak,alis,stokiade,iade,insil,stoksil"] = process.argv.slice(2);
const { boot } = await import(`${agac}/test/banka-210-ortak.mjs`);
const { islemler, saat } = await import(`${agac}/test/fixtures/para-254-ortak.mjs`);
const { rng } = await import(`${agac}/test/mutabakat/motor.mjs`);
const { createLogger } = await import(`${agac}/server/lib/logger.mjs`);
const s = saat("2026-09-01"); const side = await boot({ log: createLogger("silent"), now: s.now });
const company = (await side.api.post("/api/companies", { name: "Deneme" })).data.company.id;
const p = islemler(side.api, company); const { api, w, ok } = p;
const gun = n => new Date(Date.UTC(2026, 8, 1) + n * 86400000).toISOString().slice(0, 10);
const urun = (await ok("ürün", api.post(w("stock"), { name: "Defter", unit: "Adet", unitPrice: "10", openingQty: "100000", openingCash: false, openingDate: "2026-09-01" }))).id;
const R = rng(Number(tohum)); const LIST = isl.split(",");
const C = [];
for (let n = 0; n < Number(adet); n++) {
  const kartSay = R.int(1, 10) < 9 ? 2 : 3; const adim = []; let k = 1; const vade = new Set();
  const say = kartSay; const yer = R.int(0, 2); // ara tahsilat olasılığı
  for (let i = 0; i < say; i++) {
    const t = R.int(3, 60) * 10; let v; do v = R.int(60, 200); while (vade.has(v)); vade.add(v);
    adim.push({ k: k += 1, a: R.chance(0.6) ? "borc" : "fatura", t, v });
    const bol = R.chance(0.15) ? t : R.chance(0.15) ? 0 : Math.floor(t * R.int(1, 9) / 100) * 10; const c = bol >= 20 ? R.int(1, 2) : bol ? 1 : 0; const tak = [];
    let ilk = Math.max(k + 2, R.int(10, 58)); let kalan = bol; for (let j = 0; j < c; j++) { const x = j === c - 1 ? kalan : Math.floor(kalan / 20) * 10; if (x > 0) { tak.push([ilk, x]); kalan -= x; ilk += R.int(5, 60); } }
    adim.push({ k: k += 1, a: "kart", t, v, tak });
    if (yer === 1 && i < say - 1 && R.chance(0.5)) adim.push({ k: k += 1, a: "in", t: R.int(1, 30) * 10 });
  }
  if (process.env.ONCE) { const bb = adim.filter(x => x.a !== "kart"), kk = adim.filter(x => x.a === "kart"); adim.length = 0; let z = 1; for (const x of [...bb, ...kk]) adim.push({ ...x, k: z += 1 }); k = z; }
  if (process.env.KARTSIZ) adim.push({ k: k += 1, a: R.chance(0.5) ? "borc" : "fatura", t: R.int(3, 60) * 10, v: R.int(20, 200) });
  for (let j = R.int(1, 5); j > 0; j--) adim.push({ k: k += R.int(1, 12), a: R.pick ? R.pick(LIST) : LIST[R.int(0, LIST.length - 1)], t: R.int(1, 50) * 10, r: R.int(0, 9), oran: R.int(1, 10) / 10 });
  for (const kim of ["K", "T"]) if (!process.env.TEK || process.env.TEK.split(",").includes(String(n))) C.push({ n, kim, adim, C: await p.cari(`Cari ${n} ${kim}`), b: [], f: [], k: [], h: [], m: [], red: [] });
}
const dene = async (o, ad, pr) => { const r = await pr; if (r.status !== 200) { o.red.push(`${ad}:${r.status}:${r.data?.code || ""}`); return null; } return r.data; };
async function yap(o, x) {
  const d = gun(x.k); const sec = l => l[x.r % l.length];
  const entry = (kind, t, ek = {}) => dene(o, kind, api.post(w(`accounts/${o.C}/entries`), { kind, amount: String(t), date: d, note: kind, method: "cash", similarOk: true, cashForce: true, ...ek }));
  switch (x.a) {
    case "borc": { const r = await entry("debt", x.t, { dueDate: gun(x.v) }); if (r) o.b.push({ id: r.entryId }); return; }
    case "fatura": o.f.push({ ...(await p.fatura(o.C, d, x.t / 10, { rest: "open" }, { fiyat: 10, vade: gun(x.v) })), t: x.t }); return;
    case "alis": { const r = await dene(o, "alis", api.post(w("invoices"), { kind: "purchase", accountId: o.C, issueDate: d, number: `A${o.C.slice(-9)}-${x.k}`, lines: [{ name: "H", qty: x.t / 10, unitPrice: 10, discountRate: 0, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true, cashForce: true })); if (r) (o.al ||= []).push(r.id ?? r.invoice?.id); return; }
    case "mahsup": case "mahsupyeni": {
      if (!o.f.length) return; const f = sec(o.f);
      if (x.a === "mahsupyeni" || !o.al?.length) await yap(o, { ...x, a: "alis" });
      const alisId = o.al?.[x.r % o.al.length]; if (!alisId) return;
      const [f0, a0] = [await ok("aday", api.get(w(`invoices/${f.id}/offsets`))), await ok("aday", api.get(w(`invoices/${alisId}/offsets`)))];
      const y = Math.floor(Math.min(Number(f0.open), Number(a0.open)) / 10) * 10; o.say = (o.say || 0) + (y > 0); if (!(y > 0)) return;
      await dene(o, "mahsup", api.post(w(`invoices/${f.id}/offsets`), { counterType: "invoice", counterId: alisId, amount: String(y), date: d })); return; }
    case "mahsupsil": { if (!o.al?.length) return; const id = o.al[x.r % o.al.length]; for (const z of (await ok("aday", api.get(w(`invoices/${id}/offsets`)))).offsets) await dene(o, "mahsupsil", api.del(w(`invoices/${id}/offsets/${z.id}`))); return; }
    case "kart": {
      const r = await dene(o, "kart", api.post(w("plans"), { name: "K", registeredOn: d, total: String(x.t), accountId: o.C, mode: "manual", coversBalance: true })); if (!r) return; o.k.push(r.id);
      const kalan = x.t - x.tak.reduce((a, [, t]) => a + t, 0);
      for (const [v, t] of o.kim === "T" && kalan > 0 ? [...x.tak, [x.v, kalan]] : x.tak) await dene(o, "taksit", api.post(w(`plans/${r.id}/items`), { dueDate: gun(v), amount: String(t) })); return; }
    case "in": { const r = await entry("in", x.t); if (r) o.h.push(r.entryId); return; }
    case "alacak": await entry("credit", x.t); return;
    case "karttan": if (o.k.length) await dene(o, "karttan", api.post(w(`plans/${sec(o.k)}/entries`), { kind: "in", amount: String(x.t), method: "cash", date: d, similarOk: true, cashForce: true })); return;
    case "stokiade": { const r = await dene(o, "stokiade", api.post(w(`stock/${urun}/moves`), { kind: "in", reason: "return", qty: String(x.t / 10), unitPrice: "10", pay: "account", accountId: o.C, date: d })); if (r) o.m.push(r.moveId); return; }
    case "stoksil": if (o.m.length) { const i = x.r % o.m.length; await dene(o, "stoksil", api.del(w(`stock/${urun}/moves/${o.m.splice(i, 1)[0]}?cashForce=1&force=1`))); } return;
    case "insil": if (o.h.length) { const i = x.r % o.h.length; await dene(o, "insil", api.del(w(`accounts/${o.C}/entries/${o.h.splice(i, 1)[0]}?cashForce=1`))); } return;
    case "borcsil": if (o.b.length) { const i = x.r % o.b.length; await dene(o, "borcsil", api.del(w(`accounts/${o.C}/entries/${o.b.splice(i, 1)[0].id}?cashForce=1`))); } return;
    case "iade": if (o.f.length) { const f = sec(o.f); await dene(o, "iade", api.post(w("invoices"), { kind: "sale_return", accountId: o.C, originalId: f.id, issueDate: d, lines: [{ originLineId: f.line, name: "Hizmet", qty: Math.max(1, Math.floor(f.t / 10 * x.oran)), unitPrice: 10, discountRate: 0, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true, cashForce: true })); } return;
    case "iptal": if (o.f.length) { const i = x.r % o.f.length; const [f] = o.f.splice(i, 1); await dene(o, "iptal", api.post(w(`invoices/${f.id}/cancel`), { reason: "x", force: true, cashForce: true, stockForce: true })); } return;
  }
}
const son = Math.max(...C.flatMap(o => o.adim.map(x => x.k)));
for (let g = 1; g <= son; g++) { const is = C.filter(o => o.adim.some(x => x.k === g)); if (!is.length) continue; s.gun(gun(g)); for (const o of is) for (const x of o.adim) if (x.k === g) await yap(o, x); }
for (const g of [70, 110, 150, 205]) { s.gun(gun(Math.max(g, son + 1))); for (const o of C) { const c = await ok("c", api.get(w(`accounts/${o.C}`))); (o.gec ||= []).push(Number(c.totals.overdueDebt)); o.bak = Number(c.totals.balance); } }
process.env.DBGON = "1"; for (const o of C) { if (process.env.DBG) console.log("== ", o.n, o.kim); o.kart = []; o.top = 0; for (const id of o.k) { const k = await ok("k", api.get(w(`plans/${id}`))); const t = k.totals; if (k.status === "active") o.top += Number(t.remaining); o.kart.push([t.total, t.paid, t.returned || 0, t.nettedNote || 0, t.nettedBuy || 0, t.remaining].map(Number).join("/")); } }
const cikti = {}; let kKalan = 0, kGec = 0, kKart = 0, say = 0, tKalan = 0;
for (let i = 0; i < C.length; i += 2) {
  const [o, t] = [C[i], C[i + 1]]; if (o.red.some(x => x.startsWith("kart:"))) { cikti[o.n] = { atla: "kart reddi" }; continue; } if (o.red.join() !== t.red.join()) { cikti[o.n] = { atla: `${o.red.join()} ↔ ${t.red.join()}` }; continue; } say++;
  const y = { kalan: Math.abs(o.top - Math.max(0, o.bak)) > 0.005, gec: o.gec.join() !== t.gec.join() || o.bak !== t.bak, kart: o.kart.join() !== t.kart.join() };
  if (Math.abs(t.top - Math.max(0, t.bak)) > 0.005) tKalan++;
  kKalan += y.kalan; kGec += y.gec; kKart += y.kart;
  cikti[o.n] = { ...y, bak: o.bak, gec1: o.gec.join(), gecT: t.gec.join(), kart1: o.kart.join(" "), kartT: t.kart.join(" "), adim: o.adim.map(x => `${x.k}:${x.a} ${x.t}${x.v ? ` v${x.v}` : ""}${x.tak ? ` [${x.tak.map(z => z.join(":")).join(" ")}]` : ""}${x.a === "iade" ? ` r${x.r}×${x.oran}` : x.r !== undefined ? ` r${x.r}` : ""}`).join(" · "), red: o.red.join() };
}
console.log(`tohum ${tohum}: ölçülen ${say} (atlanan ${Object.keys(cikti).length - say}) | Kalan toplamı ≠ bakiye ${kKalan} (ikizde ${tKalan}) | Gecikmiş ≠ ikiz ${kGec} | kart sayıları ≠ ikiz ${kKart} ${JSON.stringify(globalThis.GEC || {})}`);
if (process.env.DOK) fs.writeFileSync(process.env.DOK, JSON.stringify(cikti, null, 0));
side.server.close(); process.exit(0);
