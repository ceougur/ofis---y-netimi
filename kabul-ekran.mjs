// KABUL — go · EKRAN: ödeme formu (kutu, bilgi satırları, varsayılan), Alacak Yaz formu (Neden, Değersiz sorusu), cari kartı satırları, Vade Takip (süzgeç, toplu pencere), zil, çek formu, telefon.
// Gerçek Chromium, sahte saat 05.11.2026; tutarlar tuş tuş yazılır; öğe GÖRÜNEN ADIYLA bulunur; sonuç ekrandan VE API'den okunur. Ekran görüntüleri ./tmp/ekran. Beklenenler kararlardan, ELLE.
import { mkdirSync } from "node:fs";
import { cizelge, islem, kok, kurus, tl } from "./kabul-ortak.mjs";
import { createRequire } from "node:module";
import path from "node:path";

// Yeni davranış; listede olmayan hücre DEĞİŞMEZ.
const BUGUN_TUTMAZ = "F1 F2 F3 F4 F5 F6 F7 F8 F9 F10 F11 F12 C1 C2 C3 C4 A1 A2 A3 A4 V1 V2 V3 V4 Z1 M1".split(" ");
const { chromium } = createRequire(path.join(process.env.KOK, "package.json"))("playwright");
const { ADMIN_PASSWORD, installPageClock } = await kok("test/helpers.mjs");
const { boot } = await kok("test/banka-210-ortak.mjs");
const dokunmadan = await kok("test/e2e/dokunmadan-ortak.mjs");
const { hucre: say, bitir } = cizelge(BUGUN_TUTMAZ);
const s = await boot({ now: { time: "2026-11-05T10:00:00+03:00", fixed: true } });
const p = islem(s.api, s.store);
await p.ok("kasa açılışı", p.api.post(p.w("cash/opening"), { amount: "500000", date: "2026-01-01" }));
await p.api.post(p.w("bank/setup/dismiss"), {});
mkdirSync("tmp/ekran", { recursive: true });

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: "tr-TR" });
const page = await context.newPage();
page.setDefaultTimeout(20000);
await installPageClock(page, s.server.clock);
await page.goto(`${s.server.base}/`);
await page.fill("#hof-auth input[name=username]", "admin");
await page.fill("#hof-auth input[name=password]", ADMIN_PASSWORD);
await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]);
await page.waitForSelector("#hof-sidecard", { timeout: 60000 });
await page.waitForFunction(() => Boolean(window.HOF?.accounts?.open && window.HOF?.overview?.openReports && window.HOF?.dues));
await page.evaluate(() => {
  localStorage.setItem(`hof-notices-off:${window.HOF.user.id}`, "1");
  document.head.appendChild(Object.assign(document.createElement("style"), { textContent: "#hof-license-bar,.hof-license-notice,#hof-notices{display:none!important}" }));
});
page.setDefaultTimeout(4000);

const MODAL = ".hof-modal-backdrop.is-visible";
const ust = () => page.locator(`${MODAL}:nth-last-child(1 of ${MODAL})`);
const KUTU = "Gider Ödemesi (Karşılığını da Yaz)";
const HEP = "Bu caride hep işaretli gelsin";
const duz = metin => String(metin || "").replace(/₺\s?([\d.,]+)/g, "$1 TL").replace(/\s+/g, " ").trim();
const ustMetin = async () => duz(await ust().innerText());
const kapat = async () => {
  for (let i = 0; i < 6 && (await page.locator(MODAL).count()); i += 1) {
    await page.keyboard.press("Escape");
    await page.waitForTimeout(200);
    const birak = ust().getByRole("button", { name: /^(Kapat ve Sil|Vazgeç, Kapat|Kaydetmeden Kapat|Evet)$/ });
    if (await birak.count()) await birak.first().click().catch(() => null);
  }
};
const hucre = (no, ad, beklenen, fn) =>
  say(no, ad, beklenen, async () => {
    try {
      return await fn();
    } finally {
      await page.screenshot({ path: `tmp/ekran/${no}.png` }).catch(() => null);
      await kapat();
    }
  });
