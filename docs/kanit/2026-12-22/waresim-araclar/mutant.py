# mutant.py <ad>: mutant kopyasında tek değişiklik yapar (önce kopya temizlenmiş olmalı)
import sys
S='client/assets/hof-doc-share.js'; D='client/assets/hof-documents.js'; R='server/routes/documents.mjs'
M={
'u1-arti-onunde-rakam':(S,'(?:(?<!\\d)\\+|','(?:\\+|',1),
'u2-bitisik-rakam':(S,'metin.matchAll(/(?<!\\d)(?:','metin.matchAll(/(?:',1),
'u3-kuba-yazisi':(S,'/^5\\d{9}$/.test(no) ? `+${no.slice(0, 2)} ${no.slice(2)}` : ','',1),
'u4-csp-her-sayfa':('server/lib/static.mjs','full === appPage ? APP_CSP : HTML_CSP','APP_CSP',1),
'u5-kullanicisiz-anahtar':(R,'kart-paylasim.${userId}.${tab}','kart-paylasim.${tab}',1),
'u6-korunan-onek':(R,'`kart-paylasim.','`whatsapp.paylasim.',1),
'u7-genis-istisna':('server/lib/license.mjs','document-share\\/fields$/','document-share/',1),
'e1-tiklama-sirasi':(D,'documents.filter(item => picked.has(item.id));','[...picked].map(id => documents.find(item => item.id === id)).filter(Boolean);',1),
'e2-gec-pasif':(S,'      hazir = null;\n      kopyalaDugmesi.disabled = acDugmesi.disabled = true;','      await null;\n      hazir = null;\n      kopyalaDugmesi.disabled = acDugmesi.disabled = true;',1),
'e3-eski-hazirlik':(S,'const eskimis = () => no !== sira;','const eskimis = () => kapandi;',1),
'e4-donuse-bakmayan':(S,'      if (!oldu) durum("Kopyalanamadı, yeniden basın.", true);\n      return oldu;','      return true;',1),
'e5-selfsiz-csp':('server/lib/http.mjs',"frame-src 'self' blob:","frame-src blob:",1),
'e6-gorunen-sekme':(S,'satir?.__hofSheet || satir?.__sheet','satir?.__sheet',1),
'e7-adli-sekme':(S,'phone=${no}`, "_blank")','phone=${no}`, "sohbet")',1),
'e8-kart-degisince':(D,'      picked.clear();\n      selectionChanged();\n    }\n    const ticket','      selectionChanged();\n    }\n    const ticket',1),
}
if len(sys.argv)<2: print(' '.join(M)); raise SystemExit
p,a,b,n=M[sys.argv[1]]; s=open(p,encoding='utf8',newline='').read()
assert s.count(a)==n,(sys.argv[1],s.count(a)); open(p,'w',encoding='utf8',newline='').write(s.replace(a,b))
