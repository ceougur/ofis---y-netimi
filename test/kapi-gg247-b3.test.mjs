// 2.4.7 bağımsız gözden geçirme B3 (YÜKSEK) — kalıcı test (yeniden üretme betiği gg247-ana-tekrar/b3-tek-lisans-cok-ofis.test.mjs'ten).
// Bulgu: kapıcının 3 cihaz sınırı (K13; M3-TASARIM §5 "program atlatılıp kapıcıya doğrudan kayıt yapılsa da sınır aşılamaz") OFİS KİMLİĞİ başınaydı: aynı lisans
// belirteciyle (aynı makine) istenen sayıda yeni ofis kimliği (kendi ürettiği anahtarla) kaydedilip her birine 3 cihaz ve AYRI tünel + DNS kaydı alınabiliyordu;
// hız sınırı yoktu. Ücretsiz Cloudflare alanında 200 DNS kaydı sınırı → kota tüketilebilir.
// BAŞ MİMAR KARARI: kapıcıda makine (belirteçteki machine) → ofis TEK eşleme; aynı makine yeni ofis kimliğiyle gelirse eskisi devre dışı (cihazları düşer, tüneli +
// DNS kaydı silinir), yeni ofis kabul; tünel yalnız güncel ofise; kayıt/tünel uçlarına makine başına hız sınırı + günlük yeni ofis tavanı; DENEME belirteci aynı
// kurallarla. Uygulama: bulut/kapi/makine.mjs (+ kapi.mjs, tunel.mjs).
// Gerçek Cloudflare'e istek YOK (ders 30): genel fetch yalnız sahte Cloudflare API'sini (api.cloudflare.com adı) yanıtlar, başka her adresi reddedip kaydeder;
// son denetim o listenin boş olduğunu iddia eder. Saat sahte (ders 13): İstanbul gün dönümü ve saat dönümü elle geçilir.
// Eski kodda (e73e9860) kırmızı: aynı anda 12 cihaz geçer, 5 tünel + 5 DNS kaydı kalır, hiçbir hız sınırı 429 vermez (ders 7/38: iletiler bu nedeni söyler).
import assert from "node:assert/strict";
import { after, afterEach, before, describe, it } from "node:test";
import * as kapiModulu from "../bulut/kapi/kapi.mjs";
import { ecdsaImzala, mesaj, sha256Hex } from "../server/lib/kapi-protokol.mjs";
import { kapiIstemcisi } from "../server/lib/mobile-ozet.mjs";
import { trGunu } from "../server/lib/kapi-protokol.mjs";
import { cihaz, lisansAnahtari, ofisAnahtari } from "./kapi-ortak.mjs";
import { sahteOnbellek, sahteR2 } from "./kapi-yerel.mjs";

const { createKapi } = kapiModulu;
// Sınırlar kapıcının adlı sabitinden (eski kodda yok → kararın örnek sayıları; kırmızı kanıt "429 gelmedi" iletisiyle).
const HIZ = kapiModulu.KAPI_HIZ ?? { kayitSaatlik: 240, tunelSaatlik: 30, ofisDegisimGunluk: 10, yeniOfisGunluk: 50 };
const T0 = Date.parse("2026-11-18T10:00:00+03:00");
const ALAN = "destekofis.test";
const SAAT = 3_600_000;
const gecmeyen = new Set(["kapi-cihaz", "kapi-ofis-degisti"]);

