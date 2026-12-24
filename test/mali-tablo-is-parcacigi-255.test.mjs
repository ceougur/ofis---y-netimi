// 2.5.5 tablo-m M23 (3.2): mali tabloların iş parçacığı Rapor Merkezi'nin yöneticisinden. (a) Aynı rapor aynı anda 10 kez istenince TEK hesap başlar; (b) hesap sürerken şirket / sunucu
// kapanınca iş parçacığı kapanışta GERÇEKTEN biter (veri dosyası taşınabilir) ve bekleyen istek açık cümleyle 503 alır; (c) hatanın kodu ve cümlesi aynı kalır; (d) kilit geri alınıp yeniden
// donunca önbellek yenilenir; (e) Büyük Defter'in sonucu 8'lik önbelleğe girmez (yalnız son sonuç).
// Eski kodda (t255-taban) kırmızı: yönetici yok (stats / close yok), on istek on iş parçacığı açar, kapanışta canlı iş parçacığı kalır.
import assert from "node:assert/strict";
import { renameSync } from "node:fs";
import path from "node:path";
import { after, before, describe, it } from "node:test";
import { lockAndWait } from "./fixtures/donma-bekle.mjs";
import { boot, must } from "./banka-210-ortak.mjs";

const FS = "/api/workspace/financial-statements";
const NOW = "2026-10-08T12:00:00+03:00";
const statements = ctx => ctx.app.context.financialStatements;
const YEAR = `${FS}/income-statement?from=2026-01-01&to=2026-12-31`;

describe("2.5.5 M23 — mali tablo iş parçacığı", () => {
  let ctx;
  let api;
  before(async () => {
    ctx = await boot({ now: { time: NOW, fixed: true } });
    api = ctx.api;
    await must("kasa girişi", api.post("/api/workspace/cash", { kind: "in", amount: "1000", description: "Danışmanlık", date: "2026-02-01" }));
  });
  after(() => ctx?.server.close());

  it("10 eşzamanlı istek tek hesap başlatır; hepsi aynı sayıyı alır; sonraki istek önbellekten", async () => {
    const before = statements(ctx).stats.started;
    const all = await Promise.all(Array.from({ length: 10 }, () => must("gelir tablosu", api.get(YEAR))));
    assert.deepEqual(all.map(out => out.subtotals.donemNetKari), Array(10).fill(100000));
    assert.equal(statements(ctx).stats.started - before, 1, "tek iş parçacığı");
    await must("yeniden", api.get(YEAR));
    assert.equal(statements(ctx).stats.started - before, 1, "önbellekten");
    // Sütun türü aynı yoldan: iki sütun tek iş.
    const columns = await statements(ctx).compute({ kind: "income-columns", columns: [{ from: "2025-01-01", to: "2025-12-31" }, { from: "2026-01-01", to: "2026-12-31" }] });
    assert.deepEqual(columns.map(out => out.subtotals.donemNetKari), [0, 100000]);
    assert.equal(statements(ctx).stats.started - before, 2);
    // İki okuma aynı sıradadır: bilanço sütunları.
    const sheets = await statements(ctx).compute({ kind: "balance-columns", columns: [{ date: "2025-12-31" }, { date: "2026-10-08" }] });
    assert.deepEqual(sheets.map(out => out.date), ["2025-12-31", "2026-10-08"]);
  });

  it("hatanın kodu ve cümlesi iş parçacığından aynen; beklenmeyen hata olmadığı sürece 400", async () => {
    const cross = await api.get(`${FS}/income-statement?from=2025-12-01&to=2026-01-31`);
    assert.deepEqual([cross.status, cross.code, cross.data?.error ?? cross.error], [400, "gelir-tablosu-tek-yil", "Gelir Tablosu dönemi tek mali yıl içinde olmalı (iki yıla taşan aralıkta satışların maliyeti tanımlı değil)."]);
    const bad = await api.get(`${FS}/balance-sheet?date=2026-02-30`);
    assert.deepEqual([bad.status, bad.code], [400, "bilanco-tarih"]);
  });

  it("Büyük Defter'in sonucu ayrı, tek sonuçluk önbellekte: aynı hesap önbellekten, sekiz mali tabloyu dışarı itmez", async () => {
    const fs = statements(ctx);
    const job = hesap => ({ kind: "account-ledger", hesap, cari: "", from: "2026-01-01", to: "2026-12-31" });
    await must("gelir tablosu", api.get(YEAR));
    let from = fs.stats.started;
    for (let index = 0; index < 9; index += 1) await fs.compute(job(String(100 + index)));
    assert.equal(fs.stats.started - from, 9);
    from = fs.stats.started;
    await must("gelir tablosu", api.get(YEAR));
    assert.equal(fs.stats.started, from, "Gelir Tablosu önbellekte kaldı");
    await fs.compute(job("108"));
    assert.equal(fs.stats.started, from, "son hesap önbellekte");
    await fs.compute(job("100"));
    assert.equal(fs.stats.started, from + 1, "önceki hesap saklanmadı");
  });

  it("kilit geri alınıp yeniden donunca önbellek yenilenir", async () => {
    await lockAndWait(api.client, "2026-06-30");
    const locked = await must("kilitli", api.get(YEAR));
    assert.equal(locked.subtotals.donemNetKari, 100000);
    await must("kilit kalkar", api.put("/api/admin/period-lock", { lockedUntil: "", force: true }));
    await must("kilitli dönemin günü değişir", api.post("/api/workspace/cash", { kind: "in", amount: "500", description: "Danışmanlık 2", date: "2026-03-01" }));
    await lockAndWait(api.client, "2026-06-30");
    const again = await must("yeniden kilitli", api.get(YEAR));
    assert.equal(again.subtotals.donemNetKari, 150000, "donmuş defterin YENİ içeriği");
  });

  it("hesap sürerken kapanış: istek 503 ve cümle; kapanıştan sonra canlı iş parçacığı 0, veri dosyası taşınabilir", async () => {
    const own = await boot({ now: { time: NOW, fixed: true } });
    await must("kasa girişi", own.api.post("/api/workspace/cash", { kind: "in", amount: "1000", description: "Danışmanlık", date: "2026-02-01" }));
    const fs = statements(own);
    const running = [2026, 2025, 2024].map(year => fs.compute({ kind: "income", from: `${year}-01-01`, to: `${year}-12-31` }).then(() => "bitti", error => error));
    assert.deepEqual([fs.stats.live, fs.stats.queued], [2, 1], "aynı anda en çok 2, üçüncüsü sırada");
    const file = own.app.config.dbPath;
    await own.server.app.close({ reason: "company" });
    assert.deepEqual([fs.stats.live, fs.stats.queued], [0, 0], "kapanış bütün iş parçacıklarını bekledi");
    for (const outcome of await Promise.all(running)) assert.deepEqual([outcome.status, outcome.extra?.code], [503, "report-interrupted"], String(outcome?.message || outcome));
    renameSync(file, path.join(path.dirname(file), "tasindi.sqlite")); // Windows'ta açık tutamak taşımayı düşürür (CI)
    await assert.rejects(fs.compute({ kind: "income", from: "2026-01-01", to: "2026-12-31" }), "kapalı yöneticide yeni hesap başlamaz");
    await own.server.close().catch(() => {});
  });
});
