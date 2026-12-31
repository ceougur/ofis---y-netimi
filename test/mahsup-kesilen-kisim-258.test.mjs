// 2.5.8 ET-57 (S-258-14 = A; S-KS35-6 = A, S-K4B2-1 = A, S96 = A) — ay ya da yıl kilitliyken Mahsup Et'in kilitli döneme sığmayan kısmı bütün ekranlarda aynı borçtur.
//   Vade Takip = Zil = Alacak Yaşlandırma = cari kartı = Cari Listesi; Nakit Akışı'nda bir kez. Kesilen kısım mahsup günüyle, kilitsiz dosyada aynı tutar faturanın kalanında görünür. İki yön: alıcı ve satıcı.
// "Nasıl bozulur?": yıl / ay kilidi · devirden önce ya da sonra mahsup · arkasından bir ve iki yıl devri · kısmî mahsup · kesilen kısma tahsilat · mahsup kaldırılır · Tedarikçi carisi ("Verilen Avans" sayılmaz) · Zil önbelleği · iki kez sayılma.
// ESKİ KODDA KIRMIZI: Vade Takip ve Zil'de satır yok; Alacak Yaşlandırma kesilen kısmı yeni faturanın vadesine yazar.
// DERS 59 — hangi yanlış kod bu testi geçerdi? Yalnız kökeni ekleyen → satır yok; yalnız alacak yönünü ekleyen → SATICI; tutarı mahsubun tamamı yazan → SATICI (12.000 ↔ 1.200) ve KISMI;
//   Yaşlandırma'yı düzeltmeyen → gecikmiş 0; skip'e bakmayan → Nakit Akışı'nda iki kez.
import assert from "node:assert/strict";
import { before, describe, it } from "node:test";
import { boot } from "./banka-210-ortak.mjs";
import { devret } from "./fixtures/ikiz-255-ortak.mjs";
import { hucreKurus, islemler, kurus, saat } from "./fixtures/para-254-ortak.mjs";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
// eski: kilitlenen ayın belgeleri [tür, tutar]; yeni: sonraki ayın belgesi; mahsup: karşı belge eski listenin sırası ve tutar. Beklenenler elle (TL): bakiye, gecikmiş alacak, kesilen kısım (yön, tutar), yeni belgeden kalan.
const HUCRELER = {
  ALICI: { eski: [["sale", 400], ["purchase", 400]], yeni: ["sale", 1000], mahsup: [1, 400], bakiye: 1000, gecikmis: 400, kesim: ["in", 400], kalan: 600 },
  KISMI: { eski: [["sale", 400], ["purchase", 400]], yeni: ["sale", 1000], mahsup: [1, 250], bakiye: 1000, gecikmis: 250, kesim: ["in", 250], kalan: 750 },
  TEDARIKCI: { tur: "supplier", eski: [["sale", 400], ["purchase", 400]], yeni: ["sale", 1000], mahsup: [1, 400], bakiye: 1000, gecikmis: 400, kesim: ["in", 400], kalan: 600 },
  TAHSIL: { eski: [["sale", 400], ["purchase", 400]], yeni: ["sale", 1000], mahsup: [1, 400], tahsilat: 100, bakiye: 900, gecikmis: 300, kesim: ["in", 300], kalan: 600 },
  KALDIR: { eski: [["sale", 400], ["purchase", 400]], yeni: ["sale", 1000], mahsup: [1, 400], kaldir: true, bakiye: 1000, gecikmis: 0, kesim: null, kalan: 1000 },
  AYNA: { eski: [["purchase", 12000], ["sale", 1200]], yeni: ["sale", 12000], mahsup: [0, 12000], bakiye: 1200, gecikmis: 1200, kesim: ["in", 1200], kalan: 0 },
  SATICI: { tur: "supplier", eski: [["sale", 12000], ["purchase", 1200]], yeni: ["purchase", 12000], mahsup: [0, 12000], bakiye: -1200, gecikmis: 0, kesim: ["out", 1200], kalan: 0 },
  SATICIKISMI: { eski: [["sale", 12000], ["purchase", 1200]], yeni: ["purchase", 12000], mahsup: [0, 11000], bakiye: -1200, gecikmis: 0, kesim: ["out", 200], kalan: 1000 },
};
const YIL = ["2026-12", "2027-01", "2027-02"];
const AY = ["2026-06", "2026-07", "2026-08"];
const DOSYALAR = {
  "yıl, kilitsiz": { ay: YIL },
  "yıl kilitli": { ay: YIL, kilit: "2026-12-31" },
  "devirden sonra mahsup": { ay: YIL, devir: "05" },
  "mahsuptan sonra devir": { ay: YIL, devir: "12" },
  "ay, kilitsiz": { ay: AY },
  "ay kilitli": { ay: AY, kilit: "2026-06-30" },
  // Bağımsız inceleme (31.12.2026): yıl devrinden sonra mahsup kaydı arşivdedir — kalan borç Vade Takip, Zil ve Nakit Akışı'ndan düşüyor, Yaşlandırma "Vadesi Gelmemiş" diyordu.
  "ay kilitli, sonra yıl devri": { ay: ["2026-06", "2026-07", "2028-04"], kilit: "2026-06-30", sonra: [["2027-01-12", "2026-12-31"]], oku: "2027-01-25", dilim: "90+ Gün" },
  "ay kilitli, sonra iki yıl devri": { ay: ["2026-06", "2026-07", "2028-04"], kilit: "2026-06-30", sonra: [["2027-01-12", "2026-12-31"], ["2028-01-12", "2027-12-31"]], oku: "2028-01-25", dilim: "90+ Gün" },
  "devirden sonra mahsup, sonra ikinci devir": { ay: ["2026-12", "2027-01", "2028-04"], devir: "05", sonra: [["2028-01-12", "2027-12-31"]], oku: "2028-01-25", dilim: "90+ Gün" },
};
const topla = list => list.reduce((sum, value) => sum + value, 0);

