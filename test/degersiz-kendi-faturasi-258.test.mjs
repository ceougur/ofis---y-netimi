// 2.5.8 ET-65 (S-258-50 = A, kullanıcı: "Değersiz yazılan tutar kendi faturasından düşsün: kalanlar 1.200 ve 0, gecikmiş 1.200. Güncellemeden sonra yazdıklarınızda geçerli olur, eskiler değişmez").
// Her hücre iki dosyada yürür: devredilmemiş (31.12 kilitli) ve programın kendi devriyle devredilmiş; ikisi aynı, sayılar ELLE.
//
// NASIL BOZULUR: iki faturaya bölünen satır · taksitli fatura, sonradan karttan tahsilat · Mevcut Borç kartı · tahsilat satırın ya da öbür faturaya bağlı · satır silinip geri yüklenir · elle borç ·
//   alışla netleşen cari · satır devirden sonra yazılır · ikinci devir · yıl kilidi · iki kişi aynı anda yazar · eski (dökümsüz) satır (goc72-258: sayılar 2.5.7'deki gibi).
// DERS 59 (hangi yanlış kod geçerdi?): yalnız tek faturalı satırı bağlayan → İkiye Bölünen · taksitli faturayı atlayan → Taksitli · dökümü geçmişe yazmayan devir → devirli ↔ ikiz ve ikinci devir ·
//   satırın artanını kaybeden → Taksitli (karttan 200 alınınca 300) · yalnız ekrandaki Kalan'ı değiştiren → Gecikmiş 1.200 ve 900 · satırı faturanın ön ödemesi gibi kuyruğun başına alan → Kısmî.
import assert from "node:assert/strict";
import { after, describe, it } from "node:test";
import { degersiz } from "./fixtures/degersiz-kdv-255-ortak.mjs";
import { dosyaAc } from "./fixtures/fatura-255-ortak.mjs";
import { OCAK, SUBAT, alis, borcKarti, borcYaz, devret, elle, fatura, faturaya, g, gorunum, karttan, kos, ozet, supheli, tahsilat, taksitliFatura } from "./fixtures/ikiz-255-ortak.mjs";
import { removeTestDir } from "./helpers.mjs";

