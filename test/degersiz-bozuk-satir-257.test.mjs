// 2.5.7 1.9 — İki bozuk Değersiz Alacak satırı varsa Mutabakat Testi'nin yazdığı yol ("önce bu satırları silin") çalışır: bozukluğu azaltan silme kabul edilir, yenisini yazan kayıt reddedilir.
// G14 — carinin adındaki "(S12)" uyarıda kırpılmaz.
// Bozuk satır kapının DIŞINDAN yazılır, program yeniden açılır (eski sürümden gelen dosya gibi).
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, describe, it } from "node:test";
import { boot, must } from "./banka-210-ortak.mjs";
import { saat } from "./fixtures/para-254-ortak.mjs";
import { removeTestDir } from "./helpers.mjs";

const W = "/api/workspace";

describe("2.5.7 1.9 — bozuk Değersiz satırları tek tek silinir", () => {
  const s = saat("2026-10-25");
  const kok = mkdtempSync(path.join(tmpdir(), "bozuk-257-"));
  let side;
  let api;
  const ac = async () => {
    side = await boot({ now: s.now, dataDir: path.join(kok, "veri"), backupDir: path.join(kok, "yedek") });
    api = side.api;
  };
  before(ac);
  after(async () => { await side.server.close(); removeTestDir(kok); });

  const denetim = async () => (await must("Mutabakat Testi", api.get(`${W}/ledger/integrity`))).checks.find(check => check.code === "doubtful:records");
  const cari = async (name, borc) => {
    const { id } = await must("cari", api.post(`${W}/accounts`, { name, type: "customer", registeredOn: "2026-09-01" }));
    await must("borç", api.post(`${W}/accounts/${id}/entries`, { kind: "debt", amount: String(borc), date: "2026-10-01", similarOk: true }));
    return id;
  };
  const supheli = async (C, tutar) => (await must("şüpheli", api.post(`${W}/accounts/${C}/doubtful`, { amount: String(tutar), date: "2026-10-06", reason: "other" }))).record.id;
  const degersiz = (C, did, tutar, date = "2026-10-25") => must("değersiz", api.post(`${W}/accounts/${C}/doubtful/${did}/write-off`, { amount: String(tutar), date }));
  const satirlar = C => side.db.prepare("SELECT id, source_id AS did FROM account_entries WHERE account_id = ? AND source = 'doubtful' ORDER BY rowid").all(C).map(row => ({ C, ...row }));
  const boz = async (rows, tutar) => {
    for (const [i, { id }] of rows.entries()) {
      side.db.prepare("UPDATE account_entries SET amount = ? WHERE id = ?").run(tutar + i * 10, id);
      side.db.prepare("UPDATE fin_events SET try_minor = ? WHERE type = 'doubtful_writeoff' AND src_id = ? AND status = 'active'").run((tutar + i * 10) * 100, id);
    }
    await side.server.close();
    await ac();
    assert.equal((await denetim()).ok, false, "ön koşul: bozuk satır var");
  };
  const sil = ({ C, did, id }) => api.del(`${W}/accounts/${C}/doubtful/${did}/write-offs/${id}`);
  const hepsiSilinir = async rows => {
    const kodlar = [];
    for (const row of rows) kodlar.push((await sil(row)).status);
    assert.deepEqual(kodlar, rows.map(() => 200));
    assert.deepEqual([(await denetim()).ok, (await denetim()).count], [true, 0]);
  };

  it("bir cari, iki şüpheli kaydın birer bozuk satırı: ikisi de silinir, uyarı biter", async () => {
    const C = await cari("İki Kayıtlı", 5000);
    const kayitlar = [await supheli(C, 500), await supheli(C, 500)];
    for (const did of kayitlar) await degersiz(C, did, 50);
    const rows = satirlar(C);
    await boz(rows, 600);
    assert.match((await denetim()).hint, /Ne yapmalı: önce bu satırları silin \(cari kartı → Şüpheli Alacak → kaydın Değersiz satırındaki × düğmesi\)\./);
    await hepsiSilinir(rows);
  });

  it("bir şüpheli kaydın iki bozuk satırı: ikisi de silinir", async () => {
    const C = await cari("Tek Kayıtlı", 5000);
    const did = await supheli(C, 500);
    await degersiz(C, did, 50);
    await degersiz(C, did, 50);
    const rows = satirlar(C);
    await boz(rows, 600);
    await hepsiSilinir(rows);
  });

  it("iki caride birer bozuk satır: ikisi de silinir", async () => {
    const rows = [];
    for (const ad of ["Birinci Cari", "İkinci Cari"]) {
      const C = await cari(ad, 5000);
      const did = await supheli(C, 500);
      await degersiz(C, did, 50);
      rows.push(...satirlar(C));
    }
    await boz(rows, 600);
    await hepsiSilinir(rows);
  });

  it("bozuk satır dururken YENİ bozuk satır oluşturacak kayıt yine reddedilir (aynı caride ve başka caride)", async () => {
    const A = await cari("Bozuk Duran", 1200);
    const kayitlar = [await supheli(A, 500), await supheli(A, 500)];
    const B = await cari("Sağlam Duran", 500);
    const dB = await supheli(B, 500);
    await degersiz(A, kayitlar[1], 50);
    const bozuk = satirlar(A);
    await degersiz(A, kayitlar[0], 400);
    await degersiz(B, dB, 400);
    await boz(bozuk, 505);
    const once = (await denetim()).count;
    // Değersiz satırından ÖNCEYE yazılan tahsilat o satırı kaydın kalanından büyük bırakır.
    const yaz = (C, tutar) => api.post(`${W}/accounts/${C}/entries`, { kind: "in", method: "cash", amount: String(tutar), date: "2026-10-20", similarOk: true });
    for (const C of [B, A]) {
      const res = await yaz(C, 100.5);
      assert.deepEqual([res.status, res.data.code, res.data.failures.map(item => item.code)], [409, "ledger-integrity", ["doubtful:records"]]);
    }
    assert.equal((await denetim()).count, once, "sapma büyümedi");
    await hepsiSilinir(bozuk);
  });

  it("G14: adı '(S12)' ile biten cari uyarıda tam adıyla yazılır, karar numarası yazılmaz", async () => {
    const C = await cari("Kaya Apartmanı (S12)", 400);
    const did = await supheli(C, 400);
    const { id } = side.db.prepare("SELECT id FROM fin_events WHERE type = 'doubtful_take' AND src_id = ? AND status = 'active'").get(did);
    side.db.prepare("UPDATE fin_events SET try_minor = 39900 WHERE id = ?").run(id);
    assert.equal((await denetim()).hint, "Kaya Apartmanı (S12): Şüpheli Alacağa Al başlığı yok, etkin değil ya da kayıtla uyuşmuyor. Ne yapmalı: cari kartındaki Şüpheli Alacak kaydını açıp düzeltin.");
    side.db.prepare("UPDATE fin_events SET try_minor = 40000 WHERE id = ?").run(id);
  });
});
