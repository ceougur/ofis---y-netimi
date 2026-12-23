// 2.5.3 P345e — İŞLEM MATRİSİ: devirli dosya devirsiz eşiyle AYNI görünür ve AYNI kapanır (borç sırası / şüpheli parça ailesinin son düzeltme turu).
// KULLANICI KARARLARI (yeniden sorulmaz): S-BRLD-2 = A, F-4 = A ("devirli = devirsiz"), S-DKP345B-1 = A, S-DKP345C-1 = A, S-P345D-1 = A (ikinci devir kendi yılının ekranlarını izler),
// S-DKP345D-FREN = A (bu tur). BAŞ MİMAR KARARI: 2.5.2 ile devredilmiş dosyanın EKSİZ şüpheli satırı faturasız okunur.
// KÂHİN (ders 5 / 40): programın DEVİRSİZ dosyası — aynı veri, aynı işlemler, aynı tarihler (programın API'sinden; Dönem Kilidi K) — ve girdi §1b'nin ELLE yazılmış devirsiz sayıları
// (M08 / M34 / M12 / M17 aşağıda BEKLENEN_EL). Devirli dosya programın KENDİ takaslı devriyle (fixtures/devir-d4a-yeni-yil.mjs devirliKur). Her hücre AYRI cari; tek sunucu çifti;
// göreli tarih + sahte saat (NOW 05.01.2027, NOW2 05.01.2028 — ders 13). Her işlemin yanıt kodu okunur (ders 3); reddedilen işlem hücreyi geçersiz kılar (iki dosyada aynı kod beklenir).
// KARŞILAŞTIRILAN (her hücre, iki TZ): Alacak Yaşlandırma satırı (her dilim, Faturasız, Şüpheli, Toplam) ve rapor toplamları; cari kartı bakiye + Gecikmiş; Nakit Akış satırları (cari, gün,
// tutar — çoklu küme eşitliği; tür / kaynak / ad da — tek izinli fark sınıfı NAKIT_IZIN listesinde, hücre ve gerekçesiyle); takvim / Vade Takip kalemleri (gün, tutar); Geciken Taksitler;
// Taksit Kartları (Ödenen / Kalan; her taksitin vade · tutar · ödenen · kalan · durum) + değişmez: her kartın her taksitinde Tutar = Ödenen + Kalan (+ İade); Mizan 120 / 128 / 129;
// WhatsApp hatırlatma hedefleri (sıradaki taksit, gecikmiş, son tahsilat — HİÇ tahsilatı olmayan caride iki dosya da 'yok', SON_TAHSILAT_HICBIR; P1b'de istisna kalktı). Mobil özet borç sırasını okumuyor
// (git grep: lib/mobile-ozet.mjs — kuyruk / taksit / gecikmiş okuması yok).
//
// HÜCRE TABLOSU (satır = 2026 durumu, sütun = 2027 işlemi; kaynak: önceki dar kontrollerin verisi — dk-p345b A–F, dk-p345c R1–RA / X1–X3, dk-p345d s6 Y1–Y9, s8 Y1–Y6, s10 K1–K2, s12 E1–E3):
//   r1 tek taksit şüpheli (kart 2.000, 01.10; 20.11.2026 / 20.01.2027; şüpheli 1.000 → 1. taksit parçası `t.<taksit>`):
//     M01 işlem yok · M02 bağsız kart tahsilatı 400 (< parça; dk-p345b C) · M03 1.000 (= parça) · M04 1.300 (> parça) · M05 bağlı 1. taksit 400 · M06 bağlı 1. taksit 1.000 (s6 Y2)
//     M07 bağlı 2. taksit (şüphesiz) 400 · M08 bağlı 1. taksit 400 + Taksit İadesi 400 (s6 Y1 — YÜKSEK-1) · M09 bağlı 600 + İade 200 (kısmi) · M10 bağsız 400 + İade 400 (R1)
//     M11 bağsız 1.300 + İade 500 (R2) · M12 bağlı çek 400 → karşılıksız (s10 K1 — YÜKSEK-1) · M13 bağsız çek 400 → karşılıksız (s10 K2) · M14 aynı gün bağlı 400 + İade 400 (ders 31)
//     M15 aynı gün bağsız 400 + İade 400 · M16 1. taksit 1.000 → 600 (yeni taksit yok) + 300 · M17 1. taksit 600 + yeni taksit 400 (05.12.2026) + 300 (s8 Y3 — YÜKSEK-2)
//     M18 1. taksit (şüpheli) SİLİNİR + 300 (s8 Y1 — ÖNCEDEN VAR) · M19 2. taksit silinir + 300 (s8 Y6 — ÖNCEDEN VAR) · M20 1. taksit vadesi 25.11 + 300 (s8 Y2) · M21 kart kapatılır + 300 (s8 Y4)
//     M22 kart silinir (iki dosyada 409) + bağsız 300 (s8 Y5) · M23 bağlı 600 → Düzenle 1.200 (s6 Y8) · M24 bağsız 400 → Sil (R3) · M25 bağsız 700 → Düzenle 300 (R4)
//     M26 iki tahsilat 300 (02.01) + 500 (04.01) (R8) · M27 bağlı 2. taksit 400 + İade 400 · M28 1. taksit vadesi 15.02.2027 (K'yi aşar) + 300
//   r2 iki taksit şüpheli (kart 3.000, 01.09; 20.09 / 20.10 / 20.02.2027; şüpheli 2.000 → iki parça):
//     M30 işlem yok · M31 bağlı 2. taksit 1.200 (R6) · M32 bağlı 3. taksit 300 (R7) · M33 bağlı 2. taksit 500 (X2) · M34 bağlı 2. taksit 500 + İade 500 (s6 Y9 — YÜKSEK-1)
//     M35 bağsız 2.500 (iki parçadan büyük) · M36 bağlı 1. taksit 500 + İade 200 · M37 2. taksit 700 + yeni taksit 300 (25.10.2026) + 400 · M38 1. taksit 1.000 → 500 + 600
//   r3 kısmen ödenmiş + şüpheli: M40 K'de bağlı 300 + şüpheli 1.000; bağlı 1. taksit 500 (s6 Y5) · M41 dk-p345b A (otomatik 3 taksit, K'de 500) + bağsız cari tahsilatı 300 · M42 M40 + 400 + İade 400
//   r4 kart + aynı vadeli fatura (şüpheli fatura payında): M43 R9 + kart 400 · M44 R5 (şüpheli 1.500) + kart 600 · M45 R9 + bağlı 2. taksit 400 + İade 400 · M46 R5 + bağsız cari tahsilatı 500
//     M73 M43'ün faturası 15.11.2027 vadeli, 2. taksit 20.12.2027 (ikinci devirde parça kalanının yaşlandırma günü — vade ↔ açıklamadaki gün — 2028'de AYRIŞIR) + kart 400
//   r5 iki kart aynı vade: M47 s6 Y3 (kart A 1.000 + kart B 1.000 + fatura 1.000, şüpheli 1.500) + B'ye 300, A'ya 200
//   r6 kart + Borç Yaz + fatura: M48 s6 Y4 + kart 600 + bağsız 300 · M49 dk-p345b D (işlem yok)
//   r7 kartın taksitlere bölünmemiş kalanı şüpheli (`t.<kart>`; kart 2.000, tek taksit 1.000 20.01.2027): M50 işlem yok · M51 400 · M52 1.200 · M53 yeni taksit 1.000 (20.11.2026) + 300 · M54 400 + İade 400
//   r8 taksit K öncesi bağsız tahsilatla kapanmış (kart 2.000, 01.09; 20.10 / 20.11; bağsız 1.000 01.11; şüpheli 1.000 → 2. taksit): M55 400 · M56 bağlı 2. taksit 400 + İade 400
//     M57 2. taksit 600 + yeni taksit 400 (05.12.2026) + 300
//   r9 parçadan eski vadeli şüphesiz kalem: M60 X1 (bağsız 300) · M61 RA / X3 (kart 300) · M62 bağlı 1. taksit 400 + İade 400 · M63 dk-p345b E · M64 dk-p345b F · M65 dk-p345b B · M66 B + kart 400
//     M67 s6 Y7 (tek taksit 10.01.2027 + sonraki fatura 500; bağsız 300)
//   r10 yalnız fatura (kartsız): M70 s6 Y6 (bağsız 300) · M71 şüpheli 600 + bağsız 300 · M72 bağsız 400 + para iadesi 400
//   r11 BİLİNEN FARK (AYRI bölüm, kendi dosya çifti; ÖNCEDEN VAR — t253-p345c ve t253-p345d'de de kırmızı, başka sayılarla; BAŞ MİMAR KARARI GEREKİYOR): M47'nin kurulumu (iki devir
//     kartı + aynı vadeli fatura, şüpheli 1.500), devirden SONRA kart B'nin taksit vadesi 20.10.2026'ya alınır (kart A'nın vadesinin önüne): M74 yalnız vade · M75 + kart A 200.
//     Devirsiz dosyada şüpheli kayıt açık taksitleri EN ESKİDEN tutar — tutulan pay kart A'dan kart B'ye geçer; devirli dosyada parça kendi kartına bağlı (kartlar arası kayma
//     YENİ KURAL olur — bu turda konmaz). Bölüm farkları SAYILARIYLA iddia eder (sessiz atlama yok — ders 34).
// NOT: "Kapatılacak Fatura" ile K öncesi faturayı seçmek devirli dosyada YAPILAMAZ (404 "Kapatılacak fatura bu caride bulunamadı." — eski yılın faturası yeni dosyada yok; devrin
// tasarımı, bu turun konusu değil) → iki dosyada aynı işlem olmadığından M46 / M71 bağsız cari tahsilatıyla kuruldu (raporda DENENMEYEN).
// İKİNCİ DEVİR (S-P345D-1 = A; 31.12.2027): İKİ_DEVIR alt kümesi (R9 / W3 benzeri, bağlı + iade, bölünen taksit, `t.<kart>`, iki parça + iade, çek, önceki devrin `:<n>f` parçası M48 / M49) — iki kez devredilmiş = hiç devredilmemiş; ayrıca BÜTÜN hücreler ve rapor toplamları;
// M73'ün 2028 sayıları ayrıca ELLE (BEKLENEN_2028).
// 2.5.2 DOSYASI: v2.5.2'nin GERÇEK koduyla üretilmiş devirli dosya (test/fixtures/p345e-v252; üretici uret.mjs.txt) — ikinci devrin şüpheli satırı `:1f`, 2028 'Faturasız Alacak' 3.500.
//
// DERS 59 — hangi yanlış kod bu testi geçerdi? (raporda DERS 59 TABLOSU)
//   · Bağlı tahsilatın parça payını iadeyle / karşılıksızla NETLEŞTİRMEYEN (taban): M08 / M12 Faturasız 400 + 1–30 400, kart 400 / 1.600; M34 Faturasız 500 — kırmızı.
//   · Kısmen eşlenen parçayı TÜMÜYLE gizleyen (taban): M17 Faturasız 100 + 1–30 100, kart 400 / 1.600 — kırmızı. Parçayı yalnız kimliğiyle eşleyen (taşmayı bırakan): M17 / M28 / M57 — kırmızı.
//   · Taşmayı EN ESKİ boş paya yazan: M57 (K öncesi bağsız kapanmış 1. taksite) — kırmızı. Parçayı YALNIZ VADEYLE eşleyen: M43 / M45 (fatura payı karta) — kırmızı.
//   · Eksiz (2.5.2) satırı KALEM sayan (taban): 2.5.2 bölümü `:1k`, 2028 Faturasız 1.200 — kırmızı. "Hangi Taksite"yi yok sayan: M33 / M07 — kırmızı. Artanı kapanmış taksite yazan: M31 — kırmızı.
//   · Kartta parçaya giden tahsilatı göstermeyen: M02 / M26 kart Ödenen — kırmızı. Parçayı her zaman öne alan: M60 Nakit Akış — kırmızı. Belge gününe göre sıralayan: M44 / M48 — kırmızı.
//   · İkinci devirde KALEM payı parçasının şüphesiz kalanını FATURASIZ sayan (taban): M43 / M45 / M73 2028 Faturasız 400 — kırmızı. Kalanı açıklamadaki günle (10.12.2026) yaşlandıran:
//     M73 2028 '90+ Gün' 400 ('31–60 Gün' yerine) — kırmızı (M43 / M45'te iki gün de 90+ — ayırt etmez).
//   · Kısmen yerleşen parçayı eşlemede BIRAKAN (adım (c) yok — mutant MUT-03a): M74 / M75 devirli 'Faturasız' 500 + '1–30 Gün' 500, 2028 iki ≠ hiç — kırmızı (BİLİNEN FARK bölümü
//     devirli sayıları TAM iddia eder; ana matriste bu yol ayırt edilemiyordu).
//   · İkinci devirde önceki devrin `:<n>f` parçasını KALEM okuyan (mutant MUT-16): M48 / M49 2028 iki kez devredilmişte 'Faturasız' 200 / 500 → 0 — kırmızı (alt kümeye
//     M48 / M49 bu yüzden girdi; önceki alt kümede bu yol ayırt edilemiyordu).
//   AYIRT EDİLEMEYEN: M01 / M30 / M50 (işlem yok) bütün doğru kodlarda ve tabanda aynı — yalnız taban durumunun bekçisi.
import "./fixtures/surec-saati-sabah.mjs";
import assert from "node:assert/strict";
import path from "node:path";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { gunzipSync } from "node:zlib";
import { after, before, describe, it } from "node:test";
import { boot, must } from "./banka-210-ortak.mjs";
import { K, NOW } from "./fixtures/devir-d4b1-ortak.mjs";
import { devirliKur } from "./fixtures/devir-d4a-yeni-yil.mjs";
import { hesapMizani } from "./fixtures/devir-d4a9-ortak.mjs";
import { restart } from "./fixtures/devir-d4b2-ortak.mjs";
import { removeTestDir } from "./helpers.mjs";

const NOW2 = { time: "2028-01-05T10:00:00+03:00", fixed: true };
const K2 = "2027-12-31";
const tracked = [];
const roots = [];
after(async () => {
  for (const side of tracked) await (side.server.app?.close?.() ?? side.server.close?.())?.catch?.(() => {});
  for (const side of tracked) if (side.root) removeTestDir(side.root);
  for (const side of tracked) if (side.server?.root) removeTestDir(side.server.root);
  for (const root of roots) removeTestDir(root);
});

