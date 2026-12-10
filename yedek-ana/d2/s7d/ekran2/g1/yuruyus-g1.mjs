// 2.5.2 ana oturum — 7. adım EKRAN YÜRÜYÜŞÜ 2. kısım: G1 (S-DKA611-1 = A, 'ikisi de içeride' alt sınıfı; D BM-G1-R). Depoya girmez (ana yedek dalı).
// G1 veri dosyası (test/fixtures/kta2-g1/v249-g1-251.sqlite.gz — programın GERÇEK v2.4.9 + v2.5.1 koduyla, kendi API'siyle üretildi) iki kodda açılır:
// YENİ (s7-d) ve v2.5.1 (kâhin: eski sürümün gerçek kodu — G1'in hedefi 'cari tarafta 2.5.1'deki ve Ana Defter'in gösterdiği yer'). Sahte saat 05.12.2026 (testteki DEC).
// Ekranlar (kullanıcı gibi, fare + klavye): Cari → cari kartı; Rapor Merkezi → Cari Mizanı ve Hesap Planı Mizanı (01.01–30.06 ve 01.01–30.11), Cari Ekstre (01.01–30.11).
// Her ekranın görüntüsü + tablo satırı + ekranın aldığı API yanıtı yazılır. Kullanım: ROOT=<kod kökü> FIX=<gz> OUT=<klasör> TZ=<tz> node yuruyus-g1.mjs
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import { gunzipSync } from "node:zlib";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const ROOT = path.resolve(process.env.ROOT);
const FIX = path.resolve(process.env.FIX);
const OUT = path.resolve(process.env.OUT);
fs.mkdirSync(OUT, { recursive: true });
const imp = rel => import(pathToFileURL(path.join(ROOT, rel)).href);
const { boot, must } = await imp("test/banka-210-ortak.mjs");
const { ADMIN_PASSWORD, installPageClock } = await imp("test/helpers.mjs");
const { chromium } = createRequire(path.join(ROOT, "package.json"))("playwright");

const NAME = "Haziran Öğrencisi";
const NOW = { time: "2026-12-05T10:00:00+03:00", fixed: true };
const MODAL = ".hof-modal-backdrop.is-visible";
const TOP = `${MODAL}:nth-last-child(1 of ${MODAL})`;
const RC = `${TOP} .hof-rc`;
const FROM = `${RC} [data-param="from"]`;
const TO = `${RC} [data-param="to"]`;
const log = [];
const say = line => { console.log(line); log.push(line); };
const result = { kod: ROOT, tz: process.env.TZ || "", ekran: {} };

