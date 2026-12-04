// 2.5.2 D4a TUR 10 — İş 1 (S-SUR7-2 = A'nın DEFTER YARISI — BM-SORU-3 (1), BM-D4A9-4 (2); YENİ BULGU 7a — BM-D4A9-4 (3), YÜKSEK).
// KARAR A (AYNEN): Excel / Sheets'ten yüklenen taksit kartının "Excel'de ödenmiş" kısmı Cari Ekstre / Cari Mizanı / tarihli bakiye / Vade Takip'te kartın KAYIT TARİHİ'nde; Tahsilat raporlarında
// (Cari Bazında Tahsilat, Taksit Tahsilatları, Cari ekranının Tahsilat'ı) bugünkü gibi YÜKLEME GÜNÜNDE; kilitli dönem değişmez. 7a: K'den SONRA yüklenen, Kayıt Tarihi K'den ÖNCE, ödenmiş
// kısmı olan Excel kartı devri DURDURMAZ — devrin tarih bölmesi Excel açılışını kartın Kayıt Tarihi'yle sınıflar; yükleme günlü satır yeni yılda yalnız Tahsilat okumaları için iz kalır.
// Beklenen sayılar ELLE (ders 5): kart 12.000,00, 3 taksit (ilk vade 15.07.2026), Kayıt Tarihi 15.06.2026, Excel'de ödenmiş 4.000,00.
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { boot, integrityOk, must } from "./banka-210-ortak.mjs";
import { K } from "./fixtures/devir-d4b1-ortak.mjs";
import { devirliKur } from "./fixtures/devir-d4a-yeni-yil.mjs";
import { num, yediOkuma } from "./fixtures/devir-d4a9-ortak.mjs";

const HEAD = ["Ad Soyad", "Toplam", "Taksit Sayısı", "İlk Vade", "Ödenen", "Kayıt Tarihi"];
const ROLES = { 0: "name", 1: "total", 2: "count", 3: "firstDue", 4: "paid", 5: "registered" };
const yukle = (api, name, file) => must("Excel kartı", api.post("/api/workspace/plans/import", { matrix: [HEAD, [name, "12000", "3", "15.07.2026", "4000", "15.06.2026"]], headerAt: 0, roles: ROLES, fileName: file, linkRecords: false }));
const idOf = (side, name) => side.store.get("SELECT p.account_id AS id FROM plans p JOIN accounts a ON a.id = p.account_id WHERE a.name = ?", name).id;

/** Yeni yıl (2027) okumaları — devirli ve devirsiz dosyada AYNI istekler. */
async function yeniYilOkuma(api, id, name) {
  const card = await must("cari", api.get(`/api/workspace/accounts/${id}`));
  const mizan = (await must("Cari Mizanı", api.get("/api/workspace/overview/mizan?from=2027-01-01&to=2027-12-31&idle=1"))).rows.find(row => row.name === name) || null;
  const mizanSonra = (await must("Cari Mizanı", api.get("/api/workspace/overview/mizan?from=2027-01-04&to=2027-12-31&idle=1"))).rows.find(row => row.name === name) || null;
  const ekstre = await must("ekstre", api.get(`/api/workspace/report-center/cari-ekstre?account=${id}&from=2027-01-01&to=2027-12-31`));
  const vade = await must("Vade Takip", api.get("/api/workspace/overview/vade-takip?preset=open&sources=plan"));
  const tahsilat = (await must("Cari Bazında Tahsilat", api.get("/api/workspace/report-center/cari-tahsilat?from=2027-01-01&to=2027-01-31"))).rows.find(row => row[1] === name) || null;
  const taksit = await must("Taksit Tahsilatları", api.get("/api/workspace/report-center/taksit-tahsilatlari?from=2027-01-01&to=2027-01-31"));
  const liste = await must("Cari ekranı", api.get("/api/workspace/accounts?period=range&from=2027-01-01&to=2027-01-31&status=all"));
  const ekran = (liste.accounts || []).find(item => item.id === id);
  return {
    bakiye: card.balance ?? card.totals?.balance,
    mizan: mizan ? { closing: mizan.closing } : null,
    mizanSonra: mizanSonra ? { opening: mizanSonra.opening, debit: mizanSonra.debit, credit: mizanSonra.credit, closing: mizanSonra.closing } : null,
    ekstreDonemSonu: num((ekstre.summary || []).find(row => row[0] === "Dönem Sonu")?.[1]),
    vadeTakip: (vade.rows || []).filter(row => row.accountId === id || row.accountName === name || String(row.label || "").includes(name)).map(row => [row.date, row.remaining ?? row.amount]),
    cariTahsilatOcak: tahsilat ? { acilis: num(tahsilat[5]), toplam: num(tahsilat[6]) } : null,
    taksitTahsilatOcak: num((taksit.summary || []).find(row => row[0] === "Önceden Ödenen (Açılış)")?.[1]),
    cariEkraniOcak: ekran?.collected ? { acilis: ekran.collected.opening, toplam: ekran.collected.total } : null,
  };
}

