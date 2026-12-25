// 2.5.2 SON ADAY — O-1: devredilen yılın KDV mahsubundan SONRA İndirilecek KDV AZALIRSA devir DURUR (S-DKSON-1 = A — kullanıcı 11.12.2026 03:47 UTC, AYNEN: "önerilerini uygula";
// S-DKD2-2 = A'nın eksik kolu). Ölçü (docs/devir/2.5.2-DEVAM/son-o1-tasarim.md): devredilen yılın son mahsubundan (L) sonra karşılanmamış azalış (S4 taşıması) ≠ 0 ve L ile K arasında
// mahsupsuz ay yoksa L ayı satır olur; ileti mevcut kod 'kdv-mahsup-sonrasi-degisti' (önceki yılın L'si: 'onceki-yil-kdv-mahsup-sonrasi' UYARI). Beklenen sayılar ELLE hesaplandı:
//   ortak veri — Kasım satış 1.000 + 200 ve mahsup (ödenecek 200); Aralık satış 500 + 100, alış 300 + 60 ve mahsup (ödenecek 40); yeni yılda Ocak satış 200 + 40 ve Ocak mahsubu.
//   (a) Aralık alışı iptal → DURDURUR '60,00 TL azaldı'; Geri Al Aralık + yeniden mahsup → Aralık ödenecek 100; devir; Ocak 40; Şubat sonu 191 = 0, 360 = −(200 + 100 + 40) = −340.
//       Devirsiz eş aynı adımlarla aynı; adımsız devirsiz (S4) Ocak 40 + 60 = 100, 360 yine −340.
// DERS 59 — hangi yanlış kod bu testi geçerdi?
//   taban (azalış kolu yok): (a) durdurmaz → kırmızı; 'Ocak 40' tek başına AYIRT ETMEZ (tabanda da 40) — ayırt edenler durdurma, Aralık 100, 191 = 0 ve 360 = −340 (tabanda 191 −60, 360 −280).
//   'her azalış durdurur' (input !== inMinor): (c) karşılanmış azalışta durdurur → kırmızı. 'mahsupsuz ay varken de durdurur': (c2)'de iki KDV nedeni → kırmızı.
//   'yalnız K'ye kadarki mahsuplar' (devirden önce yapılmış Ocak mahsubunu saymaz): (j) durdurur → kırmızı. 'önceki yıl azalışı da durdurur': (f) durdurur → kırmızı.
//   'ileti arttı / tutar yanlış': (a) '60,00 TL azaldı', (d) '100,00 TL azaldı' (iki ayın toplamı — ay ay ayrı yazan kod 40 / 60 yazar), (i) '0,01 TL azaldı' → kırmızı.
//   'eşik 1 TL / yuvarlama': (i) 0,01 TL → kırmızı. 'kilit adımı yok': (e) ilk adım kilit → kırmızı.
// 2.5.3 P2 — DEĞİŞEN BEKLENTİLER (S-KDVB-1 = A / B 251, KB2-1 = A, KB2-5 = A, S-O1K-1 = A — BM-253-P2-OKU): satırın ayı AZALIŞIN ayı ('bu aya'); KDV Mahsup Fişi listesi yeniden yapılacak
// Aralık'ı 'Mahsuptan Sonra Değişti' gösterir (B 241); adımsız devirsizde Ocak Aralık'ın azalışını DÜŞMEZ (Ocak 40, 191 −60); (d) iki ay ayrı satır; (f) önceki yılın artığı DURDURUR,
// 'Aralık 2026'yı mahsup edin'; (j) devirden önce yapılmış Ocak mahsubu azalışı karşılamaz — DURUR. Her değişiklik satırında '2.5.3 P2' notu.
import { kdvKaldir } from "./fixtures/kdv-azalt-255.mjs";
import "./fixtures/surec-saati-sabah.mjs";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { gunzipSync } from "node:zlib";
import { after, describe, it } from "node:test";
import { boot, must } from "./banka-210-ortak.mjs";
import { K } from "./fixtures/devir-d4b1-ortak.mjs";
import { devirliKur } from "./fixtures/devir-d4a-yeni-yil.mjs";
import { removeTestDir } from "./helpers.mjs";
import { iletiDenetimi } from "../server/lib/devir/iletiler.mjs";
import { ROOT, restart, takas } from "./fixtures/devir-d4b2-ortak.mjs";
import { yenileBaslat } from "./fixtures/d4c2-yenile-ortak.mjs";
import { bitir001, oturumOf } from "./fixtures/d4c3-ortak.mjs";

