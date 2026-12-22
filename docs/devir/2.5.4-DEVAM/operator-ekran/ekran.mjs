// Operatör Merkezi ekran denetimi: gerçek Chromium + taklit uçlar + vercel.json'daki GERÇEK güvenlik başlığı + sahte saat (10.02.2027).
// Kullanım: NODE_PATH=<playwright'lı node_modules> node ekran.mjs <site>/web <görüntü klasörü> [saat dilimi]
// Canlı adrese istek YOK: sayfa 127.0.0.1'den açılır, başka adrese giden her istek hata sayılır. Bütün adlar ve telefonlar uydurmadır.
import { createRequire } from "node:module";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";

const require = createRequire(path.join(process.env.NODE_PATH, "x.js"));
const { chromium } = require("playwright");
const [root, shots, timezoneId = "Europe/Istanbul"] = process.argv.slice(2);
fs.mkdirSync(shots, { recursive: true });
const NOW = "2027-02-10T12:00:00+03:00";
const iso = text => new Date(text).toISOString();
const hex = n => n.toString(16).padStart(32, "0");
const code = machine => machine.toUpperCase().match(/.{4}/g).join("-");

// ---------- Taklit veri ----------
let serial = 0;
const ev = (at, type, extra = {}) => ({ id: ++serial, at: iso(at), type, actor: "program", machine: null, licenseId: null, ip: null, detail: {}, officeName: null, ...extra });
const days = (from, count, type, extra) => Array.from({ length: count }, (_, i) => ev(new Date(Date.parse(from) + i * 86_400_000).toISOString(), type, extra));
const MOVED = hex(1);
const base = { officeName: "", contact: "", phone: "", email: "", note: "", version: "2.5.3", lastSeen: iso("2027-02-09T10:00:00+03:00"), license: null, trial: null };
const trial = (expires, daysLeft = null) => ({ startedAt: iso("2026-11-01T10:00:00+03:00"), expiresAt: iso(expires), status: "active", daysLeft });
const LIC = { id: "L-1", key: "AAAA-BBBB-CCCC-0001", customer: "Örnek Hukuk Bürosu", state: "active", status: "active", machine: hex(3), expiresAt: iso("2027-11-20T23:59:59+03:00"), daysLeft: 283, createdAt: iso("2026-11-20T10:00:00+03:00"), everBound: true };
const seed = () => ({
  installations: [
    { ...base, machine: MOVED, officeName: "Taşınan Büro", state: "blocked", trial: null },
    { ...base, machine: hex(3), officeName: "Örnek Hukuk Bürosu", contact: "Ayşe Deneme", phone: "0500 000 00 03", state: "licensed", license: LIC },
    { ...base, machine: hex(4), officeName: "Yeni Deneme Ofisi", phone: "0500 000 00 04", state: "trial", trial: trial("2027-02-14T10:00:00+03:00", 4) },
    { ...base, machine: hex(5), state: "trial", trial: trial("2027-02-13T10:00:00+03:00", 3) },
    { ...base, machine: hex(6), state: "trial_expired", trial: trial("2026-12-11T00:30:00+03:00") },
    { ...base, machine: hex(7), state: "trial_expired", trial: trial("2026-12-10T23:30:00+03:00") },
    { ...base, machine: hex(8), state: "trial_expired", trial: trial("2026-12-09T10:00:00+03:00") },
    { ...base, machine: hex(9), state: "trial_expired", trial: trial("2026-11-15T10:00:00+03:00"), note: "Kişisel bilgiler silindi (KVKK) · 05.01.2027" },
    { ...base, machine: hex(10), state: "trial_expired", trial: trial("2026-11-15T10:00:00+03:00"), note: "Mart'ta aranacak" },
  ],
  events: [
    ...days("2026-12-13T09:00:00+03:00", 60, "license.stop_sent", { machine: MOVED, licenseId: "L-1", officeName: "Taşınan Büro" }),
    ...days("2026-12-01T09:00:00+03:00", 20, "check.unknown", { machine: hex(5), licenseId: "L-9" }),
    ev("2027-02-01T10:00:00+03:00", "license.not_found", { machine: hex(4), officeName: "Yeni Deneme Ofisi", detail: { keyEnd: "AB12" } }),
    ev("2027-02-01T10:05:00+03:00", "license.not_found", { machine: hex(4), officeName: "Yeni Deneme Ofisi", detail: { keyEnd: "CD34" } }),
    ...days("2027-01-02T14:00:00+03:00", 14, "trial.started", { officeName: "Yeni Deneme Ofisi", detail: { contact: "Can Örnek", phone: "0500 000 00 04" } }),
    ev("2027-01-20T10:00:00+03:00", "license.extended", { actor: "operator", licenseId: "L-1", officeName: "Örnek Hukuk Bürosu", detail: { to: iso("2027-05-20T23:59:59+03:00") } }),
    ev("2027-01-21T10:00:00+03:00", "license.extended", { actor: "operator", licenseId: "L-1", officeName: "Örnek Hukuk Bürosu", detail: { to: iso("2027-11-20T23:59:59+03:00") } }),
    ev("2027-02-10T08:00:00+03:00", "operator.login", { actor: "operator" }),
    ev("2026-12-11T00:30:00+03:00", "license.updated", { actor: "operator", licenseId: "L-1", officeName: "Örnek Hukuk Bürosu" }),
    ev("2026-12-10T23:30:00+03:00", "license.blocked", { actor: "operator", licenseId: "L-1", officeName: "Örnek Hukuk Bürosu" }),
    ev("2026-12-09T10:00:00+03:00", "license.unblocked", { actor: "operator", licenseId: "L-1", officeName: "Örnek Hukuk Bürosu" }),
    ev("2026-11-20T10:00:00+03:00", "license.created", { actor: "operator", licenseId: "L-1", officeName: "Örnek Hukuk Bürosu" }),
  ],
});
let db = seed();
const infra = () => {
  const provider = extra => ({ level: "ok", ...extra });
  return {
    level: "warn", measuredSince: iso("2026-10-01T00:00:00Z"), lastRequestAt: iso("2027-02-10T11:00:00+03:00"), limits: {},
    period: { start: iso("2027-02-01T00:00:00Z"), end: iso("2027-03-01T00:00:00Z"), daysLeft: 18 },
    vercel: provider({ requests: 100_000, requestsLimit: 1_000_000, requestsPct: 10, todayRequests: 900, transferBytes: 0, transferLimitBytes: 1e11, transferPct: 0 }),
    supabase: provider({ level: "warn", dbBytes: 425e6, dbLimitBytes: 5e8, dbPct: 85, egressBytes: 1e8, egressLimitBytes: 5e9, egressPct: 2, rows: { installations: 9, licenses: 1, events: 1001 } }),
    cloudflare: { status: "not_configured", limitsVerified: true },
  };
};
const SILENT = ["operator.login", "operator.logout", "check.unknown", "trial.repeated", "license.reactivated"];
const sorted = () => [...db.events].sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
// Sunucunun 'overview' yanıtı: sayılar HAM (gizlenenler dahil), son 12 ham kayıt — supabase/lisans.sql ile aynı tanım.
const answer = {
  me: () => ({ session: { expiresAt: iso("2027-02-11T12:00:00+03:00") } }),
  overview: () => {
    const n = state => db.installations.filter(item => item.state === state).length;
    const attn = (item, kind, date) => ({ kind, machine: item.machine, officeName: item.officeName, contact: item.contact, phone: item.phone, email: item.email, date });
    return {
      counts: { installations: db.installations.length, seenLast7Days: db.installations.length, trial: n("trial"), trialEndingSoon: n("trial"), trialExpired: n("trial_expired"), licensed: n("licensed"), licenseExpired: n("license_expired"), blocked: n("blocked") },
      unusedLicenses: 4,
      attention: [...db.installations.filter(item => item.state === "trial").map(item => attn(item, "trial_ending", item.trial.expiresAt)), ...(db.nophoneLicense ? [attn({ ...base, machine: hex(3), officeName: "Telefonsuz Müşteri" }, "license_ending", iso("2027-02-25T23:59:59+03:00"))] : [])],
      recent: sorted().filter(item => !SILENT.includes(item.type)).slice(0, 12),
    };
  },
  installations: () => ({ items: db.installations }),
  licenses: () => ({ items: [LIC] }),
  events: args => ({ items: sorted().filter(item => (!args.machine || item.machine === args.machine) && (!args.licenseId || item.licenseId === args.licenseId)).slice(0, Math.min(args.limit ?? 300, 1000)) }),
  infra,
};
const headers = JSON.parse(fs.readFileSync(path.join(root, "vercel.json"), "utf8")).headers.find(entry => entry.source === "/admin").headers;
const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml" };
const asked = [];
const server = http.createServer((req, res) => {
  const url = new URL(req.url, "http://x");
  if (url.pathname === "/api/operator") {
    let raw = "";
    req.on("data", chunk => (raw += chunk));
    req.on("end", () => {
      const { action, args } = JSON.parse(raw);
      asked.push({ action, args });
      res.setHeader("content-type", "application/json");
      if (action === "update_installation") Object.assign(db.installations.find(item => item.machine === args.machine), args);
      const data = action === "update_installation" ? {} : answer[action]?.(args);
      res.statusCode = data ? 200 : 400;
      res.end(JSON.stringify(data ? { ok: true, ...data } : { ok: false, error: `taklit uçta yok: ${action}` }));
    });
    return;
  }
  const file = path.join(root, url.pathname === "/admin" ? "admin.html" : url.pathname);
  if (!fs.existsSync(file)) return void res.writeHead(404).end();
  for (const { key, value } of headers) res.setHeader(key, value);
  res.setHeader("content-type", MIME[path.extname(file)] || "application/octet-stream");
  res.end(fs.readFileSync(file));
});
await new Promise(done => server.listen(0, "127.0.0.1", done));
const origin = `http://127.0.0.1:${server.address().port}`;

