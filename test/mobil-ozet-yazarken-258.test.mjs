// 2.5.8 S-258-67 = A, 5. satır — telefonun son özeti yüklenirken girilen kayıt kaybolmaz: işareti kalır, kapanışta ya da sonraki turda yüklenir.
// Örnek: borç 1.000, 100 tahsilat, özet yüklenirken 400 tahsilat daha. Masaüstü 500; bilgisayar kapanınca telefonda da 500 (önceden 900 kalıyordu). SAYI KURALI.
// NASIL BOZULUR → HANGİ YANLIŞ KOD GEÇERDİ? (ders 59)
//   işareti hiç kaldırmayan → araya kayıt girmeyen yükleme adımı (boşuna yükleme) · eski işaretin zamanını koruyan → "hemen yeniden yüklenmez" adımı (her turda yükler, günlük
//   40 yüklemeyi bitirir) · yalnız gönderirken bakan → "liste okunduktan sonra, gönderilmeden" adımı · yalnız kapanışı düzelten → 15 dakika sonraki tur
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { kurulum } from "./mobil-gg247-ortak.mjs";
import { OZET_KURALLARI } from "../server/lib/mobile-sync.mjs";

const W = "/api/workspace";

/** Ofis + bir telefon + 1.000 borçlu cari; telefonun ilk özeti yüklü. */
async function ofisAc(licenseId) {
  const ctx = await kurulum({ licenseId });
  const iste = async (ne, soz) => {
    const r = await soz;
    assert.equal(r.status, 200, `${ne}: ${JSON.stringify(r.data).slice(0, 300)}`);
    return r.data.data;
  };
  const cari = await iste("cari", ctx.admin.post(`${W}/accounts`, { name: "Ayşe Demir", type: "customer" }));
  const id = cari.account?.id || cari.id;
  const yaz = (kind, tutar, ek = {}) => iste(kind, ctx.admin.post(`${W}/accounts/${id}/entries`, { kind, amount: String(tutar), description: "Kayıt", ...ek }));
  await yaz("debt", 1000);
  const { phone } = await ctx.yeniTelefon();
  const bakiye = liste => liste.accounts.find(o => o.id === id).balance;
  const ofis = {
    ctx,
    tahsilat: tutar => yaz("in", tutar, { method: "cash" }),
    masaustu: async () => bakiye(await iste("liste", ctx.admin.get(`${W}/accounts?limit=50`))),
    ozette: async () => bakiye(Object.values((await phone.readSummary({ now: ctx.gercek.ms() })).veri.sirketler)[0]["/accounts"]),
    bekleyen: () => ctx.sync.status().bekleyen,
    sonYukleme: () => ctx.sync.status().son.zaman,
    ilerle: ms => { ctx.gercek.advance(ms); ctx.ofisSaati.advance(ms); },
    async yukle(nasil = () => ctx.sync.uploadNow("elle")) { await nasil(); await ctx.sync.idle(); },
    /** Özet yüklenirken `is` yapılır. yer: "gonderirken" (istek yoldayken) ya da "okuduktan" (bilgiler okunmuş, zarf daha hazırlanmamış). */
    async araya(yer, is, nasil) {
      const { subtle } = globalThis.crypto;
      const asil = { fetch: globalThis.fetch, generateKey: subtle.generateKey };
      let girdi = false;
      const bir = async () => { if (!girdi) { girdi = true; await is(); } };
      if (yer === "gonderirken") {
        globalThis.fetch = async (adres, secenek = {}) => {
          if (String(adres).startsWith(ctx.kapi.base) && /ozet/.test(adres) && (secenek.method || "GET") !== "GET") await bir();
          return asil.fetch(adres, secenek);
        };
      } else {
        subtle.generateKey = async (...a) => { await bir(); return asil.generateKey.apply(subtle, a); };
      }
      try {
        await ofis.yukle(nasil);
      } finally {
        globalThis.fetch = asil.fetch;
        delete subtle.generateKey;
      }
      assert.ok(girdi, "ön koşul: kayıt yükleme sürerken girildi");
    },
  };
  await ofis.yukle();
  return ofis;
}

describe("2.5.8 — özet yüklenirken girilen kayıt", () => {
  let ofis;
  before(async () => { ofis = await ofisAc("LIS-YAZARKEN-258"); });
  after(() => ofis.ctx.close());

  it("araya kayıt girmeyen yükleme işareti kaldırır (boşuna ikinci yükleme yok)", async () => {
    assert.deepEqual([await ofis.masaustu(), await ofis.ozette(), ofis.bekleyen()], [1000, 1000, false]);
    await ofis.tahsilat(100);
    assert.equal(ofis.bekleyen(), true);
    await ofis.yukle();
    assert.deepEqual([await ofis.ozette(), ofis.bekleyen()], [900, false]);
  });

  for (const [yer, tutar, sonra] of [["gonderirken", 400, 450], ["okuduktan", 20, 380]]) {
    it(`${yer === "okuduktan" ? "bilgiler okunduktan sonra, zarf hazırlanmadan" : "özet gönderilirken"} girilen ${tutar}: işareti kalır; hemen değil, 15 dakika sonraki turda yüklenir`, async () => {
      const once = await ofis.masaustu();
      await ofis.tahsilat(50);
      ofis.ilerle(OZET_KURALLARI.veriAraligiMs);
      await ofis.araya(yer, () => ofis.tahsilat(tutar), () => ofis.ctx.sync.tick());
      assert.deepEqual([await ofis.masaustu(), await ofis.ozette(), ofis.bekleyen()], [sonra, once - 50, true]);
      const ilk = ofis.sonYukleme();
      ofis.ilerle(OZET_KURALLARI.turMs);
      await ofis.yukle(() => ofis.ctx.sync.tick());
      assert.deepEqual([ofis.sonYukleme(), await ofis.ozette()], [ilk, once - 50], "hemen yeniden yüklenmez");
      ofis.ilerle(OZET_KURALLARI.veriAraligiMs);
      await ofis.yukle(() => ofis.ctx.sync.tick());
      assert.deepEqual([await ofis.ozette(), ofis.bekleyen()], [sonra, false]);
    });
  }
});

