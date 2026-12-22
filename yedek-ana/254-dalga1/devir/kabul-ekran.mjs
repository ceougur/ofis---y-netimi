// KABUL (EKRAN) — 'Devri Geri Al' sonucu pencerede ve Durum'da: 001 ve 002 ayrı, yeniden başlatmalı ve başlatmasız, uygulanamayan, yarıda kesilen.
import { al, hucre, esit, bitir, uyu } from "./ortak.mjs";
import { S, must, ileri, yenidenAc, sayfa, giris, bekle, pencere, devirMetni, devirSayfasi, TOP, PAROLA, kapat } from "./ekran-ortak.mjs";
const BUGUN_TUTMAZ = ["E1", "E2", "E3", "E4", "E5", "E6", "E7", "E8"];
const { ROOT, basicScenario, takas } = await al("test/fixtures/devir-d4b2-ortak.mjs");
const { __devirUygulamaTest: kanca } = await al("server/routes/devir.mjs");
const ikinci = (await must("002", S.api.post("/api/companies", { name: "İkinci Şirket" }))).company;
await basicScenario(S.api, ROOT); await basicScenario(S.api, ikinci.id);
await giris();
const devret = async (id, kok = false) => { ileri(); const r = await takas(S.api, { company: id }); ileri(); if (r.job.state !== "done") throw new Error("devir"); if (kok) await yenidenAc(); };
const devirli = async id => (await must("arşiv", S.api.get("/api/admin/devir/archives"))).archives.some(a => a.companyId === id && String(a.year) === "2026");
const IYI = /Devir geri alındı\./;
/** 'Devri Geri Al' penceresini doldurup basar. */
async function geriAlBas() {
  await sayfa.locator("#adm-devir").getByRole("button", { name: "Devri Geri Al", exact: true }).first().click();
  const p = sayfa.locator(TOP).last();
  await p.getByLabel(/GERİ AL Yazın/).fill("GERİ AL");
  await p.getByLabel("Parolanız").fill(PAROLA);
  await p.getByLabel("Gerekçe").fill("Kabul denemesi");
  const onay = p.getByLabel(/kaydın kaybolmasını kabul ediyorum/);
  if (await onay.count()) await onay.check();
  const kod = await p.getByLabel("Şirket Kodu").inputValue();
  await p.getByRole("button", { name: "Geri Al", exact: true }).click();
  return kod;
}
const bitti = ms => bekle(async () => (await sayfa.locator(`${TOP} [data-devir-geri-al-sonuc]`).count()) > 0, ms);
const satir = async () => ((await devirMetni()).match(/2026 yılının devri \d{2}\.\d{2}\.\d{4} \d{2}:\d{2} tarihinde geri alındı; şirket devirden önceki hâline döndü\./) || ["yok"])[0].replace(/\d{2}\.\d{2}\.\d{4} \d{2}:\d{2}/, "<gün saat>");
const SATIR = "2026 yılının devri <gün saat> tarihinde geri alındı; şirket devirden önceki hâline döndü.";

