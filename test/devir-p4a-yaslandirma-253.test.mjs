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
import { restart } from "./fixtures/devir-d4b2-ortak.mjs";
import { yenileBaslat, yenileBekle } from "./fixtures/d4c2-yenile-ortak.mjs";
import { bitir001, oturumOf } from "./fixtures/d4c3-ortak.mjs";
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
const faturalar = {}; // şüpheli payın fatura kimliği (2.5.4 D1: parça eki `i.<fatura>`)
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
  // 1.500 (10.12). D2 — aynı örnek FATURALI (madde 3 / B 228; ikinci fatura belge 01.11, vade 20.11). D3 — ikinci veri (ders 59): üç fatura (15.07 / 20.10 / 25.11), şüpheli 1.400 (05.12; birini tam, birini 400 kısmen) +
  // K'den sonra bağsız tahsilat 300 (kSonrasi).
  for (const [key, ad, type] of [["T1", ADLAR.T1, "supplier"], ["T2", ADLAR.T2, "supplier"], ["T3", ADLAR.T3, "supplier"], ["M1", ADLAR.M1], ["M2", ADLAR.M2], ["M3", ADLAR.M3], ["D1", ADLAR.D1], ["D2", ADLAR.D2], ["D3", ADLAR.D3]]) ids[key] = await cari(api, ad, type);
  const line0 = async id => (await must("fatura oku", api.get(`/api/workspace/invoices/${id}`))).lines[0].id;
  // Satış serisindeki belgeler tarih sırasıyla (numara ↔ tarih sırası).
  faturalar.D3f1 = (await inv(api, "D3 satış 1", { kind: "sale", accountId: ids.D3, issueDate: "2026-07-15", lines: hizmet(1000), payment: { ...open, dueDate: "2026-07-15" } })).id;
  await must("D1 Borç Yaz 1", api.post(`/api/workspace/accounts/${ids.D1}/entries`, { kind: "debt", amount: "1000", date: "2026-08-20", note: "Borç Dekontu", similarOk: true }));
  faturalar.D2f1 = (await inv(api, "D2 satış 1", { kind: "sale", accountId: ids.D2, issueDate: "2026-08-20", lines: hizmet(1000), payment: { ...open, dueDate: "2026-08-20" } })).id;
  await must("M3 Borç Yaz", api.post(`/api/workspace/accounts/${ids.M3}/entries`, { kind: "debt", amount: "400", date: "2026-09-01", note: "Borç Dekontu", similarOk: true }));
  const s2 = await inv(api, "M2 satış", { kind: "sale", accountId: ids.M2, issueDate: "2026-10-10", lines: hizmet(100, 8), payment: { ...open, dueDate: "2026-10-10" } });
  faturalar.D3f2 = (await inv(api, "D3 satış 2", { kind: "sale", accountId: ids.D3, issueDate: "2026-10-20", lines: hizmet(1000), payment: { ...open, dueDate: "2026-10-20" } })).id;
  await inv(api, "M1 satış", { kind: "sale", accountId: ids.M1, issueDate: "2026-11-01", lines: hizmet(500), payment: { ...open, dueDate: "2026-11-20" } });
  // D2'nin ikinci faturası: belge 01.11, VADE 20.11 (ders 59 — kalem payının günü vade mi belge günü mü: belge günü 65 gün → '61–90', vade 46 gün → '31–60').
  faturalar.D2f2 = (await inv(api, "D2 satış 2", { kind: "sale", accountId: ids.D2, issueDate: "2026-11-01", lines: hizmet(1000), payment: { ...open, dueDate: "2026-11-20" } })).id;
  const a2 = await inv(api, "T2 alış", { kind: "purchase", accountId: ids.T2, number: "AL-P4A-2", issueDate: "2026-11-10", lines: hizmet(100, 10) });
  await must("D1 Borç Yaz 2", api.post(`/api/workspace/accounts/${ids.D1}/entries`, { kind: "debt", amount: "1000", date: "2026-11-20", note: "Borç Dekontu 2", similarOk: true }));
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
  D2: [0, 0, 1000, 0, 1000, 0, 1500, 2000], // madde 3: faturalı şüpheli Faturasız sütununda YOK; ikinci fatura vadesiyle (20.11)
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
    assert.deepEqual(parca(ids.D2), [[`:1i.${faturalar.D2f1}`, 1000, "2026-08-20"], [`:2i.${faturalar.D2f2}`, 500, "2026-11-20"]], "D2 fatura kalemleri (2.5.4 D1: faturası yazılı)");
    assert.deepEqual(parca(ids.D3), [[`:1i.${faturalar.D3f1}`, 1000, "2026-07-15"], [`:2i.${faturalar.D3f2}`, 400, "2026-10-20"]], "D3 birini tam, birini kısmen");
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

// DEVRİ YENİLE + DEVİR RAPORU + İKİNCİ DEVİR (görev: "Devri Yenile ve Devir Raporu aynı kırılımı gösterir; İKİNCİ devir (sonraki yıl) durmaz, kırılım taşınır").
// Düzeltme (yenileme oturumunda; devirsiz eşte devirden önce — d4c2 kâhin düzeni): D1'e Aralık tahsilatı 200 (20.12.2026). Programın kendi kuyruğu şüpheli kalanı ve kalem payını yeniden
// hesaplar; yenilenmiş devirli dosyanın parçaları ve yaşlandırması devirsiz eşle aynı olmalı (ilk devrin parçaları KALMAMALI).
const NOW2 = { time: "2028-01-05T10:00:00+03:00", fixed: true };
const K2 = "2027-12-31";
const parcalar = (store, id) => store.all("SELECT id, amount, due_date AS vade, devir_run AS run FROM account_entries WHERE id LIKE 'devir-%-supheli-%' AND account_id = ? ORDER BY id", id)
  .map(r => [r.id.replace(/^devir-(\d{4})-supheli-[^:]+(?::\d+(?:[kf]|[ti]\.[^:]+))?$/, "$1"), Math.round(r.amount * 100) / 100, r.vade]);
const supheliRapor = data => (data.rapor?.rows || data.rapor?.satirlar || []).filter(r => r.includes("Şüpheli Alacak")).map(r => r.slice(1, 3).join(" | "));
async function devirYap(api, cutoff) {
  const started = await must("ön izleme", api.post("/api/admin/devir/preview", { company: "sirket-001", cutoff, option: "borc-alacak" }));
  let preview;
  for (let i = 0; i < 1200 && !preview; i += 1) {
    const job = await must("ön izleme durumu", api.get(`/api/admin/devir/preview/${started.id}`));
    if (job.state !== "running") preview = job;
    else await new Promise(resolve => setTimeout(resolve, 50));
  }
  assert.equal(preview?.state, "done", JSON.stringify(preview?.error || preview || {}).slice(0, 600));
  const go = await api.post("/api/admin/devir/uygula", { company: "sirket-001", cutoff, option: "borc-alacak", previewId: preview.id });
  assert.equal(go.status, 200, JSON.stringify(go.data).slice(0, 800));
  for (let i = 0; i < 6000; i += 1) {
    const job = (await api.get(`/api/admin/devir/uygula/${go.data.id}`)).data;
    if (job.state !== "running") return job;
    await new Promise(resolve => setTimeout(resolve, 25));
  }
  throw new Error("devir bitmedi");
}

describe("2.5.3 P4a — Devir Raporu ve Devri Yenile aynı kırılımı gösterir", () => {
  let devirsiz;
  let ids;
  let side;
  let ilk;
  before(async () => {
    devirsiz = await boot({ now: NOW });
    tracked.push(devirsiz);
    ids = await veri(devirsiz.api);
    const devirli = await devirliKur(devirsiz, { K, now: NOW });
    tracked.push(devirli);
    side = { server: devirli.server, api: devirli.api };
    ilk = { parca: parcalar(devirli.store, ids.D1), rapor: supheliRapor(await must("Devir Raporu", side.api.get("/api/admin/devir/rapor?company=sirket-001&year=2026"))) };
    await must("devirsiz eşte Aralık düzeltmesi", devirsiz.api.post(`/api/workspace/accounts/${ids.D1}/entries`, { kind: "in", amount: "200", date: "2026-12-20", method: "cash", cashForce: true }));
    await must("Dönem Kilidi K", devirsiz.api.put("/api/admin/period-lock", { lockedUntil: K, force: true }));
  });

  it("ilk devrin Devir Raporu şüpheli satırında kalem kırılımı (veri tabanındaki parçalarla aynı tutar / gün); tutar sütunu kayıt kalanı", () => {
    console.log("# P4a ilk devir", JSON.stringify(ilk));
    assert.deepEqual(ilk.parca, [["2026", 1000, "2026-08-20"], ["2026", 500, "2026-11-20"]]);
    const d1 = ilk.rapor.find(r => r.includes(ADLAR.D1));
    assert.ok(d1, `D1 rapor satırı: ${JSON.stringify(ilk.rapor)}`);
    assert.match(d1, /Kalemler: 1\.000,00 TL \(20\.08\.2026\), 500,00 TL \(20\.11\.2026\)/);
    assert.ok(ilk.rapor.some(r => r.includes(ADLAR.D3) && /Kalemler: 1\.000,00 TL \(15\.07\.2026\), 400,00 TL \(20\.10\.2026\)/.test(r)), JSON.stringify(ilk.rapor));
  });

  it("Devri Yenile (oturumda D1 Aralık tahsilatı 200): yenilenmiş parçalar ve yaşlandırma devirsiz eşle aynı; Devir Raporu aynı kırılım", async () => {
    const job = await yenileBaslat(side.api, "sirket-001");
    await must("oturumda Aralık tahsilatı", side.api.post(oturumOf(`/api/workspace/accounts/${ids.D1}/entries`, "sirket-001", job), { kind: "in", amount: "200", date: "2026-12-20", method: "cash", cashForce: true }));
    const done = await bitir001(side.api, job);
    assert.equal(done.state, "done", JSON.stringify(done.nedenler || done).slice(0, 900));
    side = await restart(side, { now: NOW });
    tracked.push(side);
    const store = side.server.app.store;
    const yeni = parcalar(store, ids.D1);
    const [a, b] = [await oku(devirsiz, ids), await oku(side, ids)];
    const rapor = supheliRapor(await must("Devir Raporu (yenilenmiş)", side.api.get("/api/admin/devir/rapor?company=sirket-001&year=2026")));
    console.log("# P4a yenile", JSON.stringify({ yeni, d1: dilim(a.satir.D1).map(v => v / 100), rapor }));
    assert.notDeepEqual(yeni, ilk.parca, "yenileme parçaları yeniden hesapladı");
    assert.equal(yeni.reduce((t, p) => t + p[1], 0) * 100, dilim(a.satir.D1)[6], "parçaların toplamı = devirsiz şüpheli");
    for (const k of ADLAR_SIRA) assert.deepEqual(b.satir[k], a.satir[k], `yenilenmiş ${k}`);
    assert.deepEqual(b.ozet, a.ozet);
    const d1 = rapor.find(r => r.includes(ADLAR.D1)) || "";
    for (const [, tutar, gun] of yeni.length > 1 ? yeni : []) assert.ok(d1.includes(`${tutar.toLocaleString("tr-TR", { minimumFractionDigits: 2 })} TL (${gun.split("-").reverse().join(".")})`), `rapor ${d1}`);
  });
});

