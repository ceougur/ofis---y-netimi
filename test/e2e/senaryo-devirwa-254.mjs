// 2.5.4 devirwa EKRANDAN (S-C5C-9 = A; iş emri kabul hücreleri 12 ve 21) — yıl sonu devri uygulanınca toplu WhatsApp gönderimi durur. İŞ AKIŞI: 002 şirketinde 3 kişilik ekstre gönderimi
// arayüzden başlatılır (günlük sınır 1 → 1 kişi alır, 2 kişi bekler) → Yönetim → Yıl Sonu Devri baştan sona → Gönderimler → iş ayrıntısı → Yeni Gönderim → Gönder (2 Kişi).
// Beklenen (elle): ön denetim uyarısı "Devir uygulanınca …" (1 iş, 2 kişi); iş "Durduruldu", neden cümlesi, yalnız Kapat; yeni gönderimde 2 kişi; sonunda 3 kişide 1'er ileti.
// Düzenek: gerçek program + yerel sahte Meta (ders 30), sahte saat 05.01.2027 (ders 13), işçi elle sürülür (ders 20), en üstteki pencere (ders 39).
// Çalıştırma: node test/e2e/senaryo-devirwa-254.mjs   (EKRAN_DIR=<klasör>). Çıkış: "N geçti, M kaldı" (kaldıysa 1).
import "../fixtures/surec-saati-sabah.mjs";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { ADMIN_PASSWORD } from "../helpers.mjs";
import { apiOf } from "../banka-210-ortak.mjs";
import { NOW, basicScenario } from "../fixtures/devir-d4b2-ortak.mjs";
import { PNID, TOKEN, URLS, WABA, startWa } from "../whatsapp-248-ortak.mjs";
import { withRealDate } from "../fixtures/gercek-saat.mjs";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const OUT = process.env.EKRAN_DIR || path.join(path.dirname(fileURLToPath(import.meta.url)), "artifacts", "senaryo-devirwa-254");
mkdirSync(OUT, { recursive: true });
const MODAL = ".hof-modal-backdrop.is-visible";
const TOP = `${MODAL}:nth-last-child(1 of ${MODAL})`;
let passed = 0;
let failed = 0;
const ok = (cond, what) => {
  if (cond) passed += 1;
  else failed += 1;
  console.log(`  ${cond ? "✓" : "✗"} ${what}`);
};

