// 2.5.8 / 16/1 — KAPICI: WhatsApp belirtecini yenileme ucu (POST /v1/ofis/<ofis>/wa/yenile; bulut/kapi/wa-bagla.mjs). Kapıcı Node'da: sahte R2, sahte saat, sahte Meta.
// Nasıl bozulur: imzasız / başka ofis yeniler · lisanssız yeniler · döngüye giren program Meta'yı yorar · belirteç kovaya ya da hata metnine sızar · Meta geçersiz, başka uygulamanın
// ya da izni eksik belirteç verir ve program onu kaydeder · bağlama yanıtı süreyi taşımaz. Eski kodda uç yok: bilinmeyen yola 200 + karşılama sayfası → ilk denetimler kırmızı.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { describe, it } from "node:test";
import { createKapi } from "../bulut/kapi/kapi.mjs";
import { ecdsaImzala, mesaj, sha256Hex, waBaglam, waCoz } from "../server/lib/kapi-protokol.mjs";
import { kapiIstemcisi } from "../server/lib/mobile-ozet.mjs";
import { lisansAnahtari, ofisAnahtari } from "./kapi-ortak.mjs";
import { sahteOnbellek, sahteR2 } from "./kapi-yerel.mjs";
import { APP_ID, GUN, IZINLER, PNID, SIR, SURE_SN, WABA, WA_ENV, sahteMetaOauth } from "./whatsapp-yenileme-ortak.mjs";

const T0 = Date.parse("2027-01-17T10:00:00+03:00");
const KAPI = "https://kapi.destekofis.test";

async function ortam({ ekEnv = WA_ENV, lisansEk = {} } = {}) {
  let t = T0;
  const lisans = lisansAnahtari();
  const r2 = sahteR2();
  const meta = sahteMetaOauth({ now: () => t });
  const kapi = createKapi({ now: () => t, onbellek: sahteOnbellek(), lisansFetch: async () => ({ json: async () => ({ ok: false }) }), waFetch: meta.fetch, fetchOrigin: async () => new Response("{}") });
  const env = { OZET: r2, LISANS_ANAHTARLARI: JSON.stringify(lisans.trusted), OFIS_ALANI: "destekofis.test", ...ekEnv };
  const istek = (url, init) => kapi.fetch(new Request(url, init), env);
  const istemci = kapiIstemcisi({ url: KAPI, fetchImpl: istek, simdi: () => t, kayitSimdi: () => (t += 1) });
  const c = {
    r2,
    meta,
    istek,
    ilerle: ms => (t += ms),
    async ofis(makine = "ab".repeat(16)) {
      const o = await ofisAnahtari();
      const r = await istemci.kayit(o, { lisans: lisans.belirtec({ at: t, machine: makine, licenseId: `LIS-${makine.slice(0, 6)}`, ...lisansEk }), cihazlar: [] });
      return { o, r };
    },
    async anahtar() {
      const cift = await globalThis.crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, false, ["deriveBits"]);
      const jwk = await globalThis.crypto.subtle.exportKey("jwk", cift.publicKey);
      return { gizli: cift.privateKey, acik: { kty: "EC", crv: "P-256", x: jwk.x, y: jwk.y } };
    },
    async ham(o, yol, govde, { imzaAnahtari = o.imzaAnahtari, imzaYolu = yol, imzasiz = false, method = "POST" } = {}) {
      const metin = JSON.stringify(govde);
      const basliklar = { "content-type": "application/json", "x-do-zaman": String(t) };
      if (!imzasiz) basliklar["x-do-imza"] = await ecdsaImzala(imzaAnahtari, mesaj.ofis("POST", imzaYolu, t, await sha256Hex(metin)));
      const r = await istek(`${KAPI}${yol}`, { method, headers: basliklar, ...(method === "GET" ? {} : { body: metin }) });
      const ham = await r.text();
      let veri = {};
      try {
        veri = JSON.parse(ham);
      } catch {
        veri = {};
      }
      return { status: r.status, ham, ...veri };
    },
    async yenile(o, belirtec, ek = {}) {
      const p = ek.p || (await c.anahtar());
      return { p, ...(await c.ham(o, `/v1/ofis/${o.id}/wa/yenile`, { v: 1, ofis: o.id, anahtar: p.acik, belirtec, ...ek.govde }, ek)) };
    },
    kova: () => [...r2.nesneler.entries()].map(([k, v]) => `${k} ${v.etag} ${new TextDecoder().decode(v.veri)}`).sort().join("\n"),
  };
  return c;
}