const OCAK = { time: "2027-01-05T10:00:00+03:00", fixed: true };
const SUBAT = { time: "2027-02-05T10:00:00+03:00", fixed: true };
const ENV = { HUKUK_LICENSE_URL: "http://127.0.0.1:9" };
const KOD = "kdv-mahsup-sonrasi-degisti";
const ONCEKI = "onceki-yil-kdv-mahsup-sonrasi";
const RESTART = "Yıl Sonu Devri'ne dönüp Ön Denetim adımında Yeniden Denetle'ye basın.";
const sides = [];
const roots = [];
after(async () => {
  for (const side of sides.reverse()) await side.server.close?.().catch?.(() => {});
  for (const root of roots) removeTestDir(root);
});

let seq = 0;
const inv = (api, kind, accountId, issueDate, price, name) =>
  must(`${kind} ${issueDate}`, api.post("/api/workspace/invoices", { kind, accountId, number: kind === "purchase" ? `A-${issueDate}-${(seq += 1)}` : undefined, issueDate, lines: [{ name, qty: 1, unitPrice: price, discountRate: 0, vatRate: 20 }], payment: { cash: [], cheques: [], endorse: [], rest: "open", dueDate: "2027-03-31" }, force: true }));
// S-255-3 / S-MMI-1 = A (2.5.5): mahsup edilmiş ayın belgesi silinmez, iptali kendi ayını değiştirmez → azalış Düzenle ile.
const cancel = (api, id) => must(`Düzenle (KDV'siz) ${id}`, kdvKaldir(api, id));
const offset = async (api, month) => (await must(`mahsup ${month}`, api.post("/api/workspace/tax/vat-offset", { month }))).offset;
const activeOffsets = async api => ((await must("mahsup listesi", api.get("/api/workspace/tax/vat-offset"))).offsets || []).filter(row => row.status === "active");

async function previewOf(api) {
  const started = await api.post("/api/admin/devir/preview", { company: "sirket-001", cutoff: K, option: "borc-alacak" });
  assert.equal(started.status, 200, `ön izleme başlamadı: ${JSON.stringify(started.data).slice(0, 400)}`);
  for (let i = 0; i < 2400; i += 1) {
    const job = (await api.get(`/api/admin/devir/preview/${started.data.id}`)).data;
    if (job.state !== "running") return { state: job.state, durdurur: job.result?.onDenetim?.durdurur || [], uyarir: job.result?.onDenetim?.uyarir || [] };
    await new Promise(resolve => setTimeout(resolve, 50));
  }
  throw new Error("ön izleme bitmedi");
}
const kdvKodlari = list => list.map(row => row.kod).filter(kod => /kdv/.test(kod)).sort();

/** Senaryo verisi (programın API'si). Dönüş: { side, m, t, ids }. */
async function kur(kip, { now = OCAK } = {}) {
  const side = await boot({ now, env: ENV });
  sides.push(side);
  const api = side.api;
  const m = await must("müşteri", api.post("/api/workspace/accounts", { name: "KDV Müşterisi", type: "customer" }));
  const t = await must("tedarikçi", api.post("/api/workspace/accounts", { name: "KDV Tedarikçisi", type: "supplier" }));
  const ids = {};
  if (kip === "onceki-yalniz" || kip === "onceki-K") {
    await inv(api, "sale", m.id, "2025-12-10", 100, "2025 Aralık");
    ids.eski = (await inv(api, "purchase", t.id, "2025-12-11", 50, "2025 Aralık alış")).id;
    await offset(api, "2025-12");
    if (kip === "onceki-yalniz") {
      await cancel(api, ids.eski);
      return { side, m, t, ids };
    }
  }
  await inv(api, "sale", m.id, "2026-11-10", 1000, "Kasım");
  if (["karsilanmis", "c2", "iki-ay"].includes(kip)) ids.kasimAlis = (await inv(api, "purchase", t.id, "2026-11-12", 200, "Kasım alış")).id;
  await offset(api, "2026-11");
  if (kip === "karsilanmis" || kip === "c2") await cancel(api, ids.kasimAlis);
  ids.satis = (await inv(api, "sale", m.id, "2026-12-10", 500, "Aralık")).id;
  ids.alis = (await inv(api, "purchase", t.id, "2026-12-11", 300, "Aralık alış")).id;
  if (kip === "kurus") ids.kurus = (await inv(api, "purchase", t.id, "2026-12-12", 0.05, "Kuruş alış")).id;
  if (kip === "c2") return { side, m, t, ids };
  await offset(api, "2026-12");
  if (kip === "hes-artis") await inv(api, "sale", m.id, "2026-12-28", 100, "Geç satış");
  if (kip === "hes-azalis") await cancel(api, ids.satis);
  if (kip === "ind-artis") await inv(api, "purchase", t.id, "2026-12-28", 100, "Geç alış");
  if (["ind-azalis", "kilitli", "ocak-once"].includes(kip)) await cancel(api, ids.alis);
  if (kip === "iki-ay") {
    await cancel(api, ids.kasimAlis);
    await cancel(api, ids.alis);
  }
  if (kip === "kurus") await cancel(api, ids.kurus);
  if (kip === "onceki-K") await cancel(api, ids.eski);
  if (kip === "kilitli") await must("Dönem Kilidi 31.12", api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true }));
  if (kip === "ocak-once") {
    await inv(api, "sale", m.id, "2027-01-03", 200, "Ocak");
    await offset(api, "2027-01");
  }
  return { side, m, t, ids };
}

