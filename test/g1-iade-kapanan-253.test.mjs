// 2.5.3 G1 — madde 4 (B 203; S-K4B3-1 = C — KULLANICI 05.12.2026 07:14 UTC AYNEN: "önerini uygula"; öneri metni: "kartta iadenin kapattığı kısım ayrı görünsün (taksitte 'İade ile
// Kapandı', Hareketler'de iade satırı, 'Tahsil Edilen' yalnız para, ayrı 'İade ile Kapanan' göstergesi)"). YALNIZ GÖSTERİM: Kalan, Gecikmiş, bakiye, kart Toplam'ı DEĞİŞMEZ; Tahsil Edilen'in
// iade kısmı İade ile Kapanan'a geçer (Tahsil Edilen + Kalan + İade ile Kapanan = Toplam).
// Veri (programın kendi API'si; kilit 4b-3 sınıfı): F 01.12.2026 satış 900 (3 × 300; kendi kartı 01.02 / 01.03 / 01.04.2027) · 10.12 kart tahsilatı 300 · kilit 31.12 · 10.01.2027 F'ye bağlı iade.
// Tabanda (t253-g1-taban, P1 ailesinin kurgusu — sayılar rapora yazıldı): kart küçülmez (900, 3 × 300); iade 300 → Tahsil Edilen 600 (300'ü iade), İade ile Kapanan 0, Kalan 300, taksitler
//   1 Ödendi (300) · 2 Ödendi (300 — iade) · 3 Bekliyor; iade 600 → Tahsil Edilen 900, İade ile Kapanan 0, Kalan 0, üç taksit Ödendi; Hareketler'de yalnız 10.12 tahsilatı.
// Beklenen (ELLE, karardan): iade 300 → Tahsil Edilen 300 · İade ile Kapanan 300 · Kalan 300 · taksit 2 'İade ile Kapandı' (Ödenen 0, iade 300) · Hareketler'de bir iade satırı (10.01.2027,
//   2. taksit, 300) · cari kartının taksit özeti ve Taksitler listesi aynı üç sayı · bakiye 300, Gecikmiş 0 AYNEN.
//   iade 600 → Tahsil Edilen 300 · İade ile Kapanan 600 · Kalan 0 · taksit 2 ve 3 'İade ile Kapandı' · iki iade satırı (2. ve 3. taksit) · bakiye 0.
//   Gerileme: kilitsiz iade 300 (kart küçülür — S-K4B3-2 = B) → İade ile Kapanan 0, iade satırı yok, 'İade ile Kapandı' yok (gösterim AYNEN).
// DERS 59 — HANGİ YANLIŞ KOD BU TESTİ GEÇERDİ?
//   - Hiç kaydırmayan kod (taban): Tahsil Edilen 600 / 900 → kırmızı.
//   - Kalan'ı da düşüren (iadeyi iki kez sayan) kod: Kalan 0 / ≠ 300 → kırmızı (iade 300 verisi).
//   - Kartın kendi tahsilatını (ownPaid) Tahsil Edilen yazan kod: iade 300 / 600'da 300 doğru çıkar AMA (C) verisinde kart seçilmeden 100: Tahsil Edilen 400 beklenir → 300 → kırmızı.
//   - Taksit payını iade belgesinin tutarından (taksit başına değil) dağıtan kod: (B) verisinde iade 300 iki taksite 150 + 150 → kırmızı.
//   - Her iadeyi (kilitsiz de) kaydıran kod: kilitsiz veride satır / gösterge çıkar → kırmızı (kilitsizde kart küçüldüğü için satır kapanışı yok; kod yanlışlıkla 'iade var' diye bakarsa kırmızı).
//   - 'İade ile Kapandı'yı kısmen iade kapanan taksitte de yazan kod: (B) verisinde taksit 2'nin 150'si para, 150'si iade → durum 'İade ile Kapandı' DEĞİL → kırmızı.
import "./fixtures/surec-saati-sabah.mjs";
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import * as P from "./banka-220-pos-ortak.mjs";

const pay = { cash: [], cheques: [], endorse: [], rest: "open" };
const L = (name, price, qty = 1) => ({ name, qty, unitPrice: price, discountRate: 0, vatRate: 0 });
const k = P.kurus;

