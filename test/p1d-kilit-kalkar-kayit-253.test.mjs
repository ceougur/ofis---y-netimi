// 2.5.3 P1d — kapsayan Mevcut Borç kartı: kilit kalkınca küçülme iade KAYDINA göre (KS42-4 = A) ve kilit yeniden konunca ilk kilitteki hâl (S-P1C-1 = B).
// Kararlar (AYNEN, girdi docs/devir/2.5.3-DEVAM/p1d-girdi.md §1; 2.5.3 iş listesi D BM-253-SORU-5 / BM-253-SORU-P1C):
//   KS42-4 = A: "kilitliyken yazılmış iade, kilit kalkınca kart iade KAYDINA göre küçülür — Y41-1 (d) AYNEN; kâhin ve kod değişmez".
//   S-P1C-1 = B: "kilit kalkınca kayıtla küçülen kapsayan kart, kilit yeniden aynı / ileri bir güne alınınca ilk kilitteki hâline döner (d71: k1 900, k2 600, k3 900); sonuç kilidin
//   geçmişine bağlı olmaz".
// Kurgular ve beklenen sayılar cari kâhininin elle senaryolarından AYNEN (test/bagimsiz/cari/senaryolar — yalnız OKUNDU; kâhin modeli okunmadı); programın kodundan TÜRETİLMEDİ:
//   (D1) k40-10-c5c-kilit-a-kaldirilir-15-03 (anahtar k1:cari:M:gecikmis — yapım kaydı P1d gerilemesi), (D2) k40-13-c5c-kilit-b-faturadan-once-15-03 (aynı anahtar),
//   (D3) d71-c5c-mahsup-kilit-komsular cari IK (anahtar k3:kart:KIK:toplam — yapım kaydı S-P1C-1), (D4) / (D5) S-P1C-1 = B'nin "aynı / ileri güne" ve "daha erken güne" yolları
//   (d71'in kuralı — k3 = k1 — kilit geçmişinin başka sıralarında; k43-04 kurgusu avanslı tahsilatla).
// DERS 59 — hangi yanlış kod bu testi geçerdi?
//   (D1 / D2) Kartı kilit kalkınca SONDAN keserse (P1c) taksitler 01.02 + 01.03 kalır → 15.03 gecikmiş 600 → kırmızı; kaydı yok sayıp eşit bölerse (3 × 200) gecikmiş 400 → kırmızı;
//        hiç küçültmezse kart 900, 700 tahsilat KABUL (görünen Kalan 600'ü aşar ama sınıf yok) → kırmızı; vade yerine fatura gününe bakan (hepsi gecikmiş) yol 600 → kırmızı.
//        Taksit satırlarının hangisinin gittiği kâhinin anahtarı DEĞİL (elleBeklenen yalnız gecikmiş / Toplam / Kalan / bakiye) — hücre de tutmaz (P1c tabanı 01.03'ü, kayıt 01.02'yi keser;
//        ikisi de 15.03'te gecikmiş 300).
//   (D3) Kilit yeniden konunca kartı küçük bırakan kod (P1c) k3 Toplam 600 → kırmızı; ilk kilitteki taksit satırını geri getirmeyen kod (yalnız Toplam'ı büyüten — son taksite ekleyen)
//        k3 taksit satırları k1'den farklı → kırmızı (kalemler + kart penceresinin tamamı karşılaştırılır).
//   (D4) Kilit kalkıp yeniden kalkınca İKİNCİ kez kesen kod (kayıt silinmeden) kB Toplam 300 → kırmızı; geri büyütmeyi iki kez yapan kod kC 1.200 → kırmızı.
//   (D5) avanslı tahsilatta yeniden konmada bölünmeyi yeniden yapan / Ödenen'i yeniden hesaplayan kod kartın görünümü kilitteki hâlden farklı → kırmızı.
//   Ayırt edemediği: D1 / D2'de 'kaydın taksiti' ile 'kilit kalktığı anda vadesi en önce gelen açık taksit' aynı taksittir (tahsilatsız kart) — D3'te kaydın taksiti t2 (t1 kart seçilmeden alınan
//   parayla kapalı), en önce gelen kendi açığı t1: iki okuma k2'de aynı sayıları verir (Toplam 600, bakiye 300 — elleBeklenen yalnız bunları tutar; taksit satırları elleYok).
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, rmSync } from "node:fs";
import path from "node:path";
import { tmpdir } from "node:os";
import { describe, it } from "node:test";
import { CURRENT, bootVersion } from "./guvenilirlik/surumler.mjs";
import { ADMIN_PASSWORD } from "./helpers.mjs";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const kurus = value => Math.round((Number(value) || 0) * 100);
const tlMetin = k => (k / 100).toFixed(2).replace(".", ",");
const bekle = () => new Promise(resolve => setTimeout(resolve, 15));

