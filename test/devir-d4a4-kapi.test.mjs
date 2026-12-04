// 2.5.2 D4a TUR 4 — BM-D4A2-AK-2 (a) + (d), "nasıl bozulur" N2 (d4a4-tasarim.md §3): Ana Defter türetmesinin devir okumaları süzgeçli (kapı — dokunulan varlıklar) kurulumda
// AYNI süzgeçle daraltıldı (kısmi dizin bütünüyle taranmaz; satırlar yalın). Daraltma devir işaretini KAYBETMEMELİ: devirli yeni yıl dosyasında süzgeçli türetmenin her maddesi
// süzgeçsiz türetmedeki aynı kimlikli maddeyle BİREBİR (devir kartı → net pay, devir evrakı K+1 açılışı, ≤K kaynaklı satırın bastırılması, evrak tahsil tarihi).
// Veri: ortak devir senaryosu (programın API'si) + gerçek devir (takas; ölçüm şartı test kancasıyla atlanır). Saat sahte (ders 13).
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { createClock } from "../server/lib/clock.mjs";
import { createStore, openDatabase } from "../server/lib/db.mjs";
import { createPeriod } from "../server/lib/period.mjs";
import { createRouter } from "../server/lib/router.mjs";
import { registerLedgerRoutes } from "../server/routes/ledger.mjs";
import { __devirUygulamaTest } from "../server/routes/devir.mjs";
import { must } from "./banka-210-ortak.mjs";
import { K, NOW, applyDry, scenario } from "./fixtures/devir-d4b1-ortak.mjs";
import { restart, takas } from "./fixtures/devir-d4b2-ortak.mjs";

const silent = { info() {}, warn() {}, error() {} };
const canon = entry => JSON.stringify({ id: entry.id, date: entry.date, source: entry.source || "", text: entry.text || "", lines: entry.lines.map(line => [line.account, line.sub || "", line.party || "", line.debit, line.credit]) });

