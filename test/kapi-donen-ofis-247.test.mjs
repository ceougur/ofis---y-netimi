// 2.4.7 dar kontrol K1 (ders 32) — "son kaydolan kazanır" (32e89643) sonrası dönen ofis. Kontrol turu ajanının yeniden üretme betiğinden (betik + ham çıktı
// docs/kanit/2026-10-29/k1b-donen-ofis/). Bulgu 1 (ORTA): devre dışı dönemde ofisin adresine dokunan telefonun çerezi silinip dönüşte "eşli değil" kalıyordu;
// bulgu 2 (DÜŞÜK, aynı düzeltme): sınır düşmüşken dönen ofis 0 cihaz kalıyordu. Düzeltme: ofisiKapat cihazları silinmiş saymaz (devreDisi.cihazlar), kapıcı
// devre dışı dönemde çerezi reddeder ama silmez. Bulgu 3 (temizlik ↔ dönüş yarışı, kendiliğinden düzelir) DÜŞÜK → SONRAKİ SÜRÜM; testi kanıt klasöründe.
// Gerçek Cloudflare / internet YOK (genel fetch sahte Cloudflare'e bağlı, dış adres reddedilir); saat sahte (ders 13).
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import * as kapiModulu from "../bulut/kapi/kapi.mjs";
import { ofisiSil } from "../bulut/kapi/temizlik.mjs";
import { ecdsaImzala, mesaj, sha256Hex } from "../server/lib/kapi-protokol.mjs";
import { kapiIstemcisi } from "../server/lib/mobile-ozet.mjs";
import { cihaz, lisansAnahtari, ofisAnahtari } from "./kapi-ortak.mjs";
import { sahteOnbellek, sahteR2 } from "./kapi-yerel.mjs";

const { createKapi, KAPI_HIZ } = kapiModulu;
const T0 = Date.parse("2026-11-18T10:00:00+03:00");
const ALAN = "destekofis.test";
const gecmeyen = new Set(["kapi-cihaz", "kapi-ofis-degisti"]);

function sahteCloudflare() {
  const s = { tunnels: [], dns: [], calls: [], disari: [], seq: 0, engel: null };
  const yanit = (result, ok = true, status = 200) => new Response(JSON.stringify({ success: ok, errors: ok ? [] : [{ code: 1000, message: "sahte hata" }], result }), { status, headers: { "content-type": "application/json" } });
  s.fetch = async (input, init = {}) => {
    const u = new URL(typeof input === "string" ? input : input.url);
    if (u.hostname !== "api.cloudflare.com") {
      s.disari.push(String(u));
      throw new TypeError("test: dış istek yasak");
    }
    const yontem = init.method || "GET";
    s.calls.push(`${yontem} ${u.pathname}`);
    const govde = init.body ? JSON.parse(init.body) : null;
    let m;
    if (u.pathname === "/client/v4/accounts/acc/cfd_tunnel") {
      if (yontem === "GET") return yanit(s.tunnels.filter(t => t.name === u.searchParams.get("name")));
      if (yontem === "POST") {
        s.seq += 1;
        const t = { id: `${String(s.seq).padStart(8, "0")}-1111-4111-8111-111111111111`, name: govde.name };
        s.tunnels.push(t);
        return yanit(t);
      }
    }
    if ((m = u.pathname.match(/^\/client\/v4\/accounts\/acc\/cfd_tunnel\/([^/]+)\/token$/))) return yanit(`calistirma-${m[1]}`);
    if ((m = u.pathname.match(/^\/client\/v4\/accounts\/acc\/cfd_tunnel\/([^/]+)\/connections$/)) && yontem === "DELETE") {
      // Zorla yarış: belirli tünelin bağlantı silmesi bekletilir (Cloudflare API'si yavaş yanıt verdi).
      if (s.engel && s.engel.id === m[1]) {
        s.engel.ulasti();
        await s.engel.kapi;
      }
      return yanit(null);
    }
    if ((m = u.pathname.match(/^\/client\/v4\/accounts\/acc\/cfd_tunnel\/([^/]+)$/)) && yontem === "DELETE") {
      s.tunnels = s.tunnels.filter(t => t.id !== m[1]);
      return yanit({ id: m[1] });
    }
    if (u.pathname === "/client/v4/zones/zon/dns_records") {
      if (yontem === "GET") return yanit(s.dns.filter(r => r.name === u.searchParams.get("name") && r.type === u.searchParams.get("type")));
      if (yontem === "POST") {
        const r = { id: `dns${s.calls.length}`, ...govde };
        s.dns.push(r);
        return yanit(r);
      }
    }
    if ((m = u.pathname.match(/^\/client\/v4\/zones\/zon\/dns_records\/([^/]+)$/))) {
      if (yontem === "PATCH") return yanit(Object.assign(s.dns.find(r => r.id === m[1]), govde));
      if (yontem === "DELETE") {
        s.dns = s.dns.filter(r => r.id !== m[1]);
        return yanit({ id: m[1] });
      }
    }
    return yanit(null, false, 404);
  };
  return s;
}

