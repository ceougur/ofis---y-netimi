// 2.5.2 KTA-POS2 — KAYIT (DOSYA) TAHSİLATI VE STOK SATIŞI POS'U YENİ YILA TAŞINIR (S-KTAPOS-2 = A — kullanıcı 10.12.2026 11:10 UTC); KISMİ KAYDIN İADE TAVANI KAYDIN BÜTÜNÜ
// (S-KTAPOS-1 = B, aynı ileti); KENDİ ≤K İADESİ OLAN KISMİ KAYIT TAŞINIR ((2b)). Görev metni docs/devir/2.5.2-DEVAM/ktapos2-istem.txt; tasarım docs/devir/2.5.2-DEVAM/ktapos2-tasarim.md.
// Kural S-D4A11-2 = A: yeni yıl açılışı POS alt hesabı B BRÜT / A 519 + ≤K satış günü komisyonunun ters satırı; ≤K iz satırı (devir_run + devir_role 'pos'; göç 67) okuyucularda 0;
// devirli = devirsiz. Veri programın KENDİ API'sinden (ders 17) — bu sürümün API'si ve v2.4.4 → v2.5.1 GERÇEK kodu (test/fixtures/ktapos2-v251/uret.mjs.txt); devirli dosya devirsiz
// dosyanın kopyasından programın kendi devriyle (devirliKur), iki devir seçeneğinde. Saat sahte (NOW 05.01.2027; Ocak aktarımı 20.01.2027 — ders 13). Sayılar yanıttan / veri tabanından.
// DERS 59 — hangi yanlış kod bu testi geçerdi?
// (a) Taban (kayıt tahsilatı / stok satışı / ≤K iadeli kısmi kayıt durdurur): devirliKur kuru koşuda 409 'on-denetim' → describe kırmızı (raporda neden cümlesi).
// (b) İzi rol sütunsuz bırakan (devir_role '') kod: stok izi miktarı stok okuyucularında sayılır → Toner devirlide 5 + 5 (açılış + iz) ≠ devirsiz; kayıt izi Ocak Kayıt Tahsilatları'nda
//     görünmez (≤K) ama Mutabakat 'yeni yılda K öncesi satır' kırmızı.
// (c) Kayıt kısmi tahsilatının BÜTÜNÜNÜ (1.800) taşıyan kod: Ocak 108 borcu 1.800 + … — burada yalnız bekleyen 900; Toner kısmisinin bütünü (600) taşınsa 200.
// (d) Komisyonu bütün taksitlerden alan kod: ters satır 90 (yalnız bekleyen üç taksitin 45'i değil) → Ocak 653 / 108 farkı.
// (e) İade tavanında 'taşınan kısım' (400) okuması: yeni yıl 600 iadesi devirlide 409 (devirsizde 200) — ayrışır; 'yalnız yeni yıl iadeleri' okuması (taşınan 400 iade + 600 = 1.000 ≤ 1.200):
//     ikinci 200 iade devirlide 200 (devirsizde 409, ileti 'önceki iadeler 1.100,00 TL') — ayrışır; 'bütün iadeler' (500 + 600) ikisinde de 409.
// (f) ≤K iadeli kısmi kaydı yine durduran kod: (2b) dünyasında devirliKur 409.
import assert from "node:assert/strict";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { gunzipSync } from "node:zlib";
import { after, before, describe, it } from "node:test";
import { boot, must } from "./banka-210-ortak.mjs";
import { devirliKur } from "./fixtures/devir-d4a-yeni-yil.mjs";
import { previewOf } from "./fixtures/devir-d4b1-ortak.mjs";
import { onBilgi, startGeriAl, waitUndo } from "./fixtures/devir-d4c1-ortak.mjs";
import { ROOT, dataDigest, restart, takas } from "./fixtures/devir-d4b2-ortak.mjs";
import { yenileBaslat } from "./fixtures/d4c2-yenile-ortak.mjs";
import { bitir001, oturumOf } from "./fixtures/d4c3-ortak.mjs";

const K = "2026-12-31";
const NOW = { time: "2027-01-05T10:00:00+03:00", fixed: true };
const SETTLE_AT = "2027-01-20T10:00:00+03:00";
const ENV = { HUKUK_LICENSE_URL: "http://127.0.0.1:9" };
const OPTIONS = ["borc-alacak", "sadece-bakiye"];
const BANK = "/api/workspace/bank";
const JAN = "from=2027-01-01&to=2027-01-31";
const YEAR = "from=2027-01-01&to=2027-12-31";
const minor = value => Math.round(Number(value || 0) * 100);
const DOKUM = process.env.KTAPOS2_DOKUM === "1";

/**
 * Dünya: banka POS'u "Ziraat POS" (komisyon satış gününde; %2,5 tek / %3,5 üç / %5 altı taksit) + ödeme kuruluşu "Kuruluş POS" (KDV hariç, komisyon aktarımda).
 * Kayıt: DOSYA-K1 15.09.2026 dosya ücreti 1.800 TL 6 taksit (Ziraat) — 20.10 / 20.11 / 20.12 aktarımlarıyla üç taksit ≤K bankaya geçti, kalan üç taksitin valörü 2027'de (KISMİ);
 *   DOSYA-K2 30.12 kayıt tahsilatı 500 TL tek çekim (Kuruluş; valör 04.01.2027).
 * Stok: Toner (01.10 açılış 10 × 100) — 15.10 3 × 200 = 600 TL 3 taksit (Ziraat; iki taksit ≤K geçti — KISMİ) ve 30.12 2 × 150 = 300 TL tek çekim (Ziraat; valör Ocak);
 *   Kağıt (01.10 açılış 20 × 50) — 30.12 4 × 80 = 320 TL tek çekim (Kuruluş).
 */