describe("2.5.8 — kapıcı: WhatsApp belirtecini yenile", () => {
  it("geçerli belirteç yenisiyle değişir: yanıt programın anahtarına şifreli + expires_in; kovaya yazım 0; Meta'ya iki istek (değişim, denetim)", async () => {
    const c = await ortam();
    const { o } = await c.ofis();
    const eski = c.meta.ver();
    c.ilerle(30 * GUN);
    const { o: o2 } = await c.ofis(); // lisans belirteci tazelensin (aynı makine; ofis yenilenir)
    void o;
    const once = c.kova();
    const yazim = c.r2.sayac.A;
    const r = await c.yenile(o2, eski);
    assert.equal(r.status, 200, r.ham.slice(0, 200));
    assert.equal(r.ok, true, `uç yok ya da yanıt JSON değil: ${r.ham.slice(0, 120)}`);
    assert.equal(r.data.expires_in, SURE_SN);
    const yeni = await waCoz(r.p.gizli, r.data.sifreli, waBaglam(o2.id, "yenile"));
    assert.ok(yeni !== eski && c.meta.gecerli(yeni), "yeni ve geçerli belirteç");
    assert.equal(c.meta.gecerli(eski), true, "eskisi kendi gününe dek geçerli");
    assert.deepEqual(c.meta.istekler.map(i => i.yol.split("/").slice(2).join("/")), ["oauth/access_token", "debug_token"]);
    assert.deepEqual([c.meta.istekler[0].params.fb_exchange_token, c.meta.istekler[1].params.input_token], [eski, yeni]);
    for (const gizli of [eski, yeni, SIR]) assert.ok(!r.ham.includes(gizli), "yanıtta düz gizli yok");
    assert.equal(c.r2.sayac.A, yazim, "kovaya yazım / silme 0");
    assert.equal(c.kova(), once, "kova bayt bayt aynı");
  });

  it("imzasız, yanlış anahtarlı, başka uca imzalı, kayıtsız ofis ve GET reddedilir; Meta'ya istek gitmez", async () => {
    const c = await ortam();
    const { o } = await c.ofis();
    const baska = await ofisAnahtari();
    const belirtec = c.meta.ver();
    const kod = async (ofis, ek) => {
      const r = await c.yenile(ofis, belirtec, ek);
      return [r.status, r.code];
    };
    assert.deepEqual(await kod(o, { imzasiz: true }), [401, "kapi-imza"]);
    assert.deepEqual(await kod(o, { imzaAnahtari: baska.imzaAnahtari }), [401, "kapi-imza"]);
    assert.deepEqual(await kod(o, { imzaYolu: `/v1/ofis/${o.id}/wa/oturum` }), [401, "kapi-imza"]);
    assert.deepEqual(await kod(baska), [404, "kapi-ofis-yok"]);
    assert.deepEqual(await kod(o, { govde: { ofis: baska.id } }), [400, "kapi-istek"], "gövdedeki ofis yoldakiyle aynı olmalı");
    assert.deepEqual(await kod(o, { method: "GET" }), [400, "kapi-istek"]);
    for (const bozuk of ["", "boşluk lu", "a\nb", 12345, null]) assert.deepEqual([(await c.yenile(o, bozuk)).status], [400], JSON.stringify(bozuk));
    assert.deepEqual(await kod(o, { govde: { anahtar: { kty: "EC" } } }), [400, "kapi-istek"], "programın açık anahtarı geçersiz");
    assert.equal(c.meta.istekler.length, 0, "Meta'ya istek yok");
  });

  it("lisans geçerli değilse / bir saattir doğrulanamadıysa ve Meta ayarı yoksa reddedilir; Meta'ya istek gitmez", async () => {
    const bitmis = await ortam({ lisansEk: { kind: "trial", expiresAt: new Date(T0 + 60_000).toISOString() } });
    const a = await bitmis.ofis();
    bitmis.ilerle(2 * 60_000);
    assert.equal((await bitmis.yenile(a.o, bitmis.meta.ver())).code, "kapi-lisans");
    const eski = await ortam();
    const b = await eski.ofis();
    const belirtec = eski.meta.ver();
    eski.ilerle(2 * 3_600_000);
    assert.deepEqual([(await eski.yenile(b.o, belirtec)).code], ["kapi-lisans-dogrulanamadi"]);
    const ayarsiz = await ortam({ ekEnv: {} });
    const d = await ayarsiz.ofis();
    assert.equal((await ayarsiz.yenile(d.o, ayarsiz.meta.ver())).code, "kapi-wa-ayar");
    assert.equal(bitmis.meta.istekler.length + eski.meta.istekler.length + ayarsiz.meta.istekler.length, 0);
  });

  it("hız: aynı ofis dakikada en çok 10; 11. istek 429, Meta'ya gitmez; başka ofis etkilenmez; dakika geçince açılır", async () => {
    const c = await ortam();
    const { o } = await c.ofis();
    const ikinci = await c.ofis("cd".repeat(16));
    const belirtec = c.meta.ver();
    for (let i = 0; i < 10; i += 1) assert.equal((await c.yenile(o, belirtec)).status, 200, `${i + 1}. istek`);
    const n = c.meta.istekler.length;
    assert.deepEqual([(await c.yenile(o, belirtec)).code, c.meta.istekler.length], ["kapi-hiz", n]);
    assert.equal((await c.yenile(ikinci.o, belirtec)).status, 200);
    c.ilerle(61_000);
    assert.equal((await c.yenile(o, belirtec)).status, 200);
  });

  it("Meta'nın reddi 502 kapi-wa-yenile + temizlenmiş neden: dolmuş belirteç, başka uygulamanın belirteci, tanınmayan belirteç; sır ve belirteç yankılansa da sızmaz", async () => {
    const c = await ortam();
    const { o } = await c.ofis();
    for (const [belirtec, neden] of [
      [c.meta.ver({ bitis: T0 - 1000 }), /expired/],
      [c.meta.ver({ appId: "999999999999999" }), /does not belong/],
      ["EAAG-hic-verilmemis-belirtec", /Cannot parse/],
    ]) {
      const r = await c.yenile(o, belirtec);
      assert.deepEqual([r.status, r.code], [502, "kapi-wa-yenile"], r.ham.slice(0, 200));
      assert.match(r.metaIleti, neden);
      assert.equal(r.data, undefined);
    }
    const belirtec = c.meta.ver();
    c.meta.hata = { ileti: "Rejected" };
    c.meta.yanki = true;
    const r = await c.yenile(o, belirtec);
    assert.equal(r.code, "kapi-wa-yenile");
    assert.ok(!r.ham.includes(SIR) && !r.ham.includes(belirtec), r.ham);
    assert.match(r.metaIleti, /Rejected \[gizli\] \[gizli\]/);
  });

  it("denetimden geçmeyen yeni belirteç verilmez: geçersiz, başka uygulamanın, izinlerden biri eksik", async () => {
    const c = await ortam();
    const { o } = await c.ofis();
    for (const [ek, neden] of [
      [{ iptal: true }, /geçerli değil/],
      [{ appId: "999999999999999" }, /başka uygulamanın/],
      [{ izinler: [IZINLER[0]] }, /whatsapp_business_messaging/],
      [{ izinler: [IZINLER[1]] }, /whatsapp_business_management/],
    ]) {
      c.meta.yeniEk = ek;
      const r = await c.yenile(o, c.meta.ver());
      assert.deepEqual([r.status, r.code, r.data], [502, "kapi-wa-yenile", undefined], JSON.stringify(ek));
      assert.match(r.metaIleti, neden);
    }
  });

  it("Meta'ya ulaşılamadı / Meta 5xx: ret değil, kapi-wa-meta-ag", async () => {
    const c = await ortam();
    const { o } = await c.ofis();
    c.meta.ag = true;
    assert.deepEqual([(await c.yenile(o, c.meta.ver())).code], ["kapi-wa-meta-ag"]);
    c.meta.ag = false;
    c.meta.hata = { ileti: "Service temporarily unavailable", status: 503 };
    assert.deepEqual([(await c.yenile(o, c.meta.ver())).code], ["kapi-wa-meta-ag"]);
  });

  it("değişim yanıtında süre yoksa denetimdeki bitiş anından hesaplanır", async () => {
    const c = await ortam();
    const { o } = await c.ofis();
    c.meta.sureYok = true;
    const r = await c.yenile(o, c.meta.ver());
    assert.ok(Math.abs(r.data.expires_in - SURE_SN) <= 1, String(r.data?.expires_in));
  });

  it("WhatsApp'ı Bağla yanıtı da expires_in taşır; Meta süre vermediyse alan hiç yazılmaz", async () => {
    for (const sureYok of [false, true]) {
      const c = await ortam();
      c.meta.sureYok = sureYok;
      const { o } = await c.ofis();
      const p = await c.anahtar();
      const sir = "W258-oturum-sirri-0123456789abcdefghijklmnopq".slice(0, 43);
      const ac = await c.ham(o, `/v1/ofis/${o.id}/wa/oturum`, { v: 1, ofis: o.id, anahtar: p.acik, sirOzeti: createHash("sha256").update(sir).digest("hex"), firma: "Deneme" });
      assert.equal(ac.ok, true, ac.ham);
      const kod = await c.istek(`${KAPI}/wa/bagla/kod`, { method: "POST", headers: { "content-type": "application/json", origin: KAPI }, body: JSON.stringify({ oturum: ac.data.oturum, sir, kod: "AQD-1", wabaId: WABA, phoneNumberId: PNID, olay: "FINISH" }) });
      assert.equal(kod.status, 200, await kod.text());
      const al = await c.ham(o, `/v1/ofis/${o.id}/wa/oturum/${ac.data.oturum}/al`, { v: 1, ofis: o.id });
      assert.equal(al.data.durum, "hazir", al.ham);
      assert.deepEqual(Object.hasOwn(al.data, "expires_in") ? al.data.expires_in : null, sureYok ? null : SURE_SN);
      assert.equal(al.data.appId, APP_ID);
    }
  });
});
