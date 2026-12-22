// 2.5.3 P1c — B 259'un DEVİRLİ kartı (girdi §4; P1 raporu §11 (4): "devirli kartlar keptPlanIds'te yok → Cari Listesi planOwnRemaining devirli kartta 2.5.2 hesabı"). İlke: devirli = devirsiz
// (BM-UD4586-DVR-1 = A). Yeniden üretim denemesi: devirsiz sunucu + programın KENDİ devriyle devirli kopyası (test/p1-devirli-253 ile aynı kurgu ve yardımcılar), AYNI işlemler; okunan:
// Cari Listesi satırı (planRemaining = ekrandaki "Taksitten Kalan", planOwnRemaining = kartın kendi kalanı), kart listesi satırı (Toplam / Ödenen / Kalan), kart penceresi.
// Beklenen: devirsizin sayıları (kilit altında iade 300 → kartın kendi kalanı = Taksitten Kalan; KH3 ile aynı ölçü) ve devirli = devirsiz; koddan türetilmedi.
// DERS 59 — hangi yanlış kod bu testi geçerdi? Devirli kartta tutulan payı bilmeyen liste (B 259'un devirli boşluğu) planOwnRemaining'i devirsizden 300 büyük okur → kırmızı;
//   payı iki kez düşen liste 300 küçük okur → kırmızı. Ekrandaki Taksitten Kalan (planRemaining) kuyruktan geldiği için iki dosyada aynı olmalı — ayrıca karşılaştırılır.
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { boot } from "./banka-210-ortak.mjs";
import { K as KESIM } from "./fixtures/devir-d4b1-ortak.mjs";
import { devirliKur } from "./fixtures/devir-d4a-yeni-yil.mjs";
import { removeTestDir } from "./helpers.mjs";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const NOW = { time: "2027-02-15T10:00:00+03:00", fixed: true };
const CARI = "P1c B259 Devirli";
const kurus = value => Math.round((Number(value) || 0) * 100);
const pay = { cash: [], cheques: [], endorse: [], rest: "open" };
const bekle = () => new Promise(resolve => setTimeout(resolve, 15));
const okOf = async (label, promise) => {
  const res = await promise;
  assert.ok(res.status >= 200 && res.status < 300, `${label}: ${res.status} ${JSON.stringify(res.data).slice(0, 400)}`);
  return res.data;
};
async function kur(api, { tahsil = [] } = {}) {
  const ids = {};
  ids.C = (await okOf("cari", api.post("/api/workspace/accounts", { name: CARI, type: "customer", registeredOn: "2026-10-01" }))).id;
  ids.D = (await okOf("D", api.post("/api/workspace/invoices", { kind: "sale", accountId: ids.C, issueDate: "2026-11-01", lines: [{ name: "Eski Hizmet", qty: 1, unitPrice: 1000, discountRate: 0, vatRate: 0 }], payment: pay, force: true, cashForce: true }))).id;
  const f = await okOf("taksitli fatura", api.post("/api/workspace/invoices", {
    kind: "sale", accountId: ids.C, issueDate: "2026-12-01", lines: [{ name: "Hizmet", qty: 3, unitPrice: 300, discountRate: 0, vatRate: 0 }],
    payment: { ...pay, rest: "installments", installments: { count: 3, firstDue: "2027-02-01" } }, force: true, cashForce: true,
  }));
  ids.F = f.id;
  ids.P = f.planId || f.plan?.id;
  ids.line = f.lines?.[0]?.id || (await okOf("fatura", api.get(`/api/workspace/invoices/${ids.F}`))).lines[0].id;
  for (const [date, amount] of tahsil) await okOf("kart tahsilatı", api.post(`/api/workspace/plans/${ids.P}/entries`, { kind: "in", amount: String(amount), method: "cash", date, cashForce: true }));
  return ids;
}
async function iade(srv, ids, date, adet, devirli) {
  let originalId = ids.F;
  if (devirli) {
    const list = await okOf("iade arama", srv.api.get(`/api/workspace/invoices/returnable?side=sale&account=${ids.C}`));
    const hit = (list.invoices || []).find(row => row.id === `arsiv:${KESIM.slice(0, 4)}:${ids.F}`);
    assert.ok(hit, `arşivdeki fatura iade aramasında: ${JSON.stringify(list).slice(0, 300)}`);
    originalId = hit.id;
  }
  return (await okOf(`iade ${date}`, srv.api.post("/api/workspace/invoices", { kind: "sale_return", originalId, issueDate: date, lines: [{ originLineId: ids.line, qty: adet }], payment: {}, force: true, cashForce: true }))).id;
}
async function oku(srv, ids) {
  const list = await okOf("cari listesi", srv.api.get(`/api/workspace/accounts?q=${encodeURIComponent(CARI)}`));
  const row = (list.items || list.accounts || list.rows || []).find(item => item.id === ids.C);
  assert.ok(row, `cari listede: ${JSON.stringify(list).slice(0, 300)}`);
  const plans = await okOf("kart listesi", srv.api.get(`/api/workspace/plans?account=${ids.C}`));
  const kartSatir = (plans.items || plans.plans || plans.rows || []).find(item => item.id === ids.P);
  const plan = await okOf("kart", srv.api.get(`/api/workspace/plans/${ids.P}`));
  const totals = plan.totals || plan.plan?.totals || {};
  return {
    liste: { taksittenKalan: kurus(row.planRemaining), kendiKalan: kurus(row.planOwnRemaining), bakiye: kurus(row.balance) },
    kartListesi: kartSatir ? [kurus(kartSatir.totals?.total ?? kartSatir.total), kurus((kartSatir.totals?.paid || 0) + (kartSatir.totals?.returned || 0)), kurus(kartSatir.totals?.remaining)] : "okunamadı", // G1 madde 4 (S-K4B3-1 = C): iadenin kapattığı kısım Tahsil Edilen'den İade ile Kapanan'a geçti — kapanan = Tahsil Edilen + İade ile Kapanan (sayılar AYNEN; ayrım test/g1-iade-kapanan-253)
    kart: [kurus(totals.total), kurus((totals.paid || 0) + (totals.returned || 0)), kurus(totals.remaining)],
    kartKendi: [kurus(totals.ownPaid), kurus(totals.ownRemaining)],
  };
}
const cell = (name, opts, adim, check) => it(name, { timeout: 300_000 }, async t => {
  const side = await boot({ now: NOW });
  let dv = null;
  try {
    const ids = await kur(side.api, opts);
    const mahsup = await side.api.post("/api/workspace/tax/vat-offset", { month: "2026-12" });
    assert.ok(mahsup.status === 200 || (mahsup.status === 409 && mahsup.data?.code === "vat-offset-blocked"), `Aralık KDV mahsubu: ${mahsup.status} ${JSON.stringify(mahsup.data).slice(0, 300)}`);
    dv = await devirliKur(side, { K: KESIM, now: NOW });
    await bekle();
    await okOf("kilit", side.api.put("/api/admin/period-lock", { lockedUntil: KESIM, force: true }));
    await bekle();
    await adim(side, ids, false);
    await adim(dv, ids, true);
    const out = { devirsiz: await oku(side, ids), devirli: await oku(dv, ids) };
    t.diagnostic(JSON.stringify(out));
    check(out);
  } finally {
    await side.server.close().catch(() => {});
    if (dv) {
      await dv.server.close().catch(() => {});
      removeTestDir(dv.root);
    }
  }
});

