// 2.5.3 P1c — kapsayan Mevcut Borç kartı (KS41-2 = B, KS42-1 = A, KS42-2 = A, KS42-4 = A, KS43-1 = A) ve iade iptali (KS43-2 = A, KS44-1 = A).
// Kararlar (AYNEN, girdi docs/devir/2.5.3-DEVAM/p1c-girdi.md §1; 2.5.3 iş listesi D BM-253-SORU-1 / -5 / -7 / -9):
//   KS41-2 = B: faturanın tamamını içine alan Mevcut Borç kartı + kilit varken iade 300 → kart 900 / Kalan 600; sınır görünen Kalan → 700 'Kalanı Aşan Tutar' reddi (bakiye 600, 15.03 gecikmiş 300).
//   KS42-1 = A: kart seçilmeden alınan paranın payı varken Taksit Tahsilatı sınırı GÖRÜNEN Kalan; aşan RET.
//   KS42-2 = A: 'Fazlasını Avans Yaz'lı aşanda fazla = tutar − görünen Kalan, avans; iade belgesinde açık 0.
//   KS42-4 = A: kilitliyken yazılmış iade, kilit kalkınca kart iade KAYDINA göre küçülür.
//   KS43-1 = A: kilitli iadeli Mevcut Borç kartında 'Fazlasını Avans Yaz' ile görünen Kalan'ı aşan tahsilatta 'Tahsil Edilen' alınan paranın tamamı (700).
//   KS43-2 = A: avanslı aşan tahsilattan sonra kilit kalkar ya da iade iptal edilirse kayıt yazıldığı andaki bölünmeyle kalır.
//   KS44-1 = A: sınıfı bitmiş, yeniden açık kalan kartta 'Tahsil Edilen' karttan alınan paranın tamamı (700).
// Kurgular ve beklenen sayılar cari kâhininin elle senaryolarından AYNEN (test/bagimsiz/cari/senaryolar — yalnız OKUNDU; kâhin modeli okunmadı); programın kodundan TÜRETİLMEDİ.
// Yapım listesi kayıtlarının hücre bağı (girdi §6, 41 kayıt): her hücrenin adı senaryo adını taşır; anahtarlar hücrenin beklenen tablosunda AYNI adla (k1:kart:KM1:toplam …).
//   k40-16 / k40-17 → (K2a / K2b); k42-02 → (K1); k42-03 → (K3); k43-01 → (K4); k43-02 → (K5); k44-01 → (K7); k45-01 → (K8). k43-04 (KS42-4 / KS43-2 kilit kalkar) → (K6) koruma.
// DERS 59 — hangi yanlış kod bu testi geçerdi? (senaryoların kendi ders 59 yanıtları AYNEN geçerli; burada özet)
//   (K1) kartı iadeyle küçülten kod (2.5.2 / KS41-2 C) Toplam 600 → kırmızı; sınırı kart Toplam'ı − karttan alınan (900) tutan kod M1 700'ü KABUL eder (bakiye −100) → kırmızı;
//        eşit tutarı reddeden kod M2 → kırmızı; 600,01'i kabul eden kod M3 → kırmızı.
//   (K3 / K4) sınırı '2.5.1'deki gibi' (600 — kart dışı payı saymayan) okuyan kod N1 550 / N3 500,01 / N4 600'ü KABUL eder → kırmızı; kartı carinin bakiyesine kırpan kod
//        (2.5.2) Toplam 500, Ödenen 0, gecikmiş 400 → kırmızı.
//   (K5) tamamını karta yazan kod (KS42-2 B) taksit3 Ödenen 100 / IA2 açık > 0 → kırmızı; 'Tahsil Edilen'i kartı kapatan kısım yapan kod 600 / 500 → kırmızı; kart seçilmeden
//        alınanı da sayan kod KA2 800 → kırmızı.
//   (K6) kilit kalkınca kartı küçültmeyen kod Toplam 900 / Kalan 300 → kırmızı; 'Tahsil Edilen'i 600 gösteren kod → kırmızı.
//   (K7 / K8) iade iptalinde bölünmeyi yeniden yapan kod (700'ün tamamı karta) k44-01 Kalan 200, gecikmiş 150 → kırmızı; avansı karta döndürmeyen kod k45-01 Kalan 300 / gecikmiş 300 →
//        kırmızı; 'Tahsil Edilen'i kuyruktaki ödenen yapan kod k45-01 800 → kırmızı; karta bağlanan kısmı gösteren kod 600 / 500 → kırmızı.
//   Ayırt edemediği: k44-01 bakiye (iki okumada 350 — yalnız bilgi).
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, rmSync } from "node:fs";
import path from "node:path";
import { tmpdir } from "node:os";
import { describe, it } from "node:test";
import { CURRENT, bootVersion } from "./guvenilirlik/surumler.mjs";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const kurus = value => Math.round((Number(value) || 0) * 100);
const tlMetin = k => (k / 100).toFixed(2).replace(".", ",");
const bekle = () => new Promise(resolve => setTimeout(resolve, 15));

