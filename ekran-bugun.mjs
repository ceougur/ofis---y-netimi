// Bugünkü ekran: kart başlığı (veri sekmesi / serbest sayfa), karttaki kalem, elle genişlik, başlık çubuğu, personelin gördüğü.
import path from "node:path";
import { startTestServer, loginAdmin, createUser, yukle, chromium, giris } from "./ortak.mjs";
const R = path.join(import.meta.dirname, "resim");
const B = ["İLAN TARİHİ", "EMLAK TİPİ", "ODA SAYISI", "MÜLK SAHİBİ", "TELEFON", "ADRES"];
const sv = await startTestServer(); const br = await chromium().launch();
try {
  const a = await loginAdmin(sv); await createUser(sv, a, { username: "personel1" });
  await yukle(a, { PORTFÖY: [B, ["19.12.2026", "DAİRE", "4+1", "Örnek Sahip Bir", "0532 101 11 11", "Lale Sokak 12"], ["18.12.2026", "VİLLA", "5+2", "", "", "Gül Sokak 3"]] });
  const f = (await a.post("/api/workspace/free", { name: "SERBEST", names: B, columns: 6, rows: 4 })).data.data;
  await a.put(`/api/workspace/free/${f.id}/cells`, { cells: [["19.12.2026", "DAİRE", "4+1", "Örnek Sahip Bir", "0532 101 11 11", "Lale Sokak 12"], ["", "", "5+2", "", "", "Gül Sokak 3"]].flatMap((r, i) => r.map((raw, j) => ({ r: i, c: j, raw }))) });
  const page = await (await br.newContext({ viewport: { width: 1500, height: 900 }, locale: "tr-TR" })).newPage(); page.setDefaultTimeout(8000);
  await giris(page, sv.base); await page.waitForSelector(".dynamic-table thead th"); await page.waitForTimeout(1500);
  const kart = async ad => { await page.waitForTimeout(900); console.log(`${ad}\n   ÜST: ${await page.innerText(".detail-header .eyebrow")} | BAŞLIK: ${await page.innerText(".detail-header .detail-title")}`); };
  const satir = async n => page.locator(".dynamic-table tbody tr").nth(n).click();
  await satir(0); await kart("veri sekmesi, Mülk Sahibi dolu"); await satir(1); await kart("veri sekmesi, Mülk Sahibi boş");
  console.log("kart kalemleri:", await page.$$eval(".detail-panel button", l => [...new Set(l.map(b => `${b.className.split(" ")[0]}: ${b.title || b.innerText}`))].slice(0, 14)));
  await page.locator(".detail-panel .hof-col-edit").first().click(); await page.waitForSelector(".hof-modal-backdrop.is-visible"); console.log("kalem açtığı pencere:", await page.innerText(".hof-modal-backdrop.is-visible h2")); await page.keyboard.press("Escape"); await page.waitForTimeout(500);
  const gen = () => page.$$eval(".dynamic-table thead th", l => l.map(t => `${t.innerText.trim().split("\n")[0]}=${Math.round(t.getBoundingClientRect().width)}`).join(" | "));
  const g = page.locator(".dynamic-table thead th").nth(1).locator(".hof-col-grip"); const k = await g.boundingBox();
  await page.mouse.move(k.x + 3, k.y + 10); await page.mouse.down(); await page.mouse.move(k.x + 203, k.y + 10, { steps: 6 }); await page.mouse.up(); await page.waitForTimeout(500);
  console.log("genişlik, EMLAK TİPİ elle büyütüldü:", await gen());
  await a.post("/api/workspace/records", { sheet: "PORTFÖY", values: { "ODA SAYISI": "2+1" } });
  await page.reload(); await page.waitForSelector(".dynamic-table thead th"); await page.waitForTimeout(1500);
  console.log("genişlik, sıra bozulunca:", await gen());
  await satir(0); await kart("veri sekmesi, yalnız ODA SAYISI yazılmış kayıt");
  await page.locator(".dynamic-table thead th").nth(2).hover(); await page.waitForTimeout(400); await page.screenshot({ path: path.join(R, "veri-sekmesi.png") });
  await page.locator(".category-bar button", { hasText: /serbest/i }).first().click(); await page.waitForTimeout(1800);
  await kart("serbest sayfa, açılışta"); await page.screenshot({ path: path.join(R, "serbest-sayfa.png") });
  await page.click("#hof-toolbar-new").catch(e => console.log("serbest sayfada Yeni Kayıt düğmesi:", e.message.split("\n")[0])); await page.waitForTimeout(800);
  console.log("serbest form alanları:", await page.$$eval(".hof-modal-backdrop.is-visible .hof-form label", l => l.map(x => x.innerText.trim().split("\n")[0]).join(" | ")));
  const p = await (await br.newContext({ viewport: { width: 1500, height: 900 }, locale: "tr-TR" })).newPage(); p.setDefaultTimeout(8000);
  await giris(p, sv.base, "personel1", "Personel-2026!"); await p.waitForSelector(".dynamic-table thead th"); await p.waitForTimeout(1500);
  await p.locator(".dynamic-table thead th").nth(2).hover(); await p.waitForTimeout(400);
  console.log("PERSONEL başlık çubuğu görünür mü:", await p.locator(".hof-colops.is-visible").count(), "| karttaki ad kalemi:", await p.locator(".hof-col-edit").count());
} finally { await br.close(); await sv.close(); }
