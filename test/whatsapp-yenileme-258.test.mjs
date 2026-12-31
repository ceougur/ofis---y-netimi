// 2.5.8 / 16/1 — "WhatsApp'ı Bağla" bağlantısı süresi dolmadan kendiliğinden yenilensin. Beklenenler görev metninden ve 2.5.6-IS-LISTESI.md F1'den (30 gün, günde bir, tutmazsa eskisi
// aynen, uyarı ve Yeniden Bağla değişmez), programın kodundan değil. Düzenek: test/whatsapp-yenileme-ortak.mjs (gerçek program + yerel kapıcı + süreli belirteç tutan sahte Meta).
// Nasıl bozulur: hiç denemez · erken / dakikada bir dener · yalnız bitişi ileri yazar, belirteç aynı kalır · yalnız ana şirketi yeniler · uçsuz kapıcının 200 + HTML'ini başarı sayar ·
// çalışmayan yeni belirteci kaydeder · yanıt yolda kaybolur · yenilerken Yeniden Bağla / Kaldır / Elle Bağla · iki pencerede Sına · eski yedek · saat ileri / geri · salt okunur
// lisans · disk dolu · belirteç sızar. "Hangi yanlış kod geçerdi?": yalnız bitişi yazan → belirteç Meta isteğinin başlığından okunur; 002'yi unutan → kapalı 002 hücresi.
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { removeTestDir } from "./helpers.mjs";
import { GUN, PNID, SAAT, SIR, SURE_SN, URLS, WABA, startYenileme } from "./whatsapp-yenileme-ortak.mjs";

const T0 = Date.parse("2026-12-18T12:00:00+03:00");
const iso = ms => new Date(ms).toISOString();
const BITIS = T0 + SURE_SN * 1000; // 60 gün − 1 sn
const gecmis = c => c.store.all("SELECT type, payload_json AS payload, actor_name AS kim FROM audit_events WHERE type = 'whatsapp.token.renewed'");
async function sina(c, beklenen = 200) {
  await c.tazele();
  const r = await c.api.post(`${URLS.conn}/test`, {});
  assert.equal(r.status, beklenen, JSON.stringify(r.data).slice(0, 300));
  return r.data.data;
}
/** Programın Meta'ya ŞU AN hangi belirteçle gittiği: kayıttan değil, Sına isteğinin başlığından. */
async function kullanilan(c) {
  await c.tazele();
  const once = c.fake.requests.length;
  const r = await c.api.post(`${URLS.conn}/test`, {});
  assert.equal(r.status, 200, JSON.stringify(r.data).slice(0, 300));
  // Sına'nın İLK isteği (Sına ayrıca yenileme deneyebilir; onun okuması yeni belirteçledir).
  return c.fake.requests.slice(once).find(i => i.path.endsWith("/phone_numbers")).auth.replace("Bearer ", "");
}
const kosul = () => {
  let ac;
  const soz = new Promise(resolve => (ac = resolve));
  return { soz, ac };
};
async function bekle(kosulFn, neden) {
  for (let i = 0; i < 400; i += 1) {
    if (kosulFn()) return;
    await new Promise(resolve => setTimeout(resolve, 10));
  }
  assert.fail(`ön koşul oluşmadı: ${neden}`);
}
const ile = (ad, secenek, fn) => it(ad, async () => {
  const c = await startYenileme({ t0: T0, ...secenek });
  try {
    await fn(c);
  } finally {
    await c.kapat();
  }
});

