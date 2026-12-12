import json, re, sys
y = json.load(open(sys.argv[1])); e = json.load(open(sys.argv[2]))
INT = re.compile(r'^[a-z]+(?:_[a-z]+)*$')
STK = re.compile(r'stock-[0-9a-f]{8}-')
print('satır yeni/eski', len(y['rows']), len(e['rows']))
diff_cells = []
for i, (a, b) in enumerate(zip(y['rows'], e['rows'])):
    if len(a) != len(b): diff_cells.append((i, 'len', a, b)); continue
    for c in range(len(a)):
        if a[c] != b[c]: diff_cells.append((i, c, b[c], a[c]))
cols = {}
for d in diff_cells: cols[d[1]] = cols.get(d[1], 0) + 1
print('farklı hücre sütuna göre', cols)
for d in diff_cells:
    if d[1] != 1: print('  KOD DIŞI FARK', d)
print('özet aynı', y['summary'] == e['summary'], 'altlık aynı', y['footers'] == e['footers'])
def ic(rows): return sum(1 for r in rows if r[0] == 'Hareketler' and INT.match(str(r[1])))
print('ekran iç ad yeni/eski', ic(y['rows']), ic(e['rows']))
print('ekran iç stok kimliği yeni/eski', sum(1 for r in y['rows'] for c in r if STK.search(str(c))), sum(1 for r in e['rows'] for c in r if STK.search(str(c))))
names = sorted({r[1] for r in e['rows'] if r[0] == 'Hareketler' and INT.match(str(r[1]))})
print('PDF iç ad geçen (yeni)', [n for n in names if re.search(r'(?<![A-Za-z_])' + n + r'(?![A-Za-z_])', y['pdf'])])
print('PDF iç ad geçen (eski)', len([n for n in names if re.search(r'(?<![A-Za-z_])' + n + r'(?![A-Za-z_])', e['pdf'])]))
print('PDF stock- yeni/eski', len(re.findall(r'stock-[0-9a-f]{4}', y['pdf'])), len(re.findall(r'stock-[0-9a-f]{4}', e['pdf'])))
xy = [r for r in y['xlsx']]; xe = [r for r in e['xlsx']]
print('Excel iç ad hücre yeni/eski', sum(1 for r in xy for c in r if c in names), sum(1 for r in xe for c in r if c in names))
print('Excel stock- yeni/eski', sum(1 for r in xy for c in r if STK.search(c)), sum(1 for r in xe for c in r if STK.search(c)))
print('Diğer Kayıtlar yeni', sum(1 for r in y['rows'] for c in r if c == 'Diğer Kayıtlar'))
# Excel Hareketler + Modüller stok = ekran
eh = [r[1] for r in xy if r and r[0] == 'Hareketler']; sh = [r[1] for r in y['rows'] if r[0] == 'Hareketler']
print('Excel Hareketler Kod = ekran', eh == sh, len(eh))
em = [r[1] for r in xy if r and r[0] == 'Modüller']; sm = [r[1] for r in y['rows'] if r[0] == 'Modüller']
print('Excel Modüller Kod = ekran', em == sm)
for r in y['rows']:
    if r[0] == 'Listeler' or (r[0] == 'Modüller' and str(r[1]).startswith('Stok')): print('  YENİ', r[:3])
