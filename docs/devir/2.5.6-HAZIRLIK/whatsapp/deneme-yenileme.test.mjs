// 2.4.8 W7 — "WhatsApp'ı Bağla" (Embedded Signup v5 + birlikte kullanım; plan docs/erp/WHATSAPP-API-PLANI-2.4.8.md §2.8, §4, §6 W7, §11 S4 A).
// (A) kapıcı (bulut/kapi/kapi.mjs + wa-bagla.mjs) Node'da: sahte R2, sahte saat, SAHTE Meta (kod → belirteç değişimi); (B) GERÇEK program + yerel kapıcı +
// sahte Graph (test/whatsapp-sahte-graph.mjs). Gerçek Meta'ya, Cloudflare'e, lisans servisine istek YOK (ders 30; Meta adresi bu dosyada yazılmaz —
// test/whatsapp-meta-izolasyon.test.mjs). "Nasıl bozulur" (plan §8 GÜVENLİK): App Secret programa / sayfaya / yanıta sızar; kod değişimi imzasız ya da başka
// ofisin oturumuna bağlanır; kod iki kez kullanılır; kapıcı belirteci düz saklar ya da 10 dk'dan uzun tutar; Meta onayı yokken ileti anlaşılmaz.
// Eski kodda (8ef48138) uçlar ve modül yok → beklenen nedenle kırmızı (404 / modül bulunamadı).
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { describe, it } from "node:test";
import { createKapi } from "../bulut/kapi/kapi.mjs";
// Ad alanıyla: eski kodda (W7 yardımcıları yok) dosya yine yüklenir, denetimler davranışla kırmızı olur (ders 38).
import * as protokol from "../server/lib/kapi-protokol.mjs";
import { kapiIstemcisi } from "../server/lib/mobile-ozet.mjs";
import { createClock } from "../server/lib/clock.mjs";
import { loginAdmin, startTestServer } from "./helpers.mjs";
import { lisansAnahtari, ofisAnahtari } from "./kapi-ortak.mjs";
import { sahteOnbellek, sahteR2, startKapi } from "./kapi-yerel.mjs";
import { rawRequest } from "./mobil-uzak-ortak.mjs";
import { startFakeGraph } from "./whatsapp-sahte-graph.mjs";

const T0 = Date.parse("2026-11-20T10:00:00+03:00");
const ALAN = "destekofis.test";
const KAPI = `kapi.${ALAN}`;
const APP_ID = "1505264761663625";
const CONFIG_ID = "990011223344556";
const SIR = "DESTEKOFIS-META-APP-SECRET-0123456789abcdef";
const META_BELIRTEC = "EAAG-isletme-belirteci-W7-0123456789";
const WABA = "102290129340398";
const PNID = "106540352242922";
const ONAY = "Bu bağlantı DestekOfis'in Meta onayından sonra çalışır; şimdilik Elle Bağla.";
const WA_ENV = { WA_UYGULAMA_KIMLIGI: APP_ID, WA_KURULUM_KIMLIGI: CONFIG_ID, WA_UYGULAMA_SIRRI: SIR, WA_GRAPH_URL: "https://meta.kapi.test" };
// Taşınamaz bağlantı (bağımsız gözden geçirme ORTA; ayrıntılı denetimler test/whatsapp-w7-tasinma-248.test.mjs): programın oturum sırrı (yalnız özeti kapıcıya) —
// burada sayfanın postMessage ile aldığı sır yerine sabit bir değer.
const OTURUM_SIRRI = "W7-oturum-sirri-0123456789abcdefghijklmnopqr".slice(0, 43);
const SIR_OZETI = createHash("sha256").update(OTURUM_SIRRI).digest("hex");

