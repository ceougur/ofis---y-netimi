// 2.5.8 S-258-98 = A: yıl sonu devri 2.5.7 ile yapılan dosyada Tekrarla durmuştu, 2.5.8 onu yeniden çalıştırır. Ofis aynı işi yeni yılda elle kesip Tekrarla'ya yeniden bastıysa her ay iki taslak
// gelirdi; eskisi bir kez, ilk açılışta durdurulur ve söylenir (routes/invoices.mjs retireRenewed). Devri 2.5.8 ile yapılan dosyada tekrar hiç durmaz, kural girmez.
import { foldText } from "./insight/validators.mjs";

/** settings anahtarı: göç 73 { check: true } yazar; karardan sonra durdurulanların listesi { at, rows } (kullanıcı kapatınca silinir) ya da hiç. */
export const REPEAT_NOTICE_KEY = "invoice.repeatNotice";

// Kalem adının dönem dışındaki kısmı: "Aralık 2026 Kira", "KİRA (01/2027)" ve "Kira" aynıdır.
const PERIOD = new Set(["ocak", "subat", "mart", "nisan", "mayis", "haziran", "temmuz", "agustos", "eylul", "ekim", "kasim", "aralik", "ayi", "yili", "donemi"]);
const nameKey = value =>
  foldText(String(value ?? "").replace(/(?<!\d)(\d{1,2}[./-])?\d{1,2}[./-]20\d\d(?!\d)/g, " "))
    .split(" ")
    .filter(word => word && !PERIOD.has(word) && !/^20\d\d$/.test(word))
    .join(" ");
const differs = (a, b) => Boolean(a && b && a !== b);
/** Aynı kalem: ad aynı; ürün ve açıklama iki tarafta da yazılıysa onlar da aynı. Fiyat, adet ve KDV bakılmaz (zam). */
const sameLine = (a, b) => Boolean(nameKey(a.name)) && nameKey(a.name) === nameKey(b.name) && !differs(a.itemId, b.itemId) && !differs(nameKey(a.description), nameKey(b.description));
/** renewal, old'un yenisi mi: eskinin hazırladığı son belgeden kurulmuş ya da aynı carinin aynı tür ve aralıktaki tekrarı, eskinin her kalemi onda var. */
function renews(renewal, old) {
  if (old.lastInvoiceId && old.lastInvoiceId === renewal.templateId) return true;
  if (old.doc.accountId !== renewal.doc.accountId || old.doc.kind !== renewal.doc.kind || old.everyMonths !== renewal.everyMonths) return false;
  const left = [...renewal.doc.lines];
  return old.doc.lines.every(line => {
    const at = left.findIndex(other => sameLine(line, other));
    return at >= 0 && left.splice(at, 1).length > 0;
  });
}
/**
 * Yenisi kurulmuş eski tekrarlar: [{ old, by }]. Öğe: { templateId, lastInvoiceId, everyMonths, active, doc: { accountId, kind, lines } }. Aynı ada uyan eski sayısı yeniden çoksa (iki dairenin
 * yalnız biri yenilenmiş, ikisinin de adı "Kira") hangisi olduğu belli değildir: hiçbiri durmaz.
 */
export function renewedRepeats(olds, renewals) {
  const out = [];
  for (const old of olds) {
    const own = renewals.filter(row => renews(row, old));
    const rivals = olds.filter(row => own.some(item => renews(item, row)));
    if (own.length && own.length >= rivals.length) out.push({ old, by: own.find(row => row.active) || own[0] });
  }
  return out;
}
