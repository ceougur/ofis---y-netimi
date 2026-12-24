// 2.5.3 P2 — KDV devir ön denetimi: yıl sınırında taşıma YOK; mahsuptan sonra azalan İndirilecek KDV her durumda devri durdurur (karşılama terimi kalktı); önceki yılın düşülmemiş
// azalışını yalnız K'nin Aralık mahsubu AYRI satırla düşer. Kararlar (docs/devir/2.5.3-IS-LISTESI.md D): S-KDVB-1 = A (B 251; B 249 / 250 / 243 aynı kök), KB2-1 = A, KB2-5 = A, S-O1K-1 = A,
// S4 = A (yıl içi taşıma DEĞİŞMEZ), BM-253-P2-OKU (1)–(9); B 241 (liste ↔ ön denetim TEK hesap), B 215 D-2 (adımlar geri alınan her ayın yeniden mahsubunu söyler).
// Veri programın API'siyle; beklenen sayılar görev metninin KABUL TABLOSU'ndan ve kâhin girdisinden (p2-girdi.md §9 — s198 / s199 / s200 / s202e4; ELLE hesap, programdan TÜRETİLMEDİ).
//   Ortak veri: Kasım 2026 satış 1.000 + KDV 200, Kasım mahsubu (ödenecek 200); Aralık satış 500 + 100, alış A1 300 + 60, Aralık mahsubu (ödenecek 40); Ocak 2027 satış 200 + 40;
//   devir K = 31.12.2026, devir günü 05.02.2027, 'Borç ve Alacakları Aktar'. 'Dört adım' = Ocak Geri Al → Aralık Geri Al → Aralık yeniden → Ocak yeniden → Ön İzleme.
// DERS 59 — hangi yanlış kod bu testi geçerdi?
//   'karşılama terimi' (2.5.2: K sonrası mahsubun artı farkı azalışı karşılar): X = 80 d1 GEÇER → kırmızı; X = 20 '40,00 TL azaldı' yazar → kırmızı.
//   'yıl aşan taşıma' (Ocak mahsubu Aralık'ın azalışını düşer): Y verisinde Ocak 100 (40 değil) → kırmızı; adımsız devirsizde Ocak 100, 191 0 → kırmızı.
//   'önceki yıl artığını Aralık DIŞI mahsup düşer' (s202e4): Kasım 170 (160 değil) → kırmızı. 'önceki yıl artığı Aralık'ta TEK satır': açılışta 191 @ 2025-12 −10 / @ 2026-12 +10 → kırmızı;
//   Aralık fişinin ayrı satırı (B 191 10, dönem 2025-12) yok → kırmızı. 'reddin ay listesi = yeniden yapılacak ay': s200 ["2026-12"] (["2025-12"] değil) → kırmızı.
//   'liste ayrı formül' (B 241): listede Aralık 2026 'Mahsuptan Sonra Değişti' değil ya da ileti başka ay söyler → kırmızı. 'adımlar sonraki ayın yeniden mahsubunu söylemez' (B 215 D-2):
//   adımlar izlenince ikinci durdurma → kırmızı. 'yıl içinde düşülmüş azalış da durdurur' (BEKÇİ): K−1'in Nisan'ı Mart azalışını düşmüş veride durdurur → kırmızı.
//   AYIRT EDİLEMEYEN: aynı Aralık fişi hem önceki yılın hem kendi yılının azalışını düşmüşken biri sonradan değişirse hangi ayın artığı olduğu (göçsüz türetme — rapor 'BAŞ MİMAR KARARI').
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

const SUBAT = { time: "2027-02-05T10:00:00+03:00", fixed: true };
const ENV = { HUKUK_LICENSE_URL: "http://127.0.0.1:9" };
const KOD = "kdv-mahsup-sonrasi-degisti";
const RESTART = "Yıl Sonu Devri'ne dönüp Ön Denetim adımında Yeniden Denetle'ye basın.";
const sides = [];
const roots = [];
after(async () => {
  for (const side of sides.reverse()) await side.server.close?.().catch?.(() => {});
  for (const root of roots) removeTestDir(root);
});

let seq = 0;
const inv = (api, kind, accountId, issueDate, price, name, vatRate = 20) =>
  must(`${kind} ${issueDate}`, api.post("/api/workspace/invoices", { kind, accountId, number: kind === "purchase" ? `A-${issueDate}-${(seq += 1)}` : undefined, issueDate, lines: [{ name, qty: 1, unitPrice: price, discountRate: 0, vatRate }], payment: { cash: [], cheques: [], endorse: [], rest: "open", dueDate: "2027-03-31" }, force: true }));
