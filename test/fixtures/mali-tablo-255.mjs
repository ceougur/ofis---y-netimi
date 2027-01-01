// 2.5.5 tablo-m test yardımcısı (test dosyası DEĞİL): iş emri §5'in "Örnek Ticaret" şirketi — programın API'siyle, elle hesaplanmış sayılarla karşılaştırılmak için.
//   10.11.2025 Deniz Yapı'ya hizmet 4.000 + 800 · 01.01.2026 Kasa açılışı 20.000 · 10.02 mal alışı 100 × 100 + 2.000 · 05.03 Deniz Yapı'ya 60 × 200 + 2.400 · 20.03 bu satıştan 5 adet iade
//   1.000 + 200 · 10.04 kira faturası 2.000 + 400 · 30.04 Kasa'dan maaş 3.000 (Diğer Gider) · 02.05 Kasa → Banka 5.000 · 15.05 kredi faizi 500 (bankadan) · 01.06 demirbaş 6.000 + 1.200 ·
//   10.07 Çınar Ticaret'e hizmet 1.000 + 200 · 01.10 Çınar'ın 1.200'ü şüpheliye + 1.200 karşılık · 01.12 değersiz 1.200 · KDV mahsupları 2025-11, 2026-02, 03, 04, 06, 07.
import { must } from "../banka-210-ortak.mjs";

export const RC = "/api/workspace/report-center";
export const SETTINGS = "/api/workspace/invoices/settings";
export const OFFSETS = ["2025-11", "2026-02", "2026-03", "2026-04", "2026-06", "2026-07"];

/** offsets: yapılacak mahsup ayları; bookType: "" → Defter Türü seçilmeden bırakılır. Dönüş: kimlikler + mahsup fişleri. */
export async function ornekTicaret(api, { offsets = OFFSETS, bookType = "balance" } = {}) {
  const ids = { offsets: {} };
  const post = (label, url, body) => must(label, api.post(`/api/workspace/${url}`, body));
  if (bookType) await must("defter türü", api.put(SETTINGS, { bookType }));
  await must("banka sihirbazı", api.post("/api/workspace/bank/setup/dismiss", {}));
  ids.banka = (await post("banka", "bank/accounts", { bankName: "Ziraat Bankası", name: "Merkez Hesabı", kind: "demand", currency: "TRY", opening: { date: "2026-01-01", balance: "0" } })).id;
  ids.deniz = (await post("Deniz Yapı", "accounts", { name: "Deniz Yapı", type: "customer", registeredOn: "2025-11-01" })).id;
  ids.cinar = (await post("Çınar Ticaret", "accounts", { name: "Çınar Ticaret", type: "customer", registeredOn: "2025-11-01" })).id;
  ids.anit = (await post("Anıt Malzeme", "accounts", { name: "Anıt Malzeme", type: "supplier", registeredOn: "2025-11-01" })).id;
  const item = await post("mal", "stock", { name: "Çelik Dolap", unit: "Adet", kind: "product", code: "CD-1", unitPrice: "200", vatRate: "20" });
  ids.mal = item.id || item.item?.id;
  const invoice = async (label, body) => (await post(label, "invoices", { payment: { rest: "open" }, ...body })).id;
  const service = (accountId, issueDate, unitPrice, name = "Danışmanlık") => invoice(name, { scenario: "service_sale", accountId, issueDate, lines: [{ name, qty: 1, unitPrice, vatRate: 20 }] });
  ids.hizmet25 = await service(ids.deniz, "2025-11-10", 4000);
  await post("Kasa açılışı", "cash/opening", { amount: "20.000", date: "2026-01-01" });
  await invoice("mal alışı", { scenario: "goods_purchase", accountId: ids.anit, issueDate: "2026-02-10", number: "AL-1", lines: [{ itemId: ids.mal, qty: 100, unitPrice: 100, vatRate: 20 }] });
  ids.satis = await invoice("mal satışı", { scenario: "goods_sale", accountId: ids.deniz, issueDate: "2026-03-05", lines: [{ itemId: ids.mal, qty: 60, unitPrice: 200, vatRate: 20 }] });
  const line = (await must("satış", api.get(`/api/workspace/invoices/${ids.satis}`))).lines[0].id;
  await invoice("satıştan iade", { kind: "sale_return", accountId: ids.deniz, originalId: ids.satis, issueDate: "2026-03-20", lines: [{ originLineId: line, qty: 5 }], payment: { cash: [] }, force: true });
  ids.kira = await invoice("kira", { scenario: "expense_purchase", accountId: ids.anit, issueDate: "2026-04-10", number: "KR-1", lines: [{ name: "Dükkân Kirası", qty: 1, unitPrice: 2000, vatRate: 20, expenseCode: "rent" }] });
  await post("maaş", "cash", { kind: "out", amount: "3.000", method: "cash", date: "2026-04-30", description: "Maaş" });
  await post("Kasa → Banka", "cash/transfer", { direction: "to-bank", amount: "5.000", date: "2026-05-02", bankAccountId: ids.banka });
  await post("kredi faizi", "bank/vouchers", { type: "interest_out", accountId: ids.banka, amount: "500", date: "2026-05-15" });
  await invoice("demirbaş", { scenario: "expense_purchase", accountId: ids.anit, issueDate: "2026-06-01", number: "DM-1", lines: [{ name: "Tezgâh", qty: 1, unitPrice: 6000, vatRate: 20, expenseCode: "asset" }] });
  ids.hizmet26 = await service(ids.cinar, "2026-07-10", 1000);
  const doubtful = await post("şüpheliye", `accounts/${ids.cinar}/doubtful`, { amount: "1.200", date: "2026-10-01", reason: "other" });
  ids.supheli = doubtful.id || doubtful.record?.id || doubtful.view?.id;
  await post("karşılık", `accounts/${ids.cinar}/doubtful/${ids.supheli}/provision`, { amount: "1.200", date: "2026-10-01" });
  await post("değersiz", `accounts/${ids.cinar}/doubtful/${ids.supheli}/write-off`, { amount: "1.200", date: "2026-12-01" });
  for (const month of offsets) ids.offsets[month] = await post(`${month} mahsubu`, "tax/vat-offset", { month });
  return ids;
}

