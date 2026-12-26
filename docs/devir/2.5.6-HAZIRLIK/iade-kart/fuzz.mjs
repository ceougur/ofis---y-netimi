// Bağımsız rastgele yan yana üreteç (dk-para3-hesap). Kullanım: node fuzz.mjs <tohum> <cari sayısı> <adım> <sürümler,virgüllü> [cikti.json]
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { tmpdir } from "node:os";
const REPO = process.env.AGAC;
const { bootVersion } = await import(`${REPO}/test/guvenilirlik/surumler.mjs`);
const { at } = await import(`${REPO}/test/fixtures/devir-d4b2-ortak.mjs`);
const [tohum, adet, adimSayisi, surumler, cikti] = [Number(process.argv[2]), Number(process.argv[3]), Number(process.argv[4]), process.argv[5].split(","), process.argv[6]];
const SINIF = process.env.SINIF || "hepsi"; // hepsi | basit
let a = tohum >>> 0;
const r = () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const sec = d => d[Math.floor(r() * d.length)];
const K = v => Math.round((Number(v) || 0) * 100);
let gun = "2026-09-01", t0 = Date.now();
const now = () => new Date(new Date(`${gun}T10:00:00`).getTime() + (Date.now() - t0));
const ekle = (g, n) => new Date(Date.parse(`${g}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
const V = [];
for (const s of surumler) {
  const d = mkdtempSync(path.join(tmpdir(), "fz-"));
  const b = await bootVersion(s, { dataDir: path.join(d, "data"), backupDir: path.join(d, "yedek"), now, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
  const api = await b.login();
  const co = await api.post("/api/companies", { name: "Fuzz" });
  const sirket = co.data.company.id;
  V.push({ d, s, b, api, sirket, w: u => at(`/api/workspace/${u}`, sirket), adm: u => at(`/api/admin/${u}`, sirket), C: [] });
}
const iste = async (v, m, u, body) => { const res = await v.api[m](v.w(u), body); return { st: res.status, d: res.data, e: res.error || res.data?.error || "", c: res.code || res.data?.code || "" }; };
const bos = { cash: [], cheques: [], endorse: [] };
const line = (q, f) => ({ name: "Hizmet", qty: q, unitPrice: f, discountRate: 0, vatRate: 0 });
for (const v of V) { const u = await iste(v, "post", "stock", { name: "Defter", unit: "Adet", unitPrice: "100", openingQty: "100000", openingCash: false, openingDate: "2026-08-01" }); v.urun = u.d.id; }
// model durumu ortak; kimlikler sürüm başına
const M = [];
for (let i = 0; i < adet; i += 1) {
  M.push({ olay: [], i, ad: `Fz ${i}`, adim: [], sat: [], al: [], kart: [], kayit: [], para: [], cokKartIade: false, kirik: {} });
  for (const v of V) { const x = await iste(v, "post", "accounts", { name: `Fz ${i}`, type: "customer" }); v.C.push({ C: x.d.id, sat: [], al: [], kart: [], kayit: [], mah: [], don: [] }); }
}
const bulgular = []; const DOK = [];
const say = {};
const bulgu = (tip, m, ek) => { say[tip] = (say[tip] || 0) + 1; const k = `${tip}`; if (m.kirik[k]) return; m.kirik[k] = 1; bulgular.push({ tip, cari: m.i, adim: [...m.adim], ...ek }); };
const planId = d => d?.id ?? d?.plan?.id;
/** Aynı işi her sürümde yap; durumlar farklıysa bulgu. */
async function hep(m, f, etiket) {
  const out = [];
  for (const [n, v] of V.entries()) out.push(await f(v, v.C[m.i], n));
  const st = out.map(x => x.st);
  if (new Set(st).size > 1) bulgu(`durum:${etiket}`, m, { st, e: out.map(x => x.e).slice(0, 3) });
  return out;
}
const ILK = () => ekle(gun, sec([10, 30, 60, 120]));
const AD = {
  async fatura(m) { const q = sec([2, 3, 5, 9]); const vade = sec(["", "", ekle(gun, 20), ekle(gun, 90)]); const o = await hep(m, (v, c) => iste(v, "post", "invoices", { kind: "sale", accountId: c.C, issueDate: gun, lines: [line(q, 100)], payment: { ...bos, rest: "open", ...(vade ? { dueDate: vade } : {}) }, force: true, cashForce: true }), "fatura"); if (o.every(x => x.st === 200)) { for (const [n, v] of V.entries()) { const f = await iste(v, "get", `invoices/${o[n].d.id}`); v.C[m.i].sat.push({ id: o[n].d.id, line: f.d.lines[0].id }); } m.sat.push({ q, don: 0 }); } return `fatura ${q * 100} vade ${vade || "-"}`; },
  async taksitli(m) { const n0 = sec([2, 3]); const ilk = ILK(); const o = await hep(m, (v, c) => iste(v, "post", "invoices", { kind: "sale", accountId: c.C, issueDate: gun, lines: [line(6, 100)], payment: { ...bos, rest: "installments", installments: { count: n0, firstDue: ilk, everyMonths: 1 } }, force: true, cashForce: true }), "taksitli"); if (o.every(x => x.st === 200)) { for (const [n, v] of V.entries()) { const f = await iste(v, "get", `invoices/${o[n].d.id}`); v.C[m.i].sat.push({ id: o[n].d.id, line: f.d.lines[0].id }); v.C[m.i].kart.push(f.d.planId); } m.sat.push({ q: 6, don: 0, tak: 1 }); m.kart.push({ tur: "taksitli" }); } return `taksitli 600/${n0} ilk ${ilk}`; },
  async kart(m) { const T = sec([300, 600, 900, 1000]); const n0 = sec([1, 2, 3]); const ilk = ILK(); const o = await hep(m, (v, c) => iste(v, "post", "plans", { name: "YB", registeredOn: gun, total: String(T), accountId: c.C, mode: "auto", count: String(n0), firstDue: ilk, coversBalance: false }), "kart"); if (o.every(x => x.st === 200)) { V.forEach((v, n) => v.C[m.i].kart.push(planId(o[n].d))); m.kart.push({ tur: "yeni", T }); } return `kart ${T}/${n0} ilk ${ilk}`; },
  async mevcut(m) {
    const ilk = ILK(), n0 = sec([1, 2, 3]);
    const p = []; for (const v of V) p.push(await iste(v, "post", "plans", { name: "MB", registeredOn: gun, total: "9999999", accountId: v.C[m.i].C, mode: "auto", count: String(n0), firstDue: ilk, coversBalance: true }));
    const free = p.map(x => x.d?.free !== undefined ? K(x.d.free) : /borcu yok/.test(x.e) ? 0 : K((/borcu ([\d.,]+) TL/.exec(x.e)?.[1] || "0").replace(/\./g, "").replace(",", ".")));
    m.sinir = free; const en = Math.min(...free); if (en < 100) return `mevcut sınır ${free.map(x => x / 100)}`;
    const T = Math.max(100, Math.round(en * sec([1, 1, 0.5, 0.7]))) / 100;
    const o = await hep(m, (v, c) => iste(v, "post", "plans", { name: "MB", registeredOn: gun, total: String(T), accountId: c.C, mode: "auto", count: String(n0), firstDue: ilk, coversBalance: true }), "mevcut");
    if (o.every(x => x.st === 200)) { V.forEach((v, n) => v.C[m.i].kart.push(planId(o[n].d))); m.kart.push({ tur: "mevcut", T }); } return `mevcut ${T}/${n0} ilk ${ilk} (sınır ${free.map(x => x / 100)})`;
  },
  async kayitX(m, kind, tutar, ek = () => ({}), geri = 0) { const d = ekle(gun, -geri); const o = await hep(m, (v, c, n) => iste(v, "post", `accounts/${c.C}/entries`, { kind, amount: String(tutar), date: d, note: `${kind} ${tutar}`, method: "cash", similarOk: true, cashForce: true, ...ek(v, c, n) }), kind); if (o.every(x => x.st === 200)) { V.forEach((v, n) => v.C[m.i].kayit.push(o[n].d.entry?.id ?? o[n].d.id)); m.kayit.push({ kind, tutar }); m.olay.push({ n: kind, k: -1, t: tutar * 100, d }); m.olay.sort((x, y) => x.d < y.d ? -1 : x.d > y.d ? 1 : 0); } return o[0].st; },
  async bagsiz(m) { const t = sec([50, 150, 250, 400]); const g = sec([0, 0, 0, 2]); await AD.kayitX(m, "in", t, undefined, g); return `bağsız ${t}${g ? ` geri ${g}` : ""}`; },
  async bagli(m) { if (!m.sat.length) return "-"; const i = Math.floor(r() * m.sat.length); const t = sec([50, 100, 200]); const s = await AD.kayitX(m, "in", t, (v, c) => ({ invoiceId: c.sat[i].id })); return `bağlı f${i} ${t} ${s}`; },
  async alacak(m) { const t = sec([50, 120, 300]); const g = sec([0, 0, 0, 2]); await AD.kayitX(m, "credit", t, undefined, g); return `alacak ${t}${g ? ` geri ${g}` : ""}`; },
  async borcYaz(m) { const t = sec([70, 200]); await AD.kayitX(m, "debt", t); return `borçyaz ${t}`; },
  async odeme(m) { const t = sec([50, 100]); await AD.kayitX(m, "out", t); return `ödeme ${t}`; },
  async alis(m) { const f = sec([70, 130, 350]); const no = `A${m.i}-${m.al.length}-${gun}`; const o = await hep(m, (v, c) => iste(v, "post", "invoices", { kind: "purchase", number: no, accountId: c.C, issueDate: gun, lines: [line(1, f)], payment: { ...bos, rest: "open" }, force: true, cashForce: true }), "alis"); if (o.every(x => x.st === 200)) { V.forEach((v, n) => v.C[m.i].al.push({ id: o[n].d.id })); m.al.push({ f }); m.olay.push({ n: "buy", k: -1, t: f * 100, d: gun }); } return `alış ${f}`; },
  async mahsup(m) { if (!m.sat.length || !m.al.length) return "-"; const i = Math.floor(r() * m.sat.length), j = Math.floor(r() * m.al.length); const t = sec([50, 70, 130]); const o = await hep(m, (v, c) => iste(v, "post", `invoices/${c.sat[i].id}/offsets`, { counterType: "invoice", counterId: c.al[j].id, amount: String(t), date: gun }), "mahsup"); return `mahsup f${i} a${j} ${t} ${o[0].st}`; },
  async mahsupNot(m) { const L = m.kayit.map((k, n) => [k, n]).filter(([k]) => k.kind === "credit" && !k.sil); if (!m.sat.length || !L.length) return "-"; const i = Math.floor(r() * m.sat.length), [, j] = sec(L); const t = 50; const o = await hep(m, (v, c) => iste(v, "post", `invoices/${c.sat[i].id}/offsets`, { counterType: "entry", counterId: c.kayit[j], amount: String(t), date: gun }), "mahsupNot"); return `mahsupNot f${i} k${j} ${t} ${o[0].st} ${o[0].e.slice(0, 60)}`; },
  async karttan(m) { if (!m.kart.length) return "-"; const i = Math.floor(r() * m.kart.length); const t = sec([50, 100, 250, 400]); const it = sec([0, 0, 1]); const o = await hep(m, async (v, c) => { let itemId; if (it) { const k = await iste(v, "get", `plans/${c.kart[i]}`); itemId = k.d?.items?.at(-1)?.id; } return iste(v, "post", `plans/${c.kart[i]}/entries`, { kind: "in", amount: String(t), method: "cash", date: gun, ...(itemId ? { itemId } : {}), similarOk: true, cashForce: true }); }, "karttan"); if (o.every(x => x.st === 200)) m.olay.push({ n: "in", k: i, t: t * 100, d: gun }); return `karttan k${i} ${t}${it ? " son taksite" : ""} ${o[0].st}`; },
  async taksitIade(m) { if (!m.kart.length) return "-"; const i = Math.floor(r() * m.kart.length); const t = 50; const o = await hep(m, (v, c) => iste(v, "post", `plans/${c.kart[i]}/entries`, { kind: "out", amount: String(t), method: "cash", date: gun, similarOk: true, cashForce: true }), "taksitIade"); return `taksitİade k${i} ${t} ${o[0].st}`; },
  async iade(m) { const L = m.sat.map((s, n) => [s, n]).filter(([s]) => s.q - s.don > 0); if (!L.length) return "-"; const [s, i] = sec(L); const q = Math.min(s.q - s.don, sec([1, 2])); const o = await hep(m, (v, c) => iste(v, "post", "invoices", { kind: "sale_return", accountId: c.C, originalId: c.sat[i].id, issueDate: gun, lines: [{ originLineId: c.sat[i].line, ...line(q, 100) }], payment: { ...bos, rest: "open" }, force: true, cashForce: true }), "iade"); if (o.every(x => x.st === 200)) { s.don += q; if (m.kart.filter(k => k.tur === "mevcut").length > 1) m.cokKartIade = true; } return `iade f${i} ${q * 100} ${o[0].st}`; },
  async stokIade(m) { const q = sec([1, 2]); const o = await hep(m, (v, c) => iste(v, "post", `stock/${v.urun}/moves`, { kind: "in", reason: "return", qty: String(q), unitPrice: "100", pay: "account", accountId: c.C, date: gun }), "stokIade"); if (m.kart.filter(k => k.tur === "mevcut").length > 1) m.cokKartIade = true; return `stokİade ${q * 100} ${o[0].st}`; },
  async kayitSil(m) { const L = m.kayit.map((k, n) => [k, n]).filter(([k]) => !k.sil); if (!L.length) return "-"; const [k, i] = sec(L); const o = await hep(m, (v, c) => iste(v, "del", `accounts/${c.C}/entries/${c.kayit[i]}`), "kayitSil"); if (o[0].st === 200) k.sil = true; return `kayıtSil k${i} ${k.kind} ${k.tutar} ${o[0].st}`; },
  async kartSilGeri(m) { if (!m.kart.length) return "-"; const i = Math.floor(r() * m.kart.length); const o = await hep(m, (v, c) => iste(v, "del", `plans/${c.kart[i]}`), "kartSil"); if (o[0].st !== 200) return `kartSil k${i} ${o[0].st}`; const g = await hep(m, async (v, c) => { const x = await v.api.get(v.adm("trash")); const L = Array.isArray(x.data) ? x.data : x.data.items || x.data.rows || []; const o1 = L.find(z => z.id === `plan:${c.kart[i]}`); if (!o1) return { st: 0, e: "yok" }; const y = await v.api.post(v.adm("trash/restore"), { id: o1.id }); return { st: y.status, e: y.error || y.data?.error || "" }; }, "kartGeri"); if (g.some(x => x.st !== 200)) { m.kart[i].sil = true; if (new Set(g.map(x => x.st)).size > 1) m.kop = true; } return `kartSilGeri k${i} ${g.map(x => x.st)} ${g.at(-1).e.slice(0, 200)}`; },
  async kapat(m) { const L = m.kart.map((k, n) => [k, n]).filter(([k]) => !k.sil); if (!L.length) return "-"; const [k, i] = sec(L); const o = await hep(m, (v, c) => iste(v, "put", `plans/${c.kart[i]}`, { status: k.kapali ? "active" : "closed" }), "kapat"); if (o[0].st === 200) k.kapali = !k.kapali; return `${k.kapali ? "kapat" : "aç"} k${i} ${o[0].st}`; },
  async dagit(m) { const L = m.kart.map((k, n) => [k, n]).filter(([k]) => !k.sil && k.tur !== "taksitli"); if (!L.length) return "-"; const [, i] = sec(L); const n0 = sec([2, 4]); const ilk = ILK(); const o = await hep(m, (v, c) => iste(v, "post", `plans/${c.kart[i]}/distribute`, { count: n0, firstDue: ilk, everyMonths: 1 }), "dagit"); return `dağıt k${i} ${n0} ${ilk} ${o[0].st}`; },
  async taksitSil(m) { const L = m.kart.map((k, n) => [k, n]).filter(([k]) => !k.sil); if (!L.length) return "-"; const [, i] = sec(L); const o = await hep(m, async (v, c) => { const k = await iste(v, "get", `plans/${c.kart[i]}`); const it = k.d?.items?.at(-1); return it ? iste(v, "del", `plans/${c.kart[i]}/items/${it.id}`) : { st: 0, e: "" }; }, "taksitSil"); return `taksitSil k${i} ${o[0].st}`; },
  async supheli(m) { const t = sec([50, 100]); const o = await hep(m, (v, c) => iste(v, "post", `accounts/${c.C}/doubtful`, { amount: String(t), date: gun, reason: "other" }), "supheli"); return `şüpheli ${t} ${o[0].st}`; },
  async iptal(m) { const L = m.sat.map((s, n) => [s, n]).filter(([s]) => !s.don && !s.ip); if (!L.length) return "-"; const [s, i] = sec(L); const o = await hep(m, (v, c) => iste(v, "post", `invoices/${c.sat[i].id}/cancel`, { reason: "x", force: true, cashForce: true, stockForce: true }), "iptal"); if (o[0].st === 200) { s.ip = 1; s.don = s.q; } if (m.kart.filter(k => k.tur === "mevcut").length > 1) m.cokKartIade = true; return `iptal f${i} ${o[0].st}`; },
};
const AG = SINIF === "ayni" ? ["fatura", "fatura", "taksitli", "taksitli", "kart", "mevcut", "mevcut", "mevcut", "mevcut", "mevcut", "alacak", "alacak", "alacak", "alis", "alis", "alis", "iade", "iade", "stokIade", "bagsiz", "bagli", "karttan", "mahsup", "mahsupNot"] : SINIF === "basit" ? ["kart", "kart", "bagsiz", "bagsiz", "karttan", "karttan", "alacak", "alacak", "alis", "alis"] : ["fatura", "fatura", "fatura", "taksitli", "kart", "mevcut", "mevcut", "mevcut", "mevcut", "bagsiz", "bagsiz", "bagsiz", "bagli", "bagli", "karttan", "karttan", "karttan", "alacak", "alacak", "alacak", "alis", "alis", "alis", "mahsup", "mahsup", "mahsupNot", "iade", "iade", "stokIade", "kayitSil", "kartSilGeri", "kapat", "dagit", "taksitSil", "taksitIade", "borcYaz", "odeme", "supheli", "iptal"];
const ALAN = ["amount", "dueDate", "remaining", "ownRemaining", "paid", "returned", "ownPaid", "accountPaid", "state", "days", "held"];
async function oku(v, m) {
  const c = v.C[m.i]; const x = await iste(v, "get", `accounts/${c.C}`); const t = x.d.totals; const kart = [];
  for (const [i, id] of c.kart.entries()) { if (m.kart[i].sil) { kart.push(null); continue; } const k = await iste(v, "get", `plans/${id}`); if (k.st !== 200) { kart.push({ yok: k.st }); continue; } kart.push({ t: k.d.totals, items: k.d.items, next: k.d.ownNext ?? null, st: k.d.status, cl: k.d.collectLeft, ozet: (x.d.plans || []).find(p => p.id === id)?.totals }); }
  return { bak: K(t.balance), gec: K(t.overdueDebt), gecN: t.overdueDebtCount, sup: K(t.doubtfulQueue), kart };
}
const cekirdek = o => JSON.stringify([o.bak, o.gec, o.gecN, o.sup, o.kart.map(k => !k || k.yok ? k : [k.st, K(k.t.total), K(k.t.ownPaid), K(k.t.ownRemaining), K(k.t.extra), K(k.t.overdue), k.t.overdueCount, K(k.t.unplanned), K(k.t.paid), K(k.t.returned), k.next && [K(k.next.remaining ?? k.next.ownRemaining), k.next.dueDate], k.items.map(i => ALAN.map(f => typeof i[f] === "number" ? K(i[f]) : i[f] ?? null))])]);
function kendi(m, v, o) {
  let topKalan = 0, not = 0, al = 0, ia = 0;
  for (const [i, k] of o.kart.entries()) {
    if (!k || k.yok) continue; const t = k.t;
    const kapaliDus = false;
    const over = Math.max(0, K(t.ownPaid ?? t.paid) - K(t.total));
    const top = K(t.paid) - over + K(t.returned) + K(t.nettedNote) + K(t.nettedBuy) + K(t.remaining);
    if (top !== K(t.total)) bulgu(`K1-esitlik@${v.s}`, m, { kart: i, tur: m.kart[i].tur, t });
    const taks = k.items.reduce((s, x) => s + K(x.remaining), 0); const bol = Math.max(0, K(t.total) - k.items.reduce((s, x) => s + K(x.amount), 0));
    if (K(t.remaining) < taks || K(t.remaining) > taks + bol) bulgu(`K1-taksit@${v.s}`, m, { kart: i, tur: m.kart[i].tur, kalan: t.remaining, taks: taks / 100, bol: bol / 100, items: k.items.map(x => [x.amount, x.paid, x.returned, x.nettedNote, x.nettedBuy, x.remaining]), t });
    for (const x of k.items) if (K(x.paid) + K(x.returned) + K(x.nettedNote) + K(x.nettedBuy) + K(x.remaining) !== K(x.amount)) bulgu(`K1-satir@${v.s}`, m, { kart: i, x: [x.amount, x.paid, x.returned, x.nettedNote, x.nettedBuy, x.remaining] });
    if (k.ozet && ["total", "paid", "remaining", "returned", "nettedNote", "nettedBuy"].some(f => K(k.ozet[f]) !== K(t[f]))) bulgu(`K1-ozet@${v.s}`, m, { kart: i, ozet: k.ozet, t });
    topKalan += K(t.remaining); not += K(t.nettedNote); al += K(t.nettedBuy); ia += K(t.returned);
  }
  const canli = kind => m.kayit.filter(k => k.kind === kind && !k.sil).reduce((s, k) => s + k.tutar * 100, 0);
  if (not > canli("credit")) bulgu(`K1-notFazla@${v.s}`, m, { not: not / 100, gercek: canli("credit") / 100 });
  const alT = m.al.reduce((s, k) => s + k.f * 100, 0); if (al > alT) bulgu(`K1-alisFazla@${v.s}`, m, { al: al / 100, gercek: alT / 100 });
  o.topKalan = topKalan; o.not = not; o.al = al;
  if (SINIF === "basit") { // bağımsız model: bütün borç kartlarda; bağlı para önce kendi kartına, artanı ve bağsızlar yazım sırasıyla havuza
    const T = m.kart.map(k => k.T * 100), L = T.map(() => 0); const havuz = [];
    for (const z of m.olay) { if (z.k >= 0) { const al = Math.min(z.t, T[z.k] - L[z.k]); L[z.k] += al; } else havuz.push({ ...z }); }
    let bos = T.reduce((s, x, i) => s + x - L[i], 0); const mod = { in: L.reduce((s, x) => s + x, 0), credit: 0, buy: 0 };
    let artan = m.olay.filter(z => z.k >= 0).reduce((s, z) => s + z.t, 0) - mod.in;
    havuz.sort((x, y) => (x.n === "in" ? 0 : 1) - (y.n === "in" ? 0 : 1)); const ek0 = Math.min(bos, artan); mod.in += ek0; bos -= ek0; artan = 0;
    for (const z of havuz) { const al2 = Math.min(bos, z.t); bos -= al2; mod[z.n] += al2; }
    const ger = { in: 0, credit: not, buy: al }; for (const k of o.kart) ger.in += K(k.t.paid) - Math.max(0, K(k.t.ownPaid) - K(k.t.total));
    const ek = Math.min(bos, artan); mod.in += ek; bos -= ek;
    const ust = n => m.olay.filter(z => z.n === n).reduce((q, z) => q + z.t, 0);
    if (ger.in !== mod.in || ger.credit + ger.buy !== mod.credit + mod.buy || ger.credit > ust("credit") || ger.buy > ust("buy")) bulgu(`model@${v.s}`, m, { ger, mod, T: T.map(x => x / 100) });
    if (topKalan !== bos) bulgu(`modelKalan@${v.s}`, m, { topKalan, bos });
  }
  if (topKalan > Math.max(0, o.bak)) { say[`kart>bakiye@${v.s}`] = (say[`kart>bakiye@${v.s}`] || 0) + 1; if (o.bak >= 0) bulgu(`kartKalan>bakiye@${v.s}`, m, { topKalan: topKalan / 100, bak: o.bak / 100 }); }
}
try {
  for (let tur = 0; tur < adimSayisi; tur += 1) {
    const g = SINIF === "ayni" ? sec([0, 0, 0, 1, 1, 9]) : sec([0, 1, 1, 1, 7, 25]); if (g) { gun = ekle(gun, g); t0 = Date.now(); }
    for (const m of M) {
      if (m.kop) continue;
      const ad = tur === 0 ? sec(SINIF === "basit" ? ["kart"] : ["fatura", "fatura", "kart", "taksitli"]) : sec(AG);
      const yazi = await AD[ad](m); if (yazi === "-") continue; m.adim.push(`${gun} ${yazi}`);
      const O = []; for (const [n, v] of V.entries()) { const o = await oku(v, m); O.push(o); kendi(m, v, o);
        const T = o.kart.reduce((s, k) => s + (k && !k.yok ? K(k.t.total) : 0), 0); const once = (m.top ||= [])[n]; const mi = /^(iade|stokİade).* (\d+) 200$/.exec(yazi); if (mi && once !== undefined && once - T > Number(mi[2]) * 100) bulgu(`K4-fazlaKesinti@${v.s}`, m, { once: once / 100, T: T / 100, mb: m.kart.filter(k => k.tur === "mevcut").length }); if (mi) say[`iadeKesinti@${v.s}`] = (say[`iadeKesinti@${v.s}`] || 0) + (once !== T); m.top[n] = T; }
      DOK.push([m.i, m.adim.length, yazi, O[0].bak, O[0].kart.map(k => k && !k.yok && [k.st, K(k.t.remaining), K(k.t.returned), K(k.t.nettedNote), K(k.t.nettedBuy), k.items.map(i => K(i.remaining))])]);
      if (process.env.KALANFARK) { const q = O.map(o => JSON.stringify(o.kart.map(k => k && !k.yok && [K(k.t.remaining), K(k.t.nettedNote), K(k.t.nettedBuy)]))); if (q.some(z => z !== q[0])) bulgu("KALANFARK", m, { q, bak: O[0].bak, taks: O[0].kart.map(k => k && !k.yok && k.items.map(i => K(i.remaining))) }); }
      if (m.sinir) { V.forEach((v, n) => { /* sınır = bakiye − kartların Kalan'ı (kart açılmadan önceki okuma) */ }); m.sinir = null; }
      if (V.length > 1 && !m.cokKartIade) { const x = O.map(cekirdek); for (let n = 1; n < x.length; n += 1) if (x[n] !== x[0]) bulgu(`fark ${V[0].s}~${V[n].s}`, m, { a: x[0], b: x[n] }); }
      if (V.length > 1 && m.cokKartIade && O.some(o => o.bak !== O[0].bak)) bulgu("bakiye farkı", m, { b: O.map(o => o.bak) });
    }
  }
  // Son: sınır, liste, Cari Listesi, mutabakat, mizan
  for (const v of V) {
    const L = (await iste(v, "get", "plans?status=all&limit=1000")).d.plans; const cl = (await iste(v, "get", "accounts?limit=500")).d.accounts;
    for (const m of M) {
      if (m.kop) continue; const o = await oku(v, m); let acikT = 0;
      for (const [i, k] of o.kart.entries()) { if (!k || k.yok) continue; const q = L.find(z => z.id === v.C[m.i].kart[i]); if (!q || ["paid", "remaining", "returned", "nettedNote", "nettedBuy"].some(f => K(q.totals[f]) !== K(k.t[f]))) bulgu(`liste≠kart@${v.s}`, m, { kart: i, liste: q?.totals, t: k.t }); if (k.st === "active") acikT += K(k.t.remaining); }
      const row = cl.find(z => z.id === v.C[m.i].C); if (row && K(row.planRemaining) !== acikT) bulgu(`CariListesi@${v.s}`, m, { liste: row.planRemaining, kartlar: acikT / 100, durum: o.kart.map(k => k && k.st) });
      const top = o.kart.reduce((s, k) => s + (k && !k.yok ? K(k.t.remaining) : 0), 0); const serbest = Math.max(0, o.bak - top);
      const p = await iste(v, "post", "plans", { name: "X", registeredOn: gun, total: "9999999", accountId: v.C[m.i].C, mode: "auto", count: "1", firstDue: ekle(gun, 30), coversBalance: true });
      const free = p.d?.free !== undefined ? K(p.d.free) : 0; if (free !== serbest) bulgu(`sinir@${v.s}`, m, { free: free / 100, serbest: serbest / 100, bak: o.bak / 100, e: p.e });
    }
    const mu = (await iste(v, "get", "ledger/integrity")).d; if (!mu.ok) bulgular.push({ tip: `mutabakat@${v.s}`, x: JSON.stringify(mu.checks.filter(c => c.ok === false)).slice(0, 600) });
    v.miz = JSON.stringify((await iste(v, "get", "ledger")).d.trial.accounts.map(z => [z.code, K(z.balance)]));
  }
  if (V.some(v => v.miz !== V[0].miz)) bulgular.push({ tip: "MİZAN FARKI" });
} finally { for (const v of V) { await v.b.close(); rmSync(v.d, { recursive: true, force: true }); } }
const ozet = {}; for (const b of bulgular) ozet[b.tip] = (ozet[b.tip] || 0) + 1;
const adSay = {}; for (const m of M) for (const x of m.adim) { const k = x.split(" ")[1]; adSay[k] = (adSay[k] || 0) + 1; }
console.log(JSON.stringify({ tohum, adet, gun, ozet, say, adSay }, null, 0));
if (cikti) writeFileSync(cikti, JSON.stringify({ bulgular, DOK }));
