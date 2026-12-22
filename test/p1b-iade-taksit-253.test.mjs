// 2.5.3 P1b — iade ↔ taksit kartı (KS41–KS44) ve kapalı kart (KS41-5 / KS42-3); WhatsApp {Son Ödeme} devir açılışı (BM-253-P345E-WA).
// Kararlar (AYNEN, girdi docs/devir/2.5.3-DEVAM/p1b2-girdi.md; 2.5.3 iş listesi D BM-253-SORU-1 / -5):
//   KS41-1 = B: kilit varken yazılmış taksitli fatura iadesinin, faturanın kilit günündeki açığını aşan kısmı carinin AVANSI (iade belgesinde açık 0).
//   KS41-3 = B (S-KS413-1 = A — KULLANICI 22.12.2026, AYNEN: "Önerini uygula, kuralı geri al"; 12.12'deki A'nın yerine): kilit yokken iade kartı açık kalan kadar küçültür — bağsız parayla ödenmiş
//     taksit kartta KALMAZ (Toplam 0 / Ödenen 0 / Kalan 0; bakiye 700). Ödemenin sonraki hâlleri test/ks413-iade-taksit-253.test.mjs.
//   KS41-5 = A: kapalı karta Taksit Tahsilatı girilemez. KS42-3 = A: Kartı Kapat → Yeniden Aç görmüş kart açık sayılır, normal sınırla KABUL.
//   BM-253-P345E-WA (öneri A): devrin taksit kartına yazdığı açılış satırı tutarı 0 ise {Son Ödeme} sayılmaz; tutarı > 0 olanın gösterimi değişmez.
// Beklenen sayılar programın kodundan TÜRETİLMEDİ: kararların kendi örneklerinden (F 900 = 3 × 300; D 1.000 / 200; 300 tahsil; tam iade 900).
// Yapım listesindeki 91 P1b kaydının hücre bağı (senaryo → anahtar → bu dosyadaki hücre; sürücü karşılaştırması `npm run test:kahin-cari`):
//   (A) KS41-3 (12.12'nin A'sıyla yazılmıştı; 22.12'den beri B) — k42-04 FAB2/FAB4 toplam (hücreler AB2 / AB4; AB5 koruma); k40-02 / k40-03 / k40-04 FAB2/FAB3 toplam; d82 TFP toplam.
//   (B) KS41-1 — k42-01 k1/k3 ILB3 acik/gosterilen/liste:gosterilen, k2 FLB3/FLB4 toplam; k40-05 / -06 / -07 / -08 ILB3 acik/gosterilen/liste:gosterilen; d82 SIR acik/gosterilen/liste:gosterilen.
//   (C) KS41-5 / KS42-3 — k42-06 adim:t-K1 / t-K1b durum, K1 bakiye/gecikmis, FK1 acik, kart FK1 kalan, kasa, kasaRapor:giris, mizan 100/120; k43-03 adim:t-R1a, R1 bakiye, FR1 acik,
//       kart FR1 kalan, kasa, kasaRapor:giris, mizan 100/120.
//   AÇIK (bu turda kapanmadı — rapor 'BAŞ MİMAR KARARI GEREKİYOR' / DOĞRULANMADI): KS41-2 / KS42-1 / KS42-2 kapsayan Mevcut Borç kartı — k40-16 / k40-17 KM taksit3 odenen + toplam; k42-02 KM1–3
//       taksit3 odenen + toplam; k42-03 M4 gecikmis, KM4 odenen/taksit1 odenen/toplam, KM5 taksit3 odenen/toplam; k43-01 N1/N3/N4 gecikmis, KN1–4 odenen/taksit/toplam; k43-02 KA1/KA2 taksit/toplam.
//       KS43-2 / KS44-1 iade iptali — k44-01 P1 gecikmis, KP1 kalan/taksit3 odenen; k45-01 KQ1 odenen.
// DERS 59 — hangi yanlış kod bu testi geçerdi?
//   (A) bağsız parayla ödenmiş taksiti kartta tutan kod (KS41-3'ün A'sı — 2.5.3'ün ilk adayları) toplam 300 / 150 → kırmızı; artanı iade belgesinde açık bırakan kod (KS41-1'in A'sı) iade açık 300 →
//       kırmızı; kartın KENDİ tahsilatını da kesen kod AB5'te toplam 0 → kırmızı. Bakiye 700 yanlış yollarda da aynı (ayırt etmez — toplam ve iade açığı ayırır).
//   (B) artanı iade belgesinde açık yazan kod (KS41-1 A) iade açık 100 → kırmızı; kartı küçülten kod (S-KS35-2 tersi) toplam 600 → kırmızı. Bakiye −100 yanlış yollarda da aynı (ayırt etmez).
//   (C) kapalı karta tahsilatı kabul eden kod (2.5.2) 200 → kırmızı ve kayıt sayısı 1; Yeniden Aç'ı görmeyip ret veren kod (KS42-3'ün tersi) 409 → kırmızı.
//   (D) açılış satırını sayan kod (2.5.2) tutar 0 satırını döndürür → kırmızı; bütün açılış satırlarını atan kod tutar > 0 hücresinde boş → kırmızı.
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, rmSync } from "node:fs";
import path from "node:path";
import { tmpdir } from "node:os";
import { describe, it } from "node:test";
import { CURRENT, bootVersion } from "./guvenilirlik/surumler.mjs";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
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
  const ids = {};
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
const tamIade = async (api, ids, date) =>
  (await okOf(`iade ${date}`, api.post("/api/workspace/invoices", { kind: "sale_return", accountId: ids.C, originalId: ids.F, issueDate: date, lines: [{ originLineId: ids.line, qty: 3 }], payment: {}, force: true, cashForce: true }))).id;