const open = { cash: [], cheques: [], endorse: [], rest: "open" };
const hizmet = unitPrice => [{ name: "Hizmet", qty: 1, unitPrice, discountRate: 0, vatRate: 0 }];
const satis = async (api, label, accountId, issueDate, price, dueDate) => (await must(label, api.post("/api/workspace/invoices", { kind: "sale", accountId, issueDate, lines: hizmet(price), payment: { ...open, dueDate }, force: true, cashForce: true }))).id;
const borcYaz = (api, label, accountId, amount, date) => must(label, api.post(`/api/workspace/accounts/${accountId}/entries`, { kind: "debt", amount: String(amount), date, note: "Borç Dekontu", similarOk: true }));
const supheli = (api, label, accountId, amount) => must(label, api.post(`/api/workspace/accounts/${accountId}/doubtful`, { amount: String(amount), date: "2026-12-10", reason: "lawsuit", note: "Dava" }));
const kartOku = async (api, planId) => {
  const p = await must("Taksit Kartı", api.get(`/api/workspace/plans/${planId}`));
  return { plan: p.plan || p, items: p.items || p.plan?.items || [] };
};
// Kart (elle taksitli) — dönüş: kart kimliği; taksit kimlikleri vadeyle (c.t[`<ad>@<vade>`]).
async function kart(api, c, ad, registeredOn, total, items) {
  const r = await must(`${c.kod} ${ad}`, api.post("/api/workspace/plans", { accountId: c.id, name: `${c.kod} ${ad}`, total: String(total), mode: "manual", registeredOn }));
  const id = r.id || r.plan?.id;
  for (const [dueDate, amount] of items) await must(`${c.kod} ${ad} taksit`, api.post(`/api/workspace/plans/${id}/items`, { dueDate, amount: String(amount) }));
  for (const item of (await kartOku(api, id)).items) c.t[`${ad}@${item.dueDate}`] = item.id;
  c.kartlar.push(id);
  return id;
}

// ---- 2026 satırları (devirden önce, devirsiz dosyada; devirli dosya bunun kopyası). Satış serisi numara ↔ tarih sırası ister: kurulum EVRELİ — (A) cari, kart, Borç Yaz,
// K öncesi tahsilat; (B) şüpheliden önceki satışlar BÜTÜN hücrelerde tarih sırasıyla; (C) şüpheli kayıt (10.12); (D) şüpheliden SONRA yazılan satışlar (tarih sırasıyla) ve Borç Yaz.
// Hücre içindeki sıra önceki dar kontrollerin betikleriyle aynı (şüpheliden önce / sonra); günleri eşit kalemler yok — kayıt anı sırası sonucu değiştirmez.
const R1 = { kur: async (api, c) => { c.k = await kart(api, c, "kart", "2026-10-01", 2000, [["2026-11-20", 1000], ["2027-01-20", 1000]]); }, supheli: 1000 };
const R2 = { kur: async (api, c) => { c.k = await kart(api, c, "kart", "2026-09-01", 3000, [["2026-09-20", 1000], ["2026-10-20", 1000], ["2027-02-20", 1000]]); }, supheli: 2000 };
const R3Y5 = {
  kur: async (api, c) => {
    c.k = await kart(api, c, "kart", "2026-10-01", 2000, [["2026-11-20", 1000], ["2027-01-20", 1000]]);
    await must(`${c.kod} K bağlı 300`, api.post(`/api/workspace/plans/${c.k}/entries`, { kind: "in", amount: "300", date: "2026-11-25", method: "cash", cashForce: true, itemId: c.t["kart@2026-11-20"] }));
  },
  supheli: 1000,
};
const R4R9 = {
  kur: async (api, c) => {
    c.k = await kart(api, c, "kart", "2026-09-01", 2000, [["2026-11-20", 1000], ["2027-01-20", 1000]]);
    await must(`${c.kod} bağsız`, api.post(`/api/workspace/accounts/${c.id}/entries`, { kind: "in", amount: "1000", date: "2026-12-01", method: "cash", cashForce: true }));
  },
  fatura: [["f", "2026-10-01", 1000, "2026-11-20"]],
  supheli: 1000,
};
const R4R5 = { kur: async (api, c) => { c.k = await kart(api, c, "kart", "2026-09-01", 2000, [["2026-11-20", 1000], ["2027-02-20", 1000]]); }, fatura: [["f", "2026-10-01", 1000, "2026-11-20"]], supheli: 1500 };
const R7 = { kur: async (api, c) => { c.k = await kart(api, c, "kart", "2026-10-01", 2000, [["2027-01-20", 1000]]); }, supheli: 1000 };
const R8 = {
  kur: async (api, c) => {
    c.k = await kart(api, c, "kart", "2026-09-01", 2000, [["2026-10-20", 1000], ["2026-11-20", 1000]]);
    await must(`${c.kod} bağsız`, api.post(`/api/workspace/accounts/${c.id}/entries`, { kind: "in", amount: "1000", date: "2026-11-01", method: "cash", cashForce: true }));
  },
  supheli: 1000,
};
const R9 = { kur: async (api, c) => { c.k = await kart(api, c, "kart", "2026-09-01", 2000, [["2026-12-20", 1000], ["2027-01-20", 1000]]); }, supheli: 1000, faturaSonra: [["f", "2026-12-15", 500, "2026-12-15"]] };
const KART_B = { kur: async (api, c) => { c.k = await kart(api, c, "kart", "2026-10-01", 2000, [["2026-11-20", 1000], ["2027-01-20", 1000]]); }, supheli: 2000 };

// ---- 2027 işlemleri (iki dosyada aynı sırayla, aynı günlerle) ----
const tahsil = (api, planId, amount, date, extra = {}) => api.post(`/api/workspace/plans/${planId}/entries`, { kind: "in", amount: String(amount), date, method: "cash", cashForce: true, ...extra });
const iade = (api, planId, amount, date) => api.post(`/api/workspace/plans/${planId}/entries`, { kind: "out", amount: String(amount), date, method: "cash", cashForce: true });
const cariTahsil = (api, c, amount, date, extra = {}) => api.post(`/api/workspace/accounts/${c.id}/entries`, { kind: "in", amount: String(amount), date, method: "cash", cashForce: true, ...extra });
const cek = (api, c, extra) => api.post("/api/workspace/cheques", { direction: "in", instrument: "cheque", amount: "400", issueDate: "2027-01-03", dueDate: "2027-02-01", drawer: "Keşideci", serialNo: `P345E-${c.kod}`, bank: "Ziraat", planId: c.k, ...extra });
const karsiliksiz = (api, cheque) => api.post(`/api/workspace/cheques/${cheque?.id || cheque?.cheque?.id}/actions`, { action: "bounce", date: "2027-01-04" });
const taksitDegis = async (api, c, due, body) => {
  const item = (await kartOku(api, c.k)).items.find(i => i.dueDate === due);
  return api.put(`/api/workspace/plans/${c.k}/items/${item?.id}`, { dueDate: body.dueDate || due, amount: String(body.amount ?? item?.amount), rowVersion: item?.rowVersion });
};
const taksitEkle = (api, c, dueDate, amount) => api.post(`/api/workspace/plans/${c.k}/items`, { dueDate, amount: String(amount) });
const taksitSil = async (api, c, due) => {
  const item = (await kartOku(api, c.k)).items.find(i => i.dueDate === due);
  return api.del(`/api/workspace/plans/${c.k}/items/${item?.id}`);
};
const i1 = c => c.t["kart@2026-11-20"];

