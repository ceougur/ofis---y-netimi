// 2.4.7 mobil özet ölçümü (kullanıcı 29.10.2026 "hız testi falan yaptık mı?"; docs/2.4.7-IS-LISTESI.md "MOBİL ÖZET ÖLÇÜMÜ"): 100.000 para satırlı ofiste
// M-H1 /api/mobil/cash masaüstü Kasa listesini aynen döndürüyordu (bütün hareketler, 13 MB) — telefon yalnız bakiyeyi gösterir; özet 3 kullanıcıda kapıcının 8 MB
// sınırını aşıp 413 alıyordu. M-H2 özetin iç istekleri arasında olay döngüsüne sıra verilmiyordu → masaüstü istekleri özet bitene dek (~10 sn) bekliyordu.
// GERÇEK program + yerel kapıcı (test/mobil-gg247-ortak.mjs; dış istek yok, ders 30); saat sahte ve sabit (ders 13). M-H2 ölçüsü olay döngüsünün TEK turunda
// çalışan veri tabanı sorgusu / yüklemenin bütün sorguları (süre değil sayı — makinenin hızından ve tek seferlik duraklamadan bağımsız; CIK 2.5.2, aşağıda).
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { OZET_KURALLARI, sigdir } from "../server/lib/mobile-sync.mjs";
import { createUser } from "./helpers.mjs";
import { kurulum } from "./mobil-gg247-ortak.mjs";

const veriOf = async (ctx, tel) => {
  const oku = await tel.phone.readSummary({ now: ctx.gercek.ms() });
  assert.equal(oku.status, 200, `özet okunamadı: ${oku.status} ${oku.code || ""}`);
  assert.ok(oku.veri, "özet bu cihazın anahtarıyla açılmalı");
  return oku.veri;
};

describe("mobil Kasa: hareket listesi telefona ve özete gitmez (M-H1)", () => {
  let ctx;
  let tel;
  before(async () => {
    ctx = await kurulum({ licenseId: "LIS-OZET-KASA" });
    for (let i = 0; i < 60; i += 1) {
      const r = await ctx.admin.post("/api/workspace/cash", { kind: i % 3 === 2 ? "out" : "in", amount: String(i % 3 === 2 ? 5 : 10 + i), description: `Kasa hareketi ${i + 1}` });
      assert.equal(r.status, 200, JSON.stringify(r.data));
    }
    tel = await ctx.yeniTelefon();
    assert.equal(tel.login.status, 200, JSON.stringify(tel.login.data));
  });
  after(async () => {
    await ctx?.close();
  });

  it("masaüstü Kasa listesi aynen; mobil yanıt yalnız toplamları taşır, bakiye aynı", async () => {
    const masa = await ctx.admin.get("/api/workspace/cash");
    assert.equal(masa.status, 200);
    assert.equal(masa.data.data.entries.length, 60, "ön koşul: masaüstü 60 hareketi listeler");
    const mobil = await ctx.admin.get("/api/mobil/cash");
    assert.equal(mobil.status, 200);
    assert.equal(mobil.data.data.entries, undefined, "mobil Kasa yanıtı hareket listesini taşımamalı");
    assert.equal(mobil.data.data.totals.balance, masa.data.data.totals.balance);
    const canli = await tel.phone.get("/api/mobil/cash", { headers: { accept: "application/json", "x-requested-with": "DestekOfisMobile" } });
    assert.equal(canli.status, 200, JSON.stringify(canli.data));
    assert.equal(canli.data.data.entries, undefined, "telefonun canlı Kasa yanıtı hareket listesini taşımamalı");
    assert.equal(canli.data.data.totals.balance, masa.data.data.totals.balance);
  });

  it("özetin Kasa bölümü hareket listesi taşımaz; bakiye masaüstüyle aynı", async () => {
    const r = await ctx.sync.uploadNow("elle");
    assert.equal(r.ok, true, JSON.stringify(r));
    const veri = await veriOf(ctx, tel);
    const bolumler = Object.values(veri.sirketler);
    assert.equal(bolumler.length, 1);
    const kasa = bolumler[0]["/cash"];
    assert.ok(kasa, "özette Kasa bölümü olmalı");
    assert.equal(kasa.entries, undefined, "özetin Kasa bölümü hareket listesini taşımamalı");
    assert.equal(kasa.totals.balance, (await ctx.admin.get("/api/workspace/cash")).data.data.totals.balance);
  });
});

