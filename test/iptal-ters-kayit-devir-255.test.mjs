// 2.5.5 S-MMI-1 / S-255-1 / S-255-2 = A — iptal ters kaydı ve yıl sonu devri (iş emri hücre 8, 12, ikinci devir).
//
// NASIL BOZULUR: Aralık faturası Ocak'ta iptal edilip devredilir (ters kaydı Ocak'a yazan: devir durur; iptali cari toplamına sayan: yeni yıl kartında fazladan 'Borç / Alacak Toplamı') ·
//   devredilmiş yılın faturası Devri Yenile oturumunda iptal edilir (bugünün tarihi: Bitir durur) — bu kodun devri VE 2.5.4'ün gerçek koduyla devredilmiş dosya · dönemi Ocak'a bırakılmış alış iptali · ikinci devir.
// KÂHİN (ders 5): sayılar iş emrinden elle; ayrıca iptal edilen faturayı HİÇ görmemiş ikiz şirketin kendi devri.
import assert from "node:assert/strict";
import { after, describe, it } from "node:test";
import { previewOf } from "./fixtures/devir-d4b1-ortak.mjs";
import { at, readAll, waitJob } from "./fixtures/devir-d4b2-ortak.mjs";
import { liveOf } from "./fixtures/devir-d4c1-ortak.mjs";
import { acilislar, bitir, oturum, yenileBaslat } from "./fixtures/d4c2-yenile-ortak.mjs";
import { dosyaAc, islemler, klasor } from "./fixtures/fatura-255-ortak.mjs";
import { tagsAvailable } from "./guvenilirlik/surumler.mjs";
import { removeTestDir } from "./helpers.mjs";

const ESKI = tagsAvailable(["v2.5.4"]) ? "v2.5.4" : "ace3aad17";
const acilan = [];
const ac = async (...args) => { const D = await dosyaAc(...args); acilan.push(D); return D; };
after(async () => { for (const D of acilan) await D.close().catch(() => {}); for (const root of new Set(acilan.map(D => D.yer.root))) removeTestDir(root); });
const yan = D => ({ server: { app: D.srv.app }, api: D.api });
const canli = (D, company) => liveOf(yan(D), company);
const sirket = async (D, name) => { D.tik(); return (await D.ok("şirket", D.api.post("/api/companies", { name, select: false }))).company.id; };
const dosyasi = (D, company) => Object.assign(islemler(D.srv.app, D.api, { adres: url => at(url, company) }), { company });

async function devret(D, company, cutoff = "2026-12-31") {
  const preview = await previewOf(D.api, { company, cutoff });
  assert.equal(preview.state, "done", `ön izleme ${cutoff}: ${JSON.stringify(preview.error || {}).slice(0, 400)}`);
  const started = await D.api.post("/api/admin/devir/uygula", { company, cutoff, option: "borc-alacak", previewId: preview.id });
  assert.equal(started.status, 200, `devir ${cutoff}: ${started.status} ${JSON.stringify(preview.result?.onDenetim?.durdurur || started.data).slice(0, 800)}`);
  const job = await waitJob(D.api, started.data.id);
  assert.equal(job.state, "done", `devir ${cutoff}: ${JSON.stringify(job.nedenler || job.error || job).slice(0, 900)}`);
  return preview.result.plan;
}
const devirSatirlari = (D, company) => readAll(canli(D, company), "SELECT kind, amount, note FROM account_entries WHERE devir_run <> '' ORDER BY rowid").map(row => `${row.kind} ${row.amount} ${row.note.replace(/FIS\d+/, "FIS")}`);

/** 05.12 satış 1.000 + 200; iptalli: 28.12 satış 5.000 + 1.000 (ikizde hiç kesilmez). */
async function aralik(p, D, { iptalli = true } = {}) {
  D.gun("2026-12-05");
  const M = await p.cari("Müşteri");
  await p.fatura(M, "2026-12-05", { net: 1000, kdv: 20, vade: "2027-01-10" });
  D.gun("2026-12-28");
  return { M, b: iptalli ? await p.fatura(M, "2026-12-28", { net: 5000, kdv: 20, vade: "2027-01-20" }) : "" };
}