/** Cari kartını açar ve görünen adlı düğmeye basar (− Ödeme, Alacak Yaz, + Tahsilat). */
const kart = async C => {
  await page.evaluate(id => window.HOF.accounts.open(id), C);
  await ust().getByRole("button", { name: "Alacak Yaz", exact: true }).waitFor();
};
const form = async (C, ad) => {
  await kart(C);
  await ust().getByRole("button", { name: ad, exact: true }).click();
  await ust().getByLabel(/^Tutar/).waitFor();
};
const gorunur = async yer => (await yer.count()) > 0 && (await yer.first().isVisible());
const kutu = () => ust().getByLabel(KUTU);
const tutarYaz = async metin => {
  const alan = ust().getByLabel(/^Tutar/);
  await alan.click();
  await page.keyboard.press("Control+A");
  await page.keyboard.type(metin, { delay: 40 });
  await page.keyboard.press("Tab");
};
const tarihYaz = async iso => {
  await ust().getByLabel("Tarih", { exact: true }).fill(iso);
  await page.keyboard.press("Tab");
};
const isaretle = async (tur = "Kira") => {
  await kutu().click();
  if (tur) await ust().getByLabel("Gider Türü").selectOption({ label: tur });
};
/** Formu gönderir; pencere kapanana ya da soru / hata çıkana kadar bekler. */
const gonder = async ad => {
  const once = await page.locator(MODAL).count();
  await ust().getByRole("button", { name: ad, exact: true }).click();
  await page.waitForFunction(([sel, n]) => document.querySelectorAll(sel).length !== n || [...document.querySelectorAll(`${sel} .hof-form-error`)].some(e => e.textContent.trim()), [MODAL, once]);
  await page.waitForTimeout(250);
};
/** Beklenen metin pencerede görünürse "var" (en çok 2,5 sn). */
const bekle = async kalip => ust().getByText(kalip).first().waitFor({ state: "visible", timeout: 2500 }).then(() => "var").catch(() => "yok");
const satirlar = async () => (await ust().locator("table").last().locator("tbody tr").allInnerTexts()).map(duz);
const duzelt = async (C, id) => {
  await kart(C);
  await ust().locator("tr", { has: page.locator(`[data-edit-entry="${id}"]`) }).getByRole("button", { name: "Düzelt" }).click();
  await ust().getByLabel(/^Tutar/).waitFor();
};
const KIRA = async (ad, tip = "other") => p.cari(ad, tip);

