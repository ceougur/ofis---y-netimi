// 2.5.3 G1 — madde 6 (B 258, BM-DKUD4586-R B2) ve madde 7 (B 179, G3 sınıfı bağ notu). GÖRÜNÜM / API GÖSTERİM ALANI — para, bakiye, kart sayıları DEĞİŞMEZ.
// Madde 6: iadenin (satıştan iade) API "Kapatanlar" verisinde adı ve kimliği BOŞ taksit satırları çıkmaz; iadenin kapattığı taksitler adıyla ("Taksit Kartı · N. taksit") ve kuyruk
//   anahtarıyla (`plan:<kart>:<taksit>`) doldurulur; satır tutarları ve Kapatanlar toplamı AYNEN. Veri (kilit 4b-3 / UD4586 sınıfı, programın kendi API'siyle): F 01.12.2026 satış 900
//   (3 × 300; kendi kartı 01.02 / 01.03 / 01.04.2027) · 10.12 kart tahsilatı 300 · kilit 31.12 · 10.01.2027 F'ye bağlı iade 600 (2 adet) ya da 300 (1 adet).
//   Beklenen (ELLE): iade 600 → iki satır 300 + 300, 2. ve 3. taksit (en eski açık taksitler — S-K4B2 kararı "iade en eski açık taksitleri kapatır"); iade 300 → bir satır 300 (2. taksit).
// Madde 7: 'bağlı olduğu fatura kilitli dönemde kapandığı için…' notunun verisi — faturanın yalnız KART DIŞI kısmı kilitli dönemde kapanmışsa `lockCutRest: true` (cari kartı satırı ve fatura
//   penceresi aynı kural); faturanın tamamı kapanmışsa alan YOK (cümle AYNEN). Veri programın kendi API'siyle test/fixtures/kilit3-zincir.mjs (kâhin d75 adımları; kilit 31.12; bugün 15.01.2027):
//   G3 'Selim': SKF 01.12 900; Mevcut Borç kartı 02.12 600; 10.12 bağsız 300; kilit; SKF2 05.01 300; 10.01 tahsilat 300 SKF'ye BAĞLI → kesilen 300 (faturanın kart dışı 300'ü kilitli
//     dönemde kapanmış, 600'ü kartta) → lockCutRest. Tamamı kapanmış (iki): 'Tülin' TF (kesilen 128 → TF2 280) ve 'Ferda' FF1 (kesilen 10.000 → FF3 0) → alan yok.
//   Eşdeğerlik sayıları kilit3-zincir'in ELLE yazılmış LOCKED beklenenleri (SKF 600 kartta, SKF2 0, TF2 280, FF3 0).
// DERS 59 — HANGİ YANLIŞ KOD BU TESTİ GEÇERDİ?
//   - Boş satırları SİLEN kod (madde 6): Kapatanlar toplamı 600 → 0 → toplam denetimi kırmızı.
//   - Taksit numarasını sırayla (1., 2.) veren kod: iade 600 verisinde beklenen 2. ve 3. taksit → kırmızı (1. taksit kart tahsilatıyla ödendi).
//   - Her kilit kesiminde 'kart dışı' diyen kod (madde 7): tamamı kapanmış veride alan beklenmiyor → kırmızı; hiç demeyen kod G3'te kırmızı.
//   - Kartı yalnız kendi kartı (planId) sayan kod: G3 Mevcut Borç kartıyla (kapsanan kısım) → kırmızı.
//   - "Fatura açık mı" yerine "kesim var mı" ölçen kod: Tülin / Ferda verisinde de alan çıkar → kırmızı.
// 2.5.3 G1b — B1 (dk-g1 B1, B 179): olgu KİLİT GÜNÜNDEKİ durum — kesintinin kilit gününde faturanın kart payı açıktıysa not 'kart dışı kısmı' der; kart SONRADAN tamamen ödense de
//   değişmez. Veri (ELLE): Selim + bugün (15.01.2027) KSK'ya 600 kart tahsilatı (kartın tamamı) ya da 200 (kısmi) → iki durumda da lockCutRest true; 'Kart Önce Ödenmiş' (Selim'in
//   aynısı, yalnız kart 600 kilitten ÖNCE 20.12.2026'da ödenmiş) → kilit gününde faturanın tamamı kapalı → alan YOK (cümle AYNEN). Kesilen 300 her durumda AYNEN.
//   Hangi yanlış kod geçerdi? Bugünkü açığa bakan kod (G1): Selim + 600'de alan düşer → kırmızı. Kart payı olan her faturada 'kart dışı' diyen kod: 'Kart Önce Ödenmiş'te alan çıkar →
//   kırmızı. Kart tahsilatının GÜNÜ yerine kilitten sonra yazılmış olmasına bakan kod: iki veride de tahsilat sırası farklı (20.12 kilitten önce yazıldı) — tarih ölçüsü ayırır.
import "./fixtures/surec-saati-sabah.mjs";
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import * as P from "./banka-220-pos-ortak.mjs";
import { boot as bootChain, must as mustChain } from "./banka-210-ortak.mjs";
import { buildChain, TODAY } from "./fixtures/kilit3-zincir.mjs";

