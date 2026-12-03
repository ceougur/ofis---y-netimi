// 2.5.2 D4a TUR 4 — İş 2d (d4a4-tasarim.md §1 'cheque:collections'): K'de AÇIK evrağın K ve öncesinde KAPANMIŞ bankaya tahsil kaydı (Bankaya Tahsile Ver → Bankadan Geri Al, ikisi ≤K).
// 100 bin veride (taban, kuru koşu) mutabakat-yeni-yil › cheque:collections 17 kırmızının bir bölümü: "chqcol-… (withdrawn): verilme başlığı yok / verilme tarihi hesabın açılışından önce /
// kapanış başlığı yok". Kök neden: devrin ≤K budaması (lib/devir/apply.mjs pruneNewYear) açık evrağın tahsil kayıtlarını hiç budamıyor, başlıkları (fin_events ≤K) ise budanıyor → yeni
// yılda başlıksız kapalı kayıt kalıyor. Evrağın K'deki durumu (plan-reader evrakDurumu) bu kaydı zaten saymaz (closed_date ≤ K → bankada değil), Ana Defter de maddesiz bırakır
// (routes/ledger.mjs devirDates) → kayıt yeni yılda HİÇBİR şey taşımıyor; arşivde aynen (evrak sınıfı). BU TURDA: ≤K kapanmış tahsil kaydı yeni yıldan budanır.
// K'de bankada (pending) olan evrağın tahsil kaydı bu testin KAPSAMI DIŞINDA (verilme başlığı / tarihi tasarım kararı — rapor 'D4a TUR 5'E').
// Veri programın API'sinden (ders 17); saat sahte (ders 13); sayılar yanıttan / veri tabanından (ders 3).
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { boot, must } from "./banka-210-ortak.mjs";
import { applyDry, NOW } from "./fixtures/devir-d4b1-ortak.mjs";
import { readAll, restart, startTakas, waitJob } from "./fixtures/devir-d4b2-ortak.mjs";

async function build(side) {
  const api = side.api;
  const clock = side.server.clock;
  await api.post("/api/workspace/bank/setup/dismiss", {});
  clock.set("2026-12-20T10:00:00+03:00");
  const ids = {};
  ids.x = (await must("X", api.post("/api/workspace/accounts", { name: "Evrak Müşterisi", type: "customer" }))).id;
  ids.bank = (await must("banka", api.post("/api/workspace/bank/accounts", { bankName: "Ziraat Bankası", name: "Tahsil Hesabı", kind: "demand", currency: "TRY", useCheque: true, useNote: true, opening: { date: "2026-01-01", amount: "0", confirmed: true } }))).id;
  let serial = 0;
  const receive = async (name, amount, issueDate, dueDate) => {
    ids[name] = (await must(name, api.post("/api/workspace/cheques", { direction: "in", instrument: "cheque", accountId: ids.x, amount, issueDate, dueDate, serialNo: `D4A4-${(serial += 1)}`, bank: "Ziraat" }))).id;
  };
  const act = (label, name, body) => must(label, api.post(`/api/workspace/cheques/${ids[name]}/actions`, { method: "cash", cashForce: true, ...body }));
  // G1: ≤K tahsile → ≤K geri al → K'de portföyde. G2: ≤K tahsile → ≤K geri al → ≤K yeniden tahsile değil, K sonrası tahsile + tahsil. P1: K'de portföyde, hiç bankaya verilmemiş.
  await receive("g1", "200", "2026-11-10", "2027-01-25");
  await receive("g2", "300", "2026-11-11", "2027-01-20");
  await receive("p1", "150", "2026-11-12", "2027-02-01");
  await act("G1 tahsile", "g1", { action: "bank-deposit", date: "2026-12-05", bankAccountId: ids.bank });
  await act("G2 tahsile", "g2", { action: "bank-deposit", date: "2026-12-06", bankAccountId: ids.bank });
  await act("G1 geri al", "g1", { action: "bank-withdraw", date: "2026-12-15" });
  await act("G2 geri al", "g2", { action: "bank-withdraw", date: "2026-12-16" });
  clock.set(NOW.time);
  await act("G2 Ocak tahsile", "g2", { action: "bank-deposit", date: "2027-01-03", bankAccountId: ids.bank });
  await act("G2 Ocak tahsil", "g2", { action: "collect", date: "2027-01-04", method: "bank" });
  return ids;
}
const collectionsCheck = async api => (await must("Mutabakat Testi", api.get("/api/workspace/ledger/integrity"))).checks.find(check => check.code === "cheque:collections");
const chequeStates = async api => Object.fromEntries((await must("Çek / Senet", api.get("/api/workspace/cheques?limit=500"))).cheques.map(c => [c.serialNo, [c.status, c.amount]]));

