// 2.5.8 (15/2; S-258-32 = A) — toplu silinen faturalar Silinenler'de tek satırdır; "Hepsini Geri Yükle" dönebileni geri yükler, dönemeyenin nedenini yazar.
// ESKİ KODDA (4f43716fd) KIRMIZI: birlikte silinenler ayrı satırlardır, toplu geri yükleme ucu yoktur (404).
// NASIL BOZULUR? Biri dönemez · hepsi döner (dosya silinmeden önceki dosyadır) · stok ve Kasa sorusu (bir kez, kalanlar) · iki kişi aynı anda · grubun tek belgesi kaldı · yetkisiz · 2.5.7'nin silmesi (kimlik yalnız izde) ·
// süzgece grubun tek belgesi uyuyor · satış ile iadesi birlikte silindi (silmenin tersi sıra) · teker teker silinenler gruplanmaz.
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { dosya, farklar, hizmet, mal, W } from "./fixtures/kurtarma-258-ortak.mjs";

const TRASH = "/api/admin/trash";
const sayfa = (P, query = "") => P.ok("sayfa", P.api.get(`${TRASH}?page=1${query}`));
const topluSil = (P, belgeler, ek = {}) => P.ok("toplu sil", P.api.post(`${W}invoices/bulk-delete`, { ids: belgeler.map(f => f.id), reason: "Deneme", force: true, cashForce: true, ...ek }));
const hepsi = (P, id, ek = {}, kim = P.api) => kim.post(`${TRASH}/restore-batch`, { id, ...ek });
const numaralar = list => list.map(item => item.title).sort();

