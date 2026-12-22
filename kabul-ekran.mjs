// `oh` kabulü 7/7 — EKRANDAN: önizleme → Yine de Ekle → Gönder → Gönderimler → Yine de Gönder penceresi; hazır metin (wa.me); 1366 ve 390 px. İçerik yine sahte Meta'nın aldığı istekten.
// Seçiciler: yeni öğeler GÖRÜNEN adla aranır ("Yine de Ekle"), var olanlar bugünkü data-… adlarıyla. Ekran görüntüleri: ekran/ klasörü.
import { mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { ADMIN_PASSWORD, KOK, SAAT, SOZ, SUPHELI, TEDARIKCI, URLS, YOK, bitir, borclu, hucre, ileti, kur, startWa } from "./ortak-oh.mjs";

const BUGUN_TUTMAZ = ["S01", "S02", "S03", "S04", "S05", "S06", "S07", "S08", "S09", "S11", "S12"];
const { chromium } = createRequire(path.join(KOK, "package.json"))("playwright");
const ctx = await startWa({ now: SAAT });
const k = kur(ctx);
await k.post("bağlantı sınaması", `${URLS.conn}/test`, {});
await k.post("şablonlar", "/api/workspace/whatsapp/templates/ensure", {});
const cekim = path.join(process.cwd(), "ekran"); mkdirSync(cekim, { recursive: true });

// Kişiler taksitli (bugünkü program da gösterir). F fatura 900 (20.09) · S söz: 960 + 40, söz 10.11 · Ş şüpheli: 400'ü şüpheli, 250 kalan · T tedarikçi · B, D belirsiz kalacak.
const F = await k.cari("Ekran Fatura"); await k.fatura(F, 900, "2026-09-01", "2026-09-20"); await k.borc(F, 500, "2026-09-15", "2026-10-01");
const V = await k.cari("Ekran Vadesiz"); await k.fatura(V, 130, "2026-10-20");
const S = await k.cari("Ekran Sözlü"); await k.taksitliFatura(S, 960, "2026-08-21", 1, "2026-09-21"); await k.borc(S, 40, "2026-09-01", "2026-09-25", "2026-11-10");
const altiyuzelli = async ad => { const c = await k.cari(ad); await k.taksitliFatura(c, 400, "2026-07-05", 1, "2026-08-05"); await k.taksitliFatura(c, 250, "2026-08-05", 1, "2026-09-05"); return c; };
const S2 = await altiyuzelli("Ekran Şüpheli"); await k.supheli(S2, 400);
const T = await k.cari("Ekran Tedarikçi", { type: "supplier" }); await k.hareket(T, { kind: "out", amount: 1000, date: "2026-11-02" });
const B = await altiyuzelli("Ekran Belirsiz"); const D = await k.cari("Ekran Tutarsız"); await k.taksitliFatura(D, 200, "2026-08-05", 1, "2026-09-05");

const tarayici = await chromium.launch();
const baglam = await tarayici.newContext({ viewport: { width: 1366, height: 768 }, locale: "tr-TR" });
await baglam.addInitScript(() => { window.__wa = []; window.open = u => { window.__wa.push(String(u)); return null; }; });
const s = await baglam.newPage(); s.setDefaultTimeout(8000);
const sayfaHatasi = []; s.on("pageerror", e => sayfaHatasi.push(e.message));
const MODAL = ".hof-modal-backdrop.is-visible"; const UST = `${MODAL}:nth-last-child(1 of ${MODAL})`;
const cek = ad => s.screenshot({ path: path.join(cekim, `${ad}.png`) }).catch(() => null);
const kapat = async () => { for (let i = 0; i < 6 && (await s.$(MODAL)); i += 1) { await s.keyboard.press("Escape"); await s.waitForTimeout(250); } };
const metin = async sec => ((await s.textContent(sec).catch(() => "")) || "").replace(/\s+/g, " ").trim();
const ac = async act => { await kapat(); await s.click('#hof-sidecard [data-action="accounts"]'); await s.click(`${UST} [data-status="all"]`); await s.waitForFunction(u => document.querySelectorAll(`${u} tr[data-account]`).length >= 7, UST); await s.click(`${UST} input[data-select-all]`); await s.click(`${UST} [data-act="${act}"]`); if (act === "waStatement") { const yol = `${UST} [data-wa-paths]:not([hidden]) [data-wa-path="api"]`; await s.waitForSelector(yol); if ((await s.getAttribute(yol, "aria-selected")) !== "true") await s.click(yol); } };
const hazir = async () => { await s.waitForSelector(`${UST} [data-wa-api] [data-wa-api-send]`, { state: "attached" }); await s.waitForFunction(u => { const b = document.querySelector(`${u} [data-wa-api]`); return b && !b.querySelector("[data-wa-api-loading]") && !/Önizleme hazırlanıyor/.test(b.querySelector("[data-wa-api-why]")?.textContent || ""); }, UST); await s.waitForTimeout(250); };
const sayi = async ad => Number(await metin(`${UST} [data-wa-api-count="${ad}"] strong`));
// Beklenen sayı gelene kadar (en çok 5 sn) bekler; gelmezse hücre görülen sayıyla kırmızı kalır.
const bekle = n => s.waitForFunction(([u, v]) => document.querySelector(`${u} [data-wa-api-count="sendable"] strong`)?.textContent.trim() === String(v), [UST, n], { timeout: 5000 }).catch(() => null);
const satir = c => s.locator(`${UST} [data-wa-api-person="${c.id}"]`);
const kutu = c => satir(c).locator("label", { hasText: "Yine de Ekle" }).locator("input[type=checkbox]");
const nedenler = () => s.$$eval(`${UST} [data-wa-api-skip]`, x => Object.fromEntries(x.map(e => [e.dataset.waApiSkip, Number(e.querySelector("b").textContent)]).sort((a, b) => (a[0] < b[0] ? -1 : 1))));
const sirali = o => Object.fromEntries(Object.entries(o).sort((a, b) => (a[0] < b[0] ? -1 : 1)));

await s.goto(`${ctx.server.base}/`);
await s.fill("#hof-auth input[name=username]", "admin"); await s.fill("#hof-auth input[name=password]", ADMIN_PASSWORD);
await Promise.all([s.waitForEvent("load"), s.click('#hof-auth button[type="submit"]')]);
await s.waitForSelector("#hof-sidecard", { timeout: 30000 });

// Belirsiz kalacak iki kişi önceden (ekrandaki düğme için); sonra şüpheli açılır: B 250 kalır, D'de şüphesiz tutar kalmaz.
ctx.fake.state.dropAfter = /\/messages$/; const idB = await k.baslatOk(B); await ctx.drain(); const idD = await k.baslatOk(D); await ctx.drain(); ctx.fake.state.dropAfter = null;
await k.supheli(B, 400); await k.supheli(D, 200);
// Yukarıdaki iki gönderim "ilk hatırlatma" sayılır; bilgi satırı (3.10b) ekranda görülebilsin diye işaret kaldırılır (yalnız varsa; bugünkü programda yok).
ctx.store.run("DELETE FROM settings WHERE key = 'whatsapp.reminder.scopeSeen'");

await hucre("S01", "Önizleme 1366: sayılar ve 'Elenenler ve Nedenleri' (7 seçili, 2 gönderilecek)", async () => {
  await ac("waStatement"); await hazir(); await s.check(`${UST} [data-wa-api-kind][value="reminder"]`); await hazir(); await cek("1366-onizleme");
  return { b: [7, 2, sirali({ [SUPHELI]: 3, [SOZ]: 1, [TEDARIKCI]: 1 })], g: [await sayi("total"), await sayi("sendable"), await nedenler()] };
});
await hucre("S02", "'Yine de Ekle' kutusu şüpheli ve sözlü satırında (tedarikçi ve gönderilecekte değil), DURUM hücresinde; işaretsiz gelir", async () => {
  const g = []; for (const c of [S, S2, T, F]) { const n = await kutu(c).count(); g.push(n ? [n, await kutu(c).isChecked(), await satir(c).locator("td").nth(2).getByText("Yine de Ekle").count()] : 0); }
  return { b: [[1, false, 1], [1, false, 1], 0, 0], g };
});
await hucre("S03", "İki bilgi satırı görünür: vadesiz 1 kişi, yeni 2 cari (3.10)", async () => { const m = await metin(`${UST} [data-wa-api]`); return { b: [true, true], g: [m.includes("Vadesi yazılmamış kalem yüzünden listeye giren 1 kişi var."), m.includes("Bu sürümden itibaren hatırlatma, faturası ya da borç kaydı gecikmiş carilere de gider; bu seçimde 2 cari yeni.")] }; });
await hucre("S04", "Yazı ailesi: kutunun yazısı komşu Durum etiketiyle aynı (ders 57)", async () => { const l = satir(S).locator("label", { hasText: "Yine de Ekle" }); k.kosul(await l.count(), "'Yine de Ekle' kutusu yok"); const f = x => x.evaluate(e => getComputedStyle(e).fontFamily); return { b: await f(satir(S).locator(".hof-wa-api-tag").first()), g: await f(l) }; });
await hucre("S05", "Kutular işaretlenince önizleme yenilenir: 4 gönderilecek, nedenler azalır; Gönder (4 Kişi)", async () => {
  k.kosul(await kutu(S).count(), "'Yine de Ekle' kutusu yok"); await kutu(S).focus(); await s.keyboard.press("Space"); await hazir(); await kutu(S2).click(); await hazir(); await bekle(4); await cek("1366-eklendi");
  return { b: [4, sirali({ [SUPHELI]: 2, [TEDARIKCI]: 1 }), true, true, "Gönder (4 Kişi)"], g: [await sayi("sendable"), await nedenler(), await kutu(S).isChecked(), await kutu(S2).isChecked(), await metin(`${UST} [data-wa-api-send]`)] };
});
await hucre("S06", "390 px: sayfa yana taşmaz, 'Yine de Ekle' görünür ve tıklanır", async () => {
  await s.setViewportSize({ width: 390, height: 844 }); await s.waitForTimeout(300);
  try { k.kosul(await kutu(S).count(), "'Yine de Ekle' kutusu yok"); await satir(S).scrollIntoViewIfNeeded(); await cek("390-onizleme"); const yer = await satir(S).locator("label", { hasText: "Yine de Ekle" }).boundingBox(); await kutu(S).click(); await hazir(); await bekle(3); const bir = await kutu(S).isChecked(); await kutu(S).click(); await hazir(); await bekle(4);
    return { b: [true, true, false, true], g: [(await s.evaluate(() => document.documentElement.scrollWidth)) <= 390, yer.x >= 0 && yer.x + yer.width <= 390, bir, await kutu(S).isChecked()] };
  } finally { await s.setViewportSize({ width: 1366, height: 768 }); await s.waitForTimeout(300); }
});
await hucre("S07", "Gönder → onay → 4 ileti; içerik Meta'nın aldığı istekte: 1.400 / 130 / 1.000 / 250", async () => {
  await s.click(`${UST} [data-wa-api-send]`); await s.click(`${UST} [data-answer="yes"]`); await s.waitForSelector(`${UST} [data-wa-batch]`); await ctx.drain();
  return { b: [[ileti(F.ad, "20.09.2026", "1.400,00", borclu("1.400,00"))], [ileti(V.ad, "20.10.2026", "130,00", borclu("130,00"))], [ileti(S.ad, "21.09.2026", "1.000,00", borclu("1.000,00"))], [ileti(S2.ad, "05.09.2026", "250,00", borclu("650,00"))], []], g: [k.giden(F), k.giden(V), k.giden(S), k.giden(S2), k.giden(T)] };
});
const gonderimAc = async id => { await kapat(); await ac("waStatement"); await hazir(); await s.click(`${UST} [data-wa-api-list]`); await s.click(`${UST} [data-wa-api-open="${id}"]`); await s.waitForSelector(`${UST} [data-wa-api-anyway]`); };
const pencere = async () => { await s.click(`${UST} [data-wa-api-anyway]`); await s.waitForSelector(`${UST} [data-answer="yes"]`); await s.waitForTimeout(200); return metin(UST); };
await hucre("S08", "Gönderimler → Yine de Gönder penceresi: etiket adı ve gidecek 250,00; onayla 250 gider (S16)", async () => {
  await gonderimAc(idB); const m = await pencere(); await cek("1366-yine-de-gonder"); const once = k.giden(B).length; await s.click(`${UST} [data-answer="yes"]`); await s.waitForTimeout(600); await ctx.drain();
  return { b: [true, true, true, [ileti(B.ad, "05.09.2026", "250,00", borclu("650,00"))]], g: [m.includes(SUPHELI), /250,00/.test(m), /iki kez/.test(m), k.giden(B).slice(once)] };
});
await hucre("S09", "390 px'te aynı pencere, şüphesiz tutar yok: 'Şüpheli Alacağı Var' ve 'Gecikmiş Borç Yok' yazar; Vazgeç → iş açılmaz (3.6)", async () => {
  await gonderimAc(idD); await s.setViewportSize({ width: 390, height: 844 }); await s.waitForTimeout(300); const n = () => ctx.store.get("SELECT COUNT(*) AS n FROM wa_jobs WHERE account_id = ?", D.id).n; const o = n();
  try { const m = await pencere(); await cek("390-yine-de-gonder"); const kutusu = await s.locator(`${UST} [data-answer="yes"]`).boundingBox(); await s.click(`${UST} [data-answer="no"]`); await s.waitForTimeout(300);
    return { b: [true, true, true, 0], g: [m.includes(SUPHELI), m.includes(YOK), kutusu.x >= 0 && kutusu.x + kutusu.width <= 390, n() - o] };
  } finally { await s.setViewportSize({ width: 1366, height: 768 }); await s.waitForTimeout(300); }
});
await hucre("S10", "DEĞİŞMEZ: Ekstre türünde kutu ve bilgi satırı yok; 7 cari de gönderilecek", async () => { await ac("waStatement"); await hazir(); const m = await metin(`${UST} [data-wa-api]`); return { b: [7, false, false], g: [await sayi("sendable"), m.includes("Yine de Ekle"), m.includes("Bu sürümden itibaren")] }; });
await hucre("S11", "Hazır metnin adı 'Gecikmiş Borç' (iç kimlik overdue); sıra ve öbür adlar aynı (3.11)", async () => {
  await ac("waMessage"); await s.waitForSelector(`${UST} [data-wa-path="manual"]`); await s.click(`${UST} [data-wa-path="manual"]`); await s.waitForSelector(`${UST} select[data-template]`);
  return { b: [["reminder", "Ödeme Hatırlatma"], ["overdue", "Gecikmiş Borç"], ["campaign", "Kampanya Duyurusu"], ["thanks", "Teşekkür"], ["blank", "Boş"]], g: await s.$$eval(`${UST} select[data-template] option`, x => x.map(o => [o.value, o.textContent.trim()])) };
});
await hucre("S12", "Hazır metin: fatura + borç müşterisinde '2 kalem (1.400,00 …)'; tedarikçide avans yazılmaz (3.11, OH-3)", async () => {
  await s.selectOption(`${UST} select[data-template]`, "overdue"); await s.waitForTimeout(400); const g = [];
  for (const c of [F, T]) { await s.click(`${UST} tr[data-preview="${c.id}"] td:nth-child(2)`); await s.waitForTimeout(300); const m = await metin(UST); const p = m.slice(m.lastIndexOf(`Sayın ${c.ad}`)); k.kosul(m.includes(`Sayın ${c.ad}`), `ön izlemede ${c.ad} metni yok`); g.push(/2 kalem \(₺?1\.400,00/.test(p), /\d+ (kalem|taksit) \(/.test(p)); }
  await cek("1366-hazir-metin"); return { b: [true, true, false, false], g };
});
await hucre("S13", "DEĞİŞMEZ: sayfada JavaScript hatası yok", async () => ({ b: [], g: sayfaHatasi }));
await tarayici.close(); await ctx.close();
bitir(BUGUN_TUTMAZ);
