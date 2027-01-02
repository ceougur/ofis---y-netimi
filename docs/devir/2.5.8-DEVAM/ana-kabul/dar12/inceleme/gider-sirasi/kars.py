import json,sys
D=sys.argv[1];k=sys.argv[2];t=sys.argv[3]
Y,O,E=[json.load(open(f"{D}/{sys.argv[4] if len(sys.argv)>4 else 'r1'}-{k}-{t}-{a}.json")) for a in("birlesim3","rapor4","eski")]
s=lambda x:json.dumps(x.get('son'),sort_keys=True)
iz=lambda x:json.dumps(x.get('ikiz'),sort_keys=True)
n=dict(toplam=len(Y),ayni=0,duzelen=0,bozulan=0,ikisi_yanlis=0,ikiz_farkli=0,yeni_yanlis=0,onceki_yanlis=0,eski_yanlis=0,hata=0,sozY=0,sozO=0,sozE=0)
for y,o,e in zip(Y,O,E):
  if 'hata' in y or 'hata' in o or 'hata' in e: n['hata']+=1; print('HATA',str(y.get('hata'))[:90]); continue
  n['sozY']+=bool(y['soz']);n['sozO']+=bool(o['soz']);n['sozE']+=bool(e['soz'])
  if y['soz'] and not o['soz']: print('SÖZ YENİ',y['soz'],json.dumps(y['ad']))
  if y.get('fat')!=o.get('fat'): n['fatura_ayrilan']=n.get('fatura_ayrilan',0)+1; print('FATURA',y['i'],'Y',y['fat'],s(y),'Ö',o['fat'],s(o),'E',e['fat'],'ikiz',y['ikizFat'],iz(y),json.dumps(y['ad']))
  ref=iz(y); farkli=len({iz(y),iz(o),iz(e)})>1
  n['ikiz_farkli']+=farkli
  if farkli: print('İKİZ FARKI',y['i'],iz(y),iz(o),iz(e),json.dumps(y['ikizAd']))
  n['yeni_yanlis']+=s(y)!=ref;n['onceki_yanlis']+=s(o)!=ref;n['eski_yanlis']+=s(e)!=iz(e)
  if s(y)==s(o): n['ayni']+=1; continue
  c='duzelen' if s(y)==ref else 'bozulan' if s(o)==iz(o) else 'ikisi_yanlis'
  n[c]+=1
  if c!='duzelen': print(c,y['i'],'Y',s(y),'Ö',s(o),'E',s(e),'ikiz',ref,json.dumps(y['ad']))
print(n)
