// 2.5.5 — FATURAYI AŞAN BAĞLI TAHSİLAT, şüpheli müşteride (S-255-19 = A; KULLANICI 24.12.2026, AYNEN: "İade olsun olmasın kaydı alsın; 200 TL öbür faturadan düşsün (500 → 300)").
// Kural: Kapatılacak Fatura'nın açığını aşan kısım bugünkü gibi carinin normal borcundan (120) düşer (S181 = B); normal borç yetmiyorsa kayıt artık reddedilmez, yalnız EKSİK kadarı en eski açık şüpheli
// kayıttan (128) düşer. Kilidin faturaya yazdırmadığı kısım da aynı kuralla (S-255-7). Önceden kabul edilmiş hiçbir kayıt değişmez. Çek / senedin fazlası, 'Normal Cari Hesaba İşle' (S56 = A) ve carinin
// bütün borcunu aşan tahsilat (S193 = C) önceki gibidir. Beklenen sayılar karardan ELLE; fatura Kalan'ları kuyruktan, 128 kayıtlardan, 120 = bakiye − 128.
// DERS 59: aşan kısmı 120'de bırakan → 1, 2, 3, 6, 9, 11 (409) · aşan kısmı normal borç dururken de şüpheliden düşen → 4 (300), 11 (300), 12 (100) ve 2.5.4 verisi (381,48 · 0 · Mutabakat kırmızı) ·
//   son kayıttan düşen → 5 (300 + 150 yerine 50 + 200) · evrakta da uygulayan → çek hücresi (kabul) · yalnız faturanın kendi payını sayan → 1 (500), 3 (500) · tahsilatın tamamını şüpheliden düşen → 3, 8 (0)
//   · S193'ü de kabul eden → RET hücresi
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, describe, it } from "node:test";
import { boot, must } from "./banka-210-ortak.mjs";
import { bootVersion, tagsAvailable } from "./guvenilirlik/surumler.mjs";
import { removeTestDir } from "./helpers.mjs";

