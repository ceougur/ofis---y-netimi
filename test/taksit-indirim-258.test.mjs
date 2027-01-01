// 2.5.8 (S-258-7 = A) — taksit kartında İndirim: Toplam değişmez, cariye tek Alacak Yaz satırı yazılır; indirim kalan taksitlere eşit bölünür ya da son taksitten düşer. Kartın Kalan'ı = müşterinin
// borcu, Gecikmiş Borç indirimli taksitten; tahsilat formu indirimli taksiti önerir. Satır silinince kart hiç indirim yapılmamış gibidir. Devredilmemiş = devredilmiş. Beklenen sayılar ELLE.
// DERS 59: "en eski taksite uygula" eşit hücrelerinde, "Toplam'ı da düşür" Toplam 12.000 denetiminde, "kartın kendi kalanından böl" kart seçmeden ödeme hücresinde, "indirimi önceki borca say" vadesi
// ileri borçta, "payı yalnız ilk yazıldığı taksitlerde ara" Otomatik Dağıt hücresinde düşer.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, describe, it } from "node:test";
import { apiOf, boot } from "./banka-210-ortak.mjs";
import { DEVIR_GUNU, OCAK, araVer, borcKarti, borcYaz, dagit, elle, g, kart, karttan, kos, supheli, tahsilat, taksitVadesi, taksite, taksitliFatura } from "./fixtures/ikiz-255-ortak.mjs";
import { islemler, saat } from "./fixtures/para-254-ortak.mjs";
import { createUser } from "./helpers.mjs";
import { createLogger } from "../server/lib/logger.mjs";

const TUR = "indirim";
const indirim = (gun, tutar, spread = "equal", sira = 0) => Object.assign(elle(gun, async (p, o) => {
  const { entryId } = await p.ok("indirim", p.api.post(p.w(`plans/${o.k[sira]}/discount`), { amount: String(tutar), spread }));
  (o.i ||= []).push(entryId);
}), { tur: TUR });
const satirSil = (gun, sira = 0) => Object.assign(elle(gun, (p, o) => p.ok("satır sil", p.api.del(p.w(`accounts/${o.C}/entries/${o.i[sira]}`)))), { tur: TUR });
const satirGeri = (gun, sira = 0) => elle(gun, async (p, o) => {
  const cop = p.w("x").replace("/api/workspace/x", "/api/admin/trash");
  const { id } = (await p.ok("Silinenler", p.api.get(cop))).find(row => row.ref === o.i[sira] || row.id.endsWith(`:${o.i[sira]}`));
  await p.ok("geri yükle", p.api.post(cop.replace("/trash", "/trash/restore"), { id }));
});
const satirDuzelt = (gun, tutar, sira = 0) => elle(gun, (p, o) => p.ok("düzelt", p.api.put(p.w(`accounts/${o.C}/entries/${o.i[sira]}`), { kind: "credit", amount: String(tutar), date: g(gun), note: "x", similarOk: true })));

