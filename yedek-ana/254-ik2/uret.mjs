import { rastgele, gunYap } from "./ortak.mjs";
// Bir carinin sembolik adımları. { gun, op, ...}
const KG = [5, 10, 15, 20, 25], FG = [7, 12, 17, 22, 27];
export function cariUret(seed, no, { kartSayisi = 0, supheliOran = 0.3, tur = "" } = {}) {
  const z = rastgele(seed * 100003 + no * 7919);
  const n = kartSayisi || 2;
  const A = []; const et = new Set();
  const kurusLu = z.sans(0.4);
  const fiyat = () => (kurusLu ? z.sec([133.33, 99.99, 250.01, 87.65]) : z.sec([100, 150, 200, 300]));
  const m = () => (kurusLu ? z.tam(5000, 70000) / 100 : z.tam(1, 14) * 50);
  const gunler = []; while (gunler.length < 12) { const g = z.tam(1, 30); if (!gunler.includes(g)) gunler.push(g); } gunler.sort((a, b) => a - b);
  let gi = 0; const sonraki = () => gunler[Math.min(gi++, 11)];
  const ilkVade = () => { const mm = z.tam(1, 5); return gunYap(2027, mm, z.sec(KG)); };
  const odeme = () => { const g = sonraki(); if (g) A.push({ gun: gunYap(2026, 12, g), op: "in", tutar: m() }); };
  const kart = i => {
    const g = gunYap(2026, 12, sonraki()); const count = z.tam(1, 4); const f = ilkVade();
    const t = z.sec(["fatura", "fatura", "elle", "pesin", "borc", "bolunmemis"]); et.add(t);
    const toplam = Math.round(fiyat() * count * 100) / 100;
    A.push({ gun: g, op: "kart", i, t, count, ilk: f, fiyat: t === "fatura" || t === "pesin" ? Math.round(toplam / count * 100) / 100 : 0, toplam, ay: z.sec([1, 1, 2]) });
  };
  const karttan = i => A.push({ gun: gunYap(2026, 12, sonraki()), op: "karttan", i, tutar: Math.round(m() / 2 * 100) / 100 });
  const acik = () => { const g = sonraki(); if (z.sans(0.6)) A.push({ gun: gunYap(2026, 12, g), op: "fatura", fiyat: m(), vade: gunYap(2027, z.tam(1, 4), z.sec(FG)) }); else A.push({ gun: gunYap(2026, 12, g), op: "borc", tutar: m() }); };
  let sup = false;
  const ara = i => { if (z.sans(0.55)) odeme(); if (i && z.sans(0.2)) karttan(z.tam(0, i - 1)); if (z.sans(0.3)) acik(); if (!sup && i && z.sans(supheliOran / 2)) { sup = true; et.add("supheli"); A.push({ gun: gunYap(2026, 12, sonraki()), op: "supheli", tutar: m() }); } if (i && z.sans(0.08)) { et.add("iade"); A.push({ gun: gunYap(2026, 12, sonraki()), op: "iade", i: z.tam(0, i - 1) }); } };
  for (let i = 0; i < n; i += 1) { if (i || z.sans(0.35)) ara(i); kart(i); }
  ara(n); if (z.sans(0.25)) ara(n);
  if (z.sans(0.2)) A.push({ gun: gunYap(2027, 1, z.tam(2, 4)), op: "in", tutar: m() });
  if (z.sans(0.06)) A.push({ gun: "2027-01-03", op: "karttan", i: z.tam(0, n - 1), tutar: m() });
  // ---- devirden sonra
  const dokun = z.sans(0.72); const S = [];
  const g2 = [6, 8, 9, 11, 13, 14, 16, 18].map(d => gunYap(2027, 1, d)); if (z.sans(0.3)) g2.push("2027-02-24", "2027-02-26");
  const nOp = dokun ? z.tam(1, 4) : 0;
  if (sup && z.sans(0.75)) S.push({ op: "in", tutar: m(), y: 1 });
  for (let j = 0; j < nOp; j += 1) {
    const i = z.tam(0, n - 1);
    const op = z.sec(["dagit", "dagit", "dagit", "vade", "vade", "tutar", "ekle", "sil", "kapat", "ac", "not", "in", "karttan", "odemeSil"]);
    S.push({ op, i, count: z.tam(1, 5), ilk: gunYap(2027, z.tam(1, 12), z.sec(KG)), sira: z.tam(0, 3), tutar: m(), ay: z.sec([1, 1, 2]) }); et.add("+" + op);
  }
  if (!nOp && z.sans(0.5)) S.push({ op: "in", tutar: m() });
  const secili = []; while (secili.length < S.length) { const g = z.sec(g2); if (!secili.includes(g)) secili.push(g); } secili.sort();
  S.forEach((s, j) => A.push({ gun: secili[j], ...s }));
  return { ad: `Cari ${String(seed).padStart(2, "0")}-${String(no).padStart(3, "0")}`, adim: A, dokun: S.some(s => !["in", "odemeSil", "not"].includes(s.op)), et: [...et], k: [], f: [], od: [] };
}
export async function uygula(p, o, s) {
  const son = async pr => { const r = await pr; return r.status >= 200 && r.status < 300 ? { ok: 1, d: r.data } : { ok: 0, k: `${r.status} ${r.data?.code || r.code || ""} ${String(r.data?.error || r.error || "").slice(0, 160)}` }; };
  const w = p.w, C = o.C, api = p.api;
  const kartId = o.k[s.i];
  const bos = { cash: [], cheques: [], endorse: [] };
  const fat = (qty, fiyat, payment) => son(api.post(w("invoices"), { kind: "sale", accountId: C, issueDate: s.gun, lines: [{ name: "Hizmet", qty, unitPrice: fiyat, discountRate: 0, vatRate: 0 }], payment: { ...bos, ...payment }, force: true, cashForce: true }));
  const inst = { rest: "installments", installments: { count: s.count, firstDue: s.ilk, everyMonths: s.ay || 1 } };
  if (s.op === "in" || s.op === "borc") {
    const r = await son(api.post(w(`accounts/${C}/entries`), { kind: s.op === "in" ? "in" : "debt", amount: String(s.tutar), date: s.gun, note: "x", method: "cash", similarOk: true, cashForce: true }));
    if (r.ok && s.op === "in") o.od.push(r.d.entry?.id || r.d.entryId || r.d.id); return r.ok ? "ok" : r.k;
  }
  if (s.op === "fatura") { const r = await fat(1, s.fiyat, { rest: "open", dueDate: s.vade }); return r.ok ? "ok" : r.k; }
  if (s.op === "supheli") { const r = await son(api.post(w(`accounts/${C}/doubtful`), { amount: String(s.tutar), date: s.gun, reason: "other" })); return r.ok ? "ok" : r.k; }
  if (s.op === "kart") {
    let r;
    if (s.t === "fatura" || s.t === "pesin") {
      r = await fat(s.count, s.fiyat, { ...inst, ...(s.t === "pesin" ? { cash: [{ amount: Math.round(s.fiyat * s.count * 30) / 100, method: "cash" }] } : {}) });
      if (r.ok) { const f = await p.ok("f", api.get(w(`invoices/${r.d.id}`))); o.k[s.i] = f.planId; o.f[s.i] = { id: f.id, line: f.lines[0].id, fiyat: s.fiyat }; }
    } else {
      if (s.t === "borc") await p.ok("borç", api.post(w(`accounts/${C}/entries`), { kind: "debt", amount: String(s.toplam), date: s.gun, note: "b", similarOk: true }));
      const govde = { name: `Kart ${s.i}`, registeredOn: s.gun, total: String(s.toplam), accountId: C, mode: "auto", count: String(s.count), firstDue: s.ilk, coversBalance: s.t === "borc" };
      r = await son(api.post(w("plans"), govde));
      if (!r.ok && s.t === "borc") r = await son(api.post(w("plans"), { ...govde, coversBalance: false }));
      if (r.ok) { o.k[s.i] = r.d.id ?? r.d.plan.id; if (s.t === "bolunmemis") { const k = await p.ok("k", api.get(w(`plans/${o.k[s.i]}`))); if (k.items.length > 1) await son(api.del(w(`plans/${o.k[s.i]}/items/${k.items.at(-1).id}`))); } }
    }
    if (!r.ok) throw new Error(`kart ${o.ad} ${JSON.stringify(s)} ${r.k}`); return "ok";
  }
  if (s.op === "karttan") { const r = await son(api.post(w(`plans/${kartId}/entries`), { kind: "in", amount: String(s.tutar), method: "cash", date: s.gun, similarOk: true, cashForce: true })); return r.ok ? "ok" : r.k; }
  if (s.op === "iade") { const f = o.f[s.i]; if (!f) return "yok"; const r = await son(api.post(w("invoices"), { kind: "sale_return", accountId: C, originalId: f.id, issueDate: s.gun, lines: [{ originLineId: f.line, name: "Hizmet", qty: 1, unitPrice: f.fiyat, discountRate: 0, vatRate: 0 }], payment: { ...bos, rest: "open" }, force: true, cashForce: true })); return r.ok ? "ok" : r.k; }
  const u = `plans/${kartId}`;
  if (s.op === "dagit") { const r = await son(api.post(w(`${u}/distribute`), { count: s.count, firstDue: s.ilk, everyMonths: s.ay })); return r.ok ? "ok" : r.k; }
  if (s.op === "kapat" || s.op === "ac" || s.op === "not") { const r = await son(api.put(w(u), s.op === "not" ? { note: "yeni not" } : { status: s.op === "kapat" ? "closed" : "active" })); return r.ok ? "ok" : r.k; }
  if (s.op === "odemeSil") { const id = o.od.at(-1); if (!id || !o.yeniOd) return "yok"; const r = await son(api.del(w(`accounts/${C}/entries/${id}?cashForce=1`))); if (r.ok) o.od.pop(); return r.ok ? "ok" : r.k; }
  const k = await p.ok("k", api.get(w(u))); const it = k.items[s.sira % Math.max(1, k.items.length)];
  if (s.op === "ekle") { const r = await son(api.post(w(`${u}/items`), { dueDate: s.ilk, amount: String(s.tutar) })); return r.ok ? "ok" : r.k; }
  if (!it) return "taksit yok";
  const r = s.op === "sil" ? await son(api.del(w(`${u}/items/${it.id}`))) : await son(api.put(w(`${u}/items/${it.id}`), s.op === "vade" ? { dueDate: s.ilk } : { amount: String(s.tutar) }));
  return r.ok ? "ok" : r.k;
}
