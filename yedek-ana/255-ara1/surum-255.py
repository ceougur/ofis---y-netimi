# Sürüm numarası, sürüm notu ve sürüm belgesi 2.5.5 (kılavuz dalında; taslak: docs/devir/2.5.5-DEVAM/taslak). Kullanım: python3 -I surum-255.py <ağaç>
import json, sys
A = sys.argv[1].rstrip('/') + '/'
T = '/home/user/ofis---y-netimi/docs/devir/2.5.5-DEVAM/taslak/'
oku = lambda p: open(p, encoding='utf-8').read()


def yaz(p, t):
    open(p, 'w', encoding='utf-8').write(t)


p = oku(A + 'package.json')
assert p.count('"version": "2.5.4"') == 1
yaz(A + 'package.json', p.replace('"version": "2.5.4"', '"version": "2.5.5"'))
k = oku(A + 'package-lock.json')
bas, son = k[:600], k[600:]
assert bas.count('"version": "2.5.4"') == 2, bas.count('"version": "2.5.4"')
yaz(A + 'package-lock.json', bas.replace('"version": "2.5.4"', '"version": "2.5.5"') + son)
json.loads(oku(A + 'package.json')); json.loads(oku(A + 'package-lock.json'))

c = oku(A + 'CHANGELOG.md')
y = oku(T + 'CHANGELOG-taslak.md')
y = y[y.index('## 2.5.5'):].rstrip('\n') + '\n\n'
assert '## 2.5.5' not in c
i = c.index('## 2.5.4 ')
yaz(A + 'CHANGELOG.md', c[:i] + y + c[i:])

d = oku(T + 'DEGISIKLIKLER-taslak.md').rstrip('\n') + '\n'
yaz(A + 'docs/2.5.5-DEGISIKLIKLER.md', d)
print('tamam', len(y), len(d))