const kayitlari = async (p, o) => (await p.ok("şüpheli kayıtlar", p.api.get(p.w(`accounts/${o.C}/doubtful`)))).records;
/** Tutarı verilen şüpheli kayda Değersiz Yaz / Şüpheliden Çıkar; satırı sil; Silinenler'den geri yükle. */
const yaz = (gun, kayit, tutar) => elle(gun, async (p, o) => { const row = (await kayitlari(p, o)).find(r => r.amountMinor === kayit * 100); await p.ok(`değersiz ${tutar}`, p.api.post(p.w(`accounts/${o.C}/doubtful/${row.id}/write-off`), { amount: String(tutar), date: g(gun) })); });
const cikar = (gun, kayit) => elle(gun, async (p, o) => { const row = (await kayitlari(p, o)).find(r => r.amountMinor === kayit * 100); await p.ok("çıkar", p.api.post(p.w(`accounts/${o.C}/doubtful/${row.id}/release`), { date: g(gun) })); });
const sil = gun => elle(gun, async (p, o) => { const row = (await kayitlari(p, o)).find(r => r.writeOffs?.length); await p.ok("satırı sil", p.api.del(p.w(`accounts/${o.C}/doubtful/${row.id}/write-offs/${row.writeOffs[0].entryId}`))); });
const geriYukle = gun => elle(gun, async (p, o) => {
  const cop = url => `/api/admin/trash${url}?hofCompany=${p.company}`;
  const row = (await p.ok("Silinenler", p.api.get(cop("")))).find(x => x.kind === "doubtful-writeoff" && x.title === o.ad);
  await p.ok("geri yükle", p.api.post(cop("/restore"), { id: row.id }));
});
/** Kartı sil; Mevcut Borç kartının tutarını düşür. */
const kartSil = gun => elle(gun, async (p, o) => { await p.ok("kart sil", p.api.del(p.w(`plans/${o.k[0]}?force=1&cashForce=1`))); o.k = []; });
const kartDusur = (gun, tutar) => elle(gun, (p, o) => p.ok("kart düşür", p.api.put(p.w(`plans/${o.k[0]}`), { total: String(tutar) })));
const ikiFatura = (vadeB = "20.11") => [fatura("10.11", 1200, "15.11"), fatura("10.11", 1100, vadeB), supheli("01.12", 1200), supheli("01.12", 1100)];
// Kartın bölüştürdüğü borç, kartın tutarına eşit olan 1.100'lük faturadır (S-258-81 = A).
const kartliFatura = [fatura("10.11", 1200, "15.11"), fatura("10.11", 1100, "15.04"), borcKarti("11.11", "11.11", 1100, 2, "15.04"), supheli("01.12", 1200), supheli("01.12", 1100)];
// [adım, 20.01: "gecikmiş · kartın taksitleri", açık faturaların kalanları, 20.02: aynısı]
// Taksitli fatura Açık Faturalar'da yoktur (kartından izlenir). Silinen: 1.100'lük kayıt yeniden açık; M13 (değişmedi) açık kaydı vadesi en eski borçta tutar → 1.200 − 1.100 = 100;
// yarısı değersiz yazılan kaydın açık 500'ü de öyle → 1.200 − 500 = 700; 300 tahsil edilince borç 900, kayıtta 200 kalır → yine 700.
const hucreler = {
  Mehmet: { adim: [...ikiFatura("15.04"), yaz("10.12", 1100, 1100), cikar("15.12", 1200), faturaya("25.01", 0, 600)], ocak: ["1200", [1200]], subat: ["600", [600]] },
  "İkiye Bölünen": { adim: [fatura("10.11", 1200, "15.11"), fatura("10.11", 1100, "20.11"), fatura("10.11", 1000, "25.11"), supheli("01.12", 1200), supheli("01.12", 2100), yaz("10.12", 2100, 1500), tahsilat("25.01", 200)], ocak: ["0", [1200, 600]], subat: ["0", [1000, 600]] },
  Taksitli: { adim: [fatura("10.11", 1000, "15.11"), taksitliFatura("10.11", 1200, 3, "15.12"), supheli("01.12", 1000), supheli("01.12", 1200), yaz("10.12", 1200, 700), karttan("25.01", 0, 200)], ocak: ["0 · 0,100,400", [1000]], subat: ["0 · 0,0,300", [1000]] },
  "Borç Kartı": { adim: [fatura("10.11", 1200, "15.11"), borcKarti("11.11", "11.11", 1200, 3, "15.12"), fatura("12.11", 1100, "20.11"), supheli("01.12", 1100), supheli("01.12", 1200), yaz("10.12", 1200, 1200), cikar("15.12", 1100)], ocak: ["1100 · 0,0,0", [1100]], subat: ["1100 · 0,0,0", [1100]] },
  Kısmî: { adim: [...ikiFatura(), faturaya("05.12", 1, 400), yaz("10.12", 1100, 500), tahsilat("12.12", 300), faturaya("25.01", 1, 150)], ocak: ["0", [900, 200]], subat: ["0", [900, 50]] },
  "Silinip Dönen": { adim: [...ikiFatura("15.04"), yaz("10.12", 1100, 1100), sil("11.12"), geriYukle("12.12"), cikar("15.12", 1200)], ocak: ["1200", [1200]], subat: ["1200", [1200]] },
  Silinen: { adim: [...ikiFatura("15.04"), yaz("10.12", 1100, 1100), sil("11.12"), cikar("15.12", 1200)], ocak: ["100", [1200, 1100]], subat: ["100", [1200, 1100]] },
  "Hiç Yazılmayan": { adim: [...ikiFatura("15.04"), cikar("15.12", 1200)], ocak: ["100", [1200, 1100]], subat: ["100", [1200, 1100]] },
  "Yeni Yılda": { adim: [...ikiFatura("15.04"), yaz("10.01", 1100, 1100), cikar("11.01", 1200), tahsilat("25.01", 300)], ocak: ["1200", [1200]], subat: ["900", [900]] },
  "Borç Yaz": { adim: [fatura("10.11", 1200, "15.11"), borcYaz("10.11", 900, "15.04"), supheli("01.12", 1200), supheli("01.12", 900), yaz("10.12", 900, 900), cikar("15.12", 1200)], ocak: ["1200", [1200]], subat: ["1200", [1200]] },
  "Kartı Silinen": { adim: [...kartliFatura, yaz("10.12", 1100, 1100), cikar("15.12", 1200), kartSil("16.12")], ocak: ["1200", [1200]], subat: ["1200", [1200]] },
  "Kartı Düşen": { adim: [...kartliFatura, yaz("10.12", 1100, 1100), cikar("15.12", 1200), kartDusur("16.12", 500)], ocak: ["1200 · 0,0", [1200]], subat: ["1200 · 0,0", [1200]] },
  "Kartı Yarım Silinen": { adim: [...kartliFatura, yaz("10.12", 1100, 600), cikar("15.12", 1200), kartSil("16.12"), tahsilat("25.01", 300)], ocak: ["700", [1200, 500]], subat: ["700", [900, 500]] },
  "Kartsız Yarım": { adim: [fatura("10.11", 1200, "15.11"), fatura("10.11", 1100, "15.04"), supheli("01.12", 1200), supheli("01.12", 1100), yaz("10.12", 1100, 600), cikar("15.12", 1200), tahsilat("25.01", 300)], ocak: ["700", [1200, 500]], subat: ["700", [900, 500]] },
  "İki Borç Yaz": { adim: [borcYaz("10.11", 1200, "15.11"), borcYaz("05.12", 1100, "15.04"), supheli("06.12", 1200), supheli("06.12", 1100), yaz("10.12", 1100, 1100), cikar("15.12", 1200)], ocak: ["1200", []], subat: ["1200", []] },
  Alışlı: { adim: [...ikiFatura("15.04"), yaz("10.12", 1100, 1100), cikar("15.12", 1200), alis("20.12", 300, "20.12")], ocak: ["900", [1200]], subat: ["900", [1200]] },
};