// Sahte Cloudflare API (tünel + DNS; silme dahil). Genel fetch'in yerine geçer; başka adres reddedilir ve kaydedilir.
function sahteCloudflare() {
  const s = { tunnels: [], dns: [], calls: [], disari: [], silmeBozuk: false, seq: 0, dnsToplam: null };
  const yanit = (result, ok = true, status = 200) => new Response(JSON.stringify({ success: ok, errors: ok ? [] : [{ code: 1000, message: "sahte hata" }], result }), { status, headers: { "content-type": "application/json" } });
  s.fetch = async (input, init = {}) => {
    const u = new URL(typeof input === "string" ? input : input.url);
    if (u.hostname !== "api.cloudflare.com") {
      s.disari.push(String(u));
      throw new TypeError("test: dış istek yasak");
    }
    assert.equal(init.headers?.authorization, "Bearer test-cf-belirteci");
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
    if ((m = u.pathname.match(/^\/client\/v4\/accounts\/acc\/cfd_tunnel\/([^/]+)\/connections$/)) && yontem === "DELETE") return s.silmeBozuk ? yanit(null, false, 503) : yanit(null);
    if ((m = u.pathname.match(/^\/client\/v4\/accounts\/acc\/cfd_tunnel\/([^/]+)$/)) && yontem === "DELETE") {
      if (s.silmeBozuk) return yanit(null, false, 503);
      s.tunnels = s.tunnels.filter(t => t.id !== m[1]);
      return yanit({ id: m[1] });
    }
    if (u.pathname === "/client/v4/zones/zon/dns_records") {
      // Kayıt sayısı isteği (ad süzgeci yok): dnsToplam sayı → result_info.total_count; "bozuk" → 503; null → yanıtta sayı yok.
      if (yontem === "GET" && !u.searchParams.has("name")) {
        if (s.dnsToplam === "bozuk") return yanit(null, false, 503);
        return new Response(JSON.stringify({ success: true, errors: [], result: [], ...(s.dnsToplam === null ? {} : { result_info: { page: 1, per_page: 1, total_count: s.dnsToplam } }) }), { status: 200, headers: { "content-type": "application/json" } });
      }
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
        if (s.silmeBozuk) return yanit(null, false, 503);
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
});

// Zorla yarış (ders 20): verilen anahtarın İLK `adet` okuması birbirini bekler — hepsi aynı (önceki) durumu okur. Ayrıca o anahtara İKİNCİ yazım `serbest()`
// çağrılana dek bekletilir: ilk kayıt (kendi sonrası denetimi dahil) bitmişken ikincisi eşlemeyi üstüne yazar — "kayıt sonrası denetim" bu yarışı göremez.
function bariyerliR2(r2, anahtar, adet = 2) {
  const bekleyen = [];
  let acik = false;
  let yazim = 0;
  let serbest = () => {};
  const kapi = new Promise(resolve => {
    serbest = resolve;
  });
  return {
    ...r2,
    serbest: () => serbest(),
    okuma: () => bekleyen.length,
    async get(key) {
      const sonuc = await r2.get(key);
      if (acik || key !== anahtar) return sonuc;
      await new Promise(resolve => {
        bekleyen.push(resolve);
        if (bekleyen.length >= adet) {
          acik = true;
          for (const r of bekleyen) r();
        }
      });
      return sonuc;
    },
    async put(key, value, secenek) {
      if (key === anahtar && (yazim += 1) === 2) await kapi;
      return r2.put(key, value, secenek);
    },
  };
}

function ortam({ r2Sar = r2 => r2 } = {}) {
  let t = T0;
  const lisans = lisansAnahtari();
  const env = { OZET: r2Sar(sahteR2()), LISANS_ANAHTARLARI: JSON.stringify(lisans.trusted), OFIS_ALANI: ALAN, CF_API_TOKEN: "test-cf-belirteci", CF_ACCOUNT_ID: "acc", CF_ZONE_ID: "zon" };
  const kapi = createKapi({
    now: () => t,
    onbellek: sahteOnbellek(),
    lisansFetch: async () => {
      throw new TypeError("lisans servisi yok (test)");
    },
    fetchOrigin: async () => new Response(JSON.stringify({ ok: true }), { status: 200, headers: { "content-type": "application/json" } }),
  });
  const istek = (url, init) => kapi.fetch(new Request(url, init), env);
  // Kayıt zamanı her kayıtta 1 ms ilerler (kapıcı aynı ofisin eski kaydını yeniden oynatma sayar).
  const istemci = kapiIstemcisi({ url: "https://kapi.destekofis.test", fetchImpl: istek, simdi: () => t, kayitSimdi: () => (t += 1) });
  const c = {
    env,
    lisans,
    now: () => t,
    ilerle: ms => {
      t += ms;
    },
    belirtec: (makine, ek = {}) => lisans.belirtec({ at: t, machine: makine, licenseId: `LIS-${makine.slice(0, 6)}`, ...ek }),
    kayit: (ofis, makine, cihazlar = [], ek = {}) => istemci.kayit(ofis, { lisans: c.belirtec(makine, ek), cihazlar: cihazlar.map(x => ({ id: x.id, anahtar: x.anahtar })) }),
    async yeniOfis(makine, n = 0, ek = {}) {
      const ofis = await ofisAnahtari();
      const tels = [];
      for (let i = 0; i < n; i += 1) tels.push(await cihaz());
      return { ofis, tels, kayit: await c.kayit(ofis, makine, tels, ek) };
    },
    // Cihazın kapıdan geçip geçmediği: özet okuması (özet yüklenmediğinden geçen cihaz kapi-ozet-yok alır; geçmeyen kapi-cihaz).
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
    async canli(ofis, yol = "/mobil/") {
      const r = await istek(`https://${ofis.id}.${ALAN}${yol}`, {});
      return { status: r.status, code: (await r.clone().json().catch(() => ({}))).code || "" };
    },
  };
  return c;
}
const makine = i => `${String(i).padStart(4, "0")}${"ab".repeat(14)}`;

describe("B3 tek lisans (tek makine) → kapıcıda TEK etkin ofis", () => {
  afterEach(() => {
    cf.silmeBozuk = false;
    cf.dnsToplam = null;
  });

  it("aynı makine 4 ofis × 3 cihaz: her yeni ofis kabul, eskisi devre dışı → aynı anda kapıdan geçen cihaz 3 (sınır); eski ofisin canlı isteği 410", async () => {
    const c = ortam();
    const M = makine(1);
    const ofisler = [];
    for (let i = 0; i < 4; i += 1) {
      const o = await c.yeniOfis(M, 3);
      assert.equal(o.kayit.ok, true, `${i + 1}. ofis kaydı (yeni ofis kimliği makineyi devralır): ${JSON.stringify(o.kayit)}`);
      ofisler.push(o);
    }
    const gecen = await c.gecenCihaz(ofisler);
    assert.equal(gecen, 3, `tek lisans/makineyle kapıcıdan aynı anda ${gecen} cihaz geçiyor (sınır 3)`);
    for (const tel of ofisler[3].tels) assert.equal((await c.okuma(ofisler[3].ofis, tel)).code, "kapi-ozet-yok", "son ofisin cihazları kapıdan geçer (özet henüz yok)");
    const eski = ofisler[0];
    assert.equal((await c.canli(eski.ofis)).code, "kapi-ofis-degisti", "eski ofisin adresi (cihazsız sayfa yolu) kapalı");
    assert.equal(await c.gecenCihaz(ofisler), 3, "aynı anda yine tek ofis");
  });

  it("son kaydolan kazanır (dar kontrol K1): yeniden kurulumdan sonra eski veri geri yüklenince devre dışı ofis makineyi geri alır; önceki kapanır, yine 3 cihaz", async () => {
    const c = ortam();
    const M = makine(71);
    const asil = await c.yeniOfis(M, 3);
    assert.equal(asil.kayit.ok, true, "ön koşul: asıl kurulum kayıtlı");
    const gecici = await c.yeniOfis(M, 2); // yeniden kurulum: yeni ofis kimliği, makineyi devraldı
    assert.equal(gecici.kayit.ok, true, "ön koşul: yeni kurulum kabul");
    assert.equal((await c.okuma(asil.ofis, asil.tels[0])).code, "kapi-cihaz", "ön koşul: asıl ofis devre dışı");
    c.ilerle(1_000);
    const geri = await c.kayit(asil.ofis, M, asil.tels); // eski veri klasörü geri yüklendi: asıl kurulum açılışta yeniden kaydolur
    assert.equal(geri.ok, true, `devre dışı kalan asıl kurulum makineyi geri almalı (yoksa mobili kalıcı kapanır): ${JSON.stringify(geri)}`);
    for (const tel of asil.tels) assert.equal((await c.okuma(asil.ofis, tel)).code, "kapi-ozet-yok", "asıl kurulumun eşli telefonları yeniden eşlemesiz döner");
    assert.equal((await c.okuma(gecici.ofis, gecici.tels[0])).code, "kapi-cihaz", "geçici kurulum kapanır");
    assert.equal((await c.canli(gecici.ofis)).code, "kapi-ofis-degisti");
    assert.equal(await c.gecenCihaz([asil, gecici]), 3, "aynı anda yine tek ofisin cihazları");
    assert.equal((await c.tunel(asil.ofis)).status, 200, "asıl kurulum tünel alır");
    assert.deepEqual([(await c.tunel(gecici.ofis)).status], [410], "geçici kurulum tünel alamaz");
  });

  it("her yeni ofis eskisinin tünelini + DNS kaydını siler: 5 kurulumdan sonra etkin tünel 1, DNS kaydı 1; eski ofisin tünel başvurusu 410", async () => {
    const c = ortam();
    const M = makine(2);
    const once = { tunnels: cf.tunnels.length, dns: cf.dns.length };
    const ofisler = [];
    for (let i = 0; i < 5; i += 1) {
      const o = await c.yeniOfis(M);
      assert.equal(o.kayit.ok, true, JSON.stringify(o.kayit));
      const t = await c.tunel(o.ofis);
      assert.equal(t.status, 200, `${i + 1}. ofisin tüneli: ${JSON.stringify(t)}`);
      ofisler.push(o);
    }
    const tunel = cf.tunnels.length - once.tunnels;
    const dns = cf.dns.length - once.dns;
    assert.deepEqual([tunel, dns], [1, 1], `tek lisans/makine ${tunel} tünel + ${dns} DNS kaydı tutuyor (beklenen 1 + 1)`);
    assert.ok(cf.tunnels.some(t => t.name === `destekofis-${ofisler[4].ofis.id}`), "kalan tünel güncel ofisin");
    const eski = await c.tunel(ofisler[0].ofis);
    assert.deepEqual([eski.status, eski.code], [410, "kapi-ofis-degisti"], `eski ofis tünel alamaz: ${JSON.stringify(eski)}`);
    assert.deepEqual(cf.disari, [], "Cloudflare dışına istek gitmedi (ders 30)");
  });

  it("Cloudflare silmesi başarısızsa eski ofis yine kapanır, temizlik bekler; sonraki kayıtta tünel + DNS silinir", async () => {
    const c = ortam();
    const M = makine(3);
    const a = await c.yeniOfis(M, 1);
    assert.equal((await c.tunel(a.ofis)).status, 200);
    cf.silmeBozuk = true;
    const b = await c.yeniOfis(M, 1);
    assert.equal(b.kayit.ok, true, `Cloudflare yanıt vermese de yeni ofis kaydı kabul: ${JSON.stringify(b.kayit)}`);
    assert.equal((await c.okuma(a.ofis, a.tels[0])).code, "kapi-cihaz", "eski ofisin cihazı hemen düşer");
    assert.ok(cf.tunnels.some(t => t.name === `destekofis-${a.ofis.id}`), "ön koşul: silme başarısız oldu, eski tünel duruyor");
    cf.silmeBozuk = false;
    assert.equal((await c.kayit(b.ofis, M, b.tels)).ok, true);
    assert.ok(!cf.tunnels.some(t => t.name === `destekofis-${a.ofis.id}`), "sonraki kayıtta eski tünel silindi");
    assert.ok(!cf.dns.some(r => r.name === `${a.ofis.id}.${ALAN}`), "sonraki kayıtta eski DNS kaydı silindi");
  });

  it("ofis başka makineye taşınırsa (lisans yeni makineye aktarıldı) çalışmayı sürdürür; eski makinede açılan yeni ofis onun tüneline/DNS'ine dokunmaz", async () => {
    const c = ortam();
    const M1 = makine(8);
    const M2 = makine(9);
    const a = await c.yeniOfis(M1, 1);
    assert.equal((await c.tunel(a.ofis)).status, 200);
    assert.equal((await c.kayit(a.ofis, M2, a.tels)).ok, true, "aynı ofis yeni makinenin belirteciyle kaydolur");
    const b = await c.yeniOfis(M1, 1);
    assert.equal(b.kayit.ok, true, JSON.stringify(b.kayit));
    assert.equal((await c.okuma(a.ofis, a.tels[0])).code, "kapi-ozet-yok", "taşınan ofisin cihazı geçmeye devam eder");
    assert.ok(cf.tunnels.some(t => t.name === `destekofis-${a.ofis.id}`), "taşınan ofisin tüneli silinmedi");
    assert.equal((await c.tunel(a.ofis)).status, 200, "taşınan ofis tünel almaya devam eder");
    assert.equal(await c.gecenCihaz([a, b]), 2, "iki makine, iki ofis");
  });

  it(`DENEME belirteci aynı kurallarla: aynı makinenin ikinci deneme ofisi birincisini kapatır`, async () => {
    const c = ortam();
    const M = makine(4);
    const a = await c.yeniOfis(M, 3, { kind: "trial" });
    const b = await c.yeniOfis(M, 3, { kind: "trial" });
    assert.equal(a.kayit.ok && b.kayit.ok, true, JSON.stringify([a.kayit, b.kayit]));
    assert.equal(await c.gecenCihaz([a, b]), 3, "deneme belirteciyle de aynı anda en çok 3 cihaz");
  });

  it("eşzamanlı iki yeni ofis kaydı (aynı makine, 6 tur): her turda kapıdan geçen cihaz en çok 3", async () => {
    const c = ortam();
    for (let tur = 0; tur < 6; tur += 1) {
      const M = makine(100 + tur);
      const hazir = [];
      for (let i = 0; i < 2; i += 1) hazir.push({ ofis: await ofisAnahtari(), tels: [await cihaz(), await cihaz(), await cihaz()] });
      const sonuc = await Promise.all(hazir.map(o => c.kayit(o.ofis, M, o.tels)));
      const gecen = await c.gecenCihaz(hazir);
      assert.ok(gecen <= 3, `tur ${tur}: aynı makinede ${gecen} cihaz geçiyor (sınır 3); kayıtlar ${JSON.stringify(sonuc.map(r => r.code || "ok"))}`);
    }
  });

  // Zorla ilk yazım yarışı: iki yeni ofis aynı makineyi aynı anda kaydeder; ikisi de makine nesnesini "yok" okur; ilk bitene kadar öbürünün eşleme yazımı
  // bekletilir, sonra üstüne yazar → iki ofis kaydı da etkin görünür, kayıt sonrası denetim yarışı göremez (kaybeden kapatılmamış durumda kalır). Hangisinin
  // önce okuduğu WebCrypto zamanlamasına bağlı: önce biten "kaybeden" (eşlemesi ezildi), sonra biten "kazanan".
  async function zorlaYaris(no) {
    const M = makine(no);
    let sarili = null;
    const c = ortam({ r2Sar: r2 => (sarili = bariyerliR2(r2, `makine/${M}.json`)) });
    const hazir = [];
    for (let i = 0; i < 2; i += 1) hazir.push({ ofis: await ofisAnahtari(), tels: [await cihaz(), await cihaz(), await cihaz()] });
    const sozler = hazir.map(o => c.kayit(o.ofis, M, o.tels));
    const ilk = await Promise.race(sozler.map((s, i) => s.then(() => i)));
    assert.equal(sarili.okuma(), 2, "ön koşul: iki kayıt da makine nesnesini yazmadan önce 'yok' okudu");
    sarili.serbest();
    const sonuc = await Promise.all(sozler);
    assert.deepEqual(sonuc.map(r => r.ok), [true, true], `ön koşul: iki kayıt da kabul edildi (yarış kayıt sonrası denetimden kaçtı): ${JSON.stringify(sonuc)}`);
    return { c, M, kaybeden: hazir[ilk], kazanan: hazir[1 - ilk], hazir };
  }

  it("ZORLA ilk yazım yarışı (a): yine YALNIZ bir ofisin 3 cihazı geçer — eşlemeyi son yazan", async () => {
    const { c, kazanan, hazir } = await zorlaYaris(200);
    const gecen = await c.gecenCihaz(hazir);
    assert.equal(gecen, 3, `ilk yazım yarışında ${gecen} cihaz geçiyor (beklenen tek ofis = 3)`);
    assert.equal((await c.okuma(kazanan.ofis, kazanan.tels[0])).code, "kapi-ozet-yok", "eşlemeyi son yazan ofis geçer");
  });

  it("ZORLA ilk yazım yarışı (b): kaybeden ofisin yeniden kaydı makineyi devralır (son kaydolan kazanır); aynı anda yine YALNIZ bir ofisin 3 cihazı", async () => {
    const { c, M, kaybeden, kazanan, hazir } = await zorlaYaris(201);
    c.ilerle(1_000);
    const r = await c.kayit(kaybeden.ofis, M, kaybeden.tels);
    assert.equal(r.ok, true, `kaybedenin yeniden kaydı: ${JSON.stringify(r)}`);
    assert.equal((await c.okuma(kaybeden.ofis, kaybeden.tels[0])).code, "kapi-ozet-yok", "yeniden kaydolan geçer");
    assert.equal((await c.okuma(kazanan.ofis, kazanan.tels[0])).code, "kapi-cihaz", "önceki kapanır");
    assert.equal(await c.gecenCihaz(hazir), 3);
  });

  it("ZORLA ilk yazım yarışı (c): kaybeden (kapatılmamış) ofis tünel alamaz (410)", async () => {
    const { c, kaybeden, kazanan } = await zorlaYaris(202);
    const t = await c.tunel(kaybeden.ofis);
    assert.deepEqual([t.status, t.code], [410, "kapi-ofis-degisti"], `kaybedenin tünel başvurusu: ${JSON.stringify(t)}`);
    assert.equal((await c.tunel(kazanan.ofis)).status, 200, "kazanan tünel alır");
  });

  it(`makine başına günde ${HIZ.ofisDegisimGunluk} ofis değişimi; sonraki yeni ofis 429 kapi-hiz ve güncel ofis bozulmaz; İstanbul gün dönümünde açılır`, async () => {
    const c = ortam();
    const M = makine(5);
    let son = null;
    for (let i = 0; i < HIZ.ofisDegisimGunluk; i += 1) {
      son = await c.yeniOfis(M, 1);
      assert.equal(son.kayit.ok, true, `${i + 1}. değişim: ${JSON.stringify(son.kayit)}`);
    }
    const fazla = await c.yeniOfis(M, 1);
    assert.deepEqual([fazla.kayit.status, fazla.kayit.code], [429, "kapi-hiz"], `${HIZ.ofisDegisimGunluk + 1}. ofis değişimi reddedilmeli: ${JSON.stringify(fazla.kayit)}`);
    assert.equal((await c.okuma(son.ofis, son.tels[0])).code, "kapi-ozet-yok", "reddedilen değişim güncel ofisi kapatmaz");
    assert.equal((await c.kayit(son.ofis, M, son.tels)).ok, true, "güncel ofisin yeniden kaydı değişim sayılmaz");
    c.ilerle(14 * SAAT); // 2026-11-19 00:00 TR'yi geçer
    assert.equal((await c.kayit(fazla.ofis, M, fazla.tels)).ok, true, "ertesi gün yeni ofis kabul");
  });

  // 2.4.8 K1 (c) (2.4.7 dar kontrol 2): günlük tavan kayıttan TÜNEL/DNS açılışına taşındı — kayıt (her kurulumun açılış kaydı) tavana takılmaz; yeni tünel takılır.
  it(`kapıcı genelinde günde ${HIZ.yeniOfisGunluk} ücretli yeni TÜNEL; ${HIZ.yeniOfisGunluk + 1}. ofisin kaydı kabul, tüneli 429 kapi-hiz; var olan tünel yeniden verilir; ertesi gün açılır`, async () => {
    const c = ortam();
    let ilk = null;
    for (let i = 0; i < HIZ.yeniOfisGunluk; i += 1) {
      const o = await c.yeniOfis(makine(1000 + i));
      assert.equal(o.kayit.ok, true, `${i + 1}. yeni ofis: ${JSON.stringify(o.kayit)}`);
      assert.equal((await c.tunel(o.ofis)).status, 200, `${i + 1}. yeni tünel`);
      ilk ||= o;
    }
    const fazla = await c.yeniOfis(makine(1999));
    assert.equal(fazla.kayit.ok, true, `kayıt artık tavana takılmaz: ${JSON.stringify(fazla.kayit)}`);
    const t = await c.tunel(fazla.ofis);
    assert.deepEqual([t.status, t.code], [429, "kapi-hiz"], `günün ${HIZ.yeniOfisGunluk + 1}. yeni tüneli reddedilmeli: ${JSON.stringify(t)}`);
    assert.equal(cf.tunnels.some(x => x.name === `destekofis-${fazla.ofis.id}`), false, "reddedilen başvuruda tünel açılmadı");
    assert.equal((await c.kayit(ilk.ofis, makine(1000))).ok, true, "kayıtlı ofisin yeniden kaydı etkilenmez");
    assert.equal((await c.tunel(ilk.ofis)).status, 200, "var olan tünelin yeniden verilmesi tavana takılmaz");
    c.ilerle(14 * SAAT);
    assert.equal((await c.kayit(fazla.ofis, makine(1999))).ok, true, "ertesi gün açılış kaydı (taze lisans belirteci; P9)");
    assert.equal((await c.tunel(fazla.ofis)).status, 200, "ertesi gün yeni tünel açılır");
  });

  // Günlük tavan: ücretli ve deneme ayrı pay; bir makine ömründe bir kez sayılır; DNS kotasının son bölümü ücretli ofislere ayrılır.
  const DENEME = { kind: "trial" };
  const sayacAnahtari = c => `sayac/yeni-ofis/${trGunu(c.now())}.json`;
  const sayacOku = async c => (await (await c.env.OZET.get(sayacAnahtari(c)))?.json()) ?? null;
  const sayacYaz = (c, veri) => c.env.OZET.put(sayacAnahtari(c), JSON.stringify(veri));
  const tunelKodu = async (c, o) => {
    assert.equal(o.kayit.ok, true, `ön koşul, kayıt: ${JSON.stringify(o.kayit)}`);
    const r = await c.tunel(o.ofis);
    return r.status === 200 ? 200 : `${r.status} ${r.code}`;
  };

  it("5 deneme makinesi × 10 ofis: günlük sayaç 5 olur; aynı gün ilk kez bağlanan ücretli ofis tünel alır", async () => {
    const c = ortam();
    for (let m = 0; m < 5; m += 1) for (let i = 0; i < 10; i += 1) assert.equal(await tunelKodu(c, await c.yeniOfis(makine(2000 + m), 0, DENEME)), 200, `${m + 1}. makinenin ${i + 1}. ofisi`);
    assert.equal(await tunelKodu(c, await c.yeniOfis(makine(2999))), 200, "ücretli müşterinin ilk tüneli");
    assert.deepEqual(await sayacOku(c), { n: 1, deneme: 5 }, "sayaç makine başına bir artar");
  });

  it("günde 30 yeni deneme; 31. deneme 429, ücretli ofis 200; ertesi gün açılır", async () => {
    const c = ortam();
    for (let i = 0; i < 30; i += 1) assert.equal(await tunelKodu(c, await c.yeniOfis(makine(2100 + i), 0, DENEME)), 200, `${i + 1}. deneme`);
    const fazla = await c.yeniOfis(makine(2199), 0, DENEME);
    assert.equal(await tunelKodu(c, fazla), "429 kapi-hiz", "31. deneme");
    assert.equal(cf.tunnels.some(x => x.name === `destekofis-${fazla.ofis.id}`), false, "reddedilen başvuruda tünel açılmadı");
    assert.equal(await tunelKodu(c, await c.yeniOfis(makine(2198))), 200, "ücretli ofis deneme payına takılmaz");
    assert.deepEqual(await sayacOku(c), { n: 1, deneme: 30 });
    c.ilerle(14 * SAAT);
    assert.equal((await c.kayit(fazla.ofis, makine(2199), [], DENEME)).ok, true);
    assert.equal((await c.tunel(fazla.ofis)).status, 200, "ertesi gün");
  });

  it("tüneli daha önce açılmış makinenin sonraki ofisi tavan doluyken de tünel alır; hiç açmamış makine alamaz", async () => {
    for (const [i, ek] of [[0, {}], [1, DENEME]]) {
      const c = ortam();
      const M = makine(2200 + i);
      assert.equal(await tunelKodu(c, await c.yeniOfis(M, 0, ek)), 200);
      await sayacYaz(c, { n: 50, deneme: 30 });
      cf.dnsToplam = 199;
      assert.equal(await tunelKodu(c, await c.yeniOfis(M, 0, ek)), 200, `aynı makinenin 2. ofisi (${ek.kind || "ücretli"})`);
      assert.deepEqual(await sayacOku(c), { n: 50, deneme: 30 }, "yeniden sayılmaz");
      cf.dnsToplam = null;
      assert.equal(await tunelKodu(c, await c.yeniOfis(makine(2210 + i), 0, ek)), "429 kapi-hiz", "ilk kez gelen makine");
    }
  });

  it("tünelli ofis başka makineye taşınırsa ilk makinenin yeni tüneli yeniden sayılır; DNS payı da ona göre; taşınmayan yine sayılmaz", async () => {
    const c = ortam();
    const A = makine(2500);
    const tasinan = [];
    const tunelli = o => cf.tunnels.some(x => x.name === `destekofis-${o.ofis.id}`);
    for (let i = 1; i <= 3; i += 1) {
      const o = await c.yeniOfis(A, 0, DENEME);
      tasinan.push(o);
      assert.equal(await tunelKodu(c, o), 200, `${i}. ofis`);
      assert.deepEqual(await sayacOku(c), { n: 0, deneme: i }, "taşınan ofisin tüneli yaşıyor: yenisi sayılır");
      assert.equal((await c.kayit(o.ofis, makine(2500 + i), [], DENEME)).ok, true, "ön koşul: ofis öbür makineye taşındı");
    }
    assert.ok(tasinan.every(tunelli), "ön koşul: taşınan üç ofisin tüneli de duruyor");
    cf.dnsToplam = 150;
    assert.equal(await tunelKodu(c, await c.yeniOfis(A, 0, DENEME)), "429 kapi-hiz", "ücretliye ayrılan bölüme bu yoldan girilmez");
    cf.dnsToplam = null;
    const kalan = await c.yeniOfis(A, 0, DENEME);
    assert.equal(await tunelKodu(c, kalan), 200);
    assert.equal(await tunelKodu(c, await c.yeniOfis(A, 0, DENEME)), 200, "önceki ofis bu makinede kaldı: tüneli silinir");
    assert.deepEqual(await sayacOku(c), { n: 0, deneme: 4 }, "silinen tünelin yerine açılan sayılmaz");
    assert.equal(tunelli(kalan), false, "önceki ofisin tüneli silindi");
  });

  it("DNS kotasının son 50 kaydı ücretliye ayrılır: 149 → deneme 200, 150 → deneme 429 / ücretli 200; sayı okunamazsa deneme 200; kota DNS_KOTASI ile değişir", async () => {
    const c = ortam();
    let m = 2300;
    const dene = async (toplam, ek, kota) => {
      cf.dnsToplam = toplam;
      if (kota === undefined) delete c.env.DNS_KOTASI;
      else c.env.DNS_KOTASI = kota;
      return tunelKodu(c, await c.yeniOfis(makine((m += 1)), 0, ek));
    };
    const RET = "429 kapi-hiz";
    assert.deepEqual([await dene(149, DENEME), await dene(150, DENEME), await dene(150, {}), await dene(199, {})], [200, RET, 200, 200], "149 deneme, 150 deneme, 150 ücretli, 199 ücretli");
    assert.deepEqual([await dene("bozuk", DENEME), await dene(null, DENEME), await dene(-1, DENEME)], [200, 200, 200], "okunamayan sayı dolu sayılmaz");
    assert.deepEqual([await dene(249, DENEME, "300"), await dene(250, DENEME, "300"), await dene(150, DENEME, "bozuk"), await dene(150, DENEME, "40")], [200, RET, RET, RET], "kota 300; geçersiz kota → 200");
  });

  it("önceki biçimdeki sayaç nesnesi ({ n: 50 }): ücretli o gün 429, deneme kendi payından açılır; ertesi gün ücretli açılır", async () => {
    const c = ortam();
    await sayacYaz(c, { n: 50 });
    const o = await c.yeniOfis(makine(2400));
    assert.equal(await tunelKodu(c, o), "429 kapi-hiz");
    assert.equal(await tunelKodu(c, await c.yeniOfis(makine(2401), 0, DENEME)), 200);
    assert.deepEqual(await sayacOku(c), { n: 50, deneme: 1 });
    c.ilerle(14 * SAAT);
    assert.equal((await c.kayit(o.ofis, makine(2400))).ok, true);
    assert.equal((await c.tunel(o.ofis)).status, 200);
  });

  it(`makine başına saatte ${HIZ.kayitSaatlik} kayıt; sonraki 429 kapi-hiz; saat dönümünde açılır`, async () => {
    const c = ortam();
    const M = makine(6);
    const o = await c.yeniOfis(M, 1);
    assert.equal(o.kayit.ok, true);
    let kabul = 1;
    let ret = null;
    for (let i = 1; i <= HIZ.kayitSaatlik && !ret; i += 1) {
      const r = await c.kayit(o.ofis, M, o.tels);
      if (r.ok) kabul += 1;
      else ret = r;
    }
    assert.equal(kabul, HIZ.kayitSaatlik, `saatte ${HIZ.kayitSaatlik} kayıt kabul; gelen ${kabul}`);
    assert.deepEqual([ret?.status, ret?.code], [429, "kapi-hiz"], `${HIZ.kayitSaatlik + 1}. kayıt reddedilmeli: ${JSON.stringify(ret)}`);
    assert.equal((await c.okuma(o.ofis, o.tels[0])).code, "kapi-ozet-yok", "hız sınırı ofisi kapatmaz");
    c.ilerle(SAAT);
    assert.equal((await c.kayit(o.ofis, M, o.tels)).ok, true, "sonraki saat kabul");
  });

  it(`makine başına saatte ${HIZ.tunelSaatlik} tünel başvurusu; sonraki 429 kapi-hiz; saat dönümünde açılır`, async () => {
    const c = ortam();
    const M = makine(7);
    const o = await c.yeniOfis(M);
    let kabul = 0;
    let ret = null;
    for (let i = 0; i <= HIZ.tunelSaatlik && !ret; i += 1) {
      const r = await c.tunel(o.ofis);
      if (r.status === 200) kabul += 1;
      else ret = r;
    }
    assert.equal(kabul, HIZ.tunelSaatlik, `saatte ${HIZ.tunelSaatlik} tünel başvurusu kabul; gelen ${kabul}`);
    assert.deepEqual([ret?.status, ret?.code], [429, "kapi-hiz"], `${HIZ.tunelSaatlik + 1}. başvuru reddedilmeli: ${JSON.stringify(ret)}`);
    c.ilerle(SAAT);
    // Program saatlik belirteç yenilemesini kayıtla bildirir (P9: kapıcı en çok 1 saat eski lisansı kabul eder).
    assert.equal((await c.kayit(o.ofis, M)).ok, true);
    assert.equal((await c.tunel(o.ofis)).status, 200, "sonraki saat kabul");
    assert.deepEqual(cf.disari, [], "Cloudflare dışına istek gitmedi (ders 30)");
  });
});
