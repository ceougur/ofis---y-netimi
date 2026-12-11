// 2.5.2 D4a TUR 1 — S-UZ-1 = A (kullanıcı 27.11 15:23 UTC) ve uzmanın İLK KABUL TESTİ AYNEN (ekran / rapor tarafı), devir satırı koruması (G-2), banka açılış günü (K+1).
// Uzman: "Aralıkta 10.000 TL fatura kesilsin ve 4.000 TL tahsil edilsin. Devirden önce 2 Ocak'a 1.000 TL banka tahsilatı girilsin. Devir 5 Ocak'ta çalıştırıldığında açılış 6.000 TL,
// Ocak tahsilatı 1.000 TL, güncel açık bakiye 5.000 TL görünmeli. Yaşlandırma raporu da faturanın orijinal vadesini göstermeli."
// Devirli dosyayı TEST YARDIMCISI kurar (test/fixtures/devir-d4a-yeni-yil.mjs — D4b'nin yerine geçmez). Ölçüt: DEVİRLİ = DEVİRSİZ; raporlar ekran = PDF = Excel.
// Devir açılış satırları (devir_run) satış / tahsilat / ödeme raporlarına GİRMEZ; 03.10 kuralı (Excel'den gelen açılış tahsilat toplamına dahil) devir_run'sız açılışta AYNEN.
// DERS 59 (D4a TUR 11): vade 20.12.2026 verisi yaşlandırmada doğru ile yanlışı ayırmaz (ikisi de 1–30) — ayırt edici ikinci veri (vade 30.11.2026, iki seçenek) dosyanın sonunda.
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { iletiDenetimi } from "../server/lib/devir/iletiler.mjs";
import { boot, must, pdfText, xlsxSheets } from "./banka-210-ortak.mjs";
import { devirliKur } from "./fixtures/devir-d4a-yeni-yil.mjs";

const K = "2026-12-31";
const NOW = { time: "2027-01-05T10:00:00+03:00", fixed: true };
const JAN = "from=2027-01-01&to=2027-01-31";
const pay = { cash: [], cheques: [], endorse: [], rest: "open" };
const money = text => Number(String(text || "0").replace(/[^\d,-]/g, "").replace(",", "."));

