// Rastgele hücreler: bağımsız ölçü = cari bakiyesi. KOK = kod kopyası. TOHUM, ADET.
import path from "node:path";
const KOK = process.env.KOK; const I = p => import(path.join(KOK, p));
const { bootGO, ACC, duzenek } = await I("test/gider-odemesi-255-ortak.mjs");
const T0 = Date.now();
const { devret } = await I("test/fixtures/ikiz-255-ortak.mjs"); const { saat } = await I("test/fixtures/para-254-ortak.mjs"); const S = saat("2026-11-05");
const { yenileBaslat, bitir } = await I("test/fixtures/d4c2-yenile-ortak.mjs"); const { bitir001, oturumOf } = await I("test/fixtures/d4c3-ortak.mjs"); const { writeFileSync } = await import("node:fs");
const DEVIR = process.env.DEVIR === "1"; const kok = await bootGO({ now: S.now }); const ham = kok.api; const SID = (await ham.post("/api/companies", { name: "Deneme" })).data.company.id; const { at } = await I("test/fixtures/devir-d4b2-ortak.mjs");
const api = { ...ham, get: u => ham.get(at(u, SID)), post: (u, b) => ham.post(at(u, SID), b), put: (u, b) => ham.put(at(u, SID), b), del: u => ham.del(at(u, SID)) }; const go = duzenek({ ...kok, api });
const N = Number(process.env.ADET || 60), tohum0 = Number(process.env.TOHUM || 1);
const turler = (process.env.TURLER || "borc,alacak,satis,alis,in,in,inb,outb,iade,mahsup,cek").split(",");
const dun = n => new Date(Date.parse("2026-11-10T00:00:00Z") + n * 86400000).toISOString().slice(0, 10);
const bos = { cash: [], cheques: [], endorse: [], rest: "open" };
let hata = 0; const say = {}; const yazdi = [];
const H = (ad, ne, x) => { hata++; say[ne] = (say[ne] || 0) + 1; if ((say[ne]) <= 4) console.log("HATA", ne, "|", ad, "|", JSON.stringify(x)); };
const must = async (l, p) => { const r = await p; if (!(r.status >= 200 && r.status < 300)) throw new Error(`${l}: ${r.status} ${r.error || JSON.stringify(r.data)}`); return r.data; };
let sno = 0;
const combos = [];
for (let c = 0; c < N; c++) {
  let x = (tohum0 * 1000 + c) * 7919 + 13; const sec = n => ((x = (x * 1103515245 + 12345) % 2147483648) >> 8) % n;
  const type = sec(2) ? "supplier" : "other";
  const ad = Array.from({ length: 2 + sec(5) }, () => [turler[sec(turler.length)], 1 + sec(9), sec(100)]);
  const P = 1000 * (1 + sec(20)); const oSonra = sec(3) === 0 ? [["in", "alis", "alacak", "satis", "iade"][sec(5)], 1 + sec(9), sec(100)] : null;
  for (const yol of ["bas", "son"]) combos.push({ c, yol, type, ops: ad, P, oSonra, f: [], a: [], log: [] });
}
await must("kasa", api.post("/api/workspace/cash/opening", { amount: "5000000", date: "2026-01-01" }));
for (const k of combos) k.id = await go.cari(`K${k.c} ${k.yol}`, k.type);
const fat = body => must("fatura", api.post("/api/workspace/invoices", { payment: bos, force: true, cashForce: true, ...body }));
const kart = async id => { const r = await must("f", api.get(`/api/workspace/invoices/${id}`)); return r.invoice || r; };
async function op(k, [t, bin, s], gun) {
  const L = [{ name: "Hizmet", qty: bin, unitPrice: 1000, discountRate: 0, vatRate: 0, expenseCode: "rent" }];
  const pick = l => l.length ? l[s % l.length] : null;
  try {
    if (t === "borc" || t === "alacak") await go[t](k.id, bin * 1000, gun);
    else if (t === "in" || t === "out") await go.yaz(k.id, { kind: t, amount: bin * 1000, date: gun });
    else if (t === "satis" || t === "alis") { const r = await fat({ kind: t === "satis" ? "sale" : "purchase", ...(t === "alis" ? { number: `AL${++sno}`, pricesIncludeVat: false } : {}), accountId: k.id, issueDate: gun, lines: L }); (t === "satis" ? k.f : k.a).push({ id: r.id, line: (await kart(r.id)).lines[0].id, kalan: bin, bin }); }
    else if (t === "inb" || t === "outb") { const f = pick(t === "inb" ? k.f : k.a); if (!f) return; const o = (await kart(f.id)).open; if (!(o > 0)) return; await go.yaz(k.id, { kind: t.slice(0, -1), amount: Math.min(o, bin * 1000), date: gun, invoiceId: f.id }); }
    else if (t === "iade" || t === "aiade") { const f = pick((t === "iade" ? k.f : k.a).filter(r => r.kalan > 0)); if (!f) return; const q = Math.min(bin, f.kalan); f.kalan -= q; await fat({ kind: t === "iade" ? "sale_return" : "purchase_return", ...(t === "aiade" ? { number: `IA${++sno}` } : {}), accountId: k.id, originalId: f.id, issueDate: gun, lines: [{ originLineId: f.line, qty: q }] }); }
    else if (t === "mahsup") { const f = pick(k.f), a = pick(k.a); if (!f || !a) return; const m = Math.min((await kart(f.id)).open, (await kart(a.id)).open, bin * 1000); if (!(m > 0)) return; await must("mahsup", api.post(`/api/workspace/invoices/${f.id}/offsets`, { counterType: "invoice", counterId: a.id, amount: String(m), date: gun })); }
    else if (t === "cek" || t === "vcek") await must("çek", api.post("/api/workspace/cheques", { direction: t === "cek" ? "in" : "out", instrument: "cheque", serialNo: `C${++sno}`, bank: "Akbank", amount: String(bin * 1000), issueDate: gun, dueDate: "2027-03-30", accountId: k.id }));
    k.log.push(`${gun.slice(5)} ${t} ${bin}.000`);
  } catch (e) { k.log.push(`${t} RED ${e.message.slice(0, 90)}`); say.red = (say.red || 0) + 1; if (say.red < 4) console.log("red", t, e.message.slice(0, 200)); }
}
S.gun("2026-12-20");
for (let d = 0; d < 7; d++) for (const k of combos) if (k.ops[d]) await op(k, k.ops[d], dun(d * 5));

