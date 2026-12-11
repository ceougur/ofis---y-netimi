// 2.5.2 D4a TUR 11 İş 4 — DK B6 (BM-DKD4A2345): Alt Hesap Mizanı devirli dosyada Hesap Mizanı ile aynı — 2026 (devirli dosyada ≤K hareket yok: iki mizan da boş) ve 2027 (devrin evrak
// açılışı 01.01'de hareket; Devir sütunu iki mizanda da 0). Evrak sınıfları: portföyde çek (K'den sonra vadeli), Ocak'ta tahsil edilen çek, K'den önce iki bankaya tahsile verilmiş çek,
// portföyde senet (121), carisiz çek. Devirli dosyayı programın KENDİ devri kurar (test/fixtures/devir-d4a-yeni-yil.mjs), iki devir seçeneğinde.
// DERS 59 — hangi yanlış kod bu testi geçerdi? Devir olayını tanımayan alt mizan (taban) 2026'da 101.01 3.050 / 121.01 450 ve 2027'de Devir 3.050 gösterir (Hesap Mizanı 0 / boş);
// devir açılışını bankada tahsildeki evrak için yazmayan kod 2027'de 101.01 Borç 2.250 verir (Hesap Mizanı 3.050 — mutasyon B6C). Ayırt EDEMEDİĞİ: (1) verme kaydını devrin
// gününe taşımayan alt mizan — bugünkü devir verme gününü kendisi taşıdığı için bu veride etkisiz (en alttaki ön koşul sınaması; mutasyon B6B EŞDEĞER); (2) devirli ↔ devirsiz
// Hesap Mizanı farkı (açılış devirlide hareket) — bu testin konusu değil (alt ↔ ana).
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { boot, integrityOk, must } from "./banka-210-ortak.mjs";
import { devirliKur } from "./fixtures/devir-d4a-yeni-yil.mjs";

const K = "2026-12-31";
const NOW = { time: "2027-01-05T10:00:00+03:00", fixed: true };
const OPTIONS = ["borc-alacak", "sadece-bakiye"];
const YEARS = { 2026: "from=2026-01-01&to=2026-12-31", 2027: "from=2027-01-01&to=2027-12-31" };

