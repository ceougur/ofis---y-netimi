// 2.5.5 kucuk-o — Operatör Merkezi ekran denetimi (O1, O2 kabul hücreleri). Uçlar taklittir; gerçek servise istek gitmez.
// Kullanım: NODE_PATH=<ofis>/node_modules PLAYWRIGHT_BROWSERS_PATH=… node kucuk-o-ekran.mjs <web klasörü> [ekran görüntüsü klasörü]
import { readFile } from "node:fs/promises";
import http from "node:http";
import { createRequire } from "node:module";
import path from "node:path";
const { chromium } = createRequire(import.meta.url)("playwright");
const [web, shots] = process.argv.slice(2);
const M1 = "a1".repeat(16);
const NAME = "Örnek <i>Büro</i> & Ortak";
const TODAY = "2026-12-23T12:00:00+03:00";
const end = ymd => new Date(`${ymd}T23:59:59+03:00`).toISOString();
let expiresAt;
const calls = [];
const license = () => ({ id: "L-1", key: "AAAA-BBBB-CCCC-DDDD", customer: NAME, contact: "", phone: "", email: "", note: "", status: "active", state: "active", expiresAt, daysLeft: 1, offline: false, mobileDevices: 3, machine: M1, everBound: true, createdAt: "2026-12-01T09:00:00Z", installation: { officeName: NAME } });
const installation = () => ({ machine: M1, officeName: NAME, contact: "", phone: "", email: "", note: "", version: "2.5.4", lastSeen: "2026-12-22T09:00:00Z", trial: null, license: license(), state: "licensed" });
const ev = (id, at, type, extra) => ({ id, at, type, actor: "program", ip: null, detail: {}, machine: null, licenseId: null, officeName: NAME, ...extra });
const events = () => [
  ev(4, "2026-12-21T09:00:00Z", "license.stop_sent", { machine: M1, licenseId: "L-1" }),
  ev(3, "2026-12-20T09:00:00Z", "license.stop_sent", { machine: M1, licenseId: "L-1" }),
  ev(2, "2026-12-19T09:00:00Z", "license.activated", { machine: M1, licenseId: "L-1" }),
  ev(1, "2026-12-18T09:00:00Z", "license.created", { licenseId: "L-1", actor: "operator" }),
];
const REPLY = {
  me: () => ({ session: { createdAt: "2026-12-23T08:00:00Z" } }),
  overview: () => ({ attention: [], unusedLicenses: 0, logins: [] }),
  installations: () => ({ items: [installation()] }),
  licenses: () => ({ items: [license()] }),
  events: () => ({ items: events() }),
  update_license: () => ({}),
};
const TYPE = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml" };
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://x");
  if (url.pathname === "/api/operator") {
    let raw = "";
    for await (const chunk of req) raw += chunk;
    const { action, args } = JSON.parse(raw);
    calls.push({ action, args });
    const reply = REPLY[action];
    res.writeHead(reply ? 200 : 500, { "content-type": "application/json" });
    return res.end(JSON.stringify(reply ? { ok: true, ...reply() } : { ok: false, error: "Taklit uç bu bilgiyi vermez." }));
  }
  try {
    const file = path.join(web, path.normalize(url.pathname));
    const body = await readFile(file);
    res.writeHead(200, { "content-type": TYPE[path.extname(file)] || "application/octet-stream" });
    res.end(body);
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise(ok => server.listen(0, "127.0.0.1", ok));
const base = `http://127.0.0.1:${server.address().port}/admin.html`;
const browser = await chromium.launch();
let failed = 0;
let count = 0;
const check = (id, seen, want) => {
  count += 1;
  const ok = JSON.stringify(seen) === JSON.stringify(want);
  if (!ok) failed += 1;
  console.log(`${ok ? "GEÇTİ " : "KALDI "} ${id} | beklenen ${JSON.stringify(want)} | görülen ${JSON.stringify(seen)}`);
};
const errors = [];
async function open(hash, { now = TODAY, zone = "Europe/Istanbul", width = 1280, height = 900 } = {}) {
  const context = await browser.newContext({ timezoneId: zone, locale: "tr-TR", viewport: { width, height } });
  context.setDefaultTimeout(8000);
  const page = await context.newPage();
  page.on("pageerror", error => errors.push(error.message));
  await page.clock.setFixedTime(new Date(now));
  await page.goto(`${base}#${hash}`);
  return page;
}
const shot = async (page, name) => shots && page.screenshot({ path: path.join(shots, `${name}.png`) });
const pick = async (page, label) => {
  await page.locator(".choice label", { hasText: new RegExp(`^\\s*${label.replace("+", "\\+")}\\s*$`) }).click();
  return page.locator("[data-preview]").textContent();
};
async function extend(from, label, options = {}) {
  expiresAt = from;
  const page = await open("lisanslar", options);
  await page.locator("#licenseList button.row").click();
  await page.locator('[data-do="expiry"]').click();
  const preview = await pick(page, label);
  if (options.shot) await shot(page, options.shot);
  if (options.save) {
    calls.length = 0;
    await page.locator("#modal button[type=submit]").click();
    await page.locator("#toast.show").waitFor();
  }
  await page.context().close();
  return preview;
}
async function fresh(label, options) {
  const page = await open("lisanslar", options);
  await page.locator('[data-act="new-license"]').click();
  const preview = await pick(page, label);
  if (options.shot) await shot(page, options.shot);
  await page.context().close();
  return preview;
}
const later = "2028-02-29T12:00:00+03:00";
check("O1-1", await extend(end("2027-01-31"), "+1 ay", { save: true, shot: "o1-1-masaustu" }), "Yeni bitiş: 28.02.2027");
check("O1-5", calls.find(({ action }) => action === "update_license")?.args, { id: "L-1", expiresAt: "2027-02-28T20:59:59.000Z" });
check("O1-1 telefon", await extend(end("2027-01-31"), "+1 ay", { width: 390, height: 844, shot: "o1-1-telefon" }), "Yeni bitiş: 28.02.2027");
check("O1-2", await extend(end("2027-01-31"), "+3 ay"), "Yeni bitiş: 30.04.2027");
check("O1-3", await extend(end("2027-08-31"), "+6 ay"), "Yeni bitiş: 29.02.2028");
check("O1-4", await extend(end("2028-02-29"), "+1 yıl"), "Yeni bitiş: 28.02.2029");
check("O1-6 Tokyo", await extend(end("2028-02-29"), "+1 ay", { zone: "Asia/Tokyo" }), "Yeni bitiş: 29.03.2028");
check("O1-7", await fresh("1 yıl", { now: later, shot: "o1-7-masaustu" }), "Bitiş: 28.02.2029");
check("O1-7 2 yıl", await fresh("2 yıl", { now: later }), "Bitiş: 28.02.2030");
check("O1-7 gece 01:00 İstanbul, bilgisayar UTC", await fresh("1 yıl", { now: "2028-02-29T01:00:00+03:00", zone: "UTC" }), "Bitiş: 28.02.2029");
check("O1 yılbaşı 01:00 İstanbul, bilgisayar UTC", await fresh("1 yıl", { now: "2028-01-01T01:00:00+03:00", zone: "UTC" }), "Bitiş: 01.01.2029");
check("O1-8", await extend(end("2027-03-15"), "+3 ay"), "Yeni bitiş: 15.06.2027");
check("O1-9", await extend(end("2027-01-31"), "+1 yıl"), "Yeni bitiş: 31.01.2028");
check("O1 süresi dolmuş: bugünden", await extend(end("2026-11-01"), "+1 ay"), "Yeni bitiş: 23.01.2027");
check("O1 süresiz: bugünden", await extend(null, "+1 yıl"), "Yeni bitiş: 23.12.2027");

expiresAt = end("2027-01-31");
const historyOf = async page => {
  await page.locator("[data-history] .ev").first().waitFor();
  return page.locator("[data-history]").evaluate((box, name) => ({
    satir: box.querySelectorAll(".ev").length,
    dugme: box.querySelectorAll("button").length,
    ad: [...box.querySelectorAll(".sub")].filter(sub => sub.textContent.includes(name)).length,
    etiket: box.querySelectorAll("i").length,
  }), NAME);
};
const PLAIN = { satir: 3, dugme: 0, ad: 3, etiket: 0 };
for (const [suffix, size] of [["masaustu", {}], ["telefon", { width: 390, height: 844 }]]) {
  for (const [id, hash, row] of [["O2-1", "kullananlar", "#installList button.row"], ["O2-2", "lisanslar", "#licenseList button.row"]]) {
    const page = await open(hash, size);
    await page.locator(row).click();
    check(`${id} ${suffix}`, await historyOf(page), PLAIN);
    await page.locator("[data-history]").scrollIntoViewIfNeeded();
    await page.locator("[data-history] .ev").last().scrollIntoViewIfNeeded();
    await shot(page, `${id.toLowerCase()}-${suffix}`);
    await page.context().close();
  }
}
for (const [id, hash, box] of [["O2-3 Hareketler", "hareketler", "#eventList"], ["O2-4 Özet", "ozet", "#content .timeline"]]) {
  const page = await open(hash);
  await page.locator(`${box} .ev`).first().waitFor();
  const acts = await page.locator(`${box} .ev`).evaluateAll(rows => rows.map(row => row.querySelector("button.who")?.dataset.act || "düz yazı"));
  check(id, acts, ["open-installation", "open-installation", "open-license"]);
  await page.locator(box).scrollIntoViewIfNeeded();
  await shot(page, `${id.slice(0, 4).toLowerCase()}-masaustu`);
  const cards = [];
  for (const act of ["open-installation", "open-license"]) {
    const link = page.locator(`${box} button.who[data-act="${act}"]`).first();
    if (!(await link.count())) { cards.push("düğme yok"); continue; }
    await link.click();
    await page.locator("#modal:not([hidden])").waitFor();
    cards.push(await page.locator("#modalEyebrow").textContent());
    await page.locator("#modalClose").click();
  }
  check(`${id}: basınca açılan kart`, cards, ["Kullanan ofis", "Lisans"]);
  await page.context().close();
}
check("sayfa hatası", errors, []);
await browser.close();
server.close();
console.log(`# hücre ${count} · kalan ${failed}`);
process.exitCode = failed ? 1 : 0;