describe("İptal ters kaydı ve devir", { concurrency: false }, () => {
  it("8: 28.12 faturası 03.01'de iptal, Aralık mahsubu, devir — yeni yıl kartı iptalli faturayı hiç görmemiş ikizle aynı", { timeout: 300_000 }, async () => {
    const D = await ac("2026-12-01", { maxCompanies: 3 });
    const A = dosyasi(D, await sirket(D, "İptalli"));
    const B = dosyasi(D, await sirket(D, "İkiz"));
    const { M, b } = await aralik(A, D);
    // Ayrı cari: Aralık alışı, KDV dönemi Ocak 2027; 03.01'de iptal (asıl ve ters kaydın KDV'si aynı döneme, net 0). Müşteride iptal edilen satıştan iade de var.
    const S = await A.cari("Satıcı", "supplier");
    const alis = await A.fatura(S, "2026-12-28", { kind: "purchase", net: 2000, kdv: 20, vatPeriod: "2027-01" });
    D.gun("2026-12-05");
    const ikiz = await aralik(B, D, { iptalli: false });
    await B.cari("Satıcı", "supplier");
    D.gun("2027-01-03");
    await A.iptal(b);
    await A.iptal(alis);
    for (const p of [A, B]) {
      await p.mahsup("2026-12");
      assert.equal((await p.fisler())[0].payableMinor, 20000, "mahsup 200 (iptal gününü yazan: 1.200)");
      await devret(D, p.company);
    }
    assert.deepEqual(devirSatirlari(D, A.company), devirSatirlari(D, B.company), "§3.12 yoksa 7.200 / 6.000 toplam satırları");
    assert.ok(!devirSatirlari(D, A.company).some(row => /Toplamı/.test(row)), JSON.stringify(devirSatirlari(D, A.company)));
    assert.deepEqual(acilislar(canli(D, A.company)), acilislar(canli(D, B.company)), "bütün açılışlar ikizle aynı");
    D.gun("2027-01-05");
    for (const [p, C] of [[A, M], [B, ikiz.M]]) {
      assert.equal((await p.oku(`accounts/${C}`)).totals.balance, 1200);
      assert.equal((await p.mizan())["360"], -200);
      const ocak = await p.kdv("2027-01-01", "2027-01-31");
      assert.equal(ocak.ozet["İndirilecek KDV (191) (İadeler Düşülmüş)"], 0, "dönemi Ocak'a bırakılıp iptal edilen alış yeni yılın KDV'sine girmez");
      await p.mutabakat("devirden sonra");
    }
  });

  /** Devri Yenile oturumunda Aralık faturasının iptali. */
  async function yenile(D, company, b, M) {
    const p = dosyasi(D, company);
    assert.equal((await p.oku(`accounts/${M}`)).totals.balance, 7200, "devirden sonra");
    assert.equal((await p.mizan())["360"], -1200);
    const job = await yenileBaslat(D.api, company);
    const o = islemler(D.srv.app, D.api, { adres: url => oturum(url, company, job) });
    const ret = await o.iptalDene(b);
    assert.deepEqual([ret.status, ret.code], [409, "invoice-cancel-year-closed"], ret.error);
    assert.match(ret.error, /31\.12\.2026 tarihiyle yazılır, ama Aralık 2026 KDV mahsubu yapılmış/);
    await o.fisGeriAl("2026-12");
    await o.iptal(b);
    await o.mahsup("2026-12");
    assert.equal((await o.fisler()).find(row => row.status === "active").payableMinor, 20000);
    const son = await bitir(D.api, job);
    assert.equal(son.state, "done", `Bitir (bugünün tarihiyle yazan: durur): ${JSON.stringify(son.nedenler || son.error || son).slice(0, 900)}`);
    assert.equal((await p.oku(`accounts/${M}`)).totals.balance, 1200, "yeni yıl cari (önce 7.200)");
    assert.equal((await p.mizan())["360"], -200, "vergi açılışı 360 (önce 1.200)");
    assert.ok(!devirSatirlari(D, company).some(row => /Toplamı/.test(row)), JSON.stringify(devirSatirlari(D, company)));
    await p.mutabakat("Devri Yenile'den sonra");
  }

  it("12: bu kodun devri — Devri Yenile oturumunda 28.12 iptal, mahsup yenilenir, Bitir", { timeout: 300_000 }, async () => {
    const D = await ac("2026-12-01");
    const company = await sirket(D, "Yenilenen");
    const p = dosyasi(D, company);
    const { M, b } = await aralik(p, D);
    D.gun("2027-01-02");
    await p.mahsup("2026-12");
    await devret(D, company);
    D.gun("2027-01-05");
    await yenile(D, company, b, M);
  });

  it("12: 2.5.4'ün GERÇEK koduyla devredilmiş dosya — arşivde iptal günü sütunu yokken oturumda iptal ve Bitir", { timeout: 300_000 }, async () => {
    const yer = klasor();
    const E = await ac("2026-12-01", { surum: ESKI, yer });
    const company = await sirket(E, "Eski Devirli");
    const e = dosyasi(E, company);
    const { M, b } = await aralik(e, E);
    const eskiIptal = await e.fatura(M, "2026-12-28", { net: 40, kdv: 20 });
    await e.iptal(eskiIptal);
    E.gun("2027-01-02");
    await e.mahsup("2026-12");
    await devret(E, company);
    await E.close();
    const D = await ac("2027-01-05", { yer });
    // Devredilmiş yılın faturasına bu yıl iade: arşiv, sütunu olmayan şemayla salt okunur okunur (INVOICE_SQL).
    const p = dosyasi(D, company);
    const iade = await D.ok("iade edilebilir (arşiv)", D.api.get(p.w(`invoices/arsiv:2026:${b}`)));
    assert.ok(iade.lines?.length, "arşiv faturası okunur");
    // Geçmiş yıl görünümü (2.5.4'ün arşivi, sütun yok): iptal edilmiş belgenin kartı ve iptali okuyan bütün raporlar açılır; 2.5.4'ün iptali defterde yoktur.
    const g = islemler(D.srv.app, D.api, { adres: url => `${at(url, company)}&hofArchive=2026` });
    const kart = await g.oku(`invoices/${eskiIptal}`);
    assert.equal(kart.status, "cancelled");
    assert.deepEqual((await g.kdv("2026-12-01", "2026-12-31")).satirlar.filter(row => /İptal/.test(row)), []);
    assert.deepEqual((await g.yevmiye("2026-12-01", "2026-12-30")).map(row => row[1]), ["Satış faturası", "Satış faturası"]);
    await g.rapor("stopaj-tevkifat", "from=2026-01-01&to=2026-12-31");
    await g.rapor("buyuk-defter", "from=2026-01-01&to=2026-12-31&glAccount=191");
    assert.equal((await g.oku("financial-statements/income-statement?from=2026-01-01&to=2026-12-31")).subtotals.netSatislar, 600000);
    await yenile(D, company, b, M);
  });

  it("ikinci devir: 2027'de iptal edilen fatura 2028'e geçmez; toplam satırı yok, sayılar ikizle aynı", { timeout: 300_000 }, async () => {
    const D = await ac("2026-12-01", { maxCompanies: 3 });
    const A = dosyasi(D, await sirket(D, "İptalli"));
    const B = dosyasi(D, await sirket(D, "İkiz"));
    const C = {};
    for (const p of [A, B]) {
      D.gun("2026-12-05");
      C[p.company] = (await aralik(p, D, { iptalli: false })).M;
      D.gun("2027-01-02");
      await p.mahsup("2026-12");
      await devret(D, p.company);
    }
    D.gun("2027-05-03");
    const f = await A.fatura(C[A.company], "2027-05-03", { net: 3000, kdv: 20 });
    D.gun("2028-01-03");
    await A.iptal(f);
    assert.equal(readAll(canli(D, A.company), "SELECT cancel_date AS d FROM invoices WHERE id = ?", f)[0].d, "2027-12-31");
    for (const ay of ["2027-05", "2027-12"]) await A.mahsup(ay);
    for (const p of [A, B]) await devret(D, p.company, "2027-12-31");
    const cari = p => devirSatirlari(D, p.company);
    assert.deepEqual(cari(A), cari(B));
    for (const p of [A, B]) {
      assert.equal((await p.oku(`accounts/${C[p.company]}`)).totals.balance, 1200);
      await p.mutabakat("ikinci devir");
    }
  });
});
