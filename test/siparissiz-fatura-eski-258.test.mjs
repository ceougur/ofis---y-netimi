// 2.5.8: "Önce Avansı Düş" kutusu işaretlenmeyen ve siparişten gelmeyen faturada hiçbir sayı değişmez: aynı dizi v2.5.7'nin GERÇEK koduyla ve bu sürümle yürür, taksit kartları ve bakiyeler kuruşu
// kuruşuna aynı çıkar (docs/devir/2.5.8-TEKLIF-PLANI.md bölüm 8b). DERS 59: kutuyu işaretsizken de uygulayan kod "avanslı"da 5 × 5.000 yazar, eski sürüm 5 × 6.000.
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, it } from "node:test";
import { siparissizYuru } from "./fixtures/siparissiz-fatura-258.mjs";
import { CURRENT, bootVersion, tagsAvailable } from "./guvenilirlik/surumler.mjs";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const ESKI = "v2.5.7";

describe("kutusuz, siparişsiz fatura v2.5.7 ile aynı", { timeout: 300_000, skip: tagsAvailable([ESKI]) ? false : `${ESKI} etiketi yok` }, () => {
  it("taksit kartları, kalan, bakiye ve Gecikmiş Borç aynı; yeni yanıtlarda avans alanı yok", async () => {
    const sonuc = [];
    for (const surum of [ESKI, CURRENT]) {
      const root = mkdtempSync(path.join(tmpdir(), "destekofis-test-siparissiz258-"));
      const sunucu = await bootVersion(surum, { dataDir: path.join(root, "data"), backupDir: path.join(root, "backups"), now: { time: "2026-10-06T09:00:00", fixed: true } });
      try {
        sonuc.push(await siparissizYuru(await sunucu.login()));
      } finally {
        await sunucu.close();
      }
    }
    const [eski, yeni] = sonuc;
    // Elle: 5 × 6.000, 5.000 avans ilk taksitten; borçluda 30.000 − 2.000 peşin, 4 × 7.000.
    assert.deepEqual(eski.kart["avanslı"].taksitler.map(row => row.slice(1)), [[6000, 1000], [6000, 6000], [6000, 6000], [6000, 6000], [6000, 6000]]);
    assert.deepEqual(eski.kart["borçlu peşinli"].taksitler.map(row => row[1]), [7000, 7000, 7000, 7000]);
    assert.deepEqual(yeni.kart, eski.kart);
    // Taksitli satışın ön hesabı formun kutusu için avansı söyler (işaretsiz); kayıt, kart ve liste yanıtlarında hiçbir yeni alan yoktur.
    assert.match(yeni.yanit.find(([ad]) => ad === "hesap")[2], /"advance":\{"usable":5000,"checked":false,"amount":0,"split":30000\}/);
    assert.deepEqual(yeni.yanit.filter(([ad, , govde]) => ad !== "hesap" && /deductAdvance|orderLineId|"order":|"advance":/.test(govde)).map(([ad]) => ad), []);
  });
});