async function yurut({ ay: [E, Y, S], kilit = "", devir = "", sonra = [], oku = `${Y}-25`, dilim = "1–30 Gün" }) {
  const s = saat(`${E}-05`);
  const side = await boot({ now: s.now });
  try {
    const company = (await side.api.post("/api/companies", { name: "Kesim" })).data.company.id;
    const p = islemler(side.api, company);
    const O = {};
    const herkes = async f => { for (const [no, h] of Object.entries(HUCRELER)) await f(O[no], h, no); };
    const belge = (o, gun, [kind, tutar], vade) => p.fatura(o.C, gun, 1, { rest: "open" }, { kind, fiyat: tutar, vade });
    await herkes(async (_, h, no) => { O[no] = { ad: `Cari ${no}`, C: await p.cari(`Cari ${no}`, h.tur) }; O[no].eski = [await belge(O[no], `${E}-05`, h.eski[0], `${E}-20`)]; });
    s.gun(`${E}-10`);
    await herkes(async (o, h) => o.eski.push(await belge(o, `${E}-10`, h.eski[1], `${E}-20`)));
    s.gun(`${Y}-05`);
    if (kilit) await p.kilit(kilit);
    if (devir === "05") await devret(side.api, company);
    s.gun(`${Y}-09`);
    await herkes(async (o, h) => { o.yeni = await belge(o, `${Y}-09`, h.yeni, `${S}-20`); });
    s.gun(`${Y}-10`);
    const zil = async () => (await p.ok("Zil", p.api.get(p.w("dues")))).items;
    await zil(); // önbellek dolsun: mahsup sonrası bayat kalmamalı
    await herkes(async (o, h) => {
      const adaylar = await p.ok("adaylar", p.api.get(p.w(`invoices/${o.yeni.id}/offsets`)));
      const eski = o.eski[h.mahsup[0]];
      const aday = [...adaylar.invoices.map(row => ["invoice", row.id]), ...adaylar.entries.map(row => ["entry", row.id])].find(([, id]) => id.includes(eski.id));
      if (!aday) o.hata = "Mahsup Et'te karşı belge yok";
      else await p.mahsup(o.yeni.id, aday[0], aday[1], h.mahsup[1], `${Y}-10`);
    });
    if (devir === "12") { s.gun(`${Y}-12`); await devret(side.api, company); }
    s.gun(`${Y}-15`);
    await herkes(async (o, h) => {
      if (h.tahsilat) await p.kayit(o.C, "in", h.tahsilat, `${Y}-15`);
      if (h.kaldir && !o.hata) await p.ok("kaldır", p.api.del(p.w(`invoices/${o.yeni.id}/offsets/${(await p.ok("mahsuplar", p.api.get(p.w(`invoices/${o.yeni.id}/offsets`)))).offsets[0].id}`)));
    });
    for (const [gun, yilSonu] of sonra) { s.gun(gun); await devret(side.api, company, yilSonu); }
    s.gun(oku);
    const vade = (await p.ok("Vade Takip", p.api.get(p.w("overview/vade-takip?from=2025-01-01&to=2028-12-31")))).rows;
    const zilSatir = await zil();
    const nakit = await p.ok("Nakit Akışı", p.api.get(p.w("overview/nakit-akisi?from=2025-01-01&to=2028-12-31")));
    const yas = await p.rapor("alacak-yaslandirma");
    const liste = (await p.ok("Cari Listesi", p.api.get(p.w("accounts?limit=500")))).accounts;
    const sutun = ad => yas.headers.indexOf(ad);
    const sonuc = {};
    await herkes(async (o, h, no) => {
      const { totals } = await p.ok("cari", p.api.get(p.w(`accounts/${o.C}`)));
      const benim = rows => rows.filter(row => row.party === o.ad || row.person === o.ad);
      const sade = row => [row.date || row.dueDate, row.direction, kurus(row.amount) / 100];
      const satir = yas.rows.find(row => row[0] === o.ad);
      const hucre = ad => (satir ? hucreKurus(satir[sutun(ad)]) / 100 : 0);
      sonuc[no] = {
        hata: o.hata || "",
        bakiye: totals.balance, gecikmis: totals.overdueDebt, liste: liste.find(row => row.id === o.C).overdue,
        vade: benim(vade).map(sade).sort(), etiket: benim(vade).filter(row => row.date === `${Y}-10`).map(row => [row.label, Boolean(row.avans)]),
        zil: benim(zilSatir).map(sade).sort(), aciklama: benim(zilSatir).filter(row => row.dueDate === `${Y}-10`).map(row => row.note), nakit: benim([...nakit.overdue, ...nakit.rows]).map(sade).sort(),
        yas: { gecikmis: hucre("Toplam Gecikmiş"), gelmemis: hucre("Vadesi Gelmemiş"), dilim: hucre(dilim), toplam: hucre("Toplam") },
      };
    });
    await p.mutabakat("son");
    return { sonuc, bugun: oku, Y, S };
  } finally {
    await side.server.close();
  }
}

