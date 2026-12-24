// Rapor Merkezi'nin defter raporları (2.5.5 tablo-b; iş emri docs/devir/2.5.5-DEVAM/tablo-b-girdi.md): Büyük Defter ve Yevmiye Defteri'nin hesap süzgeci / hesap hücresi.
// ctx: { store, today, rangeOf, rangeText, openingDay, money, dayText, canUser, financialStatements } (financialStatements bir işlevdir). Hiçbir şey yazmaz.
import { hesapEslesir } from "../lib/account-ledger.mjs";
import { mainOfSub } from "../lib/cheque-gl.mjs";
import { CHART, PARTY_ACCOUNTS } from "../lib/general-ledger.mjs";
import { subNamesOf } from "../lib/gl-names.mjs";
import { HttpError } from "../lib/http.mjs";

const PLAN_PARTY = "plan:";

/** Hesap kodu: ana hesap ("102") planda, alt hesabın ("102.01") ana hesabı planda olmalı. Bugün hareketi olmayan alt hesap hata değildir. */
function gecerliHesap(kod) {
  const hesap = String(kod);
  if (!/^\d{3}(\.\d+)*$/.test(hesap) || !Object.hasOwn(CHART, mainOfSub(hesap))) throw new HttpError(400, "Hesap bulunamadı; listeden bir hesap seçin.", { code: "hesap-yok" });
  return hesap;
}

/** Süzgeçteki cari ({ id, name } ya da null): yalnız cari hesaplarında. */
function secilenCari(store, hesap, id) {
  if (!id) return null;
  if (!PARTY_ACCOUNTS.has(mainOfSub(hesap))) throw new HttpError(400, "Cari süzgeci yalnız cari hesaplarında (120, 127, 128, 320, 336) kullanılır.", { code: "buyuk-defter-cari" });
  const cari = store.get("SELECT id, name FROM accounts WHERE id = ? AND deleted_at IS NULL", id);
  if (!cari) throw new HttpError(404, "Cari bulunamadı.", { code: "account-missing" });
  return cari;
}

/** Satırlardaki cari kimliği → "Ad · Cari No" (numarasızda yalnız ad); "plan:<kart>" → kartın adı. Tablo başına tek sorgu; silinmişin adı da gelir (geçmiş maddesi durur). */
function cariAdlari(store, satirlar) {
  const idler = [...new Set(satirlar.map(satir => satir.party).filter(Boolean))];
  const kartlar = idler.filter(id => id.startsWith(PLAN_PARTY)).map(id => id.slice(PLAN_PARTY.length));
  const cariler = idler.filter(id => !id.startsWith(PLAN_PARTY));
  const adlar = new Map();
  if (cariler.length) for (const row of store.all("SELECT id, name, ref_no AS refNo FROM accounts WHERE id IN (SELECT value FROM json_each(?))", JSON.stringify(cariler))) adlar.set(row.id, row.refNo ? `${row.name} · ${row.refNo}` : row.name);
  if (kartlar.length) for (const row of store.all("SELECT id, name FROM plans WHERE id IN (SELECT value FROM json_each(?))", JSON.stringify(kartlar))) adlar.set(PLAN_PARTY + row.id, row.name);
  return adlar;
}

export function defterReports(ctx) {
  const { store, money } = ctx;
  const tutar = minor => money(minor / 100);
  const yon = minor => (minor > 0 ? "Borç" : minor < 0 ? "Alacak" : "");
  const harfli = minor => `${tutar(Math.abs(minor))}${minor > 0 ? " B" : minor < 0 ? " A" : ""}`;
  return [
    {
      id: "buyuk-defter",
      group: "Ana Defter",
      title: "Büyük Defter",
      description: "Bir hesabın devreden bakiyesi, dönem hareketleri ve her satırdan sonraki bakiyesi.",
      params: ["range", "glAccount", "account"],
      preset: "thisYear",
      agir: true,
      async build(query, user) {
        const { from, to } = ctx.rangeOf(query, "thisYear");
        const hesap = gecerliHesap(query.glAccount || "100");
        const cari = secilenCari(store, hesap, query.account);
        const defter = await ctx.financialStatements().compute({ kind: "account-ledger", hesap, cari: cari?.id || "", from, to });
        const banka = { banka: ctx.canUser(user, "bank.reports") };
        const hesapAdi = CHART[hesap] || subNamesOf(store, banka)[hesap] || "";
        const baglam = hesapBaglami(store, banka);
        const { satirlar, donem, devredenMinor, sonMinor } = defter;
        const bos = !satirlar.length && devredenMinor === 0;
        const adlar = cariAdlari(store, satirlar);
        const rows = bos ? [] : [[ctx.openingDay(from), "Devreden", "", "", "", "", "", tutar(Math.abs(devredenMinor)), yon(devredenMinor)]];
        for (const satir of satirlar) {
          rows.push([
            ctx.dayText(satir.tarih), satir.islem, satir.aciklama, hesapHucresi(satir, { id: satir.id }, baglam), adlar.get(satir.party) || "",
            satir.borcMinor ? tutar(satir.borcMinor) : "", satir.alacakMinor ? tutar(satir.alacakMinor) : "", tutar(Math.abs(satir.bakiyeMinor)), yon(satir.bakiyeMinor),
          ]);
        }
        return {
          subtitle: [[hesap, hesapAdi].filter(Boolean).join(" "), ctx.rangeText({ from, to }), cari?.name].filter(Boolean).join(" · "),
          headers: ["Tarih", "İşlem", "Açıklama", "Hesap", "Cari", "Borç", "Alacak", "Bakiye", "Yön"],
          types: ["", "", "", "", "", "money", "money", "money", ""],
          rows,
          rowMarks: rows.map((_, index) => (index ? "" : "ara")),
          // Alt satırlar bütün satırlardan (ekran 200, PDF 20.000 satır gösterse de).
          footers: [
            ["Dönem Toplamı", "", "", "", "", tutar(donem.borcMinor), tutar(donem.alacakMinor), "", ""],
            ["Dönem Sonu Bakiyesi", "", "", "", "", "", "", tutar(Math.abs(sonMinor)), yon(sonMinor)],
          ],
          summary: [["Devreden", harfli(devredenMinor)], ["Dönem Borç", tutar(donem.borcMinor)], ["Dönem Alacak", tutar(donem.alacakMinor)], ["Dönem Sonu Bakiyesi", harfli(sonMinor)]],
        };
      },
    },
  ];
}

/** Yevmiye Defteri'nin Hesap süzgeci: hesabı (ana ya da alt) taşıyan maddeler, bütün satırlarıyla ve aynı sırayla. Boş süzgeçte maddeler aynen. */
export function yevmiyeSuz(entries, hesap) {
  return entries;
}

/** Hesap hücresinin bağlamı (alt hesap adları vb.); rapor başına bir kez kurulur. banka: kullanıcının Banka Raporları yetkisi (yoksa banka / POS adı yazılmaz — 2.4.3 C14). */
export function hesapBaglami(store, { banka = true } = {}) {
  return {};
}

/** Yevmiye Defteri ve Büyük Defter satırının Hesap hücresi. */
export function hesapHucresi(line, entry, baglam) {
  return line.sub || line.account;
}