export const HUCRELER = [
  // r1
  { kod: "M01", ad: "Tek Taksit Islemsiz", ...R1 },
  { kod: "M02", ad: "Tek Taksit Bagsiz 400", ...R1, isle: async (api, c, adim) => adim("kart 400", tahsil(api, c.k, 400, "2027-01-03")) },
  { kod: "M03", ad: "Tek Taksit Bagsiz 1000", ...R1, isle: async (api, c, adim) => adim("kart 1000", tahsil(api, c.k, 1000, "2027-01-03")) },
  { kod: "M04", ad: "Tek Taksit Bagsiz 1300", ...R1, isle: async (api, c, adim) => adim("kart 1300", tahsil(api, c.k, 1300, "2027-01-03")) },
  { kod: "M05", ad: "Tek Taksit Bagli 400", ...R1, isle: async (api, c, adim) => adim("bağlı 1. taksit 400", tahsil(api, c.k, 400, "2027-01-03", { itemId: i1(c) })) },
  { kod: "M06", ad: "Tek Taksit Bagli 1000", ...R1, isle: async (api, c, adim) => adim("bağlı 1. taksit 1000", tahsil(api, c.k, 1000, "2027-01-03", { itemId: i1(c) })) },
  { kod: "M07", ad: "Tek Taksit Bagli Ikinci 400", ...R1, isle: async (api, c, adim) => adim("bağlı 2. taksit 400", tahsil(api, c.k, 400, "2027-01-03", { itemId: c.t["kart@2027-01-20"] })) },
  { kod: "M08", ad: "Tek Taksit Bagli Sonra Iade", ...R1, isle: async (api, c, adim) => { await adim("bağlı 1. taksit 400", tahsil(api, c.k, 400, "2027-01-03", { itemId: i1(c) })); await adim("Taksit İadesi 400", iade(api, c.k, 400, "2027-01-04")); } },
  { kod: "M09", ad: "Tek Taksit Bagli Kismi Iade", ...R1, isle: async (api, c, adim) => { await adim("bağlı 1. taksit 600", tahsil(api, c.k, 600, "2027-01-03", { itemId: i1(c) })); await adim("Taksit İadesi 200", iade(api, c.k, 200, "2027-01-04")); } },
  { kod: "M10", ad: "Tek Taksit Bagsiz Sonra Iade", ...R1, isle: async (api, c, adim) => { await adim("kart 400", tahsil(api, c.k, 400, "2027-01-03")); await adim("Taksit İadesi 400", iade(api, c.k, 400, "2027-01-04")); } },
  { kod: "M11", ad: "Tek Taksit Bagsiz Kismi Iade", ...R1, isle: async (api, c, adim) => { await adim("kart 1300", tahsil(api, c.k, 1300, "2027-01-03", { overpay: true })); await adim("Taksit İadesi 500", iade(api, c.k, 500, "2027-01-04")); } },
  { kod: "M12", ad: "Tek Taksit Bagli Cek Karsiliksiz", ...R1, isle: async (api, c, adim) => { const ch = await adim("bağlı çek 400", cek(api, c, { itemId: i1(c) })); await adim("karşılıksız", karsiliksiz(api, ch)); } },
  { kod: "M13", ad: "Tek Taksit Bagsiz Cek Karsiliksiz", ...R1, isle: async (api, c, adim) => { const ch = await adim("bağsız çek 400", cek(api, c, {})); await adim("karşılıksız", karsiliksiz(api, ch)); } },
  { kod: "M14", ad: "Tek Taksit Ayni Gun Bagli Iade", ...R1, isle: async (api, c, adim) => { await adim("bağlı 1. taksit 400", tahsil(api, c.k, 400, "2027-01-03", { itemId: i1(c) })); await adim("Taksit İadesi 400", iade(api, c.k, 400, "2027-01-03")); } },
  { kod: "M15", ad: "Tek Taksit Ayni Gun Bagsiz Iade", ...R1, isle: async (api, c, adim) => { await adim("kart 400", tahsil(api, c.k, 400, "2027-01-03")); await adim("Taksit İadesi 400", iade(api, c.k, 400, "2027-01-03")); } },
  { kod: "M16", ad: "Tek Taksit Tutar Azalir", ...R1, isle: async (api, c, adim) => { await adim("1. taksit 600", taksitDegis(api, c, "2026-11-20", { amount: 600 })); await adim("kart 300", tahsil(api, c.k, 300, "2027-01-03")); } },
  { kod: "M17", ad: "Tek Taksit Bolunur", ...R1, isle: async (api, c, adim) => { await adim("1. taksit 600", taksitDegis(api, c, "2026-11-20", { amount: 600 })); await adim("yeni taksit 400", taksitEkle(api, c, "2026-12-05", 400)); await adim("kart 300", tahsil(api, c.k, 300, "2027-01-03")); } },
  { kod: "M18", ad: "Tek Taksit Supheli Taksit Silinir", ...R1, isle: async (api, c, adim) => { await adim("1. taksit sil", taksitSil(api, c, "2026-11-20")); await adim("kart 300", tahsil(api, c.k, 300, "2027-01-03")); } },
  { kod: "M19", ad: "Tek Taksit Ikinci Taksit Silinir", ...R1, isle: async (api, c, adim) => { await adim("2. taksit sil", taksitSil(api, c, "2027-01-20")); await adim("kart 300", tahsil(api, c.k, 300, "2027-01-03")); } },
  { kod: "M20", ad: "Tek Taksit Vade Degisir", ...R1, isle: async (api, c, adim) => { await adim("1. taksit vade 25.11", taksitDegis(api, c, "2026-11-20", { dueDate: "2026-11-25" })); await adim("kart 300", tahsil(api, c.k, 300, "2027-01-03")); } },
  { kod: "M21", ad: "Tek Taksit Kart Kapatilir", ...R1, red: ["kart 300"] /* 2.5.3 P1b KS41-5 = A / KS42-3 = A: kapalı karta tahsilat iki dosyada da AÇIK TÜRKÇE cümleyle reddedilir (önce kabul ediliyordu) */, isle: async (api, c, adim) => { const { plan } = await kartOku(api, c.k); await adim("kartı kapat", api.put(`/api/workspace/plans/${c.k}`, { ...plan, status: "closed" })); await adim("kart 300", tahsil(api, c.k, 300, "2027-01-03")); } },
  { kod: "M22", ad: "Tek Taksit Kart Silinir", ...R1, red: ["kartı sil"], isle: async (api, c, adim) => { await adim("kartı sil", api.del(`/api/workspace/plans/${c.k}`)); await adim("bağsız 300", cariTahsil(api, c, 300, "2027-01-03")); } },
  { kod: "M23", ad: "Tek Taksit Bagli Duzenle", ...R1, isle: async (api, c, adim) => { const r = await adim("bağlı 1. taksit 600", tahsil(api, c.k, 600, "2027-01-02", { itemId: i1(c) })); await adim("Düzenle 1200", api.put(`/api/workspace/plans/${c.k}/entries/${r?.entryId}`, { kind: "in", amount: "1200", date: "2027-01-02", method: "cash", cashForce: true, itemId: i1(c), overpay: true })); } },
  { kod: "M24", ad: "Tek Taksit Tahsilat Silinir", ...R1, isle: async (api, c, adim) => { const r = await adim("kart 400", tahsil(api, c.k, 400, "2027-01-03")); await adim("Sil", api.del(`/api/workspace/plans/${c.k}/entries/${r?.entryId}`)); } },
  { kod: "M25", ad: "Tek Taksit Tahsilat Duzenlenir", ...R1, isle: async (api, c, adim) => { const r = await adim("kart 700", tahsil(api, c.k, 700, "2027-01-03")); await adim("Düzenle 300", api.put(`/api/workspace/plans/${c.k}/entries/${r?.entryId}`, { kind: "in", amount: "300", date: "2027-01-03", method: "cash", cashForce: true })); } },
  { kod: "M26", ad: "Tek Taksit Iki Tahsilat", ...R1, isle: async (api, c, adim) => { await adim("kart 300", tahsil(api, c.k, 300, "2027-01-02")); await adim("kart 500", tahsil(api, c.k, 500, "2027-01-04")); } },
  { kod: "M27", ad: "Tek Taksit Bagli Ikinci Sonra Iade", ...R1, isle: async (api, c, adim) => { await adim("bağlı 2. taksit 400", tahsil(api, c.k, 400, "2027-01-03", { itemId: c.t["kart@2027-01-20"] })); await adim("Taksit İadesi 400", iade(api, c.k, 400, "2027-01-04")); } },
  { kod: "M28", ad: "Tek Taksit Vade K Sonrasina", ...R1, isle: async (api, c, adim) => { await adim("1. taksit vade 15.02.2027", taksitDegis(api, c, "2026-11-20", { dueDate: "2027-02-15" })); await adim("kart 300", tahsil(api, c.k, 300, "2027-01-03")); } },
  // r2
  { kod: "M30", ad: "Iki Parca Islemsiz", ...R2 },
  { kod: "M31", ad: "Iki Parca Bagli Ikinci Asan", ...R2, isle: async (api, c, adim) => adim("bağlı 2. taksit 1200", tahsil(api, c.k, 1200, "2027-01-03", { itemId: c.t["kart@2026-10-20"], overpay: true })) },
  { kod: "M32", ad: "Iki Parca Bagli Ucuncu", ...R2, isle: async (api, c, adim) => adim("bağlı 3. taksit 300", tahsil(api, c.k, 300, "2027-01-03", { itemId: c.t["kart@2027-02-20"] })) },
  { kod: "M33", ad: "Iki Parca Bagli Ikinci 500", ...R2, isle: async (api, c, adim) => adim("bağlı 2. taksit 500", tahsil(api, c.k, 500, "2027-01-03", { itemId: c.t["kart@2026-10-20"] })) },
  { kod: "M34", ad: "Iki Parca Bagli Ikinci Sonra Iade", ...R2, isle: async (api, c, adim) => { await adim("bağlı 2. taksit 500", tahsil(api, c.k, 500, "2027-01-03", { itemId: c.t["kart@2026-10-20"] })); await adim("Taksit İadesi 500", iade(api, c.k, 500, "2027-01-04")); } },
  { kod: "M35", ad: "Iki Parca Bagsiz 2500", ...R2, isle: async (api, c, adim) => adim("kart 2500", tahsil(api, c.k, 2500, "2027-01-03")) },
  { kod: "M36", ad: "Iki Parca Bagli Birinci Kismi Iade", ...R2, isle: async (api, c, adim) => { await adim("bağlı 1. taksit 500", tahsil(api, c.k, 500, "2027-01-03", { itemId: c.t["kart@2026-09-20"] })); await adim("Taksit İadesi 200", iade(api, c.k, 200, "2027-01-04")); } },
  { kod: "M37", ad: "Iki Parca Ikinci Bolunur", ...R2, isle: async (api, c, adim) => { await adim("2. taksit 700", taksitDegis(api, c, "2026-10-20", { amount: 700 })); await adim("yeni taksit 300", taksitEkle(api, c, "2026-10-25", 300)); await adim("kart 400", tahsil(api, c.k, 400, "2027-01-03")); } },
  { kod: "M38", ad: "Iki Parca Birinci Azalir", ...R2, isle: async (api, c, adim) => { await adim("1. taksit 500", taksitDegis(api, c, "2026-09-20", { amount: 500 })); await adim("kart 600", tahsil(api, c.k, 600, "2027-01-03")); } },
  // r3
  { kod: "M40", ad: "Kismen Odenmis Bagli 500", ...R3Y5, isle: async (api, c, adim) => adim("bağlı 1. taksit 500", tahsil(api, c.k, 500, "2027-01-03", { itemId: i1(c) })) },
  {
    kod: "M41", ad: "Otomatik Kart Kismi Odeme",
    kur: async (api, c) => {
      const r = await must(`${c.kod} kart`, api.post("/api/workspace/plans", { accountId: c.id, name: `${c.kod} kart`, total: "3000", mode: "auto", count: 3, firstDue: "2026-09-20", registeredOn: "2026-09-01" }));
      c.k = r.id || r.plan?.id;
      c.kartlar.push(c.k);
      await must(`${c.kod} tahsilat`, api.post(`/api/workspace/plans/${c.k}/entries`, { kind: "in", amount: "500", date: "2026-09-25", method: "cash", cashForce: true }));
    },
    supheli: 2000,
    isle: async (api, c, adim) => adim("bağsız 300", cariTahsil(api, c, 300, "2027-01-03")),
  },
  { kod: "M42", ad: "Kismen Odenmis Sonra Iade", ...R3Y5, isle: async (api, c, adim) => { await adim("kart 400", tahsil(api, c.k, 400, "2027-01-03")); await adim("Taksit İadesi 400", iade(api, c.k, 400, "2027-01-04")); } },
  // r4
  { kod: "M43", ad: "Bagsiz Kapanan Kart Fatura Supheli", ...R4R9, isle: async (api, c, adim) => adim("kart 400", tahsil(api, c.k, 400, "2027-01-03")) },
  { kod: "M44", ad: "Kart Fatura Ayni Vade", ...R4R5, isle: async (api, c, adim) => adim("kart 600", tahsil(api, c.k, 600, "2027-01-03")) },
  { kod: "M45", ad: "Fatura Supheli Bagli Sonra Iade", ...R4R9, isle: async (api, c, adim) => { await adim("bağlı 2. taksit 400", tahsil(api, c.k, 400, "2027-01-03", { itemId: c.t["kart@2027-01-20"] })); await adim("Taksit İadesi 400", iade(api, c.k, 400, "2027-01-04")); } },
  { kod: "M46", ad: "Kart Fatura Bagsiz Cari 500", ...R4R5, isle: async (api, c, adim) => adim("bağsız 500", cariTahsil(api, c, 500, "2027-01-03")) },
  // r5
  {
    kod: "M47", ad: "Iki Kart Ayni Vade Fatura",
    kur: async (api, c) => {
      c.k = await kart(api, c, "kart", "2026-09-01", 1000, [["2026-11-20", 1000]]);
      c.kB = await kart(api, c, "kart B", "2026-09-02", 1000, [["2026-11-20", 1000]]);
    },
    fatura: [["f", "2026-10-01", 1000, "2026-11-20"]],
    supheli: 1500,
    isle: async (api, c, adim) => { await adim("kart B 300", tahsil(api, c.kB, 300, "2027-01-03")); await adim("kart A 200", tahsil(api, c.k, 200, "2027-01-03")); },
  },
  // r6
  {
    kod: "M48", ad: "Kart BorcYaz Fatura",
    kur: async (api, c) => {
      await borcYaz(api, `${c.kod} borç`, c.id, 500, "2026-10-01");
      c.k = await kart(api, c, "kart", "2026-09-01", 2000, [["2026-11-20", 1000], ["2027-02-20", 1000]]);
    },
    fatura: [["f", "2026-10-01", 1000, "2026-11-20"]],
    supheli: 2000,
    isle: async (api, c, adim) => { await adim("kart 600", tahsil(api, c.k, 600, "2027-01-03")); await adim("bağsız 300", cariTahsil(api, c, 300, "2027-01-04")); },
  },
  {
    kod: "M49", ad: "Kart Fatura BorcYaz Eski",
    kur: async (api, c) => {
      c.k = await kart(api, c, "kart", "2026-06-01", 2000, [["2026-07-10", 1000], ["2026-11-25", 1000]]);
      await borcYaz(api, `${c.kod} Borç Yaz`, c.id, 500, "2026-10-15");
    },
    fatura: [["f", "2026-09-01", 1000, "2026-10-20"]],
    supheli: 2000,
  },
  // r7
  { kod: "M50", ad: "Bolunmemis Kalan Islemsiz", ...R7 },
  { kod: "M51", ad: "Bolunmemis Kalan 400", ...R7, isle: async (api, c, adim) => adim("kart 400", tahsil(api, c.k, 400, "2027-01-03")) },
  { kod: "M52", ad: "Bolunmemis Kalan 1200", ...R7, isle: async (api, c, adim) => adim("kart 1200", tahsil(api, c.k, 1200, "2027-01-03")) },
  { kod: "M53", ad: "Bolunmemis Kalan Taksitlenir", ...R7, isle: async (api, c, adim) => { await adim("yeni taksit 1000", taksitEkle(api, c, "2026-11-20", 1000)); await adim("kart 300", tahsil(api, c.k, 300, "2027-01-03")); } },
  { kod: "M54", ad: "Bolunmemis Kalan Sonra Iade", ...R7, isle: async (api, c, adim) => { await adim("kart 400", tahsil(api, c.k, 400, "2027-01-03")); await adim("Taksit İadesi 400", iade(api, c.k, 400, "2027-01-04")); } },
  // r8
  { kod: "M55", ad: "K Oncesi Bagsiz Kapanan Taksit", ...R8, isle: async (api, c, adim) => adim("kart 400", tahsil(api, c.k, 400, "2027-01-03")) },
  { kod: "M56", ad: "K Oncesi Kapanan Bagli Iade", ...R8, isle: async (api, c, adim) => { await adim("bağlı 2. taksit 400", tahsil(api, c.k, 400, "2027-01-03", { itemId: c.t["kart@2026-11-20"] })); await adim("Taksit İadesi 400", iade(api, c.k, 400, "2027-01-04")); } },
  { kod: "M57", ad: "K Oncesi Kapanan Taksit Bolunur", ...R8, isle: async (api, c, adim) => { await adim("2. taksit 600", taksitDegis(api, c, "2026-11-20", { amount: 600 })); await adim("yeni taksit 400", taksitEkle(api, c, "2026-12-05", 400)); await adim("kart 300", tahsil(api, c.k, 300, "2027-01-03")); } },
  // r9
  { kod: "M60", ad: "Erken Vadeli Fatura Bagsiz", ...R9, isle: async (api, c, adim) => adim("bağsız 300", cariTahsil(api, c, 300, "2027-01-03")) },
  { kod: "M61", ad: "Erken Vadeli Fatura Kart", ...R9, isle: async (api, c, adim) => adim("kart 300", tahsil(api, c.k, 300, "2027-01-03")) },
  { kod: "M62", ad: "Erken Vadeli Fatura Bagli Iade", ...R9, isle: async (api, c, adim) => { await adim("bağlı 1. taksit 400", tahsil(api, c.k, 400, "2027-01-03", { itemId: c.t["kart@2026-12-20"] })); await adim("Taksit İadesi 400", iade(api, c.k, 400, "2027-01-04")); } },
  {
    kod: "M63", ad: "Gelecek Taksit Sonra BorcYaz",
    kur: async (api, c) => {
      c.k = await kart(api, c, "kart", "2026-10-01", 1000, [["2027-01-20", 1000]]);
    },
    supheli: 1000,
    kurSon: async (api, c) => { await borcYaz(api, `${c.kod} Borç Yaz`, c.id, 700, "2026-12-20"); },
  },
  {
    kod: "M64", ad: "Taksit Sonra BorcYaz Gecmis",
    kur: async (api, c) => {
      c.k = await kart(api, c, "kart", "2026-08-01", 1000, [["2026-11-20", 1000]]);
      await borcYaz(api, `${c.kod} Borç Yaz`, c.id, 700, "2026-12-12");
    },
    supheli: 1000,
  },
  { kod: "M65", ad: "Tum Kart Supheli", ...KART_B },
  { kod: "M66", ad: "Tum Kart Supheli Tahsilat", ...KART_B, isle: async (api, c, adim) => adim("kart 400", tahsil(api, c.k, 400, "2027-01-03")) },
  {
    kod: "M67", ad: "Kart Parca Eski Kalem",
    kur: async (api, c) => {
      c.k = await kart(api, c, "kart", "2026-10-01", 1000, [["2027-01-10", 1000]]);
    },
    supheli: 1000,
    faturaSonra: [["f", "2026-12-15", 500, "2026-12-15"]],
    isle: async (api, c, adim) => adim("bağsız 300", cariTahsil(api, c, 300, "2027-01-03")),
  },
  // r10
  {
    kod: "M70", ad: "Fatura Parca Eski Kalem",
    fatura: [["f", "2026-10-01", 1000, "2027-01-10"]],
    supheli: 1000,
    faturaSonra: [["f2", "2026-12-15", 500, "2026-12-15"]],
    isle: async (api, c, adim) => adim("bağsız 300", cariTahsil(api, c, 300, "2027-01-03")),
  },
  {
    kod: "M71", ad: "Fatura Supheli Bagsiz 300",
    fatura: [["f", "2026-10-01", 1000, "2026-11-20"]],
    supheli: 600,
    isle: async (api, c, adim) => adim("bağsız 300", cariTahsil(api, c, 300, "2027-01-03")),
  },
  {
    kod: "M72", ad: "Fatura Bagsiz Sonra Para Iadesi",
    fatura: [["f", "2026-10-01", 1000, "2026-11-20"]],
    supheli: 1000,
    isle: async (api, c, adim) => { await adim("bağsız 400", cariTahsil(api, c, 400, "2027-01-03")); await adim("para iadesi 400", api.post(`/api/workspace/accounts/${c.id}/entries`, { kind: "out", amount: "400", date: "2027-01-04", method: "cash", cashForce: true })); },
  },
  // r4 (ikinci devir; DERS 59): M43'ün eşi — faturanın vadesi 15.11.2027, kartın 2. taksiti 20.12.2027. K öncesi bağsız 1.000 1. taksiti kapatır; şüpheli 1.000 faturanın payında (`:1k`, vade 15.11.2027);
  // 2027'de karta 400 (2. taksite) şüpheliyi 600'e düşürür → ikinci devir parçanın şüphesiz kalanını 400 yazar. 2028 (05.01.2028): devirsizde fatura '31–60 Gün', 2. taksit '1–30 Gün'.
  {
    kod: "M73", ad: "Fatura Vadesi 2027 Supheli Kart 400",
    kur: async (api, c) => {
      c.k = await kart(api, c, "kart", "2026-09-01", 2000, [["2026-11-20", 1000], ["2027-12-20", 1000]]);
      await must(`${c.kod} bağsız`, api.post(`/api/workspace/accounts/${c.id}/entries`, { kind: "in", amount: "1000", date: "2026-12-01", method: "cash", cashForce: true }));
    },
    fatura: [["f", "2026-10-01", 1000, "2027-11-15"]],
    supheli: 1000,
    isle: async (api, c, adim) => adim("kart 400", tahsil(api, c.k, 400, "2027-01-03")),
  },
];
const KODLAR = HUCRELER.map(c => c.kod);
// BİLİNEN FARK hücreleri (r11; ayrı bölüm ve dosya çifti — ana matrisin rapor toplamı karşılaştırmasına girmez).
const BILINEN_HUCRELER = [
  {
    kod: "M74", ad: "Iki Kart Vade Degisir",
    kur: async (api, c) => {
      c.k = await kart(api, c, "kart", "2026-09-01", 1000, [["2026-11-20", 1000]]);
      c.kB = await kart(api, c, "kart B", "2026-09-02", 1000, [["2026-11-20", 1000]]);
    },
    fatura: [["f", "2026-10-01", 1000, "2026-11-20"]],
    supheli: 1500,
    isle: async (api, c, adim) => adim("kart B vade 20.10.2026", taksitDegis(api, { ...c, k: c.kB }, "2026-11-20", { dueDate: "2026-10-20" })),
  },
  {
    kod: "M75", ad: "Iki Kart Vade Degisir Tahsilat",
    kur: async (api, c) => {
      c.k = await kart(api, c, "kart", "2026-09-01", 1000, [["2026-11-20", 1000]]);
      c.kB = await kart(api, c, "kart B", "2026-09-02", 1000, [["2026-11-20", 1000]]);
    },
    fatura: [["f", "2026-10-01", 1000, "2026-11-20"]],
    supheli: 1500,
    isle: async (api, c, adim) => {
      await adim("kart B vade 20.10.2026", taksitDegis(api, { ...c, k: c.kB }, "2026-11-20", { dueDate: "2026-10-20" }));
      await adim("kart A 200", tahsil(api, c.k, 200, "2027-01-03"));
    },
  },
];
// 2.5.3 P345f — PARÇASIZ DEVİR KARTI (dk-p345e YÜKSEK-A GERİLEME; S-DKP345E-FREN = A): ŞÜPHELİ YOK; kart 2.000 (Kayıt 01.10.2026; 20.11.2026 / 20.01.2027 1.000'er), K'de karta bağsız 500
// (01.12.2026). Ayrı bölüm ve dosya çifti (ana matrisin hücreleri hep şüpheli parçalı — bu sınıf orada yoktu; dk-p345e NE ARA (d)). Hücre adları girdi §1 tablosundaki adlarla.
// AYIRT EDİCİ KOMŞULAR (ders 59): P01 K'de 'Hangi Taksite' BAĞLI 500 (1. taksite) — açılış bağlı paradan; P02 K'de tahsilatı OLMAYAN kart (devir açılışı yok — eski kod yolu).
const PZ = { kur: async (api, c) => { c.k = await kart(api, c, "kart", "2026-10-01", 2000, [["2026-11-20", 1000], ["2027-01-20", 1000]]); await must(`${c.kod} K kart 500`, tahsil(api, c.k, 500, "2026-12-01")); } };
const PZB = { kur: async (api, c) => { c.k = await kart(api, c, "kart", "2026-10-01", 2000, [["2026-11-20", 1000], ["2027-01-20", 1000]]); await must(`${c.kod} K bağlı 1. taksit 500`, tahsil(api, c.k, 500, "2026-12-01", { itemId: i1(c) })); } };
const PZ0 = { kur: async (api, c) => { c.k = await kart(api, c, "kart", "2026-10-01", 2000, [["2026-11-20", 1000], ["2027-01-20", 1000]]); } };
const i2 = c => c.t["kart@2027-01-20"];
export const PARCASIZ_HUCRELER = [
  { kod: "N45", ad: "Parcasiz Kart Bagli Iade Fazla", ...PZ, isle: async (api, c, adim) => { await adim("bağlı 2. taksit 300", tahsil(api, c.k, 300, "2027-01-03", { itemId: i2(c) })); await adim("Taksit İadesi 600", iade(api, c.k, 600, "2027-01-04")); } },
  { kod: "N47", ad: "Parcasiz Kart Iki Bagli Iade", ...PZ, isle: async (api, c, adim) => { await adim("bağlı 2. taksit 400", tahsil(api, c.k, 400, "2027-01-02", { itemId: i2(c) })); await adim("bağlı 1. taksit 200", tahsil(api, c.k, 200, "2027-01-03", { itemId: i1(c) })); await adim("Taksit İadesi 300", iade(api, c.k, 300, "2027-01-04")); } },
  { kod: "N48", ad: "Parcasiz Kart Bagli Cek Karsiliksiz", ...PZ, isle: async (api, c, adim) => { const ch = await adim("bağlı çek 2. taksit 400", cek(api, c, { itemId: i2(c) })); await adim("karşılıksız", karsiliksiz(api, ch)); } },
  { kod: "N49", ad: "Parcasiz Kart Nakit Cek Karsiliksiz", ...PZ, isle: async (api, c, adim) => { await adim("bağlı 1. taksit 200", tahsil(api, c.k, 200, "2027-01-02", { itemId: i1(c) })); const ch = await adim("bağlı çek 2. taksit 400", cek(api, c, { itemId: i2(c) })); await adim("karşılıksız", karsiliksiz(api, ch)); } },
  { kod: "N52", ad: "Parcasiz Kart Bagsiz Iade", ...PZ, isle: async (api, c, adim) => { await adim("kart 300", tahsil(api, c.k, 300, "2027-01-03")); await adim("Taksit İadesi 600", iade(api, c.k, 600, "2027-01-04")); } },
  { kod: "N53", ad: "Parcasiz Kart Bagli Esit Iade", ...PZ, isle: async (api, c, adim) => { await adim("bağlı 2. taksit 300", tahsil(api, c.k, 300, "2027-01-03", { itemId: i2(c) })); await adim("Taksit İadesi 300", iade(api, c.k, 300, "2027-01-04")); } },
  // L03: iade Dönem Kilidi 03.01.2027'den SONRA (isle2; iki dosyada aynı anda kilit).
  { kod: "L03", ad: "Parcasiz Kart Kilit Bagli Iade", ...PZ, isle: async (api, c, adim) => adim("bağlı 2. taksit 300", tahsil(api, c.k, 300, "2027-01-03", { itemId: i2(c) })), isle2: async (api, c, adim) => adim("Taksit İadesi 300", iade(api, c.k, 300, "2027-01-04")) },
  { kod: "P01", ad: "Parcasiz K Bagli Tahsilat Bagli Iade", ...PZB, isle: async (api, c, adim) => { await adim("bağlı 2. taksit 300", tahsil(api, c.k, 300, "2027-01-03", { itemId: i2(c) })); await adim("Taksit İadesi 600", iade(api, c.k, 600, "2027-01-04")); } },
  { kod: "P02", ad: "Acilissiz Kart Bagli Esit Iade", ...PZ0, isle: async (api, c, adim) => { await adim("bağlı 2. taksit 300", tahsil(api, c.k, 300, "2027-01-03", { itemId: i2(c) })); await adim("Taksit İadesi 300", iade(api, c.k, 300, "2027-01-04")); } },
];
const TUM_KODLAR = [...KODLAR, ...BILINEN_HUCRELER.map(c => c.kod), ...PARCASIZ_HUCRELER.map(c => c.kod)];
const kodOf = s => TUM_KODLAR.find(k => String(s || "").startsWith(`${k} `));
// İkinci devrin alt kümesi (S-P345D-1 = A): R9 / W3 benzeri (M43, M45, M73), bağlı + iade (M08, M34), çek (M12), bölünen taksit (M17), `t.<kart>` (M51, M53), önceki devrin `:<n>f`
// parçası (M48, M49 — ikinci devir onu faturasız okur; dk-p345d YÜKSEK-3'ün üç biçim denetimi: eksiz 2.5.2 bölümünde, `:<n>k` M43 / M45 / M73, `t.` öbürleri).
const IKI_DEVIR = ["M08", "M12", "M17", "M34", "M43", "M45", "M48", "M49", "M51", "M53", "M73"];
// ELLE (2028; rapor günü 05.01.2028 — devirsizin kuralından elle: fatura 1.000 vade 15.11.2027 → 51 gün '31–60 Gün'; 2. taksit kalanı 600 vade 20.12.2027 → 16 gün '1–30 Gün'; şüpheli 600
// dahil; Gecikmiş = 1.600 − 600 şüpheli): [VG, 1–30, 31–60, 61–90, 90+, Faturasız, Şüpheli, Toplam], cari kartı [bakiye, Gecikmiş]. Hiç ve iki kez devredilmiş dosyada.
const BEKLENEN_2028 = { M73: { dilim: [0, 600, 1000, 0, 0, 0, 600, 1600], cari: [1600, 1000] } };

