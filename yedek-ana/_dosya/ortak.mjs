// 2.5.2 ana oturum — kilit sondası (BM-DKK4B1-1 (3)) için dk-k4b1/ortak.mjs kopyası; WT = ana ağaç (yalnız fikstür okuyucusu), veri /dev/shm/k252-sonda-*.
// DK-K4B1 dar kontrol — ortak açılış yardımcısı (incelemecinin kendi betiği; programın kodu ROOT'tan yüklenir).
// ROOT: kod kökü (yeni = worktree, eski = /dev/shm/dk-k4b1-eski, 2.5.1 = /dev/shm/dk-k4b1-v251).
import { cpSync, mkdtempSync, rmSync, existsSync, mkdirSync, writeFileSync, readFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
export const WT = "/home/user/ofis---y-netimi";
export const TMP = "/dev/shm/k252-sonda-tmp";
export const VERI = "/dev/shm/k252-sonda-veri";
const LICENSE = { enforce: false, machineId: "0123456789abcdef0123456789abcdef" };

export async function boot(root, { dataDir, backupDir, today, current = true, pass = "", extra = {} }) {
  const { createApp } = await import(pathToFileURL(path.join(root, "server", "app.mjs")).href);
  const { ADMIN_PASSWORD, createClient } = await import(pathToFileURL(path.join(root, "test", "helpers.mjs")).href);
  const strict = current ? { moneyStrict: true, gateVerify: true } : {};
  const app = createApp({ dataDir, backupDir, logLevel: "silent", scheduleBackups: false, env: { HUKUK_ADMIN_PASSWORD: pass || ADMIN_PASSWORD, HUKUK_DATASET_AUTOSYNC: "0" }, license: LICENSE, startLicenseTimers: false, maxCompanies: 10, now: { time: `${today}T12:00:00+03:00`, fixed: true }, integrityScan: false, ...strict, ...extra });
  const address = await app.listen(0, "127.0.0.1");
  const client = createClient(`http://127.0.0.1:${address.port}`);
  const login = await client.login("admin", pass || ADMIN_PASSWORD);
  if (login.status !== 200) throw new Error(`giriş ${login.status}`);
  const unwrap = r => ({ ...r, body: r.data && typeof r.data === "object" && "ok" in r.data ? (r.data.ok ? r.data.data : r.data) : r.data });
  const api = {
    get: async u => unwrap(await client.get(u)),
    post: async (u, b) => unwrap(await client.post(u, b)),
    put: async (u, b) => unwrap(await client.put(u, b)),
  };
  return { app, api, close: () => app.close() };
}

export function unpack(name = "surum-2.4.9-s127") {
  mkdirSync(TMP, { recursive: true });
  return import(pathToFileURL(path.join(WT, "test", "guvenilirlik", "fikstur.mjs")).href).then(m => {
    const meta = m.readFixture(name);
    const fx = m.unpackFixture(name, { root: mkdtempSync(path.join(TMP, "fx-")) });
    return { ...fx, today: meta.oncesi?.today || String(meta.now).slice(0, 10) };
  });
}

export function copyState(name) {
  const src = path.join(VERI, name);
  const root = mkdtempSync(path.join(TMP, `h-${name}-`));
  cpSync(path.join(src, "data"), path.join(root, "data"), { recursive: true });
  cpSync(path.join(src, "backups"), path.join(root, "backups"), { recursive: true });
  const meta = JSON.parse(readFileSync(path.join(src, "meta.json"), "utf8"));
  return { ...meta, dataDir: path.join(root, "data"), backupDir: path.join(root, "backups"), cleanup: () => rmSync(root, { recursive: true, force: true }) };
}

export const lockOf = app => app.store.get("SELECT value FROM settings WHERE key = 'ledger.lockedUntil'")?.value || "";
export const activeOf = app => app.store.all("SELECT v.id, v.year, v.no, v.date FROM ledger_vouchers v WHERE v.type = 'rule-diff-correction' AND NOT EXISTS (SELECT 1 FROM ledger_vouchers r WHERE r.reversal_of = v.id) ORDER BY v.date, v.rowid");
export const allFis = app => app.store.all("SELECT v.id, v.year, v.no, v.date, v.type, v.reversal_of FROM ledger_vouchers v WHERE v.type IN ('rule-diff-correction','reversal') ORDER BY v.rowid");

const class15 = entries => {
  const out = new Map();
  for (const e of entries) for (const l of e.lines) if (/^[1-5]/.test(l.account)) out.set(l.account, (out.get(l.account) || 0) + l.debit - l.credit);
  return out;
};
/** 1–5 sınıfı: baştan (güncel kural, fişsiz) − karma. */
export function gap(app) {
  const karma = class15(app.ledger.book({}));
  const fresh = class15(app.ledger.build().filter(e => !String(e.id).startsWith("voucher")));
  const out = {};
  for (const k of new Set([...karma.keys(), ...fresh.keys()])) { const v = (fresh.get(k) || 0) - (karma.get(k) || 0); if (v) out[k] = v; }
  return out;
}
let seq = 0;
export const rid = p => `sonda-${p}-${process.pid}-${String(++seq).padStart(8, "0")}`;
export const dd = iso => (iso ? iso.split("-").reverse().join(".") : "(boş)");
export const addDay = (iso, n) => { const at = new Date(`${iso}T00:00:00Z`); at.setUTCDate(at.getUTCDate() + n); return at.toISOString().slice(0, 10); };
