import path from "node:path"; import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs"; import { createRequire } from "node:module";
export const YENI = "/root/destek-ortam/ana-yk/kucuk-e-255", ESKI = "/root/destek-ortam/dk-kucuk-e/eski";
export const PASS = "Prova-Admin-2026!", PP = "Prova-Personel-2026!";
export const { chromium } = await import(path.join(YENI, "node_modules/playwright/index.mjs"));
export const SHOT = "/root/destek-ortam/ana-yk/ek-tmp/kucuk2/ekran"; mkdirSync(SHOT, { recursive: true });
export const MODAL = ".hof-modal-backdrop.is-visible", TOP = `${MODAL}:nth-last-child(1 of ${MODAL})`;
export const kok = ad => mkdtempSync(path.join(process.env.TMPDIR, `dk-${ad}-`));
export async function ac(KOK, root, ek = {}) {
  const { createApp } = await import(path.join(KOK, "server/app.mjs"));
  const app = createApp({ dataDir: path.join(root, "data"), backupDir: path.join(root, "backups"), logLevel: "silent", scheduleBackups: false, env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0", HUKUK_LICENSE_URL: "http://127.0.0.1:9" }, license: { enforce: false }, ...ek });
  const { port } = await app.listen(0, "127.0.0.1"); return { app, base: `http://127.0.0.1:${port}` };
}
export const tarayici = () => chromium.launch({ env: { ...process.env, LANG: "tr_TR.UTF-8" } });
export async function sayfa(browser, { w = 1366, h = 900 } = {}) {
  const context = await browser.newContext({ viewport: { width: w, height: h }, locale: "tr-TR" }); const page = await context.newPage(); page.setDefaultTimeout(15000);
  page.hatalar = []; page.on("pageerror", e => page.hatalar.push(e.message)); page.on("dialog", d => d.accept());
  await page.addInitScript(() => { document.addEventListener("DOMContentLoaded", () => document.head.appendChild(Object.assign(document.createElement("style"), { textContent: "#hof-license-bar,.hof-license-notice{display:none!important}" }))); });
  return page;
}
export async function gir(page, base, u, p, yol = "/") {
  await page.goto(`${base}${yol}`); await page.waitForSelector("#hof-auth input[name=username]");
  await page.fill("#hof-auth input[name=username]", u); await page.fill("#hof-auth input[name=password]", p);
  await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]);
}
export const cek = (page, ad) => page.screenshot({ path: path.join(SHOT, `${ad}.png`) });
export const yazi = (page, s) => page.$eval(s, n => n.textContent.replace(/\s+/g, " ").trim()).catch(() => null);
export const api = (page, url, method = "GET", body) => page.evaluate(async ([u, m, b]) => { const r = await fetch(u, { method: m, headers: b ? { "content-type": "application/json" } : {}, body: b ? JSON.stringify(b) : undefined }); const t = await r.text(); let d; try { d = JSON.parse(t); } catch { d = t.slice(0, 200); } return { s: r.status, d: d?.ok ? d.data : d }; }, [url, method, body]);