const okuAcik = async (k, g) => must("open", api.get(`${ACC}/${k.id}/open-payable?date=${g}`));
const vv = l => (l || []).map(r => [r.label ?? r.title ?? "", r.amount ?? r.remaining, r.date ?? r.dueDate]).sort().map(String).join(" ; ");
S.gun("2026-12-28");
for (const k of combos) { k.b26 = await go.bakiye(k.id); k.a26 = await okuAcik(k, "2026-12-28"); }
// 2026'da unutulan kira (yarısında) — oturumda işaretlenecek
for (const k of combos) if (process.env.YENILE) k.e26 = (await go.odeme(k.id, 2000, "2026-12-28")).entryId;
for (const k of combos) k.b31 = await go.bakiye(k.id);
S.gun("2027-01-05");
if (DEVIR) await devret(ham, SID); else await go.kilit("2026-12-31");
S.gun("2027-01-20"); const G = "2027-01-20", G2 = "2027-02-20";
for (const k of combos) { k.once = await go.bakiye(k.id); k.acik = await okuAcik(k, G); if (Math.abs(k.once - k.b31) > .005) H(k.log.join(), "devir bakiyeyi değiştirdi", [k.b31, k.once]); }
let v0 = Map.groupBy(await go.vade(""), r => r.ref?.id);
for (const k of combos) if (k.yol === "bas") { const r = await go.gider(k.id, k.P, G); k.e = r.entryId; k.y = r.expenseWritten; } else k.e = (await go.odeme(k.id, k.P, G)).entryId;
for (const k of combos) if (k.yol === "son") { k.on = await must("on", api.get(`${ACC}/${k.id}/open-payable?date=${G}&payment=${k.e}&amount=${k.P}`)); k.y = (await go.duzelt(k.id, k.e, { expense: true, expenseCode: "rent" })).expenseWritten; }
let v1 = Map.groupBy(await go.vade(""), r => r.ref?.id);
S.gun(G2);
for (const k of combos) { k.sonra = await go.bakiye(k.id); k.acik2 = await okuAcik(k, G); const ad = `t${tohum0} c${k.c} ${k.yol} ${k.type} [${k.log.join(", ")}] ödeme ${k.P}`; k.ad = ad;
  if (Math.round(100 * (k.acik.open + k.acik.received)) !== Math.round(100 * Math.max(0, -k.once))) H(ad, "acik+alinan!=bakiye", [k.acik, k.once]);
  if (k.y.amount !== Math.max(0, k.P - k.acik.open)) H(ad, "gider", [k.y, k.acik]);
  if (Math.abs(k.sonra - k.once - Math.min(k.P, k.acik.open)) > .005) H(ad, "bakiye", [k.once, k.sonra, k.acik]);
  if (k.once >= 0 && k.y.amount !== k.P) H(ad, "D1", [k.once, k.y]);
  if (k.once >= 0 && vv(v0.get(k.id)) !== vv(v1.get(k.id))) H(ad, "vade değişti", [vv(v0.get(k.id)), vv(v1.get(k.id))]);
  if (k.on && (k.on.expense !== k.y.amount || (k.on.received && k.on.received !== k.acik2.received))) H(ad, "cümle", [k.on, k.y, k.acik2]);
  const w = (await go.gider(k.id, 3000, G2)).expenseWritten; k.y2 = w; if (w.amount !== Math.max(0, 3000 - k.acik2.open)) H(ad, "ikinci ay", [w, k.acik2]); }
