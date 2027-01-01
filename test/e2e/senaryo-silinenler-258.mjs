// 2.5.8 (15/4) EKRANDAN — Yönetim › Silinenler: arama, Tür, Kişi, iki tarih, sayfalama ve kesilmeyen liste.
//   1. 1.000'den çok silmeden önce silinen tahsilat: ilk sayfada yok, sayfa sayısı doğru, son sayfada görünür.
//   2. İnsan hızında arama: tutar, numara, ad; bulunmayan aramada cümle.
//   3. Tür: Cariler, Tahsilat ve Kasa (cari hareketi ikisinde de), Çek / Senet, Stok, Teklif ve Sipariş. Kişi: başka kişinin sildiği.
//   4. Tarih: gece yarısından sonra silinen kayıt, satırda yazan günde bulunur (sunucu UTC iken tarayıcı İstanbul).
//   5. Arama açıkken Geri Yükle: satır düşer, süzgeç kalır, kayıt veri tabanında geri gelmiştir; son sayfanın son satırı geri yüklenince önceki sayfa gelir.
//   6. Görünüm: kutular Değişiklik Geçmişi'ndekilerle aynı boy, yazı ve çerçeve; 1366 x 768 ve 390 x 844'te sayfa yana taşmaz.
//   7. Birlikte silinenler (15/2): faturalar Fatura ekranından toplu silinir; Silinenler'de tek satır, açılınca belgeler; Hepsini Geri Yükle stok sorusunu bir kez sorar, dönemeyenin nedenini yazar.
//   8. Yeni türler (15/3): taksit, mahsup, grup, banka hesabı, POS, personel kartı satırdan geri yüklenir; silme pencerelerinin sözü.
// DERS 59 (beklenen ↔ yanlış kod): 1 "1–50 / 1.010" ↔ 1.000'de kesen · 2 tek satır ↔ yalnız açık sayfada arayan · 4 27.12 ↔ sunucunun gününe bakan (26.12) · 5 sayfa 21 → 20 ↔ boş sayfada kalan.
// Çalıştırma: npm run test:senaryo-silinenler-258
import { ADMIN_PASSWORD, installPageClock } from "../helpers.mjs";
import { W, ortam } from "./gider-255-ortak.mjs";

