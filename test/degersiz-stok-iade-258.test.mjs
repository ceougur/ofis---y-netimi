// 2.5.8 (S-258-116 = A, kullanıcı: "Stokta da dursun ve aynı yolu yazsın"). Değersiz yazılmış stoktan açık hesap satışın malı Müşteri İadesi ile dönerse satışın kalanı değersiz yazılmış tutarın altına inemez.
// İadenin hangi satıştan geldiği kayıtta yoktur: aynı üründen bu cariye yapılan satışlar birlikte okunur, iade önce değersiz yazılmamış satışlardan sayılır.
// Kurulum her hücrede: stoktan 12 × 100 = 1.200 + vadesi sonra gelen 5.000 borç; iade fiyatı 100. Sayılar elle: borçlar − tahsilat − değersiz − iade.
// DERS 59: korumasız (2.5.7) → bütün ret hücreleri · üründe değersiz varsa hep duran → "Yarısı", "Çoğu", "Öbür Satış", "Başka Ürün" · yalnız satış tutarına bakan → "Ödenmiş", "Sonra Ödenen" · açık düşmediyse yalnız satış tutarına bakan → "Eski Borç, Faturası / Taksidi Ödenmiş" · eski borç varken hep duran → "Eski Borç, Yarısı" ·
//   yalnız stok satışına bakan → "Faturalı Satış" (boşuna durur), "Faturası Değersiz" (kaçırır) · eski iadeyi düzeltirken de sayan → "düzeltme" · devirli dosyada geçen yılın satışını okumayan → "devredilmiş dosya".
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { after, before, describe, it } from "node:test";
import { previewOf } from "./fixtures/devir-d4b1-ortak.mjs";
import { liveOf } from "./fixtures/devir-d4c1-ortak.mjs";
import { at, waitJob } from "./fixtures/devir-d4b2-ortak.mjs";
import { degersiz } from "./fixtures/degersiz-kdv-255-ortak.mjs";
import { dosyaAc, islemler, klasor } from "./fixtures/fatura-255-ortak.mjs";
import { tagsAvailable } from "./guvenilirlik/surumler.mjs";
import { removeTestDir } from "./helpers.mjs";

const RET = [409, "doubtful-writeoff-invoice"];
const KABUL = [200, undefined];
const SATIS = "2026-04-01";
const YAZ = "2026-09-01";
const IADE = "2026-10-05";

const urun = (D, ad) => D.urun(ad, { openingQty: "500", unitPrice: "100", openingCash: false });
const hareket = (D, o, ek, item = o.u) => D.dene(`stock/${item}/moves`, { unitPrice: "100", pay: "account", accountId: o.C, force: true, similarOk: true, cashForce: true, ...ek });
const sat = async (D, o, qty, gun = SATIS, ek = {}) => { const r = await hareket(D, o, { kind: "out", qty, date: gun, ...ek }); assert.equal(r.status, 200, r.error); return r.data.moveId || r.data.moves[0].id; };
const iade = (D, o, qty, gun = IADE, ek = {}, item = o.u) => hareket(D, o, { kind: "in", reason: "return", qty, date: gun, ...ek }, item);
const faturala = (D, o, qty, gun = SATIS) => D.fatura(o.C, gun, { lines: [{ itemId: o.u, name: o.ad, qty, unitPrice: 100, vatRate: 20 }], stockForce: true });
const bakiye = async (D, o) => (await D.oku(`accounts/${o.C}`)).totals.balance;
const sonuc = r => [r.status, r.status === 200 ? undefined : r.code];
const kdvsiz = (D, o, qty) => D.fatura(o.C, SATIS, { lines: [{ itemId: o.u, name: o.ad, qty, unitPrice: 100, vatRate: 0 }], stockForce: true });
const taksitle = (D, o, n) => sat(D, o, n, SATIS, { installments: { count: 2, firstDue: "2026-05-01", everyMonths: 1 } });
const kur = async (D, ad, satis = sat) => {
  const o = { ad, C: await D.cari(ad), u: await urun(D, `Mal ${ad}`) };
  o.s = await satis(D, o, satis === faturala ? 10 : 12);
  o.b2 = (await D.kayit(o.C, "debt", 5000, SATIS, { dueDate: "2027-12-01" })).entryId;
  return o;
};

