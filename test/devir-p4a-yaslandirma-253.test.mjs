// 2.5.3 P4a — DEVİRLİ YAŞLANDIRMA DİLİMLERİ (B 235, B 236, B 228). KULLANICI KARARI (11.12.2026 19:56 UTC, BM-SORU-46 F-4 = A, AYNEN: "önerilerinin hepsini uygun"):
//   S-BRLD-1 = A — belge günü esas: K'de açık kalan ALIŞTAN İADE belgesi Alacak Yaşlandırma'da belge gününe göre dilimlenir (devirsiz de devirli de);
//   S-BRLD-2 = A — şüpheli devir satırı kalemlere bölünür (devir, Devri Yenile, Devir Raporu): devirli yaşlandırma = devirsiz.
// KÂHİN (ders 5 / 40): programın DEVİRSİZ dosyası (aynı veri, programın API'sinden; Dönem Kilidi K) + kullanıcı kararı + elle yazılmış dilimler (rapor günü 05.01.2027, sahte saat — ders 13).
// Devirli dosya programın KENDİ takaslı devriyle (fixtures/devir-d4a-yeni-yil.mjs devirliKur). Sayılar yanıt gövdesinden ve veri tabanından (ders 3, 12). İki TZ'de koşulur.
// TABANDA BEKLENEN KIRMIZI (t253-p2-brl): (1) devirsiz alıştan iade 'Vadesi Gelmemiş' 120 (beklenen '1–30 Gün'); (2) devirli şüpheli 90+ 1.500 / 31–60 500 (beklenen 1.000 / 1.000);
// (3) faturalı şüpheli devirlide 'Faturasız Alacak' sütununda (beklenen boş).
// DERS 59 — hangi yanlış kod bu testi geçerdi? (raporda DERS 59 TABLOSU)
//   · İadeyi rapor gününe bırakan kod (eski): T1 'Vadesi Gelmemiş' — kırmızı. İadeyi tedarikçinin ÖDEME gününe bırakan kod: T2'de ödeme 20.11 → '31–60' — kırmızı (T1 peşin: hareket yok).
//   · Satıştan iadeyi de 'belge günü' hareketine katan kod: M2'nin dilimi 61–90 → 1–30 olurdu — kırmızı. Satış faturasını harekete katan kod: M1 / M2 Faturasız sütunu dolar — kırmızı.
//   · Şüpheliyi EN ESKİ kaleme yığan (eski): D1 90+ 1.500; D3 90+ 1.100 — kırmızı. EN YENİ kaleme yığan: D1 31–60 1.500+; D3 61–90 1.700 — kırmızı.
//   · ORANTILI dağıtan: D1 750 / 750 → 90+ 750; D3 700 / 700 → 90+ 400 — kırmızı. Kalem payını faturasız sayan: D2 / D3 'Faturasız' dolu — kırmızı.
import "./fixtures/surec-saati-sabah.mjs";
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { boot, must } from "./banka-210-ortak.mjs";
import { K, NOW } from "./fixtures/devir-d4b1-ortak.mjs";
import { devirliKur } from "./fixtures/devir-d4a-yeni-yil.mjs";
import { hesapMizani } from "./fixtures/devir-d4a9-ortak.mjs";
import { removeTestDir } from "./helpers.mjs";

const tracked = [];
after(async () => {
  for (const side of tracked) {
    await (side.server.app?.close?.() ?? side.server.close?.())?.catch?.(() => {});
    if (side.root) removeTestDir(side.root);
    else if (side.server.root) removeTestDir(side.server.root);
  }
});
const open = { cash: [], cheques: [], endorse: [], rest: "open" };
const inv = (api, label, body) => must(label, api.post("/api/workspace/invoices", { payment: open, force: true, cashForce: true, ...body }));
const cari = async (api, name, type = "customer") => (await must(name, api.post("/api/workspace/accounts", { name, type, registeredOn: "2026-01-01" }))).id;
const hizmet = (unitPrice, qty = 1) => [{ name: "Hizmet", qty, unitPrice, discountRate: 0, vatRate: 0 }];

