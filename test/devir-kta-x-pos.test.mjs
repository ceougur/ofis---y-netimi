// 2.5.2 KTA-X — K'DE BANKAYA GEÇMEMİŞ POS TAHSİLATI DEVRİ DURDURMAZ (S-D4A11-2 = A — kullanıcı 04.12.2026 17:14 UTC; BM-D4A13-1 (1); görev metni docs/devir/2.5.2-DEVAM/kta-x-istem.txt).
// Kural: devir izli POS kaynak satırı yeni yılda K+1'de B 108.POS BRÜT / A 519 + ≤K'de yazılmış komisyon için A 108.POS / B 519 (ödeme kuruluşunda 0); 108.POS açılışı = K defter bakiyesi (net).
// Veri programın KENDİ API'sinden (ders 17); devirli dosya devirsiz dosyanın kopyasından programın kendi devriyle (test/fixtures/devir-d4a-yeni-yil.mjs devirliKur) — iki devir seçeneğinde.
// Sayılar yanıttan / veri tabanından (ders 3). Saat sahte (NOW 05.01.2027 — ders 13).
// DERS 59 — hangi yanlış kod bu testi geçerdi? (a) 'pos-bekleyen' durdurmasını koruyan taban: devirliKur kuru koşuda / takasta durur (eski kod kırmızısı — cümle AYNEN raporda).
// (b) Kararın öbür seçeneği (B: 108.POS açılışı NET tek satır, ≤K komisyonu yok sayılır): bakiyeler aynı çıkar AMA Ocak 108 Borç = net (975 + 400 = 1.375) ≠ brüt (1.500 = 800 + 300 + 400;
//     iade 100 alacakta; ödeme kuruluşunun satışı komisyonsuz brüt 400 — ayırt edici veri: komisyonlu banka POS'u + ödeme kuruluşu birlikte) → 'Ocak 108 Borç = brüt' sınaması kırmızı.
// (c) Komisyonu iki kez yazan kod (≤K komisyonu yeni yılda 653'e de): yeni yıl 653 ≠ devirsizin Ocak 653'ü. (d) Ters satırı unutan kod: 108.POS K+1 bakiyesi brüt → Mutabakat ve 108 kırmızı.
// (e) İzi cari bakiyesinde sayan okuyucu: Cari Listesi / kart / ekstre / yaşlandırma devirsizden 800 düşük. (f) İzi tahsilat raporunda sayan: Ocak Cari Bazında Tahsilat'ta 800 fazla.
// Ayırt EDEMEDİĞİ: açılışın K+1 yerine K günü yazılması — 'Yeni Yılda Kesim Günü ve Öncesi Tarihli Ana Defter Maddesi Yok' değişmezi kuru koşuyu durdurur (devirliKur kırmızı) — yani yine yakalanır.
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

const K = "2026-12-31";
const NOW = { time: "2027-01-05T10:00:00+03:00", fixed: true };
const ENV = { HUKUK_LICENSE_URL: "http://127.0.0.1:9" };
const OPTIONS = ["borc-alacak", "sadece-bakiye"];
const BANK = "/api/workspace/bank";
const JAN = "from=2027-01-01&to=2027-01-31";
const minor = value => Math.round(Number(value || 0) * 100);

/** Dünya: banka POS'u (komisyon satışta, %2,5) + ödeme kuruluşu (KDV hariç, komisyon aktarımda) aynı dosyada; cari tahsilatı, taksit kartı tahsilatı, K günü iadesi.
 * (Fatura peşini POS'u bu sürümde taşınamaz — ikinci describe'da durdurma cümlesiyle.) */
