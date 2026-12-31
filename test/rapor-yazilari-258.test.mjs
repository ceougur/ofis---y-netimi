// 2.5.8 (S-258-16 = A, yazılar 3, 4, 13): Büyük Defter'in Kasa satırında cari · KDV Özeti'nde iptal edilen fatura belge sayılmaz · Birleşik Rapor'da "(Çek / Senet Dahil)". Hiçbir tutar değişmez.
// HANGİ YANLIŞ KOD GEÇERDİ? Maddedeki ilk cariyi her zaman yazan → iki carili madde · cariyi satırın kendi carisi sayan → Kasa'da cari süzgeci / 120'nin süzülmüş toplamı · iptali 0 sayan → TOPLAM Satış 3 ·
//   yalnız başlığı değiştiren → özetteki iki ad.
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { accountLedgerOf } from "../server/lib/account-ledger.mjs";
import { boot } from "./banka-210-ortak.mjs";
import { islemler, saat } from "./fixtures/para-254-ortak.mjs";
import { pdfText, xlsxRows } from "./fixtures/rapor-dosya-oku.mjs";

const YIL = "from=2026-01-01&to=2026-12-31";

describe("2.5.8 — rapor yazıları", () => {
  let side;
  let p;
  const id = {};
  before(async () => {
    const s = saat("2026-11-02");
    side = await boot({ now: s.now });
    p = islemler(side.api, (await side.api.post("/api/companies", { name: "Yazılar" })).data.company.id);
    id.ayse = await p.cari("Ayşe Demir");
    id.no = (await p.ok("cari", side.api.get(p.w(`accounts/${id.ayse}`)))).refNo;
    id.can = await p.cari("Can Ak");
    await p.kayit(id.ayse, "debt", 900, "2026-11-02");
    await p.kayit(id.ayse, "in", 700, "2026-11-02");
    await p.ok("Kasa çıkışı", side.api.post(p.w("cash"), { kind: "out", amount: "70", date: "2026-11-02", description: "Kargo", cashForce: true }));
    for (const fiyat of [100, 200, 400]) id[fiyat] = (await p.fatura(id.can, "2026-11-02", 1, { rest: "open" }, { fiyat })).id;
    await p.iptal(id[400]);
    const cek = (direction, amount, accountId) => p.ok("çek", side.api.post(p.w("cheques"), { direction, instrument: "cheque", amount: String(amount), issueDate: "2026-11-02", dueDate: "2026-12-10", drawer: "X", serialNo: `C-${amount}`, accountId }));
    await cek("in", 50, id.ayse);
  });
  after(() => side?.server.close());

  it("a3 — Büyük Defter: Kasa satırında tahsilatın carisi; carisiz çıkışta boş; bakiye aynı", async () => {
    const data = await p.rapor("buyuk-defter", `${YIL}&glAccount=100`);
    assert.deepEqual(data.rows.slice(1).map(row => [row[1], row[4], row[7]]), [["Kasa", "", "70,00 TL"], ["Cari tahsilat", `Ayşe Demir · ${id.no}`, "630,00 TL"]]);
  });
  it("a3 — 120'de cari süzgeci yalnız o carinin satırları (karşı satırın carisi süzgece girmez)", async () => {
    const data = await p.rapor("buyuk-defter", `${YIL}&glAccount=120&account=${id.ayse}`);
    assert.deepEqual([...new Set(data.rows.slice(1).map(row => row[4]))], [`Ayşe Demir · ${id.no}`]);
    assert.equal(data.footers.at(-1)[7], "150,00 TL");
  });
  it("a3 — maddede iki cari varsa yazılmaz; satırın kendi carisi değişmez", () => {
    const line = (account, debit, credit, party) => ({ account, debit, credit, ...(party ? { party } : {}) });
    const book = () => [{ id: "x:1", date: "2026-01-01", source: "İki", lines: [line("100", 300, 0), line("120", 0, 100, "a"), line("120", 0, 200, "b")] }, { id: "x:2", date: "2026-01-02", source: "Tek", lines: [line("100", 50, 0), line("120", 0, 50, "a")] }];
    const oku = hesap => accountLedgerOf({ store: null, ledger: { snapshots: { state: () => ({ coverage: "" }) }, book }, hesap }).satirlar.map(row => [row.party, row.maddeParty]);
    assert.deepEqual(oku("100"), [["", undefined], ["", "a"]]);
    assert.deepEqual(oku("120"), [["a", undefined], ["b", undefined], ["a", undefined]]);
  });
  it("a4 — KDV Özeti: 3 satış, 1 iptal → TOPLAM Satış 2 belge; iptal satırı −1; tutarlar aynı", async () => {
    const data = await p.rapor("kdv-ozeti", YIL);
    const belge = ad => data.rows.filter(row => row[1] === ad).map(row => [row[3], row[4]]);
    assert.deepEqual([belge("Satış"), belge("İptal Edilen Satış Faturası")], [[["3", "700,00 TL"]], [["-1", "-400,00 TL"]]]);
    const toplam = data.footers.find(row => row.includes("TOPLAM Satış"));
    assert.deepEqual([toplam[3], toplam[4]], ["2", "300,00 TL"]);
  });
  it("a13 — Birleşik Rapor: kolon ve özet adı çeki de söyler (ekran, PDF, Excel)", async () => {
    const data = await p.ok("Birleşik Rapor", side.api.get("/api/companies/report"));
    const ADLAR = ["Toplam Alacak (Çek / Senet Dahil)", "Toplam Borç (Çek / Senet Dahil)"];
    for (const ad of ADLAR) assert.ok(data.headers.includes(ad), ad);
    assert.ok(!data.headers.some(ad => ad.startsWith("Cari ")), data.headers.join(" | "));
    // Ayşe 900 − 700 − 50 (çek alındı) = 150 · Can 300 · portföydeki çek 50.
    assert.equal(data.totals[data.headers.indexOf(ADLAR[0])], 500);
    const pdf = pdfText((await side.api.raw("GET", "/api/companies/report.pdf")).buffer);
    assert.equal(pdf.split("Toplam Cari").length, 1, "eski özet adı kalmadı");
    for (const ad of ADLAR) assert.ok(pdf.includes(ad), `PDF özeti: ${ad}`);
    assert.ok(xlsxRows((await side.api.raw("GET", "/api/companies/report.xlsx")).buffer).some(row => ADLAR.every(ad => row.includes(ad))));
  });
});
