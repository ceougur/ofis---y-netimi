// 2.5.1 KİLİT PAKETİ TUR 2 — S-T4-1-K = A (YANITLANDI 28.11 00:40 UTC — KULLANICI KARARIYLA ÖNERİ UYGULANDI (20:26 yetkisi, AYNEN: "bir süre ekran başında olmayacağım. sorularına baş mimar
// önerilerini uygula") = A): kilitten sonra kurulan bağın kilit sınırı BAĞIN TARİHİ ve GÜNCEL kilitle okunur (yazım anı değil); karşılıksız çek (S19) yazım anında kalır. Kararın sorusundaki
// üç satır (tohum 11 eşdeğeri — test/fixtures/kilit-siniflar.mjs sınıf a; ödenecek aynası e2) AYNEN, A sütunu (sayılar ELLE, sorunun metninden):
//   (1) bağ kilitten ÖNCE yazılmış (06.01 tarihli), kilit K sonra konmuş → 280,00 / 1.245,40 (e2: 172,00 / 800,00);
//   (2) kilit K iken yazılan bağ, kilit sonra KALDIRILMIŞ → 408,00 / 1.117,40 (e2: 300,00 / 672,00 — bağ önceliği, karar (2));
//   (3) kilit sonra 30.06'ya GERİ alınmış → 408,00 / 1.117,40 (kilit anında (30.06) FIS-1'in kapanışı yok → bağ önceliği; tur 1 türetmişti — burada ÖLÇÜLÜR).
// Kararın sorusunda OLMAYAN (rapor 'KULLANICIYA SORULMALI', öneri = programın bugünkü davranışı AYNEN): (4) kilit İLERİ alınmış (07.01 — bağın tarihi de artık kilitli) → kilitli dönemin
// (31.12) kilit anındaki kapanışı değişmez: 280,00 / 1.245,40; (5) kilit kaldırılıp yeniden K'ye konmuş → 280,00 / 1.245,40.
// Sayılar tek borç sırasından VE cari kartının yanıtından (ders 3; aynı sunucuda kilit değişince önbellek eski sonucu vermez — r-12). Sahte saat (ders 13), iki TZ'de koşulur.
// ESKİ KOD (taban t251-kilit-tur1) beklenen nedenle KIRMIZI: (1) 408,00 / 1.117,40 (yazım anında kilit yoktu), (2) ve (3) 280,00 / 1.245,40 (yazım anındaki kilit sürüyor); (4) (5) eski kodda da yeşil.
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { boot, must } from "./banka-210-ortak.mjs";
import { buildObligations } from "../server/lib/obligation-queue.mjs";
import { createObligationInput } from "../server/lib/obligation-input.mjs";
import { EXPECTED, K, buildClasses, viewOf } from "./fixtures/kilit-siniflar.mjs";

const DAY = "2027-01-10";
// Bağ önceliği (karar (2); test/kilit-s-t4-1-251.test.mjs kilitsiz beklentisiyle AYNI — ELLE): bağ 128,00 FIS-1'i kapatır (iade 175,20 + bağ 128,00 → açık 47,20); havale 47,20 FIS-1,
// 1.555,80 FIS-2 → FIS-3 408,00 + FIS-2 1.117,40. e2: bağ 128,00 AL-F1'e; Ödeme 700: AL-F1 372,00, AL-F2 328,00 → AL-F3 300,00 + AL-F2 672,00.
const FREE = {
  a: { items: [["a_f3", "receivable", "2026-12-22", 40800], ["a_f2", "receivable", "2027-01-19", 111740]], overdue: 40800, balance: 152540 },
  e2: { items: [["e2_p3", "payable", "2026-12-22", 30000], ["e2_p2", "payable", "2027-01-19", 67200]], overdue: 0, balance: -97200 },
};
const CASES = [
  // [ad, kurulumda kilit, kilitten sonraki adımlar (lockedUntil), beklenen]
  ["(1) bağ kilitten ÖNCE yazılmış, kilit K sonra konmuş → A: kural uygulanır (280,00 / 1.245,40)", false, [K], EXPECTED],
  ["(2) kilit K iken yazılan bağ, kilit sonra KALDIRILMIŞ → A: bağ önceliği (408,00 / 1.117,40)", true, [""], FREE],
  ["(3) kilit sonra 30.06'ya GERİ alınmış → A: bağ önceliği (408,00 / 1.117,40; ölçüldü)", true, ["2026-06-30"], FREE],
  ["(4) kilit İLERİ alınmış (07.01; bağın tarihi de kilitli) → kilitli dönemin kapanışı değişmez (280,00 / 1.245,40) — kararın sorusunda yok, öneri", true, ["2027-01-07"], EXPECTED],
  ["(5) kilit kaldırılıp yeniden K'ye konmuş → 280,00 / 1.245,40", true, ["", K], EXPECTED],
];

describe("S-T4-1-K = A — bağın kilit sınırı bağın TARİHİ ve GÜNCEL kilitle (yazım anı değil)", () => {
  for (const [name, lockAtBuild, steps, want] of CASES) {
    it(name, { timeout: 180_000 }, async () => {
      const ctx = await boot({ now: { time: "2027-01-05T10:00:00+03:00", fixed: true } });
      try {
        const ids = await buildClasses({ api: ctx.api, must, clock: iso => ctx.server.clock.set(iso), lock: lockAtBuild });
        const lockAt = () => ctx.store.get("SELECT created_at AS at FROM audit_events WHERE type = 'ledger.period.locked' ORDER BY rowid LIMIT 1")?.at || "";
        const bond = ctx.store.get("SELECT date, created_at AS at FROM account_entries WHERE id = ?", ids.a_b);
        // Ön koşul (veri tabanından — ders 3): bağın tarihi 06.01.2027; kurulumda kilit konmadıysa bağ kilitten ÖNCE yazıldı, konduysa SONRA.
        assert.equal(bond.date, "2027-01-06");
        if (lockAtBuild) assert.ok(bond.at > lockAt(), "bağ kilitten sonra yazıldı");
        ctx.server.clock.set("2027-01-10T13:00:00+03:00");
        for (const value of steps) await must(`kilit ${value || "kaldır"}`, ctx.api.put("/api/admin/period-lock", { lockedUntil: value }));
        assert.equal(ctx.store.get("SELECT value FROM settings WHERE key = 'ledger.lockedUntil'")?.value || "", steps.at(-1), "güncel kilit (veri tabanı)");
        if (!lockAtBuild) assert.ok(bond.at < lockAt(), "bağ kilitten ÖNCE yazıldı");
        const input = createObligationInput({ store: ctx.store });
        for (const key of ["a", "e2"]) {
          const got = viewOf({ store: ctx.store, input, buildObligations, ids, key, day: DAY });
          assert.deepEqual(got.items, want[key].items, `${key} açık kalemler`);
          assert.equal(got.overdue, want[key].overdue, `${key} ${DAY} gecikmiş`);
          assert.equal(got.balance, want[key].balance, `${key} bakiye (kalemler toplamı)`);
          const detail = await must(`${key} cari kartı`, ctx.api.get(`/api/workspace/accounts/${ids[key]}`));
          assert.equal(Math.round(detail.totals.balance * 100), want[key].balance, `${key} cari kartının bakiyesi`);
          assert.equal(Math.round((detail.totals.overdueDebt || 0) * 100), want[key].overdue, `${key} cari kartının Gecikmiş Borç'u (aynı sunucu — kilit değişince önbellek yenilenir)`);
        }
      } finally {
        await ctx.server.close();
      }
    });
  }
});
