// 2.5.5 go-ekran — KABUL, EKRANDAN (2. bölüm; 23.12.2026'da eklenen maddeler, iş emri 3.11–3.12, hücre 20–25): evrak penceresine tarih ve açıklama, Anlık Durum'un çek yazısı, Nakit Akış'ın kaynak adları, Kayda Git, devredilmiş caride Faturalar cümlesi.
// Ortak satırlar gunluk paketinin betiklerinden (kabul-ortak.mjs, ekran-ortak.mjs). Beklenenler karar metninden ELLE; sonuç ekrandan VE veri tabanından.
import { ac, defter, imp, kalem } from "../gunluk/kabul-ortak.mjs";
import { BNK, browser, cek, kapat, kimlik, oturumAc, UST, MODAL, W, yazi } from "../gunluk/ekran-ortak.mjs";
const { pdfText } = await imp("test/fixtures/rapor-dosya-oku.mjs");
const BUGUN_TUTMAZ = ["G20-1", "G20-2", "G20-3", "G22-1", "G23-1", "G24-1", "G24-2", "G25-1"];
const D = defter(BUGUN_TUTMAZ), { hucre, bolum } = D;
const parca = new Set((process.env.BOLUM || "").split(",").filter(Boolean)), B = (no, fn) => (!parca.size || parca.has(no) ? bolum(no, fn) : null);

// 20–21) Tahsilat / Ödeme formu → evrak penceresi. Bugün 08.12.2026.
await B("20", async tut => {
  const x = await ac("2026-12-08"); tut(x);
  const M = await x.cari("Çekle Ödeyen"), T = await x.cari("Vadi İçecek", "supplier");
  await x.ok("borç", x.api.post(`${W}/accounts/${M}/entries`, { kind: "debt", amount: "2000", date: "2026-11-02", note: "Satış" })); await x.ok("alacak", x.api.post(`${W}/accounts/${T}/entries`, { kind: "credit", amount: "2000", date: "2026-11-02", note: "Alış", similarOk: true }));
  const p = await oturumAc(x), alan = ad => p.locator(`${UST} [name="${ad}"]`), deger = ad => alan(ad).inputValue();
  /** Cari kartından formu açar, tarih, tutar ve açıklamayı yazar, yol Çek / Senet, kaydeder; evrak penceresi açılana kadar bekler. */
  const evrak = async (C, ad, tarih, tutar, not) => {
    await kapat(p); await p.evaluate(id => window.HOF.accounts.open(id), C); await p.locator(UST).getByRole("button", { name: ad, exact: true }).click(); await alan("amount").waitFor();
    await alan("amount").click(); await p.keyboard.press("Control+A"); await p.keyboard.type(tutar, { delay: 25 }); await p.keyboard.press("Tab");
    if (tarih) { await alan("date").fill(tarih); await p.keyboard.press("Tab"); } if (not) await alan("note").fill(not);
    await p.selectOption(`${UST} [name="method"]`, "cheque"); await p.locator(`${UST} button[type="submit"]`).click(); await p.locator(`${UST} [name="dueDate"]`).waitFor();
  };
  const oku4 = async () => [await deger("issueDate"), await deger("note"), (await deger("amount")).replace(/,00$/, ""), await deger("dueDate")];
  await evrak(M, "+ Tahsilat", "2026-11-12", "640", "kapora"); await cek(p, "g20-tahsilat");
  await hucre("G20-1", "Tahsilat 640, 12.11.2026, 'kapora': evrak penceresinde Alış Tarihi 12.11, Açıklama, tutar; Vade boş (bugün Alış Tarihi 08.12 ve açıklama boş)", ["2026-11-12", "kapora", "640", ""], oku4);
  await alan("dueDate").fill("2027-01-10"); await p.keyboard.press("Tab"); await alan("serialNo").fill("KP-1"); const n = await p.locator(MODAL).count(); await p.locator(`${UST} button[type="submit"]`).click(); await p.waitForFunction(([s, k]) => document.querySelectorAll(s).length < k, [MODAL, n]);
  await hucre("G20-2", "vadesi yazılıp kaydedilince cari satırının tarihi 12.11.2026, açıklamasında 'kapora'", ["2026-11-12", true], () => { const r = x.store.get("SELECT e.date, c.note AS cnote FROM account_entries e JOIN cheques c ON c.id = e.source_id OR c.serial_no = 'KP-1' WHERE e.account_id = ? AND e.source LIKE 'cheque%' ORDER BY e.rowid DESC LIMIT 1", M); return [r?.date, /kapora/.test(r?.cnote || "")]; });
  await evrak(T, "− Ödeme", "2026-11-13", "720", "kasım alışı"); await cek(p, "g20-odeme");
  await hucre("G20-3", "Ödeme 720, 13.11.2026, 'kasım alışı': Veriliş Tarihi 13.11, Açıklama, tutar; Vade boş", ["2026-11-13", "kasım alışı", "720", ""], oku4);
  await evrak(M, "+ Tahsilat", "", "150", "");
  await hucre("G20-4", "tarih ve açıklama yazılmazsa Alış Tarihi bugün, Açıklama boş (DEĞİŞMEZ)", ["2026-12-08", "", "150", ""], oku4);
  // 21) Çek / Senet sayfasından yeni evrak ve kayıtlı evrakı düzenleme.
  await kapat(p); await p.evaluate(() => window.HOF.cheques.newFor({ direction: "in" })); await alan("issueDate").waitFor();
  await hucre("G21-1", "Çek / Senet Al (sayfadan): Alış Tarihi bugün, Açıklama ve tutar boş (DEĞİŞMEZ)", ["2026-12-08", "", "", ""], oku4);
  const c = await x.ok("çek", x.api.post(`${W}/cheques`, { direction: "in", instrument: "cheque", amount: "310", issueDate: "2026-11-20", dueDate: "2027-02-05", serialNo: "KY-9", bank: "Akbank", accountId: M, note: "eski not" })); const cid = (c.cheque || c).id;
  await kapat(p); await p.evaluate(id => window.HOF.cheques.open({ id }), cid); await p.locator(UST).getByRole("button", { name: "Düzenle", exact: true }).first().click(); await alan("serialNo").waitFor(); await cek(p, "g21-duzenle");
  await hucre("G21-2", "kayıtlı çek Düzenle: çekin KENDİ tarihi ve açıklaması (varsayılanı öne alan kod kırmızı; DEĞİŞMEZ)", ["2026-11-20", "eski not", "2027-02-05"], async () => [await deger("issueDate"), await deger("note"), await deger("dueDate")]);
  await hucre("G21-3", "sayfa hatası yok (DEĞİŞMEZ)", [], () => p.hatalar); await p.context().close();
});