async function duzen({ adet, kilit = true, bagsiz = 0, kartTahsil = "300" }) {
  const ctx = await P.bootBank({ now: { time: "2027-01-20T10:00:00+03:00", fixed: true } });
  try {
    const api = ctx.api;
    const C = await P.must("cari", api.post("/api/workspace/accounts", { name: `İade Kapanan ${adet}`, type: "customer", registeredOn: "2026-10-01" }));
    const F = await P.must("fatura", api.post("/api/workspace/invoices", { kind: "sale", accountId: C.id, issueDate: "2026-12-01", lines: [L("Hizmet", 300, 3)], payment: { ...pay, rest: "installments", installments: { count: 3, firstDue: "2027-02-01" } }, force: true, cashForce: true }));
    const planId = F.planId || F.plan?.id;
    const lineId = (await P.must("fatura", api.get(`/api/workspace/invoices/${F.id}`))).lines[0].id;
    await P.must("kart tahsilatı", api.post(`/api/workspace/plans/${planId}/entries`, { kind: "in", amount: kartTahsil, method: "cash", date: "2026-12-10", cashForce: true }));
    if (kilit) await P.must("kilit", api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true }));
    if (bagsiz) await P.must("kart seçilmeden tahsilat", api.post(`/api/workspace/accounts/${C.id}/entries`, { kind: "in", amount: String(bagsiz), date: "2027-01-05", method: "cash", cashForce: true, similarOk: true }));
    const R = await P.must("iade", api.post("/api/workspace/invoices", { kind: "sale_return", accountId: C.id, originalId: F.id, issueDate: "2027-01-10", lines: [{ originLineId: lineId, qty: adet }], payment: {}, force: true, cashForce: true }));
    const pencere = await P.must("kart penceresi", api.get(`/api/workspace/plans/${planId}`));
    const card = await P.must("cari kartı", api.get(`/api/workspace/accounts/${C.id}`));
    const liste = await P.must("Taksitler listesi", api.get("/api/workspace/plans?status=all"));
    const satir = (liste.plans || []).find(p => p.id === planId);
    const ozet = card.plans.find(p => p.id === planId);
    const t = pencere.totals;
    return {
      pencere: { toplam: k(t.total), tahsil: k(t.paid), iade: k(t.returned), kalan: k(t.remaining), geciken: k(t.overdue) },
      taksit: pencere.items.map(i => `${i.no}:${k(i.paid)}/${k(i.returned)}/${k(i.remaining)}/${i.returnClosed ? "İade ile Kapandı" : i.state}`),
      iadeSatiri: (pencere.returnRows || []).map(r => `${r.date}:${r.no}:${k(r.amount)}:${r.id === R.id && r.number === R.number ? "iade" : "?"}`),
      hareket: pencere.entries.map(e => `${e.date}:${e.kind}:${k(e.amount)}`),
      cariOzet: [k(ozet.totals.paid), k(ozet.totals.returned), k(ozet.totals.remaining)],
      liste: satir ? [k(satir.totals.paid), k(satir.totals.returned), k(satir.totals.remaining)] : "listede yok",
      bakiye: k(card.totals.balance), gecikmis: k(card.totals.overdueDebt), taksittenKalan: k(card.totals.planRemaining),
      kendi: [k(t.ownPaid), k(t.ownRemaining)],
      kartDb: ctx.store.get("SELECT total FROM plans WHERE id = ?", planId).total,
    };
  } finally {
    await ctx.server.close();
  }
}

