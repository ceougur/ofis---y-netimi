// 2.5.2 BKT-3 — EKRAN: BKT-2 dar kontrolünün ORTA-1'i (GERİLEME; ana oturum yeniden üretti — iş listesi D BM-DKBKT2-1 (1)). Bir ekranın yüklemesi kısa ağ kopukluğunda
// başarısız olunca (olay alınmış, ekran yüklenememiş) kaldığı yerden süren ('resumed') yeniden bağlanma ekranı TAZELER; başarısız yükleme yoksa sessiz ofiste istek 0 KALIR.
// Taban (t252-bkt3-taban): A'nın Anlık Durum kartı isteği kopuklukta düşer, resumed bağlanışta kart isteği 0, Nakit Kasa eski sayıda ("Bugün +₺600" görünmez).
// Adımlar (dar kontrolün `kart-kopma.mjs` düzeni; zorla üretim — ders 20: ağ kopukluğu Playwright route.abort ile, bağlantı ömrü 4 sn'ye indirilir — sunucunun eventsMaxAgeMs
// ayarı; planlı yenileme kaldığı yerden süren bağlanıştır):
//   K) Anlık Durum: B 500 TL nakit tahsilat girer, A'nın kart isteği düşer, ağ gelir → planlı yenilemede kart yeniden yüklenir: Nakit Kasa ₺600,00, "Bugün +₺600".
//   S) Başarısız yükleme ardından BAŞARILI yükleme (işaret silinir) → planlı yenilemelerde eşitleme 0, kart isteği 0 (mutant: başarıda silmeme).
//   Y) 403 (yetkisizlik) → işaret konmaz → eşitleme 0, kart isteği 0 (mutant: 403'ü işaretleme).
//   Q) Sessiz ofis (≥ 3 planlı yenileme) → eşitleme 0, yenileme kaynaklı istek 0 (BKT-2 F2 kazancı; mutant: işaretsizken de yükleme).
//   T) Kayıtlar tablosu: tablonun yenilemesi (arayüz paketinin kendi fetch'i) düşer → ağ gelince tablo yeniden istenir (taban 0).
//   L) Cari Listesi (Tahsilat Dönemi Bugün) açık: liste yenilemesi düşer → ağ gelince liste tazelenir (Ali 650, kart).
//   R) Rapor Merkezi (Cari Bazında Tahsilat, Bugün) açık: ön izleme yenilemesi düşer → ağ gelince KENDİLİĞİNDEN yenilenmez, yazı kalır; Ön İzle ile Toplam 675
//      (2.5.2 D4a TUR 11 İş R — S-DKBKT3-1 = B: BKT-3'ün Rapor Merkezi kısmı geri alındı; önceki beklenti 'ağ gelince tazelenir').
// Lisans servisi yok (ders 30); "bugün" bir kez okunur (ders 22); pencere seçicisi en üstteki görünür pencere (ders 39).
// Çalıştırma: LANG=tr_TR.UTF-8 node test/e2e/senaryo-bkt3-canli-yukleme-252.mjs   (eski kod: DEPO=<eski kök> node <bu dosya>)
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

