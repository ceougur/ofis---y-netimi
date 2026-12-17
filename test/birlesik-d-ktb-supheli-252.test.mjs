// 2.5.2 birleşik düzeltme turu D — İş 4 (KTB kalanı (a); BM-KTB-R (a), BAŞ MİMAR KARARI B): şüpheli alacak devir satırının yaşı. Devir planı şüpheli satırına ASIL günü yazar
// (vade alanı; okuyucu not metnini ayrıştırmaz): şüpheli payın düştüğü kalemin devirsiz yaşlandırmadaki günü — faturasız harekette hareket günü, faturada vadesi.
// KABUL (DEVİRLİ = DEVİRSİZ; devirsiz eş = aynı veri + Dönem Kilidi 31.12): Alacak Yaşlandırma satırları (dilimler tek tek) ve özeti, cari kartının bakiye / gecikmiş / şüpheli tutarı.
// Kâhin: devirsiz dosya (programın aynı verisi) + elle yazılmış dilimler (05.01.2027): faturasız 1.000 (20.10.2026) → 61–90 Gün; fatura 1.000 (vade 20.11.2026) → 31–60 Gün.
// TABANDA BEKLENEN KIRMIZI (t252-s7-d): şüpheli satır vadesiz, devir gününden yaşlanır → 600'ler '1–30 Gün'de.
// DERS 59 — hangi yanlış kod bu testi geçerdi?
//   · devir gününü (01.01.2027) yazan kod (eski davranış): iki carinin 600'ü 1–30 Gün — kırmızı;
//   · şüpheli KAYDIN gününü yazan kod (S1: 20.12.2026, S2: 15.12.2026): ikisi de 1–30 Gün — kırmızı (v2.5.1 fikstüründe kayıt günü de 90+ verdiği için bu veri gerekli);
//   · faturada da belge gününü (25.09.2026) yazan kod: S2'nin 600'ü 90+ Gün — kırmızı;
//   · faturasızda vadeyi (boş → belge günü yerine devir günü) yazan kod: S1 1–30 — kırmızı.
import "./fixtures/surec-saati-sabah.mjs";
import assert from "node:assert/strict";
import { after, describe, it } from "node:test";
import { NOW, boot, must, restart, takas } from "./fixtures/devir-d4b2-ortak.mjs";
import { removeTestDir } from "./helpers.mjs";

const tracked = [];
after(async () => {
  for (const side of tracked) await side.server.app.close().catch(() => {});
  for (const side of tracked) if (side.server.root) removeTestDir(side.server.root);
});
const open = { cash: [], cheques: [], endorse: [], rest: "open" };

