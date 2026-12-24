import json,re,os
AD={'a9139296e04b13b1f':'dk-son-5','a80e27c944056c2cb':'kb-3','a10526ef6c4d68bab':'dk-kdv','ade9d1c75a523623a':'kb-2','a824d6fc658cc20e5':'mb-2','a6331fdcd2886bf4a':'dk-son-4','a34a2d33cee999732':'dk-son-3','a638a4726f7a901c5':'belge-taslak','a971564e99c374cc0':'fatura-2','ae9c29b0a710f2400':'dk-fatura-hesap','a04ea1f6e1233622d':'dk-fatura-ekran','a8d4c4cc05c11c899':'dk-son-1','a2f58e04dd73ca7e4':'dk-son-2','a10f7dd833dff5f9d':'dk-go-3','af384c5d15c73dfc2':'dk-para-3','a766fc04056bd7ef8':'dk-gunluk-3','a92c8f8c98b1a965d':'fatura-1','a30892892b5c78c79':'dk-gunluk-2','a9c484b570caec232':'dk-go-ekran','a65b6154ea98d31b4':'dk-go-hesap','ab2c23ac32181d9f8':'dk-kucuk-e2','ae939dabf7e3c46cb':'dk-tablo-2','a472f06d27bf57164':'dk-para-devir','af99ec42e7037c20b':'dk-para-sira','a719392e8b4cb7732':'tablo-2','ad1a523a2c610e943':'gunluk','aee2ff51a58fbecef':'kucuk-e','a163af791b686a502':'kucuk-o','a7d26bed5382c6c76':'onizle','ae98e99ab5629162a':'dk-kucukler','a0a536f99d2c64548':'tablo-m','aeb02bd3cbb7b6293':'tablo-b','ab5eb54d17b6c1fa5':'go-ekran','a9346bb34fb5cc999':'mb-1','aafe20be2f3e02f57':'para-1','ac2d3485dae560123':'go-sunucu','ae0adea5e9e43173a':'dk-zemin','a4ed05cdb7f4ef7f3':'dk-gunluk-para','aff58e5c29a44c591':'dk-gunluk-ekran','a7810f05be1cedcd8':'kb-1','a01fcf14e4eaea482':'dk-kucuk-e','a55da884421807389':'dk-tablo-hesap','a41d3f2b8e70095db':'dk-tablo-ekran','a12531a80d4e42b9a':'kucuk-e2'}
def metinler(o):
    if isinstance(o,str): yield o
    elif isinstance(o,dict):
        for v in o.values(): yield from metinler(v)
    elif isinstance(o,list):
        for v in o: yield from metinler(v)
son={}
for s in open('/root/.claude/projects/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f.jsonl',encoding='utf-8',errors='replace'):
    if 'agent-message from=' not in s: continue
    try: j=json.loads(s)
    except Exception: continue
    if j.get('type')=='assistant': continue
    for t in metinler(j):
        for m in re.finditer(r'<agent-message from="([a-z0-9]+)">\n(.*?)\n</agent-message>',t,re.S):
            k,g=m.groups()
            if k in AD and 'The report follows:' in g: son[AD[k]]=(j.get('timestamp','')[:19],g.split('The report follows:',1)[1])
D='/home/user/ofis---y-netimi/docs/devir/2.5.5-DEVAM/ana-yanit'; os.makedirs(D,exist_ok=True)
for ad,(t,g) in sorted(son.items(),key=lambda x:x[1][0]):
    g='\n'.join(x[2:] if x.startswith('  ') else x for x in g.strip('\n').split('\n')).rstrip()+'\n'
    kisi=re.findall(r'(?<!\d)0?5\d{2} ?\d{3} ?\d{2} ?\d{2}(?!\d)|[\w.+-]+@[\w-]+\.\w+',g)
    open(f'{D}/{ad}.md','w',encoding='utf-8').write(f'<!-- {ad} ajanının ana oturuma gönderdiği son ileti, AYNEN ({t} UTC) -->\n\n{g}')
    print(t,ad,len(g),'satır',g.count('\n'),'kişisel?',kisi[:3])
print('iletisi bulunamayan:',sorted(set(AD.values())-set(son)))