// İKİNCİ DEVİR (31.12.2027; bugün 05.01.2028). BULGU (P4a dışı; eski kodda da — rapor 'KULLANICIYA SORULMALI'): 2026'da dönem kârı / zararı olan dosyada ikinci devir 'Devir Denetimi
// Tutmadı' (Arşiv 590 / 591 = Planın Dönem Sonucu) ile DURUR. Bu yüzden kırılımın taşınması 2026 dönem sonucu SIFIR olan veriyle sınanır: D1 (Borç Yaz 1.000 20.08 + 1.000 20.11, şüpheli
// 1.500) + D3 (üç fatura, şüpheli 1.400) + gelir kadar Aralık kasa gideri (6 / 7 sınıfı net sıfır — programın kendi Mizan'ından okunur).
async function sifirSonucVeri(api) {
  const ids = {};
  await must("kasa açılış", api.post("/api/workspace/cash/opening", { amount: "10000", date: "2026-01-01" }));
  ids.D3 = await cari(api, ADLAR.D3);
  ids.D1 = await cari(api, ADLAR.D1);
  await inv(api, "D3 satış 1", { kind: "sale", accountId: ids.D3, issueDate: "2026-07-15", lines: hizmet(1000), payment: { ...open, dueDate: "2026-07-15" } });
  await must("D1 Borç Yaz 1", api.post(`/api/workspace/accounts/${ids.D1}/entries`, { kind: "debt", amount: "1000", date: "2026-08-20", note: "Borç Dekontu", similarOk: true }));
  await inv(api, "D3 satış 2", { kind: "sale", accountId: ids.D3, issueDate: "2026-10-20", lines: hizmet(1000), payment: { ...open, dueDate: "2026-10-20" } });
  await must("D1 Borç Yaz 2", api.post(`/api/workspace/accounts/${ids.D1}/entries`, { kind: "debt", amount: "1000", date: "2026-11-20", note: "Borç Dekontu 2", similarOk: true }));
  await inv(api, "D3 satış 3", { kind: "sale", accountId: ids.D3, issueDate: "2026-11-25", lines: hizmet(1000), payment: { ...open, dueDate: "2026-11-25" } });
  await must("D3 şüpheli", api.post(`/api/workspace/accounts/${ids.D3}/doubtful`, { amount: "1400", date: "2026-12-05", reason: "lawsuit", note: "Dava" }));
  await must("D1 şüpheli", api.post(`/api/workspace/accounts/${ids.D1}/doubtful`, { amount: "1500", date: "2026-12-10", reason: "lawsuit", note: "Dava" }));
  const rows = (await hesapMizani(api, "2026-01-01", "2026-12-31")).rows;
  const net = Object.entries(rows).filter(([code]) => /^[67]/.test(code)).reduce((t, [, r]) => t + Math.round(Number(r.balance || 0) * 100), 0);
  if (net) await must("Aralık kasa gideri", api.post("/api/workspace/cash", { kind: net < 0 ? "out" : "in", amount: String(Math.abs(net) / 100), date: "2026-12-30", description: "Dönem sonucu sıfırlama" }));
  const sonra = Object.entries((await hesapMizani(api, "2026-01-01", "2026-12-31")).rows).filter(([code]) => /^[67]/.test(code)).reduce((t, [, r]) => t + Math.round(Number(r.balance || 0) * 100), 0);
  return { ids, net, sonra };
}
describe("2.5.3 P4a — ikinci devir: şüpheli kırılımı yıl 3'e taşınır; yaşlandırma devirsiz eşle aynı", () => {
  let devirsiz;
  let ids;
  let side;
  let job;
  let sonuc;
  before(async () => {
    devirsiz = await boot({ now: NOW });
    tracked.push(devirsiz);
    const v = await sifirSonucVeri(devirsiz.api);
    ids = v.ids;
    sonuc = v;
    const devirli = await devirliKur(devirsiz, { K, now: NOW });
    tracked.push(devirli);
    side = await restart({ server: devirli.server, api: devirli.api }, { now: NOW2 });
    tracked.push(side);
    job = await devirYap(side.api, K2);
    if (job.state === "done") {
      side = await restart(side, { now: NOW2 });
      tracked.push(side);
    }
    devirsiz = await restart(devirsiz, { now: NOW2 });
    tracked.push(devirsiz);
    await must("Dönem Kilidi K2", devirsiz.api.put("/api/admin/period-lock", { lockedUntil: K2, force: true }));
  });
  it("ikinci devir durmaz (2026 dönem sonucu sıfır)", () => {
    console.log("# P4a ikinci devir veri", JSON.stringify({ net: sonuc.net, sonra: sonuc.sonra, durum: job.state, neden: (job.nedenler || []).map(n => n.metin || n.neOldu).slice(0, 3) }));
    assert.equal(sonuc.sonra, 0, "2026 6 / 7 sınıfı net sıfır");
    assert.equal(job.state, "done", JSON.stringify(job.nedenler || job.error || job).slice(0, 1200));
  });
  it("yıl 3'te şüpheli parçaları kalem günleriyle (kırılım taşındı); Alacak Yaşlandırma devirli = devirsiz", async () => {
    const store = side.server.app.store;
    const yil3 = key => parcalar(store, ids[key]).filter(p => p[0] === "2027").map(p => [p[1], p[2]]);
    const [a, b] = [await oku(devirsiz, ids), await oku(side, ids)];
    console.log("# P4a ikinci devir", JSON.stringify({ d1: yil3("D1"), d3: yil3("D3"), a: [dilim(a.satir.D1), dilim(a.satir.D3)], b: [dilim(b.satir.D1), dilim(b.satir.D3)] }));
    assert.deepEqual(yil3("D1"), [[1000, "2026-08-20"], [500, "2026-11-20"]], "D1");
    assert.deepEqual(yil3("D3"), [[1000, "2026-07-15"], [400, "2026-10-20"]], "D3");
    for (const k of ["D1", "D3"]) assert.deepEqual(b.satir[k], a.satir[k], `ikinci devir ${k}`);
    assert.deepEqual(b.ozet, a.ozet);
  });
});

// 2.5.3 P345b (dar kontrol dk-p345 YÜKSEK-1; S-BRLD-2 = A, F-4 = A): TAKSİT KARTINDAKİ şüpheli payı da kalemlere bölünür, her parça kendi TAKSİT VADESİYLE (kartın Kayıt Tarihi DEĞİL).
// Hangi taksitin şüpheli payına girdiği programın KENDİ borç sırasından okunur (test seçmez); beklenen dilimler elle (kalem vadesi → rapor günü 05.01.2027).
// TABANDA BEKLENEN KIRMIZI (t253-p345): S1 devirli 90+ 2.000 / 61–90 0 (tek parça, kartın kayıt günü 01.09.2026; Vade Gecikme 126).
// DERS 59 — hangi yanlış kod bu testi geçerdi? (S1 = girdinin örneği; S2 = ikinci veri: aynı caride kart + fatura, şüpheli payı ikisine yayılıyor)
//   · Kartın KAYIT gününü alan (eski): S1 90+ 2.000 / 31–60 1.000 (VG 126); S2 90+ 1.500 / 61–90 1.000 / 31–60 500 (VG 218) — kırmızı.
//   · Bütün kart payını İLK taksitin vadesine koyan: S1 90+ 2.000 / 31–60 1.000 (VG 107 — dilim kırmızı); S2 90+ 1.500 / 61–90 1.000 / 31–60 500 (VG 179) — kırmızı.
//   · SON taksitin vadesine koyan: şüpheli paylı son taksit (mutant M3) S1 61–90 2.000 (VG 77); S2 61–90 1.000 / 31–60 2.000 (VG 77); kartın son taksiti (20.11) S1 31–60 3.000 — kırmızı.
//   · Kaydın bütün payını TEK parçada (en eski kalemin günüyle) birleştiren: S1 90+ 2.000 (ilk taksitle aynı — S1 ayırt edemez); S2 90+ 2.500 / 31–60 500 (fatura payı da 90+'ya) — kırmızı.
//   Ayırt edilemeyen: S1'de 'ilk taksit' ile 'tek parça (en eski gün)' aynı dilimi verir — S2 ayırır (ders 59: ikinci veri).
const ADLAR_T = { S1: "Taksitli Şüpheli", S2: "Taksit ve Fatura Şüpheli" };
export async function taksitVeri(api) {
  const ids = {};
  await must("kasa açılış", api.post("/api/workspace/cash/opening", { amount: "10000", date: "2026-01-01" }));
  for (const key of Object.keys(ADLAR_T)) ids[key] = await cari(api, ADLAR_T[key]);
  // S1 — girdinin örneği: kart 3.000 (Kayıt Tarihi 01.09.2026; taksitler 20.09 / 20.10 / 20.11, 1.000'er), şüpheli 2.000 (10.12.2026).
  const k1 = await must("S1 kart", api.post("/api/workspace/plans", { accountId: ids.S1, name: ADLAR_T.S1, total: "3.000", mode: "auto", count: 3, firstDue: "2026-09-20", registeredOn: "2026-09-01" }));
  ids.S1kart = k1.id || k1.plan?.id;
  // S2 — ikinci veri: kart 2.000 (Kayıt Tarihi 01.06.2026; elle taksitler 10.07 / 25.11, 1.000'er) + satış faturası 1.000 (belge 01.09, vade 20.10); şüpheli 2.500 (10.12.2026).
  const k2 = await must("S2 kart", api.post("/api/workspace/plans", { accountId: ids.S2, name: ADLAR_T.S2, total: "2000", mode: "manual", registeredOn: "2026-06-01" }));
  ids.S2kart = k2.id || k2.plan?.id;
  await must("S2 taksit 1", api.post(`/api/workspace/plans/${ids.S2kart}/items`, { dueDate: "2026-07-10", amount: "1000" }));
  await must("S2 taksit 2", api.post(`/api/workspace/plans/${ids.S2kart}/items`, { dueDate: "2026-11-25", amount: "1000" }));
  faturalar.S2f = (await inv(api, "S2 satış", { kind: "sale", accountId: ids.S2, issueDate: "2026-09-01", lines: hizmet(1000), payment: { ...open, dueDate: "2026-10-20" } })).id;
  await must("S1 şüpheli", api.post(`/api/workspace/accounts/${ids.S1}/doubtful`, { amount: "2000", date: "2026-12-10", reason: "lawsuit", note: "Dava" }));
  await must("S2 şüpheli", api.post(`/api/workspace/accounts/${ids.S2}/doubtful`, { amount: "2500", date: "2026-12-10", reason: "lawsuit", note: "Dava" }));
  return ids;
}
const VG = "Vade Gecikme (Gün)";
async function okuT(side, ids) {
  const ay = await must("Alacak Yaşlandırma", side.api.get("/api/workspace/report-center/alacak-yaslandirma"));
  const satir = {};
  const kart = {};
  for (const [key, ad] of Object.entries(ADLAR_T)) {
    const row = ay.rows.find(r => r[0] === ad);
    satir[key] = row ? Object.fromEntries(ay.headers.map((h, i) => [h, row[i]])) : null;
    const card = await must("kart", side.api.get(`/api/workspace/accounts/${ids[key]}`));
    kart[key] = [Math.round(Number(card.totals?.balance ?? card.balance) * 100), Math.round(Number(card.totals?.overdueDebt) * 100)];
  }
  return { satir, ozet: ay.summary, kart };
}
// ELLE (kalem vadesi → 05.01.2027): [VG, 1–30, 31–60, 61–90, 90+, Faturasız, Şüpheli, Toplam] + Vade Gecikme (Gün).
export const BEKLENEN_T = {
  S1: { dilim: [0, 0, 1000, 1000, 1000, 0, 2000, 3000], gecikme: "107" }, // 20.09 → 107 (90+), 20.10 → 77 (61–90), 20.11 → 46 (31–60)
  S2: { dilim: [0, 0, 1000, 1000, 1000, 0, 2500, 3000], gecikme: "179" }, // taksit 10.07 → 179 (90+), fatura vadesi 20.10 → 77 (61–90), taksit 25.11 → 41 (31–60: 500 şüpheli + 500)
};
// 2.5.3 P345d: kart kaleminin payı ek `:<sıra>t.<kalem>` taşır (kalem kimliği burada `t`ye indirilir; kimliğin taksite işaret ettiği P345d bölümünde sınanır).
const parcaT = (store, id) => store.all("SELECT id, amount, due_date AS vade FROM account_entries WHERE id LIKE 'devir-%-supheli-%' AND account_id = ? ORDER BY id", id)
  .map(r => [r.id.replace(/^devir-\d{4}-supheli-[^:]+/, "").replace(/t\.[^:]+$/, "t"), Math.round(r.amount * 100) / 100, r.vade]);

