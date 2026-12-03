// 2.5.2 D4a TUR 4 — BM-D4A2-AK-2 (c): donmuş defterin İŞ PARÇACIĞI kipi (ayrı, salt okunur bağlantı — lib/ledger-freeze-worker.mjs) = ana iş parçacığının canlı türetmesi.
// Kök neden (d4a4-tasarim.md §0): tabandaki B4 kırmızısı işçi hatası DEĞİLDİ — B3 ilk denetiminde düşünce kilidini (2.4.9 dondurma) kurmadan çıkıyor, B4 fikstürün göçle açılmış
// bekleyen 2.4.9 koşusunu (S13 = A boşluk kuralı) genişletiyordu. Bu dosya işçi ↔ canlı eşitliğini B3'ten BAĞIMSIZ üç veride tutar:
//   (1) 2.4.9 sürümünün gerçek koduyla üretilmiş veri (test/fixtures/surum-2.4.9-s127; göçle güncel şema): bekleyen göç koşusu (2.4.9 kuralı) işçide = 2.4.9 kopyasının ana iş
//       parçacığındaki türetmesi; ileri kilit (güncel kural) işçide = canlı türetme.
//   (2) devirsiz dosya (ortak devir senaryosu, programın API'si): Dönem Kilidi programın ucuyla ileri alınır → işçi koşusu → donmuş = canlı; Mutabakat 'ledger:rule-diff' YEŞİL.
//   (3) devirli dosya (aynı senaryo + gerçek devir, takas; yeni yıl dosyası): devir satırlarıyla (vat_openings, devir evrakı, devir kartı) K sonrası kilit → işçi = canlı.
// Saat sahte (ders 13); sayılar veri tabanından / yanıttan (ders 3).
import assert from "node:assert/strict";
import path from "node:path";
import { after, before, describe, it } from "node:test";
import { createClock } from "../server/lib/clock.mjs";
import { createStore, openDatabase } from "../server/lib/db.mjs";
import { leanStore } from "../server/lib/lean-rows.mjs";
import { buildRule249 } from "../server/lib/ledger-rule-249/index.mjs";
import { runMigrations } from "../server/lib/migrations.mjs";
import { createPeriod } from "../server/lib/period.mjs";
import { createRouter } from "../server/lib/router.mjs";
import { registerLedgerRoutes } from "../server/routes/ledger.mjs";
import { __devirUygulamaTest } from "../server/routes/devir.mjs";
import { K, NOW, applyDry, dbPathOf, readDb, scenario } from "./fixtures/devir-d4b1-ortak.mjs";
import { must, restart, takas } from "./fixtures/devir-d4b2-ortak.mjs";
import { unpackFixture } from "./guvenilirlik/fikstur.mjs";

const silent = { info() {}, warn() {}, error() {} };
const canon = entries => entries.map(entry => ({ id: entry.id, date: entry.date, source: entry.source || "", text: entry.text || "", lines: entry.lines.map(line => [line.account, line.sub || "", line.party || "", line.debit, line.credit]) }));
const ledgerOf = (store, now, extra = {}) => registerLedgerRoutes(createRouter(), { store, now, auth: null, audit: () => {}, events: null, period: createPeriod({ store, now }), integrity: () => null, money: null, config: {}, log: silent, ...extra });

