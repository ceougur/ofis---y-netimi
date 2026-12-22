// 2.5.2 KİLİT TUR 4b-3 — BM 2: kilitten SONRA yazılan, kilitli dönemdeki taksitli faturaya BAĞLI iade faturanın KENDİ kartını küçültmez (yazma yolu). Kararlar (AYNEN, görev metni):
//   S-KS35-2 = A (KULLANICI 03.12.2026 14:12 UTC, AYNEN: "ÖNERİLERİNİ UYGULA"): "kilitten sonra yazılan bağlı iade kilitli dönemdeki taksitli faturanın KENDİ kartını da küçültmez; iade L
//     itibarıyla açık kısmı en eski taksitten kapatır — ÖRNEK kart 900, taksit 3 300 açık vade 01.04, bakiye 300".
//   S-K4B2-3 = A (KULLANICI 05.12.2026 03:35 UTC, AYNEN: "önerini uygula"): 2.5.1'in kilitten sonra yazdığı iadede küçülttüğü kart OLDUĞU GİBİ kalır — kural YALNIZ 2.5.2'de yazılan iadeye
//     (bu dosyanın son bloğu: 2.5.1'in GERÇEK koduyla yazılmış iade — etiket v2.5.1, test/guvenilirlik/surumler.mjs bootVersion).
// Veri: F 01.12.2026 900 (3 × 300), kendi kartı 3 × 300 (01.02 / 01.03 / 01.04.2027) · 10.12 kart tahsilatı 300 · kilit 31.12 · 10.01.2027 F'ye bağlı iade 300. Bugün 15.01.2027 (sahte, sabit).
// Kâhin: kararın örnek metni (kart 900, taksit 3 300 açık vade 01.04, bakiye 300) + tasarım notu (docs/devir/2.5.2-DEVAM/kilit4b3-tasarim.md §2, §3 — koddan ÖNCE). "DEĞİŞMEZ" satırların
// beklenen sayısı tabanın (t252-k4b3-taban) GERÇEK kodundan (fark testi — kararlar o sınıfı değiştirmez).
// Ders 59 — hangi yanlış kod bu testi geçerdi?
//   "yalnız iade kaydında kartı küçültme" → kart tahsilatı DÜZENLENİNCE (syncOwnCard) kart 600'e iner (kırmızı: 'tahsilat düzenlemesi');
//   "iade kartın SON taksitini öder" → taksit 3 ödenmiş, taksit 2 açık (kırmızı: açık taksitin vadesi 01.04 değil 01.03);
//   "kilit duyarlılığı yok — her iade kartı korur" → 'kilitten ÖNCE iade' satırında kart 900 (kırmızı; doğrusu bugünkü 600);
//   "işaret yok sayılır (2.5.1 iadesi de korunur)" → son blokta tahsilat düzenlemesinden sonra kart 900'e BÜYÜR (kırmızı; doğrusu 600 kalır);
//   "Düzenle'de kural atlanır" → 'iade Düzenle' satırında kart küçülür (kırmızı); "iadenin gününde < ↔ ≤ (kilit günü)" → 'iade KİLİT GÜNÜNDE' satırında kart 900 (kırmızı; kilitli dönemdeki iade bugünkü gibi);
//   "faturanın gününde ≤ yerine <" (kilit GÜNÜNDEKİ fatura kural dışı) → 'fatura KİLİT GÜNÜNDE' satırında kart 600 (kırmızı; doğrusu 900 — fatura ≤ L).
// Lisans servisi yok (ders 30). Sayılar API yanıtından ve veri tabanından (ders 3).
import assert from "node:assert/strict";
import { cpSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import path from "node:path";
import { tmpdir } from "node:os";
import { describe, it } from "node:test";
import { boot, must } from "./banka-210-ortak.mjs";
import { CURRENT, bootVersion, tagsAvailable } from "./guvenilirlik/surumler.mjs";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const NOW = { time: "2027-01-15T10:00:00+03:00", fixed: true };
const ESKI = "v2.5.1";
const ESKI_VAR = tagsAvailable([ESKI]);
const kurus = value => Math.round((Number(value) || 0) * 100);
const pay = { cash: [], cheques: [], endorse: [], rest: "open" };
const okOf = async (label, promise) => {
  const res = await promise;
  assert.ok(res.status >= 200 && res.status < 300, `${label}: ${res.status} ${JSON.stringify(res.data).slice(0, 400)}`);
  return res.data;
};

// Veriyi kurar (api: { get, post, put } — banka-210-ortak ya da surumler.mjs apiOf). iadeDate: iadenin günü; lockFirst: kilit iadeden ÖNCE konur; fDate / tDate: faturanın ve kart tahsilatının günü.
async function kur(api, { iadeDate = "2027-01-10", lockFirst = true, fDate = "2026-12-01", tDate = "2026-12-10" } = {}) {
  const ids = {};
  ids.C = (await okOf("cari", api.post("/api/workspace/accounts", { name: "Kart İade Kilit", type: "customer", registeredOn: "2026-10-01" }))).id;
  const f = await okOf("taksitli fatura", api.post("/api/workspace/invoices", {
    kind: "sale", accountId: ids.C, issueDate: fDate, lines: [{ name: "Hizmet", qty: 3, unitPrice: 300, discountRate: 0, vatRate: 0 }],
    payment: { ...pay, rest: "installments", installments: { count: 3, firstDue: "2027-02-01" } }, force: true, cashForce: true,
  }));
  ids.F = f.id;
  ids.P = f.planId || f.plan?.id;
  assert.ok(ids.P, "faturanın kendi kartı açıldı");
  ids.line = f.lines?.[0]?.id || (await okOf("fatura", api.get(`/api/workspace/invoices/${ids.F}`))).lines[0].id;
  ids.T = (await okOf("kart tahsilatı", api.post(`/api/workspace/plans/${ids.P}/entries`, { kind: "in", amount: "300", method: "cash", date: tDate, cashForce: true }))).entryId;
  assert.ok(ids.T, "kart tahsilatının kimliği");
  if (lockFirst) await okOf("kilit", api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true }));
  ids.R = (await okOf("iade", api.post("/api/workspace/invoices", { kind: "sale_return", accountId: ids.C, originalId: ids.F, issueDate: iadeDate, lines: [{ originLineId: ids.line, qty: 1 }], payment: {}, force: true }))).id;
  if (!lockFirst) await okOf("kilit", api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true }));
  return ids;
}
// Okuma: veri tabanı (kartın toplamı, taksit tutarları) + taksit kartı ekranı (API) + fatura kartı + cari kartı.
async function oku(api, store, ids) {
  const plan = await okOf("kart", api.get(`/api/workspace/plans/${ids.P}`));
  const totals = plan.totals || plan.plan?.totals || {};
  const items = (plan.items || plan.plan?.items || []).map(item => [item.dueDate, kurus(item.amount), kurus((item.paid ?? item.paidAmount ?? 0) + (item.returned || 0))]); // G1 madde 4 (S-K4B3-1 = C): iadenin kapattığı kısım Tahsil Edilen'den İade ile Kapanan'a geçti — kapanan = Tahsil Edilen + İade ile Kapanan (sayılar AYNEN; ayrım test/g1-iade-kapanan-253)
  const inv = await okOf("fatura", api.get(`/api/workspace/invoices/${ids.F}`));
  const acc = (await okOf("cari", api.get(`/api/workspace/accounts/${ids.C}`))).totals;
  return {
    dbTotal: kurus(store.get("SELECT total FROM plans WHERE id = ?", ids.P)?.total),
    dbItems: store.all("SELECT amount FROM plan_items WHERE plan_id = ? ORDER BY due_date, seq", ids.P).map(row => kurus(row.amount)),
    total: kurus(totals.total), paid: kurus((totals.paid || 0) + (totals.returned || 0)), remaining: kurus(totals.remaining),
    items,
    fOpen: kurus("ownOpen" in inv ? inv.ownOpen : inv.open),
    overdue: kurus(acc.overdueDebt), balance: kurus(acc.balance),
  };
}
// Kart tahsilatı DEĞİŞİR (plans.mjs → syncOwnCard → ownCard): kilitten sonra (12.01) 100 girilir, 150'ye düzeltilir. 10.12 tahsilatı kilitli dönemde (düzenlenemez — 409).
async function editTahsilat(api, ids) {
  const id = (await okOf("kart tahsilatı (12.01)", api.post(`/api/workspace/plans/${ids.P}/entries`, { kind: "in", amount: "100", method: "cash", date: "2027-01-12", cashForce: true }))).entryId;
  assert.ok(id, "12.01 tahsilatının kimliği");
  await okOf("kart tahsilatı düzenle", api.put(`/api/workspace/plans/${ids.P}/entries/${id}`, { kind: "in", amount: "150", method: "cash", date: "2027-01-12", note: "düzenlendi", cashForce: true }));
}