// S-255-3 / S-MMI-1 = A (2.5.5): mahsup edilmiş ayın belgesi silinmez, iptali kendi ayını değiştirmez → azalış Düzenle ile.
const cancel = (api, id) => must(`Düzenle (KDV'siz) ${id}`, kdvKaldir(api, id));
const offset = async (api, month) => (await must(`mahsup ${month}`, api.post("/api/workspace/tax/vat-offset", { month }))).offset;
const activeOffsets = async api => ((await must("mahsup listesi", api.get("/api/workspace/tax/vat-offset"))).offsets || []).filter(row => row.status === "active");
const staleMonths = async api => (await activeOffsets(api)).filter(row => row.stale).map(row => row.month).sort();
const reverse = async (api, month) => {
  const target = (await activeOffsets(api)).find(item => item.month === month);
  assert.ok(target, `${month} etkin mahsubu yok`);
  await must(`${month} Geri Al`, api.post(`/api/workspace/tax/vat-offset/${target.id}/reverse`, {}));
};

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
const MONTHS = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
const monthsIn = text => [...String(text).matchAll(new RegExp(`(${MONTHS.join("|")}) (\\d{4})`, "g"))].map(m => `${m[2]}-${String(MONTHS.indexOf(m[1]) + 1).padStart(2, "0")}`);

/**
 * İletinin adımlarını YAZILDIĞI GİBİ izler (B 215 D-2): kilit → 'Sonraki ay(lar)ın mahsubu yapılmış (…)' aylarını en yeniden Geri Al → '… satır(lar)ında Geri Al' → '… sırayla (yeniden) mahsup
 * edin' (aylar metinden, sırasıyla) → Ön İzleme. Dönüş: yeniden yazılan mahsuplar (ay → fiş).
 */
