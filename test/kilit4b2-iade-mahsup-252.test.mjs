// 2.5.2 KİLİT TUR 4b-2 — İADE ve MAHSUP ET kilitli dönemde (tek borç sırası). Kararlar (AYNEN, görev metni):
//   S-KLDK-2 = A (KULLANICI 03.12.2026 03:57 UTC, AYNEN: "sorularına önerini uygula"): kilitten SONRA kilitli dönemdeki faturaya bağlı iade, kilitten sonra bağlanan tahsilat gibi — kilit anındaki
//     kapanış yerinde kalır, iadenin tutarı bağsız gibi en eski borca (S-T4-1 = A çizgisi).
//   S-K3-1 = A (aynı ileti): kilitten sonraki Mahsup Et alış faturasını kapatır, satış tarafının kesilen kısmı bağsız tahsilat gibi en eski açık alacağa.
//   S-KS35-6 = A (KULLANICI 03.12.2026 14:12 UTC, AYNEN: "ÖNERİLERİNİ UYGULA"): S-K3-1 = A alış yönünde de simetrik; devirli = devirsiz.
// Kâhin: kararların METNİ + tasarım notunun elle hesaplanmış sayıları (docs/devir/2.5.2-DEVAM/kilit4b2-tasarim.md §1, §3 — koddan ÖNCE yazıldı). "DEĞİŞMEZ" satırların beklenen sayısı eski
// sürümün GERÇEK kodundan (taban t252-k4b2-taban — fark testi kâhini; ders 5): kararlar o sınıfı değiştirmez (kilitsiz eşdeğerlik KS35-1 = A, kilitten önceki iade).
// ESKİ KOD (taban) beklenen nedenle KIRMIZI: KLDK2 kilitli / ileri kilit (SKF2 300 açık, kart ödenen 300 — iade kilit anında kapanmış açığı yeniden kapatıyor); K31 iki giriş sayfası (MHF3 /
// MHA 10.000 açık — kesilen kısım iki belgeden birlikte kırpılıyor; alış sayfasından girilince kural hiç çalışmıyor); KS35-6 iki yön (takvimde S1 400 — kilitli dönemdeki netleşme sayılmıyor);
// KS35-6 kısmi (S2 250 — mahsup kilitsiz tarafı da kilitli tarafın açığıyla sınırlıyor). DEĞİŞMEZ satırlar tabanda da YEŞİL.
// Saat sahte ve sabit (boot now — ders 13); lisans servisi yok (ders 30). Sayılar API yanıtından; bağ / mahsup veri tabanında da okunur (ders 3).
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { boot, must } from "./banka-210-ortak.mjs";

const pay = { cash: [], cheques: [], endorse: [], rest: "open" };
const L = (name, price) => ({ name, qty: 1, unitPrice: price, discountRate: 0, vatRate: 0 });
const kurus = value => Math.round((Number(value) || 0) * 100);
const lockOf = ctx => ctx.store.get("SELECT value FROM settings WHERE key = 'ledger.lockedUntil'")?.value || "";
const setLock = async (api, value) => must(`kilit ${value || "kaldır"}`, api.put("/api/admin/period-lock", { lockedUntil: value, force: true }));
const invOpen = async (api, id) => {
  const d = await must("fatura", api.get(`/api/workspace/invoices/${id}`));
  return kurus("ownOpen" in d ? d.ownOpen : d.open);
};
const accountOf = async (api, id) => (await must("cari", api.get(`/api/workspace/accounts/${id}`))).totals;
const duesOf = async (api, person) => (await must("takvim", api.get("/api/workspace/dues"))).items.filter(item => item.person === person).map(item => `${item.source} ${item.dueDate} ${kurus(item.amount)}`).sort();

