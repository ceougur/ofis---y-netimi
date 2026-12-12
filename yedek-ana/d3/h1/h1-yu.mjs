// 2.5.3 MM-İ H-1 ana oturum yeniden üretimi (ders 16): Banka → + Diğer İşlem → İşlem Türü 'Diğer Gider' (klavyeyle) → formun hesap (gl) değeri; sonra 1.234,56 TL kaydedilir,
// kayıtlı satırın hesabı veri tabanından (bank_lines) okunur. Beklenen (karar F-7 = A, kural kitabı K-12): 659. MM-İ'nin bulgusu: 653.
// Kullanım: URL=<adres> SAAT=<ISO> PAROLA=<test parolası> node h1-yu.mjs <ekran-klasörü>
import { createRequire } from "node:module";
const require = createRequire("/home/user/ofis---y-netimi/package.json");
const { chromium } = require("playwright");
const [ekran] = process.argv.slice(2);
const URL = process.env.URL, SAAT = process.env.SAAT;
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
await page.clock.install({ time: new Date(SAAT) });
const yazilan = [];
page.on("request", r => { if (/^(POST|PUT)$/.test(r.method()) && r.url().includes("/api/") && !r.url().includes("login")) yazilan.push(r.method() + " " + r.url().replace(URL, "") + " " + (r.postData() || "").slice(0, 500)); });
await page.goto(URL);
await page.locator("input[type=text], input[name=username], input#username").first().fill("admin");
await page.locator("input[type=password]").first().fill(process.env.PAROLA);
await page.keyboard.press("Enter");
await page.waitForTimeout(2500);
const ust = () => page.locator(".hof-modal-backdrop.is-visible section.hof-modal").last();
await page.locator("nav, aside").getByText("Banka", { exact: true }).first().click();
await page.waitForTimeout(1500);
const g = ust().getByRole("button", { name: "Genel Bakış'a Git" });
if (await g.count()) { await g.click(); await page.waitForTimeout(1200); }
await ust().getByText("Hareketler", { exact: true }).first().click();
await page.waitForTimeout(1200);
await ust().getByText(/Diğer İşlem/).first().click();
await page.waitForTimeout(1200);
const d = ust();
const oku = () => d.locator("select[name=gl]").evaluate(s => ({ tur: s.form?.querySelector("select[name=type]")?.value, gl: s.value, metin: s.options[s.selectedIndex]?.text, gorunur: !!s.offsetParent }));
console.log("ACILIS", JSON.stringify(await oku()));
await d.locator("select[name=type]").focus();
await page.keyboard.press("ArrowDown");
await page.waitForTimeout(800);
const secim = await oku();
console.log("DIGER GIDER SECILINCE", JSON.stringify(secim));
if (ekran) await page.screenshot({ path: `${ekran}/h1-digergider-form.png` });
await d.locator("input[name=amount]").fill("1.234,56");
await d.locator("input[type=date]").first().fill("2026-03-19");
const ac = d.locator("input[name=description], input[name=note], textarea").first();
if (await ac.count()) await ac.fill("H1 yeniden üretim (ana oturum)");
await d.getByRole("button", { name: /Kaydet/ }).last().click();
await page.waitForTimeout(1500);
const onay = await ust().innerText().catch(() => "");
if (/onay/i.test(onay)) { console.log("ONAY PENCERESİ: " + onay.slice(0, 400).replace(/\n/g, " | ")); await ust().getByRole("button").last().click(); await page.waitForTimeout(2000); }
console.log("YAZILAN İSTEKLER:\n" + yazilan.join("\n"));
await browser.close();
