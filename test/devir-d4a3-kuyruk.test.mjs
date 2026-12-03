// 2.5.2 D4a TUR 3 — TEK BORÇ SIRASI ÖN GEÇİŞİ (docs/devir/2.5.2-DEVAM/d4a3-tasarim.md §0 / §1 / §2 / §7). Kâhin: aynı senaryo DEVİRSİZ ayrı sunucuda (programın kendi sayıları;
// ders 5 — beklenen değer devirli kodun kendisinden türetilmez). Devirli dosya programın KENDİ yıl sonu devriyle (ön izleme → kuru koşu → TAKASLI devir → yeniden açılış; ölçüm şartı
// ATLANMAZ — takasın geçmesi de sınanır). Karşılaştırma ada göre (iki dosyada kimlikler ayrı): Cari Listesi (bakiye, Taksitten Kalan, gecikmiş, geciken taksit), cari kartı özeti,
// taksit kartlarının taksit taksit durumu, Grup Özeti, Geciken Taksitler raporu, Vade Takip (takvim) kalemleri, yeni yıl faturalarının durumu.
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { boot, must } from "./banka-210-ortak.mjs";
import { applyDry, K, NOW } from "./fixtures/devir-d4b1-ortak.mjs";
import { restart, takas } from "./fixtures/devir-d4b2-ortak.mjs";
// Ad alanıyla (eski kodda işlev yoktur → yalnız saf işlev testi düşer, öbür testler sayılarıyla koşar — eski kod kırmızısının nedeni okunur).
const queue = await import("../server/lib/obligation-queue.mjs");
const withDevir = input => queue.withDevir(input);
import { __devirUygulamaTest } from "../server/routes/devir.mjs";

const JAN = "from=2027-01-01&to=2027-01-31";
const pay = { cash: [], cheques: [], endorse: [], rest: "open" };
const line = (price, qty = 1) => [{ name: "Hizmet", qty, unitPrice: price, discountRate: 0, vatRate: 0 }];

/** Ada göre ekran / rapor sayıları (kimliksiz). */
async function snapshot(side) {
  const api = side.api;
  const list = await must("Cari Listesi", api.get("/api/workspace/accounts?status=all&limit=5000"));
  const names = new Map(list.accounts.map(a => [a.id, a.name]));
  const cari = {};
  const kart = {};
  for (const a of list.accounts) {
    const detail = await must("cari kartı", api.get(`/api/workspace/accounts/${a.id}`));
    const t = detail.totals || {};
    cari[a.name] = { bakiye: a.balance, taksittenKalan: a.planRemaining, gecikmis: a.overdue, gecikmisAdet: a.overdueCount, gecikenTaksit: a.planOverdueCount, kartBakiye: t.balance, kartGecikmis: t.overdueDebt, kartGecikmisAdet: t.overdueDebtCount, gecikmeBasi: t.overdueSince };
    for (const plan of detail.plans || []) {
      const view = await must("taksit kartı", api.get(`/api/workspace/plans/${plan.id}`));
      kart[`${a.name} · ${view.name}`] = { durum: view.status, odenen: view.totals.paid, kalan: view.totals.remaining, gecikmis: view.totals.overdue, taksitler: view.items.map(item => [item.dueDate, item.amount, item.paid, item.remaining, item.state]) };
    }
  }
  const gs = await must("Grup Özeti", api.get(`/api/workspace/accounts/group-summary?period=range&${JAN}&status=all`));
  const gt = await must("Geciken Taksitler", api.get("/api/workspace/report-center/geciken-taksitler"));
  const dues = await must("Vade Takip", api.get("/api/workspace/dues"));
  const takvim = (dues.items || [])
    .filter(item => ["plan", "invoice", "account"].includes(item.source))
    .map(item => `${item.person}|${item.dueDate ?? item.date}|${item.amount ?? item.remaining}|${item.state ?? ""}`)
    .sort();
  return { cari, kart, grupOzeti: gs.totals && { bakiye: gs.totals.balance, taksittenKalan: gs.totals.planRemaining, gecikmis: gs.totals.overdue, gecikenTaksit: gs.totals.lateInstallments }, gecikenTaksit: { satir: gt.rows?.length, ozet: gt.summary }, takvim, names };
}

