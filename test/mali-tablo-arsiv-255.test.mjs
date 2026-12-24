// 2.5.5 tablo-m 3.5 (M8–M11, M13): mali tabloların sütunu devredilmiş yıla düşerse o yılın ARŞİVİNDEN okunur (sütun başına aynı kural; canlı dosyada o yıl budanmıştır). BEKLENENLER ELLE:
//   iş emri §5 "Örnek Ticaret" (fixtures/mali-tablo-255.mjs); devir programın kendi Yeni Yıla Devret yolu (ön izleme + takas).
// DERS 59: canlı dosyadan okunursa 0 ve 0 · 2025 arşivi aranırsa Önceki boş (2025'in kayıtları da 2026 arşivindedir) · şirket karışırsa 002'de 300 · açılamayan arşiv 0,00 diye yazılırsa
//   M11 yanlış sayı gösterir.
// Eski kodda (t255-taban) kırmızı: raporlar yok (404).
import assert from "node:assert/strict";
import { existsSync, renameSync } from "node:fs";
import path from "node:path";
import { after, before, describe, it } from "node:test";
import { NOW, ROOT, at, boot, must, restart, takas } from "./fixtures/devir-d4b2-ortak.mjs";
import { RC, ornekTicaret, rowOf } from "./fixtures/mali-tablo-255.mjs";
import { pdfText, xlsxRows } from "./fixtures/rapor-dosya-oku.mjs";

const GT = `${RC}/gelir-tablosu`;
const BL = `${RC}/bilanco`;
const foot = (data, name) => data.footers.find(row => row[1] === name)?.slice(2);
const NET = "Dönem Net Kârı (Zararı)";

