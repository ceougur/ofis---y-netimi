// Ortak sürücü: hücreler (müşteriler) aynı sunucuda yürür; her işlem programın API'siyle; ret kaydedilir, durdurmaz.
import path from "node:path";
process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const K = v => Math.round((Number(v) || 0) * 100);
export const rng = seed => { let s = seed >>> 0 || 1; const f = () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; return { f, int: (a, b) => a + Math.floor(f() * (b - a + 1)), pick: l => l[Math.floor(f() * l.length)], ch: p => f() < p }; };
export async function kur(tree) {
  const at = f => import(path.join(tree, "test", f));
  const [B, I, P, L, H] = await Promise.all([at("banka-210-ortak.mjs"), at("fixtures/ikiz-255-ortak.mjs"), at("fixtures/para-254-ortak.mjs"), import(path.join(tree, "server/lib/logger.mjs")), at("helpers.mjs")]);
  return { ...B, ...I, ...P, ...L, createUser: H.createUser };
}
const trash = (p, ek = "") => p.w("x").replace("/api/workspace/x", `/api/admin/trash${ek}`);
const geri = async (p, ref) => {
  const row = (await p.ok("Silinenler", p.api.get(trash(p)))).find(r => r.ref === ref || r.id.endsWith(`:${ref}`));
  if (!row) throw new Error("çöpte yok " + ref);
  return p.ok("geri yükle", p.api.post(trash(p, "/restore"), { id: row.id, force: true, cashForce: true }));
};
const Z = "?force=1&cashForce=1&stockForce=1";
// o.J[j]: iş { tur, tutar, f?, b?, k[] }   o.E[ad]: kayıt kimlikleri
export const OPS = {
  async fatura(p, o, d, j, tutar, vade) { const f = await p.fatura(o.C, d, tutar / 10, { rest: "open" }, { fiyat: 10, vade }); o.J[j] = { f, tutar, vade, d, k: [] }; },
  async borc(p, o, d, j, tutar, vade) { o.J[j] = { b: (await p.kayit(o.C, "debt", tutar, d, { dueDate: vade })).entryId, tutar, vade, d, k: [] }; },
  async kart(p, o, d, j, toplam, taksitler, yeni = false) { // elle kart; yeni: kendi borcu
    const r = await p.ok("kart", p.api.post(p.w("plans"), { name: `Kart ${j}`, registeredOn: d, total: String(toplam), accountId: o.C, mode: "manual", coversBalance: !yeni }));
    const id = r.id ?? r.plan.id; (o.J[j] ||= { k: [], tutar: toplam, d }).k.push(id);
    for (const [v, t] of taksitler) await p.ok("taksit", p.api.post(p.w(`plans/${id}/items`), { dueDate: v, amount: String(t) }));
  },
  async taksitli(p, o, d, j, tutar, adet, ilk) {
    const f = await p.fatura(o.C, d, tutar / 10, { cash: [], rest: "installments", installments: { count: adet, firstDue: ilk, everyMonths: 1 } }, { fiyat: 10 });
    o.J[j] = { f, tutar, d, adet, ilk, own: true, k: [(await p.ok("fatura", p.api.get(p.w(`invoices/${f.id}`)))).planId] };
  },
  async tahsilat(p, o, d, ad, tutar) { o.E[ad] = (await p.kayit(o.C, "in", tutar, d)).entryId; },
  async alacak(p, o, d, ad, tutar) { o.E[ad] = (await p.kayit(o.C, "credit", tutar, d)).entryId; },
  async odeme(p, o, d, ad, tutar) { o.E[ad] = (await p.kayit(o.C, "out", tutar, d)).entryId; },
  async eSil(p, o, d, ad) { await p.ok("sil", p.api.del(p.w(`accounts/${o.C}/entries/${o.E[ad]}${Z}`))); },
  async eGeri(p, o, d, ad) { await geri(p, o.E[ad]); },
  async eDuz(p, o, d, ad, kind, tutar, gun) { await p.ok("düzelt", p.api.put(p.w(`accounts/${o.C}/entries/${o.E[ad]}`), { kind, amount: String(tutar), date: gun || d, note: "x", method: "cash", similarOk: true, cashForce: true })); },
  async karttan(p, o, d, ad, j, tutar, no = 0, overpay = false, ki = 0) {
    const k = o.J[j].k[ki]; const body = { kind: "in", amount: String(tutar), method: "cash", date: d, similarOk: true, cashForce: true, ...(overpay ? { overpay: true } : {}) };
    if (no) body.itemId = (await p.ok("kart", p.api.get(p.w(`plans/${k}`)))).items[no - 1].id;
    await p.ok("karttan", p.api.post(p.w(`plans/${k}/entries`), body));
    const e = (await p.ok("kart", p.api.get(p.w(`plans/${k}`)))).entries; o.E[ad] = [k, e.filter(x => x.date === d).map(x => x.id).find(id => !Object.values(o.E).some(y => Array.isArray(y) && y[1] === id))];
  },
  async kSil(p, o, d, ad) { await p.ok("kart kaydı sil", p.api.del(p.w(`plans/${o.E[ad][0]}/entries/${o.E[ad][1]}${Z}`))); },
  async kGeri(p, o, d, ad) { await geri(p, o.E[ad][1]); },
  async indirim(p, o, d, ad, j, tutar, spread = "equal", ki = 0) { o.E[ad] = (await p.ok("indirim", p.api.post(p.w(`plans/${o.J[j].k[ki]}/discount`), { amount: String(tutar), spread }))).entryId; },
  async iade(p, o, d, ad, j, tutar) { o.E[ad] = await p.iade(o.C, o.J[j].f, d, tutar / 10); },
  async iptal(p, o, d, ad) { await p.iptal(o.E[ad]); },
  async belgeSil(p, o, d, ad) { await p.ok("belge sil", p.api.del(p.w(`invoices/${o.E[ad]}${Z}`))); },
  async fIptal(p, o, d, j) { await p.iptal(o.J[j].f.id); },
  async fDuz(p, o, d, j, tutar) { const J = o.J[j];
    if (J.own) { await p.vadeDegistir(o.C, J.f, J.d, tutar / 10, { cash: [], rest: "installments", installments: { count: J.adet, firstDue: J.ilk, everyMonths: 1 } }); J.k = [(await p.ok("f", p.api.get(p.w(`invoices/${J.f.id}`)))).planId]; }
    else await p.vadeDegistir(o.C, J.f, J.d, tutar / 10, { rest: "open" }, J.vade);
    J.f.line = (await p.ok("fatura oku", p.api.get(p.w(`invoices/${J.f.id}`)))).lines[0].id; },
  async bSil(p, o, d, j) { await p.ok("borç sil", p.api.del(p.w(`accounts/${o.C}/entries/${o.J[j].b}${Z}`))); },
  async bGeri(p, o, d, j) { await geri(p, o.J[j].b); },
  async bDuz(p, o, d, j, tutar) { const J = o.J[j]; await p.ok("borç düzelt", p.api.put(p.w(`accounts/${o.C}/entries/${J.b}`), { kind: "debt", amount: String(tutar), date: J.d, dueDate: J.vade, method: "cash", note: "x", similarOk: true, cashForce: true })); },
  async pSil(p, o, d, j, ki = 0) { await p.ok("kart sil", p.api.del(p.w(`plans/${o.J[j].k[ki]}${Z}`))); },
  async pGeri(p, o, d, j, ki = 0) { await geri(p, o.J[j].k[ki]); },
  async dagit(p, o, d, j, adet, ilk, ki = 0) { await p.ok("dağıt", p.api.post(p.w(`plans/${o.J[j].k[ki]}/distribute`), { count: adet, firstDue: ilk, everyMonths: 1 })); },
  async alis(p, o, d, ad, tutar) { o.E[ad] = (await p.fatura(o.C, d, 1, { rest: "open" }, { kind: "purchase", fiyat: tutar })).id; },
  async mahsup(p, o, d, ad, j, tutar) { // yeni alış + Mahsup Et
    o.E[ad] = (await p.ok("alış", p.api.post(p.w("invoices"), { kind: "purchase", accountId: o.C, number: `A-${o.no}-${ad}`, issueDate: d, lines: [{ name: "Mal", qty: 1, unitPrice: tutar, discountRate: 0, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true, cashForce: true }))).id;
    const J = o.J[j]; o.M[ad] = true; await p.mahsup(o.E[ad], J.f ? "invoice" : "entry", J.f ? J.f.id : J.b, tutar, d);
  },
  async mKal(p, o, d, ad) { const { offsets } = await p.ok("m", p.api.get(p.w(`invoices/${o.E[ad]}/offsets`))); for (const x of offsets) await p.ok("mahsup kaldır", p.api.del(p.w(`invoices/${o.E[ad]}/offsets/${x.id}`))); await p.iptal(o.E[ad]); },
};
export async function durum(p, o) {
  const c = await p.ok("cari", p.api.get(p.w(`accounts/${o.C}`)));
  const t = c.totals, kartlar = [];
  const ids = new Set(Object.values(o.J).flatMap(j => j.k));
  for (const id of ids) {
    const r = await p.api.get(p.w(`plans/${id}`));
    if (r.status !== 200) { kartlar.push({ yok: r.status }); continue; }
    const x = r.data, T = x.totals;
    kartlar.push({ id, st: x.status ?? x.plan?.status, top: K(T.total), al: K(T.paid), iad: K(T.returned), ind: K(T.discount), not: K(T.nettedNote), alis: K(T.nettedBuy), kal: K(T.remaining), sinir: x.collectLeft === undefined ? null : K(x.collectLeft), it: x.items.map(i => [i.dueDate, K(i.amount), K(i.remaining), K(i.discount), K(i.paid)]) });
  }
  return { bak: K(t.balance), gec: K(t.overdueDebt), kartlar };
}
export async function yurut(A, { devirli = false, hucreler, okuma, kilit = false, mut = true, dGun = "2027-01-05" }) {
  const s = A.saat("2026-09-01"); const side = await A.boot({ log: A.createLogger("silent"), now: s.now });
  try {
    const company = (await side.api.post("/api/companies", { name: "Dar" })).data.company.id;
    const p = A.islemler(side.api, company); const O = {}, R = {};
    let n = 0;
    for (const ad of Object.keys(hucreler)) { O[ad] = { no: ++n, C: await p.cari(`Cari ${ad}`), J: {}, E: {}, M: {}, log: [] }; R[ad] = { log: O[ad].log }; }
    const gunler = [...new Set([...Object.values(hucreler).flatMap(h => h.map(x => x[0])), ...okuma, dGun])].sort();
    for (const gun of gunler) {
      s.gun(gun);
      if (gun === dGun) { if (devirli) { await A.devret(side.api, company, "2026-12-31"); for (const o of Object.values(O)) for (const j of Object.values(o.J)) if (j.f) j.f.arsiv = `arsiv:2026:${j.f.id}`; } else if (kilit) await p.kilit("2026-12-31"); }
      for (const [ad, h] of Object.entries(hucreler)) for (const [i, [g, t, ...a]] of h.entries()) if (g === gun) {
        if (process.env.IZ) process.stderr.write(`${Date.now() % 1e7} ${ad} ${gun} ${i} ${t}\n`);
        try { await OPS[t](p, O[ad], gun, ...a); } catch (e) { O[ad].log.push(`${i}:${t}: ${String(e.message).slice(0, 330)}`); }
      }
      if (okuma.includes(gun)) for (const ad of Object.keys(hucreler)) R[ad][gun] = await durum(p, O[ad]);
    }
    if (mut) try { await p.mutabakat("son"); } catch (e) { R.MUT = String(e.message).slice(0, 1500); }
    return R;
  } finally { await side.server.close(); }
}
export const yalin = d => JSON.stringify(d, (k, v) => (k === "id" ? undefined : v));
export const kisa = d => `bak ${d.bak / 100} gec ${d.gec / 100} | ` + d.kartlar.map(k => k.yok ? `yok${k.yok}` : `[${k.st} T${k.top / 100} al${k.al / 100} iade${k.iad / 100} ind${k.ind / 100} not${k.not / 100} alış${k.alis / 100} K${k.kal / 100}${k.sinir === null ? "" : " sınır" + k.sinir / 100}: ${k.it.map(i => `${i[0].slice(2)}:${i[1] / 100}>${i[2] / 100}${i[3] ? "(i" + i[3] / 100 + ")" : ""}`).join(" ")}]`).join(" ");
