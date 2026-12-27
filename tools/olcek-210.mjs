// Ölçek testi (v2.1.0 son doğrulaması; docs/BANKA-MODULU-PLAN.md §10.7 / Aşama 16; CLAUDE.md "ÖLÇEK: temel sürümde son adayda bir kez 10 ve 20
// eşzamanlı kullanıcı, 100.000 para satırı, 2 şirket, yedekleme sırasında yük (sunucu + ekran)"; kullanıcı 05.10.2026: "ölçümü sadece koddan
// yapma, arayüz kaldırıyor mu ona da bak"). Ürün kodu DEĞİŞMEZ; bu yalnız ölçüm aracıdır.
//
// 2.5.5 (30 kullanıcı, 1.000.000 satır): veri üretimi tools/olcek-veri.mjs'e (parçalı, süre bütçeli, durup sürebilen), tek kullanıcılı ölçümler
// tools/olcek-olcum.mjs'e, ortak parça tools/olcek-ortak.mjs'e ayrıldı; bu dosya YÜK aşamasıdır. Tasarım: docs/devir/2.5.5-DEVAM/olcek-tasarim.md.
//
// 1) VERİ (programın KENDİ ürettiği veri): gerçek sunucu (bu dalın kodu, gerçek dosya veri tabanı) gerçek HTTP API'si üzerinden mutabakat motoruyla
//    (test/mutabakat/motor.mjs: cari, Kasa, stok, taksit, fatura — peşin/vadeli/taksitli/iade/iptal —, çek/senet, banka hesapları, Banka Fişleri,
//    bankalar arası transfer, kurumsal kart; 365 günlük zaman çizelgesi) iki şirkette sürülür. Kopyalama YOK: her satır bir API isteğinin
//    sonucudur. Motor koşu sonunda programı kendi BAĞIMSIZ modeliyle karşılaştırır (uyuşmazlık = veri reddedilir). Sahte saat (sabit iş
//    günü, 06.00'dan akar; ders 22: koşu gece yarısını geçemez).
// 2) YÜK: sunucu AYRI süreçte (yük üreticisi ve tarayıcı sunucunun iş parçacığını paylaşmasın) üretim ayarlarıyla açılır; veri her düzey için
//    taze kopyadan. U eşzamanlı personel (sayı sınırsız; her biri kendi oturumu, rol Muhasebe, iki şirkette yetkili; %80 001, %20 002) gerçekçi karışımla
//    çalışır (aşağıdaki 2.5.6 düzeni): cari tahsilat (nakit / havale + hesap), cari ödeme (nakit), peşin satış faturası, Banka Fişi (masraf), bankalar arası transfer,
//    rapor açma (Banka Bakiye / Banka Hareket / Banka ve POS Hareketleri), cari arama, Banka Hareketleri listesi. Bekleme her işlem arasında
//    0,5–1,5 sn (yoğun ofis). Aynı sırada: otomatik yedek (zamanlayıcının bir turu, app.runDueBackups) ve elle "Şimdi Yedek Al — Tüm Şirketler"
//    (POST /api/admin/backups). Chromium'da 3 gerçek pencere (ayrı personel): Cari araması (tuş → harf, son tuş → sonuç), Banka → Hareketler
//    (açılış, hesap süzgeci, Daha Fazla, ekrandan + Masraf Kaydet → listede görünme, başkasının kaydı açık listede görünme), Raporlar → Banka
//    Bakiye Raporu (ön izleme + PDF + Excel); her pencerede uzun görev (donma) toplamı ve JS belleği.
// 3) SONUÇ: her işlem türünde p50/p95/en çok, durum kodları (beklenen 409'lar ayrı), sunucunun olay döngüsü gecikmesi, yedek süresi + her yedek
//    dosyasında integrity_check, sonunda Mutabakat Testi (GET /ledger/integrity) iki şirkette, para toplamları BAĞIMSIZ hesapla: önce = motorun
//    bağımsız modeli (koşu sonunda programla kuruşu kuruşuna aynı), sonra = önce + yük üreticisinin kendi defteri (yalnız 200 dönen yazımlar).
//
// 2.5.6 düzeni (kullanıcı 25.12.2026; docs/devir/2.5.5-DEVAM/SON-ADAY.md madde 22 EKİ) — yük dört aşamadır, hepsi aynı açık sunucuda sırayla:
//   insan   : asıl sonuç. Bir iş 20–40 sn (ortası 30 sn); iş tek istek değil, kullanıcının yoludur (Cari penceresi → kart → doldur → Kaydet → yenileme) ve kişinin beklediği
//             sürelerin TOPLAMIYLA sayılır. Raporun payı küçüktür: aç → 1–3 dk incele → PDF ya da Excel; dönem bugün / bu ay / bu yıl karışık. Biri kaydedince öbürlerinin
//             açık penceresi yenilenir. Yedekler bu aşamada alınır. Tarayıcı AÇIK DEĞİLDİR (30 kişi ayrı bilgisayardadır; ekran çizimi ana makineye yük olmaz).
//   ayniAnda: 30 kişi aynı anda tahsilat kaydeder, sonra 30 kişi aynı anda rapor açar.
//   sinir   : SINIR ÖLÇÜMÜ — bir iş 3–7 sn. Ofisin hızı diye sunulmaz.
//   ekran   : 30 kişi durur, gerçek Chromium pencereleri tek başına ölçülür.
//
// Kullanım (ders 15: ölçüm tek başına):
//   node tools/olcek-veri.mjs --klasor <dir> --satir 100000
//   node tools/olcek-210.mjs [--klasor <dir>] [--kullanici 10,20,30] [--sure 240] [--pencere 3] [--yerinde] [--json <dosya>]
//   --yerinde: verinin kopyası alınmaz, veri DEĞİŞİR (yalnız koşucuda ve tek düzeyle).
import { randomUUID } from "node:crypto";
import { cpSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { ekranKaydet } from "./olcek-ekran.mjs";
import { PASS, SCREEN_USERS, STAFF_PASS, amountText, baglanti, companyFiles, countMoney, createClient, dayStart, log, machine, options, pct, programBalances, r0, scoped, sleep, staffName, startServer, tarayiciSaati, tl, unwrap, at } from "./olcek-ortak.mjs";
import { beklenen } from "./olcek-veri.mjs";

const opt = options(process.argv.slice(2));
const DIR = path.resolve(opt("klasor", path.join(os.tmpdir(), "destekofis-olcek"), "OLCEK_KLASOR"));
const LEVELS = String(opt("kullanici", "10,20", "OLCEK_KULLANICI")).split(",").map(Number).filter(n => n > 0);
const SECONDS = Number(opt("sure", "240", "OLCEK_SURE"));
const WINDOWS = Number(opt("pencere", "3"));
// Aşamalar: ad → [bir işin en az / en çok süresi (ms), aşamanın süresi (sn)].
const INSAN = String(opt("bekleme", "20000-40000")).split("-").map(Number);
const SINIR = String(opt("sinir", "3000-7000")).split("-").map(Number);
const KISA = Math.max(45, Math.round(SECONDS / 4));
const AYNI_ANDA = Number(opt("ayni-anda", "5"));
const JSON_OUT = opt("json", "");
const YERINDE = opt.has("yerinde");
// Ekran beklemelerinin üst sınırı: yavaşlık ölçümdür, "görünmedi" ancak bu süre dolunca denir (1.000.000 satırda yedek dakikaya yaklaşabilir).
const SABIR = 300_000;
// --profil: sunucu sürecinin CPU profili (node --cpu-prof); özet (kapsayıcı süre, server/ işlevleri) sonuca yazılır.
const PROFILE = opt.has("profil");
if (opt("asama", "yuk") !== "yuk") throw new Error("veri üretimi ayrı araçta: node tools/olcek-veri.mjs --klasor <dir> --satir <n>");
if (!LEVELS.length || !(SECONDS > 0)) throw new Error("kullanici ve sure sıfırdan büyük olmalı");
if (YERINDE && LEVELS.length > 1) throw new Error("--yerinde yalnız tek düzeyle (ikinci düzey değişmiş veriyle başlardı)");
await main();

/** On kişiden biri yöneticidir: ana sayfadaki Anlık Durum yalnız yöneticiye açıktır, ekranı onu her kayıtta yeniden ister. */
function yoneticiMi(index) {
  return index % 10 === 0;
}
/** Personel (rol Muhasebe) ve ekran kullanıcıları: eksik olan açılır, iki şirkette yetkilenir, Kurulum Sihirbazı kapatılır (ölçüm sihirbazı değil, işi ölçer). */
async function personel(admin, base, count) {
  const var_ = new Set((unwrap(await admin.get("/api/admin/users")).users || unwrap(await admin.get("/api/admin/users"))).map(user => user.username));
  const yoneticiler = new Set(Array.from({ length: count }, (_, i) => i).filter(yoneticiMi).map(staffName));
  const ids = (unwrap(await admin.get("/api/companies")).companies || []).map(company => company.id);
  for (const username of [...Array.from({ length: count }, (_, i) => staffName(i)), ...SCREEN_USERS]) {
    if (var_.has(username)) continue;
    const role = yoneticiler.has(username) ? "admin" : "muhasebe";
    const created = await admin.post("/api/admin/users", { username, name: `Ölçek ${username}`, role, password: STAFF_PASS, mustChangePassword: false });
    if (created.status !== 200) throw new Error(`kullanıcı ${username}: ${created.status} ${JSON.stringify(created.data).slice(0, 200)}`);
    const user = unwrap(created);
    // Yönetici bütün şirketleri zaten görür.
    const access = role === "admin" ? { status: 200 } : await admin.put(`/api/companies/access/${user.id || user.user?.id}`, { companies: ids });
    if (access.status !== 200) throw new Error(`şirket yetkisi ${username}: ${access.status} ${JSON.stringify(access.data).slice(0, 200)}`);
    const person = createClient(base);
    if ((await person.login(username, STAFF_PASS)).status !== 200) throw new Error(`${username} girişi`);
    for (const id of ids) {
      const dismissed = await person.post(at("/api/workspace/bank/setup/dismiss", id), {});
      if (dismissed.status !== 200) throw new Error(`sihirbaz ${username}: ${dismissed.status}`);
    }
    person.close();
  }
}

async function main() {
  const info = JSON.parse(readFileSync(path.join(DIR, "veri", "hazir.json"), "utf8"));
  if (!info.tamam) throw new Error("veri hedefe varmamış (olcek-veri.mjs sürdürülmeli)");
  const out = { veri: { gun: info.gun, parcalar: info.parcalar, satir: Object.fromEntries(Object.entries(info.sirketler).map(([code, s]) => [code, s.satir])) }, duzeyler: [] };
  for (const users of LEVELS) {
    out.duzeyler.push(await level(users, info));
    if (JSON_OUT) writeFileSync(JSON_OUT, JSON.stringify(out, null, 1));
  }
  const failed = out.duzeyler.some(item => item.sonuc.hatalar.length);
  const total = out.duzeyler.reduce((sum, item) => sum + item.sonuc.denetim, 0);
  const bad = out.duzeyler.reduce((sum, item) => sum + item.sonuc.hatalar.length, 0);
  log(`\n${total - Math.min(total, bad)} denetim geçti, ${bad} başarısız`);
  log(`SONUÇ: ${failed ? "BAŞARISIZ" : "GEÇTİ"} — ${out.duzeyler.map(item => `${item.kullanici} kullanıcı: ${item.sonuc.hatalar.length ? item.sonuc.hatalar.join("; ") : "tamam"}`).join(" · ")}`);
  process.exitCode = failed ? 1 : 0;
}

async function level(users, info) {
  const work = YERINDE ? path.join(DIR, "veri") : path.join(DIR, `calisma-${users}`);
  if (!YERINDE) {
    rmSync(work, { recursive: true, force: true });
    cpSync(path.join(DIR, "veri"), work, { recursive: true });
  }
  const dataDir = path.join(work, "data");
  const backupDir = path.join(work, "backups");
  log(`\n===== ${users} eşzamanlı kullanıcı · ${SECONDS} sn · ${WINDOWS} pencere · makine ${JSON.stringify(machine(DIR))} =====`);
  const openAt = performance.now();
  const acilisSaati = dayStart(info.gun, info.parca);
  const saat = () => acilisSaati + (performance.now() - openAt);
  const profileDir = PROFILE ? path.join(DIR, `profil-${users}`) : "";
  if (profileDir) rmSync(profileDir, { recursive: true, force: true });
  const server = await startServer(dataDir, acilisSaati, { execArgv: profileDir ? ["--cpu-prof", `--cpu-prof-dir=${profileDir}`, "--cpu-prof-interval=1000"] : [] });
  const openMs = performance.now() - openAt;
  const BASE = server.base;
  const hatalar = [];
  const checks = [];
  // Her denetim sayılır (kanıt aracı: "n denetim geçti, m başarısız"); başarısızı hatalar listesine.
  const check = (ok, message) => {
    checks.push({ ok: Boolean(ok), message });
    if (!ok) hatalar.push(message);
  };
  const result = { kullanici: users, sure: SECONDS, pencere: WINDOWS, acilisMs: r0(openMs) };
  const admin = createClient(BASE);
  if ((await admin.login("admin", PASS)).status !== 200) throw new Error("yönetici girişi");
  const companies = unwrap(await admin.get("/api/companies")).companies;
  const C = Object.fromEntries(companies.map(company => [company.code, company]));
  await personel(admin, BASE, users);
  const today = unwrap(await admin.get("/api/workspace/ledger/lock")).today;

  // ---------- Bağımsız "önce": motorun modeli + üreticinin defteri (tools/olcek-veri.mjs beklenen) ----------
  const ctx = {};
  for (const code of ["001", "002"]) {
    const id = C[code].id;
    const program = await programBalances(scoped(admin, id));
    const banks = program.banks;
    const want = beklenen(info.sirketler[code]);
    const accounts = (unwrap(await admin.get(at("/api/workspace/accounts?status=all&limit=5000", id))).accounts || []).filter(account => !account.deletedAt);
    // Liste ada göre sıralı: 1.000.000 satırlık veride ilk 1.000 kalemin hepsi hizmettir (koşu 52097907989 burada durdu), sınır programın en çok verdiği 5.000.
    const items = (unwrap(await admin.get(at("/api/workspace/stock?limit=5000", id))).items || []).filter(item => item.kind === "product" && !item.deletedAt);
    const demand = banks.filter(bank => bank.kind === "demand" && bank.status === "active");
    ctx[code] = {
      id,
      expect: { cash: want.kasa, bank: want.banka, accounts: want.hesaplar },
      programBefore: { gl100: program.cash, gl102: program.bank },
      accounts,
      items,
      demand,
      // Para çıkan hesap: bakiyesi yeterli (eksi bakiye sorusu ayrı konu; soru sorulan kayıt "başarısız iş" görünmesin).
      dolu: demand.filter(bank => (want.hesaplar[bank.id] || 0) >= 10_000_000),
    };
    check(!(ctx[code].programBefore.gl100 !== ctx[code].expect.cash || ctx[code].programBefore.gl102 !== ctx[code].expect.bank), `${code} önce: program 100=${tl(ctx[code].programBefore.gl100)} 102=${tl(ctx[code].programBefore.gl102)} ≠ defter ${tl(ctx[code].expect.cash)} / ${tl(ctx[code].expect.bank)}`);
    if (demand.length < 2 || !ctx[code].dolu.length || !accounts.length || !items.length) throw new Error(`${code}: yük için veri eksik (hesap ${demand.length}, cari ${accounts.length}, ürün ${items.length})`);
  }
  result.once = Object.fromEntries(Object.entries(ctx).map(([code, c]) => [code, { kasa: tl(c.expect.cash), banka102: tl(c.expect.bank), hesaplar: c.demand.map(bank => `${bank.bankName} ${tl(c.expect.accounts[bank.id])}`) }]));
  const moneyBefore = {};
  for (const company of companyFiles(dataDir)) moneyBefore[company.code] = (await countMoney(company.file)).money;

  // ---------- Bağımsız defter: yalnız 200 dönen yazımlar ----------
  const ledger = { "001": { cash: 0, bank: 0, accounts: {} }, "002": { cash: 0, bank: 0, accounts: {} } };
  const book = (code, kind, centsValue, accountId = "") => {
    const L = ledger[code];
    if (kind === "cash") L.cash += centsValue;
    if (kind === "bank") {
      L.bank += centsValue;
      L.accounts[accountId] = (L.accounts[accountId] || 0) + centsValue;
    }
  };
  const marker = `OLCEK-${users}-${Date.now().toString(36)}`;
  const samples = [];
  const statuses = {};
  const EXPECTED_409 = new Set(["cash-negative", "cash-blocked", "bank-negative", "bank-blocked", "bank-similar", "stock-negative", "similar"]);
  let stop = false;
  let backupWindow = null;
  const record = (kind, ms, response, startedAt, companyOf = "", inPhase = "") => {
    const code = response?.data?.code || response?.data?.data?.code || "";
    const key = response ? `${response.status}${response.status === 200 ? "" : ` ${code || "—"}`}` : "ağ hatası";
    statuses[kind] ||= {};
    statuses[kind][key] = (statuses[kind][key] || 0) + 1;
    samples.push({ kind, ms, status: response?.status ?? 0, code, company: companyOf, asama: inPhase, startedAt, inBackup: Boolean(backupWindow && startedAt >= backupWindow.from && startedAt <= (backupWindow.to ?? Infinity)) });
  };
  const rand = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));
  const pick = list => list[Math.floor(Math.random() * list.length)];

  // Raporlar: Muhasebe rolüyle bu dönemde 200 dönen her biri (dışarıda kalan nedeniyle yazılır). Dönem ve satır sayısı da ölçülür.
  const donemler = { "bugün": today, "bu ay": `${today.slice(0, 8)}01`, "bu yıl": `${today.slice(0, 4)}-01-01` };
  const raporUrl = (id, from, ek = "") => `/api/workspace/report-center/${id}${ek}?from=${from}&to=${today}`;
  const raporlar = [];
  const probe = createClient(BASE);
  await probe.login(staffName(1), STAFF_PASS);
  result.raporDisi = {};
  for (const id of ["kasa-hareketleri", "banka-bakiye", "banka-hareket", "banka-pos-hareketleri", "banka-masraf", "mizan", "hesap-mizani", "yevmiye", "gelir-tablosu", "bilanco", "defter-mutabakati", "cari-ekstre", "cari-tahsilat", "fatura-satis"]) {
    const cari = id === "cari-ekstre" ? `&account=${ctx["001"].accounts[0].id}` : "";
    const response = await probe.get(at(raporUrl(id, today) + cari, C["001"].id));
    if (response.status === 200) raporlar.push({ id, cari: Boolean(cari) });
    else result.raporDisi[id] = `${response.status} ${String(response.data?.error || "").slice(0, 120)}`;
  }
  result.raporlar = raporlar.map(item => item.id);
  log(`raporlar (Muhasebe rolüyle 200): ${result.raporlar.join(", ")} · dışında: ${JSON.stringify(result.raporDisi)}`);
  if (raporlar.length < 5) throw new Error("ölçülecek rapor yok (rol ya da uç değişmiş)");

  // ---------- 30 kişi ----------
  const LISTE = "/api/workspace/accounts?q=&type=&group=&subgroup=&status=active&balance=all&sort=no&limit=300&offset=0";
  const kartYolu = id => `/api/workspace/accounts/${id}`;
  const kartFatura = id => `/api/workspace/invoices?tab=all&account=${id}&limit=8`;
  const HAREKETLER = "/api/workspace/bank/movements";
  const HESAPLAR = "/api/workspace/bank/accounts?status=all";
  // Açık pencerelerin yenilenirken istediği yollar.
  const PENCERE = { liste: [LISTE], banka: ["/api/workspace/bank/summary", HESAPLAR, "/api/workspace/bank/pos?status=", HAREKETLER] };
  let asama = "hazirlik";
  let calis = false;
  const isler = [];
  const raporSatir = {};
  const asan = {}; // 30 sn'yi aşan istek: gerçek ekran beklemeyi keser ve “Sunucu zamanında yanıt vermedi” der
  const kisiler = [];
  // Gerçek ekranın arka plan istekleri (27.12.2026'da 2.5.6 ekranının istekleri izlenerek yazıldı; kurallar hof-core.js HOF.refresher, hof-overview.js, hof-promises.js):
  // biri kayıt girince yöneticilerin ana sayfa özeti (en sık 2 sn'de bir), herkesin vadeleri (4 sn), öbürlerinin ayrıca açık penceresi (1,5 sn) yenilenir. Süren yenilemede gelen
  // haber bitince tek yenileme yaptırır; bir kişinin arka planda aynı anda en çok iki isteği olur.
  const suren = new Set();
  async function arkaPlan(w, ad, yol) {
    if (w.mesgul >= 2) await new Promise(resolve => w.sira.push(resolve));
    w.mesgul += 1;
    try {
      return await iste(w, ad, () => w.client.get(at(yol, ctx[w.code].id)));
    } finally {
      w.mesgul -= 1;
      w.sira.shift()?.();
    }
  }
  function yenileyici(load, delay, gap) {
    let timer = 0;
    let running = false;
    let again = false;
    let last = 0;
    const schedule = wait => {
      if (running) again = true;
      else if (!timer) timer = setTimeout(run, Math.max(wait, last + gap - Date.now()));
    };
    const run = async () => {
      timer = 0;
      if (!calis) return;
      running = true;
      again = false;
      last = Date.now();
      const job = load().catch(() => null);
      suren.add(job);
      await job;
      suren.delete(job);
      running = false;
      if (again) schedule(0);
    };
    return () => schedule(delay);
  }
  const vadeler = async (w, ad = "Arka plan: vadeler") => {
    const got = await arkaPlan(w, ad, `/api/workspace/dues${w.vadeSurum ? `?since=${encodeURIComponent(w.vadeSurum)}` : ""}`);
    const data = got.ok ? unwrap(got.response) : null;
    if (data?.version) w.vadeSurum = data.version;
  };
  const haber = (kim, code) => {
    for (const w of kisiler) if (w.code === code) {
      if (yoneticiMi(w.no)) w.ozetYenile();
      w.vadeYenile();
      if (w.no !== kim) w.pencereYenile();
    }
  };
  // Bir istek: süresi, durumu, hangi aşamada ve yedek sırasında mı; dönen süre kişinin beklediği süredir.
  async function iste(w, kind, fn) {
    const startedAt = performance.now();
    let response = null;
    try {
      response = await fn();
    } catch {
      response = null;
    }
    const ms = performance.now() - startedAt;
    record(kind, ms, response, startedAt, w.code, asama);
    if (ms > 30_000) asan[asama] = (asan[asama] || 0) + 1;
    return { response, ms, ok: response?.status === 200 };
  }
  const uyu = async ms => {
    const son = performance.now() + ms;
    while (calis && performance.now() < son) await sleep(Math.min(500, Math.max(1, son - performance.now())));
  };

  /** Kayıt gövdeleri: her biri { kind, url, body, effect }. */
  function kayit(w, tur) {
    const { code } = w;
    const c = ctx[code];
    const cari = pick(c.accounts).id;
    const ortak = { date: today, requestId: randomUUID() };
    if (tur === "nakit" || tur === "havale") {
      const amount = tur === "nakit" ? rand(1000, 50000) : rand(5000, 200000);
      const bank = pick(c.demand);
      return { cari, kind: `Cari tahsilat (${tur})`, url: `${kartYolu(cari)}/entries`, body: { ...ortak, kind: "in", amount: amountText(amount), note: marker, similarOk: true, ...(tur === "nakit" ? { method: "cash" } : { method: "bank", bankAccountId: bank.id }) }, effect: () => (tur === "nakit" ? book(code, "cash", amount) : book(code, "bank", amount, bank.id)) };
    }
    if (tur === "odeme") {
      const amount = rand(100, 3000);
      return { cari, kind: "Cari ödeme (nakit)", url: `${kartYolu(cari)}/entries`, body: { ...ortak, kind: "out", amount: amountText(amount), method: "cash", note: marker }, effect: () => book(code, "cash", -amount) };
    }
    if (tur === "fatura") {
      const price = rand(1, 40) * 5;
      const total = price * 120;
      return { cari, kind: "Satış faturası (peşin nakit)", url: "/api/workspace/invoices", body: { requestId: ortak.requestId, kind: "sale", accountId: cari, issueDate: today, note: marker, lines: [{ itemId: pick(c.items).id, name: "", qty: 1, unitPrice: price, discountRate: 0, vatRate: 20 }], payment: { cash: [{ amount: total / 100, method: "cash" }], cheques: [], endorse: [], rest: "open" }, force: true }, effect: () => book(code, "cash", total) };
    }
    if (tur === "masraf") {
      const amount = rand(500, 5000);
      const bank = pick(c.dolu);
      return { kind: "Banka Fişi (masraf)", url: "/api/workspace/bank/vouchers", body: { ...ortak, type: "fee", accountId: bank.id, amount: amountText(amount), feeType: "eft", tax: "bsmv_incl", description: marker, similarOk: true }, effect: () => book(code, "bank", -amount, bank.id) };
    }
    const amount = rand(1000, 100000);
    const from = pick(c.dolu);
    const to = pick(c.demand.filter(bank => bank.id !== from.id));
    return { kind: "Bankalar arası transfer", url: "/api/workspace/bank/transfers", body: { ...ortak, accountId: from.id, toAccountId: to.id, amount: amountText(amount), description: marker, similarOk: true }, effect: () => { book(code, "bank", -amount, from.id); book(code, "bank", amount, to.id); } };
  }
  async function kaydet(w, k) {
    const got = await iste(w, k.kind, () => w.client.post(at(k.url, ctx[w.code].id), k.body));
    if (got.ok) {
      k.effect();
      haber(w.no, w.code);
    }
    return got;
  }
  /** Bir iş, baştan sona. sure: işin insan payı (ms). Dönüş: kişinin beklediği toplam (ms) ya da null (iş bitmeden aşama kapandı). */
  async function is(w, sure) {
    const c = ctx[w.code];
    const get = (ad, yol) => iste(w, ad, () => w.client.get(at(yol, c.id)));
    const roll = Math.random();
    const bekle = [];
    const say = async job => {
      const got = await job;
      bekle.push(got);
      return got;
    };
    // Birlikte giden istekler: kişi en uzununu bekler.
    const hep = async yollar => {
      const got = await Promise.all(yollar.map(([kind, yol]) => get(kind, yol)));
      bekle.push({ ms: Math.max(...got.map(item => item.ms)), ok: got.every(item => item.ok) });
    };
    const bitir = ad => isler.push({ ad, asama, ms: bekle.reduce((sum, item) => sum + item.ms, 0), ok: bekle.every(item => item.ok), istek: bekle.length });
    if (roll < 0.05) {
      const rapor = pick(raporlar);
      const donem = pick(Object.keys(donemler));
      const ek = rapor.cari ? `&account=${pick(c.accounts).id}` : "";
      const got = await say(get("Rapor açma", raporUrl(rapor.id, donemler[donem]) + ek));
      const data = got.ok ? unwrap(got.response) : null;
      (raporSatir[`${rapor.id} · ${donem}`] ||= []).push({ ms: r0(got.ms), satir: data?.total ?? data?.rows?.length ?? null, kb: r0((got.response?.bytes || 0) / 1024), asama });
      await uyu(asama === "insan" ? rand(60_000, 180_000) : sure);
      if (!calis) return undefined;
      const bicim = pick(["pdf", "xlsx"]);
      const cikti = await say(iste(w, `Rapor çıktısı (${bicim === "pdf" ? "PDF" : "Excel"})`, () => w.client.raw("GET", at(raporUrl(rapor.id, donemler[donem], `/${bicim}`) + ek, c.id))));
      (raporSatir[`${rapor.id} · ${donem} · ${bicim}`] ||= []).push({ ms: r0(cikti.ms), kb: r0((cikti.response?.buffer?.length || 0) / 1024), asama });
      return bitir("Rapor");
    }
    if (roll < 0.73) {
      // Cari penceresinden yürüyen işler: pencere → kart → doldur → Kaydet → kart ve liste yenilenir.
      const tur = roll < 0.25 ? "nakit" : roll < 0.39 ? "havale" : roll < 0.47 ? "odeme" : roll < 0.6 ? "fatura" : "bak";
      w.acik = PENCERE.liste;
      await hep([["Cari penceresi", LISTE], ["Stok uyarıları", "/api/workspace/stock/alerts"]]);
      await uyu(sure * 0.15);
      const k = kayit(w, tur === "bak" ? "nakit" : tur);
      const ad = c.accounts.find(item => item.id === k.cari)?.name || "a";
      const ARAMA = LISTE.replace("?q=", `?q=${encodeURIComponent(ad.slice(0, rand(12, 22)))}`);
      w.acik = [ARAMA];
      await say(get("Cari arama", ARAMA));
      const KART = [["Cari kartı", kartYolu(k.cari)], ["Cari kartı: faturalar", kartFatura(k.cari)]];
      w.acik = KART.map(item => item[1]);
      await hep([...KART, ["Dönem kilidi", "/api/workspace/ledger/lock"]]);
      if (tur === "fatura") await say(iste(w, "Fatura formu: hesaplama", () => w.client.post(at("/api/workspace/invoices/calc", c.id), k.body)));
      else if (tur !== "bak") await hep([["Form: açık faturalar", `/api/workspace/invoices?tab=all&status=issued&pay=open&side=sale&account=${k.cari}&limit=200`], ["Form: banka hesapları", `/api/workspace/bank/choices?date=${today}`]]);
      await uyu(sure * 0.5);
      if (tur === "bak") return bitir("Cariye bakma");
      if (!calis) return undefined;
      await say(kaydet(w, k));
      await hep([["Kayıttan sonra kart", kartYolu(k.cari)], ["Kayıttan sonra faturalar", kartFatura(k.cari)], ["Kayıttan sonra liste", ARAMA]]);
      bitir(k.kind);
      return uyu(sure * 0.35);
    }
    w.acik = PENCERE.banka;
    await hep([["Banka penceresi: özet", "/api/workspace/bank/summary"], ["Banka penceresi: hesaplar", HESAPLAR], ["Banka penceresi: ödeme planları", "/api/workspace/bank/plans?due=1"], ["Banka penceresi: son hareketler", `${HAREKETLER}?limit=10`]]);
    await uyu(sure * 0.1);
    await hep([["Banka Hareketleri", HAREKETLER], ["Banka Hareketleri: fiş bilgisi", "/api/workspace/bank/voucher-meta"], ["Banka Hareketleri: POS", "/api/workspace/bank/pos?status="]]);
    await uyu(sure * 0.4);
    if (roll < 0.86 && calis) {
      const k = kayit(w, roll < 0.8 ? "masraf" : "transfer");
      await say(get("Form: banka hesapları", `/api/workspace/bank/choices?date=${today}`));
      await say(kaydet(w, k));
      await hep([["Kayıttan sonra hareketler", HAREKETLER], ["Kayıttan sonra banka hesapları", HESAPLAR], ["Kayıttan sonra banka özeti", "/api/workspace/bank/summary"]]);
      bitir(k.kind);
    } else if (calis) {
      await say(get("Banka Hareketleri (hesap süzgeci)", `${HAREKETLER}?account=${pick(c.demand).id}`));
      bitir("Banka Hareketlerine bakma");
    }
    return uyu(sure * 0.5);
  }
  async function kisi(w, [az, cok]) {
    await uyu(rand(0, cok));
    while (calis) await is(w, rand(az, cok));
  }
  for (let i = 0; i < users; i += 1) {
    const w = { no: i, code: i % 5 === 4 ? "002" : "001", client: createClient(BASE), acik: null, mesgul: 0, sira: [], vadeSurum: "" };
    w.ozetYenile = yenileyici(() => arkaPlan(w, "Arka plan: ana sayfa özeti", "/api/workspace/overview"), 200, 2000);
    w.vadeYenile = yenileyici(() => vadeler(w), 800, 4000);
    w.pencereYenile = yenileyici(() => Promise.all((w.acik || []).map(yol => arkaPlan(w, "Arka plan: açık pencere", yol))), 450, 1500);
    const login = await w.client.login(staffName(i), STAFF_PASS);
    if (login.status !== 200) throw new Error(`${staffName(i)} girişi ${login.status}`);
    await vadeler(w, "Açılış: vadeler");
    kisiler.push(w);
  }
  const asamaSuresi = {};
  /** Aşama: 30 kişi verilen tempoda çalışır; süre dolunca elindeki işi bitirir. */
  async function asamaKos(ad, tempo, saniye, ekIs = null) {
    asama = ad;
    calis = true;
    await server.ask("loop-reset");
    const basladi = performance.now();
    const kosanlar = kisiler.map(w => kisi(w, tempo).catch(error => hatalar.push(`personel ${w.no + 1}: ${error.message}`)));
    const ek = ekIs?.().catch(error => hatalar.push(`yedek: ${error.message}`));
    await sleep(saniye * 1000);
    calis = false;
    await Promise.all(kosanlar);
    await ek;
    while (suren.size) await Promise.all(suren);
    await asamaBitti(ad, basladi);
  }
  async function asamaBitti(ad, basladi) {
    // Ham sonuç her aşamadan sonra yazılır: sunucu sonraki aşamada düşerse (ör. bellek) önceki aşamaların ölçümü kaybolmaz.
    if (JSON_OUT) writeFileSync(JSON_OUT.replace(/\.json$/, "") + "-ham.json", JSON.stringify({ sonAsama: ad, sunucuCikisi: server.exited, bellekMB: server.peakRssMB(), isler, raporSatir, yedekler: backups, istekler: samples.map(({ kind, ms, status, code, asama: a, company }) => [a, kind, r0(ms), status, code, company]) }));
    if (server.exited) throw new Error(`sunucu süreci "${ad}" aşamasında kapandı: ${JSON.stringify(server.exited)}`);
    const loop = await server.ask("loop");
    asamaSuresi[ad] = { saniye: r0((performance.now() - basladi) / 1000), donmaMs: r0(loop.max), olayP95: +loop.p95.toFixed(1), rssMB: Math.round(loop.rss / 1e6) };
    const liste = isler.filter(item => item.asama === ad && item.ok).map(item => item.ms);
    log(`AŞAMA ${ad}: ${asamaSuresi[ad].saniye} sn · ${liste.length} iş · bir işte beklenen toplam: ortanca ${r0(pct(liste, 50))} ms, p95 ${r0(pct(liste, 95))}, en çok ${r0(Math.max(0, ...liste))} · istek ${samples.filter(item => item.asama === ad).length}, 30 sn'yi aşan ${asan[ad] || 0} · en çok donma ${asamaSuresi[ad].donmaMs} ms · bellek ${server.peakRssMB()} MB`);
  }
  /** Herkes aynı anda aynı işi yapar: önce tahsilat (turlar), sonra rapor. */
  async function ayniAnda() {
    asama = "ayniAnda";
    calis = false; // açık pencere yenilemesi karışmasın: ölçülen, aynı ana denk gelen kayıt ve rapordur
    await server.ask("loop-reset");
    const basladi = performance.now();
    const turlar = [];
    const tur = async (ad, fn) => {
      const t = performance.now();
      const sonuclar = await Promise.all(kisiler.map(fn));
      for (const item of sonuclar) isler.push({ ad, asama, ms: item.ms, ok: item.ok, istek: 1 });
      turlar.push({ ad, sonuncuMs: r0(performance.now() - t), ortancaMs: r0(pct(sonuclar.map(item => item.ms), 50)), basarili: sonuclar.filter(item => item.ok).length });
      log(`  aynı anda ${users} kişi · ${ad}: ortanca ${turlar.at(-1).ortancaMs} ms, sonuncusu ${turlar.at(-1).sonuncuMs} ms, başarılı ${turlar.at(-1).basarili}`);
      await sleep(3000);
    };
    for (let i = 0; i < AYNI_ANDA; i += 1) await tur("Aynı anda tahsilat", w => kaydet(w, kayit(w, w.no % 2 ? "nakit" : "havale")));
    for (const id of ["kasa-hareketleri", "banka-bakiye", "mizan"].filter(name => raporlar.some(item => item.id === name))) {
      await tur(`Aynı anda rapor (${id}, bu ay)`, w => iste(w, `Aynı anda rapor (${id})`, () => w.client.get(at(raporUrl(id, donemler["bu ay"]), ctx[w.code].id))));
    }
    result.ayniAnda = turlar;
    await asamaBitti("ayniAnda", basladi);
  }

  // ---------- Tarayıcı pencereleri ----------
  // Açık listede kaydın hâli, İşlem No'larla (tasarım D8): göründü; taştı (liste güncel, ondan yeni kayıtlar ilk sayfayı doldurmuş); liste geride (henüz yenilenmedi —
  // süre konusu); KAYIP (listede hem ondan yeni hem ondan eski kayıt var, kendisi yok — yalnız bu doğruluk hatasıdır).
  const islemNo = value => Number(/BNK-\d{4}-(\d+)/.exec(typeof value === "string" ? value : JSON.stringify(value ?? ""))?.[1] || 0);
  const ekrandakiNolar = page => page.$$eval(".hof-bank-modal .hof-bank-moves tbody tr[data-event]", list => list.map(row => Number(/BNK-\d{4}-(\d+)/.exec(row.textContent)?.[1] || 0)).filter(Boolean)).catch(() => []);
  const listedeki = (nolar, no) => (!no || !nolar.length ? "okunamadı" : nolar.includes(no) ? "göründü" : nolar.every(item => item > no) ? "taştı" : nolar.every(item => item < no) ? "liste geride" : "KAYIP");
  const MODAL = ".hof-modal-backdrop.is-visible";
  const bankWin = ".hof-bank-modal";
  const screen = { cari: [], banka: [], rapor: [], bellek: {}, donma: {}, hatalar: [] };
  let browser = null;
  const openPage = async username => {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "tr-TR", acceptDownloads: true });
    await tarayiciSaati(context, saat());
    const page = await context.newPage();
    page.on("dialog", dialog => dialog.accept());
    page.on("pageerror", error => screen.hatalar.push(`${username}: ${String(error.message || error).slice(0, 200)}`));
    const t = performance.now();
    await page.goto(`${BASE}/?hofCompany=${C["001"].id}`, { timeout: SABIR });
    await page.fill("#hof-auth input[name=username]", username);
    await page.fill("#hof-auth input[name=password]", STAFF_PASS);
    await page.click('#hof-auth button[type="submit"]');
    await page.waitForSelector("#hof-sidecard [data-action=accounts]", { timeout: SABIR });
    const loginMs = performance.now() - t;
    await page.evaluate(() => {
      window.__longTasks = 0;
      window.__longest = 0;
      new PerformanceObserver(list => list.getEntries().forEach(entry => {
        window.__longTasks += entry.duration;
        window.__longest = Math.max(window.__longest, entry.duration);
      })).observe({ type: "longtask", buffered: false });
    });
    return { page, loginMs };
  };
  // JS belleği: CDP Performance.getMetrics (performance.memory başlıksız Chromium'da kaba nicelenir).
  const cdps = new Map();
  const heap = async page => {
    try {
      if (!cdps.has(page)) {
        const session = await page.context().newCDPSession(page);
        await session.send("Performance.enable");
        cdps.set(page, session);
      }
      const { metrics } = await cdps.get(page).send("Performance.getMetrics");
      const get = name => metrics.find(item => item.name === name)?.value ?? 0;
      return { jsHeapMB: +(get("JSHeapUsedSize") / 1e6).toFixed(1), nodes: get("Nodes"), listeners: get("JSEventListeners") };
    } catch {
      return null;
    }
  };
  const closeTop = async page => {
    await page.keyboard.press("Escape");
    await page.waitForTimeout(300);
  };
  // Tıklama: öğe yeniden çizildiği için "kararsız/ayrıldı" olursa 5 sn'lik denemelerle (en çok SABIR); deneme sayısı kaydedilir (ekranın
  // yük altında yeniden çizilmesi kullanıcıya da tıklanamayan düğme olarak yansır).
  const unstable = {};
  const clickRetry = async (page, selector, label) => {
    for (let attempt = 1; attempt <= SABIR / 5000; attempt += 1) {
      try {
        await page.locator(selector).first().click({ timeout: 5000 });
        if (attempt > 1) unstable[label] = (unstable[label] || 0) + attempt - 1;
        return;
      } catch (error) {
        if (attempt >= SABIR / 5000) throw error;
      }
    }
  };
  const windows = [];

  // Pencere 1: Cari penceresi, arama.
  const cariLoop = async page => {
    const input = `${MODAL} input[data-filter=q]`;
    const t = performance.now();
    await clickRetry(page, "#hof-sidecard [data-action=accounts]", "Cari menüsü");
    await page.waitForSelector(`${MODAL} tr[data-account]`, { timeout: SABIR });
    screen.cariAcilisMs = r0(performance.now() - t);
    const names = ctx["001"].accounts.map(account => account.name).filter(name => name && name.length >= 4);
    while (!stop) {
      const target = pick(names);
      const term = target.slice(0, 4);
      try {
        await page.locator(input).click({ timeout: 10000 });
        await page.fill(input, "");
        await page.waitForTimeout(400);
        const lags = [];
        for (const ch of term) {
          await page.evaluate(sel => {
            window.__k = performance.now();
            window.__len = (document.querySelector(sel)?.value || "").length;
          }, input);
          await page.keyboard.type(ch, { delay: 0 });
          lags.push(await page.evaluate(async sel => {
            const t0 = window.__k;
            while (performance.now() - t0 < 300000) {
              if ((document.querySelector(sel)?.value || "").length > window.__len) return Math.round(performance.now() - t0);
              await new Promise(r => setTimeout(r, 5));
            }
            return -1;
          }, input));
          await page.waitForTimeout(120);
        }
        const searchMs = await page.evaluate(async ({ modal, start, needle }) => {
          while (performance.now() - start < 300000) {
            const rows = [...document.querySelectorAll(`${modal} tr[data-account]`)];
            if (rows.length && rows.every(row => row.textContent.toLocaleLowerCase("tr-TR").includes(needle))) return Math.round(performance.now() - start);
            await new Promise(r => setTimeout(r, 10));
          }
          return -1;
        }, { modal: MODAL, start: await page.evaluate(() => window.__k), needle: term.toLocaleLowerCase("tr-TR") });
        screen.cari.push({ term, lags, searchMs, inBackup: Boolean(backupWindow && backupWindow.to === null) });
      } catch (error) {
        screen.hatalar.push(`cari: ${String(error.message || error).split("\n")[0].slice(0, 200)}`);
        for (let i = 0; i < 4 && (await page.$(MODAL)); i += 1) await closeTop(page);
        await page.click("#hof-sidecard [data-action=accounts]").catch(() => null);
        await page.waitForSelector(`${MODAL} tr[data-account]`, { timeout: SABIR }).catch(() => null);
      }
      await page.waitForTimeout(2500);
    }
  };
  // Pencere 2: Banka → Hareketler; süzgeç, Daha Fazla, ekrandan + Masraf → listede, başkasının kaydı listede.
  const bankaLoop = async page => {
    const rowsSel = `${bankWin} .hof-bank-moves tbody tr[data-event]`;
    let t = performance.now();
    await clickRetry(page, '#hof-sidecard [data-action="bank"]', "Banka menüsü");
    await page.waitForSelector(`${bankWin} [data-bank] .hof-bank-tabs`, { timeout: SABIR });
    screen.bankaAcilisMs = r0(performance.now() - t);
    t = performance.now();
    await clickRetry(page, `${bankWin} .hof-bank-tabs [data-tab="movements"]`, "Hareketler sekmesi");
    await page.waitForSelector(rowsSel, { timeout: SABIR });
    screen.hareketlerIlkMs = r0(performance.now() - t);
    const demand = ctx["001"].demand;
    // Banka penceresinin istek sırası (bağımsız inceleme 11.10.2026: "banka süzgeç" 30 sn hatası aslında Daha Fazla'nın zaman aşımıydı; kayıtta
    // hangi adımın düştüğü, hedef hesap ve istek sırası yoktu). Son 30 banka isteği: başlangıç (ms, turun başına göre), yol, imleç/limit,
    // kullanıcı ya da arka plan (X-HOF-Background yok sayılır; sorgudan okunur), bitiş/durum.
    const bankRequests = [];
    let turStart = performance.now();
    const shortUrl = url => {
      const u = new URL(url);
      const keys = ["account", "cursor", "limit"].filter(key => u.searchParams.has(key)).map(key => `${key}=${key === "cursor" ? "…" : u.searchParams.get(key)}`);
      return `${u.pathname.replace("/api/workspace/bank", "")}${keys.length ? `?${keys.join("&")}` : ""}`;
    };
    page.on("request", request => {
      if (!request.url().includes("/api/workspace/bank/")) return;
      bankRequests.push({ at: r0(performance.now() - turStart), url: shortUrl(request.url()), method: request.method(), req: request });
      if (bankRequests.length > 30) bankRequests.shift();
    });
    page.on("requestfinished", request => {
      const item = bankRequests.find(entry => entry.req === request);
      if (item) item.done = r0(performance.now() - turStart);
    });
    page.on("requestfailed", request => {
      const item = bankRequests.find(entry => entry.req === request);
      if (item) item.failed = request.failure()?.errorText || "failed";
    });
    const requestTrail = () => bankRequests.map(({ req, ...rest }) => rest);
    let n = 0;
    while (!stop) {
      turStart = performance.now();
      bankRequests.length = 0;
      n += 1;
      const item = { n, inBackup: Boolean(backupWindow && backupWindow.to === null) };
      try {
        // Banka penceresi kapandıysa (önceki turun hatası/Escape) yeniden açılır; sayısı sonuçta (bankaYenidenAcilis).
        if (!(await page.$(`${bankWin} [data-bank] .hof-bank-tabs`))) {
          item.yenidenAcildi = true;
          for (let i = 0; i < 4 && (await page.$(MODAL)); i += 1) await closeTop(page);
          await clickRetry(page, '#hof-sidecard [data-action="bank"]', "Banka menüsü");
          await page.waitForSelector(`${bankWin} [data-bank] .hof-bank-tabs`, { timeout: SABIR });
          await clickRetry(page, `${bankWin} .hof-bank-tabs [data-tab="movements"]`, "Hareketler sekmesi");
          await page.waitForSelector(rowsSel, { timeout: SABIR });
        }
        // Hesap süzgeci. Seçicinin hesap seçenekleri Hesaplar listesinden gelir (view.list); seçenek görünene dek geçen süre ayrıca ölçülür,
        // süzgeç başarısız olsa da yinelemenin kalanı (Kaydet → listede, başkasının kaydı) koşar. Başarısızlıkta seçicinin durumu kaydedilir.
        const account = n % 3 === 0 ? "" : demand[n % 2].id;
        // Adım: hangi bekleyişin düştüğü ayrı etiketlenir (secenek → suzgec → dahaFazla); hata kaydında hedef hesap ve istek sırası.
        let step = "secenek";
        try {
          t = performance.now();
          await page.waitForFunction(({ id }) => {
            const select = document.querySelector('.hof-bank-modal [data-mv="account"]');
            return Boolean(select && !select.disabled && [...select.options].some(option => option.value === id));
          }, { id: account }, { timeout: SABIR });
          item.secenekMs = r0(performance.now() - t);
          step = "suzgec";
          await page.selectOption(`${bankWin} [data-mv="account"]`, account, { timeout: SABIR });
          await page.waitForFunction(id => {
            const rows = [...document.querySelectorAll(".hof-bank-modal .hof-bank-moves tbody tr[data-event]")];
            return rows.length > 0 && (document.querySelector(".hof-bank-modal [data-moves]")?.dataset.account || "") === id;
          }, account, { timeout: SABIR });
          item.suzgecMs = r0(performance.now() - t);
          // Kaydırma + Daha Fazla
          const more = await page.$(`${bankWin} [data-act="mv-more"]`);
          if (more) {
            step = "dahaFazla";
            const before = await page.$$eval(rowsSel, list => list.length);
            item.dahaFazlaOnce = before;
            t = performance.now();
            await clickRetry(page, `${bankWin} [data-act="mv-more"]`, "Daha Fazla Göster");
            await page.waitForFunction(count => document.querySelectorAll(".hof-bank-modal .hof-bank-moves tbody tr[data-event]").length > count, before, { timeout: SABIR });
            item.dahaFazlaMs = r0(performance.now() - t);
          }
        } catch (error) {
          const message = String(error.message || error).split("\n")[0].slice(0, 160);
          const state = await page.evaluate(() => {
            const select = document.querySelector('.hof-bank-modal [data-mv="account"]');
            const box = document.querySelector(".hof-bank-modal [data-moves]");
            return { secici: Boolean(select), pasif: Boolean(select?.disabled), secenek: select ? select.options.length : 0, seciliDeger: select?.value ?? null, satir: document.querySelectorAll(".hof-bank-modal .hof-bank-moves tbody tr[data-event]").length, hesap: box?.dataset.account ?? null, yukleniyor: Boolean(document.querySelector(".hof-bank-modal .is-loading, .hof-bank-modal [aria-busy=true]")), sekme: document.querySelector(".hof-bank-modal .hof-bank-tabs [aria-selected=true]")?.textContent?.trim() || "" };
          }).catch(() => null);
          const record = { adim: step, hedefHesap: account, ...(state || {}), istekler: requestTrail() };
          if (step === "dahaFazla") {
            item.dahaFazlaHata = message;
            item.dahaFazlaDurum = record;
            screen.hatalar.push(`banka Daha Fazla: ${message} · ${JSON.stringify(record)}`);
          } else {
            item.suzgecHata = message;
            item.suzgecDurum = record;
            screen.hatalar.push(`banka süzgeç (${step === "secenek" ? "hesap seçeneği" : "süzgeç yanıtı"}): ${message} · ${JSON.stringify(record)}`);
          }
        }
        // Ekrandan + Masraf → Kaydet → listede görünme (hesap süzgeci Tüm Hesaplar).
        if (n % 2 === 1) {
          await page.selectOption(`${bankWin} [data-mv="account"]`, "");
          await page.waitForTimeout(400);
          const own = `${marker}-E${n}`;
          const amount = rand(500, 3000);
          await clickRetry(page, `${bankWin} [data-act="v-fee"]`, "+ Masraf");
          await page.waitForSelector('form.hof-bank-voucher [name="amount"]', { timeout: SABIR });
          const bank = demand[n % 2];
          await page.selectOption('form.hof-bank-voucher [name="accountId"]', bank.id).catch(() => null);
          await page.selectOption('form.hof-bank-voucher [name="feeType"]', "eft").catch(() => null);
          await page.fill('form.hof-bank-voucher [name="amount"]', amountText(amount));
          await page.fill('form.hof-bank-voucher [name="description"]', own);
          // Kaydet → liste beklemesi boyunca üstte beliren sorular (Benzer İşlem K8, Eksi Bakiye K7) yanıtlanır (tools/olcek-ekran.mjs; 13.10.2026:
          // önceden soru yalnız 1,2 sn bekleniyordu, yük altında geç gelen soru kaçınca kayıt yazılmıyor ve form açık kalıyordu — 2.2.0 BİLİNEN
          // SINIR'ın kök nedeni; zorla üretimi test/e2e/banka-230-hareket-yaris.mjs). Yanıtlanan sorular, POST durumları ve formdaki hata kayda girer.
          const saved = await ekranKaydet(page, { submit: 'form.hof-bank-voucher button[type="submit"]', rows: rowsSel, needle: own, timeoutMs: SABIR, modal: MODAL });
          item.kaydetListedeMs = saved.listedeMs;
          if (saved.listedeMs === -1) item.kaydetNolar = await ekrandakiNolar(page);
          item.kaydetOnay = saved.onaylar;
          item.kaydetDurum = saved.durumlar;
          item.kaydetHata = saved.hata;
          item.kaydetHesap = bank.id;
          item.kaydetTutar = amount;
          item.kaydetIz = own;
          // Form kayıttan sonra kendiliğinden kapanır; kapanmadıysa (5 sn) Escape. Önceden "form var mı?" denetimi ile Escape arasında form
          // kapanınca Escape Banka penceresini kapatıyor, sonraki turlar "seçici yok" ile düşüyordu (ölçek araç sınırı, 10/20 kullanıcıda 1 tur).
          const formOpen = await page.waitForSelector("form.hof-bank-voucher", { state: "detached", timeout: 5000 }).then(() => false).catch(() => true);
          if (formOpen && (await page.$("form.hof-bank-voucher"))) await closeTop(page);
        } else {
          // Başka personelin (API) kaydı açık listede görünme süresi.
          await page.selectOption(`${bankWin} [data-mv="account"]`, "");
          await page.waitForTimeout(400);
          const other = `${marker}-B${n}`;
          const amount = rand(500, 3000);
          const bank = demand[(n + 1) % 2];
          const posted = performance.now();
          const response = await admin.post(at("/api/workspace/bank/vouchers", ctx["001"].id), { type: "fee", accountId: bank.id, date: today, amount: amountText(amount), feeType: "eft", tax: "bsmv_incl", description: other, similarOk: true, requestId: randomUUID() });
          const apiMs = performance.now() - posted;
          item.baskasininDurum = response.status;
          if (response.status === 200) book("001", "bank", -amount, bank.id);
          else screen.hatalar.push(`başkasının masrafı ${response.status} ${JSON.stringify(response.data).slice(0, 160)}`);
          const no = islemNo(response.data);
          await page.waitForFunction(({ needle, no }) => {
            const rows = [...document.querySelectorAll(".hof-bank-modal .hof-bank-moves tbody tr[data-event]")];
            if (rows.some(row => new RegExp(`${needle}(?![0-9])`).test(row.textContent))) return true;
            const nolar = rows.map(row => Number(/BNK-\d{4}-(\d+)/.exec(row.textContent)?.[1] || 0)).filter(Boolean);
            return Boolean(no && nolar.length && nolar.every(item => item > no));
          }, { needle: other, no }, { timeout: SABIR }).catch(() => null);
          item.baskasininListede = response.status === 200 ? listedeki(await ekrandakiNolar(page), no) : "yazılmadı";
          if (item.baskasininListede === "göründü") item.baskasininKaydiMs = r0(performance.now() - posted);
          item.baskasininApiMs = r0(apiMs);
          if (item.baskasininListede !== "göründü") screen.hatalar.push(`başkasının kaydı ${other}: ${item.baskasininListede} (${Math.round((performance.now() - posted) / 1000)} sn) · istekler ${JSON.stringify(requestTrail().slice(-8))}`);
        }
      } catch (error) {
        item.hata = String(error.message || error).split("\n")[0].slice(0, 200);
        screen.hatalar.push(`banka: ${item.hata}`);
        for (let i = 0; i < 4 && (await page.$("form.hof-bank-voucher")); i += 1) await closeTop(page);
      }
      screen.banka.push(item);
      await page.waitForTimeout(2000);
    }
  };
  // Pencere 3: Raporlar → Banka Bakiye Raporu ön izleme + PDF + Excel.
  const raporLoop = async page => {
    let n = 0;
    while (!stop) {
      n += 1;
      const item = { n, inBackup: Boolean(backupWindow && backupWindow.to === null) };
      try {
        for (let i = 0; i < 4 && (await page.$(MODAL)); i += 1) await closeTop(page);
        let t = performance.now();
        await clickRetry(page, '#hof-sidecard [data-action="analytics"]', "Raporlar menüsü");
        await page.waitForSelector(`${MODAL} .hof-rep-tab[data-tab="all"]`, { timeout: SABIR });
        await clickRetry(page, `${MODAL} .hof-rep-tab[data-tab="all"]`, "Tüm Raporlar");
        await page.waitForSelector(`${MODAL} [data-rc-list] [data-report="banka-bakiye"]`, { timeout: SABIR });
        item.raporlarAcilisMs = r0(performance.now() - t);
        t = performance.now();
        await clickRetry(page, `${MODAL} [data-rc-list] [data-report="banka-bakiye"]`, "Banka Bakiye Raporu");
        await page.waitForFunction(modal => {
          const main = document.querySelector(`${modal} [data-rc-main]`);
          return main && main.querySelector("tbody tr") && main.querySelector("tfoot tr") && main.querySelectorAll(".hof-rep-out").length >= 2;
        }, MODAL, { timeout: SABIR });
        item.onIzlemeMs = r0(performance.now() - t);
        const links = await page.$$eval(`${MODAL} [data-rc-main] .hof-rep-out`, list => list.map(link => link.getAttribute("href")));
        for (const [label, href] of [["pdf", links.find(link => link.includes("/pdf"))], ["excel", links.find(link => link.includes("/xlsx"))]]) {
          if (!href) continue;
          const got = await page.evaluate(async url => {
            const t0 = performance.now();
            const response = await fetch(window.HOF?.apiUrl ? window.HOF.apiUrl(url) : url);
            const size = (await response.arrayBuffer()).byteLength;
            return { status: response.status, size, ms: Math.round(performance.now() - t0) };
          }, href);
          item[`${label}Ms`] = got.ms;
          item[`${label}Durum`] = got.status;
          item[`${label}Bayt`] = got.size;
        }
      } catch (error) {
        item.hata = String(error.message || error).split("\n")[0].slice(0, 200);
        screen.hatalar.push(`rapor: ${item.hata}`);
      }
      screen.rapor.push(item);
      await page.waitForTimeout(3000);
    }
  };

  // ---------- Koşu: dört aşama ----------
  const t0 = performance.now();
  const backups = [];
  const yedekle = async () => {
    await sleep(SECONDS * 300);
    // Otomatik yedek: zamanlayıcının bir turu (bütün şirketler; sunucu sürecinde, eşzamanlı).
    backupWindow = { from: performance.now(), to: null, kind: "otomatik" };
    const auto = await server.ask("auto-backup");
    backupWindow.to = performance.now();
    backups.push({ tur: "otomatik (zamanlayıcı turu)", ms: r0(auto.ms), hata: auto.error, dosyalar: auto.results, pencere: { ...backupWindow } });
    await sleep(SECONDS * 350);
    backupWindow = { from: performance.now(), to: null, kind: "elle" };
    const manualAt = performance.now();
    const response = await admin.post("/api/admin/backups", { scope: "all" });
    backupWindow.to = performance.now();
    const data = unwrap(response);
    backups.push({ tur: "elle (Şimdi Yedek Al — Tüm Şirketler)", ms: r0(performance.now() - manualAt), durum: response.status, hata: response.status === 200 ? "" : JSON.stringify(response.data).slice(0, 300), dosyalar: (data?.backups || []).map(item => ({ name: item.name, path: path.join(item.folder || "", item.name), size: item.size })), pencere: { ...backupWindow } });
  };
  await asamaKos("insan", INSAN, SECONDS, yedekle);
  await ayniAnda();
  await asamaKos("sinir", SINIR, KISA);
  // Ekran: 30 kişi durdu; gerçek pencereler sunucuyla yalnız.
  asama = "ekran";
  for (const w of kisiler) w.acik = null;
  if (WINDOWS > 0) {
    const { chromium } = await import("playwright");
    browser = await chromium.launch();
    for (let i = 0; i < Math.min(WINDOWS, SCREEN_USERS.length); i += 1) windows.push({ user: SCREEN_USERS[i], ...(await openPage(SCREEN_USERS[i])) });
    result.ekranGiris = windows.map(item => r0(item.loginMs));
    for (const w of windows) screen.bellek[w.user] = { bas: await heap(w.page) };
    await server.ask("loop-reset");
    const basladi = performance.now();
    const loops = [];
    if (windows[0]) loops.push(cariLoop(windows[0].page).catch(error => screen.hatalar.push(`cari döngüsü: ${error.message}`)));
    if (windows[1]) loops.push(bankaLoop(windows[1].page).catch(error => screen.hatalar.push(`banka döngüsü: ${error.message}`)));
    if (windows[2]) loops.push(raporLoop(windows[2].page).catch(error => screen.hatalar.push(`rapor döngüsü: ${error.message}`)));
    await sleep(KISA * 1000);
    stop = true;
    await Promise.all(loops);
    await asamaBitti("ekran", basladi);
    for (const w of windows) {
      screen.bellek[w.user].son = await heap(w.page);
      screen.donma[w.user] = await w.page.evaluate(() => ({ toplamMs: Math.round(window.__longTasks || 0), enUzunMs: Math.round(window.__longest || 0) })).catch(() => null);
    }
    await browser.close();
  }
  for (const w of kisiler) w.client.close();
  const elapsed = (performance.now() - t0) / 1000;
  const loop = await server.ask("loop");
  // Ekrandan yazılan masraflar: bağımsız deftere (listede göründüyse kaydedilmiştir; görünmeyenler veri tabanından denetlenir).
  // İz TAM eşleşir: "…-E1" "…-E11", "…-E13"ün öneki olduğundan alt dize araması (11.10.2026 hız düzeltmesinden sonra ekran 11 masraf
  // kaydedebildi; önceden sunucu yavaşken düzey başına 1) tek kaydı "5 kez (çift kayıt)" sayıp bağımsız deftere yazmıyordu (yanlış fark).
  const exact = mark => new RegExp(`${mark.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![0-9])`);
  for (const item of screen.banka.filter(row => row.kaydetIz)) {
    const found = unwrap(await admin.get(at(`/api/workspace/bank/movements?status=all&limit=50&q=${encodeURIComponent(item.kaydetIz)}`, ctx["001"].id)));
    const rows = (found?.rows || []).filter(row => exact(item.kaydetIz).test(JSON.stringify(row)));
    item.veritabaninda = rows.length;
    if (rows.length === 1) book("001", "bank", -item.kaydetTutar, item.kaydetHesap);
    else if (rows.length > 1) hatalar.push(`ekrandan masraf ${item.kaydetIz} veritabanında ${rows.length} kez (çift kayıt)`);
    // Görünmeyen kayıt: yazılmış mı (liste gecikmesi) yoksa hiç yazılmamış mı (soru/hata) kayıtta ayrı okunur (13.10.2026 kök neden dersi).
    if (item.kaydetListedeMs === -1 && rows.length === 1) {
      item.kaydetListede = listedeki(item.kaydetNolar || [], islemNo(rows[0]));
      screen.hatalar.push(`ekrandan masraf ${item.kaydetIz} kaydedildi, ${SABIR / 1000} sn'de listede görünmedi: ${item.kaydetListede}`);
    }
    if (item.kaydetListedeMs === -1 && rows.length === 0) screen.hatalar.push(`ekrandan masraf ${item.kaydetIz} KAYDEDİLMEDİ (sorular ${JSON.stringify(item.kaydetOnay || [])}, POST ${JSON.stringify(item.kaydetDurum || [])}, form hatası “${item.kaydetHata || ""}”)`);
  }

  // ---------- Yedek bütünlüğü ----------
  for (const backup of backups) {
    for (const file of backup.dosyalar || []) {
      const full = path.isAbsolute(file.path) ? file.path : findBackup(backupDir, file.name);
      try {
        const db = new DatabaseSync(full, { readOnly: true });
        try {
          file.integrity = db.prepare("PRAGMA integrity_check").all().map(row => Object.values(row)[0]).join(",");
        } finally {
          db.close();
        }
        file.paraSatiri = (await countMoney(full)).money;
        file.klasor = path.basename(path.dirname(full));
      } catch (error) {
        file.integrity = `açılamadı: ${error.message}`;
      }
      check(!(file.integrity !== "ok"), `yedek ${file.name} integrity_check: ${file.integrity}`);
    }
    check(!(backup.hata), `${backup.tur}: ${backup.hata}`);
    check(!(!(backup.dosyalar || []).length), `${backup.tur}: dosya yok`);
  }

  // ---------- Sonra: Mutabakat Testi + bağımsız toplamlar ----------
  const after = {};
  for (const code of ["001", "002"]) {
    const c = ctx[code];
    const integrityAt = performance.now();
    const integrity = unwrap(await admin.get(at("/api/workspace/ledger/integrity", c.id)));
    const integrityMs = performance.now() - integrityAt;
    const program = await programBalances(scoped(admin, c.id));
    const L = ledger[code];
    const want = { cash: c.expect.cash + L.cash, bank: c.expect.bank + L.bank };
    const got = { cash: program.cash, bank: program.bank };
    const accountRows = program.banks.filter(bank => c.expect.accounts[bank.id] !== undefined).map(bank => ({ hesap: `${bank.bankName} · ${bank.name}`, program: Number(bank.balanceMinor), bagimsiz: (c.expect.accounts[bank.id] ?? 0) + (L.accounts[bank.id] || 0) }));
    after[code] = {
      mutabakatTesti: integrity?.ok === true ? "TAMAM" : `SORUN: ${JSON.stringify(integrity?.failures || integrity).slice(0, 400)}`,
      mutabakatTestiMs: r0(integrityMs),
      kasa: { program: tl(got.cash), bagimsiz: tl(want.cash), fark: tl(got.cash - want.cash) },
      banka102: { program: tl(got.bank), bagimsiz: tl(want.bank), fark: tl(got.bank - want.bank) },
      hesaplar: accountRows.map(row => ({ ...row, program: tl(row.program), bagimsiz: tl(row.bagimsiz), fark: tl(row.program - row.bagimsiz) })),
      yukDefteri: { kasa: tl(L.cash), banka: tl(L.bank) },
    };
    check(!(integrity?.ok !== true), `${code} Mutabakat Testi: ${after[code].mutabakatTesti}`);
    check(!(got.cash !== want.cash), `${code} Kasa (100): program ${tl(got.cash)} ≠ bağımsız ${tl(want.cash)}`);
    check(!(got.bank !== want.bank), `${code} Banka (102): program ${tl(got.bank)} ≠ bağımsız ${tl(want.bank)}`);
    for (const row of accountRows) check(row.program === row.bagimsiz, `${code} ${row.hesap}: program ${tl(row.program)} ≠ bağımsız ${tl(row.bagimsiz)}`);
  }
  check(!server.exited, "sunucu süreci yük sırasında kapandı");
  const enCokBellek = server.peakRssMB();
  await server.close();
  if (profileDir) {
    const file = readdirSync(profileDir).find(name => name.endsWith(".cpuprofile"));
    result.sunucuProfil = file ? summarizeProfile(path.join(profileDir, file)) : "profil dosyası yok";
  }
  const moneyAfter = {};
  for (const company of companyFiles(dataDir)) moneyAfter[company.code] = (await countMoney(company.file)).money;
  // Yedekteki para satırı, yükün başındaki ve sonundaki canlı sayının arasında (yedek yazım sırasında alındı; tasarım §1 madde 13).
  for (const backup of backups) for (const file of backup.dosyalar || []) {
    const code = Object.keys(moneyBefore).find(key => String(file.klasor || "").startsWith(key));
    check(code && file.paraSatiri >= moneyBefore[code] && file.paraSatiri <= moneyAfter[code], `yedek ${file.klasor}/${file.name}: ${file.paraSatiri} para satırı, canlıda ${moneyBefore[code]} → ${moneyAfter[code]} arasında değil`);
  }
  // İzli (marker) yazımların veri tabanındaki sayısı = yük üreticisinin 200 saydığı yazımlar (kayıp/çift kayıt yok).
  const marks = {};
  for (const company of companyFiles(dataDir)) {
    const db = new DatabaseSync(company.file, { readOnly: true });
    try {
      const columns = table => new Set(db.prepare(`PRAGMA table_info(${table})`).all().map(row => row.name));
      const live = table => (columns(table).has("deleted_at") ? " AND deleted_at IS NULL" : "");
      marks[company.code] = {
        cariHareketi: db.prepare(`SELECT COUNT(*) AS n FROM account_entries WHERE note = ?${live("account_entries")}`).get(marker).n,
        fatura: db.prepare(`SELECT COUNT(*) AS n FROM invoices WHERE note = ? AND status = 'issued'${live("invoices")}`).get(marker).n,
        bankaOlayi: db.prepare("SELECT COUNT(*) AS n FROM fin_events WHERE description LIKE ? AND status = 'active'").get(`${marker}%`).n,
      };
    } catch (error) {
      marks[company.code] = { hata: error.message };
    } finally {
      db.close();
    }
  }
  // İzli kayıt ↔ yük üreticisinin 200 saydığı yazımlar (kayıp ya da çift kayıt yok).
  const okOf = (code, list) => samples.filter(sample => list.includes(sample.kind) && sample.status === 200 && sample.company === code).length;
  for (const code of ["001", "002"]) {
    const m = marks[code] || {};
    const want = {
      cariHareketi: okOf(code, ["Cari tahsilat (nakit)", "Cari tahsilat (havale)", "Cari ödeme (nakit)"]),
      fatura: okOf(code, ["Satış faturası (peşin nakit)"]),
      bankaOlayi: okOf(code, ["Banka Fişi (masraf)", "Bankalar arası transfer"]) + (code === "001" ? screen.banka.filter(item => item.veritabaninda === 1).length + screen.banka.filter(item => item.baskasininDurum === 200).length : 0),
    };
    m.beklenen = want;
    for (const key of Object.keys(want)) check(m[key] === want[key], `${code} izli ${key}: veri tabanında ${m[key]} ≠ 200 dönen ${want[key]}`);
  }

  // ---------- Özet ----------
  const tablo = ad => [...new Set(samples.filter(sample => !ad || sample.asama === ad).map(sample => sample.kind))].map(kind => {
    const list = samples.filter(sample => sample.kind === kind && (!ad || sample.asama === ad));
    const ok = list.filter(sample => sample.status === 200).map(sample => sample.ms);
    return { tur: kind, adet: list.length, p50: r0(pct(ok, 50)), p95: r0(pct(ok, 95)), enCok: r0(Math.max(0, ...ok)), durum: ad ? undefined : statuses[kind] };
  });
  const table = tablo("");
  const all = samples.filter(sample => sample.status === 200).map(sample => sample.ms);
  const insanda = samples.filter(sample => sample.asama === "insan");
  const inBackup = insanda.filter(sample => sample.inBackup && sample.status === 200).map(sample => sample.ms);
  const outBackup = insanda.filter(sample => !sample.inBackup && sample.status === 200).map(sample => sample.ms);
  const unexpected = samples.filter(sample => sample.status !== 200 && !(sample.status === 409 && EXPECTED_409.has(sample.code)));
  const expected409 = samples.filter(sample => sample.status === 409 && EXPECTED_409.has(sample.code));
  const writesOk = samples.filter(sample => sample.status === 200 && ["Cari tahsilat (nakit)", "Cari tahsilat (havale)", "Cari ödeme (nakit)", "Satış faturası (peşin nakit)", "Banka Fişi (masraf)", "Bankalar arası transfer"].includes(sample.kind)).length;
  result.sunucu = {
    istek: samples.length,
    istekSn: +(samples.length / elapsed).toFixed(1),
    yazimBasarili: writesOk,
    genel: { p50: r0(pct(all, 50)), p95: r0(pct(all, 95)), enCok: r0(Math.max(0, ...all)) },
    yedekSirasinda: { adet: inBackup.length, p50: r0(pct(inBackup, 50)), p95: r0(pct(inBackup, 95)), enCok: r0(Math.max(0, ...inBackup)) },
    yedekDisinda: { p50: r0(pct(outBackup, 50)), p95: r0(pct(outBackup, 95)), enCok: r0(Math.max(0, ...outBackup)) },
    turler: table,
    beklenen409: expected409.reduce((o, sample) => ((o[sample.code] = (o[sample.code] || 0) + 1), o), {}),
    beklenmeyen: unexpected.reduce((o, sample) => ((o[`${sample.status} ${sample.code || ""}`.trim()] = (o[`${sample.status} ${sample.code || ""}`.trim()] || 0) + 1), o), {}),
    olayDongusu: { p50: +loop.p50.toFixed(1), p95: +loop.p95.toFixed(1), p99: +loop.p99.toFixed(1), enCok: r0(loop.max), rssMB: Math.round(loop.rss / 1e6), enCokBellekMB: enCokBellek },
  };
  // Kişinin gördüğü iş (yolun bütün istekleri) — aşama aşama; asıl sonuç "insan".
  const isOzeti = ad => [...new Set(isler.filter(item => item.asama === ad).map(item => item.ad))].map(isAdi => {
    const list = isler.filter(item => item.asama === ad && item.ad === isAdi);
    const ok = list.filter(item => item.ok).map(item => item.ms);
    return { is: isAdi, adet: list.length, basarisiz: list.length - ok.length, p50: r0(pct(ok, 50)), p95: r0(pct(ok, 95)), enCok: r0(Math.max(0, ...ok)) };
  });
  result.asamalar = Object.fromEntries(Object.entries(asamaSuresi).map(([ad, sure]) => {
    const ok = isler.filter(item => item.asama === ad && item.ok).map(item => item.ms);
    return [ad, { ...sure, is: { adet: ok.length, p50: r0(pct(ok, 50)), p95: r0(pct(ok, 95)), enCok: r0(Math.max(0, ...ok)), birSaniyeAlti: ok.length ? +((ok.filter(ms => ms < 1000).length / ok.length) * 100).toFixed(1) : null }, isler: isOzeti(ad), istekler: tablo(ad), otuzSnAsan: asan[ad] || 0 }];
  }));
  result.raporSatir = Object.fromEntries(Object.entries(raporSatir).sort().map(([ad, list]) => [ad, { adet: list.length, satir: list.find(item => item.satir !== undefined)?.satir ?? null, kb: Math.max(...list.map(item => item.kb)), enCokMs: Math.max(...list.map(item => item.ms)) }]));
  for (const ad of ["insan", "ayniAnda", "sinir"]) check(result.asamalar[ad]?.is.adet > 0, `${ad} aşamasında tamamlanan iş yok`);
  result.sunucu.besyuz = samples.filter(sample => sample.status >= 500).length;
  result.sunucu.kopan = samples.filter(sample => !sample.status).length;
  result.sunucu.yinelenenBaglanti = baglanti.yinelenen;
  check(!(unexpected.length), `beklenmeyen yanıt: ${JSON.stringify(result.sunucu.beklenmeyen)}`);
  const cariLags = screen.cari.flatMap(item => item.lags);
  const cariSearch = screen.cari.map(item => item.searchMs);
  const field = (list, key) => list.map(item => item[key]).filter(value => Number.isFinite(value) && value >= 0);
  const stat = list => ({ adet: list.length, p50: r0(pct(list, 50)), p95: r0(pct(list, 95)), enCok: list.length ? r0(Math.max(...list)) : null });
  result.ekran = {
    girisMs: result.ekranGiris,
    cariPencereAcilisMs: screen.cariAcilisMs ?? null,
    bankaPencereAcilisMs: screen.bankaAcilisMs ?? null,
    hareketlerIlkMs: screen.hareketlerIlkMs ?? null,
    cariTusHarf: stat(cariLags.filter(value => value >= 0)),
    cariAramaSonucu: stat(cariSearch.filter(value => value >= 0)),
    cariAramaZamanAsimi: cariSearch.filter(value => value < 0).length + cariLags.filter(value => value < 0).length,
    hareketSuzgec: stat(field(screen.banka, "suzgecMs")),
    hareketDahaFazla: stat(field(screen.banka, "dahaFazlaMs")),
    hesapSecenegi: stat(field(screen.banka, "secenekMs")),
    suzgecBasarisiz: screen.banka.filter(item => item.suzgecHata).length,
    suzgecDurumlari: screen.banka.filter(item => item.suzgecDurum).slice(0, 3).map(item => item.suzgecDurum),
    dahaFazlaBasarisiz: screen.banka.filter(item => item.dahaFazlaHata).length,
    dahaFazlaDurumlari: screen.banka.filter(item => item.dahaFazlaDurum).slice(0, 3).map(item => item.dahaFazlaDurum),
    kaydetListede: stat(field(screen.banka, "kaydetListedeMs")),
    kaydetGorunmedi: screen.banka.filter(item => item.kaydetListedeMs === -1).length,
    kaydetYazilmadi: screen.banka.filter(item => item.kaydetIz && item.kaydetListedeMs === -1 && !item.veritabaninda).length,
    kaydetListedeDurum: screen.banka.filter(item => item.kaydetListede).map(item => item.kaydetListede),
    bankaTur: screen.banka.length,
    bankaYenidenAcilis: screen.banka.filter(item => item.yenidenAcildi).length,
    // Ekrandan kaydedilen her masraf: iz, tutar (kuruş), veri tabanında kaç kez (1 olmalı), listede görünme süresi, yanıtlanan sorular
    // (Benzer İşlem / Eksi Bakiye), POST /vouchers durumları, formda kalan hata (boş olmalı).
    kaydedilenler: screen.banka.filter(item => item.kaydetIz).map(item => ({ iz: item.kaydetIz, kurus: item.kaydetTutar, veritabaninda: item.veritabaninda, listedeMs: item.kaydetListedeMs, sorular: item.kaydetOnay || [], post: item.kaydetDurum || [], hata: item.kaydetHata || "" })),
    baskasininKaydiListede: stat(field(screen.banka, "baskasininKaydiMs")),
    baskasininKaydiGorunmedi: screen.banka.filter(item => item.baskasininListede && item.baskasininListede !== "göründü").length,
    baskasininListedeDurum: screen.banka.filter(item => item.baskasininListede).map(item => item.baskasininListede),
    raporlarAcilis: stat(field(screen.rapor, "raporlarAcilisMs")),
    bankaBakiyeOnIzleme: stat(field(screen.rapor, "onIzlemeMs")),
    pdf: { ...stat(field(screen.rapor, "pdfMs")), durumlar: [...new Set(screen.rapor.map(item => item.pdfDurum).filter(Boolean))], bayt: screen.rapor.find(item => item.pdfBayt)?.pdfBayt ?? null },
    excel: { ...stat(field(screen.rapor, "excelMs")), durumlar: [...new Set(screen.rapor.map(item => item.excelDurum).filter(Boolean))], bayt: screen.rapor.find(item => item.excelBayt)?.excelBayt ?? null },
    yedekSirasindaCari: stat(screen.cari.filter(item => item.inBackup).map(item => item.searchMs).filter(value => value >= 0)),
    yedekSirasindaRapor: stat(field(screen.rapor.filter(item => item.inBackup), "onIzlemeMs")),
    donma: screen.donma,
    bellekMB: screen.bellek,
    kararsizTiklama: unstable,
    hatalar: screen.hatalar,
  };
  check(!(screen.rapor.some(item => item.pdfDurum && item.pdfDurum !== 200) || screen.rapor.some(item => item.excelDurum && item.excelDurum !== 200)), "ekran: PDF/Excel 200 dönmedi");
  const kayip = [...result.ekran.kaydetListedeDurum, ...result.ekran.baskasininListedeDurum].filter(durum => durum === "KAYIP" || durum === "okunamadı").length;
  check(!(result.ekran.kaydetYazilmadi || kayip), `ekran: kaydedilmeyen masraf ${result.ekran.kaydetYazilmadi}, güncel listede bulunmayan kayıt ${kayip}`);
  result.yedekler = backups;
  result.sonra = after;
  result.paraSatiri = { once: moneyBefore, sonra: moneyAfter };
  result.izliKayit = marks;
  result.sureSn = +elapsed.toFixed(1);
  result.sonuc = { hatalar, denetim: checks.length, gecen: checks.filter(item => item.ok).length };
  log(JSON.stringify({ kullanici: users, asamalar: Object.fromEntries(Object.entries(result.asamalar).map(([ad, a]) => [ad, { ...a, isler: undefined, istekler: undefined }])), sunucu: { ...result.sunucu, turler: undefined }, ekran: { ...result.ekran, hatalar: result.ekran.hatalar.length } }, null, 1));
  log(`turler: ${table.map(row => `${row.tur} n=${row.adet} p50=${row.p50} p95=${row.p95} max=${row.enCok} ${JSON.stringify(row.durum)}`).join("\n        ")}`);
  for (const ad of Object.keys(result.asamalar)) log(`işler (${ad}):\n        ${result.asamalar[ad].isler.map(row => `${row.is} n=${row.adet} başarısız=${row.basarisiz} p50=${row.p50} p95=${row.p95} max=${row.enCok}`).join("\n        ")}`);
  log(`rapor satırları: ${JSON.stringify(result.raporSatir)}`);
  log(`yedek: ${backups.map(item => `${item.tur} ${item.ms} ms ${item.dosyalar?.map(file => `${file.klasor}/${file.name} ${file.integrity} ${file.paraSatiri}`).join(", ")}`).join(" | ")}`);
  log(`sonra: ${JSON.stringify(after)}`);
  log(`izli kayıt: ${JSON.stringify(marks)} · para satırı önce ${JSON.stringify(moneyBefore)} sonra ${JSON.stringify(moneyAfter)}`);
  log(`hatalar: ${hatalar.length ? hatalar.join(" | ") : "yok"}`);
  if (!YERINDE) rmSync(work, { recursive: true, force: true });
  return result;
}

