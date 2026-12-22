// 2.5.4 'ekran' paketi — S-EK-SEKME = A ekran kabulü: tek sekmede kutu kalkar, ad ve kalem tablo başlığına geçer; ikinci sekmede kutu döner.
import { startTestServer, loginAdmin, createUser, BUGUN, TOP, olsun, veri, yukle, tarayici, sayfaAc, otur, kutu, metin, baslik, kapat, defter } from "./ortak-ekran.mjs";
import * as V from "./veri.mjs";
const BUGUN_TUTMAZ = ["S1", "S2", "S3", "S4", "S6", "S8", "S11"];
const D = defter(BUGUN_TUTMAZ), h = D.hucre;
const s = await startTestServer({ now: { time: BUGUN, fixed: true } }), a = await loginAdmin(s);
await yukle(a, "araç takip.xlsx", V.ARAC, "replace"); await yukle(a, "alacaklar.xlsx", V.IKILI); await yukle(a, "dosya takip.xlsx", V.DOSYA);
await createUser(s, a, { username: "personel1", name: "Örnek Personel" });
const br = await tarayici();
const BASLIK = ".cases-panel > .panel-heading";
const sayfa = async (p, ad) => { await p.locator("#hof-pages .hof-page-pick", { hasText: ad }).click(); await p.waitForFunction(ad => document.querySelector("#hof-pages .hof-page.is-current .hof-page-pick")?.textContent.includes(ad) && document.querySelector(".page-title")?.textContent.includes(ad), ad, { timeout: 15000 }); await otur(p); };
const kutuVar = async p => !!(await kutu(p, ".category-bar"));
// Kalem, görünür olduğu yerde (başlıkta ya da kutuda) okunan adıyla bulunur.
const kalem = (p, yer) => p.locator(`${yer} button:visible`).and(p.getByRole("button", { name: /sekmesinin adını değiştir/ }));
const sekmeler = async () => (veri(await a.get("/api/workspace/insight")).analysis || veri(await a.get("/api/workspace/insight"))).kpis.order;
try {
  const { page: p } = await sayfaAc(br, s);
  await otur(p); await sayfa(p, "araç takip");
  await h("S1", "Tek sekmeli tabloda 'Sheet Sekmeleri / Kategoriler' kutusu yok", "kutu yok", async () => { const v = await kutuVar(p); return { tuttu: !v, gorulen: v ? "kutu var" : "kutu yok" }; });
  await h("S2", "Sayfalar şeridinin altıyla tablonun üstü arası", "≤ 40 px", async () => { const f = (await kutu(p, ".cases-panel")).ust - (await kutu(p, "#hof-pages")).alt; return { tuttu: f <= 40, gorulen: `${f} px` }; });
  await h("S3", "Sekme adı ve kalem tablo başlığında", "ARAÇ TAKİP · 1 kalem", async () => { const m = await metin(p, `${BASLIK} > :first-child`), n = await kalem(p, BASLIK).count(); return { tuttu: /ARAÇ TAKİP/.test(m) && /araç takip/.test(m) && n === 1, gorulen: `${m} · ${n} kalem` }; });
  await h("S4", "Başlıktaki sekme adı tablo başlığından küçük yazılır; başlıkta tek satır", "küçük · aynı satır", async () => { const g = await p.evaluate(B => { const b = document.querySelector(`${B} .panel-title`), d = [...document.querySelectorAll(`${B} > :first-child *`)].find(n => !b.contains(n) && [...n.childNodes].some(c => c.nodeType === 3 && c.nodeValue.includes("ARAÇ TAKİP"))); if (!d) return null; const x = b.getBoundingClientRect(), y = d.getBoundingClientRect(); return { b: parseFloat(getComputedStyle(b).fontSize), d: parseFloat(getComputedStyle(d).fontSize), fark: Math.abs((x.top + x.bottom) / 2 - (y.top + y.bottom) / 2) }; }, BASLIK); return g ? { tuttu: g.d < g.b && g.fark <= 4, gorulen: g } : { tuttu: false, gorulen: "başlıkta sekme adı yok" }; });
  await h("S5", "DEĞİŞMEZ: tek sekmede Yeni Kayıt açık sekmenin kolonlarıyla açılır ve kayıt o sekmeye yazılır", "4 alan · satır 2 · sekme ARAÇ TAKİP", async () => { await p.click("#hof-toolbar-new"); await p.waitForSelector(`${TOP} .hof-record-grid`); const alan = p.locator(`${TOP} .hof-record-grid .hof-field`).filter({ hasNotText: "Kayıt Adı" }); /* 'Kayıt Adı' kutusu tablo paketinindir, sekmenin kolonu sayılmaz */ const n = await alan.count(); await alan.first().locator("input").fill("RENAULT"); await p.click(`${TOP} button[type=submit]`); await p.waitForFunction(() => [...document.querySelectorAll(".dynamic-table tbody tr")].some(t => t.textContent.includes("RENAULT")), null, { timeout: 10000 }); const r = (await a.get(`/api/trpc/sheets.getRows?input=${encodeURIComponent(JSON.stringify({ json: { sheetUrl: "dataset://ofis" } }))}`)).data.result.data.json.rows; await otur(p); return { tuttu: n === 4 && r.length === 2 && r.every(x => x.__sheet === "ARAÇ TAKİP"), gorulen: `${n} alan · ${r.length} satır · ${[...new Set(r.map(x => x.__sheet))]}` }; });
  await h("S6", "Başlıktaki kalemle ad değişir; başlıkta ve sunucuda yeni ad", "Sekmeyi Düzenle · ARAÇLAR", async () => { const k = kalem(p, BASLIK); if (!(await k.count())) return { tuttu: false, gorulen: "başlıkta kalem yok" }; await k.click(); const t = await baslik(p); await p.fill(`${TOP} input[name=name]`, "ARAÇLAR"); await p.click(`${TOP} button[type=submit]`); await p.waitForFunction(B => document.querySelector(`${B} > :first-child`)?.innerText.includes("ARAÇLAR"), BASLIK, { timeout: 10000 }); const o = await sekmeler(); return { tuttu: t === "Sekmeyi Düzenle" && JSON.stringify(o) === '["ARAÇLAR"]', gorulen: `${t} · ${o}` }; });
  await h("S7", "DEĞİŞMEZ: iki sekmeli sayfada kutu ve iki düğme var; kalem seçili sekmenin yanında", "Alacaklar | Rehber · kutuda 1 kalem", async () => { await sayfa(p, "alacaklar"); const b = await p.$$eval(".category-bar .category-tab", l => l.filter(n => n.getBoundingClientRect().height).map(n => n.title)); const n = await kalem(p, ".category-bar").count(); return { tuttu: (await kutuVar(p)) && b.join("|") === "Alacaklar|Rehber" && n === 1, gorulen: `${b.join(" | ")} · ${n} kalem` }; });
  await h("S8", "İkinci sekme eklenince kutu döner, başlıktaki küçük ad kalkar; silinince yeniden gizlenir", "kutu yok → 2 sekmeli kutu, başlıkta kalem yok → kutu yok", async () => {
    await sayfa(p, "dosya takip"); const once = await kutuVar(p);
    await p.click("#hof-pages [data-add]"); await p.locator("#hof-pages .hof-pages-menu").getByRole("menuitem", { name: /Boş Sayfa/ }).click(); await p.waitForSelector(TOP); await p.locator(`${TOP} form:visible input[name=name]`).fill("Masraflar"); await p.locator(TOP).getByRole("button", { name: "Sayfayı Oluştur" }).click();
    await p.waitForFunction(() => window.HOF.tabLabels().length === 2, null, { timeout: 15000 }); await kapat(p);
    await p.locator(".category-bar .category-tab", { hasText: "DOSYALAR" }).click({ timeout: 5000 }); await otur(p); const arada = await kutuVar(p), k = await kalem(p, BASLIK).count();
    await p.locator(".category-bar .category-tab", { hasText: "Masraflar" }).click(); await p.waitForFunction(() => document.body.classList.contains("hof-free-mode")); await kalem(p, ".category-bar").click(); await p.locator(TOP).getByRole("button", { name: "Sekmeyi Sil" }).click(); await p.click(`${TOP} [data-answer="yes"]`);
    await p.waitForFunction(() => window.HOF.tabLabels().length === 1, null, { timeout: 15000 }); await otur(p); const sonra = await kutuVar(p), k2 = await kalem(p, BASLIK).count();
    return { tuttu: !once && arada && k === 0 && !sonra && k2 === 1, gorulen: `önce ${once ? "var" : "yok"} → iki sekmede ${arada ? "var" : "yok"}, başlıkta ${k} kalem → sonra ${sonra ? "var" : "yok"}, başlıkta ${k2} kalem` };
  });
  await h("S9", "DEĞİŞMEZ: tek sekmesi SERBEST sayfa olan sayfada kutu ve kalem kalır (başlık orada gizli)", "kutu var · 1 kalem · Sekmeyi Düzenle açılır", async () => {
    await kapat(p); await sayfa(p, "araç takip");
    olsun("serbest", await a.post("/api/workspace/free", { name: "Notlarım" }));
    await a.post("/api/workspace/tabs/hide", { tab: (await sekmeler())[0] });
    await p.goto(`${s.base}/`, { waitUntil: "load" }); await p.waitForFunction(() => document.body.classList.contains("hof-free-mode") && window.HOF.tabLabels().length === 1, null, { timeout: 15000 }); await p.waitForSelector("#hof-tab-edit");
    const v = await kutuVar(p), n = await kalem(p, ".category-bar").count(); await kalem(p, ".category-bar").click(); const t = await baslik(p); await kapat(p);
    return { tuttu: v && n === 1 && t === "Sekmeyi Düzenle", gorulen: `${v ? "kutu var" : "kutu yok"} · ${n} kalem · ${t}` };
  });
  const { page: q } = await sayfaAc(br, s, { kullanici: "personel1", parola: "Personel-2026!" });
  await otur(q); await sayfa(q, "dosya takip");
  await h("S10", "DEĞİŞMEZ: veri kaynağı yetkisi olmayan personelde sekme kalemi yok", "0 kalem", async () => { const n = await q.getByRole("button", { name: /sekmesinin adını değiştir/ }).count(); return { tuttu: n === 0, gorulen: `${n} kalem` }; });
  await h("S11", "Personelde de kutu yok, sekme adı başlıkta", "kutu yok · DOSYALAR", async () => { const v = await kutuVar(q), m = await metin(q, `${BASLIK} > :first-child`); return { tuttu: !v && /DOSYALAR/.test(m), gorulen: `${v ? "kutu var" : "kutu yok"} · ${m}` }; });
} catch (e) { console.log(`KURULUM HATASI: ${e.stack}`); process.exitCode = 2; } finally { await br.close(); await s.close(); }
process.exit(process.exitCode || D.bitir());