const kartTahsilat = (api, ids, date, amount) => api.post(`/api/workspace/plans/${ids.P}/entries`, { kind: "in", amount: String(amount), method: "cash", date, cashForce: true });
async function oku(api, store, ids, returnId) {
  const plan = await okOf("kart", api.get(`/api/workspace/plans/${ids.P}`));
  const totals = plan.totals || plan.plan?.totals || {};
  const ret = returnId ? await okOf("iade", api.get(`/api/workspace/invoices/${returnId}`)) : null;
  const acc = (await okOf("cari", api.get(`/api/workspace/accounts/${ids.C}`))).totals;
  return {
    toplam: kurus(store.get("SELECT total FROM plans WHERE id = ?", ids.P)?.total),
    odenen: kurus(totals.paid),
    kalan: kurus(totals.remaining),
    ...(ret ? { iadeAcik: kurus(ret.open) } : {}),
    bakiye: kurus(acc.balance),
  };
}
const cell = (name, now, fn) => it(name, { timeout: 600_000 }, async t => {
  const tmpRoot = process.env.TMPDIR || tmpdir();
  mkdirSync(tmpRoot, { recursive: true });
  const root = mkdtempSync(path.join(tmpRoot, "p1b-iade-"));
  const dirs = { dataDir: path.join(root, "data"), backupDir: path.join(root, "backups") };
  const a = await bootVersion(CURRENT, { ...dirs, now, integrityScan: false });
  try {
    await fn(await a.login(), a.app.store, t);
  } finally {
    await a.close();
    rmSync(root, { recursive: true, force: true });
  }
});

