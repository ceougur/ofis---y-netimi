// 2.5.2 KTA-POS — KTA-X'TE YENİ YILA TAŞINMAYAN BEKLEYEN POS ALT DURUMLARI (S-KTAX-1 = A — kullanıcı 10.12.2026 03:46 UTC; görev metni docs/devir/2.5.2-DEVAM/ktapos-istem.txt;
// tasarım docs/devir/2.5.2-DEVAM/ktapos-tasarim.md). Kural S-D4A11-2 = A: yeni yıl açılışı POS alt hesabı B BRÜT / A 519 + ≤K'de yazılmış satış günü komisyonunun ters satırı (ödeme
// kuruluşunda 0); ≤K iz satırı yeni yılda İZ (okuyucularda 0); devirli = devirsiz.
// Veri programın KENDİ API'sinden (ders 17); devirli dosya devirsiz dosyanın kopyasından programın kendi devriyle (test/fixtures/devir-d4a-yeni-yil.mjs devirliKur) — iki devir seçeneğinde.
// Sayılar yanıttan / veri tabanından (ders 3). Saat sahte (NOW 05.01.2027; Ocak aktarımı 20.01.2027 — ders 13).
// DERS 59 — hangi yanlış kod bu testi geçerdi?
// (a) Taban (fatura peşini / kısmi aktarım durdurur): devirliKur kuru koşuda 409 'on-denetim' → bütün describe kırmızı (cümle raporda).
// (b) Fatura peşininin izi faturasıyla kalsa (kaynak 'invoice'): para satırı okuyucusu izi faturasıyla okur, fatura budanmış → Mutabakat 108 beklenen 600 / bulunan 0 (kırmızı).
// (c) Peşin izini cari okuyucusunda sayan kod: Fatura Müşterisi devirsizde 400 (1.000 − 600), devirlide −200 çıkardı.
// (d) Kısmi kaydın BÜTÜNÜNÜ taşıyan kod: Ocak 108 borcu 1.200 (+ 400 + 600 + 500) — burada yalnız 400; ön denetimde K bakiyesi tutmazdı.
// (e) Kısmi kaydın komisyonunu bütün taksitlerden alan kod: ters satır 42 (yalnız bekleyen taksitin 14'ü değil) → 108 Ocak alacağı farklı, devirsizle bakiye farkı 28.
// (f) Taksitleri yeniden bölen kod: bekleyen taksit tablosu (brüt 400, komisyon 14, valör 15.01.2027, sıra 3) devirsizden farklı.
// Ayırt EDEMEDİĞİ: yok sayılan iade — kısmi kayıtta iade varsa durdurma sürer (ayrı describe).
import assert from "node:assert/strict";
import { rmSync } from "node:fs";
import { after, before, describe, it } from "node:test";
import { boot, must } from "./banka-210-ortak.mjs";
import { devirliKur } from "./fixtures/devir-d4a-yeni-yil.mjs";

const K = "2026-12-31";
const NOW = { time: "2027-01-05T10:00:00+03:00", fixed: true };
const SETTLE_AT = "2027-01-20T10:00:00+03:00";
const ENV = { HUKUK_LICENSE_URL: "http://127.0.0.1:9" };
const OPTIONS = ["borc-alacak", "sadece-bakiye"];
const BANK = "/api/workspace/bank";
const JAN = "from=2027-01-01&to=2027-01-31";
const minor = value => Math.round(Number(value || 0) * 100);

/**
 * Dünya: banka POS'u "Ziraat POS" (komisyon satış gününde, %2,5 tek çekim / %3,5 üç taksit) + ödeme kuruluşu "Kuruluş POS" (KDV hariç, komisyon aktarımda).
 * F: 30.12 fatura 1.000 TL, 600'ü kartla peşin (Ziraat), kalan açık. G: 30.12 fatura 500 TL tamamı kartla peşin (Kuruluş). T: 15.10 cari tahsilatı 1.200 TL 3 taksit (Ziraat) —
 * 16.11 ve 15.12 taksitleri bankaya geçti (≤K), 15.01.2027 taksiti bekliyor. U: aynı kısmi düzen ödeme kuruluşunda (900 TL). Ödeme kuruluşunun ay sonu komisyon faturaları kaydedilir,
 * Kasım ve Aralık KDV mahsupları yapılır (öbür ön denetim maddeleri bu testin konusu değil).
 */
