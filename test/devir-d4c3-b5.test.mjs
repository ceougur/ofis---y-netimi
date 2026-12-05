// 2.5.2 D4c TUR 3 (İş 2 — B5 + K1; BM-D4C2-0 B5, S-KD3-3 = a, BM-DKA1213-1 K1). DEVİRLİ = DEVİRSİZ: Açık Faturalar ve Yaşlandırma, Genel Bakış'ın açık fatura satırları, Şirketler Özeti
// ve Alacak Yaşlandırma (Faturasız sütunu) devirden önce (devirsiz) ve sonra (devirli) AYNI sayıyı verir; beklenen sayılar ELLE (veriden; kâhin — programın kodundan türetilmedi).
// 1 Ocak'ta yapılan devirde Genel Bakış'ın 'Bugün' girişi devir açılışını SAYMAZ ('Bu Ay' mantığı).
// DERS 59 — hangi yanlış kod bu testi geçerdi? (her satır başka bir sayı verir):
//   kalem hiç sayılmaz → Açık Alacak 0 / Açık Borç 0 (taban);  kalem iki kez (fatura + kalem) → 1.600 / 1.440;  bağlı 400 düşülmez → 1.200;
//   bağsız 100 kalemden düşülür (en eski yerine) → 700 ve Faturasız 300;  kalem K+1 (01.01) tarihiyle yaşlanır → satış gecikmiş (overdueSale 800, '4 gün');
//   kalem Faturasız sayılır → Faturasız 1.000, Vadesi Gelmemiş 0;  alış kalemi satış sayılır → Açık Alacak 1.520;  açılış 'Bugün'de → 50.250 (K1).
import assert from "node:assert/strict";
import { after, describe, it } from "node:test";
import { removeTestDir } from "./helpers.mjs";
import { NOW, at, boot, must, takas } from "./fixtures/devir-d4b2-ortak.mjs";
import { b5Ekranlar, b5Verisi } from "./fixtures/d4c3-b5-ortak.mjs";

const sides = [];
after(async () => {
  for (const side of sides) {
    await side.server.app.close().catch(() => {});
    removeTestDir(side.server.root);
  }
});
async function yaslandirma(api, company) {
  const report = await must("alacak yaşlandırma", api.get(at("/api/workspace/report-center/alacak-yaslandirma", company)));
  return { satirlar: (report.rows || []).map(cells => cells.join(" | ")), ozet: report.summary };
}

// Elle yazılmış beklenen (bugün 05.01.2027): satış 1.200 − bağlı 400 = 800 (vade 20.01 → Vadesi Gelmemiş); alış 720 (vade 03.01 → 2 gün gecikmiş);
// müşteri bakiyesi 1.200 + 300 − 400 − 100 = 1.000 → fatura 800 + Faturasız 200 (Kasım borcu 300 − bağsız 100; 01.11 → 65 gün → 61–90 Gün).
const BEKLENEN = {
  acikFaturalar: {
    satirlar: [
      "03.01.2027 | TDR2026000000042 | Borç (Alış) | Açık Faturalı Tedarikçi | 10.12.2026 | 720,00 TL | 720,00 TL | 2 gün | 1–30 Gün",
      "20.01.2027 | FIS2026000000001 | Alacak (Satış) | Açık Faturalı Müşteri | 12.12.2026 | 1.200,00 TL | 800,00 TL |  | Vadesi Gelmemiş",
    ],
    ozet: [["Açık Alacak", "800,00 TL"], ["Açık Borç", "720,00 TL"]],
  },
  genelBakis: { openSale: 80000, overdueSale: 0, openPurchase: 72000, overduePurchase: 72000, receivable: 100000, payable: 72000 },
  sirketlerOzeti: { invoiceOpenSale: 80000, invoiceOpenPurchase: 72000, receivable: 100000, payable: 72000 },
};
const YASLANDIRMA_SATIR = "Açık Faturalı Müşteri | 65 | 800,00 TL | 0,00 TL | 0,00 TL | 200,00 TL | 0,00 TL | 200,00 TL |  | 200,00 TL | 1.000,00 TL";