async function veri(api, { ikiKalem = false } = {}) {
  const ids = {};
  const cari = async name => (await must(name, api.post("/api/workspace/accounts", { name, type: "customer" }))).id;
  if (ikiKalem) {
    // Mutasyon m12'nin (en geç gün) gösterdiği EKSİK TEST: şüpheli pay iki kalemin üstüne düşüyor (1.000 20.08 + 1.000 20.11; şüpheli 1.500).
    ids.S3 = await cari("Şüpheli İki Kalem");
    await must("S3 Borç Yaz 1", api.post(`/api/workspace/accounts/${ids.S3}/entries`, { kind: "debt", amount: "1000", date: "2026-08-20", note: "Borç Dekontu", similarOk: true }));
    await must("S3 Borç Yaz 2", api.post(`/api/workspace/accounts/${ids.S3}/entries`, { kind: "debt", amount: "1000", date: "2026-11-20", note: "Borç Dekontu 2", similarOk: true }));
    await must("S3 şüpheli", api.post(`/api/workspace/accounts/${ids.S3}/doubtful`, { amount: "1500", date: "2026-12-10", reason: "lawsuit", note: "Dava" }));
    return ids;
  }
  ids.S1 = await cari("Şüpheli Faturasız");
  ids.S2 = await cari("Şüpheli Faturalı");
  await must("S1 Borç Yaz", api.post(`/api/workspace/accounts/${ids.S1}/entries`, { kind: "debt", amount: "1000", date: "2026-10-20", note: "Borç Dekontu", similarOk: true }));
  await must("S2 satış", api.post("/api/workspace/invoices", { kind: "sale", accountId: ids.S2, issueDate: "2026-09-25", lines: [{ name: "Hizmet", qty: 1, unitPrice: 1000, discountRate: 0, vatRate: 0 }], payment: { ...open, dueDate: "2026-11-20" }, force: true }));
  await must("S1 şüpheli", api.post(`/api/workspace/accounts/${ids.S1}/doubtful`, { amount: "600", date: "2026-12-20", reason: "lawsuit", note: "Dava" }));
  await must("S2 şüpheli", api.post(`/api/workspace/accounts/${ids.S2}/doubtful`, { amount: "600", date: "2026-12-15", reason: "lawsuit", note: "Dava" }));
  return ids;
}
const ADLAR = { S1: "Şüpheli Faturasız", S2: "Şüpheli Faturalı", S3: "Şüpheli İki Kalem" };
async function oku(side, ids) {
  const api = side.api;
  const ay = await must("Alacak Yaşlandırma", api.get("/api/workspace/report-center/alacak-yaslandirma"));
  const satir = Object.fromEntries(ay.rows.map(row => [row[0], row]));
  const kart = {};
  for (const key of Object.keys(ids)) {
    const card = await must("kart", api.get(`/api/workspace/accounts/${ids[key]}`));
    kart[key] = [Math.round(Number(card.totals?.balance ?? card.balance) * 100), Math.round(Number(card.totals?.overdueDebt) * 100)];
  }
  return { basliklar: ay.headers, satir, ozet: ay.summary, kart };
}
async function devirsiz(secim = {}) {
  const side = await boot({ now: NOW });
  tracked.push(side);
  const ids = await veri(side.api, secim);
  await must("Dönem Kilidi K", side.api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true }));
  return oku(side, ids);
}
async function devirli(option, secim = {}) {
  const first = await boot({ now: NOW });
  tracked.push(first);
  const ids = await veri(first.api, secim);
  const { job } = await takas(first.api, { option });
  assert.equal(job.state, "done", JSON.stringify(job.nedenler || job).slice(0, 800));
  const side = await restart(first, { now: NOW });
  tracked.push(side);
  const supheli = side.server.app.store.all("SELECT account_id AS cari, date, due_date AS vade, amount FROM account_entries WHERE devir_run <> '' AND id LIKE 'devir-____-supheli-%' ORDER BY amount, due_date").map(row => [Object.keys(ids).find(key => ids[key] === row.cari), row.date, row.vade, row.amount]);
  return { ...(await oku(side, ids)), supheli };
}
// Dilim sütunları (başlık adıyla): elle yazılmış beklenti.
const dilim = (r, name, col) => r.satir[name]?.[r.basliklar.indexOf(col)];

describe("KTB (a) — şüpheli alacak devir satırı asıl günüyle yaşlanır: devirli Alacak Yaşlandırma = devirsiz (faturasız + faturalı şüpheli)", () => {
  let esi;
  it("devirsiz eş: Şüpheli Faturasız 61–90 Gün 1.000 (hareket 20.10); Şüpheli Faturalı 31–60 Gün 1.000 (vade 20.11); şüpheli sütunu 600 / 600", async () => {
    esi = await devirsiz();
    console.log(`BIRLESIK-D-KTB devirsiz ${JSON.stringify({ tz: process.env.TZ || "", esi })}`);
    assert.equal(dilim(esi, "Şüpheli Faturasız", "61–90 Gün"), "1.000,00 TL");
    assert.equal(dilim(esi, "Şüpheli Faturasız", "1–30 Gün"), "0,00 TL");
    assert.equal(dilim(esi, "Şüpheli Faturalı", "31–60 Gün"), "1.000,00 TL");
    assert.equal(dilim(esi, "Şüpheli Faturalı", "1–30 Gün"), "0,00 TL");
    assert.equal(dilim(esi, "Şüpheli Faturasız", "Şüpheli Alacak (dilimlere dahil)"), "600,00 TL");
    assert.equal(dilim(esi, "Şüpheli Faturalı", "Şüpheli Alacak (dilimlere dahil)"), "600,00 TL");
  });
  for (const option of ["borc-alacak", "sadece-bakiye"]) {
    it(`${option}: şüpheli satırların vadesi borcun asıl günü (20.10 / 20.11 — kaydın ya da devrin günü değil); dilimler, özet ve kart devirli = devirsiz`, async () => {
      assert.ok(esi, "devirsiz eş önce");
      const got = await devirli(option);
      console.log(`BIRLESIK-D-KTB devirli ${JSON.stringify({ tz: process.env.TZ || "", option, got })}`);
      assert.deepEqual(got.supheli, [["S1", "2027-01-01", "2026-10-20", 600], ["S2", "2027-01-01", "2026-11-20", 600]]);
      // 2.5.3 P4a (B 228 / UX-7; S-BRLD-2 = A): 'Faturasız Alacak' sütunu da karşılaştırmada (2.5.2'de dışarıdaydı: faturanın şüpheli payı devirli dosyada faturasız sayılıyordu).
      assert.deepEqual(got.satir["Şüpheli Faturasız"], esi.satir["Şüpheli Faturasız"]);
      assert.deepEqual(got.satir["Şüpheli Faturalı"], esi.satir["Şüpheli Faturalı"]);
      assert.deepEqual(got.ozet, esi.ozet);
      assert.deepEqual(got.kart, esi.kart);
    });
  }
});

