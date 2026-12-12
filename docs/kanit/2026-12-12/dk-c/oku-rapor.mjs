// dk-c: REPO kodlu sunucuyu SRC veri klasörünün KOPYASIYLA (DST) açar; saklı Devir Raporu'nu /rapor, rapor.pdf, rapor.xlsx'ten okur; JSON'a yazar.
import { cpSync, readFileSync, statSync, writeFileSync, rmSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import path from "node:path";
const { REPO, SRC, DST, OUTJSON } = process.env;
const T = rel => import(path.join(REPO, rel));
const { must, pdfText, xlsxSheets, apiOf } = await T("test/banka-210-ortak.mjs");
const { startTestServer, loginAdmin } = await T("test/helpers.mjs");
const { NOW } = await T("test/fixtures/devir-d4b1-ortak.mjs");
if (existsSync(DST)) rmSync(DST, { recursive: true });
cpSync(SRC, DST, { recursive: true });
const dataDir = path.join(DST, "data"), backupDir = path.join(DST, "backups");
const file = path.join(dataDir, "arsiv", "2026", "devir-raporu.json");
const st = () => ({ sha: createHash("sha256").update(readFileSync(file)).digest("hex").slice(0, 16), mtime: statSync(file).mtimeMs });
const before = st();
const server = await startTestServer({ dataDir, backupDir, now: NOW });
const api = apiOf(await loginAdmin(server));
const Q = "company=sirket-001&year=2026";
const ek = await api.get(`/api/admin/devir/rapor?${Q}`);
const pdf = await api.raw("GET", `/api/admin/devir/rapor.pdf?${Q}`);
const xlsx = await api.raw("GET", `/api/admin/devir/rapor.xlsx?${Q}`);
const after1 = st();
const out = {
  status: [ek.status, pdf.status, xlsx.status],
  rows: ek.data?.rapor?.rows || null,
  footers: ek.data?.rapor?.footers || null,
  summary: ek.data?.rapor?.summary || null,
  oncekiRaporlar: ek.data?.oncekiRaporlar,
  pdf: pdf.status === 200 ? pdfText(pdf.buffer).replace(/\s+/g, " ") : String(pdf.data && JSON.stringify(pdf.data)).slice(0, 300),
  xlsx: xlsx.status === 200 ? Object.values(xlsxSheets(xlsx.buffer)).flat(1).map(r => r.map(String)) : null,
  before, after: after1,
  error: ek.status !== 200 ? JSON.stringify(ek.data).slice(0, 400) : "",
};
await server.app.close();
writeFileSync(OUTJSON, JSON.stringify(out, null, 1));
console.log("durum", out.status, "satır", out.rows?.length, "sha önce/sonra", before.sha, after1.sha, "mtime aynı", before.mtime === after1.mtime);
process.exit(0);
