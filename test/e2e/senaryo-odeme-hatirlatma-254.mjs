// 2.5.4 oh EKRANDAN — Ödeme Hatırlatma cari kartının Gecikmiş Borç'unu okur; "Yine de Ekle" ve "Yine de Gönder" (kararlar docs/devir/2.5.4-DEVAM/oh-girdi.md). Gerçek program + yerel sahte
// Meta (ders 30), sahte saat 08.10.2026 (ders 13), işçi elle sürülür (ders 20). Beklenen sayılar girilen veriden ELLE (ders 5): sahte Meta'nın kaydı ve cari kartından okunur.
//   E1 Cari listesi → hepsini seç → Ödeme Hatırlatma: elenenler tek nedenle; bilgi satırları; kutu YALNIZ şüpheli / sözlü satırda; Ekstre'de kutu yok.
//   E2 Yine de Ekle: tıklayarak ve klavyeyle; kutu işaretli kalır, geri alınır; uzun listede kaydırma korunur; iki etiketli kişi tek işaretle eklenir.
//   E3 Gönder → soru → toplu iş: gidenlerin tutarı; eklenmeyen elenir.
//   E4 Gönderimler → Sonucu Belirsiz satır → Yine de Gönder penceresi: etiket adı ve GÜNCEL tutar; Vazgeç hiçbir şey göndermez; onayla → 600.
//   E5 Şüphesiz gecikmişi kalmayan belirsiz kişi: pencerede "Gecikmiş Borç Yok"; onaylanınca iş açılır, gönderimde "Atlandı".
//   E6 Yalnız etiketliler seçili: Gönder pasif, nedeni "Yine de Ekle" yolunu söyler. E7 390 px: taşma yok. E8 WhatsApp Web ile Gönder: hazır metin "Gecikmiş Borç".
// Çıkış: "N geçti, M kaldı" (kaldıysa 1). Ekran görüntüleri EKRAN_DIR (varsayılan test/e2e/artifacts/senaryo-odeme-hatirlatma-254).
import { mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { ADMIN_PASSWORD } from "../helpers.mjs";
import { URLS, bootOH } from "../odeme-hatirlatma-254-ortak.mjs";

const shots = process.env.EKRAN_DIR || path.join(path.dirname(fileURLToPath(import.meta.url)), "artifacts", "senaryo-odeme-hatirlatma-254");
mkdirSync(shots, { recursive: true });
const MODAL = ".hof-modal-backdrop.is-visible";
const TOP = `${MODAL}:nth-last-child(1 of ${MODAL})`;
let passed = 0;
let failed = 0;
const ok = (cond, what) => {
  if (cond) passed += 1;
  else failed += 1;
  console.log(`  ${cond ? "✓" : "✗"} ${what}`);
};

const oh = await bootOH();
const { ctx } = oh;
await oh.must("bağlantı sınaması", ctx.api.post(`${URLS.conn}/test`, {}));
await oh.must("şablonlar", ctx.api.post("/api/workspace/whatsapp/templates/ensure", {}));
const c = {};
c.olagan = await oh.cari("Olağan Borçlu");
await oh.borc(c.olagan, 1000, { vade: "2026-09-10" });
c.vadesiz = await oh.cari("Vadesiz Borçlu");
await oh.borc(c.vadesiz, 250);
c.supheli = await oh.cari("Etiketli Şüpheli");
await oh.borc(c.supheli, 300, { vade: "2026-08-05" });
await oh.borc(c.supheli, 600, { vade: "2026-09-05" });
await oh.supheli(c.supheli, 300);
c.sozlu = await oh.cari("Etiketli Sözlü");
await oh.borc(c.sozlu, 700, { vade: "2026-09-20", soz: "2026-10-20" });
c.tedarikci = await oh.cari("Tedarikçi Firma", { type: "supplier" });
await oh.borc(c.tedarikci, 400, { vade: "2026-09-05" });
c.borcsuz = await oh.cari("Borcu Yok");
c.belirsiz = await oh.cari("Belirsiz Kişi");
await oh.borc(c.belirsiz, 900, { vade: "2026-09-20" });
c.belirsiz2 = await oh.cari("Belirsiz Hepsi Şüpheli");
await oh.borc(c.belirsiz2, 300, { vade: "2026-09-20" });
// Uzun liste (kaydırma): taksit kartlı 20 kişi — önceki sürümde de giderdi, "yeni" sayılmaz.
for (let i = 1; i <= 20; i += 1) {
  const x = await oh.cari(`Kartlı ${String(i).padStart(2, "0")}`);
  await oh.fatura(x, 100, { taksit: { count: 1, firstDue: "2026-09-25" } });
}
// Etiketli bir kişi listenin SONUNDA (kaydırma denetimi).
c.ikisi = await oh.cari("Etiketli Şüpheli ve Sözlü");
await oh.borc(c.ikisi, 200, { vade: "2026-08-05" });
await oh.borc(c.ikisi, 450, { vade: "2026-09-12", soz: "2026-10-20" });
await oh.supheli(c.ikisi, 200);
await oh.belirsiz(c.belirsiz);
await oh.belirsiz(c.belirsiz2);
await oh.supheli(c.belirsiz, 300);
await oh.supheli(c.belirsiz2, 300);
// İlk hatırlatma gönderimi (belirsizler) "yeni kapsam" bilgisini görülmüş sayar; bilgi satırını ekranda görmek için işaret geri alınır (sürüm yeni kurulmuş gibi).
ctx.store.run("DELETE FROM settings WHERE key = 'whatsapp.reminder.scopeSeen'");
const toplam = Object.keys(c).length + 20;

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: "tr-TR" });
const page = await context.newPage();
const pageErrors = [];
page.on("pageerror", error => pageErrors.push(error.message));
page.setDefaultTimeout(20000);
const shot = name => page.screenshot({ path: path.join(shots, `${name}.png`) }).catch(() => null);
const step = async (title, fn) => {
  console.log(`\n■ ${title}`);
  try {
    await fn();
  } catch (error) {
    ok(false, `adım yarıda kaldı: ${String(error?.message || error).split("\n")[0]}`);
    await shot(`hata-${title.slice(0, 2)}`);
  }
};
const text = async sel => ((await page.textContent(sel).catch(() => "")) || "").replace(/\s+/g, " ").trim();
const closeAll = async () => {
  for (let i = 0; i < 6 && (await page.$(MODAL)); i += 1) {
    await page.keyboard.press("Escape");
    await page.waitForTimeout(250);
  }
};
const waitPreview = async () => {
  await page.waitForSelector(`${TOP} [data-wa-api] [data-wa-api-send]`, { state: "attached" });
  await page.waitForFunction(sel => {
    const box = document.querySelector(`${sel} [data-wa-api]`);
    return box && !box.querySelector("[data-wa-api-loading]") && !/Önizleme hazırlanıyor/.test(box.querySelector("[data-wa-api-why]")?.textContent || "");
  }, TOP);
  await page.waitForTimeout(150);
};
const openWhatsapp = async ({ ara = "", enAz = toplam, act = "waStatement" } = {}) => {
  await closeAll();
  await page.click('#hof-sidecard [data-action="accounts"]');
  await page.waitForSelector(`${TOP} [data-status="all"]`);
  await page.click(`${TOP} [data-status="all"]`);
  await page.fill(`${TOP} input[type="search"]`, "");
  await page.waitForFunction(([sel, n]) => document.querySelectorAll(`${sel} tr[data-account]`).length >= n, [TOP, toplam]);
  if (ara) {
    await page.fill(`${TOP} input[type="search"]`, ara);
    await page.waitForFunction(([sel, n]) => document.querySelectorAll(`${sel} tr[data-account]`).length === n, [TOP, enAz]);
  }
  await page.click(`${TOP} input[data-select-all]`);
  await page.click(`${TOP} [data-act="${act}"]`);
  if (act === "waStatement") await waitPreview();
};
const reminder = async () => {
  await page.check(`${TOP} [data-wa-api-kind][value="reminder"]`);
  await waitPreview();
};
const count = async key => Number((await text(`${TOP} [data-wa-api-count="${key}"] strong`)).replace(/\./g, ""));
const skips = () => page.$$eval(`${TOP} [data-wa-api-skip]`, nodes => Object.fromEntries(nodes.map(n => [n.dataset.waApiSkip, Number(n.querySelector("b").textContent)])));
const kutu = who => `${TOP} [data-wa-api-manual="${who.id}"]`;
const satir = who => text(`${TOP} [data-wa-api-person="${who.id}"]`);
const answer = async (title, choice) => {
  await page.waitForSelector(`${TOP} [data-answer="${choice}"]`, { state: "visible" });
  const seen = await text(`${TOP} .hof-modal-title`);
  const body = await text(TOP);
  ok(seen === title, `soru penceresi "${title}" (görülen: ${seen}) → ${choice}`);
  await shot(`soru-${choice}-${passed}`);
  await page.click(`${TOP} [data-answer="${choice}"]`);
  await page.waitForFunction(sel => !document.querySelector(`${sel} [data-answer]`), TOP);
  return body;
};
const son = who => oh.giden(who).at(-1)?.[1];

