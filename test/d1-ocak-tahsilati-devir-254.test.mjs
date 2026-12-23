// 2.5.4 D1 tur 2 (dar kontrol dk-d1: YÜKSEK-1, ORTA-1; C ve D ana oturumun bulgusu, 23.12.2026). Dört aile, hepsinde devirli dosya = devirsiz dosya (S-KD3-3 = a):
//   A) TAMAMI şüpheliye alınmış faturaya, devir yapılmadan önce Ocak'ta bağlanmış tahsilat. D1'in ilk hâlinde devir (ve Devri Yenile) bütün şirkette "Devir Denetimi Tutmadı" diye duruyordu: 128 100,00 eksik,
//      120 100,00 fazla düşüyordu. Yayımlanmış 2.5.3 aynı veriyi devrediyordu.
//   B) Şüpheliye alınmış faturasız borcun (Borç Yaz) ileri vadesi: devir satırına vade yerine hareket gününü yazıyordu; yeni yılda borç, vadesi önce gelen faturanın önüne geçiyor, tahsilat faturayı kapatmıyordu.
//   C) Devirden önce Ocak'ta şüpheliye alınmış cari + eski yılın faturasına bağlı Ocak tahsilatı. Yayımlanmış 2.5.3'te de devir "Devir Denetimi Tutmadı" diye duruyordu: devirli dosyada bağlı tahsilat 128'den hiç düşmüyordu.
//   D) Aynısı devirden SONRA: 2.5.3 tahsilatı "Normal cari hesaba işlenecek tahsilat … aşıyor" diye reddediyor (alacağın tamamı şüpheliyken) ya da 128'i hiç düşürmüyordu (bir kısmı şüpheliyken).
// KÂHİN (ders 5): devredilmeyen ve KİLİTLENMEYEN ikiz (31.12 kilidi borç sırasını dondurur — bu testin konusu olan farkı gizler); beklenen sayılar ayrıca ELLE: bağlı tahsilat kendi faturasına, bağsız para en eski
// vadeye, şüpheli pay en eski borçtan; bağlı tahsilatın şüpheliden düşen kısmı faturanın o anki şüpheli payı (S25 / S14).
// Taban (A): X 900 (vade 28.12.2026) · Y 600 (vade 01.03.2027) · 02.12'de bağsız 500 · 20.12'de şüpheliye. 31.12'de X'in 400'ü, Y'nin 600'ü açık.
// DERS 59 — hangi yanlış kod bu testi geçerdi? Bağı her zaman bırakan (D1'in ilk hâli): A1, A2, A3, A6, A8, A9, A10, A13, A14; bağı her zaman koparan (2.5.3): "bağın biçimi" (A4, A7, A11);
//   C / D'yi yalnız anahtarı düzelten kod: C2, C3, C8, C9 (bağ açığa sığmıyor); sığmayan her bağı koparan: "bağın biçimi" C6; bağsız düşecek tutar başka olsa da koparan: "bağın biçimi" A16; kart payını iki kez sayan: D5.
//   açığı bağların toplamıyla karşılaştırıp hepsini koparan: A6 (ilk bağ kalır); kısmen şüpheliyi de koparan: A5 (128 aynı, bağ kalemde durmalı); payı hareket günüyle dizen: B1–B4; hareket gününü yitiren: B "yaşlandırma" ve ikinci devir;
//   payları şüpheli kayıtlara vade yerine hareket günü sırasıyla bölüştüren: B7, A17 (devir durur); eşit vadede her zaman faturayı öne alan: B8.
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { before, describe, it } from "node:test";
import { boot } from "./banka-210-ortak.mjs";
import { bitir, oturum, read, yenileBaslat } from "./fixtures/d4c2-yenile-ortak.mjs";
import { liveOf } from "./fixtures/devir-d4c1-ortak.mjs";
import { islemler, saat } from "./fixtures/para-254-ortak.mjs";
import { DEVIR, OKUMA, alis, bankaAc, borc, cariler, cek, devret, fatura, havale, iade, kart, okunan, siraliAdimlar, supheli, tahsilat, yuru } from "./fixtures/supheli-devir-254-ortak.mjs";
import { bootVersion, tagsAvailable } from "./guvenilirlik/surumler.mjs";
import { removeTestDir } from "./helpers.mjs";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const DEVIR2 = "2028-01-05";
const OKUMA2 = "2028-01-20";

