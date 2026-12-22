// 2.5.3 P1 — B 269 (S-UD4932-2 = A — KULLANICI 11.12.2026 21:03 UTC, AYNEN: "önerini uygula ve 2.5.3 iş planına da yaz"): mutabakat motorunun taksit-tahsil K8 dalı kilitli hâlde kartın
// KENDİ kalanını (Toplam − tutulan iade payı − ödenen) kullanır (test/mutabakat/motor.mjs k8Left). Kural karar metinlerinden (BM-SORU-39, BM-UD4586E-K8, S-KS35-2 = A — "kilitten sonra
// yazılan bağlı iade kilitli dönemdeki taksitli faturanın KENDİ kartını da küçültmez"); motor kâhin sayılmaz (ders 5 / 32) — bu test motorun beklentisini programın gerçek yanıtıyla
// karşılaştırır (UD #4932 tohum 9 işlem 2789'daki ret nedeni farkının küçük kurgusu): kart 900 = 3 × 300, Dönem Kilidi 31.12, kilitten sonra iade.
// DERS 59 — hangi yanlış kod bu testi geçerdi? Payı düşmeyen motor (mutant e: k8Left = Toplam − ödenen) tam iadeli kartta 900 der → 100 TL tahsilatı kabul bekler, program 'plan-paid' ile
// reddeder (kırmızı); 1 adet iadeli kartta 700 TL'yi kabul bekler, program 'plan-overpay' der (kırmızı). Payı iki kez düşen ya da iadenin tamamını (geri ödenen dahil) düşen motor 600 TL'lik
// kabulü 'plan-overpay' bekler (kırmızı). Kilitsiz yazılmış iadenin payını düşen motor (lockKept'i okumayan) K kurgusunda 600 yerine 300 der → 600'ü reddeder bekler (kırmızı).
// 2.5.3 — KAPSAYAN MEVCUT BORÇ KARTI (Uzun Doğrulama #6003 tohum 2 işlem 3223, tohum 3 işlem 2749 — motorun sınıfı gereğinden genişti; program doğruydu). KS41-2 = B / KS42-1 = A (KULLANICI
// KARARLARI 12.12.2026 07:57 / 10:43 UTC): sınır, iadesi yazılan faturayı İÇİNE ALAN kartta görünen Kalan; öbür kartta kartın KENDİ kalanı (S118 = B). Üç kurgu, hepsinde kart 3 taksit:
//   ICINDE: fatura 900 açık → kart 900 onu içine alır; kilit; kart seçmeden 100; iade 300 → görünen Kalan 500 (KS42-1'in örneği: "550 RET"); 500 kabul.
//   PESIN: fatura 900 kesilirken nakit ödendi, borç 2.000 (vade 01.06.2027) → kart 1.000 yalnız borçtan; kilit; iade 300 → görünen Kalan 700, sınır 1.000 (950 kabul, 1.000,01 ret) — tohum 3.
//   ONCE-KAPANMIS: fatura 900 açık kesildi, kart açılmadan kart seçilmeden 900 alındı, borç 2.000 → kart 1.000; kilit; iade 300 → sınır 1.000 — modelin bilemediği aday; sınır pencereden.
//   Borç karttan BÜYÜK olmalı: kart carinin borcu kadar olsaydı (1.000 / 1.000) iadeden sonra kart carinin bakiyesine (700) kırpılırdı ve iki okuma aynı sayıyı verirdi (ayırt etmez).
// DERS 59 — hangi yanlış kod bu testi geçerdi? Eski geniş sınıf (görünen Kalan'ı her adayda sınır sayan) PESIN ve ONCE-KAPANMIS'ta 700 der → 950'yi 'plan-overpay' bekler (kırmızı). Sınıfı hiç
// tanımayan motor ICINDE'de 900 der → 550'yi kabul bekler (kırmızı). Pencereyi okuyup denetlemeyen motor kurgularda geçer → heldCoverRoom'un birim hücresi üçüncü bir sayıyı yakalar.
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, rmSync } from "node:fs";
import path from "node:path";
import { tmpdir } from "node:os";
import { describe, it } from "node:test";
import { CURRENT, bootVersion } from "./guvenilirlik/surumler.mjs";
import { heldCoverCandidate, heldCoverRoom, k8Left, roomOfWindow } from "./mutabakat/motor.mjs";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const NOW = { time: "2027-02-15T10:00:00+03:00", fixed: true };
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
async function kur(api, ad) {
  const C = (await okOf("cari", api.post("/api/workspace/accounts", { name: ad, type: "customer", registeredOn: "2026-09-01" }))).id;
  const f = await okOf("taksitli fatura", api.post("/api/workspace/invoices", {
    kind: "sale", accountId: C, issueDate: "2026-12-01", lines: [{ name: "Hizmet", qty: 3, unitPrice: 300, discountRate: 0, vatRate: 0 }],
    payment: { ...pay, rest: "installments", installments: { count: 3, firstDue: "2027-02-01" } }, force: true, cashForce: true,
  }));
  const line = f.lines?.[0]?.id || (await okOf("fatura", api.get(`/api/workspace/invoices/${f.id}`))).lines[0].id;
  return { C, F: f.id, P: f.planId || f.plan?.id, line };
}
const iade = (api, ids, date, qty) => okOf(`iade ${date}`, api.post("/api/workspace/invoices", { kind: "sale_return", accountId: ids.C, originalId: ids.F, issueDate: date, lines: [{ originLineId: ids.line, qty }], payment: {}, force: true, cashForce: true }));
const tahsilat = (api, ids, amount) => api.post(`/api/workspace/plans/${ids.P}/entries`, { kind: "in", amount: String(amount), method: "cash", date: "2027-02-10", cashForce: true });
// Motorun taksit-tahsil dalının beklentisi (K8): kalan 0 → plan-paid; tutar > kalan → plan-overpay; değilse kabul.
const beklenen = (left, amount) => (left <= 0 ? "plan-paid" : amount > left ? "plan-overpay" : "kabul");
const gelen = res => (res.status >= 200 && res.status < 300 ? "kabul" : res.data?.code || res.code || `${res.status}`);
// Motorun kendi modeli (kuruş): kart ve fatura modeli — programdan okunmaz, kurgudan yazılır.
const kart = invoiceId => ({ invoiceId, total: 90000, paid: 0 });
const iadeModel = (originalId, tl, lockKept) => ({ kind: "sale_return", status: "issued", originalId, tryPayable: tl * 100, lockKept, cashRows: [] });

