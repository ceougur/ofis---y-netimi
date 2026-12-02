# 2.5.2 ana oturum — kâhin 34 birleşiminde ESKİMİŞ etiketlerin düzeltilmesi (BM-252-YA-2): etiketle.py (2.5.1 kseml) kâhin 34'ten ÖNCE yazıldı;
# 'Değersiz sınırı tur 2' ve 'Mahsup Et sınırı (soru)' kodu / kararı artık tabanda, 'Cari kâhini 34' birleşti — kalan kayıtların gerçek kapanış yeri:
#   d69 b12e (fatura_duzenle) ve d71 mm (mahsup) 'neden' kayıtları → 'eşleme': program 409 ile kararlarla aynı nedenle reddediyor (API günlüğü okundu), sürücü nedeni okumuyor.
#   d72 xta 'aktarım özeti' kayıtları → 'Cari kâhini 35': SK-63 = C (uç durum böyle kalsın; kâhin SUSAR) — bakım 34 yalnız metin ekledi, susma yapılmadı.
# Ayrıca sürücünün etiket listesine 'Cari kâhini 35' eklenir (kos.mjs YAPIM_PAKETLER) ve JSON'un 'paketler' alanı listeyle eşitlenir.
# Kullanım: python3 -I etiket-252b.py <YAPIM-ASAMASI.json> <kos.mjs>
import json, re, sys, collections
yol, kos = sys.argv[1], sys.argv[2]
k = open(kos, encoding='utf-8').read()
a = '"Mahsup Et sınırı (soru)", "AYRIŞTIRILMADI"];'
if '"Cari kâhini 35"' not in k:
    assert k.count(a) == 1, ('etiket satırı', k.count(a))
    k = k.replace(a, '"Mahsup Et sınırı (soru)", "Cari kâhini 35", "AYRIŞTIRILMADI"];')
    c = '// 2.5.2 birleşimi (2.5.1 BM-KS-1):'
    assert k.count(c) == 1
    k = k.replace(c, '// 2.5.2 birleşimi (2.5.1 BM-KS-1; "Cari kâhini 35" — BM-252-YA-2: SK-63 = C susması bakım 35\'te):')
    open(kos, 'w', encoding='utf-8').write(k)
paketler = json.loads(re.search(r'^const YAPIM_PAKETLER = (\[[^\]]*\]);', k, re.M).group(1))
d = json.load(open(yol, encoding='utf-8'))
say = collections.Counter()
for x in d['kayitlar']:
    s, an = x['senaryo'], x['anahtar']
    if s.startswith('d69-') and an == 'adim:b12e:neden' and x['paket'] == 'Değersiz sınırı tur 2':
        x['paket'] = 'eşleme'; x['not'] = ("2.5.2 ayrımı (BM-252-YA-2): Değersiz sınırı kodu tabanda; program 'Fatura düzenlenemez: … Değersiz Alacak …' 409 ile S-DKM2-2'ye göre reddediyor "
                                           "(API günlüğü okundu); sürücü ret nedenini fatura düzenlemede okumuyor — KC-35 sürücü eşlemesi 2"); say['d69 → eşleme'] += 1
    elif s.startswith('d71-') and an == 'adim:mm:neden' and x['paket'] == 'Mahsup Et sınırı (soru)':
        x['paket'] = 'eşleme'; x['not'] = ("2.5.2 ayrımı (BM-252-YA-2): S-KSEML-1 = A YANITLANDI; program 'Mahsup tutarı faturanın açık tutarını (0,00 TL) aşamaz.' 409 ile reddediyor "
                                           "(API günlüğü okundu); sürücü Mahsup Et'te ret nedenini okumuyor — KC-35 sürücü eşlemesi 2"); say['d71 → eşleme'] += 1
    elif s.startswith('d72-') and an.startswith('adim:xta:') and x['paket'] == 'Cari kâhini 34':
        x['paket'] = 'Cari kâhini 35'; x['not'] = ("2.5.2 ayrımı (BM-252-YA-2): SK-63 = C (uç durum böyle kalsın — kâhin SUSAR, program değişmez); kâhin bakımı 34 yalnız metin ekledi, "
                                                   "Tablodan Aktar özetinde susma yok — KC-35'te"); say['d72 → Cari kâhini 35'] += 1
d['paketler'] = paketler
open(yol, 'w', encoding='utf8').write(json.dumps(d, ensure_ascii=False, indent=1) + "\n")
print(dict(say), '· paketler', paketler)
print(collections.Counter(x['paket'] for x in d['kayitlar']).most_common())
