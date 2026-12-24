// 2.5.3 P1f — B1 (S-P1-FREN = A — KULLANICI 21.12.2026 08:58 UTC, AYNEN: "önerini uygula ANCAK düzeltmeleri ana oturumda sen yap, ajana verme"; iş listesi D BM-253-SORU-P1FREN:
// "WhatsApp / Ödeme Hatırlatma'nın eski anlam gecikmişi kartın görünen dağılımını kullanır; ekranlar AYNEN").
// Olay (dar kontrol dk-p1 B1): kart seçilmeden alınan tahsilat (bağsız para) kartın taksitini kart penceresinde öder (Tahsil Edilen); WhatsApp'ın eski anlam gecikmişi ise kartın
// KENDİ hesabından okunuyordu (bağsız parayı görmez) → tam iade sonrası bize ALACAKLI müşteriye "Vadesi geçen: 1 taksit, 300,00 TL" ve Ödeme Hatırlatma gidiyordu; iadesiz bağsız
// tahsilatta da ileti 3 taksit / 900 TL derken kart penceresi ve Gecikmiş Borç 2 taksit / 600 TL gösteriyordu.
// KÂHİN (ders 5 — programın çıktısı değil): (1) kullanıcının kararı (yukarıda AYNEN) — ileti, kart penceresinin gösterdiği dağılımı söyler; (2) 2.5.1 kararı 2B-S4 / S9 = A
// "Bakiyeden Netleşsin": "gecikmiş tutar carinin net borcunu aşmaz …; bize alacaklı kişiye hatırlatma gitmez"; (3) eski anlamın tanımı: "Vadesi geçen: N TAKSİT" — açık kartların
// vadesi geçmiş taksitleri; taksitlendirilmemiş kalan sayılmaz (Ç5-C 2.5.1'e: "Ödeme Hatırlatma eski gecikmiş anlamında kalır"). Sayılar elle: F 01.12 900 = 3 × 300
// (vadeler 01.02 / 01.03 / 01.04.2027), 10.12 kart seçilmeden 300; okuma 05.04.2027 (üç vade de geçmiş).
//   W2 (iade yok): kuyruk en eskiden — 300, 01.02'yi öder → vadesi geçmiş ödenmemiş 01.03 + 01.04 = 2 taksit, 600 TL (net borç 600'ü aşmaz); en eski gecikmiş vade 01.03.2027.
//   W1 (10.01 tam iade): bakiye 900 − 300 − 900 = −300 (bize alacaklı) → gecikmiş 0, ileti yok; kuyruğa önceden alınmış hatırlatma da gönderim anında elenir.
//   K2 (taksitsiz ayrı kart 800, kayıt 16.03.2027): kart penceresi Geciken 800 = taksitlendirilmemiş kalan; eski anlam (taksit) 0.
//   K3 (F 900 = 3 × 300, karttan 300, 05.04 Kartı Kapat — Borçta Kalsın): kart penceresi 01.03 + 01.04 = 600 gecikmiş gösterir (kalan carinin borcunda); eski anlam yalnız AÇIK kartlar → 0.
// BAŞ MİMAR KARARI (2.5.3 iş listesi D BM-253-P1F-B1; teslim notunda): Ödeme Hatırlatma'nın {{3}}'ü (en eski gecikmiş vade) ve ekstre iletisinin "Sıradaki taksit"i de AYNI
// görünen dağılımdan — tutar görünenden, tarih kartın kendi hesabından olsaydı ileti "01.02.2027'den beri 600 TL" diyerek ödenmiş taksiti gecikmiş gösterirdi.
// DERS 59 — hangi yanlış kod bu dosyayı geçerdi? (her biri en az bir denetimde kırmızı):
//   kartın kendi hesabı (eski kod): W2 3 / 900 / 01.02 ≠ 2 / 600 / 01.03; W1 1 / 300 ≠ 0 ve hatırlatma gider;
//   görünen Geciken'i taksitlendirilmemiş kalanla alan kod: K2 800 ≠ 0;
//   tutarı görünenden, adedi kendi hesabından alan kod: W2 { 3, 600 } ≠ { 2, 600 };
//   tutarı görünenden, sıradaki taksiti kendi hesabından alan kod: W2 {{3}} ve "Sıradaki taksit" 01.02 ≠ 01.03;
//   yalnız önizlemeyi / kişi listesini (çekirdek okuma) düzeltip gönderim anını (tam cari okuması) düzeltmeyen kod: W1'de kuyruktaki hatırlatma 300 TL ile gider, W2 {{3}} / {{4}} eski;
//   yalnız gönderim anını düzeltip önizlemeyi düzeltmeyen kod: W1 önizleme / kişi listesi 1 / 300.
//   kapatılmış (Kartı Kapat — Borçta Kalsın) kartın görünen gecikmişini sayan kod: K3 600 ≠ 0 (eski anlam: yalnız AÇIK kartlar; 2.5.2 ile aynı).
// Gerçek program + yerel sahte Meta (ders 30), elle işçi (ders 20), akan sahte saat (ders 13 / 14).
// 2.5.4 oh (kullanıcı kararı S-C5C-1 = B: hatırlatma cari kartının Gecikmiş Borç'unu okur) — bilerek güncellendi: metin "N taksit" → "N kalem"; K2 0 → 1 / 800 gider; K3 0 → 2 / 600 gider
// ("Sıradaki taksit" yalnız AÇIK kartlardan, aynen yok). W1 / W2 sayıları değişmedi (eski anlam ile Gecikmiş Borç bu iki durumda aynı). Yukarıdaki K2 / K3 = 0 satırları önceki sürümün anlamıdır.
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { OFFICE, URLS, startWa } from "./whatsapp-248-ortak.mjs";