const X = fatura("X", 900, "2026-08-11", "2026-12-28");
const Y = fatura("Y", 600, "2026-08-26", "2027-03-01");
const taban = [X, Y, tahsilat(500, "2026-12-02")];
const supheliCikar = gun => [gun, async (p, o) => {
  const { records } = await p.ok("şüpheli kayıtlar", p.api.get(p.w(`accounts/${o.C}/doubtful`)));
  await p.ok("Şüpheliden Çıkar", p.api.post(p.w(`accounts/${o.C}/doubtful/${records[0].id}/release`), { date: gun, reason: "ödeyecek", note: "ödeyecek" }));
}];
const [eskiKart, X1000] = [kart(500, "2026-04-05", "2026-10-01"), fatura("X", 1000, "2026-03-10", "2027-02-01")];
const ikiKayit = [supheli(800), supheli(1000, "2026-12-22"), tahsilat(100, "2027-01-03", "X"), supheliCikar("2027-01-12")];
// Hücreler: { ad, adimlar, beklenen: { fatura: Kalan'lar, bakiye, supheli (128) } } — TL; 120 = bakiye − 128.
const HUCRELER = {
  A1: { ad: "tamamı (1.000) şüpheli; Ocak'ta X'e 500: 100'ü Y'ye kayar, 500'ün tamamı 128'den", adimlar: [...taban, supheli(1000), tahsilat(500, "2027-01-03", "X")], beklenen: { fatura: { Y: 500 }, bakiye: 500, supheli: 500 } },
  A2: { ad: "500'ü şüpheli (X'in tamamı + Y'nin 100'ü); Ocak'ta X'e 500", adimlar: [...taban, supheli(500), tahsilat(500, "2027-01-03", "X")], beklenen: { fatura: { Y: 500 }, bakiye: 500, supheli: 0 } },
  A3: { ad: "bağsız para yerine 300'lük alış faturası; 1.200 şüpheli; Ocak'ta X'e 700", adimlar: [X, Y, alis(300, "2026-10-16"), supheli(1200), tahsilat(700, "2027-01-03", "X")], beklenen: { fatura: { Y: 500 }, bakiye: 500, supheli: 500 }, devirsizFatura: { X: 200, Y: 600 } },
  A4: { ad: "Ocak'ta X'e 400 = 31.12 açığı: hiçbir para kaymaz", adimlar: [...taban, supheli(1000), tahsilat(400, "2027-01-03", "X")], beklenen: { fatura: { Y: 600 }, bakiye: 600, supheli: 600 } },
  A5: { ad: "X'in yalnız 200'ü şüpheli; Ocak'ta X'e 500: 200'ü 128'den, 300'ü 120'den", adimlar: [...taban, supheli(200), tahsilat(500, "2027-01-03", "X")], beklenen: { fatura: { Y: 500 }, bakiye: 500, supheli: 0 } },
  A6: { ad: "Ocak'ta X'e iki kez 300", adimlar: [...taban, supheli(1000), tahsilat(300, "2027-01-03", "X"), tahsilat(300, "2027-01-04", "X")], beklenen: { fatura: { Y: 400 }, bakiye: 400, supheli: 400 } },
  A7: { ad: "şüpheli kayıt yok; Ocak'ta X'e 500", adimlar: [...taban, tahsilat(500, "2027-01-03", "X")], beklenen: { fatura: { Y: 500 }, bakiye: 500, supheli: 0 } },
  A8: { ad: "Ocak'ta X'e 500, ardından X'e 300", adimlar: [...taban, supheli(1000), tahsilat(500, "2027-01-03", "X"), tahsilat(300, "2027-01-04", "X")], beklenen: { fatura: { Y: 200 }, bakiye: 200, supheli: 200 } },
  A9: { ad: "Ocak'ta X'e 500 ve Y'ye 100", adimlar: [...taban, supheli(1000), tahsilat(500, "2027-01-03", "X"), tahsilat(100, "2027-01-04", "Y")], beklenen: { fatura: { Y: 400 }, bakiye: 400, supheli: 400 } },
  A10: { ad: "iki şüpheli kayıt (600 + 400); Ocak'ta önce bağsız 200, sonra X'e 500", adimlar: [...taban, supheli(600), supheli(400, "2026-12-22"), tahsilat(200, "2027-01-02"), tahsilat(500, "2027-01-03", "X")], beklenen: { fatura: { Y: 300 }, bakiye: 300, supheli: 300 } },
  A11: { ad: "400'ü şüpheli (tam X); Ocak'ta X'e 300", adimlar: [...taban, supheli(400), tahsilat(300, "2027-01-03", "X")], beklenen: { fatura: { X: 100, Y: 600 }, bakiye: 700, supheli: 100 } },
  A12: { ad: "Ocak'ta X'e 200 iade ve 300 tahsilat", adimlar: [...taban, supheli(1000), iade("X", 200, "2027-01-03"), tahsilat(300, "2027-01-04", "X")], beklenen: { fatura: { Y: 500 }, bakiye: 500, supheli: 500 } },
  A13: { ad: "Ocak'ta X'e bağlı 500'lük çek", adimlar: [...taban, supheli(1000), cek(500, "2027-01-03", "X")], beklenen: { fatura: { Y: 500 }, bakiye: 500, supheli: 500 } },
  A14: { ad: "Ocak'ta X'e 500; devirden sonra Y'ye 300", adimlar: [...taban, supheli(1000), tahsilat(500, "2027-01-03", "X"), tahsilat(300, "2027-01-08", "Y")], beklenen: { fatura: { Y: 200 }, bakiye: 200, supheli: 200 } },
  A15: { ad: "Ocak'ta X'e bağlı 500'lük havale", adimlar: [...taban, supheli(1000), havale(500, "2027-01-03", "X")], beklenen: { fatura: { Y: 500 }, bakiye: 500, supheli: 500 } },
  A16: { ad: "gerçek fazla ödeme: 300'lük X'e Ocak'ta 500 (300'ü 128'den; bağsız olsa 500'ü düşerdi), aynı gün bağsız 700; bağ kalemde durur", adimlar: [fatura("X", 300, "2026-06-01", "2026-07-01"), fatura("Y", 1000, "2026-06-15", "2026-08-01"), tahsilat(200, "2026-12-02"), supheli(800), tahsilat(500, "2027-01-03", "X"), tahsilat(700, "2027-01-03")], beklenen: { fatura: {}, bakiye: -100, supheli: 0 } },
  A17: { ad: "X ile AYNI vadeli Borç Yaz; 900 şüpheli (X 200 + borcun 700'ü); Ocak'ta X'e 100 iade ve 100 tahsilat: ikisi de 128'den", adimlar: [fatura("Y", 900, "2026-04-10", "2026-12-22"), fatura("X", 200, "2026-10-10", "2026-12-15"), borc(800, "2026-11-16", "2026-12-15"), supheli(900), iade("X", 100, "2027-01-03"), tahsilat(100, "2027-01-04", "X")], beklenen: { fatura: { Y: 900 }, bakiye: 1700, supheli: 700 } },
  // B) Fatura 500 (18.08, 300 peşin, vade 01.10.2026) · Borç Yaz 900 (08.06, vade 01.02.2027).
  B1: { ad: "tamamı (1.100) şüpheli; devirden sonra 700: önce fatura", adimlar: [fatura("X", 500, "2026-08-18", "2026-10-01", 300), borc(900, "2026-06-08", "2027-02-01"), supheli(1100), tahsilat(700, "2027-01-12")], beklenen: { fatura: {}, bakiye: 400, supheli: 400 } },
  B2: { ad: "B1 + devirden sonra faturaya 100 iade", adimlar: [fatura("X", 500, "2026-08-18", "2026-10-01", 300), borc(900, "2026-06-08", "2027-02-01"), supheli(1100), iade("X", 100, "2027-01-10"), tahsilat(700, "2027-01-12")], beklenen: { fatura: {}, bakiye: 300, supheli: 300 } },
  B3: { ad: "500'ü şüpheli; devirden sonra 300", adimlar: [fatura("X", 500, "2026-08-18", "2026-10-01", 300), borc(900, "2026-06-08", "2027-02-01"), supheli(500), tahsilat(300, "2027-01-12")], beklenen: { fatura: {}, bakiye: 800, supheli: 200 } },
  B4: { ad: "tamamı şüpheli; devirden sonra Şüpheliden Çıkar", adimlar: [fatura("X", 500, "2026-08-18", "2026-10-01", 300), borc(900, "2026-06-08", "2027-02-01"), supheli(1100), supheliCikar("2027-01-12")], beklenen: { fatura: { X: 200 }, bakiye: 1100, supheli: 0 } },
  B5: { ad: "tamamı şüpheli, yeni yılda hareket yok", adimlar: [fatura("X", 500, "2026-08-18", "2026-10-01", 300), borc(900, "2026-06-08", "2027-02-01"), supheli(1100)], beklenen: { fatura: { X: 200 }, bakiye: 1100, supheli: 1100 } },
  B6: { ad: "aynı gün yazılmış, vadeleri ayrı iki borç: 550 tahsilattan sonra Şüpheliden Çıkar", adimlar: [fatura("X", 500, "2026-08-18", "2026-10-01", 300), borc(300, "2026-06-08", "2027-02-01"), borc(400, "2026-06-08", "2027-04-01"), supheli(900), tahsilat(550, "2027-01-12"), supheliCikar("2027-01-13")], beklenen: { fatura: {}, bakiye: 350, supheli: 0 } },
  // Kart 500 (vadeleri geçmiş) · X 1.000 ve Borç Yaz 300 AYNI vadeli (01.02.2027): hangisi önce yazılmışsa ilk kaydın (800) kalan 300'ü odur; X'e bağlı 100 X'i tutan kaydı düşürür, sonra ilk kayıt çıkarılır.
  B7: { ad: "iki kayıt (800 + 1.000), X önce yazılmış: Ocak'ta X'e 100 ilk kayıttan düşer; Şüpheliden Çıkar 700", adimlar: [eskiKart, X1000, borc(300, "2026-05-12", "2027-02-01"), ...ikiKayit], beklenen: { fatura: { X: 900 }, bakiye: 1700, supheli: 1000 } },
  B8: { ad: "aynısı, Borç Yaz önce yazılmış: 100 ikinci kayıttan düşer; Şüpheliden Çıkar 800", adimlar: [eskiKart, X1000, borc(300, "2026-03-01", "2027-02-01"), ...ikiKayit], beklenen: { fatura: { X: 900 }, bakiye: 1700, supheli: 900 } },
  // C) Şüpheli kayıt devirden önce, Ocak'ta.
  C1: { ad: "03.01'de tamamı (1.000) şüpheli, 04.01'de X'e 300", adimlar: [...taban, supheli(1000, "2027-01-03"), tahsilat(300, "2027-01-04", "X")], beklenen: { fatura: { X: 100, Y: 600 }, bakiye: 700, supheli: 700 } },
  C2: { ad: "03.01'de tamamı şüpheli, 04.01'de X'e 500: 100'ü Y'ye kayar, 500'ün tamamı 128'den", adimlar: [...taban, supheli(1000, "2027-01-03"), tahsilat(500, "2027-01-04", "X")], beklenen: { fatura: { Y: 500 }, bakiye: 500, supheli: 500 } },
  C3: { ad: "02.01'de X'e 100, 03.01'de kalan 900 şüpheli, 04.01'de X'e 500", adimlar: [...taban, tahsilat(100, "2027-01-02", "X"), supheli(900, "2027-01-03"), tahsilat(500, "2027-01-04", "X")], beklenen: { fatura: { Y: 400 }, bakiye: 400, supheli: 400 } },
  C4: { ad: "tek fatura, bağsız para yok: 03.01'de tamamı şüpheli, 04.01'de X'e 300", adimlar: [X, supheli(900, "2027-01-03"), tahsilat(300, "2027-01-04", "X")], beklenen: { fatura: { X: 600 }, bakiye: 600, supheli: 600 } },
  C5: { ad: "03.01'de 400'ü şüpheli (tam X), 04.01'de X'e 300", adimlar: [...taban, supheli(400, "2027-01-03"), tahsilat(300, "2027-01-04", "X")], beklenen: { fatura: { X: 100, Y: 600 }, bakiye: 700, supheli: 100 } },
  C6: { ad: "03.01'de 400'ü şüpheli, 04.01'de X'e 500: 400'ü 128'den, 100'ü 120'den; bağ kalemde durur", adimlar: [...taban, supheli(400, "2027-01-03"), tahsilat(500, "2027-01-04", "X")], beklenen: { fatura: { Y: 500 }, bakiye: 500, supheli: 0 } },
  C7: { ad: "aynı gün önce X'e 100, sonra 900 şüpheli: günün başında şüpheliye alınır, tahsilat 128'den düşer", adimlar: [...taban, tahsilat(100, "2027-01-03", "X"), supheli(900, "2027-01-03")], beklenen: { fatura: { X: 300, Y: 600 }, bakiye: 900, supheli: 800 } },
  C8: { ad: "03.01'de tamamı şüpheli; 04.01'de X'e 200 iade ve 300 tahsilat", adimlar: [...taban, supheli(1000, "2027-01-03"), iade("X", 200, "2027-01-04"), tahsilat(300, "2027-01-04", "X")], beklenen: { fatura: { Y: 500 }, bakiye: 500, supheli: 500 } },
  C9: { ad: "03.01'de tamamı şüpheli; 04.01'de X'e bağlı 500'lük havale", adimlar: [...taban, supheli(1000, "2027-01-03"), havale(500, "2027-01-04", "X")], beklenen: { fatura: { Y: 500 }, bakiye: 500, supheli: 500 } },
  // D) Şüpheli kayıt ve bağlı tahsilat devirden sonra.
  D1: { ad: "08.01'de tamamı şüpheli, 12.01'de X'e 300", adimlar: [X, supheli(900, "2027-01-08"), tahsilat(300, "2027-01-12", "X")], beklenen: { fatura: { X: 600 }, bakiye: 600, supheli: 600 } },
  D2: { ad: "iki faturanın tamamı şüpheli, 12.01'de X'e 300", adimlar: [...taban, supheli(1000, "2027-01-08"), tahsilat(300, "2027-01-12", "X")], beklenen: { fatura: { X: 100, Y: 600 }, bakiye: 700, supheli: 700 } },
  D3: { ad: "08.01'de 400'ü şüpheli (tam X), 12.01'de X'e 300", adimlar: [...taban, supheli(400, "2027-01-08"), tahsilat(300, "2027-01-12", "X")], beklenen: { fatura: { X: 100, Y: 600 }, bakiye: 700, supheli: 100 } },
  D4: { ad: "08.01'de 500'ü şüpheli (X + Y'nin 100'ü), 12.01'de Y'ye 200: 100'ü 128'den", adimlar: [...taban, supheli(500, "2027-01-08"), tahsilat(200, "2027-01-12", "Y")], beklenen: { fatura: { X: 400, Y: 400 }, bakiye: 800, supheli: 400 } },
  D5: { ad: "devreden 600'lük taksit kartı + Ocak faturası 300; 600'ü şüpheli (fatura + karttan 300), faturaya 200: 200'ü 128'den", adimlar: [kart(600, "2026-08-10", "2027-02-10"), fatura("X", 300, "2027-01-07", "2027-01-20"), supheli(600, "2027-01-08"), tahsilat(200, "2027-01-12", "X")], beklenen: { fatura: { X: 100 }, bakiye: 700, supheli: 400 } },
  D6: { ad: "iki faturanın tamamı şüpheli, 12.01'de X'e bağlı 300'lük havale", adimlar: [...taban, supheli(1000, "2027-01-08"), havale(300, "2027-01-12", "X")], beklenen: { fatura: { X: 100, Y: 600 }, bakiye: 700, supheli: 700 } },
};

