// 2.5.8 Yıl sonu devri, yedek ve güncellemede teklif ile sipariş (docs/devir/2.5.8-TEKLIF-PLANI.md kural 3, 9, 11, 14; 2.5.8-GOREVLER/T2-teklif-devir.md). Beklenen sayılar elle yazıldı; devirli dosya
// ayrıca devredilmemiş ikiziyle karşılaştırılır.
// "Nasıl bozulur?": sınır bir gün kayar (31.12 / 01.01) · ikinci devirde yalnız son arşiv okunur · Aralık'ta biten ya da kapatılan sipariş yeniden açılır · Ocak taslağı kaybolur · kaporalı faturanın iadesi / iptali
// Ocak'ta · Devri Yenile'de Aralık faturası iptal edilir, kalan eski sayıda kalır · oturumda siparişten fatura yazılır · Geri Al'dan sonra bağ kopar · arşiv yokken "hepsi kaldı" denir, dosya dönünce düzelmez ·
// bağ sütunu olmayan eski arşiv "okunamadı" sayılır · yeni yılda numara eski yıldan sürer · Devir Raporu siparişleri söylemez.
// DERS 59 — hangi yanlış kod geçerdi? Arşivi okumayan: A 30/0/70, B 15/0/85, C "Açık". Yalnız 01.01'i kesim sayan: B 40 yerine 15 ya da iki kez sayıp 55. Yalnız son arşivi okuyan: ikinci devirde 60 eksik. Kaporayı
//   devirde unutan: H 2.700. Oturumun faturasını saymayan: 20 yerine 60.
import assert from "node:assert/strict";
import { renameSync, rmSync, writeFileSync } from "node:fs";
import { before, describe, it } from "node:test";
import { archiveFileOf } from "../server/lib/devir/archives.mjs";
import { boot } from "./banka-210-ortak.mjs";
import { bitir, oturum, yenileBaslat } from "./fixtures/d4c2-yenile-ortak.mjs";
import { MAYIS, OCAK, SON_GUN, SUBAT, devret, elle, gorunum, kos, once, ozet, sorgu } from "./fixtures/ikiz-255-ortak.mjs";
import { islemler, saat } from "./fixtures/para-254-ortak.mjs";
import { dataDirOf, geriAl, liveOf } from "./fixtures/devir-d4c1-ortak.mjs";
import { siparisDevirIkizi } from "./fixtures/siparis-devir-rastgele-258.mjs";
import { duzenleGovdesi } from "./fixtures/siparis-fatura-258.mjs";
import { TAMAM, siparisIsleri } from "./fixtures/siparis-devir-258.mjs";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const gunOf = kisa => `${kisa.endsWith(".12") ? "2026" : "2027"}-${kisa.slice(3)}-${kisa.slice(0, 2)}`;

// Sipariş: 100 sandalye × 30 = 3.000 TL. kesilen: [gün, miktar, ek].
const siparis = gun => elle(gun, async (p, o) => { o.s = await siparisIsleri(p).siparis(o.C, gunOf(gun), [["Sandalye", 100, 30]]); });
const kes = (gun, miktar, ek) => elle(gun, async (p, o) => {
  const f = await siparisIsleri(p).fatura(o.s, [miktar], gunOf(gun), ek);
  o.f.push(f);
  if (f.kart) o.k.push(f.kart);
});
const taslak = (gun, miktar) => elle(gun, async (p, o) => { o.t = await siparisIsleri(p).taslak(o.s, [miktar], gunOf(gun)); });
const taslagiKaydet = (gun, miktar) => elle(gun, async (p, o) => {
  await p.ok("taslak düzenle", p.api.put(p.w(`invoices/${o.t}`), { ...siparisIsleri(p).govde(o.s, [miktar], gunOf(gun)), status: "draft" }));
  await p.ok("taslağı faturaya çevir", p.api.post(p.w(`invoices/${o.t}/issue`), TAMAM));
});
const kapora = (gun, tutar) => elle(gun, (p, o) => p.kayit(o.C, "in", tutar, gunOf(gun)));
const borc = (gun, tutar) => elle(gun, (p, o) => p.kayit(o.C, "debt", tutar, gunOf(gun)));
const iade = (gun, sira, miktar) => elle(gun, async (p, o) => { o.i = await p.iade(o.C, o.f[sira], gunOf(gun), miktar); });
const iadeIptal = gun => elle(gun, (p, o) => p.iptal(o.i));
const iptal = (gun, sira) => elle(gun, (p, o) => p.iptal(o.f[sira].id));
const sil = (gun, sira) => elle(gun, (p, o) => p.ok("fatura sil", p.api.del(p.w(`invoices/${o.f[sira].id}`))));
const durum = (gun, yol) => elle(gun, (p, o) => siparisIsleri(p).durum(o.s.id, yol));
const TAKSITLI = { taksit: 5, ilkVade: "2027-02-10", avans: true };

