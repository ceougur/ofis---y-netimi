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
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { gunzipSync } from "node:zlib";
import { after, before, describe, it } from "node:test";
import { boot, must, pdfText, rawRun, xlsxSheets } from "./banka-210-ortak.mjs";
import { devirliKur } from "./fixtures/devir-d4a-yeni-yil.mjs";
import { previewOf } from "./fixtures/devir-d4b1-ortak.mjs";
import { onBilgi, startGeriAl, waitUndo } from "./fixtures/devir-d4c1-ortak.mjs";
import { ROOT, dataDigest, restart, takas } from "./fixtures/devir-d4b2-ortak.mjs";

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

/**
 * BM-K4A-2 (kullanıcı 03.12 / 04.12.2026: "2.5.1 son sürüm"): AYNI dünya v2.5.1'in GERÇEK koduyla, kendi API'sinden üretildi (test/fixtures/ktapos-v251/uret.mjs.txt — `git worktree add
 * --detach … v2.5.1`; v251.json: kimlikler, satır sayıları, v2.5.1'in Mutabakat'ı yeşil). Bu sürümün koduyla açılır (göç zinciri koşar), devir ve okumalar API'den aynı veriyle.
 */
async function v251() {
  const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), "fixtures", "ktapos-v251");
  const facts = JSON.parse(readFileSync(path.join(dir, "v251.json"), "utf8"));
  assert.equal(facts.kod, "v2.5.1");
  assert.equal(facts.mutabakat, true);
  const root = mkdtempSync(path.join(tmpdir(), "ktapos-v251-"));
  const dataDir = path.join(root, "data");
  mkdirSync(dataDir, { recursive: true });
  writeFileSync(path.join(dataDir, "destekofis.sqlite"), gunzipSync(readFileSync(path.join(dir, "destekofis.sqlite.gz"))));
  copyFileSync(path.join(dir, "sirketler.json"), path.join(dataDir, "sirketler.json"));
  const side = await boot({ dataDir, backupDir: path.join(root, "backups"), now: NOW, env: ENV });
  assert.ok(facts.surum < Number(side.store.get("PRAGMA user_version").user_version), "göç zinciri");
  return { side, ids: facts.kimlikler, root };
}
const KAYNAKLAR = {
  "veri bu sürümün API'sinden": async () => {
    const side = await boot({ now: NOW, env: ENV });
    return { side, ids: await kur(side), root: "" };
  },
  "veri v2.5.1'in GERÇEK kodundan": v251,
};

