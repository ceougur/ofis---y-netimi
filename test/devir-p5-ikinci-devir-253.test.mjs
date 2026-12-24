// 2.5.3 P5 — İKİNCİ DEVİR: ÖNCEKİ YILIN DÖNEM SONUCU. Bulgu (ana oturum iki TZ'de yeniden üretti; eski kodda da): bir yılı dönem kârı / zararıyla devredilmiş dosyada SONRAKİ yılın
// devri 'Devir Denetimi Tutmadı' ile DURUYORDU — değişmez 'Arşiv 590 / 591 = Planın Dönem Sonucu' önceki yılın açılışla gelen 590 / 591'ini 'bu yılın sonucu' sayıyordu.
// KURAL (KULLANICI KARARI — ders 43, yeniden sorulmaz): DEVİR PLANI §11 karar 1 (kullanıcı 20.10.2026): arşivde 6xx → 690 → 590 / 591; yeni yıl açılış fişi 590 / 591'i OLDUĞU GİBİ açar;
// kâr dağıtımı mali müşavirin işidir. S-255-21 = A (kullanıcı 24.12.2026): sonraki devirde geçen yılın sonucunu 570 / 580'e PROGRAM aktarır. S-DKDV-1 = B (kullanıcı 03.12.2026): Açılış Eşleştirme ile yıl içinde 590 / 591'e yazılan tutar YILIN kârının
// parçası (test/devir-d4a5-donem-sonucu.test.mjs). Buna göre ikinci yılın arşivinde 590 / 591 = önceki yıl sonucu (açılıştan) + yıl içinde fişle yapılan 590 / 591 hareketleri + bu yılın sonucu.
// KÂHİN (ders 5 / 40 / 59): (1) kullanıcı kararından ELLE yazılmış sayılar (6.200 / 1.200 / 3.000 + 1.000 / 6.900); (2) programın KENDİ DEVİRSİZ dosyası (aynı işlemler tek dosyada, kapanışsız):
// devirli 570 + 580 + 590 + 591 = devirsizinki + devirsiz 6 / 7 sınıfı net (iki yıl); 590 + 591 = yalnız son yılın neti. Veri programın API'sinden (ders 17); saat sahte (ders 13); sayılar yanıt gövdesinden ve
// veri tabanından (ders 3, 12). İki TZ'de koşulur.
// TABANDA BEKLENEN KIRMIZI (t253-p4a): V1 / V2 / V3 / V4 ikinci devri 'Devir Denetimi Tutmadı' — "arşivin dönem kârı / zararı beklenenden farklı çıktı" (590 / 591 beklenen = yalnız bu yılın
// sonucu). V0 (2026 sonucu SIFIR) tabanda da yeşil — eski = yeni karşılaştırmasının verisi (çıktısı '# P5 V0 ozet' satırı; açılış fişi, Mizan, Bilanço, Gelir Tablosu, Devir Raporu).
// DERS 59 — hangi yanlış denetim bu testi geçerdi? (raporda DERS 59 TABLOSU)
//   · Bütün 590 / 591 hareketini 'bu yılın sonucu' sayan (eski): V1 'beklenen −1.200 bulunan −6.200' — kırmızı (V3'te virman açılışı tam sıfırladığından rastlantıyla yeşil olurdu — V1 ayırır).
//   · Önceki yılın açılışını hiç saymayan ama yıl içi fişi sayan: V1 / V3 kırmızı. Yıl içi fişi (virman) saymayan, yalnız açılışı sayan: V1 yeşil, V3 'beklenen −6.200 bulunan −1.200' kırmızı.
//   · Kapanış fişinin kendisini de 'fiş' sayan (denetimi her zaman tutturan): V1–V4 yeşil — bu yanlışı yalnız mutant (kapanış fişinin 590 tutarı bozulur) ayırır (rapor mutant tablosu).
//   · 590 / 591'i ayrı ayrı değil toplam ölçen denetim V2'de ayırt edilemez (denetim toplamı ölçer — tasarım); ayrı hesaplar V2'nin Mizan / açılış beklentisiyle tutulur.
//   · DİŞ (son describe; değişmezin kendisi programın gerçek defteri ve fiş tablosuyla): denetimi kapatan (her zaman 'tuttu') kod 'kapanış 1.200 yazdı, plan 1.201 diyor' ve 'fiş dışı yoldan
//     590'a 100' durumlarında yeşil kalırdı — kırmızı; kapanış fişini de 'fiş' sayan kod V1 sayılarında kırmızı; yıl içi fişi saymayan kod virman durumunda kırmızı.
import "./fixtures/surec-saati-sabah.mjs";
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { boot, must } from "./banka-210-ortak.mjs";
import { K, NOW } from "./fixtures/devir-d4b1-ortak.mjs";
import { devirliKur } from "./fixtures/devir-d4a-yeni-yil.mjs";
import { restart } from "./fixtures/devir-d4b2-ortak.mjs";
import { yenileBaslat } from "./fixtures/d4c2-yenile-ortak.mjs";
import { bitir001 } from "./fixtures/d4c3-ortak.mjs";
import { geriAl } from "./fixtures/devir-d4c1-ortak.mjs";
import { removeTestDir } from "./helpers.mjs";
import { measureInvariants } from "../server/lib/devir/apply.mjs";

