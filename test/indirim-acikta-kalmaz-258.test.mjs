// 2.5.8 (S-258-101 = A) — taksit indirimi, borcu kalkınca müşterinin alacağı olarak kalmaz. Borç ya da fatura 12.000, 6 × 2.000, indirim 1.200 (kalan 10.800); beklenen sayılar ELLE yazıldı.
// "NASIL BOZULUR?": 1) taksitli fatura "Açık" kaydedilir, kart kalkar, sonra iptal / silme / azaltma / başka cari; 2) peşini artar; 3) Mevcut Borç kartı silinmiş ya da kapatılmışken borcu gider;
// 4) taksitler silinir ya da küçülür, tahsilat sınırı indirimi unutur; 5) indirim silinip para alınır, sonra Silinenler'den döner; 6) kartı kalkmış indirimin tutarı ve günü.
// DERS 59: her silmede duran kod → "olur" satırları; yalnız eksi bakiyeye bakan → "öbür 5.000 borç"; indirimi hiç geri yükletmeyen → "hemen geri", "500 avans".
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { boot } from "./banka-210-ortak.mjs";
import { devret } from "./fixtures/ikiz-255-ortak.mjs";
import { islemler, saat } from "./fixtures/para-254-ortak.mjs";
import { kisi } from "./fixtures/yetki-258-ortak.mjs";
import { createLogger } from "../server/lib/logger.mjs";

const [N, ILK, B] = ["2026-11-05", "2026-12-05", "2026-12-12"];
const ZORLA = { reason: "vazgeçildi", force: true, cashForce: true, stockForce: true, similarOk: true };
const TAKSITLI = { rest: "installments", installments: { count: 6, firstDue: ILK, everyMonths: 1 } };
const ACIK = { rest: "open", installments: undefined };
const pesin = tutar => ({ cash: [{ amount: String(tutar), method: "cash" }] });

