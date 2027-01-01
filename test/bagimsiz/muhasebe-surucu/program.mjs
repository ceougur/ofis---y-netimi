#!/usr/bin/env node
// 2.5.0 MUHASEBE SÜRÜCÜSÜ — program tarafı (TEK senaryo). Kâhinin senaryosunu (test/bagimsiz/muhasebe/senaryolar/<ad>.json, dil "muhasebe-kahin/1")
// GERÇEK programın HTTP API'sine uygular ve programın KENDİ uçlarından okur; beklenen değer HESAPLAMAZ (ders 5). Karşılaştırma ayrı (karsilastir.py).
//
//   node test/bagimsiz/muhasebe-surucu/program.mjs --senaryo <senaryo.json> --cikti <program.json> --veri <boş veri klasörü> [--program <kök>] [--adim 0|1]
//
//   --program <kök>: sınanan programın kökü (varsayılan bu depo; eski sürüm için `git archive v2.4.9 | tar -x` ile AYRI kopya — ders 23).
//   --adim 1 (varsayılan): her olaydan sonra Ana Defter mizanı + Alt Hesap Mizanı + cari bakiyeleri okunur (olay başına fark; karşılaştırıcı olayı bulur).
//
// Ortam: süreç saat dilimi çağıranın TZ'si (kos.mjs iki dilimde koşar: UTC ve Europe/Istanbul). Lisans servisi yerel ölü adres (ders 30).
// Sahte saat (config.now, SABİT): her olaydan önce olayın gününe (yerel öğlen; ders 13, 22); rapor olaylarında raporun gününe.
// Eşleme kuralı: senaryonun her olayı ekrandaki işlemin ucuna gider (istemci dosyaları client/assets/hof-*.js ile aynı gövde). Uç yoksa ya da olay 2.5.0'da
// yazılacak bir özelliğe aitse istek GÖNDERİLMEZ, olay "api_yok" / "uygulanmadi" diye nedeniyle yazılır (karşılaştırıcı bunları U sınıfına koyar).
// Reddedilen istek başarı sayılmaz (ders 3): durum + kod + ileti program.json'a yazılır.
process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";

import { randomUUID } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { monitorEventLoopDelay, performance } from "node:perf_hooks";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..", "..", "..");
const argv = process.argv.slice(2);
const opt = (name, def = null) => (argv.includes(name) ? argv[argv.indexOf(name) + 1] : def);
const SENARYO = path.resolve(opt("--senaryo"));
const CIKTI = path.resolve(opt("--cikti"));
const VERI = path.resolve(opt("--veri"));
const PROGRAM = path.resolve(opt("--program", ROOT));
const ADIM = opt("--adim", "1") !== "0";
const imp = rel => import(pathToFileURL(path.join(PROGRAM, rel)).href);
const { startTestServer, ADMIN_PASSWORD } = await imp("test/helpers.mjs");
const invoiceMath = await imp("server/lib/invoice-math.mjs").catch(() => ({}));

const s = JSON.parse(readFileSync(SENARYO, "utf8"));
mkdirSync(VERI, { recursive: true });
mkdirSync(path.dirname(CIKTI), { recursive: true });

// ---------------------------------------------------------------- biçim
const tl = kurus => {
  const n = Math.round(Number(kurus));
  const neg = n < 0;
  const a = Math.abs(n);
  return `${neg ? "-" : ""}${Math.trunc(a / 100)},${String(a % 100).padStart(2, "0")}`;
};
const kurus = v => Math.round((Number(v) || 0) * 100);
const ilkTarih = s.olaylar.map(o => o.tarih).filter(Boolean).sort()[0] || "2026-01-01";
const oncekiGun = iso => new Date(Date.parse(`${iso}T00:00:00Z`) - 86400000).toISOString().slice(0, 10);
const ertesiGun = iso => new Date(Date.parse(`${iso}T00:00:00Z`) + 86400000).toISOString().slice(0, 10);
const ertesiAy = ay => new Date(Date.UTC(Number(ay.slice(0, 4)), Number(ay.slice(5, 7)), 1)).toISOString().slice(0, 10);
const gunAdi = iso => `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}`;
// SÜRÜCÜ BAKIMI 7: bir anın İstanbul (UTC+3, yaz saati yok) duvar saati, saat dilimi eki OLMADAN ("YYYY-AA-GGTSS:DD:ss") — sahte saat onu SÜRECİN yerel saati diye okur (lib/clock.mjs toMs).
const istanbulDuvar = an => new Date(Date.parse(an) + 3 * 3600000).toISOString().slice(0, 19);

// ---------------------------------------------------------------- sunucu
const loop = monitorEventLoopDelay({ resolution: 5 });
// Ç5-K SÜRÜCÜ EŞLEMESİ (kâhin bakımı 4 "Sürücü için" S20, ders 17): `yedekten: true` olay = kayıt geri yüklenen yedekte / eski sürüm verisinde vardı. Sürücü
// senaryonun son `yedekten` olayına KADARKİ bütün olayları ESKİ SÜRÜMÜN GERÇEK koduyla (varsayılan v2.4.9; test/guvenilirlik/surumler.mjs — etiketin ayrı kopyası,
// ders 23) aynı veri klasörüne yazar, eski programı kapatır ve sınanan programı AYNI klasörle açar (eski sürüm verisinin göçü). Bu olayların kaydında
// `surum` yazılır; eski sürüm 2.5.0'ın reddedeceği bir olayı kabul ederse karşılaştırıcı farkı gösterir (sürücünün kurulum sınırı, ders 6).
// SÜRÜCÜ BAKIMI 3: kâhinin `donem_kilitle {kural: "2.4.9"}` olayı "göçte 2.4.9 kuralıyla DONMUŞ kilit" (README senaryo dili "2.4.9 göç senaryosu"; S174'ün örneği "veri v2.4.9'un
// gerçek koduyla … kilit 05.10.2026 → güncellemeden sonra"): kilit ESKİ sürümde konur, sınanan program o veriyi göçle açar (göç 47: kilitli dönem 2.4.9 kopyasıyla donar).
// Bu yüzden eski sürümde koşulan olaylar son `yedekten` olayına VE son 2.4.9 kurallı kilide KADAR (hangisi sonraysa). Önceki sürücü kilidi sınanan programda koyuyordu —
// kilitli dönem güncel kuralla donuyor, Kural Farkı hiç doğmuyordu (s30 / s49 / s93 / s111).
// SÜRÜCÜ BAKIMI 8: kâhin dilinde `yedekten: true` yalnız KAYNAK olayının alanı (README satır 85 "(her kaynak olayı)", S20 / Y15). s169'un `donem_kilidi_ac {yedekten}`
// alanı dilde tanımsız; sınırı oraya çekmek, kilitten sonraki Kural Farkı Düzeltme Fişi'ni (olay 4) v2.4.9'da koşturuyordu (404 "Endpoint bulunamadı"). Kilit olayındaki
// `yedekten` sınırı ÇEKMEZ; dildeki anlamı kâhin bakımına girdi olarak raporda.
const SON_YEDEK = s.olaylar.reduce((son, o, i) => ((o.yedekten && o.tur !== "donem_kilidi_ac") || (o.tur === "donem_kilitle" && o.kural === "2.4.9") ? i + 1 : son), 0);
const ESKI_SURUM = opt("--eski-surum", "v2.4.9");
// SÜRÜCÜ BAKIMI 14 (2.5.5 Z7 (7)): 'otomatik' hatırlatma OTOMATİK gönderimin kendi seçiminden okunur (batches/preview; eleme nedeni ve etiketler programın). O uç bağlantı ister: yalnız
// 'hatirlatma' raporu olan senaryoda yerel sahte Meta (test/whatsapp-sahte-graph.mjs; 127.0.0.1 — ders 30). Hiç ileti gönderilmez, yalnız önizleme.
const WA = { token: "SAHTE-surucu-belirtec-0123456789-abcdefABCDEF-xyz", phoneNumberId: "106540352242922", wabaId: "102290129340398", bagli: false };
const graph = s.olaylar.some(o => o.rapor === "hatirlatma") ? await (await import(pathToFileURL(path.join(ROOT, "test", "whatsapp-sahte-graph.mjs")).href)).startFakeGraph(WA) : null;
graph?.state.templates.push({ name: "destekofis_odeme_hatirlatma", language: "tr", status: "APPROVED", category: "UTILITY", params: 5, id: "900000000000012" });
const sunucuAc = (gun = ilkTarih) => startTestServer({
  ...(graph ? { whatsappGraphUrl: graph.url, whatsappTimeoutMs: 5000, whatsappGapMs: 0 } : {}),
  dataDir: path.join(VERI, "data"),
  backupDir: path.join(VERI, "backups"),
  now: { time: gun, fixed: true },
  env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" },
  startLicenseTimers: false,
  esmmEnabled: true,
});
let server;
let client;
if (SON_YEDEK) {
  const { bootVersion } = await import(pathToFileURL(path.join(ROOT, "test", "guvenilirlik", "surumler.mjs")).href);
  const { createClient } = await imp("test/helpers.mjs");
  const eski = await bootVersion(ESKI_SURUM, { dataDir: path.join(VERI, "data"), backupDir: path.join(VERI, "backups"), now: { time: ilkTarih, fixed: true }, legacyCasePayments: true, legacyTableTransfer: true, esmmEnabled: true });
  server = { app: eski.app, clock: eski.app.config.now, eski: ESKI_SURUM };
  client = createClient(eski.base);
} else {
  server = await sunucuAc();
  client = server.client();
}
const gunluk = [];
const sureler = [];
const unwrap = r => (r.data && typeof r.data === "object" && "ok" in r.data ? (r.data.ok ? r.data.data : r.data) : r.data);
// SÜRÜCÜ BAKIMI 10 (b): arşiv dosyası raporu (kâhin `dosya: "arsiv"` / "arsiv:<i>") programın salt okunur arşiv örneğinden okunur (?hofArchive=<yıl>).
let arsivYili = "";
async function api(method, url, body, etiket = "") {
  if (arsivYili && method === "GET" && !url.includes("hofArchive=")) url += `${url.includes("?") ? "&" : "?"}hofArchive=${arsivYili}`;
  const t0 = performance.now();
  const r = method === "GET" ? await client.get(url) : method === "DELETE" ? await client.del(url) : await client[method.toLowerCase()](url, body);
  const ms = performance.now() - t0;
  const data = unwrap(r);
  sureler.push({ method, url: url.replace(/[?].*$/, "").replace(/\/(?:[a-z]+[-_])?[0-9a-f]{8}-[0-9a-f-]{20,}|\/[a-z]+_[A-Za-z0-9]{10,}/g, "/:id"), ms, etiket });
  const ok = r.status >= 200 && r.status < 300;
  gunluk.push({ method, url, status: r.status, ...(body !== undefined ? { body } : {}), ...(ok ? {} : { yanit: data }) });
  return { ok, status: r.status, data, kod: ok ? "" : data?.code || "", ileti: ok ? "" : String(data?.error || data?.message || "").slice(0, 400) };
}
const saat = gun => server.clock.set(gun);
// SÜRÜCÜ BAKIMI 3: kilitli dönemin donmuş defteri arka planda yazılır (göçte 2.4.9 koşusu; kilitten sonra dondurma). Kullanıcı Dönem Kilidi kartında "dondurma bitti"yi bekler
// (Kural Farkı penceresi dondurma sürerken pasif — rule-diff-freezing). Sürücü kilitten ve göçten sonra dondurma bitene kadar bekler (en çok 120 sn; süre kayda yazılır).
async function donmaBekle(etiket) {
  const t0 = performance.now();
  for (let i = 0; i < 600; i += 1) {
    const r = await api("GET", "/api/workspace/ledger/lock", undefined, `donma:${etiket}`);
    if (!r.ok) return { hata: r.status };
    const f = r.data?.freeze || {};
    if (!r.data?.lockedUntil || (!f.pending && !f.active && (r.data.frozenThrough || "") === r.data.lockedUntil)) return { ms: Math.round(performance.now() - t0), frozenThrough: r.data?.frozenThrough || "" };
    await new Promise(res => setTimeout(res, 200));
  }
  return { zaman_asimi: true, ms: Math.round(performance.now() - t0) };
}

// ---------------------------------------------------------------- kimlikler
const hesapOlayi = {}; // SÜRÜCÜ BAKIMI 4: banka / kart açılış olayının kimliği → hesap (S190 silme)
const ids = { cari: {}, urun: {}, banka: {}, kart: {}, kredi: {}, pos: {}, olay: {}, evrak: {}, taksit: {}, supheli: {}, satirlar: {}, satir: {}, fis: [] };
const istekKimligi = () => randomUUID().replace(/-/g, "");
const altHesap = {}; // program alt hesap kodu → kâhin anahtarı (102.B1, 108.POS1, 309.KK1, 300.KR1)
const CARI_TUR = { musteri: "customer", tedarikci: "supplier", diger: "other" };
const olaylar = [];
// SÜRÜCÜ BAKIMI 10e: Finansman Gideri türü (780) 2.5.5'te geldi (S-MMI-4 = A); tür programın kendi listesinden okunur — tanımayan sürümde eskisi gibi türsüz gönderilir ve karşılaştırıcı 770 bekler.
const FINANSMAN_VAR = Boolean((await import(pathToFileURL(path.join(PROGRAM, "server", "lib", "invoice-math.mjs")).href)).EXPENSES?.finance);
const program = { finansman: FINANSMAN_VAR, senaryo: s.ad, tz: process.env.TZ || "", program: PROGRAM === ROOT ? "bu-depo" : PROGRAM, ilk_tarih: ilkTarih, olaylar, raporlar: {}, kurulum: [], alt_hesap: altHesap, cari_kimlik: {}, cari_no: {}, adim: ADIM };

async function kur(ad, method, url, body) {
  const r = await api(method, url, body, `kurulum:${ad}`);
  program.kurulum.push({ ad, status: r.status, ...(r.ok ? {} : { kod: r.kod, ileti: r.ileti }) });
  return r;
}

// Bütün olayların ilk tarihi (yoksa senaryonun ilk günü): tanımı açılış olayıyla gelmeyen banka / kart / kredi bu günle 0 açılışlı açılır.
const acilisGunu = (tur, alan, anahtar) => s.olaylar.find(o => o.tur === tur && o[alan] === anahtar);

// SÜRÜCÜ BAKIMI 10 (s209k): tanım Dönem Kilidi'nden sonra gerekiyorsa açılış günü kilidin ertesi günüdür (kullanıcı kilitli güne hesap açamaz: 409 period-locked). Önceki sürücü hesabı
// ilk olay gününe açmayı deniyor, ret alıyor, tahsilat hesapsız bankaya (102.00) düşüyordu.
// SÜRÜCÜ BAKIMI 10h (gp13v): devirden SONRA ilk kez kullanılan hesap da öyle: devredilmiş yıla hesap açılmaz, açılış günü yeni yılın ilk günüdür.
const tanimGunu = () => {
  const kapali = [program.kilit, program.yeni_yil?.at(-1)?.K].filter(Boolean).sort().at(-1);
  return kapali && ilkTarih <= kapali ? ertesiGun(kapali) : ilkTarih;
};
async function bankaAc(b, acilis = null) {
  if (ids.banka[b]) return ids.banka[b];
  const tutar = acilis ? acilis.tutar : 0;
  const tarih = acilis ? acilis.tarih : tanimGunu();
  const body = { bankName: "Ziraat Bankası", name: s.bankalar?.[b]?.ad || b, kind: "demand", currency: "TRY", ...(tutar < 0 ? { creditLimit: tl(-tutar * 3) } : {}), opening: { date: tarih, amount: tl(tutar), confirmed: true } };
  const r = await kur(`banka:${b}`, "POST", "/api/workspace/bank/accounts", body);
  const id = r.data?.id || r.data?.account?.id;
  if (!id) return null;
  ids.banka[b] = id;
  await kur(`banka-ayar:${b}`, "PUT", `/api/workspace/bank/accounts/${id}`, { usePos: true, useCheque: true, useNote: true, negativePolicy: "off" });
  return id;
}
async function kartAc(k, acilis = null) {
  if (ids.kart[k]) return ids.kart[k];
  const tarih = acilis ? acilis.tarih : tanimGunu();
  const body = { bankName: "Garanti BBVA", name: s.kartlar?.[k]?.ad || k, kind: "card", currency: "TRY", creditLimit: tl(100000000), opening: { date: tarih, amount: tl(acilis ? acilis.tutar : 0), confirmed: true } };
  const r = await kur(`kart:${k}`, "POST", "/api/workspace/bank/accounts", body);
  const id = r.data?.id || r.data?.account?.id;
  if (id) {
    ids.kart[k] = id;
    await kur(`kart-ayar:${k}`, "PUT", `/api/workspace/bank/accounts/${id}`, { negativePolicy: "off" });
  }
  return id || null;
}
async function krediAc(k, acilis = null) {
  if (ids.kredi[k]) return ids.kredi[k];
  const tarih = acilis ? acilis.tarih : tanimGunu();
  const body = { bankName: "Ziraat Bankası", name: s.krediler?.[k]?.ad || k, kind: "loan", currency: "TRY", creditLimit: tl(100000000), opening: { date: tarih, amount: tl(acilis ? acilis.tutar : 0), confirmed: true } };
  const r = await kur(`kredi:${k}`, "POST", "/api/workspace/bank/accounts", body);
  const id = r.data?.id || r.data?.account?.id;
  if (id) ids.kredi[k] = id;
  return id || null;
}
// POS: valör kuralı Takvim Günü; oran ve valör günü satış başına (oran ızgarası validFrom = satış günü) — kâhinin komisyonu ve valörü satış başına verilir.
// SÜRÜCÜ BAKIMI 10 (s195a / s195b): programda bir POS'un aynı günkü oranı ve valör günü tektir (pos-rate-exists). Kâhinin aynı POS'ta aynı güne verdiği ikinci oran / valör İKİNCİ bir POS
// tanımıyla kurulur ("POS1#2", aynı banka); iki tanımın 108 alt hesabı kâhinin tek anahtarında (108.POS1) toplanır.
const posDurum = {};
const posAdi = p => p.split("#")[0];
async function posAc(p) {
  if (ids.pos[p]) return ids.pos[p];
  const tanim = s.poslar?.[posAdi(p)];
  const b = tanim?.banka || "B1";
  const bankaId = await bankaAc(b, acilisOlayi("banka_acilis", "banka", b));
  const body = { name: `${tanim?.ad || posAdi(p)}${p.includes("#") ? ` ${p.split("#")[1]}` : ""}`, bankAccountId: bankaId, providerKind: "bank", tax: "bsmv_incl", valorRule: "calendar", valorDays: 1, installmentPayout: "monthly", refundCommission: "none", provisionDays: 0, validFrom: oncekiGun(ilkTarih), rates: [{ installments: 1, rate: "2", valorDays: 1 }] };
  const r = await kur(`pos:${p}`, "POST", "/api/workspace/bank/pos", body);
  const id = r.data?.id || r.data?.pos?.id;
  if (id) {
    ids.pos[p] = id;
    posDurum[p] = { ppm: 20000, valor: 1, gun: oncekiGun(ilkTarih) };
  }
  return id || null;
}
function acilisOlayi(tur, alan, anahtar) {
  return acilisGunu(tur, alan, anahtar) || null;
}

// Cari telefonu (sürücünün; kâhinde yok): aynı adlı iki cariyi Excel'den taksit yüklemede ayırmak için (program ad + telefonla eşler).
const telefon = c => `0532${String(1000000 + [...String(c)].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) % 9000000, 7)).slice(-7)}`;
// SÜRÜCÜ BAKIMI 3: cari açılışı programda YALNIZ cari açılırken girilir (routes/accounts.mjs POST openingBalance — açık cariye açılış yolu yok). Senaryoda carinin açılış
// olayı varken cari daha önce başka bir olayda (ör. açılış evrakının keşidecisi) gerekiyorsa ve açılışın günü o olayın günü ya da öncesiyse kullanıcının yolu cariyi
// AÇILIŞIYLA açmaktır: açılış olayı o olayda tüketilir (kayıtta "onceden", karşılaştırıcı kâhinde de o adımda uygular). Kâhinin açıklaması programın açılış satırı
// açıklamasından ("Açılış bakiyesi") farklıysa satırın açıklaması düzeltilir (kullanıcı Açılış Bakiyesi satırını Düzenle'den yeniden adlandırır — 2.4.6 madde 12: açılış
// is_opening'den tanınır; 2.4.9 defteri açıklamadan tanır, kâhin bakımı 1 "2.4.9: açılış AÇIKLAMADAN"). Önceki sürücü bu cariyi açılışsız açıp açılışı Borç Yaz'la
// giriyordu (s30 C1).
const oncedenAcilis = {}; // cari_acilis olay no → cariyi açan olay no
const excelCari = {}; // SÜRÜCÜ BAKIMI 5: Excel kartı (kâhin kimliği) → programın kartı bağladığı cari (kâhin anahtarı)
async function cariAc(c, acilis = null) {
  if (ids.cari[c]) return ids.cari[c];
  if (!acilis && program.olayNo) {
    const i = s.olaylar.findIndex((x, j) => x.tur === "cari_acilis" && x.cari === c && j + 1 > program.olayNo && x.tarih <= (program.olayTarihi || "9999-12-31"));
    if (i >= 0) {
      acilis = s.olaylar[i];
      oncedenAcilis[i + 1] = program.olayNo;
    }
  }
  const tanim = s.cariler?.[c] || { ad: c, tur: "musteri" };
  const body = { name: tanim.ad, type: CARI_TUR[tanim.tur] || "customer", phone: telefon(c), registeredOn: acilis ? acilis.tarih : ilkTarih, similarOk: true, force: true };
  if (acilis) Object.assign(body, { openingBalance: tl(acilis.tutar), openingSide: acilis.yon === "alacak" ? "credit" : "debt" });
  const r = await kur(`cari:${c}`, "POST", "/api/workspace/accounts", body);
  const id = r.data?.id || r.data?.account?.id;
  if (id) {
    ids.cari[c] = id;
    program.cari_kimlik[id] = c;
    const no = r.data?.refNo || r.data?.account?.refNo;
    if (no) program.cari_no[String(no)] = c;
    if (acilis) {
      const eid = r.data?.openingEntryId || r.data?.account?.openingEntryId || (await api("GET", `/api/workspace/accounts/${id}`, undefined, "kurulum:acilis-satiri")).data?.openingEntryId || "";
      if (eid && acilis.id) ids.olay[acilis.id] = eid;
      if (eid && acilis.aciklama && acilis.aciklama !== "Açılış bakiyesi") {
        await kur(`cari-acilis-aciklama:${c}`, "PUT", `/api/workspace/accounts/${id}/entries/${eid}`, { kind: acilis.yon === "alacak" ? "credit" : "debt", amount: tl(acilis.tutar), date: acilis.tarih, note: acilis.aciklama, ...benzer });
      }
    }
  }
  return id || null;
}
async function urunAc(u, acilis = null) {
  if (ids.urun[u]) return ids.urun[u];
  const tanim = s.urunler?.[u] || { ad: u, birim: "Adet" };
  const body = { name: tanim.ad, unit: tanim.birim || "Adet", kind: "product", code: `K-${u}`, unitPrice: tl(acilis ? 0 : tanim.alis_fiyati || 0), vatRate: String(tanim.kdv_orani ?? 20) };
  if (acilis) Object.assign(body, { openingQty: String(acilis.miktar), openingDate: acilis.tarih, unitPrice: acilis.birimFiyat });
  const r = await kur(`urun:${u}`, "POST", "/api/workspace/stock", body);
  const id = r.data?.id || r.data?.item?.id;
  if (id) ids.urun[u] = id;
  return id || null;
}

