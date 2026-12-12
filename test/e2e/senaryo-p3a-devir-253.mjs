// 2.5.3 P3a — EKRAN: devir görünüm paketi (SAYI DEĞİŞMEZ) kullanıcının gördüğü yerde; masaüstü (1366) ve dar ekran (390 px) ekran görüntüleri.
//   B 211 (1): Denetle son denetimde durunca Ön İzleme'nin Devir Raporu 'Devri Durduran Neden: Yok' DEMEZ — nedenin cümlesi raporda.
//   B 211 (2): Hareketler Kod sütununda iç tablo adı yok.
//   B 222: Yıl Sonu Devri kartı 390 px'te sayfayı yana taşırmaz (belge genişliği ≤ 390); rapor tablosu kendi kutusunda kayar.
//   B 223 / B 225: Devir Tamamlandı'da ve Geri Al penceresinde yedek okunur adla, TEK saatle.
//   B 233: salt okunur arşivde ödeme / tahsilat hatırlatma bandı yok.
//   B 221: Muhasebe kullanıcısı arşiv şeridinde 'Devir Raporu' bağlantısını görür, rapor 200 açılır; devir işlemleri 403.
//   Ders 57: arşiv şeridindeki yeni 'Devir Raporu' bağlantısı komşusu 'Çalışma Yılına Dön' ile aynı yazı ailesi / punto / yükseklik / çerçeve (hesaplanmış stil).
// Sayılar API'den / veri tabanından (ders 3); sahte saat 05.01.2027 (ders 13); lisans servisi yok (ders 30); en üstteki pencere (ders 39).
// DERS 59 — HANGİ YANLIŞ KOD BU TESTİ GEÇERDİ?
//   - Nedeni yalnız Denetle sonuç kutusunda gösterip raporu ön denetimle bırakan kod (taban): rapor kutusunda 'Devir Denetimi Tutmadı' aranır, Özet satırında 'Yok' YOK beklenir.
//   - Kartı dar ekranda sabit genişlikte bırakan kod (taban 522 px): belge genişliği 390'ı geçmez beklenir.
//   - Yedek adını ham dosya adıyla ya da iki saatle yazan kod: 'Z-devir-oncesi' YOK, tek HH:MM beklenir.
//   - Arşivde hatırlatmayı süzmeyen kod: 'gecikti' / 'ödeme yapılmadı' bandı YOK beklenir (veri: 2026'da vadesi geçmiş açık borç VAR — ön koşul API'den).
// Çalıştırma: LANG=tr_TR.UTF-8 node test/e2e/senaryo-p3a-devir-253.mjs   (EKRAN_DIR=<klasör>; DEPO=<eski kod kopyası> — ÖNCE görüntüleri için)
import "../fixtures/surec-saati-sabah.mjs";
import fs, { mkdtempSync, writeFileSync } from "node:fs";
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
const hooks = (await imp("server/routes/devir.mjs")).__devirUygulamaTest;

const OUT = process.env.EKRAN_DIR || path.join(HERE, "artifacts", "senaryo-p3a-devir-253");
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
const PASS = "Prova-Admin-2026!";
const PASS_M = "Muhasebe-Kisi-2026!";
const NOW_ISO = "2027-01-05T10:00:00+03:00";
const NOW = { time: NOW_ISO, fixed: true };
const root = mkdtempSync(path.join(process.env.TMPDIR || tmpdir(), "destekofis-p3a-"));
const startXlsx = path.join(root, "baslangic.xlsx");
writeFileSync(startXlsx, buildXlsx([{ name: "Kayıtlar", columns: ["Ad Soyad", "Telefon"], rows: [{ "Ad Soyad": "Örnek Kişi", Telefon: "0532 000 00 09" }] }], { title: "Kayıtlar" }));

