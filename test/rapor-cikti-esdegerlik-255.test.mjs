// 2.5.5 tablo-m M25: rapor altyapısına eklenenler (satır türü, dipnot, uyarı, hesap süzgeci) ÖBÜR raporlara sızmaz. Aynı işlemlerle kurulan şirketin eski raporlarının yanıtı ve PDF / Excel
// dosyalarının İÇERİĞİ, v2.5.4 tabanının (t255-taban) kendi koduyla üretilmiş kayıtla birebir aynıdır.
// Kayıt: test/fixtures/rapor-cikti-taban-255.json — bu dosya eski ağaçta HOF_TABAN_YAZ=<dosya> ile koşularak üretildi (elle yazılmadı). Dosya özetleri sıkıştırılmamış içeriktendir (sıkıştırma
// Node sürümüyle değişir); oluşturma saati yerel öğle (saat diliminden bağımsız).
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { after, before, describe, it } from "node:test";
import { inflateSync } from "node:zlib";
import { reportPdf, reportXlsx } from "../server/lib/report-files.mjs";
import { readZip } from "../server/lib/zip.mjs";
import { BANK, TODAY, bootBank, must, openAccount } from "./banka-210-hesap-ortak.mjs";

const RC = "/api/workspace/report-center";
const FILE = new URL("./fixtures/rapor-cikti-taban-255.json", import.meta.url);
const sha = parts => {
  const hash = createHash("sha256");
  for (const part of parts) hash.update(part).update("\0");
  return hash.digest("hex");
};
/** PDF'in sıkıştırılmamış içeriği: nesnelerin akışları açılır (uzunlukları sıkıştırmaya bağlı alanlar ayıklanır). */
function pdfContent(buffer) {
  const text = buffer.toString("latin1");
  return [...text.matchAll(/\d+ 0 obj\n?([\s\S]*?)\nendobj/g)].map(([, body]) => {
    const stream = /^([\s\S]*?)stream\n([\s\S]*)\nendstream/.exec(body);
    if (!stream) return body.replace(/\/(CreationDate|ModDate) \([^)]*\)/g, ""); // UTC yazılır; saat dilimiyle değişir
    const head = stream[1].replace(/\/Length1? \d+/g, "");
    return head + (/FlateDecode/.test(stream[1]) ? inflateSync(Buffer.from(stream[2], "latin1")).toString("latin1") : stream[2]);
  });
}
/** Excel'in parçaları (oluşturma damgası — docProps/core.xml — UTC yazıldığından dışarıda). */
const xlsxContent = buffer => [...readZip(buffer)].map(entry => (Array.isArray(entry) ? entry : [entry.name, entry.data])).filter(([name]) => name !== "docProps/core.xml").sort(([a], [b]) => (a < b ? -1 : 1)).flatMap(([name, data]) => [name, Buffer.from(data)]);

const pay = { cash: [], cheques: [], endorse: [], rest: "open" };
// Ad → [rapor, ek süzgeç, cari gerekli mi].
const REPORTS = {
  "kasa-hareketleri": ["kasa-hareketleri"],
  "cari-ekstre": ["cari-ekstre", "", true],
  "ayrintili-cari-ekstre": ["cari-ekstre", "&items=1", true],
  yevmiye: ["yevmiye"],
  "hesap-mizani": ["hesap-mizani"],
  "banka-hareket": ["banka-hareket"],
  "kdv-ozeti": ["kdv-ozeti"],
  "fatura-satis": ["fatura-satis"],
  "stok-durumu": ["stok-durumu"],
};

