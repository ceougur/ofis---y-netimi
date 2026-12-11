// 2.5.2 KİLİT PAKETİ TUR 3 — SK-65 = A (YANITLANDI 28.11 06:13 UTC — KULLANICI KARARIYLA ÖNERİ UYGULANDI (20:26 yetkisi) = A, AYNEN: "sayılmasın — 408,00 / 1.117,40"; gerekçe "geri alınmış
// kilit dönemi açık sayılmıştır; sonradan konan kilit yalnız kendi gününü korur (S-T4-1-K = A'nın 'güncel kilit' ilkesi)") + S-T4-1-K-İ = A (İLERİ alınınca bağın tarihinden önceki SON kilit günü).
// KİLİT ZİNCİRİ (lib/obligation-queue.mjs lockChainOf / bondLockOf) — docs/devir/2.5.2-DEVAM/kilit3-tasarim.md §2 ve §3 z-1 … z-10. Sayılar ELLE (karar metni):
//   T (tohum 11 eşdeğeri; test/fixtures/kilit3-zincir.mjs): bağ 06.01 TF'ye. Kural (L_b = 31.12) → TF2 280,00 + tb 1.245,40 (gecikmiş 280,00); kural yok → 408,00 + 1.117,40 (gecikmiş 408,00).
//   F (madde 28): bağ 10.01 FF1'e. Kural → FF3 0 + fb2 10.000; kural yok → FF3 10.000 + fb2 0.
// ESKİ KOD (taban) beklenen nedenle KIRMIZI: geri alınmış / kaldırılmış gün (31.12) sonradan İLERİ konan kilitte "son kilit günü" sayılıyor (z-3, z-5: 280 yerine 408 beklenir); saf işlev
// testlerinde lockChainOf yok ("queue.lockChainOf is not a function").
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { boot, must } from "./banka-210-ortak.mjs";
// Ad alanıyla içe aktarılır: eski kodda lockChainOf yok — saf testler kendi içinde kırmızı olur, API testleri yine koşar (ders 38: kırmızının nedeni her testte ayrı okunur).
import * as queue from "../server/lib/obligation-queue.mjs";
const { bondLockOf, lockAtOf } = queue;
const lockChainOf = days => queue.lockChainOf(days);
import { buildChain, readAll, TODAY } from "./fixtures/kilit3-zincir.mjs";

const at = i => `2027-01-1${i}T10:00:00.000Z`;
const bondLock = (days, lockNow) => bondLockOf({ lockAt: lockAtOf(days.map((value, i) => ({ at: at(i), value }))), lockNow });