async function adimlariIzle(api, row) {
  const written = {};
  for (const step of row.neYapmali) {
    if (step === RESTART) continue;
    const lock = step.match(/Dönem Kilidi'nde Son Kapalı Gün \(Dahil\) alanına (\d{2})\.(\d{2})\.(\d{4}) yazıp/);
    if (lock) {
      await must("kilit geri", api.put("/api/admin/period-lock", { lockedUntil: `${lock[3]}-${lock[2]}-${lock[1]}`, force: true }));
      continue;
    }
    if (/^Sonraki ay.* mahsubu yapılmış \(/.test(step)) {
      for (const month of monthsIn(step.replace(/;.*$/, "")).sort().reverse()) await reverse(api, month);
      continue;
    }
    if (/Geri Al'ı seçin/.test(step)) {
      for (const month of monthsIn(step.replace(/^.*mahsup listesinde /, "")).sort().reverse()) await reverse(api, month);
      continue;
    }
    if (/mahsup edin/.test(step)) {
      for (const month of monthsIn(step.replace(/\(.*$/, ""))) written[month] = await offset(api, month);
      continue;
    }
    assert.fail(`tanınmayan adım: ${step}`);
  }
  assert.equal(row.neYapmali.at(-1), RESTART);
  return written;
}
const mizan = async (api, from = "2027-01-01", to = "2027-02-28") => {
  const trial = (await must("mizan", api.get(`/api/workspace/ledger?from=${from}&to=${to}`))).trial?.accounts || [];
  const bal = code => Math.round((Number(trial.find(row => String(row.code) === code)?.balance) || 0) * 100);
  return { m191: bal("191"), m190: bal("190"), m360: bal("360") };
};
const vat191 = store => store.all("SELECT period, minor FROM vat_openings WHERE devir_run <> '' AND account = '191' AND minor <> 0 ORDER BY period").map(row => [row.period, row.minor]);

/** Ortak veri (Kasım, Aralık, A1; Aralık mahsubu). kip: X — Ocak mahsubu SONRA A1 iptal + 20.01 alış (KDV x); Y — A1 iptal SONRA Ocak mahsubu. */
async function kur(kip, x = 0) {
  const side = await boot({ now: SUBAT, env: ENV });
  sides.push(side);
  const api = side.api;
  const m = await must("müşteri", api.post("/api/workspace/accounts", { name: "KDV Müşterisi", type: "customer" }));
  const t = await must("tedarikçi", api.post("/api/workspace/accounts", { name: "KDV Tedarikçisi", type: "supplier" }));
  await inv(api, "sale", m.id, "2026-11-10", 1000, "Kasım");
  assert.equal((await offset(api, "2026-11")).payableMinor, 20000);
  await inv(api, "sale", m.id, "2026-12-10", 500, "Aralık");
  const a1 = (await inv(api, "purchase", t.id, "2026-12-11", 300, "Aralık alış A1")).id;
  assert.equal((await offset(api, "2026-12")).payableMinor, 4000);
  await inv(api, "sale", m.id, "2027-01-03", 200, "Ocak");
  let ocak = null;
  if (kip === "X") {
    ocak = await offset(api, "2027-01");
    await cancel(api, a1);
    await inv(api, "purchase", t.id, "2027-01-20", x * 5, "Ocak geç alış");
  } else {
    await cancel(api, a1);
    ocak = await offset(api, "2027-01");
  }
  return { side, api, m, t, ocak };
}
async function devirli(side) {
  const d = await devirliKur(side, { K, now: SUBAT });
  sides.push(d);
  roots.push(d.root);
  return d;
}
/** d1: tek KDV durdurma nedeni; ayrinti ayları, iletinin temizliği; liste ↔ ileti aynı (yeniden yapılacak) aylar (B 241). */
async function d1(api, { aylar, tutar, yeniden, liste = yeniden }) {
  const view = await previewOf(api);
  assert.deepEqual(kdvKodlari(view.durdurur), [KOD], `durdurur ${JSON.stringify(view.durdurur.map(row => row.kod))}`);
  const row = view.durdurur.find(item => item.kod === KOD);
  assert.deepEqual(row.ayrinti.map(item => item.ay), aylar, "reddin ay listesi = azalışın ayı");
  if (tutar) assert.match(row.neOldu, new RegExp(tutar.replace(/[()]/g, "\\$&")));
  assert.deepEqual(row.yenidenMahsupAylari, yeniden, "yeniden yapılacak (devredilen yılın) mahsuplar");
  const stale = await staleMonths(api);
  assert.deepEqual(stale.filter(month => month <= K.slice(0, 7)), row.yenidenMahsupAylari, "KDV Mahsup Fişi listesi aynı ayları 'Mahsuptan Sonra Değişti' gösterir (B 241 — tek hesap)");
  assert.deepEqual(stale, liste, "listenin bütün 'Mahsuptan Sonra Değişti' satırları");
  assert.deepEqual(iletiDenetimi(row), [], row.metin);
  assert.doesNotMatch(JSON.stringify(row), /arttı|undefined|NaN/);
  return row;
}
const d2 = async api => {
  const view = await previewOf(api);
  assert.deepEqual(kdvKodlari(view.durdurur), [], `adımlardan sonra KDV durdurma nedeni kalmaz (B 215 D-2): ${JSON.stringify(view.durdurur.map(row => row.neOldu))}`);
  assert.deepEqual(kdvKodlari(view.uyarir), [], "bilgi satırı yok");
};

describe("P2 — KABUL TABLOSU: yeni yılın mahsubu devredilen yılın azalışını karşılamaz, taşımaz", () => {
  it("X = 80 (s198a1): d1 RET ['2026-12'] '60,00 TL azaldı'; liste Aralık 2026 ve Ocak 2027 'Mahsuptan Sonra Değişti'; dört adım (Aralık 100, Ocak 0 / devreden 40) → d2 GEÇER; yeni yılda 360 −300, 190 +40, 191 0 — devirsiz eş aynı", async () => {
    const sonuc = {};
    for (const es of ["devirli", "devirsiz"]) {
      const { side, api, ocak } = await kur("X", 80);
      assert.equal(ocak.payableMinor, 4000, "Ocak ilk mahsubu 40");
      const row = await d1(api, { aylar: ["2026-12"], tutar: "İndirilecek KDV 60,00 TL iken 0,00 TL oldu (60,00 TL azaldı)", yeniden: ["2026-12"], liste: ["2026-12", "2027-01"] });
      assert.deepEqual(row.neYapmali, [
        "Sonraki ayın mahsubu yapılmış (Ocak 2027); Geri Al yalnız en son mahsupta açıktır, önce bu mahsubu geri alın.",
        "Raporlar › Tüm Raporlar › KDV Özeti (Beyanname Hazırlığı) › KDV Mahsup Fişi Oluştur penceresinin mahsup listesinde Aralık 2026 satırında Geri Al'ı seçin.",
        "Aralık 2026'yı ve Ocak 2027'yi en eskiden başlayarak sırayla yeniden mahsup edin.",
        RESTART,
      ]);
      const written = await adimlariIzle(api, row);
      assert.equal(written["2026-12"].payableMinor, 10000, "Aralık yeniden: 100");
      assert.deepEqual([written["2027-01"].outMinor, written["2027-01"].inMinor, written["2027-01"].payableMinor, written["2027-01"].carryOutMinor], [4000, 8000, 0, 4000], "Ocak yeniden: H 40, İ 80 → ödenecek 0, devreden 40");
      await d2(api);
      if (es === "devirli") {
        const d = await devirli(side);
        assert.deepEqual(vat191(d.store), [], "yeni yıl açılışında 191 artığı yok");
        sonuc[es] = await mizan(d.api);
      } else {
        await must("Dönem Kilidi 31.12", api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true }));
        sonuc[es] = await mizan(api);
      }
    }
    assert.deepEqual(sonuc.devirli, { m191: 0, m190: 4000, m360: -30000 });
    assert.deepEqual(sonuc.devirsiz, sonuc.devirli, "devirli = devirsiz");
  });

  it("X = 20 (s198a2): d1 RET ['2026-12'] '60,00 TL azaldı' (2.5.2: '40,00 TL azaldı' — B 243); dört adımdan sonra Ocak 20; 360 −320, 190 0, 191 0 — devirsiz eş aynı", async () => {
    const sonuc = {};
    for (const es of ["devirli", "devirsiz"]) {
      const { side, api } = await kur("X", 20);
      const row = await d1(api, { aylar: ["2026-12"], tutar: "İndirilecek KDV 60,00 TL iken 0,00 TL oldu (60,00 TL azaldı)", yeniden: ["2026-12"], liste: ["2026-12", "2027-01"] });
      assert.doesNotMatch(row.neOldu, /40,00 TL azaldı/);
      const written = await adimlariIzle(api, row);
      assert.deepEqual([written["2026-12"].payableMinor, written["2027-01"].payableMinor], [10000, 2000]);
      await d2(api);
      if (es === "devirli") sonuc[es] = await mizan((await devirli(side)).api);
      else {
        await must("Dönem Kilidi 31.12", api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true }));
        sonuc[es] = await mizan(api);
      }
    }
    assert.deepEqual(sonuc.devirli, { m191: 0, m190: 0, m360: -32000 });
    assert.deepEqual(sonuc.devirsiz, sonuc.devirli);
  });

  it("Y = 0 (s199b1) ve Y = 20: Ocak mahsubu Aralık'ın 60'ını DÜŞMEZ (ödenecek 40; 2.5.2'de 100); d1 RET ['2026-12'], d1 anında 191 −60 / 360 −280; dört adım (Aralık 100, Ocak 40) → d2; 360 −340, 191 0; Y = 20 → Ocak 20, 360 −320 — devirli = devirsiz", async () => {
    const sonuc = {};
    for (const es of ["devirli", "devirsiz"]) {
      const { side, api, t, ocak } = await kur("Y");
      assert.equal(ocak.payableMinor, 4000, "KB2-1 = A: Ocak 40");
      assert.equal(ocak.inMinor, 0, "Ocak İndirilecek 0 (Aralık azalışı katılmaz)");
      const once = await mizan(api, "2026-01-01", "2027-02-28");
      assert.deepEqual([once.m191, once.m360], [-6000, -28000], "d1 anında 191 −60, 360 −280");
      const row = await d1(api, { aylar: ["2026-12"], tutar: "İndirilecek KDV 60,00 TL iken 0,00 TL oldu (60,00 TL azaldı)", yeniden: ["2026-12"] });
      const written = await adimlariIzle(api, row);
      assert.deepEqual([written["2026-12"].payableMinor, written["2027-01"].payableMinor], [10000, 4000]);
      await d2(api);
      let target = api;
      if (es === "devirli") {
        const d = await devirli(side);
        assert.deepEqual(vat191(d.store), []);
        target = d.api;
      } else await must("Dönem Kilidi 31.12", api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true }));
      const y0 = await mizan(target);
      // Y = 20: devirden SONRA (devirsiz eşte aynı noktada) 20.01 alış 100 + 20, Ocak Geri Al + yeniden — Hesaplanan 40, İndirilecek 20 → ödenecek 20.
      const list = (await must("cari listesi", target.get("/api/workspace/accounts?limit=50"))).accounts || [];
      const supplier = list.find(a => a.name === "KDV Tedarikçisi")?.id || t.id;
      await inv(target, "purchase", supplier, "2027-01-20", 100, "Ocak geç alış");
      await reverse(target, "2027-01");
      const ocak20 = await offset(target, "2027-01");
      sonuc[es] = { y0, ocak20: [ocak20.outMinor, ocak20.inMinor, ocak20.payableMinor], y20: await mizan(target) };
    }
    assert.deepEqual(sonuc.devirli, { y0: { m191: 0, m190: 0, m360: -34000 }, ocak20: [4000, 2000, 2000], y20: { m191: 0, m190: 0, m360: -32000 } });
    assert.deepEqual(sonuc.devirsiz, sonuc.devirli, "devirli = devirsiz");
  });

  it("ADIMSIZ DEVİRSİZ (KB2-1 = A; Y verisi, adımlar YAPILMADAN): Ocak 40 kalır, 191 −60 açık; listede Aralık 2026 'Mahsuptan Sonra Değişti'", async () => {
    const { api } = await kur("Y");
    await must("Dönem Kilidi 31.12", api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true }));
    const ocak = (await activeOffsets(api)).find(row => row.month === "2027-01");
    assert.equal(ocak.payableMinor, 4000);
    assert.equal(ocak.stale, false, "Ocak'ın kendi kaydı değişmedi");
    assert.deepEqual(await staleMonths(api), ["2026-12"]);
    assert.deepEqual(await mizan(api), { m191: -6000, m190: 0, m360: -28000 });
  });
});

