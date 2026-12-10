// 2.5.2 D4a TUR 11 İş R (S-DKBKT3-1 = B, BM-SORU-7) — EKRAN: Rapor Merkezi'nde ön izleme isteği ağ hatasıyla (ya da sunucu hatasıyla) DÜŞTÜKTEN sonra
// başka kullanıcının para olayı, bağlantı gelince yapılan eşitleme ve planlı yenileme ekranı YENİDEN KURMAZ: kutuya yazılmış ama Ön İzle'ye basılmamış tarih kutuda,
// odak kutuda kalır; ön izleme isteği atılmaz; 'Sunucuya ulaşılamadı' yazısı kalır (2.5.1 ve BKT-3 öncesi davranış — kullanıcı Ön İzle'ye yeniden basar).
// Cari Ekstre seçiliyken cari aramasına yazılan 'Al' para olaylarından sonra yerinde, öneri listesi açık. Kalıcı sunucu hatasında (500) para olaylarında
// 'Sunucu işlemi tamamlayamadı.' bildirimi TEKRARLANMAZ. Ön İzle'ye basınca ön izleme gelir (sayılar API ile aynı). Ağ hatası OLMAYAN koşuda canlı yenileme
// bugünkü gibi: ön izleme varken para olayı ön izlemeyi yeniler, yazılan tarih korunur (BKT-2 kabulü).
// Önce (BKT-3, t252-d4a11-taban): T1 kutu bugüne döner, odak kaybolur, ana alan kurulur, 1 ön izleme isteği; T2 arama boşalır; 500'de her olayda istek + bildirim.
// DERS 59 — hangi yanlış kod bu testi geçerdi? (a) ana alanı yeniden kurup yazılanı geri koyan kod: 'ana alan kurulma sayısı 0' ve odak denetimi ayırt eder;
//   (b) para olayında durup bağlanışta eşitlemede yenileyen kod: eşitleme adımı (en az 1 'live:resync' görülür) ayırt eder; (c) düşen ön izlemeyi yalnız
//   sessiz yenileyen kod: istek sayısı 0 ayırt eder; (d) ön izleme varken de yenilemeyi kapatan kod: ağ hatasız adım (istek ≥ 1, toplam 105,00 → yeni tutar) ayırt eder.
//   Yazılan tarih bugünden FARKLI (40 gün önce) — bugüne dönen kutu her zaman ayırt edilir (ders 59).
// Tarihler koşu gününe göre (ders 13); "bugün" bir kez okunur (ders 22); lisans servisi yok (ders 30); pencere seçicisi en üstteki görünür pencere (ders 39).
// Çalıştırma: LANG=tr_TR.UTF-8 node test/e2e/senaryo-d4a11-rapor-merkezi-252.mjs   (eski kod: DEPO=<eski kök> node <bu dosya>)
import "../fixtures/surec-saati-sabah.mjs";
import fs, { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = process.env.DEPO ? path.resolve(process.env.DEPO) : path.resolve(HERE, "..", "..");
const imp = rel => import(pathToFileURL(path.join(ROOT, rel)).href);
const { createApp } = await imp("server/app.mjs");
const { buildXlsx } = await imp("server/lib/xlsx-write.mjs");
const { escClose } = await import(pathToFileURL(path.join(HERE, "esc-kapat.mjs")).href);

const OUT = process.env.EKRAN_DIR || path.join(HERE, "artifacts", "senaryo-d4a11-rapor-merkezi-252");
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
const PASS = "Prova-Admin-2026!";
const PASS2 = "Ikinci-Kisi-2026!";
const root = mkdtempSync(path.join(tmpdir(), "destekofis-d4a11-rc-"));
const pad = n => String(n).padStart(2, "0");
const iso = (offset = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
const TODAY = iso(0);
const TYPED = iso(-40);
const startXlsx = path.join(root, "baslangic.xlsx");
writeFileSync(startXlsx, buildXlsx([{ name: "Kayıtlar", columns: ["Ad Soyad", "Telefon"], rows: [{ "Ad Soyad": "Örnek Kişi", Telefon: "0532 000 00 09" }] }], { title: "Kayıtlar" }));
const LIFE_MS = 4000; // olay ömrü kısa: planlı yenileme (hello) birkaç saniyede bir gelir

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
      if (!window.HOF?.on || !window.HOF?.toast) return setTimeout(hook, 20);
      window.HOF.on("live:hello", data => window.__canli.hello.push(Boolean(data?.resumed)));
      window.HOF.on("live:resync", () => (window.__canli.resync += 1));
      const orig = window.HOF.toast;
      if (!orig.__d4a11) {
        window.HOF.toast = (message, opts) => {
          window.__canli.toasts.push(String(message));
          return orig(message, opts);
        };
        window.HOF.toast.__d4a11 = true;
      }
    };
    hook();
  });
  return context;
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
let passed = 0;
let failed = 0;
const ok = (cond, label) => {
  if (cond) passed += 1;
  else failed += 1;
  console.log(`  ${cond ? "✓" : "✗"} ${label}`);
};
const page = await (await newContext()).newPage();
page.setDefaultTimeout(15000);
const shot = name => page.screenshot({ path: path.join(OUT, `${name}.png`) });
try {
  const errors = [];
  page.on("pageerror", error => errors.push(`pageerror ${error.message}`));
  const requests = [];
  page.on("request", request => {
    const url = new URL(request.url());
    if (url.pathname.startsWith("/api/") && url.pathname !== "/api/events") requests.push({ path: url.pathname, query: url.searchParams, at: Date.now() });
  });
  const api = apiOn(page);
  const counters = () => page.evaluate(() => ({ hello: window.__canli.hello.length, resync: window.__canli.resync, toasts: [...window.__canli.toasts] }));
  const previewsSince = (mark, id) => requests.filter(item => item.at >= mark && item.path === `/api/workspace/report-center/${id}`);
  const nextHellos = async n => {
    const start = (await counters()).hello;
    await page.waitForFunction(([count, want]) => window.__canli.hello.length >= count + want, [start, n], { timeout: LIFE_MS * (n + 4) });
  };
  const watchMain = () =>
    page.evaluate(sel => {
      window.__rebuilt = 0;
      window.__mo?.disconnect();
      const main = document.querySelector(`${sel} [data-rc-main]`);
      window.__mo = new MutationObserver(list => list.forEach(m => m.type === "childList" && [...m.removedNodes].some(n => n.nodeType === 1 && n.matches?.(".hof-rc-params, header.hof-rc-head")) && (window.__rebuilt += 1)));
      window.__mo.observe(main, { childList: true });
    }, RC);
  const rebuilt = () => page.evaluate(() => window.__rebuilt);
  const fromValue = () => page.$eval(`${RC} [data-param="from"]`, node => node.value);
  const focusName = () => page.evaluate(() => (document.activeElement?.matches?.("[data-acc-query]") ? "cari arama" : document.activeElement?.getAttribute("data-param") || document.activeElement?.tagName));
  const mainText = () => page.$eval(`${RC} [data-rc-main]`, node => node.textContent.replace(/\s+/g, " "));
  const dropPreview = async (id, preset, fulfill) => {
    await page.route(`**/api/workspace/report-center/${id}*`, route => (fulfill ? route.fulfill({ status: 500, contentType: "application/json", body: JSON.stringify({ ok: false, error: "Sunucu işlemi tamamlayamadı." }) }) : route.abort("internetdisconnected")));
    await page.click(`${RC} .hof-rc-range [data-preset="${preset}"]`);
    await page.waitForTimeout(1500);
  };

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
  const ali = await must("Ali Veli", api("POST", "/api/workspace/accounts", { name: "Ali Veli", type: "customer", registeredOn: iso(-60), phone: "0532 252 90 01" }));
  await must("tahsilat 100", api("POST", `/api/workspace/accounts/${ali.id}/entries`, { kind: "in", amount: "100", method: "cash", date: TODAY, cashForce: true, similarOk: true }));
  await must("ikinci kullanıcı", api("POST", "/api/admin/users", { username: "ikinci", name: "İkinci Kişi", role: "admin", password: PASS2, mustChangePassword: false }));
  await page.goto(`${BASE}/`, { waitUntil: "load" });
  await page.waitForSelector(".dynamic-table tbody tr", { timeout: 20000 });
  await page.waitForFunction(() => window.HOF?.live?.connected(), null, { timeout: 20000 });
  const page2 = await (await newContext()).newPage();
  page2.setDefaultTimeout(15000);
  await page2.goto(`${BASE}/`);
  await page2.fill("#hof-auth input[name=username]", "ikinci");
  await page2.fill("#hof-auth input[name=password]", PASS2);
  await Promise.all([page2.waitForEvent("load"), page2.click('#hof-auth button[type="submit"]')]);
  await page2.waitForSelector("#hof-sidecard", { timeout: 60000 });
  const api2 = apiOn(page2);
  const cashByOther = async amount => {
    await must(`B: ${amount} nakit`, api2("POST", `/api/workspace/accounts/${ali.id}/entries`, { kind: "in", amount: String(amount), method: "cash", date: TODAY, cashForce: true, similarOk: true }));
    await page.waitForTimeout(3500);
  };

  await page.click('#hof-sidecard [data-action="analytics"]');
  await page.waitForSelector(`${MODAL} .hof-rep .hof-rep-tabs`, { timeout: 10000 });
  await page.click(`${MODAL} .hof-rep [data-tab="all"]`);
  await page.click(`${RC} [data-report="cari-tahsilat"]`);
  await page.waitForFunction(sel => /100,00/.test(document.querySelector(`${sel} [data-rc-main]`)?.textContent || ""), RC, { timeout: 15000 });

  // N0 — ağ hatası YOK: ön izleme varken başka kullanıcının para olayı ön izlemeyi yeniler; yazılan tarih korunur (BKT-2 kabulü AYNEN).
  await page.fill(`${RC} [data-param="from"]`, TYPED);
  await page.focus(`${RC} [data-param="to"]`);
  let mark = Date.now();
  await cashByOther(5);
  ok(previewsSince(mark, "cari-tahsilat").length >= 1, `N0 ağ hatasız: para olayından sonra ön izleme yenilendi (istek ${previewsSince(mark, "cari-tahsilat").length})`);
  ok((await fromValue()) === TYPED, `N0 ağ hatasız: yazılan Başlangıç '${TYPED}' korunur (kutu '${await fromValue()}')`);
  ok(/105,00/.test(await mainText()), "N0 ağ hatasız: ön izleme yeni tutarı gösterir (105,00)");
  await shot("n0-ag-hatasiz");

  // T1 — ön izleme ağ hatasıyla düşer; Başlangıç'a bugünden farklı tarih yazılır, Ön İzle'ye basılmaz; başka kullanıcı nakit tahsilat girer.
  // (b)'nin ön koşulu (ders 20; CI #1166 c5579a16e'de kırmızı): düşen okumanın işareti planlı yenilemede (hello) eşitlemeyle silinir — o yenileme düşüşle
  // 'before1' arasına denk gelirse eşitleme ölçüm penceresinin DIŞINDA kalır ve (b) 'eşitleme 0' der (ürün doğru, ölçüm kaçırır). Bu yüzden planlı yenilemeye
  // eşlenip hemen düşürülür (sonraki yenileme LIFE_MS sonra) ve ölçüm başında işaret OKUNUR — işaret yoksa ön koşul kurulamamıştır: (b) yanıltmaz, nedeniyle düşer.
  await nextHellos(1);
  const dropAt = Date.now();
  await dropPreview("cari-tahsilat", "today", false);
  await page.unroute("**/api/workspace/report-center/cari-tahsilat*");
  ok(/Sunucuya ulaşılamadı/.test(await mainText()), "T1: düşen ön izlemede 'Sunucuya ulaşılamadı' yazısı");
  await page.fill(`${RC} [data-param="from"]`, TYPED);
  await page.focus(`${RC} [data-param="to"]`);
  await watchMain();
  const before1 = await counters();
  const stale1 = await page.evaluate(() => window.HOF.live?.stale?.() ?? null);
  ok(Array.isArray(stale1) && stale1.length >= 1, `(b) ön koşul: ölçüm başında düşen okuma işareti duruyor (işaretler ${JSON.stringify(stale1)}; düşüş → ölçüm ${Date.now() - dropAt} ms, planlı yenileme ömrü ${LIFE_MS} ms)`);
  mark = Date.now();
  await cashByOther(11);
  ok((await fromValue()) === TYPED, `T1 para olayı: Başlangıç kutusu '${TYPED}' kalır (kutu '${await fromValue()}')`);
  ok((await focusName()) === "to", `T1 para olayı: odak Bitiş kutusunda kalır (odak ${await focusName()})`);
  ok((await rebuilt()) === 0, `T1 para olayı: ana alan yeniden kurulmaz (kurulum ${await rebuilt()})`);
  ok(previewsSince(mark, "cari-tahsilat").length === 0, `T1 para olayı: ön izleme isteği atılmaz (istek ${previewsSince(mark, "cari-tahsilat").length})`);
  ok(/Sunucuya ulaşılamadı/.test(await mainText()), "T1 para olayı: 'Sunucuya ulaşılamadı' yazısı kalır");
  await shot("t1-para-olayi");

  // (b) bağlantı gelince eşitleme + (c) planlı yenileme: düşen okuma ortak katmanda işaretli → sonraki planlı yenilemede TEK eşitleme (live:resync); ekran yine kurulmaz.
  await nextHellos(2);
  await page.waitForTimeout(2500);
  const after1 = await counters();
  ok(after1.resync - before1.resync >= 1, `(b) bağlanışta eşitleme gerçekten oldu (eşitleme ${after1.resync - before1.resync}) — adım ayırt edici`);
  ok((await fromValue()) === TYPED && (await focusName()) === "to" && (await rebuilt()) === 0, `(b)/(c) eşitleme ve planlı yenilemeden sonra kutu '${await fromValue()}', odak ${await focusName()}, kurulum ${await rebuilt()}`);
  ok(previewsSince(mark, "cari-tahsilat").length === 0, `(b)/(c) ön izleme isteği atılmaz (istek ${previewsSince(mark, "cari-tahsilat").length})`);
  ok(after1.toasts.length === before1.toasts.length, `(b)/(c) yeni bildirim yok (${after1.toasts.length - before1.toasts.length})`);

  // Ön İzle'ye basınca ön izleme gelir: yazılan dönem, sayılar API'nin (ağ hatası olmayan okuma) toplamıyla aynı.
  mark = Date.now();
  await page.click(`${RC} [data-rc-run]`);
  await page.waitForFunction(sel => /116,00/.test(document.querySelector(`${sel} [data-rc-main]`)?.textContent || ""), RC, { timeout: 15000 }).catch(() => null);
  const runReq = previewsSince(mark, "cari-tahsilat").at(-1);
  ok(runReq && runReq.query.get("from") === TYPED, `Ön İzle: istek yazılan dönemle (from ${runReq?.query.get("from")})`);
  const direct = await must("API cari-tahsilat", api("GET", `/api/workspace/report-center/cari-tahsilat?from=${TYPED}&to=${TODAY}`));
  const apiText = JSON.stringify(direct);
  ok(/116,00/.test(await mainText()) && /116(\.0+)?\b|11600|"116,00"/.test(apiText), "Ön İzle: ekran toplamı 116,00 = API toplamı (100 + 5 + 11)");
  await shot("t1-on-izle");

  // T2 — yeniden düşer; Cari Ekstre (cari ister) seçilir, cari aramasına 'Al' yazılır; 3 para olayı.
  try {
    await dropPreview("cari-tahsilat", "yesterday", false);
    await page.unroute("**/api/workspace/report-center/cari-tahsilat*");
    await page.click(`${RC} [data-report="cari-ekstre"]`);
    await page.waitForTimeout(1000);
    await page.click(`${RC} [data-acc-query]`);
    await page.keyboard.type("Al", { delay: 120 });
    await page.waitForSelector(`${RC} [data-account-slot] li[data-id]`, { timeout: 10000 });
    await watchMain();
    mark = Date.now();
    for (const amount of [20, 21, 22]) await cashByOther(amount);
    const query2 = await page.$eval(`${RC} [data-acc-query]`, node => node.value).catch(() => "(kutu yok)");
    ok(query2 === "Al", `T2 üç para olayı: cari araması 'Al' kalır (kutu '${query2}')`);
    ok((await focusName()) === "cari arama", `T2: odak cari aramasında (odak ${await focusName()})`);
    ok((await rebuilt()) === 0, `T2: ana alan yeniden kurulmaz (kurulum ${await rebuilt()})`);
    ok(await page.isVisible(`${RC} [data-account-slot] li[data-id]`), "T2: öneri listesi açık");
    await shot("t2-cari-arama");
    await page.keyboard.press("Escape").catch(() => null);
  } catch (error) {
    failed += 1;
    console.log(`  ✗ T2 adımı yarıda kaldı: ${error.message.split("\n")[0]}`);
  }

  // R — kalıcı sunucu hatası (500): bildirim para olaylarında TEKRARLANMAZ, istek atılmaz. Rapor Merkezi kapatılıp yeniden açılır (adım öncekilerden bağımsız).
  for (let i = 0; i < 4 && (await page.$(MODAL)); i += 1) await escClose(page).catch(() => page.keyboard.press("Escape"));
  await page.click('#hof-sidecard [data-action="analytics"]');
  await page.waitForSelector(`${MODAL} .hof-rep .hof-rep-tabs`, { timeout: 10000 });
  await page.click(`${MODAL} .hof-rep [data-tab="all"]`);
  await page.click(`${RC} [data-report="cari-tahsilat"]`);
  await page.waitForFunction(sel => /Toplam/.test(document.querySelector(`${sel} [data-rc-main]`)?.textContent || ""), RC, { timeout: 15000 }).catch(() => null);
  await dropPreview("cari-tahsilat", "today", true);
  const beforeR = await counters();
  mark = Date.now();
  for (const amount of [30, 31, 32]) await cashByOther(amount);
  const afterR = await counters();
  const newToasts = afterR.toasts.slice(beforeR.toasts.length);
  ok(previewsSince(mark, "cari-tahsilat").length === 0, `R kalıcı 500: para olaylarında ön izleme isteği yok (istek ${previewsSince(mark, "cari-tahsilat").length})`);
  ok(newToasts.length === 0, `R kalıcı 500: 'Sunucu işlemi tamamlayamadı.' bildirimi tekrarlanmaz (yeni bildirim ${newToasts.length} ${JSON.stringify(newToasts)})`);
  await shot("r-kalici-500");
  await page.unroute("**/api/workspace/report-center/cari-tahsilat*");
  ok(!errors.length, `sayfada JavaScript hatası yok${errors.length ? `: ${errors.slice(0, 3).join(" ; ")}` : ""}`);
} catch (error) {
  failed += 1;
  console.log(`  ✗ beklenmeyen hata: ${error.stack || error.message}`);
  await shot("hata").catch(() => null);
} finally {
  await browser.close();
  await app.close();
  rmSync(root, { recursive: true, force: true });
}
console.log(`\nSenaryo D4a TUR 11 İş R (Rapor Merkezi düşen ön izleme): ${passed} geçti, ${failed} kaldı. Ekranlar: ${path.relative(process.cwd(), OUT)}`);
process.exit(failed ? 1 : 0);
