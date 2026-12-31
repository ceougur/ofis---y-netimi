// node kucult.mjs <ağaç> <dosya.json> <no=olcut,…>  — ayrılan müşterinin işlemlerini teker teker çıkararak en kısa hâlini bulur (her adımda K ve T ikizi yeniden koşulur)
// ölçüt: gec (Gecikmiş ≠ ikiz) · kalan (Kalan toplamı ≠ bakiye) · kart (kart sayıları ≠ ikiz) · asanK / asanT (kartlardaki Alınan toplamı > alınan para)
import fs from "node:fs";
const [agac, dosya, secim] = process.argv.slice(2);
const { boot } = await import(`${agac}/test/banka-210-ortak.mjs`);
const { islemler, saat } = await import(`${agac}/test/fixtures/para-254-ortak.mjs`);
const { createLogger } = await import(`${agac}/server/lib/logger.mjs`);
const gun = n => new Date(Date.UTC(2026, 8, 1) + n * 86400000).toISOString().slice(0, 10);
const oku = metin => metin.split(" · ").map(x => {
  const m = x.match(/^(\d+):(\w+) (\d+)(?: v(\d+))?(?: \[([^\]]*)\])?(?: r(\d+)(?:×([\d.]+))?)?$/); if (!m) throw new Error(`okunamadı: ${x}`);
  return { k: +m[1], a: m[2], t: +m[3], ...(m[4] ? { v: +m[4] } : {}), ...(m[2] === "kart" ? { tak: (m[5] || "").split(" ").filter(Boolean).map(q => q.split(":").map(Number)) } : {}), ...(m[6] !== undefined ? { r: +m[6] } : {}), ...(m[7] ? { oran: +m[7] } : {}) };
});
const yaz = l => l.map(x => `${x.k}:${x.a} ${x.t}${x.v ? ` v${x.v}` : ""}${x.tak ? ` [${x.tak.map(z => z.join(":")).join(" ")}]` : ""}${x.a === "iade" ? ` r${x.r}×${x.oran}` : x.r !== undefined ? ` r${x.r}` : ""}`).join(" · ");
async function kos(diziler) {
  const s = saat("2026-09-01"); const side = await boot({ log: createLogger("silent"), now: s.now });
  const company = (await side.api.post("/api/companies", { name: "Deneme" })).data.company.id;
  const p = islemler(side.api, company); const { api, w, ok } = p;
  const urun = (await ok("ürün", api.post(w("stock"), { name: "Defter", unit: "Adet", unitPrice: "10", openingQty: "100000", openingCash: false, openingDate: "2026-09-01" }))).id;
  const C = []; for (const [n, adim] of diziler.entries()) for (const kim of ["K", "T"]) C.push({ n, kim, adim, C: await p.cari(`Cari ${n} ${kim}`), b: [], f: [], k: [], h: [], m: [], red: [] });
const dene = async (o, ad, pr) => { const r = await pr; if (r.status !== 200) { o.red.push(`${ad}:${r.status}:${r.data?.code || ""}`); return null; } return r.data; };
async function yap(o, x) {
  const d = gun(x.k); const sec = l => l[x.r % l.length];
  const entry = (kind, t, ek = {}) => dene(o, kind, api.post(w(`accounts/${o.C}/entries`), { kind, amount: String(t), date: d, note: kind, method: "cash", similarOk: true, cashForce: true, ...ek }));
  switch (x.a) {
    case "borc": { const r = await entry("debt", x.t, { dueDate: gun(x.v) }); if (r) o.b.push({ id: r.entryId }); return; }
    case "fatura": o.f.push({ ...(await p.fatura(o.C, d, x.t / 10, { rest: "open" }, { fiyat: 10, vade: gun(x.v) })), t: x.t }); return;
    case "alis": await dene(o, "alis", api.post(w("invoices"), { kind: "purchase", accountId: o.C, issueDate: d, number: `A${o.C.slice(-9)}-${x.k}`, lines: [{ name: "H", qty: x.t / 10, unitPrice: 10, discountRate: 0, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true, cashForce: true })); return;
    case "kart": {
      const r = await dene(o, "kart", api.post(w("plans"), { name: "K", registeredOn: d, total: String(x.t), accountId: o.C, mode: "manual", coversBalance: true })); if (!r) return; o.k.push(r.id);
      const kalan = x.t - x.tak.reduce((a, [, t]) => a + t, 0);
      for (const [v, t] of o.kim === "T" && kalan > 0 ? [...x.tak, [x.v, kalan]] : x.tak) await dene(o, "taksit", api.post(w(`plans/${r.id}/items`), { dueDate: gun(v), amount: String(t) })); return; }
    case "in": { const r = await entry("in", x.t); if (r) o.h.push(r.entryId); return; }
    case "alacak": await entry("credit", x.t); return;
    case "karttan": if (o.k.length) await dene(o, "karttan", api.post(w(`plans/${sec(o.k)}/entries`), { kind: "in", amount: String(x.t), method: "cash", date: d, similarOk: true, cashForce: true })); return;
    case "stokiade": { const r = await dene(o, "stokiade", api.post(w(`stock/${urun}/moves`), { kind: "in", reason: "return", qty: String(x.t / 10), unitPrice: "10", pay: "account", accountId: o.C, date: d })); if (r) o.m.push(r.moveId); return; }
    case "stoksil": if (o.m.length) { const i = x.r % o.m.length; await dene(o, "stoksil", api.del(w(`stock/${urun}/moves/${o.m.splice(i, 1)[0]}?cashForce=1&force=1`))); } return;
    case "insil": if (o.h.length) { const i = x.r % o.h.length; await dene(o, "insil", api.del(w(`accounts/${o.C}/entries/${o.h.splice(i, 1)[0]}?cashForce=1`))); } return;
    case "borcsil": if (o.b.length) { const i = x.r % o.b.length; await dene(o, "borcsil", api.del(w(`accounts/${o.C}/entries/${o.b.splice(i, 1)[0].id}?cashForce=1`))); } return;
    case "iade": if (o.f.length) { const f = sec(o.f); await dene(o, "iade", api.post(w("invoices"), { kind: "sale_return", accountId: o.C, originalId: f.id, issueDate: d, lines: [{ originLineId: f.line, name: "Hizmet", qty: Math.max(1, Math.floor(f.t / 10 * x.oran)), unitPrice: 10, discountRate: 0, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true, cashForce: true })); } return;
    case "iptal": if (o.f.length) { const i = x.r % o.f.length; const [f] = o.f.splice(i, 1); await dene(o, "iptal", api.post(w(`invoices/${f.id}/cancel`), { reason: "x", force: true, cashForce: true, stockForce: true })); } return;
  }
}
  const son = Math.max(...C.flatMap(o => o.adim.map(x => x.k)));
  for (let g = 1; g <= son; g++) { const is = C.filter(o => o.adim.some(x => x.k === g)); if (!is.length) continue; s.gun(gun(g)); for (const o of is) for (const x of o.adim) if (x.k === g) await yap(o, x); }
  for (const g of [70, 110, 150, 205]) { s.gun(gun(Math.max(g, son + 1))); for (const o of C) { const c = await ok("c", api.get(w(`accounts/${o.C}`))); (o.gec ||= []).push(Number(c.totals.overdueDebt)); o.bak = Number(c.totals.balance); } }
  for (const o of C) { o.kart = []; o.top = 0; o.par = 0; for (const id of o.k) { const k = await ok("k", api.get(w(`plans/${id}`))); const t = k.totals; if (k.status === "active") o.top += Number(t.remaining); o.par += Number(t.paid); o.kart.push([t.total, t.paid, t.returned || 0, t.nettedNote || 0, t.nettedBuy || 0, t.remaining].map(Number).join("/")); } }
  side.server.close();
  return diziler.map((adim, i) => { const [o, t] = [C[2 * i], C[2 * i + 1]]; const al = adim.filter(x => x.a === "in" || x.a === "karttan").reduce((a, x) => a + x.t, 0);
    const red = o.red.join() !== t.red.join() || o.red.some(x => x.startsWith("kart:"));
    return { red, gec: !red && (o.gec.join() !== t.gec.join() || o.bak !== t.bak), kalan: !red && Math.abs(o.top - Math.max(0, o.bak)) > 0.005, kart: !red && o.kart.join() !== t.kart.join(), asanK: !red && o.par > al + 0.005, asanT: !red && t.par > al + 0.005,
      ozet: `bakiye ${o.bak} | gecikmiş K ${o.gec.join()} T ${t.gec.join()} | kart K ${o.kart.join(" ")} T ${t.kart.join(" ")} | alınan para ${al}${o.red.length ? ` | red ${o.red.join()}` : ""}` }; });
}
const veri = JSON.parse(fs.readFileSync(dosya, "utf8"));
for (const parca of secim.split(",")) {
  const [no, olcut] = parca.split("="); let dizi = oku(veri[no].adim); let ozet = "";
  for (let tur = 0; tur < 12; tur++) {
    const aday = []; for (let i = 0; i < dizi.length; i++) { if (dizi[i].a === "kart") continue; const cift = ["borc", "fatura"].includes(dizi[i].a) && dizi[i + 1]?.a === "kart"; aday.push(dizi.filter((_, j) => j !== i && !(cift && j === i + 1))); }
    const sonuc = await kos([dizi, ...aday.filter(d => d.length)]); if (!sonuc[0][olcut]) { ozet = `BAŞTA ÜRETİLEMEDİ ${sonuc[0].ozet}`; break; } ozet = sonuc[0].ozet;
    const j = sonuc.findIndex((r, i) => i && r[olcut]); if (j < 0) break; dizi = aday.filter(d => d.length)[j - 1];
  }
  console.log(`${no} ${olcut}: ${yaz(dizi)}\n    ${ozet}`);
}
process.exit(0);
