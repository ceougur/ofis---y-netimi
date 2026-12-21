# 2.5.3 G1 + G1b hız kabulü — TEK GEÇİŞ özeti (ana oturum, 21.12.2026). Yalnız okur. Ölçüt (hiz-g1b.sh başlığı, koşudan ÖNCE yazıldı): YENİ, TABAN'dan ≥ 1 sn VE ≥ %20
# yavaşsa BULGU; daha küçük farklar yalnız rapora (HIZ İLKESİ). Yanıt özetleri: FARKLI olabilecekler ve AYNI beklenenler başlıktaki listeye göre işaretlenir.
import json, os, sys
D = os.path.dirname(os.path.abspath(__file__))
FARK_OLABILIR = ('kartGorunumu', 'kartGorunumuAcilisSonrasi', 'kartListesi', 'cariKarti', 'devirsiz-cariKartiBuyuk', 'devirli-cariKartiBuyuk', 'devirli-nakitAkisi', 'devirli-takvim',
                 'devirli-kaliciDevirRaporu', 'devirli-kaliciDevirRaporuPdf', 'devirli-kaliciDevirRaporuXlsx')
def yukle(ad):
    return json.load(open(os.path.join(D, ad), encoding='utf-8'))
def med(v):
    if isinstance(v, dict):
        if isinstance(v.get('medyan'), (int, float)): return v['medyan']
        m = v.get('ms')
        if isinstance(m, (int, float)): return m
        if isinstance(m, list) and m: return sorted(m)[len(m) // 2]
    return None
bulgu = 0
for tur in ('k8', 'p4b'):
    t, y = yukle(f'{tur}-1-taban.json'), yukle(f'{tur}-2-yeni.json')
    print(f'=== {tur}: geçerli taban {t.get("gecerli")} yeni {y.get("gecerli")} · yük taban {t.get("yukBasta")} / yeni {y.get("yukBasta")}')
    for k in [k for k in t if k not in ('olcum', 'kod', 'yukBasta', 'yukSonda', 'gecerli', 'kurulumSn')]:
        if t[k] != y[k]:
            print(f'  ÜST ALAN FARKI {k}: taban {str(t[k])[:160]} · yeni {str(y[k])[:160]}')
    for k, tv in t['olcum'].items():
        yv = y['olcum'].get(k)
        if yv is None:
            print(f'  {k}: YENİDE YOK'); continue
        a, b = med(tv), med(yv)
        isaret = ''
        if a is not None and b is not None:
            fark = b - a; yuzde = (fark / a * 100) if a else 0
            if fark >= 1000 and yuzde >= 20:
                isaret = ' ← BULGU (≥ 1 sn ve ≥ %20)'; bulgu += 1
            sure = f'{a:>10.1f} → {b:>10.1f} ms ({fark:+.1f} ms, {yuzde:+.1f}%)'
        else:
            sure = f'{a} → {b}'
        ozet_fark = []
        for alan in ('durum', 'status', 'ozet', 'satir', 'state', 'kirmizi', 'durdurur', 'nedenler', 'ilk'):
            if alan in tv or alan in yv:
                if alan == 'ilk':
                    continue  # ilk çağrının süresi — özet değil
                if tv.get(alan) != yv.get(alan):
                    ozet_fark.append(alan)
        not_ = ''
        if ozet_fark:
            not_ = f" · YANIT FARKI: {','.join(ozet_fark)} ({'beklenebilir' if k in FARK_OLABILIR else 'AYNI BEKLENİYORDU — NEDENİ OKUNMALI'})"
        print(f'  {k:32s} {sure}{isaret}{not_}')
        if ozet_fark and k not in FARK_OLABILIR:
            for alan in ozet_fark:
                print(f'      {alan}: taban {str(tv.get(alan))[:300]}')
                print(f'      {alan}: yeni  {str(yv.get(alan))[:300]}')
print(f'BULGU sayısı: {bulgu}')
