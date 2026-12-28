// 2.5.7 P4 — GİDER ÖDEMESİ VE İADE: "iade alacağınız var" uyarısının dağıtımı (1.5, D6), stok kartından Tedarikçiye İade'nin uyarısı (A11), Düzelt'in "sonradan aldığınız para" bilgisi (A12; cümlesi
// gider-formu-255'te). Sayılar elle.
//
// NASIL BOZULUR: iki avans, tek iade · iadenin bir kısmı geri alınmıştır · avansların biri çekledir · iade stok kartındandır ve kendi satırında açık durur · stok iadesi silinir.
// DERS 59 — ayırt ettiği yanlış kod: alacağın tamamını her satıra yazan (uyarı toplamı 720, 840, 600) · uyarıyı yalnız iade gününe kadarki ödemeye veren (toplamı 700; "sonradan" hiç uyarı yok) ·
//   stok iadesini okumayan (uyarı yok) · stok iadesinin kendi satırında açık duran kısmını da sayan (ilgisiz 500'de 360).
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { ACC, bootGO, must } from "./gider-odemesi-255-ortak.mjs";

const esit = assert.deepEqual;
const isaret = { expense: true, expenseCode: "salary" };
const KAYIT = { tahsilat: "in", odeme: "out" };

const gun = n => `2026-10-${String(n).padStart(2, "0")}`;
const bos = { cash: [], cheques: [], endorse: [], rest: "open" };
let belgeNo = 0;
/** Tedarikçinin tek işlemi: [gün, tür, tutar, iadede belgenin sırası]. Belgeler KDV'siz, 1 TL'lik birimle. */
async function isle(go, mal, cari, [n, tur, tutar, belge]) {
  const { C, belgeler } = cari;
  if (tur === "alis") {
    belgeNo += 1;
    return belgeler.push(await must("alış", go.api.post("/api/workspace/invoices", { kind: "purchase", accountId: C, number: `D${belgeNo}`, issueDate: gun(n), lines: [{ name: "Mal", qty: tutar, unitPrice: 1, discountRate: 0, vatRate: 0, expenseCode: "other" }], payment: bos, force: true })));
  }
  if (tur === "iade") {
    const { lines } = await must("fatura", go.api.get(`/api/workspace/invoices/${belgeler[belge].id}`));
    return must("iade", go.api.post("/api/workspace/invoices", { kind: "purchase_return", originalId: belgeler[belge].id, issueDate: gun(n), lines: [{ originLineId: lines[0].id, qty: tutar }], payment: bos, force: true }));
  }
  if (tur === "stokIade" || tur === "stokSatis") return must(tur, go.api.post(`/api/workspace/stock/${mal}/moves`, { kind: "out", ...(tur === "stokIade" ? { reason: "preturn" } : {}), qty: String(tutar), unitPrice: "1", pay: "account", accountId: C, date: gun(n) }));
  if (tur === "cek") return go.cek(C, tutar, gun(n));
  return go.yaz(C, { kind: KAYIT[tur], amount: tutar, date: gun(n) });
}
// ad: [işlemler, iade alacağı (geri alınmamış, ödemelerin içinde kalan), beklenen satırlar [kalan, uyarı]]. KURAL: uyarıların toplamı = iade alacağı ile yazılabilir avansın KÜÇÜĞÜ.
const UYARILAR = {
  "tek iade, ilgisiz ikinci avans": [[[1, "alis", 1200], [5, "odeme", 1200], [10, "iade", 360, 0], [20, "odeme", 500]], 360, [[360, 360], [500, null]]],
  "tek iade iki satırda (D6)": [[[1, "alis", 1000], [3, "odeme", 900], [4, "odeme", 900], [10, "iade", 300, 0]], 300, [[200, 200], [900, 100]]],
  "iki fatura, iki iade, iki ödeme": [[[1, "alis", 1200], [2, "alis", 600], [5, "odeme", 1800], [10, "iade", 360, 0], [11, "iade", 60, 1], [20, "odeme", 500]], 420, [[420, 420], [500, null]]],
  "iadenin 100'ü geri alındı": [[[1, "alis", 1200], [5, "odeme", 1200], [10, "iade", 360, 0], [12, "tahsilat", 100], [20, "odeme", 500]], 260, [[260, 260], [500, null]]],
  "tam iade, sonra bir ödeme daha": [[[1, "alis", 1200], [5, "odeme", 700], [10, "iade", 1200, 0], [12, "odeme", 500]], 1200, [[700, 700], [500, 500]]],
  "iadeden sonra eski borcun tamamı ödendi": [[[1, "alis", 1200], [10, "iade", 360, 0], [14, "odeme", 840], [20, "odeme", 360]], 360, [[360, 360]]],
  "avansın biri çekle (yazılamaz)": [[[1, "odeme", 500], [2, "alis", 1700], [5, "cek", 1200], [10, "iade", 360, 0], [20, "odeme", 400]], 360, [[360, null, "cheque"], [400, 360]]],
  "stok kartından iade, sonra eski borcun tamamı ödendi (A11)": [[[1, "alis", 1200], [5, "stokIade", 360], [10, "odeme", 1200], [20, "odeme", 500]], 360, [[360, 360], [500, null]]],
  "stok iadesi kendi satırında açık, avans ilgisiz": [[[1, "alis", 1200], [3, "odeme", 1200], [5, "stokIade", 360], [10, "odeme", 500]], 0, [[500, null]]],
  "stok iadesinin bir kısmı yeni alışı kapattı": [[[1, "alis", 1200], [3, "odeme", 1200], [5, "stokIade", 360], [7, "alis", 200], [10, "odeme", 200]], 200, [[200, 200]]],
  "stoktan nedensiz çıkış satıştır, iade değil": [[[1, "alis", 1200], [5, "stokSatis", 360], [10, "odeme", 1200], [20, "odeme", 500]], 0, [[500, null]]],
  "stok iadesinin parası geri alındı": [[[1, "alis", 1200], [5, "stokIade", 360], [10, "odeme", 1200], [12, "tahsilat", 360], [15, "odeme", 500]], 0, [[500, null]]],
  // Alacak gün sırasıyla yürür: ilk iadeden sonra alınan fazla para, sonraki iadenin alacağını silmez.
  "stok iadesi yeni alışla kapandı, alınıp geri verilen para, sonra faturalı iade": [[[1, "stokIade", 100], [2, "alis", 100], [3, "tahsilat", 5000], [4, "odeme", 5000], [5, "alis", 1200], [6, "odeme", 1200], [10, "iade", 400, 1], [20, "odeme", 500]], 400, [[400, 400], [500, null]]],
  "iki faturalı iadenin arasında alınıp geri verilen para": [[[1, "alis", 100], [2, "iade", 100, 0], [3, "tahsilat", 5000], [4, "odeme", 5000], [5, "alis", 1200], [6, "odeme", 1200], [10, "iade", 400, 1], [20, "odeme", 500]], 400, [[400, 400], [500, null]]],
  "iadenin parası aynı gün geri alındı": [[[1, "alis", 1200], [5, "odeme", 1200], [10, "iade", 360, 0], [10, "tahsilat", 360], [20, "odeme", 500]], 0, [[500, null]]],
  "faturalı ve stoktan iade birlikte": [[[1, "alis", 1200], [4, "iade", 100, 0], [5, "stokIade", 360], [10, "odeme", 1200], [20, "odeme", 500]], 460, [[460, 460], [500, null]]],
};