const NOW2 = { time: "2028-01-05T10:00:00+03:00", fixed: true };
const NOW3 = { time: "2029-01-05T10:00:00+03:00", fixed: true };
const K2 = "2027-12-31";
const K3 = "2028-12-31";
const COMPANY = "sirket-001";
const TL = n => Math.round(n * 100);

const tracked = [];
after(async () => {
  for (const side of tracked) {
    await (side.server.app?.close?.() ?? side.server.close?.())?.catch?.(() => {});
    if (side.root) removeTestDir(side.root);
  }
});
const track = side => {
  tracked.push(side);
  return side;
};

const open = { cash: [], cheques: [], endorse: [], rest: "open" };
const cari = async (api, name) => (await must(name, api.post("/api/workspace/accounts", { name, type: "customer", registeredOn: "2026-01-01" }))).id;
const satis = (api, accountId, issueDate, amount) =>
  must(`satış ${issueDate}`, api.post("/api/workspace/invoices", { payment: { ...open, dueDate: issueDate }, force: true, cashForce: true, kind: "sale", accountId, issueDate, lines: [{ name: "Hizmet", qty: 1, unitPrice: amount, discountRate: 0, vatRate: 0 }] }));
const gider = (api, date, amount) => must(`kasa gideri ${date}`, api.post("/api/workspace/cash", { kind: "out", amount: String(amount), date, description: "Kira" }));
/** Mizan (programın Hesap Planı Mizanı; arsiv: arşiv yılı) → hesap → bakiye kuruş (borç artı). */
async function mizan(api, { from = "", to = "", arsiv = "" } = {}) {
  const q = new URLSearchParams();
  if (from) q.set("from", from);
  if (to) q.set("to", to);
  if (arsiv) q.set("hofArchive", arsiv);
  const data = await must(`Mizan ${arsiv || ""}`, api.get(`/api/workspace/ledger?${q}`));
  return Object.fromEntries(data.trial.accounts.filter(row => row.balance).map(row => [row.code, TL(row.balance)]));
}
const sonucOf = rows => Object.entries(rows).filter(([code]) => /^[67]/.test(code)).reduce((t, [, v]) => t + v, 0);
const pick = (rows, codes = ["570", "580", "590", "591"]) => Object.fromEntries(codes.filter(code => rows[code]).map(code => [code, rows[code]]));
/** Yeni yıl dosyasının Devir Açılış Fişi (veri tabanından): hesap → net borç kuruş. */
function acilisFisi(store, day) {
  const rows = store.all(
    `SELECT l.account, SUM(l.debit_minor - l.credit_minor) AS n FROM ledger_vouchers v JOIN ledger_voucher_lines l ON l.voucher_id = v.id
      WHERE v.type = 'opening' AND v.date = ? AND v.source LIKE 'devir:%' GROUP BY l.account HAVING n <> 0 ORDER BY l.account`,
    day,
  );
  return Object.fromEntries(rows.map(row => [row.account, Number(row.n)]));
}
const integrityOk = async api => {
  const result = await must("Mutabakat Testi", api.get("/api/workspace/ledger/integrity"));
  return { ok: result.ok, red: result.checks.filter(check => !check.ok).map(check => check.code) };
};
async function devirYap(api, cutoff) {
  const started = await must("ön izleme", api.post("/api/admin/devir/preview", { company: COMPANY, cutoff, option: "borc-alacak" }));
  let preview;
  for (let i = 0; i < 1200 && !preview; i += 1) {
    const job = await must("ön izleme durumu", api.get(`/api/admin/devir/preview/${started.id}`));
    if (job.state !== "running") preview = job;
    else await new Promise(resolve => setTimeout(resolve, 50));
  }
  assert.equal(preview?.state, "done", JSON.stringify(preview?.error || preview || {}).slice(0, 600));
  const go = await api.post("/api/admin/devir/uygula", { company: COMPANY, cutoff, option: "borc-alacak", previewId: preview.id });
  assert.equal(go.status, 200, JSON.stringify(go.data).slice(0, 800));
  for (let i = 0; i < 6000; i += 1) {
    const job = (await api.get(`/api/admin/devir/uygula/${go.data.id}`)).data;
    if (job.state !== "running") return job;
    await new Promise(resolve => setTimeout(resolve, 25));
  }
  throw new Error("devir bitmedi");
}
const nedenler = job => (job.nedenler || []).map(n => `${n.baslik || ""}: ${n.neOldu || n.metin || ""}`);
const degismez = job => (job.sonuc?.degismezler || job.degismezler || []).find(row => row.kod === "arsiv-donem-sonucu") || null;
const manuel = (side, date, key, lines) => {
  const user = side.server.app.store.get("SELECT * FROM users WHERE username = 'admin'");
  return side.server.app.ledger.vouchers.post(user, { type: "manual", date, description: `Mahsup ${key}`, requestKey: `p5-mahsup-${key}-0001`, lines });
};

