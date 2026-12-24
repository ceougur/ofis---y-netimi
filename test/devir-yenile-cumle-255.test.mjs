// 2.5.5 para-1 (docs/devir/2.5.5-DEVAM/para-1-girdi.md §3.10–3.11, P33–P37; S-KD3-3 = a, KULLANICI) — Devri Yenile devredilmemiş dosyanın kabul ettiği düzeltmeyi durdurmaz; durduğunda nedenini
// kaydın carisi, tutarı ve günüyle yazar (KULLANICI 27.11.2026: "nedenini kullanıcıya açıkça türkçe yazsın program"). Cümleler ve sayılar iş emrinin tablosundan, elle.
// DERS 59 — yanlış kod: canlıda iptal edilmiş Ocak iadesini oturumda canlı sayan P33'te durur; karşılıksız çekin bağını canlı sayan P34'te; kartın Kayıt Tarihi'ne bakmayan P35'te geçer (borç +300);
//   ek nedeni okumayan P36'da tek neden yazar.
import assert from "node:assert/strict";
import { before, describe, it } from "node:test";
import { bitir, oturum, yenileBaslat } from "./fixtures/d4c2-yenile-ortak.mjs";
import { cek, elle, fatura, iade, karsiliksiz, kos, once, parcaliFatura, sorgu, supheli, taksitliFatura } from "./fixtures/ikiz-255-ortak.mjs";
import { islemler } from "./fixtures/para-254-ortak.mjs";
import { iletiDenetimi } from "../server/lib/devir/iletiler.mjs";

const KILIT_ADIMI = "Dönem Kilidi yeniden 31.12.2026 gününde duruyor; şeritteki Dönem Kilidi'nden onu düzelteceğiniz günden bir gün öncesine alın";
const HUCRELER = {
  P33: { adim: [parcaliFatura("01.12", 840, "20.01"), once(iade("05.01", 0, 210)), elle("08.01", (p, o) => p.iptal(o.i[0].id ?? o.i[0]))] },
  P34: { adim: [fatura("01.12", 300, "15.01"), elle("06.01", async (p, o) => {
    o.c = [(await p.ok("bağlı çek", p.api.post(p.w("cheques"), { direction: "in", instrument: "cheque", accountId: o.C, amount: "300", issueDate: "2027-01-06", dueDate: "2027-01-11", serialNo: "P34", bank: "Ziraat", planId: "", invoiceId: `devir-2026-kalem-inv:${o.f[0].id}` }))).id];
  }), karsiliksiz("12.01", 0)] },
  ABC: { adim: [fatura("01.12", 6000, "20.01")] },
  P36: { adim: [parcaliFatura("02.12", 500, "20.01"), iade("08.01", 0, 100)] },
  P37T: { adim: [taksitliFatura("03.12", 600, 2, "15.01"), elle("07.01", async (p, o) => {
    const { items } = await p.ok("kart", p.api.get(p.w(`plans/${o.k[0]}`)));
    await p.ok("taksit tahsilatı", p.api.post(p.w(`plans/${o.k[0]}/entries`), { kind: "in", amount: "300", method: "cash", date: "2027-01-07", itemId: items[1].id }));
  })] },
  Z4: { adim: [parcaliFatura("04.12", 950, "20.01"), fatura("05.12", 410, "20.01"), supheli("06.12", 1000)] },
  KILIT: { adim: [once(elle("05.01", p => p.kilit("2026-12-31")))] },
};