let cf;
const gercekFetch = globalThis.fetch;
before(() => {
  cf = sahteCloudflare();
  globalThis.fetch = (...a) => cf.fetch(...a);
});
after(() => {
  globalThis.fetch = gercekFetch;
  assert.deepEqual(cf.disari, [], "dış istek yapılmamalı");
});

function ortam() {
  let t = T0;
  const lisans = lisansAnahtari();
  const env = { OZET: sahteR2(), LISANS_ANAHTARLARI: JSON.stringify(lisans.trusted), OFIS_ALANI: ALAN, CF_API_TOKEN: "test-cf-belirteci", CF_ACCOUNT_ID: "acc", CF_ZONE_ID: "zon" };
  const iletilen = [];
  const kapi = createKapi({
    now: () => t,
    onbellek: sahteOnbellek(),
    lisansFetch: async () => {
      throw new TypeError("lisans servisi yok (test)");
    },
    fetchOrigin: async request => {
      iletilen.push(request.headers.get("x-do-kapi") || "");
      return new Response(JSON.stringify({ ok: true }), { status: 200, headers: { "content-type": "application/json" } });
    },
  });
  const istek = (url, init) => kapi.fetch(new Request(url, init), env);
  const istemci = kapiIstemcisi({ url: "https://kapi.destekofis.test", fetchImpl: istek, simdi: () => t, kayitSimdi: () => (t += 1) });
  const c = {
    env,
    iletilen,
    istek,
    ilerle: ms => {
      t += ms;
    },
    now: () => t,
    belirtec: (makine, ek = {}) => lisans.belirtec({ at: t, machine: makine, licenseId: `LIS-${makine.slice(0, 6)}`, ...ek }),
    kayit: (ofis, makine, cihazlar = [], ek = {}) => istemci.kayit(ofis, { lisans: c.belirtec(makine, ek), cihazlar: cihazlar.map(x => ({ id: x.id, anahtar: x.anahtar })) }),
    async yeniOfis(makine, n = 0, ek = {}) {
      const ofis = await ofisAnahtari();
      const tels = [];
      for (let i = 0; i < n; i += 1) tels.push(await cihaz());
      return { ofis, tels, kayit: await c.kayit(ofis, makine, tels, ek) };
    },
    async okuma(ofis, tel) {
      const r = await istek(`https://${ofis.id}.${ALAN}/kapi/ozet`, { headers: await tel.basliklar("GET", t) });
      const g = await r.json().catch(() => ({}));
      return { status: r.status, code: g.code || "" };
    },
    async gecenCihaz(ofisler) {
      let n = 0;
      for (const { ofis, tels } of ofisler) for (const tel of tels) if (!gecmeyen.has((await c.okuma(ofis, tel)).code)) n += 1;
      return n;
    },
    async tunel(ofis) {
      const yol = `/v1/ofis/${ofis.id}/tunel`;
      const govde = JSON.stringify({ v: 1, ofis: ofis.id });
      const imza = await ecdsaImzala(ofis.imzaAnahtari, mesaj.ofis("POST", yol, t, await sha256Hex(govde)));
      const r = await istek(`https://kapi.destekofis.test${yol}`, { method: "POST", headers: { "content-type": "application/json", "x-do-zaman": String(t), "x-do-imza": imza }, body: govde });
      return { status: r.status, ...(await r.json().catch(() => ({}))) };
    },
    // Tarayıcı benzeri canlı istek: çerez kavanozu (Set-Cookie uygulanır).
    async canli(ofis, yol, kavanoz) {
      const headers = {};
      const cerez = Object.entries(kavanoz).map(([a, d]) => `${a}=${d}`).join("; ");
      if (cerez) headers.cookie = cerez;
      const r = await istek(`https://${ofis.id}.${ALAN}${yol}`, { headers });
      for (const satir of r.headers.getSetCookie?.() || []) {
        const [ad, ...kalan] = satir.split(";")[0].split("=");
        const deger = kalan.join("=");
        if (!deger || /Max-Age=0/i.test(satir)) delete kavanoz[ad.trim()];
        else kavanoz[ad.trim()] = deger;
      }
      return { status: r.status, code: (await r.clone().json().catch(() => ({}))).code || "" };
    },
  };
  return c;
}
const makine = i => `${String(i).padStart(4, "0")}${"cd".repeat(14)}`;
const CIHAZ_CEREZI = "__Host-hof_device";

