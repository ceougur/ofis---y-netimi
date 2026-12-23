// 2.5.3 MS / UX son aday bulguları (D BM-253-MSUX-R) — ORTA-2: yıl sonuna kadar Dönem Kilidi ile kilitlenip devredilmiş dosyada Devri Yenile oturumunun KENDİ kilidi (DEVIR-PLANI G7
// "düzeltme → arşiv yeniden kilitlenir ve donar") + DÜŞÜK: devirli dosyada Kapatılacak Fatura seçeneğinin Kalan'ı (S-KD3-3 = a "devirli = devirsiz").
//
// KÂHİN (ders 5, 59): aynı adımlar (kilidi 29.12'ye al → düzelt → kilidi 31.12'ye al) devirden ÖNCE girilmiş ikinci kurulumun programın KENDİ devriyle ürettiği açılışlar, cari bakiyeleri,
// kart ve Açık Faturalar satırları. Veri: kilitli günde (30.12) borç 700 → 900 ve yeni fatura 200; taksitli fatura 900 (300 tahsil 16.12) + kilitten SONRAKİ iade 300 (03.01 — K sonrası
// satır: kilit gidiş gelişinde dokunulursa Bitir 'K sonrası' diye durur); bağsız Ocak tahsilatı 100 (açık 600'lük fatura → seçenek 500).
// Hangi yanlış kod bu testi geçerdi? Oturumda kilidi kapalı tutan kod (2.5.2) → 403 kırmızı; kilidi oturum yerine çalışma yılında değiştiren kod → canlı kilit denetimi kırmızı; düzeltmeyi
// taşımayan kod → 700 / 200 eksik kırmızı; kilit gidiş gelişinde kartı bozan kod → kart satırı kırmızı; seçeneğin Kalan'ını bağsız tahsilattan habersiz okuyan kod → 600 ≠ 500 kırmızı.
//
// İKİNCİ TUR (dar kontrol dk-msux; D BM-253-DKMSUX-R): BULGU 1 — kilidin açtığı dondurma oturumda BEKLER, Bitir'in iş parçacığı tamamlar. Yanlış kod: dondurmayı oturumun örneğinde yapıp Bitir'de
// yarım bırakan (790e876ff) → 'Dönem Kilidi Dondurması Sürüyor' ile durur, kırmızı (kanca dondurmayı 5 sn'lik yanıt bütçesinden uzun tutar — ders 20); bekleyen koşuyu bırakıp yenisini açan
// → koşu numarası ve donmuş kart fiyatı (kilit anı 100, sonra 150) kırmızı. BULGU 2 — etkin Kural Farkı Düzeltme Fişi: ret oturumda yapılamayan 'Ters Kaydet'i önermez; YAZDIĞI yol (Vazgeç →
// Devri Geri Al → Ters Kaydet → düzelt → yeniden devir) gerçek 2.4.9 → 2.5.1 dosyasında baştan sona yürütülür.
//
// ÜÇÜNCÜ BÖLÜM (dar kontrol dk-msuxb; S236 = A "kilitli yılın değerlemesi kilit anında DONDURULUR"): oturumda kilit birden çok kez değişir, arada kartın alış fiyatı da değişir (elle ya da
// alışla 100 → 150). Beklenen: her kilit gününün stok değeri o kilit anının fiyatıyla (10 Adet × 100 = 1.000,00), oturumda ve arşivde kâhinle aynı. Yanlış kod: dondurmayı oturumda bekleten
// (5726afedd) → ikinci kilit bekleyen koşuyu bırakır, dönemin tamamı 150 ile donar → 1.500,00 kırmızı.
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { gunzipSync } from "node:zlib";
import { removeTestDir } from "./helpers.mjs";
import { K, NOW, ROOT, at, boot, restart, takas } from "./fixtures/devir-d4b2-ortak.mjs";
import { previewOf } from "./fixtures/devir-d4b1-ortak.mjs";
import { dataDirOf, geriAl, liveOf, must } from "./fixtures/devir-d4c1-ortak.mjs";
import { acilislar, bitir, oturum, read, yenileBaslat } from "./fixtures/d4c2-yenile-ortak.mjs";
import { archiveFileOf } from "../server/lib/devir/archives.mjs";
import { DEVIR_TARGETS, yenileOturumundaNeden } from "../server/lib/devir/iletiler.mjs";
import { yenileAdimi } from "../server/lib/devir/preflight.mjs";
import { DEVIR_SOURCE_FILE } from "../server/lib/devir/renew.mjs";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const YIL = K.slice(0, 4);
const GERI = "2026-12-29";
const GUN = "2026-12-30";
const kurus = value => Math.round((Number(value) || 0) * 100);
const ACIK = { cash: [], cheques: [], endorse: [], rest: "open" };
const satis = (accountId, issueDate, unitPrice, dueDate) => ({ kind: "sale", accountId, issueDate, lines: [{ name: "Hizmet", qty: 1, unitPrice, discountRate: 0, vatRate: 0 }], payment: { ...ACIK, dueDate }, force: true, cashForce: true });
const lockOf = file => read(file, "SELECT value FROM settings WHERE key = 'ledger.lockedUntil'")[0]?.value || "";