// ---------- F. Ödeme formu ----------
await hucre("F1", "9.000 kira, kutu işaretli, tuş tuş", "bakiye 0 · karşılık 9.000 (16.10) · ekranda Gider Karşılığı · Kira var", async () => {
  const C = await KIRA("Ahmet Yılmaz");
  await form(C, "− Ödeme");
  await tutarYaz("9000");
  await tarihYaz("2026-10-16");
  if (await gorunur(kutu())) await isaretle();
  await gonder("Ödeme");
  return `${await p.ozet(C)} · ekranda Gider Karşılığı · Kira ${await bekle("Gider Karşılığı · Kira")}`;
});
await hucre("F2", "borç 3.000, ödeme 12.000: bilgi satırı ve sonuç", "satır var · bakiye 0 · karşılık 9.000 (16.10)", async () => {
  const C = await KIRA("Bölme Ekranı", "supplier");
  await p.alacak(C, 3000, "2026-10-01");
  await form(C, "− Ödeme");
  await tarihYaz("2026-10-16");
  await tutarYaz("12000");
  if (await gorunur(kutu())) await isaretle();
  const satir = await bekle(/Bu caride açık borcunuz (₺3\.000,00|3\.000,00 TL); ödemenin (₺9\.000,00|9\.000,00 TL)\S* gider karşılığı yazılır\./);
  await gonder("Ödeme");
  return `satır ${satir} · ${await p.ozet(C)}`;
});
await hucre("F3", "bilgi satırı ödemenin TARİHİNE bakar (borç 3.000, 20.10 tarihli; tutar 12.000)", "16.10: 3.000 yok ‖ 25.10: 3.000 var", async () => {
  const C = await KIRA("Tarihli Satır");
  await p.alacak(C, 3000, "2026-10-20");
  await form(C, "− Ödeme");
  await tutarYaz("12000");
  if (!(await gorunur(kutu()))) return "kutu yok";
  await isaretle();
  const kalip = /açık borcunuz (₺3\.000,00|3\.000,00 TL)/;
  await tarihYaz("2026-10-25");
  const sonra = await bekle(kalip);
  await tarihYaz("2026-10-16");
  const once = await ust().getByText(kalip).first().waitFor({ state: "hidden", timeout: 2500 }).then(() => "yok").catch(() => "var");
  return `16.10: 3.000 ${once} ‖ 25.10: 3.000 ${sonra}`;
});
await hucre("F4", "işaretsiz ve açık borç yok: bilgi satırı (pencere değil)", "satır var · pencere 2", async () => {
  await form(await KIRA("Borçsuz Satır"), "− Ödeme");
  await tutarYaz("100");
  return `satır ${await bekle("Bu ödeme açık bir borcu kapatmıyor. Gider ise kutuyu işaretleyin; işaretlemezseniz cari size borçlu (verilen avans) yazılır.")} · pencere ${await page.locator(MODAL).count()}`;
});
await hucre("F5", "Düzelt'te kutu: ödemenin bugünkü avansı (1.000), ödeme gününün boşluğu (5.000) değil", "satır var · bakiye 0 · karşılık 1.000 (16.10)", async () => {
  const C = await KIRA("Sonradan Kutu");
  await p.ode(C, 5000, "2026-10-16");
  await p.alacak(C, 4000, "2026-10-25");
  await duzelt(C, (await p.odeme(C)).id);
  if (!(await gorunur(kutu()))) return `kutu yok · ${await p.ozet(C)}`;
  await isaretle();
  const satir = await bekle(/Ödemenin (₺1\.000,00|1\.000,00 TL)\S* gider karşılığı yazılır\./);
  await gonder("Kaydet");
  return `satır ${satir} · ${await p.ozet(C)}`;
});
await hucre("F6", "'hep işaretli': sonraki formda hazır; TEK ödemenin kutusu kaldırılınca seçim değişmez (işleyiş süzgeci İS-1)", "işaretli Kira → işaretli · bakiye 100", async () => {
  const C = await KIRA("Varsayılan Ekranı");
  await form(C, "− Ödeme");
  if (!(await gorunur(kutu()))) return "kutu yok";
  await tutarYaz("9000");
  await isaretle();
  await ust().getByLabel(HEP).check();
  await gonder("Ödeme");
  await kapat();
  await form(C, "− Ödeme");
  const ilk = `${(await kutu().isChecked()) ? "işaretli" : "işaretsiz"} ${await ust().getByLabel("Gider Türü").evaluate(el => el.selectedOptions[0]?.textContent.trim())}`;
  await kutu().click();
  await tutarYaz("100");
  await gonder("Ödeme");
  await kapat();
  await form(C, "− Ödeme");
  return `${ilk} → ${(await kutu().isChecked()) ? "işaretli" : "işaretsiz"} · bakiye ${await p.bakiye(C)}`;
});
await hucre("F7", "Çek / Senet seçilince kutu gizlenir; Nakit'e dönünce gelir", "var → yok → var", async () => {
  await form(await KIRA("Yol Değişir"), "− Ödeme");
  const oku = async () => ((await gorunur(kutu())) ? "var" : "yok");
  const yol = async ad => {
    await ust().getByLabel(/^Ödeme Yolu/).selectOption({ label: ad });
    await page.waitForTimeout(150);
  };
  const ilk = await oku();
  await yol("Çek / Senet (verilir)");
  const cek = await oku();
  await yol("Nakit");
  return `${ilk} → ${cek} → ${await oku()}`;
});
await hucre("F8", "işaretliyken fatura seçilir: kutu gizli, istek gider alanı taşımaz, kayıt geçer", "kutu gizli · gider alanı yok · bakiye 0 · fatura kalan 0", async () => {
  const C = await KIRA("Fatura Seçilir", "supplier");
  const f = await p.alis(C, 4000, "2026-10-10");
  await form(C, "− Ödeme");
  // 24.12.2026 (D BM-255-GO-GOZ-EKRAN; kullanıcı 28.11): borcu aşmayan tutarda kutu yoktur → kutu 4.500'de işaretlenir, tutar fatura seçildikten sonra 4.000 yapılır.
  await tutarYaz("4500");
  if (!(await gorunur(kutu()))) return "kutu yok";
  await isaretle();
  await ust().getByLabel(/^Kapatılacak Fatura/).selectOption({ index: 1 });
  await tutarYaz("4000");
  await page.waitForTimeout(150);
  const gizli = (await gorunur(kutu())) ? "görünür" : "gizli";
  const [istek] = await Promise.all([page.waitForRequest(r => r.method() === "POST" && /\/entries(\?|$)/.test(r.url())), gonder("Ödeme")]);
  const alan = ["expense", "expenseCode", "expenseDefault"].filter(ad => ad in (istek.postDataJSON() || {}));
  return `kutu ${gizli} · gider alanı ${alan.join() || "yok"} · bakiye ${await p.bakiye(C)} · fatura kalan ${await p.faturaKalan(f)}`;
});
await hucre("F12", "kutu yalnız tutar borcu aşınca görünür (borç 4.000)", "4000 yok ‖ 4000,01 var ‖ 3999 yok · bakiye -1 · tek satır", async () => {
  const C = await KIRA("Borç Kadar", "supplier");
  await p.alacak(C, 4000, "2026-10-10");
  await form(C, "− Ödeme");
  const oku = async tutar => { await tutarYaz(tutar); await page.waitForTimeout(250); return `${tutar} ${(await gorunur(kutu())) ? "var" : "yok"}`; };
  const uc = [await oku("4000"), await oku("4000,01"), await oku("3999")];
  await gonder("Ödeme");
  const k = await p.kart(C);
  return `${uc.join(" ‖ ")} · bakiye ${await p.bakiye(C)} · ${k.entries.filter(e => e.kind === "credit" && e.source === "expense").length ? "karşılık VAR" : "tek satır"}`;
});
/** Pencereyi açıp dokunmadan Kaydet: veri tabanında değişen "tablo.sütun" listesi. */
const dokunma = async (C, id) => {
  await duzelt(C, id);
  await page.waitForTimeout(400);
  const once = dokunmadan.oku(s.store);
  await gonder("Kaydet");
  return dokunmadan.fark(once, dokunmadan.oku(s.store)).map(f => `${f.tablo}.${f.sutun || "satır"}`).join() || "yok";
};
await hucre("F9", "DOKUNMADAN KAYDET: carinin varsayılanı Yakıt, ödemenin türü Kira", "fark yok · tür Kira · varsayılan fuel · bakiye 0", async () => {
  // Formu carinin varsayılanıyla dolduran: tür Yakıt. Varsayılanı her zaman gönderen: varsayılan rent.
  const C = await KIRA("Dokunmadan Kira");
  await p.gider(C, 9000, "2026-10-16", "rent");
  const id = (await p.odeme(C)).id;
  await p.gider(C, 50, "2026-10-17", "fuel", { expenseDefault: true });
  const f = await dokunma(C, id);
  const k = await p.kart(C);
  return `fark ${f} · tür ${k.entries.find(e => e.id === id)?.expense?.label || "yok"} · varsayılan ${k.expenseDefault || "yok"} · bakiye ${tl(kurus(k.totals.balance))}`;
});
await hucre("F10", "DOKUNMADAN KAYDET: varsayılanı işaretli caride eski İŞARETSİZ ödeme", "fark yok · bakiye 9.000 · varsayılan rent", async () => {
  const C = await KIRA("Dokunmadan İşaretsiz");
  await p.ode(C, 9000, "2026-10-10");
  const id = (await p.odeme(C)).id;
  await p.gider(C, 50, "2026-10-17", "rent", { expenseDefault: true });
  const f = await dokunma(C, id);
  const k = await p.kart(C);
  return `fark ${f} · bakiye ${tl(kurus(k.totals.balance))} · varsayılan ${k.expenseDefault || "yok"}`;
});
await hucre("F11", "Müşteri carisinde: kutu yok, cümle var", "kutu yok · cümle var", async () => {
  await form(await KIRA("Ödeme Müşterisi", "customer"), "− Ödeme");
  return `kutu ${(await gorunur(kutu())) ? "var" : "yok"} · cümle ${await bekle("Müşteriye ödeme iade ya da avans olarak yazılır.")}`;
});
await hucre("X1", "DEĞİŞMEZ: işaretsiz ödeme ekrandan", "bakiye 9.000 · karşılık yok · kalem cari 9.000 (16.10)", async () => {
  const C = await KIRA("İşaretsiz Ekran");
  await form(C, "− Ödeme");
  await tutarYaz("9000");
  await tarihYaz("2026-10-16");
  await gonder("Ödeme");
  return `${await p.ozet(C)} · kalem ${await p.kalemler(C)}`;
});
await hucre("X2", "DEĞİŞMEZ: işaretsiz ödeme dokunmadan kaydedilir; + Tahsilat formunda kutu yok", "fark yok · bakiye 9.000 · tahsilatta kutu yok", async () => {
  const C = await KIRA("Dokunmadan Olağan");
  await p.ode(C, 9000, "2026-10-16");
  const f = await dokunma(C, (await p.odeme(C)).id);
  await kapat();
  await form(C, "+ Tahsilat");
  return `fark ${f} · bakiye ${await p.bakiye(C)} · tahsilatta kutu ${(await gorunur(kutu())) ? "var" : "yok"}`;
});

