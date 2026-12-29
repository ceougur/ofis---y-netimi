// 2.5.7 P5 — C2'nin devredilmiş dosyası: Kasım mahsuplu, Aralık'ta KDV yok, Ocak mahsupluyken 2026 devredilir; Kasım belgesi Devri Yenile oturumunda iptal edilmek istenir.
//   NASIL BOZULUR: oturumda Ocak mahsubunu geri aldıran cümle — yeni yılın kaydı değiştiği için Bitir durur. 2.5.6'da iptal kabul ediliyor, 391'de 200 kalıyor, Bitir ön denetimde duruyordu.
//   Yazılan yollar (bu yıl iade faturası; iadesi olmayan makbuzda Devri Geri Al) sonuna kadar yürütülür, 391 / 191 kalanı 0.
import assert from "node:assert/strict";
import { after, describe, it } from "node:test";
import { previewOf } from "./fixtures/devir-d4b1-ortak.mjs";
import { at, waitJob } from "./fixtures/devir-d4b2-ortak.mjs";
import { companyLabelOf, geriAl } from "./fixtures/devir-d4c1-ortak.mjs";
import { bitir, oturum, yenileBaslat } from "./fixtures/d4c2-yenile-ortak.mjs";
import { dosyaAc, islemler } from "./fixtures/fatura-255-ortak.mjs";
import { removeTestDir } from "./helpers.mjs";

const acilan = [];
after(async () => { for (const D of acilan) await D.close().catch(() => {}); for (const root of new Set(acilan.map(D => D.yer.root))) removeTestDir(root); });
const kalan = async D => { const m = await D.mizan(); return [m["391"] ?? 0, m["191"] ?? 0]; };

/** Üç Kasım belgesi (satış, alış, makbuz), Kasım mahsuplu; Ocak'ta satış. ocakMahsuplu: devirden önce Ocak da mahsup edilir. */
async function kur({ ocakMahsuplu }) {
  const D = await dosyaAc("2026-11-20", { maxCompanies: 3 });
  acilan.push(D);
  const company = (await D.ok("şirket", D.api.post("/api/companies", { name: "Devirli", select: false }))).company.id;
  const p = islemler(D.srv.app, D.api, { adres: url => at(url, company) });
  const [M, S] = [await p.cari("Müşteri"), await p.cari("Satıcı", "supplier")];
  const satis = await p.fatura(M, "2026-11-20", { net: 1000, kdv: 20 });
  const alis = await p.fatura(S, "2026-11-20", { kind: "purchase", net: 400, kdv: 20 });
  const makbuz = await p.fatura(M, "2026-11-20", { kind: "smm", net: 100, kdv: 20 });
  D.gun("2026-12-10");
  await p.mahsup("2026-11");
  D.gun("2027-02-05");
  await p.fatura(M, "2027-01-10", { net: 2000, kdv: 20 });
  if (ocakMahsuplu) await p.mahsup("2027-01");
  const preview = await previewOf(D.api, { company, cutoff: "2026-12-31" });
  const started = await D.api.post("/api/admin/devir/uygula", { company, cutoff: "2026-12-31", option: "borc-alacak", previewId: preview.id });
  assert.equal(started.status, 200, JSON.stringify(started.data).slice(0, 600));
  assert.equal((await waitJob(D.api, started.data.id)).state, "done");
  return { D, company, p, M, S, satis, alis, makbuz };
}
const oturumda = async ({ D, company }) => {
  const job = await yenileBaslat(D.api, company);
  return { job, o: islemler(D.srv.app, D.api, { adres: url => oturum(url, company, job) }) };
};