/**
 * Aynı kurulumu iki sunucuda yapar; birinde programın takaslı devri. Dönüş: { devirsiz, devirli, dry, ids }. skipGate: ölçüm şartı test kancasıyla atlanır (YALNIZ takas şartının bilinen,
 * bu turun sınırı dışındaki kırmızısı olan senaryoda — kırmızı ayrıca sınanır). Hata olursa açılan sunucular kapatılır (asılı kalmasın).
 */
async function pair(build, { skipGate = false } = {}) {
  const opened = [];
  try {
    const devirsiz = await boot({ now: NOW });
    opened.push(devirsiz);
    const ids = await build(devirsiz);
    const kaynak = await boot({ now: NOW });
    opened.push(kaynak);
    const kaynakIds = await build(kaynak);
    const dry = await applyDry(kaynak.api, { option: "borc-alacak" });
    let done;
    __devirUygulamaTest.olcumSartAtla = skipGate;
    try {
      done = await takas(kaynak.api);
    } finally {
      __devirUygulamaTest.olcumSartAtla = false;
    }
    assert.equal(done.job.state, "done", `takas: ${JSON.stringify(done.job.error || done.job.sonuc?.degismezler?.filter(row => !row.ok) || {}).slice(0, 1500)}`);
    const devirli = await restart(kaynak);
    return { devirsiz, devirli, dry, ids, kaynakIds };
  } catch (error) {
    for (const side of opened) await side.server.close().catch(() => {});
    throw error;
  }
}
const close = async ctx => {
  await ctx?.devirsiz?.server.close();
  await ctx?.devirli?.server.close();
};
function same(a, b, label) {
  for (const key of ["cari", "kart", "grupOzeti", "gecikenTaksit", "takvim"]) assert.deepEqual(b[key], a[key], `${label}: ${key} — devirli = devirsiz`);
}

describe("D4a TUR 3 — ön geçiş saf işlevi: devir izi olmayan girdi AYNEN döner (devirsiz dosyada kuyruk değişmez)", () => {
  it("devir izi yok → aynı nesne; netleşme + kart → net pay toplamı korur", () => {
    const plain = { lines: [{ id: "e1", origin: "account", kind: "debt", debit: 100, credit: 0, date: "2026-05-01" }], offsets: [] };
    assert.equal(withDevir(plain), plain, "aynı nesne (kopya yok)");
    const schedules = new Map([["p1", [{ id: "i1", seq: 1, dueDate: "2026-12-01", amount: 400 }, { id: "i2", seq: 2, dueDate: "2027-01-01", amount: 400 }, { id: "i3", seq: 3, dueDate: "2027-02-01", amount: 400 }]]]);
    const input = {
      schedules,
      offsets: [{ id: "o1", invoiceId: "devir-2026-kalem-inv:f1", counterType: "invoice", counterId: "devir-2026-kalem-inv:f2", amount: 50 }, { id: "o2", invoiceId: "f3", counterType: "invoice", counterId: "devir-2026-kalem-inv:f2", amount: 50 }],
      lines: [
        { id: "devir-2026-cari-a-borc-toplami", origin: "account", kind: "debt", debit: 1700, credit: 0, date: "2027-01-01" },
        { id: "devir-2026-cari-a-alacak-toplami", origin: "account", kind: "credit", debit: 0, credit: 400, date: "2027-01-01" },
        { id: "devir-2026-kalem-inv:f1", origin: "account", kind: "debt", debit: 300, credit: 0, date: "2027-01-01" },
        { id: "plan:p1", origin: "plan", kind: "plan", planId: "p1", debit: 0, credit: 0, date: "2026-11-01", devirCard: true, devirTotal: 1200, devirPaid: 400, devirDate: "2027-01-01", devirClosed: false },
        { id: "plan-entry:devir-2026-kart-p1", origin: "plan", kind: "plan-in", planId: "p1", debit: 0, credit: 0, date: "2027-01-01", devirOpening: true, devirAmount: 400 },
      ],
    };
    const out = withDevir(input);
    const byId = new Map(out.lines.map(row => [row.id, row]));
    assert.deepEqual([byId.get("devir-2026-cari-a-borc-toplami").debit, byId.get("devir-2026-cari-a-alacak-toplami").credit], [500, 0], "net 1.300 − kartın tuttuğu 800 = 500 (tek satır)");
    assert.deepEqual([byId.get("plan:p1").debit, byId.get("plan-entry:devir-2026-kart-p1").credit], [1200, 400], "kart borcu = tutar, açılış = tutar − tutulan");
    assert.equal(byId.get("devir-2026-kalem-inv:f1").devirKey, "inv:devir-2026-kalem-inv:f1", "BM-T2-1 (b): fatura kalemi bağ hedefi");
    assert.deepEqual(out.offsets.map(row => row.id), ["o2"], "BM-T4-1: iki tarafı ≤K belge olan mahsup düşer");
    const sum = rows => rows.reduce((total, row) => total + Math.round(row.debit * 100) - Math.round(row.credit * 100), 0);
    assert.equal(sum(out.lines), sum(input.lines), "bakiye: kart satırı (+1.200) ve açılışı (−400) kuyruğa girer, net 800 azalır → toplam değişmez");
  });
});