const A = { dbTotal: 90000, dbItems: [30000, 30000, 30000], balance: 30000 };
const BUGUN = { dbTotal: 60000, balance: 30000 };

describe("KİLİT TUR 4b-3 — BM 2 (S-KS35-2 = A): kilitten sonraki iade kilitli faturanın KENDİ kartını küçültmez", () => {
  const cell = (name, fn) => it(name, { timeout: 180_000 }, async () => {
    const ctx = await boot({ now: NOW });
    try {
      await fn(ctx);
    } finally {
      await ctx.server.close();
    }
  });
  cell("kilitli 31.12 → 10.01 iade: kart 900 (taksitler 300 · 300 · 300), bakiye 300; ekranda taksit 3 (01.04) 300 açık", async ctx => {
    const ids = await kur(ctx.api);
    const out = await oku(ctx.api, ctx.store, ids);
    assert.deepEqual([out.dbTotal, out.dbItems, out.balance], [A.dbTotal, A.dbItems, A.balance], JSON.stringify(out));
    assert.equal(ctx.store.get("SELECT json_extract(payment_json, '$.lockAwareReturn') AS v FROM invoices WHERE id = ?", ids.R).v, 1, "iade 2.5.2 işaretli");
    assert.deepEqual([out.total, out.remaining, out.overdue], [90000, 30000, 0], JSON.stringify(out));
    assert.deepEqual(out.items.map(([due, amount, paid]) => [due, amount - paid]), [["2027-02-01", 0], ["2027-03-01", 0], ["2027-04-01", 30000]], JSON.stringify(out.items));
  });
  cell("ayırt edici adım: kart tahsilatı DÜZENLENİR (syncOwnCard) → kart 900 kalır", async ctx => {
    const ids = await kur(ctx.api);
    await editTahsilat(ctx.api, ids);
    const out = await oku(ctx.api, ctx.store, ids);
    assert.deepEqual([out.dbTotal, out.dbItems, out.balance, out.remaining], [A.dbTotal, A.dbItems, 15000, 15000], JSON.stringify(out));
  });
  cell("iade Düzenle (1 → 2 adet): kart 900 kalır; iade 600 taksit 2 ve 3'ü kapatır, bakiye 0", async ctx => {
    const ids = await kur(ctx.api);
    const ret = await okOf("iade", ctx.api.get(`/api/workspace/invoices/${ids.R}`));
    await okOf("iade düzenle", ctx.api.post(`/api/workspace/invoices/${ids.R}/edit`, { kind: "sale_return", accountId: ids.C, originalId: ids.F, number: ret.number, issueDate: "2027-01-10", lines: [{ originLineId: ids.line, qty: 2 }], payment: {}, force: true }));
    const out = await oku(ctx.api, ctx.store, ids);
    assert.deepEqual([out.dbTotal, out.dbItems, out.balance, out.remaining], [90000, [30000, 30000, 30000], 0, 0], JSON.stringify(out));
    assert.equal(ctx.store.get("SELECT json_extract(payment_json, '$.lockAwareReturn') AS v FROM invoices WHERE id = ?", ids.R).v, 1, "Düzenle'den sonra işaret yerinde");
  });
  cell("fatura KİLİT GÜNÜNDE (31.12; tahsilat 31.12) → 10.01 iade: kart 900, bakiye 300 (fatura ≤ L — kural içinde)", async ctx => {
    const ids = await kur(ctx.api, { fDate: "2026-12-31", tDate: "2026-12-31" });
    const out = await oku(ctx.api, ctx.store, ids);
    assert.deepEqual([out.dbTotal, out.dbItems, out.balance, out.remaining], [A.dbTotal, A.dbItems, A.balance, 30000], JSON.stringify(out));
  });
  // S-KLDK-2 = A (iade kilitten sonra bağlanan tahsilat gibi — kapsayan Mevcut Borç kartı da KESİLMEZ): açık hesap F 01.12 900 · kapsayan kart 05.12 900 (3 × 300) · ayrı açık hesap G 10.12 300
  // (carinin borcu karttan küçülmesin — trimCovers AYNEN ayrı kural) · kilit 31.12 · 10.01 F'ye bağlı iade 300. Kart 900 kalır; bakiye 900. (Yanlış kod: kartı 600'e keser — taban.)
  cell("kapsayan Mevcut Borç kartı: kilitli 31.12 → 10.01 iade kartı KESMEZ (900 kalır), bakiye 900", async ctx => {
    const api = ctx.api;
    const C = (await okOf("cari", api.post("/api/workspace/accounts", { name: "Kapsayan Kart İade", type: "customer", registeredOn: "2026-10-01" }))).id;
    const sale = (date, qty) => okOf("fatura", api.post("/api/workspace/invoices", { kind: "sale", accountId: C, issueDate: date, lines: [{ name: "Hizmet", qty, unitPrice: 300, discountRate: 0, vatRate: 0 }], payment: pay, force: true, cashForce: true }));
    const F = await sale("2026-12-01", 3);
    const line = F.lines?.[0]?.id || (await okOf("fatura", api.get(`/api/workspace/invoices/${F.id}`))).lines[0].id;
    const K = await okOf("kapsayan kart", api.post("/api/workspace/plans", { name: "Kapsayan Kart İade", registeredOn: "2026-12-05", total: "900", accountId: C, mode: "auto", count: "3", firstDue: "2027-02-01", coversBalance: true }));
    const planId = K.id || K.plan?.id;
    assert.ok(planId, "kapsayan kartın kimliği");
    await sale("2026-12-10", 1);
    await okOf("kilit", api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true }));
    await okOf("iade", api.post("/api/workspace/invoices", { kind: "sale_return", accountId: C, originalId: F.id, issueDate: "2027-01-10", lines: [{ originLineId: line, qty: 1 }], payment: {}, force: true }));
    const total = kurus(ctx.store.get("SELECT total FROM plans WHERE id = ?", planId)?.total);
    const balance = kurus((await okOf("cari", api.get(`/api/workspace/accounts/${C}`))).totals.balance);
    assert.deepEqual([total, balance], [90000, 90000]);
  });
  cell("iade iptal: kart 900, bakiye 600", async ctx => {
    const ids = await kur(ctx.api);
    await okOf("iade iptal", ctx.api.post(`/api/workspace/invoices/${ids.R}/cancel`, { reason: "deneme" }));
    const out = await oku(ctx.api, ctx.store, ids);
    assert.deepEqual([out.dbTotal, out.dbItems, out.balance], [90000, [30000, 30000, 30000], 60000], JSON.stringify(out));
  });
  cell("DEĞİŞMEZ — iade kilitten ÖNCE (20.12; kilit sonra), ardından kart tahsilatı düzenlenir: kart bugünkü gibi 600, bakiye 300", async ctx => {
    const ids = await kur(ctx.api, { iadeDate: "2026-12-20", lockFirst: false });
    await editTahsilat(ctx.api, ids);
    const out = await oku(ctx.api, ctx.store, ids);
    assert.deepEqual([out.dbTotal, out.balance], [BUGUN.dbTotal, 15000], JSON.stringify(out));
  });
  cell("DEĞİŞMEZ (< ↔ ≤) — iade KİLİT GÜNÜNDE (31.12; kilit sonra), ardından kart tahsilatı düzenlenir: kilitli dönemde, kart bugünkü gibi 600", async ctx => {
    const ids = await kur(ctx.api, { iadeDate: "2026-12-31", lockFirst: false });
    await editTahsilat(ctx.api, ids);
    const out = await oku(ctx.api, ctx.store, ids);
    assert.deepEqual([out.dbTotal, out.balance], [BUGUN.dbTotal, 15000], JSON.stringify(out));
  });
  cell("DEĞİŞMEZ — kilit kaldırılır, sonra kart tahsilatı düzenlenir: kural düşer (L yok), kart bugünkü gibi 600", async ctx => {
    const ids = await kur(ctx.api);
    await okOf("kilit kaldır", ctx.api.put("/api/admin/period-lock", { lockedUntil: "", force: true }));
    await editTahsilat(ctx.api, ids);
    const out = await oku(ctx.api, ctx.store, ids);
    assert.deepEqual([out.dbTotal, out.balance], [BUGUN.dbTotal, 15000], JSON.stringify(out));
  });
});

