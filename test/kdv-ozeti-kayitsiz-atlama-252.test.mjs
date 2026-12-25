// 2.5.2 KDV-7 — KDV Özeti: kayıtsız ay ATLANARAK sonraki ayın mahsubu (aday dar kontrolü ORTA-1 = S-DKA-1; KULLANICI KARARI 28.11 17:30 UTC, AYNEN: "bir sonraki sürümde
//   düzeltilsin 2 bulguda" — öneri A: "kayıtsız ay, sonraki etkin fiş azalışı zaten düşmüşse adım almaz (Temmuz 0, Ağustos 700 = fiş)") + aynı modülün DÜŞÜK (1) (ayın son günü
//   geçici eksiklik) ve DÜŞÜK (2) (azalış satırının adı).
//   KÂHİN (elle — öneri A'nın sayıları ve bu dosyadaki veriden el hesabı; programın kodundan türetilmedi, ders 5). KDV %20. Sahte saat (ders 13). İki şirket (ders 17).
//   Ön izleme / fiş / defter / şema DEĞİŞMEZ (fiş sayıları veri tabanına yazılandan; mizan 360 = fişlerin ödeneceği).
//   Taban (t252-kdv7-taban) kodunda beklenen kırmızı: Temmuz 0 / 500 / 0 (azalış kayıtsız ayda), Ağustos raporu 200 ≠ fiş 700 + 'Zincirle Uyuşmayan Mahsup Fişi' + 'Mahsup
//   Edilmemiş Ay: Temmuz'; 31.08'de Bu Yıl 3.300 (391 − 191 = 3.800), not yok; Haziran satırı 'Önceki Dönem İndirilecek KDV Azalışı (Şubat 2026)' (fiş düşmedi — ayın kendi artışı).
// KDV-7 TUR 2 — S-KDV7-1 = B (KULLANICI KARARI 02.12.2026 14:00 UTC, AYNEN: "önerini uygula"; öneri A'nın genişletilmişi): atlanan (kayıtsız) ay, kendisinden SONRA etkin mahsup
//   fişi olan bir aysa HİÇ adım almaz — fişten sonra girilen azalış (V3) ve kısmen önce / kısmen sonra girilen azalış (V6) dahil; azalış onu düşen (ya da düşecek) fişin ayında: V3
//   Temmuz 0, Ağustos 200 = fiş, Eylül 500 = ön izleme; V6 Ağustos 700 = fiş, Eylül 200; Bu Yıl iki seçenekte de 3.300. KÂHİN: kararın sayıları + el hesabı (tasarım notu
//   docs/devir/2.5.2-DEVAM/kdv7t2-tasarim.md §2). Taban (t252-kdv7t2-taban = KDV-7 ucu) kodunda beklenen kırmızı: V3 Temmuz 0 / 500 / 0, Ağustos 'Zincirle Uyuşmayan', Eylül 0 ≠ 500;
//   V6 Temmuz 700, Ağustos 200 ≠ fiş 700; iki ardışık kayıtsız ayda Mart 500; yıl dönümünde Aralık 500, Bu Yıl (2027) 200 ≠ 700; ayın son gününde Temmuz 500, Tüm Zamanlar
//   3.300 ≠ 2.800 + 'Düşülecek Ay' notu yok. Ters Kaydet ve 'sonrasında fiş yok' vakaları iki kodda AYNI (davranış AYNEN bekçisi).
import assert from "node:assert/strict";
import { kdvKaldir } from "./fixtures/kdv-azalt-255.mjs";
import { after, before, describe, it } from "node:test";
import { boot, must, pdfText, xlsxSheets } from "./banka-210-ortak.mjs";
import { lockPeriod, trialBalances } from "./banka-210-hesap-ortak.mjs";

const RC = "/api/workspace/report-center";
const INV = "/api/workspace/invoices";
const TAX = "/api/workspace/tax";
const LABELS = ["Önceki Dönemden Devreden KDV", "Ödenecek KDV", "Sonraki Döneme Devreden KDV"];
const R = "Önceki Dönem İndirilecek KDV Azalışı";
const G = "Mahsup Fişi ile Bugünkü İndirilecek KDV Farkı";
const NOTE = "İndirilecek KDV Azalışı Düşülen Ay";
const LATER = "İndirilecek KDV Azalışı Düşülecek Ay";
const PENDING = "Mahsup Edilmemiş Ay";
const MISMATCH = "Zincirle Uyuşmayan Mahsup Fişi";
const NOTE_TAIL_ONE = "(önceki ayların mahsubundan sonra girilen, İndirilecek KDV'yi azaltan kayıtlar bu ayın İndirilecek KDV'sinden düşüldü; ödenecek ya da devreden KDV bununla hesaplandı)";
const minor = text => {
  const raw = String(text ?? "").trim();
  if (!/TL$/.test(raw)) return null;
  const sign = /^[-−]/.test(raw) ? -1 : 1;
  return sign * Number(raw.replace(/[^\d,]/g, "").replace(",", ""));
};
const monthEnd = month => {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);
};
const monthRange = month => ({ from: `${month}-01`, to: monthEnd(month) });
const amp = (url, q) => (q ? `${url}${url.includes("?") ? "&" : "?"}${q}` : url);
const isReduction = text => String(text).startsWith(R) || String(text).startsWith(G);

