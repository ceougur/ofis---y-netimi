// 2.5.2 D4c TUR 3 (İş 4 — G KALANI; tasarım docs/devir/2.5.2-DEVAM/d4c3-tasarim.md §d). Her madde ayrı test + kaynak bölüm:
//   G1 d4a6 §21-2 — Geri Al sayımı payment_openings / vat_invoice_openings'i (devir_run = '') sayar; devrin satırları sayılmaz (beklenen 0).
//   G2 d4a6 §21-4 — fiyat geçmişi: devirden sonra kart fiyatı değişince Geri Al sayımında Ürünler 'değişen' 1 (ürün kartı değişikliği sayıldığı için ayrı sayım GEREKMEZ — karar testte).
//   G3 d4a6 §21-1 — Geri Al'dan sonra şema sürümü en son göç; göç 60–63'ün tabloları / sütunu geri yüklenen dosyada var.
//   G4 d4a6 §21-3 — Devri Yenile devir_role'ü yeni çalışmayla yeniden yazar (ilk devirle aynı roller).
//   G5 d4a6 §21-5 + d4a7 §26 — arşiv başvurusu (archive_refs; evrak tahsil fişinin numarası) Yenile'de aynı numarayla yeniden yazılır.
//   G6 d4a6 §21-7 — Yenile reddi: kodda kullanılan her neden katalogda (dört alan; katalog denetimi devir-d4c2-yenile / devir-d4c1-ileti'de).
//   G7 d4a9 §16 — KG-17 net maddeleri (yeni yıl devir fişi) Geri Al → yeniden devir sonrası AYNI.
//   G8 d4a10 §18 + tasarım §A a4 — 7a izi (K sonrası yüklenmiş Excel açılışı) Geri Al → yeniden devir / geri yükleme sonrası AYNI.
//   G9 d4a12 §15 (a) + tasarım §A a3 — Şirket Verisini Sıfırla'dan sonra Devri Geri Al: devir öncesi hâl (kilit, KDV açılışı, arşiv başvurusu) AYNEN.
// Veri programın API'sinden (ders 17); devir programın KENDİ takasıyla (002 — günlüklü takas); saat sahte (ders 13); sayılar veri tabanından ve yanıt gövdesinden (ders 3).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { after, before, describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { ADMIN_PASSWORD, removeTestDir } from "./helpers.mjs";
import { NOW, at, boot, dataDigest, devirYearsOf, must, readAll, takas } from "./fixtures/devir-d4b2-ortak.mjs";
import { acilislar, bitir, yenileBaslat, yenileVerisi } from "./fixtures/d4c2-yenile-ortak.mjs";
import { geriAl, liveOf, onBilgi } from "./fixtures/devir-d4c1-ortak.mjs";
import { UNDO_COUNT_TABLES } from "../server/lib/devir/undo.mjs";
// Ad alanı içe aktarımı: tabanda olmayan dışa aktarım dosyayı yüklenemez yapmasın (kırmızı maddenin kendi iletisiyle görünür).
import * as iletiler from "../server/lib/devir/iletiler.mjs";
import { LATEST_VERSION } from "../server/lib/migrations.mjs";

const HEAD = ["Ad Soyad", "Toplam", "Taksit Sayısı", "İlk Vade", "Ödenen", "Kayıt Tarihi"];
const ROLES = { 0: "name", 1: "total", 2: "count", 3: "firstDue", 4: "paid", 5: "registered" };
const EXCEL_ADI = "Ocak Yüklemesi";