/** sip: sipariş "durum | faturalanan/taslakta/kalan"; bakiye TL; para: 20.02.2027'de "gecikmiş · taksitlerin kalanı". */
const HUCRELER = {
  A: { ad: "60'ı Aralık'ta, 30'u Ocak'ta", adim: [siparis("01.12"), kes("20.12", 60), kes("08.01", 30)], sip: "Kısmen Faturalandı | 90/0/10", bakiye: 2700, para: "2700" },
  B: { ad: "sınır: 31 Aralık ve 1 Ocak", adim: [siparis("02.12"), kes("31.12", 25), kes("01.01", 15)], sip: "Kısmen Faturalandı | 40/0/60", bakiye: 1200, para: "1200" },
  C: { ad: "tamamı Aralık'ta; Ocak iadesi siparişi açmaz", adim: [siparis("03.12"), kes("05.12", 100), iade("08.01", 0, 10)], sip: "Tamamlandı | 100/0/0", bakiye: 2700, para: "2700" },
  D: { ad: "bir kısmı faturalanıp Aralık'ta kapatılan", adim: [siparis("04.12"), kes("05.12", 30), durum("28.12", "close")], sip: "Kapatıldı | 30/0/70", bakiye: 900, para: "900" },
  D2: { ad: "Aralık'ta kapatılan, Ocak'ta yeniden açılıp bitirilen", adim: [siparis("04.12"), kes("05.12", 30), durum("28.12", "close"), durum("08.01", "open"), kes("09.01", 70)], sip: "Tamamlandı | 100/0/0", bakiye: 3000, para: "3000" },
  E: { ad: "faturasız, Aralık'ta iptal edilen", adim: [siparis("06.12"), durum("28.12", "close")], sip: "İptal Edildi | 0/0/100", bakiye: 0, para: "0" },
  F: { ad: "devirden önce yazılmış Ocak taslağı", adim: [siparis("07.12"), kes("20.12", 60), once(taslak("03.01", 20)), taslagiKaydet("08.01", 20), taslak("09.01", 5)], sip: "Kısmen Faturalandı | 80/5/20", bakiye: 2400, para: "2400" },
  G: { ad: "kapora Aralık'ta, taksitli fatura Ocak'ta", adim: [siparis("08.12"), kapora("15.12", 1000), kes("08.01", 100, TAKSITLI)], sip: "Tamamlandı | 100/0/0", bakiye: 2000, para: "400 · 400,400,400,400,400" },
  H: { ad: "kaporalı taksitli fatura Aralık'ta, iadesi Ocak'ta", adim: [siparis("09.12"), kapora("15.12", 1000), kes("20.12", 100, TAKSITLI), iade("08.01", 0, 10)], sip: "Tamamlandı | 100/0/0", bakiye: 1700, para: "100 · 100,400,400,400,400" },
  I: { ad: "aynısı, iade iptal edilir", adim: [siparis("09.12"), kapora("15.12", 1000), kes("20.12", 100, TAKSITLI), iade("08.01", 0, 10), iadeIptal("09.01")], sip: "Tamamlandı | 100/0/0", bakiye: 2000, para: "400 · 400,400,400,400,400" },
  J: { ad: "Ocak faturası iptal edilir, öbürü silinir", adim: [siparis("10.12"), kes("20.12", 60), kes("08.01", 20), iptal("09.01", 1), kes("09.01", 10), sil("10.01", 2)], sip: "Kısmen Faturalandı | 60/0/40", bakiye: 1800, para: "1800" },
  K: { ad: "iade devirden önce, 3 Ocak'ta", adim: [siparis("11.12"), kes("20.12", 60), once(iade("03.01", 0, 10))], sip: "Kısmen Faturalandı | 60/0/40", bakiye: 1500, para: "1500" },
  L: { ad: "eski borcu olan müşterinin kaporası", adim: [siparis("12.12"), borc("12.12", 300), kapora("15.12", 1000), kes("08.01", 100, TAKSITLI)], sip: "Tamamlandı | 100/0/0", bakiye: 2300, para: "460 · 460,460,460,460,460" },
  M: { ad: "kaporalı taksitli Ocak faturası iptal edilir, yeniden kesilir", adim: [siparis("13.12"), kapora("15.12", 1000), kes("08.01", 100, TAKSITLI), iptal("09.01", 0), elle("09.01", (p, o) => { o.k = []; }), kes("11.01", 50, TAKSITLI)], sip: "Kısmen Faturalandı | 50/0/50", bakiye: 500, para: "100 · 100,100,100,100,100" },
};
const siparisler = async (p, O) => {
  const i = siparisIsleri(p);
  const out = {};
  for (const [no, o] of Object.entries(O)) {
    const goruntu = await i.ozet(o.s.id);
    assert.equal(await i.listede(o.s.id), goruntu.split(" | ")[0], `${no}: liste ile kart aynı durumu gösterir`);
    out[no] = goruntu;
  }
  return out;
};