export async function kur(side) {
  const { api } = side;
  const clock = side.server.clock;
  await api.post(`${BANK}/setup/dismiss`, {});
  clock.set("2026-10-01T10:00:00+03:00");
  const z = (await must("Ziraat", api.post(`${BANK}/accounts`, { bankName: "Ziraat Bankası", name: "Ziraat Vadesiz", kind: "demand", currency: "TRY", usePos: true, opening: { date: "2026-01-01", amount: "0", confirmed: true } }))).id;
  const g = (await must("Garanti", api.post(`${BANK}/accounts`, { bankName: "Garanti BBVA", name: "Garanti Vadesiz", kind: "demand", currency: "TRY", usePos: true, opening: { date: "2026-01-01", amount: "0", confirmed: true } }))).id;
  const provider = (await must("sağlayıcı", api.post("/api/workspace/accounts", { name: "Ödeme Kuruluşu A.Ş.", type: "supplier" }))).id;
  const posBody = (name, bankAccountId, extra = {}) => ({ name, bankAccountId, kind: "physical", providerKind: "bank", tax: "bsmv_incl", valorRule: "business", valorDays: 2, installmentPayout: "monthly", provisionDays: 0, refundCommission: "proportional", validFrom: "2026-01-01", rates: [{ installments: 1, rate: "2,5" }, { installments: 3, rate: "3,5" }], ...extra });
  await must("banka POS", api.post(`${BANK}/pos`, posBody("Ziraat POS", z)));
  await must("ödeme kuruluşu", api.post(`${BANK}/pos`, posBody("Kuruluş POS", g, { providerKind: "payment_institution", tax: "vat_excl", providerAccountId: provider })));
  const posOf = name => side.server.app.store.get("SELECT id, gl_sub AS sub FROM pos_terminals WHERE name = ?", name);
  const bank = posOf("Ziraat POS");
  const inst = posOf("Kuruluş POS");
  const account = async name => (await must(`cari ${name}`, api.post("/api/workspace/accounts", { name, type: "customer" }))).id;
  const t = await account("Taksitli Müşteri");
  const u = await account("Kuruluş Taksitli");
  await must("borç T", api.post(`/api/workspace/accounts/${t}/entries`, { kind: "debt", amount: "9000", date: "2026-10-01", note: "Hizmet", similarOk: true }));
  await must("borç U", api.post(`/api/workspace/accounts/${u}/entries`, { kind: "debt", amount: "5000", date: "2026-10-01", note: "Hizmet", similarOk: true }));
  clock.set("2026-10-15T10:00:00+03:00");
  const installment = (id, amount, pos) => must(`taksitli ${amount}`, api.post(`/api/workspace/accounts/${id}/entries`, { kind: "in", amount, date: "2026-10-15", note: "POS", method: "card", posId: pos.id, posInstallments: 3, similarOk: true }));
  await installment(t, "1200", bank);
  await installment(u, "900", inst);
  for (const day of ["2026-11-20", "2026-12-20"]) {
    clock.set(`${day}T23:00:00+03:00`);
    await must(`aktarım ${day}`, api.post(`${BANK}/settle`, {}));
  }
  clock.set("2026-12-30T10:00:00+03:00");
  const f = await account("Fatura Müşterisi");
  const gg = await account("Peşin Müşteri");
  const invoice = (id, total, cash, pos) => must(`fatura ${total}`, api.post("/api/workspace/invoices", { kind: "sale", accountId: id, issueDate: "2026-12-30", dueDate: "2027-02-15", lines: [{ name: "Hizmet", qty: 1, unitPrice: total, discountRate: 0, vatRate: 0 }], payment: { cash: [{ amount: cash, method: "card", posId: pos.id, lineKey: "p1", posInstallments: 1 }], cheques: [], endorse: [], rest: "open" }, force: true }));
  await invoice(f, 1000, 600, bank);
  await invoice(gg, 500, 500, inst);
  clock.set(NOW.time);
  // Ödeme kuruluşunun ay sonu komisyon faturaları (bekleyen banka işi / taslak fatura devri durdurur — bu testin konusu değil) ve KDV mahsupları.
  await must("açılış aktarımı", api.post(`${BANK}/settle`, {}));
  for (const month of ["2026-11", "2026-12"]) await must(`komisyon taslağı ${month}`, api.post(`${BANK}/pos/commission-invoices`, { month }));
  for (const row of side.server.app.store.all("SELECT id FROM invoices WHERE status = 'draft' ORDER BY rowid")) await must(`taslak ${row.id}`, api.post(`/api/workspace/invoices/${row.id}/issue`, { number: `KOM-${row.id.slice(-6)}` }));
  for (const month of ["2026-11", "2026-12"]) await must(`${month} KDV mahsubu`, api.post("/api/workspace/tax/vat-offset", { month }));
  const saleOf = (pos, gross) => side.server.app.store.get("SELECT id FROM pos_sales WHERE pos_id = ? AND gross_minor = ? AND kind = 'sale'", pos.id, gross)?.id;
  return { bank, inst, t, u, f, g: gg, kismiBanka: saleOf(bank, 120000), kismiKurulus: saleOf(inst, 90000) };
}

