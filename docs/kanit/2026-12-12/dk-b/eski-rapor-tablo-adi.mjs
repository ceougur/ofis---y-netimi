// DK-B (a)/(d): 2.5.2 (t253-taban) ile UYGULANMIŞ devrin saklı Devir Raporu, yeni kodla (t253-d3b) açılınca 'Hareketler' Kod sütunu.
// Kullanım: node eski-rapor-tablo-adi.mjs <eski kod kökü> <yeni kod kökü> <veri klasörü>
// Adım 1 (eski kod): basicScenario + takaslı devir (002 değil 001: takas yeniden başlatmayla tamamlanır), saklı raporun Hareketler satırları.
// Adım 2 (yeni kod): aynı veri klasörüyle açılır, /api/admin/devir/rapor ve rapor.pdf okunur; ayrıca aynı veriyle YENİ bir devir raporu üretmek için değil — yalnız saklı rapor.
import path from "node:path";
import { pathToFileURL } from "node:url";
import { mkdirSync } from "node:fs";

const [oldRoot, newRoot, work] = process.argv.slice(2);
const imp = (root, rel) => import(pathToFileURL(path.join(root, rel)).href);
mkdirSync(work, { recursive: true });
const dataDir = path.join(work, "data");
const backupDir = path.join(work, "backups");

const hareketler = rapor => (rapor?.rows || []).filter(row => row[0] === "Hareketler").map(row => row[1]);

{
  const { basicScenario, takas, restart, NOW } = await imp(oldRoot, "test/fixtures/devir-d4b2-ortak.mjs");
  const { boot } = await imp(oldRoot, "test/banka-210-ortak.mjs");
  let side = await boot({ now: NOW, dataDir, backupDir });
  await basicScenario(side.api);
  const { job } = await takas(side.api);
  console.log("ESKI takas işi:", job.state, job.asama || "");
  side = await restart(side);
  const r = await side.api.get("/api/admin/devir/rapor?company=sirket-001&year=2026");
  console.log("ESKI /rapor:", r.status, "Hareketler Kod:", JSON.stringify(hareketler(r.data?.rapor)));
  await side.server.app.close();
}
{
  const { startTestServer, loginAdmin } = await imp(newRoot, "test/helpers.mjs");
  const { apiOf, pdfText } = await imp(newRoot, "test/banka-210-ortak.mjs");
  const { NOW } = await imp(newRoot, "test/fixtures/devir-d4b2-ortak.mjs");
  const server = await startTestServer({ now: NOW, dataDir, backupDir });
  const api = apiOf(await loginAdmin(server));
  const r = await api.get("/api/admin/devir/rapor?company=sirket-001&year=2026");
  const kod = hareketler(r.data?.rapor);
  console.log("YENI /rapor:", r.status, "Hareketler Kod:", JSON.stringify(kod));
  const ic = kod.filter(k => /^[a-z]+(_[a-z]+)*$/.test(k));
  console.log("YENI kodla saklı raporda iç tablo adı sayısı:", ic.length, JSON.stringify(ic));
  const pdf = await api.raw("GET", "/api/admin/devir/rapor.pdf?company=sirket-001&year=2026");
  const text = pdfText(pdf.buffer);
  console.log("YENI rapor.pdf:", pdf.status, "PDF'te 'account_entries' geçiyor mu:", /account_entries|cash_entries/.test(text));
  await server.app.close();
}
