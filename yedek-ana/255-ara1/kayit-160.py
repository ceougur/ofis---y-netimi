import os
K='/home/user/ofis---y-netimi/docs/devir/'; T=os.environ['T']
p='2.5.5-IS-LISTESI.md'; t=open(K+p,encoding='utf-8').read().rstrip('\n')
def bir(a,b):
    global t
    assert t.count(a)==1,(t.count(a),a[:90]); t=t.replace(a,b)
bir('| `dk-son-4` (KDV payının dar kontrolü) ÇALIŞIYOR · hız |','| `dk-son-4` BİTTİ (2 YÜKSEK, 2 ORTA, 2 DÜŞÜK); düzeltmesi YAZILDI (dal claude/ajan-255-kdv-ana; birleşmedi, D BM-255-KDV-PAYI) · S-255-35 (iade; seyrek) SORULUYOR · bağımsız göz · hız |')
bir('## C. SORULAR\n',f'''## C. SORULAR
SORULACAK ({T} UTC 24.12.2026; `dk-son-4` O1; KDV kuralı, 5 dk yetkisi uygulanmaz; hiçbir işi durdurmaz):
  S-255-35 bir kısmı değersiz yazılmış faturadan mal geri gelirse. ÖRNEK (2.5.4 ve yeni kodda yürütüldü, `ek-tmp/suzgec/s10-iade.mjs`): faturada iki mal var, biri %20, biri %10 KDV'li, toplam 11.500 TL; 5.000 TL'si değersiz yazılıp KDV payı (652,17 TL) indirildi; sonra %20'lik mal geri geldi (6.000 TL). Program iadeyi alıyor, faturada 500 TL KDV kalıyor; 152,17 TL fazla indirilmiş oluyor, uyarı yok. Tek oranlı faturada ya da tamamı yazılmış alacakta olmaz (ikincisinde program zaten "önce Değersiz Alacak satırını silin" diyor). 2.5.4'te KDV payı hiç yoktu. A (ÖNERİ): böyle kalsın, çok seyrek; kılavuza bir cümle ("Değersiz yazdığınız faturadan mal geri gelirse önce Değersiz satırını silin, iadeyi girin, sonra yeniden yazın"); BİLİNEN SINIR. B: program iadeyi durdurup bunu kendisi söylesin (yaklaşık 1 saat iş ve kontrol; Değersiz satırının ayı kilitliyse iade o ay açılana kadar girilemez).
  ÇELİŞKİ DENETİMİ: S-MMI-5 = A (pay satır yazılırken hesaplanır, sonradan değişmez; iş emri §3.2), S-DKM2-2 = A (eksiye götüren iade ve iptal reddedilir) okundu; ikisi de bu alt durumu söylemiyor.
''')
t+=f"""
- BM-255-KDV-PAYI ({T} UTC 24.12.2026): `dk-son-4` BİTTİ (rapor dalı claude/ajan-255-dk-son-4, 49d2e63fd; ileti `ana-yanit/dk-son-4.md`). Ana oturumda kendi hücrelerimle ÜRETİLDİ (altısı da beklenen nedenle kırmızı). KÖK: pay, borç sırasının O ANKİ hâlinden okunuyordu; yazılmış satır ise payını yazıldığı günkü faturadan saklıyor, satır silinince ikisi ayrışıyor. DÜZELTME (f3fbcf325, dal claude/ajan-255-kdv-ana, tabanı `t255-birlesim-7`): pay, kaydın KENDİ borçlarından (borç sırasının kayıt dökümü, Değersiz satırları yazılmamış sayılarak) ve henüz yazılmamış kısımdan; yazılmış satır kendi dökümündeki faturadan düşer. Y1 (satır silinip yeniden yazılınca pay kayboluyor), Y2 (faturadan önce açılan kayda faturanın payı) ve S-255-34 (iki kayıt, farklı oran: 916,67 yerine 500) TEK kuralla kapandı. Kapalı kutunun iki cümlesi doğru nedeni söyler (payı önceki satırda alınmış · borç sonradan taksitlendirilmiş). DÜŞÜK bulgudan biri de alındı (sessiz kayıp): tutar insan hızıyla yeniden yazılırken kutunun işareti kalkmaz, alandan çıkınca karar verilir.
  KANIT: `degersiz-kdv-payi-255` 31 hücre, `-devir-255` 21 / 21 (2.5.4 ile devredilmiş dosya ve iki arşiv dahil); `dk-son-4`ün bağımsız modeli yeni kodda sıralı ve karışık (sil, geri yükle, ters kayıt sırası) fark 0, önceki kodda EKSİK PAY; devirli dosyada iki kayıt 500 / 1.000 ve 0 / 1.680 doğru; on iki ek tohum sırada.
  S-255-34 SORULMADI, cevabı eski kararda: hangi borcun hangi şüpheli kayıtta durduğu borç sırasının onaylı kuralıdır (M13; S-254-IKI-SUPHELI = A), pay "yalnız faturalı alacakta, faturadan" (S-MMI-5 = A). İş emrinin "kayıtlar payları vade sırasıyla tüketir" cümlesi ikinci bir sıra koyuyordu; BAŞ MİMAR KARARI: kalktı (kullanıcıya gösterilir). BİLİNEN SINIR: yıl aşan kısmi yazımda en çok 1 kuruş (iş emrinde yazılı) · iade (S-255-35).
  ÇELİŞKİ DENETİMİ: S-MMI-5 = A, S-254-IKI-SUPHELI = A, S270 = A, S-DKM2-2 = A, D BM-255-KDV-PAYI öncesi (4) (Mevcut Borç kartında pay 0) okundu; aykırı yok.

- BM-255-S33-KOMSU ({T} UTC): S-255-33'ün komşuları UTC'de 640 / 640 (`s33-k1`), İstanbul'da 209 (iki eski beklenti karara göre değişti). Ek deneme (`s9.mjs`, dokuz sıra): kilitten önce yazılmış 800'ün kilitten sonra 700'e, 600'e indirilmesi, gününün değişmesi, bağının kaldırılması, normal borçlu müşteri: hepsinde Mutabakat temiz; 600'den yeniden 800'e çıkarılamaz.
"""
open(K+p,'w',encoding='utf-8').write(t+'\n'); print('yazıldı',T)
