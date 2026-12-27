// Elle yazılmış hâller: node elle.mjs <ağaç>
import { mkdtempSync, rmSync, readdirSync, existsSync } from "node:fs"; import { DatabaseSync } from "node:sqlite"; import { turet } from "./turet.mjs"; import path from "node:path";
const [agac] = process.argv.slice(2); const imp = r => import(path.join(agac, r));
const { boot, must } = await imp("test/banka-210-ortak.mjs"); const { bootVersion } = await import("/home/user/ofis---y-netimi/test/guvenilirlik/surumler.mjs");
const { at, takas } = await imp("test/fixtures/devir-d4b2-ortak.mjs"); const { bitir, oturum, yenileBaslat } = await imp("test/fixtures/d4c2-yenile-ortak.mjs");
const W = "/api/workspace", ENV = { HUKUK_LICENSE_URL: "http://127.0.0.1:9" };
async function kos(ad, fn) { if (process.env.YALNIZ && !process.env.YALNIZ.split(",").includes(ad)) return;
  const kok = mkdtempSync(path.join(process.env.TMPDIR, "el-")), dizin = { dataDir: path.join(kok, "d"), backupDir: path.join(kok, "b") };
  const S = { t: Date.parse("2026-12-31T08:00:00+03:00") }; const now = () => new Date(S.t); let no = 0, kapat = null, cari;
  const ac = async (surum, url = x => x) => { if (kapat) await kapat(); S.t += 60e3; let api; if (surum === "yeni") { const s = await boot({ ...dizin, now, env: ENV }); api = s.api; kapat = () => s.server.close(); S.store = s.server.app.store; } else { const e = await bootVersion(surum, { ...dizin, now, env: ENV }); api = await e.login(); kapat = () => e.close(); } S.api = api; S.dizin = dizin; return is(url); };
  const is = url => { const u = x => url(`${W}${x}`), api = () => S.api; const g = (ls, n, gun) => ({ scenario: "goods_purchase", accountId: cari, number: n, issueDate: gun, pricesIncludeVat: false, lines: ls.map(([i, f, q = 1]) => ({ itemId: i.id, name: i.ad, qty: q, unitPrice: f, vatRate: 0 })), payment: { rest: "open" } });
    return { cari: async () => { cari = (await must("cari", api().post(u("/accounts"), { name: "Top", type: "supplier" }))).id; },
      urun: async (ad, f, q = "20") => { S.t += 9e3; return { ad, id: (await must("ürün", api().post(u("/stock"), { name: ad, unit: "Adet", openingQty: q, unitPrice: f ? String(f) : "" }))).id }; },
      al: async (ls, gun = "2026-12-31") => { S.t += 9e3; return (await must("alış", api().post(u("/invoices"), g(ls, `F${(no += 1)}`, gun)))).id; },
      duz: async (id, ls) => { S.t += 9e3; const d = await must("f", api().get(u(`/invoices/${id}`))); await must("düzenle", api().post(u(`/invoices/${id}/edit`), { ...g(ls, d.number, d.issueDate), note: d.note, updatedAt: d.updatedAt, force: true })); },
      gir: async (i, f, gun = "2026-12-31", q = "2") => { S.t += 9e3; const on = new Set((await must("o", api().get(u(`/stock/${i.id}`)))).moves.map(m => m.id)); await must("giriş", api().post(u(`/stock/${i.id}/moves`), { kind: "in", qty: q, ...(f ? { unitPrice: String(f) } : {}), pay: "none", date: gun })); return (await must("o", api().get(u(`/stock/${i.id}`)))).moves.find(m => !on.has(m.id)).id; },
      iptal: async id => { S.t += 9e3; await must("iptal", api().post(u(`/invoices/${id}/cancel`), { reason: "y", force: true, cashForce: true, stockForce: true })); },
      elle: async (i, f) => { S.t += 9e3; await must("elle", api().put(u(`/stock/${i.id}`), { unitPrice: String(f) })); },
      kart: async i => (await must("oku", api().get(u(`/stock/${i.id}`)))).unitPrice }; };
  YOL.dir = dizin.dataDir; try { await fn({ S, ac, is }); } catch (e) { console.log(`HATA ${ad}: ${String(e.stack || e).slice(0, 600)}`); }
  await kapat?.(); rmSync(kok, { recursive: true, force: true });
}
let SON = null; const dosyalar = d => readdirSync(d, { recursive: true }).filter(f => /\.(db|sqlite)$/.test(f)).map(f => path.join(d, f));
function turetilen(dir, id) { const o = []; for (const f of dosyalar(dir)) { let db; try { db = new DatabaseSync(f, { readOnly: true }); if (!db.prepare("SELECT 1 x FROM stock_items WHERE id=?").get(id)) continue; const r = turet(db, id); o.push({ dosya: path.relative(dir, f), kart: db.prepare("SELECT unit_price p FROM stock_items WHERE id=?").get(id).p, ...r }); } catch {} finally { db?.close(); } }
  const olay = o.filter(x => x.tur !== "taban").sort((a, b) => (a.at < b.at ? -1 : 1)); if (process.env.DOK) console.log("     ", JSON.stringify(o)); return olay.at(-1)?.f ?? o[0]?.f; }
