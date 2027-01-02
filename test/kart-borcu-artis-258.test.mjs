// 2.5.8 (S-258-113 = A) — birden çok borcu taşıyan Mevcut Borç kartında borçlardan biri sonradan BÜYÜR: artan kısım borcun kendi vadesiyle ayrı durur, kart açıldığı günkü gibi kalır; artış geri alınınca
// hiç yapılmamış gibi olur. Kart açılırken her borcun tutarı ve açığı kartın açılış izine bir kez yazılır (lib/cover-scope.mjs grownPart). Beklenen sayılar ELLE; artış ayrıca, aynı vadeyle
// karttan sonra yazılmış ayrı bir borçla karşılaştırılır (elle ikizler ve tohumlu rastgele ikizler).
// DERS 59: artışı karta alan kod "500 → 750"nin 26.10'unda (0), geri alınan artışı taksitten kesen kod "500 → 750 → 500"ün taksitlerinde (300 / 550), yalnız tutar farkına bakan kod "aynı Düzenle'de
// 250 peşin" hücresinde (artış iki kez düşer), yalnız açık farkına bakan kod "karttan önceki ödeme silinir" hücresinde, iki hesaptan birini düzelten kod "sonra 300 iade" hücresinde düşer.
import assert from "node:assert/strict";
import { cpSync, mkdtempSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { before, describe, it } from "node:test";
import { DEVIR_GUNU, MAYIS, SUBAT, borcYaz, elle, g, iade, kart, karttan, kos, tahsilat, taksitIadesi } from "./fixtures/ikiz-255-ortak.mjs";
import { loginAdmin, startTestServer } from "./helpers.mjs";

const GUNLER = ["2026-10-15", "2026-10-26", "2026-11-25", "2026-12-20", SUBAT];
const TAKSITLER = [["05.11", 550], ["05.01", 550]];
const satir = tutar => [{ name: "Hizmet", qty: tutar / 10, unitPrice: 10, discountRate: 0, vatRate: 0 }];

/** Borcun iki hâli: satış faturası (Düzenle) ve Borç Yaz (hareketi düzelt). d: [gün, tutar, vade]. */
const FATURA = {
  yaz: (gun, tutar, vade) => elle(gun, async (p, o) => { o.f.push({ ...(await p.fatura(o.C, g(gun), tutar / 10, { rest: "open" }, { fiyat: 10, vade: g(vade) })), fiyat: 10 }); }),
  degis: (gun, sira, tutar, pesin = 0) => elle(gun, async (p, o) => {
    const d = await p.ok("fatura", p.api.get(p.w(`invoices/${o.f[sira].id}`)));
    const cash = pesin ? [{ method: "cash", amount: String(pesin) }] : [];
    await p.ok("düzenle", p.api.post(p.w(`invoices/${d.id}/edit`), { kind: d.kind, accountId: o.C, number: d.number, issueDate: d.issueDate, updatedAt: d.updatedAt, lines: satir(tutar), payment: { cash, cheques: [], endorse: [], rest: "open", dueDate: d.dueDate }, force: true, cashForce: true }));
    o.f[sira].line = (await p.ok("fatura", p.api.get(p.w(`invoices/${d.id}`)))).lines[0].id;
  }),
};
const BORC = {
  yaz: (gun, tutar, vade) => elle(gun, async (p, o) => { (o.b ||= []).push({ id: (await p.kayit(o.C, "debt", tutar, g(gun), { dueDate: g(vade) })).entryId, gun, vade }); }),
  degis: (gun, sira, tutar) => elle(gun, (p, o) => p.ok("düzelt", p.api.put(p.w(`accounts/${o.C}/entries/${o.b[sira].id}`), { kind: "debt", amount: String(tutar), date: g(o.b[sira].gun), dueDate: g(o.b[sira].vade), cashForce: true, similarOk: true }))),
};
/** Stoktan veresiye satış: vadesi satış günüdür. */
const satis = tutar => ({ kind: "out", reason: "sale", qty: String(tutar / 10), unitPrice: "10", pay: "account", force: true, cashForce: true, similarOk: true });
const SATIS = {
  yaz: (gun, tutar) => elle(gun, async (p, o) => {
    p.satisUrunu ||= (await p.ok("ürün", p.api.post(p.w("stock"), { name: "Satış Ürünü", unit: "Adet", openingQty: "100000", unitPrice: "10", openingCash: false }))).id;
    (o.ss ||= []).push({ id: (await p.ok("stoktan satış", p.api.post(p.w(`stock/${p.satisUrunu}/moves`), { ...satis(tutar), accountId: o.C, date: g(gun) }))).moveId, gun });
  }),
  degis: (gun, sira, tutar) => elle(gun, (p, o) => p.ok("satış düzelt", p.api.put(p.w(`stock/${p.satisUrunu}/moves/${o.ss[sira].id}`), { ...satis(tutar), accountId: o.C, date: g(o.ss[sira].gun) }))),
};
/** Mevcut Borç kartı: elle yazılan taksitleriyle. */
const mevcutKart = (gun, toplam, taksitler) => elle(gun, async (p, o) => {
  const { id } = await p.ok("kart", p.api.post(p.w("plans"), { name: "Kart", registeredOn: g(gun), total: String(toplam), accountId: o.C, mode: "manual", coversBalance: true }));
  o.k.push(id);
  for (const [vade, tutar] of taksitler) await p.ok("taksit", p.api.post(p.w(`plans/${id}/items`), { dueDate: g(vade), amount: String(tutar) }));
});
const kayit = (gun, kind, tutar, ek = {}) => elle(gun, async (p, o) => { (o.h ||= []).push((await p.kayit(o.C, kind, tutar, g(gun), ek)).entryId); });
const bagli = (gun, sira, tutar) => elle(gun, async (p, o) => { (o.h ||= []).push((await p.kayit(o.C, "in", tutar, g(gun), { invoiceId: o.f[sira].id })).entryId); });
const stokIade = (gun, tutar) => elle(gun, async (p, o) => {
  p.iadeUrunu ||= (await p.ok("ürün", p.api.post(p.w("stock"), { name: "İade Ürünü", unit: "Adet", openingQty: "1000", unitPrice: "10", openingCash: false }))).id;
  await p.ok("stoktan iade", p.api.post(p.w(`stock/${p.iadeUrunu}/moves`), { kind: "in", reason: "return", qty: String(tutar / 10), unitPrice: "10", pay: "account", accountId: o.C, date: g(gun) }));
});
const sil = (gun, sira) => elle(gun, (p, o) => p.ok("sil", p.api.del(p.w(`accounts/${o.C}/entries/${o.h[sira]}?cashForce=1`))));
// S-258-126 = A: kart açılırken carinin olmayan eski tarihli borç (silinmişken geri yüklenen; yanlış cariye yazılıp sonra bu cariye alınan) bütünüyle sonradan gelmiştir, karta girmez.
const geriYukle = (gun, sira) => elle(gun, async (p, o) => {
  const cop = url => p.w("x").replace("/api/workspace/x", `/api/admin/trash${url}`);
  const { id } = (await p.ok("Silinenler", p.api.get(cop("")))).find(item => item.ref === o.h[sira]);
  await p.ok("geri yükle", p.api.post(cop("/restore"), { id, force: true, cashForce: true }));
});
const yanlisCariye = (gun, tutar, vade) => elle(gun, async (p, o) => { o.yanlis = { cari: await p.cari(`Yanlış ${o.ad}`), vade }; o.yanlis.id = (await p.kayit(o.yanlis.cari, "debt", tutar, g(gun), { dueDate: g(vade) })).entryId; });
const buCariye = (gun, borcGunu, tutar) => elle(gun, (p, o) => p.ok("cari düzelt", p.api.put(p.w(`accounts/${o.yanlis.cari}/entries/${o.yanlis.id}`), { kind: "debt", amount: String(tutar), date: g(borcGunu), dueDate: g(o.yanlis.vade), accountId: o.C, cashForce: true, similarOk: true })));
const satisSil = (gun, sira) => elle(gun, (p, o) => p.ok("satış sil", p.api.del(p.w(`stock/${p.satisUrunu}/moves/${o.ss[sira].id}?force=1&cashForce=1`))));
const satisGeri = (gun, sira) => elle(gun, async (p, o) => {
  const cop = url => p.w("x").replace("/api/workspace/x", `/api/admin/trash${url}`);
  const { id } = (await p.ok("Silinenler", p.api.get(cop("")))).find(item => item.ref === o.ss[sira].id);
  await p.ok("geri yükle", p.api.post(cop("/restore"), { id, force: true, cashForce: true, stockForce: true }));
});
const mahsup = (gun, sira, hareket, tutar) => elle(gun, (p, o) => p.mahsup(o.f[sira].id, "entry", o.h[hareket], tutar, g(gun)));
const ayri = (gun, borcGunu, tutar, vade) => elle(gun, async (p, o) => { (o.h ||= []).push((await p.kayit(o.C, "debt", tutar, g(borcGunu), { dueDate: g(vade) })).entryId); });

// bekle: [15.10, 26.10, 25.11, 20.12, 20.02 Gecikmiş] · bakiye · ilk kart [Toplam, taksitlerin kalanı] · varsa kartın Kalan'ı
const KART = mevcutKart("05.09", 1100, TAKSITLER);
const ikiBorc = B => [B.yaz("02.09", 500, "20.10"), B.yaz("04.09", 600, "15.12"), KART];
const UCUNCU = B => [B.yaz("06.09", 400, "20.01"), mevcutKart("07.09", 400, [["25.10", 200], ["10.01", 200]])];
const TEK = B => [B.yaz("02.09", 500, "20.10"), mevcutKart("05.09", 500, [["05.11", 250], ["05.01", 250]])];
const GEC = B => [B.yaz("02.09", 500, "20.11"), B.yaz("04.09", 600, "15.12"), KART];
const BOLUNMEMIS = B => [B.yaz("02.09", 500, "20.10"), mevcutKart("05.09", 500, [["05.11", 100]])];
// Kart, cariye verilmiş parayı da içine alabilir (500'lük borç + 300 ödeme): o da kart açılırken vardır, sonradan gelmiş sayılmaz (S-258-126'nın ara hâlinde 300'ü hemen gecikiyordu).
const VERILEN = B => [B.yaz("02.09", 500, "20.10"), kayit("03.09", "out", 300), mevcutKart("05.09", 800, [["05.11", 400], ["05.01", 400]])];
const buyumemis = [[0, 0, 550, 550, 1100], 1100, [1100, [550, 550]]];
// İade yazıldıktan sonra büyüyüp geri azalan ya da iadeden önceki kaydı silinen borç: iadenin karttan düştüğü pay yazıldığı gündeki gibi kalır, artan kısım ona girmez. Bugünkü tutarla ölçen kodda ilk hücrede
// 26 Ekim 0, kart 450'dir (2.5.8'in ara hâli; 2.5.7'de sayılar doğruydu). e: 15 Ekim'de açık duran artış (satışın vadesi kendi günüdür).
const IADEDEN_SONRA = (B, e = 0) => ({
  "tek borçlu kart, stoktan 150 iade, 500 → 750 → 600": { adim: [...TEK(B), stokIade("18.09", 150), B.degis("20.09", 0, 750), B.degis("22.09", 0, 600)], ikiz: [...TEK(B), stokIade("18.09", 150), B.degis("22.09", 0, 600)], bekle: [[e && 100, 100, 250, 250, 450], 450, [350, [150, 200]]] },
  "tek borçlu kart, 500 → 550, stoktan 150 iade, 550 → 750 → 600": { adim: [...TEK(B), B.degis("17.09", 0, 550), stokIade("18.09", 150), B.degis("20.09", 0, 750), B.degis("22.09", 0, 600)], ikiz: [...TEK(B), B.degis("17.09", 0, 550), stokIade("18.09", 150), B.degis("22.09", 0, 600)], bekle: [[e && 50, 50, 200, 200, 450], 450, [400, [150, 250]]] },
  "tek borçlu kart, yanlış 100 ödeme, stoktan 150 iade, 500 → 750, ödeme silinir": { adim: [...TEK(B), kayit("16.09", "in", 100), stokIade("18.09", 150), B.degis("20.09", 0, 750), sil("22.09", 0)], ikiz: [...TEK(B), stokIade("18.09", 150), B.degis("20.09", 0, 750)], bekle: [[e && 250, 250, 400, 400, 600], 600, [350, [150, 200]]] },
});
const ORTAK = B => ({
  ...IADEDEN_SONRA(B),
  "artış yok": { adim: ikiBorc(B), bekle: buyumemis },
  "500 → 750": { adim: [...ikiBorc(B), B.degis("20.09", 0, 750)], ikiz: [...ikiBorc(B), ayri("20.09", "02.09", 250, "20.10")], bekle: [[0, 250, 800, 800, 1350], 1350, [1100, [550, 550]]] },
  "500 → 750 → 500": { adim: [...ikiBorc(B), B.degis("20.09", 0, 750), B.degis("22.09", 0, 500)], ikiz: ikiBorc(B), bekle: buyumemis },
  "500 → 750 → 600": { adim: [...ikiBorc(B), B.degis("20.09", 0, 750), B.degis("22.09", 0, 600)], ikiz: [...ikiBorc(B), ayri("20.09", "02.09", 100, "20.10")], bekle: [[0, 100, 650, 650, 1200], 1200, [1100, [550, 550]]] },
  "500 → 750 → 400": { adim: [...ikiBorc(B), B.degis("20.09", 0, 750), B.degis("22.09", 0, 400)], ikiz: [...ikiBorc(B), B.degis("22.09", 0, 400)], bekle: [[0, 0, 450, 450, 1000], 1000, [1000, [450, 550]]] },
  "500 → 750 → 900": { adim: [...ikiBorc(B), B.degis("20.09", 0, 750), B.degis("22.09", 0, 900)], ikiz: [...ikiBorc(B), ayri("20.09", "02.09", 400, "20.10")], bekle: [[0, 400, 950, 950, 1500], 1500, [1100, [550, 550]]] },
  "500 → 1.100 (karta eşit)": { adim: [...ikiBorc(B), B.degis("20.09", 0, 1100)], ikiz: [...ikiBorc(B), ayri("20.09", "02.09", 600, "20.10")], bekle: [[0, 600, 1150, 1150, 1700], 1700, [1100, [550, 550]]] },
  "ikinci 600 → 850": { adim: [...ikiBorc(B), B.degis("20.09", 1, 850)], ikiz: [...ikiBorc(B), ayri("20.09", "04.09", 250, "15.12")], bekle: [[0, 0, 550, 800, 1350], 1350, [1100, [550, 550]]] },
  "ikinci 600 → 850 → 600": { adim: [...ikiBorc(B), B.degis("20.09", 1, 850), B.degis("22.09", 1, 600)], ikiz: ikiBorc(B), bekle: buyumemis },
  "ikisi de büyür": { adim: [...ikiBorc(B), B.degis("20.09", 0, 750), B.degis("21.09", 1, 700)], ikiz: [...ikiBorc(B), ayri("20.09", "02.09", 250, "20.10"), ayri("21.09", "04.09", 100, "15.12")], bekle: [[0, 250, 800, 900, 1450], 1450, [1100, [550, 550]]] },
  "ödeme, artıştan sonra": { adim: [...ikiBorc(B), B.degis("20.09", 0, 750), tahsilat("24.09", 250)], ikiz: [...ikiBorc(B), ayri("20.09", "02.09", 250, "20.10"), tahsilat("24.09", 250)], bekle: [[0, 0, 550, 550, 1100], 1100, [1100, [550, 550]]] },
  "ödeme, artıştan önce": { adim: [...ikiBorc(B), tahsilat("18.09", 250), B.degis("20.09", 0, 750)], ikiz: [...ikiBorc(B), tahsilat("18.09", 250), ayri("20.09", "02.09", 250, "20.10")], bekle: [[0, 0, 550, 550, 1100], 1100, [1100, [550, 550]]] },
  // 700'lük kart iki borcun 700'ünü bölüştürür: 500 + 200. İkincinin 400'ü kart dışında, kendi vadesiyle.
  "kısmi kart, 500 → 750": { adim: [...ikiBorc(B).slice(0, 2), mevcutKart("05.09", 700, [["05.11", 350], ["05.01", 350]]), B.degis("20.09", 0, 750)], bekle: [[0, 250, 600, 1000, 1350], 1350, [700, [350, 350]]] },
  "kısmi kart, 500 → 750 → 500": { adim: [...ikiBorc(B).slice(0, 2), mevcutKart("05.09", 700, [["05.11", 350], ["05.01", 350]]), B.degis("20.09", 0, 750), B.degis("22.09", 0, 500)], bekle: [[0, 0, 350, 750, 1100], 1100, [700, [350, 350]]] },
  // 1.100'lük kartın yalnız 550'si taksitli; bölünmemiş 550 ikinci borcun vadesiyle durur.
  "yarısı taksitli, 500 → 750": { adim: [...ikiBorc(B).slice(0, 2), mevcutKart("05.09", 1100, [["05.11", 550]]), B.degis("20.09", 0, 750)], bekle: [[0, 250, 800, 1350, 1350], 1350, [1100, [550]]] },
  "yarısı taksitli, 500 → 750 → 500": { adim: [...ikiBorc(B).slice(0, 2), mevcutKart("05.09", 1100, [["05.11", 550]]), B.degis("20.09", 0, 750), B.degis("22.09", 0, 500)], bekle: [[0, 0, 550, 1100, 1100], 1100, [1100, [550]]] },
  // Yalnız 250'si taksitli kart: 300'ün 250'si ilk borcun bölünmemiş kısmını, 50'si taksiti kapatır; ikinci borcun artan kısmı kartın Kalan'ını (800) büyütmez.
  "çeyreği taksitli, ikinci 600 → 850, ödeme": { adim: [...ikiBorc(B).slice(0, 2), mevcutKart("05.09", 1100, [["05.11", 250]]), B.degis("20.09", 1, 850), tahsilat("24.09", 300)], ikiz: [...ikiBorc(B).slice(0, 2), mevcutKart("05.09", 1100, [["05.11", 250]]), ayri("20.09", "04.09", 250, "15.12"), tahsilat("24.09", 300)], bekle: [[0, 0, 200, 1050, 1050], 1050, [1100, [200]], 800] },
  // 100'ü taksitli 500'lük kart; karttan alınan 250 bölünmemiş 400'ün 250'sini kapatır. Sonra büyüyen borcun 250'si o parayı almaz: kartın Kalan'ı 250.
  "beşte biri taksitli tek borçlu kart, karttan 250, 500 → 750": { adim: [...BOLUNMEMIS(B), karttan("18.09", 0, 250), B.degis("20.09", 0, 750)], ikiz: [...BOLUNMEMIS(B), karttan("18.09", 0, 250), ayri("20.09", "02.09", 250, "20.10")], bekle: [[0, 400, 500, 500, 500], 500, [500, [100]], 250] },
  // Sonra açılmış ikinci kart üçüncü borcundur: birincinin artan kısmını o da almaz.
  "iki kart, 500 → 750": { adim: [...ikiBorc(B), ...UCUNCU(B), B.degis("20.09", 0, 750)], ikiz: [...ikiBorc(B), ...UCUNCU(B), ayri("20.09", "02.09", 250, "20.10")], bekle: [[0, 450, 1000, 1000, 1750], 1750, [1100, [550, 550]]] },
  "iki kart, 500 → 750 → 500": { adim: [...ikiBorc(B), ...UCUNCU(B), B.degis("20.09", 0, 750), B.degis("22.09", 0, 500)], ikiz: [...ikiBorc(B), ...UCUNCU(B)], bekle: [[0, 200, 750, 750, 1500], 1500, [1100, [550, 550]]] },
  // Kartla aynı gün yazılan alacak önce borçtan düşer (S97 = A), kartın son taksitlerinde görünür: artış geri alınınca kart yine açıldığı gibi.
  "kartla aynı gün 200 alacak, 500 → 750 → 500": { adim: [...ikiBorc(B), kayit("05.09", "credit", 200), B.degis("20.09", 0, 750), B.degis("22.09", 0, 500)], ikiz: [...ikiBorc(B), kayit("05.09", "credit", 200)], bekle: [[0, 0, 550, 550, 900], 900, [1100, [550, 350]]] },
  "tek borçlu kart, aynı gün 200 alacak, 500 → 750 → 500": { adim: [...TEK(B), kayit("05.09", "credit", 200), B.degis("20.09", 0, 750), B.degis("22.09", 0, 500)], ikiz: [...TEK(B), kayit("05.09", "credit", 200)], bekle: [[0, 0, 250, 250, 300], 300, [500, [250, 50]]] },
  "tek borçlu kart, aynı gün 200 alacak, 500 → 750 → 400": { adim: [...TEK(B), kayit("05.09", "credit", 200), B.degis("20.09", 0, 750), B.degis("22.09", 0, 400)], ikiz: [...TEK(B), kayit("05.09", "credit", 200), B.degis("22.09", 0, 400)], bekle: [[0, 0, 150, 150, 200], 200, [400, [150, 50]]] },
  // Artıştan önceki mal iadesi kartın ilk taksitinden düşmüştür: artış o payı yerinden oynatmaz, kart büyümez (S242 = A). Faturasız iade sıradaki açık borcu kapatır: o borç artan kısımsa (20.10) kartın
  // bıraktığı 100 ikinci borcun vadesiyle durur — ayrı yazılmış borçtaki gibi.
  "stoktan 100 iade, 500 → 750": { adim: [...ikiBorc(B), stokIade("18.09", 100), B.degis("20.09", 0, 750)], ikiz: [...ikiBorc(B), stokIade("18.09", 100), ayri("20.09", "02.09", 250, "20.10")], bekle: [[0, 150, 600, 700, 1250], 1250, [1000, [450, 550]]] },
  "tek borçlu kart, stoktan 100 iade, 500 → 750": { adim: [...TEK(B), stokIade("18.09", 100), B.degis("20.09", 0, 750)], ikiz: [...TEK(B), stokIade("18.09", 100), ayri("20.09", "02.09", 250, "20.10")], bekle: [[0, 250, 400, 400, 650], 650, [400, [150, 250]]] },
  // İlk borcun vadesi kartın ilk taksitinden sonraysa iade kartın bıraktığı borca gider, artan kısma değil.
  "geç vadeli, stoktan 100 iade, 500 → 750": { adim: [...GEC(B), stokIade("18.09", 100), B.degis("20.09", 0, 750)], ikiz: [...GEC(B), stokIade("18.09", 100), ayri("20.09", "02.09", 250, "19.11")], bekle: [[0, 0, 700, 700, 1250], 1250, [1000, [450, 550]]] },
  "stoktan 100 iade, 500 → 750 → 500": { adim: [...ikiBorc(B), stokIade("18.09", 100), B.degis("20.09", 0, 750), B.degis("22.09", 0, 500)], ikiz: [...ikiBorc(B), stokIade("18.09", 100)], bekle: [[0, 0, 450, 450, 1000], 1000, [1000, [450, 550]]] },
  "500 → 750, stoktan 100 iade, 750 → 500": { adim: [...ikiBorc(B), B.degis("20.09", 0, 750), stokIade("21.09", 100), B.degis("22.09", 0, 500)], ikiz: [...ikiBorc(B), stokIade("21.09", 100)], bekle: [[0, 0, 450, 450, 1000], 1000, [1000, [450, 550]]] },
  // Kart artıştan SONRA açıldı: 1.350'yi bölüştürür, azalış karttan düşer (S241 = A).
  "kart artıştan sonra açılır, 750 → 500": { adim: [B.yaz("02.09", 500, "20.10"), B.yaz("03.09", 600, "15.12"), B.degis("04.09", 0, 750), mevcutKart("05.09", 1350, [["05.11", 675], ["05.01", 675]]), B.degis("20.09", 0, 500)], bekle: [[0, 0, 425, 425, 1100], 1100, [1100, [425, 675]]] },
});
const HUCRELER = {
  fatura: {
    ...ORTAK(FATURA),
    "artıştan sonra faturaya bağlı 250 tahsilat": { adim: [...ikiBorc(FATURA), FATURA.degis("20.09", 0, 750), bagli("24.09", 0, 250)], bekle: buyumemis },
    "artıştan sonra Mahsup Et 250": { adim: [...ikiBorc(FATURA), FATURA.degis("20.09", 0, 750), kayit("23.09", "credit", 250), mahsup("24.09", 0, 0, 250)], bekle: buyumemis },
    "aynı Düzenle'de 250 peşin": { adim: [...ikiBorc(FATURA), FATURA.degis("20.09", 0, 750, 250)], bekle: buyumemis },
    "artıştan sonra 300 iade": { adim: [...ikiBorc(FATURA), FATURA.degis("20.09", 0, 750), iade("24.09", 0, 300)], bekle: [[0, 0, 500, 500, 1050], 1050, [1050, [500, 550]]] },
    "artıştan sonra 100 iade": { adim: [...ikiBorc(FATURA), FATURA.degis("20.09", 0, 750), iade("24.09", 0, 100)], bekle: [[0, 150, 700, 700, 1250], 1250, [1100, [550, 550]]] },
    // Kart borçların o günkü açığını (400 + 600) taşır; karttan önceki ödeme silinince bugünkü gibi: kartın dışındaki 100 ikinci faturada.
    "karttan önceki ödeme silinir": { adim: [...ikiBorc(FATURA).slice(0, 2), bagli("04.09", 0, 100), mevcutKart("05.09", 1000, [["05.11", 500], ["05.01", 500]]), sil("20.09", 0)], bekle: [[0, 0, 500, 600, 1100], 1100, [1000, [500, 500]]] },
    "karttan önce silinmiş 300'lük borç geri yüklenir": { adim: [kayit("01.09", "debt", 300, { dueDate: g("20.10") }), ...ikiBorc(FATURA).slice(0, 2), sil("04.09", 0), KART, geriYukle("10.09", 0)], ikiz: [...ikiBorc(FATURA), ayri("10.09", "01.09", 300, "20.10")], bekle: [[0, 300, 850, 850, 1400], 1400, [1100, [550, 550]]] },
    "yanlış cariye yazılmış 300 karttan sonra bu cariye alınır": { adim: [ikiBorc(FATURA)[0], yanlisCariye("03.09", 300, "20.10"), ...ikiBorc(FATURA).slice(1), buCariye("10.09", "03.09", 300)], ikiz: [...ikiBorc(FATURA), ayri("10.09", "03.09", 300, "20.10")], bekle: [[0, 300, 850, 850, 1400], 1400, [1100, [550, 550]]] },
    "karttan önce 100 ödenmiş, 500 → 750": { adim: [...ikiBorc(FATURA).slice(0, 2), bagli("04.09", 0, 100), mevcutKart("05.09", 1000, [["05.11", 500], ["05.01", 500]]), FATURA.degis("20.09", 0, 750)], bekle: [[0, 250, 750, 750, 1250], 1250, [1000, [500, 500]]] },
    "kart cariye verilmiş 300'ü de taşır": { adim: VERILEN(FATURA), bekle: [[0, 0, 400, 400, 800], 800, [800, [400, 400]]] },
    "kart cariye verilmiş 300'ü de taşır, 500 → 750": { adim: [...VERILEN(FATURA), FATURA.degis("20.09", 0, 750)], ikiz: [...VERILEN(FATURA), ayri("20.09", "02.09", 250, "20.10")], bekle: [[0, 250, 650, 650, 1050], 1050, [800, [400, 400]]] },
  },
  "Borç Yaz": ORTAK(BORC),
  "stoktan satış": {
    ...IADEDEN_SONRA(SATIS, 1),
    "satış silinip geri yüklenir": { adim: [...ikiBorc(SATIS), satisSil("10.09", 0), satisGeri("11.09", 0)], ikiz: ikiBorc(SATIS), bekle: buyumemis },
  },
};
const kisa = r => [r.gecikmis / 100, r.bakiye / 100, r.kartlar.map(kart => `${kart.toplam / 100}/${kart.kalan / 100}/${kart.satirlar.map(row => row.split("→")[1]).filter(Number).join(" ")}`)];

describe("2.5.8 — karttaki borçlardan biri büyür: artan kısım kendi vadesiyle, kart açıldığı gibi (S-258-113)", { timeout: 900_000 }, () => {
  for (const devirli of [false, true]) {
    const r = {};
    before(async () => {
      const hucreler = {};
      for (const [tur, H] of Object.entries(HUCRELER)) for (const [ad, h] of Object.entries(H)) {
        hucreler[`${tur}: ${ad}`] = { adim: h.adim };
        if (h.ikiz) hucreler[`${tur}: ${ad} — ikiz`] = { adim: h.ikiz };
      }
      Object.assign(r, await kos({ devirli, hucreler, okumalar: [...GUNLER, MAYIS], raporlu: false }));
    });
    for (const [tur, H] of Object.entries(HUCRELER)) for (const [ad, { ikiz, bekle: [gecikmis, bakiye, [toplam, taksitler], kalan] }] of Object.entries(H)) it(`${tur}: ${ad} — ${devirli ? `${DEVIR_GUNU} günü devredilmiş` : "devredilmemiş"}`, () => {
      const no = `${tur}: ${ad}`;
      assert.deepEqual(GUNLER.map(gun => r[gun][no].gecikmis / 100), gecikmis, "Gecikmiş Borç: 15.10 · 26.10 · 25.11 · 20.12 · 20.02");
      const [kart] = r[SUBAT][no].kartlar;
      assert.deepEqual([r[SUBAT][no].bakiye / 100, kart.toplam / 100, kart.satirlar.map(row => Number(row.split("→")[1]) / 100)], [bakiye, toplam, taksitler], "bakiye, kartın Toplam'ı, taksitlerin kalanı");
      if (kalan) assert.equal(kart.kalan / 100, kalan, "kartın Kalan'ı");
      if (ikiz) for (const gun of [...GUNLER, MAYIS]) assert.deepEqual(kisa(r[gun][no]), kisa(r[gun][`${no} — ikiz`]), `ikizi, ${gun}`);
    });
  }
});

// Önceki sürümle açılmış kartta açılış izi yoktur, borçları güncellemeden sonraki ilk açılışta bulunup yazılır. Dosya 2.5.7'deki hâline iz silinerek getirilir.
// - Kart açıldıktan sonra öbür kartın tahsilatı silinip yenisi girilmişse o anın "Taksit İadesi" borcu bugün yoktur: ölçü onu bulamayınca şirketin verisi hiç açılmıyordu (503).
// - Borçlar bulunurken kurulan sıra bellekte kalıyor, ekranlar o gün boyunca izsiz hesabı gösteriyordu: kart eşit tutarlı faturanın sanılıyor, fatura Açık Faturalar'dan düşüyordu.
describe("2.5.8 — önceki sürümle açılmış Mevcut Borç kartı: güncellemeden sonraki ilk açılış", { timeout: 120_000 }, () => {
  const IZ = "SELECT json_extract(payload_json, '$.coverDebt') AS debt FROM audit_events WHERE type = 'plan.created' AND entity_id = ?";
  /** adim'ın dosyasını izleri silinmiş hâliyle yeniden açar; bak(oku, O.A) ilk okumaları yapar. Kartların borcu ize yazılmış olmalı. */
  const ilkAcilis = (adim, bak) => kos({
    devirli: false, hucreler: { A: { adim } }, okumalar: ["2026-12-20"], raporlu: false,
    sonra: async ({ p, O: { A: o }, side, dosya }) => {
      const dataDir = mkdtempSync(path.join(os.tmpdir(), "onceki-surum-"));
      cpSync(side.server.dataDir, dataDir, { recursive: true, filter: dosyaYolu => !dosyaYolu.endsWith("-shm") }); // -shm Windows'ta kilitlidir; yeniden kurulur
      const db = new DatabaseSync(path.join(dataDir, path.relative(side.server.dataDir, dosya)));
      try {
        db.prepare("UPDATE audit_events SET payload_json = json_remove(payload_json, '$.coverDebt', '$.coverBase') WHERE type = 'plan.created'").run();
        const kart = o.k.at(-1);
        assert.equal(db.prepare(IZ).get(kart).debt, null);
        const server = await startTestServer({ dataDir, now: "2026-12-20T10:00:00+03:00", env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
        try {
          const api = await loginAdmin(server);
          await bak(async url => {
            const r = await api.get(p.w(url));
            assert.equal(r.status, 200, JSON.stringify(r.data).slice(0, 300));
            return r.data.data;
          }, o);
          assert.notEqual(db.prepare(IZ).get(kart).debt, null, "kartın borcu ize yazıldı");
        } finally {
          await server.close();
        }
      } finally {
        db.close();
        rmSync(dataDir, { recursive: true, force: true });
      }
    },
  });
  it("öbür kartın ilk tahsilatı silinip yenisi girilmiş: şirket açılır, sayılar aynı", async () => {
    const ilkTahsilatiSil = elle("21.11", async (p, o) => {
      const d = await p.ok("kart", p.api.get(p.w(`plans/${o.k[0]}`)));
      await p.ok("sil", p.api.del(p.w(`plans/${o.k[0]}/entries/${d.entries.find(row => Number(row.amount) === 500).id}?cashForce=1`)));
    });
    await ilkAcilis([kart("01.11", 2, 500, "05.01"), borcYaz("06.11", 600), karttan("10.11", 0, 500), taksitIadesi("12.11", 0, 300), mevcutKart("15.11", 600, [["05.12", 300], ["05.01", 300]]), karttan("20.11", 0, 400), ilkTahsilatiSil], async oku => {
      const [cari] = (await oku("accounts")).accounts;
      assert.deepEqual([Number(cari.balance), Number(cari.overdue)], [1500, 300], "1.000 + 600 − 400 + 300; 5 Aralık taksiti geçmiş");
    });
  });
  it("kartın tutarı, içinde olmayan bir faturaya eşit: fatura ilk okumada da açık", async () => {
    // Alacak 550 vadesi en eski olan faturanın 550'sini karşılar; 650'lik kart elle yazılan borçları taksitlendirir (S120 = A). Faturaya para gelmedi: 650 açık (S-258-14 = A: alacak ödeme değildir).
    const alacak = elle("13.10", (p, o) => p.kayit(o.C, "credit", 550, g("13.10")));
    await ilkAcilis([borcYaz("06.10", 350, "18.10"), borcYaz("07.10", 450, "10.12"), FATURA.yaz("08.10", 650, "15.10"), alacak, mevcutKart("28.10", 650, [["17.11", 200], ["08.12", 200], ["12.01", 250]])], async (oku, o) => {
      const rapor = await oku(`report-center/acik-faturalar?account=${o.C}`);
      assert.deepEqual(rapor.rows.map(row => row[rapor.headers.indexOf("Kalan")]), ["650,00 TL"], "Açık Faturalar");
      assert.equal(Number((await oku(`invoices/${o.f[0].id}`)).open), 650, "faturanın kalanı");
    });
  });
});
