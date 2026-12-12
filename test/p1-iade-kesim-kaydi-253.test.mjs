// 2.5.3 P1 — İadenin kestiği taksit kaydı (kesim kaydı: iade belgesinin ödeme alanı heldCutItems; routes/invoices.mjs captureHeld / relockOwnCards, lib/obligation-queue.mjs kayıtlı
// iadelerin dağıtımı, routes/plans.mjs shrinkListed / heldLedger).
// Kararlar (AYNEN, görev metni / girdi §6):
//   S-DKUD4586E-1 (2.5.3'te öneri A'nın kuralı — BM-SORU-40): "kalan iade 2.5.1'deki gibi yazıldığı anda kestiği taksite bağlı kalır (iade başına taksit kaydı; kilitli hâlin dağıtımı bu kayda göre)".
//   S-FARK251-1 = B (KULLANICI 11.12.2026 15:20 UTC, AYNEN: "B"): aynı aile — karttan tahsilat silme, kilit kaldırıp yeniden koyma, kilit kalkınca kart Toplam'ı → 2.5.3'te aynı kuralla.
//   S-KS35-2 = A: kilitten sonra yazılan bağlı iade kilitli dönemdeki taksitli faturanın KENDİ kartını küçültmez (kart 900 kalır).
//   KB-1 (cari kâhini bakımı 41, 'SÜRÜCÜ İÇİN' / 1.1 / 1.2): kayıt tek kaynak; dağıtım sırası kayıtlı iadeler → kendi kart tahsilatları → kaydı olmayan iade; iptal edilen iade kuyruktan çıkar,
//   öbürünün kaydı yerinde kalır; kilit kalkınca küçülme KAYITTAN; üç tetikleyicide kayıt DEĞİŞMEZ.
// Beklenen sayılar programın kodundan TÜRETİLMEDİ: hayalet7 (B 260; BM-DKUD4586E-YU — v2.5.1'in GERÇEK kodu: 15.02'de gecikmiş 1.300; 2.5.2 1.000) ve KB-1 kâhininin elle sayıları
// (girdi §10: k41-01 A3, k41-02 SA / SB / SC, k41-03 KR; k40-22 PK3). v2.5.1'in gerçek kodunda aynı kurgular ayrıca test/p1-v251-karsilastirma-253.test.mjs'te.
// Veri: D (eski borç, açık hesap satış) 01.11.2026 1.000 · F 01.12.2026 900 = 3 × 300 ('Bu Satışı Taksitlendir'; t1 01.02, t2 01.03, t3 01.04.2027) · Dönem Kilidi 31.12.2026 · iadeler F'ye bağlı,
// 1 adet (300). Bugün sahte ve sabit (ders 13 / 22): 15.02.2027 (t1 ile t2 vadeleri ARASI) ya da 02.02.2027 (t1 vadesinin ERTESİ). Sayılar veri tabanından ve yanıt gövdesinden (ders 3, 12).
// DERS 59 — hangi yanlış kod bu testi geçerdi?
//   H1 / H2 (hayalet7): kalan iadeyi o anki EN ESKİ açığa veren kod (2.5.2; mutant a/b) → açık 01.03 + 01.04, 15.02 gecikmiş 1.000 (kırmızı; doğrusu 01.02 + 01.04, 1.300). 'Tarih yerine
//      vade' ya da 'iade gününe göre' okuyan kod da 01.02'yi kapatır (R2 10.01 sonrası en eski açık) → 1.000. Yuvarlama: kuruşsuz tutarlar; ayırt eden taksit vadesi. Kilit kalkınca KAYITTAN
//      değil en eskiden küçülten kod → taksitler 01.03 + 01.04 (kırmızı; doğrusu 01.02 + 01.04). Kaydı iptalde yeniden yazan (mutant b) → kayıt 01.02 (kırmızı — kayıt doğrudan okunur).
//   H3 (SA — iadeden ÖNCE yazılmış kart tahsilatı silinir): silmede kaydı yeniden kuran (mutant c) ya da en eski açığa dağıtan kod → iade t1'e, açık t2 + t3, 02.02 gecikmiş 0 (kırmızı; doğrusu 300).
//      SC (kayıtlı iade tahsilattan önce): tahsilatı kayıtlı iadeden ÖNCE dağıtan kod 02.02'de aynı gecikmişi verir (1.000) — SC yalnız "kayıt t1" satırıyla ayırt eder (kayıt doğrudan okunur).
//   H4 (KR — kilit kaldır, tahsilat sil, yeniden koy): yeniden konunca iadeyi en eski açığa veren kod → açık t2 + t3, gecikmiş 0 (kırmızı; doğrusu t1 + t3, 300); kaldırmada kayıttan değil en
//      eskiden kesen kod k1'de AYNI sayıyı verir (tahsilat t1'de) — ayırt eden H1'in kaldırma adımı.
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, rmSync } from "node:fs";
import path from "node:path";
import { tmpdir } from "node:os";
import { describe, it } from "node:test";
import { CURRENT, bootVersion } from "./guvenilirlik/surumler.mjs";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const SUBAT15 = { time: "2027-02-15T10:00:00+03:00", fixed: true };
const SUBAT02 = { time: "2027-02-02T10:00:00+03:00", fixed: true };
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
const sale = (api, C, date, amount) =>
  okOf(`fatura ${date}`, api.post("/api/workspace/invoices", { kind: "sale", accountId: C, issueDate: date, lines: [{ name: "Eski Hizmet", qty: 1, unitPrice: amount, discountRate: 0, vatRate: 0 }], payment: { ...pay }, force: true, cashForce: true }));