// 22–23) Anlık Durum'un çek yazısı ve Nakit Akış'ın kaynak adları.
await B("22", async tut => {
  const x = await ac("2026-12-08"); tut(x); const T = await x.cari("Vadi İçecek", "supplier"), M = await x.cari("POS'la Ödeyen");
  const zir = (await x.ok("Ziraat", x.api.post(`${BNK}/accounts`, { bankName: "Ziraat", name: "Vadesiz", kind: "demand", currency: "TRY", useCheque: true, opening: { date: "2026-11-02", amount: "5000", confirmed: true } }))); const hesap = (zir.account || zir).id;
  await x.ok("pos izni", x.api.put(`${BNK}/accounts/${hesap}`, { usePos: true })).catch(() => null);
  const pos = await x.ok("POS", x.api.post(`${BNK}/pos`, { name: "Ziraat POS", bankAccountId: hesap, kind: "physical", providerKind: "bank", tax: "bsmv_incl", valorRule: "business", valorDays: 1, installmentPayout: "monthly", provisionDays: 0, refundCommission: "none", merchantNo: "1", terminalNo: "2", validFrom: "2026-10-01", rates: [{ installments: 1, rate: "2,5" }, { installments: 3, rate: "3,5" }] })); const posId = (pos.pos || pos).id;
  await x.ok("çek ver", x.api.post(`${W}/cheques`, { direction: "out", instrument: "cheque", amount: "1720", issueDate: "2026-11-10", dueDate: "2026-11-30", serialNo: "VR-1", accountId: T }));
  // POS satışı (8.12 → geçiş 9.12), taksitli POS'lu fatura 7.12'de kesilip 8.12'de iptal (komisyon ayrıca çekilir), tahsile verilmiş çek (vade 20.12).
  await x.ok("POS tahsilatı", x.api.post(`${W}/accounts/${M}/entries`, { kind: "in", amount: "1000", date: "2026-12-08", method: "card", posId, posInstallments: 1, note: "", similarOk: true }));
  const f = kimlik(await x.fatura("sale", M, "2026-12-07", [kalem(12000, { vatRate: 0 })], { payment: { cash: [{ amount: 12000, method: "card", posId, posInstallments: 3, date: "2026-12-07" }], cheques: [], endorse: [], rest: "open" } })); await x.ok("ertesi gün iptal", x.iptal(f));
  const c = await x.ok("çek al", x.api.post(`${W}/cheques`, { direction: "in", instrument: "cheque", amount: "450", issueDate: "2026-11-12", dueDate: "2026-12-20", serialNo: "AL-1", bank: "Akbank", accountId: M })); await x.ok("tahsile ver", x.api.post(`${W}/cheques/${(c.cheque || c).id}/actions`, { action: "bank-deposit", date: "2026-12-08", bankAccountId: hesap }));
  const p = await oturumAc(x);
  // ANLIK DURUM kartı yalnız kendi sayfasında (tabloyu yükleyen dosyada başlık satırının üstünde) çizilir; boş dosyada tablo küçültülmüş sayfa açılır → kart sayfaya eklenene kadar beklenir, açık hâli okunur.
  await p.waitForSelector("#hof-pulse", { state: "attached", timeout: 15000 }); await p.evaluate(() => { const k = document.querySelector("#hof-pulse"); if (k.classList.contains("is-collapsed")) k.querySelector(".hof-pulse-toggle").click(); });
  await p.waitForTimeout(300); await cek(p, "g22-anlik-durum");
  await hucre("G22-1", "vadesi 8 gün geçmiş 1.720 TL'lik verilen çek: '₺1.720 çek vadesi geçmiş ya da 7 gün içinde' (bugün '7 gün içinde')", true, async () => /₺\s?1\.720 çek vadesi geçmiş ya da 7 gün içinde/.test((await p.locator("#hof-pulse").textContent()).replace(/\s+/g, " ")));
  await p.evaluate(() => window.HOF.overview.openReports("flow")); await p.waitForFunction(s => document.querySelectorAll(`${s} .hof-rep-src`).length > 2, UST, { timeout: 9000 }); await cek(p, "g23-nakit-akis");
  const ekran = async () => [...new Set(await p.$$eval(`${UST} .hof-rep-src`, n => n.map(e => e.textContent.trim())))];
  await hucre("G23-1", "Nakit Akış satırlarında 'POS', 'Komisyon Tahsili'; tahsile verilmiş çek 'Çek' olarak KALIR (2.2.0 kararı); 'pos', 'posFee', 'deposit' yok", [true, true, true, false], async () => { const e = await ekran(); return ["POS", "Komisyon Tahsili", "Çek"].map(ad => e.includes(ad)).concat(e.some(ad => /^(pos|posFee|posBlocked|deposit)$/.test(ad))); });
  await hucre("G23-2", "PDF aynı üç adı yazar (DEĞİŞMEZ)", [true, true, true], async () => { const r = await x.api.raw("GET", `${W}/overview/nakit-akisi.pdf?from=2026-12-08&to=2027-01-07`); const t = pdfText(r.buffer).replace(/\s+/g, " "); return ["POS", "Komisyon Tahsili", "Tahsildeki Çek ve Senet"].map(ad => t.includes(ad)); });
  await hucre("G23-3", "sayfa hatası yok (DEĞİŞMEZ)", [], () => p.hatalar); await p.context().close();
});

