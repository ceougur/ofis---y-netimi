// 2.5.3 P1 — kesim kaydının komşu hücreleri: Otomatik Dağıt (kaydın taksiti kartta artık yok — heldMissing), B 263 (geri gelen taksitte çift sıra no), B 259 (carinin kart listesinde
// planOwnRemaining ↔ planRemaining), B 257 / B 213 (alış iadesi + kendi ödeme kartı + Dönem Kilidi; alış iadesine yazım anı işareti yazılmaz).
// Kararlar (AYNEN): S-KS35-2 = A ("kilitten sonra yazılan bağlı iade kilitli dönemdeki taksitli faturanın KENDİ kartını da küçültmez; iade L itibarıyla açık kısmı en eski taksitten kapatır");
// S-DKUD4586E-1 öneri A + S-FARK251-1 = B (kayıt); BM-UD4586E-K8 (kartın kendi kalanı = toplam − tutulan pay − net kart tahsilatı); B 263 / B 259 BAŞ MİMAR KARARI (dk-ud4586e B-4, dk-ud4586 B3
// — S-BITIS-1 = A); B 257 (test düzeni — program değişmez: alış iadesi uzantıya girmez — S-KTA2-1 = B'nin "Alış iadesi bu karara GİRMEZ (yazım anı işareti yok — BM-KTA2-R (8))").
// Veri: D 01.11.2026 1.000 (KH1) · F 01.12.2026 900 = 3 × 300 (t1 01.02, t2 01.03, t3 01.04.2027) · Dönem Kilidi 31.12.2026 · iade 10.01.2027 (1 adet = 300). Bugün 15.02.2027 (sahte, sabit).
// DERS 59 — hangi yanlış kod bu testi geçerdi?
//   KH1: kaydın taksiti silinince iadeyi karttan düşüren kod (kayıt tek kaynak, geri düşme yok — P1'in ilk hâli) → kart 900 açık, gecikmiş 1.300 (kırmızı; doğrusu 2.5.2 gibi en eski açık:
//        01.03 + 01.04, 1.000). Kilit kalkınca kayıtsız küçülmeyen kod → Toplam 900 (kırmızı).
//   KH2: geri gelen taksiti eski sıra numarasıyla yazan kod (B 263) → kartta iki taksit aynı sıra no (kırmızı). Geri gelen taksiti kayıttaki yerine değil son taksite yazan kod → 01.02 yok (kırmızı).
//   KH3: kartın kendi kalanında tutulan payı düşmeyen liste (B 259) → planOwnRemaining 900 (kırmızı; doğrusu 600 = planRemaining).
//   KH4: alışa taksit kartı açtıran kod (n3 mutantının tek ön koşulu: alış faturasının KENDİ kartı) → 400 beklenir (kırmızı); alış iadesine işaret / kayıt yazan kod → kırmızı;
//        kilit kaldır / koy ile alış tarafını değiştiren kod → kırmızı.
//   KH5: geri ödenen kısmı kesimden düşmeyen kod → kayıt t1 300 (t1 kapanır), gecikmiş 1.000 (kırmızı; doğrusu t1 100, gecikmiş 1.200); yalnız nakit geri ödemeyi düşen kod → banka
//        carisinde kayıt 300 (kırmızı — iki cari aynı olmalı); kilit kalkınca kayıttan küçülmeyen kod → Toplam 900 (kırmızı; doğrusu 800). n3 (uzantıda yazım kilidi koşulunu düşüren mutant) API ile kurulabilen veride EŞDEĞERDİR: alışın kendi kartı yoktur.
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, rmSync } from "node:fs";
import path from "node:path";
import { tmpdir } from "node:os";
import { describe, it } from "node:test";
import { ZIRAAT_IBAN } from "./banka-210-hesap-ortak.mjs";
import { CURRENT, bootVersion } from "./guvenilirlik/surumler.mjs";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const NOW = { time: "2027-02-15T10:00:00+03:00", fixed: true };
const kurus = value => Math.round((Number(value) || 0) * 100);
const pay = { cash: [], cheques: [], endorse: [], rest: "open" };
const bekle = () => new Promise(resolve => setTimeout(resolve, 15));
const okOf = async (label, promise) => {
  const res = await promise;
  assert.ok(res.status >= 200 && res.status < 300, `${label}: ${res.status} ${JSON.stringify(res.data).slice(0, 400)}`);
  return res.data;
};
const lockTo = async (api, day) => {
  await bekle();
  await okOf(`kilit ${day || "kaldır"}`, api.put("/api/admin/period-lock", { lockedUntil: day, force: true }));
  await bekle();
};
async function kur(api, { ad, diger = 0, kind = "sale", once = null, yalnizD = false }) {
  if (once) return kurF(api, once, { ad, kind });
  const ids = { R: [] };
  ids.C = (await okOf("cari", api.post("/api/workspace/accounts", { name: ad, type: kind === "sale" ? "customer" : "supplier", registeredOn: "2026-09-01" }))).id;
  if (diger) ids.D = (await okOf("D", api.post("/api/workspace/invoices", { kind, accountId: ids.C, issueDate: "2026-11-01", ...(kind === "purchase" ? { number: `A-${ad.length}-D` } : {}), lines: [{ name: "Eski Hizmet", qty: 1, unitPrice: diger, discountRate: 0, vatRate: 0 }], payment: { ...pay }, force: true, cashForce: true }))).id;
  if (yalnizD) return ids;
  return kurF(api, ids, { ad, kind });
}
async function kurF(api, ids, { ad, kind = "sale" }) {
  const f = await okOf("taksitli fatura", api.post("/api/workspace/invoices", {
    kind, accountId: ids.C, issueDate: "2026-12-01", ...(kind === "purchase" ? { number: `A-${ad.length}-F` } : {}), lines: [{ name: "Hizmet", qty: 3, unitPrice: 300, discountRate: 0, vatRate: 0 }],
    payment: { ...pay, rest: "installments", installments: { count: 3, firstDue: "2027-02-01" } }, force: true, cashForce: true,
  }));
  ids.F = f.id;
  ids.P = f.planId || f.plan?.id;
  assert.ok(ids.P, "faturanın kendi kartı açıldı");
  ids.line = f.lines?.[0]?.id || (await okOf("fatura", api.get(`/api/workspace/invoices/${ids.F}`))).lines[0].id;
  return ids;
}
const iade = async (api, ids, date, kind = "sale_return") => {
  const id = (await okOf(`iade ${date}`, api.post("/api/workspace/invoices", { kind, accountId: ids.C, originalId: ids.F, issueDate: date, lines: [{ originLineId: ids.line, qty: 1 }], payment: {}, force: true, cashForce: true }))).id;
  ids.R.push(id);
  return id;
};
const dagit = (api, ids, count, firstDue) => okOf("Otomatik Dağıt", api.post(`/api/workspace/plans/${ids.P}/distribute`, { count, firstDue, everyMonths: 1 }));
async function oku(api, store, ids) {
  const plan = await okOf("kart", api.get(`/api/workspace/plans/${ids.P}`));
  const items = plan.items || plan.plan?.items || [];
  const totals = plan.totals || plan.plan?.totals || {};
  const acc = (await okOf("cari", api.get(`/api/workspace/accounts/${ids.C}`))).totals;
  return {
    toplam: kurus(store.get("SELECT total FROM plans WHERE id = ?", ids.P)?.total),
    taksit: store.all("SELECT due_date AS d, amount FROM plan_items WHERE plan_id = ? ORDER BY due_date, seq", ids.P).map(row => `${row.d}:${kurus(row.amount)}`).join(" "),
    acikTaksit: items.filter(item => kurus(item.remaining) > 0).map(item => `${item.dueDate}:${kurus(item.remaining)}`).join(" "),
    kalan: kurus(totals.remaining),
    bakiye: kurus(acc.balance),
    gecikmis: kurus(acc.overdueDebt),
  };
}
const ciftSira = (store, ids) => store.all("SELECT seq, COUNT(*) AS n FROM plan_items WHERE plan_id = ? GROUP BY seq HAVING COUNT(*) > 1", ids.P).map(row => `${row.seq}×${row.n}`).join(" ");
const cell = (name, fn) => it(name, { timeout: 300_000 }, async t => {
  const tmpRoot = process.env.TMPDIR || tmpdir();
  mkdirSync(tmpRoot, { recursive: true });
  const root = mkdtempSync(path.join(tmpRoot, "p1-komsu-"));
  const a = await bootVersion(CURRENT, { dataDir: path.join(root, "data"), backupDir: path.join(root, "backups"), now: NOW, integrityScan: false });
  try {
    await fn(await a.login(), a.app.store, t);
  } finally {
    await a.close();
    rmSync(root, { recursive: true, force: true });
  }
});