// ELLE (girdi §1b — ana oturumun DEVİRSİZ yeniden üretimi; rapor günü 05.01.2027): [VG, 1–30, 31–60, 61–90, 90+, Faturasız, Şüpheli, Toplam], cari kartı [bakiye, Gecikmiş],
// Taksit Kartı [Ödenen, Kalan] ve taksit satırları (vade tutar ödenen kalan) — TL.
const BEKLENEN_EL = {
  M08: { dilim: [1000, 0, 1000, 0, 0, 0, 600, 2000], cari: [2000, 400], kart: [0, 2000], taksit: ["2026-11-20 1000 0 1000", "2027-01-20 1000 0 1000"], nakit: ["2026-11-20 400", "2027-01-20 1000"] }, // s6 Y1
  M34: { dilim: [1000, 0, 0, 1000, 1000, 0, 1500, 3000], kart: [0, 3000] }, // s6 Y9
  M12: { dilim: [1000, 0, 1000, 0, 0, 0, 600, 2000], kart: [0, 2000] }, // s10 K1
  M17: { dilim: [1000, 0, 700, 0, 0, 0, 700, 1700], cari: [1700, 0], kart: [300, 1700], taksit: ["2026-11-20 600 300 300", "2026-12-05 400 0 400", "2027-01-20 1000 0 1000"] }, // s8 Y3
};

// Nakit Akış'ta İZİNLİ TEK FARK SINIFI (ÖNCEDEN VAR — t253-p345c'de de): K öncesi SATIŞ FATURASININ kalanı devirli dosyada carinin devir kalemidir; satırın günü ve tutarı AYNI,
// yalnız kaynağı 'invoice' → 'account' ve adı 'Satış faturası … (kalan)' → 'Satış faturası …' / 'Tahsil Edilecek Borç'. Her girdi devirsiz dosyadan TAM BİR 'invoice' satırını ve devirli
// dosyadan TAM BİR 'account' satırını eşler; kullanılmayan girdi de fark sayılır. [hücre, gün, tutar, gerekçe]
const IZIN_GEREKCE = "K öncesi satış faturasının kalanı devirli dosyada devir kalemi (kaynak invoice → account; gün ve tutar aynı)";
export const NAKIT_IZIN = [
  ["M43", "2026-11-20", 400, IZIN_GEREKCE],
  ["M44", "2026-11-20", 500, IZIN_GEREKCE],
  ["M45", "2026-11-20", 400, IZIN_GEREKCE],
  ["M46", "2026-11-20", 500, IZIN_GEREKCE],
  ["M47", "2026-11-20", 1000, IZIN_GEREKCE],
  ["M48", "2026-11-20", 500, IZIN_GEREKCE],
  ["M49", "2026-10-20", 500, IZIN_GEREKCE],
  ["M60", "2026-12-15", 200, IZIN_GEREKCE],
  ["M61", "2026-12-15", 500, IZIN_GEREKCE],
  ["M62", "2026-12-15", 500, IZIN_GEREKCE],
  ["M67", "2026-12-15", 200, IZIN_GEREKCE],
  ["M70", "2026-12-15", 200, IZIN_GEREKCE],
  ["M70", "2027-01-10", 300, IZIN_GEREKCE],
  ["M71", "2026-11-20", 400, IZIN_GEREKCE],
  ["M74", "2026-11-20", 1000, IZIN_GEREKCE],
  ["M75", "2026-11-20", 1000, IZIN_GEREKCE],
];

const SUTUN = ["Vadesi Gelmemiş", "1–30 Gün", "31–60 Gün", "61–90 Gün", "90+ Gün", "Faturasız Alacak (dilimlere dahil)", "Şüpheli Alacak (dilimlere dahil)", "Toplam"];
const kurus = cell => {
  const text = String(cell ?? "").replace(/\s*TL$/, "").replaceAll(".", "").replace(",", ".");
  return text ? Math.round(Number(text) * 100) : 0;
};
const dilim = row => (row ? SUTUN.map(h => kurus(row[h]) / 100) : null);
const tl = value => Math.round(Number(value || 0) * 100) / 100;

