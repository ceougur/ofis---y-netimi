// 2.5.2 BKT-2 F2 — EKRAN: canlı bağlantının dönemsel (planlı) yenilemesi sessiz ofiste ekranları YENİLEMEZ; yalnız gerçekten kaçırılmış olay olabilecekse yenilenir.
// Önce (2.5.1): sekmeye hiç olay gitmemişse planlı yenilemede (5 dk'da bir) tarayıcı "son alınan olay"ı bilmiyor, sunucu "kaçırılanı bilmiyorum" diyor, bütün ekranlar
// baştan eşitleniyordu (Rapor Merkezi ön izlemesi yeniden koşuyor, Anlık Durum ve Takvim yeniden yükleniyordu) — kaçırılan olay yokken.
// (a) Sessiz ofis: bağlantı ömrü 3 sn'ye indirilir (sunucunun eventsMaxAgeMs ayarı; 15 dk'daki 3 planlı yenileme — 5 dk ömür — ~12 sn'ye sıkışır), Rapor Merkezi açık;
//     yenileme sayısı, eşitleme (live:resync) sayısı ve yenilemeden doğan istekler sayılır. Beklenen: ≥ 3 yenileme, eşitleme 0, Rapor Merkezi / Anlık Durum / Takvim isteği 0.
// (b) Kopukken başka kullanıcının kaydı: ağ kesilir, ikinci kullanıcı tahsilat girer, ağ gelir → kayıt ekrana GELİR (eski kodda da yeşil).
// (c) Sunucu yeniden başlar (aynı veri, aynı kapı): ekran yenilenir (eşitleme ≥ 1; eski kodda da yeşil).
// Lisans servisi yok (ders 30); "bugün" bir kez okunur (ders 22); pencere seçicisi en üstteki görünür pencere (ders 39).
// Çalıştırma: LANG=tr_TR.UTF-8 node test/e2e/senaryo-bkt2-canli-252.mjs   (eski kod: DEPO=<eski kök> node <bu dosya>)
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