// ---------- C. Cari kartı ve çek formu ----------
await hucre("C1", "karşılık satırı: Düzelt / Sil yok, 'Ödemeyi Aç' ödemenin penceresini açar", "Düzelt 0 Sil 0 · Ödemeyi Düzelt · tutar 9.000", async () => {
  const C = await KIRA("Karşılık Satırı");
  await p.gider(C, 9000, "2026-10-16");
  await kart(C);
  const tr = ust().locator("tr", { hasText: "Gider Karşılığı · Kira" });
  if (!(await tr.count())) return "karşılık satırı yok";
  const [d, sil] = [await tr.getByRole("button", { name: "Düzelt" }).count(), await tr.getByRole("button", { name: "Sil" }).count()];
  await tr.getByRole("button", { name: "Ödemeyi Aç" }).click();
  await ust().getByLabel(/^Tutar/).waitFor();
  const baslik = (await ustMetin()).includes("Ödemeyi Düzelt") ? "Ödemeyi Düzelt" : "başka pencere";
  return `Düzelt ${d} Sil ${sil} · ${baslik} · tutar ${(await ust().getByLabel(/^Tutar/).inputValue()).replace(/,00$/, "")}`;
});
const yazPenceresi = async C => {
  await kart(C);
  const dugme = ust().getByRole("button", { name: "Karşılığını Yaz", exact: true });
  if (!(await dugme.count())) return false;
  await dugme.first().click();
  await page.waitForFunction(sel => document.querySelectorAll(sel).length >= 2, MODAL);
  await page.waitForTimeout(400);
  return true;
};
await hucre("C2", "ödeme satırında Karşılığını Yaz: kalan 7.000, Kira", "pencerede 7.000,00 · bakiye 0 · karşılık 7.000 (16.10)", async () => {
  const C = await KIRA("Tek Kalem");
  await p.ode(C, 9000, "2026-10-16");
  await p.alacak(C, 2000, "2026-10-20");
  if (!(await yazPenceresi(C))) return "düğme yok";
  const kalan = /7\.000,00/.test(await ustMetin()) ? "7.000,00" : "başka";
  await ust().locator("select").filter({ has: page.locator("option", { hasText: "Kira" }) }).first().selectOption({ label: "Kira" });
  await gonder("Karşılığını Yaz");
  return `pencerede ${kalan} · ${await p.ozet(C)}`;
});
await hucre("C3", "gider ödemesi silinirken onay karşılığı söyler; ikisi birlikte gider", "cümle var · bakiye 0 · 0 hareket", async () => {
  const C = await KIRA("Silinen Çift");
  await p.gider(C, 9000, "2026-10-16");
  const id = (await p.odeme(C)).id;
  await kart(C);
  await ust().locator("tr", { has: page.locator(`[data-delete-entry="${id}"]`) }).getByRole("button", { name: "Sil" }).click();
  const cumle = await bekle(/Gider karşılığı da birlikte silinir\./);
  await ust().getByRole("button", { name: /^(Sil|Evet, Sil|Hareketi Sil)$/ }).first().click();
  await page.waitForTimeout(800);
  return `cümle ${cumle} · bakiye ${await p.bakiye(C)} · ${(await p.kart(C)).entries.length} hareket`;
});
await hucre("C4", "Çek / Senet verirken yönlendirme cümlesi", "cümle var", async () => {
  const C = await KIRA("Çek Cümlesi");
  await form(C, "− Ödeme");
  await tutarYaz("9000");
  await ust().getByLabel(/^Ödeme Yolu/).selectOption({ label: "Çek / Senet (verilir)" });
  await ust().locator('button[type="submit"]').click();
  await page.waitForTimeout(900);
  return `cümle ${await bekle(/Çekle gider ödemesinde önce Alacak Yaz ile borcu girin, sonra çeki verin\./)}`;
});

