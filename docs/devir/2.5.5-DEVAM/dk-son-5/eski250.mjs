// Bozuk Değersiz satırı GERÇEK eski sürümle üretilir; bu kodla açılır.
import path from "node:path"; import { pathToFileURL } from "node:url";
const T = process.argv[2]; const im = f => import(pathToFileURL(path.join(T, f)).href);
const { dosyaAc, klasor, islemler } = await im("test/fixtures/fatura-255-ortak.mjs"); const { degersiz } = await im("test/fixtures/degersiz-kdv-255-ortak.mjs"); const { tagsAvailable } = await im("test/guvenilirlik/surumler.mjs"); const { removeTestDir } = await im("test/helpers.mjs");
for (const surum of ["v2.5.0", "v2.4.9", "v2.3.0"]) { if (!tagsAvailable([surum])) { console.log(surum, "etiketi yok"); continue; }
 for (const [ad, wGun, inGun, once, tutar] of [["tahsilat önce yazılmış, sonraki günlü", "2026-10-21", "2026-10-22", true, 500], ["tahsilat aynı gün, önce yazılmış", "2026-10-22", "2026-10-22", true, 500], ["tahsilat değersizden önceki günlü", "2026-10-23", "2026-10-22", true, 500], ["tahsilat değersizden sonra yazılmış, önceki günlü", "2026-10-23", "2026-10-22", false, 500], ["tahsilat sonra yazılmış, aynı gün", "2026-10-22", "2026-10-22", false, 500]]) {
  const yer = klasor(); let E; try { E = await dosyaAc("2026-10-25", { surum, yer }); const D = degersiz(E); const C = await D.cari("Ayşe Yılmaz"); await D.kayit(C, "debt", 500, "2026-10-01"); const did = await D.supheliAl(C, 500, "2026-10-06");
   const tah = () => D.dene(`accounts/${C}/entries`, { kind: "in", amount: "400", date: inGun, note: "t", method: "cash", similarOk: true }); const wo = () => D.dene(`accounts/${C}/doubtful/${did}/write-off`, { amount: String(tutar), date: wGun });
   const r = once ? [await tah(), await wo()] : [await wo(), await tah()]; console.log(`\n${surum} · ${ad}: ${r.map(z => z.status + " " + String(z.error || "").slice(0, 90)).join(" / ")}`); await E.close();
   E = await dosyaAc("2026-10-25", { yer }); const m = await E.oku("ledger/integrity"); for (const c of m.checks.filter(c => !c.ok)) console.log(`   ${c.code}:${c.count} ÖRNEK ${JSON.stringify(c.sample).slice(0, 700)}\n   İPUCU ${c.hint || "(yok)"}`); if (m.ok) console.log("   yeşil"); } catch (e) { console.log(surum, ad, "HATA", String(e.message).slice(0, 250)); } finally { await E?.close().catch(() => {}); removeTestDir(yer.root); }
 } }
console.log("BİTTİ");