describe("15/2 — birlikte silinenler tek satırda, birlikte geri yüklenir", () => {
  let P;
  let C;
  before(async () => {
    P = await dosya();
    C = await P.cari("Ali Yılmaz", "both");
  });
  after(() => P.kapat());

  it("tek satır: adet, tür ve tutar; içinde belgeler; hepsi dönünce dosya silinmeden önceki dosyadır", async () => {
    const I = await P.urun("Vida");
    await P.stok(I, 100, 5, "2026-09-01");
    const a = await P.fatura(C, "2026-10-01", [mal(I, 6, 100)], { cash: [{ amount: 150, method: "cash" }] });
    const r = await P.iade(a, "2026-10-05", 2);
    const b = await P.fatura(C, "2026-10-06", [hizmet(1, 1000)], { rest: "installments", installments: { count: 3, firstDue: "2026-10-15", everyMonths: 1 } });
    const c = await P.fatura(C, "2026-10-07", [hizmet(1, 250)], {}, { kind: "purchase", number: "AL-7" });
    const once = P.dokum();
    const sonuc = await topluSil(P, [a, b, c, r]);
    assert.equal(sonuc.deleted, 4, JSON.stringify(sonuc.results));
    const { rows, total } = await sayfa(P);
    assert.deepEqual([total, rows.length], [1, 1], "dört belge tek satır");
    const [grup] = rows;
    assert.equal(grup.title, "4 belge birlikte silindi");
    assert.equal(grup.kindLabel, "Fatura");
    for (const parca of ["Satış Faturası: 2 belge, ₺1.600,00", "Satıştan İade Faturası: 1 belge, ₺200,00", "Alış Faturası: 1 belge, ₺250,00"]) assert.ok(grup.detail.includes(parca), `${parca} — ${grup.detail}`);
    assert.equal(grup.members.length, 4);
    assert.ok(grup.members.every(item => item.restorable && /hiç silinmemiş gibi/.test(item.note) && !("batch" in item)));
    assert.equal((await P.copler()).length, 4, "düz liste belge belge kalır");
    const res = await hepsi(P, grup.id);
    assert.equal(res.status, 200, JSON.stringify(res));
    assert.deepEqual([res.data.restored, res.data.failed], [4, 0], JSON.stringify(res.data.results));
    assert.deepEqual(farklar(once, P.dokum()), []);
    assert.equal((await sayfa(P)).total, 0);
    await P.mutabakat("hepsi döndü");
    const yine = await hepsi(P, grup.id);
    assert.deepEqual([yine.status, yine.error], [404, "Birlikte silinen bu belgeler zaten geri yüklenmiş."]);
  });

  it("biri dönemez: öbürleri döner; dönemeyenin nedeni yazar, belge Silinenler'de olağan satır kalır", async () => {
    const belgeler = [await P.fatura(C, "2026-10-08", [hizmet(1, 4000)]), await P.fatura(C, "2026-10-09", [hizmet(1, 300)], {}, { kind: "purchase", number: "AL-9" }), await P.fatura(C, "2026-10-10", [hizmet(1, 1500)])];
    await topluSil(P, belgeler);
    const [grup] = (await sayfa(P)).rows;
    await P.fatura(C, "2026-10-12", [hizmet(1, 90)], {}, { kind: "purchase", number: "AL-9" });
    const bakiye = await P.bakiye(C);
    const { data } = await hepsi(P, grup.id);
    assert.deepEqual([data.restored, data.failed], [2, 1]);
    const [kalan] = data.results.filter(item => !item.ok);
    assert.match(kalan.title, /AL-9/);
    assert.equal(kalan.code, "invoice-duplicate");
    assert.match(kalan.message, /AL-9/);
    assert.equal(await P.bakiye(C), bakiye + 550000, "4.000 ve 1.500 döndü");
    const { rows } = await sayfa(P);
    assert.equal(rows.length, 1);
    assert.ok(!rows[0].members && rows[0].kind === "invoice", "tek belgesi kalan grup olağan satır");
    await P.mutabakat("biri kaldı");
  });

  it("stok ve Kasa eksiye düşüyorsa belge onaysız dönmez; onayla yalnız kalanlar döner; yeni soru yine sorulur", async () => {
    const I = await P.urun("Somun");
    await P.stok(I, 10, 1, "2026-09-01");
    const satis = await P.fatura(C, "2026-10-13", [mal(I, 8, 1)]);
    const duz = await P.fatura(C, "2026-10-14", [hizmet(1, 70)]);
    await topluSil(P, [satis, duz]);
    await P.fatura(C, "2026-10-15", [mal(I, 9, 1)]);
    const grup = (await sayfa(P)).rows.find(row => row.members);
    const ilk = (await hepsi(P, grup.id)).data;
    assert.deepEqual([ilk.restored, ilk.failed, ilk.results.find(item => !item.ok).code], [1, 1, "stock-negative"]);
    const son = (await hepsi(P, grup.id, { stockForce: true })).data;
    assert.deepEqual([son.restored, son.failed, son.results.length], [1, 0, 1], "yalnız kalan belge denenir");
  });

  it("süzgece grubun tek belgesi uysa da grup bütün belgeleriyle gelir; teker teker silinen gruplanmaz; fatura yetkisi olmayan hiçbirini geri yükleyemez", async () => {
    const D = await P.cari("Veli Kaya");
    const [x, y] = [await P.fatura(C, "2026-10-16", [hizmet(1, 61)]), await P.fatura(D, "2026-10-16", [hizmet(1, 62)])];
    const tek = await P.fatura(D, "2026-10-17", [hizmet(1, 63)]);
    await topluSil(P, [x, y]);
    await P.faturaSil(tek.id);
    const { rows } = await sayfa(P, "&q=Veli&type=invoice");
    assert.deepEqual(rows.map(row => row.members?.length || 1).sort(), [1, 2]);
    const grup = rows.find(row => row.members);
    const kisi = await P.kisi("silici", ["records.delete"], ["invoices.manage"]);
    const once = P.dokum();
    const res = await hepsi(P, grup.id, {}, kisi);
    assert.deepEqual([res.status, res.data.restored, res.data.failed], [200, 0, 2]);
    assert.ok(res.data.results.every(item => /yetki/i.test(item.message)), JSON.stringify(res.data.results));
    assert.deepEqual(farklar(once, P.dokum()), []);
    const yetkisiz = await P.kisi("bakan", [], ["records.delete"]);
    assert.equal((await hepsi(P, grup.id, {}, yetkisiz)).status, 403);
    // İki kişi aynı anda: her belge bir kez döner.
    const [bir, iki] = await Promise.all([hepsi(P, grup.id), hepsi(P, grup.id)]);
    const donen = [bir, iki].flatMap(item => item.data?.results || []).filter(item => item.ok);
    assert.deepEqual(numaralar(donen), numaralar(grup.members));
    await P.mutabakat("iki kişi");
  });

  it("2.5.7'nin birlikte silmesi: kimlik yalnız izdeyken de tek satır; belgeler “İptal Edildi” döner", async () => {
    const belgeler = [await P.fatura(C, "2026-10-18", [hizmet(1, 71)]), await P.fatura(C, "2026-10-18", [hizmet(1, 72)])];
    await topluSil(P, belgeler);
    // 2.5.7'nin yükü: etkiler ve ortak kimlik yazılmamıştı (v2.5.7 routes/invoices.mjs deleteInvoice); ortak kimlik silmenin izindedir.
    for (const f of belgeler) P.store.run("UPDATE trash SET payload_json = json_remove(payload_json, '$.effects', '$.batch', '$.inbox', '$.repeats') WHERE ref = ?", f.id);
    const grup = (await sayfa(P)).rows.find(row => row.members);
    assert.equal(grup.members.length, 2);
    assert.ok(grup.members.every(item => /İptal Edildi/.test(item.note)));
    const { data } = await hepsi(P, grup.id);
    assert.equal(data.restored, 2);
    for (const f of belgeler) assert.equal(P.store.get("SELECT status FROM invoices WHERE id = ?", f.id).status, "cancelled");
  });
});