// ---------------------------------------------------------------- S-KLDK-2 (iade) ----------------------------------------------------------------
// 2.5.8'DE DEĞİŞTİ (S-258-76 = A: "Yeni yılda da kendi işinin kartından düşsün"): iade SKF2'yi değil SKF'nin kartını kapatır; sonuç kilitsiz satırla aynıdır. Kartın Tutar'ı kilitliyken küçülmez (600), kilit
// varken bağlanan TAHSİLAT ve Mahsup Et kuralı (S-KLDK-2'nin tahsilat çizgisi, S-K3-1) değişmez. Aşağıdaki iki satır ve ders 59 notları 2.5.7'ye kadarki kuralı anlatır.
// SKF 01.12 900 · Mevcut Borç kartı 02.12 600 (3 × 200, ilk vade 01.02.2027) · 10.12 bağsız 300 · kilit 31.12 · SKF2 05.01 300 · 10.01 SKF'ye bağlı iade 300 (1 satır × 300). Bugün 15.01.2027.
// Kilit anında SKF'nin GÖSTERİLEN açığı (kartın almadığı 300) bağsız 300 ile kapanmış → iade 0 alır, 300 bağsız gibi en eski açık borca: SKF2 (05.01; kartın ilk taksiti 01.02).
// Ders 59 — hangi yanlış kod geçerdi: "iade faturayı yine kapatır" → SKF2 300 (kırmızı); "iade kartın taksitine gider" → kart ödenen 300 (kırmızı); SKF2'nin günü (05.01) kartın ilk
// taksitinden (01.02) ÖNCE seçildi ki "en eski açık borç" ile "kartı öde" ayrışsın. "Kartın tuttuğunu düşmeyen sınır" (sıra 3'ün ölçüsü sıra 4'te yok — taban) → iade gösterilen açığı
// yeniden kapatır, bağsız 300 karta kayar → kart ödenen 300 (kırmızı).
async function kldk2(api, { iadeOnce = false } = {}) {
  const ids = {};
  ids.SK = (await must("cari", api.post("/api/workspace/accounts", { name: "Selim İade Kilit", type: "customer", registeredOn: "2026-10-01" }))).id;
  const skf = await must("SKF", api.post("/api/workspace/invoices", { kind: "sale", accountId: ids.SK, issueDate: "2026-12-01", lines: [{ ...L("Hizmet", 300), qty: 3 }], payment: pay, force: true }));
  ids.SKF = skf.id;
  ids.KSK = (await must("kart", api.post("/api/workspace/plans", { name: "Selim İade Kilit", registeredOn: "2026-12-02", total: "600", accountId: ids.SK, mode: "auto", count: "3", firstDue: "2027-02-01", coversBalance: true }))).id;
  await must("bağsız", api.post(`/api/workspace/accounts/${ids.SK}/entries`, { kind: "in", amount: "300", date: "2026-12-10", method: "cash", cashForce: true, similarOk: true, note: "bağsız" }));
  const iade = date => must("iade", api.post("/api/workspace/invoices", { kind: "sale_return", originalId: ids.SKF, issueDate: date, lines: [{ originLineId: skf.lines[0].id, qty: 1 }], payment: {} }));
  if (iadeOnce) ids.IADE = (await iade("2026-12-20")).id;
  await setLock(api, "2026-12-31");
  ids.SKF2 = (await must("SKF2", api.post("/api/workspace/invoices", { kind: "sale", accountId: ids.SK, issueDate: "2027-01-05", lines: [L("Hizmet", 300)], payment: pay, force: true }))).id;
  if (!iadeOnce) ids.IADE = (await iade("2027-01-10")).id;
  return ids;
}
async function kldk2Read(ctx, ids) {
  const card = await must("kart", ctx.api.get(`/api/workspace/plans/${ids.KSK}`));
  const totals = await accountOf(ctx.api, ids.SK);
  const ret = ctx.store.get("SELECT original_id AS originalId, issue_date AS date FROM invoices WHERE id = ?", ids.IADE);
  assert.equal(ret.originalId, ids.SKF, "iade asıl faturaya bağlı (veri tabanı)");
  return { skf2: await invOpen(ctx.api, ids.SKF2), cardTotal: kurus(card.total ?? card.totals?.total), cardPaid: kurus(card.totals?.paid), cardLeft: kurus(card.totals?.remaining), overdue: kurus(totals.overdueDebt), balance: kurus(totals.balance) };
}
const KLDK2 = [
  ["kilitli 31.12 (S-258-76 = A): iade kendi işinin kartından düşer, SKF2 açık kalır", {}, null, { skf2: 30000, cardTotal: 60000, cardPaid: 30000, cardLeft: 30000, overdue: 30000, balance: 60000 }],
  ["kilit İLERİ 12.01 (iadenin günü de kilitli; L = 31.12 — S-T4-1-K = A) → aynı", {}, "2027-01-12", { skf2: 30000, cardTotal: 60000, cardPaid: 30000, cardLeft: 30000, overdue: 30000, balance: 60000 }],
  ["DEĞİŞMEZ — kilit kaldırıldı (KS35-1 = A, kilitsiz eşdeğer): iade faturayı kapatır, bağsız karta", {}, "", { skf2: 30000, cardTotal: 60000, cardPaid: 30000, cardLeft: 30000, overdue: 30000, balance: 60000 }],
  // Kilitten önce yazılan iade kartı yazma yolunda 300'e küçültür (S234 — iade kaydı; bugünkü davranış, taban ile AYNI).
  ["DEĞİŞMEZ — iade kilitten ÖNCE (20.12; L yok): bugünkü bağ (kart yazma yolunda 300'e küçülür)", { iadeOnce: true }, null, { skf2: 30000, cardTotal: 30000, cardPaid: 0, cardLeft: 30000, overdue: 30000, balance: 60000 }],
];