const yaz = (ad, k, b, i) => { if (!i) return yaz0(ad, k, b); const f = turetilen(YOL.dir, i.id); console.log(`${Math.abs(f - b) < 0.006 ? "tamam" : "FARK "} ${ad}: TÜRETİLEN ${f}, beklenen ${b} (kart ${k})`); }; const YOL = {};
const yaz0 = (ad, k, b) => console.log(`${Math.abs(k - b) < 0.006 ? "tamam" : "FARK "} ${ad}: program ${k}, beklenen ${b}`);
await kos("E1", async ({ ac }) => { // 2.5.1 → 2.5.4 → bu kod
  let o = await ac("v2.5.1"); await o.cari(); const h = {}; for (const ad of ["a", "b", "c", "d", "e"]) h[ad] = await o.urun(`Halı ${ad}`, 90);
  const A = await o.al([[h.a, 100], [h.b, 100], [h.d, 100]]); const Y = await o.al([[h.a, 1000]]), Y2 = await o.al([[h.b, 1000]]), Y3 = await o.al([[h.c, 1000]]); await o.iptal(Y2);
  const X = await o.al([[h.d, 1000]]); const Z = await o.al([[h.e, 1000]]);
  o = await ac("v2.5.4"); await o.iptal(Y); await o.iptal(Y3); const C = {}; for (const ad of ["a", "b", "c"]) C[ad] = await o.al([[h[ad], 110]]);
  const C4 = await o.al([[h.d, 110]]), C5 = await o.al([[h.e, 110]]);
  console.log("kapanışta 2.5.4:", await o.kart(h.a), await o.kart(h.b), await o.kart(h.c));
  o = await ac("yeni"); for (const ad of ["a", "b", "c"]) await o.iptal(C[ad]);
  yaz("E1a 2.5.1'de 100 ve yanlış 1.000 yazıldı; 1.000 2.5.4'te iptal; 110 2.5.4'te; bu kodla 110 iptal", await o.kart(h.a), 100, h.a);
  yaz("E1b aynısı, 1.000 2.5.1'de iptal", await o.kart(h.b), 100, h.b);
  yaz("E1c eski doğru alış yok (kartın ilk fiyatı 90)", await o.kart(h.c), 90, h.c);
  await o.iptal(X); yaz("E1d yanlış 1.000 (2.5.1) bu kodla iptal, 110 duruyor", await o.kart(h.d), 110, h.d); await o.iptal(C4); yaz("E1d sonra 110 da iptal", await o.kart(h.d), 100, h.d);
  await o.iptal(Z); await o.iptal(C5); yaz("E1e tek alış 1.000 (2.5.1) ve 110, ikisi de bu kodla iptal (bilinen sınıf)", await o.kart(h.e), 90, h.e);
});
await kos("E1x", async ({ ac }) => { // 2.5.1 → bu kod
  let o = await ac("v2.5.1"); await o.cari(); const a = await o.urun("Halı a", 90), b = await o.urun("Halı b", 90);
  await o.al([[a, 100], [b, 100]]); const Y = await o.al([[a, 1000]]); await o.iptal(Y); const Y2 = await o.al([[b, 1000]]);
  o = await ac("yeni"); yaz("E1x açılış", await o.kart(a), 1000, a); const C = await o.al([[a, 110]]); await o.iptal(C); yaz("E1x 2.5.1'de iptal edilmiş 1.000; bu kodla 110 yazılıp iptal", await o.kart(a), 100, a); await o.iptal(Y2); yaz("E1x b", await o.kart(b), 100, b);
});
for (const eski of ["v2.5.4", "yeni"]) await kos("E2", async ({ S, ac, is }) => { // devir
  let o = await ac(eski); const sirket = (await must("ş", S.api.post("/api/companies", { name: "İki" }))).company.id, url = x => at(x, sirket); o = is(url); await o.cari();
  const h = await o.urun("Halı", 80), k = await o.urun("Kilim", 80), m = await o.urun("Post", 80); const P = await o.al([[h, 90], [k, 90], [m, 90]]); const V = await o.al([[h, 1000], [k, 1000], [m, 1000]]); await o.iptal(V);
  S.t = Date.parse("2027-01-05T09:00:00+03:00"); const { job } = await takas(S.api, { company: sirket }); if (job.state !== "done") throw new Error(JSON.stringify(job.nedenler).slice(0, 500));
  if (eski !== "yeni") { await ac("yeni"); o = is(url); }
  console.log(`E2 (${eski}) devirden sonra`, await o.kart(h), await o.kart(k), await o.kart(m));
  const J = await o.al([[h, 150], [k, 150]], "2027-01-05"); await o.iptal(J); yaz(`E2 (${eski}) ocak alışı yazılıp iptal`, await o.kart(h), 90, h);
  S.t += 86400e3; const j = await yenileBaslat(S.api, sirket), s = is(x => oturum(x, sirket, j)); await s.duz(P, [[h, 95], [k, 90], [m, 90]]); const G = await s.gir(k, 0); console.log("   oturumda", await s.kart(h), await s.kart(k), await s.kart(m));
  const son = await bitir(S.api, j); if (son.state !== "done") throw new Error(JSON.stringify(son.nedenler).slice(0, 600));
  yaz(`E2 (${eski}) Yenile'de aralık alışı 95'e düzeltildi (Halı)`, await o.kart(h), 95, h); yaz(`E2 (${eski}) Kilim: oturumda yalnız fiyatsız giriş`, await o.kart(k), 90, k); console.log("   Post (hiç dokunulmadı)", await o.kart(m));
});
for (const eski of ["v2.5.4", "yeni"]) await kos("E3", async ({ S, ac, is }) => { // devirden ÖNCE girilmiş ocak alışı yeni yılda iptal; Yenile'de aralık alışı eklenir
  let o = await ac(eski); const sirket = (await must("ş", S.api.post("/api/companies", { name: "İki" }))).company.id, url = x => at(x, sirket); o = is(url); await o.cari();
  const h = await o.urun("Halı", 80), k = await o.urun("Kilim", 80), m = await o.urun("Post", 80); await o.al([[k, 85]]);
  S.t = Date.parse("2027-01-03T09:00:00+03:00"); const J = await o.al([[h, 150], [k, 150]], "2027-01-03");
  S.t = Date.parse("2027-01-05T09:00:00+03:00"); const { job } = await takas(S.api, { company: sirket }); if (job.state !== "done") throw new Error(JSON.stringify(job.nedenler).slice(0, 500));
  if (eski !== "yeni") { await ac("yeni"); o = is(url); }
  await o.iptal(J); yaz(`E3 (${eski}) ocak alışı iptal: Halı`, await o.kart(h), 80, h); yaz(`E3 (${eski}) Kilim`, await o.kart(k), 85, k);
  S.t += 86400e3; const j = await yenileBaslat(S.api, sirket), s = is(x => oturum(x, sirket, j)); await s.al([[h, 95], [k, 95], [m, 95]]); console.log("   oturumda", await s.kart(h), await s.kart(k), await s.kart(m));
  const son = await bitir(S.api, j); if (son.state !== "done") throw new Error(JSON.stringify(son.nedenler).slice(0, 600));
  yaz(`E3 (${eski}) Yenile'de 31.12 tarihli 95 alışı: Halı`, await o.kart(h), 95, h); yaz(`E3 (${eski}) Kilim`, await o.kart(k), 95, k); yaz(`E3 (${eski}) Post (ocak alışı hiç olmadı)`, await o.kart(m), 95);
  const J2 = await o.al([[h, 160]], "2027-01-06"); await o.iptal(J2); yaz(`E3 (${eski}) sonra ocak 160 yazılıp iptal: Halı`, await o.kart(h), 95, h);
});
for (const eski of ["v2.5.4", "yeni"]) await kos("B1", async ({ S, ac, is }) => {
  let o = await ac(eski); const sirket = (await must("ş", S.api.post("/api/companies", { name: "İki" }))).company.id, url = x => at(x, sirket); o = is(url); await o.cari();
  const h = await o.urun("Halı", 100), k = await o.urun("Kilim", 100); await o.al([[h, 100]]); const Y = await o.al([[h, 1000]]); const K1 = await o.al([[k, 120]]); await o.al([[k, 100]]);
  S.t = Date.parse("2027-01-05T09:00:00+03:00"); const { job } = await takas(S.api, { company: sirket }); if (job.state !== "done") throw new Error("devir");
  if (eski !== "yeni") { await ac("yeni"); o = is(url); }
  await o.elle(h, 170); await o.al([[k, 150]], "2027-01-05"); S.t += 86400e3; let j = await yenileBaslat(S.api, sirket), s = is(x => oturum(x, sirket, j)); await s.elle(h, 95); await s.elle(k, 95); let son = await bitir(S.api, j); console.log("   1. Yenile, elle 95:", son.state);
  if (son.state !== "done") { await s.elle(h, 1000); await s.elle(k, 100); son = await bitir(S.api, j); console.log("   1. Yenile, geri yazıldı:", son.state); }
  yaz(`B1 (${eski}) 1. Yenile: Halı`, await o.kart(h), 170, h); yaz(`B1 (${eski}) 1. Yenile: Kilim`, await o.kart(k), 150, k);
  S.t += 86400e3; j = await yenileBaslat(S.api, sirket); s = is(x => oturum(x, sirket, j)); await s.iptal(Y); await s.iptal(K1); son = await bitir(S.api, j); console.log("   2. Yenile:", son.state, JSON.stringify(son.nedenler || "").slice(0, 200));
  yaz(`B1 (${eski}) 2. Yenile: Halı`, await o.kart(h), 170, h); yaz(`B1 (${eski}) 2. Yenile: Kilim`, await o.kart(k), 150, k);
});
process.exit(0);