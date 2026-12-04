// ANA OTURUM — D4a TUR 2+3+4+5 EKRAN YÜRÜYÜŞÜ (anayasa 'kalite çıtası', şikâyet 1; BM-D4A5-1 (6): TUR 5 §21'in yürünmeyen ekranları DAHİL; DEVİR NEDEN DURDU: ileti cümleleri OKUNUR).
// Devirli 100 bin verinin KOPYASI, sahte saat 10.01.2027 12:00 (+03), tr-TR. Ekranlar kullanıcı gibi açılır; sayılar ekrandan okunur ve API / veri tabanıyla karşılaştırılır.
// Kullanım: OLCUM_PAROLA=… TZ=Europe/Istanbul node yuruyus-d4a2345.mjs <kod kökü> <veri kopyası (içinde data/)> <çıktı klasörü>
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const [root, dir, out] = process.argv.slice(2);
const PASS = process.env.OLCUM_PAROLA;
const imp = rel => import(pathToFileURL(path.join(root, rel)).href);
const { createApp } = await imp("server/app.mjs");
const { chromium } = await import(pathToFileURL(path.join(root, "node_modules", "playwright", "index.mjs")).href);
fs.mkdirSync(out, { recursive: true });
const app = createApp({
  dataDir: path.join(dir, "data"), backupDir: path.join(dir, "backups"), logLevel: "silent", scheduleBackups: false,
  env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0" }, license: { enforce: false, machineId: "0123456789abcdef0123456789abcdef" },
  startLicenseTimers: false, integrityScan: false, analysisWorker: false, now: "2027-01-10T12:00:00+03:00", moneyStrict: false,
});
const { port } = await app.listen(0, "127.0.0.1");
const BASE = `http://127.0.0.1:${port}`;
const store = app.store;
const browser = await chromium.launch({ env: { ...process.env, LANG: "tr_TR.UTF-8" } });
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: "tr-TR", deviceScaleFactor: 1 });
await context.addInitScript(() => document.addEventListener("DOMContentLoaded", () => document.head.appendChild(Object.assign(document.createElement("style"), { textContent: "#hof-license-bar,.hof-license-notice{display:none!important}" }))));
await context.clock.setFixedTime(new Date("2027-01-10T09:00:00.000Z")); // ikinci koşu (04.12): ilk koşuda tarayıcı gerçek tarihteydi → rapor "Bu Yıl" 2026 açıldı
const page = await context.newPage();
page.setDefaultTimeout(60000);
const errors = [];
page.on("pageerror", e => errors.push(String(e.message)));
const MODAL = ".hof-modal-backdrop.is-visible";
const TOP = `${MODAL}:nth-last-child(1 of ${MODAL})`;
const pause = ms => page.waitForTimeout(ms);
const res = { adimlar: [], errors };
let n = 0;
const shot = async name => { n += 1; const f = `${String(n).padStart(2, "0")}-${name}.png`; await page.screenshot({ path: path.join(out, f) }).catch(() => null); return f; };
const topText = (max = 2500) => page.evaluate(([sel, m]) => (document.querySelector(sel)?.innerText || "").replace(/\n{2,}/g, "\n").slice(0, m), [TOP, max]);
const closeAll = async () => { for (let i = 0; i < 8 && (await page.$(MODAL)); i += 1) { await page.keyboard.press("Escape"); await pause(400); const dis = await page.$(`${TOP} [data-answer="discard"], ${TOP} [data-answer="no"]`); if (dis) await dis.click().catch(() => null); } };
const api = (url, opt) => page.evaluate(([u, o]) => window.HOF.api(u, o).catch(e => ({ hata: e.message, status: e.status, data: e.data })), [url, opt || {}]);
const adim = async (ad, fn) => {
  const t0 = Date.now();
  try { const r = await fn(); res.adimlar.push({ ad, ok: true, ms: Date.now() - t0, ...r }); console.log(`✓ ${ad}`); }
  catch (e) { const f = await shot(`${ad}-hata`); res.adimlar.push({ ad, ok: false, hata: String(e.message).slice(0, 400), goruntu: f }); console.log(`✗ ${ad}: ${String(e.message).slice(0, 200)}`); }
  await closeAll();
};
const rcSettle = async () => { await page.waitForFunction(sel => document.querySelector(`${sel} [data-rc-main]`)?.getAttribute("aria-busy") === "false", `${TOP} .hof-rc`, { timeout: 120000 }); await pause(500); };
const rcTable = () => page.evaluate(sel => { const box = document.querySelector(`${sel} .hof-rc-table table`); if (!box) return null; const cells = tr => [...tr.children].map(td => td.textContent.replace(/\s+/g, " ").trim()); return { heads: [...box.querySelectorAll("thead th")].map(th => th.textContent.trim()), rows: [...box.querySelectorAll("tbody tr")].map(cells), foot: [...box.querySelectorAll("tfoot tr")].map(cells) }; }, `${TOP} .hof-rc`);
try {
  await page.goto(`${BASE}/`);
  await page.fill("#hof-auth input[name=username]", "admin");
  await page.fill("#hof-auth input[name=password]", PASS);
  await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]);
  await page.waitForSelector("#hof-sidecard", { timeout: 120000 });
  await pause(2500);
  await adim("anlik-durum", async () => ({ goruntu: await shot("anlik-durum"), metin: (await page.evaluate(() => document.querySelector("main, #hof-main, body")?.innerText || "")).slice(0, 1200) }));

  // Devirli cari: devirle gelen cari satırı (devir_run dolu) + devir kartı (taksit) olan, müşteri türü.
  const devirCari = store.get("SELECT a.id, a.name, a.type FROM accounts a WHERE a.deleted_at IS NULL AND a.type = 'customer' AND EXISTS (SELECT 1 FROM account_entries e WHERE e.account_id = a.id AND e.devir_run <> '') LIMIT 1")
    || store.get("SELECT a.id, a.name, a.type FROM accounts a WHERE a.deleted_at IS NULL AND EXISTS (SELECT 1 FROM account_entries e WHERE e.account_id = a.id AND e.devir_run <> '') LIMIT 1");
  res.devirCari = devirCari;
  await adim("cari-listesi", async () => {
    await page.evaluate(() => window.HOF.accounts.open());
    await page.waitForSelector(`${TOP} tr[data-account]`, { timeout: 120000 });
    await pause(800);
    return { goruntu: await shot("cari-listesi"), metin: await topText(1500) };
  });
  await adim("devirli-cari-karti", async () => {
    const apiCari = await api(`/api/workspace/accounts/${devirCari.id}`);
    await page.evaluate(id => window.HOF.accounts.open(id), devirCari.id);
    await page.waitForSelector(`${TOP} [data-act="edit"]`, { timeout: 120000 });
    await pause(800);
    const a = apiCari?.account || apiCari;
    return { goruntu: await shot("devirli-cari-karti"), metin: await topText(2500), apiBakiye: a?.balance ?? a?.totals ?? null };
  });
  await adim("tur-degistir-iletisi", async () => {
    await page.evaluate(id => window.HOF.accounts.open(id), devirCari.id);
    await page.waitForSelector(`${TOP} [data-act="edit"]`, { timeout: 120000 });
    await page.click(`${TOP} [data-act="edit"]`);
    await page.waitForSelector(`${TOP} select[name="type"]`, { timeout: 30000 });
    await page.selectOption(`${TOP} select[name="type"]`, "supplier");
    await pause(300);
    await page.click(`${TOP} button[type="submit"]`);
    await pause(2500);
    const ekranIleti = await page.evaluate(sel => [...document.querySelectorAll(`${sel} *`)].filter(x => x.children.length === 0 && /değiştirilemez|Değiştirilemez/.test(x.textContent || "")).map(x => x.textContent.trim()).slice(0, 4), TOP);
    const turSonra = store.get("SELECT type FROM accounts WHERE id = ?", devirCari.id)?.type;
    return { goruntu: await shot("tur-degistir-iletisi"), ekranIleti, turSonra };
  });
  await adim("kilit-ac-api", async () => {
    const once = await api("/api/workspace/ledger/lock");
    const r = await api("/api/admin/period-lock", { method: "PUT", body: { lockedUntil: "" } });
    const sonra = await api("/api/workspace/ledger/lock");
    return { onceKilit: once?.lockedUntil, devirBase: once?.devirBase, unlock: once?.unlock, yanit: { hata: r?.hata, status: r?.status, kod: r?.data?.code, ileti: r?.data?.ileti }, sonraKilit: sonra?.lockedUntil };
  });
  await adim("kilitli-tarihli-hareket-api", async () => {
    const r = await api(`/api/workspace/accounts/${devirCari.id}/entries`, { method: "POST", body: { kind: "debt", amount: 10, date: "2026-12-15", note: "yürüyüş denemesi" } });
    const sayi = store.get("SELECT COUNT(*) AS n FROM account_entries WHERE account_id = ? AND note = 'yürüyüş denemesi'", devirCari.id)?.n;
    return { yanit: { hata: r?.hata, status: r?.status, kod: r?.data?.code, ileti: r?.data?.ileti }, yazilanSatir: sayi };
  });
  await adim("banka-genel-bakis", async () => {
    await page.evaluate(() => window.HOF.bank.open());
    await pause(5000);
    return { goruntu: await shot("banka-genel-bakis"), metin: await topText(2500) };
  });
  let supheliCari = null;
  await adim("supheli-alacaklar-raporu", async () => {
    await page.evaluate(() => window.HOF.reportCenter.open("supheli-alacaklar"));
    await rcSettle();
    const tablo = await rcTable();
    const f = await shot("supheli-alacaklar-raporu");
    supheliCari = store.get("SELECT d.account_id AS id FROM doubtful_receivables d JOIN accounts a ON a.id = d.account_id WHERE a.deleted_at IS NULL AND d.status = 'open' LIMIT 1")?.id || null;
    return { goruntu: f, satir: tablo?.rows?.length ?? null, basliklar: tablo?.heads, ilkSatirlar: tablo?.rows?.slice(0, 3), toplam: tablo?.foot };
  });
  await adim("supheli-cari-karti", async () => {
    if (!supheliCari) return { not: "şüpheli kaydı olan cari bulunamadı (tablo adı farklı olabilir)" };
    await page.evaluate(id => window.HOF.accounts.open(id), supheliCari);
    await page.waitForSelector(`${TOP} [data-act="edit"]`, { timeout: 120000 });
    await pause(800);
    return { goruntu: await shot("supheli-cari-karti"), metin: await topText(1800) };
  });
  await adim("mizan-yeni-yil", async () => {
    await page.evaluate(() => window.HOF.reportCenter.open("mizan"));
    await rcSettle();
    const tablo = await rcTable();
    const f = await shot("mizan-yeni-yil");
    const donem = await page.evaluate(sel => document.querySelector(`${sel} .hof-rc`)?.innerText.match(/\d{2}\.\d{2}\.\d{4} – \d{2}\.\d{2}\.\d{4}/)?.[0] || "", TOP);
    const ozet = await page.evaluate(sel => (document.querySelector(`${sel} .hof-rc`)?.innerText || "").split("\n").slice(0, 40).join(" | ").slice(0, 900), TOP);
    return { goruntu: f, donem, satir: tablo?.rows?.length ?? null, basliklar: tablo?.heads, ilkSatirlar: tablo?.rows?.slice(0, 3), toplam: tablo?.foot, ozet };
  });
  await adim("hesap-mizani-yeni-yil", async () => {
    await page.evaluate(() => window.HOF.reportCenter.open("hesap-mizani"));
    await rcSettle();
    const tablo = await rcTable();
    const f = await shot("hesap-mizani-yeni-yil");
    const satir59 = (tablo?.rows || []).filter(r => r.some(c => /^59\d\b|^5[0-9]{2}\b/.test(c)));
    const donem = await page.evaluate(sel => document.querySelector(`${sel} .hof-rc`)?.innerText.match(/\d{2}\.\d{2}\.\d{4} – \d{2}\.\d{2}\.\d{4}/)?.[0] || "", TOP);
    return { goruntu: f, donem, satir: tablo?.rows?.length ?? null, basliklar: tablo?.heads, satir5xx: satir59, toplam: tablo?.foot };
  });
  await adim("evrak-listesi-ve-devir-karti", async () => {
    await page.evaluate(() => window.HOF.cheques.open());
    await page.waitForSelector(`${TOP} tr[data-cheque]`, { timeout: 120000 });
    await pause(800);
    const f1 = await shot("evrak-listesi");
    const visible = await page.$$eval(`${TOP} tr[data-cheque]`, rows => rows.map(r => r.getAttribute("data-cheque")));
    const refs = new Set(store.all("SELECT src_id AS id FROM archive_refs WHERE src_table = 'cheques' AND field = 'invoice_id'").map(r => r.id));
    const id = visible.find(x => refs.has(x)) || visible[0];
    await page.click(`${TOP} tr[data-cheque="${id}"]`);
    await page.waitForSelector(`${TOP} .hof-chq-actions`, { timeout: 60000 });
    await pause(600);
    return { goruntu: [f1, await shot("devir-evrak-karti")], evrak: id, metin: await topText(1500) };
  });
} catch (e) {
  res.hata = String(e.stack || e.message).slice(0, 800);
  await shot("genel-hata");
} finally {
  fs.writeFileSync(path.join(out, "sonuc.json"), JSON.stringify(res, null, 1));
  await browser.close().catch(() => null);
  await app.close?.().catch?.(() => null);
  console.log(`pageerror ${errors.length}`);
  process.exit(0);
}