describe("SK-65 = A — kilit zinciri (saf işlev)", () => {
  it("z-1 İLERİ alma eski günü korur; z-2 GERİ alma geri alınan günü düşürür; z-4 kaldırma boşaltır; z-8 aynı gün değişmez", () => {
    assert.deepEqual(lockChainOf(["2026-12-31", "2027-01-10"]), ["2026-12-31", "2027-01-10"]);
    assert.deepEqual(lockChainOf(["2026-12-31", "2027-01-10", "2026-06-30"]), ["2026-06-30"]);
    assert.deepEqual(lockChainOf(["2026-12-31", "2027-01-10", ""]), []);
    assert.deepEqual(lockChainOf(["2026-12-31", "2026-12-31"]), ["2026-12-31"]);
  });
  it("z-3 SK-65 kararın örneği (31.12 → 30.06 → 10.01): 06.01 tarihli bağın sınırı 30.06 (31.12 sayılmaz)", () => {
    assert.deepEqual(lockChainOf(["2026-12-31", "2026-06-30", "2027-01-10"]), ["2026-06-30", "2027-01-10"]);
    assert.equal(bondLock(["2026-12-31", "2026-06-30", "2027-01-10"], "2027-01-10")("2027-01-06"), "2026-06-30");
    // d75 k4 sırası (31.12 → 10.01 → 30.06 → 10.01)
    assert.equal(bondLock(["2026-12-31", "2027-01-10", "2026-06-30", "2027-01-10"], "2027-01-10")("2027-01-06"), "2026-06-30");
  });
  it("z-5 kaldırma kolu (31.12 → kaldır → 10.01): sınır yok; z-6 kaldırıp yeniden 31.12: 31.12 (tur 2 (5) AYNEN)", () => {
    assert.equal(bondLock(["2026-12-31", "", "2027-01-10"], "2027-01-10")("2027-01-06"), "");
    assert.equal(bondLock(["2026-12-31", "", "2026-12-31"], "2026-12-31")("2027-01-06"), "2026-12-31");
  });
  it("z-7 iki kez geri alma (31.12 → 30.09 → 30.06): 30.06", () => {
    assert.equal(bondLock(["2026-12-31", "2026-09-30", "2026-06-30"], "2026-06-30")("2027-01-06"), "2026-06-30");
  });
  it("z-9 iz yok, ayar var (eski veri / iz kaybı): güncel kilit; iz ile ayar ayrışırsa ayar son adım", () => {
    assert.equal(bondLockOf({ lockAt: () => "", lockNow: "2026-12-31" })("2027-01-06"), "2026-12-31");
    assert.equal(bondLock(["2026-12-31"], "2026-06-30")("2027-01-06"), "2026-06-30");
    assert.equal(bondLock(["2026-12-31"], "")("2027-01-06"), "");
  });
  it("tek kilit ve yalnız İLERİ alınan kilit: tur 2 ile AYNI (S-T4-1-K-İ = A — bağın tarihinden önceki son gün)", () => {
    assert.equal(bondLock(["2026-12-31"], "2026-12-31")("2027-01-06"), "2026-12-31");
    assert.equal(bondLock(["2026-12-31", "2027-01-31"], "2027-01-31")("2027-01-06"), "2026-12-31");
    assert.equal(bondLock(["2026-12-31", "2027-01-31"], "2027-01-31")("2026-12-31"), "");
  });
  it("z-10 (KULLANICIYA SORULMALI S-K3-2 — uç durum; bugünkü davranış sabit): geri alma hedefinin altındaki eski gün kalır (31.03 → 31.12 → 30.06; bağ 15.05 → 31.03)", () => {
    assert.equal(bondLock(["2026-03-31", "2026-12-31", "2026-06-30"], "2026-06-30")("2026-05-15"), "2026-03-31");
  });
});

const RULE = { "fatura:TF2:acik": 28000, "hareket:tb:kalan": 124540, "cari:T:gecikmis": 28000, "takvim:fatura:TF2": 28000, "fatura:FF3:acik": 0, "hareket:fb2:kalan": 1000000 };
const FREE = { "fatura:TF2:acik": 40800, "hareket:tb:kalan": 111740, "cari:T:gecikmis": 40800, "takvim:fatura:TF2": 40800, "fatura:FF3:acik": 1000000, "hareket:fb2:kalan": 0 };
const CASES = [
  ["z-5 31.12 → kaldır → 10.01 (SK-65 = A: kaldırılmış 31.12 sayılmaz)", ["", "2027-01-10"], FREE],
  ["z-6 31.12 → kaldır → 31.12 (yeniden koy)", ["", "2026-12-31"], RULE],
  ["z-7 31.12 → 30.09 → 30.06 (iki kez geri al)", ["2026-09-30", "2026-06-30"], FREE],
  ["z-8 31.12 → 31.12 (aynı gün)", ["2026-12-31"], RULE],
  ["z-3 31.12 → 30.06 → 10.01 (SK-65 = A kararın örneği: 408,00 / 1.117,40)", ["2026-06-30", "2027-01-10"], FREE],
];
describe("SK-65 = A — kilit sırası programın API'sinden (bütün okumalar)", () => {
  for (const [name, steps, want] of CASES) {
    it(name, { timeout: 180_000 }, async () => {
      const ctx = await boot({ now: `${TODAY}T09:00:00` });
      try {
        const ids = await buildChain({ api: ctx.api, must });
        for (const value of steps) await must(`kilit ${value || "kaldır"}`, ctx.api.put("/api/admin/period-lock", { lockedUntil: value, force: true }));
        assert.equal(ctx.store.get("SELECT value FROM settings WHERE key = 'ledger.lockedUntil'")?.value || "", steps.at(-1), "güncel kilit (veri tabanı)");
        const got = await readAll({ api: ctx.api, must, ids });
        const diff = Object.entries(want).filter(([key, value]) => got[key] !== value).map(([key, value]) => `${key}: program ${got[key]} ↔ beklenen ${value}`);
        assert.deepEqual(diff, []);
        assert.equal(got["cari:T:bakiye"], 152540, "bakiye değişmez");
      } finally {
        await ctx.server.close();
      }
    });
  }
});