/** Sahte Meta (yalnız kod → belirteç değişimi): istek kaydı; hata / gizli yankısı düğmeleri. */
function sahteMeta() {
  const m = { istekler: [], hata: null, yanki: false, hedefler: [WABA], numaralar: [PNID] };
  const jsonYanit = veri => new Response(JSON.stringify(veri), { status: 200, headers: { "content-type": "application/json" } });
  m.fetch = async url => {
    const u = new URL(url);
    m.istekler.push({ host: u.host, path: u.pathname, query: Object.fromEntries(u.searchParams) });
    // 18.12.2026 D0 (Embedded Signup v5): kimlikler sayfadan gelmezse kapıcı Meta'dan sorar.
    if (u.pathname.endsWith("/debug_token")) return jsonYanit({ data: { is_valid: true, granular_scopes: [{ scope: "whatsapp_business_management", target_ids: m.hedefler }, { scope: "whatsapp_business_messaging", target_ids: m.hedefler }] } });
    if (u.pathname.endsWith("/phone_numbers")) return jsonYanit({ data: m.numaralar.map(id => ({ id })) });
    if (m.hata) {
      const ileti = m.yanki ? `${m.hata} client_secret=${u.searchParams.get("client_secret")} code=${u.searchParams.get("code")}` : m.hata;
      return new Response(JSON.stringify({ error: { message: ileti, type: "OAuthException", code: 100, fbtrace_id: "Abc" } }), { status: 400, headers: { "content-type": "application/json" } });
    }
    return new Response(JSON.stringify({ access_token: META_BELIRTEC, token_type: "bearer" }), { status: 200, headers: { "content-type": "application/json" } });
  };
  return m;
}

async function ortam({ ekEnv = WA_ENV, lisansEk = {} } = {}) {
  let t = T0;
  const lisans = lisansAnahtari();
  const r2 = sahteR2();
  const meta = sahteMeta();
  const kapi = createKapi({ now: () => t, onbellek: sahteOnbellek(), lisansFetch: async () => ({ json: async () => ({ ok: false }) }), waFetch: meta.fetch, fetchOrigin: async () => new Response("{}", { status: 200 }) });
  const env = { OZET: r2, LISANS_ANAHTARLARI: JSON.stringify(lisans.trusted), OFIS_ALANI: ALAN, ...ekEnv };
  const istek = (url, init) => kapi.fetch(new Request(url, init), env);
  const istemci = kapiIstemcisi({ url: `https://${KAPI}`, fetchImpl: istek, simdi: () => t, kayitSimdi: () => (t += 1) });
  const c = {
    r2,
    meta,
    env,
    now: () => t,
    ilerle: ms => {
      t += ms;
    },
    istemci,
    async ofis(makine = "ab".repeat(16)) {
      const o = await ofisAnahtari();
      const r = await istemci.kayit(o, { lisans: lisans.belirtec({ at: t, machine: makine, licenseId: `LIS-${makine.slice(0, 6)}`, ...lisansEk }), cihazlar: [] });
      return { o, r };
    },
    async programAnahtari() {
      const cift = await globalThis.crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, false, ["deriveBits"]);
      const jwk = await globalThis.crypto.subtle.exportKey("jwk", cift.publicKey);
      return { gizli: cift.privateKey, acik: { kty: "EC", crv: "P-256", x: jwk.x, y: jwk.y } };
    },
    // İmzasız / başka anahtarla imzalı istek (ofis kanalı taklidi).
    async ham(o, yol, govde, { imzaAnahtari = o.imzaAnahtari, imzasiz = false } = {}) {
      const metin = JSON.stringify(govde);
      const basliklar = { "content-type": "application/json", "x-do-zaman": String(t) };
      if (!imzasiz) basliklar["x-do-imza"] = await protokol.ecdsaImzala(imzaAnahtari, protokol.mesaj.ofis("POST", yol, t, await protokol.sha256Hex(metin)));
      const r = await istek(`https://${KAPI}${yol}`, { method: "POST", headers: basliklar, body: metin });
      return { status: r.status, ...(await r.json().catch(() => ({}))) };
    },
    // Programın imzalı kanalı (server/lib/mobile-ozet.mjs waOturum / waAl ile aynı istek; burada doğrudan — eski kodda da koşar).
    waOturum: (o, anahtar) => c.ham(o, `/v1/ofis/${o.id}/wa/oturum`, { v: 1, ofis: o.id, anahtar, sirOzeti: SIR_OZETI, firma: "Deneme Ticaret Ltd" }),
    waAl: (o, oturum) => c.ham(o, `/v1/ofis/${o.id}/wa/oturum/${oturum}/al`, { v: 1, ofis: o.id }),
    async sayfa() {
      const r = await istek(`https://${KAPI}/wa/bagla`, { headers: { accept: "text/html", "sec-fetch-mode": "navigate" } });
      return { status: r.status, metin: await r.text(), csp: r.headers.get("content-security-policy") || "" };
    },
    async kod(govde, { origin = `https://${KAPI}` } = {}) {
      const r = await istek(`https://${KAPI}/wa/bagla/kod`, { method: "POST", headers: { "content-type": "application/json", ...(origin ? { origin } : {}) }, body: JSON.stringify({ sir: OTURUM_SIRRI, ...govde }) });
      return { status: r.status, ...(await r.json().catch(() => ({}))) };
    },
    r2Metni: () => [...r2.nesneler.values()].map(k => new TextDecoder().decode(k.veri)).join("\n"),
  };
  return c;
}


