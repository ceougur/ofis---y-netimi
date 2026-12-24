import io,json,subprocess
K='/root/destek-ortam/ana-yk/zemin-z4/'
def oku(p): return io.open(K+p,encoding='utf-8',newline='').read()
def yaz(p,s): io.open(K+p,'w',encoding='utf-8',newline='').write(s)
# 1 gerileme.py
p='test/bagimsiz/muhasebe-surucu/gerileme.py'; s=oku(p)
a='KIMLIK = re.compile('
assert s.count(a)==1 and 'C6ON' not in s and '"mali"' not in s
ek='# Ç6-ÖN (2.5.2; 2.5.5 Z4\'te taşındı): sürücünün mali tablo okuması YENİ alanlarda (raporun `mali`\'si, kök `urun_kimlik`) — eski sürücüde yok; eski alanlar bunlarsız BİREBİR karşılaştırılır.\nATLA |= {"mali", "urun_kimlik", "defter_turu", "kalemsiz_iade"}\n'
i=s.index(a); print('gerileme önce:',repr(s[max(0,i-300):i])[-300:]); s=s[:i]+ek+s[i:]; yaz(p,s)
# 2 siniflama.json
p='test/bagimsiz/muhasebe-surucu/siniflama.json'; s=oku(p)
eski=subprocess.run(['git','-C',K,'show','575ebee66:'+p],capture_output=True,text=True).stdout
satir=[l.rstrip().rstrip(',') for l in eski.split('\n') if 'C6ON' in l]
assert len(satir)==7, len(satir)
d=json.loads(s); anah=[k for k,v in d.items() if isinstance(v,list)]; print('siniflama anahtarları',list(d.keys()),{k:len(d[k]) for k in anah})
son='}\n ]\n}'
assert s.rstrip().endswith(son.strip()) or s.rstrip().endswith('}\n ]\n}'), repr(s[-60:])
j=s.rstrip().rindex('}\n ]\n}')
s=s[:j]+'},\n'+',\n'.join(satir)+'\n ]\n}\n'
d2=json.loads(s); print({k:len(d2[k]) for k in anah}); yaz(p,s)
