// 2.5.2 birleşik düzeltme turu D — İş 2 ((e)-iv; BM-EIV-YU): faturaya BAĞLI, K'de bankaya geçmemiş POS tahsilatı olan dosyada devir 'Devir Denetimi Tutmadı' ile duruyordu.
// Kök neden: K'de bekleyen POS kaydının yeni yılda İZ olarak kalan ≤K satırının fatura bağı (invoice_id) budanan ≤K faturayı gösteriyordu; Mutabakat'ın 'invoice:offset' denetimi onu
// bağı kopmuş satır saydı. Düzeltme (apply.mjs posTraceBondsOf / posTraceBondsCut): iz satırının ≤K belge bağı '' + arşiv başvurusu (archive_refs — apply 9b ile aynı; B1 "bağ sessizce
// kopmaz"); Devri Yenile (renew.mjs 3b) başvuruyu izle birlikte yeni çalışmaya taşır.
// KABUL (S-KC37-1 = B'nin ölçümü; DEVİRLİ = DEVİRSİZ): F0 100 (15.12, vade 25.01), F1 800 (30.12) — 30.12'de POS'la tahsil (bağlı); K = 31.12; 08.01 POS iadesi 200; 20.01 okunur.
// Devirsiz eş = aynı veri + Dönem Kilidi 31.12. Banka POS'u ve ödeme kuruluşu; tam (800) ve kısmi (500 → F1 K'de 300 açık); iki devir seçeneği. Sayılar devirsiz eşin ÖLÇÜLEN sayıları
// (kâhin: devirsiz dosya — programla aynı veri, devirsiz yol) + elle yazılmış beklentiler (açık kalem / gecikmiş / bakiye).
// TABANDA BEKLENEN KIRMIZI (t252-s7-d): devirli düzende devir 'done' değil (degismez → invoice:offset); Yenile / Geri Al bölümü devirle başlar, aynı nedenle kırmızı.
// DERS 59 — hangi yanlış kod bu testi geçerdi?
//   · bağı hiç kesmeyen kod: devir durur — kırmızı (taban);
//   · bağı kesip arşiv başvurusu yazmayan kod: devir 'done', sayılar aynı — ama 'arşiv başvurusu' sınaması kırmızı (archive_refs satırı yok);
//   · bağı fatura yerine devir kalemine (devir-<yıl>-kalem-inv:F1) yönlendiren kod: kısmi (500) veride iz satırının 500'ü kalem 300'ü kapatır → Açık Faturalar'da F1 300 yok, 20.01
//     gecikmiş 50.000 değil 20.000 — kırmızı (tam 800'de kalem yok, ayırt edemez; bu yüzden ikinci veri kısmi);
//   · Yenile'de başvuruyu taşımayan kod (4. adım siler): Yenile'den sonra başvuru 0 — kırmızı; iki kez yazan: 2 — kırmızı.
//   · yalnız banka POS'unda kesen (ödeme kuruluşu fin_events / komisyon kolu ayrı) kod: kuruluş düzeninde devir durur — kırmızı.
import "./fixtures/surec-saati-sabah.mjs";
import assert from "node:assert/strict";
import { after, describe, it } from "node:test";
import * as P from "./banka-220-pos-ortak.mjs";
import { DatabaseSync } from "node:sqlite";
import { ROOT, restart, takas } from "./fixtures/devir-d4b2-ortak.mjs";
import { yenileBaslat } from "./fixtures/d4c2-yenile-ortak.mjs";
import { bitir001 } from "./fixtures/d4c3-ortak.mjs";
import { onBilgi, startGeriAl, waitUndo } from "./fixtures/devir-d4c1-ortak.mjs";
import { buildObligations } from "../server/lib/obligation-queue.mjs";
import { createObligationInput } from "../server/lib/obligation-input.mjs";

