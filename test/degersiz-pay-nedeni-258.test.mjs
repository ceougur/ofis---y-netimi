// 2.5.8 7-1.11/6 ve ET-20 (S-258-28 = A, kullanıcı: "Tutar önermesin, nedenini yazsın" ve "Payın hangi faturadan ne kadar geldiğini pencerede yazsın"). A 6.000 (%20, KDV 1.000), B 5.500 (%10, KDV 500); elle.
// S-258-120 = A (01.01.2027) bu kararın iki örneğini DEĞİŞTİRDİ: kaydın tutarı faturaların açığına kuruşu kuruşuna eşitse hangi fatura olduğu bellidir — araya eski tarihli borç girse de pay önerilir (Erken Vade 1.500),
//   yeniden alınan 6.000 yine A'nın (1.000), öbür 5.500 B'nin (500). Susma ve iki faturalı döküm, tutarı hiçbir faturaya uymayan kayıtta sürer (Uymayan Tutar, Bölünen Tutar).
//
// NASIL BOZULUR: şüpheliden sonra vadesi erken / geç borç girilir · geç giren borç silinir · oranlar aynıdır · borç şüpheliden önce girilmiştir · kayıt devredilmiştir, borç yeni yılda ve yeni tarihle girilir ·
//   ilk kayıt silinip yeniden alınır (pay iki faturadan) · şüpheliden önceki fatura sonradan düzenlenir.
// DERS 59 (hangi yanlış kod geçerdi?): kaydın kendi faturasını bilmeyen → "Erken Vade" (susar), "Yeniden Alınan" (583,33 / 916,67), "Yalnız Yenisi" (916,67) · sonradan girilen her borçta susan → "Geç Vade" · orana bakmayan → "Aynı Oran" · borcun yazım anına bakıp kayda girip girmediğine bakmayan → son hücre · yalnız toplam payı yazan → ET-20.
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { afterEach, beforeEach, describe, it } from "node:test";
import { degersiz } from "./fixtures/degersiz-kdv-255-ortak.mjs";
import { previewOf } from "./fixtures/devir-d4b1-ortak.mjs";
import { at, waitJob } from "./fixtures/devir-d4b2-ortak.mjs";
import { liveOf } from "./fixtures/devir-d4c1-ortak.mjs";
import { dosyaAc, islemler } from "./fixtures/fatura-255-ortak.mjs";
import { removeTestDir } from "./helpers.mjs";

const GEC = "Şüpheli alacağa alındıktan sonra vadesi daha erken bir borç eklendiği için tutarın hangi faturadan geldiği ayrılamıyor; KDV payı önerilmez, mali müşavirinize danışın.";
const FATURA = "2026-11-10";