describe("D4a TUR 3 — İş 0 / §15.1 / §15.2: kartlı cariler, gruplar (Cari Listesi, Grup Özeti, Geciken Taksit, taksitler, takvim) devirli = devirsiz", () => {
  let ctx;
  before(async () => {
    ctx = await pair(async side => {
      const api = side.api;
      await api.post("/api/workspace/bank/setup/dismiss", {});
      const group = async (name, parentId = "") => (await must(`grup ${name}`, api.post("/api/workspace/plans/groups", { name, ...(parentId ? { parentId } : {}) }))).id;
      const G = { A: await group("A Grubu") };
      G.A1 = await group("1. Sınıf", G.A);
      G.B = await group("B Grubu");
      const cari = (name, extra) => must(`cari ${name}`, api.post("/api/workspace/accounts", { name, type: "customer", ...extra }));
      const accs = { a: await cari("Aslı A1", { groupId: G.A, subgroupId: G.A1 }), a2: await cari("Ali A Altsız", { groupId: G.A }), b: await cari("Bora B", { groupId: G.B }), n: await cari("Nur Grupsuz", {}) };
      const plans = {};
      for (const [k, acc] of Object.entries(accs)) {
        plans[k] = await must(`kart ${k}`, api.post("/api/workspace/plans", { accountId: acc.id, name: acc.name, total: "1.200", mode: "auto", count: 3, firstDue: "2026-12-01", registeredOn: "2026-11-01" }));
        await must(`Aralık tahsilat ${k}`, api.post(`/api/workspace/plans/${plans[k].id}/entries`, { kind: "in", amount: "400", date: "2026-12-10", method: "cash", cashForce: true }));
      }
      for (const [k, amt] of Object.entries({ a: "111", a2: "222", b: "333", n: "44" })) await must(`Ocak tahsilat ${k}`, api.post(`/api/workspace/plans/${plans[k].id}/entries`, { kind: "in", amount: amt, date: "2027-01-03", method: "cash", cashForce: true, similarOk: true }));
      await must("Borç Yaz", api.post(`/api/workspace/accounts/${accs.a.id}/entries`, { kind: "debt", amount: "500", date: "2026-11-15", note: "Kasım" }));
      return { accs, plans };
    });
  });
  after(() => close(ctx));

  it("kuru koşunun BÜTÜN değişmezleri yeşil ('bekleyen' sınıfı dahil) ve takas geçti", () => {
    const red = (ctx.dry.job?.sonuc?.degismezler || []).filter(row => !row.ok).map(row => [row.kod, JSON.stringify(row.ayrinti || {}).slice(0, 400)]);
    assert.deepEqual(red, []);
  });

  it("sayılar (İş 0 tablosu, d4a3-tasarim §0): devirsiz 2.990 / 2.490 / 1.390 / 4 — devirli AYNI", async () => {
    const a = await snapshot(ctx.devirsiz);
    const b = await snapshot(ctx.devirli);
    assert.deepEqual(a.grupOzeti, { bakiye: 2990, taksittenKalan: 2490, gecikmis: 1390, gecikenTaksit: 4 }, "kâhin (devirsiz) tasarım §0'daki sayılar");
    assert.deepEqual(a.gecikenTaksit.satir, 4);
    same(a, b, "grup");
  });
});