describe("2.5.5 M25 — eski raporların yanıtı ve dosyaları değişmedi", () => {
  let ctx;
  let api;
  let customer;
  const got = {};
  before(async () => {
    ctx = await bootBank({ now: { time: "2026-10-08T12:00:00", fixed: true } }); // yerel öğle: "Saat" kolonu her saat diliminde 12:00
    api = ctx.api;
    await must("sihirbazı kapat", api.post(`${BANK}/setup/dismiss`, {}));
    const bank = await openAccount(api, { bankName: "Ziraat Bankası", name: "Ana TL Hesabı", kind: "demand", opening: { date: "2026-10-01", amount: "10.000", confirmed: true } });
    customer = await must("müşteri", api.post("/api/workspace/accounts", { name: "Deniz Yapı", type: "customer" }));
    const supplier = await must("tedarikçi", api.post("/api/workspace/accounts", { name: "Anıt Yapı Malzemeleri", type: "supplier" }));
    const item = await must("ürün", api.post("/api/workspace/stock", { name: "Çimento 50 Kg", unit: "Adet", unitPrice: "100", openingQty: "10", openingDate: "2026-01-10" }));
    await must("kasa girişi", api.post("/api/workspace/cash", { kind: "in", amount: "5000", description: "Danışmanlık", date: "2026-02-01" }));
    await must("alış", api.post("/api/workspace/invoices", { kind: "purchase", accountId: supplier.id, number: "AL-1", issueDate: "2026-03-01", lines: [{ itemId: item.id, name: "", qty: 20, unitPrice: 100, discountRate: 0, vatRate: 20 }], payment: pay, force: true }));
    await must("satış", api.post("/api/workspace/invoices", { kind: "sale", accountId: customer.id, issueDate: "2026-05-04", lines: [{ itemId: item.id, name: "", qty: 5, unitPrice: 200, discountRate: 0, vatRate: 20 }, { name: "Nakliye — Kartal Şantiyesi", qty: 1, unitPrice: 250.5, discountRate: 0, vatRate: 20 }], payment: pay, force: true }));
    await must("nakit tahsilat", api.post(`/api/workspace/accounts/${customer.id}/entries`, { kind: "in", method: "cash", date: "2026-06-01", amount: "400,40" }));
    await must("havale", api.post(`/api/workspace/accounts/${customer.id}/entries`, { kind: "in", method: "bank", bankAccountId: bank.id, date: TODAY, amount: "250" }));
    await must("kasa çıkışı", api.post("/api/workspace/cash", { kind: "out", amount: "300", description: "Kırtasiye", date: "2026-08-15" }));
    for (const [id, [report, extra = "", needsAccount = false]] of Object.entries(REPORTS)) {
      const data = await must(id, api.get(`${RC}/${report}?preset=thisYear${extra}${needsAccount ? `&account=${customer.id}` : ""}`));
      delete data.query.account;
      const options = { now: new Date(2026, 9, 8, 12, 0, 0), companyLabel: "001 · Örnek Ticaret", userName: "Yönetici" };
      got[id] = { data, pdf: sha(pdfContent(reportPdf(data, options))), xlsx: sha(xlsxContent(reportXlsx(data, options))) };
    }
    if (process.env.HOF_TABAN_YAZ) writeFileSync(process.env.HOF_TABAN_YAZ, `${JSON.stringify(got, null, 1)}\n`);
  });
  after(() => ctx?.server.close());

  it("yanıt (satırlar, toplamlar, notlar, alanların kendisi) ve PDF / Excel içeriği tabanla aynı", () => {
    const want = JSON.parse(readFileSync(FILE, "utf8"));
    assert.ok(Object.keys(want).length >= 6, `kayıtlı rapor: ${Object.keys(want).join(", ")}`);
    assert.ok(want["ayrintili-cari-ekstre"].data.rowMarks?.includes("item"), "satır türü taşıyan eski rapor örnekte var (Ayrıntılı Cari Ekstre)");
    assert.ok(want["kasa-hareketleri"].data.rows.length >= 3 && want.yevmiye.data.rows.length >= 10, "örnek dolu");
    assert.deepEqual(Object.keys(got).sort(), Object.keys(want).sort());
    // BEKLENTİ BİLEREK DEĞİŞTİ (2.5.5; bağımsız gözün bulgusu): Yevmiye'nin PDF hücresi altı satıra kadar sarılır — uzun açıklamada "KDV İndirim Dönemi"nin yılı kesiliyordu (kdv-donem-etiketi-255).
    // Yanıtta yeni alan yalnız budur; kısa açıklamalı PDF'in ve Excel'in içeriği tabanla aynıdır.
    const { pdfCellLines, ...yevmiye } = got.yevmiye.data;
    assert.equal(pdfCellLines, 6, "Yevmiye: PDF hücresinin en çok satırı");
    got.yevmiye.data = yevmiye;
    // BEKLENTİ BİLEREK DEĞİŞTİ (2.5.8 S-258-38 = A): Hesap Planı Mizanı'nın satırı o hesabın aynı dönemdeki Büyük Defter'ini açar; yanıtta yeni alan yalnız budur.
    const { rowLinks, ...mizan } = got["hesap-mizani"].data;
    assert.deepEqual(rowLinks.map(row => row.hesap), mizan.rows.map(row => row[0]), "Hesap Planı Mizanı: satırın düğmesi");
    got["hesap-mizani"].data = mizan;
    for (const id of Object.keys(want)) {
      assert.deepEqual(got[id].data, want[id].data, `${id}: yanıt`);
      assert.equal(JSON.stringify(got[id].data), JSON.stringify(want[id].data), `${id}: alan sırası`);
      assert.equal(got[id].pdf, want[id].pdf, `${id}: PDF içeriği`);
      assert.equal(got[id].xlsx, want[id].xlsx, `${id}: Excel içeriği`);
    }
  });
});
