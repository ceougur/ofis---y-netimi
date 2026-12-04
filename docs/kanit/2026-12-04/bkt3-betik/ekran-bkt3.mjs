// BKT-3 ekran görüntüleri (önce / sonra): ROOT=<kod kökü> OUT=<klasör> node ekran-bkt3.mjs
// BKT-2 örneği (A Grubu: Excel Veli 1.200 / 4, Önceden Ödenen 300 + karttan 200 nakit; Nakit Naci 100 bugün; Grupsuz Açılış Ayşe yalnız açılış 150), gerçek bugün.
// Cari Listesi (Bugün) kartı + Tahsilat sütunu, 'Bu Dönemde Ödeme Yapanlar' işaretli, Grup Özeti işaretsiz / işaretli — masaüstü + 390 px. Sayılar ekrandan okunur
// ve veri tabanıyla yazılır; ders 57: Tahsilat kartının hesaplanmış stili komşu kartla karşılaştırılır.
import fs, { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { createRequire } from "node:module";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const ROOT = path.resolve(process.env.ROOT);
const OUT = path.resolve(process.env.OUT);
const W = "/home/user/ofis---y-netimi/.claude/worktrees/agent-a4ad9071ed93bd098";
const { chromium } = createRequire(path.join(W, "package.json"))("playwright");
const imp = rel => import(pathToFileURL(path.join(ROOT, rel)).href);
const { createApp } = await imp("server/app.mjs");
const { buildXlsx } = await imp("server/lib/xlsx-write.mjs");
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
const PASS = "Prova-Admin-2026!";
const root = mkdtempSync(path.join(tmpdir(), "destekofis-bkt3-ekran-"));
const pad = n => String(n).padStart(2, "0");
const d = new Date();
const TODAY = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const startXlsx = path.join(root, "baslangic.xlsx");
writeFileSync(startXlsx, buildXlsx([{ name: "Kayıtlar", columns: ["Ad Soyad", "Telefon"], rows: [{ "Ad Soyad": "Örnek Kişi", Telefon: "0532 000 00 09" }] }], { title: "Kayıtlar" }));
const app = createApp({ dataDir: path.join(root, "data"), backupDir: path.join(root, "backups"), logLevel: "warn", scheduleBackups: false, env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0" }, license: { enforce: false, machineId: "0123456789abcdef0123456789abcdef" }, startLicenseTimers: false });
const { port } = await app.listen(0, "127.0.0.1");
const BASE = `http://127.0.0.1:${port}`;
const browser = await chromium.launch();
const MODAL = ".hof-modal-backdrop.is-visible";
const ACC = `${MODAL} [data-accounts]`;
const out = [];
const log = line => {
  out.push(line);
  console.log(line);
};
const one = (sql, ...args) => app.store.get(sql, ...args);

async function session(viewport) {
  const context = await browser.newContext({ viewport, locale: "tr-TR", deviceScaleFactor: 1 });
  await context.addInitScript(() => {
    document.addEventListener("DOMContentLoaded", () => document.head.appendChild(Object.assign(document.createElement("style"), { textContent: "#hof-license-bar,.hof-license-notice{display:none!important}" })));
  });
  const page = await context.newPage();
  page.setDefaultTimeout(20000);
  await page.goto(`${BASE}/`);
  await page.fill("#hof-auth input[name=username]", "admin");
  await page.fill("#hof-auth input[name=password]", PASS);
  await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]);
  return { context, page };
}
const apiOf = page => (method, url, body) =>
  page.evaluate(
    async ([method, url, body]) => {
      const res = await fetch(url, { method, headers: { "content-type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
      const json = await res.json().catch(() => null);
      return { status: res.status, data: json && "ok" in json ? json.data ?? json : json };
    },
    [method, url, body],
  );
const must = async (label, promise) => {
  const res = await promise;
  if (res.status !== 200) throw new Error(`${label}: ${res.status} ${JSON.stringify(res.data).slice(0, 300)}`);
  return res.data;
};

let code = 0;
try {
  const { context, page } = await session({ width: 1440, height: 1000 });
  await page.waitForSelector("#hof-start .hof-drop");
  await (await page.$("#hof-start .hof-drop input[type=file]")).setInputFiles(startXlsx);
  await page.waitForSelector(`${MODAL} .hof-mapping`, { timeout: 30000 });
  await Promise.all([page.waitForEvent("load", { timeout: 30000 }), page.click(`${MODAL} [data-mode="replace"]`)]);
  await page.waitForSelector(".hof-analysis-result:not([hidden])", { timeout: 20000 });
  await page.click(".hof-analysis-result [data-apply], .hof-analysis-result [data-done]").catch(() => page.keyboard.press("Escape"));
  await page.goto(`${BASE}/`, { waitUntil: "load" });
  await page.waitForSelector(".dynamic-table tbody tr", { timeout: 20000 });
  const api = apiOf(page);
  await must("banka kurulumu geç", api("POST", "/api/workspace/bank/setup/dismiss", {}));
  const group = async (name, parentId = "") => (await must(`grup ${name}`, api("POST", "/api/workspace/plans/groups", { name, ...(parentId ? { parentId } : {}) }))).id;
  const excel = async (name, phone, total, count, paid) => {
    const matrix = [["Ad Soyad", "Telefon", "Toplam Tutar", "Taksit Sayısı", "İlk Vade", "Ödenen"], [name, phone, total, count, "05.11.2027", paid]];
    const preview = await must(`önizleme ${name}`, api("POST", "/api/workspace/plans/import/preview", { matrix }));
    await must(`içe aktarım ${name}`, api("POST", "/api/workspace/plans/import", { matrix, headerAt: preview.headerAt, roles: preview.roles, fileName: "taksit.xlsx" }));
    return one("SELECT id, phone, name FROM accounts WHERE phone = ? AND deleted_at IS NULL", phone);
  };
  const A = await group("A Grubu");
  const A1 = await group("1. Sınıf", A);
  const veli = await excel("Excel Veli", "0533 777 30 01", "1.200", "4", "300");
  await must("Veli grup", api("PUT", `/api/workspace/accounts/${veli.id}`, { name: veli.name, type: "customer", registeredOn: TODAY, phone: veli.phone, groupId: A, subgroupId: A1 }));
  const planId = one("SELECT id FROM plans WHERE account_id = ? AND deleted_at IS NULL", veli.id).id;
  await must("kart 200", api("POST", `/api/workspace/plans/${planId}/entries`, { kind: "in", amount: "200", method: "cash", date: TODAY, cashForce: true, similarOk: true }));
  const naci = await must("Naci", api("POST", "/api/workspace/accounts", { name: "Nakit Naci", type: "customer", registeredOn: TODAY, phone: "0532 777 40 99", groupId: A }));
  await must("Naci 100", api("POST", `/api/workspace/accounts/${naci.id}/entries`, { kind: "in", amount: "100", method: "cash", date: TODAY, cashForce: true, similarOk: true }));
  await excel("Açılış Ayşe", "0533 777 30 02", "600", "3", "150");
  const db = one("SELECT (SELECT COALESCE(SUM(amount),0) FROM plan_entries WHERE kind='in' AND opening=1 AND date=?) AS opening, (SELECT COALESCE(SUM(amount),0) FROM plan_entries WHERE kind='in' AND opening=0 AND date=?) AS plan, (SELECT COALESCE(SUM(amount),0) FROM account_entries WHERE kind='in' AND date=?) AS acc", TODAY, TODAY, TODAY);
  log(`VERİ TABANI (bugün ${TODAY}): Excel açılışı ${db.opening}, karttan tahsilat ${db.plan}, cari tahsilatı ${db.acc}`);

  const readScreen = async () =>
    page.evaluate(sel => {
      const root = document.querySelector(sel);
      const kpi = root?.querySelector("[data-collected-kpi]");
      const rows = [...(root?.querySelectorAll("table tbody tr") || [])].map(tr => tr.innerText.replace(/\s+/g, " ").trim()).filter(Boolean);
      const foot = [...(root?.querySelectorAll("table tfoot tr") || [])].map(tr => tr.innerText.replace(/\s+/g, " ").trim());
      return { kpi: kpi ? kpi.innerText.replace(/\s+/g, " ").trim() : "(kart yok)", tip: kpi?.getAttribute("title") || "", rows, foot };
    }, ACC);
  const style = async () =>
    page.evaluate(sel => {
      const kpi = document.querySelector(`${sel} [data-collected-kpi]`);
      const sib = kpi?.parentElement ? [...kpi.parentElement.children].find(node => node !== kpi) : null;
      const pick = node => {
        if (!node) return null;
        const s = getComputedStyle(node.querySelector("strong") || node);
        const b = node.getBoundingClientRect();
        return { font: s.fontFamily.split(",")[0], size: s.fontSize, weight: s.fontWeight, height: Math.round(b.height), border: getComputedStyle(node).borderTopWidth };
      };
      return { kart: pick(kpi), komsu: pick(sib) };
    }, ACC);
  const shoot = async (p, name) => {
    await p.waitForTimeout(600);
    await p.screenshot({ path: path.join(OUT, `${name}.png`) });
  };

  await page.click('#hof-sidecard [data-action="accounts"]');
  await page.waitForSelector(`${ACC} select[data-period]`);
  await page.selectOption(`${ACC} select[data-period]`, "today");
  await page.waitForSelector(`${ACC} [data-collected-kpi]`);
  await page.waitForTimeout(800);
  let s = await readScreen();
  log(`LİSTE (Bugün) kart: ${s.kpi} | ipucu: ${s.tip}`);
  for (const row of s.rows.filter(r => /Veli|Naci|Ayşe/.test(r))) log(`  satır: ${row.slice(0, 220)}`);
  for (const row of s.foot) log(`  alt: ${row.slice(0, 220)}`);
  log(`DERS 57 (Liste): ${JSON.stringify(await style())}`);
  await shoot(page, "01-liste-bugun-masaustu");
  await page.click(`${ACC} input[data-paid]`);
  await page.waitForTimeout(1200);
  s = await readScreen();
  log(`LİSTE (Bugün · Bu Dönemde Ödeme Yapanlar) kart: ${s.kpi}; satır sayısı ${s.rows.length}: ${s.rows.map(r => r.split(" ").slice(0, 3).join(" ")).join(" | ").slice(0, 300)}`);
  await shoot(page, "02-liste-odeme-yapanlar-masaustu");
  await page.click(`${ACC} input[data-paid]`);
  await page.waitForTimeout(800);
  await page.click(`${ACC} [data-display="groups"]`);
  await page.waitForSelector(`${ACC} table[data-groups]`);
  await page.waitForTimeout(800);
  s = await readScreen();
  log(`GRUP ÖZETİ (Bugün, işaretsiz) kart: ${s.kpi}`);
  for (const row of [...s.rows, ...s.foot]) log(`  ${row.slice(0, 200)}`);
  log(`DERS 57 (Grup Özeti): ${JSON.stringify(await style())}`);
  await shoot(page, "03-grup-ozeti-isaretsiz-masaustu");
  const paidBox = await page.$(`${ACC} input[data-paid]`);
  if (paidBox) {
    await page.click(`${ACC} input[data-paid]`);
    await page.waitForTimeout(1200);
    s = await readScreen();
    log(`GRUP ÖZETİ (Bugün, işaretli) kart: ${s.kpi}`);
    for (const row of [...s.rows, ...s.foot]) log(`  ${row.slice(0, 200)}`);
    await shoot(page, "04-grup-ozeti-isaretli-masaustu");
    await page.click(`${ACC} input[data-paid]`);
    await page.waitForTimeout(800);
  } else log("GRUP ÖZETİ: 'Bu Dönemde Ödeme Yapanlar' kutusu bu görünümde yok");

  // 390 px
  const m = await session({ width: 390, height: 844 });
  await m.page.waitForSelector("#hof-sidecard [data-action=\"accounts\"]", { state: "attached" });
  await m.page.evaluate(() => document.querySelector('#hof-sidecard [data-action="accounts"]').click());
  await m.page.waitForSelector(`${ACC} select[data-period]`);
  await m.page.selectOption(`${ACC} select[data-period]`, "today");
  await m.page.waitForSelector(`${ACC} [data-collected-kpi]`);
  const mk = await m.page.$eval(`${ACC} [data-collected-kpi]`, node => node.innerText.replace(/\s+/g, " ").trim());
  const overflow = await m.page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  log(`390 px LİSTE kart: ${mk}; yatay taşma ${overflow} px`);
  await shoot(m.page, "05-liste-bugun-390");
  await m.page.click(`${ACC} [data-display="groups"]`);
  await m.page.waitForSelector(`${ACC} table[data-groups]`);
  const gk = await m.page.$eval(`${ACC} [data-collected-kpi]`, node => node.innerText.replace(/\s+/g, " ").trim());
  log(`390 px GRUP ÖZETİ kart: ${gk}`);
  await shoot(m.page, "06-grup-ozeti-390");
  await m.context.close();
  await context.close();
} catch (error) {
  code = 1;
  log(`HATA ${error.stack}`);
} finally {
  await browser.close();
  await app.close?.();
  rmSync(root, { recursive: true, force: true });
  fs.writeFileSync(path.join(OUT, "ekran-sayilari.txt"), `${out.join("\n")}\n`);
  process.exit(code);
}