// Senaryo adımları (kâhin dilinin alt kümesi; alanlar senaryo dosyalarındaki gibi). Kart ve fatura dışındaki her adım verilen tarihle yazılır.
async function kos(api, adimlar) {
  const ids = { cari: {}, fatura: {}, satir: {}, kart: {}, durum: {}, yanit: {} };
  const ok = async (label, promise) => {
    const res = await promise;
    assert.ok(res.status >= 200 && res.status < 300, `${label}: ${res.status} ${JSON.stringify(res.data).slice(0, 400)}`);
    return res.data;
  };
  for (const a of adimlar) {
    switch (a.islem) {
      case "cari_ac":
        ids.cari[a.ad] = (await ok(a.id, api.post("/api/workspace/accounts", { name: a.isim, type: "customer", registeredOn: "2026-09-01" }))).id;
        break;
      case "fatura": {
        const adet = a.adet || 1;
        const payment = a.taksit ? { rest: "installments", installments: { count: a.taksit.sayi, firstDue: a.taksit.ilkVade, everyMonths: 1 } } : { rest: "open" };
        const f = await ok(a.id, api.post("/api/workspace/invoices", { kind: "sale", accountId: ids.cari[a.cari], issueDate: a.tarih, lines: [{ name: "Hizmet", qty: adet, unitPrice: tlMetin(kurus(a.tutar) / adet), discountRate: 0, vatRate: 0 }], payment, force: true, cashForce: true }));
        ids.fatura[a.ad] = f.id;
        ids.satir[a.ad] = f.lines?.[0]?.id || (await ok("fatura", api.get(`/api/workspace/invoices/${f.id}`))).lines[0].id;
        break;
      }
      case "kart_ac": {
        const r = await ok(a.id, api.post("/api/workspace/plans", { name: `Kart ${a.ad}`, registeredOn: a.tarih, total: tlMetin(kurus(a.tutar)), accountId: ids.cari[a.cari], mode: "auto", count: String(a.taksit), firstDue: a.ilkVade, coversBalance: true }));
        ids.kart[a.ad] = r.id ?? r.plan?.id;
        break;
      }
      case "donem_kilitle":
        await bekle();
        await ok(a.id, api.put("/api/admin/period-lock", { lockedUntil: a.tarih || "", force: true }));
        await bekle();
        break;
      case "tahsilat":
        await ok(a.id, api.post(`/api/workspace/accounts/${ids.cari[a.cari]}/entries`, { kind: "in", amount: tlMetin(kurus(a.tutar)), date: a.tarih, method: "cash", cashForce: true, similarOk: true, note: a.id }));
        break;
      case "borc":
        await ok(a.id, api.post(`/api/workspace/accounts/${ids.cari[a.cari]}/entries`, { kind: "debt", amount: tlMetin(kurus(a.tutar)), date: a.tarih, note: a.id, dueDate: a.vade }));
        break;
      case "iade":
        ids.fatura[a.ad] = (await ok(a.id, api.post("/api/workspace/invoices", { kind: "sale_return", originalId: ids.fatura[a.fatura], issueDate: a.tarih, lines: [{ originLineId: ids.satir[a.fatura], qty: a.adet }], payment: {}, force: true, cashForce: true }))).id;
        break;
      case "kart_tahsilat": {
        const planId = a.fatura ? (await ok("fatura", api.get(`/api/workspace/invoices/${ids.fatura[a.fatura]}`))).planId : ids.kart[a.kayit];
        const r = await api.post(`/api/workspace/plans/${planId}/entries`, { kind: "in", amount: tlMetin(kurus(a.tutar)), date: a.tarih, method: "cash", cashForce: true, similarOk: true, ...(a.fazlasiniAvansYaz ? { overpay: true } : {}) });
        ids.durum[a.id] = r.status >= 200 && r.status < 300 ? "ok" : "ret";
        ids.yanit[a.id] = r;
        break;
      }
      case "kart_kapat":
      case "kart_yeniden_ac": {
        const planId = (await ok("fatura", api.get(`/api/workspace/invoices/${ids.fatura[a.fatura]}`))).planId;
        await ok(a.id, api.put(`/api/workspace/plans/${planId}`, { status: a.islem === "kart_kapat" ? "closed" : "active" }));
        break;
      }
      case "fatura_iptal": {
        const r = await api.post(`/api/workspace/invoices/${ids.fatura[a.fatura]}/cancel`, { reason: "P1c denemesi" });
        ids.durum[a.id] = r.status >= 200 && r.status < 300 ? "ok" : "ret";
        ids.yanit[a.id] = r;
        break;
      }
      default:
        throw new Error(`adım bilinmiyor: ${a.islem}`);
    }
  }
  return ids;
}
// Okuma: kâhin sürücüsünün okuduğu alanlar (kart penceresi totals.total / paid / remaining, taksit satırının paid; cari kartı totals.balance / overdueDebt; fatura kartı open; Kasa).
async function oku(api, ids, anahtarlar) {
  const out = {};
  const cache = new Map();
  const get = async url => {
    if (!cache.has(url)) cache.set(url, (await api.get(url)).data);
    return cache.get(url);
  };
  for (const key of anahtarlar) {
    const [, tur, ad, alan] = key.split(":");
    if (key.startsWith("adim:")) out[key] = ids.durum[key.split(":")[1]] ?? "yok";
    else if (key === "k1:kasa") out[key] = kurus((await get("/api/workspace/cash")).totals?.balance);
    else if (tur === "cari") {
      const t = (await get(`/api/workspace/accounts/${ids.cari[ad]}`)).totals || {};
      out[key] = kurus(alan === "bakiye" ? t.balance : t.overdueDebt);
    } else if (tur === "fatura") out[key] = kurus((await get(`/api/workspace/invoices/${ids.fatura[ad]}`)).open);
    else if (tur === "kart" && ad === "fatura") {
      const planId = (await get(`/api/workspace/invoices/${ids.fatura[alan]}`)).planId;
      const d = await get(`/api/workspace/plans/${planId}`);
      const f = key.split(":")[4];
      out[key] = f === "kapali" ? d.status === "closed" : kurus(f === "toplam" ? d.totals?.total : d.totals?.remaining);
    } else if (tur === "kart") {
      const d = await get(`/api/workspace/plans/${ids.kart[ad]}`);
      const m = /^taksit(\d+)$/.exec(alan);
      if (m) {
        const item = (d.items || [])[Number(m[1]) - 1];
        out[key] = item ? kurus(item.paid) : "okunamadı";
      } else out[key] = kurus({ toplam: d.totals?.total, odenen: d.totals?.paid, kalan: d.totals?.remaining }[alan]);
    } else throw new Error(`anahtar bilinmiyor: ${key}`);
  }
  return out;
}
const cell = (name, bugun, adimlar, beklenen, ek = null) => it(name, { timeout: 600_000 }, async t => {
  const tmpRoot = process.env.TMPDIR || tmpdir();
  mkdirSync(tmpRoot, { recursive: true });
  const root = mkdtempSync(path.join(tmpRoot, "p1c-kart-"));
  const dirs = { dataDir: path.join(root, "data"), backupDir: path.join(root, "backups") };
  const a = await bootVersion(CURRENT, { ...dirs, now: { time: `${bugun}T09:00:00+03:00` }, integrityScan: false });
  try {
    const api = await a.login();
    const ids = await kos(api, adimlar);
    const got = await oku(api, ids, Object.keys(beklenen));
    t.diagnostic(JSON.stringify(got));
    const fark = Object.keys(beklenen).filter(key => JSON.stringify(got[key]) !== JSON.stringify(beklenen[key])).map(key => `${key}: program ${JSON.stringify(got[key])} ≠ beklenen ${JSON.stringify(beklenen[key])}`);
    assert.deepEqual(fark, [], fark.join("; "));
    if (ek) await ek({ api, ids, store: a.app.store, t });
  } finally {
    await a.close();
    rmSync(root, { recursive: true, force: true });
  }
});

