import json,os
D='test/bagimsiz/cari/senaryolar/'
N={
'k40-02':[('k1','FAB2',30000,0),('k1','FAB3',30000,0)],'k40-03':[('k1','FAB2',30000,0),('k1','FAB3',30000,0)],'k40-04':[('k1','FAB2',30000,0),('k1','FAB3',30000,0)],
'k42-01':[('k2','FLB3',30000,0)],'k42-04':[('k1','FAB2',30000,0),('k1','FAB4',15000,0)],'d82-':[('k1','TFP',90000,60000)]}
for i in range(9,15): N['k40-%02d'%i]=[('k1','FUB2',30000,0)]
EK={
'k40-A':" · Bakım 47 (KARARLAR §59 Y47-1; KULLANICI 22.12.2026 — KS41-3 = A GERİ ALINDI, bakım 42'nin 300'ü geçersiz): kart seçilmeden alınmış 300 t1'i kapatmış sayılmaz → açık t2 + t3 600 + t1 300 küçülür: FAB2 / FAB3 kendi kart Toplam 300 → 0; serbest 300 (10.12) D'ye / avansa gider → Kalan 0, bakiye, gecikmiş, D ve iade açıkları AYNEN. Ders 59: geri alınan kural (499) Toplam 300 → kırmızı; fazla artık yok → 475 ve 487 burada AYIRMAZ (k47-01 XL, k42-04 AB5 tutar).",
'k40-B':" · Bakım 47 (KARARLAR §59 Y47-3; KULLANICI 22.12.2026 — KS41-3 = A GERİ ALINDI): kilit kalkınca kart kayıttan (t2 + t3 600) küçülür, kaydın dışındaki artan 300 da kart seçilmeden alınmış parayla kapanmış t1'i karttan çıkarır → UB2 kendi kart Toplam 300 → 0 (yukarıdaki 'UB2 300 / 0' bakım 40'ın sayısıdır); Kalan 0, bakiye 700, gecikmiş 700, D 700 AYNEN (serbest 300 D'ye). UK2 / UK3 / UK4 (1 adet iade — artan yok) AYNEN. Ders 59: artanı kartı küçültmeyen (500) Toplam 300 → kırmızı.",
'k42-01':" · Bakım 47 (KARARLAR §59 Y47-3; KULLANICI 22.12.2026 — KS41-3 = A GERİ ALINDI): k2'de kayıttan (600) sonra kalan artan 300 kart seçilmeden alınmış parayla kapanmış t1'i de karttan çıkarır → FLB3 Toplam 300 → 0; serbest 300 (10.12) D 200'ü kapatır, 100 avans → bakiye −100, gecikmiş 0, iade açık 0 AYNEN; k1 / k3 (kilitli) 900 AYNEN. Ders 59: 500 k2 Toplam 300 → kırmızı; 483 artık burada AYIRMAZ (kilit kalkınca fazla yok) → k47-01 XK k4.",
'd82-':" · Bakım 47 (KARARLAR §59 Y47-1; KULLANICI 22.12.2026 — KS41-3 = A GERİ ALINDI): P'de kart seçilmeden alınmış 950 taksitleri kapatmış sayılmaz → iade 300 t1'i karttan çıkarır: TFP kendi kart Toplam 900 → 600; serbest 950 → t2 + t3 600, 350 avans → bakiye −350, gecikmiş 0, TFP / SIP açık 0 AYNEN. R (iade kilit VARKEN, kilit duruyor) AYNEN. Ders 59: geri alınan kural (499) TFP 900 → kırmızı; 475 artık SIP'te AYIRMAZ → k47-01 XL.",
'k41-08':" · Bakım 47 (KARARLAR §59 Y47-3): sayılar AYNEN; kilitsiz plan da artık Toplam 0 verdiği için 476'yı burada AYIRMAZ → 476'nın ayırıcısı k47-01 XP k5 (gecikmiş).",
}
K4204=("2.5.3 bakım 47 (KARARLAR §59 Y47-1 / Y47-2; KULLANICI 22.12.2026 'Önerini uygula, kuralı geri al' — bakım 42'nin KS41-3 = A kuralı ve bu senaryonun ADI artık yalnız tarihçe): kilit YOKKEN yazılan iade taksitli faturanın kendi kartını iade tutarı kadar küçültür; "
"kart SEÇİLMEDEN alınmış para taksiti kapatmış sayılmaz (serbest kalır: carinin öbür açık borcuna, yoksa avansına), KARTTAN alınmış para kartta kalır. Kurgu: F 01.12.2026 900 (3 adet × 300; t1 01.02, t2 01.03, t3 01.04.2027); Dönem Kilidi YOK; iade 10.01.2027 F'ye bağlı. "
"Beklenenler ELLE (kâhin koşulmadan). AB2 = KS41-3'ün kendi örneği: 10.12 serbest 300; D 1.000 (11.12); 10.01 tam iade 900 → açık t2 + t3 600 + serbest parayla kapanmış t1 300 küçülür → Toplam 0 (bakım 42: 300), Kalan 0; serbest 300 D'ye → D 700; bakiye 1.000 + 900 − 300 − 900 = 700; "
"02.02 gecikmiş 700 (D); F açık 0; iade açık 0. AB4 (kısmen ödenmiş taksit): 10.12 serbest 150 → t1'in yarısı; tam iade → açık 750 + serbest 150 = 900 küçülür → Toplam 0 (bakım 42: 150), Kalan 0; serbest 150 D'ye → bakiye 1.000 + 900 − 150 − 900 = 850; D açık 850; gecikmiş 850. "
"AB5 (karttan alınmış para — DEĞİŞMEDİ): 10.12 KENDİ kartına 300 → t1; tam iade → açık 600 küçülür, t1 kartta kalır → Toplam 300, Kalan 0; aşan 300 avans → D 700; bakiye 700; gecikmiş 700. Kasa 300 + 150 + 300 = 750. Bugün 02.02 = t1 vadesinin ertesi günü. "
"DERS 59 — hangi yanlış kod bu testi geçerdi? Geri alınan kural (499) Toplam AB2 300 / AB4 150 → kırmızı; karttan alınmış parayı da çıkaran (487) AB5 Toplam 0 → kırmızı; küçülmenin fazlasını kaybeden (466) AB5 D 1.000 → kırmızı. Ayırt edemediği: bakiye, gecikmiş ve Kalan iade anında iki kuralda AYNI — "
"yalnız Toplam ayırır (ödeme sonradan kalkınca ayrışırlar: k47-01); fazlayı iade belgesinde açık gösteren (475) AB5'te D fazlayı tükettiği için görünmez → k47-01 XL.")
say=0
for f in sorted(os.listdir(D)):
    p=D+f; t=open(p,encoding='utf8').read(); o=t
    for on,dg in N.items():
        if f.startswith(on):
            for k,fa,a,b in dg:
                key='"%s:kart:fatura:%s:toplam": '%(k,fa)
                assert t.count(key+str(a))==1,(f,key)
                t=t.replace(key+str(a),key+str(b)); say+=1
    e=None
    if f.startswith(('k40-02','k40-03','k40-04')): e=EK['k40-A']
    elif f[:6] in ['k40-%02d'%i for i in range(9,15)]: e=EK['k40-B']
    elif f.startswith(('k42-01','d82-','k41-08')): e=EK[f[:6] if f[0]=='k' else 'd82-']
    ac=json.loads(o)['aciklama']
    yeni=K4204 if f.startswith('k42-04') else (ac+e if e else None)
    if yeni:
        ea=json.dumps(ac,ensure_ascii=False); assert t.count(ea)==1,f
        t=t.replace(ea,json.dumps(yeni,ensure_ascii=False))
        dy=json.loads(o)['dayanak']; ed='"dayanak": '+json.dumps(dy,ensure_ascii=False); assert t.count(ed)==1,f
        t=t.replace(ed,'"dayanak": '+json.dumps(dy+"; §59 Y47-1 / Y47-3",ensure_ascii=False))
    if t!=o:
        json.loads(t); open(p,'w',encoding='utf8').write(t); print(f)
print(say,'anahtar')