const roots = [];
const servers = [];
after(async () => {
  for (const server of servers) await server.app.close().catch(() => {});
  for (const dir of roots) removeTestDir(dir);
});
async function ac(name, options = {}) {
  const side = await boot({ now: NOW, ...options });
  servers.push(side.server);
  roots.push(side.server.root);
  side.company = (await must("002", side.api.post("/api/companies", { name }))).company.id;
  return side;
}
/** Devirden önceki ortak veri; düzeltme: kilitli günün düzeltmeleri devirden ÖNCE (kâhin). */
async function veri({ api, company }, { duzeltme = false } = {}) {
  const ids = {};
  const post = (label, url, body) => must(label, api.post(at(url, company), body));
  const kilit = gun => must(`kilit ${gun}`, api.put(at("/api/admin/period-lock", company), { lockedUntil: gun }));
  ids.borc = (await post("cari 1", "/api/workspace/accounts", { name: "Düzeltilecek Cari", type: "customer" })).id;
  ids.kart = (await post("cari 2", "/api/workspace/accounts", { name: "Kartlı Cari", type: "customer" })).id;
  ids.bagsiz = (await post("cari 3", "/api/workspace/accounts", { name: "Bağsız Cari", type: "customer" })).id;
  await post("kasa", "/api/workspace/cash/opening", { amount: "5000", date: "2026-01-01" });
  ids.urun = (await post("ürün", "/api/workspace/stock", { name: "Kilit Ürünü", unit: "Adet", minQty: "", unitPrice: "100", openingQty: "", openingCash: false, openingDate: "" })).id;
  const debt = await post("borç 700", `/api/workspace/accounts/${ids.borc}/entries`, { kind: "debt", amount: "700", date: GUN, note: "Aralık" });
  ids.entry = debt.entry?.id || debt.entryId || debt.id;
  const f = await post("taksitli fatura", "/api/workspace/invoices", {
    kind: "sale", accountId: ids.kart, issueDate: "2026-12-01", lines: [{ name: "Mal", qty: 3, unitPrice: 300, discountRate: 0, vatRate: 0 }],
    payment: { ...ACIK, rest: "installments", installments: { count: 3, firstDue: "2026-12-15" } }, force: true, cashForce: true,
  });
  ids.fatura = f.id;
  ids.plan = f.planId || f.plan?.id;
  ids.satir = f.lines?.[0]?.id || (await must("fatura", api.get(at(`/api/workspace/invoices/${f.id}`, company)))).lines[0].id;
  await post("kart tahsilatı", `/api/workspace/plans/${ids.plan}/entries`, { kind: "in", amount: "300", method: "cash", date: "2026-12-16", cashForce: true });
  await post("bağsız faturası", "/api/workspace/invoices", satis(ids.bagsiz, "2026-12-10", 600, "2026-12-10"));
  // Kilit penceresine düşen iade (30.12): kilit 29.12'ye inince iade 'kilitten sonra' sınıfına geçer, kart yeniden kurulur; 31.12'ye dönünce ilk kilitteki hâline döner (S-P1C-1 = B).
  ids.pencere = (await post("cari 4", "/api/workspace/accounts", { name: "Pencere Cari", type: "customer" })).id;
  const g = await post("pencere taksitli fatura", "/api/workspace/invoices", {
    kind: "sale", accountId: ids.pencere, issueDate: "2026-12-11", lines: [{ name: "Mal", qty: 3, unitPrice: 400, discountRate: 0, vatRate: 0 }],
    payment: { ...ACIK, rest: "installments", installments: { count: 3, firstDue: "2026-12-20" } }, force: true, cashForce: true,
  });
  ids.pencereFatura = g.id;
  ids.pencerePlan = g.planId || g.plan?.id;
  const gSatir = g.lines?.[0]?.id || (await must("fatura", api.get(at(`/api/workspace/invoices/${g.id}`, company)))).lines[0].id;
  await post("30.12 iadesi", "/api/workspace/invoices", { kind: "sale_return", originalId: g.id, issueDate: GUN, lines: [{ originLineId: gSatir, qty: 1 }], payment: {}, force: true, cashForce: true });
  await kilit(K);
  if (duzeltme) {
    await kilit(GERI);
    await duzelt({ api, company }, ids, null);
    await kilit(K);
    await fiyat({ api, company }, ids, null);
  }
  await post("kilitten sonraki iade", "/api/workspace/invoices", { kind: "sale_return", originalId: ids.fatura, issueDate: "2027-01-03", lines: [{ originLineId: ids.satir, qty: 1 }], payment: {}, force: true, cashForce: true });
  await post("bağsız Ocak tahsilatı", `/api/workspace/accounts/${ids.bagsiz}/entries`, { kind: "in", amount: "100", date: "2027-01-02", note: "Ocak", method: "cash", cashForce: true });
  return ids;
}
/** Kilitli günün düzeltmeleri: 700 → 900 ve 30.12 tarihli yeni fatura 200. job verilirse oturum adresiyle. */
async function duzelt({ api, company }, ids, job) {
  const url = path => (job ? oturum(path, company, job) : at(path, company));
  await must("700 → 900", api.put(url(`/api/workspace/accounts/${ids.borc}/entries/${ids.entry}`), { kind: "debt", amount: "900", date: GUN, note: "Aralık" }));
  await must("yeni fatura 200", api.post(url("/api/workspace/invoices"), satis(ids.borc, GUN, 200, "2027-02-20")));
}
/** Kilit yeniden konduktan SONRA kart fiyatı 100 → 150 (donmuş değerleme kartı kilit anındaki 100'ü tutmalı — S236 = A). */
const fiyat = ({ api, company }, ids, job) => must("kart fiyatı 150", api.put(job ? oturum(`/api/workspace/stock/${ids.urun}`, company, job) : at(`/api/workspace/stock/${ids.urun}`, company), { unitPrice: "150" }));
/** Yeni yılın karşılaştırılabilir hâli (kimliksiz). */
async function hal({ api, company, server }, ids) {
  const side = { server };
  const kartOf = async id => {
    const data = await must("kart", api.get(at(`/api/workspace/plans/${id}`, company)));
    const row = data.plan || data;
    const t = row.totals || data.totals || {};
    return { toplam: kurus(t.total), odenen: kurus(t.paid), iade: kurus(t.returned), kalan: kurus(t.remaining), taksitler: (row.items || row.installments || data.items || []).map(item => [item.dueDate || item.due_date, kurus(item.amount), kurus(item.paid), kurus(item.remaining), item.state || item.status || ""]) };
  };
  const list = await must("cari listesi", api.get(at("/api/workspace/accounts?limit=50", company)));
  const cariler = (list.items || list.accounts || list.rows || []).map(row => [row.name, kurus(row.balance), kurus(row.planRemaining), kurus(row.planOwnRemaining)]).sort();
  const acik = await must("açık faturalar", api.get(at("/api/workspace/report-center/acik-faturalar", company)));
  return {
    acilis: acilislar(liveOf(side, company)),
    cariler,
    kart: await kartOf(ids.plan),
    pencere: await kartOf(ids.pencerePlan),
    acikFaturalar: { satirlar: (acik.rows || []).map(row => [row[2], row[3], row[4], row[5], row[6]]).sort(), ozet: acik.summary },
  };
}
const secenek = async ({ api, company }, account) => (await must("seçenek", api.get(at(`/api/workspace/invoices?pay=open&account=${account}&side=sale&limit=50`, company)))).devirKalemleri || [];

