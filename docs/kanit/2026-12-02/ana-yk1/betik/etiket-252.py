# 2.5.2 ana oturum — yapım aşaması listesinin etiketle.py'den sonra AYRIŞTIRILMADI kalan kayıtlarının paketi (cari kâhini 34'ün yeni senaryoları).
# Kullanım: python3 -I etiket-252.py <YAPIM-ASAMASI.json> [--d75 <paket> <dayanak>]
#   d73 / d74 'neden' kayıtları → 'eşleme' (iş listesi D BM-252-YA-1: program 409 ile kararlarla aynı nedenle reddediyor — API günlüğü okundu;
#   sürücü ret nedenini hareket silme / düzeltme, fatura düzenleme, taksit kartı silme ve Mahsup Et adımlarında okumuyor → KC-35 sürücü eşlemesi 2).
#   d75 kayıtları → yalnız --d75 verilirse (kilit paketi tur 2 kodundaki ölçümden sonra; dayanak metni kanıt dosyasını adıyla gösterir).
import json, sys, collections
yol = sys.argv[1]
d = json.load(open(yol, encoding='utf-8'))
D75 = None
if '--d75' in sys.argv:
    i = sys.argv.index('--d75'); D75 = (sys.argv[i + 1], sys.argv[i + 2])
say = collections.Counter()
for x in d['kayitlar']:
    if x['paket'] != 'AYRIŞTIRILMADI':
        continue
    s, a = x['senaryo'], x['anahtar']
    if (s.startswith('d73-') or s.startswith('d74-')) and a.startswith('adim:') and a.endswith(':neden'):
        x['paket'] = 'eşleme'
        x['not'] = ("2.5.2 ayrımı (BM-252-YA-1): program bu adımı 409 ile kararlarla aynı nedenle reddediyor (API günlüğü okundu); "
                    "sürücü ret nedenini bu adım türünde okumuyor — KC-35 sürücü eşlemesi 2")
        say['eşleme'] += 1
    elif s.startswith('d75-') and D75:
        x['paket'] = D75[0]
        x['not'] = f"2.5.2 ayrımı: {D75[1]}"
        say[D75[0]] += 1
json.dump(d, open(yol, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
open(yol, 'a', encoding='utf-8').write('\n')
kalan = [x for x in d['kayitlar'] if x['paket'] == 'AYRIŞTIRILMADI']
print('etiketlenen', dict(say), '· AYRIŞTIRILMADI kalan', len(kalan), collections.Counter(x['senaryo'] for x in kalan))