/** İletinin adımlarını YAZILDIĞI GİBİ izler (kilit → sonraki mahsupları geri al → ayı Geri Al → yeniden mahsup). Her adımın metni önce iddia edilir. */
async function adimlariIzle(api, row) {
  // 2.5.3 P2: yeniden yapılacak mahsup iletinin yenidenMahsupAylari'ndan (satırın ayı azalışın ayıdır — önceki yılın azalışında Aralık 2026 yeniden yapılır).
  const ay = row.yenidenMahsupAylari?.at(-1) || row.ayrinti.at(-1).ay;
  let i = 0;
  if (row.ayrinti.some(item => item.kilitli)) {
    assert.match(row.neYapmali[i], /Dönem Kilidi'nde Son Kapalı Gün \(Dahil\) alanına (\d{2})\.(\d{2})\.(\d{4}) yazıp Kilitle'yi seçin/);
    const [, g, a, y] = row.neYapmali[i].match(/alanına (\d{2})\.(\d{2})\.(\d{4})/);
    await must("kilit geri", api.put("/api/admin/period-lock", { lockedUntil: `${y}-${a}-${g}`, force: true }));
    i += 1;
  }
  const later = [...new Set(row.ayrinti.flatMap(item => item.sonrakiMahsuplar || []))].filter(month => month > ay);
  if (later.length) {
    assert.match(row.neYapmali[i], /Sonraki ay.* mahsubu yapılmış .*geri alın/);
    for (const month of [...new Set(later)].sort().reverse()) {
      const target = (await activeOffsets(api)).find(item => item.month === month);
      await must(`${month} Geri Al`, api.post(`/api/workspace/tax/vat-offset/${target.id}/reverse`, {}));
    }
    i += 1;
  }
  assert.match(row.neYapmali[i], new RegExp(`satırında Geri Al'ı seçin`));
  const target = (await activeOffsets(api)).find(item => item.month === ay);
  await must(`${ay} Geri Al`, api.post(`/api/workspace/tax/vat-offset/${target.id}/reverse`, {}));
  i += 1;
  assert.match(row.neYapmali[i], /yeniden mahsup edin/);
  const again = await offset(api, ay);
  // 2.5.3 P2 (B 215 D-2): geri alınan sonraki aylar da sırayla yeniden mahsup edilir (adım metninde adıyla).
  for (const month of [...new Set(later)].sort()) await offset(api, month);
  i += 1;
  assert.equal(row.neYapmali[i], RESTART);
  return again;
}

/** Yeni yıl: Ocak satış 200 + 40 (yoksa) ve Ocak mahsubu (05.02.2027); Ocak mahsubu ve Şubat sonu mizanı. */
async function yeniYil(side, m, { ocakVar = false } = {}) {
  side.server.clock.set("2027-02-05T10:00:00+03:00");
  if (!ocakVar) {
    await inv(side.api, "sale", m.id, "2027-01-03", 200, "Ocak");
    await offset(side.api, "2027-01");
  }
  const ocak = (await activeOffsets(side.api)).find(row => row.month === "2027-01");
  const trial = (await must("mizan", side.api.get("/api/workspace/ledger?from=2027-01-01&to=2027-02-28"))).trial?.accounts || [];
  const bal = code => Math.round((Number(trial.find(row => String(row.code) === code)?.balance) || 0) * 100);
  return { ocakOdenecek: ocak.payableMinor, m191: bal("191"), m360: bal("360") };
}
async function devirsizEs(kip, { adimli = false, now = OCAK, ocakVar = false } = {}) {
  const { side, m } = await kur(kip, { now });
  if (adimli) {
    const row = (await previewOf(side.api)).durdurur.find(item => item.kod === KOD);
    assert.ok(row, "devirsiz eş: neden yok");
    await adimlariIzle(side.api, row);
  }
  await must("Dönem Kilidi 31.12", side.api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true }));
  return yeniYil(side, m, { ocakVar });
}
async function devirli(side, m, { now = OCAK, ocakVar = false } = {}) {
  const d = await devirliKur(side, { K, now });
  sides.push(d);
  roots.push(d.root);
  const kdv191 = d.store.all("SELECT period, minor FROM vat_openings WHERE devir_run <> '' AND account = '191' AND minor <> 0 ORDER BY period").map(row => [row.period, row.minor]);
  return { kdv191, ...(await yeniYil(d, m, { ocakVar })) };
}

