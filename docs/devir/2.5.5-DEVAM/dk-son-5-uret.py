# dk-son-5: KDV payının son turu + Mutabakat uyarısının yazısı — tek bağımsız göz. Kurallar ve rapor bölümü dk-kdv-istem.txt'ten aynen (ad değişir).
import sys
D='/home/user/ofis---y-netimi/docs/devir/2.5.5-DEVAM/'
TABAN, UC = sys.argv[1], sys.argv[2]
e=open(D+'dk-kdv-istem.txt',encoding='utf-8').read()
kurallar=e[e.index('## Kurallar\n'):].replace('claude/ajan-255-dk-kdv','claude/ajan-255-dk-son-5').replace('dk-kdv-rapor.md','dk-son-5-rapor.md').replace('ANA YANIT en geç 60 dakikada','ANA YANIT en geç 45 dakikada').replace('ONCELIK=4','ONCELIK=5')
m=f"""Sen DestekOfis 2.5.5'te bağımsız DAR KONTROL incelemecisisin. İki KÜÇÜK farkı incelersin: (A) Değersiz Alacak'ta KDV payının üç düzeltmesi, (B) Mutabakat Testi uyarısının yazısı. Yalnız HATA ararsın; iddiaları GERÇEK programda çürütmeye çalışırsın.

## Kapsam (yalnız bu iki fark)
Kendi ağacın: `git fetch origin claude/ajan-255-deneme-ana`, `git reset --hard {UC}`, `git log --oneline -1` ile doğrula, `git sparse-checkout set --no-cone '/*' '!/docs/kanit/'`, `ln -s /home/user/ofis---y-netimi/node_modules node_modules` (`npm ci` YOK). Ağaç bütün 2.5.5 kodunu taşır; yalnız şu iki fark senin:
(A) `git diff 151fa3e44..46e427aef -- server client test`   (B) `git diff f1c49b805..05b38aaab -- server client test`
Önceki kod: (A) için 151fa3e44, (B) için f1c49b805 (ayrı kopyada). Yayındaki sürüm: etiket `v2.5.4` (`test/guvenilirlik/surumler.mjs` `bootVersion("v2.5.4", …)`).

## Kararlar
- S-MMI-5 = A (kullanıcı, onaylı metin): "Kutu varsayılan İŞARETSİZ; işaretlenince pay faturadan orantılı (değersiz tutar × faturanın KDV'si / KDV dahil toplamı), yalnız faturalı alacakta. … Borç Yaz / açılıştan doğan alacakta pay 0 (KDV beyan edilmemiş)."
- KULLANICI (24.12.2026, AYNEN): "Hatayı ve çıkış yolunu program söylüyor mu kullanıcıya" → (B) bu soruya yanıttır.
- KULLANICI (24.12.2026, AYNEN): "Bu üç durum bilinen sınır olarak kabul edilsin, zorlamak anlamsız" ('uç durum'): davalık müşteri + iadeli fatura + o faturaya kalanından fazla tahsilat + ardından kilit → BİLİNEN SINIR; bu sınıfta yeni hata ARAMA.
- BAŞ MİMAR KARARLARI (değerlendir): (1) yıl sonu devrinden önce de Değersiz yazılmış müşteride kalanın faturası kesin değilse pay HESAPLANMAZ, nedeni yazılır; kesin sayılan iki hâl: müşterinin tek şüpheli kaydı var, ya da bütün borçları aynı KDV oranında fatura. (2) Silinen Değersiz satırının payı sonradan başka satırda alındıysa satır geri yüklenmez, ne yapılacağı yazılır; faturaya sığıyorsa payıyla döner. (3) Tarih elle yazılırken ara tarihler sorulmaz.
  (4) (B) yalnız YAZIDIR: hiçbir denetimin sonucu, sayısı, rengi, kapının kabulü / reddi değişmez.

## Elle hesaplanmış hücreler (tutarlar TL)
| No | Adım | Beklenen | Önceki kod |
|---|---|---|---|
| 1 | 2026: A 5.000 + 1.000 (vade 15.11), B 5.000 + 500 (vade 20.11); aynı gün 6.000 ve 5.500 şüpheli; 10.12'de ikincisi kutusuz Değersiz; devir; 20.02.2027'de ilki 6.000 | pay yok, "Yıl sonu devrinden önce de Değersiz Alacak yazıldığı için…" | 583,33 |
| 2 | 1, ikisi de %20 | 1.000 | 1.000 (bozulmamalı) |
| 3 | 1'in faturaları, TEK kayıt 11.500; 10.12'de 6.000 kutulu; devir; 5.500 | 500 | 500 (bozulmamalı) |
| 4 | Tek kayıt 11.500; 5.500 kutulu → silinir → 5.500 kutulu → ilk satır geri yüklenir | 409, iki satırın payı değişmez | geri gelir: aynı 6.000'lik faturadan 1.833,34 |
| 5 | Fatura 5.000 + 1.000, kayıt 6.000; 3.000 kutulu → silinir → 3.000 kutulu → geri yüklenir | 500 ve 500 | aynı |
| 6 | Form: kutu işaretlenir, Tarih 180 ms / tuş yazılır | işaret durur; yalnız yazılan gün sorulur | işaret kalkar; 0002, 0020, 0202 yılları sorulur |
| 7 | Eski sürümden gelmiş bozuk Değersiz satırı (kalanı aşan) | Yönetim › Sistem kırmızı; müşterinin adı, satırın günü ve tutarı, ne yapmalı | yalnız denetimin adı |

## İddialar (her birine hüküm ver)
(K1) (A)'nın yeni "hesaplanmaz" kuralı, payın doğru hesaplanabildiği günlük bir işi susturmaz; sustuğu her durumda cümle doğrudur. Devirsiz dosyada, 2.5.4 ile devredilmiş dosyada (arşivin şeması eski), iki yıl üst üste devirde ve Devri Yenile'den sonra.
(K2) Devirden önce Değersiz yazılmış müşteride program YANLIŞ pay göstermez (tek kayıt, çok kayıt, taksitli fatura, iade, Borç Yaz, serbest meslek makbuzu karışımı).
(K3) Geri yükleme reddi yalnız payın ikinci kez alınacağı durumda çıkar; Silinenler'deki öbür öğelerin geri yüklenmesi değişmez; ret cümlesinin söylediği yol gerçekten çalışır.
(K4) Formda insan hızı: tarih, tutar ve kutu hangi sırayla yazılırsa yazılsın (Tab, Enter, takvimden seçme, yavaş ağ) kullanıcının işareti sessizce kaybolmaz; onayda görünen pay yazılan paydır.
(K5) (B)'de hiçbir denetimin sonucu değişmez; önceden yeşil dosya yeşil, sarı sarı, kırmızı kırmızı kalır. Yazan yol gerçekten uygulanınca uyarı kalkar. Cümlede iç kimlik, İngilizce sözcük, yanlış müşteri adı, çok uzun liste yoktur. Başka nedenli uyarıların (donmuş defter, Kasa açılışı, eski sürüm satırı, Kural Farkı fişi olan dosya) yazısı bozulmaz.
(K6) Mutabakat Testi ve Değersiz formu büyük dosyada fark edilir yavaşlamaz (en az 1 saniye VE en az %20 bulgudur).
(T1) Farktaki yeni testlerin dişi: hangi yanlış kodu geçirirlerdi?

## Bilinenler (bulgu sayma)
- Tek şüpheli kayıtta, kutusuz yazılmış ilk satır silinip devredildiyse kalanın faturası devirden okunur (iz kalmaz). Yıl aşan kısmi yazımda en çok 1 kuruş.
- 2.5.3 ve öncesiyle devredilmiş gerçek dosya YOKTUR; '2.5.4 ile devredilmiş dosya' GERÇEK sınıftır. Milisaniye farkı bulgu değildir.
- UÇ DURUM SÜZGECİ: her bulguda KAÇ ŞARTIN bir araya gelmesi gerektiğini yaz. Müşterinin borcu ve Kasa doğruysa, çıkış yolu varsa ve dört ya da daha çok seyrek şart gerekiyorsa 'BİLİNEN SINIR önerisi' diye işaretle.
İŞLEYİŞ SÜZGECİ (kullanıcı, AYNEN: "BİR ÖNERİ YADA YENİLİK YAPARKEN PROGRAMIN GENEL İŞLEŞİYİNİ BİLMEK GEREKİYOR AMA, BEN YAKALAYAMAM Kİ HER SEFERİNDE BÖYLE"): değişen her davranış için 'hangi günlük işi bozar ya da yanıltır?' sorusunu da yanıtla.
ANA OTURUM KOŞTU ya da KOŞUYOR (yeniden koşma): farktaki yeni testler ve önceki koddaki kırmızıları, komşu testler, tam `npm test`.

"""
open(D+'dk-son-5-istem.txt','w',encoding='utf-8').write(m+kurallar); print(len(m+kurallar))
