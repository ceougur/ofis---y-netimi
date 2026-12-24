import os,shutil,subprocess
K='/home/user/ofis---y-netimi/docs/devir/'; T=os.environ['T']
p='2.5.5-IS-LISTESI.md'; t=open(K+p,encoding='utf-8').read().rstrip('\n')
t+=f"""
- BM-255-GOZLER-3-SONUC ({T} UTC 24.12.2026): beş göz BİTTİ (iletileri `ana-yanit/`). YÜKSEK yalnız dk-alinan'da (üçü de düzeldi). TEK düzeltme turu, commit baf1a93ed; birleşik ağaç a3a095fce (cari modeli bakım 52 ve devri gerçekten uygulayan araç dahil), dal claude/ajan-255-aday-ana.
  DÜZELTİLEN: (a) Gider Ödemesi sırası ve ölçüsü (BM-255-DK-ALINAN). (b) Makbuz ve Taksit Ekstresi Alacak Yaz / alışla kapananı yazar (dk-para3-hesap O-1 = dk-para3-ekran 1). (c) + Tahsilat ipucu; sürüm belgesinin 590 TL'lik örneği. (d) Açılış Eşleştirme ile 570'e alınmış geçmiş yıl kârı ikinci devirde yeniden aktarılmaz (dk-para2 B-1; iş emrinin sınırı böyleydi, kod yalnız programda yazılmayan fiş türüne bakıyordu).
  (e) Mutabakat Testi yazısı: aynı satır iki kez sayılmaz; birden çok caride tek tek düzeltme reddedildiğinden destek yolu yazılır (dk-son-6 ORTA-1, -2; kapı DEĞİŞMEDİ). (f) İki yıl taşınan fatura devir raporunda fatura sayılır (muhasebe modelinin bulgusu; s134, s234, s234t, s238 artık fark 0).
  ZATEN DÜZELMİŞ: ciro edilmiş çekin karşılıksızı (dk-para2 E1; 34e084741). KANIT: cari modeli ↔ program Gider Ödemesi senaryoları iki saat diliminde 1.043 / 1.043 (gp08–gp14 koddan önce, elle); `gider-alinan-para-255` 14 / 14, eski kodda 6 kırmızı (beklenen neden), dört bozulmuş kod yakalandı (beşincisi eşdeğer); komşular 264 / 264; İKİNCİ devir ve Gider Ödemesi muhasebe senaryoları 1.446 / 1.446.
  BİLİNEN SINIR (uç durum süzgeci; hepsi borç / Kasa doğru): aynı Alacak Yaz iki kartta (dk-para3-hesap O-2, dört şart; basit düzeltmesi başka bir seyrek hâli bozuyor, denendi ve geri alındı), D-1, D-2, S-5; dk-para2 B-2 ve B-3 (en erken 2028); dk-son-6 D1–D4; devredilmiş dosyada kutusuz ödemenin sırası.
  2.5.6'YA: dk-para3-hesap S-1 (ÖNCELİKLİ: bir fatura iki Mevcut Borç kartına bölünüp ilk kartı aşan iade alınınca vadesi gelmeden Gecikmiş görünüyor; 2.5.4'te de var), S-2, S-3, S-4, S-6; dk-para2 B-2; kapının azalan sapmayı reddetmesi; Yenile oturumunda aynı faturanın iki kez listelenmesi.
  SORULMADI (iki kararın sözüne uyuyor): B-5 'hep işaretli' (yukarıda); aynı gün Borç Yaz + işaretli ödeme (kb-4'ün sorusu): eski olan önce kapanır (S98 = A), program böyle.
- BM-255-TAM-TEST-6 ({T} UTC): tam `npm test`, İstanbul saati, a3a095fce BAŞLADI 22:02 (`para254-tmp/kapi/a10-ist`; üç parça yan yana).
"""
open(K+p,'w',encoding='utf-8').write(t+'\n'); print('yazıldı',T)
