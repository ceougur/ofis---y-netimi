// dar kontrol ortak yardımcı: DEPO kökünün gerçek kodunu açar
import { cpSync, mkdirSync, rmSync, writeFileSync, existsSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
export const D = "/root/destek-ortam/ana-yk/ek-tmp/tablo2";
export const W = process.env.KOK || "/root/destek-ortam/ana-yk/tablo-255";
export const ROOT = process.env.DEPO || W;
export const PASS = "Prova-Admin-2026!";
export const imp = rel => import(pathToFileURL(path.join(ROOT, rel)).href);
export const impW = rel => import(pathToFileURL(path.join(W, rel)).href);
export const MODAL = ".hof-modal-backdrop.is-visible";
export const TOP = `${MODAL}:nth-last-child(1 of ${MODAL})`;
export const RC = `${MODAL} .hof-rc`;
export async function sunucu(klasor, { time = "2026-12-31T10:00:00+03:00", root = ROOT, extra = {} } = {}) {
  const { createApp } = await import(pathToFileURL(path.join(root, "server/app.mjs")).href);
  mkdirSync(klasor, { recursive: true });
  const app = createApp({ dataDir: path.join(klasor, "data"), backupDir: path.join(klasor, "backups"), logLevel: "warn", scheduleBackups: false, now: { time, fixed: true }, env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0" }, license: { enforce: false, machineId: "0123456789abcdef0123456789abcdef" }, startLicenseTimers: false, ...extra });
  const { port } = await app.listen(0, "127.0.0.1");
  return { app, base: `http://127.0.0.1:${port}` };
}
export function kopya(ad, hedef) {
  const h = path.join(D, "tmp", hedef);
  rmSync(h, { recursive: true, force: true });
  cpSync(path.join(D, "veri", ad), h, { recursive: true });
  return h;
}
export async function api(base, user = "admin", pass = PASS) {
  const { createClient } = await impW("test/helpers.mjs");
  const c = createClient(base);
  const r = await c.login(user, pass);
  if (r.status !== 200) throw new Error(`giriş ${user}: ${r.status} ${JSON.stringify(r.data)}`);
  const un = r => ({ status: r.status, data: r.data && r.data.ok === true ? r.data.data : r.data, code: r.data?.code, error: r.data?.error });
  return { c, get: async u => un(await c.get(u)), post: async (u, b) => un(await c.post(u, b)), put: async (u, b) => un(await c.put(u, b)), del: async u => un(await c.del(u)), raw: (m, u, o) => c.raw(m, u, o) };
}
export async function tarayici() { const { chromium } = await import("playwright"); return chromium.launch({ env: { ...process.env, LANG: "tr_TR.UTF-8" } }); }
export async function ekran(browser, base, app, { w = 1440, h = 900, user = "admin", pass = PASS, dir, state } = {}) {
  const { installPageClock } = await impW("test/helpers.mjs");
  const context = await browser.newContext({ viewport: { width: w, height: h }, locale: "tr-TR", timezoneId: "Europe/Istanbul", acceptDownloads: true, ...(state ? { storageState: state } : {}) });
  await context.addInitScript(() => document.addEventListener("DOMContentLoaded", () => document.head.appendChild(Object.assign(document.createElement("style"), { textContent: "#hof-license-bar,.hof-license-notice{display:none!important}" }))));
  const page = await context.newPage();
  await installPageClock(page, app.config.now);
  page.setDefaultTimeout(20000);
  const errors = [], reqs = [];
  page.on("pageerror", e => errors.push(`pageerror ${e.message}`));
  page.on("request", r => { const u = new URL(r.url()); if (/report-center/.test(u.pathname) || r.method() !== "GET") reqs.push(`${r.method()} ${u.pathname}${u.search}`); });
  await page.goto(`${base}/`);
  if (await page.$("#hof-auth input[name=username]") || await page.waitForSelector("#hof-auth input[name=username]", { timeout: 8000 }).catch(() => null)) {
    await page.fill("#hof-auth input[name=username]", user); await page.fill("#hof-auth input[name=password]", pass);
    await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]);
  }
  await page.waitForFunction(() => window.HOF?.reportCenter && window.HOF?.user); await page.waitForTimeout(1500);
  let n = 0; const out = path.join(D, "resim", dir || "genel"); mkdirSync(out, { recursive: true });
  const settle = async () => { await page.waitForFunction(s => document.querySelector(`${s} [data-rc-main]`)?.getAttribute("aria-busy") === "false", RC, { timeout: 60000 }); await page.waitForTimeout(250); };
  const s = {
    context, page, errors, reqs, settle,
    ac: async (id, preset = null) => { await page.evaluate(([id, p]) => window.HOF.reportCenter.open(id, p), [id, preset]); await page.waitForFunction(([s, id]) => document.querySelector(`${s} [data-report="${id}"]`)?.classList.contains("is-on"), [RC, id]); await settle(); },
    sec: async id => { await page.click(`${RC} [data-report="${id}"]`); await settle(); },
    resim: async ad => { const f = path.join(out, `${ad}.png`); await page.screenshot({ path: f }); return f; },
    metin: sel => page.evaluate(s => document.querySelector(s)?.innerText ?? null, sel || `${RC} [data-rc-main]`),
    tablo: () => page.evaluate(s => { const t = document.querySelector(`${s} .hof-rc-table table`); if (!t) return null; const f = tr => [...tr.children].filter(c => !c.classList.contains("hof-rc-link")).map(c => c.textContent.trim()); return { head: f(t.querySelector("thead tr")), rows: [...t.querySelectorAll("tbody tr")].map(f), marks: [...t.querySelectorAll("tbody tr")].map(x => x.className), foot: [...t.querySelectorAll("tfoot tr")].map(f), btn: [...t.querySelectorAll("tbody tr")].map(x => x.querySelector("[data-rc-link]")?.textContent.trim() || "") }; }, RC),
    tarih: () => page.evaluate(s => ({ on: document.querySelector(`${s} .hof-rc-range .is-on`)?.textContent.trim() || "", from: document.querySelector(`${s} [data-param=from]`)?.value, to: document.querySelector(`${s} [data-param=to]`)?.value, hesap: document.querySelector(`${s} [data-param=glAccount]`)?.value }), RC),
  };
  return s;
}
export const yaz = (ad, x) => { mkdirSync(path.join(D, "cikti"), { recursive: true }); writeFileSync(path.join(D, "cikti", ad), typeof x === "string" ? x : JSON.stringify(x, null, 1)); };