export async function kur(side) {
  const { api } = side;
  const clock = side.server.clock;
  const store = () => side.server.app.store;
  await api.post(`${BANK}/setup/dismiss`, {});
  clock.set("2026-09-01T10:00:00+03:00");
  const z = (await must("Ziraat", api.post(`${BANK}/accounts`, { bankName: "Ziraat Bankası", name: "Ziraat Vadesiz", kind: "demand", currency: "TRY", usePos: true, opening: { date: "2026-01-01", amount: "0", confirmed: true } }))).id;
  const g = (await must("Garanti", api.post(`${BANK}/accounts`, { bankName: "Garanti BBVA", name: "Garanti Vadesiz", kind: "demand", currency: "TRY", usePos: true, opening: { date: "2026-01-01", amount: "0", confirmed: true } }))).id;
  const provider = (await must("sağlayıcı", api.post("/api/workspace/accounts", { name: "Ödeme Kuruluşu A.Ş.", type: "supplier" }))).id;
  const posBody = (name, bankAccountId, extra = {}) => ({ name, bankAccountId, kind: "physical", providerKind: "bank", tax: "bsmv_incl", valorRule: "business", valorDays: 2, installmentPayout: "monthly", provisionDays: 0, refundCommission: "proportional", validFrom: "2026-01-01", rates: [{ installments: 1, rate: "2,5" }, { installments: 3, rate: "3,5" }, { installments: 6, rate: "5" }], ...extra });
  await must("banka POS", api.post(`${BANK}/pos`, posBody("Ziraat POS", z)));
  await must("ödeme kuruluşu", api.post(`${BANK}/pos`, posBody("Kuruluş POS", g, { providerKind: "payment_institution", tax: "vat_excl", providerAccountId: provider })));
  const posOf = name => ({ ...store().get("SELECT id, gl_sub AS sub FROM pos_terminals WHERE name = ?", name) });
  const bank = posOf("Ziraat POS");
  const inst = posOf("Kuruluş POS");
  clock.set("2026-09-15T10:00:00+03:00");
  await must("kayıt 6 taksit", api.post("/api/workspace/cases/DOSYA-K1/payments", { amount: "1800", date: "2026-09-15", method: "card", posId: bank.id, posInstallments: 6, note: "Dosya ücreti", caseTitle: "Dosya Bir" }));
  clock.set("2026-10-01T10:00:00+03:00");
  const item = async (name, price) => {
    const res = await must(`ürün ${name}`, api.post("/api/workspace/stock", { name, unit: "Adet", minQty: "", unitPrice: price, openingQty: name === "Toner" ? "10" : "20", openingCash: false, openingDate: "2026-10-01" }));
    return res.id || res.item?.id;
  };
  const toner = await item("Toner", "100");
  const kagit = await item("Kağıt", "50");
  const sell = (id, qty, unitPrice, pos, posInstallments, date) => must(`stok satış ${qty} × ${unitPrice}`, api.post(`/api/workspace/stock/${id}/moves`, { kind: "out", qty, unitPrice, pay: "cash", method: "card", posId: pos.id, posInstallments, date, note: "POS satış" }));
  clock.set("2026-10-15T10:00:00+03:00");
  await sell(toner, "3", "200", bank, 3, "2026-10-15");
  for (const day of ["2026-10-20", "2026-11-20", "2026-12-20"]) {
    clock.set(`${day}T23:00:00+03:00`);
    await must(`aktarım ${day}`, api.post(`${BANK}/settle`, {}));
  }
  clock.set("2026-12-30T10:00:00+03:00");
  await must("kayıt Kuruluş", api.post("/api/workspace/cases/DOSYA-K2/payments", { amount: "500", date: "2026-12-30", method: "card", posId: inst.id, posInstallments: 1, note: "Dosya ücreti", caseTitle: "Dosya İki" }));
  await sell(toner, "2", "150", bank, 1, "2026-12-30");
  await sell(kagit, "4", "80", inst, 1, "2026-12-30");
  clock.set(NOW.time);
  await must("açılış aktarımı", api.post(`${BANK}/settle`, {}));
  return ids(side.server.app.store, { bank, inst, toner, kagit });
}

/** Kimlikler veri tabanından (v2.5.1 dosyasında da aynı sorgu). */
function ids(store, base = {}) {
  const posOf = name => ({ ...store.get("SELECT id, gl_sub AS sub FROM pos_terminals WHERE name = ?", name) });
  const itemOf = name => store.get("SELECT id FROM stock_items WHERE name = ?", name)?.id;
  const saleOf = (pos, gross) => store.get("SELECT id FROM pos_sales WHERE pos_id = ? AND gross_minor = ? AND kind = 'sale'", pos.id, gross)?.id;
  const bank = base.bank || posOf("Ziraat POS");
  const inst = base.inst || posOf("Kuruluş POS");
  return { bank, inst, toner: base.toner || itemOf("Toner"), kagit: base.kagit || itemOf("Kağıt"), kayitKismi: saleOf(bank, 180000), tonerKismi: saleOf(bank, 60000) };
}

/** Yeni yıl okumaları — devirli ve devirsiz dosyada AYNI istekler. */
async function okuma(side, k) {
  const { api } = side;
  const jan = await must("Ocak mizanı", api.get(`/api/workspace/ledger?${JAN}`));
  const ocak = Object.fromEntries(jan.trial.accounts.map(row => [row.code, { borc: minor(row.debit), alacak: minor(row.credit), bakiye: minor(row.balance) }]));
  const sub = await must("Alt Hesap Mizanı", api.get(`${BANK}/sub-trial`));
  const pos = await must("POS", api.get(`${BANK}/pos`));
  const stok = await must("Stok Listesi", api.get("/api/workspace/stock"));
  const kart = {};
  for (const [key, id] of Object.entries({ toner: k.toner, kagit: k.kagit })) {
    const data = await must(`stok kartı ${key}`, api.get(`/api/workspace/stock/${id}`));
    const moves = data.moves || data.item?.moves || [];
    kart[key] = { miktar: Number(data.item?.qty ?? data.qty), hareket: moves.filter(row => row.date > K).map(row => [row.date, row.kind, Number(row.qty), Number(row.amount)].join(" | ")) };
  }
  const rapor = async (id, query = "") => {
    const data = await must(`Rapor ${id}`, api.get(`/api/workspace/report-center/${id}${query ? `?${query}` : ""}`));
    return { satir: (data.rows || []).map(row => row.map(String).join(" | ")), ozet: (data.summary || []).map(row => row.map(String).join(" = ")) };
  };
  const posHareket = await must("Banka POS Hareketleri", api.get(`/api/workspace/report-center/banka-pos-hareketleri?${JAN}`));
  const degerleme = await must("Stok Değerleme", api.get("/api/workspace/financial-statements/stock-valuation?date=2027-01-31"));
  return {
    // Stok Değerleme: devirli yılda devrin 01.01 açılış stoku "Açılış" sütununda, devirsizde geçen yılın sonu "Dönem Başı Stok"ta görünür (genel devir
    // gösterimi, POS'tan bağımsız — rapor 'SONRAKİ DEVİR TURUNA'). Karşılaştırılan: DBS + açılış toplamı, alış / iade, dönem sonu stok, SMM payı ve ürün başına
    // miktar / değer / birim maliyet / dayanak — iz satırı stoka sızarsa ya da iki kez sayılırsa bunların hepsi değişir.
    stokDegerleme: JSON.stringify({
      donemBasiArtiAcilis: degerleme.totals.dbsMinor + degerleme.totals.openingMinor,
      alis: degerleme.totals.purchaseMinor, iade: degerleme.totals.returnMinor, dss: degerleme.totals.dssMinor, smm: degerleme.totals.smmStockMinor,
      negative: degerleme.negative, clipped: degerleme.clipped, warnings: degerleme.warnings,
      urunler: (degerleme.products || []).map(p => [p.name, p.qty, p.dbsMinor + p.openingMinor, p.valueMinor, p.unitCost, p.basis]).sort((x, y) => String(x[0]).localeCompare(String(y[0]))),
    }),
    ocak,
    altHesap: Object.fromEntries(sub.rows.filter(row => /^10[28]\./.test(row.sub)).map(row => [row.sub, minor(row.balance)])),
    posBekleyenNet: pos.stats?.netMinor,
    stokListe: Object.fromEntries(stok.items.map(row => [row.name, [Number(row.qty), minor(row.value)]])),
    stokToplam: minor(stok.totals?.value),
    kart,
    stokDurumu: await rapor("stok-durumu"),
    stokHareketleri: await rapor("stok-hareketleri", JAN),
    stokOzet: await rapor("stok-ozet", JAN),
    stokKategori: await rapor("stok-kategori"),
    kayitTahsilatlari: await rapor("kayit-tahsilatlari", YEAR),
    posHareketOcak: (posHareket.rows || []).filter(row => String(row[0]) !== "01.01.2027").map(row => row.map(String).join(" | ")),
  };
}

