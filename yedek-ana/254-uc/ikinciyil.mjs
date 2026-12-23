// dk-son B-1'in yeniden üretimi (ana oturumun kendi adımları). Kullanım: node ikinciyil.mjs <kök> <devirli 0|1>
import path from "node:path"; import { pathToFileURL } from "node:url";
process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
const [kok, dev] = process.argv.slice(2), al = p => import(pathToFileURL(path.join(kok, p)).href);
const { boot } = await al("test/banka-210-ortak.mjs"); const { previewOf } = await al("test/fixtures/devir-d4b1-ortak.mjs"); const { waitJob } = await al("test/fixtures/devir-d4b2-ortak.mjs");
const { islemler, saat, kurus } = await import("/root/destek-ortam/ana-yk/aday2-254/test/fixtures/para-254-ortak.mjs");
const s = saat("2026-01-02"), side = await boot({ now: s.now }), api = side.api;
const co = (await api.post("/api/companies", { name: "İki" })).data.company.id, p = islemler(api, co);
const devret = async cutoff => { const g = { company: co, cutoff, option: "borc-alacak" }; const o = await previewOf(api, g); if (o.state !== "done") throw new Error(JSON.stringify(o.error || o).slice(0, 500)); const b = await api.post("/api/admin/devir/uygula", { ...g, previewId: o.id }); const i = await waitJob(api, b.data.id); if (i.state !== "done") throw new Error(JSON.stringify(i.nedenler || i).slice(0, 700)); };
s.gun("2026-12-01"); const M = {}; for (const a of ["A", "B", "C", "D", "E", "F"]) M[a] = { C: await p.cari(`Müşteri ${a}`), k: [] };
const VADE = "2028-02-10", fat = (a, gun, t, vade = VADE) => p.fatura(M[a].C, gun, 1, { rest: "open" }, { fiyat: t, vade });
const kart = async (a, gun, vade = VADE) => M[a].k.push(await p.kart(M[a].C, gun, 300, 1, vade));
for (const a of ["A", "B", "C"]) await fat(a, "2026-12-01", 200); await p.kayit(M.D.C, "debt", 200, "2026-12-01", { dueDate: VADE }); await fat("E", "2026-12-01", 200, "2027-02-10");
s.gun("2026-12-05"); for (const a of ["A", "B", "C", "D"]) await kart(a, "2026-12-05"); await kart("E", "2026-12-05", "2027-02-10"); await kart("F", "2026-12-05"); 
s.gun("2026-12-08"); await fat("F", "2026-12-08", 200);
s.gun("2026-12-10"); for (const [a, t] of [["A", 200], ["B", 100], ["D", 200], ["E", 200], ["F", 200]]) await p.supheli(M[a].C, t, "2026-12-10");
for (const [gun, k] of [["2027-01-05", "2026-12-31"], ["2028-01-05", "2027-12-31"]]) { s.gun(gun); if (dev === "1") await devret(k); }
if (dev === "1") for (const [a, m] of Object.entries(M)) console.log(a, side.store ? JSON.stringify((await p.ok("cari", api.get(p.w(`accounts/${m.C}`)))).entries.filter(e => /Devir: /.test(e.note || "")).map(e => `${e.note} ${e.debit || e.amount}`)) : "");
s.gun("2028-01-10"); for (const m of Object.values(M)) await p.kayit(m.C, "in", 100, "2028-01-10");
for (const gun of ["2028-01-15", "2028-02-15"]) { s.gun(gun); for (const [a, m] of Object.entries(M)) { const o = await p.oku(m.C), t = await p.taksitler(m.k[0]); const f = await p.acikFaturalar(m.C); console.log(gun, a, `bakiye ${o.bakiye / 100} gecikmiş ${o.gecikmis} şüpheli ${o.supheli / 100} kart ${t.kalan / 100} açık ${JSON.stringify(f.satirlar).slice(0, 230)}`); } }
const y = await p.rapor("alacak-yaslandirma"); for (const r of y.rows) console.log("yaşlandırma", JSON.stringify(r).slice(0, 170));
await side.server.close(); process.exit(0);