/** Program (iki şirket); sayılar yanıt gövdesinden / veri tabanından (ders 3). */
async function program(now, prefix) {
  const ctx = await boot({ now, maxCompanies: 2 });
  const api = ctx.api;
  const created = await must("002", api.post("/api/companies", { name: `${prefix} İkinci`, select: false }));
  const q = { "001": "", "002": `hofCompany=${encodeURIComponent((created.company || created).id)}` };
  const ids = {};
  for (const tag of ["001", "002"]) {
    ids[`M${tag}`] = (await must("müşteri", api.post(amp("/api/workspace/accounts", q[tag]), { name: `${prefix} Müşteri ${tag}`, type: "customer", registeredOn: "2025-01-01" }))).id;
    ids[`T${tag}`] = (await must("tedarikçi", api.post(amp("/api/workspace/accounts", q[tag]), { name: `${prefix} Tedarikçi ${tag}`, type: "supplier", registeredOn: "2025-01-01" }))).id;
  }
  let n = 0;
  return {
    ctx,
    api,
    q,
    buy: async (tag, date, net) => (await must(`alış ${tag} ${date}`, api.post(amp(INV, q[tag]), { kind: "purchase", scenario: "expense_purchase", accountId: ids[`T${tag}`], issueDate: date, number: `${prefix}-${tag}-A${(n += 1)}`, lines: [{ name: "Kırtasiye", qty: 1, unitPrice: net, vatRate: 20, expenseCode: "office" }], payment: { rest: "open" } }))).id,
    sell: async (tag, date, net) => (await must(`satış ${tag} ${date}`, api.post(amp(INV, q[tag]), { scenario: "service_sale", accountId: ids[`M${tag}`], issueDate: date, lines: [{ name: "Danışmanlık", qty: 1, unitPrice: net, vatRate: 20 }], payment: { rest: "open" } }))).id,
    // S-MMI-1 = A (2.5.5): azalış Düzenle ile (iptal belgenin ayını artık değiştirmez).
    cancel: async (tag, id) => must("Düzenle (KDV'siz)", kdvKaldir(api, id, url => amp(url, q[tag]))),
    /** Mahsup fişi (veri tabanına yazılan sayılar) ya da ret. */
    offset: async (tag, month) => {
      const r = await api.post(amp(`${TAX}/vat-offset`, q[tag]), { month });
      return r.status === 200 ? [r.data.offset.carryInMinor, r.data.offset.payableMinor, r.data.offset.carryOutMinor] : `RED ${r.status} ${r.data?.code || ""}`;
    },
    reverse: async (tag, month) => {
      const item = (await must("fiş listesi", api.get(amp(`${TAX}/vat-offset`, q[tag])))).offsets.find(row => row.status === "active" && row.month === month);
      const r = await api.post(amp(`${TAX}/vat-offset/${item.id}/reverse`, q[tag]), {});
      return r.status;
    },
    preview: async (tag, month) => {
      const p = (await must("ön izleme", api.get(amp(`${TAX}/vat-offset?month=${month}`, q[tag])))).preview;
      return { three: [p.carryInMinor, p.payableMinor, p.carryOutMinor], blocks: p.blocks };
    },
    report: async (tag, query, label = JSON.stringify(query)) => {
      const res = await api.get(amp(`${RC}/kdv-ozeti?${new URLSearchParams(query).toString()}`, q[tag]));
      assert.equal(res.status, 200, `${label}: ${res.status} ${JSON.stringify(res.data).slice(0, 300)}`);
      const data = res.data;
      const summary = Object.fromEntries(data.summary);
      const g = data.headers.indexOf("Belge Türü");
      const k = data.headers.indexOf("KDV");
      const lines = data.rows.filter(row => LABELS.includes(row[g]) || isReduction(row[g])).map(row => [row[0], row[g], minor(row[k])]);
      const reduction = Object.entries(summary).filter(([key]) => isReduction(key));
      return { data, summary, lines, reduction, three: LABELS.map(name => minor(summary[name])), h391: minor(summary["Hesaplanan KDV (391) (İadeler Düşülmüş)"]), h191: minor(summary["İndirilecek KDV (191) (İadeler Düşülmüş)"]) };
    },
    /** Ekran = PDF = Excel (anayasa): satırlar, tablo altı ve özetin her tutarı / notu PDF'te ve Excel'de. */
    sameFiles: async (tag, query, label) => {
      const res = await api.get(amp(`${RC}/kdv-ozeti?${new URLSearchParams(query).toString()}`, q[tag]));
      const data = res.data;
      const pdf = await api.raw("GET", amp(`${RC}/kdv-ozeti/pdf?${new URLSearchParams(query).toString()}`, q[tag]));
      assert.equal(pdf.status, 200, `${label} PDF`);
      const text = pdfText(pdf.buffer).replace(/\s+/g, " ");
      // PDF özet kartı uzun adı / notu '…' ile kısaltır (BİLİNEN — 2.5.1 B listesi; ekran ve Excel tam): kartta tam metin ya da en az 20 harflik başı + '…'.
      const card = value => text.includes(value) || Array.from({ length: Math.max(0, value.length - 20) }, (_, i) => value.slice(0, value.length - 1 - i).trimEnd()).some(head => text.includes(`${head}…`));
      for (const row of [...data.rows, ...(data.rows.length ? data.footers : [])]) for (const cell of row) if (String(cell).trim()) assert.ok(text.includes(String(cell).trim()), `${label} PDF hücresi: "${cell}"`);
      for (const [key, value] of data.summary) {
        assert.ok(card(String(key).trim()), `${label} PDF özet adı: "${key}"`);
        if (minor(value) !== null) assert.ok(text.includes(String(value).trim()), `${label} PDF özet ${key}: "${value}"`);
        else assert.ok(card(String(value).trim()), `${label} PDF not ${key}: "${value}"`);
      }
      const xlsx = await api.raw("GET", amp(`${RC}/kdv-ozeti/xlsx?${new URLSearchParams(query).toString()}`, q[tag]));
      assert.equal(xlsx.status, 200, `${label} Excel`);
      const flat = Object.values(xlsxSheets(xlsx.buffer)).flat().map(row => row.map(cell => String(cell ?? "").trim()));
      for (const row of data.rows) {
        const want = row.map(cell => String(cell).trim());
        assert.ok(
          flat.some(got => want.every((cell, c) => !cell || /^%\d+$/.test(cell) || got[c] === cell || (minor(cell) !== null && Math.round(Number(got[c]) * 100) === minor(cell)))),
          `${label} Excel satırı: ${JSON.stringify(row)}`,
        );
      }
      for (const [key, value] of data.summary) {
        const row = flat.find(item => item[0] === key);
        assert.ok(row, `${label} Excel özet satırı ${key}`);
        if (minor(value) !== null) assert.equal(Math.round(Number(row[1]) * 100), minor(value), `${label} Excel özet ${key}`);
        else assert.equal(row[1], String(value).trim(), `${label} Excel not ${key}`);
      }
    },
    /** Mizan (kuruş; alacak bakiyesi eksi). */
    ledger: async (tag, to) => {
      const b = await trialBalances(api, `?to=${to}${q[tag] ? `&${q[tag]}` : ""}`);
      return Object.fromEntries(["190", "191", "391", "360"].map(code => [code, Math.round((b[code] ?? 0) * 100)]));
    },
    close: () => ctx.server.close(),
  };
}

/** Aralığın dengesi: Ödenecek − Sonraki + Önceki = 391 − 191 + aralıktan önceki aylardan gelip aralıkta düşülen azalış (özetteki satır). */
function balanced(r, label, reduction = 0) {
  const [carryIn, payable, carryOut] = r.three;
  assert.equal(payable - carryOut + carryIn, r.h391 - r.h191 + reduction, `${label}: Ödenecek ${payable} − Sonraki ${carryOut} + Önceki ${carryIn} = 391 ${r.h391} − 191 ${r.h191} + azalış ${reduction}`);
}
const noChainNotes = (r, label) => assert.ok(!(MISMATCH in r.summary) && !(PENDING in r.summary), `${label}: 'Zincirle Uyuşmayan' / 'Mahsup Edilmemiş Ay' notu yok ${JSON.stringify(r.data.summary)}`);

/**
 * Ortak veri (el hesabı, KDV %20): 391 Ocak 2.000, Şubat 1.000, Mart 400, Nisan 500, Mayıs 300, Haziran 200, [Temmuz 500 — july], Ağustos 200; 191 Ocak 1.000, Şubat 500 (İptal
 * Et edilecek alış), Mart 200, Haziran 100. Fişler Ocak 1.000, Şubat 500, Mart 200, Nisan 500, Mayıs 300, Haziran 100 (devreden yok). Döner: Şubat alışının kimliği.
 */
async function standard(h, tag, { july = false } = {}) {
  await h.sell(tag, "2026-01-05", 10000);
  await h.buy(tag, "2026-01-10", 5000);
  await h.sell(tag, "2026-02-05", 5000);
  const sb = await h.buy(tag, "2026-02-10", 2500);
  await h.sell(tag, "2026-03-05", 2000);
  await h.buy(tag, "2026-03-10", 1000);
  await h.sell(tag, "2026-04-05", 2500);
  await h.sell(tag, "2026-05-05", 1500);
  await h.sell(tag, "2026-06-05", 1000);
  await h.buy(tag, "2026-06-10", 500);
  if (july) await h.sell(tag, "2026-07-05", 2500);
  await h.sell(tag, "2026-08-05", 1000);
  return sb;
}
const FIRST_SIX = ["2026-01", "2026-02", "2026-03", "2026-04", "2026-05", "2026-06"];
const SIX_FIS = [[0, 100000, 0], [0, 50000, 0], [0, 20000, 0], [0, 50000, 0], [0, 30000, 0], [0, 10000, 0]];