/**
 * Senaryo: 2026 işlemleri (yil1) devirsiz dosyada → programın takaslı devri (K 31.12.2026) → iki dosya 05.01.2028'e → 2027 işlemleri (yil2) İKİ dosyada → devirli dosyada ikinci devir (K2).
 * Dönüş: { devirsiz, side, ids, sonuc2026, ilkArsiv, job } (job done ise side yeniden açılmış).
 */
async function senaryo({ yil1, yil2 }) {
  let devirsiz = track(await boot({ now: NOW }));
  const ids = { a: await cari(devirsiz.api, "Dönem Sonucu Müşterisi") };
  await must("kasa açılış", devirsiz.api.post("/api/workspace/cash/opening", { amount: "10000", date: "2026-01-01" }));
  await yil1(devirsiz, ids);
  const sonuc2026 = sonucOf(await mizan(devirsiz.api, { from: "2026-01-01", to: "2026-12-31" }));
  const devirli = track(await devirliKur(devirsiz, { K, now: NOW }));
  let side = track(await restart({ server: devirli.server, api: devirli.api }, { now: NOW2 }));
  const ilkArsiv = pick(await mizan(side.api, { arsiv: "2026" }));
  const ilkAcilis = pick(acilisFisi(side.server.app.store, "2027-01-01"));
  devirsiz = track(await restart(devirsiz, { now: NOW2 }));
  await yil2(side, ids);
  await yil2(devirsiz, ids);
  const job = await devirYap(side.api, K2);
  if (job.state === "done") side = track(await restart(side, { now: NOW2 }));
  return { devirsiz, side, ids, sonuc2026, ilkArsiv, ilkAcilis, job };
}
/** İkinci devirden sonra okunan sayılar (programın Mizan'ı, açılış fişi, devirsiz kâhin). */
async function okuIkinci(s) {
  const arsiv = await mizan(s.side.api, { arsiv: "2027" });
  const devirsizRows = await mizan(s.devirsiz.api, { from: "2026-01-01", to: "2027-12-31" });
  return {
    arsiv2027: pick(arsiv),
    arsiv2027Sonuc: sonucOf(arsiv),
    acilis2028: pick(acilisFisi(s.side.server.app.store, "2028-01-01")),
    yeni2028: pick(await mizan(s.side.api)),
    // Mizan bakiyesi dönem başı devriyle birikimli → 2027'nin sonucu = (2026–2027) − 2026.
    devirsiz: { ...pick(devirsizRows), sonuc: sonucOf(devirsizRows), sonuc2027: sonucOf(devirsizRows) - sonucOf(await mizan(s.devirsiz.api, { from: "2026-01-01", to: "2026-12-31" })) },
  };
}
const ikinciDevirTamam = (s, label) => {
  console.log(`# P5 ${label} ikinci devir`, JSON.stringify({ durum: s.job.state, degismez: degismez(s.job), neden: nedenler(s.job).slice(0, 3) }));
  assert.equal(s.job.state, "done", `${label}: ${JSON.stringify(nedenler(s.job))}`.slice(0, 1500));
};
/** Kâhin 2 (programın devirsiz dosyası): devirli özkaynak satırları = devirsizinki + iki yılın 6 / 7 neti; 590 / 591 yalnız son yılınki (S-255-21 = A). */
const devirsizKahin = (o, label) => {
  const ozkaynak = rows => ["570", "580", "590", "591"].reduce((sum, kod) => sum + (rows[kod] || 0), 0);
  assert.equal(ozkaynak(o.acilis2028), ozkaynak(o.devirsiz) + o.devirsiz.sonuc, `${label}: devirli 570 / 580 / 590 / 591 = devirsizinki + iki yılın dönem sonucu`);
  assert.equal((o.acilis2028["590"] || 0) + (o.acilis2028["591"] || 0), o.devirsiz.sonuc2027, `${label}: 590 / 591'de yalnız 2027'nin sonucu`);
};

