// 2.5.5 Gider Ödemesi, HAKEMLİ (S-255-37 = A, S-255-39 = A): beklenen gider ve bakiye programı görmeden yazılmış cari modelinden (test/bagimsiz/cari/model.py). Diziler rastgele üretildi (satış, alış,
// tam / kısmi iade, Borç / Alacak Yaz, tahsilat, kutusuz ödeme, baştan ve sonradan işaretli ödeme); 24–25.12.2026'da önceki iki kodun yanıldığı diziler öne alındı.
// Her dizi iki kez yürür: devredilmemiş dosyada ve ilk `yil` olayı 2026'da, kalanı devirden sonra Ocak'ta olan devredilmiş dosyada (S-KD3-3 = a: devirli = devirsiz).
// DERS 59 — ayırt ettiği yanlış kod: iadeden sonra alınan parayı iadeye sayan · geri verilmiş iade parasını yeniden borç sayan · geçen yılın iadesini baştan ya da sonradan işaretlerken okumayan ·
//   kapanmış satış ↔ alış çiftini yeniden açan · alınan parayı borç sayan. Beklenenleri modelle yeniden karşılaştırma: python3 -I test/fixtures/gider-hakem-255.py
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { DEVIR_GUNU, SON_GUN, kos } from "./fixtures/ikiz-255-ortak.mjs";

const { diziler } = JSON.parse(readFileSync(new URL("./fixtures/gider-hakem-255.json", import.meta.url), "utf8"));
const gunEkle = (iso, n) => new Date(Date.parse(`${iso}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
const isaret = { expense: true, expenseCode: "salary" };
const KAYIT = { B: "debt", C: "credit", T: "in", O: "out" };

/** Dizi → ikiz hücresi: olay = [gün, tür, bin TL, (iadede satışın sırası)]. */
function hucre({ olay, yil }) {
  const sonGun = olay[yil - 1][0];
  const tarih = gun => (gun <= sonGun ? gunEkle(SON_GUN, gun - sonGun) : gunEkle(DEVIR_GUNU, gun - sonGun));
  const fatura = {};
  const adim = [[tarih(olay[0][0]), async (p, o) => {
    o.C = await p.cari(o.ad, "other");
    o.gider = [];
  }]];
  for (const [i, [gun, tur, bin, satis]] of olay.entries()) {
    const d = tarih(gun);
    const tutar = bin * 1000;
    if (tur === "S" || tur === "A") adim.push([d, async (p, o) => { fatura[i] = o.f.push(await p.fatura(o.C, d, bin, { rest: "open" }, { fiyat: 1000, ...(tur === "A" ? { kind: "purchase" } : {}) })) - 1; }]);
    else if (tur === "I") adim.push([d, (p, o) => p.iade(o.C, o.f[fatura[satis]], d, bin)]);
    else if (KAYIT[tur]) adim.push([d, (p, o) => p.kayit(o.C, KAYIT[tur], tutar, d)]);
    else adim.push([d, async (p, o) => {
      const y = await p.kayit(o.C, "out", tutar, d, tur === "G" ? isaret : {});
      const { expenseWritten } = tur === "G" ? y : await p.ok("düzelt", p.api.put(p.w(`accounts/${o.C}/entries/${y.entryId}`), { cashForce: true, ...isaret }));
      o.gider.push(expenseWritten?.amount ?? 0);
    }]);
  }
  return { adim };
}
const oku = ({ olay }) => olay.map(([gun, tur, bin, satis]) => `${gun}:${tur}${bin}${satis === undefined ? "" : `>${satis}`}`).join(" ");

describe("2.5.5 Gider Ödemesi — bağımsız modelin hakemliğinde rastgele diziler (devirli = devirsiz)", () => {
  for (const devirli of [false, true]) {
    it(`${diziler.length} dizi, ${devirli ? "devredilmiş" : "devredilmemiş"} dosya: her işaretli ödemenin gideri ve carinin bakiyesi modelle aynı`, async () => {
      const hucreler = Object.fromEntries(diziler.map((dizi, no) => [no, hucre(dizi)]));
      const son = Object.values(hucreler).flatMap(({ adim }) => adim.map(([d]) => d)).sort().at(-1);
      const { ek } = await kos({ devirli, hucreler, okumalar: [son], raporlu: false, sonra: async ({ p, O }) => {
        const out = [];
        for (const no of diziler.keys()) out.push([O[no].gider, (await p.ok("cari", p.api.get(p.w(`accounts/${O[no].C}`)))).totals.balance]);
        return out;
      } });
      const fark = diziler.flatMap((dizi, no) => (JSON.stringify(ek[no]) === JSON.stringify([dizi.gider, dizi.bakiye]) ? [] : [`${no} · ${oku(dizi)} | model ${JSON.stringify([dizi.gider, dizi.bakiye])} program ${JSON.stringify(ek[no])}`]));
      assert.deepEqual(fark, []);
    });
  }
});
