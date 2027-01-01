// Mobil şifreli özet — program tarafının ÜRETİCİSİ, YÜKLEYİCİSİ ve kapıcı bağlantısı (2.4.7 M3; docs/mobil/M3-TASARIM.md; Eylül planı
// docs/PRO-UZAKTAN-GORUNTULEME.md "Mimari" — Pro maddeleri geçersiz, mobil herkese).
//
// ÖZET: eşli cihazı olan HER KULLANICI için ayrı hazırlanır ve programın KENDİ uçlarından, o kullanıcının yetkisiyle (iç istek; uzak oturum gibi) alınır:
// şirket erişimi (companies.canAccess), rol yetkisi ve lisans kuralı o uçlarda aynen uygulanır — burada TEKRAR EDİLMEZ (K23: yetkisiz veri o cihazın
// açabileceği özete hiç girmez). Bölümler (Eylül listesi + M1 ekranları): oturum (görebildiği şirketler), Nakit Kasa, Banka, Cari Hesaplar (liste + ilk
// carilerin ayrıntısı), Stok (liste + ayrıntı), Taksit özeti, Anlık Durum (yalnız yönetici). Raporlar (parametreli) ve PDF/Excel çevrimdışı yok.
//
// YÜKLEME TETİKLERİ (Eylül planı): veri değişince en geç 15 dakikada bir, 10 dakika hareketsizlikte bir kez daha; değişiklik yoksa hiç; günde en çok 40 veri
// yüklemesi. GÜVENLİK değişiklikleri (eşleme, cihaz silme, uzak izin, kullanıcı/rol/şirket erişimi, lisans) HEMEN yüklenir (sınır beklemez; silinen cihaz
// ve daralan yetki hemen yansır). Program kapanırken bekleyen değişiklik varsa son hâl yüklenir ("sunucu kapalıyken son hâl").
// Lisans yazılabilir değilse yüklenmez (K14); kapıcıya yalnız lisansın son hâli bildirilir.
import { Readable } from "node:stream";
import { gzipSync } from "node:zlib";
import { HttpError, REMOTE_REQUEST, REMOTE_SESSION, parseCookies } from "./http.mjs";
import { DEVICE_COOKIE, KAPI_SILINDI_SETTING, REMOTE_ERRORS, publicKeyOf } from "./mobile-remote.mjs";
import { captureResponse } from "./mobile.mjs";
import { isaretDogrula, kapiIstemcisi, kayitKabul, kayitZamani, ofisKaydi, ozetPaketle, sonrakiSira } from "./mobile-ozet.mjs";
import { KAPI_KURALLARI, trGunu } from "./kapi-protokol.mjs";

export const OZET_KURALLARI = Object.freeze({
  veriAraligiMs: 15 * 60_000, // en çok 15 dakikada bir veri yüklemesi
  hareketsizMs: 10 * 60_000, // 10 dakika hareketsizlikte
  gunlukVeri: 40, // günde en çok 40 veri yüklemesi (29.10.2026 Q3, 5 dk yetkisiyle: Eylül planındaki 20 yoğun ofiste öğleden sonra doluyordu; güvenlik yüklemeleri sayılmaz; kapıcının kendi sınırı günde 200)
  listeOkuma: 5_000, // liste uçlarının bir okumada verdiği en çok satır; liste bitene dek okunur (2.5.8 S-258-18 = A: ofis kapalıyken bütün cariler ve ürünler)
  cariAyrinti: 50, // ayrıntısı özete giren ilk cariler
  stokAyrinti: 30,
  azamiBayt: 6 * 1024 * 1024, // yüklenecek zarf (bütün kullanıcılar) aşarsa kırpılır (sigdir; kapıcı en çok 8 MB alır)
  darListe: 500, // kırpılan listede kalan satır
  // Yükleme 30 sn'de bitmezse (mobile-ozet.mjs) neden hat da olabilir, yanıt vermeyen kapıcı da. 256 KB'ı 30 sn'de taşıyamayan hat 70 kbit/sn'den yavaştır:
  // daha küçük zarfta askı hattan sayılmaz, kapsam küçülmez. Büyük zarfta da ancak art arda ikinci askıda küçülür.
  yavasHatBayt: 256 * 1024,
  darKapsamMs: 2 * 60 * 60_000, // küçülen kapsam bu süre hatırlanır, sonra tam kapsam yeniden denenir (yavaş hatta 8 turdan 1'i boşa gider)
  turMs: 30_000, // zamanlayıcı turu
  // 2.4.8: kapıcı kaydı "kapi-lisans" ile reddedince (süresi dolmuş deneme, engelli lisans) AYNI imza (lisans belirteci + cihaz listesi) için bu süre boyunca
  // kapıcıya yeniden kayıt gönderilmez, son ret yanıtı döner. Yoksa her turda (30 sn) bir istek: ofis başına günde ~2.880 Worker isteği, ~35 böyle ofis
  // Cloudflare ücretsiz planının günlük 100.000 isteğini doldurur. zorla (güvenlik/elle), belirteç ya da cihaz değişikliği, başarılı kayıt bunu sıfırlar;
  // saatte bir kayıt kapıcının "kayıt silindi" bildirimini (L1) yine görür.
  lisansRetMs: 60 * 60_000,
  // 2.4.8: kapi-lisans DIŞINDAKİ başarısız kayıtta (kapi-lisans-dogrulanamadi/503, ağ hatası, zaman aşımı, 5xx …) aynı imza için ARTAN bekleme: ilk hatadan
  // sonra 1 dk, sonra 2, 4, 8, en çok 15 dk; bekleme içinde kapıcıya istek gitmez, son hata döner. Yoksa lisans servisi ya da kapıcı kesilince BÜTÜN ofisler
  // 30 sn'de bir kayıt gönderir (Worker günlük sınırı). Başarı, imza değişikliği, ek cihazlı eşleme kaydı, zorla, elle işlem (WhatsApp'ı Bağla) ve kapıcının yanıt verdiği tünel başvurusu (attach.mjs) sıfırlar/aşar.
  // Satır içi tek yinelemeler (kapi-zaman, kapi-yaris, kapi-sira) aynen kalır.
  hataBeklemeIlkMs: 60_000,
  hataBeklemeAzamiMs: 15 * 60_000,
  kapanisMs: 5_000, // kapanışta son yükleme için en çok bekleme
});