const pendingItems = (store, saleId) => store.all("SELECT seq, gross_minor AS brut, commission_minor AS komisyon, tax_minor AS vergi, planned_net_minor AS net, value_date AS valor FROM pos_items WHERE sale_id = ? AND NOT (status = 'settled' AND settled_on <> '' AND settled_on <= ?) ORDER BY seq", saleId, K).map(row => ({ ...row }));

/**
 * BM-K4A-2 (kullanıcı 03.12 / 04.12.2026: "2.5.1 son sürüm") + görev metni: kayıt tahsilatı v2.4.4'ün GERÇEK koduyla (kayıt kartından tahsilat 2.4.4'te ekrandan kalktı — eski veride
 * vardır), sonra AYNI dosya v2.5.1'in GERÇEK koduyla açılıp stok satışları girildi (test/fixtures/ktapos2-v251/uret.mjs.txt). Bu sürümün koduyla açılır (göç zinciri koşar).
 */
async function v251() {
  const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), "fixtures", "ktapos2-v251");
  const facts = JSON.parse(readFileSync(path.join(dir, "v251.json"), "utf8"));
  assert.deepEqual(facts.kod, ["v2.4.4", "v2.5.1"]);
  assert.equal(facts.mutabakat, true);
  const root = mkdtempSync(path.join(tmpdir(), "ktapos2-v251-"));
  const dataDir = path.join(root, "data");
  mkdirSync(dataDir, { recursive: true });
  writeFileSync(path.join(dataDir, "destekofis.sqlite"), gunzipSync(readFileSync(path.join(dir, "destekofis.sqlite.gz"))));
  copyFileSync(path.join(dir, "sirketler.json"), path.join(dataDir, "sirketler.json"));
  const side = await boot({ dataDir, backupDir: path.join(root, "backups"), now: NOW, env: ENV });
  assert.ok(facts.surum < Number(side.store.get("PRAGMA user_version").user_version), "göç zinciri");
  return { side, ids: ids(side.store), root };
}
const KAYNAKLAR = {
  "veri bu sürümün API'sinden": async () => {
    const side = await boot({ now: NOW, env: ENV });
    return { side, ids: await kur(side), root: "" };
  },
  "veri v2.4.4 → v2.5.1'in GERÇEK kodundan": v251,
};