describe("yıl sonu devri: devirli = devirsiz", () => {
  const r = {};
  before(async () => {
    for (const [ad, devirli] of [["devirsiz", false], ["devirli", true]]) r[ad] = await kos({ devirli, hucreler: HUCRELER, okumalar: [OCAK, SUBAT, MAYIS], sonra: ({ p, O }) => siparisler(p, O) });
  }, { timeout: 300_000 });
  for (const [no, h] of Object.entries(HUCRELER))
    it(`(${no}) ${h.ad}`, () => {
      for (const ad of ["devirsiz", "devirli"]) assert.deepEqual([r[ad].ek[no], r[ad][SUBAT][no].bakiye / 100, ozet(r[ad][SUBAT][no])], [h.sip, h.bakiye, h.para], ad);
      for (const gun of [OCAK, SUBAT, MAYIS]) assert.deepEqual(r.devirli[gun][no], r.devirsiz[gun][no], `${gun}: bütün ekran ve raporlar`);
    });
});

// Devri Yenile (25.01.2027): devirli dosyada düzeltme oturumunda, ikizinde kilit açılıp aynı düzeltme. duzelt(p, o, i): Aralık faturasına yapılan iş.
const miktar = (sira, yeni) => async (p, o) => {
  const doc = await p.ok("fatura oku", p.api.get(p.w(`invoices/${o.f[sira].id}`)));
  const govde = duzenleGovdesi(doc);
  govde.lines[0].qty = yeni;
  await p.ok(`Aralık faturası ${yeni} adet`, p.api.post(p.w(`invoices/${o.f[sira].id}/edit`), { ...govde, ...TAMAM }));
};
const arIptal = sira => async (p, o) => {
  await p.iptal(o.f[sira].id);
  o.k = []; // faturanın kartı da gider
};
const YENILE = {
  Y1: { ad: "Aralık faturası iptal edilir", adim: [siparis("01.12"), kes("20.12", 60), kes("08.01", 10)], duzelt: arIptal(0), once: "Kısmen Faturalandı | 70/0/30", sip: "Kısmen Faturalandı | 10/0/90", bakiye: 300 },
  Y2: { ad: "Aralık faturası 60'tan 20'ye düşer", adim: [siparis("02.12"), kes("20.12", 60), kes("08.01", 30)], duzelt: miktar(0, 20), once: "Kısmen Faturalandı | 90/0/10", sip: "Kısmen Faturalandı | 50/0/50", bakiye: 1500 },
  Y3: { ad: "tamamı faturalanmışken 55'e düşer: sipariş yeniden açılır", adim: [siparis("03.12"), kes("20.12", 100)], duzelt: miktar(0, 55), once: "Tamamlandı | 100/0/0", sip: "Kısmen Faturalandı | 55/0/45", bakiye: 1650 },
  Y4: { ad: "kaporalı taksitli Aralık faturası iptal edilir: para müşterinin alacağı", adim: [siparis("04.12"), kapora("15.12", 1000), kes("20.12", 100, TAKSITLI)], duzelt: arIptal(0), once: "Tamamlandı | 100/0/0", sip: "Açık | 0/0/100", bakiye: -1000 },
  Y5: { ad: "kapatılmış siparişin tek faturası iptal edilir", adim: [siparis("05.12"), kes("20.12", 30), durum("28.12", "close")], duzelt: arIptal(0), once: "Kapatıldı | 30/0/70", sip: "İptal Edildi | 0/0/100", bakiye: 0 },
  Y6: { ad: "dokunulmayan sipariş", adim: [siparis("06.12"), kes("20.12", 60), once(taslak("03.01", 20))], once: "Kısmen Faturalandı | 60/20/40", sip: "Kısmen Faturalandı | 60/20/40", bakiye: 1800 },
};
const RET = /yeni yılın faturaları bu dosyada görünmediği için siparişin kalanı yanlış çıkardı\. Oturumu bitirip/;
const reddi = async (ad, istek, status, code, metin) => {
  const res = await istek;
  const ileti = String(res.data?.error || res.error || "");
  assert.deepEqual([ad, res.status, res.data?.code ?? res.code], [ad, status, code], JSON.stringify(res.data).slice(0, 400));
  assert.match(ileti, metin, ad);
};

