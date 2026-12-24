// 2.5.5 fatura-2 testlerinin ortak yardımcısı: fatura-255-ortak dosyasına Değersiz Alacak adımları. Kendiliğinden yanıtlanan soru yok.
import assert from "node:assert/strict";
import { hucre } from "./fatura-255-ortak.mjs";

/** KDV Özeti'ndeki satırın adı (iş emri §3.6). */
export const KDV_SATIRI = "Değersiz Alacak KDV İndirimi (KDVK 29/4)";

export function degersiz(D) {
  const kayit = (C, did, ek = "") => `accounts/${C}/doubtful/${did}${ek}`;
  return Object.assign(D, {
    supheliAl: async (C, amount, date) => (await D.supheli(C, amount, date)).record.id,
    karsilik: (C, did, amount, date) => D.yaz("karşılık", kayit(C, did, "/provision"), { amount: String(amount), date }),
    degersiz: (C, did, amount, date, ek = {}) => D.yaz(`değersiz ${amount}`, kayit(C, did, "/write-off"), { amount: String(amount), date, ...ek }),
    /** Değersiz formunun okuması. */
    form: (C, did, date, amount = "") => D.oku(`${kayit(C, did, "/write-off")}?date=${date}${amount === "" ? "" : `&amount=${encodeURIComponent(amount)}`}`),
    satir: did => D.satirlar("SELECT id FROM account_entries WHERE source = 'doubtful' AND source_id = ? ORDER BY rowid", did).at(-1).id,
    sil2: (C, did, entryId) => D.yaz("değersiz satırı sil", kayit(C, did, `/write-offs/${entryId}`), undefined, "del"),
    geriYukle: async () => {
      const { items } = await D.ok("Silinenler", D.api.get(D.w("").replace("/workspace/", "/admin/trash")));
      D.tik();
      return D.ok("geri yükle", D.api.post(D.w("").replace("/workspace/", "/admin/trash/restore"), { id: items.find(item => item.kind === "doubtful-writeoff").id }));
    },
    /** Satırların saklı alanları, yazım sırasıyla: [[tutar kuruş, pay, döküm] …]. */
    pay: did => D.satirlar("SELECT CAST(ROUND(amount * 100) AS INTEGER) AS tutar, vat_minor AS pay, vat_detail AS detay FROM account_entries WHERE source = 'doubtful' AND source_id = ? ORDER BY rowid", did).map(row => [row.tutar, row.pay, row.detay]),
    paylar: did => D.pay(did).map(row => row[1]),
    /** O günün (tek) Değersiz Alacak maddesi, defterdeki satır sırasıyla: ["659 B 2400" …]. */
    madde: async gun => {
      const { rows } = await D.rapor("yevmiye", `from=${gun}&to=${gun}`);
      return rows.filter(row => row[1] === "Değersiz Alacak").map(row => `${String(row[3]).split(" ")[0]} ${row[4] ? `B ${hucre(row[4]) / 100}` : `A ${hucre(row[5]) / 100}`}`);
    },
    /** İşaretli istek 400 döner, hiçbir satır yazılmaz. */
    reddedilir: async (C, did, amount, date, cumle) => {
      const say = () => D.satirlar("SELECT COUNT(*) AS n FROM account_entries")[0].n;
      const once = say();
      const ret = await D.dene(kayit(C, did, "/write-off"), { amount: String(amount), date, vatShare: true });
      assert.deepEqual([ret.status, ret.code], [400, "doubtful-vat-share"], ret.error);
      assert.match(ret.error, cumle);
      assert.equal(say(), once, "satır yazılmadı");
    },
    /** Borç Yaz 2.000 (vadesi önce) + fatura 5.000 + 1.000; 8.000 şüpheli. */
    karisik: async (ad = "Karışık") => {
      D.gun("2026-08-03");
      const C = await D.cari(ad);
      await D.kayit(C, "debt", 2000, "2026-08-03");
      D.gun("2026-08-05");
      await D.fatura(C, "2026-08-05", { net: 5000, kdv: 20 });
      D.gun("2026-09-01");
      return { C, did: await D.supheliAl(C, 8000, "2026-09-01") };
    },
    taksitliFatura: (C, gun, firstDue) => D.fatura(C, gun, { net: 5000, kdv: 20, payment: { rest: "installments", installments: { count: 3, firstDue, everyMonths: 1 } } }),
    defterTuru: async bookType => D.yaz("Defter Türü", "invoices/settings", { bookType }, "put"),
  });
}