// Kapanışta yüklenemeyen değişikliğin zamanı (2.5.8 S-258-85): ertesi açılışın ilk turunda yüklenir. meta.%: geri yüklemede canlıdan kalır.
const BEKLEYEN_AYARI = "meta.mobile.bekleyen";

// Yazma isteğinin türü: güvenlik (hemen), veri (zamanlı) ya da yok sayılır (giriş/çıkış, mobil oturum).
export function yazmaTuru(method, pathname) {
  if (method === "GET" || method === "HEAD" || !pathname.startsWith("/api/")) return null;
  // Karekod üretmek görünen veriyi ve cihaz listesini değiştirmez (eşleme ayrıca tetikler) → yüklemez.
  if (/^\/api\/(auth|public|health)(\/|$)/.test(pathname) || /^\/api\/mobil\/session(\/|$)/.test(pathname) || /^\/api\/admin\/mobile\/codes(\/|$)/.test(pathname)) return null;
  // B5 (2.4.7 bağımsız gözden geçirme): masaüstünde şirket SEÇMEK (kişinin görünümü; veri/yetki değişmez), elle lisans denetimi ve deneme iletişim bilgisi
  // özeti değiştirmez → yüklemez (her biri tam yükleme doğurup kapıcının günlük sınırını dolduruyordu). Lisans belirteci yenilendiyse zamanlayıcı turu yalnız
  // kapıcı kaydını gönderir (turAt). Şirket ERİŞİMİ, şirket oluşturma/silme/sıfırlama/ayırma ve lisans etkinleştirme güvenlik olarak kalır.
  if (pathname === "/api/companies/select" || /^\/api\/license\/(check|contact)$/.test(pathname)) return null;
  // 2.5.0 W-1(a) dar kontrol ORTA-1 (B5 ailesi): WhatsApp bağlantı süresi bildirimini SORMAK (ana ekran her açılışta; yalnız kullanıcının "bugün gösterildi" işareti
  // yazılır) telefonun gördüğü veriyi değiştirmez → yüklemez. Yoksa her açılış bir tam özet yüklemesi doğurur, kapıcının günlük sınırı dolardı.
  if (pathname === "/api/workspace/whatsapp/connection/expiry-notice") return null;
  if (/^\/api\/(admin\/(users|roles|mobile)|companies|license)(\/|$)/.test(pathname) || pathname === "/api/mobil/eslesme") return "guvenlik";
  return "veri";
}

// Listenin özete giren alanları: yalnız telefonun satırda gösterdikleri (adres, vergi no, telefon, not buluta gitmez; binlerce satır küçük kalır).
const LISTELER = [
  { yol: "/accounts", anahtar: "accounts", alanlar: ["id", "name", "refNo", "balance"], ayrinti: "cariAyrinti" },
  { yol: "/stock", anahtar: "items", alanlar: ["id", "name", "code", "category", "qty", "unit"], ayrinti: "stokAyrinti" },
];
const ayrintisiz = bolum => Object.fromEntries(Object.entries(bolum).filter(([key]) => !/^\/(accounts|stock)\/./.test(key)));
const darListeli = bolum => {
  const dar = { ...bolum };
  for (const { yol, anahtar } of LISTELER) if (dar[yol]) dar[yol] = { ...dar[yol], [anahtar]: dar[yol][anahtar].slice(0, OZET_KURALLARI.darListe), hasMore: dar[yol].total > OZET_KURALLARI.darListe };
  return dar;
};
// Sığmayan özet sırayla: ayrıntısız bütün liste → ayrıntılı dar liste (2.5.7'deki kapsam) → ikisi birden.
const KIRPMALAR = [null, ayrintisiz, darListeli, bolum => ayrintisiz(darListeli(bolum))];
const DAR_KAPSAM = KIRPMALAR.indexOf(darListeli);
/**
 * Kullanıcıların özetlerinden zarfı üretir (paketle(veriler) → metin); ilk kapsamdan başlayıp sınıra sığan ilkini verir: { zarf, kapsam }.
 * Kapıcı 8 MB'ı aşan özeti hiç almaz, telefon eskisinde kalırdı.
 */
export async function sigdir(veriler, paketle, azami = OZET_KURALLARI.azamiBayt, ilk = 0) {
  for (let kapsam = ilk; ; kapsam += 1) {
    const kirp = KIRPMALAR[kapsam];
    const zarf = await paketle(kirp ? veriler.map(veri => ({ ...veri, sirketler: Object.fromEntries(Object.entries(veri.sirketler).map(([id, bolum]) => [id, kirp(bolum)])), kirpildi: true })) : veriler);
    if (zarf.length <= azami || kapsam === KIRPMALAR.length - 1) return { zarf, kapsam };
  }
}
// Satırların zarftaki yaklaşık boyu: sıkıştırılır, şifrelenir, base64 yazılır.
const zarfBoyu = satirlar => (gzipSync(JSON.stringify(satirlar)).length * 4) / 3;

/**
 * @param {object} o
 * @param {object} o.store ortak katmanın veri tabanı
 * @param {object} o.license lisans hizmeti (status().writable, tokenEnvelope())
 * @param {object} o.mobileRemote M2 (gatekeeperSnapshot, setGatekeeper, setPublicUrl)
 * @param {Function} o.dispatch uygulamanın dağıtıcısı (iç istek)
 * @param {object} o.clock uzaktan erişim saati (config.remoteNow)
 * @param {{ url: string, officeUrl: string }} o.kapi kapıcı adresi ("" = kapalı) ve telefon adresi kalıbı ("https://{ofis}.destekofis.net")
 */