describe("2.5.5 mali tablolar — devredilmiş yılın sütunu arşivinden", () => {
  let ctx;
  let api;
  let second;
  before(async () => {
    ctx = await boot({ now: NOW });
    api = ctx.api;
    await ornekTicaret(api);
    second = (await must("002", api.post("/api/companies", { name: "Arşiv İkinci" }))).company.id;
    await must("002 defter türü", api.put(at("/api/workspace/invoices/settings", second), { bookType: "balance" }));
    await must("002 kasa", api.post(at("/api/workspace/cash", second), { kind: "in", amount: "500", method: "cash", date: "2026-04-04", description: "Danışmanlık" }));
    for (const company of [ROOT, second]) {
      const { job } = await takas(api, { company });
      assert.equal(job.state, "done", `${company} devri: ${JSON.stringify(job.error || job).slice(0, 500)}`);
      // Yeni yıl dosyası program yeniden başlarken devreye girer.
      ctx = await restart(ctx);
      api = ctx.api;
    }
  });
  after(() => ctx?.server.close());
  const archiveFile = company => {
    const { companies } = ctx.app.context;
    return path.join(companies.archiveDirFor(companies.get(company), "2026"), "destekofis.sqlite");
  };

  it("M11: arşiv dosyası rapor hiç istenmeden yerinden alınmış → rapor 200, Önceki sütun BOŞ + cümle, Cari sütun aynı; 'Geçen Yıl' 503", async () => {
    const file = archiveFile(ROOT);
    assert.ok(existsSync(file), "ön koşul: arşiv dosyası yerinde");
    renameSync(file, `${file}.kenar`);
    try {
      const data = await must("gelir tablosu", api.get(`${GT}?from=2027-01-01&to=2027-03-31`));
      assert.ok(data.rows.length === 0 || data.rows.every(row => row[2] === ""), "Önceki hücreleri boş (0,00 değil)");
      const sheet = await must("bilanço", api.get(`${BL}?to=2027-01-05`));
      assert.ok(sheet.rows.length > 0 && sheet.rows.every(row => row[2] === ""));
      assert.deepEqual(foot(sheet, "Aktif Toplamı"), ["", "46.400,00 TL"]);
      for (const out of [data, sheet]) {
        const note = out.notes.find(text => text.startsWith("Önceki Dönem gösterilemedi: 2026 arşivi açılamadı ("));
        assert.match(note || "", /[^.]\)\. Cari Dönem etkilenmez\.$/, JSON.stringify(out.notes));
        assert.ok(!note.includes(file), "dosya yolu ekrana yazılmaz");
      }
      const blocked = await api.get(`${GT}?from=2026-01-01&to=2026-12-31`);
      assert.deepEqual([blocked.status, blocked.code], [503, "mali-tablo-arsiv"]);
      assert.match(blocked.error, /^Gelir Tablosu gösterilemedi: 2026 arşivi açılamadı \(.+\)\.$/);
      const sheetBlocked = await api.get(`${BL}?to=2026-12-31`);
      assert.deepEqual([sheetBlocked.status, sheetBlocked.code], [503, "mali-tablo-arsiv"]);
      assert.match(sheetBlocked.error, /^Bilanço gösterilemedi: 2026 arşivi açılamadı/);
    } finally {
      renameSync(`${file}.kenar`, file);
    }
  });

  it("M8: 2027 dosyasında Gelir Tablosu 'Geçen Yıl' — iki sütun da 2026 arşivinden; ekran, PDF, Excel aynı; satırda düğme yok", async () => {
    const query = "from=2026-01-01&to=2026-12-31";
    const data = await must("geçen yıl", api.get(`${GT}?${query}`));
    assert.deepEqual(foot(data, NET), ["4.000,00 TL", "-200,00 TL"]);
    assert.equal(data.subtitle, "Cari Dönem 01.01.2026 – 31.12.2026 (2026 Arşivi) · Önceki Dönem 01.01.2025 – 31.12.2025 (2026 Arşivi)");
    assert.ok(!(data.rowLinks || []).some(Boolean), "arşivden okunan sütunda kaynak düğmesi yok");
    const pdf = pdfText((await api.raw("GET", `${GT}/pdf?${query}`)).buffer).replace(/\s+/g, " ");
    assert.ok(pdf.includes("-200,00 TL") && pdf.includes("(2026 Arşivi)"));
    const rows = xlsxRows((await api.raw("GET", `${GT}/xlsx?${query}`)).buffer);
    assert.deepEqual(rows.find(row => row[1] === NET)?.slice(2, 4), [4000, -200]);
  });

  it("M9: Bilanço 'Geçen Yıl Sonu' — 46.400 = 46.400, Önceki 4.800 (arşivden)", async () => {
    const data = await must("geçen yıl sonu", api.get(`${BL}?to=2026-12-31`));
    assert.deepEqual([foot(data, "Aktif Toplamı"), foot(data, "Pasif Toplamı")], [["4.800,00 TL", "46.400,00 TL"], ["4.800,00 TL", "46.400,00 TL"]]);
    assert.equal(data.subtitle, "31.12.2026 Tarihli (2026 Arşivi) · Önceki Dönem 31.12.2025 (2026 Arşivi)");
  });

  it("M10: yeni yılın sütunu bu dosyadan, Önceki Dönem arşivden (5.500; 46.400) — canlı önbelleğe arşiv sonucu girmez", async () => {
    const data = await must("ilk çeyrek", api.get(`${GT}?from=2027-01-01&to=2027-03-31`));
    assert.deepEqual(foot(data, NET), ["5.500,00 TL", "0,00 TL"]);
    assert.equal(data.subtitle, "Cari Dönem 01.01.2027 – 31.03.2027 · Önceki Dönem 01.01.2026 – 31.03.2026 (2026 Arşivi)");
    const sheet = await must("bilanço", api.get(`${BL}?to=2027-01-31`));
    assert.deepEqual([foot(sheet, "Aktif Toplamı"), foot(sheet, "Pasif Toplamı")], [["46.400,00 TL", "46.400,00 TL"], ["46.400,00 TL", "46.400,00 TL"]]);
    assert.equal(rowOf(sheet, "120")[3], "18.000,00 TL");
    // Aynı iş bu dosyanın kendi hesabından istenirse budanmış dosyanın yanıtı gelir (arşivinki önbelleğe konmadı).
    const own = await ctx.app.context.financialStatements.compute({ kind: "income-columns", columns: [{ from: "2026-01-01", to: "2026-03-31" }] });
    assert.notEqual(own[0].subtotals.donemNetKari, 550000);
  });

  it("M13: 002'nin raporu 002'nin arşivinden — 500 ve 0,00; 001'in sayıları görünmez", async () => {
    const data = await must("002 geçen yıl", api.get(at(`${GT}?from=2026-01-01&to=2026-12-31`, second)));
    assert.deepEqual(foot(data, NET), ["0,00 TL", "500,00 TL"]);
    assert.ok(!JSON.stringify(data).includes("13.000,00"));
  });
});
