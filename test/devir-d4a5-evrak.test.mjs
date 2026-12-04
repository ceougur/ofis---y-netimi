// 2.5.2 D4a TUR 5 — İş 3 (invoice:cheque; BM-D4A4-1 (1)) ve İş 4 (cheque:collections bekleyen; BM-D4A4-1 (2) = (a)); tasarım docs/devir/2.5.2-DEVAM/d4a5-tasarim.md.
// İş 3: faturayla kaydedilen evrağın fatura bağı (cheques.invoice_id) devrin bağ listesinde — fatura K'de açıksa bağ devir kalemine, ≤K kapanmışsa '' + arşiv başvurusu; evrağın "faturaya bağlı"
// kilidi yeni yılda AYNEN (Sil yok, ana alanlar değişmez), ekran metni "Arşiv <yıl> · Fatura No …", kilidin nedeni açık Türkçe cümle. Mutabakat invoice:cheque yeşil.
// İş 4: K'de bankada tahsilde olan evrağın verilme kaydı yeni yılda devrin gününe (K+1) taşınır, başlığı devrin yazdığı "Bankaya Tahsile Ver" başlığı (devir izli); arşivde AYNEN; tutar aynı.
// Mutabakat cheque:collections yeşil; takas başlatılır; Ocak'ta Tahsil Edildi / Bankadan Geri Al devirsizle aynı sayılar.
// Tabanda: Mutabakat (yeni yıl) invoice:cheque ve cheque:collections kırmızı → kuru koşuda 'mutabakat-yeni-yil' değişmezi kırmızı, takas 'stopped'.
// Veri programın API'sinden (ders 17); saat sahte (ders 13); sayılar yanıttan / veri tabanından (ders 3).
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { boot, must } from "./banka-210-ortak.mjs";
import { TAHSILE_FLAGS, trialBalances } from "./banka-210-hesap-ortak.mjs";
import { applyDry, NOW } from "./fixtures/devir-d4b1-ortak.mjs";
import { readAll, restart, startTakas, waitJob } from "./fixtures/devir-d4b2-ortak.mjs";

