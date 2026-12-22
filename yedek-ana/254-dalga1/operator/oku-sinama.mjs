// Betiğin okuyucuları iş emri 3.5 / 3.7'deki örnek işaretlemeyi doğru okuyor mu? (Program kodu değil; elle yazılmış örnek satır.)
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { yol } from "./ortak-kabul.mjs";
const { chromium } = createRequire("/home/user/ofis---y-netimi/package.json")("playwright");
const b = await chromium.launch(); const p = await b.newPage();
const gun = i => `<div class="ev-day"><time>${i}</time></div>`;
await p.setContent(`<style>${readFileSync(yol("web/assets/admin.css"), "utf8")}</style><button id="b">x</button><div class="timeline" id="eventList"><div class="ev alert ev-group"><time datetime="2026-12-13T06:00:00.000Z">13.12.2026 09:00</time><div><b>Taşınan lisansın eski bilgisayarı durduruldu</b><div class="sub">Örnek · 60 kez · ilk 13.12.2026 · son 10.02.2027</div><details class="ev-days"><summary>Günleri Göster</summary>${Array.from({ length: 60 }, (_, i) => gun(i)).join("")}</details></div></div></div>
<div id="installList"><div class="rows cols-inst"><div class="row-head"></div><button class="row" data-machine="aa04">a</button></div><details class="old-trials"><summary>Gizlenen 3 eski deneme · Göster</summary><div class="rows cols-inst"><button class="row" data-machine="aa01">b</button></div></details></div>`);
const gor = () => p.locator("#eventList .ev-day").evaluateAll(x => x.filter(i => i.checkVisibility()).length);
const satir = async () => (await p.locator("#eventList > .ev").first().innerText()).replace(/\s+/g, " ").match(/\d+ kez · ilk \S+ · son \d\d\.\d\d\.\d{4}/)?.[0];
const o = [await satir(), await gor()];
await p.locator("#b").focus(); await p.keyboard.press("Tab"); o.push(await p.evaluate(() => document.activeElement.tagName)); await p.keyboard.press("Enter"); o.push(await gor());
o.push(await p.locator("#installList > .rows > button.row").count(), await p.locator("summary").filter({ hasText: /^Gizlenen \d+ eski deneme · Göster$/ }).count(), await p.locator("summary").filter({ hasText: /^Günleri Göster$/ }).count());
console.log(JSON.stringify(o)); await b.close();
process.exit(JSON.stringify(o) === JSON.stringify(["60 kez · ilk 13.12.2026 · son 10.02.2027", 0, "SUMMARY", 60, 1, 1, 1]) ? 0 : 1);
