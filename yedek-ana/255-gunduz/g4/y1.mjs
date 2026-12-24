// Devri Yenile oturumunda iptal edilen Aralık alışı: ürün yeni yılda da alındıysa (kart fiyatı değişti) ne olur?
import { ofis, must, W, al } from "./ortak.mjs";
const d = await al("test/fixtures/devir-d4b2-ortak.mjs"), y = await al("test/fixtures/d4c2-yenile-ortak.mjs");
const o = await al("test/banka-210-ortak.mjs");
const s = await o.boot({ now: "2026-12-28T10:00:00+03:00" });
const clk = s.server.clock, api = s.api;
const adim = async (ad, p) => { const r = await p; if (r.status !== 200) throw new Error(`${ad}: ${r.status} ${r.code || ""} ${r.error || JSON.stringify(r.data).slice(0, 300)}`); clk.advance({ seconds: 20 }); return r.data; };
const kur = async (co, ocakAlis) => {
  const u = url => d.at(url, co);
  const P = (ad, url, b) => adim(ad, api.post(u(url), b));
  const t = await P("cari", `${W}/accounts`, { name: "Toptancı", type: "supplier" });
  const i = await P("ürün", `${W}/stock`, { name: "Halı", unit: "Adet", openingQty: "20", unitPrice: "100" });
  const alis = (no, p, gun, q = 1) => P("alış", `${W}/invoices`, { scenario: "goods_purchase", accountId: t.id, number: no, issueDate: gun, pricesIncludeVat: false, lines: [{ itemId: i.id, name: i.name, qty: q, unitPrice: p, vatRate: 0 }], payment: { rest: "open" } });
  const yanlis = await alis("AL-1", 1000, "2026-12-28");
  return { u, P, t, i, alis, yanlis, ocakAlis };
};
const { id: co } = await adim("şirket", api.post("/api/companies", { name: "İkinci Ofis" })).then(r => r.company || r);
const v = await kur(co, true);
const kart = async (url = v.u) => { const r = await must("ürün", api.get(url(`${W}/stock/${v.i.id}`))); return `kart ${r.unitPrice} değer ${r.value}`; };
console.log("devirden önce", await kart());
clk.set("2027-01-05T10:00:00+03:00");
const { job } = await d.takas(api, { company: co });
console.log("devir", job.state, JSON.stringify(job.nedenler || "").slice(0, 300));
if (process.env.OCAK === "1") { await v.alis("AL-2", 120, "2027-01-05", 2); }
console.log("yeni yıl", await kart());
clk.advance({ minutes: 5 });
const yj = await y.yenileBaslat(api, co);
const ot = url => y.oturum(url, co, yj);
await adim("oturumda iptal", api.post(ot(`${W}/invoices/${v.yanlis.id}/cancel`), { reason: "Yanlış giriş", force: true, cashForce: true, stockForce: true }));
console.log("oturumda", await kart(ot));
const son = await y.bitir(api, yj);
console.log("bitir", son.state, JSON.stringify((son.nedenler || []).map(n => ({ kod: n.kod, baslik: n.baslik, neOldu: n.neOldu, neden: n.neden, neYapmali: n.neYapmali }))).slice(0, 1500));
console.log("yeni yıl", await kart());
const ac = (await must("ürün", api.get(v.u(`${W}/stock/${v.i.id}`)))).moves.filter(m => m.isOpening || /Devir/.test(m.note || "")).map(m => `${m.qty} × ${m.unitPrice} = ${m.amount}`);
console.log("açılış", ac.join(" | "));
process.exit(0);