async function kur(api, liste = HUCRELER) {
  await must("kasa açılış", api.post("/api/workspace/cash/opening", { amount: "500000", date: "2026-01-01" }));
  const hucre = {};
  for (const def of liste) {
    const c = { kod: def.kod, t: {}, kartlar: [] };
    c.id = (await must(def.kod, api.post("/api/workspace/accounts", { name: `${def.kod} ${def.ad}`, type: "customer", registeredOn: "2026-01-01" }))).id;
    if (def.kur) await def.kur(api, c);
    hucre[def.kod] = c;
  }
  const satislar = list => liste.flatMap(def => (def[list] || []).map(([key, issueDate, price, dueDate]) => ({ def, key, issueDate, price, dueDate }))).sort((a, b) => (a.issueDate < b.issueDate ? -1 : a.issueDate > b.issueDate ? 1 : 0));
  for (const x of satislar("fatura")) hucre[x.def.kod][x.key] = await satis(api, `${x.def.kod} satış ${x.key}`, hucre[x.def.kod].id, x.issueDate, x.price, x.dueDate);
  for (const def of liste) if (def.supheli) await supheli(api, `${def.kod} şüpheli`, hucre[def.kod].id, def.supheli);
  for (const x of satislar("faturaSonra")) hucre[x.def.kod][x.key] = await satis(api, `${x.def.kod} satış ${x.key}`, hucre[x.def.kod].id, x.issueDate, x.price, x.dueDate);
  for (const def of liste) if (def.kurSon) await def.kurSon(api, hucre[def.kod]);
  return hucre;
}
async function isle(api, hucre, liste = HUCRELER) {
  const log = {};
  for (const def of liste) {
    if (!def.isle) continue;
    const c = hucre[def.kod];
    log[def.kod] = [];
    const adim = async (label, promise) => {
      const r = await promise;
      log[def.kod].push([label, r.status, r.status >= 300 ? String(r.data?.error || r.error || JSON.stringify(r.data)).slice(0, 300) : ""]);
      return r.data;
    };
    await def.isle(api, c, adim);
  }
  return log;
}
async function oku(side, hucre, { from }, liste = HUCRELER) {
  const api = side.api;
  const ay = await must("Alacak Yaşlandırma", api.get("/api/workspace/report-center/alacak-yaslandirma"));
  const na = await must("Nakit Akış", api.get(`/api/workspace/overview/nakit-akisi?from=${from}&to=${from.slice(0, 4)}-06-30&overdue=1`));
  const du = await must("Takvim", api.get("/api/workspace/dues"));
  const gt = await must("Geciken Taksitler", api.get("/api/workspace/report-center/geciken-taksitler"));
  const wa = await must("WhatsApp hedefleri", api.post("/api/workspace/whatsapp/targets", { ids: Object.values(hucre).map(c => c.id), kind: "message" }));
  const yil = from.slice(0, 4);
  const miz = (await hesapMizani(api, `${yil}-01-01`, `${yil}-12-31`)).rows;
  const nakitSatir = [...(na.rows || []), ...(na.overdue?.items || na.overdue?.rows || (Array.isArray(na.overdue) ? na.overdue : []))];
  const takvimSatir = [...(du.items || []), ...(du.overdue || []), ...(du.rows || [])];
  const out = { hucre: {}, ozet: ay.summary, mizan: Object.fromEntries(["120", "128", "129"].map(code => [code, miz[code]?.balance ?? null])) };
  for (const def of liste) {
    const c = hucre[def.kod];
    const ad = `${def.kod} ${def.ad}`;
    const row = ay.rows.find(r => r[0] === ad);
    const card = await must("cari kartı", api.get(`/api/workspace/accounts/${c.id}`));
    const kartlar = {};
    for (const planId of c.kartlar) {
      const { plan, items } = await kartOku(api, planId);
      kartlar[plan.name || planId] = {
        odenen: tl(plan.totals?.paid ?? plan.paid),
        kalan: tl(plan.totals?.remaining ?? plan.remaining),
        taksit: items.map(i => `${i.dueDate} ${tl(i.amount)} ${tl(i.paid)} ${tl(i.remaining)}`),
        durum: items.map(i => `${i.dueDate} ${i.state}`),
        degismez: items.map(i => [i.dueDate, tl(i.amount), tl(tl(i.paid) + tl(i.remaining) + tl(i.returned))]),
      };
    }
    const r = (wa.recipients || []).find(x => x.id === c.id) || {};
    out.hucre[def.kod] = {
      dilim: dilim(row ? Object.fromEntries(ay.headers.map((h, i) => [h, row[i]])) : null),
      cari: [tl(card.totals?.balance ?? card.balance), tl(card.totals?.overdueDebt)],
      kartlar,
      nakit: nakitSatir.filter(x => kodOf(x.party) === def.kod).map(x => ({ gun: x.date, tutar: tl(x.amount), kaynak: x.source || "", tam: `${x.party === ad ? "" : `${String(x.party).slice(def.kod.length + 1)} · `}${x.date} ${tl(x.amount)} ${x.source || ""} ${x.label || ""}`.trim() })),
      takvim: takvimSatir.filter(i => JSON.stringify(i).includes(`"${def.kod} `)).map(i => `${i.date || i.dueDate || ""} ${tl(i.amount)}`).sort(),
      geciken: (gt.rows || []).filter(x => kodOf(x[0]) === def.kod || kodOf(x[1]) === def.kod).map(x => x.join(" | ")).sort(),
      wa: { next: r.next || null, overdue: r.overdue || null, lastPayment: r.lastPayment || null, balance: r.balance ?? null },
    };
  }
  return out;
}
const coklu = list => [...list].sort();
// Bir hücrenin devirli ↔ devirsiz farkları (boş liste = aynı). Nakit Akış'ta yalnız NAKIT_IZIN'deki satırın tür / kaynak / adı farklı olabilir (gün ve tutar yine aynı).
// WhatsApp son tahsilat — 2.5.3 P1b (BM-253-P345E-WA, ÖNERİYİ UYGULA öneri A): önceki BİLİNEN FARK (devirli dosya devir kartının açılış satırını — K+1, 0,00 TL — son tahsilat
// sayıyordu; t253-p345c / p345d'de de) KAPANDI: HİÇ tahsilatı olmayan caride iki dosya da 'yok' (null). Sessiz atlama yok (ders 34): bu hücrelerin listesi aynen tutulur (eski kodda
// burada devirli '01.01.2027 · 0,00 TL' — kırmızı), K sonrası tahsilatı olan hücrede iki dosya AYNI.
const SON_TAHSILAT_HICBIR = ["M01", "M24", "M30", "M49", "M50", "M63", "M64", "M65", "M74"];
// BİLİNEN FARK — S-P345F-1 = A (kullanıcı 17.12.2026, "Önerini uygula"): devir, kartın K'de kapanmış payını tek açılış tutarı olarak yazar; o paranın türünü
// (karta bağsız / taksite bağlı / cari tahsilatı) tutmaz. Yeni yıl iade / karşılıksız netlemesi yalnız şüpheli parçalı kartta çalışır (dk-p345e YÜKSEK-A); parçasız kartta
// K'de TAKSİTE BAĞLI tahsilat (P01) ve K'de cari tahsilatıyla kapanmış taksit (M45) t253-p345d'deki hâlinde kalır: Gecikmiş ve dilim devirsizden farklı, bakiye / Mizan /
// rapor Toplam aynı. Tam çözüm (açılışı türüyle yazmak) 2.5.4. Sessiz atlama yok (ders 34): iki taraf da ELLE; farklar yalnız bu hücrelerde ve yalnız bu sayılarla.
const ACIK_FARK = {
  M45: {
    devirsiz: { dilim: [1000, 0, 1000, 0, 0, 0, 600, 2000], cari: [2000, 400], taksit: ["2026-11-20 1000 1000 0", "2027-01-20 1000 0 1000"], nakit: ["2026-11-20 400", "2027-01-20 1000"] },
    devirli: { dilim: [600, 0, 1400, 0, 0, 0, 600, 2000], cari: [2000, 800], taksit: ["2026-11-20 1000 600 400", "2027-01-20 1000 400 600"], nakit: ["2026-11-20 400", "2026-11-20 400", "2027-01-20 600"] },
  },
  P01: {
    devirsiz: { dilim: [1000, 0, 800, 0, 0, 0, 0, 1800], cari: [1800, 800], taksit: ["2026-11-20 1000 200 800", "2027-01-20 1000 0 1000"], nakit: ["2026-11-20 800", "2027-01-20 1000"] },
    devirli: { dilim: [800, 0, 1000, 0, 0, 0, 0, 1800], cari: [1800, 1000], taksit: ["2026-11-20 1000 0 1000", "2027-01-20 1000 200 800"], nakit: ["2026-11-20 1000", "2027-01-20 800"] },
  },
};
// Rapor toplamlarında yalnız bu hücrelerin farkı (devirli − devirsiz, TL): M45 400 · P01 200 vadesi gelmemişten '31–60 gün'e.
const ACIK_OZET = { ana: { "Vadesi Gelmemiş": -400, "31–60 gün": 400, "Toplam Gecikmiş": 400 }, parcasiz: { "Vadesi Gelmemiş": -200, "31–60 gün": 200, "Toplam Gecikmiş": 200 } };
const acikGorunum = x => ({ dilim: x.dilim, cari: x.cari, taksit: Object.values(x.kartlar)[0].taksit, nakit: coklu(x.nakit.map(n => `${n.gun} ${n.tutar}`)) });
function acikFark(kod, a, b) {
  const out = [];
  const want = ACIK_FARK[kod];
  for (const [taraf, x] of [["devirsiz", a], ["devirli", b]]) {
    const got = acikGorunum(x);
    const exp = { ...want[taraf], nakit: coklu(want[taraf].nakit) };
    if (JSON.stringify(got) !== JSON.stringify(exp)) out.push(`${kod} BİLİNEN FARK ${taraf}: ${JSON.stringify(got)} ≠ ELLE ${JSON.stringify(exp)}`);
  }
  return out;
}
const hucreFark = (kod, a, b) => (ACIK_FARK[kod] ? acikFark(kod, a, b) : farklar(kod, a, b));
function ozetFark(a, b) {
  assert.deepEqual(b.map(([k]) => k), a.map(([k]) => k), "özet satırları");
  return Object.fromEntries(b.map(([k, v], i) => [k, (kurus(v) - kurus(a[i][1])) / 100]).filter(([, d]) => d));
}
function farklar(kod, a, b, { lastPayment = true } = {}) {
  const out = [];
  const esit = (ad, x, y) => {
    if (JSON.stringify(x) !== JSON.stringify(y)) out.push(`${kod} ${ad}: devirsiz ${JSON.stringify(x)} · devirli ${JSON.stringify(y)}`);
  };
  esit("yaşlandırma", a.dilim, b.dilim);
  esit("cari kartı [bakiye, Gecikmiş]", a.cari, b.cari);
  esit("Taksit Kartları", a.kartlar, b.kartlar);
  esit("Nakit Akış (gün, tutar)", coklu(a.nakit.map(x => `${x.gun} ${x.tutar}`)), coklu(b.nakit.map(x => `${x.gun} ${x.tutar}`)));
  const ayikla = (list, kaynak) => {
    const rest = [...list];
    for (const [k, gun, tutar] of NAKIT_IZIN) {
      if (k !== kod) continue;
      const i = rest.findIndex(x => x.gun === gun && x.tutar === tutar && x.kaynak === kaynak);
      if (i >= 0) rest.splice(i, 1);
      else out.push(`${kod} Nakit Akış izni kullanılmadı: ${gun} ${tutar} (${kaynak})`);
    }
    return rest;
  };
  esit("Nakit Akış (tür / kaynak / ad)", coklu(ayikla(a.nakit, "invoice").map(x => x.tam)), coklu(ayikla(b.nakit, "account").map(x => x.tam)));
  esit("takvim (gün, tutar)", a.takvim, b.takvim);
  esit("Geciken Taksitler", a.geciken, b.geciken);
  esit("WhatsApp sıradaki / gecikmiş", [a.wa.next, a.wa.overdue, a.wa.balance], [b.wa.next, b.wa.overdue, b.wa.balance]);
  if (lastPayment && String(a.wa.lastPayment?.date || "") > K) esit("WhatsApp son tahsilat", a.wa.lastPayment, b.wa.lastPayment);
  else if (lastPayment) {
    // 2.5.3 P1b (BM-253-P345E-WA, öneri A): istisna KALKTI — HİÇ tahsilatı olmayan caride iki dosya da 'yok' (devirli dosyada devir kartının açılış satırı {Son Ödeme} sayılmaz).
    // Dişi: eski kodda SON_TAHSILAT_HICBIR hücrelerinde devirli '01.01.2027 · 0,00 TL' → kırmızı.
    esit("WhatsApp son tahsilat (K sonrası tahsilat yok — iki dosya da 'yok')", [SON_TAHSILAT_HICBIR.includes(kod), a.wa.lastPayment, b.wa.lastPayment], [SON_TAHSILAT_HICBIR.includes(kod), null, null]);
  }
  return out;
}
// Değişmez: her kartın her taksitinde Tutar = Ödenen + Kalan (+ İade).
const degismezBozuk = (kod, x, taraf) => Object.entries(x.kartlar).flatMap(([ad, k]) => k.degismez.filter(([, tutar, toplam]) => Math.abs(tutar - toplam) > 0.005).map(([vade, tutar, toplam]) => `${taraf} ${kod} ${ad} ${vade}: tutar ${tutar} ≠ ödenen + kalan ${toplam}`));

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
    if (job.state !== "running") return { job, preview };
    await new Promise(resolve => setTimeout(resolve, 25));
  }
  throw new Error("devir bitmedi");
}

