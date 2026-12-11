// 2.5.2 D4a TUR 12 İş 5 (BM-D4A10-1 (4) — TUR 10'un kalanları; dar kontrol DK-D4a2345 B2 / B2 eki / B7 / D1 / D2):
//  (5a) Şirket Verisini Sıfırla devirli dosyada KDV açılışını ve arşiv başvurusunu da siler (iki kip), dönem kilidini '' yapmaz — DEVİR TABANINA koyar (kilit K'den ilerideyken de);
//       devir yılı kaydı AYNEN; zorunlu yedekten geri yüklemede devirli hâl AYNEN geri gelir.
//  (5b) devirli dosyada KAPALI kartlı carinin türü ve Ocak'ta işlem görmüş devir evrakının kart notu kilit cümlesi yerine devir cümlesini verir (devir cümlesi kilitten ÖNCE).
//  (5c) devrin yazdığı açılış satırı cari detayında düzenlenemez işaretli (ekranda Düzelt / Sil çıkmaz); başka yoldan gelen istek yine 409 devir-row.
//  (5d) Genel Bakış 'Bu Ay' giriş / çıkış devrin açılış satırlarını (kasa ve banka hesabı açılışı) saymaz; bakiye AYNEN.
// Devirli dosyayı programın KENDİ devri kurar (test/fixtures/devir-d4a-yeni-yil.mjs: ön izleme + kuru koşu + takas). Bugün 05.01.2027, K 31.12.2026.
// DERS 59 — hangi yanlış kod bu testi geçerdi?
//  5a: yalnız tabloları silip kilidi '' bırakan kod kilit denetiminde; kilidi sıfırlamadan önceki yerinde bırakan kod 'kilit K'den ileride' durumunda (03.01.2027 → 31.12.2026 beklenir);
//      devir yılı kaydını silen kod devir.years denetiminde; yalnız vat_openings'i silen kod archive_refs denetiminde (archive_refs devirli dosyada elle bir satırla doldurulur — devrin
//      kendisi bu veride başvuru yazmıyor) kalır. Ayırt EDEMEDİĞİ: kilidi pruneThrough olmadan koyan kod (donmuş koşu) — Mutabakat yeşil denetimi dolaylı tutar.
//  5b: kapalı kart için kilit cümlesini ('dönem kilidini açmalı') veren kod; devir cümlesini evrakın işlem görmemiş dalına özgü bırakan kod (Ocak'ta tahsil edilmiş evrak) ayrışır.
//  5c: bütün satırları düzenlenemez yapan kod (Ocak tahsilatı düzenlenebilir kalmalı) ve hiçbirini yapmayan kod ayrışır.
//  5d: devir açılışını sayan kod (taban) Kasa 'Bu Ay' girişte devrin kasa açılışı kadar fazla verir. Ayırt EDEMEDİĞİ: devirli dosyada BÜTÜN kasa açılışlarını dışarıda bırakan kod —
//      yeni yıl dosyasında devrin kasa açılışı dışında Kasa Açılışı girilemiyor (tek açılış), bu yüzden o yanlış yol bu veride ayrışmaz (raporda DERS 59 TABLOSU). Banka görünümünün
//      'Bu Ay'ı (flows) açılışı zaten saymıyor; Ocak'ta açılan banka hesabı (500) iki dosyada da aynı görünmeli (bank alanı).
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { boot, must } from "./banka-210-ortak.mjs";
import { devirliKur } from "./fixtures/devir-d4a-yeni-yil.mjs";
import { restart } from "./fixtures/devir-d4b2-ortak.mjs";
import { ADMIN_PASSWORD } from "./helpers.mjs";

const K = "2026-12-31";
const NOW = { time: "2027-01-05T10:00:00+03:00", fixed: true };
const pay = { cash: [], cheques: [], endorse: [], rest: "open" };
const LOCK_TEXT = /dönem kilidini açmalı/;

