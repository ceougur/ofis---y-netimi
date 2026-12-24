K='/root/destek-ortam/ana-yk/para1-255/'
def oku(p): return open(K+p,encoding='utf-8',newline='').read()
def yaz(p,s): open(K+p,'w',encoding='utf-8',newline='').write(s)
def d(s,a,b,n=1):
    assert s.count(a)==n,(s.count(a),a[:110]); return s.replace(a,b)
p='server/lib/devir/history.mjs'; s=oku(p)
# B1
s=d(s,''' * sides: fatura durumu (devirSideOf). Devir kaleminin durumu devrin taşıdığı NET açıktır; en çok yeni yılın satış ↔ alış
 * netleşmesi kadar üstünde olabilir (yeni yılda iki yön ayrı gösterilir, S-K4B2-4 = A).
 */''',''' * sides: fatura durumu (devirSideOf). Devir kaleminin durumu devrin taşıdığı NET açıktır; en çok yeni yılın satış ↔ alış
 * netleşmesi kadar üstünde olabilir (yeni yılda iki yön ayrı gösterilir, S-K4B2-4 = A). Netleşme öbür kalemlerin parasını da kaydırır: ölçü carinin netleşmesidir, kalemin yeni yılda kapanan kısmını aşmaz.
 */''')
s=d(s,'''  for (const item of sides ? net.items : []) {
    const row = rows.get(item.key);
    if (!row || !KALEM.test(row.id)) continue;
    const state = sides.get(row.id) || { side: item.sign > 0 ? "receivable" : "payable", remaining: 0, covered: 0 };
    const open = result.entries.get(row.id) || { remaining: 0, covered: 0 };
    const later = item.closures.reduce((sum, { payer, amount, mode, date, reverse }) => (!reverse && payer?.due && mode !== "offset" && mode !== "linked" && date > K ? sum + amount : sum), 0);
    const minor = Math.max(cents(open.remaining), Math.min(cents(state.remaining), cents(open.remaining) + later));''','''  const newYear = (item, counts = () => true) => item.closures.reduce((sum, closure) => (closure.date > K && counts(closure) ? sum + closure.amount : sum), 0);
  const netting = ({ payer, mode, reverse }) => !reverse && payer?.due && mode !== "offset" && mode !== "linked";
  const netted = sides ? net.items.reduce((sum, item) => (item.due ? sum + newYear(item, netting) : sum), 0) : 0;
  for (const item of sides ? net.items : []) {
    const row = rows.get(item.key);
    // Yükümlülük olmayan alacağın (avans, parası alınmış satışın iadesi) net durumu yoktur, netleşmeye de girmez: fatura durumu olduğu gibi kalır.
    if (!row || !KALEM.test(row.id) || !result.entries.has(row.id)) continue;
    const state = sides.get(row.id) || { side: item.sign > 0 ? "receivable" : "payable", remaining: 0, covered: 0 };
    const open = result.entries.get(row.id);
    const minor = Math.max(cents(open.remaining), Math.min(cents(state.remaining), cents(open.remaining) + Math.min(netted, newYear(item))));''')
# B3
s=d(s,'''/** Carinin geçmişi (historyOf) ya da null. */
export function readHistory(store, accountId) {''','''// Okunamayan satırın carileri (açık dosya başına). Bozuk satır yalnız kendi carisini etkiler: şirketin açılışı, listeler ve Devri Yenile durmaz.
const UNREADABLE = new WeakMap();
/** Geçmişi okunamayan carilerin adları (Mutabakat Testi yazar). */
export const unreadableHistories = store => [...(UNREADABLE.get(store) || [])].map(id => nameOf(store, id)).sort((a, b) => a.localeCompare(b, "tr"));
/** Carinin geçmişi (historyOf) ya da null. tolerant: birçok carinin birlikte okunduğu yol — satır okunamazsa null (o cari geçmişi olmayan dosyanın yolundan okunur); tek carinin ekranında açık hata. */
export function readHistory(store, accountId, { tolerant = false } = {}) {''')
s=d(s,'''  const decoded = decodeBody(String(row.data || ""));
  if (!decoded) throw unreadable(store, accountId);
  const history = historyOf({ year: row.year, runId: row.runId, createdAt: row.createdAt, summary: decoded.summary, body: decoded.body });
''','''  let history = null;
  try {
    const decoded = decodeBody(String(row.data || ""));
    if (decoded) history = historyOf({ year: row.year, runId: row.runId, createdAt: row.createdAt, summary: decoded.summary, body: decoded.body });
  } catch {
    // biçimi tutan ama içeriği bozuk satır
  }
  if (!history) {
    if (!UNREADABLE.has(store)) UNREADABLE.set(store, new Set());
    UNREADABLE.get(store).add(accountId);
    if (tolerant) return null;
    throw unreadable(store, accountId);
  }
  UNREADABLE.get(store)?.delete(accountId);
''')
s=d(s,'''export function historyMovements(store, accountId) {
  const history = readHistory(store, accountId);''','''export function historyMovements(store, accountId) {
  const history = readHistory(store, accountId, { tolerant: true });''')
s=d(s,'const history = KALEM.test(id) ? readHistory(store, accountId) : null;','const history = KALEM.test(id) ? readHistory(store, accountId, { tolerant: true }) : null;')
s=d(s,'for (const id of before.keys()) before.set(id, readHistory(store, id));','for (const id of before.keys()) before.set(id, readHistory(store, id, { tolerant: true }));')
yaz(p,s)
p='server/lib/obligation-input.mjs'; s=oku(p)
s=d(s,'    return { needs, schedules, dueDates,','    return { needs, tolerant: !accountId, schedules, dueDates,')
s=d(s,'''    if (extras.needs?.needed.has(accountId)) {
      const { schedules,''','''    const history = extras.needs?.needed.has(accountId) ? readHistory(store, accountId, { tolerant: extras.tolerant }) : null;
    if (history) {
      const { schedules,''')
s=d(s,'linkTimes, linkMoments, lockNow, posRefunds }, readHistory(store, accountId), needs);','linkTimes, linkMoments, lockNow, posRefunds }, history, needs);')
yaz(p,s)
p='server/lib/receivable-aging.mjs'; s=oku(p)
i=s.index('return withHistory.has(accountId) ?'); print(s[i-300:i+400])
p='server/lib/integrity.mjs'; s=oku(p)
i=s.index('checks.push({ code: "cash:before-opening"'); print(s[i-500:i+900])
print(s[:3000][-1500:])
