// dk-s7 (a)/(l): ESKİ SÜRÜMLERİN GERÇEK koduyla üretilmiş depo fikstürü bu kodla açılınca okuma uçları (para sayıları) — kodlar arası karşılaştırma için döküm. Yazım YOK (yalnız açılış göçü).
// Koşu: ROOT=<kod kökü> OUT=<json> TZ=<dilim> NOW=<ISO> node l-dok.mjs <fikstür.sqlite[.gz]>
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { gunzipSync } from "node:zlib";
process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
const ROOT = process.env.ROOT;
const OUT = process.env.OUT;
const { boot } = await import(pathToFileURL(path.join(ROOT, "test/banka-210-ortak.mjs")).href);
const { removeTestDir } = await import(pathToFileURL(path.join(ROOT, "test/helpers.mjs")).href);
const src = process.argv[2];
const root = mkdtempSync(path.join(process.env.TMPDIR || "/root/destek-ortam/dk-s7/tmp", "l-"));
const dataDir = path.join(root, "data");
mkdirSync(dataDir, { recursive: true });
const buf = readFileSync(src);
writeFileSync(path.join(dataDir, "destekofis.sqlite"), src.endsWith(".gz") ? gunzipSync(buf) : buf);
const NOW = process.env.NOW || "2027-01-10T10:00:00+03:00";
const side = await boot({ dataDir, backupDir: path.join(root, "backups"), now: NOW, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
const { api } = side;
const BANK = "/api/workspace/bank";
try {
  const dump = {};
  const get = async (url, tag = "") => {
    const r = await api.get(url);
    dump[tag + url] = { status: r.status, data: r.data };
  };
  for (const u of ["/api/workspace/accounts", "/api/workspace/accounts/group-summary", "/api/workspace/ledger", "/api/workspace/ledger/integrity", "/api/workspace/overview", "/api/workspace/overview/mizan", "/api/workspace/overview/nakit-akisi", "/api/workspace/overview/vade-takip", "/api/workspace/invoices", "/api/workspace/stock", "/api/workspace/tax", "/api/workspace/tax/vat-offset", "/api/workspace/plans", "/api/workspace/cash", "/api/workspace/cheques", "/api/workspace/dues", `${BANK}/summary`, `${BANK}/balances`, `${BANK}/sub-trial`, `${BANK}/accounts`, `${BANK}/movements`, `${BANK}/pos/sales`, `${BANK}/pos/calendar`, "/api/workspace/financial-statements/stock-valuation"]) await get(u);
  const store = side.server.app.store;
  for (const row of store.all("SELECT id, type FROM accounts WHERE deleted_at IS NULL ORDER BY rowid")) {
    await get(`/api/workspace/accounts/${row.id}`, "C:");
    await get(`/api/workspace/overview/ekstre?account=${row.id}&from=2025-01-01&to=2027-12-31`, "C:");
    await get(`/api/workspace/invoices/returnable?side=${row.type === "supplier" ? "purchase" : "sale"}&account=${row.id}`, "C:");
  }
  for (const row of store.all("SELECT id FROM invoices ORDER BY rowid")) await get(`/api/workspace/invoices/${row.id}`, "F:");
  for (const row of store.all("SELECT id FROM plans WHERE deleted_at IS NULL ORDER BY rowid")) await get(`/api/workspace/plans/${row.id}`, "P:");
  const rc = await api.get("/api/workspace/report-center");
  const list = rc.data?.reports || rc.data?.list || [];
  dump.__rcCount = list.length;
  for (const report of list) await get(`/api/workspace/report-center/${report.id}`);
  const norm = value => {
    if (Array.isArray(value)) return value.map(norm);
    if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).filter(([k]) => !/^(createdAt|updatedAt|created_at|updated_at|generatedAt|etag|version|took|ms|elapsed|sessionId|durationMs)$/i.test(k)).map(([k, v]) => [k, norm(v)]));
    if (typeof value === "string") return value.replace(/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})?/g, "<ts>");
    return value;
  };
  writeFileSync(OUT, JSON.stringify({ dump: norm(dump) }, null, 1));
  console.log(`yazıldı ${OUT}: ${Object.keys(dump).length} uç, rapor ${list.length}`);
} finally {
  await side.server.app.close().catch(() => {});
  removeTestDir(root);
}
