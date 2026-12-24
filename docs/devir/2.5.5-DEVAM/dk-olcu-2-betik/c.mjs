// Rastgele hücreler: bağımsız ölçü = cari bakiyesi. KOK = kod kopyası. TOHUM, ADET.
import path from "node:path";
const KOK = process.env.KOK; const I = p => import(path.join(KOK, p));
const { bootGO, ACC } = await I("test/gider-odemesi-255-ortak.mjs");
const T0 = Date.now();
const go = await bootGO(); const { api } = go;
const N = Number(process.env.ADET || 60), tohum0 = Number(process.env.TOHUM || 1);
const turler = (process.env.TURLER || "borc,alacak,satis,satis,alis,alis,in,inb,out,outb,iade,aiade,mahsup,cek,vcek").split(",");
const dun = n => new Date(Date.parse("2026-06-01T00:00:00Z") + n * 86400000).toISOString().slice(0, 10);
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
  const PP = [0,1,2].map(() => 1000 * (1 + sec(12))); const ARA = [0,1].map(() => { const t = (process.env.ARA || "borc,satis,yok").split(","); return [t[sec(t.length)], 1 + sec(6), sec(100)]; }); const P = 1000 * (1 + sec(20)); const oSonra = sec(3) === 0 ? [["in", "alis", "alacak", "satis", "iade"][sec(5)], 1 + sec(9), sec(100)] : null;
  for (const yol of ["bas", "son"]) combos.push({ c, yol, type, ops: ad, P, PP, ARA, oSonra, f: [], a: [], log: [] });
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

const gunler = ["2026-07-10", "2026-08-10", "2026-09-10"], araGun = ["2026-07-25", "2026-08-25"], SON = "2026-10-01";
const vv = l => (l || []).map(r => [r.label ?? r.title ?? "", r.amount ?? r.remaining, r.date ?? r.dueDate]).sort().map(String).join(" ; ");
const foto = async k => { const f = []; for (const r of [...k.f, ...k.a]) f.push((await kart(r.id)).open); const o = await must("o", api.get(`${ACC}/${k.id}/open-payable?date=${SON}`)); return { b: await go.bakiye(k.id), f, acik: o.open, alinan: o.received }; };
for (const k of combos) { k.e = []; k.g = []; k.cumle = []; k.bas0 = await foto(k); }
for (let i = 0; i < 3; i++) { for (const k of combos) { const r = k.yol === "bas" ? await go.gider(k.id, k.PP[i], gunler[i]) : await go.odeme(k.id, k.PP[i], gunler[i]); k.e.push(r.entryId); } if (i < 2) for (const k of combos) if (k.ARA[i][0] !== "yok") await op(k, k.ARA[i], araGun[i]); }
for (const k of combos) if (k.yol === "son") for (const i of process.env.TERS ? [2, 1, 0] : [0, 1, 2]) {
  const o = await must("on", api.get(`${ACC}/${k.id}/open-payable?date=${gunler[i]}&payment=${k.e[i]}&amount=${k.PP[i]}`));
  const y = (await go.duzelt(k.id, k.e[i], { expense: true, expenseCode: "rent" })).expenseWritten; const s = await foto(k);
  if (o.expense !== y.amount || (o.received && o.received !== s.alinan)) H(`t${tohum0} c${k.c} [${k.log.join(", ")}] ödemeler ${k.PP} işaretlenen ${i}`, "cümle≠sonuç", [o, y, s]);
}
const v = Map.groupBy(await go.vade(""), r => r.ref?.id); let ayni = 0, fark = 0;
for (let i = 0; i < combos.length; i += 2) { const r = []; for (const k of [combos[i], combos[i + 1]]) { const s = await foto(k); r.push({ gider: k.e.map(e => go.tutar(e)), ...s, vade: vv(v.get(k.id)) }); if (Math.abs(s.b) >= 0 && Math.round(100 * (s.acik + s.alinan)) !== Math.round(100 * Math.max(0, -s.b))) H(k.log.join(), "acik+alinan", s); }
  if (JSON.stringify(r[0]) === JSON.stringify(r[1])) ayni++; else { fark++; H(`t${tohum0} c${combos[i].c} ${combos[i].type} [${combos[i].log.join(", ")}] ödemeler ${combos[i].PP}`, "baştan≠sonradan (aylar)", r); } }
const m = await must("m", api.get("/api/workspace/ledger/integrity")); if (!m.ok) H("hepsi", "MUTABAKAT", m.failures);
console.log(`SONUC aylar cift ${combos.length / 2} aynı ${ayni} fark ${fark} ${JSON.stringify(say)} mutabakat ${m.ok} ${(Date.now() - T0) / 1000}s`);
await go.server.close(); process.exit(0);