const pay = { cash: [], cheques: [], endorse: [], rest: "open" };
const L = (name, price, qty = 1) => ({ name, qty, unitPrice: price, discountRate: 0, vatRate: 0 });
const kurusTop = rows => rows.reduce((sum, row) => sum + P.kurus(row.amount), 0);

async function boot() {
  return P.bootBank({ now: { time: "2027-01-15T10:00:00+03:00", fixed: true } });
}

async function iadeDuzeni(qty) {
  const ctx = await boot();
  try {
    const api = ctx.api;
    const C = await P.must("cari", api.post("/api/workspace/accounts", { name: "Kart İade Kilit", type: "customer", registeredOn: "2026-10-01" }));
    const F = await P.must("taksitli fatura", api.post("/api/workspace/invoices", { kind: "sale", accountId: C.id, issueDate: "2026-12-01", lines: [L("Hizmet", 300, 3)], payment: { ...pay, rest: "installments", installments: { count: 3, firstDue: "2027-02-01" } }, force: true, cashForce: true }));
    const planId = F.planId || F.plan?.id;
    const lineId = (await P.must("fatura", api.get(`/api/workspace/invoices/${F.id}`))).lines[0].id;
    await P.must("kart tahsilatı", api.post(`/api/workspace/plans/${planId}/entries`, { kind: "in", amount: "300", method: "cash", date: "2026-12-10", cashForce: true }));
    await P.must("kilit", api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true }));
    const R = await P.must("iade", api.post("/api/workspace/invoices", { kind: "sale_return", accountId: C.id, originalId: F.id, issueDate: "2027-01-10", lines: [{ originLineId: lineId, qty }], payment: {}, force: true }));
    const items = ctx.store.all("SELECT id, seq FROM plan_items WHERE plan_id = ? ORDER BY due_date, seq", planId);
    const iade = await P.must("iade belgesi", api.get(`/api/workspace/invoices/${R.id}`));
    const fatura = await P.must("asıl fatura", api.get(`/api/workspace/invoices/${F.id}`));
    const card = await P.must("cari kartı", api.get(`/api/workspace/accounts/${C.id}`));
    return { planId, items, iade, fatura, bakiye: P.kurus(card.totals.balance), iadeDb: ctx.store.get("SELECT try_payable AS p FROM invoices WHERE id = ?", R.id).p };
  } finally {
    await ctx.server.close();
  }
}

async function kilitKesimi() {
  const ctx = await bootChain({ now: `${TODAY}T09:00:00` });
  try {
    const api = ctx.api;
    const ids = await buildChain({ api, must: mustChain });
    const out = {};
    for (const [cari, entryKey, invoiceKey, nextKey] of [["SK", "skb", "SKF", "SKF2"], ["T", "tt", "TF", "TF2"], ["F", "ft", "FF1", "FF3"]]) {
      const card = await P.must("cari kartı", api.get(`/api/workspace/accounts/${ids[cari]}`));
      const entry = card.entries.find(e => e.id === ids[entryKey]);
      const doc = await P.must("fatura", api.get(`/api/workspace/invoices/${ids[invoiceKey]}`));
      const next = await P.must("sonraki fatura", api.get(`/api/workspace/invoices/${ids[nextKey]}`));
      out[cari] = {
        cariKesim: P.kurus(entry.lockCut),
        cariRest: "lockCutRest" in entry ? entry.lockCutRest : "alan yok",
        faturaKesim: (doc.lockCuts || []).map(cut => P.kurus(cut.amount)),
        faturaRest: "lockCutRest" in doc ? doc.lockCutRest : "alan yok",
        bakiye: P.kurus(card.totals.balance),
        gecikmis: P.kurus(card.totals.overdueDebt),
        fAcik: P.kurus(doc.ownOpen ?? doc.open),
        sonrakiAcik: P.kurus(next.open),
      };
    }
    return out;
  } finally {
    await ctx.server.close();
  }
}

