// 2.5.3 G1 — madde 5 (B 262, BM-UD4586E-B2): cari kartının Tahsilat seçicisinin karta yazılabilir kalanı sunucunun tahsilat sınırıyla (K8 — 409 plan-paid / plan-overpay) AYNI hesaptan.
// GÖRÜNÜM / API GÖSTERİM ALANI: 409 kuralı, kart sayıları (Toplam / Tahsil Edilen / Kalan), bakiye DEĞİŞMEZ; yalnız cari kartı yanıtında taksit özetine `collectLeft` (sınırın kalanı; 2.5.4 d4: üst düzeyde, toplamların içinde değil)
// eklenir, seçici onu okur (yoksa kartın kendi kalanı — önceki gibi).
// Veriler programın kendi API'siyle; beklenen sayılar ELLE (kararlardan): K8 / BM-UD4586E-K8 — kilit varken yazılmış iadenin kartta tutulan payı kartın kendi kalanından düşer
// (Toplam − tutulan pay − kart tahsilatı); KS41-2 = B / KS42-1 = A — içine aldığı faturaya kilit varken iadesi yazılmış Mevcut Borç kartında sınır GÖRÜNEN Kalan.
//   (A) kendi kartlı fatura F 01.12.2026 900 (3 × 300; 01.02 / 01.03 / 01.04.2027) · 10.12 kart tahsilatı 300 · kilit 31.12 · 10.01.2027 iade 600 (2 adet) → sınır 900 − 600 − 300 = 0:
//       collectLeft 0 (taban: alan yok; seçicinin okuduğu kartın kendi kalanı 600 → kart önerilir, sunucu 'Bu kart ödendi' 409); 0,01 → 409 plan-paid.
//   (B) aynı, iade 300 (1 adet) → sınır 900 − 300 − 300 = 300: collectLeft 300 (kart penceresinin kendi kalanıyla aynı); 300,01 → 409 plan-overpay; 300 → kabul.
//   (B2) (B) + 05.01 kart seçilmeden 100 → sınır yine 300 (kendi kartında sınır kartın kendi kalanı — S118 = B); gösterilen Kalan (kuyruk) daha küçük.
//   (C) Mevcut Borç kartı 900 (F 900 açık; 02.12; 3 × 300) · kilit 31.12 · iade 300 → sınır görünen Kalan 600: collectLeft 600; 600,01 → 409; 600 → kabul.
//   (D) (C) + 05.01 kart seçilmeden 100 tahsilat → sınır görünen Kalan 500: collectLeft 500; 500,01 → 409; 500 → kabul.
//   (E) gerileme: iadesiz kendi kartlı fatura (kart tahsilatı 300) → alan yok (seçici kartın kendi kalanı 600'ü okur, önceki gibi); iadesiz Mevcut Borç kartı → collectLeft = kendi kalanı 900.
// DERS 59 — HANGİ YANLIŞ KOD BU TESTİ GEÇERDİ?
//   - Kartın kendi kalanını (tutulan paysız, Toplam − ödenen) yazan kod: (A) 600 / (B) 600 → kırmızı.
//   - Gösterilen Kalan'ı (kuyruk; totals.remaining) yazan kod: (B2) kart seçilmeden alınan 100 kuyrukta kartın taksitini kapatır → gösterilen Kalan < 300 → kırmızı ((A)–(D)'de gösterilen
//     Kalan sınırla aynı çıkıyor — tek başına ayırt etmezdi, (B2) bunun için eklendi).
//   - Görünen Kalan sınıfını (coverKeptLeft) atlayan kod: (C) 900 / (D) 900 → kırmızı; kart seçilmeden alınanı saymayan kod (D) 600 → kırmızı.
//   - Her karta alan koyan ya da hiç koymayan kod: (E) iadesiz kendi kartında alan beklenmiyor / (A) alan bekleniyor → kırmızı.
//   - Sınırı değiştiren kod: her veride önerilen tutar kabul, +0,01 409 — sınır kodu değişirse ikisinden biri kırmızı.
import "./fixtures/surec-saati-sabah.mjs";
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import * as P from "./banka-220-pos-ortak.mjs";

