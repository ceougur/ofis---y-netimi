// Büyük yük testinin PARÇALI veri üretimi (2.5.5; tasarım docs/devir/2.5.5-DEVAM/olcek-tasarim.md). Her satır programın HTTP API'sinden yazılır; kopyalama ve
// elle satır ekleme yok. Süre bütçesi dolunca uçuştaki istekler yanıtlanır, sunucu düzgün kapanır, üreticinin kendi defteri + hazir.json yazılır; sonraki
// çağrı (aynı ya da başka makinede) kaldığı yazım numarasından sürer.
//
//   node tools/olcek-veri.mjs [--klasor <dir>] [--satir 1000000] [--satir-002 <n>] [--sure-dk 300] [--esz 16] [--gun 2026-11-16] [--surdur] [--son-parca]
//   node tools/olcek-veri.mjs --denetle [--klasor <dir>]      yalnız doğruluk denetimi (defter ↔ program ↔ veri tabanı)
//
// Düzen: <klasor>/veri/{data,backups}, <klasor>/veri/hazir.json (motor modeli, doldurma defteri, sayaç, dosyaların boyu ve sha256'sı). "yarim" dosyası üretim
// başında konur, düzgün duruşta kalkar: bulunan klasör sert kesilmiştir, defteri güvenilmez → sürdürülmez (önceki parçanın dosyası yeniden açılır).
// Hedefe varılınca <klasor>/veri/hazir.json tamam: true. --son-parca: hedefe varılamadıysa kırmızı (tasarım §1 madde 9).
import { randomUUID } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath, pathToFileURL } from "node:url";
import { PASS, ROOT, addDays, amountText, cents, checklist, companyFiles, countMoney, createClient, dayStart, freeGB, log, machine, options, pct, programBalances, scoped, sha256, startServer, tl, unwrap, walk } from "./olcek-ortak.mjs";

const TOHUM = { "001": { seed: 2101, ops: 2000 }, "002": { seed: 2102, ops: 1000 } };
// Kart sayıları hacimle büyür: 50 satıra bir cari (300–10.000), 500 satıra bir kalem (100–2.000; yarısı ürün, yarısı hizmet), 10.000 satıra bir ek vadesiz hesap
// (10–100). Hesap sayısı bilerek büyük: her banka yazımı o hesabın bütün satırlarını toplar (ürünün eksi bakiye denetimi). İlk ek hesap ANA HESAP'tır: banka
// yazımlarının %4'ü ona düşer (öbürlerinin ~5 katı satır) — kalabalık hesaptaki yazım süresi tools/olcek-olcum.mjs'te ayrıca ölçülür.
const aralik = (value, lo, hi) => Math.min(hi, Math.max(lo, Math.round(value)));
const ANA_HESAP_PAYI = 0.04;
const HESAP_ACILIS = 50_000_000;
const YAZIM_DILIMI = 5000;
// 2.5.6 (kullanıcı 25.12.2026, SON-ADAY 22 EKİ madde 6): veri yıla yayılır. Fatura günü üretimin ilerleyişiyle bir yılı baştan sona yürür; dilimler arasında uçuşta istek
// kalmadığından tarih geri gitmez. Dilim, yılda en az ~150 ayrı fatura günü çıkacak kadar küçüktür.
const FATURA_GUNU = 150;
const SATIR_YAZIM = 1.67;
export function faturaGunu(bas, satir, hedef, onceki, bugun) {
  const gun = [addDays(bas, 1 + Math.floor(Math.min(1, satir / hedef) * 359)), onceki || ""].sort().at(-1);
  return gun > bugun ? bugun : gun;
}

/** Yazım numarasından belirli (tohumlu) sayı üreteci: aynı numara her koşuda aynı işlemi verir; parça sınırı diziyi değiştirmez. */
export function yazimRasgele(code, no) {
  let a = (Number(code) * 0x9e3779b1 + no * 0x85ebca6b) >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return { next, rand: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)), pick: list => list[Math.floor(next() * list.length)] };
}
export const izi = (code, no) => `Doldurma ${code}-${String(no).padStart(7, "0")}`;

