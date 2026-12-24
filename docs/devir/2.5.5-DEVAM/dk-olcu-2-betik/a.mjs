// Rastgele hücreler: bağımsız ölçü = cari bakiyesi. KOK = kod kopyası. TOHUM, ADET.
import path from "node:path";
const KOK = process.env.KOK; const I = p => import(path.join(KOK, p));
const { bootGO, ACC } = await I("test/gider-odemesi-255-ortak.mjs");
const T0 = Date.now();
const go = await bootGO(); const { api } = go;
const N = Number(process.env.ADET || 60), tohum0 = Number(process.env.TOHUM || 1);
const turler = (process.env.TURLER || "borc,alacak,satis,satis,alis,alis,in,inb,out,outb,iade,aiade,mahsup,cek,vcek").split(",");
const dun = n => new Date(Date.parse("2026-09-01T00:00:00Z") + n * 86400000).toISOString().slice(0, 10);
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
    else if (t === "cek" || t === "vcek") await must("çek", api.post("/api/workspace/cheques", { direction: t === "cek" ? "in" : "out", instrument: "cheque", serialNo: `C${++sno}`, bank: "Akbank", amount: String(bin * 1000), issueDate: gun, dueDate: "2026-12-30", accountId: k.id }));
    k.log.push(`${gun.slice(5)} ${t} ${bin}.000`);
  } catch (e) { k.log.push(`${t} RED ${e.message.slice(0, 90)}`); say.red = (say.red || 0) + 1; if (say.red < 4) console.log("red", t, e.message.slice(0, 200)); }
}
for (let d = 0; d < 7; d++) for (const k of combos) if (k.ops[d]) await op(k, k.ops[d], dun(d * 5));
const G = dun(38), G2 = dun(45);
const foto = async k => {
  const f = {}; for (const r of [...k.f, ...k.a]) f[r.id] = (await kart(r.id)).open;
  return { b: await go.bakiye(k.id), f };
};
const vadeHepsi = async () => Map.groupBy(await go.vade(""), r => r.ref?.id);
const okuAcik = async k => must("open", api.get(`${ACC}/${k.id}/open-payable?date=${G}`));
for (const k of combos) { k.once = await foto(k); k.acik = await okuAcik(k); }
const v0 = await vadeHepsi();
for (const k of combos) { if (k.yol === "bas") { const r = await go.gider(k.id, k.P, G); k.e = r.entryId; k.y = r.expenseWritten; } else k.e = (await go.odeme(k.id, k.P, G)).entryId; }
for (const k of combos) if (k.yol === "son") k.kutusuz = await foto(k);
for (const k of combos) if (k.oSonra && process.env.SONRAKI) await op(k, k.oSonra, G2);
for (const k of combos) if (k.yol === "son") {
  k.on = await must("on", api.get(`${ACC}/${k.id}/open-payable?date=${G}&payment=${k.e}&amount=${k.P}`));
  k.y = (await go.duzelt(k.id, k.e, { expense: true, expenseCode: "rent" })).expenseWritten;
}
const v1 = await vadeHepsi();
const vv = l => (l || []).map(r => [r.type ?? r.kind ?? "", r.label ?? r.title ?? "", r.amount ?? r.remaining, r.date ?? r.dueDate]).sort().map(String).join(" ; ");
for (const k of combos) {
  k.sonra = await foto(k); k.acik2 = await okuAcik(k);
  const ad = `t${tohum0} c${k.c} ${k.yol} ${k.type} [${k.log.join(", ")}] ödeme ${k.P} (${G})`;
  k.ad = ad;
  if (process.env.SONRAKI && k.oSonra) continue;
  if (Math.round((k.acik.open + k.acik.received) * 100) !== Math.round(Math.max(0, -k.once.b) * 100)) H(ad, "acik+alinan!=bakiye", [k.acik, k.once.b]);
  const bekle = Math.max(0, k.P - k.acik.open);
  if (k.y.amount !== bekle) H(ad, "gider", [k.y, bekle, k.acik, k.once.b]);
  if (Math.abs(k.sonra.b - (k.once.b + Math.min(k.P, k.acik.open))) > .005) H(ad, "bakiye", [k.once.b, k.sonra.b, k.acik]);
  if (k.once.b >= 0 && (k.y.amount !== k.P || k.sonra.b !== k.once.b)) H(ad, "D1", [k.once.b, k.y, k.sonra.b]);
  for (const id in k.once.f) if (k.sonra.f[id] > k.once.f[id] + .005) H(ad, "fatura yeniden açıldı", [k.once.f, k.sonra.f]);
  if (k.once.b >= 0 && vv(v0.get(k.id)) !== vv(v1.get(k.id))) H(ad, "vade değişti", [vv(v0.get(k.id)), vv(v1.get(k.id))]);
  if ((v1.get(k.id) || []).some(r => /Verilen Avans/.test(JSON.stringify(r))) && !(v0.get(k.id) || []).some(r => /Verilen Avans/.test(JSON.stringify(r)))) H(ad, "yeni avans", vv(v1.get(k.id)));
  if (k.on) { if (k.on.expense !== k.y.amount) H(ad, "cümle gider", [k.on, k.y]); if (k.on.received && k.on.received !== k.acik2.received) H(ad, "cümle alınan", [k.on, k.acik2, k.sonra.b]); }
}
for (let i = 0; i < combos.length; i += 2) { const [a, b] = [combos[i], combos[i + 1]]; if (process.env.SONRAKI && a.oSonra) continue;
  const kim = k => JSON.stringify([k.y, k.sonra.b, Object.values(k.sonra.f), k.acik2.open, k.acik2.received, vv(v1.get(k.id))]); if (kim(a) !== kim(b)) H(a.ad, "baştan≠sonradan", [kim(a), kim(b)]); }
// Kutuyu kaldır → kutusuz hâline döner; sil + geri yükle.
for (const k of combos.filter(k => k.yol === "son").slice(0, 25)) {
  if (process.env.SONRAKI && k.oSonra) continue;
  await go.duzelt(k.id, k.e, { expense: false }); const f = await foto(k);
  if (JSON.stringify(f) !== JSON.stringify(k.kutusuz)) H(k.ad, "kaldırınca eski hâl değil", [k.kutusuz, f]);
}
for (const k of combos.filter(k => k.yol === "bas").slice(0, 25)) {
  await go.sil(k.id, k.e); const f = await foto(k); if (!(process.env.SONRAKI && k.oSonra) && JSON.stringify(f) !== JSON.stringify(k.once)) H(k.ad, "silince eski hâl değil", [k.once, f]);
  await go.geriAl(k.e); const g = await foto(k); if (JSON.stringify(g) !== JSON.stringify(k.sonra)) H(k.ad, "geri alınca farklı", [k.sonra, g]);
}
const r = await must("mutabakat", api.get("/api/workspace/ledger/integrity")); if (!r.ok) H("hepsi", "MUTABAKAT", r.failures);
console.log(`SONUC cari ${combos.length} hata ${hata} ${JSON.stringify(say)} gider>0 ${combos.filter(k => k.y.amount > 0).length} açık>0 ${combos.filter(k => k.acik.open > 0).length} alınan>0 ${combos.filter(k => k.acik.received > 0).length} mutabakat ${r.ok} ${(Date.now() - T0) / 1000}s`);
await go.server.close(); process.exit(0);