// Okuma: kâhin sürücüsünün okuduğu alanlar (kart penceresi totals.total / paid / remaining, taksit satırının paid; cari kartı totals.balance / overdueDebt; fatura kartı open) +
// kalemler (taksit satırları: vade · tutar) + kartTam (kart penceresinin bütün sayıları — S-P1C-1 = B karşılaştırması).
async function oku(api, ids, anahtarlar) {
  const out = {};
  for (const key of anahtarlar) {
    const [, tur, ad, alan] = key.split(":");
    if (key.startsWith("adim:")) out[key] = ids.durum[key.split(":")[1]] ?? "yok";
    else if (tur === "cari") {
      const t = (await api.get(`/api/workspace/accounts/${ids.cari[ad]}`)).data.totals || {};
      out[key] = kurus(alan === "bakiye" ? t.balance : t.overdueDebt);
    } else if (tur === "fatura") out[key] = kurus((await api.get(`/api/workspace/invoices/${ids.fatura[ad]}`)).data.open);
    else if (tur === "kalemler") {
      const d = (await api.get(`/api/workspace/plans/${ids.kart[ad]}`)).data;
      out[key] = (d.items || []).map(item => `${item.dueDate} ${kurus(item.amount)}`).join(" | ");
    } else if (tur === "kartTam") {
      const d = (await api.get(`/api/workspace/plans/${ids.kart[ad]}`)).data;
      const t = d.totals || {};
      out[key] = JSON.stringify({
        toplam: kurus(t.total), odenen: kurus(t.paid), kalan: kurus(t.remaining), iade: kurus(t.returned), durum: d.status,
        taksitler: (d.items || []).map(item => [item.seq, item.dueDate, kurus(item.amount), kurus(item.paid), kurus(item.remaining), item.status || ""]),
      });
    } else if (tur === "kart") {
      const d = (await api.get(`/api/workspace/plans/${ids.kart[ad]}`)).data;
      const m = /^taksit(\d+)$/.exec(alan);
      if (m) {
        const item = (d.items || [])[Number(m[1]) - 1];
        out[key] = item ? kurus(item.paid) : "okunamadı";
      } else out[key] = kurus({ toplam: d.totals?.total, odenen: d.totals?.paid, kalan: d.totals?.remaining }[alan]);
    } else throw new Error(`anahtar bilinmiyor: ${key}`);
  }
  return out;
}

