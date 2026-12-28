// kullanım: node fuzz.mjs <ağaç> <tohum> <adet> [devirli]  — rastgele cari dizileri; A: hedef+geri alma, B: hedefsiz ikiz (aynı dosyada iki ayrı cari)
import fs from "node:fs";
const [agac, tohumS, adetS, tekS = ""] = process.argv.slice(2);
process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const { boot } = await import(`${agac}/test/banka-210-ortak.mjs`);
const { islemler, saat, kurus } = await import(`${agac}/test/fixtures/para-254-ortak.mjs`);
const { rng } = await import(`${agac}/test/mutabakat/motor.mjs`);
const { createLogger } = await import(`${agac}/server/lib/logger.mjs`);
const s = saat("2026-09-01");
const side = await boot({ log: createLogger("silent"), now: s.now });
const company = (await side.api.post("/api/companies", { name: "Deneme" })).data.company.id;
const p = islemler(side.api, company);
const { api, w, ok } = p;
const trash = ek => w("x").replace(/\/api\/workspace\/x/, `/api/admin/trash${ek}`);
const gun = n => new Date(Date.UTC(2026, 8, 1) + n * 86400000).toISOString().slice(0, 10);
const urun = (await ok("ürün", api.post(w("stock"), { name: "Defter", unit: "Adet", unitPrice: "10", openingQty: "100000", openingCash: false, openingDate: "2026-09-01" }))).id;
const TURLER = ["borc-sil-geri", "stok-iade-sil", "iade-iptal", "stok-iade-sil-geri", "alacak-sil", "tahsilat-sil", "kart-kapat-ac", "kart-sil-geri", "fatura-iptal", "alis-iptal", "borc-ekle-sil", "tahsilat-sil-geri", "alacak-sil-geri"];
function uret(R, no) {
  const tur = tekS || TURLER[no % TURLER.length];
  const adim = []; let k = R.int(1, 5);
  const T = () => R.int(1, 60) * 10;
  const say = a => adim.filter(x => x.a === a).length;
  const ekle = (a, ek = {}) => {
    k += R.int(1, 8);
    const x = { a, k, t: T(), ...ek };
    if (a === "borc") { x.t = R.int(5, 90) * 10; x.vade = R.chance(0.6) ? k + R.int(0, 200) : null; }
    if (a === "fatura") { x.t = R.int(5, 90) * 10; x.vade = R.chance(0.5) ? k + R.int(0, 200) : null; }
    if (a === "bkart") { x.oran = R.chance(0.6) ? 1 : R.int(3, 9) / 10; x.n = R.int(1, 5); x.ilk = k + R.int(0, 60); x.bol = R.chance(0.65) ? 1 : R.int(0, 7) / 10; }
    if (a === "karttan") x.sira = R.int(0, 5);
    if (a === "iade") { x.sira = R.int(0, 5); x.oran = R.chance(0.3) ? 1 : R.int(1, 9) / 10; }
    adim.push(x); return x;
  };
  ekle(R.chance(0.5) ? "borc" : "fatura");
  if (R.chance(0.5)) ekle(R.chance(0.6) ? "borc" : "fatura");
  if (R.chance(0.25)) ekle(R.pick ? "in" : "in");
  ekle("bkart");
  const orta = n => { for (; n > 0; n--) { const z = R.int(1, 100); ekle(z < 25 ? "in" : z < 38 ? "alacak" : z < 48 ? "karttan" : z < 58 ? "borc" : z < 66 ? "fatura" : z < 76 ? "bkart" : z < 84 ? "alis" : z < 92 ? "stokiade" : "iade"); } };
  const EK = process.env.EK ? process.env.EK.split(",") : [];
  if (EK.length) { const eski = ekle; const zar = () => { if (R.chance(0.45)) { const a = EK[R.int(0, EK.length - 1)]; const x = eski(a); x.sira = R.int(0, 5); x.oran = R.chance(0.25) ? 1 : R.int(1, 9) / 10; x.n = R.int(1, 5); x.ilk = k + R.int(0, 60); return; } orta(1); }; const nn = R.int(2, 5); for (let i = 0; i < nn; i++) zar(); }
  orta(R.int(0, 3));
  k += R.int(1, 6); const hedef = { a: "HEDEF", tur, k, t: T(), r: R.int(0, 9), oran: R.chance(0.3) ? 1 : R.int(1, 9) / 10, vade: k + R.int(0, 200) }; adim.push(hedef);
  if (!tur.endsWith("geri") && tur !== "kart-kapat-ac" ) orta(R.int(0, 2));
  k += 1; adim.push({ a: "GERI", k });
  orta(R.int(0, 2));
  return { no, tur, adim, son: Math.max(k + 1, 130 + R.int(0, 60)) };
}
const redler = {};
const AZALTAN = new Set(["in", "alacak", "alis", "karttan", "stokiade", "iade", "borcduzelt", "borcsil", "bagli", "faturaduzelt"]);
const dene = async (ad, is) => { const r = await is; if (r.status !== 200) { redler[`${ad}:${r.status}:${r.code || r.data?.code || ""}`] = (redler[`${ad}:${r.status}:${r.code || r.data?.code || ""}`] || 0) + 1; return null; } return r.data; };
async function yap(o, x, kim) {
  const d = gun(x.k); const C = o.C;
  const entry = (kind, t, ek = {}) => dene(kind, api.post(w(`accounts/${C}/entries`), { kind, amount: String(t), date: d, note: kind, method: "cash", similarOk: true, cashForce: true, ...ek }));
  const belge = (kind, t, vade) => dene(kind, api.post(w("invoices"), { kind, accountId: C, issueDate: d, ...(kind === "purchase" ? { number: `A${C.slice(-10)}-${o.say = (o.say || 0) + 1}` } : {}), lines: [{ name: "Hizmet", qty: t / 10, unitPrice: 10, discountRate: 0, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "open", ...(vade ? { dueDate: gun(vade) } : {}) }, force: true, cashForce: true }));
  const iade = async (f, oran) => { const l = f.line; const q = Math.max(1, Math.floor(f.t / 10 * oran)); return dene("iade", api.post(w("invoices"), { kind: "sale_return", accountId: C, originalId: f.id, issueDate: d, lines: [{ originLineId: l, name: "Hizmet", qty: q, unitPrice: 10, discountRate: 0, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true, cashForce: true })); };
  const stokiade = t => dene("stokiade", api.post(w(`stock/${urun}/moves`), { kind: "in", reason: "return", qty: String(t / 10), unitPrice: "10", pay: "account", accountId: C, date: d }));
  const sil = id => dene("hareket-sil", api.del(w(`accounts/${C}/entries/${id}?cashForce=1`)));
  const geri = async ref => { const c = (await ok("silinenler", api.get(trash("")))).find(r => r.ref === ref || r.id.endsWith(`:${ref}`)); return dene("geri-yukle", api.post(trash("/restore"), { id: c.id, force: true, cashForce: true })); };
  switch (x.a) {
    case "borc": { const r = await entry("debt", x.t, x.vade ? { dueDate: gun(x.vade) } : {}); if (r) o.b.push({ id: r.entryId, t: x.t }); return r; }
    case "fatura": { const r = await belge("sale", x.t, x.vade); if (r) o.f.push({ id: r.id, line: (await ok("f", api.get(w(`invoices/${r.id}`)))).lines[0].id, t: x.t }); return r; }
    case "alis": return belge("purchase", x.t);
    case "in": { const r = await entry("in", x.t); if (r) o.h.push(r.entryId); return r; }
    case "alacak": { const r = await entry("credit", x.t); if (r) o.al.push(r.entryId); return r; }
    case "karttan": { if (!o.k.length) return 0; const pid = o.k[x.sira % o.k.length]; const r = await dene("karttan", api.post(w(`plans/${pid}/entries`), { kind: "in", amount: String(x.t), method: "cash", date: d, similarOk: true, cashForce: true })); return r; }
    case "bkart": {
      const free = o.free ??= null; const c = await ok("cari", api.get(w(`accounts/${C}`)));
      const acik = Math.max(0, c.totals.balance - c.plans.filter(q => q.status === "active").reduce((a, q) => a + q.totals.remaining, 0));
      const t = Math.floor(acik * x.oran / 10) * 10; if (!(t > 0)) return 0;
      const elle = x.bol < 1;
      const r = await dene("bkart", api.post(w("plans"), { name: "K", registeredOn: d, total: String(t), accountId: C, mode: elle ? "manual" : "auto", ...(elle ? {} : { count: String(x.n), firstDue: gun(x.ilk) }), coversBalance: true }));
      if (!r) return 0; const id = r.id ?? r.plan.id; o.k.push(id);
      if (elle) { const b = Math.floor(t * x.bol / 10) * 10; if (b > 0) await dene("taksit-ekle", api.post(w(`plans/${id}/items`), { dueDate: gun(x.ilk), amount: String(b) })); }
      return 1; }
    case "iade": { if (!o.f.length) return 0; return iade(o.f[x.sira % o.f.length], x.oran); }
    case "stokiade": return stokiade(x.t);
    case "kilit": await p.kilit("2026-12-31"); return 1;
    case "tfatura": { const pes = x.oran < 0.4 ? Math.floor(x.t * x.oran / 10) * 10 : 0; const r = await dene("tfatura", api.post(w("invoices"), { kind: "sale", accountId: C, issueDate: d, lines: [{ name: "Hizmet", qty: x.t / 10, unitPrice: 10, discountRate: 0, vatRate: 0 }], payment: { cash: pes ? [{ amount: pes, method: "cash" }] : [], cheques: [], endorse: [], rest: "installments", installments: { count: x.n, firstDue: gun(x.ilk), everyMonths: 1 } }, force: true, cashForce: true })); if (r) { const f = await ok("f", api.get(w(`invoices/${r.id}`))); o.f.push({ id: r.id, line: f.lines[0].id, t: x.t }); o.k.push(f.planId); } return r; }
    case "yenikart": { const r = await dene("yenikart", api.post(w("plans"), { name: "Y", registeredOn: d, total: String(x.t), accountId: C, mode: "auto", count: String(x.n), firstDue: gun(x.ilk), coversBalance: false })); if (r) o.k.push(r.id ?? r.plan.id); return r; }
    case "borcduzelt": { if (!o.b.length) return 0; const b = o.b[x.sira % o.b.length]; const c = await ok("c", api.get(w(`accounts/${C}`))); const e = c.entries?.find(q => q.id === b.id) || c.ledger.find(q => q.id === b.id); const t = Math.max(10, Math.floor(b.t * x.oran / 10) * 10); const r = await dene("borcduzelt", api.put(w(`accounts/${C}/entries/${b.id}`), { kind: "debt", amount: String(t), date: e.date, note: "debt", dueDate: e.dueDate || "", similarOk: true })); if (r) b.t = t; return r; }
    case "borcsil": { if (!o.b.length) return 0; const i = x.sira % o.b.length; const [b] = o.b.splice(i, 1); return sil(b.id); }
    case "faturaduzelt": { if (!o.f.length) return 0; const f = o.f[x.sira % o.f.length]; const t = Math.max(10, Math.floor(f.t * x.oran / 10) * 10); const eski = await ok("f", api.get(w(`invoices/${f.id}`))); const r = await dene("faturaduzelt", api.post(w(`invoices/${f.id}/edit`), { kind: "sale", accountId: C, issueDate: eski.issueDate, lines: [{ name: "Hizmet", qty: t / 10, unitPrice: 10, discountRate: 0, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "open", ...(eski.dueDate ? { dueDate: eski.dueDate } : {}) }, force: true, cashForce: true })); if (r) { f.t = t; f.line = (await ok("f", api.get(w(`invoices/${f.id}`)))).lines[0].id; } return r; }
    case "faturaiptal": { if (!o.f.length) return 0; const i = x.sira % o.f.length; const [f] = o.f.splice(i, 1); const r = await dene("iptal", api.post(w(`invoices/${f.id}/cancel`), { reason: "x", force: true, cashForce: true, stockForce: true })); return r; }
    case "bagli": { if (!o.f.length) return 0; return entry("in", x.t, { invoiceId: o.f[x.sira % o.f.length].id }); }
    case "kapat": { if (!o.k.length) return 0; const id = o.k[x.sira % o.k.length]; const q = await api.get(w(`plans/${id}`)); if (q.status !== 200 || q.data.status !== "active") return 0; return dene("kapat", api.put(w(`plans/${id}`), { status: "closed", closeRemaining: q.data.totals.remaining })); }
    case "HEDEF": {
      if (kim === "B") return 1;
      const sec = l => l[x.r % l.length];
      switch (x.tur) {
        case "borc-sil-geri": { if (!o.b.length) return 0; const b = sec(o.b); o.g = b.id; return sil(b.id); }
        case "tahsilat-sil-geri": { if (!o.h.length) return 0; o.g = sec(o.h); return sil(o.g); }
        case "alacak-sil-geri": { if (!o.al.length) return 0; o.g = sec(o.al); return sil(o.g); }
        case "stok-iade-sil": { const r = await stokiade(x.t); o.g = r?.moveId; return r; }
        case "stok-iade-sil-geri": { const c = await ok("c", api.get(w(`accounts/${C}`))); const l = c.ledger.filter(q => q.origin === "stock"); if (!l.length) return 0; o.g = sec(l).sourceId; return dene("stoksil", api.del(w(`stock/${urun}/moves/${o.g}?cashForce=1&force=1`))); }
        case "iade-iptal": { if (!o.f.length) return 0; const r = await iade(sec(o.f), x.oran); o.g = r?.id; return r; }
        case "alacak-sil": { const r = await entry("credit", x.t); o.g = r?.entryId; return r; }
        case "tahsilat-sil": { const r = await entry("in", x.t); o.g = r?.entryId; return r; }
        case "borc-ekle-sil": { const r = await entry("debt", x.t, { dueDate: gun(x.vade) }); o.g = r?.entryId; return r; }
        case "fatura-iptal": { const r = await belge("sale", x.t, x.vade); o.g = r?.id; return r; }
        case "alis-iptal": { const r = await belge("purchase", x.t); o.g = r?.id; return r; }
        case "kart-kapat-ac": { if (!o.k.length) return 0; o.g = sec(o.k); const c = await ok("k", api.get(w(`plans/${o.g}`))); return dene("kapat", api.put(w(`plans/${o.g}`), { status: "closed", closeRemaining: c.totals.remaining })); }
        case "kart-sil-geri": { if (!o.k.length) return 0; o.g = sec(o.k); return dene("kartsil", api.del(w(`plans/${o.g}?cashForce=1`))); }
      } return 0; }
    case "GERI": {
      if (kim === "B" || !o.g) return 1;
      const t = o.tur;
      if (t.endsWith("-geri")) return (o.geri = await geri(o.g));
      if (t === "stok-iade-sil") return (o.geri = await dene("stoksil", api.del(w(`stock/${urun}/moves/${o.g}?cashForce=1&force=1`))));
      if (["alacak-sil", "tahsilat-sil", "borc-ekle-sil"].includes(t)) return (o.geri = await sil(o.g));
      if (t === "kart-kapat-ac") return (o.geri = await dene("ac", api.put(w(`plans/${o.g}`), { status: "active" })));
      return (o.geri = await dene("iptal", api.post(w(`invoices/${o.g}/cancel`), { reason: "x", force: true, cashForce: true, stockForce: true })));
    }
  }
}
async function oku(o) {
  const c = await ok("cari", api.get(w(`accounts/${o.C}`)));
  const kart = [];
  const sorun = [];
  let toplam = 0;
  for (const id of o.k) {
    const kr = await api.get(w(`plans/${id}`)); if (kr.status === 404) { kart.push("yok"); continue; } const k = kr.data; const t = k.totals;
    const listede = c.plans.find(q => q.id === id);
    const dort = q => [q.total, q.paid, q.returned || 0, q.nettedNote || 0, q.nettedBuy || 0, q.remaining, q.overdue].map(v => kurus(v)).join("/");
    const uc = q => dort(q).split("/").slice(0, 6).join("/"); if (listede && k.state === "overdue" && listede.totals.overdueCount !== t.overdueCount) o.sayi = `${listede.totals.overdueCount} ↔ ${t.overdueCount}`;
    if (listede && (uc(listede.totals) !== uc(t) || listede.state !== k.state)) sorun.push(`kart≠cari ${dort(t)} ${k.state} ↔ ${dort(listede.totals)} ${listede.state}`);
    const fark = kurus(t.total) - [t.paid, t.returned || 0, t.nettedNote || 0, t.nettedBuy || 0, t.remaining].reduce((a, v) => a + kurus(v), 0);
    if (fark !== 0) sorun.push(`toplam≠parçalar ${dort(t)} fark ${fark / 100}`);
    const itemKalan = k.items.reduce((a, i) => a + kurus(i.remaining), 0);
    if (itemKalan > kurus(t.remaining)) sorun.push(`taksit kalanı ${itemKalan / 100} > Kalan ${t.remaining}`);
    if (k.status === "active") toplam += kurus(t.remaining);
    kart.push(`${dort(t)} ${k.state} [${k.items.map(i => `${i.dueDate}:${kurus(i.amount) / 100}→${kurus(i.remaining) / 100}`).join(" ")}]`);
  }
  if (toplam > Math.max(0, kurus(c.totals.balance))) sorun.push(`kartların Kalan'ı ${toplam / 100} > bakiye ${c.totals.balance}`);
  if (kurus(c.totals.overdueDebt) > Math.max(0, kurus(c.totals.balance))) sorun.push(`Gecikmiş ${c.totals.overdueDebt} > bakiye ${c.totals.balance}`);
  return { bakiye: c.totals.balance, gecikmis: c.totals.overdueDebt, kart, sorun };
}
if (process.env.DIZI) {
  const L = JSON.parse(fs.readFileSync(process.env.DIZI, "utf8")); 
  const O = []; for (const z of L) O.push({ ad: z.ad, z, tur: z.tur || "", b: [], f: [], h: [], al: [], k: [], C: await p.cari(z.ad) });
  const cev = v => (typeof v === "string" ? Math.round((Date.parse(v) - Date.UTC(2026, 8, 1)) / 86400000) : v);
  for (const o of O) { console.log(`\n### ${o.ad}`); }
  const isler = O.flatMap(o => o.z.adim.map((x, i) => ({ o, i, x: { ...x, k: cev(x.k), ...(x.vade ? { vade: cev(x.vade) } : {}), ...(x.ilk !== undefined ? { ilk: cev(x.ilk) } : {}) } }))).sort((a, b) => a.x.k - b.x.k || a.i - b.i);
  let son = ""; const cik = {};
  for (const { o, x } of isler) {
    if (gun(x.k) !== son) { son = gun(x.k); s.gun(son); }
    let r = 1; if (x.a !== "oku") r = await yap(o, x, x.kim || "A");
    const q = await oku(o);
    (cik[o.ad] ||= []).push(`${gun(x.k)} ${x.a} ${x.tur || ""} ${x.t ?? ""}${r ? "" : " RED"}  → bakiye ${q.bakiye} gecikmiş ${q.gecikmis}${q.sorun.length ? "  !! " + q.sorun.join("; ") : ""}${q.kart.map(c => "\n        " + c).join("")}`);
  }
  for (const [ad, l] of Object.entries(cik)) console.log(`## ${ad}\n  ${l.join("\n  ")}`);
  console.log(JSON.stringify(redler)); await side.server.close(); process.exit(0);
}
const cikti = [];
try {
  const diziler = [];
  for (let i = 0; i < Number(adetS); i++) diziler.push(uret(rng((Math.imul(Number(tohumS), 1000003) + i * 7919) >>> 0), i));
  if (process.env.YAZ) { const z = diziler[Number(process.env.YAZ)]; console.log(JSON.stringify([{ ad: `dizi ${z.no}`, tur: z.tur, adim: [...z.adim.map(x => (process.env.KIM === "B" && ["HEDEF", "GERI"].includes(x.a) ? null : x)).filter(Boolean), { a: "oku", k: z.son }] }])); await side.server.close(); process.exit(0); }
  if (process.env.DEVIR) {
    // aynı diziler: DEVIR=1 5 Ocak'ta programın devri, DEVIR=0 yalnız dönem kilidi. Son 3 adım yeni yılda (6–16 Ocak).
    const { devret } = await import(`${agac}/test/fixtures/ikiz-255-ortak.mjs`);
    const O = []; const YENI = ["in", "alacak", "karttan", "stokiade", "iade", "borc", "alis", "tfatura", "bkart"];
    for (const z of diziler) { const R = rng(z.no * 31 + 7 + Number(tohumS)); const ad = z.adim.filter(x => !["HEDEF", "GERI"].includes(x.a)); const son = Math.max(...ad.map(x => x.k)); const kay = Math.max(0, R.int(60, 118) - son); for (const x of ad) { x.k = Math.min(119, x.k + kay); if (x.vade) x.vade += kay; if (x.ilk) x.ilk += kay; }
      let k = 126; for (let i = R.int(1, 3); i > 0; i--) { k += R.int(1, 4); ad.push({ a: YENI[R.int(0, YENI.length - 1)], k, t: R.int(2, 40) * 10, sira: R.int(0, 5), oran: R.chance(0.3) ? 1 : R.int(1, 9) / 10, n: R.int(1, 4), ilk: k + R.int(0, 60), bol: R.chance(0.7) ? 1 : 0.4 }); }
      O.push({ z: { ...z, adim: ad }, tur: z.tur, b: [], f: [], h: [], al: [], k: [], C: await p.cari(`M${z.no}`), iz: [], d: [] }); }
    const isler = O.flatMap(o => o.z.adim.map((x, i) => ({ o, x, i }))).sort((a, b) => a.x.k - b.x.k || a.i - b.i);
    let son = "", gecti = false;
    const gecis = async () => { gecti = true; s.gun("2027-01-05"); if (process.env.DEVIR === "1") { await devret(api, company, "2026-12-31", "borc-alacak"); for (const o of O) for (const f of o.f) f.id = `arsiv:2026:${f.id}`; } else await p.kilit("2026-12-31"); for (const o of O) { const q = await oku(o); o.d.push(["DEVİR SONRASI", q]); } };
    for (const { o, x } of isler) { if (x.k >= 126 && !gecti) await gecis(); if (gun(x.k) !== son) { son = gun(x.k); s.gun(son); } const r = await yap(o, x, "A"); const l = `${son} ${x.a} ${x.t ?? ""} ${x.oran ?? ""}${x.vade ? ` vade ${gun(x.vade)}` : ""}${x.ilk !== undefined ? ` n${x.n} ilk ${gun(x.ilk)} bol ${x.bol}` : ""} #${x.sira ?? ""}${r ? "" : " RED"}`; o.iz.push(l); if (x.k >= 126) o.d.push([l, await oku(o)]); }
    if (!gecti) await gecis();
    s.gun("2027-02-20"); for (const o of O) o.d.push(["20.02 OKUMA", await oku(o)]);
    fs.writeFileSync(`${process.env.TMPDIR}/../devir${process.env.DEVIR}-${agac.split("/").pop()}-${tohumS}.json`, JSON.stringify(O.map(o => ({ no: o.z.no, iz: o.iz, d: o.d })), null, 1)); console.log("tamam", O.length, JSON.stringify(redler)); await side.server.close(); process.exit(0);
  }
  if (process.env.INV) {
    const O = []; for (const z of diziler) O.push({ z, tur: z.tur, b: [], f: [], h: [], al: [], k: [], C: await p.cari(`M${z.no}`), iz: [] });
    const isler = O.flatMap(o => o.z.adim.filter(x => !["HEDEF", "GERI"].includes(x.a)).map((x, i) => ({ o, x, i }))).sort((a, b) => a.x.k - b.x.k || a.i - b.i);
    let son = "", ilk = {}; const cik = [];
    for (const { o, x } of isler) { if (o.bitti) continue; if (gun(x.k) !== son) { son = gun(x.k); s.gun(son); } const on = await oku(o); const r = await yap(o, x, "A"); const q = await oku(o); if (r && AZALTAN.has(x.a)) { if (kurus(q.gecikmis) > kurus(on.gecikmis)) q.sorun.push(`Gecikmiş arttı ${on.gecikmis} → ${q.gecikmis}`); } o.iz.push(`${son} ${x.a} ${x.t ?? ""}${x.oran ? ` oran ${x.oran}` : ""}${x.vade ? ` vade ${gun(x.vade)}` : ""}${x.a === "bkart" ? ` n${x.n} ilk ${gun(x.ilk)} bol ${x.bol}` : ""}${x.sira !== undefined ? ` #${x.sira}` : ""}${r ? "" : " (YOK/RED)"} (önce gec ${on.gecikmis}) → bakiye ${q.bakiye} gec ${q.gecikmis} ${q.kart.join(" ‖ ")}`); if (q.sorun.length) { o.bitti = 1; cik.push({ no: o.z.no, tur: x.a, n: o.iz.length, SORUN: q.sorun, iz: o.iz }); } }
    const say = {}; for (const c of cik) say[c.tur] = (say[c.tur] || 0) + 1;
    console.log(JSON.stringify({ agac: agac.split("/").pop(), tohum: tohumS, dizi: O.length, sorunlu: cik.length, sonAdim: say, redler }));
    fs.writeFileSync(`${process.env.TMPDIR}/../inv-${agac.split("/").pop()}-${tohumS}.json`, JSON.stringify(cik.sort((x, y) => x.n - y.n), null, 1)); await side.server.close(); process.exit(0);
  }
  const O = [];
  for (const z of diziler) for (const kim of ["A", "B"]) O.push({ z, kim, tur: z.tur, b: [], f: [], h: [], al: [], k: [], C: await p.cari(`M${z.no}${kim}`), iz: [] });
  const isler = O.flatMap(o => o.z.adim.map((x, i) => ({ o, x, i, k: x.k }))).concat(O.map(o => ({ o, x: null, k: o.z.son, i: 99 }))).sort((a, b) => a.k - b.k || a.i - b.i);
  let son = "";
  for (const { o, x, k } of isler) {
    if (gun(k) !== son) { son = gun(k); s.gun(son); }
    if (!x) { o.r = await oku(o); continue; }
    const r = await yap(o, x, o.kim);
    o.iz.push(`${gun(x.k).slice(5)} ${x.a}${x.tur ? ` ${x.tur}` : ""} ${x.t ?? ""}${x.oran ? ` oran ${x.oran}` : ""}${x.vade ? ` vade ${gun(x.vade)}` : ""}${x.a === "bkart" ? ` n${x.n} ilk ${gun(x.ilk)} bol ${x.bol}` : ""}${x.sira !== undefined ? ` #${x.sira}` : ""}${r ? "" : " (YOK/RED)"}`);
  }
  let sayiFark = O.filter(o => o.sayi).length; let ayni = 0, fark = 0, atla = 0, sorunlu = 0;
  const yol = {};
  for (let i = 0; i < O.length; i += 2) {
    const [a, b] = [O[i], O[i + 1]];
    const y = (yol[a.tur] ||= { ayni: 0, fark: 0, atla: 0 });
    const kisa = r => JSON.stringify([r.bakiye, r.gecikmis, r.kart]);
    if (!a.g || !a.geri) { atla++; y.atla++; }
    else if (kisa(a.r) === kisa(b.r)) { ayni++; y.ayni++; }
    else { fark++; y.fark++; cikti.push({ no: a.z.no, tur: a.tur, FARK: 1, n: a.iz.length, a: a.r, b: b.r, iz: a.iz }); }
    if (b.r.sorun.length) { sorunlu++; cikti.push({ no: b.z.no, tur: "B", SORUN: b.r.sorun, n: b.iz.length, b: b.r, iz: b.iz }); }
    else if (a.r.sorun.length) { sorunlu++; cikti.push({ no: a.z.no, tur: a.tur, SORUN: a.r.sorun, n: a.iz.length, a: a.r, iz: a.iz }); }
  }
  console.log(JSON.stringify({ agac: agac.split("/").pop(), tohum: tohumS, ayni, fark, atla, sorunlu, sayiFark, yol, redler }));
  fs.writeFileSync(`${process.env.TMPDIR}/../fuzz-${agac.split("/").pop()}-${tohumS}${tekS}.json`, JSON.stringify(cikti.sort((x, y) => x.n - y.n), null, 1));
} finally { await side.server.close(); }
process.exit(0);