async function kur(api, { ad, diger = 0 }) {
  const ids = { R: [] };
  ids.C = (await okOf("cari", api.post("/api/workspace/accounts", { name: ad, type: "customer", registeredOn: "2026-09-01" }))).id;
  if (diger) ids.D = (await sale(api, ids.C, "2026-11-01", diger)).id;
  const f = await okOf("taksitli fatura", api.post("/api/workspace/invoices", {
    kind: "sale", accountId: ids.C, issueDate: "2026-12-01", lines: [{ name: "Hizmet", qty: 3, unitPrice: 300, discountRate: 0, vatRate: 0 }],
    payment: { ...pay, rest: "installments", installments: { count: 3, firstDue: "2027-02-01" } }, force: true, cashForce: true,
  }));
  ids.F = f.id;
  ids.P = f.planId || f.plan?.id;
  assert.ok(ids.P, "faturanın kendi kartı açıldı");
  ids.line = f.lines?.[0]?.id || (await okOf("fatura", api.get(`/api/workspace/invoices/${ids.F}`))).lines[0].id;
  return ids;
}
const iade = async (api, ids, date) => {
  const id = (await okOf(`iade ${date}`, api.post("/api/workspace/invoices", { kind: "sale_return", accountId: ids.C, originalId: ids.F, issueDate: date, lines: [{ originLineId: ids.line, qty: 1 }], payment: {}, force: true, cashForce: true }))).id;
  ids.R.push(id);
  return id;
};
const iptal = (api, id) => okOf("iade iptal", api.post(`/api/workspace/invoices/${id}/cancel`, { reason: "deneme" }));
const kartTahsilat = async (api, ids, date, amount) => (await okOf(`kart tahsilatı ${date}`, api.post(`/api/workspace/plans/${ids.P}/entries`, { kind: "in", amount: String(amount), method: "cash", date, cashForce: true }))).entry?.id;
const tahsilatSil = (api, ids, entryId) => okOf("kart tahsilatı sil", api.del(`/api/workspace/plans/${ids.P}/entries/${entryId}`));
const sonTahsilat = (store, ids) => store.get("SELECT id FROM plan_entries WHERE plan_id = ? ORDER BY rowid DESC LIMIT 1", ids.P)?.id;
// Okuma: veri tabanı (kartın toplamı, taksitleri) + kart penceresi (açık taksitler) + fatura + cari kartı (bakiye, gecikmiş).
async function oku(api, store, ids) {
  const plan = await okOf("kart", api.get(`/api/workspace/plans/${ids.P}`));
  const items = plan.items || plan.plan?.items || [];
  const totals = plan.totals || plan.plan?.totals || {};
  const inv = await okOf("fatura", api.get(`/api/workspace/invoices/${ids.F}`));
  const acc = (await okOf("cari", api.get(`/api/workspace/accounts/${ids.C}`))).totals;
  return {
    toplam: kurus(store.get("SELECT total FROM plans WHERE id = ?", ids.P)?.total),
    taksit: store.all("SELECT due_date AS d, amount FROM plan_items WHERE plan_id = ? ORDER BY due_date, seq", ids.P).map(row => `${row.d}:${kurus(row.amount)}`).join(" "),
    acikTaksit: items.filter(item => kurus(item.remaining) > 0).map(item => `${item.dueDate}:${kurus(item.remaining)}`).join(" "),
    kalan: kurus(totals.remaining),
    f: kurus("ownOpen" in inv ? inv.ownOpen : inv.open),
    bakiye: kurus(acc.balance),
    gecikmis: kurus(acc.overdueDebt),
  };
}
// Kesim kaydı (iadenin yazıldığı anda kestiği): vade:kuruş listesi; kayıt yoksa null.
const kayit = (store, ids, returnId) => {
  const raw = store.get("SELECT json_extract(payment_json, '$.heldCutItems') AS v FROM invoices WHERE id = ?", returnId)?.v;
  const list = raw ? JSON.parse(raw)[ids.P] : null;
  return Array.isArray(list) ? list.map(row => `${row.dueDate}:${kurus(row.take)}`).join(" ") : null;
};
const cell = (name, now, fn) => it(name, { timeout: 600_000 }, async t => {
  const tmpRoot = process.env.TMPDIR || tmpdir();
  mkdirSync(tmpRoot, { recursive: true });
  const root = mkdtempSync(path.join(tmpRoot, "p1-kesim-"));
  const dirs = { dataDir: path.join(root, "data"), backupDir: path.join(root, "backups") };
  const acik = async run => {
    const a = await bootVersion(CURRENT, { ...dirs, now, integrityScan: false });
    try {
      return await run(await a.login(), a.app.store, a.app);
    } finally {
      await a.close();
    }
  };
  try {
    await fn(acik, t);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

// Beklenen (kuruş). hayalet7: D 1.000, F 3 × 300, kart tahsilatı yok, R1 10.01, R2 20.01 (1'er adet), R1 iptal.
const H_KILITLI = { toplam: 90000, taksit: "2027-02-01:30000 2027-03-01:30000 2027-04-01:30000", acikTaksit: "2027-02-01:30000 2027-04-01:30000", kalan: 60000, f: 60000, bakiye: 160000, gecikmis: 130000 };
const H_KILITSIZ = { ...H_KILITLI, toplam: 60000, taksit: "2027-02-01:30000 2027-04-01:30000" };

describe("2.5.3 P1 — iade yazıldığı anda kestiği taksitleri tutar (S-DKUD4586E-1 öneri A, S-FARK251-1 = B)", () => {
  cell("(H1) hayalet7 kilit hiç değişmeden: R1 iptal → kalan R2 yazıldığı andaki taksitte (01.03) kalır; 15.02 gecikmiş 1.300; kaldır → kart kayıttan küçülür; 31.12 → geri; kayıt hiç değişmez", SUBAT15, async (acik, t) => {
    await acik(async (api, store) => {
      const ids = await kur(api, { ad: "P1 Hayalet7 Kilitli", diger: 1000 });
      await lockTo(api, "2026-12-31");
      const r1 = await iade(api, ids, "2027-01-10");
      assert.equal(kayit(store, ids, r1), "2027-02-01:30000", "R1 yazıldığı anda t1'i keser");
      const r2 = await iade(api, ids, "2027-01-20");
      assert.equal(kayit(store, ids, r2), "2027-03-01:30000", "R2 yazıldığı anda t2'yi keser (t1 R1'in)");
      await iptal(api, r1);
      const sonra = await oku(api, store, ids);
      t.diagnostic(`R1 iptal: ${JSON.stringify(sonra)}`);
      assert.deepEqual(sonra, H_KILITLI, `kilit dururken R1 iptal ${JSON.stringify(sonra)}`);
      assert.equal(kayit(store, ids, r2), "2027-03-01:30000", "iptal R2'nin kaydını değiştirmez");
      await lockTo(api, "");
      const kaldir = await oku(api, store, ids);
      t.diagnostic(`kaldır: ${JSON.stringify(kaldir)}`);
      assert.deepEqual(kaldir, H_KILITSIZ, `kaldır: kart R2'nin kaydından (01.03) küçülür ${JSON.stringify(kaldir)}`);
      assert.equal(kayit(store, ids, r2), "2027-03-01:30000", "kilit kaldırma kaydı değiştirmez");
      await lockTo(api, "2026-12-31");
      const geri = await oku(api, store, ids);
      t.diagnostic(`31.12: ${JSON.stringify(geri)}`);
      assert.deepEqual(geri, H_KILITLI, `yeniden 31.12 ${JSON.stringify(geri)}`);
      assert.equal(kayit(store, ids, r2), "2027-03-01:30000", "yeniden kilit kaydı değiştirmez");
      return ids;
    });
  });
  cell("(H2) hayalet7 kaldır → R1 iptal → 31.12 → kaldır: her adımda açık 01.02 + 01.04 ve 15.02 gecikmiş 1.300 (2.5.1 ile aynı); kapat → aç aynı", SUBAT15, async (acik, t) => {
    const ids = await acik(async (api, store) => {
      const ids = await kur(api, { ad: "P1 Hayalet7 Yol1", diger: 1000 });
      await lockTo(api, "2026-12-31");
      await iade(api, ids, "2027-01-10");
      await iade(api, ids, "2027-01-20");
      await lockTo(api, "");
      await iptal(api, ids.R[0]);
      const a = await oku(api, store, ids);
      t.diagnostic(`kaldır → R1 iptal: ${JSON.stringify(a)}`);
      assert.deepEqual(a, H_KILITSIZ, `kaldır → R1 iptal ${JSON.stringify(a)}`);
      await lockTo(api, "2026-12-31");
      const b = await oku(api, store, ids);
      t.diagnostic(`→ 31.12: ${JSON.stringify(b)}`);
      assert.deepEqual(b, H_KILITLI, `→ 31.12 ${JSON.stringify(b)}`);
      await lockTo(api, "");
      const c = await oku(api, store, ids);
      t.diagnostic(`→ kaldır: ${JSON.stringify(c)}`);
      assert.deepEqual(c, H_KILITSIZ, `→ kaldır ${JSON.stringify(c)}`);
      assert.equal(kayit(store, ids, ids.R[1]), "2027-03-01:30000", "R2'nin kaydı hiç değişmedi");
      return ids;
    });
    await acik(async (api, store) => {
      const out = await oku(api, store, ids);
      assert.deepEqual(out, H_KILITSIZ, `kapat → aç ${JSON.stringify(out)}`);
    });
  });
  cell("(H3) k41-02: kart tahsilatı silinir — SA (tahsilat iadeden önce: kayıt t2, silince t1 açık, 02.02 gecikmiş 300), SB (sonra: kayıt t1), SC (kayıtlı iade tahsilattan önce)", SUBAT02, async (acik, t) => {
    await acik(async (api, store) => {
      const sc = await kur(api, { ad: "P1 SC", diger: 1000 });
      const sa = await kur(api, { ad: "P1 SA" });
      const sb = await kur(api, { ad: "P1 SB" });
      await lockTo(api, "2026-12-31");
      await kartTahsilat(api, sa, "2027-01-05", 300);
      const ta = sonTahsilat(store, sa);
      await iade(api, sa, "2027-01-10");
      await iade(api, sb, "2027-01-10");
      await iade(api, sc, "2027-01-10");
      assert.equal(kayit(store, sa, sa.R[0]), "2027-03-01:30000", "SA: iade yazıldığında t1 tahsilatla kapalı → kayıt t2");
      assert.equal(kayit(store, sb, sb.R[0]), "2027-02-01:30000", "SB: kayıt t1");
      assert.equal(kayit(store, sc, sc.R[0]), "2027-02-01:30000", "SC: kayıt t1");
      await tahsilatSil(api, sa, ta);
      await kartTahsilat(api, sb, "2027-01-20", 300);
      const tb = sonTahsilat(store, sb);
      await kartTahsilat(api, sc, "2027-01-20", 300);
      await tahsilatSil(api, sb, tb);
      const A = await oku(api, store, sa);
      const B = await oku(api, store, sb);
      const C = await oku(api, store, sc);
      t.diagnostic(`SA ${JSON.stringify(A)} · SB ${JSON.stringify(B)} · SC ${JSON.stringify(C)}`);
      assert.deepEqual([A.acikTaksit, A.bakiye, A.gecikmis, A.f, A.toplam], ["2027-02-01:30000 2027-04-01:30000", 60000, 30000, 60000, 90000], `SA ${JSON.stringify(A)}`);
      assert.deepEqual([B.acikTaksit, B.bakiye, B.gecikmis, B.f], ["2027-03-01:30000 2027-04-01:30000", 60000, 0, 60000], `SB ${JSON.stringify(B)}`);
      assert.deepEqual([C.acikTaksit, C.bakiye, C.gecikmis, C.f], ["2027-04-01:30000", 130000, 100000, 30000], `SC ${JSON.stringify(C)}`);
      assert.equal(kayit(store, sa, sa.R[0]), "2027-03-01:30000", "SA: tahsilat silme kaydı değiştirmez");
      assert.equal(kayit(store, sb, sb.R[0]), "2027-02-01:30000", "SB: tahsilat silme kaydı değiştirmez");
    });
  });
  cell("(H4) k41-03 KR: tahsilat t1, iade (kayıt t2), kilit kaldır (kart kayıttan 600), tahsilat sil, yeniden 31.12 → kart 900, açık t1 + t3, 02.02 gecikmiş 300", SUBAT02, async (acik, t) => {
    await acik(async (api, store) => {
      const kr = await kur(api, { ad: "P1 KR" });
      await lockTo(api, "2026-12-31");
      await kartTahsilat(api, kr, "2027-01-05", 300);
      const t1 = sonTahsilat(store, kr);
      await iade(api, kr, "2027-01-10");
      assert.equal(kayit(store, kr, kr.R[0]), "2027-03-01:30000", "KR: kayıt t2");
      await lockTo(api, "");
      const k1 = await oku(api, store, kr);
      t.diagnostic(`k1 ${JSON.stringify(k1)}`);
      assert.deepEqual([k1.toplam, k1.taksit, k1.acikTaksit, k1.kalan, k1.f, k1.bakiye, k1.gecikmis], [60000, "2027-02-01:30000 2027-04-01:30000", "2027-04-01:30000", 30000, 30000, 30000, 0], `k1 ${JSON.stringify(k1)}`);
      await tahsilatSil(api, kr, t1);
      const k2 = await oku(api, store, kr);
      t.diagnostic(`k2 ${JSON.stringify(k2)}`);
      assert.deepEqual([k2.acikTaksit, k2.kalan, k2.bakiye, k2.gecikmis], ["2027-02-01:30000 2027-04-01:30000", 60000, 60000, 30000], `k2 ${JSON.stringify(k2)}`);
      await lockTo(api, "2026-12-31");
      const k3 = await oku(api, store, kr);
      t.diagnostic(`k3 ${JSON.stringify(k3)}`);
      assert.deepEqual([k3.toplam, k3.acikTaksit, k3.kalan, k3.bakiye, k3.gecikmis], [90000, "2027-02-01:30000 2027-04-01:30000", 60000, 60000, 30000], `k3 ${JSON.stringify(k3)}`);
      assert.equal(kayit(store, kr, kr.R[0]), "2027-03-01:30000", "KR: kayıt hiç değişmedi");
    });
  });
});