/** Bir doldurma yazımı: uç, gövde ve beklenen para etkisi (yalnız İSTEKTEN; programın yanıtı okunmaz — tasarım §1 madde 6). */
export function yazim(code, no, { cariler, urunler, hesaplar, anaHesap, bas, faturaGun }) {
  const { next, rand, pick } = yazimRasgele(code, no);
  const date = addDays(bas, rand(1, 360));
  const note = izi(code, no);
  const roll = next();
  const requestId = randomUUID();
  const hesap = haric => (haric !== anaHesap && next() < ANA_HESAP_PAYI ? anaHesap : pick(haric ? hesaplar.filter(id => id !== haric) : hesaplar));
  const tahsilat = { kind: "in", date, note, requestId };
  if (roll < 0.07) {
    const amount = rand(1000, 80000);
    return { tur: "cari tahsilat nakit", url: `/api/workspace/accounts/${pick(cariler)}/entries`, body: { ...tahsilat, amount: amountText(amount), method: "cash" }, etki: [["kasa", amount]] };
  }
  if (roll < 0.12) {
    const amount = rand(5000, 300000);
    const bank = hesap();
    return { tur: "cari tahsilat havale", url: `/api/workspace/accounts/${pick(cariler)}/entries`, body: { ...tahsilat, amount: amountText(amount), method: "bank", bankAccountId: bank, similarOk: true }, etki: [[bank, amount]] };
  }
  if (roll < 0.6) {
    const amount = rand(1000, 40000);
    return { tur: "Kasa girişi", url: "/api/workspace/cash", body: { kind: "in", amount: amountText(amount), date, method: "cash", description: note, requestId }, etki: [["kasa", amount]] };
  }
  if (roll < 0.64) {
    const amount = rand(500, 4000);
    const bank = hesap();
    return { tur: "banka masrafı", url: "/api/workspace/bank/vouchers", body: { type: "fee", accountId: bank, date, amount: amountText(amount), feeType: pick(["eft", "havale"]), tax: "bsmv_incl", description: note, similarOk: true, requestId }, etki: [[bank, -amount]] };
  }
  const from = hesap();
  const to = hesap(from);
  if (roll < 0.69) {
    const amount = rand(1000, 50000);
    return { tur: "bankalar arası transfer", url: "/api/workspace/bank/transfers", body: { accountId: from, toAccountId: to, amount: amountText(amount), date, description: note, similarOk: true, requestId }, etki: [[from, -amount], [to, amount]] };
  }
  // Satış faturası, üç parçada peşin (yarısı nakit, kalanı iki ayrı bankaya havale). KDV dahil toplam = fiyat × 1,20; fiyat 5 TL'nin katı → parçalar tam kuruş.
  // Tarih dilimin fatura günü (faturaGunu): bütün faturalar yıla yayılır ve tarih sırasıyla kesilir (aynı seride eski tarihli belge 400 chronology ile reddedilir).
  const price = rand(1, 40) * 5;
  const total = price * 120;
  const cash = [{ amount: total / 200, method: "cash" }, { amount: total / 400, method: "bank", bankAccountId: from }, { amount: total / 400, method: "bank", bankAccountId: to }];
  return { tur: "satış faturası (peşin)", url: "/api/workspace/invoices", body: { kind: "sale", accountId: pick(cariler), issueDate: faturaGun, note, lines: [{ itemId: pick(urunler), name: "", qty: 1, unitPrice: price, discountRate: 0, vatRate: 20 }], payment: { cash, cheques: [], endorse: [], rest: "open" }, force: true, similarOk: true, requestId }, etki: [["kasa", total / 2], [from, total / 4], [to, total / 4]] };
}

const yeniDefter = () => ({ sonNo: 0, kasa: 0, hesaplar: {}, tamam: {}, ret: {}, retNo: [], cariler: [], urunler: [], hiz: [] });

async function motorTohumu(code, api, info) {
  const { runReconciliation } = await import(pathToFileURL(path.join(ROOT, "test", "mutabakat", "motor.mjs")).href);
  const { seed, ops } = TOHUM[code];
  const started = performance.now();
  const report = await runReconciliation({ client: api, seed, operations: ops, verifyEvery: Math.floor(ops / 4), reportEvery: 0, burst: 40, span: 365, log: line => log(`  [${code}] ${line}`) });
  const seconds = Math.round((performance.now() - started) / 1000);
  log(`[${code}] motor: ${report.operations} işlem, ${report.checks} doğrulama, ${report.rejectedAsExpected} beklenen ret, ${seconds} sn; uyuşmazlık ${report.mismatches.length}`);
  if (report.mismatches.length) throw new Error(`[${code}] motor uyuşmazlığı (veri reddedildi): ${JSON.stringify(report.mismatches.slice(0, 3)).slice(0, 1500)}`);
  // Motorun modeli koşu sonunda programla kuruşu kuruşuna aynıydı; hesap bakiyeleri motorun bankNet denetiminden geçti (olcek-210'daki gibi).
  const { accounts } = await programBalances(api);
  info.motor = { seed, islem: report.operations, dogrulama: report.checks, saniye: seconds, kasa: cents(report.model.kasa.cash), banka: cents(report.model.kasa.bank), hesaplar: accounts };
}