describe("D4a TUR 3 — §7 B2–B6 + B9: sıra, bağsız tahsilat kartı kapatmış, alacaklı cari, K'de kapanmış kart, aynı vadeli iki kalem, aynı caride iki kart", () => {
  let ctx;
  before(async () => {
    ctx = await pair(async side => {
      const api = side.api;
      const clock = side.server.clock;
      await api.post("/api/workspace/bank/setup/dismiss", {});
      clock.set("2026-12-20T10:00:00+03:00");
      const cari = name => must(`cari ${name}`, api.post("/api/workspace/accounts", { name, type: "customer" }));
      const entry = (label, id, body) => must(label, api.post(`/api/workspace/accounts/${id}/entries`, { cashForce: true, similarOk: true, ...body }));
      const card = (id, name, firstDue, registeredOn = "2026-09-01", total = "1.200") => must(`kart ${name}`, api.post("/api/workspace/plans", { accountId: id, name, total, mode: "auto", count: 3, firstDue, registeredOn }));
      const ids = {};
      // B2: tahsilat ÖNCE (Ekim, karttan önce), kart SONRA.
      ids.s = (await cari("Sıra Tahsilat Önce")).id;
      await entry("B2 tahsilat", ids.s, { kind: "in", amount: "300", date: "2026-09-15", note: "Önce", method: "cash" });
      await card(ids.s, "Sıra Kartı", "2026-11-01", "2026-10-01");
      // B3: bağsız cari tahsilatı kartın taksitlerini kapatmış (net < Σ kalan).
      ids.g = (await cari("Bağsız Tahsilatlı")).id;
      await card(ids.g, "Bağsız Kartı", "2026-10-01");
      await entry("B3 bağsız", ids.g, { kind: "in", amount: "500", date: "2026-12-15", note: "Bağsız", method: "cash" });
      // B4: alacaklı cari (net < 0) + açık kart.
      ids.c = (await cari("Alacaklı Cari")).id;
      await card(ids.c, "Alacaklı Kartı", "2026-12-01");
      await entry("B4 fazla tahsilat", ids.c, { kind: "in", amount: "2000", date: "2026-12-16", note: "Fazla", method: "cash" });
      // B5: K'de kapanmış kart (Borçta Kalsın) + kartsız Borç Yaz.
      ids.k = (await cari("Kapalı Kartlı")).id;
      const closed = await card(ids.k, "Kapanan Kart", "2026-10-01");
      await must("B5 kart tahsilatı", api.post(`/api/workspace/plans/${closed.id}/entries`, { kind: "in", amount: "500", date: "2026-11-10", method: "cash", cashForce: true }));
      await must("B5 kartı kapat", api.put(`/api/workspace/plans/${closed.id}`, { status: "closed", closeRemaining: 700 }));
      await entry("B5 Borç Yaz", ids.k, { kind: "debt", amount: "250", date: "2026-12-01", note: "Aralık" });
      // B6: aynı vadeli iki Borç Yaz (aynı gün, ayrı tutar) — yazım sırası.
      ids.v = (await cari("Aynı Vade")).id;
      await entry("B6 bir", ids.v, { kind: "debt", amount: "120", date: "2026-12-05", note: "Bir", dueDate: "2026-12-10" });
      await entry("B6 iki", ids.v, { kind: "debt", amount: "80", date: "2026-12-05", note: "İki", dueDate: "2026-12-10" });
      // B9 (mutasyon M04'ün dişi): AYNI caride iki kart + bağsız tahsilat (net < Σ kalan) — K kalanını hangi kartın tuttuğu (en geç vadeden geriye): devirsiz dosyada bağsız tahsilat
      // önce ESKİ kartı kapatır; devirli dosyada da eski kartın küçük kalanı, yeni kartın tamamı açık kalmalı.
      ids.m = (await cari("İki Kartlı")).id;
      await card(ids.m, "Eski Kart", "2026-10-01");
      await card(ids.m, "Yeni Kart", "2026-12-01", "2026-11-15");
      await entry("B9 bağsız", ids.m, { kind: "in", amount: "1000", date: "2026-12-15", note: "Bağsız", method: "cash" });
      clock.set(NOW.time);
      // Ocak: kart tahsilatları ve bağsız tahsilatlar.
      await entry("B3 Ocak", ids.g, { kind: "in", amount: "150", date: "2027-01-02", note: "Ocak", method: "cash" });
      await entry("B6 Ocak", ids.v, { kind: "in", amount: "130", date: "2027-01-02", note: "Ocak", method: "cash" });
      await entry("B5 Ocak", ids.k, { kind: "in", amount: "100", date: "2027-01-03", note: "Ocak", method: "cash" });
      await entry("B9 Ocak", ids.m, { kind: "in", amount: "100", date: "2027-01-04", note: "Ocak", method: "cash" });
      return ids;
    });
  });
  after(() => close(ctx));

  it("kuru koşunun BÜTÜN değişmezleri yeşil ve takas geçti", () => {
    const red = (ctx.dry.job?.sonuc?.degismezler || []).filter(row => !row.ok).map(row => [row.kod, JSON.stringify(row.ayrinti || {}).slice(0, 400)]);
    assert.deepEqual(red, []);
  });

  it("devirli = devirsiz (her cari, her kart, takvim)", async () => {
    same(await snapshot(ctx.devirsiz), await snapshot(ctx.devirli), "B2–B6");
  });
});

