// 2.5.1 KİLİT PAKETİ — S-T4-1 = A (KULLANICI 27.11.2026 18:16 UTC, AYNEN: "önerlerini uygula" — Dönem Kilidi'nden sonra kurulan bağ (faturaya bağlı tahsilat / mahsup) faturanın kilit
// anındaki bağsız kapanışını KAYDIRMAZ; karar 28 = A ile aynı çizgi; örnekte açık kalemler 280,00 / 1.245,40, gecikmiş 280,00, bakiye 1.525,40; program düzeltilir).
// BAŞ MİMAR OKUMASI (kullanıcıya gösterildi): "kilitli dönemde bağsız kapanmış kısım" kilit anındaki GERÇEK durumda ölçülür; sonradan kurulan bağ yalnız o anda AÇIK kalan kısmı kapatır,
// fazlası bağsız gibi vadesi en önce gelen açık borca gider ("program bunu kayıtta yazar" — kapatanlarda "Bağsız (kilitli dönemde kapanmıştı)"). Kilit kaldırılınca bağ önceliği.
// Veri programın KENDİ API'sinden (test/fixtures/kilit-siniflar.mjs); beklenen sayılar ELLE, karar metninden (fikstürün EXPECTED'ı ve aşağıdaki kilitsiz sayılar). Sayılar cari kartının
// yanıtından da (ders 3) okunur. Sahte saat (ders 13), iki TZ'de koşulur.
// ESKİ KOD (taban t251-kilit-taban) beklenen nedenle KIRMIZI: a / cb / g "bağ kilitli bağsız kapanışı kaydırıyor" (408,00 / 1.117,40 — tur 4 tohum 11), e / e2 ödenecek yönünde aynı
// (NET görünümde alış faturasının bağsız kapanışı ölçülmüyordu); b / ck / d eski kodda da yeşil (S-T4-1'in koşulu: kilitli kapanışta bağlı kapatıcı — D3 tur 5 ölçümü).
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { boot, must } from "./banka-210-ortak.mjs";
import { buildObligations } from "../server/lib/obligation-queue.mjs";
import { createObligationInput } from "../server/lib/obligation-input.mjs";
import { CLASSES, EXPECTED, K, buildClasses, viewOf } from "./fixtures/kilit-siniflar.mjs";

const LOCKED_LABEL = "Bağsız (kilitli dönemde kapanmıştı)";
const DAY = "2027-01-10";

async function world(lock) {
  const ctx = await boot({ now: { time: "2027-01-05T10:00:00+03:00", fixed: true } });
  const ids = await buildClasses({ api: ctx.api, must, clock: iso => ctx.server.clock.set(iso), lock });
  return { ctx, ids, view: (key, extra = {}) => viewOf({ store: ctx.store, input: createObligationInput({ store: ctx.store }), buildObligations, ids, key, day: DAY, ...extra }) };
}

