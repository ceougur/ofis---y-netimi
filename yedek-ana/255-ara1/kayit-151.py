import os
K='/home/user/ofis---y-netimi/docs/devir/'; T=os.environ['T']
oku=lambda p: open(K+p,encoding='utf-8').read()
def yaz(p,t): open(K+p,'w',encoding='utf-8').write(t)
p='2.5.5-IS-LISTESI.md'; t=oku(p).rstrip('\n')
a='## C. SORULAR\n'
assert t.count(a)==1
t=t.replace(a,a+f"""SORULACAK ({T} UTC 24.12.2026; FREN SORUSU: `para` düzeltme hakkını kullandı, bağımsız göz aynı konuda bir yan etki daha buldu; yanıt BEKLENİR, 5 dk yetkisi uygulanmaz):
  S-255-32 davalık müşteride yanlış Mutabakat uyarısı. ÖRNEK (2.5.4'ün gerçek koduyla yazılıp yeni kodda açıldı): müşterinin 500 TL'lik eski borcu davalık, 1.000 TL'lik faturasından 400 TL iade edilmiş; 14 Ocak'ta 800 TL alınıp hepsi o faturaya yazılmış; 20 Ocak'ta 31 Aralık kilitlenmiş; 21 Ocak'ta Şüpheliden Çıkar denmiş. 2.5.4'te Mutabakat Testi temiz; 2.5.5'te borç aynı ve doğru (300 TL), ama Mutabakat Testi boş yere kırmızı. A (ÖNERİ): düzeltilsin (aday hazır, dal claude/ajan-255-o5-ana, b681b83bf; birleşmedi). B: böyle kalsın (BİLİNEN SINIR). S-255-7'nin düzeltmesi iki şıkta da KALIR: aynı sınıfta 2.5.4'ün kendisi çok daha sık kırmızıya düşüyor (Ocak'taki tahsilattan sonra 31 Aralık kilitlenince) ve o sırada başka müşterinin Şüpheliden Çıkar'ını da reddediyor.
""")
t+=f"""
- BM-255-KILIT-KESINTI (BULGU ve ADAY, {T} UTC 24.12.2026; `dk-son-3` O5, 09b52e1c6; ana oturumda yeniden üretildi, `ek-tmp/suzgec/o5.mjs`, on iki sıra): S-255-7'nin düzeltmesi (kilidin faturaya yazdırmadığı kısım davalık tutardan düşer) 2.5.4'te yazılmış iki sırada Mutabakat Testi'ni boş yere kırmızı yapıyor: (J) Ocak'ta tahsilat → 31.12 kilidi → Şüpheliden Çıkar; (F) kilit → Şüpheliden Çıkar / Değersiz → geriye tarihli tahsilat (yeni kod bu kaydı ayrıca reddediyor). Neden: 2.5.4 çıkarma tutarını kesintisiz hesapla yazmış, yeni kod kesintiyle okuyor. Para sayısı değişmiyor. DÜZELTMEYE DEĞER Mİ: rastgele üreteç (`o5-uretec.mjs`; dosyayı 2.5.4 yazar), 220 müşteri: 2.5.4'ün kendisi 17 kırmızı → yeni kod 16'sını düzeltiyor, 1'ini bozuyor; aday 0 bozuyor. ADAY (37 satır, tek dosya): kesinti, carinin YAZILI tutarlarıyla (çıkarma başlığı, Değersiz satırları) bağdaşmıyorsa o caride 2.5.4'ün hesabı kalır → 2.5.4'te tutan dosya tanım gereği kırmızıya dönemez. Kalıcı test 14 / 14; birleşik kodda beklenen nedenle kırmızı ("başlığı 500,00 TL, yevmiyedeki çıkarılan 300,00 TL"). DÖNGÜ FRENİ (2): yeni tur açılmadı, aday ayrı ağaçta; S-255-32'nin yanıtıyla birleşir ya da bırakılır. Birleşirse: bir tam test + bağımsız göz.
  ÇELİŞKİ DENETİMİ: S-255-7 = A, S-255-31 = A, S181 = B, S155 = A, S168 = B, S56 = A, S270 = A okundu; aykırı karar yok (yeni kural yok, yalnız yazılmış kaydın hangi hesapla okunacağı).
"""
yaz(p,t); print('yazıldı',T)
