import re,sys
def oku(p):
    r={}
    for l in open(p,encoding='utf8',errors='replace'):
        m=re.match(r'\s+(\S+) \[(UTC|Europe/Istanbul)\] öz denetim (\S+) · (.*?)\s+\(\d+ sn',l)
        if m: r[(m[1],m[2])]=m[3]+' · '+m[4]
    return r
a=oku('/root/destek-ortam/ana-yedek/yedek-ana/d3/p2b/surucu-muhasebe-UTC.out'); b=oku('/root/destek-ortam/254-kapi/son/out/surucu-muhasebe.out')
print(len(a),len(b))
print('yalnız eski',sorted(set(a)-set(b))[:20]); print('yalnız yeni',sorted(set(b)-set(a))[:20])
n=0
for k in sorted(b):
    if k in a and a[k]!=b[k]:
        n+=1
        if k[1]=='UTC': print(k[0]); print('   2.5.3:',a[k][:260]); print('   2.5.4:',b[k][:260])
print('farklı koşu',n)
