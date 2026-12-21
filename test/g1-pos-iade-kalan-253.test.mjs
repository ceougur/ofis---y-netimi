// 2.5.3 G1 — madde 1: B 212 (3) (a) — BM-KALEM-KALAN (BAŞ MİMAR KARARI 10.12.2026 15:33 UTC; görünüm, para değil): cari kartında ayrı 'POS İadesi' kaleminin (kilitli döneme ait faturaya
// bağlı POS tahsilatının kilitten sonra yazılan iadesi → carinin ayrı borç kalemi) satırının altında 'Kalan <tutar>' notu, kalem kapanınca 'Kapandı'; API'de vadeli kayıtlarla AYNI `remaining`
// alanı (TL). Değer Tahsilat Takvimi / Vade Takip'in aynı kalem için gösterdiği kalanla AYNI. Vade / Beklenen Ödeme alanları BOŞ kalır; bakiye / gecikmiş DEĞİŞMEZ.
// Veri (kodu görmeyen kâhinin d94 ve k41-07 senaryoları, girdi §9 — AYNEN): F2 500 (20.09); 05.10 F2'ye bağlı POS tahsilatı 500; kilit 31.10; 05.11 POS iadesi 100 → ayrı kalem.
// BEKLENEN (kodu görmeden): kâhinin iki kaydı 'k1:hareket:i2:kalan' = 100,00 TL (d94: kilit 31.10 → 03.10 → 31.10; k41-07: 31.10 → 03.10 → 01.11); bakiye 100, gecikmiş 100 (elle beklenen).
// Kısmen kapanmış (ELLE TÜRETİLDİ): 08.11 bağsız tahsilat 40 → F2 kapalı (açık borç yalnız kalem), bağsız tahsilat vadesi en önce gelen açık borca → kalem 100 − 40 = 60; bakiye 60.
// Kapanmış: 08.11 bağsız 100 → kalem 0 ('Kapandı'); bakiye 0.
// Kilitsiz dosya (gerileme): iade asıl tahsilattan düşer (S-SUR-1 = B) — satır kalem DEĞİL → `remaining` alanı YOK (bugünkü gibi), F2 100 açılır.
// DERS 59 — HANGİ YANLIŞ KOD BU TESTİ GEÇERDİ?
//   - `remaining` yerine kalemin TUTARINI yazan kod: kısmen kapanmışta 100 (beklenen 60), kapanmışta 100 (beklenen 0) → kırmızı.
//   - Carinin BAKİYESİNİ yazan kod: kısmen kapanmışta 60 = bakiye 60 ile ayırt EDİLEMEZ → ikinci veri: F3 (vade ileride) 300 eklenmiş kısmen kapanmış düzen — bakiye 360, kalem 60.
//   - Takvimden farklı kaynak (ör. iade tutarı − bağlı tahsilat) okuyan kod: her düzende Tahsilat Takvimi tutarıyla eşitlik denetimi.
//   - Kilitsiz dosyada (iade tahsilattan düşmüş) de 'Kapandı' / Kalan yazan kod: kilitsiz düzende alan yokluğu denetimi.
//   - Vade alanını dolduran kod: dueDate / expectedDate '' denetimi.
import "./fixtures/surec-saati-sabah.mjs";
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import * as P from "./banka-220-pos-ortak.mjs";

const pay = { cash: [], cheques: [], endorse: [], rest: "open" };
const L = (name, price) => ({ name, qty: 1, unitPrice: price, discountRate: 0, vatRate: 0 });

async function duzen({ kilit = ["2026-10-31"], ek = "", f3 = false } = {}) {
  const ctx = await P.bootBank({ now: { time: "2026-10-05T10:00:00+03:00", fixed: true } });
  const clock = iso => ctx.server.clock.set(iso);
  try {
    const api = ctx.api;
    const acc = await P.openAcceptanceAccounts(api);
    const pos = await P.openPos(api, P.ziraatPos(acc.ziraat.id));
    const party = (await P.must("cari", api.post("/api/workspace/accounts", { name: "Ekin Kilit Değişen", type: "customer" }))).id;
    const f2 = await P.must("F2", api.post("/api/workspace/invoices", { kind: "sale", accountId: party, issueDate: "2026-09-20", lines: [L("Hizmet F2", 500)], payment: pay, force: true }));
    if (f3) await P.must("F3", api.post("/api/workspace/invoices", { kind: "sale", accountId: party, issueDate: "2026-10-05", lines: [L("Hizmet F3", 300)], payment: { ...pay, dueDate: "2027-03-01" }, force: true }));
    await P.must("POS tahsilatı", api.post(`/api/workspace/accounts/${party}/entries`, { kind: "in", method: "card", amount: "500", date: "2026-10-05", posId: pos.id, note: "POS", invoiceId: f2.id }));
    clock("2026-10-31T12:00:00+03:00");
    if (kilit.length) await P.must("kilit", api.put("/api/admin/period-lock", { lockedUntil: kilit[0], force: true }));
    clock("2026-11-05T10:00:00+03:00");
    const sale = ctx.store.get("SELECT id FROM pos_sales WHERE kind = 'sale'");
    await P.must("POS iadesi", api.post(`${P.BANK}/pos/sales/${sale.id}/refund`, { amount: "100", date: "2026-11-05", note: "POS İadesi" }));
    for (const day of kilit.slice(1)) await P.must(`kilit ${day}`, api.put("/api/admin/period-lock", { lockedUntil: day, force: true }));
    if (ek) {
      clock("2026-11-08T10:00:00+03:00");
      await P.must("bağsız tahsilat", api.post(`/api/workspace/accounts/${party}/entries`, { kind: "in", amount: ek, date: "2026-11-08", note: "Havale" }));
    }
    clock("2026-11-10T10:00:00+03:00");
    const card = await P.must("cari kartı", api.get(`/api/workspace/accounts/${party}`));
    const refund = card.entries.find(entry => entry.kind === "out");
    const refundDb = ctx.store.get("SELECT kind, method, amount, date FROM account_entries WHERE id = ?", refund.id);
    assert.deepEqual([refundDb.kind, refundDb.method, refundDb.amount, refundDb.date], ["out", "card", 100, "2026-11-05"], "POS iadesi cari satırı (veri tabanı)");
    const takvim = (await P.must("Tahsilat Takvimi", api.get("/api/workspace/dues"))).items.filter(item => item.entryId === refund.id);
    const vade = (await P.must("Vade Takip", api.get("/api/workspace/overview/vade-takip?preset=open"))).rows.filter(row => JSON.stringify(row).includes(refund.id));
    return {
      kalan: "remaining" in refund ? P.kurus(refund.remaining) : "alan yok",
      vadeAlanlari: [refund.dueDate, refund.expectedDate],
      bakiye: P.kurus(card.totals.balance),
      gecikmis: P.kurus(card.totals.overdueDebt),
      takvim: takvim.map(item => P.kurus(item.amount)),
      vadeTakip: vade.map(row => P.kurus(row.amount)),
      f2Acik: P.kurus((await P.must("F2", api.get(`/api/workspace/invoices/${f2.id}`))).open),
    };
  } finally {
    await ctx.server.close();
  }
}