/** Yeni yıl okumaları — devirli ve devirsiz dosyada AYNI istekler. */
async function okuma(side, ids) {
  const { api } = side;
  const jan = await must("Ocak mizanı", api.get(`/api/workspace/ledger?${JAN}`));
  const ocak = Object.fromEntries(jan.trial.accounts.map(row => [row.code, { borc: minor(row.debit), alacak: minor(row.credit), bakiye: minor(row.balance) }]));
  const sub = await must("Alt Hesap Mizanı", api.get(`${BANK}/sub-trial`));
  const pos = await must("POS", api.get(`${BANK}/pos`));
  const list = await must("Cari Listesi", api.get("/api/workspace/accounts?status=all"));
  const aging = await must("Alacak Yaşlandırma", api.get("/api/workspace/report-center/alacak-yaslandirma"));
  const tahsilat = await must("Cari Bazında Tahsilat", api.get(`/api/workspace/report-center/cari-tahsilat?${JAN}`));
  const kasa = await must("Kasa Hareketleri", api.get(`/api/workspace/report-center/kasa-hareketleri?${JAN}`));
  const posHareket = await must("Banka POS Hareketleri", api.get(`/api/workspace/report-center/banka-pos-hareketleri?${JAN}`));
  const out = {
    altHesap: Object.fromEntries(sub.rows.filter(row => /^10[28]\./.test(row.sub)).map(row => [row.sub, minor(row.balance)])),
    posBekleyenNet: pos.stats?.netMinor,
    cariListesi: Object.fromEntries(list.accounts.map(row => [row.name, minor(row.balance)])),
    yaslandirma: Object.fromEntries((aging.rows || []).map(row => [row[0], row.slice(1).map(String)])),
    tahsilatOcak: Object.fromEntries((tahsilat.rows || []).map(row => [row[1], row.slice(2).map(String)])),
    kasaOcak: JSON.stringify(kasa.summary || kasa.totals || []),
    // Dönem başı satırları (devirli dosyada açılış Banka Fişi'yle — devrin genel gösterimi, bu testin konusu değil) dışında: Ocak hareketleri ve yürüyen bakiye.
    posHareketOcak: (posHareket.rows || []).filter(row => String(row[0]) !== "01.01.2027").map(row => row.map(String).join(" | ")),
    cariKart: {},
    ekstre: {},
  };
  for (const [key, id] of Object.entries({ t: ids.t, u: ids.u, f: ids.f, g: ids.g })) {
    const card = await must(`cari ${key}`, api.get(`/api/workspace/accounts/${id}`));
    out.cariKart[key] = minor(card.balance ?? card.totals?.balance);
    const ekstre = await must(`ekstre ${key}`, api.get(`/api/workspace/report-center/cari-ekstre?account=${id}&from=2027-01-01&to=2027-12-31`));
    out.ekstre[key] = String((ekstre.summary || []).find(row => row[0] === "Dönem Sonu")?.[1] ?? "");
  }
  return { ocak, ...out };
}

/** Bekleyen (K'de bankaya geçmemiş) taksitlerin tablosu: sıra, brüt, komisyon, vergi, net, valör. */
const pendingItems = (store, saleId) => store.all("SELECT seq, gross_minor AS brut, commission_minor AS komisyon, tax_minor AS vergi, planned_net_minor AS net, value_date AS valor FROM pos_items WHERE sale_id = ? AND NOT (status = 'settled' AND settled_on <> '' AND settled_on <= ?) ORDER BY seq", saleId, K).map(row => ({ ...row }));

