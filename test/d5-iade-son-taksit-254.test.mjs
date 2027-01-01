// 2.5.4 D5 — S-D5-1 = A (kullanıcı 22.12.2026, AYNEN: "Hepsinde öneri"), S-KLDK-2 = A ("iadenin tutarı bağsız gibi en eski borca"), S-KD3-3 = a (devirli = devirsiz): kilitli dönemdeki faturanın iadesi, Mevcut Borcu
// Taksitlendir kartından tahsilat YAPILMIŞ olsa da en eski taksiti kapatır.
// Eski davranış (2.5.2 ve 2.5.3): karttan 1 TL bile tahsil edilince iade SON taksite yazılıyordu — 1. taksit gecikmiş görünüyor, müşteriye yanlış taksit hatırlatılıyordu.
// KÂHİN (ders 5): sayılar ELLE, süren kararlardan (iade ve bağsız para en eski vadeye; karttan alınan tahsilat o kartın ilk açık taksitine); ayrıca aynı adımlar programın KENDİ devriyle devredilen dosyada.
// DÜZEN: fatura 900 (01.12.2026), Mevcut Borç kartı 3 × 300 (15.01 / 15.02 / 15.03.2027), Dönem Kilidi 31.12.2026 (ya da devir), 10.01.2027'de 300'lük iade.
// DERS 59 — hangi yanlış kod bu testi geçerdi? İadeyi son taksite yazan: K2–K4; iadeyi başka işin faturasına yazan: K6, K7 (Ocak faturası taksitten önce / sonra vadeli); iadeyi hiç karta yazmayan: K1, K5; karttan
//   tahsilatı ilk taksite yazıp iadeyi arkasına koyan: K3 (1 TL — sayılar taksit taksit ayrışır).
import assert from "node:assert/strict";
import { before, describe, it } from "node:test";
import { boot } from "./banka-210-ortak.mjs";
import { takas } from "./fixtures/devir-d4b2-ortak.mjs";
import { acik, islemler, saat } from "./fixtures/para-254-ortak.mjs";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const IADE = "2027-01-10";
const TAHSILAT = "2027-01-15";
const iade = [IADE, (p, o) => p.iade(o.C, o.f, IADE, 1)];
const karttan = (tutar, gun = TAHSILAT) => [gun, (p, o) => p.karttan(o.C, tutar, gun)];
const ocakFaturasi = vade => ["2027-01-04", (p, o) => p.fatura(o.C, "2027-01-04", 3, acik, { vade })];
// taksit: "kapanan→kalan" (TL); gecikmis: [20.01.2027, 20.02.2027].
const HUCRELER = {
  K1: { ad: "karttan tahsilat yok", adimlar: [iade], taksit: ["300→0", "0→300", "0→300"], gecikmis: [0, 300], bakiye: 600 },
  K2: { ad: "iade, sonra karttan 100", adimlar: [iade, karttan(100)], taksit: ["300→0", "100→200", "0→300"], gecikmis: [0, 200], bakiye: 500 },
  K3: { ad: "iade, sonra karttan 1", adimlar: [iade, karttan(1)], taksit: ["300→0", "1→299", "0→300"], gecikmis: [0, 299], bakiye: 599 },
  K4: { ad: "karttan 100 iadeden ÖNCE", adimlar: [karttan(100, "2027-01-05"), iade], taksit: ["300→0", "100→200", "0→300"], gecikmis: [0, 200], bakiye: 500 },
  K5: { ad: "iade, sonra kart seçilmeden 100", adimlar: [iade, [TAHSILAT, (p, o) => p.kayit(o.C, "in", 100, TAHSILAT)]], taksit: ["300→0", "100→200", "0→300"], gecikmis: [0, 200], bakiye: 500 },
  // Ocak faturası 900 (K6: vadesi 1. taksitten sonra, K7: önce): iade kendi işinin 1. taksitini kapatır, karttan alınan 100 ikinci taksite gider, Ocak faturası olduğu gibi durur
  // (S-258-76 = A: yıl kapandıktan sonra gelen iade de kendi işinin kartından düşer. Önceki kural "en eski borca" idi: 200 / 100 ve 0 / 300).
  K6: { ad: "ayrıca Ocak faturası 900 (vade 20.01), karttan 100", adimlar: [ocakFaturasi("2027-01-20"), iade, karttan(100)], taksit: ["300→0", "100→200", "0→300"], gecikmis: [0, 1100], bakiye: 1400 },
  K7: { ad: "ayrıca Ocak faturası 900 (vade 10.01), karttan 100", adimlar: [ocakFaturasi("2027-01-10"), iade, karttan(100)], taksit: ["300→0", "100→200", "0→300"], gecikmis: [900, 1100], bakiye: 1400 },
  K8: { ad: "iade yok, karttan 100", adimlar: [karttan(100)], taksit: ["100→200", "0→300", "0→300"], gecikmis: [200, 500], bakiye: 800 },
};
const OKUMA = ["2027-01-20", "2027-02-20"];
const sirala = isler => isler.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));

