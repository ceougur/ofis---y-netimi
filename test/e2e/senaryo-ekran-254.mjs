// Senaryo 2.5.4 `ekran` paketi, arayüzden (iş emri docs/devir/2.5.4-DEVAM/ekran-girdi.md, kabul hücreleri 1–26; 27–28 bağımsız kontrolün bulguları):
//  A. "Toplam …" ve "Veri Sağlığı" kartları kalktı; kalan iki kart tek ince satır; kart yoksa satır da yok, takvim yukarı kayar.
//  B. Veri Sağlığı tablo başlığındaki küçük düğmede (sayı = açık sekmenin uyarı grupları + Akıllı Denetim uyarıları).
//  C. Tek sekmeli sayfada sekme kutusu görünmez; sekme adı ve kalemi tablo başlığında.
//  D. "Görev Ata" menüden kalktı, Görevler penceresinin içinde.
//  E. Firma bilgisi denemenin ilk açılışında da sorulur (tarayıcı tarafı; sunucu tarafı test/ekran-bilgi-254.test.mjs).
// Çalıştırma: node --disable-warning=ExperimentalWarning test/e2e/senaryo-ekran-254.mjs
import { processClock } from "../fixtures/surec-saati-sabah.mjs";
import fs, { mkdtempSync, rmSync } from "node:fs";
import { generateKeyPairSync } from "node:crypto";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { createApp } from "../../server/app.mjs";
import { createReferenceLicenseService } from "../../tools/lib/license-service.mjs";
import { KUTULARI_KUCULT, SAYFA_DUGMESI } from "./ana-ekran-yardimci.mjs";

const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), "artifacts", "senaryo-ekran-254");
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
const PASS = "Prova-Admin-2026!";
const USER_PASS = "Personel-2026!";
const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const MODAL = ".hof-modal-backdrop.is-visible";
const TOP = `${MODAL}:nth-last-child(1 of ${MODAL})`;
const dmy = days => {
  const d = new Date(processClock.now() + days * DAY);
  return `${String(d.getDate()).padStart(2, "0")}.${String(d.getMonth() + 1).padStart(2, "0")}.${d.getFullYear()}`;
};
const iso = days => dmy(days).split(".").reverse().join("-");

let passed = 0;
let failed = 0;
const ok = (cond, what) => {
  if (cond) passed += 1;
  else failed += 1;
  console.log(`  ${cond ? "✓" : "✗"} ${what}`);
  return Boolean(cond);
};
let current = null;
async function cell(name, fn) {
  console.log(`\n■ Hücre ${name}`);
  try {
    await fn();
  } catch (error) {
    ok(false, `hücre yarıda kaldı: ${String(error.message || error).split(/\r?\n/).slice(0, 3).join(" ")}`);
    await current?.screenshot({ path: path.join(OUT, `hata-${name.split(" ")[0].replace(/[^0-9a-z-]/gi, "")}.png`) }).catch(() => {});
  }
}
let shotNo = 0;
const shot = async (page, name) => {
  shotNo += 1;
  await page.waitForTimeout(250);
  await page.screenshot({ path: path.join(OUT, `${String(shotNo).padStart(2, "0")}-${name}.png`) });
};

const browser = await chromium.launch();
const errors = [];
async function openPage(base, { username = "admin", password = PASS, width = 1904, height = 1040, init = null } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, locale: "tr-TR" });
  const page = await context.newPage();
  if (init) await page.addInitScript(init);
  page.on("pageerror", error => errors.push(`${username}: pageerror ${error.message}`));
  page.on("console", message => {
    if (message.type() === "error" && !/api\/auth\/me|Failed to load resource/.test(`${message.location().url} ${message.text()}`)) errors.push(`${username}: ${message.text()}`);
  });
  await page.goto(`${base}/`);
  await page.fill("#hof-auth input[name=username]", username);
  await page.fill("#hof-auth input[name=password]", password);
  await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]);
  await page.waitForSelector("#hof-sidecard", { timeout: 30000 });
  current = page;
  return page;
}
const call = (page, url, body, method = body ? "POST" : "GET") =>
  page.evaluate(
    async ([url, body, method]) => {
      const response = await fetch(url, { method, headers: body ? { "content-type": "application/json" } : {}, body: body ? JSON.stringify(body) : undefined });
      const json = await response.json().catch(() => ({}));
      return { status: response.status, data: json.ok ? json.data : json };
    },
    [url, body, method],
  );
const must = async promise => {
  const answer = await promise;
  if (answer.status !== 200) throw new Error(`istek ${answer.status}: ${JSON.stringify(answer.data).slice(0, 200)}`);
  return answer.data;
};

// ---------- Veri ----------
const NAMES = ["Ayşe Kara", "Burak Koç", "Cem Demir", "Derya Şahin", "Emre Yıldız", "Fatma Çelik", "Gökhan Aydın", "Hale Kaya", "İrem Polat", "Jale Uçar"];
const person = i => `${NAMES[i % 10].split(" ")[0]} ${NAMES[(i * 3 + Math.floor(i / 10)) % 10].split(" ")[1]} ${String.fromCharCode(65 + i)}`;
const phone = i => `0532 ${String(100 + i)} 11 ${String(10 + i)}`;
const DATA = {
  // Hücre 1: kart çıkarmayan tek kayıt.
  arac: [{ name: "Araçlar", matrix: [["Plaka", "Marka", "Model"], ["34 ABC 123", "Ford", "Transit"]] }],
  // Hücre 2, 10, 11: dört kart (tutar, son tarih, durum, sorumlu); 1.450 × (1 + … + 24) = 435.000; 3 kayıt 7 gün içinde.
  dort: [
    {
      name: "Dosyalar",
      matrix: [
        ["Müşteri", "Telefon", "Tutar", "Son Ödeme Tarihi", "Durum", "Sorumlu"],
        ...Array.from({ length: 24 }, (_, i) => [person(i), phone(i), `${(1450 * (i + 1)).toLocaleString("tr-TR")} TL`, dmy(i < 3 ? 2 + i : 60 + i), i % 4 ? "Açık" : "Kapalı", ["Av. Deniz Yıldırım", "Av. Selin Acar", "Av. Murat Tekin"][i % 3]]),
      ],
    },
  ],
  // Hücre 3: yalnız Durum (12 Açık, 5 Kapalı, 3 Beklemede).
  durum: [{ name: "İşler", matrix: [["Müşteri", "Durum"], ...Array.from({ length: 20 }, (_, i) => [person(i), i < 12 ? "Açık" : i < 17 ? "Kapalı" : "Beklemede"])] }],
  // Hücre 4: tek bulgu, bilgi düzeyi (bir geçersiz telefon).
  telefon: [{ name: "Rehber", matrix: [["Müşteri", "Telefon"], ...Array.from({ length: 20 }, (_, i) => [person(i), i === 7 ? "0532 12" : phone(i)])] }],
  // Hücre 5–7: 1. sekmede 1 uyarı grubu (yinelenen no) + 1 bilgi grubu (telefon) + 1 tutarsız satır (Kalan); 2. sekme temiz ve kartsız.
  iki: [
    {
      name: "Taksitler",
      matrix: [
        ["Dosya No", "Müşteri", "Telefon", "Toplam Tutar", "Ödenen", "Kalan"],
        ...Array.from({ length: 24 }, (_, i) => {
          const total = 10000 + i * 500;
          const paid = 2000 + i * 100;
          return [i === 9 ? "2026/8" : `2026/${i}`, person(i), i === 5 ? "0532 12" : phone(i), total, paid, total - paid + (i === 15 ? 700 : 0)];
        }),
      ],
    },
    { name: "Araçlar", matrix: [["Plaka", "Marka", "Model"], ...Array.from({ length: 6 }, (_, i) => [`34 AB ${100 + i}`, ["Ford", "Fiat", "Opel", "Audi", "Seat", "Kia"][i], `Model ${String.fromCharCode(65 + i)}`])] },
  ],
};
async function load(page, name, sheets) {
  const staged = await must(call(page, "/api/workspace/dataset/stage", { kind: "excel", fileName: `${name}.xlsx`, sheets }));
  await must(call(page, "/api/workspace/dataset/commit", { stageId: staged.stageId, mode: "session", name }));
  // Program kendini yeni veriye yeniler; açılış baştan yapılır (yarıda kalan istek olmasın).
  await page.waitForTimeout(1500);
  await reopen(page);
}
async function reopen(page, { rows = true } = {}) {
  await page.goto("about:blank");
  await page.goto(`${page.base}/`, { waitUntil: "load" });
  await page.waitForSelector("#hof-sidecard", { timeout: 30000 });
  if (rows) await page.waitForSelector(".dynamic-table tbody tr", { timeout: 30000 });
  // Analiz geldi mi: düğme görünür (eski kodda düğme yok; beklenen farkı denetimler söyler).
  await page.waitForFunction(() => Boolean(window.HOF?.insight?.()), null, { timeout: 30000 });
  await page.waitForTimeout(900);
}
const pickTab = async (page, label) => {
  await page.click(`.category-bar .category-tab[title="${label}"]`);
  await page.waitForFunction(name => window.HOF.activeTab() === name, label, { timeout: 8000 });
  await page.waitForTimeout(400);
};
const health = page =>
  page.evaluate(() => {
    const node = document.getElementById("hof-toolbar-health");
    return node ? { count: node.querySelector(".hof-toolbar-count")?.textContent ?? "", title: node.title, aria: node.getAttribute("aria-label"), cls: node.className } : null;
  });