describe("2.5.2 KDV-7 — S-DKA-1 öneri A: Temmuz (kayıtsız) atlanır, Ağustos mahsup; arada Şubat alışı İptal Et (bugün 03.09.2026)", () => {
  let h;
  const fis = {};
  before(async () => {
    h = await program("2026-09-03T12:00:00+03:00", "DKA");
    // 001: öneri A'nın vakası AYNEN.
    const sb = await standard(h, "001");
    for (const m of FIRST_SIX) fis[m] = await h.offset("001", m);
    await h.cancel("001", sb);
    fis.aug = await h.offset("001", "2026-08");
    // 002: İKİ ardışık kayıtsız ay (Mart, Nisan) atlanır; Ocak satış 2.000 / alış 1.000, Şubat 1.000 / 500 (İptal Et), Mayıs satış 200.
    await h.sell("002", "2026-01-05", 10000);
    await h.buy("002", "2026-01-10", 5000);
    await h.sell("002", "2026-02-05", 5000);
    const sb2 = await h.buy("002", "2026-02-10", 2500);
    await h.sell("002", "2026-05-05", 1000);
    fis.o2 = await h.offset("002", "2026-01");
    fis.s2 = await h.offset("002", "2026-02");
    await h.cancel("002", sb2);
    fis.may2 = await h.offset("002", "2026-05");
  });
  after(() => h?.close());

  it("fişler (veri tabanı): Ocak–Haziran 1.000 / 500 / 200 / 500 / 300 / 100; Ağustos 0 / 700 / 0 (391 200 − (191 0 − 500)); mizan 360 alacak 3.300 (fiş / defter DEĞİŞMEDİ)", async () => {
    assert.deepEqual(FIRST_SIX.map(m => fis[m]), SIX_FIS, "Ocak–Haziran fişleri");
    assert.deepEqual(fis.aug, [0, 70000, 0], "Ağustos fişi Şubat azalışını düştü: 700");
    assert.deepEqual(await h.ledger("001", "2026-08-31"), { 190: 0, 191: 0, 391: 0, 360: -330000 }, "mizan 31.08: 360 alacak 3.300 = fişler");
  });

  it("rapor = fiş: Temmuz 0 / 0 / 0 (adım yok — taban 0 / 500 / 0), Ağustos 0 / 700 / 0 + 'Önceki Dönem İndirilecek KDV Azalışı (Şubat 2026)' 500 (taban 200); not yok", async () => {
    const jul = await h.report("001", monthRange("2026-07"), "Temmuz");
    assert.deepEqual(jul.three, [0, 0, 0], `Temmuz (kayıtsız, atlandı) 0 / 0 / 0 ${JSON.stringify(jul.data.summary)}`);
    assert.ok(!jul.reduction.length && !(NOTE in jul.summary), "Temmuz'da azalış satırı / notu yok");
    const aug = await h.report("001", monthRange("2026-08"), "Ağustos");
    assert.deepEqual(aug.three, fis.aug, `Ağustos raporu = fiş 0 / 700 / 0 (taban 200) ${JSON.stringify(aug.data.summary)}`);
    assert.deepEqual(aug.reduction, [[`${R} (Şubat 2026)`, "500,00 TL"]], "Ağustos özet satırı: Şubat'tan gelen azalış 500 (fiş düştü — ad 'Önceki Dönem …')");
    assert.equal(aug.summary[NOTE], `Ağustos 2026: 500,00 TL (Şubat 2026) ${NOTE_TAIL_ONE}`, "azalış notu Ağustos'ta");
    noChainNotes(aug, "Ağustos");
    balanced(aug, "Ağustos", 50000);
    await h.sameFiles("001", monthRange("2026-08"), "Ağustos");
    const sep = await h.report("001", monthRange("2026-09"), "Eylül (Bu Ay)");
    assert.deepEqual(sep.three, [0, 0, 0], "Eylül 0 / 0 / 0");
    noChainNotes(sep, "Eylül");
    const p = await h.preview("001", "2026-09");
    assert.deepEqual(p.three, [0, 0, 0], "Eylül ön izlemesi 0 / 0 / 0 (azalış Ağustos fişinde düşüldü)");
  });

  it("dönem seçenekleri: Temmuz–Ağustos 700, Üçüncü Çeyrek 700, Bu Yıl 3.300 = 391 4.600 − 191 1.300, Tüm Zamanlar 3.300; satır Ağustos'ta; ekran = PDF = Excel", async () => {
    const two = await h.report("001", { from: "2026-07-01", to: "2026-08-31" }, "Temmuz–Ağustos");
    assert.deepEqual(two.three, [0, 70000, 0], "Temmuz–Ağustos 700");
    assert.deepEqual(two.reduction, [[`${R} (Şubat 2026)`, "500,00 TL"]], "aralık öncesinden gelen azalış özette 500");
    balanced(two, "Temmuz–Ağustos", 50000);
    assert.deepEqual(two.lines.filter(line => isReduction(line[1])), [["Ağustos 2026", `${R} (Şubat 2026)`, 50000]], "azalış satırı Ağustos'ta (taban Temmuz)");
    noChainNotes(two, "Temmuz–Ağustos");
    await h.sameFiles("001", { from: "2026-07-01", to: "2026-08-31" }, "Temmuz–Ağustos");
    const q3 = await h.report("001", { from: "2026-07-01", to: "2026-09-30" }, "Üçüncü Çeyrek");
    assert.deepEqual(q3.three, [0, 70000, 0], "Üçüncü Çeyrek 700");
    for (const [query, label] of [[{ preset: "thisYear" }, "Bu Yıl"], [{ preset: "all" }, "Tüm Zamanlar"]]) {
      const r = await h.report("001", query, label);
      assert.deepEqual([r.h391, r.h191, ...r.three], [460000, 130000, 0, 330000, 0], `${label}: 391 4.600, 191 1.300, Ödenecek 3.300 ${JSON.stringify(r.data.summary)}`);
      balanced(r, label);
      noChainNotes(r, label);
      assert.deepEqual(r.lines.filter(line => line[0] === "Ağustos 2026"), [["Ağustos 2026", `${R} (Şubat 2026)`, 50000], ["Ağustos 2026", "Ödenecek KDV", 70000]], `${label}: Ağustos satırları`);
      assert.ok(!r.lines.some(line => line[0] === "Temmuz 2026"), `${label}: Temmuz satırı yok`);
      await h.sameFiles("001", query, label);
    }
  });

  it("Dönem Kilidi Temmuz'u kapsıyor (31.07): sayılar AYNEN; Ağustos Ters Kaydet → Temmuz azalışı alır (zincirde son fişten sonraki ilk ay) → Ağustos yeniden mahsup 700 = önce", async () => {
    await lockPeriod(h.api, "2026-07-31");
    try {
      const aug = await h.report("001", monthRange("2026-08"), "Ağustos (kilitli)");
      assert.deepEqual(aug.three, [0, 70000, 0], "kilit sayıları değiştirmez: Ağustos 700 = fiş");
      noChainNotes(aug, "Ağustos (kilitli)");
      assert.equal(await h.reverse("001", "2026-08"), 200, "Ağustos Ters Kaydet (31.08 kilit dışında)");
      const jul = await h.report("001", monthRange("2026-07"), "Temmuz (Ağustos geri alındı)");
      assert.deepEqual(jul.three, [0, 50000, 0], "Ağustos fişi yokken azalış son fişten sonraki ilk ayda (Temmuz) — küçük tur 8 AYNEN");
      const p = await h.preview("001", "2026-07");
      assert.deepEqual(p.three, [0, 50000, 0], "Temmuz ön izlemesi 0 / 500 / 0");
      assert.ok(p.blocks.some(text => /kapanmış dönemde/.test(text)), "Temmuz kilitli: mahsup reddedilir");
      assert.deepEqual(await h.offset("001", "2026-08"), [0, 70000, 0], "Ağustos yeniden mahsup: 700 (Temmuz atlanır)");
      const again = await h.report("001", monthRange("2026-08"), "Ağustos (yeniden)");
      assert.deepEqual(again.three, [0, 70000, 0], "yeniden: rapor = fiş 700");
      noChainNotes(again, "Ağustos (yeniden)");
      assert.deepEqual((await h.report("001", monthRange("2026-07"), "Temmuz (yeniden)")).three, [0, 0, 0], "Temmuz yine 0 / 0 / 0");
      assert.deepEqual(await h.ledger("001", "2026-08-31"), { 190: 0, 191: 0, 391: 0, 360: -330000 }, "mizan 360 alacak 3.300");
    } finally {
      await lockPeriod(h.api, "");
    }
  });

  it("002: iki ardışık kayıtsız ay (Mart, Nisan) atlanır → Mayıs fişi 0 / 700 / 0 = rapor; Mart ve Nisan 0 / 0 / 0; 001'e karışmaz", async () => {
    assert.deepEqual([fis.o2, fis.s2, fis.may2], [[0, 100000, 0], [0, 50000, 0], [0, 70000, 0]], "002 fişleri: Ocak 1.000, Şubat 500, Mayıs 200 + 500 = 700");
    for (const m of ["2026-03", "2026-04"]) {
      const r = await h.report("002", monthRange(m), `002 ${m}`);
      assert.deepEqual(r.three, [0, 0, 0], `002 ${m} kayıtsız atlandı: 0 / 0 / 0 ${JSON.stringify(r.data.summary)}`);
    }
    const may = await h.report("002", monthRange("2026-05"), "002 Mayıs");
    assert.deepEqual(may.three, [0, 70000, 0], "002 Mayıs raporu = fiş 700");
    noChainNotes(may, "002 Mayıs");
    const year = await h.report("002", { preset: "thisYear" }, "002 Bu Yıl");
    assert.deepEqual([year.h391, year.h191, ...year.three], [320000, 100000, 0, 220000, 0], "002 Bu Yıl 2.200 = 391 3.200 − 191 1.000");
    noChainNotes(year, "002 Bu Yıl");
    assert.deepEqual(await h.ledger("002", "2026-05-31"), { 190: 0, 191: 0, 391: 0, 360: -220000 }, "002 mizan 360 alacak 2.200");
    assert.deepEqual((await h.report("001", { preset: "thisYear" }, "001 Bu Yıl")).three, [0, 330000, 0], "001 AYNEN");
  });
});