/** s200 / s202e4 verisi: 2025 (A0 gider 100 KDV 0; F0 100 + 20; A00 50 + 10; Aralık 2025 mahsubu 10) ve 2026 (F1 1.000 + 200; A1 200 + 40; Kasım mahsubu; F2 500 + 100; A2 300 + 60; Aralık mahsubu). */
async function kur200(kip) {
  const side = await boot({ now: SUBAT, env: ENV });
  sides.push(side);
  const api = side.api;
  const c = await must("müşteri", api.post("/api/workspace/accounts", { name: "KDV Müşterisi C1", type: "customer" }));
  const t = await must("tedarikçi", api.post("/api/workspace/accounts", { name: "KDV Tedarikçisi T1", type: "supplier" }));
  await inv(api, "purchase", t.id, "2025-12-01", 100, "A0 gider", 0);
  await inv(api, "sale", c.id, "2025-12-10", 100, "F0");
  const a00 = (await inv(api, "purchase", t.id, "2025-12-11", 50, "A00")).id;
  assert.equal((await offset(api, "2025-12")).payableMinor, 1000);
  if (kip === "s202e4") await cancel(api, a00);
  await inv(api, "sale", c.id, "2026-11-10", 1000, "F1");
  await inv(api, "purchase", t.id, "2026-11-12", 200, "A1");
  const kasim = await offset(api, "2026-11");
  await inv(api, "sale", c.id, "2026-12-05", 500, "F2");
  await inv(api, "purchase", t.id, "2026-12-06", 300, "A2");
  const aralik = await offset(api, "2026-12");
  if (kip === "s200") await cancel(api, a00);
  return { side, api, kasim, aralik };
}
const ayriSatir = fis => (fis.lines || []).filter(line => line.account === "191").map(line => [line.debitMinor, line.creditMinor, line.period || ""]);

