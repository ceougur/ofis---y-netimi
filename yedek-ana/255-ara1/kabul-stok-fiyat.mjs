// KABUL — kartında 31.12'de hiç fiyat olmayan ürünün devir açılışı (S-255-28 = A: "o yıla tarihli son girişin fiyatı"). Beklenen ELLE, programa bakılmadan yazılmış girdiden (kahin-2-ek-muhasebe.md §1):
// (a) 10.03 10×25 + 10.10 10×35 → 20, 700 · (b) aynı girişler ters sırayla yazılır → 700 · (c) (a) + 15.11 4 çıkış → 16, 560 · (d) (a) + 05.01.2027 5×50 → 700.
import path from "node:path"; import { DatabaseSync } from "node:sqlite"; import { mkdtempSync } from "node:fs"; import { tmpdir } from "node:os";
const K = process.env.KOK, T = `${K}/test/`; const f = p => import(`${T}fixtures/${p}`);
const { dosyaAc } = await f("fatura-255-ortak.mjs"); const { previewOf } = await f("devir-d4b1-ortak.mjs"); const { at, waitJob } = await f("devir-d4b2-ortak.mjs"); const { liveOf } = await f("devir-d4c1-ortak.mjs");
const D = await dosyaAc("2027-01-05"); let tuttu = 0, tutmadi = 0;
D.tik(); const c = (await D.ok("şirket", D.api.post("/api/companies", { name: "Stok", select: false }))).company.id; const w = u => at(`/api/workspace/${u}`, c);
const urun = async ad => { D.tik(); return (await D.ok(ad, D.api.post(w("stock"), { name: ad, unit: "Adet", minQty: "", unitPrice: "", openingQty: "", openingCash: false, openingDate: "" }))).id; };
const h = async (id, kind, qty, fiyat, date) => { D.tik(); return D.ok(`${kind} ${date}`, D.api.post(w(`stock/${id}/moves`), { kind, qty: String(qty), unitPrice: String(fiyat), pay: "none", date, note: "faturasız", force: true, negativeOk: true })); };
const U = { a: await urun("Ürün a"), b: await urun("Ürün b"), c: await urun("Ürün c"), d: await urun("Ürün d") };
for (const k of ["a", "c", "d"]) { await h(U[k], "in", 10, 25, "2026-03-10"); await h(U[k], "in", 10, 35, "2026-10-10"); }
await h(U.b, "in", 10, 35, "2026-10-10"); await h(U.b, "in", 10, 25, "2026-03-10");
await h(U.c, "out", 4, "", "2026-11-15"); await h(U.d, "in", 5, 50, "2027-01-05");
const pv = await previewOf(D.api, { company: c, cutoff: "2026-12-31" }); if (pv.state !== "done") throw new Error(JSON.stringify(pv.error)); D.tik();
const s = await D.api.post("/api/admin/devir/uygula", { company: c, cutoff: "2026-12-31", option: "borc-alacak", previewId: pv.id }); if (s.status !== 200) throw new Error(JSON.stringify(pv.result?.onDenetim?.durdurur || s.data).slice(0, 900));
const job = await waitJob(D.api, s.data.id); if (job.state !== "done") throw new Error(JSON.stringify(job.nedenler || job).slice(0, 900));
const db = new DatabaseSync(liveOf({ server: { app: D.srv.app }, api: D.api }, c), { readOnly: true });
const kol = db.prepare("SELECT name FROM pragma_table_info('stock_moves')").all().map(r => r.name);
const acilis = id => { const r = db.prepare(`SELECT * FROM stock_moves WHERE item_id = ? AND ${kol.includes("devir_run") ? "devir_run <> ''" : "note LIKE 'Devir%'"}`).all(id); return r.map(x => `${x.qty} · ${x.total_minor !== undefined && x.total_minor !== null ? x.total_minor / 100 : Math.round(x.qty * x.unit_price * 100) / 100}`).join(" | ") || "yok"; };
for (const [k, b] of Object.entries({ a: "20 · 700", b: "20 · 700", c: "16 · 560", d: "20 · 700" })) { const g = acilis(U[k]); const ok = g === b; ok ? tuttu += 1 : tutmadi += 1; console.log(`${k} | devir açılışı: miktar · değer | beklenen ${b} | görülen ${g} | ${ok ? "TUTTU" : "TUTMADI"}`); }
const m = (await D.api.get(w("ledger/integrity"))).data; m.ok ? tuttu += 1 : tutmadi += 1; console.log(`mutabakat | Mutabakat Testi | beklenen yeşil | görülen ${m.ok ? "yeşil" : JSON.stringify(m.checks.filter(x => !x.ok).map(x => x.code))} | ${m.ok ? "TUTTU" : "TUTMADI"}`);
db.close(); await D.close(); console.log(`hücre ${tuttu + tutmadi} · tuttu ${tuttu} · tutmadı ${tutmadi} · hata 0`); process.exit(tutmadi ? 1 : 0);