// ---------------------------------------------------------------- yardımcılar (olay → gövde)
const KDV_ORANLARI = [0, 1, 10, 20];
function kdvOrani(M, K) {
  if (!M) return { oran: 0 };
  for (const r of KDV_ORANLARI) if (Math.round((M * r) / 100) === K) return { oran: r };
  return { oran: null, neden: `KDV ${K} / matrah ${M}: standart oran (0, 1, 10, 20) tutmuyor` };
}
/** Matrahı iki standart orana böler (%20 + %10; olmazsa %20 + %1, %10 + %1, %x + %0): kuruşu tutan ilk bölünme. */
function ikiOran(M, K) {
  for (const [a, b] of [[20, 10], [20, 1], [10, 1], [20, 0], [10, 0], [1, 0]]) {
    const M1 = (K * 100 - M * b) / (a - b);
    if (Number.isInteger(M1) && M1 > 0 && M1 < M && Math.round((M1 * a) / 100) + Math.round(((M - M1) * b) / 100) === K) return [{ oran: a, M: M1 }, { oran: b, M: M - M1 }];
  }
  return null;
}
// Tevkifat: oran pay/10 (kâhinin T'si K × pay / 10'un kuruşa yuvarlanmışı olmalı); kod mal / hizmete göre (GİB listesi, invoice-math WITHHOLDING).
function tevkifatKodu(K, T, mal) {
  if (!T) return { kod: "" };
  const W = invoiceMath.WITHHOLDING || {};
  for (let pay = 1; pay <= 10; pay += 1) {
    if (Math.round((K * pay) / 10) !== T) continue;
    const adaylar = Object.entries(W).filter(([, w]) => w.num === pay && w.den === 10).map(([k]) => k);
    const tercih = pay === 5 ? "616" : pay === 2 ? (mal ? "626" : "624") : adaylar[0];
    if (tercih && W[tercih]) return { kod: tercih };
    if (adaylar[0]) return { kod: adaylar[0] };
  }
  // Kâhinin T'si K × pay / 10'a kuruşta uymuyorsa (ör. üretici aşağı yuvarlamış) en yakın pay gönderilir; T'yi program hesaplar, fark karşılaştırmada görünür.
  const pay = Math.max(1, Math.min(10, Math.round((T / K) * 10)));
  const W2 = invoiceMath.WITHHOLDING || {};
  const kod = pay === 5 ? "616" : pay === 2 ? (mal ? "626" : "624") : Object.entries(W2).find(([, w]) => w.num === pay && w.den === 10)?.[0];
  return kod ? { kod, yuvarlama: `tevkifat ${T} ≠ yuvarlama(${K} × ${pay}/10) = ${Math.round((K * pay) / 10)}` } : { kod: null, neden: `tevkifat ${T} / KDV ${K}: x/10 oranı yok` };
}
// Tutarı miktara tam bölünmüyorsa iki satır: (miktar − 1) × taban + 1 × kalan (kuruş tamsayısı; programın birim fiyatı en çok 4 ondalık).
function bol(tutar, miktar) {
  const q = Number(miktar);
  if (Number.isInteger(q) && q > 0 && tutar % q === 0) return [{ qty: q, fiyat: tutar / q }];
  if (Number.isInteger(q) && q > 1) {
    const taban = Math.floor(tutar / q);
    return [{ qty: q - 1, fiyat: taban }, { qty: 1, fiyat: tutar - taban * (q - 1) }];
  }
  return [{ qty: q, fiyat: tutar / q }];
}
const fiyat = k => (Number.isInteger(k) ? tl(k) : String(Math.round(k * 100) / 10000).replace(".", ","));
// SÜRÜCÜ BAKIMI 10 (s207, KB2-4 = A "matrah önce yuvarlanır, KDV = toplam − matrah"): programda KDV dahil tutarı bölen yol "Fiyatlar KDV Dahil" belgesidir; iade asıl faturanın ayarını alır
// (test/p2b-kalemsiz-iade-bolme-253). Kalemsiz iadesinin KDV'si matrahtan değil toplamdan geliyorsa (833,33 + 166,66; matrahtan 166,67 olurdu) asıl satış faturası KDV dahil girilir.
const toplamdanKdv = (M, K, oran) => oran > 0 && Math.round((M * oran) / 100) !== K && Math.round(((M + K) * 100) / (100 + oran)) === M;
const kdvDahilFatura = (o, oran) => o.tur === "satis_faturasi" && !(o.kalemler || []).length && !o.T && s.olaylar.some(x => x.tur === "satis_iade_faturasi" && x.asil_fatura === o.id && !(x.kalemler || []).length && toplamdanKdv(x.M, x.K || 0, oran));

// Fatura gövdesi (satış / alış / iade / SMM). Dönüş { body } ya da { eslenemez }.
function faturaGovdesi(o, kind) {
  const M = o.M ?? o.brut;
  const K = o.K || 0;
  const T = o.T || 0;
  const S = o.S || 0;
  const k = kdvOrani(M, K);
  // SÜRÜCÜ BAKIMI 9: tek oran tutmuyorsa kalemsiz, tevkifatsız belge İKİ satırla girilir (s216 F4: 1.000 × %20 + 500 × %10; s226 F2: 4.000 × %20 + 1.000 × %10). Bölünme tekse yazılır.
  const iki = k.oran === null && !T && !S && !(o.kalemler || []).length ? ikiOran(M, K) : null;
  if (k.oran === null && !iki) return { eslenemez: k.neden };
  const kalemler = o.kalemler || [];
  const mal = kalemler.some(x => x.urun);
  const tev = tevkifatKodu(K, T, mal);
  if (tev.kod === null) return { eslenemez: tev.neden };
  if (tev.yuvarlama) faturaGovdesi.uyari = tev.yuvarlama;
  const ortak = { vatRate: k.oran, discountRate: 0, ...(tev.kod ? { withholdingCode: tev.kod } : {}), ...(k.oran === 0 ? { exemptionCode: o.ihracat ? "301" : "351" } : {}) };
  const lines = [];
  const dahil = !iki && kdvDahilFatura(o, k.oran);
  if (kalemler.length && mal) {
    const toplamMiktar = kalemler.reduce((a, x) => a + Number(x.miktar), 0);
    let kalan = M;
    kalemler.forEach((x, i) => {
      const tutar = x.M ?? (i === kalemler.length - 1 ? kalan : Math.round((M * Number(x.miktar)) / toplamMiktar));
      kalan -= tutar;
      // Sürücü bakımı 2: tutar miktara tam bölünmüyorsa ÖNCE tek satır, 4 ondalıklı birim fiyat (ekranın birim fiyat alanı 4 ondalık) — miktar × fiyat
      // kuruşa yuvarlanınca tutarı veriyorsa. Önceki iki satırlı bölme (bol) KDV / tevkifatı satır başına yuvarlatıyordu (rastgele F131: tevkifat 11.741,
      // kâhin belge toplamından 11.740 — kitap G-1 "fatura satır matematiği bu kitabın konusu değildir") ve kalemsiz kısmi iadeyi 3 ondalıklı miktarla
      // kuruşu tutmaz kılıyordu (I125 1 kuruş). Tutmazsa eski bölme.
      const q = Number(x.miktar);
      const f4 = Math.round((tutar / q) * 100) / 10000;
      const tek = Number.isFinite(f4) && q > 0 && Math.round(q * f4 * 100) === tutar && !(Number.isInteger(q) && tutar % q === 0);
      if (tek) lines.push({ itemId: ids.urun[x.urun], goods: true, name: s.urunler?.[x.urun]?.ad || x.urun, qty: q, unitPrice: String(f4).replace(".", ","), ...ortak });
      else for (const parca of bol(tutar, x.miktar)) lines.push({ itemId: ids.urun[x.urun], goods: true, name: s.urunler?.[x.urun]?.ad || x.urun, qty: parca.qty, unitPrice: fiyat(parca.fiyat), ...ortak });
    });
  } else {
    const gider = { genel: "other", satis: "marketing", finansman: FINANSMAN_VAR ? "finance" : "", demirbas: "asset", diger: "other" }[o.gider_turu || "genel"];
    // Kalemsiz belge (hizmet / gider): miktar = kuruş sayısı, birim fiyat 0,01 TL — satır toplamı aynı (M), KDV aynı satırdan. Sürücü bakımı 2: kâhinin
    // kalemsiz KISMİ iadesi (ör. s57 I1 30,00 / F1 90,00) asıl satırdan miktarla seçilir (iade birim fiyatı asıl satırınki, miktar en çok 3 ondalık —
    // routes/invoices.mjs return lines); önceki 1 × M satırında 0,333 × 90,00 = 29,97 (3 kuruş eşleme farkı) çıkıyordu, şimdi tam sayı miktar.
    for (const x of iki || [{ oran: k.oran, M }]) {
      const satir = iki ? { ...ortak, vatRate: x.oran, ...(x.oran === 0 ? { exemptionCode: "351" } : {}) } : ortak;
      lines.push({ name: kind === "sale" || kind === "smm" ? "Hizmet" : "Gider", qty: x.M + (dahil ? K : 0), unitPrice: "0,01", ...satir, ...(kind === "purchase" && gider ? { expenseCode: gider } : {}) });
    }
  }
  const stopaj = S ? Math.round((S * 10000) / M) / 100 : 0;
  if (S && Math.round((M * stopaj) / 100) !== S) return { eslenemez: `stopaj ${S} / matrah ${M}: oran tutmuyor` };
  const body = {
    kind, accountId: ids.cari[o.cari], issueDate: o.tarih, lines,
    ...(kind === "purchase" ? { number: `${o.id || "A"}-${o.tarih}` } : {}),
    ...(kind === "purchase" && !mal ? { scenario: "expense_purchase" } : {}),
    ...(stopaj ? { stoppageRate: stopaj } : {}),
    ...(dahil ? { pricesIncludeVat: true } : {}),
    force: true,
  };
  return { body };
}

// Faturanın peşin ödemesi (F-12, kâhinde ayrı "tahsilat {fatura, fatura_odemesi: true}" olayı): fatura formunun peşin satırına alınır.
function pesinler(fatura) {
  return s.olaylar.filter(x => (x.tur === "tahsilat" || x.tur === "odeme") && x.fatura === fatura.id && x.fatura_odemesi && x.tarih === fatura.tarih);
}
// SÜRÜCÜ BAKIMI 3 (S80 / S83 / S84): formdaki peşinlerin cari kartındaki satırları (source 'invoice', source_id = fatura; satır sırası formun peşin sırası) → kâhin kimlikleri.
async function pesinSatirlari(fatura) {
  const kart = await api("GET", `/api/workspace/accounts/${ids.cari[fatura.cari]}`, undefined, "pesin-satirlari");
  const satirlar = (kart.data?.entries || []).filter(e => e.source === "invoice" && e.sourceId === ids.olay[fatura.id] && (e.kind === "in" || e.kind === "out"));
  pesinler(fatura).filter(x => ["nakit", "havale"].includes(x.yol)).forEach((x, i) => {
    if (satirlar[i] && x.id) {
      ids.olay[x.id] = satirlar[i].id;
      ids.satir[x.id] = `account_entries:${satirlar[i].id}`;
    }
  });
}

const benzer = { similarOk: true, cashForce: true, force: true, exceedOk: true };
const sonuc = (o, r, ek = {}) => ({ durum: r.ok ? "yapildi" : "red", status: r.status, ...(r.ok ? {} : { kod: r.kod, ileti: r.ileti }), ...ek });
const apiYok = (neden, is = "") => ({ durum: "api_yok", neden, ...(is ? { is } : {}) });
// SÜRÜCÜ BAKIMI 10f: o olayda "Kapatılacak Fatura" listesinde bulunmayan (devredilmiş dosyada 31 Aralık'ta kapanmış) fatura; olay kaydına `fatura_listede_yok` yazılır.
let listedeYok = "";
const uygulanmadi = (is, neden) => ({ durum: "uygulanmadi", is, neden });

async function cariGiris(c, body) {
  const id = await cariAc(c);
  return api("POST", `/api/workspace/accounts/${id}/entries`, { ...body, ...benzer });
}
const YOL = { nakit: "cash", havale: "bank", pos: "card", kart: "card" };

async function posOraniAyarla(o, p = o.pos || "POS1") {
  const posId = await posAc(p);
  const d = posDurum[p];
  const valorGun = Math.round((Date.parse(o.valor || o.tarih) - Date.parse(o.tarih)) / 86400000);
  const kom = o.komisyon || 0;
  // Oran seçimi (yalnız biçim eşlemesi; komisyonu program hesaplar ve önizlemeyle okunur): kâhinin komisyonunu kuruşa yuvarlanmış veren yuvarlak oran
  // (‰ adımı), yoksa tam oran. Aynı gün için oran bir kez yazılır (program aynı tarihe ikinci oran kaydını reddeder: pos-rate-exists).
  const uygun = ppm => Math.floor((o.tutar * ppm) / 1e6 + 0.5) === kom;
  let ppm = [d.ppm, 20000, 25000, 30000, 15000, 10000, 0].find(uygun);
  if (ppm === undefined) {
    for (let x = 1000; x <= 50000 && ppm === undefined; x += 500) if (uygun(x)) ppm = x;
  }
  if (ppm === undefined) ppm = o.tutar ? Math.round((kom / o.tutar) * 1e6) : 0;
  if (ppm !== d.ppm || valorGun !== d.valor) {
    if (d.gun === o.tarih) return posOraniAyarla(o, `${posAdi(p)}#${Number(p.split("#")[1] || 1) + 1}`);
    const r = await api("POST", `/api/workspace/bank/pos/${posId}/rates`, { validFrom: o.tarih, rates: [{ installments: 1, rate: String(ppm / 10000).replace(".", ","), valorDays: valorGun }] }, "pos-oran");
    if (!r.ok) return { hata: r };
    Object.assign(d, { ppm, valor: valorGun, gun: o.tarih });
  }
  const pv = await api("GET", `/api/workspace/bank/pos/preview?pos=${posId}&amount=${encodeURIComponent(tl(o.tutar))}&installments=1&date=${o.tarih}`, undefined, "pos-onizleme");
  const komisyon = [pv.data?.commission, pv.data?.commissionMinor, pv.data?.fee, pv.data?.totals?.commission].find(x => x !== undefined);
  return { posId, onizleme: pv.data, ...(komisyon === undefined ? { uyari: `önizlemede komisyon alanı yok: ${JSON.stringify(pv.data).slice(0, 300)}` } : {}) };
}

async function evrakAl(o, yon) {
  const instrument = (o.yol || o.evrak_turu) === "senet" ? "note" : "cheque";
  const cariId = await cariAc(o.cari);
  const body = {
    direction: yon, instrument, amount: tl(o.tutar), accountId: cariId, issueDate: o.tarih, dueDate: o.vade || o.tarih, serialNo: o.evrak, bank: "Akbank", drawer: s.cariler?.[o.cari]?.ad || o.cari,
    ...(yon === "out" ? { bankAccountId: await bankaAc(o.banka || "B1", acilisOlayi("banka_acilis", "banka", o.banka || "B1")) } : {}),
    ...(o.fatura && ids.olay[o.fatura] ? { invoiceId: ids.olay[o.fatura] } : {}),
    ...(o.taksit_karti && ids.taksit[o.taksit_karti] ? { planId: ids.taksit[o.taksit_karti] } : {}),
    ...benzer,
  };
  const r = await api("POST", "/api/workspace/cheques", body);
  if (r.ok) ids.evrak[o.evrak] = r.data?.id || r.data?.cheque?.id;
  return r;
}
async function evrakIslem(o, action, ek = {}) {
  const cid = ids.evrak[o.evrak];
  if (!cid) return null;
  return api("POST", `/api/workspace/cheques/${cid}/actions`, { action, date: o.tarih, ...ek, ...benzer });
}
const bankaId = b => bankaAc(b, acilisOlayi("banka_acilis", "banka", b));
const kartId = k => kartAc(k, acilisOlayi("kart_acilis", "kart", k));
const krediId = k => krediAc(k, acilisOlayi("kredi_acilis", "kredi", k));
async function supheliKaydi(c) {
  const cid = ids.cari[c];
  const r = await api("GET", `/api/workspace/accounts/${cid}/doubtful`);
  const list = (r.data?.records || []).filter(x => x.status === "open");
  return list.length ? list[list.length - 1] : null;
}

// SÜRÜCÜ BAKIMI 8: iade belgesinin satırları (asıl faturanın satırlarından; kalemli ya da kalemsiz) TEK yerde — iade kaydı ve iade Düzenle (bakım 17 s175 / s177)
// aynı hesapla gönderir.
async function iadeSatirlari(v, asil) {
  // Programda iade belgesi asıl faturadan seçilir (kalem + miktar). Kâhinin iadesi kalemsizse asıl faturanın tek kalemi M oranında (miktar en çok 3 ondalık).
  const kart = asil ? await api("GET", `/api/workspace/invoices/${encodeURIComponent(asil)}`) : null;
  const hepsi = kart?.data?.lines || [];
  // SÜRÜCÜ BAKIMI 9: asıl faturada birden çok KDV oranı varsa kalemsiz iade, kendi oranını taşıyan satırlardan seçilir (s226 I2: %10'luk satır)
  const iadeOrani = !v.kalemler?.length && new Set(hepsi.map(x => Number(x.vatRate))).size > 1 ? kdvOrani(v.M, v.K || 0).oran : null;
  const satirlar = iadeOrani === null ? hepsi : hepsi.filter(x => Number(x.vatRate) === iadeOrani);
  let lines;
  if (v.kalemler?.length && satirlar.length) {
    lines = v.kalemler.map(x => {
      const sat = satirlar.find(l => l.itemId === ids.urun[x.urun]) || satirlar[0];
      return { originLineId: sat.id, qty: x.miktar };
    });
  } else if (satirlar.length >= 1) {
    // Kalemsiz iade: matrah M asıl satırların birim fiyatlarından açgözlü (önce tam adet, kalan son satırdan oranla; miktar en çok 3 ondalık).
    lines = [];
    // SÜRÜCÜ BAKIMI 10: asıl fatura "Fiyatlar KDV Dahil" ise satırın birim fiyatı KDV dahildir → iade edilecek tutar da KDV dahil.
    let kalan = v.M + (kart?.data?.pricesIncludeVat ? v.K || 0 : 0);
    // Birim fiyat kuruş cinsinden KESİRLİ (program 4 ondalıklı TL fiyatı saklar; tamsayıya yuvarlamak kısmi iadede kuruş kaydırıyordu).
    const birimOf = sat => Number(String(sat.unitPrice).replace(",", ".")) * 100;
    for (const sat of satirlar) {
      if (kalan <= 0) break;
      const birim = birimOf(sat);
      if (!birim) continue;
      const q = Math.min(Number(sat.qty), Math.floor(kalan / birim + 1e-9));
      if (q > 0) {
        lines.push({ originLineId: sat.id, qty: q });
        kalan -= Math.round(q * birim);
      }
    }
    if (kalan > 0) {
      const sat = satirlar.find(x => birimOf(x) && !lines.some(l => l.originLineId === x.id && l.qty >= Number(x.qty))) || satirlar[0];
      const q = Math.round((kalan / birimOf(sat)) * 1000) / 1000;
      const var0 = lines.find(l => l.originLineId === sat.id);
      if (var0) var0.qty = Math.round((var0.qty + q) * 1000) / 1000;
      else lines.push({ originLineId: sat.id, qty: q });
    }
  } else {
    return { hata: apiYok(`asıl fatura ${v.asil_fatura} programda yok ya da çok kalemli (${satirlar.length}); kalemsiz iade eşlenemedi`) };
  }
  return { lines, satirlar };
}

// T-14 kayıt tahsilatının tablo kaydı (bir kez): Excel → Tablo ile tek satırlı tablo yüklenir, kaydın anahtarı saklanır. Hata varsa sonuç nesnesi döner.
async function kayitAnahtari(o) {
  if (ids.kayit) return null;
  const matrix = [["Ad Soyad", "Telefon", "Toplam"], ["Kayıt Sahibi", "05329999999", "1.000"]];
  const st = await api("POST", "/api/workspace/dataset/stage", { kind: "excel", fileName: "kayit.xlsx", sheets: [{ name: "Kayıt", matrix }] });
  if (!st.ok) return sonuc(o, st, { not: "tablo yüklenemedi" });
  const cm = await api("POST", "/api/workspace/dataset/commit", { stageId: st.data?.stageId, mode: "replace" });
  if (!cm.ok) return sonuc(o, cm, { not: "tablo onaylanamadı" });
  const rows = await api("GET", `/api/trpc/sheets.getRows?input=${encodeURIComponent(JSON.stringify({ json: {} }))}`);
  const list = rows.data?.result?.data?.json?.rows || rows.data?.json?.rows || [];
  ids.kayit = list.find(x => x["Ad Soyad"] === "Kayıt Sahibi")?.__hofKey;
  if (!ids.kayit) return apiYok(`tablo kaydının anahtarı okunamadı (${JSON.stringify(rows.data).slice(0, 200)})`);
  return null;
}