for (const [kaynak, kurulum] of Object.entries(KAYNAKLAR)) describe(`KTA-POS2 — kayıt tahsilatı ve stok satışı POS'u: devir durmaz, yeni yıl devirli = devirsiz (iki seçenek, banka POS'u + ödeme kuruluşu) · ${kaynak}`, () => {
  let devirsiz;
  let k;
  const devirli = {};
  const roots = [];
  const okunan = {};
  let onIzleme;
  before(async () => {
    const kurulan = await kurulum();
    devirsiz = kurulan.side;
    k = kurulan.ids;
    if (kurulan.root) roots.push(kurulan.root);
    onIzleme = await previewOf(devirsiz.api, {});
    for (const option of OPTIONS) {
      devirli[option] = await devirliKur({ server: devirsiz.server, api: devirsiz.api }, { K, option, now: NOW });
      roots.push(devirli[option].root);
    }
    okunan.devirsizTaksit = { kayit: pendingItems(devirsiz.store, k.kayitKismi), toner: pendingItems(devirsiz.store, k.tonerKismi) };
    for (const option of OPTIONS) okunan[option] = { taksit: { kayit: pendingItems(devirli[option].store, k.kayitKismi), toner: pendingItems(devirli[option].store, k.tonerKismi) } };
    devirsiz.server.clock.set(SETTLE_AT);
    await must("devirsiz Ocak aktarımı", devirsiz.api.post(`${BANK}/settle`, {}));
    okunan.devirsiz = await okuma(devirsiz, k);
    for (const option of OPTIONS) {
      devirli[option].server.clock.set(SETTLE_AT);
      await must(`devirli Ocak aktarımı ${option}`, devirli[option].api.post(`${BANK}/settle`, {}));
      okunan[option].okuma = await okuma(devirli[option], k);
    }
    if (DOKUM) console.log(JSON.stringify({ kaynak, onIzleme: onIzleme.state, okunan }, null, 1));
  });
  after(async () => {
    for (const side of Object.values(devirli)) await side?.server.close().catch(() => {});
    await devirsiz?.server.close().catch(() => {});
    for (const root of roots) rmSync(root, { recursive: true, force: true });
  });

  it("ön koşul (veri tabanı): K'de bekleyen kayıt tahsilatı (1.800 kısmi + 500) ve stok satışı (600 kısmi + 300 + 320); ön izleme durmadan biter", () => {
    const pending = devirsiz.store.all("SELECT s.pos_id AS pos, s.gross_minor AS gross, (SELECT COUNT(*) FROM pos_items i WHERE i.sale_id = s.id AND i.status = 'settled' AND i.settled_on <= ?1) AS gecmis FROM pos_sales s WHERE s.date <= ?1 AND EXISTS (SELECT 1 FROM pos_items i WHERE i.sale_id = s.id AND (i.status = 'pending' OR i.settled_on > ?1)) ORDER BY s.date, s.gross_minor", K);
    assert.deepEqual(pending.map(row => [row.pos === k.bank.id ? "banka" : "kurulus", row.gross, row.gecmis]), [["banka", 180000, 3], ["banka", 60000, 2], ["banka", 30000, 0], ["kurulus", 32000, 0], ["kurulus", 50000, 0]]);
    assert.deepEqual(devirsiz.store.all("SELECT case_key AS k, amount AS a FROM payments ORDER BY date").map(row => [row.k, Number(row.a)]), [["DOSYA-K1", 1800], ["DOSYA-K2", 500]]);
    assert.equal(devirsiz.store.get("SELECT COUNT(*) AS n FROM stock_moves WHERE kind = 'out' AND method = 'card'").n, 3);
    assert.equal(onIzleme.state, "done", JSON.stringify(onIzleme.result?.durdurma || onIzleme.error || ""));
  });

  // Devir Raporu'nun "Bekleyen POS" bölümü yeni türleri de sayar (kaynağa bakmaz). DERS 59: kısmilerin BÜTÜNÜNÜ yazan kod Ziraat brütünü 1.400 yerine 2.700, komisyonu bütün taksitlerden
  // alan kod 59,50 yerine 90 + 21 + 7,50 yazar; ödeme kuruluşunda komisyon 0.
  it("Devir Raporu: 'Bekleyen POS' — Ziraat 1.400 (kayıt 900 + Toner 200 + 300; komisyon 45 + 7 + 7,50), Kuruluş 820 (kayıt 500 + Kağıt 320), alt TOPLAM", () => {
    const section = onIzleme.result.rapor.rows.filter(row => row[0] === "Bekleyen POS").map(row => row.slice(1).join(" | "));
    assert.deepEqual(section, [
      "Kuruluş POS | Brüt — Bankaya Geçmemiş, Yeni Yıla Taşınan Tahsilat (2 Tahsilat · Valör 04.01.2027) | 820,00 TL | 820,00 TL | 0,00 TL",
      "Kuruluş POS | Komisyon — Kesim Gününe Kadar Yazılan (Yeni Yılda Ters Satırla Açılır) | 0,00 TL | 0,00 TL | 0,00 TL",
      "Kuruluş POS | Net — Bankaya Geçecek | 820,00 TL | 820,00 TL | 0,00 TL",
      "Ziraat POS | Brüt — Bankaya Geçmemiş, Yeni Yıla Taşınan Tahsilat (3 Tahsilat · Valör 04.01.2027–15.03.2027) | 1.400,00 TL | 1.400,00 TL | 0,00 TL",
      "Ziraat POS | Komisyon — Kesim Gününe Kadar Yazılan (Yeni Yılda Ters Satırla Açılır) | 59,50 TL | 59,50 TL | 0,00 TL",
      "Ziraat POS | Net — Bankaya Geçecek | 1.340,50 TL | 1.340,50 TL | 0,00 TL",
      "TOPLAM | Bekleyen POS Brüt | 2.220,00 TL | 2.220,00 TL | 0,00 TL",
      "TOPLAM | Bekleyen POS Komisyon | 59,50 TL | 59,50 TL | 0,00 TL",
      "TOPLAM | Bekleyen POS Net | 2.160,50 TL | 2.160,50 TL | 0,00 TL",
    ]);
  });

  for (const option of OPTIONS) {
    it(`${option}: devir 'done', yeni yıl Mutabakat yeşil (Ocak aktarımından sonra)`, async () => {
      const side = devirli[option];
      assert.ok(side.run, "devir çalışma kimliği");
      const mut = await must("Mutabakat", side.api.get("/api/workspace/ledger/integrity"));
      assert.deepEqual(mut.checks.filter(check => check.ok === false).map(check => [check.code, check.sample]), []);
    });

    it(`${option}: iz satırları — kayıt tahsilatı (payments) ve stok satışı (stock_moves) devir_role 'pos', kısmilerde yalnız bekleyen tutar (DERS 59 b / c)`, () => {
      const side = devirli[option];
      const pay = side.store.all("SELECT case_key AS kayit, amount, date, devir_role AS role FROM payments WHERE devir_run = ? AND date <= ? ORDER BY date, amount", side.run, K).map(row => [row.kayit, Number(row.amount), row.date, row.role]);
      assert.deepEqual(pay, [["DOSYA-K1", 900, "2026-09-15", "pos"], ["DOSYA-K2", 500, "2026-12-30", "pos"]]);
      const moves = side.store.all("SELECT m.item_id AS urun, m.kind, m.qty, m.amount, m.date, m.devir_role AS role FROM stock_moves m WHERE m.devir_run = ? AND m.date <= ? ORDER BY m.date, m.amount", side.run, K).map(row => [row.urun === k.toner ? "Toner" : "Kağıt", row.kind, Number(row.qty), Number(row.amount), row.date, row.role]);
      assert.deepEqual(moves, [["Toner", "out", 3, 200, "2026-10-15", "pos"], ["Toner", "out", 2, 300, "2026-12-30", "pos"], ["Kağıt", "out", 4, 320, "2026-12-30", "pos"]]);
      // Stok açılışı (01.01; rol '') miktarı izden bağımsız: Toner 10 − 3 − 2 = 5, Kağıt 20 − 4 = 16.
      const opening = side.store.all("SELECT item_id AS urun, qty, amount FROM stock_moves WHERE devir_run = ? AND devir_role = '' AND is_opening = 1 ORDER BY qty", side.run).map(row => [row.urun === k.toner ? "Toner" : "Kağıt", Number(row.qty)]);
      assert.deepEqual(opening, [["Toner", 5], ["Kağıt", 16]]);
    });

    it(`${option}: kısmi kayıtların bekleyen taksit tablosu devirsizle AYNI (kayıt 6 taksitin son üçü; Toner 3 taksitin sonuncusu)`, () => {
      assert.deepEqual(okunan[option].taksit, okunan.devirsizTaksit);
      assert.deepEqual(okunan.devirsizTaksit.kayit.map(row => [row.seq, row.brut, row.komisyon]), [[4, 30000, 1500], [5, 30000, 1500], [6, 30000, 1500]]);
      assert.deepEqual(okunan.devirsizTaksit.toner.map(row => [row.seq, row.brut, row.komisyon]), [[3, 20000, 700]]);
    });

    it(`${option}: Ocak 108 borcu bekleyen brüt (900 + 200 + 300 Ziraat, 500 + 320 Kuruluş); 102 / 108 / 336 / 519 / 653 / Alt Hesap / POS bekleyen / Banka POS Hareketleri devirli = devirsiz (DERS 59 c / d)`, () => {
      const a = okunan[option].okuma;
      const b = okunan.devirsiz;
      assert.equal(a.ocak["108"].borc, 90000 + 20000 + 30000 + 50000 + 32000);
      assert.equal(a.ocak["108"].bakiye, b.ocak["108"].bakiye);
      for (const code of ["102", "336"]) assert.equal(a.ocak[code]?.bakiye ?? 0, b.ocak[code]?.bakiye ?? 0, code);
      // 519: stok açılışının karşı hesabı (−2.000; iki dosyada aynı) — POS açılışı (B 108 / A 519) ve ters komisyon satırı 519'u değiştirmez.
      assert.equal(a.ocak["519"]?.bakiye ?? 0, b.ocak["519"]?.bakiye ?? 0, "519");
      assert.deepEqual(a.altHesap, b.altHesap);
      assert.equal(a.posBekleyenNet, b.posBekleyenNet);
      assert.deepEqual(a.posHareketOcak, b.posHareketOcak);
    });

    it(`${option}: yeni yıl 653 hareketi = devirsizin Ocak 653 hareketi (ters komisyon satırı yalnız bekleyen taksitlerin: 45 + 7 + 7,50)`, async () => {
      const whole = await must("defter", devirli[option].api.get("/api/workspace/ledger"));
      const g653 = minor(whole.trial.accounts.find(row => row.code === "653")?.balance);
      const b = okunan.devirsiz.ocak["653"];
      assert.equal(g653, (b?.borc ?? 0) - (b?.alacak ?? 0));
    });

    it(`${option}: stok tarafı — Stok Listesi (miktar / değer), stok kartı Ocak hareketleri, Stok Durumu / Hareketleri / Özet / Kategori raporları devirli = devirsiz (DERS 59 b)`, () => {
      const a = okunan[option].okuma;
      const b = okunan.devirsiz;
      assert.deepEqual(b.stokListe, { Kağıt: [16, 80000], Toner: [5, 50000] });
      assert.deepEqual(a.stokListe, b.stokListe);
      assert.equal(a.stokToplam, b.stokToplam);
      for (const key of ["stokDurumu", "stokKategori", "stokDegerleme"]) assert.deepEqual(a[key], b[key], key);
      if (DOKUM) console.log("DEGERLEME", b.stokDegerleme.slice(0, 1500));
      // Stok kartı / Stok Hareketleri / Stok Özeti: devirli dosyada açılış 01.01'de "Devir Açılışı" girişiyle (devrin genel stok gösterimi — D4a6; bu testin konusu değil). İz (≤K, rol
      // 'pos') HİÇBİRİNDE yok: kartta yalnız açılış, Dönem Sonu miktar / değer devirsizle aynı.
      assert.deepEqual({ toner: a.kart.toner.miktar, kagit: a.kart.kagit.miktar }, { toner: b.kart.toner.miktar, kagit: b.kart.kagit.miktar });
      assert.deepEqual(a.kart.toner.hareket, ["2027-01-01 | in | 5 | 500"]);
      assert.deepEqual(a.kart.kagit.hareket, ["2027-01-01 | in | 16 | 800"]);
      assert.deepEqual(b.kart.toner.hareket, []);
      assert.deepEqual(a.stokHareketleri.satir.map(row => row.split(" | ").slice(2, 5).join(" | ")).sort(), ["Kağıt | Açılış Stoku | 16", "Toner | Açılış Stoku | 5"]);
      assert.ok(a.stokHareketleri.ozet.includes("Açılış Stoku Değeri = 1.300,00 TL"), JSON.stringify(a.stokHareketleri.ozet));
      const sonu = rows => rows.map(row => { const c = row.split(" | "); return [c[1], c[7], c[8], c[9]].join(" | "); });
      assert.deepEqual(sonu(a.stokOzet.satir), sonu(b.stokOzet.satir));
      assert.deepEqual(a.stokOzet.ozet, b.stokOzet.ozet);
    });

    it(`${option}: Kayıt Tahsilatları (2027) devirli = devirsiz; iz kayıt etkinliğinde ve Kayıt Tahsilatları'nda görünmez`, async () => {
      assert.deepEqual(okunan[option].okuma.kayitTahsilatlari, okunan.devirsiz.kayitTahsilatlari);
      // Raporlar › Kullanıcı Raporu'nun Tahsilat toplamı ve kayıt kartlarının tahsilat listesi: devirli dosyada eski yıl budandı, iz (900 + 500) SAYILMAZ (DERS 59 b: sayan kod 1.400).
      const reports = await must("Kullanıcı Raporu", devirli[option].api.get("/api/workspace/reports"));
      assert.equal(Number(reports.totals.payments), 0);
      const state = await must("çalışma alanı", devirli[option].api.get("/api/workspace/state"));
      assert.deepEqual((state.payments || []).filter(row => ["DOSYA-K1", "DOSYA-K2"].includes(row.caseKey)), []);
      // Kayıt Tahsilatları 2026 aralığı devirli dosyada: eski yıl budandı, iz (≤K) görünmez → 0 satır (izi sayan kod 2 satır, 1.400).
      const eski = await must("Kayıt Tahsilatları 2026", devirli[option].api.get("/api/workspace/report-center/kayit-tahsilatlari?from=2026-01-01&to=2026-12-31"));
      assert.deepEqual(eski.rows, []);
      for (const key of ["DOSYA-K1", "DOSYA-K2"]) {
        const activity = await must(`etkinlik ${key}`, devirli[option].api.get(`/api/workspace/cases/${key}/activity`));
        assert.ok(!JSON.stringify(activity).includes("Dosya ücreti"), `${key} etkinliğinde iz görünüyor`);
      }
    });
  }

  // NASIL BOZULUR (tasarım notu): iz satırı yeni yılda düzenlenir / silinirse açılış (108 B / 519 A) dayanaksız kalır. Dönem kilidi (K) izi korur — istek reddedilir, satır yerinde.
  it("iz satırları yeni yılda düzenlenemez / silinemez (dönem kilidi): kayıt tahsilatı izi ve stok satışı izi reddedilir, satırlar yerinde", async () => {
    const side = devirli[OPTIONS[0]];
    const pay = side.store.get("SELECT id FROM payments WHERE devir_role = 'pos' AND case_key = 'DOSYA-K1'");
    const move = side.store.get("SELECT id, item_id AS item FROM stock_moves WHERE devir_role = 'pos' ORDER BY amount DESC LIMIT 1");
    const tries = [
      await side.api.put(`/api/workspace/payments/${pay.id}`, { amount: "1", date: "2026-09-15", method: "cash", note: "deneme" }),
      await side.api.del(`/api/workspace/payments/${pay.id}`),
      await side.api.put(`/api/workspace/stock/${move.item}/moves/${move.id}`, { kind: "out", qty: "1", unitPrice: "150", pay: "cash", method: "cash", date: "2026-12-30", note: "deneme" }),
      await side.api.del(`/api/workspace/stock/${move.item}/moves/${move.id}`),
    ];
    if (DOKUM) console.log("KILIT", JSON.stringify(tries.map(res => [res.status, res.code || "", String(res.error?.message || res.error || "").slice(0, 160)])));
    assert.deepEqual(tries.map(res => [res.status, res.code]), [[409, "devir-closed"], [409, "devir-closed"], [409, "devir-row"], [409, "devir-row"]]);
    assert.equal(side.store.get("SELECT COUNT(*) AS n FROM payments WHERE devir_role = 'pos'").n, 2);
    assert.equal(side.store.get("SELECT COUNT(*) AS n FROM stock_moves WHERE devir_role = 'pos'").n, 3);
    assert.equal(Number(side.store.get("SELECT amount FROM payments WHERE id = ?", pay.id).amount), 900);
  });
});