await step("Giriş", async () => {
  await page.goto(`${ctx.server.base}/`);
  await page.fill("#hof-auth input[name=username]", "admin");
  await page.fill("#hof-auth input[name=password]", ADMIN_PASSWORD);
  await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]);
  await page.waitForSelector("#hof-sidecard", { timeout: 60000 });
  ok(true, "yönetici girdi");
});

await step("E1 önizleme: elenenler, bilgi satırları, kutunun yeri", async () => {
  await openWhatsapp();
  ok((await page.$$(`${TOP} [data-wa-api-manual]`)).length === 0, "Ekstre'de 'Yine de Ekle' kutusu yok");
  await reminder();
  ok((await count("total")) === toplam && (await count("sendable")) === 22, `Seçilen ${toplam}, Gönderilecek 22 = Olağan + Vadesiz + 20 kartlı (${await count("total")} / ${await count("sendable")})`);
  const s = await skips();
  ok(JSON.stringify(Object.entries(s).sort()) === JSON.stringify(Object.entries({ "Şüpheli Alacağı Var": 4, "Ödeme Sözü Var": 1, Tedarikçi: 1, "Gecikmiş Borç Yok": 1 }).sort()), `elenenler tek nedenle: ${JSON.stringify(s)}`);
  ok((await text(`${TOP} [data-wa-api-added]`)) === "Bu sürümden itibaren hatırlatma, faturası ya da borç kaydı gecikmiş carilere de gider; bu seçimde 2 cari yeni.", `yeni kapsam: ${await text(`${TOP} [data-wa-api-added]`)}`);
  ok((await text(`${TOP} [data-wa-api-undated]`)) === "Vadesi yazılmamış kalem yüzünden listeye giren 1 kişi var.", `vadesiz: ${await text(`${TOP} [data-wa-api-undated]`)}`);
  const kutular = await page.$$eval(`${TOP} [data-wa-api-manual]`, nodes => nodes.map(n => n.dataset.waApiManual).sort());
  ok(JSON.stringify(kutular) === JSON.stringify([c.supheli, c.sozlu, c.ikisi, c.belirsiz, c.belirsiz2].map(x => x.id).sort()), `kutu yalnız etiketli 5 satırda (${kutular.length})`);
  ok(/Şüpheli Alacağı Var\s*Ayrıca: Ödeme Sözü Var/.test(await satir(c.ikisi)), `iki etiket satırda yazılı: ${await satir(c.ikisi)}`);
  await shot("01-onizleme");
});

