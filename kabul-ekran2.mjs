// 2.5.5 kucuk-e — KABUL, EKRANDAN (2. bölüm; 23.12.2026'da eklenen maddeler): E13 görevde kaydın adı + Kayda Git, E18 Eksi Bakiye cümlesi, E19 yeni kullanıcının yetkileri, W4 borcu olmayana 'ödemeniz için teşekkür' yazılmaz.
// Beklenenler iş emrinden ELLE; sonuç ekrandan VE sunucudan. Gerçek program, sahte saat 08.10.2026, yerel sahte Meta.
import { mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { defter, imp, KOK } from "./ortak.mjs";
const { chromium } = createRequire(path.join(KOK, "package.json"))("playwright");
const BUGUN_TUTMAZ = ["E13-A", "E13-B", "E13-D", "E13-E", "E13-F", "E18-1", "E19-1", "E19-2", "E19-3", "E19-5", "W4-2", "W4-3"];
const { hucre, bolum, bitir } = defter(BUGUN_TUTMAZ);
const { ADMIN_PASSWORD, installPageClock } = await imp("test/helpers.mjs");
const { bootOH } = await imp("test/odeme-hatirlatma-254-ortak.mjs");
const oh = await bootOH(), { ctx, must } = oh, { api, server } = ctx;
const W = "/api/workspace", MODAL = ".hof-modal-backdrop.is-visible", TOP = `${MODAL}:nth-last-child(1 of ${MODAL})`;
mkdirSync("tmp/ekran", { recursive: true });

// ---------- Veri ----------
const sayfalar = [
  { name: "Dosyalar", matrix: [["DOSYA NO", "MÜŞTERİ", "AÇIKLAMA"], ["2026/11", "Ayşe Kaya", "ilk görüşme"], ["2026/12", "Mert Can", "evrak bekleniyor"]] },
  { name: "Portföy", matrix: [["AD SOYAD", "İLÇE", "NOT"], ["Nil Er", "Kadıköy", "deniz gören"], ["Ece Ay", "Moda", "köşe"], ["Silinen Kişi", "Şile", "satıldı"]] },
];
const hazir = await must("yükle", api.post(`${W}/dataset/stage`, { kind: "excel", fileName: "dosyalar.xlsx", sheets: sayfalar }));
await must("uygula", api.post(`${W}/dataset/commit`, { stageId: hazir.stageId, mode: "replace" }));
const borclu = await oh.cari("Ayşe Deneme"); await oh.borc(borclu, 900, { vade: "2026-11-20" });
const sifir = await oh.cari("Sıfır Deneme"); await oh.borc(sifir, 150, { vade: "2026-09-01" }); await oh.odeme(sifir, 150, "2026-09-05");
const alacakli = await oh.cari("Alacaklı Deneme"); await oh.odeme(alacakli, 1250, "2026-09-05");
const taksitli = await oh.cari("Taksitli Deneme"); await oh.fatura(taksitli, 900, { date: "2026-10-01", taksit: { count: 3, firstDue: "2026-11-08", everyMonths: 1 } });

const browser = await chromium.launch(), hatalar = [];
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: "tr-TR" });
await context.addInitScript(() => document.addEventListener("DOMContentLoaded", () => document.head.appendChild(Object.assign(document.createElement("style"), { textContent: "#hof-toasts,#hof-license-bar,.hof-intro-card{pointer-events:none!important}" }))));
const page = await context.newPage(); page.setDefaultTimeout(9000); page.on("pageerror", error => hatalar.push(error.message));
await installPageClock(page, server.clock);
await page.goto(`${server.base}/`); await page.fill("#hof-auth input[name=username]", "admin"); await page.fill("#hof-auth input[name=password]", ADMIN_PASSWORD);
await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]); await page.waitForSelector("#hof-sidecard", { timeout: 30000 });
const cek = ad => page.screenshot({ path: `tmp/ekran/${ad}.png` }).catch(() => null);
const metin = async sel => (await page.locator(sel).first().innerText()).replace(/\s+/g, " ").trim();
const kapat = async () => { for (let i = 0; i < 6 && (await page.$(MODAL)); i += 1) { await page.keyboard.press("Escape"); await page.waitForTimeout(200); } };
const temiz = async () => { await page.goto("about:blank"); await page.goto(`${server.base}/`); await page.waitForFunction(() => window.HOF?.isReady && window.HOF.whatsapp && window.HOF.data?.rows?.length && document.querySelector("#hof-sidecard")); };

