// KABUL (EKRAN) — sihirbazda onay kutusu ve bayat ön izleme kartı, bakım penceresinde 'Nereye', düzeltme oturumunda Dönem Kilidi penceresi ve 'Nereye'.
import { al, hucre, esit, bitir, createUser, loginAdmin, uyu } from "./ortak.mjs";
import { S, must, sayfa, baglam, giris, bekle, pencere, devirMetni, devirSayfasi, TOP, v, tarayici, duz, kapat } from "./ekran-ortak.mjs";
const BUGUN_TUTMAZ = ["N1", "N2", "N3", "N4", "N5", "N6", "N7", "N8", "N9", "N10", "N11"];
const { ROOT, basicScenario, takas } = await al("test/fixtures/devir-d4b2-ortak.mjs");
const { geriAl } = await al("test/fixtures/devir-d4c1-ortak.mjs");
const { yenileVerisi, yenileBaslat } = await al("test/fixtures/d4c2-yenile-ortak.mjs");
const ikinci = (await must("002", S.api.post("/api/companies", { name: "İkinci Şirket" }))).company;
await basicScenario(S.api, ROOT);
await giris();
await devirSayfasi(ROOT);
const D = sayfa.locator("#adm-devir");
const adimBekle = n => sayfa.locator(`#adm-devir [data-devir-sihirbaz][data-adim="${n}"]`).waitFor({ timeout: 40_000 });
const dugme = ad => D.getByRole("button", { name: ad, exact: true });
const kutu = D.getByLabel(/Onaylamak İçin Şirket Kodu/);
// ---- Onay adımına kadar
await dugme("Yıl Sonu Devrini Başlat").click();
for (const n of [1, 2, 3, 4]) { await adimBekle(n); await bekle(async () => !(await dugme("İleri").isDisabled()), 40_000); await dugme("İleri").click(); }
await adimBekle(5);
await hucre("D1", "DEĞİŞMEZ: Onay adımına yürüyünce kutu 001 dolu, Devri Başlat açık", async () => { await bekle(async () => !(await dugme("Devri Başlat").isDisabled()), 20_000); return esit(["001", false], [await kutu.inputValue(), await dugme("Devri Başlat").isDisabled()]); });
await hucre("N1", "sayfa yenilenince de Onay kutusu 001 dolu, Devri Başlat açık", async () => {
  await sayfa.reload(); await adimBekle(5); await kutu.waitFor();
  await bekle(async () => !(await dugme("Devri Başlat").isDisabled()), 3000);
  return esit(["001", false], [await kutu.inputValue(), await dugme("Devri Başlat").isDisabled()]);
});
await hucre("D2", "DEĞİŞMEZ: kutudaki kod değişince Devri Başlat kapanır, nedeni yazar", async () => { await kutu.fill("002"); return esit([true, true], [await dugme("Devri Başlat").isDisabled(), /şirket kodu \(001\) yazılı olmalı/.test(await devirMetni())]); });
// ---- araya giren kayıt → bayat kart
await kutu.fill("001");
await must("araya giren kayıt", S.api.post("/api/workspace/cash", { kind: "in", amount: "15", date: "2026-12-30", description: "Araya giren" }));
await bekle(async () => !(await dugme("Devri Başlat").isDisabled()));
await dugme("Devri Başlat").click();
const evet = sayfa.locator(`${TOP} [data-answer="yes"]`);
if (await bekle(async () => (await evet.count()) > 0, 1200)) await evet.click();
await D.getByText("Devir Başlatılmadı").first().waitFor({ timeout: 30_000 });
await hucre("N2", "'Devir Başlatılmadı' kartının söylediği düğme aynı ekranda gerçekten var", async () => {
  const kart = duz(await sayfa.locator('#adm-devir section[aria-label="Devir Başlatılmadı"]').innerText());
  const ad = /Ön Denetim adımında (Yeniden Denetle)'ye basın/.exec(kart)?.[1] || "";
  return esit([true, "Yeniden Denetle", 1, false], [/Ön İzlemeden Sonra Kayıt Girildi/.test(kart), ad, ad ? await dugme(ad).count() : 0, /Ön İzleme'yi yeniden başlat/.test(kart)]);
});
await hucre("D3", "DEĞİŞMEZ: Yeniden Denetle basılınca denetim yeniden koşar, kart kalkar", async () => {
  await bekle(async () => !(await dugme("Yeniden Denetle").isDisabled()), 30_000);
  await dugme("Yeniden Denetle").click();
  await bekle(async () => !/Devir Başlatılmadı/.test(await devirMetni()), 30_000);
  return esit(false, /Devir Başlatılmadı/.test(await devirMetni()));
});
// ---- bakım penceresi 'Nereye' (ana sayfa)
const ILETI = { kod: "yeniden-baslatma-bekliyor", seviye: "durdurur", baslik: "Program Yeniden Başlatılmayı Bekliyor", neOldu: "Deneme", neden: "Deneme nedeni", neYapmali: ["Programı yeniden başlatın."], nereye: { ekran: "Yönetim › Yıl Sonu Devri", hedef: "devir:wizard" } };
const BAKIM = r => (r.method === "POST" && r.url.startsWith("/api/workspace/accounts") ? { uydur: { durum: 503, govde: { ok: false, code: "maintenance", error: "Bakım", ileti: ILETI } } } : null);
const yaz = s => s.evaluate(() => HOF.api("/api/workspace/accounts", { method: "POST", body: { name: "Deneme", type: "customer" } }).then(() => 1, () => 0));
const git = s => s.locator(TOP).last().getByRole("button", { name: "Yönetim › Yıl Sonu Devri" });
/** Basınca açılan yeni sekmenin adresi ('' = açılmadı). */
const yeniSekme = async (s, dugmesi) => { const p = s.context().waitForEvent("page", { timeout: 2500 }).catch(() => null); await dugmesi.click(); const y = await p; if (!y) return ""; await y.waitForURL(u => u.pathname !== "blank", { timeout: 5000 }).catch(() => {}); const u = new URL(y.url()); await y.close(); return u.pathname + u.search + u.hash; };
await sayfa.goto(`${v.adres}/`); await sayfa.waitForFunction(() => window.HOF?.user);
v.kural = BAKIM; await yaz(sayfa); await git(sayfa).or(sayfa.locator(`${TOP} [data-devir-yer]`)).first().waitFor();
await hucre("N3", "bakım penceresinde yönetici 'Nereye'ye basınca Yıl Sonu Devri yeni sekmede açılır, bu sayfa yerinde kalır", async () => { const u = await yeniSekme(sayfa, git(sayfa)); return esit([true, "/"], [/^\/admin\.html.*#devir$/.test(u), new URL(sayfa.url()).pathname]); });
await hucre("N4", "yönetim yetkisi olmayan kullanıcıda 'Nereye' düz yazı, düğme değil", async () => {
  await createUser(S.srv, await loginAdmin(S.srv), { username: "personel1" });
  const s2 = await (await tarayici.newContext({ viewport: { width: 1366, height: 900 }, locale: "tr-TR" })).newPage(); s2.setDefaultTimeout(8000);
  v.kural = null; await giris(s2, "personel1", "Personel-2026!"); await s2.waitForFunction(() => window.HOF?.user);
  v.kural = BAKIM; await yaz(s2); await s2.locator(`${TOP} [data-devir-bakim]`).waitFor();
  const g = [await git(s2).count(), /Yönetim › Yıl Sonu Devri/.test(await s2.locator(TOP).last().innerText())];
  await s2.context().close(); return esit([0, true], g);
});
v.kural = null;
// ---- düzeltme oturumu (002)
await yenileVerisi(S.api, ikinci.id);
await must("kilit", S.api.put(`/api/admin/period-lock?hofCompany=${ikinci.id}`, { lockedUntil: "2026-12-31" }));
const t = await takas(S.api, { company: ikinci.id }); if (t.job.state !== "done") throw new Error(`devir ${JSON.stringify(t.job.nedenler).slice(0, 300)}`);
const job = await yenileBaslat(S.api, ikinci.id);
await hucre("N11", "oturumda kilitli faturanın 'düzenlenemez' ve 'silinemez' nedeni oturumun kendi kilidini gösterir", async () => {
  const liste = await must("faturalar", S.api.get(`/api/workspace/invoices?hofCompany=${ikinci.id}&hofArchive=2026&yenile=${job.id}`));
  const f = (liste.invoices || liste.items || []).find(x => x.issueDate === "2026-12-12");
  const d = await must("fatura", S.api.get(`/api/workspace/invoices/${f?.id}?hofCompany=${ikinci.id}&hofArchive=2026&yenile=${job.id}`));
  const t = JSON.stringify(d);
  return esit([true, true, false], [t.includes("Düzenlemek için bu oturumun üstündeki şeritte Dönem Kilidi'ni geriye alın."), t.includes("Silmek için bu oturumun üstündeki şeritte Dönem Kilidi'ni geriye alın."), /dönem kilidi açılmalı/.test(t)]);
});
await hucre("D5", "DEĞİŞMEZ: çalışma yılında kilitli faturanın nedeni bugünkü cümle", async () => {
  await must("kilit 001", S.api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31" }));
  const c = await must("cari", S.api.get("/api/workspace/accounts"));
  await must("kilit 001 geri", S.api.put("/api/admin/period-lock", { lockedUntil: "2026-11-30" }));
  const id = (c.accounts || c.items || [])[0]?.id;
  const f = await must("fatura", S.api.post("/api/workspace/invoices", { kind: "sale", accountId: id, issueDate: "2026-12-12", lines: [{ name: "Hizmet", qty: 1, unitPrice: 100, discountRate: 0, vatRate: 20 }], payment: { cash: [], cheques: [], endorse: [], rest: "open", dueDate: "2027-01-31" }, force: true }));
  await must("kilit 001", S.api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31" }));
  const t = JSON.stringify(await must("fatura", S.api.get(`/api/workspace/invoices/${f.id}`)));
  return esit([true, true], [t.includes("Düzenlemek için dönem kilidi açılmalı."), t.includes("Silmek için dönem kilidi açılmalı.")]);
});
await sayfa.goto(`${v.adres}/?hofCompany=${ikinci.id}&hofArchive=2026&yenile=${job.id}`);
const serit = sayfa.locator("#hof-archive-bar");
const PUT = r => r.method === "PUT" && r.url.startsWith("/api/admin/period-lock");
const putSay = () => v.istekler.filter(i => i.m === "PUT" && i.u.startsWith("/api/admin/period-lock")).length;
const kilitAc = async () => { await serit.getByRole("button", { name: "Dönem Kilidi" }).click(); await sayfa.locator(TOP).last().getByLabel("Son Kapalı Gün (Dahil)").waitFor(); };
const kilitYaz = async d => { const p = sayfa.locator(TOP).last(); await p.getByLabel("Son Kapalı Gün (Dahil)").fill(d); await p.getByRole("button", { name: "Kilitle" }).click(); };
await kilitAc();
let ac; const kapi = new Promise(r => (ac = r));
v.istekler.length = 0; v.kural = r => (PUT(r) ? { bekle: kapi } : null);
await kilitYaz("2026-12-19"); await bekle(async () => putSay() === 1);
const YAZI = /Kilit uygulanıyor… Büyük dosyada bir dakikayı bulabilir; bu sırada program geç yanıt verebilir\. Pencereyi kapatsanız da işlem sürer\./;
await hucre("N5", "oturumda kilit beklerken pencerede bekleme yazısı", async () => { await bekle(async () => YAZI.test(await pencere()), 2000); return esit(true, YAZI.test(await pencere())); });
await hucre("N6", "pencere kapatılıp açılınca 'uygulanıyor' görünür, Kilitle kapalı; ikinci istek gitmez", async () => {
  await sayfa.locator(TOP).last().getByRole("button", { name: "Kapat" }).last().click();
  await bekle(async () => (await sayfa.locator(TOP).count()) === 0);
  await kilitAc();
  await bekle(async () => YAZI.test(await pencere()), 1500);
  const p = sayfa.locator(TOP).last(), k = p.getByRole("button", { name: "Kilitle" });
  const g = [YAZI.test(await pencere()), await k.isDisabled()];
  if (!g[1]) { await p.getByLabel("Son Kapalı Gün (Dahil)").fill("2026-12-19"); await k.click(); await uyu(400); }
  return esit([true, true, 1], [...g, putSay()]);
});
ac();
await hucre("D4", "DEĞİŞMEZ: yanıt gelince oturumun kilidi 19.12.2026 olur ve bildirilir; çalışma yılının kilidi değişmez", async () => {
  await bekle(async () => /Bu oturumda 19\.12\.2026 ve öncesi kilitlendi\./.test(duz((await sayfa.locator(".hof-toast").allInnerTexts()).join(" "))));
  const oku = async ek => (await must("kilit", S.api.get(`/api/workspace/ledger/lock?hofCompany=${ikinci.id}${ek}`))).lockedUntil;
  return esit([true, "2026-12-19", "2026-12-31"], [/19\.12\.2026 ve öncesi kilitlendi/.test(duz((await sayfa.locator(".hof-toast").allInnerTexts()).join(" "))), await oku(`&hofArchive=2026&yenile=${job.id}`), await oku("")]);
});
await sayfa.keyboard.press("Escape"); await bekle(async () => (await sayfa.locator(TOP).count()) === 0, 2000); await sayfa.keyboard.press("Escape").catch(() => {});
// Bitir reddi: nereye = oturumun Dönem Kilidi
v.kural = r => (r.method === "POST" && /\/bitir/.test(r.url) ? { uydur: { durum: 409, govde: { ok: false, error: "Kilit", ileti: { ...ILETI, baslik: "Kilit Reddi", nereye: { ekran: "Düzeltme Oturumu › Dönem Kilidi", hedef: "oturum:donem-kilidi" } } } } } : null);
await hucre("N7", "'Oturum Bitirilemedi' penceresinde 'Nereye' oturumun Dönem Kilidi penceresini açar", async () => {
  await serit.getByRole("button", { name: "Bitir", exact: true }).click(); await evet.click();
  const b = sayfa.locator(TOP).last().getByRole("button", { name: "Düzeltme Oturumu › Dönem Kilidi" }); await b.waitFor(); await b.click();
  await bekle(async () => /Son Kapalı Gün \(Dahil\)/.test(await pencere()), 2500);
  return esit(true, /Son Kapalı Gün \(Dahil\)/.test(await pencere()));
});
// Kilit reddi: nereye = Yıl Sonu Devri
v.kural = r => (PUT(r) ? { uydur: { durum: 409, govde: { ok: false, error: "Ret", ileti: ILETI } } } : null);
await hucre("N8", "oturumun kilit reddindeki 'Nereye' yeni sekme açar; oturum sayfası yerinde kalır", async () => {
  if (!/Son Kapalı Gün/.test(await pencere())) { while (await sayfa.locator(TOP).count()) { await sayfa.keyboard.press("Escape"); await uyu(300); } await kilitAc(); }
  await kilitYaz("2026-11-30"); await git(sayfa).waitFor();
  const u = await yeniSekme(sayfa, git(sayfa)); await uyu(300);
  return esit([true, true], [/^\/admin\.html.*#devir$/.test(u), /yenile=/.test(sayfa.url())]);
});
if (!/yenile=/.test(sayfa.url())) await sayfa.goto(`${v.adres}/?hofCompany=${ikinci.id}&hofArchive=2026&yenile=${job.id}`);
// Ana ekran hedefi oturumda: oturum adresi korunur ve hedef gerçekten açılır
await hucre("N9", "oturumda 'Nereye: Kasa' oturumun adresiyle yeni sekmede açılır ve Kasa penceresi görünür", async () => {
  v.kural = r => (r.method === "POST" && /\/bitir/.test(r.url) ? { uydur: { durum: 409, govde: { ok: false, error: "Kasa", ileti: { ...ILETI, nereye: { ekran: "Kasa", hedef: "cash" } } } } } : null);
  while (await sayfa.locator(TOP).count()) { await sayfa.keyboard.press("Escape"); await uyu(300); }
  await serit.getByRole("button", { name: "Bitir", exact: true }).click(); await evet.click();
  const b = sayfa.locator(TOP).last().getByRole("button", { name: "Kasa", exact: true }); await b.waitFor();
  const p = baglam.waitForEvent("page", { timeout: 2500 }).catch(() => null); await b.click(); const y = await p;
  if (!y) return esit([true, true], [false, false]);
  const var1 = await bekle(async () => /Kasa/.test(await y.locator(TOP).last().innerText({ timeout: 800 })), 9000); const u = y.url(); await y.close();
  return esit([true, true], [u.includes(`yenile=${job.id}`) && u.includes("hofArchive=2026"), var1]);
});
await hucre("N10", "oturum kapandıysa 'Nereye' düz yazı (ölü düğme yok)", async () => {
  while (await sayfa.locator(TOP).count()) { await sayfa.keyboard.press("Escape"); await uyu(300); }
  v.kural = r => (r.method === "GET" && r.url.startsWith(`/api/admin/devir/yenile/${job.id}`) ? { uydur: { durum: 200, govde: { ok: true, data: { ...job, state: "stopped", asama: "sure", nedenler: [ILETI] } } } } : null);
  await sayfa.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await sayfa.locator(`${TOP} [data-devir-oturum-kapandi]`).waitFor({ timeout: 20_000 });
  return esit([0, true], [await git(sayfa).count(), /Yönetim › Yıl Sonu Devri/.test(await pencere())]);
});
bitir(BUGUN_TUTMAZ);
await kapat();
