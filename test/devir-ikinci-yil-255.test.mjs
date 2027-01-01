// 2.5.5 para-2 — İKİNCİ YIL DEVRİ (2026 ve 2027 ardı ardına devredilir; okuma 2028'de). S-KD3-3 = a (KULLANICI): iki kez devredilmiş dosya hiç devredilmemiş dosya gibi davranır.
// KÂHİN (ders 5): (1) elle yazılmış sayılar; (2) aynı adımların devredilmemiş ikizi. İlk devir ayrıca v2.5.4'ün GERÇEK koduyla (H17, H18, H25, H27, H28, H33).
// Eski davranış: bekleyen POS devir kalemine bağlıysa ve bankaya verilmiş çek ikinci devre girerse devir duruyordu (H1–H3, H29, H30); 2027'nin iadesi 2028'de sayılmıyordu (H6, H8); taşınan fatura
//   "Borç Yaz" adıyla ve kalan tutarıyla görünüyordu (H11–H13); iki yılın kârı 590'da tek satırda birleşiyordu (H19–H25, S-255-21 = A).
// DERS 59 — hangi yanlış kod hangi hücrede kırmızı: bağı kesip parayı düşmeyen: H1 (500) · iki kez düşen: H1 (−100) · bağı yitiren: H2 · kısmi aktarımı atlayan: H3 · bütün bağları silen: H12 ·
//   sonraki arşivi kesimsiz sayan: H5 · iptal edilmiş iadeyi sayan: H7 · oturumdaki yılı arşivden de sayan: H9 · okunamayan arşivi boş sayan: H10 · yılı en dıştan okuyan: H11, H12 · numarayı düşüren: H11,
//   H13 · kartı düşüren: H18 (0) · kapanıştan sonra aktaran: H19 · yılları netleyen: H20 · fişi kendi yılına sayan: H21 · iki yılı bir yıla yazan: H22 · bütün 590'ı aktaran: H23 · müşavirin aldığı kârı yeniden aktaran: H23b (570.2026 100.000 + 570 105.000, 590 −20.000) · fişi yinelenen: H24 ·
//   0 tutarlı fiş yazan: H26 · eski açılış fişini tek yıl sayan: H27 · yalnız budamayı düzelten: H30 · yalnız yazan yeri düzelten: H33 · 'bank'ı hep 'portfolio' sayan: H31.
import "./fixtures/surec-saati-sabah.mjs";
import assert from "node:assert/strict";
import { mkdtempSync, renameSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { after, before, describe, it } from "node:test";
import { boot } from "./banka-210-ortak.mjs";
import { bitir, read, yenileBaslat } from "./fixtures/d4c2-yenile-ortak.mjs";
import { previewOf } from "./fixtures/devir-d4b1-ortak.mjs";
import { at, waitJob } from "./fixtures/devir-d4b2-ortak.mjs";
import { geriAl, tablesOf } from "./fixtures/devir-d4c1-ortak.mjs";
import { hucreKurus, islemler, kurus, raporSatirlari, saat, taksit } from "./fixtures/para-254-ortak.mjs";
import { bootVersion, tagsAvailable } from "./guvenilirlik/surumler.mjs";
import { removeTestDir } from "./helpers.mjs";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const ESKI = "v2.5.4";
const DEVIRLER = { "2027-01-05": "2026-12-31", "2028-01-05": "2027-12-31" };
const [D2, OCAK, SUBAT, SON] = ["2028-01-05", "2028-01-20", "2028-02-20", "2028-03-12"];
const TL = value => kurus(value) / 100;

// ---------- adımlar: [gün, işlev(p, o)] ----------
const fatura = (gun, adet, fiyat, vade, odeme = { rest: "open" }) => [gun, async (p, o) => { o.f.push({ ...(await p.fatura(o.C, gun, adet, odeme, { fiyat, vade })), tutar: adet * fiyat }); }];
const taksitliFatura = (gun, adet, fiyat, taksitSayisi, ilk) => [gun, async (p, o) => {
  const f = await p.fatura(o.C, gun, adet, { ...taksit(taksitSayisi), installments: { count: taksitSayisi, firstDue: ilk, everyMonths: 1 } }, { fiyat });
  o.f.push(f);
  o.k.push((await p.ok("fatura", p.api.get(p.w(`invoices/${f.id}`)))).planId);
}];
const iade = (gun, adet, sira = 0) => [gun, async (p, o) => { o.iadeler.push(await p.iade(o.C, o.f[sira], gun, adet)); }];
const kart = (gun, toplam, adet, ilk) => [gun, async (p, o) => { o.k.push(await p.kart(o.C, gun, toplam, adet, ilk)); }];
const para = (gun, tutar, ek = {}) => [gun, (p, o) => p.kayit(o.C, "in", tutar, gun, ek)];
const borcYaz = (gun, tutar) => [gun, (p, o) => p.kayit(o.C, "debt", tutar, gun)];
/** Faturaya bağlı tahsilat: 'Kapatılacak Fatura' listesinin tek satırı (devirli dosyada devir kalemi). */
const bagli = (gun, tutar, ek = {}) => [gun, async (p, o) => { const [f] = await p.secici(o.C); assert.ok(f, "Kapatılacak Fatura listesi dolu"); return p.kayit(o.C, "in", tutar, gun, { invoiceId: f.id, ...ek }); }];
const pos = taksitSayisi => (p, o) => ({ method: "card", posId: o.g.pos, posInstallments: taksitSayisi });
const posla = (gun, tutar, taksitSayisi, baglanir = true) => [gun, (p, o) => (baglanir ? bagli(gun, tutar, pos(taksitSayisi)(p, o)) : para(gun, tutar, pos(taksitSayisi)(p, o)))[1](p, o)];
const supheli = (gun, tutar) => [gun, (p, o) => p.supheli(o.C, tutar, gun)];
const supheliyiCoz = gun => [gun, async (p, o) => {
  const { records } = await p.ok("şüpheli kayıtlar", p.api.get(p.w(`accounts/${o.C}/doubtful`)));
  await p.ok("Şüpheliden Çıkar", p.api.post(p.w(`accounts/${o.C}/doubtful/${records.find(row => row.status === "open").id}/release`), { date: gun, reason: "other", note: "x" }));
}];
const kartKapat = gun => [gun, (p, o) => p.ok("kart kapat", p.api.put(p.w(`plans/${o.k[0]}`), { status: "closed" }))];
const taksite = (gun, no, tutar) => [gun, async (p, o) => {
  const { items } = await p.ok("kart", p.api.get(p.w(`plans/${o.k[0]}`)));
  await p.ok("taksite", p.api.post(p.w(`plans/${o.k[0]}/entries`), { kind: "in", amount: String(tutar), method: "cash", date: gun, itemId: items[no].id, similarOk: true, cashForce: true }));
}];
const taksitSil = (gun, no) => [gun, async (p, o) => {
  const { items } = await p.ok("kart", p.api.get(p.w(`plans/${o.k[0]}`)));
  await p.ok("taksit sil", p.api.del(p.w(`plans/${o.k[0]}/items/${items[no].id}`)));
}];
let evrakNo = 0;
const cek = (gun, tutar, vade) => [gun, async (p, o) => { o.cek = (await p.ok("çek", p.api.post(p.w("cheques"), { direction: "in", instrument: "cheque", accountId: o.C, amount: String(tutar), issueDate: gun, dueDate: vade, serialNo: `C-${(evrakNo += 1)}`, bank: "Ziraat" }))).id; }];
const evrakIsle = (gun, body) => [gun, (p, o) => p.ok(body.action, p.api.post(p.w(`cheques/${o.cek}/actions`), { cashForce: true, date: gun, ...body, ...(body.action === "bank-deposit" ? { bankAccountId: o.g.banka } : {}) }))];
const bankaya = gun => evrakIsle(gun, { action: "bank-deposit" });
const sakla = (gun, ad, f) => [gun, async (p, o) => { o.g.ek ||= {}; o.not[ad] = await f(p, o); }];

const POS_FATURA = fatura("2026-12-01", 1, 500, "2027-02-10");
const IADELI = [fatura("2026-12-01", 3, 300, "2027-02-10"), iade("2027-03-10", 2)];
const CEKLI = [fatura("2026-12-01", 1, 800, "2027-02-10"), cek("2026-12-05", 500, "2028-02-10")];
/** Reddedilen iade: yanıt kodu, ileti ve dosyadaki iade sayısı (önce / sonra). */
const iadeReddi = (gun, adet) => [gun, async (p, o) => {
  const say = async () => read(o.g.dosya(), "SELECT COUNT(*) AS n FROM invoices WHERE account_id = ? AND kind = 'sale_return'", o.C)[0].n;
  const once = await say();
  const f = o.f[0];
  const res = await p.api.post(p.w("invoices"), { kind: "sale_return", accountId: o.C, originalId: f.arsiv || f.id, issueDate: gun, lines: [{ originLineId: f.line, name: "Hizmet", qty: adet, unitPrice: f.fiyat, discountRate: 0, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true, cashForce: true });
  o.not.ret = { kod: res.status, ileti: res.error || res.data?.error || JSON.stringify(res.data), kayit: (await say()) - once };
}];
const aramada = async (p, C, adres = p.w) => ((await p.ok("iade arama", p.api.get(adres(`invoices/returnable?side=sale&account=${C}`)))).invoices || []).map(row => row.lines.map(line => line.left).join("/")).join(" ");

// ---------- hücreler ----------
const GRUPLAR = {
  genel: {
    H4: { adim: [borcYaz("2026-11-02", 500), para("2027-12-28", 300)] },
    H5: { adim: [...IADELI, iade("2028-03-10", 1), iadeReddi("2028-03-11", 1)] },
    H7: { adim: [fatura("2026-12-01", 3, 300, "2027-02-10"), iade("2027-03-10", 2), ["2027-03-11", (p, o) => p.iptal(o.iadeler[0])], iade("2028-03-10", 3)] },
    H8: { adim: [...IADELI, sakla("2028-01-20", "arama", (p, o) => aramada(p, o.C))] },
    H11: { adim: [fatura("2026-12-01", 1, 200, "2028-02-10"), supheli("2026-12-10", 100)] },
    H12: { adim: [fatura("2026-12-01", 1, 800, "2028-02-10"), bagli("2026-12-10", 500)] },
    H13: { adim: [["2026-12-01", async (p, o) => { o.f.push(await p.fatura(o.C, "2026-12-01", 1, { cash: [{ amount: 100, method: "cash" }], rest: "open" }, { fiyat: 100, vade: "2027-01-10" })); }], iade("2026-12-15", 1)] },
    H14: { adim: [kart("2026-12-01", 400, 1, "2028-03-01"), supheli("2026-12-10", 200), supheliyiCoz("2027-02-10")] },
    H15: { adim: [borcYaz("2026-06-08", 300)] },
    H16: { adim: [kart("2026-12-01", 900, 3, "2028-02-01"), taksite("2026-12-10", 2, 300)] },
    H31: { adim: [...CEKLI, bankaya("2027-03-01")] },
    H32: { adim: [...CEKLI, bankaya("2026-12-20"), evrakIsle("2027-06-10", { action: "bounce" })] },
    H36: { adim: [fatura("2026-11-17", 12, 50, "2027-01-10"), bagli("2026-12-18", 600), iade("2026-12-20", 1)] },
  },
  pos: {
    H1: { adim: [POS_FATURA, posla("2027-12-28", 300, 1)] },
    H3: { adim: [POS_FATURA, posla("2027-11-21", 300, 3)] },
  },
  tahsilde: { H29: { adim: [...CEKLI, bankaya("2026-12-20"), evrakIsle("2028-02-10", { action: "collect", method: "bank" })] } },
  geriAlinan: { H30: { adim: [...CEKLI, bankaya("2026-12-20"), evrakIsle("2027-03-01", { action: "bank-withdraw" })] } },
};
const SUPHELI_KART = { H18: { adim: [fatura("2026-12-01", 1, 400, "2028-06-10"), supheli("2026-12-02", 400), kart("2026-12-05", 300, 1, "2027-01-10"), supheli("2026-12-10", 150), kartKapat("2026-12-15")] } };

// ---------- koşu ----------
const kapanis = [];
after(async () => { for (const f of kapanis) await f(); });
async function devret(api, company, cutoff) {
  const govde = { company, cutoff, option: "borc-alacak" };
  const onizleme = await previewOf(api, govde);
  assert.equal(onizleme.state, "done", `ön izleme ${cutoff}: ${JSON.stringify(onizleme.error || {}).slice(0, 400)}`);
  const basla = await api.post("/api/admin/devir/uygula", { ...govde, previewId: onizleme.id });
  assert.equal(basla.status, 200, `devir ${cutoff}: ${JSON.stringify(basla.data).slice(0, 900)}`);
  const is = await waitJob(api, basla.data.id);
  assert.equal(is.state, "done", `devir ${cutoff}: ${JSON.stringify(is.nedenler || is.error || is).slice(0, 900)}`);
  return { onizleme, is };
}
const satirMetni = row => row.map(String).join(" | ");
/** Carinin ekranda görünen hâli (kuruş): kart, taksitler, Açık Faturalar, Alacak Yaşlandırma, taksit raporları, Cari Listesi, bildirim zili. */
async function gorunum(p, hucreler) {
  const adlar = Object.values(hucreler).map(o => o.ad);
  const raporlar = {};
  for (const [id, sorgu] of [["acik-faturalar", ""], ["alacak-yaslandirma", ""], ["taksit-kartlari", "planStatus=all"], ["taksit-vadeleri", "from=2026-01-01&to=2030-12-31"], ["geciken-taksitler", ""]]) {
    const rapor = await p.rapor(id, sorgu);
    assert.equal(rapor.rows.length, rapor.total, `${id}: rapor kesilmemiş`);
    const rows = raporSatirlari(id, rapor);
    raporlar[id] = Object.fromEntries(adlar.map(ad => [ad, rows.filter(row => row.includes(ad)).map(satirMetni)]));
  }
  const liste = (await p.ok("Cari Listesi", p.api.get(p.w("accounts?limit=500")))).accounts;
  const zil = await p.ok("zil", p.api.get(p.w("dues")));
  const kalemler = [...(zil.items || []), ...(zil.accountItems || []), ...(zil.invoiceItems || [])];
  const out = {};
  for (const [no, o] of Object.entries(hucreler)) {
    if (o.hata) continue;
    const kartlar = [];
    for (const id of o.k) kartlar.push(await p.taksitler(id));
    const satir = liste.find(row => row.id === o.C);
    const evrak = o.cek ? await p.ok("evrak", p.api.get(p.w(`cheques/${o.cek}`))) : null;
    out[no] = {
      ...(await p.oku(o.C)), kartlar, liste: [kurus(satir.balance), kurus(satir.overdueDebt ?? satir.overdue)],
      zil: kalemler.filter(item => (item.name || item.accountName || "").includes(o.ad)).map(item => `${item.amount}${item.partial ? " (kalan)" : ""}`),
      ...(evrak ? { evrak: [(evrak.cheque || evrak).status, (evrak.cheque || evrak).statusLabel] } : {}),
      ...Object.fromEntries(Object.entries(raporlar).map(([id, satirlar]) => [id, satirlar[o.ad]])),
    };
  }
  return out;
}
/** Grubun şirketi: adlar, banka, POS. */
async function sirketKur(ortam, ad, hucreler, kendi) {
  const company = (await ortam.api.post("/api/companies", { name: ad })).data.company.id;
  const g = { company, ad, kendi, hata: "", O: {}, gor: {}, dosya: () => path.join(ortam.app.companies.dirsOf(ortam.app.companies.get(company)).dataDir, "destekofis.sqlite") };
  const p = islemler(ortam.api, company);
  if (kendi.banka) {
    g.banka = (await p.ok("banka", p.api.post(p.w("bank/accounts"), { bankName: "Ziraat Bankası", name: "Vadesiz", kind: "demand", currency: "TRY", useCheque: true, usePos: true, opening: { date: "2026-01-01", amount: "0", confirmed: true } }))).id;
    await p.ok("POS", p.api.post(p.w("bank/pos"), {
      name: "Kesintisiz POS", bankAccountId: g.banka, kind: "physical", providerKind: "bank", tax: "bsmv_incl", valorRule: "calendar", valorDays: 7, installmentPayout: "monthly", provisionDays: 0,
      refundCommission: "proportional", validFrom: "2026-01-01", rates: [{ installments: 1, rate: "0" }, { installments: 3, rate: "0" }],
    }));
    g.pos = read(g.dosya(), "SELECT id FROM pos_terminals")[0].id;
  }
  for (const no of Object.keys(hucreler)) g.O[no] = { g, ad: `Cari ${no}`, k: [], f: [], iadeler: [], not: {}, hata: "" };
  for (const o of Object.values(g.O)) o.C = await p.cari(o.ad);
  return g;
}
const hatali = async (kayit, f) => {
  try {
    await f();
  } catch (error) {
    kayit.hata ||= error.message;
  }
};
/** Aynı adımlar iki dosyada: 'siz' hiç devredilmez, 'li' her yılın 5 Ocak'ında programın kendi devriyle devredilir. eski: 05.01.2027 dahil bütün işler v2.5.4'ün gerçek koduyla. */
async function kos(gruplar, { eski = "", okumalar = [D2, OCAK, SUBAT, SON], sonra = {} } = {}) {
  const kok = mkdtempSync(path.join(tmpdir(), "ikinci-yil-"));
  const ayar = { dataDir: path.join(kok, "data"), backupDir: path.join(kok, "backups"), maxCompanies: 40, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } };
  const s = saat("2026-06-01");
  const ortam = {};
  const guncelAc = async () => { const side = await boot({ ...ayar, now: s.now }); Object.assign(ortam, { api: side.api, app: side.app, kapat: () => side.server.app.close() }); };
  const kapat = async () => { await ortam.kapat?.(); ortam.kapat = null; };
  kapanis.push(async () => { await kapat().catch(() => {}); removeTestDir(kok); });
  if (eski) {
    const side = await bootVersion(eski, { ...ayar, now: s.now });
    Object.assign(ortam, { api: await side.login(), app: side.app, kapat: () => side.close() });
  } else await guncelAc();
  const g = {};
  for (const [ad, hucreler] of Object.entries(gruplar)) {
    const banka = ad !== "supheliKart";
    g[ad] = { siz: await sirketKur(ortam, `${ad} devirsiz`, hucreler, { banka }), li: await sirketKur(ortam, `${ad} devirli`, hucreler, { banka }) };
  }
  const gunler = [...new Set([...Object.values(gruplar).flatMap(h => Object.values(h).flatMap(({ adim }) => adim.map(([gun]) => gun))), ...okumalar, ...Object.keys(DEVIRLER), ...Object.keys(sonra), "2027-12-28", "2028-01-04"])].sort();
  for (const gun of gunler) {
    if (eski && gun > "2027-01-05" && ortam.app && !ortam.guncel) {
      await kapat();
      s.gun(gun);
      await guncelAc();
      ortam.guncel = true;
    }
    s.gun(gun);
    for (const [ad, hucreler] of Object.entries(gruplar)) for (const tur of ["siz", "li"]) {
      const grup = g[ad][tur];
      if (grup.hata) continue;
      const p = islemler(ortam.api, grup.company);
      await hatali(grup, async () => {
        if (grup.pos && gun >= "2027-12-28") await p.ok("POS aktarımı", p.api.post(p.w("bank/settle"), {}));
        if (tur === "li" && DEVIRLER[gun]) {
          grup.devir = await devret(ortam.api, grup.company, DEVIRLER[gun]);
          for (const o of Object.values(grup.O)) for (const f of o.f) f.arsiv ||= `arsiv:${DEVIRLER[gun].slice(0, 4)}:${f.id}`;
        }
        for (const [no, h] of Object.entries(hucreler)) for (const [adimGunu, f] of h.adim) if (adimGunu === gun && !grup.O[no].hata) await hatali(grup.O[no], () => f(p, grup.O[no]));
        if (sonra[gun]) await sonra[gun]({ p, grup, tur, ad, ortam });
        if (okumalar.includes(gun)) {
          grup.gor[gun] = await gorunum(p, grup.O);
          await p.mutabakat(`${ad} ${tur} ${gun}`);
        }
      });
    }
  }
  return { g, ortam, kapat };
}
/** Hücrenin iki dosyadaki görünümü; önce ikisinin de hatasız koştuğu okunur. */
function okunan(d, grup, no) {
  const { siz, li } = d.g[grup];
  for (const [ad, taraf] of [["devirsiz", siz], ["devirli", li]]) assert.equal(taraf.hata || taraf.O[no].hata, "", `${ad} dosya koştu`);
  return { siz: gun => siz.gor[gun][no], li: gun => li.gor[gun][no], o: { siz: siz.O[no], li: li.O[no] }, g: { siz, li } };
}
const ozet = r => [r.bakiye / 100, Number(r.gecikmis.split("/")[0]) / 100, r.supheli / 100];
/** Devirli ↔ elle (bakiye, gecikmiş, şüpheli) ve devirli ↔ devirsiz bütün görünüm. */
function ayni(d, grup, no, beklenen, haric = []) {
  const x = okunan(d, grup, no);
  for (const [gun, sayilar] of Object.entries(beklenen)) {
    assert.deepEqual(ozet(x.siz(gun)), sayilar, `devirsiz ↔ elle ${gun}`);
    assert.deepEqual(ozet(x.li(gun)), sayilar, `devirli ↔ elle ${gun}`);
    const sade = r => Object.fromEntries(Object.entries(r).filter(([ad]) => !haric.includes(ad)));
    assert.deepEqual(sade(x.li(gun)), sade(x.siz(gun)), `devirli = devirsiz ${gun}`);
  }
  return x;
}
/** Açık Faturalar'ın tek satırı: [Fatura No, Taraf, Fatura Tarihi, Fatura Tutarı, Kalan]. */
const acikSatir = r => r["acik-faturalar"].map(row => row.split(" | ")).map(c => [c[1], c[2], c[4], hucreKurus(c[5]) / 100, hucreKurus(c[6]) / 100]);

const HUCRE_BEKLENEN = {
  H4: ["genel", "faturasız Borç Yaz 500, Aralık 2027'de 300 → açık 200", { [D2]: [200, 200, 0] }],
  H7: ["genel", "iptal edilen 2027 iadesi sayılmaz: 2028'de 3 iade kabul", { [OCAK]: [900, 900, 0], [SON]: [0, 0, 0] }],
  H14: ["genel", "şüpheliden çıkarılan kart payı ikinci devirde kartında (400, şüpheli 0)", { [OCAK]: [400, 0, 0], [SON]: [400, 400, 0] }],
  H16: ["genel", "üçüncü taksite yazılan 300 üçüncü taksittedir: 300 · 300 · 0", { [OCAK]: [600, 0, 0], [SUBAT]: [600, 300, 0] }],
  H31: ["genel", "2027'de bankaya verilen çek: cari 300, çek Bankada Tahsilde", { [OCAK]: [300, 300, 0] }],
  // Karşılıksız çekin borcu devirli dosyada ilk yıldan beri faturanın değil çekin kalemidir (300 + 500; ikizde faturanın 800'ü) — bakiye, gecikmiş ve şüpheli aynı.
  H32: ["genel", "2027'de karşılıksız çıkan çek: cari 800", { [OCAK]: [800, 800, 0] }, ["acik-faturalar", "alacak-yaslandirma"]],
};
function ortakHucreler(ver) {
  it("(H1) devir kalemine bağlı bekleyen POS: ikinci devir biter; faturada açık 200, bakiye 200; arşiv başvurusunda faturanın numarası", () => {
    const x = ayni(ver(), "pos", "H1", { [D2]: [200, 200, 0], [SUBAT]: [200, 200, 0] });
    assert.deepEqual(acikSatir(x.li(D2)), [[x.o.li.f[0].no, "Alacak (Satış)", "01.12.2026", 500, 200]]);
    const [satir] = read(x.g.li.dosya(), "SELECT e.invoice_id AS bag, r.doc_no AS no, r.doc_date AS gun, r.year AS yil FROM account_entries e JOIN archive_refs r ON r.src_table = 'account_entries' AND r.src_id = e.id AND r.field = 'invoice_id' WHERE e.account_id = ? AND e.devir_role = 'pos'", x.o.li.C);
    assert.deepEqual(satir, { bag: "", no: x.o.li.f[0].no, gun: "2026-12-01", yil: "2026" }); // 2.5.7 (S-255-44 = A): künyenin yılı faturanın durduğu arşivin yılı (eskiden bağın devredildiği 2027)
  });
  it("(H2) POS 04.01.2028'de bankaya geçer: 300; açık 200 değişmez", () => {
    const x = okunan(ver(), "pos", "H1");
    const gecen = taraf => read(taraf.dosya(), "SELECT s.gross_minor AS brut, i.settled_on AS gun, i.status FROM pos_sales s JOIN pos_items i ON i.sale_id = s.id WHERE s.gross_minor = 30000 AND s.date = '2027-12-28'");
    assert.deepEqual(gecen(x.g.li), [{ brut: 30000, gun: "2028-01-04", status: "settled" }]);
    assert.deepEqual(gecen(x.g.siz), gecen(x.g.li));
  });
  it("(H3) taksitli POS'un ilk taksiti eski yılda bankaya geçmiş: bekleyen 200; açık 200", () => {
    const x = ayni(ver(), "pos", "H3", { [D2]: [200, 200, 0], [SUBAT]: [200, 200, 0] });
    assert.deepEqual(read(x.g.li.dosya(), "SELECT s.gross_minor AS brut FROM pos_sales s JOIN fin_events e ON e.id = s.event_id WHERE s.date = '2027-11-21'"), [{ brut: 20000 }]);
  });
  it("(H5, H6) 3 Adet faturanın 2'si 2027'de iade: 2028'de 1 kabul (bakiye 0), 1 daha reddedilir; dosyaya iade yazılmaz", () => {
    const x = ayni(ver(), "genel", "H5", { [OCAK]: [300, 300, 0], [SON]: [0, 0, 0] });
    for (const o of [x.o.siz, x.o.li]) {
      assert.match(o.not.ret.ileti, /en çok 0 Adet iade edilebilir \(faturada 3, önce iade edilen 3\)/);
      assert.deepEqual([o.not.ret.kod >= 400, o.not.ret.kayit], [true, 0]);
    }
  });
  it("(H8) Satıştan İade aramasında iade edilebilir miktar 1", () => {
    const x = okunan(ver(), "genel", "H8");
    assert.deepEqual([x.o.siz.not.arama, x.o.li.not.arama], ["1", "1"]);
  });
  it("(H11) yarısı şüpheli fatura: kendi numarası, Fatura Tutarı 200, Kalan 200; zilde kalan eki yok", () => {
    const x = ayni(ver(), "genel", "H11", { [OCAK]: [200, 0, 100] });
    assert.deepEqual(acikSatir(x.li(OCAK)), [[x.o.li.f[0].no, "Alacak (Satış)", "01.12.2026", 200, 200]]);
  });
  it("(H12) kısmen ödenmiş fatura: Fatura Tutarı 800, Kalan 300", () => {
    const x = ayni(ver(), "genel", "H12", { [OCAK]: [300, 0, 0] });
    assert.deepEqual(acikSatir(x.li(OCAK)), [[x.o.li.f[0].no, "Alacak (Satış)", "01.12.2026", 800, 300]]);
  });
  it("(H29) bankada tahsildeki çek: devir biter; cari 300, Bankada Tahsilde; 10.02.2028'de tahsil edilince banka 500", () => {
    const x = ayni(ver(), "tahsilde", "H29", { [OCAK]: [300, 300, 0], [SUBAT]: [300, 300, 0] });
    assert.deepEqual(x.g.li.ek, { [OCAK]: { banka: 0, 101.01: 0, 101.02: 500 }, [SUBAT]: { banka: 500, 101.01: 0, 101.02: 0 } });
  });
  it("(H30) 2027'de bankadan geri alınan çek: Ön Denetim temiz; portföy 500, bankadaki 0", () => {
    const x = ayni(ver(), "geriAlinan", "H30", { [OCAK]: [300, 300, 0] });
    assert.deepEqual(x.g.li.ek[OCAK], { banka: 0, 101.01: 500, 101.02: 0 });
  });
}
/** Çek gruplarının defter bakiyeleri (alt hesap mizanı). */
const altHesaplar = async ({ p, grup, ad }, gun) => {
  if (!["tahsilde", "geriAlinan"].includes(ad)) return;
  const { rows } = await p.ok("Alt Hesap Mizanı", p.api.get(p.w("bank/sub-trial")));
  const al = test => TL(rows.filter(row => test.test(row.sub)).reduce((sum, row) => sum + Number(row.balance), 0));
  (grup.ek ||= {})[gun] = { banka: al(/^102\./), 101.01: al(/^101\.01$/), 101.02: al(/^101\.02$/) };
};

describe("2.5.5 para-2 — iki yıl devredilmiş dosya = hiç devredilmemiş dosya", () => {
  let d;
  before(async () => {
    d = await kos(GRUPLAR, { sonra: { [OCAK]: x => altHesaplar(x, OCAK), [SUBAT]: x => altHesaplar(x, SUBAT) } });
  }, { timeout: 900_000 });
  ortakHucreler(() => d);
  for (const [no, [grup, ad, beklenen, haric]] of Object.entries(HUCRE_BEKLENEN)) it(`(${no}) ${ad}`, () => { ayni(d, grup, no, beklenen, haric); });
  it("(H13) açık kalan satıştan iade: iadenin numarası, 'Borç (Satıştan İade)' 100", () => {
    const x = ayni(d, "genel", "H13", { [OCAK]: [-100, 0, 0] });
    const [satir, ...fazla] = acikSatir(x.li(OCAK));
    assert.deepEqual([satir.slice(1), fazla], [["Borç (Satıştan İade)", "15.12.2026", 100, 100], []]);
    assert.match(read(x.g.li.dosya(), "SELECT note FROM account_entries WHERE account_id = ? AND id LIKE 'devir-2027-kalem-%'", x.o.li.C)[0].note, new RegExp(`^Devir: ${satir[0]} Satıştan İade \\(15\\.12\\.2026\\)$`));
  });
  it("(H15) vadesiz Borç Yaz 08.06.2026: Alacak Yaşlandırma'da 591 gün", () => {
    const x = ayni(d, "genel", "H15", { [OCAK]: [300, 300, 0] });
    assert.match(x.li(OCAK)["alacak-yaslandirma"].join(" "), /591/);
  });
  it("(H16) taksitler 300 · 300 · 0; devir geçmişi cari başına bir satır, yıl 2027", () => {
    const x = okunan(d, "genel", "H16");
    assert.deepEqual(x.li(OCAK).kartlar[0].kendi, [30000, 30000, 0]);
    assert.deepEqual(read(x.g.li.dosya(), "SELECT year FROM devir_history WHERE account_id = ?", x.o.li.C).map(row => String(row.year)), ["2027"]);
  });
  it("(H31, H32) çeklerin durumu ikizinkiyle aynı", () => {
    assert.deepEqual([okunan(d, "genel", "H31").li(OCAK).evrak, okunan(d, "genel", "H32").li(OCAK).evrak], [okunan(d, "genel", "H31").siz(OCAK).evrak, okunan(d, "genel", "H32").siz(OCAK).evrak]);
  });
  it("(H36) ödenmiş faturaya iade 50: Açık Faturalar'da 'Borç (Satıştan İade) 50,00'; cari −50", () => {
    const x = ayni(d, "genel", "H36", { [OCAK]: [-50, 0, 0] });
    assert.deepEqual(acikSatir(x.li(OCAK)).map(row => row.slice(1)), [["Borç (Satıştan İade)", "20.12.2026", 50, 50]]);
  });
  it("(H9) 2027'nin Devri Yenile oturumunda arama: oturumdaki iade arşivden ikinci kez sayılmaz → 1", async () => {
    const { li } = d.g.genel;
    assert.equal(li.hata, "");
    const p = islemler(d.ortam.api, li.company);
    const is = await yenileBaslat(d.ortam.api, li.company);
    const oturumda = url => `${at(`/api/workspace/${url}`, li.company)}&hofArchive=2027&yenile=${is.id}`;
    const sonuc = await aramada(p, li.O.H8.C, oturumda);
    const vazgec = await d.ortam.api.post(`/api/admin/devir/yenile/${is.id}/vazgec`, {});
    assert.equal(vazgec.status, 200, JSON.stringify(vazgec.data).slice(0, 300));
    assert.equal(sonuc, "1");
  });
  it("(H10) 2027 arşivi ulaşılmazsa 2026 faturasına iade 503 ile reddedilir, dosyaya yazılmaz; arama o faturayı göstermez", async () => {
    const { li } = d.g.genel;
    assert.equal(li.hata, "");
    const p = islemler(d.ortam.api, li.company);
    const o = li.O.H8;
    const arsiv = path.join(path.dirname(li.dosya()), "arsiv", "2027", "destekofis.sqlite");
    renameSync(arsiv, `${arsiv}.yok`);
    try {
      await iadeReddi(SON, 1)[1](p, o);
      o.not.arsivsiz = await aramada(p, o.C);
    } finally {
      renameSync(`${arsiv}.yok`, arsiv);
    }
    assert.deepEqual([o.not.ret.kod, o.not.ret.kayit, o.not.arsivsiz], [503, 0, ""]);
    assert.match(o.not.ret.ileti, /^2027 arşivi açılamadı/);
  });
});

describe(`2.5.5 para-2 — ilk devri ${ESKI}'ün gerçek koduyla yapılmış dosya (H17, H18, H33)`, { skip: tagsAvailable([ESKI]) ? false : `${ESKI} etiketi yok` }, () => {
  let d;
  before(async () => {
    const { H5, H8, H11, H12 } = GRUPLAR.genel;
    d = await kos({ ...GRUPLAR, genel: { H5, H8, H11, H12 }, supheliKart: SUPHELI_KART }, {
      eski: ESKI,
      sonra: {
        [D2]: async ({ grup, tur, ad }) => {
          if (ad !== "supheliKart" || tur !== "li") return;
          const db = new DatabaseSync(grup.dosya());
          try {
            grup.gecmis = db.prepare("DELETE FROM devir_history").run().changes;
          } finally {
            db.close();
          }
        },
        [OCAK]: x => altHesaplar(x, OCAK), [SUBAT]: x => altHesaplar(x, SUBAT),
      },
    });
  }, { timeout: 900_000 });
  ortakHucreler(() => d);
  it("(H18) kapatılmış kartın şüpheli payı kendi kartında kalır: Gecikmiş 150, bakiye 700, şüpheli 550; pay satırında kartın kimliği", () => {
    const x = okunan(d, "supheliKart", "H18");
    assert.deepEqual([ozet(x.siz(OCAK)), ozet(x.li(OCAK))], [[700, 150, 550], [700, 150, 550]]);
    const paylar = read(x.g.li.dosya(), "SELECT id, source_id AS kart, amount FROM account_entries WHERE account_id = ? AND id LIKE 'devir-2027-supheli-%' ORDER BY amount", x.o.li.C);
    assert.deepEqual([paylar.filter(row => row.kart).map(row => [row.amount, row.kart]), paylar.reduce((sum, row) => sum + row.amount, 0)], [[[150, x.o.li.k[0]]], 550]);
  });
});

// ---------- Geçen yılın kârı (S-255-21 = A) ----------
const satis = (gun, tutar) => (p, o) => p.fatura(o.C, gun, 1, { rest: "open" }, { fiyat: tutar, vade: gun });
const gider = (gun, tutar) => p => p.ok(`gider ${gun}`, p.api.post(p.w("cash"), { kind: "out", amount: String(tutar), method: "cash", date: gun, description: "Kira", cashForce: true }));
const giris = (gun, tutar) => p => p.ok(`giriş ${gun}`, p.api.post(p.w("cash"), { kind: "in", amount: String(tutar), method: "cash", date: gun, description: "Danışmanlık" }));
let istek = 0;
const esle = (gun, lines) => p => p.ok("Açılış Eşleştirme", p.api.post(at("/api/admin/ledger/opening-match", p.company), { requestId: `ikinci-yil-${process.pid}-${String((istek += 1)).padStart(6, "0")}`, date: gun, confirm: true, lines }));
const KAR = {
  H19: [["2026-12-01", satis("2026-12-01", 100000)], ["2027-06-10", satis("2027-06-10", 80000)], ["2028-06-10", satis("2028-06-10", 50000)]],
  H20: [["2026-12-01", gider("2026-12-01", 30000)], ["2027-06-10", satis("2027-06-10", 80000)]],
  H23: [["2026-12-01", p => p.ok("kasa açılışı", p.api.post(p.w("cash/opening"), { amount: "5.000", date: "2026-12-01" }))], ["2026-12-01", satis("2026-12-01", 100000)], ["2027-06-10", satis("2027-06-10", 80000)], ["2027-06-11", esle("2027-06-11", [{ account: "590", side: "credit", amount: "5.000" }])]],
  // Mali müşavir 2026 kârını 2027'de kendisi Geçmiş Yıllar'a aldı (programdaki tek yol Açılış Eşleştirme): 590 B 100.000 + 519 B 5.000 / 570 A 105.000. Bağımsız göz dk-para2 B-1.
  H23b: [["2026-12-01", p => p.ok("kasa açılışı", p.api.post(p.w("cash/opening"), { amount: "5.000", date: "2026-12-01" }))], ["2026-12-01", satis("2026-12-01", 100000)], ["2027-06-10", satis("2027-06-10", 80000)], ["2027-06-11", esle("2027-06-11", [{ account: "590", side: "debit", amount: "100.000" }, { account: "570", side: "credit", amount: "105.000" }])]],
  // Bağımsız göz dk-devir-2 C-1 / C-2: 519'un BORÇ bakiyesinin 590'a yazılan kısmı da yılın kârıdır (S-DKDV-1 = B); aynı fişte 570'e alınan 97.000 geçen yılındır. 519 B 5.000 tedarikçinin alacaklı açılışından.
  H23c: [["2026-12-01", p => p.ok("tedarikçi açılışı", p.api.post(p.w("accounts"), { name: "Eski Tedarikçi", type: "supplier", openingBalance: "5.000", openingKind: "credit", openingDate: "2026-12-01", registeredOn: "2026-12-01" }))], ["2026-12-01", satis("2026-12-01", 100000)], ["2027-06-10", satis("2027-06-10", 80000)],
    ["2027-06-11", esle("2027-06-11", [{ account: "590", side: "debit", amount: "2.000" }])], ["2027-06-12", esle("2027-06-12", [{ account: "590", side: "debit", amount: "100.000" }, { account: "570", side: "credit", amount: "97.000" }])]],
  H24: [["2026-12-01", satis("2026-12-01", 100000)], ["2027-06-10", satis("2027-06-10", 80000)]],
  H26: [["2026-12-01", satis("2026-12-01", 5000)], ["2026-12-02", gider("2026-12-02", 5000)], ["2027-06-10", satis("2027-06-10", 80000)]],
};
/** Dosyanın açılış fişinin özkaynak satırları (kuruş → TL, borç artı). */
const acilisFisi = (dosya, gun) => Object.fromEntries(read(dosya, `SELECT CASE WHEN COALESCE(l.sub, '') <> '' THEN l.sub ELSE l.account END AS hesap, SUM(l.debit_minor - l.credit_minor) AS n FROM ledger_vouchers v JOIN ledger_voucher_lines l ON l.voucher_id = v.id
  WHERE v.type = 'opening' AND v.date = ? AND v.source LIKE 'devir:%' AND l.account IN ('570', '580', '590', '591') GROUP BY 1 HAVING n <> 0 ORDER BY 1`, gun).map(row => [row.hesap, row.n / 100]));
const aktarimlar = dosya => read(dosya, "SELECT description AS ad, date AS gun FROM ledger_vouchers WHERE type = 'prior-year-result' ORDER BY no").map(row => `${row.ad} ${row.gun}`);
const arsivDosyasi = (g, yil) => path.join(path.dirname(g.dosya()), "arsiv", yil, "destekofis.sqlite");
/** Bilanço (ham): özkaynak satırları "ad → TL" ve toplamlar. */
async function bilanco(p, gun, arsiv = "") {
  const url = p.w(`financial-statements/balance-sheet?date=${gun}`);
  const out = await p.ok(`Bilanço ${gun}`, p.api.get(arsiv ? `${url}${url.includes("?") ? "&" : "?"}hofArchive=${arsiv}` : url));
  const kalem = kod => out.pasif.gruplar.flatMap(grup => grup.kalemler).find(row => row.kod === kod);
  const satirlar = kod => Object.fromEntries((kalem(kod)?.hesaplar || []).flatMap(row => (row.altlar.length ? row.altlar.map(alt => [alt.hesap, alt.tutarMinor / 100]) : [[row.hesaplanmis ? "hesaplanan" : row.ad, row.tutarMinor / 100]])).filter(([, tutar]) => tutar));
  return { fark: out.toplamlar.farkMinor, kar: satirlar("V.D"), zarar: satirlar("V.E"), donem: (kalem("V.F")?.tutarMinor || 0) / 100, ozkaynak: ["V.D", "V.E", "V.F"].reduce((sum, kod) => sum + (kalem(kod)?.tutarMinor || 0), 0) / 100 };
}
/** Kâr hücreleri: her hücre kendi şirketinde, devredilir. gunler: devir günleri. */
async function karKos(hucreler, { eski = "", bitis = "2028-01-31" } = {}) {
  const kok = mkdtempSync(path.join(tmpdir(), "ikinci-yil-kar-"));
  const ayar = { dataDir: path.join(kok, "data"), backupDir: path.join(kok, "backups"), maxCompanies: 40, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } };
  const s = saat("2026-12-01");
  const ortam = { s };
  const kapat = async () => { await ortam.kapat?.(); ortam.kapat = null; };
  kapanis.push(async () => { await kapat().catch(() => {}); removeTestDir(kok); });
  const guncelAc = async () => { const side = await boot({ ...ayar, now: s.now }); Object.assign(ortam, { api: side.api, app: side.app, kapat: () => side.server.app.close() }); };
  if (eski) {
    const side = await bootVersion(eski, { ...ayar, now: s.now });
    Object.assign(ortam, { api: await side.login(), app: side.app, kapat: () => side.close() });
  } else await guncelAc();
  const g = {};
  for (const no of Object.keys(hucreler)) {
    const company = (await ortam.api.post("/api/companies", { name: `Kâr ${no}` })).data.company.id;
    g[no] = { company, hata: "", devirler: {}, dosya: () => path.join(ortam.app.companies.dirsOf(ortam.app.companies.get(company)).dataDir, "destekofis.sqlite") };
    g[no].C = await islemler(ortam.api, company).cari("Kâr Müşterisi");
  }
  const devirler = { ...DEVIRLER, "2029-01-05": "2028-12-31" };
  const ilerlet = async (from, to) => {
    for (const gun of [...new Set([...Object.values(hucreler).flatMap(adim => adim.map(([g1]) => g1)), ...Object.keys(devirler), to])].filter(x => x > from && x <= to).sort()) {
      if (eski && gun > "2027-01-05" && !ortam.guncel) {
        await kapat();
        s.gun(gun);
        await guncelAc();
        ortam.guncel = true;
      }
      s.gun(gun);
      for (const [no, adim] of Object.entries(hucreler)) await hatali(g[no], async () => {
        if (g[no].hata) return;
        const p = islemler(ortam.api, g[no].company);
        if (devirler[gun]) g[no].devirler[gun] = await devret(ortam.api, g[no].company, devirler[gun]);
        for (const [adimGunu, f] of adim) if (adimGunu === gun) await f(p, g[no]);
      });
    }
  };
  await ilerlet("", bitis);
  return { g, ortam, ilerlet, p: no => { assert.equal(g[no].hata, "", "adımlar koştu"); return islemler(ortam.api, g[no].company); } };
}
const H19_BILANCO = { fark: 0, kar: { "570.2026": 100000, "Önceki Yıl Kârı — Dağıtılmamış (2027)": 80000 }, zarar: {}, donem: 0, ozkaynak: 180000 };

describe("2.5.5 para-2 — geçen yılın kârı ikinci devirde Geçmiş Yıllar'a aktarılır (S-255-21 = A)", () => {
  let k;
  before(async () => { k = await karKos(KAR); }, { timeout: 900_000 });
  it("(H19) 2026 kârı 100.000, 2027 kârı 80.000: 2028 açılışında 570.2026 ve 590 ayrı; Bilanço Geçmiş Yıllar Kârları 180.000 iki satırda", async () => {
    const p = k.p("H19");
    assert.deepEqual(acilisFisi(k.g.H19.dosya(), "2028-01-01"), { "570.2026": -100000, 590: -80000 });
    assert.deepEqual(await bilanco(p, "2028-01-31"), H19_BILANCO);
    await p.mutabakat("H19");
  });
  it("(H20) 2026 zararı 30.000, 2027 kârı 80.000: netleştirilmez", async () => {
    const p = k.p("H20");
    assert.deepEqual(acilisFisi(k.g.H20.dosya(), "2028-01-01"), { "580.2026": 30000, 590: -80000 });
    assert.deepEqual(await bilanco(p, "2028-01-31"), { fark: 0, kar: { "Önceki Yıl Kârı — Dağıtılmamış (2027)": 80000 }, zarar: { "580.2026": -30000 }, donem: 0, ozkaynak: 50000 });
    await p.mutabakat("H20");
  });
  it("(H21) 2027 arşivi: dönem kârı 80.000, Geçmiş Yıllar Kârları 100.000 (2026); Devir Raporu'nda aktarım satırı; mutabakat yeşil", async () => {
    const p = k.p("H19");
    assert.deepEqual(await bilanco(p, "2027-12-31", "2027"), { fark: 0, kar: { "570.2026": 100000 }, zarar: {}, donem: 80000, ozkaynak: 180000 });
    assert.deepEqual(aktarimlar(arsivDosyasi(k.g.H19, "2027")), ["Önceki Yıl Sonucu Fişi (2026) 2027-12-31"]);
    const { rapor } = await p.ok("Devir Raporu", k.ortam.api.get(`/api/admin/devir/rapor?company=${k.g.H19.company}&year=2027`));
    assert.deepEqual(rapor.rows.filter(row => row[1] === "Önceki Yıl 2026").map(row => row.slice(2, 4)), [["Önceki Yıl Sonucu Fişi (2026) — 570 Geçmiş Yıllar Kârları", "100.000,00 TL"]]);
    // Muhasebe modelinin bulduğu (24.12.2026): iki yıl taşınan fatura ikinci devrin raporunda "Fatura Dışı Açık Kalem" sayılıyordu.
    const sayi = ad => JSON.stringify(rapor.rows.find(row => row.includes(ad)) || "");
    assert.match(sayi("Açık Fatura"), /2 satış \(180\.000,00 TL\)/, "2026'nın 100.000'i ve 2027'nin 80.000'i fatura sayılır");
    const arsivde = await p.ok("arşiv mutabakatı", p.api.get(`${p.w("ledger/integrity")}&hofArchive=2027`));
    assert.equal(arsivde.ok, true, JSON.stringify(arsivde.checks.filter(row => !row.ok)).slice(0, 600));
  });
  it("(H23) 2027'de Açılış Eşleştirme'yle 590'a yazılan 5.000 o yılın kârıdır: 570.2026 100.000, 590 85.000", () => {
    k.p("H23");
    assert.deepEqual(acilisFisi(k.g.H23.dosya(), "2028-01-01"), { "570.2026": -100000, 590: -85000 });
  });
  it("(H23) Mahsup Fişi'yle 590'dan alınmış kâr ikinci kez aktarılmaz: 100.000'in 40.000'i alınmışsa pay 60.000, 130.000 alınmışsa pay kalmaz, ters kaydedilince yine 100.000", async () => {
    const { priorResultsOf } = await import("../server/lib/financial-statements.mjs");
    const db = new DatabaseSync(":memory:");
    db.exec("CREATE TABLE ledger_vouchers (id TEXT, date TEXT, type TEXT, source TEXT, reversal_of TEXT); CREATE TABLE ledger_voucher_lines (voucher_id TEXT, account TEXT, sub TEXT, debit_minor INTEGER, credit_minor INTEGER)");
    const fis = (id, date, type, source, borc, ters = null) => {
      db.prepare("INSERT INTO ledger_vouchers VALUES (?, ?, ?, ?, ?)").run(id, date, type, source, ters);
      db.prepare("INSERT INTO ledger_voucher_lines VALUES (?, '590', '', ?, ?)").run(id, Math.max(0, borc) * 100, Math.max(0, -borc) * 100);
    };
    const paylar = gun => priorResultsOf({ get: (sql, ...a) => db.prepare(sql).get(...a), all: (sql, ...a) => db.prepare(sql).all(...a) }, gun).map(row => [row.year, row.minor / 100]);
    fis("acilis", "2027-01-01", "opening", "devir:x", -100000);
    fis("v1", "2027-06-11", "manual", "", 40000);
    assert.deepEqual([paylar("2027-06-10"), paylar("2027-12-31"), paylar("2028-12-31")], [[[2026, -100000]], [[2026, -60000]], [[2026, -60000]]]);
    fis("v2", "2027-07-11", "manual", "", 90000);
    assert.deepEqual([paylar("2027-12-31"), paylar("2028-12-31")], [[], [[2027, 30000]]], "fazlası 2027'nindir");
    fis("t2", "2027-08-11", "reversal", "", -90000, "v2");
    fis("t1", "2027-08-11", "reversal", "", -40000, "v1");
    assert.deepEqual(paylar("2027-12-31"), [[2026, -100000]]);
  });
  it("(H23) fişler tek tek okunur: karşılığı 519 olan tutar yılındır (borç ve alacak; 590 ve 591), 570'e elle geri yazılan kâr geri gelir", async () => {
    const { priorResultsOf } = await import("../server/lib/financial-statements.mjs");
    // satirlar: { hesap: tutar } (borç artı, TL).
    const paylar = (...fisler) => {
      const db = new DatabaseSync(":memory:");
      db.exec("CREATE TABLE ledger_vouchers (id TEXT, date TEXT, type TEXT, source TEXT, reversal_of TEXT); CREATE TABLE ledger_voucher_lines (voucher_id TEXT, account TEXT, sub TEXT, debit_minor INTEGER, credit_minor INTEGER)");
      for (const [n, [type, satirlar, ters = null]] of fisler.entries()) {
        db.prepare("INSERT INTO ledger_vouchers VALUES (?, ?, ?, ?, ?)").run(`f${n}`, type === "opening" ? "2027-01-01" : `2027-06-${10 + n}`, type, type === "opening" ? "devir:x" : "", ters);
        for (const [hesap, tutar] of Object.entries(satirlar)) db.prepare("INSERT INTO ledger_voucher_lines VALUES (?, ?, '', ?, ?)").run(`f${n}`, hesap, Math.max(0, tutar) * 100, Math.max(0, -tutar) * 100);
      }
      return priorResultsOf({ get: (sql, ...a) => db.prepare(sql).get(...a), all: (sql, ...a) => db.prepare(sql).all(...a) }, "2027-12-31").map(row => [row.account, row.year, row.minor / 100]);
    };
    const [kar, zarar] = [["opening", { 590: -100000 }], ["opening", { 591: 30000 }]];
    const esle = (satirlar, ...ek) => ["opening-match", satirlar, ...ek];
    const hepsi = [["590", 2026, -100000]];
    assert.deepEqual(paylar(kar, esle({ 590: 5000, 519: -5000 })), hepsi, "519'un borç bakiyesi");
    assert.deepEqual(paylar(kar, esle({ 590: -5000, 519: 5000 })), hepsi, "519'un alacak bakiyesi");
    assert.deepEqual(paylar(kar, esle({ 590: -2000, 519: 2000 }), esle({ 590: 100000, 519: 3000, 570: -103000 })), [], "iki fiş netleştirilmez");
    assert.deepEqual(paylar(kar, esle({ 590: 100000, 570: -97000, 519: -3000 })), [["590", 2026, -3000]], "aynı fişte iki karşılık");
    assert.deepEqual(paylar(kar, ["manual", { 590: 100000, 570: -100000 }], ["manual", { 590: -100000, 570: 100000 }]), hepsi, "elle geri yazılan");
    assert.deepEqual(paylar(kar, esle({ 590: 5000, 519: -5000 }), ["reversal", { 590: -5000, 519: 5000 }, "f1"]), hepsi, "ters kayıt");
    assert.deepEqual([paylar(zarar, esle({ 591: -5000, 519: 5000 })), paylar(zarar, esle({ 591: -30000, 580: 30000 }))], [[["591", 2026, 30000]], []], "zarar eşi");
  });
  it("(H23) 519'un borç bakiyesi 590'a yazıldı (2.000 ayrı fişte, 3.000 97.000'lik 570 virmanıyla aynı fişte): 570 97.000, 570.2026 3.000, 590 75.000", async () => {
    const p = k.p("H23c");
    assert.deepEqual([acilisFisi(k.g.H23c.dosya(), "2028-01-01"), aktarimlar(arsivDosyasi(k.g.H23c, "2027"))], [{ 570: -97000, "570.2026": -3000, 590: -75000 }, ["Önceki Yıl Sonucu Fişi (2026) 2027-12-31"]]);
    const tablo = await bilanco(p, "2028-01-31");
    assert.deepEqual([tablo.fark, tablo.ozkaynak], [0, 175000]);
    await p.mutabakat("H23c");
  });
  it("(H23) 2027'de Açılış Eşleştirme'yle 570'e alınmış 2026 kârı ikinci devirde yeniden aktarılmaz: 570 105.000, 590 80.000; Bilanço'da 2027 kârı 80.000", async () => {
    const p = k.p("H23b");
    assert.deepEqual([acilisFisi(k.g.H23b.dosya(), "2028-01-01"), aktarimlar(arsivDosyasi(k.g.H23b, "2027"))], [{ 570: -105000, 590: -80000 }, []]);
    const tablo = await bilanco(p, "2028-01-31");
    assert.deepEqual([tablo.fark, tablo.ozkaynak, Object.values(tablo.kar).sort((a, b) => a - b)], [0, 185000, [80000, 105000]]);
  });
  it("(H26) 2026 sonucu 0: aktarım fişi yok, 570 / 580 satırı yok", () => {
    k.p("H26");
    assert.deepEqual([acilisFisi(k.g.H26.dosya(), "2028-01-01"), aktarimlar(arsivDosyasi(k.g.H26, "2027"))], [{ 590: -80000 }, []]);
  });
  it("(H24) ikinci devir geri alınıp yeniden yapılır, sonra 2027 yenilenir (+10.000): 570.2026 100.000, 590 90.000, tek aktarım fişi", { timeout: 300_000 }, async () => {
    const p = k.p("H24");
    const g = k.g.H24;
    const { job } = await geriAl(k.ortam.api, { company: g.company, code: k.ortam.app.companies.get(g.company).code });
    assert.equal(job.state, "done", JSON.stringify(job.nedenler || job).slice(0, 600));
    assert.deepEqual([aktarimlar(g.dosya()), acilisFisi(g.dosya(), "2027-01-01"), tablesOf(g.dosya()).invoices], [[], { 590: -100000 }, 1], "2027 dosyası devir öncesiyle aynı");
    await devret(k.ortam.api, g.company, "2027-12-31");
    assert.deepEqual(acilisFisi(g.dosya(), "2028-01-01"), { "570.2026": -100000, 590: -80000 });
    const is = await yenileBaslat(k.ortam.api, g.company);
    const o = islemler(k.ortam.api, g.company, url => `${at(url, g.company)}&hofArchive=2027&yenile=${is.id}`);
    await o.fatura(g.C, "2027-12-20", 1, { rest: "open" }, { fiyat: 10000, vade: "2027-12-20" });
    const son = await bitir(k.ortam.api, is);
    assert.equal(son.state, "done", JSON.stringify(son.nedenler || son).slice(0, 900));
    assert.deepEqual(acilisFisi(g.dosya(), "2028-01-01"), { "570.2026": -100000, 590: -90000 });
    assert.deepEqual(aktarimlar(arsivDosyasi(g, "2027")), ["Önceki Yıl Sonucu Fişi (2026) 2027-12-31"]);
    await p.mutabakat("H24");
  });
  it("(H22) üçüncü devir, 2028 kârı 50.000: 570.2026 100.000, 570.2027 80.000, 590 50.000", { timeout: 300_000 }, async () => {
    await k.ilerlet("2028-01-31", "2029-01-05");
    const p = k.p("H19");
    assert.deepEqual(acilisFisi(k.g.H19.dosya(), "2029-01-01"), { "570.2026": -100000, "570.2027": -80000, 590: -50000 });
    await p.mutabakat("H22");
  });
});

describe(`2.5.5 para-2 — geçen yılın kârı, ilk devir ${ESKI}'ün gerçek koduyla (H25, H27, H28)`, { skip: tagsAvailable([ESKI]) ? false : `${ESKI} etiketi yok` }, () => {
  let k;
  before(async () => {
    k = await karKos({
      H25: KAR.H19.slice(0, 2),
      H27: [["2026-12-01", p => p.ok("kasa açılışı", p.api.post(p.w("cash/opening"), { amount: "50.000", date: "2025-03-01" }))],
        ["2026-12-02", esle("2025-03-01", [{ account: "500", side: "credit", amount: "40.000" }, { account: "590", side: "credit", amount: "10.000" }])],
        ["2026-12-03", giris("2025-06-10", 700)], ["2026-12-04", giris("2026-06-10", 5000)],
        ["2027-02-01", async (p, g) => { g.ocak = await bilanco(p, "2027-01-01"); renameSync(arsivDosyasi(g, "2026"), `${arsivDosyasi(g, "2026")}.yok`); g.arsivsiz = await bilanco(p, "2027-01-02").finally(() => renameSync(`${arsivDosyasi(g, "2026")}.yok`, arsivDosyasi(g, "2026"))); }]],
    }, { eski: ESKI });
  }, { timeout: 900_000 });
  it("(H25) ikinci devir bu kodla: H19'un sonucu", async () => {
    const p = k.p("H25");
    assert.deepEqual(acilisFisi(k.g.H25.dosya(), "2028-01-01"), { "570.2026": -100000, 590: -80000 });
    assert.deepEqual(await bilanco(p, "2028-01-31"), H19_BILANCO);
    await p.mutabakat("H25");
  });
  it("(H27) açılış fişinin 590'ı iki yılın payı: (2025) 10.000 ve (2026) 5.000; ikinci devirde 570.2025 / 570.2026", () => {
    k.p("H27");
    assert.deepEqual(k.g.H27.ocak.kar, { "570.2025": 700, "Önceki Yıl Kârı — Dağıtılmamış (2025)": 10000, "Önceki Yıl Kârı — Dağıtılmamış (2026)": 5000 });
    assert.deepEqual(acilisFisi(k.g.H27.dosya(), "2028-01-01"), { "570.2025": -10700, "570.2026": -5000 });
  });
  it("(H28) 2026 arşivi ulaşılmazsa tek satır '2026 ve Öncesi' 15.000", () => {
    k.p("H27");
    assert.deepEqual(k.g.H27.arsivsiz.kar, { "570.2025": 700, "Önceki Yıl Kârı — Dağıtılmamış (2026 ve Öncesi)": 15000 });
  });
});