export function createMobileSync({ store, license, mobileRemote, dispatch, clock, kapi = {}, fetchImpl = (...a) => globalThis.fetch(...a), log = console, otomatik = true, canWrite = () => true }) {
  const url = String(kapi.url || "");
  const enabled = Boolean(url);
  // B2b: kapıcı yanıtlarının HTTP Date başlığından ölçülen saat farkı (kapıcı − bu bilgisayar). Program kapıcıya giden imza zamanlarını ve kapıcının işaretini
  // (x-do-kapi) doğrularken bu farkla düzeltilmiş saati kullanır; Yönetim → Mobil Cihazlar farkı gösterir. Başlık 1 sn çözünürlüklüdür: |fark| < 2 sn ölçüm
  // payıdır (düzeltme yok). Başlık hiç gelmezse fark 0 kalır (düzeltme yok).
  const saat = { farkMs: 0, olcumMs: null };
  const kapiSaati = () => clock.ms() + saat.farkMs;
  const saatOlc = tarihMs => {
    const ham = clock.ms();
    saat.farkMs = Math.abs(tarihMs - ham) < 2_000 ? 0 : tarihMs + 500 - ham;
    saat.olcumMs = ham;
  };
  // B2: kayıt zamanı yalnız kapıcı kabul edince kalıcı yazılır; bellekte son verilen (eşzamanlı iki kayıt aynı zamanı almasın; ileri değer kırpılır).
  let sonVerilenKayit = 0;
  const istemci = enabled
    ? kapiIstemcisi({
        url,
        fetchImpl,
        simdi: kapiSaati,
        kayitSimdi: () => (sonVerilenKayit = kayitZamani(store, kapiSaati(), sonVerilenKayit)),
        kayitKabul: ms => kayitKabul(store, ms),
        saatOlc,
      })
    : null;
  let ofis = null;
  let hazir = null;
  const durum = { son: null, kayit: null, kirliIlk: null, kirliSon: null, sonraki: null, veriGun: "", veriSayisi: 0, sonVeri: 0, sonKayitImzasi: "", lisansRet: null, kayitHatasi: null, bekleyenGuvenlik: false, kapsam: 0, kapsamBitis: 0, aski: 0 }; // kapsam: hattın taşıyabildiği ilk KIRPMALAR sırası (kapsamBitis'e dek) · aski: art arda zaman aşımı
  if (enabled) durum.kirliIlk = durum.kirliSon = Number(store.setting(BEKLEYEN_AYARI, "")) || null;
  let kuyruk = Promise.resolve();
  let tur = null;
  let kapali = false;

  async function hazirla() {
    if (!hazir) {
      hazir = (async () => {
        ofis = await ofisKaydi(store);
        if (kapi.officeUrl && !mobileRemote.publicUrl()) mobileRemote.setPublicUrl(String(kapi.officeUrl).replace("{ofis}", ofis.id));
        return ofis;
      })();
    }
    return hazir;
  }

  // ---------- İç istek: kullanıcının uzak oturumuyla (yetki programın uçlarında) ----------
  async function icIstek(userId, path) {
    // Her iç istekten önce olay döngüsüne sıra verilir: özet kullanıcı başına ~90 iç istekten oluşur ve aralarında G/Ç yoktur; sıra verilmezse
    // masaüstü istekleri özet bitene dek (büyük ofiste 3 kullanıcıda ~10 sn) bekliyordu (2.4.7 mobil özet ölçümü M-H2).
    await new Promise(resolve => setImmediate(resolve));
    const req = Readable.from([]);
    Object.assign(req, { method: "GET", url: path, headers: { host: "ozet.ic", accept: "application/json", "x-requested-with": "DestekOfisMobile" }, socket: { remoteAddress: "127.0.0.1" } });
    req[REMOTE_REQUEST] = true;
    req[REMOTE_SESSION] = { userId, deviceId: "ozet" };
    const captured = captureResponse();
    await dispatch(req, captured.res);
    let payload = null;
    try {
      payload = JSON.parse(captured.body().toString("utf8"));
    } catch {
      payload = null;
    }
    return { status: captured.res.statusCode, ok: captured.res.statusCode === 200 && payload?.ok === true, data: payload?.data };
  }

  async function listeSayfasi(userId, { yol, anahtar, alanlar }, sirketId, offset) {
    const r = await icIstek(userId, `/api/workspace${yol}?hofCompany=${encodeURIComponent(sirketId)}&limit=${OZET_KURALLARI.listeOkuma}&offset=${offset}`);
    if (!r.ok) return null;
    return { [anahtar]: r.data[anahtar].map(satir => Object.fromEntries(alanlar.map(alan => [alan, satir[alan]]))), total: r.data.total, hasMore: r.data.hasMore };
  }

  // Listenin tamamı (ilk: okunmuş ilk sayfa). Okumalar arasında masaüstüne sıra verilir (icIstek); bu arada kayıt silinir ya da girerse sonraki okuma
  // kayar. Her okuma öncekinin son satırından başlar: o satır yerinde değilse ya da toplam değiştiyse liste baştan okunur (en çok üç kez); iki kez gelen
  // satır kimliğiyle bir kez yazılır. Uç vermezse null.
  async function butunListe(userId, liste, sirketId, ilk) {
    const { anahtar } = liste;
    let sayfa = ilk;
    for (let deneme = 1; ; deneme += 1) {
      const satirlar = new Map();
      const toplamlar = new Set();
      let offset = 0;
      let kaydi = false;
      for (;;) {
        for (const satir of sayfa[anahtar]) satirlar.set(satir.id, satir);
        toplamlar.add(sayfa.total);
        if (!sayfa.hasMore) break;
        const son = sayfa[anahtar].at(-1).id;
        offset += sayfa[anahtar].length - 1;
        sayfa = await listeSayfasi(userId, liste, sirketId, offset);
        if (!sayfa) return null;
        kaydi ||= sayfa[anahtar][0]?.id !== son;
      }
      const { total } = sayfa;
      if ((!kaydi && toplamlar.size === 1 && satirlar.size === total) || deneme === 3) return { [anahtar]: [...satirlar.values()], total, hasMore: false };
      sayfa = await listeSayfasi(userId, liste, sirketId, 0);
      if (!sayfa) return null;
    }
  }

  // İlk okumaya sığmayan listelerin kalanı okunur; dönüş: özetin deneneceği ilk kapsam. Uç her okumada bütün listeyi yeniden hesaplar (binlerce kayıtta
  // masaüstünü bekletir): bütün listelerin zarfa sığmayacağı ilk sayfalardan belliyse kalanı okunmaz. 1,5: ilk sayfadan yapılan tahminin payı.
  async function listeleriTamamla(kullanicilar, kapsam) {
    const yarim = kullanicilar.flatMap(({ userId, veri }) => Object.entries(veri.sirketler).flatMap(([sirketId, bolum]) => LISTELER.filter(({ yol }) => bolum[yol]?.hasMore).map(liste => ({ userId, sirketId, bolum, liste }))));
    const boy = yarim.reduce((toplam, { bolum, liste: { yol, anahtar } }) => toplam + (zarfBoyu(bolum[yol][anahtar]) * bolum[yol].total) / bolum[yol][anahtar].length, 0);
    if (kapsam >= DAR_KAPSAM || boy > OZET_KURALLARI.azamiBayt * 1.5) return Math.max(kapsam, DAR_KAPSAM);
    for (const { userId, sirketId, bolum, liste } of yarim) {
      const butun = await butunListe(userId, liste, sirketId, bolum[liste.yol]);
      if (butun) bolum[liste.yol] = butun;
      else for (const key of Object.keys(bolum)) if (key === liste.yol || key.startsWith(`${liste.yol}/`)) delete bolum[key];
    }
    return kapsam;
  }

  async function kullaniciOzeti(userId, uretim) {
    const oturum = await icIstek(userId, "/api/mobil/session");
    if (!oturum.ok) return null;
    const sirketler = {};
    for (const company of oturum.data.companies || []) {
      const q = `company=${encodeURIComponent(company.id)}`;
      const bolum = {};
      for (const p of ["/cash", "/bank", "/bank/accounts", "/plans", "/overview"]) {
        const r = await icIstek(userId, `/api/mobil${p}?${q}`);
        if (r.ok) bolum[p] = r.data;
      }
      for (const liste of LISTELER) {
        const { yol, anahtar, ayrinti } = liste;
        const ilk = await listeSayfasi(userId, liste, company.id, 0); // kalanı: listeleriTamamla
        if (!ilk) continue;
        bolum[yol] = ilk;
        for (const item of ilk[anahtar].slice(0, OZET_KURALLARI[ayrinti])) {
          const r = await icIstek(userId, `/api/mobil${yol}/${encodeURIComponent(item.id)}?${q}`);
          if (r.ok) bolum[`${yol}/${item.id}`] = r.data;
        }
      }
      sirketler[company.id] = bolum;
    }
    // 2.4.8 L1 kâhin F6: mobil hakkın İLETİSİ özete konmaz — yükleme anında donar (hoşgörüde / yenilemeden sonra "Lisansınız 3 gün sonra bitiyor." kalırdı).
    // Telefon iletiyi OKUMA anında kapıcıdan alır (x-do-mobil-ileti; kapıcının elindeki en yeni lisansla mobilHakIletisi); özette yalnız yedek durum kalır.
    const hak = oturum.data?.mobilHak;
    return { v: 1, uretim, oturum: { ...oturum.data, mobilHak: hak ? { durum: hak.durum, yuklemeAni: true } : null }, sirketler };
  }

  // ---------- Kapıcıya kayıt (lisans belirteci + cihaz listesi + işaret sırrı) ----------
  // M2 cihaz listesi + şifreleme anahtarı (göç v39 mobile_devices.enc_key; M2 kodu değişmeden burada okunur).
  const cihazlar = () => {
    const anahtarlar = new Map(store.all("SELECT id, enc_key FROM mobile_devices WHERE revoked_at IS NULL AND enc_key IS NOT NULL").map(row => [row.id, row.enc_key]));
    return mobileRemote.gatekeeperSnapshot().devices.map(d => ({ ...d, encKey: anahtarlar.has(d.id) ? JSON.parse(anahtarlar.get(d.id)) : null }));
  };
  // Kapıcı lisansı en çok 1 saat eski kabul eder (P9): programın belirteci 50 dakikadan eskiyse kayıttan önce lisans servisinden yenilenir (ulaşılamazsa
  // eskisiyle sürer; kapıcı süresi dolunca kendisi kapatır).
  const belirtecYasi = zarf => {
    try {
      return clock.ms() - Date.parse(JSON.parse(Buffer.from(zarf.payload, "base64").toString("utf8")).issuedAt);
    } catch {
      return Infinity;
    }
  };
  const cihazListesi = () => cihazlar().map(d => ({ id: d.id, anahtar: d.publicKey }));
  const kayitImzasi = (zarf, liste) => JSON.stringify([zarf.payload, liste.map(d => d.id)]);
  const hataBeklemesi = n => Math.min(OZET_KURALLARI.hataBeklemeIlkMs * 2 ** Math.max(0, n - 1), OZET_KURALLARI.hataBeklemeAzamiMs);
  // Bekleyen pencere (kapi-lisans 1 saat / artan hata beklemesi) içindeyse ve imza aynıysa son yanıt; değilse null.
  function bekleyenYanit(ilk, { hataBeklemesiz }) {
    const t = clock.ms();
    const imza = () => kayitImzasi(ilk, cihazListesi());
    const pencerede = (kayit, sureMs) => kayit && t - kayit.ms >= 0 && t - kayit.ms < sureMs && imza() === kayit.imza;
    if (pencerede(durum.lisansRet, OZET_KURALLARI.lisansRetMs)) return durum.lisansRet.sonuc;
    if (!hataBeklemesiz && durum.kayitHatasi && pencerede(durum.kayitHatasi, hataBeklemesi(durum.kayitHatasi.n))) return durum.kayitHatasi.sonuc;
    return null;
  }
  async function kayitGonder({ ekCihazlar = [], zorla = false, ozetTetikle = true, hataBeklemesiz = false } = {}) {
    await hazirla();
    const ilk = license?.tokenEnvelope?.() || null;
    if (!zorla && !ekCihazlar.length && ilk) {
      // Belirteç yaşlansa da pencere içinde lisans sorgusu da yapılmaz (aynı imza → aynı yanıt); pencere bitince sorgu + kayıt bir kez.
      const onceki = bekleyenYanit(ilk, { hataBeklemesiz });
      if (onceki) return { ...onceki, onceden: true };
    }
    // 50 dk: kapıcının 1 saatlik sınırına 10 dk pay; etkin ofiste saatte en çok bir lisans sorgusu (lisans servisine yük bindirmez).
    if (ilk && belirtecYasi(ilk) >= KAPI_KURALLARI.lisansTazeMs - 10 * 60_000) await license.check?.().catch(() => null);
    const lisans = license?.tokenEnvelope?.() || null;
    if (!lisans) return { ok: false, code: "lisans-yok", error: "Lisans belirteci yok." };
    const liste = [...cihazListesi(), ...ekCihazlar];
    const imza = kayitImzasi(lisans, liste);
    if (!zorla && imza === durum.sonKayitImzasi) return { ok: true, data: durum.kayit, onceden: true };
    const farkOnce = saat.farkMs;
    let sonuc = await istemci.kayit(ofis, { lisans, cihazlar: liste });
    // B2b: kapıcı "saat uyuşmuyor" dediyse ve yanıtının Date başlığı yeni bir fark gösterdiyse düzeltilmiş saatle bir kez yinelenir.
    if (sonuc.code === "kapi-zaman" && saat.farkMs !== farkOnce) sonuc = await istemci.kayit(ofis, { lisans, cihazlar: liste });
    if (sonuc.code === "kapi-yaris" || sonuc.code === "kapi-sira") sonuc = await istemci.kayit(ofis, { lisans, cihazlar: liste });
    // 2.4.8 L1: kapıcı bu ofisin mobil kaydını silmişti (hak sona erdi) — silinmiş kayıt geri gelmez: eşlemeler programda da kaldırılır (telefonlar karekodla
    // yeniden eşlenir), Yönetim → Mobil Cihazlar bunu söyler.
    const silindi = sonuc.ok ? sonuc.data?.silindi : sonuc.silindi;
    if (silindi) kapiKaydiSilindi(silindi);
    // Ret penceresi (OZET_KURALLARI.lisansRetMs): yalnız kapi-lisans açar; başka her yanıt (başarı dahil) kapatır. Eşleme kaydı (ek cihazlı) pencere açmaz.
    durum.lisansRet = sonuc.code === "kapi-lisans" && !ekCihazlar.length ? { imza, ms: clock.ms(), sonuc } : null;
    // Artan hata beklemesi: kapi-lisans dışındaki her başarısızlık; aynı imzada ardışık hata sayısı (n) beklemeyi ikiye katlar. Başarı ya da kapi-lisans sıfırlar.
    if (sonuc.ok || sonuc.code === "kapi-lisans") durum.kayitHatasi = null;
    else if (!ekCihazlar.length) {
      const onceki = durum.kayitHatasi?.imza === imza ? durum.kayitHatasi.n : 0;
      durum.kayitHatasi = { imza, ms: clock.ms(), sonuc, n: onceki + 1 };
    }
    if (sonuc.ok) {
      durum.sonKayitImzasi = imza;
      durum.kayit = sonuc.data;
      // 2.4.8 K1 (b): kapıcıda bu ofisin özeti yoksa (makine devralındı: kapatılırken silinmişti) ve şifreli özeti alacak cihaz varsa özet HEMEN yüklenir —
      // telefon sunucu kapalıyken boş kalmasın. Yüklemenin kendi kaydı bunu yeniden tetiklemez (ozetTetikle false).
      if (ozetTetikle && sonuc.data?.ozet === false && !durum.ozetIstendi && cihazlar().some(d => d.encKey)) {
        durum.ozetIstendi = true;
        sirala("devralma").finally(() => {
          durum.ozetIstendi = false;
        });
      }
    } else durum.sonKayitImzasi = "";
    return sonuc;
  }

  function kapiKaydiSilindi(bilgi) {
    const at = new Date(clock.ms()).toISOString();
    const n = store.tx(() => {
      const kaldirilan = store.run("UPDATE mobile_devices SET revoked_at = ?, revoked_by = '', revoke_reason = 'kapi-silindi' WHERE revoked_at IS NULL", at).changes;
      store.run("DELETE FROM mobile_sessions");
      return kaldirilan;
    });
    store.setSetting(KAPI_SILINDI_SETTING, JSON.stringify({ ms: Number(bilgi?.ms) || clock.ms(), neden: String(bilgi?.neden || ""), gorulme: clock.ms() }));
    durum.sonKayitImzasi = "";
    log.warn?.(`Mobil kullanım hakkı sona erdiği için kapıcıdaki mobil kayıt silinmişti; ${n} eşli cihaz kaldırıldı (telefonlar karekodla yeniden eşlenir).`);
  }

  // ---------- Yükleme (sıralı; aynı anda tek) ----------
  async function yukle(neden) {
    await hazirla();
    const t = clock.ms();
    const uretim = new Date(t).toISOString();
    const sonucYaz = sonuc => {
      durum.son = { zaman: uretim, neden, ok: sonuc.ok, kod: sonuc.code || "", mesaj: sonuc.error || "" };
      if (!sonuc.ok) log.warn?.(`Mobil özet yüklenemedi (${neden}): ${sonuc.code} ${sonuc.error || ""}`);
      return sonuc;
    };
    const kayitSonucu = await kayitGonder({ zorla: neden === "guvenlik" || neden === "elle", ozetTetikle: false });
    if (!kayitSonucu.ok) return sonucYaz(kayitSonucu);
    let writable = false;
    try {
      writable = Boolean(license?.status?.().writable);
    } catch {
      writable = false;
    }
    if (!writable) return sonucYaz({ ok: false, code: "lisans", error: "Lisans geçerli değil; özet yüklenmedi." });
    const liste = cihazlar().filter(d => d.encKey);
    const sira = sonrakiSira(store);
    if (!liste.length) {
      const silindi = await istemci.ozetSil(ofis, sira);
      durum.kirliIlk = durum.kirliSon = null;
      return sonucYaz(silindi.ok ? { ok: true, data: { sira, cihaz: 0 } } : silindi);
    }
    durum.sonraki = null; // buradan sonra girilen kayıt özete girmemiş olabilir
    const kullanicilar = [];
    const gruplar = new Map();
    for (const d of liste) gruplar.set(d.userId, [...(gruplar.get(d.userId) || []), d]);
    let n = 0;
    for (const [userId, devs] of gruplar) {
      const veri = await kullaniciOzeti(userId, uretim);
      if (!veri) continue;
      n += 1;
      kullanicilar.push({ anahtar: `u${n}`, userId, veri, cihazlar: devs.map(d => ({ id: d.id, sifre: d.encKey })) });
    }
    // Kapanışta denemeye süre yok (kapanisMs): süresi geçmiş olsa da hattın taşıdığı bilinen kapsam yüklenir.
    const hatKapsami = t < durum.kapsamBitis || neden === "kapanis" ? durum.kapsam : 0;
    const ilkKapsam = await listeleriTamamla(kullanicilar, hatKapsami);
    const { zarf, kapsam } = await sigdir(
      kullanicilar.map(k => k.veri),
      veriler => ozetPaketle({ ofis: ofis.id, sira, uretim, kullanicilar: kullanicilar.map((k, i) => ({ ...k, veri: veriler[i] })), imzaAnahtari: ofis.imzaAnahtari }),
      OZET_KURALLARI.azamiBayt,
      ilkKapsam,
    );
    const sonuc = await istemci.ozetYukle(ofis, zarf);
    if (sonuc.ok) {
      // 2.5.8 (S-258-67, bulgu 34): yükleme sürerken girilen kaydın işareti kalır (sonraki turda ya da kapanışta yüklenir); önceden o da siliniyordu.
      durum.kirliIlk = durum.sonraki;
      if (durum.sonraki === null) durum.kirliSon = null;
      store.run("DELETE FROM settings WHERE key = ?", BEKLEYEN_AYARI);
      durum.aski = 0;
      if (!hatKapsami) durum.kapsam = 0;
      return sonucYaz({ ok: true, data: { sira, cihaz: liste.length, kullanici: kullanicilar.length, bayt: zarf.length } });
    }
    if (sonuc.zamanAsimi) {
      durum.kirliIlk ??= t; // sonraki turda yinelenir
      durum.kirliSon ??= t;
      // Hat bu boyu süresinde taşıyamıyor: bir küçük kapsam yüklenir (yoksa her yükleme aynı yerde düşer, özet hiç yenilenmezdi). Süresi dolunca denenen tam
      // kapsam yine düşerse bilinen küçük kapsama tek turda dönülür.
      durum.aski += 1;
      if (zarf.length > OZET_KURALLARI.yavasHatBayt && (durum.aski > 1 || kapsam < durum.kapsam)) {
        durum.kapsam = Math.min(Math.max(durum.kapsam, kapsam + 1), KIRPMALAR.length - 1);
        durum.kapsamBitis = t + OZET_KURALLARI.darKapsamMs;
      }
    }
    return sonucYaz(sonuc);
  }
  function sirala(neden) {
    const is = kuyruk.then(() => yukle(neden)).catch(error => {
      log.error?.("Mobil özet yüklemesi beklenmedik biçimde durdu", error);
      return { ok: false, code: "hata", error: String(error?.message || error) };
    });
    kuyruk = is.then(() => {});
    return is;
  }

  // ---------- Tetikler ----------
  const etkin = () => enabled && !kapali && Boolean(license?.tokenEnvelope?.());
  // 2.4.8 L1 kâhin F1: lisans durumu değişince (engel, bitiş, yenileme; lib/license.mjs "license.changed") kapıcıya HEMEN kayıt (zorla; özet yüklenmez —
  // özetin zamanı veri değişikliğine bağlı kalır). Kapıcı engelin başlangıcını kaydın geldiği an yazar (temizlik.mjs: kayıt engelden 30 gün sonra silinir);
  // önceden yalnız zamanlayıcı turu bildiriyordu ve tur yokken (ya da program engelden sonra kapandıysa) kapıcı engeli ancak temizlik turunda görüp 30 günü
  // oradan sayıyordu. Kuyrukta (yüklemelerle sıralı; aynı anda iki kayıt kapi-sira doğurmasın).
  function lisansDegisti() {
    if (!etkin() || !cihazlar().length) return;
    const is = kuyruk.then(() => kayitGonder({ zorla: true, ozetTetikle: false })).catch(error => log.warn?.(`Mobil kayıt (lisans değişti): ${error?.message || error}`));
    kuyruk = is.then(() => {});
  }
  // Arka arkaya gelen güvenlik değişiklikleri tek yüklemede birleşir (kuyrukta bekleyen varsa yeni iş açılmaz).
  function guvenlikYukle() {
    if (durum.bekleyenGuvenlik) return;
    durum.bekleyenGuvenlik = true;
    kuyruk = kuyruk.then(() => {
      durum.bekleyenGuvenlik = false;
    });
    sirala("guvenlik");
  }
  function noteWrite(method, pathname) {
    if (!etkin()) return;
    const tur2 = yazmaTuru(method, pathname);
    if (!tur2) return;
    if (tur2 === "guvenlik") {
      guvenlikYukle();
      return;
    }
    const t = clock.ms();
    durum.kirliIlk ??= t;
    durum.sonraki ??= t;
    durum.kirliSon = t;
  }
  // Veri yüklemesinin zamanı geldi mi (saf; test edilir).
  function veriZamani(t) {
    if (durum.kirliIlk === null) return false;
    const gun = trGunu(t);
    if (gun !== durum.veriGun) {
      durum.veriGun = gun;
      durum.veriSayisi = 0;
    }
    if (durum.veriSayisi >= OZET_KURALLARI.gunlukVeri) return false;
    if (durum.sonVeri && t - durum.sonVeri < OZET_KURALLARI.veriAraligiMs) return false;
    return t - durum.kirliSon >= OZET_KURALLARI.hareketsizMs || t - durum.kirliIlk >= OZET_KURALLARI.veriAraligiMs;
  }
  async function turAt() {
    if (!etkin()) return null;
    // 2.4.8 İş P1: zamanlanmış tur şirket dosyası kilitliyken atlanır (tur kayıt/eşleme durumunu yazabilir; sonraki turda yeniden).
    if (!canWrite()) return null;
    const t = clock.ms();
    if (!cihazlar().some(d => d.encKey)) {
      durum.kirliIlk = durum.kirliSon = null;
      return null;
    }
    // Lisans belirteci yenilendiyse (programın 12 saatlik denetimi) kapıcıya bildirilir (yalnız kayıt; özet yüklenmez).
    if (veriZamani(t)) {
      durum.veriSayisi += 1;
      durum.sonVeri = t;
      return sirala("veri");
    }
    return kayitGonder();
  }
  function baslat() {
    if (!enabled || !otomatik || tur) return;
    tur = setInterval(() => {
      turAt().catch(error => log.warn?.(`Mobil özet turu: ${error?.message || error}`));
    }, OZET_KURALLARI.turMs);
    tur.unref?.();
    // Açılışta kapıcıya kayıt (ilk eşlemeden önce kapıcı ofisi tanısın; lisansın son hâli de gider).
    setTimeout(() => {
      if (etkin()) kayitGonder().catch(() => {});
    }, 2_000).unref?.();
  }

  // ---------- Kapıcı işareti (lib/mobile-remote.mjs) ----------
  // ---------- M2 kapısına bağlantı (lib/mobile-remote.mjs setGatekeeper) ----------
  mobileRemote.setGatekeeper({
    // Eşleme isteğindeki şifreleme anahtarı (ECDH P-256, açık kısmı; isteğe bağlı). Gizli bileşen taşıyan ya da bozuk anahtar eşlemeden ÖNCE reddedilir.
    encKeyOf: body => {
      const raw = body?.sifre ?? body?.encKey;
      if (raw === undefined || raw === null) return null;
      try {
        return publicKeyOf(raw);
      } catch {
        throw new HttpError(400, REMOTE_ERRORS["remote-key"], { code: "remote-key" });
      }
    },
    // Eşleme kaydedildikten sonra: şifreleme anahtarı cihaz satırına; telefona ofis kimliği ve özet imza anahtarı.
    paired: (deviceId, encKey) => {
      if (encKey) store.run("UPDATE mobile_devices SET enc_key = ? WHERE id = ?", JSON.stringify(encKey), deviceId);
      // 2.4.8 L1: yeniden eşleme yapıldı — "mobil kaydınız silinmişti" uyarısı kalkar.
      store.run("DELETE FROM settings WHERE key = ?", KAPI_SILINDI_SETTING);
      return ofis ? { ofis: { kimlik: ofis.id, anahtar: ofis.acik } } : {};
    },
    // Kapıcı açıkken her uzak istek kapıcının işaretini taşımalı (cihaz → lisans → yol kapıcıda denetlendi; tünel kapıcıyı atlatamaz). İşaretteki cihaz,
    // cihaz çerezinin kimliğiyle aynı olmalı (kapıcı çerezin kimlik bölümünü gördü; sırrı M2 doğrular). Başlık her durumda silinir.
    rejects: req => {
      const header = req.headers["x-do-kapi"];
      delete req.headers["x-do-kapi"];
      if (!enabled) return false;
      if (!ofis) return true;
      const checked = isaretDogrula(header, { yontem: req.method === "HEAD" ? "GET" : req.method, yolSorgu: String(req.url || "/"), sir: ofis.sir, simdi: kapiSaati() });
      const cookieId = (parseCookies(req.headers.cookie || "")[DEVICE_COOKIE] || "").split(".")[0] || "-";
      return !checked.ok || checked.cihaz !== cookieId;
    },
  });
  if (enabled) hazirla().catch(error => log.error?.("Mobil ofis kimliği hazırlanamadı", error));

  // Başarılı yazma isteği özetin tetiğidir (güvenlik: hemen; veri: zamanlı). Yanıt bitince bildirilir (yazma kalıcıdır). app.mjs her istekte çağırır.
  function izle(req, res) {
    const method = req.method;
    if (!enabled || method === "GET" || method === "HEAD") return;
    const pathname = String(req.url || "/").split("?")[0];
    res.once("finish", () => {
      if (res.statusCode < 400) noteWrite(method, pathname);
    });
  }

  // 2.4.8 W9: WhatsApp durum bildirimi (kapıcının cihazsız geçirdiği /wa/kanca/ yolu; lib/whatsapp/hook.mjs). İşaretin cihaz bölümü "wa1" (kapıcı Meta imzasını
  // DestekOfis uygulama sırrıyla doğruladı) ya da "wa0" (imzasız). Kapıcı açıkken işaretsiz / yanlış işaretli istek (tüneli atlatan) reddedilir; kapıcı adresi
  // tanımlı değilse (tünel de yok, uzak dinleyici yalnız 127.0.0.1) istek imzasız sayılır. Başlık her durumda silinir.
  function kancaIsareti(req) {
    const header = req.headers["x-do-kapi"];
    delete req.headers["x-do-kapi"];
    if (!enabled) return { ok: true, signed: false };
    if (!ofis) return { ok: false };
    const checked = isaretDogrula(header, { yontem: req.method === "HEAD" ? "GET" : req.method, yolSorgu: String(req.url || "/"), sir: ofis.sir, simdi: kapiSaati() });
    if (!checked.ok || (checked.cihaz !== "wa0" && checked.cihaz !== "wa1")) return { ok: false };
    return { ok: true, signed: checked.cihaz === "wa1" };
  }

  return {
    enabled: () => enabled,
    izle,
    kancaIsareti,
    hazirla,
    ofis: async () => {
      await hazirla();
      return { id: ofis.id, acik: ofis.acik, publicUrl: mobileRemote.publicUrl() };
    },
    noteWrite,
    lisansDegisti,
    uploadNow: (neden = "elle") => (enabled ? sirala(neden) : Promise.resolve({ ok: false, code: "kapi-kapali", error: "Kapıcı adresi tanımlı değil." })),
    kayitGonder: secenek => (enabled ? kayitGonder(secenek) : Promise.resolve({ ok: false, code: "kapi-kapali" })),
    // 2.4.8 W7: "WhatsApp'ı Bağla" oturumu (lib/whatsapp/embedded.mjs) — ofisin imzalı kanalı. Kayıt önce yenilenir (kapıcı ofisi tanısın, lisans taze olsun).
    waOturumAc: async (anahtar, ek = {}) => {
      if (!enabled) return { ok: false, code: "kapi-kapali", error: "Kapıcı adresi tanımlı değil." };
      await hazirla();
      // Elle işlem: artan hata beklemesine takılmaz (kapıcı az önce düzeldiyse kullanıcı eski hatayı görmesin); kapi-lisans penceresi aynen (o yanıt kabul edilir).
      const kayit = await kayitGonder({ hataBeklemesiz: true });
      if (!kayit.ok && kayit.code !== "kapi-lisans") return kayit;
      return { ...(await istemci.waOturum(ofis, anahtar, ek)), ofis: ofis.id };
    },
    waOturumAl: async oturum => {
      if (!enabled) return { ok: false, code: "kapi-kapali", error: "Kapıcı adresi tanımlı değil." };
      await hazirla();
      return { ...(await istemci.waAl(ofis, oturum)), ofis: ofis.id };
    },
    // 2.5.8: WhatsApp belirtecini yenile (lib/whatsapp/embedded.mjs exchangeToken). Günde bir denenir → artan hata beklemesine takılmaz (waOturumAc ile aynı).
    waYenile: async (anahtar, belirtec) => {
      if (!enabled) return { ok: false, code: "kapi-kapali", error: "Kapıcı adresi tanımlı değil." };
      await hazirla();
      const kayit = await kayitGonder({ hataBeklemesiz: true });
      if (!kayit.ok && kayit.code !== "kapi-lisans") return kayit;
      return { ...(await istemci.waYenile(ofis, anahtar, belirtec)), ofis: ofis.id };
    },
    idle: () => kuyruk,
    tick: turAt,
    veriZamani,
    // Kapıcının saati (bu bilgisayarın saati + ölçülen fark); tünel başvurusu (lib/tunnel/attach.mjs) imza zamanını bununla verir (B2b).
    kapiSaati,
    // saat: kapıcıyla ölçülen saat farkı (B2b; ölçülmediyse null). Yönetim → Mobil Cihazlar ≥ 2 dk'da uyarır.
    status: () => ({
      enabled,
      ofis: ofis?.id || "",
      publicUrl: mobileRemote.publicUrl(),
      son: durum.son,
      bekleyen: durum.kirliIlk !== null,
      saat: saat.olcumMs === null ? null : { farkMs: saat.farkMs, olcum: new Date(saat.olcumMs).toISOString() },
    }),
    start: baslat,
    // Kapanışta: bekleyen veri değişikliği varsa son hâl yüklenir (en çok kapanisMs beklenir). O yükleme sürerken öbür bilgisayardan kayıt girildiyse aynı süre içinde bir kez daha
    // yüklenir (2.5.8, S-258-67 5. satır).
    async flush() {
      // İş R1 (sertleştirme): tur zamanlayıcısı her durumda silinir (kapanmış örnekte tur çalışmaz).
      clearInterval(tur);
      tur = null;
      if (!etkin()) return;
      let sureVar = true;
      const sure = new Promise(resolve => setTimeout(() => resolve((sureVar = false)), OZET_KURALLARI.kapanisMs).unref?.());
      const bekliyor = () => sureVar && durum.kirliIlk !== null && cihazlar().some(d => d.encKey);
      const sonHali = async () => bekliyor() && (await sirala("kapanis")).ok && bekliyor() && sirala("kapanis");
      await Promise.race([sonHali(), sure]);
      await Promise.race([kuyruk, new Promise(resolve => setTimeout(resolve, OZET_KURALLARI.kapanisMs).unref?.())]);
      // Yüklenemedi (internet yok, süre yetmedi): işaret yalnız bellekte kalsaydı telefon, ofiste yeni kayıt girilene dek eski özeti gösterirdi.
      if (durum.kirliIlk !== null && canWrite() && cihazlar().some(d => d.encKey)) store.setSetting(BEKLEYEN_AYARI, String(durum.kirliIlk));
      kapali = true;
    },
  };
}

// app.mjs'teki tek bağlantı: yapılandırmadan kurulum (kapıcı adresi yoksa hiçbir dış istek yok).
export const mobileSyncFromConfig = ({ config, ...rest }) =>
  createMobileSync({ ...rest, clock: config.remoteNow, kapi: { url: config.mobileKapiUrl, officeUrl: config.mobileOfficeUrl }, fetchImpl: config.mobileKapiFetch || config.fetchImpl, otomatik: config.mobileSyncAuto });