const o = await ortam("senaryo-silinenler-258");
const { api, must, ok, esit, adim, shot, server, store } = o;
const son = (table, where = "1", ...args) => store.get(`SELECT id FROM ${table} WHERE ${where} ORDER BY rowid DESC LIMIT 1`, ...args).id;
// Veri: önce aranacak kayıtlar, sonra onların üstüne 1.003 not (hepsi programın kendi yolundan silinir).
const cari = await o.cari("Işıl Çiçekçilik", "customer");
await must("tahsilat", api.post(`${W}/accounts/${cari}/entries`, { kind: "in", amount: "1.250,50", date: "2026-11-02", note: "Kapıdan alındı" }));
const tahsilat = son("account_entries", "amount = 1250.5");
await must("tahsilat sil", api.del(`${W}/accounts/${cari}/entries/${tahsilat}?cashForce=1`));
for (const ad of ["Boş Kart Ltd", "Boş Kart Ltd"]) await must("cari sil", api.del(`${W}/accounts/${(await must("cari", api.post(`${W}/accounts`, { name: ad, type: "customer", force: true, similarOk: true }))).id}`));
const cek = await must("çek", api.post(`${W}/cheques`, { direction: "in", instrument: "cheque", amount: "1.500", issueDate: "2026-11-01", dueDate: "2027-02-10", drawer: "Keşideci", serialNo: "K1-7788", bank: "Örnek Banka", accountId: cari }));
await must("çek sil", api.del(`${W}/cheques/${cek.id}`));
const teklif = await must("teklif", api.post(`${W}/offers`, { kind: "offer", party: { name: "Yıldız İnşaat" }, lines: [{ name: "Kapı", qty: 10, unit: "Adet", unitPrice: 1500, vatRate: 20 }] }));
await must("teklif sil", api.del(`${W}/offers/${teklif.id}`));
await must("kullanıcı", api.post("/api/admin/users", { username: "zeynep", name: "Zeynep Ak", role: "admin", password: ADMIN_PASSWORD, mustChangePassword: false }));
const zeynep = server.client();
if ((await zeynep.login("zeynep", ADMIN_PASSWORD)).status !== 200) throw new Error("zeynep giriş");
const urun = async name => (await zeynep.post(`${W}/stock`, { name, unit: "Adet" })).data.data.id;
for (const name of ["Vida", "Somun"]) {
  const response = await zeynep.del(`${W}/stock/${await urun(name)}`);
  if (response.status !== 200) throw new Error(`ürün sil ${response.status}`);
}
const kayit = `${W}/cases/${encodeURIComponent("2026/901")}`;
const NOT = 1003;
o.clock.set("2026-11-05T12:01:00+03:00");
for (let n = 1; n <= NOT; n += 1) {
  const not = await must("not", api.post(`${kayit}/notes`, { note: `Not ${n}` }));
  await must("not sil", api.del(`${W}/notes/${not.id || not.note.id}`));
}
const satirlar = page => page.$$eval("#adm-trash tr[data-id]", rows => rows.map(row => row.innerText.replace(/\s+/g, " ").trim()));
const sayac = page => page.$eval("#adm-trash-pager", node => node.querySelector("span")?.textContent || "");
/** Süzgeci değiştiren iş ve onun yanıtı (yanıt gelmeden okunmaz). */
const bekleyerek = async (page, uyar, is) => {
  const yanit = page.waitForResponse(res => res.url().includes("/api/admin/trash?") && uyar(new URL(res.url()).searchParams), { timeout: 15000 });
  await is();
  esit((await yanit).status(), 200, "liste yanıtı");
  await page.waitForTimeout(150);
};
const ac = async page => {
  await page.goto(`${server.base}/admin.html#trash`, { waitUntil: "load" });
  await page.click('.adm-tabs [data-tab="trash"]');
  await page.waitForSelector("#adm-trash tr[data-id]", { timeout: 15000 });
};
const ara = async metin => {
  await o.page.click("#adm-trash-q");
  await o.page.keyboard.press("Control+A");
  await o.page.keyboard.press("Backspace");
  await bekleyerek(o.page, query => (query.get("q") || "") === metin, () => o.yaz(metin));
};
const temizle = () => bekleyerek(o.page, query => !query.has("q"), async () => {
  await o.page.click("#adm-trash-q");
  await o.page.keyboard.press("Control+A");
  await o.page.keyboard.press("Backspace");
});
const sec = (id, value) => bekleyerek(o.page, query => (query.get(id === "kind" ? "type" : id) || "") === value, () => o.page.selectOption(`#adm-trash-${id}`, value));