/** (2b) + S-KTAPOS-1 = B dünyası: 15.10 1.200 TL 3 taksit (Ziraat); 20.11 aktarımı; 05.12 iade 500 (400 son taksitten, 100 ikinciden); 20.12 aktarımı → kısmi kayıt, kendi ≤K iadesiyle. */
async function kurIade(side) {
  const { api } = side;
  const clock = side.server.clock;
  const store = side.server.app.store;
  clock.set("2026-09-01T10:00:00+03:00");
  await api.post(`${BANK}/setup/dismiss`, {});
  const z = (await must("Ziraat", api.post(`${BANK}/accounts`, { bankName: "Ziraat Bankası", name: "Ziraat Vadesiz", kind: "demand", currency: "TRY", usePos: true, opening: { date: "2026-01-01", amount: "0", confirmed: true } }))).id;
  await must("POS", api.post(`${BANK}/pos`, { name: "Ziraat POS", bankAccountId: z, kind: "physical", providerKind: "bank", tax: "bsmv_incl", valorRule: "business", valorDays: 2, installmentPayout: "monthly", provisionDays: 0, refundCommission: "proportional", validFrom: "2026-01-01", rates: [{ installments: 1, rate: "2,5" }, { installments: 3, rate: "3,5" }] }));
  const pos = store.get("SELECT id FROM pos_terminals WHERE name = 'Ziraat POS'");
  const m = (await must("cari", api.post("/api/workspace/accounts", { name: "POS Müşterisi", type: "customer" }))).id;
  await must("borç", api.post(`/api/workspace/accounts/${m}/entries`, { kind: "debt", amount: "9000", date: "2026-09-01", note: "Hizmet", similarOk: true }));
  clock.set("2026-10-15T10:00:00+03:00");
  await must("taksitli", api.post(`/api/workspace/accounts/${m}/entries`, { kind: "in", amount: "1200", date: "2026-10-15", note: "POS", method: "card", posId: pos.id, posInstallments: 3, similarOk: true }));
  const sale = store.get("SELECT id FROM pos_sales WHERE kind = 'sale'").id;
  clock.set("2026-11-20T23:00:00+03:00");
  await must("aktarım 11", api.post(`${BANK}/settle`, {}));
  clock.set("2026-12-05T10:00:00+03:00");
  await must("iade B", api.post(`/api/workspace/accounts/${m}/entries`, { kind: "out", amount: "500", date: "2026-12-05", note: "POS İade", method: "card", posId: pos.id, posRefundOf: sale, similarOk: true }));
  clock.set("2026-12-20T23:00:00+03:00");
  await must("aktarım 12", api.post(`${BANK}/settle`, {}));
  clock.set(NOW.time);
  return { sale, m };
}

