// Ortak başlangıç dosyası (ölçüm DEĞİL): taslaklar silinir, KDV mahsupları yazılır. Kullanım: node hazirla.mjs <kod kökü> <veri klasörü>
import { ac, K, yuk } from "./ortak.mjs";
const [root, dir] = process.argv.slice(2);
const { app, client, ms } = await ac(root, dir);
console.log(`açılış ${ms} ms · şema ${app.store.get("PRAGMA user_version").user_version} · yük ${yuk()}`);
let kotu = 0;
const taslak = app.store.all("SELECT id FROM invoices WHERE status = 'draft' AND issue_date <= ?", K).map(r => r.id);
for (const id of taslak) if ((await client.del(`/api/workspace/invoices/${id}`)).status !== 200) kotu += 1;
let ay = 0;
for (let i = 0; i < 72; i += 1) if ((await client.post("/api/workspace/tax/vat-offset", { month: `${2021 + Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, "0")}` })).status === 200) ay += 1;
console.log(`taslak ${taslak.length} silindi (${kotu} başarısız) · mahsup ${ay} ay`);
await app.close();
process.exit(kotu ? 1 : 0);
