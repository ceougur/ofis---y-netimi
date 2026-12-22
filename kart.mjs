// Kartın gerçek hâli: alan adı / değeri nereden okunur (düzeltilmiş hücre, silinen sütun, yeni ad), numaralar nereden bulunur, belge ekleme / silme canlı mı.
import { ac, chromium, giris, ciz, yukle, SEKME } from "./ortak.mjs";
const { server, admin, kapat } = await ac(); const b = await chromium.launch({ headless: false, args: ["--no-proxy-server"] });
const yaz = (a, v) => console.log(a, typeof v === "string" ? v : JSON.stringify(v));
try {
  const cx = await b.newContext({ viewport: { width: 1366, height: 900 }, locale: "tr-TR" }), p = await cx.newPage(); const ihlal = []; p.on("console", m => /Content Security Policy/i.test(m.text()) && ihlal.push(m.text().slice(0, 160)));
  await giris(p, server.base); await p.waitForTimeout(800);
  const sec = await p.evaluate(() => ({ key: HOF.selectedCase()?.key, title: HOF.selectedCase()?.title, tab: HOF.activeTab?.(), veri: Object.keys(HOF.data || {}), satir: HOF.data?.rows?.[0] })); yaz("seçili kayıt", sec);
  const oku = () => p.evaluate(() => [...HOF.selectedCase().panel.querySelectorAll(".dynamic-detail-grid > div")].map(d => { const a = HOF.columnOf(d.querySelector(".detail-label")); return [a, HOF.columnLabel(a), d.querySelector(".detail-value").textContent.trim(), HOF.data.rows.find(r => r.__hofKey === HOF.selectedCase().key)?.[a]]; }));
  yaz("kart [asıl ad, görünen ad, karttaki yazı, veri satırı]", await oku()); yaz("tablo ilk satır", await p.$$eval(".dynamic-table tbody tr:first-child td", l => l.map(t => t.innerText.trim())));
  const src = await p.evaluate(() => HOF.data.rows[0].__source || HOF.data.sourceName || HOF.data.source); yaz("kaynak", src || "yok");
  const kay = (await admin.get("/api/workspace/dataset")).data.data; yaz("veri uçları", Object.keys(kay));
  const du = await admin.post("/api/workspace/overrides", { sourceName: kay.sourceName || kay.name || "", caseKey: sec.key, changes: { "ODA SAYISI": "4+1" }, field: "ODA SAYISI", value: "4+1" }); yaz("hücre düzeltme", du.status);
  const giz = await admin.post("/api/workspace/columns/hide", { tab: SEKME, column: "EMLAK TİPİ", name: "EMLAK TİPİ" }); yaz("sütun silme", [giz.status, giz.data?.error]); yaz("sütun adı", (await admin.put("/api/workspace/columns", { columns: { "FİYAT": "Satış Fiyatı" } })).status); yaz("yeni sütun", (await admin.post("/api/workspace/columns/add", { tab: SEKME, after: "FİYAT", name: "KAT" })).status);
  await admin.post(`/api/workspace/cases/${encodeURIComponent(sec.key)}/phones`, { phone: "0500 777 66 55", label: "Cep" }); await admin.post(`/api/workspace/cases/${encodeURIComponent(sec.key)}/notes`, { note: "Arayan: 0500 222 33 44", text: "Arayan: 0500 222 33 44" });
  await p.reload(); await p.waitForSelector(".dynamic-table thead th"); await p.waitForTimeout(1200); yaz("değişiklikten sonra kart", await oku());
  const jpg = await ciz(p, 640, 480).catch(() => null); for (const ad of ["0500 999 88 77 salon.jpg", "mutfak.jpg", "sozlesme.pdf"]) yaz("yükleme " + ad, (await yukle(admin, sec.key, ad, ad.endsWith("pdf") ? Buffer.from("%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n") : Buffer.concat([jpg, Buffer.from(ad)]))).id ? "tamam" : "RED");
  const canli = await p.waitForFunction(() => document.querySelectorAll("#hof-documents .hof-doc-list li").length === 3, null, { timeout: 6000 }).then(() => "kendiliğinden göründü").catch(() => "aynı kullanıcıya olay gitmedi"); yaz("API'den eklenen belge", canli);
  if (canli !== "kendiliğinden göründü") { await p.evaluate(() => HOF.documents.reload()); await p.waitForTimeout(600); }
  const per = await (await import("./ortak.mjs")).H.createUser(server, admin, { username: "deneme", name: "Deneme Personel", role: "personel" }); const yb = await yukle(per, sec.key, "baskasi.jpg", Buffer.concat([jpg, Buffer.from("zz")])); yaz("öbür kullanıcı ekledi → kart", await p.waitForFunction(() => /baskasi/.test(document.getElementById("hof-documents").innerText), null, { timeout: 6000 }).then(() => "kendiliğinden göründü").catch(() => "görünmedi"));
  await per.del?.(`/api/workspace/documents/${yb.id}`) ?? await per.raw("DELETE", `/api/workspace/documents/${yb.id}`); yaz("öbür kullanıcı sildi → kart", await p.waitForFunction(() => !/baskasi/.test(document.getElementById("hof-documents").innerText), null, { timeout: 6000 }).then(() => "kendiliğinden kalktı").catch(() => "kalkmadı"));
  yaz("bugünkü numara taraması (bütün kart yazısı)", await p.evaluate(() => HOF.workspace.extractPhones(HOF.selectedCase().panel.innerText)));
  await p.click(".hof-doc-gallery-open"); await p.waitForSelector(".hof-doc-gallery-modal .hof-tile"); await p.waitForTimeout(1500);
  yaz("araç çubuğu", await p.$$eval(".hof-gallery-actions .hof-button, .hof-case-actions button", l => l.map(d => { const s = getComputedStyle(d), r = d.getBoundingClientRect(); return [d.innerText.trim(), s.fontFamily.split(",")[0], s.fontSize, s.fontWeight, Math.round(r.height), s.borderColor]; })));
  yaz("pencerede güvenlik kuralı ihlali", ihlal); await p.screenshot({ path: "/root/destek-ortam/254-hazirlik/mi2/pencere.png" });
  await p.check(".hof-tile-check input >> nth=0"); await p.keyboard.press("Escape"); await p.waitForTimeout(500); yaz("tikliyken Esc", await p.$$eval(".hof-modal-backdrop.is-visible .hof-modal-title", l => l.map(x => x.innerText)));
  await p.screenshot({ path: "/root/destek-ortam/254-hazirlik/mi2/kart.png", fullPage: true });
} catch (e) { console.log("HATA", e.stack.slice(0, 600)); process.exitCode = 1; } finally { await b.close(); await kapat(); }
