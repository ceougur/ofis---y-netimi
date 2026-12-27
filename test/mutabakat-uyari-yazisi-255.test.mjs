// 2.5.5 — MUTABAKAT TESTİ NE YAPILACAĞINI YAZAR (kullanıcı 24.12.2026: "Hatayı ve çıkış yolunu program söylüyor mu kullanıcıya"). Yalnız yazı; denetimin kendisi, sayısı ve sonucu değişmez.
//   1. Şüpheli Alacak Kayıtları: hangi cari, hangi satır, ne yapmalı (Yönetim › Sistem satırı ve Defter Mutabakatı alt başlığı aynı metni alır; önceden yalnız denetimin adı ve "yöneticiye bildirin").
//   2. Şüpheli Alacak — Carinin Normal Alacağı: carinin borcu, açık şüpheli tutarı ve ne yapmalı.
//   3. Kural Değişikliği Farkı yalnız alt defter hesabındaysa (düzeltme fişi yazılmaz) "Kural Farkı Düzeltme ile alınır" demez; çalışan yolu yazar ve o yol gerçekten kapatır.
// Bozuk satır kapının DIŞINDAN yazılır, program yeniden açılır (eski sürümden gelen dosya gibi). Beklenen cümleler ELLE. DERS 59: iç kimlik yazan, başka carinin adını yazan, fişle kapanan farkta da kilidi geri aldıran kod kırılır.
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, describe, it } from "node:test";
import { boot, must } from "./banka-210-ortak.mjs";
import { saat } from "./fixtures/para-254-ortak.mjs";
import { removeTestDir } from "./helpers.mjs";

const W = "/api/workspace";
const BOL = "Bir faturaya kalanından fazla tahsilat yazılmışsa ikiye bölün: faturanın kalanı kadarını faturaya, artanını fatura seçmeden girin.";
const BUGUN = "2027-02-22";
const satir = (tutar, ek = {}) => [{ name: "Mal", qty: tutar / 10, unitPrice: 10, vatRate: 0, ...ek }];