// Ortak kurgu parçaları (senaryolarda AYNEN): F 01.12.2026 900 (3 adet), Mevcut Borç kartı 900 (02.12; 3 × 300 — 01.02 / 01.03 / 01.04.2027), Dönem Kilidi 31.12.2026.
const cari = ad => ({ id: `c-${ad}`, islem: "cari_ac", ad, isim: `P1c ${ad}` });
const fatura = (ad, c) => ({ id: `f-${ad}`, islem: "fatura", ad, cari: c, tutar: "900", tarih: "2026-12-01", adet: 3 });
const kart = (ad, c) => ({ id: `kt-${ad}`, islem: "kart_ac", ad, cari: c, tutar: "900", taksit: 3, ilkVade: "2027-02-01", tarih: "2026-12-02" });
const kilit = (id, tarih) => ({ id, islem: "donem_kilitle", tarih });
const iade = (ad, f, tarih = "2027-01-10") => ({ id: `i-${ad}`, islem: "iade", ad, fatura: f, adet: 1, tarih });
const bagsiz = (c, tutar = "100", tarih = "2027-01-05") => ({ id: `b-${c}`, islem: "tahsilat", cari: c, tutar, tarih });
const kartT = (id, kayit, tutar, avans = false) => ({ id, islem: "kart_tahsilat", kayit, tutar, tarih: "2027-01-20", ...(avans ? { fazlasiniAvansYaz: true } : {}) });
const kurgu = (c, f, k) => [cari(c), fatura(f, c), kart(k, c)];

