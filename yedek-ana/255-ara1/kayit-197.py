import os
K='/home/user/ofis---y-netimi/docs/devir/'; T=os.environ['T']
p='2.5.5-IS-LISTESI.md'; t=open(K+p,encoding='utf-8').read().rstrip('\n')
t+=f"""
- BM-255-IADE-TURU ({T} UTC 25.12.2026; S-255-39 = A turu): (1) afd22f5a7 iki hatayı kapattı, ama dar kontrol dk-iade-1 (rapor DEVAM/dk-iade-1-rapor.md) iki eksiğini buldu, ana oturum yeniden üretti: Y-1 GERİLEME — aradaki ödemenin iadeye giden payı boştaki paradan düşmüyor, geri verilmiş para yeniden borç sayılıyordu; Y-2 — devredilmiş dosyada SONRADAN işaretleme geçen yılı okumuyordu. İkisi dd73af69f'te kapandı (aynı kullanıcı izninin içinde: düzeltmenin düzeltmesi).
  (2) HAKEM SINAVI (yeni yöntem; betikler ana yedekte 255-ara1/hakem/): rastgele işlem dizileri programda ve programı görmeden yazılmış cari modelinde yürür, gider ve bakiye karşılaştırılır. 1.450 dizi: önceki kod (9232e1cd3) tohum 11'de 16 yerde ayrışıyordu, dd73af69f 3 yerde; dd73af69f'te bozulan dizi YOK, ayrışanların toplamı 32 (yüzde 2; hepsi iadeli ve altı ya da daha çok işlemli). İKİZ SINAV: 480 dizide devredilmiş dosya = devredilmemiş dosya, 480 / 480.
  (3) Kalıcı test: test/gider-hakem-255.test.mjs (60 dizi, iki dosya; beklenenler modelden; kusurlu ara sürümde 22, önceki kodda 30 kırmızı). Hücre 19 (dört alt hücre).
  (4) BİLİNEN SINIR (c4afc1595): iadeli kişide araya başka kayıtlar girmişse iade borcu seyrek de olsa eksik ya da fazla sayılabilir; form tutarı kaydetmeden önce söyler, her durumda işleyen yol kutusuz ödeme + Alacak Yaz. "Sadece Bakiyeyi Aktar" ile devredilmiş dosyada geçen yılın iade borcu alınan para sayılır.
  SONRAKİ SÜRÜM: makbuzda üç satıra da sığmayan adın '…' ile kesilmesi (dk-iade-1 D-1).
- BM-255-KAHIN-53 ({T} UTC): cari modelinin bütün senaryoları afd22f5a7 ile (UTC): 43.055 / 43.055 denetim, fark 0 (412 satır önceden yazılı bilinen sınır). Muhasebe modeli Gider Ödemesi + rastgele 25 senaryo: 1.535 satır aynı, sınıfsız fark 0.
"""
open(K+p,'w',encoding='utf-8').write(t+'\n'); print('yazıldı',T)
