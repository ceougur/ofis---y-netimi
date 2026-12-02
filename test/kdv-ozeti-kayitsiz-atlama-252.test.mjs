// 2.5.2 KDV-7 — KDV Özeti: kayıtsız ay ATLANARAK sonraki ayın mahsubu (aday dar kontrolü ORTA-1 = S-DKA-1; KULLANICI KARARI 28.11 17:30 UTC, AYNEN: "bir sonraki sürümde
//   düzeltilsin 2 bulguda" — öneri A: "kayıtsız ay, sonraki etkin fiş azalışı zaten düşmüşse adım almaz (Temmuz 0, Ağustos 700 = fiş)") + aynı modülün DÜŞÜK (1) (ayın son günü
//   geçici eksiklik) ve DÜŞÜK (2) (azalış satırının adı).
//   KÂHİN (elle — öneri A'nın sayıları ve bu dosyadaki veriden el hesabı; programın kodundan türetilmedi, ders 5). KDV %20. Sahte saat (ders 13). İki şirket (ders 17).
//   Ön izleme / fiş / defter / şema DEĞİŞMEZ (fiş sayıları veri tabanına yazılandan; mizan 360 = fişlerin ödeneceği).
//   Taban (t252-kdv7-taban) kodunda beklenen kırmızı: Temmuz 0 / 500 / 0 (azalış kayıtsız ayda), Ağustos raporu 200 ≠ fiş 700 + 'Zincirle Uyuşmayan Mahsup Fişi' + 'Mahsup
//   Edilmemiş Ay: Temmuz'; 31.08'de Bu Yıl 3.300 (391 − 191 = 3.800), not yok; Haziran satırı 'Önceki Dönem İndirilecek KDV Azalışı (Şubat 2026)' (fiş düşmedi — ayın kendi artışı).
import assert from "node:assert/strict";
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
    cancel: async (tag, id) => must("İptal Et", api.post(amp(`${INV}/${id}/cancel`, q[tag]), { reason: "Hatalı fatura", force: true })),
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

  it("31.12: Bu Yıl (2026) 700, not 'Ocak 2027: 500,00 TL (Kasım 2026)'; Ocak 2027 raporu 0 / 500 / 0 = ön izleme; 01.01.2027 Bu Yıl (2027) 500 + özet satırı (Kasım 2026)", async () => {
    const year = await h.report("001", { preset: "thisYear" }, "Bu Yıl 2026 (31.12)");
    assert.deepEqual([year.h391, year.h191, ...year.three], [120000, 0, 0, 70000, 0], "Bu Yıl 2026 Ödenecek 700 (fişler); 391 − 191 = 1.200");
    assert.ok(String(year.summary[LATER]).startsWith("Ocak 2027: 500,00 TL (Kasım 2026) "), `yıl sonu notu ${JSON.stringify(year.data.summary)}`);
    const jan = await h.report("001", monthRange("2027-01"), "Ocak 2027");
    assert.deepEqual(jan.three, (await h.preview("001", "2027-01")).three, "Ocak 2027 raporu = ön izleme");
    assert.deepEqual(jan.three, [0, 50000, 0], "Ocak 2027 0 / 500 / 0");
    h.ctx.server.clock.set("2027-01-01T09:00:00+03:00");
    const next = await h.report("001", { preset: "thisYear" }, "Bu Yıl 2027 (01.01)");
    assert.deepEqual(next.three, [0, 50000, 0], "Bu Yıl 2027: Ocak 500");
    assert.deepEqual(next.reduction, [[`${R} (Kasım 2026)`, "500,00 TL"]], "aralık öncesinden gelen azalış özette");
    balanced(next, "Bu Yıl 2027", 50000);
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
