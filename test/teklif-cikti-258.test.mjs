// 2.5.8 Teklif ve sipariş çıktısı (kural 17, 18; S-258-4): belge PDF / Excel, liste PDF / Excel; fatura çıktısı değişmez.
// "NASIL BOZULUR?": 1) fatura / fiş / makbuz / proforma PDF'i değişir; 2) "Yalnız Tabela Adı" seçiliyken telefon ve e-posta düşer; 3) Tabela Adı boşken başlık adsız kalır; 4) teklifte "Müşteri Fişi",
// "Ödenecek Tutar" ya da imza kutusu yazar; 5) dövizli teklifte TL işareti ya da TL karşılığı çıkar; 6) Excel'de tutar metindir, toplanmaz; 7) 500 kalemde satır ya da toplam kaybolur, uzun koşul sayfadan
// taşar; 8) listede TL ile döviz tek TOPLAM'da toplanır; 9) çıktı almak veri tabanına yazar.
// ESKİ KODDA (5e0fc9d3e) KIRMIZI: teklif uçları yok (404). Fatura özetleri eski kodda da YEŞİLDİR (değişmediğinin kanıtı).
// DERS 59 — HANGİ YANLIŞ KOD GEÇERDİ? Başlığa her ayarda unvanı basan: tabela ile unvan farklı yazılır, "yalnız tabela"da unvanın geçmediği sınanır. Excel'i metin yazan: hücreler typeof number beklenir.
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { invoicePdf } from "../server/lib/invoice-pdf.mjs";
import { pdfText, xlsxSheets } from "./banka-210-ortak.mjs";
import { T, W, bekle, kur } from "./fixtures/teklif-258.mjs";
import { LOGO, ozetler } from "./fixtures/teklif-fatura-ornek.mjs";

let k;
const pdf = async (url, client = k.admin) => {
  const response = await client.raw("GET", `${T}${url}`);
  assert.equal(response.status, 200, response.buffer.toString("utf8").slice(0, 300));
  return { text: pdfText(response.buffer), buffer: response.buffer, name: decodeURIComponent(response.headers.get("content-disposition") || "") };
};
const xlsx = async url => xlsxSheets((await k.admin.raw("GET", `${T}${url}`)).buffer);
before(async () => {
  k = await kur();
  bekle(await k.admin.put(`${W}/invoices/settings`, { seller: { name: "Örnek Mobilya San. Tic. Ltd. Şti.", taxOffice: "Kadıköy", taxNo: "1234567890", address: "Bağdat Cad. 1", district: "Kadıköy", city: "İstanbul", phone: "0216 111 22 33", email: "bilgi@ornek.example", logo: LOGO } }));
});
after(() => k?.server.close());

it("fatura, fiş, makbuz, proforma, alış ve iade PDF'i önceki kodla aynı", () => {
  assert.deepEqual(ozetler(invoicePdf), {
    "Müşteri Fişi": "f53a00287fc755f1fa5da825",
    Proforma: "acac012b10c5f1617f6d4965",
    "e-Arşiv, iskontolu, kodlu, 60 kalem": "83775b00ae52353ee8cfbc4d",
    "e-Fatura, döviz, tevkifat": "293a9e2cd7fbb1a2928d997d",
    "e-SMM": "6a999a374ba99d0d0616e5d1",
    "Alış Kaydı": "0066d565aee310ec101cc5a3",
    "İptal + iade": "e9f81566cca00db6d0bdbdd8",
  });
});

