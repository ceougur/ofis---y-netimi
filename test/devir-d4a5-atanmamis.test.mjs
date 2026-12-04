// 2.5.2 D4a TUR 5 — İş 1 (2a; S-D4B2-1 = A; tasarım docs/devir/2.5.2-DEVAM/d4a5-tasarim.md): hesabı atanmamış 102.00 / 108.00 bakiyesi yeni yılda AYNI alt hesaba K+1 tarihli açılış,
// karşı hesap 519 (Banka Fişi açılış rolü — defterde 519); takas başlatma reddi ('hesabı atanmamış banka / POS bakiyesi var') kalkar; Devir Raporu'nda görünür; devirli = devirsiz.
// Tabanda: takas başlatma 409 `atanmamis-banka`; kuru koşuda devirli-devirsiz `102|102.00|` / `108|108.00|` farkı (açılış yazılmıyordu — apply.mjs yalnız "yazılmadı" listesine koyuyordu).
// Senaryo: banka hesabı yok; A carisine hesapsız havale 700 (giriş), C tedarikçisine hesapsız havale 900 (çıkış) → 102.00 alacak yönde −200; B carisine hesapsız POS 300 → 108.00 300.
// Veri programın API'sinden (ders 17); saat sahte (ders 13); sayılar yanıttan / veri tabanından (ders 3).
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { boot, must } from "./banka-210-ortak.mjs";
import { subBalances } from "./banka-210-hesap-ortak.mjs";
import { applyDry, NOW } from "./fixtures/devir-d4b1-ortak.mjs";
import { readAll, restart, startTakas, waitJob } from "./fixtures/devir-d4b2-ortak.mjs";

const BANK = "/api/workspace/bank";
async function build(side) {
  const api = side.api;
  const clock = side.server.clock;
  clock.set("2026-09-01T10:00:00+03:00");
  await api.post(`${BANK}/setup/dismiss`, {});
  const ids = {};
  ids.a = (await must("A", api.post("/api/workspace/accounts", { name: "Havale Müşterisi", type: "customer", registeredOn: "2026-09-01" }))).id;
  ids.b = (await must("B", api.post("/api/workspace/accounts", { name: "POS Müşterisi", type: "customer", registeredOn: "2026-09-01" }))).id;
  ids.c = (await must("C", api.post("/api/workspace/accounts", { name: "Havale Tedarikçisi", type: "supplier", registeredOn: "2026-09-01" }))).id;
  const entry = (label, id, body) => must(label, api.post(`/api/workspace/accounts/${id}/entries`, body));
  await entry("A borç", ids.a, { kind: "debt", amount: "1000", date: "2026-09-01", note: "Satış" });
  await entry("B borç", ids.b, { kind: "debt", amount: "500", date: "2026-09-01", note: "Satış" });
  await entry("C alacak", ids.c, { kind: "credit", amount: "1200", date: "2026-09-01", note: "Alış" });
  clock.set("2026-12-20T10:00:00+03:00");
  await entry("hesapsız havale (giriş)", ids.a, { kind: "in", amount: "700", date: "2026-11-20", method: "bank", note: "Havale" });
  await entry("hesapsız havale (çıkış)", ids.c, { kind: "out", amount: "900", date: "2026-12-10", method: "bank", note: "Havale" });
  await entry("hesapsız POS", ids.b, { kind: "in", amount: "300", date: "2026-12-01", method: "card", note: "POS" });
  clock.set(NOW.time);
  return ids;
}
const legacyTotals = async api => (await must("Hesabı Atanmamış Eski Hareketler", api.get(`${BANK}/legacy`))).totals;
const unassigned = async api => {
  const { unassigned: u } = await must("Banka Genel Bakış", api.get(`${BANK}/summary`));
  return { bankMinor: u.bankMinor, cardMinor: u.cardMinor, totalMinor: u.totalMinor };
};
const subs = async api => {
  const all = await subBalances(api);
  return Object.fromEntries(["102.00", "108.00"].map(sub => [sub, all[sub]?.balance ?? 0]));
};
const integrity = async api => {
  const result = await must("Mutabakat Testi", api.get("/api/workspace/ledger/integrity"));
  return { ok: result.ok, red: result.checks.filter(check => !check.ok).map(check => ({ code: check.code, sample: (check.sample || []).slice(0, 3) })) };
};
// Bakiyesi 0 olan hesap satırı karşılaştırılmaz (devirli dosyada 519'un açılış maddeleri borç = alacak — bakiye 0; devirsizde 519 satırı hiç yok).
const trialOf = async api => Object.fromEntries((await must("mizan", api.get("/api/workspace/ledger"))).trial.accounts.filter(row => /^(102|108|120|320|519)$/.test(row.code) && row.balance !== 0).map(row => [row.code, row.balance]));

