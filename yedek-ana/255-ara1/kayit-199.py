import os
K='/home/user/ofis---y-netimi/docs/devir/'; T=os.environ['T']
p='2.5.5-IS-LISTESI.md'; t=open(K+p,encoding='utf-8').read().rstrip('\n')
t+=f"""
- BM-255-MUH-BITTI ({T} UTC 25.12.2026; kullanıcı 24.12.2026, AYNEN: "Muhasebe modelinde 2.5.3'ten beri bilinen birkaç farkıda haller" → BİTTİ): son program (c4afc1595) ile son model (bakım 26, araç 10h) 334 senaryonun TAMAMI, Europe/Istanbul: 19.571 satır aynı; sınıfsız fark 0, program hatası (P) 0, model hatası (K) 0, sınıfsız red 0, koşu hatası 0. (UTC'de 308 ana senaryo önceki programla, 25 Gider Ödemesi + rastgele senaryo afd22f5a7 ile: sınıfsız 0.)
  KARŞILAŞTIRILMAYAN SATIRLAR (ders 62): 217 satırda programda okunacak uç ya da eşleme yok (163'ü açık kalemler görünümü — cari modeli o kalemleri ayrıca karşılaştırır; 34'ü yeni yıl raporu; 12'si Gider Ödemesi bilgisi) · 429 satır ölçülemez: modelin iadesi miktarsız olduğu için stok değeri ve ona bağlı toplamlar (≈ 300), eski sürüm verisiyle girilen kayıtlar, geçmiş güne bakan raporlar · 11 satırda model bilerek susar · 61 satır açıklanmış fark: 28 devirde Alacak Yaz'ın satırı (modelin sunumu, sonraki kâhin bakımı), 16 devir ön izlemesinin taksit dağılımı, 10 S-255-38, 4 ay bugün bitiyor, 2 kilit ileri-geri-ileri, 1 fazladan bilgi satırı.
"""
open(K+p,'w',encoding='utf-8').write(t+'\n'); print('yazıldı',T)