describe("2.5.2 KDV-7 — DÜŞÜK (1): ayın son günü (31.08) bütün aylar mahsuplu, sonra Şubat alışı İptal Et", () => {
  let h;
  const fis = {};
  before(async () => {
    h = await program("2026-08-31T12:00:00+03:00", "SG");
    const sb = await standard(h, "001", { july: true });
    for (const m of [...FIRST_SIX, "2026-07", "2026-08"]) fis[m] = await h.offset("001", m);
    await h.cancel("001", sb);
  });
  after(() => h?.close());

  it("fişler Ocak–Ağustos 1.000 / 500 / 200 / 500 / 300 / 100 / 500 / 200 (Ağustos mahsubu 31.08'de)", () => {
    assert.deepEqual([...FIRST_SIX, "2026-07", "2026-08"].map(m => fis[m]), [...SIX_FIS, [0, 50000, 0], [0, 20000, 0]]);
  });

  it("31.08: Bu Yıl Ödenecek 3.800 = 391 5.100 − 191 1.300 (taban 3.300 — ertesi güne kadar eksik); Eylül satırı 500 = Eylül ön izlemesi", async () => {
    const year = await h.report("001", { preset: "thisYear" }, "Bu Yıl (31.08)");
    assert.deepEqual([year.h391, year.h191, ...year.three], [510000, 130000, 0, 380000, 0], `Bu Yıl 3.800 ${JSON.stringify(year.data.summary)}`);
    balanced(year, "Bu Yıl (31.08)");
    assert.deepEqual(year.lines.filter(line => line[0] === "Eylül 2026"), [["Eylül 2026", `${R} (Şubat 2026)`, 50000], ["Eylül 2026", "Ödenecek KDV", 50000]], "Eylül (gelecek ay) satırları");
    assert.ok(!(LATER in year.summary), "Eylül aralıkta — 'Düşülecek Ay' notu yok");
    await h.sameFiles("001", { preset: "thisYear" }, "Bu Yıl (31.08)");
    const sep = await h.report("001", monthRange("2026-09"), "Eylül");
    const p = await h.preview("001", "2026-09");
    assert.deepEqual(sep.three, p.three, "Eylül raporu = Eylül ön izlemesi");
    assert.deepEqual(p.three, [0, 50000, 0], "Eylül ön izlemesi 0 / 500 / 0 (DEĞİŞMEDİ)");
  });

  it("31.08: Tüm Zamanlar (bugüne kadar) ve Bu Ay 3.300 / 200 — sayılar AYNEN; 'İndirilecek KDV Azalışı Düşülecek Ay' notu Eylül 500'ü söyler", async () => {
    const all = await h.report("001", { preset: "all" }, "Tüm Zamanlar (31.08)");
    assert.deepEqual(all.three, [0, 330000, 0], "Tüm Zamanlar Ödenecek 3.300 (azalış Eylül'de — aralık bugünde biter)");
    assert.equal(all.summary[LATER], "Eylül 2026: 500,00 TL (Şubat 2026) (mahsubu kesilmiş aylardan sonra girilen, İndirilecek KDV'yi azaltan kayıtlar sonraki ayın mahsubunda düşülür; bu aralığın ödenecek ve devreden KDV'sine girmedi)", "Tüm Zamanlar notu");
    await h.sameFiles("001", { preset: "all" }, "Tüm Zamanlar (31.08)");
    const aug = await h.report("001", { preset: "thisMonth" }, "Bu Ay (Ağustos)");
    assert.deepEqual(aug.three, [0, 20000, 0], "Ağustos = fiş 200");
    assert.ok(String(aug.summary[LATER]).endsWith("bu ayın ödenecek ve devreden KDV'sine girmedi)"), "Bu Ay notu 'bu ayın'");
    const jun = await h.report("001", monthRange("2026-06"), "Haziran (geçmiş ay)");
    assert.ok(!(LATER in jun.summary), "aralık bugünkü aydan önce bitiyorsa not yok");
  });

  it("ertesi gün (01.09): Bu Yıl ve Tüm Zamanlar 3.800, not yok — eskisi gibi", async () => {
    h.ctx.server.clock.set("2026-09-01T09:00:00+03:00");
    for (const [query, label] of [[{ preset: "thisYear" }, "Bu Yıl (01.09)"], [{ preset: "all" }, "Tüm Zamanlar (01.09)"]]) {
      const r = await h.report("001", query, label);
      assert.deepEqual(r.three, [0, 380000, 0], `${label} 3.800`);
      balanced(r, label);
      assert.ok(!(LATER in r.summary), `${label}: 'Düşülecek Ay' notu yok`);
    }
  });
});

describe("2.5.2 KDV-7 — DÜŞÜK (1) yıl sonu: 31.12.2026 Aralık mahsuplu, Kasım alışı İptal Et → azalış Ocak 2027'de", () => {
  let h;
  before(async () => {
    h = await program("2026-12-31T12:00:00+03:00", "YS");
    await h.sell("001", "2026-11-05", 5000);
    const kb = await h.buy("001", "2026-11-10", 2500);
    await h.sell("001", "2026-12-05", 1000);
    assert.deepEqual(await h.offset("001", "2026-11"), [0, 50000, 0], "Kasım fişi 1.000 − 500");
    assert.deepEqual(await h.offset("001", "2026-12"), [0, 20000, 0], "Aralık fişi 200 (31.12)");
    await h.cancel("001", kb);
  });
  after(() => h?.close());

  // 2.5.3 P2 (KB2-1 = A: yılın düşülmemiş azalışı sonraki yılın Aralık dışı mahsubuna KATILMAZ — Kasım 2026'nın azalışı Aralık 2026 fişi yeniden yapılarak 2026'da
  // düşülür; Aralık 'güncel değil', KDV Özeti'nde bugünkü hesaptan — S-M1K3-1 = A). Önce: Bu Yıl (2026) 700 + 'Düşülecek Ay: Ocak 2027 500 (Kasım 2026)' notu, Ocak 2027
  // 500, Bu Yıl (2027) 500 + özet satırı; sonra: Bu Yıl (2026) 1.200 = 391 − 191 (Aralık 700), not yok, Ocak 2027 0 / 0 / 0, Bu Yıl (2027) 0, özet satırı yok.
  it("31.12: Bu Yıl (2026) 1.200 = 391 − 191 (Aralık 'güncel değil' — KB2-1 = A), 'Düşülecek Ay' notu yok; Ocak 2027 raporu 0 / 0 / 0 = ön izleme; 01.01.2027 Bu Yıl (2027) 0, özet satırı yok", async () => {
    const year = await h.report("001", { preset: "thisYear" }, "Bu Yıl 2026 (31.12)");
    assert.deepEqual([year.h391, year.h191, ...year.three], [120000, 0, 0, 120000, 0], `Bu Yıl 2026 Ödenecek 1.200 = Kasım 500 (fiş) + Aralık 700 (bugünkü hesap; önce 700 = fişler) ${JSON.stringify(year.data.summary)}`);
    balanced(year, "Bu Yıl 2026 (31.12)");
    assert.ok(!(LATER in year.summary), `yıl sonu 'Düşülecek Ay' notu yok (önce 'Ocak 2027: 500,00 TL (Kasım 2026)') ${JSON.stringify(year.data.summary)}`);
    assert.ok(String(year.summary["Mahsuptan Sonra Değişen Ay"] || "").includes("Aralık 2026 (mahsup fişi güncel değil"), `Aralık 'güncel değil' notu ${JSON.stringify(year.data.summary)}`);
    const jan = await h.report("001", monthRange("2027-01"), "Ocak 2027");
    assert.deepEqual(jan.three, (await h.preview("001", "2027-01")).three, "Ocak 2027 raporu = ön izleme");
    assert.deepEqual(jan.three, [0, 0, 0], "Ocak 2027 0 / 0 / 0 (önce 0 / 500 / 0 — azalış yılı geçmez)");
    h.ctx.server.clock.set("2027-01-01T09:00:00+03:00");
    const next = await h.report("001", { preset: "thisYear" }, "Bu Yıl 2027 (01.01)");
    assert.deepEqual(next.three, [0, 0, 0], "Bu Yıl 2027: 0 (önce Ocak 500)");
    assert.deepEqual(next.reduction, [], "aralık öncesinden gelen azalış satırı yok (önce '(Kasım 2026)' 500)");
    balanced(next, "Bu Yıl 2027");
  });
});

