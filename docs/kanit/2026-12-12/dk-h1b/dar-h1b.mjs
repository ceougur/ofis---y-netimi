// DAR KONTROL H1b (2.5.3) — bağımsız incelemecinin dar betiği. Programın KENDİSİNİ (DEPO=<kopya>) gerçek tarayıcıyla sürer; deftere giden hesap
// veri tabanından (bank_lines), plan yükü bank_plans'tan, istek gövdesi ağdan okunur. Beklenenler karar metninden: K-12 (varsayılan 659 / 649, ayarda
// değiştirilmişse ayardaki), S-H1DK2-1 = A (plan kendi hesabını taşır, Gerçekleştir'de yazıyla), H1 kuralları 1–3.
// Kullanım: DEPO=<kopya> BOLUM=A,B,U,D,G,I,V EKRAN=<klasör> node dar-h1b.mjs
import { mkdtempSync, mkdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright";

const ROOT = path.resolve(process.env.DEPO || ".");
const { createApp } = await import(pathToFileURL(path.join(ROOT, "server", "app.mjs")).href);
const { createClient, installPageClock } = await import(pathToFileURL(path.join(ROOT, "test", "helpers.mjs")).href);
const PARTS = new Set(String(process.env.BOLUM || "A,B,U,D,G,I,V").split(","));
const SHOTS = process.env.EKRAN ? path.resolve(process.env.EKRAN) : "";
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const PASS = "Prova-Admin-2026!";
const UPASS = "Prova-Kullanici-2026!";
const NOW = "2026-03-20T12:00:00+03:00";
const TODAY = "2026-03-20";
const root = mkdtempSync(path.join(tmpdir(), "dk-h1b-"));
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
for (const [username, role] of [["muhasebe1", "muhasebe"], ["avukat1", "avukat"]]) await must(`kullanıcı ${username}`, api.post("/api/admin/users", { username, name: username, role, password: UPASS, mustChangePassword: false }));
const mapi = createClient(BASE);
await mapi.login("muhasebe1", UPASS);

const db = () => new DatabaseSync(app.config.dbPath, { readOnly: true });
const lines = description => {
  const handle = db();
  try {
    return handle.prepare("SELECT e.no AS no, e.status AS status, l.role AS role, l.gl AS gl, l.side AS side, l.try_minor AS minor FROM fin_events e JOIN bank_lines l ON l.event_id = e.id WHERE e.description = ? AND l.role <> 'bank' ORDER BY e.no, l.rowid").all(description).map(r => `${r.no}:${r.status}:${r.role}:${r.gl}:${r.side}:${r.minor}`);
  } finally {
    handle.close();
  }
};
const eventCount = description => {
  const handle = db();
  try {
    return handle.prepare("SELECT COUNT(*) AS n FROM fin_events WHERE description = ?").get(description).n;
  } finally {
    handle.close();
  }
};
const planRow = description => {
  const handle = db();
  try {
    const row = handle.prepare("SELECT id, status, planned_date AS date, payload_json AS payload FROM bank_plans WHERE description = ?").get(description);
    return row ? { id: row.id, status: row.status, date: row.date, payload: JSON.parse(row.payload || "{}") } : null;
  } finally {
    handle.close();
  }
};
const storedGl = async () => (await must("ayar oku", api.get("/api/workspace/bank/settings"))).values.gl;
const setGl = async gl => must("ayar", api.put("/api/workspace/bank/settings", { values: { gl } }));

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
const prep = async page => {
  page.setDefaultTimeout(15000);
  page.errorsSeen = [];
  page.on("pageerror", error => page.errorsSeen.push(error.message));
  page.bodies = [];
  page.on("request", request => {
    if (request.method() !== "POST" || !/\/api\/workspace\/bank\/(vouchers|plans)/.test(new URL(request.url()).pathname)) return;
    try {
      page.bodies.push({ path: new URL(request.url()).pathname, body: request.postDataJSON() });
    } catch {
      page.bodies.push({ path: request.url(), body: null });
    }
  });
  await installPageClock(page, app.config.now);
  return page;
};
const newPage = async ({ width = 1360, height = 900, scheme = "light" } = {}) => {
  const context = await browser.newContext({ viewport: { width, height }, locale: "tr-TR", colorScheme: scheme });
  await context.addInitScript(() => document.addEventListener("DOMContentLoaded", () => document.head.appendChild(Object.assign(document.createElement("style"), { textContent: "#hof-license-bar,.hof-license-notice{display:none!important}" }))));
  return prep(await context.newPage());
};
const login = async (page, user, password) => {
  await page.goto(`${BASE}/`);
  if (await page.waitForSelector("#hof-auth input[name=username]", { timeout: 4000 }).then(() => true, () => false)) {
    await page.fill("#hof-auth input[name=username]", user);
    await page.fill("#hof-auth input[name=password]", password);
    await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]);
  }
  await page.waitForSelector("#hof-sidecard", { timeout: 60000 });
  await sleep(500);
};
const reload = async page => {
  await page.reload({ waitUntil: "load" });
  await page.waitForSelector("#hof-sidecard", { timeout: 60000 });
  await sleep(500);
};
const bankWin = ".hof-bank-modal";
const modal = ".hof-modal-backdrop.is-visible";
const top = `${modal}:nth-last-child(1 of ${modal})`;
const F = "form.hof-bank-voucher";
const glValue = page => page.$eval(`${F} [name="gl"]`, node => node.value).catch(() => "YOK");
const noteText = page => page.$eval(`${F} [data-gl-note]`, node => node.textContent.trim()).catch(() => "");
const openBank = async (page, tab = "movements") => {
  if (!(await page.$(bankWin))) {
    await page.click('#hof-sidecard [data-action="bank"]');
    await page.waitForSelector(`${bankWin} .hof-bank-tabs`);
  }
  await page.click(`${bankWin} .hof-bank-tabs [data-tab="${tab}"]`);
  if (tab === "movements") await page.waitForSelector(`${bankWin} [data-act="v-other"]`);
};
const openAct = async (page, act, wait = `${F} [name="amount"]`) => {
  await openBank(page);
  await page.click(`${bankWin} [data-act="${act}"]`);
  await page.waitForSelector(wait);
  await sleep(250);
};
const openOther = page => openAct(page, "v-other", `${F} [name="type"]`);
const openPlanForm = page => openAct(page, "plan-new", `${F} [name="type"]`);
const setType = async (page, value) => {
  await page.selectOption(`${F} [name="type"]`, value);
  await sleep(120);
};
const close = async page => {
  await page.keyboard.press("Escape");
  const q = page.locator(modal, { hasText: "Kaydedilmemiş Değişiklik" }).locator('[data-answer="yes"]');
  if (await q.waitFor({ timeout: 1000 }).then(() => true, () => false)) await q.last().click();
  await page.waitForSelector(F, { state: "detached", timeout: 5000 }).catch(() => null);
  await sleep(150);
};
const save = async (page, { amount, description }) => {
  await page.selectOption(`${F} [name="accountId"]`, ziraat.id).catch(() => null);
  if (amount) await page.fill(`${F} [name="amount"]`, amount);
  if (description) await page.fill(`${F} [name="description"]`, description);
  const before = page.bodies.length;
  await page.click(`${F} button[type="submit"]`);
  const gone = await page.waitForSelector(F, { state: "detached", timeout: 10000 }).then(() => true, () => false);
  const err = gone ? "" : await page.$eval(`${F} .hof-form-error`, node => node.textContent.trim()).catch(() => "");
  if (!gone) await close(page);
  await sleep(300);
  return { body: page.bodies.length > before ? page.bodies[page.bodies.length - 1].body : null, error: err };
};
const settingsTab = async page => {
  await openBank(page, "settings");
  await page.waitForSelector(`${bankWin} [data-set="gl.otherExpense"]`, { state: "attached" });
  if (!(await page.$eval(`${bankWin} [data-set="gl.otherExpense"]`, node => node.offsetParent !== null))) await page.click(`${bankWin} [data-act="advanced"]`);
  await page.waitForSelector(`${bankWin} [data-set="gl.otherExpense"]`, { state: "visible" });
};
const saveSettingsUi = async (page, values) => {
  await settingsTab(page);
  for (const [key, value] of Object.entries(values)) await page.selectOption(`${bankWin} [data-set="gl.${key}"]`, value);
  const [res] = await Promise.all([page.waitForResponse(r => r.request().method() === "PUT" && new URL(r.url()).pathname === "/api/workspace/bank/settings"), page.click(`${bankWin} [data-act="save-settings"]`)]);
  await sleep(300);
  return res.status();
};
let planNo = 0;
const makePlanApi = async (description, extra = {}) => must(`plan ${description}`, api.post("/api/workspace/bank/plans", { type: "other_out", accountId: ziraat.id, amount: `1.${String(100 + (planNo += 1)).padStart(3, "0")}`, plannedDate: TODAY, repeat: "none", description, ...extra }));
const openPlanned = async page => {
  await openBank(page);
  const on = await page.$eval(`${bankWin} [data-act="mv-planned"]`, node => node.getAttribute("aria-pressed") === "true").catch(() => false);
  if (!on) await page.click(`${bankWin} [data-act="mv-planned"]`);
  await sleep(400);
};
const runLine = page => page.$eval(top, node => node.querySelector("[data-plan-gl]")?.textContent.trim() || "").catch(() => "MODAL YOK");
const openRun = async (page, planId) => {
  await openPlanned(page);
  await page.waitForSelector(`${bankWin} [data-act="plan-run"][data-plan="${planId}"]`, { timeout: 10000 });
  await page.click(`${bankWin} [data-act="plan-run"][data-plan="${planId}"]`);
  await page.waitForSelector(`${top} form [name="date"]`);
  await sleep(250);
};
const submitTop = async page => {
  await page.click(`${top} form button[type="submit"]`);
  await sleep(1200);
  const again = page.locator(modal, { hasText: "Yine de" }).locator('[data-answer="yes"]');
  if (await again.count()) {
    log("not", null, "benzer işlem sorusu çıktı → Yine de Kaydet");
    await again.last().click();
    await sleep(1200);
  }
};
const DEF = { otherExpense: "659", otherIncome: "649" };