describe("KİLİT TUR 4b-2 — S-KLDK-2 / S-258-76 = A: kilitten sonraki iade kendi işinin kartından düşer", () => {
  for (const [name, options, lockAfter, want] of KLDK2) {
    it(name, { timeout: 180_000 }, async () => {
      const ctx = await boot({ now: "2027-01-15T09:00:00" });
      try {
        const ids = await kldk2(ctx.api, options);
        if (lockAfter !== null) await setLock(ctx.api, lockAfter);
        assert.equal(lockOf(ctx), lockAfter ?? "2026-12-31", "güncel kilit (veri tabanı)");
        assert.deepEqual(await kldk2Read(ctx, ids), want);
      } finally {
        await ctx.server.close();
      }
    });
  }
});

// ---------------------------------------------------------------- S-K3-1 (Mahsup Et, satış tarafı kilitli) ----------------------------------------------------------------
// d75 MH: MHF1 01.11 10.000 · Borç Yaz 05.12 10.000 (vade 31.03.2027) · MHF3 05.01 10.000 · MHA alış 06.01 10.000 · 07.01 Mahsup MHF1 ↔ MHA 10.000 · geriye tarihli bağsız 20.11 10.000 · kilit
// 31.12. Bugün 15.01.2027. Kilit anında MHF1 bağsız 20.11 ile kapanmış → kilitli taraf (MHF1) 0 alır; kilitsiz MHA tamamını alır (0); kesilen 10.000 bağsız tahsilat gibi en eski açık alacağa:
// MHF3 (vade 05.01; Borç Yaz vadesi 31.03) → MHF3 0, Borç Yaz 10.000 (gecikmemiş), gecikmiş 0, bakiye 10.000. İKİ giriş sayfası (satış ↔ alış) AYNI sayı.
// Ders 59 — hangi yanlış kod geçerdi: "kesilen kısım yazım sırasıyla Borç Yaz'a" → MHF3 10.000 açık, gecikmiş 10.000 (kırmızı — vadeleri 05.01 ↔ 31.03 ayrı seçildi); "kesilen kısım iki
// belgeden kırpılır" (taban) → MHA 10.000 açık (kırmızı); "kural yalnız mahsubun girildiği faturada" (taban) → alış sayfasından girilince MHF3 10.000, gecikmiş 10.000 (kırmızı).
async function k31(api, side) {
  const ids = {};
  ids.MH = (await must("cari", api.post("/api/workspace/accounts", { name: "Mahir Mahsup", type: "customer", registeredOn: "2026-10-01" }))).id;
  ids.MHF1 = (await must("MHF1", api.post("/api/workspace/invoices", { kind: "sale", accountId: ids.MH, issueDate: "2026-11-01", lines: [L("Hizmet", 10000)], payment: pay, force: true }))).id;
  await must("Borç Yaz", api.post(`/api/workspace/accounts/${ids.MH}/entries`, { kind: "debt", amount: "10000", date: "2026-12-05", dueDate: "2027-03-31", similarOk: true, note: "mb" }));
  ids.MHF3 = (await must("MHF3", api.post("/api/workspace/invoices", { kind: "sale", accountId: ids.MH, issueDate: "2027-01-05", lines: [L("Hizmet", 10000)], payment: pay, force: true }))).id;
  ids.MHA = (await must("MHA", api.post("/api/workspace/invoices", { kind: "purchase", accountId: ids.MH, number: "KZ-A1", issueDate: "2027-01-06", lines: [L("Gider", 10000)], payment: pay, force: true }))).id;
  const [from, to] = side === "alış" ? ["MHA", "MHF1"] : ["MHF1", "MHA"];
  ids.OFF = (await must("mahsup", api.post(`/api/workspace/invoices/${ids[from]}/offsets`, { counterType: "invoice", counterId: ids[to], amount: "10000", date: "2027-01-07", note: "mhm" }))).offsetId;
  await must("bağsız", api.post(`/api/workspace/accounts/${ids.MH}/entries`, { kind: "in", amount: "10000", date: "2026-11-20", method: "cash", cashForce: true, similarOk: true, note: "mhp" }));
  await setLock(api, "2026-12-31");
  return ids;
}
async function k31Read(ctx, ids) {
  const totals = await accountOf(ctx.api, ids.MH);
  return { mhf1: await invOpen(ctx.api, ids.MHF1), mhf3: await invOpen(ctx.api, ids.MHF3), mha: await invOpen(ctx.api, ids.MHA), overdue: kurus(totals.overdueDebt), balance: kurus(totals.balance), takvim: await duesOf(ctx.api, "Mahir Mahsup") };
}

