// 2.5.5 go (son adım) — S-PG-9 = B (KULLANICI 02.12.2026): devirden önce karşılığı girilmemiş ödeme varsa Ön Denetim BİLGİ satırı yazar, devir DURMAZ (docs/devir/2.5.5-DEVAM/go-sunucu-girdi.md §3.13).
// Tanım Vade Takip'inkiyle AYNI ("Verilen Avans (Karşılığı Girilmedi)"); veri programın kendi API'sinden, cümleler ve tutarlar elle. K = 31.12.2026, bugün 05.01.2027.
// DERS 59 — hangi yanlış kod bu testi geçerdi? Bütün Ödeme'leri sayan: Müşteri'ye, bağlı ya da karşılığı yazılmış ödemede kırmızı. Bugünkü (K sonrası) durumu okuyan: Ocak ödemesinde. Tutarın
// tamamını yazan: kısmi hücrede. Devri durduran: "gecebilir" ve biten devirde. Çifti yeni yıla taşıyan: açılış satırında.
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { boot } from "./banka-210-ortak.mjs";
import { previewOf } from "./fixtures/devir-d4b1-ortak.mjs";
import { basicScenario, readAll, takas } from "./fixtures/devir-d4b2-ortak.mjs";
import { liveOf } from "./fixtures/devir-d4c1-ortak.mjs";
import { islemler, kurus, saat } from "./fixtures/para-254-ortak.mjs";
import { iletiDenetimi } from "../server/lib/devir/iletiler.mjs";

const KOD = "karsiligi-girilmemis";
const KAPAT = "Gider ise devirden önce Vade Takip'te Karşılığını Yaz ile kapatın.";
const EVRAK = "Çek / senetle ödediyseniz borcu devirden önce cari kartında Alacak Yaz ile girin.";
const KILIT = "Gider ise önce Yönetim › Sistem › Dönem Kilidi'nde kilidi kaldırın; ödeme kilitli dönemde.";
const AVANS = "Gerçekten avanssa bir şey yapmayın; devir sürer.";

