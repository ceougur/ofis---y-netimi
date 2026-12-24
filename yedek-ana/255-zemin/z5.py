import io
K='/root/destek-ortam/ana-yk/zemin-255/'
io.open(K+'server/lib/expense-pairs.mjs','w',encoding='utf-8',newline='').write('''// 2.5.5 — Gider Ödemesi'nin karşılık satırı ile ödemesi borç sırasında birbirini kapatır (S-PG-1 = A, tasarım BM-PG-1): çift, kuyruğun girdisi kurulurken satırlardan çıkarılır; cari
// defteri ve ekstre çifti gösterir. Gider Ödemesi yazılana kadar karşılık satırı yoktur → satırlar olduğu gibi döner.
/** Carinin defter satırları, gider karşılıkları olmadan. Karşılık yoksa AYNI dizi döner. */
export const withoutExpensePairs = lines => lines;
''')
p='server/lib/obligation-input.mjs'
s=io.open(K+p,encoding='utf-8',newline='').read()
for a,b in [
('    return { lines, invoices, links, chequeEvents, reversals, offsets, today: day };\n','    return { lines: withoutExpensePairs(lines), invoices, links, chequeEvents, reversals, offsets, today: day };\n'),
('    return { lines: ledger, invoices: all.map(','    return { lines: withoutExpensePairs(ledger), invoices: all.map('),
]:
    assert s.count(a)==1,a
    s=s.replace(a,b)
i=s.index('import '); j=s.index('\n',s.rindex('\nimport ')+1)
s=s[:j+1]+'import { withoutExpensePairs } from "./expense-pairs.mjs";\n'+s[j+1:]
io.open(K+p,'w',encoding='utf-8',newline='').write(s)
print('Z5 tamam')