const OUT = process.env.EKRAN_DIR || path.join(HERE, "artifacts", "senaryo-bkt3-canli-yukleme-252");
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
const PASS = "Prova-Admin-2026!";
const PASS2 = "Ikinci-Kisi-2026!";
const root = mkdtempSync(path.join(tmpdir(), "destekofis-bkt3-canli-"));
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
const newContext = async (viewport = { width: 1440, height: 1000 }) => {
  const context = await browser.newContext({ viewport, locale: "tr-TR", deviceScaleFactor: 1 });
  await context.addInitScript(() => {
    document.addEventListener("DOMContentLoaded", () => document.head.appendChild(Object.assign(document.createElement("style"), { textContent: "#hof-license-bar,.hof-license-notice{display:none!important}" })));
    // Sayaç (ürün koduna dokunmadan): canlı kanal olayları — hello (resumed bayrağıyla) ve eşitleme.
    window.__canli = { hello: [], resync: 0 };
    const hook = () => {
      if (!window.HOF?.on) return setTimeout(hook, 20);
      window.HOF.on("live:hello", data => window.__canli.hello.push(Boolean(data?.resumed)));
      window.HOF.on("live:resync", () => (window.__canli.resync += 1));
    };
    hook();
  });
  return context;
};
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
const failedRequests = [];
page.on("requestfailed", request => failedRequests.push({ path: new URL(request.url()).pathname, at: Date.now() }));
// Ağ gelince yapılan istek BAŞARIYLA biten istekten sayılır ve işaret unroute'tan ÖNCE konur: unroute ile işaret arasındaki boşlukta gelen
// yeniden bağlanmanın isteği de sayılsın (04.12 mutasyon koşusunda T adımı bu boşluk yüzünden bir kez 0 saydı — ürün değil, test yarışı).
const finishedRequests = [];
page.on("requestfinished", request => finishedRequests.push({ path: new URL(request.url()).pathname, at: Date.now() }));
const finishedSince = (mark, re) => finishedRequests.filter(item => item.at >= mark && re.test(item.path)).length;
let passed = 0;
let failed = 0;
const ok = (cond, what) => {
  if (cond) passed += 1;
  else failed += 1;
  console.log(`  ${cond ? "✓" : "✗"} ${what}`);
  return Boolean(cond);
};
let shotNo = 0;
const shot = async (name, target = page) => {
  shotNo += 1;
  await target.screenshot({ path: path.join(OUT, `${pad(shotNo)}-${name}.png`) });
};
const MODAL = ".hof-modal-backdrop.is-visible";
const TOP = `${MODAL}:nth-last-child(1 of ${MODAL})`;
const RC = `${TOP} .hof-rc`;
const ACC = `${MODAL} [data-accounts]`;
const pause = ms => page.waitForTimeout(ms);
const apiOn = target => (method, url, body) =>
  target.evaluate(
    async ([method, url, body]) => {
      const res = await fetch(url, { method, headers: body ? { "content-type": "application/json" } : {}, body: body ? JSON.stringify(body) : undefined });
      const json = await res.json().catch(() => null);
      return { status: res.status, data: json && "ok" in json ? json.data ?? json : json };
    },
    [method, url, body],
  );
const api = apiOn(page);
const must = async (label, promise) => {
  const res = await promise;
  if (res.status !== 200) throw new Error(`${label}: ${res.status} ${JSON.stringify(res.data).slice(0, 300)}`);
  return res.data;
};
const money = text => Number(String(text ?? "").replace(/[^\d,]/g, "").replace(",", ".")) || 0;
const counters = () => page.evaluate(() => ({ hello: [...window.__canli.hello], resync: window.__canli.resync }));
const countSince = (mark, re) => requests.filter(item => item.at >= mark && re.test(item.path)).length;
const byPath = list => Object.entries(list.reduce((all, item) => ({ ...all, [item.path]: (all[item.path] || 0) + 1 }), {})).map(([key, n]) => `${key} ×${n}`).join(", ") || "—";
// Bir sonraki hello'yu (planlı yenileme) bekler; kaç tane beklenecekse.
const nextHellos = async (n = 1) => {
  const start = (await counters()).hello.length;
  await page.waitForFunction(([count, want]) => window.__canli.hello.length >= count + want, [start, n], { timeout: LIFE_MS * (n + 3) });
};
const pulseText = () => page.$eval("#hof-pulse", node => node.innerText.replace(/\s+/g, " ")).catch(() => "(kart yok)");
const cashLine = text => (/Nakit Kasa\s*(₺[\d.,]+)\s*(Bugün[^G]*)/.exec(text) || []).slice(1).join(" ").trim();
const OVERVIEW = /^\/api\/workspace\/overview$/;
const RELOAD_PATHS = /^\/api\/workspace\/(report-center\/|overview|dues|accounts)/;
const table = [];