const pay = { cash: [], cheques: [], endorse: [], rest: "open" };
const L = (name, price, qty = 1) => ({ name, qty, unitPrice: price, discountRate: 0, vatRate: 0 });
const alan = (obj, key) => (key in obj ? P.kurus(obj[key]) : "alan yok");
// İstemcinin Tahsilat seçicisinin okuduğu kalan (client/assets/hof-accounts.js collect) — aynı sıra.
const seciciKalani = plan => plan.collectLeft ?? plan.totals.ownRemaining ?? plan.totals.remaining;

async function duzen({ tur, iadeAdet = 0, bagsiz = 0 }) {
  const ctx = await P.bootBank({ now: { time: "2027-01-20T10:00:00+03:00", fixed: true } });
  const api = ctx.api;
  const C = await P.must("cari", api.post("/api/workspace/accounts", { name: `Sınır ${tur} ${iadeAdet}`, type: "customer", registeredOn: "2026-10-01" }));
  const kendi = tur === "kendi";
  const F = await P.must("fatura", api.post("/api/workspace/invoices", { kind: "sale", accountId: C.id, issueDate: "2026-12-01", lines: [L("Hizmet", 300, 3)], payment: kendi ? { ...pay, rest: "installments", installments: { count: 3, firstDue: "2027-02-01" } } : pay, force: true, cashForce: true }));
  const lineId = (await P.must("fatura", api.get(`/api/workspace/invoices/${F.id}`))).lines[0].id;
  let planId = F.planId || F.plan?.id;
  if (kendi) await P.must("kart tahsilatı", api.post(`/api/workspace/plans/${planId}/entries`, { kind: "in", amount: "300", method: "cash", date: "2026-12-10", cashForce: true }));
  else {
    const r = await P.must("Mevcut Borç kartı", api.post("/api/workspace/plans", { name: "Kart M", registeredOn: "2026-12-02", total: "900,00", accountId: C.id, mode: "auto", count: "3", firstDue: "2027-02-01", coversBalance: true }));
    planId = r.id ?? r.plan?.id;
  }
  if (iadeAdet) await P.must("kilit", api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true }));
  if (bagsiz) await P.must("kart seçilmeden tahsilat", api.post(`/api/workspace/accounts/${C.id}/entries`, { kind: "in", amount: String(bagsiz), date: "2027-01-05", method: "cash", cashForce: true, similarOk: true }));
  if (iadeAdet) await P.must("iade", api.post("/api/workspace/invoices", { kind: "sale_return", accountId: C.id, originalId: F.id, issueDate: "2027-01-10", lines: [{ originLineId: lineId, qty: iadeAdet }], payment: {}, force: true, cashForce: true }));
  const card = await P.must("cari kartı", api.get(`/api/workspace/accounts/${C.id}`));
  const plan = card.plans.find(p => p.id === planId);
  const pencere = await P.must("kart penceresi", api.get(`/api/workspace/plans/${planId}`));
  const tahsil = amount => api.post(`/api/workspace/plans/${planId}/entries`, { kind: "in", amount, method: "cash", date: "2027-01-20", cashForce: true, similarOk: true });
  return { ctx, api, planId, accountId: C.id, plan, card, pencere, tahsil };
}

async function sinirDenetimi(d, beklenen, t) {
  const { plan, pencere, tahsil, card } = d;
  const ozet = {
    collectLeft: alan(plan, "collectLeft"), secici: P.kurus(seciciKalani(plan)),
    gosterilen: [P.kurus(plan.totals.total), P.kurus(plan.totals.paid) + P.kurus(plan.totals.returned || 0), P.kurus(plan.totals.remaining)], ayrim: [P.kurus(plan.totals.paid), P.kurus(plan.totals.returned || 0)], pencere: [P.kurus(pencere.totals.remaining), P.kurus(pencere.totals.ownRemaining)],
    bakiye: P.kurus(card.totals.balance),
  };
  t.diagnostic(JSON.stringify(ozet));
  assert.equal(ozet.collectLeft, beklenen.collectLeft, "seçicinin karta yazılabilir kalanı (collectLeft)");
  assert.equal(ozet.secici, beklenen.secici ?? beklenen.collectLeft, "seçicinin okuduğu kalan");
  const fazla = ((ozet.secici + 1) / 100).toFixed(2).replace(".", ",");
  const r1 = await tahsil(fazla);
  t.diagnostic(`+0,01 (${fazla}) → ${r1.status} ${JSON.stringify(r1.data).slice(0, 200)}`);
  assert.equal(r1.status, 409, `önerilenin 1 kuruş fazlası (${fazla}) reddedilir`);
  assert.equal(r1.data?.code ?? r1.data?.details?.code ?? r1.data?.data?.code ?? (String(JSON.stringify(r1.data)).includes(beklenen.kod) ? beklenen.kod : "?"), beklenen.kod, "ret kodu");
  if (ozet.secici > 0) {
    const r2 = await tahsil((ozet.secici / 100).toFixed(2).replace(".", ","));
    assert.ok(r2.status >= 200 && r2.status < 300, `önerilen tutar (${ozet.secici / 100}) kabul: ${r2.status} ${JSON.stringify(r2.data).slice(0, 200)}`);
  }
  return ozet;
}