async function kos(devirli) {
  const s = saat("2026-12-01");
  const side = await boot({ now: s.now });
  try {
    const company = (await side.api.post("/api/companies", { name: "D5 Şirketi" })).data.company.id;
    const p = islemler(side.api, company);
    const O = {};
    for (const no in HUCRELER) {
      const o = (O[no] = { C: await p.cari(`Cari ${no}`) });
      o.f = await p.fatura(o.C, "2026-12-01", 3, acik, { vade: "2026-12-01" });
      o.kart = await p.borcKarti(o.C, "2026-12-01", 900, 3, "2027-01-15");
    }
    s.gun("2027-01-04");
    if (devirli) {
      await takas(side.api, { company });
      for (const o of Object.values(O)) o.f.arsiv = `arsiv:2026:${o.f.id}`;
    } else await p.kilit("2026-12-31");
    for (const [gun, no, f] of sirala(Object.entries(HUCRELER).flatMap(([no, h]) => h.adimlar.map(([gun, f]) => [gun, no, f])))) {
      s.gun(gun);
      await f(p, O[no]);
    }
    const sonuc = Object.fromEntries(Object.keys(HUCRELER).map(no => [no, { gecikmis: [] }]));
    for (const gun of OKUMA) {
      s.gun(gun);
      for (const no in HUCRELER) {
        const { bakiye, gecikmis } = await p.oku(O[no].C);
        const { satirlar, kalan } = await p.taksitler(O[no].kart);
        Object.assign(sonuc[no], { bakiye, taksit: satirlar, kalan });
        sonuc[no].gecikmis.push(gecikmis);
      }
    }
    await p.mutabakat(devirli ? "devirli" : "kilitli");
    return sonuc;
  } finally {
    await side.server.close();
  }
}

describe("2.5.4 D5 — kilitli iade, karttan tahsilat yapılmış olsa da en eski taksiti kapatır", () => {
  let kilitli;
  let devirli;
  before(async () => {
    [kilitli, devirli] = [await kos(false), await kos(true)];
  }, { timeout: 600_000 });
  for (const [no, h] of Object.entries(HUCRELER)) {
    it(`(${no}) ${h.ad}`, () => {
      const beklenen = {
        gecikmis: h.gecikmis.map(tl => `${tl * 100}/0`),
        bakiye: h.bakiye * 100,
        taksit: h.taksit.map(satir => satir.split("→").map(tl => Number(tl) * 100).join("→")),
        kalan: h.taksit.reduce((sum, satir) => sum + Number(satir.split("→")[1]) * 100, 0),
      };
      assert.deepEqual(kilitli[no], beklenen, "Dönem Kilidi'li dosya ↔ elle");
      assert.deepEqual(devirli[no], beklenen, "devirli dosya ↔ elle");
    });
  }
});
