// 2.5.5 tablo-m 3.4 — mali tablo satırlarının PDF ve Excel biçimi (lib/report-files.mjs, report-pdf.mjs, xlsx-write.mjs):
//   girinti HÜCRE STİLİYLE / çizim konumuyla (metne boşluk konmaz: PDF'in satır bölücüsü ve Excel yazıcısı baştaki boşluğu atar), kalem ve ara toplam KALIN, kırmızı uyarı notların üstünde,
//   dipnotlar son TOPLAM satırının altında (Excel'de bir boş satır sonra, süzgeç alanının dışında); tutar Excel'de SAYI (eksi dahil).
// Eski kodda (t255-taban) kırmızı: girinti / kalın yok, dipnot ve uyarı yazılmıyor.
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { inflateSync } from "node:zlib";
import { reportPdf, reportXlsx } from "../server/lib/report-files.mjs";
import { readZip } from "../server/lib/zip.mjs";
import { boot, must } from "./banka-210-ortak.mjs";
import { RC, ornekTicaret } from "./fixtures/mali-tablo-255.mjs";
import { pdfText, xlsxRows } from "./fixtures/rapor-dosya-oku.mjs";

const NOW = new Date(2026, 11, 31, 12, 0, 0);
const DATA = {
  title: "Gelir Tablosu",
  subtitle: "Cari Dönem 01.01.2026 – 31.12.2026",
  headers: ["Hesap", "Kalem", "Önceki Dönem", "Cari Dönem"],
  types: ["", "", "money", "money"],
  rows: [
    ["", "Faaliyet Giderleri (−)", "0,00 TL", "5.000,00 TL"],
    ["632", "Genel Yönetim Giderleri", "0,00 TL", "5.000,00 TL"],
    ["770.90", "Sınıflandırılmamış Kasa / Banka Giderleri", "", "3.000,00 TL"],
    ["", "Olağan Kâr (Zarar)", "4.000,00 TL", "-200,00 TL"],
  ],
  rowMarks: ["kalem", "hesap", "alt", "ara"],
  footers: [["", "Dönem Net Kârı (Zararı)", "4.000,00 TL", "-200,00 TL"]],
  footer: ["", "Dönem Net Kârı (Zararı)", "4.000,00 TL", "-200,00 TL"],
  notes: ["Kesin Değil — Eksi Stok: açıklama."],
  summary: [["Durum", "Kesin Değil — 1 Neden"]],
  uyari: "Aktif ile Pasif eşit değil.",
  dipnotlar: ["Birinci dipnot: bu tablolar yasal defter değildir.", "İkinci dipnot."],
};
/** Sayfa çizim komutları: metin parçaları { x, y, font } (Td / Tm konumları) — sırayla. */
function draws(buffer) {
  const text = buffer.toString("latin1");
  const out = [];
  for (const [, body] of text.matchAll(/\d+ 0 obj\n?([\s\S]*?)\nendobj/g)) {
    const stream = /stream\n([\s\S]*)\nendstream/.exec(body);
    if (!stream || !/FlateDecode/.test(body) || /FontFile|ToUnicode|Length1/.test(body)) continue;
    let content;
    try {
      content = inflateSync(Buffer.from(stream[1], "latin1")).toString("latin1");
    } catch {
      continue;
    }
    for (const [, block] of content.matchAll(/BT([\s\S]*?)ET/g)) {
      const at = /1 0 0 1 (-?[\d.]+) (-?[\d.]+) Tm|(-?[\d.]+) (-?[\d.]+) Td/.exec(block);
      const font = /\/(\w+) ([\d.]+) Tf/.exec(block);
      if (at && font) out.push({ x: Number(at[1] ?? at[3]), y: Number(at[2] ?? at[4]), font: font[1], size: Number(font[2]) });
    }
  }
  return out;
}

