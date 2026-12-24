# 2.5.5 kılavuz taslağını docs/kilavuz/DestekOfis-Kullanim-Kilavuzu.html'e işler (kaynak: docs/devir/2.5.5-DEVAM/taslak/KILAVUZ-taslak.md; metin parçaları oradan AYNEN okunur). Kullanım: python3 -I kilavuz-uygula.py <ağaç>
import re, sys
kok=sys.argv[1]; F=kok+'/docs/kilavuz/DestekOfis-Kullanim-Kilavuzu.html'
T=open('/home/user/ofis---y-netimi/docs/devir/2.5.5-DEVAM/taslak/KILAVUZ-taslak.md',encoding='utf-8').read()
h=open(F,encoding='utf-8').read(); ilk=h
def parca(baslangic):
    """Taslakta `baslangic` ile başlayan ilk html kod bloğu (AYNEN)."""
    for m in re.finditer(r'```html\n(.*?)\n```',T,re.S):
        if m.group(1).lstrip().startswith(baslangic): return m.group(1)
    raise SystemExit('taslakta yok: '+baslangic)
def bir(a,b):
    global h
    if h.count(a)!=1: raise SystemExit(f'{h.count(a)} kez: {a[:110]}')
    h=h.replace(a,b)
def satir(icerik):
    adaylar=[s for s in h.split('\n') if icerik in s]
    if len(adaylar)!=1: raise SystemExit(f'{len(adaylar)} satır: {icerik}')
    return adaylar[0]
def sonra(icerik,yeni): s=satir(icerik); bir(s+'\n',s+'\n'+yeni+'\n')
def once(icerik,yeni): s=satir(icerik); bir(s+'\n',yeni+'\n'+s+'\n')
def sona(icerik,ek,kapanis='</li>'): s=satir(icerik); assert s.endswith(kapanis),s[-40:]; bir(s,s[:-len(kapanis)]+ek+kapanis)
bir('Sürüm 2.5.4','Sürüm 2.5.5'); bir('DestekOfis 2.5.4 ·','DestekOfis 2.5.5 ·')
sonra('<li><b>İşlem Geçmişi</b> kartın altındadır.',parca('<li><b>Görüşme notu:'))
sonra('<b>Fatura Kartını Aç</b> / <b>Cariyi Aç</b>: kalemin kaynağını açar.',parca('<li><b>Karşılığını Yaz:</b> <b>Karşılığı Girilmedi</b>'))
bir('Taksit · Banka · Ana Defter · Kayıtlar · Ofis','Taksit · Banka · Mali Tablolar · Ana Defter · Kayıtlar · Ofis')
bir('<i>Komisyon Oranlarını Değiştirme</i>.</li>',parca('<i>Komisyon Oranlarını Değiştirme</i>, <i>POS')+'</li>')
sona('<li><b>Hareket girin:</b> kartta',' '+parca('Faturalı alım ve satışı Fatura').strip())
s=satir('<li>Faturasız gider ödemesi (kira vb.):'); bir(s+'\n','')
sonra("<li><b>Mükellef Sorgula:</b> VKN / TCKN'yi",parca('<li><b>Müşteriye indirim:'))
gider=parca('<h3>Gider Ödemesi (Kira')
a='  <li><b>Çekle ya da senetle ödüyorsanız</b>'; assert gider.count(a)==1
gider=gider.replace(a,'  <li><b>Ödünç verdiyseniz</b> kutuyu işaretlemeyin; kişinin türünü <i>Müşteri</i> seçin, o zaman hatırlatma listesine girer.</li>\n'+a)
bir('<h3>Ticari Şüpheli Alacaklar</h3>\n',gider+'\n<h3>Ticari Şüpheli Alacaklar</h3>\n')
bir('Değersiz alacağın KDV payını mali müşaviriniz elle kaydeder.',"Alacak KDV'li faturadan doğduysa ve elinizde mahkeme kararı ya da aciz vesikası varsa <b>KDV Payını İndirilecek KDV'ye Al</b>'ı işaretleyebilirsiniz; önce mali müşavirinize danışın.")
sonra('<li><b>Değersiz Alacak Yaz:</b> kesinleşmiş kayıpta',parca('<li><b>“Değersiz Alacak Var” sorusu'))
sonra('<li><b>Taksit numarası:</b> vade sırasına göredir',parca('<li><b>Taksitli faturanın tutarı'))
once('<li><b>Kritik seviye:</b> ürün bu miktara',parca('<li><b>Alış Fiyatı</b> son'))
sonra('<li><b>Yanlış işlem:</b> evrak kartındaki',parca('<li><b>Numara, banka ya da vade'))
sona('<li><b>Düzeltme:</b> kartta <b>Düzenle</b>',' '+parca('<i>Bu fatura siz bakarken').strip())
bir(satir('<li><b>Sonradan tahsilat / ödeme:</b>'),parca('<li><b>Sonradan tahsilat / ödeme'))
sonra('<li><b>İade:</b> kartta <b>İade</b>',parca('<li><b>Sil mi, İptal Et mi'))
sonra('<li><b>e-Faturada ölçü birimi:</b>',parca('<li><b>Belgenin görünümü'))
sona('<li><b>KDV İndirim Dönemi:</b> alış faturası',' '+parca("Yevmiye Defteri'nde KDV satırının").strip())
bir(satir('<li><b>Vade Takip:</b> vadesi olan'),parca('<li><b>Vade Takip:'))
bir(satir('<li><b>Ana Defter</b> (Tüm Raporlar içinde)'),parca('<li><b>Ana Defter</b>'))
bir(satir('<p>Her rapor <b>PDF</b> ve <b>Excel</b>'),parca('<p>Her rapor'))
sonra('Yetkiler → Raporlar → Finans Raporları</b> ile açılır.</p>',parca('<h3>Gelir Tablosu, Bilanço'))
once('<li><b>Taksitler:</b> <i>Taksit Kartları</i>',parca('<li><b>Kâr / zarar'))
bir('<b>Geri Yükle</b> eski yerine getirir.',parca('<b>Geri Yükle</b> eski yerine'))
sona('<li><b>Şirketler:</b> <b>Yönetim → Şirketler</b>',' '+parca('Kullanıcı <i>Şirket Yetkisi').strip())
sona('<li>Devirden önce: Ocak',' '+parca('İptal ettiğiniz yanlış fiyatlı').strip())
sona('<li><b>Ön Denetim</b>: devri durduran',' '+parca('<i>Karşılığı Girilmemiş Ödeme').strip())
sona('<li><b>Onay</b>: <b>Devri Başlat</b>',' '+parca('Yedek alınamazsa devir').strip())
bir("<b>Tahsilat Yeri</b>'ni seçin.","<b>Tahsilat Yeri</b>'ni seçin. "+parca('Kira gibi giderlerde').strip())
once('<tr><td>Kredi kartıyla ödeme banka bakiyesini düşürmedi</td>',parca('<tr><td>Kira ödedim'))
open(F,'w',encoding='utf-8').write(h)
print('satır',ilk.count('\n'),'→',h.count('\n'))