describe("son-o1 — mahsuptan sonra AZALAN İndirilecek KDV devri durdurur (O-1; S-DKSON-1 = A)", () => {
  it("(a) Aralık alışı mahsuptan sonra iptal: DURDURUR ('60,00 TL azaldı'); adımlar izlenince Aralık 100, devir; yeni yılda 191 = 0, Ocak 40, 360 −340 — devirsiz eş aynı adımlarla aynı, adımsız Ocak 40 / 191 −60 (2.5.3 P2, KB2-1 = A)", async () => {
    const { side, m } = await kur("ind-azalis");
    const view = await previewOf(side.api);
    assert.deepEqual(kdvKodlari(view.durdurur), [KOD], `durdurur ${JSON.stringify(view.durdurur.map(row => row.kod))}`);
    const row = view.durdurur.find(item => item.kod === KOD);
    assert.equal(row.seviye, "durdurur");
    assert.equal(row.baslik, "Mahsuptan Sonra Değişen KDV Ayı Var");
    // 2.5.3 P2 (S-O1K-1 = A: ileti azalışın AYINI söyler): 'bu aya ya da önceki aylara' → 'bu aya'; Neden yıl sınırını söyler (KB2-1 = A).
    assert.equal(row.neOldu, "Aralık 2026 KDV mahsubundan sonra bu aya İndirilecek KDV'yi azaltan kayıt girildi ya da değişti (ör. alış faturası silindi ya da iptal edildi): İndirilecek KDV 60,00 TL iken 0,00 TL oldu (60,00 TL azaldı).");
    assert.match(row.neden, /^İndirilecek KDV'yi azaltan fark yalnız aynı yılın sonraki mahsubunda düşülür, yeni yılın mahsubuna geçmez\. Devredilen yılın ayları yeni yıl dosyasında kapalıdır; mahsuptan sonraki fark yeni yıla geçerse hiçbir mahsupla kapanamaz, bu yüzden devir duruyor\.$/);
    assert.deepEqual(row.neYapmali, ["Raporlar › Tüm Raporlar › KDV Özeti (Beyanname Hazırlığı) › KDV Mahsup Fişi Oluştur penceresinin mahsup listesinde Aralık 2026 satırında Geri Al'ı seçin.", "Aralık 2026'yı yeniden mahsup edin.", RESTART]);
    assert.deepEqual(row.ayrinti.map(item => [item.ay, item.eskiIndirilecekMinor, item.indirilecekMinor, item.azalis]), [["2026-12", 6000, 0, true]]);
    assert.deepEqual(iletiDenetimi(row), []);
    assert.doesNotMatch(JSON.stringify(row), /arttı/);
    // 2.5.3 P2 — B 241: KDV Mahsup Fişi listesi yeniden yapılacak Aralık'ı 'Mahsuptan Sonra Değişti' gösterir (önceki beklenti: görünmez — S4 düzeni).
    assert.equal((await activeOffsets(side.api)).find(item => item.month === "2026-12").stale, true);
    await assert.rejects(devirliKur(side, { K, now: OCAK }), /"code":"on-denetim"/, "durdurmalı");
    const again = await adimlariIzle(side.api, row);
    assert.equal(again.payableMinor, 10000, "Aralık yeniden mahsubu: ödenecek 100,00");
    assert.deepEqual(kdvKodlari((await previewOf(side.api)).durdurur), []);
    const d = await devirli(side, m);
    assert.deepEqual(d, { kdv191: [], ocakOdenecek: 4000, m191: 0, m360: -34000 });
    assert.deepEqual(await devirsizEs("ind-azalis", { adimli: true }), { ocakOdenecek: 4000, m191: 0, m360: -34000 }, "devirsiz eş, aynı adımlarla");
    // 2.5.3 P2 (KB2-1 = A): adımsız devirsizde Ocak Aralık'ın azalışını DÜŞMEZ — Ocak 40, 191 −60 açık, 360 −280 (önceki beklenti S4 yıl aşan taşımasıyla Ocak 100, 191 0, 360 −340).
    assert.deepEqual(await devirsizEs("ind-azalis"), { ocakOdenecek: 4000, m191: -6000, m360: -28000 }, "devirsiz eş, adımsız (KB2-1 = A: Ocak 40)");
  });

  it("(b) dört yön: Hesaplanan artışı / azalışı, İndirilecek artışı / azalışı — dördü de DURDURUR (tabanda azalış kolu durdurmuyordu)", async () => {
    const want = {
      "hes-artis": "Hesaplanan KDV 100,00 TL iken 120,00 TL oldu (20,00 TL arttı)",
      "hes-azalis": "Hesaplanan KDV 100,00 TL iken 0,00 TL oldu (100,00 TL azaldı)",
      "ind-artis": "İndirilecek KDV 60,00 TL iken 80,00 TL oldu (20,00 TL arttı)",
      "ind-azalis": "İndirilecek KDV 60,00 TL iken 0,00 TL oldu (60,00 TL azaldı)",
    };
    const got = {};
    for (const kip of Object.keys(want)) {
      const { side } = await kur(kip);
      const view = await previewOf(side.api);
      const row = view.durdurur.find(item => item.kod === KOD);
      got[kip] = row ? row.neOldu.replace(/^.*: /, "").replace(/\.$/, "") : null;
    }
    assert.deepEqual(got, want);
  });

  it("(c) karşılanmış azalış (Kasım alışı Kasım mahsubundan sonra, Aralık mahsubundan ÖNCE iptal): DURMAZ; devirli = devirsiz (Ocak 40, 191 0, 360 −280)", async () => {
    const { side, m } = await kur("karsilanmis");
    const view = await previewOf(side.api);
    assert.deepEqual(kdvKodlari(view.durdurur), []);
    assert.deepEqual(kdvKodlari(view.uyarir), []);
    // Kasım 160 (200 − 40) + Aralık 80 (100 − 60 + 40'ın düşülmesi yerine: İ = 60 − 40 = 20) + Ocak 40 = 280.
    const want = { ocakOdenecek: 4000, m191: 0, m360: -28000 };
    assert.deepEqual(await devirli(side, m), { kdv191: [["2026-11", -4000], ["2026-12", 4000]], ...want });
    assert.deepEqual(await devirsizEs("karsilanmis"), want);
  });

  it("(c2) azalıştan sonra mahsupsuz ay (Aralık) varken YALNIZ 'mahsup yapılmamış' durdurur; Aralık mahsup edilince devir geçer, devirli = devirsiz", async () => {
    const { side, m } = await kur("c2");
    const view = await previewOf(side.api);
    assert.deepEqual(kdvKodlari(view.durdurur), ["kdv-mahsup-yapilmamis"]);
    assert.match(view.durdurur.find(item => item.kod === "kdv-mahsup-yapilmamis").neOldu, /Aralık 2026 KDV mahsubu yapılmamış \(Hesaplanan KDV 100,00 TL, İndirilecek KDV 20,00 TL\)/);
    const dec = await offset(side.api, "2026-12");
    assert.equal(dec.payableMinor, 8000, "Aralık: 100 − (60 − 40) = 80");
    assert.deepEqual(kdvKodlari((await previewOf(side.api)).durdurur), []);
    const d = await devirli(side, m);
    assert.deepEqual(d, { kdv191: [["2026-11", -4000], ["2026-12", 4000]], ocakOdenecek: 4000, m191: 0, m360: -28000 });
  });

  it("(d) iki ayda azalış (Kasım ve Aralık alışları Aralık mahsubundan SONRA iptal): iki ay ayrı satır (Kasım 40, Aralık 60 — 2.5.3 P2); adımlar yürür; Aralık 140, yeni yılda 191 = 0, 360 −340 — devirsiz eş aynı", async () => {
    const { side, m } = await kur("iki-ay");
    const row = (await previewOf(side.api)).durdurur.find(item => item.kod === KOD);
    assert.ok(row, "durdurmalı");
    // 2.5.3 P2 (S-O1K-1 = A, BM-253-P2-OKU (2) — 'reddin ay listesi azalışın ayıdır'): iki ay ayrı satır (önceki beklenti tek satır Aralık '100,00 TL azaldı').
    // 2.5.3 P2c (DÜŞÜK-3, DEVİR NEDEN DURDU): Aralık dışı azalışın nedeni yazılır (önceki beklenti '; Aralık 2026 mahsubunda düşülür').
    assert.match(row.neOldu, /^Kasım 2026 KDV mahsubundan sonra bu aya İndirilecek KDV'yi azaltan kayıt .*: İndirilecek KDV 40,00 TL iken 0,00 TL oldu \(40,00 TL azaldı\); Aralık 2026 mahsubu bu kayıttan önce yapıldığı için düşülmedi, yeniden mahsupta düşülür; Aralık 2026 KDV mahsubundan sonra bu aya İndirilecek KDV'yi azaltan kayıt .*: İndirilecek KDV 60,00 TL iken 0,00 TL oldu \(60,00 TL azaldı\)\.$/);
    assert.deepEqual(row.ayrinti.map(item => item.ay), ["2026-11", "2026-12"]);
    assert.deepEqual(row.yenidenMahsupAylari, ["2026-12"]);
    const again = await adimlariIzle(side.api, row);
    assert.equal(again.payableMinor, 14000, "Aralık yeniden: 100 − (0 − 40) = 140");
    assert.deepEqual(kdvKodlari((await previewOf(side.api)).durdurur), []);
    // Kasım 160 + Aralık 140 + Ocak 40 = 340 (Kasım 200 + Aralık 100 + Ocak 40 — iptallerden sonraki gerçek KDV). KDV açılışı dönem boyutlu: Kasım −40 Aralık mahsubunda düşüldü (+40) — net 0.
    assert.deepEqual(await devirli(side, m), { kdv191: [["2026-11", -4000], ["2026-12", 4000]], ocakOdenecek: 4000, m191: 0, m360: -34000 });
    assert.deepEqual(await devirsizEs("iki-ay", { adimli: true }), { ocakOdenecek: 4000, m191: 0, m360: -34000 });
  });

  it("(e) kilitli Aralık (Dönem Kilidi 31.12): ilk adım kilidi 30.11.2026'ya almak; adımlar yürür, devir", async () => {
    const { side, m } = await kur("kilitli");
    const row = (await previewOf(side.api)).durdurur.find(item => item.kod === KOD);
    assert.ok(row, "durdurmalı");
    assert.equal(row.neYapmali[0], "Aralık 2026 Dönem Kilidi içinde; önce Yönetim › Sistem › Dönem Kilidi'nde Son Kapalı Gün (Dahil) alanına 30.11.2026 yazıp Kilitle'yi seçin (kilit geriye alınır).");
    assert.equal(row.neYapmali.length, 4);
    const again = await adimlariIzle(side.api, row);
    assert.equal(again.payableMinor, 10000);
    assert.deepEqual(kdvKodlari((await previewOf(side.api)).durdurur), []);
    assert.deepEqual(await devirli(side, m), { kdv191: [], ocakOdenecek: 4000, m191: 0, m360: -34000 });
  });

  // 2.5.3 P2 (S-O1K-1 = A + KB2-5 = A — önceki beklenti UYARIR idi): önceki yılın mahsuplu ayındaki düşülmemiş azalış DURDURUR; K'nin Aralık mahsubu yok → 'Aralık 2026'yı mahsup edin'
  // (Aralık'ta KDV hareketi olmasa da yapılabilir); Aralık 2026 mahsubu artığı ayrı satırla düşer (ödenecek 10) → devir yapılır.
  it("(f) önceki yılın ayının azalışı (2025 Aralık mahsubundan sonra 2025 alışı iptal; 2026'da KDV yok): DURDURUR ('10,00 TL azaldı'; 2.5.3 P2), 'Aralık 2026'yı mahsup edin' → devir yapılır", async () => {
    const { side } = await kur("onceki-yalniz");
    const view = await previewOf(side.api);
    assert.deepEqual(kdvKodlari(view.durdurur), [KOD]);
    assert.deepEqual(kdvKodlari(view.uyarir), []);
    const row = view.durdurur.find(item => item.kod === KOD);
    assert.match(row.neOldu, /^Aralık 2025 KDV mahsubundan sonra bu aya İndirilecek KDV'yi azaltan kayıt .*: İndirilecek KDV 10,00 TL iken 0,00 TL oldu \(10,00 TL azaldı\); Aralık 2026 mahsubu yapılmadığı için düşülmedi\.$/);
    assert.deepEqual(row.neYapmali, ["Aralık 2026'yı mahsup edin (Aralık 2026 ayında KDV hareketi olmasa da mahsup yapılabilir).", RESTART]);
    assert.deepEqual(iletiDenetimi(row), []);
    const dec = await offset(side.api, "2026-12");
    assert.deepEqual([dec.inMinor, dec.payableMinor], [-1000, 1000], "Aralık 2026 (hareketsiz): önceki yılın 10 TL'si ayrı satırla → ödenecek 10");
    assert.deepEqual(kdvKodlari((await previewOf(side.api)).durdurur), []);
    const d = await devirliKur(side, { K, now: OCAK });
    sides.push(d);
    roots.push(d.root);
    assert.ok(d.run, "devir yapılmalı");
  });

  it("(f2) BAŞ MİMAR KARARI GEREKİYOR noktası — önceki yılın ayı, devredilen yılın mahsuplarından SONRA azalırsa: azalış devredilen yılın son mahsubunda (Aralık 2026) düşülecek tutar sayılır → DURDURUR ('10,00 TL azaldı')", async () => {
    const { side, m } = await kur("onceki-K");
    const view = await previewOf(side.api);
    const row = view.durdurur.find(item => item.kod === KOD);
    assert.ok(row, `durdurur ${JSON.stringify(view.durdurur.map(item => item.kod))}`);
    // 2.5.3 P2 (S-O1K-1 = A): satır azalışın ayı (Aralık 2025), tutar 10; yeniden yapılacak Aralık 2026 (önceki beklenti: 'Aralık 2026 … 60,00 TL iken 50,00 TL').
    assert.match(row.neOldu, /^Aralık 2025 .*: İndirilecek KDV 10,00 TL iken 0,00 TL oldu \(10,00 TL azaldı\); Aralık 2026 mahsubu bu kayıttan önce yapıldığı için düşülmedi\.$/);
    assert.deepEqual(row.ayrinti.map(item => item.ay), ["2025-12"]);
    assert.deepEqual(row.yenidenMahsupAylari, ["2026-12"]);
    // Adımlar izlenince (elle): Aralık 2026 yeniden mahsup — İ 60 − 10 (2025 azalışı S4 ile) = 50 → ödenecek 100 − 50 = 50; devir; Ocak 40; Şubat sonu 191 = 0,
    // 360 = −(2025 Aralık 10 + Kasım 200 + Aralık 50 + Ocak 40) = −300 — devirsiz eş aynı adımlarla aynı (B seçeneği devirli 191 −10, 360 −290 bırakırdı).
    const again = await adimlariIzle(side.api, row);
    assert.equal(again.payableMinor, 5000);
    const sonuc = await devirli(side, m);
    // 2.5.3 P2 (KB2-5 = A): Aralık 2026 fişinin ayrı satırı dönem 2025-12 → açılışta dönem etiketli 191 artığı YOK (önceki: 2025-12 −10 / 2026-12 +10, net 0).
    assert.deepEqual(sonuc.kdv191, [], `191 açılışları: ${JSON.stringify(sonuc.kdv191)}`);
    assert.deepEqual([sonuc.ocakOdenecek, sonuc.m191, sonuc.m360], [4000, 0, -30000]);
    const es = await devirsizEs("onceki-K", { adimli: true });
    assert.deepEqual([es.ocakOdenecek, es.m191, es.m360], [4000, 0, -30000], "devirsiz eş aynı adımlarla aynı");
  });

  it("(i) eşik: 0,01 TL'lik azalış da DURDURUR ('60,01 TL iken 60,00 TL', '0,01 TL azaldı')", async () => {
    const { side } = await kur("kurus");
    const row = (await previewOf(side.api)).durdurur.find(item => item.kod === KOD);
    assert.ok(row, "durdurmalı");
    assert.match(row.neOldu, /İndirilecek KDV 60,01 TL iken 60,00 TL oldu \(0,01 TL azaldı\)\.$/);
  });

  // 2.5.3 P2 — B 251 (S-KDVB-1 = A, KB2-1 = A; önceki beklenti: DURMAZ, Ocak 100, devirli 191 @ 2026-12 −60): Ocak mahsubu Aralık'ın azalışını düşmez (Ocak 40) → devir DURUR;
  // adımlar (Ocak Geri Al → Aralık Geri Al → Aralık yeniden 100 → Ocak yeniden 40) → devirli = devirsiz (Ocak 40, 191 0, 360 −340).
  it("(j) devirden ÖNCE Ocak mahsubu yapılmış: Ocak 40 (azalışı düşmez); DURUR; dört adım → devirli = devirsiz (Ocak 40, 191 0, 360 −340)", async () => {
    const { side, m } = await kur("ocak-once", { now: SUBAT });
    assert.equal((await activeOffsets(side.api)).find(item => item.month === "2027-01").payableMinor, 4000);
    const row = (await previewOf(side.api)).durdurur.find(item => item.kod === KOD);
    assert.ok(row, "durdurmalı");
    assert.deepEqual(row.ayrinti.map(item => item.ay), ["2026-12"]);
    assert.match(row.neYapmali[0], /^Sonraki ayın mahsubu yapılmış \(Ocak 2027\)/);
    assert.equal(row.neYapmali[2], "Aralık 2026'yı ve Ocak 2027'yi en eskiden başlayarak sırayla yeniden mahsup edin.");
    const again = await adimlariIzle(side.api, row);
    assert.equal(again.payableMinor, 10000);
    assert.deepEqual(kdvKodlari((await previewOf(side.api)).durdurur), []);
    const want = { ocakOdenecek: 4000, m191: 0, m360: -34000 };
    assert.deepEqual(await devirli(side, m, { now: SUBAT, ocakVar: true }), { kdv191: [], ...want });
    assert.deepEqual(await devirsizEs("ocak-once", { adimli: true, now: SUBAT, ocakVar: true }), want);
  });
});

// (h) Devri Yenile: devir temiz veriyle yapılır (Aralık mahsubu yerinde, azalış yok); Yenile oturumunda Aralık alışı iptal edilir (mahsuptan SONRA) → Bitir'in ön denetimi aynı nedenle durur.
// Yalnız nedenin varlığı ve 'azaldı' metni iddia edilir; oturumun açık / kapalı kalması ve son adım İDDİA EDİLMEZ (son-mm1 aynı turda Yenile durma akışını değiştiriyor — görev metni madde 5).
// DERS 59: tabanda (azalış kolu yok) Bitir bu nedenle durmaz → nedenlerde KOD yok → kırmızı; 'arttı' yazan kod → metin kırmızı.
describe("son-o1 (h) — Devri Yenile: oturumda mahsuptan sonra azalan İndirilecek KDV Bitir'i durdurur", () => {
  it("(h) devir (temiz) → Yenile oturumunda Aralık alışı iptal → Bitir'in nedenlerinde 'kdv-mahsup-sonrasi-degisti' ve '60,00 TL azaldı'", async () => {
    const { side, ids } = await kur("temiz");
    const done = await takas(side.api, { company: ROOT });
    assert.equal(done.job.state, "done", JSON.stringify(done.job.nedenler || []).slice(0, 600));
    const after = await restart(side, { now: OCAK });
    sides.push(after);
    roots.push(after.server.root);
    const job = await yenileBaslat(after.api, ROOT);
    await must("oturumda Aralık alışı Düzenle (KDV'siz)", kdvKaldir(after.api, ids.alis, url => oturumOf(url, ROOT, job)));
    const bitti = await bitir001(after.api, job);
    const neden = (bitti.nedenler || []).find(row => row.kod === KOD);
    assert.ok(neden, `Bitir bu nedenle durmalı: ${JSON.stringify(bitti.nedenler || bitti).slice(0, 900)}`);
    assert.match(neden.neOldu, /Aralık 2026 KDV mahsubundan sonra .*İndirilecek KDV 60,00 TL iken 0,00 TL oldu \(60,00 TL azaldı\)/);
    assert.deepEqual(iletiDenetimi(neden), [], neden.metin);
  });
});

// (g) 2.5.1'den gelen veri (BM-K4A-2; test/fixtures/son-o1-v251/uret.mjs.txt — v2.5.1'in GERÇEK koduyla, API'den): Kasım ve Aralık mahsupları 2.5.1'de yapılmış, Aralık alışı 2.5.1'de
// mahsuptan SONRA silinmiş. 2.5.2 bu dosyayı açınca devir ön izlemesi aynı nedenle DURUR; adımlar izlenir, devir yapılır; yeni yıl (a) ile aynı sayılar (Aralık 100, 191 = 0, Ocak 40, 360 −340).
// DERS 59: tabanda durmaz (kırmızı); 2.5.1 verisinde mahsup satırının alanları (fişteki İndirilecek) farklı okunursa tutar '60,00 TL' çıkmaz → kırmızı.
const V251 = path.join(path.dirname(fileURLToPath(import.meta.url)), "fixtures", "son-o1-v251");
describe("son-o1 (g) — 2.5.1'in gerçek koduyla üretilmiş veri: mahsuptan sonra silinmiş Aralık alışı devri durdurur", () => {
  it("(g) 2.5.1 verisi → ön izleme DURUR ('60,00 TL azaldı'); adımlar izlenince Aralık 100, devir; yeni yılda 191 = 0, Ocak 40, 360 −340", async () => {
    const facts = JSON.parse(readFileSync(path.join(V251, "v251.json"), "utf8"));
    assert.equal(facts.kod, "v2.5.1");
    assert.deepEqual(facts.mahsuplar, { "2026-11": 20000, "2026-12": 4000 }, "ön koşul: 2.5.1'de Kasım 200, Aralık 40 ödenecek");
    const root = mkdtempSync(path.join(tmpdir(), "son-o1-v251-"));
    roots.push(root);
    const dataDir = path.join(root, "data");
    mkdirSync(dataDir, { recursive: true });
    writeFileSync(path.join(dataDir, "destekofis.sqlite"), gunzipSync(readFileSync(path.join(V251, "destekofis.sqlite.gz"))));
    const side = await boot({ dataDir, backupDir: path.join(root, "backups"), now: OCAK, env: ENV });
    sides.push(side);
    const view = await previewOf(side.api);
    assert.deepEqual(kdvKodlari(view.durdurur), [KOD], JSON.stringify(view.durdurur).slice(0, 900));
    const row = view.durdurur.find(item => item.kod === KOD);
    // 2.5.3 P2 (S-O1K-1 = A): 'bu aya' (önceki: 'bu aya ya da önceki aylara').
    assert.equal(row.neOldu, "Aralık 2026 KDV mahsubundan sonra bu aya İndirilecek KDV'yi azaltan kayıt girildi ya da değişti (ör. alış faturası silindi ya da iptal edildi): İndirilecek KDV 60,00 TL iken 0,00 TL oldu (60,00 TL azaldı).");
    assert.deepEqual(iletiDenetimi(row), [], row.metin);
    const again = await adimlariIzle(side.api, row);
    assert.equal(again.payableMinor, 10000, "Aralık yeniden: 100 ödenecek");
    assert.deepEqual(kdvKodlari((await previewOf(side.api)).durdurur), [], "adımlardan sonra KDV nedeni kalmaz");
    const sonuc = await devirli(side, { id: facts.kimlikler.M });
    assert.deepEqual(sonuc, { kdv191: [], ocakOdenecek: 4000, m191: 0, m360: -34000 });
  });
});
