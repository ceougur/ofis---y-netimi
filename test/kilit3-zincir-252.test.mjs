// 2.5.2 KİLİT PAKETİ TUR 3 — kilit zinciri ve kilit değişiminden sonra BÜTÜN okuma yolları (cari kâhini d75 / d71 farkları — docs/devir/2.5.2-DEVAM/kilit3-girdi.md G1 / G2 / G3).
// Kurgu test/fixtures/kilit3-zincir.mjs (programın API'si; kâhin senaryolarının adımları). Kilit sırası k1 31.12 → k2 10.01 (İLERİ) → k3 30.06 (GERİ) → k4 10.01 (yeniden İLERİ — SK-65)
// → k5 kaldır. Beklenen sayılar ELLE, karar metninden (iş listesi D — AYNEN görev metninde):
//   S-T4-1 = A / 28 = A (kilitli dönemde bağsız kapanmış kalem kilitten sonraki bağla açılmaz; bağ bağsız ödeme gibi dağılır), S-T4-1-K = A (bağın tarihi + GÜNCEL kilit), S-T4-1-K-İ = A
//   (İLERİ alınınca bağın tarihinden önceki SON kilit günü), SK-65 = A (geri alınmış / kaldırılmış kilidin günü sonradan İLERİ konunca SAYILMAZ: 31.12 → 30.06 → 10.01 → 408,00 / 1.117,40),
//   S255 = A (bağlı ödeme önce faturanın GÖSTERİLEN açığını kapatır).
//   T (tohum 11 eşdeğeri): k1 / k2 TF2 280,00 + tb 1.245,40 (gecikmiş 280,00); k3 / k4 / k5 TF2 408,00 + tb 1.117,40 (gecikmiş 408,00); bakiye 1.525,40.
//   F (madde 28 F1–F3): k1 / k2 FF3 0 + fb2 10.000 (gecikmiş 0); k3 / k4 / k5 FF3 10.000 (05.01 — gecikmiş 10.000) + fb2 0; bakiye 10.000.
//   SK (S255 + kilit): k1 / k2 — 10.12 bağsız 300 kilitli dönemde SKF'nin gösterilen açığını kapatmış → 10.01 bağı 300 bağsız gibi en eski açık borca (SKF2, 05.01): SKF kendi 600 (kartta 600,
//      gösterilen 0), KSK ödenen 0 / kalan 600, SKF2 0, gecikmiş 0; k3 / k4 / k5 (bağın sınırı yok) — bağ SKF'nin gösterilen 300'ünü kapatır, 10.12 bağsız karta: SKF kendi 300 (kartta 300),
//      KSK ödenen 300 (200 + 100), SKF2 300, gecikmiş 300; bakiye 600.
//   G: GF 600 her adımda (gecikmiş 600).
//   MH (Mahsup Et + kilit — G2; KULLANICIYA SORULMALI S-K3-1): yalnız İKİ okumada AYNI olan sayılar denetlenir (bakiye 10.000; NET görünüm: k1 / k2 gecikmiş 0, takvimde MHF3 YOK, Kalan mb 10.000;
//      k3 / k4 / k5 gecikmiş 10.000, takvimde MHF3 10.000, MHA 0, mb 0). Fatura durumundaki MHA / MHF3 (k1 / k2) soru yanıtlanınca.
// Her adımda AYNI sayı: fatura kartı = Faturalar listesi = takvim (zil / şerit) = Anlık Durum › Vade Takip = cari kartı = Cari Listesi = Anlık Durum kartı (önbellekli okumalar kilit
// değişimini görmeli — G1). Sahte saat (bugün 15.01.2027, akar — ders 13), iki TZ'de koşulur.
// ESKİ KOD (taban t252-kilit3-taban) beklenen nedenle KIRMIZI: k3 / k5 takvim TF2 280,00 / tb 1.245,40 / FF3 yok (önbellek k1'in sonucu — G1); k4 TF2 280,00 (31.12 sayılıyor — SK-65);
// k1 / k2 SK SKF2 300 / KSK ödenen 300 (kartın tuttuğu kısım sınırda yok — G3); Anlık Durum gecikmişi k3'te eski.
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { boot, must } from "./banka-210-ortak.mjs";
import { buildChain, readAll, TODAY } from "./fixtures/kilit3-zincir.mjs";