/** Kapalı dosyada: donmuş (from, through] = canlı türetme (ana iş parçacığı, ayrı bağlantı). Dönüş: karşılaştırılan madde sayısı. */
function frozenEqualsLive(file, from, label) {
  const db = openDatabase(file);
  try {
    const store = createStore(db);
    const now = createClock({ time: NOW.time, fixed: true });
    const ledger = ledgerOf(store, now);
    const through = ledger.snapshots.coverage();
    assert.ok(through > from, `${label}: kapsam ${through} > ${from}`);
    const frozen = canon(ledger.snapshots.entries().filter(entry => entry.date > from && entry.date <= through));
    const live = canon(ledger.build().filter(entry => entry.date > from && entry.date <= through));
    assert.ok(live.length > 0, `${label}: karşılaştırılacak madde var`);
    assert.deepStrictEqual(frozen, live, `${label}: iş parçacığının donmuş maddeleri = canlı türetme (${from} → ${through})`);
    return live.length;
  } finally {
    db.close();
  }
}
/** Programın ucuyla kilit + işçi koşusunun bitişi (veri tabanından okunur; bekleyen koşu kalmaz, son koşu 'done'). */
async function lockAndWait(api, file, lockedUntil) {
  await must("Dönem Kilidi", api.put("/api/admin/period-lock", { lockedUntil }));
  for (let i = 0; i < 2400; i += 1) {
    const state = readDb(file, db => ({ pending: db.get("SELECT COUNT(*) AS n FROM ledger_snapshot_runs WHERE state IN ('pending', 'running')").n, last: db.get("SELECT state, through, rule_version AS rule FROM ledger_snapshot_runs ORDER BY no DESC LIMIT 1") }));
    if (!state.pending && state.last?.state === "done" && state.last.through === lockedUntil) return state.last;
    await new Promise(resolve => setTimeout(resolve, 25));
  }
  throw new Error("dondurma koşusu bitmedi");
}
const ruleDiffOf = async api => (await must("Mutabakat Testi", api.get("/api/workspace/ledger/integrity"))).checks.find(check => check.code === "ledger:rule-diff");

for (const name of ["surum-2.4.9-s127", "surum-2.4.9-s127-kilitsiz"]) describe(`D4a TUR 4 (c) — 2.4.9 verisi (${name}): iş parçacığı (göç koşusu 2.4.9 kuralı + ileri kilit güncel kural) = ana iş parçacığı`, () => {
  let fixture;
  let db;
  let store;
  let file;
  before(() => {
    fixture = unpackFixture(name);
    file = path.join(fixture.dataDir, "destekofis.sqlite");
    db = openDatabase(file);
    store = createStore(db);
    runMigrations(store, { backupDir: null, log: silent });
  });
  after(() => {
    try {
      db?.close();
    } catch {
      // kapalı
    }
    fixture?.cleanup();
  });

  it("bekleyen koşular işçide tamamlanır; 2.4.9 kurallı kısım = 2.4.9 kopyası, güncel kurallı kısım = canlı (kilit ileri alınınca)", async () => {
    const now = createClock({ time: "2027-01-10T10:00:00+03:00", fixed: true });
    const ledger = ledgerOf(store, now, { config: { dbPath: file }, freezeBatchLines: 50 });
    const S = ledger.snapshots;
    const runs = store.all("SELECT no, state, through, rule_version AS rule, reason FROM ledger_snapshot_runs ORDER BY no");
    await S.runPending();
    assert.equal(store.get("SELECT COUNT(*) AS n FROM ledger_snapshot_runs WHERE state = 'pending'").n, 0, `bekleyen koşu kalmadı (önce: ${JSON.stringify(runs)})`);
    const gap = S.coverage();
    // (a) 2.4.9 kurallı koşu(lar)ın satırları = 2.4.9 kopyasının ana iş parçacığındaki türetmesi (aynı kapsam).
    const rule249 = store.all("SELECT through FROM ledger_snapshot_runs WHERE state = 'done' AND rule_version = '2.4.9' ORDER BY no");
    if (gap && rule249.length) {
      const until = rule249.at(-1).through;
      const copy = canon(buildRule249(leanStore(store)).filter(entry => entry.date <= until));
      assert.ok(copy.length > 0, "2.4.9 kopyasında madde var");
      assert.deepStrictEqual(canon(S.entries().filter(entry => entry.date <= until)), copy, "işçinin 2.4.9 kurallı donmuş maddeleri = 2.4.9 kopyası (ana iş parçacığı)");
    }
    // (b) İleri kilit: güncel kural işçide = canlı.
    const days = store
      .all("SELECT date FROM account_entries WHERE date > ?1 UNION SELECT date FROM cash_entries WHERE date > ?1 UNION SELECT date FROM payments WHERE date > ?1 UNION SELECT issue_date FROM invoices WHERE issue_date > ?1 AND status = 'issued' ORDER BY 1", gap || "")
      .map(row => row.date)
      .filter(day => day && day <= "2027-01-10");
    assert.ok(days.length >= 1, `kapsamdan sonra hareket günü var: ${days.length}`);
    const target = days[Math.floor((days.length - 1) / 2)];
    const period = createPeriod({ store, now });
    store.tx(() => {
      const value = period.setLock(target);
      S.lockChanged({ next: value, user: { id: "d4a4", display_name: "D4a4 Testi" }, reason: "lock" });
    });
    const done = await S.runPending();
    assert.equal(done.phase, "tamam", JSON.stringify(done));
    assert.equal(S.coverage(), target);
    const last = store.get("SELECT rule_version AS rule FROM ledger_snapshot_runs WHERE state = 'done' ORDER BY no DESC LIMIT 1");
    assert.notEqual(last.rule, "2.4.9", "ileri kilit güncel kuralla dondurulur");
    const live = canon(ledger.build().filter(entry => entry.date > gap && entry.date <= target));
    assert.ok(live.length > 0, "yeni dönemde madde var");
    assert.deepStrictEqual(canon(S.entries().filter(entry => entry.date > gap)), live, "işçinin güncel kurallı donmuş maddeleri = canlı türetme");
    await S.close();
  });
});