async function kur(side) {
  const { api } = side;
  const clock = side.server.clock;
  await api.post(`${BANK}/setup/dismiss`, {});
  clock.set("2026-11-01T10:00:00+03:00");
  const z = (await must("Ziraat", api.post(`${BANK}/accounts`, { bankName: "Ziraat Bankası", name: "Ziraat Vadesiz", kind: "demand", currency: "TRY", usePos: true, opening: { date: "2026-01-01", amount: "0", confirmed: true } }))).id;
  const g = (await must("Garanti", api.post(`${BANK}/accounts`, { bankName: "Garanti BBVA", name: "Garanti Vadesiz", kind: "demand", currency: "TRY", usePos: true, opening: { date: "2026-01-01", amount: "0", confirmed: true } }))).id;
  const provider = (await must("sağlayıcı", api.post("/api/workspace/accounts", { name: "Ödeme Kuruluşu A.Ş.", type: "supplier" }))).id;
  const posBody = (name, bankAccountId, extra = {}) => ({ name, bankAccountId, kind: "physical", providerKind: "bank", tax: "bsmv_incl", valorRule: "business", valorDays: 2, installmentPayout: "monthly", provisionDays: 0, refundCommission: "proportional", validFrom: "2026-01-01", rates: [{ installments: 1, rate: "2,5" }, { installments: 3, rate: "3,5" }], ...extra });
  await must("banka POS", api.post(`${BANK}/pos`, posBody("Ziraat POS", z)));
  await must("ödeme kuruluşu", api.post(`${BANK}/pos`, posBody("Kuruluş POS", g, { providerKind: "payment_institution", tax: "vat_excl", providerAccountId: provider })));
  const posOf = name => side.server.app.store.get("SELECT id, gl_sub AS sub FROM pos_terminals WHERE name = ?", name);
  const bank = posOf("Ziraat POS");
  const inst = posOf("Kuruluş POS");
  const m = (await must("cari M", api.post("/api/workspace/accounts", { name: "POS Müşterisi", type: "customer" }))).id;
  const n = (await must("cari N", api.post("/api/workspace/accounts", { name: "Kart Müşterisi", type: "customer" }))).id;
  await must("borç M", api.post(`/api/workspace/accounts/${m}/entries`, { kind: "debt", amount: "20000", date: "2026-11-01", note: "Hizmet", similarOk: true }));
  const plan = await must("kart N", api.post("/api/workspace/plans", { name: "Kart N", accountId: n, total: "3.000", mode: "auto", count: 3, firstDue: "2026-12-15", registeredOn: "2026-11-01" }));
  const sell = (account, amount, date, pos, extra = {}) => must(`POS ${amount} ${date}`, api.post(`/api/workspace/accounts/${account}/entries`, { kind: "in", amount, date, note: "POS", method: "card", posId: pos.id, posInstallments: 1, similarOk: true, ...extra }));
  // Aralık başı: bankaya K'den önce geçen satış (devirde iz kalmaz).
  clock.set("2026-12-01T10:00:00+03:00");
  await sell(m, "400", "2026-12-01", bank);
  // 30.12 (valör 04.01 — K'de bekleyen): banka POS'u 800 (komisyon 20 satış gününde), ödeme kuruluşu 400 (komisyon Ocak aktarımında), taksit kartı tahsilatı 300 (komisyon 7,5).
  clock.set("2026-12-30T10:00:00+03:00");
  await sell(m, "800", "2026-12-30", bank);
  await sell(m, "400", "2026-12-30", inst);
  await must("kart POS tahsilatı", api.post(`/api/workspace/plans/${plan.id}/entries`, { kind: "in", amount: "300", date: "2026-12-30", method: "card", posId: bank.id, posInstallments: 1, note: "POS" }));
  // K günü iadesi: 30.12'deki 800'lük satışın 100'ü (bekleyen kaydın ≤K iadesi — iz ters yön).
  clock.set("2026-12-31T10:00:00+03:00");
  const sale = side.server.app.store.get("SELECT s.id FROM pos_sales s JOIN fin_events e ON e.id = s.event_id WHERE s.date = '2026-12-30' AND s.kind = 'sale' AND s.pos_id = ? AND s.gross_minor = 80000", bank.id);
  await must("K günü iadesi", api.post(`/api/workspace/accounts/${m}/entries`, { kind: "out", amount: "100", date: "2026-12-31", note: "POS İade", method: "card", posId: bank.id, posRefundOf: sale.id, similarOk: true }));
  clock.set("2026-12-31T23:00:00+03:00");
  await must("Aralık aktarımı", api.post(`${BANK}/settle`, {}));
  clock.set(NOW.time);
  return { bank, inst, m, n, plan: plan.id, sale: sale.id };
}

