// Rapor Merkezi'nin defter raporları (2.5.5 tablo-b; iş emri docs/devir/2.5.5-DEVAM/tablo-b-girdi.md): Büyük Defter ve Yevmiye Defteri'nin hesap süzgeci / hesap hücresi.
// ctx: { store, today, rangeOf, rangeText, openingDay, money, dayText, canUser, financialStatements } (financialStatements bir işlevdir). Hiçbir şey yazmaz.
import { hesapEslesir } from "../lib/account-ledger.mjs";
import { mainOfSub } from "../lib/cheque-gl.mjs";
import { CHART, PARTY_ACCOUNTS } from "../lib/general-ledger.mjs";
import { subNamesOf } from "../lib/gl-names.mjs";
import { HttpError } from "../lib/http.mjs";
import { vatPeriodMap } from "../lib/invoice-cancel.mjs";

const PLAN_PARTY = "plan:";
const AYLAR = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];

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
  const idler = [...new Set(satirlar.map(satir => satir.party || satir.maddeParty).filter(Boolean))];
  const kartlar = idler.filter(id => id.startsWith(PLAN_PARTY)).map(id => id.slice(PLAN_PARTY.length));
  const cariler = idler.filter(id => !id.startsWith(PLAN_PARTY));
  const adlar = new Map();
  if (cariler.length) for (const row of store.all("SELECT id, name, ref_no AS refNo FROM accounts WHERE id IN (SELECT value FROM json_each(?))", JSON.stringify(cariler))) adlar.set(row.id, row.refNo ? `${row.name} · ${row.refNo}` : row.name);
  if (kartlar.length) for (const row of store.all("SELECT id, name FROM plans WHERE id IN (SELECT value FROM json_each(?))", JSON.stringify(kartlar))) adlar.set(PLAN_PARTY + row.id, row.name);
  return adlar;
}

/**
 * "Kayda Git" kaynakları: madde önekinden hedef türe, ekranın görme yetkisi ve kimliği bulan sorgu (id → hedef). Burada olmayan önek (fiş, KDV mahsubu, şüpheli alacak …) ve
 * bulunamayan / silinmiş kaynak düğmesizdir. Çekin alış / veriş satırı carinin satırıdır ("account:") → evrakı açar (EVRAK); evrakı göremeyen kişide ya da evrak silinmişse cariyi.
 */
const EVRAK = { tur: "cek", yetki: "cheques.view", tablolar: ["account_entries", "cheques"], sql: "SELECT e.id, e.source_id AS hedef FROM account_entries e JOIN cheques c ON c.id = e.source_id AND c.deleted_at IS NULL WHERE e.source = 'cheque' AND e.id" };
const FATURA = { tur: "fatura", yetki: "invoices.view", tablolar: ["invoices"], sql: "SELECT id, id AS hedef FROM invoices WHERE id" };
const KART = { tur: "taksit", yetki: "plans.view", tablolar: ["plans"], sql: "SELECT id, id AS hedef FROM plans WHERE deleted_at IS NULL AND id" };
const TAHSIL = { tur: "cek", yetki: "cheques.view", tablolar: ["cheque_collections", "cheques"], sql: "SELECT t.id, t.cheque_id AS hedef FROM cheque_collections t JOIN cheques c ON c.id = t.cheque_id AND c.deleted_at IS NULL WHERE t.id" };
const STOK = { tur: "stok", yetki: "stock.view", tablolar: ["stock_moves", "stock_items"], sql: "SELECT m.id, m.item_id AS hedef FROM stock_moves m JOIN stock_items i ON i.id = m.item_id AND i.deleted_at IS NULL WHERE m.id" };
const KASA = { tur: "kasa", yetki: "cash.view" };
const KAYNAKLAR = new Map(Object.entries({
  invoice: FATURA,
  "invoice-cancel": FATURA,
  plan: KART,
  "plan-close": KART,
  "plan-entry": { tur: "taksit", yetki: "plans.view", tablolar: ["plan_entries", "plans"], sql: "SELECT e.id, e.plan_id AS hedef FROM plan_entries e JOIN plans p ON p.id = e.plan_id AND p.deleted_at IS NULL WHERE e.id" },
  account: { tur: "cari", yetki: "accounts.view", tablolar: ["account_entries", "accounts"], sql: "SELECT e.id, e.account_id AS hedef FROM account_entries e JOIN accounts a ON a.id = e.account_id AND a.deleted_at IS NULL WHERE e.id" },
  cheque: { tur: "cek", yetki: "cheques.view", tablolar: ["cheque_events", "cheques"], sql: "SELECT e.id, e.cheque_id AS hedef FROM cheque_events e JOIN cheques c ON c.id = e.cheque_id AND c.deleted_at IS NULL WHERE e.id" },
  "cheque-deposit": TAHSIL,
  "cheque-withdraw": TAHSIL,
  stock: STOK,
  "stock-open": STOK,
  bank: { tur: "banka", yetki: "bank.view", tablolar: ["fin_events"], sql: "SELECT id, id AS hedef FROM fin_events WHERE id" },
  "pos-commission": { tur: "banka", yetki: "bank.view", tablolar: ["pos_sales"], sql: "SELECT id, event_id AS hedef FROM pos_sales WHERE id" },
  cash: KASA,
  transfer: KASA,
}));