export async function veri(api) {
  const ids = {};
  await must("kasa açılış", api.post("/api/workspace/cash/opening", { amount: "10000", date: "2026-01-01" }));
  // Cariler. Madde 1 (B 235): T1 — girdinin örneği: alış peşin ödenmiş (faturasız hareket yok), 16.12.2026 açık alıştan iade 120. T2 — KAPANMIŞ iade (ders 59): alış 1.000 (10.11) bağsız
  // ödeme 1.000 (20.11), iade 200 (16.12) programın borç sırasında asıl faturaya netleşir, açık kalan ödemenin fazlası (20.11) → '31–60' (devirsiz = devirli, eski = yeni; iadeyi tam tutarıyla
  // belge gününe koyan yanlış kod '1–30' verir). T3 — ikinci veri: avans ödemesi 300 (15.11) + peşin alışın açık iadesi 100 (18.12) → '31–60' 300 + '1–30' 100 (eski kod: hepsi ödemenin
  // gününden '31–60' 400). Komşular (dilimi DEĞİŞMEZ): M1 açık satış faturası (vade 20.11 → 31–60); M2 satış (10.10) + satıştan iade 20.12 (asıl
  // faturayı küçültür; 700 → 61–90); M3 Borç Yaz 400 (01.09) + tahsilat 100 → 90+ 300. Madde 2 (B 236): D1 — girdinin örneği (faturasız): Borç Yaz 1.000 (20.08) + 1.000 (20.11), şüpheli
  // 1.500 (10.12). D2 — aynı örnek FATURALI (madde 3 / B 228). D3 — ikinci veri (ders 59): üç fatura (15.07 / 20.10 / 25.11), şüpheli 1.400 (05.12; birini tam, birini 400 kısmen) +
  // K'den sonra bağsız tahsilat 300 (kSonrasi).
  for (const [key, ad, type] of [["T1", ADLAR.T1, "supplier"], ["T2", ADLAR.T2, "supplier"], ["T3", ADLAR.T3, "supplier"], ["M1", ADLAR.M1], ["M2", ADLAR.M2], ["M3", ADLAR.M3], ["D1", ADLAR.D1], ["D2", ADLAR.D2], ["D3", ADLAR.D3]]) ids[key] = await cari(api, ad, type);
  const line0 = async id => (await must("fatura oku", api.get(`/api/workspace/invoices/${id}`))).lines[0].id;
  // Satış serisindeki belgeler tarih sırasıyla (numara ↔ tarih sırası).
  await inv(api, "D3 satış 1", { kind: "sale", accountId: ids.D3, issueDate: "2026-07-15", lines: hizmet(1000), payment: { ...open, dueDate: "2026-07-15" } });
  await must("D1 Borç Yaz 1", api.post(`/api/workspace/accounts/${ids.D1}/entries`, { kind: "debt", amount: "1000", date: "2026-08-20", note: "Borç Dekontu", similarOk: true }));
  await inv(api, "D2 satış 1", { kind: "sale", accountId: ids.D2, issueDate: "2026-08-20", lines: hizmet(1000), payment: { ...open, dueDate: "2026-08-20" } });
  await must("M3 Borç Yaz", api.post(`/api/workspace/accounts/${ids.M3}/entries`, { kind: "debt", amount: "400", date: "2026-09-01", note: "Borç Dekontu", similarOk: true }));
  const s2 = await inv(api, "M2 satış", { kind: "sale", accountId: ids.M2, issueDate: "2026-10-10", lines: hizmet(100, 8), payment: { ...open, dueDate: "2026-10-10" } });
  await inv(api, "D3 satış 2", { kind: "sale", accountId: ids.D3, issueDate: "2026-10-20", lines: hizmet(1000), payment: { ...open, dueDate: "2026-10-20" } });
  await inv(api, "M1 satış", { kind: "sale", accountId: ids.M1, issueDate: "2026-11-01", lines: hizmet(500), payment: { ...open, dueDate: "2026-11-20" } });
  const a2 = await inv(api, "T2 alış", { kind: "purchase", accountId: ids.T2, number: "AL-P4A-2", issueDate: "2026-11-10", lines: hizmet(100, 10) });
  await must("D1 Borç Yaz 2", api.post(`/api/workspace/accounts/${ids.D1}/entries`, { kind: "debt", amount: "1000", date: "2026-11-20", note: "Borç Dekontu 2", similarOk: true }));
  await inv(api, "D2 satış 2", { kind: "sale", accountId: ids.D2, issueDate: "2026-11-20", lines: hizmet(1000), payment: { ...open, dueDate: "2026-11-20" } });
  await must("T2 bağsız ödeme", api.post(`/api/workspace/accounts/${ids.T2}/entries`, { kind: "out", amount: "1000", date: "2026-11-20", method: "cash", cashForce: true }));
  await must("T3 avans ödemesi", api.post(`/api/workspace/accounts/${ids.T3}/entries`, { kind: "out", amount: "300", date: "2026-11-15", method: "cash", cashForce: true }));
  await inv(api, "D3 satış 3", { kind: "sale", accountId: ids.D3, issueDate: "2026-11-25", lines: hizmet(1000), payment: { ...open, dueDate: "2026-11-25" } });
  const a1 = await inv(api, "T1 alış", { kind: "purchase", accountId: ids.T1, number: "AL-P4A-1", issueDate: "2026-12-01", lines: hizmet(120, 10), payment: { cash: [{ amount: 1200, method: "cash" }], cheques: [], endorse: [], rest: "open" } });
  const a3 = await inv(api, "T3 alış", { kind: "purchase", accountId: ids.T3, number: "AL-P4A-3", issueDate: "2026-12-01", lines: hizmet(100, 5), payment: { cash: [{ amount: 500, method: "cash" }], cheques: [], endorse: [], rest: "open" } });
  await must("M3 tahsilat", api.post(`/api/workspace/accounts/${ids.M3}/entries`, { kind: "in", amount: "100", date: "2026-12-01", method: "cash", cashForce: true }));
  await must("D3 şüpheli", api.post(`/api/workspace/accounts/${ids.D3}/doubtful`, { amount: "1400", date: "2026-12-05", reason: "lawsuit", note: "Dava" }));
  await must("D1 şüpheli", api.post(`/api/workspace/accounts/${ids.D1}/doubtful`, { amount: "1500", date: "2026-12-10", reason: "lawsuit", note: "Dava" }));
  await must("D2 şüpheli", api.post(`/api/workspace/accounts/${ids.D2}/doubtful`, { amount: "1500", date: "2026-12-10", reason: "lawsuit", note: "Dava" }));
  await inv(api, "T1 alıştan iade", { kind: "purchase_return", accountId: ids.T1, originalId: a1.id, issueDate: "2026-12-16", lines: [{ originLineId: await line0(a1.id), qty: 1 }] });
  await inv(api, "T2 alıştan iade", { kind: "purchase_return", accountId: ids.T2, originalId: a2.id, issueDate: "2026-12-16", lines: [{ originLineId: await line0(a2.id), qty: 2 }] });
  await inv(api, "T3 alıştan iade", { kind: "purchase_return", accountId: ids.T3, originalId: a3.id, issueDate: "2026-12-18", lines: [{ originLineId: await line0(a3.id), qty: 1 }] });
  await inv(api, "M2 satıştan iade", { kind: "sale_return", accountId: ids.M2, originalId: s2.id, issueDate: "2026-12-20", lines: [{ originLineId: await line0(s2.id), qty: 1 }] });
  return ids;
}
export const ADLAR = { T1: "İade Tedarikçisi Peşin", T2: "İade Tedarikçisi Bağsız", T3: "İade Tedarikçisi Avanslı", M1: "Açık Satış Müşterisi", M2: "Satıştan İade Müşterisi", M3: "Borç Yaz Müşterisi", D1: "Şüpheli İki Borç", D2: "Şüpheli İki Fatura", D3: "Şüpheli Üç Fatura" };
// K'den sonra (yeni yılda) iki dosyaya AYNI işlem.
export async function kSonrasi(api, ids) {
  await must("D3 K sonrası tahsilat", api.post(`/api/workspace/accounts/${ids.D3}/entries`, { kind: "in", amount: "300", date: "2027-01-03", method: "cash", cashForce: true }));
}
export async function oku(side, ids) {
  const ay = await must("Alacak Yaşlandırma", side.api.get("/api/workspace/report-center/alacak-yaslandirma"));
  const col = name => ay.headers.indexOf(name);
  const satir = {};
  for (const [key, ad] of Object.entries(ADLAR)) {
    const row = ay.rows.find(r => r[0] === ad);
    satir[key] = row ? Object.fromEntries(ay.headers.map((h, i) => [h, row[i]])) : null;
  }
  const kart = {};
  for (const key of Object.keys(ids)) {
    const card = await must("kart", side.api.get(`/api/workspace/accounts/${ids[key]}`));
    kart[key] = [Math.round(Number(card.totals?.balance ?? card.balance) * 100), Math.round(Number(card.totals?.overdueDebt) * 100)];
  }
  return { satir, ozet: ay.summary, kart, col };
}
const tracked2 = tracked;
export async function kur() {
  const side = await boot({ now: NOW });
  tracked2.push(side);
  const ids = await veri(side.api);
  const devirli = await devirliKur(side, { K, now: NOW });
  tracked2.push(devirli);
  await must("Dönem Kilidi K", side.api.put("/api/admin/period-lock", { lockedUntil: K, force: true }));
  return { devirsiz: side, devirli, ids };
}

