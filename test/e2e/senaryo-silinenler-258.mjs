// 2.5.8 (15/4) EKRANDAN — Yönetim › Silinenler: arama, Tür, Kişi, iki tarih, sayfalama ve kesilmeyen liste.
//   1. 1.000'den çok silmeden önce silinen tahsilat: ilk sayfada yok, sayfa sayısı doğru, son sayfada görünür.
//   2. İnsan hızında arama: tutar, numara, ad; bulunmayan aramada cümle.
//   3. Tür: Cariler, Tahsilat ve Kasa (cari hareketi ikisinde de), Çek / Senet, Stok, Teklif ve Sipariş. Kişi: başka kişinin sildiği.
//   4. Tarih: gece yarısından sonra silinen kayıt, satırda yazan günde bulunur (sunucu UTC iken tarayıcı İstanbul).
//   5. Arama açıkken Geri Yükle: satır düşer, süzgeç kalır, kayıt veri tabanında geri gelmiştir; son sayfanın son satırı geri yüklenince önceki sayfa gelir.
//   6. Görünüm: kutular Değişiklik Geçmişi'ndekilerle aynı boy, yazı ve çerçeve; 1366 x 768 ve 390 x 844'te sayfa yana taşmaz.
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
      return o.page.$$eval(`[data-panel="${panel}"] .adm-audit-filters input, [data-panel="${panel}"] .adm-audit-filters select`, nodes =>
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
} catch (error) {
  ok(false, `beklenmeyen hata: ${error.stack || error.message}`);
} finally {
  await o.bitir();
}