/** Defter satırları ({ id, tarih }) → hedefler (aynı sırada; yoksa null). Kasa satırının hedefi günüdür (gun). Kaynak tablosu başına TEK toplu sorgu. gorur: yetki → kullanıcıda var mı. */
function kaynakBaglari(store, satirlar, gorur) {
  const kayitlar = satirlar.map(({ id: madde, tarih }) => {
    const at = madde.indexOf(":");
    const kaynak = KAYNAKLAR.get(madde.slice(0, at));
    return kaynak && gorur(kaynak.yetki) ? { kaynak, id: madde.slice(at + 1), gun: tarih } : null;
  });
  const istenen = new Map();
  for (const kayit of kayitlar) if (kayit?.kaynak.sql) istenen.set(kayit.kaynak, (istenen.get(kayit.kaynak) || new Set()).add(kayit.id));
  const cariler = istenen.get(KAYNAKLAR.get("account"));
  if (cariler && gorur(EVRAK.yetki)) istenen.set(EVRAK, cariler);
  const tablolar = new Set(istenen.size ? store.all("SELECT name FROM sqlite_master WHERE type = 'table'").map(row => row.name) : []);
  const hedefler = new Map();
  for (const [kaynak, idler] of istenen) {
    const varsa = kaynak.tablolar.every(tablo => tablolar.has(tablo));
    const rows = varsa ? store.all(`${kaynak.sql} IN (SELECT value FROM json_each(?))`, JSON.stringify([...idler])) : [];
    hedefler.set(kaynak, new Map(rows.map(row => [row.id, row.hedef])));
  }
  return kayitlar.map(kayit => {
    if (!kayit) return null;
    if (!kayit.kaynak.sql) return { tur: kayit.kaynak.tur, gun: kayit.gun };
    const evrak = kayit.kaynak.tur === "cari" ? hedefler.get(EVRAK)?.get(kayit.id) : "";
    if (evrak) return { tur: EVRAK.tur, id: evrak };
    const id = hedefler.get(kayit.kaynak).get(kayit.id);
    return id ? { tur: kayit.kaynak.tur, id } : null;
  });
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
      cariHesaplari: [...PARTY_ACCOUNTS],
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
            ctx.dayText(satir.tarih), satir.islem, satir.aciklama, hesapHucresi(satir, { id: satir.id }, baglam), adlar.get(satir.party || satir.maddeParty) || "",
            satir.borcMinor ? tutar(satir.borcMinor) : "", satir.alacakMinor ? tutar(satir.alacakMinor) : "", tutar(Math.abs(satir.bakiyeMinor)), yon(satir.bakiyeMinor),
          ]);
        }
        return {
          subtitle: [[hesap, hesapAdi].filter(Boolean).join(" "), ctx.rangeText({ from, to }), cari?.name].filter(Boolean).join(" · "),
          headers: ["Tarih", "İşlem", "Açıklama", "Hesap", "Cari", "Borç", "Alacak", "Bakiye", "Yön"],
          types: ["", "", "", "", "", "money", "money", "money", ""],
          rows,
          rowMarks: rows.map((_, index) => (index ? "" : "ara")),
          pdfCellLines: 6, // Yevmiye Defteri'ndeki gibi: dar Hesap sütununda "191 (KDV İndirim Dönemi: Temmuz 2026)" beş satır; dörtte kesilince yılı okunmuyordu
          // Alt satırlar bütün satırlardan (ekran 200, PDF 20.000 satır gösterse de).
          footers: [
            ["Dönem Toplamı", "", "", "", "", tutar(donem.borcMinor), tutar(donem.alacakMinor), "", ""],
            ["Dönem Sonu Bakiyesi", "", "", "", "", "", "", tutar(Math.abs(sonMinor)), yon(sonMinor)],
          ],
          summary: [["Devreden", harfli(devredenMinor)], ["Dönem Borç", tutar(donem.borcMinor)], ["Dönem Alacak", tutar(donem.alacakMinor)], ["Dönem Sonu Bakiyesi", harfli(sonMinor)]],
          // Yalnız ön izleme çağırır: ilk n satırın kaynağı (Devreden satırınınki yok).
          rowLinks: n => (bos ? [] : [null, ...kaynakBaglari(store, satirlar.slice(0, Math.max(0, n - 1)), yetki => ctx.canUser(user, yetki))]),
        };
      },
    },
  ];
}

/** Yevmiye Defteri'nin Hesap süzgeci: hesabı (ana ya da alt) taşıyan maddeler, bütün satırlarıyla ve aynı sırayla. Boş süzgeçte maddeler aynen. */
export function yevmiyeSuz(entries, hesap) {
  if (!hesap) return entries;
  const hesapta = hesapEslesir(gecerliHesap(hesap));
  return entries.filter(entry => entry.lines.some(hesapta));
}

/** Hesap hücresinin bağlamı (alt hesap adları vb.); rapor başına bir kez kurulur. banka: kullanıcının Banka Raporları yetkisi (yoksa banka / POS adı yazılmaz — 2.4.3 C14). */
export function hesapBaglami(store, { banka = true } = {}) {
  return { kdvDonemi: vatPeriodMap(store) };
}

/**
 * Yevmiye Defteri ve Büyük Defter satırının Hesap hücresi. 2.5.5: "KDV İndirim Dönemi" maddenin ayından farklı alışın (ve iptalinin) 191 satırı dönemini yazar — madde belge gününde kalır, tutarı o
 * ayın KDV mahsubuna girer. Yalnız yazı: hesap süzgeci hesap koduna bakar.
 */
export function hesapHucresi(line, entry, baglam) {
  const hesap = line.sub || line.account;
  const donem = line.account === "191" ? baglam.kdvDonemi?.get(entry.id) : "";
  return donem ? `${hesap} (KDV İndirim Dönemi: ${AYLAR[Number(donem.slice(5, 7)) - 1]} ${donem.slice(0, 4)})` : hesap;
}
