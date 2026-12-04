// dk-a611 sonda 2: v2.5.1'in GERÇEK koduyla üretilmiş fikstür (test/fixtures/d4a6-v251) DEVİRSİZ — ROOT kodunda açılır, bütün Rapor Merkezi raporları (dört dönem),
// cari kartları, mizan, Mutabakat, Vade Takip okunur; her yanıt tam JSON olarak satır satır yazılır (eski ↔ yeni karşılaştırma p2-karsilastir.py).
// Kullanım: ROOT=<kod> FIX=<fikstür klasörü> OUT=<dosya> node p2-v251-esdeger.mjs
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync, appendFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { gunzipSync } from "node:zlib";
const ROOT = process.env.ROOT;
const FIX = process.env.FIX;
const OUT = process.env.OUT;
const { boot } = await import(`${ROOT}/test/banka-210-ortak.mjs`);
const NOW = { time: process.env.NOWT || "2027-01-05T10:00:00+03:00", fixed: true };
const root = mkdtempSync(path.join(tmpdir(), "dk-a611-p2-"));
const dataDir = path.join(root, "data");
mkdirSync(dataDir, { recursive: true });
writeFileSync(path.join(dataDir, "destekofis.sqlite"), gunzipSync(readFileSync(path.join(FIX, "destekofis.sqlite.gz"))));
const side = await boot({ dataDir, backupDir: path.join(root, "backups"), now: NOW, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
const api = side.api;
writeFileSync(OUT, "");
const put = (key, res) => appendFileSync(OUT, JSON.stringify({ key, status: res.status, data: res.data }) + "\n");
const RANGES = [["tumu", ""], ["2026", "from=2026-01-01&to=2026-12-31"], ["2026-06", "from=2026-06-01&to=2026-06-30"], ["2027-01", "from=2027-01-01&to=2027-01-31"]];
const list = (await api.get("/api/workspace/report-center")).data.reports;
const accounts = (await api.get("/api/workspace/accounts?status=all&limit=5000")).data.accounts;
put("accounts", { status: 200, data: accounts });
for (const a of accounts) put(`account:${a.name}`, await api.get(`/api/workspace/accounts/${a.id}`));
for (const r of list) {
  for (const [rk, q] of RANGES) {
    if (r.accountRequired) {
      for (const a of accounts.slice(0, 12)) put(`rc:${r.id}:${rk}:${a.name}`, await api.get(`/api/workspace/report-center/${r.id}?${q}${q ? "&" : ""}account=${a.id}`));
    } else put(`rc:${r.id}:${rk}`, await api.get(`/api/workspace/report-center/${r.id}?${q}`));
  }
}
put("ledger", await api.get("/api/workspace/ledger"));
put("integrity", await api.get("/api/workspace/ledger/integrity"));
put("dues", await api.get("/api/workspace/dues"));
put("stock", await api.get("/api/workspace/stock"));
put("cheques", await api.get("/api/workspace/cheques"));
put("vat-view-2026-12", await api.get("/api/workspace/tax/vat-offset?month=2026-12"));
await side.server.close();
process.exit(0);