const servers = [];
after(async () => {
  for (const server of servers.reverse()) await server.app.close().catch(() => {});
});
const track = side => (servers.push(side.server), side);
const pay = { cash: [], cheques: [], endorse: [], rest: "open" };
const L = (name, price) => ({ name, qty: 1, unitPrice: price, discountRate: 0, vatRate: 0 });
const NOW0 = { time: "2026-12-01T10:00:00+03:00", fixed: true };
const NOW1 = { time: "2027-01-05T10:00:00+03:00", fixed: true };

/** Veri: F0, F1, 30.12 bağlı POS tahsilatı (K'de bekleyen). Dönüş: { side, ids }. */
async function kur({ kurulus, tutar }) {
  const side = track(await P.bootBank({ now: NOW0 }));
  const api = side.api;
  const clock = iso => side.server.clock.set(iso);
  const acc = await P.openAcceptanceAccounts(api);
  let pos;
  if (kurulus) {
    const provider = (await P.must("sağlayıcı", api.post("/api/workspace/accounts", { name: "Ödeme Kuruluşu A.Ş.", type: "supplier" }))).id;
    pos = await P.openPos(api, P.ziraatPos(acc.ziraat.id, { name: "Kuruluş POS", providerKind: "payment_institution", tax: "vat_excl", providerAccountId: provider }));
  } else pos = await P.openPos(api, P.ziraatPos(acc.ziraat.id));
  const party = (await P.must("cari", api.post("/api/workspace/accounts", { name: "EIV Carisi", type: "customer" }))).id;
  clock("2026-12-15T10:00:00+03:00");
  const f0 = await P.must("F0", api.post("/api/workspace/invoices", { kind: "sale", accountId: party, issueDate: "2026-12-15", lines: [L("Hizmet F0", 100)], payment: { ...pay, dueDate: "2027-01-25" }, force: true }));
  clock("2026-12-30T10:00:00+03:00");
  const f1 = await P.must("F1", api.post("/api/workspace/invoices", { kind: "sale", accountId: party, issueDate: "2026-12-30", lines: [L("Hizmet F1", 800)], payment: { ...pay, dueDate: "2026-12-30" }, force: true }));
  const entry = await P.must("F1 POS tahsilatı", api.post(`/api/workspace/accounts/${party}/entries`, { kind: "in", method: "card", amount: String(tutar), date: "2026-12-30", posId: pos.id, note: "POS", invoiceId: f1.id }));
  return { side, ids: { party, pos: pos.id, f0: f0.id, f1: f1.id, f1No: "FIS2026000000002", tutar, entry: entry.id || entry.entry?.id || "" } };
}
const failed = async api => (await P.must("Mutabakat", api.get("/api/workspace/ledger/integrity"))).checks.filter(check => check.ok === false).map(check => `${check.code}:${check.count}`);
/** 08.01 POS iadesi 200 (POS işleminin İade'si) → 20.01 okunur. */
async function iadeVeOku(side, ids) {
  const { api, server } = side;
  const store = server.app.store;
  server.clock.set("2027-01-08T10:00:00+03:00");
  const sale = store.get("SELECT id FROM pos_sales WHERE kind = 'sale' AND gross_minor = ?", Math.round(ids.tutar * 100));
  assert.ok(sale, "POS satışı yeni yılda");
  const iade = await api.post(`${P.BANK}/pos/sales/${sale.id}/refund`, { amount: "200", date: "2027-01-08", note: "POS İadesi" });
  assert.equal(iade.status, 200, JSON.stringify(iade.data).slice(0, 400));
  server.clock.set("2027-01-20T10:00:00+03:00");
  const sira = day => {
    const r = buildObligations(createObligationInput({ store }).accountInput(ids.party, day));
    // Devirli dosyada ≤K belge yerine devir kalemi durur (aynı gün, aynı tutar) — tür adı karşılaştırmaya girmez, gün ve tutar girer.
    return { kalem: r.items.filter(item => item.remaining > 0.005).map(item => [item.kind === "payment" ? "tahsilat" : "belge", item.vade, Math.round(item.remaining * 100)]), gecikmis: Math.round(r.overdue(day).amount * 100) };
  };
  const acik = await P.must("Açık Faturalar", api.get(`/api/workspace/report-center/acik-faturalar?account=${ids.party}`));
  const card = await P.must("cari kartı", api.get(`/api/workspace/accounts/${ids.party}`));
  return {
    acikFaturalar: acik.rows.map(row => [row[1], row[6]]),
    sira08: sira("2027-01-08"),
    sira20: sira("2027-01-20"),
    bakiye: Math.round(Number(card.totals?.balance ?? card.balance) * 100),
    gecikmisKart: Math.round(Number(card.totals?.overdueDebt) * 100),
    mutabakat: await failed(api),
  };
}
/** Devirsiz eş: Dönem Kilidi 31.12 (02.01'de). */
async function devirsiz(opts) {
  const { side, ids } = await kur(opts);
  side.server.clock.set("2027-01-02T09:00:00+03:00");
  await P.must("kilit", side.api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true }));
  return iadeVeOku(side, ids);
}
/** Devirli: programın kendi devri (takas) + yeniden başlatma. Dönüş: { side, ids, job }. */
async function devirli(opts, option) {
  const { side, ids } = await kur(opts);
  side.server.clock.set(NOW1.time);
  const { job } = await takas(side.api, { company: ROOT, option });
  assert.equal(job.state, "done", `devir durdu: ${JSON.stringify(job.nedenler || job.error || {}).slice(0, 900)}`);
  return { side: track(await restart(side, { now: NOW1 })), ids, job };
}
// Veri özeti (devir-d4b2-ortak dataDigest'inin tabloları) — geri alınan eski yıl dosyası 05.01'de açılınca program K'de bekleyen POS'u kendiliğinden aktarır (04.01 valörlü 'POS Gün
// Sonu'; devirden bağımsız, devirsiz dosya da aynı açılışta yazar). O olay ve satırları özete girmez, ayrıca iddia edilir (tek olay, 04.01, net 487,50).
const OZET_TABLOLARI = ["accounts", "account_entries", "cash_entries", "stock_items", "stock_moves", "plans", "plan_entries", "cheques", "cheque_events", "invoices", "invoice_lines", "fin_events", "bank_lines", "ledger_vouchers", "ledger_voucher_lines", "doubtful_receivables"];
const AKTARIM = "SELECT id FROM fin_events WHERE type = 'pos_settlement' AND origin = 'system' AND date > '2026-12-31'";
function ozet(file) {
  const db = new DatabaseSync(file, { readOnly: true });
  try {
    const rows = {};
    for (const table of OZET_TABLOLARI) {
      if (!db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?").get(table)) continue;
      const where = table === "fin_events" ? `WHERE id NOT IN (${AKTARIM})` : table === "bank_lines" ? `WHERE event_id NOT IN (${AKTARIM})` : "";
      rows[table] = db.prepare(`SELECT * FROM "${table}" ${where} ORDER BY rowid`).all().map(row => JSON.stringify(row));
    }
    rows.settings = db.prepare("SELECT key, value FROM settings WHERE key IN ('devir.years', 'devir.archive', 'ledger.lockedUntil') ORDER BY key").all().map(row => JSON.stringify(row));
    const aktarim = db.prepare(`SELECT date, amount_minor AS net FROM fin_events WHERE id IN (${AKTARIM}) ORDER BY rowid`).all().map(row => [row.date, row.net]);
    return { rows, aktarim };
  } finally {
    db.close();
  }
}
/** İz satırlarının bağı ve arşiv başvurusu (veri tabanından). */
function izBagi(store, ids) {
  const iz = store.all("SELECT id, COALESCE(invoice_id, '') AS bag, devir_run AS run FROM account_entries WHERE devir_role = 'pos' ORDER BY id");
  const ref = store.all("SELECT src_table AS t, src_id AS id, field, doc_no AS no, doc_date AS gun, archive_id AS hedef, devir_run AS run FROM archive_refs WHERE archive_id = ? AND src_table IN ('account_entries', 'fin_events') ORDER BY src_table, src_id", ids.f1);
  return { iz, ref };
}

const DUZENLER = [
  { ad: "banka POS'u · tam (800) · borc-alacak", kurulus: false, tutar: 800, option: "borc-alacak" },
  { ad: "banka POS'u · kısmi (500) · sadece-bakiye", kurulus: false, tutar: 500, option: "sadece-bakiye" },
  { ad: "ödeme kuruluşu · kısmi (500) · borc-alacak", kurulus: true, tutar: 500, option: "borc-alacak" },
  { ad: "ödeme kuruluşu · tam (800) · sadece-bakiye", kurulus: true, tutar: 800, option: "sadece-bakiye" },
];
// Elle yazılmış beklentiler (devirsiz eşte de aynı olmalı — ilk sınama onu da iddia eder).
const BEKLENEN = {
  800: {
    acikFaturalar: [["FIS2026000000001", "100,00 TL"]],
    sira08: { kalem: [["tahsilat", "2027-01-08", 20000], ["belge", "2027-01-25", 10000]], gecikmis: 0 },
    sira20: { kalem: [["tahsilat", "2027-01-08", 20000], ["belge", "2027-01-25", 10000]], gecikmis: 20000 },
    bakiye: 30000, gecikmisKart: 20000, mutabakat: [],
  },
  500: {
    acikFaturalar: [["FIS2026000000002", "300,00 TL"], ["FIS2026000000001", "100,00 TL"]],
    sira08: { kalem: [["belge", "2026-12-30", 30000], ["tahsilat", "2027-01-08", 20000], ["belge", "2027-01-25", 10000]], gecikmis: 30000 },
    sira20: { kalem: [["belge", "2026-12-30", 30000], ["tahsilat", "2027-01-08", 20000], ["belge", "2027-01-25", 10000]], gecikmis: 50000 },
    bakiye: 60000, gecikmisKart: 50000, mutabakat: [],
  },
};

for (const d of DUZENLER) describe(`(e)-iv — faturaya bağlı, K'de bekleyen POS tahsilatı: devir durmaz, devirli = devirsiz · ${d.ad}`, () => {
  let esi;
  let sonuc;
  let bag;
  let job;
  it("devirsiz eş (Dönem Kilidi 31.12): elle yazılmış beklentiler (açık faturalar, borç sırası 08.01 / 20.01, bakiye, gecikmiş, Mutabakat yeşil)", async () => {
    esi = await devirsiz(d);
    assert.deepEqual(esi, BEKLENEN[d.tutar]);
  });
  it("devir 'done' (taban: 'Devir Denetimi Tutmadı' — invoice:offset); iz satırının bağı '' ve arşiv başvurusu F1'i (no + gün) gösterir, bu çalışmanın kimliğiyle", async () => {
    const r = await devirli(d, d.option);
    job = r.job;
    bag = izBagi(r.side.server.app.store, r.ids);
    assert.ok(bag.iz.length >= 1, "iz satırı var");
    assert.deepEqual(bag.iz.map(row => row.bag), bag.iz.map(() => ""), JSON.stringify(bag.iz));
    const run = bag.iz[0].run;
    assert.ok(run, "iz satırı çalışmaya işaretli");
    const izRef = bag.ref.filter(row => row.t === "account_entries" && bag.iz.some(item => item.id === row.id));
    assert.deepEqual(izRef.map(row => [row.field, row.no, row.gun, row.run]), [["invoice_id", r.ids.f1No, "2026-12-30", run]], JSON.stringify(bag.ref));
    assert.equal((await r.side.api.get(`/api/workspace/invoices/${r.ids.f1}`)).status, 404, "F1 yeni yılda yok (arşivde)");
    sonuc = await iadeVeOku(r.side, r.ids);
  });
  it("yeni yıl (iade + 20.01) devirli = devirsiz: açık faturalar, borç sırası, gecikmiş, bakiye, Mutabakat yeşil", () => {
    assert.ok(esi && sonuc, "önceki adımlar");
    assert.deepEqual(sonuc, esi);
    console.log(`BIRLESIK-D-EIV ${JSON.stringify({ tz: process.env.TZ || "", duzen: d.ad, devir: job?.state, bag, sonuc })}`);
  });
});

describe("(e)-iv — Devri Yenile (düzeltmesiz Bitir) → yeniden başlatma: iz bağının arşiv başvurusu yeni çalışmayla TEK; sayılar aynı → Devri Geri Al → eski yıl AYNEN", () => {
  it("banka POS'u · kısmi (500) · borc-alacak", async () => {
    const { side: first, ids } = await kur({ kurulus: false, tutar: 500 });
    const live = first.server.app.config.dbPath;
    const once = ozet(live);
    assert.deepEqual(once.aktarim, [], "devirden önce Ocak aktarımı yok");
    first.server.clock.set(NOW1.time);
    const { job } = await takas(first.api, { company: ROOT });
    assert.equal(job.state, "done", `devir durdu: ${JSON.stringify(job.nedenler || []).slice(0, 900)}`);
    const side = track(await restart(first, { now: NOW1 }));
    const ilk = izBagi(side.server.app.store, ids);
    const ilkMut = await failed(side.api);
    assert.equal(ilk.ref.filter(row => row.t === "account_entries").length, 1, JSON.stringify(ilk));
    assert.deepEqual(ilkMut, []);
    const oturum = await yenileBaslat(side.api, ROOT, { ikinciOnay: true });
    const done = await bitir001(side.api, oturum);
    assert.equal(done.state, "done", JSON.stringify(done.nedenler || done).slice(0, 900));
    const next = track(await restart(side, { now: NOW1 }));
    const sonra = izBagi(next.server.app.store, ids);
    assert.deepEqual(sonra.iz.map(row => [row.bag, row.run]), sonra.iz.map(() => ["", done.yeniCalisma]), JSON.stringify(sonra.iz));
    const refs = sonra.ref.filter(row => row.t === "account_entries");
    assert.deepEqual(refs.map(row => [row.id, row.field, row.no, row.gun, row.run]), ilk.ref.filter(row => row.t === "account_entries").map(row => [row.id, row.field, row.no, row.gun, done.yeniCalisma]), "başvuru yeni çalışmayla, TEK");
    assert.deepEqual(await failed(next.api), [], "Mutabakat yeşil");
    const oku = await iadeVeOku(next, ids);
    assert.deepEqual(oku, BEKLENEN[500], "Yenile'den sonra sayılar devirsizle aynı");
    const info = await P.must("ön bilgi", onBilgi(next.api, ROOT));
    const started = await startGeriAl(next.api, { kayitSayisi: info.sonrakiKayit?.toplam ?? 0 });
    assert.equal(started.status, 200, JSON.stringify(started.data).slice(0, 600));
    const undo = await waitUndo(next.api, started.data.id);
    assert.equal(undo.state, "done", JSON.stringify(undo.nedenler || undo).slice(0, 600));
    const third = track(await restart(next, { now: NOW1 }));
    const geri = ozet(live);
    assert.deepEqual(geri.rows, once.rows, "eski yıl dosyası devir öncesiyle AYNEN (K sonrası kendiliğinden POS aktarımı dışında)");
    assert.deepEqual(geri.aktarim, [["2027-01-04", 48750]], "açılışta kendiliğinden POS aktarımı: tek olay, 04.01, net 487,50 (500 − komisyon 12,50)");
    assert.equal(Number(third.server.app.store.get("SELECT COUNT(*) AS n FROM archive_refs").n), 0, "eski yılda arşiv başvurusu yok");
    assert.equal(third.server.app.store.get("SELECT invoice_id AS bag FROM account_entries WHERE invoice_id = ?", ids.f1)?.bag, ids.f1, "POS tahsilatı F1'e bağlı (devir öncesi gibi)");
  });
});