describe("belge", () => {
  it("başlık üç ayarda: Tabela Adı boş → unvan; yalnız tabela → unvan yok; tabela ve firma → ikisi; iletişim hepsinde; imza kutusu yok", async () => {
    const t = await k.teklif({ party: { name: "Yıldız İnşaat", contact: "Ayşe Hanım" }, paymentTerms: "%50 peşin", deliveryTerms: "Montaj dahil", note: "Renk ceviz" });
    const ayar = async reportHeader => {
      bekle(await k.admin.put(`${W}/invoices/settings`, { reportHeader }));
      const { text, buffer } = await pdf(`/${t.id}/belge.pdf`);
      for (const beklenen of ["0216 111 22 33", "bilgi@ornek.example", "Bağdat Cad. 1", "1234567890"]) assert.ok(text.includes(beklenen), `${JSON.stringify(reportHeader)}: ${beklenen}`);
      assert.ok(buffer.includes("/Subtype /Image"), "logo");
      // WhatsApp ve e-posta metninin imzası belgenin başlığındaki addır.
      assert.equal(bekle(await k.admin.get(`${T}/meta`)).sellerName, reportHeader.signName || "Örnek Mobilya San. Tic. Ltd. Şti.");
      return [text.includes("Ceviz Atölye"), text.includes("Örnek Mobilya San. Tic. Ltd. Şti.")];
    };
    assert.deepEqual(await ayar({ signName: "", mode: "sign" }), [false, true]);
    assert.deepEqual(await ayar({ signName: "Ceviz Atölye", mode: "sign" }), [true, false]);
    assert.deepEqual(await ayar({ signName: "Ceviz Atölye", mode: "full" }), [true, true]);
    const { text, name } = await pdf(`/${t.id}/belge.pdf`);
    for (const beklenen of ["FİYAT TEKLİFİ", t.number, "25.01.2027", "Yetkili: Ayşe Hanım", "Genel Toplam", "Ödeme Koşulu: %50 peşin", "Teslim: Montaj dahil", "Not: Renk ceviz", "Bu teklif 25.01.2027 tarihine kadar geçerlidir.", "Yalnız On Sekiz Bin Türk Lirası"]) assert.ok(text.replace(/\s+/g, " ").includes(beklenen), beklenen);
    for (const yasak of ["TESLİM ALAN", "DÜZENLEYEN", "Ödenecek Tutar", "MÜŞTERİ FİŞİ", "bağlayıcı", "resmî fatura"]) assert.ok(!text.includes(yasak), yasak);
    assert.match(name, /TKF2027000001 Yıldız İnşaat\.pdf/);
  });
  it("sipariş formu: kendi başlığı, teslim tarihi, doğduğu teklif; geçerlilik cümlesi yok", async () => {
    const t = await k.teklif({ party: { name: "Sipariş Müşterisi" }, deliveryDate: "2027-02-01" });
    const { order } = bekle(await k.admin.post(`${T}/${t.id}/accept`, {}));
    const text = (await pdf(`/${order.id}/belge.pdf`)).text.replace(/\s+/g, " ");
    for (const beklenen of ["SİPARİŞ FORMU", order.number, "01.02.2027", t.number]) assert.ok(text.includes(beklenen), beklenen);
    assert.ok(!text.includes("geçerlidir"));
  });
  it("döviz: tutarlar kendi para biriminde, TL karşılığı satırı yok; kur teklifte saklanan", async () => {
    const t = await k.teklif({ currency: "USD", rate: 41.2345 });
    const { text } = await pdf(`/${t.id}/belge.pdf`);
    assert.match(text, /18\.000,00 USD/);
    assert.match(text, /USD · 41,2345/);
    assert.ok(!/₺|TL Karşılığı|000,00 TL/.test(text));
    const rows = (await xlsx(`/${t.id}/belge.xlsx`)).Teklif;
    assert.deepEqual(rows.find(row => row.includes("Genel Toplam")).at(-1), 18000);
    assert.ok(rows.some(row => row.includes("Tutar (USD)")));
  });
  it("Excel: tutarlar gerçek sayı; satır toplamı = matrah; başlık ve koşullar yazar", async () => {
    // 4 × 500 = 2.000 − %10 = 1.800,00 (KDV 360,00); 3 × 100 = 300,00 (KDV %10 30,00). Matrah 2.100,00; genel toplam 2.490,00.
    const t = await k.teklif({ paymentTerms: "Peşin", lines: [{ name: "Masa", qty: 4, unitPrice: 500, vatRate: 20, discountRate: 10 }, { name: "Sandalye", qty: 3, unitPrice: 100, vatRate: 10, description: "Ceviz" }] });
    const rows = (await xlsx(`/${t.id}/belge.xlsx`)).Teklif;
    const head = rows.findIndex(row => row[0] === "Sıra");
    const at = rows[head].indexOf("Tutar (TL)");
    const satirlar = rows.slice(head + 1, head + 3).map(row => row[at]);
    assert.deepEqual(satirlar, [1800, 300]);
    const ek = ad => rows.find(row => row.includes(ad))?.[at];
    assert.deepEqual(["Toplam İskonto", "Matrah (KDV Hariç)", "KDV %10", "KDV %20", "Genel Toplam"].map(ek), [200, 2100, 30, 360, 2490]);
    const metin = rows.flat().join("\n");
    for (const beklenen of ["FİYAT TEKLİFİ", `Teklif No: ${t.number}`, "Sayın Yıldız İnşaat", "Ödeme Koşulu: Peşin", "Ceviz"]) assert.ok(metin.includes(beklenen), beklenen);
  });
  it("500 kalem ve uzun not: her kalem bir kez, toplam ve son cümle yazılı; 501 kalem reddedilir", async () => {
    const lines = Array.from({ length: 500 }, (_, i) => ({ name: `Parça-${i + 1}-son`, qty: 1, unitPrice: 1, vatRate: 20 }));
    const t = await k.teklif({ lines, note: "Uzun koşul cümlesi. ".repeat(100).slice(0, 1990), paymentTerms: "Ödeme sözü. ".repeat(40), deliveryTerms: "Teslim sözü. ".repeat(38) });
    const { text } = await pdf(`/${t.id}/belge.pdf`);
    assert.deepEqual([...text.matchAll(/Parça-(\d+)-son/g)].map(m => Number(m[1])), Array.from({ length: 500 }, (_, i) => i + 1));
    assert.ok(text.includes("600,00"));
    assert.ok(text.replace(/\s+/g, " ").includes("tarihine kadar geçerlidir."));
    assert.equal((await k.admin.post(T, { kind: "offer", party: { name: "X" }, lines: [...lines, lines[0]] })).status, 400);
  });
});