const OUT = process.env.EKRAN_DIR || path.join(HERE, "artifacts", "senaryo-bkt2-canli-252");
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
const PASS = "Prova-Admin-2026!";
const PASS2 = "Ikinci-Kisi-2026!";
const root = mkdtempSync(path.join(tmpdir(), "destekofis-bkt2-canli-"));
const pad = n => String(n).padStart(2, "0");
const iso = (offset = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
const TODAY = iso(0);
const startXlsx = path.join(root, "baslangic.xlsx");
writeFileSync(startXlsx, buildXlsx([{ name: "Kayıtlar", columns: ["Ad Soyad", "Telefon"], rows: [{ "Ad Soyad": "Örnek Kişi", Telefon: "0532 000 00 09" }] }], { title: "Kayıtlar" }));
const LIFE_MS = 3000;
const appOptions = () => ({ dataDir: path.join(root, "data"), backupDir: path.join(root, "backups"), logLevel: "warn", scheduleBackups: false, eventsMaxAgeMs: LIFE_MS, env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0" }, license: { enforce: false, machineId: "0123456789abcdef0123456789abcdef" }, startLicenseTimers: false });
let app = createApp(appOptions());
const { port } = await app.listen(0, "127.0.0.1");
const BASE = `http://127.0.0.1:${port}`;
const browser = await chromium.launch({ env: { ...process.env, LANG: "tr_TR.UTF-8" } });
const newContext = async () => {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: "tr-TR", deviceScaleFactor: 1 });
  await context.addInitScript(() => {
    document.addEventListener("DOMContentLoaded", () => document.head.appendChild(Object.assign(document.createElement("style"), { textContent: "#hof-license-bar,.hof-license-notice{display:none!important}" })));
    // Sayaç (ürün koduna dokunmadan): canlı kanal olayları (HOF.on) — hello (resumed bayrağıyla) ve eşitleme.
    window.__canli = { hello: [], resync: 0, down: 0 };
    const hook = () => {
      if (!window.HOF?.on) return setTimeout(hook, 20);
      window.HOF.on("live:hello", data => window.__canli.hello.push(Boolean(data?.resumed)));
      window.HOF.on("live:resync", () => (window.__canli.resync += 1));
      window.HOF.on("live:disconnected", () => (window.__canli.down += 1));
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
// Ağ istekleri (canlı kanalın kendisi hariç): yol ve zaman.
const requests = [];
page.on("request", request => {
  const url = new URL(request.url());
  if (url.pathname.startsWith("/api/") && url.pathname !== "/api/events") requests.push({ path: url.pathname, at: Date.now() });
});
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
const settle = async () => {
  await page.waitForFunction(sel => document.querySelector(`${sel} [data-rc-main]`)?.getAttribute("aria-busy") === "false", RC, { timeout: 20000 });
  await pause(250);
};
const counters = () => page.evaluate(() => ({ hello: [...window.__canli.hello], resync: window.__canli.resync, down: window.__canli.down }));
const footTotal = () => page.evaluate(sel => {
  const box = document.querySelector(`${sel} .hof-rc-table table`);
  const heads = [...box.querySelectorAll("thead th")].map(th => th.textContent.trim());
  const foot = [...(box.querySelector("tfoot tr")?.children || [])].map(td => td.textContent.trim());
  return foot[heads.indexOf("Toplam")] || "";
}, RC);
const RELOAD_PATHS = /^\/api\/workspace\/(report-center\/|overview|dues)/; // Rapor Merkezi ön izlemesi, Anlık Durum kartı, Takvim (vadeler)
const byPath = list => Object.entries(list.reduce((all, item) => ({ ...all, [item.path]: (all[item.path] || 0) + 1 }), {})).map(([key, n]) => `${key} ×${n}`).join(", ") || "—";

try {
  console.log("\n■ Kurulum: yönetici girer; Ali Veli (bugün 100 nakit); ikinci kullanıcı (yönetici rolü) ayrı tarayıcıda");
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
  const ali = await must("Ali Veli", api("POST", "/api/workspace/accounts", { name: "Ali Veli", type: "customer", registeredOn: iso(-30), phone: "0532 252 80 01" }));
  await must("tahsilat 100", api("POST", `/api/workspace/accounts/${ali.id}/entries`, { kind: "in", amount: "100", method: "cash", date: TODAY, cashForce: true, similarOk: true }));
  await must("ikinci kullanıcı", api("POST", "/api/admin/users", { username: "ikinci", name: "İkinci Kişi", role: "admin", password: PASS2, mustChangePassword: false }));
  await page.goto(`${BASE}/`, { waitUntil: "load" });
  await page.waitForSelector(".dynamic-table tbody tr", { timeout: 20000 });

  // (a0) GERÇEK sessiz ofis: sayfa yeni açıldı, bu sekmeye kimlikli hiçbir olay gelmedi (kurulumun olayları sayfa açılmadan önceydi; ikinci kullanıcı henüz yok) —
  // tarayıcının "son alınan olay"ı boş. Önceden planlı yenileme kimliksiz bağlanıyor, sunucu "kaçırılanı bilmiyorum" diyor, ekranlar eşitleniyordu (F2'nin kökü).
  console.log(`\n■ (a0) Sessiz ofis, sayfa yeni açıldı (hiç olay almadı): bağlantı ömrü ${LIFE_MS / 1000} sn; 10 sn`);
  await pause(1000);
  const start0 = await counters();
  const mark0 = Date.now();
  await pause(10000);
  const end0 = await counters();
  const hello0 = end0.hello.slice(start0.hello.length);
  const resync0 = end0.resync - start0.resync;
  const window0 = requests.filter(item => item.at >= mark0);
  const reloads0 = window0.filter(item => RELOAD_PATHS.test(item.path));
  console.log(`    yenilemeler (hello, resumed): ${JSON.stringify(hello0)} · pencere içindeki istekler: ${byPath(window0)}`);
  ok(hello0.length >= 2, `(a0) planlı yenileme sayısı ${hello0.length} (≥ 2)`);
  ok(resync0 === 0 && hello0.every(Boolean), `(a0) eşitleme (live:resync) ${resync0} (beklenen 0); her yenileme kaldığı yerden: ${hello0.every(Boolean)}`);
  ok(reloads0.length === 0, `(a0) yenilemeden doğan Anlık Durum / Takvim / ekran isteği ${reloads0.length} (beklenen 0)${reloads0.length ? `: ${byPath(reloads0)}` : ""}`);
  console.log(`    F2 TABLOSU (a0): neden = planlı yenileme ×${hello0.length}, sekme hiç olay almadı · eşitleme ${resync0} · istek (yenileme kaynaklı) ${reloads0.length} · bütün istekler ${window0.length}`);

  const context2 = await newContext();
  const page2 = await context2.newPage();
  page2.setDefaultTimeout(15000);
  await page2.goto(`${BASE}/`);
  await page2.fill("#hof-auth input[name=username]", "ikinci");
  await page2.fill("#hof-auth input[name=password]", PASS2);
  await Promise.all([page2.waitForEvent("load"), page2.click('#hof-auth button[type="submit"]')]);
  await page2.waitForSelector("#hof-sidecard", { timeout: 60000 });
  const api2 = apiOn(page2);

  console.log("\n■ Rapor Merkezi → Cari Bazında Tahsilat (Bugün) açık");
  await page.click('.hof-side-item[data-action="analytics"]');
  await page.waitForSelector(`${MODAL} .hof-rep .hof-rep-tabs`, { timeout: 10000 });
  await page.click(`${MODAL} .hof-rep [data-tab="all"]`);
  await page.click(`${RC} [data-report="cari-tahsilat"]`);
  await page.waitForFunction(sel => document.querySelector(`${sel} [data-report="cari-tahsilat"]`)?.classList.contains("is-on"), RC);
  await settle();
  await page.click(`${RC} .hof-rc-range [data-preset="today"]`);
  await settle();
  ok(money(await footTotal()) === 100, `başlangıç Toplam ${await footTotal()} (beklenen 100)`);

  console.log(`\n■ (a) Sessiz ofis: bağlantı ömrü ${LIFE_MS / 1000} sn; 14 sn boyunca kimse kayıt girmez`);
  await pause(2000);
  const startCount = await counters();
  const mark = Date.now();
  await pause(14000);
  const endCount = await counters();
  const window_ = requests.filter(item => item.at >= mark);
  const reconnects = endCount.hello.length - startCount.hello.length;
  const resyncs = endCount.resync - startCount.resync;
  const reloads = window_.filter(item => RELOAD_PATHS.test(item.path));
  console.log(`    yenilemeler (hello, resumed): ${JSON.stringify(endCount.hello.slice(startCount.hello.length))}`);
  console.log(`    pencere içindeki istekler: ${byPath(window_)}`);
  ok(reconnects >= 3, `planlı yenileme sayısı ${reconnects} (≥ 3 — 15 dk'daki 5 dk'lık ömürle eşdeğer)`);
  ok(resyncs === 0 && endCount.hello.slice(startCount.hello.length).every(Boolean), `eşitleme (live:resync) ${resyncs} (beklenen 0); her yenileme kaldığı yerden: ${endCount.hello.slice(startCount.hello.length).every(Boolean)}`);
  ok(reloads.length === 0, `yenilemeden doğan Rapor Merkezi / Anlık Durum / Takvim isteği ${reloads.length} (beklenen 0)${reloads.length ? `: ${byPath(reloads)}` : ""}`);
  console.log(`    F2 TABLOSU (a): neden = planlı yenileme ×${reconnects} · yenilendi mi = ${resyncs ? "evet" : "hayır"} · istek (yenileme kaynaklı) ${reloads.length} · bütün istekler ${window_.length}`);

  console.log("\n■ (b) Kopukken başka kullanıcının kaydı: ağ kesilir → ikinci kullanıcı Ali'ye 250 tahsilat → ağ gelir → ekranda Toplam 350");
  await context.setOffline(true);
  // Ağ kesilmeden ÖNCE yola çıkmış bir planlı yenileme kesilmeden sonra tamamlanabilir (hello gelir); bu, ağsızken kurulan bağlantı değildir (ana oturum
  // 03.12: taban kesilmeden önce alındığında 'yeni bağlantı 1' ile ara sıra kırmızı — yenileme yola çıkınca ağ kesilerek zorla üretildi, 2 / 2). Taban bir
  // bağlantı ömrü (+ pay) SONRA alınır; ondan sonraki 8 sn'de (3 sn ömürle en az iki yenileme olurdu) ağsızken hiç hello gelmez.
  await pause(LIFE_MS + 1000);
  const beforeOff = await counters();
  await pause(8000);
  const offState = await counters();
  ok(offState.hello.length === beforeOff.hello.length, `bağlantı koptu: ağsız 8 sn'de yeni bağlantı ${offState.hello.length - beforeOff.hello.length} (bağlıyken ≥ 2 olurdu)`);
  await must("ikinci kullanıcı tahsilatı", api2("POST", `/api/workspace/accounts/${ali.id}/entries`, { kind: "in", amount: "250", method: "cash", date: TODAY, cashForce: true, similarOk: true }));
  const dbToday = app.store.get("SELECT COALESCE(SUM(amount), 0) AS s FROM account_entries WHERE account_id = ? AND kind = 'in' AND date = ?", ali.id, TODAY).s;
  await pause(1500);
  ok(money(await footTotal()) === 100, `ağ yokken kayıt ekrana gelmedi (Toplam ${await footTotal()}) — olay kopuk kanaldan geçmedi`);
  const beforeB = await counters();
  const markB = Date.now();
  await context.setOffline(false);
  await page.waitForFunction(sel => {
    const box = document.querySelector(`${sel} .hof-rc-table table`);
    if (!box) return false;
    const heads = [...box.querySelectorAll("thead th")].map(th => th.textContent.trim());
    const foot = [...(box.querySelector("tfoot tr")?.children || [])].map(td => td.textContent.trim());
    return /350,00/.test(foot[heads.indexOf("Toplam")] || "");
  }, RC, { timeout: 30000 }).catch(() => null);
  const afterB = await counters();
  const total = money(await footTotal());
  ok(total === 350 && dbToday === 350, `kayıt ekrana geldi: Toplam ${total} = veri tabanı ${dbToday} (${Math.round((Date.now() - markB) / 100) / 10} sn)`);
  console.log(`    F2 TABLOSU (b): neden = ağ kopukluğu · yeniden bağlanma ${JSON.stringify(afterB.hello.slice(beforeB.hello.length))} · eşitleme ${afterB.resync - beforeB.resync} · istekler ${byPath(requests.filter(item => item.at >= markB))}`);
  await shot("b-kopukluk-sonrasi-kayit-geldi");

  console.log("\n■ (c) Sunucu yeniden başlar (aynı veri, aynı kapı) → ekran eşitlenir");
  await app.close();
  app = createApp(appOptions());
  await app.listen(port, "127.0.0.1");
  const beforeC = await counters();
  const markC = Date.now();
  await page.waitForFunction(count => window.__canli.resync > count, beforeC.resync, { timeout: 45000 }).catch(() => null);
  await pause(2500);
  const afterC = await counters();
  const previewC = requests.filter(item => item.at >= markC && /^\/api\/workspace\/report-center\/cari-tahsilat$/.test(item.path));
  ok(afterC.resync - beforeC.resync >= 1 && previewC.length >= 1, `sunucu yeniden başladı: eşitleme ${afterC.resync - beforeC.resync}, Rapor Merkezi ön izlemesi ${previewC.length} kez yenilendi`);
  ok(money(await footTotal()) === 350, `ekran sayıları aynı: Toplam ${await footTotal()}`);
  console.log(`    F2 TABLOSU (c): neden = sunucu yeniden başladı · yeniden bağlanma ${JSON.stringify(afterC.hello.slice(beforeC.hello.length))} · eşitleme ${afterC.resync - beforeC.resync} · istekler ${byPath(requests.filter(item => item.at >= markC))}`);
  await shot("c-sunucu-yeniden-basladi");
  await context2.close();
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
console.log(`\nSenaryo BKT-2 F2 (canlı bağlantı yenilemesi): ${passed} geçti, ${failed} kaldı. Ekranlar: ${path.relative(process.cwd(), OUT)}`);
process.exit(failed ? 1 : 0);