async function build(side) {
  const { api } = side;
  const clock = side.server.clock;
  await api.post("/api/workspace/bank/setup/dismiss", {});
  clock.set("2026-09-15T10:00:00+03:00");
  const ids = {};
  for (const [key, name, type] of [["a", "Uzman Müşteri", "customer"], ["b", "Kartlı Müşteri", "customer"], ["t", "Tedarikçi Te", "supplier"], ["e", "Evrak Müşteri", "customer"], ["k", "Kapalı Kart Müşteri", "customer"]]) {
    ids[key] = (await must(key, api.post("/api/workspace/accounts", { name, type }))).id;
  }
  await must("kasa açılışı", api.post("/api/workspace/cash/opening", { amount: "50000", date: "2026-01-01" }));
  ids.bank = await must("banka açılışı (2026)", api.post("/api/workspace/bank/accounts", { bankName: "Ziraat Bankası", name: "Ana Hesap", kind: "demand", currency: "TRY", opening: { date: "2026-02-01", amount: "7.000,00" } }));
  ids.plan = (await must("kart", api.post("/api/workspace/plans", { name: "Kartlı Müşteri", registeredOn: "2026-09-01", total: "6000", accountId: ids.b, mode: "auto", count: "6", firstDue: "2026-10-01" }))).id;
  ids.plan2 = (await must("kart2", api.post("/api/workspace/plans", { name: "Kapalı Kart Müşteri", registeredOn: "2026-09-01", total: "900", accountId: ids.k, mode: "auto", count: "3", firstDue: "2026-10-01" }))).id;
  clock.set("2026-12-28T10:00:00+03:00");
  await must("kart tahsilat 1", api.post(`/api/workspace/plans/${ids.plan}/entries`, { kind: "in", amount: "1000", date: "2026-10-01", method: "cash", cashForce: true }));
  await must("kart2 tahsilat", api.post(`/api/workspace/plans/${ids.plan2}/entries`, { kind: "in", amount: "900", date: "2026-11-01", method: "cash", cashForce: true }));
  await must("Aralık faturası", api.post("/api/workspace/invoices", { kind: "sale", accountId: ids.a, issueDate: "2026-11-10", lines: [{ name: "Hizmet", qty: 1, unitPrice: 10000, discountRate: 0, vatRate: 0 }], payment: { ...pay, dueDate: "2026-11-30" }, force: true }));
  await must("Aralık tahsilatı", api.post(`/api/workspace/accounts/${ids.a}/entries`, { kind: "in", amount: "4000", date: "2026-12-20", note: "Aralık tahsilatı", method: "cash", cashForce: true, similarOk: true }));
  await must("KDV'li satış", api.post("/api/workspace/invoices", { kind: "sale", accountId: ids.e, issueDate: "2026-12-12", lines: [{ name: "Ürün", qty: 1, unitPrice: 1000, discountRate: 0, vatRate: 20 }], payment: { ...pay, dueDate: "2027-01-15" }, force: true }));
  await must("KDV'li alış", api.post("/api/workspace/invoices", { kind: "purchase", accountId: ids.t, number: "AL-1", issueDate: "2026-12-15", lines: [{ name: "Malzeme", qty: 1, unitPrice: 5000, discountRate: 0, vatRate: 20 }], payment: { ...pay, dueDate: "2027-01-20" }, force: true }));
  ids.chq = (await must("çek", api.post("/api/workspace/cheques", { direction: "in", instrument: "cheque", serialNo: "DK-1", bank: "Akbank", accountId: ids.e, amount: "1200", issueDate: "2026-12-05", dueDate: "2027-01-04" }))).id;
  clock.set(NOW.time);
  await must("Ocak tahsilatı", api.post(`/api/workspace/accounts/${ids.a}/entries`, { kind: "in", amount: "1000", date: "2027-01-02", note: "Ocak tahsilatı", method: "cash", cashForce: true, similarOk: true }));
  await must("kart Ocak", api.post(`/api/workspace/plans/${ids.plan}/entries`, { kind: "in", amount: "1000", date: "2027-01-03", method: "cash", cashForce: true }));
  await must("çek tahsil (Ocak)", api.post(`/api/workspace/cheques/${ids.chq}/actions`, { action: "collect", date: "2027-01-04", method: "cash", cashForce: true }));
  await must("Ocak kasa gideri", api.post("/api/workspace/cash", { kind: "out", amount: "300", date: "2027-01-04", description: "Ocak gideri" }));
  await must("Aralık KDV mahsubu", api.post("/api/workspace/tax/vat-offset", { month: "2026-12" }));
  return ids;
}