async function hazirlik(code, api, info, bas, hedef) {
  const L = info.defter;
  const need = (response, what) => {
    if (response.status !== 200) throw new Error(`${code} ${what}: ${response.status} ${JSON.stringify(response.data).slice(0, 250)}`);
    return unwrap(response);
  };
  // Motorun faturaları yılın son günlerine kadar gider; doldurma yılın başından başlayacağı için kendi kâğıt fatura serisini kullanır (ofis yeni seriye geçmiş gibi).
  need(await api.put("/api/workspace/invoices/settings", { series: { paper: "OLC" } }), "fatura serisi");
  // Açılış günü motorun hesaplarınınkiyle AYNI: hesabı atanmamış eski havale, en geç hesap açılışından önceyse o açılışta sayılır (K-14); daha geç açılış
  // motorun modelindeki banka toplamını değiştirirdi (25.12.2026'da üretici denetimi tam bunu yakaladı: 23.639,79 TL).
  const acilis = need(await api.get("/api/workspace/bank/accounts?status=all"), "hesaplar").accounts.map(bank => bank.openingDate || bank.opening?.date || "").filter(Boolean).sort()[0];
  if (!acilis) throw new Error(`${code}: motorun hesap açılış günü okunamadı`);
  for (let i = 0; i < aralik(hedef / 10_000, 10, 100); i += 1) {
    const bank = need(await api.post("/api/workspace/bank/accounts", { bankName: ["Ziraat Bankası", "Garanti BBVA", "İş Bankası", "Akbank", "Halkbank"][i % 5], name: `Ölçek ${i ? "Şube" : "Ana Hesap"} ${code}-${String(i + 1).padStart(3, "0")}`, kind: "demand", currency: "TRY", opening: { date: acilis, amount: amountText(HESAP_ACILIS), confirmed: true } }), `banka hesabı ${i}`);
    const id = bank.id || bank.account?.id;
    if (!id) throw new Error(`${code} banka hesabı ${i}: yanıtta kimlik yok ${JSON.stringify(bank).slice(0, 200)}`);
    L.hesaplar[id] = HESAP_ACILIS;
    info.anaHesap ||= id;
  }
  // Cariler açılış bakiyesiyle (önceki programdan devreden borç; Kasa / Banka'ya dokunmaz).
  for (let i = 0; i < aralik(hedef / 50, 300, 10_000); i += 1) {
    const kinds = ["Ticaret", "Ltd. Şti.", "A.Ş.", "Gıda", "İnşaat"];
    L.cariler.push(need(await api.post("/api/workspace/accounts", { name: `Ölçek Carisi ${code}-${String(i + 1).padStart(5, "0")} ${kinds[i % 5]}`, type: i % 7 === 0 ? "supplier" : "customer", registeredOn: bas, openingBalance: amountText(100_00 * (1 + (i % 200))) }), `cari ${i}`).id);
  }
  for (let i = 0; i < aralik(hedef / 500, 100, 2_000); i += 1) L.urunler.push(need(await api.post("/api/workspace/stock", { kind: i % 2 ? "service" : "product", name: `Ölçek ${i % 2 ? "Hizmeti" : "Ürünü"} ${code}-${String(i + 1).padStart(4, "0")}`, unit: "Adet", unitPrice: 5 * (1 + (i % 40)), vatRate: 20, ...(i % 2 ? {} : { openingQty: 100000, openingDate: bas }) }), `ürün ${i}`).id);
}