describe("D4a tur 1 — uzmanın ilk kabul testi (ekran / rapor) + S-UZ-1 + devir satırı koruması", () => {
  let devirsiz;
  let devirli;
  const ids = {};
  before(async () => {
    devirsiz = await boot({ now: NOW });
    const api = devirsiz.api;
    ids.u = (await must("cari", api.post("/api/workspace/accounts", { name: "Uzman Müşterisi", type: "customer" }))).id;
    ids.bank = (await must("banka", api.post("/api/workspace/bank/accounts", { bankName: "Ziraat Bankası", name: "Ana TL Hesabı", kind: "demand", currency: "TRY", opening: { date: "2026-01-01", amount: "0", confirmed: true } }))).id;
    ids.f = (await must("Aralık faturası", api.post("/api/workspace/invoices", { kind: "sale", accountId: ids.u, issueDate: "2026-12-01", lines: [{ name: "Hizmet", qty: 1, unitPrice: 10000, discountRate: 0, vatRate: 0 }], payment: { ...pay, dueDate: "2026-12-20" }, force: true }))).id;
    await must("Aralık tahsilatı", api.post(`/api/workspace/accounts/${ids.u}/entries`, { kind: "in", amount: "4000", date: "2026-12-15", note: "Aralık", method: "cash", cashForce: true }));
    await must("2 Ocak banka tahsilatı", api.post(`/api/workspace/accounts/${ids.u}/entries`, { kind: "in", amount: "1000", date: "2027-01-02", note: "Ocak", method: "bank", bankAccountId: ids.bank }));
    ids.no = devirsiz.store.get("SELECT number FROM invoices WHERE id = ?", ids.f).number;
    devirli = await devirliKur(devirsiz, { K, now: NOW });
  });
  after(async () => {
    await devirli?.server.close();
    await devirsiz?.server.close();
  });

  it("ön koşul (veri tabanı, ders 3): devirli dosyada ≤K satır yok; açılış satırları devir_run ile; 02.01 tahsilat aynen; taban 31.12.2026", () => {
    const s = devirli.store;
    assert.equal(s.get("SELECT COUNT(*) AS n FROM account_entries WHERE date <= ?", K).n, 0);
    assert.equal(s.get("SELECT COUNT(*) AS n FROM invoices").n, 0, "≤K fatura budandı (açık kalem oldu — G2)");
    const rows = s.all("SELECT kind, amount, date, due_date AS due, devir_run AS run FROM account_entries WHERE account_id = ? ORDER BY date, rowid", ids.u).map(row => [row.kind, Number(row.amount), row.date, row.due, row.run !== ""]);
    assert.deepEqual(rows.filter(row => row[4]).map(row => row.slice(0, 4)).sort(), [["credit", 4000, "2027-01-01", ""], ["debt", 4000, "2027-01-01", ""], ["debt", 6000, "2027-01-01", "2026-12-20"]].sort(), "Borç / Alacak Toplamı + açık kalem (asıl vade)");
    assert.equal(rows.filter(row => row[4]).reduce((sum, row) => sum + (row[0] === "debt" ? row[1] : -row[1]), 0), 6000, "açılış 6.000");
    assert.deepEqual(rows.find(row => !row[4]), ["in", 1000, "2027-01-02", "", false]);
    assert.equal(devirli.server.app.period.devirBase(), K);
  });

  it("uzman: güncel açık bakiye 5.000 (cari kartı) — devirli = devirsiz", async () => {
    for (const side of [devirsiz, devirli]) {
      const list = await must("Cari Listesi", side.api.get("/api/workspace/accounts"));
      assert.equal(list.accounts.find(item => item.id === ids.u).balance, 5000);
    }
  });

  it("uzman: Ocak tahsilatı 1.000 — Cari Bazında Tahsilat (ekran = PDF = Excel), açılış dahil DEĞİL; devirli = devirsiz", async () => {
    for (const side of [devirsiz, devirli]) {
      const report = await must("cari-tahsilat", side.api.get(`/api/workspace/report-center/cari-tahsilat?${JAN}`));
      const total = report.summary.find(row => row[0] === "Toplam");
      assert.equal(money(total[1]), 1000, `ekran toplam ${JSON.stringify(report.summary)}`);
      assert.equal(money(report.summary.find(row => row[0] === "Önceden Ödenen (Açılış)")[1]), 0);
      const pdf = await side.api.raw("GET", `/api/workspace/report-center/cari-tahsilat/pdf?${JAN}`);
      assert.equal(pdf.status, 200);
      assert.match(pdfText(pdf.buffer), /1\.000,00/);
      const xlsx = await side.api.raw("GET", `/api/workspace/report-center/cari-tahsilat/xlsx?${JAN}`);
      assert.equal(xlsx.status, 200);
      const sheet = JSON.stringify(await xlsxSheets(xlsx.buffer));
      assert.match(sheet, /1000|1\.000/);
      assert.doesNotMatch(sheet, /6000|6\.000/, "Excel'de açılış 6.000 yok");
    }
  });

  it("uzman: Cari Listesi'nin Tahsilat Dönemi (Bu Ay) 1.000 — açılış dahil DEĞİL; devirli = devirsiz", async () => {
    for (const side of [devirsiz, devirli]) {
      const list = await must("Cari Listesi", side.api.get("/api/workspace/accounts?period=month"));
      const row = list.accounts.find(item => item.id === ids.u);
      assert.equal(row.collected.total, 1000, JSON.stringify(row.collected));
      assert.equal(row.collected.opening, 0);
    }
  });

  it("uzman: yaşlandırma raporunda faturanın ASIL vadesi — Vade Gecikme 16 gün (20.12.2026 → 05.01.2027), 1–30 gün 5.000; devirli = devirsiz (ekran = PDF = Excel)", async () => {
    const out = [];
    for (const side of [devirsiz, devirli]) {
      const report = await must("alacak-yaslandirma", side.api.get("/api/workspace/report-center/alacak-yaslandirma"));
      const row = report.rows.find(cells => cells[0] === "Uzman Müşterisi");
      assert.ok(row, JSON.stringify(report.rows).slice(0, 400));
      assert.equal(row[1], "16", `Vade Gecikme (asıl vade 20.12.2026): ${JSON.stringify(row)}`);
      assert.equal(money(row[3]), 5000, "1–30 Gün");
      const pdf = await side.api.raw("GET", "/api/workspace/report-center/alacak-yaslandirma/pdf");
      assert.equal(pdf.status, 200);
      assert.match(pdfText(pdf.buffer), /Uzman M/);
      const xlsx = await side.api.raw("GET", "/api/workspace/report-center/alacak-yaslandirma/xlsx");
      assert.equal(xlsx.status, 200);
      out.push({ row, summary: report.summary });
    }
    // BİLİNEN SINIF (D4b / G-4 — TUR 2'YE; raporda 'DEVİRLİ ≠ DEVİRSİZ sayaçları'): devir açık kaleminin FATURA kökeni yeni yıl dosyasında yok (fatura arşivde; arşiv başvurusu G-4 tablosu
    // bu turda yazılmadı) → kalem "Faturasız Alacak (dilimlere dahil)" sütununda görünür (devirsiz 0). Dilimler, gecikme günü ve toplamlar aynı.
    const FATURASIZ = 7;
    const strip = cells => cells.filter((_, index) => index !== FATURASIZ);
    assert.deepEqual(strip(out[1].row), strip(out[0].row), "satır (Faturasız sütunu dışında) aynı");
    // 2.5.2 D4c TUR 3 BİLEREK DEĞİŞTİ (B5; S-D4A11-3 = A — devirli Alacak Yaşlandırma devirsiz gibi): devir fatura kalemi faturanın kalemi olarak yaşlanır, 'Faturasız'a düşmez.
    assert.deepEqual([out[0].row[FATURASIZ], out[1].row[FATURASIZ]].map(money), [0, 0], "Faturasız sütunu devirli = devirsiz (0)");
    assert.deepEqual(out[1].row, out[0].row, "satır (Faturasız dahil) aynı");
    assert.deepEqual(out[1].summary, out[0].summary, "özet (Faturasız satırı dahil) aynı");
  });

  it("DEVİRLİ = DEVİRSİZ (Ocak): satış / tahsilat / ödeme ve Kasa / banka raporlarının özeti", async () => {
    const reports = ["cari-tahsilat", "taksit-tahsilatlari", "fatura-satis", "fatura-alis", "cari-satis-alis", "kayit-tahsilatlari", "kasa-hareketleri", "kasa-gunluk", "kasa-aylik", "banka-hareket", "banka-gunluk"];
    const diffs = [];
    for (const id of reports) {
      const a = await devirsiz.api.get(`/api/workspace/report-center/${id}?${JAN}`);
      const b = await devirli.api.get(`/api/workspace/report-center/${id}?${JAN}`);
      assert.equal(a.status, 200, `${id} devirsiz ${JSON.stringify(a.data).slice(0, 200)}`);
      assert.equal(b.status, 200, `${id} devirli ${JSON.stringify(b.data).slice(0, 200)}`);
      if (JSON.stringify(a.data.summary) !== JSON.stringify(b.data.summary)) diffs.push({ id, devirsiz: a.data.summary, devirli: b.data.summary });
    }
    assert.deepEqual(diffs, []);
  });

  it("devir satırı korunur (409 devir-row, DEVİR NEDEN DURDU iletisi): cari açılış satırı düzeltilemez / silinemez; veri tabanı aynen", async () => {
    const row = devirli.store.get("SELECT id, amount FROM account_entries WHERE account_id = ? AND devir_run <> '' AND due_date <> ''", ids.u);
    const put = await devirli.api.put(`/api/workspace/accounts/${ids.u}/entries/${row.id}`, { kind: "debt", amount: "7000", date: "2027-01-01", note: "x" });
    assert.equal(put.status, 409, JSON.stringify(put.data).slice(0, 300));
    assert.equal(put.code, "devir-row");
    const del = await devirli.api.del(`/api/workspace/accounts/${ids.u}/entries/${row.id}`);
    assert.equal(del.status, 409);
    assert.equal(del.code, "devir-row");
    assert.equal(Number(devirli.store.get("SELECT amount FROM account_entries WHERE id = ?", row.id).amount), Number(row.amount));
    const ileti = put.data.ileti;
    assert.deepEqual(iletiDenetimi(ileti), []);
    assert.match(ileti.neOldu, /devir açılış satırıdır/);
  });

  it("banka: açılış günü K+1 (01.01.2027), devir açılışı Açılışı Düzelt ile değişmez; devirden SONRA açılan hesabın kendi açılışı düzeltilir", async () => {
    const account = devirli.store.get("SELECT opening_date AS d FROM bank_accounts WHERE id = ?", ids.bank);
    assert.equal(account.d, "2027-01-01");
    const fix = await devirli.api.post(`/api/workspace/bank/accounts/${ids.bank}/opening`, { date: "2027-01-01", amount: "5", confirmed: true });
    assert.equal(fix.status, 409, JSON.stringify(fix.data).slice(0, 300));
    assert.equal(fix.code, "devir-row");
    const fresh = await must("yeni hesap", devirli.api.post("/api/workspace/bank/accounts", { bankName: "Vakıfbank", name: "Yeni Hesap", kind: "demand", currency: "TRY", opening: { date: "2027-01-03", amount: "100", confirmed: true } }));
    const again = await devirli.api.post(`/api/workspace/bank/accounts/${fresh.id}/opening`, { date: "2027-01-03", amount: "150", confirmed: true });
    assert.equal(again.status, 200, JSON.stringify(again.data).slice(0, 300));
    assert.equal(devirli.store.get("SELECT opening_date AS d FROM bank_accounts WHERE id = ?", fresh.id).d, "2027-01-03", "kendi açılış günü korunur");
  });
});