const layout = page =>
  page.evaluate(() => {
    const box = selector => {
      const node = document.querySelector(selector);
      if (!node) return null;
      const r = node.getBoundingClientRect();
      return { top: r.top + scrollY, bottom: r.bottom + scrollY, left: r.left, right: r.right, width: r.width, height: r.height, hidden: getComputedStyle(node).visibility === "hidden" };
    };
    const shown = selector => {
      const node = document.querySelector(selector);
      return Boolean(node) && node.getClientRects().length > 0;
    };
    // 2.5.6: sekmeler tablonun başlık satırında; .category-bar yerleşimde kutusuzdur (display: contents) → görünen sekmeye bakılır.
    return { pulse: box("#hof-pulse"), strip: box("#hof-summary"), band: box(".hof-payment-promises"), pages: box("#hof-pages .hof-pages-open"), heading: box(".cases-panel > .panel-heading"), panel: box(".cases-panel"), pager: box("#hof-pager"), rows: box(".dynamic-table tbody"), bar: shown(".category-bar .category-tab"), note: shown("#hof-missing-note"), overflow: document.documentElement.scrollWidth > innerWidth + 1 };
  });
const cardsOf = page => page.$$eval("#hof-summary .hof-summary-card", nodes => nodes.map(node => ({ id: node.dataset.kpi, text: node.innerText.replace(/\s+/g, " ").trim(), top: Math.round(node.getBoundingClientRect().top), height: node.getBoundingClientRect().height })));
const title = page => page.$eval(`${TOP} .hof-modal-title`, node => node.textContent.trim());
const depth = page => page.$$eval(MODAL, nodes => nodes.length);
const closeAll = async page => {
  for (let i = 0; i < 6 && (await page.$(MODAL)); i += 1) {
    await page.click(`${TOP} .hof-modal-close, ${TOP} [data-close]`);
    await page.waitForTimeout(250);
  }
};
const near = (a, b, tolerance = 2) => Math.abs(a - b) <= tolerance;