describe("G1 madde 6 — iadenin Kapatanlar verisinde boş taksit satırı yok (B 258)", { timeout: 600_000 }, () => {
  it("iade 600 (kartın kalanının tamamı): iki satır 2. ve 3. taksit adıyla, toplam 600 AYNEN", async () => {
    const r = await iadeDuzeni(2);
    assert.equal(r.iadeDb, 600, "iade belgesi 600 (veri tabanı)");
    const closers = r.iade.closers;
    assert.equal(closers.filter(c => !c.id || !c.label).length, 0, `adı / kimliği boş satır yok: ${JSON.stringify(closers)}`);
    assert.equal(kurusTop(closers), 60000, "Kapatanlar toplamı 600");
    assert.deepEqual(closers.map(c => [c.id, c.label, P.kurus(c.amount), c.date, c.mode]), [
      [`plan:${r.planId}:${r.items[1].id}`, "Taksit Kartı · 2. taksit", 30000, "2027-01-10", "linked"],
      [`plan:${r.planId}:${r.items[2].id}`, "Taksit Kartı · 3. taksit", 30000, "2027-01-10", "linked"],
    ]);
    assert.equal(kurusTop(r.fatura.closers), 90000, "asıl faturanın Kapatanlar toplamı (eşdeğerlik)");
    assert.equal(r.bakiye, 0, "bakiye (eşdeğerlik)");
  });
  it("iade 300: bir satır 2. taksit, toplam 300", async () => {
    const r = await iadeDuzeni(1);
    assert.deepEqual(r.iade.closers.map(c => [c.id, c.label, P.kurus(c.amount)]), [[`plan:${r.planId}:${r.items[1].id}`, "Taksit Kartı · 2. taksit", 30000]]);
    assert.equal(r.bakiye, 30000, "bakiye (eşdeğerlik)");
  });
});

describe("G1 madde 7 — kilit kesimi notunun verisi: faturanın kart dışı kısmı (B 179)", { timeout: 600_000 }, () => {
  it("kilit3-zincir (kilit 31.12): G3 'Selim' lockCutRest true; tamamı kapanmış 'Tülin' / 'Ferda' alan YOK — cari kartı ve fatura penceresi", async () => {
    const r = await kilitKesimi();
    assert.equal(r.SK.cariKesim, 30000, "Selim: kesilen 300");
    assert.deepEqual(r.SK.faturaKesim, [30000]);
    assert.equal(r.SK.cariRest, true, "Selim: cari kartı satırı — faturanın kart dışı kısmı");
    assert.equal(r.SK.faturaRest, true, "Selim: fatura penceresi — faturanın kart dışı kısmı");
    assert.equal(r.SK.fAcik, 60000, "SKF açığı 600 (kartta) — kilit3-zincir LOCKED 'fatura:SKF:acik'");
    assert.equal(r.SK.sonrakiAcik, 0, "SKF2 açığı 0 — LOCKED 'fatura:SKF2:acik'");
    assert.equal(r.SK.gecikmis, 0, "LOCKED 'cari:SK:gecikmis'");
    assert.equal(r.T.cariKesim, 12800, "Tülin: kesilen 128");
    assert.equal(r.T.cariRest, "alan yok", "Tülin: faturanın tamamı kapanmış — cümle AYNEN");
    assert.equal(r.T.faturaRest, "alan yok");
    assert.equal(r.T.sonrakiAcik, 28000, "TF2 açığı 280 — LOCKED 'fatura:TF2:acik'");
    assert.equal(r.T.gecikmis, 28000, "LOCKED 'cari:T:gecikmis'");
    assert.equal(r.F.cariKesim, 1000000, "Ferda: kesilen 10.000");
    assert.equal(r.F.cariRest, "alan yok");
    assert.equal(r.F.faturaRest, "alan yok");
    assert.equal(r.F.sonrakiAcik, 0, "FF3 açığı 0 — LOCKED 'fatura:FF3:acik'");
  });
});