try {
  console.log("\n■ Kurulum: yönetici girer; Ali Veli (bugün 100 nakit); ikinci kullanıcı ayrı tarayıcıda");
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
  const cashDb = () => app.store.get("SELECT COALESCE(SUM(amount), 0) AS s FROM account_entries WHERE kind = 'in' AND method = 'cash' AND date = ?", TODAY).s;
  await nextHellos(1);
  await pause(1500);
  ok(/₺100,00/.test(cashLine(await pulseText())), `başlangıç kartı: Nakit Kasa ${cashLine(await pulseText())} (veri tabanı ${cashDb()})`);

  // ---------- K) Anlık Durum ----------
  console.log("\n■ K) Anlık Durum: B 500 TL nakit tahsilat girer; A'nın kart isteği kısa kopuklukta düşer; ağ gelir → planlı (kaldığı yerden süren) yenileme");
  await nextHellos(1);
  await page.route("**/api/workspace/overview*", route => route.abort("internetdisconnected"));
  const markK = Date.now();
  await must("B: 500 nakit", api2("POST", `/api/workspace/accounts/${ali.id}/entries`, { kind: "in", amount: "500", method: "cash", date: TODAY, cashForce: true, similarOk: true }));
  await page.waitForFunction(() => true);
  const deadline = Date.now() + 8000;
  while (!failedRequests.some(item => item.at >= markK && OVERVIEW.test(item.path)) && Date.now() < deadline) await pause(100);
  const failedK = failedRequests.filter(item => item.at >= markK && OVERVIEW.test(item.path)).length;
  ok(failedK >= 1, `kopuklukta A'nın kart isteği düştü: ${failedK} (zorla üretim ön koşulu — ders 20)`);
  const beforeK = await counters();
  const markK2 = Date.now();
  await page.unroute("**/api/workspace/overview*");
  await nextHellos(1);
  await pause(2500);
  const afterK = await counters();
  const textK = await pulseText();
  const helloK = afterK.hello.slice(beforeK.hello.length);
  const reqK = finishedSince(markK2, OVERVIEW);
  console.log(`    yeniden bağlanma (resumed): ${JSON.stringify(helloK)} · eşitleme ${afterK.resync - beforeK.resync} · istekler ${byPath(requests.filter(item => item.at >= markK2))}`);
  ok(helloK.length >= 1 && helloK.every(Boolean), `yeniden bağlanma kaldığı yerden sürdü (resumed): ${JSON.stringify(helloK)}`);
  ok(reqK >= 1, `ağ gelince kart yeniden istendi: ${reqK} (taban 0)`);
  ok(/₺600,00/.test(cashLine(textK)) && /\+₺600/.test(textK) && cashDb() === 600, `kart TAZE: Nakit Kasa ${cashLine(textK)} = veri tabanı ${cashDb()} (taban: ₺100,00 "Bugün +₺100")`);
  table.push(["Anlık Durum kartı", reqK, cashLine(textK)]);
  await shot("K-anlik-durum-kopukluktan-sonra");

  // ---------- S) başarı işareti siler ----------
  console.log("\n■ S) Başarısız yükleme ardından BAŞARILI yükleme (işaret silinir) → planlı yenilemelerde eşitleme 0, kart isteği 0");
  await nextHellos(1);
  await page.route("**/api/workspace/overview*", route => route.abort("internetdisconnected"));
  await page.evaluate(() => window.HOF.overview.reload());
  await page.unroute("**/api/workspace/overview*");
  await page.evaluate(() => window.HOF.overview.reload());
  const staleS = await page.evaluate(() => window.HOF.live.stale?.() ?? null);
  const beforeS = await counters();
  const markS = Date.now();
  await nextHellos(2);
  await pause(1500);
  const afterS = await counters();
  ok(afterS.resync - beforeS.resync === 0 && countSince(markS, OVERVIEW) === 0, `başarılı yükleme işareti sildi (işaretler ${JSON.stringify(staleS)}): eşitleme ${afterS.resync - beforeS.resync}, kart isteği ${countSince(markS, OVERVIEW)} (beklenen 0 / 0)`);

  // ---------- Y) 403 işaretlenmez ----------
  console.log("\n■ Y) Kart yüklemesi 403 (yetkisizlik) → işaret yok → planlı yenilemelerde eşitleme 0, kart isteği 0");
  await nextHellos(1);
  await page.route("**/api/workspace/overview*", route => route.fulfill({ status: 403, contentType: "application/json", body: JSON.stringify({ ok: false, error: "Bu işlem için yetkiniz yok.", code: "forbidden" }) }));
  await page.evaluate(() => window.HOF.overview.reload());
  await page.unroute("**/api/workspace/overview*");
  const beforeY = await counters();
  const markY = Date.now();
  await nextHellos(2);
  await pause(1500);
  const afterY = await counters();
  ok(afterY.resync - beforeY.resync === 0 && countSince(markY, OVERVIEW) === 0, `403 işaretlenmedi: eşitleme ${afterY.resync - beforeY.resync}, kart isteği ${countSince(markY, OVERVIEW)} (beklenen 0 / 0)`);
  await page.evaluate(() => window.HOF.overview.reload());
  await page.waitForSelector("#hof-pulse", { timeout: 10000 });

  // ---------- Q) sessiz ofis ----------
  console.log(`\n■ Q) Sessiz ofis: bağlantı ömrü ${LIFE_MS / 1000} sn, 14 sn kimse kayıt girmez`);
  await pause(1000);
  const beforeQ = await counters();
  const markQ = Date.now();
  await pause(14000);
  const afterQ = await counters();
  const helloQ = afterQ.hello.slice(beforeQ.hello.length);
  const reloadsQ = requests.filter(item => item.at >= markQ && RELOAD_PATHS.test(item.path));
  ok(helloQ.length >= 3 && helloQ.every(Boolean), `planlı yenileme ${helloQ.length} (≥ 3), hepsi kaldığı yerden: ${JSON.stringify(helloQ)}`);
  ok(afterQ.resync - beforeQ.resync === 0 && reloadsQ.length === 0, `sessiz ofiste eşitleme ${afterQ.resync - beforeQ.resync}, yenileme kaynaklı istek ${reloadsQ.length} (beklenen 0 / 0)${reloadsQ.length ? `: ${byPath(reloadsQ)}` : ""}`);
  table.push(["Sessiz ofis (≥ 3 planlı yenileme)", reloadsQ.length, `eşitleme ${afterQ.resync - beforeQ.resync}`]);

  // ---------- T) Kayıtlar tablosu ----------
  // Tablonun okuması arayüz paketinin kendi fetch'iyle gider (HOF.api değil; hof-boot.js wrapFetch → HOF.trackRowsRequest). Kopukluk paketin olası yeniden denemelerini
  // de düşürecek kadar (10 sn) sürer — ağ gelince taban yeni istek atmaz (zorla üretim, ders 20); yeni: planlı (kaldığı yerden süren) bağlanışta tek eşitleme → tablo istenir.
  console.log("\n■ T) Kayıtlar tablosu: tablo yenilemesi kopuklukta düşer → ağ gelince tazelenir");
  const ROWS = /sheets\.getRows/;
  const rowsUrl = url => ROWS.test(url.pathname);
  await nextHellos(1);
  await page.route(rowsUrl, route => route.abort("internetdisconnected"));
  const markT = Date.now();
  await page.evaluate(() => window.HOF.refreshData());
  const deadlineT = Date.now() + 8000;
  while (!failedRequests.some(item => item.at >= markT && ROWS.test(item.path)) && Date.now() < deadlineT) await pause(100);
  const failedT = failedRequests.filter(item => item.at >= markT && ROWS.test(item.path)).length;
  ok(failedT >= 1, `kopuklukta tablo yenilemesi düştü: ${failedT} (ön koşul)`);
  await pause(Math.max(0, markT + 10000 - Date.now()));
  const markT2 = Date.now();
  await page.unroute(rowsUrl);
  await nextHellos(1);
  await pause(2500);
  const reqT = finishedSince(markT2, ROWS);
  ok(reqT >= 1, `ağ gelince tablo yeniden istendi: ${reqT} (taban 0; kopuklukta düşen ${failedRequests.filter(item => item.at >= markT && ROWS.test(item.path)).length})`);
  table.push(["Kayıtlar tablosu", reqT, "—"]);

  // ---------- L) Cari Listesi ----------
  console.log("\n■ L) Cari Listesi (Tahsilat Dönemi Bugün) açık: liste yenilemesi kopuklukta düşer → ağ gelince tazelenir");
  await page.click('#hof-sidecard [data-action="accounts"]');
  await page.waitForSelector(`${ACC} select[data-period]`);
  await page.selectOption(`${ACC} select[data-period]`, "today");
  await page.waitForFunction(sel => document.querySelector(`${sel} [data-collected-kpi]`), ACC, { timeout: 15000 });
  const aliCell = () => page.$eval(`${ACC} tr[data-account="${ali.id}"] td[data-collected] b, ${ACC} tr[data-account="${ali.id}"] td[data-collected] span`, node => node.textContent.trim()).catch(() => "");
  ok(money(await aliCell()) === 600, `başlangıç: Ali Tahsilat ${await aliCell()} (600)`);
  await nextHellos(1);
  await page.route(/\/api\/workspace\/accounts\?/, route => route.abort("internetdisconnected"));
  const markL = Date.now();
  await must("B: 50 nakit", api2("POST", `/api/workspace/accounts/${ali.id}/entries`, { kind: "in", amount: "50", method: "cash", date: TODAY, cashForce: true, similarOk: true }));
  const deadlineL = Date.now() + 8000;
  while (!failedRequests.some(item => item.at >= markL && item.path === "/api/workspace/accounts") && Date.now() < deadlineL) await pause(100);
  ok(failedRequests.some(item => item.at >= markL && item.path === "/api/workspace/accounts"), "kopuklukta liste yenilemesi düştü (ön koşul)");
  const markL2 = Date.now();
  await page.unroute(/\/api\/workspace\/accounts\?/);
  await nextHellos(1);
  await pause(2500);
  const reqL = finishedSince(markL2, /^\/api\/workspace\/accounts$/);
  ok(reqL >= 1 && money(await aliCell()) === 650, `ağ gelince liste tazelendi: istek ${reqL}, Ali ${await aliCell()} (beklenen 650; tabanda da yeşil — Cari Listesi bu yolda eski kalmıyordu, kapsam satırı)`);
  table.push(["Cari Listesi (Tahsilat Dönemi Bugün)", reqL, await aliCell()]);
  await shot("L-cari-listesi-kopukluktan-sonra");
  await escClose(page);

  // ---------- R) Rapor Merkezi ----------
  console.log("\n■ R) Rapor Merkezi → Cari Bazında Tahsilat (Bugün): ön izleme yenilemesi kopuklukta düşer → ağ gelince kendiliğinden yenilenmez, Ön İzle ile tazelenir");
  await page.click('.hof-side-item[data-action="analytics"]');
  await page.waitForSelector(`${MODAL} .hof-rep .hof-rep-tabs`, { timeout: 10000 });
  await page.click(`${MODAL} .hof-rep [data-tab="all"]`);
  await page.click(`${RC} [data-report="cari-tahsilat"]`);
  const settle = async () => {
    await page.waitForFunction(sel => document.querySelector(`${sel} [data-rc-main]`)?.getAttribute("aria-busy") === "false", RC, { timeout: 20000 });
    await pause(250);
  };
  await settle();
  await page.click(`${RC} .hof-rc-range [data-preset="today"]`);
  await settle();
  const footTotal = () => page.evaluate(sel => {
    const box = document.querySelector(`${sel} .hof-rc-table table`);
    if (!box) return "";
    const heads = [...box.querySelectorAll("thead th")].map(th => th.textContent.trim());
    const foot = [...(box.querySelector("tfoot tr")?.children || [])].map(td => td.textContent.trim());
    return foot[heads.indexOf("Toplam")] || "";
  }, RC);
  ok(money(await footTotal()) === 650, `başlangıç Toplam ${await footTotal()} (650)`);
  await nextHellos(1);
  await page.route("**/api/workspace/report-center/cari-tahsilat*", route => route.abort("internetdisconnected"));
  const markR = Date.now();
  await must("B: 25 nakit", api2("POST", `/api/workspace/accounts/${ali.id}/entries`, { kind: "in", amount: "25", method: "cash", date: TODAY, cashForce: true, similarOk: true }));
  const deadlineR = Date.now() + 8000;
  while (!failedRequests.some(item => item.at >= markR && /report-center\/cari-tahsilat/.test(item.path)) && Date.now() < deadlineR) await pause(100);
  ok(failedRequests.some(item => item.at >= markR && /report-center\/cari-tahsilat/.test(item.path)), "kopuklukta ön izleme yenilemesi düştü (ön koşul)");
  const markR2 = Date.now();
  await page.unroute("**/api/workspace/report-center/cari-tahsilat*");
  await nextHellos(1);
  await pause(3000);
  const reqR = finishedSince(markR2, /report-center\/cari-tahsilat/);
  // 2.5.2 D4a TUR 11 İş R (S-DKBKT3-1 = B): Rapor Merkezi'nde BKT-3'ün yeniden deneme kısmı geri alındı — düşen ön izleme ağ gelince KENDİLİĞİNDEN yenilenmez,
  // 'Sunucuya ulaşılamadı' yazısı kalır, kullanıcı Ön İzle'ye basar (2.5.1 davranışı). Önceki beklenti: istek ≥ 1, Toplam 675.
  const failText = await page.$eval(`${RC} [data-rc-main]`, node => node.textContent.replace(/\s+/g, " "));
  ok(reqR === 0 && /Sunucuya ulaşılamadı/.test(failText), `ağ gelince ön izleme kendiliğinden yenilenmez (S-DKBKT3-1 = B): istek ${reqR} (beklenen 0), 'Sunucuya ulaşılamadı' yazısı ${/Sunucuya ulaşılamadı/.test(failText) ? "kalır" : "YOK"}`);
  await page.click(`${RC} [data-rc-run]`);
  await settle();
  ok(money(await footTotal()) === 675, `Ön İzle ile ön izleme tazelendi: Toplam ${await footTotal() || "(tablo yok)"} (beklenen 675)`);
  table.push(["Rapor Merkezi (Cari Bazında Tahsilat)", reqR, await footTotal()]);
  await shot("R-rapor-merkezi-kopukluktan-sonra");
  await escClose(page);

  // ---------- 390 px ----------
  const mobile = await newContext({ width: 390, height: 844 });
  const m = await mobile.newPage();
  await m.goto(`${BASE}/`);
  await m.fill("#hof-auth input[name=username]", "admin");
  await m.fill("#hof-auth input[name=password]", PASS);
  await Promise.all([m.waitForEvent("load"), m.click('#hof-auth button[type="submit"]')]);
  await m.waitForSelector("#hof-pulse", { timeout: 20000 }).catch(() => null);
  await m.waitForTimeout(1500);
  await shot("anlik-durum-390", m);
  await mobile.close();

  console.log("\nORTA-1 EKRAN TABLOSU (başarısız yükleme + resumed yeniden bağlanma → istek sayısı · ekrandaki sayı):");
  for (const [screen, n, value] of table) console.log(`    ${screen}: istek ${n} · ${value}`);
  ok(!errors.length, `sayfada JavaScript hatası yok${errors.length ? `: ${errors.slice(0, 3).join(" ; ")}` : ""}`);
} catch (error) {
  failed += 1;
  console.log(`  ✗ HATA ${error.stack}`);
  await shot("hata").catch(() => {});
} finally {
  await browser.close();
  await app.close?.();
  rmSync(root, { recursive: true, force: true });
  console.log(`\nSONUÇ: ${passed} geçti, ${failed} kaldı`);
  process.exit(failed ? 1 : 0);
}