describe("2.5.3 P5 — V1 KÂR: 2026 kârı 5.000 (590 açılışla gelir), 2027 kârı 1.200 → ikinci devir tamamlanır; 570 = 5.000 + 590 = 1.200 alacak; V4 üçüncü devir", () => {
  let s;
  let o;
  before(async () => {
    s = await senaryo({
      yil1: async (side, ids) => satis(side.api, ids.a, "2026-06-15", 5000),
      yil2: async (side, ids) => satis(side.api, ids.a, "2027-06-15", 1200),
    });
    if (s.job.state === "done") o = await okuIkinci(s);
  });
  it("ön koşul: programın 2026 Mizan'ında dönem sonucu kâr 5.000 (6 / 7 net alacak); ilk devrin arşivinde 590 = 5.000 alacak; 2027 açılışında 590 = 5.000 alacak (olduğu gibi)", () => {
    console.log("# P5 V1 ilk devir", JSON.stringify({ sonuc2026: s.sonuc2026, ilkArsiv: s.ilkArsiv, ilkAcilis: s.ilkAcilis }));
    assert.equal(s.sonuc2026, -TL(5000));
    assert.deepEqual(s.ilkArsiv, { 590: -TL(5000) });
    assert.deepEqual(s.ilkAcilis, { 590: -TL(5000) });
  });
  it("ikinci devir (K 31.12.2027) tamamlanır; değişmez 'Arşiv 590 / 591 = Planın Dönem Sonucu' yeşil", () => {
    ikinciDevirTamam(s, "V1");
  });
  it("2027 arşivi 570 = 5.000 ve 590 = 1.200 alacak, 6 / 7 sınıfı sıfır; 2028 açılış fişi ve Mizan'ı aynı; devirsiz kâhinle aynı; Mutabakat yeşil", async () => {
    console.log("# P5 V1", JSON.stringify(o));
    assert.deepEqual(o.arsiv2027, { 570: -TL(5000), 590: -TL(1200) });
    assert.equal(o.arsiv2027Sonuc, 0);
    assert.deepEqual(o.acilis2028, { 570: -TL(5000), 590: -TL(1200) });
    assert.deepEqual(o.yeni2028, { 570: -TL(5000), 590: -TL(1200) });
    assert.equal(o.devirsiz.sonuc2027, -TL(1200), "devirsiz 2027 dönem sonucu kâr 1.200");
    devirsizKahin(o, "V1");
    assert.deepEqual(await integrityOk(s.side.api), { ok: true, red: [] });
  });
  it("V4 üçüncü devir: 2028'de satış 700 → K 31.12.2028 devri tamamlanır; 2028 arşivi ve 2029 açılışı 570 = 6.200 ve 590 = 700 alacak", async () => {
    let side = track(await restart(s.side, { now: NOW3 }));
    let devirsiz = track(await restart(s.devirsiz, { now: NOW3 }));
    for (const x of [side, devirsiz]) await satis(x.api, s.ids.a, "2028-03-10", 700);
    const job = await devirYap(side.api, K3);
    console.log("# P5 V4 üçüncü devir", JSON.stringify({ durum: job.state, degismez: degismez(job), neden: nedenler(job).slice(0, 3) }));
    assert.equal(job.state, "done", JSON.stringify(nedenler(job)).slice(0, 1500));
    side = track(await restart(side, { now: NOW3 }));
    const arsiv = await mizan(side.api, { arsiv: "2028" });
    const acilis = pick(acilisFisi(side.server.app.store, "2029-01-01"));
    const devirsizRows = await mizan(devirsiz.api, { from: "2026-01-01", to: "2028-12-31" });
    console.log("# P5 V4", JSON.stringify({ arsiv2028: pick(arsiv), acilis2029: acilis, devirsizSonuc: sonucOf(devirsizRows) }));
    assert.deepEqual(pick(arsiv), { 570: -TL(6200), 590: -TL(700) });
    assert.equal(sonucOf(arsiv), 0);
    assert.deepEqual(acilis, { 570: -TL(6200), 590: -TL(700) });
    assert.equal(acilis["570"] + acilis["590"], (devirsizRows["590"] || 0) + sonucOf(devirsizRows), "devirsiz kâhin (üç yıl)");
    assert.deepEqual(await integrityOk(side.api), { ok: true, red: [] });
  });
});