// ---------- A. Alacak Yaz formu ----------
await hucre("A1", "Müşteride Neden: varsayılan Diğer; İndirim / İskonto seçilir; dokunmadan kaydedilince kalır", "Diğer · neden discount · fark yok · neden discount", async () => {
  const C = await KIRA("Neden Müşterisi", "customer");
  await form(C, "Alacak Yaz");
  const neden = ust().getByLabel(/^Neden/);
  if (!(await gorunur(neden))) return "Neden yok";
  const ilk = await neden.evaluate(el => el.selectedOptions[0].textContent.trim());
  await tutarYaz("1750");
  await neden.selectOption({ label: "İndirim / İskonto" });
  await gonder("Alacak Yaz");
  await kapat();
  const oku = async () => (await p.kart(C)).entries.find(e => e.kind === "credit");
  const kayit = await oku();
  const f = await dokunma(C, kayit.id);
  return `${ilk} · neden ${kayit.glReason || "boş"} · fark ${f} · neden ${(await oku()).glReason || "boş"}`;
});
await hucre("A2", "yardım cümlesi (Alacak Yaz ve Borç Yaz)", "var / var", async () => {
  const C = await KIRA("Yardım Cümlesi", "supplier");
  const kalip = /Faturalı alım ve satışı Fatura'dan girin; Alacak Yaz \/ Borç Yaz faturasız düzeltme içindir \(KDV ayrılmaz\)\./;
  await form(C, "Alacak Yaz");
  const a = await bekle(kalip);
  await kapat();
  await form(C, "Borç Yaz");
  return `${a} / ${await bekle(kalip)}`;
});
const degersizli = async ad => {
  const C = await p.cari(ad, "customer");
  await p.satis(C, 1000, "2026-09-01");
  await p.ok("şüpheli", p.api.post(p.w(`accounts/${C}/doubtful`), { amount: "1000", date: "2026-09-10", reason: "other" }));
  const { records } = await p.ok("kayıtlar", p.api.get(p.w(`accounts/${C}/doubtful`)));
  await p.ok("değersiz", p.api.post(p.w(`accounts/${C}/doubtful/${records[0].id}/write-off`), { amount: "1000", date: "2026-09-20" }));
  await p.borc(C, 200, "2026-10-01");
  return C;
};
const alacakYaz = async C => {
  await form(C, "Alacak Yaz");
  await tutarYaz("500");
  await gonder("Alacak Yaz");
};
await hucre("A3", "Değersiz'li caride Alacak Yaz 500: soru 300 TL der; Vazgeç hiçbir şey yazmaz, form açık kalır", "soru var · bakiye 200 · tutar 500", async () => {
  const C = await degersizli("Değersiz Vazgeç");
  await alacakYaz(C);
  const soru = await bekle(/Bu caride Değersiz Alacak var; bu kayıt cariyi 300 TL alacaklı yapacak\./);
  if (soru === "yok") return `soru yok · bakiye ${await p.bakiye(C)}`;
  await ust().getByRole("button", { name: "Vazgeç", exact: true }).click();
  await page.waitForTimeout(400);
  return `soru var · bakiye ${await p.bakiye(C)} · tutar ${(await ust().getByLabel(/^Tutar/).inputValue()).replace(/,00$/, "")}`;
});
await hucre("A4", "aynı soru, Yine de Kaydet (çift tıklama): bir kez yazılır", "soru var · bakiye -300 · Alacak Yaz 1", async () => {
  // İki kez yazan: −800.
  const C = await degersizli("Değersiz Onay");
  await alacakYaz(C);
  const dugme = ust().getByRole("button", { name: "Yine de Kaydet", exact: true });
  const soru = (await dugme.count()) ? "var" : "yok";
  if (soru === "var") await dugme.dblclick().catch(() => null);
  await page.waitForTimeout(900);
  return `soru ${soru} · bakiye ${await p.bakiye(C)} · Alacak Yaz ${(await p.kart(C)).entries.filter(e => e.kind === "credit" && !e.source).length}`;
});
await hucre("X3", "DEĞİŞMEZ: Tedarikçide Neden yok, Alacak Yaz 640 sorusuz kaydedilir", "Neden yok · bakiye -640", async () => {
  const C = await KIRA("Tedarikçi Alacağı", "supplier");
  await form(C, "Alacak Yaz");
  const n = (await gorunur(ust().getByLabel("Neden", { exact: true }))) ? "var" : "yok";
  await tutarYaz("640");
  await gonder("Alacak Yaz");
  return `Neden ${n} · bakiye ${await p.bakiye(C)}`;
});