// ---------- Denetim ----------
let failed = 0;
let passed = 0;
const check = (name, actual, expected) => {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  ok ? passed++ : failed++;
  console.log(`${ok ? "GEÇTİ" : "KALDI"} ${name}${ok ? "" : `\n   beklenen ${JSON.stringify(expected)}\n   bulunan  ${JSON.stringify(actual)}`}`);
};
const browser = await chromium.launch();
const problems = [];
async function open(width, height, hash, colorScheme = "light") {
  const context = await browser.newContext({ viewport: { width, height }, timezoneId, locale: "tr-TR", colorScheme });
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  page.on("console", message => message.type() === "error" && problems.push(message.text()));
  page.on("pageerror", error => problems.push(String(error)));
  page.on("request", request => request.url().startsWith(origin) || problems.push(`dış istek: ${request.url()}`));
  await page.clock.setFixedTime(new Date(NOW));
  await page.goto(`${origin}/admin#${hash}`);
  await page.waitForSelector("#content .page-head");
  await page.waitForLoadState("networkidle");
  return page;
}
const texts = (page, selector) => page.locator(selector).evaluateAll(list => list.map(element => element.innerText.replace(/\s+/g, " ").trim()));
const chips = page => page.locator(".chip b").evaluateAll(list => list.map(element => Number(element.textContent)));
const overflow = page => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const step = async (name, task) => {
  try {
    await task();
  } catch (error) {
    failed++;
    console.log(`KALDI ${name}\n   ${String(error.message).split("\n")[0]}`);
  }
};

