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
const sayi = r => [r.gecikmis, r.geciken, r.bakiye, ...r.kartlar.map(k => `${k.toplam}/${k.kalan}/${k.satirlar.join(" ")}`)];

describe("2.5.8 — taksit indirimi (devirli = devirsiz)", { timeout: 900_000 }, () => {
  const r = {};
  before(async () => {
    const hucreler = {};
    for (const [ad, h] of Object.entries(H)) Object.assign(hucreler, { [ad]: h }, h.ikiz && { [`${ad} — ikiz`]: { adim: h.adim.filter(x => !x.tur) } });
    for (const devirli of [false, true]) r[devirli] = await kos({ devirli, hucreler, okumalar: [OCAK], raporlu: false });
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