// ---- 002: yeniden başlatmasız
await devret(ikinci.id);
await devirSayfasi(ikinci.id);
let kod = await geriAlBas(); await bitti(30_000);
await hucre("D1", "DEĞİŞMEZ: 002'de geri alma penceresi kodla dolu gelir ve 'Devir geri alındı.' der; arşiv kalkar", async () => esit(["002", true, false], [kod, IYI.test(await pencere()), await devirli(ikinci.id)]));
await sayfa.locator(TOP).last().getByRole("button", { name: "Kapat" }).last().click();
await hucre("E1", "002 Durum'da kalıcı satır (sayfa yenilense de)", async () => { await devirSayfasi(ikinci.id); await bekle(async () => (await satir()) !== "yok", 2500); return esit(SATIR, await satir()); });
await hucre("D2", "DEĞİŞMEZ: 001 sayfasında 002'nin sonucu görünmez", async () => { await devirSayfasi(ROOT); await uyu(500); return esit("yok", await satir()); });
// ---- 002: yarıda kesilen iş (pencere açıkken program kapanıp açılır)
await devret(ikinci.id); await devirSayfasi(ikinci.id);
await hucre("D3", "DEĞİŞMEZ: yeniden devredilen 002'de 'geri alındı' satırı yok", async () => { await uyu(500); return esit("yok", await satir()); });
kanca.bosBayt = 1; await geriAlBas(); await bitti(30_000); kanca.bosBayt = null;
await hucre("D5", "DEĞİŞMEZ: yer yokken duran geri alma penceresi kendi nedenini yazar ('Diskte Yer Yok'), 'geri alındı' ya da 'sonucu okunamadı' demez", async () => { await uyu(700); const t = await pencere(); return esit([true, false, false, true], [/Diskte Yer Yok/i.test(t), IYI.test(t), /Sonucu Okunamadı/i.test(t), await devirli(ikinci.id)]); });
await devirSayfasi(ikinci.id);
kanca.geriAlOl = "gunluk";
await geriAlBas(); await uyu(1500); await yenidenAc(); kanca.geriAlOl = "";
await bitti(30_000);
await hucre("E2", "yarıda kesilen geri alma: pencere nedeni söyler, 'geri alındı' demez", async () => { const t = await pencere(); return esit([true, true, false, true], [/yarıda kesildi/i.test(t), /Neden Duruyor|Ne Yapmalı/i.test(t), IYI.test(t), await devirli(ikinci.id)]); });
await hucre("E3", "Durum'da 'Son Devri Geri Alma Uygulanamadı' kartı kalır", async () => { await devirSayfasi(ikinci.id); await bekle(async () => /Son Devri Geri Alma Uygulanamadı/.test(await devirMetni()), 2500); return esit(true, /Son Devri Geri Alma Uygulanamadı/.test(await devirMetni())); });
// ---- 001: program kendiliğinden yeniden başlayamıyor
await devret(ROOT, true); await devirSayfasi(ROOT);
await geriAlBas(); await bitti(30_000);
await hucre("E4", "001, kendiliğinden yeniden başlayamıyor: 'hazırlandı, programı kapatıp yeniden açın' der, 'geri alındı' demez", async () => { const t = await pencere(); return esit([true, true, true, false, true], [/Devri geri alma hazırlandı\./.test(t), /Programı kapatıp yeniden açın; 2026 yılının devri açılışta geri alınacak\./.test(t), /kayıt girilemez/.test(t), IYI.test(t), await devirli(ROOT)]); });
await yenidenAc();
await hucre("E5", "001 yeniden açılınca Durum'da 'geri alındı' satırı", async () => { await devirSayfasi(ROOT); await bekle(async () => (await satir()) !== "yok", 2500); return esit([SATIR, false], [await satir(), await devirli(ROOT)]); });
// ---- 001: kendiliğinden yeniden başlar; açılışta UYGULANAMAZ
await devret(ROOT, true); await devirSayfasi(ROOT);
S.srv.app.onRestartRequest(() => { setTimeout(() => yenidenAc({ bozuk: true }).catch(e => console.log(`HATA: ${e.message}`)), 1200); });
await geriAlBas(); await bitti(60_000);
await hucre("E6", "001 yeniden başladı ama uygulanamadı: pencere 'geri alındı' DEMEZ, nedeni ve yapılacağı söyler", async () => { const t = await pencere(); return esit([false, true, true], [IYI.test(t), /Ne Yapmalı/i.test(t), await devirli(ROOT)]); });
await hucre("E7", "001 Durum'da 'Son Devri Geri Alma Uygulanamadı' kartı", async () => { await devirSayfasi(ROOT); await bekle(async () => /Son Devri Geri Alma Uygulanamadı/.test(await devirMetni()), 2500); return esit(true, /Son Devri Geri Alma Uygulanamadı/.test(await devirMetni())); });
// ---- 001: kendiliğinden yeniden başlar ve uygulanır
S.srv.app.onRestartRequest(() => { setTimeout(() => yenidenAc().catch(e => console.log(`HATA: ${e.message}`)), 1200); });
await geriAlBas(); await bitti(60_000);
await hucre("D4", "DEĞİŞMEZ: 001 yeniden başlayıp uygulanınca pencere 'Devir geri alındı.' der, arşiv kalkar", async () => esit([true, false], [IYI.test(await pencere()), await devirli(ROOT)]));
await hucre("E8", "önceki 'Uygulanamadı' kartı kalkar, yerine 'geri alındı' satırı", async () => { await devirSayfasi(ROOT); await bekle(async () => (await satir()) !== "yok", 2500); return esit([SATIR, false], [await satir(), /Uygulanamadı/.test(await devirMetni())]); });
bitir(BUGUN_TUTMAZ);
await kapat();