// Üç kart türü: 12.000, 6 × 2.000, ilk vade 05.12.
const KARTLAR = {
  "Mevcut Borç": [borcYaz("01.11", 12000), borcKarti("05.11", "05.11", 12000, 6, "05.12")],
  "Yeni Borç": [kart("05.11", 6, 2000, "05.12")],
  Fatura: [taksitliFatura("05.11", 12000, 6, "05.12")],
};
const alti = (ilk, orta, son) => [ilk, orta, orta, orta, orta, son];
// durum: [kartın o ana kadarki adımları, eşit: [taksitler, 20.01 Gecikmiş], son taksitten: aynı]
const DURUM = {
  ödenmiş: [[karttan("05.12", 0, 2000)], [alti(0, 1760, 1760), 1760], [alti(0, 2000, 800), 2000]],
  gecikmiş: [[], [alti(1800, 1800, 1800), 3600], [alti(2000, 2000, 800), 4000]],
  kısmî: [[karttan("05.12", 0, 500)], [alti(1300, 1800, 1800), 3100], [alti(1500, 2000, 800), 3500]],
  "elle vadeli": [[karttan("05.12", 0, 2000), taksitVadesi("06.12", 0, 3, "15.01")], [alti(0, 1760, 1760), 3520], [alti(0, 2000, 800), 4000]],
};
const H = {};
for (const [tur, kur] of Object.entries(KARTLAR)) for (const [durum, [once, esit, son]] of Object.entries(DURUM)) {
  H[`${tur}, ${durum}, eşit`] = { adim: [...kur, ...once, indirim("10.12", 1200)], bekle: esit };
  H[`${tur}, ${durum}, son taksitten`] = { adim: [...kur, ...once, indirim("10.12", 1200, "last")], bekle: son };
}
const ODENMIS = DURUM.ödenmiş[0];
for (const [tur, kur] of Object.entries(KARTLAR)) {
  const baz = [...kur, ...ODENMIS];
  Object.assign(H, {
    [`${tur}, ocakta indirim`]: { adim: [...baz, indirim("10.01", 1200)], bekle: DURUM.ödenmiş[1] },
    [`${tur}, silinir`]: { adim: [...baz, indirim("10.12", 1200), satirSil("11.12")], bekle: [alti(0, 2000, 2000), 2000], ikiz: true },
    [`${tur}, ocakta yazılır, silinir, geri yüklenir`]: { adim: [...baz, indirim("10.01", 1200), satirSil("11.01"), satirGeri("12.01")], bekle: DURUM.ödenmiş[1] },
    [`${tur}, sonra 1.760 tahsilat`]: { adim: [...baz, indirim("10.12", 1200), karttan("08.01", 0, 1760)], bekle: [[0, 0, 1760, 1760, 1760, 1760], 0] },
    [`${tur}, sonra 2. taksite 1.760, eski yılda`]: { adim: [...baz, indirim("10.12", 1200), taksite("20.12", 0, 2, 1760)], bekle: [[0, 0, 1760, 1760, 1760, 1760], 0] },
    [`${tur}, iki kez 1.760`]: { adim: [...baz, indirim("10.12", 1200), karttan("20.12", 0, 1760), karttan("08.01", 0, 1760)], bekle: [[0, 0, 0, 1760, 1760, 1760], 0] },
    [`${tur}, sonra Otomatik Dağıt`]: { adim: [...baz, indirim("10.12", 1200), dagit("08.01", 0, 12, "05.12")], bekle: [[0, 0, ...Array(10).fill(880)], 0] },
    [`${tur}, iki indirim`]: { adim: [...baz, indirim("10.12", 1200), indirim("11.12", 800, "last")], bekle: [alti(0, 1760, 960), 1760] },
    [`${tur}, ilki silinen iki indirim`]: { adim: [...baz, indirim("10.01", 1500, "last"), indirim("11.01", 1500, "last"), satirSil("12.01")], bekle: [alti(0, 2000, 500), 2000] },
    // Karttan ödenen para 2. ve 3. taksite geçer: indirimin 2. taksitteki payı 3.'ye kayar. Satır değişmeden kaydedilir ya da silinip geri yüklenirse taksitler yer değiştirmez.
    [`${tur}, 3.000 ödenir, indirim değişmeden kaydedilir`]: { adim: [...baz, indirim("10.01", 1200), karttan("11.01", 0, 3000), satirDuzelt("12.01", 1200)], bekle: [[0, 0, 520, 1760, 1760, 1760], 0] },
    [`${tur}, 3.000 ödenir, indirim silinip geri yüklenir`]: { adim: [...baz, indirim("10.01", 1200), karttan("11.01", 0, 3000), satirSil("12.01"), satirGeri("13.01")], bekle: [[0, 0, 520, 1760, 1760, 1760], 0] },
    [`${tur}, iki indirimden ilki silinip geri yüklenir`]: { adim: [...baz, indirim("10.01", 1500, "last"), indirim("11.01", 1500, "last"), satirSil("12.01"), satirGeri("13.01")], bekle: [[0, 2000, 2000, 2000, 1000, 0], 2000] },
    [`${tur}, 600'e düzeltilir`]: { adim: [...baz, indirim("10.01", 1200), satirDuzelt("11.01", 600)], bekle: [alti(0, 1880, 1880), 1880] },
    [`${tur}, son taksitten büyük`]: { adim: [...baz, indirim("10.12", 2500, "last")], bekle: [[0, 2000, 2000, 2000, 1500, 0], 2000] },
    [`${tur}, kalanın tamamı`]: { adim: [...baz, indirim("10.12", 10000)], bekle: [Array(6).fill(0), 0] },
    [`${tur}, kuruşlu`]: { adim: [...baz, indirim("10.12", 1000.01)], bekle: [alti(0, 1800, 1799.99), 1800] },
  });
}
Object.assign(H, {
  "kart seçmeden ödenmiş": { adim: [...KARTLAR["Yeni Borç"], tahsilat("05.12", 2000), indirim("10.12", 1200)], bekle: DURUM.ödenmiş[1], kendi: alti(2000, 1760, 1760) },
  "borcun vadesi taksitlerden sonra": { adim: [borcYaz("01.11", 12000, "20.08"), borcKarti("05.11", "05.11", 12000, 6, "05.12"), ...ODENMIS, indirim("10.12", 1200)], bekle: DURUM.ödenmiş[1] },
  "hepsi aynı gün": { adim: [borcYaz("05.12", 12000), araVer("05.12"), borcKarti("05.12", "05.12", 12000, 6, "05.12"), araVer("05.12"), karttan("05.12", 0, 2000), araVer("05.12"), indirim("05.12", 1200)], bekle: DURUM.ödenmiş[1] },
  "iki kart, indirim ikincide": { adim: [kart("04.11", 2, 500, "05.12"), kart("05.11", 6, 2000, "05.12"), karttan("05.12", 1, 2000), indirim("10.12", 1200, "equal", 1)], bekle: DURUM.ödenmiş[1], sira: 1, oncu: 1000 },
  "ikinci kart sonra açılır": { adim: [...KARTLAR["Yeni Borç"], ...ODENMIS, indirim("10.12", 1200), kart("11.12", 2, 500, "15.12")], bekle: DURUM.ödenmiş[1], oncu: 1000 },
  "şüphelide 3.000": { adim: [...KARTLAR["Yeni Borç"], ...ODENMIS, indirim("10.12", 1200), supheli("11.12", 3000)], bekle: [alti(0, 1760, 1760), null] },
  "sonradan fazla ödeme": { adim: [...KARTLAR["Yeni Borç"], ...ODENMIS, indirim("10.12", 1200), tahsilat("08.01", 9000)], bekle: [Array(6).fill(0), 0], avans: 200 },
});
const MAHSUP = ["Mevcut Borç, ödenmiş, eşit", "Fatura, ocakta indirim", "Yeni Borç, ocakta yazılır, silinir, geri yüklenir"];
const sayi = r => [r.gecikmis, r.geciken, r.bakiye, ...r.kartlar.map(k => `${k.toplam}/${k.kalan}/${k.satirlar.join(" ")}`)];