describe("P2 — önceki yılın (K−1) artığı yalnız K'nin Aralık mahsubunda, ayrı satırla (KB2-5 = A, S-O1K-1 = A)", () => {
  it("s200: d1 RET ['2025-12'] '10,00 TL azaldı'; Aralık 2026 yeniden: H 100, İ 60 + AYRI satır (B 191 10, dönem 2025-12) → ödenecek 50; d2 GEÇER, bilgi yok; açılışta dönem etiketli 191 YOK, 360 −220 — devirsiz eş aynı", async () => {
    const sonuc = {};
    for (const es of ["devirli", "devirsiz"]) {
      const { side, api, kasim, aralik } = await kur200("s200");
      assert.deepEqual([kasim.payableMinor, aralik.payableMinor], [16000, 4000]);
      const row = await d1(api, { aylar: ["2025-12"], tutar: "Aralık 2025 KDV mahsubundan sonra bu aya İndirilecek KDV'yi azaltan kayıt girildi ya da değişti (ör. alış faturası silindi ya da iptal edildi): İndirilecek KDV 10,00 TL iken 0,00 TL oldu (10,00 TL azaldı); Aralık 2026 mahsubu bu kayıttan önce yapıldığı için düşülmedi", yeniden: ["2026-12"] });
      // 2.5.3 P2c (DÜŞÜK-3): göreli yıl adı yerine yıl sayısı (önceki beklenti 'Geçen yılın mahsubundan … yalnız bu yılın Aralık mahsubu …').
      assert.match(row.neden, /^2025 yılının mahsubundan sonra girilen azalışı yalnız Aralık 2026 mahsubu ayrı satırla düşer\. /);
      const written = await adimlariIzle(api, row);
      const dec = written["2026-12"];
      assert.deepEqual([dec.outMinor, dec.inMinor, dec.payableMinor], [10000, 5000, 5000], "Aralık 2026 yeniden: ödenecek 50");
      assert.deepEqual(ayriSatir(dec), [[0, 6000, ""], [1000, 0, "2025-12"]], "A 191 60 (Aralık 2026) + B 191 10 (dönem 2025-12)");
      assert.deepEqual(ayriSatir((await activeOffsets(api)).find(item => item.month === "2026-12")), [[0, 6000, ""], [1000, 0, "2025-12"]], "listedeki fiş de ayrı satırlı");
      await d2(api);
      if (es === "devirli") {
        const d = await devirli(side);
        assert.deepEqual(vat191(d.store), [], "dönem etiketli 191 artığı yok (2.5.2: 2025-12 −10 / 2026-12 +10)");
        sonuc[es] = await mizan(d.api, "2027-01-01", "2027-01-31");
      } else {
        await must("Dönem Kilidi 31.12", api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true }));
        sonuc[es] = await mizan(api, "2027-01-01", "2027-01-31");
      }
    }
    assert.deepEqual(sonuc.devirli, { m191: 0, m190: 0, m360: -22000 });
    assert.deepEqual(sonuc.devirsiz, sonuc.devirli);
  });

  it("s202e4: A00 iptali 2026 mahsuplarından ÖNCE — Kasım düşmez (160), Aralık ayrı satırla düşer (50); d1 GEÇER; açılış s200 ile aynı — devirsiz eş aynı", async () => {
    const sonuc = {};
    for (const es of ["devirli", "devirsiz"]) {
      const { side, api, kasim, aralik } = await kur200("s202e4");
      assert.equal(kasim.payableMinor, 16000, "Aralık DIŞI mahsup önceki yılın artığını düşmez");
      assert.deepEqual([aralik.inMinor, aralik.payableMinor], [5000, 5000]);
      assert.deepEqual(ayriSatir(aralik), [[0, 6000, ""], [1000, 0, "2025-12"]]);
      assert.deepEqual(await staleMonths(api), []);
      await d2(api);
      if (es === "devirli") {
        const d = await devirli(side);
        assert.deepEqual(vat191(d.store), []);
        sonuc[es] = await mizan(d.api, "2027-01-01", "2027-01-31");
      } else {
        await must("Dönem Kilidi 31.12", api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true }));
        sonuc[es] = await mizan(api, "2027-01-01", "2027-01-31");
      }
    }
    assert.deepEqual(sonuc.devirli, { m191: 0, m190: 0, m360: -22000 });
    assert.deepEqual(sonuc.devirsiz, sonuc.devirli);
  });

  it("BEKÇİ (BM-253-P2-OKU (7)): K−1'de YIL İÇİNDE düşülmüş azalış (Kasım 2025 alışı Kasım mahsubundan sonra iptal, Aralık 2025 mahsubu düştü) sonraki devri DURDURMAZ — devirli ve devirsiz", async () => {
    const sonuc = {};
    for (const es of ["devirli", "devirsiz"]) {
      const side = await boot({ now: SUBAT, env: ENV });
      sides.push(side);
      const api = side.api;
      const c = await must("müşteri", api.post("/api/workspace/accounts", { name: "Bekçi Müşterisi", type: "customer" }));
      const t = await must("tedarikçi", api.post("/api/workspace/accounts", { name: "Bekçi Tedarikçisi", type: "supplier" }));
      await inv(api, "sale", c.id, "2025-11-10", 100, "Kasım 2025");
      const alis = (await inv(api, "purchase", t.id, "2025-11-12", 50, "Kasım 2025 alış")).id;
      assert.equal((await offset(api, "2025-11")).payableMinor, 1000);
      await cancel(api, alis);
      await inv(api, "sale", c.id, "2025-12-10", 100, "Aralık 2025");
      assert.equal((await offset(api, "2025-12")).payableMinor, 3000, "Aralık 2025: 20 + Kasım azalışı 10 (S4 yıl içi)");
      await inv(api, "sale", c.id, "2026-11-10", 1000, "Kasım 2026");
      await offset(api, "2026-11");
      await inv(api, "sale", c.id, "2026-12-10", 500, "Aralık 2026");
      await offset(api, "2026-12");
      assert.deepEqual(await staleMonths(api), []);
      await d2(api);
      if (es === "devirli") {
        const d = await devirli(side);
        assert.ok(d.run, "devir yapıldı");
        sonuc[es] = await mizan(d.api, "2027-01-01", "2027-01-31");
      } else {
        await must("Dönem Kilidi 31.12", api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true }));
        sonuc[es] = await mizan(api, "2027-01-01", "2027-01-31");
      }
    }
    assert.deepEqual(sonuc.devirli, { m191: 0, m190: 0, m360: -34000 }, "360 = 10 + 30 + 200 + 100");
    assert.deepEqual(sonuc.devirsiz, sonuc.devirli);
  });
});