describe("D4a TUR 5 — 2a: hesabı atanmamış 102.00 / 108.00 bakiyesi yeni yıla K+1 açılışıyla taşınır (karşı 519)", () => {
  let devirsiz;
  let kaynak;
  let devirli;
  let dry;
  let started;
  let takasJob;
  before(async () => {
    devirsiz = await boot({ now: NOW });
    await build(devirsiz);
    kaynak = await boot({ now: NOW });
    await build(kaynak);
    dry = await applyDry(kaynak.api, { option: "borc-alacak" });
    ({ started } = await startTakas(kaynak.api));
    if (started.status === 200) {
      takasJob = await waitJob(kaynak.api, started.data.id);
      if (takasJob.state === "done") devirli = await restart(kaynak);
    }
  });
  after(async () => {
    await devirsiz?.server.close().catch(() => {});
    if (devirli) await devirli.server.close().catch(() => {});
    else await kaynak?.server.close().catch(() => {});
  });

  it("ön koşul (devirsiz): 102.00 = −200, 108.00 = 300; Mutabakat yeşil", async () => {
    assert.deepEqual(await subs(devirsiz.api), { "102.00": -200, "108.00": 300 });
    assert.deepEqual(await integrity(devirsiz.api), { ok: true, red: [] });
  });

  it("kuru koşunun bütün değişmezleri yeşil (tabanda: devirli-devirsiz 102.00 / 108.00 farkı)", () => {
    const red = (dry.job?.sonuc?.degismezler || []).filter(row => !row.ok).map(row => ({ kod: row.kod, ayrinti: row.ayrinti }));
    assert.deepEqual(red, []);
  });

  it("takas başlatma reddedilmez (tabanda 409 'atanmamis-banka') ve ölçüm kancası OLMADAN biter", () => {
    assert.equal(started.status, 200, `takas başlatma: ${started.status} ${JSON.stringify(started.data).slice(0, 800)}`);
    assert.equal(takasJob?.state, "done", JSON.stringify(takasJob?.error || takasJob?.nedenler || {}).slice(0, 1200));
  });

  it("yeni yılda: açılış Banka Fişi K+1, hesabı atanmamış alt hesaplara, karşı 500 rolü (defterde 519), devir izli", () => {
    assert.ok(devirli, "devir yapıldı");
    const file = devirli.server.app.config.dbPath;
    const heads = readAll(file, "SELECT id, type, date, bank_ref AS bankRef, devir_run AS run, origin FROM fin_events WHERE type = 'opening' ORDER BY id");
    assert.equal(heads.length, 1, JSON.stringify(heads));
    assert.equal(heads[0].date, "2027-01-01");
    assert.equal(heads[0].bankRef, "");
    assert.ok(heads[0].run, "devir izi (Devri Geri Al bulur)");
    const lines = readAll(file, "SELECT role, gl, sub, ref, side, try_minor AS minor FROM bank_lines WHERE event_id = ? ORDER BY role, gl, sub, side", heads[0].id);
    assert.deepEqual(lines, [
      { role: "bank", gl: "102", sub: "102.00", ref: "", side: "C", minor: 20000 },
      { role: "opening", gl: "500", sub: "", ref: "", side: "C", minor: 30000 },
      { role: "opening", gl: "500", sub: "", ref: "", side: "D", minor: 20000 },
      { role: "pos", gl: "108", sub: "108.00", ref: "", side: "D", minor: 30000 },
    ]);
  });

  it("devirli = devirsiz: Alt Hesap Mizanı 102.00 / 108.00, mizan, Hesabı Atanmamış toplamları, Banka Genel Bakış; Mutabakat yeşil", async () => {
    assert.ok(devirli, "devir yapıldı");
    assert.deepEqual(await subs(devirli.api), await subs(devirsiz.api));
    assert.deepEqual(await trialOf(devirli.api), await trialOf(devirsiz.api));
    assert.deepEqual(await legacyTotals(devirli.api), await legacyTotals(devirsiz.api));
    assert.deepEqual(await unassigned(devirli.api), await unassigned(devirsiz.api));
    assert.deepEqual(await integrity(devirli.api), { ok: true, red: [] });
  });

  it("Ocak'ta hesapsız havale: iki dosyada aynı artış; Mutabakat yeşil", async () => {
    assert.ok(devirli, "devir yapıldı");
    for (const side of [devirsiz, devirli]) {
      const ids = Object.fromEntries(readAll(side.server.app.config.dbPath, "SELECT id, name FROM accounts").map(row => [row.name, row.id]));
      await must("Ocak havale", side.api.post(`/api/workspace/accounts/${ids["Havale Müşterisi"]}/entries`, { kind: "in", amount: "40", date: "2027-01-03", method: "bank", note: "Ocak havale" }));
    }
    assert.deepEqual(await subs(devirli.api), { "102.00": -160, "108.00": 300 });
    assert.deepEqual(await subs(devirli.api), await subs(devirsiz.api));
    assert.deepEqual(await legacyTotals(devirli.api), await legacyTotals(devirsiz.api));
    assert.deepEqual(await integrity(devirli.api), { ok: true, red: [] });
  });

  it("Ocak'ta yeni banka hesabı (açılış 05.01.2027) + Kurulum Sihirbazı (Devir Kapanışı): iki dosyada aynı kapanış tutarı ve aynı sonuç", async () => {
    assert.ok(devirli, "devir yapıldı");
    const results = [];
    for (const side of [devirsiz, devirli]) {
      const account = await must("yeni hesap", side.api.post(`${BANK}/accounts`, { bankName: "Ziraat Bankası", name: "Yeni TL Hesabı", kind: "demand", currency: "TRY", opening: { date: "2027-01-05", amount: "0", confirmed: true } }));
      const run = await must("Kurulum Sihirbazı", side.api.post(`${BANK}/setup`, { accountId: account.id, carryClose: true, assign: "all" }));
      results.push({ carry: run.carry, assigned: run.assigned, subs: await subs(side.api), trial: await trialOf(side.api), legacy: await legacyTotals(side.api), unassigned: await unassigned(side.api) });
    }
    assert.deepEqual(results[0].carry, { bankMinor: -16000, cardMinor: 30000 });
    assert.deepEqual(results[1], results[0]);
    assert.deepEqual(await integrity(devirli.api), { ok: true, red: [] });
  });
});