describe("2.5.3 P345b — taksit kartındaki şüpheli payı kalemlere bölünür (taksit vadesiyle); devirli Alacak Yaşlandırma = devirsiz", () => {
  let devirsiz;
  let devirli;
  let ids;
  let once;
  let rapor;
  before(async () => {
    devirsiz = await boot({ now: NOW });
    tracked.push(devirsiz);
    ids = await taksitVeri(devirsiz.api);
    devirli = await devirliKur(devirsiz, { K, now: NOW });
    tracked.push(devirli);
    await must("Dönem Kilidi K", devirsiz.api.put("/api/admin/period-lock", { lockedUntil: K, force: true }));
    once = { devirsiz: await okuT(devirsiz, ids), devirli: await okuT(devirli, ids) };
    rapor = supheliRapor(await must("Devir Raporu", devirli.api.get("/api/admin/devir/rapor?company=sirket-001&year=2026")));
    console.log("# P345b devirsiz", JSON.stringify(Object.fromEntries(Object.keys(ADLAR_T).map(k => [k, [dilim(once.devirsiz.satir[k]).map(v => v / 100), once.devirsiz.satir[k]?.[VG]]]))));
    console.log("# P345b devirli", JSON.stringify(Object.fromEntries(Object.keys(ADLAR_T).map(k => [k, [dilim(once.devirli.satir[k]).map(v => v / 100), once.devirli.satir[k]?.[VG]]]))));
  });

  it("devirsiz dosya elle yazılmış dilimlerde (taksit kendi vadesiyle)", () => {
    for (const key of Object.keys(ADLAR_T)) {
      assert.ok(once.devirsiz.satir[key], `${key} satırı var`);
      assert.deepEqual([dilim(once.devirsiz.satir[key]), once.devirsiz.satir[key][VG]], [BEKLENEN_T[key].dilim.map(TL), BEKLENEN_T[key].gecikme], `devirsiz ${key}`);
    }
  });
  it("devirli dilimler ve Vade Gecikme elle yazılmış değerlerde; bütün sütunlar, özet ve cari kartı devirsizle BİREBİR", () => {
    for (const key of Object.keys(ADLAR_T)) assert.deepEqual([dilim(once.devirli.satir[key]), once.devirli.satir[key]?.[VG]], [BEKLENEN_T[key].dilim.map(TL), BEKLENEN_T[key].gecikme], `devirli ${key} dilimleri`);
    for (const key of Object.keys(ADLAR_T)) assert.deepEqual(once.devirli.satir[key], once.devirsiz.satir[key], `devirli ${key} bütün sütunlar`);
    assert.deepEqual(once.devirli.ozet, once.devirsiz.ozet, "özet");
    assert.deepEqual(once.devirli.kart, once.devirsiz.kart, "cari kartı bakiye / gecikmiş");
  });
  it("devirli veri tabanı: şüpheli devir satırı taksit / fatura kalemlerine bölünmüş, her parça kalemin vadesiyle (kartın kayıt günü YOK)", () => {
    assert.deepEqual(parcaT(devirli.store, ids.S1), [[":1t", 1000, "2026-09-20"], [":2t", 1000, "2026-10-20"]], "S1 iki taksit");
    assert.deepEqual(parcaT(devirli.store, ids.S2), [[":1t", 1000, "2026-07-10"], [`:2i.${faturalar.S2f}`, 1000, "2026-10-20"], [":3t", 500, "2026-11-25"]], "S2 taksit + fatura + taksit (kısmen)");
  });
  it("Devir Raporu şüpheli satırında aynı kırılım (kalem vadeleri)", () => {
    console.log("# P345b rapor", JSON.stringify(rapor));
    const s1 = rapor.find(r => r.includes(ADLAR_T.S1)) || "";
    const s2 = rapor.find(r => r.includes(ADLAR_T.S2)) || "";
    assert.match(s1, /Kalemler: 1\.000,00 TL \(20\.09\.2026\), 1\.000,00 TL \(20\.10\.2026\)/, JSON.stringify(rapor));
    assert.match(s2, /Kalemler: 1\.000,00 TL \(10\.07\.2026\), 1\.000,00 TL \(20\.10\.2026\), 500,00 TL \(25\.11\.2026\)/, JSON.stringify(rapor));
  });
  it("Mizan 120 / 128 / 129 iki dosyada aynı", async () => {
    const m = async s => {
      const rows = (await hesapMizani(s.api, "2027-01-01", "2027-12-31")).rows;
      return Object.fromEntries(["120", "128", "129"].map(code => [code, rows[code]?.balance ?? null]));
    };
    const a = await m(devirsiz);
    console.log("# P345b mizan", JSON.stringify(a));
    assert.deepEqual(await m(devirli), a);
  });
  it("Devri Yenile (oturumda S1 Aralık tahsilatı 500): yenilenmiş parçalar taksit vadeleriyle; yaşlandırma devirsiz eşle aynı; Devir Raporu aynı kırılım", async () => {
    // Devirsiz eşte aynı düzeltme (kilit geçici açılır, sonra yeniden K — d4c2 kâhin düzeni: devirsiz eş = devirden önce düzeltilmiş dosya).
    await must("devirsiz eş kilit aç", devirsiz.api.put("/api/admin/period-lock", { lockedUntil: "", force: true }));
    await must("devirsiz eşte Aralık düzeltmesi", devirsiz.api.post(`/api/workspace/accounts/${ids.S1}/entries`, { kind: "in", amount: "500", date: "2026-12-20", method: "cash", cashForce: true }));
    await must("devirsiz eş Dönem Kilidi K", devirsiz.api.put("/api/admin/period-lock", { lockedUntil: K, force: true }));
    const ilkS2 = parcaT(devirli.store, ids.S2);
    let side = { server: devirli.server, api: devirli.api };
    const job = await yenileBaslat(side.api, "sirket-001");
    await must("oturumda Aralık tahsilatı", side.api.post(oturumOf(`/api/workspace/accounts/${ids.S1}/entries`, "sirket-001", job), { kind: "in", amount: "500", date: "2026-12-20", method: "cash", cashForce: true }));
    const done = await bitir001(side.api, job);
    assert.equal(done.state, "done", JSON.stringify(done.nedenler || done).slice(0, 900));
    side = await restart(side, { now: NOW });
    tracked.push(side);
    const [a, b] = [await okuT(devirsiz, ids), await okuT(side, ids)];
    const yeni = { S1: parcaT(side.server.app.store, ids.S1), S2: parcaT(side.server.app.store, ids.S2) };
    const rapor2 = supheliRapor(await must("Devir Raporu (yenilenmiş)", side.api.get("/api/admin/devir/rapor?company=sirket-001&year=2026")));
    console.log("# P345b yenile", JSON.stringify({ yeni, s1: [dilim(a.satir.S1).map(v => v / 100), a.satir.S1?.[VG]], rapor2 }));
    for (const key of Object.keys(ADLAR_T)) assert.deepEqual(b.satir[key], a.satir[key], `yenilenmiş ${key}`);
    assert.deepEqual(b.ozet, a.ozet);
    assert.deepEqual(b.kart, a.kart);
    for (const [, , gun] of yeni.S1) assert.ok(["2026-09-20", "2026-10-20", "2026-11-20"].includes(gun), `S1 parça günü taksit vadesi: ${gun}`);
    assert.equal(Math.round(yeni.S1.reduce((t, p) => t + p[1], 0) * 100), dilim(a.satir.S1)[6], "parçaların toplamı = devirsiz şüpheli");
    assert.deepEqual(yeni.S2, ilkS2, "S2 değişmedi");
    const s1 = rapor2.find(r => r.includes(ADLAR_T.S1)) || "";
    for (const [, tutar, gun] of yeni.S1) assert.ok(s1.includes(`${tutar.toLocaleString("tr-TR", { minimumFractionDigits: 2 })} TL (${gun.split("-").reverse().join(".")})`), `rapor ${s1}`);
  });
});