describe("dar kontrol K1 — dönen ofis", () => {
  it("(c) dönen ofisin telefonu, devre dışı dönemde ofisin adresini açtıysa da canlı bağlantıya yeniden eşlemesiz döner (kapıcı cihaz çerezini silmemeli)", async () => {
    const c = ortam();
    const M = makine(1);
    const asil = await c.yeniOfis(M, 2);
    assert.equal(asil.kayit.ok, true);
    const [telAcan, telAcmayan] = asil.tels;
    const kavanozAcan = { [CIHAZ_CEREZI]: `${telAcan.id}.sir-acan` };
    const kavanozAcmayan = { [CIHAZ_CEREZI]: `${telAcmayan.id}.sir-acmayan` };
    // Ön koşul: devreden önce iki telefon da canlı geçer.
    assert.equal((await c.canli(asil.ofis, "/api/mobil/oturum", { ...kavanozAcan })).status, 200, "ön koşul: canlı geçer");
    const gecici = await c.yeniOfis(M, 0); // yeniden kurulum: yeni ofis kimliği makineyi devraldı
    assert.equal(gecici.kayit.ok, true);
    // Devre dışı dönemde telefon uygulamayı açar (sayfa + API isteği).
    const sayfa = await c.canli(asil.ofis, "/mobil/", kavanozAcan);
    const api = await c.canli(asil.ofis, "/api/mobil/oturum", kavanozAcan);
    console.log("devre dışı dönemde: sayfa", sayfa, "api", api, "çerez kaldı mı:", CIHAZ_CEREZI in kavanozAcan);
    c.ilerle(1_000);
    const geri = await c.kayit(asil.ofis, M, asil.tels); // eski veri geri yüklendi
    assert.equal(geri.ok, true, `ön koşul: asıl kurulum makineyi geri aldı: ${JSON.stringify(geri)}`);
    // Kontrol: devre dışı dönemde açılmayan telefon döner.
    assert.equal((await c.canli(asil.ofis, "/api/mobil/oturum", kavanozAcmayan)).status, 200, "kontrol: açmayan telefon canlı geçer");
    // Asıl iddia: açan telefon da dönmeli (cihaz listede, programda kayıtlı; yeniden eşleme gerekmemeli).
    const sonra = await c.canli(asil.ofis, "/api/mobil/oturum", kavanozAcan);
    assert.equal(sonra.status, 200, `devre dışı dönemde adresi açan telefon dönüşte canlı geçmeli; gelen ${JSON.stringify(sonra)}, çerez kavanozu ${JSON.stringify(kavanozAcan)} (kapıcı devre dışı dönemde __Host-hof_device'ı sildi → cihaz listede ama sırrını yitirdi)`);
  });

  it("(a/P5) cihaz sınırı düştükten sonra (P5: mevcutlar sürer) devre dışı kalıp dönen ofisin mevcut cihazları sürer; makine el değiştirince toplam 0 cihaz kalmaz", async () => {
    const c = ortam();
    const M = makine(2);
    const asil = await c.yeniOfis(M, 3, { mobileDevices: 3 });
    assert.equal(asil.kayit.ok, true);
    c.ilerle(1_000);
    const p5 = await c.kayit(asil.ofis, M, asil.tels, { mobileDevices: 2 });
    assert.equal(p5.ok, true, `ön koşul P5: sınır 2'ye düşünce mevcut 3 cihaz sürer: ${JSON.stringify(p5)}`);
    assert.equal(await c.gecenCihaz([asil]), 3, "ön koşul P5: 3 cihaz geçiyor");
    const gecici = await c.yeniOfis(M, 1, { mobileDevices: 2 });
    assert.equal(gecici.kayit.ok, true);
    c.ilerle(1_000);
    const geri = await c.kayit(asil.ofis, M, asil.tels, { mobileDevices: 2 });
    const gecen = await c.gecenCihaz([asil, gecici]);
    console.log("dönüş kaydı:", JSON.stringify(geri), "geçen cihaz:", gecen, "geçici ofis:", (await c.okuma(gecici.ofis, gecici.tels[0])).code);
    assert.equal(geri.ok, true, `dönen ofis (P5'le 3 cihazlı) kabul edilmeli: ${JSON.stringify(geri)}`);
    assert.equal(gecen, 3, "dönen ofisin P5 cihazları geçmeli");
  });

  it("(a/e) aynı makinede iki canlı kurulum sırayla yeniden kaydolur: her an en çok 3 cihaz; ilk kurulan geri döner, dönüşten sonra öbürü 429 alır; etkin olmayanın tüneli kalmaz", async () => {
    const c = ortam();
    const M = makine(4);
    const a = await c.yeniOfis(M, 3);
    const b = await c.yeniOfis(M, 3);
    const t0 = await c.tunel(b.ofis);
    assert.equal(t0.status, 200);
    // Beklenti 24.12.2026'da değişti (önceden günde ofisDegisimGunluk el değişimi): iki canlı kurulumda ilk kurulan (yerleşik) bir kez geri döner ve kalır;
    // öbürü sonraki 24 saat makineyi devralamaz. "Aynı anda en çok 3 cihaz" ve "en çok bir tünel" değişmez.
    let kabul = 2; // iki ilk kayıt: ikisi de değişim
    let hiz = 0;
    let sahip = b;
    for (let i = 0; i < 30; i += 1) {
      c.ilerle(60_000);
      const kim = i % 2 === 0 ? a : b;
      const r = await c.kayit(kim.ofis, M, kim.tels);
      if (r.ok) {
        if (kim !== sahip) kabul += 1;
        sahip = kim;
        assert.equal((await c.tunel(kim.ofis)).status, 200);
      } else {
        assert.deepEqual([r.status, r.code], [429, "kapi-hiz"], JSON.stringify(r));
        hiz += 1;
      }
      const gecen = await c.gecenCihaz([a, b]);
      assert.ok(gecen <= 3, `tur ${i}: aynı anda ${gecen} cihaz geçiyor`);
    }
    console.log("kabul edilen el değişimi:", kabul, "429:", hiz, "tünel:", cf.tunnels.filter(t => [a, b].some(o => t.name === `destekofis-${o.ofis.id}`)).length);
    assert.equal(kabul, 3, "a, b ve a'nın dönüşü");
    assert.equal(sahip, a, "yerleşik ofis kalır");
    assert.equal(hiz, 15, "dönüşten sonra yalnız öbür kurulum 429 alır");
    assert.ok(cf.tunnels.filter(t => [a, b].some(o => t.name === `destekofis-${o.ofis.id}`)).length <= 1, "en çok bir tünel");
  });

  it("(b) yeniden oynatma: devre dışı ofisin ESKİ kaydının aynı baytları (yakalanmış) dönüşte de sonradan da reddedilir; B'nin eski kaydı makineyi geri alamaz", async () => {
    const c = ortam();
    const M = makine(5);
    // Kayıt isteklerini yakalayan istemci.
    const yakalanan = [];
    const yakalayici = async (url, init) => {
      const kopya = { url, init: { ...init, body: init.body } };
      yakalanan.push(kopya);
      return c.istek(url, init);
    };
    const istemci = kapiIstemcisi({ url: "https://kapi.destekofis.test", fetchImpl: yakalayici, simdi: () => c.now(), kayitSimdi: () => (c.ilerle(1), c.now()) });
    const kayit = (ofis, tels) => istemci.kayit(ofis, { lisans: c.belirtec(M), cihazlar: tels.map(x => ({ id: x.id, anahtar: x.anahtar })) });
    const a = { ofis: await ofisAnahtari(), tels: [await cihaz(), await cihaz(), await cihaz()] };
    assert.equal((await kayit(a.ofis, a.tels)).ok, true);
    const aEskiKayit = yakalanan.at(-1);
    c.ilerle(1_000);
    assert.equal((await kayit(a.ofis, a.tels.slice(0, 2))).ok, true, "A üçüncü cihazı sildi");
    const b = { ofis: await ofisAnahtari(), tels: [await cihaz()] };
    assert.equal((await kayit(b.ofis, b.tels)).ok, true, "B devraldı");
    const bKayit = yakalanan.at(-1);
    const oynat = async k => {
      const r = await c.istek(k.url, k.init);
      return { status: r.status, ...(await r.json().catch(() => ({}))) };
    };
    const r1 = await oynat(aEskiKayit);
    assert.equal(r1.ok, false, `A'nın eski (3 cihazlı) kaydı yeniden oynatılınca makineyi geri almamalı: ${JSON.stringify(r1)}`);
    assert.equal((await c.okuma(b.ofis, b.tels[0])).code, "kapi-ozet-yok", "B sürer");
    c.ilerle(1_000);
    assert.equal((await kayit(a.ofis, a.tels.slice(0, 2))).ok, true, "A döner (2 cihaz)");
    assert.equal((await c.okuma(a.ofis, a.tels[2])).code, "kapi-cihaz", "silinen üçüncü cihaz dönen ofisle geri gelmez");
    const r2 = await oynat(bKayit);
    assert.equal(r2.ok, false, `B'nin yakalanmış kaydı yeniden oynatılınca makineyi geri almamalı: ${JSON.stringify(r2)}`);
    const r3 = await oynat(aEskiKayit);
    assert.equal(r3.ok, false, `A'nın eski kaydı dönüşten sonra da reddedilmeli: ${JSON.stringify(r3)}`);
    assert.equal(await c.gecenCihaz([a, b]), 2, "yalnız A'nın 2 cihazı");
    console.log("oynatma yanıtları:", r1.code, r2.code, r3.code);
  });

  it("(c) devre dışıyken programda silinen cihaz dönüşte gelmez; silinen cihazın çerezi silinir (B1)", async () => {
    const c = ortam();
    const M = makine(6);
    const a = await c.yeniOfis(M, 3);
    const b = await c.yeniOfis(M, 0);
    assert.equal(b.kayit.ok, true);
    c.ilerle(1_000);
    const geri = await c.kayit(a.ofis, M, a.tels.slice(0, 2)); // devre dışıyken üçüncü cihaz silindi, güvenlik kaydı
    assert.equal(geri.ok, true);
    assert.equal((await c.okuma(a.ofis, a.tels[2])).code, "kapi-cihaz");
    const kavanoz = { [CIHAZ_CEREZI]: `${a.tels[2].id}.x` };
    const r = await c.canli(a.ofis, "/api/mobil/oturum", kavanoz);
    assert.equal(r.code, "kapi-cihaz");
    assert.equal(CIHAZ_CEREZI in kavanoz, false, "silinen cihazın çerezi silinir");
    assert.equal(await c.gecenCihaz([a, b]), 2);
  });
});