describe("D4a TUR 3 — §7 B7 / B8: Ocak'ta eski faturaya Kapatılacak Fatura, kapanmış faturaya bağ, iki tarafı ≤K mahsup, yeni yıl faturasıyla mahsup (BM-T2-1 = (b), BM-T4-1)", () => {
  let ctx;
  before(async () => {
    ctx = await pair(async side => {
      const api = side.api;
      const clock = side.server.clock;
      await api.post("/api/workspace/bank/setup/dismiss", {});
      clock.set("2026-12-20T10:00:00+03:00");
      const ids = {};
      for (const [key, name, type] of [["a1", "Bağ Bir", "customer"], ["a2", "Bağ İki", "customer"], ["b1", "Mahsup Bir", "other"], ["b2", "Mahsup İki", "other"]]) ids[key] = (await must(key, api.post("/api/workspace/accounts", { name, type }))).id;
      const sale = async (label, account, issueDate, price, dueDate) => (await must(label, api.post("/api/workspace/invoices", { kind: "sale", accountId: account, issueDate, lines: line(price), payment: dueDate ? { ...pay, dueDate } : pay, force: true }))).id;
      const purchase = async (label, account, number, issueDate, price) => (await must(label, api.post("/api/workspace/invoices", { kind: "purchase", accountId: account, number, issueDate, lines: line(price), payment: pay, force: true }))).id;
      const entry = (label, account, body) => must(label, api.post(`/api/workspace/accounts/${account}/entries`, { similarOk: true, cashForce: true, ...body }));
      ids.f1 = await sale("F1", ids.a1, "2026-11-01", 1000, "2026-12-01");
      ids.f2 = await sale("F2", ids.a2, "2026-11-05", 500, "2026-11-10");
      ids.f2b = await sale("F2b", ids.a2, "2026-11-06", 300, "2026-12-15");
      await entry("A2 bağsız", ids.a2, { kind: "in", amount: "500", date: "2026-11-20", note: "Bağsız", method: "cash" });
      ids.fb1 = await sale("FB1", ids.b1, "2026-12-01", 700, "2026-12-20");
      ids.fb2 = await purchase("FB2", ids.b1, "AL-B2", "2026-12-02", 200);
      ids.fb5 = await sale("FB5", ids.b2, "2026-12-02", 400, "2026-12-20");
      ids.fb4 = await purchase("FB4", ids.b2, "AL-B4", "2026-12-03", 150);
      clock.set(NOW.time);
      await entry("A1 Ocak bağlı", ids.a1, { kind: "in", amount: "400", date: "2027-01-02", note: "Ocak", method: "cash", invoiceId: ids.f1 });
      await entry("A2 Ocak bağlı (kapanmış faturaya)", ids.a2, { kind: "in", amount: "500", date: "2027-01-03", note: "Ocak", method: "cash", invoiceId: ids.f2 });
      await must("B1 mahsup ≤K belgeler", api.post(`/api/workspace/invoices/${ids.fb1}/offsets`, { counterType: "invoice", counterId: ids.fb2, amount: "200", date: "2027-01-03" }));
      ids.fb3 = await sale("FB3", ids.b2, "2027-01-03", 300, "2027-01-30");
      await must("B2 mahsup karşı ≤K", api.post(`/api/workspace/invoices/${ids.fb3}/offsets`, { counterType: "invoice", counterId: ids.fb4, amount: "150", date: "2027-01-04" }));
      return ids;
    }, { skipGate: true });
  });
  after(() => close(ctx));

  // BİLİNEN (sınır dışı — d4a3 rapor 'BAŞ MİMAR KARARI GEREKİYOR'): yeni yılın Mutabakat'ındaki 'Fatura kapama bağı ve mahsup fişleri' denetimi (lib/integrity.mjs) bağ / mahsup hedefinin
  // FATURA olmasını bekler; devrin yönlendirdiği bağ (devir kalemi — BM-T2-1 = (b)) ve iki tarafı ≤K belge olan mahsup ('' / devir kalemi) kırmızı → takas şartı bu şirkette durur.
  it("kuru koşunun tek kırmızısı mutabakat-yeni-yil › invoice:offset (bağ 1 + mahsup 2 — sınır dışı, BİLİNEN); öbür bütün değişmezler yeşil", () => {
    const red = (ctx.dry.job?.sonuc?.degismezler || []).filter(row => !row.ok);
    assert.deepEqual(red.map(row => row.kod), ["mutabakat-yeni-yil"]);
    const inner = red[0].ayrinti?.kirmizi || [];
    assert.deepEqual(inner.map(row => [row.kod, row.adet]), [["invoice:offset", 3]]);
    assert.deepEqual(inner[0].ornek.map(text => text.split(" ")[0]).sort(), ["bağ", "mahsup", "mahsup"]);
  });

  it("devirli = devirsiz (cariler, takvim) ve yeni yıl faturası FB3'ün durumu / kalanı aynı", async () => {
    same(await snapshot(ctx.devirsiz), await snapshot(ctx.devirli), "B7 / B8");
    const fb3 = [];
    for (const [side, ids] of [[ctx.devirsiz, ctx.ids], [ctx.devirli, ctx.kaynakIds]]) {
      const view = await must("FB3", side.api.get(`/api/workspace/invoices/${ids.fb3}`));
      fb3.push([view.payState ?? view.state ?? view.status, view.remaining ?? view.totals?.remaining ?? view.open]);
    }
    assert.deepEqual(fb3[1], fb3[0], "FB3 (yeni yıl faturası; ≤K FB4 ile mahsup) durumu ve kalanı");
  });
});