describe("KTA-POS2 — kendi ≤K iadesi olan kısmi kayıt taşınır ((2b)); yeni yıl iadesinin tavanı kaydın BÜTÜNÜ (S-KTAPOS-1 = B): devirli = devirsiz (iki seçenek)", () => {
  let devirsiz;
  let x;
  const devirli = {};
  const roots = [];
  before(async () => {
    devirsiz = await boot({ now: NOW, env: ENV });
    x = await kurIade(devirsiz);
    for (const option of OPTIONS) {
      devirli[option] = await devirliKur({ server: devirsiz.server, api: devirsiz.api }, { K, option, now: NOW });
      roots.push(devirli[option].root);
    }
  });
  after(async () => {
    for (const side of Object.values(devirli)) await side?.server.close().catch(() => {});
    await devirsiz?.server.close().catch(() => {});
    for (const root of roots) rmSync(root, { recursive: true, force: true });
  });

  it("ön koşul: K'de kısmi kayıt (iki taksit geçti) + kendi ≤K iadesi (500: son taksitten 400, ikinciden 100)", () => {
    const rows = devirsiz.store.all("SELECT s.kind, (SELECT group_concat(i.seq || ':' || i.gross_minor || ':' || i.status, ' ') FROM pos_items i WHERE i.sale_id = s.id) AS items FROM pos_sales s ORDER BY s.rowid").map(row => [row.kind, row.items]);
    assert.deepEqual(rows, [["sale", "1:40000:settled 2:40000:settled 3:40000:pending"], ["refund", "3:40000:pending 2:10000:settled"]]);
  });

  for (const option of OPTIONS) {
    it(`${option}: devir 'done'; satış ve iade yalnız bekleyen kısımla taşındı (400 / 400); satışın bütünü devir_base'te (1.200, ≤K'de kalan iade 100)`, () => {
      const side = devirli[option];
      assert.ok(side.run);
      const rows = side.store.all("SELECT kind, gross_minor AS g, commission_minor AS c, commission_refund_minor AS cr, net_minor AS n, devir_base AS b FROM pos_sales ORDER BY rowid").map(row => ({ ...row }));
      assert.deepEqual(rows.map(row => [row.kind, row.g, row.c, row.cr, row.n]), [["sale", 40000, 1400, 0, 38600], ["refund", 40000, 0, 1400, 38600]]);
      assert.deepEqual(JSON.parse(rows[0].b), { gross: 120000, commission: 4200, tax: 200, refunded: { gross: 10000, commission: 350, tax: 17 } });
      assert.equal(rows[1].b, "");
    });
  }

  it("yeni yıl iadesi: 600 kabul, sonra 200 ret ('satış 1.200,00 TL, önceki iadeler 1.100,00 TL, bu iade 200,00 TL') — iki dosyada AYNI; iade taksiti, 108 / 102 / 653, POS bekleyen, Mutabakat aynı (DERS 59 e)", async () => {
    const sonuc = {};
    for (const [name, side] of [["devirsiz", devirsiz], ...OPTIONS.map(option => [option, devirli[option]])]) {
      side.server.clock.set("2027-01-25T10:00:00+03:00");
      const r1 = await side.api.post(`${BANK}/pos/sales/${x.sale}/refund`, { amount: "600", date: "2027-01-25", requestId: `ktapos2-iade-600-${name}` });
      const r2 = await side.api.post(`${BANK}/pos/sales/${x.sale}/refund`, { amount: "200", date: "2027-01-25", requestId: `ktapos2-iade-200-${name}` });
      side.server.clock.set("2027-02-20T10:00:00+03:00");
      await must("aktarım", side.api.post(`${BANK}/settle`, {}));
      const whole = await must("defter", side.api.get("/api/workspace/ledger"));
      const yil = await must("2027", side.api.get(`/api/workspace/ledger?${YEAR}`));
      const mut = await must("Mutabakat", side.api.get("/api/workspace/ledger/integrity"));
      const pos = await must("POS", side.api.get(`${BANK}/pos`));
      const r653 = yil.trial.accounts.find(row => row.code === "653");
      sonuc[name] = {
        r1: r1.status,
        r2: [r2.status, r2.data?.code || r2.data?.error?.code || "", String(r2.data?.message || r2.data?.error?.message || r2.data?.error || "")],
        iade: side.store.all("SELECT s.gross_minor AS g, s.commission_refund_minor AS cr, s.tax_minor AS t, s.net_minor AS n, (SELECT group_concat(i.seq || ':' || i.gross_minor || ':' || i.commission_minor || ':' || i.value_date || ':' || i.status, ' ') FROM pos_items i WHERE i.sale_id = s.id) AS items FROM pos_sales s WHERE s.kind = 'refund' AND s.date > ? ORDER BY s.rowid", K).map(row => ({ ...row })),
        b108: minor(whole.trial.accounts.find(row => row.code === "108")?.balance),
        b102: minor(whole.trial.accounts.find(row => row.code === "102")?.balance),
        h653: minor(r653?.debit) - minor(r653?.credit),
        posNet: pos.stats?.netMinor,
        mutabakat: mut.checks.filter(check => check.ok === false).map(check => check.code),
      };
    }
    assert.equal(sonuc.devirsiz.r1, 200);
    assert.deepEqual(sonuc.devirsiz.r2.slice(0, 2), [409, "pos-refund-exceeds"]);
    assert.match(sonuc.devirsiz.r2[2], /satış 1\.200,00 TL, önceki iadeler 1\.100,00 TL, bu iade 200,00 TL/);
    assert.deepEqual(sonuc.devirsiz.iade, [{ g: 60000, cr: 2100, t: 100, n: 57900, items: "0:60000:2100:2027-01-27:settled" }]);
    assert.deepEqual(sonuc.devirsiz.mutabakat, []);
    for (const option of OPTIONS) assert.deepEqual(sonuc[option], sonuc.devirsiz, option);
  });
});