describe("yerleşik ofis: geri dönüş ve dönüşten sonraki koruma", () => {
  const DK = 60_000;
  const GUN = 86_400_000;
  const SAAT = 3_600_000;
  const kod = r => (r.ok ? 200 : `${r.status} ${r.code}`);
  const RET = "429 kapi-hiz";
  const kur = async (M, tel = 1) => {
    const c = ortam();
    const asil = await c.yeniOfis(M, tel);
    assert.equal(asil.kayit.ok, true, "ön koşul: asıl ofis kayıtlı");
    c.ilerle(DK);
    return { c, asil };
  };
  const nesne = async (c, M) => (await c.env.OZET.get(`makine/${M}.json`)).json();

  it("asıl → başka → asıl kabul, sonra başkası 429; asılın telefonları yeniden eşlemesiz geçer", async () => {
    const M = makine(21);
    const { c, asil } = await kur(M, 3);
    const baska = await c.yeniOfis(M, 2);
    assert.equal(baska.kayit.ok, true, "yeniden kurulum hemen kabul");
    c.ilerle(DK);
    assert.equal(kod(await c.kayit(asil.ofis, M, asil.tels)), 200, "asıl ofis döner");
    c.ilerle(DK);
    assert.equal(kod(await c.kayit(baska.ofis, M, baska.tels)), RET, "dönüşten sonra öbür kurulum");
    assert.equal(kod((await c.yeniOfis(M, 1)).kayit), RET, "dönüşten sonra yepyeni kurulum");
    for (const tel of asil.tels) assert.equal((await c.okuma(asil.ofis, tel)).code, "kapi-ozet-yok", "asıl ofisin telefonu kapıdan geçer");
    assert.equal(await c.gecenCihaz([asil, baska]), 3);
  });

  it("başka kurulumlar günlük değişim hakkını bitirse de asıl ofis döner; dönüşü hakka sayılmaz", async () => {
    const M = makine(22);
    const { c, asil } = await kur(M);
    for (let i = 1; i < KAPI_HIZ.ofisDegisimGunluk; i += 1) assert.equal((await c.yeniOfis(M)).kayit.ok, true, `${i + 1}. değişim`);
    assert.equal(kod((await c.yeniOfis(M)).kayit), RET, "ön koşul: günlük hak bitti");
    assert.equal(kod(await c.kayit(asil.ofis, M, asil.tels)), 200, "asıl ofis hak bitmişken de döner");
    assert.deepEqual((await nesne(c, M)).degisim.n, KAPI_HIZ.ofisDegisimGunluk, "dönüş sayılmaz");
    assert.equal((await c.okuma(asil.ofis, asil.tels[0])).code, "kapi-ozet-yok");
  });

  it("koruma geçen süreyle ölçülür: 23 saat 58 dk sonra 429, 24 saat 1 dk sonra kabul", async () => {
    const M = makine(23);
    const { c, asil } = await kur(M);
    const baska = await c.yeniOfis(M);
    assert.equal(kod(await c.kayit(asil.ofis, M)), 200);
    c.ilerle(24 * SAAT - 2 * DK);
    assert.equal(kod(await c.kayit(baska.ofis, M)), RET);
    c.ilerle(3 * DK);
    assert.equal(kod(await c.kayit(baska.ofis, M)), 200);
  });

  it("İstanbul gün dönümü korumayı bitirmez: dönüş 23:59, başka kurulum 00:01'de 429", async () => {
    const M = makine(24);
    const { c, asil } = await kur(M);
    const baska = await c.yeniOfis(M);
    c.ilerle(Date.parse("2026-11-18T23:59:00+03:00") - c.now());
    assert.equal(kod(await c.kayit(asil.ofis, M)), 200);
    c.ilerle(2 * DK);
    assert.equal(kod(await c.kayit(baska.ofis, M)), RET);
    c.ilerle(24 * SAAT);
    assert.equal(kod(await c.kayit(baska.ofis, M)), 200, "ertesi gece");
  });

  it("makineyi 59 gün 23 saat tutan kurulum yerleşik olmaz, 60 gün tutan olur", async () => {
    for (const [i, sure, yerlesik] of [[0, 60 * GUN - SAAT, "asil"], [1, 60 * GUN, "baska"]]) {
      const M = makine(25 + i);
      const { c, asil } = await kur(M);
      const baska = await c.yeniOfis(M);
      c.ilerle(sure);
      assert.equal(kod(await c.kayit(asil.ofis, M)), 200, "asıl ofis her iki durumda bir kez döner");
      c.ilerle(DK);
      const r = await c.kayit(baska.ofis, M);
      assert.equal(kod(r), yerlesik === "asil" ? RET : 200, `${sure / GUN} gün tuttuktan sonra`);
      assert.equal((await nesne(c, M)).ev, (yerlesik === "asil" ? asil : baska).ofis.id);
      if (yerlesik === "baska") assert.equal(kod(await c.kayit(asil.ofis, M)), RET, "yeni yerleşik ofis de korunur");
    }
  });

  it("önceki biçimdeki makine nesnesinde (yerleşik alanı yok) o anki ofis yerleşik sayılır", async () => {
    const M = makine(27);
    const { c, asil } = await kur(M);
    const { ev, evDonus, tunelIlk, tunelOfis, ...eski } = await nesne(c, M);
    await c.env.OZET.put(`makine/${M}.json`, JSON.stringify(eski));
    const baska = await c.yeniOfis(M);
    assert.equal(baska.kayit.ok, true);
    assert.equal(kod(await c.kayit(asil.ofis, M)), 200);
    assert.equal(kod(await c.kayit(baska.ofis, M)), RET);
    assert.equal((await nesne(c, M)).ev, asil.ofis.id);
  });

  it("araya giren ofis saatlik kayıt ve tünel hakkını bitirse de asıl ofisin kaydı ve tüneli kabul", async () => {
    const M = makine(28);
    const { c, asil } = await kur(M);
    const baska = await c.yeniOfis(M);
    for (let i = 0; i < KAPI_HIZ.tunelSaatlik; i += 1) assert.equal((await c.tunel(baska.ofis)).status, 200, `${i + 1}. tünel başvurusu`);
    assert.equal((await c.tunel(baska.ofis)).code, "kapi-hiz", "ön koşul: saatlik tünel hakkı bitti");
    let kayit = 0;
    while (kayit <= KAPI_HIZ.kayitSaatlik && (await c.kayit(baska.ofis, M)).ok) kayit += 1;
    assert.equal((await nesne(c, M)).kayit.n, KAPI_HIZ.kayitSaatlik, `ön koşul: saatlik kayıt hakkı bitti (${kayit})`);
    assert.equal(kod(await c.kayit(asil.ofis, M)), 200, "asıl ofisin kaydı");
    assert.equal((await c.tunel(asil.ofis)).status, 200, "asıl ofisin tüneli");
  });

  it("mobil kaydı silinmiş ofis (lisansı bitip yenilenen) makinesine döner ve yerleşik kalır", async () => {
    const M = makine(29);
    const { c, asil } = await kur(M);
    const kayit = await c.env.OZET.get(`ofis/${asil.ofis.id}/meta.json`);
    assert.equal(await ofisiSil(c.env, { veri: await kayit.json(), etag: kayit.etag }, { neden: "deneme", simdi: c.now() }), true, "ön koşul: kayıt silindi");
    assert.deepEqual([(await nesne(c, M)).ofis, (await nesne(c, M)).ev], [null, asil.ofis.id], "eşleme boş, yerleşik ofis duruyor");
    c.ilerle(DK);
    assert.equal(kod(await c.kayit(asil.ofis, M)), 200);
    const baska = await c.yeniOfis(M);
    assert.equal(baska.kayit.ok, true);
    assert.equal(kod(await c.kayit(asil.ofis, M)), 200);
    assert.equal(kod(await c.kayit(baska.ofis, M)), RET);
  });

  it("kapıcının saati geri giderse koruma uygulanmaz (müşteri lehine)", async () => {
    const M = makine(30);
    const { c, asil } = await kur(M);
    const baska = await c.yeniOfis(M);
    c.ilerle(2 * SAAT);
    assert.equal(kod(await c.kayit(asil.ofis, M)), 200);
    c.ilerle(-SAAT);
    assert.equal(kod(await c.kayit(baska.ofis, M)), 200);
  });
});