describe("D4a TUR 4 — kapı (süzgeçli) türetme devirli dosyada süzgeçsizle aynı", () => {
  let ctx;
  let file;
  let db;
  let ledger;
  let store;
  before(async () => {
    ctx = await scenario({});
    // K'de BANKADA tahsilde olan evrak (≤K Bankaya Tahsile Ver, Ocak'ta bankadan tahsil): yeni yılda tahsil kaydının verilme maddesi devrin gününe taşınır (routes/ledger.mjs devirDates)
    // — süzgeçli kurulumda da (mutasyon M4: süzgeçte devir tarihi okunmazsa süzgeçli madde süzgeçsizden ayrılır).
    await ctx.api.post("/api/workspace/bank/setup/dismiss", {});
    const bank = (await must("banka", ctx.api.post("/api/workspace/bank/accounts", { bankName: "Ziraat Bankası", name: "Tahsil Hesabı", kind: "demand", currency: "TRY", useCheque: true, useNote: true, opening: { date: "2026-01-01", amount: "0", confirmed: true } }))).id;
    ctx.ids.bankada = (await must("bankada evrak", ctx.api.post("/api/workspace/cheques", { instrument: "cheque", bank: "Test Bankası", direction: "in", serialNo: "B-1", accountId: ctx.ids.a, amount: "900", issueDate: "2026-10-03", dueDate: "2027-01-04" }))).id;
    await must("tahsile", ctx.api.post(`/api/workspace/cheques/${ctx.ids.bankada}/actions`, { action: "bank-deposit", date: "2026-12-10", bankAccountId: bank }));
    await must("Ocak bankadan tahsil", ctx.api.post(`/api/workspace/cheques/${ctx.ids.bankada}/actions`, { action: "collect", date: "2027-01-04", method: "bank" }));
    await applyDry(ctx.api, { option: "borc-alacak" });
    __devirUygulamaTest.olcumSartAtla = true;
    try {
      const done = await takas(ctx.api);
      assert.equal(done.job.state, "done", JSON.stringify(done.job.nedenler || done.job.error || {}).slice(0, 600));
    } finally {
      __devirUygulamaTest.olcumSartAtla = false;
    }
    const next = await restart(ctx.side);
    file = next.server.app.config.dbPath;
    await next.server.app.close();
    db = openDatabase(file);
    store = createStore(db);
    const now = createClock({ time: NOW.time, fixed: true });
    ledger = registerLedgerRoutes(createRouter(), { store, now, auth: null, audit: () => {}, events: null, period: createPeriod({ store, now }), integrity: () => null, money: null, config: {}, log: silent });
  });
  after(() => {
    try {
      db?.close();
    } catch {
      // kapalı
    }
  });

  it("ön koşul (veri tabanı): devir satırları var — devir kartı, devir evrak olayı, devir cari satırı", () => {
    const n = sql => store.get(sql).n;
    assert.ok(n("SELECT COUNT(*) AS n FROM plans WHERE devir_run <> ''") > 0, "devir kartı");
    assert.ok(n("SELECT COUNT(*) AS n FROM cheque_events WHERE devir_run <> '' AND kind = 'devir'") > 0, "devir evrak olayı");
    assert.ok(n("SELECT COUNT(*) AS n FROM account_entries WHERE devir_run <> ''") > 0, "devir cari satırı");
    // 2.5.2 D4a TUR 5 (İş 4; BM-D4A4-1 (2) = (a) — BEKLENTİ BİLEREK DEĞİŞTİ): K'de bankada tahsildeki evrağın verilme kaydı yeni yılda devrin gününe (K+1) taşınır, başlığı devrin yazdığı
    // "Bankaya Tahsile Ver" (fin_events.origin 'devir'); önceden yeni yılda ≤K tarihiyle kalıyordu (Ana Defter onu devrin gününe türetiyordu — süzgeçli kurulum bu testin konusu, AYNEN).
    const KN = new Date(Date.parse(`${K}T00:00:00Z`) + 864e5).toISOString().slice(0, 10);
    assert.ok(n(`SELECT COUNT(*) AS n FROM cheque_collections k JOIN cheque_events ev ON ev.cheque_id = k.cheque_id AND ev.devir_run <> '' AND ev.kind = 'devir' JOIN fin_events f ON f.id = k.event_id AND f.origin = 'devir' AND f.devir_run <> '' WHERE k.given_date = '${KN}'`) > 0, "K'de bankada devir evrakının tahsil kaydı (yeni yılda devrin gününde, devir başlığıyla)");
  });

  const cases = () => {
    const parties = [ctx.ids.a, ctx.ids.b, ctx.ids.u];
    const cheques = store.all("SELECT id FROM cheques").map(row => row.id);
    const plans = store.all("SELECT id FROM plans").map(row => row.id);
    return [
      ["yalnız cariler", { parties }],
      ["yalnız kart", { plans }],
      ["yalnız evraklar", { cheques }],
      ["tek evrak (Ocak'ta tahsil)", { cheques: [ctx.ids.ocakTahsil] }],
      ["tek evrak (K'de bankada, Ocak'ta bankadan tahsil)", { cheques: [ctx.ids.bankada] }],
      ["tek cari (Evrak Müşterisi)", { parties: [ctx.ids.a] }],
      ["hepsi", { parties, plans, cheques }],
    ];
  };

  it("her süzgeçte: süzgeçli maddelerin her biri süzgeçsiz türetmedeki aynı kimlikli maddeyle birebir; devir maddeleri süzgeçte görünür", () => {
    const full = ledger.build();
    const byId = new Map();
    for (const entry of full) byId.set(entry.id, [...(byId.get(entry.id) || []), canon(entry)]);
    const devirIds = full.filter(entry => entry.date > K && /devir|açılış/i.test(`${entry.text} ${entry.source}`)).map(entry => entry.id);
    assert.ok(devirIds.length > 0, `süzgeçsizde devir açılış maddesi var: ${full.length} madde`);
    let seenDevir = 0;
    for (const [label, filter] of cases()) {
      const part = ledger.build(filter);
      // Devir kartının açılışı karta değil cariye (net pay, KG-5) yazılır: "yalnız kart" süzgecinde madde olmayabilir — boş olmaması yalnız cari / evrak içeren süzgeçte beklenir.
      if (filter.parties || filter.cheques) assert.ok(part.length > 0, `${label}: süzgeçli türetme boş değil`);
      for (const entry of part) {
        const twins = byId.get(entry.id);
        assert.ok(twins, `${label}: ${entry.id} süzgeçsizde yok`);
        assert.ok(twins.includes(canon(entry)), `${label}: ${entry.id} süzgeçsizdekiyle aynı değil\n süzgeçli: ${canon(entry)}\n süzgeçsiz: ${twins.join("\n")}`);
        if (devirIds.includes(entry.id)) seenDevir += 1;
      }
      // ≤K kaynaklı satır yeni yılda bastırılır: süzgeçli türetmede de K ve öncesi tarihli madde yok (süzgeçsizdeki gibi).
      assert.deepEqual(part.filter(entry => entry.date <= K).map(entry => entry.id), full.filter(entry => entry.date <= K && part.some(item => item.id === entry.id)).map(entry => entry.id), `${label}: ≤K maddeleri süzgeçsizle aynı`);
    }
    assert.ok(seenDevir > 0, "süzgeçli türetmelerde devir açılış maddesi görüldü");
  });
});