describe("2.5.3 P5 — V2 ZARAR: 2026 zararı 3.000 (591), 2027 kârı 1.000 → tamamlanır; arşiv ve 2028 açılışı 580 borç 3.000 + 590 alacak 1.000", () => {
  let s;
  let o;
  before(async () => {
    s = await senaryo({
      yil1: async side => gider(side.api, "2026-06-10", 3000),
      yil2: async (side, ids) => satis(side.api, ids.a, "2027-06-15", 1000),
    });
    if (s.job.state === "done") o = await okuIkinci(s);
  });
  it("ön koşul (programın gösterim kuralı ilk devrin arşivinden): 2026 zarar 3.000 → arşivde 591 = 3.000 borç; 2027 açılışında 591 = 3.000 borç", () => {
    console.log("# P5 V2 ilk devir", JSON.stringify({ sonuc2026: s.sonuc2026, ilkArsiv: s.ilkArsiv, ilkAcilis: s.ilkAcilis }));
    assert.equal(s.sonuc2026, TL(3000));
    assert.deepEqual(s.ilkArsiv, { 591: TL(3000) });
    assert.deepEqual(s.ilkAcilis, { 591: TL(3000) });
  });
  it("ikinci devir tamamlanır; 2027 arşivi ve 2028 açılışı 580 borç 3.000 + 590 alacak 1.000 (geçen yılın zararı 580'e aktarılır, kâr zararla netleşmez); devirsiz kâhinle aynı", async () => {
    ikinciDevirTamam(s, "V2");
    console.log("# P5 V2", JSON.stringify(o));
    assert.deepEqual(o.arsiv2027, { 580: TL(3000), 590: -TL(1000) });
    assert.equal(o.arsiv2027Sonuc, 0);
    assert.deepEqual(o.acilis2028, { 580: TL(3000), 590: -TL(1000) });
    assert.deepEqual(o.yeni2028, { 580: TL(3000), 590: -TL(1000) });
    devirsizKahin(o, "V2");
    assert.deepEqual(await integrityOk(s.side.api), { ok: true, red: [] });
  });
});