// ESKİ VERİ (a) (BM-253-P2-OKU (6) (a)): v2.5.2'nin GERÇEK koduyla üretilmiş devirden ÖNCEKİ dosya (test/fixtures/p2-v252/uret.mjs.txt — Y verisi; 2.5.2 Ocak mahsubu Aralık'ın 60'ını
// taşımış: Ocak ödenecek 100). 2.5.3 ön izlemesi DURUR (2.5.2'de geçiyordu — B 251); listede Aralık 2026 ve Ocak 2027 'Mahsuptan Sonra Değişti'; adımlar izlenince d2 geçer, yeni yıl Y = 0
// ile aynı (360 −340, 191 0). DERS 59: 2.5.2'nin karşılama terimi bu dosyada devri geçirir → kırmızı.
const V252 = path.join(path.dirname(fileURLToPath(import.meta.url)), "fixtures", "p2-v252");
describe("P2 — ESKİ VERİ (a): 2.5.2'nin taşıdığı Ocak mahsubu", () => {
  it("2.5.2 verisi → ön izleme DURUR ['2026-12']; adımlar izlenince Aralık 100, Ocak 40; devir; yeni yılda 360 −340, 191 0", async () => {
    const facts = JSON.parse(readFileSync(path.join(V252, "v252.json"), "utf8"));
    assert.equal(facts.kod, "v2.5.2");
    assert.deepEqual(facts.mahsuplar, { "2026-11": 20000, "2026-12": 4000, "2027-01": 10000 }, "ön koşul: 2.5.2 Ocak'a Aralık'ın 60'ını taşıdı");
    const root = mkdtempSync(path.join(tmpdir(), "p2-v252-"));
    roots.push(root);
    const dataDir = path.join(root, "data");
    mkdirSync(dataDir, { recursive: true });
    writeFileSync(path.join(dataDir, "destekofis.sqlite"), gunzipSync(readFileSync(path.join(V252, "oncesi.sqlite.gz"))));
    const side = await boot({ dataDir, backupDir: path.join(root, "backups"), now: SUBAT, env: ENV });
    sides.push(side);
    const row = await d1(side.api, { aylar: ["2026-12"], tutar: "İndirilecek KDV 60,00 TL iken 0,00 TL oldu (60,00 TL azaldı)", yeniden: ["2026-12"], liste: ["2026-12", "2027-01"] });
    const written = await adimlariIzle(side.api, row);
    assert.deepEqual([written["2026-12"].payableMinor, written["2027-01"].payableMinor], [10000, 4000]);
    await d2(side.api);
    const d = await devirli(side);
    assert.deepEqual(vat191(d.store), []);
    assert.deepEqual(await mizan(d.api), { m191: 0, m190: 0, m360: -34000 });
  });
});