describe("MS / UX ORTA-2 — oturumun Dönem Kilidi (kâhin: aynı adımlar devirden önce)", { timeout: 600_000 }, () => {
  let side;
  let ids;
  let kahin;
  let job;
  let kosu;
  // YALNIZ TEST kancası (oturumun örneği de aynı kancayla açılır): dondurmanın iki adımını 3'er sn tutar → oturumda dondurmayı süren kod 5 sn'lik yanıt bütçesini aşar, Bitir ona yetişir.
  const kanca = { fn: null };
  before(async () => {
    const ref = await ac("Kâhin");
    const refIds = await veri(ref, { duzeltme: true });
    const refDone = await takas(ref.api, { company: ref.company });
    assert.equal(refDone.job.state, "done", JSON.stringify(refDone.job.nedenler || []).slice(0, 600));
    kahin = await hal(ref, refIds);
    side = await ac("Oturum", { __testFreezeHook: kanca });
    ids = await veri(side);
    const done = await takas(side.api, { company: side.company });
    assert.equal(done.job.state, "done", JSON.stringify(done.job.nedenler || []).slice(0, 600));
  });

  it("ön koşul (ders 59): yenilemeden önceki yeni yıl kâhinden FARKLI; kart ve iade kâhinle aynı", async () => {
    const now = await hal(side, ids);
    assert.notDeepEqual(now.acilis, kahin.acilis);
    assert.notDeepEqual(now.acikFaturalar, kahin.acikFaturalar);
    assert.deepEqual(now.kart, kahin.kart);
    assert.deepEqual(now.pencere, kahin.pencere, "pencere kartı: kilidin gidiş gelişi devirden önce yapılınca da ilk kilitteki hâl");
    assert.deepEqual(kahin.kart, { ...kahin.kart, toplam: 90000, odenen: 30000, iade: 30000, kalan: 30000 }, "kart 900 / 300 / İade 300 / Kalan 300");
  });

  it("oturum açılır; işin görünümünde devirdeki kilit; kilitli günün kaydı oturumun uygulanabilir adımlarıyla reddedilir", async () => {
    job = await yenileBaslat(side.api, side.company);
    assert.equal(job.kilit, K);
    const red = await side.api.put(oturum(`/api/workspace/accounts/${ids.borc}/entries/${ids.entry}`, side.company, job), { kind: "debt", amount: "900", date: GUN, note: "Aralık" });
    assert.equal(red.status, 409);
    assert.equal(red.data.code, "period-locked");
    assert.equal(red.data.lockedUntil, K);
    assert.deepEqual(red.data.ileti.neYapmali, [
      "Düzeltme oturumunun üstündeki şeritte Dönem Kilidi'ni seçin; Son Kapalı Gün (Dahil) alanına 29.12.2026 yazıp Kilitle'ye basın (kilit yalnız bu oturumda geriye alınır).",
      "Düzeltmeyi yapın; sonra aynı yerden kilidi yeniden 31.12.2026 gününe alın ve Bitir'e basın.",
    ]);
    assert.deepEqual(red.data.ileti.nereye, { ekran: "Devir Düzeltme Oturumu şeridi › Dönem Kilidi", hedef: "oturum:donem-kilidi" });
    assert.match(red.data.error, /31\.12\.2026 ve öncesi kapatılmış \(kilitli\) dönemdir/);
    assert.doesNotMatch(red.data.error, /01\.01\.2027|Yönetim ›/, "K'den sonraki gün ve Yönetim'deki kilit önerilmez");
  });

  it("kilit yalnız oturumun kopyasında değişir (çalışma yılı ve arşiv aynı); düzeltmeler kabul; gelecek gün 400", async () => {
    const live = liveOf(side, side.company);
    const archive = archiveFileOf(dataDirOf(side, side.company), YIL);
    const once = { canli: lockOf(live), arsiv: lockOf(archive) };
    const ileri = await side.api.put(oturum("/api/admin/period-lock", side.company, job), { lockedUntil: "2027-01-06" });
    assert.equal(ileri.status, 400, `gelecek gün ${ileri.status}`);
    const geri = await side.api.put(oturum("/api/admin/period-lock", side.company, job), { lockedUntil: GERI });
    assert.equal(geri.status, 200, `${geri.status} ${JSON.stringify(geri.data).slice(0, 300)}`);
    assert.equal(geri.data.lockedUntil, GERI);
    assert.equal((await must("oturumun kilidi", side.api.get(oturum("/api/workspace/ledger/lock", side.company, job)))).lockedUntil, GERI);
    await duzelt(side, ids, job);
    kanca.fn = phase => (phase === "batch" || phase === "before-done" ? new Promise(resolve => setTimeout(resolve, 3000)) : undefined);
    const yeniden = await must("yeniden kilit", side.api.put(oturum("/api/admin/period-lock", side.company, job), { lockedUntil: K }));
    kosu = yeniden.freeze.pending;
    assert.deepEqual([yeniden.lockedUntil, yeniden.frozenThrough, kosu?.through], [K, GERI, K], "ön koşul (ders 20): kilit kondu, kilitli dönemin dondurması BEKLİYOR");
    await fiyat(side, ids, job);
    assert.deepEqual({ canli: lockOf(live), arsiv: lockOf(archive) }, once, "çalışma yılının ve arşivin kilidi oturum boyunca aynı");
  });

  it("izinsiz uç yine 403 (Dönem Kilidi dışındaki yönetim uçları kapalı)", async () => {
    for (const [method, path, body] of [["post", "/api/workspace/notes", { text: "x" }], ["put", "/api/admin/negative-policy", { cash: "allow" }], ["post", "/api/admin/ledger/rule-diff-correction", {}]]) {
      const res = await side.api[method](oturum(path, side.company, job), body);
      assert.equal(res.status, 403, `${path}: ${res.status} ${JSON.stringify(res.data).slice(0, 200)}`);
      assert.equal(res.data.code, "devir-renew-read-only");
      assert.match(res.data.error, /KDV mahsup kayıtları ile Dönem Kilidi değiştirilir; bu işlem oturumda yapılamaz\.$/);
    }
  });

  it("Bitir: yeni yıl kâhinle AYNI (açılışlar, bakiyeler, kart, Açık Faturalar); arşiv yeniden 31.12'de kilitli", async () => {
    const result = await bitir(side.api, job);
    assert.equal(result.state, "done", (result.nedenler || []).map(item => item.metin).join("\n").slice(0, 2400));
    const now = await hal(side, ids);
    assert.deepEqual(now, kahin);
    assert.equal(lockOf(archiveFileOf(dataDirOf(side, side.company), YIL)), K);
  });

  it("dondurmayı Bitir tamamladı: yenilemenin kaynağında bekleyen koşu yok, AYNI koşu bitti, donmuş kart fiyatı kilit anındaki 100 (kart 150)", () => {
    kanca.fn = null;
    const kaynak = path.join(path.dirname(archiveFileOf(dataDirOf(side, side.company), YIL)), DEVIR_SOURCE_FILE);
    const kosular = read(kaynak, "SELECT no, kind, state, through FROM ledger_snapshot_runs ORDER BY no");
    assert.equal(kosular.filter(row => row.state === "pending").length, 0, JSON.stringify(kosular));
    assert.deepEqual(kosular.at(-1), { no: kosu.no, kind: "freeze", state: "done", through: K });
    assert.equal(read(kaynak, "SELECT unit_price AS f FROM ledger_valuation_cards WHERE run = ? AND item_id = ?", kosu.no, ids.urun)[0]?.f, 100);
    assert.equal(read(kaynak, "SELECT unit_price AS f FROM stock_items WHERE id = ?", ids.urun)[0]?.f, 150);
  });
});