describe("2.5.3 P5 — V3 MALİ MÜŞAVİR VİRMANI: V1 + 2027'de Mahsup Fişi 590 borç 5.000 / 570 alacak 5.000 → tamamlanır; 590 = 1.200, 570 = 5.000 alacak", () => {
  let s;
  let o;
  before(async () => {
    s = await senaryo({
      yil1: async (side, ids) => satis(side.api, ids.a, "2026-06-15", 5000),
      yil2: async (side, ids) => {
        await satis(side.api, ids.a, "2027-06-15", 1200);
        manuel(side, "2027-05-20", "virman", [{ account: "590", debit: TL(5000) }, { account: "570", credit: TL(5000) }]);
      },
    });
    if (s.job.state === "done") o = await okuIkinci(s);
  });
  it("ikinci devir tamamlanır; 2027 arşivi ve 2028 açılışı 590 = 1.200 alacak, 570 = 5.000 alacak (fişle aktarılmış kâr ikinci kez aktarılmaz); devirsiz kâhinle aynı", async () => {
    ikinciDevirTamam(s, "V3");
    console.log("# P5 V3", JSON.stringify(o));
    assert.deepEqual(o.arsiv2027, { 570: -TL(5000), 590: -TL(1200) });
    assert.deepEqual(o.acilis2028, { 570: -TL(5000), 590: -TL(1200) });
    assert.deepEqual(o.yeni2028, { 570: -TL(5000), 590: -TL(1200) });
    devirsizKahin(o, "V3");
    assert.deepEqual(await integrityOk(s.side.api), { ok: true, red: [] });
  });
});

describe("2.5.3 P5 — V0 (eski = yeni verisi): 2026 sonucu SIFIR, 2027 kârı 1.200 — tabanda da tamamlanır; çıktılar '# P5 V0 ozet' satırında karşılaştırılır", () => {
  let s;
  before(async () => {
    s = await senaryo({
      yil1: async (side, ids) => {
        await satis(side.api, ids.a, "2026-06-15", 2500);
        await gider(side.api, "2026-07-10", 2500);
      },
      yil2: async (side, ids) => satis(side.api, ids.a, "2027-06-15", 1200),
    });
  });
  it("ikinci devir tamamlanır; açılış fişi, arşiv / yeni yıl Mizan'ı, Bilanço, Gelir Tablosu ve Devir Raporu'nun dönem sonucu satırları yazılır", async () => {
    assert.equal(s.sonuc2026, 0);
    ikinciDevirTamam(s, "V0");
    const api = s.side.api;
    const bilanco = await must("Bilanço (yeni yıl)", api.get("/api/workspace/financial-statements/balance-sheet?date=2028-01-05"));
    const bilancoArsiv = await must("Bilanço (arşiv)", api.get("/api/workspace/financial-statements/balance-sheet?date=2027-12-31&hofArchive=2027"));
    const gelir = await must("Gelir Tablosu (arşiv)", api.get("/api/workspace/financial-statements/income-statement?from=2027-01-01&to=2027-12-31&hofArchive=2027"));
    const rapor = await must("Devir Raporu", api.get(`/api/admin/devir/rapor?company=${COMPANY}&year=2027`));
    const raporSatir = (rapor.rapor?.rows || rapor.rapor?.satirlar || []).filter(r => r.some(c => /Dönem Net K|59[01]/.test(String(c))));
    const ozet = {
      acilis: acilisFisi(s.side.server.app.store, "2028-01-01"),
      arsivMizan: await mizan(api, { arsiv: "2027" }),
      yeniMizan: await mizan(api),
      bilanco: { toplamlar: bilanco.toplamlar, hesaplanmis: bilanco.hesaplanmis },
      bilancoArsiv: { toplamlar: bilancoArsiv.toplamlar, hesaplanmis: bilancoArsiv.hesaplanmis },
      gelir: gelir.subtotals,
      raporSatir,
    };
    console.log("# P5 V0 ozet", JSON.stringify(ozet));
    assert.deepEqual(pick(ozet.acilis), { 590: -TL(1200) });
    assert.ok(raporSatir.length > 0, "Devir Raporu dönem sonucu satırı");
  });
});