describe("2.5.2 KDV-7 — DÜŞÜK (2): Haziran fişinden SONRA Şubat alışı İptal Et (−500) ve Haziran'a alış KDV +300 — azalış satırının adı", () => {
  let h;
  before(async () => {
    h = await program("2026-09-03T12:00:00+03:00", "AD");
    const sb = await standard(h, "001");
    for (const m of FIRST_SIX) await h.offset("001", m);
    await h.cancel("001", sb);
    await h.buy("001", "2026-06-20", 1500);
  });
  after(() => h?.close());

  it("Haziran 0 / 100 / 0 (fiş DEĞİŞMEDİ) satırı 'Mahsup Fişi ile Bugünkü İndirilecek KDV Farkı (Şubat 2026)' 300 (taban 'Önceki Dönem …'); Temmuz 'Önceki Dönem … (Şubat 2026)' 200 = ön izleme", async () => {
    const jun = await h.report("001", monthRange("2026-06"), "Haziran");
    assert.deepEqual(jun.three, [0, 10000, 0], "Haziran = fiş 100");
    assert.deepEqual(jun.reduction, [[`${G} (Şubat 2026)`, "300,00 TL"]], `Haziran özet satırının adı (sayı AYNEN 300) ${JSON.stringify(jun.data.summary)}`);
    assert.equal(jun.summary[NOTE], `Haziran 2026: 300,00 TL (Şubat 2026; mahsup fişi ile bugünkü İndirilecek KDV farkı) ${NOTE_TAIL_ONE}`, "Haziran notu");
    balanced(jun, "Haziran", 30000);
    await h.sameFiles("001", monthRange("2026-06"), "Haziran");
    const jul = await h.report("001", monthRange("2026-07"), "Temmuz");
    assert.deepEqual(jul.three, (await h.preview("001", "2026-07")).three, "Temmuz raporu = ön izleme");
    assert.deepEqual(jul.three, [0, 20000, 0], "Temmuz 200 (kalan azalış)");
    assert.deepEqual(jul.reduction, [[`${R} (Şubat 2026)`, "200,00 TL"]], "Temmuz adı AYNEN");
    const two = await h.report("001", { from: "2026-06-01", to: "2026-07-31" }, "Haziran–Temmuz");
    assert.deepEqual(two.three, [0, 30000, 0], "Haziran–Temmuz 300");
    assert.deepEqual(two.lines.filter(line => isReduction(line[1])), [["Haziran 2026", `${G} (Şubat 2026)`, 30000], ["Temmuz 2026", `${R} (Şubat 2026)`, 20000]], "ay satırları");
    assert.deepEqual(two.reduction, [[`${R} (Şubat 2026)`, "500,00 TL"]], "özet satırı iki ayın toplamı (karışık — 'Önceki Dönem …')");
    balanced(two, "Haziran–Temmuz", 50000);
    await h.sameFiles("001", { from: "2026-06-01", to: "2026-07-31" }, "Haziran–Temmuz");
    const year = await h.report("001", { preset: "thisYear" }, "Bu Yıl");
    assert.deepEqual([year.h391, year.h191, ...year.three], [460000, 160000, 0, 300000, 0], "Bu Yıl 3.000 = 391 4.600 − 191 1.600 (sayılar AYNEN)");
    balanced(year, "Bu Yıl");
  });
});

const SEP_NOTE = `Eylül 2026: 500,00 TL (Şubat 2026) ${NOTE_TAIL_ONE}`;
const LATER_BLOCK = /^Sonraki ay\(lar\) mahsup edilmiş/;