describe("Devri Yenile: oturumda sipariş yazılmaz, düzeltilen Aralık faturası yeni yılda kalana yansır", () => {
  const r = {};
  const ekran = async (p, O) => ({ sip: await siparisler(p, O), para: await gorunum(p, O) });
  before(async () => {
    for (const [ad, devirli] of [["devirsiz", false], ["devirli", true]])
      r[ad] = (await kos({
        devirli, hucreler: YENILE, okumalar: [OCAK], raporlu: false,
        sonra: async ({ p, O, side, company, s }) => {
          s.gun("2027-01-25");
          const ilk = await siparisler(p, O);
          let job = null;
          let q = p;
          if (devirli) {
            job = await yenileBaslat(side.api, company);
            q = islemler(side.api, company, url => oturum(url, company, job));
            await yazilmaz(q, O, side.api, url => oturum(url, company, job));
            await q.ok("oturumun kilidi", side.api.put(oturum("/api/admin/period-lock", company, job), { lockedUntil: "2026-11-30", force: true }));
            await reddi("miktar artar", artir(q, O.Y6), 409, "order-renewing", /^SIP2026\d{6} siparişinden yazılan faturanın miktarı devir düzeltme oturumunda artırılmaz: .* fazlası için oturumu bitirip siparişten çalışma yılında yeni fatura yazın\.$/);
          } else await p.kilit("2026-11-30");
          for (const [no, h] of Object.entries(YENILE)) await h.duzelt?.(q, O[no]);
          if (devirli) {
            const son = await bitir(side.api, job);
            assert.equal(son.state, "done", JSON.stringify(son.nedenler || son).slice(0, 900));
          } else await p.kilit(SON_GUN);
          await p.mutabakat("düzeltmeden sonra");
          return { ilk, ...(await ekran(p, O)) };
        },
      })).ek;
  }, { timeout: 300_000 });
  const artir = async (q, o) => {
    const govde = duzenleGovdesi(await q.ok("fatura oku", q.api.get(q.w(`invoices/${o.f[0].id}`))));
    govde.lines[0].qty = 61;
    return q.api.post(q.w(`invoices/${o.f[0].id}/edit`), { ...govde, ...TAMAM });
  };
  /** Oturumda yazmanın her yolu kapalı; hiçbiri oturumun dosyasını değiştirmez. */
  async function yazilmaz(q, O, api, adres) {
    const i = siparisIsleri(q);
    const s = O.Y6.s;
    const once = await i.oku(s.id);
    const govde = { kind: "order", accountId: O.Y6.C, issueDate: "2026-12-10", lines: [{ name: "Masa", qty: 1, unit: "Adet", unitPrice: 10, vatRate: 0 }] };
    for (const [ad, istek] of [
      ["yeni teklif", api.post(q.w("offers"), { ...govde, kind: "offer" })], ["yeni sipariş", api.post(q.w("offers"), govde)], ["düzenle", api.put(q.w(`offers/${s.id}`), { ...govde, updatedAt: once.updatedAt })],
      ["sil", api.del(q.w(`offers/${s.id}`))], ...["accept", "reject", "reopen", "close", "open"].map(yol => [yol, api.post(q.w(`offers/${s.id}/${yol}`), {})]),
    ]) await reddi(ad, istek, 403, "devir-renew-read-only", RET);
    await reddi("Silinenler'den geri yükle", api.post(adres("/api/admin/trash/restore"), { id: `order:${s.id}` }), 403, "devir-renew-read-only", /Teklif ve siparişi oturumu bitirip çalışma yılında geri yükleyin/);
    for (const status of ["issued", "draft"]) await reddi(`siparişten ${status}`, i.faturaDene(s, [1], "2026-12-20", { status }), 409, "order-renewing", RET);
    await reddi("taslak faturaya çevrilir", api.post(q.w(`invoices/${O.Y6.t}/issue`), TAMAM), 409, "order-renewing", RET);
    assert.deepEqual(await i.oku(s.id), once, "sipariş oturumda da aynen okunur");
  }
  for (const [no, h] of Object.entries(YENILE))
    it(`(${no}) ${h.ad}`, () => {
      for (const ad of ["devirsiz", "devirli"]) assert.deepEqual([r[ad].ilk[no], r[ad].sip[no], r[ad].para[no].bakiye / 100], [h.once, h.sip, h.bakiye], ad);
      assert.deepEqual(r.devirli.para[no], r.devirsiz.para[no], "bütün ekran ve raporlar");
    });
});