describe("S-T4-1 = A — kilitten sonra kurulan bağ kilit anındaki bağsız kapanışı kaydırmaz (sınıf sınıf)", () => {
  let w;
  before(async () => {
    w = await world(true);
  });
  after(() => w?.ctx.server.close());

  it("veri tabanı (ders 3): kilit K; bağlı tahsilat / ödemeler kilitten SONRA yazıldı, tarihleri K'den sonra, hedefleri ≤K belge", () => {
    const { ctx, ids } = w;
    assert.equal(ctx.store.get("SELECT value FROM settings WHERE key = 'ledger.lockedUntil'").value, K);
    const lockAt = ctx.store.get("SELECT created_at AS at FROM audit_events WHERE type = 'ledger.period.locked' ORDER BY rowid DESC LIMIT 1").at;
    for (const [entry, target] of [["a_b", "a_f1"], ["b_b", "b_g1"], ["cb_b", "cb_f"], ["ck_b", "ck_f"], ["c2_b1", "c2_f"], ["c2_b2", "c2_f"], ["e_b", "e_p1"], ["e2_b", "e2_p1"], ["g_b1", "g_f1"], ["g_b2", "g_f1"]]) {
      const row = ctx.store.get("SELECT date, invoice_id AS inv, created_at AS at FROM account_entries WHERE id = ?", ids[entry]);
      assert.deepEqual([row.inv, row.date > K, row.at > lockAt], [ids[target], true, true], entry);
    }
    assert.equal(ctx.store.get("SELECT COUNT(*) AS n FROM invoice_offsets WHERE invoice_id = ?", ids.d_s).n, 1, "d: mahsup yazıldı");
  });

  for (const key of CLASSES) {
    it(`${key}: açık kalemler, ${DAY} gecikmiş ve bakiye kararın sayıları (tek borç sırası + cari kartının yanıtı)`, async () => {
      const got = w.view(key);
      const want = EXPECTED[key];
      assert.deepEqual(got.items, want.items, `${key} açık kalemler`);
      assert.equal(got.overdue, want.overdue, `${key} gecikmiş`);
      assert.equal(got.balance, want.balance, `${key} bakiye (kalemler toplamı)`);
      const detail = await must(`${key} cari kartı`, w.ctx.api.get(`/api/workspace/accounts/${w.ids[key]}`));
      assert.equal(Math.round(detail.totals.balance * 100), want.balance, `${key} programın cari bakiyesi`);
      assert.equal(Math.round((detail.totals.overdueDebt || 0) * 100), want.overdue, `${key} cari kartının Gecikmiş Borç'u`);
    });
  }

  it("a (tohum 11 eşdeğeri) — fatura kartı: FIS-1'in kapatanları YALNIZ iade 175,20 + bağsız havale 175,20; 128,00 FIS-3'ü \"Bağsız (kilitli dönemde kapanmıştı)\" diye kapatır", async () => {
    const { ctx, ids } = w;
    const f1 = await must("FIS-1", ctx.api.get(`/api/workspace/invoices/${ids.a_f1}`));
    const f3 = await must("FIS-3", ctx.api.get(`/api/workspace/invoices/${ids.a_f3}`));
    const shape = invoice => (invoice.closers || invoice.settlement?.closers || []).map(row => [row.modeLabel, Math.round(row.amount * 100)]).sort();
    assert.deepEqual(shape(f1), [["Bağlı", 17520], ["Otomatik (vadesi en önce gelen)", 17520]].sort(), `FIS-1 kapatanları: ${JSON.stringify(shape(f1))}`);
    assert.deepEqual(shape(f3), [[LOCKED_LABEL, 12800]], `FIS-3 kapatanları: ${JSON.stringify(shape(f3))}`);
  });

  it("e (ödenecek yönü) — fatura durumu ve NET görünüm aynı: AL-1 kapalı (iade + bağsız Ödeme), 128,00 AL-3'te kilitli kapanış", () => {
    const side = buildObligations(createObligationInput({ store: w.ctx.store }).accountInput(w.ids.e, DAY));
    assert.equal(side.invoices.get(w.ids.e_p1).open, 0);
    assert.equal(side.invoices.get(w.ids.e_p3).open, 280);
    assert.equal(side.invoices.get(w.ids.e_p2).open, 1245.4);
    assert.deepEqual(side.invoices.get(w.ids.e_p3).closers.map(row => [row.mode, row.amount]), [["locked", 128]]);
  });
});

describe("S-T4-1 = A — kilit YOKKEN bağ önceliği aynen (karar (2); kural yalnız kilitli dönemde)", () => {
  let w;
  before(async () => {
    w = await world(false);
  });
  after(() => w?.ctx.server.close());
  // Elle (karar (2)): kilitsiz a — bağ 128,00 FIS-1'i kapatır (iade 175,20 + bağ 128,00 → açık 47,20); 11.08 havale 47,20 FIS-1, 1.555,80 FIS-2 → FIS-3 408,00 + FIS-2 1.117,40.
  // e2 — bağ 128,00 AL-F1'e; 11.08 Ödeme 700: AL-F1 372,00, AL-F2 328,00 → AL-F3 300,00 + AL-F2 672,00.
  const UNLOCKED = {
    a: [["a_f3", "receivable", "2026-12-22", 40800], ["a_f2", "receivable", "2027-01-19", 111740]],
    e2: [["e2_p3", "payable", "2026-12-22", 30000], ["e2_p2", "payable", "2027-01-19", 67200]],
    b: [["b_g3", "receivable", "2026-12-22", 30000], ["b_g2", "receivable", "2027-01-19", 67200]],
  };
  for (const [key, items] of Object.entries(UNLOCKED)) {
    it(`${key} (kilitsiz): bağ hedefini kapatır, bağsız ödeme serbest kalır — ${JSON.stringify(items.map(row => row[3] / 100))}`, () => {
      assert.equal(w.ctx.store.get("SELECT COUNT(*) AS n FROM audit_events WHERE type LIKE 'ledger.period.%'").n, 0, "kilit izi yok");
      assert.deepEqual(w.view(key).items, items);
    });
  }
});
