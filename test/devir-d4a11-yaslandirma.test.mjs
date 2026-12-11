// 2.5.2 D4a TUR 11 İş 1 — DK B4 (BM-D4A9-5 (2)): devirden sonra Alacak Yaşlandırma devirsizle AYNI dilimleri verir, iki devir seçeneğinde de. SINIF TABLOSU (ders 53 (b)):
// tam açık fatura, kısmen ödenmiş fatura, iki açık fatura, faturasız açık borç (açılış / borç dekontu — vadesiz ve vadeli), alacaklı cari, kartlı cari, evraklı cari, fatura + dekont.
// Devirli dosyayı programın KENDİ devri kurar (test/fixtures/devir-d4a-yeni-yil.mjs: ön izleme + kuru koşu + takas).
// DERS 59 — hangi yanlış kod bu testi geçerdi? Tabandaki kod (devrin vadesiz Borç Toplamı satırı K+1 tarihiyle en yeni sayılıp kalanı açık kalemden ÖNCE üstlenir) S2 / S4 / S9'da
// dilimleri (1–30'a kayan 4.000 / 500 / 600), S8'de dilim aynı kalsa da Vade Gecikme'yi (26 → 4) değiştirir; açık kalemi asıl vadesi yerine devir gününden (01.01) yaşlandıran kod
// S1 / S2 / S3'te 31–60 / 61–90'ı 1–30'a taşır; belge gününden yaşlandıran kod Vade Gecikme'yi değiştirir (S1: 36 → 77). Ayırt EDEMEDİĞİ: yalnız 'Faturasız' sütunu (B5 — D4c TUR 2 / D5;
// karşılaştırma dışı). S10 (vadeli Borç Yaz) TUR 11'de bilinen farktı (devir kalemi vadesinden yaşlanıyordu); D4a TUR 14 İş S'den (S-D4A11-3 = A) beri devirli = devirsiz.
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { boot, must } from "./banka-210-ortak.mjs";
import { devirliKur } from "./fixtures/devir-d4a-yeni-yil.mjs";

const K = "2026-12-31";
const NOW = { time: "2027-01-05T10:00:00+03:00", fixed: true };
const pay = { cash: [], cheques: [], endorse: [], rest: "open" };
const FATURASIZ = 7;
const OPTIONS = ["borc-alacak", "sadece-bakiye"];

