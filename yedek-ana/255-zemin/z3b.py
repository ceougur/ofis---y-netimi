import io
P='/root/destek-ortam/ana-yk/zemin-255/test/guvenilirlik/defter-olgulari.mjs'
s=io.open(P,encoding='utf-8',newline='').read()
a="""  out = out.split('"Açılış ve Devir Bakiyeleri"').join('"500-AD"').split('"Sermaye"').join('"500-AD"');
  return out;
"""
assert s.count(a)==1
b="""  out = out.split('"Açılış ve Devir Bakiyeleri"').join('"500-AD"').split('"Sermaye"').join('"500-AD"');
  // 2.5.5 (S-MMI-3 = A, bilerek): 600 "Yurt İçi Satışlar", 602 "Diğer Gelirler (Taksitli Satış, Kayıt Tahsilatları)" — önceden "… (Stok)" ve "(Hizmet, …". Tutar ve kod değişmez.
  out = out.split("Yurt İçi Satışlar (Stok)").join("600-AD").split("Yurt İçi Satışlar").join("600-AD");
  out = out.split("Diğer Gelirler (Hizmet, Taksitli Satış, Kayıt Tahsilatları)").join("602-AD").split("Diğer Gelirler (Taksitli Satış, Kayıt Tahsilatları)").join("602-AD");
  return out;
"""
s=s.replace(a,b); io.open(P,'w',encoding='utf-8',newline='').write(s)
P='/root/destek-ortam/ana-yk/zemin-255/test/banka-210-altin.test.mjs'
s=io.open(P,encoding='utf-8',newline='').read()
a="// (defter-olgulari normDocumentNames), tutar ve kod birebir karşılaştırılır.\n"
assert s.count(a)==1
s=s.replace(a,a+"// 2.5.5 (S-MMI-3 = A, bilerek): 600 ve 602'nin adından \"(Stok)\" ve \"Hizmet\" çıktı; aynı belirteç, tutar ve kod birebir.\n")
io.open(P,'w',encoding='utf-8',newline='').write(s)
print('tamam')