describe("2.5.8 — Değersiz Alacak'ın KDV payı: nedeni ve faturası", { concurrency: false }, () => {
  let D;
  beforeEach(async () => { D = degersiz(await dosyaAc(FATURA)); D.tik(); });
  afterEach(async () => { await D.close(); removeTestDir(D.yer.root); });
  const iki = async (q, C, vade, oranB = 10) => { const out = []; for (const [kdv, son] of [[20, "15"], [oranB, "20"]]) out.push(await q.fatura(C, FATURA, { net: 5000, kdv, vade: `${vade}-${son}` })); return out; };
  const sor = async (q, x, tutar, gun) => { const r = await q.form(x.C, x.did, gun, String(tutar)); return [r.vatShareMinor, r.vatShareWhy]; };

  it("şüpheliden sonra vadesi erken borç girilirse pay önerilmez, nedeni yazar; borç silinince öneri döner", async () => {
    const x = {};
    for (const ad of ["Erken Vade", "Uymayan Tutar", "Geç Vade", "Aynı Oran", "Önce Girilen", "Düzenlenen Fatura", "Dönen Fatura", "Yalnız Yenisi"]) {
      x[ad] = { C: await D.cari(ad) };
      if (ad === "Önce Girilen") await D.kayit(x[ad].C, "debt", 5000, FATURA, { dueDate: FATURA });
      x[ad].f = await iki(D, x[ad].C, "2026-11", ad === "Aynı Oran" ? 20 : 10);
    }
    D.gun("2026-12-01");
    const tutarOf = ad => ({ "Önce Girilen": 16500, "Aynı Oran": 12000, "Uymayan Tutar": 8000, "Yalnız Yenisi": 5500 })[ad] || 11500;
    for (const [ad, k] of Object.entries(x)) k.did = await D.supheliAl(k.C, tutarOf(ad), "2026-12-01");
    D.gun("2026-12-05");
    const borc = (ad, dueDate) => D.kayit(x[ad].C, "debt", 5000, FATURA, { dueDate });
    await borc("Erken Vade", FATURA);
    const gec = (await borc("Uymayan Tutar", FATURA)).entryId;
    await borc("Geç Vade", "2026-12-04");
    await D.fatura(x["Aynı Oran"].C, FATURA, { net: 5000, kdv: 20, vade: "2026-11-12" });
    // Şüpheliden önce kesilmiş fatura sonradan düzenlenirse geç giren borç sayılmaz.
    await D.duzenle(x["Düzenlenen Fatura"].f[0], { note: "açıklama" });
    await D.fiyat(x["Dönen Fatura"].f[0], 5001);
    await D.fiyat(x["Dönen Fatura"].f[0], 5000);
    D.gun("2026-12-10");
    const oku = async () => Object.fromEntries(await Promise.all(Object.entries(x).map(async ([ad, k]) => [ad, await sor(D, k, tutarOf(ad), "2026-12-10")])));
    const beklenen = { "Erken Vade": [150_000, ""], "Uymayan Tutar": [0, GEC], "Geç Vade": [150_000, ""], "Aynı Oran": [200_000, ""], "Önce Girilen": [150_000, ""], "Düzenlenen Fatura": [150_000, ""], "Dönen Fatura": [150_000, ""], "Yalnız Yenisi": [50_000, ""] };
    assert.deepEqual(await oku(), beklenen);
    await D.reddedilir(x["Uymayan Tutar"].C, x["Uymayan Tutar"].did, 8000, "2026-12-10", /vadesi daha erken bir borç eklendiği için/);
    await D.yaz("geç giren borcu sil", `accounts/${x["Uymayan Tutar"].C}/entries/${gec}`, undefined, "del");
    assert.deepEqual(await oku(), { ...beklenen, "Uymayan Tutar": [118_182, ""] }, "borç hiç girilmemiş gibi: 1.000 + 2.000 × 500 ÷ 5.500");
    await D.mutabakat("son");
  });

  it("pay iki faturadan geliyorsa pencere hangisinden ne kadar geldiğini yazar; tek faturada yazmaz", async () => {
    const C = await D.cari("Yeniden Alınan");
    await iki(D, C, "2026-11");
    const bolunen = await D.cari("Bölünen Tutar");
    await iki(D, bolunen, "2026-11");
    const no = D.satirlar("SELECT number AS no FROM invoices ORDER BY rowid").map(row => row.no);
    D.gun("2026-12-01");
    const ilk = await D.supheliAl(C, 6000, "2026-12-01");
    const obur = await D.supheliAl(C, 5500, "2026-12-01");
    await D.yaz("ilk kaydı sil", `accounts/${C}/doubtful/${ilk}`, undefined, "del");
    const yeni = await D.supheliAl(C, 6000, "2026-12-01");
    const oku = async (kim, did, tutar) => { const r = await D.form(kim, did, "2026-12-01", String(tutar)); return [r.vatShareMinor, r.vatShareNote]; };
    assert.ok(no.length === 4 && new Set(no).size === 4);
    assert.deepEqual([await oku(C, yeni, 6000), await oku(C, obur, 5500)], [[100_000, ""], [50_000, ""]]);
    // 7.000 iki faturadan: 6.000'in 1.000'i + 1.000 × 500 ÷ 5.500.
    assert.deepEqual(await oku(bolunen, await D.supheliAl(bolunen, 7000, "2026-12-01"), 7000), [109_091, `1.000,00 TL'si ${no[2]}, 90,91 TL'si ${no[3]} numaralı faturadan.`]);
  });

  it("tarihi şüpheliden SONRA olan borç, vadesi erken de olsa kayda girmez: öneri sürer (devredilmiş = devredilmemiş)", { timeout: 60_000 }, async () => {
    const company = (await D.ok("şirket", D.api.post("/api/companies", { name: "Devirli", select: false }))).company.id;
    const p = {};
    const x = {};
    for (const [ad, id] of [["devirli", company], ["ikiz", "sirket-001"]]) {
      p[ad] = degersiz(islemler(D.srv.app, D.api, { adres: url => at(url, id) }));
      p[ad].satirlar = (sql, ...args) => { const db = new DatabaseSync(liveOf({ server: { app: D.srv.app }, api: D.api }, id), { readOnly: true }); try { return db.prepare(sql).all(...args); } finally { db.close(); } };
      x[ad] = { C: await p[ad].cari("Ahmet") };
      await iki(p[ad], x[ad].C, "2027-06");
    }
    D.gun("2026-12-01");
    for (const ad of ["devirli", "ikiz"]) x[ad].did = await p[ad].supheliAl(x[ad].C, 11500, "2026-12-01");
    D.gun("2027-01-02");
    for (const ad of ["devirli", "ikiz"]) await p[ad].mahsup("2026-11");
    D.gun("2027-01-05");
    const started = await D.api.post("/api/admin/devir/uygula", { company, cutoff: "2026-12-31", option: "borc-alacak", previewId: (await previewOf(D.api, { company, cutoff: "2026-12-31" })).id });
    assert.equal(started.status, 200, JSON.stringify(started.data).slice(0, 600));
    assert.equal((await waitJob(D.api, started.data.id)).state, "done");
    D.gun("2027-02-20");
    const oku = async () => { const out = {}; for (const ad of ["devirli", "ikiz"]) { const { records } = await p[ad].oku(`accounts/${x[ad].C}/doubtful`); x[ad].did = records[0].id; out[ad] = await sor(p[ad], x[ad], 11500, "2027-02-20"); } return out; };
    assert.deepEqual(await oku(), { devirli: [150_000, ""], ikiz: [150_000, ""] });
    for (const ad of ["devirli", "ikiz"]) await p[ad].kayit(x[ad].C, "debt", 5000, "2027-02-20", { dueDate: "2027-03-01" });
    assert.deepEqual(await oku(), { devirli: [150_000, ""], ikiz: [150_000, ""] });
  });
});