describe("2.5.3 P1 — kesim kaydının komşuları (Otomatik Dağıt, B 263, B 259, B 257 / B 213)", () => {
  cell("(KH1) kilit altında Otomatik Dağıt (kaydın taksiti silinir, yeni taksitler yazılır): iade en eski açığı kapatmayı sürdürür — açık 01.03 + 01.04, gecikmiş 1.000; kaldır → kart 600; 31.12 → 900", async (api, store, t) => {
    const ids = await kur(api, { ad: "P1 KH1 Dagit", diger: 1000 });
    await lockTo(api, "2026-12-31");
    await iade(api, ids, "2027-01-10");
    await dagit(api, ids, 3, "2027-02-01");
    const a = await oku(api, store, ids);
    t.diagnostic(`dağıt: ${JSON.stringify(a)}`);
    assert.deepEqual([a.toplam, a.acikTaksit, a.kalan, a.bakiye, a.gecikmis], [90000, "2027-03-01:30000 2027-04-01:30000", 60000, 160000, 100000], `kilit altında dağıt ${JSON.stringify(a)}`);
    await lockTo(api, "");
    const b = await oku(api, store, ids);
    t.diagnostic(`kaldır: ${JSON.stringify(b)}`);
    assert.deepEqual([b.toplam, b.taksit, b.acikTaksit, b.gecikmis], [60000, "2027-03-01:30000 2027-04-01:30000", "2027-03-01:30000 2027-04-01:30000", 100000], `kaldır ${JSON.stringify(b)}`);
    await lockTo(api, "2026-12-31");
    const c = await oku(api, store, ids);
    t.diagnostic(`31.12: ${JSON.stringify(c)}`);
    assert.deepEqual([c.toplam, c.acikTaksit, c.gecikmis], [90000, "2027-03-01:30000 2027-04-01:30000", 100000], `31.12 ${JSON.stringify(c)}`);
    assert.equal(ciftSira(store, ids), "", "çift sıra no yok");
  });
  cell("(KH2) B 263 — kilit kalkıkken kart yeniden dağıtıldı (2 × 300, 01.03 / 01.04), kilit yeniden konunca kayıttaki taksit (01.02) geri gelir: çift sıra no YOK; açık 01.03 + 01.04", async (api, store, t) => {
    const ids = await kur(api, { ad: "P1 KH2 Sira" });
    await lockTo(api, "2026-12-31");
    await iade(api, ids, "2027-01-10");
    await lockTo(api, "");
    const once = await oku(api, store, ids);
    assert.equal(once.taksit, "2027-03-01:30000 2027-04-01:30000", `ön koşul: kaldırınca kart kayıttan (t1) küçüldü ${JSON.stringify(once)}`);
    await dagit(api, ids, 2, "2027-03-01");
    await lockTo(api, "2026-12-31");
    const sonra = await oku(api, store, ids);
    const siralar = store.all("SELECT due_date AS d, seq FROM plan_items WHERE plan_id = ? ORDER BY due_date", ids.P).map(row => `${row.d}#${row.seq}`).join(" ");
    t.diagnostic(`31.12: ${JSON.stringify(sonra)} · sıra ${siralar}`);
    assert.equal(ciftSira(store, ids), "", `kartta aynı sıra no iki taksitte: ${siralar}`);
    assert.deepEqual([sonra.toplam, sonra.taksit, sonra.acikTaksit, sonra.kalan], [90000, "2027-02-01:30000 2027-03-01:30000 2027-04-01:30000", "2027-03-01:30000 2027-04-01:30000", 60000], `yeniden 31.12 ${JSON.stringify(sonra)}`);
  });
  cell("(KH3) B 259 — carinin kart listesi: kilit altında iade 300 → planOwnRemaining (kartın kendi kalanı) = planRemaining = 600", async (api, store, t) => {
    const ids = await kur(api, { ad: "P1 KH3 Liste" });
    await lockTo(api, "2026-12-31");
    await iade(api, ids, "2027-01-10");
    const list = await okOf("cari listesi", api.get(`/api/workspace/accounts?q=${encodeURIComponent("P1 KH3 Liste")}`));
    const row = (list.items || list.accounts || list.rows || []).find(item => item.id === ids.C);
    assert.ok(row, `cari listede: ${JSON.stringify(list).slice(0, 300)}`);
    t.diagnostic(`planRemaining ${row.planRemaining} · planOwnRemaining ${row.planOwnRemaining}`);
    assert.deepEqual([kurus(row.planRemaining), kurus(row.planOwnRemaining)], [60000, 60000], `liste ${JSON.stringify(row).slice(0, 300)}`);
  });
  cell("(KH4) B 257 / B 213 — alış faturası kendi taksit kartını AÇAMAZ (kilit uzantısının ön koşulu yok); alış iadesi + Dönem Kilidi: iadeye yazım anı işareti / kesim kaydı yazılmaz, tedarikçi bakiyesi −600, kilit kaldır / koy sayıları değiştirmez", async (api, store, t) => {
    const S = (await okOf("tedarikçi", api.post("/api/workspace/accounts", { name: "P1 KH4 Alis", type: "supplier", registeredOn: "2026-09-01" }))).id;
    const lines = [{ name: "Mal", qty: 3, unitPrice: 300, discountRate: 0, vatRate: 0 }];
    const red = await api.post("/api/workspace/invoices", { kind: "purchase", accountId: S, number: "A-KH4-0", issueDate: "2026-12-01", lines, payment: { ...pay, rest: "installments", installments: { count: 3, firstDue: "2027-02-01" } }, force: true });
    assert.equal(red.status, 400, `alışta taksit kartı açılmaz: ${red.status} ${JSON.stringify(red.data).slice(0, 200)}`);
    assert.equal(red.data?.field, "payment.rest");
    const a = await okOf("alış", api.post("/api/workspace/invoices", { kind: "purchase", accountId: S, number: "A-KH4-1", issueDate: "2026-12-01", lines, payment: { ...pay }, force: true }));
    const line = a.lines?.[0]?.id || (await okOf("alış", api.get(`/api/workspace/invoices/${a.id}`))).lines[0].id;
    assert.equal(store.get("SELECT COUNT(*) AS n FROM plans WHERE invoice_id = ?", a.id).n, 0, "alışın kendi kartı yok");
    await lockTo(api, "2026-12-31");
    const r = (await okOf("alıştan iade", api.post("/api/workspace/invoices", { kind: "purchase_return", accountId: S, originalId: a.id, issueDate: "2027-01-10", lines: [{ originLineId: line, qty: 1 }], payment: {}, force: true }))).id;
    const p = JSON.parse(store.get("SELECT payment_json AS j FROM invoices WHERE id = ?", r)?.j || "{}");
    assert.deepEqual([p.lockAwareReturn, p.heldCutItems, p.heldLegacy], [undefined, undefined, undefined], `alış iadesine işaret / kayıt yazılmaz: ${JSON.stringify(p)}`);
    const okuS = async () => {
      const acc = (await okOf("tedarikçi", api.get(`/api/workspace/accounts/${S}`))).totals;
      const inv = await okOf("alış", api.get(`/api/workspace/invoices/${a.id}`));
      return { bakiye: kurus(acc.balance), acik: kurus(inv.remaining ?? inv.totals?.remaining ?? inv.open) };
    };
    const once = await okuS();
    t.diagnostic(`alış: ${JSON.stringify(once)}`);
    assert.equal(once.bakiye, -60000, `tedarikçi bakiyesi ${JSON.stringify(once)}`);
    await lockTo(api, "");
    await lockTo(api, "2026-12-31");
    assert.deepEqual(await okuS(), once, "kilit kaldır / koy alış tarafını değiştirmez");
  });
  cell("(KH5) B 254 (4) — kilit altında iade 300'ün 200'ü BANKADAN (havale) geri ödenir: kayıt t1 100; kart 900 / 100 / 800, 15.02 gecikmiş 1.200, bakiye 1.800 — nakit geri ödemeli eşiyle AYNI; kaldır → kart 800", async (api, store, t) => {
    await api.post("/api/workspace/bank/setup/dismiss", {});
    const banka = await okOf("banka hesabı", api.post("/api/workspace/bank/accounts", { bankName: "Ziraat Bankası", name: "Ana TL Hesabı", kind: "demand", currency: "TRY", iban: ZIRAAT_IBAN, opening: { date: "2026-10-01", amount: "100.000", confirmed: true } }));
    const sonuc = {};
    const yollar = [["nakit", { method: "cash" }], ["banka", { method: "bank", bankAccountId: banka.id }]];
    const kurulan = {};
    for (const [ad] of yollar) kurulan[ad] = await kur(api, { ad: `P1 KH5 ${ad}`, diger: 1000, yalnizD: true }); // belge sırası: önce iki D (01.11), sonra iki F (01.12)
    for (const [ad] of yollar) kurulan[ad] = await kur(api, { ad: `P1 KH5 ${ad}`, once: kurulan[ad] });
    await lockTo(api, "2026-12-31");
    for (const [ad, yol] of yollar) {
      const ids = kurulan[ad];
      const r = (await okOf(`iade (${ad} geri ödeme 200)`, api.post("/api/workspace/invoices", { kind: "sale_return", accountId: ids.C, originalId: ids.F, issueDate: "2027-01-10", lines: [{ originLineId: ids.line, qty: 1 }], payment: { cash: [{ amount: "200", ...yol }], cheques: [], endorse: [], rest: "none" }, force: true, cashForce: true }))).id;
      const kayit = JSON.parse(store.get("SELECT payment_json AS j FROM invoices WHERE id = ?", r)?.j || "{}").heldCutItems?.[ids.P] || [];
      sonuc[ad] = { ids, kayit: kayit.map(row => `${row.dueDate}:${kurus(row.take)}`).join(" "), ...(await oku(api, store, ids)) };
    }
    t.diagnostic(JSON.stringify(Object.fromEntries(Object.entries(sonuc).map(([k, v]) => [k, { ...v, ids: undefined }]))));
    for (const ad of ["nakit", "banka"]) {
      const v = sonuc[ad];
      assert.deepEqual([v.kayit, v.toplam, v.acikTaksit, v.kalan, v.bakiye, v.gecikmis], ["2027-02-01:10000", 90000, "2027-02-01:20000 2027-03-01:30000 2027-04-01:30000", 80000, 180000, 120000], `${ad} ${JSON.stringify(v)}`);
    }
    await lockTo(api, "");
    for (const ad of ["nakit", "banka"]) {
      const v = await oku(api, store, sonuc[ad].ids);
      assert.deepEqual([v.toplam, v.acikTaksit, v.gecikmis], [80000, "2027-02-01:20000 2027-03-01:30000 2027-04-01:30000", 120000], `kaldır ${ad} ${JSON.stringify(v)}`);
    }
  });
});