const LOCKED = {
  "fatura:TF2:acik": 28000, "hareket:tb:kalan": 124540, "cari:T:gecikmis": 28000, "takvim:fatura:TF2": 28000, "takvim:hareket:tb": 124540, "vadeTakip:fatura:TF2": 28000, "vadeTakip:hareket:tb": 124540,
  "fatura:FF3:acik": 0, "hareket:fb2:kalan": 1000000, "cari:F:gecikmis": 0, "takvim:fatura:FF3": "yok", "vadeTakip:fatura:FF3": "yok", "vadeTakip:hareket:fb2": 1000000,
  "fatura:SKF:acik": 60000, "fatura:SKF:gosterilen": 0, "fatura:SKF:kartta": 60000, "fatura:SKF:liste:gosterilen": 0, "kart:KSK:odenen": 0, "kart:KSK:kalan": 60000,
  "kart:KSK:taksit1:odenen": 0, "kart:KSK:taksit2:odenen": 0, "kart:KSK:taksit3:odenen": 0, "fatura:SKF2:acik": 0, "fatura:SKF2:liste:gosterilen": 0, "cari:SK:gecikmis": 0, "takvim:fatura:SKF2": "yok",
  "cari:MH:gecikmis": 0, "takvim:fatura:MHF3": "yok", "hareket:mb:kalan": 1000000,
};
const FREE = {
  "fatura:TF2:acik": 40800, "hareket:tb:kalan": 111740, "cari:T:gecikmis": 40800, "takvim:fatura:TF2": 40800, "takvim:hareket:tb": 111740, "vadeTakip:fatura:TF2": 40800, "vadeTakip:hareket:tb": 111740,
  "fatura:FF3:acik": 1000000, "hareket:fb2:kalan": 0, "cari:F:gecikmis": 1000000, "takvim:fatura:FF3": 1000000, "vadeTakip:fatura:FF3": 1000000, "vadeTakip:hareket:fb2": "yok",
  "fatura:SKF:acik": 30000, "fatura:SKF:gosterilen": 0, "fatura:SKF:kartta": 30000, "fatura:SKF:liste:gosterilen": 0, "kart:KSK:odenen": 30000, "kart:KSK:kalan": 30000,
  "kart:KSK:taksit1:odenen": 20000, "kart:KSK:taksit2:odenen": 10000, "kart:KSK:taksit3:odenen": 0, "fatura:SKF2:acik": 30000, "fatura:SKF2:liste:gosterilen": 30000, "cari:SK:gecikmis": 30000, "takvim:fatura:SKF2": 30000,
  "cari:MH:gecikmis": 1000000, "takvim:fatura:MHF3": 1000000, "fatura:MHA:acik": 0, "fatura:MHF3:acik": 1000000, "hareket:mb:kalan": 0,
};
const ALWAYS = { "cari:T:bakiye": 152540, "cari:F:bakiye": 1000000, "cari:MH:bakiye": 1000000, "cari:SK:bakiye": 60000, "cari:G:bakiye": 60000, "fatura:GF:acik": 60000, "cari:G:gecikmis": 60000, "takvim:fatura:GF": 60000 };
const STEPS = [
  ["k1 kilit 31.12", null, LOCKED],
  ["k2 kilit 10.01'e İLERİ (S-T4-1-K-İ = A: L_b = 31.12)", "2027-01-10", LOCKED],
  ["k3 kilit 30.06'ya GERİ (S-T4-1-K = A: güncel kilit)", "2026-06-30", FREE],
  ["k4 kilit yeniden 10.01'e İLERİ (SK-65 = A: geri alınmış 31.12 sayılmaz → L_b = 30.06)", "2027-01-10", FREE],
  ["k5 kilit kaldırıldı (S-T4-1-K = A: bağ önceliği)", "", FREE],
];

describe("Kilit paketi tur 3 — kilit zinciri ve kilit değişiminden sonra bütün okuma yolları (G1 takvim / SK-65 / G3 S255 + kilit)", () => {
  it("her kilit adımında karar sayıları ve bütün okumalar aynı", { timeout: 300_000 }, async () => {
    const ctx = await boot({ now: `${TODAY}T09:00:00` });
    try {
      const ids = await buildChain({ api: ctx.api, must });
      const failures = [];
      for (const [name, value, want] of STEPS) {
        if (value !== null) await must(`kilit ${value || "kaldır"}`, ctx.api.put("/api/admin/period-lock", { lockedUntil: value, force: true }));
        const lock = ctx.store.get("SELECT value FROM settings WHERE key = 'ledger.lockedUntil'")?.value || "";
        assert.equal(lock, value === null ? "2026-12-31" : value, `${name}: güncel kilit (veri tabanı)`);
        const got = await readAll({ api: ctx.api, must, ids });
        for (const [key, expected] of Object.entries({ ...ALWAYS, ...want })) if (got[key] !== expected) failures.push(`${name} ${key}: program ${got[key]} ↔ beklenen ${expected}`);
        // Aynı sayı her yolda (G1): takvim ve Vade Takip fatura kartının / hareketin okumasıyla aynı.
        for (const inv of ["TF2", "FF3", "SKF2", "GF"]) {
          const own = got[`fatura:${inv}:acik`];
          if (own > 0 && got[`vadeTakip:fatura:${inv}`] !== own) failures.push(`${name} Vade Takip ${inv} ${got[`vadeTakip:fatura:${inv}`]} ↔ fatura kartı ${own}`);
        }
        // Cari Listesi ve Anlık Durum kartı (önbellekli özet) cari kartlarının Gecikmiş Borç toplamıyla aynı.
        const list = await must("Cari Listesi", ctx.api.get("/api/workspace/accounts?status=all&limit=500"));
        const rows = Array.isArray(list) ? list : list.accounts || list.items || list.rows || [];
        for (const key of ["T", "F", "G", "MH", "SK"]) {
          const row = rows.find(r => r.id === ids[key]);
          const listed = row ? Math.round(row.overdue * 100) : "satır yok";
          if (listed !== got[`cari:${key}:gecikmis`]) failures.push(`${name} Cari Listesi ${key} gecikmiş ${listed} ↔ cari kartı ${got[`cari:${key}:gecikmis`]}`);
        }
        const overview = await must("Anlık Durum", ctx.api.get("/api/workspace/overview"));
        const sumOverdue = ["T", "F", "G", "MH", "SK"].reduce((sum, key) => sum + got[`cari:${key}:gecikmis`], 0);
        if (Math.round(overview.receivable.overdue * 100) !== sumOverdue) failures.push(`${name} Anlık Durum gecikmiş ${Math.round(overview.receivable.overdue * 100)} ↔ cari kartları ${sumOverdue}`);
      }
      assert.deepEqual(failures, []);
    } finally {
      await ctx.server.close();
    }
  });
});