await step("E2 Yine de Ekle: tıklama, klavye, geri alma, kaydırma", async () => {
  if (await page.isEnabled(`${TOP} [data-wa-api-ack]`)) {
    await page.click(`${TOP} [data-wa-api-ack]`);
    await waitPreview();
  }
  await page.click(kutu(c.sozlu));
  await waitPreview();
  ok((await count("sendable")) === 23 && (await page.isChecked(kutu(c.sozlu))), "Sözlü eklendi: Gönderilecek 23, kutu işaretli kalır");
  ok(/Gönderilecek.*Ödeme Sözü Var.*Yine de Ekle/.test(await satir(c.sozlu)), `satır: ${await satir(c.sozlu)}`);
  await page.click(kutu(c.sozlu));
  await waitPreview();
  ok((await count("sendable")) === 22 && !(await page.isChecked(kutu(c.sozlu))), "geri alındı: 22");
  await page.focus(kutu(c.sozlu));
  await page.keyboard.press("Space");
  await waitPreview();
  ok((await count("sendable")) === 23 && (await page.evaluate(id => document.activeElement?.dataset.waApiManual === id, c.sozlu.id)), "klavyeyle (Boşluk) eklendi, odak kutuda kaldı");
  const kutuYeri = await page.$eval(`${TOP} [data-wa-api-people]`, n => {
    n.scrollTop = n.scrollHeight;
    return [n.scrollTop, n.scrollHeight > n.clientHeight + 20];
  });
  ok(kutuYeri[1], "ön koşul: liste kaydırılabilir");
  await page.$eval(kutu(c.ikisi), n => n.scrollIntoView({ block: "center" }));
  const once = await page.$eval(`${TOP} [data-wa-api-people]`, n => n.scrollTop);
  await page.click(kutu(c.ikisi));
  await waitPreview();
  const sonra = await page.$eval(`${TOP} [data-wa-api-people]`, n => n.scrollTop);
  ok(once > 300 && Math.abs(once - sonra) <= 60 && (await count("sendable")) === 24, `iki etiketli kişi tek işaretle eklendi: 24; kaydırma korundu (${once} → ${sonra})`);
  await page.click(kutu(c.supheli));
  await waitPreview();
  ok((await count("sendable")) === 25, "Şüpheli eklendi: 25");
  await page.click(kutu(c.belirsiz));
  await waitPreview();
  ok(/Sonucu Belirsiz/.test(await satir(c.belirsiz)) && (await count("sendable")) === 25, `Yine de Ekle Sonucu Belirsiz'i aşmaz: ${await satir(c.belirsiz)}`);
  await page.click(kutu(c.belirsiz));
  await waitPreview();
  const bicem = await page.$eval(kutu(c.sozlu), n => {
    const a = getComputedStyle(n.closest("label"));
    const b = getComputedStyle(n.closest("td"));
    return [a.fontFamily === b.fontFamily, getComputedStyle(n.closest("tr")).opacity];
  });
  ok(bicem[0] && bicem[1] === "1", `kutunun yazı ailesi satırla aynı, satır soluk değil (${bicem.join(", ")})`);
  await shot("02-yine-de-ekle");
});

