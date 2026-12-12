// DK-B (e): aynı senaryo (programın kendi API'si) eski kodda ve yeni kodda — devir ön izlemesinin Devir Raporu satırları ve Nakit Akış projeksiyonu (yönetici gözü).
// Kullanım: node sayi-esdeger.mjs <kod kökü> <çıktı json> ; iki kökte ayrı koşulur, sonra karşılaştırılır.
import path from "node:path";
import { writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const [root, out] = process.argv.slice(2);
const imp = rel => import(pathToFileURL(path.join(root, rel)).href);
const { basicScenario, NOW, takas, restart } = await imp("test/fixtures/devir-d4b2-ortak.mjs");
const { previewOf } = await imp("test/fixtures/devir-d4b1-ortak.mjs");
const { boot, must } = await imp("test/banka-210-ortak.mjs");
let side = await boot({ now: NOW });
const ids = await basicScenario(side.api);
// Açık fatura (K'de açık) — devirli dosyada açık kalem; Nakit Akış etiketi (B 207 (1)) bunu okur.
const pay = { cash: [], cheques: [], endorse: [], rest: "open" };
const inv = await side.api.post("/api/workspace/invoices", { kind: "sale", accountId: ids.c, issueDate: "2026-12-10", lines: [{ name: "Hizmet", qty: 1, unitPrice: 1000, discountRate: 0, vatRate: 0 }], payment: { ...pay, dueDate: "2027-01-20" }, force: true });
const result = { inv: inv.status };
const p = await previewOf(side.api, { option: "borc-alacak" });
result.preview = { state: p.state, rows: p.result?.rapor?.rows || [], summary: p.result?.rapor?.summary || [] };
await takas(side.api);
side = await restart(side);
const flow = await side.api.get("/api/workspace/overview/nakit-akisi?preset=next30&overdue=1");
result.flow = { status: flow.status, data: flow.data };
const applied = await side.api.get("/api/admin/devir/rapor?company=sirket-001&year=2026");
result.applied = { status: applied.status, rows: applied.data?.rapor?.rows || [] };
writeFileSync(out, JSON.stringify(result));
console.log("bitti", out, result.inv, result.preview.state, result.preview.rows.length, flow.status, applied.status, result.applied.rows.length);
await side.server.close();