// Geçici veri belleğe (S-DISK-3 = A); sonunda yalnız bu tam yol silinir.
const root = fs.mkdtempSync("/dev/shm/yuruyus-g1-");
const dataDir = path.join(root, "data");
fs.mkdirSync(dataDir, { recursive: true });
fs.writeFileSync(path.join(dataDir, "destekofis.sqlite"), gunzipSync(fs.readFileSync(FIX)));
const side = await boot({ dataDir, backupDir: path.join(root, "backups"), now: NOW, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
// Açılışta bekleyen 2.4.9 dondurması bitsin (BM-CI1161-1) — v2.5.1'de yöntem yoksa atlanır (yazılır).
const pending = side.app.context?.ledger?.snapshots?.runPending;
if (typeof pending === "function") { await pending.call(side.app.context.ledger.snapshots); say("dondurma: runPending çağrıldı"); }
else say("dondurma: runPending YOK (bu kodda)");
const base = side.server.base;
const acc = (await must("cariler", side.api.get("/api/workspace/accounts?status=all"))).accounts.find(row => row.name === NAME);
say(`veri ${path.basename(FIX)} · kod ${ROOT} · TZ ${process.env.TZ || "-"} · cari ${acc?.id} bakiye ${acc?.balance}`);

const browser = await chromium.launch();
try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "tr-TR" });
  await context.addInitScript(() => document.addEventListener("DOMContentLoaded", () => document.head.appendChild(Object.assign(document.createElement("style"), { textContent: "#hof-license-bar,.hof-license-notice{display:none!important}" }))));
  const page = await context.newPage();
  page.setDefaultTimeout(30000);
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  const apis = [];
  page.on("response", async response => {
    const url = response.url();
    if (!/\/api\/workspace\/(report-center\/[a-z0-9-]+|accounts\/[^/?]+)(\?|$)/.test(url) || response.request().method() !== "GET") return;
    try {
      const body = await response.json();
      const data = body && "ok" in body ? body.data ?? body : body;
      apis.push({ url: url.replace(base, ""), status: response.status(), data });
    } catch { /* gövde yok */ }
  });
  await installPageClock(page, side.server.clock);
  await page.goto(`${base}/`);
  await page.fill("#hof-auth input[name=username]", "admin");
  await page.fill("#hof-auth input[name=password]", ADMIN_PASSWORD);
  await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]);
  await page.waitForSelector("#hof-sidecard", { timeout: 60000 });
  const pause = ms => page.waitForTimeout(ms);
  const typeHuman = async text => { for (const ch of text) { await page.keyboard.type(ch); await pause(90); } };
  const keys = value => value.split("-").reverse().join("");
  const typeDate = async (sel, value) => {
    const node = page.locator(sel).first();
    await node.waitFor({ state: "visible" });
    const height = await node.evaluate(el => el.getBoundingClientRect().height);
    await node.click({ position: { x: 14, y: height / 2 } });
    await typeHuman(keys(value));
  };
  const settle = async () => {
    await page.waitForFunction(sel => document.querySelector(`${sel} [data-rc-main]`)?.getAttribute("aria-busy") === "false", RC, { timeout: 30000 });
    await pause(400);
  };
  const table = () => page.evaluate(sel => {
    const box = document.querySelector(`${sel} .hof-rc-table table`);
    if (!box) return null;
    const cells = tr => [...tr.children].map(td => td.textContent.trim());
    return { heads: [...box.querySelectorAll("thead th")].map(th => th.textContent.trim()), rows: [...box.querySelectorAll("tbody tr")].map(cells).filter(row => row.length > 1), foot: [...box.querySelectorAll("tfoot tr")].map(cells) };
  }, RC);
  const boxes = () => page.evaluate(([from, to]) => ({ from: document.querySelector(from)?.value ?? null, to: document.querySelector(to)?.value ?? null }), [FROM, TO]);
  const lastApi = id => apis.filter(item => item.url.includes(`/report-center/${id}?`)).at(-1) || null;

  // 1) Cari → cari kartı
  await page.click('#hof-sidecard [data-action="accounts"]');
  await page.waitForSelector(`.hof-accounts-modal tr[data-account="${acc.id}"]`, { timeout: 20000 });
  await page.click(`.hof-accounts-modal tr[data-account="${acc.id}"]`);
  await page.waitForFunction(name => (document.querySelector(".hof-accounts-modal")?.innerText || "").includes("Açılış") || (document.querySelector(".hof-accounts-modal")?.innerText || "").includes(name), NAME, { timeout: 20000 });
  await pause(1500);
  await page.screenshot({ path: path.join(OUT, "01-cari-karti.png") });
  const cardText = await page.$eval(".hof-accounts-modal", el => el.innerText);
  const cardLines = cardText.split("\n").map(s => s.trim()).filter(s => /Açılış|Bakiye|Taksit|15\.06|20\.11|03\.12/.test(s)).slice(0, 30);
  const cardApi = apis.filter(item => item.url.startsWith(`/api/workspace/accounts/${acc.id}`)).at(-1);
  const plansIn = (cardApi?.data?.ledger || []).filter(line => line.kind === "plan-in").map(line => [line.date, line.amount ?? line.minor ?? null]);
  result.ekran.cariKarti = { satirlar: cardLines, apiPlanIn: plansIn, apiBakiye: cardApi?.data?.totals?.balance ?? null };
  say(`CARİ KARTI · ekran satırları ${JSON.stringify(cardLines)} · API plan-in ${JSON.stringify(plansIn)} · bakiye ${cardApi?.data?.totals?.balance}`);
  for (let i = 0; i < 4 && (await page.$(MODAL)); i += 1) { await page.keyboard.press("Escape"); await pause(300); }

  // 2) Rapor Merkezi
  const openRc = async id => {
    await page.goto(`${base}/`, { waitUntil: "load" });
    await page.waitForSelector("#hof-sidecard", { timeout: 60000 });
    await page.click('#hof-sidecard [data-action="analytics"]');
    await page.waitForSelector(`${MODAL} .hof-rep-tab[data-tab="all"]`);
    await page.click(`${MODAL} .hof-rep-tab[data-tab="all"]`);
    await page.waitForSelector(`${RC} [data-report="${id}"]`);
    await page.click(`${RC} [data-report="${id}"]`);
    await page.waitForFunction(([sel, rid]) => document.querySelector(`${sel} [data-report="${rid}"]`)?.classList.contains("is-on"), [RC, id]);
    await settle();
  };
  // Tarih kutuları: Playwright fill (input + change olayları); klavyeyle insan hızında yazım BKT-2 senaryosunun konusu (orada sınanıyor) — burada amaç ekranı ve sayıları görmek.
  // 17:11 ilk koşuda typeDate yolu kutuya yazmadı (15 sn zaman aşımı) — kök neden bu yürüyüşün konusu değil; kutuların değeri her adımda yazılır (ders 4).
  const range = async (from, to) => {
    for (const [sel, value] of [[FROM, from], [TO, to]]) {
      const node = page.locator(sel).first();
      await node.waitFor({ state: "visible" });
      await node.fill(value);
      await node.dispatchEvent("change");
      await settle();
    }
    const b = await boxes();
    if (b.from !== from || b.to !== to) {
      await page.screenshot({ path: path.join(OUT, `HATA-kutular-${from}-${to}.png`) });
      throw new Error(`tarih kutuları yazılamadı: ${JSON.stringify(b)} ↔ ${from} – ${to}`);
    }
    // 17:19 ikinci koşu: kutular doğru yazıldı ama 'Ön İzle'ye basılmadı → tablo ve üstteki aralık yazısı 'Bu Yıl'da kaldı (01.01.2026 – 31.12.2026),
    // 30.06 sayıları geçersizdi (ders 3, 4: ekranda okunan aralık doğrulanmadan sayı okunmaz). Şimdi: Ön İzle → üstteki aralık yazısı istenen aralığı gösterene kadar bekle → API isteği de aynı aralık.
    const gun = iso => iso.split("-").reverse().join(".");
    await page.click(`${RC} [data-rc-run]`);
    await page.waitForFunction(([sel, a, z]) => { const s = document.querySelector(`${sel} .hof-rc-scope`)?.textContent || ""; return s.includes(a) && s.includes(z); }, [RC, gun(from), gun(to)], { timeout: 30000 })
      .catch(async e => { await page.screenshot({ path: path.join(OUT, `HATA-aralik-${from}-${to}.png`) }); throw e; });
    await settle();
  };
  let no = 1;
  const shotRc = async name => { no += 1; await page.locator(TOP).screenshot({ path: path.join(OUT, `${String(no).padStart(2, "0")}-${name}.png`) }); };
  for (const [id, pick, label] of [["mizan", row => row[1] === NAME, "Cari Mizanı"], ["hesap-mizani", row => row[0] === "120", "Hesap Planı Mizanı"]]) {
    await openRc(id);
    for (const to of ["2026-06-30", "2026-11-30"]) {
      await range("2026-01-01", to);
      const t = await table();
      const row = (t?.rows || []).find(pick) || null;
      const api = lastApi(id);
      if (!api || !api.url.includes(to)) throw new Error(`${id}: son API isteği istenen aralıkta değil (${api?.url}) ↔ ${to}`);
      const apiRow = (api?.data?.rows || []).find(pick) || null;
      await shotRc(`${id}-${to}`);
      const b = await boxes();
      b.aralikYazisi = await page.evaluate(sel => document.querySelector(`${sel} .hof-rc-scope`)?.textContent || null, RC);
      result.ekran[`${id}|${to}`] = { kutular: b, basliklar: t?.heads, satir: row, alt: t?.foot, apiSatir: apiRow, api: api?.url };
      say(`${label} 01.01–${to} · kutular ${b.from} – ${b.to} · aralık yazısı ${b.aralikYazisi} · başlık ${JSON.stringify(t?.heads)} · satır ${JSON.stringify(row)} · API satır ${JSON.stringify(apiRow)} · alt ${JSON.stringify(t?.foot)} · ${api?.url}`);
    }
  }
  // 3) Cari Ekstre (01.01–30.11) — cari seçici klavyeyle
  await openRc("cari-ekstre");
  await page.click(`${RC} [data-account-slot] [data-acc-query]`);
  await typeHuman("Haziran");
  await page.waitForSelector(`${RC} [data-account-slot] li[data-id]`, { timeout: 15000 });
  await page.keyboard.press("Enter");
  await settle();
  // 30.06 kesiti de (Cari Mizanı 30.06 ile aynı dönem — cari tarafının kendi içinde tutarlılığı: mizanın Alacak'ı = ekstrenin satırları)
  for (const to of ["2026-11-30", "2026-06-30"]) {
    await range("2026-01-01", to);
    const ekstre = await table();
    const api = lastApi("cari-ekstre");
    if (!api || !api.url.includes(to)) throw new Error(`cari-ekstre: son API isteği istenen aralıkta değil (${api?.url}) ↔ ${to}`);
    await shotRc(`cari-ekstre-${to}`);
    const acilis = (ekstre?.rows || []).filter(row => row.some(cell => /Açılış/.test(cell)));
    const apiAcilis = (api?.data?.rows || []).filter(row => /Açılış/.test(String(row[1])));
    const aralikYazisi = await page.evaluate(sel => document.querySelector(`${sel} .hof-rc-scope`)?.textContent || null, RC);
    result.ekran[`cariEkstre|${to}`] = { aralikYazisi, basliklar: ekstre?.heads, satirlar: ekstre?.rows, alt: ekstre?.foot, acilis, apiAcilis, api: api?.url };
    say(`Cari Ekstre 01.01–${to} · aralık yazısı ${aralikYazisi} · başlık ${JSON.stringify(ekstre?.heads)} · satır sayısı ${ekstre?.rows?.length} · açılış satırları ${JSON.stringify(acilis)} · API açılış ${JSON.stringify(apiAcilis)} · alt ${JSON.stringify(ekstre?.foot)} · ${api?.url}`);
    for (const row of ekstre?.rows || []) say(`   ekstre: ${JSON.stringify(row)}`);
  }
  result.sayfaHatalari = errors;
  say(`sayfa hataları: ${errors.length ? JSON.stringify(errors).slice(0, 600) : "yok"}`);
  await context.close();
} finally {
  await browser.close();
  await side.server.close();
  fs.writeFileSync(path.join(OUT, "sonuc.json"), JSON.stringify(result, null, 1));
  fs.writeFileSync(path.join(OUT, "gunluk.txt"), log.join("\n") + "\n");
  fs.rmSync(root, { recursive: true, force: true });
}