let batchId = "";
await step("E3 Gönder: gidenlerin tutarı, elenen elenir", async () => {
  await page.click(`${TOP} [data-wa-api-send]`);
  const soru = await answer("Gönderim Başlasın mı?", "yes");
  ok(/25 kişiye WhatsApp ile ödeme hatırlatması/.test(soru), "soru 25 kişi der");
  await page.waitForSelector(`${TOP} [data-wa-batch]`);
  batchId = await page.getAttribute(`${TOP} [data-wa-batch]`, "data-wa-batch");
  await ctx.drain();
  await page.waitForFunction(sel => Number(document.querySelector(`${sel} [data-wa-count="accepted"] b`)?.textContent || 0) === 25, TOP);
  ok(son(c.olagan) === "1.000,00 TL" && son(c.vadesiz) === "250,00 TL" && son(c.supheli) === "600,00 TL" && son(c.sozlu) === "700,00 TL" && son(c.ikisi) === "450,00 TL", `tutarlar: ${[c.olagan, c.vadesiz, c.supheli, c.sozlu, c.ikisi].map(son).join(" · ")}`);
  ok(!oh.giden(c.tedarikci).length && !oh.giden(c.borcsuz).length && oh.giden(c.belirsiz).length === 1, "tedarikçiye, borçsuza ve belirsize yeni ileti yok");
  const kart = await oh.kart(c.supheli);
  ok(kart.totals.overdueDebt === 600 && kart.totals.overdueSince === "2026-09-05", `cari kartıyla aynı: ${kart.totals.overdueDebt} / ${kart.totals.overdueSince}`);
  ok(!/elle|\[object/.test(await text(`${TOP} .hof-wa-api-jobs`)), "iz ekrana sızmaz");
  await shot("03-gonderim");
});

const belirsizAc = async who => {
  await page.click(`${TOP} [data-wa-api-list]`);
  const id = ctx.store.get("SELECT batch_id AS b FROM wa_jobs WHERE account_id = ? AND state = 'uncertain'", who.id).b;
  await page.click(`${TOP} [data-wa-api-open="${id}"]`);
  await page.waitForSelector(`${TOP} [data-wa-batch="${id}"] [data-wa-api-anyway]`);
};
await step("E4 Yine de Gönder penceresi: etiket ve güncel tutar", async () => {
  await belirsizAc(c.belirsiz);
  const once = ctx.messages().length;
  const isler = () => ctx.store.get("SELECT COUNT(*) AS n FROM wa_jobs WHERE account_id = ?", c.belirsiz.id).n;
  const is0 = isler();
  await page.click(`${TOP} [data-wa-api-anyway]`);
  const soru = await answer("Yine de Gönderilsin mi?", "no");
  ok(/kişiye iki kez gidebilir/.test(soru) && /"Şüpheli Alacağı Var" işareti var/.test(soru) && /Gidecek güncel tutar: ₺600,00 \(en eski vade 20\.09\.2026\)/.test(soru), `pencere: ${soru}`);
  await ctx.drain();
  ok(ctx.messages().length === once && isler() === is0, "Vazgeç: iş ve ileti yok");
  await page.click(`${TOP} [data-wa-api-anyway]`);
  await answer("Yine de Gönderilsin mi?", "yes");
  await page.waitForFunction(sel => document.querySelector(`${sel} [data-wa-job-state="pending"]`), TOP);
  await ctx.drain();
  await page.waitForFunction(sel => document.querySelector(`${sel} [data-wa-job-state="accepted"]`), TOP);
  ok(JSON.stringify(oh.giden(c.belirsiz).map(row => row[1])) === JSON.stringify(["900,00 TL", "600,00 TL"]), `ilk 900, Yine de Gönder 600: ${oh.giden(c.belirsiz).map(row => row[1]).join(" → ")}`);
  await shot("04-yine-de-gonder");
});

await step("E5 şüphesiz gecikmişi yok: pencerede yazılır, gönderimde Atlandı", async () => {
  await belirsizAc(c.belirsiz2);
  await page.click(`${TOP} [data-wa-api-anyway]`);
  const soru = await answer("Yine de Gönderilsin mi?", "yes");
  ok(/Gecikmiş Borç Yok: şu an hatırlatılacak gecikmiş borcu görünmüyor/.test(soru), `pencere: ${soru}`);
  await page.waitForFunction(sel => document.querySelector(`${sel} [data-wa-job-state="pending"]`), TOP);
  await ctx.drain();
  await page.waitForFunction(sel => document.querySelector(`${sel} [data-wa-job-state="skipped"]`), TOP);
  ok(/Gecikmiş Borç Yok/.test(await text(`${TOP} [data-wa-job-state="skipped"]`)) && oh.giden(c.belirsiz2).length === 1, `satır: ${await text(`${TOP} [data-wa-job-state="skipped"]`)}`);
  await shot("05-atlandi");
});

await step("E6 yalnız etiketliler seçili (ertesi gün): Gönder pasif, neden yolu söyler; E7 390 px", async () => {
  ctx.clock.advance(86_400_000);
  await openWhatsapp({ ara: "Etiketli", enAz: 3 });
  await reminder();
  ok((await count("sendable")) === 0 && (await page.isDisabled(`${TOP} [data-wa-api-send]`)), "Gönderilecek 0, Gönder pasif");
  ok(/"Yine de Ekle" kutusuyla ekleyebilirsiniz/.test(await text(`${TOP} [data-wa-api-why]`)), `neden: ${await text(`${TOP} [data-wa-api-why]`)}`);
  ok((await page.$(`${TOP} [data-wa-api-added]`)) === null, "yeni kapsam bilgisi ilk gönderimden sonra yok");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(300);
  await page.$eval(kutu(c.ikisi), n => n.scrollIntoView({ block: "center" }));
  await shot("06-dar-onizleme");
  await page.click(kutu(c.ikisi));
  await waitPreview();
  ok((await count("sendable")) === 1, "dar ekranda kutu basılır");
  const tasma = await page.evaluate(sel => {
    const box = document.querySelector(`${sel} .hof-modal`);
    return [document.documentElement.scrollWidth - window.innerWidth, box.scrollWidth - box.clientWidth];
  }, TOP);
  ok(tasma.every(n => n <= 1), `yatay taşma yok (${tasma.join(", ")})`);
  await page.$eval(kutu(c.ikisi), n => n.scrollIntoView({ block: "center" }));
  await shot("07-dar-eklendi");
  await page.setViewportSize({ width: 1440, height: 1000 });
});

await step("E8 WhatsApp Mesajı (elle): hazır metin 'Gecikmiş Borç', '{Vadesi Geçen}' kalem sayısı ve tutarla", async () => {
  await openWhatsapp({ ara: "Etiketli", enAz: 3, act: "waMessage" });
  await waitPreview(); // bağlantı hazır → pencere Otomatik Gönder'le (Ödeme Hatırlatma) açılır
  ok(await page.isChecked(`${TOP} [data-wa-api-kind][value="reminder"]`), "WhatsApp Mesaj → Otomatik Gönder'de Ödeme Hatırlatma seçili");
  await page.click(`${TOP} [data-wa-path="manual"]`);
  await page.waitForSelector(`${TOP} [data-template]`);
  await page.selectOption(`${TOP} [data-template]`, { label: "Gecikmiş Borç" });
  await page.click(`${TOP} tr[data-preview="${c.ikisi.id}"] td:nth-child(2)`);
  await page.waitForFunction(sel => /Etiketli Şüpheli ve Sözlü/.test(document.querySelector(`${sel} .hof-wa-bubble`)?.textContent || ""), TOP);
  const metin = await text(`${TOP} .hof-wa-bubble`);
  ok(/1 kalem \(₺450,00\) vadesi geçmiş ödemeniz/.test(metin), `metin: ${metin}`);
  await shot("08-elle-metin");
});

ok(pageErrors.length === 0, `sayfa hatası yok (${pageErrors.join(" | ")})`);
await browser.close();
await ctx.close();
console.log(`\n${passed} geçti, ${failed} kaldı`);
process.exit(failed ? 1 : 0);