// Senaryo adımları (kâhin dilinin alt kümesi; alanlar senaryo dosyalarındaki gibi). 'kontrol' adımı o ana kadarki durumu okur: beklenenin `<kontrol id>:` önekli anahtarları.
async function kos(api, adimlar, beklenen) {
  const ids = { cari: {}, fatura: {}, satir: {}, kart: {}, durum: {} };
  const got = {};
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
        const f = await ok(a.id, api.post("/api/workspace/invoices", { kind: "sale", accountId: ids.cari[a.cari], issueDate: a.tarih, lines: [{ name: "Hizmet", qty: adet, unitPrice: tlMetin(kurus(a.tutar) / adet), discountRate: 0, vatRate: 0 }], payment: { rest: "open" }, force: true, cashForce: true }));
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
      case "iade":
        ids.fatura[a.ad] = (await ok(a.id, api.post("/api/workspace/invoices", { kind: "sale_return", originalId: ids.fatura[a.fatura], issueDate: a.tarih, lines: [{ originLineId: ids.satir[a.fatura], qty: a.adet }], payment: {}, force: true, cashForce: true }))).id;
        break;
      case "kart_tahsilat": {
        const r = await api.post(`/api/workspace/plans/${ids.kart[a.kayit]}/entries`, { kind: "in", amount: tlMetin(kurus(a.tutar)), date: a.tarih, method: "cash", cashForce: true, similarOk: true, ...(a.fazlasiniAvansYaz ? { overpay: true } : {}) });
        ids.durum[a.id] = r.status >= 200 && r.status < 300 ? "ok" : "ret";
        break;
      }
      case "kontrol":
        Object.assign(got, await oku(api, ids, Object.keys(beklenen).filter(key => key.startsWith(`${a.id}:`))));
        break;
      default:
        throw new Error(`adım bilinmiyor: ${a.islem}`);
    }
  }
  Object.assign(got, await oku(api, ids, Object.keys(beklenen).filter(key => key.startsWith("adim:"))));
  return { ids, got };
}
// esit: [[a, b], …] — iki kontrol noktasında aynı olması gereken anahtarlar (S-P1C-1 = B: "sonuç kilidin geçmişine bağlı olmaz").
const cell = (name, bugun, adimlar, beklenen, esit = []) => it(name, { timeout: 600_000 }, async t => {
  const tmpRoot = process.env.TMPDIR || tmpdir();
  mkdirSync(tmpRoot, { recursive: true });
  const root = mkdtempSync(path.join(tmpRoot, "p1d-kart-"));
  const dirs = { dataDir: path.join(root, "data"), backupDir: path.join(root, "backups") };
  const a = await bootVersion(CURRENT, { ...dirs, now: { time: `${bugun}T09:00:00+03:00` }, integrityScan: false });
  try {
    const api = await a.login();
    const { got } = await kos(api, adimlar, Object.fromEntries([...Object.entries(beklenen), ...esit.flat().map(key => [key, null])]));
    t.diagnostic(JSON.stringify(got));
    const fark = Object.keys(beklenen).filter(key => JSON.stringify(got[key]) !== JSON.stringify(beklenen[key])).map(key => `${key}: program ${JSON.stringify(got[key])} ≠ beklenen ${JSON.stringify(beklenen[key])}`);
    for (const [x, y] of esit) if (got[x] !== got[y]) fark.push(`${x} ≠ ${y}: ${got[x]} | ${got[y]}`);
    assert.deepEqual(fark, [], fark.join("; "));
  } finally {
    await a.close();
    rmSync(root, { recursive: true, force: true });
  }
});

// Ortak kurgu (senaryolarda AYNEN): F 01.12.2026 900 (3 adet), Mevcut Borç kartı 900 (02.12; 3 × 300 — 01.02 / 01.03 / 01.04.2027), Dönem Kilidi 31.12.2026, iade 10.01.2027 tek adet (300).
const cari = ad => ({ id: `c-${ad}`, islem: "cari_ac", ad, isim: `P1d ${ad}` });
const kurgu = (c, f, k) => [cari(c), { id: `f-${f}`, islem: "fatura", ad: f, cari: c, tutar: "900", tarih: "2026-12-01", adet: 3 }, { id: `kt-${k}`, islem: "kart_ac", ad: k, cari: c, tutar: "900", taksit: 3, ilkVade: "2027-02-01", tarih: "2026-12-02" }];
const kilit = (id, tarih) => ({ id, islem: "donem_kilitle", tarih });
const iade = (ad, f, tarih = "2027-01-10") => ({ id: `i-${ad}`, islem: "iade", ad, fatura: f, adet: 1, tarih });
const kontrol = id => ({ id, islem: "kontrol" });

