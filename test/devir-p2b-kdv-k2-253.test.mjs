// 2.5.3 P2b — KDV devir: iki yıl ve daha önceki yılların (K−2 ve öncesi) mahsuplu ayında düşülmemiş İndirilecek KDV azalışı; 2.5.2 ile devredilmiş yeni yıl dosyası.
// Kararlar (docs/devir/2.5.3-IS-LISTESI.md D): KB2-2 = A (K−2 ve öncesinin düşülmemiş azalışı K−1 gibi devri durdurur), S-K2DUS-1 = A (onu K'nin Aralık mahsubu AYRI satırla düşer,
// kilitli ara yıla dokunulmaz), KB2-5 = A ('Aralık mahsubunu yapın'), S-O1K-1 = A (ileti azalışın ayı ve tutarı) — BM-253-SORU-1 / -8; S-P2-ESKI-B = A (2.5.2 ile devredilmiş dosyada
// açılıştaki dönem etiketli 191 artığı yılın ilk mahsubunun taşıması — BM-253-SORU-6). Beklenen sayılar görev metninin KABUL TABLOSU'ndan (ana oturumun elle hesabı) ve kâhin
// girdisinden (p2b-girdi.md §7 s206 — kâhin kodu görmeden yazdı); programdan TÜRETİLMEDİ.
//   s206 verisi: 2024 — 01.12 alış A0 (gider) 100 (KDV 0); 10.12 satış F0 100 + 20; 11.12 alış A00 50 + 10; Aralık 2024 mahsubu (ödenecek 10). 2026 — 10.11 satış F1 1.000 + 200;
//   12.11 alış A1 200 + 40; Kasım mahsubu (160); 05.12 satış F2 500 + 100; 06.12 alış A2 300 + 60; Aralık mahsubu (40). SONRA A00 iptal. d1: K 31.12.2026, devir günü 05.02.2027.
// DERS 59 — hangi yanlış kod bu testi geçerdi?
//   'reddin ay listesi = yeniden yapılacak ay' (P2 tabanı): s206 ["2026-12"] (["2024-12"] değil) → kırmızı. 'ileti genel cümle' (P2 tabanı: 'ya da önceki aylara', 60 → 50): neOldu
//   eşitliği → kırmızı. 'K−2 artığı Aralık'ta TEK satır / etiketsiz': Aralık 2026 fişinin 191 satırları [[0, 6000, ''], [1000, 0, '2024-12']] (tek satır [[0, 5000, '']]) → kırmızı; yeni
//   yıl açılışında 191 @ 2024-12 / @ 2026-12 artığı → kırmızı. 'Aralık DIŞI mahsup K−2 artığını düşer' (P2 tabanı): s206e'de Kasım 150 (160 değil) → kırmızı. 'K−2 artığını K−1'in
//   (kilitli) Aralık'ı düşer': ikili veride yeniden yapılacak ay ['2025-12'] ya da kilit adımı / 2025 fişinin değişmesi → kırmızı. 'K−1 + K−2 tek satır': ikili veride Aralık 2026'nın
//   iki ayrı satırı (10 ve 5) → kırmızı. '2.5.2 dosyasında açılış artığı taşıma sayılmaz' (P2 tabanı): Ocak 2027 'Mahsuptan Sonra Değişti' ve yeniden mahsupta Ocak 40 (100 değil) → kırmızı.
//   AYIRT EDİLEMEYEN: devirli ve devirsiz mizan aynı sayıyı verir (KABUL TABLOSU'nun 'devirli = devirsiz' şartı — iki eş ayrı koşulur).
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
/** İletinin adımlarını YAZILDIĞI GİBİ izler (P2 testindeki izleyiciyle aynı): kilit → sonraki ayların Geri Al'ı → satırların Geri Al'ı → '… mahsup edin' → Ön İzleme. */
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
const mizan = async (api, from = "2027-01-01", to = "2027-01-31") => {
  const trial = (await must("mizan", api.get(`/api/workspace/ledger?from=${from}&to=${to}`))).trial?.accounts || [];
  const bal = code => Math.round((Number(trial.find(row => String(row.code) === code)?.balance) || 0) * 100);
  return { m191: bal("191"), m190: bal("190"), m360: bal("360") };
};
const vat191 = store => store.all("SELECT period, minor FROM vat_openings WHERE devir_run <> '' AND account = '191' AND minor <> 0 ORDER BY period").map(row => [row.period, row.minor]);
const ayriSatir = fis => (fis.lines || []).filter(line => line.account === "191").map(line => [line.debitMinor, line.creditMinor, line.period || ""]);
const fisler = async api => (await activeOffsets(api)).map(row => [row.month, row.outMinor, row.inMinor, row.payableMinor]);