describe("2.5.3 G1 madde 5 — Tahsilat seçicisinin kalanı = sunucunun tahsilat sınırı (B 262)", () => {
  it("(A) kendi kartı, kilitli iade 600 → collectLeft 0 (kart seçicide önerilmez), 0,01 → 409 plan-paid; gösterilen sayılar AYNEN", { timeout: 120_000 }, async t => {
    const d = await duzen({ tur: "kendi", iadeAdet: 2 });
    try {
      const o = await sinirDenetimi(d, { collectLeft: 0, kod: "plan-paid" }, t);
      assert.deepEqual(o.gosterilen, [90000, 90000, 0], "özetin Toplam / kapanan (Tahsil Edilen + İade ile Kapanan) / Kalan'ı (gösterilen — değişmez)");
      assert.deepEqual(o.ayrim, [30000, 60000], "G1 madde 4 (S-K4B3-1 = C): Tahsil Edilen yalnız para 300, İade ile Kapanan 600");
      assert.deepEqual(o.pencere, [0, 0], "kart penceresinin Kalan'ı ve kendi kalanı");
      assert.equal(P.kurus(d.plan.totals.ownRemaining), 60000, "özetin ownRemaining'i (kartın kendi hesabı, tutulan paysız) AYNEN");
      assert.equal(o.bakiye, 0);
    } finally {
      await d.ctx.server.close();
    }
  });
  it("(B) kendi kartı, kilitli iade 300 → collectLeft 300 = kart penceresinin kendi kalanı; 300,01 → 409 plan-overpay; 300 kabul", { timeout: 120_000 }, async t => {
    const d = await duzen({ tur: "kendi", iadeAdet: 1 });
    try {
      const o = await sinirDenetimi(d, { collectLeft: 30000, kod: "plan-overpay" }, t);
      assert.equal(o.collectLeft, o.pencere[1], "seçici = kart penceresinin kendi kalanı (aynı hesap)");
    } finally {
      await d.ctx.server.close();
    }
  });
  it("(B2) kendi kartı, kart seçilmeden 100 + kilitli iade 300 → collectLeft 300 (kartın kendi kalanı — S118 = B; kart seçilmeden alınan sayılmaz), gösterilen Kalan ondan küçük", { timeout: 120_000 }, async t => {
    const d = await duzen({ tur: "kendi", iadeAdet: 1, bagsiz: 100 });
    try {
      const o = await sinirDenetimi(d, { collectLeft: 30000, kod: "plan-overpay" }, t);
      assert.ok(o.gosterilen[2] < 30000, `gösterilen Kalan (kuyruk) ${o.gosterilen[2]} < 30000 — collectLeft gösterilen Kalan değildir`);
    } finally {
      await d.ctx.server.close();
    }
  });
  it("(C) Mevcut Borç kartı, kilitli iade 300 → collectLeft = görünen Kalan 600; 600,01 → 409; 600 kabul", { timeout: 120_000 }, async t => {
    const d = await duzen({ tur: "kapsayan", iadeAdet: 1 });
    try {
      const o = await sinirDenetimi(d, { collectLeft: 60000, kod: "plan-overpay" }, t);
      assert.equal(o.gosterilen[2], 60000, "görünen Kalan 600 (KS41-2 = B)");
    } finally {
      await d.ctx.server.close();
    }
  });
  it("(D) Mevcut Borç kartı, kart seçilmeden 100 + kilitli iade 300 → collectLeft 500; 500,01 → 409; 500 kabul", { timeout: 120_000 }, async t => {
    const d = await duzen({ tur: "kapsayan", iadeAdet: 1, bagsiz: 100 });
    try {
      await sinirDenetimi(d, { collectLeft: 50000, kod: "plan-overpay" }, t);
    } finally {
      await d.ctx.server.close();
    }
  });
  it("(E) gerileme: iadesiz kendi kartında alan yok (seçici kartın kendi kalanı 600); iadesiz Mevcut Borç kartında collectLeft = kendi kalanı 900", { timeout: 120_000 }, async t => {
    const a = await duzen({ tur: "kendi" });
    try {
      await sinirDenetimi(a, { collectLeft: "alan yok", secici: 60000, kod: "plan-overpay" }, t);
    } finally {
      await a.ctx.server.close();
    }
    const b = await duzen({ tur: "kapsayan" });
    try {
      const o = await sinirDenetimi(b, { collectLeft: 90000, kod: "plan-overpay" }, t);
      assert.equal(o.collectLeft, P.kurus(b.plan.totals.ownRemaining), "iadesiz kartta sınır = kartın kendi kalanı");
    } finally {
      await b.ctx.server.close();
    }
  });
});