// ---------- V / Z. Vade Takip ve zil (kendi verisi: 31.10 kilidi; adlar "Toplu …") ----------
const T = { eski: await KIRA("Toplu Eski"), yeni: await KIRA("Toplu Yeni"), cek: await KIRA("Toplu Çek", "supplier"), musteri: await KIRA("Toplu Müşteri", "customer") };
await p.ode(T.eski, 4000, "2026-10-10");
await p.ode(T.yeni, 2500, "2026-11-05");
await p.cek(T.cek, 1500, "2026-11-05");
await p.ode(T.musteri, 700, "2026-11-05");
await p.kilit("2026-10-31");
const vadeTakip = async () => {
  await page.evaluate(() => window.HOF.overview.openReports());
  const sekme = ust().getByRole("tab", { name: /^Vade Takip/ });
  await sekme.click();
  await ust().getByLabel("Yön").waitFor();
  await ust().locator("tr[data-due-row]").first().waitFor();
  await ust().getByLabel("Kişi ara").fill("Toplu");
  await page.keyboard.press("Enter");
  await page.waitForFunction(sel => {
    const adlar = [...document.querySelectorAll(`${sel} tr[data-due-row]`)].map(tr => tr.textContent);
    return adlar.length > 0 && adlar.every(metin => metin.includes("Toplu"));
  }, `${MODAL}:nth-last-child(1 of ${MODAL})`);
};
await hucre("V1", "satırların etiketi: üç avans yeni adla, Müşteri eski adla", "avans 3 · eski ad 1", async () => {
  await vadeTakip();
  const metin = (await satirlar()).filter(x => /Toplu/.test(x));
  return `avans ${metin.filter(x => x.includes("Verilen Avans (Karşılığı Girilmedi)")).length} · eski ad ${metin.filter(x => x.includes("Tahsil Edilecek Borç")).length}`;
});
await hucre("V2", "Verilen Avanslar süzgeci: 4.000 + 2.500 + 1.500; PDF ve Excel düğmesi aynı süzgeçle", "3 satır · 8.000 · Müşteri yok · çıktı 2", async () => {
  await vadeTakip();
  const yon = ust().getByLabel("Yön");
  if (!(await yon.locator("option", { hasText: "Verilen Avanslar" }).count())) return "seçenek yok";
  if (process.env.YAVAS) await page.route(/direction=avans/, async r => { await new Promise(x => setTimeout(x, Number(process.env.YAVAS))); await r.continue(); });
  await yon.selectOption({ label: "Verilen Avanslar" });
  if (process.env.ESKI_BEKLEME) await ust().locator("tr", { hasText: "Toplu Müşteri" }).waitFor({ state: "detached" });
  // Liste yenilenirken satırlar bir an boşalır: "Müşteri satırı gitti" tek başına yetmez, yeni satırların geldiği de beklenir (yük altında 0 satır okunmuştu, 24.12.2026 19:02).
  else await page.waitForFunction(sel => { const m = [...document.querySelectorAll(`${sel} tr[data-due-row]`)].map(tr => tr.textContent); return m.length > 0 && m.every(x => !x.includes("Toplu Müşteri")); }, `${MODAL}:nth-last-child(1 of ${MODAL})`);
  const metin = (await satirlar()).filter(x => /Toplu/.test(x));
  const toplam = metin.reduce((t, x) => t + kurus((x.match(/([\d.]+),00/) || ["", "0"])[1].replace(/\./g, "")), 0);
  const cikti = await ust().locator('[href*="direction=avans"], [data-url*="direction=avans"], [data-href*="direction=avans"], [data-pdf*="direction=avans"], [data-xlsx*="direction=avans"]').count();
  return `${metin.length} satır · ${tl(toplam)} · Müşteri ${metin.some(x => x.includes("Müşteri")) ? "var" : "yok"} · çıktı ${cikti}`;
});
const toplu = async () => {
  await vadeTakip();
  const dugme = ust().getByRole("button", { name: "Seçilenlerin Karşılığını Yaz", exact: true });
  if (!(await dugme.count())) return false;
  const once = await page.locator(MODAL).count();
  await dugme.click();
  await page.waitForFunction(([sel, n]) => document.querySelectorAll(sel).length > n, [MODAL, once]);
  await ust().getByText("Yazılamayanlar").first().waitFor();
  return true;
};
await hucre("V3", "toplu pencere: kutular işaretsiz gelir; üç yazılamama cümlesi", "işaretli 0 · kilit var · çek var · müşteri var", async () => {
  if (!(await toplu())) return "düğme yok";
  const metin = await ustMetin();
  const isaretli = await ust().locator('input[type="checkbox"]:checked').count();
  return `işaretli ${isaretli} · kilit ${metin.includes("Dönem kilitli (31.10.2026'ya kadar) — önce Dönem Kilidi'ni kaldırın") ? "var" : "yok"} · çek ${metin.includes("Çek / senetle yapılan ödemenin karşılığı buradan yazılmaz; Alacak Yaz ile borcu girin.") ? "var" : "yok"} · müşteri ${metin.includes("Müşteri carisi") ? "var" : "yok"}`;
});
await hucre("Z1", "zil: 'Karşılığı Girilmedi' kümesinde üç kalem, Müşteri 'Tahsilat alınmadı'da", "Karşılığı Girilmedi: Toplu Eski, Toplu Yeni, Toplu Çek ‖ Tahsilat alınmadı: Toplu Müşteri", async () => {
  await page.locator(".topbar .top-actions > .icon-button").click();
  await page.waitForSelector(".hof-alert-list");
  const oku = baslik => page.evaluate(b => {
    const grup = [...document.querySelectorAll(".hof-alert-group")].find(g => g.querySelector("h3")?.textContent.startsWith(b));
    const metin = grup ? [...grup.querySelectorAll("li")].map(li => li.textContent) : [];
    return ["Toplu Eski", "Toplu Yeni", "Toplu Çek", "Toplu Müşteri"].filter(ad => metin.some(m => m.includes(ad))).join(", ") || "yok";
  }, baslik);
  return `Karşılığı Girilmedi: ${await oku("Karşılığı Girilmedi")} ‖ Tahsilat alınmadı: ${await oku("Tahsilat alınmadı")}`;
});
await hucre("V4", "Tümünü Seç → yazılır: yalnız açık dönemdeki yazılabilenler", "Toplu bakiyeler 4.000 0 1.500 700 · Toplu Yeni karşılık 2.500 (05.11)", async () => {
  // Kilidi aşan: ilki 0; çeki yazan: üçüncüsü 0; müşteriyi yazan: dördüncüsü 0.
  if (await toplu()) {
    await ust().getByText("Tümünü Seç", { exact: true }).click();
    await gonder("Karşılığını Yaz");
    await page.waitForTimeout(500);
  }
  const b = [];
  for (const C of [T.eski, T.yeni, T.cek, T.musteri]) b.push(await p.bakiye(C));
  return `Toplu bakiyeler ${b.join(" ")} · Toplu Yeni karşılık ${await p.karsilik(T.yeni)}`;
});
await p.kilit("");