describe("2.5.7 Karşılığını Yaz — iade alacağı uyarısı satırlara bir kez dağılır (1.5, D6, A11)", () => {
  let go;
  let mal;
  const cariler = {};
  const oku = (liste, C) => liste.items.filter(row => row.accountId === C).map(row => [row.amount, row.returnDue ?? null, ...(row.code ? [row.code] : [])]);
  before(async () => {
    go = await bootGO();
    mal = (await must("ürün", go.api.post("/api/workspace/stock", { kind: "goods", code: "URN-257", name: "Mal", unit: "Adet", salePrice: "2", unitPrice: "1", openingQty: "10000" }))).id;
    const sirali = [];
    for (const [ad, [islemler]] of Object.entries(UYARILAR)) {
      cariler[ad] = await go.cari(ad, "supplier");
      const cari = { C: cariler[ad], belgeler: [] };
      sirali.push(...islemler.map(islem => [cari, islem]));
    }
    // İade belgeleri tarih sırasıyla kesilir: bütün carilerin işlemleri birlikte, gün gün.
    for (const [cari, islem] of sirali.sort((x, y) => x[1][0] - y[1][0])) await isle(go, mal, cari, islem);
  });
  after(() => go?.server.close());

  it("uyarıların toplamı = iade alacağı ile yazılabilir avansın küçüğü; tek ödeme penceresi toplu pencereyle aynı", async () => {
    const liste = await go.adaylar();
    esit(Object.fromEntries(Object.entries(cariler).map(([ad, C]) => [ad, oku(liste, C)])), Object.fromEntries(Object.entries(UYARILAR).map(([ad, [, , satirlar]]) => [ad, satirlar])));
    for (const [ad, [, alacak]] of Object.entries(UYARILAR)) {
      const satirlar = liste.items.filter(row => row.accountId === cariler[ad] && !row.code);
      esit(satirlar.reduce((sum, row) => sum + (row.returnDue || 0), 0), Math.min(alacak, satirlar.reduce((sum, row) => sum + row.amount, 0)), ad);
    }
    for (const satir of liste.items) esit((await go.adaylar(`?entryId=${satir.entryId}`)).items, [satir], satir.accountName);
    await go.mutabakat("uyarı");
  });

  it("uyarısız satırlar (Tümünü Seç) yazılınca iade alacağı gider olmaz: 500'ün tamamı gider, 360 alacak kalır ve uyarısı sürer", async () => {
    for (const ad of ["tek iade, ilgisiz ikinci avans", "stok kartından iade, sonra eski borcun tamamı ödendi (A11)"]) {
      const g770 = await go.mizan("770");
      const secilen = (await go.adaylar()).items.filter(row => row.accountId === cariler[ad] && !row.code && !row.returnDue);
      const { total } = await must("yaz", go.karsiliginiYaz(secilen.map(row => ({ entryId: row.entryId, amount: row.amount, expenseCode: "rent" }))));
      esit([total, (await go.mizan("770")) - g770, await go.bakiye(cariler[ad]), oku(await go.adaylar(), cariler[ad])], [500, 500, 360, [[360, 360]]], ad);
    }
    await go.mutabakat("yazınca");
  });

  it("silinen stok iadesi uyarı bırakmaz", async () => {
    const C = await go.cari("Silinen Stok İadesi", "supplier");
    for (const islem of [[21, "alis", 1000], [22, "stokIade", 300], [23, "odeme", 1100]]) await isle(go, mal, { C, belgeler: [] }, islem);
    esit(oku(await go.adaylar(), C), [[400, 300]]);
    const { id } = go.store.get("SELECT m.id FROM stock_moves m WHERE m.account_id = ? AND m.reason = 'preturn'", C);
    await must("hareketi sil", go.api.del(`/api/workspace/stock/${mal}/moves/${id}?cashForce=1`));
    esit(oku(await go.adaylar(), C), [[100, null]]);
  });
});