for (let i = 0; i < combos.length; i += 2) { const kim = k => JSON.stringify([k.y, k.y2, k.sonra, vv(v1.get(k.id))]); if (kim(combos[i]) !== kim(combos[i + 1])) H(combos[i].ad, "baştan≠sonradan", [kim(combos[i]), kim(combos[i + 1])]); }
let m = await must("m", api.get("/api/workspace/ledger/integrity")); if (!m.ok) H("hepsi", "MUTABAKAT", m.failures);
const satirlar = Object.fromEntries(combos.map(k => [k.ad, { b26: k.b26, a26: [k.a26.open, k.a26.received], acik: [k.acik.open, k.acik.received], gider: k.y.amount, g2: k.y2.amount, sonra: k.sonra, v: vv(v1.get(k.id)) }]));
if (DEVIR && process.env.YENILE) {
  const is = await yenileBaslat(ham, SID); const u = url => oturumOf(url, SID, is);
  for (const k of combos) { const on = await must("oturum on", ham.get(u(`${ACC}/${k.id}/open-payable?date=2026-12-28&payment=${k.e26}&amount=2000`))); const r = await must("oturum işaret", ham.put(u(`${ACC}/${k.id}/entries/${k.e26}`), { cashForce: true, expense: true, expenseCode: "rent" })); k.y26 = r.expenseWritten; if (on.expense !== k.y26.amount) H(k.ad, "oturum cümle", [on, k.y26]); if (k.y26.amount !== Math.max(0, 2000 - k.a26.open)) H(k.ad, "oturumda gider", [k.y26, k.a26]); }
  { const b = await bitir(ham, is); if (b.state !== "done") H("yenile", "bitmedi", b); };
  for (const k of combos) { const b = await go.bakiye(k.id); satirlar[k.ad].yenileBakiye = b; satirlar[k.ad].g26 = k.y26.amount; if (Math.abs(b - (k.b31 - 0) - (0)) < 0) 0; const bek = k.b26 + Math.min(2000, k.a26.open); satirlar[k.ad].b31yeni = bek; }
  m = await must("m", api.get("/api/workspace/ledger/integrity")); if (!m.ok) H("hepsi", "MUTABAKAT yenile", m.failures);
}
writeFileSync(process.env.CIKTI, JSON.stringify(satirlar));
console.log(`SONUC devir=${DEVIR} yenile=${process.env.YENILE || 0} cari ${combos.length} hata ${hata} ${JSON.stringify(say)} açık>0 ${combos.filter(k => k.acik.open > 0).length} alınan>0 ${combos.filter(k => k.acik.received > 0).length} mutabakat ${m.ok} ${(Date.now() - T0) / 1000}s`);
await kok.server.close(); process.exit(0);
