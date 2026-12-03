// 2.5.1 KİLİT PAKETİ TUR 2 — S-T4-1-K = A'nın DEVİR tarafı (öneri metni, AYNEN: "bağ için tarih + güncel kilit — devir planı ≤K ayrımını tarihle yapıyor; 'Ocak tahsilatı girildikten sonra Aralık
// kilidi' sık durumunda bugün devirli ≠ devirsiz"). Görev metni iş 1: "'Ocak tahsilatı girildikten sonra Aralık kilidi' sınıfında devirli = devirsiz; açıklanmamış fark 0". Devir gerçek veri
// karşılaştırması (test/devir-d3-gercek-veri.mjs) kilidi K sonrası veriden ÖNCE koyar (S24 = A) — bu sınıfı üretmez; burada AYRICA: test/fixtures/kilit-siniflar.mjs sınıfları KİLİTSİZ kurulur
// (Ocak bağları 06.01'de yazılır), Dönem Kilidi K 10.01'de konur, devir ön izlemesi (K) alınır; devirli (planın satırları + K sonrası satırlar, bağ devir kalemine yönelir) ↔ devirsiz (programın
// bugünkü tek borç sırası, güncel kilit K) her gün AYNI; S-T4-1 imzası (kilitBagImzasi) YOK; devirsiz kararın sayısını (EXPECTED) verir. Veri programın KENDİ API'sinden, sahte saat (ders 13).
// ESKİ KOD (taban) beklenen nedenle KIRMIZI: devirsiz yazım anı kuralıyla bağ önceliği (a: 408,00 / 1.117,40) ↔ devirli 280,00 / 1.245,40.
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { boot, must } from "./banka-210-ortak.mjs";
import { EXPECTED, K, buildClasses } from "./fixtures/kilit-siniflar.mjs";

const fixture = await import("./fixtures/devir-d3-esdeger.mjs");
const DAYS = ["2027-01-06", "2027-01-10", "2027-01-19", "2027-01-20", "2027-02-02"];
const RECEIVABLE = ["a", "b", "cb", "ck", "c2", "g", "z"];

async function waitPreview(api, body) {
  const started = await must("ön izleme", api.post("/api/admin/devir/preview", body));
  for (let i = 0; i < 1200; i += 1) {
    const job = await must("ön izleme durumu", api.get(`/api/admin/devir/preview/${started.id}`));
    if (job.state !== "running") return job;
    await new Promise(resolve => setTimeout(resolve, 50));
  }
  throw new Error("ön izleme bitmedi");
}

describe("S-T4-1-K = A — 'Ocak tahsilatı girildikten sonra Aralık kilidi': devirli = devirsiz", () => {
  let ctx;
  let ids;
  let job;
  before(async () => {
    ctx = await boot({ now: { time: "2027-01-05T10:00:00+03:00", fixed: true } });
    ids = await buildClasses({ api: ctx.api, must, clock: iso => ctx.server.clock.set(iso), lock: false });
    ctx.server.clock.set("2027-01-10T13:00:00+03:00");
    await must("kilit K (Ocak bağlarından sonra)", ctx.api.put("/api/admin/period-lock", { lockedUntil: K }));
    await ctx.app.ledger.snapshots.runPending();
    job = await waitPreview(ctx.api, { company: "sirket-001", cutoff: K, option: "borc-alacak" });
  });
  after(() => ctx?.server.close());

  it("ön koşul (veri tabanı — ders 3): bağlar 06.01 tarihli ve kilitten ÖNCE yazıldı; güncel kilit K; ön izleme bitti", () => {
    assert.equal(ctx.store.get("SELECT value FROM settings WHERE key = 'ledger.lockedUntil'").value, K);
    const lockAt = ctx.store.get("SELECT created_at AS at FROM audit_events WHERE type = 'ledger.period.locked' ORDER BY rowid LIMIT 1").at;
    const bond = ctx.store.get("SELECT date, created_at AS at FROM account_entries WHERE id = ?", ids.a_b);
    assert.deepEqual([bond.date, bond.at < lockAt], ["2027-01-06", true]);
    assert.equal(job.state, "done", JSON.stringify(job.error));
  });
  for (const key of RECEIVABLE) {
    it(`${key}: her gün devirli = devirsiz (gecikmiş ve açık kalemler); S-T4-1 imzası yok; ${"2027-01-10"} devirsiz = kararın sayısı`, () => {
      const eq = fixture.createEquivalence(ctx.store);
      const row = job.result.plan.newYear.cariler.find(item => item.cari === ids[key]);
      assert.ok(row, `${key} planda`);
      const outs = eq.compare(ids[key], row, K, DAYS, { redirect: true });
      for (const out of outs) {
        assert.equal(out.devirli, out.devirsiz, `${key} ${out.day} gecikmiş (devirli ${out.devirli} ↔ devirsiz ${out.devirsiz})`);
        assert.deepEqual(out.kalemDevirli, out.kalemDevirsiz, `${key} ${out.day} açık kalemler`);
      }
      assert.equal(eq.kilitBagImzasi(ids[key], job.result.plan, outs), null, `${key}: S-T4-1 imzası kalmaz`);
      const day = outs.find(out => out.day === "2027-01-10");
      assert.deepEqual(day.kalemDevirsiz, EXPECTED[key].items.map(item => `${item[2]}|${item[3]}`), `${key} 10.01 devirsiz açık kalemler = kararın sayısı`);
      assert.equal(day.devirsiz, EXPECTED[key].overdue, `${key} 10.01 gecikmiş = kararın sayısı`);
    });
  }
});