describe("2.5.5 para-1 — Devri Yenile'nin durma nedenleri", () => {
  const r = {};
  before(async () => {
    await kos({
      devirli: true, hucreler: HUCRELER, raporlu: false,
      sonra: async ({ p, O, side, dosya, company, s }) => {
        const bakiye = async no => (await p.ok("cari", p.api.get(p.w(`accounts/${O[no].C}`)))).totals.balance;
        // Oturumu açar, kilidi geriye alır, düzeltmeyi yapar, Bitir'e basar; durduysa Vazgeç.
        const yenile = async (ad, isler) => {
          const job = await yenileBaslat(side.api, company);
          const o = islemler(side.api, company, url => oturum(url, company, job));
          await o.ok("oturumun kilidi", side.api.put(oturum("/api/admin/period-lock", company, job), { lockedUntil: "2026-11-30", force: true }));
          await isler(o);
          const son = await bitir(side.api, job);
          r[ad] = { state: son.state, nedenler: (son.nedenler || []).filter(row => !row.ozet), hepsi: son.nedenler || [] };
          if (son.state !== "done") await side.api.post(`/api/admin/devir/yenile/${job.id}/vazgec`, {});
        };
        const iptal = no => async o => o.iptal(O[no].f[0].id);
        r.once = [await bakiye("P33"), await bakiye("P34")];
        s.gun("2027-02-20");
        await yenile("P33", iptal("P33"));
        r.p33 = await bakiye("P33");
        await yenile("P34", iptal("P34"));
        r.p34 = await bakiye("P34");
        r.gecmis = sorgu(dosya, "SELECT account_id AS id, run_id AS run FROM devir_history");
        await p.mutabakat("iki yenilemeden sonra");
        await yenile("P35", o => o.ok("kart", o.api.post(o.w("plans"), { name: "Buzdolabı Kartı", registeredOn: "2027-01-10", total: "300", accountId: O.ABC.C, mode: "auto", count: "1", firstDue: "2027-03-01", coversBalance: false })));
        await yenile("P36", async o => {
          await o.ok("KDV'li fatura", o.api.post(o.w("invoices"), { kind: "sale", accountId: O.ABC.C, issueDate: "2026-12-20", lines: [{ name: "Hizmet", qty: 1, unitPrice: 1000, discountRate: 0, vatRate: 20 }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true }));
          await o.iptal(O.P36.f[0].id);
        });
        await yenile("tahsilat", o => o.kayit(O.ABC.C, "in", 500, "2027-01-05"));
        await yenile("evrak", async o => {
          await o.ok("çek", o.api.post(o.w("cheques"), { direction: "in", instrument: "cheque", accountId: O.ABC.C, amount: "5000", issueDate: "2026-12-08", dueDate: "2027-03-15", serialNo: "123456", bank: "Ziraat" }));
          await o.supheli(O.ABC.C, 900, "2026-12-10");
        });
        await yenile("taksit", o => o.iptal(O.P37T.f[0].id));
        await yenile("supheliIptal", iptal("Z4"));
        await yenile("supheliIade", o => o.iade(O.Z4.C, { ...O.Z4.f[0], arsiv: "" }, "2026-12-05", 50));
      },
    });
  }, { timeout: 900_000 });
  const tek = (ad, kod) => {
    assert.equal(r[ad].state !== "done", true, `${ad}: durdu`);
    const satir = r[ad].nedenler.find(row => row.kod === kod);
    assert.ok(satir, `${ad}: ${kod} yok — ${JSON.stringify(r[ad].nedenler.map(row => [row.kod, row.neOldu])).slice(0, 1200)}`);
    for (const row of r[ad].hepsi) assert.deepEqual(iletiDenetimi(row), [], `${ad}: ${row.kod}`);
    return satir;
  };
  it("(P33) yeni yılda iptal edilmiş Ocak iadesi Aralık faturasının iptalini durdurmaz: bakiye 840 azalır", () => {
    assert.equal(r.P33.state, "done", JSON.stringify(r.P33.hepsi.map(row => row.neOldu)).slice(0, 900));
    assert.deepEqual([r.once[0], r.p33], [840, 0]);
  });
  it("(P34) karşılıksız çıkmış çekin bağı faturanın iptalini durdurmaz", () => {
    assert.equal(r.P34.state, "done", JSON.stringify(r.P34.hepsi.map(row => row.neOldu)).slice(0, 900));
    assert.deepEqual([r.once[1], r.p34], [300, 0]);
  });
  it("yenilemeden sonra cari başına tek geçmiş satırı, yeni çalışmanın kimliğiyle", () => {
    assert.equal(new Set(r.gecmis.map(row => row.id)).size, r.gecmis.length);
    assert.equal(new Set(r.gecmis.map(row => row.run)).size, 1);
  });
  it("(P35) oturumda Kayıt Tarihi kesim gününden sonra olan taksit kartı durdurur, adıyla", () => {
    assert.match(tek("P35", "yenile:k-sonrasi").neOldu, /1 kayıt eklendi, değiştirildi ya da silindi: “Cari ABC” carisinin 10\.01\.2027 tarihli 300,00 TL taksit kartı \(“Buzdolabı Kartı”\)\.$/);
  });
  it("(P36) KDV nedeni ile yeni yılda iadesi olan fatura aynı listede", () => {
    tek("P36", "kdv-mahsup-yapilmamis");
    assert.match(tek("P36", "yenile:iadeli-fatura").neOldu, /Cari P36/);
  });
  it("(P37) k-sonrasi: kaydın carisi, günü, tutarı; kilit adımı", () => {
    const row = tek("tahsilat", "yenile:k-sonrasi");
    assert.match(row.neOldu, /31\.12\.2026 tarihinden sonra tarihli 1 kayıt eklendi, değiştirildi ya da silindi: “Cari ABC” carisinin 05\.01\.2027 tarihli 500,00 TL tahsilatı\.$/);
    assert.equal(row.neYapmali[1].replace(/\.$/, ""), KILIT_ADIMI);
  });
  it("(P37) tasinan-kalem: çek ve şüpheli alacak adıyla", () => {
    const row = tek("evrak", "yenile:tasinan-kalem");
    assert.equal(row.neOldu, "Düzeltme yeni yıla taşınan kaydı değiştiriyor: “Cari ABC” carisinin 15.03.2027 vadeli 5.000,00 TL çeki (no 123456) · şüphelide: “Cari ABC” carisinin 10.12.2026 tarihli 900,00 TL şüpheli alacağı.");
    assert.equal(row.neYapmali[1].replace(/\.$/, ""), KILIT_ADIMI);
  });
  it("(P37) taksit-tahsilati: düzeltmenin türleri", () => {
    const row = tek("taksit", "yenile:taksit-tahsilati");
    assert.match(row.neYapmali[0], /bu kartın taksitlerini azaltan düzeltmeyi \(iade, iptal, taksitleri yeniden dağıtma, kartı silme\) geri alın\.?$/);
    assert.equal(row.neYapmali[1].replace(/\.$/, ""), KILIT_ADIMI);
  });
  it("(P37) şüphelideki fatura iptal / iade edildi: borç şüphelinin altına indi", () => {
    for (const [ad, olan] of [["supheliIptal", /^“Cari Z4”: \S+ \(950,00 TL\) iptal edildi; carinin borcu 410,00 TL, şüphelideki 1\.000,00 TL\.$/], ["supheliIade", /^“Cari Z4”: \S+: 950,00 TL fatura için 500,00 TL iade yazıldı; carinin borcu 860,00 TL, şüphelideki 1\.000,00 TL\.$/]]) {
      const row = tek(ad, "degismez");
      assert.equal(row.baslik, "Şüphelideki Tutar Borçtan Büyük Kaldı");
      assert.match(row.neOldu, olan);
      assert.equal(row.neden.replace(/\.$/, ""), "Şüpheliye alınan tutar carinin borcundan büyük olamaz");
      assert.deepEqual(row.neYapmali.map(step => step.replace(/\.$/, "")), ["Oturumu Vazgeç ile kapatın", "Yeni yılda önce şüpheli alacağı azaltın, sonra bu faturanın iadesini girin"]);
    }
  });
});