// Uzun koşu: SIPARIS_DEVIR_TOHUM=1,2,3 SIPARIS_DEVIR_ISLEM=300 node --test test/siparis-devir-258.test.mjs
describe("tohumlu rastgele ikiz: sipariş, parça fatura, geri alınan işler, devir, Devri Yenile, ikinci devir", () => {
  const islem = Number(process.env.SIPARIS_DEVIR_ISLEM) || 100;
  for (const tohum of (process.env.SIPARIS_DEVIR_TOHUM || "11").split(",").map(Number))
    it(`tohum ${tohum}, ${islem} işlem: devirli = devirsiz`, { timeout: 300_000 }, async () => {
      const { fark, say } = await siparisDevirIkizi({ tohum, islem, cari: Math.max(5, Math.round(islem / 35)) });
      assert.ok(say.ok > islem * 0.6 && say.duzeltme > 0, `koşu boşa geçmedi: ${JSON.stringify(say)}`);
      assert.deepEqual(fark, []);
    });
});

/** Devredilecek şirket (002); gün elle ilerletilir. */
async function ac(ilk) {
  const s = saat(ilk);
  const side = await boot({ now: s.now });
  const { company } = (await side.api.post("/api/companies", { name: "Sipariş Devri" })).data;
  const p = islemler(side.api, company.id);
  return { s, side, company, p, i: siparisIsleri(p), api: side.api, kapat: () => side.server.close() };
}
const baglar = dosya => JSON.stringify([
  sorgu(dosya, "SELECT * FROM trade_docs ORDER BY id"), sorgu(dosya, "SELECT * FROM trade_doc_lines ORDER BY id"), sorgu(dosya, "SELECT id, invoice_id, qty, order_line_id FROM invoice_lines WHERE order_line_id <> '' ORDER BY id"),
]);