let devirsiz;
let devirli;
let hucre;
let log;
let s27;
describe("2.5.3 P345e — İŞLEM MATRİSİ: devirli dosya devirsiz eşiyle aynı görünür ve aynı kapanır (05.01.2027)", () => {
  before(async () => {
    devirsiz = await boot({ now: NOW });
    tracked.push(devirsiz);
    hucre = await kur(devirsiz.api);
    // İkinci devir için 2026 dönem sonucu sıfır (6 / 7 sınıfı; P4a ikinci devir bölümüyle aynı düzen — cari ekranlarına dokunmaz).
    const rows = (await hesapMizani(devirsiz.api, "2026-01-01", "2026-12-31")).rows;
    const net = Object.entries(rows).filter(([code]) => /^[67]/.test(code)).reduce((t, [, r]) => t + Math.round(Number(r.balance || 0) * 100), 0);
    if (net) await must("Aralık kasa kaydı (dönem sonucu sıfır)", devirsiz.api.post("/api/workspace/cash", { kind: net < 0 ? "out" : "in", amount: String(Math.abs(net) / 100), date: "2026-12-30", description: "Dönem sonucu sıfırlama" }));
    devirli = await devirliKur(devirsiz, { K, now: NOW });
    tracked.push(devirli);
    await must("Dönem Kilidi K", devirsiz.api.put("/api/admin/period-lock", { lockedUntil: K, force: true }));
    log = { devirsiz: await isle(devirsiz.api, hucre), devirli: await isle(devirli.api, hucre) };
    s27 = { devirsiz: await oku(devirsiz, hucre, { from: "2027-01-05" }), devirli: await oku(devirli, hucre, { from: "2027-01-05" }) };
    const parca = devirli.store.all("SELECT account_id AS a, id, amount, due_date AS vade FROM account_entries WHERE id LIKE 'devir-%-supheli-%' ORDER BY id");
    const kodById = Object.fromEntries(Object.values(hucre).map(c => [c.id, c.kod]));
    console.log("# P345e parçalar", JSON.stringify(parca.map(r => [kodById[r.a], r.id.replace(/^devir-\d{4}-supheli-[^:]+/, "").replace(/t\.[^:]+$/, "t"), r.amount, r.vade]).sort()));
    console.log("# P345e işlemler", JSON.stringify(log));
    for (const kod of KODLAR) console.log(`# P345e ${kod}`, JSON.stringify({ devirsiz: s27.devirsiz.hucre[kod], devirli: s27.devirli.hucre[kod] }));
    console.log("# P345e özet", JSON.stringify({ devirsiz: [s27.devirsiz.ozet, s27.devirsiz.mizan], devirli: [s27.devirli.ozet, s27.devirli.mizan] }));
    if (process.env.P345E_DOKUM) {
      mkdirSync(path.dirname(process.env.P345E_DOKUM), { recursive: true });
      writeFileSync(process.env.P345E_DOKUM, `${JSON.stringify({ tz: process.env.TZ || "", log, s27 }, null, 1)}\n`);
    }
  });

  it("her işlemin yanıt kodu iki dosyada aynı; beklenen ret (kart silme) dışında hepsi kabul (ders 3)", () => {
    const bozuk = [];
    for (const def of HUCRELER) {
      if (!def.isle) continue;
      const [a, b] = [log.devirsiz[def.kod], log.devirli[def.kod]];
      a.forEach(([label, status], index) => {
        const other = b[index]?.[1];
        const red = (def.red || []).includes(label);
        if (status !== other) bozuk.push(`${def.kod} ${label}: devirsiz ${status} · devirli ${other} ${b[index]?.[2] || a[index][2]}`);
        else if (red ? status < 400 : status >= 300) bozuk.push(`${def.kod} ${label}: ${status} ${a[index][2]}`);
      });
    }
    assert.deepEqual(bozuk, []);
  });
  it("ELLE yazılmış devirsiz sayılar (girdi §1b): M08 (s6 Y1), M34 (s6 Y9), M12 (s10 K1), M17 (s8 Y3) — devirsiz ve devirli dosyada", () => {
    for (const [kod, want] of Object.entries(BEKLENEN_EL)) {
      for (const taraf of ["devirsiz", "devirli"]) {
        const x = s27[taraf].hucre[kod];
        assert.deepEqual(x.dilim, want.dilim, `${taraf} ${kod} yaşlandırma`);
        if (want.cari) assert.deepEqual(x.cari, want.cari, `${taraf} ${kod} cari kartı`);
        const k = Object.values(x.kartlar)[0];
        assert.deepEqual([k.odenen, k.kalan], want.kart, `${taraf} ${kod} Taksit Kartı Ödenen / Kalan`);
        if (want.taksit) assert.deepEqual(k.taksit, want.taksit, `${taraf} ${kod} taksit satırları`);
        if (want.nakit) assert.deepEqual(coklu(x.nakit.map(n => `${n.gun} ${n.tutar}`)), want.nakit, `${taraf} ${kod} Nakit Akış`);
      }
    }
  });
  it("her taksit kartının her taksitinde Tutar = Ödenen + Kalan (iki dosya)", () => {
    const bozuk = KODLAR.flatMap(kod => [...degismezBozuk(kod, s27.devirsiz.hucre[kod], "devirsiz"), ...degismezBozuk(kod, s27.devirli.hucre[kod], "devirli")]);
    assert.deepEqual(bozuk, []);
  });
  it("her hücre: devirli = devirsiz (yaşlandırma, cari kartı, Taksit Kartları, Nakit Akış, takvim, Geciken Taksitler, WhatsApp hedefi)", () => {
    const bozuk = KODLAR.flatMap(kod => hucreFark(kod, s27.devirsiz.hucre[kod], s27.devirli.hucre[kod]));
    assert.deepEqual(bozuk, []);
  });
  it("rapor toplamları (Toplam Gecikmiş, Faturasız, Şüpheli, Toplam) ve Mizan 120 / 128 / 129 devirli = devirsiz (yalnız BİLİNEN FARK M45'in 400'ü)", () => {
    assert.deepEqual(ozetFark(s27.devirsiz.ozet, s27.devirli.ozet), ACIK_OZET.ana, "Alacak Yaşlandırma özeti");
    assert.deepEqual(s27.devirli.mizan, s27.devirsiz.mizan, "Mizan");
  });
});

describe("2.5.3 P345e — İKİNCİ DEVİR (31.12.2027; S-P345D-1 = A): iki kez devredilmiş = hiç devredilmemiş (2028)", () => {
  let hic;
  let iki;
  let sonuc;
  let s28;
  before(async () => {
    hic = await restart(devirsiz, { now: NOW2 });
    tracked.push(hic);
    const bir = await restart(devirli, { now: NOW2 });
    tracked.push(bir);
    sonuc = await devirYap(bir.api, K2);
    iki = sonuc.job.state === "done" ? await restart(bir, { now: NOW2 }) : bir;
    if (iki !== bir) tracked.push(iki);
    await must("Dönem Kilidi K2", hic.api.put("/api/admin/period-lock", { lockedUntil: K2, force: true }));
    s28 = { hic: await oku(hic, hucre, { from: "2028-01-05" }), iki: await oku(iki, hucre, { from: "2028-01-05" }) };
    const parca = iki.server.app.store.all("SELECT account_id AS a, id, amount, due_date AS vade FROM account_entries WHERE id LIKE 'devir-2027-supheli-%' ORDER BY id");
    const kodById = Object.fromEntries(Object.values(hucre).map(c => [c.id, c.kod]));
    console.log("# P345e ikinci devir", JSON.stringify({ durum: sonuc.job.state, onDenetim: sonuc.preview?.result?.onDenetim?.durdurur || [], nedenler: (sonuc.job.nedenler || []).map(n => n.metin || n.neOldu), parca: parca.map(r => [kodById[r.a], r.id.replace(/^devir-\d{4}-supheli-[^:]+/, "").replace(/t\.[^:]+$/, "t"), r.amount, r.vade]).sort() }));
    for (const kod of KODLAR) console.log(`# P345e 2028 ${kod}`, JSON.stringify({ hic: [s28.hic.hucre[kod].dilim, s28.hic.hucre[kod].cari], iki: [s28.iki.hucre[kod].dilim, s28.iki.hucre[kod].cari] }));
    if (process.env.P345E_DOKUM) writeFileSync(process.env.P345E_DOKUM.replace(/\.json$/, "-2028.json"), `${JSON.stringify({ tz: process.env.TZ || "", s28 }, null, 1)}\n`);
  });
  it("ikinci devir durmaz; ön denetim boş", () => {
    assert.equal(sonuc.job.state, "done", JSON.stringify(sonuc.job.nedenler || sonuc.job.error || sonuc.job).slice(0, 1200));
    assert.deepEqual(sonuc.preview?.result?.onDenetim?.durdurur || [], []);
  });
  it("alt küme (R9 / W3 benzeri, bağlı + iade, çek, bölünen taksit, `t.<kart>`, `:<n>f` parçası): yaşlandırma (dilim, Faturasız, Şüpheli), Gecikmiş, bakiye aynı; Mizan 120 / 128 / 129 aynı", () => {
    const bozuk = IKI_DEVIR.flatMap(kod => {
      const [a, b] = [s28.hic.hucre[kod], s28.iki.hucre[kod]];
      return JSON.stringify([a.dilim, a.cari]) === JSON.stringify([b.dilim, b.cari]) ? [] : [`${kod}: hiç ${JSON.stringify([a.dilim, a.cari])} · iki ${JSON.stringify([b.dilim, b.cari])}`];
    });
    assert.deepEqual(bozuk, []);
    assert.deepEqual(s28.iki.mizan, s28.hic.mizan, "Mizan 2028");
  });
  it("bütün hücreler (alt kümenin ötesi) ve rapor toplamları 2028: iki kez devredilmiş = hiç devredilmemiş", () => {
    const satir = (side, kod) => JSON.stringify([side.hucre[kod].dilim, side.hucre[kod].cari]);
    assert.deepEqual(KODLAR.filter(kod => satir(s28.hic, kod) !== satir(s28.iki, kod)).map(kod => `${kod}: hiç ${satir(s28.hic, kod)} · iki ${satir(s28.iki, kod)}`), []);
    assert.deepEqual(s28.iki.ozet, s28.hic.ozet, "rapor toplamları 2028");
  });
  it("ELLE 2028 sayıları (M73: kalem payı parçasının şüphesiz kalanı faturanın vadesiyle '31–60 Gün', Faturasız 0) — hiç ve iki kez devredilmiş dosyada", () => {
    for (const [kod, want] of Object.entries(BEKLENEN_2028)) {
      for (const taraf of ["hic", "iki"]) assert.deepEqual([s28[taraf].hucre[kod].dilim, s28[taraf].hucre[kod].cari], [want.dilim, want.cari], `${taraf} ${kod}`);
    }
  });
});

// BİLİNEN FARK (r11 — ÖNCEDEN VAR; kök neden bu turun düzeltmelerinden AYRI; BAŞ MİMAR KARARI GEREKİYOR; sessiz atlama YOK — ders 34). İki devir kartlı caride devirden sonra bir kartın taksit
// vadesi öbür kartın vadesinin önüne alınınca devirsiz dosyada şüpheli kaydın tuttuğu pay kartlar arasında yer değiştirir (şüpheli kayıt açık taksitleri EN ESKİDEN tutar); devirli dosyada
// şüpheli parça (`t.<taksit>`) kendi kartına bağlıdır — kartlar arası kayma YENİ KURAL olur, bu turda konmaz. AYNI kalanlar: bakiye, Gecikmiş, Şüpheli, Toplam (satır ve rapor), Mizan
// 120 / 128 / 129, WhatsApp bakiyesi, ikinci devir (2028). FARKLI: yaşlandırma dilimleri, Taksit Kartları (Ödenen / Kalan), Geciken Taksitler, WhatsApp sıradaki / gecikmiş; M75'te
// Nakit Akış ve takvim günü de. WhatsApp — 2.5.3 P1f B1 (kullanıcı 21.12.2026, S-P1-FREN = A, AYNEN: "WhatsApp / Ödeme Hatırlatma'nın eski anlam gecikmişi kartın görünen
// dağılımını kullanır; ekranlar AYNEN"): WhatsApp'ın sıradaki taksiti ve gecikmişi Taksit Kartları'nın gösterdiğini söyler, bu iki hücrede kart farkını taşır (P1e'ye kadar AYNI
// kalanlardaydı); sayılar aşağıdaki kart satırından ELLE: gecikmiş = iki kartın Kalan toplamı (iki taksit de vadesi geçmiş), sıradaki = en erken vadeli kartın (kart B, 20.10.2026) Kalan'ı.
// 2.5.4 oh (kullanıcı kararı S-C5C-1 = B) — bilerek güncellendi: WhatsApp'ın gecikmişi artık cari kartının Gecikmiş Borç'u (bakiye − şüpheli = 1.500; iki dosyada AYNI), kart farkını
// TAŞIMAZ (önceki sürüm: M74 2.000 / 1.000, M75 1.800 / 800). Kalem sayısı ELLE, Nakit Akış satırlarından: fatura 1.000 + kartın şüphelide olmayan 500'ü = 2 (iki dosyada da). Sıradaki aynen.
// Sayılar TAM iddia edilir — değişirse test kırmızı (ya fark kapandı ya başka bir yol bozuldu; ikisinde de sayılar yeniden okunur, karar yeniden verilir).
// DEVİRSİZ sayılar ELLE (rapor günü 05.01.2027): kart B 1.000 vade 20.10.2026 → 77 gün '61–90 Gün'; kart A 1.000 + fatura 1.000 vade 20.11.2026 → 46 gün '31–60 Gün'; şüpheli 1.500
// (M75: kart A'ya 200'den sonra 1.300) dilimlere dahil; Gecikmiş = bakiye − şüpheli; Nakit Akış = bakiye − şüpheli: şüpheli önce kart B'nin 1.000'ini, sonra kart A'yı tutar → fatura
// 1.000 + kart A 500 (ikisi 20.11.2026). DEVİRLİ sayılar bu turun kodunun okuduğu (t253-p345d'de M74 [0·500·2.000·500·0·500·1.500·3.000], kart A 0 / 1.000, kart B 500 / 500 —
// hayalet 'Faturasız' 500; ayrıntı raporda). Karşılaştırma alanları ana matrisle aynı (farklar).
// 2.5.4 (BM-254-IKI-KART): devir kart başına payı yazar (kart A'nın 1.000'i şüpheliye, kart B'nin 500'ü şüpheliye + 500'ü net satırda) → kartlar, yaşlandırma, Geciken Taksitler ve WhatsApp artık
// devirsizle AYNI. Kalan fark yalnız Nakit Akış / takvim: şüphelide OLMAYAN 500 devirlide kart B'nin (20.10.2026), devirsizde kart A'nın (20.11.2026) — parça kendi kartına bağlı kalır (yukarıda).
const BILINEN_ALANLAR = ["Nakit Akış (gün, tutar)", "Nakit Akış (tür / kaynak / ad)", "takvim (gün, tutar)"];
const BILINEN_FARK = {
  M74: {
    devirsiz: { dilim: [0, 0, 2000, 1000, 0, 0, 1500, 3000], cari: [3000, 1500], kart: { kart: [0, 1000], "kart B": [0, 1000] }, nakit: ["2026-11-20 1000", "2026-11-20 500"], wa: ["2026-10-20 1000", "2 1500", 3000] },
    devirli: { dilim: [0, 0, 2000, 1000, 0, 0, 1500, 3000], cari: [3000, 1500], kart: { kart: [0, 1000], "kart B": [0, 1000] }, nakit: ["2026-10-20 500", "2026-11-20 1000"], wa: ["2026-10-20 1000", "2 1500", 3000] },
    alanlar: BILINEN_ALANLAR,
  },
  M75: {
    devirsiz: { dilim: [0, 0, 1800, 1000, 0, 0, 1300, 2800], cari: [2800, 1500], kart: { kart: [200, 800], "kart B": [0, 1000] }, nakit: ["2026-11-20 1000", "2026-11-20 500"], wa: ["2026-10-20 1000", "2 1500", 2800] },
    devirli: { dilim: [0, 0, 1800, 1000, 0, 0, 1300, 2800], cari: [2800, 1500], kart: { kart: [200, 800], "kart B": [0, 1000] }, nakit: ["2026-10-20 500", "2026-11-20 1000"], wa: ["2026-10-20 1000", "2 1500", 2800] },
    alanlar: BILINEN_ALANLAR,
  },
};
// 2028 (ikinci devir 31.12.2027; ELLE: bütün vadeler 2026'da → '90+ Gün'; Gecikmiş = bakiye − şüpheli) — hiç ve iki kez devredilmiş dosyada AYNI.
const BILINEN_2028 = { M74: { dilim: [0, 0, 0, 0, 3000, 0, 1500, 3000], cari: [3000, 1500] }, M75: { dilim: [0, 0, 0, 0, 2800, 0, 1300, 2800], cari: [2800, 1500] } };
const BILINEN_KODLAR = BILINEN_HUCRELER.map(c => c.kod);
const TOPLAM_ADLARI = ["Toplam Gecikmiş", "Toplam", "Faturasız Alacak (dilimlere dahil)", "Şüpheli Alacak (dilimlere dahil)"];
describe("2.5.3 P345e — BİLİNEN FARK (ÖNCEDEN VAR; BAŞ MİMAR KARARI GEREKİYOR): iki devir kartı, devirden sonra kart B'nin vadesi kart A'nın önüne (M74 / M75) — farklar sayılarıyla", () => {
  let bh;
  let blog;
  let b27;
  let b28;
  let bsonuc;
  before(async () => {
    const a = await boot({ now: NOW });
    tracked.push(a);
    bh = await kur(a.api, BILINEN_HUCRELER);
    const rows = (await hesapMizani(a.api, "2026-01-01", "2026-12-31")).rows;
    const net = Object.entries(rows).filter(([code]) => /^[67]/.test(code)).reduce((t, [, r]) => t + Math.round(Number(r.balance || 0) * 100), 0);
    if (net) await must("Aralık kasa kaydı (dönem sonucu sıfır)", a.api.post("/api/workspace/cash", { kind: net < 0 ? "out" : "in", amount: String(Math.abs(net) / 100), date: "2026-12-30", description: "Dönem sonucu sıfırlama" }));
    const b = await devirliKur(a, { K, now: NOW });
    tracked.push(b);
    await must("Dönem Kilidi K", a.api.put("/api/admin/period-lock", { lockedUntil: K, force: true }));
    blog = { devirsiz: await isle(a.api, bh, BILINEN_HUCRELER), devirli: await isle(b.api, bh, BILINEN_HUCRELER) };
    b27 = { devirsiz: await oku(a, bh, { from: "2027-01-05" }, BILINEN_HUCRELER), devirli: await oku(b, bh, { from: "2027-01-05" }, BILINEN_HUCRELER) };
    for (const kod of BILINEN_KODLAR) console.log(`# P345e BİLİNEN ${kod}`, JSON.stringify({ devirsiz: b27.devirsiz.hucre[kod], devirli: b27.devirli.hucre[kod] }));
    const hic = await restart(a, { now: NOW2 });
    tracked.push(hic);
    const bir = await restart(b, { now: NOW2 });
    tracked.push(bir);
    bsonuc = await devirYap(bir.api, K2);
    const iki = bsonuc.job.state === "done" ? await restart(bir, { now: NOW2 }) : bir;
    if (iki !== bir) tracked.push(iki);
    await must("Dönem Kilidi K2", hic.api.put("/api/admin/period-lock", { lockedUntil: K2, force: true }));
    b28 = { hic: await oku(hic, bh, { from: "2028-01-05" }, BILINEN_HUCRELER), iki: await oku(iki, bh, { from: "2028-01-05" }, BILINEN_HUCRELER) };
    for (const kod of BILINEN_KODLAR) console.log(`# P345e BİLİNEN 2028 ${kod}`, JSON.stringify({ hic: [b28.hic.hucre[kod].dilim, b28.hic.hucre[kod].cari], iki: [b28.iki.hucre[kod].dilim, b28.iki.hucre[kod].cari] }));
  });
  it("her işlem iki dosyada kabul, yanıt kodu aynı (ders 3); her taksitte Tutar = Ödenen + Kalan", () => {
    const bozuk = [];
    for (const kod of BILINEN_KODLAR) {
      blog.devirsiz[kod].forEach(([label, status, hata], index) => {
        const other = blog.devirli[kod][index]?.[1];
        if (status !== other || status >= 300) bozuk.push(`${kod} ${label}: devirsiz ${status} · devirli ${other} ${hata || blog.devirli[kod][index]?.[2] || ""}`);
      });
      bozuk.push(...degismezBozuk(kod, b27.devirsiz.hucre[kod], "devirsiz"), ...degismezBozuk(kod, b27.devirli.hucre[kod], "devirli"));
    }
    assert.deepEqual(bozuk, []);
  });
  it("AYNI kalanlar: bakiye, Gecikmiş, Şüpheli, Toplam (satır ve rapor), Mizan 120 / 128 / 129", () => {
    for (const kod of BILINEN_KODLAR) {
      const [x, y] = [b27.devirsiz.hucre[kod], b27.devirli.hucre[kod]];
      assert.deepEqual([y.cari, y.dilim[6], y.dilim[7]], [x.cari, x.dilim[6], x.dilim[7]], `${kod} bakiye / Gecikmiş / Şüpheli / Toplam`);
    }
    const toplam = o => (o || []).filter(([ad]) => TOPLAM_ADLARI.includes(ad));
    assert.deepEqual(toplam(b27.devirli.ozet), toplam(b27.devirsiz.ozet), "rapor toplamları");
    assert.equal(toplam(b27.devirsiz.ozet).length, TOPLAM_ADLARI.length, "rapor toplamları okundu");
    assert.deepEqual(b27.devirli.mizan, b27.devirsiz.mizan, "Mizan");
  });
  it("BİLİNEN FARK sayıları: devirsiz ELLE, devirli bu kodun okuduğu; farklı alanlar YALNIZ bunlar", () => {
    const ozetle = (kod, x) => ({ dilim: x.dilim, cari: x.cari, kart: Object.fromEntries(Object.entries(x.kartlar).map(([ad, k]) => [ad.slice(kod.length + 1), [k.odenen, k.kalan]])), nakit: coklu(x.nakit.map(n => `${n.gun} ${n.tutar}`)), wa: [x.wa.next && `${x.wa.next.dueDate} ${x.wa.next.amount}`, x.wa.overdue && `${x.wa.overdue.count} ${x.wa.overdue.amount}`, x.wa.balance] });
    for (const [kod, want] of Object.entries(BILINEN_FARK)) {
      assert.deepEqual(ozetle(kod, b27.devirsiz.hucre[kod]), want.devirsiz, `${kod} devirsiz (ELLE)`);
      assert.deepEqual(ozetle(kod, b27.devirli.hucre[kod]), want.devirli, `${kod} devirli (BİLİNEN FARK)`);
      const alanlar = farklar(kod, b27.devirsiz.hucre[kod], b27.devirli.hucre[kod]).map(f => f.slice(kod.length + 1).split(":")[0]);
      assert.deepEqual(alanlar, want.alanlar, `${kod} farklı alanlar`);
    }
  });
  it("ikinci devir (31.12.2027) durmaz; 2028: iki kez devredilmiş = hiç devredilmemiş (ELLE) ve Mizan aynı", () => {
    assert.equal(bsonuc.job.state, "done", JSON.stringify(bsonuc.job.nedenler || bsonuc.job.error || bsonuc.job).slice(0, 1200));
    for (const [kod, want] of Object.entries(BILINEN_2028)) {
      for (const taraf of ["hic", "iki"]) assert.deepEqual([b28[taraf].hucre[kod].dilim, b28[taraf].hucre[kod].cari], [want.dilim, want.cari], `${taraf} ${kod} 2028`);
    }
    assert.deepEqual(b28.iki.mizan, b28.hic.mizan, "Mizan 2028");
  });
});

