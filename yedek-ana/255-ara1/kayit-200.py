import os
K='/home/user/ofis---y-netimi/docs/devir/'; T=os.environ['T']
p='2.5.5-IS-LISTESI.md'; t=open(K+p,encoding='utf-8').read().rstrip('\n')
t+=f"""
- BM-255-DK-IADE-2 ({T} UTC 25.12.2026; rapor DEVAM/dk-iade-2-rapor.md): 9232e1cd3 → c4afc1595 farkında YÜKSEK / ORTA YOK. 61 hücre × üç yol = 183 cari (çek, Mahsup Et, taksitli kart, bağlı tahsilat, alıştan iade, silme, tutar düzeltme …): önceki kodun doğru verip yeni kodun bozduğu 0, devirli = devirsiz 183 / 183, baştan = sonradan 61 / 61; ekranda beş yürüyüş, cümle = kayıt 240 / 240. GİDER ÖDEMESİ AİLESİ KAPANDI.
  Test açığı (sonradan işaretlemenin geçen yılı okuması) hücre 18'e eklenen örnekle kapandı; o satırı kaldıran mutant kırmızı. Göz iki soru yazdı, ikisi de KURAL değil ZAMAN sorusu: (1) alıştan iadenin aynası (ödenmemiş alış, tam iade, sonra alınan para) ve taksitli satışta kart seçmeden alınan para — önceki kodda da aynen, dörder şart → BİLİNEN SINIR, düzeltmesi 2.5.6'nın listesine (S-255-39 = A'nın kuralıyla); (2) 2.5.4 ile devredilmiş dosyada Gider Ödemesi'nden önce Devri Yenile → sürüm belgesinin güncelleme bölümüne yazıldı.
- 2.5.6 LİSTESİNE: Gider Ödemesi'nde iade borcunun kalan sapmaları (iki iade ve art arda kutulu ödeme; iadeden önce kutusuz ödeme; alıştan iade; taksitli satışta kart seçmeden alınan para) — hakem sınavı (255-ara1/hakem) ölçüttür: bozulan 0 olmadan alınmaz.
"""
open(K+p,'w',encoding='utf-8').write(t+'\n'); print('yazıldı',T)