// A3: 31.12'de açık alış faturası devirde satışla netlenir (yıl sonu mahsubu — S-K4B2-4 = A, BAŞ MİMAR KARARI 27.11.2026 (2); BİLİNEN SINIR): devirsiz dosya iki faturayı brüt gösterir. Bakiye, 128, gecikmiş ve
// yaşlandırma yine aynıdır; yalnız fatura listeleri (Açık Faturalar, Kapatılacak Fatura) ayrılır.
const listesiz = (no, okuma) => {
  if (!HUCRELER[no].devirsizFatura) return okuma;
  const { fatura: f, secici, tutarlar, ...kalan } = okuma;
  return kalan;
};
const yenile = async (api, company, duzelt = null) => {
  const is = await yenileBaslat(api, company);
  if (duzelt) await duzelt(islemler(api, company, url => oturum(url, company, is)));
  const son = await bitir(api, is);
  assert.equal(son.state, "done", `Devri Yenile: ${JSON.stringify(son.nedenler || son).slice(0, 900)}`);
  return is;
};
async function kos(devirli) {
  const s = saat("2026-01-02");
  const side = await boot({ now: s.now });
  try {
    const company = (await side.api.post("/api/companies", { name: "D1 Ocak" })).data.company.id;
    const p = islemler(side.api, company);
    await bankaAc(p);
    const O = await cariler(p, HUCRELER, devirli);
    const isler = siraliAdimlar(HUCRELER);
    const hata = {};
    await yuru(p, s, isler.filter(is => is.gun < DEVIR), O, hata);
    s.gun(DEVIR);
    if (devirli) await devret(side.api, company, "2026-12-31");
    const baglar = devirli ? read(liveOf(side, company), "SELECT e.account_id AS cari, e.date AS gun, e.invoice_id AS bag, COALESCE((SELECT r.archive_id FROM archive_refs r WHERE r.src_table = 'account_entries' AND r.src_id = e.id AND r.field = 'invoice_id'), '') AS arsiv FROM account_entries e WHERE e.kind = 'in' AND e.date > '2026-12-31' AND e.devir_run = '' ORDER BY e.date, e.rowid") : [];
    // Bağın durabileceği öbür tablolar (çekin kendisi, çek olayı, banka işlemi).
    const yanBaglar = devirli ? Object.fromEntries(["cheques", "cheque_events", "fin_events"].map(tablo => [tablo, read(liveOf(side, company), `SELECT t.invoice_id AS bag, r.archive_id AS arsiv FROM ${tablo} t LEFT JOIN archive_refs r ON r.src_table = '${tablo}' AND r.src_id = t.id AND r.field = 'invoice_id' WHERE t.invoice_id <> '' OR r.archive_id IS NOT NULL`)])) : {};
    await yuru(p, s, isler.filter(is => is.gun >= DEVIR), O, hata);
    const oku = async gun => {
      s.gun(gun);
      const sonuc = {};
      for (const no in HUCRELER) if (!hata[no]) sonuc[no] = await okunan(p, no, O[no]);
      sonuc.sirket = [await p.hesap("120"), await p.hesap("128"), (await p.acikFaturalar()).acikAlacak];
      await p.mutabakat(`${devirli ? "devirli" : "devirsiz"} ${gun}`);
      return sonuc;
    };
    const ilk = await oku(OKUMA);
    s.gun(DEVIR2);
    if (devirli) await devret(side.api, company, "2027-12-31");
    return { hata, O, baglar, yanBaglar, ilk, ikinci: await oku(OKUMA2) };
  } finally {
    await side.server.close();
  }
}