const newBankInJanuary = api => must("Ocak'ta açılan banka hesabı", api.post("/api/workspace/bank/accounts", { bankName: "Akbank", name: "Yeni Hesap", kind: "demand", currency: "TRY", opening: { date: "2027-01-03", amount: "500,00" } }));
const idOf = (store, name) => store.get("SELECT id FROM accounts WHERE name = ?", name).id;
const monthOf = overview => ({ in: overview.cash?.month?.in, out: overview.cash?.month?.out, balance: overview.cash?.balance, bank: overview.cash?.bank?.month });

describe("D4a TUR 12 İş 5 — sıfırlama, devir cümleleri, devir satırı ve Bu Ay toplamları (devirli dosya)", () => {
  let devirsiz;
  let devirli;
  let ids;
  before(async () => {
    devirsiz = await boot({ now: NOW });
    ids = await build(devirsiz);
    devirli = await devirliKur(devirsiz, { K, option: "borc-alacak", now: NOW });
  });
  after(async () => {
    await devirsiz?.server.close();
    await devirli?.server.close();
  });

  it("(5d) Genel Bakış 'Bu Ay' giriş / çıkış devir açılışını saymaz; yeni yılda açılan hesabın açılışı sayılır; bakiye devirsiz ile aynı", async () => {
    await newBankInJanuary(devirsiz.api);
    await newBankInJanuary(devirli.api);
    const d = monthOf(await must("Genel Bakış (devirsiz)", devirsiz.api.get("/api/workspace/overview")));
    const v = monthOf(await must("Genel Bakış (devirli)", devirli.api.get("/api/workspace/overview")));
    // Devirsiz Kasa Ocak: tahsilat 1.000 + kart 1.000 + çek 1.200 = 3.200 giriş; 300 çıkış (devirli tabanda 3.200 + devrin kasa açılışı).
    assert.equal(d.in, 3200, `devirsiz Bu Ay giriş: ${JSON.stringify(d)}`);
    assert.equal(d.out, 300, `devirsiz Bu Ay çıkış: ${JSON.stringify(d)}`);
    assert.deepEqual(v, d, "devirli Bu Ay giriş / çıkış ve bakiye = devirsiz");
  });

  it("(5c) devrin açılış satırı cari detayında düzenlenemez; Ocak tahsilatı düzenlenebilir; doğrudan istek 409 devir-row", async () => {
    const id = idOf(devirli.store, "Uzman Müşteri");
    const detail = await must("cari detayı", devirli.api.get(`/api/workspace/accounts/${id}`));
    const devirIds = new Set(devirli.store.all("SELECT id FROM account_entries WHERE account_id = ? AND devir_run <> ''", id).map(row => row.id));
    assert.ok(devirIds.size > 0, "devir satırı var");
    for (const entry of detail.entries) {
      if (devirIds.has(entry.id)) assert.equal(entry.editable, false, `devir satırı düzenlenemez: ${entry.id}`);
    }
    const january = detail.entries.find(entry => entry.note === "Ocak tahsilatı");
    assert.equal(january?.editable, true, "Ocak tahsilatı düzenlenebilir");
    const [devirId] = devirIds;
    const del = await devirli.api.del(`/api/workspace/accounts/${id}/entries/${devirId}`);
    assert.equal(del.status, 409);
    assert.match(JSON.stringify(del.data), /devir-row/);
    assert.match(JSON.stringify(del.data), /devir açılış satırıdır/);
    const plain = await must("devirsiz cari detayı", devirsiz.api.get(`/api/workspace/accounts/${idOf(devirsiz.server.app.store, "Uzman Müşteri")}`));
    assert.ok(plain.entries.every(entry => entry.editable === (entry.source === "")), "devirsiz dosyada işaret bugünkü kural");
  });

  it("(5b) kapalı kartlı carinin türü ve Ocak'ta işlem görmüş devir evrakının notu devir cümlesini verir (kilit cümlesi değil)", async () => {
    const k = idOf(devirli.store, "Kapalı Kart Müşteri");
    const type = await devirli.api.put(`/api/workspace/accounts/${k}`, { name: "Kapalı Kart Müşteri", type: "supplier" });
    assert.equal(type.status, 409);
    const text = JSON.stringify(type.data);
    assert.match(text, /devir-account-type/, text);
    assert.match(text, /devredilmiş 2026 yılında \(31\.12\.2026 ve öncesi\) kaydı var/, text);
    assert.match(text, /Yıl Sonu Devri/, text);
    assert.doesNotMatch(text, LOCK_TEXT, text);
    const chqId = devirli.store.get("SELECT id FROM cheques WHERE serial_no = 'DK-1'").id;
    const chq = await must("evrak kartı", devirli.api.get(`/api/workspace/cheques/${chqId}`));
    const note = chq.coreNote || chq.cheque?.coreNote || "";
    assert.match(note, /^İşlem görmüş evrakta yalnız vade, no, banka ve açıklama değiştirilebilir\. Tutar, cari ve tarih için önce son işlemi geri alın\. Evrak devredilmiş yılda alındı \(05\.12\.2026; 2026 yılı 31\.12\.2026 tarihinde devredildi\)/, note);
    assert.doesNotMatch(note, LOCK_TEXT, note);
  });

  it("(5a) Tüm Hareketleri Sil: KDV açılışı ve arşiv başvurusu silinir, kilit devir tabanında (kilit K'den ilerideyken de), devir yılı kaydı aynen; geri yükleme devirli hâli getirir", async () => {
    const store = devirli.store;
    // archive_refs: başvuru tablosuna elle bir satır daha eklenir (silinmesinin denetimi — DERS 59). 2.5.2 KTA-HAZIR (KS36-2 = A): devir bu veride ≤K hareketli, K bakiyesi 0 carilere
    // tür işareti (src_table 'accounts', field 'type') de yazar — sayım onlarla birlikte tutulur (önce: yalnız elle eklenen 1 satır).
    store.run("INSERT INTO archive_refs (id, devir_run, src_table, src_id, field, year, created_at) VALUES ('ar-deneme', ?, 'account_entries', 'yok', 'source_id', '2026', '2027-01-05T07:00:00.000Z')", devirli.run || "devir");
    const typeMarks = store.get("SELECT COUNT(*) AS n FROM archive_refs WHERE src_table = 'accounts' AND field = 'type'").n;
    const refsBefore = store.get("SELECT COUNT(*) AS n FROM archive_refs").n;
    assert.equal(refsBefore, typeMarks + 1, "başvuru tablosu: tür işaretleri + elle eklenen satır");
    const yearsBefore = store.setting("devir.years", "");
    const vatBefore = store.get("SELECT COUNT(*) AS n FROM vat_openings").n;
    assert.ok(vatBefore > 0, "devirli dosyada KDV açılışı var");
    await must("kilit 03.01.2027 (K'den ileride)", devirli.api.put("/api/admin/period-lock", { lockedUntil: "2027-01-03" }));
    const reset = await must("Tüm Hareketleri Sil", devirli.api.post("/api/companies/sirket-001/reset", { mode: "movements", confirm: "001", password: ADMIN_PASSWORD }));
    assert.equal(store.get("SELECT COUNT(*) AS n FROM vat_openings").n, 0, "KDV açılışı silindi");
    assert.equal(store.get("SELECT COUNT(*) AS n FROM archive_refs").n, 0, "arşiv başvurusu silindi");
    assert.equal(store.setting("ledger.lockedUntil", ""), K, "kilit devir tabanında");
    assert.equal(store.setting("devir.years", ""), yearsBefore, "devir yılı kaydı aynen");
    const mizan = await must("Hesap Mizanı 2027", devirli.api.get("/api/workspace/report-center/hesap-mizani?from=2027-01-01&to=2027-12-31"));
    const codes = (mizan.rows || []).map(row => String(row[0]));
    for (const code of ["190", "191", "391", "519"]) assert.ok(!codes.includes(code), `Hesap Mizanı 2027'de ${code} yok: ${JSON.stringify(codes)}`);
    const integrity = await must("Mutabakat", devirli.api.get("/api/workspace/ledger/integrity"));
    assert.equal(integrity.ok, true, JSON.stringify((integrity.checks || []).filter(c => c.ok === false)));
    const unlock = await devirli.api.put("/api/admin/period-lock", { lockedUntil: "" });
    assert.equal(unlock.status, 409, "kilit devir tabanının altına inmez");
    // Zorunlu yedekten geri yükleme: devirli hâl (KDV açılışı, kilit 03.01.2027) AYNEN geri gelir.
    await must("geri yükle", devirli.api.post("/api/admin/backups/restore", { name: reset.backup, company: "sirket-001", confirm: "001", password: ADMIN_PASSWORD }));
    devirli = await restart({ server: devirli.server, api: devirli.api }, { now: NOW });
    devirli.store = devirli.server.app.store;
    assert.equal(devirli.server.app.stagedRestore?.ok, true, JSON.stringify(devirli.server.app.stagedRestore));
    assert.equal(devirli.store.get("SELECT COUNT(*) AS n FROM vat_openings").n, vatBefore, "KDV açılışı geri geldi");
    assert.equal(devirli.store.get("SELECT COUNT(*) AS n FROM archive_refs").n, refsBefore, "arşiv başvurusu geri geldi");
    assert.equal(devirli.store.setting("ledger.lockedUntil", ""), "2027-01-03", "kilit yedekteki yerinde");
    // Yeniden sıfırlama — iki kez sıfırlamanın ikincisi, bu kez kilit TAM devir tabanındayken (devirden hemen sonraki hâl) 'Tüm Hareketleri Sil': kilit işlem boyunca K'de kalsaydı
    // mutabakat kapısı kapanmış dönemin (≤ K) satırlarının silinmesini 409 period-lock ile geri alıyordu (100 bin devirli veride görüldü). DERS 59: 'Tümünü Sıfırla' bunu AYIRT
    // ETMEZ — o kip 'ledger.' ayarlarını (kilit dahil) zaten işlem içinde siler; bu yüzden K durumu 'Tüm Hareketleri Sil' ile, 'Tümünü Sıfırla' ardından üçüncü sıfırlama olarak.
    await must("kilit devir tabanına (K)", devirli.api.put("/api/admin/period-lock", { lockedUntil: K }));
    assert.equal(devirli.store.setting("ledger.lockedUntil", ""), K);
    assert.ok(devirli.store.get("SELECT COUNT(*) AS n FROM cheques WHERE issue_date <= ?", K).n > 0, "K ve öncesinde silinecek satır var (devirle gelen evrak, alış günü ≤ K)");
    await must("Tüm Hareketleri Sil (kilit K)", devirli.api.post("/api/companies/sirket-001/reset", { mode: "movements", confirm: "001", password: ADMIN_PASSWORD }));
    assert.equal(devirli.store.get("SELECT COUNT(*) AS n FROM vat_openings").n, 0);
    assert.equal(devirli.store.get("SELECT COUNT(*) AS n FROM cheques WHERE issue_date <= ?", K).n, 0, "≤ K evrak silindi");
    assert.equal(devirli.store.setting("ledger.lockedUntil", ""), K, "kilit K'deyken sıfırlamadan sonra da devir tabanında");
    await must("Tümünü Sıfırla", devirli.api.post("/api/companies/sirket-001/reset", { mode: "all", confirm: "001", password: ADMIN_PASSWORD }));
    assert.equal(devirli.store.get("SELECT COUNT(*) AS n FROM vat_openings").n, 0);
    assert.equal(devirli.store.get("SELECT COUNT(*) AS n FROM archive_refs").n, 0);
    assert.equal(devirli.store.setting("ledger.lockedUntil", ""), K, "Tümünü Sıfırla'da da kilit devir tabanında");
    assert.equal(devirli.store.setting("devir.years", ""), yearsBefore);
    const integrity2 = await must("Mutabakat (Tümünü Sıfırla)", devirli.api.get("/api/workspace/ledger/integrity"));
    assert.equal(integrity2.ok, true, JSON.stringify((integrity2.checks || []).filter(c => c.ok === false)));
  });

  it("(5a) devirsiz dosyada sıfırlama bugünkü gibi: kilit kalkar", async () => {
    await must("kilit", devirsiz.api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31" }));
    await must("Tüm Hareketleri Sil (devirsiz)", devirsiz.api.post("/api/companies/sirket-001/reset", { mode: "movements", confirm: "001", password: ADMIN_PASSWORD }));
    assert.equal(devirsiz.server.app.store.setting("ledger.lockedUntil", ""), "");
    assert.equal(devirsiz.server.app.store.setting("devir.years", ""), "");
  });
});