// ---------------------------------------------------------------- S-KS35-6 (Mahsup Et, alış tarafı kilitli) ----------------------------------------------------------------
// S1 05.12 400 (vade 20.12) · A1 alış 10.12 150 · kilit 31.12 · S2 10.01 300 (vade 30.01) · 17.01 Mahsup S2 ↔ A1 150. Bugün 01.02.2027.
// NET görünüm (takvim / zil / Vade Takip): kilit anında A1 S1'le netleşmiş (açığı 0) → A1 0 alır; S2 tamamını (150) alır; kesilen 150 bağsız ÖDEME gibi en eski açık ödenecek kaleme — yok →
// Verilen Avans 150 (17.01). Kilitli dönemdeki netleşme yerinde: S1 250 (400 − 150), S2 150. FATURA DURUMU'nda netleşme yok (karar (5)): A1 kilit anında açık 150 → mahsubun tamamı; S1 400,
// S2 150, A1 0 (bugünküyle AYNI). Gecikmiş 550 = S1 250 + S2 150 + avans 150 (c13 — KULLANICIYA SORULMALI 1; karar örneği 400). Bakiye 550.
// Ders 59 — hangi yanlış kod geçerdi: "kesilen kalem kilitli dönemdeki netleşmeyi geri alır" → takvim S1 400 (kırmızı); "netleşme kilit anındaki kapanışa sayılmaz" (taban) → S1 400
// (kırmızı); "kesilen kısım yok sayılır" → bakiye 550 ≠ kalemler (S1 250 + S2 150 = 400) — gecikmiş 400 (kırmızı).
// KISMİ (ikinci veri — ders 59; d75 sırası: mahsup yazıldıktan SONRA geriye tarihli bağsız ödeme, en son kilit): A1 alış 10.12 150 (vade 31.03.2027) · A0 alış 20.12 300 (vade 20.12) ·
// S2 10.01 300 · 17.01 Mahsup S2 ↔ A1 150 · sonra geriye tarihli BAĞSIZ ödeme 15.12 100 (o gün tek açık ödenecek A1 → A1'e) · kilit 31.12. Kilit anında A1 açığı 50 → A1 50 alır, S2 150 alır,
// kesilen 100 bağsız ödeme gibi VADESİ en eski açık ödenecek kaleme: A0 (vade 20.12; A1'in kalanı yok) → FATURA DURUMU A0 200, A1 0, S2 150; bakiye −50 (borçluyuz).
// Hangi yanlış kod geçerdi: "kilitli taraf hiç almaz (tam kesilme)" → A1 50 açık, A0 150 (kırmızı); "kilitsiz taraf da kilitli tarafın açığıyla sınırlı" (taban) → S2 250, A0 300 (kırmızı).
// A0'ın VADESİ A1'inkinden önce seçildi: tek ödenecek A1 olsaydı (ya da A1 vadece önde olsaydı) tam ↔ kısmi kesilme aynı sonucu verirdi (kesilen ödeme önce A1'in kalanını kapatır).
// Mahsup yazılırken A1 açık 150 (bağsız ödeme henüz yok) — yazım anı denetimi (S-KSEML-1) geçer; kilit anındaki açık ise 50.
async function ks356(api, side, { s1 = 400, a1Date = "2026-12-10" } = {}) {
  const ids = {};
  ids.C = (await must("cari", api.post("/api/workspace/accounts", { name: "Sevgi Alış Mahsup", type: "customer", registeredOn: "2026-10-01" }))).id;
  ids.S1 = (await must("S1", api.post("/api/workspace/invoices", { kind: "sale", accountId: ids.C, issueDate: "2026-12-05", lines: [L("Hizmet", s1)], payment: { ...pay, dueDate: "2026-12-20" }, dueDate: "2026-12-20", force: true }))).id;
  ids.A1 = (await must("A1", api.post("/api/workspace/invoices", { kind: "purchase", accountId: ids.C, number: "AL-1", issueDate: a1Date, lines: [L("Gider", 150)], payment: pay, force: true }))).id;
  await setLock(api, "2026-12-31");
  ids.S2 = (await must("S2", api.post("/api/workspace/invoices", { kind: "sale", accountId: ids.C, issueDate: "2027-01-10", lines: [L("Hizmet", 300)], payment: { ...pay, dueDate: "2027-01-30" }, dueDate: "2027-01-30", force: true }))).id;
  const [from, to] = side === "alış" ? ["A1", "S2"] : ["S2", "A1"];
  ids.OFF = (await must("mahsup", api.post(`/api/workspace/invoices/${ids[from]}/offsets`, { counterType: "invoice", counterId: ids[to], amount: "150", date: "2027-01-17", note: "mhm" }))).offsetId;
  ids.FROM = ids[from];
  return ids;
}
async function ks356Kismi(api, side) {
  const ids = {};
  ids.C = (await must("cari", api.post("/api/workspace/accounts", { name: "Sevgi Kısmi Mahsup", type: "customer", registeredOn: "2026-10-01" }))).id;
  ids.A1 = (await must("A1", api.post("/api/workspace/invoices", { kind: "purchase", accountId: ids.C, number: "AL-1", issueDate: "2026-12-10", lines: [L("Gider", 150)], payment: { ...pay, dueDate: "2027-03-31" }, dueDate: "2027-03-31", force: true }))).id;
  ids.A0 = (await must("A0", api.post("/api/workspace/invoices", { kind: "purchase", accountId: ids.C, number: "AL-0", issueDate: "2026-12-20", lines: [L("Gider", 300)], payment: { ...pay, dueDate: "2026-12-20" }, dueDate: "2026-12-20", force: true }))).id;
  ids.S2 = (await must("S2", api.post("/api/workspace/invoices", { kind: "sale", accountId: ids.C, issueDate: "2027-01-10", lines: [L("Hizmet", 300)], payment: { ...pay, dueDate: "2027-01-30" }, dueDate: "2027-01-30", force: true }))).id;
  const [from, to] = side === "alış" ? ["A1", "S2"] : ["S2", "A1"];
  ids.OFF = (await must("mahsup", api.post(`/api/workspace/invoices/${ids[from]}/offsets`, { counterType: "invoice", counterId: ids[to], amount: "150", date: "2027-01-17", note: "mhm" }))).offsetId;
  await must("geriye tarihli bağsız ödeme", api.post(`/api/workspace/accounts/${ids.C}/entries`, { kind: "out", amount: "100", date: "2026-12-15", method: "cash", cashForce: true, similarOk: true, note: "bağsız ödeme" }));
  await setLock(api, "2026-12-31");
  return ids;
}
const offsetRow = (ctx, id) => ({ ...ctx.store.get("SELECT CAST(ROUND(amount * 100) AS INTEGER) AS amount, date FROM invoice_offsets WHERE id = ?", id) });