/** Yeni yıl okumaları — devirli ve devirsiz dosyada AYNI istekler. */
async function okuma(side, ids) {
  const { api } = side;
  const jan = await must("Ocak mizanı", api.get(`/api/workspace/ledger?${JAN}`));
  const ocak = Object.fromEntries(jan.trial.accounts.map(row => [row.code, { borc: minor(row.debit), alacak: minor(row.credit), bakiye: minor(row.balance) }]));
  const sub = await must("Alt Hesap Mizanı", api.get(`${BANK}/sub-trial`));
  const pos = await must("POS", api.get(`${BANK}/pos`));
  const list = await must("Cari Listesi", api.get("/api/workspace/accounts?status=all"));
  const kart = await must("kart", api.get(`/api/workspace/plans/${ids.plan}`));
  const aging = await must("Alacak Yaşlandırma", api.get("/api/workspace/report-center/alacak-yaslandirma"));
  const tahsilat = await must("Cari Bazında Tahsilat", api.get(`/api/workspace/report-center/cari-tahsilat?${JAN}`));
  const out = {
    altHesap: Object.fromEntries(sub.rows.filter(row => /^10[28]\./.test(row.sub)).map(row => [row.sub, minor(row.balance)])),
    posBekleyenNet: pos.stats?.netMinor,
    cariListesi: Object.fromEntries(list.accounts.map(row => [row.name, minor(row.balance)])),
    kart: { odenen: minor(kart.totals?.paid ?? kart.plan?.totals?.paid), kalan: minor(kart.totals?.remaining ?? kart.plan?.totals?.remaining) },
    yaslandirma: Object.fromEntries((aging.rows || []).map(row => [row[0], row.slice(1).map(String)])),
    tahsilatOcak: Object.fromEntries((tahsilat.rows || []).map(row => [row[1], row.slice(2).map(String)])),
    cariKart: {},
    ekstre: {},
  };
  for (const [key, id] of Object.entries({ m: ids.m, n: ids.n })) {
    const card = await must(`cari ${key}`, api.get(`/api/workspace/accounts/${id}`));
    out.cariKart[key] = minor(card.balance ?? card.totals?.balance);
    const ekstre = await must(`ekstre ${key}`, api.get(`/api/workspace/report-center/cari-ekstre?account=${id}&from=2027-01-01&to=2027-12-31`));
    out.ekstre[key] = String((ekstre.summary || []).find(row => row[0] === "Dönem Sonu")?.[1] ?? "");
  }
  return { ocak, ...out };
}

/**
 * X.4 #7 (BM-K4A-2; görev metni (g)): AYNI dünya v2.5.1'in GERÇEK koduyla, kendi API'sinden üretildi (test/fixtures/kta-x-v251/uret.mjs.txt — `git worktree add --detach … v2.5.1`;
 * v251.json: kimlikler, satır sayıları, v2.5.1'in Mutabakat'ı yeşil). Bu sürümün koduyla açılır (göç zinciri koşar), devir ve okumalar API'den aynı veriyle.
 */