async function doldur(code, api, file, info, { hedef, bas, bugun, esz, bitis, cpu }) {
  const L = info.defter;
  const hesaplar = info.vadesiz;
  if (hesaplar.length < 2) throw new Error(`${code}: doldurma için iki vadesiz hesap yok`);
  const ortam = { cariler: L.cariler, urunler: L.urunler, hesaplar, anaHesap: info.anaHesap, bas, faturaGun: "" };
  let satir = (await countMoney(file)).money;
  // Yıl, motorun yazdığı satırlardan SONRA başlar (küçük hedefte motorun payı büyüktür; sayılsaydı ilk aylar boş kalırdı).
  L.ilkSatir ??= satir;
  const basladi = performance.now();
  while (satir < hedef && Date.now() < bitis) {
    const lat = {};
    const dilim = Math.min(YAZIM_DILIMI, Math.max(16, Math.ceil(hedef / SATIR_YAZIM / FATURA_GUNU)), Math.max(200, Math.ceil((hedef - satir) / 1.1)));
    ortam.faturaGun = L.faturaGun = faturaGunu(bas, satir - L.ilkSatir, hedef - L.ilkSatir, L.faturaGun, bugun);
    const son = L.sonNo + dilim;
    const t0 = performance.now();
    const cpu0 = cpu();
    let hata = null;
    const isci = async () => {
      while (!hata && L.sonNo < son && Date.now() < bitis) {
        const no = (L.sonNo += 1);
        const w = yazim(code, no, ortam);
        const at = performance.now();
        // Kopan bağlantı: yazılıp yazılmadığı bilinmez → üretim durur, klasör "yarim" kalır (defter tahminle tamamlanmaz).
        const response = await api.post(w.url, w.body);
        (lat[w.tur] ||= []).push(performance.now() - at);
        if (response.status === 200) {
          for (const [yer, tutar] of w.etki) {
            if (yer === "kasa") L.kasa += tutar;
            else L.hesaplar[yer] = (L.hesaplar[yer] || 0) + tutar;
          }
          L.tamam[w.tur] = (L.tamam[w.tur] || 0) + 1;
        } else {
          const key = `${w.tur} ${response.status} ${response.data?.code || ""}`.trim();
          L.ret[key] = (L.ret[key] || 0) + 1;
          L.retNo.push(no);
          if (response.status !== 409) hata = new Error(`${code} doldurma beklenmeyen yanıt: ${key} ${JSON.stringify(response.data).slice(0, 300)}`);
        }
      }
    };
    const oncekiNo = L.sonNo;
    const sonuc = await Promise.allSettled(Array.from({ length: esz }, isci));
    hata ||= sonuc.find(item => item.status === "rejected")?.reason;
    if (hata) throw hata;
    satir = (await countMoney(file)).money;
    const saniye = (performance.now() - t0) / 1000;
    const ortanca = Object.fromEntries(Object.entries(lat).map(([tur, list]) => [tur, Math.round(pct(list, 50))]));
    const yazildi = L.sonNo - oncekiNo;
    // Yazım başına sunucu işlemcisi: makine başka işle doluyken de okunur (süre hesabı bununla).
    const cpuMs = cpu0 === null ? null : +(((cpu() - cpu0) * 1000) / yazildi).toFixed(1);
    L.hiz.push({ satir, yazimSn: +(yazildi / saniye).toFixed(1), cpuMs, ortanca });
    log(`  [${code}] para satırı ${satir.toLocaleString("tr-TR")} / ${hedef.toLocaleString("tr-TR")} · ${yazildi} yazım, ${(yazildi / saniye).toFixed(0)} / sn, yazım başına ${cpuMs} ms işlemci · ${Math.round((performance.now() - basladi) / 1000)} sn · ortanca ms ${JSON.stringify(ortanca)}`);
  }
  return satir;
}

