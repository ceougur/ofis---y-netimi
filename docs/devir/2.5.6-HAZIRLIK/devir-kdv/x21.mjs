// §2.1 ek hücreler: davalık, Devri Yenile, çek künyesi. node x21.mjs <kök> [hücre,...]
process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
import { mkdtempSync, rmSync } from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const KOK = process.argv[2], SEC = process.argv[3]?.split(","), Y = 2026;
const al = f => import(pathToFileURL(path.join(KOK, f)).href);
const { boot } = await al("test/banka-210-ortak.mjs"); const { previewOf } = await al("test/fixtures/devir-d4b1-ortak.mjs"); const { waitJob } = await al("test/fixtures/devir-d4b2-ortak.mjs");
const { islemler, saat } = await al("test/fixtures/para-254-ortak.mjs"); const { yenileBaslat, bitir } = await al("test/fixtures/d4c2-yenile-ortak.mjs");
const g = (y, md) => `${Y + y}-${md}`;
const acik = { rest: "open" };
const cekli = (t, v) => ({ cash: [], cheques: [{ instrument: "cheque", amount: String(t), dueDate: v, serialNo: `C${Math.random().toString(36).slice(2, 7)}`, bank: "Ziraat", drawer: "K" }], endorse: [], rest: "open" });
const F = async (p, o, pay = acik, ek = {}) => { o.f = await p.fatura(o.C, g(0, "12-01"), 1, pay, { fiyat: 800, vade: g(1, "02-10"), ...ek }); };
const sup = (t, d) => async (p, o) => p.ok("şüpheli", p.api.post(p.w(`accounts/${o.C}/doubtful`), { amount: String(t), date: d, reason: "other" }));
const bagli = (gun, t) => async (p, o) => { const [f] = await p.secici(o.C); if (!f) throw new Error("seçici boş"); return p.kayit(o.C, "in", t, gun, { invoiceId: f.id }); };
const seri = (...fs) => async (p, o) => { for (const f of fs) await f(p, o); };
const H = {
  cekliSatis: [(p, o) => F(p, o, cekli(500, g(2, "03-01")))],
  nakit2028: [F, null, bagli(g(2, "01-03"), 300)],
  iade2028: [async (p, o) => { o.f = await p.fatura(o.C, g(0, "12-01"), 2, acik, { fiyat: 400, vade: g(1, "02-10") }); }, null, async (p, o) => { o.f.arsiv = `arsiv:${Y}:${o.f.id}`; await p.iade(o.C, o.f, g(2, "01-03"), 1); }],
  davalik300: [seri(F, sup(500, g(0, "12-20"))), null, bagli(g(2, "01-03"), 300)],
  davalik600: [seri(F, sup(500, g(0, "12-20"))), null, bagli(g(2, "01-03"), 600)],
  davalikYeni: [F, sup(500, g(1, "06-20")), bagli(g(2, "01-03"), 600)],
  davalikTam: [seri(F, sup(800, g(0, "12-20"))), null, bagli(g(2, "01-03"), 300)],
};
const kok = mkdtempSync(path.join(process.env.TMPDIR || "/tmp", "x21-")); const s = saat(`${Y}-06-01`);
const side = await boot({ dataDir: path.join(kok, "data"), backupDir: path.join(kok, "backups"), maxCompanies: 60, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" }, now: s.now }); const { api } = side;
const gor = async o => { const t = await o.p.oku(o.C); const a = await o.p.acikFaturalar(o.C); const { records } = await o.p.ok("ş", api.get(o.p.w(`accounts/${o.C}/doubtful`))); return JSON.stringify({ b: t.bakiye, g: t.gecikmis, q: t.supheli, s: records.filter(r => r.status === "open").map(r => r.remainingMinor), af: a.satirlar.map(r => [r.no, r.kalan]) }); };
const devret = async (o, K) => { const govde = { company: o.co, cutoff: K, option: "borc-alacak" }; const on = await previewOf(api, govde); if (on.state !== "done") throw new Error(`ön ${JSON.stringify(on.error).slice(0, 300)}`); const b = await api.post("/api/admin/devir/uygula", { ...govde, previewId: on.id }); if (b.status !== 200) throw new Error(`BAŞLAMADI ${JSON.stringify(b.data).slice(0, 400)}`); const is = await waitJob(api, b.data.id); if (is.state !== "done") throw new Error(`DURDU ${K}: ${(is.nedenler || []).map(n => n.neOldu || n.metin).join(" | ").slice(0, 420)}`); };
const O = {}; const sec = Object.keys(H).filter(n => !SEC || SEC.includes(n));
// "tek": 2026 hiç devredilmemiş, aynı işler (ikiz); "iki": iki devir
for (const n of sec) for (const t of ["tek", "iki"]) { const co = (await api.post("/api/companies", { name: `${n}-${t}` })).data.company.id; const o = O[`${n}-${t}`] = { n, t, co, p: islemler(api, co), hata: "" }; o.C = await o.p.cari(`Cari ${n}`); }
const her = async (gun, f) => { s.gun(gun); for (const o of Object.values(O)) if (!o.hata) try { await f(o); } catch (e) { o.hata = String(e.message).slice(0, 460); } };
await her(g(0, "12-28"), o => H[o.n][0](o.p, o));
await her(g(1, "01-05"), o => o.t === "iki" && devret(o, g(0, "12-31")));
await her(g(1, "12-28"), o => H[o.n][1]?.(o.p, o));
await her(g(2, "01-04"), o => H[o.n][2]?.(o.p, o));
await her(g(2, "01-04"), async o => { o.once = await gor(o); });
await her(g(2, "01-04"), async o => { if (o.t !== "iki") return; await devret(o, g(1, "12-31")); o.sonra = await gor(o); await o.p.mutabakat(o.n); if (o.n === "cekliSatis") { const c = (await o.p.ok("ç", api.get(o.p.w("cheques?limit=5")))).cheques[0]; const d = await api.get(o.p.w(`cheques/${c.id}`)); o.kunye = JSON.stringify(d.data).match(/"label":"Arşiv[^"]*"/)?.[0]; } });
await her(g(2, "01-10"), async o => { if (o.t !== "iki") return; try { const j = await yenileBaslat(api, o.co); const b = await bitir(api, j); o.yen = `${b.state} ${JSON.stringify(b.nedenler || "").slice(0, 300)}`; } catch (e) { o.yen = `HATA ${String(e.message).slice(0, 400)}`; } o.y2 = await gor(o); await o.p.mutabakat("yenile sonrası"); });
for (const o of Object.values(O)) console.log(`${o.hata ? "✗" : "✓"} ${o.n}-${o.t} ${o.hata}\n   önce   ${o.once}\n   sonra  ${o.sonra || ""} ${o.kunye || ""}\n   yenile ${o.yen || ""} ${o.y2 || ""}`);
await side.server.app.close(); rmSync(kok, { recursive: true, force: true });