async function v251() {
  const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), "fixtures", "kta-x-v251");
  const facts = JSON.parse(readFileSync(path.join(dir, "v251.json"), "utf8"));
  assert.equal(facts.kod, "v2.5.1");
  assert.equal(facts.mutabakat, true);
  const root = mkdtempSync(path.join(tmpdir(), "kta-x-v251-"));
  const dataDir = path.join(root, "data");
  mkdirSync(dataDir, { recursive: true });
  writeFileSync(path.join(dataDir, "destekofis.sqlite"), gunzipSync(readFileSync(path.join(dir, "destekofis.sqlite.gz"))));
  copyFileSync(path.join(dir, "sirketler.json"), path.join(dataDir, "sirketler.json"));
  const side = await boot({ dataDir, backupDir: path.join(root, "backups"), now: NOW, env: ENV });
  // Dosya v2.5.1'in şemasıyla (göç 54) yazıldı; bu sürümün göç zinciri açılışta koştu.
  assert.ok(facts.surum < Number(side.store.get("PRAGMA user_version").user_version), "göç zinciri");
  return { side, ids: facts.kimlikler, root };
}
const KAYNAKLAR = {
  "veri bu sürümün API'sinden": async () => {
    const side = await boot({ now: NOW, env: ENV });
    return { side, ids: await kur(side), root: "" };
  },
  "veri v2.5.1'in GERÇEK kodundan (X.4 #7)": v251,
};