let page = await open(1280, 900, "hareketler");
await step("Hareketler", async () => {
  const rows = await texts(page, "#eventList > .ev");
  check("H1 satır sayısı ve 'Tümü' sekmesi (3 grup + 14 deneme + 2 bitiş + 1 düzenleme + 1 giriş)", [rows.length, (await chips(page))[0]], [21, 21]);
  check("H2 60 günlük uyarı tek satır", rows.filter(row => row.includes("eski bilgisayarı durduruldu")), ["13.12.2026 09:00 Taşınan lisansın eski bilgisayarı durduruldu Taşınan Büro · 60 kez · ilk 13.12.2026 · son 10.02.2027 Günleri Göster"]);
  check("H3 iki aydan uzun süren uyarı", rows.filter(row => row.includes("Tanınmayan lisansla")).map(row => row.replace(/^.*denendi /, "").replace(/^[0-9A-F-]+ · /, "")), ["10 kez · 2 aydan uzun süredir · son 20.12.2026 Günleri Göster"]);
  check("H4 11 Aralık 00:30 var, 10 Aralık 23:30 ve 9 Aralık yok", [rows.filter(row => row.includes("Lisans bilgileri düzenlendi")).length, rows.filter(row => /Lisans engel/.test(row)).length], [1, 0]);
  check("H5 uyarı ilk gününün sırasında", rows.findIndex(row => row.includes("60 kez")) > rows.findIndex(row => row.includes("02.01.2027")), true);
  check("H6 iki bitiş değişikliği iki satır", rows.filter(row => row.includes("Lisans bitişi değiştirildi")).length, 2);
  check("H6b tek kayıtlı satırın işaretlemesi eskisiyle aynı", await page.locator("#eventList > .ev", { hasText: "Lisans bilgileri düzenlendi" }).evaluate(row => row.outerHTML), '<div class="ev"><time datetime="2026-12-10T21:30:00.000Z">11.12.2026 00:30</time><div><b>Lisans bilgileri düzenlendi</b><div class="sub"><button class="who" type="button" data-act="open-license" data-id="L-1">Örnek Hukuk Bürosu</button> · operatör</div></div></div>');
  check("H7 sınır notu yok", await page.locator("#eventNote").count(), 0);
  check("H8 anahtar sonu özet satırında yok, günlerde var", await page.locator(".ev-group", { hasText: "Hatalı lisans" }).evaluate(row => [row.querySelector(".sub").textContent.includes("anahtarın sonu"), [...row.querySelectorAll(".ev-day")].map(day => day.textContent.trim())]), [false, ["01.02.2027 10:05 anahtarın sonu …CD34", "01.02.2027 10:00 anahtarın sonu …AB12"]]);
  const group = page.locator(".ev-group", { hasText: "eski bilgisayarı durduruldu" });
  await group.locator("summary").click();
  check("H9 günler: 60 satır, en yeni üstte, düğme yok", await group.evaluate(row => [row.querySelectorAll(".ev-day").length, row.querySelector(".ev-day time").textContent, row.querySelectorAll(".ev-day button, .ev-day a").length, row.classList.contains("alert")]), [60, "10.02.2027 09:00", 0, true]);
  check("H10 açılır satır: punto, kalınlık, yükseklik, yazı ailesi", await group.evaluate(row => { const s = row.querySelector("summary"); const c = getComputedStyle(s); return [c.fontSize, c.fontWeight, s.getBoundingClientRect().height >= 32, c.fontFamily === getComputedStyle(document.body).fontFamily, c.cursor]; }), ["13.5px", "600", true, true, "pointer"]);
  check("H11 gün satırı .sub ile aynı punto ve renk", await group.evaluate(row => { const f = e => { const c = getComputedStyle(e); return c.fontSize + c.color; }; return new Set([f(row.querySelector(".sub")), f(row.querySelector(".ev-day")), f(row.querySelector(".ev-day time"))]).size; }), 1);
  await page.screenshot({ path: path.join(shots, "hareketler-masaustu.png") });
  await page.locator('.chip[data-filter-key="uyari"]').click();
  check("H12 Uyarılar: sekme = satır", [(await chips(page))[4], await page.locator("#eventList > .ev").count()], [3, 3]);
});
await step("Hareketler 1.000 sınırı", async () => {
  const keep = db.events;
  db.events = Array.from({ length: 1005 }, (_, i) => ev(new Date(Date.parse("2027-02-10T11:00:00+03:00") - i * 60_000).toISOString(), "trial.started"));
  await page.reload();
  await page.waitForSelector("#eventList > .ev");
  check("H13 sınır notu", await texts(page, "#eventNote"), ["Son 1.000 kayıt gösteriliyor; daha eski hareketler bu listede yok."]);
  db.events = Array.from({ length: 1005 }, (_, i) => ev(new Date(Date.parse("2027-02-10T11:00:00+03:00") - i * 60_000).toISOString(), "license.updated", { licenseId: "L-1" }));
  await page.goto(`${origin}/admin#lisanslar`);
  await page.locator('[data-act="open-license"]').first().click();
  await page.waitForSelector("[data-history] .ev");
  check("H14 Geçmiş'te sınır notu", [await page.locator("[data-history] .ev").count(), await texts(page, "[data-history] > .faint")], [1000, ["Son 1.000 kayıt gösteriliyor."]]);
  db.events = keep;
  await page.reload();
});
await step("Lisans kartı", async () => {
  await page.goto(`${origin}/admin#lisanslar`);
  await page.locator('[data-act="open-license"]').first().click();
  await page.waitForSelector("[data-history] .ev");
  const rows = await texts(page, "[data-history] .ev");
  check("L1 60 uyarının altındaki 'Lisans oluşturuldu' Geçmiş'te", rows.at(-1).startsWith("20.11.2026 10:00 Lisans oluşturuldu"), true);
  check("L2 satır sayısı", rows.length, 7);
  let reached = false;
  for (let i = 0; i < 30 && !reached; i++) {
    await page.keyboard.press("Tab");
    reached = await page.evaluate(() => document.activeElement?.tagName === "SUMMARY");
  }
  await page.keyboard.press("Enter");
  check("L3 Sekme + Enter ile günler açılır", [reached, await page.locator("[data-history] details[open] .ev-day").count()], [true, 60]);
  await page.keyboard.press("Tab");
  check("L4 odak pencerenin içinde kalır", await page.evaluate(() => document.querySelector("#modal .modal").contains(document.activeElement)), true);
  await page.screenshot({ path: path.join(shots, "lisans-karti-masaustu.png") });
});
await step("Ofis kartı", async () => {
  await page.goto(`${origin}/admin#kullananlar`);
  await page.reload();
  await page.fill("#installSearch", code(hex(5)));
  await page.locator('[data-act="open-installation"]').first().click();
  await page.waitForSelector("[data-history] .ev");
  check("O1 Geçmiş'te iki ay sınırı yok", (await texts(page, "[data-history] .ev")).map(row => row.replace(/^.*denendi /, "").replace(/^[0-9A-F-]+ · /, "")), ["20 kez · ilk 01.12.2026 · son 20.12.2026 Günleri Göster"]);
  // Bu kartta açılır satır pencerenin SON odaklanan öğesidir: seçici 'summary'yi saymazsa Sekme ondan önceki düğmeden başa döner.
  await page.locator('#modalBody [data-do="forget"]').focus();
  await page.keyboard.press("Tab");
  const onSummary = await page.evaluate(() => document.activeElement?.tagName);
  await page.keyboard.press("Enter");
  const opened = await page.locator("[data-history] details[open] .ev-day").count();
  await page.keyboard.press("Tab");
  check("O2 Sekme son öğe olan açılır satıra gider, Enter açar, sonra başa döner", [onSummary, opened, await page.evaluate(() => document.activeElement?.id)], ["SUMMARY", 20, "modalClose"]);
});
await step("Kullananlar", async () => {
  await page.goto(`${origin}/admin#ozet`);
  await page.goto(`${origin}/admin#kullananlar`);
  await page.reload();
  await page.waitForSelector("#installList .row");
  check("K1 sekme sayıları (gizli 3 hariç)", await chips(page), [6, 2, 2, 1, 1]);
  check("K2 gizlenenler satırı", await texts(page, ".old-trials > summary"), ["Gizlenen 3 eski deneme · Göster"]);
  check("K3 görünen satır", await page.locator("#installList > .rows > .row").count(), 6);
  await page.locator(".old-trials > summary").click();
  check("K4 açılınca 3 satır, sekme sayısı değişmez", [await page.locator(".old-trials .row:visible").count(), (await chips(page))[0]], [3, 6]);
  await page.screenshot({ path: path.join(shots, "kullananlar-masaustu.png") });
  const perTab = [];
  const details = [];
  for (const key of ["all", "trial", "trial_expired", "licensed", "blocked"]) {
    await page.locator(`.chip[data-filter-key="${key}"]`).click();
    details.push(await page.locator(".old-trials").count());
    for (const typed of [code(hex(7)), hex(7), code(hex(7)).replace(/-/g, " ").toLowerCase()]) {
      await page.fill("#installSearch", typed);
      perTab.push(await page.locator("#installList .row").count());
    }
    check(`K5 ${key}: aramada açılır satır yok, sekme sayısı sabit`, [await page.locator(".old-trials").count(), await chips(page)], [0, [6, 2, 2, 1, 1]]);
    await page.fill("#installSearch", "");
  }
  check("K6 kurulum kodu her sekmede 1 satır", perTab, Array(15).fill(1));
  check("K7 açılır satır yalnız 'Tümü' ve 'Denemesi biten'", details, [1, 0, 1, 0, 0]);
  await page.fill("#installSearch", "bulunmayan");
  check("K8 aramada boş cümle", await texts(page, "#installList .empty"), ["Aramaya uyan kayıt yok."]);
  await page.locator('.chip[data-filter-key="all"]').click();
  await page.fill("#installSearch", code(hex(7)));
  await page.locator('#installList [data-act="open-installation"]').click();
  await page.locator('[data-do="edit"]').click();
  await page.locator('#modalBody input[name="phone"]').fill("0500 000 00 07");
  await page.locator("#modalBody button[type=submit]").click();
  await page.waitForFunction(() => document.querySelector(".chip b")?.textContent === "7");
  await page.locator("#modalClose").click();
  await page.fill("#installSearch", "");
  check("K9 telefon yazılınca 'Tümü'ne döner", [(await chips(page))[0], await texts(page, ".old-trials > summary")], [7, ["Gizlenen 2 eski deneme · Göster"]]);
  db.installations = seed().installations.filter(item => [hex(7), hex(8)].includes(item.machine));
  await page.reload();
  await page.waitForSelector("#installList .empty");
  check("K10 hepsi gizliyse boş cümle + açılır satır", [await texts(page, "#installList > .empty"), await page.locator("#installList > .old-trials").count()], [["Bu sekmede kayıt yok."], 1]);
  db.installations = [];
  await page.reload();
  await page.waitForSelector("#installList .empty");
  check("K11 hiç kurulum yok", (await texts(page, "#installList > .empty"))[0]?.startsWith("Henüz kimse demoyu başlatmadı."), true);
  db = seed();
});
await step("Özet", async () => {
  await page.goto(`${origin}/admin#ozet`);
  await page.reload();
  await page.waitForSelector(".meter");
  await page.waitForTimeout(500);
  check("Z1 kutular Kullananlar'la aynı", await page.locator(".stat strong").evaluateAll(list => list.map(e => e.textContent)), ["6", "2", "2", "1", "4", "1"]);
  check("Z2 iletişimsiz deneme sayı satırında", [await page.locator(".attn").count(), await texts(page, ".attention-missing")], [1, ["Telefonu ve e-postası yazılmamış 1 deneme daha var."]]);
  const rows = await texts(page, ".timeline > .ev");
  check("Z3 son hareketler 12 satır, uyarı en çok 1", [rows.length, rows.filter(row => row.includes("eski bilgisayarı")).length <= 1], [12, true]);
  const bars = await page.locator('[data-infra="vercel"] .bar, [data-infra="supabase"] .bar').evaluateAll(list => list.map(bar => Math.round((bar.querySelector("i").getBoundingClientRect().width / bar.getBoundingClientRect().width) * 1000) / 10));
  check("Z4 çubuklar yüzdesi kadar dolu (%10, %0, %85, %2)", bars.map((v, i) => Math.abs(v - [10, 0.4, 85, 2][i]) < 0.3), [true, true, true, true]);
  console.log(`   ölçülen: ${JSON.stringify(bars)}`);
  check("Z5 %85 sarı", await page.locator(".meter.warn .bar i").evaluate(e => getComputedStyle(e).backgroundColor), "rgb(146, 64, 14)");
  await page.screenshot({ path: path.join(shots, "ozet-masaustu.png"), fullPage: true });
  db.installations = db.installations.filter(item => item.machine !== hex(4));
  db.events = db.events.filter(item => item.at < iso("2026-12-01T00:00:00+03:00"));
  await page.reload();
  await page.waitForSelector(".meter");
  check("Z6 yalnız iletişimsiz deneme: cümle + sayı", [await texts(page, ".card .empty"), await texts(page, ".attention-missing")], [["Telefonu ya da e-postası yazılı, aranması gereken kimse yok.", "Son 2 ayda hareket yok."], ["Telefonu ve e-postası yazılmamış 1 deneme daha var."]]);
  db = seed();
  db.nophoneLicense = true;
  await page.reload();
  await page.waitForSelector(".meter");
  check("Z7 telefonsuz bitecek lisans satır olarak durur", (await texts(page, ".attn b")), ["Yeni Deneme Ofisi", "Telefonsuz Müşteri"]);
  db = seed();
});
check("İ1 hareket istekleri 1.000 kayıt ister", [...new Set(asked.filter(item => item.action === "events").map(item => item.args.limit))], [1000]);
await page.context().close();