/** Senaryo: Yenile verisi (kasa, stok, K'de sıfır cari, Aralık borcu + faturası, mahsup, Ocak bağlı tahsilat) + K'de bankada tahsildeki çek (Ocak'ta tahsil) + K sonrası yüklenmiş Excel kartı (7a). */
async function senaryo(side, company) {
  const api = side.api;
  const post = (label, url, body) => must(label, api.post(at(url, company), body));
  await api.post(at("/api/workspace/bank/setup/dismiss", company), {});
  // 7a: K'den SONRA (03.01.2027) yüklenen, Kayıt Tarihi K'den önce, Excel'de ödenmiş kısmı olan kart (ilk iş: o gün ileri tarihli kayıt yokken — veri kapısı).
  side.server.clock.set("2027-01-03T10:00:00+03:00");
  await post("Excel kartı (K sonrası yükleme)", "/api/workspace/plans/import", { matrix: [HEAD, [EXCEL_ADI, "12000", "3", "15.07.2026", "4000", "15.06.2026"]], headerAt: 0, roles: ROLES, fileName: "ocak.xlsx", linkRecords: false });
  side.server.clock.set(NOW.time);
  // G1: KDV İndirim Dönemi Ocak olan Aralık alış faturası → devir KDV fatura detayı açılışı yazar (vat_invoice_openings; devrin satırı).
  const kdvTedarikci = (await post("KDV dönemi tedarikçisi", "/api/workspace/accounts", { name: "KDV Dönemi Tedarikçisi", type: "supplier" })).id;
  await post("Aralık alışı (KDV Ocak'ta)", "/api/workspace/invoices", { kind: "purchase", number: "TDR2026000000077", accountId: kdvTedarikci, issueDate: "2026-12-28", vatPeriod: "2027-01", lines: [{ name: "Malzeme", qty: 1, unitPrice: 500, discountRate: 0, vatRate: 20 }], payment: { cash: [], cheques: [], endorse: [], rest: "open", dueDate: "2027-02-10" }, force: true });
  const ids = await yenileVerisi(api, company);
  // G4: ödeme rolündeki açık kalem (tedarikçiye bağsız avans — devir_role 'odeme').
  ids.av = (await post("avans tedarikçisi", "/api/workspace/accounts", { name: "Avans Tedarikçisi", type: "supplier" })).id;
  await post("Aralık avansı", `/api/workspace/accounts/${ids.av}/entries`, { kind: "out", amount: "250", date: "2026-12-15", note: "Avans", method: "cash", cashForce: true });
  ids.bank = (await post("banka", "/api/workspace/bank/accounts", { bankName: "Ziraat Bankası", name: "Tahsil Hesabı", kind: "demand", currency: "TRY", useCheque: true, useNote: true, opening: { date: "2026-01-01", amount: "0", confirmed: true } })).id;
  ids.em = (await post("evrak müşterisi", "/api/workspace/accounts", { name: "Evrak Müşterisi", type: "customer" })).id;
  ids.cek = (await post("çek", "/api/workspace/cheques", { direction: "in", instrument: "cheque", accountId: ids.em, amount: "300", issueDate: "2026-11-01", dueDate: "2027-01-20", serialNo: "D4C3-G-1", bank: "Ziraat" })).id;
  await post("çek tahsile (K'de bankada)", `/api/workspace/cheques/${ids.cek}/actions`, { cashForce: true, action: "bank-deposit", date: "2026-12-28", bankAccountId: ids.bank });
  await post("çek Ocak tahsil", `/api/workspace/cheques/${ids.cek}/actions`, { cashForce: true, action: "collect", date: "2027-01-04", method: "bank" });
  ids.excel = side.server.app.openCompany(company).store.get("SELECT p.account_id AS id FROM plans p JOIN accounts a ON a.id = p.account_id WHERE a.name = ?", EXCEL_ADI).id;
  return ids;
}

/** Yeni yıl dosyasının karşılaştırılabilir hâli (çalışma kimliği hariç). */
async function durum(side, company, ids) {
  const file = liveOf(side, company);
  const runId = devirYearsOf(file).map(item => item.runId);
  const refs = readAll(file, "SELECT src_table AS tablo, src_id AS satir, field AS alan, year AS yil, doc_no AS no, doc_date AS tarih, archive_id AS hedef FROM archive_refs ORDER BY src_table, src_id, field");
  const refRuns = [...new Set(readAll(file, "SELECT devir_run AS r FROM archive_refs").map(row => row.r))];
  const roller = readAll(file, "SELECT devir_role AS rol, COUNT(*) AS n, ROUND(SUM(amount), 2) AS tutar FROM account_entries WHERE devir_run <> '' GROUP BY devir_role ORDER BY devir_role");
  const rolRuns = [...new Set(readAll(file, "SELECT devir_run AS r FROM account_entries WHERE devir_run <> '' AND devir_role <> ''").map(row => row.r))];
  const tahsilat = (await must("Cari Bazında Tahsilat", side.api.get(at("/api/workspace/report-center/cari-tahsilat?from=2027-01-01&to=2027-01-31", company)))).rows.find(row => row[1] === EXCEL_ADI) || null;
  const kart = await must("Excel carisi", side.api.get(at(`/api/workspace/accounts/${ids.excel}`, company)));
  const iz = readAll(file, "SELECT pe.kind, ROUND(pe.amount, 2) AS tutar, pe.date, pe.devir_run AS run FROM plan_entries pe JOIN plans p ON p.id = pe.plan_id JOIN accounts a ON a.id = p.account_id WHERE a.name = ? AND pe.devir_run = '' ORDER BY pe.date, pe.amount", EXCEL_ADI);
  return { runId, refs, refRuns, roller, rolRuns, acilis: acilislar(file), yediA: { tahsilat, bakiye: kart.balance ?? kart.totals?.balance ?? null, iz } };
}
const withoutRun = value => ({ ...value, runId: undefined, refRuns: undefined, rolRuns: undefined });