describe("2.5.5 3.4 — mali tablonun PDF ve Excel biçimi", () => {
  const ctx = { now: NOW, companyLabel: "001 · Örnek Ticaret", userName: "Yönetici" };

  it("Excel: girinti ve kalın yazı hücre stiliyle, tutar sayı; uyarı notlardan önce; dipnotlar bir boş satır sonra, süzgecin dışında", () => {
    const files = new Map([...readZip(reportXlsx(DATA, ctx))].map(entry => (Array.isArray(entry) ? entry : [entry.name, entry.data])));
    const sheet = Buffer.from(files.get("xl/worksheets/sheet1.xml")).toString("utf8");
    const styles = Buffer.from(files.get("xl/styles.xml")).toString("utf8");
    const xfs = [...styles.match(/<cellXfs[\s\S]*<\/cellXfs>/)[0].matchAll(/<xf [^>]*?(?:\/>|>[\s\S]*?<\/xf>)/g)].map(match => match[0]);
    const cell = ref => {
      const match = new RegExp(`<c r="${ref}"([^>]*)>([\\s\\S]*?)</c>`).exec(sheet);
      return match ? { xf: xfs[Number(/s="(\d+)"/.exec(match[1])?.[1] ?? 0)], body: match[2] } : null;
    };
    const rowOf = label => Number(new RegExp(`<c r="B(\\d+)"[^>]*><is><t[^>]*>${label}[^<]*<`).exec(sheet)[1]);
    const kalem = rowOf("Faaliyet Giderleri");
    const hesap = rowOf("Genel Yönetim Giderleri");
    assert.deepEqual([hesap, rowOf("Sınıflandırılmamış Kasa / Banka Giderleri")], [kalem + 1, kalem + 2]);
    assert.match(cell(`B${kalem}`).xf, /fontId="2" fillId="0"/, "kalem satırı kalın, dolgusuz");
    assert.match(cell(`D${kalem}`).xf, /fontId="2" fillId="0"/, "kalem tutarı kalın");
    assert.match(cell(`B${hesap}`).xf, /fontId="0".*<alignment indent="1"/, "hesap satırı 1 girinti");
    assert.match(cell(`B${hesap + 1}`).xf, /fontId="0".*<alignment indent="2"/, "alt hesap satırı 2 girinti");
    assert.ok(!/alignment/.test(cell(`D${hesap}`).xf) && !/alignment/.test(cell(`A${hesap}`)?.xf || ""), "yalnız Kalem kolonu girintili");
    assert.equal(cell(`D${kalem + 3}`).body, "<v>-200</v>", "eksi tutar SAYI");
    assert.ok(!/<t[^>]*>\s+\S/.test(sheet), "metnin başına boşluk konmadı");
    const rows = xlsxRows(reportXlsx(DATA, ctx)).map(row => row.filter(value => value !== undefined && value !== null && value !== ""));
    const at = text => rows.findIndex(row => String(row[0] ?? "").startsWith(text));
    assert.ok(at("Aktif ile Pasif eşit değil") > 0 && at("Aktif ile Pasif eşit değil") < at("Kesin Değil — Eksi Stok"), "uyarı notlardan önce");
    const total = kalem + 4;
    assert.match(sheet, new RegExp(`<row r="${total + 2}"><c r="A${total + 2}"[^>]*><is><t>Birinci dipnot`), "toplamdan sonra bir boş satır, sonra dipnot");
    assert.match(sheet, new RegExp(`<row r="${total + 3}"><c r="A${total + 3}"[^>]*><is><t>İkinci dipnot`));
    assert.match(sheet, new RegExp(`<autoFilter ref="A${kalem - 1}:D${kalem + 3}"/>`), "süzgeç alanı yalnız tablo");
  });

  it("PDF: girinti 8 / 16 punto, kalem ve ara toplam kalın, uyarı ve dipnotlar yazılı; dipnot sığmazsa yeni sayfa, kolon başlığı yinelenmez", () => {
    const text = pdfText(reportPdf(DATA, ctx)).replace(/\s+/g, " ");
    for (const part of ["Aktif ile Pasif eşit değil.", "Birinci dipnot: bu tablolar yasal defter değildir.", "İkinci dipnot."]) assert.ok(text.includes(part), part);
    assert.ok(text.indexOf("Aktif ile Pasif") < text.indexOf("Kesin Değil — Eksi Stok") && text.lastIndexOf("Dönem Net Kârı") < text.indexOf("Birinci dipnot"), "yerleri");
    const plain = { ...DATA, rowMarks: undefined };
    const marked = draws(reportPdf(DATA, ctx));
    const flat = draws(reportPdf(plain, ctx));
    assert.equal(marked.length, flat.length, "aynı sayıda metin");
    const moved = marked.map((item, index) => ({ dx: Math.round((item.x - flat[index].x) * 10) / 10, bold: item.font !== flat[index].font })).filter(item => item.dx || item.bold);
    assert.deepEqual(moved.filter(item => !item.bold).map(item => item.dx), [8, 16], "yalnız hesap ve alt hesap adı kaydı");
    assert.equal(moved.filter(item => item.bold).length, 6, "kalem ve ara toplam satırlarının üçer dolu hücresi kalın");
    const many = pdfText(reportPdf({ ...DATA, dipnotlar: Array.from({ length: 90 }, (_, index) => `Dipnot ${index + 1}.`) }, ctx));
    assert.ok(many.includes("Dipnot 90."), "son dipnot yeni sayfada");
    assert.equal(many.split("Önceki Dönem").length, pdfText(reportPdf(DATA, ctx)).split("Önceki Dönem").length, "kolon başlığı yinelenmez");
  });
});