describe("2.5.3 P1b — iade ↔ taksit kartı (KS41-1 = B, KS41-3 = B) ve kapalı kart (KS41-5 = A, KS42-3 = A)", () => {
  // (A) k42-04 AB2 / AB4 / AB5 kurgusu: F 01.12 900 (3 × 300), 10.12 kart SEÇİLMEDEN tahsilat (t1'e), D 1.000 (11.12), kilit yok, 10.01 tam iade.
  for (const [ad, tahsil, kart, beklenen] of [
    ["AB2 bağsız 300", 300, false, { toplam: 0, kalan: 0, iadeAcik: 0, bakiye: 70000 }],
    ["AB4 bağsız 150 (t1'in yarısı)", 150, false, { toplam: 0, kalan: 0, iadeAcik: 0, bakiye: 85000 }],
    ["AB5 kendi kartına 300 (tabanda da yeşil — koruma)", 300, true, { toplam: 30000, kalan: 0, iadeAcik: 0, bakiye: 70000 }],
  ]) {
    cell(`(A) KS41-3 = B — kilit yok, ${ad}, D 1.000, tam iade → kart yalnız kendi tahsilatı kadar kalır, Kalan 0; bağsız para D'ye (iade belgesi açık 0)`, SUBAT02, async (api, store, t) => {
      const ids = await kur(api, { ad: `P1b ${ad}` });
      if (kart) await okOf("kart tahsilatı", kartTahsilat(api, ids, "2026-12-10", tahsil));
      else await okOf("cari tahsilatı", api.post(`/api/workspace/accounts/${ids.C}/entries`, { kind: "in", amount: String(tahsil), date: "2026-12-10", method: "cash", cashForce: true, similarOk: true }));
      await sale(api, ids.C, "2026-12-11", 1000);
      const r = await tamIade(api, ids, "2027-01-10");
      const x = await oku(api, store, ids, r);
      t.diagnostic(JSON.stringify(x));
      assert.deepEqual({ toplam: x.toplam, kalan: x.kalan, iadeAcik: x.iadeAcik, bakiye: x.bakiye }, beklenen);
    });
  }
  cell("(B) KS41-1 = B — kilit 31.12: D 200, F 900, karttan 300 (10.12), 10.01 tam iade → 100 artar: carinin avansı (iade belgesi açık 0); kart küçülmez (Toplam 900); bakiye −100", SUBAT02, async (api, store, t) => {
    const ids = await kur(api, { ad: "P1b KS41-1", diger: 200 });
    await okOf("kart tahsilatı", kartTahsilat(api, ids, "2026-12-10", 300));
    await lockTo(api, "2026-12-31");
    const r = await tamIade(api, ids, "2027-01-10");
    const x = await oku(api, store, ids, r);
    t.diagnostic(JSON.stringify(x));
    assert.equal(x.iadeAcik, 0, `iade belgesinde açık 0 (artan avans) ${JSON.stringify(x)}`);
    assert.equal(x.toplam, 90000, "kilitliyken yazılan iade kartı küçültmez (S-KS35-2 = A)");
    assert.equal(x.bakiye, -10000, "bakiye 1.100 − 300 − 900 = −100");
  });
  cell("(C) KS41-5 = A / KS42-3 = A — Kartı Kapat → karta 300 RET (açık Türkçe cümle, kayıt yazılmaz); Yeniden Aç → 300 KABUL, Kalan 600", SUBAT02, async (api, store, t) => {
    const ids = await kur(api, { ad: "P1b KS41-5" });
    const plan = await okOf("kart", api.get(`/api/workspace/plans/${ids.P}`));
    await okOf("kartı kapat", api.put(`/api/workspace/plans/${ids.P}`, { ...(plan.plan || plan), status: "closed" }));
    const once = store.get("SELECT COUNT(*) AS n FROM plan_entries WHERE plan_id = ?", ids.P).n;
    const red = await kartTahsilat(api, ids, "2027-01-20", 300);
    t.diagnostic(`${red.status} ${JSON.stringify(red.data)}`);
    assert.equal(red.status, 409, "kapalı karta tahsilat reddedilir");
    assert.equal(red.data?.code, "plan-closed");
    assert.match(String(red.data?.error || red.data?.message || ""), /kapatıldı.*tahsilat girilmez.*Yeniden Aç/);
    assert.equal(store.get("SELECT COUNT(*) AS n FROM plan_entries WHERE plan_id = ?", ids.P).n, once, "ret hiçbir kayıt yazmaz");
    const plan2 = await okOf("kart", api.get(`/api/workspace/plans/${ids.P}`));
    await okOf("yeniden aç", api.put(`/api/workspace/plans/${ids.P}`, { ...(plan2.plan || plan2), status: "active" }));
    await okOf("yeniden açılmış karta tahsilat", kartTahsilat(api, ids, "2027-01-20", 300));
    const x = await oku(api, store, ids);
    t.diagnostic(JSON.stringify(x));
    assert.deepEqual([x.toplam, x.kalan, x.bakiye], [90000, 60000, 60000]);
  });
});

describe("2.5.3 P1b — WhatsApp {Son Ödeme}: devir açılış satırı (BM-253-P345E-WA, öneri A)", () => {
  // Dinamik içe aktarma: eski kodda (tabanda) yardımcı yok → yalnız bu iki hücre kırmızı, öbür hücrelerin kırmızı nedeni ayrı okunur.
  const paymentLinesOf = async ledger => {
    const mod = await import("../server/routes/whatsapp.mjs");
    assert.equal(typeof mod.paymentLinesOf, "function", "paymentLinesOf yok (eski kod)");
    return mod.paymentLinesOf(ledger);
  };
  const acilis = credit => ({ id: "a", kind: "plan-in", date: "2027-01-01", credit, devirOpening: true, devirAmount: credit });
  it("(D1) tutar 0 açılış satırı sayılmaz — başka tahsilat yoksa {Son Ödeme} yok; varsa o tahsilat", async () => {
    assert.deepEqual(await paymentLinesOf([acilis(0)]), []);
    const once = { id: "b", kind: "in", date: "2026-11-10", credit: 150 };
    assert.deepEqual((await paymentLinesOf([once, acilis(0)])).map(line => line.id), ["b"]);
  });
  it("(D2) tutar > 0 açılış satırının gösterimi değişmez (son tahsilat o satır)", async () => {
    assert.deepEqual((await paymentLinesOf([acilis(300)])).map(line => [line.id, line.credit]), [["a", 300]]);
    assert.deepEqual((await paymentLinesOf([{ id: "c", kind: "in", credit: 50 }, { id: "x", kind: "out", credit: 0 }])).map(line => line.id), ["c"]);
  });
});