// ---------------------------------------------------------------- olaylar
const tuketilen = new Set();
const evrakDurum = {}; // fatura formuna alınan peşin ödemeler (olay sıra no)
const kasaAcilis = { durum: null }; // girilmiş Kasa açılışı (duzenle → Kasa Açılış Bakiyesini Düzelt formu tutar + tarihle gider)
const faturaNo = {}; // kâhin fatura kimliği → programın belge numarası (Açık Faturalar raporu satırları)
const faturaKarti = {}; // kâhin kart kimliği → { fatura, planId }: faturanın KENDİ kartı fatura formunda (payment.rest "installments") açıldı
const mahsupKimligi = {}; // SÜRÜCÜ BAKIMI 7: kâhin mahsup kimliği → { fatura (programın faturası), offsetId }
// Faturanın kendi taksit kartı (kâhin taksit_karti {kaynak: "fatura", fatura, tarih = fatura günü}): ekranda fatura formunun "Kalanı Taksitlendir"i
// (routes/invoices.mjs paymentInput rest 'installments' → plans.createForAccount invoiceId). Önceki sürücü kartı ayrıca "Mevcut Borcu Taksitlendir"
// (coversBalance) olarak açıyordu; kart faturaya bağlı olmadığı için EK-2B 35 (faturayla kalkan kart, tahsilatlı kartta silme) sınanamıyordu.
function faturaKartOlayi(fatura) {
  const kart = s.olaylar.find(x => x.tur === "taksit_karti" && x.kaynak === "fatura" && x.fatura === fatura.id && x.cari === fatura.cari);
  // SÜRÜCÜ BAKIMI 9 (s237 / s237d; İ24-4 "faturanın KENDİ kartında pay aynen"): kartı daha sonra açılmış faturada kart da fatura formunda açılır — yalnız Değersiz'in KDV payı sınanan caride ve
  // arada carinin başka olayı yoksa (kartın günü paya, deftere ve bakiyeye girmez). Öbür senaryolarda eski eşleme (aynı gün) sürer.
  const sonraki = kart && kart.tarih > fatura.tarih && s.olaylar.some(x => x.tur === "degersiz_yaz" && x.kdv_payi && x.cari === fatura.cari) && !s.olaylar.slice(s.olaylar.indexOf(fatura) + 1, s.olaylar.indexOf(kart)).some(x => x.cari === fatura.cari);
  return kart && (kart.tarih === fatura.tarih || sonraki) ? kart : undefined;
}
// Ç5-K SÜRÜCÜ EŞLEMESİ (kâhin bakımı 5–7 "Sürücü için": S26 / S40 / S44 / S45): Kasa Giriş / Çıkış, cari tahsilat / ödeme ve taksit tahsilatının `duzenle`si
// ekrandaki düzeltme formunun ucuna gider (Kasa satırı Düzenle; cari kartı hareketi Düzenle; taksit kartı tahsilatı Düzenle). Değişiklikler birikir (kâhin gibi:
// her düzeltme kaydın son kabul edilen hâline). Programda YOLU OLMAYAN alanlar istek gönderilmeden api_yok: cari (cari hareketinin carisi düzeltilemez — S45 /
// S54 / S57, Ç5-B'nin işi), taksit kartı bağı (cari tahsilatını karta / kartlar arası taşıyan tek kayıt düzeltmesi yok).
const guncel = {};
async function duzenleHareket(kaynak, degisiklik, fid) {
  const once = guncel[kaynak.id] || kaynak;
  const yeni = { ...once, ...degisiklik };
  // SÜRÜCÜ BAKIMI 3: cari hareketinin "Cari" alanı Ç5-B ile programda (routes/accounts.mjs PUT entries gövdede accountId — S40 kabul, S45 / S57 bağlıysa red, S54 / S79 bağ +
  // cari aynı düzeltmede, S80 / S83 / S84 fatura formundaki peşin FATURA_DUZENLENMELI). İstek ESKİ carinin kartından (URL), yeni cari gövdede.
  const cariDegisti = "cari" in degisiklik && degisiklik.cari !== once.cari;
  let r;
  const fo = kaynak.fatura_odemesi && tuketilen.has(kaynak) ? s.olaylar.find(x => x.id === kaynak.fatura) : null;
  const kartDegisti = "taksit_karti" in degisiklik && (degisiklik.taksit_karti || "") !== (once.taksit_karti || "");
  // Formdaki peşinde bağın her değişimi (fatura / taksit kartı) cari kartındaki Düzenle'den 409 invoice-payment-edit (S84): istek fatura bağı kaldırılarak gider (kart bağı
  // gövdede taşınamaz — yol yok), program reddeder. Formda olmayan kaydın taksit kartı bağı: cari hareketini karta / kartlar arası taşıyan tek kayıt düzeltmesi YOK (S44 / S79).
  // Taksit kartı tahsilatının (kartın satırı, plan_entries) Düzenle formunda Cari alanı yok: carisi değişen düzeltme ekrandan kurulamaz (ekran ön koşulu reddi; istek gönderilmez).
  if (cariDegisti && once.taksit_karti && !kartDegisti) return { durum: "red", status: "ekran", kod: "plan-entry-no-party", ileti: "taksit kartı tahsilatının Düzenle formunda Cari alanı yok (istek gönderilmedi)", yol: "ekran ön koşulu" };
  if (kartDegisti && !fo) return apiYok("taksit kartı bağı programda tek kayıt düzeltmesi olarak yok (S44 = A / S79 = A — bağ düzeltmesi kabul)", "eşleme");
  const bagDegisti = ("fatura" in degisiklik && (degisiklik.fatura || "") !== (once.fatura || "")) || kartDegisti;
  if (fo && !cariDegisti && !bagDegisti) {
    // SÜRÜCÜ BAKIMI 3 (S80 = A "carisi aynı peşinin tutarı / açıklaması bugünkü kuralla kabul"): fatura formundaki peşin cari kartından düzeltilemez (409 invoice-linked —
    // "Fatura ekranından …"); ekranın yolu faturayı Düzenle → peşin satırı (tutar / yol). Peşinin tarihi faturanınkidir (formda ayrı tarih yok).
    if ("tarih" in degisiklik && degisiklik.tarih !== once.tarih) return apiYok("formdaki peşinin tarihi faturadan ayrı düzeltilemez (fatura formunda peşin satırının tarihi yok)", "eşleme");
    const kind = { satis_faturasi: "sale", alis_faturasi: "purchase", esmm: "smm", gelen_smm: "purchase" }[fo.tur];
    const g = faturaGovdesi(fo, kind);
    if (g.eslenemez || !ids.olay[fo.id]) return apiYok(`formdaki peşinin faturası (${fo.id}) eşlenemedi`);
    const cash = [];
    for (const [i, x] of pesinler(fo).filter(y => ["nakit", "havale"].includes(y.yol)).entries()) {
      const cur = x.id === kaynak.id ? yeni : guncel[x.id] || x;
      cash.push({ amount: tl(cur.tutar), method: YOL[cur.yol], lineKey: `p${i + 1}`, ...(cur.yol === "havale" ? { bankAccountId: await bankaId(cur.banka || "B1") } : {}) });
    }
    r = await api("POST", `/api/workspace/invoices/${ids.olay[fo.id]}/edit`, { ...g.body, payment: { cash, rest: "open", ...(fo.vade ? { dueDate: fo.vade } : {}) }, force: true });
    if (r.ok) {
      guncel[kaynak.id] = yeni;
      await pesinSatirlari(fo);
    }
    return sonuc(kaynak, r, { yol: `formdaki peşin: fatura ${fo.id} Düzenle (${Object.keys(degisiklik).join(", ")})` });
  }
  if (kaynak.tur === "kasa_giris" || kaynak.tur === "kasa_cikis") {
    r = await api("PUT", `/api/workspace/cash/${fid}`, { kind: kaynak.tur === "kasa_giris" ? "in" : "out", amount: tl(yeni.tutar), date: yeni.tarih, description: yeni.aciklama || (kaynak.tur === "kasa_giris" ? "Kasaya Giriş" : "Kasadan Çıkış"), ...benzer });
  } else if (yeni.taksit_karti) {
    r = await api("PUT", `/api/workspace/plans/${ids.taksit[yeni.taksit_karti]}/entries/${fid}`, { kind: kaynak.tur === "tahsilat" ? "in" : "out", amount: tl(yeni.tutar), date: yeni.tarih, method: YOL[yeni.yol] || "cash", note: yeni.aciklama || kaynak.id, ...benzer });
  } else {
    const giris = kaynak.tur === "tahsilat";
    const yol = { method: YOL[yeni.yol] || "cash", ...(yeni.yol === "havale" ? { bankAccountId: await bankaId(yeni.banka || "B1") } : {}) };
    const fatura = "fatura" in yeni ? { invoiceId: yeni.fatura ? ids.olay[yeni.fatura] || "" : "" } : {};
    if (cariDegisti) await cariAc(yeni.cari);
    r = await api("PUT", `/api/workspace/accounts/${ids.cari[once.cari]}/entries/${fid}`, { kind: giris ? "in" : "out", amount: tl(yeni.tutar), date: yeni.tarih, note: yeni.aciklama || kaynak.id, ...yol, ...fatura, ...(giris ? { doubtfulSkip: yeni.normal_cari === true } : {}), ...(cariDegisti ? { accountId: ids.cari[yeni.cari] } : {}), ...(!giris && "gider_odemesi" in degisiklik ? { expense: degisiklik.gider_odemesi === true, ...(degisiklik.gider_odemesi ? giderKodu(degisiklik.gider_adi) : {}) } : {}), ...benzer });
  }
  if (r.ok) guncel[kaynak.id] = yeni;
  return sonuc(kaynak, r, { yol: `${kaynak.tur} Düzenle (${Object.keys(degisiklik).join(", ")})` });
}
// SÜRÜCÜ BAKIMI 8 (2.5.2 SE2; kâhin bakımı 15 İ15-1 — se2-rapor.md §1.2): Gider Ödemesi programda YOK. `odeme {gider_odemesi: true}`, `karsiligini_yaz`, kaynağı bir Gider Ödemesi
// olan `duzenle` / `sil` / `geri_yukle` / `iptal` ve `duzenle {degisiklik: {gider_odemesi}}` programa GÖNDERİLMEZ (düz ödemeye çevrilmez — tahminle eşleme yok): "uygulanmadi",
// iş "Gider Ödemesi (GÖ)" → karşılaştırmada U (iki model de uygulamaz — aynı hizada; uygulanamayan listesinde senaryo / olay / paket görünür).
// SÜRÜCÜ BAKIMI 9 (2.5.5): özellik programa girdi → olaylar GÖNDERİLİR (kutu, düzeltme, silme, Karşılığını Yaz); aday listesi ucu olmayan eski sürümde (--program) yukarıdaki kural sürer.
const GO_IS = "Gider Ödemesi (GÖ)";
let goAdaylari = null;
async function goOku() {
  const r = await api("GET", "/api/workspace/accounts/expense-candidates", undefined, "gider-adaylari");
  return r.ok ? r.data || {} : null;
}
/** Gider Türü'nün adı → programın kodu (programın kendi listesinden; listede yoksa ad olduğu gibi gider → programın reddi). */
const adDuz = ad => String(ad).replace(/,/g, "").replace(/\s+/g, " ").trim(); // kâhinin adı virgülsüz ("Elektrik Su ve Doğalgaz"), programınki virgüllü
const giderKodu = ad => (ad === undefined ? {} : { expenseCode: (goAdaylari?.types || []).find(x => adDuz(x.label) === adDuz(ad))?.code ?? ad });
const EVRAK_YOLU = new Set(["cek", "senet", "ciro"]);
const goOdemesi = id => s.olaylar.some(x => x.id === id && x.tur === "odeme" && x.gider_odemesi);
function goOlayi(o) {
  if (o.tur === "odeme" && o.gider_odemesi) return "Gider Ödemesi işaretli ödeme";
  if (o.tur === "karsiligini_yaz") return "Karşılığını Yaz";
  if (o.kaynak && goOdemesi(o.kaynak)) return `Gider Ödemesi ${o.kaynak} üstünde ${o.tur}`;
  if (o.tur === "duzenle" && o.degisiklik && "gider_odemesi" in o.degisiklik) return "Gider Ödemesi işaretini değiştiren düzeltme";
  return null;
}
async function uygula(o, no) {
  const v = o;
  const go = goOlayi(o);
  if (go) goAdaylari = await goOku();
  if (go && !goAdaylari) return uygulanmadi(GO_IS, `program özelliği yok — ${GO_IS}: ${go}`);
  switch (o.tur) {
    // ---- açılışlar (2.5.0'da karşı hesap 519 — Ç5; program bugün 500'e yazar)
    case "kasa_acilis": {
      // Sürücü bakımı 2 (kâhin README R2 / EK-2B 33, "sürücünün s18 eşlemesi düzeltme ucuna gitmiş"): açılış girilmişken Kasa → Açılış Bakiyesi ekranı
      // YALNIZ "Kasa Açılış Bakiyesini Düzelt" açar (client/assets/hof-workspace.js cashOpeningForm: başlık / düğme mevcut açılışa göre) — ikinci açılış
      // girecek yol yok. Kâhinin İKİNCİ kasa_acilis olayı (M-01 "bir kez") bu yüzden programa GÖNDERİLMEZ; ekran ön koşulu reddi olarak yazılır
      // (status "ekran", HTTP isteği yok — ders 3: başarı sayılmaz). Açılışın düzeltmesi kâhinde ayrı olay (duzenle {kaynak: <kasa_acilis>}).
      const mevcut = await api("GET", "/api/workspace/cash/opening", undefined, "kasa-acilis-oku");
      const ac = mevcut.data?.opening;
      if (ac) return { durum: "red", status: "ekran", kod: "cash-opening-exists", ileti: `Kasa açılışı var (${ac.date} · ${ac.amount}); ekran yalnız "Kasa Açılış Bakiyesini Düzelt" açar — ikinci açılış yolu yok (istek gönderilmedi)`, yol: "ekran ön koşulu" };
      const r = await api("POST", "/api/workspace/cash/opening", { amount: tl(v.tutar), date: v.tarih, ...benzer });
      if (r.ok) {
        if (o.id) ids.olay[o.id] = r.data?.id;
        kasaAcilis.durum = { id: o.id || "", tutar: v.tutar, tarih: v.tarih };
      }
      return sonuc(o, r);
    }
    case "banka_acilis": {
      if (o.id) hesapOlayi[o.id] = { tur: "banka", anahtar: v.banka };
      if (ids.banka[v.banka]) return sonuc(o, await api("POST", `/api/workspace/bank/accounts/${ids.banka[v.banka]}/opening`, { date: v.tarih, amount: tl(v.tutar), confirmed: true }));
      const id = await bankaAc(v.banka, v);
      return id ? { durum: "yapildi", status: 200 } : { durum: "red", status: program.kurulum.at(-1)?.status, kod: program.kurulum.at(-1)?.kod, ileti: program.kurulum.at(-1)?.ileti };
    }
    case "kart_acilis": {
      if (o.id) hesapOlayi[o.id] = { tur: "kart", anahtar: v.kart };
      if (ids.kart[v.kart]) return sonuc(o, await api("POST", `/api/workspace/bank/accounts/${ids.kart[v.kart]}/opening`, { date: v.tarih, amount: tl(v.tutar), confirmed: true }));
      const id = await kartAc(v.kart, v);
      return id ? { durum: "yapildi", status: 200 } : { durum: "red", status: program.kurulum.at(-1)?.status, kod: program.kurulum.at(-1)?.kod, ileti: program.kurulum.at(-1)?.ileti };
    }
    case "kredi_acilis": {
      if (ids.kredi[v.kredi]) return sonuc(o, await api("POST", `/api/workspace/bank/accounts/${ids.kredi[v.kredi]}/opening`, { date: v.tarih, amount: tl(v.tutar), confirmed: true }));
      const id = await krediAc(v.kredi, v);
      return id ? { durum: "yapildi", status: 200 } : { durum: "red", status: program.kurulum.at(-1)?.status, kod: program.kurulum.at(-1)?.kod, ileti: program.kurulum.at(-1)?.ileti };
    }
    case "cari_acilis": {
      if (oncedenAcilis[no]) return { durum: "onceden", ile: oncedenAcilis[no], yol: `cari ${v.cari} olay ${oncedenAcilis[no]}'de bu açılışla açıldı (açık cariye açılış yolu yok)` };
      if (!ids.cari[v.cari]) {
        const id = await cariAc(v.cari, v);
        return id ? { durum: "yapildi", status: 200, yol: "cari açılırken Açılış Bakiyesi (is_opening)" } : { durum: "red", status: program.kurulum.at(-1)?.status, kod: program.kurulum.at(-1)?.kod, ileti: program.kurulum.at(-1)?.ileti };
      }
      // Cari önceden açıksa (ör. aynı gün açılış çeki için) programda Açılış Bakiyesi işareti yalnız cari açılırken konur; kullanıcının yolu cari kartında
      // Borç / Alacak Yaz, açıklama "Açılış bakiyesi" (2.4.9 açılışı açıklamadan tanır — çekirdek planı §1). Kâhinin açıklaması (ör. "Devreden bakiye") gönderilmez.
      return sonuc(o, await cariGiris(v.cari, { kind: v.yon === "alacak" ? "credit" : "debt", amount: tl(v.tutar), date: v.tarih, note: v.aciklama || "Açılış bakiyesi" }), { yol: "cari önceden açıktı: Borç / Alacak Yaz (is_opening yok; açıklama kâhinin)", aciklama_ile: true });
    }
    case "stok_acilis": {
      const notlar = [];
      for (const x of v.kalemler) {
        const [pay, payda] = String(x.birim_maliyet).split("/").map(Number);
        const birim = (payda ? pay / payda : pay) / 100;
        const birimFiyat = String(Math.round(birim * 10000) / 10000).replace(".", ",");
        if (ids.urun[x.urun]) {
          notlar.push(`${x.urun} önceden açıktı`);
          const r = await api("POST", `/api/workspace/stock/${ids.urun[x.urun]}/moves`, { kind: "in", qty: String(x.miktar), unitPrice: birimFiyat, pay: "none", date: v.tarih, note: "Açılış stoku", ...benzer });
          if (!r.ok) return sonuc(o, r);
        } else {
          const id = await urunAc(x.urun, { miktar: x.miktar, tarih: v.tarih, birimFiyat });
          if (!id) return { durum: "red", status: program.kurulum.at(-1)?.status, kod: program.kurulum.at(-1)?.kod, ileti: program.kurulum.at(-1)?.ileti };
        }
      }
      return { durum: "yapildi", status: 200, ...(notlar.length ? { not: notlar.join("; ") } : {}) };
    }
    case "evrak_acilis": {
      // Çek / senet açılış portföyü (cariye işlenmemiş): Çek / Senet → Excel'den Yükle, "carilere dokunmadan" (post: false), keşideci adıyla cariye bağlanır.
      const yon = v.yon === "alinan" ? "in" : "out";
      const tur = v.evrak_turu === "senet" ? "Senet" : "Çek";
      // SÜRÜCÜ BAKIMI 3 (S48 — s84): carisiz açılış evrakı (kâhinde cari yok). Excel yüklemesi keşideci / borçlu ister ("Keşideci / borçlu boş" satırı atlar); gerçek portföy
      // listesinde keşideci adı vardır ve hiçbir cariyle eşleşmez → sürücü cariyle eşleşmeyen "Keşideci <evrak>" yazar. Önceki sürücü adı boş gönderiyordu, evrak hiç açılmıyordu.
      const ad = v.cari ? s.cariler?.[v.cari]?.ad || v.cari : `Keşideci ${v.evrak}`;
      if (v.cari) await cariAc(v.cari);
      const matrix = [["Yön", "Tür", "Seri No", "Banka", "Keşideci", "Tutar", "Vade", "Tarih"], [yon === "in" ? "Alınan" : "Verilen", tur, v.evrak, "Akbank", ad, tl(v.tutar), gunAdi(v.vade || v.tarih), gunAdi(v.tarih)]];
      const roles = { 0: "direction", 1: "instrument", 2: "serial", 3: "bank", 4: "drawer", 5: "amount", 6: "due", 7: "issue" };
      const r = await api("POST", "/api/workspace/cheques/import", { matrix, headerAt: 0, roles, fileName: `acilis-${v.evrak}.xlsx`, post: false, direction: yon });
      if (!r.ok) return sonuc(o, r);
      const liste = await api("GET", `/api/workspace/cheques?status=all&limit=500`);
      const bul = (liste.data?.cheques || liste.data?.items || []).find(x => String(x.serialNo) === String(v.evrak));
      if (bul) ids.evrak[v.evrak] = bul.id;
      if (v.durum === "tahsilde" && bul) {
        evrakDurum[v.evrak] = { banka: v.banka || "B1" };
        const r2 = await api("POST", `/api/workspace/cheques/${bul.id}/actions`, { action: "bank-deposit", date: v.tarih, bankAccountId: await bankaId(v.banka || "B1"), ...benzer });
        return sonuc(o, r2, { yol: "Excel açılış (carilere dokunmadan) + aynı gün Bankaya Tahsile Ver" });
      }
      return { ...sonuc(o, r), yol: "Excel açılış (carilere dokunmadan)", ...(bul ? {} : { not: "evrak listede bulunamadı" }), rapor: r.data };
    }
    case "taksit_excel": {
      const ad = s.cariler?.[v.cari]?.ad || v.cari;
      await cariAc(v.cari);
      const ilk = v.taksitler?.[0]?.vade || v.tarih;
      const matrix = [["Ad Soyad", "Telefon", "Toplam Tutar", "Taksit Sayısı", "İlk Vade", "Ödenen", "Kayıt Tarihi"], [ad, telefon(v.cari), tl(v.toplam), String(v.taksitler?.length || 1), gunAdi(ilk), tl(v.odenen || 0), gunAdi(v.tarih)]];
      // SÜRÜCÜ BAKIMI 5 (Ç7b taksit küçük turu, S219 / S221 / S222 = A; kâhin bakımı 14 "Sürücü için" A6): kart, yüklemeden ÖNCEKİ kart listesinde olmayan ve bu satırın adını
      // taşıyan karttır (önceki sürücü adla `.at(-1)` alıyordu — aynı adlı iki kişide ötekinin kartını bulabilirdi). Programın kartı bağladığı cari kâhin anahtarına çevrilir
      // (`esle_cari`; karşılaştırıcı kâhine bu cariyle verir). Program satırı atladıysa (created 0) olay "atlandi" — kâhine uygulanmaz, nedeni kayıtta.
      const once = new Set(((await api("GET", `/api/workspace/plans?status=all&limit=500`)).data?.plans || []).map(x => x.id));
      const r = await api("POST", "/api/workspace/plans/import", { matrix, headerAt: 0, roles: { 0: "name", 1: "phone", 2: "total", 3: "count", 4: "firstDue", 5: "paid", 6: "registered" }, fileName: `${v.id}.xlsx`, linkRecords: false });
      if (r.ok) {
        const pl = await api("GET", `/api/workspace/plans?status=all&limit=500`);
        const yeni = (pl.data?.plans || []).filter(x => !once.has(x.id) && x.name === ad);
        const bul = yeni.length === 1 ? yeni[0] : null;
        if (!yeni.length) return { ...sonuc(o, r), durum: "atlandi", neden: `program satırı atladı: ${JSON.stringify(r.data?.skipped || r.data?.summary || r.data || {}).slice(0, 300)}`, rapor: r.data };
        if (!bul) return { ...sonuc(o, r), durum: "surucu_hatasi", neden: `yükleme ${yeni.length} kart açtı (tek satır)`, rapor: r.data };
        ids.taksit[v.id] = bul.id;
        const bagli = (await api("GET", `/api/workspace/plans/${bul.id}`)).data;
        const hesap = bagli?.accountId || bagli?.plan?.accountId || "";
        const esle = Object.entries(ids.cari).find(([, id]) => id && id === hesap)?.[0] || "";
        if (esle) excelCari[v.id] = esle;
        return sonuc(o, r, { not: hesap === ids.cari[v.cari] ? "kart kâhinin carisine bağlı" : esle ? `kart BAŞKA cariye bağlı (${esle})` : hesap ? `kart kâhinde OLMAYAN cariye bağlı (${hesap})` : "kart CARİSİZ", ...(esle ? { esle_cari: esle } : {}), rapor: r.data });
      }
      return sonuc(o, r);
    }

    // ---- fatura
    case "satis_faturasi":
    case "alis_faturasi":
    case "esmm":
    case "gelen_smm": {
      await cariAc(v.cari);
      for (const x of v.kalemler || []) if (x.urun) await urunAc(x.urun);
      const kind = { satis_faturasi: "sale", alis_faturasi: "purchase", esmm: "smm", gelen_smm: "purchase" }[o.tur];
      faturaGovdesi.uyari = "";
      const g = faturaGovdesi(v, kind);
      if (g.eslenemez) return apiYok(g.eslenemez);
      const tevUyari = faturaGovdesi.uyari;
      const pesin = pesinler(o);
      // SÜRÜCÜ BAKIMI 3: havale peşininin banka hesabı bankaId ile (henüz açılmamış hesap açılır) — önceki ids.banka[x.banka] hesap açılmamışsa boş gidiyordu, program peşini
      // hesabı atanmamış (102.00) yazıyordu (s104 / s107 / s69 P1: Alt Hesap Mizanı 102.00 +300 / 102.B1 −300 — sürücü hatası).
      const cash = [];
      for (const [i, x] of pesin.filter(y => ["nakit", "havale"].includes(y.yol)).entries()) cash.push({ amount: tl(x.tutar), method: YOL[x.yol], lineKey: `p${i + 1}`, ...(x.yol === "havale" ? { bankAccountId: await bankaId(x.banka || "B1") } : {}) });
      for (const x of pesin) tuketilen.add(x);
      const kartOlayi = o.tur === "satis_faturasi" ? faturaKartOlayi(o) : null;
      const taksitli = kartOlayi ? { rest: "installments", installments: { count: kartOlayi.taksitler?.length || 1, firstDue: kartOlayi.taksitler?.[0]?.vade || o.tarih, everyMonths: 1 } } : null;
      const body = { ...g.body, payment: { cash, ...(taksitli || { rest: "open" }), ...(v.vade ? { dueDate: v.vade } : {}) } };
      // SÜRÜCÜ BAKIMI 4 (Ç7b tur 2d / 2e; kâhin bakımı 13 A3): alış faturasının (ve programda alış türündeki gelen SMM'nin) 'KDV İndirim Dönemi' → gövdenin `vatPeriod` alanı (YYYY-AA;
      // fatura formunun açılır listesi: fatura ayı … izleyen yılın Aralık'ı). Sınır dışı dönem programda 400 vat-period-range (kâhin RED KDV_INDIRIM_DONEMI) — red karşılaştırılır.
      if ((o.tur === "alis_faturasi" || o.tur === "gelen_smm") && v.indirim_ayi) body.vatPeriod = v.indirim_ayi;
      const r = await api("POST", "/api/workspace/invoices", body);
      if (r.ok) {
        ids.olay[o.id] = r.data?.id || r.data?.invoice?.id;
        ids.satirlar[o.id] = (r.data?.lines || []).map(l => l.id);
        if (r.data?.number) faturaNo[r.data.number] = o.id;
        if (kartOlayi) {
          faturaKarti[kartOlayi.id] = { fatura: o.id, planId: r.data?.planId || "" };
          tuketilen.add(kartOlayi);
        }
        // SÜRÜCÜ BAKIMI 3 (S80 / S83 / S84 — s104 / s106 / s107): fatura formunda alınan / yapılan peşinin cari kartındaki satırı (source 'invoice', source_id = fatura) —
        // kâhinin `duzenle {kaynak: <peşin>}` olayı bu satırın Düzenle'sine gider (program carisini / bağını yalnız faturadan değiştirir: 409 invoice-payment-edit).
        if (pesin.length) await pesinSatirlari(o);
      }
      return sonuc(o, r, { ...(pesin.length ? { not: `peşin ödeme fatura formunda: ${pesin.map(x => x.id).join(", ")}` } : {}), ...(kartOlayi ? { kart: `faturanın kendi kartı ${kartOlayi.id} fatura formunda (Kalanı Taksitlendir; planId ${r.data?.planId || "YOK"})` } : {}), ...(v.indirim_ayi ? { yol: `KDV İndirim Dönemi ${v.indirim_ayi}` } : {}), ...(tevUyari ? { uyari: tevUyari } : {}) });
    }
    case "satis_iade_faturasi":
    case "alis_iade_faturasi": {
      await cariAc(v.cari);
      const kind = o.tur === "satis_iade_faturasi" ? "sale_return" : "purchase_return";
      const asil = asilKimligi(v.asil_fatura);
      const is_ = await iadeSatirlari(v, asil);
      if (is_.hata) return is_.hata;
      const { lines, satirlar } = is_;
      // Kâhin bakımı 2 (README "Sürücü için"): para_iadesi ("nakit" | "havale" + banka) = iade + müşteriye para iadesi tek olay, iade kendi ödeme
      // satırına bağlı → iade faturası formunun ödeme satırı (payment.cash; tutar = iade belgesinin ödenecek toplamı, program hesaplar).
      let cash = [];
      if (v.para_iadesi) {
        const calc = await api("POST", "/api/workspace/invoices/calc", { kind, originalId: asil, issueDate: v.tarih, lines }, "iade-hesap");
        const toplam = [calc.data?.totals?.payable, calc.data?.payable, calc.data?.totals?.grand, calc.data?.grand].find(x => x !== undefined && x !== null);
        const tutar = toplam !== undefined ? kurus(String(toplam).replace(",", ".")) : (v.M || 0) + (v.K || 0);
        cash = [{ amount: tl(tutar), method: v.para_iadesi === "havale" ? "bank" : "cash", lineKey: "r1", ...(v.para_iadesi === "havale" ? { bankAccountId: await bankaId(v.banka || "B1") } : {}) }];
      }
      const r = await api("POST", "/api/workspace/invoices", { kind, originalId: asil, issueDate: v.tarih, lines, payment: { cash }, ...(kind === "purchase_return" ? { number: `${o.id}-${v.tarih}` } : {}), force: true });
      if (r.ok && !v.kalemler?.length) {
        // SÜRÜCÜ BAKIMI 6: kalemsiz iadenin programda seçilen asıl satır miktarı stoğa döner (satış iadesi +, alış iadesi −); kâhinin kalemsiz iadesi miktar taşımaz. Devir
        // karşılaştırması (DSS / stok miktarı) bu farkı ayrıştırmak için yalnız devir kaydına yazılır (devirsiz senaryoların program.json'u değişmez — gerileme).
        const urunOf = Object.fromEntries(Object.entries(ids.urun).map(([k, x]) => [x, k]));
        for (const l of lines) {
          const sat = satirlar.find(x => x.id === l.originLineId);
          if (sat?.itemId) kalemsizIade.push({ olay: o.id, tarih: v.tarih, urun: urunOf[sat.itemId] || sat.itemId, miktar: (kind === "sale_return" ? 1 : -1) * Number(l.qty) });
        }
      }
      if (r.ok) {
        ids.olay[o.id] = r.data?.id;
        if (r.data?.number) faturaNo[r.data.number] = o.id;
      }
      return sonuc(o, r, v.para_iadesi ? { yol: `iade faturası formunda para iadesi (${cash[0]?.amount} ${cash[0]?.method})` } : {});
    }
    case "duzenle": {
      const kaynak = s.olaylar.find(x => x.id === v.kaynak);
      if (kaynak?.tur === "kasa_acilis") {
        // Kasa → Açılış Bakiyesi → "Kasa Açılış Bakiyesini Düzelt" (G-7; kâhin EK-2B 33: ilk Kasa hareketinden SONRAYA alınamaz — program 409 cash-opening-after-first).
        const st = kasaAcilis.durum;
        if (!st || st.id !== v.kaynak) return apiYok(`düzeltilecek kasa açılışı ${v.kaynak} programda yok`);
        const yeni = { ...st, tutar: v.degisiklik?.tutar ?? st.tutar, tarih: v.degisiklik?.tarih ?? st.tarih };
        const r = await api("POST", "/api/workspace/cash/opening", { amount: tl(yeni.tutar), date: yeni.tarih, ...benzer });
        if (r.ok) kasaAcilis.durum = yeni;
        return sonuc(o, r, { yol: "Kasa Açılış Bakiyesini Düzelt (tutar + tarih)" });
      }
      const fid = ids.olay[v.kaynak];
      if (!kaynak || !fid) return apiYok("düzenlenecek kayıt programda yok");
      if (["kasa_giris", "kasa_cikis", "tahsilat", "odeme"].includes(kaynak.tur)) return duzenleHareket(kaynak, v.degisiklik || {}, fid);
      if (kaynak.tur === "borc_yaz" || kaynak.tur === "alacak_yaz") {
        // SÜRÜCÜ BAKIMI 6 (s129, kâhin bakımı K-D): Borç / Alacak Yaz satırı cari kartında Düzenle (PUT accounts/:id/entries/:satır; tutar / tarih / açıklama / vade) — önceki
        // sürücü "eşlenmedi" (api_yok) diyordu; senaryolarda yalnız s129'da var (devirden önce K öncesi kaydın düzenlemesi).
        const once = guncel[kaynak.id] || kaynak;
        const yeni = { ...once, ...(v.degisiklik || {}) };
        const r = await api("PUT", `/api/workspace/accounts/${ids.cari[once.cari]}/entries/${fid}`, { kind: kaynak.tur === "borc_yaz" ? "debt" : "credit", amount: tl(yeni.tutar), date: yeni.tarih, note: yeni.aciklama || (kaynak.tur === "borc_yaz" ? "Borç" : "Alacak"), ...(yeni.vade ? { dueDate: yeni.vade } : {}), ...("neden" in (v.degisiklik || {}) ? { reason: v.degisiklik.neden === "indirim" ? "discount" : "" } : {}), ...benzer });
        if (r.ok) guncel[kaynak.id] = yeni;
        return sonuc(o, r, { yol: `${kaynak.tur} Düzenle (${Object.keys(v.degisiklik || {}).join(", ")})` });
      }
      if (kaynak.tur === "satis_iade_faturasi" || kaynak.tur === "alis_iade_faturasi") {
        // SÜRÜCÜ BAKIMI 8 (kâhin bakımı 17: s175 / s177a / s177b; S-K4B4-1 = A): iade belgesinin kartı › Düzenle (POST invoices/:id/edit — sunucu iadeyi düzenler; asıl
        // fatura ve cari düzenlemede değişmez: return-original-fixed). Satırlar iade kaydıyla AYNI yardımcıdan (iadeSatirlari). Para iadeli iadenin ödeme satırı
        // düzenlemede yeniden kurulamaz (tutar program hesabı) → eşleme sınırı.
        if (kaynak.para_iadesi) return apiYok("düzenle: para iadeli iade belgesinin Düzenle'si eşlenmedi (ödeme satırı)", "eşleme");
        const once = guncel[kaynak.id] || kaynak;
        const yeniI = { ...once, ...(v.degisiklik || {}) };
        const asil = ids.olay[kaynak.asil_fatura];
        const is_ = await iadeSatirlari(yeniI, asil);
        if (is_.hata) return is_.hata;
        const kindI = kaynak.tur === "satis_iade_faturasi" ? "sale_return" : "purchase_return";
        const r = await api("POST", `/api/workspace/invoices/${fid}/edit`, { kind: kindI, originalId: asil, issueDate: yeniI.tarih, lines: is_.lines, payment: { cash: [] }, ...(kindI === "purchase_return" ? { number: `${kaynak.id}-${kaynak.tarih}` } : {}), force: true });
        if (r.ok) guncel[kaynak.id] = yeniI;
        return sonuc(o, r, { yol: `iade kartı › Düzenle (${Object.keys(v.degisiklik || {}).join(", ")})` });
      }
      const yeni = { ...kaynak, ...v.degisiklik };
      const kind = { satis_faturasi: "sale", alis_faturasi: "purchase", esmm: "smm", gelen_smm: "purchase" }[kaynak.tur];
      if (!kind) return apiYok(`düzenle: ${kaynak.tur} eşlenmedi`);
      let g = faturaGovdesi(yeni, kind);
      let not = "";
      if (g.eslenemez && v.degisiklik && "K" in v.degisiklik && !("M" in v.degisiklik)) {
        // Sürücü bakımı 2 (s43): yalnız KDV tutarı, matrah aynı (ör. 50.000 → KDV 12.000 = %24) — program yalnız %0 / 1 / 10 / 20 (invoice-math VAT_RATES);
        // ekranda bu düzenleme kurulamaz. Asıl oranla göndermek "değişiklik yok" düzenlemesi olurdu (kâhin değiştirir) → istek gönderilmez, olay iki yanda da yok.
        return apiYok(`düzenle: ${g.eslenemez} — KDV tutarı matrah değişmeden standart oran dışına (program yalnız %0, %1, %10, %20)`);
      }
      if (g.eslenemez) {
        // Kâhinin değişikliği oranı bozuyorsa (ör. kilitli dönem reddi denemesi) matrah yeni, oran asıl faturanınki.
        const oran = kdvOrani(kaynak.M, kaynak.K || 0).oran ?? 20;
        g = faturaGovdesi({ ...yeni, K: Math.round((yeni.M * oran) / 100) }, kind);
        not = `KDV asıl oranla (%${oran}) gönderildi`;
        if (g.eslenemez) return apiYok(g.eslenemez);
      }
      const r = await api("POST", `/api/workspace/invoices/${fid}/edit`, { ...g.body, payment: { cash: [], rest: "open" } });
      return sonuc(o, r, not ? { not } : {});
    }
    case "iptal": {
      const kaynak = s.olaylar.find(x => x.id === v.kaynak);
      const fid = ids.olay[v.kaynak];
      if (!kaynak || !fid) return apiYok("iptal edilecek kayıt programda yok");
      if (kaynak.tur === "tahsilat" && kaynak.yol === "pos") {
        const satis = await api("GET", `/api/workspace/bank/pos/sales?row=${encodeURIComponent(ids.satir[v.kaynak] || "")}`);
        const sale = (satis.data?.sales || []).find(x => x.kind === "sale") || (satis.data?.sales || [])[0];
        if (!sale) return apiYok("POS satışı bulunamadı");
        return sonuc(o, await api("POST", `/api/workspace/bank/pos/sales/${sale.id}/void`, {}));
      }
      if (!/faturasi|esmm|smm/.test(kaynak.tur)) return apiYok(`iptal: ${kaynak.tur} için ekranda İptal Et yok`);
      return sonuc(o, await api("POST", `/api/workspace/invoices/${fid}/cancel`, { reason: "Müşteri vazgeçti", payments: "drop", refund: "none" }));
    }
    case "sil": {
      // SÜRÜCÜ BAKIMI 4 (S190 = A; kâhin bakımı 13 A4 / Ü11 'silinen hesap = Silinenler'deki açılış kaydı' — s116): banka / kart açılışının silinmesi ekranda hesabın Sil'idir
      // (Banka Hesapları › Sil — DELETE /api/workspace/bank/accounts/:id; açılış ters kaydedilir). Açılışı yalnız silen ayrı bir ekran yolu yok.
      if (hesapOlayi[v.kaynak]) {
        const h = hesapOlayi[v.kaynak];
        const hid = (h.tur === "banka" ? ids.banka : ids.kart)[h.anahtar];
        if (!hid) return apiYok(`silinecek ${h.tur} hesabı ${h.anahtar} programda yok`);
        await altHesaplariOku();   // silinen hesabın alt hesap kodu (102.NN) eşlemede kalsın — sondaki okuma silinen hesabı listelemez
        const r = await api("DELETE", `/api/workspace/bank/accounts/${encodeURIComponent(hid)}`);
        if (r.ok) delete (h.tur === "banka" ? ids.banka : ids.kart)[h.anahtar];
        return sonuc(o, r, { yol: `Banka Hesapları › ${h.anahtar} Sil (açılış ters kaydedilir)` });
      }
      if (mahsupKimligi[v.kaynak]) {
        // SÜRÜCÜ BAKIMI 7: Mahsup Et'in silinmesi — fatura kartı › Mahsuplar › Sil (client/assets/hof-invoices.js; DELETE /api/workspace/invoices/:id/offsets/:offsetId).
        const m = mahsupKimligi[v.kaynak];
        const r = await api("DELETE", `/api/workspace/invoices/${encodeURIComponent(m.fatura)}/offsets/${encodeURIComponent(m.offsetId)}`);
        if (r.ok) delete mahsupKimligi[v.kaynak];
        return sonuc(o, r, { yol: "fatura kartı › Mahsuplar › Sil" });
      }
      const kaynak = s.olaylar.find(x => x.id === v.kaynak);
      // SÜRÜCÜ BAKIMI 15 (2.5.8, kâhin bakımı 27 — s241): şüpheli kaydı cari kartı › Şüpheli Alacak penceresinden silinir (Silinenler'e düşer; geri yükleme aşağıda).
      if (kaynak && kaynak.tur === "supheliye_al" && ids.supheli[v.kaynak]) {
        return sonuc(o, await api("DELETE", `/api/workspace/accounts/${ids.cari[kaynak.cari]}/doubtful/${ids.supheli[v.kaynak]}`), { yol: "Şüpheli Alacak › Sil" });
      }
      const fid = ids.olay[v.kaynak];
      if (!fid) return apiYok("silinecek kayıt programda yok");
      // Cari kartından girilen tahsilat / ödeme (kâhin T-xx) cari kartındaki satırdan, taksit tahsilatı kartın satırından silinir; faturalar ve taslak Faturalar'dan.
      if (kaynak && (kaynak.tur === "tahsilat" || kaynak.tur === "odeme" || kaynak.tur === "pos_iade") && ids.satir[v.kaynak]) {   // SÜRÜCÜ BAKIMI 8: POS iadesinin satırı da
        const [tablo, eid] = ids.satir[v.kaynak].split(":");
        const url = tablo === "plan_entries" ? `/api/workspace/plans/${ids.taksit[kaynak.taksit_karti]}/entries/${eid}` : `/api/workspace/accounts/${ids.cari[kaynak.cari]}/entries/${eid}`;
        return sonuc(o, await api("DELETE", url), { yol: tablo === "plan_entries" ? "taksit kartı satırı Sil" : "cari kartı satırı Sil" });
      }
      // Ç5-K: Kasa Giriş / Çıkış Kasa penceresindeki satırdan silinir (Silinenler'e düşer).
      if (kaynak && (kaynak.tur === "kasa_giris" || kaynak.tur === "kasa_cikis")) return sonuc(o, await api("DELETE", `/api/workspace/cash/${fid}?cashForce=1`), { yol: "Kasa satırı Sil" });
      // SÜRÜCÜ BAKIMI 3 (S87 = A, R8 geri almada — s113): Kasa açılışı Kasa penceresindeki açılış satırından silinir (yalnız yönetici — routes/cash.mjs 2.2.0 İz 1.3; Silinenler'e
      // düşer); Silinenler'den geri yükleme aşağıda (geri_yukle).
      if (kaynak && kaynak.tur === "kasa_acilis") {
        const r = await api("DELETE", `/api/workspace/cash/${fid}?cashForce=1`);
        if (r.ok && kasaAcilis.durum?.id === v.kaynak) kasaAcilis.silinen = kasaAcilis.durum, (kasaAcilis.durum = null);
        return sonuc(o, r, { yol: "Kasa açılış satırı Sil" });
      }
      // SÜRÜCÜ BAKIMI 3 (S51 — s87): cari kartındaki Borç / Alacak Yaz ve Açılış Bakiyesi satırı Sil (Silinenler'e düşer).
      if (kaynak && ["borc_yaz", "alacak_yaz", "cari_acilis"].includes(kaynak.tur)) return sonuc(o, await api("DELETE", `/api/workspace/accounts/${ids.cari[kaynak.cari]}/entries/${fid}`), { yol: "cari kartı satırı Sil" });
      if (kaynak && kaynak.tur !== "taslak" && !/faturasi|esmm|smm/.test(kaynak.tur)) return apiYok(`sil: ${kaynak.tur} için silme eşlemesi yazılmadı`);
      return sonuc(o, await api("DELETE", `/api/workspace/invoices/${fid}`));
    }
    case "taslak": {
      // F-13: taslak fatura (deftere dokunmaz, numarasız). Kâhinin taslağında cari / kalem yok: sürücü ilk müşteriye tek kalemli hizmet taslağı yazar.
      const c = Object.keys(s.cariler || {}).find(x => s.cariler[x].tur === "musteri") || Object.keys(s.cariler || {})[0];
      const r = await api("POST", "/api/workspace/invoices", { kind: "sale", status: "draft", accountId: await cariAc(c), issueDate: v.tarih, lines: [{ name: "Hizmet", qty: 1, unitPrice: "100,00", vatRate: 20, discountRate: 0 }], payment: { cash: [], rest: "open" } });
      if (r.ok && o.id) ids.olay[o.id] = r.data?.id;
      return sonuc(o, r, { yol: `taslak satış faturası (${c}, 100,00 + KDV)` });
    }
    case "geri_yukle": {
      const fid = ids.olay[v.kaynak] || ids.supheli[v.kaynak];   // SÜRÜCÜ BAKIMI 15: şüpheli kaydı da
      if (!fid) return apiYok("geri yüklenecek kayıt programda yok");
      const cop = await api("GET", "/api/admin/trash");
      const item = (Array.isArray(cop.data) ? cop.data : cop.data?.items || []).find(x => x.ref === fid || x.id === `trash:${fid}`);
      if (!item) return apiYok(`Silinenler'de ${v.kaynak} yok (program faturayı silmemiş olabilir)`);
      const r = await api("POST", "/api/admin/trash/restore", { id: item.id });
      if (r.ok && kasaAcilis.silinen?.id === v.kaynak) (kasaAcilis.durum = kasaAcilis.silinen), (kasaAcilis.silinen = null);
      return sonuc(o, r);
    }
    case "mahsup": {
      const a = ids.olay[v.fatura1];
      const b = ids.olay[v.fatura2];
      if (!a || !b) return apiYok("mahsup edilecek fatura programda yok");
      if (arsivFatura[v.fatura1] || arsivFatura[v.fatura2]) {
        const [canli, eski] = arsivFatura[v.fatura1] ? [v.fatura2, v.fatura1] : [v.fatura1, v.fatura2];
        if (arsivFatura[canli]) return apiYok("iki fatura da arşivde: Mahsup Et canlı faturadan açılır");
        const liste = await api("GET", `/api/workspace/invoices/${ids.olay[canli]}/offsets`, undefined, "devir:mahsup-listesi");
        const satir = (liste.data?.entries || []).find(x => String(x.id).endsWith(`kalem-inv:${arsivFatura[eski].id}`));
        if (!satir) return { durum: "red", status: "ekran", kod: "offset-counter-missing", ileti: `${eski} Mahsup Et listesinde yok (devredilmiş ve kapanmış; istek gönderilmedi)`, yol: "ekran ön koşulu" };
        const r = await api("POST", `/api/workspace/invoices/${ids.olay[canli]}/offsets`, { counterType: "entry", counterId: satir.id, amount: tl(v.tutar), date: v.tarih });
        if (r.ok && o.id && r.data?.offsetId) mahsupKimligi[o.id] = { fatura: ids.olay[canli], offsetId: r.data.offsetId };
        return sonuc(o, r, { yol: "Mahsup Et (devir kalemiyle)" });
      }
      const r = await api("POST", `/api/workspace/invoices/${a}/offsets`, { counterType: "invoice", counterId: b, amount: tl(v.tutar), date: v.tarih });
      // SÜRÜCÜ BAKIMI 7 (kâhin K-D 2 s137b `sil {kaynak: M1}`): mahsubun kimliği (yanıtın offsetId'si) saklanır — fatura kartı › Mahsuplar › Sil (DELETE offsets/:id).
      if (r.ok && o.id && r.data?.offsetId) mahsupKimligi[o.id] = { fatura: a, offsetId: r.data.offsetId };
      return sonuc(o, r);
    }

    // ---- tahsilat / ödeme
    case "tahsilat":
    case "odeme": {
      if (tuketilen.has(o)) return { durum: "faturada", not: `fatura ${v.fatura} formunun peşin satırı` };
      const giris = o.tur === "tahsilat";
      if (giris && (v.kaynak === "kayit" || v.kaynak === "stok")) {
        // SÜRÜCÜ BAKIMI 8 (kâhin bakımı 18 İ18-5, dil eki §4 (e)): carisiz, kaynaklı POS tahsilatı. Ekranın yolu: kayıt kartının Tahsilat formu (Ödeme Türü Kart = POS;
        // routes/workspace.mjs cases/:key/payments posId) ya da Stok › Çıkış (satış) peşin Kart = POS (routes/stock.mjs moves posId). Kâhinin kaynaklı POS iadesi dilde
        // yok (İ18-5) — bu yüzden iade eşlemesi yazılmadı. Önceki sürücü cariAc(undefined) çağırıp 404 "Cari bulunamadı" alıyordu (taban s187a / s187b).
        if (v.yol !== "pos") return apiYok(`kaynaklı tahsilatta yalnız POS yolu var (kâhin dili §4 (e)); gelen yol ${v.yol}`);
        const p = await posOraniAyarla(v);
        if (p.hata) return sonuc(o, p.hata, { not: "POS oranı yazılamadı" });
        const posYol = { method: "card", posId: p.posId, installments: 1 };
        let r;
        if (v.kaynak === "kayit") {
          const hata = await kayitAnahtari(o);
          if (hata) return hata;
          r = await api("POST", `/api/workspace/cases/${encodeURIComponent(ids.kayit)}/payments`, { amount: tl(v.tutar), date: v.tarih, ...posYol, note: o.id || "Kayıt tahsilatı", caseTitle: "Kayıt Sahibi", ...benzer });
        } else {
          const uid = await urunAc(v.urun);
          for (const q of bol(v.tutar, v.miktar || 1)) {
            r = await api("POST", `/api/workspace/stock/${uid}/moves`, { kind: "out", qty: String(q.qty), unitPrice: fiyat(q.fiyat), pay: "cash", ...posYol, date: v.tarih, note: o.id || "stok POS satışı", ...benzer });
            if (!r.ok) break;
          }
        }
        if (r.ok && o.id) ids.olay[o.id] = r.data?.id || r.data?.move?.id;
        return sonuc(o, r, { yol: v.kaynak === "kayit" ? "kayıt kartı › Tahsilat (Kart = POS)" : "Stok › Çıkış (Satış, Peşin Kart = POS)", ...(p.uyari ? { uyari: p.uyari } : {}) });
      }
      await cariAc(v.cari);
      // SÜRÜCÜ BAKIMI 10f: 31 Aralık'ta kapanmış fatura yeni yılda listede çıkmaz; kullanıcı fatura seçmeden girer ('Önce en eski borcu kapat'). Modele göre o gün AÇIK olan bir fatura
      // listede yoksa karşılaştırıcı bunu ayrı fark yazar (redler: LISTEDE_YOK).
      const bag = v.fatura && ids.olay[v.fatura] ? await bagKimligi(v.fatura, v.cari, giris ? "sale" : "purchase") : "";
      if (bag === null) listedeYok = v.fatura;
      const fatura = bag ? { invoiceId: bag } : {};
      // SÜRÜCÜ BAKIMI 9: evrak formunda (Çek / Senet Ver, Ciro Et) Gider Ödemesi kutusu yok → ekran ön koşulu reddi (istek gönderilmez — ders 3)
      if (v.gider_odemesi && EVRAK_YOLU.has(v.yol)) return { durum: "red", status: "ekran", kod: "expense-linked-doc", ileti: "çek / senet formunda Gider Ödemesi kutusu yok (istek gönderilmedi)", yol: "ekran ön koşulu" };
      if (v.yol === "cek" || v.yol === "senet") {
        const r = await evrakAl({ ...v, evrak_turu: v.yol }, giris ? "in" : "out");
        return sonuc(o, r);
      }
      if (v.yol === "ciro") {
        const r = await evrakIslem(v, "endorse", { accountId: ids.cari[v.cari] });
        return r ? sonuc(o, r) : apiYok(`ciro edilecek evrak ${v.evrak} programda yok`);
      }
      const yol = {
        method: YOL[v.yol],
        ...(v.yol === "havale" ? { bankAccountId: await bankaId(v.banka || "B1") } : {}),
        ...(v.yol === "kart" ? { bankAccountId: await kartId(v.kart || "KK1") } : {}),
      };
      let posNot = null;
      if (v.yol === "pos") {
        const p = await posOraniAyarla(v);
        if (p.hata) return sonuc(o, p.hata, { not: "POS oranı yazılamadı" });
        Object.assign(yol, { posId: p.posId, installments: 1 });
        posNot = p.uyari || null;
      }
      const plan = v.taksit_karti ? ids.taksit[v.taksit_karti] : null;
      if (v.taksit_karti && !plan) return apiYok(`taksit kartı ${v.taksit_karti} programda yok`);
      // Kâhin bakımı 1 (README "tahsilat … normal_cari ('Normal Cari Hesaba İşle'; `supheliden` geriye uyum için kabul edilir, artık varsayılan)"): şüpheli
      // kaydı açık caride tahsilat VARSAYILAN olarak şüpheliden düşer (2.3.0 K3); yalnız normal_cari işaretlisi formun "Normal Cari Hesaba İşle" kutusuyla
      // (doubtfulSkip). Önceki sürücü (kâhin 5e37f0ee dili) tersini yapıyordu: işaretsiz her tahsilatı doubtfulSkip ile gönderiyordu.
      const govde = { kind: giris ? "in" : "out", amount: tl(v.tutar), date: v.tarih, note: o.id || o.tur, ...yol, ...fatura, ...(giris && v.normal_cari ? { doubtfulSkip: true } : {}), ...(giris && v.yol === "kart" ? { cardRefund: true } : {}), ...(!giris && v.gider_odemesi ? { expense: true, ...giderKodu(v.gider_adi) } : {}) };
      const r = plan ? await api("POST", `/api/workspace/plans/${plan}/entries`, { ...govde, ...benzer }) : await cariGiris(v.cari, govde);
      if (r.ok && o.id) {
        ids.olay[o.id] = r.data?.entryId || r.data?.id;
        ids.satir[o.id] = `${plan ? "plan_entries" : "account_entries"}:${ids.olay[o.id]}`;
      }
      return sonuc(o, r, posNot ? { uyari: posNot } : {});
    }
    case "karsiligini_yaz": {
      // SÜRÜCÜ BAKIMI 9: Cariler › Karşılığı Yazılmamış Ödemeler › Karşılığını Yaz. Kalan programın KENDİ aday listesinden; adayda yoksa 0 gider ve nedeni programın "yazılamayanlar"ından okunur.
      const satirAd = Object.fromEntries(v.odemeler.map(x => [ids.olay[x], x]));
      const items = v.odemeler.map(x => ({ entryId: ids.olay[x], amount: String((goAdaylari.items || []).find(y => y.entryId === ids.olay[x])?.amount ?? 0).replace(".", ","), ...giderKodu(v.gider_adi) }));
      const K_ = program.yeni_yil?.at(-1)?.K || "";
      const eskiYil = v.odemeler.filter(x => K_ && (s.olaylar.find(y => y.id === x)?.tarih || "9999") <= K_ && !(goAdaylari.items || []).some(y => y.entryId === ids.olay[x]));
      const evrakli = v.odemeler.filter(x => eskiYil.includes(x) || !ids.olay[x] || EVRAK_YOLU.has(s.olaylar.find(y => y.id === x)?.yol));
      // SÜRÜCÜ BAKIMI 10 (S-PG-9 = B): devredilmiş yılın ödemesi ekranın listesinde yoktur; geriye ödeme kalmıyorsa istek gönderilmez (düğme pasif).
      if (evrakli.length === v.odemeler.length && eskiYil.length) {
        (program.karsilik ||= {})[v.ad] = { yazilan: [], yazilamayan: evrakli.map(x => ({ odeme: x, kod: eskiYil.includes(x) ? "DEVIR_ONCESI" : "CEK_SENET" })).sort((a, b) => (a.odeme < b.odeme ? -1 : 1)) };
        return { durum: "yapildi", status: 0, yol: "Karşılığı Yazılmamış Ödemeler listesinde yok (istek gönderilmedi)" };
      }
      const r = await api("POST", "/api/workspace/accounts/expense-offsets", { items: items.filter((x, i) => !evrakli.includes(v.odemeler[i])) });
      if (r.ok) {
        program.karsilik ||= {};
        program.karsilik[v.ad] = {
          yazilan: (r.data?.written || []).map(x => satirAd[x.entryId] ?? `?${x.entryId}`).sort(),
          // Çek / senet ödemesi ekranın listesinde yoktur (evrakın kendi satırı; istek gönderilmez) → CEK_SENET
          yazilamayan: [...(r.data?.skipped || []).map(x => ({ odeme: satirAd[x.entryId] ?? `?${x.entryId}`, kod: { locked: "DONEM_KILITLI" }[x.code] ?? `kod:${x.code}` })), ...evrakli.map(x => ({ odeme: x, kod: eskiYil.includes(x) ? "DEVIR_ONCESI" : "CEK_SENET" }))].sort((a, b) => (a.odeme < b.odeme ? -1 : 1)),
        };
      }
      return sonuc(o, r, { yol: "Karşılığı Yazılmamış Ödemeler › Karşılığını Yaz" });
    }
    case "kayit_tahsilati": {
      // T-14: tablo kaydının (eski kayıt) cariye bağlı olmayan tahsilatı. Sürücü bir kez tek satırlı tablo yükler (Excel → Tablo), kaydın anahtarıyla öder.
      const hata = await kayitAnahtari(o);
      if (hata) return hata;
      return sonuc(o, await api("POST", `/api/workspace/cases/${encodeURIComponent(ids.kayit)}/payments`, { amount: tl(v.tutar), date: v.tarih, method: "cash", note: "Kayıt tahsilatı", caseTitle: "Kayıt Sahibi", ...benzer }));
    }
    case "hesapsiz_hareket": {
      const r = await cariGiris(v.cari, { kind: v.yon === "odeme" ? "out" : "in", amount: tl(v.tutar), date: v.tarih, method: "bank", bankAccountId: "none", note: "Hesapsız (Açılıştan Önce)" });
      return sonuc(o, r);
    }
    case "kart_borcuna_aktar": {
      // K-15: eski kart hareketi. SÜRÜCÜ BAKIMI 3 (kâhin bakımı 12 "Sürücü için" (2), S179 = A): "açılıştan önce" artık senaryonun alanından (acilistan_once) DEĞİL —
      // kâhin onu kart açılışlarından türetir; programda da kartın açılışından gelir. Ekranın yolu: hareket KARTIN KENDİ açılışından (senaryonun kart_acilis olayı) önceyse
      // kart hesabıyla girilemez (409 bank-before-opening — hesabın açılışı D'nin gün başı) → Kredi Kartı yolu "Hesapsız (Açılıştan Önce)" (bankAccountId none; program
      // S179 sınırıyla 519 ya da Hesabı Atanmamış kovası 108.00); kartın açılış olayı yoksa ya da hareket açılış günü / sonrasındaysa kart hesabıyla ödeme (B CH / A 309).
      const kartinAcilisi = acilisOlayi("kart_acilis", "kart", v.kart);
      const once = Boolean(kartinAcilisi && v.tarih < kartinAcilisi.tarih);
      const kid = once ? "none" : await kartId(v.kart);
      const r = await cariGiris(v.cari, { kind: "out", amount: tl(v.tutar), date: v.tarih, method: "card", bankAccountId: kid, note: "Kart Borcuna Aktar" });
      return sonuc(o, r, { yol: once ? `kart ödemesi hesapsız (kartın açılışı ${kartinAcilisi.tarih}'ten önce)` : "kart hesabıyla ödeme", ...("acilistan_once" in v && Boolean(v.acilistan_once) !== once ? { uyari: `senaryonun acilistan_once (${v.acilistan_once}) kartın kendi açılışından türetilenle (${once}) aynı değil` } : {}) });
    }

    // ---- kasa ve banka
    case "kasa_giris":
    case "kasa_cikis":
    {
      // Ç5-K: kimlik saklanır (Kasa hareketinin düzeltmesi, silinmesi ve Silinenler'den geri yüklenmesi; Mutabakat Testi uyarısındaki satır).
      const r = await api("POST", "/api/workspace/cash", { kind: o.tur === "kasa_giris" ? "in" : "out", amount: tl(v.tutar), method: "cash", date: v.tarih, description: o.tur === "kasa_giris" ? "Kasaya Giriş" : "Kasadan Çıkış", ...benzer });
      if (r.ok && o.id) ids.olay[o.id] = r.data?.id;
      return sonuc(o, r);
    }
    case "bankadan_kasaya":
    case "kasadan_bankaya":
      return sonuc(o, await api("POST", "/api/workspace/cash/transfer", { direction: o.tur === "bankadan_kasaya" ? "to-cash" : "to-bank", amount: tl(v.tutar), date: v.tarih, bankAccountId: await bankaId(v.banka), ...benzer }));
    case "banka_transfer": {
      const ucret = (v.ucret || 0) + 0;
      const bsmvVar = Boolean(v.bsmv);
      if (bsmvVar && Math.round(ucret * 0.05) !== v.bsmv) return apiYok(`transfer ücret vergisi ${v.bsmv} / ücret ${ucret}: %5 BSMV tutmuyor`);
      const body = { type: "transfer", accountId: await bankaId(v.gonderen), toAccountId: await bankaId(v.alici), amount: tl(v.tutar), date: v.tarih, channel: "", feeAmount: tl(ucret), ...(ucret ? { feeTax: bsmvVar ? "bsmv_excl" : "none" } : {}), ...(v.valor && v.valor !== v.tarih ? { valueDate: v.valor } : {}), ...benzer };
      const r = await api("POST", "/api/workspace/bank/transfers", body);
      if (r.ok && o.id) ids.olay[o.id] = r.data?.id;
      return sonuc(o, r);
    }
    case "banka_masraf": {
      const bsmv = v.bsmv || 0;
      if (bsmv && Math.round(v.tutar * 0.05) !== bsmv) return apiYok(`masraf BSMV ${bsmv} / ${v.tutar}: %5 tutmuyor`);
      const r = await api("POST", "/api/workspace/bank/vouchers", { type: "fee", accountId: await bankaId(v.banka), amount: tl(v.tutar), date: v.tarih, feeType: "diger", tax: bsmv ? "bsmv_excl" : "none", ...(bsmv ? { taxRate: "5" } : {}), description: o.id || "Masraf", ...benzer });
      if (r.ok && o.id) ids.olay[o.id] = r.data?.id;
      return sonuc(o, r);
    }
    case "banka_masraf_faturali": {
      const k = kdvOrani(v.M, v.K);
      if (k.oran === null) return apiYok(k.neden);
      // Program faturalı masrafta faturayı kesen cariyi ister (banka carisi): sürücü "Banka (Masraf Faturası)" tedarikçisini açar (kâhinde cari yok).
      if (!ids.cari.__banka) {
        const rc = await kur("cari:__banka", "POST", "/api/workspace/accounts", { name: "Banka (Masraf Faturası)", type: "supplier", registeredOn: ilkTarih, similarOk: true });
        ids.cari.__banka = rc.data?.id;
      }
      const r = await api("POST", "/api/workspace/bank/vouchers", { type: "fee", accountId: await bankaId(v.banka), amount: tl(v.M), date: v.tarih, feeType: "diger", tax: "vat_excl", taxRate: String(k.oran), invoiceNo: `MF-${v.tarih}`, partyId: ids.cari.__banka, description: "Faturalı masraf", ...benzer });
      if (r.ok && o.id) ids.olay[o.id] = r.data?.id;
      return sonuc(o, r, { yol: "faturayı kesen cari: sürücünün açtığı 'Banka (Masraf Faturası)' tedarikçisi" });
    }
    case "faiz_geliri": {
      let oran = null;
      for (const r of [15, 10, 5, 20, 0, 7.5, 17.5]) if (Math.round((v.brut * r) / 100) === (v.stopaj || 0)) { oran = r; break; }
      // Yaygın oran tutmuyorsa (üretici sabit 1,00 TL stopaj yazıyor) dört ondalıklı oran: stopajı program bu orandan hesaplar.
      if (oran === null && v.brut) {
        const x = Math.round(((v.stopaj || 0) / v.brut) * 1000000) / 10000;
        if (Math.round((v.brut * x) / 100) === (v.stopaj || 0)) oran = x;
      }
      if (oran === null) return apiYok(`faiz stopajı ${v.stopaj} / brüt ${v.brut}: oranla üretilemiyor`);
      const r = await api("POST", "/api/workspace/bank/vouchers", { type: "interest_in", accountId: await bankaId(v.banka), amount: tl(v.brut), date: v.tarih, stoppageRate: String(oran).replace(".", ","), description: "Faiz", ...benzer });
      return sonuc(o, r, { not: `stopaj oranı %${oran}` });
    }
    case "faiz_gideri":
      return sonuc(o, await api("POST", "/api/workspace/bank/vouchers", { type: "interest_out", accountId: await bankaId(v.banka), amount: tl(v.tutar + (v.bsmv || 0)), taxAmount: "0", date: v.tarih, description: "Faiz gideri", ...benzer }));
    case "banka_diger_gelir":
    case "banka_diger_gider": {
      const r = await api("POST", "/api/workspace/bank/vouchers", { type: o.tur === "banka_diger_gelir" ? "other_in" : "other_out", accountId: await bankaId(v.banka), amount: tl(v.tutar), date: v.tarih, description: o.id || "Diğer", ...benzer });
      if (r.ok && o.id) ids.olay[o.id] = r.data?.id;
      return sonuc(o, r);
    }

    // ---- POS, kart, kredi
    case "pos_iade": {
      const eid = ids.olay[v.tahsilat];
      if (!eid) return apiYok(`POS tahsilatı ${v.tahsilat} programda yok`);
      const satis = await api("GET", `/api/workspace/bank/pos/sales?row=${encodeURIComponent(ids.satir[v.tahsilat] || "")}`);
      const sale = (satis.data?.sales || []).find(x => x.kind === "sale") || (satis.data?.sales || [])[0];
      // SÜRÜCÜ BAKIMI 10: devredilmiş yılda bankaya geçmiş satış arşivdedir; yeni yılda iadenin yolu cari kartı › Ödeme › Kredi Kartı › POS İadesi › Kaynaksız (Eski Satış)
      // (test/kta2-kc37-pos-iade-252 ile aynı yol; S-KC37-1 = B: ayrı kalem). Asıl satışı görmeyen bu yolda aşım denetimi programda yoktur.
      const asilOlay = s.olaylar.find(x => x.id === v.tahsilat);
      if (!sale && program.yeni_yil && v.cari && (asilOlay?.tarih || "9999") <= program.yeni_yil.at(-1).K) {
        // SÜRÜCÜ BAKIMI 10g: bu yolda program satışı görmez, üst sınırı denetleyemez (BİLİNEN SINIR; banka satışı aşan iadeyi kabul etmez). Aşan iade programa GÖNDERİLMEZ ve modele de verilmez.
        const oncekiler = s.olaylar.slice(0, no - 1).filter(x => x.tur === "pos_iade" && x.tahsilat === v.tahsilat && ids.olay[x.id]).reduce((sum, x) => sum + x.tutar, 0);
        if (oncekiler + v.tutar > asilOlay.tutar) return uygulanmadi("POS iadesinin üst sınırı (Kaynaksız yol)", `geçen yıl bankaya geçmiş satış (${asilOlay.tutar}) yeni yılda dosyada yok; ${oncekiler} + ${v.tutar} kuruş satışı aşıyor`);
        const r = await api("POST", `/api/workspace/accounts/${ids.cari[v.cari]}/entries`, { kind: "out", method: "card", amount: tl(v.tutar), date: v.tarih, posId: ids.pos[asilOlay?.pos || "POS1"], posRefund: true, posSourceless: true, note: "POS İadesi", ...benzer });
        if (r.ok && o.id) {
          ids.olay[o.id] = r.data?.entryId || r.data?.id;
          ids.satir[o.id] = `account_entries:${ids.olay[o.id]}`;
        }
        return sonuc(o, r, { yol: "cari kartı › POS İadesi › Kaynaksız (Eski Satış)" });
      }
      if (!sale) return apiYok("POS satışı bulunamadı");
      // SÜRÜCÜ BAKIMI 8 (2.5.2 SE2; kâhin bakımı 15 gp05 "silinen POS iadesi sınıra girmez"): iadenin cari kartındaki satırı (kind out, yol kart) iadeden ÖNCE / SONRA cari
      // kartı okunarak bulunur (yeni satır) ve `sil {kaynak: <iade>}` için tutulur (cari kartı satırı Sil — tahsilat / ödeme silmesiyle aynı yol). Gövde / açıklama DEĞİŞMEDİ.
      const cid = ids.cari[v.cari];
      const once = cid && o.id ? new Set(((await api("GET", `/api/workspace/accounts/${cid}`, undefined, "pos-iade-once")).data?.entries || []).map(x => x.id)) : null;
      const r = await api("POST", `/api/workspace/bank/pos/sales/${sale.id}/refund`, { amount: tl(v.tutar), date: v.tarih });
      if (r.ok && once) {
        const yeni = ((await api("GET", `/api/workspace/accounts/${cid}`, undefined, "pos-iade-sonra")).data?.entries || []).filter(x => !once.has(x.id) && x.kind === "out");
        if (yeni.length === 1) {
          ids.olay[o.id] = yeni[0].id;
          ids.satir[o.id] = `account_entries:${yeni[0].id}`;
        }
        return sonuc(o, r, yeni.length === 1 ? {} : { uyari: `POS iadesinin cari satırı bulunamadı (${yeni.length} yeni satır) — silinemez` });
      }
      return sonuc(o, r);
    }
    case "pos_aktar":
    case "pos_komisyon_faturasi":
      return apiYok("senaryolarda yok (eşleme yazılmadı)");
    case "kart_harcama": {
      const kid = await kartId(v.kart);
      if (v.cari) return sonuc(o, await cariGiris(v.cari, { kind: "out", amount: tl(v.tutar), method: "card", bankAccountId: kid, date: v.tarih, note: "Kart harcaması" }));
      const uid = await urunAc(v.urun);
      const parcalar = bol(v.tutar, v.miktar);
      let r;
      for (const p of parcalar) {
        r = await api("POST", `/api/workspace/stock/${uid}/moves`, { kind: "in", qty: String(p.qty), unitPrice: fiyat(p.fiyat), pay: "cash", method: "card", bankAccountId: kid, date: v.tarih, note: "Kartla alış", ...benzer });
        if (!r.ok) break;
      }
      return sonuc(o, r, parcalar.length > 1 ? { not: "iki stok hareketi (tutar miktara bölünmüyor)" } : {});
    }
    case "kart_borc_odeme":
      return sonuc(o, await api("POST", "/api/workspace/bank/vouchers", { type: "card_payment", accountId: await bankaId(v.banka), cardAccountId: await kartId(v.kart), amount: tl(v.tutar), date: v.tarih, ...benzer }));
    case "kart_faiz": {
      const kid = await kartId(v.kart);
      const r = await api("POST", "/api/workspace/bank/vouchers", { type: "interest_out", accountId: kid, amount: tl(v.tutar + (v.bsmv || 0)), taxAmount: "0", date: v.tarih, description: "Kart faizi", ...benzer });
      if (r.ok) return sonuc(o, r, { yol: "kart hesabında Faiz Gideri fişi" });
      const r2 = await api("POST", "/api/workspace/bank/vouchers", { type: "fee", accountId: kid, amount: tl(v.tutar + (v.bsmv || 0)), date: v.tarih, feeType: "diger", tax: "none", description: "Kart faizi", ...benzer });
      if (r2.ok) return sonuc(o, r2, { yol: "kart hesabında Masraf fişi (Faiz Gideri kart hesabında yok)" });
      return apiYok(`kart faizi (D-07): kart hesabına faiz / masraf fişi girilemiyor — faiz ${r.status} ${r.ileti}; masraf ${r2.status} ${r2.ileti}`);
    }
    case "kredi_kullan":
      return sonuc(o, await api("POST", "/api/workspace/bank/transfers", { type: "loan_draw", accountId: await bankaId(v.banka), loanAccountId: await krediId(v.kredi), amount: tl(v.tutar), date: v.tarih, ...benzer }));
    case "kredi_odeme":
      return sonuc(o, await api("POST", "/api/workspace/bank/transfers", { type: "loan_repay", accountId: await bankaId(v.banka), loanAccountId: await krediId(v.kredi), amount: tl(v.anapara || 0), interestAmount: tl(v.faiz || 0), date: v.tarih, ...benzer }));

    // ---- çek / senet
    case "evrak_tahsile_ver": {
      const r = await evrakIslem(v, "bank-deposit", { bankAccountId: await bankaId(v.banka) });
      if (r?.ok) evrakDurum[v.evrak] = { banka: v.banka };
      return r ? sonuc(o, r) : apiYok(`evrak ${v.evrak} programda yok`);
    }
    case "evrak_bankadan_geri_al": {
      const r = await evrakIslem(v, "bank-withdraw");
      if (r?.ok) evrakDurum[v.evrak] = {};
      return r ? sonuc(o, r) : apiYok(`evrak ${v.evrak} programda yok`);
    }
    case "evrak_tahsil": {
      // Ç-05: bankada tahsildeki evrak verildiği bankadan (Havale / EFT) tahsil edilir; portföydeki evrak kasaya (Ç-04, yol kasa) ya da bankaya.
      const tahsilde = evrakDurum[v.evrak]?.banka;
      const ek = tahsilde ? { method: "bank", bankAccountId: await bankaId(tahsilde) } : v.yol === "banka" || v.yol === "havale" ? { method: "bank", bankAccountId: await bankaId(v.banka || "B1") } : { method: "cash" };
      const r = await evrakIslem(v, "collect", ek);
      return r ? sonuc(o, r) : apiYok(`evrak ${v.evrak} programda yok`);
    }
    case "evrak_karsiliksiz": {
      // SÜRÜCÜ BAKIMI 3 (S48 / S66 = A — kâhin bakımı 8 `evrak_karsiliksiz.cari`): carisiz açılış / form evrakında karşılıksız penceresinin isteğe bağlı Cari alanı (accountId).
      // Açılış evrakı (Excel "carilere dokunmadan") programda cariye bağlı olmayabilir; kâhinin evrak_acilis olayının carisi varsa kullanıcı pencerede o cariyi seçer (bağlıysa
      // aynı cari — program kabul eder).
      const acilisEvraki = s.olaylar.find(x => x.tur === "evrak_acilis" && x.evrak === v.evrak && x.yon === "alinan");
      const secilen = v.cari || acilisEvraki?.cari || "";
      const r = await evrakIslem(v, "bounce", secilen ? { accountId: await cariAc(secilen) } : {});
      return r ? sonuc(o, r) : apiYok(`evrak ${v.evrak} programda yok`);
    }
    case "carisiz_evrak": {
      // SÜRÜCÜ BAKIMI 3 (S49 = A; Ç5-A): formdan CARİSİZ evrak (cari de keşideci / lehtar adı da yok) — Çek / Senet → Yeni, Cari boş (routes/cheques.mjs: alınan B 101 / A 649.90,
      // verilen B 770.90 / A 103).
      const instrument = v.evrak_turu === "senet" ? "note" : "cheque";
      const yon = v.yon === "verilen" ? "out" : "in";
      const r = await api("POST", "/api/workspace/cheques", { direction: yon, instrument, amount: tl(v.tutar), accountId: "", issueDate: v.tarih, dueDate: v.vade || v.tarih, serialNo: v.evrak, bank: "Akbank", drawer: "", ...(yon === "out" ? { bankAccountId: await bankaId(v.banka || "B1") } : {}), ...benzer });
      if (r.ok) ids.evrak[v.evrak] = r.data?.id || r.data?.cheque?.id;
      return sonuc(o, r, { yol: "Çek / Senet formu, Cari ve keşideci boş" });
    }
    case "acilis_eslestir": {
      // SÜRÜCÜ BAKIMI 3: Açılış Eşleştirme Fişi programda (Ç5-A tur 2c İş 1; kural kitabı M-11; BAŞ MİMAR B10) — Yönetim › Sistem › Açılış Eşleştirme: satırlar (hesap, taraf,
      // tutar; 519 karşı satırını program kendisi ekler) → POST /api/admin/ledger/opening-match { requestId, date, lines, confirm }.
      // Kâhinin alt hesabı harfli olabilir (s62 "127.K1" — kart bazında); program alt hesabı <hesap>.<2–4 rakam> ister → senaryodaki ilk görülüş sırasıyla 01, 02, …
      const altKod = h => {
        const [ana, alt] = String(h).split(".");
        if (!alt || /^\d{2,4}$/.test(alt)) return { account: ana, ...(alt ? { sub: String(h) } : {}) };
        const sira = (ids.altEslestir ||= {});
        sira[h] ||= `${ana}.${String(Object.keys(sira).filter(k => k.startsWith(`${ana}.`)).length + 1).padStart(2, "0")}`;
        return { account: ana, sub: sira[h] };
      };
      const lines = (v.satirlar || []).map(x => ({ ...altKod(x.hesap), side: x.borc ? "debit" : "credit", amount: tl(x.borc || x.alacak) }));
      const r = await api("POST", "/api/admin/ledger/opening-match", { requestId: istekKimligi(), date: v.tarih, lines, confirm: true });
      return sonuc(o, r, { yol: "Açılış Eşleştirme Fişi" });
    }
    case "verilen_evrak_ode": {
      const ek = v.yol === "nakit" ? { method: "cash" } : { method: "bank", bankAccountId: await bankaId(v.banka || "B1") };
      const r = await evrakIslem(v, "pay", ek);
      return r ? sonuc(o, r) : apiYok(`evrak ${v.evrak} programda yok`);
    }
    case "verilen_evrak_geri_al": {
      const cid = ids.evrak[v.evrak];
      if (!cid) return apiYok(`evrak ${v.evrak} programda yok`);
      // Ç-11: programda verilen evrakın "ödenmeden geri alınması" işlemi yok; ekranın yolu evrakı Sil (cari etkisi asıl tarihinde kalkar).
      return sonuc(o, await api("DELETE", `/api/workspace/cheques/${cid}`), { yol: "Sil (programda ayrı 'geri al' işlemi yok; etki asıl tarihte kalkar)" });
    }
    case "evrak_islem_geri_al": {
      const cid = ids.evrak[v.evrak];
      if (!cid) return apiYok(`evrak ${v.evrak} programda yok`);
      return sonuc(o, await api("POST", `/api/workspace/cheques/${cid}/undo`, {}));
    }

    // ---- taksit
    case "taksit_karti": {
      const cariId = await cariAc(v.cari);
      const ilk = v.taksitler?.[0]?.vade || v.tarih;
      let r;
      let pid;
      const fk = faturaKarti[o.id];
      if (fk) {
        // Faturanın kendi kartı fatura formunda açıldı (yukarıda); burada yalnız taksitler kâhinin vade / tutarına getirilir.
        if (!fk.planId) return apiYok(`faturanın kartı ${o.id}: fatura yanıtında planId yok`);
        pid = fk.planId;
        r = { ok: true, status: 200 };
      } else {
        const body = { accountId: cariId, name: `${s.cariler?.[v.cari]?.ad || v.cari} ${o.id}`, total: tl(v.toplam), registeredOn: v.tarih, mode: "auto", count: v.taksitler?.length || 1, firstDue: ilk, ...(v.kaynak !== "yeni_borc" ? { coversBalance: true } : {}) };
        r = await api("POST", "/api/workspace/plans", body);
        if (!r.ok) return sonuc(o, r);
        pid = r.data?.id || r.data?.plan?.id;
      }
      ids.taksit[o.id] = pid;
      // Taksitler kâhinin vade ve tutarına (taksit satırı düzeltmesi).
      const kart = await api("GET", `/api/workspace/plans/${pid}`);
      const items = kart.data?.items || [];
      const farkli = [];
      for (const [i, t] of (v.taksitler || []).entries()) {
        const it = items[i];
        if (!it) continue;
        if (it.dueDate !== t.vade || kurus(it.amount) !== t.tutar) {
          const u = await api("PUT", `/api/workspace/plans/${pid}/items/${it.id}`, { dueDate: t.vade, amount: tl(t.tutar) });
          if (!u.ok) farkli.push(`${i + 1}. taksit: ${u.status} ${u.ileti}`);
        }
      }
      const yol = fk ? "faturanın kendi kartı (fatura formu Kalanı Taksitlendir)" : v.kaynak === "yeni_borc" ? "Yeni Borç kartı" : "Mevcut Borcu Taksitlendir (coversBalance)";
      return { ...sonuc(o, r, { yol, ...(farkli.length ? { uyari: farkli.join("; ") } : {}) }), ...(fk ? { durum: "faturada", not: `fatura ${fk.fatura} formunda açıldı` } : {}) };
    }
    case "taksit_kapat": {
      // H-07 Kartı Kapat: kart düzenleme formunun Durum = Kapalı (PUT /plans/:id status closed; kapanış günü = programın bugünü = olay günü).
      // SÜRÜCÜ BAKIMI 5 (Ç7b tur 3b — karar (6) 'Borçta Kalsın', S205 / S220 = A; kâhin README R6 / bakım 14 İ8): yeni Kartı Kapat kalanı carinin borcunda bırakır. Kâhinin
      // `eski: true` kartı (2.5.0'dan önce — v2.4.9'da — kapatılmış kart, göç verisi; 689 ile düşülmüş kalan) programda GÖÇ 53'ün işaretiyle kurulur: kart aynı yolla kapatılır,
      // kartın kapanış kuralı işareti göçün yazdığı '2.4.9' olur (göç 53: "UPDATE plans SET close_rule = '2.4.9' WHERE status = 'closed'" — v2.4.9'da kapalı her kart).
      // Programın kendi testleri de eski kartı böyle kurar (test/inceleme-226, test/kapali-kart-ekstre-tarihi-250). Olay eski sürüm aşamasında koşuyorsa (server.eski) v2.4.9
      // kartı kendi kuralıyla kapatır, göç işaretler — ek yazım yok. Önceki sürücü `eski`yi güncel Kartı Kapat'a eşliyordu (c7b3b raporu C (b): s60 TK2).
      const pid = ids.taksit[v.kart];
      if (!pid) return apiYok(`kapatılacak kart ${v.kart} programda yok`);
      const r = await api("PUT", `/api/workspace/plans/${pid}`, { status: "closed" });
      let isaret = "";
      if (r.ok && v.eski && !server.eski) {
        const st = server.app?.store;
        if (!st) return { ...sonuc(o, r), durum: "surucu_hatasi", neden: "eski kart: göç işareti yazılamadı (store yok)" };
        // Ç7b'den önceki kodda (gerileme denetimi: c7b2-taban) işaret sütunu yok — o kodda Kartı Kapat zaten eski kural; yazılmaz, kayda not düşülür.
        if (st.get("SELECT 1 AS v FROM pragma_table_info('plans') WHERE name = 'close_rule'")) {
          st.run("UPDATE plans SET close_rule = '2.4.9' WHERE id = ? AND status = 'closed'", pid);
          isaret = st.get("SELECT close_rule AS k FROM plans WHERE id = ?", pid)?.k || "";
        } else isaret = "sütun yok (Ç7b öncesi kod; Kartı Kapat eski kural)";
      }
      return sonuc(o, r, { yol: `Kartı Kapat${v.eski ? (server.eski ? ` (kâhin: 2.5.0'dan önce kapatılmış kart — ${server.eski}'da kapatıldı, göç 53 işaretler)` : ` (kâhin: 2.5.0'dan önce kapatılmış kart — göç 53 işareti '${isaret}')`) : " (Borçta Kalsın)"}` });
    }

    // ---- KDV ve vergi
    case "kdv_mahsup": {
      const r = await api("POST", "/api/workspace/tax/vat-offset", { month: v.ay, note: `${v.ay} mahsup` });
      if (r.ok) ids.olay[`kdv:${v.ay}`] = r.data?.offset?.id || r.data?.id;
      return sonuc(o, r);
    }
    case "kdv_sirayla_mahsup": {
      // SÜRÜCÜ BAKIMI 8 (kâhin bakımı 16 İ16-3; S-D4A8-2 = B + C): KDV Özeti › "Sırayla Mahsup Et" — geçen yılın (bugünün yılı − 1) mahsupsuz ayları en eskiden, her ay kendi
      // ay sonu fişiyle (routes/tax.mjs POST vat-offset/sequential {year}). Saat önce olayın `bugun`üne ilerler (ana döngü). Yıl devredilmişse program 409 vat-sequence-closed
      // (kâhin KDV_SIRAYLA_YIL_DEVREDILDI — karsilastir.py RED_KOD_ESLEME). Yapılan ayların fiş kimliği ids.olay["kdv:<ay>"]'a yazılır (mahsubu geri al eşlemesi aynen çalışsın).
      const yil = String(Number(String(v.bugun || program.saat).slice(0, 4)) - 1);
      const r = await api("POST", "/api/workspace/tax/vat-offset/sequential", { year: yil });
      if (!r.ok) return sonuc(o, r, { yol: `KDV Özeti › Sırayla Mahsup Et (${yil})` });
      const yapilan = (r.data?.yapilan || []).map(x => x.month);
      for (const m of yapilan) {
        const f = (r.data?.offsets || []).find(x => x.month === m && (x.status || "active") === "active");
        if (f) ids.olay[`kdv:${m}`] = f.id;
      }
      const durdu = r.data?.durdu;
      if (durdu && !yapilan.length) return { durum: "red", status: 409, kod: "vat-sequence-stopped", ileti: durdu.ileti, yol: `KDV Özeti › Sırayla Mahsup Et (${yil})` };
      return { durum: "yapildi", status: r.status, yol: `KDV Özeti › Sırayla Mahsup Et (${yil})`, not: `yapılan ${yapilan.join(", ") || "—"}; atlanan ${(r.data?.atlanan || []).join(", ") || "—"}`, ...(durdu ? { uyari: `yarıda durdu: ${durdu.ileti}` } : {}) };
    }
    case "kdv_mahsup_geri_al": {
      const mid = ids.olay[`kdv:${v.ay}`];
      if (!mid) return apiYok(`${v.ay} mahsubu programda yok`);
      return sonuc(o, await api("POST", `/api/workspace/tax/vat-offset/${encodeURIComponent(mid)}/reverse`, {}));
    }
    case "vergi_odeme":
    case "gecikme_zammi": {
      if (o.tur === "gecikme_zammi") return apiYok("gecikme zammı (V-03) tek başına girilemiyor: Vergi Ödemesi'nde vergi tutarı sıfırdan büyük olmalı (gecikme zammı yalnız vergiyle birlikte)");
      const banka = v.yol === "nakit" ? {} : { accountId: await bankaId(v.banka || "B1") };
      const body = { way: v.yol === "nakit" ? "cash" : "bank", ...banka, date: v.tarih, taxType: "kdv", amount: tl(o.tur === "vergi_odeme" ? v.tutar : 0), ...(o.tur === "gecikme_zammi" ? { lateAmount: tl(v.tutar) } : {}), description: o.tur, ...benzer };
      return sonuc(o, await api("POST", "/api/workspace/tax/payments", body));
    }

    // ---- şüpheli alacak
    case "supheliye_al": {
      const cid = await cariAc(v.cari);
      const r = await api("POST", `/api/workspace/accounts/${cid}/doubtful`, { amount: tl(v.tutar), date: v.tarih, reason: "other", note: "Şüpheli", ...benzer });
      if (r.ok && o.id) ids.supheli[o.id] = r.data?.record?.id || "";
      return sonuc(o, r);
    }
    case "karsilik_ayir":
    case "degersiz_yaz":
    case "supheliden_cikar": {
      // Kâhin bakımı 2 (R14, EK-2 31): işlem KAYIT başına; olay `kayit` = supheliye_al olayının kimliği (zorunlu). Kayıt eşlenemezse açık son kayıt (eski davranış) + uyarı.
      const hedef = v.kayit ? ids.supheli[v.kayit] : "";
      let rec = null;
      if (hedef) {
        const lr = await api("GET", `/api/workspace/accounts/${ids.cari[v.cari]}/doubtful`);
        rec = (lr.data?.records || []).find(x => x.id === hedef) || null;
      }
      const kayitUyari = v.kayit && !rec ? `kayıt ${v.kayit} programda eşlenemedi — açık son kayıt kullanıldı` : "";
      if (!rec) rec = await supheliKaydi(v.cari);
      if (!rec) return apiYok(`${v.cari} için açık şüpheli kaydı programda yok`);
      const yol = { karsilik_ayir: "provision", degersiz_yaz: "write-off", supheliden_cikar: "release" }[o.tur];
      const kalan = Number(rec.remainingMinor) || 0;
      const body = { date: v.tarih, ...(o.tur === "karsilik_ayir" ? { amount: tl(v.tutar) } : o.tur === "degersiz_yaz" ? { amount: tl(v.tutar ?? kalan), ...(v.kdv_payi ? { vatShare: true } : {}) } : {}), ...benzer };
      let r = await api("POST", `/api/workspace/accounts/${ids.cari[v.cari]}/doubtful/${rec.id}/${yol}`, body);
      // SÜRÜCÜ BAKIMI 9: payı olmayan alacakta (Borç Yaz'dan, Mevcut Borç kartından) formun KDV kutusu kapalıdır ve nedeni yazılır; kullanıcı kutusuz kaydeder. Yanıt kaydedilir (ders 34).
      if (body.vatShare && r.kod === "doubtful-vat-share") {
        (program.yanitlanan_sorular ||= []).push({ no, id: o.id || "", kod: r.kod, ileti: String(r.ileti || "").slice(0, 160), yanit: "KDV kutusu kapalı: kutusuz kaydedildi" });
        const { vatShare, ...kutusuz } = body;
        r = await api("POST", `/api/workspace/accounts/${ids.cari[v.cari]}/doubtful/${rec.id}/${yol}`, kutusuz);
      }
      return sonuc(o, r, { ...(o.tur === "degersiz_yaz" ? { not: `programın kalan şüphelisi ${kalan}` } : {}), ...(kayitUyari ? { uyari: kayitUyari } : {}) });
    }

    // ---- stok modülü
    case "stok_giris":
    case "stok_cikis_satis":
    case "stok_musteri_iadesi":
    case "stok_tedarikci_iadesi": {
      const uid = await urunAc(v.urun);
      const kind = o.tur === "stok_giris" || o.tur === "stok_musteri_iadesi" ? "in" : "out";
      const reason = o.tur === "stok_musteri_iadesi" ? "return" : o.tur === "stok_tedarikci_iadesi" ? "preturn" : "";
      const karsi = v.karsi || "nakit";
      const odeme = karsi === "cari" ? { pay: "account", accountId: await cariAc(v.cari) } : { pay: "cash", method: karsi === "havale" ? "bank" : "cash", ...(karsi === "havale" ? { bankAccountId: await bankaId(v.banka || "B1") } : {}) };
      const parcalar = bol(v.tutar, v.miktar);
      let r;
      for (const p of parcalar) {
        r = await api("POST", `/api/workspace/stock/${uid}/moves`, { kind, qty: String(p.qty), unitPrice: fiyat(p.fiyat), ...odeme, ...(reason ? { reason } : {}), date: v.tarih, note: o.tur, ...benzer });
        if (!r.ok) break;
      }
      return sonuc(o, r, parcalar.length > 1 ? { not: "iki stok hareketi (tutar miktara bölünmüyor)" } : {});
    }
    case "stok_duzeltme": {
      const uid = await urunAc(v.urun);
      const m = Number(v.miktar);
      return sonuc(o, await api("POST", `/api/workspace/stock/${uid}/moves`, { kind: m >= 0 ? "in" : "out", qty: String(Math.abs(m)), pay: "none", date: v.tarih, note: "Sayım farkı", ...benzer }));
    }

    // ---- cari düzeltme
    case "borc_yaz":
    case "alacak_yaz": {
      const body = { kind: o.tur === "borc_yaz" ? "debt" : "credit", amount: tl(v.tutar), date: v.tarih, note: v.aciklama || (o.tur === "borc_yaz" ? "Borç" : "Alacak"), ...(v.vade ? { dueDate: v.vade } : {}), ...(v.neden === "indirim" ? { reason: "discount" } : {}) };
      let r = await cariGiris(v.cari, body);
      // SÜRÜCÜ BAKIMI 9 (S-MMI-7 = A): Değersiz Alacak'lı cariyi alacaklı yapan yeni Alacak Yaz önce sorulur, onayla aynı deftere yazılır. Yalnız bu kod yanıtlanır, yanıt kaydedilir (ders 34).
      if (o.tur === "alacak_yaz" && r.status === 409 && r.kod === "credit-over-write-off") {
        (program.yanitlanan_sorular ||= []).push({ no, id: o.id || "", kod: r.kod, ileti: String(r.ileti || "").slice(0, 160), yanit: "Yine de Kaydet" });
        r = await cariGiris(v.cari, { ...body, writeOffOk: true });
      }
      if (r.ok && o.id) ids.olay[o.id] = r.data?.entryId;
      return sonuc(o, r, v.acilis || v.onay !== undefined ? { not: `kâhin işaretleri: acilis=${v.acilis ?? "-"} onay=${v.onay ?? "-"} (KG-16 "Açılış Olabilir" programda yok)` } : {});
    }
    case "cari_tur_degistir": {
      const cid = await cariAc(v.cari);
      const kart = await api("GET", `/api/workspace/accounts/${cid}`);
      const a = kart.data?.account || kart.data || {};
      return sonuc(o, await api("PUT", `/api/workspace/accounts/${cid}`, { name: a.name, type: CARI_TUR[v.yeni_tur], ...(a.updatedAt ? { updatedAt: a.updatedAt } : {}) }));
    }

    // ---- ters kayıt, kilit
    case "ters": {
      const hedef = s.olaylar.find(x => x.id === v.hedef);
      const eid = ids.olay[v.hedef];
      if (!eid) return apiYok(`ters kaydedilecek ${v.hedef} programda yok`);
      if (!hedef || !/^banka_|faiz_|kart_|kredi_/.test(hedef.tur)) return apiYok(`${hedef?.tur}: banka fişi değil (ekranda Ters Kaydet yalnız Banka Fişi / transferde)`);
      return sonuc(o, await api("POST", `/api/workspace/bank/events/${encodeURIComponent(eid)}/reverse`, {}));
    }
    case "donem_kilitle": {
      // Kâhinde kural "2.4.9" = göçte 2.4.9 kuralıyla DONMUŞ kilit (Ç3). Program bugün kilidi koyar, türetmeyi dondurmaz (program zaten 2.4.9 kuralıyla türetir).
      // Ç3 (2.5.0, birleşti 2ba5ac0b): kilit kancası kilitli dönemin defterini DONDURUR (göç 47); yanıtta frozenThrough + freeze. Kâhinin kural
      // "2.4.9" (göçte 2.4.9 kuralıyla donmuş kilit) programda bugünkü kural = 2.4.9 kopyası olduğundan aynı türetme (Ç5 / Ç7 kural değişiklikleri sonra).
      const r = await api("PUT", "/api/admin/period-lock", { lockedUntil: v.tarih, force: true });
      if (r.ok) program.kilit = r.data?.lockedUntil || v.tarih;
      if (r.ok && !server.eski) r.donma = await donmaBekle(`kilit:${v.tarih}`);
      const kilit = r.ok ? { frozenThrough: r.data?.frozenThrough ?? null, freeze: r.data?.freeze ? { state: r.data.freeze.state || r.data.freeze.status || "", ...Object.fromEntries(Object.entries(r.data.freeze).filter(([k]) => /run|through|rule|done|state|error/i.test(k)).slice(0, 8)) } : null } : {};
      return sonuc(o, r, { ...(v.kural === "2.4.9" ? { not: "kâhin: 2.4.9 kuralıyla donmuş kilit — sürücü kilidi ESKİ sürümde koyar, göç kilitli dönemi 2.4.9 kopyasıyla dondurur" } : {}), kilit, ...(r.donma ? { donma: r.donma } : {}) });
    }
    case "donem_kilidi_ac": {
      // SÜRÜCÜ BAKIMI 7 (kâhin K-D 2 KD2-8 `donem_kilidi_ac {tarih?}`; K-D 3 KD3-4 S-KD2-3 = A): Yönetim › Sistem › Dönem Kilidi (client/assets/admin.js savePeriod):
      // tarih verilmişse "Son Kapalı Gün (Dahil)" = tarih → Kilitle (PUT period-lock {lockedUntil: tarih}); verilmemişse Kilidi Kaldır (PUT {lockedUntil: ""}). Kilidi Kaldır düğmesi
      // etkin Kural Farkı Düzeltme Fişi varken PASİF (GET ledger/lock → unlock.allowed false, nedeni ekranda): istek GÖNDERİLMEZ — ekran ön koşulu reddi (kod = unlock.code; ders 3).
      // Geriye alma (tarihli) ekranda gönderilir, sunucu 409 rule-diff-correction-active ile reddeder. Kabulden sonra dondurma bitene kadar beklenir (donem_kilitle ile aynı).
      if (!v.tarih) {
        const g = await api("GET", "/api/workspace/ledger/lock", undefined, "kilit-durum");
        if (g.ok && g.data?.unlock && g.data.unlock.allowed === false) return { durum: "red", status: "ekran", kod: g.data.unlock.code || "", ileti: `Kilidi Kaldır düğmesi pasif: ${String(g.data.unlock.reason || "").slice(0, 300)} (istek gönderilmedi)`, yol: "ekran ön koşulu" };
      }
      const r = await api("PUT", "/api/admin/period-lock", { lockedUntil: v.tarih || "" });
      if (r.ok) program.kilit = r.data?.lockedUntil || "";
      if (r.ok && !server.eski) r.donma = await donmaBekle(`kilit-ac:${v.tarih || "kaldir"}`);
      return sonuc(o, r, { yol: v.tarih ? `Dönem Kilidi: Son Kapalı Gün ${v.tarih} → Kilitle (geriye alma)` : "Dönem Kilidi › Kilidi Kaldır", ...(r.donma ? { donma: r.donma } : {}) });
    }
    case "hesapsiz_pos": {
      // SÜRÜCÜ BAKIMI 7 (kâhin K-D 2 KD2-6 `hesapsiz_pos {cari, tutar}` — hesabı atanmamış POS tahsilatı; S184 / S215): cari kartı › Tahsilat, yol POS, POS seçilmeden
      // (method card, posId yok). Programda POS tahsilatı yalnız TANIMLI POS YOKKEN hesapsız kalır (lib/bank/pos.mjs pick: POS yoksa fin_ref boş → 108.00 "Hesabı Atanmamış";
      // Devir Kapanışı gününden önceyse kapanışla 519). Senaryoda bir POS açılmışsa ekranda hesapsız POS tahsilatı girilemez → api_yok (eşleme sınırı, nedeniyle).
      if (Object.keys(ids.pos).length) return apiYok("POS tanımlıyken ekranda hesabı atanmamış POS tahsilatı girilemez (program POS'u kendiliğinden seçer)", "eşleme");
      const r = await cariGiris(v.cari, { kind: "in", amount: tl(v.tutar), date: v.tarih, method: "card", note: v.aciklama || "Hesapsız POS Tahsilatı" });
      if (r.ok && o.id) ids.olay[o.id] = r.data?.entryId;
      return sonuc(o, r, { yol: "cari kartı › Tahsilat (POS, POS tanımsız → Hesabı Atanmamış)" });
    }
    case "devir_kapanisi": {
      // SÜRÜCÜ BAKIMI 7 (kâhin K-D 2 KD2-6 `devir_kapanisi {tarih, yol: "pos", pos?}`): programda Devir Kapanışı bir banka hesabının Kurulum ve Aktarım Sihirbazı'nın parçasıdır
      // (lib/bank/accounts.mjs setup — hesabın açılış gününden önceki Hesabı Atanmamış 102.00 / 108.00 bakiyesi kapanır; yol ayrımı yok). Ekranın yolu: Banka Hesapları › yeni hesap
      // (açılış günü = olayın tarihi, açılış 0,00) → Kurulum ve Aktarım Sihirbazı (Devir Kapanışı açık, eski havale bağlama yok). Hesap kâhinde yok (anahtar DK<tarih>, 0 bakiye —
      // karşılaştırmada 0 hücre yok sayılır). `pos` (POS hesabı düzeyi) programda karşılıksız → yalnız tarih.
      if (v.yol && v.yol !== "pos") return apiYok(`devir_kapanisi yol ${v.yol}: senaryolarda yok (eşleme yazılmadı)`);
      const anahtar = `DK${String(v.tarih).replace(/-/g, "")}`;
      const hid = await bankaAc(anahtar, { tarih: v.tarih, tutar: 0 });
      if (!hid) return apiYok("Devir Kapanışı için hesap açılamadı");
      const r = await api("POST", "/api/workspace/bank/setup", { accountId: hid, carryClose: true, assign: "none", requestId: istekKimligi() });
      return sonuc(o, r, { yol: `Banka Hesapları › ${anahtar} (açılış ${v.tarih}, 0,00) → Kurulum ve Aktarım Sihirbazı › Devir Kapanışı`, ...(r.ok ? { kapanis: r.data?.carry || r.data?.carryClose || null } : {}) });
    }
    case "kural_farki_duzelt": {
      // SÜRÜCÜ BAKIMI 3: Kural Farkı Düzeltme Fişi programda (Ç5-A tur 2b İş 2, 2e, 2f; KG-15 A; S174 / S180 / S185 = A). Ekranın yolu (client/assets/hof-kural-farki.js):
      // pencere açılır (GET ön izleme); düğme pasifse (disabled + reason) istek GÖNDERİLMEZ — ekran ön koşulu reddi (status "ekran", kod = ön izlemenin code'u; ders 3:
      // başarı sayılmaz); değilse ön izlemenin imzasıyla (digest) onaylanır (POST { requestId, digest, confirm }). Saat: fiş tarihi kilit + 1 — kullanıcı fişi o gün ya da sonra
      // yazar (akışta saat olaydan önce en az kilit + 1'e ilerler).
      const g = await api("GET", "/api/admin/ledger/rule-diff-correction", undefined, "kural-farki-onizleme");
      if (!g.ok) return sonuc(o, g);
      const onizleme = { tarih: g.data?.date, satirlar: (g.data?.lines || []).map(l => `${l.account}${l.sub ? `/${l.sub}` : ""} B ${l.debit} A ${l.credit}`), disari: (g.data?.excluded || []).map(x => x.account), fisler: (g.data?.vouchers || []).map(x => x.noText) };
      if (g.data?.disabled) return { durum: "red", status: "ekran", kod: g.data.code || "", ileti: `Kural Farkı Düzeltme düğmesi pasif: ${g.data.reason || ""} (istek gönderilmedi)`, yol: "ekran ön koşulu", onizleme };
      const rid = istekKimligi();
      const r = await api("POST", "/api/admin/ledger/rule-diff-correction", { requestId: rid, digest: g.data?.digest, confirm: true });
      if (r.ok) ids.fis.push({ id: r.data?.voucher?.id, no: r.data?.voucher?.noText || "", tarih: r.data?.voucher?.date || onizleme.tarih });
      return sonuc(o, r, { onizleme, ...(r.ok ? { fis: r.data?.voucher?.noText || r.data?.voucher?.id } : {}) });
    }
    case "fis_ters": {
      // SÜRÜCÜ BAKIMI 3 (kâhin bakımı 12 "Sürücü için": s111'in `fis_ters {fis: "fis2"}` = senaryonun Kural Farkı Düzeltme Fişi): Yazılmış Düzeltme Fişleri › Ters Kaydet
      // (POST /api/admin/ledger/vouchers/:id/reverse). Kâhinin fiş kimliği (sayaç) programın fiş kimliğiyle eşlenmez: senaryonun EN SON yazılmış (ters kaydedilmemiş)
      // düzeltme fişi. TARİH: ekran tarih göndermez (sunucu asıl fişin tarihini kullanır; onay metni "bugünün tarihiyle" der — iş listesi B 2.5.1 maddesi); kâhinin olayının
      // tarihi (S180: "2027'de TERS kaydedilirse") API'nin `date` alanıyla gönderilir — EKRAN YOLU DEĞİL (raporda yazılı).
      const fis = [...ids.fis].reverse().find(x => !x.ters);
      if (!fis?.id) return apiYok(`ters kaydedilecek Kural Farkı Düzeltme Fişi programda yok (${v.fis})`);
      const rid = istekKimligi();
      const r = await api("POST", `/api/admin/ledger/vouchers/${encodeURIComponent(fis.id)}/reverse`, { requestId: rid, ...(v.tarih ? { date: v.tarih } : {}) });
      if (r.ok) fis.ters = r.data?.voucher?.id || true;
      return sonuc(o, r, { yol: `Ters Kaydet ${fis.no} (kâhin ${v.fis}; tarih ${v.tarih || "asıl fişin"} API date alanıyla)` });
    }
    case "acilis_onayla": {
      // SÜRÜCÜ BAKIMI 3: KG-16 "Açılış Olabilir" listesi programda (Ç5-A tur 1 / 2c İş 3; S47 / S51 = A) — Yönetim › Sistem › Açılış Olabilir Kayıtlar: satırda Açılış (onayla) /
      // Açılış Değil (reddet) → POST /api/workspace/opening-review/:id { decision: confirm | reject }. Satır: kaynağın cari hareketi (kimliği; yoksa listede carinin aynı tarih +
      // tutarlı satırı — eski sürümde girilen kayıt, yanıtında kimlik olmayabilir).
      const kaynak = s.olaylar.find(x => x.id === v.kaynak);
      const liste = await api("GET", "/api/workspace/opening-review?all=1", undefined, "acilis-olabilir");
      const items = liste.data?.items || [];
      let item = items.find(x => x.id === ids.olay[v.kaynak]);
      if (!item && kaynak) item = items.find(x => x.accountId === ids.cari[kaynak.cari] && x.date === kaynak.tarih && Math.round(Number(x.amount) * 100) === kaynak.tutar);
      if (!item) return { durum: "red", status: "ekran", kod: "opening-review-missing", ileti: `Açılış Olabilir listesinde ${v.kaynak} yok (listede ${items.length} satır; istek gönderilmedi)`, yol: "ekran ön koşulu" };
      const r = await api("POST", `/api/workspace/opening-review/${encodeURIComponent(item.id)}`, { decision: v.karar === "red" ? "reject" : "confirm" });
      return sonuc(o, r, { yol: `Açılış Olabilir Kayıtlar: ${v.karar === "red" ? "Açılış Değil" : "Açılış"} (önceki ${item.review})` });
    }
    case "odeme_sozu":
      // Ödeme Sözü (S52; defter olayı değil): kâhinde yalnız Ödeme Hatırlatma'nın "Ödeme Sözü Var" elemesini değiştirir — hatırlatma tutarı ve elemesi Ç5-C'de (BAŞ MİMAR KARARI
      // 06.11 19:26 B1-W). Programda sözün yolu cari hareketinin Beklenen Ödeme Tarihi'dir; kâhinin carisi düzeyindeki söz hangi harekete yazılacağını söylemez → uygulanmadı (U).
      return uygulanmadi("Ç5-C", "Ödeme Sözü yalnız Ödeme Hatırlatma elemesini değiştirir (S52 / S72 / S73) — hatırlatma Ç5-C'de; programda söz hareketin Beklenen Ödeme Tarihi (cari düzeyi yok)");
    case "devir":
      return devirOnizle(o);
    case "devri_yenile": {
      // Devri Yenile (D4) yok. DEVİRSİZ EŞDEĞER: düzeltmeler (ör. geç gelen Aralık faturası) tek dosyaya geçmiş tarihli kayıt olarak girilir (kâhin README:
      // "devir şirketin durumunu değiştirmez"; karşılaştırıcı kâhini de devirsiz koşar).
      const alt = [];
      for (const d of v.duzeltmeler || []) {
        const r = await uygula(d, no);
        alt.push({ tur: d.tur, ...(d.id ? { id: d.id } : {}), ...r });
      }
      const red = alt.find(x => x.durum !== "yapildi");
      return { durum: red ? red.durum : "yapildi", status: red?.status || 200, ...(red ? { kod: red.kod, ileti: red.ileti } : {}), alt, not: "Devri Yenile mekanizması yok (D4): düzeltmeler tek dosyaya girildi" };
    }
    case "devri_geri_al":
      return uygulanmadi("D4-GERI-AL", "Devri Geri Al");
    case "defter_turu_degistir": {
      // SÜRÜCÜ BAKIMI 10 (KD20): Fatura Ayarları › Firma Bilgisi › Defter Türü.
      const yeni = v.yeni || v.defter_turu || v.tur_yeni;
      const kod = { bilanco: "balance", serbest_meslek: "professional", isletme: "operating" }[yeni];
      if (!kod) return apiYok(`defter türü eşlenmedi: ${JSON.stringify(v)}`);
      const r = await api("PUT", "/api/workspace/invoices/settings", { bookType: kod });
      if (r.ok) program.defter_turu = { senaryo: yeni, kod, status: r.status };
      return sonuc(o, r, { yol: "Fatura Ayarları › Defter Türü" });
    }
    default:
      return apiYok(`olay türü sürücüde yok: ${o.tur}`);
  }
}

// ---------------------------------------------------------------- devir ön izlemesi (SÜRÜCÜ BAKIMI 6 — 2.5.1 devir sürücüsü)
// Programda devir henüz UYGULANMIYOR; yalnız ÖN İZLEME (hiçbir şey yazmayan DEVİR PLANI + ön denetim + Devir Raporu — server/routes/devir.mjs, yönetim ucu, şirket 001).
// Kâhinin `devir {K, secenek, bugun?}` olayında sürücü o andaki veride ön izlemeyi İKİ cari seçeneğiyle koşar (ön izleme salt okuma: ikinci koşu ilkini değiştirmez) ve
// planı + ön denetimi + rapor satırlarını program.json'a (`devirler[ad]`) yazar; beklenen HESAPLAMAZ (karşılaştırma karsilastir.py). Ön denetim DURDURUR varsa olay "red"
// (kod = DURDURUR maddelerinin kodları), POST 4xx ise "red" (programın kodu). Gün: `bugun` verilmişse o gün, yoksa en az K+1 (kullanıcı devri K'den SONRA yapar; saat geri
// alınmaz) — main döngüde `ilerle`. Program ön izlemeyi KABUL edince (DURDURUR yok) senaryo o noktada KAPANIR: devirden sonraki olaylar (yeni yıl / arşiv dosyası, Devri
// Yenile / Geri Al, ikinci devir …) uygulanmaz, "bekleyen" diye yazılır (program devri uygulamıyor — D4).
const SECENEK = { borc_alacak: "borc-alacak", sadece_bakiye: "sadece-bakiye" };
const kalemsizIade = []; // kalemsiz iadenin programda stoğa dönen miktarı (yalnız devir kaydına yazılır)
const ONIZLEME_SIRKET = "sirket-001";
async function onizleme(K, secenek) {
  const r = await api("POST", "/api/admin/devir/preview", { company: ONIZLEME_SIRKET, cutoff: K, option: SECENEK[secenek] || secenek }, "devir:onizleme");
  if (!r.ok) return { ok: false, status: r.status, kod: r.kod, ileti: r.ileti };
  const id = r.data?.id;
  for (let i = 0; i < 2400; i += 1) {
    const j = await api("GET", `/api/admin/devir/preview/${encodeURIComponent(id)}`, undefined, "devir:onizleme-durum");
    if (!j.ok) return { ok: false, status: j.status, kod: j.kod, ileti: j.ileti };
    if (j.data?.state === "done") return { ok: true, status: 200, id, stale: Boolean(j.data.stale), sonuc: j.data.result };
    if (j.data?.state === "failed") return { ok: false, status: j.data.error?.status || 500, kod: j.data.error?.code || "devir-preview-failed", ileti: j.data.error?.message || "" };
    await new Promise(res => setTimeout(res, 50));
  }
  return { ok: false, status: 0, kod: "surucu-zaman-asimi", ileti: "ön izleme 120 sn'de bitmedi" };
}
async function devirOnizle(o) {
  const v = o;
  const ana = v.secenek || "borc_alacak";
  const diger = ana === "borc_alacak" ? "sadece_bakiye" : "borc_alacak";
  await altHesaplariOku();
  const kayit = { K: v.K, secenek: ana, saat: program.saat, sonuclar: {} };
  for (const sec of [ana, diger]) kayit.sonuclar[sec] = await onizleme(v.K, sec);
  // Karşılaştırıcının kimlik eşlemesi (program kimliği → kâhin anahtarı): bu andaki hâl.
  kayit.kimlik = {
    cari: Object.fromEntries(Object.entries(ids.cari).map(([k, x]) => [x, k])),
    urun: Object.fromEntries(Object.entries(ids.urun).map(([k, x]) => [x, k])),
    olay: Object.fromEntries(Object.entries(ids.olay).filter(([, x]) => x).map(([k, x]) => [x, k])),
    taksit: Object.fromEntries(Object.entries(ids.taksit).map(([k, x]) => [x, k])),
    evrak: Object.fromEntries(Object.entries(ids.evrak).filter(([, x]) => x).map(([k, x]) => [typeof x === "object" ? x.id || JSON.stringify(x) : x, k])),
    banka: { ...ids.banka }, kart: { ...ids.kart }, kredi: { ...ids.kredi }, pos: { ...ids.pos },
    alt: { ...altHesap }, faturaNo: { ...faturaNo },
  };
  kayit.kalemsiz_iade = kalemsizIade.slice();
  (program.devirler ||= {})[v.ad || `devir-${program.olayNo}`] = kayit;
  const s0 = kayit.sonuclar[ana];
  if (!s0.ok) return { durum: "red", status: s0.status, kod: s0.kod, ileti: s0.ileti, devir: v.ad };
  const dur = s0.sonuc?.onDenetim?.durdurur || [];
  // SÜRÜCÜ BAKIMI 8 (kâhin bakımı 16 İ16-1 / 18 İ18-6: DEVIR_KDV_MAHSUBU `aylar`): KDV maddelerinin (mahsupsuz ay; mahsuptan sonra değişmiş ay) ayrıntısındaki aylar da yazılır —
  // karşılaştırıcı kod kümesiyle birlikte AY kümesini de kâhininkiyle karşılaştırır.
  const kdvAylari = [...new Set(dur.filter(x => /^kdv-mahsup-/.test(x.kod)).flatMap(x => (x.ayrinti || []).map(a => a.ay)).filter(Boolean))].sort();
  if (dur.length) return { durum: "red", status: 409, kod: dur.map(x => x.kod).join(","), ileti: dur.map(x => `${x.baslik}: ${x.metin}`).join(" | ").slice(0, 400), devir: v.ad, ...(kdvAylari.length ? { aylar: kdvAylari } : {}) };
  return devirUygula(v, ana);
}
// SÜRÜCÜ BAKIMI 10 (b) — DEVİR GERÇEKTEN UYGULANIR (2.5.5; önceki sürücü 2.5.1'de, program devri henüz uygulamazken yazılmıştı: devirden sonraki bütün olaylar "bekleyen" kalıyordu).
// Yol yöneticinin Yıl Sonu Devri düğmesininki: ön izleme → POST /api/admin/devir/uygula → iş biter → şirket 001'in takası program yeniden başlarken olur → aynı klasörle yeniden açılır.
// Yeni yıl dosyası canlı şirkettir (aynı kimlikler); K'ye kadarki faturalar arşivdedir: iadede `arsiv:<yıl>:<fatura>` başvurusu, bağda ekranın listesindeki devir kalemi kullanılır.
// Devri Yenile / Devri Geri Al bu sürücüde henüz yok: o olaydan sonrası yine "bekleyen".
const arsivFatura = {}; // kâhin fatura kimliği → { yil, id }
const FATURA_OLAYI = /^(satis_faturasi|alis_faturasi|satis_iade_faturasi|alis_iade_faturasi|esmm|gelen_smm)$/;
async function devirUygula(v, secenek) {
  const red = (status, kod, ileti) => ({ durum: "red", status, kod, ileti: String(ileti || "").slice(0, 400), devir: v.ad, not: "ön izleme kabul etti, UYGULAMA reddetti" });
  if (s.olaylar.some(x => ["gelir_tablosu", "bilanco", "degerleme"].includes(x.rapor))) await defterTuruYaz();
  const p = await onizleme(v.K, secenek);
  if (!p.ok) return red(p.status, p.kod, p.ileti);
  const r = await api("POST", "/api/admin/devir/uygula", { company: ONIZLEME_SIRKET, cutoff: v.K, option: SECENEK[secenek] || secenek, previewId: p.id }, "devir:uygula");
  if (!r.ok) return red(r.status, r.kod || "devir-uygula-red", r.ileti);
  let is = null;
  for (let i = 0; i < 4000; i += 1) {
    const j = await api("GET", `/api/admin/devir/uygula/${encodeURIComponent(r.data.id)}`, undefined, "devir:uygula-durum");
    if (j.data?.state !== "running") {
      is = j.data;
      break;
    }
    await new Promise(res => setTimeout(res, 30));
  }
  if (is?.state !== "done") return red(500, (is?.nedenler || []).map(x => x.kod).join(",") || "devir-uygula-durdu", (is?.nedenler || []).map(x => `${x.baslik || ""}: ${x.metin || x.ileti || ""}`).join(" | ") || JSON.stringify(is || {}).slice(0, 300));
  await server.app.close();
  server = await sunucuAc(program.saat);
  client = server.client();
  if ((await client.login("admin", ADMIN_PASSWORD)).status !== 200) throw new Error("devirden sonra giriş olmadı");
  saat(program.saat);
  if (WA.bagli) WA.bagli = false; // bağlantı yeni yıl dosyasında yeniden denetlenir
  const yil = v.K.slice(0, 4);
  for (const x of s.olaylar.slice(0, program.olayNo - 1)) {
    if (!FATURA_OLAYI.test(x.tur) || !x.id || !ids.olay[x.id] || arsivFatura[x.id]) continue;
    if ((await api("GET", `/api/workspace/invoices/${encodeURIComponent(ids.olay[x.id])}`, undefined, "devir:fatura")).status === 404) arsivFatura[x.id] = { yil, id: ids.olay[x.id] };
  }
  (program.yeni_yil ||= []).push({ no: program.olayNo, ad: v.ad || "", K: v.K, yil, saat: program.saat, uyarilar: (is.uyarilar || []).map(x => x.kod || x.baslik || "").slice(0, 10) });
  sonOkunan.deger = null; // devrin kendi farkı adım adım karşılaştırılmaz (yeni yıl dosyası); raporlar ve son durum kâhinin yeni yıl dosyasıyla karşılaştırılır
  return { durum: "devir", status: 200, devir: v.ad, not: "devir uygulandı; senaryo yeni yıl dosyasında sürer" };
}
/** Kapatılacak Fatura: canlı faturanın kimliği; arşivdeki faturada ekranın listesindeki devir kalemi (yoksa null). */
async function bagKimligi(fatura, cari, yon) {
  const a = arsivFatura[fatura];
  if (!a) return ids.olay[fatura] || "";
  const r = await api("GET", `/api/workspace/invoices?tab=all&status=issued&pay=open&side=${yon}&account=${encodeURIComponent(ids.cari[cari])}&limit=200`, undefined, "devir:kalemler");
  return (r.data?.devirKalemleri || []).find(x => String(x.id).endsWith(`kalem-inv:${a.id}`) && Number(x.remaining) > 0.004)?.id || null;
}
const asilKimligi = fatura => (arsivFatura[fatura] ? `arsiv:${arsivFatura[fatura].yil}:${arsivFatura[fatura].id}` : ids.olay[fatura]);
const devirGunu = o => (o.bugun ? o.bugun : program.saat > o.K ? program.saat : ertesiGun(o.K));

// ---------------------------------------------------------------- okuma
const paraMetni = metin => {
  if (typeof metin === "number") return Math.round(metin * 100);
  const t = String(metin ?? "").replace(/[₺\s]|TL/g, "").replace(/\u2212/g, "-");
  if (!/^-?[\d.]+(,\d+)?$/.test(t)) return null;
  return Math.round(Number(t.replace(/\./g, "").replace(",", ".")) * 100);
};
// Cari Mizanı (Rapor Merkezi "mizan") satırı → kâhin cari anahtarı (Cari No ile; aynı adlı iki cari ayrışır). Bakiye borç artı.
function cariMizani(rap) {
  const h = rap?.headers || [];
  const ix = ad => h.indexOf(ad);
  const out = {};
  for (const row of rap?.rows || []) {
    const c = program.cari_no[String(row[ix("Cari No")])];
    if (!c) continue;
    // Bakiye mutlak değerle yazılır; yönü "Durum" sütununda (Borçlu / Alacaklı / Kapalı): alacaklı eksi.
    const mutlak = paraMetni(row[ix("Bakiye")]);
    const b = mutlak === null ? null : /alacakl/i.test(String(row[ix("Durum")] || "")) ? -Math.abs(mutlak) : Math.abs(mutlak);
    out[c] = { devir: paraMetni(row[ix("Devir")]), borc: paraMetni(row[ix("Borç")]), alacak: paraMetni(row[ix("Alacak")]), bakiye: b, durum: row[ix("Durum")] };
  }
  return out;
}
// Programın durumu UFUK gününe kadar (to = ufuk): Ana Defter mizanı, Alt Hesap Mizanı, Cari Mizanı. Ufuk = şimdiye kadarki en büyük olay günü.
async function durum(etiket, ufuk = program.ufuk) {
  const q = `to=${ufuk}`;
  const led = await api("GET", `/api/workspace/ledger?${q}`, undefined, `oku:${etiket}`);
  const sub = await api("GET", `/api/workspace/bank/sub-trial?${q}`, undefined, `oku:${etiket}`);
  const cm = await rapor("mizan", { from: "2000-01-01", to: ufuk });
  const ana = {};
  for (const a of led.data?.trial?.accounts || []) if (kurus(a.balance)) ana[a.code] = kurus(a.balance);
  const alt = {};
  for (const r of sub.data?.rows || sub.data?.subs || sub.data?.trial || []) if (kurus(r.balance)) alt[r.sub] = kurus(r.balance);
  const cari = {};
  for (const [c, x] of Object.entries(cariMizani(cm))) if (x.bakiye) cari[c] = x.bakiye;
  return { ana, alt, cari, ok: led.ok && sub.ok && !cm.hata, dengeli: led.data?.trial?.balanced === true, mutabakat: led.data?.reconciliation?.ok === true };
}
async function altHesaplariOku() {
  const r = await api("GET", "/api/workspace/bank/accounts?status=all", undefined, "oku:alt");
  for (const a of r.data?.accounts || r.data || []) {
    const sub = a.glSub || a.gl_sub;
    if (!sub) continue;
    for (const [k, id] of Object.entries(ids.banka)) if (id === a.id) altHesap[sub] = `102.${k}`;
    for (const [k, id] of Object.entries(ids.kart)) if (id === a.id) altHesap[sub] = `309.${k}`;
    for (const [k, id] of Object.entries(ids.kredi)) if (id === a.id) altHesap[sub] = `300.${k}`;
  }
  const p = await api("GET", "/api/workspace/bank/pos?status=all", undefined, "oku:alt");
  for (const t of p.data?.pos || []) {
    const sub = t.glSub || t.gl_sub;
    for (const [k, id] of Object.entries(ids.pos)) if (id === t.id && sub) altHesap[sub] = `108.${posAdi(k)}`;
  }
}
const rapor = async (id, q) => {
  const r = await api("GET", `/api/workspace/report-center/${id}?${new URLSearchParams(q).toString()}`, undefined, `rapor:${id}`);
  return r.ok ? { headers: r.data?.headers, rows: r.data?.rows, footer: r.data?.footer, summary: r.data?.summary } : { hata: r.status, ileti: r.ileti };
};
// Senaryonun `defter_turu`'su (kâhin dili) ↔ programın Defter Türü (Fatura Ayarları › Firma Bilgisi; lib/book-type.mjs — yalnız mali tabloların Bilgi Amaçlı / serbest meslek dipnotunu
// değiştirir). İlk mali tablo okumasından ÖNCE bir kez (eski sürüm aşamasında bu ayar yok); SÜRÜCÜ BAKIMI 10: devir olan senaryoda devirden de önce — ayar arşivlenen yılın dosyasına da yazılsın
// (kullanıcı Defter Türü'nü firma bilgisiyle baştan girer). Sonuç `defter_turu` alanında.
async function defterTuruYaz() {
  if (program.defter_turu || !s.defter_turu) return;
  const kod = { bilanco: "balance", serbest_meslek: "professional", isletme: "operating" }[s.defter_turu] || null;
  const r = kod ? await api("PUT", "/api/workspace/invoices/settings", { bookType: kod }, "kurulum:defter-turu") : null;
  program.defter_turu = { senaryo: s.defter_turu, kod, status: r ? r.status : null, ...(r && !r.ok ? { ileti: r.ileti } : {}) };
}
async function raporOku(o) {
  const out = { tur: o.rapor, ad: o.ad, saat: program.saat };
  const bas = o.bas || "";
  const son = o.son || o.tarih || "";
  if (["mizan", "gelir_tablosu", "bilanco", "buyuk_defter", "yevmiye", "degerleme"].includes(o.rapor)) {
    const q = new URLSearchParams({ ...(bas ? { from: bas } : {}), ...(son ? { to: son } : {}) }).toString();
    const led = await api("GET", `/api/workspace/ledger?${q}`, undefined, `rapor:${o.rapor}`);
    out.mizan = (led.data?.trial?.accounts || []).map(a => ({ hesap: a.code, devir: kurus(a.opening), borc: kurus(a.debit), alacak: kurus(a.credit), bakiye: kurus(a.balance) }));
    out.mizan_toplam = led.data?.trial?.totals ? { borc: kurus(led.data.trial.totals.debit), alacak: kurus(led.data.trial.totals.credit) } : null;
    out.dengeli = led.data?.trial?.balanced === true;
    out.mutabakat = led.data?.reconciliation || null;
    const sub = await api("GET", `/api/workspace/bank/sub-trial?${q}`, undefined, `rapor:${o.rapor}`);
    out.alt = (sub.data?.rows || sub.data?.subs || sub.data?.trial || []).map(r => ({ alt: r.sub, hesap: r.account, devir: kurus(r.opening), borc: kurus(r.debit), alacak: kurus(r.credit), bakiye: kurus(r.balance) }));
    // Cari Mizanı (cari boyutu): Rapor Merkezi "mizan".
    out.cari_mizani = await rapor("mizan", { from: bas || "2000-01-01", ...(son ? { to: son } : {}) });
  }
  // SÜRÜCÜ BAKIMI 9: KDV Özeti (Beyanname Hazırlığı), tek ay — özetin Hesaplanan KDV (391) ve İndirilecek KDV (191) satırları (ekrandaki yazısı; mahsup fişleri hariç). Satır yoksa null (ders 4).
  if (o.rapor === "kdv_ozeti") {
    const ayinSonu = new Date(Date.UTC(Number(o.ay.slice(0, 4)), Number(o.ay.slice(5, 7)), 0)).toISOString().slice(0, 10);
    const r = await rapor("kdv-ozeti", { from: `${o.ay}-01`, to: ayinSonu });
    const satir = kod => (r.summary || []).find(x => String(x[0]).includes(`(${kod})`))?.[1];
    out.kdv = { ay: o.ay, hesaplanan: satir("391") ?? null, indirilecek: satir("191") ?? null, ...(r.hata ? { hata: r.hata, ileti: r.ileti } : {}) };
  }
  if (o.rapor === "yevmiye") out.yevmiye = await rapor("yevmiye", { ...(bas ? { from: bas } : {}), ...(son ? { to: son } : {}) });
  if (o.rapor === "buyuk_defter") out.buyuk_defter_yok = "Büyük Defter (hesap ekstresi) programda yok — Ç6";
  if (o.rapor === "degerleme") out.stok = await rapor("stok-durumu", {});
  // Ç6-ÖN (2.5.2; iş listesi A 18): mali tablolar programın Ç6-HESAP okuma uçlarından (ekransız; server/routes/financial-statements.mjs). Ham yanıt YENİ `mali` alanında —
  // yukarıdaki eski okumalar DEĞİŞMEZ (gerileme). Karşılaştırma mali_karsilastir.py; ürün kimliği → kâhin anahtarı `urun_kimlik`.
  const mali = async yol => {
    await defterTuruYaz();
    const r = await api("GET", `/api/workspace/financial-statements/${yol}`, undefined, `rapor:mali-${o.rapor}`);
    return r.ok ? r.data : { hata: r.status, kod: r.kod, ileti: r.ileti };
  };
  if (o.rapor === "gelir_tablosu") out.mali = await mali(`income-statement?${new URLSearchParams({ from: bas, to: son }).toString()}`);
  if (o.rapor === "bilanco") out.mali = await mali(`balance-sheet?${new URLSearchParams({ date: son }).toString()}`);
  if (o.rapor === "degerleme") out.mali = await mali(`stock-valuation?${new URLSearchParams({ date: son }).toString()}`);
  if (out.mali) program.urun_kimlik = Object.fromEntries(Object.entries(ids.urun).map(([k, id]) => [id, k]));
  // Ç6-ÖN: kalemsiz iadenin programda stoğa dönen miktarı bu ana kadar (değere bağlı mali satırlar ÖLÇÜLEMEDİ — devir karşılaştırmasının §0.4 sınırının aynısı).
  if (out.mali) out.kalemsiz_iade = kalemsizIade.slice();
  // ---- B1 / Tek Yükümlülük Kuyruğu raporları (kâhin bakımı 1–2). Programın BUGÜNKÜ okumaları; "bugün" = raporun günü (sahte saat). Geçmiş günlü
  // raporda (o.tarih < o ana kadarki en büyük olay günü) program sonradan girilmiş kayıtları da görür — `gecmis_gunlu` işareti (karşılaştırıcı yazar).
  const cariKart = async c => {
    const cid = ids.cari[c];
    if (!cid) return null;
    const r = await api("GET", `/api/workspace/accounts/${cid}`, undefined, `rapor:${o.rapor}`);
    const a = r.data?.account || r.data || {};
    // 2.5.0 Ç5-B (sürücü eşlemesi): cari kartının "Gecikmiş Borç"u = totals.overdueDebt (Tek Yükümlülük Kuyruğu); totals.overdue ESKİ anlamda (açık taksit kartlarının gecikmişi — WhatsApp Ç5-C'ye kadar).
    return { gecikmis: kurus(a.totals?.overdueDebt ?? a.totals?.overdue), gecikmis_sayi: Number(a.totals?.overdueDebtCount ?? a.totals?.overdueCount) || 0, bakiye: kurus(a.totals?.balance), supheli: a.doubtful ? { kalan: Number(a.doubtful.remainingMinor ?? a.doubtful.openMinor ?? 0) || 0, sayi: Number(a.doubtful.count) || 0 } : null, kartlar: (a.plans || []).map(p => ({ id: p.id, durum: p.status, gecikmis: kurus(p.totals?.overdue) })) };
  };
  if (["gecikmis", "acik_faturalar", "acik_kalemler", "kartlar", "kilit_bag_notu"].includes(o.rapor)) {
    out.cari = o.cari;
    out.cari_kart = await cariKart(o.cari);
  }
  if (o.rapor === "gecikmis_tumu") {
    out.cariler = {};
    for (const c of Object.keys(s.cariler || {})) out.cariler[c] = await cariKart(c);
  }
  if (o.rapor === "hatirlatma") {
    // alicilar: ELLE gönderim listesi (POST /whatsapp/targets, bağlantı gerektirmez) — tutarlar buradan. Kimin otomatik listede olduğu ise aşağıdaki önizlemeden (BAKIM 14).
    const r = await api("POST", "/api/workspace/whatsapp/targets", { kind: "message", all: true, status: "all" }, "rapor:hatirlatma");
    out.alicilar = r.ok ? Object.fromEntries((r.data?.recipients || []).map(x => [program.cari_kimlik[x.id] || x.id, { gecikmis: kurus(x.overdue?.amount), bakiye: kurus(x.balance), gecerli: x.valid, neden: x.reason || "" }])) : { hata: r.status, ileti: r.ileti };
    if (graph && !server.eski && !WA.bagli) WA.bagli = (await api("PUT", "/api/workspace/whatsapp/connection", { phoneNumberId: WA.phoneNumberId, wabaId: WA.wabaId, token: WA.token }, "rapor:hatirlatma")).ok;
    const p = WA.bagli ? await api("POST", "/api/workspace/whatsapp/batches/preview", { kind: "reminder", all: true, status: "all" }, "rapor:hatirlatma") : null;
    out.otomatik = p?.ok
      ? Object.fromEntries((p.data?.people || []).map(x => [program.cari_kimlik[x.id] || x.id, { neden: x.skip || "", etiketler: x.labels || [] }]))
      : { hata: p?.status || "bağlantı yok", ileti: p?.ileti || "" };
  }
  if (o.rapor === "acik_faturalar" || o.rapor === "acik_kalemler" || o.rapor === "gecikmis") {
    const af = await rapor("acik-faturalar", {});
    const h = af.headers || [];
    const ix = ad => h.indexOf(ad);
    // Satır → kâhin faturası (belge numarasıyla; aynı adlı iki cari ayrışır). Kalan: satış tarafı +, alış tarafı − (kâhin acik_faturalar işareti).
    out.acik_faturalar = (af.rows || []).map(row => ({ fatura: faturaNo[row[ix("Fatura No")]] || `?${row[ix("Fatura No")]}`, taraf: row[ix("Taraf")], kalan: (/borç|alış/i.test(String(row[ix("Taraf")])) ? -1 : 1) * Math.abs(paraMetni(row[ix("Kalan")]) || 0), vade: gunIso(row[ix("Vade")]), tarih: gunIso(row[ix("Fatura Tarihi")]) }));
    out.acik_faturalar_ham = { headers: h, satir: (af.rows || []).length };
  }
  if (o.rapor === "kartlar") {
    out.kartlar = {};
    for (const [k, pid] of Object.entries(ids.taksit)) {
      const tanim = s.olaylar.find(x => x.id === k && (x.tur === "taksit_karti" || x.tur === "taksit_excel"));
      if (!tanim || (excelCari[k] || tanim.cari) !== o.cari) continue;   // SÜRÜCÜ BAKIMI 5: Excel kartı programın eşlediği cariyle
      const r = await api("GET", `/api/workspace/plans/${pid}`, undefined, "rapor:kartlar");
      if (!r.ok) {
        out.kartlar[k] = { yok: r.status, ileti: r.ileti };
        continue;
      }
      out.kartlar[k] = { kapali: r.data?.status === "closed", durum: r.data?.status, taksitler: (r.data?.items || []).map(it => ({ vade: it.dueDate, tutar: kurus(it.amount), kalan: kurus(it.remaining) })) };
    }
  }
  if (o.rapor === "kaynak_durumu") {
    const kaynak = s.olaylar.find(x => x.id === o.kaynak);
    const id = ids.olay[o.kaynak];
    if (!kaynak || !id) out.durum = { yok: true };
    else if (/faturasi|esmm|smm|taslak/.test(kaynak.tur)) {
      const r = await api("GET", `/api/workspace/invoices/${id}`, undefined, "rapor:kaynak");
      out.durum = r.ok ? { status: r.data?.status, statusLabel: r.data?.statusLabel } : { yok: r.status, ileti: r.ileti };
    } else if (kaynak.tur === "tahsilat" || kaynak.tur === "odeme") {
      const r = await api("GET", `/api/workspace/accounts/${ids.cari[kaynak.cari]}`, undefined, "rapor:kaynak");
      out.durum = { satir_var: (r.data?.entries || []).some(e => e.id === id) };
    } else if (kaynak.tur === "kasa_giris" || kaynak.tur === "kasa_cikis") {
      // Ç5-K (s70 S20 Silinenler'den geri yükleme): Kasa satırı Kasa penceresinde (bütün tarihler) var mı.
      const r = await api("GET", "/api/workspace/cash", undefined, "rapor:kaynak");
      out.durum = { satir_var: (r.data?.entries || []).some(e => e.id === id) };
    } else out.durum = { eslenmedi: kaynak.tur };
  }
  if (o.rapor === "mutabakat_uyarilari") {
    // Ç5-K (S20 = A): Mutabakat Testi'nin "Kasa Açılışından Önce Tarihli Hareket" uyarısı (cash:before-opening; satırlar program kimliğiyle — karşılaştırıcı kâhin
    // kimliğine olay_kimlik ile çevirir).
    const r = await api("GET", "/api/workspace/ledger/integrity", undefined, "rapor:mutabakat_uyarilari");
    const c = (r.data?.checks || []).find(x => x.code === "cash:before-opening");
    out.uyarilar = c ? { acilis: c.opening || "", sayi: c.count || 0, satirlar: c.items || [] } : null;
    out.olay_kimlik = { ...ids.olay };
  }
  if (o.rapor === "kural_farki") {
    // Ç3: "Kural Değişikliği Farkı (Kilitli Dönem)" — donmuş defter ↔ güncel türetme (Mutabakat Testi tam taraması; ledger:rule-diff).
    const r = await api("GET", "/api/workspace/ledger/integrity", undefined, "rapor:kural_farki");
    out.denetimler = (r.data?.checks || r.data?.extra || []).filter(x => /^ledger:/.test(x.code || "")).map(x => ({ code: x.code, ok: x.ok, count: x.count, breakdown: x.breakdown || [] }));
    // SÜRÜCÜ BAKIMI 3: kâhinin `kural_farki` raporu fiş yazıldıktan SONRAKİ kalan farktır (README bakım 8 W18: "fiş yazıldıktan sonra kural_farki yalnız alt defter farkını
    // gösterir"). Mutabakat Testi'nin ledger:rule-diff'i ham donmuş ↔ güncel farkıdır (yazılmış fişi düşmez) → programın karşılığı Kural Farkı Düzeltme penceresinin ön
    // izlemesi: düzeltilmemiş kalan satırlar (lines) + fişle düzeltilmeyen alt defter farkı (excluded).
    const d = await api("GET", "/api/admin/ledger/rule-diff-correction", undefined, "rapor:kural_farki");
    out.duzeltme = d.ok ? { lines: (d.data?.lines || []).map(l => ({ account: l.account, sub: l.sub || "", debit: l.debit, credit: l.credit })), excluded: (d.data?.excluded || []).map(x => ({ account: x.account, sub: x.sub || "", party: x.party || "", minor: x.minor })), code: d.data?.code || "", disabled: Boolean(d.data?.disabled), vouchers: (d.data?.vouchers || []).map(v => v.noText) } : { hata: d.status, ileti: d.ileti };
  }
  return out;
}
const gunIso = metin => {
  const m = String(metin || "").match(/^(\d{2})\.(\d{2})\.(\d{4})$/);
  return m ? `${m[3]}-${m[2]}-${m[1]}` : String(metin || "");
};

// ---------------------------------------------------------------- akış
const sonOkunan = { deger: null };
try {
  if ((await client.login("admin", ADMIN_PASSWORD)).status !== 200) throw new Error("giriş olmadı");
  saat(ilkTarih);
  program.saat = ilkTarih;
  await kur("banka-kurulum-gec", "POST", "/api/workspace/bank/setup/dismiss", {});
  await kur("eksi-politika", "PUT", "/api/admin/negative-policy", { cash: "off" });
  await kur("benzer-uyari-kapali", "PUT", "/api/workspace/bank/settings", { values: { similar: { enabled: false } } });
  // Tanımlar: açılış olayıyla gelmeyen cari ve ürün baştan açılır; açılışlı olanlar açılış olayında (Açılış Bakiyesi / açılış stoku işareti).
  const acilisliCari = new Set(s.olaylar.filter(o => o.tur === "cari_acilis").map(o => o.cari));
  for (const c of Object.keys(s.cariler || {})) if (!acilisliCari.has(c)) await cariAc(c);
  const acilisliUrun = new Set(s.olaylar.filter(o => o.tur === "stok_acilis").flatMap(o => o.kalemler.map(x => x.urun)));
  for (const u of Object.keys(s.urunler || {})) if (!acilisliUrun.has(u)) await urunAc(u);
  loop.enable();
  program.ufuk = ilkTarih;
  if (ADIM) sonOkunan.deger = await durum("baslangic");
  program.baslangic = sonOkunan.deger;
  // Saat TEK YÖNLÜ ilerler (kullanıcı geçmiş tarihli kaydı bugünden girer): saat = max(saat, olay günü). Okuma ufku = saat.
  // Gün değişince önce "gun" adımı: bankaya geçen POS kalemleri (gün sonu) + ufka giren ileri tarihli maddeler (valörlü transfer …).
  const ilerle = async (gun, no) => {
    if (!gun || gun <= program.saat) return;
    saat(gun);
    const onceki = program.saat;
    program.saat = gun;
    program.ufuk = gun;
    const st = await api("POST", "/api/workspace/bank/settle", {}, "pos-gun-sonu");
    if (ADIM) {
      const d = await durum(`gun:${no}`);
      const delta = fark(sonOkunan.deger, d);
      olaylar.push({ no: `${no}g`, tur: "gun", tarih: gun, onceki, durum: "yapildi", settled: st.data?.settled || 0, delta, ...(server.eski ? { surum: server.eski } : {}) });
      sonOkunan.deger = d;
    }
  };
  // SÜRÜCÜ BAKIMI 3 (B5 — s91): ardışık Excel taksit yüklemeleri (aralarında başka olay yok) YÜKLEME ANI sırasıyla koşulur — kâhinin listesinde yükleme anları geriye gidebilir
  // (TE1 09.03 22:30Z, sonra TE2 / TE3 05.03); sahte saat geri alınmaz (geri alınınca program 500 gate-equivalence 'dates:future:plan_entries' veriyordu — gerçek kullanımda saat
  // ileri akar). Bağımsız olaylar (ayrı cariler); karşılaştırıcı kâhini programın sırasıyla uygular (P.olaylar sırası).
  const sira = [...s.olaylar.keys()];
  for (let a = 0; a < sira.length; ) {
    let b = a;
    while (b < sira.length && s.olaylar[sira[b]].tur === "taksit_excel" && s.olaylar[sira[b]].yukleme_ani) b += 1;
    if (b - a > 1) sira.splice(a, b - a, ...sira.slice(a, b).sort((x, y) => Date.parse(s.olaylar[x].yukleme_ani) - Date.parse(s.olaylar[y].yukleme_ani)));
    a = Math.max(b, a + 1);
  }
  // SÜRÜCÜ BAKIMI 4 (kâhin bakımı 13 A7 s104 / Ü19: 'F2 / P2 / KA aynı yedekten'): geri yüklenen yedekte bulunan kayıtların GİRİŞ sırası yedeğin içeriğini değiştirmez
  // (README senaryo dili `yedekten`: 'kayıt geri yüklenen yedekte / eski sürüm verisinde vardı — veri aynen'). Eski sürüm (v2.4.9) Kasa açılışını ilk Kasa hareketinden SONRA
  // tarihli kabul etmez (409 cash-opening-after-first); açılış önce girilir, sonra açılıştan önce tarihli hareket (eski sürümde S12 yok) — yedekteki veri aynı.
  // Yalnız eski sürüm aşamasında (olay no ≤ SON_YEDEK) ve yalnız kesintisiz `yedekten` bloğunun içinde; karşılaştırıcı kâhini programın sırasıyla uygular (yedekten olayda
  // kâhin S12 / R8 uygulamaz).
  if (SON_YEDEK) {
    for (let p = 0; p < sira.length; p += 1) {
      const o = s.olaylar[sira[p]];
      if (!(o.tur === "kasa_acilis" && o.yedekten && sira[p] + 1 <= SON_YEDEK)) continue;
      let q = p;
      while (q > 0 && s.olaylar[sira[q - 1]].yedekten) q -= 1;
      if (q < p) sira.splice(q, 0, ...sira.splice(p, 1));
    }
  }
  // Eski sürümden sınanan programa geçiş: eski sürüm aşamasının (olay no ≤ SON_YEDEK) programdaki SON olayından sonra (sıra değişse de).
  const SON_ESKI = SON_YEDEK ? [...sira].reverse().find(i => i + 1 <= SON_YEDEK) + 1 : 0;
  for (const i of sira) {
    const o = s.olaylar[i];
    const no = i + 1;
    const kayit = { no, tur: o.tur, ...(o.id ? { id: o.id } : {}), ...(o.tarih ? { tarih: o.tarih } : {}) };
    if (program.devirKapanis) {
      // SÜRÜCÜ BAKIMI 6: program ön izlemeyi kabul etti — devirden SONRAKİ olay (B) uygulanmaz (program devri uygulamıyor); sessiz geçmez, karşılaştırıcı U (kural kimliği + paket).
      olaylar.push({ ...kayit, ...(o.ad ? { ad: o.ad } : {}), ...(o.rapor ? { rapor: o.rapor, dosya: o.dosya || "canli" } : {}), durum: "bekleyen", devir: program.devirKapanis.ad, neden: `olay ${program.devirKapanis.no}'den sonra ('${program.devirKapanis.ad}'): Devri Yenile / Devri Geri Al sürücüde yok` });
      continue;
    }
    if (program.yeni_yil && (o.tur === "devri_yenile" || o.tur === "devri_geri_al")) {
      program.devirKapanis = { no, ad: program.yeni_yil.at(-1).ad };
      olaylar.push({ ...kayit, durum: "bekleyen", devir: program.devirKapanis.ad, neden: `${o.tur}: sürücü henüz uygulamıyor (sonraki olaylar bekleyen)` });
      continue;
    }
    if (o.tur === "rapor") {
      const arsiv = program.yeni_yil && /^arsiv/.test(o.dosya || "") ? program.yeni_yil.at(o.dosya.includes(":") ? Number(o.dosya.split(":")[1]) : -1) : null;
      if (arsiv) {
        arsivYili = arsiv.yil;
        try {
          program.raporlar[o.ad] = { no, ...(await raporOku(o)), dosya: o.dosya };
        } finally {
          arsivYili = "";
        }
        kayit.durum = "rapor";
        olaylar.push(kayit);
        continue;
      }
      const gun = o.tarih || o.son || program.saat;
      const enBuyukGun = program.saat;
      await ilerle(gun, no);
      if (["gecikmis", "gecikmis_tumu", "hatirlatma", "acik_faturalar", "acik_kalemler", "kartlar", "kilit_bag_notu"].includes(o.rapor)) {
        // Gecikmiş / açık kalem raporları: programın "bugün"ü raporun günü (geçmiş günse saat geçici olarak geri alınır; program yine de o ana kadar
        // girilmiş BÜTÜN kayıtları görür — kâhin yalnız ≤ rapor günü olayları sayar → gecmis_gunlu).
        saat(o.tarih);
        program.raporlar[o.ad] = { no, ...(await raporOku(o)), dosya: o.dosya || "canli", ...(o.tarih < enBuyukGun ? { gecmis_gunlu: enBuyukGun } : {}) };
        saat(program.saat);
      } else program.raporlar[o.ad] = { no, ...(await raporOku(o)), dosya: o.dosya || "canli" };
      kayit.durum = "rapor";
      olaylar.push(kayit);
      continue;
    }
    // KDV Mahsup Fişi ay bitmeden yapılamaz (program 409 vat-offset-blocked): olayın günü yok → saat ayın ertesi gününe (kullanıcı ay bitince yapar).
    // SÜRÜCÜ BAKIMI 3: Kural Farkı Düzeltme Fişi kilit + 1'e yazılır ve ileri tarihli fiş yazılmaz (routes/ledger.mjs rule-diff-lock-today) → saat en az kilit + 1 (kullanıcı
    // fişi kilidin ertesi günü ya da sonra yazar; kâhinin fişi de kilit + 1 tarihli).
    // SÜRÜCÜ BAKIMI 3 (B5 — s91): Excel taksit kartının `yukleme_ani` (içe aktarma anı, UTC damgası) — kullanıcı dosyayı o anda yükler; program KG-5 maddesini o anın
    // İstanbul yerel gününe yazar. Saat önce o günün olağan saatine ilerler, içe aktarma tam o anda yapılır. Önceki sürücü olayın Kayıt Tarihi'nde yüklüyordu.
    const yuklemeGunu = o.tur === "taksit_excel" && o.yukleme_ani ? new Date(Date.parse(o.yukleme_ani) + 3 * 3600000).toISOString().slice(0, 10) : "";
    // SÜRÜCÜ BAKIMI 8 (s175): iade belgesinin Düzenle'si yeni tarihi ileri alıyorsa kullanıcı düzenlemeyi o gün ya da sonra yapar (program ileri tarihli belgeyi
    // date-future ile reddeder). Yalnız iade Düzenle'si (bakım 8'in yeni eşlemesi) — diğer Düzenle'lerin saati değişmez (gerileme sınırı).
    const duzIade = o.tur === "duzenle" && /_iade_faturasi$/.test(s.olaylar.find(x => x.id === o.kaynak)?.tur || "") ? o.degisiklik?.tarih || "" : "";
    await ilerle(o.tur === "kdv_mahsup" ? ertesiAy(o.ay) : o.tur === "kural_farki_duzelt" && program.kilit ? ertesiGun(program.kilit) : o.tur === "devir" ? devirGunu(o) : o.tur === "kdv_sirayla_mahsup" ? o.bugun : duzIade || yuklemeGunu || o.tarih, no);
    // SÜRÜCÜ BAKIMI 7 (s140 saat dilimi farkı — rapor §3): kâhinin yükleme anı İSTANBUL DUVAR SAATİDİR (README K-D 2 KD2-4: yükleme günü İstanbul yerel günü). Önceki sürücü sahte
    // saati o ANA (mutlak) kuruyordu: TZ=UTC sürecinde 01.01.2027 00:30 İstanbul = 31.12.2026 21:30 UTC → programın "bugün"ü 31.12.2026, Excel'in Kayıt Tarihi (01.01.2027) kullanıcının
    // GELECEĞİ olur ve program Kayıt Tarihi'ni bugüne çeker (routes/plans.mjs scheduledStart) — kart eski yıla düşer (yalnız UTC'de). Sürücü öbür olaylarda da günü yerel duvar
    // saatiyle kurar (olay günü = yerel öğlen); yükleme anı da her saat diliminde AYNI duvar saatine (sürecin yerel saati) kurulur — Europe/Istanbul'da önceki davranışla bayt bayt aynı.
    if (yuklemeGunu) saat(istanbulDuvar(o.yukleme_ani));
    const t0 = performance.now();
    let r;
    program.olayNo = no;
    program.olayTarihi = o.tarih || program.saat;
    try {
      r = await uygula(o, no);
      if (listedeYok) {
        r.fatura_listede_yok = listedeYok;
        listedeYok = "";
      }
    } catch (e) {
      r = { durum: "surucu_hatasi", ileti: String(e?.stack || e).slice(0, 600) };
    }
    if (yuklemeGunu) saat(program.saat);
    Object.assign(kayit, r, { ms: Math.round(performance.now() - t0), saat: program.saat }, server.eski ? { surum: server.eski } : {}, yuklemeGunu ? { yukleme_ani: o.yukleme_ani } : {});
    if (ADIM && r.durum === "devir" && program.yeni_yil?.at(-1)?.no === no) sonOkunan.deger = await durum(`devir:${no}`);
    if (ADIM && (r.durum === "yapildi" || r.durum === "red" || r.durum === "faturada")) {
      const d = await durum(`olay:${no}`);
      kayit.delta = fark(sonOkunan.deger, d);
      kayit.dengeli = d.dengeli;
      kayit.mutabakat = d.mutabakat;
      sonOkunan.deger = d;
    }
    olaylar.push(kayit);
    if (server.eski && no === SON_ESKI) {
      // Eski sürüm kapanır, sınanan program aynı veri klasörüyle açılır (göç); saat kaldığı yerden.
      await server.app.close();
      server = await sunucuAc();
      client = server.client();
      if ((await client.login("admin", ADMIN_PASSWORD)).status !== 200) throw new Error("göçten sonra giriş olmadı");
      saat(program.saat);
      program.gecis = { no, eski: ESKI_SURUM };
      // SÜRÜCÜ BAKIMI 3: göçün kendi farkı (eski sürümün 2.4.9 türetmesi → sınanan programın türetmesi; ör. açılışlar 500 → 519) ayrı "gun" adımı olarak yazılır — önceki
      // sürücü okumayı yeniden başlatıyordu (fark kayboluyordu; BUGÜN görünümünün 519 → 500 dönüşümü bunu örtüyordu). Eski sürüm adımları (kayıtta `surum`) karşılaştırıcıda
      // KARŞILAŞTIRILMAZ (okuma eski programın); karşılaştırma bu göç adımından başlar.
      const donma = await donmaBekle(`gecis:${no}`);
      if (ADIM) {
        const d = await durum(`gecis:${no}`);
        olaylar.push({ no: `${no}g`, tur: "gun", tarih: program.saat, onceki: program.saat, durum: "yapildi", gecis: ESKI_SURUM, donma, delta: fark(sonOkunan.deger, d) });
        sonOkunan.deger = d;
      }
    }
  }
  await api("POST", "/api/workspace/bank/settle", {}, "pos-gun-sonu");
  await altHesaplariOku();
  program.son = await durum("son");
  program.son_tum = await durum("son-tum", "9999-12-31");
  const mt = await api("GET", "/api/workspace/ledger/integrity", undefined, "oku:integrity");
  // Ç5-K (S20 = A): düzey UYARI ("Kasa Açılışından Önce Tarihli Hareket" gibi; severity warning) Mutabakat Testi'ni geçersiz kılmaz — uyarı kâhinin beklentisidir
  // (mutabakat_uyarilari raporunda ayrıca karşılaştırılır); uyarı dışı her sapma kırmızı kalır.
  program.mutabakat_testi = mt.data ? mt.data.ok === true || (Array.isArray(mt.data.failures) && mt.data.failures.every(x => x.severity === "warning")) : null;
  program.mutabakat_testi_uyarilari = (mt.data?.failures || []).filter(x => x.severity === "warning").map(x => `${x.code}:${x.count ?? ""}`);
  // Tutmayan denetimler + Ç3 donmuş defter denetimleri (ledger:snapshot / ledger:rule-diff: donmuş = güncel türetme mi — madde madde, tam taramada).
  program.mutabakat_denetimleri = (mt.data?.checks || []).filter(x => !x.ok || /^ledger:/.test(x.code || "")).map(x => ({ code: x.code, name: x.name, ok: x.ok, ...(x.count !== undefined ? { count: x.count } : {}), ...(x.breakdown ? { breakdown: x.breakdown } : {}), ...(x.sample ? { sample: x.sample } : {}) }));
  program.mutabakat_kodlari = (mt.data?.checks || []).map(x => `${x.code}:${x.ok ? 1 : 0}`);
  const kl = await api("GET", "/api/workspace/ledger/lock", undefined, "oku:kilit");
  program.kilit_son = kl.ok ? { lockedUntil: kl.data?.lockedUntil || "", frozenThrough: kl.data?.frozenThrough ?? null } : null;
} finally {
  loop.disable();
  program.olcum = {
    olay_dongusu_en_cok_ms: Math.round(loop.max / 1e6),
    olay_dongusu_p99_ms: Math.round(loop.percentile(99) / 1e6),
    istek_sayisi: sureler.length,
    istekler: Object.values(
      sureler.reduce((acc, x) => {
        const k = `${x.method} ${x.url}`;
        const a = (acc[k] ||= { istek: k, sayi: 0, toplam_ms: 0, en_cok_ms: 0 });
        a.sayi += 1;
        a.toplam_ms += x.ms;
        a.en_cok_ms = Math.max(a.en_cok_ms, x.ms);
        return acc;
      }, {}),
    ).map(a => ({ ...a, toplam_ms: Math.round(a.toplam_ms), en_cok_ms: Math.round(a.en_cok_ms) })).sort((a, b) => b.toplam_ms - a.toplam_ms),
  };
  await server.app.close();
  await graph?.close();
}

function fark(a, b) {
  if (!a || !b) return null;
  const out = {};
  for (const alan of ["ana", "alt", "cari"]) {
    const d = {};
    for (const k of new Set([...Object.keys(a[alan] || {}), ...Object.keys(b[alan] || {})])) {
      const x = (b[alan]?.[k] || 0) - (a[alan]?.[k] || 0);
      if (x) d[k] = x;
    }
    out[alan] = d;
  }
  return out;
}

writeFileSync(CIKTI, JSON.stringify(program, null, 1));
writeFileSync(CIKTI.replace(/\.json$/, ".api.json"), JSON.stringify(gunluk, null, 1));
const say = d => olaylar.filter(x => x.durum === d).length;
console.log(`${s.ad} [TZ=${process.env.TZ || "-"}]: ${olaylar.length} olay · yapıldı ${say("yapildi")} · red ${say("red")} · api_yok ${say("api_yok")} · uygulanmadı ${say("uygulanmadi")} · sürücü hatası ${say("surucu_hatasi")} · olay döngüsü en çok ${program.olcum.olay_dongusu_en_cok_ms} ms`);
process.exitCode = say("surucu_hatasi") ? 1 : 0;