// 2.5.8 ET-57 (S-258-14 = A): kesilen 150 mahsup günüyle (17.01) takvimde de kalem — kalemler toplamı = gecikmiş 550; önceden yalnız iki fatura (400).
const ks356Want = { s1: 40000, s2: 15000, a1: 0, overdue: 55000, balance: 55000, takvim: ["account 2027-01-17 15000", "invoice 2026-12-20 25000", "invoice 2027-01-30 15000"] };
for (const side of ["satış", "alış"]) {
  describe(`KİLİT TUR 4b-2 — Mahsup Et tek taraflı kilitli dönemde, ${side} faturasının sayfasından girildi (S-K3-1 = A, S-KS35-6 = A — iki giriş sayfası aynı)`, () => {
    it("S-K3-1 (satış tarafı kilitli): MHF3 0, MHA 0, gecikmiş 0, bakiye 10.000 — takvimde MH kalemi yok (Borç Yaz 31.03 ufkun dışında)", { timeout: 180_000 }, async () => {
      const ctx = await boot({ now: "2027-01-15T09:00:00" });
      try {
        const ids = await k31(ctx.api, side);
        assert.deepEqual(offsetRow(ctx, ids.OFF), { amount: 1_000_000, date: "2027-01-07" }, "mahsup veri tabanında");
        assert.deepEqual(await k31Read(ctx, ids), { mhf1: 0, mhf3: 0, mha: 0, overdue: 0, balance: 1_000_000, takvim: [] });
      } finally {
        await ctx.server.close();
      }
    });
    it("DEĞİŞMEZ — S-K3-1 verisinde kilit kaldırıldı: bugünkü sayılar (kilitsiz eşdeğer)", { timeout: 180_000 }, async () => {
      const ctx = await boot({ now: "2027-01-15T09:00:00" });
      try {
        const ids = await k31(ctx.api, side);
        await setLock(ctx.api, "");
        assert.deepEqual(await k31Read(ctx, ids), side === "alış"
          ? { mhf1: 0, mhf3: 1_000_000, mha: 0, overdue: 1_000_000, balance: 1_000_000, takvim: ["invoice 2027-01-05 1000000"] }
          : { mhf1: 0, mhf3: 1_000_000, mha: 0, overdue: 1_000_000, balance: 1_000_000, takvim: ["invoice 2027-01-05 1000000"] });
      } finally {
        await ctx.server.close();
      }
    });
    it("S-KS35-6 (alış tarafı kilitli, netleşmiş): takvim S1 250 / S2 150; fatura durumu S1 400 / S2 150 / A1 0; gecikmiş 550; bakiye 550", { timeout: 180_000 }, async () => {
      const ctx = await boot({ now: "2027-02-01T09:00:00" });
      try {
        const ids = await ks356(ctx.api, side);
        assert.deepEqual(offsetRow(ctx, ids.OFF), { amount: 15_000, date: "2027-01-17" }, "mahsup veri tabanında");
        const totals = await accountOf(ctx.api, ids.C);
        assert.deepEqual({ s1: await invOpen(ctx.api, ids.S1), s2: await invOpen(ctx.api, ids.S2), a1: await invOpen(ctx.api, ids.A1), overdue: kurus(totals.overdueDebt), balance: kurus(totals.balance), takvim: await duesOf(ctx.api, "Sevgi Alış Mahsup") }, ks356Want);
        assert.equal(totals.overdueSince, "2026-12-20", "en eski gecikmiş S1'in vadesi (netleşmeyle kalan 250)");
      } finally {
        await ctx.server.close();
      }
    });
    it("S-KS35-6 sınır (< ↔ ≤): A1 KİLİT GÜNÜNDE (31.12) — kilitli dönemde sayılır, sayılar aynı", { timeout: 180_000 }, async () => {
      const ctx = await boot({ now: "2027-02-01T09:00:00" });
      try {
        const ids = await ks356(ctx.api, side, { a1Date: "2026-12-31" });
        const totals = await accountOf(ctx.api, ids.C);
        assert.deepEqual({ s1: await invOpen(ctx.api, ids.S1), s2: await invOpen(ctx.api, ids.S2), a1: await invOpen(ctx.api, ids.A1), overdue: kurus(totals.overdueDebt), balance: kurus(totals.balance), takvim: await duesOf(ctx.api, "Sevgi Alış Mahsup") }, ks356Want);
      } finally {
        await ctx.server.close();
      }
    });
    it("S-KS35-6 KISMİ (ikinci veri): A1 kilit anında 50 açık → A1 50 alır, S2 150 alır, kesilen 100 A0'a: A0 200, A1 0, S2 150; bakiye −50", { timeout: 180_000 }, async () => {
      const ctx = await boot({ now: "2027-02-01T09:00:00" });
      try {
        const ids = await ks356Kismi(ctx.api, side);
        const totals = await accountOf(ctx.api, ids.C);
        assert.deepEqual({ a0: await invOpen(ctx.api, ids.A0), a1: await invOpen(ctx.api, ids.A1), s2: await invOpen(ctx.api, ids.S2), balance: kurus(totals.balance) }, { a0: 20_000, a1: 0, s2: 15_000, balance: -5_000 });
      } finally {
        await ctx.server.close();
      }
    });
    it("DEĞİŞMEZ — Mahsup Et silinince kesilen kalem de kalkar (girdiden türer): S1 400 / S2 300 / A1 150; takvim S1 250, S2 300; bakiye 550", { timeout: 180_000 }, async () => {
      const ctx = await boot({ now: "2027-02-01T09:00:00" });
      try {
        const ids = await ks356(ctx.api, side);
        await must("mahsup sil", ctx.api.del(`/api/workspace/invoices/${ids.FROM}/offsets/${ids.OFF}`));
        assert.equal(ctx.store.get("SELECT COUNT(*) AS n FROM invoice_offsets WHERE id = ?", ids.OFF).n, 0, "mahsup silindi (veri tabanı)");
        const totals = await accountOf(ctx.api, ids.C);
        assert.deepEqual({ s1: await invOpen(ctx.api, ids.S1), s2: await invOpen(ctx.api, ids.S2), a1: await invOpen(ctx.api, ids.A1), overdue: kurus(totals.overdueDebt), balance: kurus(totals.balance), takvim: await duesOf(ctx.api, "Sevgi Alış Mahsup") },
          { s1: 40_000, s2: 30_000, a1: 15_000, overdue: 55_000, balance: 55_000, takvim: ["invoice 2026-12-20 25000", "invoice 2027-01-30 30000"] });
      } finally {
        await ctx.server.close();
      }
    });
    it("DEĞİŞMEZ — S-KS35-6 verisinde kilit kaldırıldı (kilitsiz eşdeğer): bugünkü sayılar", { timeout: 180_000 }, async () => {
      const ctx = await boot({ now: "2027-02-01T09:00:00" });
      try {
        const ids = await ks356(ctx.api, side);
        await setLock(ctx.api, "");
        const totals = await accountOf(ctx.api, ids.C);
        assert.deepEqual({ s1: await invOpen(ctx.api, ids.S1), s2: await invOpen(ctx.api, ids.S2), a1: await invOpen(ctx.api, ids.A1), overdue: kurus(totals.overdueDebt), balance: kurus(totals.balance), takvim: await duesOf(ctx.api, "Sevgi Alış Mahsup") },
          { s1: 40_000, s2: 15_000, a1: 0, overdue: 55_000, balance: 55_000, takvim: ["invoice 2026-12-20 40000", "invoice 2027-01-30 15000"] });
      } finally {
        await ctx.server.close();
      }
    });
  });
}