describe("2.5.4 D1 tur 2 — şüpheli faturaya Ocak'ta bağlanmış tahsilat ve faturasız borcun ileri vadesi: devirli = devirsiz", () => {
  let devirsiz;
  let devirli;
  before(async () => {
    devirsiz = await kos(false);
    devirli = await kos(true);
  }, { timeout: 900_000 });
  for (const [no, { ad, beklenen, devirsizFatura }] of Object.entries(HUCRELER)) {
    it(`(${no}) ${ad}`, () => {
      const es = devirsiz.ilk[no];
      assert.ok(es, `devirsiz adım yapılamadı: ${devirsiz.hata[no]}`);
      assert.deepEqual({ fatura: es.fatura, bakiye: es.bakiye, supheli: es.supheli }, { ...beklenen, fatura: devirsizFatura || beklenen.fatura }, "devirsiz ↔ elle");
      assert.ok(devirli.ilk[no], `devirli dosyada adım yapılamadı: ${devirli.hata[no]}`);
      assert.deepEqual(listesiz(no, devirli.ilk[no]), listesiz(no, es), "devirli = devirsiz");
      assert.deepEqual([devirli.ilk[no].fatura, devirli.ilk[no].secici], [beklenen.fatura, beklenen.fatura], "devirli ↔ elle: Açık Faturalar, Kapatılacak Fatura");
    });
  }
  it("(şirket) 120, 128 ve Açık Alacak elle hesapla ve iki dosyada aynı", () => {
    const topla = f => Object.values(HUCRELER).reduce((sum, { beklenen }) => sum + f(beklenen), 0) * 100;
    const acik = f => Object.values(f).reduce((a, x) => a + x, 0);
    const elle = [topla(b => b.bakiye - b.supheli), topla(b => b.supheli), topla(b => acik(b.fatura))];
    const brut = Object.values(HUCRELER).reduce((sum, { beklenen, devirsizFatura }) => sum + (devirsizFatura ? acik(devirsizFatura) - acik(beklenen.fatura) : 0), 0) * 100;
    assert.deepEqual([devirsiz.ilk.sirket, devirli.ilk.sirket], [[elle[0], elle[1], elle[2] + brut], elle]);
  });
  it("(bağın biçimi) 31.12 açığına sığan bağ faturanın kaleminde kalır; sığmayan arşivdeki faturanın başvurusudur", () => {
    const bicim = no => devirli.baglar.filter(row => row.cari === devirli.O[no].C).map(row => {
      const { id } = devirli.O[no].X;
      return row.bag === `devir-2026-kalem-inv:${id}` && !row.arsiv ? "X kalemi" : !row.bag && row.arsiv === id ? "X arşivi" : row.bag || row.arsiv ? "öbür" : "bağsız";
    });
    assert.deepEqual(Object.fromEntries(["A1", "A15", "A2", "A3", "A4", "A5", "A6", "A7", "A8", "A10", "A11", "A16", "A17", "C1", "C2", "C3", "C4", "C5", "C6", "C7", "C8", "C9"].map(no => [no, bicim(no)])), {
      A1: ["X arşivi"], A15: ["X arşivi"], A2: ["X arşivi"], A3: ["X arşivi"], A4: ["X kalemi"], A5: ["X kalemi"], A6: ["X kalemi", "X arşivi"], A7: ["X kalemi"], A8: ["X arşivi", "X kalemi"], A10: ["bağsız", "X arşivi"], A11: ["X kalemi"], A16: ["X kalemi", "bağsız"], A17: ["X kalemi"],
      C1: ["X kalemi"], C2: ["X arşivi"], C3: ["X kalemi", "X arşivi"], C4: ["X kalemi"], C5: ["X kalemi"], C6: ["X kalemi"], C7: ["X kalemi"], C8: ["X arşivi"], C9: ["X arşivi"],
    });
    // Çekin bağı cari satırında değil çekin olayındadır (A13); çekin kendisinde ve banka işleminde bağ kalmaz.
    assert.deepEqual(devirli.yanBaglar, { cheques: [], cheque_events: [{ bag: "", arsiv: devirli.O.A13.X.id }], fin_events: [] });
  });
  it("(yaşlandırma) faturasız borç hareket gününden (08.06.2026) yaşlanır, faturanın payı kendi vadesinden", () => {
    assert.deepEqual(devirli.ilk.B5.yas, devirsiz.ilk.B5.yas);
    assert.deepEqual(devirli.ilk.B4.vadeler.map(text => text.split(" ")[0]), ["2026-10-01", "2027-02-01"], "Vade Takip: fatura kendi vadesinde, borç kendi vadesinde");
  });
  it("(ikinci devir) 2027 → 2028: açık tutarlar, bakiye, gecikmiş, şüpheli, vadeler ve yaşlandırma yine devirsizle aynı", () => {
    // B4, B6, B7: şüpheliden çıkarılmış faturasız borç ikinci devirde düz borçtur; onun yaşlandırma günü ikinci devirde ilk devrin gününden başlar (2.5.3'te de aynı, bütün faturasız borçlarda) → 2.5.5; gün sayısı karşılaştırılmaz.
    const eskiGun = new Set(["B4", "B6", "B7"]);
    for (const no in HUCRELER) {
      const [a, b] = [devirli.ikinci[no], devirsiz.ikinci[no]].map(({ tutarlar, bakiye, supheli: s128, gecikmis, vadeler, yas }) => listesiz(no, { tutarlar, bakiye, s128, gecikmis, vadeler, ...(eskiGun.has(no) ? {} : { yas }) }));
      assert.deepEqual(a, b, no);
    }
    assert.deepEqual(devirli.ikinci.sirket.slice(0, 2), devirsiz.ikinci.sirket.slice(0, 2), "120 ve 128");
  });
});