const tracked = [];
after(async () => {
  for (const side of tracked) {
    await side.server.app.close().catch(() => {});
    removeTestDir(side.server.root);
  }
});

describe("D4c TUR 3 — G kalanı (Geri Al / Yenile düzeltmeleri)", () => {
  let side;
  let company;
  let ids;
  let ilk;
  let digestOncesi;
  let kilitOncesi;
  const steps = {};
  before(async () => {
    side = await boot({ now: NOW });
    tracked.push(side);
    company = (await must("002", side.api.post("/api/companies", { name: "G Şirketi" }))).company.id;
    ids = await senaryo(side, company);
    digestOncesi = dataDigest(liveOf(side, company));
    kilitOncesi = readAll(liveOf(side, company), "SELECT value FROM settings WHERE key = 'ledger.lockedUntil'")[0]?.value ?? "";
    const done = await takas(side.api, { company });
    assert.equal(done.job.state, "done", JSON.stringify(done.job.nedenler || []).slice(0, 800));
    ilk = await durum(side, company, ids);
  });

  it("ön koşul (ders 3, 59): devirli dosyada arşiv başvurusu (numaralı), devir rolleri, KDV fatura detayı açılışı ve 7a izi var", () => {
    const file = liveOf(side, company);
    assert.equal(ilk.runId.length, 1);
    assert.ok(ilk.refs.some(row => row.tablo === "cheque_collections" && /^BNK-2026-/.test(row.no)), `evrak tahsil fişinin numarası: ${JSON.stringify(ilk.refs)}`);
    assert.deepEqual(ilk.refRuns, ilk.runId);
    assert.ok(ilk.roller.some(row => row.rol), `rol: ${JSON.stringify(ilk.roller)}`);
    assert.ok(Number(readAll(file, "SELECT COUNT(*) AS n FROM vat_invoice_openings WHERE devir_run <> ''")[0].n) > 0, "KDV fatura detayı açılışı (G1 mutantı bunları sayardı)");
    assert.ok(ilk.yediA.tahsilat, "7a: Excel açılışı Ocak Tahsilat'ında");
    assert.ok(ilk.yediA.iz.length >= 1, `7a izi: ${JSON.stringify(ilk.yediA.iz)}`);
    assert.equal(ilk.yediA.bakiye, 8000, "Excel kartının carisi 12.000 − 4.000");
  });

  it("G1 (d4a6 §21-2) + G2 (d4a6 §21-4): Geri Al sayımı — iki açılış tablosu sayımda, devrin satırları sayılmaz; kart fiyatı değişikliği Ürünler 'değişen' olarak sayılır", async () => {
    assert.ok(Object.hasOwn(UNDO_COUNT_TABLES, "payment_openings") && Object.hasOwn(UNDO_COUNT_TABLES, "vat_invoice_openings"), "iki tablo Geri Al sayımında");
    const once = await must("ön bilgi", onBilgi(side.api, company));
    assert.deepEqual(once.nedenler, []);
    const names = (once.sonrakiKayit?.tablolar || []).map(row => row.tablo);
    assert.ok(!names.includes("payment_openings") && !names.includes("vat_invoice_openings"), `devrin açılış satırları sayılmamalı: ${JSON.stringify(once.sonrakiKayit)}`);
    const stokOnce = (once.sonrakiKayit?.tablolar || []).find(row => row.tablo === "stock_items")?.degisen || 0;
    const fiyatOnce = readAll(liveOf(side, company), "SELECT unit_price AS p FROM stock_items WHERE id = ?", ids.u)[0].p;
    // Sahte saat sabit: değişiklik devirden SONRAKİ bir anda (gerçek kurulumda saat ilerler — ders 14).
    side.server.clock.set("2027-01-05T11:00:00+03:00");
    await must("kart fiyatı", side.api.put(at(`/api/workspace/stock/${ids.u}`, company), { unitPrice: "135" }));
    const history = readAll(liveOf(side, company), "SELECT COUNT(*) AS n FROM stock_price_history")[0].n;
    const sonra = await must("ön bilgi", onBilgi(side.api, company));
    const stok = (sonra.sonrakiKayit?.tablolar || []).find(row => row.tablo === "stock_items");
    steps.g2 = { stokOnce, stok, history, toplamOnce: once.sonrakiKayit?.toplam, toplamSonra: sonra.sonrakiKayit?.toplam };
    assert.ok(history >= 1, "fiyat geçmişi yazıldı");
    assert.equal(stok?.degisen, stokOnce + 1, `Ürünler değişen: ${JSON.stringify(sonra.sonrakiKayit)}`);
    assert.equal(stok?.ad, "Ürünler");
    // Fiyatı geri al (sonraki adımlar ilk devrin verisiyle karşılaştırılır).
    side.server.clock.set("2027-01-05T11:01:00+03:00");
    await must("kart fiyatı geri", side.api.put(at(`/api/workspace/stock/${ids.u}`, company), { unitPrice: fiyatOnce == null ? "" : String(fiyatOnce) }));
    side.server.clock.set(NOW.time);
  });

  it("G4 (d4a6 §21-3) + G5 (d4a6 §21-5, d4a7 §26): Devri Yenile devir rollerini ve arşiv başvurusunu (aynı numara) yeni çalışmayla yeniden yazar", async () => {
    const job = await yenileBaslat(side.api, company);
    const done = await bitir(side.api, job);
    assert.equal(done.state, "done", JSON.stringify(done.nedenler || []).slice(0, 800));
    const yeni = await durum(side, company, ids);
    steps.yenile = yeni;
    assert.notDeepEqual(yeni.runId, ilk.runId, "yeni çalışma");
    assert.deepEqual(yeni.refRuns, yeni.runId, "arşiv başvurusu yeni çalışmayla");
    assert.deepEqual(yeni.rolRuns, yeni.runId, "roller yeni çalışmayla");
    assert.deepEqual(yeni.refs, ilk.refs, "arşiv başvurusu (evrak tahsil fişinin numarası dahil) AYNI");
    assert.deepEqual(yeni.roller, ilk.roller, "roller AYNI");
    assert.deepEqual(withoutRun(yeni), withoutRun(ilk));
  });

  it("G6 (d4a6 §21-7): Yenile'nin kodunda kullanılan her ret nedeni katalogda (dört alanlı ileti — kataloğun denetimi devir-d4c2-yenile)", () => {
    const here = path.dirname(fileURLToPath(import.meta.url));
    const known = new Set([...iletiler.DEVIR_YENILE_KODLARI, ...iletiler.DEVIR_GERI_AL_KODLARI, ...(iletiler.DEVIR_YENILE_UYARILARI || [])]);
    const used = new Set();
    for (const rel of ["../server/routes/devir.mjs", "../server/lib/devir/renew.mjs", "../server/app.mjs"]) {
      for (const line of readFileSync(path.join(here, rel), "utf8").split(/\r?\n/)) {
        for (const match of line.matchAll(/(?:devirYenileIletisi|renewRefuse)\((?:\d{3}, )?"([a-z0-9-]+)"/g)) used.add(match[1]);
        for (const match of line.matchAll(/yenileNeden: "([a-z0-9-]+)"/g)) used.add(match[1]);
      }
    }
    assert.ok(used.size >= 10, `taranan neden sayısı az: ${[...used]}`);
    for (const kod of used) assert.ok(known.has(kod), `kodda kullanılan ama katalogda olmayan Yenile nedeni: ${kod}`);
  });

  it("G3 (d4a6 §21-1) + G7 (d4a9 §16) + G8 (d4a10 §18, §A a4): Geri Al → şema güncel; yeniden devir → KG-17 net fiş, 7a izi, arşiv başvurusu ilk devirle AYNI; geri yükleme sonrası da AYNI", async () => {
    const { job } = await geriAl(side.api, { company, code: "002" });
    assert.equal(job.state, "done", JSON.stringify(job.nedenler || job.error || {}).slice(0, 800));
    const file = liveOf(side, company);
    assert.deepEqual(devirYearsOf(file), []);
    // G3: şema sürümü ve göç 60–63.
    assert.equal(readAll(file, "PRAGMA user_version")[0].user_version, LATEST_VERSION);
    const tables = new Set(readAll(file, "SELECT name FROM sqlite_master WHERE type = 'table'").map(row => row.name));
    for (const table of ["payment_openings", "stock_price_history", "vat_invoice_openings"]) assert.ok(tables.has(table), `göç tablosu ${table}`);
    assert.ok(readAll(file, "PRAGMA table_info(account_entries)").some(row => row.name === "devir_role"), "göç 62 sütunu");
    assert.equal(dataDigest(file), digestOncesi, "Geri Al devir öncesi veriye döner");
    // G7 + G8: yeniden devir.
    const again = await takas(side.api, { company });
    assert.equal(again.job.state, "done", JSON.stringify(again.job.nedenler || []).slice(0, 800));
    const ikinci = await durum(side, company, ids);
    steps.ikinci = ikinci;
    assert.deepEqual(ikinci.acilis.fis, ilk.acilis.fis, "KG-17: yeni yılın devir fişi (cari başına net madde) AYNI");
    assert.deepEqual(ikinci.yediA, ilk.yediA, "7a izi (Ocak Tahsilat'ı, bakiye, iz satırları) AYNI");
    assert.deepEqual(withoutRun(ikinci), withoutRun(ilk));
    // G8 — geri yükleme: devirli dosyanın elle yedeği geri yüklenir → aynı.
    const made = await must("elle yedek", side.api.post("/api/admin/backups", { scope: "one", companyId: company }));
    const name = made.name || made.primary?.name || made.backups?.[0]?.name || made.results?.[0]?.name;
    assert.ok(name, `yedek adı: ${JSON.stringify(made).slice(0, 300)}`);
    const restored = await must("geri yükle", side.api.post("/api/admin/backups/restore", { name, company, confirm: "002", password: ADMIN_PASSWORD }));
    assert.notEqual(restored.staged, true, "002 geri yüklemesi hemen uygulanır");
    const ucuncu = await durum(side, company, ids);
    assert.deepEqual(ucuncu, ikinci, "geri yüklemeden sonra AYNI (çalışma kimliği dahil)");
  });

  it("G9 (d4a12 §15 (a), §A a3): Şirket Verisini Sıfırla'dan sonra Devri Geri Al → devir öncesi hâl (kilit, KDV açılışı, arşiv başvurusu, veri) AYNEN", async () => {
    const file = liveOf(side, company);
    const reset = await must("Tüm Hareketleri Sil", side.api.post(`/api/companies/${company}/reset`, { mode: "movements", confirm: "002", password: ADMIN_PASSWORD }));
    assert.ok(reset.backup, "sıfırlama önce yedek alır");
    assert.equal(readAll(file, "SELECT COUNT(*) AS n FROM account_entries WHERE devir_run <> ''")[0].n, 0, "sıfırlama devrin açılışlarını sildi");
    const info = await must("ön bilgi", onBilgi(side.api, company));
    steps.g9 = { nedenler: info.nedenler, sonrakiKayit: info.sonrakiKayit };
    const { job } = await geriAl(side.api, { company, code: "002" });
    assert.equal(job.state, "done", JSON.stringify(job.nedenler || job.error || {}).slice(0, 800));
    assert.deepEqual(devirYearsOf(file), []);
    assert.equal(readAll(file, "SELECT COUNT(*) AS n FROM vat_openings")[0].n, 0, "KDV açılışı yok (devir öncesi)");
    assert.equal(readAll(file, "SELECT COUNT(*) AS n FROM archive_refs")[0].n, 0, "arşiv başvurusu yok (devir öncesi)");
    assert.equal(readAll(file, "SELECT value FROM settings WHERE key = 'ledger.lockedUntil'")[0]?.value ?? "", kilitOncesi, "kilit devir öncesindeki gibi");
    assert.equal(dataDigest(file), digestOncesi, "veri devir öncesiyle AYNI");
    console.log(`G-ADIMLAR ${JSON.stringify({ tz: process.env.TZ || "", g2: steps.g2, g9: steps.g9, kilitOncesi, ilk: { refs: ilk.refs, roller: ilk.roller, fis: ilk.acilis.fis, yediA: ilk.yediA } })}`);
  });
});