describe("2.5.7 C2 — geçen yılın belgesinin iptali, devredilmiş dosya", { concurrency: false }, () => {
  it("Ocak devirden önce mahsuplu: oturumda iptal kapalı, kart ve ret aynı yolu yazar; bu yıl iade faturası ve Devri Geri Al yolları kalansız biter", { timeout: 120_000 }, async () => {
    const F = await kur({ ocakMahsuplu: true });
    const { D, company, p, M, S, satis, alis, makbuz } = F;
    assert.equal((await p.iptalDene(satis)).status, 404, "yeni yılın dosyasında belge yok");
    const { job, o } = await oturumda(F);
    const bas = "Bu fatura 20.11.2026 tarihli; geçen yılın faturası olduğu için iptali 31.12.2026 tarihiyle yazılır, ama Ocak 2027 KDV mahsubu yapılmış; Aralık 2026 mahsubu bundan sonra yapılamaz, iptalin KDV'si hesapta kalırdı.";
    const yol = "Ne yapmalı: Ocak 2027 mahsubu yeni yılın kaydıdır, bu oturumda geri alınmaz (alınırsa Bitir durur).";
    const iade = "Oturumu Bitir ya da Vazgeç ile kapatın, şirketin kendi ekranında bu yıl iade faturası kesin.";
    for (const [id, son] of [[satis, iade], [alis, iade], [makbuz, "Bu belge ancak devir geri alınınca iptal edilir: Yönetim › Yıl Sonu Devri'nde Devri Geri Al'ı kullanın."]]) {
      const kart = await o.oku(`invoices/${id}`);
      assert.deepEqual([kart.canCancel, kart.cancelBlock], [false, `${bas} ${yol} ${son}`]);
      const ret = await o.iptalDene(id);
      assert.deepEqual([ret.status, ret.code, ret.error], [409, "invoice-cancel-year-closed", `${bas} İptal yapılmadı, hiçbir kayıt değişmedi. ${yol} ${son}`]);
    }
    assert.equal((await D.api.post(`/api/admin/devir/yenile/${job.id}/vazgec`, {})).status, 200);
    // 1. yol: arşivdeki belgelere bu yıl iade faturası.
    D.gun("2027-03-05");
    for (const [id, kind, C, net] of [[satis, "sale_return", M, 1000], [alis, "purchase_return", S, 400]]) {
      const [{ id: originLineId }] = (await p.oku(`invoices/arsiv:2026:${id}`)).lines;
      await p.fatura(C, "2027-03-05", { kind, originalId: `arsiv:2026:${id}`, lines: [{ originLineId, name: "Hizmet", qty: 1, unitPrice: net, discountRate: 0, vatRate: 20 }] });
    }
    D.gun("2027-04-02");
    await p.mahsup("2027-03");
    assert.deepEqual(await kalan(p), [0, 0]);
    await p.mutabakat("iade yolu");
    // 2. yol: Devri Geri Al → devirden önceki dosya, orada kartın yazdığı sıra.
    assert.equal((await geriAl(D.api, { company, code: companyLabelOf({ server: { app: D.srv.app } }, company).code })).job.state, "done");
    assert.match((await p.oku(`invoices/${makbuz}`)).cancelBlock, /penceresinden Ocak 2027 mahsubunu geri alın, faturayı iptal edin, Aralık'tan başlayarak mahsupları sırayla yeniden yapın \(Aralık 2026, Ocak 2027; KDV'si kalmayan ay atlanır\)\.$/);
    await p.fisGeriAl("2027-01");
    await p.iptal(makbuz);
    for (const ay of ["2026-12", "2027-01"]) await p.mahsup(ay);
    assert.deepEqual(await kalan(p), [0, 0]);
    await p.mutabakat("Devri Geri Al yolu");
  });

  it("Ocak devirden sonra mahsup edildi: oturumda iptal olur, Aralık mahsubu yapılır, Bitir geçer; kalan 0", { timeout: 120_000 }, async () => {
    const F = await kur({ ocakMahsuplu: false });
    const { D, p, satis, alis } = F;
    await p.mahsup("2027-01");
    const { job, o } = await oturumda(F);
    assert.equal((await o.oku(`invoices/${satis}`)).canCancel, true);
    await o.iptal(satis);
    await o.iptal(alis);
    await o.mahsup("2026-12");
    const son = await bitir(D.api, job);
    assert.equal(son.state, "done", JSON.stringify(son.nedenler || son.error || son).slice(0, 900));
    assert.deepEqual(await kalan(p), [0, 0]);
    await p.mutabakat("Devri Yenile");
  });
});