describe("2.5.8 — WhatsApp bağlantısı kendiliğinden yenilenir", () => {
  ile("bitişe 30 günden çok varken istek yok; 30 gün kala bir kez yenilenir: bitiş +60 gün, Meta'ya giden belirteç yenisi, işlem geçmişinde tek satır, bildirim yok", {}, async c => {
    c.clock.set(BITIS - 30 * GUN - 60_000);
    await c.bakim();
    assert.equal(c.meta.degisimler().length, 0, "30 gün + 1 dk kala istek yok");
    c.clock.set(BITIS - 30 * GUN);
    await c.bakim();
    assert.equal(c.meta.degisimler().length, 1, "30 gün kala bir yenileme");
    assert.equal(c.meta.degisimler()[0].params.fb_exchange_token, c.ilk);
    const kart = await c.kart();
    assert.deepEqual([kart.tokenExpiry.state, kart.tokenExpiry.expiresAt, kart.tokenExpiry.source, kart.autoRenew], ["ok", iso(c.clock.ms() + SURE_SN * 1000), "meta", { error: "", daily: false }], JSON.stringify(kart.tokenExpiry));
    for (let i = 0; i < 5; i += 1) await c.bakim();
    assert.equal(c.meta.degisimler().length, 1, "sonraki turlarda istek yok");
    const yeni = [...c.meta.belirtecler.keys()].at(-1);
    assert.equal(await kullanilan(c), yeni, "program yeni belirteçle gidiyor");
    assert.deepEqual(gecmis(c).map(r => [r.kim, JSON.parse(r.payload).tokenExpiresAt]), [["Sistem", kart.tokenExpiry.expiresAt]], "işlem geçmişinde tek satır");
    assert.equal((await c.api.post(`${URLS.conn}/expiry-notice`, {})).data.data.show, false);
    assert.deepEqual([kart.mode, kart.embedded?.coex, kart.savedByName !== ""], ["embedded", true, true], "bağlantının öbür bilgileri yerinde");
    assert.equal(c.fake.requests.filter(i => /smb_app_data|register/.test(i.path)).length, 0, "bağlama adımları çağrılmaz");
  });

  ile("Meta reddederse: eski belirteç ve bitiş aynen, günde bir kez denenir, kartta kısa neden; ileti eski belirteçle gider; Meta düzelince ertesi gün yenilenir", {}, async c => {
    c.meta.hata = { ileti: "Rejected" };
    const kisi = await c.account("Uydurma Kişi", "0532 111 22 33", 100);
    c.clock.set(T0 + 31 * GUN);
    await c.bakim();
    await c.bakim();
    c.clock.advance(23 * SAAT);
    await c.bakim();
    assert.equal(c.meta.degisimler().length, 1, "24 saat dolmadan ikinci deneme yok");
    let kart = await c.kart();
    assert.deepEqual([kart.tokenExpiry.expiresAt, kart.tokenExpiry.state, kart.autoRenew], [iso(BITIS), "ok", { error: "Meta yenilemeyi kabul etmedi", daily: true }]);
    assert.equal(await kullanilan(c), c.ilk, "Sına: eski belirteç çalışıyor");
    const denenen = c.meta.degisimler().length; // Sına da dener (belirteç 24 saatlikten eski)
    assert.equal(denenen, 2);
    const is = await c.batch({ kind: "statement", ids: [kisi.id], preset: "thisMonth" });
    assert.equal(is.status, 200, JSON.stringify(is.data).slice(0, 300));
    await c.drain({ maintain: false });
    assert.deepEqual(c.messageRequests().map(i => i.auth), [`Bearer ${c.ilk}`], "ileti eski belirteçle bir kez gitti");
    c.meta.hata = null;
    c.clock.advance(24 * SAAT);
    await c.bakim();
    kart = await c.kart();
    assert.deepEqual([kart.autoRenew.error, kart.tokenExpiry.expiresAt], ["", iso(c.clock.ms() + SURE_SN * 1000)], "ertesi gün yenilendi, neden kalktı");
    assert.equal(c.messageRequests().length, 1, "yenileme ileti göndermez");
  });

  ile("üst üste iki yenileme: ikincisi birincinin belirteciyle; ilk belirtecin süresi dolduktan sonra da bağlantı çalışır", {}, async c => {
    c.gun(30);
    await c.bakim();
    c.gun(60);
    await c.bakim();
    const [bir, iki, uc] = [...c.meta.belirtecler.keys()];
    assert.deepEqual(c.meta.degisimler().map(i => i.params.fb_exchange_token), [bir, iki]);
    c.gun(61);
    assert.equal(c.meta.gecerli(bir), false, "ön koşul: ilk belirteç doldu");
    assert.equal(await kullanilan(c), uc);
    assert.equal((await c.kart()).tokenExpiry.state, "ok");
  });

  ile("Elle Bağla'da, süresi dolmuşta, Meta'nın reddettiği belirteçte ve salt okunur lisansta yenileme isteği 0", {}, async c => {
    c.gun(61);
    await c.bakim();
    assert.equal((await c.kart()).tokenExpiry.state, "expired");
    assert.equal(c.meta.degisimler().length, 0, "dolmuş belirteç yenilenmez");
    c.clock.set(T0 + 61 * GUN);
    c.ilk = c.bagla();
    c.gun(61 + 40);
    await c.tazele();
    const { writable } = c.server.app.license;
    c.server.app.license.writable = () => false;
    await c.wa.scheduler.maintain();
    assert.equal(c.meta.degisimler().length, 0, "salt okunur lisansta istek yok");
    c.server.app.license.writable = writable;
    c.meta.belirtecler.get(c.ilk).iptal = true; // Meta belirteci iptal etti
    assert.equal((await c.api.post(`${URLS.conn}/test`, {})).status, 502);
    assert.equal((await c.kart()).tokenExpiry.expiredBy, "meta", "ön koşul: Süresi Doldu (Meta)");
    await c.bakim();
    assert.equal(c.meta.degisimler().length, 0);
    // Bilgileri Değiştir (belirteç aynı kalır): yol artık Elle Bağla, süre sürer ama program yenilemez.
    c.ilk = c.bagla();
    assert.equal((await c.api.put(URLS.conn, { phoneNumberId: PNID, wabaId: WABA })).status, 200);
    c.gun(101 + 40);
    await c.bakim();
    assert.deepEqual([(await c.kart()).tokenExpiry.daysLeft, (await c.kart()).autoRenew, c.meta.degisimler().length], [20, undefined, 0]);
    const elle = c.meta.ver({ bitis: T0 + 4000 * GUN });
    assert.equal((await c.api.put(URLS.conn, { phoneNumberId: PNID, wabaId: WABA, token: elle })).status, 200);
    c.gun(200);
    await c.bakim();
    const kart = await sina(c);
    assert.deepEqual([kart.mode, kart.autoRenew, c.meta.degisimler().length], ["manual", undefined, 0]);
  });

  it("az açılan ikinci şirket (002): program yeniden açılınca günlük tarama yenilemesi geleni açar ve kendi belirtecini yeniler; gelmeyeni açmaz; aynı numaralı iki şirket ayrı ayrı yenilenir", async () => {
    const kok = mkdtempSync(path.join(tmpdir(), "wa-yenile-"));
    const yer = { dataDir: path.join(kok, "data"), backupDir: path.join(kok, "backups"), maxCompanies: 2 };
    let c = await startYenileme({ t0: T0, ...yer });
    try {
      const d = (await c.api.post("/api/companies", { name: "İkinci Şirket", select: false })).data.data;
      const iki = d.company || d;
      const q = `?hofCompany=${encodeURIComponent(iki.id)}`;
      await c.kart(q);
      const ikinciBelirtec = c.meta.ver();
      const baglan = c.server.app.openCompany(iki.id);
      assert.ok(baglan, "ön koşul: 002 örneği");
      baglan.context.whatsapp.connection.saveEmbedded(c.store.get("SELECT * FROM users WHERE username = 'admin'"), { token: ikinciBelirtec, wabaId: WABA, phoneNumberId: PNID, olay: "FINISH_WHATSAPP_BUSINESS_APP_ONBOARDING", expiresIn: SURE_SN });
      const onceki = { fake: c.fake, meta: c.meta, kapi: c.kapi, clock: c.clock, lisans: c.lisans };
      await c.server.close();
      const ilk = c.ilk;
      c = await startYenileme({ t0: T0, onceki, ...yer });
      c.gun(29);
      await c.tazele();
      c.server.app.renewWhatsappCompanies();
      assert.equal(c.wa.scheduler.size(), 1, "29. gün: 002 açılmadı");
      c.gun(30);
      await c.tazele();
      c.server.app.renewWhatsappCompanies();
      assert.equal(c.wa.scheduler.size(), 2, "30. gün: 002 yenileme için açıldı");
      await c.bakim();
      assert.deepEqual(c.meta.degisimler().map(i => i.params.fb_exchange_token).sort(), [ilk, ikinciBelirtec].sort(), "iki şirket kendi belirtecini yeniler");
      for (const sorgu of ["", q]) assert.equal((await c.kart(sorgu)).tokenExpiry.expiresAt, iso(c.clock.ms() + SURE_SN * 1000), sorgu || "001");
    } finally {
      await c.kapat();
      removeTestDir(kok);
    }
  });

  it("düşen denemeden sonra program aynı gün yeniden açılırsa ikinci deneme yok (günde bir kuralı dosyada)", async () => {
    const kok = mkdtempSync(path.join(tmpdir(), "wa-yenile-"));
    const yer = { dataDir: path.join(kok, "data"), backupDir: path.join(kok, "backups") };
    let c = await startYenileme({ t0: T0, ...yer });
    try {
      c.meta.hata = { ileti: "Rejected" };
      c.gun(31);
      await c.bakim();
      const onceki = { fake: c.fake, meta: c.meta, kapi: c.kapi, clock: c.clock, lisans: c.lisans };
      await c.server.close();
      c = await startYenileme({ t0: T0, onceki, ...yer });
      await c.bakim();
      assert.equal(c.meta.degisimler().length, 1);
      c.gun(32);
      await c.bakim();
      assert.equal(c.meta.degisimler().length, 2, "ertesi gün yeniden");
    } finally {
      await c.kapat();
      removeTestDir(kok);
    }
  });

  ile("uçsuz (eski) kapıcı 200 + HTML döner: başarı sayılmaz, belirteç ve bitiş aynen; ertesi gün yeniden", {}, async c => {
    let n = 0;
    c.araya.yenile = async () => {
      n += 1;
      return new Response('<!doctype html><html lang="tr"><title>DestekOfis Mobil</title>', { status: 200, headers: { "content-type": "text/html" } });
    };
    c.gun(31);
    await c.bakim();
    await c.bakim();
    const kart = await c.kart();
    assert.deepEqual([n, kart.tokenExpiry.expiresAt, kart.autoRenew], [1, iso(BITIS), { error: "bağlantı hizmeti şu an yenileyemiyor", daily: true }]);
    assert.equal(await kullanilan(c), c.ilk);
    c.gun(33);
    await c.bakim();
    assert.equal(n, 3, "31. gün bakım + Sına, 33. gün bakım");
  });

  ile("yanıt yolda kaybolur / kapıcıya ulaşılamaz: eskisi aynen; ertesi gün eski belirteçle yeniden yenilenir", {}, async c => {
    c.araya.yenile = async (adres, init) => {
      await globalThis.fetch(adres, init);
      throw Object.assign(new TypeError("fetch failed"), { cause: { code: "ECONNRESET" } });
    };
    c.gun(31);
    await c.bakim();
    assert.equal(c.meta.belirtecler.size, 2, "ön koşul: Meta yeni belirteç verdi ama program almadı");
    assert.deepEqual([(await c.kart()).tokenExpiry.expiresAt, (await c.kart()).autoRenew.error], [iso(BITIS), "DestekOfis bağlantı hizmetine ulaşılamadı"]);
    c.araya.yenile = null;
    c.gun(32);
    await c.bakim();
    assert.deepEqual([c.meta.degisimler().at(-1).params.fb_exchange_token, (await c.kart()).tokenExpiry.expiresAt], [c.ilk, iso(c.clock.ms() + SURE_SN * 1000)]);
  });

  ile("yeni belirteç Meta'daki okumayı geçmezse ya da numarayı göremezse kaydedilmez", {}, async c => {
    c.gun(31);
    c.fake.state.accept = belirtec => belirtec === c.ilk;
    await c.bakim();
    assert.equal((await c.kart()).autoRenew.error, "yeni bağlantı Meta'da denenemedi");
    assert.equal((await c.kart()).tokenExpiry.state, "ok", "yeni belirtecin reddi eski bağlantıyı Süresi Doldu yapmaz");
    assert.equal(await kullanilan(c), c.ilk);
    c.fake.state.accept = c.meta.gecerli;
    const numaralar = c.fake.state.numbers;
    c.fake.state.numbers = [{ ...numaralar[0], id: "999999999999999" }];
    c.gun(33);
    await c.bakim();
    assert.deepEqual([(await c.kart()).autoRenew.error, (await c.kart()).tokenExpiry.expiresAt], ["yeni bağlantı bu numarayı göremedi", iso(BITIS)]);
    c.fake.state.numbers = numaralar;
    assert.equal(gecmis(c).length, 0);
  });

  for (const [ad, araIs, denetle] of [
    ["Yeniden Bağla", async c => void (c.ikinci = c.bagla()), async c => assert.equal(await kullanilan(c), c.ikinci, "yeniden bağlananın belirteci kalır")],
    ["Elle Bağla", async c => {
      c.ikinci = c.meta.ver({ bitis: T0 + 4000 * GUN });
      assert.equal((await c.api.put(URLS.conn, { phoneNumberId: PNID, wabaId: WABA, token: c.ikinci })).status, 200);
    }, async c => assert.deepEqual([await kullanilan(c), (await c.kart()).tokenExpiry.expiresAt], [c.ikinci, null])],
    ["Bağlantıyı Kaldır", async c => assert.equal((await c.api.del(URLS.conn)).data.data.configured, false), async c => assert.equal((await c.kart()).configured, false, "kaldırılan bağlantı geri gelmez")],
  ]) {
    ile(`yenileme Meta'dayken ${ad}: yenilemenin sonucu yazılmaz`, {}, async c => {
      const kapi = kosul();
      c.meta.kapi = kapi.soz;
      c.gun(31);
      const tur = c.bakim();
      await bekle(() => c.meta.degisimler().length === 1, "yenileme isteği Meta'da bekliyor");
      await araIs(c);
      c.meta.kapi = null;
      kapi.ac();
      await tur;
      assert.equal(gecmis(c).length, 0);
      await denetle(c);
    });
  }

  ile("Bağlantıyı Kaldır Meta'yı beklerken biten yenileme kaldırmayı bozmaz", {}, async c => {
    const yenileKapi = kosul();
    const silKapi = kosul();
    c.meta.kapi = yenileKapi.soz;
    c.gun(31);
    const tur = c.bakim();
    await bekle(() => c.meta.degisimler().length === 1, "yenileme isteği Meta'da");
    c.fake.state.hold = { match: /^DELETE .*subscribed_apps/, promise: silKapi.soz };
    const kaldir = c.api.del(URLS.conn);
    await bekle(() => c.fake.state.held === 1, "kaldırma isteği Meta'da");
    c.meta.kapi = null;
    yenileKapi.ac();
    await tur;
    silKapi.ac();
    const r = await kaldir;
    assert.deepEqual([r.data.data.removal.removed, (await c.kart()).configured], [true, false], JSON.stringify(r.data.data.removal));
  });

  ile("Bağlantıyı Sına 30 günü beklemeden yeniler (belirteç ≥ 24 saatlik); iki pencerede aynı anda tek yenileme; 24 saatten yeni belirteçte denenmez; yenileme düşse de sınama sonucu değişmez", {}, async c => {
    c.clock.set(T0 + 23 * SAAT);
    await sina(c);
    assert.equal(c.meta.degisimler().length, 0, "24 saatten yeni belirteç yenilenmez");
    c.gun(2);
    c.meta.hata = { ileti: "Rejected" };
    let kart = await sina(c);
    assert.deepEqual([kart.lastTest.ok, kart.tokenExpiry.expiresAt, kart.autoRenew], [true, iso(BITIS), { error: "Meta yenilemeyi kabul etmedi", daily: false }]);
    c.meta.hata = null;
    const kapi = kosul();
    c.meta.kapi = kapi.soz;
    const n = c.meta.degisimler().length;
    const ikisi = [sina(c), sina(c)];
    await bekle(() => c.meta.degisimler().length === n + 1 && c.fake.requests.filter(i => i.path.endsWith("/phone_numbers")).length >= 4, "iki sınama da yenilemeye geldi");
    c.meta.kapi = null;
    kapi.ac();
    for (const k of await Promise.all(ikisi)) assert.equal(k.lastTest.ok, true);
    assert.equal(c.meta.degisimler().length, n + 1, "iki pencere, tek yenileme");
    kart = await c.kart();
    assert.deepEqual([kart.tokenExpiry.expiresAt, kart.autoRenew.error], [iso(c.clock.ms() + SURE_SN * 1000), ""]);
    c.clock.advance(23 * SAAT);
    await sina(c);
    assert.equal(c.meta.degisimler().length, n + 1, "yenilenen belirteç 24 saat dolmadan yeniden yenilenmez");
  });

  ile("eski yedek geri gelirse (eski belirteç, eski bitiş) o belirteçle yeniden yenilenir; saat birkaç saat geri alınınca deneme sıklaşmaz", {}, async c => {
    const yedek = c.store.setting("whatsapp.meta", "");
    c.gun(31);
    await c.bakim();
    c.store.setSetting("whatsapp.meta", yedek);
    c.gun(32);
    await c.bakim();
    assert.deepEqual([c.meta.degisimler().at(-1).params.fb_exchange_token, gecmis(c).length], [c.ilk, 2]);
    c.meta.hata = { ileti: "Rejected" };
    c.gun(63);
    await c.bakim();
    const n = c.meta.degisimler().length;
    c.clock.advance(-5 * SAAT);
    await c.bakim();
    await c.bakim();
    assert.equal(c.meta.degisimler().length, n, "saat 5 saat geri: aynı denemenin 24 saati dolmadı");
  });

  ile("yeni kayıt yazılamazsa (disk dolu / dosya kilitli) eskisi aynen kalır, bakım turu düşmez, aynı gün yeniden denenmez", {}, async c => {
    const asil = c.store.setSetting;
    c.store.setSetting = (anahtar, ...a) => {
      if (anahtar === "whatsapp.meta") throw Object.assign(new Error("database or disk is full"), { errcode: 13 });
      return asil.call(c.store, anahtar, ...a);
    };
    c.gun(31);
    await c.bakim();
    await c.bakim();
    c.store.setSetting = asil;
    assert.deepEqual([c.gunluk.some(s => /yenilenemedi: kayıt yazılamadı/.test(s)), c.gunluk.some(s => /bakım turu çalışmadı/.test(s))], [true, false], "günlükte neden; bakım turu sürdü");
    assert.equal(c.meta.degisimler().length, 1);
    assert.deepEqual([(await c.kart()).tokenExpiry.expiresAt, await kullanilan(c) === c.ilk], [iso(BITIS), true]);
    c.gun(33);
    await c.bakim();
    assert.equal(gecmis(c).length >= 1, true, "dosya düzelince yenilenir");
  });

  ile("süren toplu gönderim yenilemeden etkilenmez: kişi başına bir ileti", {}, async c => {
    const kisiler = [];
    for (let i = 0; i < 4; i += 1) kisiler.push(await c.account(`Uydurma ${i}`, `0532 111 22 3${i}`, 100));
    c.gun(31);
    await c.tazele();
    const is = await c.batch({ kind: "statement", ids: kisiler.map(k => k.id), preset: "thisMonth" });
    assert.equal(is.status, 200, JSON.stringify(is.data).slice(0, 300));
    await c.wa.scheduler.runOnce();
    await c.bakim();
    await c.drain();
    assert.equal(gecmis(c).length, 1, "ön koşul: yenileme gönderimin ortasında");
    assert.deepEqual(c.messageRequests().map(i => i.body.to).sort(), ["+905321112230", "+905321112231", "+905321112232", "+905321112233"]);
  });

  ile("sızıntı yok: eski ve yeni belirteç, uygulama sırrı yanıtta, veri tabanında, işlem geçmişinde, günlükte, kapıcının kovasında düz yazılmaz", {}, async c => {
    c.gun(31);
    c.meta.yanki = true;
    c.meta.hata = { ileti: "Rejected" };
    await c.bakim();
    assert.ok(c.gunluk.some(s => /yenilenemedi/.test(s)), "ön koşul: ret günlüğe yazıldı");
    c.meta.hata = null;
    c.gun(32);
    await c.bakim();
    assert.equal(gecmis(c).length, 1);
    const metin = [JSON.stringify(await c.kart()), JSON.stringify(c.store.all("SELECT key, value FROM settings")), JSON.stringify(c.store.all("SELECT * FROM audit_events")), c.gunluk.join("\n"), JSON.stringify(c.kapi.gunluk), [...c.kapi.r2.nesneler.values()].map(k => new TextDecoder().decode(k.veri)).join("\n")].join("\n");
    for (const gizli of [...c.meta.belirtecler.keys(), SIR]) assert.ok(!metin.includes(gizli), `${gizli.slice(0, 30)}…`);
  });
});
