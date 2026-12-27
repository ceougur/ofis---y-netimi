import { mkdtempSync, rmSync } from "node:fs"; import path from "node:path"; import { DatabaseSync } from "node:sqlite"; import { turet } from "./turet.mjs";
const { bootVersion } = await import("/home/user/ofis---y-netimi/test/guvenilirlik/surumler.mjs");
const [surum, tohum, duzenle, CIFT = "40"] = process.argv.slice(2); let s = Number(tohum); const r = n => { s = (s * 1103515245 + 12345) & 0x7fffffff; return Math.floor(s / 65536) % n; };
const W = "/api/workspace", dir = mkdtempSync(path.join(process.env.TMPDIR, "ikiz-")); let t = Date.parse("2026-12-10T09:00:00+03:00"), no = 0;
const opt = { dataDir: path.join(dir, "v"), backupDir: path.join(dir, "y"), now: () => new Date(t), env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } }; let p, api, C;
const ok = async (ad, q) => { const x = await q; if (x.status !== 200) throw Error(`${ad} ${x.status} ${String(x.data?.error || JSON.stringify(x.data)).slice(0, 250)}`); return x.data; };
const ac = async v => { if (p) await p.close(); t += 60e3; p = await bootVersion(v, opt); api = await p.login(); };
const govde = (u, f, n, bedelsiz) => ({ kind: "purchase", scenario: "goods_purchase", accountId: C, number: n, issueDate: "2026-12-10", pricesIncludeVat: false, force: true, cashForce: true, stockForce: true, lines: [{ itemId: u, name: "x", unit: "Adet", qty: 2, unitPrice: f, vatRate: 0 }, ...(bedelsiz ? [{ itemId: u, name: "x", unit: "Adet", qty: 1, unitPrice: 0, vatRate: 0 }] : [])], payment: { cash: [], cheques: [], endorse: [] } });
const vt = f => { const db = new DatabaseSync(p.app.config.dbPath, { readOnly: true }); try { return f(db); } finally { db.close(); } };
const kart = async u => (await ok("kart", api.get(`${W}/stock/${u}`))).unitPrice;
await ac(surum); C = (await ok("cari", api.post(`${W}/accounts`, { name: "T", type: "supplier" }))).id;
const cift = []; for (let i = 0; i < +CIFT; i++) { const c = { i, dogru: [], yanlis: [], adim: [] }; for (const k of ["U", "T"]) c[k] = (await ok("ürün", api.post(`${W}/stock`, { name: `${k}${i}`, unit: "Adet", openingQty: r(2) ? "" : "20", unitPrice: String(90 + i) }))).id; cift.push(c); }
const alis = async (u, f, b) => { const n = `A${no += 1}`; return { tur: "fatura", id: (await ok("alış", api.post(`${W}/invoices`, govde(u, String(f), n, b)))).id, n, b, u, f }; };
const giris = async (u, f) => { const x = await ok("giriş", api.post(`${W}/stock/${u}/moves`, { kind: "in", qty: "2", unitPrice: String(f), pay: "none", date: "2026-12-10", similarOk: true })); return { tur: "giris", id: vt(db => db.prepare("SELECT id FROM stock_moves WHERE item_id=? ORDER BY rowid DESC LIMIT 1").get(u).id), u, f }; };
const sil = async d => { t += 1000; if (d.tur === "fatura") await ok("iptal", api.post(`${W}/invoices/${d.id}/cancel`, { reason: "yanlış", force: true, cashForce: true, stockForce: true })); else await ok("sil", api.del(`${W}/stock/${d.u}/moves/${d.id}?cashForce=1&force=1`)); };
const tur = async adet => { for (let a = 0; a < adet; a++) for (const c of cift) { t += 1000; const f = 50 + r(900), k = r(duzenle === "1" ? 8 : 6);
  if (k < 2) { c.dogru.push([await alis(c.U, f, r(4) === 0), await alis(c.T, f, false)]); c.adim.push(`alış ${f}`); }
  else if (k === 2) { c.dogru.push([await giris(c.U, f), await giris(c.T, f)]); c.adim.push(`giriş ${f}`); }
  else if (k === 3) { for (const u of [c.U, c.T]) await ok("elle", api.put(`${W}/stock/${u}`, { unitPrice: String(f) })); c.adim.push(`elle ${f}`); }
  else if (k < 6) { const d = r(3) ? await alis(c.U, f, false) : await giris(c.U, f); if (d.tur === "giris" && !d.id) throw Error("giriş kimliği"); c.yanlis.push(d); c.adim.push(`YANLIŞ ${d.tur} ${f}`); }
  else { const cft = c.dogru.filter(x => x[0].tur === "fatura"); if (!cft.length) continue; const x = cft[r(cft.length)]; for (const d of x) { { const v = await ok("oku", api.get(`${W}/invoices/${d.id}`)); await ok("düzenle", api.post(`${W}/invoices/${d.id}/edit`, { ...govde(d.u, String(f), d.n, d.b), updatedAt: v.updatedAt })); } d.f = f; } c.adim.push(`düzenle ${x[0].n} ${f}`); } } };
const [A1,A2,A3]=(process.env.ADIM||"4,2,2").split(",").map(Number); await tur(A1);
for (const c of cift) if (c.yanlis.length && r(2)) { const d = c.yanlis.splice(r(c.yanlis.length), 1)[0]; await sil(d); c.adim.push(`İPTAL(eski) ${d.f}`); }
await tur(A2); for (const c of cift) c.K = [await kart(c.U), await kart(c.T)];
t = Date.parse("2027-01-04T09:00:00+03:00"); if (surum !== "guncel") await ac("guncel"); await tur(A3);
const KS = "2026-12-31T21:00:00.000Z"; const o = { cift: cift.length, silmedenT: 0, silmedenTK: 0, silinmisU: 0, silinmisUK: 0, kartU: 0, taban: 0 }; const ornek = [];
for (const c of cift) for (const d of c.yanlis) { await sil(d); c.adim.push(`İPTAL ${d.f}`); }
const fark = (a, b) => Math.abs(a - b) > 0.005;
for (const c of cift) { const kU = await kart(c.U), kT = await kart(c.T); const [dU, dT, uK, tK] = vt(db => [turet(db, c.U), turet(db, c.T), turet(db, c.U, KS), turet(db, c.T, KS)]);
  if (fark(dT.f, kT)) { o.silmedenT++; if (ornek.length < 3) ornek.push(["T", kT, dT.f, ...c.adim].join(" · ")); } if (fark(tK.f, c.K[1])) o.silmedenTK++;
  if (fark(dU.f, kT)) { o.silinmisU++; if (ornek.length < 5) ornek.push(["U", "beklenen", kT, "türetilen", dU.f, dU.tur, ...c.adim].join(" · ")); } if (fark(uK.f, c.K[1])) { o.silinmisUK++; if (ornek.length < 7) ornek.push(["U-31.12", "beklenen", c.K[1], "türetilen", uK.f, uK.tur, ...c.adim].join(" · ")); } if (fark(kU, kT)) o.kartU++; if (dU.tur === "taban") o.taban++; }
console.log(surum, "tohum", tohum, "düzenle", duzenle, JSON.stringify(o)); for (const x of ornek) console.log("   ", x);
await p.close(); rmSync(dir, { recursive: true, force: true });