describe("D4a TUR 4 — 2d: K'de açık evrağın K ve öncesinde kapanmış tahsil kaydı yeni yıla taşınmaz", () => {
  let devirsiz;
  let kaynak;
  let devirli;
  let ids;
  let dry;
  let takasJob;
  before(async () => {
    devirsiz = await boot({ now: NOW });
    await build(devirsiz);
    kaynak = await boot({ now: NOW });
    ids = await build(kaynak);
    dry = await applyDry(kaynak.api, { option: "borc-alacak" });
    const { started } = await startTakas(kaynak.api);
    assert.equal(started.status, 200, `takas başlatma: ${started.status} ${JSON.stringify(started.data).slice(0, 600)}`);
    takasJob = await waitJob(kaynak.api, started.data.id);
    if (takasJob.state === "done") devirli = await restart(kaynak);
  });
  after(async () => {
    await devirsiz?.server.close().catch(() => {});
    if (devirli) await devirli.server.close().catch(() => {});
    else await kaynak?.server.close().catch(() => {});
  });

  it("ön koşul: devirsiz dosyada Mutabakat'ın tahsil kaydı denetimi yeşil (veri tutarlı)", async () => {
    const check = await collectionsCheck(devirsiz.api);
    assert.ok(check, "denetim koştu");
    assert.equal(check.ok, true, JSON.stringify(check));
  });

  it("kuru koşunun bütün değişmezleri yeşil (tabanda: mutabakat-yeni-yil › cheque:collections — withdrawn kayıtlar)", () => {
    const red = (dry.job?.sonuc?.degismezler || []).filter(row => !row.ok).map(row => ({ kod: row.kod, ayrinti: row.ayrinti }));
    assert.deepEqual(red, []);
  });

  it("takas ölçüm kancası OLMADAN geçer", () => {
    assert.equal(takasJob.state, "done", JSON.stringify(takasJob.error || takasJob.nedenler || {}).slice(0, 1200));
  });

  it("yeni yılda: ≤K kapanmış tahsil kaydı YOK, K sonrası kayıt AYNEN; Mutabakat'ın tahsil kaydı denetimi yeşil; evrak durumları devirli = devirsiz", async () => {
    assert.ok(devirli, "devir yapıldı");
    const file = devirli.server.app.config.dbPath;
    const rows = readAll(file, "SELECT cheque_id AS cheque, given_date AS given, closed_date AS closed, status FROM cheque_collections ORDER BY given_date");
    assert.deepEqual(
      rows.map(row => [row.cheque === ids.g1 ? "g1" : row.cheque === ids.g2 ? "g2" : row.cheque, row.given, row.closed, row.status]),
      [["g2", "2027-01-03", "2027-01-04", "collected"]],
    );
    const check = await collectionsCheck(devirli.api);
    assert.equal(check.ok, true, JSON.stringify(check));
    assert.deepEqual(await chequeStates(devirli.api), await chequeStates(devirsiz.api));
  });

  it("yeni yılda G1 yeniden bankaya tahsile verilip tahsil edilir; denetim yeşil kalır", async () => {
    assert.ok(devirli, "devir yapıldı");
    for (const [label, body] of [["G1 tahsile", { action: "bank-deposit", date: "2027-01-05", bankAccountId: ids.bank }], ["G1 tahsil", { action: "collect", date: "2027-01-05", method: "bank" }]]) {
      const res = await devirli.api.post(`/api/workspace/cheques/${ids.g1}/actions`, { method: "cash", cashForce: true, ...body });
      assert.equal(res.status, 200, `${label}: ${res.status} ${JSON.stringify(res.data).slice(0, 600)}`);
    }
    const check = await collectionsCheck(devirli.api);
    assert.equal(check.ok, true, JSON.stringify(check));
  });
});