describe("KTA-POS2 — kayıt tahsilatı + stok satışı izli devir → Devri Geri Al → eski yıl AYNEN → yeniden devir aynı iz ve sayılar", () => {
  const sides = [];
  const track = side => (sides.push(side), side);
  after(async () => {
    for (const side of sides.reverse()) await side.server.app.close().catch(() => {});
  });
  it("takas 'done' → Geri Al → veri özeti devir öncesiyle aynı, iz yok, kayıtlar bütün tutarıyla → yeniden takas 'done': iz (2 kayıt + 3 stok satırı), Stok Listesi ve Ocak 108 aynı", async () => {
    const first = track(await boot({ now: NOW, env: ENV }));
    const k = await kur(first);
    const live = first.server.app.config.dbPath;
    const before = dataDigest(live);
    const { job } = await takas(first.api, { company: ROOT });
    assert.equal(job.state, "done", JSON.stringify(job.nedenler || []).slice(0, 600));
    const side = track(await restart(first, { now: NOW }));
    const snapshot = async s => {
      const store = s.server.app.store;
      const jan = await must("Ocak mizanı", s.api.get(`/api/workspace/ledger?${JAN}`));
      const row = jan.trial.accounts.find(item => item.code === "108");
      const stok = await must("Stok Listesi", s.api.get("/api/workspace/stock"));
      return {
        izKayit: store.all("SELECT case_key AS a, amount AS b FROM payments WHERE devir_role = 'pos' ORDER BY a").map(r => `${r.a}:${Number(r.b)}`),
        izStok: store.all("SELECT qty AS a, amount AS b FROM stock_moves WHERE devir_role = 'pos' ORDER BY amount").map(r => `${Number(r.a)}:${Number(r.b)}`),
        kismi: store.all("SELECT gross_minor AS g FROM pos_sales WHERE id IN (?, ?) ORDER BY gross_minor", k.kayitKismi, k.tonerKismi).map(r => r.g),
        stokListe: Object.fromEntries(stok.items.map(item => [item.name, [Number(item.qty), minor(item.value)]])),
        ocak108: [minor(row?.debit), minor(row?.balance)],
        mutabakat: (await must("Mutabakat", s.api.get("/api/workspace/ledger/integrity"))).checks.filter(check => check.ok === false).map(check => check.code),
      };
    };
    const once = await snapshot(side);
    assert.deepEqual(once.izKayit, ["DOSYA-K1:900", "DOSYA-K2:500"]);
    assert.deepEqual(once.izStok, ["3:200", "2:300", "4:320"]);
    assert.deepEqual(once.kismi, [20000, 90000]);
    assert.deepEqual(once.stokListe, { Kağıt: [16, 80000], Toner: [5, 50000] });
    assert.deepEqual(once.mutabakat, []);
    const info = await must("ön bilgi", onBilgi(side.api, ROOT));
    assert.deepEqual(info.nedenler, [], JSON.stringify(info.nedenler).slice(0, 600));
    const started = await startGeriAl(side.api, { kayitSayisi: info.sonrakiKayit?.toplam ?? 0 });
    assert.equal(started.status, 200, JSON.stringify(started.data).slice(0, 600));
    const undo = await waitUndo(side.api, started.data.id);
    assert.equal(undo.state, "done", JSON.stringify(undo.nedenler || []).slice(0, 600));
    const next = track(await restart(side, { now: NOW }));
    assert.equal(dataDigest(live), before, "eski yıl dosyası devir öncesiyle AYNEN (veri özeti)");
    assert.equal(Number(next.server.app.store.get("SELECT COUNT(*) AS n FROM payments WHERE devir_role <> ''").n), 0);
    assert.equal(Number(next.server.app.store.get("SELECT COUNT(*) AS n FROM stock_moves WHERE devir_role <> ''").n), 0);
    assert.deepEqual(next.server.app.store.all("SELECT gross_minor AS g FROM pos_sales WHERE id IN (?, ?) ORDER BY gross_minor", k.kayitKismi, k.tonerKismi).map(row => row.g), [60000, 180000], "eski yılda kayıtlar bütün tutarıyla");
    const { job: again } = await takas(next.api, { company: ROOT });
    assert.equal(again.state, "done", JSON.stringify(again.nedenler || []).slice(0, 600));
    const third = track(await restart(next, { now: NOW }));
    assert.deepEqual(await snapshot(third), once, "yeniden devir ilk devirle aynı");
  });
});