// Yaşlandırma satırı → [Vadesi Gelmemiş, 1–30, 31–60, 61–90, 90+, Faturasız, Şüpheli, Toplam] kuruş ('' → 0).
const SUTUN = ["Vadesi Gelmemiş", "1–30 Gün", "31–60 Gün", "61–90 Gün", "90+ Gün", "Faturasız Alacak (dilimlere dahil)", "Şüpheli Alacak (dilimlere dahil)", "Toplam"];
const kurus = cell => {
  const text = String(cell ?? "").replace(/\s*TL$/, "").replaceAll(".", "").replace(",", ".");
  return text ? Math.round(Number(text) * 100) : 0;
};
export const dilim = row => SUTUN.map(h => kurus(row?.[h]));
const TL = n => n * 100;
// ELLE (kâhin: kullanıcı kararı + belge / kalem günü; rapor günü 05.01.2027): [VG, 1–30, 31–60, 61–90, 90+, Faturasız, Şüpheli, Toplam].
export const BEKLENEN = {
  T1: [0, 120, 0, 0, 0, 120, 0, 120], // 16.12 iade → 20 gün (madde 1; girdinin örneği)
  T2: [0, 0, 200, 0, 0, 200, 0, 200], // kapanmış iade: açık kalan ödemenin fazlası 20.11 → 46 gün
  T3: [0, 100, 300, 0, 0, 400, 0, 400], // avans 15.11 (51 gün) + açık iade 18.12 (18 gün)
  M1: [0, 0, 500, 0, 0, 0, 0, 500], // komşu: satış vadesi 20.11
  M2: [0, 0, 0, 700, 0, 0, 0, 700], // komşu: satış 10.10 − satıştan iade
  M3: [0, 0, 0, 0, 300, 300, 0, 300], // komşu: Borç Yaz 01.09 − tahsilat
  D1: [0, 0, 1000, 0, 1000, 2000, 1500, 2000], // madde 2 girdinin örneği: 20.08 → 90+, 20.11 → 31–60
  D2: [0, 0, 1000, 0, 1000, 0, 1500, 2000], // madde 3: faturalı şüpheli Faturasız sütununda YOK
  D3: [0, 0, 1000, 1000, 1000, 0, 1400, 3000], // ikinci veri: 15.07 / 20.10 / 25.11
};
const ADLAR_SIRA = Object.keys(ADLAR);
const tablo = satir => Object.fromEntries(ADLAR_SIRA.map(key => [key, dilim(satir[key]).map(v => v / 100)]));