// 2.5.3 G1b — B1: kilit günündeki durum (dk-g1 B1). Kart tahsilatı kuyruğun kendi yolundan (kart penceresinin '+ Tahsilat'ı — POST /plans/:id/entries).
async function kilitNotu({ kartTahsilati = "", kartOnce = false } = {}) {
  const ctx = await bootChain({ now: `${TODAY}T09:00:00` });
  try {
    const api = ctx.api;
    let ids;
    if (kartOnce) {
      ids = {};
      ids.C = (await mustChain("cari", api.post("/api/workspace/accounts", { name: "Kart Önce Ödenmiş", type: "customer", registeredOn: "2026-10-01" }))).id;
      ids.F = (await mustChain("fatura", api.post("/api/workspace/invoices", { kind: "sale", accountId: ids.C, issueDate: "2026-12-01", lines: [L("Hizmet", 900)], payment: pay, force: true }))).id;
      ids.K = (await mustChain("kart", api.post("/api/workspace/plans", { name: "Kart Önce Ödenmiş", registeredOn: "2026-12-02", total: "600", accountId: ids.C, mode: "auto", count: "3", firstDue: "2027-02-01", coversBalance: true }))).id;
      await mustChain("bağsız 300", api.post(`/api/workspace/accounts/${ids.C}/entries`, { kind: "in", amount: "300", date: "2026-12-10", method: "cash", cashForce: true, similarOk: true }));
      await mustChain("kart tahsilatı 600 (kilitten önce)", api.post(`/api/workspace/plans/${ids.K}/entries`, { kind: "in", amount: "600", method: "cash", date: "2026-12-20", cashForce: true, similarOk: true }));
      await mustChain("kilit", api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true }));
      ids.b = (await mustChain("bağlı tahsilat", api.post(`/api/workspace/accounts/${ids.C}/entries`, { kind: "in", amount: "300", date: "2027-01-10", method: "cash", cashForce: true, similarOk: true, invoiceId: ids.F }))).entryId;
    } else {
      const chain = await buildChain({ api, must: mustChain });
      ids = { C: chain.SK, F: chain.SKF, K: chain.KSK, b: chain.skb };
      if (kartTahsilati) await mustChain("kart tahsilatı (bugün)", api.post(`/api/workspace/plans/${ids.K}/entries`, { kind: "in", amount: kartTahsilati, method: "cash", date: TODAY, cashForce: true, similarOk: true }));
    }
    const card = await P.must("cari kartı", api.get(`/api/workspace/accounts/${ids.C}`));
    const entry = card.entries.find(e => e.id === ids.b);
    const doc = await P.must("fatura", api.get(`/api/workspace/invoices/${ids.F}`));
    const plan = await P.must("kart", api.get(`/api/workspace/plans/${ids.K}`));
    return {
      cariKesim: P.kurus(entry?.lockCut),
      cariRest: entry && "lockCutRest" in entry ? entry.lockCutRest : "alan yok",
      faturaKesim: (doc.lockCuts || []).map(cut => [cut.date, P.kurus(cut.amount)]),
      faturaKesimAlanlari: (doc.lockCuts || []).map(cut => Object.keys(cut).sort().join(",")),
      faturaRest: "lockCutRest" in doc ? doc.lockCutRest : "alan yok",
      bakiye: P.kurus(card.totals.balance),
      kartTahsil: P.kurus(plan.totals.paid),
      kartKalan: P.kurus(plan.totals.remaining),
    };
  } finally {
    await ctx.server.close();
  }
}

describe("G1b B1 — kilit kesimi notu kilit günündeki duruma göre (dk-g1 B1, B 179)", { timeout: 600_000 }, () => {
  it("Selim: kart bugün TAMAMEN ödenince (600) de 'kart dışı kısmı' — cari kartı ve fatura penceresi; tutarlar AYNEN", async () => {
    const r = await kilitNotu({ kartTahsilati: "600" });
    assert.equal(r.kartTahsil, 60000, "kart tahsil 600");
    assert.equal(r.kartKalan, 0, "kart kalan 0");
    assert.equal(r.bakiye, 0, "bakiye 0 (900 + 300 − 300 − 300 − 600)");
    assert.equal(r.cariKesim, 30000, "kesilen 300 AYNEN");
    assert.deepEqual(r.faturaKesim, [["2027-01-10", 30000]]);
    assert.deepEqual(r.faturaKesimAlanlari, ["amount,date,id,label"], "fatura penceresinin kesinti alanları AYNEN (iç alan sızmaz)");
    assert.equal(r.cariRest, true, "cari kartı: faturanın kart dışı kısmı (kilit gününde kart açıktı)");
    assert.equal(r.faturaRest, true, "fatura penceresi: faturanın kart dışı kısmı");
  });
  it("Selim: kısmi kart tahsilatı (200) — 'kart dışı kısmı' sürer", async () => {
    const r = await kilitNotu({ kartTahsilati: "200" });
    assert.equal(r.kartTahsil, 20000, "kart tahsil 200");
    assert.equal(r.kartKalan, 40000, "kart kalan 400");
    assert.equal(r.bakiye, 40000, "bakiye 400");
    assert.equal(r.cariRest, true);
    assert.equal(r.faturaRest, true);
  });
  it("Kart Önce Ödenmiş: kart kilitten ÖNCE ödendi — kilit gününde faturanın tamamı kapalı → alan YOK (cümle AYNEN), kesilen 300", async () => {
    const r = await kilitNotu({ kartOnce: true });
    assert.equal(r.kartTahsil, 60000, "kart tahsil 600 (20.12.2026)");
    assert.equal(r.kartKalan, 0);
    assert.equal(r.bakiye, -30000, "bakiye −300 (900 − 300 − 600 − 300): kesilen 300 carinin avansı");
    assert.equal(r.cariKesim, 30000, "kesilen 300");
    assert.deepEqual(r.faturaKesim, [["2027-01-10", 30000]]);
    assert.equal(r.cariRest, "alan yok", "cari kartı: faturanın tamamı kilitli dönemde kapanmış");
    assert.equal(r.faturaRest, "alan yok", "fatura penceresi: faturanın tamamı kilitli dönemde kapanmış");
  });
});
