// 2.5.8 4-p1.11 (S-258-42 = A; S-BRLD-1 = A "belge günü esas") — ikinci devirden sonra Alacak Yaşlandırma'nın "Vade Gecikme (Gün)"ü: açık alıştan iade kendi belge günüyle sayılır (devirli = devirsiz).
// "Nasıl bozulur?": iade tam açık · bir kısmı sonradan tahsil edilmiş · bütünüyle kapanmış · bir kısmı kendi alışını kapatmış · iade eski yılda (ilk devir) · aynı iade iki kez girer (devir satırı + geçmiş).
// ESKİ KODDA KIRMIZI: TAM ve KISMI 407 (13.12.2026 ödemesinin günü).
// DERS 59 — hangi yanlış kod bu testi geçerdi? İadeyi tam tutarıyla sayan → PARCA 381; yalnız devir satırının net açığıyla sayan → TAM 407; iki kez sayan → PARCA 381; kapanmış iadeyi sayan → KAPALI ayrılır.
import assert from "node:assert/strict";
import { before, describe, it } from "node:test";
import { boot } from "./banka-210-ortak.mjs";
import { devret } from "./fixtures/ikiz-255-ortak.mjs";
import { islemler, saat } from "./fixtures/para-254-ortak.mjs";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
// Alış 360 (28.10.2026, 36 × 10). Satır: [gün, tür, tutar]; "iade" = alıştan iade. gun: [20.12.2027, 24.01.2028]'deki Vade Gecikme; toplam: 24.01.2028'deki borç (TL). Elle yazıldı.
const DIZI = [["2026-11-10", "in", 100], ["2026-12-13", "out", 410], ["2027-01-08", "iade", 140], ["2027-03-20", "out", 540]];
const SON = ["2028-01-14", "debt", 450];
const HUCRELER = {
  TAM: { ad: "iade açık (belge 08.01.2027)", adim: [...DIZI, SON], gun: [372, 381], toplam: 1080 },
  KISMI: { ad: "50'si sonradan tahsil edilmiş", adim: [...DIZI, ["2027-04-10", "in", 50], SON], gun: [372, 381], toplam: 1030 },
  KAPALI: { ad: "bütün eski borç tahsil edilmiş", adim: [...DIZI, ["2027-04-10", "in", 200], SON], gun: [275, 310], toplam: 880 },
  PARCA: { ad: "iadenin 60'ı kendi alışını kapatmış: açık 80, kalan 20 ödemenin gününde", adim: [["2026-11-01", "debt", 20], ["2026-12-13", "out", 300], ["2027-01-08", "iade", 140], SON], gun: [372, 407], toplam: 550 },
  ILKYIL: { ad: "iade eski yılda, bağsız ödemeden önce kendi alışını kapatır; kalan ödemenin", adim: [["2026-11-10", "in", 100], ["2026-12-13", "out", 410], ["2026-12-20", "iade", 140], ["2027-03-20", "out", 540], SON], gun: [372, 407], toplam: 1080 },
  ILKACIK: { ad: "alışı bağlı ödemeyle kapanmış, iade eski yılda açık (20.12.2026)", adim: [["2026-12-13", "bagli", 360], ["2026-12-20", "iade", 140], ["2027-03-20", "out", 540], SON], gun: [365, 400], toplam: 1130 },
};

async function yurut(devirli) {
  const s = saat("2026-10-28");
  const side = await boot({ now: s.now });
  try {
    const company = (await side.api.post("/api/companies", { name: "Yaşlandırma" })).data.company.id;
    const p = islemler(side.api, company);
    const O = {};
    for (const no of Object.keys(HUCRELER)) {
      const C = await p.cari(no);
      O[no] = { C, f: await p.fatura(C, "2026-10-28", 36, { rest: "open" }, { kind: "purchase", fiyat: 10 }) };
    }
    const oku = async () => ({ yas: (await p.rapor("alacak-yaslandirma")).rows, nakit: await p.ok("Nakit Akışı", p.api.get(p.w("overview/nakit-akisi?from=2025-01-01&to=2029-12-31"))).then(d => [...d.overdue, ...d.rows].map(row => [row.party, row.date, row.direction, row.amount].join(" ")).sort()) });
    const okunan = {};
    const gunler = [...new Set([...Object.values(HUCRELER).flatMap(h => h.adim.map(([gun]) => gun)), "2027-01-05", "2027-12-20", "2028-01-05", "2028-01-24"])].sort();
    for (const gun of gunler) {
      s.gun(gun);
      if (gun.endsWith("-01-05")) {
        const yil = Number(gun.slice(0, 4)) - 1;
        if (!devirli) await p.kilit(`${yil}-12-31`);
        else {
          await devret(side.api, company, `${yil}-12-31`);
          if (yil === 2026) for (const o of Object.values(O)) o.f.arsiv = `arsiv:2026:${o.f.id}`;
        }
      }
      for (const [no, h] of Object.entries(HUCRELER)) for (const [gunu, tur, tutar] of h.adim) if (gunu === gun) await (tur === "iade" ? p.iade(O[no].C, O[no].f, gun, tutar / 10) : p.kayit(O[no].C, tur === "bagli" ? "out" : tur, tutar, gun, tur === "bagli" ? { invoiceId: O[no].f.id } : {}));
      if (gun === "2027-12-20" || gun === "2028-01-24") okunan[gun] = await oku();
    }
    await p.mutabakat("son");
    return okunan;
  } finally {
    await side.server.close();
  }
}

describe("2.5.8 — ikinci devirden sonra Alacak Yaşlandırma'nın gün sayısı", () => {
  let ikiz;
  let devirli;
  before(async () => {
    ikiz = await yurut(false);
    devirli = await yurut(true);
  }, { timeout: 300_000 });
  for (const [no, h] of Object.entries(HUCRELER)) {
    it(`(${no}) ${h.ad}: ${h.gun[1]} gün`, () => {
      for (const [ad, r] of [["devirsiz", ikiz], ["devirli", devirli]]) {
        const satir = gun => r[gun].yas.find(row => row[0] === no);
        assert.deepEqual([satir("2027-12-20")[1], satir("2028-01-24")[1]], h.gun.map(String), ad);
        assert.equal(satir("2028-01-24").at(-1), `${h.toplam.toLocaleString("tr-TR")},00 TL`, ad);
      }
      for (const gun of ["2027-12-20", "2028-01-24"]) {
        assert.deepEqual(devirli[gun].yas.find(row => row[0] === no), ikiz[gun].yas.find(row => row[0] === no), `${gun} bütün dilimler`);
        assert.deepEqual(devirli[gun].nakit.filter(row => row.startsWith(`${no} `)), ikiz[gun].nakit.filter(row => row.startsWith(`${no} `)), `${gun} Nakit Akışı`);
      }
    });
  }
});