describe("D4a TUR 10 — İş 1: S-SUR7-2 = A — devirsiz dosyada defter Kayıt Tarihi'nde, Tahsilat raporları yükleme gününde", () => {
  let side;
  let tablo;
  before(async () => {
    side = await boot({ now: { time: "2026-12-03T10:00:00+03:00", fixed: true } });
    await side.api.post("/api/workspace/bank/setup/dismiss", {});
    await yukle(side.api, "Excel Müşterisi", "kart.xlsx");
    tablo = await yediOkuma(side.api, idOf(side, "Excel Müşterisi"), "Excel Müşterisi");
  });
  after(async () => side?.server.close());

  it("Cari Ekstre: ödenmiş satırı 15.06.2026'da; tarihli bakiye (30.11.2026) 8.000,00", t => {
    t.diagnostic(`TABLO ${JSON.stringify(tablo)}`);
    assert.equal(tablo.ekstreAcilisGunu, "15.06.2026");
    assert.equal(tablo.bakiye3011, 8000);
  });
  it("Cari Mizanı: 01.01–30.11 Borç 12.000 / Alacak 4.000 / Bakiye 8.000; Aralık Devir 8.000, Alacak 0", () => {
    assert.deepEqual(tablo.mizan3011, { debit: 12000, credit: 4000, closing: 8000 });
    assert.deepEqual(tablo.mizanAralik, { opening: 8000, debit: 0, credit: 0 });
  });
  it("Vade Takip: açık kalemler (15.08 ve 15.09, 4.000'er)", () => {
    assert.deepEqual(tablo.vadeTakip, [["2026-08-15", 4000], ["2026-09-15", 4000]]);
  });
  it("Tahsilat raporları YÜKLEME GÜNÜNDE (Aralık 4.000, Haziran yok)", () => {
    assert.deepEqual(tablo.cariTahsilatAralik, { acilis: 4000, toplam: 4000 });
    assert.equal(tablo.cariTahsilatHaziran, null);
    assert.equal(tablo.taksitTahsilatAralik, 4000);
    assert.equal(tablo.taksitTahsilatHaziran, 0);
    assert.equal(tablo.cariEkraniAralik?.acilis, 4000);
  });
  it("Mutabakat yeşil", async () => {
    await integrityOk(side.api, "devirsiz");
  });
});

