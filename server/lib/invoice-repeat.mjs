// 2.5.8 S-258-98 = A: yıl sonu devri 2.5.7 ile yapılan dosyada Tekrarla durmuştu, 2.5.8 onu yeniden çalıştırır. Ofis aynı işi yeni yılda elle kesip Tekrarla'ya yeniden bastıysa her ay iki taslak
// gelirdi; eskisi bir kez, ilk açılışta durdurulur ve söylenir (routes/invoices.mjs retireRenewed). Devri 2.5.8 ile yapılan dosyada tekrar hiç durmaz, kural girmez.
import { foldText } from "./insight/validators.mjs";

/** settings anahtarı: göç 73 { check: true } yazar; karardan sonra durdurulanların listesi { at, rows } (kullanıcı kapatınca silinir) ya da hiç. */
export const REPEAT_NOTICE_KEY = "invoice.repeatNotice";

// Kalem adının dönem dışındaki kısmı: "Aralık 2026 Kira", "KİRA (01/2027)", "2026/12 Kira", "12. Ay Kira" ve "Kira" aynıdır.
const MONTHS = new Set(["ocak", "subat", "mart", "nisan", "mayis", "haziran", "temmuz", "agustos", "eylul", "ekim", "kasim", "aralik"]);
const PERIOD = new Set([...MONTHS, "ay", "ayi", "yil", "yili", "donem", "donemi"]);
const DATES = /(?<!\d)(?:(?:\d{1,2}[./-])?\d{1,2}[./-]20\d\d|20\d\d\s*[./-]\s*\d{1,2}(?:[./-]\d{1,2})?)(?!\d)|(?<!\d)\d{1,2}\s*\.\s*(?:ay[ıIiİ]?|dönem[iİıI]?|çeyrek|çeyreğ[iİıI])(?!\p{L})/giu;
// "12/26": yalnız belgenin kendi ayına yakınsa dönemdir ("Ada 3/27" kalır).
const SHORT_DATE = /(?<![\d./-])(\d{1,2})[/-](\d\d)(?![\d./-])/g;
const isNear = (month, year, day) => month >= 1 && month <= 12 && Math.abs((2000 + year - Number(String(day).slice(0, 4))) * 12 + month - Number(String(day).slice(5, 7))) <= 2;
const nameKey = (value, day = "") =>
  foldText(String(value ?? "").replace(DATES, " ").replace(SHORT_DATE, (text, month, year) => (isNear(Number(month), Number(year), day) ? " " : text)))
    .split(" ")
    .filter((word, index, words) => word && !PERIOD.has(word) && !/^20\d\d$/.test(word) && !(/^\d\d$/.test(word) && MONTHS.has(words[index - 1]) && `20${word}`.slice(0, 4) === String(day).slice(0, 4)))
    .join(" ");
