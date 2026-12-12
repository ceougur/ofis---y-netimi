// DAR KONTROL H1 (2.5.3) — bağımsız incelemecinin dar betiği. Programın KENDİSİNİ (DEPO=<kopya>) gerçek tarayıcıyla sürer; deftere giden hesap
// veri tabanından (bank_lines gelir / gider satırı), istek gövdesi ağdan okunur. Beklenenler karar metninden: K-12 / F-7 = A — Diğer Gider varsayılanı
// 659, Diğer Gelir 649 (ayardaki), tür değişince YENİ türün varsayılanı, Düzelt kaydın kendi hesabı.
// Kullanım: DEPO=<kopya> BOLUM=T,D,K,B,V,R,W,X,M,F,S EKRAN=<klasör> node dar-h1.mjs
import { mkdtempSync, mkdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright";

const ROOT = path.resolve(process.env.DEPO || ".");
const { createApp } = await import(pathToFileURL(path.join(ROOT, "server", "app.mjs")).href);
const { createClient, installPageClock } = await import(pathToFileURL(path.join(ROOT, "test", "helpers.mjs")).href);
const PARTS = new Set(String(process.env.BOLUM || "T,D,K,B,V,R,W,X,M,F,S").split(","));
const SHOTS = process.env.EKRAN ? path.resolve(process.env.EKRAN) : "";
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const PASS = "Prova-Admin-2026!";
const UPASS = "Prova-Kullanici-2026!";
const NOW = "2026-03-20T12:00:00+03:00";
const TODAY = "2026-03-20";
const root = mkdtempSync(path.join(tmpdir(), "dk-h1-"));
const app = createApp({ dataDir: path.join(root, "data"), backupDir: path.join(root, "backups"), logLevel: "warn", scheduleBackups: false, now: NOW, env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0", HUKUK_LICENSE_URL: "http://127.0.0.1:9" }, license: { enforce: false, machineId: "a1b2c3d4e5f60718293a4b5c6d7e8f46" }, startLicenseTimers: false });
const { port } = await app.listen(0, "127.0.0.1");
const BASE = `http://127.0.0.1:${port}`;
const unwrap = r => (r.data && typeof r.data === "object" && "ok" in r.data ? (r.data.ok ? r.data.data : r.data) : r.data);
const api = createClient(BASE);
await api.login("admin", PASS);
const must = async (label, promise) => {
  const res = await promise;
  if (res.status !== 200) throw new Error(`${label}: ${res.status} ${JSON.stringify(res.data).slice(0, 300)}`);
  return unwrap(res);
};
await must("kurulum geç", api.post("/api/workspace/bank/setup/dismiss", {}));
const ziraat = await must("hesap", api.post("/api/workspace/bank/accounts", { bankName: "Ziraat Bankası", name: "Ana TL Hesabı", kind: "demand", opening: { date: "2026-03-01", amount: "500.000", confirmed: true } }));
await must("kart", api.post("/api/workspace/bank/accounts", { bankName: "Garanti BBVA", name: "Şirket Kartı", kind: "card", creditLimit: "50.000", opening: { date: "2026-03-01", amount: "5.000", confirmed: true } }));
await must("kredi", api.post("/api/workspace/bank/accounts", { bankName: "Garanti BBVA", name: "Ticari Kredi", kind: "loan", opening: { date: "2026-03-01", amount: "0", confirmed: true } }));
await must("ikinci", api.post("/api/workspace/bank/accounts", { bankName: "İş Bankası", name: "Ek TL", kind: "demand", opening: { date: "2026-03-01", amount: "10.000", confirmed: true } }));
for (const [username, role] of [["muhasebe1", "muhasebe"], ["personel1", "personel"]]) await must(`kullanıcı ${username}`, api.post("/api/admin/users", { username, name: username, role, password: UPASS, mustChangePassword: false }));

const db = () => new DatabaseSync(app.config.dbPath, { readOnly: true });
const glRows = description => {
  const handle = db();
  try {
    return handle.prepare("SELECT e.no AS no, e.type AS type, e.status AS status, l.role AS role, l.gl AS gl, l.side AS side, l.try_minor AS minor FROM fin_events e JOIN bank_lines l ON l.event_id = e.id WHERE e.description = ? ORDER BY e.no, l.rowid").all(description).map(row => ({ ...row }));
  } finally {
    handle.close();
  }
};
const liveGl = description => glRows(description).filter(row => row.status !== "reversed" && (row.role === "income" || row.role === "expense")).map(row => `${row.no}:${row.role}:${row.gl}:${row.side}:${row.minor}`);

const out = [];
let rowsOk = 0;
let rowsBad = 0;
const log = (tag, cond, text) => {
  if (cond === true) rowsOk += 1;
  if (cond === false) rowsBad += 1;
  const line = `${cond === true ? "✓" : cond === false ? "✗" : "·"} [${tag}] ${text}`;
  out.push(line);
  console.log(line);
};
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const browser = await chromium.launch();
const newPage = async ({ width = 1360, height = 900, scheme = "light" } = {}) => {
  const context = await browser.newContext({ viewport: { width, height }, locale: "tr-TR", colorScheme: scheme });
  await context.addInitScript(() => document.addEventListener("DOMContentLoaded", () => document.head.appendChild(Object.assign(document.createElement("style"), { textContent: "#hof-license-bar,.hof-license-notice{display:none!important}" }))));
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  page.errorsSeen = [];
  page.on("pageerror", error => page.errorsSeen.push(error.message));
  page.bodies = [];
  page.on("request", request => {
    if (request.method() !== "POST" || !/\/api\/workspace\/bank\/(vouchers|plans|events\/[^/]+\/correct)/.test(new URL(request.url()).pathname)) return;
    try {
      page.bodies.push({ path: new URL(request.url()).pathname, body: request.postDataJSON() });
    } catch {
      page.bodies.push({ path: request.url(), body: null });
    }
  });
  await installPageClock(page, app.config.now);
  return page;
};
const login = async (page, user, password) => {
  await page.goto(`${BASE}/`);
  await page.fill("#hof-auth input[name=username]", user);
  await page.fill("#hof-auth input[name=password]", password);
  await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]);
  await page.waitForSelector("#hof-sidecard", { timeout: 60000 });
};
const bankWin = ".hof-bank-modal";
const modal = ".hof-modal-backdrop.is-visible";
const F = "form.hof-bank-voucher";
const glValue = page => page.$eval(`${F} [name="gl"]`, node => node.value).catch(() => "YOK");
const glOptions = page => page.$$eval(`${F} [name="gl"] option`, list => list.map(node => node.value)).catch(() => []);
const typeValue = page => page.$eval(`${F} [name="type"]`, node => node.value).catch(() => "");
const openBank = async page => {
  if (!(await page.$(bankWin))) {
    await page.click('#hof-sidecard [data-action="bank"]');
    await page.waitForSelector(`${bankWin} .hof-bank-tabs`);
  }
  await page.click(`${bankWin} .hof-bank-tabs [data-tab="movements"]`);
  await page.waitForSelector(`${bankWin} [data-act="v-other"]`);
};
const openOther = async page => {
  await openBank(page);
  await page.click(`${bankWin} [data-act="v-other"]`);
  await page.waitForSelector(`${F} [name="type"]`);
  await sleep(250);
};
const openPlan = async page => {
  await openBank(page);
  await page.click(`${bankWin} [data-act="plan-new"]`);
  await page.waitForSelector(`${F} [name="type"]`);
  await sleep(250);
};
const setType = async (page, value) => {
  await page.selectOption(`${F} [name="type"]`, value);
  await sleep(120);
};
const pickGl = async (page, value) => {
  const shown = await page.$eval(`${F} [name="gl"]`, node => !node.closest("details:not([open])")).catch(() => false);
  if (!shown) await page.click(`${F} details[data-adv] summary`);
  await page.selectOption(`${F} [name="gl"]`, value);
  await sleep(100);
};
const close = async page => {
  await page.keyboard.press("Escape");
  const q = page.locator(modal, { hasText: "Kaydedilmemiş Değişiklik" }).locator('[data-answer="yes"]');
  if (await q.waitFor({ timeout: 1200 }).then(() => true, () => false)) await q.last().click();
  await page.waitForSelector(F, { state: "detached", timeout: 5000 }).catch(() => null);
  await sleep(150);
};
const save = async (page, { amount, description, date = "" }) => {
  await page.selectOption(`${F} [name="accountId"]`, ziraat.id).catch(() => null);
  if (amount) await page.fill(`${F} [name="amount"]`, amount);
  if (description) await page.fill(`${F} [name="description"]`, description);
  if (date) await page.fill(`${F} [name="date"]`, date);
  const before = page.bodies.length;
  await page.click(`${F} button[type="submit"]`);
  const gone = await page.waitForSelector(F, { state: "detached", timeout: 10000 }).then(() => true, () => false);
  const err = gone ? "" : await page.$eval(`${F} .hof-form-error`, node => node.textContent.trim()).catch(() => "");
  if (!gone) await close(page);
  return { body: page.bodies.length > before ? page.bodies[page.bodies.length - 1].body : null, error: err };
};
const DEF = { other_in: "649", other_out: "659" };

let admin;
try {
  admin = await newPage();
  await login(admin, "admin", PASS);

  if (PARTS.has("T")) {
    // (a) Tür değişimi: Diğer İşlem formunda (5 tür) ve Planlı İşlem formunda (bütün türler) her başlangıç türünden Diğer Gelir / Diğer Gider'e.
    // Başlangıç Diğer Gelir / Gider ise önce elle varsayılan DIŞI hesap seçilir (646 / 770): yeni tür kendi varsayılanına dönmeli.
    for (const [formName, opener] of [["Diğer İşlem", openOther], ["Planlı İşlem", openPlan]]) {
      await opener(admin);
      const all = await admin.$$eval(`${F} [name="type"] option`, list => list.map(node => node.value));
      await close(admin);
      for (const from of all)
        for (const to of ["other_in", "other_out"]) {
          if (from === to) continue;
          await opener(admin);
          await setType(admin, from);
          if (from === "other_in") await pickGl(admin, "646");
          if (from === "other_out") await pickGl(admin, "770");
          await setType(admin, to);
          const got = await glValue(admin);
          log("T", got === DEF[to], `${formName}: ${from}${from.startsWith("other") ? (from === "other_in" ? "(elle 646)" : "(elle 770)") : ""} → ${to}: kutu ${got} (beklenen ${DEF[to]}) seçenekler ${(await glOptions(admin)).join("/")}`);
          await close(admin);
        }
    }
    // Aynı tür içinde elle seçim korunur, gidiş-dönüşte varsayılana döner; kaydedilen DB.
    await openOther(admin);
    await setType(admin, "other_out");
    await pickGl(admin, "780");
    await setType(admin, "other_in");
    await setType(admin, "other_out");
    const back = await glValue(admin);
    const r = await save(admin, { amount: "1.111", description: "DK-T gidis-donus" });
    log("T", back === "659" && liveGl("DK-T gidis-donus").join() .includes(":expense:659:D:111100"), `Gider(elle 780) → Gelir → Gider: kutu ${back}; defter ${liveGl("DK-T gidis-donus").join(" ")}; gövde gl=${r.body?.gl} ${r.error}`);
    // Planlı İşlem kaydı DB'de (plan yükü) Gelir→Gider sonrası.
    await openPlan(admin);
    await setType(admin, "other_in");
    await setType(admin, "fee");
    await setType(admin, "other_out");
    await admin.selectOption(`${F} [name="accountId"]`, ziraat.id);
    await admin.fill(`${F} [name="plannedDate"]`, TODAY);
    await admin.fill(`${F} [name="amount"]`, "1.212");
    await admin.fill(`${F} [name="description"]`, "DK-T plan");
    await admin.click(`${F} button[type="submit"]`);
    await admin.waitForSelector(F, { state: "detached", timeout: 10000 }).catch(() => null);
    const handle = db();
    const plan = handle.prepare("SELECT payload_json AS p FROM bank_plans WHERE description = ?").get("DK-T plan");
    handle.close();
    log("T", plan && JSON.parse(plan.p).gl === "659", `Planlı İşlem Gelir → Masraf → Gider kaydı: plan yükü gl=${plan ? JSON.parse(plan.p).gl : "plan yok"}`);
  }

  if (PARTS.has("D")) {
    // (b) Düzelt: kaydın kendi hesabıyla açılır; HİÇBİR ŞEYE DOKUNMADAN Düzelt ve Kaydet → yeni kayıt aynı hesapta (DB).
    const cases = [...["653", "656", "659", "770", "780"].map(gl => ["other_out", gl]), ...["642", "646", "649"].map(gl => ["other_in", gl])];
    for (const [index, [type, gl]] of cases.entries()) {
      const description = `DK-D ${type} ${gl}`;
      const old = await must(description, api.post("/api/workspace/bank/vouchers", { type, accountId: ziraat.id, amount: `2.0${10 + index}`, date: "2026-03-18", description, gl, similarOk: true }));
      await admin.reload({ waitUntil: "load" });
      await admin.waitForSelector("#hof-sidecard", { timeout: 60000 });
      await openBank(admin);
      await admin.waitForSelector(`${bankWin} .hof-bank-moves tbody tr[data-event="${old.id}"]`, { timeout: 10000 });
      await admin.click(`${bankWin} .hof-bank-moves tbody tr[data-event="${old.id}"]`);
      await admin.waitForSelector(`${bankWin} [data-act="ev-correct"]:not([disabled])`, { timeout: 10000 });
      await admin.click(`${bankWin} [data-act="ev-correct"]`);
      await admin.waitForSelector(`${F} [name="gl"]`, { state: "attached" });
      await sleep(250);
      const shown = await glValue(admin);
      const hint = await admin.$eval(`${F} [name="gl"]`, node => { const s = node.closest(".hof-field")?.querySelector(":scope > small"); return s && !s.hidden ? s.textContent.trim() : ""; }).catch(() => "");
      const before = admin.bodies.length;
      await admin.click(`${F} button[type="submit"]`);
      const gone = await admin.waitForSelector(F, { state: "detached", timeout: 10000 }).then(() => true, () => false);
      const err = gone ? "" : await admin.$eval(`${F} .hof-form-error`, node => node.textContent.trim()).catch(() => "");
      if (!gone) await close(admin);
      await sleep(300);
      const body = admin.bodies.length > before ? admin.bodies[admin.bodies.length - 1].body : null;
      const live = liveGl(description);
      log("D", shown === gl && live.length === 1 && live[0].includes(`:${gl}:`), `Düzelt ${type} ${gl}: açılışta kutu ${shown}; ipucu "${hint}"; dokunmadan kaydet → defter (canlı) ${live.join(" ")}; gövde gl=${body?.gl ?? "—"} ${err ? `HATA: ${err}` : ""}`);
      await admin.keyboard.press("Escape").catch(() => null);
      await sleep(200);
    }
  }

  if (PARTS.has("K")) {
    // (f) Kira 9.000: ekrandan Diğer Gelir → (klavye) Diğer Gider → 19.03 → Kaydet; mizan ve Gelir Tablosu.
    await admin.reload({ waitUntil: "load" });
    await admin.waitForSelector("#hof-sidecard", { timeout: 60000 });
    await openOther(admin);
    await admin.focus(`${F} [name="type"]`);
    await admin.keyboard.press("ArrowDown");
    await sleep(150);
    const r = await save(admin, { amount: "9.000", description: "Mart ofis kirası (faturasız)", date: "2026-03-19" });
    log("K", liveGl("Mart ofis kirası (faturasız)").some(row => row.includes(":expense:659:D:900000")), `Kira 9.000 ekrandan: defter ${liveGl("Mart ofis kirası (faturasız)").join(" ")}; gövde ${JSON.stringify(r.body)} ${r.error}`);
    const ledger = await must("mizan", api.get("/api/workspace/ledger"));
    const bal = code => ledger.trial?.accounts?.find(row => row.code === code)?.balance;
    log("K", null, `Mizan: 653=${bal("653")} 659=${bal("659")} 770=${bal("770")} 649=${bal("649")}`);
    const inc = await api.get("/api/workspace/financial-statements/income-statement?from=2026-01-01&to=2026-03-20");
    const flat = JSON.stringify(unwrap(inc));
    const find = code => [...flat.matchAll(new RegExp(`.{0,140}"${code}[^"]*".{0,140}`, "g"))].map(m => m[0]).slice(0, 3).join(" ‖ ") || "yok";
    log("K", null, `Gelir Tablosu (${inc.status}; ${flat.length} bayt): 653 → ${find("653")} | 659 → ${find("659")}`);
  }

  if (PARTS.has("B")) {
    // (H1-c) İstek gövdesi: aynı girişle tam gövde (hesap alanı açıkça 770 seçilerek) — eski / yeni kopyada karşılaştırılır.
    await openOther(admin);
    await setType(admin, "other_out");
    await pickGl(admin, "770");
    const r = await save(admin, { amount: "3.333", description: "DK-B govde", date: "2026-03-17" });
    const body = { ...(r.body || {}) };
    log("B", null, `Gövde anahtarları: ${Object.keys(body).sort().join(",")} · gövde ${JSON.stringify(body)}`);
    log("B", null, `Defter (bütün satırlar): ${glRows("DK-B govde").map(row => `${row.role}:${row.gl}:${row.side}:${row.minor}`).join(" ")}`);
    await openOther(admin);
    const r2 = await save(admin, { amount: "3.334", description: "DK-B gelir", date: "2026-03-17" });
    log("B", null, `Diğer Gelir varsayılan gövde ${JSON.stringify(r2.body)} · defter ${glRows("DK-B gelir").map(row => `${row.role}:${row.gl}:${row.side}:${row.minor}`).join(" ")}`);
  }

  if (PARTS.has("V")) {
    // (c) Görünüm: masaüstü açık / koyu tema, 390 px; hesaplanmış stil; ekran okuyucu adı; Tab sırası.
    for (const [name, opts] of [["masaustu-acik", {}], ["masaustu-koyu", { scheme: "dark" }], ["telefon-390", { width: 390, height: 844 }], ["telefon-390-koyu", { width: 390, height: 844, scheme: "dark" }]]) {
      const page = await newPage({ ...opts, width: 1360, height: 900 });
      await login(page, "admin", PASS);
      await openBank(page);
      if (opts.width) {
        await page.setViewportSize({ width: opts.width, height: opts.height });
        await sleep(300);
      }
      await page.click(`${bankWin} [data-act="v-other"]`);
      await page.waitForSelector(`${F} [name="type"]`);
      await sleep(250);
      await page.fill(`${F} [name="amount"]`, "9.000");
      await page.selectOption(`${F} [name="type"]`, "other_out");
      await sleep(150);
      await page.$eval(`${F} [name="gl"]`, node => node.scrollIntoView({ block: "center" })).catch(() => null);
      if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${name}.png`) });
      const info = await page.$eval(`${F} [name="gl"]`, node => {
        const field = node.closest(".hof-field");
        const pick = el => { const s = getComputedStyle(el); const b = el.getBoundingClientRect(); return { n: el.name, fam: s.fontFamily.slice(0, 30), size: s.fontSize, h: Math.round(b.height), w: Math.round(b.width), border: `${s.borderTopWidth} ${s.borderTopStyle} ${s.borderTopColor}`, rad: s.borderTopLeftRadius, bg: s.backgroundColor, color: s.color, top: Math.round(b.top), left: Math.round(b.left) }; };
        const amount = node.form.querySelector('[name="amount"]');
        const desc = node.form.querySelector('[name="description"]');
        const small = field.querySelector(":scope > small");
        const sb = small?.getBoundingClientRect();
        const docW = document.documentElement.scrollWidth;
        return { gl: pick(node), amount: pick(amount), desc: pick(desc), inDetails: Boolean(node.closest("details")), small: small ? { hidden: small.hidden, text: small.textContent, color: getComputedStyle(small).color, w: Math.round(sb.width), right: Math.round(sb.right) } : null, viewW: innerWidth, docW, fieldRight: Math.round(field.getBoundingClientRect().right) };
      });
      log("V", null, `${name}: ${JSON.stringify(info)}`);
      const aria = await page.locator(`${F} [name="gl"]`).ariaSnapshot().catch(error => `okunamadı: ${error.message}`);
      log("V", null, `${name} ekran okuyucu: ${aria.replace(/\n/g, " ⏎ ")}`);
      if (name === "masaustu-acik") {
        // Tab sırası: türden açıklamaya.
        await page.focus(`${F} [name="type"]`);
        const order = [];
        for (let i = 0; i < 8; i += 1) {
          await page.keyboard.press("Tab");
          order.push(await page.evaluate(() => document.activeElement?.name || document.activeElement?.tagName));
        }
        log("V", null, `Tab sırası (Diğer Gider): ${order.join(" → ")}`);
        // Klavyeyle hesap seçimi: Tab ile kutuya gel, ArrowDown → 770 → Kaydet.
        await page.focus(`${F} [name="amount"]`);
        await page.keyboard.press("Tab");
        const at = await page.evaluate(() => document.activeElement?.name);
        await page.keyboard.press("ArrowDown");
        await sleep(100);
        const kv = await glValue(page);
        log("V", at === "gl" && kv === "770", `Tutar'dan Tab → odak ${at}; ArrowDown → ${kv} (659'dan sonraki 770 beklenir)`);
      }
      log("V", page.errorsSeen.length === 0, `${name} sayfa hatası: ${page.errorsSeen.join(" | ") || "yok"}`);
      await page.context().close();
    }
  }

  if (PARTS.has("R")) {
    // (j) Muhasebe rolü formu açar, Düzelt eder; personel açamaz.
    const old = await must("rol kaydı", api.post("/api/workspace/bank/vouchers", { type: "other_out", accountId: ziraat.id, amount: "1.500", date: "2026-03-16", description: "DK-R 780", gl: "780", similarOk: true }));
    const m = await newPage();
    await login(m, "muhasebe1", UPASS);
    await openOther(m);
    await setType(m, "other_out");
    log("R", (await glValue(m)) === "659", `muhasebe: Diğer Gider kutusu ${await glValue(m)}`);
    await close(m);
    await openBank(m);
    await m.waitForSelector(`${bankWin} .hof-bank-moves tbody tr[data-event="${old.id}"]`, { timeout: 10000 });
    await m.click(`${bankWin} .hof-bank-moves tbody tr[data-event="${old.id}"]`);
    await m.waitForSelector(`${bankWin} [data-act="ev-correct"]:not([disabled])`, { timeout: 10000 });
    await m.click(`${bankWin} [data-act="ev-correct"]`);
    await m.waitForSelector(`${F} [name="gl"]`, { state: "attached" });
    await sleep(250);
    const shown = await glValue(m);
    await m.click(`${F} button[type="submit"]`);
    await m.waitForSelector(F, { state: "detached", timeout: 10000 }).catch(() => null);
    await sleep(300);
    log("R", shown === "780" && liveGl("DK-R 780").join().includes(":780:"), `muhasebe Düzelt: açılış ${shown}; dokunmadan kaydet → ${liveGl("DK-R 780").join(" ")}`);
    await m.context().close();
    const p = await newPage();
    await login(p, "personel1", UPASS);
    const hasBank = await p.$('#hof-sidecard [data-action="bank"]');
    log("R", null, `personel: Banka düğmesi ${hasBank ? "var" : "yok"}`);
    await p.context().close();
  }

  if (PARTS.has("W")) {
    // (g) İki sekme aynı anda: sekme 1 Diğer Gider (elle 780), sekme 2 Diğer Gelir varsayılan; ikisi de kaydedilir.
    const p2 = await newPage();
    await login(p2, "admin", PASS);
    await openOther(admin);
    await openOther(p2);
    await setType(admin, "other_out");
    await pickGl(admin, "780");
    await setType(p2, "other_out");
    await setType(p2, "other_in");
    const a = await save(admin, { amount: "1.001", description: "DK-W sekme1" });
    const b = await save(p2, { amount: "1.002", description: "DK-W sekme2" });
    log("W", liveGl("DK-W sekme1").join().includes(":780:") && liveGl("DK-W sekme2").join().includes(":649:"), `sekme1 ${liveGl("DK-W sekme1").join(" ")} (gövde ${a.body?.gl}); sekme2 ${liveGl("DK-W sekme2").join(" ")} (gövde ${b.body?.gl})`);
    // Form açıkken Banka Ayarları'nda varsayılan değişir (başka sekmeden API): açık formda tür değişimi neyi kurar, kayıt nereye.
    await openOther(admin);
    await must("ayar 770", api.put("/api/workspace/bank/settings", { values: { gl: { otherExpense: "770" } } }));
    await setType(admin, "other_out");
    const stale = await glValue(admin);
    const c = await save(admin, { amount: "1.003", description: "DK-W ayar" });
    log("W", null, `form açıkken ayar 770'e değişti: kutu ${stale}; defter ${liveGl("DK-W ayar").join(" ")} (gövde ${c.body?.gl})`);
    await openOther(admin);
    await setType(admin, "other_out");
    log("W", (await glValue(admin)) === "770", `form yeniden açılınca Diğer Gider kutusu ${await glValue(admin)} (ayardaki 770)`);
    await close(admin);
    await must("ayar geri", api.put("/api/workspace/bank/settings", { values: { gl: { otherExpense: "659" } } }));
    await p2.context().close();
  }

  if (PARTS.has("X")) {
    // (g) Hızlı art arda tür değişimi (klavye, beklemesiz) — sonunda Diğer Gider.
    await openOther(admin);
    await admin.focus(`${F} [name="type"]`);
    for (let i = 0; i < 4; i += 1) await admin.keyboard.press("ArrowDown");
    for (let i = 0; i < 4; i += 1) await admin.keyboard.press("ArrowUp");
    for (let i = 0; i < 3; i += 1) await admin.keyboard.press("ArrowDown");
    await admin.keyboard.press("ArrowUp");
    await admin.keyboard.press("ArrowUp");
    await sleep(100);
    const t = await typeValue(admin);
    const r = await save(admin, { amount: "1.004", description: "DK-X hizli" });
    log("X", t === "other_out" && liveGl("DK-X hizli").join().includes(":659:"), `hızlı klavye: tür ${t}; defter ${liveGl("DK-X hizli").join(" ")} (gövde ${r.body?.gl})`);
  }

  if (PARTS.has("M")) {
    // (H1-a) Kaydın hesabı listede olmayabilir mi: Elle Banka Fişi (çok satırlı) API'den, beyaz liste dışı hesap.
    const res = await api.post("/api/workspace/bank/vouchers", { type: "other_out", accountId: ziraat.id, amount: "100", date: TODAY, description: "DK-M elle", lines: [{ role: "bank", side: "C", amount: "100", accountId: ziraat.id }, { role: "expense", side: "D", amount: "60", gl: "770" }, { role: "expense", side: "D", amount: "40", gl: "653" }] });
    log("M", null, `Elle Banka Fişi API: ${res.status} ${JSON.stringify(res.data).slice(0, 200)}`);
    const res2 = await api.post("/api/workspace/bank/vouchers", { type: "other_out", accountId: ziraat.id, amount: "100", date: TODAY, description: "DK-M disi", gl: "760" });
    log("M", null, `Beyaz liste dışı 760: ${res2.status} ${JSON.stringify(res2.data).slice(0, 160)}`);
    const res3 = await api.put("/api/workspace/bank/settings", { values: { gl: { otherExpense: "653" } } });
    log("M", null, `Ayarda Diğer Gider 653 (beyaz listede): ${res3.status}`);
    await openOther(admin);
    await setType(admin, "other_out");
    log("M", null, `ayar 653 iken Diğer Gider kutusu: ${await glValue(admin)}`);
    await close(admin);
    await api.put("/api/workspace/bank/settings", { values: { gl: { otherExpense: "659" } } });
    const res4 = await api.put("/api/workspace/bank/settings", { values: { gl: { otherExpense: "760" } } });
    log("M", null, `Ayarda Diğer Gider 760 (liste dışı): ${res4.status} ${JSON.stringify(res4.data).slice(0, 160)}`);
  }

  if (PARTS.has("F")) {
    // (H1-b) 210-temel adım 4 metin süzgeci: eski (innerText) ile yeni (seçilmemiş seçenekler çıkarılmış) arasındaki fark — hangi metin artık denetlenmiyor.
    await openOther(admin);
    const oldText = await admin.$$eval(`${F} .hof-field`, nodes => nodes.filter(node => node.offsetParent !== null).map(node => node.innerText.replace(/\s+/g, " ").trim()).join(" | "));
    const newText = await admin.$$eval(`${F} .hof-field`, nodes => nodes.filter(node => node.offsetParent !== null).map(node => { const copy = node.cloneNode(true); const picked = new Map([...node.querySelectorAll("select")].map((select, index) => [index, select.selectedIndex])); copy.querySelectorAll("select").forEach((select, index) => [...select.options].forEach((option, i) => i !== picked.get(index) && option.remove())); return copy.textContent.replace(/\s+/g, " ").trim(); }).join(" | "));
    log("F", null, `innerText (eski süzgeç): ${oldText}`);
    log("F", null, `yeni süzgeç: ${newText}`);
    const types = ["Diğer Gider", "Kart Borcu Ödemesi", "Kredi Kullanımı", "Kredi Geri Ödemesi"];
    log("F", null, `tür seçenekleri eski metinde: ${types.filter(t => oldText.includes(t)).join(", ") || "yok"}; yeni metinde: ${types.filter(t => newText.includes(t)).join(", ") || "yok"}`);
    await close(admin);
  }

  if (PARTS.has("A")) {
    // (a) Banka Ayarları'nda varsayılan AYNI SEKMEDE ekrandan değişir (Hesap Eşlemeleri → Diğer Gider 770 / Diğer Gelir 642 → Ayarları Kaydet), sonra
    // + Diğer İşlem: kutu ayardaki hesabı mı gösteriyor, kayıt deftere hangi hesapla gidiyor. Ön koşul: form bu oturumda bir kez açılmış (olağan kullanım).
    await admin.reload({ waitUntil: "load" });
    await admin.waitForSelector("#hof-sidecard", { timeout: 60000 });
    await openOther(admin);
    await setType(admin, "other_out");
    const first = await glValue(admin);
    await close(admin);
    await admin.click(`${bankWin} .hof-bank-tabs [data-tab="settings"]`);
    await admin.waitForSelector(`${bankWin} [data-set="gl.otherExpense"]`, { state: "attached" });
    if (!(await admin.$eval(`${bankWin} [data-set="gl.otherExpense"]`, node => node.offsetParent !== null))) await admin.click(`${bankWin} [data-act="advanced"]`);
    await admin.selectOption(`${bankWin} [data-set="gl.otherExpense"]`, "770");
    await admin.selectOption(`${bankWin} [data-set="gl.otherIncome"]`, "642");
    await admin.click(`${bankWin} [data-act="save-settings"]`);
    await admin.waitForSelector(".hof-toast", { timeout: 5000 }).catch(() => null);
    await sleep(500);
    const stored = (await must("ayar oku", api.get("/api/workspace/bank/settings"))).values.gl;
    if (SHOTS) await admin.screenshot({ path: path.join(SHOTS, "ayar-kaydedildi.png") });
    await openOther(admin);
    const inNow = await glValue(admin);
    await setType(admin, "other_out");
    const outNow = await glValue(admin);
    if (SHOTS) await admin.screenshot({ path: path.join(SHOTS, "ayardan-sonra-diger-gider.png") });
    const r = await save(admin, { amount: "4.321", description: "DK-A ayar ayni sekme" });
    const live = liveGl("DK-A ayar ayni sekme");
    log("A", outNow === "770" && inNow === "642" && live.join().includes(":770:"), `ilk açılışta Gider kutusu ${first}; ekrandan kaydedilen ayar Diğer Gider ${stored.otherExpense} / Diğer Gelir ${stored.otherIncome}; sonra + Diğer İşlem: Gelir kutusu ${inNow} (beklenen 642), Gider kutusu ${outNow} (beklenen 770); defter ${live.join(" ")} (gövde ${r.body?.gl})`);
    await openOther(admin);
    await setType(admin, "other_out");
    log("A", null, `bir kayıttan sonra yeniden açılan formda Gider kutusu ${await glValue(admin)}`);
    await close(admin);
    await must("ayar geri", api.put("/api/workspace/bank/settings", { values: { gl: { otherExpense: "659", otherIncome: "649" } } }));
  }

  if (PARTS.has("N")) {
    // (i) Komşu formlar: Masraf, Faiz (Gelir / Gider), Transfer — hesap kutusu görünmez; (H1-d) form açılışı ve 6 tür değişiminde giden API istekleri.
    const seen = [];
    const onReq = request => { if (new URL(request.url()).pathname.startsWith("/api/")) seen.push(`${request.method()} ${new URL(request.url()).pathname}`); };
    for (const [act, type] of [["v-fee", ""], ["v-interest", "interest_in"], ["v-interest", "interest_out"], ["v-transfer", ""]]) {
      await openBank(admin);
      await admin.click(`${bankWin} [data-act="${act}"]`).catch(() => null);
      const opened = await admin.waitForSelector(`${F} [name="amount"]`, { timeout: 5000 }).then(() => true, () => false);
      if (!opened) {
        log("N", null, `${act}: form açılmadı`);
        continue;
      }
      if (type) await setType(admin, type);
      const vis = await admin.$eval(`${F} [name="gl"]`, node => node.closest(".hof-field").offsetParent !== null).catch(() => "yok");
      const note = await admin.$eval(`${F} [data-gl-note]`, node => node.textContent.trim()).catch(() => "");
      log("N", vis === false, `${act}${type ? ` ${type}` : ""}: hesap kutusu görünür=${vis}; Gelişmiş notu "${note.slice(0, 90)}"`);
      await close(admin);
    }
    await openBank(admin);
    admin.on("request", onReq);
    await admin.click(`${bankWin} [data-act="v-other"]`);
    await admin.waitForSelector(`${F} [name="type"]`);
    await sleep(800);
    const atOpen = seen.length;
    for (const t of ["other_out", "card_payment", "other_in", "loan_draw", "other_out", "other_in"]) await setType(admin, t);
    await sleep(500);
    admin.off("request", onReq);
    log("N", null, `form açılışında ${atOpen} API isteği (${seen.slice(0, atOpen).join(", ")}); 6 tür değişiminde ${seen.length - atOpen} istek (${seen.slice(atOpen).join(", ")})`);
    await close(admin);
  }

  if (PARTS.has("S")) {
    // Ay / yıl dönümü: sahte saat 1 Ocak — Diğer Gider varsayılanı ve kayıt tarihi (yalnız tarih alanı; hesap kuralı tarihten bağımsız olmalı).
    log("S", null, "atlandı (hesap kuralı tarihe bağlı değil; kodda tarih okunmuyor)");
  }
} catch (error) {
  log("HATA", false, `beklenmeyen: ${error.stack || error.message}`);
  if (SHOTS && admin) await admin.screenshot({ path: path.join(SHOTS, "hata.png"), fullPage: true }).catch(() => null);
} finally {
  log("SON", admin?.errorsSeen?.length === 0, `admin sayfa hatası: ${admin?.errorsSeen?.join(" | ") || "yok"}`);
  console.log(`\nDK-H1 (${ROOT}): ${rowsOk} uygun, ${rowsBad} aykırı`);
  await browser.close();
  await app.close();
  rmSync(root, { recursive: true, force: true });
}