describe("MS / UX ORTA-2 — kilit geri konmadan Bitir; durma kartının kilit adımı", { timeout: 600_000 }, () => {
  it("kilidi yeniden ileri almadan Bitir engellenmez: düzeltme taşınır, arşiv ve yeni yıl yine devir gününde kilitli", async () => {
    const side = await ac("Geri Konmadı");
    const ids = await veri(side);
    const done = await takas(side.api, { company: side.company });
    assert.equal(done.job.state, "done", JSON.stringify(done.job.nedenler || []).slice(0, 600));
    const job = await yenileBaslat(side.api, side.company);
    await must("kilit 29.12", side.api.put(oturum("/api/admin/period-lock", side.company, job), { lockedUntil: GERI }));
    await duzelt(side, ids, job);
    const result = await bitir(side.api, job);
    assert.equal(result.state, "done", (result.nedenler || []).map(item => item.metin).join("\n").slice(0, 2400));
    assert.equal(lockOf(archiveFileOf(dataDirOf(side, side.company), YIL)), K, "arşiv yeniden kilitlenir (DEVIR-PLANI G7)");
    assert.equal(lockOf(liveOf(side, side.company)), K);
    const list = await must("cari listesi", side.api.get(at("/api/workspace/accounts?limit=50", side.company)));
    const cari = (list.items || list.accounts || list.rows || []).find(row => row.id === ids.borc);
    assert.equal(kurus(cari?.balance), 110000, "900 + 200 taşındı");
  });
  it("Bitir'in durma kartı: kilit adımı oturumun şeridini gösterir; durum sözü ve kilitsiz adım aynen", () => {
    assert.equal(
      yenileAdimi("Aralık 2026 Dönem Kilidi içinde; önce Yönetim › Sistem › Dönem Kilidi'nde Son Kapalı Gün (Dahil) alanına 30.11.2026 yazıp Kilitle'yi seçin (kilit geriye alınır)"),
      "Aralık 2026 Dönem Kilidi içinde; önce düzeltme oturumunun üstündeki şeritte Dönem Kilidi'nde Son Kapalı Gün (Dahil) alanına 30.11.2026 yazıp Kilitle'yi seçin (kilit geriye alınır)",
    );
    assert.equal(yenileAdimi("Yönetim › Sistem › Dönem Kilidi'nde kilidi geri koyun"), "Düzeltme oturumunun üstündeki şeritte Dönem Kilidi'nde kilidi geri koyun");
    assert.equal(yenileAdimi("Dönem Kilidi'nin günü değişmez"), "Dönem Kilidi'nin günü değişmez");
    assert.equal(yenileAdimi("Yıl Sonu Devri'ne dönüp Ön Denetim adımında Yeniden Denetle'ye basın"), yenileAdimi("Yıl Sonu Devri'ne dönüp Ön Denetim adımında Yeniden Denetle'ye basın."));
    assert.equal(yenileAdimi(undefined), undefined);
  });
  it("Bitir'in durma kartı: 'Nereye' çalışma yılının Dönem Kilidi değil, oturum; öbür hedefler aynen", () => {
    const neden = nereye => yenileOturumundaNeden({ kod: "x", seviye: "durdurur", baslik: "Başlık", neOldu: "Oldu", neden: "Neden", neYapmali: ["Yönetim › Sistem › Dönem Kilidi'nde bekleyin"], nereye, guvence: "Verileriniz değişmedi" }, yenileAdimi);
    const kilit = neden(DEVIR_TARGETS.donemKilidi);
    assert.deepEqual(kilit.nereye, { ekran: "Yönetim › Yıl Sonu Devri › Düzeltme Oturumuna Dön", hedef: "devir:wizard" });
    assert.match(kilit.neYapmali[0], /^Düzeltme oturumunun üstündeki şeritte Dönem Kilidi'nde bekleyin/);
    assert.deepEqual(neden(DEVIR_TARGETS.kdvMahsup).nereye, DEVIR_TARGETS.kdvMahsup);
  });
});

describe("MS / UX ORTA-2 — etkin Kural Farkı Düzeltme Fişi (2.4.9 → 2.5.1'in gerçek verisi, 001): oturumun reddi uygulanabilir yolu yazar, o yol yürür", { timeout: 600_000 }, () => {
  it("fişin düzelttiği güne (30.12) kilit kabul; 19.12 ret — adımlar oturumun; Vazgeç → Devri Geri Al → Ters Kaydet → 20.12 kaydı → yeniden devir: kayıt açılışta", async () => {
    const DUZELTME = "/api/admin/ledger/rule-diff-correction";
    const kok = mkdtempSync(path.join(tmpdir(), "destekofis-msux-fis-"));
    roots.push(kok);
    const dataDir = path.join(kok, "data");
    mkdirSync(dataDir, { recursive: true });
    writeFileSync(path.join(dataDir, "destekofis.sqlite"), gunzipSync(readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "fixtures", "d4a13-dka611", "v249-251.sqlite.gz"))));
    let side = null;
    const izle = next => {
      servers.push(next.server);
      roots.push(next.server.root);
      side = next;
    };
    const dondur = () => side.server.app.context.ledger.snapshots.runPending();
    const kilit = async gun => {
      await must(`kilit ${gun}`, side.api.put("/api/admin/period-lock", { lockedUntil: gun }));
      await dondur();
    };
    let sira = 0;
    const rid = () => `msux-fis-${process.pid}-${String((sira += 1)).padStart(6, "0")}`;
    const fisYaz = async () => {
      const view = await must("Kural Farkı", side.api.get(DUZELTME));
      assert.equal(view.disabled, false, view.reason);
      return (await must("düzeltme fişi", side.api.post(DUZELTME, { requestId: rid(), digest: view.digest, confirm: true }))).voucher;
    };
    const nedenler = async () => (await previewOf(side.api, { company: ROOT })).result.onDenetim.durdurur.map(item => item.kod);
    const devret = async () => {
      const done = await takas(side.api, { company: ROOT });
      assert.equal(done.job.state, "done", JSON.stringify(done.job.nedenler || []).slice(0, 900));
      izle(await restart(side));
    };
    // Programın kendi adımları: fark eski yılda (31.12) düzeltilir, kilit 31.12'ye döner, devir tamam.
    izle(await boot({ dataDir, backupDir: path.join(kok, "backups"), now: NOW }));
    await dondur();
    await kilit(K);
    assert.deepEqual(await nedenler(), ["kural-farki-kilit"], "ön koşul: kilitli dönemde kural farkı");
    await kilit("2026-12-30");
    const fis = await fisYaz();
    assert.equal(fis.date, K);
    await kilit(K);
    assert.deepEqual(await nedenler(), []);
    await devret();
    const cari = read(liveOf(side, ROOT), "SELECT id FROM accounts ORDER BY rowid LIMIT 1")[0].id;
    const bakiye = async () => kurus((await must("cari", side.api.get(`/api/workspace/accounts/${cari}`))).totals.balance);
    const once = await bakiye();

    const job = await yenileBaslat(side.api, ROOT);
    const u = p => `${p}?hofCompany=${ROOT}&hofArchive=${YIL}&yenile=${job.id}`;
    const kayit = { kind: "debt", amount: "10", date: "2026-12-20", note: "Geç gelen", similarOk: true };
    const red = await side.api.post(u(`/api/workspace/accounts/${cari}/entries`), kayit);
    assert.equal(red.data.code, "period-locked");
    const ret = await side.api.put(u("/api/admin/period-lock"), { lockedUntil: "2026-12-19" });
    assert.deepEqual([ret.status, ret.data.code, ret.data.enErken], [409, "rule-diff-correction-active", "2026-12-30"], "kural ve makine alanları aynen");
    assert.equal(ret.data.ileti.baslik, "Bu Dönem Düzeltme Oturumunda Açılamaz");
    assert.deepEqual(ret.data.ileti.neYapmali, [
      "Düzelteceğiniz kayıt 30.12.2026 gününden sonraysa Son Kapalı Gün (Dahil) alanına 30.12.2026 yazıp Kilitle'ye basın",
      "Daha eski tarihli kayıt bu oturumda düzeltilemez; oturumu Vazgeç ile kapatın ve Yönetim › Yıl Sonu Devri'nde Devri Geri Al ile devri geri alın",
      "Sonra fişi ters kaydedip kaydı düzeltin (Dönem Kilidi'ni geriye alırken program adımları yazar) ve devri yeniden yapın",
    ]);
    assert.deepEqual(ret.data.ileti.nereye, DEVIR_TARGETS.yilSonuDevri);
    assert.match(ret.data.ileti.neden, /Kilit, fiş yerinde kalarak en erken 30\.12\.2026 gününe geri alınabilir; fişin ters kaydı düzeltme oturumunda yapılamaz$/);
    assert.equal((await must("30.12 (1. adım)", side.api.put(u("/api/admin/period-lock"), { lockedUntil: "2026-12-30" }))).lockedUntil, "2026-12-30");
    // Yazılan yol: Vazgeç → Devri Geri Al (001: yeniden başlatma) → programın Yönetim'deki adımları → kayıt → yeniden devir.
    assert.equal((await must("vazgeç", side.api.post(`/api/admin/devir/yenile/${job.id}/vazgec`, {}))).state, "stopped");
    const geri = await geriAl(side.api, { company: ROOT, code: "001" });
    assert.equal(geri.job.state, "done", JSON.stringify(geri.job.nedenler || []).slice(0, 900));
    izle(await restart(side));
    const yonetim = await side.api.put("/api/admin/period-lock", { lockedUntil: "2026-12-19" });
    assert.equal(yonetim.data.ileti.baslik, "Önce Düzeltme Fişini Ters Kaydedin", "çalışma yılının iletisi aynen");
    assert.match(yonetim.data.ileti.neYapmali[1], /Ters Kaydet'i seçin/);
    await kilit("2026-12-30");
    await must("Ters Kaydet", side.api.post(`/api/admin/ledger/vouchers/${fis.id}/reverse`, { requestId: rid() }));
    await kilit("2026-12-19");
    await must("20.12 kaydı", side.api.post(`/api/workspace/accounts/${cari}/entries`, kayit));
    await kilit(K);
    if ((await nedenler()).includes("kural-farki-kilit")) {
      await kilit("2026-12-30");
      await fisYaz();
      await kilit(K);
    }
    await devret();
    assert.equal(await bakiye(), once + 1000, "geç gelen 10,00 yeni yılın açılışında");
  });
});

