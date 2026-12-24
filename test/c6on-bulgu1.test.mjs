// 2.5.2 Ç6-ÖN — BULGU-1 (dar kontrol docs/devir/2.5.2-DEVAM/dk-c6h45; tasarım docs/erp/C6-HESAP-TASARIM.md §11.2; Ç6-ÖN tasarım notu docs/devir/2.5.2-DEVAM/c6on-tasarim.md):
// Kapsam (donmuş defter) dönemin yılından ÖNCE bitip fiş dönemin İÇİNDEYKEN Gelir Tablosu'nda "Kural Değişikliği Farkı" nedeni YOKTU, Bilanço KALAN ile yazıyordu. Bu durum iki yoldan kurulur:
//   (1) kilit fişin yılının başından önceye geri çekilir (2.5.1 bunu reddetmiyordu; 2.5.2'de S-KLDK-1 = A ile 409) → ilk bölüm, 2.5.1 verisi;
//   (2) SIRADAN dosyada: kilit 31 Aralık'tayken fiş 1 Ocak tarihiyle yazılır, kural sonra bir kez daha değişir → son bölüm (2.5.5 Z4; önceki başlık "yalnız 2.5.1 verisi" diyordu, YANLIŞTI).
// KARAR METNİ (§11.2, AYNEN): "Gelir Tablosu: fiş [a, b] İÇİNDEYSE (a ≤ fiş günü ≤ b; aynı mali yıl) aynı KALAN (yalnız 6 / 7 ve 153
// satırları — tablonun okuduğu hesaplar) … dönemin DIŞINDAYSA … neden AYNEN … Fiş YOKSA (ya da t fişten önce) davranış AYNEN"; "KALAN ≠ 0 → neden KALAN tutarla".
// KÂHİN (koddan türetilmedi): dar kontrol tablosunun sayıları (Yönetim KALAN: kasa 770 +300 / 770.90 −300; pos 602 −1.000 / 602.90 +1.000; stok 600 / 600.90 ±400, 610 / 610.90 ±100;
// elle borç-alacak 770 +700 / 770.90 −700) + "fazla düzeltmenin tersi" (KALAN = 2.5.1'in yazdığı fişin o hesaplardaki satırlarının tersi) + tablo tutarları 2.5.1'in yanıtıyla aynı.
// Veri: 2.5.1'in GERÇEK koduyla (etiket v2.5.1, ayrı kopya — test/fixtures/c6on-veri251.mjs) v2.4.9 fikstürlerinden (c6h-v249; kilit 30.06.2026, bugün 20.10.2026) API'den:
//   KALAN ≠ 0: fiş (01.07.2026) → kilit 31.12.2025; KALAN = 0: aynısı + ikinci fiş (01.01.2026; iki etkin fiş); KOMŞU: fiş → kilit KALDIRILIR.
// Hücreler: dört sınıf × (KALAN ≠ 0, KALAN = 0) × tablo dönemi (fiş içinde: 2026 ve 01.07–20.10.2026; dışında: kilitli eski yıl 2025 ve fişten önceki 01.01–30.06.2026).
// KALAN = 0 ve ham satır boş: BUGÜNKÜ tek işlev kuralı (c6h-kural-farki-fis "GT 2026'da ham neden yoksa bilgi satırı da yok") — neden yok, bilgi yok (tasarım notu §3, BAŞ MİMAR KARARI GEREKİYOR).
// KOMŞU (kilit kaldırılmış + etkin fiş): BEKLENTİ BİLEREK DEĞİŞTİ (2.5.5 S-C6ON-1 = A; iş emri tablo-m 3.6/6): iki tabloda neden = fişin TAMAMININ tersi (Yönetim: rule-diff-over).
// TABAN (t252-c6on-taban) BEKLENEN NEDENLE KIRMIZI: KALAN ≠ 0 hücresinde Gelir Tablosu 2026'da "kural-farki" nedeni yok. Saat sahte ve sabit (ders 13); "bugün"ü okuyan yardımcı ilk
// (ders 22); lisans servisi yok (ders 30); sayılar yanıt gövdesinden ve veri tabanından (ders 3).
import "./fixtures/surec-saati-sabah.mjs";
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { CURRENT, bootVersion } from "./guvenilirlik/surumler.mjs";
import { ESKI, ESKI_VAR, SAAT, kopya, kur251, oku } from "./fixtures/c6on-veri251.mjs";
import { eskiSurumle } from "./fixtures/mali-tablo-255.mjs";
import { loginAdmin, startTestServer } from "./helpers.mjs";
import { balanceSheetOf, incomeStatementOf } from "../server/lib/financial-statements.mjs";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const skip = ESKI_VAR ? false : `${ESKI} etiketi yok`;
const FS = "/api/workspace/financial-statements";
const OKUMA = {
  gt25: `${FS}/income-statement?from=2025-01-01&to=2025-12-31`,
  gt26a: `${FS}/income-statement?from=2026-01-01&to=2026-06-30`,
  gt26: `${FS}/income-statement?from=2026-01-01&to=2026-10-20`,
  gt26b: `${FS}/income-statement?from=2026-07-01&to=2026-10-20`,
  // Fişten (01.07.2026) SONRA başlayan dönem: fiş dönemin DIŞINDA — KALAN yalnız fiş dönem içindeyse (dönem içi süzgeç; tasarım §11.2).
  gt26c: `${FS}/income-statement?from=2026-08-01&to=2026-10-20`,
  bsNow: `${FS}/balance-sheet?date=2026-10-20`,
  bs0630: `${FS}/balance-sheet?date=2026-06-30`,
  bs1231: `${FS}/balance-sheet?date=2025-12-31`,
  plan: "/api/admin/ledger/rule-diff-correction",
};
// Dar kontrol tablosu (Yönetim KALAN; kuruş, borç − alacak) — işaret stokta "fazla düzeltmenin tersi" ile ayrıca denetlenir.
const KAHIN = {
  kasa: [["770", "", 30000], ["770", "770.90", -30000]],
  pos: [["602", "", -100000], ["602", "602.90", 100000]],
  stok: [["600", "", -40000], ["600", "600.90", 40000], ["610", "", 10000], ["610", "610.90", -10000]],
  "elle-borc-alacak": [["770", "", 70000], ["770", "770.90", -70000]],
};
const SINIFLAR = Object.keys(KAHIN);
const tl = minor => {
  const abs = Math.abs(minor);
  return `${minor < 0 ? "−" : ""}${String(Math.floor(abs / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, ".")},${String(abs % 100).padStart(2, "0")} TL`;
};
const metin = ([account, sub, minor]) => `${account}${sub ? ` (${sub})` : ""}: ${tl(minor)}`;
const gtHesap = account => account === "153" || /^[67]/.test(account);
const nedenOf = out => out.kesinDegil.find(row => row.kod === "kural-farki") || null;
/** Neden (kural-farki) ve bilgi dışındaki yanıt — tutarlar 2.5.1 ile aynı olmalı. */
const tutarlar = out => JSON.stringify({ ...out, kesinDegil: out.kesinDegil.filter(row => row.kod !== "kural-farki"), bilgi: undefined });
const data = (okuma, key) => {
  assert.equal(okuma[key].status, 200, `${key}: ${okuma[key].status} ${JSON.stringify(okuma[key].data).slice(0, 300)}`);
  // 2.5.5 tablo-m 3.6: Bilanço'nun yeni nedenleri (KDV mahsubu, onay bekleyen açılış…) ve yalnız metin değişiklikleri karşılaştırmadan ayrılır; onları test/mali-tablo-* tutar.
  return key === "plan" ? okuma[key].data : eskiSurumle(okuma[key].data);
};

