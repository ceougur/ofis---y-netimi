// 2.5.3 P1 — v2.5.1'in GERÇEK koduyla karşılaştırma (ders 5 / 40 kâhini (b); ders 23 — eski kod ayrı `git worktree` kopyasında koşar: aynı dosya v2.5.1 ağacına kopyalanır).
// Yalnız 2.5.1 ile KARŞILAŞTIRILABİLİR sayılar: kart penceresinin açık taksitleri (vade:kalan), faturanın açığı, cari bakiye, Gecikmiş Borç. Kilitli hâlde kartın Toplam'ı 2.5.1'den bilerek farklı
// (S-KS35-2 = A — kart küçülmez; 2.5.1 iadede keserdi) — okunmaz; kilitsiz hâlde Toplam 2.5.1 ile aynı olmalı (okunur).
// Beklenen: v2.5.1'de YEŞİL, t253-d3d'de (2.5.2 + Dalga 0) H1 / H2 / SA / KR'de BEKLENEN NEDENLE KIRMIZI (kalan iade en eski açığı kapatır: 15.02 gecikmiş 1.000; 02.02 gecikmiş 0), yeni kodda YEŞİL.
// Kurgular ve sayılar test/p1-iade-kesim-kaydi-253.test.mjs ile aynı (hayalet7 — BM-DKUD4586E-YU; k41-02 SA, k41-03 KR — KB-1 elle sayılar). DERS 59: oradaki tabloyla aynı.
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
const cell = (name, now, fn) => it(name, { timeout: 600_000 }, async t => {
  const tmpRoot = process.env.TMPDIR || tmpdir();
  mkdirSync(tmpRoot, { recursive: true });
  const root = mkdtempSync(path.join(tmpRoot, "p1-v251-"));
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


const kars = out => ({ acikTaksit: out.acikTaksit, f: out.f, bakiye: out.bakiye, gecikmis: out.gecikmis });
const H = { acikTaksit: "2027-02-01:30000 2027-04-01:30000", f: 60000, bakiye: 160000, gecikmis: 130000 };

describe("2.5.3 P1 — v2.5.1 ile aynı sonuç (iade yazıldığı anda kestiği taksitte kalır)", () => {
  cell("(V1) hayalet7 kilit dururken R1 iptal → 15.02: açık 01.02 + 01.04, gecikmiş 1.300; kaldır → aynı ve kart Toplam 600", SUBAT15, async (acik, t) => {
    await acik(async (api, store) => {
      const ids = await kur(api, { ad: "P1 V Hayalet7", diger: 1000 });
      await lockTo(api, "2026-12-31");
      await iade(api, ids, "2027-01-10");
      await iade(api, ids, "2027-01-20");
      await iptal(api, ids.R[0]);
      const a = await oku(api, store, ids);
      t.diagnostic(`kilitli iptal: ${JSON.stringify(a)}`);
      assert.deepEqual(kars(a), H, `kilit dururken R1 iptal ${JSON.stringify(a)}`);
      await lockTo(api, "");
      const b = await oku(api, store, ids);
      t.diagnostic(`kaldır: ${JSON.stringify(b)}`);
      assert.deepEqual({ ...kars(b), toplam: b.toplam }, { ...H, toplam: 60000 }, `kaldır ${JSON.stringify(b)}`);
    });
  });
  cell("(V2) hayalet7 kaldır → R1 iptal → 31.12 → kaldır: her adımda açık 01.02 + 01.04, gecikmiş 1.300", SUBAT15, async (acik, t) => {
    await acik(async (api, store) => {
      const ids = await kur(api, { ad: "P1 V Yol1", diger: 1000 });
      await lockTo(api, "2026-12-31");
      await iade(api, ids, "2027-01-10");
      await iade(api, ids, "2027-01-20");
      await lockTo(api, "");
      await iptal(api, ids.R[0]);
      for (const gun of [null, "2026-12-31", ""]) {
        if (gun !== null) await lockTo(api, gun);
        const out = await oku(api, store, ids);
        t.diagnostic(`${gun === null ? "iptal" : gun || "kaldır"}: ${JSON.stringify(out)}`);
        assert.deepEqual(kars(out), H, `${gun === null ? "iptal" : gun || "kaldır"} ${JSON.stringify(out)}`);
      }
    });
  });
  cell("(V3) k41-02 SA (kart tahsilatı iadeden önce, sonra silinir) → 02.02: açık 01.02 + 01.04, gecikmiş 300", SUBAT02, async (acik, t) => {
    await acik(async (api, store) => {
      const sa = await kur(api, { ad: "P1 V SA" });
      await lockTo(api, "2026-12-31");
      await kartTahsilat(api, sa, "2027-01-05", 300);
      const ta = sonTahsilat(store, sa);
      await iade(api, sa, "2027-01-10");
      await tahsilatSil(api, sa, ta);
      const out = await oku(api, store, sa);
      t.diagnostic(`SA: ${JSON.stringify(out)}`);
      assert.deepEqual(kars(out), { acikTaksit: "2027-02-01:30000 2027-04-01:30000", f: 60000, bakiye: 60000, gecikmis: 30000 }, `SA ${JSON.stringify(out)}`);
    });
  });
  cell("(V4) k41-03 KR (tahsilat, iade, kaldır, tahsilat sil, yeniden 31.12) → 02.02: açık 01.02 + 01.04, gecikmiş 300", SUBAT02, async (acik, t) => {
    await acik(async (api, store) => {
      const kr = await kur(api, { ad: "P1 V KR" });
      await lockTo(api, "2026-12-31");
      await kartTahsilat(api, kr, "2027-01-05", 300);
      const t1 = sonTahsilat(store, kr);
      await iade(api, kr, "2027-01-10");
      await lockTo(api, "");
      const k1 = await oku(api, store, kr);
      assert.deepEqual({ ...kars(k1), toplam: k1.toplam }, { acikTaksit: "2027-04-01:30000", f: 30000, bakiye: 30000, gecikmis: 0, toplam: 60000 }, `k1 ${JSON.stringify(k1)}`);
      await tahsilatSil(api, kr, t1);
      await lockTo(api, "2026-12-31");
      const k3 = await oku(api, store, kr);
      t.diagnostic(`k3: ${JSON.stringify(k3)}`);
      assert.deepEqual(kars(k3), { acikTaksit: "2027-02-01:30000 2027-04-01:30000", f: 60000, bakiye: 60000, gecikmis: 30000 }, `k3 ${JSON.stringify(k3)}`);
    });
  });
});