describe("2.5.2 KDV-7 tur 2 — S-KDV7-1 = B: V3 (azalış Ağustos fişinden SONRA) ve V6 (kısmen önce / kısmen sonra); bugün 03.09.2026", () => {
  let h;
  const fis = {};
  before(async () => {
    h = await program("2026-09-03T12:00:00+03:00", "KB");
    // 001 — V3: Ocak–Haziran mahsup, Temmuz atlanır, Ağustos mahsup (200), SONRA Şubat alışı İptal Et (−500).
    const sb = await standard(h, "001");
    for (const m of FIRST_SIX) fis[m] = await h.offset("001", m);
    fis.aug = await h.offset("001", "2026-08");
    await h.cancel("001", sb);
    // 002 — V6: Şubat'ta ikinci alış (KDV 200); −500 Ağustos fişinden ÖNCE, −200 SONRA.
    const sb2 = await standard(h, "002");
    const sb2b = await h.buy("002", "2026-02-12", 1000);
    for (const m of FIRST_SIX) fis[`002 ${m}`] = await h.offset("002", m);
    await h.cancel("002", sb2);
    fis.aug2 = await h.offset("002", "2026-08");
    await h.cancel("002", sb2b);
  });
  after(() => h?.close());

  it("fişler ve mizan (veri tabanı; DEĞİŞMEDİ): 001 Ağustos 0 / 200 / 0, mizan 31.08 360 alacak 2.800, 191 alacak 500; 002 Şubat 300, Ağustos 700, 360 alacak 3.100", async () => {
    assert.deepEqual(FIRST_SIX.map(m => fis[m]), SIX_FIS, "001 Ocak–Haziran fişleri");
    assert.deepEqual(fis.aug, [0, 20000, 0], "001 Ağustos fişi 200 (Şubat iptali fişten sonra — düşülmedi)");
    assert.deepEqual(await h.ledger("001", "2026-08-31"), { 190: 0, 191: -50000, 391: 0, 360: -280000 }, "001 mizan 31.08");
    assert.deepEqual(FIRST_SIX.map(m => fis[`002 ${m}`]), [[0, 100000, 0], [0, 30000, 0], [0, 20000, 0], [0, 50000, 0], [0, 30000, 0], [0, 10000, 0]], "002 Ocak–Haziran fişleri");
    assert.deepEqual(fis.aug2, [0, 70000, 0], "002 Ağustos fişi 200 + 500 = 700");
    assert.deepEqual(await h.ledger("002", "2026-08-31"), { 190: 0, 191: -20000, 391: 0, 360: -310000 }, "002 mizan 31.08");
  });

  it("V3: Temmuz 0 / 0 / 0 (taban 0 / 500 / 0); Ağustos 0 / 200 / 0 = fiş, not yok (taban 'Zincirle Uyuşmayan'); Eylül 0 / 500 / 0 = Eylül ön izlemesi (taban 0)", async () => {
    const jul = await h.report("001", monthRange("2026-07"), "V3 Temmuz");
    assert.deepEqual(jul.three, [0, 0, 0], `V3 Temmuz (kayıtsız; sonrasında Ağustos fişi) 0 / 0 / 0 ${JSON.stringify(jul.data.summary)}`);
    assert.ok(!jul.reduction.length && !(NOTE in jul.summary), "V3 Temmuz'da azalış satırı / notu yok");
    const aug = await h.report("001", monthRange("2026-08"), "V3 Ağustos");
    assert.deepEqual(aug.three, fis.aug, `V3 Ağustos raporu = fiş 0 / 200 / 0 ${JSON.stringify(aug.data.summary)}`);
    noChainNotes(aug, "V3 Ağustos");
    assert.ok(!aug.reduction.length, "V3 Ağustos'ta azalış satırı yok (fiş düşmedi)");
    const sep = await h.report("001", monthRange("2026-09"), "V3 Eylül");
    const p = await h.preview("001", "2026-09");
    assert.deepEqual(p.three, [0, 50000, 0], "V3 Eylül ön izlemesi 0 / 500 / 0 (DEĞİŞMEDİ)");
    assert.deepEqual(sep.three, p.three, `V3 Eylül raporu = ön izleme 0 / 500 / 0 (taban 0 / 0 / 0) ${JSON.stringify(sep.data.summary)}`);
    assert.deepEqual(sep.reduction, [[`${R} (Şubat 2026)`, "500,00 TL"]], "V3 Eylül özet satırı 'Önceki Dönem … (Şubat 2026)' 500");
    assert.equal(sep.summary[NOTE], SEP_NOTE, "V3 azalış notu Eylül'de");
    noChainNotes(sep, "V3 Eylül");
    balanced(sep, "V3 Eylül", 50000);
    const blocked = await h.preview("001", "2026-07");
    assert.ok(blocked.blocks.some(text => LATER_BLOCK.test(text)), "Temmuz ön izlemesi engelli (sonraki ay mahsuplu) — B koşuluyla aynı");
  });

  it("V3 dönem seçenekleri: Temmuz–Ağustos 200 (taban 700), Üçüncü Çeyrek 700, Bu Yıl ve Tüm Zamanlar 3.300 = 391 4.600 − 191 1.300 (DEĞİŞMEDİ); satırlar Eylül'de; ekran = PDF = Excel", async () => {
    const two = await h.report("001", { from: "2026-07-01", to: "2026-08-31" }, "V3 Temmuz–Ağustos");
    assert.deepEqual(two.three, [0, 20000, 0], "V3 Temmuz–Ağustos 200");
    assert.ok(!two.lines.some(line => isReduction(line[1])) && !two.lines.some(line => line[0] === "Temmuz 2026"), `V3 Temmuz–Ağustos: azalış ve Temmuz satırı yok ${JSON.stringify(two.lines)}`);
    noChainNotes(two, "V3 Temmuz–Ağustos");
    await h.sameFiles("001", { from: "2026-07-01", to: "2026-08-31" }, "V3 Temmuz–Ağustos");
    const q3 = await h.report("001", { from: "2026-07-01", to: "2026-09-30" }, "V3 Üçüncü Çeyrek");
    assert.deepEqual(q3.three, [0, 70000, 0], "V3 Üçüncü Çeyrek 700");
    assert.deepEqual(q3.lines.filter(line => isReduction(line[1])), [["Eylül 2026", `${R} (Şubat 2026)`, 50000]], "V3 Üçüncü Çeyrek: azalış satırı Eylül'de");
    noChainNotes(q3, "V3 Üçüncü Çeyrek");
    await h.sameFiles("001", { from: "2026-07-01", to: "2026-09-30" }, "V3 Üçüncü Çeyrek");
    for (const [query, label] of [[{ preset: "thisYear" }, "V3 Bu Yıl"], [{ preset: "all" }, "V3 Tüm Zamanlar"]]) {
      const r = await h.report("001", query, label);
      assert.deepEqual([r.h391, r.h191, ...r.three], [460000, 130000, 0, 330000, 0], `${label}: 391 4.600, 191 1.300, Ödenecek 3.300 ${JSON.stringify(r.data.summary)}`);
      balanced(r, label);
      noChainNotes(r, label);
      assert.deepEqual(
        r.lines.filter(line => ["Temmuz 2026", "Ağustos 2026", "Eylül 2026"].includes(line[0])),
        // Tüm Zamanlar bugünde (03.09) biter: Eylül ayın ortasında — sonucu yalnız özette ve tablo altında (ay satırı yalnız aralığın TAMAMEN içindeki aylarda; düzen AYNEN).
        [["Ağustos 2026", "Ödenecek KDV", 20000], ...(query.preset === "all" ? [] : [["Eylül 2026", `${R} (Şubat 2026)`, 50000], ["Eylül 2026", "Ödenecek KDV", 50000]])],
        `${label}: Temmuz satırı yok, Ağustos 200, Eylül azalış 500 + Ödenecek 500 (Bu Yıl'da satır)`,
      );
      await h.sameFiles("001", query, label);
    }
  });

  it("V3 + Dönem Kilidi 31.07 (atlanan ay) ve 31.08 (fiş ayı da): sayılar AYNEN; Eylül ön izlemesi kilit dışında", async () => {
    try {
      for (const until of ["2026-07-31", "2026-08-31"]) {
        await lockPeriod(h.api, until);
        const got = [];
        for (const m of ["2026-07", "2026-08", "2026-09"]) {
          const r = await h.report("001", monthRange(m), `V3 ${m} (kilit ${until})`);
          noChainNotes(r, `V3 ${m} (kilit ${until})`);
          got.push(r.three);
        }
        assert.deepEqual(got, [[0, 0, 0], [0, 20000, 0], [0, 50000, 0]], `kilit ${until}: Temmuz 0, Ağustos 200 = fiş, Eylül 500`);
        const p = await h.preview("001", "2026-09");
        assert.ok(!p.blocks.some(text => /kapanmış dönemde/.test(text)), `kilit ${until}: Eylül kilit dışında`);
      }
    } finally {
      await lockPeriod(h.api, "");
    }
  });

  it("V6: Temmuz 0 / 0 / 0 (taban 700); Ağustos 0 / 700 / 0 = fiş (taban 200; satır 'Mahsup Fişi ile Bugünkü İndirilecek KDV Farkı (Şubat 2026)' 500); Eylül 0 / 200 / 0 = ön izleme; Bu Yıl 3.300", async () => {
    const jul = await h.report("002", monthRange("2026-07"), "V6 Temmuz");
    assert.deepEqual(jul.three, [0, 0, 0], `V6 Temmuz 0 / 0 / 0 ${JSON.stringify(jul.data.summary)}`);
    assert.ok(!jul.reduction.length, "V6 Temmuz'da azalış satırı yok");
    const aug = await h.report("002", monthRange("2026-08"), "V6 Ağustos");
    assert.deepEqual(aug.three, fis.aug2, `V6 Ağustos raporu = fiş 0 / 700 / 0 ${JSON.stringify(aug.data.summary)}`);
    assert.deepEqual(aug.reduction, [[`${G} (Şubat 2026)`, "500,00 TL"]], "V6 Ağustos özet satırı (fiş birikimin tamamını düşmedi — DÜŞÜK (2) adı AYNEN)");
    noChainNotes(aug, "V6 Ağustos");
    balanced(aug, "V6 Ağustos", 50000);
    await h.sameFiles("002", monthRange("2026-08"), "V6 Ağustos");
    const sep = await h.report("002", monthRange("2026-09"), "V6 Eylül");
    const p = await h.preview("002", "2026-09");
    assert.deepEqual(p.three, [0, 20000, 0], "V6 Eylül ön izlemesi 0 / 200 / 0");
    assert.deepEqual(sep.three, p.three, "V6 Eylül raporu = ön izleme");
    assert.deepEqual(sep.reduction, [[`${R} (Şubat 2026)`, "200,00 TL"]], "V6 Eylül özet satırı 200");
    for (const [query, label] of [[{ preset: "thisYear" }, "V6 Bu Yıl"], [{ preset: "all" }, "V6 Tüm Zamanlar"]]) {
      const r = await h.report("002", query, label);
      assert.deepEqual([r.h391, r.h191, ...r.three], [460000, 130000, 0, 330000, 0], `${label} 3.300`);
      balanced(r, label);
      noChainNotes(r, label);
      assert.ok(!r.lines.some(line => line[0] === "Temmuz 2026"), `${label}: Temmuz satırı yok`);
    }
  });

  it("V3 Ters Kaydet: Ağustos geri alınınca Temmuz azalışı alır (sonrasında fiş yok — AYNEN) → Ağustos yeniden mahsup 700; Temmuz 0, Ağustos 700 = fiş, Eylül 0 = ön izleme", async () => {
    assert.equal(await h.reverse("001", "2026-08"), 200, "Ağustos Ters Kaydet");
    const jul = await h.report("001", monthRange("2026-07"), "T1 Temmuz (geri alındı)");
    const pj = await h.preview("001", "2026-07");
    assert.deepEqual([jul.three, pj.three], [[0, 50000, 0], [0, 50000, 0]], "Temmuz 0 / 500 / 0 = ön izleme (engelsiz)");
    assert.deepEqual((await h.report("001", monthRange("2026-08"), "T1 Ağustos (mahsupsuz)")).three, [0, 20000, 0], "Ağustos mahsupsuz 200");
    assert.deepEqual(await h.offset("001", "2026-08"), [0, 70000, 0], "Ağustos yeniden mahsup: 700 (azalışı düşer)");
    const got = [];
    for (const m of ["2026-07", "2026-08", "2026-09"]) got.push((await h.report("001", monthRange(m), `T1 ${m}`)).three);
    assert.deepEqual(got, [[0, 0, 0], [0, 70000, 0], [0, 0, 0]], "yeniden: Temmuz 0, Ağustos 700 = fiş, Eylül 0");
    assert.deepEqual((await h.preview("001", "2026-09")).three, [0, 0, 0], "Eylül ön izlemesi 0");
    assert.deepEqual(await h.ledger("001", "2026-08-31"), { 190: 0, 191: 0, 391: 0, 360: -330000 }, "mizan 360 alacak 3.300");
  });
});