describe("2.5.8 — Mahsup Et'in kilide sığmayan kısmı her ekranda aynı", () => {
  const okuma = {};
  before(async () => { for (const [ad, ayar] of Object.entries(DOSYALAR)) okuma[ad] = await yurut(ayar); }, { timeout: 400_000 });
  for (const [ad, ayar] of Object.entries(DOSYALAR)) for (const [no, h] of Object.entries(HUCRELER)) {
    it(`${ad} — ${no}`, () => {
      const { sonuc, bugun, Y, S } = okuma[ad];
      const r = sonuc[no];
      assert.equal(r.hata, "");
      const kilitli = Boolean(ayar.kilit || ayar.devir);
      const gecmis = (rows, yon) => topla(rows.filter(row => row[0] < bugun && row[1] === yon).map(row => row[2]));
      assert.deepEqual([r.bakiye, r.gecikmis, r.liste], [h.bakiye, h.gecikmis, h.gecikmis], "bakiye, kartın ve listenin gecikmişi");
      const yon = h.yeni[0] === "sale" ? "in" : "out";
      const borc = h.kesim ? h.kesim[1] : 0;
      for (const [ekran, rows] of [["Vade Takip", r.vade], ["Nakit Akışı", r.nakit]]) {
        assert.equal(gecmis(rows, yon), borc, `${ekran}: vadesi geçmiş`);
        assert.deepEqual(rows.filter(row => row[0] >= bugun), h.kalan ? [[`${S}-20`, yon, h.kalan]] : [], `${ekran}: yeni belgenin kalanı`);
        if (kilitli && h.kesim) assert.deepEqual(rows.filter(row => row[0] < bugun), [[`${Y}-10`, yon, borc]], `${ekran}: mahsup günüyle, bir kez`);
      }
      assert.equal(gecmis(r.zil, yon), borc, "Zil");
      assert.deepEqual(r.yas, { gecikmis: h.gecikmis, gelmemis: yon === "in" ? h.kalan : 0, dilim: kilitli ? h.gecikmis : r.yas.dilim, toplam: Math.max(0, h.bakiye) }, "Alacak Yaşlandırma");
      if (kilitli && h.kesim) assert.deepEqual([r.etiket, r.aciklama], [[[yon === "in" ? "Tahsil Edilecek Borç" : "Ödenecek Borç", false]], ["Mahsup Et"]], "adı ve açıklaması");
    });
  }
});