const NOW = "2027-04-05T10:00:00+03:00";
const REMINDER = "destekofis_odeme_hatirlatma";
const unwrap = response => ({ ...response, data: response.data && typeof response.data === "object" && "ok" in response.data ? (response.data.ok ? response.data.data : response.data) : response.data });

describe("2.5.3 P1f B1 — WhatsApp / Ödeme Hatırlatma'nın gecikmişi kart penceresinin dağılımından (bağsız tahsilat, tam iade, taksitsiz kalan)", () => {
  let ctx;
  let api;
  before(async () => {
    ctx = await startWa({ now: { time: NOW, fixed: false } });
    api = {
      get: async url => unwrap(await ctx.api.get(url)),
      post: async (url, body) => unwrap(await ctx.api.post(url, body)),
      put: async (url, body) => unwrap(await ctx.api.put(url, body)),
    };
  });
  after(async () => ctx?.close());
  const must = async (label, promise) => {
    const res = await promise;
    assert.equal(res.status, 200, `${label}: ${res.status} ${JSON.stringify(res.data).slice(0, 300)}`);
    return res.data;
  };
  const customer = (name, phone) => must(`cari ${name}`, api.post("/api/workspace/accounts", { name, phone, type: "customer", registeredOn: "2026-09-01" }));
  // F 01.12 900 = 3 × 300 (01.02 / 01.03 / 01.04.2027) + 10.12 kart SEÇİLMEDEN 300.
  async function installmentSale(name, phone) {
    const acc = await customer(name, phone);
    const f = await must("satış faturası", api.post("/api/workspace/invoices", { kind: "sale", accountId: acc.id, issueDate: "2026-12-01", lines: [{ name: "Hizmet", qty: 3, unitPrice: 300, discountRate: 0, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "installments", installments: { count: 3, firstDue: "2027-02-01" } }, force: true, cashForce: true }));
    const planId = f.planId || f.plan?.id;
    assert.ok(planId, `faturanın taksit kartı yok: ${JSON.stringify(f).slice(0, 200)}`);
    await must("kart seçilmeden tahsilat", api.post(`/api/workspace/accounts/${acc.id}/entries`, { kind: "in", amount: "300", date: "2026-12-10", method: "cash", cashForce: true, similarOk: true }));
    return { id: acc.id, name, planId, invoice: f };
  }
  async function fullReturn(c) {
    const lineId = c.invoice.lines?.[0]?.id || (await must("fatura", api.get(`/api/workspace/invoices/${c.invoice.id}`))).lines[0].id;
    await must("tam iade", api.post("/api/workspace/invoices", { kind: "sale_return", accountId: c.id, originalId: c.invoice.id, issueDate: "2027-01-10", lines: [{ originLineId: lineId, qty: 3 }], payment: {}, force: true, cashForce: true }));
  }
  // Ekranlar (DEĞİŞMEZ): kart penceresi Geciken / geciken taksit, cari kartı Gecikmiş Borç ve bakiye.
  async function screens(c) {
    const kart = await must("kart penceresi", api.get(`/api/workspace/plans/${c.planId}`));
    const cari = await must("cari kartı", api.get(`/api/workspace/accounts/${c.id}`));
    return { kartGeciken: kart.totals.overdue, kartGecikenAdet: kart.totals.overdueCount, gecikmisBorc: cari.totals.overdueDebt, bakiye: cari.totals.balance };
  }
  // Elle gönderim (wa.me) kişi listesi: ekstre iletisinin metni + {Vadesi Geçen} (çekirdek okuma).
  async function manual(id) {
    const r = await must("WhatsApp kişi listesi", api.post("/api/workspace/whatsapp/targets", { ids: [id], kind: "statement", preset: "thisYear" }));
    const person = r.recipients.find(x => x.id === id);
    assert.ok(person, "kişi listede yok");
    return {
      overdue: person.overdue,
      next: person.next ? `${person.next.dueDate}:${person.next.remaining ?? person.next.amount}` : null,
      satirlar: String(person.statement || "").split(/\r?\n/).filter(line => /^(Vadesi geçen|Sıradaki taksit)/.test(line)),
    };
  }
  const reminderPreview = async id => (await must("Ödeme Hatırlatma önizlemesi", api.post(URLS.preview, { kind: "reminder", ids: [id] }))).people.find(p => p.id === id)?.skip;
  const sentTo = name => ctx.messages().filter(m => m.template === REMINDER && m.params?.[0] === name).map(m => m.params);

  it("W2 — iadesiz bağsız tahsilat: ileti 2 taksit / 600 TL, en eski gecikmiş vade 01.03.2027 (kart penceresi ve Gecikmiş Borç ile aynı); önizleme, kişi listesi ve gönderim anı", async () => {
    const c = await installmentSale("B1 W2 Bağsız Tahsilatlı", "0533 253 20 02");
    assert.deepEqual(await screens(c), { kartGeciken: 600, kartGecikenAdet: 2, gecikmisBorc: 600, bakiye: 600 }, "ekranlar (kâhin: 300 en eski taksiti öder)");
    assert.deepEqual(await manual(c.id), { overdue: { count: 2, amount: 600 }, next: "2027-03-01:300", satirlar: ["Vadesi geçen: 2 kalem, 600,00 TL", "Sıradaki taksit: 01.03.2027 · 300,00 TL"] }, "elle gönderim iletisi");
    const cari = await must("cari kartı", api.get(`/api/workspace/accounts/${c.id}`));
    assert.deepEqual([cari.totals.overdue, cari.totals.overdueCount, cari.totals.overdueInstallments], [600, 2, 900], "cari kartının eski anlam alanı görünen dağılımdan; kartların kendi hesabı overdueInstallments'ta aynen");
    assert.equal(await reminderPreview(c.id), "", "önizlemede gönderilecek");
    const batch = await api.post(URLS.batches, { kind: "reminder", ids: [c.id] });
    assert.equal(batch.status, 200, JSON.stringify(batch.data).slice(0, 300));
    await ctx.drain();
    assert.deepEqual(sentTo(c.name), [[c.name, OFFICE, "01.03.2027", "600,00 TL", "600,00 TL (Borçlu)"]], "Ödeme Hatırlatma {{3}} en eski gecikmiş vade, {{4}} gecikmiş, {{5}} bakiye");
  });

  it("W1 — tam iade sonrası bize alacaklı müşteri: gecikmiş 0, ekstre iletisinde 'Vadesi geçen' / 'Sıradaki taksit' yok, hatırlatma elenir; iadeden ÖNCE kuyruğa alınmış hatırlatma gönderim anında elenir", async () => {
    const c = await installmentSale("B1 W1 Alacaklı Müşteri", "0533 253 10 01");
    // İadeden önce: W2 ile aynı (2 taksit / 600) — hatırlatma kuyruğa alınır, işçi henüz çalışmaz.
    assert.equal(await reminderPreview(c.id), "", "iadeden önce hatırlatma gönderilebilir");
    const batch = await api.post(URLS.batches, { kind: "reminder", ids: [c.id] });
    assert.equal(batch.status, 200, JSON.stringify(batch.data).slice(0, 300));
    await fullReturn(c);
    assert.deepEqual(await screens(c), { kartGeciken: 0, kartGecikenAdet: 0, gecikmisBorc: 0, bakiye: -300 }, "ekranlar (kâhin: bakiye −300, borç yok)");
    assert.deepEqual(await manual(c.id), { overdue: { count: 0, amount: 0 }, next: null, satirlar: [] }, "elle gönderim iletisi alacaklı müşteriye gecikmiş söylemez");
    assert.equal(await reminderPreview(c.id), "Gecikmiş Borç Yok", "önizleme");
    const again = await api.post(URLS.batches, { kind: "reminder", ids: [c.id] });
    assert.equal(again.status, 400, `yeni hatırlatma açılmamalı: ${again.status} ${JSON.stringify(again.data).slice(0, 300)}`);
    // Gönderim anı (tam cari okuması): uygunluk her denemede güncel okunur (§7a 2) → kuyruktaki iş elenir, Meta'ya ileti gitmez.
    await ctx.drain();
    const jobs = await ctx.jobs(batch.data.batch.id);
    assert.deepEqual(jobs.map(job => job.reason), ["Gecikmiş Borç Yok"], `kuyruktaki iş: ${JSON.stringify(jobs.map(job => [job.state, job.reason, job.params]))}`);
    assert.deepEqual(sentTo(c.name), [], "alacaklı müşteriye Ödeme Hatırlatma gitti");
  });

  it("K2 — taksitsiz ayrı kart (taksitlendirilmemiş kalan 800 gecikmiş): kart penceresi Geciken 800; ileti 1 kalem / 800, hatırlatma gider (2.5.4 oh)", async () => {
    const acc = await customer("B1 K2 Taksitsiz Kart", "0533 253 30 03");
    const plan = await must("taksitsiz kart", api.post("/api/workspace/plans", { name: "B1 K2 Kart", accountId: acc.id, registeredOn: "2027-03-16", total: "800" }));
    const kart = await must("kart penceresi", api.get(`/api/workspace/plans/${plan.id}`));
    assert.deepEqual([kart.totals.overdue, kart.totals.overdueCount, kart.totals.overdueRest], [800, 0, 800], "kart penceresi (ön koşul): Geciken = taksitlendirilmemiş kalan");
    assert.deepEqual(await manual(acc.id), { overdue: { count: 1, amount: 800 }, next: null, satirlar: ["Vadesi geçen: 1 kalem, 800,00 TL"] }, "taksitlendirilmemiş kalan da Gecikmiş Borç");
    assert.equal(await reminderPreview(acc.id), "");
  });

  it("K3 — Kartı Kapat'la (Borçta Kalsın) kapanmış kart: kart penceresi gecikmişi aynen; ileti 2 kalem / 600 der, 'Sıradaki taksit' demez, hatırlatma gider (2.5.4 oh)", async () => {
    const acc = await customer("B1 K3 Kapalı Kart", "0533 253 40 04");
    const f = await must("satış faturası", api.post("/api/workspace/invoices", { kind: "sale", accountId: acc.id, issueDate: "2026-12-01", lines: [{ name: "Hizmet", qty: 3, unitPrice: 300, discountRate: 0, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "installments", installments: { count: 3, firstDue: "2027-02-01" } }, force: true, cashForce: true }));
    const planId = f.planId || f.plan?.id;
    await must("kart tahsilatı", api.post(`/api/workspace/plans/${planId}/entries`, { kind: "in", amount: "300", method: "cash", date: "2026-12-10", cashForce: true }));
    await must("Kartı Kapat", api.put(`/api/workspace/plans/${planId}`, { status: "closed", closeRemaining: 600 }));
    const kart = await must("kart penceresi", api.get(`/api/workspace/plans/${planId}`));
    assert.deepEqual([kart.status ?? kart.plan?.status, kart.totals.overdue], ["closed", 600], "kart penceresi (ön koşul): kapalı kartın kalanı gecikmiş görünür (Borçta Kalsın)");
    assert.deepEqual(await manual(acc.id), { overdue: { count: 2, amount: 600 }, next: null, satirlar: ["Vadesi geçen: 2 kalem, 600,00 TL"] }, "Borçta Kalsın: kalan carinin gecikmiş borcu");
    assert.equal(await reminderPreview(acc.id), "");
  });
});