describe("D4a TUR 4 (c) — devirsiz dosya: programın Dönem Kilidi ucu → işçi = canlı; Kural Değişikliği Farkı yeşil", () => {
  let ctx;
  let file;
  before(async () => {
    ctx = await scenario({});
    file = dbPathOf(ctx.side);
  });
  after(() => ctx?.side.server.close());

  it("kilit 03.01.2027 (K sonrası hareketler dahil): koşu 'done', donmuş = canlı, ledger:rule-diff YEŞİL", async () => {
    const run = await lockAndWait(ctx.api, file, "2027-01-03");
    assert.ok(run.rule && run.rule !== "2.4.9", `güncel kural: ${run.rule}`);
    const diff = await ruleDiffOf(ctx.api);
    assert.ok(!diff || diff.ok, JSON.stringify(diff));
    await ctx.side.server.app.close();
    assert.ok(frozenEqualsLive(file, "", "devirsiz") > 5);
  });
});

describe("D4a TUR 4 (c) — devirli dosya (gerçek devir, takas): K sonrası kilit → işçi = canlı (devir satırlarıyla)", () => {
  let ctx;
  let next;
  let file;
  before(async () => {
    ctx = await scenario({});
    await applyDry(ctx.api, { option: "borc-alacak" });
    __devirUygulamaTest.olcumSartAtla = true;
    try {
      const done = await takas(ctx.api);
      assert.equal(done.job.state, "done", JSON.stringify(done.job.nedenler || done.job.error || {}).slice(0, 600));
    } finally {
      __devirUygulamaTest.olcumSartAtla = false;
    }
    next = await restart(ctx.side);
    file = next.server.app.config.dbPath;
  });
  after(() => next?.server.close());

  it("ön koşul (veri tabanı): yeni yıl dosyasında devir satırları var (devir kartı, devir evrak olayı)", () => {
    const counts = readDb(file, db => ({
      plans: db.get("SELECT COUNT(*) AS n FROM plans WHERE devir_run <> ''").n,
      cheques: db.get("SELECT COUNT(*) AS n FROM cheque_events WHERE devir_run <> '' AND kind = 'devir'").n,
      after: db.get("SELECT COUNT(*) AS n FROM account_entries WHERE date > ?", K).n,
    }));
    assert.ok(counts.plans > 0 && counts.cheques > 0 && counts.after > 0, JSON.stringify(counts));
  });

  it("kilit 03.01.2027: koşu 'done'; K sonrası donmuş = canlı; ledger:rule-diff YEŞİL", async () => {
    const run = await lockAndWait(next.api, file, "2027-01-03");
    assert.ok(run.rule && run.rule !== "2.4.9", `güncel kural: ${run.rule}`);
    const diff = await ruleDiffOf(next.api);
    assert.ok(!diff || diff.ok, JSON.stringify(diff));
    await next.server.app.close();
    assert.ok(frozenEqualsLive(file, K, "devirli") > 3);
  });
});
