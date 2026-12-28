// 2.5.7 ZEMİN — kaydırılmış süreç saati ile sayfa saati birlikte (CI #1220, ders 67): ortak yardımcı (test/helpers.mjs installPageClock / moveClock) sayfa saatini gerçek Date ile kurar.
// Tarayıcı yok: sahte sayfa Playwright'ın saat hesabını taşır — kurulum ve saat değişikliği TEST SÜRECİNİN Date.now()'ı ile yazılır, geçen süre TARAYICININ gerçek saatinden ölçülür
// (performance.now() = tarayıcının anı − yazılan an). Gece saati zorla kurulur (ders 20): gerçek an 01:07, süreç saati 06:00. Eski yardımcıda sayaç −17.580.000 ms (−4,9 saat).
import assert from "node:assert/strict";
import { describe, it } from "node:test";

const YerlesikDate = globalThis.Date;
const acilis = YerlesikDate.now();
const bugun = new YerlesikDate(acilis);
const GECE = new YerlesikDate(bugun.getFullYear(), bugun.getMonth(), bugun.getDate(), 1, 7, 0, 0).getTime();
const geceAni = () => GECE + (YerlesikDate.now() - acilis);
class GeceDate extends YerlesikDate {
  constructor(...args) {
    if (args.length) super(...args);
    else super(geceAni());
  }
  static now() {
    return geceAni();
  }
}
globalThis.Date = GeceDate;
const { processClock } = await import("./fixtures/surec-saati-sabah.mjs");
const { installPageClock, moveClock, withRealDate } = await import("./helpers.mjs");
const KAYIK = globalThis.Date;
const { createClock } = await import("../server/lib/clock.mjs");

function sahteSayfa({ hata = "" } = {}) {
  let yazilan = null;
  let taban = 0;
  let sabit = null;
  let tik = 0;
  // Playwright'ın isteği kendi sunucusuna bir sonraki turda ulaşır: an orada okunur.
  const yaz = async (ad, islem) => {
    await new Promise(resolve => setImmediate(resolve));
    if (ad === hata) throw new Error(ad);
    const an = Date.now();
    if (yazilan !== null) tik += an - yazilan;
    yazilan = an;
    islem();
  };
  const sayac = () => tik + (geceAni() - yazilan);
  return {
    clock: {
      install: ({ time }) => yaz("install", () => { taban = Number(time); tik = 0; }),
      setFixedTime: time => yaz("setFixedTime", () => { sabit = Number(time); }),
      setSystemTime: time => yaz("setSystemTime", () => { sabit = null; taban = Number(time) - tik; }),
    },
    evaluate: async () => sayac(),
    sayac,
    an: () => sabit ?? taban + sayac(),
  };
}
const yakin = (gorulen, beklenen, ad) => assert.ok(Math.abs(gorulen - beklenen) < 5000, `${ad}: ${gorulen}, beklenen ${beklenen} (fark ${gorulen - beklenen} ms)`);

describe("gece 01:07'de, süreç saati 06:00 iken sayfa saati", () => {
  it("ön koşul: süreç saati gerçek andan ileride", () => {
    assert.ok(Date.now() - geceAni() > 4 * 3_600_000, `fark ${Date.now() - geceAni()} ms`);
    assert.equal(processClock.Before, GeceDate);
  });
  it("installPageClock: sayaç eksiye düşmez, sayfa sunucunun anını gösterir; süreç saati yerinde kalır", async () => {
    for (const now of [{ time: "2026-12-31T10:00:00+03:00", fixed: true }, "2026-12-31T10:00:00+03:00"]) {
      const saat = createClock(now);
      const sayfa = sahteSayfa();
      await installPageClock(sayfa, saat);
      assert.ok(sayfa.sayac() >= 0 && sayfa.sayac() < 5000, `performance.now() ${sayfa.sayac()}`);
      yakin(sayfa.an(), saat.ms(), "sayfanın anı");
      assert.equal(globalThis.Date, KAYIK);
    }
  });
  it("moveClock: gün ilerletilince sayaç ileri gider, iki sayfa da sunucuyla aynı anda", async () => {
    const saat = createClock("2026-12-30T10:00:00+03:00");
    const sayfalar = [sahteSayfa(), sahteSayfa()];
    // Birlikte kurulan iki sayfa süreç saatini birbirinin ardından yanlış yere bırakmaz.
    await Promise.all(sayfalar.map(sayfa => installPageClock(sayfa, saat)));
    assert.equal(globalThis.Date, KAYIK);
    await moveClock(saat, sayfalar, { days: 2 });
    for (const sayfa of sayfalar) {
      assert.ok(sayfa.sayac() >= 0 && sayfa.sayac() < 5000, `performance.now() ${sayfa.sayac()}`);
      yakin(sayfa.an(), saat.ms(), "sayfanın anı");
    }
    assert.equal(saat.today(), "2027-01-01");
    assert.equal(globalThis.Date, KAYIK);
  });
  it("sayfa saati kurulamazsa süreç saati yine geri gelir; eksi sayaç testi durdurur", async () => {
    const saat = createClock("2026-12-31T10:00:00+03:00");
    await assert.rejects(installPageClock(sahteSayfa({ hata: "install" }), saat), /install/);
    assert.equal(globalThis.Date, KAYIK);
    const eksi = { clock: { install: async () => {} }, evaluate: async () => -1 };
    await assert.rejects(installPageClock(eksi, saat), /sayfa saati eksi: -1/);
    assert.equal(await withRealDate(async () => globalThis.Date), GeceDate);
    assert.equal(globalThis.Date, KAYIK);
  });
});