describe("D4c TUR 3 — B5: devirli dosyada açık fatura özetleri devirsiz eşdeğeriyle aynı", () => {
  it("Açık Faturalar, Genel Bakış, Şirketler Özeti ve Alacak Yaşlandırma: devirsiz = devirli = elle beklenen", async () => {
    const side = await boot({ now: NOW });
    sides.push(side);
    const company = (await must("002", side.api.post("/api/companies", { name: "B5 Şirketi" }))).company.id;
    await b5Verisi(side.api, company);
    const devirsiz = await b5Ekranlar(side.api, company);
    const devirsizYas = await yaslandirma(side.api, company);
    // Devirsiz dosyada sayılar elle beklenenle aynı (devirsiz hiçbir sayı değişmez — taban da bunu verir).
    assert.deepEqual(devirsiz.acikFaturalar.satirlar, BEKLENEN.acikFaturalar.satirlar, "devirsiz Açık Faturalar satırları");
    assert.deepEqual(devirsiz.acikFaturalar.ozet, BEKLENEN.acikFaturalar.ozet);
    assert.deepEqual(devirsiz.genelBakis, BEKLENEN.genelBakis);
    assert.deepEqual(devirsiz.sirketlerOzeti, BEKLENEN.sirketlerOzeti);
    assert.deepEqual(devirsizYas.satirlar, [YASLANDIRMA_SATIR], "devirsiz Alacak Yaşlandırma");

    const done = await takas(side.api, { company });
    assert.equal(done.job.state, "done", JSON.stringify(done.job.nedenler || []).slice(0, 400));
    const devirli = await b5Ekranlar(side.api, company);
    const devirliYas = await yaslandirma(side.api, company);
    // EŞDEĞERLİK TABLOSU (rapora): ekran × devirsiz / devirli.
    console.log(`B5-ESDEGERLIK ${JSON.stringify({ tz: process.env.TZ || "", devirsiz: { ...devirsiz, yaslandirma: devirsizYas }, devirli: { ...devirli, yaslandirma: devirliYas } })}`);
    assert.deepEqual(devirli.acikFaturalar.satirlar, BEKLENEN.acikFaturalar.satirlar, "devirli Açık Faturalar satırları (kalem bir kez, kalan tek borç sırasından, asıl vade)");
    assert.deepEqual(devirli.acikFaturalar.ozet, BEKLENEN.acikFaturalar.ozet, "devirli Açık Alacak / Açık Borç");
    assert.deepEqual(devirli.genelBakis, BEKLENEN.genelBakis, "devirli Genel Bakış");
    assert.deepEqual(devirli.sirketlerOzeti, BEKLENEN.sirketlerOzeti, "devirli Şirketler Özeti");
    assert.deepEqual(devirliYas.satirlar, [YASLANDIRMA_SATIR], "devirli Alacak Yaşlandırma (Faturasız 200, fatura kalemi Vadesi Gelmemiş)");
    assert.deepEqual(devirliYas.ozet, devirsizYas.ozet);
    // Cari süzgeci: yalnız müşterinin kalemi.
    const filtered = await must("süzgeç", side.api.get(at(`/api/workspace/report-center/acik-faturalar?account=${encodeURIComponent((await must("cariler", side.api.get(at("/api/workspace/accounts", company)))).accounts.find(row => row.name === "Açık Faturalı Müşteri").id)}`, company)));
    assert.deepEqual(filtered.rows.map(cells => cells[1]), ["FIS2026000000001"]);
    assert.deepEqual(filtered.summary, [["Açık Alacak", "800,00 TL"], ["Açık Borç", "0,00 TL"]]);
  });
});

describe("D4c TUR 3 — K1: 1 Ocak'ta yapılan devirde Genel Bakış 'Bugün' devir açılışını saymaz", () => {
  it("bugün = K+1: Bugün Giriş yalnız gerçek giriş (250); bakiye ve Bu Ay AYNEN", async () => {
    const now = { time: "2027-01-01T10:00:00+03:00", fixed: true };
    const side = await boot({ now });
    sides.push(side);
    const company = (await must("002", side.api.post("/api/companies", { name: "K1 Şirketi" }))).company.id;
    await b5Verisi(side.api, company, { k1: true });
    const before = (await must("genel bakış", side.api.get(at("/api/workspace/overview", company)))).cash;
    assert.deepEqual(before.today, { in: 250, out: 0 });
    const done = await takas(side.api, { company });
    assert.equal(done.job.state, "done", JSON.stringify(done.job.nedenler || []).slice(0, 400));
    const afterCash = (await must("genel bakış", side.api.get(at("/api/workspace/overview", company)))).cash;
    console.log(`K1 ${JSON.stringify({ tz: process.env.TZ || "", once: { today: before.today, month: before.month, balance: before.balance, bank: before.bank.today }, sonra: { today: afterCash.today, month: afterCash.month, balance: afterCash.balance, bank: afterCash.bank.today } })}`);
    // 2.5.2 D4c TUR 4 — İş 5 (K1 kök): Genel Bakış'ın geçici ikinci sorgusu kalktı — bu değer artık Kasa / Banka özetinin KENDİSİNDEN (bank/money-lines.mjs summary 'Bugün'); eski özetle
    // (süzgeçsiz 'Bugün') bu satır 50.250 verir — kırmızı (kanıt d4c4-eski-k1-blok-yok).
    assert.deepEqual(afterCash.today, { in: 250, out: 0 }, "Bugün Giriş devir açılışını (50.000) saymaz");
    assert.deepEqual(afterCash.month, before.month);
    assert.equal(afterCash.balance, 50250);
    assert.equal(afterCash.balance, before.balance);
    assert.deepEqual(afterCash.bank.today, { in: 0, out: 0 }, "banka açılışı da Bugün'e girmez");
    assert.equal(afterCash.bank.balance, 30000);
    // Şirketler Özeti aynı kaynaktan.
    const summary = await must("şirketler özeti", side.api.get(`/api/companies/report?ids=${encodeURIComponent(company)}`));
    assert.ok(summary.rows.find(row => row.id === company));
    // DERS 59 (ikinci veri): 1 Ocak'ta 'Bugün' ile 'Bu Ay' aynı gündür — 'Bugün'ü 'Bu Ay'dan okuyan yanlış kod da 250 verirdi. Ertesi gün (02.01) yeni giriş 100:
    // doğru Bugün 100 / Bu Ay 350; 'Bu Ay'ı Bugün diye gösteren kod 350 verir.
    side.server.clock.set("2027-01-02T10:00:00+03:00");
    await must("02.01 kasa girişi", side.api.post(at("/api/workspace/cash", company), { kind: "in", amount: "100", date: "2027-01-02", description: "Ertesi gün girişi" }));
    const nextDay = (await must("genel bakış (02.01)", side.api.get(at("/api/workspace/overview", company)))).cash;
    console.log(`K1-ERTESI ${JSON.stringify({ tz: process.env.TZ || "", today: nextDay.today, month: nextDay.month, balance: nextDay.balance })}`);
    assert.deepEqual(nextDay.today, { in: 100, out: 0 }, "02.01 Bugün yalnız o günün girişi");
    assert.deepEqual(nextDay.month, { in: 350, out: 0 }, "Bu Ay 250 + 100 (devir açılışı yok)");
    assert.equal(nextDay.balance, 50350);
  });
});
