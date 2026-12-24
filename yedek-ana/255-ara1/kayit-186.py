import os
K='/home/user/ofis---y-netimi/docs/devir/'; T=os.environ['T']
p='2.5.5-IS-LISTESI.md'; t=open(K+p,encoding='utf-8').read().rstrip('\n')
t+=f"""
- BM-255-DK-ALINAN ({T} UTC 24.12.2026; bağımsız göz `dk-alinan`, S-255-37 = A'nın kodu 84b0e6e35): 3 YÜKSEK, 2 ORTA, 1 DÜŞÜK; ana oturum yeniden üretti ve cari modeline de sordu. (B-1) işaretli ödemenin borca giden kısmı borcu değil alınan parayı kapatıyordu: 50.000 alınmış, 8.000 alış, her ay 20.000 maaş → 2.–4. ayda gider 12.000 (doğrusu 20.000). GERÇEK HATA; model de 20.000 diyor.
  (B-1b, ana oturum buldu) aynı kişi bize de borçluyken (satış 5.000, alış 8.000, ödeme 10.000) baştan işaretlenince 7.000, sonradan işaretlenince 2.000 gider; model 2.000. (B-2) bağsız tahsilatlı satışın iadesi 'alınan para' sayılıyordu (12.000 yerine 2.000). (B-3) aynı gün iki ödemenin ilki sonradan işaretlenince gider eksik.
  DÜZELTME (tur 1, aynı kök): işaretli ödeme sıraya işaretsizle aynı yerden girer, yalnız önce açık borçları, en son alınan parayı kapatır; gider de sıranın kendisinden ölçülür → baştan işaretli = sonradan işaretli (altı hâl). (B-4, B-6) Düzelt'in cümlesi yazılacak tutarı sunucudan alır; işaretsiz cümle artan avansı da söyler.
  (B-5) 'hep işaretli gelsin' carisinde alınan borcun geri ödemesi de işaretli gelir: DEĞİŞMEZ; ayarın adı ve S-255-37'nin sözü bunu söylüyor, cümle ne yazılacağını kaydetmeden gösteriyor, her ayın maaşı / kirası işaretsiz gelseydi gider her ay eksik kalırdı. Karşılığını Yaz listesi yalnız verilen avansı yazar: DEĞİŞMEZ.
  BİLİNEN SINIR (dört şart, bakiye aynı): devredilmiş dosyada İŞARETSİZ ödeme geçen yıl alınan paradan önce Alacak Yaz'ı kapatır; devredilmemişte en eskisini.
- BM-255-KAHIN-3 ({T} UTC): iki model ajanı (kodu görmeyen) başladı: `kb-4` (cari bakım 52: yalnız Gider Ödemesi) ve `mb-3` (muhasebe bakım 25: altı eski karar + Gider Ödemesi + stok birim fiyatı). Girdi `kahin-3-girdi.md` (248f0cc6c); metinler `kod-kb-4-istem.txt`, `kod-mb-3-istem.txt`.
- BM-255-MUH-DEVIR-2 ({T} UTC): devirli 130 senaryo DÜZELTİLMİŞ programla (34e084741, UTC, sürücü 10d): 15.973 satırdan 157'si farklı, 14 senaryoda (önce 47); iki devir hatası modelle artık AYNI. Kalanlar: S-255-38 (s214a, rastgele-1 / -2'nin birer reddi), ikinci devrin raporunda açık faturanın türü (dört senaryo), arşiv Gelir Tablosu'nda 770 / 770.90 dağılımı ve kalemsiz iade (bilinen sınıflar yeni raporlara uzatılacak), Excel kartı (araç), s150 (model).
- KÜÇÜK GÜVENLİK KONTROLÜ BİTTİ ({T} UTC): önemli bulgu yok; ayrıntı yalnız özel klasörde.
"""
open(K+p,'w',encoding='utf-8').write(t+'\n'); print('yazıldı',T)