/**
 * s206 verisi. kip: 's206' — A00 iptali Aralık 2026 mahsubundan SONRA; 's206e' — A00 iptali Kasım 2026 mahsubundan ÖNCE; 'ikili' — s206 + 2025 (10.12.2025 satış 100 + 20, 11.12.2025
 * alış B00 25 + 5, Aralık 2025 mahsubu ödenecek 15) ve Aralık 2026 mahsubundan SONRA A00 VE B00 iptal. kilit: iptallerden SONRA Dönem Kilidi (ör. '2025-12-31').
 */
async function kur206(kip, { kilit = "" } = {}) {
  const side = await boot({ now: SUBAT, env: ENV });
  sides.push(side);
  const api = side.api;
  const c = await must("müşteri", api.post("/api/workspace/accounts", { name: "KDV Müşterisi C1", type: "customer" }));
  const t = await must("tedarikçi", api.post("/api/workspace/accounts", { name: "KDV Tedarikçisi T1", type: "supplier" }));
  await inv(api, "purchase", t.id, "2024-12-01", 100, "A0 gider", 0);
  await inv(api, "sale", c.id, "2024-12-10", 100, "F0");
  const a00 = (await inv(api, "purchase", t.id, "2024-12-11", 50, "A00")).id;
  assert.equal((await offset(api, "2024-12")).payableMinor, 1000, "Aralık 2024: 20 − 10");
  let b00 = null;
  if (kip === "ikili") {
    await inv(api, "sale", c.id, "2025-12-10", 100, "F00");
    b00 = (await inv(api, "purchase", t.id, "2025-12-11", 25, "B00")).id;
    assert.equal((await offset(api, "2025-12")).payableMinor, 1500, "Aralık 2025: 20 − 5");
  }
  if (kip === "s206e") await cancel(api, a00);
  await inv(api, "sale", c.id, "2026-11-10", 1000, "F1");
  await inv(api, "purchase", t.id, "2026-11-12", 200, "A1");
  const kasim = await offset(api, "2026-11");
  await inv(api, "sale", c.id, "2026-12-05", 500, "F2");
  await inv(api, "purchase", t.id, "2026-12-06", 300, "A2");
  const aralik = await offset(api, "2026-12");
  if (kip !== "s206e") await cancel(api, a00);
  if (b00) await cancel(api, b00);
  if (kilit) await must(`Dönem Kilidi ${kilit}`, api.put("/api/admin/period-lock", { lockedUntil: kilit, force: true }));
  return { side, api, kasim, aralik };
}
/** d1: tek KDV durdurma nedeni; ay listesi; liste ↔ ileti aynı yeniden yapılacak aylar (B 241); iletinin temizliği. */
async function d1(api, { aylar, yeniden, liste = yeniden }) {
  const view = await previewOf(api);
  assert.deepEqual(kdvKodlari(view.durdurur), [KOD], `durdurur ${JSON.stringify(view.durdurur.map(row => row.kod))}`);
  const row = view.durdurur.find(item => item.kod === KOD);
  assert.deepEqual(row.ayrinti.map(item => item.ay), aylar, "reddin ay listesi = azalışın ayı");
  assert.deepEqual(row.yenidenMahsupAylari, yeniden, "yeniden yapılacak (devredilen yılın) mahsuplar");
  assert.deepEqual(await staleMonths(api), liste, "KDV Mahsup Fişi listesinin 'Mahsuptan Sonra Değişti' satırları (B 241 — tek hesap)");
  assert.deepEqual(iletiDenetimi(row), [], row.metin);
  assert.doesNotMatch(JSON.stringify(row), /arttı|undefined|NaN|ya da önceki aylara/);
  return row;
}
const d2 = async api => {
  const view = await previewOf(api);
  assert.deepEqual(kdvKodlari(view.durdurur), [], `adımlardan sonra KDV durdurma nedeni kalmaz: ${JSON.stringify(view.durdurur.map(row => row.neOldu))}`);
  assert.deepEqual(kdvKodlari(view.uyarir), [], "bilgi satırı yok");
};
async function son(side, api, es) {
  if (es === "devirli") {
    const d = await devirliKur(side, { K, now: SUBAT });
    sides.push(d);
    roots.push(d.root);
    assert.deepEqual(vat191(d.store), [], "yeni yıl açılışında dönem etiketli 191 artığı yok");
    return mizan(d.api);
  }
  await must("Dönem Kilidi 31.12.2026", api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true }));
  return mizan(api);
}
const S206_NEOLDU = "Aralık 2024 KDV mahsubundan sonra bu aya İndirilecek KDV'yi azaltan kayıt girildi ya da değişti (ör. alış faturası silindi ya da iptal edildi): İndirilecek KDV 10,00 TL iken 0,00 TL oldu (10,00 TL azaldı); Aralık 2026 mahsubu bu kayıttan önce yapıldığı için düşülmedi";
const S206_ADIMLAR = [
  "Raporlar › Tüm Raporlar › KDV Özeti (Beyanname Hazırlığı) › KDV Mahsup Fişi Oluştur penceresinin mahsup listesinde Aralık 2026 satırında Geri Al'ı seçin.",
  "Aralık 2026'yı yeniden mahsup edin.",
  RESTART,
];
const IKI_YIL_NEDEN = "Önceki yılların mahsubundan sonra girilen azalışı yalnız devredilen yılın Aralık mahsubu ayrı satırla düşer; aradaki yılların mahsuplarına dokunulmaz";