// ---------- M. Telefon ----------
await hucre("M1", "telefonda Ödeme 1.250: carinin varsayılanıyla kutu işaretli ve Kira görünür", "işaretli Kira · hep kutusu yok · bakiye 0 · karşılık 1.250 (05.11)", async () => {
  const C = await KIRA("Mobil Ev Sahibi");
  await p.gider(C, 9000, "2026-10-16", "rent", { expenseDefault: true });
  if (kurus((await p.kart(C)).totals.balance)) await p.alacak(C, 9000, "2026-10-01");
  const tel = await context.newPage();
  try {
    tel.setDefaultTimeout(6000);
    await tel.setViewportSize({ width: 390, height: 844 });
    await installPageClock(tel, s.server.clock);
    await tel.goto(`${s.server.base}/mobil/`);
    await tel.locator('.bottom-nav [data-nav="accounts"]').click();
    await tel.locator("#content").getByText("Mobil Ev Sahibi").first().click();
    await tel.getByRole("button", { name: "Ödeme Gir" }).click();
    const sayfa = tel.locator(".yz-sheet");
    await sayfa.getByLabel(/^Tutar/).pressSequentially("1250", { delay: 40 });
    const k = sayfa.getByLabel(KUTU);
    const durum = (await k.count()) ? `${(await k.isChecked()) ? "işaretli" : "işaretsiz"} ${await sayfa.getByLabel("Gider Türü").evaluate(el => el.selectedOptions[0]?.textContent.trim())}` : "kutu yok";
    const hep = (await sayfa.getByLabel(HEP).count()) ? "var" : "yok";
    await tel.screenshot({ path: "tmp/ekran/M1-telefon.png" });
    await sayfa.getByRole("button", { name: "Kaydet" }).click();
    await sayfa.waitFor({ state: "detached" });
    return `${durum} · hep kutusu ${hep} · bakiye ${await p.bakiye(C)} · karşılık ${(await p.karsilik(C)).split(" + ").at(-1)}`;
  } finally {
    await tel.screenshot({ path: "tmp/ekran/M1-son.png" }).catch(() => null);
    await tel.close();
  }
});
await hucre("X4", "DEĞİŞMEZ: Mutabakat Testi", "tamam", () => p.mutabakat());
await browser.close();
await s.server.close();
process.exit(bitir());