describe("2.5.8 — özet yüklenirken girilen kayıt, ardından bilgisayar kapanıyor", () => {
  it("telefonda da 500 görünür (önceden 900)", async () => {
    const ofis = await ofisAc("LIS-KAPANIS-258");
    try {
      await ofis.tahsilat(100);
      await ofis.araya("gonderirken", () => ofis.tahsilat(400));
      assert.deepEqual([await ofis.masaustu(), await ofis.ozette()], [500, 900], "ön koşul: giden özet 400'den önceki hâl");
      await ofis.ctx.sync.flush();
      assert.equal(await ofis.ozette(), 500);
    } finally {
      await ofis.ctx.close();
    }
  });

  // Kayıt, kapanışın kendi yüklemesi sürerken giriliyor (öbür bilgisayar daha açık). Yanlış kod: yalnız önceki yüklemenin işaretine bakan (900 kalır) · araya kayıt girmese de,
  // internet yokken de yineleyen (yükleme sayısı).
  const kapanis = async (licenseId, { arada = 0, internet = true } = {}) => {
    const ofis = await ofisAc(licenseId);
    const asil = globalThis.fetch;
    let yukleme = 0;
    try {
      await ofis.tahsilat(100);
      globalThis.fetch = async (adres, secenek = {}) => {
        if (String(adres).startsWith(ofis.ctx.kapi.base) && /ozet/.test(adres) && (secenek.method || "GET") !== "GET") {
          yukleme += 1;
          if (!internet) throw new TypeError("fetch failed");
          if (arada && yukleme === 1) await ofis.tahsilat(arada);
        }
        return asil(adres, secenek);
      };
      await ofis.ctx.sync.flush();
      globalThis.fetch = asil;
      return [await ofis.masaustu(), await ofis.ozette(), yukleme];
    } finally {
      globalThis.fetch = asil;
      await ofis.ctx.close();
    }
  };
  it("kapanış özeti yüklenirken girilen 400 de telefona gider", async () => assert.deepEqual(await kapanis("LIS-KAPANIS-ARA-258", { arada: 400 }), [500, 500, 2]));
  it("araya kayıt girmezse kapanış bir kez yükler; internet yoksa yinelemez", async () => {
    assert.deepEqual(await kapanis("LIS-KAPANIS-BIR-258"), [900, 900, 1]);
    assert.deepEqual(await kapanis("LIS-KAPANIS-YOK-258", { internet: false }), [900, 1000, 1]);
  });

  // S-258-85/3 = A: akşam internet yokken kapanan ofisin son hâli ertesi açılışta, kimse kayıt girmeden yüklenir. Hangi yanlış kod geçerdi?: her açılışta yükleyen kod; ikinci
  // satır (internet varken kapandı → ertesi gün yükleme yok) ve üçüncü açılış (işaret kalkmış) onu düşürür.
  it("internet yokken kapandı: ertesi açılışta ilk turda yüklenir, sonraki açılışta yinelenmez", async () => {
    const asil = globalThis.fetch;
    for (const [aksamInternet, beklenen] of [[false, [1000, 1, 900, 0]], [true, [900, 0, 900, 0]]]) {
      const ofis = await ofisAc(`LIS-ERTESI-${aksamInternet ? "VAR" : "YOK"}-258`);
      let internet = aksamInternet;
      let yukleme = 0;
      const ertesiGun = async () => {
        const sync = await ofis.ctx.yenidenAc();
        [internet, yukleme] = [true, 0];
        ofis.ilerle(14 * 60 * 60_000);
        await sync.tick();
        await sync.idle();
        return yukleme;
      };
      try {
        await ofis.tahsilat(100);
        globalThis.fetch = async (adres, secenek = {}) => {
          if (String(adres).startsWith(ofis.ctx.kapi.base) && /ozet/.test(adres) && (secenek.method || "GET") !== "GET") {
            yukleme += 1;
            if (!internet) throw new TypeError("fetch failed");
          }
          return asil(adres, secenek);
        };
        await ofis.ctx.server.app.close();
        const aksam = await ofis.ozette();
        assert.deepEqual([aksam, await ertesiGun(), await ofis.ozette(), await ertesiGun()], beklenen, aksamInternet ? "internet vardı" : "internet yoktu");
      } finally {
        globalThis.fetch = asil;
        await ofis.ctx.close();
      }
    }
  });
});
