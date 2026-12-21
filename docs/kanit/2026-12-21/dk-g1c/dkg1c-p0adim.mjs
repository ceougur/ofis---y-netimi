// dk-g1c (e) — P0 ayrımının karar metinlerinden bağımsız beklentisi, programın çıktısıyla: kendi fatura kartı 3 × 300 (fatura 01.12.2026), kart tahsilatı 300 (10.12),
// kilit 31.12, kilitten SONRA iade 300 (10.01); kilit 31.12 → 30.11 → kaldır → 31.12. Kilitsiz iadeli kart E (fatura 01.12, tahsilat 300, iade 05.01 kilit YOKKEN).
// Beklenen (karar metinlerinden, kodu görmeden): S-K4B3-1 = C — Tahsil Edilen yalnız para (300), iade ayrı İade ile Kapanan; BM-K4B3-1 / S-K4B3-2 = B — sınıf: iade kilit VARKEN yazıldı
// ve asıl fatura kilitli dönemde (fatura günü ≤ kilit) → kart küçülmez (Toplam 900, İade ile Kapanan 300); sınıf dışı (kilit 30.11, kaldırılmış; E) → 2B-S3 = A kart küçülür (Toplam 600,
// İade ile Kapanan 0). Kalan her adımda 300. DEPO=<kopya> TZ=<tz> node dkg1c-p0adim.mjs
import path from "node:path";
import { pathToFileURL } from "node:url";

process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
const ROOT = path.resolve(process.env.DEPO);
const imp = rel => import(pathToFileURL(path.join(ROOT, rel)).href);
await imp("test/fixtures/surec-saati-sabah.mjs");
const { boot } = await imp("test/banka-210-ortak.mjs");
const pay = { cash: [], cheques: [], endorse: [], rest: "open" };
const must = async (label, p) => {
  const r = await p;
  if (r.status !== 200) throw new Error(`${label}: ${r.status} ${JSON.stringify(r.data).slice(0, 300)}`);
  return r.data;
};
const S = await boot({ now: { time: "2027-03-15T10:00:00+03:00", fixed: true } });
const api = S.api;
let fail = 0;
try {
  const kur = async (ad, iadeKilitsiz) => {
    const C = (await must("cari", api.post("/api/workspace/accounts", { name: ad, type: "customer", registeredOn: "2026-10-01" }))).id;
    const F = await must("fatura", api.post("/api/workspace/invoices", { kind: "sale", accountId: C, issueDate: "2026-12-01", lines: [{ name: "Hizmet", qty: 3, unitPrice: 300, discountRate: 0, vatRate: 0 }], payment: { ...pay, rest: "installments", installments: { count: 3, firstDue: "2027-02-01" } }, force: true, cashForce: true }));
    const lineId = (await must("fatura", api.get(`/api/workspace/invoices/${F.id}`))).lines[0].id;
    const planId = F.planId || F.plan?.id;
    await must("kart tahsilatı", api.post(`/api/workspace/plans/${planId}/entries`, { kind: "in", amount: "300", method: "cash", date: "2026-12-10", cashForce: true }));
    const x = { C, F: F.id, lineId, planId };
    if (iadeKilitsiz) await must("iade", api.post("/api/workspace/invoices", { kind: "sale_return", accountId: C, originalId: F.id, issueDate: "2027-01-05", lines: [{ originLineId: lineId, qty: 1 }], payment: {}, force: true, cashForce: true }));
    return x;
  };
  const A = await kur("P0 Benzeri A", false);
  const E = await kur("P0 Benzeri E", true);
  const lock = day => must("kilit", api.put("/api/admin/period-lock", { lockedUntil: day, force: true }));
  await lock("2026-12-31");
  await must("iade", api.post("/api/workspace/invoices", { kind: "sale_return", accountId: A.C, originalId: A.F, issueDate: "2027-01-10", lines: [{ originLineId: A.lineId, qty: 1 }], payment: {}, force: true, cashForce: true }));
  const oku = async x => {
    const t = (await must("kart", api.get(`/api/workspace/plans/${x.planId}`))).totals;
    return [t.total, t.paid, t.returned ?? 0, t.remaining];
  };
  const adimlar = [["31.12", null, [900, 300, 300, 300]], ["30.11", "2026-11-30", [600, 300, 0, 300]], ["kaldır", "", [600, 300, 0, 300]], ["31.12 yeniden", "2026-12-31", [900, 300, 300, 300]]];
  for (const [ad, gun, bek] of adimlar) {
    if (gun !== null) await lock(gun);
    const a = await oku(A);
    const e = await oku(E);
    const okA = JSON.stringify(a) === JSON.stringify(bek);
    const okE = JSON.stringify(e) === JSON.stringify([600, 300, 0, 300]);
    if (!okA || !okE) fail += 1;
    console.log(`${okA && okE ? "✓" : "✗"} kilit ${ad}: A [Toplam, Tahsil Edilen, İade ile Kapanan, Kalan] = ${JSON.stringify(a)} (beklenen ${JSON.stringify(bek)}) · E = ${JSON.stringify(e)} (beklenen [600,300,0,300])`);
  }
} catch (e) {
  fail += 1;
  console.log("✗ hata", String(e?.message || e));
} finally {
  await S.server.close();
}
console.log(`SONUÇ ${ROOT}: ${fail ? `${fail} kırmızı` : "hepsi yeşil"}`);