// 2.5.3 G1b — açık nokta (a) (ana oturum; S118 = B, KS41-2 = B / KS42-1 = A): kart penceresinin (ve kayıttaki Taksit Planı'nın) Tahsilat formu sunucunun sınırını okur — yanıtta
// collectLeft (roomOf; 2.5.4 d4'ten beri kartın üst düzeyinde; cari kartındakiyle aynı küme ve hesap). G1 kodunda form kartın kendi kalanını (900) önerip "Kalan 900" diyordu, sunucu 900'ü görünen Kalan 600'le
// reddediyordu ve aradaki iade "Carinin avansı bu kartın 300 TL'sini kapatıyor" diye yazılıyordu (ana oturum yeniden üretti, iki TZ). Gösterilen sayılar, 409 kuralı, bakiye DEĞİŞMEZ.
// Beklenen sayılar ELLE (kararlardan): kapsayan kart 900 (F 900 açık), kilit 31.12, iade 300 → sınır görünen Kalan 600; + kart seçilmeden 100 → 500.
// DERS 59 — HANGİ YANLIŞ KOD BU TESTİ GEÇERDİ? Alanı kartın kendi kalanıyla (900) dolduran sunucu: (a1) / (a2) kırmızı. Alanı her karta gösterilen Kalan'dan (kuyruk) koyan sunucu:
// (a4) iadesiz kendi kartında alan beklenmiyor → kırmızı; (a5) kilitli iadesi tutulan kendi kartında sınır 300, gösterilen Kalan ondan küçük → kırmızı. Kayıt yolunu (forCase) unutan
// sunucu: (a3) kırmızı. İstemcinin önerisi aşağıdaki formülle (hof-plans.js editEntry ile aynı sıra); ekrandaki değer uçtan uca senaryoda (senaryo-g1-kart-253) okunur.
const formu = plan => {
  const t = plan.totals;
  const limit = plan.collectLeft ?? t.ownRemaining ?? t.remaining ?? 0;
  const next = plan.ownNext || plan.next;
  const cap = v => Math.round(Math.max(0, Math.min(Number(v) || 0, limit)) * 100) / 100;
  const oneri = next && cap(next.remaining) > 0.005 ? P.kurus(cap(next.remaining)) : "yok";
  const covered = Number.isFinite(t.queueRemaining) ? Math.round((limit - t.queueRemaining) * 100) / 100 : 0;
  return { alan: alan(plan, "collectLeft"), sinir: P.kurus(limit), oneri, kapsamaNotu: covered > 0.005 };
};
// (a3) için tablodaki gerçek bir kayıt: kart yalnız açık veri oturumundaki kayda bağlanır (plan-case-link ile aynı yol — tabloyu yükle, onayla, satırın anahtarını oku).
async function kayitAnahtari(api) {
  const matrix = [["Dosya No", "Borçlu", "Telefon", "Tutar"], ["2026/9", "Kapsayan Kayıt", "0532 999 99 99", "900"]];
  const staged = await P.must("tablo yükle", api.post("/api/workspace/dataset/stage", { kind: "excel", fileName: "g1b-a3.xlsx", sheets: [{ name: "Aktif", matrix }] }));
  await P.must("tablo onayla", api.post("/api/workspace/dataset/commit", { stageId: staged.stageId, mode: "replace" }));
  const view = await P.must("tablo satırları", api.get(`/api/trpc/sheets.getRows?input=${encodeURIComponent(JSON.stringify({ json: {} }))}`));
  const row = (view.result?.data?.json?.rows || []).find(r => r["Dosya No"] === "2026/9");
  assert.ok(row?.__hofKey, "tablodaki kayıt okundu");
  return row.__hofKey;
}
async function kapsayan({ taksit = 1, iadeAdet = 1, bagsiz = 0, kayit = false }) {
  const ctx = await P.bootBank({ now: { time: "2027-01-20T10:00:00+03:00", fixed: true } });
  const api = ctx.api;
  const caseKey = kayit ? await kayitAnahtari(api) : "";
  const C = await P.must("cari", api.post("/api/workspace/accounts", { name: `Kapsayan ${taksit} ${iadeAdet} ${bagsiz}`, type: "customer", registeredOn: "2026-10-01" }));
  const F = await P.must("fatura", api.post("/api/workspace/invoices", { kind: "sale", accountId: C.id, issueDate: "2026-12-01", lines: [L("Hizmet", 300, 3)], payment: pay, force: true, cashForce: true }));
  const lineId = (await P.must("fatura", api.get(`/api/workspace/invoices/${F.id}`))).lines[0].id;
  const r = await P.must("Mevcut Borç kartı", api.post("/api/workspace/plans", { name: "Kart M", registeredOn: "2026-12-02", total: "900,00", accountId: C.id, mode: "auto", count: String(taksit), firstDue: "2027-02-01", coversBalance: true, ...(caseKey ? { caseKey, caseTitle: "2026/9 · Kapsayan Kayıt" } : {}) }));
  const planId = r.id ?? r.plan?.id;
  await P.must("kilit", api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true }));
  if (bagsiz) await P.must("kart seçilmeden tahsilat", api.post(`/api/workspace/accounts/${C.id}/entries`, { kind: "in", amount: String(bagsiz), date: "2027-01-05", method: "cash", cashForce: true, similarOk: true }));
  if (iadeAdet) await P.must("iade", api.post("/api/workspace/invoices", { kind: "sale_return", accountId: C.id, originalId: F.id, issueDate: "2027-01-10", lines: [{ originLineId: lineId, qty: iadeAdet }], payment: {}, force: true, cashForce: true }));
  const pencere = await P.must("kart penceresi", api.get(`/api/workspace/plans/${planId}`));
  const card = await P.must("cari kartı", api.get(`/api/workspace/accounts/${C.id}`));
  const tahsil = amount => api.post(`/api/workspace/plans/${planId}/entries`, { kind: "in", amount, method: "cash", date: "2027-01-20", cashForce: true, similarOk: true });
  return { ctx, api, planId, caseKey, pencere, ozet: card.plans.find(p => p.id === planId), tahsil };
}

