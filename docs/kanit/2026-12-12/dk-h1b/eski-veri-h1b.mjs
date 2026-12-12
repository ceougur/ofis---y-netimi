// DAR KONTROL H1b — NE ARA (c): v2.5.2'nin GERÇEK koduyla (t253-taban) ekrandan kurulan planlar yeni kodla (t253-h1b) Gerçekleştir.
// FAZ=1 DEPO=<v252 kopyası> VERI=<klasör>: ekrandan aylık Diğer Gider planı (Gelir → Gider; o sürümün 653 hatası), aylık Diğer Gelir planı (varsayılan 649),
//   açıklamasında HTML özel karakterleri olan Diğer Gider planı.
// FAZ=2 DEPO=<yeni> VERI=<kopya klasör>: her planda Gerçekleştir penceresinin satırı, defter, sonraki dönemin planı (yük).
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright";

const ROOT = path.resolve(process.env.DEPO);
const DATA = path.resolve(process.env.VERI);
const FAZ = process.env.FAZ;
const SHOTS = process.env.EKRAN ? path.resolve(process.env.EKRAN) : "";
const { createApp } = await import(pathToFileURL(path.join(ROOT, "server", "app.mjs")).href);
const { createClient, installPageClock } = await import(pathToFileURL(path.join(ROOT, "test", "helpers.mjs")).href);
const PASS = "Prova-Admin-2026!";
const NOW = FAZ === "1" ? "2026-03-18T12:00:00+03:00" : "2026-03-20T12:00:00+03:00";
const app = createApp({ dataDir: path.join(DATA, "data"), backupDir: path.join(DATA, "backups"), logLevel: "warn", scheduleBackups: false, now: NOW, env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0", HUKUK_LICENSE_URL: "http://127.0.0.1:9" }, license: { enforce: false, machineId: "a1b2c3d4e5f60718293a4b5c6d7e8f46" }, startLicenseTimers: false });
const { port } = await app.listen(0, "127.0.0.1");
const BASE = `http://127.0.0.1:${port}`;
const unwrap = r => (r.data && typeof r.data === "object" && "ok" in r.data ? (r.data.ok ? r.data.data : r.data) : r.data);
const api = createClient(BASE);
await api.login("admin", PASS);
const must = async (label, promise) => {
  const res = await promise;
  if (res.status !== 200) throw new Error(`${label}: ${res.status} ${JSON.stringify(res.data).slice(0, 300)}`);
  return unwrap(res);
};
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const q = (sql, ...args) => {
  const handle = new DatabaseSync(app.config.dbPath, { readOnly: true });
  try {
    return handle.prepare(sql).all(...args).map(r => ({ ...r }));
  } finally {
    handle.close();
  }
};
const plans = () => q("SELECT id, kind, status, planned_date AS d, description, payload_json AS p FROM bank_plans ORDER BY created_at").map(r => ({ ...r, gl: JSON.parse(r.p || "{}").gl ?? "—" }));
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1360, height: 900 }, locale: "tr-TR" });
await context.addInitScript(() => document.addEventListener("DOMContentLoaded", () => document.head.appendChild(Object.assign(document.createElement("style"), { textContent: "#hof-license-bar,.hof-license-notice{display:none!important}" }))));
const page = await context.newPage();
page.setDefaultTimeout(15000);
const errors = [];
page.on("pageerror", error => errors.push(error.message));
await installPageClock(page, app.config.now);
await page.goto(`${BASE}/`);
await page.fill("#hof-auth input[name=username]", "admin");
await page.fill("#hof-auth input[name=password]", PASS);
await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]);
await page.waitForSelector("#hof-sidecard", { timeout: 60000 });
const bankWin = ".hof-bank-modal";
const F = "form.hof-bank-voucher";
const modal = ".hof-modal-backdrop.is-visible";
const top = `${modal}:nth-last-child(1 of ${modal})`;
const openBank = async () => {
  if (!(await page.$(bankWin))) {
    await page.click('#hof-sidecard [data-action="bank"]');
    await page.waitForSelector(`${bankWin} .hof-bank-tabs`);
  }
  await page.click(`${bankWin} .hof-bank-tabs [data-tab="movements"]`);
  await page.waitForSelector(`${bankWin} [data-act="v-other"]`);
};
const planUi = async ({ types, account, description, amount }) => {
  await openBank();
  await page.click(`${bankWin} [data-act="plan-new"]`);
  await page.waitForSelector(`${F} [name="type"]`);
  await sleep(300);
  for (const t of types) await page.selectOption(`${F} [name="type"]`, t);
  await page.selectOption(`${F} [name="accountId"]`, account);
  await page.selectOption(`${F} [name="repeat"]`, "monthly");
  await page.fill(`${F} [name="plannedDate"]`, "2026-03-19");
  await page.fill(`${F} [name="amount"]`, amount);
  await page.fill(`${F} [name="description"]`, description);
  await page.click(`${F} button[type="submit"]`);
  await page.waitForSelector(F, { state: "detached", timeout: 10000 });
  await sleep(400);
};
try {
  if (FAZ === "1") {
    await must("kurulum geç", api.post("/api/workspace/bank/setup/dismiss", {}));
    const acc = await must("hesap", api.post("/api/workspace/bank/accounts", { bankName: "Ziraat Bankası", name: "Ana TL Hesabı", kind: "demand", opening: { date: "2026-03-01", amount: "100.000", confirmed: true } }));
    await planUi({ types: ["other_in", "other_out"], account: acc.id, description: "Eski plan kira", amount: "2.500" });
    await planUi({ types: ["other_in"], account: acc.id, description: "Eski plan gelir", amount: "1.200" });
    await planUi({ types: ["other_out"], account: acc.id, description: `Eski <b>"özel"</b> & 'kira'`, amount: "1.300" });
    console.log(`FAZ1 v2.5.2 (${ROOT}) planları:\n${plans().map(p => `${p.kind} ${p.status} ${p.d} gl=${p.gl} ${p.description}`).join("\n")}`);
  } else {
    const before = plans();
    console.log(`yeni kodla açılmadan önce planlar:\n${before.map(p => `${p.kind} ${p.status} ${p.d} gl=${p.gl} ${p.description}`).join("\n")}`);
    for (const plan of before) {
      await openBank();
      const on = await page.$eval(`${bankWin} [data-act="mv-planned"]`, node => node.getAttribute("aria-pressed") === "true").catch(() => false);
      if (!on) await page.click(`${bankWin} [data-act="mv-planned"]`);
      await page.waitForSelector(`${bankWin} [data-act="plan-run"][data-plan="${plan.id}"]`, { timeout: 10000 });
      await page.click(`${bankWin} [data-act="plan-run"][data-plan="${plan.id}"]`);
      await page.waitForSelector(`${top} form [name="date"]`);
      await sleep(300);
      const info = await page.$eval(top, node => ({ line: node.querySelector("[data-plan-gl]")?.textContent.trim() || "", intro: node.querySelector(".hof-modal-text")?.textContent.trim() || "", desc: node.querySelector('[name="description"]')?.value || "", bold: node.querySelectorAll(".hof-modal-text b").length }));
      if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `eski-veri-${plan.kind}-${plan.gl}.png`) });
      await page.click(`${top} form button[type="submit"]`);
      await sleep(1500);
      const rows = q("SELECT e.no, e.date, l.role, l.gl, l.side, l.try_minor AS m FROM fin_events e JOIN bank_lines l ON l.event_id = e.id WHERE e.description = ? AND l.role IN ('income','expense')", plan.description).map(r => `${r.no} ${r.date} ${r.role} ${r.gl} ${r.side} ${r.m}`);
      const next = plans().find(p => p.id === plan.id);
      const ok = info.line.startsWith(`Hesap: ${plan.gl} · `) && rows.length === 1 && rows[0].includes(` ${plan.gl} `) && next.gl === plan.gl && next.d === "2026-04-19";
      console.log(`${ok ? "✓" : "✗"} ${plan.description} (yük gl=${plan.gl}): satır "${info.line}"; açıklama alanı "${info.desc}"; giriş metninde <b> düğümü ${info.bold}; defter ${rows.join(" ; ")}; sonraki ${next.status} ${next.d} gl=${next.gl}`);
    }
    console.log(`sayfa hatası: ${errors.join(" | ") || "yok"}`);
  }
} catch (error) {
  console.log(`✗ beklenmeyen: ${error.stack || error.message}`);
} finally {
  await browser.close();
  await app.close();
}