for (const [kaynak, kurulum] of Object.entries(KAYNAKLAR)) describe(`KTA-X — K'de bankaya geçmemiş POS tahsilatı: devir durmaz, yeni yıl devirli = devirsiz (iki seçenek) · ${kaynak}`, () => {
  let devirsiz;
  let ids;
  let kOncesi;
  const devirli = {};
  const roots = [];
  before(async () => {
    const kurulan = await kurulum();
    devirsiz = kurulan.side;
    ids = kurulan.ids;
    if (kurulan.root) roots.push(kurulan.root);
    const sub = await must("Alt Hesap Mizanı K", devirsiz.api.get(`${BANK}/sub-trial?from=2026-01-01&to=${K}`));
    kOncesi = Object.fromEntries(sub.rows.filter(row => /^108\./.test(row.sub)).map(row => [row.sub, minor(row.balance)]));
    for (const option of OPTIONS) {
      devirli[option] = await devirliKur({ server: devirsiz.server, api: devirsiz.api }, { K, option, now: NOW });
      roots.push(devirli[option].root);
    }
    // Ocak aktarımı (valör 04.01): iki dosyada da (devirli dosya açılışta zaten aktarmış olabilir — ikinci çağrı eşgüçlü).
    await must("devirsiz Ocak aktarımı", devirsiz.api.post(`${BANK}/settle`, {}));
    for (const option of OPTIONS) await must(`devirli Ocak aktarımı ${option}`, devirli[option].api.post(`${BANK}/settle`, {}));
  });
  after(async () => {
    for (const side of Object.values(devirli)) await side?.server.close().catch(() => {});
    await devirsiz?.server.close().catch(() => {});
    for (const root of roots) rmSync(root, { recursive: true, force: true });
  });

  it("ön koşul (veri tabanı): K'de bankaya geçmemiş POS kayıtları — banka POS'u ve ödeme kuruluşu; K 108 bakiyeleri komisyon satışta / aktarımda", () => {
    const pending = devirsiz.store.all("SELECT s.pos_id AS pos, s.kind, s.gross_minor AS gross FROM pos_sales s WHERE s.date <= ? AND EXISTS (SELECT 1 FROM pos_items i WHERE i.sale_id = s.id AND (i.status = 'pending' OR i.settled_on > ?)) ORDER BY s.rowid", K, K);
    assert.deepEqual(pending.map(row => [row.pos === ids.bank.id ? "banka" : "kurulus", row.kind, row.gross]), [["banka", "sale", 80000], ["kurulus", "sale", 40000], ["banka", "sale", 30000], ["banka", "refund", 10000]]);
    // Banka POS'u: 800 + 300 − 100 = 1.000 brüt, satış günü komisyonu %2,5 (20 + 7,5 − 2,5 = 25) → 975; ödeme kuruluşu: 400 brüt (komisyon aktarımda).
    assert.deepEqual(kOncesi, { [ids.bank.sub]: 97500, [ids.inst.sub]: 40000 });
  });

  for (const option of OPTIONS) {
    it(`${option}: devir 'done' (durdurmaz), yeni yıl Mutabakat yeşil, 'pos-bekleyen' maddesi yok`, async () => {
      const side = devirli[option];
      assert.ok(side.run, "devir çalışma kimliği");
      const mut = await must("Mutabakat", side.api.get("/api/workspace/ledger/integrity"));
      assert.deepEqual(mut.checks.filter(check => check.ok === false).map(check => check.code), []);
      assert.equal(mut.ok, true);
    });

    it(`${option}: iz satırları yeni yılda (devir_run, cari satırında devir_role 'pos'), K+1 açılışı brüt + ≤K komisyonunun ters satırı (DERS 59 b)`, async () => {
      const side = devirli[option];
      const rows = side.store.all("SELECT kind, amount, date, devir_role AS role FROM account_entries WHERE devir_run = ? AND date <= ? ORDER BY rowid", side.run, K);
      assert.deepEqual(rows.map(row => [row.kind, Number(row.amount), row.date, row.role]), [["in", 800, "2026-12-30", "pos"], ["in", 400, "2026-12-30", "pos"], ["out", 100, "2026-12-31", "pos"]]);
      // Kart: iz satırı (300, opening 0) + devrin açılışı ≤K ödenmişinden iz kadar az (300 − 300 = 0) — kartın ödenmişi iki kez sayılmaz.
      assert.deepEqual(side.store.all("SELECT amount, opening FROM plan_entries WHERE plan_id = ? AND devir_run = ? ORDER BY date", ids.plan, side.run).map(row => [Number(row.amount), Number(row.opening)]), [[300, 0], [0, 1]]);
      const jan = await must("yevmiye", side.api.get("/api/workspace/report-center/yevmiye?from=2027-01-01&to=2027-01-01"));
      const text = JSON.stringify(jan.rows || jan);
      assert.ok(text.includes("Bankaya Geçmemiş POS Tahsilatı"), "yevmiyede POS açılışı");
      const ocak = await must("Ocak mizanı", side.api.get(`/api/workspace/ledger?${JAN}`));
      const row108 = ocak.trial.accounts.find(row => row.code === "108");
      // Brüt: banka POS'u 800 + 300 + ödeme kuruluşu 400 = 1.500 borç + K günü iadesinin ≤K komisyon iadesi 2,5'in ters satırı (B 108 / A 519) = 1.502,50; iade 100 ve satış komisyonları
      // (20 + 7,5) alacakta → K+1 bakiyesi 1.375 = K defter bakiyesi (975 + 400). Net seçeneği (B) borçta 1.375 yazardı.
      assert.equal(minor(row108.debit), 150250);
      // Alacak: iade 100 + satış komisyonları 27,5 (ters satır) + Ocak aktarımı (net 1.375) = 1.502,50 → Ocak sonu 108 bakiyesi 0.
      assert.equal(minor(row108.credit), 10000 + 2750 + 137500);
    });

    it(`${option}: Ocak aktarımından sonra 102 / 108 / 653 / Alt Hesap / POS bekleyen devirli = devirsiz; komisyon iki kez yazılmaz (DERS 59 c)`, async () => {
      const a = await okuma(devirli[option], ids);
      const b = await okuma(devirsiz, ids);
      assert.deepEqual(a.altHesap, b.altHesap);
      assert.equal(a.posBekleyenNet, b.posBekleyenNet);
      for (const code of ["102", "108"]) assert.equal(a.ocak[code]?.bakiye ?? 0, b.ocak[code]?.bakiye ?? 0, code);
      // Yeni yıl 653 (bütün defter) = devirsizin Ocak 653 hareketi (ödeme kuruluşunun aktarım komisyonu; banka POS'unun ≤K komisyonu yeniden yazılmaz).
      const whole = await must("defter", devirli[option].api.get("/api/workspace/ledger"));
      const g653 = minor(whole.trial.accounts.find(row => row.code === "653")?.balance);
      assert.equal(g653, (b.ocak["653"]?.borc ?? 0) - (b.ocak["653"]?.alacak ?? 0));
    });

    it(`${option}: cari okuyucuları izi 0 sayar — Cari Listesi, cari kartı, Cari Ekstre, taksit kartı, Alacak Yaşlandırma, Ocak tahsilatı devirli = devirsiz (DERS 59 e / f)`, async () => {
      const a = await okuma(devirli[option], ids);
      const b = await okuma(devirsiz, ids);
      assert.deepEqual(a.cariListesi, b.cariListesi);
      assert.deepEqual(a.cariKart, b.cariKart);
      assert.deepEqual(a.ekstre, b.ekstre);
      assert.deepEqual(a.kart, b.kart);
      assert.deepEqual(a.yaslandirma, b.yaslandirma);
      assert.deepEqual(a.tahsilatOcak, b.tahsilatOcak);
    });

    it(`${option}: POS İadesinin 'Asıl POS İşlemi' önerisinde 30.12 satışı (kalan 700) yeni yılda da var`, async () => {
      const origins = await must("asıl işlem", devirli[option].api.get(`${BANK}/pos/origins?party=${ids.m}&pos=${ids.bank.id}`));
      const base = await must("asıl işlem devirsiz", devirsiz.api.get(`${BANK}/pos/origins?party=${ids.m}&pos=${ids.bank.id}`));
      // K'de bankaya geçmiş (01.12) satış devirle arşive gider (budanır) — yeni yılda yalnız K'de bekleyen satış öneride; o satırlar devirsizle AYNI.
      const pick = list => list.filter(row => row.date === "2026-12-30").map(row => [row.id, row.date, row.grossMinor, row.remainingMinor]);
      assert.deepEqual(pick(origins.sales), pick(base.sales));
      assert.deepEqual(pick(origins.sales), [[ids.sale, "2026-12-30", 80000, 70000]]);
      assert.deepEqual(origins.sales.map(row => row.date), ["2026-12-30"]);
    });
  }
});

