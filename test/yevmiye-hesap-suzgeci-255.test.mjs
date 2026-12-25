// 2.5.5 tablo-b — Yevmiye Defteri'nde hesap süzgeci (iş emri docs/devir/2.5.5-DEVAM/tablo-b-girdi.md §5, B10 ve B11'in kalıcı yarısı). Veri programın kendi API'sinden
// (test/fixtures/buyuk-defter-255.mjs). İskelet kodunda (t255-iskelet) B10 KIRMIZI: süzgeç yok sayılır (18 madde). B11'in eski sürümle bayt karşılaştırması kanıttadır.
// DERS 59: süzgeç düşerse 18 madde; yalnız hesabın satırları gelirse 4 satır ve borç ≠ alacak; alt hesap ana hesap gibi süzülürse 770.90'da 2 madde.
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { must } from "./banka-210-ortak.mjs";
import { lockAndWait } from "./fixtures/donma-bekle.mjs";
import { YIL, ornekTicaret, raporUrl, sayi } from "./fixtures/buyuk-defter-255.mjs";
import { yevmiyeSuz } from "../server/routes/reports-defter.mjs";

describe("2.5.5 Yevmiye Defteri — hesap süzgeci", () => {
  let side;
  const oku = async query => {
    const data = await must("yevmiye", side.api.get(raporUrl("yevmiye", { ...YIL, ...query })));
    return { data, madde: Number(data.summary[0][1]), satir: data.rows.length, borc: data.rows.reduce((sum, row) => sum + (sayi(row[4]) || 0), 0), alacak: data.rows.reduce((sum, row) => sum + (sayi(row[5]) || 0), 0) };
  };
  before(async () => {
    side = await ornekTicaret();
  });
  after(() => side?.server.close());

  it("B10: 391 → hesabın geçtiği 4 madde, bütün satırlarıyla (13), dengeli; sıra süzgeçsiz yevmiyenin sırası", async () => {
    const hepsi = await oku({});
    assert.deepEqual([hepsi.madde, hepsi.satir], [18, 46]);
    const s = await oku({ glAccount: "391" });
    assert.deepEqual([s.madde, s.satir], [4, 13], "süzgeç düşerse 18 / 46; yalnız 391 satırları gelirse 4 satır");
    assert.equal(s.borc, s.alacak);
    let at = -1;
    for (const row of s.data.rows) {
      at = hepsi.data.rows.findIndex((other, index) => index > at && JSON.stringify(other) === JSON.stringify(row));
      assert.ok(at >= 0, "satır süzgeçsiz yevmiyede aynı sırada");
    }
  });

  it("alt hesap: 770 iki madde, 770.90 bir madde; hareketsiz hesap boş; geçersiz kod 400", async () => {
    assert.equal((await oku({ glAccount: "770" })).madde, 2);
    assert.deepEqual([(await oku({ glAccount: "770.90" })).madde, (await oku({ glAccount: "770.90" })).satir], [1, 2]);
    assert.equal((await oku({ glAccount: "102.77" })).madde, 0);
    for (const glAccount of ["999", "12", "constructor"]) {
      const red = await side.api.get(raporUrl("yevmiye", { ...YIL, glAccount }));
      assert.deepEqual([red.status, red.code, red.error], [400, "hesap-yok", "Hesap bulunamadı; listeden bir hesap seçin."], glAccount);
    }
  });

  it("B11: süzgeç boşken maddeler AYNEN (aynı dizi); kilitli dönemde de süzgeç aynı maddeleri verir", async () => {
    const maddeler = side.app.ledger.build();
    assert.equal(yevmiyeSuz(maddeler, ""), maddeler);
    assert.equal(yevmiyeSuz(maddeler, undefined), maddeler);
    const once = (await oku({ glAccount: "391" })).data.rows;
    await lockAndWait(side.api.client, "2026-03-31");
    assert.deepEqual((await oku({ glAccount: "391" })).data.rows, once);
  });
});