/** Kalem adıyla (alt toplam satırları dahil) iki sütunun tutarı: { ad: [Önceki, Cari] } — aynı ad ikinci kez gelirse ilki kalır. */
export function tableOf(data) {
  const out = {};
  for (const row of [...data.rows, ...data.footers]) if (!(row[1] in out)) out[row[1]] = [row[2], row[3]];
  return out;
}
/** Hesap koduyla satır: [Hesap, Kalem, Önceki, Cari]. */
export const rowOf = (data, code) => data.rows.find(row => row[0] === code);

/** 2.5.5 3.6'nın Bilanço'ya EKLEDİĞİ neden ve bilgi kodları (tutar değişmez). Eski okumayla / eski yanıtla birebir karşılaştıran testler yalnız bunları ayırır. */
const ADDED = new Set(["acilis-onay-bekliyor", "siniflandirilmamis-tahsilat", "onceki-yil-kdv", "kdv-mahsubu-guncel-degil", "biten-ay-mahsupsuz"]);
export function withoutAdded(out) {
  const { bilgi, ...rest } = out;
  const kept = (bilgi || []).filter(row => !ADDED.has(row.kod));
  return { ...rest, kesinDegil: out.kesinDegil.filter(row => !ADDED.has(row.kod)), ...(kept.length ? { bilgi: kept } : {}) };
}
/**
 * Eski SÜRÜMÜN (gerçek kod) yanıtıyla karşılaştırma: yukarıdaki kodlar + 2.5.5'in yalnız METİN değişiklikleri ayrılır — dipnot 3'ün cümlesi (3.6/8) ve 600 / 602'nin hesap adı (S-MMI-3 = A).
 * Tutar, satır, sıra, öbür neden ve dipnotlar olduğu gibi kalır. 2.5.8 (S-258-38 = A): nedenlerin sonuna eklenen "nereye gidilir" sözü de ayrılır (test/gorunum-rapor-258 tutar).
 */