describe("2.5.2 KDV-7 tur 2 — S-KDV7-1 = B: iki ardışık kayıtsız ay + fişten sonra azalış; sonrasında hiç fiş olmayan atlanan ay (AYNEN); bugün 03.09.2026", () => {
  let h;
  const fis = {};
  before(async () => {
    h = await program("2026-09-03T12:00:00+03:00", "KA");
    // 001: Ocak satış 2.000 / alış 1.000, Şubat 1.000 / 500 (İptal Et), Mart–Nisan kayıtsız, Mayıs satış 200; Ocak, Şubat, Mayıs mahsup; SONRA Şubat alışı İptal Et.
    await h.sell("001", "2026-01-05", 10000);
    await h.buy("001", "2026-01-10", 5000);
    await h.sell("001", "2026-02-05", 5000);
    const sb = await h.buy("001", "2026-02-10", 2500);
    await h.sell("001", "2026-05-05", 1000);
    for (const m of ["2026-01", "2026-02", "2026-05"]) fis[m] = await h.offset("001", m);
    await h.cancel("001", sb);
    // 002: ortak veri; Ocak–Haziran mahsup, Şubat alışı İptal Et; Temmuz kayıtsız, Ağustos KDV'li mahsupsuz — atlanan aydan sonra fiş YOK.
    const sb2 = await standard(h, "002");
    for (const m of FIRST_SIX) await h.offset("002", m);
    await h.cancel("002", sb2);
  });
  after(() => h?.close());

  it("001: Mart ve Nisan 0 / 0 / 0 (taban Mart 500); Mayıs 0 / 200 / 0 = fiş, not yok; Haziran 0 / 500 / 0 = Haziran ön izlemesi; Bu Yıl 2.200 = 391 3.200 − 191 1.000", async () => {
    assert.deepEqual(["2026-01", "2026-02", "2026-05"].map(m => fis[m]), [[0, 100000, 0], [0, 50000, 0], [0, 20000, 0]], "fişler Ocak 1.000, Şubat 500, Mayıs 200");
    for (const m of ["2026-03", "2026-04"]) {
      const r = await h.report("001", monthRange(m), `A2 ${m}`);
      assert.deepEqual(r.three, [0, 0, 0], `A2 ${m} kayıtsız (sonrasında Mayıs fişi) 0 / 0 / 0 ${JSON.stringify(r.data.summary)}`);
      assert.ok(!r.reduction.length, `A2 ${m} azalış satırı yok`);
    }
    const may = await h.report("001", monthRange("2026-05"), "A2 Mayıs");
    assert.deepEqual(may.three, fis["2026-05"], "A2 Mayıs raporu = fiş 200");
    noChainNotes(may, "A2 Mayıs");
    const jun = await h.report("001", monthRange("2026-06"), "A2 Haziran");
    const p = await h.preview("001", "2026-06");
    assert.deepEqual([jun.three, p.three], [[0, 50000, 0], [0, 50000, 0]], "A2 Haziran raporu = ön izleme 0 / 500 / 0 (son fişten sonraki ilk ay)");
    assert.deepEqual(jun.reduction, [[`${R} (Şubat 2026)`, "500,00 TL"]], "A2 Haziran özet satırı");
    const year = await h.report("001", { preset: "thisYear" }, "A2 Bu Yıl");
    assert.deepEqual([year.h391, year.h191, ...year.three], [320000, 100000, 0, 220000, 0], "A2 Bu Yıl 2.200 (DEĞİŞMEDİ)");
    balanced(year, "A2 Bu Yıl");
    noChainNotes(year, "A2 Bu Yıl");
    assert.deepEqual(await h.ledger("001", "2026-05-31"), { 190: 0, 191: -50000, 391: 0, 360: -170000 }, "A2 mizan 31.05: 360 alacak 1.700 (fişler)");
  });

  it("002 (sonrasında fiş yok — AYNEN): Temmuz 0 / 500 / 0 = Temmuz ön izlemesi (engelsiz); Ağustos 200; Bu Yıl 3.300", async () => {
    const jul = await h.report("002", monthRange("2026-07"), "N1 Temmuz");
    const p = await h.preview("002", "2026-07");
    assert.ok(!p.blocks.some(text => LATER_BLOCK.test(text)), "Temmuz ön izlemesi 'sonraki ay mahsuplu' engelsiz");
    assert.deepEqual([jul.three, p.three], [[0, 50000, 0], [0, 50000, 0]], "N1 Temmuz raporu = ön izleme 500");
    assert.deepEqual(jul.reduction, [[`${R} (Şubat 2026)`, "500,00 TL"]], "N1 Temmuz özet satırı");
    assert.deepEqual((await h.report("002", monthRange("2026-08"), "N1 Ağustos")).three, [0, 20000, 0], "N1 Ağustos 200");
    const year = await h.report("002", { preset: "thisYear" }, "N1 Bu Yıl");
    assert.deepEqual([year.h391, year.h191, ...year.three], [460000, 130000, 0, 330000, 0], "N1 Bu Yıl 3.300");
    balanced(year, "N1 Bu Yıl");
  });
});

describe("2.5.2 KDV-7 tur 2 — S-KDV7-1 = B yıl dönümü: Aralık 2026 kayıtsız, Ocak 2027 mahsup, SONRA Ekim alışı İptal Et (bugün 03.02.2027)", () => {
  let h;
  const fis = {};
  before(async () => {
    h = await program("2027-02-03T12:00:00+03:00", "YD");
    await h.sell("001", "2026-10-05", 5000);
    const eb = await h.buy("001", "2026-10-10", 2500);
    await h.sell("001", "2026-11-05", 2000);
    await h.sell("001", "2027-01-05", 1000);
    for (const m of ["2026-10", "2026-11", "2027-01"]) fis[m] = await h.offset("001", m);
    await h.cancel("001", eb);
  });
  after(() => h?.close());

  // 2.5.3 P2 (KB2-1 = A: Ekim 2026'nın düşülmemiş azalışı 2027'nin Aralık dışı mahsubuna KATILMAZ; 2026'nın son fişi (Kasım — Aralık mahsupsuz ve hareketsiz) yeniden yapılarak
  // 2026'da düşülür → Kasım 'güncel değil', KDV Özeti'nde bugünkü hesaptan 900 — S-M1K3-1 = A). Önce: Şubat 2027 500 + özet satırı (Ekim 2026), Bu Yıl (2027) 700, 2026 yılı 900;
  // sonra: Şubat 2027 0 / 0 / 0 (satır yok), Bu Yıl (2027) 200, 2026 yılı 1.400; Tüm Zamanlar 1.600 ve mizan AYNEN.
  it("Aralık 0 / 0 / 0; Ocak 2027 0 / 200 / 0 = fiş, not yok; Şubat 2027 0 / 0 / 0 = ön izleme (KB2-1 = A); Bu Yıl (2027) 200; 2026 yılı 1.400 (Kasım 'güncel değil'); Tüm Zamanlar 1.600 (DEĞİŞMEDİ)", async () => {
    assert.deepEqual(["2026-10", "2026-11", "2027-01"].map(m => fis[m]), [[0, 50000, 0], [0, 40000, 0], [0, 20000, 0]], "fişler Ekim 500, Kasım 400, Ocak 200");
    const dec = await h.report("001", monthRange("2026-12"), "Y1 Aralık");
    assert.deepEqual(dec.three, [0, 0, 0], `Y1 Aralık (kayıtsız; sonrasında Ocak 2027 fişi) 0 / 0 / 0 ${JSON.stringify(dec.data.summary)}`);
    const jan = await h.report("001", monthRange("2027-01"), "Y1 Ocak 2027");
    assert.deepEqual(jan.three, fis["2027-01"], "Y1 Ocak 2027 raporu = fiş 200");
    noChainNotes(jan, "Y1 Ocak 2027");
    const feb = await h.report("001", monthRange("2027-02"), "Y1 Şubat 2027");
    const p = await h.preview("001", "2027-02");
    assert.deepEqual([feb.three, p.three], [[0, 0, 0], [0, 0, 0]], "Y1 Şubat 2027 raporu = ön izleme 0 (önce 500 — azalış yılı geçmez)");
    assert.deepEqual(feb.reduction, [], "Y1 Şubat 2027 özet satırı yok (önce '(Ekim 2026)' 500)");
    const year = await h.report("001", { preset: "thisYear" }, "Y1 Bu Yıl (2027)");
    assert.deepEqual([year.h391, year.h191, ...year.three], [20000, 0, 0, 20000, 0], `Y1 Bu Yıl (2027) Ödenecek 200 = Ocak 200 (önce 700) ${JSON.stringify(year.data.summary)}`);
    balanced(year, "Y1 Bu Yıl (2027)");
    noChainNotes(year, "Y1 Bu Yıl (2027)");
    const y2026 = await h.report("001", { from: "2026-01-01", to: "2026-12-31" }, "Y1 2026 yılı");
    assert.deepEqual([y2026.h391, y2026.h191, ...y2026.three], [140000, 0, 0, 140000, 0], `Y1 2026 yılı Ödenecek 1.400 = Ekim 500 (fiş) + Kasım 900 (bugünkü hesap; önce 900 = fişler) ${JSON.stringify(y2026.data.summary)}`);
    balanced(y2026, "Y1 2026 yılı");
    assert.ok(String(y2026.summary["Mahsuptan Sonra Değişen Ay"] || "").includes("Kasım 2026 (mahsup fişi güncel değil"), `Kasım 'güncel değil' notu ${JSON.stringify(y2026.data.summary)}`);
    noChainNotes(y2026, "Y1 2026 yılı");
    const all = await h.report("001", { preset: "all" }, "Y1 Tüm Zamanlar");
    assert.deepEqual([all.h391, all.h191, ...all.three], [160000, 0, 0, 160000, 0], "Y1 Tüm Zamanlar 1.600 = 391 − 191");
    balanced(all, "Y1 Tüm Zamanlar");
    noChainNotes(all, "Y1 Tüm Zamanlar");
    await h.sameFiles("001", { preset: "thisYear" }, "Y1 Bu Yıl (2027)");
    assert.equal((await h.ledger("001", "2026-12-31"))["360"], -90000, "Y1 mizan 31.12.2026: 360 alacak 900");
  });
});