describe("2.5.8 — taksit indirimi (devirli = devirsiz)", { timeout: 900_000 }, () => {
  const r = {};
  before(async () => {
    const hucreler = {};
    for (const [ad, h] of Object.entries(H)) Object.assign(hucreler, { [ad]: h }, h.ikiz && { [`${ad} — ikiz`]: { adim: h.adim.filter(x => !x.tur) } });
    // İndirim kartındır: Ocak'ta kesilen yeni faturanın Mahsup Et listesinde yalnız öbür Alacak Yaz (500) çıkar.
    const sonra = async ({ p, O }) => Object.fromEntries(await Promise.all(MAHSUP.map(async ad => {
      await p.kayit(O[ad].C, "credit", 500, OCAK);
      const { id } = await p.fatura(O[ad].C, OCAK, 10, { rest: "open" });
      return [ad, (await p.ok("mahsup", p.api.get(p.w(`invoices/${id}/offsets`)))).entries.map(row => row.left)];
    })));
    for (const devirli of [false, true]) r[devirli] = await kos({ devirli, hucreler, okumalar: [OCAK], raporlu: false, sonra });
  });
  for (const devirli of [false, true]) it(`indirim başka faturaya mahsup edilmez — ${devirli ? `${DEVIR_GUNU} günü devredilmiş` : "devredilmemiş"}`, () => {
    assert.deepEqual(MAHSUP.map(ad => r[devirli].ek[ad]), MAHSUP.map(() => [500]));
  });
  for (const devirli of [false, true]) for (const [ad, { bekle: [taksitler, gecikmis], kendi = taksitler, sira = 0, oncu = 0, avans = 0, ikiz }] of Object.entries(H)) it(`${ad} — ${devirli ? `${DEVIR_GUNU} günü devredilmiş` : "devredilmemiş"}`, () => {
    const o = r[devirli][OCAK][ad];
    const kart1 = o.kartlar[sira];
    const kalan = taksitler.reduce((sum, x) => sum + Math.round(x * 100), 0);
    assert.deepEqual(kart1.satirlar.map(x => Number(x.split("→")[1]) / 100), taksitler, "taksitlerin kalanı");
    assert.deepEqual([kart1.toplam / 100, kart1.kalan, o.bakiye], [12000, kalan, kalan + (oncu - avans) * 100], "Toplam, kartın Kalan'ı, müşterinin borcu");
    if (gecikmis !== null && !oncu) assert.equal(o.gecikmis / 100, gecikmis, "20.01 Gecikmiş Borç");
    if (!avans) assert.deepEqual(kart1.kendi.map(x => x / 100), kendi, "tahsilat formunun taksit kalanları");
    if (ikiz) assert.deepEqual(sayi(o), sayi(r[devirli][OCAK][`${ad} — ikiz`]), "hiç indirim yapılmamış ikizi");
  });
});

