// Dar kontrol (motor 3): aynı rastgele dizi doğru programda ve bozuk programlarda (DK_BOZ) yürür; iptal sonrası sonuç YENİ (HEAD) ve ESKİ (8a7711c32) model kuralına verilir.
// Kullanım: node test/dkm3-ikiz.mjs <tohum> <sn> [bozuk listesi | yok]
import "./fixtures/surec-saati-sabah.mjs";
import { readFileSync } from "node:fs";
import { loginAdmin, startTestServer } from "./helpers.mjs";
import * as yeniM from "./mutabakat/motor.mjs";
import * as eskiM from "./mutabakat/dkm3-eski-motor.mjs";
const { addDays, motorNow, rng } = yeniM;
const kes = f => { const s = readFileSync(new URL(f, import.meta.url), "utf8"); return s.slice(s.indexOf("  async function trimCovers("), s.indexOf("  // ---------- Fatura (v2.0.15)")); };
const G = { yeni: kes("./mutabakat/motor.mjs"), eski: kes("./mutabakat/dkm3-eski-motor.mjs") };
delete process.env.DK_BOZ;
// Öneri kuralı (yalnız ölçmek için): para üst sınırı bütün kart tahsilatlarını sayar (fazlası ve S206 ile kapanan kartınki dahil); yeni kartlardaki fazlalık küçülen borcun çekebileceğinden çok olamaz.
const parca = "Math.max(0, p.paid - p.total)"; if (G.yeni.split(parca).length !== 2) throw new Error("öneri uygulanamadı");
G.oneri = G.yeni.replace(/cash \+= p\.covers && !p\.invoiceId.*$/m, "cash += Math.max(0, p.paid) + (p.covers && !p.invoiceId ? Math.min(p.total, Math.max(0, p.paid)) : 0);");
if (G.oneri === G.yeni) throw new Error("öneri uygulanamadı");
const siki = (rows, bal, cash, gone = 0) => { if (!yeniM.coverSettled(rows, bal, cash, gone)) return false; const cut = rows.filter(x => x.now < x.was); if (!cut.length) return true; const en = Math.min(...cut.map(x => x.order)), own = x => Math.min(x.was, Math.max(0, x.paid)); return rows.filter(x => x.order > en).reduce((t, x) => t + x.now - Math.max(own(x), Math.min(x.now, x.shown || 0)), 0) <= cut.reduce((t, x) => t + x.was - x.now, 0) + gone; };
const s = await startTestServer({ bankPickLegacy: true, now: motorNow() });
const api = await loginAdmin(s), W = "/api/workspace", c100 = x => Math.round(Number(x) * 100);
const ok = async (ad, p) => { const r = await p; if (r.status !== 200) { const e = new Error(ad + " " + r.status + JSON.stringify(r.data).slice(0, 200)); e.ret = r.status; throw e; } return r.data.data ?? r.data; };
const gun = k => addDays(new Date(motorNow()).toISOString().slice(0, 10), -k);
const item = (await ok("ürün", api.post(W + "/stock", { name: "Ürün", unit: "Adet", salePrice: "10" }))).id;
await ok("stok", api.post(`${W}/stock/${item}/moves`, { kind: "in", qty: "9000000", unitPrice: "1", pay: "none", date: gun(100) }));
await ok("kasa", api.post(W + "/cash", { kind: "in", amount: "9000000", method: "cash", description: "x", date: gun(100) }));
const seed = Number(process.argv[2] || 1), R = rng(seed), son = Date.now() + Number(process.argv[3] || 60) * 1000;
const BOZ = process.argv[4] === "yok" ? [] : (process.argv[4] || "a,b,d,e,e2,h,i,j,k,l,m,s").split(",");
const oku = async id => { const d = await ok("cari", api.get(`${W}/accounts/${id}`)); return { b: c100(d.totals.balance), k: new Map(d.plans.map(p => [p.id, { total: c100(p.totals.total), paid: c100(p.totals.paid), left: c100(p.totals.remaining), own: c100(p.totals.ownPaid ?? p.totals.paid), s: p.status }])) }; };
let no = 0, serial = 0;
const cari = async () => ({ id: (await ok("cari", api.post(W + "/accounts", { name: `M${seed}-${++no}`, type: "customer", registeredOn: gun(100) }))).id, plans: [], inv: [], entries: [], cheques: [] });
// Bir işlemi bir carinin üstünde yürütür; modelin izleyeceği kayıtları tutar.
async function yurut(c, o) {
  const yeniKart = async extra => { const d = await oku(c.id); const id = [...d.k.keys()].find(x => !c.plans.some(p => p.id === x)); if (!id) throw new Error("kart yok"); c.plans.push({ id, order: c.plans.length + 1, paid: 0, inv: "", ...extra }); };
  if (o.t === "kartsat" || o.t === "sat") {
    await ok(o.t, api.post(`${W}/stock/${item}/moves`, { kind: "out", qty: String(o.tl), unitPrice: "1", pay: "account", accountId: c.id, date: gun(o.k), force: true, ...(o.t === "kartsat" ? { installments: o.ins } : {}) }));
    if (o.t === "kartsat") await yeniKart({ covers: true });
  } else if (o.t === "kart") { const r = await ok("kart", api.post(W + "/plans", { name: "x", accountId: c.id, total: String(o.tl), ...o.ins, registeredOn: gun(o.k), coversBalance: o.covers })); c.plans.push({ id: r.id, order: c.plans.length + 1, paid: 0, inv: "", covers: o.covers }); }
  else if (o.t === "fatura") {
    const f = await ok("fatura", api.post(W + "/invoices", { kind: "sale", accountId: c.id, issueDate: gun(o.k), lines: [{ itemId: item, name: "", qty: o.tl, unitPrice: 1, discountRate: 0, vatRate: 0, withholdingCode: "" }], payment: { cash: o.pesin ? [{ amount: o.pesin, method: "cash" }] : [], cheques: o.cek ? [{ instrument: "cheque", amount: o.cek, dueDate: gun(o.k - 30), serialNo: `S${++serial}`, bank: "Ziraat" }] : [], endorse: [], rest: o.ins ? "installments" : "open", ...(o.ins ? { installments: o.ins } : {}) }, force: true, cashForce: true }));
    const id = f.id || f.invoice?.id; c.inv.push({ id, seq: c.plans.length, issued: true, pesin: o.pesin || 0, cek: o.cek || 0, planId: f.plan?.id });
    if (o.ins) c.plans.push({ id: f.plan.id, order: c.plans.length + 1, paid: 0, inv: id, covers: true });
  } else if (o.t === "cari") { await ok(o.kind, api.post(`${W}/accounts/${c.id}/entries`, { kind: o.kind, amount: String(o.tl), method: "cash", date: gun(o.k), cashForce: true })); c.entries.push({ kind: o.kind, amount: o.tl * 100 }); }
  else if (o.t === "tahsil") { await ok("tahsil", api.post(`${W}/plans/${c.plans[o.p].id}/entries`, { kind: o.kind, amount: String(o.tl), method: "cash", date: gun(o.k), cashForce: true, overpay: true })); c.plans[o.p].paid += (o.kind === "in" ? 1 : -1) * o.tl * 100; c.plans[o.p].var = 1; }
  else if (o.t === "iade") await ok("iade", api.post(`${W}/stock/${item}/moves`, { kind: "in", reason: "return", qty: String(o.tl), unitPrice: "1", pay: "account", accountId: c.id, date: gun(o.k) }));
  else if (o.t === "ftiade") { const d = await ok("fatura", api.get(`${W}/invoices/${c.inv[o.f].id}`)); await ok("ftiade", api.post(W + "/invoices", { kind: "sale_return", originalId: d.id, accountId: c.id, issueDate: gun(o.k), lines: [{ originLineId: d.lines[0].id, qty: o.tl }], payment: { cash: o.pesin ? [{ amount: o.pesin, method: "cash" }] : [], cheques: [], endorse: [], rest: "open" }, force: true, cashForce: true })); c.inv[o.f].iade = 1; }
  else if (o.t === "kapat") { await ok("kapat", api.put(`${W}/plans/${c.plans[o.p].id}`, { status: "closed" })); c.plans[o.p].kapali = 1; }
  else if (o.t === "iptal") { await ok("iptal", api.post(`${W}/invoices/${c.inv[o.f].id}/cancel`, { reason: "x", force: true, cashForce: true })); c.inv[o.f].issued = false; }
}
async function hukum(ne, c, once, sonra, f) {
  const say = { adopted: 0, cut: 0 }; let olcu = null;
  const M = { entries: c.entries.map(e => ({ ...e, accountId: "c" })), cari: new Map([["c", sonra.b]]),
    cheques: new Map(c.inv.filter(v => v.issued && v.cek).map((v, i) => [i, { accountId: "c", direction: "in", amount: v.cek * 100 }])),
    invoices: new Map(c.inv.map(v => [v.id, { accountId: "c", status: v.issued ? "issued" : "cancelled", cashRows: v.pesin ? [{ kind: "in", amount: v.pesin * 100 }] : [] }])), plans: new Map() };
  for (const p of c.plans) {
    const o = once.k.get(p.id); if (!o) continue;
    if (p.inv === f.id) { if (p.var) M.plans.set(p.id, { accountId: "c", total: 0, paid: p.paid, covers: true, status: "closed", order: p.order, invoiceId: "" }); continue; }
    M.plans.set(p.id, { accountId: "c", total: o.total, paid: p.paid, covers: Boolean(p.covers), status: o.s, order: p.order, invoiceId: c.inv.some(v => v.id === p.inv && v.issued) ? p.inv : "" });
  }
  const K = ne === "eski" ? eskiM : ne === "oneri" ? { ...yeniM, coverSettled: siki } : yeniM, planLeft = p => Math.max(0, p.total - Math.max(0, p.paid));
  const fn = new Function("M", "shownPlans", "coverCuts", "coverSettled", "planLeft", "report", G[ne] + "\nreturn { settleCovers };")(M, async () => sonra.k, K.coverCuts, (...a) => { olcu = a; return K.coverSettled(...a); }, planLeft, { coverCancel: say });
  const adaylar = [...M.plans.entries()].filter(([, p]) => p.covers && !p.invoiceId && p.status === "active");
  const many = adaylar.length > 1; let gone = 0;
  for (const [id, m] of adaylar) if (m.order > f.seq) { const g = sonra.k.get(id); if (g.s === "closed" && g.total === g.own && g.own === m.paid) { m.status = "closed"; gone += m.total - g.total; m.total = g.total; } }
  await fn.settleCovers("c", many, gone);
  const fark = []; for (const [id, p] of M.plans) { const g = sonra.k.get(id); if (!g) fark.push(`${p.order} yok`); else if (g.total !== p.total || g.s !== p.status) fark.push(`kart ${p.order}: program ${g.total}${g.s === "closed" ? "K" : ""} model ${p.total}${p.status === "closed" ? "K" : ""}`); }
  return { gone, olcu, fark, many, benim: say.adopted, kart: adaylar.length };
}
const iz = d => [...d.k.values()].map(p => `${p.total}${p.s === "closed" ? "K" : ""}/${p.paid}`).join(" ");
const imza = d => [...d.k.values()].map(p => `${p.total}${p.s === "closed" ? "K" : ""}`).join(" ");
const T = { n: 0, ret: 0, cok: 0, kesen: 0, yeniKirmizi: 0, eskiKirmizi: 0, benim: 0, tur: {} }, B = Object.fromEntries(BOZ.map(b => [b, { etkili: 0, eski: 0, yeni: 0, yalnizEski: 0, yalnizYeni: 0 }])), orn = {}, ek = (ad, x) => { const l = orn[ad] ||= []; if (!l.length || x.ops.length < l[0].ops.length) l.unshift(x); };
while (Date.now() < son) {
  const c = await cari(), ops = []; let k = 90, evre = 0; const fSon = R.int(3, 9);
  const yap = async o => { try { await yurut(c, o); ops.push(o); return true; } catch (e) { if (e.ret !== 409 && e.ret !== 400) throw e; T.ret++; const m = o.t + " " + e.message.replace(/.*"error":"|[0-9.,₺]+/g, "").slice(0, 60); T.tur[m] = (T.tur[m] || 0) + 1; return false; } };
  const n = R.int(4, 12), az = R.chance(0.5);
  for (let i = 0; i < n; i++) {
    if (evre === 1 && i >= fSon) evre = 2; k = evre === 1 ? 20 : Math.max(evre ? 4 : 21, k - R.int(0, 8)); const z = R.int(1, 100), tl = az ? R.int(1, 12) * 100 : R.int(50, 1500), ins = { count: R.int(1, 4), firstDue: gun(k - R.int(0, 40)) };
    if (z <= 28 || !c.plans.length) await yap({ t: "kartsat", tl, ins, k });
    else if (z <= 33) await yap({ t: "sat", tl, k });
    else if (z <= 38) { const d = await oku(c.id); const free = Math.floor((d.b - [...d.k.values()].reduce((t, p) => t + p.left, 0)) / 100); if (free > 0) await yap({ t: "kart", covers: true, tl: Math.max(1, Math.min(free, tl)), ins, k }); }
    else if (z <= 41) await yap({ t: "kart", covers: false, tl, ins, k });
    else if (z <= 57 && evre < 2) { evre = 1; k = 20; const m = R.int(1, 5); await yap({ t: "fatura", tl, k, ...(m === 1 ? { pesin: Math.floor(tl / 2) } : m === 2 ? { cek: tl } : m === 3 ? { cek: Math.ceil(tl / 3), pesin: Math.floor(tl / 4) } : m === 4 && R.chance(0.5) ? { ins } : {}) }); }
    else if (z <= 75) await yap({ t: "cari", kind: R.pick(["in", "in", "credit", "out", "debt"]), tl, k });
    else if (z <= 90) { const p = R.int(0, c.plans.length - 1); await yap(R.chance(0.25) && c.plans[p].paid > 0 ? { t: "tahsil", p, kind: "out", tl: Math.min(tl, c.plans[p].paid / 100), k } : { t: "tahsil", p, kind: "in", tl, k }); }
    else if (z <= 94) await yap({ t: "iade", tl, k });
    else if (z <= 96 && c.inv.some(v => v.issued)) { evre = 2; k = 4; const f = R.pick(c.inv.map((v, i) => i).filter(i => c.inv[i].issued)); await yap({ t: "ftiade", f, tl: R.int(1, 50), k }); }
    else if (z <= 97) await yap({ t: "kapat", p: R.int(0, c.plans.length - 1), k });
    else if (c.inv.some(v => v.issued)) await yap({ t: "iptal", f: R.pick(c.inv.map((v, i) => i).filter(i => c.inv[i].issued)), k });
  }
  const acik = c.inv.map((v, i) => i).filter(i => c.inv[i].issued && !c.inv[i].iade); if (!acik.length) continue;
  const fi = R.pick(acik), once = await oku(c.id); if (!(await yap({ t: "iptal", f: fi, k }))) continue;
  const sonra = await oku(c.id), y = await hukum("yeni", c, once, sonra, c.inv[fi]), e = await hukum("eski", c, once, sonra, c.inv[fi]);
  const o3 = await hukum("oneri", c, once, sonra, c.inv[fi]); if (o3.fark.length) { T.oneriKirmizi = (T.oneriKirmizi || 0) + 1; ek("ONERI-KIRMIZI", { ops, once: iz(once), b: sonra.b, sonra: iz(sonra), fark: o3.fark }); }
  T.n++; if (y.many) T.cok++; const degisti = c.plans.some(p => p.covers && !p.inv && once.k.get(p.id)?.total !== sonra.k.get(p.id)?.total); if (degisti && y.many) T.kesen++; T.benim += y.benim;
  if (y.fark.length) { T.yeniKirmizi++; ek("YALANCI-KIRMIZI", { ops, once: iz(once), b: sonra.b, sonra: iz(sonra), fark: y.fark, eski: e.fark }); }
  if (e.fark.length) T.eskiKirmizi++;
  const art = (x, v = 1) => { T.tur[x] = (T.tur[x] || 0) + v; };
  if (y.many && degisti) { if (y.gone) art("S206 kapanan"); if (c.plans.some(p => p.paid)) art("karta tahsilatlı"); if (c.plans.some(p => p.covers && !p.inv && p.paid > (once.k.get(p.id)?.total ?? 0))) art("kart fazlası"); if (c.plans.some(p => p.covers && p.paid > 0 && sonra.k.get(p.id)?.s === "closed")) art("kapalı+tahsilatlı"); if (c.inv.some(v => v.cek && v.issued)) art("çekli"); if (ops.some(o => o.kind === "out")) art("para iadeli"); }
  if (y.olcu) { const [rows, bal, cash, gone] = y.olcu, st = (l, f) => l.reduce((t, x) => t + f(x), 0), own = x => Math.min(x.was, Math.max(0, x.paid)), cut = rows.filter(x => x.now < x.was), cnt = st(rows, x => x.now) - Math.max(0, bal), sh = st(rows, x => Math.max(own(x), Math.min(x.now, x.shown || 0))); art("coverSettled çağrısı");
    if (cut.length) { const en = Math.min(...cut.map(x => x.order)), yk = rows.filter(x => x.order > en), kes = st(cut, x => x.was - x.now) + gone; T.payCash = Math.min(T.payCash ?? 1e12, cash - cnt); T.payAlt = Math.min(T.payAlt ?? 1e12, cnt - sh); const kay = st(yk, x => x.now - Math.max(own(x), Math.min(x.now, x.shown || 0))) - kes; T.yeniKayma = Math.max(T.yeniKayma ?? -1e12, kay); T.toplamKayma = Math.max(T.toplamKayma ?? -1e12, cnt - sh - kes); }
    else T.payKesmeyen = Math.min(T.payKesmeyen ?? 1e12, Math.min(cash, sh + gone) - cnt); }
  if (!BOZ.length || !y.many || (!degisti && !R.chance(0.1))) continue;
  for (const b of BOZ) {
    const c2 = await cari(); for (const o of ops.slice(0, -1)) await yurut(c2, o);
    const o2 = await oku(c2.id); if (iz(o2) !== iz(once)) throw new Error("ikiz ayrıştı " + iz(o2) + " | " + iz(once));
    process.env.DK_BOZ = b; try { await yurut(c2, ops.at(-1)); } finally { delete process.env.DK_BOZ; }
    const s2 = await oku(c2.id); if (imza(s2) === imza(sonra)) continue;
    const y2 = await hukum("yeni", c2, o2, s2, c2.inv[fi]), e2 = await hukum("eski", c2, o2, s2, c2.inv[fi]), S = B[b];
    S.etkili++; if ((await hukum("oneri", c2, o2, s2, c2.inv[fi])).fark.length) S.oneri = (S.oneri || 0) + 1; if (y2.fark.length) S.yeni++; if (e2.fark.length) S.eski++;
    if (e2.fark.length && !y2.fark.length) { S.yalnizEski++; if (!e.fark.length) { S.yalnizEskiTemiz = (S.yalnizEskiTemiz || 0) + 1; ek("KACAN-" + b, { ops, once: iz(once), b: sonra.b, dogru: iz(sonra), bozuk: iz(s2), eski: e2.fark }); } }
    if (!e2.fark.length && y2.fark.length) S.yalnizYeni++;
  }
}
console.log("tohum", seed, JSON.stringify(T)); for (const [b, v] of Object.entries(B)) console.log(b, JSON.stringify(v));
for (const [ad, l] of Object.entries(orn)) for (const x of l.slice(0, 2)) console.log(ad, JSON.stringify(x));
await s.close(); process.exit(0);