describe("2.5.7 Düzelt — ödemenin sonradan alınan parayla dönmüş kısmı ayrı söylenir (A12)", () => {
  it("avans tamamen dönmüş, borçla birlikte dönmüş, bir kısmı dönmüş, sonraki alışa gitmiş; yazılan gider ön okumayla aynı", async () => {
    const go = await bootGO();
    try {
      for (const [ad, once, sonra, cumle] of [
        ["tamamı", 0, { kind: "in", amount: 20000 }, { expense: 0, received: 0, returned: 20000 }],
        ["borç 5.000 ve para", 5000, { kind: "in", amount: 15000 }, { expense: 0, received: 0, returned: 15000 }],
        ["bir kısmı", 0, { kind: "in", amount: 5000 }, { expense: 15000, received: 0, returned: 5000 }],
        ["ödemeden önce de 5.000 alınmış", -5000, { kind: "in", amount: 15000 }, { expense: 5000, received: 5000, returned: 15000 }],
        ["sonraki Alacak Yaz", 0, { kind: "credit", amount: 20000 }, { expense: 0, received: 0 }],
      ]) {
        const id = await go.cari(`A12 ${ad}`);
        if (once) await go.yaz(id, { kind: once > 0 ? "credit" : "in", amount: Math.abs(once), date: "2026-10-01" });
        const { entryId } = await go.odeme(id, 20000, "2026-10-16");
        await go.yaz(id, { ...sonra, date: "2026-10-20" });
        esit(await must("ön okuma", go.api.get(`${ACC}/${id}/open-payable?date=2026-10-16&payment=${entryId}&amount=20000`)), { date: "2026-10-16", ...cumle }, ad);
        esit((await go.duzelt(id, entryId, isaret)).expenseWritten, { amount: cumle.expense, open: 20000 - cumle.expense }, ad);
      }
      await go.mutabakat("A12");
    } finally {
      await go.server.close();
    }
  });
});