for (const [kaynak, kurulum] of Object.entries(KAYNAKLAR)) describe(`KTA-POS — fatura peşini ve kısmi aktarım: devir durmaz, yeni yıl devirli = devirsiz (iki seçenek, banka POS'u + ödeme kuruluşu) · ${kaynak}`, () => {
  let devirsiz;
  let ids;
  const devirli = {};
  const roots = [];
  const okunan = {};
  let onIzleme;
  before(async () => {
    const kurulan = await kurulum();
    devirsiz = kurulan.side;
    ids = kurulan.ids;
    if (kurulan.root) roots.push(kurulan.root);
    onIzleme = await previewOf(devirsiz.api, {});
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

  // KTA-POS (6): Devir Raporu'nun "Bekleyen POS" bölümü — POS başına brüt / K'ye kadar yazılan komisyon / net + valör aralığı, alt TOPLAM; ekran = PDF = Excel.
  // DERS 59: kısmi kaydın BÜTÜNÜ (1.200 / 900) yazan, ≤K bankaya geçmiş taksitlerin komisyonunu da sayan ya da valörü bütün taksitlerden (ilk valör 15.11 / 15.12) alan kod farklı sayı verir;
  // ödeme kuruluşunda komisyon 0 (aylık faturalanır) — banka POS'unun kuralını ona da uygulayan kod 0 dışı yazar.
  it("Devir Raporu: 'Bekleyen POS' bölümü (yeni yıla taşınan) — POS başına brüt / komisyon / net, valör, alt TOPLAM; ekran = PDF = Excel", async () => {
    assert.equal(onIzleme.state, "done");
    const rapor = onIzleme.result.rapor;
    const section = rapor.rows.filter(row => row[0] === "Bekleyen POS").map(row => row.slice(1));
    const valorOf = posId => devirsiz.store.get("SELECT MIN(i.value_date) AS ilk, MAX(i.value_date) AS son FROM pos_items i JOIN pos_sales s ON s.id = i.sale_id WHERE s.pos_id = ? AND s.date <= ?2 AND i.status <> 'void' AND NOT (i.status = 'settled' AND i.settled_on <> '' AND i.settled_on <= ?2)", posId, K);
    const gun = iso => `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}`;
    const vb = valorOf(ids.bank.id);
    const vk = valorOf(ids.inst.id);
    assert.ok(vb.ilk > K && vk.ilk > K, `taşınan taksitlerin valörü K'den sonra (${JSON.stringify([vb, vk])})`);
    const aralik = v => (v.ilk === v.son ? gun(v.ilk) : `${gun(v.ilk)}–${gun(v.son)}`);
    assert.deepEqual(section, [
      ["Kuruluş POS", `Brüt — Bankaya Geçmemiş, Yeni Yıla Taşınan Tahsilat (2 Tahsilat · Valör ${aralik(vk)})`, "800,00 TL", "800,00 TL", "0,00 TL"],
      ["Kuruluş POS", "Komisyon — Kesim Gününe Kadar Yazılan (Yeni Yılda Ters Satırla Açılır)", "0,00 TL", "0,00 TL", "0,00 TL"],
      ["Kuruluş POS", "Net — Bankaya Geçecek", "800,00 TL", "800,00 TL", "0,00 TL"],
      ["Ziraat POS", `Brüt — Bankaya Geçmemiş, Yeni Yıla Taşınan Tahsilat (2 Tahsilat · Valör ${aralik(vb)})`, "1.000,00 TL", "1.000,00 TL", "0,00 TL"],
      ["Ziraat POS", "Komisyon — Kesim Gününe Kadar Yazılan (Yeni Yılda Ters Satırla Açılır)", "29,00 TL", "29,00 TL", "0,00 TL"],
      ["Ziraat POS", "Net — Bankaya Geçecek", "971,00 TL", "971,00 TL", "0,00 TL"],
      ["TOPLAM", "Bekleyen POS Brüt", "1.800,00 TL", "1.800,00 TL", "0,00 TL"],
      ["TOPLAM", "Bekleyen POS Komisyon", "29,00 TL", "29,00 TL", "0,00 TL"],
      ["TOPLAM", "Bekleyen POS Net", "1.771,00 TL", "1.771,00 TL", "0,00 TL"],
    ]);
    assert.ok(rapor.sections.some(item => item.kod === "bekleyen-pos" && item.satirSayisi === 9));
    const xlsx = await devirsiz.api.raw("GET", `/api/admin/devir/preview/${onIzleme.id}/report.xlsx`);
    assert.equal(xlsx.status, 200);
    const sheet = xlsxSheets(xlsx.buffer)["Devir Raporu"];
    const header = sheet.findIndex(row => row[0] === "Bölüm");
    const body = sheet.slice(header + 1).filter(row => row.length && row[0] === "Bekleyen POS");
    assert.deepEqual(body.map(row => [String(row[1]), String(row[2])]), section.map(row => [row[0], row[1]]), "Excel kod / ad");
    const tl = n => Math.round(Number(n) * 100);
    assert.deepEqual(body.map(row => [tl(row[3]), tl(row[4]), tl(row[5])]), [[80000, 80000, 0], [0, 0, 0], [80000, 80000, 0], [100000, 100000, 0], [2900, 2900, 0], [97100, 97100, 0], [180000, 180000, 0], [2900, 2900, 0], [177100, 177100, 0]], "Excel tutarlar");
    const pdf = await devirsiz.api.raw("GET", `/api/admin/devir/preview/${onIzleme.id}/report.pdf`);
    assert.equal(pdf.status, 200);
    const flat = pdfText(pdf.buffer).replace(/\s+/g, "");
    for (const cell of ["Bekleyen POS", ...section.flatMap(row => [row[0], row[1], row[2]])]) assert.ok(flat.includes(cell.replace(/\s+/g, "")), `PDF'te yok: ${cell}`);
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

  // KTA-POS (7) — yeni yılda POS İadesi (Banka › POS İşlemleri › İade): taşınan kayda iade devirli ve devirsiz dosyada AYNI istekle; POS tarafı (kabul / ret, iade taksitinin
  // brüt / komisyon / net, POS Bekleyen, 108 / 653 / 519, Mutabakat) ölçülür. Carinin hangi kalemi açılır (S-KC37-1 = B) KTA-2'nin — burada cari bakiyesi yalnız ölçülür, ayrışırsa
  // 'BİRLEŞİK SINAMADA KOŞULACAK'. Sıra: bu testler describe'ın SONUNDA (veriyi değiştirir). Ölçülen ayrım (kısmi kaydın iade tavanı) ayrı testte, raporda KULLANICIYA SORULMALI.
  const IADE_AT = "2027-01-25T10:00:00+03:00";
  const iadeOlc = {};
  const iade = async (side, saleId, amount) => {
    side.server.clock.set(IADE_AT);
    const res = await side.api.post(`${BANK}/pos/sales/${saleId}/refund`, { amount, date: "2027-01-25", requestId: `ktapos-iade-${saleId}-${amount}` });
    return { status: res.status, kod: res.data?.code || res.data?.error?.code || "", ileti: String(res.data?.message || res.data?.error?.message || res.data?.error || "").slice(0, 300) };
  };
  const iadeOkuma = async (side, idsOf) => {
    const pos = await must("POS", side.api.get(`${BANK}/pos`));
    const whole = await must("defter", side.api.get("/api/workspace/ledger"));
    const hesap = code => minor(whole.trial.accounts.find(row => row.code === code)?.balance);
    // 653 gelir tablosu hesabı: yeni yılın hareketi (devirsizde 2026 komisyonları da bakiyede — yıl süzgeciyle iki dosyada aynı dönem).
    const yil = await must("2027 mizanı", side.api.get("/api/workspace/ledger?from=2027-01-01&to=2027-12-31"));
    const g653 = yil.trial.accounts.find(row => row.code === "653");
    const refunds = side.store.all("SELECT s.origin_id AS asil, s.gross_minor AS brut, s.commission_minor AS komisyon, s.net_minor AS net, (SELECT GROUP_CONCAT(i.gross_minor || '/' || i.commission_minor || '/' || i.value_date, ' ') FROM pos_items i WHERE i.sale_id = s.id) AS taksit FROM pos_sales s WHERE s.kind = 'refund' AND s.date > ? ORDER BY s.origin_id, s.rowid", K).map(row => ({ ...row }));
    const mut = await must("Mutabakat", side.api.get("/api/workspace/ledger/integrity"));
    const cari = {};
    for (const [key, id] of Object.entries({ t: idsOf.t, u: idsOf.u, f: idsOf.f, g: idsOf.g })) cari[key] = minor((await must(`cari ${key}`, side.api.get(`/api/workspace/accounts/${id}`))).totals?.balance);
    return { posBekleyenNet: pos.stats?.netMinor, b108: hesap("108"), b519: hesap("519"), h653: minor(g653?.debit) - minor(g653?.credit), b102: hesap("102"), iadeler: refunds, mutabakat: mut.checks.filter(check => check.ok === false).map(check => check.code), cari };
  };
  const saleBy = (side, posId, gross) => side.store.get("SELECT id FROM pos_sales WHERE pos_id = ? AND gross_minor = ? AND kind = 'sale' AND date <= ?", posId, gross, K)?.id;

  it("POS İadesi (yeni yıl) — fatura peşini (600 / 500) ve kısmi kayıt (taşınan taksit 400 / 300) iadesi: devirli = devirsiz (kabul, iade taksiti, POS Bekleyen, 108 / 519 / 653 / 102, Mutabakat)", async () => {
    const sides = { devirsiz, ...devirli };
    for (const [name, side] of Object.entries(sides)) {
      const fSale = saleBy(side, ids.bank.id, 60000);
      const gSale = saleBy(side, ids.inst.id, 50000);
      const tSale = side.store.get("SELECT id FROM pos_sales WHERE id = ?", ids.kismiBanka)?.id;
      const uSale = side.store.get("SELECT id FROM pos_sales WHERE id = ?", ids.kismiKurulus)?.id;
      assert.ok(fSale && gSale && tSale && uSale, `${name}: dört asıl kayıt yeni yılda (${[fSale, gSale, tSale, uSale]})`);
      iadeOlc[name] = { yanit: [await iade(side, fSale, "200"), await iade(side, gSale, "100"), await iade(side, tSale, "300"), await iade(side, uSale, "150")] };
      Object.assign(iadeOlc[name], await iadeOkuma(side, ids));
    }
    for (const option of OPTIONS) {
      assert.deepEqual(iadeOlc[option].yanit.map(row => row.status), [200, 200, 200, 200], `${option} yanıtlar ${JSON.stringify(iadeOlc[option].yanit)}`);
      assert.deepEqual(iadeOlc[option].mutabakat, [], `${option} Mutabakat`);
      for (const key of ["posBekleyenNet", "b108", "b519", "h653", "b102", "iadeler", "cari"]) assert.deepEqual(iadeOlc[option][key], iadeOlc.devirsiz[key], `${option}: ${key}`);
    }
    assert.deepEqual(iadeOlc.devirsiz.mutabakat, []);
    console.log(`# KTA-POS iade ölçümü: ${JSON.stringify({ devirsiz: { ...iadeOlc.devirsiz, yanit: undefined }, devirli: { ...iadeOlc[OPTIONS[0]], yanit: undefined } })}`);
  });

  it("POS İadesi (yeni yıl) — kısmi kaydın iade TAVANI: taşınan kısmı (400) aşan iade (ölçüm; ayrım KULLANICIYA SORULMALI)", async () => {
    for (const [name, side] of Object.entries({ devirsiz, ...devirli })) iadeOlc[name].tavan = await iade(side, ids.kismiBanka, "500");
    // Ölçüm kaydı (rapor tablosu bunu yazar): devirsiz ↔ devirli yanıt.
    console.log(`# KTA-POS iade tavanı: ${JSON.stringify(Object.fromEntries(Object.entries(iadeOlc).map(([name, row]) => [name, row.tavan])))}`);
    // ÖLÇÜLEN AYRIM (S-KTAPOS-1 — kullanıcı kararına kadar bugünkü hâl sabitlenir): devirsiz dosya kaydın bütününe (1.200) göre kabul eder; devirli dosyada kaydın tutarı taşınan
    // taksit (400) olduğu için 300 + 500 > 400 reddedilir. Ret iletisindeki "satış 400,00 TL" lib/bank/pos.mjs'in (bekçi — bu turda yazılmaz) cümlesi.
    assert.equal(iadeOlc.devirsiz.tavan.status, 200);
    for (const option of OPTIONS) {
      assert.equal(iadeOlc[option].tavan.status, 409, `${option}: ${JSON.stringify(iadeOlc[option].tavan)}`);
      assert.equal(iadeOlc[option].tavan.kod, "pos-refund-exceeds");
      assert.match(iadeOlc[option].tavan.ileti, /satış 400,00 TL, önceki iadeler 300,00 TL, bu iade 500,00 TL/);
    }
  });
});

/** Tek banka POS'lu küçük dünya (durdurma vakaları): Ziraat POS, cari M (borç 9.000). */
async function tekPos() {
  const side = await boot({ now: NOW, env: ENV });
  const { api } = side;
  side.server.clock.set("2026-09-01T10:00:00+03:00");
  await api.post(`${BANK}/setup/dismiss`, {});
  const z = (await must("Ziraat", api.post(`${BANK}/accounts`, { bankName: "Ziraat Bankası", name: "Ziraat Vadesiz", kind: "demand", currency: "TRY", usePos: true, opening: { date: "2026-01-01", amount: "0", confirmed: true } }))).id;
  await must("POS", api.post(`${BANK}/pos`, { name: "Ziraat POS", bankAccountId: z, kind: "physical", providerKind: "bank", tax: "bsmv_incl", valorRule: "business", valorDays: 2, installmentPayout: "monthly", provisionDays: 0, refundCommission: "proportional", validFrom: "2026-01-01", rates: [{ installments: 1, rate: "2,5" }, { installments: 3, rate: "3,5" }] }));
  const pos = side.store.get("SELECT id FROM pos_terminals WHERE name = 'Ziraat POS'");
  const m = (await must("cari", api.post("/api/workspace/accounts", { name: "POS Müşterisi", type: "customer" }))).id;
  await must("borç", api.post(`/api/workspace/accounts/${m}/entries`, { kind: "debt", amount: "9000", date: "2026-09-01", note: "Hizmet", similarOk: true }));
  const sell = async (amount, date, extra = {}) => {
    side.server.clock.set(`${date}T10:00:00+03:00`);
    await must(`POS ${amount}`, api.post(`/api/workspace/accounts/${m}/entries`, { kind: "in", amount, date, note: "POS", method: "card", posId: pos.id, posInstallments: 1, similarOk: true, ...extra }));
    return side.store.get("SELECT id, event_id AS eventId FROM pos_sales WHERE kind = 'sale' AND date = ? ORDER BY rowid DESC LIMIT 1", date);
  };
  return { side, api, pos, m, sell };
}
const stopOf = async api => {
  const preview = await previewOf(api, {});
  assert.equal(preview.state, "done");
  return preview.result.onDenetim.durdurur.find(row => row.kod === "pos-bekleyen-kismi") || null;
};
const honest = item => {
  const text = JSON.stringify([item.neOldu, item.neden, item.neYapmali]);
  assert.doesNotMatch(text, /bekletin/, "'devri bekletin' yazılmaz (beklemek bekleyen kümeyi değiştirmez)");
  assert.doesNotMatch(text, /kismi-iade|kayit-tahsilati|stok-satisi|banka-fisi|kaynaksiz|onarim\b|pos-bekleyen|undefined|NaN/);
  assert.equal(item.baslik, "Bankaya Geçmemiş POS Tahsilatı Yeni Yıla Taşınamıyor");
  assert.equal(item.nereye.ekran, "Banka › POS");
  assert.equal(item.neYapmali.at(-1), "Sonra Ön İzleme'yi yeniden başlatın ve devri yeniden onaylayın.");
};

describe("KTA-POS — durdurmaya devam eden uç durumlar: ileti DÜRÜST (ne oldu / neden / ne yapmalı / nereye; 'bekletin' yok)", () => {
  const sides = [];
  after(async () => {
    for (const side of sides) await side.server.close().catch(() => {});
  });

  it("kısmi kayda ≤K iade (kismi-iade): durdurur; valör K'den sonra → 'beklemek gidermez' + destek cümlesi", async () => {
    const w = await tekPos();
    sides.push(w.side);
    w.side.server.clock.set("2026-10-15T10:00:00+03:00");
    await must("taksitli", w.api.post(`/api/workspace/accounts/${w.m}/entries`, { kind: "in", amount: "1200", date: "2026-10-15", note: "POS", method: "card", posId: w.pos.id, posInstallments: 3, similarOk: true }));
    const sale = w.side.store.get("SELECT id FROM pos_sales WHERE kind = 'sale'");
    for (const day of ["2026-11-20", "2026-12-20"]) {
      w.side.server.clock.set(`${day}T23:00:00+03:00`);
      await must(`aktarım ${day}`, w.api.post(`${BANK}/settle`, {}));
    }
    w.side.server.clock.set("2026-12-28T10:00:00+03:00");
    await must("iade", w.api.post(`/api/workspace/accounts/${w.m}/entries`, { kind: "out", amount: "100", date: "2026-12-28", note: "POS İade", method: "card", posId: w.pos.id, posRefundOf: sale.id, similarOk: true }));
    w.side.server.clock.set(NOW.time);
    const item = await stopOf(w.api);
    assert.ok(item, "durdurur");
    honest(item);
    assert.match(item.neOldu, /15\.10\.2026 tarihli 1\.200,00 TL tahsilat taksitli, taksitlerinin bir kısmı son işlem tarihinde ya da öncesinde bankaya geçmiş ve tahsilata POS iadesi yapılmış; bu tür yeni yıla bu sürümde taşınamıyor \(valör 15\.01\.2027\)/);
    assert.ok(item.neYapmali.includes("Valörü son işlem tarihinden sonra olan tahsilat son işlem tarihinde bekleyen sayılır; bankaya geçmesini ya da devri beklemek bu nedeni gidermez."), JSON.stringify(item.neYapmali));
    assert.ok(item.neYapmali.some(step => /^İadesi yapılmış taksitli tahsilattan alınmış POS tahsilatını program bu sürümde yeni yıla taşıyamıyor ve bunu ekrandan giderecek bir yol yok; destek ekibine başvurun\.$/.test(step)), JSON.stringify(item.neYapmali));
  });

  it("Onarım Bekliyor kaydı (onarim): durdurur; onarım adımı Banka › POS'ta", async () => {
    const w = await tekPos();
    sides.push(w.side);
    const sale = await w.sell("200", "2026-12-30");
    rawRun(w.side.server.app.db, "UPDATE pos_sales SET status = 'repair' WHERE id = ?", sale.id);
    w.side.server.clock.set(NOW.time);
    const item = await stopOf(w.api);
    assert.ok(item, "durdurur");
    honest(item);
    assert.match(item.neOldu, /30\.12\.2026 tarihli 200,00 TL tahsilat Onarım Bekliyor durumunda \(valör 04\.01\.2027\)/);
    assert.ok(item.neYapmali.some(step => step.startsWith("Onarım Bekliyor kaydı için: Banka › POS'ta kaydın onarımını tamamlayın")));
  });

  it("asıl işlemi bulunamayan kayıt (kaynaksiz): durdurur; destek cümlesi nedenini söyler", async () => {
    const w = await tekPos();
    sides.push(w.side);
    const sale = await w.sell("300", "2026-12-30");
    rawRun(w.side.server.app.db, "DELETE FROM account_entries WHERE event_id = ?", sale.eventId);
    w.side.server.clock.set(NOW.time);
    const item = await stopOf(w.api);
    assert.ok(item, "durdurur");
    honest(item);
    assert.match(item.neOldu, /30\.12\.2026 tarihli 300,00 TL tahsilat asıl işlemi \(cari tahsilatı, fatura, taksit kartı tahsilatı ya da stok satışı\) bulunamıyor/);
    assert.ok(item.neYapmali.some(step => /^Asıl işlemi bulunamayan kayıttan alınmış POS tahsilatını program bu sürümde yeni yıla taşıyamıyor ve bunu ekrandan giderecek bir yol yok; destek ekibine başvurun\.$/.test(step)), JSON.stringify(item.neYapmali));
  });

  it("Banka Fişi'nden POS satırı (banka-fisi): durdurur; ters kayıt + yeniden giriş adımı, 'beklemek gidermez'", async () => {
    const w = await tekPos();
    sides.push(w.side);
    const sale = await w.sell("400", "2026-12-30");
    // Banka Fişi satırı kaydın olayında (para dışı rol — bakiye değişmez). Veri tabanına doğrudan (eski veri durumu).
    rawRun(w.side.server.app.db, "INSERT INTO bank_lines (id, event_id, seq, role, gl, sub, ref, side, try_minor, memo) VALUES ('ktapos-bl', ?, 99, 'memo', '770', '', '', 'D', 1, 'deneme')", sale.eventId);
    w.side.server.clock.set(NOW.time);
    const item = await stopOf(w.api);
    assert.ok(item, "durdurur");
    honest(item);
    assert.match(item.neOldu, /30\.12\.2026 tarihli 400,00 TL tahsilat Banka Fişi'nden yazılmış; bu tür yeni yıla bu sürümde taşınamıyor \(valör 04\.01\.2027\)/);
    assert.ok(item.neYapmali.some(step => step.startsWith("Banka Fişi'nden yazılmış POS tahsilatı için: fişi ters kaydedip")), JSON.stringify(item.neYapmali));
    assert.ok(item.neYapmali.some(step => /beklemek bu nedeni gidermez/.test(step)));
  });

  it("iadesi olan kısmi kayıt, kalan taksitin valörü K'den ÖNCE: 'geçişini işleyin' — işlenince durdurma GERÇEKTEN kalkar (dürüstlük kanıtı)", async () => {
    const w = await tekPos();
    sides.push(w.side);
    // 15.09 üç taksit (aylık): 15.10, 16.11, 15.12 — ilk ikisi bankaya geçer, Aralık taksiti (valör 15.12 ≤ K) işlenmeden bekler; 20.12 iade.
    w.side.server.clock.set("2026-09-15T10:00:00+03:00");
    await must("taksitli", w.api.post(`/api/workspace/accounts/${w.m}/entries`, { kind: "in", amount: "1200", date: "2026-09-15", note: "POS", method: "card", posId: w.pos.id, posInstallments: 3, similarOk: true }));
    const sale = w.side.store.get("SELECT id FROM pos_sales WHERE kind = 'sale'");
    w.side.server.clock.set("2026-11-20T23:00:00+03:00");
    await must("aktarım", w.api.post(`${BANK}/settle`, {}));
    w.side.server.clock.set("2026-12-10T10:00:00+03:00");
    await must("iade", w.api.post(`/api/workspace/accounts/${w.m}/entries`, { kind: "out", amount: "100", date: "2026-12-10", note: "POS İade", method: "card", posId: w.pos.id, posRefundOf: sale.id, similarOk: true }));
    w.side.server.clock.set(NOW.time);
    const pending = w.side.store.all("SELECT value_date AS v FROM pos_items WHERE sale_id = ? AND status = 'pending'", sale.id).map(row => row.v);
    assert.deepEqual(pending, ["2026-12-15"], "ön koşul: kalan taksit valörü K'den önce, işlenmemiş");
    const item = await stopOf(w.api);
    assert.ok(item, "durdurur");
    honest(item);
    assert.match(item.neOldu, /15\.09\.2026 tarihli 1\.200,00 TL tahsilat taksitli, taksitlerinin bir kısmı .* \(valör 15\.12\.2026\)/);
    assert.ok(item.neYapmali[0].startsWith("Valörü son işlem tarihinde ya da öncesinde olan tahsilat için: Banka › POS'ta bankaya geçişini işleyin"), JSON.stringify(item.neYapmali));
    assert.ok(!item.neYapmali.some(step => /beklemek bu nedeni gidermez|destek ekibine/.test(step)), JSON.stringify(item.neYapmali));
    // Söylenen adım: bankaya geçişi işle → geçiş günü valör (15.12 ≤ K) → kayıt bekleyen kümeden çıkar, POS maddesi kalkar.
    const settled = await must("geçişi işle", w.api.post(`${BANK}/settle`, {}));
    assert.equal(settled.failed, 0, JSON.stringify(settled));
    assert.equal(w.side.store.get("SELECT settled_on AS s FROM pos_items WHERE sale_id = ? AND value_date = '2026-12-15'", sale.id).s, "2026-12-15");
    assert.equal(await stopOf(w.api), null, "geçiş işlenince durdurma kalkar");
  });

  it("POS bakiyesi bekleyen kayıtlarla tutmuyor (nedensiz fark): durdurur; Mutabakat adımı", async () => {
    const w = await tekPos();
    sides.push(w.side);
    const sale = await w.sell("500", "2026-12-30");
    // POS'a bağlı, kaydı olmayan para satırı (eski veri): K bakiyesi 487,50 + 50, bekleyen kayıtların neti 487,50.
    rawRun(w.side.server.app.db, "INSERT INTO account_entries (id, account_id, kind, amount, date, note, source, source_id, method, invoice_id, fin_ref, event_id, created_by, created_at) SELECT 'ktapos-fark', account_id, 'in', 50, date, 'eski', '', '', 'card', '', fin_ref, '', created_by, created_at FROM account_entries WHERE event_id = ?", sale.eventId);
    w.side.server.clock.set(NOW.time);
    const item = await stopOf(w.api);
    assert.ok(item, "durdurur");
    honest(item);
    assert.match(item.neOldu, /POS hesabının bakiyesi 537,50 TL, bekleyen tahsilatların neti ise 487,50 TL; aradaki fark bir POS tahsilatına bağlı değil/);
    assert.match(item.neden, /POS hesabındaki bakiyesi bekleyen kayıtlarla tutmadığı/);
    assert.ok(item.neYapmali.some(step => step.startsWith("Mutabakat Testi'ni çalıştırın")));
  });
});

// BAŞ MİMAR NETLEŞTİRMESİ (4): bekleyen küme Devri Geri Al'dan sonra yeniden devirde doğru seçilir — fatura peşini ve kısmi kayıt İKİ KEZ taşınmaz, kısmi kaydın ≤K bankaya geçmiş
// taksitleri yeniden devirde de eski yılda kalır. Takaslı devir (canlı dosya yeni yıl olur) → Geri Al (001, yeniden başlatma) → eski yıl dosyası veri özetiyle AYNEN → yeniden takas.
// Devri Yenile KTA-2'nin; burada yalnız POS satırlarının yeniden devirde seçimi. DERS 59: izi Geri Al'da silmeyen ya da yeniden devirde bekleyen kümeyi budanmış veriden seçen kod iz sayısı
// (4 → 8) / kısmi kaydın tutarı (400 → 0 ya da 1.200) / Ocak 108 borcu ile ayrışır.
describe("KTA-POS — fatura peşini + kısmi aktarımlı devir → Devri Geri Al → eski yıl AYNEN → yeniden devir aynı sayılar", () => {
  const sides = [];
  const track = side => (sides.push(side), side);
  after(async () => {
    for (const side of sides.reverse()) await side.server.app.close().catch(() => {});
  });
  it("takas 'done' → Geri Al → veri özeti devir öncesiyle aynı → yeniden takas 'done': iz 4 satır, kısmi kayıtlar taşınan kısımla (400 / 300), taksit tablosu ve Ocak 108 aynı", async () => {
    const first = track(await boot({ now: NOW, env: ENV }));
    const ids = await kur(first);
    const live = first.server.app.config.dbPath;
    const before = dataDigest(live);
    const { job } = await takas(first.api, { company: ROOT });
    assert.equal(job.state, "done", JSON.stringify(job.nedenler || []).slice(0, 600));
    const side = track(await restart(first, { now: NOW }));
    const snapshot = async s => {
      const jan = await must("Ocak mizanı", s.api.get(`/api/workspace/ledger?${JAN}`));
      const row = jan.trial.accounts.find(item => item.code === "108");
      return {
        iz: Number(s.server.app.store.get("SELECT COUNT(*) AS n FROM account_entries WHERE devir_role = 'pos'").n),
        kismi: s.server.app.store.all("SELECT id, gross_minor AS brut, commission_minor AS komisyon FROM pos_sales WHERE id IN (?, ?) ORDER BY id", ids.kismiBanka, ids.kismiKurulus).map(r => ({ ...r })),
        taksit: { banka: pendingItems(s.server.app.store, ids.kismiBanka), kurulus: pendingItems(s.server.app.store, ids.kismiKurulus) },
        ocak108: [minor(row?.debit), minor(row?.balance)],
        mutabakat: (await must("Mutabakat", s.api.get("/api/workspace/ledger/integrity"))).checks.filter(check => check.ok === false).map(check => check.code),
      };
    };
    const once = await snapshot(side);
    assert.equal(once.iz, 4);
    assert.deepEqual(once.kismi.map(row => row.brut).sort((a, b) => a - b), [30000, 40000]);
    assert.deepEqual(once.mutabakat, []);
    const info = await must("ön bilgi", onBilgi(side.api, ROOT));
    assert.deepEqual(info.nedenler, [], JSON.stringify(info.nedenler).slice(0, 600));
    const started = await startGeriAl(side.api, { kayitSayisi: info.sonrakiKayit?.toplam ?? 0 });
    assert.equal(started.status, 200, JSON.stringify(started.data).slice(0, 600));
    const undo = await waitUndo(side.api, started.data.id);
    assert.equal(undo.state, "done", JSON.stringify(undo.nedenler || []).slice(0, 600));
    const next = track(await restart(side, { now: NOW }));
    assert.equal(dataDigest(live), before, "eski yıl dosyası devir öncesiyle AYNEN (veri özeti)");
    assert.equal(Number(next.server.app.store.get("SELECT COUNT(*) AS n FROM account_entries WHERE devir_role = 'pos'").n), 0);
    assert.deepEqual(next.server.app.store.all("SELECT gross_minor AS g FROM pos_sales WHERE id IN (?, ?) ORDER BY gross_minor", ids.kismiBanka, ids.kismiKurulus).map(row => row.g), [90000, 120000], "eski yılda kayıtlar bütün tutarıyla");
    const { job: again } = await takas(next.api, { company: ROOT });
    assert.equal(again.state, "done", JSON.stringify(again.nedenler || []).slice(0, 600));
    const third = track(await restart(next, { now: NOW }));
    assert.deepEqual(await snapshot(third), once, "yeniden devir ilk devirle aynı");
  });
});
