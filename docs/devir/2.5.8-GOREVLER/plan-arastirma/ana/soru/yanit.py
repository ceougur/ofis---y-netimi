# Kullanıcının soru sayfasından yapıştırdığı yanıtı görev metinlerinin "YANITLAR" bölümüne yazar.
# python3 -I yanit.py <yanıt.txt> [--yaz]   (depo kökünden; --yaz yoksa yalnız gösterir)
import re, sys
K = 'docs/devir/2.5.8-GOREVLER/'
metin = open(sys.argv[1], encoding='utf8').read()
S = {}
for blok in re.split(r'(?m)^(?=### )', open('docs/devir/2.5.8-SORULAR.md', encoding='utf8').read())[1:]:
    m = re.match(r'### S-258-(\d+) · (.+)', blok)
    if m: S[int(m[1])] = dict(ad=m[2].strip(), sik={a: (t.strip(), bool(o)) for a, o, t in re.findall(r'(?m)^- ([ABC])( \(ÖNERİ\))?: (.+)$', blok)})
secim = {int(n): h for n, h in re.findall(r'(?<![\d-])(\d{1,2}) ?= ?([ABC])\b|', metin) if n}
secim.update({int(n): h for n, h in re.findall(r'(?:S-258-)?\b(\d{1,2}) ([ABC])(?= ·|\s|$)', metin)})
secim.update({int(n): h for n, h in re.findall(r'S-258-(\d{1,2}) = ([ABC])\b', metin)})
if re.search(r'öneri\w* uygula|hepsi öneri', metin, re.I):
    for n, q in S.items(): secim.setdefault(n, next(a for a, (_, o) in q['sik'].items() if o))
# Çok satırlı sorularda hangi şık hangi maddeye izin verir
MADDE = {
    13: {'A': 'ET-58, ET-02, ET-03, ET-01, ET-05, ET-06, ET-56, ET-47 (a, b), ET-07, ET-27', 'B': 'ET-58, ET-02, ET-03, ET-01, ET-05, ET-06, ET-56', 'C': 'hiçbiri'},
    14: {'A': 'ET-59, ET-60, ET-57, 1-İ, ET-14, ET-28, ET-64, ET-10, ET-44', 'B': 'ET-59, ET-60, ET-57, 1-İ, ET-14, ET-28, ET-64', 'C': 'hiçbiri'},
    42: {'A': '2-p3.184, 1-k1.92, 6-p5.5, 3-p2.8, 4-p1.7, 4-p1.11, T1-23', 'B': '2-p3.184, 1-k1.92, 6-p5.5, 3-p2.8', 'C': 'hiçbiri'},
    37: {'A': 'ET-63 (Adım 2), 2-p3:186, borcu silinmiş kart', 'B': 'altısı', 'C': 'hiçbiri'}}
DOSYA = {'D1-whatsapp': [24, 22, 23], 'D1-mobil': [17, 18], 'D1-devir': [13, 14, 42], 'D1-devir-sayi': [13, 11, 41], 'D1-kart': [14, 10, 42, 49, 12, 37, 8, 7, 30, 9],
         'D1-stok-banka': [42, 14, 25, 26], 'T1-teklif-sunucu': [44, 45, 46], 'T1-teklif-ekran': [47, 46], 'T2-teklif-fatura': [44, 45],
         'D2-devir-fatura': [13], 'D2-rapor': [14, 15, 16], 'D2-ekran': [48, 42, 15, 16], 'D2-yetki': [19, 20, 21],
         'D3-kurtarma': [31, 32, 33, 34, 40], 'D3-degersiz': [27, 28, 29, 50], 'D3-iki-yonlu-iade': [37], 'D3-gorunum': [38], 'D3-hazir-rapor': [39], 'D3-gider-sirasi': [35]}
if '--yalniz' in sys.argv: DOSYA = {a: n for a, n in DOSYA.items() if a.startswith(sys.argv[sys.argv.index('--yalniz') + 1])}
def satir(n):
    h = secim.get(n)
    if not h: return f'- S-258-{n} ({S[n]["ad"]}): yanıt yok, DOKUNULMAZ.'
    t, o = S[n]['sik'][h]
    return f'- S-258-{n} = {h}{" (öneri)" if o else " (ÖNERİDEN FARKLI)"} · {S[n]["ad"]}: {t}' + (f' İZİNLİ: {MADDE[n][h]}.' if n in MADDE else '')
for ad, L in DOSYA.items():
    p = K + ad + '.md'; t = open(p, encoding='utf8').read()
    m = re.search(r'(?ms)^## YANITLAR \(ana oturum doldur(?:ur|du)\)\n.*?(?=^## |\Z)', t); assert m, p
    yeni = '## YANITLAR (ana oturum doldurdu)\n' + '\n'.join(satir(n) for n in L) + '\n\n'
    print('==', ad); print(yeni)
    if '--yaz' in sys.argv: open(p, 'w', encoding='utf8').write(t[:m.start()] + yeni + t[m.end():])
print('KAYIT: ' + ' · '.join(f'S-258-{n} = {secim.get(n, "yanıt yok")}' for n in sorted(S)))
print('ÖNERİDEN FARKLI: ' + (', '.join(f'S-258-{n} = {h}' for n, h in sorted(secim.items()) if n in S and not S[n]['sik'][h][1]) or 'yok'))
print('YANITSIZ: ' + (', '.join(f'S-258-{n}' for n in sorted(S) if n not in secim) or 'yok'))