let admin;
try {
  admin = await newPage();
  await login(admin, "admin", PASS);

  if (PARTS.has("A")) {
    // (a) AYNI SEKME, YENİLEMEDEN: önbellek dolu → ekrandan Ayarları Kaydet → bütün açılış yolları; sonra Bölümü Varsayılana Dön; yanıtı kaybolan kayıt.
    const before659 = await must("eski kayıt", api.post("/api/workspace/bank/vouchers", { type: "other_out", accountId: ziraat.id, amount: "1.659", date: "2026-03-18", description: "A eski 659" }));
    const plan659 = await makePlanApi("A plan 659", { gl: "659" });
    await reload(admin);
    await openOther(admin);
    const pIn = await glValue(admin);
    await setType(admin, "other_out");
    const pOut = await glValue(admin);
    await close(admin);
    await openAct(admin, "v-fee");
    const pFee = await noteText(admin);
    await close(admin);
    log("A", pIn === "649" && pOut === "659", `ön koşul (önbellek dolu): Gelir ${pIn}, Gider ${pOut}; Masraf notu "${pFee.slice(0, 60)}"`);
    const st = await saveSettingsUi(admin, { otherExpense: "770", otherIncome: "642", fee: "653", interestIncome: "649" });
    const g = await storedGl();
    log("A", st === 200 && g.otherExpense === "770", `ekrandan Ayarları Kaydet ${st}: sunucu Diğer Gider ${g.otherExpense}, Diğer Gelir ${g.otherIncome}, Masraf ${g.fee}, Faiz Geliri ${g.interestIncome}`);
    if (SHOTS) await admin.screenshot({ path: path.join(SHOTS, "A-ayar-kaydedildi.png") });
    // + Diğer İşlem
    await openOther(admin);
    const aIn = await glValue(admin);
    await setType(admin, "other_out");
    const aOut = await glValue(admin);
    if (SHOTS) await admin.screenshot({ path: path.join(SHOTS, "A-diger-gider-770.png") });
    let r = await save(admin, { amount: "3.101", description: "A diger" });
    log("A", aIn === "642" && aOut === "770" && lines("A diger").join().includes(":expense:770:D:310100"), `+ Diğer İşlem (yenilemeden): Gelir ${aIn} (642), Gider ${aOut} (770); defter ${lines("A diger").join(" ")}; gövde gl=${r.body?.gl} ${r.error}`);
    // Gelir kaydı da (Gelir kutusu deftere).
    await openOther(admin);
    r = await save(admin, { amount: "3.102", description: "A gelir" });
    log("A", lines("A gelir").join().includes(":income:642:C:310200"), `+ Diğer İşlem Gelir dokunmadan Kaydet: defter ${lines("A gelir").join(" ")}; gövde gl=${r.body?.gl}`);
    // + Planlı İşlem
    await openPlanForm(admin);
    await setType(admin, "other_in");
    const plIn = await glValue(admin);
    await setType(admin, "other_out");
    const plOut = await glValue(admin);
    await admin.selectOption(`${F} [name="accountId"]`, ziraat.id);
    await admin.fill(`${F} [name="plannedDate"]`, TODAY);
    await admin.fill(`${F} [name="amount"]`, "3.103");
    await admin.fill(`${F} [name="description"]`, "A plan yeni");
    await admin.click(`${F} button[type="submit"]`);
    await admin.waitForSelector(F, { state: "detached", timeout: 10000 }).catch(() => null);
    await sleep(300);
    log("A", plIn === "642" && plOut === "770" && planRow("A plan yeni")?.payload.gl === "770", `+ Planlı İşlem: Gelir ${plIn}, Gider ${plOut}; plan yükü gl=${planRow("A plan yeni")?.payload.gl}`);
    // Masraf / Faiz formlarının Gelişmiş notu + Masraf kaydı
    await openAct(admin, "v-fee");
    const fNote = await noteText(admin);
    r = await save(admin, { amount: "103", description: "A masraf" });
    log("A", fNote.startsWith("Hesap: 653") && lines("A masraf").join().includes(":653:"), `Masraf formu notu "${fNote.slice(0, 50)}"; defter ${lines("A masraf").join(" ")} ${r.error}`);
    await openAct(admin, "v-interest");
    const iNote = await noteText(admin);
    await close(admin);
    log("A", iNote.startsWith("Hesap: 649"), `Faiz formu notu "${iNote.slice(0, 50)}"`);
    // İşlemi Düzelt (kural 2: kaydın kendi hesabı 659)
    await openBank(admin);
    await admin.waitForSelector(`${bankWin} .hof-bank-moves tbody tr[data-event="${before659.id}"]`, { timeout: 10000 }).catch(() => null);
    const planned = await admin.$eval(`${bankWin} [data-act="mv-planned"]`, node => node.getAttribute("aria-pressed") === "true").catch(() => false);
    if (planned) await admin.click(`${bankWin} [data-act="mv-planned"]`);
    await admin.waitForSelector(`${bankWin} .hof-bank-moves tbody tr[data-event="${before659.id}"]`, { timeout: 10000 });
    await admin.click(`${bankWin} .hof-bank-moves tbody tr[data-event="${before659.id}"]`);
    await admin.waitForSelector(`${bankWin} [data-act="ev-correct"]:not([disabled])`, { timeout: 10000 });
    await admin.click(`${bankWin} [data-act="ev-correct"]`);
    await admin.waitForSelector(`${F} [name="gl"]`, { state: "attached" });
    await sleep(250);
    const dGl = await glValue(admin);
    await close(admin);
    await admin.click(`${bankWin} [data-act="back"]`).catch(() => null);
    log("A", dGl === "659", `İşlemi Düzelt (ayar 770 iken eski 659 kaydı): kutu ${dGl} (kaydın kendi hesabı 659)`);
    // Gerçekleştir: ayardan önce kurulmuş 659 planı → satır 659, defter 659 (plan kendi hesabı)
    await openRun(admin, plan659.id);
    const l659 = await runLine(admin);
    await submitTop(admin);
    log("A", l659.startsWith("Hesap: 659") && lines("A plan 659").join().includes(":expense:659:"), `Gerçekleştir (659 planı, ayar 770): satır "${l659}"; defter ${lines("A plan 659").join(" ")}`);
    // Bölümü Varsayılana Dön (Hesap Eşlemeleri bölümü) — yenilemeden
    await openOther(admin);
    await close(admin);
    await settingsTab(admin);
    const section = await admin.$eval(`${bankWin} [data-set="gl.otherExpense"]`, node => node.closest("[data-section]")?.dataset.section || "");
    const [resR] = await Promise.all([admin.waitForResponse(x => x.request().method() === "POST" && new URL(x.url()).pathname === "/api/workspace/bank/settings/reset"), admin.click(`${bankWin} [data-act="reset-section"][data-section="${section}"]`)]);
    await sleep(300);
    const gR = await storedGl();
    await openOther(admin);
    const rIn = await glValue(admin);
    await setType(admin, "other_out");
    const rOut = await glValue(admin);
    r = await save(admin, { amount: "3.104", description: "A bolum sifir" });
    log("A", resR.status() === 200 && gR.otherExpense === "659" && rIn === "649" && rOut === "659" && lines("A bolum sifir").join().includes(":659:"), `Bölümü Varsayılana Dön (${section}) ${resR.status()}: sunucu ${gR.otherExpense}/${gR.otherIncome}/Masraf ${gR.fee}; form Gelir ${rIn}, Gider ${rOut}; defter ${lines("A bolum sifir").join(" ")}`);
    // Ayar kaydının YANITI kaybolur (sunucu yazdı, istemci 500 gördü): önbellek ne yapar — hemen ve canlı olaydan sonra.
    await openOther(admin);
    await close(admin);
    await settingsTab(admin);
    await admin.route("**/api/workspace/bank/settings", async route => {
      if (route.request().method() !== "PUT") return route.continue();
      await route.fetch();
      await route.fulfill({ status: 500, contentType: "application/json", body: JSON.stringify({ ok: false, error: "yapay" }) });
    });
    await admin.selectOption(`${bankWin} [data-set="gl.otherExpense"]`, "770");
    await admin.click(`${bankWin} [data-act="save-settings"]`);
    await sleep(100);
    await admin.unroute("**/api/workspace/bank/settings");
    const gL = await storedGl();
    await openOther(admin);
    await setType(admin, "other_out");
    const lostNow = await glValue(admin);
    await close(admin);
    await sleep(1500);
    await openOther(admin);
    await setType(admin, "other_out");
    const lostLater = await glValue(admin);
    await close(admin);
    log("A", lostLater === "770", `yanıtı kaybolan ayar kaydı (sunucu ${gL.otherExpense}): hemen açılan form ${lostNow}; 1,5 sn sonra ${lostLater}`);
    // Reddedilen ayar kaydı (Avukat: bank.settings yok) — API 403; sunucu değişmez.
    const avu = createClient(BASE);
    await avu.login("avukat1", UPASS);
    const rej = await avu.put("/api/workspace/bank/settings", { values: { gl: { otherExpense: "653" } } });
    log("A", rej.status === 403 && (await storedGl()).otherExpense === "770", `yetkisiz ayar kaydı ${rej.status}; sunucu Diğer Gider ${(await storedGl()).otherExpense}`);
    await setGl(DEF);
    await sleep(800);
  }

  if (PARTS.has("B")) {
    // (b) Aynı kullanıcının iki sekmesi; iki kullanıcı; canlı bağlantı kesik.
    await reload(admin);
    const tab2 = await prep(await admin.context().newPage());
    await login(tab2, "admin", PASS);
    await admin.bringToFront();
    await openOther(admin);
    await close(admin);
    // B1: sekme 2 ekrandan kaydeder; sekme 1 olay gelince (≤ 2 sn) formu açar.
    const s2 = await saveSettingsUi(tab2, { otherExpense: "770" });
    await sleep(1500);
    await admin.bringToFront();
    await openOther(admin);
    await setType(admin, "other_out");
    const b1 = await glValue(admin);
    let r = await save(admin, { amount: "4.101", description: "B iki sekme" });
    log("B", b1 === "770" && lines("B iki sekme").join().includes(":770:"), `aynı kullanıcı sekme 2 ekrandan kaydetti (${s2}); sekme 1 (yenilemeden) Gider ${b1}; defter ${lines("B iki sekme").join(" ")}`);
    await setGl(DEF);
    await sleep(1200);
    // B2: yarış — ayar API'den değişir, sekme 1 formu HEMEN (olay gelmeden) açar.
    await openOther(admin);
    await close(admin);
    await setGl({ otherExpense: "770" });
    await openOther(admin);
    await setType(admin, "other_out");
    const b2now = await glValue(admin);
    r = await save(admin, { amount: "4.102", description: "B yaris" });
    log("B", null, `yarış: ayar değişir değişmez (olay gelmeden) açılan form Gider ${b2now}; defter ${lines("B yaris").join(" ")} (gövde ${r.body?.gl}) — formun ayar değişikliğinden ÖNCE açılmasıyla eşdeğer`);
    await setGl(DEF);
    await sleep(1200);
    // B3: canlı bağlantı KESİK (yalnız /api/events engelli; öbür istekler çalışır) → başka kullanıcı (Muhasebe) ayarı değiştirir → sekme 1 formu açar.
    await openOther(admin);
    await close(admin);
    await admin.route("**/api/events**", route => route.abort());
    await admin.evaluate(() => window.HOF.live.reconnect());
    await sleep(1500);
    await must("muhasebe ayar", mapi.put("/api/workspace/bank/settings", { values: { gl: { otherExpense: "770" } } }));
    await sleep(3000);
    await openOther(admin);
    await setType(admin, "other_out");
    const b3 = await glValue(admin);
    r = await save(admin, { amount: "4.103", description: "B kopuk" });
    log("B", b3 === "770", `canlı bağlantı kesikken başka kullanıcı ayarı 770 yaptı; sekme 1 Gider ${b3}; defter ${lines("B kopuk").join(" ")} (gövde ${r.body?.gl})`);
    // Bağlantı geri gelir: kaç saniyede formda 770?
    await setGl(DEF);
    await sleep(500);
    await openOther(admin);
    await close(admin);
    await must("muhasebe ayar 2", mapi.put("/api/workspace/bank/settings", { values: { gl: { otherExpense: "770" } } }));
    await sleep(1000);
    const t0 = Date.now();
    await admin.unroute("**/api/events**");
    let seenAt = -1;
    const trail = [];
    for (let i = 0; i < 20; i += 1) {
      await openOther(admin);
      await setType(admin, "other_out");
      const v = await glValue(admin);
      await close(admin);
      trail.push(`${((Date.now() - t0) / 1000).toFixed(1)}s:${v}`);
      if (v === "770") {
        seenAt = (Date.now() - t0) / 1000;
        break;
      }
      await sleep(1000);
    }
    const conn = await admin.evaluate(() => window.HOF.live.connected());
    log("B", null, `bağlantı engeli kalkınca (tarayıcı kendisi yeniden bağlanır): ${trail.join(" ")}; 770 görüldü ${seenAt >= 0 ? `${seenAt.toFixed(1)} sn` : "HİÇ (20 deneme)"}; bağlı=${conn}`);
    await setGl(DEF);
    await sleep(800);
    // B4: iki kullanıcı — Muhasebe ekrandan kaydeder, admin (yenilemeden) açar.
    const mu = await newPage();
    await login(mu, "muhasebe1", UPASS);
    await admin.bringToFront();
    await openOther(admin);
    await close(admin);
    const sm = await saveSettingsUi(mu, { otherIncome: "642" });
    await sleep(1500);
    await openOther(admin);
    const b4 = await glValue(admin);
    await close(admin);
    log("B", b4 === "642", `Muhasebe ekrandan Diğer Gelir 642 kaydetti (${sm}); admin (yenilemeden) Gelir ${b4}`);
    await mu.context().close();
    await tab2.close();
    await setGl(DEF);
    await sleep(800);
  }

  if (PARTS.has("P")) {
    // Sonda: aynı kullanıcının başka oturumu (API) ayarı değiştirir; sekmeye hangi canlı olaylar gelir, form açılışında voucher-meta isteği gider mi.
    await reload(admin);
    await admin.evaluate(() => {
      window.__ev = [];
      for (const name of ["live:workspace.changed", "live:overview.changed", "live:resync", "live:hello"]) window.HOF.on(name, d => window.__ev.push(`${name.slice(5)}${d?.kind ? `(${d.kind}${d.settings ? ",settings" : ""})` : d?.kinds ? `(${d.kinds})` : ""}`));
    });
    const metaReq = [];
    admin.on("request", req => new URL(req.url()).pathname.endsWith("/voucher-meta") && metaReq.push(Date.now()));
    for (const [label, who] of [["aynı kullanıcı (API oturumu)", api], ["Muhasebe (API)", mapi]]) {
      await setGl(DEF);
      await sleep(1500);
      await openOther(admin);
      await close(admin);
      await admin.evaluate(() => (window.__ev = []));
      const n0 = metaReq.length;
      await must("sonda ayar", who.put("/api/workspace/bank/settings", { values: { gl: { otherExpense: "770" } } }));
      await sleep(1500);
      const ev = await admin.evaluate(() => window.__ev.join(" "));
      await openOther(admin);
      await setType(admin, "other_out");
      const v = await glValue(admin);
      await close(admin);
      log("P", null, `${label} ayarı 770 yaptı: 1,5 sn içinde gelen olaylar [${ev}]; sonra form Gider ${v}; voucher-meta isteği ${metaReq.length - n0}`);
    }
    // Kopuk bağlantı: /api/events engellenir, bağlantı yeniden kurulmaya zorlanır — engel gerçekten tutuyor mu.
    await setGl(DEF);
    await sleep(1500);
    await openOther(admin);
    await close(admin);
    const evReq = [];
    admin.on("request", req => new URL(req.url()).pathname.startsWith("/api/events") && evReq.push(`${req.url().slice(-30)}`));
    admin.on("requestfailed", req => new URL(req.url()).pathname.startsWith("/api/events") && evReq.push(`FAILED`));
    await admin.route("**/api/events**", route => route.abort());
    await admin.evaluate(() => window.HOF.live.reconnect());
    await sleep(1500);
    await admin.evaluate(() => (window.__ev = []));
    const n1 = metaReq.length;
    await must("sonda ayar kopuk", mapi.put("/api/workspace/bank/settings", { values: { gl: { otherExpense: "770" } } }));
    await sleep(3000);
    const ev2 = await admin.evaluate(() => window.__ev.join(" "));
    const conn = await admin.evaluate(() => window.HOF.live.connected());
    await openOther(admin);
    await setType(admin, "other_out");
    const v2 = await glValue(admin);
    await close(admin);
    log("P", null, `KOPUK: events istekleri [${evReq.join(" ")}]; bağlı=${conn}; gelen olaylar [${ev2}]; form Gider ${v2}; voucher-meta isteği ${metaReq.length - n1}`);
    await admin.unroute("**/api/events**");
    await setGl(DEF);
  }

  if (PARTS.has("U")) {
    // (c, H1b-c) Planlı işlem satırı: hesapsız plan (API), kaçış, Masraf planı.
    await setGl({ otherExpense: "770" });
    await reload(admin);
    const noGl = await makePlanApi("U hesapsiz");
    log("U", null, `API'den hesapsız Diğer Gider planı: yük ${JSON.stringify(planRow("U hesapsiz")?.payload)}`);
    await openRun(admin, noGl.id);
    const lNo = await runLine(admin);
    await submitTop(admin);
    log("U", null, `hesapsız plan Gerçekleştir (ayar 770): satır "${lNo || "yok"}"; defter ${lines("U hesapsiz").join(" ")}`);
    const xss = await api.post("/api/workspace/bank/plans", { type: "other_out", accountId: ziraat.id, amount: "1.000", plannedDate: TODAY, repeat: "none", description: "U xss", gl: '<img src=x onerror="window.__xss=1">' });
    log("U", null, `API'den hesap alanı HTML olan plan: ${xss.status} ${JSON.stringify(xss.data).slice(0, 160)}`);
    if (xss.status === 200) {
      await reload(admin);
      const id = planRow("U xss").id;
      await openRun(admin, id);
      const lx = await runLine(admin);
      const fired = await admin.evaluate(() => window.__xss === 1);
      const imgs = await admin.$eval(top, node => node.querySelectorAll("[data-plan-gl] img").length).catch(() => -1);
      log("U", !fired && imgs === 0, `kaçış: satır "${lx.slice(0, 80)}"; img düğümü ${imgs}; betik çalıştı=${fired}`);
      await close(admin);
      const ex = await api.post(`/api/workspace/bank/plans/${id}/execute`, { date: TODAY, expectedDate: TODAY });
      log("U", null, `HTML hesaplı plan Gerçekleştir (API): ${ex.status} ${JSON.stringify(ex.data).slice(0, 140)}`);
    }
    // Hesap adı hesap planındaki adla: ROLE_GL listesindeki her gider / gelir hesabı için plan → satır.
    const meta = await must("meta", api.get("/api/workspace/bank/voucher-meta"));
    const list = [...(meta.gl?.expense || []).map(c => ["other_out", c]), ...(meta.gl?.income || []).map(c => ["other_in", c])];
    const bad = [];
    for (const [type, code] of list) {
      const p = await makePlanApi(`U ad ${code}`, { type, gl: code });
      await reload(admin);
      await openRun(admin, p.id);
      const lt = await runLine(admin);
      await close(admin);
      const want = `Hesap: ${code} · ${meta.glNames[code]}`;
      if (lt !== want) bad.push(`${code}: "${lt}" ≠ "${want}"`);
      await api.del(`/api/workspace/bank/plans/${p.id}`);
    }
    log("U", bad.length === 0, `${list.length} hesap (${list.map(x => x[1]).join(",")}) için Gerçekleştir satırı = "Hesap: <kod> · <hesap planı adı>"${bad.length ? `; AYKIRI: ${bad.join(" | ")}` : ""}`);
    await setGl(DEF);
  }

  if (PARTS.has("D")) {
    // (d) Gerçekleştir penceresinin açılışı: voucher-meta düşerse; yavaşken çift tık.
    const pD = await makePlanApi("D meta yok", { gl: "653" });
    await reload(admin);
    await openPlanned(admin);
    await admin.route("**/api/workspace/bank/voucher-meta", route => route.abort());
    await admin.evaluate(() => window.HOF.emit("live:resync"));
    await sleep(50);
    await admin.click(`${bankWin} [data-act="plan-run"][data-plan="${pD.id}"]`);
    const opened = await admin.waitForSelector(`${top} form [name="date"]`, { timeout: 5000 }).then(() => true, () => false);
    const lD = opened ? await runLine(admin) : "";
    log("D", opened, `voucher-meta düşerken (önbellek boşaltıldı) Gerçekleştir: pencere açıldı=${opened}; satır "${lD}"`);
    if (opened) await close(admin);
    await admin.unroute("**/api/workspace/bank/voucher-meta");
    await sleep(600);
    // Yavaş meta + çift tık
    const pE = await makePlanApi("D cift", { gl: "653", amount: "1.234" });
    await reload(admin);
    await openPlanned(admin);
    await admin.waitForSelector(`${bankWin} [data-act="plan-run"][data-plan="${pE.id}"]`);
    await admin.route("**/api/workspace/bank/voucher-meta", async route => {
      await sleep(1500);
      await route.continue();
    });
    await admin.evaluate(() => window.HOF.emit("live:resync"));
    await sleep(30);
    await admin.click(`${bankWin} [data-act="plan-run"][data-plan="${pE.id}"]`);
    await admin.click(`${bankWin} [data-act="plan-run"][data-plan="${pE.id}"]`, { timeout: 2000 }).catch(() => null);
    await sleep(2500);
    const forms = await admin.$$eval(`${modal} form [name="date"]`, list => list.length);
    if (SHOTS) await admin.screenshot({ path: path.join(SHOTS, "D-cift-tik.png") });
    await admin.unroute("**/api/workspace/bank/voucher-meta");
    // Görünen her pencerede Gerçekleştir'e bas.
    const statuses = [];
    admin.on("response", res => {
      if (/\/plans\/[^/]+\/execute$/.test(new URL(res.url()).pathname)) statuses.push(res.status());
    });
    for (let i = 0; i < forms; i += 1) {
      await admin.click(`${top} form button[type="submit"]`).catch(() => null);
      await sleep(1500);
      const err = await admin.$eval(`${top} .hof-form-error`, node => node.textContent.trim()).catch(() => "");
      if (err) {
        statuses.push(`hata:"${err.slice(0, 80)}"`);
        await close(admin);
      }
    }
    log("D", eventCount("D cift") <= 1, `yavaş meta + çift tık: açık Gerçekleştir penceresi ${forms}; gönderim yanıtları ${statuses.join(", ")}; defterde kayıt ${eventCount("D cift")}`);
    await admin.keyboard.press("Escape").catch(() => null);
  }

  if (PARTS.has("E")) {
    // (d) zorla çift tık: önbellek boş + voucher-meta 1,5 sn gecikmeli; düğmeye AYNI anda iki kez basılır (eşzamanlı click()). Kaç pencere, kaç kayıt.
    for (const repeat of ["none", "monthly"]) {
      const desc = `E cift ${repeat}`;
      const pE = await makePlanApi(desc, { gl: "653", repeat });
      await reload(admin);
      await openPlanned(admin);
      await admin.waitForSelector(`${bankWin} [data-act="plan-run"][data-plan="${pE.id}"]`);
      await admin.route("**/api/workspace/bank/voucher-meta", async route => {
        await sleep(1500);
        await route.continue();
      });
      await admin.evaluate(id => {
        window.HOF.emit("live:resync");
        const btn = document.querySelector(`.hof-bank-modal [data-act="plan-run"][data-plan="${id}"]`);
        btn.click();
        btn.click();
      }, pE.id);
      await sleep(3000);
      const forms = await admin.$$eval(`${modal} form [name="date"]`, list => list.length);
      await admin.unroute("**/api/workspace/bank/voucher-meta");
      const got = [];
      const onRes = res => /\/plans\/[^/]+\/execute$/.test(new URL(res.url()).pathname) && got.push(res.status());
      admin.on("response", onRes);
      for (let i = 0; i < forms; i += 1) {
        await admin.click(`${top} form button[type="submit"]`).catch(() => null);
        await sleep(1500);
        const err = await admin.$eval(`${top} .hof-form-error`, node => node.textContent.trim()).catch(() => "");
        if (err) {
          got.push(`hata:"${err.slice(0, 90)}"`);
          await close(admin);
        }
      }
      admin.off("response", onRes);
      const pr = planRow(desc);
      log("E", eventCount(desc) === 1, `${repeat}: eşzamanlı iki tık → açık Gerçekleştir penceresi ${forms}; gönderimler ${got.join(", ")}; defterde kayıt ${eventCount(desc)}; plan ${pr?.status} ${pr?.date}`);
      await admin.keyboard.press("Escape").catch(() => null);
      await sleep(300);
    }
  }

  if (PARTS.has("G")) {
    // (g) 210-temel adım 4 süzgecinin dişi: İşlem Türü'ne ertelenmiş bir tür eklenirse (sahte seçenek) yeni süzgeç görür mü; hesap kutusunda seçili 646 sayılır mı.
    await reload(admin);
    await openOther(admin);
    const LATER = [/Kambiyo/, /Elle Banka Fişi/, /Avans/, /Ekstre Yükle/];
    const filt = async variant =>
      admin.$$eval(
        `${F} .hof-field`,
        (nodes, v) =>
          nodes
            .filter(node => node.offsetParent !== null)
            .map(node => {
              const copy = node.cloneNode(true);
              if (v === "yeni") {
                const picked = node.querySelector('select[name="gl"]')?.selectedIndex ?? -1;
                copy.querySelectorAll('select[name="gl"]').forEach(select => [...select.options].forEach((option, i) => i !== picked && option.remove()));
              } else {
                const picked = new Map([...node.querySelectorAll("select")].map((select, index) => [index, select.selectedIndex]));
                copy.querySelectorAll("select").forEach((select, index) => [...select.options].forEach((option, i) => i !== picked.get(index) && option.remove()));
              }
              return copy.textContent.replace(/\s+/g, " ").trim();
            })
            .join(" | "),
        variant,
      );
    const hits = text => LATER.filter(p => p.test(text)).map(p => p.source);
    const base = { yeni: hits(await filt("yeni")), eski: hits(await filt("eski")), n646: /\b646\b|\b656\b/.test(await filt("yeni")) };
    await admin.$eval(`${F} [name="type"]`, select => select.append(Object.assign(document.createElement("option"), { value: "fx_kambiyo", textContent: "Kambiyo İşlemi" })));
    const inj = { yeni: hits(await filt("yeni")), eski: hits(await filt("eski")) };
    await admin.$eval(`${F} [name="type"] option[value="fx_kambiyo"]`, node => node.remove());
    const pick646 = await admin.$$eval(`${F} [name="gl"] option`, list => list.map(o => o.value)).then(v => v.includes("646"));
    if (pick646) await admin.selectOption(`${F} [name="gl"]`, "646");
    const sel646 = /\b646\b|\b656\b/.test(await filt("yeni"));
    log("G", base.yeni.length === 0 && !base.n646 && inj.yeni.includes("Kambiyo") && inj.eski.length === 0 && sel646, `temiz form: yeni süzgeç ${base.yeni.join(",") || "temiz"}, 646/656 ${base.n646}; İşlem Türü'ne sahte "Kambiyo İşlemi" seçeneği: yeni süzgeç ${inj.yeni.join(",") || "GÖRMEDİ"}, eski süzgeç ${inj.eski.join(",") || "görmedi"}; hesap kutusunda 646 seçili → yeni süzgeç 646 sayar=${sel646}`);
    await close(admin);
  }

  if (PARTS.has("I")) {
    // (i) Muhasebe rolü: + Diğer İşlem ve Gerçekleştir.
    const pI = await makePlanApi("I muhasebe plan", { gl: "653" });
    const mu = await newPage();
    await login(mu, "muhasebe1", UPASS);
    await openOther(mu);
    await setType(mu, "other_out");
    const mGl = await glValue(mu);
    await close(mu);
    await openRun(mu, pI.id);
    const mLine = await runLine(mu);
    await submitTop(mu);
    log("I", mGl === "659" && mLine.startsWith("Hesap: 653") && lines("I muhasebe plan").join().includes(":653:"), `Muhasebe: Diğer Gider ${mGl}; Gerçekleştir satırı "${mLine}"; defter ${lines("I muhasebe plan").join(" ")}; sayfa hatası ${mu.errorsSeen.join(" | ") || "yok"}`);
    await mu.context().close();
  }

  if (PARTS.has("V")) {
    // (f) Görünüm: Gerçekleştir penceresi açık / koyu, masaüstü / 390 px; hesaplanmış stil (satır ↔ giriş metni).
    const pV = await makePlanApi("V gorunum plan aylik", { gl: "653", repeat: "monthly" });
    for (const [name, opts] of [["masaustu-acik", {}], ["masaustu-koyu", { scheme: "dark" }], ["telefon-390", { width: 390, height: 844 }], ["telefon-390-koyu", { width: 390, height: 844, scheme: "dark" }]]) {
      const p = await newPage({ ...opts, width: 1360, height: 900 });
      await login(p, "admin", PASS);
      await openRun(p, pV.id);
      if (opts.width) {
        await p.setViewportSize({ width: opts.width, height: opts.height });
        await sleep(400);
      }
      const info = await p.$eval(top, node => {
        const line = node.querySelector("[data-plan-gl]");
        const lead = line?.previousElementSibling;
        const pick = el => {
          const s = getComputedStyle(el);
          return [s.fontFamily.split(",")[0], s.fontSize, s.color, s.fontWeight, s.marginTop, s.marginBottom].join(" ");
        };
        const box = line?.getBoundingClientRect();
        return { text: line?.textContent, line: line ? pick(line) : "", lead: lead ? pick(lead) : "", gap: line && lead ? Math.round(box.top - lead.getBoundingClientRect().bottom) : null, overflow: document.documentElement.scrollWidth > window.innerWidth, inView: box ? box.right <= window.innerWidth : false };
      });
      if (SHOTS) await p.screenshot({ path: path.join(SHOTS, `V-${name}.png`) });
      log("V", info.line === info.lead && !info.overflow && info.inView, `${name}: "${info.text}" stil satır [${info.line}] ↔ giriş [${info.lead}]; aralık ${info.gap}px; yatay taşma ${info.overflow}`);
      await p.context().close();
    }
  }
} catch (error) {
  log("HATA", false, `beklenmeyen: ${error.stack || error.message}`);
  if (SHOTS && admin) await admin.screenshot({ path: path.join(SHOTS, "hata.png"), fullPage: true }).catch(() => null);
} finally {
  log("SON", null, `admin sayfa hatası: ${admin?.errorsSeen?.join(" | ") || "yok"}`);
  console.log(`\nDK-H1b (${ROOT}): ${rowsOk} uygun, ${rowsBad} aykırı`);
  await browser.close();
  await app.close();
  rmSync(root, { recursive: true, force: true });
}