describe("2.5.8 ET-65 — değersiz yazılan tutar kendi faturasından düşer", { concurrency: false }, () => {
  const oku = r => [ozet(r), r.acikFaturalar.map(row => row.kalan / 100).sort((a, b) => b - a)];
  const sonuc = {};
  it("devredilmemiş (kilitli) ve devredilmiş dosya: elle yazılmış sayılar; ikinci devirden sonra da aynı", { timeout: 300_000 }, async () => {
    for (const devirli of [false, true]) {
      sonuc[devirli] = await kos({ devirli, hucreler, sonra: async ({ p, O, side, company, s }) => {
        s.gun("2028-01-05");
        if (devirli) await devret(side.api, company, "2027-12-31");
        else await p.kilit("2027-12-31");
        s.gun("2028-01-20");
        const son = await gorunum(p, O, { raporlu: false });
        await p.mutabakat("ikinci devirden sonra");
        return son;
      } });
    }
    for (const [no, h] of Object.entries(hucreler)) for (const devirli of [false, true]) {
      const ne = `${no} · ${devirli ? "devirli" : "devredilmemiş"}`;
      assert.deepEqual(oku(sonuc[devirli][OCAK][no]), h.ocak, `${ne} · Ocak`);
      assert.deepEqual(oku(sonuc[devirli][SUBAT][no]), h.subat, `${ne} · Şubat`);
      assert.deepEqual(oku(sonuc[devirli].ek[no])[1], h.subat[1], `${ne} · iki yıl sonra`);
    }
    // Yaşlandırma değersiz tutarı kendi borcundan düşer: Kasım'ın 1.200'ü 20.01'de 61–90 gün sütununda tektir (Aralık'ın borcu 31–60'ta kalırdı).
    for (const devirli of [false, true]) for (const no of ["Mehmet", "Kartı Silinen", "Kartı Düşen", "İki Borç Yaz"]) {
      assert.deepEqual(sonuc[devirli][OCAK][no]["alacak-yaslandirma"].map(row => row.slice(2, 7)), [["0,00 TL", "0,00 TL", "0,00 TL", "1.200,00 TL", "0,00 TL"]], `${no} · Yaşlandırma · ${devirli ? "devirli" : "devredilmemiş"}`);
    }
    for (const gun of [OCAK, SUBAT, "ek"]) for (const no of Object.keys(hucreler)) {
      const sade = r => ({ ...r, acikFaturalar: r.acikFaturalar.map(({ kalan, vade }) => [vade, kalan]) });
      assert.deepEqual(sade(sonuc.true[gun][no]), sade(sonuc.false[gun][no]), `${no} ${gun}: devirli = devredilmemiş`);
    }
    // İkiz: silinen satır hiç yazılmamış gibidir, silinip geri yüklenen satır hiç silinmemiş gibidir (kişi adı ve belge numarası dışında her okuma).
    for (const gun of [OCAK, SUBAT, "ek"]) for (const d of [false, true]) for (const [x, y] of [["Silinen", "Hiç Yazılmayan"], ["Silinip Dönen", "Mehmet"], ["Kartı Yarım Silinen", "Kartsız Yarım"]]) {
      if (y === "Mehmet" && gun !== OCAK) continue; // Mehmet Bey 25.01'de ayrıca ödüyor
      const yalin = no => { const { bakiye, gecikmis, geciken, supheli: acik, kuyrukSupheli, liste, acikFaturalar } = sonuc[d][gun][no]; return [bakiye, gecikmis, geciken, acik, kuyrukSupheli, liste, acikFaturalar.map(row => [row.vade, row.kalan])]; };
      assert.deepEqual(yalin(x), yalin(y), `${x} = ${y} · ${gun} · ${d ? "devirli" : "devredilmemiş"}`);
    }
  });

  it("fatura kartı 'Bağlı' yazar; WhatsApp hatırlatması, Yaşlandırma ve Cari Listesi (mobil özetin okuduğu uç) aynı tutarı okur; iki kişi aynı anda yazınca tek satır", { timeout: 120_000 }, async () => {
    const D = degersiz(await dosyaAc("2026-11-10"));
    try {
      D.tik();
      const C = await D.cari("Mehmet Bey");
      const a = await D.fatura(C, "2026-11-10", { net: 1200, vade: "2026-11-15" });
      const b = await D.fatura(C, "2026-11-10", { net: 1100, vade: "2027-02-15" });
      D.gun("2026-12-01");
      const d = [await D.supheliAl(C, 1200, "2026-12-01"), await D.supheliAl(C, 1100, "2026-12-01")];
      D.gun("2026-12-10");
      const istek = () => D.api.post(D.w(`accounts/${C}/doubtful/${d[1]}/write-off`), { amount: "1100", date: "2026-12-10" });
      const yanit = (await Promise.all([istek(), istek()])).map(r => r.status).sort();
      assert.deepEqual([yanit[0], yanit[1] >= 400 && yanit[1] < 500, D.satirlar("SELECT COUNT(*) AS n FROM account_entries WHERE source = 'doubtful'")[0].n], [200, true, 1]);
      await D.yaz("çıkar", `accounts/${C}/doubtful/${d[0]}/release`, { date: "2026-12-10" });
      assert.deepEqual(await D.acik(a, b), [1200, 0]);
      const kapatan = async id => (await D.oku(`invoices/${id}`)).closers.map(row => [row.label, row.amount, row.modeLabel]);
      assert.deepEqual([await kapatan(a), await kapatan(b)], [[], [["Değersiz Alacak", 1100, "Bağlı"]]]);
      const { totals } = await D.oku(`accounts/${C}`);
      const wa = (await D.ok("WhatsApp", D.api.post(D.w("whatsapp/targets"), { ids: [C], kind: "statement" }))).recipients[0];
      const liste = (await D.oku("accounts?limit=50")).accounts.find(row => row.id === C);
      assert.deepEqual([totals.balance, totals.overdueDebt, totals.reminderDebt, wa.overdue.amount, liste.overdueDebt ?? liste.overdue], [1200, 1200, 1200, 1200, 1200]);
      const yas = await D.rapor("alacak-yaslandirma");
      assert.deepEqual(["Vadesi Gelmemiş", "Toplam Gecikmiş"].map(ad => yas.rows[0][yas.headers.indexOf(ad)]), ["0,00 TL", "1.200,00 TL"]);
      await D.mutabakat("son");
    } finally {
      await D.close();
      removeTestDir(D.yer.root);
    }
  });
});
