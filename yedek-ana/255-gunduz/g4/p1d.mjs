// Yıl sonu açılış değeri: 20 halının stoğa giriş yolu × yanlış alışın türü
import { ofis, must, W, govde, al } from "./ortak.mjs";
const o = await ofis("2026-12-20T09:00:00+03:00"); const t = await o.cari("Toptancı", "supplier"); let no = 0;
const st = (i, q, p) => ({ itemId: i.id, name: i.name, qty: q, unitPrice: p, vatRate: 20 });
const alis = (l, d) => must("alış", o.api.post(`${W}/invoices`, { scenario: "goods_purchase", accountId: t.id, number: `AL-${++no}`, issueDate: d, pricesIncludeVat: false, lines: l, payment: { rest: "open" } }));
const duz = async (id, l) => must("düzenle", o.api.post(`${W}/invoices/${id}/edit`, { ...govde(await o.oku(id)), lines: l, force: true }));
const d0 = await o.urun("Dolgu", 1, 5); await alis([st(d0, 1, 6)], "2026-12-20");
const yollar = { "açılış fiyatlı": ad => o.urun(ad, 20, 100),
  "açılış fiyatsız + elle 100": async ad => { const i = await must("ü", o.api.post(`${W}/stock`, { name: ad, unit: "Adet", openingQty: "20" })); await must("elle", o.api.put(`${W}/stock/${i.id}`, { unitPrice: "100" })); return i; },
  "kart 100 + fiyatsız Giriş 20": async ad => { const i = await must("ü", o.api.post(`${W}/stock`, { name: ad, unit: "Adet", unitPrice: "100" })); await must("g", o.api.post(`${W}/stock/${i.id}/moves`, { kind: "in", qty: "20", pay: "none", date: "2026-12-20" })); return i; } };
const L = []; let n = 0;
for (const [ad, f] of Object.entries(yollar)) for (const tur of ["yok", "tek yanlış 1.000", "100→1.000→100"]) { const i = await f(`Halı ${++n}`); L.push({ ad, tur, i }); }
o.gun("2026-12-28"); const sil = [];
for (const x of L) { if (x.tur === "yok") continue; const a = await alis([st(x.i, 1, x.tur[0] === "t" ? 1000 : 100)], "2026-12-28"); sil.push(a); if (x.tur[0] !== "t") { await duz(a.id, [st(x.i, 1, 1000)]); await duz(a.id, [st(x.i, 1, 100)]); } }
o.gun("2027-01-05"); for (const a of sil) await must("iptal", o.api.post(`${W}/invoices/${a.id}/cancel`, { reason: "x", force: true }));
for (const x of L) x.kart = o.kart(x.i.id);
await must("kdv", o.api.post(`${W}/tax/vat-offset`, { month: "2026-12" }));
const { restart, takas } = await al("test/fixtures/devir-d4b2-ortak.mjs"); const { job } = await takas(o.ham); console.log("devir", job.state, JSON.stringify(job.nedenler || job.error || "").slice(0, 600));
const z = await restart(o); for (const x of L) { const s = z.app.store.get("SELECT qty, amount FROM stock_moves WHERE item_id=? AND is_opening=1", x.i.id); console.log(`${x.ad} · ${x.tur}: 5 Ocak kart ${x.kart} · yeni yıl açılışı ${s?.qty} adet ${s?.amount}`); }
process.exit(0);
