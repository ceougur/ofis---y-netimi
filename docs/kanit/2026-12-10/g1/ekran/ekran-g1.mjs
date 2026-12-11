// G1 EKRAN GÖRÜNTÜLERİ (taban ↔ sen; ana oturumun D4a TUR 13 yürüyüşünden — docs/kanit/2026-12-05/ana-a13/yuruyus/yuruyus-a13.mjs — uyarlandı): G1 dosyasında (programın GERÇEK
// v2.4.9 → v2.5.1 koduyla üretilmiş fikstür) Cari Mizanı (30.06 / 30.11 / 31.12; ekran + PDF + Excel), Hesap Planı Mizanı 30.06 (120 satırı), Cari Ekstre (01.01–30.11; ekran + PDF + Excel),
// cari kartı. Sahte saat 05.12.2026 10:00 (+03), tr-TR, 1440 px. Sayılar ekrandan / dosyadan okunur (sonuc.json); PDF metni pdftotext, Excel hücreleri python ile (ekran-oku.py).
// Kullanım: TZ=… node ekran-g1.mjs <kod kökü> <fikstür .sqlite.gz> <çıktı klasörü>
import fs from "node:fs";
import path from "node:path";
import { gunzipSync } from "node:zlib";
import { pathToFileURL } from "node:url";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const [root, fixture, out] = process.argv.slice(2);
const PASS = "Test-Admin-2026!";
const NAME = "Haziran Öğrencisi";
const imp = rel => import(pathToFileURL(path.join(root, rel)).href);
const { createApp } = await imp("server/app.mjs");
const { chromium } = await import(pathToFileURL(path.join(root, "node_modules", "playwright", "index.mjs")).href);
fs.mkdirSync(out, { recursive: true });
const dir = fs.mkdtempSync(path.join(process.env.TMPDIR || "/root/destek-ortam/g1/tmp", "ekran-g1-"));
fs.mkdirSync(path.join(dir, "data"), { recursive: true });
fs.writeFileSync(path.join(dir, "data", "destekofis.sqlite"), gunzipSync(fs.readFileSync(fixture)));
const app = createApp({
  dataDir: path.join(dir, "data"), backupDir: path.join(dir, "backups"), logLevel: "silent", scheduleBackups: false,
  env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0" }, license: { enforce: false, machineId: "0123456789abcdef0123456789abcdef" },
  startLicenseTimers: false, integrityScan: false, analysisWorker: false, now: "2026-12-05T10:00:00+03:00",
});
const { port } = await app.listen(0, "127.0.0.1");
await app.context?.ledger?.snapshots?.runPending?.();
const BASE = `http://127.0.0.1:${port}`;
const store = app.store;
const browser = await chromium.launch({ env: { ...process.env, LANG: "tr_TR.UTF-8" } });
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: "tr-TR", deviceScaleFactor: 1 });
await context.addInitScript(() => document.addEventListener("DOMContentLoaded", () => document.head.appendChild(Object.assign(document.createElement("style"), { textContent: "#hof-license-bar,.hof-license-notice{display:none!important}" }))));
await context.clock.setFixedTime(new Date("2026-12-05T07:00:00.000Z"));
const page = await context.newPage();
page.setDefaultTimeout(60000);
const errors = [];
page.on("pageerror", e => errors.push(String(e.message)));
const MODAL = ".hof-modal-backdrop.is-visible";
const TOP = `${MODAL}:nth-last-child(1 of ${MODAL})`;
const pause = ms => page.waitForTimeout(ms);
const res = { kok: root, fikstur: path.basename(fixture), tz: process.env.TZ, adimlar: [], errors };
let n = 0;
const shot = async name => { n += 1; const f = `${String(n).padStart(2, "0")}-${name}.png`; await page.screenshot({ path: path.join(out, f) }).catch(() => null); return f; };
const topText = (max = 2500) => page.evaluate(([sel, m]) => (document.querySelector(sel)?.innerText || "").replace(/\n{2,}/g, "\n").slice(0, m), [TOP, max]);
const closeAll = async () => { for (let i = 0; i < 8 && (await page.$(MODAL)); i += 1) { await page.keyboard.press("Escape"); await pause(400); const dis = await page.$(`${TOP} [data-answer="discard"], ${TOP} [data-answer="no"]`); if (dis) await dis.click().catch(() => null); } };
const adim = async (ad, fn) => {
  try { const r = await fn(); res.adimlar.push({ ad, ok: true, ...r }); console.log(`✓ ${ad}`); }
  catch (e) { const f = await shot(`${ad}-hata`); res.adimlar.push({ ad, ok: false, hata: String(e.message).slice(0, 400), goruntu: f }); console.log(`✗ ${ad}: ${String(e.message).slice(0, 200)}`); }
  await closeAll();
};
const rcSettle = async () => { await page.waitForFunction(sel => document.querySelector(`${sel} [data-rc-main]`)?.getAttribute("aria-busy") === "false", `${TOP} .hof-rc`, { timeout: 120000 }); await pause(700); };
const rcTable = () => page.evaluate(sel => { const box = document.querySelector(`${sel} .hof-rc-table table`); if (!box) return null; const cells = tr => [...tr.children].map(td => td.textContent.replace(/\s+/g, " ").trim()); return { heads: [...box.querySelectorAll("thead th")].map(th => th.textContent.trim()), rows: [...box.querySelectorAll("tbody tr")].map(cells), foot: [...box.querySelectorAll("tfoot tr")].map(cells) }; }, TOP);
const donem = () => page.evaluate(sel => document.querySelector(`${sel} .hof-rc`)?.innerText.match(/\d{2}\.\d{2}\.\d{4} – \d{2}\.\d{2}\.\d{4}/)?.[0] || "", TOP);
// Oturumdaki çerezle PDF / Excel indirir (ekranın düğmesinin çağırdığı uç), dosyaya yazar.
const save = async (url, file) => {
  const r = await page.request.get(`${BASE}${url}`);
  fs.writeFileSync(path.join(out, file), await r.body());
  return { dosya: file, durum: r.status(), tur: r.headers()["content-type"] || "" };
};
try {
  await page.goto(`${BASE}/`);
  await page.fill("#hof-auth input[name=username]", "admin");
  await page.fill("#hof-auth input[name=password]", PASS);
  await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]);
  await page.waitForSelector("#hof-sidecard", { timeout: 120000 });
  await pause(2500);
  await closeAll();
  const acc = store.get("SELECT id, name FROM accounts WHERE name = ? AND deleted_at IS NULL", NAME);
  res.cari = acc;
  for (const to of ["2026-06-30", "2026-11-30", "2026-12-31"]) {
    await adim(`cari-mizani-${to}`, async () => {
      await page.evaluate(t => window.HOF.reportCenter.open("mizan", { params: { from: "2026-01-01", to: t } }), to);
      await rcSettle();
      const t = await rcTable();
      const q = `from=2026-01-01&to=${to}`;
      return {
        goruntu: await shot(`cari-mizani-${to}`), donem: await donem(), basliklar: t?.heads, satir: (t?.rows || []).filter(r => r.some(c => c.includes(NAME))), toplam: t?.foot,
        pdf: await save(`/api/workspace/report-center/mizan/pdf?${q}`, `cari-mizani-${to}.pdf`), excel: await save(`/api/workspace/report-center/mizan/xlsx?${q}`, `cari-mizani-${to}.xlsx`),
      };
    });
  }
  await adim("hesap-mizani-2026-06-30", async () => {
    await page.evaluate(() => window.HOF.reportCenter.open("hesap-mizani", { params: { from: "2026-01-01", to: "2026-06-30" } }));
    await rcSettle();
    const t = await rcTable();
    return { goruntu: await shot("hesap-mizani-2026-06-30"), donem: await donem(), basliklar: t?.heads, satir120: (t?.rows || []).filter(r => r[0] === "120" || /^120\b/.test(r[0] || "")) };
  });
  await adim("cari-ekstre-kilitli-donem", async () => {
    await page.evaluate(a => window.HOF.reportCenter.open("cari-ekstre", { account: a, params: { from: "2026-01-01", to: "2026-11-30" } }), acc);
    await rcSettle();
    const t = await rcTable();
    const q = `from=2026-01-01&to=2026-11-30&account=${encodeURIComponent(acc.id)}`;
    return {
      goruntu: await shot("cari-ekstre-kilitli-donem"), donem: await donem(), basliklar: t?.heads, satirlar: t?.rows, toplam: t?.foot,
      pdf: await save(`/api/workspace/report-center/cari-ekstre/pdf?${q}`, "cari-ekstre-kilitli-donem.pdf"), excel: await save(`/api/workspace/report-center/cari-ekstre/xlsx?${q}`, "cari-ekstre-kilitli-donem.xlsx"),
    };
  });
  await adim("cari-karti", async () => {
    await page.evaluate(id => window.HOF.accounts.open(id), acc.id);
    await page.waitForSelector(`${TOP} [data-act="edit"]`, { timeout: 120000 });
    await pause(1200);
    return { goruntu: await shot("cari-karti"), metin: await topText(2500) };
  });
} catch (e) {
  res.hata = String(e.stack || e.message).slice(0, 800);
  await shot("genel-hata");
} finally {
  fs.writeFileSync(path.join(out, "sonuc.json"), JSON.stringify(res, null, 1));
  await browser.close().catch(() => null);
  await app.close?.().catch?.(() => null);
  fs.rmSync(dir, { recursive: true, force: true });
  console.log(`pageerror ${errors.length}`);
  process.exit(0);
}