// 2.5.3 P345f — PARÇASIZ DEVİR KARTI bölümü (hücreler yukarıda PARCASIZ_HUCRELER). Kendi dosya çifti; karşılaştırma kümesi ana matrisle AYNI (farklar + değişmez + rapor toplamları +
// Mizan), ayrıca Dönem Kilidi 03.01.2027'den sonra (L03) ve ikinci devirde (31.12.2027; 2028 bütün alanlar — Nakit Akış ve takvim dahil — hiç devredilmemiş eşle).
// ELLE (devirsiz kural: lib/plans.mjs allocate — bağlı tahsilat taksitine; bağsız tahsilat havuza; iade / karşılıksızın ters kaydı havuzdan düşer, havuz eksiye inerse taksitler EN YENİDEN
// geriye azalır; rapor günü 05.01.2027: 20.11.2026 → 46 gün '31–60 Gün', 20.01.2027 'Vadesi Gelmemiş'): [VG, 1–30, 31–60, 61–90, 90+, Faturasız, Şüpheli, Toplam], cari [bakiye,
// Gecikmiş], kart [Ödenen, Kalan], taksit satırları (vade tutar ödenen kalan). N45 / N47 / N48 / N49 / N53 girdi §1 / §1b'nin devirsiz sayıları.
// DERS 59 — hangi yanlış kod bu testi geçerdi?
//   · Netleme bloğunu parçasız devir kartında da çalıştıran (t253-p345e, dk-p345e YÜKSEK-A): N45 / N47 / N48 / N49 / N53 / L03 iade bağlı payı keser, açılış en eski taksitte kalır
//     (N45 devirli [1.000 · 0 · 800], Gecikmiş 800 ≠ 1.000) — kırmızı.
//   · Açılışı her zaman bağsız havuz sayan (blok yalnız parçalı kartta; t253-p345d yolu): P01'de K'deki BAĞLI 500 havuz sayılır — devirsizde o para 1. taksitte bağlıdır, iade EN YENİ
//     taksitten keser (P01 devirsiz 1. taksit 200 / 800, 2. taksit 0 / 1.000) — kırmızı olmalı.
//   · Bağsız tahsilatta da bağlı payı kesen: N52 (bağsız 300 + iade 600) — kırmızı.
//   AYIRT EDİLEMEYEN: P02 (açılışı olmayan kart) her iki koşulda aynı — eski yolun bekçisi.
const BEKLENEN_PZ = {
  N45: { dilim: [800, 0, 1000, 0, 0, 0, 0, 1800], cari: [1800, 1000], kart: [200, 1800], taksit: ["2026-11-20 1000 0 1000", "2027-01-20 1000 200 800"], nakit: ["2026-11-20 1000", "2027-01-20 800"] },
  N47: { dilim: [600, 0, 600, 0, 0, 0, 0, 1200], cari: [1200, 600], kart: [800, 1200], taksit: ["2026-11-20 1000 400 600", "2027-01-20 1000 400 600"] },
  N48: { dilim: [600, 0, 900, 0, 0, 0, 0, 1500], cari: [1500, 900], kart: [500, 1500], taksit: ["2026-11-20 1000 100 900", "2027-01-20 1000 400 600"] },
  N49: { dilim: [600, 0, 700, 0, 0, 0, 0, 1300], cari: [1300, 700], kart: [700, 1300], taksit: ["2026-11-20 1000 300 700", "2027-01-20 1000 400 600"] },
  N52: { dilim: [1000, 0, 800, 0, 0, 0, 0, 1800], cari: [1800, 800], kart: [200, 1800], taksit: ["2026-11-20 1000 200 800", "2027-01-20 1000 0 1000"] },
  N53: { dilim: [700, 0, 800, 0, 0, 0, 0, 1500], cari: [1500, 800], kart: [500, 1500], taksit: ["2026-11-20 1000 200 800", "2027-01-20 1000 300 700"] },
  P01: { dilim: [1000, 0, 800, 0, 0, 0, 0, 1800], cari: [1800, 800], kart: [200, 1800], taksit: ["2026-11-20 1000 200 800", "2027-01-20 1000 0 1000"] },
  P02: { dilim: [1000, 0, 1000, 0, 0, 0, 0, 2000], cari: [2000, 1000], kart: [0, 2000], taksit: ["2026-11-20 1000 0 1000", "2027-01-20 1000 0 1000"] },
};
// L03 iadeden (kilitten) sonra N53 ile aynı.
const BEKLENEN_PZ_KILIT = { L03: BEKLENEN_PZ.N53 };
const PZ_KODLAR = PARCASIZ_HUCRELER.map(c => c.kod);
describe("2.5.3 P345f — PARÇASIZ DEVİR KARTI (dk-p345e YÜKSEK-A; S-DKP345E-FREN = A): şüphesiz devir kartında bağlı tahsilat + iade / karşılıksız — devirli = devirsiz", () => {
  let ph;
  let plog;
  let p27;
  let p27k;
  let p28;
  let psonuc;
  const kilit = {};
  before(async () => {
    const a = await boot({ now: NOW });
    tracked.push(a);
    ph = await kur(a.api, PARCASIZ_HUCRELER);
    const rows = (await hesapMizani(a.api, "2026-01-01", "2026-12-31")).rows;
    const net = Object.entries(rows).filter(([code]) => /^[67]/.test(code)).reduce((t, [, r]) => t + Math.round(Number(r.balance || 0) * 100), 0);
    if (net) await must("Aralık kasa kaydı (dönem sonucu sıfır)", a.api.post("/api/workspace/cash", { kind: net < 0 ? "out" : "in", amount: String(Math.abs(net) / 100), date: "2026-12-30", description: "Dönem sonucu sıfırlama" }));
    const b = await devirliKur(a, { K, now: NOW });
    tracked.push(b);
    await must("Dönem Kilidi K", a.api.put("/api/admin/period-lock", { lockedUntil: K, force: true }));
    plog = { devirsiz: await isle(a.api, ph, PARCASIZ_HUCRELER), devirli: await isle(b.api, ph, PARCASIZ_HUCRELER) };
    p27 = { devirsiz: await oku(a, ph, { from: "2027-01-05" }, PARCASIZ_HUCRELER), devirli: await oku(b, ph, { from: "2027-01-05" }, PARCASIZ_HUCRELER) };
    // Dönem Kilidi 03.01.2027 (iki dosyada), sonra L03'ün iadesi (bağlı tahsilat kilitli günde).
    const liste2 = PARCASIZ_HUCRELER.filter(d => d.isle2).map(d => ({ ...d, isle: d.isle2 }));
    for (const [ad, side] of [["devirsiz", a], ["devirli", b]]) {
      const r = await side.api.put("/api/admin/period-lock", { lockedUntil: "2027-01-03", force: true });
      kilit[ad] = [r.status, r.status >= 300 ? JSON.stringify(r.data).slice(0, 300) : ""];
      for (const [kod, adimlar] of Object.entries(await isle(side.api, ph, liste2))) plog[ad][kod] = [...(plog[ad][kod] || []), ...adimlar];
    }
    p27k = { devirsiz: await oku(a, ph, { from: "2027-01-05" }, PARCASIZ_HUCRELER), devirli: await oku(b, ph, { from: "2027-01-05" }, PARCASIZ_HUCRELER) };
    for (const kod of PZ_KODLAR) console.log(`# P345f ${kod}`, JSON.stringify({ devirsiz: p27.devirsiz.hucre[kod], devirli: p27.devirli.hucre[kod] }));
    console.log("# P345f L03 kilitten sonra", JSON.stringify({ kilit, devirsiz: p27k.devirsiz.hucre.L03, devirli: p27k.devirli.hucre.L03 }));
    console.log("# P345f işlemler", JSON.stringify(plog));
    const hic = await restart(a, { now: NOW2 });
    tracked.push(hic);
    const bir = await restart(b, { now: NOW2 });
    tracked.push(bir);
    psonuc = await devirYap(bir.api, K2);
    const iki = psonuc.job.state === "done" ? await restart(bir, { now: NOW2 }) : bir;
    if (iki !== bir) tracked.push(iki);
    await must("Dönem Kilidi K2", hic.api.put("/api/admin/period-lock", { lockedUntil: K2, force: true }));
    p28 = { hic: await oku(hic, ph, { from: "2028-01-05" }, PARCASIZ_HUCRELER), iki: await oku(iki, ph, { from: "2028-01-05" }, PARCASIZ_HUCRELER) };
    for (const kod of PZ_KODLAR) console.log(`# P345f 2028 ${kod}`, JSON.stringify({ hic: p28.hic.hucre[kod], iki: p28.iki.hucre[kod] }));
    if (process.env.P345E_DOKUM) writeFileSync(process.env.P345E_DOKUM.replace(/\.json$/, "-parcasiz.json"), `${JSON.stringify({ tz: process.env.TZ || "", plog, kilit, p27, p27k, p28 }, null, 1)}\n`);
  });
  it("her işlem iki dosyada kabul, yanıt kodu aynı (ders 3); Dönem Kilidi 03.01.2027 iki dosyada 200", () => {
    const bozuk = [];
    for (const kod of Object.keys(plog.devirsiz)) {
      plog.devirsiz[kod].forEach(([label, status, hata], index) => {
        const other = plog.devirli[kod][index]?.[1];
        if (status !== other || status >= 300) bozuk.push(`${kod} ${label}: devirsiz ${status} · devirli ${other} ${hata || plog.devirli[kod][index]?.[2] || ""}`);
      });
    }
    assert.deepEqual(bozuk, []);
    assert.deepEqual(kilit, { devirsiz: [200, ""], devirli: [200, ""] });
  });
  it("ELLE devirsiz sayılar (girdi §1 / §1b; N45 Gecikmiş 1.000, N48 900, N53 800) — devirsiz ve devirli dosyada; L03 kilitten sonra N53 ile aynı", () => {
    const denetle = (beklenen, kaynak, ek) => {
      for (const [kod, want] of Object.entries(beklenen)) {
        for (const taraf of ["devirsiz", "devirli"]) {
          const x = kaynak[taraf].hucre[kod];
          const k = Object.values(x.kartlar)[0];
          const exp = taraf === "devirli" && ACIK_FARK[kod] ? { ...want, ...ACIK_FARK[kod].devirli, nakit: coklu(ACIK_FARK[kod].devirli.nakit) } : want;
          assert.deepEqual({ dilim: x.dilim, cari: x.cari, kart: [k.odenen, k.kalan], taksit: k.taksit, ...(exp.nakit ? { nakit: coklu(x.nakit.map(n => `${n.gun} ${n.tutar}`)) } : {}) }, exp, `${taraf} ${kod}${ek}`);
        }
      }
    };
    denetle(BEKLENEN_PZ, p27, "");
    denetle(BEKLENEN_PZ_KILIT, p27k, " (kilitten sonra)");
  });
  it("her taksit kartının her taksitinde Tutar = Ödenen + Kalan (iki dosya; kilitten önce ve sonra)", () => {
    const bozuk = [p27, p27k].flatMap(s => PZ_KODLAR.flatMap(kod => [...degismezBozuk(kod, s.devirsiz.hucre[kod], "devirsiz"), ...degismezBozuk(kod, s.devirli.hucre[kod], "devirli")]));
    assert.deepEqual(bozuk, []);
  });
  it("her hücre: devirli = devirsiz (yaşlandırma, cari kartı, Taksit Kartları, Nakit Akış, takvim, Geciken Taksitler, WhatsApp hedefi) — kilitten önce ve sonra", () => {
    assert.deepEqual(PZ_KODLAR.flatMap(kod => hucreFark(kod, p27.devirsiz.hucre[kod], p27.devirli.hucre[kod])), [], "kilitten önce");
    assert.deepEqual(PZ_KODLAR.flatMap(kod => hucreFark(kod, p27k.devirsiz.hucre[kod], p27k.devirli.hucre[kod])), [], "kilitten sonra");
  });
  it("rapor toplamları ve Mizan 120 / 128 / 129 devirli = devirsiz (kilitten önce ve sonra; yalnız BİLİNEN FARK P01'in 200'ü)", () => {
    for (const s of [p27, p27k]) {
      assert.deepEqual(ozetFark(s.devirsiz.ozet, s.devirli.ozet), ACIK_OZET.parcasiz, "Alacak Yaşlandırma özeti");
      assert.deepEqual(s.devirli.mizan, s.devirsiz.mizan, "Mizan");
    }
  });
  // BİLİNEN FARK — S-P345F-2 (kullanıcı 17.12.2026; ÖNCEDEN VAR: t253-p345d ve t253-p345e'de de): parçasız kartta 2027 bağlı tahsilat + iade / karşılıksızdan sonra ikinci devir
  // açılışı yine tek tutar yazar; 2028'de Taksit Kartları / takvim / Nakit Akış / Geciken Taksitler / WhatsApp sıradaki taksitin hangi taksitte durduğu hiç devredilmemişten farklı.
  // Yaşlandırma, cari kartı (bakiye, Gecikmiş), rapor toplamları ve Mizan AYNI kalmalı; fark yalnız bu hücrelerde ve yalnız bu görünümlerde (2.5.4).
  it("ikinci devir (31.12.2027) durmaz; 2028 yaşlandırma, cari kartı, rapor toplamları ve Mizan iki kez devredilmiş = hiç devredilmemiş; taksit dağılımı farkı yalnız BİLİNEN FARK hücrelerinde (S-P345F-2)", () => {
    assert.equal(psonuc.job.state, "done", JSON.stringify(psonuc.job.nedenler || psonuc.job.error || psonuc.job).slice(0, 1200));
    const IZINLI = ["Taksit Kartları", "Nakit Akış (gün, tutar)", "Nakit Akış (tür / kaynak / ad)", "takvim (gün, tutar)", "Geciken Taksitler", "WhatsApp sıradaki / gecikmiş"];
    const KODLAR_2028 = ["L03", "N45", "N47", "N48", "N49", "N53"];
    const fark = PZ_KODLAR.flatMap(kod => farklar(kod, p28.hic.hucre[kod], p28.iki.hucre[kod], { lastPayment: false }));
    const ad = f => f.slice(f.indexOf(" ") + 1, f.indexOf(":"));
    assert.deepEqual(fark.filter(f => !(KODLAR_2028.includes(f.slice(0, 3)) && IZINLI.includes(ad(f)))), [], "izin dışı 2028 farkı");
    assert.deepEqual([...new Set(fark.map(f => f.slice(0, 3)))].sort(), KODLAR_2028, "2028 BİLİNEN FARK hücreleri");
    assert.deepEqual(p28.iki.ozet, p28.hic.ozet, "rapor toplamları 2028");
    assert.deepEqual(p28.iki.mizan, p28.hic.mizan, "Mizan 2028");
  });
});

