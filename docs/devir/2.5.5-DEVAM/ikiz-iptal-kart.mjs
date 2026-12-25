// ikiz.mjs <ağaç> <tohum> <sn> — iptalden sonraki kart küçülmesinin KESİN denetimi.
// Her dizi iki müşteride birebir yürütülür; tek fark: ikizde iptal edilen fatura HİÇ yazılmaz. İptal = fatura hiç yazılmamış gibi; ikizin kartlarında gösterilen Tahsil Edilen,
// kesmeden ÖNCEKİ ölçüdür. İptal edilen faturayı İÇİNE ALMIŞ kart (S206 / S210 = A: kapanır, tutarı kendi net tahsilatı) ayrı sayılır: o kart 0 ve kapalı olmalı, öbür kartlar yalnız bakiye ≤ 0 iken kesin karşılaştırılır.
// Beklenen kesinti elle kuraldan (en yeni karttan; kartın ölçüsü tahsil edilmemiş kısmı) yazılır; motorun hiçbir işlevi kullanılmaz.
const [agac, tohum, sn] = [process.argv[2], Number(process.argv[3] || 1), Number(process.argv[4] || 100)];
await import(`${agac}/test/fixtures/surec-saati-sabah.mjs`);
const { loginAdmin, startTestServer } = await import(`${agac}/test/helpers.mjs`);
const { addDays, motorNow, rng } = await import(`${agac}/test/mutabakat/motor.mjs`);
const s = await startTestServer({ bankPickLegacy: true, now: motorNow() });
const api = await loginAdmin(s), W = "/api/workspace", c100 = x => Math.round(Number(x) * 100);
const ok = async (ad, p) => { const r = await p; if (r.status !== 200) throw new Error(ad + " " + r.status + JSON.stringify(r.data).slice(0, 300)); return r.data.data ?? r.data; };
const gun = k => addDays(new Date(motorNow()).toISOString().slice(0, 10), -k);
const item = (await ok("ürün", api.post(W + "/stock", { name: "Ürün", unit: "Adet", salePrice: "10" }))).id;
await ok("stok", api.post(`${W}/stock/${item}/moves`, { kind: "in", qty: "9000000", unitPrice: "1", pay: "none", date: gun(100) }));
const R = rng(tohum), son = Date.now() + sn * 1000;
const say = { dizi: 0, cokKart: 0, kesen: 0, cokKesen: 0, parali: 0, paraliCokKesen: 0, kurus: 0, s206: 0, s206Kart: 0, karsilastirilmayan: 0, kalanAsan: 0, fark: 0 }, ornek = [];
const oku = async c => { const d = await ok("kart", api.get(`${W}/accounts/${c}`)); return { b: c100(d.totals.balance), k: new Map(d.plans.map(p => [p.id, { total: c100(p.totals.total), paid: c100(p.totals.paid), left: c100(p.totals.remaining), s: p.status }])) }; };
const tl = n => (n / 100).toFixed(2);
let no = 0;
while (Date.now() < son) {
  no++;
  const adim = []; let k = 80, kart = 0, fat = 0;
  for (let i = R.int(4, 10); i > 0; i--) {
    k -= R.int(0, 6); const z = R.int(1, 100), t = R.int(5, 150) * 1000 + (R.chance(0.6) ? R.int(0, 99) * 10 : 0); // kuruş; satışta miktar 0,01 adımlı
    if (z <= 40 || !kart) { adim.push({ a: "kart", t, k, n: R.int(1, 4), ilk: k - R.int(0, 30) }); kart++; }
    else if (z <= 48) adim.push({ a: "satis", t, k });
    else if (z <= 66) { adim.push({ a: "fatura", t, k: 20 }); fat++; }
    else adim.push({ a: R.chance(0.4) ? "in" : "credit", t: t + R.int(0, 9), k });
  }
  if (!fat) adim.push({ a: "fatura", t: R.int(5, 150) * 1000, k: 20 }), fat++;
  const sil = R.pick(adim.filter(x => x.a === "fatura"));
  const yurut = async (ad, ikiz) => {
    const c = (await ok("cari", api.post(W + "/accounts", { name: ad, type: "customer", registeredOn: gun(100) }))).id, kartlar = []; let f = "";
    for (const x of adim) {
      if (ikiz && x === sil) continue;
      if (x.a === "kart" || x.a === "satis") {
        await ok(x.a, api.post(`${W}/stock/${item}/moves`, { kind: "out", qty: String(x.t / 1000), unitPrice: "10", pay: "account", accountId: c, date: gun(x.k), force: true, ...(x.a === "kart" ? { installments: { count: x.n, firstDue: gun(x.ilk) } } : {}) }));
        if (x.a === "kart") { const o = await oku(c); kartlar.push([...o.k.keys()].find(id => !kartlar.includes(id))); }
      } else if (x.a === "fatura") {
        const r = await ok("fatura", api.post(W + "/invoices", { kind: "sale", accountId: c, issueDate: gun(x.k), lines: [{ itemId: item, name: "", qty: x.t / 1000, unitPrice: 10, discountRate: 0, vatRate: 0, withholdingCode: "" }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true }));
        if (x === sil) f = r.id || r.invoice?.id;
      } else await ok(x.a, api.post(`${W}/accounts/${c}/entries`, { kind: x.a, amount: tl(x.t), method: "cash", date: gun(x.k) }));
    }
    let icinde = []; if (!ikiz) { const d = JSON.stringify(await ok("fatura kartı", api.get(`${W}/invoices/${f}`))); icinde = kartlar.map(id => d.includes(id)); }
    if (!ikiz) await ok("iptal", api.post(`${W}/invoices/${f}/cancel`, { reason: "x", force: true, cashForce: true }));
    return { o: await oku(c), kartlar, icinde };
  };
  const A = await yurut(`M ${no}`, false), B = await yurut(`İ ${no}`, true);
  // elle beklenen: ikizin ölçüsü
  const once = B.kartlar.map(id => B.o.k.get(id)), olcu = once.map(x => (once.length > 1 ? Math.max(0, x.total - x.paid) : x.total));
  let fazla = olcu.reduce((a, b) => a + b, 0) - Math.max(0, B.o.b); const kes = olcu.map(() => 0);
  for (let i = olcu.length - 1; i >= 0 && fazla > 0; i--) { kes[i] = Math.min(fazla, olcu[i]); fazla -= kes[i]; }
  const beklenen = once.map((x, i) => x.total - kes[i]), prog = A.kartlar.map(id => A.o.k.get(id).total);
  const kesenler = kes.filter(Boolean).length, para = adim.some(x => x.a === "in");
  say.dizi++; if (kart > 1) say.cokKart++; if (kesenler) say.kesen++; if (kesenler && kart > 1) say.cokKesen++; if (para) say.parali++; if (para && kesenler && kart > 1) say.paraliCokKesen++;
  if (kes.some(x => x % 100)) say.kurus++;
  // İkizle birebir aynıysa tamam. Değilse tek açıklama S206 / S210: faturayı içine almış kart KAPANMIŞ ve tutarı 0; kartın borcu kart dışına çıkınca para öbür kartlara kayar, onların tutarı ikizle karşılaştırılmaz (dizi sayılır).
  let ayni = beklenen.join() === prog.join();
  const kapanan = A.kartlar.map((id, i) => A.icinde[i] && prog[i] === 0 && A.o.k.get(id).s === "closed" && beklenen[i] !== 0);
  if (!ayni && kapanan.some(Boolean)) { say.s206++; say.s206Kart += kapanan.filter(Boolean).length; say.karsilastirilmayan++; ayni = true; }
  // Her dizide (S206 dahil): ekrandaki Kalan toplamı carinin bakiyesini aşmaz.
  if (A.kartlar.reduce((t, id) => t + A.o.k.get(id).left, 0) > Math.max(0, A.o.b)) { say.kalanAsan++; ayni = false; }
  if (A.o.b !== B.o.b || !ayni) { say.fark++; if (ornek.length < 3 || adim.length < ornek[0].adim.length) ornek.unshift({ adim: adim.map(x => `${x === sil ? "İPTAL-" : ""}${x.a} ${tl(x.t)} -${x.k}${x.n ? ` (${x.n} tk -${x.ilk})` : ""}`), bakiye: [A.o.b, B.o.b], once: once.map(x => `${tl(x.total)}/${tl(x.paid)}/${x.s}`), beklenen: beklenen.map(tl), prog: A.kartlar.map(id => { const x = A.o.k.get(id); return `${tl(x.total)}/${tl(x.paid)}/${x.s}`; }) }); }
}
console.log(process.env.DK_BOZ || "temiz", "tohum", tohum, JSON.stringify(say)); for (const o of ornek.slice(0, 3)) console.log(JSON.stringify(o));
await s.close(); process.exit(0);