describe("Ön Denetim: karşılığı girilmemiş ödeme bilgi satırı (S-PG-9 = B)", () => {
  let side;
  let p;
  let company;
  const s = saat("2026-12-31");
  const satir = async () => {
    const job = await previewOf(side.api, { company });
    assert.equal(job.state, "done", JSON.stringify(job.error || {}).slice(0, 400));
    const { uyarir, durdurur, gecebilir } = job.result.onDenetim;
    assert.equal(gecebilir, true, `devir durmaz: ${JSON.stringify(durdurur).slice(0, 400)}`);
    const rows = uyarir.filter(row => row.kod === KOD);
    assert.ok(rows.length <= 1, "tek satır");
    if (rows.length) assert.deepEqual(iletiDenetimi(rows[0]), [], rows[0].metin);
    return rows[0] || null;
  };
  const cek = async (C, amount, gun, vade) => p.ok("verilen çek", side.api.post(p.w("cheques"), { direction: "out", instrument: "cheque", accountId: C, amount: String(amount), issueDate: gun, dueDate: vade, serialNo: "V-1", bank: "Ziraat" }));

  before(async () => {
    side = await boot({ now: s.now });
    company = (await side.api.post("/api/companies", { name: "Avans İkinci" })).data.company.id;
    p = islemler(side.api, company);
    s.gun("2027-01-05");
    await basicScenario(side.api, company);
  });
  after(() => side?.server.close());

  it("avans yokken satır yok: Müşteri'ye ödeme, borcu kapatan ödeme, karşılığı yazılmış gider ve Ocak'taki ödeme sayılmaz", async () => {
    const musteri = await p.cari("Ödeme Yapılan Müşteri");
    await p.kayit(musteri, "out", 700, "2026-11-02");
    const borclu = await p.cari("Borcu Olan Tedarikçi", "supplier");
    await p.kayit(borclu, "credit", 4000, "2026-10-01");
    await p.kayit(borclu, "out", 4000, "2026-10-16");
    const gider = await p.cari("Gideri Yazılmış", "other");
    await p.kayit(gider, "out", 2500, "2026-10-20", { expense: true, expenseCode: "rent" });
    const ocak = await p.cari("Ocak Ödemesi", "other");
    await p.kayit(ocak, "out", 900, "2027-01-03");
    assert.equal(await satir(), null);
  });

  it("tek ödeme: carisi, günü ve tutarıyla; borcu aşan ödemede yalnız açık kısmı", async () => {
    const C = await p.cari("Ahmet Yılmaz", "other");
    const { entryId } = await p.kayit(C, "out", 9000, "2026-10-16");
    const tek = await satir();
    assert.equal(tek.baslik, "Karşılığı Girilmemiş Ödeme");
    assert.equal(tek.seviye, "uyarir");
    assert.equal(tek.adet, 1);
    assert.equal(tek.neOldu, "Ahmet Yılmaz: 16.10.2026 tarihli 9.000,00 TL ödemenin karşılığı girilmemiş.");
    assert.equal(tek.neden, "Gider ise devirden sonra bu ödemenin karşılığı yazılamaz; yeni yılda carinin borcu görünür.");
    assert.deepEqual(tek.neYapmali, [KAPAT, AVANS]);
    assert.equal(tek.nereye.ekran, "Raporlar › Vade Takip"); // Karşılığını Yaz bu listede; çekle ödemede (Alacak Yaz) Cari
    await p.kayit(C, "credit", 2000, "2026-10-01");
    assert.equal((await satir()).neOldu, "Ahmet Yılmaz: 16.10.2026 tarihli 9.000,00 TL ödemenin 7.000,00 TL tutarındaki kısmının karşılığı girilmemiş.");
    // Karşılığını Yaz ile kapanınca satır kalkar.
    await p.ok("Karşılığını Yaz", side.api.post(p.w("accounts/expense-offsets"), { items: [{ entryId, amount: "7000", expenseCode: "rent" }] }));
    assert.equal(await satir(), null);
  });

  it("çek ile ödeme ve kilitli dönem kendi adımlarını yazar; çok ödemede adet, toplam ve en büyük beş cari", async () => {
    const evrak = await p.cari("Çekle Ödenen", "supplier");
    await cek(evrak, 1500, "2026-11-10", "2026-12-10");
    const cekli = await satir();
    assert.equal(cekli.neOldu, "Çekle Ödenen: 10.11.2026 tarihli 1.500,00 TL ödemenin karşılığı girilmemiş.");
    assert.deepEqual(cekli.neYapmali, [EVRAK, AVANS]);
    assert.equal(cekli.nereye.ekran, "Cari");
    for (const [ad, tutar] of [["Bora", 600], ["Ceyda", 500], ["Deniz", 400], ["Emre", 300], ["Figen", 200], ["Gaye", 100]]) await p.kayit(await p.cari(ad, "other"), "out", tutar, "2026-12-01");
    await p.kilit("2026-12-31");
    const cok = await satir();
    assert.equal(cok.adet, 7);
    assert.equal(cok.neOldu, "7 ödemenin karşılığı girilmemiş (toplam 3.600,00 TL): Çekle Ödenen, Bora, Ceyda, Deniz, Emre ve 2 cari daha.");
    assert.equal(cok.neden, "Gider ise devirden sonra bu ödemelerin karşılığı yazılamaz; yeni yılda carinin borcu görünür.");
    assert.deepEqual(cok.neYapmali, [KILIT, KAPAT, EVRAK, AVANS]);
    await p.kilit("");
  });

  it("devir durmaz: avans yeni yıla açık borç olarak geçer, karşılığı yazılmış çiftin açılışı yoktur; ikinci kez sorulmaz", async () => {
    const { job } = await takas(side.api, { company });
    assert.equal(job.state, "done", JSON.stringify(job.nedenler || []).slice(0, 400));
    const acilis = readAll(liveOf(side, company), "SELECT a.name AS ad, e.kind, ROUND(e.amount, 2) AS tutar FROM account_entries e JOIN accounts a ON a.id = e.account_id WHERE e.devir_run <> '' ORDER BY a.name, e.amount");
    const adlar = new Set(acilis.map(row => row.ad));
    for (const ad of ["Gideri Yazılmış", "Ahmet Yılmaz", "Borcu Olan Tedarikçi"]) assert.equal(adlar.has(ad), false, `${ad}: açılışı olmamalı`);
    const bora = acilis.filter(row => row.ad === "Bora");
    assert.equal(bora.reduce((sum, row) => sum + kurus(row.tutar), 0), 60000, JSON.stringify(bora));
  });
});