describe("mobil özet hazırlanırken olay döngüsüne sıra verilir (M-H2)", () => {
  let ctx;
  let tel;
  before(async () => {
    ctx = await kurulum({ licenseId: "LIS-OZET-SIRA" });
    for (let i = 0; i < 60; i += 1) {
      const r = await ctx.admin.post("/api/workspace/accounts", { name: `Sıra Carisi ${String(i + 1).padStart(2, "0")}` });
      assert.equal(r.status, 200, JSON.stringify(r.data));
    }
    tel = await ctx.yeniTelefon();
    assert.equal(tel.login.status, 200, JSON.stringify(tel.login.data));
    // Üç eşli kullanıcı (sınır 3 cihaz): özet kullanıcı başına ayrı hazırlanır → iç istek sayısı üçe katlanır, oran makinenin anlık duraklamalarından etkilenmez.
    for (const username of ["sira1", "sira2"]) {
      await createUser(ctx.server, ctx.admin, { username, role: "muhasebe", password: "Sira-Personel-2026!" });
      const ek = await ctx.yeniTelefon(username, "Sira-Personel-2026!");
      assert.equal(ek.login.status, 200, JSON.stringify(ek.login.data));
    }
    await ctx.sync.idle();
  });
  after(async () => {
    await ctx?.close();
  });

  // CIK 2.5.2 (CI #1166 Windows Node 22: en uzun kesintisiz 169 / 417 ms = 0,41 > 0,35): süre oranı makinenin TEK seferlik duraklamasında kırılıyordu — 150 ms'lik
  // tek duraklama (çöp toplama, sanal makine) ya da aynı turdaki iki ayar yazımının (kapıcı kaydı + sıra numarası; atomik, Windows'ta COMMIT diske yazar)
  // yavaşlığı yerelde oranı 0,36–0,63'e çıkarır (docs/kanit/2026-12-10/cik-is2-mobil). Ölçü artık SAYI: olay döngüsünün tek turunda çalışan veri tabanı
  // sorgusu. Sıra verilen programda bir tur en çok bir iç isteğin sorgularını taşır (~38 / ~5.700); sıra verilmeyen programda (M-H2 öncesi, ya da
  // icIstek'teki setImmediate kaldırılınca) özetin bütün sorguları tek turdadır (~%99,9). Süre oranı yalnız tanı satırında.
  it("özet hazırlanırken olay döngüsünün tek turu yüklemenin sorgularının küçük bir parçasını taşır (iç istekler arasında masaüstüne sıra)", async t => {
    const store = ctx.server.app.store;
    const asil = {};
    let turdaki = 0;
    let enCokTur = 0;
    let toplamSorgu = 0;
    for (const ad of ["get", "all", "setting"]) {
      asil[ad] = store[ad];
      store[ad] = function (...args) {
        turdaki += 1;
        toplamSorgu += 1;
        return asil[ad].apply(this, args);
      };
    }
    const bosluklar = [];
    let son = performance.now();
    let dur = false;
    const tik = () => {
      const t = performance.now();
      bosluklar.push(t - son);
      son = t;
      enCokTur = Math.max(enCokTur, turdaki);
      turdaki = 0;
      if (!dur) setImmediate(tik);
    };
    setImmediate(tik);
    const t0 = performance.now();
    let r;
    try {
      r = await ctx.sync.uploadNow("elle");
    } finally {
      dur = true;
      enCokTur = Math.max(enCokTur, turdaki);
      Object.assign(store, asil);
    }
    const toplam = performance.now() - t0;
    assert.equal(r.ok, true, JSON.stringify(r));
    assert.equal(r.data.kullanici, 3, "ön koşul: üç kullanıcının özeti");
    const veri = await veriOf(ctx, tel);
    const ayrinti = Object.keys(Object.values(veri.sirketler)[0]).filter(key => key.startsWith("/accounts/")).length;
    assert.ok(ayrinti >= 50, `ön koşul: özet 50 cari kartı içermeli (${ayrinti})`);
    assert.ok(toplamSorgu >= 1000, `ön koşul: yükleme en az 1.000 veri tabanı sorgusu yapmalı (${toplamSorgu}); ölçü sorgu sayısına dayanır`);
    const enUzun = Math.max(...bosluklar);
    t.diagnostic(`olay döngüsünün tek turunda en çok ${enCokTur} / ${toplamSorgu} sorgu (oran ${(enCokTur / toplamSorgu).toFixed(3)}; sınır 0,35) · tanı: en uzun kesintisiz ${Math.round(enUzun)} ms / yükleme ${Math.round(toplam)} ms (oran ${(enUzun / toplam).toFixed(2)})`);
    assert.ok(
      enCokTur < toplamSorgu * 0.35,
      `özet sırasında olay döngüsünün tek turunda ${enCokTur} / ${toplamSorgu} veri tabanı sorgusu çalıştı — iç istekler arasında sıra verilmiyor (masaüstü istekleri özet bitene dek bekler; en uzun kesintisiz ${Math.round(enUzun)} ms / yükleme ${Math.round(toplam)} ms)`,
    );
  });
});

