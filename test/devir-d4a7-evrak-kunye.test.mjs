// 2.5.2 D4a TUR 7 — İş 3 (BM-D4A6-1 (1) — yalnız VERİ; görünümü D5'te): devrin K'de bankada tahsildeki evrak için yazdığı arşiv başvurusunun (archive_refs) numara alanı, devirsiz
// dosyadaki tahsil fişinin (Bankaya Tahsile Ver işlem başlığı) numarasıyla dolar. İş 0 (d): tabanda numara alanı BOŞ yazılıyordu — apply.mjs 6b başvuruyu `no: ""` ile kuruyordu; ≤K başlık
// (fin_events) yeni yıl kopyasında budamayla silindiği için numara orada okunamaz → planın evrak satırı tahsil fişini (kayıt, no, tarih) canlıdan taşır (Devri Yenile de planla aynı numarayı yazar).
// Sayılar ve kartın bugünkü görünümü DEĞİŞMEZ (evrak durumu, tutar, verilme günü etiketi). Veri programın API'sinden (ders 17); saat sahte (ders 13); sayılar veri tabanından (ders 3).
// TABANDA BEKLENEN KIRMIZI: archive_refs.doc_no '' (beklenen devirsiz fişin numarası, örn. BNK-2026-000002); planda tahsil fişi alanı yok.
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { boot, must } from "./banka-210-ortak.mjs";
import { applyDry, NOW, readDb } from "./fixtures/devir-d4b1-ortak.mjs";
import { restart, takas } from "./fixtures/devir-d4b2-ortak.mjs";

async function build(side) {
  const api = side.api;
  await api.post("/api/workspace/bank/setup/dismiss", {});
  side.server.clock.set("2026-11-01T10:00:00+03:00");
  const ids = {};
  ids.bank = (await must("banka", api.post("/api/workspace/bank/accounts", { bankName: "Ziraat Bankası", name: "Tahsil Hesabı", kind: "demand", currency: "TRY", useCheque: true, useNote: true, opening: { date: "2026-01-01", amount: "0", confirmed: true } }))).id;
  ids.m = (await must("M", api.post("/api/workspace/accounts", { name: "Evrak Müşterisi", type: "customer" }))).id;
  const receive = async (serialNo, instrument, amount) => (await must(serialNo, api.post("/api/workspace/cheques", { direction: "in", instrument, accountId: ids.m, amount, issueDate: "2026-11-01", dueDate: "2027-01-20", serialNo, bank: "Ziraat" }))).id;
  ids.c1 = await receive("D4A7-EV-1", "cheque", "1500");
  ids.n1 = await receive("D4A7-EV-2", "note", "700");
  ids.c3 = await receive("D4A7-EV-3", "cheque", "300");
  const act = (label, id, body) => must(label, api.post(`/api/workspace/cheques/${id}/actions`, { method: "cash", cashForce: true, ...body }));
  side.server.clock.set("2026-12-29T10:00:00+03:00");
  // Arada başka bir banka işlemi (numara sırası: tahsil fişlerinin numarası ardışık değil).
  await must("faiz geliri", api.post("/api/workspace/bank/vouchers", { type: "interest_in", accountId: ids.bank, amount: "10", date: "2026-12-19" }));
  await act("çek tahsile", ids.c1, { action: "bank-deposit", date: "2026-12-20", bankAccountId: ids.bank });
  await act("senet tahsile", ids.n1, { action: "bank-deposit", date: "2026-12-22", bankAccountId: ids.bank });
  // K'den SONRA tahsil edilen (K'de bankada tahsilde): ≤K verilme + Ocak tahsil.
  await act("çek 3 tahsile", ids.c3, { action: "bank-deposit", date: "2026-12-28", bankAccountId: ids.bank });
  side.server.clock.set(NOW.time);
  await act("çek 3 Ocak tahsil", ids.c3, { action: "collect", date: "2027-01-04", method: "bank" });
  return ids;
}

const chequeList = async api => ((await must("evraklar", api.get("/api/workspace/cheques?limit=50"))).cheques || []).map(row => [row.serialNo, row.amount, row.status, Boolean(row.deposited), row.depositedAt || row.deposit?.date || ""]).sort();