describe("2.5.3 G1 madde 4 — kilitli döneme ait faturaya kilitten sonra yazılan iadenin kapattığı kısım kartta ayrı (S-K4B3-1 = C)", () => {
  it("iade 300 → Tahsil Edilen 300 · İade ile Kapanan 300 · Kalan 300; taksit 2 'İade ile Kapandı'; Hareketler'de iade satırı; cari özeti ve liste aynı; bakiye AYNEN", { timeout: 120_000 }, async t => {
    const r = await duzen({ adet: 1 });
    t.diagnostic(JSON.stringify(r));
    assert.deepEqual(r.pencere, { toplam: 90000, tahsil: 30000, iade: 30000, kalan: 30000, geciken: 0 });
    assert.deepEqual(r.taksit, ["1:30000/0/0/paid", "2:0/30000/0/İade ile Kapandı", "3:0/0/30000/open"]);
    assert.deepEqual(r.iadeSatiri, ["2027-01-10:2:30000:iade"]);
    assert.deepEqual(r.hareket, ["2026-12-10:in:30000"], "kartın para hareketleri AYNEN (iade satırı ayrı alanda)");
    assert.deepEqual(r.cariOzet, [30000, 30000, 30000], "cari kartının taksit özeti kart penceresiyle aynı");
    assert.deepEqual(r.liste, [30000, 30000, 30000], "Taksitler listesi kart penceresiyle aynı");
    assert.deepEqual([r.bakiye, r.gecikmis, r.taksittenKalan, r.kartDb], [30000, 0, 30000, 900], "bakiye, Gecikmiş, Taksitten Kalan, kart Toplam'ı AYNEN");
    assert.deepEqual(r.kendi, [30000, 30000], "kartın kendi hesabı (sınır) AYNEN");
  });
  it("iade 600 → Tahsil Edilen 300 · İade ile Kapanan 600 · Kalan 0; taksit 2 ve 3 'İade ile Kapandı'; iki iade satırı; bakiye 0", { timeout: 120_000 }, async t => {
    const r = await duzen({ adet: 2 });
    t.diagnostic(JSON.stringify(r));
    assert.deepEqual(r.pencere, { toplam: 90000, tahsil: 30000, iade: 60000, kalan: 0, geciken: 0 });
    assert.deepEqual(r.taksit, ["1:30000/0/0/paid", "2:0/30000/0/İade ile Kapandı", "3:0/30000/0/İade ile Kapandı"]);
    assert.deepEqual(r.iadeSatiri, ["2027-01-10:2:30000:iade", "2027-01-10:3:30000:iade"]);
    assert.deepEqual(r.cariOzet, [30000, 60000, 0]);
    assert.deepEqual(r.liste, [30000, 60000, 0]);
    assert.deepEqual([r.bakiye, r.gecikmis, r.taksittenKalan, r.kartDb], [0, 0, 0, 900]);
  });
  it("(B) kısmen: kart tahsilatı 450 + iade 300 → Tahsil Edilen 450 · İade ile Kapanan 300 · Kalan 150; taksit 2 parayla + iadeyle kapandı (durumu Ödendi — 'İade ile Kapandı' DEĞİL)", { timeout: 120_000 }, async t => {
    const r = await duzen({ adet: 1, kartTahsil: "450" });
    t.diagnostic(JSON.stringify(r));
    // Elle: 450 → 1. taksit 300 + 2. taksitten 150; iade 300 en eski açık taksitleri kapatır → 2.'nin kalan 150'si + 3.'den 150.
    assert.deepEqual(r.pencere, { toplam: 90000, tahsil: 45000, iade: 30000, kalan: 15000, geciken: 0 });
    assert.deepEqual(r.taksit, ["1:30000/0/0/paid", "2:15000/15000/0/paid", "3:0/15000/15000/open"]);
    assert.deepEqual(r.iadeSatiri, ["2027-01-10:2:15000:iade", "2027-01-10:3:15000:iade"]);
    assert.deepEqual([r.bakiye, r.kartDb], [15000, 900]);
  });
  it("(C) kart seçilmeden 100 (05.01) + iade 300: Tahsil Edilen 400 (yalnız para) · İade ile Kapanan 300 · Kalan 200 (= 900 − 300 − 100 − 300, AYNEN)", { timeout: 120_000 }, async t => {
    const r = await duzen({ adet: 1, bagsiz: 100 });
    t.diagnostic(JSON.stringify(r));
    assert.deepEqual([r.pencere.toplam, r.pencere.tahsil, r.pencere.iade, r.pencere.kalan], [90000, 40000, 30000, 20000]);
    assert.deepEqual([r.bakiye, r.cariOzet, r.liste], [20000, [40000, 30000, 20000], [40000, 30000, 20000]]);
  });
  it("gerileme: kilitsiz iade 300 (kart küçülür) → İade ile Kapanan 0, iade satırı yok, 'İade ile Kapandı' yok", { timeout: 120_000 }, async t => {
    const r = await duzen({ adet: 1, kilit: false });
    t.diagnostic(JSON.stringify(r));
    assert.equal(r.pencere.iade, 0);
    assert.deepEqual(r.iadeSatiri, []);
    assert.ok(!r.taksit.some(x => /İade ile Kapandı/.test(x)), r.taksit.join(" "));
  });
});