describe("2.5.3 P1 — B 269: motorun K8 dalı kilitli hâlde kartın kendi kalanını kullanır (programın gerçek yanıtıyla)", () => {
  it("k8Left modeli: tam iadeli kart 0, 1 adet iadeli 600, kilitsiz yazılmış iade payı düşülmez (kart küçülmüş sayılır — motor Toplam'ı syncOwn'la küçültür), geri ödenen kısım düşülmez", () => {
    assert.equal(k8Left(kart("F"), [iadeModel("F", 900, true)]), 0);
    assert.equal(k8Left(kart("F"), [iadeModel("F", 300, true)]), 60000);
    assert.equal(k8Left(kart("F"), [iadeModel("F", 300, false)]), 90000);
    assert.equal(k8Left(kart("F"), [{ ...iadeModel("F", 300, true), cashRows: [{ kind: "out", amount: 10000 }] }]), 70000);
    assert.equal(k8Left({ ...kart("F"), paid: 20000 }, [iadeModel("F", 300, true), { ...iadeModel("F", 300, true), status: "cancelled" }, iadeModel("G", 300, true)]), 40000);
    assert.equal(k8Left({ invoiceId: "", total: 50000, paid: 10000 }, []), 40000);
  });
  it("program ↔ motor: tam iadeli kart (100 TL ret 'plan-paid'), 1 adet iadeli kart (600 kabul, 700 'plan-overpay'), kilitsizken yazılmış iade (kart küçülür; 600 kabul)", { timeout: 300_000 }, async t => {
    const tmpRoot = process.env.TMPDIR || tmpdir();
    mkdirSync(tmpRoot, { recursive: true });
    const root = mkdtempSync(path.join(tmpRoot, "p1-motor-k8-"));
    const a = await bootVersion(CURRENT, { dataDir: path.join(root, "data"), backupDir: path.join(root, "backups"), now: NOW, integrityScan: false });
    try {
      const api = await a.login();
      const tam = await kur(api, "P1 K8 Tam");
      const bir = await kur(api, "P1 K8 Bir");
      const iki = await kur(api, "P1 K8 Iki");
      const kilitsiz = await kur(api, "P1 K8 Kilitsiz");
      await iade(api, kilitsiz, "2026-12-20", 1);
      await lockTo(api, "2026-12-31");
      await iade(api, tam, "2027-01-10", 3);
      await iade(api, bir, "2027-01-10", 1);
      await iade(api, iki, "2027-01-10", 1);
      const satirlar = [];
      const dene = async (label, ids, model, amount) => {
        const left = k8Left(model, model.returns);
        const res = await tahsilat(api, ids, amount);
        satirlar.push(`${label}: motor kalan ${left / 100}, tutar ${amount} → beklenen ${beklenen(left, amount * 100)}, program ${gelen(res)}`);
        return [gelen(res), beklenen(left, amount * 100)];
      };
      const sonuc = [
        await dene("tam iadeli", tam, { ...kart(tam.F), returns: [iadeModel(tam.F, 900, true)] }, 100),
        await dene("1 adet, kalan kadar", bir, { ...kart(bir.F), returns: [iadeModel(bir.F, 300, true)] }, 600),
        await dene("1 adet, kalanı aşan", iki, { ...kart(iki.F), returns: [iadeModel(iki.F, 300, true)] }, 700),
        await dene("kilitsizken yazılmış iade", kilitsiz, { invoiceId: kilitsiz.F, total: 60000, paid: 0, returns: [iadeModel(kilitsiz.F, 300, false)] }, 600),
      ];
      t.diagnostic(satirlar.join(" | "));
      assert.deepEqual(sonuc.map(([program]) => program), ["plan-paid", "kabul", "plan-overpay", "kabul"], `program (karar metinleri): ${satirlar.join(" | ")}`);
      for (const [index, [program, motor]] of sonuc.entries()) assert.equal(motor, program, `motor ↔ program: ${satirlar[index]}`);
    } finally {
      await a.close();
      rmSync(root, { recursive: true, force: true });
    }
  });
});