// Kalan = Tahsilat Takvimi = Vade Takip (açık kalemde); kapanmışta ikisinde de kalem yok.
const ayniKaynak = (r, label) => {
  if (r.kalan > 0) {
    assert.deepEqual(r.takvim, [r.kalan], `${label}: Tahsilat Takvimi kalanı = cari kartı Kalan`);
    assert.deepEqual(r.vadeTakip, [r.kalan], `${label}: Vade Takip kalanı = cari kartı Kalan`);
  } else {
    assert.deepEqual(r.takvim, [], `${label}: kapanmış kalem takvimde yok`);
    assert.deepEqual(r.vadeTakip, [], `${label}: kapanmış kalem Vade Takip'te yok`);
  }
  assert.deepEqual(r.vadeAlanlari, ["", ""], `${label}: Vade / Beklenen Ödeme BOŞ (alan var, değer yok)`);
};

describe("G1 madde 1 — ayrı POS İadesi kaleminin cari kartındaki Kalan'ı (BM-KALEM-KALAN)", { timeout: 600_000 }, () => {
  it("açık kalem (kilit 31.10): Kalan 100 = takvim; bakiye 100, gecikmiş 100", async () => {
    const r = await duzen();
    assert.equal(r.kalan, 10000, "cari kartı satırının Kalan'ı (API remaining)");
    assert.equal(r.bakiye, 10000);
    assert.equal(r.gecikmis, 10000);
    ayniKaynak(r, "açık");
  });
  it("kâhin d94 (kilit 31.10 → 03.10 → 31.10): Kalan 100; bakiye 100, gecikmiş 100", async () => {
    const r = await duzen({ kilit: ["2026-10-31", "2026-10-03", "2026-10-31"] });
    assert.equal(r.kalan, 10000);
    assert.equal(r.bakiye, 10000);
    assert.equal(r.gecikmis, 10000);
    ayniKaynak(r, "d94");
  });
  it("kâhin k41-07 (kilit 31.10 → 03.10 → 01.11): Kalan 100; bakiye 100, gecikmiş 100", async () => {
    const r = await duzen({ kilit: ["2026-10-31", "2026-10-03", "2026-11-01"] });
    assert.equal(r.kalan, 10000);
    assert.equal(r.bakiye, 10000);
    assert.equal(r.gecikmis, 10000);
    ayniKaynak(r, "k41-07");
  });
  it("kısmen kapanmış (08.11 bağsız 40): Kalan 60 (tutar 100 değil); bakiye 60", async () => {
    const r = await duzen({ ek: "40" });
    assert.equal(r.kalan, 6000);
    assert.equal(r.bakiye, 6000);
    assert.equal(r.gecikmis, 6000);
    ayniKaynak(r, "kısmen");
  });
  it("kısmen kapanmış + vadesi ileride F3 300 (ikinci veri — ders 59): Kalan 60 (bakiye 360 değil)", async () => {
    const r = await duzen({ ek: "40", f3: true });
    assert.equal(r.kalan, 6000);
    assert.equal(r.bakiye, 36000);
    assert.equal(r.gecikmis, 6000);
    ayniKaynak(r, "kısmen + F3");
  });
  it("kapanmış (08.11 bağsız 100): Kalan 0 ('Kapandı'); takvimde kalem yok; bakiye 0", async () => {
    const r = await duzen({ ek: "100" });
    assert.equal(r.kalan, 0);
    assert.equal(r.bakiye, 0);
    assert.equal(r.gecikmis, 0);
    ayniKaynak(r, "kapanmış");
  });
  it("kilitsiz (gerileme — S-SUR-1 = B): iade tahsilattan düşer, satır kalem değil → remaining alanı YOK; F2 100 açılır", async () => {
    const r = await duzen({ kilit: [] });
    assert.equal(r.kalan, "alan yok");
    assert.deepEqual(r.takvim, []);
    assert.equal(r.bakiye, 10000);
    assert.equal(r.f2Acik, 10000);
  });
});