describe("2.5.8 S-258-101 — taksit indirimi müşterinin alacağı olarak kalmaz", { timeout: 300_000 }, () => {
  const s = saat(B);
  let side, sirket, p, no = 0;
  before(async () => {
    side = await boot({ log: createLogger("silent"), now: s.now });
    sirket = (await side.api.post("/api/companies", { name: "İndirim" })).data.company.id;
    p = islemler(side.api, sirket);
  });
  after(() => side.server.close());

  const sil = url => p.api.del(p.w(`${url}?force=1&cashForce=1&stockForce=1`));
  const bakiye = async o => (await p.ok("cari", p.api.get(p.w(`accounts/${o.C}`)))).totals.balance;
  const kartOf = async o => p.ok("kart", p.api.get(p.w(`plans/${o.k}`)));
  const faturaOf = async o => p.ok("fatura", p.api.get(p.w(`invoices/${o.f}`)));
  /** tur: F taksitli fatura · MB borç + Mevcut Borç kartı · FMB açık fatura + Mevcut Borç kartı · SMB stoktan satış + Mevcut Borç kartı · YB Yeni Borç kartı. */
  async function kur(tur, { tutar = 12000, adet = 6, ind = 1200, obur = 0 } = {}) {
    const o = { C: await p.cari(`Müşteri ${(no += 1)}`) };
    if (obur) await p.kayit(o.C, "debt", obur, N);
    if (tur === "MB") o.b = (await p.kayit(o.C, "debt", tutar, N)).entryId;
    if (tur === "FMB") o.f = (await p.fatura(o.C, N, tutar / 300, { rest: "open" })).id;
    if (tur === "SMB") {
      o.stok = (await p.ok("ürün", p.api.post(p.w("stock"), { name: `Ürün ${no}`, unit: "Adet" }))).id;
      const d = await p.ok("stok çıkışı", p.api.post(p.w(`stock/${o.stok}/moves`), { kind: "out", qty: 1, unitPrice: tutar, pay: "account", accountId: o.C, date: N, ...ZORLA }));
      o.m = (d.moves || d.item.moves)[0].id;
    }
    if (tur === "F") {
      o.f = (await p.fatura(o.C, N, tutar / 300, { rest: "installments", installments: { count: adet, firstDue: ILK, everyMonths: 1 } })).id;
      o.k = (await faturaOf(o)).planId;
    } else o.k = await p.kart(o.C, N, tutar, adet, ILK, tur !== "YB");
    if (ind) o.i = (await p.ok("indirim", p.api.post(p.w(`plans/${o.k}/discount`), { amount: String(ind), spread: "equal" }))).entryId;
    return o;
  }

  // Adımlar. Her biri yanıtı döner.
  const fatura = (payment, tutar = 12000, ust = {}) => async o => {
    const d = await faturaOf(o);
    const r = await p.api.post(p.w(`invoices/${o.f}/edit`), { kind: "sale", accountId: o.C, number: d.number, issueDate: d.issueDate, updatedAt: d.updatedAt, lines: [{ name: "Hizmet", qty: tutar / 300, unitPrice: 300, discountRate: 0, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], ...TAKSITLI, ...payment }, ...ZORLA, ...(typeof ust === "function" ? await ust(o) : ust) });
    o.k = (await faturaOf(o)).planId || o.k;
    return r;
  };
  const acik = fatura(ACIK);
  const iptal = o => p.api.post(p.w(`invoices/${o.f}/cancel`), ZORLA);
  const faturaSil = o => sil(`invoices/${o.f}`);
  const borcSil = o => sil(`accounts/${o.C}/entries/${o.b}`);
  const borcYap = tutar => o => p.api.put(p.w(`accounts/${o.C}/entries/${o.b}`), { kind: "debt", amount: String(tutar), date: N, note: "x", similarOk: true });
  const kartSil = o => sil(`plans/${o.k}`);
  const kartKapat = o => p.api.put(p.w(`plans/${o.k}`), { status: "closed" });
  const indirimSil = o => sil(`accounts/${o.C}/entries/${o.i}`);
  const indirimYap = ek => o => p.api.put(p.w(`accounts/${o.C}/entries/${o.i}`), { kind: "credit", amount: "1200", date: B, note: "x", similarOk: true, ...ek });
  const geri = async o => {
    const cop = p.w("x").replace("/api/workspace/x", "/api/admin/trash");
    const row = (await p.ok("Silinenler", p.api.get(cop))).find(r => r.ref === o.i || r.id.endsWith(`:${o.i}`));
    return p.api.post(cop.replace("/trash", "/trash/restore"), { id: row.id, ...ZORLA });
  };
  const karttan = (tutar, ek = {}) => o => p.api.post(p.w(`plans/${o.k}/entries`), { kind: "in", amount: String(tutar), method: "cash", date: B, similarOk: true, cashForce: true, ...ek });
  const cariden = tutar => o => p.api.post(p.w(`accounts/${o.C}/entries`), { kind: "in", amount: String(tutar), date: B, method: "cash", note: "x", similarOk: true, cashForce: true });
  const cek = tutar => o => p.api.post(p.w("cheques"), { direction: "in", instrument: "cheque", accountId: o.C, planId: o.k, amount: String(tutar), issueDate: B, dueDate: "2027-01-15", serialNo: `S${no}`, bank: "Banka", similarOk: true });
  const taksitleriSil = async o => { let r; for (const item of (await kartOf(o)).items) r = await sil(`plans/${o.k}/items/${item.id}`); return r; };
  const ilkTaksit = tutar => async o => p.api.put(p.w(`plans/${o.k}/items/${(await kartOf(o)).items[0].id}`), { amount: String(tutar) });
  const kartGunu = gun => o => p.api.put(p.w(`plans/${o.k}`), { registeredOn: gun });
  const stok = ek => o => p.api.put(p.w(`stock/${o.stok}/moves/${o.m}`), { kind: "out", qty: 1, unitPrice: "12000", pay: "account", accountId: o.C, date: N, ...ZORLA, ...ek });
  const baskasi = async () => ({ accountId: await p.cari(`Başka ${no}`) });
  const ilgisiz = async o => { const x = (await p.fatura(o.C, N, 1, { rest: "open" })).id; return p.api.post(p.w(`invoices/${x}/cancel`), ZORLA); };

  const DUR = /(iptal edilemez|silinemez|düzenlenemez|düzeltilemez): .* 1\.200,00 TL indirim yazılmış; bu işlemden sonra indirim müşterinin alacağı olarak kalırdı\. Önce cari kartındaki “Taksit indirimi” satırını silin, sonra yeniden deneyin\.$/;
  const SINIR = tutar => new RegExp(`kalan ${tutar} TL`);
  const GERI = kalan => new RegExp(`^Taksit indirimi geri yüklenemez: indirim 1\\.200,00 TL, kartın kalanı ${kalan} TL; fazlası müşterinin alacağı olarak kalırdı\\.`);
  const TEK = { tutar: 1200, adet: 1, ind: 500 };
  /** ad: [tür, kurulum, adımlar, son adımın reddi (yoksa kabul), bakiye, tahsilat sınırı]. Ret varsa önceki adımlar kabul edilir. */
  const T = {
    "Açık kaydedildi, iptal": ["F", {}, [acik, iptal], DUR, 10800],
    "Açık kaydedildi, silme": ["F", {}, [acik, faturaSil], DUR, 10800],
    "Açık kaydedildi, 900'e indirme": ["F", {}, [acik, fatura(ACIK, 900)], DUR, 10800],
    "Açık kaydedildi, başka cariye": ["F", {}, [acik, fatura(ACIK, 12000, baskasi)], DUR, 10800],
    "Açık, yeniden taksitli, yeniden Açık, iptal": ["F", {}, [acik, fatura(), acik, iptal], DUR, 10800],
    "öbür 5.000 borç dururken Açık, iptal": ["F", { obur: 5000 }, [acik, iptal], DUR, 15800],
    "tamamı peşin yapılır": ["F", {}, [fatura({ ...ACIK, ...pesin(12000) })], DUR, 10800],
    "11.400 peşin, 600 taksit": ["F", {}, [fatura(pesin(11400))], DUR, 10800],
    "Açık, indirim 20.000": ["F", {}, [acik, indirimYap({ amount: "20000" })], /^İndirim müşterinin borcundan \(12\.000,00 TL\) büyük olamaz\.$/, 10800],
    "Açık, 5.000 ödendi, indirim 7.001": ["F", {}, [acik, cariden(5000), indirimYap({ amount: "7000" }), indirimYap({ amount: "7001" })], /\(7\.000,00 TL\)/, 0],
    "Açık, indirimin günü faturadan önce": ["F", {}, [acik, indirimYap({ date: "2026-11-01" })], /^Taksit indiriminin günü, faturanın 05\.11\.2026 gününden önce olamaz\.$/, 10800],
    "Mevcut Borç kartı silindi, borcu silme": ["MB", {}, [kartSil, borcSil], DUR, 10800],
    "Mevcut Borç kartı silindi, borcu 900'e indirme": ["MB", {}, [kartSil, borcYap(900)], DUR, 10800],
    "Mevcut Borç kartı silindi, fatura iptali": ["FMB", {}, [kartSil, iptal], DUR, 10800],
    "Mevcut Borç kartı kapatıldı, fatura iptali": ["FMB", {}, [kartKapat, iptal], DUR, 10800],
    "öbür 5.000 borç dururken karttaki fatura iptali": ["FMB", { obur: 5000 }, [iptal], DUR, 15800],
    "karttaki fatura tamamı peşin": ["FMB", {}, [fatura({ ...ACIK, ...pesin(12000) })], DUR, 10800],
    "stoktan satış silinir": ["SMB", {}, [o => sil(`stock/${o.stok}/moves/${o.m}`)], DUR, 10800],
    "stoktan satış 900'e iner": ["SMB", {}, [stok({ unitPrice: "900" })], DUR, 10800],
    "stoktan satış nakde çevrilir": ["SMB", {}, [stok({ pay: "cash", accountId: undefined })], DUR, 10800],
    "tek taksit silindi, karttan 900": ["MB", TEK, [taksitleriSil, karttan(900)], SINIR("700,00"), 700, 700],
    "tek taksit 300'e indi, karttan 900": ["MB", TEK, [ilkTaksit(300), karttan(900)], SINIR("700,00"), 700, 700],
    "altı taksit silindi, 3.000 alınmıştı, 8.000": ["MB", {}, [karttan(3000), taksitleriSil, karttan(8000)], SINIR("7.800,00"), 7800, 7800],
    "altı taksit silindi, 10.900'lük çek": ["MB", {}, [taksitleriSil, cek(10900)], SINIR("10.800,00"), 10800, 10800],
    "indirim silindi, karttan 11.500, geri yükleme": ["MB", {}, [indirimSil, karttan(11500), geri], GERI("500,00"), 500],
    "indirim silindi, cariden 11.500, geri yükleme": ["F", {}, [indirimSil, cariden(11500), geri], GERI("500,00"), 500],
    "indirim silindi, 11.500'lük çek, geri yükleme (Yeni Borç)": ["YB", {}, [indirimSil, cek(11500), geri], GERI("500,00"), 500],
    "500 avansla silindi, 100 daha alındı, geri yükleme": ["MB", {}, [cariden(11300), indirimSil, cariden(100), geri], GERI("600,00"), 600],
    "indirim silindi, kartın günü ileri alındı, geri yükleme": ["MB", {}, [indirimYap({ date: "2026-11-10" }), indirimSil, kartGunu("2026-11-20"), geri], /^Taksit indirimi geri yüklenemez: indirim 10\.11\.2026 günlü, taksit kartı 20\.11\.2026 gününde açılmış\./, 12000],
    "olur: Açık, 9.000'e indirme": ["F", {}, [acik, fatura(ACIK, 9000)], null, 7800],
    "olur: Açık, tam 1.200'e indirme": ["F", {}, [acik, fatura(ACIK, 1200)], null, 0],
    "olur: 10.800 peşin, 1.200 açık": ["F", {}, [fatura({ ...ACIK, ...pesin(10800) })], null, 0],
    "olur: 10.800 peşin, 1.200 taksit": ["F", {}, [fatura(pesin(10800))], null, 0, 0],
    "olur: aynı belge yeniden kaydedilir, 13.200'e büyür": ["F", {}, [acik, acik, fatura(ACIK, 13200)], null, 12000],
    "olur: indirim silinince iptal": ["F", {}, [acik, indirimSil, iptal], null, 0],
    "olur: kapalı kartın indirimi silinince fatura iptali": ["FMB", {}, [kartKapat, indirimSil, iptal], null, 0],
    "olur: ilgisiz faturanın iptali": ["F", {}, [acik, ilgisiz], null, 10800],
    "olur: ödenip kapatılmış kartta ilgisiz faturanın iptali": ["FMB", {}, [karttan(10800), kartKapat, ilgisiz], null, 0],
    "olur: kart silindi, karttaki fatura 9.000": ["FMB", {}, [kartSil, fatura(ACIK, 9000)], null, 7800],
    "olur: kart silindi, borç 11.000": ["MB", {}, [kartSil, borcYap(11000)], null, 9800],
    "olur: stoktan satış 9.000": ["SMB", {}, [stok({ unitPrice: "9000" })], null, 7800],
    "olur: indirimsiz taksitli fatura peşin": ["F", { ind: 0 }, [fatura({ ...ACIK, ...pesin(12000) })], null, 0],
    "olur: tek taksit silindi, karttan 700": ["MB", TEK, [taksitleriSil, karttan(700)], null, 0, 0],
    "olur: taksitler silindi, avans kutusuyla 11.000": ["MB", {}, [taksitleriSil, karttan(11000, { overpay: true })], null, -200],
    "olur: indirim silinip hemen geri yüklenir": ["F", {}, [indirimSil, geri], null, 10800, 10800],
    "olur: 500 avans dururken silinip geri yüklenir": ["MB", {}, [cariden(11300), indirimSil, geri], null, -500],
    "olur: silindi, 10.800 alındı, geri yüklenir": ["MB", {}, [indirimSil, karttan(10800), geri], null, 0, 0],
  };
  for (const [ad, [tur, kurulum, adimlar, ret, borc, sinir]] of Object.entries(T)) it(ad, async () => {
    const o = await kur(tur, kurulum);
    let r;
    for (const [i, adim] of adimlar.entries()) {
      r = await adim(o);
      if (i < adimlar.length - 1 || !ret) assert.ok(r.status >= 200 && r.status < 300, `adım ${i + 1}: ${r.status} ${r.error || JSON.stringify(r.data).slice(0, 300)}`);
    }
    if (ret) {
      assert.equal(r.status, 409);
      assert.match(r.error || r.data.error, ret);
    }
    assert.equal(await bakiye(o), borc, "cari bakiyesi");
    if (sinir !== undefined) assert.equal((await kartOf(o)).collectLeft, sinir, "formun önerdiği tutar");
  });

  it("taksit kartlarını görmeyen kişi durdurulurken kartın adını, indirimi ve kalanı görmez", async () => {
    const o = await kur("F");
    await acik(o);
    const { client, id } = await kisi(side.server, side.api, "kartsiz", "muhasebe", { remove: ["plans.view"] });
    await p.ok("şirket yetkisi", side.api.put(`/api/companies/access/${id}`, { companies: [sirket] }));
    const r = await client.post(p.w(`invoices/${o.f}/cancel`), ZORLA);
    assert.equal(r.status, 409);
    assert.match(r.error || r.data.error, /^Fatura iptal edilemez: müşterinin taksit kartına indirim yazılmış;/);
  });
  it("yıl sonu devrinden sonra taksitler silinse de sınır indirimli kalandır", async () => {
    const o = await kur("MB");
    s.gun("2027-01-05");
    await devret(side.api, sirket);
    await taksitleriSil(o);
    const r = await p.api.post(p.w(`plans/${o.k}/entries`), { kind: "in", amount: "11000", method: "cash", date: "2027-01-05", similarOk: true, cashForce: true });
    assert.match(r.error || r.data.error, SINIR("10.800,00"));
    assert.equal((await kartOf(o)).collectLeft, 10800);
    await p.ok("10.800", p.api.post(p.w(`plans/${o.k}/entries`), { kind: "in", amount: "10800", method: "cash", date: "2027-01-05", similarOk: true, cashForce: true }));
    assert.equal(await bakiye(o), 0);
  });
});