describe("D4a TUR 11 — Alt Hesap Mizanı ↔ Hesap Mizanı devirli dosyada (evrak sınıfları, iki yıl, iki seçenek)", () => {
  let devirsiz;
  const devirli = {};
  before(async () => {
    devirsiz = await boot({ now: NOW });
    const api = devirsiz.api;
    const clock = devirsiz.server.clock;
    await api.post("/api/workspace/bank/setup/dismiss", {});
    clock.set("2026-11-01T10:00:00+03:00");
    const bankOf = async (bankName, name) => (await must(name, api.post("/api/workspace/bank/accounts", { bankName, name, kind: "demand", currency: "TRY", useCheque: true, opening: { date: "2026-01-01", amount: "0", confirmed: true } }))).id;
    const z = await bankOf("Ziraat Bankası", "Ziraat Vadesiz");
    const g = await bankOf("Garanti BBVA", "Garanti Vadesiz");
    const e = (await must("cari", api.post("/api/workspace/accounts", { name: "Evrak Müşteri", type: "customer" }))).id;
    await must("borç", api.post(`/api/workspace/accounts/${e}/entries`, { kind: "debt", amount: "20000", date: "2026-11-01", note: "Hizmet", similarOk: true }));
    const cheque = async (serialNo, amount, issueDate, dueDate) => (await must(`evrak ${serialNo}`, api.post("/api/workspace/cheques", { direction: "in", instrument: "cheque", serialNo, bank: "Akbank", accountId: e, amount, issueDate, dueDate }))).id;
    clock.set("2026-12-10T10:00:00+03:00");
    const c1 = await cheque("B6-1", "1200", "2026-12-05", "2027-01-04");
    await cheque("B6-2", "800", "2026-12-06", "2027-03-04");
    const c3 = await cheque("B6-3", "500", "2026-12-07", "2027-01-03");
    const c4 = await cheque("B6-4", "300", "2026-12-08", "2027-02-20");
    await must("senet", api.post("/api/workspace/cheques", { direction: "in", instrument: "note", serialNo: "S-1", accountId: e, amount: "450", issueDate: "2026-12-09", dueDate: "2027-04-01" }));
    clock.set("2026-12-11T10:00:00+03:00");
    await must("carisiz evrak", api.post("/api/workspace/cheques", { direction: "in", instrument: "cheque", serialNo: "B6-F", bank: "İş Bankası", amount: "250", issueDate: "2026-12-11", dueDate: "2027-02-01", drawer: "Carisiz Keşideci" }));
    clock.set("2026-12-22T10:00:00+03:00");
    await must("tahsile ver (Ziraat)", api.post(`/api/workspace/cheques/${c3}/actions`, { action: "bank-deposit", date: "2026-12-20", bankAccountId: z }));
    await must("tahsile ver (Garanti)", api.post(`/api/workspace/cheques/${c4}/actions`, { action: "bank-deposit", date: "2026-12-21", bankAccountId: g }));
    clock.set(NOW.time);
    await must("Ocak tahsili", api.post(`/api/workspace/cheques/${c1}/actions`, { action: "collect", date: "2027-01-04", method: "cash", cashForce: true }));
    for (const option of OPTIONS) devirli[option] = await devirliKur(devirsiz, { K, option, now: NOW });
  });
  after(async () => {
    for (const side of Object.values(devirli)) await side?.server.close();
    await devirsiz?.server.close();
  });

  const subOf = async (side, q) => Object.fromEntries((await must("Alt Hesap Mizanı", side.api.get(`/api/workspace/bank/sub-trial?${q}`))).rows.filter(row => /^(101|121)\./.test(row.sub)).map(row => [row.sub, [row.opening, row.debit, row.credit, row.balance].map(Number)]));
  const mainOf = async (side, q) => Object.fromEntries((await must("Hesap Mizanı", side.api.get(`/api/workspace/ledger?${q}`))).trial.accounts.filter(row => ["101", "121"].includes(row.code)).map(row => [row.code, [row.opening, row.debit, row.credit, row.balance].map(value => Number(value) || 0)]));
  const rollup = subs => {
    const out = {};
    for (const [sub, values] of Object.entries(subs)) out[sub.slice(0, 3)] = (out[sub.slice(0, 3)] || [0, 0, 0, 0]).map((sum, index) => Math.round((sum + values[index]) * 100) / 100);
    return out;
  };

  for (const option of OPTIONS) {
    for (const [year, q] of Object.entries(YEARS)) {
      it(`${option} · ${year}: alt hesapların toplamı = Hesap Mizanı (Devir / Borç / Alacak / Bakiye); devirsiz dosyada da`, async () => {
        for (const [name, side] of [["devirsiz", devirsiz], ["devirli", devirli[option]]]) {
          const subs = await subOf(side, q);
          assert.deepEqual(rollup(subs), await mainOf(side, q), `${name} ${year}: alt ${JSON.stringify(subs)}`);
        }
      });
    }
    it(`${option}: ayırt edici sayılar (ders 59) — 2026 devirli alt mizan boş; 2027 devirli 101.01 [0; 3.050; 2.000; 1.050], 101.02 [0; 800; 0; 800], 121.01 [0; 450; 0; 450]; Mutabakat yeşil`, async () => {
      assert.deepEqual(await subOf(devirli[option], YEARS[2026]), {});
      assert.deepEqual(await subOf(devirli[option], YEARS[2027]), { "101.01": [0, 3050, 2000, 1050], "101.02": [0, 800, 0, 800], "121.01": [0, 450, 0, 450] });
      await integrityOk(devirli[option].api, `devirli ${option}`);
    });
  }
  // DERS 59 — AYIRT EDEMEDİĞİ (İş 8 mutasyonunda B6B yaşadı): alt mizanın 'verme kaydını devrin gününe taşıma' kuralı (Ana Defter'in D4a TUR 2 kuralının eşi) bugünkü
  // devrin dosyasında ETKİSİZ — devir K'de bankada tahsilde olan evrakın verme kaydını yeni yıl dosyasında devrin gününe kendisi yazar (devir/apply.mjs 6b, D4a TUR 5),
  // ≤K günlü verme kaydı yeni yıl dosyasında kalmaz; elle ≤K'ye geri yazmayı Mutabakat kapısı reddediyor ("kayıt defterler arasında sapma oluşturacaktı (Tahsildeki Çek ve
  // Senetler …)" — 04.12 denendi). Bu sınama o ÖN KOŞULU tutar: devir verme günlerini taşımayı bırakırsa burada kırılır (ve alt mizanın kuralı o zaman etkili olur).
  it("ön koşul: devirli dosyada bankada tahsildeki evrakın verme kaydı devrin gününde (01.01.2027) — ≤K günlü verme kaydı yok", async () => {
    for (const option of OPTIONS) {
      const rows = devirli[option].store.all("SELECT given_date AS given FROM cheque_collections WHERE status = 'pending' ORDER BY given_date");
      assert.deepEqual(rows.map(row => row.given), ["2027-01-01", "2027-01-01"], option);
    }
  });
});
