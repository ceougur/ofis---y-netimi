// 2.5.2 birleşik düzeltme turu D — İş 5 (KTA-POS2 §19 (a), D BM-KTAPOS2-19): devirli dosyada KISMEN taşınmış POS satışının İPTALİ — DENE sonucu kalıcı test.
// DENE (docs/kanit/2026-12-10/birlesik-d-5): iptalin iki yolu — Banka › POS İşlemleri › İptal Et (POST .../void) ve modül satırını silmek ('Kayıt Hatası' iptali) — devirli dosyada
// (iki seçenek) ve devirsiz eşte (aynı veri + Dönem Kilidi 31.12) REDDEDİLİR; hiçbir sayı değişmez (satışın bekleyen kalemleri, cari bakiyesi, Ocak mizanı 102 / 108 / 653, Mutabakat).
// Kod değişmedi → bu test tabanda da yeşildir (davranış korunur; gerileme bekçisi). İleti farkı (devirsizde 'bankaya geçti' / 'kapatılmış (kilitli) dönem', devirlide 'provizyon süresi
// geçti' / 'devir açılış satırı') iki dosyada da POS İadesi'ne yönlendirir — 2.5.3 (ileti).
// Veri: carinin 15.10.2026 POS tahsilatları — Ziraat (banka POS'u) 1.200 / 3 taksit, Kuruluş (ödeme kuruluşu) 1.500 / 3 taksit; 20.11 ve 20.12 aktarımları → K'de ikişer taksit bankada,
// birer taksit bekliyor (400 / 500) — yeni yıla yalnız bekleyen kısım taşınır.
// DERS 59 — hangi yanlış kod bu testi geçerdi? İptali devirli dosyada KABUL eden kod (taşınan satışta bankaya geçmiş kalem olmadığı için 'pos-settled' denetimi düşer; modül satırı
// devir satırı olmasa silinir) → durum değişir (bekleyen 0, cari bakiyesi +400 / +500) — kırmızı; kilitsiz dosyada silme KABUL edilir (yeniden planlama) — test bunu ayrıca gösterir
// (ret kilidin / devrin sonucudur, POS'un değil).
import "./fixtures/surec-saati-sabah.mjs";
import assert from "node:assert/strict";
import { rmSync } from "node:fs";
import { after, before, describe, it } from "node:test";
import { boot, must } from "./banka-210-ortak.mjs";
import { devirliKur } from "./fixtures/devir-d4a-yeni-yil.mjs";

const K = "2026-12-31";
const NOW = { time: "2027-01-05T10:00:00+03:00", fixed: true };
const ENV = { HUKUK_LICENSE_URL: "http://127.0.0.1:9" };
const BANK = "/api/workspace/bank";
const OPTIONS = ["borc-alacak", "sadece-bakiye"];
const minor = value => Math.round(Number(value || 0) * 100);
const sides = [];
after(async () => {
  for (const side of sides) {
    await side.server.close().catch(() => {});
    if (side.root) rmSync(side.root, { recursive: true, force: true });
    if (side.server.root) rmSync(side.server.root, { recursive: true, force: true });
  }
});

