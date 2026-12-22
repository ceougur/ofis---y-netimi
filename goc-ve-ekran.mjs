// v2.5.2'nin GERÇEK koduyla bozulmuş sıra → deneme kopyasıyla aynı veri dosyası açılır; ekran, kart, form, Excel, genişlik, başlık.
import path from "node:path"; import { mkdtempSync } from "node:fs"; import { tmpdir } from "node:os"; import { pathToFileURL } from "node:url"; import { inflateRawSync } from "node:zlib";
import { startTestServer, loginAdmin, createUser, gorunum, yukle, tablo, chromium, giris } from "./ortak.mjs";
const D = import.meta.dirname, eski = await import(pathToFileURL(path.join(D, "eski/test/helpers.mjs")).href);
const kok = mkdtempSync(path.join(tmpdir(), "goc-")), dizin = { dataDir: path.join(kok, "data"), backupDir: path.join(kok, "backups") };
const S = "PORTFÖY", B = ["İLAN TARİHİ", "EMLAK TİPİ", "ODA SAYISI", "ALICI", "SATICI", "ADRES"];
{ const sv = await eski.startTestServer(dizin); const a = await eski.loginAdmin(sv);
  await yukle(a, { [S]: [B, ...[..."ABCDEF"].map((h, i) => [`${10 + i}.12.2026`, "DAİRE", "4+1", `Alici Kişi${h}`, `Satici Kişi${h}`, `Lale Sokak ${i}`])] });
  await a.post("/api/workspace/records", { sheet: S, values: { "ODA SAYISI": "2+1", ADRES: "Park Konakları" } });
  console.log("v2.5.2 tablo sırası:", (await tablo(a, S)).join(" | ")); await sv.close(); }
const sv = await startTestServer(dizin); const br = await chromium().launch();
try { const a = await loginAdmin(sv); const kisi = async () => (await a.get("/api/workspace/insight")).data.data.analysis.primary.person;
  console.log("deneme kopyası aynı dosyada:", (await gorunum(a)).columns[S].order.join(" | "), "| kişi:", await kisi());
  const page = await (await br.newContext({ viewport: { width: 1500, height: 900 }, locale: "tr-TR" })).newPage(); page.setDefaultTimeout(8000); page.on("pageerror", e => console.log("SAYFA HATASI", e.message));
  await giris(page, sv.base); await page.waitForSelector(".dynamic-table thead th"); await page.waitForTimeout(1500);
  const oku = async ad => { await page.waitForTimeout(1200); console.log(ad);
    console.log("   ekran:", await page.$$eval(".dynamic-table thead th", l => l.map(t => `${(t.firstChild?.nodeValue || t.innerText).trim()}=${Math.round(t.getBoundingClientRect().width)}`).join(" | ")));
    console.log("   kart :", await page.$$eval(".dynamic-detail-grid .detail-label", l => l.map(t => t.firstChild.nodeValue.trim()).join(" | ")));
    console.log("   başlık:", await page.innerText(".detail-header .detail-title"), "| kalın hücre sütunu:", await page.$eval(".dynamic-table tbody tr td strong", x => x.closest("td").cellIndex)); };
  await page.evaluate(() => document.querySelectorAll(".dynamic-table tbody tr")[0].click()); await oku("açılış (yalnız ODA + ADRES yazılmış kayıt seçili)");
  const g = page.locator(".dynamic-table thead th").nth(1).locator(".hof-col-grip"), k = await g.boundingBox(); await page.addStyleTag({ content: "#hof-license-bar,.hof-float{display:none!important}" }); await page.mouse.move(k.x + 3, k.y + 10); await page.mouse.down(); await page.mouse.move(k.x + 203, k.y + 10, { steps: 6 }); await page.mouse.up();
  const yeni = ["SATICI", "ALICI", "EMLAK TİPİ", "İLAN TARİHİ", "ODA SAYISI", "ADRES"];
  console.log("sırala:", (await a.post("/api/workspace/columns/order", { tab: S, order: yeni })).status, "| kişi:", await kisi());
  await page.reload(); await page.waitForSelector(".dynamic-table thead th"); await page.waitForTimeout(1200); await page.evaluate(() => document.querySelectorAll(".dynamic-table tbody tr")[0].click()); await oku("yönetici dizdi (SATICI başa; EMLAK TİPİ önce elle genişletildi)");
  const sat = (await gorunum(a)).rows; await a.post("/api/workspace/overrides", { sourceName: (await gorunum(a)).sourceUrl, caseKey: sat[0].__hofKey, field: "Kayıt Adı", value: "Köşe Portföy" });
  await page.reload(); await page.waitForSelector(".dynamic-table thead th"); await page.waitForTimeout(1200); await page.evaluate(() => document.querySelectorAll(".dynamic-table tbody tr")[0].click()); await oku("ad verilmiş kayıt"); await page.evaluate(() => document.querySelectorAll(".dynamic-table tbody tr")[1].click()); await oku("adı boş kayıt");
  await page.screenshot({ path: path.join(D, "resim/deneme.png") }); await page.fill(".search-field input", "köşe port"); await page.waitForTimeout(700); console.log("arama 'köşe port' →", await page.locator(".dynamic-table tbody tr").count(), "satır");
  const x = await page.evaluate(async s => [...new Uint8Array(await (await fetch(`/api/workspace/export.xlsx?tab=${encodeURIComponent(s)}`)).arrayBuffer())], S); const buf = Buffer.from(x); let xml = "";
  for (let i = 0; i < buf.length - 4; i += 1) if (buf.readUInt32LE(i) === 0x04034b50) { const m = buf.readUInt16LE(i + 8), n = buf.readUInt16LE(i + 26), e = buf.readUInt16LE(i + 28), b = i + 30 + n + e; try { xml += (m === 8 ? inflateRawSync(buf.subarray(b), { finishFlush: 2 }) : buf.subarray(b, b + buf.readUInt32LE(i + 18))).toString("utf8"); } catch {} }
  console.log("Excel'e Aktar'da sıra:", [...B, "Kayıt Adı"].map(c => [c, xml.indexOf(`>${c}<`)]).filter(z => z[1] >= 0).sort((p, q) => p[1] - q[1]).map(z => z[0]).join(" | "));
} finally { await br.close(); await sv.close(); }