describe("2.5.2 KDV-7 tur 2 — S-KDV7-1 = B ayın son günü (31.08): Temmuz kayıtsız, Ağustos 31.08'de mahsup, SONRA Şubat alışı İptal Et", () => {
  let h;
  const fis = {};
  before(async () => {
    h = await program("2026-08-31T12:00:00+03:00", "SB");
    const sb = await standard(h, "001");
    for (const m of FIRST_SIX) await h.offset("001", m);
    fis.aug = await h.offset("001", "2026-08");
    await h.cancel("001", sb);
  });
  after(() => h?.close());

  it("31.08: Temmuz 0 / 0 / 0 (taban 500); Bu Ay (Ağustos) 200 = fiş + 'Düşülecek Ay' notu; Bu Yıl 3.300 (Eylül satırları); Tüm Zamanlar 2.800 + not (taban 3.300, not yok)", async () => {
    assert.deepEqual(fis.aug, [0, 20000, 0], "Ağustos fişi 200 (31.08)");
    assert.deepEqual((await h.report("001", monthRange("2026-07"), "S1 Temmuz")).three, [0, 0, 0], "S1 Temmuz 0 / 0 / 0");
    const aug = await h.report("001", { preset: "thisMonth" }, "S1 Bu Ay (Ağustos)");
    assert.deepEqual(aug.three, [0, 20000, 0], "S1 Ağustos = fiş 200");
    noChainNotes(aug, "S1 Ağustos");
    assert.ok(String(aug.summary[LATER]).startsWith("Eylül 2026: 500,00 TL (Şubat 2026) ") && String(aug.summary[LATER]).endsWith("bu ayın ödenecek ve devreden KDV'sine girmedi)"), `S1 Bu Ay notu ${JSON.stringify(aug.data.summary)}`);
    const year = await h.report("001", { preset: "thisYear" }, "S1 Bu Yıl");
    assert.deepEqual([year.h391, year.h191, ...year.three], [460000, 130000, 0, 330000, 0], "S1 Bu Yıl 3.300");
    assert.deepEqual(year.lines.filter(line => line[0] === "Eylül 2026"), [["Eylül 2026", `${R} (Şubat 2026)`, 50000], ["Eylül 2026", "Ödenecek KDV", 50000]], "S1 Bu Yıl Eylül satırları");
    noChainNotes(year, "S1 Bu Yıl");
    const all = await h.report("001", { preset: "all" }, "S1 Tüm Zamanlar (31.08)");
    assert.deepEqual(all.three, [0, 280000, 0], `S1 Tüm Zamanlar (bugüne kadar) 2.800 = fişler ${JSON.stringify(all.data.summary)}`);
    assert.equal(all.summary[LATER], "Eylül 2026: 500,00 TL (Şubat 2026) (mahsubu kesilmiş aylardan sonra girilen, İndirilecek KDV'yi azaltan kayıtlar sonraki ayın mahsubunda düşülür; bu aralığın ödenecek ve devreden KDV'sine girmedi)", "S1 Tüm Zamanlar notu");
    noChainNotes(all, "S1 Tüm Zamanlar");
    await h.sameFiles("001", { preset: "all" }, "S1 Tüm Zamanlar (31.08)");
    assert.deepEqual((await h.preview("001", "2026-09")).three, [0, 50000, 0], "S1 Eylül ön izlemesi 500");
  });

  it("ertesi gün (01.09): Bu Yıl ve Tüm Zamanlar 3.300, Eylül 500, not yok", async () => {
    h.ctx.server.clock.set("2026-09-01T09:00:00+03:00");
    for (const [query, label] of [[{ preset: "thisYear" }, "S1 Bu Yıl (01.09)"], [{ preset: "all" }, "S1 Tüm Zamanlar (01.09)"]]) {
      const r = await h.report("001", query, label);
      assert.deepEqual(r.three, [0, 330000, 0], `${label} 3.300`);
      balanced(r, label);
      noChainNotes(r, label);
      assert.ok(!(LATER in r.summary), `${label}: 'Düşülecek Ay' notu yok`);
    }
  });
});

// 2.5.3 P2 — KDV Özeti zincirinin YIL BİLEN azalış sırası (mutant i yaşıyordu — bu test onu öldürür). KB2-1 = A + KB2-5 = A: önceki yılın (2025) düşülmemiş azalışını yalnız 2026'nın
// Aralık'ı düşer (ayrı, '(Aralık 2025)' adlı satır); Nisan 2026 yalnız kendi yılının azalışını (Mart 2026) düşer ve satırı onunla adlanır. Bugün 03.02.2027: devredilecek yıl 2026 —
// Aralık 2025 fişi yeniden yapılacak sayılmaz. EL HESABI (KDV %20): 2025 Aralık 391 1.000 / 191 500 (fiş 500), alış sonra İptal Et → 2025 azalışı 500; Mart 2026 391 200 / 191 100
// (fiş 100), alış sonra İptal Et → 2026 azalışı 100; Nisan 2026 391 200 ve Aralık 2026 391 200 mahsupsuz. Nisan = 200 + 100 = 300 ('(Mart 2026)'); Aralık 2026 = 200 + 500 = 700
// ('(Aralık 2025)'). DERS 59 — yılı bilmeden eski olandan düşen kod Nisan'ın satırını '(Aralık 2025)', Aralık'ınkini '(Aralık 2025, Mart 2026)' adlandırır (sayılar aynı) → kırmızı.
describe("2.5.3 P2 — KDV Özeti: önceki yılın azalışı yalnız Aralık'ta, yılın kendi azalışı sonraki ayda — azalış satırının adı (yıl bilen sıra)", () => {
  let h;
  before(async () => {
    h = await program("2027-02-03T12:00:00+03:00", "YB");
    await h.sell("001", "2025-12-05", 5000);
    const a25 = await h.buy("001", "2025-12-10", 2500);
    assert.deepEqual(await h.offset("001", "2025-12"), [0, 50000, 0], "Aralık 2025 fişi 500");
    await h.cancel("001", a25);
    await h.sell("001", "2026-03-05", 1000);
    const a26 = await h.buy("001", "2026-03-10", 500);
    assert.deepEqual(await h.offset("001", "2026-03"), [0, 10000, 0], "Mart 2026 fişi 100");
    await h.cancel("001", a26);
    await h.sell("001", "2026-04-05", 1000);
    await h.sell("001", "2026-12-05", 1000);
  });
  after(() => h?.close());

  it("Nisan 2026 300 = 200 + Mart 2026'nın 100'ü (satır '(Mart 2026)'); Aralık 2026 700 = 200 + Aralık 2025'in 500'ü (satır '(Aralık 2025)'); 2026 yılı 1.100 = 391 600 − 191 0 + 500", async () => {
    const year = await h.report("001", { from: "2026-01-01", to: "2026-12-31" }, "YB 2026");
    assert.deepEqual(year.lines.filter(line => line[0] === "Nisan 2026"), [["Nisan 2026", `${R} (Mart 2026)`, 10000], ["Nisan 2026", "Ödenecek KDV", 30000]], `Nisan satırları ${JSON.stringify(year.lines)}`);
    assert.deepEqual(year.lines.filter(line => line[0] === "Aralık 2026"), [["Aralık 2026", `${R} (Aralık 2025)`, 50000], ["Aralık 2026", "Ödenecek KDV", 70000]], `Aralık 2026 satırları ${JSON.stringify(year.lines)}`);
    assert.deepEqual([year.h391, year.h191, ...year.three], [60000, 0, 0, 110000, 0], "2026 yılı Ödenecek 1.100 = Mart 100 (fiş) + Nisan 300 + Aralık 700");
    balanced(year, "YB 2026", 50000);
    assert.deepEqual((await h.preview("001", "2026-04")).three, [0, 30000, 0], "Nisan 2026 ön izlemesi 300 = rapor");
  });
});