// 24) Kayda Git: caride ve taksit kartında.
await B("24", async tut => {
  const x = await ac("2026-12-08"); tut(x);
  const h = await x.ok("yükle", x.api.post(`${W}/dataset/stage`, { kind: "excel", fileName: "dosyalar.xlsx", sheets: [{ name: "Dosyalar", matrix: [["DOSYA NO", "MÜŞTERİ", "AÇIKLAMA"], ["2026/11", "Ayşe Kaya", "ilk görüşme"], ["2026/12", "Mert Can", "evrak"]] }] })); await x.ok("uygula", x.api.post(`${W}/dataset/commit`, { stageId: h.stageId, mode: "replace" }));
  const C = (await x.ok("cari", x.api.post(`${W}/accounts`, { name: "Mert Can", type: "customer", registeredOn: "2026-01-01", caseKey: "2026/12", caseTitle: "2026/12 · Mert Can", similarOk: true, force: true }))).id;
  const kart = await x.ok("kart", x.api.post(`${W}/plans`, { name: "Mert Can", registeredOn: "2026-12-01", total: "900", accountId: C, mode: "auto", count: 3, firstDue: "2026-12-20", everyMonths: 1, caseKey: "2026/12", caseTitle: "2026/12 · Mert Can" })); const plan = (kart.plan || kart).id;
  const p = await oturumAc(x);
  const git = async () => { await p.locator(UST).getByText(/Kayda [Gg]it/).last().click({ timeout: 4000 }); await p.waitForFunction(() => document.querySelector(".detail-panel")?.dataset.hofKey === "2026/12", null, { timeout: 4000 }).catch(() => null); return [await p.locator(MODAL).count(), await p.evaluate(() => document.querySelector(".detail-panel")?.dataset.hofKey || "")]; };
  await p.evaluate(id => window.HOF.accounts.open(id), C); await p.locator(UST).getByRole("button", { name: "Alacak Yaz", exact: true }).waitFor(); await cek(p, "g24-cari");
  await hucre("G24-1", "cari kartında 'Kayda Git' yazısına tıklanınca pencere kapanır, kayıt açılır", [0, "2026/12"], git);
  await kapat(p); await p.reload(); await p.waitForSelector("#hof-sidecard", { timeout: 30000 }); await p.evaluate(id => window.HOF.plans.open(id), plan); await p.locator(UST).getByText("Tablodaki Kayıt").waitFor(); await cek(p, "g24-taksit");
  await hucre("G24-2", "taksit kartında da", [0, "2026/12"], git);
  await hucre("G24-3", "sayfa hatası yok (DEĞİŞMEZ)", [], () => p.hatalar); await p.context().close();
});

