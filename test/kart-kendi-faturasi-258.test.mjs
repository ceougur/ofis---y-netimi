// 2.5.8 (S-258-81 = A) — eski faturası açık müşteriye yeni iş için açılan Mevcut Borç kartı: tutarı açık borçlardan yalnız birine eşitse kart o borcun kartıdır (fatura da, Borç Yaz da), eski fatura
// kendi vadesiyle durur. Tutar hiçbirine eşit değilse S123 = C sürer. Devredilmemiş dosya ile devredilmiş ikizi; beklenen sayılar ELLE (sorunun örneğinden).
// DERS 59: kartı en eski borçtan dolduran kod ilk hücrede Ekim'i 0, iade hücrelerinde kartın tutarını 500 verir; kartın yalnız bölünmüş kısmına eşit faturayı seçen kod "bölünmüş kısmı" hücresinde Ekim'i 300 verir.
import assert from "node:assert/strict";
import { before, describe, it } from "node:test";
import { DEVIR_GUNU, MAYIS, OCAK, SUBAT, elle, faturaya, g, iade, karttan, kos, parcaliFatura, tahsilat } from "./fixtures/ikiz-255-ortak.mjs";

const OKUMALAR = ["2026-10-26", "2026-11-25", OCAK, SUBAT, MAYIS];
const borc = (gun, tutar, vade) => elle(gun, (p, o) => p.kayit(o.C, "debt", tutar, g(gun), { dueDate: g(vade) }));
const kart = (gun, toplam, taksitler) => elle(gun, async (p, o) => {
  const id = (await p.ok("kart", p.api.post(p.w("plans"), { name: "Elle", registeredOn: g(gun), total: String(toplam), accountId: o.C, mode: "manual", coversBalance: true }))).id;
  o.k.push(id);
  for (const [vade, tutar] of taksitler) await p.ok("taksit", p.api.post(p.w(`plans/${id}/items`), { dueDate: g(vade), amount: String(tutar) }));
});
const eski = parcaliFatura("01.09", 100, "02.10");
const yeni = parcaliFatura("10.09", 600, "01.11");
const IKI = [["01.11", 300], ["01.02", 300]];
const is = [eski, yeni, kart("11.09", 600, IKI)];

// Beklenen: [Gecikmiş Borç (26.10, 25.11, 20.01, 20.02, 12.05), bakiye, kart [Tutar, Alınan, Kalan]] — ELLE.
const H = {
  "yeni fatura taksitli, eskisi açık": { adim: is, bekle: [[100, 400, 400, 700, 700], 700, [600, 0, 600]] },
  "yeni iş Borç Yaz": { adim: [eski, borc("10.09", 600, "01.11"), kart("11.09", 600, IKI)], bekle: [[100, 400, 400, 700, 700], 700, [600, 0, 600]] },
  "eski iş Borç Yaz, yenisi fatura": { adim: [borc("01.09", 100, "02.10"), yeni, kart("11.09", 600, IKI)], bekle: [[100, 400, 400, 700, 700], 700, [600, 0, 600]] },
  "300'ü bölünmemiş": { adim: [eski, yeni, kart("11.09", 600, [["01.02", 300]])], bekle: [[100, 400, 400, 700, 700], 700, [600, 0, 600]] },
  "yeni faturanın 400'ü önceden ödenmiş": { adim: [eski, parcaliFatura("10.09", 1000, "01.11"), faturaya("10.09", 1, 400), kart("11.09", 600, IKI)], bekle: [[100, 400, 400, 700, 700], 700, [600, 0, 600]] },
  "eski malın iadesi": { adim: [...is, iade("20.09", 0, 100)], bekle: [[0, 300, 300, 600, 600], 600, [600, 0, 600]] },
  "yeni maldan 200 iade": { adim: [...is, iade("20.09", 1, 200)], bekle: [[100, 200, 200, 500, 500], 500, [400, 0, 400]] }, // iade ilk açık taksitten düşer (tek işte de)
  "cariden 100": { adim: [...is, tahsilat("20.09", 100)], bekle: [[0, 300, 300, 600, 600], 600, [600, 0, 600]] },
  "karttan 100": { adim: [...is, karttan("20.09", 0, 100)], bekle: [[100, 300, 300, 600, 600], 600, [600, 100, 500]] },
  "karttan önceki güne sonradan yazılan 50": { adim: [...is, elle("20.09", (p, o) => p.kayit(o.C, "in", 50, g("05.09")))], bekle: [[50, 350, 350, 650, 650], 650, [600, 0, 600]] },
  "yeni fatura iptal": { adim: [...is, elle("20.09", (p, o) => p.iptal(o.f[1].id))], bekle: [[100, 100, 100, 100, 100], 100, null] },
  // S123 = C yerinde: kartın tutarı (1.000) hiçbir faturaya eşit değil, yalnız bölünmüş kısmı (600) eşit.
  "yalnız bölünmüş kısmı bir faturaya eşit": { adim: [parcaliFatura("01.09", 300, "02.10"), yeni, parcaliFatura("10.09", 400, "01.12"), kart("11.09", 1000, [["01.02", 600]])], bekle: [[0, 300, 700, 1300, 1300], 1300, [1000, 0, 1000]] },
};

describe("2.5.8 — taksit kartı, tutarı eşit olan faturanın kartıdır; eski fatura kendi vadesiyle durur (devirli = devirsiz)", { timeout: 300_000 }, () => {
  const r = {};
  before(async () => {
    const sonra = async ({ p, O }) => {
      const out = {};
      for (const [ad, o] of Object.entries(O)) {
        const { totals: t } = await p.ok("kart", p.api.get(p.w(`plans/${o.k[0]}`)));
        out[ad] = [Number(t.total), Number(t.paid), Number(t.remaining)];
      }
      return out;
    };
    for (const devirli of [false, true]) r[devirli] = await kos({ devirli, hucreler: H, okumalar: OKUMALAR, raporlu: false, sonra });
  });
  for (const devirli of [false, true]) for (const [ad, { bekle: [gecikmis, bakiye, beklenenKart] }] of Object.entries(H)) it(`${ad} — ${devirli ? `${DEVIR_GUNU} günü devredilmiş` : "devredilmemiş"}`, () => {
    const okunan = OKUMALAR.map(gun => r[devirli][gun][ad]);
    const row = r[devirli].ek[ad];
    assert.deepEqual({ gecikmis: okunan.map(o => o.gecikmis / 100), bakiye: okunan.at(-1).bakiye / 100, kart: beklenenKart === null && row[2] === 0 ? null : row }, { gecikmis, bakiye, kart: beklenenKart });
  });
});