async function hucre(sinif, adimlar) {
  const durum = await kur251(sinif, adimlar);
  try {
    const [yeni, eski] = [await oku(CURRENT, durum, OKUMA), await oku(ESKI, durum, OKUMA)];
    return { durum, yeni, eski };
  } finally {
    durum.cleanup();
  }
}

describe("2.5.2 Ç6-ÖN BULGU-1 — kilit fişin yılından önceye geri çekilmiş (2.5.1 verisi): Gelir Tablosu'nun nedeni KALAN ile", { skip }, () => {
  for (const sinif of SINIFLAR) {
    it(`${sinif}: KALAN ≠ 0 — fişi içeren Gelir Tablosu'nda neden KALAN tutarla (Bilanço ve Yönetim ile aynı), dönem dışı ve tutarlar AYNEN`, { timeout: 300_000 }, async () => {
      const { durum, yeni, eski } = await hucre(sinif, ["fis", "kilit:2025-12-31"]);
      assert.deepEqual(yeni.$durum, { lock: "2025-12-31", coverage: "2025-12-31" }, `${sinif}: ön koşul — kilit ve kapsam 31.12.2025 (fiş 01.07.2026 etkin)`);
      assert.equal(durum.fisler.length, 1);
      assert.equal(durum.fisler[0].date, "2026-07-01");
      const beklenen = KAHIN[sinif].map(metin);
      // "fazla düzeltmenin tersi": KALAN = 2.5.1'in yazdığı fişin 2026'da çözülen (6 / 7, 671 / 681 hariç) satırlarının tersi.
      const ters = durum.fisler[0].lines.filter(line => gtHesap(line.account) && !["671", "681"].includes(line.account)).map(line => [line.account, line.sub, line.credit - line.debit]);
      assert.deepEqual(ters.map(metin).sort(), [...beklenen].sort(), `${sinif}: kâhin tablosu = fişin 2026 satırlarının tersi`);
      const plan = data(yeni, "plan");
      // S-SONDA-K1 = A (kullanıcı 04.12.2026): 2025'te fark yokken (pos, stok) fişin TAMAMI fazladır → Yönetim ikinci fiş önermez, Ters Kaydet'e yönlendirir; satır göstermez. Öbür ikisinde KALAN'ı yazar.
      const tamamiFazla = ["pos", "stok"].includes(sinif);
      assert.equal(plan.code, tamamiFazla ? "rule-diff-over" : "", `${sinif}: Yönetim'in yanıtı`);
      assert.deepEqual(plan.lines.filter(line => gtHesap(line.account)).map(line => metin([line.account, line.sub, line.debit - line.credit])), tamamiFazla ? [] : beklenen, `${sinif}: Yönetim'in KALAN'ı = kâhin`);
      const bs = data(yeni, "bsNow");
      assert.deepEqual(nedenOf(bs)?.ayrinti.filter(text => gtHesap(text.slice(0, 3))), beklenen, `${sinif}: Bilanço 20.10.2026 KALAN ile (6 / 7 ve 153 satırları)`);
      assert.equal(bs.toplamlar.farkMinor, 0, `${sinif}: Aktif = Pasif`);
      for (const key of ["gt26", "gt26b"]) {
        const gt = data(yeni, key);
        const neden = nedenOf(gt);
        assert.ok(neden, `${sinif} ${key}: fişi içeren Gelir Tablosu'nda Kural Değişikliği Farkı nedeni yok (BULGU-1) — kesinDegil ${JSON.stringify(gt.kesinDegil.map(row => row.kod))}`);
        assert.deepEqual(neden.ayrinti, beklenen, `${sinif} ${key}: neden KALAN tutarla (Bilanço'nunla aynı hesaplar)`);
        assert.match(neden.aciklama, /Kural Farkı Düzeltme Fişi'yle kapanmamış kısmı/, `${sinif} ${key}: KALAN açıklaması`);
        assert.equal(gt.bilgi, undefined, `${sinif} ${key}: KALAN ≠ 0 iken bilgi satırı yok`);
        assert.equal(tutarlar(gt), tutarlar(data(eski, key)), `${sinif} ${key}: tutarlar (neden / bilgi dışı) 2.5.1 ile AYNI`);
      }
      for (const key of ["gt25", "gt26a", "gt26c"]) assert.deepEqual(data(yeni, key), data(eski, key), `${sinif} ${key}: fişin dönemi dışı — yanıt (neden dahil) 2.5.1 ile AYNEN`);
      for (const key of ["bsNow", "bs0630", "bs1231"]) assert.deepEqual(data(yeni, key), data(eski, key), `${sinif} ${key}: Bilanço 2.5.1 ile BİREBİR`);
    });

    it(`${sinif}: iki etkin fiş — t = 20.10.2026 KALAN = 0 (neden yok, ham neden yokken bilgi de yok); t = 30.06.2026 yalnız ikinci fiş yazılmış → neden aynı t'deki Bilanço'nun KALAN'ı`, { timeout: 300_000 }, async () => {
      const { durum, yeni, eski } = await hucre(sinif, ["fis", "kilit:2025-12-31", "fis"]);
      assert.deepEqual(durum.fisler.map(fis => fis.date), ["2026-07-01", "2026-01-01"], `${sinif}: iki fiş`);
      assert.equal(data(yeni, "plan").code, "rule-diff-nothing", `${sinif}: Yönetim kalan 0`);
      // t = 20.10.2026: iki fiş de yazılmış → KALAN 0 → neden yok; ham neden yokken bilgi satırı da yok (c6h-kural-farki-fis kuralı; BAŞ MİMAR KARARI GEREKİYOR).
      for (const key of ["gt26", "gt26b"]) {
        const gt = data(yeni, key);
        assert.equal(nedenOf(gt), null, `${sinif} ${key}: KALAN 0 → neden yok`);
        assert.equal(gt.bilgi, undefined, `${sinif} ${key}: ham neden yokken bilgi satırı yok`);
        assert.equal(tutarlar(gt), tutarlar(data(eski, key)), `${sinif} ${key}: 2.5.1 ile AYNEN`);
      }
      // t = 30.06.2026 (01.01–30.06.2026): §11.2 "t'deki tablo t'ye kadar yazılmış fişleri içerir" — yalnız ikinci fiş (01.01.2026) dönemin İÇİNDE, birinci (01.07.2026) henüz yok → KALAN ≠ 0
      // (ikinci fişin satırları t'de fazla + 2025 farkının t'de düzeltilmemiş kısmı). KÂHİN: 2.5.1'in AYNI t'deki Bilanço'sunun KALAN'ı (Bilanço yolu değişmedi), 6 / 7 ve 153 satırları.
      const bs0630 = nedenOf(data(eski, "bs0630"))?.ayrinti.filter(text => gtHesap(text.slice(0, 3))) || [];
      assert.ok(bs0630.length, `${sinif}: 2.5.1 Bilanço 30.06.2026 KALAN ile (yalnız ikinci fiş yazılmış)`);
      const gt26a = data(yeni, "gt26a");
      assert.deepEqual(nedenOf(gt26a)?.ayrinti, bs0630, `${sinif} gt26a: fişi (01.01.2026) içeren 01.01–30.06.2026 Gelir Tablosu'nun nedeni = aynı t'deki Bilanço'nun KALAN'ı`);
      assert.equal(tutarlar(gt26a), tutarlar(data(eski, "gt26a")), `${sinif} gt26a: tutarlar 2.5.1 ile AYNI`);
      // Bilanço'da da AYNI tek işlev kuralı: kilitli kısmın (≤ 31.12.2025) ham farkı varsa (kasa, elle: 2025 farkı) bilgi satırı; yoksa (pos, stok) neden de bilgi de yok.
      const ham2025 = Boolean(nedenOf(data(eski, "bs1231")));
      assert.deepEqual(data(yeni, "bsNow").bilgi?.map(row => row.baslik), ham2025 ? ["Kural Farkı Düzeltildi (Fiş 2026-000002, Fiş 2026-000001)"] : undefined, `${sinif}: Bilanço bilgi satırı (ham 2025 farkı ${ham2025})`);
      assert.equal(nedenOf(data(yeni, "bsNow")), null, `${sinif}: Bilanço KALAN 0 → neden yok`);
      for (const key of ["gt25", "bsNow", "bs0630", "bs1231"]) assert.deepEqual(data(yeni, key), data(eski, key), `${sinif} ${key}: 2.5.1 ile AYNEN`);
    });

    it(`${sinif}: KOMŞU — kilit kaldırılmış + etkin fiş (2.5.1 verisi): iki tabloda neden = fişin tersi (M21), tutarlar 2.5.1 ile AYNEN; yeni kodda bu durum kurulamaz (409)`, { timeout: 300_000 }, async () => {
      const { durum, yeni, eski } = await hucre(sinif, ["fis", "kilit:"]);
      assert.deepEqual(yeni.$durum, { lock: "", coverage: "" }, `${sinif}: kilit yok`);
      // S-SONDA-K1 = A: fark yok, etkin fiş var → fişin tamamı fazla; Yönetim yeni fiş önermez, fişi adıyla söyler.
      assert.deepEqual([data(yeni, "plan").code, data(yeni, "plan").lines], ["rule-diff-over", []], `${sinif}: Yönetim kilitsizken fiş önermiyor`);
      const ters = durum.fisler[0].lines.map(line => [line.account, line.sub, line.credit - line.debit]);
      for (const key of ["gt26", "gt26b", "bsNow"]) {
        const neden = nedenOf(data(yeni, key));
        assert.deepEqual([...(neden?.ayrinti || [])].sort(), ters.filter(([account]) => key === "bsNow" || gtHesap(account)).map(metin).sort(), `${sinif} ${key}: fişin tersi`);
        assert.match(neden.aciklama, /^Dönem Kilidi yokken Kural Farkı Düzeltme Fişi \(Fiş 2026-000001\) duruyor; .* Ters Kaydedin\.$/);
        assert.equal(tutarlar(data(yeni, key)), tutarlar(data(eski, key)), `${sinif} ${key}: tutarlar 2.5.1 ile AYNI`);
      }
      for (const key of Object.keys(OKUMA)) if (!["plan", "gt26", "gt26b", "bsNow"].includes(key)) assert.deepEqual(data(yeni, key), data(eski, key), `${sinif} ${key}: 2.5.1 ile AYNEN`);
      assert.equal(durum.fisler.length, 1);
    });
  }

  it("yeni kod: etkin fiş varken kilidi fişin düzelttiği günden önceye almak ve kaldırmak REDDEDİLİR (409 rule-diff-correction-active) — bu yoldan kurulan durum yalnız 2.5.1 verisinde", { timeout: 300_000 }, async () => {
    const durum = await kur251("kasa", ["fis"]);
    try {
      for (const hedef of ["2025-12-31", ""]) {
        const yer = kopya(durum);
        const server = await bootVersion(CURRENT, { dataDir: yer.dataDir, backupDir: yer.backupDir, maxCompanies: 10, now: SAAT, integrityScan: false });
        try {
          await server.app.ledger.snapshots.runPending();
          const api = await server.login();
          const res = await api.put("/api/admin/period-lock", { lockedUntil: hedef, force: true });
          assert.equal(res.status, 409, `hedef '${hedef}': ${res.status} ${JSON.stringify(res.data).slice(0, 300)}`);
          assert.equal(res.data.code, "rule-diff-correction-active");
          assert.equal(server.app.store.get("SELECT value FROM settings WHERE key = 'ledger.lockedUntil'")?.value, "2026-06-30", "kilit yerinde (veri tabanı)");
        } finally {
          await server.close().catch(() => {});
          yer.cleanup();
        }
      }
    } finally {
      durum.cleanup();
    }
  });
});

// ELLE HESAP (koddan değil): 2025'te kasadan 300,00 gider. Donduğu kural 770, güncel kural 770 (770.90) → 2025 gideri aynı, yalnız alt hesap değişti; kapanmış yılın gelir / gider farkı fişte
// önceki dönem hesaplarına düşer: A 671 300 / B 681 300 (01.01.2026). Sonra kural bir kez daha değişir: aynı çıkış gider değil demirbaş (255) olur → olması gereken fiş B 255 300 / A 671 300.
// KALAN = olması gereken − yazılmış = 255 +300 ve 681 −300. Gelir Tablosu yalnız 6 / 7 ve 153'ü okur → tek satır, 681 −300. 2026'nın 70,00'lık gideri donmuş değildir, farka girmez.
describe("2.5.5 Z4 — yıl sonu kilitli SIRADAN dosya: fiş 01.01.2026 tarihli, kapsam 31.12.2025; sonraki kural değişikliği Gelir Tablosu'nun nedeninde de görünür", () => {
  const kural = hedef => entries =>
    entries.map(entry =>
      entry.id.startsWith("cash:") ? { ...entry, lines: entry.lines.map(({ sub, ...line }) => (sub === "770.90" ? { ...line, account: hedef } : sub ? { ...line, sub } : line)) } : entry
    );

  it("fişten sonra neden yok (KALAN 0); kural yeniden değişince Gelir Tablosu 2026 '681: −300,00 TL', Bilanço '255: 300,00 TL' + '681: −300,00 TL'", { timeout: 120_000 }, async () => {
    const rule = { fn: entries => entries };
    const server = await startTestServer({ now: { time: "2026-12-31T12:00:00+03:00", fixed: true }, __testLedgerRule: rule });
    try {
      const api = await loginAdmin(server);
      const must = async (ad, istek) => {
        const res = await istek;
        assert.ok(res.status < 300, `${ad}: ${res.status} ${JSON.stringify(res.data).slice(0, 300)}`);
        return res.data?.data ?? res.data;
      };
      // Tablo ucu ayrı iş parçacığında hesaplar ve kural kancasını görmez → ucun çağırdığı AYNI işlevler, programın kendi veri tabanı ve defteriyle bu süreçte çağrılır.
      const { store, ledger } = server.app;
      const tablo = () => ({
        gt: incomeStatementOf({ store, ledger, from: "2026-01-01", to: "2026-12-31" }),
        bs: balanceSheetOf({ store, ledger, date: "2026-12-31" }),
      });
      await must("kasa açılışı", api.post("/api/workspace/cash/opening", { amount: "20000", date: "2025-01-01" }));
      await must("2025 gideri", api.post("/api/workspace/cash", { kind: "out", amount: "300", description: "Kırtasiye", date: "2025-06-15" }));
      await must("2026 gideri", api.post("/api/workspace/cash", { kind: "out", amount: "70", description: "Kargo", date: "2026-03-15" }));
      // Eski kuralla donmuş dönem: PUT period-lock'un dondurması iş parçacığındadır, test kancasını görmez → aynı işlevin eşzamanlı kipi (devir-d3-kural.test.mjs'teki gibi).
      rule.fn = kural("770");
      server.app.store.tx(() => {
        server.app.context.period.setLock("2025-12-31");
        server.app.ledger.snapshots.freezeSync({ through: "2025-12-31", reason: "test" });
      });
      rule.fn = entries => entries;
      const plan = await must("fiş ön izlemesi", api.get("/api/admin/ledger/rule-diff-correction"));
      assert.deepEqual([plan.date, plan.code, plan.lines.map(line => [line.account, line.debit, line.credit])], ["2026-01-01", "", [["671", 0, 30000], ["681", 30000, 0]]], "ön koşul: yıl sonu kilidinde fiş 1 Ocak tarihlidir, satırları elle hesaptaki gibi");
      await must("fiş", api.post("/api/admin/ledger/rule-diff-correction", { requestId: "c6on-z4-istek-0000000001", digest: plan.digest, confirm: true }));
      assert.equal(server.app.ledger.snapshots.state().coverage, "2025-12-31", "ön koşul: kapsam fişin yılından önce biter");

      const once = tablo();
      assert.deepEqual([nedenOf(once.gt), nedenOf(once.bs)], [null, null], "KALAN 0 → iki tabloda da neden yok");

      rule.fn = kural("255");
      const sonra = tablo();
      assert.deepEqual(nedenOf(sonra.bs)?.ayrinti, ["255: 300,00 TL", "681: −300,00 TL"], "Bilanço KALAN ile");
      assert.deepEqual(nedenOf(sonra.gt)?.ayrinti, ["681: −300,00 TL"], "Gelir Tablosu'nun nedeni Bilanço'nun KALAN'ının 6 / 7 satırı (BULGU-1)");
      assert.equal(sonra.bs.toplamlar.farkMinor, 0, "Aktif = Pasif");
    } finally {
      await server.close();
    }
  });
});