describe("D4a TUR 11 — devirden sonra Alacak Yaşlandırma devirli = devirsiz (sınıf tablosu, iki seçenek)", () => {
  let devirsiz;
  const devirli = {};
  const names = {};
  before(async () => {
    devirsiz = await boot({ now: NOW });
    const api = devirsiz.api;
    const clock = devirsiz.server.clock;
    await api.post("/api/workspace/bank/setup/dismiss", {});
    clock.set("2026-08-01T10:00:00+03:00");
    const acc = async (key, name, extra = {}) => {
      names[key] = name;
      return (await must(name, api.post("/api/workspace/accounts", { name, type: "customer", ...extra }))).id;
    };
    const sale = (accountId, issueDate, amount, dueDate) => must(`fatura ${issueDate}`, api.post("/api/workspace/invoices", { kind: "sale", accountId, issueDate, lines: [{ name: "Hizmet", qty: 1, unitPrice: amount, discountRate: 0, vatRate: 0 }], payment: { ...pay, dueDate }, force: true }));
    const tahsil = (accountId, amount, date) => must(`tahsilat ${date}`, api.post(`/api/workspace/accounts/${accountId}/entries`, { kind: "in", amount: String(amount), date, note: "Tahsilat", method: "cash", cashForce: true, similarOk: true }));
    const borcYaz = (accountId, amount, date, dueDate = "") => must(`borç yaz ${date}`, api.post(`/api/workspace/accounts/${accountId}/entries`, { kind: "debt", amount: String(amount), date, note: "Borç Dekontu", ...(dueDate ? { dueDate } : {}), similarOk: true }));
    await must("kasa açılışı", api.post("/api/workspace/cash/opening", { amount: "90000", date: "2026-01-01" }));
    const ids = {};
    ids.tam = await acc("tam", "S1 Tam Açık Fatura");
    ids.kismi = await acc("kismi", "S2 Kısmen Ödenmiş Fatura");
    ids.iki = await acc("iki", "S3 İki Açık Fatura");
    ids.acilis = await acc("acilis", "S4 Açılış Borcu", { openingBalance: "2500", registeredOn: "2026-08-01" });
    ids.dekont = await acc("dekont", "S5 Borç Dekontu");
    ids.alacakli = await acc("alacakli", "S6 Alacaklı Cari");
    ids.kart = await acc("kart", "S7 Kartlı Cari");
    ids.evrak = await acc("evrak", "S8 Evraklı Cari");
    ids.karma = await acc("karma", "S9 Fatura ve Dekont");
    ids.vadeli = await acc("vadeli", "S10 Vadeli Borç Dekontu");
    clock.set("2026-12-30T10:00:00+03:00");
    // Fatura numarası tarih sırasıyla verilir — faturalar belge tarihine göre sırayla.
    await sale(ids.iki, "2026-09-01", 2000, "2026-10-15");
    await sale(ids.tam, "2026-10-20", 3000, "2026-11-30");
    await sale(ids.karma, "2026-11-01", 2000, "2026-11-25");
    await sale(ids.kismi, "2026-11-10", 10000, "2026-11-30");
    await sale(ids.iki, "2026-12-01", 1500, "2027-01-20");
    await sale(ids.evrak, "2026-12-01", 1200, "2026-12-10");
    await tahsil(ids.kismi, 4000, "2026-12-20");
    await tahsil(ids.acilis, 500, "2026-11-15");
    await borcYaz(ids.dekont, 1800, "2026-10-01");
    await borcYaz(ids.dekont, 700, "2026-12-28");
    await tahsil(ids.dekont, 300, "2026-12-29");
    await must("alacak yaz", api.post(`/api/workspace/accounts/${ids.alacakli}/entries`, { kind: "credit", amount: "1000", date: "2026-11-05", note: "Alacak Dekontu", similarOk: true }));
    const plan = (await must("kart", api.post("/api/workspace/plans", { name: "S7 Kartlı Cari", registeredOn: "2026-09-01", total: "6000", accountId: ids.kart, mode: "auto", count: "6", firstDue: "2026-10-01" }))).id;
    await must("kart tahsilat", api.post(`/api/workspace/plans/${plan}/entries`, { kind: "in", amount: "1000", date: "2026-10-01", method: "cash", cashForce: true }));
    await must("çek", api.post("/api/workspace/cheques", { direction: "in", instrument: "cheque", serialNo: "B4-1", bank: "Akbank", accountId: ids.evrak, amount: "800", issueDate: "2026-12-05", dueDate: "2027-03-04" }));
    await borcYaz(ids.karma, 900, "2026-12-15");
    await tahsil(ids.karma, 600, "2026-12-27");
    await borcYaz(ids.vadeli, 1800, "2026-10-01");
    await borcYaz(ids.vadeli, 700, "2026-12-28", "2027-02-10");
    await tahsil(ids.vadeli, 300, "2026-12-29");
    clock.set(NOW.time);
    await tahsil(ids.kismi, 1000, "2027-01-02");
    await tahsil(ids.dekont, 100, "2027-01-03");
    await tahsil(ids.vadeli, 100, "2027-01-03");
    for (const option of OPTIONS) devirli[option] = await devirliKur(devirsiz, { K, option, now: NOW });
  });
  after(async () => {
    for (const side of Object.values(devirli)) await side?.server.close();
    await devirsiz?.server.close();
  });

  const agingOf = async side => {
    const report = await must("alacak-yaslandirma", side.api.get("/api/workspace/report-center/alacak-yaslandirma"));
    return new Map(report.rows.map(row => [row[0], row]));
  };
  const strip = row => (row ? row.filter((_, index) => index !== FATURASIZ) : null);

  it("ön koşul (veri tabanı, ders 3): 'Borç ve Alacakları Aktar' vadesiz Borç Toplamı satırı yazdı, açık kalem asıl vadesiyle; bakiyeler devirli = devirsiz", async () => {
    const s = devirli["borc-alacak"].store;
    const kismi = s.all("SELECT id, kind, amount, date, due_date AS due FROM account_entries WHERE devir_run <> '' AND account_id = (SELECT id FROM accounts WHERE name = ?) ORDER BY rowid", names.kismi);
    assert.deepEqual(kismi.map(row => [row.id.includes("-borc-toplami") ? "borc-toplami" : row.id.includes("-alacak-toplami") ? "alacak-toplami" : "kalem", row.kind, Number(row.amount), row.date, row.due]), [
      ["borc-toplami", "debt", 4000, "2027-01-01", ""],
      ["alacak-toplami", "credit", 4000, "2027-01-01", ""],
      ["kalem", "debt", 6000, "2027-01-01", "2026-11-30"],
    ]);
    const balances = async side => Object.fromEntries((await must("cari listesi", side.api.get("/api/workspace/accounts"))).accounts.map(row => [row.name, row.balance]));
    const base = await balances(devirsiz);
    for (const option of OPTIONS) assert.deepEqual(await balances(devirli[option]), base, option);
  });

  for (const option of OPTIONS) {
    it(`${option}: S1–S10 her carinin yaşlandırma satırı ('Faturasız' dışında) devirli = devirsiz`, async () => {
      const a = await agingOf(devirsiz);
      const b = await agingOf(devirli[option]);
      const table = [];
      for (const [key, name] of Object.entries(names)) {
        if (key === "vadeli") continue;
        table.push({ sinif: name, devirsiz: strip(a.get(name) || null), devirli: strip(b.get(name) || null) });
      }
      const diffs = table.filter(row => JSON.stringify(row.devirsiz) !== JSON.stringify(row.devirli));
      assert.deepEqual(diffs, [], JSON.stringify(diffs, null, 1));
      // Ayırt edici beklenen sayılar (ders 59): S2 31–60 = 5.000 (Vade Gecikme 36); S4 90+ = 2.000; S8 Vade Gecikme 26; S9 1–30 = 900 / 31–60 = 1.400; S6 satır yok.
      const cell = (name, index) => b.get(name)?.[index];
      assert.deepEqual([cell(names.kismi, 1), cell(names.kismi, 3), cell(names.kismi, 4)], ["36", "0,00 TL", "5.000,00 TL"]);
      assert.equal(cell(names.acilis, 6), "2.000,00 TL");
      assert.equal(cell(names.evrak, 1), "26");
      assert.deepEqual([cell(names.karma, 3), cell(names.karma, 4)], ["900,00 TL", "1.400,00 TL"]);
      assert.equal(b.has(names.alacakli), false, "alacaklı cari yaşlandırmada yok");
      // S10 — 2.5.2 D4a TUR 14 İş S (S-D4A11-3 = A, kullanıcı 04.12.2026: devirli devirsiz gibi): vadeli Borç Yaz iki dosyada da HAREKET gününden (28.12 → 1–30). Önceden (TUR 11)
      // bilinen fark: devirlide vadesinden (10.02.2027 → Vadesi Gelmemiş) — test bilerek değişti (rapor d4a14 'BİLEREK DEĞİŞEN KOMŞU TEST').
      assert.deepEqual([a.get(names.vadeli)?.[2], a.get(names.vadeli)?.[3]], ["0,00 TL", "700,00 TL"], "S10 devirsiz");
      assert.deepEqual(strip(b.get(names.vadeli) || null), strip(a.get(names.vadeli) || null), "S10 devirli = devirsiz");
    });
  }

  it("özet: Toplam ve Toplam Gecikmiş devirli = devirsiz (D4a TUR 14 İş S'den önce S10 kadar — 700 — ayrışıyordu)", async () => {
    const summaryOf = async side => Object.fromEntries((await must("alacak-yaslandirma", side.api.get("/api/workspace/report-center/alacak-yaslandirma"))).summary);
    const money = text => Number(String(text || "0").replace(/[^\d,-]/g, "").replace(",", "."));
    const base = await summaryOf(devirsiz);
    for (const option of OPTIONS) {
      const got = await summaryOf(devirli[option]);
      assert.equal(got.Toplam, base.Toplam, option);
      assert.equal(money(base["Toplam Gecikmiş"]) - money(got["Toplam Gecikmiş"]), 0, option);
    }
  });
});