describe("Devri Geri Al", () => {
  it("sipariş, kalan ve fatura bağı devirden önceki hâlinde; devirden sonra girilen sipariş ve teklif sayısıyla söylenir", { timeout: 120_000 }, async () => {
    const { s, side, company, p, i, api, kapat } = await ac("2026-12-01");
    try {
      const C = await p.cari("Geri Ltd");
      const bir = await i.siparis(C, "2026-12-01", [["Sandalye", 100, 30]]);
      const iki = await i.siparis(C, "2026-12-02", [["Masa", 10, 200]]);
      s.gun("2026-12-20");
      await i.fatura(bir, [60], "2026-12-20");
      s.gun("2027-01-03");
      await i.fatura(bir, [5], "2027-01-03");
      const dosya = liveOf(side, company.id);
      const [once, kalanlar] = [baglar(dosya), [await i.ozet(bir.id), await i.ozet(iki.id)]];
      assert.deepEqual(kalanlar, ["Kısmen Faturalandı | 65/0/35", "Açık | 0/0/10"]);
      s.gun("2027-01-05");
      await devret(api, company.id);
      assert.deepEqual([await i.ozet(bir.id), await i.ozet(iki.id)], kalanlar, "devir kalanı değiştirmez");
      // Devirden sonra: yeni sipariş ve teklif, eski siparişte kapatma ve fatura.
      s.gun("2027-01-08");
      const yeni = await i.siparis(C, "2027-01-08", [["Raf", 4, 50]]);
      await i.teklif(C, "2027-01-08", [["Raf", 4, 50]]);
      await i.durum(iki.id, "close");
      await i.fatura(bir, [35], "2027-01-08");
      const { info, job } = await geriAl(api, { company: company.id, code: company.code });
      assert.equal(job.state, "done", JSON.stringify(job).slice(0, 600));
      assert.deepEqual(info.sonrakiKayit.tablolar.find(row => row.tablo === "trade_docs"), { tablo: "trade_docs", ad: "Teklif ve Siparişler", eklenen: 2, degisen: 1, silinen: 0 });
      assert.equal(baglar(dosya), once, "belgeler, satırlar ve fatura bağları satır satır aynı");
      assert.deepEqual([await i.ozet(bir.id), await i.ozet(iki.id)], kalanlar);
      assert.equal((await api.get(p.w(`offers/${yeni.id}`))).status, 404);
      // Aynı yıl yeniden devredilir: kalan yine doğru.
      await devret(api, company.id);
      assert.deepEqual([await i.ozet(bir.id), await i.ozet(iki.id)], kalanlar, "yeniden devir");
    } finally {
      await kapat();
    }
  });
});