// 2.5.3 P345c (dar kontrol dk-p345b ORTA-1 — GERİLEME — ve ÖNCE-1; KULLANICI KARARLARI S-BRLD-2 = A, F-4 = A, S-DKP345B-1 = A (14.12.2026, AYNEN: "Önerini uygula")): devirli dosya devirsiz
// eşiyle AYNI görünür ve AYNI kapanır. KÂHİN (ders 5 / 40): programın DEVİRSİZ dosyası (aynı veri ve aynı K sonrası işlemler, programın API'sinden; Dönem Kilidi K) + elle yazılmış dilimler
// (rapor günü 05.01.2027, sahte saat — ders 13). İki dosya yan yana: Nakit Akış satırları (tür ve ad), takvim, Alacak Yaşlandırma, cari kartı, Mizan 120 / 128 / 129.
//   Madde 1 (ORTA-1): kısmen şüpheli taksitte eşit vadede devrin şüpheli parçası kartın taksitinden ÖNCE tutulur → takvim / Nakit Akış'ta "3. taksit (kalan)", "Tahsil Edilecek Borç" DEĞİL.
//   Madde 2 (ÖNCE-1): devirden sonra karta gelen taksit tahsilatı ÖNCE şüpheliye (128) alınmış taksit parçasını kapatır (Gecikmiş 0; Nakit Akış'ta 400 'Tahsil Edilecek Borç' YOK).
// TABANDA BEKLENEN KIRMIZI (t253-p345b): Q1 Nakit Akış "Q1 2026-11-20 500 account Tahsil Edilecek Borç" (beklenen "Q1 kart … plan 3. taksit (kalan)"); Q5 cari kartı Gecikmiş 400 (beklenen 0).
// DERS 59 — hangi yanlış kod bu testi geçerdi? (raporda DERS 59 TABLOSU)
//   · ESKİ SIRA (eşit vadede belge tarihi; taban): Q1 / Q2 Nakit Akış ve takvim 'Tahsil Edilecek Borç' — kırmızı.
//   · PARÇA YALNIZ ŞÜPHELİ KUYRUĞUNDA ÖNDE (bağsız dağılım eski sırada): Q1 / Q2 yeşil kalır; Q4'te bağsız 1.800'ün 300'ü kartın 3. taksitine düşer → Nakit Akış 'Q4 kart … 200 3. taksit (kalan)'
//     + 'Q4 … 300 Tahsil Edilecek Borç' (beklenen 'Q4 kart … 500 3. taksit (kalan)') — kırmızı (ikinci veri).
//   · PARÇAYI HER ZAMAN ÖNE AL (vadeden önce; şüphesiz erken taksiti de geçer): bu bölümün verisi AYIRT EDEMEZ. [P345d DÜZELTMESİ: önceki yorum "program bu veriyi reddeder" diyordu —
//     YANLIŞ: parçadan erken vadeli şüphesiz kalem şüpheli kayıttan SONRA kesilen satış faturasıyla (vade = belge günü) kurulur (dar kontrol dk-p345c RA / X1). Veri aşağıdaki P345d
//     bölümünde (X1): K sonrası bağsız 300 önce faturayı (vade 15.12) kapatır; "her zaman öne al" yolunda parçayı kapatır, Nakit Akış'ta fatura kalanı 200 yerine 500 olur.]
//   · TAHSİLAT ÖNCE GELECEK TAKSİDİ KAPATIR (taban): Q5 VG 600 · 31–60 1.000, Gecikmiş 400; Q6 VG 0 · 31–60 0 + Gecikmiş 1.000 (beklenen VG 700) — kırmızı.
//   · ÇİFT SAYIM (tahsilat hem parçayı hem taksidi kapatır): Q5 VG 600 · 31–60 600, Toplam 1.200 (beklenen 1.600); Q6 Toplam 0 — kırmızı.
//   · PARÇAYI KARTIN ERKEN UCUNDAN EŞLEYEN (bağsız kapanan payı şüpheli sayan): Q9'da parçanın tamamı X'e yazılır, Y'ye gelen 300 Y'nin taksitini kapatır → Nakit Akış 'Q9 Y kart … 200 (kalan)' +
//     '… 300 Tahsil Edilecek Borç' (beklenen 'Q9 Y kart … 500 1. taksit (kalan)') — kırmızı (ikinci veri; Q5–Q7 tek kartlı, ayırt edemez).
//   · "Hangi Taksite" bağını yok sayan (bağlı tahsilatı yalnız taksite yazan): Q7 = Q5'in taban sonucu — kırmızı.
//   · Kapamayı bağsız / faturalı tahsilata da yayan: Q1'in bağsız 300'ü ve Q8'in faturaya bağlı 300'ü devirsizle aynı kalmalı (bu iki yol eski = yeni — tabanda da yeşil).
const ADLAR_C = {
  Q1: "Q1 Kısmi Şüpheli Taksit",
  Q2: "Q2 Aynı Vadeli İki Kart",
  Q4: "Q4 Eşit Vadeye Uzanan Bağsız",
  Q5: "Q5 Şüpheli Taksite Tahsilat",
  Q6: "Q6 Parçadan Büyük Tahsilat",
  Q7: "Q7 Hangi Taksite Bağlı Tahsilat",
  Q8: "Q8 Faturaya Bağlı Tahsilat",
  Q9: "Q9 İki Kartta Şüpheli Pay",
};
const adC = Object.fromEntries(Object.entries(ADLAR_C).map(([k, v]) => [v, k]));
export async function p345cVeri(api) {
  const ids = {};
  await must("kasa açılış", api.post("/api/workspace/cash/opening", { amount: "10000", date: "2026-01-01" }));
  for (const key of Object.keys(ADLAR_C)) ids[key] = await cari(api, ADLAR_C[key]);
  const kart = async (label, accountId, registeredOn, total, items) => {
    const r = await must(label, api.post("/api/workspace/plans", { accountId, name: label, total: String(total), mode: "manual", registeredOn }));
    const id = r.id || r.plan?.id;
    for (const [dueDate, amount] of items) await must(`${label} taksit`, api.post(`/api/workspace/plans/${id}/items`, { dueDate, amount: String(amount) }));
    return id;
  };
  // Q1 — madde 1, girdinin örneği: kart 3.000 (01.09; 20.09 / 20.10 / 20.11), taksit tahsilatı 500 (25.09), şüpheli 2.000 (10.12).
  ids.Q1kart = await kart("Q1 kart", ids.Q1, "2026-09-01", 3000, [["2026-09-20", 1000], ["2026-10-20", 1000], ["2026-11-20", 1000]]);
  await must("Q1 tahsilat", api.post(`/api/workspace/plans/${ids.Q1kart}/entries`, { kind: "in", amount: "500", date: "2026-09-25", method: "cash", cashForce: true }));
  // Q4 — madde 1 ikinci veri (ders 59): Q1'in aynısı; K sonrası bağsız tahsilat 1.800 eşit vadeli taksite (20.11) UZANIR — borç sırasının bağsız dağılımı da eşit vadede parçayı önce kapatmalı.
  ids.Q4kart = await kart("Q4 kart", ids.Q4, "2026-09-01", 3000, [["2026-09-20", 1000], ["2026-10-20", 1000], ["2026-11-20", 1000]]);
  await must("Q4 tahsilat", api.post(`/api/workspace/plans/${ids.Q4kart}/entries`, { kind: "in", amount: "500", date: "2026-09-25", method: "cash", cashForce: true }));
  // Q2 — madde 1, aynı vadeli iki taksit (biri şüpheli öbürü şüphesiz): X kartı (01.09) ve Y kartı (01.10), ikisinin de tek taksiti 20.11 1.000; şüpheli 1.000 → devirsizde X'in taksiti (belge tarihi önce).
  ids.Q2x = await kart("Q2 X kart", ids.Q2, "2026-09-01", 1000, [["2026-11-20", 1000]]);
  ids.Q2y = await kart("Q2 Y kart", ids.Q2, "2026-10-01", 1000, [["2026-11-20", 1000]]);
  // Q5 — madde 2, girdinin örneği: kart 2.000 (01.10; 20.11.2026 / 20.01.2027), şüpheli 1.000 (10.12); K sonrası karta 400.
  ids.Q5kart = await kart("Q5 kart", ids.Q5, "2026-10-01", 2000, [["2026-11-20", 1000], ["2027-01-20", 1000]]);
  // Q6 — madde 2, tahsilat parçadan BÜYÜK: aynı kart, K sonrası karta 1.300.
  ids.Q6kart = await kart("Q6 kart", ids.Q6, "2026-10-01", 2000, [["2026-11-20", 1000], ["2027-01-20", 1000]]);
  // Q7 — madde 2, "Hangi Taksite" 1. taksite bağlı tahsilat 400.
  ids.Q7kart = await kart("Q7 kart", ids.Q7, "2026-10-01", 2000, [["2026-11-20", 1000], ["2027-01-20", 1000]]);
  // Q9 — madde 2 ikinci veri (ders 59): X kartı (01.09) ve Y kartı (01.10), ikisinin de tek taksiti 20.11 1.000; K'den önce bağsız tahsilat 500 (01.12; X'i kapatır); şüpheli 1.000 → X 500 + Y 500
  // (devirde aynı vadeli TEK parça 1.000); K sonrası Y kartına 300 → devirsizde Y'nin taksiti (şüpheli payı önce) kapanır, açık şüphesiz 500 Y'de kalır.
  ids.Q9x = await kart("Q9 X kart", ids.Q9, "2026-09-01", 1000, [["2026-11-20", 1000]]);
  ids.Q9y = await kart("Q9 Y kart", ids.Q9, "2026-10-01", 1000, [["2026-11-20", 1000]]);
  await must("Q9 bağsız", api.post(`/api/workspace/accounts/${ids.Q9}/entries`, { kind: "in", amount: "500", date: "2026-12-01", method: "cash", cashForce: true }));
  // Q8 — komşu yol (eski = yeni): satış faturası 1.000 (01.09, vade 20.10) + Borç Yaz 500 (01.10), şüpheli 800; K sonrası yeni yıl satışı 400 (02.01.2027) ve ona bağlı (Kapatılacak
  // Fatura) tahsilat 300 (≤K fatura arşivdedir — devirli dosyada bağ kurulamaz).
  await inv(api, "Q8 satış", { kind: "sale", accountId: ids.Q8, issueDate: "2026-09-01", lines: hizmet(1000), payment: { ...open, dueDate: "2026-10-20" } });
  await must("Q8 Borç Yaz", api.post(`/api/workspace/accounts/${ids.Q8}/entries`, { kind: "debt", amount: "500", date: "2026-10-01", note: "Borç Dekontu", similarOk: true }));
  for (const [k, tutar] of [["Q1", 2000], ["Q4", 2000], ["Q2", 1000], ["Q5", 1000], ["Q6", 1000], ["Q7", 1000], ["Q8", 800], ["Q9", 1000]]) await must(`${k} şüpheli`, api.post(`/api/workspace/accounts/${ids[k]}/doubtful`, { amount: String(tutar), date: "2026-12-10", reason: "lawsuit", note: "Dava" }));
  const q7 = await must("Q7 kart oku", api.get(`/api/workspace/plans/${ids.Q7kart}`));
  ids.Q7ilk = (q7.items || q7.plan?.items || []).find(i => i.dueDate === "2026-11-20")?.id;
  return ids;
}
// K'den SONRA iki dosyaya AYNI işlemler.
async function p345cSonra(api, ids) {
  await must("Q1 bağsız", api.post(`/api/workspace/accounts/${ids.Q1}/entries`, { kind: "in", amount: "300", date: "2027-01-03", method: "cash", cashForce: true }));
  await must("Q4 bağsız", api.post(`/api/workspace/accounts/${ids.Q4}/entries`, { kind: "in", amount: "1800", date: "2027-01-03", method: "cash", cashForce: true }));
  await must("Q5 taksit tahsilatı", api.post(`/api/workspace/plans/${ids.Q5kart}/entries`, { kind: "in", amount: "400", date: "2027-01-04", method: "cash", cashForce: true }));
  await must("Q6 taksit tahsilatı", api.post(`/api/workspace/plans/${ids.Q6kart}/entries`, { kind: "in", amount: "1300", date: "2027-01-04", method: "cash", cashForce: true }));
  await must("Q7 bağlı taksit tahsilatı", api.post(`/api/workspace/plans/${ids.Q7kart}/entries`, { kind: "in", amount: "400", date: "2027-01-04", method: "cash", cashForce: true, itemId: ids.Q7ilk }));
  const q8 = await inv(api, "Q8 yeni yıl satışı", { kind: "sale", accountId: ids.Q8, issueDate: "2027-01-02", lines: hizmet(400), payment: { ...open, dueDate: "2027-01-02" } });
  await must("Q9 Y taksit tahsilatı", api.post(`/api/workspace/plans/${ids.Q9y}/entries`, { kind: "in", amount: "300", date: "2027-01-04", method: "cash", cashForce: true }));
  await must("Q8 faturaya bağlı", api.post(`/api/workspace/accounts/${ids.Q8}/entries`, { kind: "in", amount: "300", date: "2027-01-04", method: "cash", cashForce: true, invoiceId: q8.id || q8.invoice?.id }));
}
async function okuC(side, ids) {
  const ay = await must("Alacak Yaşlandırma", side.api.get("/api/workspace/report-center/alacak-yaslandirma"));
  const satir = {};
  const kart = {};
  for (const [key, ad] of Object.entries(ADLAR_C)) {
    const row = ay.rows.find(r => r[0] === ad);
    satir[key] = row ? Object.fromEntries(ay.headers.map((h, i) => [h, row[i]])) : null;
    const card = await must("kart", side.api.get(`/api/workspace/accounts/${ids[key]}`));
    kart[key] = [Math.round(Number(card.totals?.balance ?? card.balance) * 100), Math.round(Number(card.totals?.overdueDebt) * 100)];
  }
  const na = await must("Nakit Akış", side.api.get("/api/workspace/overview/nakit-akisi?from=2027-01-05&to=2027-06-30&overdue=1"));
  // Nakit Akış satırının 'party' alanı carinin adı ya da (taksit satırında) kartın adı ("Q1 kart").
  const akis = list => (list || []).filter(r => /^Q\d /.test(String(r.party || ""))).map(r => `${String(r.party).replace(/^Q\d [^ ]+.*$/, m => adC[m] || m)} ${r.date} ${r.amount} ${r.source || ""} ${r.label || ""}`).sort();
  const nakit = [...akis(na.rows), ...akis(na.overdue?.items || na.overdue?.rows || na.overdue)];
  const du = await must("Takvim", side.api.get("/api/workspace/dues"));
  // Takvim kalemi: cari / kart adı gövdede (alan adı kaleme göre değişir) — kalemin JSON'undan carinin kısaltması (Q1 …).
  const takvim = [...(du.items || []), ...(du.overdue || []), ...(du.rows || [])]
    .map(i => [JSON.stringify(i).match(/"(Q\d) /)?.[1], i]).filter(([k]) => k).map(([k, i]) => `${k} ${i.date || i.dueDate || ""} ${i.amount ?? ""} ${i.label || i.title || ""}`).sort();
  const miz = (await hesapMizani(side.api, "2027-01-01", "2027-12-31")).rows;
  const mizan = Object.fromEntries(["120", "128", "129"].map(code => [code, miz[code]?.balance ?? null]));
  return { satir, kart, nakit, takvim, mizan, ozet: ay.summary };
}
const parcaC = (store, id) => store.all("SELECT id, amount, due_date AS vade FROM account_entries WHERE id LIKE 'devir-%-supheli-%' AND account_id = ? ORDER BY id", id)
  .map(r => [r.id.replace(/^devir-\d{4}-supheli-[^:]+/, ""), Math.round(r.amount * 100) / 100, r.vade]);
// ELLE (kalem vadesi → 05.01.2027): [VG, 1–30, 31–60, 61–90, 90+, Faturasız, Şüpheli, Toplam] + cari kartı [bakiye, gecikmiş] (TL).
export const BEKLENEN_C = {
  once: {
    Q1: { dilim: [0, 0, 1000, 1000, 500, 0, 2000, 2500], kart: [2500, 500] }, // 20.09 kalan 500 (107 gün), 20.10 1.000 (77), 20.11 1.000 (46): şüpheli 500 + 1.000 + 500; açık şüphesiz 500 = 3. taksit
    Q2: { dilim: [0, 0, 2000, 0, 0, 0, 1000, 2000], kart: [2000, 1000] }, // iki taksit 20.11 (46 gün); şüpheli X'in taksitinde, Y'nin taksiti açık şüphesiz 1.000
    Q5: { dilim: [1000, 0, 1000, 0, 0, 0, 1000, 2000], kart: [2000, 0] }, // 20.11 şüpheli 1.000 (46 gün), 20.01.2027 vadesi gelmemiş 1.000
  },
  sonra: {
    Q1: { dilim: [0, 0, 1000, 1000, 200, 0, 1700, 2200], kart: [2200, 500] }, // bağsız 300 en eski taksidi (şüpheli) kapatır → şüpheli 1.700; açık şüphesiz 500 = 3. taksit (değişmez)
    Q4: { dilim: [0, 0, 700, 0, 0, 0, 200, 700], kart: [700, 500] }, // bağsız 1.800: 1. taksit 500 + 2. taksit 1.000 + 3. taksitten 300 → 3. taksit 700 (31–60; şüpheli 200, açık şüphesiz 500)
    Q5: { dilim: [1000, 0, 600, 0, 0, 0, 600, 1600], kart: [1600, 0] }, // karta 400 şüpheli 1. taksidi kapatır → 31–60 600 (şüpheli), 2. taksit 1.000 vadesi gelmemiş
    Q6: { dilim: [700, 0, 0, 0, 0, 0, 0, 700], kart: [700, 0] }, // karta 1.300: 1. taksit 1.000 (şüpheli kapanır) + 2. taksitten 300 → 2. taksit 700 vadesi gelmemiş
    Q7: { dilim: [1000, 0, 600, 0, 0, 0, 600, 1600], kart: [1600, 0] }, // "Hangi Taksite" 1. taksit: Q5 ile aynı
    Q9: { dilim: [0, 0, 1200, 0, 0, 0, 700, 1200], kart: [1200, 500] }, // X 500 (şüpheli) + Y 700 (şüpheli 200, açık şüphesiz 500), hepsi 20.11 (46 gün)
  },
};

describe("2.5.3 P345c — devirli borç sırası: eşit vadede şüpheli parça önce; karta gelen taksit tahsilatı önce şüpheli parçayı kapatır (devirli = devirsiz)", () => {
  let devirsiz;
  let devirli;
  let ids;
  let once;
  let sonra;
  before(async () => {
    devirsiz = await boot({ now: NOW });
    tracked.push(devirsiz);
    ids = await p345cVeri(devirsiz.api);
    devirli = await devirliKur(devirsiz, { K, now: NOW });
    tracked.push(devirli);
    await must("Dönem Kilidi K", devirsiz.api.put("/api/admin/period-lock", { lockedUntil: K, force: true }));
    once = { devirsiz: await okuC(devirsiz, ids), devirli: await okuC(devirli, ids) };
    for (const side of [devirsiz, devirli]) await p345cSonra(side.api, ids);
    sonra = { devirsiz: await okuC(devirsiz, ids), devirli: await okuC(devirli, ids) };
    for (const [ad, s] of [["önce", once], ["sonra", sonra]]) {
      console.log(`# P345c ${ad} devirsiz`, JSON.stringify({ dilim: Object.fromEntries(Object.keys(ADLAR_C).map(k => [k, dilim(s.devirsiz.satir[k]).map(v => v / 100)])), kart: s.devirsiz.kart, nakit: s.devirsiz.nakit, takvim: s.devirsiz.takvim, mizan: s.devirsiz.mizan }));
      console.log(`# P345c ${ad} devirli`, JSON.stringify({ dilim: Object.fromEntries(Object.keys(ADLAR_C).map(k => [k, dilim(s.devirli.satir[k]).map(v => v / 100)])), kart: s.devirli.kart, nakit: s.devirli.nakit, takvim: s.devirli.takvim, mizan: s.devirli.mizan }));
    }
    console.log("# P345c parçalar", JSON.stringify(Object.fromEntries(["Q1", "Q2", "Q5", "Q6"].map(k => [k, parcaC(devirli.store, ids[k])]))));
  });

  it("devirsiz dosya elle yazılmış dilimlerde ve cari kartında (kâhin)", () => {
    for (const [ad, s] of [["once", once], ["sonra", sonra]]) {
      for (const [key, want] of Object.entries(BEKLENEN_C[ad])) {
        assert.deepEqual(dilim(s.devirsiz.satir[key]), want.dilim.map(TL), `devirsiz ${ad} ${key} dilimleri`);
        assert.deepEqual(s.devirsiz.kart[key], want.kart.map(TL), `devirsiz ${ad} ${key} cari kartı`);
      }
    }
  });
  it("madde 1 — kısmen şüpheli / aynı vadeli taksit: Nakit Akış ve takvimde kalem KART TAKSİTİ ('3. taksit (kalan)', '1. taksit'); devirli = devirsiz", () => {
    for (const s of [once, sonra]) {
      const q1 = s.devirli.nakit.filter(r => r.startsWith("Q1"));
      assert.deepEqual(q1, ["Q1 kart 2026-11-20 500 plan 3. taksit (kalan)"], `Q1 Nakit Akış: ${JSON.stringify(q1)}`);
      assert.deepEqual(s.devirli.nakit.filter(r => r.startsWith("Q2")), ["Q2 Y kart 2026-11-20 1000 plan 1. taksit"], "Q2 Nakit Akış");
      for (const key of ["Q1", "Q2"]) {
        assert.deepEqual(s.devirli.nakit.filter(r => r.startsWith(key)), s.devirsiz.nakit.filter(r => r.startsWith(key)), `${key} Nakit Akış devirli = devirsiz`);
        assert.deepEqual(s.devirli.takvim.filter(r => r.startsWith(key)), s.devirsiz.takvim.filter(r => r.startsWith(key)), `${key} takvim devirli = devirsiz`);
        assert.ok(!s.devirli.takvim.some(r => r.startsWith(key) && r.includes("Tahsil Edilecek Borç")), `${key} takvimde 'Tahsil Edilecek Borç' yok: ${JSON.stringify(s.devirli.takvim)}`);
      }
    }
    for (const key of ["Q1", "Q2"]) {
      assert.deepEqual(dilim(once.devirli.satir[key]), BEKLENEN_C.once[key].dilim.map(TL), `devirli ${key} dilimleri`);
      assert.deepEqual(once.devirli.satir[key], once.devirsiz.satir[key], `devirli ${key} bütün sütunlar`);
      assert.deepEqual(once.devirli.kart[key], once.devirsiz.kart[key], `devirli ${key} cari kartı`);
    }
  });
  it("madde 2 — devirden sonra karta gelen taksit tahsilatı önce şüpheli parçayı kapatır: Gecikmiş 0, Nakit Akış'ta 400 'Tahsil Edilecek Borç' YOK; devirli = devirsiz", () => {
    for (const key of ["Q5", "Q6", "Q7", "Q9"]) {
      assert.deepEqual(sonra.devirli.kart[key], BEKLENEN_C.sonra[key].kart.map(TL), `devirli ${key} cari kartı (bakiye, Gecikmiş)`);
      assert.deepEqual(dilim(sonra.devirli.satir[key]), BEKLENEN_C.sonra[key].dilim.map(TL), `devirli ${key} dilimleri`);
      assert.deepEqual(sonra.devirli.satir[key], sonra.devirsiz.satir[key], `devirli ${key} bütün sütunlar`);
      assert.deepEqual(sonra.devirli.nakit.filter(r => r.startsWith(key)), sonra.devirsiz.nakit.filter(r => r.startsWith(key)), `${key} Nakit Akış devirli = devirsiz`);
      assert.deepEqual(sonra.devirli.takvim.filter(r => r.startsWith(key)), sonra.devirsiz.takvim.filter(r => r.startsWith(key)), `${key} takvim devirli = devirsiz`);
    }
    assert.deepEqual(sonra.devirli.nakit.filter(r => r.startsWith("Q5")), ["Q5 kart 2027-01-20 1000 plan 2. taksit"], "Q5 Nakit Akış");
    assert.deepEqual(sonra.devirli.nakit.filter(r => r.startsWith("Q6")), ["Q6 kart 2027-01-20 700 plan 2. taksit (kalan)"], "Q6 Nakit Akış");
    assert.deepEqual(sonra.devirli.nakit.filter(r => r.startsWith("Q9")), ["Q9 Y kart 2026-11-20 500 plan 1. taksit (kalan)"], "Q9 Nakit Akış");
  });
  it("madde 1 ikinci veri (Q4): eşit vadeye uzanan bağsız tahsilattan sonra açık şüphesiz 500 kart taksitinde ('3. taksit (kalan)'); devirli = devirsiz", () => {
    assert.deepEqual(sonra.devirli.nakit.filter(r => r.startsWith("Q4")), ["Q4 kart 2026-11-20 500 plan 3. taksit (kalan)"], "Q4 Nakit Akış");
    assert.deepEqual(sonra.devirli.nakit.filter(r => r.startsWith("Q4")), sonra.devirsiz.nakit.filter(r => r.startsWith("Q4")), "Q4 Nakit Akış devirli = devirsiz");
    assert.deepEqual(sonra.devirli.takvim.filter(r => r.startsWith("Q4")), sonra.devirsiz.takvim.filter(r => r.startsWith("Q4")), "Q4 takvim devirli = devirsiz");
    assert.deepEqual(dilim(sonra.devirli.satir.Q4), BEKLENEN_C.sonra.Q4.dilim.map(TL), "Q4 dilimleri");
    assert.deepEqual(sonra.devirli.satir.Q4, sonra.devirsiz.satir.Q4, "Q4 bütün sütunlar");
    assert.deepEqual(sonra.devirli.kart.Q4, BEKLENEN_C.sonra.Q4.kart.map(TL), "Q4 cari kartı");
  });
  it("komşu yollar (Q1 bağsız tahsilat, Q8 faturaya bağlı tahsilat) eski = yeni: devirli = devirsiz", () => {
    for (const key of ["Q1", "Q8"]) {
      assert.deepEqual(sonra.devirli.satir[key], sonra.devirsiz.satir[key], `devirli ${key} bütün sütunlar`);
      assert.deepEqual(sonra.devirli.kart[key], sonra.devirsiz.kart[key], `devirli ${key} cari kartı`);
    }
    assert.deepEqual(dilim(sonra.devirli.satir.Q1), BEKLENEN_C.sonra.Q1.dilim.map(TL), "Q1 dilimleri");
  });
  it("Mizan 120 / 128 / 129 ve Alacak Yaşlandırma özeti iki dosyada aynı (önce ve K sonrası)", () => {
    assert.deepEqual(once.devirli.mizan, once.devirsiz.mizan, "Mizan önce");
    assert.deepEqual(sonra.devirli.mizan, sonra.devirsiz.mizan, "Mizan sonra");
    assert.deepEqual(once.devirli.ozet, once.devirsiz.ozet, "özet önce");
    assert.deepEqual(sonra.devirli.ozet, sonra.devirsiz.ozet, "özet sonra");
  });
});

// 2.5.3 P345d — dar kontrol dk-p345c'nin dört bulgusu (YÜKSEK-1 GERİLEME, YÜKSEK-2, ORTA-1, ORTA-2). KULLANICI KARARLARI (girdi §2 / §3, AYNEN "Önerini uygula"): S-DKP345B-1 = A, F-4 = A,
// S-DKP345C-1 = A (devirden sonra şüpheliye alınmış taksitine tahsilat gelen kart Taksit Kartları'nda DEVİRSİZ gibi). Ortak ilke: devirli dosya devirsiz eşiyle AYNI görünür ve AYNI kapanır.
// KÂHİN (ders 5 / 40): VERİ dar kontrolün betiklerinden (docs/kanit/2026-12-17/dk-p345c senaryo-1 R1 / R2 / R6–R9, senaryo-5 X1 / X2; önceki dar kontrolün C carisi) — düzeltme ajanının
// seçtiği veri DEĞİL; beklenen sayılar programın DEVİRSİZ dosyası (aynı veri, aynı K sonrası işlemler; Dönem Kilidi K) + elle yazılmış dilimler / kart sayıları (rapor günü 05.01.2027, sahte saat).
// TABANDA BEKLENEN KIRMIZI (t253-p345c): madde 1 R9 Gecikmiş 0 (beklenen 400); madde 2 R6 Gecikmiş 200 (beklenen 0); madde 3 R7 Nakit Akış 'account Tahsil Edilecek Borç' (beklenen
// 'R7 kart … plan 2. taksit (kalan)'); madde 4 R8 kart Ödenen 1.000 / Kalan 1.000 (beklenen 800 / 1.200).
// DERS 59 — hangi yanlış kod bu testi geçerdi? (raporda DERS 59 TABLOSU)
//   · PARÇAYI YALNIZ VADEYLE EŞLE (taban; fatura payını da karta eşler): R9 Gecikmiş 0, VG 1.000 · 31–60 600, kart 1.000 / 1.000 — kırmızı.
//   · "HANGİ TAKSİTE" SEÇİMİNİ YOK SAY (bağlıyı en erken parçaya yaz): X2 61–90 1.000 · 90+ 500 (beklenen 500 / 1.000); R6 aynı sonuç (bağlı 1.200 iki parçayı da kapatır) — X2 kırmızı.
//   · PARÇAYI HER ZAMAN ÖNE AL (erken vadeli şüphesiz faturayı da geçer): X1 Nakit Akış fatura kalanı 500, '1. taksit (kalan)' yok (beklenen 200 + 300) — kırmızı.
//   · ARTANI KAPANMIŞ TAKSİTE YAZ (taban): R6 VG 800 · 61–90 1.000, Gecikmiş 200, Nakit Akış 200 'Tahsil Edilecek Borç' — kırmızı.
//   · KARTTA PARÇAYA GİDEN TAHSİLATI GÖSTERME (taban): R8 kart 1.000 / 1.000, C 1.000 / 1.000, R6 kart 2.000 / 1.000 — kırmızı.
//   · YAŞLANDIRMA PARÇAYI VERİ TABANI TUTARIYLA ALIR (taban): X2 61–90 1.000 · 90+ 500 — kırmızı (Gecikmiş ve Nakit Akış ayırt etmez; yalnız dilim).
//   · İADEYİ PARÇA BÜTÇESİNDEN DÜŞMEYEN (tahsilattan sonra Taksit İadesi): R1 Faturasız 400 + kart 400 / 1.600 (beklenen 0 / 2.000); R2 kart 1.000 / 1.000 (beklenen 800 / 1.200) — kırmızı.
// AYIRT EDİLEMEYEN: parçanın şüphesiz kalanının ADI fatura payında ('k' parçası) — R9 / X1'in fatura kalanı devirli dosyada önceden de 'Tahsil Edilecek Borç' / 'account' kaynaklı
// (K öncesi fatura gösterimi, önceden var — bilinen fark; bu bölüm yalnız kart taksitinin adını sınar).
const ADLAR_D = {
  R1: "R1 Tahsilat Sonra Iade",
  R2: "R2 Kismi Iade",
  R6: "R6 Bagli Ikinci Taksit Asan",
  R7: "R7 Bagli Tasinan Taksit",
  R8: "R8 Iki Tahsilat",
  R9: "R9 Bagsiz Kapanan Kart Fatura Supheli",
  X1: "X1 Erken Vadeli Fatura Bagsiz",
  X2: "X2 Bagli Ikinci Parca",
  C: "C Supheli Taksite Tahsilat",
};
const KODLAR_D = Object.keys(ADLAR_D);
const kodOfD = s => KODLAR_D.find(k => String(s || "").startsWith(`${k} `));
export async function p345dVeri(api) {
  const ids = {};
  await must("kasa açılış", api.post("/api/workspace/cash/opening", { amount: "20000", date: "2026-01-01" }));
  for (const key of KODLAR_D) ids[key] = await cari(api, ADLAR_D[key]);
  const kart = async (label, accountId, registeredOn, total, items) => {
    const r = await must(label, api.post("/api/workspace/plans", { accountId, name: label, total: String(total), mode: "manual", registeredOn }));
    const id = r.id || r.plan?.id;
    for (const [dueDate, amount] of items) await must(`${label} taksit`, api.post(`/api/workspace/plans/${id}/items`, { dueDate, amount: String(amount) }));
    return id;
  };
  // R1 / R2 / R8 / C: kart 2.000 (01.10; 20.11.2026 / 20.01.2027), şüpheli 1.000 (10.12) → 1. taksit parçası (t).
  for (const k of ["R1", "R2", "R8", "C"]) ids[`${k}kart`] = await kart(`${k} kart`, ids[k], "2026-10-01", 2000, [["2026-11-20", 1000], ["2027-01-20", 1000]]);
  // R6 / R7 / X2: kart 3.000 (01.09; 20.09 / 20.10 / 20.02.2027), şüpheli 2.000 → iki parça (20.09, 20.10).
  for (const k of ["R6", "R7", "X2"]) ids[`${k}kart`] = await kart(`${k} kart`, ids[k], "2026-09-01", 3000, [["2026-09-20", 1000], ["2026-10-20", 1000], ["2027-02-20", 1000]]);
  // R9 (YÜKSEK-1): kart 2.000 (01.09; 20.11 / 20.01.2027) + satış faturası 1.000 (01.10, vade 20.11); K'de bağsız 1.000 (01.12) kartın 1. taksitini kapatır; şüpheli 1.000 faturada (parça `i.<fatura>`; 2.5.3'te `k`).
  ids.R9kart = await kart("R9 kart", ids.R9, "2026-09-01", 2000, [["2026-11-20", 1000], ["2027-01-20", 1000]]);
  faturalar.R9f = (await inv(api, "R9 satış", { kind: "sale", accountId: ids.R9, issueDate: "2026-10-01", lines: hizmet(1000), payment: { ...open, dueDate: "2026-11-20" } })).id;
  await must("R9 bağsız", api.post(`/api/workspace/accounts/${ids.R9}/entries`, { kind: "in", amount: "1000", date: "2026-12-01", method: "cash", cashForce: true }));
  // X1: kart 2.000 (01.09; 20.12 / 20.01.2027), şüpheli 1.000 (10.12) → parça vadesi 20.12; şüpheliden SONRA kesilen satış faturası 500 (15.12, vade 15.12 — parçadan ERKEN, şüphesiz).
  ids.X1kart = await kart("X1 kart", ids.X1, "2026-09-01", 2000, [["2026-12-20", 1000], ["2027-01-20", 1000]]);
  for (const [k, t] of [["R1", 1000], ["R2", 1000], ["R8", 1000], ["C", 1000], ["R6", 2000], ["R7", 2000], ["X2", 2000], ["R9", 1000], ["X1", 1000]]) await must(`${k} şüpheli`, api.post(`/api/workspace/accounts/${ids[k]}/doubtful`, { amount: String(t), date: "2026-12-10", reason: "lawsuit", note: "Dava" }));
  await inv(api, "X1 satış", { kind: "sale", accountId: ids.X1, issueDate: "2026-12-15", lines: hizmet(500), payment: { ...open, dueDate: "2026-12-15" } });
  for (const k of ["R6", "R7", "X2"]) {
    const p = await must(`${k} kart oku`, api.get(`/api/workspace/plans/${ids[`${k}kart`]}`));
    const items = p.items || p.plan?.items || [];
    ids[`${k}i2`] = items.find(i => i.dueDate === "2026-10-20")?.id;
    ids[`${k}i3`] = items.find(i => i.dueDate === "2027-02-20")?.id;
  }
  return ids;
}
const payD = (api, label, planId, amount, date, extra = {}) => must(label, api.post(`/api/workspace/plans/${planId}/entries`, { kind: "in", amount: String(amount), date, method: "cash", cashForce: true, ...extra }));
async function p345dSonra(api, ids) {
  await payD(api, "R1 tahsilat", ids.R1kart, 400, "2027-01-03");
  await must("R1 iade", api.post(`/api/workspace/plans/${ids.R1kart}/entries`, { kind: "out", amount: "400", date: "2027-01-04", method: "cash", cashForce: true }));
  await payD(api, "R2 tahsilat", ids.R2kart, 1300, "2027-01-03", { overpay: true });
  await must("R2 iade", api.post(`/api/workspace/plans/${ids.R2kart}/entries`, { kind: "out", amount: "500", date: "2027-01-04", method: "cash", cashForce: true }));
  await payD(api, "R6 bağlı 2. taksit", ids.R6kart, 1200, "2027-01-03", { itemId: ids.R6i2, overpay: true });
  await payD(api, "R7 bağlı 3. taksit", ids.R7kart, 300, "2027-01-03", { itemId: ids.R7i3 });
  await payD(api, "R8 tahsilat 1", ids.R8kart, 300, "2027-01-02");
  await payD(api, "R8 tahsilat 2", ids.R8kart, 500, "2027-01-04");
  await payD(api, "R9 kart tahsilatı", ids.R9kart, 400, "2027-01-03");
  await must("X1 bağsız", api.post(`/api/workspace/accounts/${ids.X1}/entries`, { kind: "in", amount: "300", date: "2027-01-03", method: "cash", cashForce: true }));
  await payD(api, "X2 bağlı 2. taksit", ids.X2kart, 500, "2027-01-03", { itemId: ids.X2i2 });
  await payD(api, "C tahsilat", ids.Ckart, 400, "2027-01-04");
}
async function okuD(side, ids) {
  const ay = await must("Alacak Yaşlandırma", side.api.get("/api/workspace/report-center/alacak-yaslandirma"));
  const satir = {};
  const cariKart = {};
  const kart = {};
  for (const [key, ad] of Object.entries(ADLAR_D)) {
    const row = ay.rows.find(r => r[0] === ad);
    satir[key] = row ? Object.fromEntries(ay.headers.map((h, i) => [h, row[i]])) : null;
    const card = await must("cari kartı", side.api.get(`/api/workspace/accounts/${ids[key]}`));
    cariKart[key] = [Math.round(Number(card.totals?.balance ?? card.balance) * 100), Math.round(Number(card.totals?.overdueDebt) * 100)];
    const p = await must("Taksit Kartı", side.api.get(`/api/workspace/plans/${ids[`${key}kart`]}`));
    const pl = p.plan || p;
    kart[key] = {
      odenen: Math.round(Number(pl.totals?.paid ?? pl.paid) * 100),
      kalan: Math.round(Number(pl.totals?.remaining ?? pl.remaining) * 100),
      taksit: (p.items || pl.items || []).map(i => `${i.dueDate} ${i.amount} ${i.paid} ${i.remaining} ${i.state}`),
    };
  }
  const na = await must("Nakit Akış", side.api.get("/api/workspace/overview/nakit-akisi?from=2027-01-05&to=2027-06-30&overdue=1"));
  const akis = list => (list || []).filter(r => kodOfD(r.party)).map(r => `${kodOfD(r.party)} ${String(r.party).endsWith(" kart") ? "kart " : ""}${r.date} ${r.amount} ${r.source || ""} ${r.label || ""}`.trim());
  const nakit = [...akis(na.rows), ...akis(na.overdue?.items || na.overdue?.rows || na.overdue)].sort();
  const du = await must("Takvim", side.api.get("/api/workspace/dues"));
  const takvim = [...(du.items || []), ...(du.overdue || []), ...(du.rows || [])]
    .map(i => [JSON.stringify(i).match(/"(R\d|X\d|C) /)?.[1], i]).filter(([k]) => k).map(([k, i]) => `${k} ${i.date || i.dueDate || ""} ${i.amount ?? ""} ${i.label || i.title || ""}`).sort();
  const gt = await must("Geciken Taksitler", side.api.get("/api/workspace/report-center/geciken-taksitler"));
  const geciken = (gt.rows || []).filter(r => kodOfD(r[0]) || kodOfD(r[1])).map(r => r.join(" | ")).sort();
  const miz = (await hesapMizani(side.api, "2027-01-01", "2027-12-31")).rows;
  const mizan = Object.fromEntries(["120", "128", "129"].map(code => [code, miz[code]?.balance ?? null]));
  return { satir, cariKart, kart, nakit, takvim, geciken, mizan, ozet: ay.summary };
}
// ELLE (K sonrası işlemlerden sonra; rapor günü 05.01.2027): [VG, 1–30, 31–60, 61–90, 90+, Faturasız, Şüpheli, Toplam], cari kartı [bakiye, Gecikmiş], Taksit Kartı [Ödenen, Kalan] (TL).
export const BEKLENEN_D = {
  // karta 400 → 128 600; tahsilat şüpheli 1. taksidi (devirsizde fatura 400 şüphesiz gecikmiş, kart 2. taksit 400 ödenmiş — devirsiz dosyada bağsız 1.000 kartın 1. taksitini kapatmıştı)
  R9: { dilim: [600, 0, 1000, 0, 0, 0, 600, 1600], kart: [1600, 400], taksit: [1400, 600] },
  // bağlı 1.200: 2. taksit 1.000 + artan 200 en erken açık taksite (1. taksit, şüpheli) → 1. taksit 800 (90+, şüpheli 800), 3. taksit 1.000 VG
  R6: { dilim: [1000, 0, 0, 0, 800, 0, 800, 1800], kart: [1800, 0], taksit: [1200, 1800] },
  // bağlı 300 3. taksit; 128 1.700 → 1. taksit 1.000 + 2. taksit 700 şüpheli; 2. taksit açık şüphesiz 300 (61–90 → gecikmiş 300)
  R7: { dilim: [700, 0, 0, 1000, 1000, 0, 1700, 2700], kart: [2700, 300], taksit: [300, 2700] },
  // 300 + 500 şüpheli 1. taksidi → 1. taksit 200 (31–60, şüpheli), 2. taksit 1.000 VG
  R8: { dilim: [1000, 0, 200, 0, 0, 0, 200, 1200], kart: [1200, 0], taksit: [800, 1200] },
  // tahsilat 400 + iade 400 → kart değişmez; 128 600 → 1. taksit 1.000 (şüpheli 600, gecikmiş 400)
  R1: { dilim: [1000, 0, 1000, 0, 0, 0, 600, 2000], kart: [2000, 400], taksit: [0, 2000] },
  // tahsilat 1.300 − iade 500 = 800 → 1. taksit 200 kalan (128 0 — tahsilat 1.300 şüpheliyi kapatmıştı); gecikmiş 200
  R2: { dilim: [1000, 0, 200, 0, 0, 0, 0, 1200], kart: [1200, 200], taksit: [800, 1200] },
  // bağsız 300 önce fatura (vade 15.12) → fatura 200 + 1. taksit 1.000 (şüpheli 700, şüphesiz 300) — 1–30 1.200, gecikmiş 500
  X1: { dilim: [1000, 1200, 0, 0, 0, 0, 700, 2200], kart: [2200, 500], taksit: [0, 2000] },
  // bağlı 500 2. taksit → 2. taksit 500 (61–90), 1. taksit 1.000 (90+); şüpheli 1.500
  X2: { dilim: [1000, 0, 0, 500, 1000, 0, 1500, 2500], kart: [2500, 0], taksit: [500, 2500] },
  // karta 400 şüpheli 1. taksidi (önceki dar kontrolün C carisi)
  C: { dilim: [1000, 0, 600, 0, 0, 0, 600, 1600], kart: [1600, 0], taksit: [400, 1600] },
};

describe("2.5.3 P345d — devirli kart parçası kalem kimliğiyle; bağlı tahsilatın artanı; yaşlandırmada parçanın kuyruk kalanı; parça kartın taksitinde (devirli = devirsiz)", () => {
  let devirsiz;
  let devirli;
  let ids;
  let once;
  let sonra;
  before(async () => {
    devirsiz = await boot({ now: NOW });
    tracked.push(devirsiz);
    ids = await p345dVeri(devirsiz.api);
    devirli = await devirliKur(devirsiz, { K, now: NOW });
    tracked.push(devirli);
    await must("Dönem Kilidi K", devirsiz.api.put("/api/admin/period-lock", { lockedUntil: K, force: true }));
    once = { devirsiz: await okuD(devirsiz, ids), devirli: await okuD(devirli, ids) };
    for (const side of [devirsiz, devirli]) await p345dSonra(side.api, ids);
    sonra = { devirsiz: await okuD(devirsiz, ids), devirli: await okuD(devirli, ids) };
    for (const [ad, s] of [["önce", once], ["sonra", sonra]]) {
      for (const taraf of ["devirsiz", "devirli"]) {
        const x = s[taraf];
        console.log(`# P345d ${ad} ${taraf}`, JSON.stringify({ dilim: Object.fromEntries(KODLAR_D.map(k => [k, dilim(x.satir[k]).map(v => v / 100)])), cariKart: x.cariKart, kart: x.kart, nakit: x.nakit, takvim: x.takvim, geciken: x.geciken, mizan: x.mizan }));
      }
    }
  });

  it("devirsiz dosya elle yazılmış dilimlerde, cari kartında ve Taksit Kartı'nda (kâhin)", () => {
    for (const [key, want] of Object.entries(BEKLENEN_D)) {
      assert.deepEqual(dilim(sonra.devirsiz.satir[key]), want.dilim.map(TL), `devirsiz ${key} dilimleri`);
      assert.deepEqual(sonra.devirsiz.cariKart[key], want.kart.map(TL), `devirsiz ${key} cari kartı`);
      assert.deepEqual([sonra.devirsiz.kart[key].odenen, sonra.devirsiz.kart[key].kalan], want.taksit.map(TL), `devirsiz ${key} Taksit Kartı`);
    }
  });
  it("madde 1 (YÜKSEK-1) — fatura payının parçası karta eşlenmez: R9 Gecikmiş 400, VG 600 · 31–60 1.000, kart 1.400 / 600; devirli = devirsiz", () => {
    assert.deepEqual(sonra.devirli.cariKart.R9, BEKLENEN_D.R9.kart.map(TL), `R9 cari kartı (bakiye, Gecikmiş): ${JSON.stringify(sonra.devirli.cariKart.R9)}`);
    assert.deepEqual(dilim(sonra.devirli.satir.R9), BEKLENEN_D.R9.dilim.map(TL), "R9 dilimleri");
    assert.deepEqual([sonra.devirli.kart.R9.odenen, sonra.devirli.kart.R9.kalan], BEKLENEN_D.R9.taksit.map(TL), "R9 Taksit Kartı");
    // Nakit Akış: fatura kalanı 400 (devirli dosyada K öncesi faturanın kalemi cariden — önceden var olan gösterim; tutar ve gün aynı) + kartın 2. taksiti 600.
    const r9 = sonra.devirli.nakit.filter(r => r.startsWith("R9 "));
    assert.ok(r9.includes("R9 kart 2027-01-20 600 plan 2. taksit (kalan)") && r9.some(r => r.startsWith("R9 2026-11-20 400 ")), `R9 Nakit Akış: ${JSON.stringify(r9)}`);
    assert.ok(sonra.devirli.takvim.some(r => r.startsWith("R9 2026-11-20 400 ")), `R9 takvimde gecikmiş 400: ${JSON.stringify(sonra.devirli.takvim)}`);
  });
  it("madde 2 (YÜKSEK-2) — bağlı tahsilatın artanı önce kartın öbür parçasına; yaşlandırma parçanın kuyruk kalanıyla: R6 Gecikmiş 0, VG 1.000 · 90+ 800; X2 61–90 500 · 90+ 1.000", () => {
    for (const key of ["R6", "X2"]) {
      assert.deepEqual(sonra.devirli.cariKart[key], BEKLENEN_D[key].kart.map(TL), `${key} cari kartı: ${JSON.stringify(sonra.devirli.cariKart[key])}`);
      assert.deepEqual(dilim(sonra.devirli.satir[key]), BEKLENEN_D[key].dilim.map(TL), `${key} dilimleri`);
      assert.deepEqual(sonra.devirli.nakit.filter(r => r.startsWith(`${key} `)), sonra.devirsiz.nakit.filter(r => r.startsWith(`${key} `)), `${key} Nakit Akış devirli = devirsiz`);
    }
    assert.deepEqual(sonra.devirli.nakit.filter(r => r.startsWith("R6 ")), ["R6 kart 2027-02-20 1000 plan 3. taksit"], "R6 Nakit Akış");
  });
  it("madde 3 (ORTA-1) — parçanın şüphesiz kalanı kart taksiti: R7 '2. taksit (kalan)' 300, X1 '1. taksit (kalan)' 300; 'Tahsil Edilecek Borç' YOK", () => {
    assert.deepEqual(sonra.devirli.nakit.filter(r => r.startsWith("R7 ")), ["R7 kart 2026-10-20 300 plan 2. taksit (kalan)", "R7 kart 2027-02-20 700 plan 3. taksit (kalan)"], `R7 Nakit Akış: ${JSON.stringify(sonra.devirli.nakit.filter(r => r.startsWith("R7 ")))}`);
    assert.deepEqual(sonra.devirli.takvim.filter(r => r.startsWith("R7 ")), ["R7 2026-10-20 300 2. taksit"], "R7 takvim");
    const x1 = sonra.devirli.nakit.filter(r => r.startsWith("X1 "));
    assert.ok(x1.includes("X1 kart 2026-12-20 300 plan 1. taksit (kalan)") && x1.some(r => r.startsWith("X1 2026-12-15 200 ")), `X1 Nakit Akış (fatura 200 + 1. taksit 300): ${JSON.stringify(x1)}`);
    assert.ok(sonra.devirli.takvim.includes("X1 2026-12-20 300 1. taksit"), `X1 takvim: ${JSON.stringify(sonra.devirli.takvim)}`);
    for (const key of ["R7", "X1"]) {
      assert.deepEqual(dilim(sonra.devirli.satir[key]), BEKLENEN_D[key].dilim.map(TL), `${key} dilimleri (tutar DEĞİŞMEZ)`);
      assert.deepEqual(sonra.devirli.cariKart[key], BEKLENEN_D[key].kart.map(TL), `${key} cari kartı`);
    }
    for (const s of [once, sonra]) assert.ok(!s.devirli.takvim.some(r => /^(R[1-8]|X2|C) .*Tahsil Edilecek Borç/.test(r)), `kart carilerinde takvimde 'Tahsil Edilecek Borç' yok: ${JSON.stringify(s.devirli.takvim)}`);
  });
  it("madde 4 (ORTA-2, S-DKP345C-1 = A) — Taksit Kartları devirsiz gibi: Ödenen / Kalan, taksit satırları ve durum; Geciken Taksitler aynı", () => {
    for (const key of ["R8", "R6", "R9", "C", "R1", "R2"]) assert.deepEqual([sonra.devirli.kart[key].odenen, sonra.devirli.kart[key].kalan], BEKLENEN_D[key].taksit.map(TL), `${key} Taksit Kartı Ödenen / Kalan`);
    for (const [ad, s] of [["önce", once], ["sonra", sonra]]) {
      for (const key of KODLAR_D) assert.deepEqual(s.devirli.kart[key], s.devirsiz.kart[key], `${ad} ${key} Taksit Kartı devirli = devirsiz`);
      assert.deepEqual(s.devirli.geciken, s.devirsiz.geciken, `${ad} Geciken Taksitler devirli = devirsiz`);
    }
  });
  it("bütün cariler devirli = devirsiz (yaşlandırma satırı, cari kartı, takvim, Nakit Akış — kart satırları); Mizan 120 / 128 / 129 ve özet aynı", () => {
    for (const [ad, s] of [["önce", once], ["sonra", sonra]]) {
      for (const key of KODLAR_D) {
        assert.deepEqual(s.devirli.satir[key], s.devirsiz.satir[key], `${ad} ${key} yaşlandırma satırı`);
        assert.deepEqual(s.devirli.cariKart[key], s.devirsiz.cariKart[key], `${ad} ${key} cari kartı`);
        const kartSatiri = list => list.filter(r => r.startsWith(`${key} kart `));
        assert.deepEqual(kartSatiri(s.devirli.nakit), kartSatiri(s.devirsiz.nakit), `${ad} ${key} Nakit Akış kart satırları`);
      }
      for (const key of ["R1", "R2", "R6", "R7", "R8", "C", "X2"]) assert.deepEqual(s.devirli.takvim.filter(r => r.startsWith(`${key} `)), s.devirsiz.takvim.filter(r => r.startsWith(`${key} `)), `${ad} ${key} takvim`);
      assert.deepEqual(s.devirli.mizan, s.devirsiz.mizan, `${ad} Mizan`);
      assert.deepEqual(s.devirli.ozet, s.devirsiz.ozet, `${ad} Alacak Yaşlandırma özeti`);
    }
  });
  it("devrin parça kimliği: kart kaleminin payı `t.<taksit>` (o taksitin kimliği), fatura payı `i.<fatura>`", () => {
    const parca = id => devirli.store.all("SELECT id, amount, due_date AS vade FROM account_entries WHERE id LIKE 'devir-%-supheli-%' AND account_id = ? ORDER BY id", id).map(r => [r.id.replace(/^devir-\d{4}-supheli-[^:]+/, ""), Math.round(r.amount * 100) / 100, r.vade]);
    const items = key => devirsiz.store.all("SELECT id, due_date AS vade FROM plan_items WHERE plan_id = ? ORDER BY seq", ids[`${key}kart`]);
    const [r6a, r6b] = items("R6");
    assert.deepEqual(parca(ids.R6), [[`:1t.${r6a.id}`, 1000, "2026-09-20"], [`:2t.${r6b.id}`, 1000, "2026-10-20"]], "R6 iki taksit parçası");
    assert.deepEqual(parca(ids.R9), [[`:1i.${faturalar.R9f}`, 1000, "2026-11-20"]], "R9 fatura payı (karta eşlenmez)");
  });
});
