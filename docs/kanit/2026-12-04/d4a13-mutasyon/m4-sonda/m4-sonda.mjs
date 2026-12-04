// M4 sondası: sınıf (a) dosyasında (2.4.9 kilidi) kilit sonrası 02.12 tarihli şüpheli kayıt → şüpheli raporu / Değersiz Alacak sınırı / Hesap Mizanı 120 · 128 / Mutabakat.
// Kullanım: TZ=.. node m4-sonda.mjs <kod kökü> <fikstür dosyası>
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { gunzipSync } from "node:zlib";
const [root, fixture] = process.argv.slice(2);
const imp = rel => import(pathToFileURL(path.join(root, rel)).href);
const { boot, must } = await imp("test/banka-210-ortak.mjs");
const dir = mkdtempSync(path.join(tmpdir(), "d4a13-m4-"));
mkdirSync(path.join(dir, "data"), { recursive: true });
writeFileSync(path.join(dir, "data", "destekofis.sqlite"), gunzipSync(readFileSync(fixture)));
const side = await boot({ dataDir: path.join(dir, "data"), backupDir: path.join(dir, "backups"), now: { time: "2026-12-05T10:00:00+03:00", fixed: true }, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
const api = side.api;
const out = {};
try {
  const acc = (await must("cariler", api.get("/api/workspace/accounts?status=all"))).accounts.find(row => row.name === "Haziran Öğrencisi");
  const take = await api.post(`/api/workspace/accounts/${acc.id}/doubtful`, { amount: "1500", date: process.env.SONDA_GUN || "2026-12-02", reason: "other", note: "sonda" });
  out.take = { status: take.status, body: JSON.stringify(take.data ?? take.body ?? take).slice(0, 600) };
  const list = await api.get(`/api/workspace/accounts/${acc.id}/doubtful`);
  out.liste = JSON.stringify(list.data ?? list.body ?? list).slice(0, 1500);
  const did = (list.data?.records || list.body?.records || [])[0]?.id;
  for (const d of ["2026-12-01", "2026-12-02", "2026-12-04"]) {
    const q = await api.get(`/api/workspace/accounts/${acc.id}/doubtful/${did}/write-off?date=${d}`);
    out[`quote-${d}`] = JSON.stringify(q.data ?? q.body ?? q).slice(0, 800);
  }
  for (const to of ["2026-12-02", "2026-12-04"]) {
    const m = await must("Hesap Mizanı", api.get(`/api/workspace/report-center/hesap-mizani?from=2026-01-01&to=${to}`));
    out[`mizan-${to}`] = (m.rows || []).filter(row => ["120", "128"].includes(String(row[0]))).map(row => row.slice(0, 6));
  }
  const integ = await must("Mutabakat", api.get("/api/workspace/ledger/integrity"));
  out.mutabakat = { ok: integ.ok, kirmizi: (integ.checks || []).filter(c => c.ok === false).map(c => c.code) };
} finally {
  console.log(JSON.stringify(out, null, 1));
  await side.server.app.close().catch(() => {});
}
