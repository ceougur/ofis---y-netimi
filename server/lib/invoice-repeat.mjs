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
/** Bire bir aynı kalem: boş ürün ya da açıklama da yalnız boşla aynıdır. */
const sameText = (a, b, docA, docB) => sameLine(a, b, docA, docB) && (a.itemId || "") === (b.itemId || "") && nameKey(a.description, docA.issueDate) === nameKey(b.description, docB.issueDate);
/** docs'un bütün kalemlerine lines'tan (doc'un kalemleri) ayrı ayrı birer kalem: [lines'taki kalem, …] docs sırasıyla; biri açıkta kalırsa null. */
function assign(docs, lines, doc, same) {
  const want = docs.flatMap(from => from.lines.map(line => ({ line, from })));
  const holder = new Map();
  const place = (row, seen) => lines.some(line => {
    if (seen.has(line) || !same(row.line, line, row.from, doc)) return false;
    seen.add(line);
    if (holder.has(line) && !place(holder.get(line), seen)) return false;
    holder.set(line, row);
    return true;
  });
  if (!want.every(row => place(row, new Set()))) return null;
  const given = new Map([...holder].map(([line, row]) => [row, line]));
  return want.map(row => given.get(row));
}
const sameTerms = (a, b) => a.doc.accountId === b.doc.accountId && a.doc.kind === b.doc.kind && a.everyMonths === b.everyMonths;
/** later, old'un her kalemini taşır (aynı cari, tür ve aralık). */
const covers = (later, old) => sameTerms(later, old) && Boolean(assign([old.doc], later.doc.lines, later.doc, sameLine));
/** Eskinin hazırladığı son belgeden kurulmuş; o belge başka cariye ya da türe çevrilmemiş. */
const direct = (later, old) => Boolean(old.lastInvoiceId) && old.lastInvoiceId === later.templateId && old.doc.accountId === later.doc.accountId && old.doc.kind === later.doc.kind;
/**
 * Art arda kayıtları tek işte toplar: durdurulup (ya da faturası iptal edilip) yeniden kurulan tekrar yeni bir iş değildir; süren tekrarın hazırladığı belgeye yeniden Tekrarla denmesi de. rows kayıt
 * sırasıyla. Dönüş: [[kayıt, …], …].
 */
function jobsOf(rows) {
  const jobs = [];
  for (const row of rows) {
    const job = jobs.findLast(list => {
      const last = list[list.length - 1];
      if (last.active && last.doc.status !== "cancelled") return (direct(row, last) || row.preparedAt > last.createdAt) && covers(row, last);
      return (last.active || last.updatedAt <= row.createdAt) && (row.templateId === last.templateId || direct(row, last) || covers(row, last));
    });
    if (job) job.push(row);
    else jobs.push([row]);
  }
  return jobs;
}
/**
 * Yenisi kurulmuş eski tekrarlar: [{ old, by, running }]. rows (kayıt sırasıyla): { id, templateId, lastInvoiceId, everyMonths, active, createdAt, updatedAt, since, preparedAt, doc: { accountId, kind,
 * status, issueDate, lines } }; since: faturasını arşive ayıran devrin anı (faturası bu dosyadaysa ""); preparedAt: faturasının taslağını bir tekrar hazırladıysa o an. Önce eskinin son belgesinden
 * kurulan, sonra kalemleri (önce bire bir, sonra boş açıklamaya bakmadan) aynı olan, sonra eskinin bütün kalemlerini taşıyan. Yeninin her kalemi bir eskiyi karşılar: iki iş tek faturada
 * birleştirildiyse ikisi de durur. Aynı kaleme uyan eski sayısı çoksa (iki dairenin yalnız biri yenilenmiş, ikisinin de adı "Kira") hangisi olduğu belli değildir: hiçbiri durmaz.
 */
export function renewedRepeats(rows) {
  const jobs = jobsOf(rows.filter(row => row.since && row.active)).map(list => ({ list, old: list[list.length - 1] }));
  const first = jobs.reduce((min, { old }) => (!min || old.since < min ? old.since : min), "");
  const later = jobsOf(rows.filter(row => row.createdAt > first)).map(list => {
    const by = list.find(row => row.active) || list[list.length - 1];
    return { list, by, left: by.doc.lines };
  });
  const found = new Map(); // eski iş → yenisi
  const fit = (item, olds, same) => assign(olds.map(({ old }) => old.doc), item.left, item.by.doc, same);
  const pair = (job, item, lines) => {
    found.set(job, item);
    item.left = item.left.filter(line => !lines.includes(line));
  };
  for (const job of jobs) {
    const item = later.find(row => row.left.length && row.by.createdAt > job.old.since && row.list.some(rep => direct(rep, job.old)));
    if (item) pair(job, item, fit(item, [job], sameLine) || item.left);
  }
  const groups = new Map();
  const keyOf = row => `${row.doc.accountId}|${row.doc.kind}|${row.everyMonths}`;
  for (const job of jobs) groups.set(keyOf(job.old), [...(groups.get(keyOf(job.old)) || []), job]);
  for (const [key, group] of groups) {
    const items = later.filter(item => keyOf(item.by) === key);
    for (const [same, whole] of [[sameText, true], [sameLine, true], [sameText, false], [sameLine, false]]) {
      const fits = (item, job) => item.by.createdAt > job.old.since && (!whole || (item.left.length === item.by.doc.lines.length && item.left.length === job.old.doc.lines.length)) && Boolean(fit(item, [job], same));
      for (;;) {
        const open = group.filter(job => !found.has(job)).map(job => ({ job, own: items.filter(item => fits(item, job)) }));
        const wants = (line, item, job) => job.old.doc.lines.some(row => same(row, line, job.old.doc, item.by.doc));
        const rivals = row => open.filter(other => other !== row && row.own.some(item => other.own.includes(item) && item.left.some(line => wants(line, item, row.job) && wants(line, item, other.job))));
        const claims = item => open.filter(row => row.own.includes(item)).length;
        // Yeri belli eski: yenisi rakiplerinden çok ya da rakipleriyle birlikte aynı yeniye sığıyor.
        const sure = open.find(row => {
          const others = rivals(row);
          const sole = row.own.length > others.length;
          const item = sole ? row.own.reduce((best, other) => (claims(other) < claims(best) ? other : best)) : row.own.find(other => fit(other, [row, ...others].map(({ job }) => job), same));
          if (item) pair(row.job, item, fit(item, (sole ? [row] : [row, ...others]).map(({ job }) => job), same).slice(0, row.job.old.doc.lines.length));
          return Boolean(item);
        });
        if (!sure) break;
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