const ACC = "/api/workspace/accounts";
const CHEQUES = "/api/workspace/cheques";
const BANK = "/api/workspace/bank";
const act = (api, id, body) => api.post(`${CHEQUES}/${id}/actions`, body);
const NAMES = { m: "Kısmen Çekle Ödeyen", n: "Tam Çekle Ödeyen", p: "Tahsile Verilen Çekin Sahibi", r: "Ocakta Geri Alınan" };
async function build(side) {
  const api = side.api;
  const clock = side.server.clock;
  clock.set("2026-09-01T10:00:00+03:00");
  await api.post(`${BANK}/setup/dismiss`, {});
  const ids = {};
  for (const [key, name] of Object.entries(NAMES)) ids[key] = (await must(name, api.post(ACC, { name, type: "customer", registeredOn: "2026-09-01" }))).id;
  ids.bank = (await must("hesap", api.post(`${BANK}/accounts`, { bankName: "Ziraat Bankası", name: "Ana TL Hesabı", kind: "demand", currency: "TRY", ...TAHSILE_FLAGS, opening: { date: "2026-09-01", amount: "0", confirmed: true } }))).id;
  clock.set("2026-12-20T10:00:00+03:00");
  const sale = (label, accountId, date, price, cheque) =>
    must(label, api.post("/api/workspace/invoices", { kind: "sale", accountId, issueDate: date, pricesIncludeVat: true, lines: [{ name: "Hizmet", qty: 1, unitPrice: price, discountRate: 0, vatRate: 0 }], payment: { cash: [], cheques: [{ instrument: "cheque", dueDate: "2027-02-15", bank: "İş Bankası", ...cheque }], endorse: [], rest: "open" }, force: true }));
  await sale("M satışı (çek 600 / fatura 1.000)", ids.m, "2026-10-01", 1000, { amount: "600", serialNo: "M-1" });
  await sale("N satışı (çek 500 / fatura 500)", ids.n, "2026-10-05", 500, { amount: "500", serialNo: "N-1" });
  const receive = (label, accountId, body) => must(label, api.post(CHEQUES, { direction: "in", instrument: "cheque", issueDate: "2026-11-01", dueDate: "2027-01-20", bank: "Akbank", accountId, ...body }));
  await must("P borç", api.post(`${ACC}/${ids.p}/entries`, { kind: "debt", amount: "300", date: "2026-10-01", note: "Satış" }));
  await must("R borç", api.post(`${ACC}/${ids.r}/entries`, { kind: "debt", amount: "200", date: "2026-10-01", note: "Satış" }));
  const p = await receive("P çeki", ids.p, { amount: "300", serialNo: "P-1" });
  const r = await receive("R çeki", ids.r, { amount: "200", serialNo: "R-1" });
  await must("P tahsile ver", act(api, p.id, { action: "bank-deposit", date: "2026-12-15", bankAccountId: ids.bank }));
  await must("R tahsile ver", act(api, r.id, { action: "bank-deposit", date: "2026-12-16", bankAccountId: ids.bank }));
  clock.set(NOW.time);
  return ids;
}
const chequeBySerial = (side, serial) => readAll(side.server.app.config.dbPath, "SELECT id FROM cheques WHERE serial_no = ?", serial)[0]?.id;
const integrity = async api => {
  const result = await must("Mutabakat Testi", api.get("/api/workspace/ledger/integrity"));
  return { ok: result.ok, red: result.checks.filter(check => !check.ok).map(check => ({ code: check.code, sample: (check.sample || []).slice(0, 3) })) };
};
const SHEET = /^(100|101|101\.01|101\.02|102|120)$/;
async function snapshot(side) {
  const tb = await trialBalances(side.api);
  const ids = Object.fromEntries(readAll(side.server.app.config.dbPath, "SELECT id, name FROM accounts").map(row => [row.name, row.id]));
  const cards = {};
  for (const name of Object.values(NAMES)) {
    const t = (await must(`kart ${name}`, side.api.get(`${ACC}/${ids[name]}`))).totals;
    cards[name] = { balance: t.balance, overdueDebt: t.overdueDebt };
  }
  const cheques = {};
  for (const serial of ["M-1", "N-1", "P-1", "R-1"]) {
    const c = await must(`evrak ${serial}`, side.api.get(`${CHEQUES}/${chequeBySerial(side, serial)}`));
    cheques[serial] = { status: c.status, statusLabel: c.statusLabel, deposited: c.deposited, amount: c.amount, canDelete: c.canDelete, canEditCore: c.canEditCore, givenDate: c.collection?.givenDate || "" };
  }
  return { sheet: Object.fromEntries(Object.entries(tb).filter(([code, v]) => SHEET.test(code) && v !== 0).sort()), cards, cheques };
}