async function kur(side) {
  const { api } = side;
  const clock = side.server.clock;
  const store = side.server.app.store;
  await api.post(`${BANK}/setup/dismiss`, {});
  clock.set("2026-09-01T10:00:00+03:00");
  const z = (await must("Ziraat", api.post(`${BANK}/accounts`, { bankName: "Ziraat Bankası", name: "Ziraat Vadesiz", kind: "demand", currency: "TRY", usePos: true, opening: { date: "2026-01-01", amount: "0", confirmed: true } }))).id;
  const g = (await must("Garanti", api.post(`${BANK}/accounts`, { bankName: "Garanti BBVA", name: "Garanti Vadesiz", kind: "demand", currency: "TRY", usePos: true, opening: { date: "2026-01-01", amount: "0", confirmed: true } }))).id;
  const provider = (await must("sağlayıcı", api.post("/api/workspace/accounts", { name: "Ödeme Kuruluşu A.Ş.", type: "supplier" }))).id;
  const posBody = (name, bankAccountId, extra = {}) => ({ name, bankAccountId, kind: "physical", providerKind: "bank", tax: "bsmv_incl", valorRule: "business", valorDays: 2, installmentPayout: "monthly", provisionDays: 0, refundCommission: "proportional", validFrom: "2026-01-01", rates: [{ installments: 1, rate: "2,5" }, { installments: 3, rate: "3,5" }], ...extra });
  await must("banka POS", api.post(`${BANK}/pos`, posBody("Ziraat POS", z)));
  await must("ödeme kuruluşu", api.post(`${BANK}/pos`, posBody("Kuruluş POS", g, { providerKind: "payment_institution", tax: "vat_excl", providerAccountId: provider })));
  const pos = name => store.get("SELECT id FROM pos_terminals WHERE name = ?", name).id;
  const m = (await must("cari", api.post("/api/workspace/accounts", { name: "POS Müşterisi", type: "customer" }))).id;
  await must("borç", api.post(`/api/workspace/accounts/${m}/entries`, { kind: "debt", amount: "9000", date: "2026-09-01", note: "Hizmet", similarOk: true }));
  clock.set("2026-10-15T10:00:00+03:00");
  await must("Ziraat taksitli", api.post(`/api/workspace/accounts/${m}/entries`, { kind: "in", amount: "1200", date: "2026-10-15", note: "POS Ziraat", method: "card", posId: pos("Ziraat POS"), posInstallments: 3, similarOk: true }));
  await must("Kuruluş taksitli", api.post(`/api/workspace/accounts/${m}/entries`, { kind: "in", amount: "1500", date: "2026-10-15", note: "POS Kuruluş", method: "card", posId: pos("Kuruluş POS"), posInstallments: 3, similarOk: true }));
  for (const day of ["2026-11-20", "2026-12-20"]) {
    clock.set(`${day}T23:00:00+03:00`);
    await must(`aktarım ${day}`, api.post(`${BANK}/settle`, {}));
  }
  clock.set(NOW.time);
  await must("açılış aktarımı", api.post(`${BANK}/settle`, {}));
  // Ödeme kuruluşunun ay sonu komisyon taslakları kesilir ve aylar mahsup edilir (taslak / bekleyen banka işi / mahsupsuz ay devri durdurur — bu testin konusu değil; KTA-POS testindeki gibi).
  for (const month of ["2026-11", "2026-12"]) await must(`komisyon taslağı ${month}`, api.post(`${BANK}/pos/commission-invoices`, { month }));
  for (const row of store.all("SELECT id FROM invoices WHERE status = 'draft' ORDER BY rowid")) await must(`taslak ${row.id}`, api.post(`/api/workspace/invoices/${row.id}/issue`, { number: `KOM-${row.id.slice(-6)}` }));
  for (const month of ["2026-11", "2026-12"]) await must(`${month} KDV mahsubu`, api.post("/api/workspace/tax/vat-offset", { month }));
  return m;
}
function salesOf(store) {
  return store.all("SELECT s.id, s.event_id AS eventId, t.name AS pos, s.gross_minor AS brut, s.status FROM pos_sales s JOIN pos_terminals t ON t.id = s.pos_id WHERE s.kind = 'sale' ORDER BY t.name").map(row => ({ ...row }));
}
async function durum(side, m) {
  const store = side.store || side.server.app.store;
  const jan = await must("Ocak mizanı", side.api.get("/api/workspace/ledger?from=2027-01-01&to=2027-01-31"));
  const hesap = Object.fromEntries(jan.trial.accounts.filter(row => /^(102|108|653)/.test(row.code)).map(row => [row.code, minor(row.balance)]));
  const card = await must("kart", side.api.get(`/api/workspace/accounts/${m}`));
  const integ = await must("Mutabakat", side.api.get("/api/workspace/ledger/integrity"));
  return {
    satis: salesOf(store).map(s => [s.pos, s.status, store.get("SELECT COALESCE(SUM(gross_minor), 0) AS n FROM pos_items WHERE sale_id = ? AND status = 'pending'", s.id).n]),
    hesap,
    bakiye: minor(card.totals?.balance ?? card.balance),
    mutabakat: (integ.checks || []).filter(check => check.ok === false).map(check => check.code),
  };
}
/** İki iptal yolu her etkin satışta: [void durumu, void kodu, silme durumu, silme kodu]. */
async function iptal(side) {
  const store = side.store || side.server.app.store;
  const pos = side.server.app.context.bankAccounts.pos;
  const out = {};
  for (const sale of salesOf(store).filter(row => row.status === "active")) {
    const v = await side.api.post(`${BANK}/pos/sales/${sale.id}/void`, {});
    const target = pos.voidTarget(sale.eventId);
    assert.equal(target?.table, "account_entries", `${sale.pos}: iptal hedefi cari hareketi`);
    const account = store.get("SELECT account_id AS a FROM account_entries WHERE id = ?", target.id).a;
    const d = await side.api.del(`/api/workspace/accounts/${account}/entries/${target.id}`);
    out[sale.pos] = [v.status, v.code || v.data?.code || "", d.status, d.code || d.data?.code || ""];
  }
  return out;
}