try {
  // ---------- E13: görevler ----------
  await bolum("E13", async () => {
    await temiz();
    const kaynak = await page.evaluate(() => window.HOF.sourceName());
    const acilan = await must("programdan açılan kayıt", api.post(`${W}/records`, { sourceName: kaynak, sheet: "Portföy", values: { "AD SOYAD": "Can Tan", "İLÇE": "Şişli" } }));
    await temiz();
    const anahtar = ad => page.evaluate(value => window.HOF.data.rows.find(row => Object.values(row).includes(value))?.__hofKey || "", ad);
    const nil = await anahtar("Nil Er"), can = await anahtar("Can Tan"), silinen = await anahtar("Silinen Kişi");
    if (!nil.startsWith("satir:") || !can.startsWith("case-") || acilan.caseKey !== can || !silinen) throw new Error(`ön koşul: iç kimlikler bekleniyordu (${nil} · ${can} · ${silinen})`);
    const admin = (await must("kullanıcılar", api.get("/api/admin/users"))).find(user => user.username === "admin").id;
    for (const [title, caseKey] of [["Fotoğraf çek", nil], ["Ziyaret et", can], ["Dosyayı hazırla", "2026/12"], ["Arşive kaldır", silinen], ["Kayıtsız iş", ""]]) await must(title, api.post(`${W}/tasks`, { title, assigneeId: admin, caseKey, priority: "normal" }));
    await must("kayıt sil", api.post(`${W}/deleted`, { sourceName: kaynak, caseKey: silinen }));
    await temiz();
    await page.waitForFunction(() => !window.HOF.data.rows.some(row => Object.values(row).includes("Silinen Kişi")));
    const sozcuk = await page.evaluate(() => window.HOF.vocab.record);
    const listele = async () => {
      await kapat(); await page.evaluate(() => { window.HOF.workspace.openTasks("mine"); });
      await page.waitForFunction(sel => document.querySelectorAll(`${sel} [data-list] article`).length >= 5, TOP);
      return page.$$eval(`${TOP} [data-list] article`, nodes => nodes.map(node => ({ yazi: node.querySelector("small").innerText.replace(/\s+/g, " ").trim(), tam: node.innerText.replace(/\s+/g, " ").trim(), git: [...node.querySelectorAll("button")].filter(b => b.textContent.trim() === "Kayda Git").length })));
    };
    const liste = await listele(), bul = ad => liste.find(satir => satir.tam.includes(ad)); await cek("e13-gorevler");
    await hucre("E13-A", "Excel'den gelen Dosya No'suz kayıt: 'Nil Er' yazar, satir: yok", [true, false], () => { const t = bul("Fotoğraf çek").yazi; return [t.includes(`${sozcuk} Nil Er`), /satir:/.test(t)]; });
    await hucre("E13-B", "programdan açılan kayıt: 'Can Tan' yazar, case- yok (yalnız satir:'a bakan kod burada kırmızı)", [true, false], () => { const t = bul("Ziyaret et").yazi; return [t.includes(`${sozcuk} Can Tan`), /case-/.test(t)]; });
    await hucre("E13-C", "numaralı kayıt '2026/12' olarak kalır; kayıtsız görevde kayıt sözü yok (DEĞİŞMEZ)", [true, false], () => [bul("Dosyayı hazırla").yazi.includes(`${sozcuk} 2026/12`), bul("Kayıtsız iş").yazi.includes(sozcuk)]);
    await hucre("E13-D", "Kayda Git düğmesi: açık tablodaki üç kayıtta 1, silinmiş kayıtta ve kayıtsız görevde 0", [1, 1, 1, 0, 0], () => ["Fotoğraf çek", "Ziyaret et", "Dosyayı hazırla", "Arşive kaldır", "Kayıtsız iş"].map(ad => bul(ad).git));
    await hucre("E13-E", "silinmiş kaydın görevinde iç kod yok, yalnız kayıt sözcüğü", [true, false], () => { const t = bul("Arşive kaldır").yazi; return [new RegExp(`· ${sozcuk} ·`).test(t), /satir:|case-/.test(t)]; });
    await hucre("E13-F", "Kayda Git: pencere kapanır, öbür sekmedeki kayıt açılır (Can Tan)", [0, can], async () => {
      await page.evaluate(() => window.HOF.selectTab("Dosyalar")); await page.waitForFunction(() => window.HOF.activeTab() === "Dosyalar"); await listele();
      if (!await page.locator(`${TOP} [data-list] article`, { hasText: "Ziyaret et" }).getByRole("button", { name: "Kayda Git" }).click({ timeout: 4000 }).then(() => true, () => false)) return ["düğme yok", ""];
      await page.waitForFunction(key => document.querySelector(".detail-panel")?.dataset.hofKey === key, can); await cek("e13-kayda-git");
      return [await page.locator(MODAL).count(), await page.evaluate(() => document.querySelector(".detail-panel").dataset.hofKey)];
    });
  });

  // ---------- W4: Ödeme Hatırlatma şablonunun kapanışı ----------
  await bolum("W4", async () => {
    const balon = async (kisi, sablon) => {
      await temiz(); await page.evaluate(id => { window.HOF.whatsapp.open({ kind: "message", selection: { ids: [id] } }); }, kisi.id);
      await page.click(`${TOP} [data-wa-path="manual"]`); await page.selectOption(`${TOP} [data-template]`, { label: sablon }); await page.waitForSelector(`${TOP} .hof-wa-bubble`); return metin(`${TOP} .hof-wa-bubble`);
    };
    const BAS = ad => `Sayın ${ad}, Örnek Ticaret hesabınızda güncel`;
    await hucre("W4-1", "900 borçlu: bugünkü metin AYNEN (DEĞİŞMEZ)", `${BAS("Ayşe Deneme")} borcunuz ₺900,00. Ödemeniz için teşekkür ederiz.`, () => balon(borclu, "Ödeme Hatırlatma"));
    await hucre("W4-2", "1.250 alacaklı: teşekkür yok, 'Bilginize sunarız.'", `${BAS("Alacaklı Deneme")} alacağınız ₺1.250,00. Bilginize sunarız.`, () => balon(alacakli, "Ödeme Hatırlatma"));
    await hucre("W4-3", "bakiyesi sıfır: 'güncel bakiyeniz ₺0,00. Bilginize sunarız.'", `${BAS("Sıfır Deneme")} bakiyeniz ₺0,00. Bilginize sunarız.`, () => balon(sifir, "Ödeme Hatırlatma"));
    await hucre("W4-4", "taksitli borçlu: sıradaki taksit cümlesi ve teşekkür AYNEN (DEĞİŞMEZ)", `${BAS("Taksitli Deneme")} borcunuz ₺900,00. Sıradaki taksit: 08.11.2026 · ₺300,00. Ödemeniz için teşekkür ederiz.`, () => balon(taksitli, "Ödeme Hatırlatma"));
    await hucre("W4-5", "değişken düğmeleri aynı yedi ad (DEĞİŞMEZ; {Kapanış} düğme olmaz)", ["{Ad}", "{Bakiye}", "{Borç Durumu}", "{Sıradaki Taksit}", "{Vadesi Geçen}", "{Son Ödeme}", "{Firma}"], () => page.$$eval(`${TOP} [data-var]`, nodes => nodes.map(node => node.dataset.var)));
    await hucre("W4-6", "elle yazılan '{Kapanış}'sız metin olduğu gibi gider (DEĞİŞMEZ)", "Merhaba Alacaklı Deneme", async () => { await balon(alacakli, "Boş"); await page.fill(`${TOP} [data-body]`, "Merhaba {Ad}"); await page.waitForFunction(sel => /Merhaba \S/.test(document.querySelector(`${sel} .hof-wa-bubble`)?.textContent || ""), TOP); return metin(`${TOP} .hof-wa-bubble`); });
    await cek("w4-metin"); await kapat();
  });

  // ---------- E18, E19: Yönetim ----------
  await bolum("E19", async () => {
    await page.goto(`${server.base}/admin.html`); await page.waitForSelector("#adm-new-user"); await page.waitForFunction(() => document.querySelectorAll("#adm-users tr[data-id]").length > 0);
    await hucre("E18-1", "Eksi Bakiye cümlesi 'Banka hesapları ve kredi kartları için denetim …' ('kurumsal' yok), kalanı AYNEN", [true, false, true], async () => { const t = (await page.locator("#adm-negative p").first().textContent()).replace(/\s+/g, " "); return [/Banka hesapları ve kredi kartları için denetim Banka → Ayarlar → Eksi Bakiye/.test(t), /kurumsal/i.test(t), /Uyar.*Engelle.*Kontrol Yok/.test(t)]; });
    const kisi = async ad => (await must("kullanıcılar", api.get("/api/admin/users"))).find(user => user.username === ad), fark = async ad => { const g = (await kisi(ad)).grants || {}; return [(g.add || []).length, (g.remove || []).slice().sort()]; };
    await page.click("#adm-new-user"); await page.waitForSelector(`${TOP} input[name="name"]`);
    await page.fill(`${TOP} input[name="name"]`, "Derya Ak"); await page.fill(`${TOP} input[name="username"]`, "derya"); await page.fill(`${TOP} input[name="password"]`, "Prova-Personel-2026!");
    // Rol Muhasebe: ekranda kutusu olmayan iki yetki (bank.statement, bank.reconcile) Muhasebe ve Uzman rollerinde var, Personel'de yok (Personel bugün de yeşildir).
    await page.selectOption(`${TOP} select[name="role"]`, "muhasebe");
    await page.getByRole("button", { name: "Kullanıcıyı Oluştur" }).click(); await page.waitForFunction(() => [...document.querySelectorAll("#adm-users tr[data-id] code")].some(node => node.textContent === "derya"));
    const satir = page.locator("#adm-users tr[data-id]", { has: page.locator("code", { hasText: "derya" }) }); await cek("e19-yeni-kullanici");
    await hucre("E19-1", "Muhasebe, yetkilere dokunmadan kaydedildi: kişiye özel fark yok (bugün görünmeyen iki yetki 'çıkarılmış' yazılıyor)", [0, []], () => fark("derya"));
    await hucre("E19-2", "listede '−' farkı görünmez", false, async () => /[−-]\s?\d/.test(await satir.locator("[data-perms]").innerText()));
    await satir.locator("[data-perms]").click(); const panel = page.locator('#adm-users tr.adm-perm-row .adm-perm-panel'); await panel.waitFor();
    const acik = await panel.locator('[data-perm="notes.write"]').isChecked(); await panel.locator('[data-perm="notes.write"]').uncheck(); await cek("e19-panel"); await panel.locator("[data-perm-save]").click();
    await hucre("E19-3", "yalnız 'Not Yazma' kaldırılıp kaydedildi: çıkarılan tek yetki o", [true, [0, ["notes.write"]]], async () => { for (let i = 0; i < 30 && !(await fark("derya"))[1].includes("notes.write"); i += 1) await page.waitForTimeout(100); return [acik, await fark("derya")]; });
    await hucre("E19-4", "ekranda olmayan yetkisi önceden çıkarılmış ESKİ kullanıcının kaydı kendiliğinden değişmez (DEĞİŞMEZ)", [0, ["bank.reconcile", "bank.statement"]], async () => {
      await must("eski kullanıcı", api.post("/api/admin/users", { username: "eski", name: "Eski Kullanıcı", role: "muhasebe", password: "Prova-Personel-2026!", mustChangePassword: false, grants: { add: [], remove: ["bank.statement", "bank.reconcile"] } }));
      await page.reload(); await page.waitForFunction(() => [...document.querySelectorAll("#adm-users tr[data-id] code")].some(node => node.textContent === "eski")); return fark("eski");
    });
  });
  // E19b: 2.1.0 göçü Kasa yetkili kişiye bank.statement ve bank.reconcile EKLEMİŞTİR; ekranda kutuları yok. Dokunmadan Kaydet onları silmemeli.
  await bolum("E19b", async () => {
    const G = ["bank.reconcile", "bank.statement", "cash.manage"], oku2 = async () => { const g = (await must("kullanıcılar", api.get("/api/admin/users"))).find(user => user.username === "kasali").grants || {}; return [(g.add || []).slice().sort(), g.remove || []]; };
    await must("kasalı", api.post("/api/admin/users", { username: "kasali", name: "Kasalı Personel", role: "personel", password: "Prova-Personel-2026!", mustChangePassword: false, grants: { add: ["cash.manage", "bank.statement", "bank.reconcile"], remove: [] } }));
    await page.goto(`${server.base}/admin.html`); await page.waitForFunction(() => [...document.querySelectorAll("#adm-users tr[data-id] code")].some(node => node.textContent === "kasali"));
    await hucre("E19-6", "kurulum: kişiye üç yetki eklenmiş (DEĞİŞMEZ)", [G, []], oku2);
    const satir = page.locator("#adm-users tr[data-id]", { has: page.locator("code", { hasText: "kasali" }) }); await satir.locator("[data-perms]").click();
    const panel = page.locator("#adm-users tr.adm-perm-row .adm-perm-panel"); await panel.waitFor(); const [yanit] = await Promise.all([page.waitForResponse(r => /\/api\/admin\/users\//.test(r.url()) && r.request().method() === "PATCH"), panel.locator("[data-perm-save]").click()]); if (yanit.status() !== 200) throw new Error(`kaydet ${yanit.status()}`);
    await hucre("E19-5", "Yetkiler açılıp DOKUNMADAN kaydedildi: eklenmiş üç yetki de durur (bugün görünmeyen ikisi sessizce silinir)", [G, []], oku2);
  });
  await hucre("SON2", "sayfa hatası yok (DEĞİŞMEZ)", [], async () => hatalar);
} finally {
  await browser.close();
  await ctx.close();
}
process.exit(bitir());
