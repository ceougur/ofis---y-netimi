# python3 farkli.py <yeni klasör> <önceki klasör>: yerli kurulmuş iki dosya arasındaki farklar
import json,sys
a,b=[json.load(open(d+'/O.json')) for d in sys.argv[1:3]]
o={x['no']:x for x in a['O']}; p={x['no']:x for x in b['O']}; n=0
for no in a['g1']:
    st=lambda c:[l.split(' RED')[0] for l in c['log']]
    if [(' OK' in l) for l in o[no]['log']]!=[(' OK' in l) for l in p[no]['log']]: print('kabul farkı',no,[ (x[:150],y[:150]) for x,y in zip(o[no]['log'],p[no]['log']) if (' OK' in x)!=(' OK' in y)][:2]); continue
    for g in ('g1','g3'):
        x,y=a[g][no],b[g][no]
        if any(x[k]!=y[k] for k in ('bakiye','gecikmis','kart','kuyruk')) or [z.split('=')[1] for z in x['fat']]!=[z.split('=')[1] for z in y['fat']]:
            n+=1; print(no,g,'YENİ',x['bakiye'],x['gecikmis'],x['kart'],[z.split('=')[1] for z in x['fat']],'\n      ÖNC',y['bakiye'],y['gecikmis'],y['kart'],[z.split('=')[1] for z in y['fat']]); break
print('fark',n)