page = await open(375, 780, "hareketler");
await step("Telefon", async () => {
  await page.locator(".ev-group", { hasText: "60 kez" }).evaluate(row => row.scrollIntoView({ block: "center" }));
  await page.screenshot({ path: path.join(shots, "hareketler-telefon-kapali.png") });
  await page.locator(".ev-group", { hasText: "60 kez" }).locator("summary").click();
  check("T1 Hareketler yana taşmaz", (await overflow(page)) <= 0, true);
  await page.locator(".ev-group", { hasText: "60 kez" }).scrollIntoViewIfNeeded();
  await page.screenshot({ path: path.join(shots, "hareketler-telefon.png") });
  await page.goto(`${origin}/admin#kullananlar`);
  await page.locator(".old-trials > summary").click();
  await page.locator(".old-trials").scrollIntoViewIfNeeded();
  check("T2 Kullananlar yana taşmaz", (await overflow(page)) <= 0, true);
  await page.screenshot({ path: path.join(shots, "kullananlar-telefon.png"), fullPage: true });
  await page.goto(`${origin}/admin#ozet`);
  await page.waitForSelector(".meter");
  await page.waitForTimeout(500);
  check("T3 Özet yana taşmaz", (await overflow(page)) <= 0, true);
  await page.screenshot({ path: path.join(shots, "ozet-telefon.png"), fullPage: true });
});
await page.context().close();
page = await open(1280, 900, "kullananlar", "dark");
await step("Koyu görünüm", async () => {
  await page.locator(".old-trials > summary").click();
  await page.screenshot({ path: path.join(shots, "kullananlar-koyu.png") });
});
check("İ2 tarayıcı hatası, güvenlik başlığı ihlali ve dış istek yok", [...new Set(problems)], []);
await browser.close();
server.close();
console.log(`# saat dilimi ${timezoneId} · GEÇTİ ${passed} · KALDI ${failed}`);
process.exitCode = failed ? 1 : 0;