describe("MS / UX ORTA-2 — oturumda kilit birden çok kez değişir, kart fiyatı da değişir: donmuş değerleme kâhinle aynı (S236 = A)", { timeout: 600_000 }, () => {
  const DIZILER = [
    ["ay ay ileri, arada 150'den alış", ["2026-11-30"], [["kilit", "2026-10-31"], ["gider", "2026-11-20"], ["kilit", "2026-11-30"], ["alis", "2026-12-15"], ["kilit", K]]],
    ["fiyat 150'den sonra kilit 30.12'ye geri, sonra ileri", [GERI, GUN], [["kilit", GERI], ["gider", GUN], ["kilit", K], ["fiyat"], ["kilit", GUN], ["gider", K], ["kilit", K]]],
  ];
  const kur = async ad => {
    const side = await ac(ad);
    const post = (label, url, body) => must(label, side.api.post(at(url, side.company), body));
    await post("kasa", "/api/workspace/cash/opening", { amount: "5000", date: "2026-01-01" });
    side.urun = (await post("ürün", "/api/workspace/stock", { name: "Alışsız Ürün", unit: "Adet", minQty: "", unitPrice: "100", openingQty: "", openingCash: false, openingDate: "" })).id;
    await post("sayım girişi", `/api/workspace/stock/${side.urun}/moves`, { pay: "none", note: "sayım", kind: "in", qty: "10", date: "2026-06-01" });
    await must("ilk kilit", side.api.put(at("/api/admin/period-lock", side.company), { lockedUntil: K }));
    return side;
  };
  const yurut = async (side, adimlar, job) => {
    const url = path => (job ? oturum(path, side.company, job) : at(path, side.company));
    for (const [tur, gun] of adimlar) {
      if (tur === "kilit") await must(`kilit ${gun}`, side.api.put(url("/api/admin/period-lock"), { lockedUntil: gun }));
      if (tur === "gider") await must(`gider ${gun}`, side.api.post(url("/api/workspace/cash"), { kind: "out", amount: "40", date: gun, description: `Geç gelen ${gun}` }));
      if (tur === "fiyat") await must("fiyat 150", side.api.put(url(`/api/workspace/stock/${side.urun}`), { unitPrice: "150" }));
      if (tur === "alis") await must(`alış ${gun}`, side.api.post(url(`/api/workspace/stock/${side.urun}/moves`), { pay: "cash", note: "geç gelen alış", kind: "in", qty: "2", unitPrice: "150", date: gun, cashForce: true }));
    }
  };
  const FS = "/api/workspace/financial-statements";
  const oku = async (side, gunler, url) => {
    const out = {};
    for (const gun of [...gunler, K]) {
      const stok = await must(`stok ${gun}`, side.api.get(url(`${FS}/stock-valuation?date=${gun}`)));
      const bilanco = await must(`bilanço ${gun}`, side.api.get(url(`${FS}/balance-sheet?date=${gun}`)));
      out[gun] = { stok: stok.totals.dssMinor, aktif: bilanco.toplamlar.aktifMinor };
    }
    return out;
  };
  const arsivde = side => path => `${at(path, side.company)}&hofArchive=${YIL}`;
  for (const [ad, gunler, adimlar] of DIZILER) {
    it(`${ad}: ara günün stok değeri 1.000,00 — oturumda ve arşivde kâhinle aynı`, async () => {
      const kahin = await kur("Kâhin");
      await yurut(kahin, adimlar, null);
      const beklenen = await oku(kahin, gunler, path => at(path, kahin.company));
      for (const gun of gunler) assert.equal(beklenen[gun].stok, 100000, `kâhin ${gun}: 10 × 100`);
      const kahinDevri = await takas(kahin.api, { company: kahin.company });
      assert.equal(kahinDevri.job.state, "done", JSON.stringify(kahinDevri.job.nedenler || []).slice(0, 600));
      const side = await kur("Oturum");
      const devir = await takas(side.api, { company: side.company });
      assert.equal(devir.job.state, "done", JSON.stringify(devir.job.nedenler || []).slice(0, 600));
      const job = await yenileBaslat(side.api, side.company);
      await yurut(side, adimlar, job);
      assert.deepEqual(await oku(side, gunler, path => oturum(path, side.company, job)), beklenen, "oturumun ekranları");
      const result = await bitir(side.api, job);
      assert.equal(result.state, "done", (result.nedenler || []).map(item => item.metin).join("\n").slice(0, 2400));
      assert.deepEqual(await oku(side, gunler, arsivde(side)), await oku(kahin, gunler, arsivde(kahin)), "arşiv");
      assert.deepEqual(acilislar(liveOf(side, side.company)), acilislar(liveOf(kahin, kahin.company)), "yeni yılın açılışı");
    });
  }
});

