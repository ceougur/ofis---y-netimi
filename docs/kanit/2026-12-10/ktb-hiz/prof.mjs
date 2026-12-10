// KTB (b) maliyet ayrıştırması: 100 bin veride kilit 31.12.2025 → denetimin parçaları ayrı ayrı (ROOT = KTB ağacı).
import { cpSync, existsSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { performance } from "node:perf_hooks";

process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
const ROOT = process.env.ROOT;
const VERI = "/root/destek-ortam/temiz-100k/data";
const PAROLA = "Kapi-Olcum-2026!";
const helpers = await import(path.join(ROOT, "test", "helpers.mjs"));
const { apiOf } = await import(path.join(ROOT, "test", "banka-210-ortak.mjs"));
const { partyBalances } = await import(path.join(ROOT, "server", "lib", "general-ledger.mjs"));
const root = mkdtempSync(path.join(tmpdir(), "ktb-prof-"));
const dataDir = path.join(root, "data");
mkdirSync(dataDir, { recursive: true });
for (const name of ["destekofis.sqlite", "sirketler.json", "sirketler.yedek.json", "e-belge-kullanim.sqlite"]) if (existsSync(path.join(VERI, name))) cpSync(path.join(VERI, name), path.join(dataDir, name));
if (existsSync(path.join(VERI, "sirketler"))) cpSync(path.join(VERI, "sirketler"), path.join(dataDir, "sirketler"), { recursive: true });
const t = (ad, fn) => {
  const s = performance.now();
  const out = fn();
  console.log(JSON.stringify({ ad, ms: Math.round(performance.now() - s) }));
  return out;
};
let server = null;
try {
  server = await helpers.startTestServer({ dataDir, backupDir: path.join(root, "backups"), now: { time: "2027-01-05T10:00:00+03:00", fixed: true }, adminPassword: PAROLA, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
  const client = server.client();
  await client.login("admin", PAROLA);
  const api = apiOf(client);
  await api.put("/api/admin/period-lock", { lockedUntil: "2025-12-31", force: true });
  const ctx = server.app.context;
  await ctx.ledger.snapshots.runPending();
  const lock = ctx.period.lockedUntil();
  for (let i = 0; i < 3; i += 1) {
    const live = t("build", () => ctx.ledger.build());
    const a = t("book+partyBalances", () => partyBalances(ctx.ledger.book({ to: lock, live }).filter(e => String(e.date || "") <= lock)));
    const b = t("sql-donmus", () => new Map(ctx.store.all("SELECT party, SUM(debit_minor - credit_minor) AS net FROM ledger_snapshots WHERE date <= ? AND party <> '' GROUP BY party", lock).map(r => [r.party, Number(r.net)])));
    let same = a.size === [...b].filter(([, v]) => v).length;
    for (const [k, v] of a) if (v && b.get(k) !== v) same = false;
    console.log(JSON.stringify({ esit: same, a: a.size, b: b.size }));
    t("allLedgers", () => ctx.accounts.allLedgers());
    t("integrity.run", () => ctx.integrity.run());
  }
} finally {
  await server?.close().catch(() => {});
  rmSync(root, { recursive: true, force: true });
}
process.exit(0);
