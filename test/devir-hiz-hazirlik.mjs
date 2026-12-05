// 2.5.2 A 20 (H1) — devir hız ölçümünün VERİ HAZIRLIĞI (kalıcı test DEĞİL; npm test'e girmez). D4a TUR 13'ün 100 bin hazırlığıyla aynı (docs/kanit/2026-12-04/d4a13-hiz/olc13.mjs.txt):
// programın KENDİ uçlarıyla — K'ye kadar taslak faturalar silinir, KDV mahsubu 72 ay sırayla (2021-01 … 2026-12), sonra ön izlemede DURDURUR maddesi kalmadığı denetlenir.
// Kullanım: node test/devir-hiz-hazirlik.mjs <data klasörü kopyası> [K = 2026-12-31] [bugün = 2027-01-10]   (OLCUM_PAROLA: ölçüm verisinin yönetici parolası; depoya yazılmaz)
import path from "node:path";
import { ADMIN_PASSWORD, startTestServer } from "./helpers.mjs";

const [dataDir, K = "2026-12-31", today = "2027-01-10"] = process.argv.slice(2);
const server = await startTestServer({ dataDir, backupDir: path.join(path.dirname(dataDir), "backups-hazirlik"), now: { time: `${today}T12:00:00+03:00`, fixed: true }, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" }, moneyStrict: false, gateVerify: false });
const client = server.client();
if ((await client.login(process.env.OLCUM_KULLANICI || "admin", process.env.OLCUM_PAROLA || ADMIN_PASSWORD)).status !== 200) throw new Error("giriş yapılamadı");
const body = res => (res.data && typeof res.data === "object" && res.data.ok === true ? res.data.data : res.data);
const drafts = server.app.store.all("SELECT id FROM invoices WHERE status = 'draft' AND issue_date <= ?", K).map(row => row.id);
let failed = 0;
for (const id of drafts) if ((await client.del(`/api/workspace/invoices/${id}`)).status !== 200) failed += 1;
let written = 0;
for (let i = 0; i < 72; i += 1) {
  const month = `${2021 + Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, "0")}`;
  if ((await client.post("/api/workspace/tax/vat-offset", { month })).status === 200) written += 1;
}
const started = body(await client.post("/api/admin/devir/preview", { company: "sirket-001", cutoff: K, option: "borc-alacak" }));
let preview;
for (;;) {
  preview = body(await client.get(`/api/admin/devir/preview/${started.id}`));
  if (preview.state !== "running") break;
  await new Promise(resolve => setTimeout(resolve, 300));
}
const durdurur = (preview.result?.onDenetim?.durdurur || []).map(item => item.kod || item.baslik);
console.log(JSON.stringify({ K, today, taslak: drafts.length, taslakSilinemedi: failed, mahsupYazildi: written, onIzleme: preview.state, durdurur }));
await server.app.close();
process.exit(durdurur.length || preview.state !== "done" || failed ? 1 : 0);
