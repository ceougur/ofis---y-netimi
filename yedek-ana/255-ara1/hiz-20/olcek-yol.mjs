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
//    çalışır: cari tahsilat (nakit / havale + hesap), cari ödeme (nakit), peşin satış faturası, Banka Fişi (masraf), bankalar arası transfer,
//    rapor açma (Banka Bakiye / Banka Hareket / Banka ve POS Hareketleri), cari arama, Banka Hareketleri listesi. Bekleme her işlem arasında
//    0,5–1,5 sn (yoğun ofis). Aynı sırada: otomatik yedek (zamanlayıcının bir turu, app.runDueBackups) ve elle "Şimdi Yedek Al — Tüm Şirketler"
//    (POST /api/admin/backups). Chromium'da 3 gerçek pencere (ayrı personel): Cari araması (tuş → harf, son tuş → sonuç), Banka → Hareketler
//    (açılış, hesap süzgeci, Daha Fazla, ekrandan + Masraf Kaydet → listede görünme, başkasının kaydı açık listede görünme), Raporlar → Banka
//    Bakiye Raporu (ön izleme + PDF + Excel); her pencerede uzun görev (donma) toplamı ve JS belleği.
// 3) SONUÇ: her işlem türünde p50/p95/en çok, durum kodları (beklenen 409'lar ayrı), sunucunun olay döngüsü gecikmesi, yedek süresi + her yedek
//    dosyasında integrity_check, sonunda Mutabakat Testi (GET /ledger/integrity) iki şirkette, para toplamları BAĞIMSIZ hesapla: önce = motorun
//    bağımsız modeli (koşu sonunda programla kuruşu kuruşuna aynı), sonra = önce + yük üreticisinin kendi defteri (yalnız 200 dönen yazımlar).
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
const THINK = String(opt("bekleme", "500-1500")).split("-").map(Number);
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