/** Veri tabanındaki izler: 200 dönen her numara tam bir kez, dönmeyen hiç (tasarım D2). */
export function izDenetimi(file, code, defter) {
  const db = new DatabaseSync(file, { readOnly: true });
  try {
    const sayim = new Uint8Array(defter.sonNo + 1);
    let yabanci = 0;
    const on = `Doldurma ${code}-`;
    const live = table => (db.prepare(`PRAGMA table_info(${table})`).all().some(row => row.name === "deleted_at") ? " AND deleted_at IS NULL" : "");
    for (const sql of [`SELECT note AS iz FROM account_entries WHERE note LIKE '${on}%'${live("account_entries")}`, `SELECT note AS iz FROM invoices WHERE note LIKE '${on}%' AND status = 'issued'${live("invoices")}`, `SELECT description AS iz FROM cash_entries WHERE description LIKE '${on}%'${live("cash_entries")}`, `SELECT description AS iz FROM fin_events WHERE description LIKE '${on}%' AND status = 'active' AND type IN ('fee', 'transfer')`]) {
      for (const row of db.prepare(sql).iterate()) {
        const no = Number(row.iz.slice(on.length));
        if (Number.isInteger(no) && no > 0 && no <= defter.sonNo) sayim[no] += 1;
        else yabanci += 1;
      }
    }
    const ret = new Set(defter.retNo);
    let eksik = 0;
    let cift = 0;
    let fazla = yabanci;
    for (let no = 1; no <= defter.sonNo; no += 1) {
      if (ret.has(no)) fazla += sayim[no] ? 1 : 0;
      else if (!sayim[no]) eksik += 1;
      else if (sayim[no] > 1) cift += 1;
    }
    return { yazim: defter.sonNo - ret.size, ret: ret.size, eksik, cift, fazla };
  } finally {
    db.close();
  }
}

/** Doldurma faturalarının aylara dağılımı (veri yılın bir ucuna yığılmasın). */
export function aylaraDagilim(file, code) {
  const db = new DatabaseSync(file, { readOnly: true });
  try {
    const rows = db.prepare(`SELECT substr(issue_date, 1, 7) AS ay, COUNT(*) AS n FROM invoices WHERE note LIKE 'Doldurma ${code}-%' GROUP BY ay ORDER BY ay`).all();
    const toplam = rows.reduce((sum, row) => sum + row.n, 0);
    return rows.map(row => ({ ay: row.ay, n: row.n, pay: row.n / toplam }));
  } finally {
    db.close();
  }
}

/** Defter ↔ program: Kasa (100), Banka (102), her banka hesabı kuruşu kuruşuna (tasarım D1). Dönüş: beklenen bakiyeler. */
export const beklenen = info => {
  const { hesaplar: motor } = info.motor;
  const hesaplar = Object.fromEntries([...new Set([...Object.keys(motor), ...Object.keys(info.defter.hesaplar)])].map(id => [id, (motor[id] || 0) + (info.defter.hesaplar[id] || 0)]));
  return { kasa: info.motor.kasa + info.defter.kasa, banka: info.motor.banka + Object.values(info.defter.hesaplar).reduce((sum, minor) => sum + minor, 0), hesaplar };
};
export async function dogrulukDenetimi({ code, api, file, info, list }) {
  const program = await programBalances(api);
  const want = beklenen(info);
  list.check(program.cash === want.kasa, `${code} Kasa (100): program ${tl(program.cash)}, defter ${tl(want.kasa)}, fark ${tl(program.cash - want.kasa)}`);
  list.check(program.bank === want.banka, `${code} Banka (102): program ${tl(program.bank)}, defter ${tl(want.banka)}, fark ${tl(program.bank - want.banka)}`);
  const farkli = Object.entries(want.hesaplar).filter(([id, minor]) => program.accounts[id] !== minor);
  list.check(!farkli.length, `${code} banka hesapları: ${Object.keys(want.hesaplar).length} hesabın bakiyesi defterle aynı (farklı ${farkli.length}${farkli.slice(0, 3).map(([id, minor]) => ` · ${id}: program ${tl(program.accounts[id] ?? 0)}, defter ${tl(minor)}`).join("")})`);
  if (info.satir) {
    const aylar = aylaraDagilim(file, code);
    const enCok = Math.max(...aylar.map(item => item.pay));
    list.check(!info.yayildi || (aylar.length >= 12 && enCok <= 0.2), `${code} doldurmanın faturaları yıla yayılı: ${aylar.length} ay, en kalabalık ayın payı %${Math.round(enCok * 100)}`);
  }
  const iz = izDenetimi(file, code, info.defter);
  list.check(!iz.eksik && !iz.cift && !iz.fazla, `${code} izli yazım: ${iz.yazim} yazımın her biri veri tabanında bir kez (eksik ${iz.eksik}, çift ${iz.cift}, fazla ${iz.fazla}; reddedilen ${iz.ret})`);
}

/** hazir.json'un dosya listesi taşınan klasörle aynı mı (tasarım §1 madde 3). */
export async function tasimaDenetimi(veri, info, list) {
  let kotu = 0;
  for (const [name, want] of Object.entries(info.dosyalar)) {
    const file = path.join(veri, name);
    if (!existsSync(file) || statSync(file).size !== want.bayt || (await sha256(file)) !== want.sha256) {
      kotu += 1;
      log(`  dosya farklı ya da yok: ${name}`);
    }
  }
  return list.check(!kotu, `taşınan ${Object.keys(info.dosyalar).length} dosya üretildiği gibi (boy ve sha256; farklı ${kotu})`);
}

