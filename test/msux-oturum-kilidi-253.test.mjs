// 2.5.3 MS / UX son aday bulguları (D BM-253-MSUX-R) — ORTA-2: yıl sonuna kadar Dönem Kilidi ile kilitlenip devredilmiş dosyada Devri Yenile oturumunun KENDİ kilidi (DEVIR-PLANI G7
// "düzeltme → arşiv yeniden kilitlenir ve donar") + DÜŞÜK: devirli dosyada Kapatılacak Fatura seçeneğinin Kalan'ı (S-KD3-3 = a "devirli = devirsiz").
//
// KÂHİN (ders 5, 59): aynı adımlar (kilidi 29.12'ye al → düzelt → kilidi 31.12'ye al) devirden ÖNCE girilmiş ikinci kurulumun programın KENDİ devriyle ürettiği açılışlar, cari bakiyeleri,
// kart ve Açık Faturalar satırları. Veri: kilitli günde (30.12) borç 700 → 900 ve yeni fatura 200; taksitli fatura 900 (300 tahsil 16.12) + kilitten SONRAKİ iade 300 (03.01 — K sonrası
// satır: kilit gidiş gelişinde dokunulursa Bitir 'K sonrası' diye durur); bağsız Ocak tahsilatı 100 (açık 600'lük fatura → seçenek 500).
// Hangi yanlış kod bu testi geçerdi? Oturumda kilidi kapalı tutan kod (2.5.2) → 403 kırmızı; kilidi oturum yerine çalışma yılında değiştiren kod → canlı kilit denetimi kırmızı; düzeltmeyi
// taşımayan kod → 700 / 200 eksik kırmızı; kilit gidiş gelişinde kartı bozan kod → kart satırı kırmızı; seçeneğin Kalan'ını bağsız tahsilattan habersiz okuyan kod → 600 ≠ 500 kırmızı.
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { removeTestDir } from "./helpers.mjs";
import { K, NOW, at, boot, takas } from "./fixtures/devir-d4b2-ortak.mjs";
import { dataDirOf, liveOf, must } from "./fixtures/devir-d4c1-ortak.mjs";
import { acilislar, bitir, oturum, read, yenileBaslat } from "./fixtures/d4c2-yenile-ortak.mjs";
import { archiveFileOf } from "../server/lib/devir/archives.mjs";
import { yenileAdimi } from "../server/lib/devir/preflight.mjs";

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
async function ac(name) {
  const side = await boot({ now: NOW });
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
  before(async () => {
    const ref = await ac("Kâhin");
    const refIds = await veri(ref, { duzeltme: true });
    const refDone = await takas(ref.api, { company: ref.company });
    assert.equal(refDone.job.state, "done", JSON.stringify(refDone.job.nedenler || []).slice(0, 600));
    kahin = await hal(ref, refIds);
    side = await ac("Oturum");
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
    await must("yeniden kilit", side.api.put(oturum("/api/admin/period-lock", side.company, job), { lockedUntil: K }));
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
    assert.equal(yenileAdimi("Yıl Sonu Devri'ne dönüp Ön İzleme'yi yeniden başlatın"), yenileAdimi("Yıl Sonu Devri'ne dönüp Ön İzleme'yi yeniden başlatın."));
    assert.equal(yenileAdimi(undefined), undefined);
  });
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
