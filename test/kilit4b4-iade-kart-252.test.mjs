// 2.5.2 KİLİT TUR 4b-4 — S-K4B3-2 = B: "kilitten sonraki iade kilitli faturanın kartını küçültmez" kuralı YALNIZ iade kilit VARKEN yazıldıysa uygulanır. Kararlar (AYNEN, görev metni):
//   S-K4B3-2 = B (KULLANICI 05.12.2026 07:14 UTC, AYNEN: "önerini uygula" — BM-SORU-17 (2)): "'kilitten sonraki iade kilitli faturanın kartını küçültmez' kuralı YALNIZ iade kilit VARKEN
//     yazıldıysa uygulanır; kilitsizken yazılan iade (sonradan kilit konsa da) eskisi gibi kartı küçültür (NASIL BOZULUR #17'nin 01.03 taksitinin geri gelmemesi böylece ortadan kalkar)".
//   Görev metni İş 2 (baş mimar): "yazıldığı anda iadenin günü için geçerli kilit ve asıl fatura ≤ o kilit"; "sonradan kart tahsilatı düzenlenince ya da iade düzenlenince yeniden hesap AYNI
//     ölçüyü kullanır"; "2.5.1 verisi (işaretsiz) DEĞİŞMEZ" (S-K4B2-3 = A).
//   S-KS35-2 = A (KULLANICI 03.12.2026 14:12 UTC) ve KS35-1 = A ("kilit kalkınca kural kalkar") AYNEN — kilit varken yazılan iadede kart 900 kalır; kilit kaldırılır / geri alınırsa kural düşer.
// Veri: F 01.12.2026 900 (3 × 300), kendi kartı 3 × 300 (01.02 / 01.03 / 01.04.2027) · 10.12 kart tahsilatı 300 · 10.01.2027 F'ye bağlı iade 300 · kilit 31.12. Bugün 15.01.2027 (sahte, sabit).
// "DEĞİŞMEZ" satırlarının beklenen sayısı tabanın (t252-k4b4-taban — 4b-3) GERÇEK kodundan (karar o sınıfı değiştirmez); öbürleri karar metninden elle.
// Ders 59 — hangi yanlış kod bu testi geçerdi?
//   "işaret kilitsizken de yazılır" (4b-3 — her 2.5.2 iadesi işaretli) → #17'de tahsilat düzenlemesinden sonra kart 900, taksitler [300, 600] (kırmızı; doğrusu 600, [300, 300]);
//   "işarete değil yeniden hesaptaki GÜNCEL kilide bakılır" → 'kilit öne çekilir' satırında kart 900 (kırmızı; yazıldığı anda fatura kilitli dönemde değildi → 600);
//   "Düzenle'de işaret yeniden (son düzenlemenin anındaki kilitle) verilir" → 'iade Düzenle' satırında kart 900 (kırmızı; ilk yazılış kilitsiz → kart 300);
//   "kilit varken yazılan iade de küçültür" (kural tamamen kalkmış) → kontrol satırında kart 600 (kırmızı; doğrusu 900);
//   "kilit geri alınsa da kural sürer" → 'kilit geri alınır' satırında 900 (kırmızı; doğrusu 600); "işaret yazım anında ≤ yerine <" → 'kilit fatura GÜNÜNDE' satırı (kilit 01.12 = fatura 01.12) ayırır (kart 600, kırmızı; doğrusu 900). Kilit 30.11 / fatura 01.12
//   (öne çekilir satırı) sınırı DEĞİL, yazım anı ↔ güncel kilit ayrımını sınar.
// Lisans servisi yok (ders 30). Sayılar API yanıtından ve veri tabanından (ders 3).
import assert from "node:assert/strict";
import { cpSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import path from "node:path";
import { tmpdir } from "node:os";
import { describe, it } from "node:test";
import { boot } from "./banka-210-ortak.mjs";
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
const lockTo = (api, day) => okOf(`kilit ${day || "kaldır"}`, api.put("/api/admin/period-lock", { lockedUntil: day, force: true }));

// Kurulum: cari, taksitli fatura F (01.12), 10.12 kart tahsilatı. preLock: iadeden ÖNCE konan kilit ('' — yok); iade 10.01 (1 adet).
async function kur(api, { preLock = "" } = {}) {
  const ids = {};
  ids.C = (await okOf("cari", api.post("/api/workspace/accounts", { name: "Kart İade Yazım Anı", type: "customer", registeredOn: "2026-10-01" }))).id;
  const f = await okOf("taksitli fatura", api.post("/api/workspace/invoices", {
    kind: "sale", accountId: ids.C, issueDate: "2026-12-01", lines: [{ name: "Hizmet", qty: 3, unitPrice: 300, discountRate: 0, vatRate: 0 }],
    payment: { ...pay, rest: "installments", installments: { count: 3, firstDue: "2027-02-01" } }, force: true, cashForce: true,
  }));
  ids.F = f.id;
  ids.P = f.planId || f.plan?.id;
  assert.ok(ids.P, "faturanın kendi kartı açıldı");
  ids.line = f.lines?.[0]?.id || (await okOf("fatura", api.get(`/api/workspace/invoices/${ids.F}`))).lines[0].id;
  assert.ok((await okOf("kart tahsilatı", api.post(`/api/workspace/plans/${ids.P}/entries`, { kind: "in", amount: "300", method: "cash", date: "2026-12-10", cashForce: true }))).entryId);
  if (preLock) await lockTo(api, preLock);
  ids.R = (await okOf("iade", api.post("/api/workspace/invoices", { kind: "sale_return", accountId: ids.C, originalId: ids.F, issueDate: "2027-01-10", lines: [{ originLineId: ids.line, qty: 1 }], payment: {}, force: true }))).id;
  return ids;
}
async function oku(api, store, ids) {
  const plan = await okOf("kart", api.get(`/api/workspace/plans/${ids.P}`));
  const totals = plan.totals || plan.plan?.totals || {};
  const items = (plan.items || plan.plan?.items || []).map(item => [item.dueDate, kurus(item.amount), kurus(item.paid ?? item.paidAmount ?? 0)]);
  const acc = (await okOf("cari", api.get(`/api/workspace/accounts/${ids.C}`))).totals;
  return {
    dbTotal: kurus(store.get("SELECT total FROM plans WHERE id = ?", ids.P)?.total),
    dbItems: store.all("SELECT amount FROM plan_items WHERE plan_id = ? ORDER BY due_date, seq", ids.P).map(row => kurus(row.amount)),
    total: kurus(totals.total), remaining: kurus(totals.remaining), items,
    overdue: kurus(acc.overdueDebt), balance: kurus(acc.balance),
  };
}
const markOf = (store, id) => store.get("SELECT json_extract(payment_json, '$.lockAwareReturn') AS v FROM invoices WHERE id = ?", id).v;
// Kart tahsilatı DEĞİŞİR (plans.mjs → syncOwnCard → ownCard): 12.01 100 girilir, 150'ye düzeltilir.
async function editTahsilat(api, ids) {
  const id = (await okOf("kart tahsilatı (12.01)", api.post(`/api/workspace/plans/${ids.P}/entries`, { kind: "in", amount: "100", method: "cash", date: "2027-01-12", cashForce: true }))).entryId;
  assert.ok(id, "12.01 tahsilatının kimliği");
  await okOf("kart tahsilatı düzenle", api.put(`/api/workspace/plans/${ids.P}/entries/${id}`, { kind: "in", amount: "150", method: "cash", date: "2027-01-12", note: "düzenlendi", cashForce: true }));
}
const editIade = async (api, ids, qty) => {
  const ret = await okOf("iade", api.get(`/api/workspace/invoices/${ids.R}`));
  await okOf("iade düzenle", api.post(`/api/workspace/invoices/${ids.R}/edit`, { kind: "sale_return", accountId: ids.C, originalId: ids.F, number: ret.number, issueDate: "2027-01-10", lines: [{ originLineId: ids.line, qty }], payment: {}, force: true }));
};
const KUCUK = [30000, 30000]; // kart 600: 01.02 300 (ödendi) · 01.04 300 — iade 01.03'ü kesti
const TAM = [30000, 30000, 30000];

describe("KİLİT TUR 4b-4 — S-K4B3-2 = B: kural yalnız iade kilit VARKEN yazıldıysa", () => {
  const cell = (name, fn) => it(name, { timeout: 180_000 }, async () => {
    const ctx = await boot({ now: NOW });
    try {
      await fn(ctx);
    } finally {
      await ctx.server.close();
    }
  });
  cell("#17 — iade kilitsizken yazıldı, kilit SONRA konuldu, kart tahsilatı düzenlendi: kart 600 kalır (taksitler 300 · 300; 01.03 geri gelmez, iki taksitli 900 OLUŞMAZ)", async ({ api, store }) => {
    const ids = await kur(api);
    const once = await oku(api, store, ids);
    assert.deepEqual([once.dbTotal, once.dbItems, once.balance], [60000, KUCUK, 30000], `iade sonrası: ${JSON.stringify(once)}`);
    await lockTo(api, "2026-12-31");
    await editTahsilat(api, ids);
    const out = await oku(api, store, ids);
    assert.deepEqual([out.dbTotal, out.dbItems, out.remaining, out.balance, out.overdue], [60000, KUCUK, 15000, 15000, 0], JSON.stringify(out));
    assert.deepEqual(out.items.map(([due]) => due), ["2027-02-01", "2027-04-01"], JSON.stringify(out.items));
    assert.equal(markOf(store, ids.R), 0, "2.5.2 yazdı, yazım anında kural dışı → işaret false");
  });
  cell("kilit ÖNE çekilir — iade yazılırken kilit 30.11 (fatura 01.12 kilitli dönemde DEĞİL), sonra kilit 31.12, tahsilat düzenlenir: kart 600 (yazım anı ölçüsü)", async ({ api, store }) => {
    const ids = await kur(api, { preLock: "2026-11-30" });
    await lockTo(api, "2026-12-31");
    await editTahsilat(api, ids);
    const out = await oku(api, store, ids);
    assert.deepEqual([out.dbTotal, out.dbItems, out.remaining, out.balance], [60000, KUCUK, 15000, 15000], JSON.stringify(out));
    assert.equal(markOf(store, ids.R), 0, "yazım anında fatura kilitten sonra → işaret false");
  });
  cell("iade Düzenle — kilitsizken yazılan iade kilitten SONRA düzenlenir (1 → 2 adet): ilk yazılışın işareti taşınır, kart eskisi gibi küçülür (300), bakiye 0", async ({ api, store }) => {
    const ids = await kur(api);
    await lockTo(api, "2026-12-31");
    await editIade(api, ids, 2);
    const out = await oku(api, store, ids);
    assert.deepEqual([out.dbTotal, out.dbItems, out.remaining, out.balance], [30000, [30000], 0, 0], JSON.stringify(out));
    assert.equal(markOf(store, ids.R), 0, "Düzenle'den sonra işaret false kalır");
  });
  cell("DEĞİŞMEZ (kontrol) — kilit VARKEN yazılan iade: işaret true, kart 900; tahsilat düzenlemesinden sonra da 900 (S-KS35-2 = A)", async ({ api, store }) => {
    const ids = await kur(api, { preLock: "2026-12-31" });
    assert.equal(markOf(store, ids.R), 1, "yazım anında kural içinde → işaret true");
    await editTahsilat(api, ids);
    const out = await oku(api, store, ids);
    assert.deepEqual([out.dbTotal, out.dbItems, out.remaining, out.balance], [90000, TAM, 15000, 15000], JSON.stringify(out));
  });
  cell("DEĞİŞMEZ (sınır) — kilit fatura GÜNÜNDE (01.12 = 01.12) iken yazılan iade: kural içinde (fatura ≤ kilit), işaret true, tahsilat düzenlemesinden sonra kart 900", async ({ api, store }) => {
    const ids = await kur(api, { preLock: "2026-12-01" });
    assert.equal(markOf(store, ids.R), 1, "kilit = fatura günü → işaret true");
    await editTahsilat(api, ids);
    const out = await oku(api, store, ids);
    assert.deepEqual([out.dbTotal, out.dbItems, out.remaining, out.balance], [90000, TAM, 15000, 15000], JSON.stringify(out));
  });
  cell("DEĞİŞMEZ — kilit varken yazılan iadede kilit GERİ alınır (30.11; fatura artık kilitli dönemde değil), tahsilat düzenlenir: kural düşer, kart 600", async ({ api, store }) => {
    const ids = await kur(api, { preLock: "2026-12-31" });
    await lockTo(api, "2026-11-30");
    await editTahsilat(api, ids);
    const out = await oku(api, store, ids);
    assert.deepEqual([out.dbTotal, out.balance], [60000, 15000], JSON.stringify(out));
  });
  cell("DEĞİŞMEZ — #17 iadesi İPTAL: kart 900'e geri büyür, bakiye 600; sil + aynı tutarla YENİDEN gir (kilit varken): işaret true, kart 900 kalır, bakiye 300", async ({ api, store }) => {
    const ids = await kur(api);
    await lockTo(api, "2026-12-31");
    await okOf("iade iptal", api.post(`/api/workspace/invoices/${ids.R}/cancel`, { reason: "deneme" }));
    const iptal = await oku(api, store, ids);
    assert.deepEqual([iptal.dbTotal, iptal.dbItems, iptal.balance], [90000, TAM, 60000], JSON.stringify(iptal));
    const yeni = (await okOf("iade (yeniden)", api.post("/api/workspace/invoices", { kind: "sale_return", accountId: ids.C, originalId: ids.F, issueDate: "2027-01-11", lines: [{ originLineId: ids.line, qty: 1 }], payment: {}, force: true }))).id;
    assert.equal(markOf(store, yeni), 1, "yeniden girilen iade kilit varken yazıldı → işaret true");
    const out = await oku(api, store, ids);
    assert.deepEqual([out.dbTotal, out.dbItems, out.balance], [90000, TAM, 30000], JSON.stringify(out));
  });
  cell("DEĞİŞMEZ — alıştan iade (kural yalnız satıştan iadede): işaret yazılmaz, tedarikçi bakiyesi −600", async ({ api, store }) => {
    const S = (await okOf("tedarikçi", api.post("/api/workspace/accounts", { name: "Alış İade Yazım Anı", type: "supplier", registeredOn: "2026-10-01" }))).id;
    const a = await okOf("alış", api.post("/api/workspace/invoices", { kind: "purchase", accountId: S, number: "A-4B4-1", issueDate: "2026-12-01", lines: [{ name: "Mal", qty: 3, unitPrice: 300, discountRate: 0, vatRate: 0 }], payment: pay, force: true }));
    const line = a.lines?.[0]?.id || (await okOf("alış", api.get(`/api/workspace/invoices/${a.id}`))).lines[0].id;
    await lockTo(api, "2026-12-31");
    const r = (await okOf("alıştan iade", api.post("/api/workspace/invoices", { kind: "purchase_return", accountId: S, originalId: a.id, issueDate: "2027-01-10", lines: [{ originLineId: line, qty: 1 }], payment: {}, force: true }))).id;
    assert.equal(markOf(store, r), null, "alıştan iadede işaret yok");
    assert.equal(kurus((await okOf("tedarikçi", api.get(`/api/workspace/accounts/${S}`))).totals.balance), -60000);
  });
});

// S-K4B2-3 = A + S-K4B3-2 = B: 2.5.1'in GERÇEK koduyla (v2.5.1) KİLİTSİZKEN yazılmış iade, kilit 2.5.1'de SONRA konmuş (#17'nin 2.5.1 verisi). FARK TESTİ: veri 2.5.1'de kurulur, iki kopyaya
// ayrılır; AYNI adım bir kopyada 2.5.1'in kendi koduyla, öbüründe 2.5.2 ile yapılır; sayılar AYNI olmalı (işaretsiz iade — eski kayıtta sessiz para hareketi yok).
describe("KİLİT TUR 4b-4 — 2.5.1'in kilitsizken yazdığı iade (#17 verisi): eski ↔ yeni AYNI", { skip: ESKI_VAR ? false : `${ESKI} etiketi yok` }, () => {
  const fark = async step => {
    const root = mkdtempSync(path.join(tmpdir(), "k4b4-251-"));
    const dirs = { dataDir: path.join(root, "data"), backupDir: path.join(root, "backups") };
    const copy = { dataDir: path.join(root, "data2"), backupDir: path.join(root, "backups2") };
    try {
      let ids;
      let kurulum;
      const old = await bootVersion(ESKI, { ...dirs, now: NOW, integrityScan: false });
      try {
        const api = await old.login();
        ids = await kur(api);
        await lockTo(api, "2026-12-31");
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
          return await oku(api, server.app.store, ids);
        } finally {
          await server.close();
        }
      };
      return { kurulum, eski: await run(ESKI, copy), yeni: await run(CURRENT, dirs) };
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  };
  it("kart tahsilatı (12.01) girilip düzenlenir: eski ↔ yeni AYNI (kart 600, işaretsiz)", { timeout: 300_000 }, async t => {
    const { kurulum, eski, yeni } = await fark(async (api, store, ids, version) => {
      await editTahsilat(api, ids);
      if (version === CURRENT) assert.equal(markOf(store, ids.R), null, "2.5.1 iadesi işaretsiz kalır");
    });
    t.diagnostic(`kurulum (2.5.1) ${JSON.stringify(kurulum)} · eski ${JSON.stringify(eski)} · yeni ${JSON.stringify(yeni)}`);
    assert.deepEqual([kurulum.dbTotal, kurulum.balance], [60000, 30000], `2.5.1 kayıt verisi: ${JSON.stringify(kurulum)}`);
    assert.deepEqual(yeni, eski, `eski ↔ yeni: ${JSON.stringify({ eski, yeni })}`);
  });
  it("iade Düzenle (1 → 2 adet): eski ↔ yeni AYNI (kart 300)", { timeout: 300_000 }, async t => {
    const { kurulum, eski, yeni } = await fark(async (api, store, ids, version) => {
      await editIade(api, ids, 2);
      if (version === CURRENT) assert.equal(markOf(store, ids.R), null, "2.5.1 iadesi Düzenle'den sonra da işaretsiz");
    });
    t.diagnostic(`kurulum (2.5.1) ${JSON.stringify(kurulum)} · eski ${JSON.stringify(eski)} · yeni ${JSON.stringify(yeni)}`);
    assert.deepEqual(yeni, eski, `eski ↔ yeni: ${JSON.stringify({ eski, yeni })}`);
  });
});
