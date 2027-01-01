// 2.5.8 ET-10 (S-258-14 = A: "Kasadan 70, bankadan 400 TL faturasız gider … İkisinde de var") — Gider Raporu faturasız giderleri de kendi adıyla gösterir.
//   Eşitlik: Toplam Gider = Gelir Tablosu'nun giderleri (E + G + H + J) + demirbaş faturası (demirbaş bilanço hesabıdır). İskonto gider değil, satış indirimidir: iki raporda da girmez.
// NASIL BOZULUR? gider iki kez sayılır (fatura + defter; Gider Ödemesi + karşılığı) · ters kaydedilen masraf kalır · komisyon valörde ikinci kez · iptal edilen fatura · kilitli dönem ·
//   ileri tarihli gider · boş dönem · kapanış maddesi · devredilmiş dosya · yetkisiz kullanıcı. Beklenen sayılar elle (ders 5); her tutar farklı (ders 59).
// HANGİ YANLIŞ KOD GEÇERDİ? Yalnız Kasa ile bankayı ekleyen → faiz, komisyon, vergi, kart satırları · 770 dışındaki hesapları unutan → 659 / 653 / 780 / 689 satırları · faturayı defterden de
//   okuyan → Elektrik 2.200 · Gider Ödemesi'nin karşılığını defterden de okuyan → toplam 9.000 fazla · ters kaydı ayrı adla yazan → Banka Masrafları 126,25 ve 'Ters Kayıt' −10,50.
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { BANK, acceptanceBase, bootBank, integrityOk, must, openPos, posInvoice, settle, ziraatPos } from "./banka-220-pos-ortak.mjs";
import { boot, rawRun } from "./banka-210-ortak.mjs";
import { at } from "./fixtures/devir-d4b2-ortak.mjs";
import { lockAndWait } from "./fixtures/donma-bekle.mjs";
import { devret } from "./fixtures/ikiz-255-ortak.mjs";
import { islemler, saat } from "./fixtures/para-254-ortak.mjs";
import { pdfText, xlsxRows } from "./fixtures/rapor-dosya-oku.mjs";
import { createUser } from "./helpers.mjs";

const RC = "/api/workspace/report-center";
const ACC = "/api/workspace/accounts";
const EKIM = { from: "2026-10-01", to: "2026-10-31" };
const kurus = text => {
  const match = /^(-|−)?([\d.]+),(\d{2}) TL$/.exec(String(text).trim());
  assert.ok(match, `tutar okunamadı: ${text}`);
  return (match[1] ? -1 : 1) * Number(match[2].replaceAll(".", "") + match[3]);
};
const GIDER_KALEMLERI = ["Faaliyet Giderleri (−)", "Diğer Faaliyetlerden Olağan Gider ve Zararlar (−)", "Finansman Giderleri (−)", "Olağandışı Gider ve Zararlar (−)"];