// 2.5.3 P4a (B 236 — KULLANICI KARARI S-BRLD-2 = A, 11.12.2026 19:56 UTC, AYNEN: "önerilerinin hepsini uygun"; 2.5.2'nin BİLİNEN SINIRI kapandı): şüpheli pay İKİ kalemin üstüne
// düşüyorsa devir şüpheli satırını KALEMLERE böler (programın kendi kalem payı sırasıyla): devirli 90+ 1.000 (20.08) + 31–60 1.000 (20.11) = devirsiz; satırlar tek tek, özet ve kart aynı.
// Önceki beklenti (2.5.2): tek şüpheli satırı 20.08 → devirli 90+ 1.500 / 31–60 500 (taban t253-p2-brl'de bu test böyle geçer; yeni kodda bu beklenti kırmızı — ders 28).
// DERS 59: en eski kaleme yığan kod (2.5.2) → 90+ 1.500 — kırmızı; en geç güne yığan → 31–60 1.500+ — kırmızı; devir / kayıt gününü yazan → 1–30 — kırmızı.
describe("KTB (a) + P4a B 236 — şüpheli pay iki kalemde: şüpheli satırı kalemlere bölünür; dilimler devirli = devirsiz", () => {
  let esi;
  it("devirsiz eş: Şüpheli İki Kalem 90+ 1.000, 31–60 1.000; şüpheli 1.500; kart 2.000 / gecikmiş 500", async () => {
    esi = await devirsiz({ ikiKalem: true });
    console.log(`BIRLESIK-D-KTB-IKI devirsiz ${JSON.stringify({ tz: process.env.TZ || "", esi })}`);
    assert.equal(dilim(esi, ADLAR.S3, "90+ Gün"), "1.000,00 TL");
    assert.equal(dilim(esi, ADLAR.S3, "31–60 Gün"), "1.000,00 TL");
    assert.equal(dilim(esi, ADLAR.S3, "Şüpheli Alacak (dilimlere dahil)"), "1.500,00 TL");
    assert.deepEqual(esi.kart.S3, [200000, 50000]);
  });
  for (const option of ["borc-alacak", "sadece-bakiye"]) {
    it(`${option}: şüpheli satırı iki kaleme bölünür (1.000 vade 20.08 + 500 vade 20.11); 90+ 1.000, 31–60 1.000; bütün sütunlar ve kart devirli = devirsiz`, async () => {
      assert.ok(esi, "devirsiz eş önce");
      const got = await devirli(option, { ikiKalem: true });
      console.log(`BIRLESIK-D-KTB-IKI devirli ${JSON.stringify({ tz: process.env.TZ || "", option, got })}`);
      assert.deepEqual(got.supheli, [["S3", "2027-01-01", "2026-11-20", 500], ["S3", "2027-01-01", "2026-08-20", 1000]]);
      assert.equal(dilim(got, ADLAR.S3, "90+ Gün"), "1.000,00 TL");
      assert.equal(dilim(got, ADLAR.S3, "31–60 Gün"), "1.000,00 TL");
      assert.deepEqual(got.satir[ADLAR.S3], esi.satir[ADLAR.S3]);
      assert.deepEqual(got.kart, esi.kart);
    });
  }
});
