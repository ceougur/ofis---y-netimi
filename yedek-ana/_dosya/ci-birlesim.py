"""2.5.2 ana oturum — BKT-2 birleşiminde ci.yml '--beklenen' satır çakışmasını BİRLEŞİM kümesiyle çözer (HEAD sırası korunur, karşı taraftan
yalnız yeni adlar sona eklenir). Başka çakışma bölgesi varsa DURUR (elle bakılır). Kullanım: python3 -I ci-birlesim.py <ci.yml>"""
import re, sys
p = sys.argv[1]
s = open(p, encoding='utf-8').read()
bloklar = re.findall(r'<<<<<<< [^\n]*\n(.*?)=======\n(.*?)>>>>>>> [^\n]*\n', s, flags=re.S)
assert len(bloklar) == 1, f'beklenmeyen çakışma sayısı {len(bloklar)}'
a, b = bloklar[0]
assert a.count('\n') == 1 and b.count('\n') == 1 and '--beklenen ' in a and '--beklenen ' in b, 'çakışma --beklenen satırı değil'
on, la = a.split('--beklenen ', 1); _, lb = b.split('--beklenen ', 1)
ha = la.strip().split(','); hb = lb.strip().split(',')
birlesim = ha + [x for x in hb if x not in ha]
print('HEAD', len(ha), '· karşı', len(hb), '· birleşim', len(birlesim), '· karşıdan yeni:', [x for x in hb if x not in ha], '· HEAD\'den yeni:', [x for x in ha if x not in hb])
yeni = on + '--beklenen ' + ','.join(birlesim) + '\n'
s = re.sub(r'<<<<<<< [^\n]*\n.*?=======\n.*?>>>>>>> [^\n]*\n', lambda m: yeni, s, count=1, flags=re.S)
assert '<<<<<<<' not in s and '>>>>>>>' not in s
open(p, 'w', encoding='utf-8').write(s)
