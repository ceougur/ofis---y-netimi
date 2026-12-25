import os
K='/home/user/ofis---y-netimi/docs/devir/'; T=os.environ['T']
p='2.5.5-IS-LISTESI.md'; t=open(K+p,encoding='utf-8').read().rstrip('\n')
t+=f"""
- BM-255-HIZ ({T} UTC 25.12.2026; boş makine, 100.000 hareketli dosya, yayındaki 2.5.4 = ace3aad17 ↔ 400441c28; iki tur, ikincisi ters sırada; çıktı /root/destek-ortam/255-hiz/son1 ve son1-ters): KABUL. Günlük ekranlar ve raporlarda 1 saniyeyi ve %20'yi birlikte aşan yavaşlama YOK. Gelir Tablosu, Bilanço, Büyük Defter bütçenin çok altında (≤ 0,05 sn). İlk turda eşiği aşan Mutabakat Testi (5,5 → 6,9 sn) ve Değersiz Alacak yazımı (5,4 → 6,5 sn) ters turda tekrar etmedi (7,2 → 7,6; 7,5 → 6,5): makine gürültüsü. YIL SONU DEVRİ iki turda da ≈ 15 sn uzun (iki turun en iyisi 55 → 70 sn), Devri Yenile'nin Bitir'i ≈ 15 sn (91 → 105 sn; %16): yılda bir, sürüm belgesinin bilinen sınırlarında zaten bu sayıyla. Nakit Akışı en büyük devredilmemiş dosyada 4,0 → 5,0 sn (eşiğin hemen altında).
- BM-255-S-ACILIS ({T} UTC): son adayın altı incelemecisi başladı (aday t255-aday; metinler DEVAM/ms-255-istem.txt, ux-255-istem.txt, s10-*-255-istem.txt); dallar claude/ajan-255-ms-255, -ux-255, -s10-para1, -s10-para2, -s10-ekran1, -s10-ekran2.
"""
open(K+p,'w',encoding='utf-8').write(t+'\n'); print('yazıldı',T)
