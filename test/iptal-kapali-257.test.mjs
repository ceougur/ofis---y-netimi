// 2.5.7 P5 — İptal Et kesin reddedilecekse düğmenin yanında yazar; yazılan yol çalışır.
//   B9   Kilitli aydaki fatura: pencere "ters kayıt yazılır" deyip sonra reddediyordu.
//   B10  Geçen yılın mahsuplu belgesinde Ocak da mahsup edildiyse cümle iki ayı, geri alma sırasıyla söyler.
//   C2   Kasım mahsuplu, Aralık mahsupsuz, Ocak mahsuplu: Şubat'ta iptal Aralık'a yazılıyor, Aralık'a artık mahsup yapılamadığı için KDV'nin 200'ü 391'de kalıyordu (S-255-1 = A'nın eksiği).
import assert from "node:assert/strict";
import { after, describe, it } from "node:test";
import { dosyaAc } from "./fixtures/fatura-255-ortak.mjs";
import { removeTestDir } from "./helpers.mjs";

const acilan = [];
const ac = async gun => { const D = await dosyaAc(gun); acilan.push(D); return D; };
after(async () => { for (const D of acilan) await D.close().catch(() => {}); for (const root of new Set(acilan.map(D => D.yer.root))) removeTestDir(root); });
const bakiye = async (D, kod) => (await D.oku("ledger")).trial.accounts.find(row => row.code === kod)?.balance || 0;
const MAHSUP = "Raporlar › KDV Özeti'nde “KDV Mahsup Fişi Oluştur” penceresinden";

describe("2.5.7 — İptal Et kapalıysa nedeni ve çalışan yolu önceden yazar", () => {
  it("B9: kilitli aydaki faturada düğme kapalı, neden yazılı; kilit açılınca iptal olur", async () => {
    const D = await ac("2026-02-10");
    const f = await D.fatura(await D.cari("Müşteri"), "2026-02-10", { net: 1000, kdv: 20 });
    D.gun("2026-03-05");
    const oku = async () => { const doc = await D.oku(`invoices/${f}`); return [doc.canCancel, doc.cancelBlock]; };
    assert.deepEqual(await oku(), [true, ""]);
    await D.kilit("2026-02-28");
    assert.deepEqual(await oku(), [false, "Belge 10.02.2026 tarihli; 28.02.2026 ve öncesi kilitli dönem. İptal için dönem kilidi açılmalı."]);
    assert.equal((await D.iptalDene(f)).status, 409, "sunucu yine reddeder");
    await D.kilit("");
    await D.iptal(f);
  });

  it("B10: Aralık ve Ocak mahsupluyken cümle iki ayı geri alma sırasıyla yazar; o sırayla iptal olur", async () => {
    const D = await ac("2026-11-20");
    const M = await D.cari("Müşteri");
    const f = await D.fatura(M, "2026-11-20", { net: 1000, kdv: 20 });
    D.gun("2026-12-10");
    await D.mahsup("2026-11");
    await D.fatura(M, "2026-12-10", { net: 3000, kdv: 20 });
    D.gun("2027-01-10");
    await D.mahsup("2026-12");
    const cumleler = async () => { const doc = await D.oku(`invoices/${f}`); return [doc.canCancel, doc.cancelBlock, doc.deleteBlock]; };
    const bas = "Bu fatura 20.11.2026 tarihli; geçen yılın faturası olduğu için iptali 31.12.2026 tarihiyle yazılır, ama Aralık 2026 KDV mahsubu yapılmış.";
    const sil = "Bu belge Kasım 2026 KDV'sine girdi ve o ayın KDV mahsubu yapıldı; silinmez.";
    const tek = `Ne yapmalı: ${MAHSUP} Aralık 2026 mahsubunu geri alın, faturayı iptal edin, mahsubu yeniden yapın; ya da bu yıl iade faturası kesin.`;
    assert.deepEqual(await cumleler(), [false, `${bas} ${tek}`, `${sil} ${tek}`]);
    await D.fatura(M, "2027-01-10", { net: 2000, kdv: 20 });
    D.gun("2027-02-05");
    await D.mahsup("2027-01");
    const iki = `Ne yapmalı: ${MAHSUP} Ocak 2027 ve Aralık 2026 mahsuplarını bu sırayla geri alın, faturayı iptal edin, mahsupları yeniden yapın; ya da bu yıl iade faturası kesin.`;
    assert.deepEqual(await cumleler(), [false, `${bas} ${iki}`, `${sil} ${iki}`]);
    const ret = await D.iptalDene(f);
    assert.deepEqual([ret.status, ret.code, ret.data.error], [409, "invoice-cancel-year-closed", `${bas} İptal yapılmadı, hiçbir kayıt değişmedi. ${iki}`]);
    await D.fisGeriAl("2027-01");
    await D.fisGeriAl("2026-12");
    await D.iptal(f);
    await D.mahsup("2026-12");
    await D.mahsup("2027-01");
    assert.equal(await bakiye(D, "391"), 0, "yazılan yol 391'i kapatır");
    await D.mutabakat("B10");
  });

  it("C2: Aralık mahsupsuz, Ocak mahsupluyken geçen yılın faturası iptal edilmez; yazılan yolla KDV hesapta kalmaz", async () => {
    const D = await ac("2026-11-20");
    const M = await D.cari("Müşteri");
    const f = await D.fatura(M, "2026-11-20", { net: 1000, kdv: 20 });
    const kdvsiz = await D.fatura(M, "2026-11-20", { net: 500, kdv: 0 });
    D.gun("2026-12-10");
    await D.mahsup("2026-11");
    D.gun("2027-01-10");
    await D.fatura(M, "2027-01-10", { net: 2000, kdv: 20 });
    D.gun("2027-02-05");
    await D.mahsup("2027-01");
    const ret = await D.iptalDene(f);
    assert.deepEqual([ret.status, ret.code], [409, "invoice-cancel-year-closed"]);
    assert.equal(ret.data.error, `Bu fatura 20.11.2026 tarihli; geçen yılın faturası olduğu için iptali 31.12.2026 tarihiyle yazılır, ama Ocak 2027 KDV mahsubu yapılmış; Aralık 2026 mahsubu bundan sonra yapılamaz, iptalin KDV'si hesapta kalırdı. İptal yapılmadı, hiçbir kayıt değişmedi. Ne yapmalı: ${MAHSUP} Ocak 2027 mahsubunu geri alın, faturayı iptal edin, mahsubu yeniden yapın; ya da bu yıl iade faturası kesin.`);
    assert.equal(await bakiye(D, "391"), 0);
    // KDV'si olmayan belge hiçbir ayın KDV'sini değiştirmez: iptali bugünkü gibi olur.
    await D.iptal(kdvsiz);
    await D.fisGeriAl("2027-01");
    await D.iptal(f);
    for (const ay of ["2026-12", "2027-01"]) if ((await D.onizle(ay)).allowed !== false) await D.mahsup(ay);
    assert.equal(await bakiye(D, "391"), 0, "iptalden sonra 391'de tutar kalmaz");
    await D.mutabakat("C2");
  });
});