describe("2.5.8 — indirimin sınırları ve tahsilat formu", { timeout: 300_000 }, () => {
  let side, p, C, K;
  const s = saat("2026-12-10");
  const yaz = body => p.api.post(p.w(`plans/${K}/discount`), body);
  before(async () => {
    side = await boot({ log: createLogger("silent"), now: s.now });
    p = islemler(side.api, (await side.api.post("/api/companies", { name: "Sınır" })).data.company.id);
    C = await p.cari("Ayşe Yılmaz");
    K = await p.kart(C, "2026-11-05", 12000, 6, "2026-12-05");
    await p.karttan(C, 2000, "2026-12-05", K);
  });
  after(() => side.server.close());
  const oku = async () => p.ok("kart", p.api.get(p.w(`plans/${K}`)));

  it("ret: 0, kalandan büyük, dağıtım yanlış, pencere eskimiş — hiçbir şey yazılmaz", async () => {
    for (const [body, durum, ileti] of [
      [{ amount: "0" }, 400, /sıfırdan büyük/], [{ amount: "10000,01" }, 400, /İndirim kartın kalanından \(10\.000,00 TL\) büyük olamaz\./],
      [{ amount: "100", spread: "x" }, 400, /nasıl dağıtılacağını/], [{ amount: "100", remaining: 12000 }, 409, /Kart siz açtıktan sonra değişti.*10\.000,00 TL/],
    ]) {
      const res = await yaz(body);
      assert.equal(res.status, durum, JSON.stringify(body));
      assert.match(res.error || res.data?.error, ileti);
    }
    assert.equal((await oku()).totals.remaining, 10000);
  });
  it("aynı istek iki kez gönderilir: tek satır; formun önerisi 1.760, sınırı 8.800", async () => {
    const body = { amount: "1200", spread: "equal", remaining: 10000, requestId: randomUUID() };
    const [a, b] = [await yaz(body), await yaz(body)];
    assert.deepEqual([a.status, b.status, b.data.replayed, a.data.entryId === b.data.entryId], [200, 200, true, true]);
    const k = await oku();
    assert.deepEqual([k.totals.total, k.totals.paid, k.totals.discount, k.totals.remaining, k.collectLeft, k.ownNext.remaining, k.ownNext.no], [12000, 2000, 1200, 8800, 8800, 1760, 2]);
    const cari = await p.ok("cari", p.api.get(p.w(`accounts/${C}`)));
    assert.deepEqual([cari.totals.balance, cari.plans[0].collectLeft, cari.plans[0].totals.remaining], [8800, 8800, 8800]);
    assert.deepEqual(cari.ledger.filter(line => line.credit === 1200).map(line => [line.date, line.note]), [["2026-12-10", "Taksit indirimi: Kart"]]);
    const fazla = await p.api.post(p.w(`plans/${K}/entries`), { kind: "in", amount: "8800,01", method: "cash", date: "2026-12-10", similarOk: true });
    assert.deepEqual([fazla.status, fazla.code || fazla.data?.code], [409, "plan-overpay"]);
    await p.mutabakat("indirim");
  });
  it("indirim gelir tablosunda satıştan indirim (611); Kasa'ya girmez", async () => {
    assert.equal(Math.abs(await p.hesap("611")) / 100, 1200);
  });
  it("yetki: Alacak Yaz yetkisi olmayan indirim yazamaz ve nedenini okur; banka yetkisi aranmaz", async () => {
    const rol = async (name, permissions) => {
      const { id } = (await p.ok("rol", p.api.post("/api/admin/roles", { name, description: "", permissions })));
      const uye = apiOf(await createUser(side.server, p.api.client, { username: `kart-${name.toLowerCase()}`, role: id }));
      const users = await p.ok("kullanıcılar", p.api.get("/api/admin/users"));
      await p.ok("şirket", p.api.put(`/api/companies/access/${users.find(x => x.username === `kart-${name.toLowerCase()}`).id}`, { companies: [p.company] }));
      return (await uye.post(p.w(`plans/${K}/discount`), { amount: "10" }));
    };
    const yok = await rol("Taksit", ["plans.view", "plans.manage", "accounts.view"]);
    assert.equal(yok.status, 403);
    assert.match(yok.error || yok.data?.error, /Alacak Yaz yetkisi gerekir/);
    assert.equal((await oku()).totals.remaining, 8800);
    assert.equal((await rol("Bankasiz", ["plans.view", "plans.manage", "accounts.view", "accounts.manage"])).status, 200);
    assert.equal((await oku()).totals.remaining, 8790);
  });
  it("indirimden önceki güne yazılan tahsilat indirimli taksitleri kapatınca indirim kalan taksitten düşer: kart biter, öbür kart aynı", async () => {
    const c = await p.cari("Geriye Tarihli");
    const obur = await p.kart(c, "2026-11-05", 1500, 3, "2026-12-01");
    const k = await p.kart(c, "2026-11-05", 12000, 6, "2026-12-05");
    await p.karttan(c, 2000, "2026-12-05", k);
    await p.ok("indirim", p.api.post(p.w(`plans/${k}/discount`), { amount: "1200", spread: "equal" }));
    await p.karttan(c, 8800, "2026-12-08", k);
    const { totals, items } = await p.ok("kart", p.api.get(p.w(`plans/${k}`)));
    assert.deepEqual([totals.remaining, totals.paid, totals.discount, ...items.map(x => x.remaining)], [0, 10800, 1200, 0, 0, 0, 0, 0, 0]);
    assert.deepEqual([(await p.ok("öbür kart", p.api.get(p.w(`plans/${obur}`)))).totals.remaining, (await p.ok("cari", p.api.get(p.w(`accounts/${c}`)))).totals.balance], [1500, 1500], "indirim öbür karta geçmez");
    await p.mutabakat("geriye tarihli tahsilat");
  });
  it("kapalı kart: ne yapılacağını söyleyen ret", async () => {
    await p.ok("kapat", p.api.put(p.w(`plans/${K}`), { status: "closed" }));
    const kapali = await yaz({ amount: "100" });
    assert.deepEqual([kapali.status, kapali.code || kapali.data?.code], [409, "plan-closed"]);
  });
});