describe("2.5.3 P5 — Devri Yenile ve Devri Geri Al ikinci yılda (V1 üzerinde)", () => {
  let s;
  before(async () => {
    s = await senaryo({
      yil1: async (side, ids) => satis(side.api, ids.a, "2026-06-15", 5000),
      yil2: async (side, ids) => satis(side.api, ids.a, "2027-06-15", 1200),
    });
  });
  it("Devri Yenile (oturumda 2027 Aralık satışı 300): yenilenmiş 2027 arşivi ve 2028 açılışı 570 = 5.000 ve 590 = 1.500 alacak", async () => {
    ikinciDevirTamam(s, "Yenile öncesi");
    const job = await yenileBaslat(s.side.api, COMPANY);
    assert.equal(String(job.yil), "2027", `yenilenen yıl: ${JSON.stringify(job).slice(0, 300)}`);
    await must("oturumda Aralık satışı", s.side.api.post(`/api/workspace/invoices?hofArchive=${job.yil}&yenile=${job.id}`, {
      payment: { ...open, dueDate: "2027-12-20" }, force: true, cashForce: true, kind: "sale", accountId: s.ids.a, issueDate: "2027-12-20", lines: [{ name: "Hizmet", qty: 1, unitPrice: 300, discountRate: 0, vatRate: 0 }],
    }));
    const done = await bitir001(s.side.api, job);
    console.log("# P5 Yenile", JSON.stringify({ durum: done.state, neden: nedenler(done).slice(0, 3) }));
    assert.equal(done.state, "done", JSON.stringify(done.nedenler || done).slice(0, 1200));
    s.side = track(await restart(s.side, { now: NOW2 }));
    const arsiv = pick(await mizan(s.side.api, { arsiv: "2027" }));
    const acilis = pick(acilisFisi(s.side.server.app.store, "2028-01-01"));
    console.log("# P5 Yenile sonrası", JSON.stringify({ arsiv, acilis }));
    assert.deepEqual(arsiv, { 570: -TL(5000), 590: -TL(1500) });
    assert.deepEqual(acilis, { 570: -TL(5000), 590: -TL(1500) });
    assert.deepEqual(await integrityOk(s.side.api), { ok: true, red: [] });
  });
  // Geri Al İLK devrin (yenilemeden önceki) devir öncesi yedeğine döner (2.5.2 D4c TUR 2 Y-7 — mevcut tasarım; P5 değiştirmez): Yenile oturumunda girilen 300 o yedekte YOK.
  it("Devri Geri Al (2027 devri): dosya devir öncesine döner (590 = 5.000 alacak açılıştan, 2027 satışı 1.200 kapanmamış); ikinci devir yeniden yapılır ve tamamlanır (570 = 5.000, 590 = 1.200)", async () => {
    const { job } = await geriAl(s.side.api, { company: COMPANY });
    console.log("# P5 Geri Al", JSON.stringify({ durum: job.state, neden: nedenler(job).slice(0, 3) }));
    assert.equal(job.state, "done", JSON.stringify(job.nedenler || job.error || job).slice(0, 1200));
    s.side = track(await restart(s.side, { now: NOW2 }));
    const geri = await mizan(s.side.api);
    console.log("# P5 Geri Al sonrası", JSON.stringify({ hesaplar: pick(geri, ["570", "590", "591", "600"]), acilis2027: pick(acilisFisi(s.side.server.app.store, "2027-01-01")) }));
    assert.equal(geri["590"], -TL(5000));
    assert.equal(sonucOf(geri), -TL(1200), "2027 satışı 1.200 kapanmamış (Yenile oturumunun 300'ü devir öncesi yedekte yok)");
    const tekrar = await devirYap(s.side.api, K2);
    console.log("# P5 Geri Al sonrası ikinci devir", JSON.stringify({ durum: tekrar.state, degismez: degismez(tekrar), neden: nedenler(tekrar).slice(0, 3) }));
    assert.equal(tekrar.state, "done", JSON.stringify(nedenler(tekrar)).slice(0, 1500));
    s.side = track(await restart(s.side, { now: NOW2 }));
    assert.deepEqual(pick(acilisFisi(s.side.server.app.store, "2028-01-01")), { 570: -TL(5000), 590: -TL(1200) });
    assert.deepEqual(await integrityOk(s.side.api), { ok: true, red: [] });
  });
});

