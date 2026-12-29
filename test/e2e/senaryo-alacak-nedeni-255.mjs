// 2.5.5 EKRANDAN — Alacak Yaz'ın Neden'i, Değersiz Alacak sorusu, evrak penceresine geçen tarih ve açıklama, dört küçük yazı (go-ekran iş emri kabul hücreleri 15–17, 20–25).
// Bugün 05.11.2026 (hücre 25: devredilmiş dosya, 05.01.2027). Her kayıttan sonra istek gövdesi ve veri tabanı okunur (ders 3); insan hızında yazım (ders 12). Kalan > 0 ise çıkış 1.
// DERS 59 (beklenen ↔ yanlış kod): 15 discount ↔ boş (611 = 0) · 16 200 ↔ 400 · 17 −300 ↔ −800 (çift kayıt) ve 200 (Vazgeç) · 20 02.11 / "kapora" ↔ 05.11 / boş · 21 bugün, kayıtlı çekin kendi tarihi ↔ ön değer ·
//   22 "vadesi geçmiş ya da" ↔ "7 gün içinde" · 23 "POS" / "Komisyon Tahsili" ↔ "pos" / "posFee" ve "Tahsildeki…" · 24 pencere kapanır ↔ hiçbir şey olmaz · 25 devirli cümle ↔ "faturası yok"
// Çalıştırma: node test/e2e/senaryo-alacak-nedeni-255.mjs   (sunucusu hazır değilken GIDER_SAHTE=1)
import "../fixtures/surec-saati-sabah.mjs";
import { pdfText } from "../banka-210-ortak.mjs";
import { boot, restart, takas } from "../fixtures/devir-d4b2-ortak.mjs";
import { ADMIN_PASSWORD, createUser, installPageClock, loginAdmin } from "../helpers.mjs";
import { KART, MODAL, SAHTE, UST, W, ortam } from "./gider-255-ortak.mjs";

const o = await ortam("senaryo-alacak-nedeni-255");
const { api, must, ok, esit, adim, shot, store } = o;
const NEDEN_SORU = "Bu caride Değersiz Alacak var; bu kayıt cariyi 300 TL alacaklı yapacak. Alacak gerçekten doğduysa onaylayın; değersiz yazılan alacağa ilişkin bir indirimse kaydetmeyin.";

const musteri = await o.cari("İndirim Müşterisi", "customer");
await o.hareket(musteri, { kind: "debt", amount: "5.000", date: "2026-10-01" });
const tedarik = await o.cari("Tedarik Düzeltme", "supplier");
const degersiz = await o.cari("Değersiz Müşteri", "customer");
await o.hareket(degersiz, { kind: "debt", amount: "1.000", date: "2026-10-01" });
const supheli = (await must("şüpheliye al", api.post(`${W}/accounts/${degersiz}/doubtful`, { amount: "1000", date: "2026-10-05", reason: "lawsuit" }))).record.id;
await must("Değersiz Alacak", api.post(`${W}/accounts/${degersiz}/doubtful/${supheli}/write-off`, { amount: "1000", date: "2026-10-05" }));
await o.hareket(degersiz, { kind: "debt", amount: "200", date: "2026-11-01" });
const banka = await must("banka hesabı", api.post(`${W}/bank/accounts`, { bankName: "Ziraat Bankası", name: "Ana TL", kind: "demand", useCheque: true, useNote: true, usePos: true, opening: { date: "2026-10-01", amount: "10.000", confirmed: true } }));
const kayitliCek = await must("kayıtlı çek", api.post(`${W}/cheques`, { direction: "in", instrument: "cheque", amount: "410", issueDate: "2026-10-07", dueDate: "2026-12-15", accountId: musteri, serialNo: "ALC-21", note: "Ekim çeki" }));
await must("tahsile verilmiş çek", api.post(`${W}/cheques`, { direction: "in", instrument: "cheque", amount: "530", issueDate: "2026-10-08", dueDate: "2026-11-20", accountId: musteri, serialNo: "ALC-23" }).then(async res => (await must("tahsile ver", api.post(`${W}/cheques/${res.data.id}/actions`, { action: "bank-deposit", date: "2026-11-02", bankAccountId: banka.id })), res)));
await must("vadesi geçmiş verilen çek", api.post(`${W}/cheques`, { direction: "out", instrument: "cheque", amount: "1720", issueDate: "2026-10-01", dueDate: "2026-10-28", accountId: tedarik, serialNo: "ALC-22" }));
// POS: biri bekleyen satış ("POS"), öbürü valörden önce tamamı iade edilmiş satış (komisyonu ayrı çekilir: "Komisyon Tahsili").
const posAc = async name => (await must(name, api.post(`${W}/bank/pos`, { name, bankAccountId: banka.id, kind: "physical", providerKind: "bank", tax: "bsmv_incl", valorRule: "calendar", valorDays: 6, refundCommission: "none", validFrom: "2026-10-01", rates: [{ installments: 1, rate: "2,5" }] }))).pos.id;
const [pos1, pos2] = [await posAc("Dükkân POS"), await posAc("İade POS")];
await o.hareket(musteri, { kind: "in", amount: "600", date: "2026-11-05", method: "card", posId: pos1 });
const iadeli = await o.hareket(musteri, { kind: "in", amount: "1000", date: "2026-11-05", method: "card", posId: pos2 });
const satis = store.get("SELECT id FROM pos_sales WHERE event_id = (SELECT event_id FROM account_entries WHERE id = ?)", iadeli).id;
await o.hareket(musteri, { kind: "out", amount: "1000", date: "2026-11-05", method: "card", posId: pos2, posRefundOf: satis });
await must("kayıt", api.post(`${W}/records`, { values: { "DOSYA NO": "2026/417", BORÇLU: "Kayıtlı Kişi", TELEFON: "0533 417 00 17" }, caseKey: "2026/417" }));