describe("D4a TUR 5 — İş 3 / 4: evrağın fatura bağı ve K'de bankada tahsildeki evrak yeni yılda", () => {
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

  it("ön koşul (devirsiz): evrak kilitleri (faturalı evrak silinemez); Mutabakat yeşil", async () => {
    const snap = await snapshot(devirsiz);
    assert.deepEqual(snap.cheques["M-1"].canDelete, false);
    assert.deepEqual(snap.cheques["N-1"].canDelete, false);
    assert.deepEqual(snap.cheques["P-1"].deposited, true);
    assert.deepEqual(await integrity(devirsiz.api), { ok: true, red: [] });
  });

  it("kuru koşunun bütün değişmezleri yeşil (tabanda: mutabakat-yeni-yil — invoice:cheque, cheque:collections)", () => {
    const red = (dry.job?.sonuc?.degismezler || []).filter(row => !row.ok).map(row => ({ kod: row.kod, ayrinti: JSON.stringify(row.ayrinti || {}).slice(0, 800) }));
    assert.deepEqual(red, []);
  });

  it("takas başlatılır ve ölçüm kancası OLMADAN biter", () => {
    assert.equal(started.status, 200, `takas başlatma: ${started.status} ${JSON.stringify(started.data).slice(0, 800)}`);
    assert.equal(takasJob?.state, "done", JSON.stringify(takasJob?.error || takasJob?.nedenler || {}).slice(0, 1500));
  });

  it("İş 3: açık faturanın evrağı devir kalemine, kapanmış faturanınki '' + arşiv başvurusu (künye: yıl, fatura no)", () => {
    assert.ok(devirli, "devir yapıldı");
    const file = devirli.server.app.config.dbPath;
    const rows = Object.fromEntries(readAll(file, "SELECT serial_no AS serial, invoice_id AS inv FROM cheques WHERE serial_no IN ('M-1', 'N-1')").map(row => [row.serial, row.inv]));
    assert.match(rows["M-1"], /^devir-2026-kalem-inv:/, "açık fatura → devir kalemi");
    assert.equal(rows["N-1"], "", "kapanmış fatura → arşiv başvurusu");
    const refs = readAll(file, "SELECT c.serial_no AS serial, r.year, r.doc_no AS no FROM archive_refs r JOIN cheques c ON c.id = r.src_id WHERE r.src_table = 'cheques' AND r.field = 'invoice_id' ORDER BY c.serial_no");
    assert.equal(refs.length, 2, JSON.stringify(refs));
    for (const ref of refs) {
      assert.equal(ref.year, "2026");
      assert.ok(ref.no, `fatura no dolu (${ref.serial})`);
    }
  });

  it("İş 3: evrak kartı — faturaya bağlı kilit AYNEN (Sil yok, ana alanlar kapalı), 'Arşiv 2026 · Fatura No …', kilidin nedeni açık Türkçe; Sil / tutar değişikliği 409 açık cümle", async () => {
    assert.ok(devirli, "devir yapıldı");
    for (const serial of ["M-1", "N-1"]) {
      const id = chequeBySerial(devirli, serial);
      const card = await must(`evrak ${serial}`, devirli.api.get(`${CHEQUES}/${id}`));
      assert.equal(card.canDelete, false);
      assert.equal(card.canEditCore, false);
      assert.match(card.invoiceArchive?.label || "", /^Arşiv 2026 · Fatura No \S+/);
      assert.match(card.coreNote, /^Bu evrak Arşiv 2026 · Fatura No \S+ ile kaydedildi; fatura devredilmiş yılda \(arşivde\) olduğu için /);
      assert.match(card.lockNote, /Düzeltme gerekiyorsa yönetici Yıl Sonu Devri'nden devri geri almalı\.$/);
      assert.ok(!/[a-z]+-[a-z]+:|undefined|null/.test(card.coreNote + card.lockNote), `iç kod / boş değer yok: ${card.coreNote} ${card.lockNote}`);
      const del = await devirli.api.del(`${CHEQUES}/${id}`);
      assert.equal(del.status, 409);
      assert.match(del.error || "", /Arşiv 2026 · Fatura No \S+ ile kaydedildi; fatura devredilmiş yılda \(arşivde\) olduğu için silinemez/);
      const put = await devirli.api.put(`${CHEQUES}/${id}`, { amount: "1" });
      assert.equal(put.status, 409);
      assert.match(put.error || "", /Arşiv 2026 · Fatura No \S+ ile kaydedildi;/);
    }
  });

  it("İş 4: K'de bankada tahsildeki evrağın verilme kaydı K+1'e, başlığı devir izli 'Bankaya Tahsile Ver'; tutar aynı", () => {
    assert.ok(devirli, "devir yapıldı");
    const file = devirli.server.app.config.dbPath;
    const rows = readAll(
      file,
      `SELECT c.serial_no AS serial, k.status, k.given_date AS given, e.type, e.date, e.devir_run <> '' AS devir, e.try_minor AS minor, e.src_id = k.id AS mine
       FROM cheque_collections k JOIN cheques c ON c.id = k.cheque_id LEFT JOIN fin_events e ON e.id = k.event_id ORDER BY c.serial_no`,
    );
    assert.deepEqual(rows, [
      { serial: "P-1", status: "pending", given: "2027-01-01", type: "cheque_deposit", date: "2027-01-01", devir: 1, minor: 30000, mine: 1 },
      { serial: "R-1", status: "pending", given: "2027-01-01", type: "cheque_deposit", date: "2027-01-01", devir: 1, minor: 20000, mine: 1 },
    ]);
  });

  it("devirli = devirsiz (devirden hemen sonra): 101 / 101.01 / 101.02 / 102 / 120, carinin kartı, evrak durumları; Mutabakat yeşil", async () => {
    assert.ok(devirli, "devir yapıldı");
    const a = await snapshot(devirsiz);
    const b = await snapshot(devirli);
    assert.deepEqual(b.sheet, a.sheet);
    assert.deepEqual(b.cards, a.cards);
    // BİLİNEN (BM-D4A4-1 (2) = (a) gereği): tahsildeki evrağın verilme günü yeni yılda devrin günü — kartın "Bankada Tahsilde · <banka> · <gün>" etiketi 01.01.2027 gösterir (devirsizde asıl
    // verilme günü). Etiket ve gün dışında evrak aynı.
    const strip = map => Object.fromEntries(Object.entries(map).map(([k, v]) => [k, { ...v, statusLabel: v.deposited ? "" : v.statusLabel, givenDate: "" }]));
    assert.deepEqual(strip(b.cheques), strip(a.cheques));
    assert.deepEqual([b.cheques["P-1"].statusLabel, b.cheques["R-1"].statusLabel], ["Bankada Tahsilde · Ziraat Bankası · 01.01.2027", "Bankada Tahsilde · Ziraat Bankası · 01.01.2027"]);
    assert.deepEqual([a.cheques["P-1"].givenDate, a.cheques["R-1"].givenDate], ["2026-12-15", "2026-12-16"]);
    assert.deepEqual(await integrity(devirli.api), { ok: true, red: [] });
  });

  it("Ocak'ta P Tahsil Edildi (bankaya), R Bankadan Geri Al: iki dosyada aynı sayılar; Mutabakat yeşil", async () => {
    assert.ok(devirli, "devir yapıldı");
    for (const side of [devirsiz, devirli]) {
      const bank = readAll(side.server.app.config.dbPath, "SELECT id FROM bank_accounts")[0].id;
      await must("P tahsil", act(side.api, chequeBySerial(side, "P-1"), { action: "collect", date: "2027-01-04", method: "bank", bankAccountId: bank }));
      await must("R geri al", act(side.api, chequeBySerial(side, "R-1"), { action: "bank-withdraw", date: "2027-01-05" }));
      // Faturaya bağlı evrakın Ocak'ta tahsili (dokunulan varlık kapısı devir kalemine bağlı evrağı reddetmez).
      await must("M tahsil", act(side.api, chequeBySerial(side, "M-1"), { action: "collect", date: "2027-01-05", method: "cash" }));
      await must("N tahsil", act(side.api, chequeBySerial(side, "N-1"), { action: "collect", date: "2027-01-05", method: "cash" }));
    }
    const a = await snapshot(devirsiz);
    const b = await snapshot(devirli);
    assert.deepEqual(b.sheet, a.sheet);
    assert.deepEqual(b.cards, a.cards);
    // Bankadan Geri Alınan R-1 devirsizde düzenlenir / silinir (alış günü açık dönemde); devirli dosyada alış günü devredilmiş yılda — ana alanlar ve Sil kapalı (D4a TUR 2 kuralı, devir tabanı).
    const strip = map => Object.fromEntries(Object.entries(map).map(([k, v]) => [k, { ...v, canDelete: null, canEditCore: null }]));
    assert.deepEqual(strip(b.cheques), strip(a.cheques));
    assert.deepEqual([a.cheques["R-1"].canDelete, b.cheques["R-1"].canDelete], [true, false]);
    assert.deepEqual(await integrity(devirsiz.api), { ok: true, red: [] });
    assert.deepEqual(await integrity(devirli.api), { ok: true, red: [] });
  });
});