describe("2.5.3 P1c — B 259 devirli kart: Cari Listesi / kart listesinde kartın kendi kalanı (devirli = devirsiz)", () => {
  cell("(B1) iade 300 (10.01, kilit altında): kartın kendi kalanı = Taksitten Kalan = 600; devirli = devirsiz", {}, async (srv, ids, devirli) => {
    await iade(srv, ids, "2027-01-10", 1, devirli);
  }, out => {
    assert.deepEqual([out.devirsiz.liste.taksittenKalan, out.devirsiz.liste.kendiKalan], [60000, 60000], `devirsiz: ${JSON.stringify(out)}`);
    assert.deepEqual(out.devirli, out.devirsiz, `devirli = devirsiz: ${JSON.stringify(out)}`);
  });
  cell("(B2) 10.12 kart tahsilatı 300 + iade 300 (10.01): kartın kendi kalanı = Taksitten Kalan = 300; devirli = devirsiz", { tahsil: [["2026-12-10", 300]] }, async (srv, ids, devirli) => {
    await iade(srv, ids, "2027-01-10", 1, devirli);
  }, out => {
    assert.deepEqual([out.devirsiz.liste.taksittenKalan, out.devirsiz.liste.kendiKalan], [30000, 30000], `devirsiz: ${JSON.stringify(out)}`);
    assert.deepEqual(out.devirli, out.devirsiz, `devirli = devirsiz: ${JSON.stringify(out)}`);
  });
});