describe("D4a TUR 10 — İş 1: Vade Takip — Kayıt Tarihi ile yükleme günü arasında başka borcu olan cari (TUR 9 §15 DENENMEDİ)", () => {
  let side;
  let tablo;
  before(async () => {
    side = await boot({ now: { time: "2026-12-03T10:00:00+03:00", fixed: true } });
    await side.api.post("/api/workspace/bank/setup/dismiss", {});
    await yukle(side.api, "Araya Borçlu", "kart.xlsx");
    const id = idOf(side, "Araya Borçlu");
    // Kayıt Tarihi (15.06) ile yükleme günü (03.12) arasında 01.07.2026 vadesiz Borç Yaz 1.000 — en eski borç.
    await must("Borç Yaz", side.api.post(`/api/workspace/accounts/${id}/entries`, { kind: "debit", amount: 1000, date: "2026-07-01", note: "araya borç" }));
    tablo = await yediOkuma(side.api, id, "Araya Borçlu");
  });
  after(async () => side?.server.close());

  it("kartın ödenmiş kısmı kartın kendi taksitlerini kapatır; araya giren borç açık kalır (bakiye 9.000)", t => {
    t.diagnostic(`TABLO ${JSON.stringify(tablo)}`);
    assert.deepEqual(tablo.vadeTakip.filter(row => row[0] !== "2026-07-01"), [["2026-08-15", 4000], ["2026-09-15", 4000]]);
    assert.equal(tablo.bakiye3011, 9000);
    assert.equal(tablo.ekstreAcilisGunu, "15.06.2026");
  });
  it("Mutabakat yeşil", async () => {
    await integrityOk(side.api, "araya borç");
  });
});

for (const durum of [
  { ad: "7a — yükleme K'den SONRA (03.01.2027)", yukleme: "2027-01-03T10:00:00+03:00", tahsilatOcak: 4000 },
  { ad: "olağan — yükleme K'den ÖNCE (03.12.2026)", yukleme: "2026-12-03T10:00:00+03:00", tahsilatOcak: 0 },
]) {
  describe(`D4a TUR 10 — İş 1: ${durum.ad}: devir 'done', devirli = devirsiz`, () => {
    let devirsiz;
    let devirli;
    let olcum;
    before(async () => {
      devirsiz = await boot({ now: { time: durum.yukleme, fixed: true } });
      await devirsiz.api.post("/api/workspace/bank/setup/dismiss", {});
      await yukle(devirsiz.api, "Ocak Yüklemesi", "ocak.xlsx");
      const id = idOf(devirsiz, "Ocak Yüklemesi");
      devirsiz.server.clock.set("2027-01-05T10:00:00+03:00");
      devirli = await devirliKur(devirsiz, { K, now: { time: "2027-01-05T10:00:00+03:00", fixed: true } });
      olcum = { devirsiz: await yeniYilOkuma(devirsiz.api, id, "Ocak Yüklemesi"), devirli: await yeniYilOkuma(devirli.api, id, "Ocak Yüklemesi") };
    });
    after(async () => {
      await devirli?.server.close().catch(() => {});
      await devirsiz?.server.close().catch(() => {});
    });
    it("devirli = devirsiz (bakiye, Cari Mizanı 2027, ekstre dönem sonu, Vade Takip, üç Tahsilat okuması)", t => {
      t.diagnostic(`OLCUM ${JSON.stringify(olcum)}`);
      assert.deepEqual(olcum.devirli, olcum.devirsiz);
    });
    it("sayılar elle: bakiye 8.000; Vade Takip 15.08 / 15.09 4.000'er; Tahsilat Ocak yükleme ayında", () => {
      assert.equal(olcum.devirsiz.bakiye, 8000);
      assert.equal(olcum.devirsiz.mizan?.closing, 8000);
      assert.deepEqual(olcum.devirsiz.vadeTakip, [["2026-08-15", 4000], ["2026-09-15", 4000]]);
      assert.equal(olcum.devirsiz.cariTahsilatOcak?.acilis ?? 0, durum.tahsilatOcak);
      assert.equal(olcum.devirsiz.taksitTahsilatOcak, durum.tahsilatOcak);
      assert.equal(olcum.devirsiz.cariEkraniOcak?.acilis ?? 0, durum.tahsilatOcak);
    });
    it("yeni yıl Mutabakat yeşil (iki dosya)", async () => {
      await integrityOk(devirsiz.api, "devirsiz");
      await integrityOk(devirli.api, "devirli");
    });
  });
}
