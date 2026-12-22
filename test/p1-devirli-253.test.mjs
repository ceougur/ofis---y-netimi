// 2.5.3 P1 — DEVİRLİ dosyada iadenin kesim kaydı ve K8 (B 261). İlke: devirli = devirsiz (BM-UD4586-DVR-1 = A — "kuralına giren iade, faturanın yeni yıla taşınan KENDİ kartının açık
// taksitlerini devirsizdeki AYNI kuralla kapatır"; S-D4A11-3 = A emsali). Kararlar (AYNEN, girdi §3 / §6): S-DKUD4586E-1 öneri A ("kalan iade yazıldığı anda kestiği taksite bağlı kalır"),
// S-FARK251-1 = B (tahsilat silme aynı kuralla), BM-UD4586E-K8 (K8: kartın kendi kalanı = toplam − tutulan pay − net kart tahsilatı), B 261 (BAŞ MİMAR KARARI, dk-ud4586e B-1: "Devirli
// dosyada K8 uygulanmıyor: kartın kendi kalanını aşan tahsilat kabul ediliyor, fazlası müşterinin eski borcunu kapatıyor").
// Kurgu (test/ud4586c-devirli-iade-252 ile aynı düzen): cari 01.10.2026; D 01.11.2026 1.000 (eski borç); F 01.12.2026 900 = kendi kartı 3 × 300 (01.02 / 01.03 / 01.04.2027); programın
// takaslı devri (K 31.12.2026); devirsiz eşte Dönem Kilidi K; iadeler kilitten sonra. Bugün 15.02.2027 (sahte, sabit). Devirli dosya devirsizin kopyasından programın KENDİ devriyle kurulur.
// Beklenen sayılar devirsizin kâhin / v2.5.1 sayıları (hayalet7 B 260: 15.02 gecikmiş 1.300; k41-02 SA) ve devirli = devirsiz; koddan türetilmedi.
// DERS 59 — hangi yanlış kod bu testi geçerdi?
//   DV1 (K8): devirli kartta tutulan payı bilmeyen kod (t253-d3d) 600 TL'yi kabul eder (devirsiz 'plan-overpay') → kırmızı; payı iki kez düşen kod 300 TL'yi de reddeder → kırmızı.
//   DV2 (hayalet7): arşivdeki faturaya yazılan iadeye kayıt yazmayan kod kalan iadeyi en eski açığa verir → devirli açık 01.03 + 01.04, gecikmiş 1.000 (devirsiz 1.300) → kırmızı.
//   DV3 (SA): kaydı olmayan devirli iade tahsilat silinince t1'e geçer → açık t2 + t3, gecikmiş 1.000 → kırmızı (doğrusu t1 + t3, 1.300).
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { boot } from "./banka-210-ortak.mjs";
import { K as KESIM } from "./fixtures/devir-d4b1-ortak.mjs";
import { devirliKur } from "./fixtures/devir-d4a-yeni-yil.mjs";
import { removeTestDir } from "./helpers.mjs";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const NOW = { time: "2027-02-15T10:00:00+03:00", fixed: true };
const CARI = "P1 Devirli Kesim";
const kurus = value => Math.round((Number(value) || 0) * 100);
const pay = { cash: [], cheques: [], endorse: [], rest: "open" };
const bekle = () => new Promise(resolve => setTimeout(resolve, 15));
const okOf = async (label, promise) => {
  const res = await promise;
  assert.ok(res.status >= 200 && res.status < 300, `${label}: ${res.status} ${JSON.stringify(res.data).slice(0, 400)}`);
  return res.data;
};
async function kur(api, { diger = 1000, tahsil = [] } = {}) {
  const ids = {};
  ids.C = (await okOf("cari", api.post("/api/workspace/accounts", { name: CARI, type: "customer", registeredOn: "2026-10-01" }))).id;
  if (diger) ids.D = (await okOf("D", api.post("/api/workspace/invoices", { kind: "sale", accountId: ids.C, issueDate: "2026-11-01", lines: [{ name: "Eski Hizmet", qty: 1, unitPrice: diger, discountRate: 0, vatRate: 0 }], payment: pay, force: true, cashForce: true }))).id;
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
const tahsilat = (srv, ids, date, amount) => srv.api.post(`/api/workspace/plans/${ids.P}/entries`, { kind: "in", amount: String(amount), method: "cash", date, cashForce: true });
const sonTahsilat = (srv, ids) => srv.store.get("SELECT id FROM plan_entries WHERE plan_id = ? AND opening = 0 ORDER BY rowid DESC LIMIT 1", ids.P)?.id;
async function oku(srv, ids) {
  const plan = await okOf("kart", srv.api.get(`/api/workspace/plans/${ids.P}`));
  const totals = plan.totals || plan.plan?.totals || {};
  const items = plan.items || plan.plan?.items || [];
  const acc = (await okOf("cari", srv.api.get(`/api/workspace/accounts/${ids.C}`))).totals;
  return {
    kart: [kurus(totals.total), kurus((totals.paid || 0) + (totals.returned || 0)), kurus(totals.remaining)], // G1 madde 4 (S-K4B3-1 = C): iadenin kapattığı kısım Tahsil Edilen'den İade ile Kapanan'a geçti — kapanan = Tahsil Edilen + İade ile Kapanan (sayılar AYNEN; ayrım test/g1-iade-kapanan-253)
    acikTaksit: items.filter(item => kurus(item.remaining) > 0).map(item => `${item.dueDate}:${kurus(item.remaining)}`).join(" "),
    bakiye: kurus(acc.balance),
    gecikmis: kurus(acc.overdueDebt),
  };
}
const kayit = (srv, ids, R) => {
  const raw = srv.store.get("SELECT json_extract(payment_json, '$.heldCutItems') AS v FROM invoices WHERE id = ?", R)?.v;
  const list = raw ? JSON.parse(raw)[ids.P] : null;
  return Array.isArray(list) ? list.map(row => `${row.dueDate}:${kurus(row.take)}`).join(" ") : null;
};
// Hücre: devirsiz sunucu + programın devriyle devirli kopyası; adim(srv, devirli) iki dosyada da AYNI işlemleri yapar.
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
    const sonuc = { devirsiz: await adim(side, ids, false), devirli: await adim(dv, ids, true) };
    const out = { devirsiz: await oku(side, ids), devirli: await oku(dv, ids), sonuc };
    t.diagnostic(JSON.stringify(out));
    await check(out, { side, dv, ids });
    // G1 madde 4 (S-K4B3-1 = C): Tahsil Edilen / İade ile Kapanan ayrımı da devirli = devirsiz (kart penceresi).
    const ayrim = async srv => {
      const plan = await okOf("kart", srv.api.get(`/api/workspace/plans/${ids.P}`));
      const totals = plan.totals || plan.plan?.totals || {};
      return [kurus(totals.paid), kurus(totals.returned), (plan.returnRows || []).map(row => `${row.no}:${kurus(row.amount)}`).join(" ")];
    };
    const ayrimDevirsiz = await ayrim(side);
    t.diagnostic(`G1 ayrım devirsiz ${JSON.stringify(ayrimDevirsiz)}`);
    assert.deepEqual(await ayrim(dv), ayrimDevirsiz, "Tahsil Edilen / İade ile Kapanan / iade satırları devirli = devirsiz");
  } finally {
    await side.server.close().catch(() => {});
    if (dv) {
      await dv.server.close().catch(() => {});
      removeTestDir(dv.root);
    }
  }
});

