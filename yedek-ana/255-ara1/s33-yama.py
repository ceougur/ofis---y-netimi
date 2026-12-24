A = '/root/destek-ortam/ana-yk/s33-255/'


def yama(yol, ciftler):
    t = open(A + yol, encoding='utf-8').read()
    for eski, yeni in ciftler:
        assert t.count(eski) == 1, (yol, t.count(eski), eski[:120])
        t = t.replace(eski, yeni)
    open(A + yol, 'w', encoding='utf-8').write(t)
    print('yazıldı', yol)


yama('server/lib/obligation-queue.mjs', [
    ('''  out.lockCut = total(item => item.lockCut);
''', '''  out.lockCut = total(item => item.lockCut);
  out.lockCutDay = mine.find(item => item.lockCut)?.lockCutDay || "";
'''),
])
yama('server/lib/bank/doubtful.mjs', [
    ('''export function linkedShares(store, parties) {
  const ids = [...new Set(parties || [])];''', '''export function linkedShares(store, parties, { uncut = "" } = {}) {
  const ids = [...new Set(parties || [])];'''),
    ('''    const cutKey = `${lineId}|${(entry.sameDay''', '''    const cutKey = `${lineId === uncut ? "-" : ""}${lineId}|${(entry.sameDay'''),
    ('''    // Önceden 120 eksiye düşüyor, şüpheli tutar geri çıkıyordu. Faturayı aşan kısım bu kurala girmez: 2.5.4'te yazılmış kayıt aynı kalır.
''', '''    // Önceden 120 eksiye düşüyor, şüpheli tutar geri çıkıyordu. Faturayı aşan kısım bu kurala girmez: 2.5.4'te yazılmış kayıt aynı kalır.
    // S-255-33 = A (KULLANICI 24.12.2026): kilit yürürlükteyken yazılan kayıtta kesinti şüpheliden DÜŞMEZ, 2.5.4'teki gibi "Tutarı … indirin" diye reddedilir; kural yalnız kilitten ÖNCE yazılmışı korur.
'''),
    ('''    if (cut > 0 && !lockCutFits(party)) cut = 0;
''', '''    if (cut > 0 && (lineId === uncut || writtenUnderLock(base, lineId, held.lockCutDay) || !lockCutFits(party))) cut = 0;
'''),
    ('''  const linked = make(null);
  // Kilidin kestiği kısım carinin YAZILI tutarlarıyla''', '''  // Bağ kurulurken (bağı değiştiren son düzeltme, yoksa kaydın yazım anı) kesintiyi yapan kilit yürürlükte miydi. Devrin koyduğu kilit de sayılır.
  let lockAt = null;
  const writtenUnderLock = (base, lineId, day) => {
    const at = base.linkMoments?.get(lineId) || base.linkTimes?.get(lineId) || (base.lines || []).find(line => line.id === lineId)?.at || "";
    if (!day || !at) return false;
    lockAt ||= (input ||= createObligationInput({ store })).lockResolver({ devir: true });
    return String(lockAt(at) || "") >= day;
  };
  const linked = make(null);
  // Kilidin kestiği kısım carinin YAZILI tutarlarıyla'''),
    ('''export function doubtfulRows(store, { parties = null } = {}) {''', '''export function doubtfulRows(store, { parties = null, uncut = "" } = {}) {'''),
    ('''  const linked = records.length ? linkedShares(store, records.map(record => record.party)) : null;''', '''  const linked = records.length ? linkedShares(store, records.map(record => record.party), { uncut }) : null;'''),
    ('''export function doubtfulState(store, { parties = null } = {}) {
  const rows = doubtfulRows(store, { parties });''', '''export function doubtfulState(store, { parties = null, uncut = "" } = {}) {
  const rows = doubtfulRows(store, { parties, uncut });'''),
    ('''  /** Cari satırının (account_entries) ayırma kuralıyla şüpheli kayıtlara düşen kuruşu (kontrol turu 2 K3; routes/accounts.mjs assertNormalRoom). */
  const allocatedMinor = (accountId, entryId) => (doubtfulState(store, { parties: [accountId] })''', '''  /** Cari satırının (account_entries) ayırma kuralıyla şüpheli kayıtlara düşen kuruşu (kontrol turu 2 K3; routes/accounts.mjs assertNormalRoom). uncut: kilidin kestiği kısım bu satırda sayılmaz (S-255-33 = A). */
  const allocatedMinor = (accountId, entryId, { uncut = false } = {}) => (doubtfulState(store, { parties: [accountId], uncut: uncut ? entryId : "" })'''),
])
yama('server/routes/accounts.mjs', [
    ('''        : Math.round(Number(previous.amount) * 100) - (doubtful().allocatedMinor?.(account.id, previous.id) ?? 0))''', '''        : Math.round(Number(previous.amount) * 100) - (doubtful().allocatedMinor?.(account.id, previous.id, { uncut: true }) ?? 0))'''),
    ('''    return entryId => {
      const shareMinor = Math.min(amountMinor, doubtful().allocatedMinor?.(account.id, entryId) ?? 0);''', '''    // S-255-33 = A: kabulün ölçüsü 2.5.4'ünkü — Dönem Kilidi'nin faturaya yazdırmadığı kısım şüpheliden düşmüş sayılmaz (düzeltmede iki hâl de öyle ölçülür: eskiden yazılmış tutar korunur, artışı reddedilir).
    return entryId => {
      const shareMinor = Math.min(amountMinor, doubtful().allocatedMinor?.(account.id, entryId, { uncut: true }) ?? 0);'''),
])