// S-K4B2-3 = A: 2.5.1'in GERÇEK koduyla (v2.5.1) kilitten sonra yazılmış iade — kart 2.5.1'de 600'e küçülmüştü. FARK TESTİ: veri 2.5.1'de kurulur, iki kopyaya ayrılır; AYNI adım bir
// kopyada 2.5.1'in kendi koduyla, öbüründe 2.5.2 ile yapılır; sayılar AYNI olmalı (kart geri BÜYÜMEZ — eski kayıtta sessiz para hareketi yok).
describe("KİLİT TUR 4b-3 — S-K4B2-3 = A: 2.5.1'in yazdığı iadenin küçülttüğü kart 2.5.2'de geri BÜYÜMEZ (eski ↔ yeni)", { skip: ESKI_VAR ? false : `${ESKI} etiketi yok` }, () => {
  const pick = o => ({ dbTotal: o.dbTotal, dbItems: o.dbItems, total: o.total, paid: o.paid, remaining: o.remaining, items: o.items, fOpen: o.fOpen, overdue: o.overdue, balance: o.balance });
  const fark = async step => {
    const root = mkdtempSync(path.join(tmpdir(), "k4b3-251-"));
    const dirs = { dataDir: path.join(root, "data"), backupDir: path.join(root, "backups") };
    const copy = { dataDir: path.join(root, "data2"), backupDir: path.join(root, "backups2") };
    try {
      let ids;
      let kurulum;
      const old = await bootVersion(ESKI, { ...dirs, now: NOW, integrityScan: false });
      try {
        const api = await old.login();
        ids = await kur(api);
        kurulum = await oku(api, old.app.store, ids);
      } finally {
        await old.close();
      }
      cpSync(dirs.dataDir, copy.dataDir, { recursive: true });
      mkdirSync(copy.backupDir, { recursive: true });
      const run = async (version, where) => {
        const server = await bootVersion(version, { ...where, now: NOW, integrityScan: false });
        try {
          const api = await server.login();
          await step(api, server.app.store, ids, version);
          return pick(await oku(api, server.app.store, ids));
        } finally {
          await server.close();
        }
      };
      const eski = await run(ESKI, copy);
      const yeni = await run(CURRENT, dirs);
      return { kurulum, eski, yeni };
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  };
  // Sayılar TAP çıktısına da yazılır (t.diagnostic — raporun 'eski ↔ yeni' tablosu buradan; kanıt).
  it("2.5.1'de kart 600'e küçülmüştü; kart tahsilatı (12.01) girilip düzenlenince eski ↔ yeni AYNI (kart 600)", { timeout: 300_000 }, async t => {
    const { kurulum, eski, yeni } = await fark(async (api, store, ids) => editTahsilat(api, ids));
    t.diagnostic(`kurulum (2.5.1) ${JSON.stringify(pick(kurulum))} · eski ${JSON.stringify(eski)} · yeni ${JSON.stringify(yeni)}`);
    assert.deepEqual([kurulum.dbTotal, kurulum.balance], [60000, 30000], `2.5.1 kayıt verisi: ${JSON.stringify(kurulum)}`);
    assert.deepEqual(yeni, eski, `eski ↔ yeni: ${JSON.stringify({ eski, yeni })}`);
    assert.equal(yeni.dbTotal, 60000);
  });
  it("2.5.1'in iadesi Düzenle'den geçer (1 → 2 adet): işaretsiz kalır; eski ↔ yeni AYNI", { timeout: 300_000 }, async t => {
    const { kurulum, eski, yeni } = await fark(async (api, store, ids, version) => {
      const ret = await okOf("iade", api.get(`/api/workspace/invoices/${ids.R}`));
      await okOf("iade düzenle", api.post(`/api/workspace/invoices/${ids.R}/edit`, { kind: "sale_return", accountId: ids.C, originalId: ids.F, number: ret.number, issueDate: "2027-01-10", lines: [{ originLineId: ids.line, qty: 2 }], payment: {}, force: true }));
      if (version === CURRENT) assert.equal(store.get("SELECT json_extract(payment_json, '$.lockAwareReturn') AS v FROM invoices WHERE id = ?", ids.R).v, null, "2.5.1 iadesi işaretsiz kalır");
    });
    t.diagnostic(`kurulum (2.5.1) ${JSON.stringify(pick(kurulum))} · eski ${JSON.stringify(eski)} · yeni ${JSON.stringify(yeni)}`);
    assert.deepEqual(yeni, eski, `eski ↔ yeni: ${JSON.stringify({ eski, yeni })}`);
  });
});