const root = mkdtempSync(path.join(tmpdir(), "destekofis-ekran254-"));
const apps = [];
try {
  const app = createApp({ dataDir: path.join(root, "data"), backupDir: path.join(root, "backups"), logLevel: "error", scheduleBackups: false, env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0" }, license: { enforce: false, machineId: "a1b2c3d4e5f60718293a4b5c6d7e8f90" } });
  apps.push(app);
  const { port } = await app.listen(0, "127.0.0.1");
  const BASE = `http://127.0.0.1:${port}`;
  const admin = await openPage(BASE);
  admin.base = BASE;
  // Tahsilat Takvimi şeridi görünsün: 3 gün sonra vadeli bir çek.
  const customer = (await must(call(admin, "/api/workspace/accounts", { name: "Yılmaz İnşaat", type: "customer", phone: "0532 111 22 33" }))).id;
  await must(call(admin, "/api/workspace/cheques", { direction: "in", instrument: "cheque", accountId: customer, drawer: "Yılmaz İnşaat", amount: 7500, issueDate: iso(0), dueDate: iso(3), serialNo: "ALN-1", bank: "Garanti" }));
  const users = {};
  for (const [username, name, grants] of [["ayse", "Ayşe Personel", { add: [], remove: ["records.export"] }], ["veli", "Veli Atayan", { add: ["tasks.create"], remove: [] }]]) {
    users[username] = (await must(call(admin, "/api/admin/users", { username, name, role: "personel", password: USER_PASS, mustChangePassword: false }))).id;
    await must(call(admin, `/api/admin/users/${users[username]}`, { grants }, "PATCH"));
  }

  // ---------- A ve B ----------
  await cell("1 — kart çıkarmayan tek kayıtlı tablo: satır yok, takvim kutuların 12 px altında", async () => {
    await load(admin, "Araç Listesi", DATA.arac);
    await admin.waitForSelector(".hof-payment-promises", { timeout: 15000 });
    let view = await layout(admin);
    ok(!view.strip, "özet satırı yok");
    // 2.5.6 yapım tasarımı §2: takvim ("strip") kutuların hemen altında; koyu alanın tek aralığı 12 px (önceden 18).
    ok(near(view.band.top - view.pulse.bottom, 12), `ANLIK DURUM altı → Takvim üstü ${Math.round(view.band.top - view.pulse.bottom)} px (12)`);
    ok(Boolean(await health(admin)), "Veri Sağlığı düğmesi kartsız tabloda da var");
    await shot(admin, "1-kartsiz-tablo");
    await admin.click(KUTULARI_KUCULT); // 2.5.6: "Kutuları Küçült" üst satırda
    await admin.waitForTimeout(500);
    const small = await layout(admin);
    ok(small.pulse.height < view.pulse.height && near(small.band.top - small.pulse.bottom, 12), `küçültülmüş ANLIK DURUM (${Math.round(view.pulse.height)} → ${Math.round(small.pulse.height)} px): ara ${Math.round(small.band.top - small.pulse.bottom)} px (12)`);
    await admin.click(KUTULARI_KUCULT);
  });

  await cell("13 — tek Excel sekmesi: kutu yok, ad ve kalem tablo başlığında; ad değişir", async () => {
    let view = await layout(admin);
    ok(!view.bar, "sekme kutusu görünmüyor");
    // 2.5.6 yapım tasarımı §2 ("pages" kabı): sayfa düğmesi tablonun üstünde ayrı şerit değil, tablo başlığıyla aynı satırda ve kartın içinde.
    const mid = box => box.top + box.height / 2;
    ok(!view.note && near(mid(view.pages), mid(view.heading), 3) && view.pages.top >= view.panel.top && view.pages.left >= view.panel.left && view.pages.bottom <= view.rows.top, `sayfa düğmesi tablo başlığı satırında (orta ${Math.round(mid(view.pages))} / ${Math.round(mid(view.heading))})`);
    const head = await admin.evaluate(() => {
      const single = document.querySelector(".cases-panel > .panel-heading > :first-child > .hof-tab-single");
      const mid = node => { const r = node.getBoundingClientRect(); return r.top + r.height / 2; };
      return single && { name: single.querySelector(".hof-tab-name").textContent, full: single.querySelector(".hof-tab-name").title, pencil: Boolean(single.querySelector("#hof-tab-edit")), gap: Math.round(single.querySelector(".hof-tab-name").getBoundingClientRect().left - document.querySelector("#hof-pages .hof-pages-open").getBoundingClientRect().right), mids: [mid(document.querySelector("#hof-pages .hof-pages-open")), mid(single.querySelector(".hof-tab-name")), mid(single.querySelector("#hof-tab-edit"))] };
    });
    ok(head?.name === "Araçlar" && head.full === "Araçlar" && head.pencil, `başlıkta sekme adı ve kalem: ${JSON.stringify(head)}`);
    // 2.5.6 K2 / K4: görünen başlık sayfa düğmesinin yazısıdır (tablo başlığı ekran okuyucuda); sekme adı onun sağında, üstüne binmez.
    ok(Math.max(...head.mids) - Math.min(...head.mids) <= 3 && head.gap >= 0, `sayfa düğmesi, sekme adı ve kalem tek satırda (${head.mids.map(Math.round)}; ara ${head.gap} px)`);
    await admin.click(".hof-tab-single #hof-tab-edit");
    await admin.fill(`${TOP} input[name="name"]`, "Filo");
    await admin.click(`${TOP} button[type="submit"]`);
    await admin.waitForFunction(() => document.querySelector(".hof-tab-single .hof-tab-name")?.textContent === "Filo", null, { timeout: 10000 });
    const analysis = await must(call(admin, "/api/workspace/insight"));
    ok(JSON.stringify(analysis.analysis.kpis.order) === '["Filo"]', `sunucuda yeni ad: ${JSON.stringify(analysis.analysis.kpis.order)}`);
    await shot(admin, "13-tek-sekme-baslikta");
  });

  await cell("16 — tek sekmede Yeni Kayıt: sekmenin kolonları, kayıt o sekmeye yazılır", async () => {
    await admin.click("#hof-toolbar-new");
    await admin.waitForSelector(`${TOP} .hof-record-grid`);
    const fields = await admin.$$eval(`${TOP} .hof-record-grid .hof-field > span`, nodes => nodes.map(node => node.textContent.replace(/\s*\*\s*$/, "").trim()));
    ok(fields.join("|") === "Kayıt Adı|Plaka|Marka|Model", `alanlar (en üstte Kayıt Adı kutusu — müşteri isteği 3): ${fields.join(" | ")}`);
    await admin.locator(`${TOP} .hof-record-grid .hof-field`, { hasText: "Plaka" }).locator("input, textarea").first().fill("06 EK 254");
    await admin.click(`${TOP} button[type="submit"]`);
    await admin.waitForFunction(() => [...document.querySelectorAll(".dynamic-table tbody tr")].some(row => row.textContent.includes("06 EK 254")), null, { timeout: 10000 });
    const row = await admin.evaluate(() => (window.HOF.data?.rows || []).find(item => Object.values(item).includes("06 EK 254"))?.__sheet);
    ok(row === "Filo", `kaydın sekmesi: ${row}`);
    ok(!(await layout(admin)).bar, "kutu gizli kaldı");
  });

  await cell("14 — Boş Sayfa eklenince kutu döner, silinince yeniden gizlenir", async () => {
    await admin.evaluate(() => fetch("/api/workspace/free", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name: "Notlarım" }) }));
    await reopen(admin);
    await pickTab(admin, "Filo").catch(() => {});
    let view = await layout(admin);
    const tabs = await admin.$$eval(".category-bar > .category-tabs:not(.hof-category-tabs) > .category-tab", nodes => nodes.map(node => node.title));
    ok(view.bar && tabs.length === 2, `kutu iki sekmeyle döndü: ${tabs.join(" | ")}`);
    ok(!(await admin.$(".hof-tab-single")) && Boolean(await admin.$(".category-bar .category-tab.active + #hof-tab-edit, .category-bar .category-tab.active ~ #hof-tab-edit")), "başlıktaki ad kalktı, kalem pilin yanında");
    await shot(admin, "14-iki-sekme");
    await pickTab(admin, "Notlarım");
    await admin.click("#hof-tab-edit");
    await admin.click(`${TOP} [data-remove]`);
    await admin.click(`${TOP} [data-answer="yes"]`);
    await admin.waitForFunction(() => window.HOF.tabLabels().length === 1, null, { timeout: 15000 });
    await admin.waitForTimeout(800);
    view = await layout(admin);
    ok(!view.bar && (await admin.textContent(".hof-tab-single .hof-tab-name").catch(() => "")) === "Filo", "silinince kutu yeniden gizli, ad yine başlıkta (sayfa yenilenmeden)");
  });

  await cell("15 — tek sekmesi serbest sayfa: kutu ve kalem bugünkü gibi durur", async () => {
    await admin.evaluate(() => fetch("/api/workspace/free", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name: "Defterim" }) }));
    await reopen(admin);
    await pickTab(admin, "Filo");
    await admin.click("#hof-tab-edit");
    await admin.click(`${TOP} [data-remove]`);
    await admin.click(`${TOP} [data-answer="yes"]`);
    await admin.waitForFunction(() => window.HOF.tabLabels().length === 1 && document.body.classList.contains("hof-free-mode"), null, { timeout: 15000 });
    await admin.waitForTimeout(800);
    ok((await layout(admin)).bar && (await admin.isVisible(".category-bar #hof-tab-edit")) && !(await admin.$(".hof-tab-single")), "serbest sayfada kutu ve kalem görünür, başlığa ad yazılmadı");
    await shot(admin, "15-serbest-tek-sekme");
  });

  await cell("2 — dört kartlık tablo: iki kart tablonun alt satırında, tek ince satır", async () => {
    await load(admin, "Dosya Listesi", DATA.dort);
    const cards = await cardsOf(admin);
    ok(cards.length === 2 && cards.map(card => card.id).join() === "money,deadline", `kartlar: ${cards.map(card => card.id).join()}`);
    ok(cards.length === 2 && /^Tutar Toplamı ₺435\.000\b/.test(cards[0].text) && /^Son Ödeme Tarihi · 7 Gün İçinde 3\b/.test(cards[1].text), `metin: ${cards.map(card => card.text).join(" || ")}`);
    ok(cards.length === 2 && cards[0].top === cards[1].top && cards.every(card => card.height >= 26 && card.height <= 30), `tek satır, yükseklik ${cards.map(card => Math.round(card.height))}`);
    const view = await layout(admin);
    // 2.5.6 (GECIS-PLANI §3): özetler tablonun alt satırına indi; kutular ile takvimin arası kartlı tabloda da 12 px (önceden 76). Alt satırda sayfalama ile aynı hizada, üstüne binmeden.
    ok(near(view.band.top - view.pulse.bottom, 12), `ANLIK DURUM → Takvim ${Math.round(view.band.top - view.pulse.bottom)} px (12; önceden 76)`);
    ok(view.strip.top >= view.pages.bottom && view.strip.bottom <= view.panel.bottom + 1 && near(view.strip.top + view.strip.height / 2, view.pager.top + view.pager.height / 2, 4) && view.strip.right <= view.pager.left + 1, `özetler kartın alt satırında, sayfalamanın solunda (${Math.round(view.strip.right)} ≤ ${Math.round(view.pager.left)})`);
    await shot(admin, "2-iki-kart");
  });

  await cell("12 — aramada sonuç yok: ince satır ve düğme yerinde", async () => {
    await admin.fill(".search-field input", "zzz-yok-böyle-kayıt");
    await admin.waitForFunction(() => !document.querySelector(".dynamic-table tbody tr") || window.HOF.tableWindow?.total === 0, null, { timeout: 8000 });
    await admin.waitForTimeout(500);
    ok((await cardsOf(admin)).length === 2 && Boolean(await health(admin)) && (await admin.isVisible("#hof-toolbar-health")), "arama boşken kartlar ve düğme duruyor");
    await admin.fill(".search-field input", "");
    await admin.waitForSelector(".dynamic-table tbody tr");
  });

  await cell("8 — başlık düğmeleri: sıra, boy, yazı; 3 sn'de ≤ 4 DOM değişimi", async () => {
    const row = await admin.evaluate(() =>
      [...document.querySelectorAll(".cases-panel > .panel-heading > button")].map(node => {
        const cs = getComputedStyle(node);
        const box = node.getBoundingClientRect();
        return { name: node.id || (node.classList.contains("hof-density") ? "density" : node.getAttribute("aria-label")), top: Math.round(box.top), width: Math.round(box.width), height: Math.round(box.height), radius: cs.borderRadius, border: cs.borderTopWidth + cs.borderTopStyle, color: cs.borderTopColor, font: cs.fontFamily };
      }),
    );
    // 2.5.6 K5: Yeni Kayıt en sağda, Dışa Aktar solunda; Tab sırası görünenle aynı (DOM sırası okunur).
    ok(row.map(item => item.name).join("|") === "hof-toolbar-health|Verileri yenile|density|hof-toolbar-export|hof-toolbar-new", `sıra: ${row.map(item => item.name).join(" | ")}`);
    ok(row.every(item => item.height === 36 && item.top === row[0].top && item.radius === "10px"), `hepsi 36 px (2.5.6 çizim ölçüsü; önceden 34), aynı hizada: ${row.map(item => item.height)}`);
    const [button, , , exporter] = row;
    ok(button?.name === "hof-toolbar-health" && button.width === 36 && button.border === exporter.border && button.color === exporter.color && button.font === exporter.font, `Veri Sağlığı komşusuyla aynı çerçeve ve yazı ailesi (${button?.width} × ${button?.height})`);
    const churn = await admin.evaluate(
      () =>
        new Promise(resolve => {
          let count = 0;
          const observer = new MutationObserver(list => list.forEach(item => (count += item.addedNodes.length + item.removedNodes.length)));
          for (const node of [document.querySelector(".cases-panel > .panel-heading"), document.querySelector(".cases-panel > .panel-heading > :first-child"), document.querySelector(".main-shell .content-wrap"), document.getElementById("hof-summary"), document.getElementById("hof-toolbar-health")]) if (node) observer.observe(node, { childList: true });
          setTimeout(() => (observer.disconnect(), resolve(count)), 3000);
        }),
    );
    ok(churn <= 4, `3 sn'de ${churn} DOM değişimi`);
  });

  await cell("10 — Veri Sağlığı → Özet Kartları Raporu", async () => {
    await admin.click("#hof-toolbar-health", { timeout: 5000 });
    await admin.waitForSelector(`${TOP} .hof-fixes`);
    const order = await admin.$eval(`${TOP} [data-card-report]`, node => Boolean(node.compareDocumentPosition(node.closest(".hof-modal").querySelector("[data-fixes]")) & Node.DOCUMENT_POSITION_FOLLOWING) && node.textContent.trim());
    ok(order === "Özet Kartları Raporu", `bağlantı Toplu Düzeltmeler'den önce: ${order}`);
    await shot(admin, "10-veri-sagligi");
    await admin.click(`${TOP} [data-card-report]`);
    await admin.waitForFunction(() => document.querySelectorAll(".hof-modal-backdrop.is-visible").length === 2);
    const report = await admin.$eval(`${TOP}`, node => node.innerText.replace(/\s+/g, " "));
    ok(/“Dosyalar” Özeti/.test(report) && /24 kayıt/.test(report) && (report.match(/yalnızca raporda/g) || []).length === 2, `açık sekmenin raporu, 3. ve 4. kart yalnızca raporda: ${report.slice(560, 900)}`);
    await admin.keyboard.press("Escape");
    await admin.waitForFunction(() => document.querySelectorAll(".hof-modal-backdrop.is-visible").length === 1);
    ok(/^Veri Sağlığı:/.test(await title(admin)), "rapor kapanınca Veri Sağlığı'na dönülür");
    await closeAll(admin);
  });

  await cell("11 — 1366 × 768 ve 390 px", async () => {
    for (const [width, height] of [[1366, 768], [390, 844]]) {
      await admin.setViewportSize({ width, height });
      await admin.waitForTimeout(700);
      const cards = await cardsOf(admin);
      const view = await layout(admin);
      const head = await admin.evaluate(() => {
        const nodes = [...document.querySelectorAll(".cases-panel > .panel-heading > button")].filter(node => node.getClientRects().length);
        const mids = nodes.map(node => { const r = node.getBoundingClientRect(); return r.top + r.height / 2; });
        const label = document.querySelector("#hof-pages .hof-pages-open-name").getBoundingClientRect(); // 2.5.6 K2: görünen ad sayfa düğmesinde
        const heading = document.querySelector(".cases-panel > .panel-heading").getBoundingClientRect();
        // Ad kısalabilir ama okunur kalır (≥ 60 px); değer hiç kesilmez.
        const names = [...document.querySelectorAll("#hof-summary .hof-summary-label")].map(node => Math.round(node.getBoundingClientRect().width));
        const values = [...document.querySelectorAll("#hof-summary .hof-summary-value")].map(node => node.clientWidth > 0 && node.scrollWidth <= node.clientWidth + 1);
        return { count: nodes.length, spread: Math.max(...mids) - Math.min(...mids), title: Math.round(label.width), inside: nodes.every(node => node.getBoundingClientRect().right <= heading.right + 1), names, values };
      });
      ok(cards.length === 2 && cards[0].top === cards[1].top && cards.every(card => card.height >= 26 && card.height <= 30) && head.names.every(size => size >= 60) && head.values.every(Boolean), `${width} px: iki kart tek satırda, ad (${head.names} px) ve değer görünür`);
      ok(!view.overflow, `${width} px: sayfa yana taşmıyor`);
      ok(head.count === 5 && head.spread <= 2 && head.inside && head.title >= 40, `${width} px: beş düğme tek hizada, sayfa düğmesinde ad ${head.title} px`);
      await shot(admin, `11-genislik-${width}`);
    }
    await admin.setViewportSize({ width: 1904, height: 1040 });
  });

  await cell("27 — uzun ad: sayfa düğmesindeki ad kesilmez, yer yetmezse Dışa Aktar yalnız simge olur", async () => {
    const head = () =>
      admin.evaluate(() => {
        const box = node => (node?.getClientRects().length ? node.getBoundingClientRect() : { width: 0, right: 0 });
        const title = document.querySelector("#hof-pages .hof-pages-open-name"); // 2.5.6 K2: tablonun adı sayfa düğmesinde
        const exporter = document.getElementById("hof-toolbar-export");
        const heading = document.querySelector(".cases-panel > .panel-heading");
        const tab = document.querySelector(".cases-panel .hof-tab-name");
        const range = document.createRange();
        range.selectNodeContents(title);
        return { cut: Math.max(0, Math.ceil(range.getBoundingClientRect().width - title.getBoundingClientRect().width - 0.05)), tab: Math.round(box(tab).width), label: Math.round(box(exporter.querySelector("span")).width), exporter: Math.round(box(exporter).width), tabCut: tab?.getClientRects().length ? Math.max(0, tab.scrollWidth - tab.clientWidth) : 0, pencil: Math.round(box(document.querySelector(".cases-panel #hof-tab-edit")).width), tip: exporter.title, inside: box(heading.lastElementChild).right <= box(heading).right + 1 };
      });
    await admin.setViewportSize({ width: 1366, height: 768 });
    await admin.waitForTimeout(500);
    const short = await head();
    // 2.5.6 (GECIS-PLANI §3): "dar ekranda Dışa Aktar da simge olur"; başlık satırında artık sayfa düğmesi ve arama da var.
    ok(short.cut <= 0 && short.tabCut <= 0 && short.label === 0 && short.exporter === 36 && short.tip.length > 10, `1366 px, kısa ad: ad tam, Dışa Aktar simge ve adı ipucunda (${JSON.stringify(short)})`);
    await load(admin, "2026 Müşteri Takip Listesi", [{ ...DATA.dort[0], name: "Müşteriler" }]);
    for (const [width, text] of [[1366, false], [1536, false], [1904, true], [480, false], [1366, false]]) {
      await admin.setViewportSize({ width, height: 900 });
      await admin.waitForTimeout(500);
      const now = await head();
      // Telefon eninde yazı zaten yoktur; ad en çok bir iki harf kısalır.
      ok(now.cut <= (width === 480 ? 24 : 0) && now.inside && now.pencil === 26, `${width} px: ad ${width === 480 ? "neredeyse tam" : "tam"} (${now.cut}), kalem ve düğmeler yerinde`);
      ok(text ? now.label > 40 : now.label === 0 && now.exporter === 36 && now.tip.length > 10, `${width} px: Dışa Aktar ${text ? "yazısıyla" : "simge, adı ipucunda"} (${now.exporter} px)`);
      ok(now.tab === 0 || (now.tab >= 40 && now.tabCut <= 0), `${width} px: sekme adı ya okunur ya hiç yazılmaz (${now.tab} px)`);
      if (width === 1366 || width === 1904) await shot(admin, `27-uzun-ad-${width}`);
    }
    // Aynı kararı verip durur: başlığın sınıfı ve düğmenin eni 2 sn boyunca değişmez.
    const flips = await admin.evaluate(
      () =>
        new Promise(resolve => {
          let count = 0;
          const observer = new MutationObserver(list => (count += list.length));
          observer.observe(document.querySelector(".cases-panel > .panel-heading"), { attributes: true, attributeFilter: ["class"] });
          setTimeout(() => (observer.disconnect(), resolve(count)), 2000);
        }),
    );
    ok(flips === 0, `durgun başlıkta hâl değişmiyor (${flips})`);
    await admin.setViewportSize({ width: 1904, height: 1040 });
  });

  await cell("28 — serbest sayfada Veri Sağlığı düğmesi sayfanın kendi başlığında", async () => {
    let free = await must(call(admin, "/api/workspace/free", { name: "Müşterilerim" }));
    const url = `/api/workspace/free/${free.id}`;
    free = await must(call(admin, url));
    if (free.rows.length < 12) await must(call(admin, `${url}/rows`, { index: free.rows.length, count: 12 - free.rows.length }));
    free = await must(call(admin, url));
    for (const [index, name] of ["Müşteri", "Telefon", "Tutar"].entries()) await must(call(admin, `${url}/columns/${free.columns[index].id}`, { name }, "PUT"));
    const cells = Array.from({ length: 12 }, (_, i) => [person(i), i === 5 || i === 6 ? "0532 12" : phone(i), String(1000 * (i + 1))]).flatMap((row, r) => row.map((value, c) => ({ row: free.rows[r].id, col: free.columns[c].id, value, raw: value })));
    await must(call(admin, `${url}/cells`, { cells }, "PUT"));
    await reopen(admin);
    await pickTab(admin, "Müşterilerim");
    const seen = await admin.waitForSelector("#hof-free #hof-toolbar-health", { timeout: 8000 }).then(() => true, () => false);
    ok(seen, "düğme serbest sayfanın başlığında görünüyor");
    const look = await admin.evaluate(() => {
      const style = node => { const s = getComputedStyle(node); const r = node.getBoundingClientRect(); return [Math.round(r.height), Math.round(r.top), s.borderTopColor, s.borderRadius, s.backgroundColor].join(" "); };
      const list = [...document.querySelectorAll("#hof-free .hof-free-corner-tools > button")];
      return { order: list.map(node => node.id || node.dataset.act).join("|"), same: new Set(list.filter(node => node.classList.contains("hof-free-icon")).map(style)).size === 1, copies: document.querySelectorAll("#hof-toolbar-health").length };
    });
    ok(look.order === "help|hof-toolbar-health|wide|more" && look.copies === 1, `sıra: ${look.order}`);
    ok(look.same, "boyu, çerçevesi ve hizası komşu simgelerle aynı");
    await shot(admin, "28-serbest-sayfa");
    await admin.click("#hof-toolbar-health", { timeout: 5000 });
    await admin.waitForSelector(`${TOP} .hof-fixes, ${TOP} [data-card-report]`, { timeout: 8000 });
    ok(/^Veri Sağlığı: Orta/.test(await title(admin)), `açık serbest sayfanın denetimi: ${await title(admin)}`);
    await closeAll(admin);
    await pickTab(admin, "Müşteriler");
    ok(await admin.evaluate(() => document.getElementById("hof-toolbar-health")?.parentNode.classList.contains("panel-heading")), "tabloya dönünce düğme tablo başlığında");
    await must(call(admin, url, null, "DELETE"));
  });

  await cell("3 — yalnız Durum kolonu: '12 Açık' ince satırda, Kapalı → 5 kayıt", async () => {
    await load(admin, "İş Listesi", DATA.durum);
    const cards = await cardsOf(admin);
    ok(cards.length === 1 && /^Durum 12 Açık\b/.test(cards[0].text) && cards[0].height <= 50, `kart: ${cards.map(card => card.text).join(" || ")}`);
    await admin.click('#hof-summary [data-kpi="status"]', { timeout: 5000 });
    await admin.click(`${TOP} [data-value="Kapalı"]`);
    await admin.waitForSelector(`${TOP} [data-detail]:not([hidden]) .hof-record-list li`);
    ok((await admin.$$(`${TOP} [data-detail] .hof-record-list li`)).length === 5, "Kapalı → 5 kayıt");
    await closeAll(admin);
  });

  await cell("4 — tek bulgu geçersiz telefon (bilgi): sayı yazılmaz", async () => {
    await load(admin, "Telefon Rehberi", DATA.telefon);
    const state = await health(admin);
    ok(state?.count === "", `düğmede sayı yok (“${state?.count}”)`);
    ok(/^Veri Sağlığı: (İyi|Orta|Zayıf) · %\d+\n1 bulgu$/.test(state?.title || ""), `ipucu: ${JSON.stringify(state?.title)}`);
    ok(state?.aria === state?.title.replace("\n", " · "), `ekran okuyucu adı: ${state?.aria}`);
  });

  await cell("5 — iki sekme: sayı 2 → 1", async () => {
    await load(admin, "Taksit ve Araç", DATA.iki);
    await pickTab(admin, "Taksitler");
    const first = await health(admin);
    ok(first?.count === "2" && first.title.endsWith("\n1 uyarı · 2 bulgu · 1 akıllı denetim bulgusu"), `1. sekme: ${JSON.stringify(first)}`);
    await shot(admin, "5-sekme-1");
    await pickTab(admin, "Araçlar");
    const second = await health(admin);
    ok(second?.count === "1" && second.title === "Veri Sağlığı: İyi · %100\n1 akıllı denetim bulgusu", `2. sekme: ${JSON.stringify(second)}`);
    ok(/is-good/.test(second?.cls || ""), "renk açık sekmenin puanından (iyi → yeşil)");
  });

  await cell("6 — sekme geçişinde sayfa zıplamaz", async () => {
    const topOf = () => admin.$eval('.category-bar .category-tab[title="Araçlar"]', node => node.getBoundingClientRect().top + scrollY);
    await pickTab(admin, "Taksitler");
    const before = await topOf();
    ok((await cardsOf(admin)).length > 0 && !(await layout(admin)).strip.hidden, "1. sekmede kart var");
    await pickTab(admin, "Araçlar");
    const after = await topOf();
    const view = await layout(admin);
    ok(before === after, `sekme düğmesi ${after - before} px kaydı`);
    // 2.5.6: özet tablonun alt satırında 28 px (önceden tablonun üstünde 44 px); boşken de yerini tutar.
    ok(view.strip && view.strip.hidden && near(view.strip.height, 28) && (await cardsOf(admin)).length === 0, `2. sekmede kart yok, yer durur (${view.strip?.height} px)`);
    await shot(admin, "6-sekme-2-yer-durur");
  });

  await cell("7 — Yok Say 2 → 1, Geri Al 1 → 2", async () => {
    await pickTab(admin, "Taksitler");
    await admin.click("#hof-toolbar-health", { timeout: 5000 });
    await admin.click(`${TOP} .hof-issue.is-warn[data-issue] [data-ignore]`);
    await admin.waitForFunction(() => document.querySelector("#hof-toolbar-health .hof-toolbar-count")?.textContent === "1", null, { timeout: 15000 });
    ok(true, "Yok Say → 1");
    await admin.waitForSelector(`${TOP} .hof-issue.is-ignored`);
    await admin.waitForTimeout(400);
    await admin.click(`${TOP} .hof-issue.is-ignored summary`);
    await admin.click(`${TOP} [data-restore]`);
    await admin.waitForFunction(() => document.querySelector("#hof-toolbar-health .hof-toolbar-count")?.textContent === "2", null, { timeout: 15000 });
    ok(true, "Geri Al → 2");
    await admin.waitForTimeout(500);
    await closeAll(admin);
  });

  await cell("9 — Dışa Aktar yetkisi alınmış personel", async () => {
    const staff = await openPage(BASE, { username: "ayse", password: USER_PASS });
    staff.base = BASE;
    // Sayfa seçimi kişiye özeldir; personel ilk sayfada (Araç Listesi) açılır → iki sekmeli sayfaya geçer.
    const pages = (await must(call(staff, "/api/workspace/sessions"))).sessions;
    await must(call(staff, "/api/workspace/sessions/select", { key: pages.find(item => item.name === "Taksit ve Araç").key }));
    await reopen(staff);
    ok(!(await staff.$("#hof-toolbar-export")) && Boolean(await health(staff)), "Dışa Aktar yok, Veri Sağlığı var");
    const gap = await staff.evaluate(() => {
      const wrap = document.querySelector(".main-shell .content-wrap");
      const first = [...wrap.children].find(node => node.getBoundingClientRect().height > 0);
      return Math.round(first.getBoundingClientRect().top - wrap.getBoundingClientRect().top);
    });
    ok(gap <= 40, `üst boşluk ${gap} px (≤ 40)`);
    await pickTab(staff, "Taksitler");
    await staff.click("#hof-toolbar-health", { timeout: 5000 });
    await staff.waitForSelector(`${TOP} .hof-issue`);
    ok(/^Veri Sağlığı:/.test(await title(staff)) && !(await staff.$(`${TOP} [data-ignore]`)), "pencere açılır, Yok Say yok");
    await shot(staff, "9-personel");
    await staff.context().close();
    current = admin;
  });

  // ---------- D ----------
  const search = async (page, text) => {
    await page.click("#hof-search input");
    await page.fill("#hof-search input", text);
    await page.waitForSelector("#hof-search-panel:not([hidden])");
    await page.waitForTimeout(500);
    return page.$$eval("#hof-search-panel .hof-search-label", nodes => nodes.map(node => node.textContent.trim()));
  };
  const listed = page => page.$$eval(`${TOP} [data-list] .hof-list-item`, nodes => nodes.map(node => ({ title: node.querySelector("header b").textContent, focus: node.classList.contains("is-highlight") })));
  const pressed = page => page.$eval(`${TOP} [data-view][aria-pressed="true"]`, node => node.textContent);
  const assign = async (page, text, person) => {
    await page.click(`${TOP} [data-new]`);
    await page.waitForSelector(`${TOP} input[name="title"]`);
    await page.fill(`${TOP} input[name="title"]`, text);
    const options = await page.$$eval(`${TOP} select[name="assigneeId"] option`, nodes => nodes.map(node => ({ value: node.value, label: node.textContent })));
    await page.selectOption(`${TOP} select[name="assigneeId"]`, options.find(item => item.label.startsWith(person)).value);
    await page.click(`${TOP} button[type="submit"]`);
    await page.waitForFunction(name => document.querySelectorAll(".hof-modal-backdrop").length === 1 && [...document.querySelectorAll(".hof-modal .hof-list-item.is-highlight b")].some(node => node.textContent === name), text, { timeout: 10000 });
  };

  await cell("17 — Görevler → + Görev Ata → Vazgeç", async () => {
    ok(!(await admin.$('#hof-sidecard [data-action="newTask"]')), "sol menüde 'Görev Ata' yok");
    await admin.click('#hof-sidecard [data-action="tasks"]');
    await admin.waitForSelector(`${TOP} [data-new]`);
    const look = await admin.evaluate(top => {
      const pick = node => { const cs = getComputedStyle(node); const r = node.getBoundingClientRect(); return { top: Math.round(r.top), height: Math.round(r.height), font: cs.font, border: cs.border, radius: cs.borderRadius, padding: cs.padding }; };
      const plus = document.querySelector(`${top} [data-new]`);
      const views = [...document.querySelectorAll(`${top} [data-view]`)];
      return { label: plus.textContent, plus: pick(plus), view: pick(views.find(node => node.getAttribute("aria-pressed") !== "true")), right: plus.getBoundingClientRect().left > views.at(-1).getBoundingClientRect().right, bottom: [...document.querySelectorAll(`${top} .hof-modal-body > .hof-actions button`)].map(node => node.textContent).join("|") };
    }, TOP);
    ok(look.label === "+ Görev Ata" && look.right && JSON.stringify(look.plus) === JSON.stringify(look.view), `süzgeçlerle aynı satır, boy, yazı ve çerçeve: ${JSON.stringify(look.plus)}`);
    ok(look.bottom === "Kapat", `altta yalnız: ${look.bottom}`);
    ok((await pressed(admin)) === "Bana Atananlar", "açılış görünümü 'Bana Atananlar'");
    await shot(admin, "17-gorevler");
    await admin.click(`${TOP} [data-new]`);
    await admin.waitForSelector(`${TOP} input[name="title"]`);
    ok((await depth(admin)) === 2 && (await title(admin)) === "Görev Ata", "form listenin üstünde (2 pencere)");
    await shot(admin, "17-form-ustte");
    await admin.click(`${TOP} [data-cancel]`);
    await admin.waitForFunction(() => document.querySelectorAll(".hof-modal-backdrop").length === 1);
    ok((await title(admin)) === "Görevler", "Vazgeç → liste");
    await admin.click(`${TOP} [data-new]`);
    await admin.waitForSelector(`${TOP} input[name="title"]`);
    await admin.keyboard.press("Escape");
    await admin.waitForFunction(() => document.querySelectorAll(".hof-modal-backdrop").length === 1);
    ok((await title(admin)) === "Görevler", "Esc → liste");
    await admin.dblclick(`${TOP} [data-new]`);
    await admin.waitForSelector(`${TOP} input[name="title"]`);
    await admin.waitForTimeout(500);
    ok((await depth(admin)) === 2, "çift tıklama tek form açar");
    await admin.click(`${TOP} [data-cancel]`);
    await admin.waitForFunction(() => document.querySelectorAll(".hof-modal-backdrop").length === 1);
  });

  await cell("18 — başkasına görev: Tüm Açık Görevler, yalnız yeni görev vurgulu", async () => {
    await assign(admin, "Evrakları teslim et", "Ayşe Personel");
    ok((await pressed(admin)) === "Tüm Açık Görevler", `görünüm: ${await pressed(admin)}`);
    await shot(admin, "18-yeni-gorev-vurgulu");
    await assign(admin, "Tapuyu iste", "Veli Atayan");
    const rows = await listed(admin);
    ok(rows.length === 2 && rows.filter(row => row.focus).map(row => row.title).join() === "Tapuyu iste", `ikinci görevde vurgu yeniye geçti: ${JSON.stringify(rows)}`);
    const saved = await must(call(admin, "/api/workspace/tasks?status=open"));
    ok(saved.length === 2, `sunucuda ${saved.length} açık görev`);
    await closeAll(admin);
  });

  await cell("20 — kayıt kartından görev: liste açılmaz", async () => {
    await admin.click(".dynamic-table tbody tr");
    await admin.click('.hof-case-actions [data-case-action="task"]');
    await admin.waitForSelector(`${TOP} input[name="title"]`);
    ok((await depth(admin)) === 1, "yalnız form");
    await admin.fill(`${TOP} input[name="title"]`, "Karttan görev");
    await admin.click(`${TOP} button[type="submit"]`);
    await admin.waitForFunction(() => document.querySelector("#hof-activity")?.textContent.includes("Karttan görev"), null, { timeout: 10000 });
    await admin.waitForTimeout(400);
    ok((await depth(admin)) === 0, "kaydedince liste açılmadı; görev İşlem Geçmişi'nde");
  });

  await cell("21 — Hızlı Arama 'görev ata'", async () => {
    const found = await search(admin, "görev ata");
    ok(found.filter(label => label === "Görev Ata").length === 1, `sonuç: ${found.join(" | ")}`);
    ok((await search(admin, "yeni görev")).includes("Görev Ata"), "'yeni görev' de bulur");
    await search(admin, "görev ata");
    await admin.keyboard.press("Enter");
    await admin.waitForSelector(`${TOP} input[name="title"]`);
    ok((await depth(admin)) === 1 && (await title(admin)) === "Görev Ata", "Enter → tek pencere, form");
    await closeAll(admin);
  });

  await cell("22 — eskiden 'İş Ver' adı verilmiş ofis", async () => {
    await must(call(admin, "/api/workspace/labels/batch", { labels: { "side.newTask": "İş Ver" } }, "PUT"));
    await reopen(admin);
    const menu = await admin.$$eval("#hof-sidecard .hof-side-text", nodes => nodes.map(node => node.textContent.trim()));
    ok(menu.includes("Görevler") && !menu.includes("İş Ver") && !menu.includes("Görev Ata"), `menü: ${menu.join(" | ")}`);
    ok(!(await search(admin, "iş ver")).includes("İş Ver"), "Hızlı Arama'da eski ad yok");
    await admin.keyboard.press("Escape");
    await admin.click('#hof-sidecard [data-action="tasks"]');
    ok((await admin.textContent(`${TOP} [data-new]`)) === "+ Görev Ata", "penceredeki ad sabit");
    await closeAll(admin);
    await admin.$eval('#hof-sidecard [data-action="editSide"]', node => node.click());
    await admin.waitForSelector(`${TOP} .hof-form input[name="l1"]`);
    const labels = await admin.$$eval(`${TOP} .hof-form .hof-field > span`, nodes => nodes.map(node => node.textContent.trim()));
    ok(!labels.some(label => /Görev Ata/.test(label)), `kalem penceresinde satırı yok (${labels.length} satır)`);
    await admin.fill(`${TOP} input[name="l1"]`, "İşlerim");
    await admin.click(`${TOP} button[type="submit"]`);
    await admin.waitForFunction(() => document.querySelector('#hof-sidecard [data-action="tasks"] .hof-side-text')?.textContent === "İşlerim", null, { timeout: 10000 });
    const profile = await must(call(admin, "/api/workspace/profile"));
    ok(profile.labels["side.tasks"] === "İşlerim" && profile.labels["side.newTask"] === "İş Ver", `kaydedildi, eski ad sunucuda: ${JSON.stringify(profile.labels)}`);
    await must(call(admin, "/api/workspace/labels/batch", { labels: { "side.newTask": "", "side.tasks": "" } }, "PUT"));
  });

  await cell("19 — atayan ama herkesi göremeyen kişi: Verdiğim Görevler", async () => {
    // Kendisine başkasının verdiği bir görev hep olsun: 'Verdiğim Görevler'de görünmemeli.
    await must(call(admin, "/api/workspace/tasks", { title: "Yöneticinin verdiği", assigneeId: users.veli }));
    const giver = await openPage(BASE, { username: "veli", password: USER_PASS });
    giver.base = BASE;
    await giver.click('#hof-sidecard [data-action="tasks"]');
    await giver.waitForSelector(`${TOP} [data-list] .hof-list-item`);
    const tabs = await giver.$$eval(`${TOP} [data-view]`, nodes => nodes.map(node => node.textContent).join("|"));
    ok(tabs === "Açık Görevlerim|Verdiğim Görevler|Tamamladıklarım", `sekmeler: ${tabs}`);
    await giver.click(`${TOP} [data-view="given"]`, { timeout: 5000 });
    await giver.waitForFunction(() => /Görev bulunmuyor\./.test(document.querySelector(".hof-modal [data-list]")?.textContent || ""), null, { timeout: 8000 });
    ok(true, "henüz görev vermedi: 'Görev bulunmuyor.' (kendisine atanan görev burada görünmez)");
    await assign(giver, "Faturayı gönder", "Ayşe Personel");
    const rows = await listed(giver);
    ok((await pressed(giver)) === "Verdiğim Görevler" && rows.length === 1 && rows[0].title === "Faturayı gönder" && rows[0].focus, `yalnız kendi verdiği: ${JSON.stringify(rows)}`);
    await shot(giver, "19-verdigim-gorevler");
    await giver.context().close();
    const plain = await openPage(BASE, { username: "ayse", password: USER_PASS });
    await plain.click('#hof-sidecard [data-action="tasks"]');
    await plain.waitForSelector(`${TOP} [data-list] .hof-list-item`);
    ok((await plain.$$eval(`${TOP} [data-view]`, nodes => nodes.map(node => node.textContent).join("|"))) === "Açık Görevlerim|Tamamladıklarım" && !(await plain.$(`${TOP} [data-new]`)), "görev atama yetkisi olmayanda iki sekme, düğme yok");
    await closeAll(plain);
    ok(!(await search(plain, "görev ata")).includes("Görev Ata"), "21: yetkisizde Hızlı Arama sonucu yok");
    await plain.context().close();
    current = admin;
  });
  await admin.context().close();

  // ---------- E: firma bilgisi ----------
  const keys = generateKeyPairSync("ed25519");
  const clock = { offset: 0 };
  const service = createReferenceLicenseService({ privateKeyPem: keys.privateKey.export({ format: "pem", type: "pkcs8" }), keyId: "ekran-254", now: () => Date.now() + clock.offset });
  let online = false;
  // Denemesi başlamamış yeni kurulum (her çağrıda ayrı veri ve ayrı bilgisayar kimliği).
  const freshInstall = async no => {
    const licenseOptions = {
      enforce: true,
      trustedKeys: { "ekran-254": keys.publicKey.export({ format: "der", type: "spki" }).toString("base64") },
      services: ["https://lisans.test/api/lisans"],
      fetchImpl: (...args) => (online ? service.fetch(...args) : Promise.reject(new Error("internet yok"))),
      machineId: `e2e0e2e0e2e0e2e0e2e0e2e0e2e0e25${no}`,
      now: () => Date.now() + clock.offset,
      firstCheckDelayMs: HOUR,
      autoTrial: false,
    };
    const app = createApp({ dataDir: path.join(root, `data-${no}`), backupDir: path.join(root, `backups-${no}`), logLevel: "error", scheduleBackups: false, env: { HUKUK_ADMIN_PASSWORD: PASS }, license: licenseOptions });
    apps.push(app);
    return `http://127.0.0.1:${(await app.listen(0, "127.0.0.1")).port}`;
  };
  const BASE2 = await freshInstall(4);
  const asked = page => page.waitForFunction(() => [...document.querySelectorAll(".hof-modal-backdrop.is-visible .hof-modal-title")].some(node => node.textContent === "Firma Bilgilerinizi Bırakın"), null, { timeout: 8000 }).then(() => true, () => false);
  const quiet = async page => {
    await page.waitForTimeout(6500);
    return !(await page.$$eval(".hof-modal-title", nodes => nodes.some(node => /Firma Bilgilerinizi|teşekkürler/.test(node.textContent))));
  };
  const again = async page => {
    await page.goto("about:blank");
    await page.goto(`${BASE2}/`, { waitUntil: "load" });
    await page.waitForSelector("#hof-sidecard", { timeout: 30000 });
  };
  let owner = null;
  await cell("26 (zorla) — deneme tam açılış sırasında başlar: 'salt okunur' açıklaması gereksizleşti, çıkmaz; yalnız firma bilgisi sorulur", async () => {
    // Açılıştaki 1,2 sn'lik bekleme tutulur, deneme o arada başlar, bekleme ondan sonra biter (ders 20: CI #1201'in kırmızısı bu sıraydı).
    const BASE3 = await freshInstall(5);
    const init = () => {
      const real = window.setTimeout;
      window.__tutulan = [];
      window.setTimeout = (fn, ms, ...rest) => (ms === 1200 ? window.__tutulan.push(fn) : real(fn, ms, ...rest));
    };
    const first = await openPage(BASE3, { width: 1440, height: 900, init });
    await first.waitForSelector("#hof-license-bar.is-error", { timeout: 10000 });
    ok((await first.evaluate(() => window.__tutulan.length)) === 1, "ön koşul: açıklamanın beklemesi tutuldu, program salt okunur");
    online = true;
    await must(call(first, "/api/license/trial", {}));
    await first.waitForFunction(() => window.HOF.license?.state === "trial", null, { timeout: 8000 });
    ok((await first.$$(MODAL)).length === 0, "ön koşul: deneme başladı, henüz pencere yok");
    await first.evaluate(() => window.__tutulan.splice(0).forEach(fn => fn()));
    await first.waitForTimeout(400);
    const titles = await first.$$eval(".hof-modal-title", nodes => nodes.map(node => node.textContent));
    ok(!titles.length, `bekleme bitince açıklama penceresi çıkmadı (eski kodda 'Deneme sürümü · 30 gün kaldı'): ${titles.join(" | ") || "pencere yok"}`);
    ok(await asked(first), "firma bilgisi soruldu");
    await first.context().close();
    online = false;
  });
  await cell("26 — deneme sayfa açıldıktan sonra başlar: yenilemeden sorulur", async () => {
    owner = await openPage(BASE2, { width: 1440, height: 900 });
    await owner.waitForTimeout(1500);
    if (await owner.$(MODAL)) await closeAll(owner);
    await owner.evaluate(() => (window.__ayniSayfa = true));
    online = true;
    // Başka bilgisayardaki yönetici başlatmış gibi: istek sayfanın dışından gelir.
    const other = await owner.context().newPage();
    await other.goto(`${BASE2}/assets/hof-ui.css`);
    await must(call(other, "/api/license/trial", {}));
    await other.close();
    ok(await asked(owner), "soru sayfa yenilenmeden geldi");
    ok(await owner.evaluate(() => window.__ayniSayfa === true), "sayfa yenilenmedi");
  });
  await cell("23 — denemenin ilk günü: metin, Daha Sonra, 3 gün susma", async () => {
    const text = await owner.$eval(TOP, node => node.innerText);
    ok(/ÜCRETSİZ DENEME/.test(text) && /Firma Bilgilerinizi Bırakın/.test(text) && !/3\. GÜN/i.test(text), `metin: ${text.replace(/\s+/g, " ").slice(0, 120)}`);
    ok((await owner.textContent(`${TOP} [data-cancel]`)) === "Daha Sonra" && (await owner.textContent(`${TOP} button[type="submit"]`)) === "Bilgileri Gönder", "düğmeler aynı");
    await shot(owner, "23-firma-bilgisi");
    await owner.click(`${TOP} [data-cancel]`);
    await again(owner);
    ok(await quiet(owner), "Daha Sonra → aynı gün yeniden açılışta sorulmaz");
    const shift = async passedMs => {
      await owner.evaluate(ms => localStorage.setItem("hof-contact-asked", String(Date.now() - ms)), passedMs);
      await again(owner);
    };
    await shift(2 * DAY + 23 * HOUR);
    ok(await quiet(owner), "2 gün 23 saat sonra sorulmaz");
    await shift(3 * DAY + HOUR);
    ok(await asked(owner), "3 gün 1 saat sonra yeniden sorulur");
    await owner.click(`${TOP} [data-cancel]`);
  });
  await cell("25 — soru anında Görevler açık: araya girmez, kapanınca sorulur", async () => {
    await owner.evaluate(() => localStorage.removeItem("hof-contact-asked"));
    await again(owner);
    await owner.click('#hof-sidecard [data-action="tasks"]');
    await owner.waitForSelector(`${TOP} [data-list]`);
    await owner.waitForTimeout(6500);
    ok((await depth(owner)) === 1 && (await title(owner)) === "Görevler", "pencere açıkken araya girmedi");
    ok((await owner.evaluate(() => localStorage.getItem("hof-contact-asked"))) === null, "susma yazılmadı");
    await closeAll(owner);
    ok(await asked(owner), "Görevler kapanınca soruldu");
  });
  await cell("24 — personele ve bilgi verildikten sonra sorulmaz", async () => {
    await owner.fill(`${TOP} input[name="companyName"]`, "Örnek Ltd.");
    await owner.fill(`${TOP} input[name="phone"]`, "0532 000 00 00");
    await must(call(owner, "/api/admin/users", { username: "elif", name: "Elif Personel", role: "personel", password: USER_PASS, mustChangePassword: false }));
    const staff = await openPage(BASE2, { username: "elif", password: USER_PASS });
    ok(await quiet(staff), "personele sorulmaz");
    await staff.context().close();
    current = owner;
    await owner.click(`${TOP} button[type="submit"]`);
    await owner.waitForFunction(() => !document.querySelector(".hof-modal-backdrop"), null, { timeout: 8000 });
    await owner.evaluate(() => localStorage.removeItem("hof-contact-asked"));
    await again(owner);
    ok(await quiet(owner), "bilgi verilince (tarayıcı susması silinse de) sorulmaz");
  });

  console.log("");
  ok(!errors.length, `sayfa hatası yok${errors.length ? `: ${errors.slice(0, 3).join(" | ")}` : ""}`);
} catch (error) {
  failed += 1;
  console.log(`  ✗ beklenmeyen hata: ${error.stack || error.message}`);
  await current?.screenshot({ path: path.join(OUT, "hata.png") }).catch(() => {});
} finally {
  await browser.close();
  for (const app of apps) await app.close().catch(() => {});
  rmSync(root, { recursive: true, force: true });
}
console.log(`\nSenaryo ekran 2.5.4: ${passed} geçti, ${failed} kaldı. Ekranlar: test/e2e/artifacts/senaryo-ekran-254`);
process.exit(failed ? 1 : 0);