describe("KTA-X — bu sürümde yeni yıla taşınamayan alt durum devri durdurur (açık Türkçe cümle)", () => {
  let side;
  before(async () => {
    side = await boot({ now: NOW, env: ENV });
    const { api } = side;
    const clock = side.server.clock;
    await api.post(`${BANK}/setup/dismiss`, {});
    clock.set("2026-10-01T10:00:00+03:00");
    const z = (await must("Ziraat", api.post(`${BANK}/accounts`, { bankName: "Ziraat Bankası", name: "Ziraat Vadesiz", kind: "demand", currency: "TRY", usePos: true, opening: { date: "2026-01-01", amount: "0", confirmed: true } }))).id;
    await must("POS", api.post(`${BANK}/pos`, { name: "Ziraat POS", bankAccountId: z, kind: "physical", providerKind: "bank", tax: "bsmv_incl", valorRule: "business", valorDays: 2, installmentPayout: "monthly", provisionDays: 0, refundCommission: "proportional", validFrom: "2026-01-01", rates: [{ installments: 1, rate: "2,5" }, { installments: 3, rate: "3,5" }] }));
    const pos = side.store.get("SELECT id FROM pos_terminals WHERE name = 'Ziraat POS'");
    const m = (await must("cari", api.post("/api/workspace/accounts", { name: "Taksitli Müşteri", type: "customer" }))).id;
    await must("borç", api.post(`/api/workspace/accounts/${m}/entries`, { kind: "debt", amount: "9000", date: "2026-10-01", note: "Hizmet", similarOk: true }));
    // 15.10 taksitli (3 taksit, aylık): ilk taksitler K'den önce bankaya geçer, sonuncusu Ocak'ta — kısmi aktarım.
    clock.set("2026-10-15T10:00:00+03:00");
    await must("taksitli satış", api.post(`/api/workspace/accounts/${m}/entries`, { kind: "in", amount: "1200", date: "2026-10-15", note: "POS", method: "card", posId: pos.id, posInstallments: 3, similarOk: true }));
    for (const day of ["2026-11-20", "2026-12-20"]) {
      clock.set(`${day}T23:00:00+03:00`);
      await must(`aktarım ${day}`, api.post(`${BANK}/settle`, {}));
    }
    // 30.12 fatura peşini POS'la (valör 04.01): ≤K fatura yeni yılda budanır — bu sürümde taşınamaz (para satırı okuyucusu satırı faturasıyla okur).
    clock.set("2026-12-30T10:00:00+03:00");
    const f = (await must("cari F", api.post("/api/workspace/accounts", { name: "Fatura Müşterisi", type: "customer" }))).id;
    await must("fatura POS peşini", api.post("/api/workspace/invoices", { kind: "sale", accountId: f, issueDate: "2026-12-30", lines: [{ name: "Hizmet", qty: 1, unitPrice: 600, discountRate: 0, vatRate: 0 }], payment: { cash: [{ amount: 600, method: "card", posId: pos.id, lineKey: "p1", posInstallments: 1 }], cheques: [], endorse: [], rest: "open" }, force: true }));
    clock.set(NOW.time);
  });
  after(async () => side?.server.close().catch(() => {}));

  it("ön koşul (veri tabanı): kaydın bir taksiti K'den önce bankaya geçti, biri K'den sonra bekliyor", () => {
    const items = side.store.all("SELECT status, settled_on AS settled, value_date AS valor FROM pos_items ORDER BY seq");
    assert.ok(items.some(item => item.status === "settled" && item.settled && item.settled <= K), JSON.stringify(items));
    assert.ok(items.some(item => item.status === "pending" && item.valor > K), JSON.stringify(items));
  });

  it("ön izleme DURDURUR: 'pos-bekleyen-kismi' — ne oldu (POS, tarih, tutar, neden), neden, ne yapmalı, nereye; iç kod / İngilizce yok", async () => {
    const preview = await previewOf(side.api, {});
    assert.equal(preview.state, "done");
    const stops = preview.result.onDenetim.durdurur;
    const item = stops.find(row => row.kod === "pos-bekleyen-kismi");
    assert.ok(item, JSON.stringify(stops.map(row => row.kod)));
    assert.equal(item.baslik, "Bankaya Geçmemiş POS Tahsilatı Yeni Yıla Taşınamıyor");
    assert.match(item.neOldu, /Ziraat POS: 15\.10\.2026 tarihli 1\.200,00 TL tahsilat taksitli ve taksitlerinin bir kısmı son işlem tarihinde ya da öncesinde bankaya geçmiş; 30\.12\.2026 tarihli 600,00 TL tahsilat bir faturanın peşin tahsilatı olarak alınmış; bu tür yeni yıla bu sürümde taşınamıyor/);
    assert.match(item.neden, /bu yüzden devir duruyor/);
    assert.ok(item.neYapmali.some(step => /kalan taksitler bankaya geçene kadar/.test(step)));
    assert.ok(item.neYapmali.some(step => /Faturanın peşin tahsilatı olarak alınmış POS tahsilatı için/.test(step)));
    assert.equal(item.nereye.ekran, "Banka › POS");
    assert.doesNotMatch(JSON.stringify([item.neOldu, item.neden, item.neYapmali]), /kismi-aktarim|pos-bekleyen|undefined|NaN/);
    assert.ok(!stops.some(row => row.kod === "pos-bekleyen"));
  });
});