describe("2.5.8 S-258-116 — değersiz yazılmış stok satışının malı stoktan iade edilemez, yol yazılır", { concurrency: false, timeout: 120_000 }, () => {
  let D;
  before(async () => { D = degersiz(await dosyaAc(SATIS)); D.tik(); });
  after(async () => { await D.close(); removeTestDir(D.yer.root); });

  const eskiBorc = o => D.kayit(o.C, "debt", 700, "2026-03-01", { dueDate: "2026-03-01" });
  // ad: [değersiz, iade adedi, beklenen, iadeden sonra bakiye, { kur, satis, once: şüpheliden önce, sonra: değersizden sonra, supheli, ek, baska }]
  const hucreler = {
    Tamamı: [1200, 6, RET, 5000],
    "Çoğu Fazla": [900, 4, RET, 5300],
    Çoğu: [900, 3, KABUL, 5000],
    "Yarısı Fazla": [600, 7, RET, 5600],
    Yarısı: [600, 6, KABUL, 5000],
    Ödenmiş: [600, 3, RET, 5000, { once: o => D.kayit(o.C, "in", 600, "2026-06-01"), supheli: 600 }],
    "Sonra Ödenen": [600, 3, RET, 5000, { sonra: o => D.kayit(o.C, "in", 600, IADE) }],
    "Önce İade": [600, 3, KABUL, 5000, { once: async o => assert.equal((await iade(D, o, 3, "2026-06-01")).status, 200), supheli: 900 }],
    "Öbür Satış": [1200, 6, KABUL, 5100, { kur: o => sat(D, o, 7) }],
    "Öbür Satış Aşılır": [1200, 8, RET, 5700, { kur: o => sat(D, o, 7) }],
    "Faturalı Satış": [1200, 8, KABUL, 5040, { kur: o => faturala(D, o, 7) }],
    "Faturası Değersiz": [1200, 6, RET, 5000, { satis: faturala }],
    // Vadesi önce gelen 700 borç da varken iadenin tutarı ondan düşer, satışın açığı yerinde kalır; yine durur (S-258-128 = A). Ödenmemiş satışta iade ile değersiz birlikte sığar: girer.
    "Eski Borç, Faturası Ödenmiş": [600, 3, RET, 5700, { satis: faturala, kur: eskiBorc, once: o => D.kayit(o.C, "in", 600, "2026-06-01", { invoiceId: o.s }), supheli: 600 }],
    "Eski Borç, Taksidi Ödenmiş": [600, 6, RET, 5700, { satis: taksitle, kur: eskiBorc, once: o => D.yaz("karttan", `plans/${D.satirlar("SELECT id FROM plans WHERE account_id = ?", o.C)[0].id}/entries`, { kind: "in", amount: "600", method: "cash", date: "2026-06-01", similarOk: true, cashForce: true }), supheli: 600 }],
    "Eski Borç, Yarısı": [600, 6, KABUL, 5700, { satis: faturala, kur: eskiBorc }],
    "Eski Borç, Yarısı Fazla": [600, 7, RET, 6300, { satis: faturala, kur: eskiBorc }],
    // Kalan 900, sonraki 700'lük borçla birlikte karta bölünmüş: satışın kartta ne kadarı durduğu sıradan okunmaz; 1.200 − 300 − 300 = 600 sığar, girer.
    "Kartta Başka Borç da Var": [300, 3, KABUL, 6300, { sonra: async o => { await D.kayit(o.C, "debt", 700, "2026-09-10", { dueDate: "2026-09-10" }); await D.yaz("kart", "plans", { name: "Kart", registeredOn: IADE, total: "6600", accountId: o.C, mode: "auto", count: "2", firstDue: "2026-11-01", coversBalance: true }); } }],
    "Başka Ürün": [1200, 6, KABUL, 4400, { baska: true }],
    "Peşin İade": [1200, 6, KABUL, 5000, { ek: { pay: "cash", method: "cash", accountId: undefined } }],
    "Yalnız Miktar": [1200, 6, KABUL, 5000, { ek: { pay: "none", accountId: undefined } }],
    Şüpheli: [0, 6, KABUL, 5600],
    Taksitli: [1200, 6, RET, 5000, { satis: taksitle }],
  };
  const o = {};
  // Aşağıdaki sınamaların carileri: [değersiz yazılan]; Geri …: 01.06'da girilip silinmiş 600'lük iade.
  const sonraki = { İkiz: 0, Düzeltme: 600, Peşinden: 1200, "İki Kişi": 600, "Geri Tam": 1200, "Geri Yarı": 600, "Geri Satır": 1200, "Geri İki Kayıt": 0 };
  before(async () => {
    for (const [ad, [, , , , { satis, kur: ek } = {}]] of Object.entries(hucreler)) { o[ad] = await kur(D, ad, satis); await ek?.(o[ad]); }
    for (const ad of Object.keys(sonraki)) o[ad] = await kur(D, ad, async (...kurulum) => { if (ad === "Geri İki Kayıt") await D.kayit(kurulum[1].C, "debt", 2000, SATIS, { dueDate: SATIS }); return sat(...kurulum); });
    D.gun("2026-06-01");
    for (const [ad, [, , , , { once } = {}]] of Object.entries(hucreler)) await once?.(o[ad]);
    assert.equal((await iade(D, o.İkiz, 6, "2026-06-01")).status, 200);
    for (const q of [o["Geri Tam"], o["Geri Yarı"]]) { q.i = (await iade(D, q, 6, "2026-06-01")).data.moveId; assert.equal((await D.dene(`stock/${q.u}/moves/${q.i}?force=1&cashForce=1`, undefined, "del")).status, 200); }
    D.gun(YAZ);
    for (const [ad, [yazilan, , , , { supheli = 1200 } = {}]] of Object.entries(hucreler)) {
      o[ad].did = await D.supheliAl(o[ad].C, supheli, YAZ);
      if (yazilan) await D.degersiz(o[ad].C, o[ad].did, yazilan, YAZ);
    }
    o["Geri İki Kayıt"].ilk = await D.supheliAl(o["Geri İki Kayıt"].C, 2000, YAZ);
    for (const [ad, yazilan] of Object.entries(sonraki)) { o[ad].did = await D.supheliAl(o[ad].C, yazilan || ad.startsWith("Geri") ? 1200 : 600, YAZ); if (yazilan) await D.degersiz(o[ad].C, o[ad].did, yazilan, YAZ); }
    D.gun(IADE);
    for (const [ad, [, , , , { sonra } = {}]] of Object.entries(hucreler)) await sonra?.(o[ad]);
  });
  for (const [ad, [, adet, beklenen, son, { ek = {}, baska } = {}]] of Object.entries(hucreler)) it(`${ad}: ${beklenen === RET ? "durur" : "girer"}`, async () => {
    const x = o[ad];
    const say = () => D.satirlar("SELECT (SELECT COUNT(*) FROM stock_moves) AS hareket, (SELECT COUNT(*) FROM account_entries) AS satir, (SELECT COALESCE(SUM(total), 0) FROM plans) AS kart")[0];
    const once = say();
    const r = await iade(D, x, adet, IADE, ek, baska ? await urun(D, "Başka Mal") : x.u);
    assert.deepEqual([...sonuc(r), await bakiye(D, x)], [...beklenen, son], r.error);
    if (beklenen === RET) assert.deepEqual({ ...say() }, { ...once }, "hiçbir şey yazılmadı");
  });
  it("ileti nedeni ve yolu yazar; yol izlenince sonuç, önce iade edilmiş gibidir", async () => {
    const x = o.Tamamı;
    const r = await iade(D, x, 6);
    assert.equal(r.error, "Müşteri iadesi kaydedilemez: bu üründen yapılan satışın 1.200,00 TL tutarı 01.09.2026 tarihinde değersiz alacak yazılmış; işlemden sonra satıştan 600,00 TL kalırdı. " +
      "Satışın kalanı, değersiz yazılmış tutarın altına inemez; inseydi fark carinin başka borcundan düşerdi. Ne yapmalı: önce Değersiz Alacak satırını silin (cari kartı → Şüpheli Alacak → kaydın Değersiz satırındaki × düğmesi), " +
      "sonra iadeyi kaydedin, kalan 600,00 TL için Değersiz Alacak'ı yeniden yazın. Hiçbir şey kaydedilmedi.");
    await D.sil2(x.C, x.did, D.satir(x.did));
    assert.equal((await iade(D, x, 6)).status, 200);
    await D.degersiz(x.C, x.did, 600, IADE);
    await D.degersiz(o.İkiz.C, o.İkiz.did, 600, IADE);
    const hal = async q => { const a = await D.oku(`accounts/${q.C}`); return [a.totals.balance, a.totals.overdueDebt]; };
    assert.deepEqual([await hal(x), await hal(o.İkiz)], [[5000, 0], [5000, 0]]);
    await D.mutabakat("yol");
  });
  it("düzeltme: büyütme durur, küçültme ve yalnız açıklama girer; peşin iade açık hesaba çevrilirken durur; iki kişi aynı anda iade ederse biri girer", async () => {
    const [x, pesin, iki] = [o.Düzeltme, o.Peşinden, o["İki Kişi"]];
    const ilk = await iade(D, x, 3);
    assert.equal(ilk.status, 200, ilk.error);
    const duzelt = (q, id, ek) => D.dene(`stock/${q.u}/moves/${id}`, { kind: "in", reason: "return", unitPrice: "100", pay: "account", accountId: q.C, date: IADE, force: true, similarOk: true, cashForce: true, ...ek }, "put");
    const adimlar = [];
    for (const ek of [{ qty: 7 }, { qty: 6 }, { qty: 2 }, { qty: 2, note: "açıklama" }]) { const r = await duzelt(x, ilk.data.moveId, ek); adimlar.push([...sonuc(r), await bakiye(D, x)]); }
    assert.deepEqual(adimlar, [[...RET, 5300], [...KABUL, 5000], [...KABUL, 5400], [...KABUL, 5400]]);
    const nakit = await iade(D, pesin, 6, IADE, { pay: "cash", method: "cash", accountId: undefined });
    const cevir = await duzelt(pesin, nakit.data.moveId, { qty: 6 });
    assert.deepEqual([...sonuc(cevir), await bakiye(D, pesin)], [...RET, 5000]);
    assert.match(cevir.error, /^Müşteri iadesi düzeltilemez: .* sonra iadeyi düzeltin, kalan 600,00 TL için/);
    const yanit = await Promise.all([iade(D, iki, 6), iade(D, iki, 6)]);
    assert.deepEqual([yanit.map(r => r.status).sort(), await bakiye(D, iki)], [[200, 409], 5000]);
    await D.mutabakat("düzeltme");
  });
  it("Silinenler: silinmiş iade satışın tamamı değersizken geri yüklenmez; iadeden sonra silinmiş Değersiz satırı da geri yüklenmez", async () => {
    const [tam, yari, satir] = [o["Geri Tam"], o["Geri Yarı"], o["Geri Satır"]];
    const cop = D.w("x").replace("/api/workspace/x", "/api/admin/trash");
    const geri = async uyan => { D.tik(); const row = (await D.ok("Silinenler", D.api.get(cop))).find(uyan); const r = await D.api.post(`${cop}/restore`, { id: row.id }); return { status: r.status, code: r.data.code, error: r.data.error }; };
    const r = await geri(row => row.kind === "stock-move" && row.ref === tam.i);
    assert.deepEqual([...sonuc(r), await bakiye(D, tam)], [...RET, 5000]);
    assert.match(r.error, /^Müşteri iadesi geri yüklenemez: bu üründen yapılan satışın 1\.200,00 TL tutarı .* sonra iadeyi geri yükleyin, kalan 600,00 TL için/);
    assert.deepEqual([...sonuc(await geri(row => row.kind === "stock-move" && row.ref === yari.i)), await bakiye(D, yari)], [...KABUL, 5000]);
    // İade kaydın borcunu kapattıysa kayıtta yer kalmaz; daha eski borcu kapattıysa (iki kayıt) satışın kalanına bakılır.
    const ikiKayit = o["Geri İki Kayıt"];
    await D.degersiz(ikiKayit.C, ikiKayit.did, 1200, IADE);
    for (const [q, kod, kalan] of [[satir, "doubtful-writeoff-exceeds", 5600], [ikiKayit, "doubtful-writeoff-debt-gone", 7600]]) {
      await D.sil2(q.C, q.did, D.satir(q.did));
      assert.equal((await iade(D, q, 6)).status, 200);
      const s = await geri(row => row.kind === "doubtful-writeoff" && row.title === q.ad);
      assert.deepEqual([s.status, s.code, await bakiye(D, q)], [409, kod, kalan], s.error);
      if (q === ikiKayit) assert.match(s.error, /bu borçtan 1\.200,00 TL değersiz yazılmıştı, şimdi borcun tutarı 600,00 TL/);
    }
    await D.mutabakat("Silinenler");
  });
});