/** Personel (rol Muhasebe) ve ekran kullanıcıları: eksik olan açılır, iki şirkette yetkilenir, Kurulum Sihirbazı kapatılır (ölçüm sihirbazı değil, işi ölçer). */
async function personel(admin, base, count) {
  const var_ = new Set((unwrap(await admin.get("/api/admin/users")).users || unwrap(await admin.get("/api/admin/users"))).map(user => user.username));
  const ids = (unwrap(await admin.get("/api/companies")).companies || []).map(company => company.id);
  for (const username of [...Array.from({ length: count }, (_, i) => staffName(i)), ...SCREEN_USERS]) {
    if (var_.has(username)) continue;
    const created = await admin.post("/api/admin/users", { username, name: `Ölçek ${username}`, role: "muhasebe", password: STAFF_PASS, mustChangePassword: false });
    if (created.status !== 200) throw new Error(`kullanıcı ${username}: ${created.status} ${JSON.stringify(created.data).slice(0, 200)}`);
    const user = unwrap(created);
    const access = await admin.put(`/api/companies/access/${user.id || user.user?.id}`, { companies: ids });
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
    const items = (unwrap(await admin.get(at("/api/workspace/stock?limit=200", id))).items || []).filter(item => item.kind === "product" && !item.deletedAt);
    const demand = banks.filter(bank => bank.kind === "demand" && bank.status === "active");
    ctx[code] = {
      id,
      expect: { cash: want.kasa, bank: want.banka, accounts: want.hesaplar },
      programBefore: { gl100: program.cash, gl102: program.bank },
      accounts,
      items,
      demand,
    };
    check(!(ctx[code].programBefore.gl100 !== ctx[code].expect.cash || ctx[code].programBefore.gl102 !== ctx[code].expect.bank), `${code} önce: program 100=${tl(ctx[code].programBefore.gl100)} 102=${tl(ctx[code].programBefore.gl102)} ≠ defter ${tl(ctx[code].expect.cash)} / ${tl(ctx[code].expect.bank)}`);
    if (demand.length < 2 || !accounts.length || !items.length) throw new Error(`${code}: yük için veri eksik (hesap ${demand.length}, cari ${accounts.length}, ürün ${items.length})`);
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
  const record = (kind, ms, response, startedAt, companyOf = "") => {
    const code = response?.data?.code || response?.data?.data?.code || "";
    const key = response ? `${response.status}${response.status === 200 ? "" : ` ${code || "—"}`}` : "ağ hatası";
    statuses[kind] ||= {};
    statuses[kind][key] = (statuses[kind][key] || 0) + 1;
    samples.push({ kind, ms, status: response?.status ?? 0, code, company: companyOf, startedAt, inBackup: Boolean(backupWindow && startedAt >= backupWindow.from && startedAt <= (backupWindow.to ?? Infinity)) });
  };
  const rand = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));
  const pick = list => list[Math.floor(Math.random() * list.length)];

  // Rapor uçları: katalogdan, bugün 200 dönenler.
  const reportIds = [];
  const probe = createClient(BASE);
  await probe.login(staffName(0), STAFF_PASS);
  result.raporDisi = {};
  for (const id of ["banka-bakiye", "banka-hareket", "banka-pos-hareketleri", "banka-masraf", "kasa-hareketleri", "cari-mizan"]) {
    const response = await probe.get(at(`/api/workspace/report-center/${id}?from=${today.slice(0, 4)}-01-01&to=${today}`, C["001"].id));
    if (response.status === 200) reportIds.push(id);
    else result.raporDisi[id] = `${response.status} ${String(response.data?.error || "").slice(0, 120)}`;
  }
  result.raporlar = reportIds;
  log(`raporlar (Muhasebe rolüyle 200): ${reportIds.join(", ")} · dışında: ${JSON.stringify(result.raporDisi)}`);

  const acik = [];
  const LISTE = "/api/workspace/accounts?q=&type=&group=&subgroup=&status=&balance=&sort=&limit=300&offset=0";
  const haber = (kim, code) => { for (const w of acik) if (w.kim !== kim && w.code === code && !w.t) w.t = setTimeout(() => w.yenile(), Math.max(800, 1500 - (Date.now() - w.son))); };
  async function worker(index) {
    const client = createClient(BASE);
    const w = { kim: index, code: index % 5 === 4 ? "002" : "001", son: 0, t: null };
    const pencere = index % 4 === 0 ? ["Açık pencere yenileme: banka hareketleri", "/api/workspace/bank/movements?limit=50"] : index % 4 === 1 ? ["Açık pencere yenileme: cari kartı", `/api/workspace/accounts/${ctx[w.code].accounts[index * 7].id}`] : ["Açık pencere yenileme: cari listesi", LISTE];
    w.yenile = async () => { w.t = null; if (stop) return; w.son = Date.now(); const t = performance.now(); try { const r = await client.get(at(pencere[1], ctx[w.code].id)); record(pencere[0], performance.now() - t, r, t, w.code); } catch { record(pencere[0], performance.now() - t, null, t, w.code); } };
    const username = staffName(index);
    const login = await client.login(username, STAFF_PASS);
    if (login.status !== 200) throw new Error(`${username} girişi ${login.status}`);
    acik.push(w);
    await sleep(rand(0, THINK[1]));
    while (!stop) {
      const code = w.code;
      const c = ctx[code];
      const id = c.id;
      const roll = Math.random();
      if (roll < 0.43) for (const [ad, yol] of [["Yol 1: Cari penceresi açılır", LISTE], ["Yol 2: cari kartı açılır", `/api/workspace/accounts/${pick(c.accounts).id}`]]) {
        const t = performance.now(); let r = null; try { r = await client.get(at(yol, id)); } catch { r = null; } record(ad, performance.now() - t, r, t, code); await sleep(rand(1000, 3000));
      }
      const startedAt = performance.now();
      let kind = "";
      let response = null;
      let effect = null;
      try {
        if (roll < 0.14) {
          kind = "Cari tahsilat (nakit)";
          const amount = rand(1000, 50000);
          effect = () => book(code, "cash", amount);
          response = await client.post(at(`/api/workspace/accounts/${pick(c.accounts).id}/entries`, id), { kind: "in", amount: amountText(amount), method: "cash", date: today, note: marker, requestId: randomUUID() });
        } else if (roll < 0.26) {
          kind = "Cari tahsilat (havale)";
          const amount = rand(5000, 200000);
          const bank = pick(c.demand);
          effect = () => book(code, "bank", amount, bank.id);
          response = await client.post(at(`/api/workspace/accounts/${pick(c.accounts).id}/entries`, id), { kind: "in", amount: amountText(amount), method: "bank", bankAccountId: bank.id, date: today, note: marker, requestId: randomUUID(), similarOk: true });
        } else if (roll < 0.33) {
          kind = "Cari ödeme (nakit)";
          const amount = rand(100, 3000);
          effect = () => book(code, "cash", -amount);
          response = await client.post(at(`/api/workspace/accounts/${pick(c.accounts).id}/entries`, id), { kind: "out", amount: amountText(amount), method: "cash", date: today, note: marker, requestId: randomUUID() });
        } else if (roll < 0.43) {
          kind = "Satış faturası (peşin nakit)";
          const price = rand(1, 40) * 5;
          const total = price * 120;
          effect = () => book(code, "cash", total);
          response = await client.post(at("/api/workspace/invoices", id), { kind: "sale", accountId: pick(c.accounts).id, issueDate: today, note: marker, lines: [{ itemId: pick(c.items).id, name: "", qty: 1, unitPrice: price, discountRate: 0, vatRate: 20 }], payment: { cash: [{ amount: total / 100, method: "cash" }], cheques: [], endorse: [], rest: "open" }, force: true, requestId: randomUUID() });
        } else if (roll < 0.50) {
          kind = "Banka Fişi (masraf)";
          const amount = rand(500, 5000);
          const bank = pick(c.demand);
          effect = () => book(code, "bank", -amount, bank.id);
          response = await client.post(at("/api/workspace/bank/vouchers", id), { type: "fee", accountId: bank.id, date: today, amount: amountText(amount), feeType: "eft", tax: "bsmv_incl", description: marker, similarOk: true, requestId: randomUUID() });
        } else if (roll < 0.56) {
          kind = "Bankalar arası transfer";
          const amount = rand(1000, 100000);
          const [from, to] = Math.random() < 0.5 ? [c.demand[0], c.demand[1]] : [c.demand[1], c.demand[0]];
          effect = () => {
            book(code, "bank", -amount, from.id);
            book(code, "bank", amount, to.id);
          };
          response = await client.post(at("/api/workspace/bank/transfers", id), { accountId: from.id, toAccountId: to.id, amount: amountText(amount), date: today, description: marker, similarOk: true, requestId: randomUUID() });
        } else if (roll < 0.72) {
          kind = "Rapor açma";
          const report = pick(reportIds);
          response = await client.get(at(`/api/workspace/report-center/${report}?from=${today.slice(0, 4)}-01-01&to=${today}`, id));
        } else if (roll < 0.88) {
          kind = "Cari arama";
          const name = pick(c.accounts).name || "a";
          response = await client.get(at(`/api/workspace/accounts/search?q=${encodeURIComponent(name.slice(0, rand(2, 5)))}`, id));
        } else {
          kind = "Banka Hareketleri listesi";
          response = await client.get(at(`/api/workspace/bank/movements?limit=50${Math.random() < 0.5 ? `&account=${pick(c.demand).id}` : ""}`, id));
        }
      } catch (error) {
        response = null;
        record(kind || "?", performance.now() - startedAt, null, startedAt, code);
        await sleep(rand(THINK[0], THINK[1]));
        continue;
      }
      const ms = performance.now() - startedAt;
      record(kind, ms, response, startedAt, code);
      if (response.status === 200 && effect) effect();
      if (response.status === 200 && effect) haber(index, code);
      await sleep(rand(THINK[0], THINK[1]));
    }
  }

  // ---------- Tarayıcı pencereleri ----------
  // Açık listede kaydın hâli, İşlem No'larla (tasarım D8): göründü; taştı (liste güncel, ondan yeni kayıtlar ilk sayfayı doldurmuş); liste geride (henüz yenilenmedi —
  // süre konusu); KAYIP (listede hem ondan yeni hem ondan eski kayıt var, kendisi yok — yalnız bu doğruluk hatasıdır).
  const islemNo = value => Number(/BNK-\d{4}-(\d+)/.exec(typeof value === "string" ? value : JSON.stringify(value ?? ""))?.[1] || 0);
  const ekrandakiNolar = page => page.$$eval(".hof-bank-modal .hof-bank-moves tbody tr[data-event]", list => list.map(row => Number(/BNK-\d{4}-(\d+)/.exec(row.textContent)?.[1] || 0)).filter(Boolean)).catch(() => []);
  const listedeki = (nolar, no) => (!no || !nolar.length ? "okunamadı" : nolar.includes(no) ? "göründü" : nolar.every(item => item > no) ? "taştı" : nolar.every(item => item < no) ? "liste geride" : "KAYIP");
  const { chromium } = await import("playwright");
  const browser = await chromium.launch();
  const MODAL = ".hof-modal-backdrop.is-visible";
  const bankWin = ".hof-bank-modal";
  const screen = { cari: [], banka: [], rapor: [], bellek: {}, donma: {}, hatalar: [] };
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
  for (let i = 0; i < Math.min(WINDOWS, SCREEN_USERS.length); i += 1) windows.push({ user: SCREEN_USERS[i], ...(await openPage(SCREEN_USERS[i])) });
  result.ekranGiris = windows.map(item => r0(item.loginMs));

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

  // ---------- Koşu ----------
  for (const w of windows) screen.bellek[w.user] = { bas: await heap(w.page) };
  await server.ask("loop-reset");
  const t0 = performance.now();
  const loops = [];
  if (windows[0]) loops.push(cariLoop(windows[0].page).catch(error => screen.hatalar.push(`cari döngüsü: ${error.message}`)));
  if (windows[1]) loops.push(bankaLoop(windows[1].page).catch(error => screen.hatalar.push(`banka döngüsü: ${error.message}`)));
  if (windows[2]) loops.push(raporLoop(windows[2].page).catch(error => screen.hatalar.push(`rapor döngüsü: ${error.message}`)));
  const workers = Array.from({ length: users }, (_, i) => worker(i).catch(error => hatalar.push(`personel ${i + 1}: ${error.message}`)));
  const backups = [];
  const backupTask = (async () => {
    await sleep(SECONDS * 300);
    if (stop) return;
    // Otomatik yedek: zamanlayıcının bir turu (bütün şirketler; sunucu sürecinde, eşzamanlı).
    backupWindow = { from: performance.now(), to: null, kind: "otomatik" };
    const auto = await server.ask("auto-backup");
    backupWindow.to = performance.now();
    backups.push({ tur: "otomatik (zamanlayıcı turu)", ms: r0(auto.ms), hata: auto.error, dosyalar: auto.results, pencere: { ...backupWindow } });
    await sleep(SECONDS * 350);
    if (stop) return;
    backupWindow = { from: performance.now(), to: null, kind: "elle" };
    const manualAt = performance.now();
    const response = await admin.post("/api/admin/backups", { scope: "all" });
    backupWindow.to = performance.now();
    const data = unwrap(response);
    backups.push({ tur: "elle (Şimdi Yedek Al — Tüm Şirketler)", ms: r0(performance.now() - manualAt), durum: response.status, hata: response.status === 200 ? "" : JSON.stringify(response.data).slice(0, 300), dosyalar: (data?.backups || []).map(item => ({ name: item.name, path: path.join(item.folder || "", item.name), size: item.size })), pencere: { ...backupWindow } });
  })();
  await sleep(SECONDS * 1000);
  stop = true;
  await Promise.all(workers);
  await backupTask;
  await Promise.all(loops);
  const elapsed = (performance.now() - t0) / 1000;
  const loop = await server.ask("loop");
  for (const w of windows) {
    screen.bellek[w.user].son = await heap(w.page);
    screen.donma[w.user] = await w.page.evaluate(() => ({ toplamMs: Math.round(window.__longTasks || 0), enUzunMs: Math.round(window.__longest || 0) })).catch(() => null);
  }
  await browser.close();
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
  const kinds = [...new Set(samples.map(sample => sample.kind))];
  const table = kinds.map(kind => {
    const list = samples.filter(sample => sample.kind === kind);
    const ok = list.filter(sample => sample.status === 200).map(sample => sample.ms);
    return { tur: kind, adet: list.length, p50: r0(pct(ok, 50)), p95: r0(pct(ok, 95)), enCok: r0(Math.max(0, ...ok)), durum: statuses[kind] };
  });
  const all = samples.filter(sample => sample.status === 200).map(sample => sample.ms);
  const inBackup = samples.filter(sample => sample.inBackup && sample.status === 200).map(sample => sample.ms);
  const outBackup = samples.filter(sample => !sample.inBackup && sample.status === 200).map(sample => sample.ms);
  const unexpected = samples.filter(sample => sample.status !== 200 && !(sample.status === 409 && EXPECTED_409.has(sample.code)));
  const expected409 = samples.filter(sample => sample.status === 409 && EXPECTED_409.has(sample.code));
  const writesOk = samples.filter(sample => sample.status === 200 && !["Rapor açma", "Cari arama", "Banka Hareketleri listesi"].includes(sample.kind)).length;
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
  log(JSON.stringify({ kullanici: users, sunucu: { ...result.sunucu, turler: undefined }, ekran: { ...result.ekran, hatalar: result.ekran.hatalar.length } }, null, 1));
  log(`turler: ${table.map(row => `${row.tur} n=${row.adet} p50=${row.p50} p95=${row.p95} max=${row.enCok} ${JSON.stringify(row.durum)}`).join("\n        ")}`);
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