const ctx = await startWa({ now: NOW, maxCompanies: 2 });
const browser = await chromium.launch({ env: { ...process.env, LANG: "tr_TR.UTF-8" } });
let page = null;
try {
  const must = async (label, pending) => {
    const res = await pending;
    if (res.status !== 200) throw new Error(`${label}: ${res.status} ${JSON.stringify(res.data).slice(0, 400)}`);
    return res.data.data;
  };
  const second = (await must("002", ctx.api.post("/api/companies", { name: "Devir Ekran", select: false }))).company;
  const u = url => `${url}?hofCompany=${encodeURIComponent(second.id)}`;
  await must("bağlantı", ctx.api.put(u(URLS.conn), { phoneNumberId: PNID, wabaId: WABA, token: TOKEN }));
  await must("onay", ctx.api.put(u(URLS.ack), { ack: true }));
  await must("ofis", ctx.api.put(u("/api/admin/office"), { name: "Devir Ekran" }));
  await must("sınama", ctx.api.post(u(`${URLS.conn}/test`), {}));
  await must("şablonlar", ctx.api.post(u("/api/workspace/whatsapp/templates/ensure"), {}));
  await basicScenario(apiOf(ctx.api), second.id);
  const phones = [];
  for (const [name, tail] of [["Ayşe Demir", "01"], ["Burak Kaya", "02"], ["Cem Ak", "03"]]) {
    const acc = await must(name, ctx.api.post(u("/api/workspace/accounts"), { name, phone: `0532 777 00 ${tail}`, type: "customer" }));
    await must(`${name} borç`, ctx.api.post(u(`/api/workspace/accounts/${acc.id}/entries`), { kind: "debt", amount: "100", date: "2027-01-02", note: "Ocak satışı" }));
    phones.push(`+905327770${"0"}${tail}`);
  }
  await must("sınır 1", ctx.api.put(u(URLS.sending), { dailyCap: 1 }));

  const context = await browser.newContext({ viewport: { width: 1366, height: 960 }, locale: "tr-TR" });
  await withRealDate(() => context.clock.setFixedTime(new Date(NOW.time)));
  // Program dışına istek YOK (Meta, wa.me …): çıkmaya çalışan istek kesilir ve sayılır.
  const external = [];
  await context.route(url => !["127.0.0.1", "localhost"].includes(url.hostname), route => (external.push(route.request().url()), route.abort()));
  page = await context.newPage();
  context.on("page", other => external.push(`yeni pencere ${other.url()}`));
  page.setDefaultTimeout(30000);
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  const shot = name => page.screenshot({ path: path.join(OUT, `${name}.png`) });
  const text = sel => page.$eval(sel, node => node.textContent.replace(/\s+/g, " ").trim()).catch(() => "");
  const base = ctx.server.base;
  await page.goto(`${base}/`);
  await page.fill("#hof-auth input[name=username]", "admin");
  await page.fill("#hof-auth input[name=password]", ADMIN_PASSWORD);
  await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]);
  await page.waitForSelector("#hof-sidecard", { timeout: 60000 });
  // Şirket seçimi: programın kendi seçme ucu (menüdeki şirket satırının çağırdığı), sonra sayfa yenilenir.
  const selected = await page.evaluate(async id => (await fetch("/api/companies/select", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id }) })).status, second.id);
  ok(selected === 200, `002 seçildi (${selected})`);
  await page.goto(`${base}/`);
  await page.waitForSelector("#hof-sidecard", { timeout: 60000 });

  const openWhatsapp = async () => {
    await page.click('#hof-sidecard [data-action="accounts"]');
    await page.waitForSelector(`${TOP} [data-status="all"]`);
    await page.click(`${TOP} [data-status="all"]`);
    await page.waitForFunction(sel => document.querySelectorAll(`${sel} tr[data-account]`).length >= 4, TOP);
    await page.click(`${TOP} input[data-select-all]`);
    await page.click(`${TOP} [data-act="waStatement"]`);
    await waitPreview();
  };
  const waitPreview = async () => {
    await page.waitForSelector(`${TOP} [data-wa-api] [data-wa-api-send]`, { state: "attached" });
    await page.waitForFunction(sel => {
      const box = document.querySelector(`${sel} [data-wa-api]`);
      return box && box.querySelector('[data-wa-api-count="sendable"]') && !box.querySelector("[data-wa-api-loading]") && !/Önizleme hazırlanıyor/.test(box.querySelector("[data-wa-api-why]")?.textContent || "");
    }, TOP);
  };
  const send = async () => {
    await page.click(`${TOP} [data-wa-api-send]`);
    await page.waitForSelector(`${TOP} [data-answer="yes"]`, { state: "visible" });
    console.log(`  [soru] "${await text(`${TOP} .hof-modal-title`)}" → Evet (gönderim onayı)`);
    await page.click(`${TOP} [data-answer="yes"]`);
    await page.waitForSelector(`${TOP} [data-wa-batch]`);
  };

  // ---------- 1. Gönderim: 1 kişi alır, 2 kişi sınırda ----------
  await openWhatsapp();
  ok((await text(`${TOP} [data-wa-api-send]`)) === "Gönder (3 Kişi)", `ilk gönderim: ${await text(`${TOP} [data-wa-api-send]`)}`);
  await send();
  await ctx.drain();
  ok(ctx.messages().length === 1, `sahte Meta'ya 1 ileti (${ctx.messages().length})`);
  await page.waitForSelector(`${TOP} [data-wa-api-limited]`);
  await shot("01-suren-is");

  // ---------- 2. Yıl Sonu Devri baştan sona ----------
  await page.goto(`${base}/admin.html#devir`);
  await page.waitForSelector("#adm-devir [data-devir-basla]");
  await page.click("#adm-devir [data-devir-basla]");
  await page.waitForSelector('#adm-devir [data-devir-sihirbaz][data-adim="1"]');
  await page.click("#adm-devir [data-devir-ileri]");
  await page.waitForSelector("#adm-devir [data-devir-on-denetim]", { timeout: 60000 });
  const denetim = await text("#adm-devir [data-devir-on-denetim]");
  ok(/WhatsApp Gönderimi Durdurulacak/.test(denetim) && /1 toplu WhatsApp gönderimi bitmedi \(1 süren\); 2 kişiye ileti henüz gitmedi/.test(denetim), "ön denetim: 1 iş, 2 kişi");
  ok(/Devir uygulanınca bu gönderimler Durduruldu \(Devir\) olur ve kendiliğinden sürmez; iletisi gitmemiş kişiler almamış sayılır/.test(denetim) && !/Devir başlarken/.test(denetim), "ön denetim cümlesi: 'Devir uygulanınca …'");
  await page.getByText("WhatsApp Gönderimi Durdurulacak").first().scrollIntoViewIfNeeded();
  await shot("02-on-denetim");
  await page.click("#adm-devir [data-devir-ileri]");
  await page.waitForSelector('#adm-devir [data-devir-sihirbaz][data-adim="3"]');
  await page.check('#adm-devir input[name="devir-option"][value="borc-alacak"]');
  await page.click("#adm-devir [data-devir-ileri]");
  await page.waitForSelector('#adm-devir [data-devir-sihirbaz][data-adim="4"]');
  await page.waitForSelector("#adm-devir [data-devir-rapor]", { timeout: 60000 });
  await page.click("#adm-devir [data-devir-ileri]");
  await page.waitForSelector('#adm-devir [data-devir-sihirbaz][data-adim="5"]');
  ok((await page.$eval("#adm-devir [data-devir-onay-kod]", node => node.value)) === "002", "onay kutusu 002 ile dolu");
  await page.click("#adm-devir [data-devir-ileri]");
  await page.waitForSelector('#adm-devir [data-devir-sonuc="tamam"]', { timeout: 240000 });
  await shot("03-devir-tamam");
  await ctx.drain();
  ok(ctx.messages().length === 1, `devirden sonra kendiliğinden ileti yok (${ctx.messages().length})`);

  // ---------- 3. Gönderimler → iş ayrıntısı ----------
  await page.goto(`${base}/`);
  await page.waitForSelector("#hof-sidecard", { timeout: 60000 });
  await openWhatsapp();
  await page.click(`${TOP} [data-wa-api-list]`);
  await page.waitForSelector(`${TOP} tr[data-wa-api-open]`);
  ok((await page.$$(`${TOP} tr[data-wa-api-open]`)).length === 1 && (await text(`${TOP} tr[data-wa-api-open] .hof-wa-api-state`)) === "Durduruldu", "Gönderimler: 1 iş, durum Durduruldu");
  await shot("04-gonderimler");
  await page.click(`${TOP} tr[data-wa-api-open]`);
  await page.waitForSelector(`${TOP} [data-wa-batch]`);
  ok((await text(`${TOP} [data-wa-batch-state]`)) === "Durduruldu", "ayrıntı: Durduruldu");
  const detay = await text(`${TOP} [data-wa-batch]`);
  ok(detay.includes("Durduruldu (Devir): yıl sonu devri uygulandı; gönderilmemiş kişilere gönderilmedi. Gerekirse yeni gönderim başlatın."), "ayrıntı: neden cümlesi");
  const states = await page.$$eval(`${TOP} tr[data-wa-job]`, rows => rows.map(row => row.dataset.waJobState).sort());
  ok(JSON.stringify(states.filter(state => state !== "skipped")) === JSON.stringify(["accepted", "stopped", "stopped"]), `kişiler: ${states.join(", ")}`);
  const buttons = await page.$$eval(`${TOP} [data-wa-batch] .hof-wa-actions button`, nodes => nodes.map(node => node.textContent.trim()));
  ok(JSON.stringify(buttons) === JSON.stringify(["Kapat"]), `yalnız Kapat düğmesi (${buttons.join(", ")})`);
  await shot("05-is-ayrintisi");

  // ---------- 4. Yeni Gönderim → Gönder (2 Kişi) ----------
  await must("sınır 100", ctx.api.put(u(URLS.sending), { dailyCap: 100 }));
  await page.click(`${TOP} [data-wa-api-list]`);
  await page.click(`${TOP} [data-wa-api-new]`);
  await waitPreview();
  ok((await text(`${TOP} [data-wa-api-send]`)) === "Gönder (2 Kişi)", `yeni gönderim: ${await text(`${TOP} [data-wa-api-send]`)}`);
  await shot("06-yeni-gonderim");
  await send();
  await ctx.drain();
  await page.waitForFunction(sel => Number(document.querySelector(`${sel} [data-wa-count="accepted"] b`)?.textContent || 0) === 2, TOP);
  const per = phones.map(phone => ctx.messages().filter(item => item.to === phone).length);
  ok(JSON.stringify(per) === "[1,1,1]", `kişi başına ileti 1 (${per.join(", ")}; toplam ${ctx.messages().length})`);
  await shot("07-yeni-gonderim-bitti");
  ok(external.length === 0, `program dışına istek / pencere yok (${external.join(" | ")})`);
  ok(errors.length === 0, `sayfa hatası yok (${errors.join(" | ")})`);
} catch (error) {
  ok(false, `yarıda kaldı: ${error?.message || error}`);
  await page?.screenshot({ path: path.join(OUT, "hata.png") }).catch(() => {});
} finally {
  await browser.close();
  await ctx.close();
}
console.log(`\n${passed} geçti, ${failed} kaldı`);
process.exitCode = failed ? 1 : 0;
