// 2.5.5 — ŞÜPHELİ MÜŞTERİDE FATURAYI AŞAN BAĞLI TAHSİLAT 2.5.4'TEKİ GİBİDİR (S181 = B): aşan kısım carinin normal borcundan (120) düşer; normal borç yetmiyorsa kayıt alınmaz ve ne yapılacağı yazılır.
// "Kayıt alınsın, fazlası öbür faturadan düşsün" kolaylığı (S-255-19) bu sürümden ÇIKTI: 2.5.4'te yazılmış, tarihi geriye alınmış tahsilatın şüpheli tutarını değiştiriyordu (500 → 300; Değersiz yazılmışsa Mutabakat
// kırmızı). Kilidin faturaya yazdırmadığı kısım (S-255-7) test/devir-gecmis-255.test.mjs P24 / P25'te. Beklenen sayılar ELLE; fatura Kalan'ları kuyruktan, 128 kayıtlardan, 120 = bakiye − 128.
// Son bölüm: S-255-7'nin 2.5.4 dosyasına etkisi. Tahsilat, 31.12 kilidi ve Şüpheliden Çıkar / Değersiz hangi sırayla yazılmış olursa olsun 2.5.4'te tutan cari yeni kodda da tutar; 2.5.4'te kilitle bozulan cari düzelir.
// DERS 59: aşan kısmı şüpheliden düşen kod → RET hücreleri (200) ve 2.5.4 verisinin 'geriye tarihli' carileri (300, Mutabakat kırmızı) · normal borcu tahsilatın GÜNÜNDEN ölçen → yine onlar.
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
  "4 — başka normal borcu yetiyor (önceden de kabul; değişmez)": [[f(500, "01"), f(600, "02"), supheli(500, "06"), f(400, "08"), para(800, 1)], [700, [500], [300, 0, 400]]],
  "7 — ilk faturada iade var (önceden de doğru)": [[f(1000, "01"), f(500, "02"), iade(400, 0), supheli(1100, "06"), para(800, 0)], [300, [300], [0, 300]]],
  "8 — tam faturanın açığı kadar (değişmez)": [[f(500, "01"), f(600, "02"), supheli(500, "06"), para(600, 1)], [500, [500], [500, 0]]],
  "12 — iade şüpheliden zaten düşmüş: aşan kısım ikinci kez düşmez": [[f(500, "01"), f(600, "02"), supheli(500, "06"), iade(200, 1, "07"), para(600, 1)], [300, [300], [300, 0]]],
};
// Son adımı 2.5.4'teki gibi reddedilenler: ad → [adımlar, son adımdan önceki hâl, önerilen tutar].
const ASAN = {
  "1 — iki fatura da şüpheli: ilkine 800": [[f(600, "01"), f(500, "02"), supheli(1100, "06"), para(800, 0)], [1100, [1100], [600, 500]], "600,00"],
  "2 — aynı düzende ikinciye 800": [[f(600, "01"), f(500, "02"), supheli(1100, "06"), para(800, 1)], [1100, [1100], [600, 500]], "500,00"],
  "3 — şüpheli yalnız eski faturada: yenisine 800": [[f(500, "01"), f(600, "02"), supheli(500, "06"), para(800, 1)], [1100, [500], [500, 600]], "600,00"],
  "11 — normal borcu kısmen yetiyor": [[f(500, "01"), f(600, "02"), supheli(500, "06"), f(100, "08"), para(800, 1)], [1200, [500], [500, 600, 100]], "700,00"],
};
const RET = {
  "carinin bütün borcunu aşan (S193 = C)": [para(1300, 1), "doubtful-normal-exceeds", /şüpheli dışı borç bakiyesini \(600,00 TL\) aşıyor; fazlası şüpheli alacaktan düşmek zorunda\. Tutarı 600,00 TL'ye indirin ya da Kapatılacak Fatura bağını kaldırın\./],
  "'Normal Cari Hesaba İşle' işaretli (S56 = A)": [para(800, 1, { doubtfulSkip: true }), "doubtful-normal-exceeds", /“Normal Cari Hesaba İşle” işaretini kaldırın/],
  "çek (S181 = B: evrakın fazlası 120'de kalır)": [{ tur: "cek", tutar: 800, sira: 1, gun: BUGUN }, "ledger-integrity", /Tutarı 600,00 TL'ye indirin ya da Kapatılacak Fatura bağını kaldırın\./],
};

describe("2.5.5 — şüpheli müşteride faturayı aşan bağlı tahsilat (S181 = B, 2.5.4'teki gibi)", () => {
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
    const hepsi = [...Object.entries(KABUL).map(([ad, [adimlar]]) => [ad, adimlar]), ...Object.keys(RET).map(ad => [ad, taban]), ...Object.entries(ASAN).map(([ad, [adimlar]]) => [ad, adimlar])];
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
  for (const [ad, [, once, tutar]] of Object.entries(ASAN)) {
    it(`RET 2.5.4'teki gibi: ${ad}`, async () => {
      assert.equal(cariler[ad].yanit.at(-1), 409);
      assert.deepEqual(await oku(cariler[ad]), once, "hiçbir şey yazılmadı");
      const [adimlar] = ASAN[ad];
      const yanit = await yaz(cariler[ad], adimlar.at(-1));
      assert.match(String(yanit.error || yanit.data?.error), new RegExp(`fazlası şüpheli alacaktan düşmek zorunda\\. Tutarı ${tutar} TL'ye indirin ya da Kapatılacak Fatura bağını kaldırın\\.`));
      // Cümlenin önerdiği tutar alınır.
      assert.equal((await yaz(cariler[ad], { ...adimlar.at(-1), tutar: Number(tutar.replace(".", "").replace(",", ".")) })).status, 200);
    });
  }
});

// 2.5.4'ün GERÇEK koduyla yazılmış aynı kayıtlar bu kodla açılır: şüpheli kalan, bakiye ve Mutabakat Testi aynı kalır. Kuralı geniş yazan kod: 'aşan' 381,48, 'kesilen' 0, 'geriye tarihli' 300; Değersiz yazılmışında Mutabakat kırmızı.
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
      // Y1 (bağımsız göz, 24.12.2026): 20.10'da girilen, 10.10 tarihli 800 — normal borç 400 tahsilatın gününden sonra doğmuş; 2.5.4 kabul eder. Sonuncusu: tahsilat gününde, Şüpheliye Al geriye tarihli.
      const geri = [await kur("Geriye Tarihli", 600, "2026-10-01"), await kur("Geriye Tarihli Değersiz", 600, "2026-10-01")];
      for (const cari of geri) {
        await kayit(cari.id, "debt", 500, "2026-10-02");
        cari.supheli = (await must("şüpheli", api.post(`${W}/accounts/${cari.id}/doubtful`, { amount: "1100", date: "2026-10-06", reason: "lawsuit" }))).record.id;
        await kayit(cari.id, "debt", 400, "2026-10-20");
        await kayit(cari.id, "in", 800, "2026-10-10", { invoiceId: cari.fatura });
      }
      await must("Değersiz", api.post(`${W}/accounts/${geri[1].id}/doubtful/${geri[1].supheli}/write-off`, { amount: "500", date: "2026-10-20" }));
      await degersiz(kesilen[1]);
      await degersiz(asan[1]);
      for (const cari of [...kesilen, ...asan, ...geri]) cariler.push([cari.id, await oku(api, cari.id)]);
      assert.equal(await temiz(api), true, "ön koşul");
    } finally {
      await eski.close();
    }
    assert.deepEqual(cariler.map(([, sayilar]) => sayilar), [[2800, [500]], [2300, [0]], [3281.48, [500]], [2781.48, [0]], [700, [500]], [200, [0]]], "ön koşul: 2.5.4");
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

// Kilidin faturaya yazdırmadığı kısım (S-255-7) carinin yazılı tutarlarıyla (Şüpheliden Çıkar başlığı, Değersiz satırı) bağdaşmıyorsa o caride 2.5.4'ün hesabı kalır. Kesintiyi her durumda şüpheliden düşen kod:
// ilk dosyada üç cari de kırmızı ("başlığı 500,00 TL, yevmiyedeki çıkarılan 300,00 TL"); kesintiyi hiç düşmeyen kod: ikinci dosyada 510 ve kırmızı (2.5.4'teki hata). Tutarlar cari başına farklı (ders 59).
describe(`2.5.5 — ${ESKI} ile yazılmış, kilitle kesilen bağlı tahsilat: tutan dosya tutar, bozulan düzelir`, { skip: tagsAvailable([ESKI]) ? false : `${ESKI} etiketi yok` }, () => {
  // [ad, eski borç, fatura, iade, 14.01 tarihli bağlı tahsilat (faturanın netinden fazla)]
  const CARI = { cikar: ["Kilitten Sonra Çıkarılan", 500, 1000, 400, 800], geri: ["Geriye Tarihli", 450, 1100, 300, 900], degersiz: ["Değersiz Yazılan", 520, 900, 250, 770], acik: ["Açık Kalan", 510, 950, 350, 780] };
  const oku = async (api, C) => {
    const { totals } = await must("cari", api.get(`${W}/accounts/${C}`));
    const { records } = await must("şüpheli kayıtlar", api.get(`${W}/accounts/${C}/doubtful`));
    return [totals.balance, records.map(row => (row.status === "open" ? row.remainingMinor / 100 : 0))];
  };
  const kirmizi = async api => (await must("Mutabakat Testi", api.get(`${W}/ledger/integrity`))).checks.filter(row => row.ok === false).map(row => `${row.code} ${JSON.stringify(row.sample)}`);
  const satir = (tutar, ek = {}) => [{ name: "Mal", qty: tutar / 10, unitPrice: 10, vatRate: 0, ...ek }];
  /** Dosyayı 2.5.4 yazar (Ekim: borç, iadeli fatura, Şüpheliye Al; sonra `ocak`), aynı dosya yeni kodda açılır. */
  const dene = async (anahtarlar, ocak, { once, sorun, sonra }) => {
    const kok = mkdtempSync(path.join(tmpdir(), "bagli-kilit-"));
    let simdi = "2026-10-01";
    const dizin = { dataDir: path.join(kok, "veri"), backupDir: path.join(kok, "yedek"), now: () => new Date(`${simdi}T09:00:00Z`), env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } };
    const c = {};
    const sayilar = api => Promise.all(anahtarlar.map(anahtar => oku(api, c[anahtar].id)));
    const eski = await bootVersion(ESKI, dizin);
    try {
      const api = await eski.login();
      const kayit = (cari, kind, amount, date, ek = {}) => must(`${kind} ${amount}`, api.post(`${W}/accounts/${cari.id}/entries`, { kind, amount: String(amount), date, note: `${kind} ${amount}`, ...(kind === "in" ? { method: "cash" } : {}), similarOk: true, ...ek }));
      for (const anahtar of anahtarlar) {
        c[anahtar] = { id: (await must("cari", api.post(`${W}/accounts`, { name: CARI[anahtar][0], type: "customer", registeredOn: "2026-09-01" }))).id };
        await kayit(c[anahtar], "debt", CARI[anahtar][1], "2026-10-01");
      }
      simdi = "2026-10-05";
      for (const anahtar of anahtarlar) {
        const [, , fatura, iade] = CARI[anahtar];
        const { id } = await must("fatura", api.post(`${W}/invoices`, { kind: "sale", accountId: c[anahtar].id, issueDate: simdi, lines: satir(fatura), payment: { rest: "open" } }));
        c[anahtar].fatura = id;
        const { lines } = await must("oku", api.get(`${W}/invoices/${id}`));
        await must("iade", api.post(`${W}/invoices`, { kind: "sale_return", accountId: c[anahtar].id, originalId: id, issueDate: simdi, lines: satir(iade, { originLineId: lines[0].id }), payment: { rest: "open" } }));
      }
      simdi = "2026-10-06";
      for (const anahtar of anahtarlar) c[anahtar].supheli = (await must("şüpheli", api.post(`${W}/accounts/${c[anahtar].id}/doubtful`, { amount: String(CARI[anahtar][1]), date: simdi, reason: "lawsuit" }))).record.id;
      await ocak({
        gun: tarih => { simdi = tarih; },
        kilit: () => must("kilit", api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true })),
        tahsilat: anahtar => kayit(c[anahtar], "in", CARI[anahtar][4], "2027-01-14", { invoiceId: c[anahtar].fatura }),
        borc: (anahtar, tutar) => kayit(c[anahtar], "debt", tutar, simdi),
        cikar: anahtar => must("Şüpheliden Çıkar", api.post(`${W}/accounts/${c[anahtar].id}/doubtful/${c[anahtar].supheli}/release`, { date: simdi })),
        degersiz: (anahtar, tutar) => must("Değersiz", api.post(`${W}/accounts/${c[anahtar].id}/doubtful/${c[anahtar].supheli}/write-off`, { amount: String(tutar), date: simdi })),
      });
      assert.deepEqual(await sayilar(api), once, "ön koşul: 2.5.4'ün sayıları");
      const bulunan = await kirmizi(api);
      if (sorun) assert.match(bulunan.join(" | "), sorun, "ön koşul: 2.5.4 kırmızı");
      else assert.deepEqual(bulunan, [], "ön koşul: 2.5.4 yeşil");
    } finally {
      await eski.close();
    }
    const side = await boot(dizin);
    try {
      assert.deepEqual(await kirmizi(side.api), [], "Mutabakat Testi");
      assert.deepEqual(await sayilar(side.api), sonra);
      for (const { id } of Object.values(c)) await must("yeni borç", side.api.post(`${W}/accounts/${id}/entries`, { kind: "debt", amount: "10", date: simdi, note: "yeni" }));
      assert.deepEqual(await kirmizi(side.api), [], "yeni kayıttan sonra");
    } finally {
      await side.server.close();
      removeTestDir(kok);
    }
  };

  it("kilitten sonra Şüpheliden Çıkarılan, geriye tarihli tahsilat yazılan ve Değersiz yazılan cari: 2.5.4'te tutuyordu, tutmayı sürdürür", () =>
    dene(["cikar", "geri", "degersiz"], async is => {
      is.gun("2027-01-14");
      await is.tahsilat("cikar");
      is.gun("2027-01-20");
      await is.kilit();
      is.gun("2027-01-21");
      await is.cikar("cikar");
      await is.cikar("geri");
      await is.degersiz("degersiz", 520);
      is.gun("2027-01-22");
      await is.borc("degersiz", 330);
      await is.tahsilat("geri");
      await is.tahsilat("degersiz");
    }, { once: [[300, [0]], [350, [0]], [210, [0]]], sorun: null, sonra: [[300, [0]], [350, [0]], [210, [0]]] }), { timeout: 300_000 });

  it("tahsilattan sonra yalnız kilitlenen cari: 2.5.4'te davalık tutar 510'a geri çıkıyordu, 330 olur", () =>
    dene(["acik"], async is => {
      is.gun("2027-01-14");
      await is.tahsilat("acik");
      is.gun("2027-01-20");
      await is.kilit();
    }, { once: [[330, [510]]], sorun: /^doubtful:balance \["Açık Kalan: 120 = -180\.00/, sonra: [[330, [330]]] }), { timeout: 300_000 });
});

// S-255-33 = A (kullanıcı 24.12.2026; "FATURA NEYSE O YAZILSIN"): Dönem Kilidi yürürlükteyken seçilen faturanın kalanından fazlası ALINMAZ, 2.5.4'ün cümlesi yol gösterir. Kilitten önce yazılmış kayıt
// (S-255-7) dokunulmadan kaydedilir, silinip geri yüklenir, ama BÜYÜTÜLEMEZ. Yanlış kod: kilitten sonra alan (nakitte 200, çekte 200) · eskisini de reddeden (dokunmadan kaydet 409) · artışı alan (900).
describe("2.5.5 — Dönem Kilidi'nden sonra davalık müşteride faturanın kalanından fazla tahsilat alınmaz (S-255-33 = A)", () => {
  let side;
  let api;
  let simdi = "2026-10-01";
  const C = {};
  const satir = (tutar, ek = {}) => [{ name: "Mal", qty: tutar / 10, unitPrice: 10, vatRate: 0, ...ek }];
  const oku = async ad => {
    const { totals } = await must("cari", api.get(`${W}/accounts/${C[ad].id}`));
    const { records } = await must("şüpheli kayıtlar", api.get(`${W}/accounts/${C[ad].id}/doubtful`));
    const { ok } = await must("Mutabakat Testi", api.get(`${W}/ledger/integrity`));
    return [totals.balance, records.reduce((sum, row) => sum + (row.status === "open" ? row.remainingMinor / 100 : 0), 0), ok];
  };
  const tahsilat = (ad, tutar) => api.post(`${W}/accounts/${C[ad].id}/entries`, { kind: "in", amount: String(tutar), method: "cash", date: simdi, note: "ilk", invoiceId: C[ad].fatura, similarOk: true });
  const ret = (yanit, kod, tutar) => {
    assert.deepEqual([yanit.status, yanit.code ?? yanit.data?.code], [409, kod], JSON.stringify(yanit.data).slice(0, 300));
    assert.match(String(yanit.error || yanit.data?.error), new RegExp(`Tutarı ${tutar} TL'ye indirin ya da Kapatılacak Fatura bağını kaldırın\\.`));
  };
  before(async () => {
    side = await boot({ now: () => new Date(`${simdi}T09:00:00Z`) });
    api = side.api;
    for (const ad of ["nakit", "cek", "once"]) {
      C[ad] = { id: (await must("cari", api.post(`${W}/accounts`, { name: `Kilit ${ad}`, type: "customer", registeredOn: "2026-09-01" }))).id };
      await must("borç", api.post(`${W}/accounts/${C[ad].id}/entries`, { kind: "debt", amount: "500", date: simdi, note: "eski borç" }));
    }
    simdi = "2026-10-05";
    for (const cari of Object.values(C)) {
      cari.fatura = (await must("fatura", api.post(`${W}/invoices`, { kind: "sale", accountId: cari.id, issueDate: simdi, lines: satir(1000), payment: { rest: "open" } }))).id;
      const { lines } = await must("oku", api.get(`${W}/invoices/${cari.fatura}`));
      await must("iade", api.post(`${W}/invoices`, { kind: "sale_return", accountId: cari.id, originalId: cari.fatura, issueDate: simdi, lines: satir(400, { originLineId: lines[0].id }), payment: { rest: "open" } }));
    }
    simdi = "2026-10-06";
    for (const cari of Object.values(C)) await must("şüpheli", api.post(`${W}/accounts/${cari.id}/doubtful`, { amount: "500", date: simdi, reason: "lawsuit" }));
    simdi = "2027-01-14";
    C.once.kayit = (await must("kilitten önce 800", tahsilat("once", 800))).entry?.id;
    C.once.kayit ||= (await must("cari", api.get(`${W}/accounts/${C.once.id}`))).entries.find(row => row.kind === "in").id;
    simdi = "2027-01-20";
    await must("kilit", api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true }));
  }, { timeout: 120_000 });
  after(() => side.server.close());

  it("nakit 800: alınmaz, 600 önerilir; 600 faturaya + 200 faturasız alınır", async () => {
    ret(await tahsilat("nakit", 800), "doubtful-normal-exceeds", "600,00");
    assert.deepEqual(await oku("nakit"), [1100, 500, true], "hiçbir şey yazılmadı");
    await must("600 faturaya", tahsilat("nakit", 600));
    await must("200 faturasız", api.post(`${W}/accounts/${C.nakit.id}/entries`, { kind: "in", amount: "200", method: "cash", date: simdi, similarOk: true }));
    assert.deepEqual(await oku("nakit"), [300, 300, true]);
  });

  it("çek 800: alınmaz, 600 önerilir", async () => {
    ret(await api.post(`${W}/cheques`, { direction: "in", instrument: "cheque", amount: "800", issueDate: simdi, dueDate: "2027-03-20", accountId: C.cek.id, serialNo: "KLT-1", invoiceId: C.cek.fatura }), "ledger-integrity", "600,00");
    assert.deepEqual(await oku("cek"), [1100, 500, true], "hiçbir şey yazılmadı");
  });

  it("kilitten önce yazılmış 800: dokunmadan kaydedilir, silinip geri yüklenir; büyütülemez", async () => {
    const adres = `${W}/accounts/${C.once.id}/entries/${C.once.kayit}`;
    const govde = (tutar, note) => ({ kind: "in", amount: String(tutar), method: "cash", date: "2027-01-14", note, invoiceId: C.once.fatura, similarOk: true });
    assert.deepEqual(await oku("once"), [300, 300, true], "kilitlenince bozulmadı");
    await must("dokunmadan kaydet", api.put(adres, govde(800, "ilk")));
    await must("yalnız açıklama", api.put(adres, govde(800, "açıklama")));
    assert.deepEqual(await oku("once"), [300, 300, true]);
    ret(await api.put(adres, govde(900, "açıklama")), "doubtful-normal-exceeds", "800,00");
    assert.deepEqual(await oku("once"), [300, 300, true], "artış yazılmadı");
    await must("sil", api.del(adres));
    assert.deepEqual(await oku("once"), [1100, 500, true]);
    const silinenler = await must("Silinenler", api.get("/api/admin/trash"));
    await must("geri yükle", api.post("/api/admin/trash/restore", { id: silinenler[0].id }));
    assert.deepEqual(await oku("once"), [300, 300, true], "geri yüklenince aynı");
  });
});
