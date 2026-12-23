# secme.py — seçilmiş müşterilerin ikiz / 2.5.3 / son okumalarını kendi serilerinden toplar (secme-*.json)
import json
C='/root/destek-ortam/254-hazirlik/dalga2/ikikart/dk2/dkuc/cikti/'
nolar=[m['no'] for m in json.load(open(C+'secme.json'))]
def seri(no): return 'ornek' if no[0]=='R' else no.split('-')[0]
for son in ('yeni-siz','s253-li','son-li'):
    out={}
    for no in nolar:
        try: out[no]=json.load(open(f'{C}{seri(no)}-{son}.json'))['sonuc'][no]
        except Exception as e: print('yok',son,no,e)
    json.dump({'sonuc':out},open(f'{C}secme-{son}.json','w'),ensure_ascii=False)