// CPU profili özeti: server/ altındaki işlevlerin kapsayıcı payı (%), en çok 25.
function summarizeProfile(file) {
  const profile = JSON.parse(readFileSync(file, "utf8"));
  const nodes = new Map(profile.nodes.map(node => [node.id, node]));
  const parent = new Map();
  for (const node of profile.nodes) for (const child of node.children || []) parent.set(child, node.id);
  const counts = new Map();
  for (const sample of profile.samples) counts.set(sample, (counts.get(sample) || 0) + 1);
  const key = node => `${node.callFrame.functionName || "(anon)"} ${node.callFrame.url.replace(/^.*\/(server)\//, "$1/")}:${node.callFrame.lineNumber + 1}`;
  const incl = new Map();
  let busy = 0;
  for (const [nodeId, n] of counts) {
    if (nodes.get(nodeId).callFrame.functionName === "(idle)") continue;
    busy += n;
    const seen = new Set();
    for (let cur = nodeId; cur; cur = parent.get(cur)) {
      const k = key(nodes.get(cur));
      if (seen.has(k)) continue;
      seen.add(k);
      incl.set(k, (incl.get(k) || 0) + n);
    }
  }
  const total = profile.samples.length;
  return { ornek: total, mesgulYuzde: +((busy / total) * 100).toFixed(1), kapsayici: [...incl].filter(([k]) => k.includes("server/")).sort((a, b) => b[1] - a[1]).slice(0, 25).map(([k, v]) => `${((v / total) * 100).toFixed(1)}% ${k}`) };
}

function findBackup(dir, name) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      const found = findBackup(full, name);
      if (found) return found;
    } else if (entry.name === name) return full;
  }
  return "";
}