// 2.5.5 tablo-2 P1: TOPLAM satırının etiketi dar ilk kolonda (Tarih / Vade) üç satıra iniyor, üçüncüsü çizilmiyordu ("TOPLAM Satış", "TOPLAM Karşılıksız /"). BEKLENEN: PDF'te her TOPLAM etiketi
// ekrandaki yazıyla AYNEN. Veri satırının satır sınırı durur. Eski kodda (1a52d95f9) kırmızı: etiketlerin sonu PDF'te yok.
describe("2.5.5 tablo-2 P1 — PDF'te TOPLAM satırının etiketi kesilmez", () => {
  it("Stok Hareketleri, Çek / Senet Hareketleri, Çek / Senet Portföyü: her etiket ekrandakiyle aynı", async () => {
    const side = await boot({ now: { time: "2026-12-31T10:00:00+03:00", fixed: true } });
    try {
      const { api } = side;
      const ids = await ornekTicaret(api);
      // Uzun adlar ilk kolonu gerçek dosyadaki gibi daraltır (kısa adlarda etiket iki satıra sığar, hata görünmez).
      const uzun = (await must("uzun adlı cari", api.post("/api/workspace/accounts", { name: "Anadolu Yapı İnşaat Taahhüt Sanayi ve Ticaret Limited Şirketi", type: "customer", registeredOn: "2026-01-02" }))).id;
      const mal = await must("uzun adlı mal", api.post("/api/workspace/stock", { name: "Galvanizli Çelik Raf Ayağı 200 cm Ağır Yük Tipi", code: "GCRA-200-AY-0001", unit: "Adet", unitPrice: "125000", openingQty: "12", openingDate: "2026-01-02" }));
      await must("uzun açıklamalı giriş", api.post(`/api/workspace/stock/${mal.id}/moves`, { kind: "in", reason: "return", qty: "3", unitPrice: "125000", pay: "account", accountId: uzun, date: "2026-05-05", note: "Şantiye teslimatından fazla çıkan malzemenin depoya geri alınması" }));
      const cheque = (direction, accountId, serialNo) => must(serialNo, api.post("/api/workspace/cheques", { instrument: "cheque", direction, serialNo, bank: "Test Bankası", accountId, amount: "1250000", issueDate: "2026-11-08", dueDate: "2026-11-20", note: "Şantiye teslimatına karşılık alınan evrak, aslı kasada" }));
      const open = await cheque("in", uzun, "PORTFOY-000001");
      await cheque("out", ids.anit, "PO-2");
      const bounced = await cheque("in", uzun, "KARSILIKSIZ-000003");
      assert.notEqual(open.id, bounced.id);
      await must("karşılıksız", api.post(`/api/workspace/cheques/${bounced.id}/actions`, { action: "bounce", date: "2026-11-21" }));
      await must("açılışlı mal", api.post("/api/workspace/stock", { name: "Açılışlı Mal", unit: "Adet", unitPrice: "10", openingQty: "3", openingDate: "2026-11-09" }));
      const wanted = { "stok-hareketleri": ["TOPLAM Satış İadesi", "TOPLAM Açılış Stoku"], "cek-hareketleri": ["TOPLAM Karşılıksız / İade"], "cek-portfoy": [] };
      for (const [id, labels] of Object.entries(wanted)) {
        const query = "from=2026-01-01&to=2026-12-31";
        const shown = (await must(id, api.get(`${RC}/${id}?${query}`))).footers.map(row => row.find(cell => String(cell).trim())).map(String);
        assert.ok(shown.length > 1, `${id}: ön koşul — birden çok TOPLAM satırı (${JSON.stringify(shown)})`);
        for (const label of labels) assert.ok(shown.includes(label), `${id}: ön koşul — ${label} (${JSON.stringify(shown)})`);
        const text = pdfText((await api.raw("GET", `${RC}/${id}/pdf?${query}`)).buffer).replace(/\s+/g, " ");
        for (const label of shown) assert.ok(text.includes(label), `${id}: PDF'te "${label}" tam yazılı değil`);
      }
    } finally {
      await side.server.close();
    }
  });

  it("veri satırının satır sınırı AYNEN: uzun hücre '…' ile biter, toplamınki sonuna kadar yazılır", () => {
    const long = "Bir İki Üç Dört Beş Altı Yedi Sekiz Dokuz On ".repeat(8) + "Bir İki Üç Dört Beş Altı Yedi Sekiz Dokuz On On Bir On İki On Üç On Dört On Beş Son Sözcük";
    const data = { title: "Deneme", subtitle: "", headers: ["Ad", "A", "B", "C", "D", "E", "F", "G"], types: ["", "money", "money", "money", "money", "money", "money", "money"], rows: [[long, ...Array(7).fill("1.000.000,00 TL")]], footers: [[long, ...Array(7).fill("1.000.000,00 TL")]], summary: [] };
    const text = pdfText(reportPdf(data, { now: NOW, companyLabel: "001", userName: "Yönetici" })).replace(/\s+/g, " ");
    assert.equal(text.split("Son Sözcük").length - 1, 1, "yalnız TOPLAM satırında sonuna kadar");
    assert.ok(text.includes("…"), "veri satırı kısalır");
  });
});