describe("2.5.8 S-258-116 — devredilmiş dosya ve 2.5.7'nin satırı", { concurrency: false }, () => {
  it("devirli dosya devredilmemiş ikizi gibi: geçen yılın satışı değersizse durur, kalanına sığan iade girer", { timeout: 120_000 }, async () => {
    const D = await dosyaAc(SATIS);
    try {
      D.tik();
      const company = (await D.ok("şirket", D.api.post("/api/companies", { name: "Devirli", select: false }))).company.id;
      const [p, k] = [{}, {}];
      for (const [ad, id] of [["devirli", company], ["ikiz", "sirket-001"]]) {
        p[ad] = degersiz(islemler(D.srv.app, D.api, { adres: url => at(url, id) }));
        p[ad].satirlar = (sql, ...args) => { const db = new DatabaseSync(liveOf({ server: { app: D.srv.app }, api: D.api }, id), { readOnly: true }); try { return db.prepare(sql).all(...args); } finally { db.close(); } };
        k[ad] = { Tamamı: await kur(p[ad], "Tamamı"), Yarısı: await kur(p[ad], "Yarısı"), "Yeni Yılda": await kur(p[ad], "Yeni Yılda"), "Yarısı Ödenmiş": await kur(p[ad], "Yarısı Ödenmiş", kdvsiz) };
        await p[ad].kayit(k[ad]["Yarısı Ödenmiş"].C, "debt", 700, "2026-03-01", { dueDate: "2026-03-01" });
        await p[ad].kayit(k[ad]["Yarısı Ödenmiş"].C, "in", 600, SATIS, { invoiceId: k[ad]["Yarısı Ödenmiş"].s });
        k[ad]["Çeyreği Değersiz"] = await kur(p[ad], "Çeyreği Değersiz");
        k[ad]["Çeyreği Ödenmiş"] = await kur(p[ad], "Çeyreği Ödenmiş", kdvsiz);
        await p[ad].kayit(k[ad]["Çeyreği Ödenmiş"].C, "debt", 700, "2026-03-01", { dueDate: "2026-03-01" });
        await p[ad].kayit(k[ad]["Çeyreği Ödenmiş"].C, "in", 300, SATIS, { invoiceId: k[ad]["Çeyreği Ödenmiş"].s });
      }
      const her = async f => { for (const ad of ["devirli", "ikiz"]) await f(p[ad], k[ad], ad); };
      D.gun(YAZ);
      await her(async (q, x) => { for (const [kim, yazilan] of [["Tamamı", 1200], ["Yarısı", 600], ["Çeyreği Değersiz", 300], ["Yeni Yılda", 0]]) { x[kim].did = await q.supheliAl(x[kim].C, kim === "Çeyreği Değersiz" ? 300 : 1200, YAZ); if (yazilan) await q.degersiz(x[kim].C, x[kim].did, yazilan, YAZ); } const y = x["Yarısı Ödenmiş"]; await q.degersiz(y.C, await q.supheliAl(y.C, 600, YAZ), 600, YAZ); const c = x["Çeyreği Ödenmiş"]; await q.degersiz(c.C, await q.supheliAl(c.C, 900, YAZ), 600, YAZ); });
      D.gun("2027-01-05");
      const started = await D.api.post("/api/admin/devir/uygula", { company, cutoff: "2026-12-31", option: "borc-alacak", previewId: (await previewOf(D.api, { company, cutoff: "2026-12-31" })).id });
      assert.equal(started.status, 200, JSON.stringify(started.data).slice(0, 600));
      assert.equal((await waitJob(D.api, started.data.id)).state, "done");
      D.gun("2027-02-12");
      const sonuclar = {};
      let ileti = "";
      await her(async (q, x, ad) => {
        sonuclar[ad] = [];
        await q.degersiz(x["Yeni Yılda"].C, x["Yeni Yılda"].did, 1200, "2027-02-12");
        for (const kim of ["Tamamı", "Yarısı", "Çeyreği Değersiz", "Yeni Yılda", "Yarısı Ödenmiş", "Çeyreği Ödenmiş"]) { const r = await iade(q, x[kim], kim === "Çeyreği Değersiz" ? 7 : 6, "2027-02-12"); /* 1.200 − 300 − 700 = 200 sığar */ sonuclar[ad].push([...sonuc(r), await bakiye(q, x[kim])]); if (ad === "devirli") ileti ||= r.error; }
        await q.mutabakat(ad);
      });
      for (const ad of ["devirli", "ikiz"]) assert.deepEqual(sonuclar[ad], [[...RET, 5000], [...KABUL, 5000], [...KABUL, 5200], [...RET, 5000], [...RET, 5700], [...RET, 6000]], ad);
      assert.match(ileti, /Ne yapmalı: yönetici Yönetim › Yıl Sonu Devri'nde Devri Yenile ile 2026 yılını açıp Değersiz Alacak satırını .*ve yenilemeyi bitirsin, sonra iadeyi kaydedin, kalan 600,00 TL için/);
    } finally {
      await D.close();
      removeTestDir(D.yer.root);
    }
  });
  it("2.5.7'nin yazdığı satırın borcu kayıtlı değildir: iade 2.5.7'deki gibi girer", { timeout: 120_000, skip: tagsAvailable(["v2.5.7"]) ? false : "v2.5.7 etiketi yok" }, async () => {
    const yer = klasor();
    const E = degersiz(await dosyaAc(SATIS, { yer, surum: "v2.5.7" }));
    E.tik();
    const x = await kur(E, "Eski");
    E.gun(YAZ);
    await E.degersiz(x.C, await E.supheliAl(x.C, 1200, YAZ), 1200, YAZ);
    await E.close();
    const D = degersiz(await dosyaAc(IADE, { yer }));
    try {
      const r = await iade(D, x, 6);
      assert.deepEqual([...sonuc(r), await bakiye(D, x)], [...KABUL, 4400], r.error);
      await D.mutabakat("eski satır");
    } finally {
      await D.close();
      removeTestDir(yer.root);
    }
  });
});