describe("2.5.3 G1b açık nokta (a) — kart penceresinin Tahsilat formu sunucunun sınırını okur (S118 = B; KS41-2 = B / KS42-1 = A)", () => {
  it("(a1) kapsayan kart (tek taksit 900) + kilitli iade 300 → collectLeft 600 = cari kartınınki; öneri 600 (G1: 900), kapsama notu yok; 600,01 → 409, 600 kabul", { timeout: 120_000 }, async t => {
    const d = await kapsayan({});
    try {
      const f = formu(d.pencere);
      t.diagnostic(JSON.stringify({ f, totals: d.pencere.totals, ownNext: d.pencere.ownNext }));
      assert.deepEqual(f, { alan: 60000, sinir: 60000, oneri: 60000, kapsamaNotu: false }, "kart penceresinin formu: sınır / öneri 600, 'carinin avansı' notu yok");
      assert.equal(alan(d.ozet, "collectLeft"), 60000, "cari kartının seçicisindeki alan aynı (G1 madde 5)");
      assert.deepEqual([P.kurus(d.pencere.totals.total), P.kurus(d.pencere.totals.paid), P.kurus(d.pencere.totals.returned), P.kurus(d.pencere.totals.remaining), P.kurus(d.pencere.totals.ownRemaining)], [90000, 0, 30000, 60000, 90000], "gösterilen sayılar ve kartın kendi kalanı AYNEN");
      const r1 = await d.tahsil("600,01");
      assert.equal(r1.status, 409, `600,01 reddedilir: ${JSON.stringify(r1.data).slice(0, 160)}`);
      const r2 = await d.tahsil("600");
      assert.ok(r2.status >= 200 && r2.status < 300, `600 kabul: ${r2.status} ${JSON.stringify(r2.data).slice(0, 160)}`);
    } finally {
      await d.ctx.server.close();
    }
  });
  it("(a2) kapsayan kart + kart seçilmeden 100 + kilitli iade 300 → collectLeft 500, öneri 500, kapsama notu yok", { timeout: 120_000 }, async t => {
    const d = await kapsayan({ bagsiz: 100 });
    try {
      const f = formu(d.pencere);
      t.diagnostic(JSON.stringify(f));
      assert.deepEqual(f, { alan: 50000, sinir: 50000, oneri: 50000, kapsamaNotu: false });
      const r1 = await d.tahsil("500,01");
      assert.equal(r1.status, 409, "500,01 reddedilir");
    } finally {
      await d.ctx.server.close();
    }
  });
  it("(a3) kayıttaki Taksit Planı (aynı görünüm — S129 = A) aynı alanı taşır: collectLeft 600, öneri 600", { timeout: 120_000 }, async t => {
    const d = await kapsayan({ kayit: true });
    try {
      const list = await P.must("kaydın kartları", d.api.get(`/api/workspace/cases/${encodeURIComponent(d.caseKey)}/plans`));
      const plan = (list.plans || []).find(p => p.id === d.planId);
      assert.ok(plan, `kayıtta kart var (${(list.plans || []).length} kart)`);
      const f = formu(plan);
      t.diagnostic(JSON.stringify(f));
      assert.deepEqual(f, { alan: 60000, sinir: 60000, oneri: 60000, kapsamaNotu: false });
    } finally {
      await d.ctx.server.close();
    }
  });
  it("(a4) gerileme: iadesiz kendi kartında kart penceresinde alan yok (öneri sıradaki taksit 300); iadesiz kapsayan kartta collectLeft = kendi kalanı 900", { timeout: 120_000 }, async t => {
    const a = await duzen({ tur: "kendi" });
    try {
      const f = formu(a.pencere);
      t.diagnostic(JSON.stringify(f));
      assert.deepEqual(f, { alan: "alan yok", sinir: 60000, oneri: 30000, kapsamaNotu: false });
    } finally {
      await a.ctx.server.close();
    }
    const b = await kapsayan({ iadeAdet: 0 });
    try {
      const f = formu(b.pencere);
      t.diagnostic(JSON.stringify(f));
      assert.deepEqual(f, { alan: 90000, sinir: 90000, oneri: 90000, kapsamaNotu: false });
    } finally {
      await b.ctx.server.close();
    }
  });
  it("(a5) kendi kartı + kart seçilmeden 100 + kilitli iade 300 → kart penceresinde collectLeft 300 (sınır; gösterilen Kalan ondan küçük — kapsama notu carinin parasını söyler)", { timeout: 120_000 }, async t => {
    const d = await duzen({ tur: "kendi", iadeAdet: 1, bagsiz: 100 });
    try {
      const f = formu(d.pencere);
      t.diagnostic(JSON.stringify({ f, remaining: d.pencere.totals.remaining, queueRemaining: d.pencere.totals.queueRemaining }));
      assert.equal(f.alan, 30000, "kart penceresinde sınır 300 (cari kartıyla aynı)");
      assert.equal(f.sinir, 30000);
      assert.ok(P.kurus(d.pencere.totals.remaining) < 30000, "gösterilen Kalan 300'den küçük — alan gösterilen Kalan değildir");
    } finally {
      await d.ctx.server.close();
    }
  });
});
