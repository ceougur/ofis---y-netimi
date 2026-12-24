p='/root/destek-ortam/ana-yk/aday9-255/docs/2.5.5-DEGISIKLIKLER.md'; t=open(p,encoding='utf-8').read()
def d(a,b):
    global t
    assert t.count(a)==1,(t.count(a),a[:90]); t=t.replace(a,b)
d('  Ödeme borcunuzu aşmıyorsa kutu görünmez. O kişinin size de borcu varsa (ör. ona sattığınız mal) o ayrı durur; ödemeniz yalnız sizin borcunuzu kapatır.\n',
  '  Ödeme borcunuzu aşmıyorsa kutu görünmez. O kişinin size de borcu varsa borcunuz aradaki farktır: ona 5.000 TL sattınız, ondan 8.000 TL aldınız, 10.000 TL ödediniz → 3.000 TL\'lik borcunuz kapanır,\n'
  '  7.000 TL gider yazılır, bakiye 0 olur. Bakiyesi zaten 0 olan cariye ödemenin tamamı gider yazılır.\n')
d('- Devredilmiş dosyada, geçen yıl hem para aldığınız hem borçlandığınız kişiye kutusuz ödeme önce o borcu kapatır; devredilmemiş dosyada en eski olanı. Bakiye aynıdır.\n',
  '- Devredilmiş dosyada, geçen yıl hem para aldığınız hem borçlandığınız kişiye kutusuz ödeme önce o borcu kapatır; devredilmemiş dosyada en eski olanı. Bakiye aynıdır.\n'
  '- Para aldığınız kişiye yazılmış Gider Ödemesi\'nin kapattığı borcun tarihini sonradan ödemeden sonraya alırsanız, sonraki ödemenin gideri o borç kadar eksik yazılır. Çözümü: ilk ödemenin Düzelt\n'
  '  penceresinde kutuyu kaldırıp kaydedin, sonra yeniden işaretleyin.\n'
  '- Taksite sayılmış çek yeni yılda karşılıksız çıkarsa, 2.5.4 ile ya da "Sadece Bakiyeyi Aktar" ile devredilmiş dosyada taksit kartının Kalan\'ı çek kadar eksik görünür; carinin borcu doğrudur.\n'
  '  2.5.4 ile devredilmişse Devri Yenile düzeltir; öbüründe tahsilatı taksit kartından değil cari kartından girin.\n'
  '- Önceki sürümden kalma bozuk Değersiz Alacak satırı aynı caride birden çoksa, Mutabakat Testi\'nin yazdığı "önce bu satırı silin" yolu işlemez; DestekOfis desteğine başvurun.\n')
open(p,'w',encoding='utf-8').write(t); print('tamam')