const differs = (a, b) => Boolean(a && b && a !== b);
/** Aynı kalem: ad aynı; ürün ve açıklama iki tarafta da yazılıysa onlar da aynı. Fiyat, adet ve KDV bakılmaz (zam). Adı yalnız dönem olan ("Aralık 2026") iki kalem de aynıdır. */
const sameLine = (a, b, docA, docB) => nameKey(a.name, docA.issueDate) === nameKey(b.name, docB.issueDate) && !differs(a.itemId, b.itemId) && !differs(nameKey(a.description, docA.issueDate), nameKey(b.description, docB.issueDate));
const sameTerms = (a, b) => a.doc.accountId === b.doc.accountId && a.doc.kind === b.doc.kind && a.everyMonths === b.everyMonths;
/** later, old'un her kalemini taşır (aynı cari, tür ve aralık). */
function covers(later, old) {
  if (!sameTerms(later, old)) return false;
  const left = [...later.doc.lines];
  return old.doc.lines.every(line => {
    const at = left.findIndex(other => sameLine(line, other, old.doc, later.doc));
    return at >= 0 && left.splice(at, 1).length > 0;
  });
}
const direct = (later, old) => Boolean(old.lastInvoiceId) && old.lastInvoiceId === later.templateId; // eskinin hazırladığı son belgeden kurulmuş
const exact = (later, old) => later.doc.lines.length === old.doc.lines.length && covers(later, old);
/** Art arda kayıtları tek işte toplar: durdurulup (ya da faturası iptal edilip) yeniden kurulan tekrar yeni bir iş değildir. rows kayıt sırasıyla. Dönüş: [[kayıt, …], …]. */
function jobsOf(rows) {
  const jobs = [];
  for (const row of rows) {
    const last = job => job[job.length - 1];
    const job = jobs.findLast(list => (last(list).active ? last(list).doc.status === "cancelled" : last(list).updatedAt <= row.createdAt) && (row.templateId === last(list).templateId || direct(row, last(list)) || covers(row, last(list))));
    if (job) job.push(row);
    else jobs.push([row]);
  }
  return jobs;
}
/**
 * Yenisi kurulmuş eski tekrarlar: [{ old, by, running }]. rows (kayıt sırasıyla): { id, templateId, lastInvoiceId, everyMonths, active, createdAt, updatedAt, since, doc: { accountId, kind, status,
 * issueDate, lines } }; since: faturasını arşive ayıran devrin anı (faturası bu dosyadaysa ""). Eski ile yenisi bire bir eşleşir: önce eskinin son belgesinden kurulan, sonra kalemleri aynı
 * olan, sonra eskinin bütün kalemlerini taşıyan. Aynı ada uyan eski sayısı yeniden çoksa (iki dairenin yalnız biri yenilenmiş, ikisinin de adı "Kira") hangisi olduğu belli değildir: hiçbiri durmaz.
 */
export function renewedRepeats(rows) {
  const jobs = jobsOf(rows.filter(row => row.since && row.active)).map(list => ({ list, old: list[list.length - 1] }));
  const first = jobs.reduce((min, { old }) => (!min || old.since < min ? old.since : min), "");
  const later = jobsOf(rows.filter(row => row.createdAt > first)).map(list => ({ list, by: list.find(row => row.active) || list[list.length - 1] }));
  const found = new Map(); // eski iş → yenisi
  const taken = new Set();
  const pair = (job, item) => {
    found.set(job, item);
    taken.add(item);
  };
  for (const job of jobs) {
    const item = later.find(row => !taken.has(row) && row.by.createdAt > job.old.since && row.list.some(rep => direct(rep, job.old)));
    if (item) pair(job, item);
  }
  const groups = new Map();
  const keyOf = row => `${row.doc.accountId}|${row.doc.kind}|${row.everyMonths}`;
  for (const job of jobs) groups.set(keyOf(job.old), [...(groups.get(keyOf(job.old)) || []), job]);
  for (const [key, group] of groups) {
    const items = later.filter(item => keyOf(item.by) === key);
    for (const same of [exact, covers]) {
      for (;;) {
        const open = group.filter(job => !found.has(job)).map(job => ({ job, own: items.filter(item => !taken.has(item) && item.by.createdAt > job.old.since && same(item.by, job.old)) }));
        const claims = item => open.filter(row => row.own.includes(item)).length;
        const sure = open.find(({ own }) => own.length && own.length >= open.filter(row => row.own.some(item => own.includes(item))).length);
        if (!sure) break;
        pair(sure.job, sure.own.reduce((best, item) => (claims(item) < claims(best) ? item : best)));
      }
    }
  }
  const ofRow = new Map(jobs.flatMap(job => job.list.map(row => [row.id, job])));
  return [...found].map(([job, item]) => {
    let last = item;
    while (found.has(ofRow.get(last.by.id))) last = found.get(ofRow.get(last.by.id)); // yenisi de sonra yenilenmiş
    return { old: job.list, by: last.by, running: Boolean(last.by.active) };
  });
}