describe("2.5.3 P1d — kilit kalkınca kapsayan kart iade KAYDINA göre küçülür (KS42-4 = A; P1c gerilemesi)", () => {
  for (const [ad, kilit2] of [["k40-10-c5c-kilit-a-kaldirilir-15-03", ""], ["k40-13-c5c-kilit-b-faturadan-once-15-03", "2026-11-30"]]) {
    cell(`(D${kilit2 ? 2 : 1}) ${ad} — cari M: kilit 31.12 → iade 10.01 → kilit ${kilit2 || "kaldırılır"}: kart 600 (iade kaydıyla), 15.03 gecikmiş 300; 700 Taksit Tahsilatı RET`, "2027-03-15",
      [...kurgu("M", "FM", "KM"), kilit("kilit", "2026-12-31"), iade("IM", "FM"), kilit("kilit2", kilit2), { id: "kt-M2", islem: "kart_tahsilat", kayit: "KM", tutar: "700", tarih: "2027-01-20" }, kontrol("k1")],
      {
        "adim:kt-M2:durum": "ret",
        "k1:cari:M:bakiye": 60000, "k1:cari:M:gecikmis": 30000, "k1:kart:KM:toplam": 60000, "k1:kart:KM:kalan": 60000,
      });
  }
});

describe("2.5.3 P1d — kilit yeniden konunca kart ilk kilitteki hâline döner (S-P1C-1 = B)", () => {
  // d71 cari IK (AYNEN): F 01.12 900 (3 adet), kart 900 (02.12), 10.12 kart seçilmeden 300, kilit 31.12, iade 10.01 tek adet; k1 kilitli, k2 kilit kaldırıldı, k3 kilit yeniden 31.12. Bugün 15.01.2027.
  const ik = [...kurgu("IK", "IKF", "KIK"), { id: "ikt", islem: "tahsilat", cari: "IK", tutar: "300", tarih: "2026-12-10" }, kilit("kilit1", "2026-12-31"), iade("IKI", "IKF")];
  cell("(D3) d71-c5c-mahsup-kilit-komsular — cari IK: k1 kart 900 (Ödenen 300, Kalan 300), k2 kilit kaldırıldı 600, k3 kilit yeniden 31.12 → 900 (k1 ile aynı)", "2027-01-15",
    [...ik, kontrol("k1"), kilit("kilit0", ""), kontrol("k2"), kilit("kilit2", "2026-12-31"), kontrol("k3")],
    {
      "k1:kart:KIK:toplam": 90000, "k1:kart:KIK:odenen": 30000, "k1:kart:KIK:kalan": 30000, "k1:cari:IK:bakiye": 30000, "k1:cari:IK:gecikmis": 0,
      "k1:kart:KIK:taksit1": 30000, "k1:kart:KIK:taksit2": 0, "k1:kart:KIK:taksit3": 0,
      "k2:kart:KIK:toplam": 60000, "k2:cari:IK:bakiye": 30000,
      "k3:kart:KIK:toplam": 90000, "k3:kart:KIK:odenen": 30000, "k3:kart:KIK:kalan": 30000, "k3:cari:IK:bakiye": 30000, "k3:cari:IK:gecikmis": 0,
      "k3:kart:KIK:taksit1": 30000, "k3:kart:KIK:taksit2": 0, "k3:kart:KIK:taksit3": 0,
    },
    [["k1:kartTam:KIK", "k3:kartTam:KIK"], ["k1:kalemler:KIK", "k3:kalemler:KIK"]]);
  // Kilit geçmişinin başka sırası: 31.12 → iade → 30.11 (faturadan önce; kart küçülür) → kaldır (ikinci kez KESİLMEZ) → 31.12 (ilk kilitteki hâl) → kaldır (yeniden aynı küçülme).
  // Bugün 15.03.2027 (vadeler 01.02 ve 01.03 geçmiş: kaydın taksiti 01.02 gider → gecikmiş 300; kilitli hâlde iade 01.02'yi kapatır → gecikmiş 300).
  cell("(D4) S-P1C-1 = B — kilit 31.12 → iade → 30.11 → kaldır → 31.12 → kaldır: kA = kB = kD (600, kayıtla), kC = k0 (900); ikinci kez kesilmez, iki kez büyümez", "2027-03-15",
    [...kurgu("G", "FG", "KG"), kilit("kilit", "2026-12-31"), iade("IG", "FG"), kontrol("k0"), kilit("kA", "2026-11-30"), kontrol("kA"), kilit("kB", ""), kontrol("kB"),
      kilit("kC", "2026-12-31"), kontrol("kC"), kilit("kD", ""), kontrol("kD")],
    {
      "k0:kart:KG:toplam": 90000, "k0:kart:KG:kalan": 60000, "k0:cari:G:bakiye": 60000, "k0:cari:G:gecikmis": 30000,
      "kA:kart:KG:toplam": 60000, "kA:kart:KG:kalan": 60000, "kA:cari:G:gecikmis": 30000,
      "kB:kart:KG:toplam": 60000, "kB:cari:G:bakiye": 60000, "kB:cari:G:gecikmis": 30000,
      "kC:kart:KG:toplam": 90000, "kC:kart:KG:kalan": 60000, "kC:cari:G:gecikmis": 30000,
      "kD:kart:KG:toplam": 60000, "kD:cari:G:bakiye": 60000, "kD:cari:G:gecikmis": 30000,
    },
    [["k0:kartTam:KG", "kC:kartTam:KG"], ["k0:kalemler:KG", "kC:kalemler:KG"], ["kA:kartTam:KG", "kB:kartTam:KG"], ["kA:kartTam:KG", "kD:kartTam:KG"], ["kA:kalemler:KG", "kD:kalemler:KG"]]);
  // k43-04 kurgusu + yeniden kilit: avanslı 700 (600 karta, 100 avans; Tahsil Edilen 700) → kilit kalkar (kart 600, KS42-4) → kilit yeniden 31.12 → kart kilitteki hâliyle aynı.
  cell("(D5) k43-04-c5c-ks43-2-avansli-tahsilattan-sonra-kilit-kalkar + yeniden kilit — kL (kilitli) = kY (yeniden 31.12): Toplam 900, Kalan 0, Ödenen 700; kK (kalkık) Toplam 600", "2027-03-02",
    [...kurgu("S1", "FS1", "KS1"), kilit("kilit", "2026-12-31"), iade("IS1", "FS1"), { id: "t-S1", islem: "kart_tahsilat", kayit: "KS1", tutar: "700", tarih: "2027-01-20", fazlasiniAvansYaz: true },
      kontrol("kL"), kilit("kilit0", ""), kontrol("kK"), kilit("kilit2", "2026-12-31"), kontrol("kY")],
    {
      "adim:t-S1:durum": "ok",
      "kL:kart:KS1:toplam": 90000, "kL:kart:KS1:kalan": 0, "kL:kart:KS1:odenen": 70000, "kL:cari:S1:bakiye": -10000, "kL:cari:S1:gecikmis": 0, "kL:fatura:IS1:acik": 0,
      "kK:kart:KS1:toplam": 60000, "kK:kart:KS1:kalan": 0, "kK:kart:KS1:odenen": 70000, "kK:cari:S1:bakiye": -10000, "kK:cari:S1:gecikmis": 0, "kK:fatura:IS1:acik": 0,
      "kY:kart:KS1:toplam": 90000, "kY:kart:KS1:kalan": 0, "kY:kart:KS1:odenen": 70000, "kY:cari:S1:bakiye": -10000, "kY:cari:S1:gecikmis": 0, "kY:fatura:IS1:acik": 0,
    },
    [["kL:kartTam:KS1", "kY:kartTam:KS1"], ["kL:kalemler:KS1", "kY:kalemler:KS1"]]);
  // Yedek / geri yükleme (görev metni madde 2: "geri yükleme (yedek) ile aynı sonucu ver"): d71 IK — k2'de (kilit kalkık, kart kayıtla küçülmüş) yedek alınır; kilit sonra başka günlere
  // oynatılır (31.12 → 30.11), yedek geri yüklenir, program yeniden açılır (açılıştaki kilit işlemi İKİNCİ kez kesmez: kR0 = k2), kilit yeniden 31.12 → kR = k1 (kartın her alanı).
  it("(D6) d71-c5c-mahsup-kilit-komsular cari IK + yedek — k2'de yedek, geri yükle, kilit 31.12: kart k1'deki hâliyle aynı (900); açılışta ikinci kesim yok", { timeout: 600_000 }, async t => {
    const tmpRoot = process.env.TMPDIR || tmpdir();
    mkdirSync(tmpRoot, { recursive: true });
    const root = mkdtempSync(path.join(tmpRoot, "p1d-yedek-"));
    const dirs = { dataDir: path.join(root, "data"), backupDir: path.join(root, "backups") };
    const now = { time: "2027-01-15T09:00:00+03:00" };
    const anahtar = k => [`${k}:kartTam:KIK`, `${k}:kalemler:KIK`, `${k}:kart:KIK:toplam`, `${k}:cari:IK:bakiye`, `${k}:cari:IK:gecikmis`];
    const beklenen = Object.fromEntries(["k1", "k2"].flatMap(anahtar).map(key => [key, null]));
    let ids;
    let got;
    let a = await bootVersion(CURRENT, { ...dirs, now, integrityScan: false });
    try {
      const api = await a.login();
      ({ ids, got } = await kos(api, [...ik, kontrol("k1"), kilit("kilit0", ""), kontrol("k2")], beklenen));
      const yedek = await api.post("/api/admin/backups", { scope: "one", companyId: "sirket-001" });
      assert.ok(yedek.status >= 200 && yedek.status < 300, `yedek: ${yedek.status} ${JSON.stringify(yedek.data).slice(0, 300)}`);
      ids.yedek = yedek.data.backups[0].name;
      await kos(api, [kilit("kx1", "2026-12-31"), kilit("kx2", "2026-11-30")], {});
      const geri = await api.post("/api/admin/backups/restore", { name: ids.yedek, company: "sirket-001", confirm: "001", password: ADMIN_PASSWORD });
      assert.ok(geri.status >= 200 && geri.status < 300, `geri yükle: ${geri.status} ${JSON.stringify(geri.data).slice(0, 300)}`);
    } finally {
      await a.close();
    }
    a = await bootVersion(CURRENT, { ...dirs, now, integrityScan: false });
    try {
      const api = await a.login();
      Object.assign(got, await oku(api, ids, anahtar("kR0")));
      await bekle();
      const k = await api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true });
      assert.ok(k.status >= 200 && k.status < 300, `kilit: ${k.status}`);
      await bekle();
      Object.assign(got, await oku(api, ids, anahtar("kR")));
      t.diagnostic(JSON.stringify(got));
      const fark = [];
      if (got["k1:kart:KIK:toplam"] !== 90000 || got["k2:kart:KIK:toplam"] !== 60000) fark.push(`ön koşul: k1 ${got["k1:kart:KIK:toplam"]} / k2 ${got["k2:kart:KIK:toplam"]}`);
      for (const key of anahtar("kR0")) if (got[key] !== got[key.replace("kR0:", "k2:")]) fark.push(`${key} ≠ k2: ${got[key]} | ${got[key.replace("kR0:", "k2:")]}`);
      for (const key of anahtar("kR")) if (got[key] !== got[key.replace("kR:", "k1:")]) fark.push(`${key} ≠ k1: ${got[key]} | ${got[key.replace("kR:", "k1:")]}`);
      assert.deepEqual(fark, [], fark.join("; "));
    } finally {
      await a.close();
      rmSync(root, { recursive: true, force: true });
    }
  });
});