const satirNo = (side, company, C, gun) => read(liveOf(side, company), "SELECT id FROM account_entries WHERE account_id = ? AND date = ? AND kind = 'in' AND devir_run = ''", C, gun)[0].id;
const tahsilatDuzelt = (p, C, id, tutar, gun, ek = {}) => p.ok(`tahsilat düzelt ${gun}`, p.api.put(p.w(`accounts/${C}/entries/${id}`), { kind: "in", amount: String(tutar), date: gun, note: `in ${tutar}`, method: "cash", similarOk: true, cashForce: true, ...ek }));
const hal = async (p, no, o) => {
  const { fatura: acikFatura, bakiye, supheli: s128 } = await okunan(p, no, o);
  return { fatura: acikFatura, bakiye, supheli: s128 };
};

describe("2.5.4 D1 tur 2 — Devri Yenile", () => {
  it("bugünkü sürümün devri iki kez yenilenir: Aralık düzeltmesi bağı açığa sığdırırsa bağ kaleme döner; sığdırmazsa program nedenini yazıp durur; kullanıcının devirden sonra kurduğu bağ korunur", { timeout: 900_000 }, async () => {
    const s = saat("2026-01-02");
    const side = await boot({ now: s.now });
    try {
      const company = (await side.api.post("/api/companies", { name: "D1 Ocak Yenile" })).data.company.id;
      const p = islemler(side.api, company);
      await bankaAc(p);
      const A1 = HUCRELER.A1.adimlar;
      // R4: Ocak'ta şüpheliye alınmış (C2); R5: devirden sonra şüpheliye alınmış ve X'e bağlı tahsilat yazılmış (D3).
      const isler = { R0: A1, R1: A1, R2: [...taban, supheli(500), tahsilat(400, "2027-01-03", "X")], R3: A1, R4: HUCRELER.C2.adimlar, R5: HUCRELER.D3.adimlar };
      const O = await cariler(p, isler, true);
      const hata = {};
      const sirali = siraliAdimlar(isler);
      await yuru(p, s, sirali.filter(is => is.gun < DEVIR), O, hata);
      const aralik = Object.fromEntries(["R1", "R2"].map(no => [no, satirNo(side, company, O[no].C, "2026-12-02")])); // devirden sonra arşiv dosyasındadır
      s.gun(DEVIR);
      await devret(side.api, company, "2026-12-31");
      await yuru(p, s, sirali.filter(is => is.gun >= DEVIR), O, hata);
      assert.deepEqual(hata, {}, "ön koşul: bütün adımlar yapıldı");
      const GUN = { R4: "2027-01-04", R5: "2027-01-12" };
      const bag = no => read(liveOf(side, company), "SELECT invoice_id AS bag FROM account_entries WHERE account_id = ? AND date = ? AND kind = 'in'", O[no].C, GUN[no] || "2027-01-03")[0].bag;
      const baglar = () => ["R0", "R1", "R2", "R3", "R4", "R5"].map(bag);
      const kalem = (no, ad) => `devir-2026-kalem-inv:${O[no][ad].id}`;
      assert.deepEqual(baglar(), ["", "", kalem("R2", "X"), "", "", kalem("R5", "X")], "ön koşul: R2 ile R5'in bağı açığa sığar, öbürleri sığmaz");
      s.gun("2027-01-13");
      await tahsilatDuzelt(p, O.R3.C, satirNo(side, company, O.R3.C, "2027-01-03"), 500, "2027-01-03", { invoiceId: kalem("R3", "Y") });
      const r3 = { fatura: { X: 400, Y: 100 }, bakiye: 500, supheli: 500 };
      assert.deepEqual(await hal(p, "R3", O.R3), r3, "ön koşul: kullanıcı tahsilatı Y'ye bağladı");
      // Oturum: R1'in Aralık tahsilatı 500 → 300 (X'in açığı 600: bağ sığar); R2'ninki 500 → 700 (X'in açığı 200: devirde kaleme kurulmuş 400'lük bağ artık sığmaz → S-YEN-1 = A: program durur ve söyler).
      const is = await yenileBaslat(side.api, company);
      const oturumda = islemler(side.api, company, url => oturum(url, company, is));
      await tahsilatDuzelt(oturumda, O.R1.C, aralik.R1, 300, "2026-12-02");
      await tahsilatDuzelt(oturumda, O.R2.C, aralik.R2, 700, "2026-12-02");
      const durdu = await bitir(side.api, is);
      assert.deepEqual([durdu.state, durdu.nedenler?.[0]?.kod], ["oturum", "yenile:cakisma"], JSON.stringify(durdu.nedenler || durdu).slice(0, 900));
      assert.match(JSON.stringify(durdu.nedenler), /Cari R2/, "iletide cari yazılı");
      await tahsilatDuzelt(oturumda, O.R2.C, aralik.R2, 500, "2026-12-02");
      const son = await bitir(side.api, is);
      assert.equal(son.state, "done", JSON.stringify(son.nedenler || son).slice(0, 900));
      const beklenen = { R0: HUCRELER.A1.beklenen, R1: { fatura: { X: 100, Y: 600 }, bakiye: 700, supheli: 500 }, R2: { fatura: { Y: 600 }, bakiye: 600, supheli: 100 }, R3: r3, R4: HUCRELER.C2.beklenen, R5: HUCRELER.D3.beklenen };
      for (const kez of ["yenilemeden sonra", "ikinci yenilemeden sonra"]) {
        if (kez.startsWith("ikinci")) await yenile(side.api, company);
        for (const no in beklenen) assert.deepEqual(await hal(p, no, O[no]), beklenen[no], `${no} ${kez}`);
        assert.deepEqual(baglar(), ["", kalem("R1", "X"), kalem("R2", "X"), kalem("R3", "Y"), "", kalem("R5", "X")], kez);
        await p.mutabakat(kez);
      }
    } finally {
      await side.server.close();
    }
  });
  it("2.5.3 ile devredilmiş dosya: devirden sonra şüpheliye alınmış carinin sayıları açılışta düzelir, Devri Yenile biter; sayılar elle hesapla aynı", { timeout: 900_000, skip: tagsAvailable(["v2.5.3"]) ? false : "v2.5.3 etiketi yok (git fetch --tags)" }, async () => {
    const kok = mkdtempSync(path.join(tmpdir(), "d1-ocak-"));
    const dizin = { dataDir: path.join(kok, "data"), backupDir: path.join(kok, "backups") };
    try {
      const isler = Object.fromEntries(["A1", "A2", "A3", "A6", "B5", "D3", "D4"].map(no => [no, HUCRELER[no].adimlar]));
      const sirali = siraliAdimlar(isler);
      const s = saat("2026-01-02");
      const eski = await bootVersion("v2.5.3", { ...dizin, now: s.now, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
      let company;
      let O;
      try {
        const api = await eski.login();
        company = (await api.post("/api/companies", { name: "D1 Ocak Eski" })).data.company.id;
        const p = islemler(api, company);
        O = await cariler(p, isler, true);
        const hata = {};
        await yuru(p, s, sirali.filter(is => is.gun < DEVIR), O, hata);
        s.gun(DEVIR);
        await devret(api, company, "2026-12-31");
        await yuru(p, s, sirali.filter(is => is.gun >= DEVIR), O, hata);
        assert.deepEqual(hata, {}, "ön koşul: bütün adımlar yapıldı");
        assert.deepEqual([(await hal(p, "D3", O.D3)).supheli, (await hal(p, "D4", O.D4)).supheli], [400, 500], "ön koşul: 2.5.3 bağlı tahsilatı 128'den düşmüyor");
      } finally {
        await eski.close();
      }
      const yeni = saat("2027-01-14");
      const side = await boot({ ...dizin, now: yeni.now });
      try {
        const p = islemler(side.api, company);
        for (const no of ["D3", "D4"]) assert.deepEqual(await hal(p, no, O[no]), HUCRELER[no].beklenen, `${no}: yenilemeden önce, bugünkü sürümde`);
        await p.mutabakat("yenilemeden önce");
        await yenile(side.api, company);
        for (const no in isler) assert.deepEqual(await hal(p, no, O[no]), HUCRELER[no].beklenen, no);
        await p.mutabakat("yenilemeden sonra");
      } finally {
        await side.server.app.close();
      }
    } finally {
      removeTestDir(kok);
    }
  });
});