// 2.5.2 D4a TUR 11 İş 1 (DK B4 — BM-D4A9-5 (2); DERS 59): yukarıdaki veri (vade 20.12.2026) doğruyu yanlıştan AYIRMIYORDU — doğru (asıl vade, 16 gün) da yanlış (devrin
// Borç Toplamı satırı kalanı önce üstlenir, 01.01 → 4 gün) da 1–30 güne düşer. AYIRT EDİCİ İKİNCİ VERİ: vade 30.11.2026 → doğru dilim 31–60 (36 gün); yanlış yollar:
// toplam satırı önce → 1–30: 4.000 + 31–60: 1.000; açık kalem devir gününden → 1–30: 5.000 (gecikme 4); belge gününden (10.11) → 31–60 ama gecikme 56. İki devir seçeneğinde.
describe("D4a TUR 11 — uzman verisi vade 30.11.2026: yaşlandırma asıl vadeyle 31–60 gün, iki devir seçeneğinde devirli = devirsiz", () => {
  let devirsiz;
  const devirli = {};
  let accountId;
  before(async () => {
    devirsiz = await boot({ now: NOW });
    const api = devirsiz.api;
    accountId = (await must("cari", api.post("/api/workspace/accounts", { name: "Uzman Müşterisi", type: "customer" }))).id;
    await must("kasa açılışı", api.post("/api/workspace/cash/opening", { amount: "10000", date: "2026-01-01" }));
    await must("Kasım faturası", api.post("/api/workspace/invoices", { kind: "sale", accountId, issueDate: "2026-11-10", lines: [{ name: "Hizmet", qty: 1, unitPrice: 10000, discountRate: 0, vatRate: 0 }], payment: { ...pay, dueDate: "2026-11-30" }, force: true }));
    await must("Aralık tahsilatı", api.post(`/api/workspace/accounts/${accountId}/entries`, { kind: "in", amount: "4000", date: "2026-12-15", note: "Aralık", method: "cash", cashForce: true }));
    await must("2 Ocak tahsilatı", api.post(`/api/workspace/accounts/${accountId}/entries`, { kind: "in", amount: "1000", date: "2027-01-02", note: "Ocak", method: "cash", cashForce: true }));
    for (const option of ["borc-alacak", "sadece-bakiye"]) devirli[option] = await devirliKur(devirsiz, { K, option, now: NOW });
  });
  after(async () => {
    for (const side of Object.values(devirli)) await side?.server.close();
    await devirsiz?.server.close();
  });

  for (const option of ["borc-alacak", "sadece-bakiye"]) {
    it(`${option}: Vade Gecikme 36, 1–30 gün 0, 31–60 gün 5.000; satır ('Faturasız' dışında) devirli = devirsiz`, async () => {
      const rows = [];
      for (const side of [devirsiz, devirli[option]]) {
        const report = await must("alacak-yaslandirma", side.api.get("/api/workspace/report-center/alacak-yaslandirma"));
        const row = report.rows.find(cells => cells[0] === "Uzman Müşterisi");
        assert.ok(row, JSON.stringify(report.rows).slice(0, 400));
        assert.deepEqual([row[1], money(row[3]), money(row[4])], ["36", 0, 5000], `${side === devirsiz ? "devirsiz" : "devirli"}: ${JSON.stringify(row)}`);
        rows.push(row.filter((_, index) => index !== 7));
      }
      assert.deepEqual(rows[1], rows[0]);
    });
  }
});