// Saf işlev — B 242, B 245, B 244 (ön denetimin olgu ve ileti katmanı; sunucusuz).
describe("P2 — saf: B 242 (tek satırda iki değişim), B 245 (sonraki ayın artışı karşılamaz), B 244 (Devri Yenile adımları)", () => {
  const ay = rows => new Map(Object.entries(rows));
  const ACTIVE = [{ month: "2026-11", outMinor: 20000, inMinor: 0 }, { month: "2026-12", outMinor: 10000, inMinor: 6000 }];
  it("B 242: aynı ayda Hesaplanan değişimi + düşülmemiş İndirilecek azalışı → TEK satır, iletide ikisi de", async () => {
    const pf = await import("../server/lib/devir/preflight.mjs");
    const rows = pf.kdvMahsupSonrasiAylar({ months: ay({ "2026-11": { out: 20000, input: 0 }, "2026-12": { out: 12000, input: 0 } }), active: ACTIVE, K });
    assert.deepEqual(rows.map(r => [r.ay, r.eskiHesaplananMinor, r.hesaplananMinor, r.eskiIndirilecekMinor, r.indirilecekMinor, r.azalis, r.tutarMinor]), [["2026-12", 10000, 12000, 6000, 0, true, 6000]]);
    const ileti = pf.kdvMahsupSonrasiIletisi(rows);
    assert.match(ileti.neOldu, /^Aralık 2026 KDV mahsubundan sonra bu aya İndirilecek KDV'yi azaltan kayıt girildi ya da değişti \(ör\. alış faturası silindi ya da iptal edildi\): Hesaplanan KDV 100,00 TL iken 120,00 TL oldu \(20,00 TL arttı\), İndirilecek KDV 60,00 TL iken 0,00 TL oldu \(60,00 TL azaldı\)\.$/);
    assert.equal(ileti.ayrinti.length, 1);
    assert.deepEqual(iletiDenetimi(ileti), []);
  });
  it("B 245: Aralık azalışı (60) Aralık ve Ocak mahsuplarından SONRA; Ocak'ın KENDİ mahsubundan sonraki artışı (20 ya da 80) azalışı KARŞILAMAZ — satır Aralık, tutar 60", async () => {
    const pf = await import("../server/lib/devir/preflight.mjs");
    for (const ocak of [2000, 6000, 8000]) {
      const rows = pf.kdvMahsupSonrasiAylar({ months: ay({ "2026-11": { out: 20000, input: 0 }, "2026-12": { out: 10000, input: 0 }, "2027-01": { out: 4000, input: ocak } }), active: [...ACTIVE, { month: "2027-01", outMinor: 4000, inMinor: 0 }], K });
      assert.deepEqual(rows.map(r => [r.ay, r.indirilecekMinor, r.azalis, r.tutarMinor, r.yenidenMahsup, r.sonrakiMahsuplar]), [["2026-12", 0, true, 6000, ["2026-12"], ["2027-01"]]], `Ocak artışı ${ocak}`);
      assert.match(pf.kdvMahsupSonrasiIletisi(rows).neOldu, /İndirilecek KDV 60,00 TL iken 0,00 TL oldu \(60,00 TL azaldı\)/);
    }
  });
  // Ders 59: K+1'in KENDİ artışı (Ocak fişinden sonra gelen alış) K'nin düşülmemiş azalışını yürüyüşün içinde de 'karşılamaz' — azalış K+1 Aralık'ına kadar önceki yıl artığı
  // olarak bekler (KB2-5 = A); yürüyüşte her artı farkı her yılın azalışına sayan kod (karşılama terimi) Aralık 2027'de önceki yıl satırını yok eder → kırmızı.
  it("B 245 (ortak yürüyüş): Ocak 2027'nin kendi artışı (80) Aralık 2026'nın azalışını (60) düşmez — Aralık 2027'nin ayrı satırı olarak bekler; Şubat'a tek satır taşıma yok", async () => {
    const { vatCarryWalk } = await import("../server/lib/vat-carry.mjs");
    const input = { "2026-12": 0, "2027-01": 8000 };
    const walk = vatCarryWalk(month => input[month] || 0, [{ month: "2026-12", inMinor: 6000 }, { month: "2027-01", inMinor: 0 }]);
    assert.deepEqual(walk.at("2027-12").prev, [{ period: "2026-12", minor: -6000 }]);
    assert.equal(walk.at("2027-02").carriedMinor, 0);
    assert.deepEqual(walk.leftover(2026, { until: "2026-12-31" }).own, [{ month: "2026-12", minor: -6000 }]);
  });
  it("B 244: Devri Yenile'de 'ne yapmalı' oturumun diliyle — '… sonra devri yeniden başlatın' ve '… Ön İzleme'yi yeniden başlatın' → '… Bitir'e yeniden basın'; başka biçimler AYNEN", async () => {
    const pf = await import("../server/lib/devir/preflight.mjs");
    const want = {
      "Yıl Sonu Devri'ne dönüp Ön Denetim adımında Yeniden Denetle'ye basın": "Düzeltme oturumunda Bitir'e yeniden basın",
      "Yıl Sonu Devri'ne dönüp Ön İzleme'yi yeniden başlatın": "Düzeltme oturumunda Bitir'e yeniden basın",
      "Devirden önce Raporlar › Tüm Raporlar › KDV Özeti (Beyanname Hazırlığı) › KDV Mahsup Fişi Oluştur ile Kasım 2026'yı mahsup edin, sonra devri yeniden başlatın": "Düzeltme oturumunda Raporlar › Tüm Raporlar › KDV Özeti (Beyanname Hazırlığı) › KDV Mahsup Fişi Oluştur ile Kasım 2026'yı mahsup edin, sonra Bitir'e yeniden basın",
      "Ya da Raporlar › Tüm Raporlar › KDV Özeti (Beyanname Hazırlığı) › KDV Mahsup Fişi Oluştur penceresindeki Sırayla Mahsup Et düğmesiyle 2026 yılının mahsubu yapılmamış aylarını ilk aydan başlayarak tek seferde mahsup edin, sonra devri yeniden başlatın": "Ya da düzeltme oturumunda Raporlar › Tüm Raporlar › KDV Özeti (Beyanname Hazırlığı) › KDV Mahsup Fişi Oluştur penceresindeki Sırayla Mahsup Et düğmesiyle 2026 yılının mahsubu yapılmamış aylarını ilk aydan başlayarak tek seferde mahsup edin, sonra Bitir'e yeniden basın",
      "Dondurma bitince Ön İzleme'yi yeniden başlatın": "Dondurma bitince düzeltme oturumunda Bitir'e yeniden basın",
      "Düzeltmeden sonra Ön İzleme'yi yeniden başlatın.": "Düzeltmeden sonra düzeltme oturumunda Bitir'e yeniden basın",
      "Ön İzleme'yi yeniden başlatın ve devri yeniden onaylayın": "Ön İzleme'yi yeniden başlatın ve devri yeniden onaylayın",
      "Faturalar'da belgeyi açın": "Faturalar'da belgeyi açın",
    };
    for (const [step, expected] of Object.entries(want)) assert.equal(pf.yenileAdimi(step), expected, step);
  });
});
