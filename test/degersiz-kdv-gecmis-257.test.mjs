// 2.5.7 1.11 (S-256-9 = A) — Değersiz Alacak'ın KDV payı, müşteriye devirden ÖNCE de Değersiz yazılmışken: devredilmiş dosya devredilmemiş ikizle aynı payı verir. Sayılar elle.
//
// NASIL BOZULUR: ödenmiş başka oranlı fatura / ödenmiş Borç Yaz / küçük fatura (kuruş yuvarlaması) · aynı günlü iki kayıttan ilki kapanmış · çıkarılıp yeniden alınmış kayıt · iki devir · arşiv
//   okunamıyor · silinmiş satır geri yüklenirken geçen yıl alınmış pay · Değersiz'den sonra şüpheliden çıkarma, geriye tarihli kayıt / borç ve geri yükleme (satır başka borca kayar) · önce çıkarılmış kaydın sonradan silinmesi (kaymaz).
// DERS 59 (beklenen ↔ yanlış kod): İlk Kayıt Kapanmış 500 ↔ 0 (kayıt sırası arşivden okunmuyor) · Ödenmiş Fatura 1.000 ↔ 0 (susan eski kod) · Arşiv 0 ↔ 227,27 (okunamayan yılı "satır yok" sayan) ·
//   2.5.8 (8. iş) — BEKLENTİ BİLEREK DEĞİŞTİ: bu kodun yazdığı satır düştüğü borcu saklar; susan Çıkarılan, Çıkarılan Kutulu, Silinen Kayıt 1.000, Geriye Kayıt 500, Aradayken Yazılan 583,33. 2.5.6'nın yazdığı
//   satırda döküm yoktur: o dosyada susma olduğu gibi.
//   S-258-120 = A (01.01.2027) — BEKLENTİ BİLEREK DEĞİŞTİ: tutarı faturasının açığına kuruşu kuruşuna eşit kayıt o faturadandır. Aradayken Yazılan 583,33 → 1.000 (6.000'lik kaydın kendi faturası), Çıkarılıp Silinen
//   583,33 → 318,18 (5.500'lük kaydın: 3.500 × 500 ÷ 5.500), Geriye Borç susma → 500; Aynı Oran, Kutulu 666,67 → 666,66 (ilk 1.000 de aynı faturadan: 166,67'yle birlikte 833,33). Susmayı Geriye Borç, Uymayan tutar.
//   Kayıttan sonra doğan borç kaydın sayılmaz: Geriye Borç 2.5.6'nın dökümsüz satırında da susma → 500 (1.500 − 1.000).
//   Geriye Kayıt 0 ↔ 916,67 · Geriye Borç 0 ↔ 878,78 · Aradayken Yazılan 0 ↔ 1.000 · Çıkarılıp Silinen 583,33 ↔ 0 (boş yere susan) · Çıkarılan 0 ↔ 583,33, kutulu 83,33, aynı oranlı 500 · Geri Yükle ret ↔ 1.000'lik KDV'den 1.500 pay.
import assert from "node:assert/strict";
import { renameSync, writeFileSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { after, describe, it } from "node:test";
import { archiveFileOf } from "../server/lib/devir/archives.mjs";
import { previewOf } from "./fixtures/devir-d4b1-ortak.mjs";
import { at, waitJob } from "./fixtures/devir-d4b2-ortak.mjs";
import { liveOf } from "./fixtures/devir-d4c1-ortak.mjs";
import { degersiz } from "./fixtures/degersiz-kdv-255-ortak.mjs";
import { dosyaAc, islemler, klasor } from "./fixtures/fatura-255-ortak.mjs";
import { tagsAvailable } from "./guvenilirlik/surumler.mjs";
import { removeTestDir } from "./helpers.mjs";

const CIKARMA = "Değersiz Alacak yazıldıktan sonra bir şüpheli alacak listeden çıkarıldığı için kalanın hangi faturadan geldiği ayrılamıyor; KDV payı yok.";
const EKLENEN = "Değersiz Alacak yazıldıktan sonra daha eski tarihli bir şüpheli alacak ya da borç eklendiği için kalanın hangi faturadan geldiği ayrılamıyor; KDV payı yok.";
const ARSIV = "Geçen yılın Değersiz Alacak satırları arşivden okunamadı; KDV payı ayrılamaz.";
const FATURA = "2026-11-10";
const SUP = "2026-12-01";
const YAZ = "2026-12-10";
const YENI = "2027-02-20";
const kutu = { vatShare: true };
const acilan = [];
after(async () => { for (const D of acilan) await D.close().catch(() => {}); for (const root of new Set(acilan.map(D => D.yer.root))) removeTestDir(root); });

for (const [ad, surum] of [["bu kodun devri", ""], ["2.5.6'nın GERÇEK koduyla devredilmiş dosya", "v2.5.6"]]) {
  describe(`2.5.7 1.11 — ${ad}`, { concurrency: false, skip: surum && !tagsAvailable([surum]) ? `${surum} etiketi yok` : false }, () => {
    let D;
    let p;
    const o = { devirli: {}, ikiz: {} };
    const her = async f => { for (const dosya of ["devirli", "ikiz"]) await f(p[dosya], o[dosya], dosya); };
    const ac = async (...args) => { D = await dosyaAc(...args); acilan.push(D); };
    const canli = company => liveOf({ server: { app: D.srv.app }, api: D.api }, company);
    let company;
    const dosyasi = id => {
      const q = degersiz(islemler(D.srv.app, D.api, { adres: url => at(url, id) }));
      q.satirlar = (sql, ...args) => { const db = new DatabaseSync(canli(id), { readOnly: true }); try { return db.prepare(sql).all(...args); } finally { db.close(); } };
      return q;
    };
    const bagla = () => { p = { devirli: dosyasi(company), ikiz: dosyasi("sirket-001") }; };
    const devret = async cutoff => {
      const preview = await previewOf(D.api, { company, cutoff });
      const started = await D.api.post("/api/admin/devir/uygula", { company, cutoff, option: "borc-alacak", previewId: preview.id });
      assert.equal(started.status, 200, JSON.stringify(preview.result?.onDenetim?.durdurur || started.data).slice(0, 800));
      const job = await waitJob(D.api, started.data.id);
      assert.equal(job.state, "done", JSON.stringify(job.nedenler || job.error || job).slice(0, 800));
    };
    /** Devirli ve ikiz aynı: [pay, neden]. */
    const sorulur = async (kim, i, tutar, gun, beklenen) => her(async (q, x, dosya) => {
      const r = await q.form(x[kim].C, x[kim].did[i], gun, String(tutar));
      assert.deepEqual([r.vatShareMinor, r.vatShareWhy], beklenen, `${kim} · ${dosya}`);
    });

    it("kurulum: 2026 kayıtları, Değersiz satırları, devir; 2027'de çıkarma ve yeni alacak", { timeout: 120_000 }, async () => {
      const yer = klasor();
      await ac("2026-11-01", { ...(surum ? { surum } : {}), yer });
      D.tik();
      company = (await D.ok("şirket", D.api.post("/api/companies", { name: "Devirli", select: false }))).company.id;
      bagla();
      const fatura = (q, C, net, kdv, vade) => q.fatura(C, FATURA, { net, kdv, vade });
      const iki = async (q, C) => { await fatura(q, C, 5000, 20, "2026-11-15"); await fatura(q, C, 5000, 10, "2026-11-20"); }; // 6.000 (%20) + 5.500 (%10)
      const es = async (q, C) => { await fatura(q, C, 5000, 20, "2026-11-15"); await fatura(q, C, 5000, 20, "2026-11-20"); };
      const kur = {
        "Ödenmiş Fatura": [async (q, C) => { const f = await fatura(q, C, 1000, 10, "2026-11-12"); await q.kayit(C, "in", 1100, FATURA, { invoiceId: f }); await es(q, C); }, [6000, 6000]],
        "Ödenmiş Borç Yaz": [async (q, C) => { await q.kayit(C, "debt", 500, FATURA, { dueDate: FATURA }); await q.kayit(C, "in", 500, FATURA); await es(q, C); }, [6000, 6000]],
        "Küçük Fatura": [async (q, C) => { const f = await fatura(q, C, 150.02, 20, "2026-11-12"); await q.kayit(C, "in", 180.02, FATURA, { invoiceId: f }); await es(q, C); }, [6000, 6000]],
        "İlk Kayıt Kapanmış": [iki, [6000, 5500]],
        "Yeniden Alınmış": [iki, [11500]],
        Çıkarılan: [iki, [6000, 5500]],
        "Çıkarılan Kutulu": [iki, [6000, 5500]],
        "Çıkarılan Aynı Oran": [es, [6000, 6000]],
        "Aynı Oran, Kutusuz": [es, [6000, 6000]],
        "Aynı Oran, Kutulu": [es, [4000, 2000, 6000]],
        "Silinen Kayıt": [iki, [6000, 5500]],
        "Ters Sıra": [iki, [6000, 5500]],
        "Önceki Kayıt": [iki, [6000, 2500, 3000]],
        "Geri Yükle": [iki, [11500]],
        "Kapanmış Borç": [(q, C) => q.kayit(C, "debt", 3000, FATURA, { dueDate: "2026-11-12" }), [3000]],
        "İki Devir": [iki, [6000, 5500]],
        "Geriye Kayıt": [iki, [6000]],
        "Sonraki Kayıt": [iki, [6000]],
        "Sonraki Kayda Borç": [iki, [6000]],
        "Geriye Borç": [iki, [11500]],
        "Geriye Borç, Uymayan": [iki, [10000]],
        "Geriye Borç, Sonraki Vade": [iki, [11500]],
        "Çıkarılıp Silinen": [iki, [6000, 5500]],
        "Silinip Dönen": [iki, [6000, 5500]],
        "Aradayken Yazılan": [iki, [6000, 5500]],
      };
      D.gun(FATURA);
      await her(async (q, x) => { for (const [kim, [borc]] of Object.entries(kur)) { x[kim] = { C: await q.cari(kim), did: [] }; await borc(q, x[kim].C); } });
      D.gun(SUP);
      await her(async (q, x) => { for (const [kim, [, kayitlar]] of Object.entries(kur)) for (const tutar of kayitlar) x[kim].did.push(await q.supheliAl(x[kim].C, tutar, SUP)); });
      const yenidenAl = async (q, k, i, tutar, gun) => { await q.yaz("çıkar", `accounts/${k.C}/doubtful/${k.did[i]}/release`, { date: gun }); k.did[i] = await q.supheliAl(k.C, tutar, gun); };
      D.gun("2026-12-05");
      const kayitSil = (q, k) => q.yaz("kaydı sil", `accounts/${k.C}/doubtful/${k.did[0]}`, undefined, "del");
      const kayitDonsun = async (q, kim) => {
        const items = await D.ok("Silinenler", D.api.get(q.w("").replace("/workspace/", "/admin/trash")));
        D.tik();
        await D.ok("kaydı geri yükle", D.api.post(q.w("").replace("/workspace/", "/admin/trash/restore"), { id: items.find(item => item.kind === "doubtful" && item.title === kim).id }));
      };
      await her(async (q, x) => {
        await yenidenAl(q, x["Yeniden Alınmış"], 0, 11500, "2026-12-05");
        const k = x["Çıkarılıp Silinen"];
        await q.yaz("çıkar", `accounts/${k.C}/doubtful/${k.did[0]}/release`, { date: "2026-12-05" });
        await kayitSil(q, x["Aradayken Yazılan"]);
      });
      D.gun(YAZ);
      await her(async (q, x) => {
        for (const [kim, i, tutar, ek] of [["Ödenmiş Fatura", 1, 6000], ["Ödenmiş Borç Yaz", 1, 6000], ["Küçük Fatura", 1, 6000], ["İlk Kayıt Kapanmış", 0, 6000, kutu], ["Yeniden Alınmış", 0, 6000, kutu], ["Çıkarılan", 1, 5500], ["Çıkarılan Kutulu", 1, 5500, kutu],
          ["Çıkarılan Aynı Oran", 1, 3000, kutu], ["Aynı Oran, Kutusuz", 1, 6000], ["Aynı Oran, Kutulu", 1, 1000, kutu], ["Silinen Kayıt", 1, 5500], ["Ters Sıra", 0, 6000], ["Önceki Kayıt", 2, 3000], ["Geri Yükle", 0, 3000, kutu], ["Kapanmış Borç", 0, 3000], ["İki Devir", 1, 5500],
          ["Geriye Kayıt", 0, 6000], ["Sonraki Kayıt", 0, 6000], ["Sonraki Kayda Borç", 0, 6000], ["Geriye Borç", 0, 6000], ["Geriye Borç, Uymayan", 0, 6000], ["Geriye Borç, Sonraki Vade", 0, 6000], ["Çıkarılıp Silinen", 1, 2000], ["Silinip Dönen", 1, 5500], ["Aradayken Yazılan", 1, 5500]]) await q.degersiz(x[kim].C, x[kim].did[i], tutar, YAZ, ek);
      });
      D.gun("2026-12-12");
      await her(async (q, x) => {
        const k = x["Silinen Kayıt"];
        await kayitSil(q, k);
        k.did[0] = await q.supheliAl(k.C, 6000, "2026-12-12");
        x["Geriye Kayıt"].did.push(await q.supheliAl(x["Geriye Kayıt"].C, 5500, "2026-11-25"));
        x["Sonraki Kayıt"].did.push(await q.supheliAl(x["Sonraki Kayıt"].C, 5500, "2026-12-12"));
        await q.kayit(x["Sonraki Kayda Borç"].C, "debt", 5000, FATURA, { dueDate: "2026-11-17" });
        x["Sonraki Kayda Borç"].did.push(await q.supheliAl(x["Sonraki Kayda Borç"].C, 10500, "2026-12-12"));
        for (const kim of ["Geriye Borç", "Geriye Borç, Uymayan"]) await q.kayit(x[kim].C, "debt", 5000, FATURA, { dueDate: "2026-11-11" });
        await q.kayit(x["Geriye Borç, Sonraki Vade"].C, "debt", 5000, FATURA, { dueDate: "2026-12-30" });
        await kayitSil(q, x["Çıkarılıp Silinen"]);
        await kayitSil(q, x["Silinip Dönen"]);
        for (const kim of ["Silinip Dönen", "Aradayken Yazılan"]) await kayitDonsun(q, kim);
      });
      D.gun("2027-01-02");
      await her(async q => { await q.mahsup("2026-11"); await q.mahsup("2026-12"); });
      D.gun("2027-01-05");
      await devret("2026-12-31");
      if (surum) {
        await D.close();
        await ac("2027-01-06", { yer });
        bagla();
      }
      D.gun(YENI);
      await her(async (q, x) => {
        for (const [kim, i, tutar] of [["Çıkarılan", 0, 6000], ["Çıkarılan Kutulu", 0, 6000], ["Çıkarılan Aynı Oran", 0, 6000], ["Aynı Oran, Kutusuz", 0, 6000], ["Aynı Oran, Kutulu", 0, 4000], ["Ters Sıra", 1, 5500], ["Önceki Kayıt", 1, 2500]]) await yenidenAl(q, x[kim], i, tutar, YENI);
        const k = x["Kapanmış Borç"];
        await q.fatura(k.C, YENI, { net: 5000, kdv: 10, vade: "2027-02-25" });
        k.did[0] = await q.supheliAl(k.C, 5500, YENI);
        const C = await q.cari("Yalnız 2027");
        await q.fatura(C, YENI, { net: 5000, kdv: 10 });
        x["Yalnız 2027"] = { C, did: [await q.supheliAl(C, 5500, YENI)] };
      });
    });

    it("borçları başka oranlı ya da kapanmış müşteride pay kaydın kendi faturasından", async () => {
      for (const kim of ["Ödenmiş Fatura", "Ödenmiş Borç Yaz", "Küçük Fatura"]) await sorulur(kim, 0, 6000, YENI, [100000, ""]);
      await sorulur("İlk Kayıt Kapanmış", 1, 5500, YENI, [50000, ""]);
      await sorulur("Yeniden Alınmış", 0, 5500, YENI, [50000, ""]);
      await sorulur("Kapanmış Borç", 0, 5500, YENI, [50000, ""]);
    });
    it("Değersiz'den sonra, ondan önceki kayıt çıkarılmış ya da silinmişse pay önerilmez, nedeni yazılır; sırası bozulmayan kayıtta pay doğru", async () => {
      for (const kim of ["Çıkarılan", "Çıkarılan Kutulu", "Silinen Kayıt"]) await sorulur(kim, 0, 6000, YENI, surum ? [0, CIKARMA] : [100000, ""]);
      await sorulur("Çıkarılan Aynı Oran", 0, 6000, YENI, [100000, ""]); // öbür kaydın yalnız bir kısmı değersiz; hangi faturanın kime ait olduğu bellidir (S-258-112 = A, 2.5.8)
      await sorulur("Ters Sıra", 1, 5500, YENI, [50000, ""]);
      for (const kim of ["Önceki Kayıt", "Aynı Oran, Kutusuz"]) await sorulur(kim, 0, 6000, YENI, [100000, ""]);
      await sorulur("Aynı Oran, Kutulu", 0, 4000, YENI, [surum ? 66667 : 66666, ""]); // bu kod ilk 1.000'i de aynı faturadan yazmıştı: 5.000 × 1.000 ÷ 6.000 − 166,67; 2.5.6 öbür faturadan: 4.000 × 1.000 ÷ 6.000
      if (surum) await her((q, x) => q.reddedilir(x["Çıkarılan"].C, x["Çıkarılan"].did[0], 6000, YENI, /listeden çıkarıldığı için/));
    });
    it("Değersiz'den sonra sırada öne giren kayıt ya da borç varsa pay önerilmez; sona giren kayıt, borç ve sırayı bozmayan silme susturmaz", async () => {
      for (const [kim, i, tutar, pay] of [["Geriye Kayıt", 1, 5500, 50000], ["Aradayken Yazılan", 0, 6000, 100000]]) await sorulur(kim, i, tutar, YENI, surum ? [0, EKLENEN] : [pay, ""]);
      await sorulur("Geriye Borç", 0, 5500, YENI, [50000, ""]); // 11.500'lük kayıt iki faturanın toplamıdır, sonradan girilen borç kaydın değildir: 1.500 − yazılmış 1.000
      await sorulur("Geriye Borç, Uymayan", 0, 4000, YENI, [0, EKLENEN]);
      await sorulur("Sonraki Kayıt", 1, 5500, YENI, [50000, ""]);
      await sorulur("Sonraki Kayda Borç", 1, 10500, YENI, [50000, ""]); // 5.000 Borç Yaz + 5.500 fatura
      await sorulur("Geriye Borç, Sonraki Vade", 0, 5500, YENI, [50000, ""]);
      await sorulur("Çıkarılıp Silinen", 1, 3500, YENI, [31818, ""]); // 3.500 × 500 ÷ 5.500
      await sorulur("Silinip Dönen", 0, 6000, YENI, [100000, ""]);
      await her((q, x) => q.reddedilir(x["Geriye Borç, Uymayan"].C, x["Geriye Borç, Uymayan"].did[0], 4000, YENI, /daha eski tarihli bir şüpheli alacak ya da borç eklendiği için/));
    });
    it("arşiv dosyası yok ya da bozuk: geçen yıl Değersiz yazılmış müşteride pay önerilmez", async () => {
      const dosya = archiveFileOf(path.dirname(canli(company)), "2026");
      const { C, did } = o.devirli["Kapanmış Borç"];
      renameSync(dosya, `${dosya}.gizli`);
      try {
        for (const durum of ["yok", "bozuk"]) {
          if (durum === "bozuk") writeFileSync(dosya, "bu bir veri tabanı değil".repeat(200));
          const r = await p.devirli.form(C, did[0], YENI, "5500");
          assert.deepEqual([r.vatShareMinor, r.vatShareWhy], [0, ARSIV], durum);
        }
      } finally {
        renameSync(`${dosya}.gizli`, dosya);
      }
    });
    it("silinmiş satır geri yüklenirken geçen yıl alınmış pay sayılır: aynı KDV iki kez alınmaz", async () => {
      await her(async (q, x, dosya) => {
        const { C, did: [did] } = x["Geri Yükle"];
        await q.degersiz(C, did, 3000, YENI, kutu);
        await q.sil2(C, did, q.satir(did));
        await q.degersiz(C, did, 3000, YENI, kutu);
        await assert.rejects(q.geriYukle(), /doubtful-vat-share-taken/, dosya);
        assert.equal(q.paylar(did).at(-1), 50000, dosya);
        const r = await q.form(C, did, YENI, "5500");
        assert.deepEqual([r.vatShareMinor, r.vatShareWhy], [50000, ""], `${dosya}: kalan %10'luk faturanın`);
      });
    });
    // 2.5.8 7-1.11/4: arşiv okunamazken geri yüklenen satırın KDV payı daha önce alınmış olabilir. Payı olmayan satır ve geçen yıl Değersiz'i olmayan cari etkilenmez.
    it("arşiv okunamazken KDV paylı satır geri yüklenmez, nedeni yazar; paysız satır ve ilgisiz cari geri gelir", async () => {
      const dosya = archiveFileOf(path.dirname(canli(company)), "2026");
      const { C, did: [did] } = o.devirli["Geri Yükle"];
      const q = p.devirli;
      const yeni = await q.cari("Arşivle İlgisiz");
      await q.fatura(yeni, YENI, { net: 1000, kdv: 20 });
      const yeniKayit = await q.supheliAl(yeni, 1200, YENI);
      const say = () => q.satirlar("SELECT COUNT(*) AS n FROM account_entries WHERE source = 'doubtful'")[0].n;
      const arsivsiz = async f => { renameSync(dosya, `${dosya}.gizli`); try { return await f(); } finally { renameSync(`${dosya}.gizli`, dosya); } };
      await q.degersiz(C, did, 100, YENI);
      await q.sil2(C, did, q.satir(did));
      await arsivsiz(() => q.geriYukle());
      await q.sil2(C, did, q.satir(did));
      await q.degersiz(yeni, yeniKayit, 1200, YENI, kutu);
      await q.sil2(yeni, yeniKayit, q.satir(yeniKayit));
      await arsivsiz(() => q.geriYukle());
      assert.deepEqual(q.paylar(yeniKayit), [20000], "ilgisiz yılın arşivi eksikse de gelir");
      await q.sil2(C, did, q.satir(did)); // payı 500 olan satır
      const once = say();
      await arsivsiz(() => assert.rejects(q.geriYukle(), /409.*geçen yılın arşivi okunamadığı için bu satırın KDV payının daha önce alınıp alınmadığı bilinemiyor\. Ne yapmalı: arşiv dosyasını yerine koyup .*Hiçbir şey kaydedilmedi\..*doubtful-vat-share-unread/));
      assert.equal(say(), once, "satır yazılmadı");
      await q.geriYukle();
      assert.equal(q.paylar(did).at(-1), 50000, "arşiv yerindeyken geri gelir");
    });
    it("ikinci devir: 2026'nın satırı 2028'de de okunur; mutabakat", { timeout: 120_000 }, async () => {
      D.gun("2028-01-05");
      await her(async q => { await q.mahsup("2027-02"); });
      await devret("2027-12-31");
      D.gun("2028-02-21");
      await sorulur("İki Devir", 0, 6000, "2028-02-21", [100000, ""]);
      await sorulur("Ödenmiş Fatura", 0, 6000, "2028-02-21", [100000, ""]);
      await sorulur("Çıkarılan", 0, 6000, "2028-02-21", surum ? [0, CIKARMA] : [100000, ""]);
      // Geçen yıllarda Değersiz'i olmayan müşteride ilgisiz yılın arşivi eksikse de pay hesaplanır.
      const eski = archiveFileOf(path.dirname(canli(company)), "2026");
      renameSync(eski, `${eski}.gizli`);
      try {
        await sorulur("Yalnız 2027", 0, 5500, "2028-02-21", [50000, ""]);
        const k = o.devirli["İki Devir"];
        assert.equal((await p.devirli.form(k.C, k.did[0], "2028-02-21", "6000")).vatShareMinor, 0, "geçen yılın satırı okunamıyor");
      } finally {
        renameSync(`${eski}.gizli`, eski);
      }
      await her(async (q, x, dosya) => {
        await q.degersiz(x["İki Devir"].C, x["İki Devir"].did[0], 6000, "2028-02-21", kutu);
        assert.equal(q.paylar(x["İki Devir"].did[0]).at(-1), 100000, dosya);
        await q.mutabakat(dosya);
      });
    });
  });
}
