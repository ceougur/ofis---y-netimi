K='/tmp/claude-0/s/464153500745/scratchpad/plan258/isler/devir-toplam/kopya2/'
def d(f,a,b,n=1):
    s=open(K+f,encoding='utf-8').read(); assert s.count(a)==n,(f,a[:60],s.count(a)); open(K+f,'w',encoding='utf-8').write(s.replace(a,b))
f='server/routes/invoices.mjs'
d(f,'''    const leftOf = entry => (devirStates && invoiceItemKey''','''    // Geçen yılın Alacak / Borç Yaz'ı: seçilebilen tutar devirsizdeki gibi satırın kendi tutarı eksi mahsupları (31.12'de başka belgeye netleşmiş kısmı da serbesttir; mahsup netleşmeyi çözer).
    const old = past ? readHistory(store, row.accountId) : null;
    for (const line of old?.lines || []) {
      if (line.origin !== "account" || line.kind !== entryKind) continue;
      const known = rowsOfKind.find(entry => sourceOf(entry.id) === line.id);
      const full = roundMoney((line.debit || line.credit) - old.offsets.filter(offset => offset.counterType === "entry" && offset.counterId === line.id).reduce((sum, offset) => sum + offset.amount, 0));
      if (known) known.full = full;
      else {
        const id = `devir-${old.year}-kalem-line:${line.id}`;
        rowsOfKind.push({ id, kind: line.kind, amount: full, full, date: `${Number(old.year) + 1}-01-01`, note: historyRows(store, [{ id, accountId: row.accountId }]).get(id)?.note || "" });
      }
    }
    const leftOf = entry => (entry.full !== undefined ? roundMoney(entry.full - (used.get(entry.id) || 0)) : devirStates && invoiceItemKey''')
d(f,'if (counterType === "entry" && invoiceItemKey(counterId)) openReopened','if (counterType === "entry" && sourceOf(counterId) !== counterId) openReopened')
d(f,'import { hasHistory, isSummaryRow } from','import { hasHistory, historyRows, isSummaryRow, readHistory, sourceOf } from') if 'import { hasHistory, isSummaryRow } from' in open(K+f,encoding='utf-8').read() else d(f,'import { isSummaryRow } from','import { hasHistory, historyRows, isSummaryRow, readHistory, sourceOf } from')