const YOL_258 = [
  " Yıl devredilmediyse Yönetim › Sistem › Dönem Kilidi ve Mutabakat › Açılış Eşleştirme'den dağıtın.", " Kesin maliyet yalnız yılın tamamı için, Yıl Sonu Devri'nde yazılır; ara dönemler tahmini kalır.",
  " Eksik alış faturası varsa Faturalar'dan girin; yıl devredildiyse yönetici Yıl Sonu Devri'nden Devri Yenile'yi kullanmalı.",
  " Yönetim › Yıl Sonu Devri'nden devredin.", " Defter Türü Fatura Ayarları › Firma Bilgisi'nden seçilir.",
];
const yolsuz = text => YOL_258.reduce((kalan, yol) => (kalan.endsWith(yol) ? kalan.slice(0, -yol.length) : kalan), text).replace("(Raporlar › Ana Defter › Defter Mutabakatı)", "(Defter Mutabakatı)");
export function eskiSurumle(out) {
  const plain = value => {
    if (Array.isArray(value)) return value.map(plain);
    if (!value || typeof value !== "object") return value;
    const copy = Object.fromEntries(Object.entries(value).map(([key, item]) => [key, plain(item)]));
    if (typeof copy.hesap === "string" && /^60[02](\.|$)/.test(copy.hesap) && "ad" in copy) copy.ad = "";
    if (typeof copy.account === "string" && /^60[02]$/.test(copy.account) && "name" in copy) copy.name = "";
    if (copy.kod === "kasa-banka-gider") copy.metin = "";
    if (typeof copy.aciklama === "string") copy.aciklama = yolsuz(copy.aciklama);
    return copy;
  };
  return plain(out.kesinDegil ? withoutAdded(out) : out);
}

/**
 * 2.5.5 tablo-2 H1 (S-1 = A): 590 / 591'in geçmiş yıl satırları (yil alanı taşıyanlar) eski yerine — dönem kalemine (V.F) — tek satırda geri konur. Yalnız YER değişmiştir; bundan sonra eski
 * okumayla BİREBİR karşılaştırılır (özkaynak toplamı ve hesap başına dağılım toplamı dahil).
 */
export function donemKaleminde(out) {
  const copy = structuredClone(out);
  const items = copy.pasif.gruplar.flatMap(group => group.kalemler);
  const current = items.find(item => item.kod === "V.F");
  for (const item of items.filter(entry => entry.kod === "V.D" || entry.kod === "V.E")) {
    for (const row of item.hesaplar.filter(entry => entry.yil)) {
      item.hesaplar.splice(item.hesaplar.indexOf(row), 1);
      item.tutarMinor -= row.tutarMinor;
      current.tutarMinor += row.tutarMinor;
      let target = current.hesaplar.find(entry => entry.hesap === row.hesap);
      if (!target) {
        target = { hesap: row.hesap, ad: row.hesap === "590" ? "Dönem Net Kârı" : "Dönem Net Zararı (−)", tutarMinor: 0, altlar: [] };
        const next = current.hesaplar.findIndex(entry => entry.hesaplanmis || entry.hesap > row.hesap);
        current.hesaplar.splice(next < 0 ? current.hesaplar.length : next, 0, target);
      }
      target.tutarMinor += row.tutarMinor;
      if (!target.tutarMinor && !target.altlar.length) current.hesaplar.splice(current.hesaplar.indexOf(target), 1);
    }
  }
  for (const account of copy.accounts.filter(entry => entry.hesap === "590" || entry.hesap === "591")) {
    const minor = account.dagilim.reduce((sum, part) => sum + part.minor, 0);
    account.dagilim = minor ? [{ kalem: "V.F", hesap: account.hesap, minor }] : [];
  }
  return copy;
}