try {
  const page = await o.giris();
  const kayitli = await must("kayda bağlı cari", api.get(`${W}/cases/${encodeURIComponent("2026/417")}/account`)).catch(() => null);
  void kayitli;
  const bagli = (await o.sayfaIstek("POST", `${W}/accounts`, { name: "Kayıtlı Kişi", type: "customer", registeredOn: "2026-09-01", caseKey: "2026/417" })).id;
  const taksit = (await o.sayfaIstek("POST", `${W}/plans`, { name: "Kayıtlı Kişi", accountId: bagli, caseKey: "2026/417", registeredOn: "2026-10-01", total: "300", mode: "auto", count: 3, firstDue: "2026-12-01" })).id;

  await adim("15 Müşteride Alacak Yaz 1.750, İndirim / İskonto; Düzelt'te dokunmadan Kaydet → Neden korunur", async () => {
    const once = SAHTE ? 0 : await o.hesap("611");
    await o.form(musteri, { kind: "credit" });
    esit(await page.$$eval(`${UST} [name="reason"] option`, nodes => nodes.map(node => [node.value, node.textContent])), [["", "Diğer"], ["discount", "İndirim / İskonto"]], "Neden seçenekleri");
    esit(await o.deger("reason"), "", "varsayılan Diğer");
    esit(await o.metin(`${UST} .hof-modal-text`), "Siz cariye borçlanırsınız. Kasa'ya yazılmaz. Faturalı alım ve satışı Fatura'dan girin; Alacak Yaz / Borç Yaz faturasız düzeltme içindir (KDV ayrılmaz).", "açıklama");
    await o.doldur("amount", "1.750");
    await page.selectOption(`${UST} [name="reason"]`, "discount");
    await shot("15-neden");
    await o.kaydet();
    esit([o.sonIstek().body.reason, o.satirlar(musteri).at(-1)], ["discount", "credit 1750 2026-11-05"], "istek ve veri tabanı");
    const id = store.get("SELECT id FROM account_entries WHERE account_id = ? AND amount = 1750", musteri).id;
    await o.form(musteri, { entry: id });
    esit([await o.deger("reason"), await o.gorunur("reason")], ["discount", true], "Düzelt'te Neden");
    await page.selectOption(`${UST} [name="kind"]`, "debt");
    ok(!(await o.gorunur("reason")), "yön Borç'a çevrilince gizlenir");
    await page.selectOption(`${UST} [name="kind"]`, "credit");
    await o.kaydet();
    esit(o.sonIstek().body.reason, "discount", "dokunmadan Kaydet'in isteği");
    if (SAHTE) o.denenmedi("hücre 15: 611 = 1.750 (defter gerçek sunucuda okunur)");
    else esit(Math.abs(Math.round((await o.hesap("611")) - once)), 1750, "611'in artışı");
  });

  await adim("16 Tedarikçide Alacak Yaz 640: Neden yok, kayıt geçer", async () => {
    await o.form(tedarik, { kind: "credit" });
    esit(await o.deger("reason"), null, "Neden yok");
    await o.doldur("amount", "640");
    await o.kaydet();
    esit(["reason" in o.sonIstek().body, o.satirlar(tedarik).at(-1)], [false, "credit 640 2026-11-05"], "istek ve veri tabanı");
  });

  await adim("17 Değersiz Alacak'lı müşteri: Alacak Yaz 500 → soru (300 TL); Vazgeç yazmaz; Yine de Kaydet aynı kimlikle bir kez yazar", async () => {
    esit(await o.bakiye(degersiz), 200, "başlangıç bakiyesi");
    const satirSayisi = o.satirlar(degersiz).length;
    await o.form(degersiz, { kind: "credit" });
    await o.doldur("amount", "500");
    const ilk = o.istek.length;
    await page.click(`${UST} form button[type="submit"]`);
    await page.waitForSelector(`${UST} [data-answer="yes"]`);
    esit([await o.metin(`${UST} .hof-modal-title`), await o.metin(`${UST} .hof-modal-text`), await o.metin(`${UST} [data-answer="yes"]`), await o.metin(`${UST} [data-answer="no"]`)], ["Değersiz Alacak Var", NEDEN_SORU, "Yine de Kaydet", "Vazgeç"], "soru");
    await page.waitForTimeout(500);
    await shot("17-soru");
    await page.click(`${UST} [data-answer="no"]`);
    await page.waitForFunction(sel => document.querySelector(sel)?.textContent === "Kaydedilmedi.", `${MODAL} .hof-form-error`, { timeout: 6000 });
    esit([await o.deger("amount"), await o.bakiye(degersiz), o.satirlar(degersiz).length], ["500", 200, satirSayisi], "Vazgeç: form açık, hiçbir şey yazılmadı");
    await page.click(`${UST} form button[type="submit"]`);
    await page.waitForSelector(`${UST} [data-answer="yes"]`);
    await page.dblclick(`${UST} [data-answer="yes"]`).catch(() => null);
    await page.waitForSelector(".hof-toast");
    await page.waitForTimeout(500);
    const yazilan = o.istek.slice(ilk).filter(item => item.method === "POST");
    esit([new Set(yazilan.map(item => item.kimlik)).size, yazilan.at(-1).body.writeOffOk], [1, true], "tek istek kimliği, onay alanı");
    esit([await o.bakiye(degersiz), o.satirlar(degersiz).length], [-300, satirSayisi + 1], "bakiye 300 alacaklı, tek satır");
  });

  await adim("20 Tahsilat / Ödeme'den Çek / Senet: tarih, açıklama ve tutar evrak penceresine geçer; Vade boş", async () => {
    for (const [id, kind, gun, etiket] of [[musteri, "in", "2026-11-02", "Alış Tarihi"], [tedarik, "out", "2026-11-03", "Veriliş Tarihi"]]) {
      await o.form(id, { kind });
      await o.doldur("amount", "640,00");
      await o.tarih("date", gun);
      await o.doldur("note", "kapora");
      await page.selectOption(`${UST} [name="method"]`, "cheque");
      await page.click(`${UST} form button[type="submit"]`);
      await page.waitForSelector(`${UST} [name="issueDate"]`);
      await page.waitForTimeout(500);
      esit([await o.deger("issueDate"), await o.deger("note"), await o.deger("amount"), await o.deger("dueDate")], [gun, "kapora", "640,00", ""], `${etiket}, Açıklama, Tutar, Vade`);
      ok((await o.metin(`${UST} .hof-field:has([name="issueDate"]) span`)).startsWith(etiket), etiket);
      await shot(`20-evrak-${kind}`);
      if (kind === "out") ok((await o.metin(`${UST} .hof-modal-text`)).endsWith("Çekle gider ödemesinde önce Alacak Yaz ile borcu girin, sonra çeki verin."), "Çek / Senet Ver açıklaması");
      else {
        await o.tarih("dueDate", "2027-01-10");
        await o.kaydet();
        const cek = store.get("SELECT issue_date AS gun, due_date AS vade, note, amount FROM cheques ORDER BY rowid DESC LIMIT 1");
        esit([cek.gun, cek.vade, cek.note, cek.amount], [gun, "2027-01-10", "kapora", 640], "kaydedilen evrak");
        esit(o.satirlar(musteri).filter(text => text.includes(" 640 ")).map(text => text.split(" ").at(-1)), [gun], "cari satırının tarihi");
      }
    }
  });

  await adim("21 Değişmez: Çek / Senet Al boş açılır (bugün); kayıtlı çek Düzenle kendi tarihi ve açıklaması", async () => {
    await o.kapat();
    await page.evaluate(() => void window.HOF.cheques.newFor({ direction: "in" }));
    await page.waitForSelector(`${UST} [name="issueDate"]`);
    esit([await o.deger("issueDate"), await o.deger("note"), await o.deger("dueDate")], ["2026-11-05", "", ""], "yeni evrak");
    await o.kapat();
    await page.evaluate(id => void window.HOF.cheques.open({ id }), kayitliCek.id);
    await page.click(`${MODAL} [data-cheques] [data-act="edit"]`);
    await page.waitForSelector(`${UST} [name="issueDate"]`);
    esit([await o.deger("issueDate"), await o.deger("note")], ["2026-10-07", "Ekim çeki"], "kayıtlı çek");
  });

  await adim("22 Anlık Durum: vadesi geçmiş verilen çek", async () => {
    await o.kapat();
    await page.evaluate(() => window.HOF.overview.reload());
    await page.waitForTimeout(700);
    const kutu = await o.metin("#hof-pulse");
    ok(kutu.includes("₺1.720 çek vadesi geçmiş ya da 7 gün içinde"), `Toplam Borç kutusu: ${kutu.slice(0, 260)}`);
    await shot("22-anlik-durum");
  });

  await adim("23 Nakit Akış: POS, Komisyon Tahsili; tahsile verilmiş çek 'Çek'; PDF değişmez", async () => {
    await page.evaluate(() => void window.HOF.overview.openReports("flow"));
    await page.waitForSelector(`${UST} .hof-rep-table .is-opening`);
    const satirlar = await page.$$eval(`${UST} .hof-rep-table tbody tr`, rows => rows.map(row => [...row.children].map(cell => cell.innerText.replace(/\s+/g, " ").trim())));
    const kaynak = parca => satirlar.filter(cells => (cells[2] || "").includes(parca)).map(cells => cells[1]);
    esit([kaynak("Dükkân POS"), kaynak("İade POS"), kaynak("Bankada Tahsilde")], [["POS"], ["Komisyon Tahsili"], ["Çek"]], "kaynak adları");
    await shot("23-nakit-akis");
    const pdf = await pdfText((await api.raw("GET", `${W}/overview/nakit-akisi.pdf?from=2026-11-05&to=2026-12-05`)).buffer);
    const duz = pdf.replace(/\s+/g, " ");
    esit(["POS", "Komisyon Tahsili", "Tahsildeki Çek ve Senet"].filter(ad => !duz.includes(ad)), [], `PDF'te eksik kaynak adı (${duz.slice(0, 900)})`);
  });

  await adim("24 Kayda Git: cari ve taksit kartında yazıya tıklanınca pencere kapanır, kayıt tabloda açılır", async () => {
    await page.evaluate(() => {
      const asil = window.HOF.revealRecord;
      window.acilanKayit = [];
      window.HOF.revealRecord = (...args) => (window.acilanKayit.push(args[0]), asil(...args));
    });
    for (const [ad, ac] of [["cari kartı", () => o.kart(bagli)], ["taksit kartı", async () => { await o.kapat(); await page.evaluate(id => void window.HOF.plans.open(id), taksit); await page.waitForSelector(`${MODAL} [data-plans] .hof-plan-title`); await page.waitForTimeout(400); }]]) {
      await ac();
      await page.click(`${UST} :text-is("· Kayda Git")`);
      await page.waitForTimeout(900);
      ok(!(await page.$(MODAL)), `${ad}: pencere kapandı`);
      esit((await page.evaluate(() => window.acilanKayit.splice(0))).length, 1, `${ad}: kayıt açma isteği`);
      ok((await o.metin("body")).includes("Kayıtlı Kişi"), `${ad}: kayıt tabloda`);
      await shot(`24-${ad.split(" ")[0]}`);
    }
  });

  await adim("25 Devredilmiş dosya: faturası devreden, faturası ödenmiş ve hiç faturası olmayan cari", async () => {
    let taraf = await boot({ now: { time: "2027-01-05T10:00:00+03:00", fixed: true } });
    try {
      const kur = async (name, amount) => {
        const id = (await must(name, taraf.api.post(`${W}/accounts`, { name, type: "customer", registeredOn: "2026-06-01" }))).id;
        if (amount) await must("fatura", taraf.api.post(`${W}/invoices`, { kind: "sale", accountId: id, issueDate: "2026-12-12", lines: [{ name: "Hizmet", qty: 1, unitPrice: amount, vatRate: 0 }], payment: { rest: "open" } }));
        return id;
      };
      const devreden = await kur("Devreden Müşteri", 900);
      const bos = await kur("Faturasız Müşteri", 0);
      const odenmis = await kur("Ödeyen Müşteri", 700);
      await must("tahsilat", taraf.api.post(`${W}/accounts/${odenmis}/entries`, { kind: "in", amount: 700, date: "2026-12-15", method: "cash" }));
      const { job } = await takas(taraf.api);
      ok(job.state === "done", `kurulum: devir ${job.state}`);
      taraf = await restart(taraf);
      const ofis = await loginAdmin(taraf.server);
      await createUser(taraf.server, ofis, { username: "avukat", role: "avukat" });
      // 2.5.7 1.10: devrin son günü fatura listesinden okunur; Avukat da yöneticiyle aynı cümleyi görür.
      for (const [rol, kullanici, parola] of [["yönetici", "admin", ADMIN_PASSWORD], ["avukat", "avukat", "Personel-2026!"]]) {
        const context = await o.browser.newContext({ viewport: { width: 1366, height: 900 }, locale: "tr-TR" });
        const sayfa = await context.newPage();
        await installPageClock(sayfa, taraf.server.clock);
        await sayfa.goto(`${taraf.server.base}/`);
        await sayfa.fill("#hof-auth input[name=username]", kullanici);
        await sayfa.fill("#hof-auth input[name=password]", parola);
        await Promise.all([sayfa.waitForEvent("load"), sayfa.click('#hof-auth button[type="submit"]')]);
        await sayfa.waitForSelector("#hof-sidecard", { timeout: 60000 });
        const cumle = async id => {
          await sayfa.evaluate(value => void window.HOF.accounts.open(value), id);
          await sayfa.waitForSelector(`${KART} [data-acc-invoices] .hof-empty`);
          await sayfa.waitForTimeout(600);
          return (await sayfa.textContent(`${KART} [data-acc-invoices]`)).replace(/\s+/g, " ").trim();
        };
        const uc = (await sayfa.evaluate(() => window.HOF.can("invoices.manage"))) ? " Üstteki Satış Faturası ya da Alış Faturası ile kesin." : "";
        esit(await cumle(devreden), `Bu yıl faturası yok. Geçen yıldan devreden faturası Hareketler'deki devir satırında.${uc}`, `${rol}: devreden`);
        await shot(`25-devreden-${rol === "avukat" ? "avukat" : "yonetici"}`, sayfa);
        // Kapanmış faturanın devir satırı yoktur (iddia sınaması, mali 1): devredilmiş dosyada "faturası yok" denmez, yeri söylenir; hiç faturası olmamış caride de doğru kalsın diye "varsa".
        for (const [id, ad] of [[odenmis, "ödenmiş"], [bos, "faturasız"]]) esit(await cumle(id), `Bu yıl faturası yok. Geçen yıldan faturası varsa arşivdedir.${uc}`, `${rol}: ${ad}`);
        await context.close();
      }
    } finally {
      await taraf.server.close();
    }
  });
} catch (error) {
  ok(false, `beklenmeyen hata: ${error.stack || error.message}`);
} finally {
  await o.bitir();
}