describe("2.5.3 — motorun kapsayan Mevcut Borç kartı sınıfı (KS41-2 = B, KS42-1 = A, S118 = B; Uzun Doğrulama #6003 tohum 2 ve 3)", () => {
  const plan = { accountId: "C", covers: true, total: 100000, paid: 0, order: 2, registeredOn: "2026-12-05" };
  const satis = { id: "F", kind: "sale", status: "issued", accountId: "C", planId: "", rest: 90000, date: "2026-12-01", planSeqAt: 1 };
  const iadesi = { id: "R", kind: "sale_return", status: "issued", accountId: "C", originalId: "F", lockKept: true, planSeqAt: 2 };
  it("aday: kart açılırken açık olabilecek faturaya, kart açıldıktan sonra, kilit varken yazılmış etkin iade; kesin dışarıda olanlar aday değil", () => {
    const aday = (p, f, r) => heldCoverCandidate({ ...plan, ...p }, [{ ...satis, ...f }, { ...iadesi, ...r }]);
    assert.equal(aday(), true);
    assert.equal(heldCoverCandidate(plan, new Map([["F", satis], ["R", iadesi]])), true, "Map ile de");
    assert.equal(aday({}, { date: "2026-12-05" }), true, "fatura kartla aynı günde");
    assert.equal(aday({}, { rest: 1 }), true, "bir kısmı açık bırakılmış fatura");
    const disarida = {
      "kesilirken tamamı ödenmiş fatura": [{}, { rest: 0 }],
      "faturanın kendi kartı var": [{}, { planId: "P" }],
      "fatura karttan sonraki günün": [{}, { date: "2026-12-06" }],
      "iade kart açılmadan önce": [{}, {}, { planSeqAt: 1 }],
      "iade kilit yokken yazılmış": [{}, {}, { lockKept: false }],
      "iade iptal edilmiş": [{}, {}, { status: "cancelled" }],
      "fatura başka carinin": [{}, { accountId: "D" }],
      "iade değil": [{}, {}, { kind: "sale" }],
      "Mevcut Borç kartı değil": [{ covers: false }],
      "faturanın kendi kartı": [{ invoiceId: "F" }],
    };
    for (const [ad, arg] of Object.entries(disarida)) assert.equal(aday(...arg), false, ad);
  });
  it("sınır: formun sınırı kartın kendi kalanı ya da daha küçük görünen Kalan; üçüncü bir sayı uyuşmazlıktır", () => {
    assert.deepEqual(heldCoverRoom(90000, { collectLeft: 500, queueRemaining: 500 }), { left: 50000, shown: true, problem: "" });
    assert.deepEqual(heldCoverRoom(100000, { collectLeft: 1000, queueRemaining: 700 }), { left: 100000, shown: false, problem: "" });
    assert.deepEqual(heldCoverRoom(50000, { collectLeft: 500, queueRemaining: 800 }), { left: 50000, shown: false, problem: "" }, "görünen Kalan daha büyükse kartın kendi kalanı");
    assert.deepEqual(heldCoverRoom(50000, { queueRemaining: 300 }), { left: 50000, shown: false, problem: "" }, "alan yoksa kartın kendi kalanı");
    assert.deepEqual(heldCoverRoom(50000, undefined), { left: 50000, shown: false, problem: "" });
    for (const totals of [{ collectLeft: 600, queueRemaining: 500 }, { collectLeft: 499.99, queueRemaining: 500 }, { collectLeft: 800, queueRemaining: 800 }]) {
      const own = totals.collectLeft === 800 ? 50000 : 90000;
      assert.match(heldCoverRoom(own, totals).problem, /formun tahsilat sınırı/, JSON.stringify(totals));
    }
  });
  it("program ↔ motor: içine alan kartta sınır görünen Kalan 500; peşin ödenmiş ve kart açılmadan kapanmış faturada kartın kendi kalanı 1.000", { timeout: 300_000 }, async t => {
    const tmpRoot = process.env.TMPDIR || tmpdir();
    mkdirSync(tmpRoot, { recursive: true });
    const root = mkdtempSync(path.join(tmpRoot, "motor-kapsayan-"));
    const a = await bootVersion(CURRENT, { dataDir: path.join(root, "data"), backupDir: path.join(root, "backups"), now: NOW, integrityScan: false });
    try {
      const api = await a.login();
      // Kurgu: cari + 900'lük fatura (peşin ya da açık) + istenirse kart seçmeden 900 + borç 2.000 (vadesi taksitlerden sonra) → Mevcut Borç kartı. Beklenen sayılar karar metninden, elle.
      const kurKart = async (ad, { pesin = false, once = 0, borc = 0, kart }) => {
        const C = (await okOf("cari", api.post("/api/workspace/accounts", { name: ad, type: "customer", registeredOn: "2026-09-01" }))).id;
        const f = await okOf("fatura", api.post("/api/workspace/invoices", { kind: "sale", accountId: C, issueDate: "2026-12-01", lines: [{ name: "Hizmet", qty: 3, unitPrice: 300, discountRate: 0, vatRate: 0 }], payment: { ...pay, ...(pesin ? { cash: [{ amount: 900, method: "cash" }] } : {}) }, force: true, cashForce: true }));
        const line = f.lines?.[0]?.id || (await okOf("fatura oku", api.get(`/api/workspace/invoices/${f.id}`))).lines[0].id;
        if (once) await okOf("kart seçmeden (karttan önce)", api.post(`/api/workspace/accounts/${C}/entries`, { kind: "in", amount: String(once), method: "cash", date: "2026-12-03", cashForce: true, similarOk: true }));
        if (borc) await okOf("borç", api.post(`/api/workspace/accounts/${C}/entries`, { kind: "debt", amount: String(borc), date: "2026-12-04", dueDate: "2027-06-01" }));
        const k = await okOf("Mevcut Borç kartı", api.post("/api/workspace/plans", { name: ad, registeredOn: "2026-12-05", total: String(kart), accountId: C, mode: "auto", count: "3", firstDue: "2027-02-01", coversBalance: true }));
        const model = { accountId: C, covers: true, total: kart * 100, paid: 0, order: 1, registeredOn: "2026-12-05" };
        const fatura = { id: f.id, kind: "sale", status: "issued", accountId: C, planId: "", rest: pesin ? 0 : 90000, date: "2026-12-01", planSeqAt: 0 };
        return { C, F: f.id, P: k.id ?? k.plan?.id, line, model, invoices: [fatura] };
      };
      const icinde = await kurKart("Motor Icinde", { kart: 900 });
      const pesin = await kurKart("Motor Pesin", { pesin: true, borc: 2000, kart: 1000 });
      const once = await kurKart("Motor Once Kapanmis", { once: 900, borc: 2000, kart: 1000 });
      await lockTo(api, "2026-12-31");
      await okOf("kart seçmeden 100", api.post(`/api/workspace/accounts/${icinde.C}/entries`, { kind: "in", amount: "100", method: "cash", date: "2027-01-05", cashForce: true, similarOk: true }));
      for (const ids of [icinde, pesin, once]) {
        const r = await iade(api, ids, "2027-01-10", 1);
        ids.invoices.push({ id: r.id, kind: "sale_return", status: "issued", accountId: ids.C, originalId: ids.F, lockKept: true, planSeqAt: 1 });
      }
      const satirlar = [];
      const dene = async (label, ids, amount) => {
        const own = k8Left(ids.model, ids.invoices);
        const candidate = heldCoverCandidate(ids.model, ids.invoices);
        const totals = roomOfWindow(await okOf("kart penceresi", api.get(`/api/workspace/plans/${ids.P}`)));
        const room = candidate ? heldCoverRoom(own, totals) : { left: own, shown: false, problem: "" };
        const res = await tahsilat(api, ids, amount);
        const bekle = beklenen(room.left, Math.round(Number(String(amount).replace(",", ".")) * 100));
        satirlar.push(`${label}: aday ${candidate}, kendi kalan ${own / 100}, pencere ${totals.collectLeft} / görünen ${totals.queueRemaining}, motor sınırı ${room.left / 100}, tutar ${amount} → beklenen ${bekle}, program ${gelen(res)}`);
        return { program: gelen(res), motor: bekle, aday: candidate, sinir: room.left, sorun: room.problem, gorunen: Math.round(totals.queueRemaining * 100) };
      };
      const sonuc = {
        "içinde 550": await dene("içinde 550", icinde, "550"),
        "içinde 500": await dene("içinde 500", icinde, "500"),
        "peşin 1.000,01": await dene("peşin 1.000,01", pesin, "1000,01"),
        "peşin 950": await dene("peşin 950", pesin, "950"),
        "önce kapanmış 1.000,01": await dene("önce kapanmış 1.000,01", once, "1000,01"),
        "önce kapanmış 950": await dene("önce kapanmış 950", once, "950"),
      };
      t.diagnostic(satirlar.join(" | "));
      const say = alan => Object.fromEntries(Object.entries(sonuc).map(([ad, row]) => [ad, row[alan]]));
      const karar = { "içinde 550": "plan-overpay", "içinde 500": "kabul", "peşin 1.000,01": "plan-overpay", "peşin 950": "kabul", "önce kapanmış 1.000,01": "plan-overpay", "önce kapanmış 950": "kabul" };
      assert.deepEqual(say("program"), karar, `program (karar metinleri): ${satirlar.join(" | ")}`);
      assert.deepEqual(say("motor"), karar, `motor: ${satirlar.join(" | ")}`);
      assert.deepEqual(say("sinir"), { "içinde 550": 50000, "içinde 500": 50000, "peşin 1.000,01": 100000, "peşin 950": 100000, "önce kapanmış 1.000,01": 100000, "önce kapanmış 950": 100000 }, "motorun sınırı");
      assert.deepEqual(say("aday"), { "içinde 550": true, "içinde 500": true, "peşin 1.000,01": false, "peşin 950": false, "önce kapanmış 1.000,01": true, "önce kapanmış 950": true }, "aday");
      assert.deepEqual([...new Set(Object.values(say("sorun")))], [""], "pencerenin sınırı kararların izin verdiği iki sayıdan biri");
      assert.deepEqual([sonuc["peşin 1.000,01"].gorunen, sonuc["önce kapanmış 1.000,01"].gorunen], [70000, 70000], "kurgu ayırt edici: görünen Kalan 700, kartın kendi kalanı 1.000");
    } finally {
      await a.close();
      rmSync(root, { recursive: true, force: true });
    }
  });
});