describe("2.5.8 ET-10 — Gider Raporu faturasız gideri de gösterir", () => {
  let ctx;
  let api;
  let base;
  let ziraat;
  let garanti;
  const ids = {};
  const rapor = (query, format = "") => (format ? api.raw("GET", `${RC}/gider-raporu/${format}?${new URLSearchParams(query)}`) : must("Gider Raporu", api.get(`${RC}/gider-raporu?${new URLSearchParams(query)}`)));
  const satirlar = data => data.rows.map(row => [row[0], row[1], row[2], row[3], row[4], kurus(row[5])]);
  const toplam = data => kurus(data.summary.find(([ad]) => ad === "Toplam Gider")[1]);
  const gelirTablosu = async query => {
    const data = await must("Gelir Tablosu", api.get(`${RC}/gelir-tablosu?${new URLSearchParams(query)}`));
    return data.rows.filter(row => GIDER_KALEMLERI.includes(row[1])).reduce((sum, row) => sum + kurus(row.at(-1)), 0);
  };
  const fatura = (accountId, issueDate, number, unitPrice, expenseCode, vatRate = 20) =>
    must(`alış ${number}`, api.post("/api/workspace/invoices", { kind: "purchase", accountId, issueDate, number, lines: [{ name: "Gider", qty: 1, unitPrice, discountRate: 0, vatRate, goods: false, expenseCode }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true }));
  const fis = (type, amount, date, ek = {}) => must(`fiş ${type}`, api.post(`${BANK}/vouchers`, { type, accountId: ziraat, amount: String(amount), date, similarOk: true, ...ek }));
  const kayit = (cari, kind, amount, date, ek = {}) => must(`${kind} ${amount}`, api.post(`${ACC}/${cari}/entries`, { kind, amount: String(amount), date, note: "x", method: "cash", similarOk: true, cashForce: true, ...ek }));

  before(async () => {
    ctx = await bootBank();
    api = ctx.api;
    base = await acceptanceBase(ctx);
    ziraat = base.acc.ziraat.id;
    garanti = base.acc.garanti.id;
    const cari = async (name, type) => (await must(name, api.post(ACC, { name, type, registeredOn: "2026-10-01" }))).id;
    ids.ev = await cari("Ev Sahibi", "supplier");
    ids.ted = await cari("Elektrik A.Ş.", "supplier");
    ids.mus = await cari("Hasan Çınar", "customer");
    ids.sup = await cari("Batık Müşteri", "customer");
    ids.banka = await cari("Garanti BBVA A.Ş.", "supplier");
    const pos = await openPos(api, ziraatPos(ziraat));
    // Türüyle zaten yazılanlar: Gider Ödemesi, gider faturası, demirbaş faturası, KDV'li banka masrafının faturası; mal alışı gider değildir.
    await kayit(ids.ev, "out", 9000, "2026-10-02", { expense: true, expenseCode: "rent" });
    const kredi = await must("kredi hesabı", api.post(`${BANK}/accounts`, { bankName: "Garanti BBVA", name: "Ticari Kredi", kind: "loan", currency: "TRY", opening: { date: "2026-10-01", amount: "0", confirmed: true } }));
    ids.elektrik = (await fatura(ids.ted, "2026-10-03", "ELK-1", 1000, "utilities")).id;
    await fatura(ids.ted, "2026-10-03", "DMB-1", 3000, "asset");
    await must("KDV'li masraf", api.post(`${BANK}/vouchers`, { type: "fee", accountId: garanti, date: "2026-10-05", amount: "120", feeType: "eft", tax: "vat_incl", taxRate: "20", partyId: ids.banka, invoiceNo: "GB-1" }));
    await must("mal alışı", api.post("/api/workspace/invoices", { kind: "purchase", accountId: ids.ted, issueDate: "2026-10-03", number: "MAL-1", lines: [{ itemId: base.urunA.id, name: "Ürün A", qty: 2, unitPrice: 700, discountRate: 0, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true }));
    // Faturasız öbür giderler.
    await must("Kasa çıkışı", api.post("/api/workspace/cash", { kind: "out", amount: "70", date: "2026-10-02", description: "Kargo", cashForce: true }));
    await kayit(ids.mus, "debt", 5000, "2026-10-02");
    await kayit(ids.mus, "credit", 50, "2026-10-02");
    await kayit(ids.mus, "credit", 30, "2026-10-02", { reason: "discount" });
    await fis("other_out", 400, "2026-10-05", { description: "Aidat" });
    await fis("fee", "10,50", "2026-10-05", { feeType: "eft", tax: "bsmv_incl" });
    const hatali = await fis("fee", "10", "2026-10-05", { feeType: "havale", tax: "bsmv_excl" });
    await must("ters kayıt", api.post(`${BANK}/events/${encodeURIComponent(hatali.id)}/reverse`, { reason: "Hatalı" }));
    await must("ücretli transfer", api.post(`${BANK}/transfers`, { accountId: ziraat, toAccountId: garanti, amount: "2.000", date: "2026-10-06", feeAmount: "5", feeTax: "bsmv_excl", feeType: "eft", channel: "eft" }));
    await fis("interest_out", 35, "2026-10-06");
    await fis("loan_draw", "10.000", "2026-10-06", { accountId: garanti, loanAccountId: kredi.id });
    await fis("loan_repay", "1.000", "2026-10-07", { accountId: garanti, loanAccountId: kredi.id, interestAmount: "110" });
    await must("vergi ödemesi", api.post("/api/workspace/tax/payments", { way: "bank", accountId: ziraat, date: "2026-10-07", taxType: "other", amount: "600", lateAmount: "45", exceedOk: true }));
    await must("Kasa'dan vergi", api.post("/api/workspace/tax/payments", { way: "cash", date: "2026-10-07", taxType: "other", amount: "300", lateAmount: "15", exceedOk: true, cashForce: true }));
    // POS: 10.000 tek çekim %2,5 → kesinti 250.
    await must("POS'lu fatura", posInvoice(api, { accountId: base.abc.id, itemId: base.urunB.id, qty: 10, unitPrice: 1000, date: "2026-10-08", posId: pos.id }));
    await kayit(ids.sup, "debt", 220, "2026-10-02");
    await must("şüpheli", api.post(`${ACC}/${ids.sup}/doubtful`, { amount: "220", date: "2026-10-07", reason: "other" }));
    const { records } = await must("şüpheli kayıtlar", api.get(`${ACC}/${ids.sup}/doubtful`));
    await must("değersiz", api.post(`${ACC}/${ids.sup}/doubtful/${records[0].id}/write-off`, { amount: "220", date: "2026-10-08" }));
  });
  after(() => ctx?.server.close());

  const BEKLENEN = [
    ["Ekim 2026", "Kira", "770", "0", "1", 900000],
    ["Ekim 2026", "Demirbaş (Bilgisayar, Mobilya, Cihaz)", "255", "1", "0", 300000],
    ["Ekim 2026", "Elektrik, Su ve Doğalgaz", "770", "1", "0", 100000],
    ["Ekim 2026", "Diğer Gider", "659", "0", "0", 40000],
    ["Ekim 2026", "POS ve Ödeme Kuruluşu Komisyonları", "653", "0", "0", 25000],
    ["Ekim 2026", "Değersiz Alacak", "659", "0", "0", 22000],
    ["Ekim 2026", "Finansman Gideri (Faiz, Kredi, Leasing, Faktoring)", "780", "0", "0", 14500],
    ["Ekim 2026", "Banka Masrafları", "770", "1", "0", 11575],
    ["Ekim 2026", "Kasa Çıkışı", "770.90", "0", "0", 7000],
    ["Ekim 2026", "Vergi Gecikme Zammı", "689", "0", "0", 6000],
    ["Ekim 2026", "Alacak Yaz", "770.90", "0", "0", 5000],
  ];

  it("her gider kendi adıyla, bir kez; Toplam Gider = Gelir Tablosu giderleri + demirbaş", async () => {
    const data = await rapor(EKIM);
    assert.deepEqual(satirlar(data), BEKLENEN);
    const beklenen = BEKLENEN.reduce((sum, row) => sum + row[5], 0);
    assert.equal(toplam(data), beklenen);
    assert.equal(kurus(data.footer[5]), beklenen, "TOPLAM satırı");
    assert.equal(await gelirTablosu(EKIM), beklenen - 300000, "Gelir Tablosu + demirbaş");
    assert.match(String(data.notes), /^Demirbaş, Gelir Tablosu'nda gider değildir; iptal edilen faturayı/);
    await integrityOk(api, "giderler");
  });

  it("boş dönem, tek kayıtlı dönem, tek gün, Tüm Zamanlar", async () => {
    for (const query of [{ from: "2026-09-01", to: "2026-09-30" }, { from: "2025-01-01", to: "2025-12-31" }]) {
      const bos = await rapor(query);
      assert.deepEqual([bos.rows, toplam(bos), await gelirTablosu(query)], [[], 0, 0]);
    }
    const gun = { from: "2026-10-05", to: "2026-10-05" };
    assert.deepEqual(satirlar(await rapor(gun)).map(row => [row[1], row[5]]), [["Diğer Gider", 40000], ["Banka Masrafları", 11050]], "5 Ekim: aidat; masraf 10,50 + faturalı 100 (ters kaydedilen 10,50 yok)");
    assert.equal(await gelirTablosu(gun), 51050);
    assert.equal((await rapor(gun)).notes, undefined, "demirbaş ve iptal yokken not yok");
    assert.equal(toplam(await rapor(EKIM)), 1431075);
    assert.equal(toplam(await rapor({ preset: "all" })), 1431075);
  });

  it("PDF ve Excel ekranla aynı satırları yazar", async () => {
    const pdf = pdfText((await rapor(EKIM, "pdf")).buffer);
    const excel = xlsxRows((await rapor(EKIM, "xlsx")).buffer).map(row => row.map(String));
    for (const [ad, tutar, sayi] of [["Kasa Çıkışı", "70,00 TL", 70], ["Diğer Gider", "400,00 TL", 400], ["Vergi Gecikme Zammı", "60,00 TL", 60], ["TOPLAM", "14.310,75 TL", 14310.75]]) {
      assert.ok(pdf.includes(ad) && pdf.includes(tutar), `PDF: ${ad} ${tutar}`);
      assert.ok(excel.some(row => row.includes(ad) && (row.includes(tutar) || row.includes(String(sayi)))), `Excel: ${ad} ${tutar}`);
    }
  });

  it("iptal edilen gider faturası: aynı ayda iki raporda da yok", async () => {
    await must("iptal", api.post(`/api/workspace/invoices/${ids.elektrik}/cancel`, { reason: "hatalı", force: true, cashForce: true, stockForce: true }));
    const data = await rapor(EKIM);
    assert.ok(!data.rows.some(row => row[1].startsWith("Elektrik")));
    assert.equal(toplam(data), 1331075);
    assert.equal(await gelirTablosu(EKIM), 1031075);
  });

  it("eski sürümde Kasa'dan bankayla / kartla yazılmış gider kendi adıyla", async () => {
    ctx.server.clock.set("2026-11-03T10:00:00+03:00");
    for (const [method, amount] of [["bank", "11"], ["card", "12"]]) {
      const kasa = await must("Kasa çıkışı", api.post("/api/workspace/cash", { kind: "out", amount, date: "2026-11-03", description: method, cashForce: true }));
      rawRun(ctx.db, "UPDATE cash_entries SET method = ? WHERE id = ?", method, kasa.id);
    }
    const kasim = { from: "2026-11-01", to: "2026-11-30" };
    assert.deepEqual(satirlar(await rapor(kasim)).map(row => [row[1], row[5]]), [["Kredi Kartı ile Ödeme", 1200], ["Banka ile Ödeme", 1100]]);
    assert.equal(await gelirTablosu(kasim), 2300);
  });

  it("POS'un parası bankaya geçince komisyon ikinci kez yazılmaz; kilitli Ekim'de satırlar aynı (donmuş defterden)", async () => {
    const once = satirlar(await rapor(EKIM));
    ctx.server.clock.set("2026-11-15T10:00:00+03:00");
    await settle(api);
    assert.deepEqual(satirlar(await rapor(EKIM)), once);
    await lockAndWait(api.client, "2026-10-31");
    assert.deepEqual(satirlar(await rapor(EKIM)), once);
    assert.equal(await gelirTablosu(EKIM), 1031075);
  });

  it("yetki: Finans Raporları olmayan 403; olan (muhasebe) görür", async () => {
    const url = `${RC}/gider-raporu?${new URLSearchParams(EKIM)}`;
    const personel = await createUser(ctx.server, api.client, { username: "gider-yok", role: "personel" });
    assert.equal((await personel.get(url)).status, 403);
    const muhasebe = await createUser(ctx.server, api.client, { username: "gider-var", role: "muhasebe" });
    assert.equal((await muhasebe.get(url)).status, 200);
  });

  it("ileri tarihli gider (saati ileri kalmış bilgisayarda girilmiş) yalnız kendi döneminde", async () => {
    ctx.server.clock.set("2026-12-10T10:00:00+03:00");
    await must("ileri tarihli Kasa çıkışı", api.post("/api/workspace/cash", { kind: "out", amount: "25", date: "2026-12-10", description: "İleri", cashForce: true }));
    ctx.server.clock.set("2026-11-15T10:00:00+03:00");
    const aralik = { from: "2026-12-01", to: "2026-12-31" };
    assert.deepEqual(satirlar(await rapor(aralik)), [["Aralık 2026", "Kasa Çıkışı", "770.90", "0", "0", 2500]]);
    assert.equal(await gelirTablosu(aralik), 2500);
    assert.equal(toplam(await rapor(EKIM)), 1331075);
  });
});

describe("2.5.8 ET-10 — devredilmiş dosya ve arşiv yılı", () => {
  it("geçen yılın giderleri yalnız arşivde, yeni yılınkiler yalnız yeni dosyada; kapanış ve açılış maddeleri gider yazılmaz", async () => {
    const s = saat("2026-12-10");
    const side = await boot({ now: s.now });
    try {
      const company = (await side.api.post("/api/companies", { name: "Devreden" })).data.company.id;
      const yeni = islemler(side.api, company);
      const arsiv = islemler(side.api, company, url => `${at(url, company)}&hofArchive=2026`);
      const cari = await yeni.cari("Hasan Çınar");
      const kasa = (amount, date) => yeni.ok("Kasa çıkışı", side.api.post(yeni.w("cash"), { kind: "out", amount: String(amount), date, description: "Kargo", cashForce: true }));
      await yeni.kayit(cari, "debt", 900, "2026-12-01");
      await yeni.kayit(cari, "credit", 40, "2026-12-02");
      await kasa(70, "2026-12-03");
      s.gun("2027-01-05");
      await devret(side.api, company);
      await kasa(25, "2027-01-05");
      const oku = async (q, yil) => {
        const aralik = `from=${yil}-01-01&to=${yil}-12-31`;
        const rapor = await q.rapor("gider-raporu", aralik);
        const gelir = await q.rapor("gelir-tablosu", aralik);
        return [rapor.rows.map(row => [row[1], kurus(row[5])]), gelir.rows.filter(row => GIDER_KALEMLERI.includes(row[1])).reduce((sum, row) => sum + kurus(row.at(-1)), 0)];
      };
      assert.deepEqual(await oku(arsiv, 2026), [[["Kasa Çıkışı", 7000], ["Alacak Yaz", 4000]], 11000], "arşiv yılı");
      assert.deepEqual(await oku(yeni, 2027), [[["Kasa Çıkışı", 2500]], 2500], "yeni yıl");
      assert.deepEqual((await oku(yeni, 2026))[0], [], "yeni dosyada geçen yıl");
    } finally {
      await side.server.close();
    }
  });
});