describe("2.5.3 P1c — kapsayan Mevcut Borç kartı (KS41-2 = B, KS42-1 = A, KS42-2 = A, KS42-4 = A, KS43-1 = A)", () => {
  cell("(K1) k42-02-c5c-ks41-2-kapsayan-kart-gorunen-kalan-siniri — kart küçülmez (Toplam 900), sınır görünen Kalan 600: 700 RET, 600 KABUL, 600,01 RET", "2027-03-02",
    [...kurgu("M1", "FM1", "KM1"), ...kurgu("M2", "FM2", "KM2"), ...kurgu("M3", "FM3", "KM3"), kilit("kilit", "2026-12-31"), iade("IM1", "FM1"), iade("IM2", "FM2"), iade("IM3", "FM3"),
      kartT("t-M1", "KM1", "700"), kartT("t-M2", "KM2", "600"), kartT("t-M3", "KM3", "600,01")],
    {
      "adim:t-M1:durum": "ret", "adim:t-M2:durum": "ok", "adim:t-M3:durum": "ret",
      "k1:cari:M1:bakiye": 60000, "k1:cari:M1:gecikmis": 30000, "k1:kart:KM1:toplam": 90000, "k1:kart:KM1:kalan": 60000, "k1:kart:KM1:odenen": 0, "k1:kart:KM1:taksit3": 0,
      "k1:cari:M2:bakiye": 0, "k1:cari:M2:gecikmis": 0, "k1:kart:KM2:toplam": 90000, "k1:kart:KM2:kalan": 0, "k1:kart:KM2:odenen": 60000, "k1:kart:KM2:taksit3": 0,
      "k1:cari:M3:bakiye": 60000, "k1:cari:M3:gecikmis": 30000, "k1:kart:KM3:toplam": 90000, "k1:kart:KM3:kalan": 60000, "k1:kart:KM3:taksit3": 0, "k1:kasa": 60000,
    },
    async ({ ids, store, t }) => {
      // KS41-2 ret iletisi: açık Türkçe cümle — ne oldu, kartın görünen Kalan'ı, ne yapmalı; kayıt yazılmaz.
      const r = ids.yanit["t-M1"];
      t.diagnostic(`${r.status} ${JSON.stringify(r.data)}`);
      assert.equal(r.status, 409);
      const text = String(r.data?.error || r.data?.message || "");
      assert.match(text, /Kalan'ı/);
      assert.match(text, /600,00/);
      assert.match(text, /700,00/);
      assert.match(text, /iade/);
      assert.doesNotMatch(text, /\b(plan|card|overpay|remaining)\b/i, "iletide iç kod / İngilizce yok");
      assert.equal(store.get("SELECT COUNT(*) AS n FROM plan_entries WHERE plan_id = ?", ids.kart.KM1).n, 0, "ret hiçbir kayıt yazmaz");
    });
  for (const [bugun, gecikmis, ad] of [["2027-03-15", 30000, "k40-16-c5c-kilit-c-fatura-ile-iade-arasi-15-03"], ["2027-04-15", 60000, "k40-17-c5c-kilit-c-fatura-ile-iade-arasi-15-04"]]) {
    cell(`(K2) ${ad} — kilit 31.12 → iade 10.01 → kilit 15.12 (fatura hâlâ kilitli): kart 900, sınır görünen Kalan 600 → 700 RET`, bugun,
      [...kurgu("M", "FM", "KM"), kilit("kilit", "2026-12-31"), iade("IM", "FM"), kilit("kilit2", "2026-12-15"), kartT("kt-M2", "KM", "700")],
      { "adim:kt-M2:durum": "ret", "k1:cari:M:bakiye": 60000, "k1:cari:M:gecikmis": gecikmis, "k1:kart:KM:toplam": 90000, "k1:kart:KM:kalan": 60000, "k1:kart:KM:taksit3": 0 });
  }
  cell("(K3) k42-03-c5c-ks42-sus-siniflari — M4 kart dışı 100 + iade: görünen Kalan 500, 550 RET; M5 700 'Fazlasını Avans Yaz' KABUL (600 karta, 100 avans; Tahsil Edilen 700); K4 Yeniden Aç", "2027-03-02",
    [...kurgu("M4", "FM4", "KM4"), ...kurgu("M5", "FM5", "KM5"), cari("K4"), { id: "f-K4", islem: "fatura", ad: "FK4", cari: "K4", tutar: "900", tarih: "2026-12-01", adet: 3, taksit: { sayi: 3, ilkVade: "2027-02-01" } },
      kilit("kilit", "2026-12-31"), bagsiz("M4"), iade("IM4", "FM4"), iade("IM5", "FM5"),
      { id: "kk-K4", islem: "kart_kapat", fatura: "FK4", tarih: "2027-01-11" }, { id: "ky-K4", islem: "kart_yeniden_ac", fatura: "FK4", tarih: "2027-01-12" },
      kartT("t-M4", "KM4", "550"), kartT("t-M5", "KM5", "700", true), { id: "t-K4", islem: "kart_tahsilat", fatura: "FK4", tutar: "300", tarih: "2027-01-20" }],
    {
      "adim:t-M4:durum": "ret", "k1:cari:M4:bakiye": 50000, "k1:cari:M4:gecikmis": 20000, "k1:kart:KM4:toplam": 90000, "k1:kart:KM4:kalan": 50000, "k1:kart:KM4:odenen": 10000, "k1:kart:KM4:taksit1": 10000,
      "adim:t-M5:durum": "ok", "k1:cari:M5:bakiye": -10000, "k1:cari:M5:gecikmis": 0, "k1:kart:KM5:toplam": 90000, "k1:kart:KM5:kalan": 0, "k1:fatura:IM5:acik": 0,
      "k1:kart:KM5:taksit1": 30000, "k1:kart:KM5:taksit2": 30000, "k1:kart:KM5:taksit3": 0, "k1:kart:KM5:odenen": 70000,
      "adim:t-K4:durum": "ok", "k1:cari:K4:bakiye": 60000, "k1:cari:K4:gecikmis": 30000, "k1:kart:fatura:FK4:kalan": 60000, "k1:kart:fatura:FK4:kapali": false, "k1:kasa": 110000,
    });
  cell("(K4) k43-01-c5c-ks42-1-gorunen-kalan-kart-disi-pay — görünen Kalan 500 (900 − 100 − 300): 550 RET, 500 KABUL, 500,01 RET, 600 RET", "2027-03-02",
    [...kurgu("N1", "FN1", "KN1"), ...kurgu("N2", "FN2", "KN2"), ...kurgu("N3", "FN3", "KN3"), ...kurgu("N4", "FN4", "KN4"), kilit("kilit", "2026-12-31"),
      bagsiz("N1"), bagsiz("N2"), bagsiz("N3"), bagsiz("N4"), iade("IN1", "FN1"), iade("IN2", "FN2"), iade("IN3", "FN3"), iade("IN4", "FN4"),
      kartT("t-N1", "KN1", "550"), kartT("t-N2", "KN2", "500"), kartT("t-N3", "KN3", "500,01"), kartT("t-N4", "KN4", "600")],
    {
      "adim:t-N1:durum": "ret", "adim:t-N2:durum": "ok", "adim:t-N3:durum": "ret", "adim:t-N4:durum": "ret",
      "k1:cari:N1:bakiye": 50000, "k1:cari:N1:gecikmis": 20000, "k1:kart:KN1:toplam": 90000, "k1:kart:KN1:kalan": 50000, "k1:kart:KN1:odenen": 10000, "k1:kart:KN1:taksit1": 10000,
      "k1:cari:N2:bakiye": 0, "k1:cari:N2:gecikmis": 0, "k1:kart:KN2:toplam": 90000, "k1:kart:KN2:kalan": 0, "k1:kart:KN2:odenen": 60000, "k1:kart:KN2:taksit2": 30000, "k1:kart:KN2:taksit3": 0,
      "k1:cari:N3:bakiye": 50000, "k1:cari:N3:gecikmis": 20000, "k1:kart:KN3:toplam": 90000, "k1:kart:KN3:kalan": 50000, "k1:kart:KN3:odenen": 10000, "k1:kart:KN3:taksit1": 10000,
      "k1:cari:N4:bakiye": 50000, "k1:cari:N4:gecikmis": 20000, "k1:kart:KN4:toplam": 90000, "k1:kart:KN4:kalan": 50000, "k1:kart:KN4:odenen": 10000, "k1:kart:KN4:taksit1": 10000,
      "k1:fatura:IN1:acik": 0, "k1:fatura:IN2:acik": 0, "k1:kasa": 90000,
    });
  cell("(K5) k43-02-c5c-ks42-2-fazla-gorunen-kalandan-avans — 700 'Fazlasını Avans Yaz': A1 600 karta + 100 avans (DA2 60, DA1 40); A2 500 karta + 200 avans; Tahsil Edilen 700 / 700", "2027-03-02",
    [...kurgu("A1", "FA1", "KA1"), ...kurgu("A2", "FA2", "KA2"), kilit("kilit", "2026-12-31"), bagsiz("A2"), iade("IA1", "FA1"), iade("IA2", "FA2"),
      { id: "h-DA1", islem: "borc", cari: "A1", tutar: "60", tarih: "2027-01-15", vade: "2027-04-15" }, { id: "h-DA2", islem: "borc", cari: "A1", tutar: "60", tarih: "2027-01-16", vade: "2027-02-20" },
      kartT("t-A1", "KA1", "700", true), kartT("t-A2", "KA2", "700", true)],
    {
      "adim:t-A1:durum": "ok", "adim:t-A2:durum": "ok", "k1:cari:A1:bakiye": 2000, "k1:cari:A1:gecikmis": 0, "k1:fatura:IA1:acik": 0,
      "k1:kart:KA1:toplam": 90000, "k1:kart:KA1:kalan": 0, "k1:kart:KA1:taksit1": 30000, "k1:kart:KA1:taksit2": 30000, "k1:kart:KA1:taksit3": 0, "k1:kart:KA1:odenen": 70000,
      "k1:cari:A2:bakiye": -20000, "k1:cari:A2:gecikmis": 0, "k1:fatura:IA2:acik": 0, "k1:kart:KA2:toplam": 90000, "k1:kart:KA2:kalan": 0,
      "k1:kart:KA2:taksit2": 30000, "k1:kart:KA2:taksit3": 0, "k1:kart:KA2:odenen": 70000, "k1:kasa": 150000,
    });
  cell("(K6) k43-04-c5c-ks43-2-avansli-tahsilattan-sonra-kilit-kalkar — KS42-4: kilit kalkınca kart iade kaydıyla 600'e küçülür (Ödenen 700 > Toplam 600); bölünme yazıldığı andaki gibi", "2027-03-02",
    [...kurgu("S1", "FS1", "KS1"), kilit("kilit", "2026-12-31"), iade("IS1", "FS1"), kartT("t-S1", "KS1", "700", true), kilit("kilit0", "")],
    { "adim:t-S1:durum": "ok", "k1:cari:S1:bakiye": -10000, "k1:cari:S1:gecikmis": 0, "k1:kart:KS1:toplam": 60000, "k1:kart:KS1:kalan": 0, "k1:kart:KS1:odenen": 70000, "k1:fatura:IS1:acik": 0, "k1:kasa": 70000 });
});

describe("2.5.3 P1c — iade iptali (KS43-2 = A, KS44-1 = A)", () => {
  cell("(K7) k44-01-c5c-ks43-2-iade-iptal-baska-acik-borc — avanslı 700'den sonra iade İPTAL: bölünme değişmez (600 karta, 100 avans → D); t3 açık 300; Tahsil Edilen 700", "2027-02-16",
    [...kurgu("P1", "FP1", "KP1"), kilit("kilit", "2026-12-31"), iade("IP1", "FP1"), { id: "h-DP1", islem: "borc", cari: "P1", tutar: "150", tarih: "2027-01-15", vade: "2027-02-15" },
      kartT("t-P1", "KP1", "700", true), { id: "x-IP1", islem: "fatura_iptal", fatura: "IP1", tarih: "2027-01-25" }],
    {
      "adim:t-P1:durum": "ok", "adim:x-IP1:durum": "ok", "k1:cari:P1:bakiye": 35000, "k1:cari:P1:gecikmis": 5000, "k1:kart:KP1:toplam": 90000, "k1:kart:KP1:kalan": 30000,
      "k1:kart:KP1:taksit1": 30000, "k1:kart:KP1:taksit2": 30000, "k1:kart:KP1:taksit3": 0, "k1:kasa": 70000, "k1:kart:KP1:odenen": 70000,
    });
  cell("(K8) k45-01-c5c-ks44-1-iade-iptal-kart-disi-pay-avans-karta-doner — kart dışı 100, avanslı 700 (500 karta, 200 avans), iade İPTAL: avans karta döner (t3 200), Kalan 100; Tahsil Edilen 700", "2027-04-02",
    [...kurgu("Q1", "FQ1", "KQ1"), kilit("kilit", "2026-12-31"), bagsiz("Q1"), iade("IQ1", "FQ1"), kartT("t-Q1", "KQ1", "700", true), { id: "x-IQ1", islem: "fatura_iptal", fatura: "IQ1", tarih: "2027-01-25" }],
    {
      "adim:t-Q1:durum": "ok", "adim:x-IQ1:durum": "ok", "k1:cari:Q1:bakiye": 10000, "k1:cari:Q1:gecikmis": 10000, "k1:kart:KQ1:toplam": 90000, "k1:kart:KQ1:kalan": 10000,
      "k1:kart:KQ1:taksit1": 30000, "k1:kart:KQ1:taksit2": 30000, "k1:kart:KQ1:taksit3": 20000, "k1:kart:KQ1:odenen": 70000, "k1:kasa": 80000,
    });
});