describe("15/2 — kart sorusu ve çok belge", () => {
  it("kartın taksitlendirdiği üç faturadan biri dönemiyorsa kart sorulur; onayla öbür ikisi de açık hesap döner", { timeout: 60_000 }, async () => {
    const P = await dosya();
    try {
      const K = await P.cari("Hasan Demir");
      const I = await P.urun("Masa");
      await P.stok(I, 20, 5, "2026-09-01");
      await P.hareket(K, "debt", 500, "2026-09-10");
      const belgeler = [await P.fatura(K, "2026-10-01", [mal(I, 9, 100)]), await P.fatura(K, "2026-10-02", [hizmet(1, 600)]), await P.fatura(K, "2026-10-03", [hizmet(1, 400)])];
      await P.kart(K, "2026-10-04", 2400, 4, "2026-10-15", true);
      await topluSil(P, belgeler);
      await P.ok("ürün sil", P.api.del(`${W}stock/${I}?force=1`));
      const grup = (await sayfa(P, "&q=Hasan")).rows.find(row => row.members);
      const kodlar = ({ data }) => data.results.map(item => item.code || (item.ok ? "döndü" : "?")).sort();
      assert.deepEqual(kodlar(await hepsi(P, grup.id)), ["döndü", "invoice-restore-card", "invoice-restore-item"]);
      assert.deepEqual(kodlar(await hepsi(P, grup.id, { cardForce: true })), ["döndü", "invoice-restore-item"]);
      // Ürünü silinmiş 900 kalır; 500 borç, 600 ve 400 açık hesap, kart (S206 = A) kapalı.
      assert.deepEqual([await P.bakiye(K), await P.kartlar(K)], [150000, ["0/0/0 closed"]]);
      await P.ok("ürün", P.geri(I));
      assert.equal((await P.geri(belgeler[0].id)).code, undefined, "ürün gelince sonuncusu sorusuz döner");
      assert.equal(await P.bakiye(K), 240000);
      await P.mutabakat("kart sorusu");
    } finally {
      await P.kapat();
    }
  });
  it("205 belgede ilk istek en yeni 200'ü, next ile istenen ikincisi kalan 5'i dener; dönemeyen yeniden denenmez, sayısı doğrudur", { timeout: 110_000 }, async () => {
    const P = await dosya();
    try {
      const C = await P.cari("Ali");
      const D = await P.cari("Tedarikçi", "supplier");
      // İlk silinen alış, en son denenen parçadadır; numarası yeniden kullanıldığı için dönemez. En yeni belge de dönemez: next ondan sonrasını verir.
      const eski = await P.fatura(D, "2026-10-09", [hizmet(1, 10)], {}, { kind: "purchase", number: "P-1" });
      const yeni = await P.fatura(D, "2026-10-09", [hizmet(1, 10)], {}, { kind: "purchase", number: "P-2" });
      const taslaklar = [];
      for (let i = 0; i < 203; i += 1) taslaklar.push(await P.fatura(C, "2026-10-01", [hizmet(1, 10)], {}, { status: "draft" }));
      // Ekran silerken de 200'lük parçalarla gönderir; hepsi tek silmedir.
      const { batch } = await topluSil(P, [eski, ...taslaklar.slice(0, 199)]);
      await topluSil(P, [...taslaklar.slice(199), yeni], { batch });
      for (const number of ["P-1", "P-2"]) await P.fatura(D, "2026-10-10", [hizmet(1, 11)], {}, { kind: "purchase", number });
      const [grup] = (await sayfa(P)).rows;
      assert.equal(grup.members.length, 205);
      const ilk = (await hepsi(P, grup.id)).data;
      assert.deepEqual([ilk.results.length, ilk.restored, ilk.failed, ilk.next > 0], [200, 199, 1, true]);
      const son = (await hepsi(P, grup.id, { before: ilk.next })).data;
      assert.deepEqual([son.results.length, son.restored, son.failed, son.next], [5, 4, 1, 0]);
      assert.deepEqual((await sayfa(P)).rows[0].members.map(item => item.title).sort(), [ilk, son].flatMap(part => part.results.filter(item => !item.ok)).map(item => item.title).sort());
      assert.deepEqual((await hepsi(P, grup.id, { before: 1 })).data.results, [], "kalanı biten istek hata değildir");
    } finally {
      await P.kapat();
    }
  });
});