try {
  await o.giris();
  await adim("1. Bütün silinenler, sayfa sayfa", async () => {
    await ac(o.page);
    esit([(await satirlar(o.page)).length, await sayac(o.page)], [50, "1–50 / 1.010"], "ilk sayfa");
    ok(await o.page.isDisabled('#adm-trash-pager [data-page="0"]'), "ilk sayfada Önceki Sayfa kapalı");
    await shot("1-ilk-sayfa");
    await bekleyerek(o.page, query => query.get("page") === "2", () => o.page.click('#adm-trash-pager [data-page="2"]'));
    esit(await sayac(o.page), "51–100 / 1.010", "ikinci sayfa");
    for (let page = 3; page <= 21; page += 1) await bekleyerek(o.page, query => query.get("page") === String(page), () => o.page.click(`#adm-trash-pager [data-page="${page}"]`));
    const rows = await satirlar(o.page);
    esit([rows.length, await sayac(o.page)], [10, "1.001–1.010 / 1.010"], "son sayfa");
    ok(rows.some(row => row.includes("Işıl Çiçekçilik ₺1.250,50 · 02.11.2026")), `en eski silinen: ${rows.at(-1)}`);
    await shot("1-son-sayfa");
  });
  await adim("2. Arama insan hızında", async () => {
    for (const [metin, beklenen] of [["1.250,50", "Işıl Çiçekçilik ₺1.250,50"], ["k1-7788", "Alınan çek No K1-7788"], [teklif.number, "Yıldız İnşaat"], ["isil cicekcilik 1250,5", "Işıl Çiçekçilik ₺1.250,50"]]) {
      await ara(metin);
      const rows = await satirlar(o.page);
      ok(rows.length === 1 && rows[0].includes(beklenen), `“${metin}”: ${rows.join(" | ")}`);
    }
    await shot("2-arama");
    await ara("250,50");
    esit([await o.metin("#adm-trash"), await sayac(o.page)], ["Bu süzgece uyan silinen yok.", ""], "bulunmayan tutar");
    await ara("boş kart");
    esit((await satirlar(o.page)).length, 2, "aynı adlı iki cari");
    await temizle();
    esit(await sayac(o.page), "1–50 / 1.010", "arama silinince bütün liste");
  });
  await adim("3. Tür ve Kişi", async () => {
    for (const [tur, adet, metin] of [["account", 3, "1.250,50"], ["money", 1, "1.250,50"], ["cheque", 1, "K1-7788"], ["stock", 2, "Vida"], ["offer", 1, teklif.number], ["invoice", 0, ""], ["history", 50, "Not"]]) {
      await sec("kind", tur);
      const rows = await satirlar(o.page);
      ok(rows.length === adet && (!metin || rows.some(row => row.includes(metin))), `${await o.page.$eval("#adm-trash-kind", node => node.selectedOptions[0].textContent)}: ${rows.length} satır`);
    }
    await sec("kind", "");
    const kisiler = await o.page.$$eval("#adm-trash-user option", nodes => nodes.map(node => node.textContent));
    ok(kisiler.length === 3 && kisiler[0] === "Herkes" && kisiler.includes("Zeynep Ak"), `Kişi: ${kisiler.join(", ")}`);
    await sec("user", await o.page.$eval("#adm-trash-user", node => [...node.options].find(option => option.textContent === "Zeynep Ak").value));
    esit((await satirlar(o.page)).map(row => /Zeynep Ak/.test(row) && /Vida|Somun/.exec(row)?.[0]).sort(), ["Somun", "Vida"], "Zeynep'in sildikleri");
    await shot("3-kisi");
    await sec("user", "");
  });
  await adim("4. Tarih: satırda yazan gün", async () => {
    // Gece 00.30 (İstanbul) = önceki gün 21.30 (UTC).
    o.clock.set("2026-11-27T00:30:00+03:00");
    await must("kasa", api.post(`${W}/cash`, { kind: "in", amount: "77", date: "2026-11-26", description: "Gece Silinen" }));
    await must("kasa sil", api.del(`${W}/cash/${son("cash_entries", "amount = 77")}?cashForce=1`));
    for (const [timezoneId, gun, once] of [["Europe/Istanbul", "2026-11-27", "2026-11-26"], ["UTC", "2026-11-26", "2026-11-25"]]) {
      const context = await o.browser.newContext({ viewport: { width: 1366, height: 768 }, locale: "tr-TR", timezoneId, storageState: await o.page.context().storageState() });
      const page = await context.newPage();
      await installPageClock(page, o.clock);
      await ac(page);
      const yazan = gun.split("-").reverse().join(".");
      ok((await satirlar(page))[0].startsWith(yazan), `${timezoneId}: satırda ${yazan}`);
      await bekleyerek(page, query => query.get("from") === gun, () => page.fill("#adm-trash-from", gun));
      ok((await satirlar(page)).length === 1 && (await satirlar(page))[0].includes("Gece Silinen"), `${timezoneId}: Başlangıç ${yazan} → satır bulunur`);
      await bekleyerek(page, query => query.get("to") === once && !query.has("from"), async () => {
        await page.fill("#adm-trash-from", "");
        await page.fill("#adm-trash-to", once);
      });
      esit(await sayac(page), "1–50 / 1.010", `${timezoneId}: Bitiş bir gün önce → o satır yok`);
      await shot(`4-tarih-${timezoneId.replace("/", "-")}`, page);
      await context.close();
    }
  });
  await adim("5. Arama açıkken Geri Yükle", async () => {
    await ac(o.page);
    await ara("1.250,50");
    await bekleyerek(o.page, query => query.get("q") === "1.250,50", () => o.page.click("#adm-trash tr[data-id] [data-restore]"));
    esit([await o.metin("#adm-trash"), await o.page.inputValue("#adm-trash-q")], ["Bu süzgece uyan silinen yok.", "1.250,50"], "satır düştü, arama duruyor");
    esit(store.get("SELECT COUNT(*) AS n, SUM(amount) AS t FROM account_entries WHERE id = ?", tahsilat), { n: 1, t: 1250.5 }, "tahsilat veri tabanında");
    await shot("5-geri-yuklendi");
    await temizle();
    esit(await sayac(o.page), "1–50 / 1.010", "kalan silinen");
    // 1.001 satıra indirilir: 21. sayfada tek satır; o da dönünce 20. sayfa gelir.
    const hepsi = await must("düz", api.get("/api/admin/trash"));
    for (const satir of hepsi.slice(0, hepsi.length - 1001)) await must("geri yükle", api.post("/api/admin/trash/restore", { id: satir.id }));
    await ac(o.page);
    esit(await sayac(o.page), "1–50 / 1.001", "1.001 satır");
    for (let page = 2; page <= 21; page += 1) await bekleyerek(o.page, query => query.get("page") === String(page), () => o.page.click(`#adm-trash-pager [data-page="${page}"]`));
    esit((await satirlar(o.page)).length, 1, "son sayfada tek satır");
    await bekleyerek(o.page, query => query.get("page") === "21", () => o.page.click("#adm-trash tr[data-id] [data-restore]"));
    esit([(await satirlar(o.page)).length, await sayac(o.page)], [50, "951–1.000 / 1.000"], "önceki sayfa geldi");
  });
  await adim("6. Görünüm: Değişiklik Geçmişi'yle aynı, dar ekranda taşmaz", async () => {
    const stil = async panel => {
      await o.page.click(`.adm-tabs [data-tab="${panel}"]`);
      await o.page.waitForTimeout(400);
      return o.page.$$eval(`.adm-${panel}-filters input, .adm-${panel}-filters select`, nodes =>
        nodes.map(node => {
          const s = getComputedStyle(node);
          return [node.type, Math.round(node.getBoundingClientRect().height), s.fontFamily, s.fontSize, s.border, s.borderRadius, s.backgroundColor].join("|");
        }));
    };
    for (const [width, height] of [[1366, 768], [390, 844]]) {
      await o.page.setViewportSize({ width, height });
      const gecmis = await stil("audit");
      const silinen = await stil("trash");
      esit(silinen.length, 5, `${width}: kutu sayısı`);
      ok(silinen.every(item => gecmis.includes(item)), `${width}: kutular Değişiklik Geçmişi'ndekilerle aynı ${silinen.filter(item => !gecmis.includes(item)).join(" ; ")}`);
      const tasma = await o.page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
      ok(tasma[0] <= tasma[1], `${width}: sayfa yana taşmaz ${JSON.stringify(tasma)}`);
      await shot(`6-gorunum-${width}`);
    }
  });
  await adim("7. Birlikte silinen faturalar", async () => {
    await o.page.setViewportSize({ width: 1366, height: 768 });
    const gun = "2026-11-10";
    const vida = await must("ürün", api.post(`${W}/stock`, { name: "Kelepçe", unit: "Adet" }));
    await must("giriş", api.post(`${W}/stock/${vida.id}/moves`, { kind: "in", qty: "10", unitPrice: "1", date: "2026-11-09", pay: "none" }));
    const belge = (satir, ek = {}) => must("fatura", api.post(`${W}/invoices`, { kind: "sale", accountId: cari, issueDate: gun, lines: [{ name: "", vatRate: 0, ...satir }], payment: { rest: "open" }, force: true, ...ek }));
    const [stoklu, duz, alis] = [await belge({ itemId: vida.id, qty: 8, unitPrice: 10 }), await belge({ name: "Hizmet", qty: 1, unitPrice: 4000 }), await belge({ name: "Hizmet", qty: 1, unitPrice: 300 }, { kind: "purchase", number: "AL-9" })];
    const bakiye = async () => (await must("cari", api.get(`${W}/accounts/${cari}`))).totals.balance;
    const once = await bakiye();
    await must("toplu sil", api.post(`${W}/invoices/bulk-delete`, { ids: [stoklu.id, duz.id, alis.id], force: true }));
    // Silindikten sonra: aynı alış numarası yeniden girildi, stok başka satışla azaldı.
    await belge({ name: "Hizmet", qty: 1, unitPrice: 20 }, { kind: "purchase", number: "AL-9" });
    await belge({ itemId: vida.id, qty: 9, unitPrice: 1 });
    await o.page.reload({ waitUntil: "load" });
    await ac(o.page);
    const ilk = (await satirlar(o.page))[0];
    ok(ilk.includes("3 belge birlikte silindi") && ilk.includes("Satış Faturası: 2 belge, ₺4.080,00") && ilk.includes("Alış Faturası: 1 belge, ₺300,00"), ilk);
    const uyeler = () => o.page.$$eval("#adm-trash tr.adm-trash-member:not([hidden])", rows => rows.map(row => row.innerText.replace(/\s+/g, " ")));
    esit((await uyeler()).length, 0, "belgeler kapalı gelir");
    await o.page.click("#adm-trash [data-batch-toggle]");
    const acik = await uyeler();
    ok(acik.length === 3 && [stoklu.number, duz.number, "AL-9"].every(no => acik.some(row => row.includes(no) && row.includes("Geri Yükle"))), `açılınca belgeler: ${acik.join(" | ")}`);
    await shot("7-grup-acik");
    for (const [width, height] of [[390, 844], [1366, 768]]) {
      await o.page.setViewportSize({ width, height });
      const tasma = await o.page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
      ok(tasma[0] <= tasma[1], `${width}: sayfa yana taşmaz ${JSON.stringify(tasma)}`);
      await shot(`7-grup-${width}`);
    }
    await o.page.click("#adm-trash [data-batch-restore]");
    const soru = o.page.locator(".hof-modal").last();
    await soru.getByText("Yine de geri yüklensin mi?").waitFor({ timeout: 15000 });
    const metin = (await soru.innerText()).replace(/\s+/g, " ");
    ok(metin.includes("1 belge onay bekliyor") && metin.includes(stoklu.number) && metin.includes("Kelepçe") && !metin.includes("Yine de kaydedilsin mi"), `soru: ${metin}`);
    await shot("7-soru");
    await soru.getByRole("button", { name: "Yine de Geri Yükle" }).click();
    const sonuc = o.page.locator(".hof-modal", { hasText: "Geri Yükleme Sonucu" });
    await sonuc.waitFor({ timeout: 15000 });
    const yazan = (await sonuc.innerText()).replace(/\s+/g, " ");
    ok(yazan.includes("2 belge döndü, 1 belge dönemedi.") && /Alış Faturası AL-9 .*AL-9/.test(yazan), `sonuç: ${yazan}`);
    await shot("7-sonuc");
    await o.page.keyboard.press("Escape");
    await sonuc.waitFor({ state: "detached", timeout: 15000 });
    await o.page.waitForTimeout(300);
    const kalan = (await satirlar(o.page))[0];
    ok(kalan.includes("AL-9") && !kalan.includes("birlikte silindi"), `dönemeyen olağan satır: ${kalan}`);
    // Alış (−300) dönmedi; yeni alış −20, yeni satış +9.
    esit(Math.round((await bakiye()) * 100), Math.round((once + 300 - 20 + 9) * 100), "cari bakiyesi");
    esit(store.get("SELECT group_concat(status) AS s FROM invoices WHERE id IN (?, ?)", stoklu.id, duz.id).s, "issued,issued", "iki satış kaydedilmiş döndü");
  });
  // Karttaki iki faturadan biri bilerek silinmiş kalır: öbürü dönerken kart sorulur (S-258-31 = A). Vazgeç hiçbir şey yazmaz; onayla fatura açık hesap döner, kart kapalı kalır.
  await adim("7b. Kartı eski hâline dönemeyen fatura", async () => {
    const C = (await must("cari", api.post(`${W}/accounts`, { name: "Hasan Kartlı", type: "customer" }))).id;
    const belge = (gun, tutar) => must("fatura", api.post(`${W}/invoices`, { kind: "sale", accountId: C, issueDate: gun, lines: [{ name: "Hizmet", qty: 1, unitPrice: tutar, vatRate: 0 }], payment: { rest: "open" }, force: true }));
    const [f, g] = [await belge("2026-11-10", 900), await belge("2026-11-10", 600)];
    await must("kart", api.post(`${W}/plans`, { name: "Vitrin", registeredOn: "2026-11-10", total: "1500", accountId: C, mode: "auto", count: "3", firstDue: "2026-12-15", everyMonths: 1, coversBalance: true }));
    for (const { id } of [f, g]) await must("fatura sil", api.del(`${W}/invoices/${id}?force=1`));
    const durum = async () => { const { totals, plans } = await must("cari", api.get(`${W}/accounts/${C}`)); return [totals.balance, plans.map(plan => plan.status).join()]; };
    await o.page.reload({ waitUntil: "load" });
    await ac(o.page);
    const satir = o.page.locator("#adm-trash tr[data-id]", { hasText: f.number });
    const sor = async () => {
      await satir.getByRole("button", { name: "Geri Yükle" }).click();
      const pencere = o.page.locator(".hof-modal", { hasText: "Yine de geri yüklensin mi?" });
      await pencere.waitFor({ timeout: 15000 });
      return pencere;
    };
    const soru = await sor();
    const metin = (await soru.innerText()).replace(/\s+/g, " ");
    ok(metin.includes("Taksit Kartı") && metin.includes(`Satış Faturası ${f.number}: “Vitrin” taksit kartı eski hâline dönemiyor.`) && metin.includes("önce onu geri yükleyin") && metin.includes("açık hesap olarak durur"), `soru: ${metin}`);
    await o.page.waitForTimeout(400); // pencere açılışı bitsin
    await shot("7b-kart-sorusu");
    await soru.getByRole("button", { name: "Vazgeç" }).click();
    await soru.waitFor({ state: "detached", timeout: 15000 });
    await o.page.waitForTimeout(300);
    esit(JSON.stringify(await durum()), JSON.stringify([0, "closed"]), "vazgeçince hiçbir şey dönmedi");
    await (await sor()).getByRole("button", { name: "Yine de Geri Yükle" }).click();
    await satir.waitFor({ state: "detached", timeout: 15000 });
    await o.page.getByText("taksit kartı bugünkü hâliyle kaldı; fatura açık hesap olarak duruyor").waitFor({ timeout: 15000 });
    await shot("7b-dondu");
    esit(JSON.stringify(await durum()), JSON.stringify([900, "closed"]), "fatura açık hesap döndü, kart kapalı");
  });
  // Birlikte silinen iki fatura bir Mevcut Borç kartında; biri stok sorusu bekliyor. Kartın sorusu en sona kalır: stok onaylanınca ikisi de döner, kart da eski hâlini alır ve hiç sorulmaz.
  await adim("7c. Hepsini Geri Yükle: stok sorusu bekleyen belge, kartın öbür belgesi", async () => {
    const gun = "2026-11-10";
    const C = (await must("cari", api.post(`${W}/accounts`, { name: "Hülya Vitrinli", type: "customer" }))).id;
    const masa = await must("ürün", api.post(`${W}/stock`, { name: "Masa", unit: "Adet" }));
    await must("giriş", api.post(`${W}/stock/${masa.id}/moves`, { kind: "in", qty: "10", unitPrice: "1", date: "2026-11-09", pay: "none" }));
    const belge = satir => must("fatura", api.post(`${W}/invoices`, { kind: "sale", accountId: C, issueDate: gun, lines: [{ name: "", vatRate: 0, ...satir }], payment: { rest: "open" }, force: true }));
    const [stoklu, duz] = [await belge({ itemId: masa.id, qty: 9, unitPrice: 100 }), await belge({ name: "Hizmet", qty: 1, unitPrice: 600 })];
    await must("kart", api.post(`${W}/plans`, { name: "Masa Kartı", registeredOn: gun, total: "1500", accountId: C, mode: "auto", count: "3", firstDue: "2026-12-15", everyMonths: 1, coversBalance: true }));
    await must("toplu sil", api.post(`${W}/invoices/bulk-delete`, { ids: [stoklu.id, duz.id], force: true }));
    await must("stok azaldı", api.post(`${W}/stock/${masa.id}/moves`, { kind: "out", qty: "8", unitPrice: "1", date: gun, pay: "none" }));
    await o.page.reload({ waitUntil: "load" });
    await ac(o.page);
    await o.page.click("#adm-trash [data-batch-restore]");
    const soru = o.page.locator(".hof-modal", { hasText: "Yine de geri yüklensin mi?" });
    await soru.waitFor({ timeout: 15000 });
    const metin = (await soru.innerText()).replace(/\s+/g, " ");
    ok(metin.includes("Masa") && metin.includes(stoklu.number) && !metin.includes("Taksit Kartı"), `yalnız stok sorulur: ${metin}`);
    await o.page.waitForTimeout(400);
    await shot("7c-stok-sorusu");
    await soru.getByRole("button", { name: "Yine de Geri Yükle" }).click();
    await o.page.getByText("2 belge döndü.").first().waitFor({ timeout: 15000 });
    await o.page.waitForTimeout(300);
    esit(await o.page.locator(".hof-modal", { hasText: "Yine de geri yüklensin mi?" }).count(), 0, "kart sorusu çıkmadı");
    const { totals, plans } = await must("cari", api.get(`${W}/accounts/${C}`));
    esit(JSON.stringify([totals.balance, plans.map(plan => [plan.status, plan.totals.total, plan.totals.remaining].join(" "))]), JSON.stringify([1500, ["active 1500 1500"]]), "iki fatura döndü, kart silinmeden önceki gibi");
  });
  await adim("8. Yeni türler: satır, silme sözü, geri yükleme", async () => {
    const kart = (await must("kart", api.post(`${W}/plans`, { name: "Duran Kart", total: "300", registeredOn: "2026-11-01", mode: "auto", count: "3", firstDue: "2026-12-15", everyMonths: 1 }))).id;
    const taksit = store.get("SELECT id FROM plan_items WHERE plan_id = ? ORDER BY due_date LIMIT 1", kart).id;
    await must("taksit sil", api.del(`${W}/plans/${kart}/items/${taksit}`));
    const grup = (await must("grup", api.post(`${W}/plans/groups`, { name: "Yıldız Sitesi" }))).id;
    await must("grup sil", api.del(`${W}/plans/groups/${grup}`));
    await must("hesap", api.post(`${W}/bank/accounts`, { bankName: "Örnek", name: "Kapanan", kind: "demand", currency: "TRY", opening: { date: "2026-11-01", amount: "500", confirmed: true } }));
    const hesap = son("bank_accounts");
    await must("hesap sil", api.del(`${W}/bank/accounts/${hesap}`));
    const kisi = await must("personel", api.post(`${W}/staff`, { fullName: "Zehra Çalışkan", position: "Muhasebe" }));
    await must("personel sil", api.del(`${W}/staff/${kisi.id}`));
    await o.page.reload({ waitUntil: "load" });
    await ac(o.page);
    await shot("8-yeni-turler");
    for (const [ad, tur, not] of [["Zehra Çalışkan", "Personel Kartı", "30 gün saklanır"], ["Örnek · Kapanan", "Banka Hesabı", "açılış bakiyesi aynı gün ve tutarla"], ["Yıldız Sitesi", "Taksit Grubu", "geri döner"], ["1. taksit · 100,00 TL", "Taksit", "bağlı tahsilatlar"]]) {
      const satir = o.page.locator("#adm-trash tr[data-id]", { hasText: ad });
      const metin = (await satir.innerText()).replace(/\s+/g, " ");
      ok(metin.includes(tur) && metin.includes(not), metin);
      await bekleyerek(o.page, () => true, () => satir.getByRole("button", { name: "Geri Yükle" }).click());
      ok(!(await satirlar(o.page)).some(row => row.includes(ad)), `${ad} listeden düştü`);
    }
    esit(store.get("SELECT (SELECT COUNT(*) FROM plan_items WHERE id = ?) AS t, (SELECT COUNT(*) FROM plan_groups WHERE id = ?) AS g, (SELECT COUNT(*) FROM bank_accounts WHERE id = ? AND deleted_at IS NULL) AS h, (SELECT COUNT(*) FROM staff_members WHERE id = ?) AS p", taksit, grup, hesap, kisi.id), { t: 1, g: 1, h: 1, p: 1 }, "dördü veri tabanında");
  });
} catch (error) {
  ok(false, `beklenmeyen hata: ${error.stack || error.message}`);
} finally {
  await o.bitir();
}
