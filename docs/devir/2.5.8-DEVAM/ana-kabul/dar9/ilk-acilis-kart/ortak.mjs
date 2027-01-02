// Rastgele işlem dizileri: program yanıtından bağımsız; her ağaçta aynı istekler.
import path from "node:path";
import { createRequire } from "node:module";
export const tl = v => Math.round((Number(v) || 0) * 100) / 100;
export function rnd(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const day0 = Date.UTC(2026, 8, 1);
export const gunOf = n => new Date(day0 + n * 864e5).toISOString().slice(0, 10);
export const agac = async kok => {
  const h = await import(path.join(kok, "test/helpers.mjs"));
  const b = await import(path.join(kok, "test/banka-210-ortak.mjs"));
  return { ...h, apiOf: b.apiOf };
};
export function saat(ilk) { let gun = ilk, t0 = Date.now(); return { now: () => new Date(new Date(`${gun}T10:00:00`).getTime() + (Date.now() - t0)), gun: y => { gun = y; t0 = Date.now(); } }; }
export async function ac(kok, { dataDir, backupDir, gun }) {
  const t = await agac(kok);
  const s = saat(gun);
  const server = await t.startTestServer({ ...(dataDir ? { dataDir } : {}), ...(backupDir ? { backupDir } : {}), now: s.now, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
  const api = t.apiOf(await t.loginAdmin(server));
  return { server, api, s, store: server.app.store };
}
const W = "/api/workspace/";
const bos = { cash: [], cheques: [], endorse: [], rest: "open" };
const satir = (t, ek = {}) => [{ name: "Hizmet", qty: t / 10, unitPrice: 10, discountRate: 0, vatRate: 0, ...ek }];
export function islem(api, sirket = "") {
  const w = u => { const url = `${W}${u}`; return sirket ? `${url}${url.includes("?") ? "&" : "?"}hofCompany=${sirket}` : url; };
  const ad = u => { const url = `/api/admin/${u}`; return sirket ? `${url}${url.includes("?") ? "&" : "?"}hofCompany=${sirket}` : url; };
  const X = async r => { const q = await r; if (!(q.status >= 200 && q.status < 300)) { const e = new Error(`${q.status} ${q.code || ""} ${q.error || JSON.stringify(q.data).slice(0, 200)}`); e.status = q.status; throw e; } return q.data; };
  const p = { api, w, ad, X };
  p.cari = async (name, type = "customer") => (await X(api.post(w("accounts"), { name, type, registeredOn: "2026-01-01" }))).id;
  p.urun = async () => (p.U ||= (await X(api.post(w("stock"), { name: "Ürün", unit: "Adet", openingQty: "1000000", unitPrice: "10", openingCash: false, openingDate: "2026-08-01" }))).id);
  const geri = async ref => { const r = (await X(api.get(ad("trash")))).find(x => x.ref === ref || x.id.endsWith(`:${ref}`)); if (!r) throw new Error("çöpte yok"); return X(api.post(ad("trash/restore"), { id: r.id, force: true, cashForce: true, stockForce: true, cardForce: true, negativeForce: true, orderForce: true })); };
  p.geri = geri;
  const sec = (list, i) => { const l = (list || []).filter(x => !x.silik); if (!l.length) throw new Error("yok"); return l[i % l.length]; };
  const h = (o, kind, t, gun, ek = {}) => X(api.post(w(`accounts/${o.C}/entries`), { kind, amount: String(t), date: gun, method: "cash", similarOk: true, cashForce: true, note: `${kind} ${t}`, ...ek }));
  p.op = {
    borc: async (o, g, a) => { o.b.push({ id: (await h(o, "debt", a.t, g, { dueDate: gunOf(a.v) })).entryId, t: a.t, g, v: gunOf(a.v) }); },
    alacak: async (o, g, a) => { o.a.push({ id: (await h(o, "credit", a.t, g)).entryId, t: a.t, g }); },
    fatura: async (o, g, a) => { const f = await X(api.post(w("invoices"), { kind: "sale", accountId: o.C, issueDate: g, lines: satir(a.t), payment: { ...bos, dueDate: gunOf(a.v) }, force: true, cashForce: true, similarOk: true })); o.f.push({ id: f.id, t: a.t, g, v: gunOf(a.v) }); },
    alis: async (o, g, a) => { const f = await X(api.post(w("invoices"), { kind: "purchase", number: `A${o.no}-${o.al.length}`, accountId: o.C, issueDate: g, lines: satir(a.t), payment: { ...bos, dueDate: gunOf(a.v) }, force: true, cashForce: true, similarOk: true })); o.al.push({ id: f.id, t: a.t, g }); },
    taksitliFatura: async (o, g, a) => { const f = await X(api.post(w("invoices"), { kind: "sale", accountId: o.C, issueDate: g, lines: satir(a.t), payment: { ...bos, rest: "installments", installments: { count: a.n, firstDue: gunOf(a.v), everyMonths: 1 } }, force: true, cashForce: true, similarOk: true })); const d = await X(api.get(w(`invoices/${f.id}`))); o.f.push({ id: f.id, t: a.t, g, taksitli: true }); o.k.push({ id: d.planId, taksitli: true }); },
    stokSatis: async (o, g, a) => { const r = await X(api.post(w(`stock/${await p.urun()}/moves`), { kind: "out", reason: "sale", qty: String(a.t / 10), unitPrice: "10", pay: "account", force: true, cashForce: true, similarOk: true, accountId: o.C, date: g, ...(a.n ? { installments: { count: a.n, firstDue: gunOf(a.v), everyMonths: 1 } } : {}) })); o.ss.push({ id: r.moveId, t: a.t, g }); if (a.n) { const c = await X(api.get(w(`accounts/${o.C}`))); const yeni = c.plans.find(k => !o.k.some(x => x.id === k.id)); if (yeni) o.k.push({ id: yeni.id }); } },
    stokIade: async (o, g, a) => { const r = await X(api.post(w(`stock/${await p.urun()}/moves`), { kind: "in", reason: "return", qty: String(a.t / 10), unitPrice: "10", pay: "account", accountId: o.C, date: g, force: true, cashForce: true, similarOk: true })); o.si.push({ id: r.moveId, t: a.t, g }); },
    tahsilat: async (o, g, a) => { o.h.push({ id: (await h(o, "in", a.t, g)).entryId, t: a.t, g }); },
    bagli: async (o, g, a) => { const f = sec(o.f.filter(x => !x.taksitli), a.i); o.h.push({ id: (await h(o, "in", Math.min(a.t, f.t), g, { invoiceId: f.id })).entryId, g }); },
    odeme: async (o, g, a) => { o.h.push({ id: (await h(o, "out", a.t, g)).entryId, t: a.t, g }); },
    yeniKart: async (o, g, a) => { const k = await X(api.post(w("plans"), { name: "Kart", registeredOn: g, total: String(a.t), accountId: o.C, mode: "auto", count: String(a.n), firstDue: gunOf(a.v) })); o.k.push({ id: k.id ?? k.plan.id }); },
    mevcutKart: async (o, g, a) => {
      let t;
      if (a.m === "hepsi") t = Math.round((await X(api.get(w(`accounts/${o.C}`)))).totals.balance);
      else if (a.m === "tek") t = sec([...o.f.filter(x => !x.taksitli), ...o.b, ...o.ss], a.i).t;
      else t = a.t;
      { const son = (await X(api.get(w(`accounts/${o.C}`)))).totals.balance; if (!(son > 0)) throw new Error("borç yok"); const dene = await api.post(w("plans"), { name: "X", registeredOn: g, total: "99999999", accountId: o.C, coversBalance: true, mode: "manual" }); const bos = tl(String(dene.error || "").match(/borcu ([\d.]+,\d\d) TL/)?.[1].replace(/\./g, "").replace(",", ".")); if (!(bos > 0)) throw new Error("taksitlendirilecek borç yok"); t = Math.min(t, bos); }
      const govde = { name: "Kart", registeredOn: g, total: String(t), accountId: o.C, coversBalance: true };
      if (a.kismi) { const { id } = await X(api.post(w("plans"), { ...govde, mode: "manual" })); o.k.push({ id }); let v = a.v; for (const pay of a.kismi) { await X(api.post(w(`plans/${id}/items`), { dueDate: gunOf(v), amount: String(Math.round((t * pay) / 100) * 10 / 10) })); v += 30; } }
      else { const k = await X(api.post(w("plans"), { ...govde, mode: "auto", count: String(a.n), firstDue: gunOf(a.v) })); o.k.push({ id: k.id ?? k.plan.id }); }
    },
    karttan: async (o, g, a) => { const k = sec(o.k, a.i); const r = await X(api.post(w(`plans/${k.id}/entries`), { kind: "in", amount: String(a.t), method: "cash", date: g, similarOk: true, cashForce: true })); o.ke.push({ id: r.entryId ?? r.entry?.id, k: k.id }); },
    kartIade: async (o, g, a) => { const k = sec(o.k, a.i); const r = await X(api.post(w(`plans/${k.id}/entries`), { kind: "out", amount: String(a.t), method: "cash", date: g, similarOk: true, cashForce: true })); o.ke.push({ id: r.entryId ?? r.entry?.id, k: k.id }); },
    kartHareketSil: async (o, g, a) => { const k = sec(o.k, a.i); const d = await X(api.get(w(`plans/${k.id}`))); if (!d.entries.length) throw new Error("yok"); await X(api.del(w(`plans/${k.id}/entries/${d.entries[a.j % d.entries.length].id}?cashForce=1`))); },
    kartKapat: async (o, g, a) => { const k = sec(o.k, a.i); await X(api.put(w(`plans/${k.id}`), { status: "closed" })); },
    kartSil: async (o, g, a) => { const k = sec(o.k, a.i); await X(api.del(w(`plans/${k.id}?force=1&cashForce=1`))); k.silik = true; },
    kartGeri: async (o, g, a) => { const k = o.k.filter(x => x.silik)[0]; if (!k) throw new Error("yok"); await geri(k.id); k.silik = false; },
    borcSil: async (o, g, a) => { const b = sec([...o.b, ...o.a], a.i); await X(api.del(w(`accounts/${o.C}/entries/${b.id}?cashForce=1`))); b.silik = true; o.cop.push(b); },
    paraSil: async (o, g, a) => { const b = sec(o.h, a.i); await X(api.del(w(`accounts/${o.C}/entries/${b.id}?cashForce=1`))); b.silik = true; o.cop.push(b); },
    stokSil: async (o, g, a) => { const b = sec([...o.ss, ...o.si], a.i); await X(api.del(w(`stock/${await p.urun()}/moves/${b.id}?force=1&cashForce=1`))); b.silik = true; o.cop.push(b); },
    geriYukle: async (o, g, a) => { const b = o.cop.filter(x => x.silik).at(-1); if (!b) throw new Error("yok"); await geri(b.id); b.silik = false; },
    borcDegis: async (o, g, a) => { const b = sec(o.b, a.i); await X(api.put(w(`accounts/${o.C}/entries/${b.id}`), { kind: "debt", amount: String(a.t), date: b.g, dueDate: b.v, cashForce: true, similarOk: true })); b.t = a.t; },
    stokDegis: async (o, g, a) => { const b = sec(o.ss, a.i); await X(api.put(w(`stock/${await p.urun()}/moves/${b.id}`), { kind: "out", reason: "sale", qty: String(a.t / 10), unitPrice: "10", pay: "account", force: true, cashForce: true, similarOk: true, accountId: o.C, date: b.g })); b.t = a.t; },
    faturaDegis: async (o, g, a) => { const f = sec(o.f.filter(x => !x.taksitli), a.i); const d = await X(api.get(w(`invoices/${f.id}`))); await X(api.post(w(`invoices/${d.id}/edit`), { kind: d.kind, accountId: o.C, number: d.number, issueDate: d.issueDate, updatedAt: d.updatedAt, lines: satir(a.t), payment: { ...bos, dueDate: d.dueDate }, force: true, cashForce: true })); f.t = a.t; },
    iade: async (o, g, a) => { const f = sec(o.f, a.i); const d = await X(api.get(w(`invoices/${f.id}`))); const r = await X(api.post(w("invoices"), { kind: "sale_return", accountId: o.C, originalId: f.id, issueDate: g, lines: [{ originLineId: d.lines[0].id, name: "Hizmet", qty: Math.min(a.t, f.t) / 10, unitPrice: 10, discountRate: 0, vatRate: 0 }], payment: bos, force: true, cashForce: true, similarOk: true })); o.i.push({ id: r.id }); },
    iadeIptal: async (o, g, a) => { const r = sec(o.i, a.i); await X(api.post(w(`invoices/${r.id}/cancel`), { reason: "x", force: true, cashForce: true, stockForce: true })); r.silik = true; },
    faturaIptal: async (o, g, a) => { const r = sec(o.f, a.i); await X(api.post(w(`invoices/${r.id}/cancel`), { reason: "x", force: true, cashForce: true, stockForce: true })); r.silik = true; },
    faturaSilGeri: async (o, g, a) => { const r = sec([...o.f, ...o.al], a.i); await X(api.del(w(`invoices/${r.id}?force=1&cashForce=1`))); r.silik = true; await geri(r.id); r.silik = false; },
    cek: async (o, g, a) => { o.c.push({ id: (await X(api.post(w("cheques"), { direction: "in", instrument: "cheque", accountId: o.C, amount: String(a.t), issueDate: g, dueDate: gunOf(a.v), serialNo: `${o.no}-${o.c.length}`, bank: "Ziraat" }))).id }); },
    karsiliksiz: async (o, g, a) => { const c = sec(o.c, a.i); await X(api.post(w(`cheques/${c.id}/actions`), { action: "bounce", date: g, method: "cash", cashForce: true })); c.silik = true; },
    supheli: async (o, g, a) => { await X(api.post(w(`accounts/${o.C}/doubtful`), { amount: String(a.t), date: g, reason: "other" })); },
    coz: async (o, g, a) => { const { records } = await X(api.get(w(`accounts/${o.C}/doubtful`))); const r = records.find(x => x.status === "open"); if (!r) throw new Error("yok"); await X(api.post(w(`accounts/${o.C}/doubtful/${r.id}/release`), { date: g, reason: "other", note: "x" })); },
    degersiz: async (o, g, a) => { const { records } = await X(api.get(w(`accounts/${o.C}/doubtful`))); const r = records.find(x => x.status === "open"); if (!r) throw new Error("yok"); await X(api.post(w(`accounts/${o.C}/doubtful/${r.id}/write-off`), { amount: String(a.t), date: g })); },
    mahsup: async (o, g, a) => { const f = sec(o.f.filter(x => !x.taksitli), a.i); const c = a.j % 2 ? ["invoice", sec(o.al, 0)] : ["entry", sec(o.a, 0)]; await X(api.post(w(`invoices/${f.id}/offsets`), { counterType: c[0], counterId: c[1].id, amount: String(Math.min(a.t, f.t, c[1].t)), date: g })); },
  };
  /** Ekranların okuduğu sayılar. sadece: liste (ilk okuma). */
  p.liste = async () => Object.fromEntries((await X(api.get(w("accounts?limit=500")))).accounts.map(x => [x.id, [tl(x.balance), tl(x.overdueDebt ?? x.overdue), tl(x.overdue)]]));
  p.oku = async O => {
    const out = { liste: await p.liste() };
    const r = await X(api.get(w("report-center/acik-faturalar?limit=1000")));
    const iC = r.headers.findIndex(x => /Cari|Ünvan/.test(x));
    for (const o of O) {
      const c = await X(api.get(w(`accounts/${o.C}`)));
      const kart = [];
      for (const k of c.plans || []) { const d = await X(api.get(w(`plans/${k.id}`))); kart.push(`${tl(d.totals.total)}/${tl(d.totals.remaining)}:${d.items.map(x => tl(x.remaining)).join(" ")}`); }
      const fat = [];
      for (const f of (await X(api.get(w(`invoices?tab=all&status=issued&account=${o.C}&limit=200`)))).invoices) fat.push(`${f.number}=${tl(f.remaining ?? f.open)}`);
      out[o.no] = { bakiye: tl(c.totals.balance), gecikmis: tl(c.totals.overdueDebt), geciken: c.totals.overdueDebtCount, kuyruk: tl(c.totals.doubtfulQueue), liste: out.liste[o.C], kart: kart.sort(), fat: fat.sort(), rapor: r.rows.filter(row => row.some(x => String(x).includes(o.ad))).map(row => row.slice(0, 20).join("|")).sort() };
    }
    delete out.liste;
    return out;
  };
  return p;
}
export const yeniCari = (no, C, ad) => ({ no, C, ad, b: [], a: [], f: [], al: [], ss: [], si: [], h: [], k: [], ke: [], i: [], c: [], cop: [] });
/** Cari başına işlem listesi. agirlik: [ad, ağırlık]. */
export function dizi(r, agirlik, { ilkGun = 20, son = 105, adet = [6, 12] } = {}) {
  const int = (a, b) => a + Math.floor(r() * (b - a + 1));
  const top = agirlik.reduce((s, [, w]) => s + w, 0);
  const sec = () => { let x = r() * top; for (const [ad, w] of agirlik) if ((x -= w) < 0) return ad; return agirlik[0][0]; };
  const n = int(...adet);
  const gunler = Array.from({ length: n }, () => int(ilkGun, son)).sort((a, b) => a - b);
  const TUT = [100, 200, 300, 400, 500, 600, 700, 900, 1200];
  const out = [];
  gunler.forEach((g, i) => {
    let ad = i < 2 ? ["borc", "fatura", "stokSatis"][int(0, 2)] : sec();
    if (i === 2 && r() < 0.7) ad = "mevcutKart";
    const a = { t: TUT[int(0, TUT.length - 1)], v: g + int(0, 70), i: int(0, 5), j: int(0, 5), n: int(1, 4) };
    if (ad === "stokSatis" && !(r() < 0.3)) delete a.n;
    if (ad === "mevcutKart") { a.m = ["hepsi", "hepsi", "tek", "tek", "serbest"][int(0, 4)]; if (r() < 0.35) a.kismi = [[50, 50], [30, 30], [60], [25, 25, 25]][int(0, 3)]; }
    if (process.env.GERI && ["borc", "stokSatis", "mevcutKart", "tahsilat", "odeme", "alacak", "karttan", "stokIade", "alis"].includes(ad) && r() < 0.4) a.gg = int(1, 15) * (r() < 0.15 && ad !== "karttan" ? -1 : 1);
    out.push([g, ad, a]);
  });
  return out;
}
export const GENEL = [["borc", 8], ["fatura", 8], ["stokSatis", 6], ["alis", 3], ["alacak", 4], ["tahsilat", 9], ["bagli", 4], ["odeme", 3], ["yeniKart", 5], ["mevcutKart", 10], ["karttan", 9], ["kartIade", 2], ["kartHareketSil", 4], ["kartKapat", 1], ["borcSil", 3], ["paraSil", 3], ["stokSil", 2], ["geriYukle", 5], ["borcDegis", 4], ["faturaDegis", 4], ["stokDegis", 2], ["iade", 5], ["iadeIptal", 1], ["stokIade", 4], ["cek", 2], ["karsiliksiz", 1], ["supheli", 2], ["coz", 1], ["degersiz", 1], ["mahsup", 3], ["taksitliFatura", 2], ["kartSil", 1], ["kartGeri", 1], ["faturaIptal", 1]];
/** O: carisi açılmış müşteriler ({..., adim}); gün gün yürütür. */
export async function yurut(s, O, { kim = o => o.p, gunden = 0 } = {}) {
  const isler = O.flatMap(o => o.adim.map((x, sira) => ({ o, x, sira }))).sort((a, b) => a.x[0] - b.x[0]);
  let g = -1;
  for (const { o, x: [gun, ad, a] } of isler) {
    if (gun !== g) { g = gun; s.gun(gunOf(gun)); }
    try { await kim(o).op[ad](o, gunOf(gun - (a.gg || 0)), a); o.log.push(`${gunOf(gun)} ${ad} ${JSON.stringify(a)} OK`); } catch (e) { o.log.push(`${gunOf(gun)} ${ad} ${JSON.stringify(a)} RED ${e.message.slice(0, 160)}`); }
  }
}
export const fark = (a, b) => { const out = []; for (const no of Object.keys(a)) for (const k of Object.keys(a[no])) if (JSON.stringify(a[no][k]) !== JSON.stringify(b[no]?.[k])) out.push([no, k, a[no][k], b[no]?.[k]]); return out; };
