import "/home/user/ofis---y-netimi/.claude/worktrees/agent-a9c484b570caec232/test/fixtures/surec-saati-sabah.mjs";
import { chromium } from "playwright";
import { mkdtempSync, mkdirSync } from "node:fs"; import path from "node:path"; import { tmpdir } from "node:os";
import { bootVersion, CURRENT } from "/home/user/ofis---y-netimi/.claude/worktrees/agent-a9c484b570caec232/test/guvenilirlik/surumler.mjs";
import { ADMIN_PASSWORD, installPageClock } from "/home/user/ofis---y-netimi/.claude/worktrees/agent-a9c484b570caec232/test/helpers.mjs";
import { createClock } from "/home/user/ofis---y-netimi/.claude/worktrees/agent-a9c484b570caec232/server/lib/clock.mjs";
import { takas } from "/home/user/ofis---y-netimi/.claude/worktrees/agent-a9c484b570caec232/test/fixtures/devir-d4b2-ortak.mjs";
const W = "/api/workspace", M = ".hof-modal-backdrop.is-visible", UST = `${M}:nth-last-child(1 of ${M})`, KART = `${M} [data-accounts]`;
const p = (...a) => console.log("   ", ...a.map(x => (typeof x === "string" ? x : JSON.stringify(x))));
const kok = mkdtempSync(path.join(tmpdir(), "e-devir-")), dirs = { dataDir: path.join(kok, "data"), backupDir: path.join(kok, "backups") };
const shots = process.env.EKRAN_DIR; mkdirSync(shots, { recursive: true });
const must = async (ad, s) => { const r = await s; if (r.status !== 200) throw new Error(`${ad}: ${r.status} ${JSON.stringify(r.data).slice(0, 400)}`); return r.data; };
const env = { HUKUK_LICENSE_URL: "http://127.0.0.1:9" }, saat = t => createClock({ time: t, fixed: true });
let s = await bootVersion("v2.5.4", { ...dirs, env, now: saat("2026-12-28T10:00:00+03:00") }), api = await s.login();
const kasa = await api.post(`${W}/cash/opening`, { amount: "100.000", date: "2026-10-01" }); if (kasa.status !== 200) p("kasa", kasa.status);
const id = {}; for (const [k, name, type] of [["a", "Ev Sahibi", "other"], ["b", "Borçlu Olduğumuz", "supplier"], ["c", "Avans Tedarik", "supplier"], ["m", "Müşteri", "customer"]]) id[k] = (await must(name, api.post(`${W}/accounts`, { name, type, registeredOn: "2026-06-01" }))).id;
const h = async (k, b) => (await must("h", api.post(`${W}/accounts/${id[k]}/entries`, b))).entryId;
await h("a", { kind: "out", amount: "9.000", date: "2026-10-16", method: "cash", note: "ekim kirası" }); await h("b", { kind: "credit", amount: "3.000", date: "2026-11-10" }); await h("c", { kind: "out", amount: "2.000", date: "2026-12-05", method: "cash" }); await h("m", { kind: "debt", amount: "500", date: "2026-12-06" });
await must("fatura", api.post(`${W}/invoices`, { kind: "purchase", number: "D-1", accountId: id.c, issueDate: "2026-12-10", lines: [{ name: "Mal", qty: 1, unitPrice: "600", vatRate: 0 }], payment: { rest: "open" } }));
await s.close(); const N = "2027-01-05T10:00:00+03:00";
s = await bootVersion("v2.5.4", { ...dirs, env, now: saat(N) }); api = await s.login(); const { job } = await takas(api); p("devir 2.5.4", job.state, job.error || ""); await s.close();
s = await bootVersion("v2.5.4", { ...dirs, env, now: saat(N) }); await s.login(); await s.close();
const clock = saat(N); s = await bootVersion(CURRENT, { ...dirs, env, now: clock }); api = await s.login(); const store = s.app.store;
const kisa = k => store.all("SELECT id,kind,amount,date,source,gl_reason g,expense_open_minor a,devir_run r FROM account_entries WHERE account_id=? ORDER BY rowid", id[k]).map(r => `${r.kind}:${r.amount}:${r.date}${r.source ? "/" + r.source : ""}${r.g ? "/" + r.g : ""}${r.a >= 0 ? "/A" + r.a : ""}${r.r ? "/devir" : ""}`);
for (const k of Object.keys(id)) p(k, kisa(k));
const hata = []; const br = await chromium.launch(); const ctx = await br.newContext({ viewport: { width: 1366, height: 900 }, locale: "tr-TR" }); await ctx.addInitScript(() => document.addEventListener("DOMContentLoaded", () => document.head.appendChild(Object.assign(document.createElement("style"), { textContent: "#hof-license-bar,.hof-license-notice,#hof-notices{display:none!important}" }))));
const g = await ctx.newPage(); g.setDefaultTimeout(12000); g.on("pageerror", e => hata.push(e.message)); await installPageClock(g, clock);
const metin = q => g.$eval(q, n => (n.getClientRects().length ? n.innerText : "").replace(/\s+/g, " ").trim()).catch(() => ""); const kapat = async () => { for (let i = 0; i < 6 && (await g.$(M)); i += 1) { const e = await g.$(`${UST} [data-answer="yes"]`); if (e) await e.click().catch(() => null); else await g.keyboard.press("Escape"); await g.waitForTimeout(250); } };
const kart = async k => { await kapat(); await g.evaluate(v => void window.HOF.accounts.open(v), id[k]); await g.waitForSelector(`${KART} .hof-plan-title`); await g.waitForTimeout(500); }; const satir = () => g.$$eval(`${KART} .hof-plans-entries tbody tr`, r => r.map(x => [...x.children].map(c => c.innerText.replace(/\s+/g, " ").trim()).join(" ; "))); const shot = n => g.screenshot({ path: `${shots}/${n}.png` });
try {
  await g.goto(`${s.base}/`); await g.fill("#hof-auth input[name=username]", "admin"); await g.fill("#hof-auth input[name=password]", ADMIN_PASSWORD); await Promise.all([g.waitForEvent("load"), g.click('#hof-auth button[type="submit"]')]); await g.waitForSelector("#hof-sidecard", { timeout: 60000 }); await g.waitForFunction(() => Boolean(window.HOF?.accounts?.open && window.HOF?.dues)); await g.waitForTimeout(1500);
  p("takvim", await g.$$eval(".hof-payment-pill", n => [...new Set(n.map(x => x.innerText.replace(/\s+/g, " ")))]));
  for (const k of ["a", "c"]) { await kart(k); p("kart", k, await satir()); await shot(`kart-${k}`); }
  await g.evaluate(() => void window.HOF.accounts.writeExpense()); await g.waitForSelector(`${UST} [data-expense-pane] table, ${UST} [data-expense-why]`); await g.waitForTimeout(400); p("toplu", await metin(`${UST} [data-expense-pane]`)); await shot("toplu");
  await kapat(); await g.evaluate(() => void window.HOF.overview.openReports("vade")); await g.waitForSelector(`${UST} .hof-rep-vade`); await g.selectOption(`${UST} [data-field="direction"]`, "avans"); await g.waitForTimeout(1000); p("vade avans", await g.$$eval(`${UST} .hof-rep-vade tbody tr[data-due-row]`, r => r.map(x => x.innerText.replace(/\s+/g, " ")))); await shot("vade");
  // Yeni yılda: açık 3.000 devreden + 12.000 kira
  await kart("b"); await g.click(`${KART} [data-entry="out"]`); await g.waitForSelector(`${UST} form [name="amount"]`); await g.waitForTimeout(700); await g.click(`${UST} [name="amount"]`); await g.keyboard.type("12.000", { delay: 45 }); await g.keyboard.press("Tab"); await g.click(`${UST} .hof-check:has([name="expense"])`); await g.selectOption(`${UST} [name="expenseCode"]`, "rent"); p("form", await metin(`${UST} [data-expense-note]`)); await shot("form-b");
  await g.click(`${UST} form button[type="submit"]`); await g.waitForSelector(".hof-toast"); await g.waitForTimeout(700); p("bildirim", await metin(".hof-toast"), kisa("b"), (await must("k", api.get(`${W}/accounts/${id.b}`))).totals.balance);
  // Ev sahibi: devreden 9.000 avans varken Ocak kirası 9.000 işaretli
  await kart("a"); await g.click(`${KART} [data-entry="out"]`); await g.waitForSelector(`${UST} form [name="amount"]`); await g.waitForTimeout(700); await g.fill(`${UST} [name="amount"]`, "9.000"); await g.click(`${UST} .hof-check:has([name="expense"])`); p("form a", await metin(`${UST} [data-expense-note]`)); await g.click(`${UST} form button[type="submit"]`); await g.waitForTimeout(1500); p(await metin(".hof-toast"), kisa("a")); await kart("a"); p("kart a", await satir());
  p("mutabakat", (await must("m", api.get(`${W}/ledger/integrity`))).ok);
} catch (e) { p("HATA", e.message.slice(0, 400)); await shot("hata"); } finally { p("sayfa hatası", hata); await br.close(); await s.close(); }