// N8 / X KABUL: Devri Geri Al'dan sonra eski yıl dosyası AYNEN (veri özeti — test/fixtures/devir-d4b2-ortak.mjs dataDigest; Geri Al mantığına DOKUNULMADI) ve yeniden devir aynı
// sayılarla 'done' (POS izi iki kez taşınmaz). Takaslı devir (canlı dosya yeni yıl olur), 001 → yeniden başlatma (Geri Al'ın bugünkü yolu). Saat 02.01.2027 (valör 04.01'den ÖNCE):
// açılıştaki kendiliğinden POS aktarımı dosyayı değiştirmesin — kayıtlar devir, Geri Al ve yeniden devir boyunca bekliyor.
describe("KTA-X — bekleyen POS'lu devir → Devri Geri Al → eski yıl AYNEN → yeniden devir aynı sayılar", () => {
  const sides = [];
  const track = side => (sides.push(side), side);
  after(async () => {
    for (const side of sides.reverse()) await side.server.app.close().catch(() => {});
  });
  it("takas 'done' → Geri Al (yeniden başlatma) → veri özeti devir öncesiyle aynı → yeniden takas 'done', Ocak 108 aynı (borç brüt 1.502,50; bakiye 1.375)", async () => {
    const now = { time: "2027-01-02T10:00:00+03:00", fixed: true };
    const first = track(await boot({ now, env: ENV }));
    const ids = await kur(first);
    first.server.clock.set(now.time);
    const live = first.server.app.config.dbPath;
    const before = dataDigest(live);
    const { job } = await takas(first.api, { company: ROOT });
    assert.equal(job.state, "done", JSON.stringify(job.nedenler || []).slice(0, 600));
    const side = track(await restart(first, { now }));
    const traces = app => Number(app.store.get("SELECT COUNT(*) AS n FROM account_entries WHERE devir_role = 'pos'").n);
    const read108 = async api => {
      const jan = await must("Ocak mizanı", api.get(`/api/workspace/ledger?${JAN}`));
      const row = jan.trial.accounts.find(item => item.code === "108");
      return [minor(row?.debit), minor(row?.balance)];
    };
    const first108 = await read108(side.api);
    // Borç brüt (1.500 + iade komisyonunun ters satırı 2,5); bakiye K defter bakiyesi (975 + 400) — aktarım henüz yok (valör 04.01).
    assert.deepEqual(first108, [150250, 137500], "Ocak 108: brüt borç; bakiye K defter bakiyesi");
    assert.equal((await must("Mutabakat", side.api.get("/api/workspace/ledger/integrity"))).ok, true);
    assert.equal(traces(side.server.app), 3);
    const info = await must("ön bilgi", onBilgi(side.api, ROOT));
    assert.deepEqual(info.nedenler, [], JSON.stringify(info.nedenler).slice(0, 600));
    const started = await startGeriAl(side.api, { kayitSayisi: info.sonrakiKayit?.toplam ?? 0 });
    assert.equal(started.status, 200, JSON.stringify(started.data).slice(0, 600));
    const undo = await waitUndo(side.api, started.data.id);
    assert.equal(undo.state, "done", JSON.stringify(undo.nedenler || []).slice(0, 600));
    const next = track(await restart(side, { now }));
    assert.equal(dataDigest(live), before, "eski yıl dosyası devir öncesiyle AYNEN (veri özeti)");
    assert.equal(traces(next.server.app), 0);
    const { job: again } = await takas(next.api, { company: ROOT });
    assert.equal(again.state, "done", JSON.stringify(again.nedenler || []).slice(0, 600));
    const third = track(await restart(next, { now }));
    assert.deepEqual(await read108(third.api), first108);
    assert.equal((await must("Mutabakat", third.api.get("/api/workspace/ledger/integrity"))).ok, true);
    assert.equal(traces(third.server.app), 3);
    assert.ok(ids.sale);
  });
});