describe("15/2 — Kasa sorusu ve hız", () => {
  it("nakit iadeli alışlar: Kasa sorusu onaylanınca hepsi; 5.000 silinmiş satırda liste 1 saniyenin altında", async () => {
    const P = await dosya();
    try {
      const D = await P.cari("Tedarikçi", "supplier");
      await P.kasa("in", 500, "2026-09-01");
      const alis = [];
      for (const no of [1, 2]) alis.push(await P.fatura(D, "2026-10-01", [hizmet(1, 200)], { cash: [{ amount: 200, method: "cash" }] }, { kind: "purchase", number: `N-${no}` }));
      await topluSil(P, alis);
      await P.kasa("out", 450, "2026-10-02");
      const grup = (await sayfa(P)).rows.find(row => row.members);
      const ilk = (await hepsi(P, grup.id)).data;
      assert.deepEqual([ilk.restored, [...new Set(ilk.results.map(item => item.code))]], [0, ["cash-negative"]]);
      const son = (await hepsi(P, grup.id, { cashForce: true })).data;
      assert.equal(son.restored, 2, JSON.stringify(son.results));
      // Silinenler'i programın kendi silme kaydını çoğaltarak büyüt (yalnız hız; 100 birlikte silme × 50 belge).
      const f = [await P.fatura(D, "2026-10-03", [hizmet(1, 10)]), await P.fatura(D, "2026-10-03", [hizmet(1, 11)])];
      await topluSil(P, f);
      P.store.run(`WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < 5000)
        INSERT INTO trash (id, kind, ref, dataset_key, title, detail, payload_json, deleted_by, deleted_at)
        SELECT 'trash-hiz-' || i, kind, 'hiz-' || i, dataset_key, title, detail, json_set(payload_json, '$.batch.id', 'batch-hiz-' || (i / 50)), deleted_by, deleted_at FROM n, (SELECT * FROM trash WHERE ref = '${f[0].id}' LIMIT 1)`);
      const sure = [];
      for (let i = 0; i < 3; i += 1) {
        const at = performance.now();
        const { rows, total } = await sayfa(P, "&type=invoice");
        sure.push(performance.now() - at);
        assert.deepEqual([rows.length, total > 100], [50, true]);
      }
      const enIyi = Math.min(...sure);
      console.log(`# Silinenler sayfası, 5.000 satır: ${sure.map(ms => Math.round(ms)).join(" / ")} ms`);
      assert.ok(enIyi < 1000, `${Math.round(enIyi)} ms`);
    } finally {
      await P.kapat();
    }
  });
});