const YENI = "EAAG-yenilenmis-belirtec-9876543210";
const j = (v, s = 200) => new Response(JSON.stringify(v), { status: s, headers: { "content-type": "application/json" } });
// Meta'nın yenileme ucu: hal = "oldu" | "red" | "ag"
function yenileyenMeta(c, hal) {
  const asil = c.meta.fetch;
  c.yenile = [];
  c.meta.hal = hal;
  return async (url, init) => {
    const u = new URL(url), q = u.searchParams;
    if (q.get("grant_type") === "fb_exchange_token") {
      c.yenile.push(Object.fromEntries(q));
      if (hal === "ag") throw new Error("kopuk");
      if (hal === "red") return j({ error: { message: `(#100) red ${q.get("client_secret")} ${q.get("fb_exchange_token")}`, type: "OAuthException", code: 100, error_subcode: 33 } }, 400);
      return j({ access_token: YENI, expires_in: 5184000 });
    }
    if (u.pathname.endsWith("/debug_token") && c.meta.bozuk) throw new Error("kopuk");
    return asil(url, init);
  };
}
async function yurut(hal, { hedef = true, bozukR2 = false, iki = false, arka = false } = {}) {
  const lisans = lisansAnahtari(), r2 = sahteR2(), c = { meta: sahteMeta() };
  let t = T0;
  const mf = yenileyenMeta(c, hal);
  const kapi = createKapi({ now: () => t, onbellek: sahteOnbellek(), lisansFetch: async () => ({ json: async () => ({ ok: false }) }), waFetch: mf, fetchOrigin: async () => new Response("{}") });
  const env = { OZET: r2, LISANS_ANAHTARLARI: JSON.stringify(lisans.trusted), OFIS_ALANI: ALAN, ...WA_ENV };
  const istek = (u, i) => kapi.fetch(new Request(u, i), env);
  const ist = kapiIstemcisi({ url: `https://${KAPI}`, fetchImpl: istek, simdi: () => t, kayitSimdi: () => (t += 1) });
  const o = await ofisAnahtari();
  assert.equal((await ist.kayit(o, { lisans: lisans.belirtec({ at: t, machine: "ab".repeat(16), licenseId: "LIS-ab" }), cihazlar: [] })).ok, true);
  if (hedef !== null) env.WA_DENEME_OFIS = hedef ? o.id : "baska-ofis";
  const isler = [];
  if (arka) env.WA_BEKLE = is => isler.push(is);
  if (bozukR2) { const put = r2.put.bind(r2); r2.put = (k, ...a) => (k.startsWith("wa-deneme/") ? Promise.reject(new Error("dolu")) : put(k, ...a)); }
  const ham = async (yol, govde) => {
    const m = JSON.stringify(govde);
    const r = await istek(`https://${KAPI}${yol}`, { method: "POST", headers: { "content-type": "application/json", "x-do-zaman": String(t), "x-do-imza": await protokol.ecdsaImzala(o.imzaAnahtari, protokol.mesaj.ofis("POST", yol, t, await protokol.sha256Hex(m))) }, body: m });
    return r.json();
  };
  for (let i = 0; i < (iki ? 2 : 1); i++) {
    t += 1000;
    const cift = await globalThis.crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, false, ["deriveBits"]);
    const jwk = await globalThis.crypto.subtle.exportKey("jwk", cift.publicKey);
    const ac = await ham(`/v1/ofis/${o.id}/wa/oturum`, { v: 1, ofis: o.id, anahtar: { kty: "EC", crv: "P-256", x: jwk.x, y: jwk.y }, sirOzeti: SIR_OZETI, firma: "D" });
    assert.equal(ac.ok, true, JSON.stringify(ac));
    const k = await istek(`https://${KAPI}/wa/bagla/kod`, { method: "POST", headers: { "content-type": "application/json", origin: `https://${KAPI}` }, body: JSON.stringify({ sir: OTURUM_SIRRI, oturum: ac.data.oturum, kod: `AQD-kod-tek-kullanimlik-000${i}`, wabaId: WABA, phoneNumberId: PNID, olay: "FINISH" }) });
    assert.equal(k.status, 200);
    t += 1000;
    const al = await ham(`/v1/ofis/${o.id}/wa/oturum/${ac.data.oturum}/al`, { v: 1, ofis: o.id });
    assert.equal(al.data?.durum, "hazir");
    assert.equal(await protokol.waCoz(cift.privateKey, al.data.sifreli, protokol.waBaglam(o.id, ac.data.oturum)), META_BELIRTEC, "programa giden anahtar hep ilk anahtar");
  }
  if (arka) assert.equal(isler.length, 1);
  await Promise.all(isler);
  const n = r2.nesneler.get("wa-deneme/sonuc.json");
  const metin = [...r2.nesneler.values()].map(x => new TextDecoder().decode(x.veri)).join("\n");
  for (const g of [SIR, META_BELIRTEC, YENI]) assert.ok(!metin.includes(g), "kovada anahtar / sır yok");
  return { c, sonuc: n ? JSON.parse(new TextDecoder().decode(n.veri)) : null };
}
describe("yenileme denemesi", () => {
  it("hedef ofis: bir kez çağrılır, sonuç yazılır, anahtar yazılmaz", async () => {
    const { c, sonuc } = await yurut("oldu");
    assert.equal(c.yenile.length, 1);
    assert.deepEqual(c.yenile[0], { grant_type: "fb_exchange_token", client_id: APP_ID, client_secret: SIR, set_token_expires_in_60_days: "true", fb_exchange_token: META_BELIRTEC });
    assert.deepEqual([sonuc.yenileme.oldu, sonuc.yenileme.expires_in, sonuc.yeni.gecerli, sonuc.eskiSonra.gecerli], [true, 5184000, true, true]);
  });
  it("ikinci bağlamada yinelenmez", async () => assert.equal((await yurut("oldu", { iki: true })).c.yenile.length, 1));
  it("Meta reddi: sebep yazılır, sır ve anahtar ayıklanır, bağlama sürer", async () => {
    const { sonuc } = await yurut("red");
    assert.deepEqual([sonuc.yenileme.oldu, sonuc.yenileme.durum, sonuc.yenileme.hata.kod, sonuc.yenileme.hata.alt], [false, 400, 100, 33]);
    assert.match(sonuc.yenileme.hata.ileti, /\(#100\) red \[gizli\] \[gizli\]/);
  });
  it("arka planda: yanıt beklemez, sonuç yine yazılır", async () => {
    const { c, sonuc } = await yurut("oldu", { arka: true });
    assert.deepEqual([c.yenile.length, sonuc.yenileme.oldu, sonuc.eskiSonra.gecerli], [1, true, true]);
  });
  it("ağ koparsa bağlama sürer", async () => assert.equal((await yurut("ag")).sonuc.yenileme.durum, 0));
  it("kova yazmazsa bağlama sürer", async () => assert.equal((await yurut("oldu", { bozukR2: true })).sonuc, null));
  for (const [ad, hedef] of [["başka ofis", false], ["ayar yok", null]])
    it(`${ad}: deneme hiç çalışmaz`, async () => { const { c, sonuc } = await yurut("oldu", { hedef }); assert.deepEqual([c.yenile.length, sonuc], [0, null]); });
});