const W = "/api/workspace";
const [EKIM, BUGUN] = [gun => `2026-10-${gun}`, "2026-11-05"];
const f = (tutar, gun) => ({ tur: "fatura", tutar, gun: EKIM(gun) });
const supheli = (tutar, gun) => ({ tur: "supheli", tutar, gun: EKIM(gun) });
const iade = (tutar, sira, gun = "05") => ({ tur: "iade", tutar, sira, gun: EKIM(gun) });
const para = (tutar, sira = null, ek = {}) => ({ tur: "para", tutar, sira, ek, gun: BUGUN });
// ad → [adımlar, [bakiye, kayıtların kalanı, faturaların Kalan'ı]]
const KABUL = {
  "1 — iki fatura da şüpheli (kullanıcının örneği): ilkine 800": [[f(600, "01"), f(500, "02"), supheli(1100, "06"), para(800, 0)], [300, [300], [0, 300]]],
  "2 — aynı düzende ikinciye 800": [[f(600, "01"), f(500, "02"), supheli(1100, "06"), para(800, 1)], [300, [300], [300, 0]]],
  "3 — şüpheli yalnız eski faturada: yenisine 800": [[f(500, "01"), f(600, "02"), supheli(500, "06"), para(800, 1)], [300, [300], [300, 0]]],
  "4 — başka normal borcu yetiyor (önceden de kabul; değişmez)": [[f(500, "01"), f(600, "02"), supheli(500, "06"), f(400, "08"), para(800, 1)], [700, [500], [300, 0, 400]]],
  "5 — iki şüpheli kayıt: aşan 250 en eski kayıttan": [[f(300, "01"), supheli(300, "02"), f(200, "03"), supheli(200, "04"), f(600, "05"), para(850, 2)], [250, [50, 200], [50, 200, 0]]],
  "6 — önce bağsız 100, sonra yenisine 700": [[f(500, "01"), f(600, "02"), supheli(500, "06"), para(100), para(700, 1)], [300, [300], [300, 0]]],
  "7 — ilk faturada iade var (önceden de doğru)": [[f(1000, "01"), f(500, "02"), iade(400, 0), supheli(1100, "06"), para(800, 0)], [300, [300], [0, 300]]],
  "8 — tam faturanın açığı kadar (değişmez)": [[f(500, "01"), f(600, "02"), supheli(500, "06"), para(600, 1)], [500, [500], [500, 0]]],
  "10 — faturanın 200'ü şüpheli, normal borç 100 eksik: şüpheliden 200 + 100": [[f(300, "01"), f(600, "02"), supheli(500, "06"), f(400, "08"), para(1100, 1)], [200, [200], [0, 0, 200]]],
  "11 — normal borcu kısmen yetiyor: 100 normalden, eksik 100 şüpheliden": [[f(500, "01"), f(600, "02"), supheli(500, "06"), f(100, "08"), para(800, 1)], [400, [400], [300, 0, 100]]],
  "12 — iade şüpheliden zaten düşmüş: aşan kısım ikinci kez düşmez": [[f(500, "01"), f(600, "02"), supheli(500, "06"), iade(200, 1, "07"), para(600, 1)], [300, [300], [300, 0]]],
  "9 — art arda iki bağlı tahsilat": [[f(600, "01"), f(500, "02"), supheli(1100, "06"), para(700, 0), para(200, 1)], [200, [200], [0, 200]]],
};
const RET = {
  "carinin bütün borcunu aşan (S193 = C)": [para(1300, 1), "doubtful-normal-exceeds", /1\.300,00 TL tahsilatın 500,00 TL'si şüpheli alacaktan düşüyor\).*tahsilat carinin borcundan fazla\. Tutarı 1\.100,00 TL'ye indirin ya da Kapatılacak Fatura bağını kaldırın\./],
  "'Normal Cari Hesaba İşle' işaretli (S56 = A)": [para(800, 1, { doubtfulSkip: true }), "doubtful-normal-exceeds", /“Normal Cari Hesaba İşle” işaretini kaldırın/],
  "çek (S181 = B: evrakın fazlası 120'de kalır)": [{ tur: "cek", tutar: 800, sira: 1, gun: BUGUN }, "ledger-integrity", /Tutarı 600,00 TL'ye indirin ya da Kapatılacak Fatura bağını kaldırın\./],
};

describe("2.5.5 — şüpheli müşteride faturayı aşan bağlı tahsilat (S-255-19 = A)", () => {
  let side;
  let api;
  const cariler = {};
  const ok = (ad, istek) => must(ad, istek);
  const yaz = async (cari, { tur, tutar, sira, gun, ek = {} }) => {
    const satir = more => [{ name: "Mal", qty: tutar / 100, unitPrice: 100, vatRate: 0, ...more }];
    if (tur === "fatura") {
      const { id } = await ok("fatura", api.post(`${W}/invoices`, { kind: "sale", accountId: cari.id, issueDate: gun, lines: satir(), payment: { rest: "open" } }));
      cari.f.push({ id, line: (await ok("oku", api.get(`${W}/invoices/${id}`))).lines[0].id });
    } else if (tur === "supheli") await ok("şüpheli", api.post(`${W}/accounts/${cari.id}/doubtful`, { amount: String(tutar), date: gun, reason: "other" }));
    else if (tur === "iade") await ok("iade", api.post(`${W}/invoices`, { kind: "sale_return", accountId: cari.id, issueDate: gun, originalId: cari.f[sira].id, lines: satir({ originLineId: cari.f[sira].line }), payment: { rest: "open" } }));
    else if (tur === "cek") return api.post(`${W}/cheques`, { direction: "in", instrument: "cheque", amount: String(tutar), issueDate: gun, dueDate: "2026-12-20", accountId: cari.id, serialNo: "BFT-1", invoiceId: cari.f[sira].id });
    else return api.post(`${W}/accounts/${cari.id}/entries`, { kind: "in", amount: String(tutar), method: "cash", date: gun, ...(sira === null ? {} : { invoiceId: cari.f[sira].id }), ...ek, similarOk: true });
    return null;
  };
  const oku = async cari => {
    const { totals } = await ok("cari", api.get(`${W}/accounts/${cari.id}`));
    const { records } = await ok("şüpheli kayıtlar", api.get(`${W}/accounts/${cari.id}/doubtful`));
    const kalanlar = [];
    for (const { id } of cari.f) kalanlar.push((await ok("fatura", api.get(`${W}/invoices/${id}`))).open);
    // Defterin kendisi (yevmiye): 120 = bakiye − 128.
    const defter = { 120: 0, 128: 0 };
    for (const entry of side.server.app.ledger.build()) for (const line of entry.lines || []) if (line.party === cari.id && line.account in defter) defter[line.account] += line.debit - line.credit;
    const kayitlar = records.slice().sort((a, b) => (a.date < b.date ? -1 : 1)).map(row => (row.status === "open" ? row.remainingMinor / 100 : 0));
    const toplam = kayitlar.reduce((sum, value) => sum + value, 0);
    assert.deepEqual([defter[128] / 100, defter[120] / 100], [toplam, totals.balance - toplam], "defter: 128 ve 120");
    return [totals.balance, kayitlar, kalanlar];
  };
  before(async () => {
    side = await boot({ now: () => new Date(`${BUGUN}T09:00:00Z`) });
    api = side.api;
    const taban = [f(500, "01"), f(600, "02"), supheli(500, "06")];
    const hepsi = [...Object.entries(KABUL).map(([ad, [adimlar]]) => [ad, adimlar]), ...Object.keys(RET).map(ad => [ad, taban]), ["düzelt", [f(600, "01"), f(500, "02"), supheli(1100, "06"), para(800, 0)]], ["gecmis", [f(500, "01"), supheli(500, "02"), f(600, "05"), f(400, "06"), { ...para(400, 2), gun: EKIM("20") }]]];
    for (const [ad] of hepsi) cariler[ad] = { id: (await ok("cari", api.post(`${W}/accounts`, { name: ad.slice(0, 60), type: "customer" }))).id, f: [], yanit: [] };
    // Fatura numarası tarih sırası ister: bütün cariler gün gün yazılır.
    const adimlar = hepsi.flatMap(([ad, liste]) => liste.map((adim, sira) => ({ ad, adim, sira }))).sort((a, b) => (a.adim.gun < b.adim.gun ? -1 : a.adim.gun > b.adim.gun ? 1 : 0));
    for (const { ad, adim } of adimlar) {
      const yanit = await yaz(cariler[ad], adim);
      if (yanit) cariler[ad].yanit.push(yanit.status);
    }
  }, { timeout: 120_000 });
  after(() => side.server.close());

  for (const [ad, [, beklenen]] of Object.entries(KABUL)) {
    it(ad, async () => {
      assert.ok(cariler[ad].yanit.every(status => status === 200), `kabul: ${cariler[ad].yanit}`);
      assert.deepEqual(await oku(cariler[ad]), beklenen, "bakiye, kayıtların kalanı, faturaların Kalan'ı");
    });
  }
  for (const [ad, [adim, kod, cumle]] of Object.entries(RET)) {
    it(`RET değişmez: ${ad}`, async () => {
      const yanit = await yaz(cariler[ad], adim);
      assert.deepEqual([yanit.status, yanit.code ?? yanit.data?.code], [409, kod], JSON.stringify(yanit.data).slice(0, 300));
      assert.match(String(yanit.error || yanit.data?.error || JSON.stringify(yanit.data)), cumle);
      assert.deepEqual(await oku(cariler[ad]), [1100, [500], [500, 600]], "hiçbir şey yazılmadı");
    });
  }
  it("BİLİNEN SINIR: geriye tarihli tahsilat, sonraki tahsilat normal borcu azaltmışsa 2.5.4'teki gibi reddedilir (o günün normal borcu yetiyordu)", async () => {
    const cari = cariler.gecmis;
    assert.deepEqual(await oku(cari), [1100, [500], [500, 600, 0]]);
    const yanit = await yaz(cari, { ...para(800, 1), gun: EKIM("10") });
    assert.deepEqual([yanit.status, yanit.code ?? yanit.data?.code], [409, "doubtful-normal-exceeds"]);
    assert.match(String(yanit.error || yanit.data?.error), /\(600,00 TL\) aşıyor; fazlası şüpheli alacaktan düşmek zorunda\. Tutarı 600,00 TL'ye indirin ya da Kapatılacak Fatura bağını kaldırın\./);
  });
  it("düzeltme, silme ve geri yükleme aynı sonucu verir; Mutabakat Testi temiz", async () => {
    const cari = cariler["düzelt"];
    const satir = (await ok("cari", api.get(`${W}/accounts/${cari.id}`))).entries.find(row => row.kind === "in");
    const adres = `${W}/accounts/${cari.id}/entries/${satir.id}`;
    await ok("500 yap", api.put(adres, { amount: "500", invoiceId: cari.f[0].id }));
    assert.deepEqual(await oku(cari), [600, [600], [100, 500]]);
    await ok("900 yap", api.put(adres, { amount: "900", invoiceId: cari.f[0].id }));
    assert.deepEqual(await oku(cari), [200, [200], [0, 200]]);
    await ok("sil", api.del(`${adres}?cashForce=1`));
    assert.deepEqual(await oku(cari), [1100, [1100], [600, 500]]);
    const cop = (await ok("Silinenler", api.get("/api/admin/trash"))).find(row => row.ref === satir.id);
    await ok("geri yükle", api.post("/api/admin/trash/restore", { id: cop.id, cashForce: true }));
    assert.deepEqual(await oku(cari), [200, [200], [0, 200]]);
    const denetim = await ok("Mutabakat Testi", api.get(`${W}/ledger/integrity`));
    assert.equal(denetim.ok, true, JSON.stringify(denetim.checks.filter(row => row.ok === false)).slice(0, 400));
  });
});

// 2.5.4'ün GERÇEK koduyla yazılmış aynı kayıtlar bu kodla açılır: şüpheli kalan, bakiye ve Mutabakat Testi aynı kalır. Kuralı geniş yazan kod: 'aşan' 381,48, 'kesilen' 0; Değersiz yazılmışında Mutabakat kırmızı.
const ESKI = "v2.5.4";
describe(`2.5.5 — ${ESKI} ile yazılmış, faturayı aşan bağlı tahsilat aynı kalır`, { skip: tagsAvailable([ESKI]) ? false : `${ESKI} etiketi yok` }, () => {
  it("şüpheli kalan ve bakiye değişmez, Mutabakat Testi temiz; carilere kayıt girilebilir", async () => {
    const kok = mkdtempSync(path.join(tmpdir(), "bagli-fazla-"));
    const dizin = { dataDir: path.join(kok, "veri"), backupDir: path.join(kok, "yedek"), now: () => new Date("2026-11-05T09:00:00Z"), env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } };
    const oku = async (api, C) => {
      const { totals } = await must("cari", api.get(`${W}/accounts/${C}`));
      const { records } = await must("şüpheli kayıtlar", api.get(`${W}/accounts/${C}/doubtful`));
      return [totals.balance, records.map(row => row.remainingMinor / 100)];
    };
    const temiz = async api => (await must("Mutabakat Testi", api.get(`${W}/ledger/integrity`))).ok;
    const cariler = [];
    const eski = await bootVersion(ESKI, dizin);
    try {
      const api = await eski.login();
      const kayit = (C, kind, amount, date, ek = {}) => must(`${kind} ${amount}`, api.post(`${W}/accounts/${C}/entries`, { kind, amount: String(amount), date, note: `${kind} ${amount}`, ...(kind === "in" ? { method: "cash" } : {}), similarOk: true, ...ek }));
      const kur = async (ad, tutar, gun) => {
        const { id } = await must("cari", api.post(`${W}/accounts`, { name: ad, type: "customer", registeredOn: "2026-09-01" }));
        const fatura = await must("fatura", api.post(`${W}/invoices`, { kind: "sale", accountId: id, issueDate: gun, lines: [{ name: "Mal", qty: 1, unitPrice: tutar, vatRate: 0 }], payment: { rest: "open" } }));
        return { id, fatura: fatura.id };
      };
      const degersiz = async cari => must("Değersiz", api.post(`${W}/accounts/${cari.id}/doubtful/${cari.supheli}/write-off`, { amount: "500", date: "2026-10-15" }));
      const supheliyeAl = async (cari, date) => { cari.supheli = (await must("şüpheli", api.post(`${W}/accounts/${cari.id}/doubtful`, { amount: "500", date, reason: "lawsuit" }))).record.id; };
      const kesilen = [await kur("Kesilen", 600, "2026-09-10"), await kur("Kesilen Değersiz", 600, "2026-09-10")];
      const asan = [await kur("Aşan", 1500, "2026-09-14"), await kur("Aşan Değersiz", 1500, "2026-09-14")];
      for (const cari of kesilen) {
        await kayit(cari.id, "in", 600, "2026-09-20");
        await kayit(cari.id, "debt", 3400, "2026-09-25");
        await supheliyeAl(cari, "2026-09-28");
      }
      for (const cari of asan) await kayit(cari.id, "debt", 3400, "2026-09-12"); // faturadan eski: şüpheli alacak bu borçtadır
      await must("kilit", api.put("/api/admin/period-lock", { lockedUntil: "2026-09-30", force: true }));
      for (const cari of kesilen) await kayit(cari.id, "in", 600, "2026-10-05", { invoiceId: cari.fatura });
      for (const cari of asan) {
        await supheliyeAl(cari, "2026-10-02");
        await kayit(cari.id, "in", 1618.52, "2026-10-05", { invoiceId: cari.fatura });
      }
      await degersiz(kesilen[1]);
      await degersiz(asan[1]);
      for (const cari of [...kesilen, ...asan]) cariler.push([cari.id, await oku(api, cari.id)]);
      assert.equal(await temiz(api), true, "ön koşul");
    } finally {
      await eski.close();
    }
    assert.deepEqual(cariler.map(([, sayilar]) => sayilar), [[2800, [500]], [2300, [0]], [3281.48, [500]], [2781.48, [0]]], "ön koşul: 2.5.4");
    const side = await boot(dizin);
    try {
      for (const [C, sayilar] of cariler) assert.deepEqual(await oku(side.api, C), sayilar);
      assert.equal(await temiz(side.api), true);
      for (const [C] of cariler) await must("yeni borç", side.api.post(`${W}/accounts/${C}/entries`, { kind: "debt", amount: "10", date: "2026-11-05", note: "yeni" }));
      assert.equal(await temiz(side.api), true, "yeni kayıttan sonra");
    } finally {
      await side.server.close();
      removeTestDir(kok);
    }
  }, { timeout: 300_000 });
});
