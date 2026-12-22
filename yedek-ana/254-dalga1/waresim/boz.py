import sys
K='/root/destek-ortam/254-hazirlik/dalga1/waresim/kopya/'
B={1:[('server/lib/http.mjs','"form-action \'self\'",\n].join','"form-action \'self\'",\n  "frame-src blob:",\n].join')],
2:[('client/assets/hof-workspace.js','      openWhatsApp(number);\n    },\n  };','      window.open(`https://web.whatsapp.com/send?phone=${number}`, "hof-whatsapp");\n    },\n  };'),
   ('client/assets/hof-documents.js','const ids = documents.filter(item => picked.has(item.id)).map(item => item.id);','const ids = [...picked];')],
3:[('client/assets/hof-workspace.js','const digits = value.replace(/\\D/g, "");','const digits = value.replace(/\\D/g, "").slice(1);'),
   ('server/routes/documents.mjs','headers["x-frame-options"] = "SAMEORIGIN";','headers["x-frame-options"] = "DENY";')]}
B[4]=[('client/assets/hof-workspace.js','}).filter(value => value.length === 12))];','}).filter(value => value.length === 12))].slice(0, 1);'),('client/assets/hof-workspace.js','if (!/(telefon|tel\\b|gsm|cep)/i.test','if (!/(gsm|cep)/i.test')]
n=int(sys.argv[1]); geri=len(sys.argv)>2
for f,a,b in B[n]:
    s=open(K+f,encoding='utf-8',newline='').read(); x,y=(b,a) if geri else (a,b)
    assert s.count(x)==1,(f,s.count(x)); open(K+f,'w',encoding='utf-8',newline='').write(s.replace(x,y))
print('bozma',n,'geri alındı' if geri else 'uygulandı')