// 25) Devredilmiş dosyada Faturalar bölümü boş caride.
await B("25", async tut => {
  let x = await ac("2026-12-09"); tut(x); const A = await x.cari("Devreden Faturalı"), F = await x.cari("Faturasız Cari");
  await x.fatura("sale", A, "2026-11-10", [kalem(1200, { vatRate: 0 })], { payment: { cash: [], cheques: [], endorse: [], rest: "open", dueDate: "2027-01-20" } }); await x.kayit(F, "debt", 300, "2026-11-10");
  x.git("2027-01-05"); x = await x.devret("2027-01-05"); tut(x); const p = await oturumAc(x);
  const cumle = async id => { await kapat(p); await p.evaluate(i => window.HOF.accounts.open(i), id); await p.locator(UST).getByRole("button", { name: "Alacak Yaz", exact: true }).waitFor(); await p.waitForFunction(s => /faturası yok|Hareketler/.test(document.querySelector(s)?.innerText || ""), UST, { timeout: 5000 }).catch(() => null); await p.waitForTimeout(700); return yazi(p, UST); };
  const a = await cumle(A); await cek(p, "g25-devreden"); const f = await cumle(F);
  await hucre("G25-1", "geçen yıldan açık faturası devreden cari: 'Bu yıl faturası yok. Geçen yıldan devreden faturası Hareketler'deki devir satırında.'", [true, false], () => [/Bu yıl faturası yok\. Geçen yıldan devreden faturası Hareketler['’]deki devir satırında\./.test(a), /Bu carinin faturası yok/.test(a)]);
  await hucre("G25-2", "hiç faturası olmayan caride 'Bu carinin faturası yok.' (DEĞİŞMEZ)", [true, false], () => [/Bu carinin faturası yok\./.test(f), /Geçen yıldan devreden/.test(f)]);
  await hucre("G25-3", "sayfa hatası yok (DEĞİŞMEZ)", [], () => p.hatalar); await p.context().close();
});
await browser.close();
process.exit(D.bitir());
