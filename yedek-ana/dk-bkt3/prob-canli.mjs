// DAR KONTROL BKT-3 — canlı bağlantı / merkezi okuma işareti (hof-core sendApi → hof-live loadFailed/loadOk) yoklaması. Ürün koduna dokunmaz.
// Kullanım: DEPO=<kök> PROB=N|P|R|U|D node prob-canli.mjs   (HUKUK_LICENSE_URL=http://127.0.0.1:9; PLAYWRIGHT_BROWSERS_PATH ana oturumunki)
//  N) normal kullanım: ekranlar açılıp kapanır; sonra ≥3 planlı yenileme — işaret (stale) boş mu, eşitleme 0 mı, yenileme kaynaklı istek 0 mı
//  P) kalıcı 5xx: Anlık Durum isteği hep 500 → her planlı (resumed) yenilemede eşitleme ve kaç istek
//  R) Rapor Merkezi ön izlemesi 500 (kalıcı) → başka kullanıcının her para olayında yeniden istek ve hata bildirimi sayısı
//  U) ders 20: e2e'nin 'unroute' yarışı — kart isteği düşer, ağ gelir; hello ÖNCE gelirse / SONRA gelirse (betikle sıralanır)
//  D) iki sekme (aynı oturum): bir sekmede düşen yükleme öbür sekmeyi etkilemez; çift istek sayısı
import fs, { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const ROOT = path.resolve(process.env.DEPO);
const PROB = process.env.PROB || "N";
const imp = rel => import(pathToFileURL(path.join(ROOT, rel)).href);
const { createApp } = await imp("server/app.mjs");
const { buildXlsx } = await imp("server/lib/xlsx-write.mjs");
const { chromium } = await import(pathToFileURL("/home/user/ofis---y-netimi/node_modules/playwright/index.mjs").href);
const { escClose } = await import(pathToFileURL(path.join(ROOT, "test/e2e/esc-kapat.mjs")).href);
const OUT = process.env.EKRAN_DIR || "/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/dk-bkt3/ekran";
fs.mkdirSync(OUT, { recursive: true });
const PASS = "Prova-Admin-2026!";
const PASS2 = "Ikinci-Kisi-2026!";
const root = mkdtempSync(path.join(tmpdir(), "dk-bkt3-prob-"));
const pad = n => String(n).padStart(2, "0");
const iso = (offset = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
const TODAY = iso(0);
const startXlsx = path.join(root, "baslangic.xlsx");
writeFileSync(startXlsx, buildXlsx([{ name: "Kayıtlar", columns: ["Ad Soyad", "Telefon"], rows: [{ "Ad Soyad": "Örnek Kişi", Telefon: "0532 000 00 09" }] }], { title: "Kayıtlar" }));
const LIFE_MS = 4000;
const app = createApp({ dataDir: path.join(root, "data"), backupDir: path.join(root, "backups"), logLevel: "warn", scheduleBackups: false, eventsMaxAgeMs: LIFE_MS, env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0" }, license: { enforce: false, machineId: "0123456789abcdef0123456789abcdef" }, startLicenseTimers: false });
const { port } = await app.listen(0, "127.0.0.1");
const BASE = `http://127.0.0.1:${port}`;
const browser = await chromium.launch({ env: { ...process.env, LANG: "tr_TR.UTF-8" } });
const newContext = async () => {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: "tr-TR", deviceScaleFactor: 1 });
  await context.addInitScript(() => {
    document.addEventListener("DOMContentLoaded", () => document.head.appendChild(Object.assign(document.createElement("style"), { textContent: "#hof-license-bar,.hof-license-notice{display:none!important}" })));
    window.__canli = { hello: [], resync: 0, toasts: [] };
    const hook = () => {
      if (!window.HOF?.on) return setTimeout(hook, 20);
      window.HOF.on("live:hello", data => window.__canli.hello.push(Boolean(data?.resumed)));
      window.HOF.on("live:resync", () => (window.__canli.resync += 1));
      const orig = window.HOF.toast;
      if (orig && !orig.__dk) {
        window.HOF.toast = (message, opts) => {
          window.__canli.toasts.push(String(message));
          return orig(message, opts);
        };
        window.HOF.toast.__dk = true;
      } else if (!orig) setTimeout(hook, 20);
    };
    hook();
  });
  return context;
};
const out = [];
const log = line => {
  out.push(line);
  console.log(line);
};
const MODAL = ".hof-modal-backdrop.is-visible";
const TOP = `${MODAL}:nth-last-child(1 of ${MODAL})`;
const RC = `${TOP} .hof-rc`;
const apiOn = target => (method, url, body) =>
  target.evaluate(
    async ([method, url, body]) => {
      const res = await fetch(url, { method, headers: body ? { "content-type": "application/json" } : {}, body: body ? JSON.stringify(body) : undefined });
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
  const context = await newContext();
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on("pageerror", error => errors.push(`pageerror ${error.message}`));
  const requests = [];
  page.on("request", request => {
    const url = new URL(request.url());
    if (url.pathname.startsWith("/api/") && url.pathname !== "/api/events") requests.push({ path: url.pathname, at: Date.now() });
  });
  const responses = [];
  page.on("response", response => {
    const url = new URL(response.url());
    if (url.pathname.startsWith("/api/") && response.status() >= 400) responses.push({ path: url.pathname, status: response.status(), at: Date.now() });
  });
  const failedRequests = [];
  page.on("requestfailed", request => failedRequests.push({ path: new URL(request.url()).pathname, at: Date.now(), why: request.failure()?.errorText }));
  const api = apiOn(page);
  const counters = () => page.evaluate(() => ({ hello: [...window.__canli.hello], resync: window.__canli.resync, toasts: [...window.__canli.toasts], stale: window.HOF.live.stale?.() ?? null }));
  const nextHellos = async (n = 1) => {
    const start = (await counters()).hello.length;
    await page.waitForFunction(([count, want]) => window.__canli.hello.length >= count + want, [start, n], { timeout: LIFE_MS * (n + 3) });
  };
  const byPath = list => Object.entries(list.reduce((all, item) => ({ ...all, [item.path]: (all[item.path] || 0) + 1 }), {})).map(([key, n]) => `${key} ×${n}`).join(", ") || "—";
  await page.goto(`${BASE}/`);
  await page.fill("#hof-auth input[name=username]", "admin");
  await page.fill("#hof-auth input[name=password]", PASS);
  await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]);
  await page.waitForSelector("#hof-start .hof-drop");
  await (await page.$("#hof-start .hof-drop input[type=file]")).setInputFiles(startXlsx);
  await page.waitForSelector(`${MODAL} .hof-mapping`, { timeout: 30000 });
  await Promise.all([page.waitForEvent("load", { timeout: 30000 }), page.click(`${MODAL} [data-mode="replace"]`)]);
  await page.waitForSelector(".hof-analysis-result:not([hidden])", { timeout: 20000 });
  await page.click(".hof-analysis-result [data-apply], .hof-analysis-result [data-done]").catch(() => escClose(page));
  await must("banka kurulumu geç", api("POST", "/api/workspace/bank/setup/dismiss", {}));
  const ali = await must("Ali Veli", api("POST", "/api/workspace/accounts", { name: "Ali Veli", type: "customer", registeredOn: iso(-30), phone: "0532 252 90 01" }));
  await must("tahsilat 100", api("POST", `/api/workspace/accounts/${ali.id}/entries`, { kind: "in", amount: "100", method: "cash", date: TODAY, cashForce: true, similarOk: true }));
  await must("ikinci kullanıcı", api("POST", "/api/admin/users", { username: "ikinci", name: "İkinci Kişi", role: "admin", password: PASS2, mustChangePassword: false }));
  await page.goto(`${BASE}/`, { waitUntil: "load" });
  await page.waitForSelector(".dynamic-table tbody tr", { timeout: 20000 });
  await page.waitForSelector("#hof-pulse", { timeout: 20000 });
  await page.waitForFunction(() => window.HOF?.live?.connected(), null, { timeout: 20000 });
  const context2 = await newContext();
  const page2 = await context2.newPage();
  page2.setDefaultTimeout(15000);
  await page2.goto(`${BASE}/`);
  await page2.fill("#hof-auth input[name=username]", "ikinci");
  await page2.fill("#hof-auth input[name=password]", PASS2);
  await Promise.all([page2.waitForEvent("load"), page2.click('#hof-auth button[type="submit"]')]);
  await page2.waitForSelector("#hof-sidecard", { timeout: 60000 });
  const api2 = apiOn(page2);
  await nextHellos(1);
  await page.waitForTimeout(1500);
  log(`DEPO=${ROOT} PROB=${PROB} TZ=${process.env.TZ || "(sistem)"} başlangıç işaret=${JSON.stringify((await counters()).stale)}`);

  const quiet = async (label, renewals = 3) => {
    const before = await counters();
    const mark = Date.now();
    await nextHellos(renewals);
    await page.waitForTimeout(2500);
    const after = await counters();
    const reqs = requests.filter(item => item.at >= mark);
    log(`  ${label}: planlı yenileme ${after.hello.length - before.hello.length} (resumed ${JSON.stringify(after.hello.slice(before.hello.length))}), eşitleme ${after.resync - before.resync}, istek ${reqs.length} [${byPath(reqs)}], işaret ${JSON.stringify(after.stale)}, yeni bildirim ${after.toasts.length - before.toasts.length}`);
    return { resync: after.resync - before.resync, req: reqs.length, stale: after.stale };
  };

  if (PROB === "N") {
    // Normal kullanım: ekranlar sırayla açılıp kapanır (her biri kendi okumasını yapar); 4xx / 5xx / düşen istek kaydı tutulur.
    const opened = [];
    for (const action of ["accounts", "cash", "bank", "cheques", "invoices", "plans", "stock", "tasks", "analytics", "reports", "liens", "messages"]) {
      const button = await page.$(`#hof-sidecard [data-action="${action}"]`);
      if (!button || !(await button.isVisible())) {
        opened.push(`${action}:yok`);
        continue;
      }
      await button.click();
      await page.waitForTimeout(2500);
      if (action === "accounts") {
        const sel = await page.$(`${MODAL} [data-accounts] select[data-period]`);
        if (sel) {
          await page.selectOption(`${MODAL} [data-accounts] select[data-period]`, "today");
          await page.waitForTimeout(1500);
        }
      }
      if (action === "analytics") {
        await page.click(`${MODAL} .hof-rep [data-tab="all"]`).catch(() => {});
        await page.click(`${RC} [data-report="cari-tahsilat"]`).catch(() => {});
        await page.waitForTimeout(2000);
      }
      opened.push(action);
      await escClose(page).catch(() => {});
      await page.waitForTimeout(500);
      await escClose(page).catch(() => {});
    }
    log(`  açılan ekranlar: ${opened.join(", ")}`);
    log(`  4xx/5xx yanıtlar: ${JSON.stringify(responses.map(r => `${r.path} ${r.status}`))}`);
    log(`  düşen istekler: ${JSON.stringify(failedRequests.map(r => `${r.path} ${r.why}`))}`);
    const q = await quiet("ekranlar kapandıktan sonra sessiz ofis (3 planlı yenileme)");
    if (q.resync !== 0 || (q.stale && q.stale.length)) code = 1;
    // Bir ekran açıkken (Cari Listesi + Rapor Merkezi) sessiz ofis
    await page.click('#hof-sidecard [data-action="analytics"]');
    await page.waitForSelector(`${MODAL} .hof-rep .hof-rep-tabs`, { timeout: 10000 });
    await page.click(`${MODAL} .hof-rep [data-tab="all"]`);
    await page.click(`${RC} [data-report="cari-tahsilat"]`);
    await page.waitForTimeout(2500);
    const q2 = await quiet("Rapor Merkezi açıkken sessiz ofis (3 planlı yenileme)");
    if (q2.resync !== 0) code = 1;
    await escClose(page).catch(() => {});
  }

  if (PROB === "P") {
    // Kalıcı 5xx: Anlık Durum isteği her seferinde 500 (sunucu hatası). Kart bir kez yüklenmeye çalışılır.
    await page.route("**/api/workspace/overview*", route => route.fulfill({ status: 500, contentType: "application/json", body: JSON.stringify({ ok: false, error: "Sunucu işlemi tamamlayamadı." }) }));
    await page.evaluate(() => window.HOF.overview.reload()).catch(() => {});
    await page.waitForTimeout(1500);
    log(`  kart isteği 500 aldıktan sonra işaret: ${JSON.stringify((await counters()).stale)}`);
    const q = await quiet("kalıcı 500 sürerken sessiz ofis (4 planlı yenileme)", 4);
    log(`  SONUÇ P: eşitleme ${q.resync}, istek ${q.req}`);
  }

  if (PROB === "R") {
    await page.click('#hof-sidecard [data-action="analytics"]');
    await page.waitForSelector(`${MODAL} .hof-rep .hof-rep-tabs`, { timeout: 10000 });
    await page.click(`${MODAL} .hof-rep [data-tab="all"]`);
    await page.click(`${RC} [data-report="cari-tahsilat"]`);
    await page.waitForTimeout(2500);
    await page.route("**/api/workspace/report-center/cari-tahsilat*", route => route.fulfill({ status: 500, contentType: "application/json", body: JSON.stringify({ ok: false, error: "Sunucu işlemi tamamlayamadı." }) }));
    // Kullanıcı dönem düğmesine basar → ön izleme 500
    await page.click(`${RC} .hof-rc-range [data-preset="today"]`);
    await page.waitForTimeout(2000);
    const before = await counters();
    const mark = Date.now();
    for (let i = 0; i < 5; i += 1) {
      await must(`B: ${10 + i} nakit`, api2("POST", `/api/workspace/accounts/${ali.id}/entries`, { kind: "in", amount: String(10 + i), method: "cash", date: TODAY, cashForce: true, similarOk: true }));
      await page.waitForTimeout(3000);
    }
    const after = await counters();
    const rr = requests.filter(item => item.at >= mark && /report-center\/cari-tahsilat/.test(item.path)).length;
    const newToasts = after.toasts.slice(before.toasts.length);
    log(`  SONUÇ R: başka kullanıcının 5 para olayında ön izleme yeniden isteği ${rr}, yeni hata bildirimi ${newToasts.length} ${JSON.stringify(newToasts)}`);
    await page.screenshot({ path: path.join(OUT, `R-${path.basename(ROOT)}.png`) });
    const q = await quiet("ardından sessiz ofis (3 planlı yenileme)");
    log(`  SONUÇ R2: sessiz ofiste eşitleme ${q.resync}, istek ${q.req}`);
  }

  if (PROB === "U") {
    // ders 20: e2e K adımının yarışı — kart isteği düşer; ağ gelmeden ÖNCE planlı hello gelirse ne olur? (stale doluyken hello → eşitleme → kart isteği yine kopuk → yeniden işaret)
    await nextHellos(1);
    await page.route("**/api/workspace/overview*", route => route.abort("internetdisconnected"));
    const mark = Date.now();
    await must("B: 500 nakit", api2("POST", `/api/workspace/accounts/${ali.id}/entries`, { kind: "in", amount: "500", method: "cash", date: TODAY, cashForce: true, similarOk: true }));
    const dl = Date.now() + 8000;
    while (!failedRequests.some(item => item.at >= mark && /overview$/.test(item.path)) && Date.now() < dl) await page.waitForTimeout(100);
    log(`  kart isteği düştü: ${failedRequests.filter(item => item.at >= mark && /overview$/.test(item.path)).length}, işaret ${JSON.stringify((await counters()).stale)}`);
    // Ağ HÂLÂ kopukken bir planlı hello gelir (zorla: unroute'u hello'dan SONRAYA bırak)
    const b1 = await counters();
    await nextHellos(1);
    await page.waitForTimeout(1200);
    const a1 = await counters();
    log(`  ağ kopukken hello: eşitleme ${a1.resync - b1.resync}, işaret ${JSON.stringify(a1.stale)} (eşitlemenin kart isteği de düştüyse işaret yeniden dolmalı)`);
    await page.unroute("**/api/workspace/overview*");
    const mark2 = Date.now();
    const b2 = await counters();
    await nextHellos(1);
    await page.waitForTimeout(2500);
    const a2 = await counters();
    const ok = requests.filter(item => item.at >= mark2 && /overview$/.test(item.path)).length;
    const text = await page.$eval("#hof-pulse", node => node.innerText.replace(/\s+/g, " ")).catch(() => "");
    const cash = (/Nakit Kasa\s*(₺[\d.,]+)/.exec(text) || [])[1];
    log(`  SONUÇ U: ağ geldikten sonraki hello: eşitleme ${a2.resync - b2.resync}, kart isteği ${ok}, Nakit Kasa ${cash} (veri tabanı ${app.store.get("SELECT SUM(amount) s FROM account_entries WHERE kind='in' AND method='cash' AND date=?", TODAY).s})`);
    await page.screenshot({ path: path.join(OUT, `U-${path.basename(ROOT)}.png`) });
  }

  if (PROB === "D") {
    // İki sekme (aynı oturum): ikinci sekmede kart isteği düşer; birinci sekme etkilenmez; ikinci sekme ağ gelince tek eşitleme
    const tab2 = await context.newPage();
    const req2 = [];
    tab2.on("request", request => {
      const url = new URL(request.url());
      if (url.pathname.startsWith("/api/") && url.pathname !== "/api/events") req2.push({ path: url.pathname, at: Date.now() });
    });
    await tab2.goto(`${BASE}/`, { waitUntil: "load" });
    await tab2.waitForSelector("#hof-pulse", { timeout: 20000 });
    await tab2.waitForFunction(() => window.HOF?.live?.connected(), null, { timeout: 20000 });
    await tab2.waitForTimeout(LIFE_MS + 1000);
    await tab2.route("**/api/workspace/overview*", route => route.abort("internetdisconnected"));
    const mark = Date.now();
    await must("B: 70 nakit", api2("POST", `/api/workspace/accounts/${ali.id}/entries`, { kind: "in", amount: "70", method: "cash", date: TODAY, cashForce: true, similarOk: true }));
    await tab2.waitForTimeout(2000);
    await tab2.unroute("**/api/workspace/overview*");
    const st1 = await page.evaluate(() => window.HOF.live.stale());
    const st2 = await tab2.evaluate(() => window.HOF.live.stale());
    const b1 = await counters();
    const r2b = await tab2.evaluate(() => window.__canli.resync);
    await tab2.waitForTimeout(LIFE_MS * 2 + 2000);
    const a1 = await counters();
    const r2a = await tab2.evaluate(() => window.__canli.resync);
    log(`  SONUÇ D: işaret sekme1 ${JSON.stringify(st1)} sekme2 ${JSON.stringify(st2)}; ardından iki planlı yenilemede eşitleme sekme1 ${a1.resync - b1.resync} sekme2 ${r2a - r2b}; sekme2 kart isteği ${req2.filter(i => i.at >= mark && /overview$/.test(i.path)).length}, sekme1 kart isteği ${requests.filter(i => i.at >= mark && /overview$/.test(i.path)).length}`);
  }
  if (PROB === "T") {
    // Rapor Merkezi: ön izleme kısa kopuklukta düşer (center.failed); kullanıcı (T1) tarih yazar — Ön İzle'ye basmadan; (T2) cari isteyen Cari Ekstre'yi seçip cari arar.
    // Başka kullanıcının para olayı gelir. Yazılan tarih / arama metni kalıyor mu, ekran kaç kez yeniden kuruluyor.
    await page.click('#hof-sidecard [data-action="analytics"]');
    await page.waitForSelector(`${MODAL} .hof-rep .hof-rep-tabs`, { timeout: 10000 });
    await page.click(`${MODAL} .hof-rep [data-tab="all"]`);
    await page.click(`${RC} [data-report="cari-tahsilat"]`);
    await page.waitForTimeout(2500);
    await page.route("**/api/workspace/report-center/cari-tahsilat*", route => route.abort("internetdisconnected"));
    await page.click(`${RC} .hof-rc-range [data-preset="today"]`);
    await page.waitForTimeout(1500);
    await page.unroute("**/api/workspace/report-center/cari-tahsilat*");
    const typed = "2026-01-15";
    await page.fill(`${RC} [data-param="from"]`, typed);
    await page.focus(`${RC} [data-param="to"]`);
    const markT = Date.now();
    const before1 = await page.$eval(`${RC} [data-param="from"]`, node => node.value);
    await page.evaluate(sel => {
      window.__rebuilt = 0;
      const main = document.querySelector(`${sel} [data-rc-main]`);
      window.__mo = new MutationObserver(list => list.forEach(m => m.type === "childList" && [...m.removedNodes].some(n => n.nodeType === 1 && n.matches?.(".hof-rc-params, header.hof-rc-head")) && (window.__rebuilt += 1)));
      window.__mo.observe(main, { childList: true });
    }, RC);
    await must("B: 11 nakit", api2("POST", `/api/workspace/accounts/${ali.id}/entries`, { kind: "in", amount: "11", method: "cash", date: TODAY, cashForce: true, similarOk: true }));
    await page.waitForTimeout(3500);
    const after1 = await page.$eval(`${RC} [data-param="from"]`, node => node.value);
    const focus1 = await page.evaluate(() => document.activeElement?.getAttribute("data-param") || document.activeElement?.tagName);
    const reb1 = await page.evaluate(() => window.__rebuilt);
    const rq1 = requests.filter(item => item.at >= markT && /report-center\/cari-tahsilat/.test(item.path)).length;
    log(`  SONUÇ T1 (düşen ön izleme + yazılan tarih): Başlangıç kutusu önce '${before1}' → para olayından sonra '${after1}', odak ${focus1}, ana alan yeniden kuruldu ${reb1}, ön izleme isteği ${rq1}`);
    await page.screenshot({ path: path.join(OUT, `T1-${path.basename(ROOT)}.png`) });
    // T2: yeniden düşür, sonra Cari Ekstre (cari ister) seç ve cari aramaya yaz
    await page.route("**/api/workspace/report-center/cari-tahsilat*", route => route.abort("internetdisconnected"));
    await page.click(`${RC} .hof-rc-range [data-preset="yesterday"]`).catch(() => page.click(`${RC} [data-rc-run]`));
    await page.waitForTimeout(1500);
    await page.unroute("**/api/workspace/report-center/cari-tahsilat*");
    await page.click(`${RC} [data-report="cari-ekstre"]`);
    await page.waitForTimeout(1000);
    await page.fill(`${RC} [data-acc-query]`, "Al");
    await page.waitForTimeout(800);
    await page.evaluate(sel => {
      window.__rebuilt = 0;
      window.__mo?.disconnect();
      const main = document.querySelector(`${sel} [data-rc-main]`);
      window.__mo = new MutationObserver(list => list.forEach(m => m.type === "childList" && [...m.removedNodes].some(n => n.nodeType === 1 && n.matches?.(".hof-rc-params, header.hof-rc-head")) && (window.__rebuilt += 1)));
      window.__mo.observe(main, { childList: true });
    }, RC);
    const before2 = await page.$eval(`${RC} [data-acc-query]`, node => node.value);
    for (let i = 0; i < 3; i += 1) {
      await must(`B: ${20 + i} nakit`, api2("POST", `/api/workspace/accounts/${ali.id}/entries`, { kind: "in", amount: String(20 + i), method: "cash", date: TODAY, cashForce: true, similarOk: true }));
      await page.waitForTimeout(3000);
    }
    const after2 = await page.$eval(`${RC} [data-acc-query]`, node => node.value).catch(() => "(kutu yok)");
    const reb2 = await page.evaluate(() => window.__rebuilt);
    const focus2 = await page.evaluate(() => (document.activeElement?.matches?.("[data-acc-query]") ? "cari arama" : document.activeElement?.tagName));
    log(`  SONUÇ T2 (düşen ön izleme → Cari Ekstre, cari arama 'Al'): arama kutusu önce '${before2}' → 3 para olayından sonra '${after2}', odak ${focus2}, ana alan yeniden kuruldu ${reb2}`);
    await page.screenshot({ path: path.join(OUT, `T2-${path.basename(ROOT)}.png`) });
  }
  log(`  sayfa hataları: ${errors.length ? errors.join(" ; ") : "yok"}`);
} catch (error) {
  code = 2;
  log(`HATA ${error.stack}`);
} finally {
  await browser.close();
  await app.close?.();
  rmSync(root, { recursive: true, force: true });
  process.exit(code);
}