// 2.5.8 iş 18/2 — S-258-18 = A: "Bütün cariler ve ürünler ad ve bakiyeyle görünsün; hareketler yine yalnız ilk 50 caride." Beklenen, masaüstü ucundan okunur.
// NASIL BOZULUR → HANGİ YANLIŞ KOD GEÇERDİ?
//   sınırı 5.000 yapıp gerisini atan → 5.050 kayıt · yalnız cariyi düzelten → ürün satırları · satırı olduğu gibi koyan → alan listesi ve "adres yok" denetimi
//   ikinci okumada kayan listeyi fark etmeyen → okuma arasında silinen cari · yineleneni ayıklamayan → araya giren cari · yalnız satır sayısını tutturan → ad ve sıra
describe("2.5.8 — özet bütün carileri ve ürünleri ince satırla taşır", () => {
  const N = 5_050;
  const W = "/api/workspace";
  const CARI = ["id", "name", "refNo", "balance"];
  const URUN = ["id", "name", "code", "category", "qty", "unit"];
  const no = n => String(n).padStart(4, "0");
  const ince = (liste, alanlar) => liste.map(o => Object.fromEntries(alanlar.map(alan => [alan, o[alan]])));
  // Sayı, sonra ilk farklı satır: binlerce satırlık iki listenin tam farkını yazdırmak bellek taşırır.
  const ayni = (gelen, beklenen, ne) => {
    assert.equal(gelen.length, beklenen.length, `${ne}: satır sayısı`);
    const i = gelen.findIndex((o, k) => JSON.stringify(Object.entries(o).sort()) !== JSON.stringify(Object.entries(beklenen[k]).sort()));
    assert.deepEqual(gelen[i], beklenen[i], `${ne}: ${i + 1}. satır`);
  };
  const bolumAyni = (gelen, anahtar, beklenen) => {
    const { [anahtar]: satirlar, ...kalan } = gelen;
    ayni(satirlar, beklenen, anahtar);
    assert.deepEqual(kalan, { total: beklenen.length, hasMore: false });
  };
  let ctx;
  let tel;
  let bolum;
  let cariler;
  let urunler;
  const veriAl = async yol => {
    const r = await ctx.admin.get(yol);
    assert.equal(r.status, 200, JSON.stringify(r.data).slice(0, 200));
    return r.data.data;
  };
  const hepsi = async (yol, anahtar) => [...(await veriAl(`${yol}?limit=5000`))[anahtar], ...(await veriAl(`${yol}?limit=5000&offset=5000`))[anahtar]];
  const yukleVeOku = async () => {
    const r = await ctx.sync.uploadNow("elle");
    assert.equal(r.ok, true, JSON.stringify(r));
    return Object.values((await veriOf(ctx, tel)).sirketler)[0];
  };
  before(async () => {
    ctx = await kurulum({ licenseId: "LIS-OZET-TUM" });
    const yukle = async (uc, basliklar, roller, satir) => {
      const r = await ctx.admin.post(`${W}/${uc}/import`, { matrix: [basliklar, ...Array.from({ length: N }, (_, i) => satir(i + 1))], headerAt: 0, roles: Object.fromEntries(roller.map((rol, i) => [i, rol])), mode: "skip", type: "customer" });
      assert.deepEqual([r.status, r.data?.data?.created], [200, N], JSON.stringify(r.data).slice(0, 300));
    };
    await yukle("accounts", ["Cari No", "Ad", "Telefon", "Adres", "Not", "Bakiye"], ["seq", "name", "phone", "address", "note", "balance"], i => [String(i), `Örnek Cari ${no(i)}`, "0500 111 22 33", `Kordon Caddesi ${i}`, "gizli cari notu", String(100 + i)]);
    await yukle("stock", ["Kod", "Ürün", "Birim", "Kategori", "Miktar", "Not"], ["code", "name", "unit", "category", "qty", "note"], i => [`URN-${no(i)}`, `Örnek Ürün ${no(i)}`, "Adet", `Kategori ${i % 7}`, String(i), "gizli ürün notu"]);
    const kart = (await veriAl(`${W}/accounts?q=${encodeURIComponent("Örnek Cari 5049")}`)).accounts[0];
    assert.equal((await ctx.admin.put(`${W}/accounts/${kart.id}`, { taxNo: "1234567890", taxOffice: "Konak", address: "Kordon Caddesi 5049" })).status, 200);
    tel = await ctx.yeniTelefon();
    assert.equal(tel.login.status, 200, JSON.stringify(tel.login.data));
    await ctx.sync.idle();
    cariler = await hepsi(`${W}/accounts`, "accounts");
    urunler = await hepsi(`${W}/stock`, "items");
    assert.deepEqual([cariler.length, urunler.length], [N, N], "ön koşul: tek okumaya sığmayan liste");
    bolum = await yukleVeOku();
  });
  after(async () => {
    await ctx?.close();
  });

  it("5.050 cari ve 5.050 ürün: ad, no / kod, bakiye / miktar masaüstüyle aynı, aynı sırada; ayrıntı yine ilk 50 cari ve ilk 30 ürün", () => {
    bolumAyni(bolum["/accounts"], "accounts", ince(cariler, CARI));
    bolumAyni(bolum["/stock"], "items", ince(urunler, URUN));
    const kartlar = uc => Object.keys(bolum).filter(key => key.startsWith(`${uc}/`)).map(key => key.slice(uc.length + 1));
    assert.deepEqual(kartlar("/accounts"), cariler.slice(0, 50).map(o => o.id));
    assert.deepEqual(kartlar("/stock"), urunler.slice(0, 30).map(o => o.id));
  });

  it("satırlarda adres, telefon, vergi no ve not yok", () => {
    assert.ok(cariler.some(o => o.taxNo === "1234567890") && cariler.every(o => o.phone && o.address && o.note), "ön koşul: kartlarda hepsi var");
    const metin = JSON.stringify([bolum["/accounts"], bolum["/stock"]]);
    for (const gizli of ["Kordon", "111 22 33", "1234567890", "Konak", "notu"]) assert.equal(metin.includes(gizli), false, gizli);
  });

  it("telefon (sunucu kapalı): 501. ve sonuncu cari aramayla bulunur, liste sonuna kadar kayar; ayrıntısı olmayan kart nedenini söyler", async () => {
    const eskiBelge = globalThis.document;
    const oge = { classList: { add() {}, remove() {} }, addEventListener() {}, textContent: "" };
    globalThis.document = { getElementById: () => oge };
    try {
      const ozet = await import("../client/mobil/ozet.js");
      ozet.bagla({ state: {}, setAuth() {}, serverState() {} });
      ozet.enter({ uretim: "2026-11-18T07:00:00.000Z", oturum: { company: "c1" }, sirketler: { c1: bolum } });
      for (const o of [cariler[500], cariler.at(-1)]) assert.deepEqual(ozet.api(`/accounts?limit=50&q=${encodeURIComponent(o.name)}&company=c1`).accounts, ince([o], CARI));
      assert.deepEqual(ozet.api("/stock?limit=50&q=URN-5050&company=c1").items, ince(urunler.filter(o => o.code === "URN-5050"), URUN));
      const satirlar = [];
      for (let yanit = { hasMore: true }; yanit.hasMore; satirlar.push(...yanit.accounts)) yanit = ozet.api(`/accounts?limit=50&offset=${satirlar.length}&company=c1`);
      ayni(satirlar, ince(cariler, CARI), "telefondaki liste");
      assert.throws(() => ozet.api(`/accounts/${cariler[50].id}?company=c1`), /ayrıntısı son özette yok/);
      ozet.leave();
    } finally {
      globalThis.document = eskiBelge;
    }
  });

  // İki okuma arasında (iç istekler arasında masaüstüne sıra verilir) cari silinir / girer: ikinci okuma bir satır kayar.
  for (const [ad, degistir] of [
    ["baştaki cari silinir", (store, ilk) => store.run("UPDATE accounts SET deleted_at = '2026-11-18T07:00:00.000Z' WHERE id = ?", ilk.id)],
    ["silinen cari geri gelir", (store, ilk) => store.run("UPDATE accounts SET deleted_at = NULL WHERE id = ?", ilk.id)],
    ["baştaki cari sona taşınır", (store, ilk) => store.run("UPDATE accounts SET ref_no = '9999' WHERE id = ?", ilk.id)],
  ]) {
    it(`okumalar arasında ${ad}: özette eksik ya da iki kez yazılan cari yok`, async () => {
      const { store } = ctx.server.app;
      const asil = JSON.parse;
      let oldu = false;
      JSON.parse = function (...ek) {
        const yanit = asil.apply(this, ek);
        // Cari listesinin ilk okuması özete ulaştı, devamı var: değişiklik ikinci okumadan önce yazılır.
        if (!oldu && yanit?.data?.accounts && yanit.data.offset === 0 && yanit.data.hasMore) {
          oldu = true;
          degistir(store, cariler[0]);
        }
        return yanit;
      };
      try {
        bolum = await yukleVeOku();
      } finally {
        JSON.parse = asil;
      }
      assert.equal(oldu, true, "ön koşul: değişiklik okuma sırasında yapıldı");
      const sonra = await hepsi(`${W}/accounts`, "accounts");
      assert.equal(sonra.some(o => o.id === cariler[0].id), ad !== "baştaki cari silinir", "ön koşul");
      bolumAyni(bolum["/accounts"], "accounts", ince(sonra, CARI));
    });
  }

  it("sığmayan özet: önce ayrıntısız bütün liste, sonra ayrıntılı 500 satır, en son ikisi birden kırpılır; sığan özete dokunulmaz", async () => {
    const veriler = Array.from({ length: 2 }, () => ({ v: 1, sirketler: { a: bolum } }));
    const denenen = [];
    const paketle = async v => {
      const b = v[1].sirketler.a;
      const kart = Object.keys(b).filter(key => /^\/(accounts|stock)\/./.test(key)).length;
      denenen.push({ cari: b["/accounts"].accounts.length, urun: b["/stock"].items.length, kart, kasa: Boolean(b["/cash"]), kirpildi: v.every(o => o.kirpildi === true), toplam: b["/accounts"].total, devam: b["/accounts"].hasMore });
      return JSON.stringify(v);
    };
    const n = bolum["/accounts"].total;
    const tam = { cari: n, urun: N, kart: 80, kasa: true, kirpildi: false, toplam: n, devam: false };
    const asamalar = [tam, { ...tam, kart: 0, kirpildi: true }, { ...tam, cari: 500, urun: 500, kirpildi: true, devam: true }, { ...tam, cari: 500, urun: 500, kart: 0, kirpildi: true, devam: true }];
    const boylar = [];
    await sigdir(veriler, async v => (boylar.push((await paketle(v)).length), "x".repeat(9)), 1);
    assert.deepEqual(denenen, asamalar, "hiç sığmayan");
    for (const [i, boy] of boylar.entries()) {
      denenen.length = 0;
      const zarf = await sigdir(veriler, paketle, boy);
      assert.deepEqual([zarf.length, denenen], [boy, asamalar.slice(0, i + 1)], `${i + 1}. kapsam sığınca durur ve o yüklenir`);
    }
    assert.ok(OZET_KURALLARI.azamiBayt < 8 * 1024 * 1024, "sınır kapıcınınkinden küçük");
  });
});