describe("P2b — K−2 azalışı (KB2-2 = A, S-K2DUS-1 = A): KABUL TABLOSU", () => {
  it("s206: d1 RET ['2024-12'] 'Aralık 2024 … 10,00 TL azaldı'; adımlar Aralık 2026 Geri Al → yeniden mahsup; Aralık 2026: H 100, İ 60 − ayrı satır 10 (B 191, dönem 2024-12) → ödenecek 50; d2 GEÇER; açılışta dönem etiketli 191 YOK; 360 −220 — devirli = devirsiz", async () => {
    const sonuc = {};
    for (const es of ["devirli", "devirsiz"]) {
      const { side, api, kasim, aralik } = await kur206("s206");
      assert.deepEqual([kasim.payableMinor, aralik.payableMinor], [16000, 4000]);
      const row = await d1(api, { aylar: ["2024-12"], yeniden: ["2026-12"] });
      assert.equal(row.neOldu, `${S206_NEOLDU}.`);
      assert.match(row.neden, new RegExp(IKI_YIL_NEDEN));
      assert.deepEqual(row.neYapmali, S206_ADIMLAR);
      const written = await adimlariIzle(api, row);
      const dec = written["2026-12"];
      assert.deepEqual([dec.outMinor, dec.inMinor, dec.payableMinor], [10000, 5000, 5000], "Aralık 2026 yeniden: ödenecek 50");
      assert.deepEqual(ayriSatir(dec), [[0, 6000, ""], [1000, 0, "2024-12"]], "A 191 60 (Aralık 2026) + B 191 10 (dönem 2024-12)");
      assert.ok(dec.lines.some(line => line.name === "İndirilecek KDV (Aralık 2024)"), JSON.stringify(dec.lines));
      assert.ok(dec.warnings.some(text => /^Önceki yılların KDV mahsubundan sonra girilen, indirilecek KDV'yi azaltan kayıtlar \(Aralık 2024 10,00 TL\) bu Aralık mahsubunda ayrı satırla düşüldü\.$/.test(text)), JSON.stringify(dec.warnings));
      assert.deepEqual(await fisler(api), [["2024-12", 2000, 1000, 1000], ["2026-11", 20000, 4000, 16000], ["2026-12", 10000, 5000, 5000]], "2024 fişi DEĞİŞMEDİ");
      await d2(api);
      sonuc[es] = await son(side, api, es);
    }
    assert.deepEqual(sonuc.devirli, { m191: 0, m190: 0, m360: -22000 }, "360 = 160 + 50 + 10 (Aralık 2024'ün ödenmemiş 10'u)");
    assert.deepEqual(sonuc.devirsiz, sonuc.devirli, "devirli = devirsiz");
  });

  it("s206 + kilit 31.12.2025 (A00 iptalinden SONRA): adımlar aynı (kilit adımı YOK), 2024 kaydı / mahsubu değişmez, kilit AÇILMAZ; sayılar aynı", async () => {
    const { side, api } = await kur206("s206", { kilit: "2025-12-31" });
    const row = await d1(api, { aylar: ["2024-12"], yeniden: ["2026-12"] });
    assert.deepEqual(row.neYapmali, S206_ADIMLAR, "kilit adımı yok");
    assert.equal(row.ayrinti[0].kilitli, false, "yeniden yapılacak mahsup (Aralık 2026) kilit dışında");
    const written = await adimlariIzle(api, row);
    assert.deepEqual([written["2026-12"].inMinor, written["2026-12"].payableMinor], [5000, 5000]);
    assert.equal(side.server.app.store.get("SELECT value FROM settings WHERE key = 'ledger.lockedUntil'")?.value, "2025-12-31", "kilit açılmadı");
    assert.deepEqual(await fisler(api), [["2024-12", 2000, 1000, 1000], ["2026-11", 20000, 4000, 16000], ["2026-12", 10000, 5000, 5000]]);
    await d2(api);
    assert.deepEqual(await son(side, api, "devirli"), { m191: 0, m190: 0, m360: -22000 });
  });

  it("ikili (K−2 + K−1 artığı, iptallerden sonra kilit 31.12.2025): d1 ['2024-12', '2025-12']; yeniden yalnız Aralık 2026 (kilitli Aralık 2025'e dokunulmaz); Aralık 2026 İKİ ayrı satır (10 ve 5) → ödenecek 55; 360 −240 — devirli = devirsiz", async () => {
    const sonuc = {};
    for (const es of ["devirli", "devirsiz"]) {
      const { side, api } = await kur206("ikili", { kilit: "2025-12-31" });
      const row = await d1(api, { aylar: ["2024-12", "2025-12"], yeniden: ["2026-12"] });
      assert.match(row.neOldu, /^Aralık 2024 KDV mahsubundan sonra bu aya İndirilecek KDV'yi azaltan kayıt girildi ya da değişti \(ör\. alış faturası silindi ya da iptal edildi\): İndirilecek KDV 10,00 TL iken 0,00 TL oldu \(10,00 TL azaldı\); Aralık 2026 mahsubu bu kayıttan önce yapıldığı için düşülmedi; Aralık 2025 KDV mahsubundan sonra bu aya İndirilecek KDV'yi azaltan kayıt girildi ya da değişti \(ör\. alış faturası silindi ya da iptal edildi\): İndirilecek KDV 5,00 TL iken 0,00 TL oldu \(5,00 TL azaldı\); Aralık 2026 mahsubu bu kayıttan önce yapıldığı için düşülmedi\.$/);
      assert.deepEqual(row.neYapmali, S206_ADIMLAR, "kilit adımı yok, yalnız Aralık 2026");
      const written = await adimlariIzle(api, row);
      const dec = written["2026-12"];
      assert.deepEqual([dec.outMinor, dec.inMinor, dec.payableMinor], [10000, 4500, 5500], "Aralık 2026 yeniden: ödenecek 55");
      assert.deepEqual(ayriSatir(dec), [[0, 6000, ""], [1000, 0, "2024-12"], [500, 0, "2025-12"]], "iki ayrı satır, her biri kendi dönemiyle");
      assert.equal(side.server.app.store.get("SELECT value FROM settings WHERE key = 'ledger.lockedUntil'")?.value, "2025-12-31", "kilit açılmadı");
      assert.deepEqual(await fisler(api), [["2024-12", 2000, 1000, 1000], ["2025-12", 2000, 500, 1500], ["2026-11", 20000, 4000, 16000], ["2026-12", 10000, 4500, 5500]], "2024 / 2025 fişleri DEĞİŞMEDİ");
      await d2(api);
      sonuc[es] = await son(side, api, es);
    }
    assert.deepEqual(sonuc.devirli, { m191: 0, m190: 0, m360: -24000 }, "360 = 10 + 15 + 160 + 55");
    assert.deepEqual(sonuc.devirsiz, sonuc.devirli);
  });

  it("s206e: A00 iptali Kasım 2026 mahsubundan ÖNCE — Kasım K−2 artığını DÜŞMEZ (160), Aralık ayrı satırla düşer (50); d1 GEÇER — devirli = devirsiz", async () => {
    const sonuc = {};
    for (const es of ["devirli", "devirsiz"]) {
      const { side, api, kasim, aralik } = await kur206("s206e");
      assert.deepEqual([kasim.inMinor, kasim.payableMinor], [4000, 16000], "Aralık DIŞI mahsup önceki yılların artığını düşmez");
      assert.deepEqual([aralik.inMinor, aralik.payableMinor], [5000, 5000]);
      assert.deepEqual(ayriSatir(aralik), [[0, 6000, ""], [1000, 0, "2024-12"]]);
      assert.deepEqual(await staleMonths(api), []);
      await d2(api);
      sonuc[es] = await son(side, api, es);
    }
    assert.deepEqual(sonuc.devirli, { m191: 0, m190: 0, m360: -22000 });
    assert.deepEqual(sonuc.devirsiz, sonuc.devirli);
  });
});

// Saf işlev — kenar durumlar (ortak yürüyüş ve ön denetimin olgu / ileti katmanı; sunucusuz).
describe("P2b — saf: K−2 kenar durumları (yürüyüş, ön denetim, ileti)", () => {
  const ay = rows => new Map(Object.entries(rows));
  it("K−3 (2023 Aralık artığı): Kasım 2026 düşmez, Aralık 2026 ayrı satırla düşer (dönem 2023-12); ön denetim satırı azalışın ayı, ikiYilOnce, yeniden Aralık 2026", async () => {
    const { vatCarryWalk } = await import("../server/lib/vat-carry.mjs");
    const pf = await import("../server/lib/devir/preflight.mjs");
    const months = { "2023-12": { out: 2000, input: 0 }, "2026-11": { out: 20000, input: 4000 }, "2026-12": { out: 10000, input: 6000 } };
    const active = [{ month: "2023-12", outMinor: 2000, inMinor: 1000 }, { month: "2026-11", outMinor: 20000, inMinor: 4000 }, { month: "2026-12", outMinor: 10000, inMinor: 6000 }];
    const walk = vatCarryWalk(month => months[month]?.input || 0, active, { closingYear: 2026 });
    assert.equal(walk.at("2026-11").carriedMinor, 0, "Aralık dışı ay önceki yılların artığını taşımaz");
    assert.deepEqual(walk.at("2026-12").prev, [{ period: "2023-12", minor: -1000 }]);
    assert.deepEqual([...walk.steps].filter(([, step]) => step.redo).map(([month]) => month), ["2026-12"]);
    const rows = pf.kdvMahsupSonrasiAylar({ months: ay(months), active, K });
    assert.deepEqual(rows.map(r => [r.ay, r.tutarMinor, r.oncekiYil, r.ikiYilOnce, r.yenidenMahsup, r.kilitli]), [["2023-12", 1000, true, true, ["2026-12"], false]]);
  });
  it("Aralık DIŞI mahsuplu ayda K−2 azalışı (Haziran 2024, 10): satır Haziran 2024, tutar 10; Aralık 2026 ayrı satırı dönem 2024-06", async () => {
    const { vatCarryWalk } = await import("../server/lib/vat-carry.mjs");
    const pf = await import("../server/lib/devir/preflight.mjs");
    const months = { "2024-06": { out: 2000, input: 0 }, "2024-12": { out: 1000, input: 0 }, "2026-12": { out: 10000, input: 6000 } };
    const active = [{ month: "2024-06", outMinor: 2000, inMinor: 1000 }, { month: "2024-12", outMinor: 1000, inMinor: 0 }, { month: "2026-12", outMinor: 10000, inMinor: 6000 }];
    const walk = vatCarryWalk(month => months[month]?.input || 0, active);
    assert.deepEqual(walk.at("2026-12").prev, [{ period: "2024-06", minor: -1000 }]);
    const rows = pf.kdvMahsupSonrasiAylar({ months: ay(months), active, K });
    assert.deepEqual(rows.map(r => [r.ay, r.tutarMinor, r.yenidenMahsup]), [["2024-06", 1000, ["2026-12"]]]);
    assert.match(pf.kdvMahsupSonrasiIletisi(rows).neOldu, /^Haziran 2024 KDV mahsubundan sonra bu aya İndirilecek KDV'yi azaltan kayıt girildi ya da değişti \(ör\. alış faturası silindi ya da iptal edildi\): İndirilecek KDV 10,00 TL iken 0,00 TL oldu \(10,00 TL azaldı\); Aralık 2026 mahsubu bu kayıttan önce yapıldığı için düşülmedi\.$/);
  });
  it("K'nin Aralık mahsubu YOK (Aralık 2026 hareketsiz): satır aralikYok, adım 'Aralık 2026'yı mahsup edin (… KDV hareketi olmasa da …)'; Aralık 2026'da hareket varsa bu kol satır açmaz (mahsupsuz ay nedeni durdurur)", async () => {
    const pf = await import("../server/lib/devir/preflight.mjs");
    const active = [{ month: "2024-12", outMinor: 2000, inMinor: 1000 }, { month: "2026-11", outMinor: 20000, inMinor: 4000 }];
    const base = { "2024-12": { out: 2000, input: 0 }, "2026-11": { out: 20000, input: 4000 } };
    const rows = pf.kdvMahsupSonrasiAylar({ months: ay(base), active, K });
    assert.deepEqual(rows.map(r => [r.ay, r.tutarMinor, r.yenidenMahsup, r.aralikYok, r.ikiYilOnce]), [["2024-12", 1000, [], "2026-12", true]]);
    const ileti = pf.kdvMahsupSonrasiIletisi(rows);
    assert.match(ileti.neOldu, /; Aralık 2026 mahsubu yapılmadığı için düşülmedi\.$/);
    assert.deepEqual(ileti.neYapmali, ["Aralık 2026'yı mahsup edin (Aralık 2026 ayında KDV hareketi olmasa da mahsup yapılabilir).", RESTART]);
    assert.deepEqual(iletiDenetimi(ileti), []);
    assert.deepEqual(pf.kdvMahsupSonrasiAylar({ months: ay({ ...base, "2026-12": { out: 10000, input: 0 } }), active, K }), [], "Aralık 2026 hareketli ve mahsupsuz: bu kol satır açmaz");
  });
  it("iki sonraki Aralık fişi (Aralık 2025 ve Aralık 2026 — ikisi de K−2 azalışından önce): yeniden yapılacak yalnız Aralık 2026 (liste ve ön denetim aynı); Aralık 2025 kilitli olsa da kilit adımı yok", async () => {
    const { vatCarryWalk } = await import("../server/lib/vat-carry.mjs");
    const pf = await import("../server/lib/devir/preflight.mjs");
    const months = { "2024-12": { out: 2000, input: 0 }, "2025-12": { out: 2000, input: 500 }, "2026-12": { out: 10000, input: 6000 } };
    const active = [{ month: "2024-12", outMinor: 2000, inMinor: 1000 }, { month: "2025-12", outMinor: 2000, inMinor: 500 }, { month: "2026-12", outMinor: 10000, inMinor: 6000 }];
    const walk = vatCarryWalk(month => months[month]?.input || 0, active, { closingYear: 2026 });
    assert.deepEqual([...walk.steps].filter(([, step]) => step.redo).map(([month]) => month), ["2026-12"], "Aralık 2025 'Mahsuptan Sonra Değişti' DEĞİL");
    assert.deepEqual([...vatCarryWalk(month => months[month]?.input || 0, active).steps].filter(([, step]) => step.redo).map(([month]) => month), ["2026-12"], "yıl verilmeden de yalnız EN SON Aralık");
    const rows = pf.kdvMahsupSonrasiAylar({ months: ay(months), active, K, lock: "2025-12-31" });
    assert.deepEqual(rows.map(r => [r.ay, r.yenidenMahsup, r.kilitli]), [["2024-12", ["2026-12"], false]]);
    assert.doesNotMatch(pf.kdvMahsupSonrasiIletisi(rows).neYapmali.join(" "), /Dönem Kilidi/);
  });
  it("Aralık 2025 fişi K−2 azalışından SONRA yapılmış (artı farkı var): artığı Aralık 2025 düşmüş — 2026 devrinde satır yok (yıl içi düşülmüş azalış durdurmaz)", async () => {
    const { vatCarryWalk } = await import("../server/lib/vat-carry.mjs");
    const pf = await import("../server/lib/devir/preflight.mjs");
    const months = { "2024-12": { out: 2000, input: 0 }, "2025-12": { out: 2000, input: 500 }, "2026-12": { out: 10000, input: 6000 } };
    const active = [{ month: "2024-12", outMinor: 2000, inMinor: 1000 }, { month: "2025-12", outMinor: 2000, inMinor: -500 }, { month: "2026-12", outMinor: 10000, inMinor: 6000 }];
    assert.deepEqual(vatCarryWalk(month => months[month]?.input || 0, active).steps.get("2025-12").prevTaken, [{ period: "2024-12", minor: 1000 }]);
    assert.deepEqual(pf.kdvMahsupSonrasiAylar({ months: ay(months), active, K }), []);
  });
});

// ESKİ VERİ (b) — S-P2-ESKI-B = A. Veri v2.5.2'nin GERÇEK koduyla (test/fixtures/p2-v252/uret.mjs.txt, DEVIRLI=1; üretim kaydı p2b-v252b.json): P2 KABUL TABLOSU'nun Y = 0 verisi
// (Ocak 2027 mahsubu devirden ÖNCE yapılmış, Aralık 2026'nın 60 TL azalışını taşımış — ödenecek 100), sonra 2.5.2'nin KENDİ devriyle (05.02.2027, K 31.12.2026) kurulan yeni yıl
// dosyası (açılışta 191 dönem 2026-12 −60). P2 tabanında: Ocak 'Mahsuptan Sonra Değişti' = EVET; Geri Al + yeniden → Ödenecek 40, 191 −60 açık (p2-rapor 'ESKİ VERİ (b)').
const V252B = path.join(path.dirname(fileURLToPath(import.meta.url)), "fixtures", "p2b-v252");
describe("P2b — ESKİ VERİ (b): 2.5.2 ile devredilmiş yeni yıl dosyası (S-P2-ESKI-B = A)", () => {
  it("Ocak 2027 'Mahsuptan Sonra Değişti' = HAYIR; mizan 191 0 / 190 0 / 360 −340; Ocak Geri Al → ön izleme Ödenecek 100 (İndirilecek −60); yeniden mahsup 100; mizan aynı (= devirsiz eş)", async () => {
    const facts = JSON.parse(readFileSync(path.join(V252B, "v252b.json"), "utf8"));
    assert.equal(facts.kod, "v2.5.2");
    assert.deepEqual(facts.kdvAcilislari, [["191", "2026-12", -6000], ["360", "", -24000]], "ön koşul: 2.5.2 devri açılışa dönem etiketli 191 artığı yazdı");
    const root = mkdtempSync(path.join(tmpdir(), "p2b-v252b-"));
    roots.push(root);
    const dataDir = path.join(root, "data");
    mkdirSync(dataDir, { recursive: true });
    writeFileSync(path.join(dataDir, "destekofis.sqlite"), gunzipSync(readFileSync(path.join(V252B, "sonrasi.sqlite.gz"))));
    const side = await boot({ dataDir, backupDir: path.join(root, "backups"), now: SUBAT, env: ENV });
    sides.push(side);
    const api = side.api;
    const ocak0 = (await activeOffsets(api)).find(row => row.month === "2027-01");
    assert.deepEqual([ocak0.payableMinor, ocak0.inMinor, ocak0.stale], [10000, -6000, false], "Ocak (2.5.2'nin yazdığı) 'Mahsuptan Sonra Değişti' DEĞİL");
    assert.deepEqual(await mizan(api, "2027-01-01", "2027-02-28"), { m191: 0, m190: 0, m360: -34000 });
    await reverse(api, "2027-01");
    const view = (await must("Ocak ön izleme", api.get("/api/workspace/tax/vat-offset?month=2027-01"))).preview;
    assert.deepEqual([view.outMinor, view.inMinor, view.payableMinor, view.allowed], [4000, -6000, 10000, true], "açılış artığı yine Ocak'a taşınır");
    const again = await offset(api, "2027-01");
    assert.deepEqual([again.inMinor, again.payableMinor], [-6000, 10000]);
    assert.deepEqual(await staleMonths(api), []);
    assert.deepEqual(await mizan(api, "2027-01-01", "2027-02-28"), { m191: 0, m190: 0, m360: -34000 }, "191 0 / 360 −340 (P2 tabanında 191 −60 / 360 −280)");
  });
});

describe("P2b — açılış artığı (vatOpeningResidue): 2.5.2 artığı tanınır, 2.5.3 devrinin dönem hücreleri (yıl içi S4) tanınmaz", () => {
  it("net eksi yalnız 2.5.2 biçiminde; S4 çifti (Kasım −30 / Aralık +30) net 0 → boş; yeni yıl devrinin ön denetimi (K 31.12.2027) açılış artığını Ocak'ın taşıması sayar", async () => {
    const { vatOpeningResidue } = await import("../server/lib/vat-carry.mjs");
    const pf = await import("../server/lib/devir/preflight.mjs");
    const open = (period, debit, credit, date = "2027-01-01") => ({ id: `voucher-open:devir-vat:devir-2026-x:${period}`, date, lines: [{ account: "191", debit, credit }] });
    assert.deepEqual(vatOpeningResidue([open("2026-12", 0, 6000)]), [{ year: 2027, month: "2026-12", minor: -6000 }]);
    assert.deepEqual(vatOpeningResidue([open("2026-11", 0, 3000), open("2026-12", 3000, 0)]), [], "2.5.3 devrinin S4 çifti");
    assert.deepEqual(vatOpeningResidue([open("2027-01", 0, 3000)]), [], "dönemi açılış ayı ya da sonrası: ayın kendi hareketi");
    assert.deepEqual(vatOpeningResidue([{ id: "invoice:x", date: "2027-01-01", lines: [{ account: "191", debit: 0, credit: 6000 }] }]), []);
    const months = new Map(Object.entries({ "2027-01": { out: 4000, input: 0 }, "2027-12": { out: 1000, input: 0 } }));
    const active = [{ month: "2027-01", outMinor: 4000, inMinor: -6000 }, { month: "2027-12", outMinor: 1000, inMinor: 0 }];
    assert.deepEqual(pf.kdvMahsupSonrasiAylar({ months, active, K: "2027-12-31", opening: vatOpeningResidue([open("2026-12", 0, 6000)]) }), []);
    assert.deepEqual(pf.kdvMahsupSonrasiAylar({ months, active, K: "2027-12-31" }).map(r => r.ay), ["2027-01"], "açılış artığı verilmezse Ocak 'değişti' sayılır (P2 tabanı)");
  });
});