describe("MS / UX DÜŞÜK — devirli dosyada Kapatılacak Fatura seçeneğinin Kalan'ı tek borç sırasından", { timeout: 600_000 }, () => {
  it("bağsız Ocak tahsilatı seçenekte düşülür: Kalan 500 = Açık Faturalar; bütünüyle kapanan kalem listeden çıkar", async () => {
    const side = await ac("Seçenek");
    const ids = await veri(side);
    const oncesi = await must("devirsiz seçenek", side.api.get(at(`/api/workspace/invoices?pay=open&account=${ids.bagsiz}&side=sale&limit=50`, side.company)));
    const devirsiz = (oncesi.items || oncesi.invoices || []).map(row => kurus(row.open ?? row.remaining));
    assert.deepEqual(devirsiz, [50000], "devirsiz seçenek 500");
    const done = await takas(side.api, { company: side.company });
    assert.equal(done.job.state, "done", JSON.stringify(done.job.nedenler || []).slice(0, 600));
    const [kalem, ...diger] = await secenek(side, ids.bagsiz);
    assert.equal(diger.length, 0);
    assert.equal(kurus(kalem.total), 60000);
    assert.equal(kurus(kalem.remaining), 50000, "devirli = devirsiz (bağsız 100 düşülür)");
    await must("bağsız 500", side.api.post(at(`/api/workspace/accounts/${ids.bagsiz}/entries`, side.company), { kind: "in", amount: "500", date: "2027-01-04", note: "Kalan", method: "cash", cashForce: true }));
    assert.deepEqual(await secenek(side, ids.bagsiz), [], "kapanan kalem listede yok");
  });
});