describe("KTA-POS — fatura peşini ve kısmi aktarım: devir durmaz, yeni yıl devirli = devirsiz (iki seçenek, banka POS'u + ödeme kuruluşu)", () => {
  let devirsiz;
  let ids;
  const devirli = {};
  const roots = [];
  const okunan = {};
  before(async () => {
    devirsiz = await boot({ now: NOW, env: ENV });
    ids = await kur(devirsiz);
    for (const option of OPTIONS) {
      devirli[option] = await devirliKur({ server: devirsiz.server, api: devirsiz.api }, { K, option, now: NOW });
      roots.push(devirli[option].root);
    }
    okunan.devirsizTaksit = { banka: pendingItems(devirsiz.store, ids.kismiBanka), kurulus: pendingItems(devirsiz.store, ids.kismiKurulus) };
    for (const option of OPTIONS) okunan[option] = { taksit: { banka: pendingItems(devirli[option].store, ids.kismiBanka), kurulus: pendingItems(devirli[option].store, ids.kismiKurulus) } };
    // Ocak aktarımı (30.12 satışlarının valörü 04.01; kısmi kayıtların son taksiti 15.01): iki dosyada aynı saatte.
    devirsiz.server.clock.set(SETTLE_AT);
    await must("devirsiz Ocak aktarımı", devirsiz.api.post(`${BANK}/settle`, {}));
    for (const option of OPTIONS) {
      devirli[option].server.clock.set(SETTLE_AT);
      await must(`devirli Ocak aktarımı ${option}`, devirli[option].api.post(`${BANK}/settle`, {}));
    }
  });
  after(async () => {
    for (const side of Object.values(devirli)) await side?.server.close().catch(() => {});
    await devirsiz?.server.close().catch(() => {});
    for (const root of roots) rmSync(root, { recursive: true, force: true });
  });

  it("ön koşul (veri tabanı): K'de bekleyen kayıtlar — iki fatura peşini (banka POS'u 600, ödeme kuruluşu 500), iki kısmi kayıt (iki taksiti ≤K bankaya geçmiş)", () => {
    const pending = devirsiz.store.all("SELECT s.pos_id AS pos, s.gross_minor AS gross, (SELECT COUNT(*) FROM pos_items i WHERE i.sale_id = s.id AND i.status = 'settled' AND i.settled_on <= ?1) AS gecmis FROM pos_sales s WHERE s.date <= ?1 AND EXISTS (SELECT 1 FROM pos_items i WHERE i.sale_id = s.id AND (i.status = 'pending' OR i.settled_on > ?1)) ORDER BY s.date, s.gross_minor", K);
    assert.deepEqual(pending.map(row => [row.pos === ids.bank.id ? "banka" : "kurulus", row.gross, row.gecmis]), [["kurulus", 90000, 2], ["banka", 120000, 2], ["kurulus", 50000, 0], ["banka", 60000, 0]]);
    assert.equal(devirsiz.store.get("SELECT COUNT(*) AS n FROM account_entries WHERE source = 'invoice' AND method = 'card'").n, 2);
  });

  for (const option of OPTIONS) {
    it(`${option}: devir 'done', yeni yıl Mutabakat yeşil (Ocak aktarımından sonra)`, async () => {
      const side = devirli[option];
      assert.ok(side.run, "devir çalışma kimliği");
      const mut = await must("Mutabakat", side.api.get("/api/workspace/ledger/integrity"));
      assert.deepEqual(mut.checks.filter(check => check.ok === false).map(check => check.code), []);
      assert.equal(mut.ok, true);
    });

    it(`${option}: iz satırları — fatura peşini cari tahsilatı izine çevrildi (kaynak ''), kısmi kaydın izi bekleyen kısım (DERS 59 b / d)`, () => {
      const side = devirli[option];
      const rows = side.store.all("SELECT kind, amount, date, source, devir_role AS role FROM account_entries WHERE devir_run = ? AND date <= ? ORDER BY date, amount", side.run, K);
      assert.deepEqual(rows.map(row => [row.kind, Number(row.amount), row.date, row.source, row.role]), [["in", 300, "2026-10-15", "", "pos"], ["in", 400, "2026-10-15", "", "pos"], ["in", 500, "2026-12-30", "", "pos"], ["in", 600, "2026-12-30", "", "pos"]]);
      const heads = side.store.all("SELECT type, amount_minor AS a FROM fin_events WHERE devir_run = ? AND date <= ? ORDER BY date, amount_minor", side.run, K).map(row => [row.type, row.a]);
      assert.deepEqual(heads, [["party_in", 30000], ["party_in", 40000], ["party_in", 50000], ["party_in", 60000]]);
      // Kısmi kayıtların başlığı: yalnız bekleyen taksit (eski yılda kalan iki taksit yeni yılda yok).
      const sales = side.store.all("SELECT id, gross_minor AS g, (SELECT COUNT(*) FROM pos_items i WHERE i.sale_id = s.id) AS n FROM pos_sales s WHERE id IN (?, ?) ORDER BY g", ids.kismiKurulus, ids.kismiBanka);
      assert.deepEqual(sales.map(row => [row.g, row.n]), [[30000, 1], [40000, 1]]);
    });

    it(`${option}: kısmi aktarım taksit tablosu — bekleyen taksitin sırası / brüt / komisyon / vergi / net / valörü devirsizle AYNI (DERS 59 f)`, () => {
      assert.deepEqual(okunan[option].taksit, okunan.devirsizTaksit);
      assert.deepEqual(okunan.devirsizTaksit.banka, [{ seq: 3, brut: 40000, komisyon: 1400, vergi: 68, net: 38600, valor: "2027-01-15" }]);
      assert.equal(okunan.devirsizTaksit.kurulus.length, 1);
      assert.equal(okunan.devirsizTaksit.kurulus[0].brut, 30000);
    });

    it(`${option}: Ocak 108 — borç brüt 1.000 (Ziraat 600 + 400) + 800 (Kuruluş 500 + 300); banka POS'unun ≤K komisyonu ters satırla (15 + 14) (DERS 59 d / e)`, async () => {
      const ocak = await must("Ocak mizanı", devirli[option].api.get(`/api/workspace/ledger?${JAN}`));
      const row108 = ocak.trial.accounts.find(row => row.code === "108");
      assert.equal(minor(row108.debit), 60000 + 40000 + 50000 + 30000);
      assert.equal(minor(row108.balance), 0, "Ocak aktarımından sonra 108 sıfır");
      const row519 = ocak.trial.accounts.find(row => row.code === "519");
      assert.equal(minor(row519?.balance), 0, "519 kapanır");
    });

    it(`${option}: 102 / 108 / 653 / Alt Hesap / POS bekleyen / Banka POS Hareketleri devirli = devirsiz`, async () => {
      const a = await okuma(devirli[option], ids);
      const b = await okuma(devirsiz, ids);
      assert.deepEqual(a.altHesap, b.altHesap);
      assert.equal(a.posBekleyenNet, b.posBekleyenNet);
      for (const code of ["102", "108"]) assert.equal(a.ocak[code]?.bakiye ?? 0, b.ocak[code]?.bakiye ?? 0, code);
      const whole = await must("defter", devirli[option].api.get("/api/workspace/ledger"));
      const g653 = minor(whole.trial.accounts.find(row => row.code === "653")?.balance);
      assert.equal(g653, (b.ocak["653"]?.borc ?? 0) - (b.ocak["653"]?.alacak ?? 0), "yeni yıl 653 = devirsizin Ocak 653 hareketi");
      assert.deepEqual(a.posHareketOcak, b.posHareketOcak);
    });

    it(`${option}: cari okuyucuları izi 0 sayar — Cari Listesi, cari kartı, Cari Ekstre, Alacak Yaşlandırma, Ocak tahsilatı, Kasa devirli = devirsiz (DERS 59 c)`, async () => {
      const a = await okuma(devirli[option], ids);
      const b = await okuma(devirsiz, ids);
      assert.equal(b.cariListesi["Fatura Müşterisi"], 40000);
      assert.deepEqual(a.cariListesi, b.cariListesi);
      assert.deepEqual(a.cariKart, b.cariKart);
      assert.deepEqual(a.ekstre, b.ekstre);
      assert.deepEqual(a.yaslandirma, b.yaslandirma);
      assert.deepEqual(a.tahsilatOcak, b.tahsilatOcak);
      assert.equal(a.kasaOcak, b.kasaOcak);
    });
  }
});