// İndirimli kartın borcu kalkınca 1.200 müşteriye alacak kalmaz: işlem reddedilir, indirim satırı silinince olur. DERS 59: yalnız silmeye bakan kod iptal / düzenleme / cari değişimi satırlarında, "caride bakiye
// eksiye düşerse" diye bakan kod öbür borcu olan müşteride, indirimi olan her kartta reddeden kod "olur" satırlarında kırmızı olur.
describe("2.5.8 — indirimli kartın borcu kalkarsa", { timeout: 300_000 }, () => {
  let side, p;
  const s = saat("2026-12-12");
  const [N, O] = ["2026-11-05", "2026-12-05"];
  const zorla = { reason: "Yanlış giriş", force: true, cashForce: true, stockForce: true };
  const sil = url => p.api.del(p.w(`${url}?force=1&cashForce=1&stockForce=1`));
  before(async () => {
    side = await boot({ log: createLogger("silent"), now: s.now });
    p = islemler(side.api, (await side.api.post("/api/companies", { name: "Borçsuz" })).data.company.id);
  });
  after(() => side.server.close());
  const duzenle = (o, ek) => async () => {
    const d = await p.ok("fatura", p.api.get(p.w(`invoices/${o.f}`)));
    const govde = { kind: "sale", accountId: o.C, number: d.number, issueDate: d.issueDate, updatedAt: d.updatedAt, lines: [{ name: "Hizmet", qty: 40, unitPrice: 300, discountRate: 0, vatRate: 0 }], payment: { cash: [], rest: "installments", installments: { count: 6, firstDue: O, everyMonths: 1 } }, ...zorla, similarOk: true };
    return p.api.post(p.w(`invoices/${o.f}/edit`), { ...govde, ...(await ek(o)) });
  };
  const satir = qty => ({ lines: [{ name: "Hizmet", qty, unitPrice: 300, discountRate: 0, vatRate: 0 }] });
  // 12.000 borçlu müşteri, 6 taksitli kart, 1.200 indirim. tur: YB (Yeni Borç kartı), MB (Borç Yaz + Mevcut Borç kartı), F (faturanın kartı), FMB (vadeli fatura + Mevcut Borç kartı).
  let no = 0;
  async function kur(tur, { odenen = 0, obur = 0, spread = "equal", vade = "" } = {}) {
    const o = { C: await p.cari(`Müşteri ${(no += 1)}`), B: await p.cari(`Başka ${no}`) };
    if (obur) await p.kayit(o.C, "debt", obur, N);
    if (tur === "MB") o.b = (await p.kayit(o.C, "debt", 12000, N)).entryId;
    if (tur === "FMB") o.f = (await p.fatura(o.C, N, 40, { rest: "open" })).id;
    if (tur === "F") {
      o.belge = await p.fatura(o.C, N, 40, { cash: [], rest: "installments", installments: { count: 6, firstDue: O, everyMonths: 1 } });
      o.f = o.belge.id;
      o.k = (await p.ok("fatura", p.api.get(p.w(`invoices/${o.f}`)))).planId;
    } else o.k = await p.kart(o.C, N, 12000, 6, O, tur !== "YB");
    if (vade) await p.ok("vade", p.api.put(p.w(`plans/${o.k}/items/${(await kartOf(o.k)).items[2].id}`), { dueDate: vade }));
    if (odenen) await p.karttan(o.C, odenen, O, o.k);
    o.i = (await p.ok("indirim", p.api.post(p.w(`plans/${o.k}/discount`), { amount: "1200", spread }))).entryId;
    return o;
  }
  const kartOf = async id => p.ok("kart", p.api.get(p.w(`plans/${id}`)));
  const bakiye = async C => (await p.ok("cari", p.api.get(p.w(`accounts/${C}`)))).totals.balance;
  const RET = [
    ["Yeni Borç kartı silinir", "YB", o => sil(`plans/${o.k}`), /^Taksit kartı silinemez: “Kart” taksit kartına 1\.200,00 TL indirim yazılmış;.*Önce cari kartındaki “Taksit indirimi” satırını silin/, 0],
    ["Yeni Borç kartı silinir, müşterinin 5.000 öbür borcu var", "YB", o => sil(`plans/${o.k}`), /silinemez/, 5000, { obur: 5000 }],
    ["2.000 ödenmiş Yeni Borç kartı silinir", "YB", o => sil(`plans/${o.k}`), /silinemez/, 0, { odenen: 2000 }],
    ["Yeni Borç kartının carisi değişir", "YB", o => p.api.put(p.w(`plans/${o.k}`), { accountId: o.B }), /^Taksit kartı düzenlenemez/, 0],
    ["Yeni Borç kartının toplamı 1.000'e iner", "YB", o => p.api.put(p.w(`plans/${o.k}`), { total: "1000" }), /^Taksit kartı düzenlenemez/, 1000],
    ["Otomatik Dağıt toplamı 1.000 yapar", "YB", o => p.api.post(p.w(`plans/${o.k}/distribute`), { total: "1000", count: 5, firstDue: O, everyMonths: 1 }), /^Otomatik Dağıt kaydedilemez/, 1000],
    ["taksitli fatura iptal edilir", "F", o => p.api.post(p.w(`invoices/${o.f}/cancel`), zorla), /^Fatura iptal edilemez/, 0],
    ["2.000 ödenmiş taksitli fatura iptal edilir", "F", o => p.api.post(p.w(`invoices/${o.f}/cancel`), zorla), /^Fatura iptal edilemez/, -2000, { odenen: 2000 }],
    ["taksitli fatura silinir, müşterinin 5.000 öbür borcu var", "F", o => sil(`invoices/${o.f}`), /^Fatura silinemez/, 5000, { obur: 5000 }],
    ["taksitli faturanın carisi değişir", "F", o => duzenle(o, () => ({ accountId: o.B }))(), /^Fatura düzenlenemez/, 0],
    ["taksitli fatura 900'e iner", "F", o => duzenle(o, () => satir(3))(), /^Fatura düzenlenemez/, 900],
    ["kartın içine aldığı borç silinir", "MB", o => sil(`accounts/${o.C}/entries/${o.b}`), /^Borç hareketi silinemez/, 0],
    ["kartın içine aldığı borç 900'e iner", "MB", o => p.api.put(p.w(`accounts/${o.C}/entries/${o.b}`), { kind: "debt", amount: "900", date: N, note: "borç", similarOk: true }), /^Borç hareketi düzeltilemez/, 900],
    ["kartın içine aldığı fatura iptal edilir", "FMB", o => p.api.post(p.w(`invoices/${o.f}/cancel`), zorla), /^Fatura iptal edilemez/, 0],
  ];
  for (const [ad, tur, islem, ileti, sonra, ek = {}] of RET) it(`${ad}: ret; indirim silinince olur, bakiye ${sonra}`, async () => {
    const o = await kur(tur, ek);
    const once = await bakiye(o.C);
    const r = await islem(o);
    assert.deepEqual([r.status, r.code || r.data?.code], [409, "plan-discount-left"], JSON.stringify(r.data || r).slice(0, 300));
    assert.match(r.error || r.data?.error, ileti);
    assert.equal(await bakiye(o.C), once, "hiçbir şey yazılmadı");
    await p.ok("indirim silinir", sil(`accounts/${o.C}/entries/${o.i}`));
    await p.ok(ad, islem(o));
    assert.equal(await bakiye(o.C), sonra);
  });
  it("olur: Mevcut Borç kartı silinir (borç caride kalır), taksitli fatura taksitsiz yapılır, mal iadesi, ilgisiz fatura iptali", async () => {
    const mb = await kur("MB");
    await p.ok("MB silinir", sil(`plans/${mb.k}`));
    assert.equal(await bakiye(mb.C), 10800);
    const f = await kur("F");
    await p.ok("taksitsiz", duzenle(f, () => ({ payment: { cash: [], rest: "open" } }))());
    assert.equal(await bakiye(f.C), 10800);
    const iadeli = await kur("F");
    await p.iade(iadeli.C, iadeli.belge, "2026-12-12", 10);
    assert.equal(await bakiye(iadeli.C), 7800, "12.000 − 1.200 indirim − 3.000 iade");
    const avansli = await kur("MB");
    const ilgisiz = (await p.fatura(avansli.C, N, 1, { rest: "open" })).id;
    await p.kayit(avansli.C, "in", 13000, "2026-12-11");
    await p.ok("ilgisiz fatura iptal", p.api.post(p.w(`invoices/${ilgisiz}/cancel`), zorla));
    assert.equal(await bakiye(avansli.C), -2200, "12.000 borç, 1.200 indirim, 13.000 ödeme");
  });
  // Taksitlere bölünmemiş kısma düşen indirim de İndirim'dir ("Alacak Yaz ile Kapanan" değil); formun sınırı indirimlidir.
  it("bölünmemiş kısımda: taksitsiz 1.200'lük kartta 300 indirim · 3 × 400'lük kartta 300 indirimden sonra 3. taksit silinir", async () => {
    const taksitsiz = (await p.ok("kart", p.api.post(p.w("plans"), { accountId: await p.cari("Taksitsiz"), name: "Taksitsiz", total: "1200", mode: "manual", registeredOn: N, coversBalance: false }))).id;
    const uclu = await p.kart(await p.cari("Üçlü"), N, 1200, 3, O, false);
    for (const k of [taksitsiz, uclu]) await p.ok("indirim", p.api.post(p.w(`plans/${k}/discount`), { amount: "300", spread: "equal" }));
    await p.ok("3. taksit silinir", sil(`plans/${uclu}/items/${(await kartOf(uclu)).items[2].id}`));
    for (const k of [taksitsiz, uclu]) {
      const { totals: t, collectLeft } = await kartOf(k);
      assert.deepEqual([t.total, t.discount, t.nettedNote - t.discount, t.remaining, collectLeft], [1200, 300, 0, 900, 900]);
    }
    const rapor = await p.rapor("taksit-kartlari", "planStatus=all");
    const satir = rapor.rows.find(row => row.includes("Taksitsiz"));
    assert.equal(satir[rapor.headers.indexOf("İndirim")], "300,00 TL");
    assert.equal(rapor.headers.includes("Alacak Yaz ile Kapanan"), false, "Alacak Yaz'ı olan kart yok");
  });
  it("taksitli fatura 9.000'e iner: indirim yeni taksitlere eşit bölünür, form 7.800'ü sınır alır", async () => {
    const o = await kur("F");
    await p.ok("9.000", duzenle(o, () => satir(30))());
    const k = await kartOf((await p.ok("fatura", p.api.get(p.w(`invoices/${o.f}`)))).planId);
    assert.deepEqual([k.totals.total, k.totals.discount, k.totals.remaining, k.collectLeft, ...k.items.map(x => x.remaining)], [9000, 1200, 7800, 7800, 1300, 1300, 1300, 1300, 1300, 1300]);
    assert.deepEqual([k.ownNext.remaining, await bakiye(o.C)], [1300, 7800]);
    // Yeni karta taşınan indirim satırı silinince kart indirimsizdir.
    await p.ok("indirim silinir", sil(`accounts/${o.C}/entries/${o.i}`));
    assert.deepEqual((await kartOf(k.id || k.plan?.id)).items.map(x => x.remaining), Array(6).fill(1500));
  });
  it("3. taksitinin vadesi elle değişmiş kart korunur: fatura 9.000'e inince indirim kalan taksitlere yeniden bölünür, 12.000'e dönünce eski yerine gelir", async () => {
    const kalan = async o => (await kartOf(o.k)).items.map(x => x.remaining);
    for (const [spread, dokuz, oniki] of [["equal", [1760, 1760, 1760, 1760, 760], Array(6).fill(1800)], ["last", [2000, 2000, 2000, 1800, 0], [2000, 2000, 2000, 2000, 2000, 800]]]) {
      const o = await kur("F", { spread, vade: "2027-02-15" });
      await p.ok("9.000", duzenle(o, () => satir(30))());
      assert.deepEqual(await kalan(o), dokuz, spread);
      await p.ok("12.000", duzenle(o, () => satir(40))());
      assert.deepEqual(await kalan(o), oniki, spread);
    }
  });
  it("Silinenler: kartı silinmiş indirim tek başına geri gelmez, kart gelince gelir", async () => {
    const o = await kur("YB");
    const cop = p.w("x").replace("/api/workspace/x", "/api/admin/trash");
    const geri = async ref => p.api.post(cop.replace("/trash", "/trash/restore"), { id: (await p.ok("Silinenler", p.api.get(cop))).find(row => row.ref === ref || row.id.endsWith(`:${ref}`)).id, force: true });
    await p.ok("indirim silinir", sil(`accounts/${o.C}/entries/${o.i}`));
    await p.ok("kart silinir", sil(`plans/${o.k}`));
    const r = await geri(o.i);
    assert.deepEqual([r.status, r.code || r.data?.code, await bakiye(o.C)], [409, "plan-discount-left", 0]);
    assert.match(r.error || r.data?.error, /^Taksit indirimi geri yüklenemez: “Kart” taksit kartı silinmiş/);
    await p.ok("kart geri", geri(o.k));
    await p.ok("indirim geri", geri(o.i));
    assert.deepEqual([await bakiye(o.C), ...(await kartOf(o.k)).items.map(x => x.remaining)], [10800, 1800, 1800, 1800, 1800, 1800, 1800]);
    await p.mutabakat("silinen ve dönen indirim");
  });
  // Hangi yanlış kod geçerdi?: yalnız bakiyenin eksiye düşüp düşmediğine bakan → müşterinin öbür borcu indirimi karşılar, bakiye 3.800 olur.
  for (const [ad, tur, kaldir] of [
    ["elle yazılmış borcu silinmiş", "MB", o => sil(`accounts/${o.C}/entries/${o.b}`)],
    ["faturası silinmiş", "FMB", o => sil(`invoices/${o.f}`)],
    ["faturası iptal edilmiş", "FMB", o => p.api.post(p.w(`invoices/${o.f}/cancel`), zorla)],
  ]) it(`Silinenler: ${ad} kartın indirimi, müşterinin 5.000 öbür borcu varken de geri gelmez`, async () => {
    const o = await kur(tur, { obur: 5000 });
    const cop = p.w("x").replace("/api/workspace/x", "/api/admin/trash");
    const geri = async ref => p.api.post(cop.replace("/trash", "/trash/restore"), { id: (await p.ok("Silinenler", p.api.get(cop))).find(row => row.ref === ref || row.id.endsWith(`:${ref}`)).id, force: true });
    await p.ok("indirim silinir", sil(`accounts/${o.C}/entries/${o.i}`));
    await p.ok("kart silinir", sil(`plans/${o.k}`));
    await p.ok(ad, kaldir(o));
    const r = await geri(o.i);
    assert.deepEqual([r.status, r.code || r.data?.code, await bakiye(o.C)], [409, "plan-discount-left", 5000]);
    assert.match(r.error || r.data?.error, /^Taksit indirimi geri yüklenemez: .*indirim müşterinin öbür borcundan düşerdi\. Kart Silinenler'deyse önce kartı ve borcunu geri yükleyin/);
    if (tur === "MB") {
      await p.ok("borç geri", geri(o.b));
      await p.ok("kart geri", geri(o.k));
      await p.ok("indirim geri", geri(o.i));
      assert.deepEqual([await bakiye(o.C), ...(await kartOf(o.k)).items.map(x => x.remaining)], [15800, 1800, 1800, 1800, 1800, 1800, 1800]);
    }
    await p.mutabakat(ad);
  });
});