async function main() {
  const opt = options(process.argv.slice(2));
  const klasor = path.resolve(opt("klasor", path.join(os.tmpdir(), "destekofis-olcek"), "OLCEK_KLASOR"));
  const veri = path.join(klasor, "veri");
  const dataDir = path.join(veri, "data");
  const hazir = path.join(veri, "hazir.json");
  const yarim = path.join(veri, "yarim");
  const satir = Number(opt("satir", "1000000", "OLCEK_SATIR"));
  const hedef = { "001": satir, "002": Number(opt("satir-002", String(Math.round(satir * 0.12)))) };
  const sureDk = Number(opt("sure-dk", "300", "OLCEK_URETIM_DK"));
  const esz = Number(opt("esz", "16"));
  const bitis = Date.now() + sureDk * 60_000;
  const list = checklist();
  if (!(satir > 0 && sureDk > 0 && esz > 0)) throw new Error("satir, sure-dk ve esz sıfırdan büyük olmalı");
  mkdirSync(veri, { recursive: true });
  if (existsSync(yarim)) throw new Error(`${veri} yarım kalmış bir üretim: defteri güvenilmez, sürdürülmez (önceki parçanın dosyasını yeniden açın)`);
  let info = existsSync(hazir) ? JSON.parse(readFileSync(hazir, "utf8")) : null;
  log(`makine: ${JSON.stringify(machine(klasor))}`);

  if (opt.has("denetle")) {
    if (!info) throw new Error("hazir.json yok");
    const server = await startServer(dataDir, dayStart(info.gun, info.parca), { extra: { integrityScan: false } });
    try {
      const client = createClient(server.base);
      await client.login("admin", PASS);
      for (const { id, code, file } of companyFiles(dataDir)) await dogrulukDenetimi({ code, api: scoped(client, id), file, info: info.sirketler[code], list });
    } finally {
      await server.close();
    }
    list.finish();
    return;
  }
  if (info?.tamam && info.sirketler["001"].satir >= hedef["001"] && info.sirketler["002"].satir >= hedef["002"]) {
    await tasimaDenetimi(veri, info, list);
    list.check(true, `üretim önceki parçada tamamlandı (001 ${info.sirketler["001"].satir}, 002 ${info.sirketler["002"].satir}); bu parçada yazım yok`);
    list.finish();
    return;
  }
  if (info && !(await tasimaDenetimi(veri, info, list))) {
    list.finish();
    return;
  }
  const ilk = !info;
  if (ilk && opt.has("surdur")) throw new Error(`sürdürülecek veri yok (${hazir}): önceki parça açılmadı; baştan üretime sessizce dönülmez`);
  writeFileSync(yarim, new Date().toISOString());
  info ||= { gun: opt("gun", "2026-11-16"), parca: 0, tamam: false, sirketler: {}, parcalar: [] };
  const bas = addDays(info.gun, -360);
  const now = dayStart(info.gun, info.parca);
  const parcaBasladi = performance.now();
  let acilisMs = 0;
  const ac = async extra => {
    const t = performance.now();
    const server = await startServer(dataDir, now, { extra });
    acilisMs = Math.round(performance.now() - t);
    const client = createClient(server.base);
    const login = await client.login("admin", PASS);
    if (login.status !== 200) throw new Error(`yönetici girişi ${login.status}`);
    return { server, client };
  };
  if (ilk) {
    // Motor tohumu: eski sürüm verisi üreten yollar yalnız burada açık (tasarım §4).
    const { server, client } = await ac({ bankPickLegacy: true, legacyCasePayments: true, legacyTableTransfer: true, integrityScan: false, analysisWorker: false });
    const kur = async (code, api) => {
      const sirket = (info.sirketler[code] = { motor: null, vadesiz: [], defter: yeniDefter() });
      await motorTohumu(code, api, sirket);
      await hazirlik(code, api, sirket, bas, hedef[code]);
      sirket.vadesiz = (unwrap(await api.get("/api/workspace/bank/accounts?status=all")).accounts || []).filter(bank => bank.kind === "demand" && bank.status === "active").map(bank => bank.id);
    };
    await kur("001", client);
    const second = unwrap(await client.post("/api/companies", { name: "Ölçek İkinci Şirket" }));
    if (!second?.company?.id) throw new Error(`002 açılamadı: ${JSON.stringify(second).slice(0, 300)}`);
    await kur("002", scoped(client, second.company.id));
    client.close();
    await server.close();
  }
  const { server, client } = await ac({ integrityScan: false });
  log(`parça ${info.parca + 1}: açılış ${acilisMs} ms, iş günü ${addDays(info.gun, info.parca)}, bütçe ${sureDk} dk, eşzamanlı ${esz}`);
  const files = Object.fromEntries(companyFiles(dataDir).map(company => [company.code, company]));
  const once = Object.fromEntries(Object.entries(info.sirketler).map(([code, s]) => [code, s.defter.sonNo]));
  const uretimBasladi = performance.now();
  for (const code of ["002", "001"]) info.sirketler[code].satir = await doldur(code, scoped(client, files[code].id), files[code].file, info.sirketler[code], { hedef: hedef[code], bas, bugun: addDays(info.gun, info.parca), esz, bitis, cpu: server.cpuSec });
  const uretimSn = Math.round((performance.now() - uretimBasladi) / 1000);
  info.tamam = ["001", "002"].every(code => info.sirketler[code].satir >= hedef[code]);
  info.hedef = hedef;
  for (const code of ["001", "002"]) info.sirketler[code].yayildi = info.sirketler[code].satir >= hedef[code];
  list.check(!server.exited, "sunucu süreci üretim boyunca ayakta");
  for (const code of ["001", "002"]) await dogrulukDenetimi({ code, api: scoped(client, files[code].id), file: files[code].file, info: info.sirketler[code], list });
  const rss = server.peakRssMB();
  client.close();
  await server.close();
  const say = await Promise.all(["001", "002"].map(async code => ({ code, ...(await countMoney(files[code].file)), bayt: statSync(files[code].file).size })));
  for (const item of say) Object.assign(info.sirketler[item.code], { satir: item.money, tablolar: item.by, bayt: item.bayt });
  info.parca += 1;
  info.parcalar.push({ parca: info.parca, kod: process.env.GITHUB_SHA || "", basladi: new Date(Date.now() - (performance.now() - parcaBasladi)).toISOString(), uretimSn, toplamSn: Math.round((performance.now() - parcaBasladi) / 1000), acilisMs, bellekMB: rss, yazim: Object.fromEntries(["001", "002"].map(code => [code, info.sirketler[code].defter.sonNo - once[code]])), satir: Object.fromEntries(say.map(item => [item.code, item.money])) });
  if (list.items.some(item => !item.ok)) {
    log("doğruluk denetimi başarısız: hazir.json yazılmadı, klasör 'yarim' kaldı (inceleme için)");
    writeFileSync(path.join(veri, "hazir-basarisiz.json"), JSON.stringify(info));
    list.finish();
    return;
  }
  info.dosyalar = {};
  for (const name of walk(veri)) if (!["hazir.json", "yarim"].includes(name)) info.dosyalar[name] = { bayt: statSync(path.join(veri, name)).size, sha256: await sha256(path.join(veri, name)) };
  writeFileSync(hazir, JSON.stringify(info));
  rmSync(yarim);
  const toplamMB = Object.values(info.dosyalar).reduce((sum, item) => sum + item.bayt, 0) / 1e6;
  log(`PARÇA ${info.parca}: 001 ${say[0].money.toLocaleString("tr-TR")} / ${hedef["001"].toLocaleString("tr-TR")}, 002 ${say[1].money.toLocaleString("tr-TR")} / ${hedef["002"].toLocaleString("tr-TR")} para satırı · üretim ${uretimSn} sn · veri ${toplamMB.toFixed(0)} MB · en yüksek bellek ${rss} MB · boş disk ${freeGB(klasor)} GB · ${info.tamam ? "TAMAM" : "SÜRECEK"}`);
  log(`ret: ${JSON.stringify(Object.fromEntries(Object.entries(info.sirketler).map(([code, s]) => [code, s.defter.ret])))}`);
  if (opt.has("son-parca")) for (const item of say) list.check(item.money >= hedef[item.code], `${item.code} para satırı ${item.money} ≥ ${hedef[item.code]}`);
  list.finish();
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