// 2.5.2 ile devredilmiş dosya (BAŞ MİMAR KARARI: eksiz şüpheli satırı faturasız okunur). Veri v2.5.2'nin GERÇEK koduyla (test/fixtures/p345e-v252/uret.mjs.txt; üretim kaydı v252e.json):
// E1 kart + şüpheli 1.000, E2 kart + fatura + şüpheli 1.500, E3 kart + şüpheli 1.000 → 2.5.2 devrinin eksiz satırları. 2027'de E1 / E2 karta 400, E3 bağlı 1. taksit 400 + iade 400; ikinci devir 31.12.2027.
// BEKLENEN (girdi §1b; ESKİ kod t253-p345c = yeni kod 2027 ekranlarında): 2027 E1 [600·0·0·0·1.000·1.000·600·1.600] ... ; ikinci devrin şüpheli satırları `:1f` (E1 600 · E2 1.100 · E3 600);
// 2028 'Faturasız Alacak' 3.500 (E1 1.000 · E2 1.500 · E3 1.000), Toplam 6.200, Şüpheli 2.300. TABANDA KIRMIZI (t253-p345d): `:1k`, 2028 Faturasız 1.200.
const V252 = path.join(path.dirname(fileURLToPath(import.meta.url)), "fixtures", "p345e-v252");
describe("2.5.3 P345e — 2.5.2 ile devredilmiş dosya: eksiz şüpheli satırı faturasız; ikinci devir parçayı `:1f` yazar (dk-p345d YÜKSEK-3)", () => {
  let side;
  let facts;
  let y27;
  let sonuc;
  let y28;
  let parca;
  let yevmiye;
  const okuE = async (s, ids) => {
    const ay = await must("Alacak Yaşlandırma", s.api.get("/api/workspace/report-center/alacak-yaslandirma"));
    const out = { ozet: Object.fromEntries((ay.summary || []).map(([k, v]) => [k, kurus(v) / 100])) };
    for (const k of ["E1", "E2", "E3"]) {
      const row = ay.rows.find(r => String(r[0]).startsWith(`${k} `));
      const card = await must("cari", s.api.get(`/api/workspace/accounts/${ids[k]}`));
      out[k] = { dilim: dilim(row ? Object.fromEntries(ay.headers.map((h, i) => [h, row[i]])) : null), cari: [tl(card.totals?.balance), tl(card.totals?.overdueDebt)] };
    }
    return out;
  };
  before(async () => {
    facts = JSON.parse(readFileSync(path.join(V252, "v252e.json"), "utf8"));
    const root = mkdtempSync(path.join(tmpdir(), "p345e-v252-"));
    roots.push(root);
    const dataDir = path.join(root, "data");
    mkdirSync(dataDir, { recursive: true });
    writeFileSync(path.join(dataDir, "destekofis.sqlite"), gunzipSync(readFileSync(path.join(V252, "sonrasi.sqlite.gz"))));
    side = await boot({ dataDir, backupDir: path.join(root, "backups"), now: NOW });
    tracked.push(side);
    const ids = facts.ids;
    const item1 = async planId => (await kartOku(side.api, planId)).items.find(i => i.dueDate === "2026-11-20")?.id;
    await must("E1 kart 400", tahsil(side.api, ids.E1kart, 400, "2027-01-03"));
    await must("E2 kart 400", tahsil(side.api, ids.E2kart, 400, "2027-01-03"));
    await must("E3 bağlı 1. taksit 400", tahsil(side.api, ids.E3kart, 400, "2027-01-03", { itemId: await item1(ids.E3kart) }));
    await must("E3 iade 400", iade(side.api, ids.E3kart, 400, "2027-01-04"));
    y27 = await okuE(side, ids);
    // Genel defter (dk-p345d YÜKSEK-3 — üç biçimin EKSİZ olanı; mutant MUT-18): devrin şüpheli açılışı B 128 / A 519 (KG-17 A — kontrol hesabından geçmez).
    const yev = await must("Yevmiye Defteri", side.api.get("/api/workspace/report-center/yevmiye?from=2027-01-01&to=2027-01-01"));
    yevmiye = (yev.rows || yev.data?.rows || []).filter(row => row[1] === "Şüpheli Alacak Devir Açılışı").map(row => [row[3], row[4], row[5]]).sort();
    const later = await restart(side, { now: NOW2 });
    tracked.push(later);
    sonuc = await devirYap(later.api, K2);
    const third = sonuc.job.state === "done" ? await restart(later, { now: NOW2 }) : later;
    if (third !== later) tracked.push(third);
    const kodById = Object.fromEntries(["E1", "E2", "E3"].map(k => [ids[k], k]));
    parca = third.server.app.store.all("SELECT account_id AS a, id, amount, due_date AS vade FROM account_entries WHERE id LIKE 'devir-2027-supheli-%' ORDER BY id").map(r => [kodById[r.a], r.id.replace(/^devir-\d{4}-supheli-[^:]+/, ""), r.amount, r.vade]).sort();
    y28 = await okuE(third, ids);
    console.log("# P345e 2.5.2", JSON.stringify({ facts: facts.satir, y27, durum: sonuc.job.state, parca, y28 }));
  });
  it("ön koşul: dosya 2.5.2'nin gerçek koduyla devredildi; şüpheli satırları EKSİZ", () => {
    assert.equal(facts.kod, "v2.5.2");
    assert.deepEqual(facts.satir.map(([k, id, tutar, vade]) => [k, id, tutar, vade]).sort(), [["E1", "devir-2026-supheli-*", 1000, "2026-10-01"], ["E2", "devir-2026-supheli-*", 1500, "2026-09-01"], ["E3", "devir-2026-supheli-*", 1000, "2026-10-01"]]);
  });
  it("genel defter: eksiz satırın şüpheli açılışı B 128 / A 519 (KG-17 A; kontrol hesabından geçmez) — E1 1.000 · E2 1.500 · E3 1.000 (ELLE: ön koşulun tutarları)", () => {
    assert.deepEqual(yevmiye, [["128", "1.000,00 TL", ""], ["128", "1.000,00 TL", ""], ["128", "1.500,00 TL", ""], ["519", "", "1.000,00 TL"], ["519", "", "1.000,00 TL"], ["519", "", "1.500,00 TL"]]);
  });
  it("2027 ekranları eski kodla aynı (eksiz satır faturasız)", () => {
    assert.deepEqual([y27.E1.dilim, y27.E1.cari], [[600, 0, 0, 0, 1000, 1000, 600, 1600], [1600, 400]], "E1");
    assert.deepEqual([y27.E2.dilim, y27.E2.cari], [[600, 0, 500, 0, 1500, 1500, 1100, 2600], [2600, 900]], "E2");
    assert.deepEqual([y27.E3.dilim, y27.E3.cari], [[1000, 0, 0, 0, 1000, 1000, 600, 2000], [2000, 400]], "E3");
  });
  it("ikinci devir durmaz; şüpheli satırları `:1f` (E1 600 · E2 1.100 · E3 600); 2028 Faturasız 3.500 (E1 1.000 · E2 1.500 · E3 1.000), Toplam 6.200, Şüpheli 2.300", () => {
    assert.equal(sonuc.job.state, "done", JSON.stringify(sonuc.job.nedenler || sonuc.job.error || sonuc.job).slice(0, 1200));
    assert.deepEqual(parca, [["E1", ":1f", 600, "2026-10-01"], ["E2", ":1f", 1100, "2026-09-01"], ["E3", ":1f", 600, "2026-10-01"]]);
    assert.deepEqual([y28.E1.dilim, y28.E1.cari], [[0, 0, 0, 0, 1600, 1000, 600, 1600], [1600, 1000]], "E1 2028");
    assert.deepEqual([y28.E2.dilim, y28.E2.cari], [[0, 0, 0, 0, 2600, 1500, 1100, 2600], [2600, 1500]], "E2 2028");
    assert.deepEqual([y28.E3.dilim, y28.E3.cari], [[0, 0, 0, 0, 2000, 1000, 600, 2000], [2000, 1400]], "E3 2028");
    assert.equal(y28.ozet["Faturasız Alacak (dilimlere dahil)"], 3500);
    assert.equal(y28.ozet.Toplam, 6200);
    assert.equal(y28.ozet["Şüpheli Alacak (dilimlere dahil)"], 2300);
  });
});
