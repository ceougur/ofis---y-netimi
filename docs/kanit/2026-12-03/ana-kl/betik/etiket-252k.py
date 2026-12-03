# 2.5.2 ana oturum — kilit birleşiminde yapım aşaması listesi (YAPIM AŞAMASI LİSTESİ KURALI): üretici (--yapim-asamasi-yaz) elle verilmiş paket etiketlerini korumadı →
# DEĞERİ AYNI kalan kayıtlarda ESKİ etiket ve not geri yazılır; 6 YENİ kayıt (d75 MHA — kilit tur 3 raporu §9 G2) 'Kilit paketi'ne ayrılır (S-K3-1 yanıtı bekleniyor).
# Kullanım: python3 -I etiket-252k.py <eski.json> <yeni YAPIM-ASAMASI.json>
import json, sys, collections
eski, yol = sys.argv[1], sys.argv[2]
E = {(x['senaryo'], x['anahtar']): x for x in json.load(open(eski, encoding='utf-8'))['kayitlar']}
d = json.load(open(yol, encoding='utf-8'))
say = collections.Counter()
ALAN = ('program', 'kahin', 'kâhin', 'bugun')
for x in d['kayitlar']:
    k = (x['senaryo'], x['anahtar'])
    if k in E:
        o = E[k]
        ayni = all(o.get(a) == x.get(a) for a in ALAN if a in o or a in x)
        if ayni and (o.get('paket') != x.get('paket') or o.get('not') != x.get('not')):
            x['paket'] = o.get('paket'); 
            if 'not' in o: x['not'] = o['not']
            say['eski etiket geri yazıldı'] += 1
        elif not ayni:
            say['DEĞERİ DEĞİŞEN (elle bakılacak)'] += 1
    else:
        assert k[0] == 'd75-c5c-kilit-ileri-zincir' and ':MHA:' in k[1] and x['paket'] == 'AYRIŞTIRILMADI', ('beklenmeyen yeni kayıt', k, x['paket'])
        x['paket'] = 'Kilit paketi'
        x['not'] = ("2.5.2 kilit birleşimi (kilit paketi tur 3 raporu §9 G2 — Mahsup Et + kilit): kilit tur 2–3 kodunda MHA (alış faturası) açık 10.000 kalıyor, kâhin 0 — "
                    "S-K3-1 (KAPAMA kuralı, ders 43) kullanıcıya SORULDU (02.12 18:24 UTC); A (öneri, kâhinin okuması) seçilirse kilit paketinin sonraki küçük turunda kod, "
                    "B / C seçilirse kâhin bakımı / bilinen sınır. Yanıta kadar kod ve kâhin DEĞİŞMEZ (aynı kural ailesinin MHF3 satırları da bu pakette).")
        say['yeni → Kilit paketi'] += 1
assert say['yeni → Kilit paketi'] == 6 and say['DEĞERİ DEĞİŞEN (elle bakılacak)'] == 0, dict(say)
assert not any(x['paket'] == 'AYRIŞTIRILMADI' for x in d['kayitlar'])
open(yol, 'w', encoding='utf8').write(json.dumps(d, ensure_ascii=False, indent=1) + "\n")
print(dict(say)); print(collections.Counter(x['paket'] for x in d['kayitlar']).most_common())
