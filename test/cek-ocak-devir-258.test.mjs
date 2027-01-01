// 2.5.8 (S-258-95 = A) — yıl daha devredilmeden 1 Ocak tarihiyle işlenmiş çek ertesi yılın devrini durdurmaz: önceki devrin yazdığı satır gününün ilk olayı sayılır. Aynı işlemler devirden SONRA yapılınca
// hep doğruydu; iki sıra aynı sonucu verir. DERS 59: önceki kod "devirden önce" sırasında 2028 devrini "Alınan Çekler" tutmuyor diye durdurur.
import assert from "node:assert/strict";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { it } from "node:test";
import { boot } from "./banka-210-ortak.mjs";
import { liveOf } from "./fixtures/devir-d4c1-ortak.mjs";
import { devret } from "./fixtures/ikiz-255-ortak.mjs";
import { islemler, saat } from "./fixtures/para-254-ortak.mjs";

const CEKLER = [
  { no: "TAHSIL", yon: "in", is: { action: "collect", method: "cash" }, son: "collected" },
  { no: "KARSILIKSIZ", yon: "in", is: { action: "bounce", method: "cash", cashForce: true }, son: "bounced" },
  { no: "CIRO", yon: "in", is: { action: "endorse" }, son: "endorsed" },
  { no: "ODENEN", yon: "out", is: { action: "pay", method: "cash", cashForce: true }, son: "paid" },
  { no: "DURAN", yon: "in", is: null, son: "portfolio" },
];

/** Beş çek Aralık'ta; dördü 1 Ocak tarihiyle işlenir (devirden önce ya da sonra); 2026 ve 2027 yılları devredilir. */
async function yurut({ once, gece = false }) {
  const s = saat("2026-12-01");
  const side = await boot({ now: s.now });
  try {
    const { companies } = side.server.app.context;
    const sirket = (await side.api.post("/api/companies", { name: "Çekli" })).data.company.id;
    const p = islemler(side.api, sirket);
    const [musteri, tedarikci] = [await p.cari("Çekli Müşteri"), await p.cari("Tedarikçi", "supplier")];
    await p.fatura(musteri, "2026-12-01", 1, { rest: "open" }, { fiyat: 4000 });
    const cekler = [];
    for (const cek of CEKLER) {
      const govde = { direction: cek.yon, instrument: "cheque", accountId: cek.yon === "in" ? musteri : tedarikci, amount: "600", issueDate: "2026-12-01", dueDate: "2026-12-31", serialNo: cek.no, bank: "Ziraat" };
      cekler.push({ ...cek, id: (await p.ok(cek.no, p.api.post(p.w("cheques"), govde))).id });
    }
    const isle = async () => {
      for (const cek of cekler) if (cek.is) await p.ok(cek.no, p.api.post(p.w(`cheques/${cek.id}/actions`), { ...cek.is, date: "2027-01-01", ...(cek.is.action === "endorse" ? { accountId: tedarikci } : {}) }));
    };
    s.gun("2027-01-03");
    if (once) await isle();
    // Yılbaşı gecesi 00.30'da yazılmış işlem: yazım anı UTC ile 31 Aralık'tadır, devrin satırının yazım anından öncedir.
    if (gece) {
      const db = new DatabaseSync(liveOf(side, sirket));
      db.exec("UPDATE cheque_events SET created_at = '2026-12-31T21:30:00.000Z' WHERE date = '2027-01-01'");
      db.close();
    }
    s.gun("2027-01-05");
    await devret(side.api, sirket);
    if (!once) await isle();
    s.gun("2028-01-05");
    await devret(side.api, sirket, "2027-12-31");
    const db = new DatabaseSync(path.join(companies.archiveDirFor(companies.get(sirket), "2027"), "destekofis.sqlite"), { readOnly: true });
    const arsiv = Object.fromEntries(db.prepare("SELECT serial_no AS no, status FROM cheques ORDER BY serial_no").all().map(row => [row.no, row.status]));
    db.close();
    const liste = await p.ok("çekler", p.api.get(p.w("cheques")));
    const bakiye = async cari => (await p.ok("cari", p.api.get(p.w(`accounts/${cari}`)))).totals.balance;
    return { arsiv, yeniYil: (liste.cheques || liste.items).map(row => `${row.serialNo} ${row.status}`).sort(), musteri: await bakiye(musteri), tedarikci: await bakiye(tedarikci), mutabakat: (await p.ok("mutabakat", p.api.get(p.w("ledger/integrity")))).ok };
  } finally {
    await side.server.close();
  }
}

it("1 Ocak tarihiyle işlenen çekler: devirden önce de sonra da yazılsa ertesi yıl aynı devredilir", { timeout: 180_000 }, async () => {
  const sonra = await yurut({ once: false });
  assert.deepEqual(sonra.arsiv, Object.fromEntries(CEKLER.map(cek => [cek.no, cek.son]).sort()), "2027 arşivinde çeklerin durumu");
  assert.equal(sonra.mutabakat, true);
  assert.deepEqual(await yurut({ once: true }), sonra, "devirden önce = devirden sonra");
  assert.deepEqual(await yurut({ once: true, gece: true }), sonra, "yılbaşı gecesi yazılmış");
});