const options = { dataDir: path.join(root, "data"), backupDir: path.join(root, "backups"), logLevel: "warn", scheduleBackups: false, now: NOW, env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0" }, license: { enforce: false, machineId: "0123456789abcdef0123456789abcdef" } };
let app = null;
let port = 0;
let restarts = 0;
async function open() {
  app = createApp({ ...options });
  app.onRestartRequest(async () => {
    restarts += 1;
    await app.close();
    await open();
  });
  ({ port } = await app.listen(port, "127.0.0.1"));
}
await open();
const BASE = `http://127.0.0.1:${port}`;

const browser = await chromium.launch({ env: { ...process.env, LANG: "tr_TR.UTF-8" } });
const newContext = async (viewport = { width: 1366, height: 960 }) => {
  const ctx = await browser.newContext({ viewport, locale: "tr-TR", deviceScaleFactor: 1 });
  await ctx.clock.setFixedTime(new Date(NOW_ISO));
  await ctx.addInitScript(() => {
    document.addEventListener("DOMContentLoaded", () => document.head.appendChild(Object.assign(document.createElement("style"), { textContent: "#hof-license-bar,.hof-license-notice{display:none!important}" })));
  });
  return ctx;
};
const context = await newContext();
const MODAL = ".hof-modal-backdrop.is-visible";
const TOP = `${MODAL}:nth-last-child(1 of ${MODAL})`;
const page = await context.newPage();
page.setDefaultTimeout(30000);
const errors = [];
page.on("pageerror", error => errors.push(`pageerror ${error.message}`));
const shot = (name, p = page, fullPage = false) => p.screenshot({ path: path.join(OUT, `${name}.png`), fullPage });
const apiOn = p => (method, url, body) =>
  p.evaluate(
    async ([method, url, body]) => {
      const res = await fetch(url, { method, headers: body ? { "content-type": "application/json" } : {}, body: body ? JSON.stringify(body) : undefined });
      const json = await res.json().catch(() => null);
      return { status: res.status, data: json && "ok" in json ? (json.data ?? json) : json };
    },
    [method, url, body],
  );
const api = apiOn(page);
const must = async (label, promise) => {
  const res = await promise;
  if (res.status !== 200) throw new Error(`${label}: ${res.status} ${JSON.stringify(res.data).slice(0, 400)}`);
  return res.data;
};
let passed = 0;
let failed = 0;
const ok = (cond, label) => {
  if (cond) passed += 1;
  else failed += 1;
  console.log(`  ${cond ? "✓" : "✗"} ${label}`);
};
const text = (sel, p = page) => p.$eval(sel, node => node.textContent.replace(/\s+/g, " ").trim()).catch(() => "");
const alintila = (yer, value) => console.log(`CUMLE ${JSON.stringify({ tz: process.env.TZ || "", yer, metin: value })}`);
/** Belgenin ve en geniş öğelerin genişliği (dar ekran taşması). */
const widthReport = p =>
  p.evaluate(() => {
    const vw = document.documentElement.clientWidth;
    const wide = [...document.querySelectorAll("#adm-devir *")]
      .map(node => ({ node, r: node.getBoundingClientRect() }))
      .filter(({ r }) => r.width > 0 && r.right > vw + 1)
      .slice(0, 6)
      .map(({ node, r }) => `${node.tagName.toLowerCase()}${node.className && typeof node.className === "string" ? `.${node.className.trim().split(/\s+/).join(".")}` : ""}${[...node.attributes].filter(a => a.name.startsWith("data-")).map(a => `[${a.name}]`).join("")} sağ=${Math.round(r.right)}`);
    return { vw, scroll: document.documentElement.scrollWidth, wide };
  });
/** Yıl Sonu Devri durum kartı 390 px'te (B 222): belge genişliği + ekran görüntüsü; sonra masaüstüne döner. */
const durum390 = async (ad, label) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(400);
  const w = await widthReport(page);
  console.log(`  [ölçüm] 390 px ${label}: belge ${w.scroll} / görünür ${w.vw}; taşanlar: ${w.wide.join(" · ") || "yok"}`);
  ok(w.scroll <= 390, `390 px ${label}: sayfa yana taşmaz (belge genişliği ${w.scroll})`);
  await shot(ad, page, true);
  await page.setViewportSize({ width: 1366, height: 960 });
};
const toPreview = async () => {
  await page.goto(`${BASE}/admin.html#devir`);
  await page.waitForSelector("#adm-devir [data-devir-basla]");
  await durum390("00-390-durum", "Yıl Sonu Devri (devirsiz durum)");
  await page.click("#adm-devir [data-devir-basla]");
  await page.waitForSelector('#adm-devir [data-devir-sihirbaz][data-adim="1"]');
  await page.click("#adm-devir [data-devir-ileri]");
  await page.waitForSelector("#adm-devir [data-devir-on-denetim]", { timeout: 60000 });
  await page.click("#adm-devir [data-devir-ileri]");
  await page.waitForSelector('#adm-devir [data-devir-sihirbaz][data-adim="3"]');
  await page.check('#adm-devir input[name="devir-option"][value="borc-alacak"]');
  const secenek = await text('#adm-devir [data-devir-sihirbaz][data-adim="3"]');
  alintila("secenek-metinleri", secenek);
  await page.click("#adm-devir [data-devir-ileri]").catch(() => {});
  await page.waitForSelector('#adm-devir [data-devir-sihirbaz][data-adim="4"]');
  await page.waitForSelector("#adm-devir [data-devir-rapor]", { timeout: 60000 });
};
try {
  await page.goto(`${BASE}/`);
  await page.fill("#hof-auth input[name=username]", "admin");
  await page.fill("#hof-auth input[name=password]", PASS);
  await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]);
  await page.waitForSelector("#hof-start .hof-drop");
  await (await page.$("#hof-start .hof-drop input[type=file]")).setInputFiles(startXlsx);
  await page.waitForSelector(`${MODAL} .hof-mapping`, { timeout: 30000 });
  await Promise.all([page.waitForEvent("load", { timeout: 30000 }), page.click(`${MODAL} [data-mode="replace"]`)]);
  await page.waitForSelector("#hof-sidecard", { timeout: 60000 });

  // Veri (KDV'siz): kasa açılışı; 'Gama Yapı' 2026'da vadesi geçmiş açık borç (arşivde hatırlatma ön koşulu); 'Deniz Yapı' borç + tahsilat.
  await must("kasa açılışı", api("POST", "/api/workspace/cash/opening", { amount: "50000", date: "2026-01-01" }));
  const g = (await must("gama", api("POST", "/api/workspace/accounts", { name: "Gama Yapı", type: "customer" }))).id;
  await must("gama borç", api("POST", `/api/workspace/accounts/${g}/entries`, { kind: "debt", amount: "750", date: "2026-01-10", dueDate: "2026-01-15", note: "Ocak borcu" }));
  const c = (await must("deniz", api("POST", "/api/workspace/accounts", { name: "Deniz Yapı", type: "customer" }))).id;
  await must("deniz borç", api("POST", `/api/workspace/accounts/${c}/entries`, { kind: "debt", amount: "1000", date: "2026-12-10", note: "Aralık borcu" }));
  await must("deniz tahsilat", api("POST", `/api/workspace/accounts/${c}/entries`, { kind: "in", amount: "500", date: "2026-12-20", method: "cash", cashForce: true }));

  // ---------- B 211: Denetle son denetimde durur → rapor nedeni gösterir ----------
  await toPreview();
  const raporOnce = await text("#adm-devir [data-devir-rapor]");
  ok(/Devri Durduran Neden\s*Yok/.test(raporOnce) || /Devri Durduran Neden Yok/.test(raporOnce), "ön koşul: Denetle'den önce rapor 'Devri Durduran Neden: Yok'");
  hooks.boz = "kasa";
  await page.click("#adm-devir [data-devir-dene]");
  await page.click(`${TOP} [data-answer="yes"]`);
  await page.waitForSelector("#adm-devir [data-devir-dene-sonuc]", { timeout: 120000 });
  hooks.boz = "";
  await page.waitForFunction(() => /Devir Denetimi Tutmadı/.test(document.querySelector("#adm-devir [data-devir-rapor]")?.textContent || ""), null, { timeout: 15000 }).catch(() => {});
  const rapor = await text("#adm-devir [data-devir-rapor]");
  const ozet = (rapor.match(/Devri Durduran Neden[^A-ZÇĞİÖŞÜ]{0,3}[^·|]{0,60}/) || [""])[0];
  alintila("rapor-ozet-durma", ozet);
  ok(/Devir Denetimi Tutmadı/.test(rapor), "rapor kutusunda 'Devir Denetimi Tutmadı'");
  ok(/1 neden \(Devri Durduran Nedenler bölümünde\)/.test(rapor), `Özet satırı nedeni sayar (“${ozet}”)`);
  ok(!/(cash_entries|account_entries|stock_moves|ledger_vouchers|invoice_lines|fin_events|plan_entries)/.test(rapor), "Hareketler: iç tablo adı yok");
  ok(/Kasa Hareketleri/.test(rapor), "Hareketler: 'Kasa Hareketleri'");
  await page.$eval("#adm-devir [data-devir-rapor]", node => node.scrollIntoView({ block: "start" }));
  await shot("01-masaustu-rapor-durma");

  // ---------- B 222: 390 px ----------
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(400);
  const w4 = await widthReport(page);
  console.log(`  [ölçüm] 390 px adım 4: belge ${w4.scroll} / görünür ${w4.vw}; taşanlar: ${w4.wide.join(" · ") || "yok"}`);
  ok(w4.scroll <= 390, `390 px adım 4: sayfa yana taşmaz (belge genişliği ${w4.scroll})`);
  await page.$eval("#adm-devir [data-devir-sihirbaz]", node => node.scrollIntoView({ block: "start" }));
  await shot("02-390-adim4");
  await page.$eval("#adm-devir [data-devir-rapor]", node => node.scrollIntoView({ block: "start" }));
  await shot("03-390-rapor");
  await page.setViewportSize({ width: 1366, height: 960 });

  // ---------- Devir (kanca boş) ----------
  await page.click("#adm-devir [data-devir-dene]");
  await page.click(`${TOP} [data-answer="yes"]`);
  await page.waitForFunction(() => /Denetim Tamam/.test(document.querySelector("#adm-devir [data-devir-dene-sonuc]")?.textContent || ""), null, { timeout: 120000 });
  const rapor2 = await text("#adm-devir [data-devir-rapor]");
  ok(!/Devir Denetimi Tutmadı/.test(rapor2), "ikinci Denetle tamam → rapordan eski neden kalktı");
  await page.click("#adm-devir [data-devir-ileri]");
  await page.waitForSelector('#adm-devir [data-devir-sihirbaz][data-adim="5"]');
  await page.click("#adm-devir [data-devir-ileri]");
  await page.waitForSelector('#adm-devir [data-devir-sonuc="tamam"]', { timeout: 240000 });
  ok(restarts === 1, `devir tamam, program bir kez yeniden başladı (${restarts})`);
  const sonuc = await text("#adm-devir [data-devir-sonuc]");
  const yedekSatiri = (sonuc.match(/[^.]{0,40}Yedek[^.]{0,80}/) || [""])[0];
  alintila("devir-tamam-yedek", yedekSatiri);
  ok(!/Z-devir-oncesi/.test(sonuc) && /\d{2}\.\d{2}\.\d{4} \d{2}:\d{2} — Devir Öncesi Yedek \(2026\)/.test(sonuc), `Devir Tamamlandı: okunur yedek adı (“${yedekSatiri}”)`);
  await shot("04-masaustu-sonuc");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(400);
  const w5 = await widthReport(page);
  console.log(`  [ölçüm] 390 px sonuç: belge ${w5.scroll}; taşanlar: ${w5.wide.join(" · ") || "yok"}`);
  ok(w5.scroll <= 390, `390 px Devir Tamamlandı: sayfa yana taşmaz (${w5.scroll})`);
  await shot("05-390-sonuc");
  await page.setViewportSize({ width: 1366, height: 960 });

  // ---------- B 233 + B 221 (şerit) + ders 57: salt okunur arşiv ----------
  const vade = await must("vade (arşiv)", api("GET", "/api/workspace/accounts?hofArchive=2026"));
  ok(Boolean(vade), "ön koşul: arşiv okunuyor");
  const [arsiv] = await Promise.all([context.waitForEvent("page"), page.click('#adm-devir [data-devir-sonuc] [data-devir-arsiv-ac="2026"]')]);
  arsiv.setDefaultTimeout(30000);
  arsiv.on("pageerror", error => errors.push(`arşiv pageerror ${error.message}`));
  await arsiv.waitForSelector("#hof-archive-bar", { timeout: 60000 });
  await arsiv.waitForSelector("#hof-archive-bar [data-archive-devir-rapor]", { timeout: 10000 }).catch(() => {});
  await arsiv.waitForTimeout(1500);
  const link = await arsiv.$("#hof-archive-bar [data-archive-devir-rapor]");
  ok(Boolean(link), "arşiv şeridi: 'Devir Raporu' bağlantısı");
  if (link) {
    const style = sel => arsiv.$eval(sel, node => { const s = getComputedStyle(node); const r = node.getBoundingClientRect(); return { aile: s.fontFamily, punto: s.fontSize, kalinlik: s.fontWeight, yukseklik: Math.round(r.height), cerceve: `${s.borderTopWidth} ${s.borderTopStyle}`, radius: s.borderTopLeftRadius, ust: Math.round(r.top) }; });
    const a = await style("#hof-archive-bar [data-archive-devir-rapor]");
    const b = await style("#hof-archive-bar [data-working-year]");
    console.log(`  [stil] Devir Raporu ${JSON.stringify(a)} | Çalışma Yılına Dön ${JSON.stringify(b)}`);
    ok(a.aile === b.aile && a.punto === b.punto && a.kalinlik === b.kalinlik && Math.abs(a.yukseklik - b.yukseklik) <= 1 && a.cerceve === b.cerceve && a.radius === b.radius && Math.abs(a.ust - b.ust) <= 2, "ders 57: 'Devir Raporu' komşusuyla aynı görünür");
    const href = await link.getAttribute("href");
    const pdf = await arsiv.evaluate(async url => (await fetch(url)).status, href);
    ok(pdf === 200, `şeritteki Devir Raporu açılır (${pdf})`);
  }
  // Hatırlatma bandı (sağ alttaki açılır bildirim) ve zilin listesi: arşivdeki kalem için 'TAHSİLAT ALINMADI / ÖDEME YAPILMADI · N GÜN GECİKTİ' çıkmaz.
  await arsiv.waitForTimeout(2500);
  const bant = await arsiv.evaluate(() => [...document.querySelectorAll(".hof-notice-eyebrow, .hof-notice")].map(node => node.textContent.replace(/\s+/g, " ").trim()).filter(t => /GECİKTİ|ALINMADI|YAPILMADI/i.test(t)).join(" | "));
  const zil = await arsiv.evaluate(() => document.querySelector(".hof-bell-badge")?.textContent?.trim() || "");
  console.log(`  [arşiv] bant: “${bant || "yok"}”; zil rozeti: “${zil || "yok"}”`);
  ok(!bant, `arşivde ödeme hatırlatma bandı yok (${bant || "yok"})`);
  await arsiv.screenshot({ path: path.join(OUT, "06-masaustu-arsiv.png") });
  await arsiv.close();

  // ---------- B 225: Geri Al penceresi — yedek tek saatle ----------
  await page.goto(`${BASE}/admin.html#devir`);
  await page.waitForSelector("#adm-devir [data-devir-durum], #adm-devir [data-devir-sonuc]", { timeout: 60000 });
  if (!(await page.$("#adm-devir [data-devir-durum]"))) await page.click("#adm-devir [data-devir-sonuc] [data-devir-durum-don]").catch(() => {});
  await page.waitForSelector("#adm-devir [data-devir-geri-al]");
  await durum390("06b-390-durum-arsivli", "Yıl Sonu Devri (arşivli durum)");
  await page.click("#adm-devir [data-devir-geri-al]");
  await page.waitForSelector(`${TOP} [data-devir-geri-al-form]`);
  await page.waitForTimeout(800);
  const pencere = await text(TOP);
  const yedek = (pencere.match(/Dönülecek Yedek.{0,120}/) || [""])[0];
  alintila("geri-al-yedek", yedek);
  ok(/Dönülecek Yedek/.test(pencere) && (yedek.match(/\d{2}:\d{2}/g) || []).length === 1 && !/Z-devir-oncesi/.test(yedek), `Geri Al: yedek tek saatle, okunur (“${yedek}”)`);
  await page.screenshot({ path: path.join(OUT, "07-masaustu-geri-al.png") });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(OUT, "08-390-geri-al.png") });
  await page.setViewportSize({ width: 1366, height: 960 });
  await page.keyboard.press("Escape");

  // ---------- B 221: Muhasebe ----------
  await must("muhasebe kullanıcısı", api("POST", "/api/admin/users", { username: "muhasebe1", name: "Muhasebe Bir", role: "muhasebe", password: PASS_M, mustChangePassword: false }));
  const ctxM = await newContext();
  const pageM = await ctxM.newPage();
  pageM.setDefaultTimeout(20000);
  pageM.on("pageerror", error => errors.push(`muhasebe pageerror ${error.message}`));
  await pageM.goto(`${BASE}/`);
  await pageM.fill("#hof-auth input[name=username]", "muhasebe1");
  await pageM.fill("#hof-auth input[name=password]", PASS_M);
  await Promise.all([pageM.waitForEvent("load"), pageM.click('#hof-auth button[type="submit"]')]);
  await pageM.waitForSelector("#hof-sidecard", { timeout: 60000 });
  const apiM = apiOn(pageM);
  const okuma = await apiM("GET", "/api/admin/devir/rapor?company=sirket-001&year=2026");
  ok(okuma.status === 200 && Array.isArray(okuma.data?.rapor?.rows), `Muhasebe: Devir Raporu okunur (${okuma.status})`);
  for (const [method, url, body] of [["GET", "/api/admin/devir/archives"], ["POST", "/api/admin/devir/preview", { company: "sirket-001", cutoff: "2026-12-31", option: "borc-alacak" }], ["POST", "/api/admin/devir/geri-al", { company: "sirket-001" }], ["GET", "/api/admin/devir/backups"]]) {
    const res = await apiM(method, url, body);
    ok(res.status === 403, `Muhasebe: ${method} ${url} → ${res.status}`);
  }
  await pageM.goto(`${BASE}/?arsiv=2026&sirket=sirket-001`);
  await pageM.waitForSelector("#hof-archive-bar", { timeout: 60000 }).catch(() => {});
  await pageM.waitForTimeout(1500);
  ok(Boolean(await pageM.$("#hof-archive-bar [data-archive-devir-rapor]")), "Muhasebe: arşiv şeridinde 'Devir Raporu'");
  await pageM.screenshot({ path: path.join(OUT, "09-muhasebe-arsiv.png") });
  await ctxM.close();

  ok(errors.length === 0, `sayfa hatası yok (${errors.join(" | ").slice(0, 300)})`);
} catch (error) {
  failed += 1;
  console.log(`  ✗ beklenmeyen: ${error.stack || error.message}`);
  await shot("hata").catch(() => {});
} finally {
  await browser.close();
  await app.close().catch(() => {});
  fs.rmSync(root, { recursive: true, force: true });
}
console.log(`\nsenaryo-p3a-devir-253: ${passed} denetim geçti, ${failed} başarısız`);
process.exit(failed ? 1 : 0);