describe("KTA-POS2 §19 (a) — devirli dosyada kısmen taşınmış POS satışının iptali reddedilir, sayılar değişmez (devirsiz eşle aynı; banka POS'u + ödeme kuruluşu)", () => {
  let m;
  let mk;
  let kilitli;
  let kilitsiz;
  const devirli = {};
  before(async () => {
    kilitsiz = await boot({ now: NOW, env: ENV });
    sides.push(kilitsiz);
    m = await kur(kilitsiz);
    for (const option of OPTIONS) {
      devirli[option] = await devirliKur({ server: kilitsiz.server, api: kilitsiz.api }, { K, option, now: NOW });
      sides.push(devirli[option]);
    }
    kilitli = await boot({ now: NOW, env: ENV });
    sides.push(kilitli);
    mk = await kur(kilitli);
    await must("Dönem Kilidi K", kilitli.api.put("/api/admin/period-lock", { lockedUntil: K, force: true }));
  });

  it("ön koşul: K'de iki satış kısmi (ikişer taksit bankada, 400 / 500 bekliyor); devirli dosyaya yalnız bekleyen kısım taşındı", async () => {
    const a = await durum(kilitli, mk);
    assert.deepEqual(a.satis, [["Kuruluş POS", "active", 50000], ["Ziraat POS", "active", 40000]]);
    assert.equal(kilitli.server.app.store.get("SELECT COUNT(*) AS n FROM pos_items WHERE status = 'settled'").n, 4);
    for (const option of OPTIONS) {
      const b = await durum(devirli[option], m);
      assert.deepEqual(b.satis, [["Kuruluş POS", "active", 50000], ["Ziraat POS", "active", 40000]], option);
      assert.equal(b.bakiye, a.bakiye, `${option}: cari bakiyesi devirli = devirsiz`);
    }
  });
  it("devirsiz eş (Dönem Kilidi 31.12): iki yol da 409 (bankaya geçti / kilitli dönem); sayılar değişmez", async () => {
    const once = await durum(kilitli, mk);
    const tries = await iptal(kilitli);
    console.log(`BIRLESIK-D-IPTAL devirsiz ${JSON.stringify({ tz: process.env.TZ || "", tries })}`);
    assert.deepEqual(tries, { "Kuruluş POS": [409, "pos-settled", 409, "period-locked"], "Ziraat POS": [409, "pos-settled", 409, "period-locked"] });
    assert.deepEqual(await durum(kilitli, mk), once);
  });
  for (const option of OPTIONS) {
    it(`${option}: iki yol da 409 (provizyon süresi geçti / devir açılış satırı); bekleyen 400 / 500, cari bakiyesi, Ocak 102 / 108 / 653, Mutabakat değişmez`, async () => {
      const once = await durum(devirli[option], m);
      const tries = await iptal(devirli[option]);
      console.log(`BIRLESIK-D-IPTAL devirli ${JSON.stringify({ tz: process.env.TZ || "", option, tries, once })}`);
      assert.deepEqual(tries, { "Kuruluş POS": [409, "pos-provision-expired", 409, "devir-row"], "Ziraat POS": [409, "pos-provision-expired", 409, "devir-row"] });
      assert.deepEqual(await durum(devirli[option], m), once);
      assert.deepEqual(once.mutabakat, []);
    });
  }
  it("karşı örnek (ret kilidin / devrin sonucudur): kilitsiz dosyada cari hareketini silmek Ziraat satışını iptal eder (yeniden planlama — 200)", async () => {
    const tries = await iptal(kilitsiz);
    assert.equal(tries["Ziraat POS"][2], 200, JSON.stringify(tries));
    assert.equal(kilitsiz.server.app.store.get("SELECT s.status FROM pos_sales s JOIN pos_terminals t ON t.id = s.pos_id WHERE t.name = 'Ziraat POS' AND s.kind = 'sale'").status, "void");
  });
});