describe("2.5.3 P1 — devirli dosyada kesim kaydı ve K8 (devirli = devirsiz)", () => {
  cell("(DV1) B 261 — K2: 10.12 kart tahsilatı 300, iade 300 (10.01): kartın kendi kalanı 300 → 600 TL 'plan-overpay', 300 TL kabul; sonra kart 900 / 900 / 0, bakiye 1.000 (devirli = devirsiz)", { tahsil: [["2026-12-10", 300]] }, async (srv, ids, devirli) => {
    await iade(srv, ids, "2027-01-10", 1, devirli);
    const fazla = await tahsilat(srv, ids, "2027-02-10", 600);
    const kalan = await tahsilat(srv, ids, "2027-02-10", 300);
    return [fazla.status === 200 ? "kabul" : fazla.data?.code || fazla.code, kalan.status === 200 ? "kabul" : kalan.data?.code || kalan.code];
  }, out => {
    assert.deepEqual(out.sonuc.devirsiz, ["plan-overpay", "kabul"], `devirsiz: ${JSON.stringify(out)}`);
    assert.deepEqual(out.sonuc.devirli, out.sonuc.devirsiz, `devirli K8 devirsizle aynı: ${JSON.stringify(out)}`);
    const beklenen = { kart: [90000, 90000, 0], acikTaksit: "", bakiye: 100000, gecikmis: 100000 };
    assert.deepEqual({ ...out.devirsiz, sonuc: undefined }, { ...beklenen, sonuc: undefined }, `devirsiz: ${JSON.stringify(out)}`);
    assert.deepEqual(out.devirli, out.devirsiz, `devirli = devirsiz: ${JSON.stringify(out)}`);
  });
  cell("(DV2) hayalet7 devirli: R1 10.01, R2 20.01, R1 iptal → R2 yazıldığı andaki taksitte (01.03); açık 01.02 + 01.04, 15.02 gecikmiş 1.300 (devirli = devirsiz)", {}, async (srv, ids, devirli) => {
    const r1 = await iade(srv, ids, "2027-01-10", 1, devirli);
    const r2 = await iade(srv, ids, "2027-01-20", 1, devirli);
    await okOf("iade iptal", srv.api.post(`/api/workspace/invoices/${r1}/cancel`, { reason: "deneme" }));
    return { r2: kayit(srv, ids, r2) };
  }, out => {
    const beklenen = { kart: [90000, 30000, 60000], acikTaksit: "2027-02-01:30000 2027-04-01:30000", bakiye: 160000, gecikmis: 130000 };
    assert.deepEqual(out.devirsiz, beklenen, `devirsiz: ${JSON.stringify(out)}`);
    assert.deepEqual(out.devirli, beklenen, `devirli: ${JSON.stringify(out)}`);
    assert.deepEqual([out.sonuc.devirsiz.r2, out.sonuc.devirli.r2], ["2027-03-01:30000", "2027-03-01:30000"], `R2'nin kaydı t2: ${JSON.stringify(out.sonuc)}`);
  });
  cell("(DV3) k41-02 SA devirli: kart tahsilatı 05.01 300, iade 10.01 (kayıt t2), tahsilat silinir → açık t1 + t3, 15.02 gecikmiş 1.300 (devirli = devirsiz)", {}, async (srv, ids, devirli) => {
    await okOf("kart tahsilatı", tahsilat(srv, ids, "2027-01-05", 300));
    const entry = sonTahsilat(srv, ids);
    const r = await iade(srv, ids, "2027-01-10", 1, devirli);
    await okOf("tahsilat sil", srv.api.del(`/api/workspace/plans/${ids.P}/entries/${entry}`));
    return { r: kayit(srv, ids, r) };
  }, out => {
    const beklenen = { kart: [90000, 30000, 60000], acikTaksit: "2027-02-01:30000 2027-04-01:30000", bakiye: 160000, gecikmis: 130000 };
    assert.deepEqual(out.devirsiz, beklenen, `devirsiz: ${JSON.stringify(out)}`);
    assert.deepEqual(out.devirli, beklenen, `devirli: ${JSON.stringify(out)}`);
    assert.deepEqual([out.sonuc.devirsiz.r, out.sonuc.devirli.r], ["2027-03-01:30000", "2027-03-01:30000"], `kayıt t2: ${JSON.stringify(out.sonuc)}`);
  });
});