describe("liste", () => {
  it("PDF ve Excel ekranla aynı satırlar ve TOPLAM; iki para birimi iki TOPLAM; boş dönem açılır; çıktı almak yazmaz", async () => {
    const own = await kur();
    try {
      for (const extra of [{}, { party: { name: "Çınar" } }, { currency: "USD", rate: 40 }]) bekle(await own.admin.post(T, { kind: "offer", party: { name: "Yıldız" }, lines: [{ name: "a", qty: 1, unitPrice: 1000, vatRate: 20 }], ...extra }));
      const veri = () => JSON.stringify([own.store.all("SELECT * FROM trade_docs"), own.store.get("SELECT COUNT(*) AS n FROM audit_events")]);
      const once = veri();
      const rows = xlsxSheets((await own.admin.raw("GET", `${T}/liste.xlsx`)).buffer)["Teklif Listesi"];
      assert.deepEqual(rows.filter(row => String(row[0]).startsWith("TOPLAM")).map(row => [row[0], row[1], ...row.slice(-4)]), [["TOPLAM TL", "2 belge", "TL", 2000, 400, 2400], ["TOPLAM USD", "1 belge", "USD", 1000, 200, 1200]]);
      const { text } = await pdf("/liste.pdf", own.admin);
      for (const beklenen of ["Teklif Listesi", "2.400,00 TL", "1.200,00 USD", "TKF2027000003"]) assert.ok(text.includes(beklenen), beklenen);
      const suzulen = xlsxSheets((await own.admin.raw("GET", `${T}/liste.xlsx?q=${encodeURIComponent("çınar")}`)).buffer)["Teklif Listesi"];
      assert.deepEqual(suzulen.at(-1).slice(-3), [1000, 200, 1200]);
      assert.equal(suzulen.at(-1)[0], "TOPLAM");
      for (const url of ["/liste.pdf?from=2030-01-01", "/liste.xlsx?kind=order"]) assert.equal((await own.admin.raw("GET", `${T}${url}`)).status, 200, url);
      assert.equal(veri(), once);
    } finally {
      await own.server.close();
    }
  });
});
