// 2.5.5 S-MMI-5 = A — Değersiz Alacak'ta KDV payı ve yıl sonu devri: iş emri docs/devir/2.5.5-DEVAM/fatura-2-girdi.md hücre 14, 15, 16b ve ikinci devir. Sayılar elle.
//
// NASIL BOZULUR: fatura 2026'da, değersiz 2027'de (yeni yılda fatura yok, kalemi ya da şüpheli payı var) · taksitli satışın kartı devirli (bağ yalnız arşivde) · iade devirden önce / sonra ·
//   karışık alacak · arşiv dosyası yok / bozuk · iki kez devredilmiş dosya · 2.5.4'ün GERÇEK koduyla devredilmiş dosya (arşivin şeması eski) · geçmiş yıl görünümü.
// DERS 59 — ayırt ettiği yanlış kod: yalnız canlı faturayı okuyan (hepsi 0) · yalnız canlı plans.invoice_id okuyan (16b: 0) · arşivdeki iadeyi atlayan (717,39) · yeni yılın iadesini atlayan
//   (Y: 375 yerine 428,57; kartlı iade TI) · ikinci devirde yalnız en yeni arşive bakan (0).
import assert from "node:assert/strict";
import { renameSync, writeFileSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { after, describe, it } from "node:test";
import { archiveFileOf } from "../server/lib/devir/archives.mjs";
import { previewOf } from "./fixtures/devir-d4b1-ortak.mjs";
import { at, waitJob } from "./fixtures/devir-d4b2-ortak.mjs";
import { liveOf } from "./fixtures/devir-d4c1-ortak.mjs";
import { bitir, yenileBaslat } from "./fixtures/d4c2-yenile-ortak.mjs";
import { KDV_SATIRI, degersiz } from "./fixtures/degersiz-kdv-255-ortak.mjs";
import { dosyaAc, islemler, klasor } from "./fixtures/fatura-255-ortak.mjs";
import { tagsAvailable } from "./guvenilirlik/surumler.mjs";
import { removeTestDir } from "./helpers.mjs";

const ESKI = tagsAvailable(["v2.5.4"]) ? "v2.5.4" : "";
const acilan = [];
const ac = async (...args) => { const D = await dosyaAc(...args); acilan.push(D); return D; };
after(async () => { for (const D of acilan) await D.close().catch(() => {}); for (const root of new Set(acilan.map(D => D.yer.root))) removeTestDir(root); });

const sirket = async (D, name) => { D.tik(); return (await D.ok("şirket", D.api.post("/api/companies", { name, select: false }))).company.id; };
const canli = (D, company) => liveOf({ server: { app: D.srv.app }, api: D.api }, company);
const arsiv = (D, company, yil) => archiveFileOf(path.dirname(canli(D, company)), String(yil));
/** Şirketin işlemleri; satırlar kendi veri dosyasından. */
const dosyasi = (D, company) => {
  const p = degersiz(islemler(D.srv.app, D.api, { adres: url => at(url, company) }));
  return Object.assign(p, {
    company,
    satirlar: (sql, ...args) => {
      const db = new DatabaseSync(canli(D, company), { readOnly: true });
      try {
        return db.prepare(sql).all(...args);
      } finally {
        db.close();
      }
    },
  });
};
async function devret(D, company, cutoff) {
  const preview = await previewOf(D.api, { company, cutoff });
  assert.equal(preview.state, "done", `ön izleme ${cutoff}: ${JSON.stringify(preview.error || {}).slice(0, 400)}`);
  const started = await D.api.post("/api/admin/devir/uygula", { company, cutoff, option: "borc-alacak", previewId: preview.id });
  assert.equal(started.status, 200, `devir ${cutoff}: ${started.status} ${JSON.stringify(preview.result?.onDenetim?.durdurur || started.data).slice(0, 800)}`);
  const job = await waitJob(D.api, started.data.id);
  assert.equal(job.state, "done", `devir ${cutoff}: ${JSON.stringify(job.nedenler || job.error || job).slice(0, 900)}`);
}

const GUN = "2026-11-10";
const SUP = "2026-12-01";
const ikiKalem = [{ name: "Danışmanlık", qty: 1, unitPrice: 5000, discountRate: 0, vatRate: 20 }, { name: "Yayın", qty: 1, unitPrice: 5000, discountRate: 0, vatRate: 10 }];
/** 2026'nın kayıtları. Dönüş: ad → { C, did, f }. */
async function yil2026(p) {
  p.gun(GUN);
  const o = {};
  const cari = async (ad, tutar, yaz) => {
    p.gun(GUN);
    const C = await p.cari(ad);
    const f = await yaz(C);
    p.gun(SUP);
    o[ad] = { C, f, did: await p.supheliAl(C, tutar, SUP) };
  };
  await cari("M14", 10080, C => p.fatura(C, GUN, { net: 8400, kdv: 20 }));
  await p.karsilik(o.M14.C, o.M14.did, 6000, SUP);
  await cari("Taksitli", 6000, C => p.taksitliFatura(C, GUN, "2026-12-15"));
  await cari("Karışık", 8000, async C => { await p.kayit(C, "debt", 2000, "2026-11-10"); return p.fatura(C, GUN, { net: 5000, kdv: 20, vade: "2026-11-20" }); });
  // Devirden önce iade: %20'lik kalem.
  await cari("Eski İade", 5500, async C => {
    const f = await p.fatura(C, GUN, { lines: ikiKalem });
    const kalem = (await p.oku(`invoices/${f}`)).lines.find(line => line.vatRate === 20);
    await p.fatura(C, GUN, { kind: "sale_return", originalId: f, lines: [{ originLineId: kalem.id, qty: 1 }] });
    return f;
  });
  // Devirden sonra iade edilecekler (aynı iki kalem).
  await cari("Yeni İade", 11500, C => p.fatura(C, GUN, { lines: ikiKalem }));
  await cari("Taksitli İade", 11500, C => p.fatura(C, GUN, { lines: ikiKalem, payment: { rest: "installments", installments: { count: 2, firstDue: "2026-12-15", everyMonths: 1 } } }));
  // Bir kısmı devirden önce değersiz yazılmış (eski sürüm kutuyu bilmez: o satırın payı yoktur).
  await cari("Kısmi", 6000, C => p.fatura(C, GUN, { net: 5000, kdv: 20 }));
  await cari("Borçlu", 3000, C => p.kayit(C, "debt", 3000, GUN));
  p.gun("2026-12-10");
  await p.degersiz(o.Kısmi.C, o.Kısmi.did, 3000, "2026-12-10", { vatShare: true });
  return o;
}
/** Yılın KDV'si mahsup edilmeden devir durur: Kasım (faturalar), payı olan satır yazıldıysa Aralık da. */
async function yilSonu(p) {
  p.gun("2027-01-02");
  await p.mahsup("2026-11");
  if (p.satirlar("SELECT 1 AS n FROM pragma_table_info('account_entries') WHERE name = 'vat_minor'").length) await p.mahsup("2026-12");
  p.gun("2027-01-05");
}
/** Devredilmiş yılın faturasının %20'lik kalemi yeni yılda iade edilir (arşivdeki faturaya başvuruyla). */
async function iadeEt(p, { C, f }, gun) {
  const kaynak = `arsiv:2026:${f}`;
  const kalem = (await p.oku(`invoices/${kaynak}`)).lines.find(line => line.vatRate === 20);
  return p.fatura(C, gun, { kind: "sale_return", originalId: kaynak, lines: [{ originLineId: kalem.id, qty: 1 }] });
}

for (const [ad, surum] of [["bu kodun devri", ""], ["2.5.4'ün GERÇEK koduyla devredilmiş dosya", ESKI]]) {
  describe(`Değersiz KDV payı, devirli dosya — ${ad}`, { concurrency: false, skip: ad.startsWith("2.5.4") && !ESKI ? "v2.5.4 etiketi yok" : false }, () => {
    let D;
    let p;
    let o;
    it("kurulum: 2026 kayıtları ve devir", { timeout: 300_000 }, async () => {
      const yer = klasor();
      const E = await ac("2026-11-01", { ...(surum ? { surum } : {}), yer });
      const company = await sirket(E, "Devirli");
      o = await yil2026(dosyasi(E, company));
      await yilSonu(dosyasi(E, company));
      await devret(E, company, "2026-12-31");
      if (surum) {
        await E.close();
        D = await ac("2027-01-05", { yer });
      } else D = E;
      p = dosyasi(D, company);
      D.gun("2027-02-20");
      await p.mutabakat("devirden sonra");
    });

    it("15: arşiv dosyası yok ya da bozuk — kutu kapalı, arşiv cümlesi; kutusuz yazım bugünkü gibi", async () => {
      const dosya = arsiv(D, p.company, 2026);
      const gizli = `${dosya}.gizli`;
      const { C, did } = o.M14;
      const cumle = "Alacağın faturası geçen yılın arşivinden okunamadı; KDV payı ayrılamaz.";
      renameSync(dosya, gizli);
      try {
        for (const durum of ["yok", "bozuk"]) {
          if (durum === "bozuk") writeFileSync(dosya, "bu bir veri tabanı değil".repeat(200));
          for (const kim of ["M14", "Taksitli"]) {
            const q = await p.form(o[kim].C, o[kim].did, "2027-02-20");
            assert.deepEqual([q.vatShareMinor, q.vatShareWhy], [0, cumle], `${durum} · ${kim}`);
          }
          await p.reddedilir(C, did, 1000, "2027-02-20", /^Alacağın faturası geçen yılın arşivinden okunamadı; KDV payı ayrılamaz\.$/);
        }
        const q = await p.form(o.Borçlu.C, o.Borçlu.did, "2027-02-20");
        assert.equal(q.vatShareWhy, "Bu alacak faturadan doğmadığı için KDV payı yok.", "faturasız alacakta arşive bakılmaz");
        await p.degersiz(C, did, 1000, "2027-02-20");
        assert.deepEqual(p.pay(did), [[100000, 0, ""]]);
        await p.sil2(C, did, p.satir(did));
      } finally {
        renameSync(gizli, dosya);
      }
    });

    it("14: 2026'nın faturası 20.02.2027'de değersiz — pay arşivden 1.680, Şubat 2027'nin KDV Özeti ve mahsubunda", async () => {
      const { C, did, f } = o.M14;
      await p.degersiz(C, did, 10080, "2027-02-20", { vatShare: true });
      assert.deepEqual(p.pay(did), [[1008000, 168000, JSON.stringify([{ fatura: f, tutar: 1008000, pay: 168000 }])]], "döküm asıl faturanın kimliğiyle");
      assert.deepEqual(await p.madde("2027-02-20"), ["129 B 6000", "659 B 2400", "191 B 1680", "128 A 10080"]);
      assert.deepEqual((await p.kdv("2027-02-01", "2027-02-28")).satirlar, [`Şubat 2027 · ${KDV_SATIRI} · 1680`]);
      assert.equal((await p.oku(`accounts/${C}`)).totals.balance, 0);
      await p.mutabakat("14");
    });
    it("16b: taksitli satışın kartı devirli — bağ arşivdeki karttan, pay 1.000", async () => {
      const { C, did } = o.Taksitli;
      await p.degersiz(C, did, 6000, "2027-02-20", { vatShare: true });
      assert.deepEqual(p.paylar(did), [100000], "yalnız canlı plans.invoice_id okuyan: 0");
      await p.mutabakat("16b");
    });
    it("karışık alacak ve faturasız alacak yeni yılda: 7 ve 13", async () => {
      const q = await p.form(o.Karışık.C, o.Karışık.did, "2027-02-20", "5.000,00");
      assert.deepEqual([q.vatShareMinor, q.vatShareWhy, q.vatShareNote], [50000, "", "Tutarın 2.000,00 TL'si faturadan doğmadığı için o kısma KDV payı hesaplanmadı."]);
      await p.reddedilir(o.Borçlu.C, o.Borçlu.did, 3000, "2027-02-20", /faturadan doğmadığı/);
    });
    it("6: devirden önce iade edilmiş fatura — arşivdeki iade düşülür: 500", async () => {
      const { C, did } = o["Eski İade"];
      await p.degersiz(C, did, 5500, "2027-02-20", { vatShare: true });
      assert.deepEqual(p.paylar(did), [50000], "arşivdeki iadeyi atlayan: 717,39");
    });
    it("devirden SONRA iade edilen fatura — yeni yılın iadesi düşülür: 500 (tek fatura ve taksitli satış)", async () => {
      for (const kim of ["Yeni İade", "Taksitli İade"]) {
        const { C, did } = o[kim];
        await iadeEt(p, o[kim], "2027-02-20");
        assert.equal((await p.oku(`accounts/${C}`)).totals.balance, 5500, kim);
        await p.degersiz(C, did, 5500, "2027-02-20", { vatShare: true });
        assert.deepEqual(p.paylar(did), [50000], `${kim}: yeni yılın iadesini atlayan 717,39`);
      }
      await p.mutabakat("yeni yılda iade");
    });
    it("bir kısmı geçen yıl değersiz yazılmış faturanın kalanı: 500", async () => {
      const { C, did } = o.Kısmi;
      await p.degersiz(C, did, 3000, "2027-02-20", { vatShare: true });
      assert.equal(p.paylar(did).at(-1), 50000);
      await p.mutabakat("kısmi");
    });
    it("14: Şubat mahsubuna girer; geçmiş yıl görünümünde şüpheli listesi, KDV Özeti ve mizan açılır", async () => {
      // Şubat'ın 191'i: 1.680 + 1.000 + 500 + 500 + 500 + 500 (paylar) + 1.000 + 1.000 (iadelerin KDV'si).
      assert.equal((await p.onizle("2027-02")).i, 6680);
      const g = degersiz(islemler(D.srv.app, D.api, { adres: url => `${at(url, p.company)}${at(url, p.company).includes("?") ? "&" : "?"}hofArchive=2026` }));
      const { records } = await g.oku(`accounts/${o.M14.C}/doubtful`);
      assert.deepEqual(records.map(row => [row.amountMinor, row.writeOffs.length]), [[1008000, 0]]);
      assert.deepEqual((await g.kdv("2026-01-01", "2026-12-31")).satirlar.filter(row => row.includes("Değersiz")), surum ? [] : [`Aralık 2026 · ${KDV_SATIRI} · 500`], "geçen yılın kendi payı");
      assert.equal((await g.mizan())["128"], 58580);
    });
    it("Devri Yenile: yeni yılın satırlarının payı ve dökümü aynen kalır", { timeout: 300_000 }, async () => {
      const oku = () => p.satirlar("SELECT id, vat_minor AS pay, vat_detail AS detay FROM account_entries WHERE vat_minor > 0 ORDER BY id").map(row => ({ ...row }));
      const [once, kdv] = [oku(), await p.kdv("2027-02-01", "2027-02-28")];
      assert.equal(once.length, 6);
      const son = await bitir(D.api, await yenileBaslat(D.api, p.company));
      assert.equal(son.state, "done", JSON.stringify(son.nedenler || son.error || son).slice(0, 900));
      assert.deepEqual(oku(), once);
      assert.deepEqual(await p.kdv("2027-02-01", "2027-02-28"), kdv);
      await p.mutabakat("Devri Yenile'den sonra");
    });
  });
}

// Devirden ÖNCE de Değersiz yazılmış müşteri. Devir, kalanı borç sırasının bıraktığı kalemlerle taşır (Değersiz satırı en eski borçtan düşmüş olarak); kaydın kendi borcu başka olabilir. Bu kodun devri geçen
// yılın satırlarını saklar: pay devredilmemiş dosyadaki gibi (2.5.7, S-256-9 = A). 2.5.4'ün devrinde o bilgi yok: oran farklıysa yanlış sayı yerine nedeni yazılır. DERS 59: devrin kalemlerine güvenen kod → İki Kayıt 583,33 · Borç Yaz 1.180,00 · Eşit Tutar 600,00 · Silinen İlk Satır 583,33; hep susan kod → Tek Kayıt 0 · Aynı Oran 0.
const CIKARMA = "Değersiz Alacak yazıldıktan sonra bir şüpheli alacak listeden çıkarıldığı için kalanın hangi faturadan geldiği ayrılamıyor; KDV payı yok.";
const DEVIR = "Yıl sonu devrinden önce de Değersiz Alacak yazıldığı için kalanın hangi faturadan geldiği ayrılamıyor; KDV payı yok.";
for (const [ad, surum] of [["bu kodun devri", ""], ["2.5.4'ün GERÇEK koduyla devredilmiş dosya", ESKI]]) {
  describe(`Değersiz KDV payı, devirden önce de Değersiz yazılmış — ${ad}`, { concurrency: false, skip: ad.startsWith("2.5.4") && !ESKI ? "v2.5.4 etiketi yok" : false }, () => {
    it(surum ? "oran farklıysa pay hesaplanmaz, nedeni yazılır; tek kayıtta ve aynı oranda pay doğrudur" : "oran farklıyken de pay kaydın kendi borcundan", { timeout: 300_000 }, async () => {
      const yer = klasor();
      const E = await ac("2026-11-01", { ...(surum ? { surum } : {}), yer });
      const company = await sirket(E, "Önceki Değersiz");
      let p = dosyasi(E, company);
      const o = {};
      const fatura = (C, net, kdv, vade) => p.fatura(C, GUN, { net, kdv, vade });
      const kur = async (kim, borclar, kayitlar) => {
        p.gun(GUN);
        const C = await p.cari(kim);
        await borclar(C);
        p.gun(SUP);
        o[kim] = { C, did: [] };
        for (const tutar of kayitlar) o[kim].did.push(await p.supheliAl(C, tutar, SUP));
      };
      const iki = async C => { await fatura(C, 5000, 20, "2026-11-15"); await fatura(C, 5000, 10, "2026-11-20"); };
      await kur("İki Kayıt", iki, [6000, 5500]);
      await kur("Borç Yaz", async C => { await p.kayit(C, "debt", 3000, GUN, { dueDate: "2026-12-31" }); await fatura(C, 8400, 20, "2026-11-20"); }, [10080, 3000]);
      await kur("Eşit Tutar", async C => { await fatura(C, 5500, 20, "2026-11-15"); await fatura(C, 6000, 10, "2026-11-20"); }, [6600, 6600]);
      await kur("Aynı Oran", async C => { await fatura(C, 5000, 20, "2026-11-15"); await fatura(C, 5000, 20, "2026-11-20"); }, [6000, 6000]);
      await kur("Tek Kayıt", iki, [11500]);
      await kur("Silinen İlk Satır", iki, [11500]);
      await kur("Kayıtları Kapanmış", iki, [6000, 5500]); // iki kayıt da 2026'da kapanır: yeni yıl dosyasında yoktur, 2027'de alacak yeniden şüpheliye alınır
      await kur("Yeni Borç", iki, [6000, 5500]);
      const YAZ = "2026-12-10";
      const kutu = surum ? {} : { vatShare: true };
      p.gun(YAZ);
      for (const [kim, tutar] of [["İki Kayıt", 5500], ["Borç Yaz", 3000], ["Eşit Tutar", 6600], ["Aynı Oran", 6000], ["Kayıtları Kapanmış", 5500], ["Yeni Borç", 5500]]) await p.degersiz(o[kim].C, o[kim].did[1], tutar, YAZ);
      await p.degersiz(o["Tek Kayıt"].C, o["Tek Kayıt"].did[0], 6000, YAZ, kutu);
      const { C: S, did: [s] } = o["Silinen İlk Satır"];
      await p.degersiz(S, s, 6000, YAZ);
      const ilk = p.satir(s);
      await p.degersiz(S, s, 5500, YAZ, kutu);
      await p.sil2(S, s, ilk);
      const kapanmis = o["Kayıtları Kapanmış"];
      await p.yaz("çıkar", `accounts/${kapanmis.C}/doubtful/${kapanmis.did[0]}/release`, { date: YAZ });
      await yilSonu(p);
      await devret(E, company, "2026-12-31");
      let D = E;
      if (surum) {
        await E.close();
        D = await ac("2027-01-05", { yer });
        p = dosyasi(D, company);
      }
      D.gun("2027-02-20");
      kapanmis.did[0] = await p.supheliAl(kapanmis.C, 6000, "2027-02-20");
      const yeniden = await p.form(kapanmis.C, kapanmis.did[0], "2027-02-20", "6000");
      assert.deepEqual([yeniden.vatShareMinor, yeniden.vatShareWhy], surum ? [0, CIKARMA] : [100000, ""], "Kayıtları Kapanmış"); // 2.5.8 (8. iş): BEKLENTİ BİLEREK DEĞİŞTİ — bu kodun satırı düştüğü borcu saklar
      const yeni = o["Yeni Borç"]; // 2027'nin faturası 2027'nin kaydında: devirle gelen satırların yeni günü onu susturmaz
      await p.fatura(yeni.C, "2027-02-20", { net: 5000, kdv: 20 });
      const pay = await p.form(yeni.C, await p.supheliAl(yeni.C, 6000, "2027-02-20"), "2027-02-20", "6000");
      assert.deepEqual([pay.vatShareMinor, pay.vatShareWhy], [100000, ""], "Yeni Borç");
      const beklenen = surum
        ? { "İki Kayıt": [6000, 0, DEVIR], "Borç Yaz": [10080, 0, DEVIR], "Eşit Tutar": [6600, 0, DEVIR], "Aynı Oran": [6000, 100000, ""], "Tek Kayıt": [5500, 50000, ""] } // 2.5.4'te kutu yok: silinen satırın izi dökümde kalmaz (BİLİNEN SINIR)
        : { "İki Kayıt": [6000, 100000, ""], "Borç Yaz": [10080, 168000, ""], "Eşit Tutar": [6600, 110000, ""], "Aynı Oran": [6000, 100000, ""], "Tek Kayıt": [5500, 50000, ""], "Silinen İlk Satır": [6000, 100000, ""] };
      for (const [kim, [tutar, pay, neden]] of Object.entries(beklenen)) {
        const q = await p.form(o[kim].C, o[kim].did[0], "2027-02-20", String(tutar));
        assert.deepEqual([q.vatShareMinor, q.vatShareWhy], [pay, neden], kim);
      }
      if (surum) await p.reddedilir(o["İki Kayıt"].C, o["İki Kayıt"].did[0], 6000, "2027-02-20", /^Yıl sonu devrinden önce de Değersiz Alacak yazıldığı için/);
      await p.degersiz(o["İki Kayıt"].C, o["İki Kayıt"].did[0], 6000, "2027-02-20", surum ? {} : { vatShare: true });
      await p.degersiz(o["Tek Kayıt"].C, o["Tek Kayıt"].did[0], 5500, "2027-02-20", { vatShare: true });
      assert.deepEqual([p.paylar(o["İki Kayıt"].did[0]).at(-1), p.paylar(o["Tek Kayıt"].did[0]).at(-1)], [surum ? 0 : 100000, 50000], "2.5.4 devrinde kutusuz yazım; kutulu 500,00");
      await p.mutabakat("devirden önce Değersiz");
    });
  });
}

describe("Değersiz KDV payı — ikinci devir", { concurrency: false }, () => {
  it("2026'nın faturası 2028'de değersiz: iki arşiv, aradaki yılın iadesi düşülür", { timeout: 400_000 }, async () => {
    const D = await ac("2026-11-01");
    const company = await sirket(D, "İki Devirli");
    const p = dosyasi(D, company);
    const o = await yil2026(p);
    await yilSonu(p);
    await devret(D, company, "2026-12-31");
    D.gun("2027-02-20");
    for (const kim of ["Yeni İade", "Taksitli İade"]) await iadeEt(p, o[kim], "2027-02-20");
    D.gun("2028-01-05");
    await p.mahsup("2027-02");
    await devret(D, company, "2027-12-31");
    D.gun("2028-02-21");
    const beklenen = { M14: [10080, 168000], Taksitli: [6000, 100000], "Eski İade": [5500, 50000], "Yeni İade": [5500, 50000], "Taksitli İade": [5500, 50000], Karışık: [8000, 100000] };
    for (const [kim, [tutar, pay]] of Object.entries(beklenen)) {
      await p.degersiz(o[kim].C, o[kim].did, tutar, "2028-02-21", { vatShare: true });
      assert.deepEqual(p.paylar(o[kim].did), [pay], kim);
    }
    assert.equal((await p.mizan())["191"], 5180);
    await p.mutabakat("ikinci devir");
  });
});