describe("ikinci devir, arşivin kaybı ve numara", () => {
  it("iki arşiv birlikte sayılır; biri açılamazsa kalan hesaplanamaz ve fatura durur, dosya dönünce kendiliğinden düzelir; numara her yıl 1'den; rapor sayıyı yazar", { timeout: 180_000 }, async () => {
    const { s, side, company, p, i, api, kapat } = await ac("2026-12-01");
    try {
      const C = await p.cari("İki Yıl Ltd");
      const bir = await i.siparis(C, "2026-12-01", [["Sandalye", 100, 30], ["Masa", 7, 200]]);
      const kapali = await i.siparis(C, "2026-12-02", [["Raf", 10, 50]]);
      const silinen = await i.siparis(C, "2026-12-03", [["Dolap", 1, 50]]);
      await i.teklif(C, "2026-12-03", [["Dolap", 1, 50]]);
      assert.deepEqual([bir, kapali, silinen].map(x => x.number), ["SIP2026000001", "SIP2026000002", "SIP2026000003"]);
      await p.ok("sil", api.del(p.w(`offers/${silinen.id}`)));
      s.gun("2026-12-20");
      await i.fatura(bir, [20, 3], "2026-12-20");
      await i.fatura(kapali, [4], "2026-12-20");
      const asil = await p.fatura(C, "2026-12-20", 2, { rest: "open" });
      s.gun("2027-01-05");
      const rapor = async () => (await p.ok("Devir Raporu", api.get(`/api/admin/devir/rapor?company=${company.id}&year=${s.now().getFullYear() - 1}`)));
      await devret(api, company.id);
      const gecen = r => (r.rapor || r).rows.filter(row => row[1] === "Yeni Yıla Geçen Teklif ve Sipariş").map(row => row[2]);
      assert.deepEqual(gecen(await rapor()), ["1 teklif, 2 sipariş — kendi numarasıyla arşivde de yeni yılda da durur"]);
      // Yeni yılın numarası 1'den; geçen yıla tarih atılan belge geçen yılın sırasını sürdürür, silinen numara yeniden verilmez.
      const ocak = await i.siparis(C, "2027-01-05", [["Sehpa", 8, 25]]);
      const teklif = await i.teklif(C, "2027-01-05", [["Sehpa", 8, 25]]);
      const gecikme = await i.siparis(C, "2026-12-30", [["Sehpa", 1, 25]]);
      assert.deepEqual([ocak.number, teklif.number, gecikme.number, (await i.oku(bir.id)).number], ["SIP2027000001", "TKF2027000001", "SIP2026000004", "SIP2026000001"]);
      await i.durum(kapali.id, "close");
      s.gun("2027-06-15");
      await i.fatura(bir, [30, 0], "2027-06-15");
      await i.fatura(ocak, [8], "2027-06-15");
      s.gun("2028-01-05");
      await devret(api, company.id, "2027-12-31");
      assert.deepEqual(gecen(await rapor()), ["2 teklif, 4 sipariş — kendi numarasıyla arşivde de yeni yılda da durur"]);
      s.gun("2028-01-10");
      await i.fatura(bir, [10, 1], "2028-01-10");
      const beklenen = { bir: "Kısmen Faturalandı | 60/0/40 · 4/0/3", kapali: "Kapatıldı | 4/0/6", ocak: "Tamamlandı | 8/0/0" };
      const goruntu = async () => ({ bir: await i.ozet(bir.id), kapali: await i.ozet(kapali.id), ocak: await i.ozet(ocak.id) });
      assert.deepEqual(await goruntu(), beklenen);
      assert.deepEqual([(await i.siparis(C, "2028-01-10", [["Sehpa", 1, 25]])).number, (await i.teklif(C, "2028-01-10", [["Sehpa", 1, 25]])).number], ["SIP2028000001", "TKF2028000001"]);
      assert.deepEqual((await i.oku(bir.id)).invoices.map(row => row.archivedYear), ["2026", "2027", ""], "faturaları yılıyla listelenir");
      await reddi("41 yazılamaz", i.faturaDene(bir, [41, 0], "2028-01-10", { force: true }), 409, "order-exceeds", /kalan 40 Adet, siz 41 yazdınız/);
      // Arşivin biri yok ya da bozuk.
      for (const yil of ["2026", "2027"]) {
        const dosya = archiveFileOf(dataDirOf(side, company.id), yil);
        for (const hal of ["yok", "bozuk"]) {
          renameSync(dosya, `${dosya}.saklanan`);
          if (hal === "bozuk") writeFileSync(dosya, "bu bir veri dosyası değil ".repeat(400));
          const neden = new RegExp(`${yil} arşivi açılamadı \\(dosya bulunamadı ya da bozuk\\); o yıl kesilen faturalar sayılamıyor\\. Destek ekibini arayın; arşiv devir yedeğinde duruyor\\.`);
          assert.equal(await i.ozet(bir.id), "Kalan Hesaplanamıyor | null/0/null · null/0/null", `${yil} ${hal}`);
          assert.match((await i.oku(bir.id)).remainingError, neden);
          await reddi(`${yil} ${hal}: fatura`, i.faturaDene(bir, [1, 0], "2028-01-10"), 409, "order-remaining-unknown", neden);
          assert.equal(await i.listede(bir.id), "Kalan Hesaplanamıyor");
          // S-258-96 = A: arşivi geri yükleyen düğme yok; iade iletisi de aynı yolu söyler.
          const iade = { kind: `${asil.kind}_return`, accountId: C, originalId: `arsiv:${yil}:${asil.id}`, issueDate: "2028-01-10", lines: [{ originLineId: asil.line, qty: 1, unitPrice: asil.fiyat }], payment: { rest: "open" } };
          await reddi(`${yil} ${hal}: iade`, api.post(p.w("invoices"), iade), 503, "return-archive-unreadable", /hiçbir kayıt değişmedi\. Destek ekibini arayın; arşiv devir yedeğinde duruyor\. Arşiv yerine konunca iadeyi yeniden kaydedin\.$/);
          const siparissiz = await p.fatura(C, "2028-01-10", 1, { rest: "open" });
          await p.iptal(siparissiz.id);
          if (hal === "bozuk") rmSync(dosya);
          renameSync(`${dosya}.saklanan`, dosya);
          assert.deepEqual(await goruntu(), beklenen, `${yil} ${hal}: dosya dönünce`);
        }
      }
      await i.fatura(bir, [40, 3], "2028-01-10");
      assert.equal(await i.ozet(bir.id), "Tamamlandı | 100/0/0 · 7/0/0");
      await p.mutabakat("ikinci devirden sonra");
    } finally {
      await kapat();
    }
  });
});