describe("2.5.5 — Mutabakat Testi hatayı ve çıkış yolunu yazar", () => {
  const s = saat("2026-10-06");
  let side;
  let api;
  const denetim = async kod => (await must("Mutabakat Testi", api.get(`${W}/ledger/integrity`))).checks.find(check => check.code === kod);
  const altBaslik = async () => (await must("Defter Mutabakatı", api.get(`${W}/report-center/defter-mutabakati`))).subtitle;
  const hareket = (C, kind, date, amount, ek = {}) => must(`${kind} ${amount}`, api.post(`${W}/accounts/${C}/entries`, { kind, amount: String(amount), date, ...(kind === "in" ? { method: "cash" } : {}), similarOk: true, ...ek }));
  const cari = async (name, borc) => {
    const { id } = await must("cari", api.post(`${W}/accounts`, { name, type: "customer", registeredOn: "2026-09-01" }));
    await hareket(id, "debt", "2026-10-01", borc);
    return id;
  };
  const supheli = async (C, tutar) => (await must("şüpheli", api.post(`${W}/accounts/${C}/doubtful`, { amount: String(tutar), date: "2026-10-06", reason: "other" }))).record.id;
  const kok = mkdtempSync(path.join(tmpdir(), "uyari-255-"));
  const ac = async () => {
    side = await boot({ now: s.now, dataDir: path.join(kok, "veri"), backupDir: path.join(kok, "yedek") });
    api = side.api;
  };
  /** Kapının dışından yazar ve programı yeniden açar; dönen işlev satırı yerine koyar. */
  const boz = async satirlar => {
    const yaz = liste => liste.map(([tablo, kolon, deger, id]) => {
      const { v } = side.db.prepare(`SELECT ${kolon} AS v FROM ${tablo} WHERE id = ?`).get(id);
      side.db.prepare(`UPDATE ${tablo} SET ${kolon} = ? WHERE id = ?`).run(deger, id);
      return [tablo, kolon, v, id];
    });
    const once = yaz(satirlar);
    await side.server.close();
    await ac();
    return async () => { yaz(once); await side.server.close(); await ac(); };
  };
  const baslik = (tur, id) => side.db.prepare("SELECT id FROM fin_events WHERE type = ? AND src_id = ? AND status = 'active'").get(tur, id).id;
  before(ac);
  after(async () => { await side.server.close(); removeTestDir(kok); });

  it("bozuk satır yokken yazı da yok; alt başlık bugünkü gibi", async () => {
    const C = await cari("Temiz Müşteri", 500);
    await supheli(C, 500);
    assert.deepEqual([(await denetim("doubtful:records")).ok, (await denetim("doubtful:records")).hint, (await denetim("doubtful:balance")).hint], [true, undefined, undefined]);
    assert.equal(await altBaslik(), "Tüm hesaplar tutarlı; borç toplamı alacak toplamına eşit. Her kayıt yazılmadan önce bu denetimden geçer.");
  });

  it("Değersiz satırı kalanı aşıyorsa: carinin adı, satırın günü ve tutarı, ne yapmalı", async () => {
    const C = await cari("Ayşe Yılmaz", 500);
    const did = await supheli(C, 500);
    s.gun("2026-10-22");
    await hareket(C, "in", "2026-10-22", 400); // kalan 100
    s.gun("2026-10-25");
    const { entry, entryId } = await must("değersiz", api.post(`${W}/accounts/${C}/doubtful/${did}/write-off`, { amount: "50", date: "2026-10-21" }));
    const id = entryId || entry?.id || side.db.prepare("SELECT id FROM account_entries WHERE account_id = ? AND source = 'doubtful'").get(C).id;
    const geri = await boz([["account_entries", "amount", 200, id], ["fin_events", "try_minor", 20000, baslik("doubtful_writeoff", id)]]);
    const satirYazisi = "Ayşe Yılmaz: 21.10.2026 tarihli 200,00 TL Değersiz Alacak satırı";
    const beklenen = `${satirYazisi}, o gün kayıtta kalan şüpheli tutarı (100,00 TL) aşıyor. Ne yapmalı: önce bu satırı silin (cari kartı → Şüpheli Alacak → kaydın Değersiz satırındaki × düğmesi). ${BOL} Şüpheli tutar kalırsa Değersiz Alacak'ı yeniden yazın.`;
    const { ok, count, hint } = await denetim("doubtful:records");
    assert.deepEqual([ok, count, hint], [false, 2, beklenen]);
    assert.equal(await altBaslik(), `Fark bulunan hesap var; yöneticiye bildirin. Yeni işlemler bu farkı büyütemez. ${beklenen}`);
    await geri();
    assert.equal((await denetim("doubtful:records")).ok, true, "satır yerine kondu");
  });

  // Tahsilat yokken satır kaydın tutarını aşıyor: iki denetim aynı satırı söyler, yazı bir kez; "(S270)" gibi iç kod yok. Yazılan yol (satırı sil) gerçekten kapatır.
  it("satır kaydın tutarını aşıyorsa da carinin adı ve çalışan yol yazılır, iç kod yazılmaz", async () => {
    const C = await cari("Mehmet Öz (Şube)", 1000);
    const did = await supheli(C, 500);
    s.gun("2026-10-25");
    await must("değersiz", api.post(`${W}/accounts/${C}/doubtful/${did}/write-off`, { amount: "50", date: "2026-10-25" }));
    const { id } = side.db.prepare("SELECT id FROM account_entries WHERE account_id = ? AND source = 'doubtful'").get(C);
    await boz([["account_entries", "amount", 600, id], ["fin_events", "try_minor", 60000, baslik("doubtful_writeoff", id)]]);
    const { ok, hint } = await denetim("doubtful:records");
    assert.deepEqual([ok, hint], [false, `Mehmet Öz (Şube): 25.10.2026 tarihli 600,00 TL Değersiz Alacak satırı, o gün kayıtta kalan şüpheli tutarı (500,00 TL) aşıyor. Ne yapmalı: önce bu satırı silin (cari kartı → Şüpheli Alacak → kaydın Değersiz satırındaki × düğmesi). ${BOL} Şüpheli tutar kalırsa Değersiz Alacak'ı yeniden yazın.`]);
    await must("satırı sil", api.del(`${W}/accounts/${C}/doubtful/${did}/write-offs/${id}`));
    assert.equal((await denetim("doubtful:records")).ok, true, "yazılan yol farkı kapattı");
  });

  // Bağımsız göz (dk-son-6): satır hem kalanı hem carinin borcunu aşınca iki kez sayılıyor, beş caride "(ve 7 satır daha)" yazıyordu; ayrıca yazılan yol (tek tek silme) reddediliyordu; 2.5.7 1.9'dan beri kabul edilir.
  it("beş caride bozuk satır: üçü adıyla, kalanı cari sayısıyla; yazılan yol (satırları sil) beş caride de çalışır", async () => {
    const satirlar = [];
    const kayitlar = [];
    for (const ad of ["Beş Bir", "Beş İki", "Beş Üç", "Beş Dört", "Beş Beş"]) {
      const C = await cari(ad, 6000);
      const did = await supheli(C, 6000);
      await must("değersiz", api.post(`${W}/accounts/${C}/doubtful/${did}/write-off`, { amount: "50", date: "2026-10-25" }));
      const { id } = side.db.prepare("SELECT id FROM account_entries WHERE account_id = ? AND source = 'doubtful'").get(C);
      satirlar.push(["account_entries", "amount", 7000, id], ["fin_events", "try_minor", 700000, baslik("doubtful_writeoff", id)]);
      kayitlar.push({ C, did, id });
    }
    await boz(satirlar);
    const { ok, hint } = await denetim("doubtful:records");
    assert.equal(ok, false);
    assert.match(hint, /^(?:Beş (?:Bir|İki|Üç|Dört|Beş): 25\.10\.2026 tarihli 7\.000,00 TL Değersiz Alacak satırı, o gün kayıtta kalan şüpheli tutarı \(6\.000,00 TL\) aşıyor(?:; )?){3} \(ve 2 cari daha\)\. Ne yapmalı: önce bu satırları silin \(cari kartı → Şüpheli Alacak → kaydın Değersiz satırındaki × düğmesi\)\. Bir faturaya .* Şüpheli tutar kalırsa Değersiz Alacak'ı yeniden yazın\.$/);
    for (const { C, did, id } of kayitlar) await must("satırı sil", api.del(`${W}/accounts/${C}/doubtful/${did}/write-offs/${id}`));
    assert.equal((await denetim("doubtful:records")).ok, true, "yazılan yol farkı kapattı");
  });

  it("satırı kaybolmuş başlık: carinin adı yazılır, iç kod yazılmaz", async () => {
    const C = await cari("Can Ak", 500);
    const did = await supheli(C, 500);
    await must("değersiz", api.post(`${W}/accounts/${C}/doubtful/${did}/write-off`, { amount: "50", date: "2026-10-25" }));
    const satirim = side.db.prepare("SELECT * FROM account_entries WHERE account_id = ? AND source = 'doubtful'").get(C);
    const { no } = side.db.prepare("SELECT no FROM fin_events WHERE id = ?").get(baslik("doubtful_writeoff", satirim.id));
    side.db.prepare("DELETE FROM account_entries WHERE id = ?").run(satirim.id);
    const { ok, hint } = await denetim("doubtful:records");
    const kolonlar = Object.keys(satirim);
    side.db.prepare(`INSERT INTO account_entries (${kolonlar.join(",")}) VALUES (${kolonlar.map(() => "?").join(",")})`).run(...Object.values(satirim));
    assert.deepEqual([ok, hint], [false, `Can Ak: ${no}: şüpheli alacak başlığının kaydı yok ya da kayıt başka başlığı gösteriyor. Ne yapmalı: cari kartındaki Şüpheli Alacak kaydını açıp düzeltin.`]);
    assert.equal((await denetim("doubtful:records")).ok, true, "satır yerine kondu");
  });

  it("başka bozukluk: iç kimlik yazılmaz, carinin adı yazılır", async () => {
    const C = await cari("Berk Kaya", 400);
    const did = await supheli(C, 400);
    const geri = await boz([["fin_events", "try_minor", 39900, baslik("doubtful_take", did)]]);
    const { ok, hint } = await denetim("doubtful:records");
    assert.equal(ok, false);
    assert.equal(hint, "Berk Kaya: Şüpheli Alacağa Al başlığı yok, etkin değil ya da kayıtla uyuşmuyor. Ne yapmalı: cari kartındaki Şüpheli Alacak kaydını açıp düzeltin.");
    await geri();
  });

  it("carinin borcu açık şüpheli tutarın altındaysa: iki tutar ve ne yapmalı", async () => {
    const C = await cari("Cem Demir", 700);
    await supheli(C, 500);
    await hareket(C, "in", "2026-10-25", 400);
    const { id } = side.db.prepare("SELECT id FROM account_entries WHERE account_id = ? AND kind = 'in'").get(C);
    // Şüpheliye alma gününden önceye alınır: kayıttan düşmez, 120 eksiye iner.
    const olay = side.db.prepare("SELECT id FROM fin_events WHERE src_id = ? AND status = 'active'").get(id);
    const geri = await boz([["account_entries", "date", "2026-10-05", id], ...(olay ? [["fin_events", "date", "2026-10-05", olay.id]] : [])]);
    const { ok, hint } = await denetim("doubtful:balance");
    assert.equal(ok, false);
    assert.equal(hint, `Cem Demir: borcu 300,00 TL, açık şüpheli tutarı 500,00 TL. Ne yapmalı: ${BOL} Tahsilat, şüpheliye alma gününden önceki bir tarihle yazılmışsa tarihini düzeltin.`);
    await geri();
  });

  it("dört carinin borcu açık şüpheli tutarın altındaysa üçü yazılır, kalanı sayısıyla", async () => {
    const satirlar = [];
    for (const ad of ["Eksi Bir", "Eksi İki", "Eksi Üç", "Eksi Dört"]) {
      const C = await cari(ad, 700);
      await supheli(C, 500);
      await hareket(C, "in", "2026-10-25", 400);
      const { id } = side.db.prepare("SELECT id FROM account_entries WHERE account_id = ? AND kind = 'in'").get(C);
      const olay = side.db.prepare("SELECT id FROM fin_events WHERE src_id = ? AND status = 'active'").get(id);
      satirlar.push(["account_entries", "date", "2026-10-05", id], ...(olay ? [["fin_events", "date", "2026-10-05", olay.id]] : []));
    }
    const geri = await boz(satirlar);
    const { count, hint } = await denetim("doubtful:balance");
    assert.equal(count, 4);
    assert.match(hint, /^(?:Eksi (?:Bir|İki|Üç|Dört): borcu 300,00 TL, açık şüpheli tutarı 500,00 TL(?:; )?){3} \(ve 1 cari daha\)\. Ne yapmalı: Birden çok caride olduğu için program tek tek düzeltmeyi kabul etmez; DestekOfis desteğine başvurun\.$/);
    await geri();
  });

  it("Kural Değişikliği Farkı yalnız cari hesaplarındaysa kilidin nasıl yenileneceği yazar; yazılan yol farkı kapatır", async () => {
    const { id: C } = await must("cari", api.post(`${W}/accounts`, { name: "Deniz Er", type: "customer", registeredOn: "2026-09-01" }));
    await hareket(C, "debt", "2026-10-01", 500);
    const { id: F } = await must("fatura", api.post(`${W}/invoices`, { kind: "sale", accountId: C, issueDate: "2026-10-02", lines: satir(1000), payment: { rest: "open" } }));
    const { lines: [{ id: L }] } = await must("oku", api.get(`${W}/invoices/${F}`));
    await must("iade", api.post(`${W}/invoices`, { kind: "sale_return", accountId: C, issueDate: "2026-10-05", originalId: F, lines: satir(400, { originLineId: L }), payment: { rest: "open" } }));
    const did = await supheli(C, 500);
    const kilit = gun => must(`kilit ${gun}`, api.put("/api/admin/period-lock", { lockedUntil: gun, force: true }));
    for (const [gun, is] of [
      ["2027-01-14", () => hareket(C, "in", "2027-01-14", 800, { invoiceId: F })],
      ["2027-01-20", () => kilit("2026-12-31")],
      ["2027-02-05", () => kilit("2027-01-31")],
      ["2027-02-20", () => must("çıkar", api.post(`${W}/accounts/${C}/doubtful/${did}/release`, { date: "2027-02-20" }))],
      [BUGUN, () => hareket(C, "in", "2027-02-10", 200)],
    ]) { s.gun(gun); await is(); }
    const fark = await denetim("ledger:rule-diff");
    assert.deepEqual([fark.ok, fark.severity, fark.count, fark.relock], [false, "warning", 1, { before: "2026-12-31", lock: "2027-01-31" }]);
    assert.equal(fark.hint, "Kilitli dönemin raporları donmuş defterden okunur, değişmez; bu fark düzeltme fişiyle kapanmaz. Ne yapmalı: Yönetim › Sistem › Dönem Kilidi'nde Son Kapalı Gün'e 31.12.2026 yazıp Kilitle'ye basın, sonra yeniden 31.01.2027 yazıp Kilitle'ye basın.");
    assert.ok((await altBaslik()).startsWith(`${fark.hint} Yeni işlemler engellenmez`), "Defter Mutabakatı aynı yolu yazar");
    await kilit(fark.relock.before);
    await kilit(fark.relock.lock);
    const { ok, checks } = await must("Mutabakat Testi", api.get(`${W}/ledger/integrity`));
    assert.deepEqual([ok, checks.filter(check => !check.ok).map(check => check.code)], [true, []], "yazılan yol farkı kapattı");
  });
});
