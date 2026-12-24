// Ocak'ta girilen Aralık tarihli FATURASIZ stok: devir açılışı kaç TL? (saat ilerler; her istek 1 sn sonra)
import path from "node:path"; import { pathToFileURL } from "node:url";
const A = process.env.AGAC; const al = f => import(pathToFileURL(path.join(A, f)).href);
const { boot, must } = await al("test/fixtures/banka-210-ortak.mjs").catch(() => al("test/banka-210-ortak.mjs"));
const { previewOf } = await al("test/fixtures/devir-d4b1-ortak.mjs");
let t = Date.parse("2026-11-10T09:00:00Z"); const now = () => new Date((t += 1000));
const gun = g => { t = Date.parse(`${g}T09:00:00Z`); };
const side = await boot({ now }); const api = side.api;
const post = (ad, url, b) => must(ad, api.post(url, b)); const giris = (id, qty, fiyat, date, ek = {}) => post("giriş", `/api/workspace/stock/${id}/moves`, { pay: "none", kind: "in", qty: String(qty), unitPrice: fiyat ? String(fiyat) : "", date, negativeOk: true, ...ek });
const u = {};
const yeni = async (ad, ek = {}) => (u[ad] = (await post(ad, "/api/workspace/stock", { name: ad, unit: "Adet", ...ek })).id);
await yeni("B Kasımda fiyatlı 100, 10 adet"); await giris(u["B Kasımda fiyatlı 100, 10 adet"], 10, 100, "2026-11-10");
await yeni("E Kasımda fiyatsız kart");
gun("2027-01-04");
await yeni("A Ocakta açılan, 29.12 girişi 25"); await giris(u["A Ocakta açılan, 29.12 girişi 25"], 10, 25, "2026-12-29");
await giris(u["B Kasımda fiyatlı 100, 10 adet"], 10, 120, "2026-12-29");
await yeni("C Ocakta fiyatlı ve açılış stoklu", { unitPrice: "25", openingQty: "10", openingDate: "2026-12-29" });
await yeni("D iki giriş 25 ve 30"); await giris(u["D iki giriş 25 ve 30"], 10, 25, "2026-12-28"); await giris(u["D iki giriş 25 ve 30"], 10, 30, "2026-12-29");
await giris(u["E Kasımda fiyatsız kart"], 10, 25, "2026-12-29");
await yeni("F 29.12 girişi 25, Ocak girişi 40"); await giris(u["F 29.12 girişi 25, Ocak girişi 40"], 10, 25, "2026-12-29"); await giris(u["F 29.12 girişi 25, Ocak girişi 40"], 10, 40, "2027-01-04");
gun("2027-01-05");
const p = await previewOf(api);
if (p.state !== "done") { console.log("ön izleme", JSON.stringify(p.error || p).slice(0, 600)); process.exit(1); }
for (const r of p.result.rapor.rows.filter(row => row[0] === "Modüller" && String(row[1]).startsWith("Stok"))) console.log(r.slice(2).join(" | "));
const l = await must("stok", api.get("/api/workspace/stock?limit=50")); console.log("bugünkü değer:", (l.items || []).map(i => `${i.name.slice(0, 1)} ${i.qty}×${i.unitPrice}`).join(" · "));
process.exit(0);