// Devri Yenile (001; D4c TUR 3 yolu: oturum → Bitir → yeniden başlatma). renew.mjs 3b adımı izi yeni çalışmaya yeniden işaretler, 4. adım eski çalışmanın satırlarını siler —
// payments'ın eski izi rolü bilen silmeyle gider (göç 67'den önce payments'ta devir_run yoktu). DERS 59: izi silmeyen kod iz sayısını 2 → 4 (kayıt) yapar, Kullanıcı Raporu /
// Ocak 108 değişmese de iz tablosu ayrışır; izi rolsüz silen kod iz sayısını 0 yapar ve Ocak 108 borcundan 2.220 düşer.
describe("KTA-POS2 — kayıt tahsilatı + stok satışı izli devir → Devri Yenile (düzeltmesiz Bitir) → yeniden başlatma: iz bir kez, yeni çalışmada; sayılar aynı", () => {
  const sides = [];
  const track = side => (sides.push(side), side);
  after(async () => {
    for (const side of sides.reverse()) await side.server.app.close().catch(() => {});
  });
  it("iz 2 kayıt + 3 stok satırı (yeni çalışma kimliğiyle), Stok Listesi, Ocak 108, Kullanıcı Raporu, Mutabakat yenilemeden öncekiyle aynı", async () => {
    const first = track(await boot({ now: NOW, env: ENV }));
    await kur(first);
    const { job } = await takas(first.api, { company: ROOT });
    assert.equal(job.state, "done", JSON.stringify(job.nedenler || []).slice(0, 600));
    const side = track(await restart(first, { now: NOW }));
    const snapshot = async s => {
      const store = s.server.app.store;
      const jan = await must("Ocak mizanı", s.api.get(`/api/workspace/ledger?${JAN}`));
      const row = jan.trial.accounts.find(item => item.code === "108");
      const stok = await must("Stok Listesi", s.api.get("/api/workspace/stock"));
      const reports = await must("Kullanıcı Raporu", s.api.get("/api/workspace/reports"));
      return {
        izKayit: store.all("SELECT case_key AS a, amount AS b, devir_run AS r FROM payments WHERE devir_role = 'pos' ORDER BY a").map(r => `${r.a}:${Number(r.b)}`),
        izStok: store.all("SELECT qty AS a, amount AS b FROM stock_moves WHERE devir_role = 'pos' ORDER BY amount").map(r => `${Number(r.a)}:${Number(r.b)}`),
        izCalisma: [...new Set([...store.all("SELECT devir_run AS r FROM payments WHERE devir_role = 'pos'"), ...store.all("SELECT devir_run AS r FROM stock_moves WHERE devir_role = 'pos'")].map(r => r.r))],
        stokListe: Object.fromEntries(stok.items.map(item => [item.name, [Number(item.qty), minor(item.value)]])),
        ocak108: [minor(row?.debit), minor(row?.balance)],
        tahsilat: Number(reports.totals.payments),
        mutabakat: (await must("Mutabakat", s.api.get("/api/workspace/ledger/integrity"))).checks.filter(check => check.ok === false).map(check => check.code),
      };
    };
    const once = await snapshot(side);
    assert.deepEqual([once.izKayit, once.izStok, once.izCalisma.length, once.tahsilat, once.mutabakat], [["DOSYA-K1:900", "DOSYA-K2:500"], ["3:200", "2:300", "4:320"], 1, 0, []]);
    const oturum = await yenileBaslat(side.api, ROOT, { ikinciOnay: true });
    const done = await bitir001(side.api, oturum);
    assert.equal(done.state, "done", JSON.stringify(done.nedenler || done).slice(0, 900));
    const next = track(await restart(side, { now: NOW }));
    const sonra = await snapshot(next);
    assert.deepEqual(sonra.izCalisma, [done.yeniCalisma], "iz yeni çalışmada, tek çalışma");
    assert.notEqual(sonra.izCalisma[0], once.izCalisma[0]);
    assert.deepEqual({ ...sonra, izCalisma: null }, { ...once, izCalisma: null });
  });

  // Rolü bilen silme (renew.mjs): eski çalışmanın 'pos' rollü payments izi ancak oturumda iz kaynağı bekleyen POS'u olmaktan çıkarsa kalır. Bekleyen POS'lu bir kaydın her
  // düzeltmesi (silme, tutar, tarih) K sonrası taksitlerine de dokunur → Yenile, "Düzeltme Yeni Yıla Dokunuyor" ile durur (bu sınama). Düzeltmesiz Bitir'de bütün izler yeni
  // çalışmaya geçer — mutasyon M10 (silme satırı yok) bu yüzden YAŞADI: ulaşılabilen yollarda EŞDEĞER (rapor §MUTANT). DEVİR NEDEN DURDU: ileti ne oldu / neden / ne yapmalı /
  // nereye dört alanıyla, Türkçe; durmadan sonra yeni yıl AYNEN (iz iki kayıt, K2 yerinde).
  it("oturumda bekleyen POS'lu DOSYA-K2 tahsilatı silinir → Bitir DURUR ('Düzeltme Yeni Yıla Dokunuyor', dört alan, Türkçe); yeni yıl aynen: iz, Stok Listesi, Ocak 108, Mutabakat", async () => {
    const snapshot = async s => {
      const store = s.server.app.store;
      const jan = await must("Ocak mizanı", s.api.get(`/api/workspace/ledger?${JAN}`));
      const row = jan.trial.accounts.find(item => item.code === "108");
      const stok = await must("Stok Listesi", s.api.get("/api/workspace/stock"));
      return {
        izKayit: store.all("SELECT case_key AS a, amount AS b FROM payments WHERE devir_role = 'pos' ORDER BY a").map(r => `${r.a}:${Number(r.b)}`),
        izStok: store.all("SELECT qty AS a, amount AS b FROM stock_moves WHERE devir_role = 'pos' ORDER BY amount").map(r => `${Number(r.a)}:${Number(r.b)}`),
        k2: store.get("SELECT COUNT(*) AS n FROM payments WHERE case_key = 'DOSYA-K2'").n,
        stokListe: Object.fromEntries(stok.items.map(item => [item.name, [Number(item.qty), minor(item.value)]])),
        ocak108: [minor(row?.debit), minor(row?.balance)],
        mutabakat: (await must("Mutabakat", s.api.get("/api/workspace/ledger/integrity"))).checks.filter(check => check.ok === false).map(check => check.code),
      };
    };
    const first = track(await boot({ now: NOW, env: ENV }));
    await kur(first);
    const { job } = await takas(first.api, { company: ROOT });
    assert.equal(job.state, "done", JSON.stringify(job.nedenler || []).slice(0, 600));
    const side = track(await restart(first, { now: NOW }));
    const once = await snapshot(side);
    assert.deepEqual([once.izKayit, once.k2, once.ocak108[0], once.mutabakat], [["DOSYA-K1:900", "DOSYA-K2:500"], 1, 222000, []]);
    const oturum = await yenileBaslat(side.api, ROOT, { ikinciOnay: true });
    const silinecek = side.server.app.store.get("SELECT id FROM payments WHERE case_key = 'DOSYA-K2'").id;
    await must("K2 sil (Yenile oturumunda, eski yıl)", side.api.del(oturumOf(`/api/workspace/payments/${silinecek}`, ROOT, oturum)));
    const done = await bitir001(side.api, oturum);
    // son-mm1 (S-MS-1 = A): takas başlamadan duran Bitir oturumu AÇIK bırakır; kullanıcı gibi Vazgeç ile kapatılır, sonra yeni yıl aynen.
    assert.equal(done.state, "oturum", JSON.stringify(done).slice(0, 600));
    const neden = (done.nedenler || []).find(item => item.kod === "yenile:k-sonrasi");
    assert.ok(neden, JSON.stringify(done.nedenler || []).slice(0, 600));
    assert.equal(neden.baslik, "Düzeltme Yeni Yıla Dokunuyor");
    assert.match(neden.neOldu, /31\.12\.2026 tarihinden sonra tarihli \d+ kayıt eklendi, değiştirildi ya da silindi/);
    assert.ok(neden.neden && neden.neYapmali?.length && neden.nereye?.ekran, "dört alan");
    assert.doesNotMatch(JSON.stringify([neden.baslik, neden.neOldu, neden.neden, neden.neYapmali]), /\b(error|undefined|null|stopped)\b/i);
    const vazgec = await side.api.post(`/api/admin/devir/yenile/${oturum.id}/vazgec`, {});
    assert.equal(vazgec.status, 200, JSON.stringify(vazgec.data).slice(0, 300));
    assert.equal(vazgec.data.state, "stopped");
    const sonra = await snapshot(track(await restart(side, { now: NOW })));
    assert.deepEqual(sonra, once);
  });
});