// DİŞ (V5): değişmez programın GERÇEK defteri (book) ve fiş tablosuyla ölçülür — kapanış fişi yanlış tutar yazarsa ya da 590'a fiş DIŞI bir yoldan tutar girerse denetim YİNE tutmaz.
describe("2.5.3 P5 — V5 diş: 'Arşiv 590 / 591 = Planın Dönem Sonucu' yalnız bu devrin kapanış fişinin yazdığını ölçer; yanlış tutar ve fiş dışı 590 yine durdurur", () => {
  let side;
  const olc = (result, extra = []) => {
    const ledger = side.server.app.ledger;
    const arsiv = { store: side.server.app.store, entries: [...ledger.book({ live: ledger.build() }), ...extra], period: { lockedUntil: () => K2, devirBase: () => K2 }, snapshots: { coverage: () => K2 }, integrity: { checks: [] } };
    const rows = measureInvariants({
      K: K2, plan: { archive: { donemSonucuMinor: result, kapanisBakiyeleri: [] }, newYear: { stok: [] } },
      live: { balances: new Map(), balancesK: new Map(), counts: {}, stockQty: new Map(), lock: K2 }, arsiv, yeniYil: arsiv,
    });
    const row = rows.find(item => item.kod === "arsiv-donem-sonucu");
    return { ok: row?.ok, ayrinti: row?.ayrinti || null };
  };
  before(async () => {
    side = track(await boot({ now: NOW2 }));
    const user = side.server.app.store.get("SELECT * FROM users WHERE username = 'admin'");
    const post = (type, cls, date, key, lines) => side.server.app.ledger.vouchers.post(user, { type, cls, date, description: key, requestKey: `p5-dis-${key}-0001`, lines });
    // Önceki devrin açılışı (590 OLDUĞU GİBİ 5.000 alacak; karşı hesap modül dışı — 100 gibi alt defter hesabı fişle yazılmaz) + bu devrin kapanışı (692 → 590, 1.200).
    post("opening", "opening", "2027-01-01", "acilis", [{ account: "500", debit: TL(5000) }, { account: "590", credit: TL(5000) }]);
    post("closing", "closing", K2, "kapanis", [{ account: "692", debit: TL(1200) }, { account: "590", credit: TL(1200) }]);
  });
  it("doğru tutar tutar (590 = 6.200 alacak; açılış 5.000 beklenene eklenir); plan 1.201 derken kapanış 1.200 yazdıysa DURUR (beklenen −6.201, bulunan −6.200)", () => {
    const dogru = olc(TL(1200));
    const yanlis = olc(TL(1201));
    console.log("# P5 V5 dis", JSON.stringify({ dogru, yanlis }));
    assert.deepEqual(dogru, { ok: true, ayrinti: null });
    assert.deepEqual(yanlis, { ok: false, ayrinti: { beklenenMinor: -TL(6201), bulunanMinor: -TL(6200) } });
  });
  it("yıl içi Mahsup Fişi 590 borç 5.000 / 570 alacak 5.000 sayılmaz (tutar); fiş DIŞI bir maddeyle 590'a 100 alacak girerse DURUR", () => {
    const user = side.server.app.store.get("SELECT * FROM users WHERE username = 'admin'");
    side.server.app.ledger.vouchers.post(user, { type: "manual", date: "2027-05-20", description: "virman", requestKey: "p5-dis-virman-0001", lines: [{ account: "590", debit: TL(5000) }, { account: "570", credit: TL(5000) }] });
    const virman = olc(TL(1200));
    const fisDisi = olc(TL(1200), [{ id: "cash:p5-dis", date: "2027-06-01", lines: [{ account: "100", debit: TL(100), credit: 0 }, { account: "590", debit: 0, credit: TL(100) }] }]);
    console.log("# P5 V5 virman", JSON.stringify({ virman, fisDisi }));
    assert.deepEqual(virman, { ok: true, ayrinti: null });
    assert.deepEqual(fisDisi, { ok: false, ayrinti: { beklenenMinor: -TL(1200), bulunanMinor: -TL(1300) } });
  });
});