describe("D4a TUR 7 — İş 3: K'de bankada tahsildeki evrağın arşiv başvurusu devirsiz tahsil fişinin numarasını taşır", () => {
  let kaynak;
  let devirli;
  let devirsizNo;
  let dry;
  let done;
  let ids;
  let devirsizListe;
  before(async () => {
    kaynak = await boot({ now: NOW });
    ids = await build(kaynak);
    devirsizListe = await chequeList(kaynak.api);
    devirsizNo = readDb(kaynak.server.app.config.dbPath, db => db.all("SELECT k.id, c.serial_no AS serial, k.given_date AS gun, e.no FROM cheque_collections k JOIN cheques c ON c.id = k.cheque_id JOIN fin_events e ON e.id = k.event_id ORDER BY c.serial_no"));
    dry = await applyDry(kaynak.api, { option: "borc-alacak" });
    done = await takas(kaynak.api);
    if (done.job.state === "done") devirli = await restart(kaynak);
  });
  after(async () => {
    if (devirli) await devirli.server.close().catch(() => {});
    else await kaynak?.server.close().catch(() => {});
  });

  it("ön koşul (devirsiz, ders 3): üç tahsil fişi programın numarasıyla (BNK-2026-…), verilme günleri 20.12 / 22.12 / 28.12", () => {
    assert.deepEqual(devirsizNo.map(row => [row.serial, row.gun]), [["D4A7-EV-1", "2026-12-20"], ["D4A7-EV-2", "2026-12-22"], ["D4A7-EV-3", "2026-12-28"]]);
    for (const row of devirsizNo) assert.match(row.no, /^BNK-2026-\d{6}$/, row.serial);
  });

  it("plan: bankada tahsildeki evrağın satırı tahsil fişini (kayıt, numara, verilme günü) taşır; portföydeki / tahsil fişsiz evrakta alan yok", () => {
    const rows = dry.preview.result.plan.newYear.evraklar.map(row => [row.seriNo, row.durum, row.tahsilFisi ? [row.tahsilFisi.kayit, row.tahsilFisi.no, row.tahsilFisi.tarih] : null]).sort();
    assert.deepEqual(rows, devirsizNo.map(row => [row.serial, "bank", [row.id, row.no, row.gun]]));
  });

  it("takaslı devir 'done'; yeni yılda arşiv başvurusunun numara alanı = devirsiz tahsil fişinin numarası (tarih asıl verilme günü)", () => {
    assert.equal(done.job.state, "done", JSON.stringify(done.job.nedenler || done.job.error || {}).slice(0, 800));
    const refs = readDb(devirli.server.app.config.dbPath, db => db.all("SELECT r.src_id AS kayit, r.year, r.doc_no AS no, r.doc_date AS tarih FROM archive_refs r WHERE r.src_table = 'cheque_collections' AND r.field = 'given_date' ORDER BY r.doc_date"));
    assert.deepEqual(refs, devirsizNo.map(row => ({ kayit: row.id, year: "2026", no: row.no, tarih: row.gun })));
  });

  it("sayılar ve kartın bugünkü görünümü DEĞİŞMEZ: evrak durumu, tutar, verilme günü (kayıt K+1'de, arşiv başvurusu asıl gün); yeni yılın Mutabakat'ı yeşil", async () => {
    const list = await chequeList(devirli.api);
    assert.deepEqual(list, devirsizListe, "evrak listesi devirli = devirsiz");
    assert.deepEqual(list.map(row => [row[0], row[1], row[2], row[3]]), [["D4A7-EV-1", 1500, "portfolio", true], ["D4A7-EV-2", 700, "portfolio", true], ["D4A7-EV-3", 300, "collected", false]]);
    const result = await must("Mutabakat", devirli.api.get("/api/workspace/ledger/integrity"));
    assert.deepEqual(result.checks.filter(check => !check.ok).map(check => check.code), []);
    const given = readDb(devirli.server.app.config.dbPath, db => db.all("SELECT given_date AS gun FROM cheque_collections ORDER BY given_date")).map(row => row.gun);
    assert.deepEqual(given, ["2027-01-01", "2027-01-01", "2027-01-01"]);
  });
});