describe("2.5.3 P4a — devirli Alacak Yaşlandırma = devirsiz (B 235 iade belge günü, B 236 şüpheli kalemlere bölünür, B 228 Faturasız sütunu)", () => {
  let devirsiz;
  let devirli;
  let bakiye;
  let ids;
  let once;
  before(async () => {
    devirsiz = await boot({ now: NOW });
    tracked.push(devirsiz);
    ids = await veri(devirsiz.api);
    devirli = await devirliKur(devirsiz, { K, now: NOW });
    tracked.push(devirli);
    bakiye = await devirliKur(devirsiz, { K, option: "sadece-bakiye", now: NOW });
    tracked.push(bakiye);
    await must("Dönem Kilidi K", devirsiz.api.put("/api/admin/period-lock", { lockedUntil: K, force: true }));
    once = { devirsiz: await oku(devirsiz, ids), devirli: await oku(devirli, ids), bakiye: await oku(bakiye, ids) };
    console.log("# P4a devirsiz", JSON.stringify(tablo(once.devirsiz.satir)));
    console.log("# P4a devirli", JSON.stringify(tablo(once.devirli.satir)));
  });

  it("devirsiz dosya elle yazılmış dilimlerde (madde 1: alıştan iade belge gününden; komşular değişmez)", () => {
    for (const key of ADLAR_SIRA) {
      assert.ok(once.devirsiz.satir[key], `${key} satırı var`);
      assert.deepEqual(dilim(once.devirsiz.satir[key]), BEKLENEN[key].map(TL), `devirsiz ${key} ${ADLAR[key]}`);
    }
  });
  for (const [ad, key] of [["borç / alacak devri", "devirli"], ["yalnız bakiye devri", "bakiye"]]) {
    it(`devirli (${ad}) satırlar, özet ve cari kartı devirsizle BİREBİR (madde 1, 2, 3)`, () => {
      // Önce elle yazılmış dilimler (kırmızının nedeni okunsun — ders 38), sonra bütün sütunlar devirsizle.
      for (const k of ADLAR_SIRA) assert.deepEqual(dilim(once[key].satir[k]), BEKLENEN[k].map(TL), `${ad} ${k} ${ADLAR[k]} dilimleri`);
      for (const k of ADLAR_SIRA) assert.deepEqual(once[key].satir[k], once.devirsiz.satir[k], `${ad} ${k} bütün sütunlar`);
      assert.deepEqual(once[key].ozet, once.devirsiz.ozet, `${ad} özet`);
      assert.deepEqual(once[key].kart, once.devirsiz.kart, `${ad} cari kartı bakiye / gecikmiş`);
    });
  }
  it("madde 3 (B 228): faturalı şüphelinin payı devirli dosyada 'Faturasız Alacak' sütununda YOK (devirsiz gibi boş); faturasız şüpheli sütunda kalır", () => {
    const fz = (key, k) => dilim(once[key].satir[k])[5];
    for (const key of ["devirli", "bakiye"]) {
      assert.deepEqual([fz(key, "D2"), fz(key, "D3")], [0, 0], `${key}: faturalı şüpheli`);
      assert.equal(fz(key, "D1"), TL(2000), `${key}: faturasız şüpheli`);
    }
  });
  it("devirli veri tabanı: şüpheli devir satırı kalemlere bölünmüş (pay sırası programın kendi kalem payından); toplam = şüpheli kalan", () => {
    const parca = id => devirli.store.all("SELECT id, amount, due_date AS vade FROM account_entries WHERE id LIKE 'devir-%-supheli-%' AND account_id = ? ORDER BY id", id)
      .map(r => [r.id.replace(/^devir-\d{4}-supheli-[^:]+/, ""), Math.round(r.amount * 100) / 100, r.vade]);
    assert.deepEqual(parca(ids.D1), [[":1f", 1000, "2026-08-20"], [":2f", 500, "2026-11-20"]], "D1 faturasız kalemler");
    assert.deepEqual(parca(ids.D2), [[":1k", 1000, "2026-08-20"], [":2k", 500, "2026-11-20"]], "D2 fatura kalemleri");
    assert.deepEqual(parca(ids.D3), [[":1k", 1000, "2026-07-15"], [":2k", 400, "2026-10-20"]], "D3 birini tam, birini kısmen");
    for (const k of ["M1", "M2", "M3", "T1", "T2", "T3"]) assert.deepEqual(parca(ids[k]), [], `${k} şüpheli yok`);
  });
  it("Mizan 120 / 128 / 129 ve cari bakiyeleri iki dosyada aynı", async () => {
    const m = async s => {
      const rows = (await hesapMizani(s.api, "2027-01-01", "2027-12-31")).rows;
      return Object.fromEntries(["120", "128", "129"].map(code => [code, rows[code]?.balance ?? null]));
    };
    const a = await m(devirsiz);
    console.log("# P4a mizan", JSON.stringify(a));
    assert.deepEqual(await m(devirli), a, "borç / alacak devri");
    assert.deepEqual(await m(bakiye), a, "yalnız bakiye devri");
  });
  it("K'den sonra bağsız tahsilat (D3 300, 03.01.2027) iki dosyada aynı dilime düşer", async () => {
    for (const s of [devirsiz, devirli, bakiye]) await kSonrasi(s.api, ids);
    const [a, b, c] = [await oku(devirsiz, ids), await oku(devirli, ids), await oku(bakiye, ids)];
    console.log("# P4a D3 sonrası", JSON.stringify(dilim(a.satir.D3).map(v => v / 100)));
    assert.equal(dilim(a.satir.D3)[7], TL(2700));
    for (const k of ADLAR_SIRA) {
      assert.deepEqual(b.satir[k], a.satir[k], `borç / alacak ${k}`);
      assert.deepEqual(c.satir[k], a.satir[k], `yalnız bakiye ${k}`);
    }
    assert.deepEqual(b.ozet, a.ozet);
    assert.deepEqual(c.ozet, a.ozet);
  });
});
