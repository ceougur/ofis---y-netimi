# Gider Ödemesi sırası — ana oturumun yeniden koşusu (02.01.2027)

Ağaç: ortak uç a4e689774 + `../deneme.patch` (ajan) + `ek.patch` (ana oturum). Biçim anahtarı: ajanın önerisi `GS_YOL=1 GS_TET=kutu`; SON BİÇİM `GS_YOL=1 GS_TET=genis+kutu+para+geri`.

1. Ajanın elle örnekleri ve sayıları yeniden üretildi (fark yok).
2. AJANIN ÖNERİSİNDE EKSİK (kabul edilmedi): ölçüsü "eskiden yeniye işaretlenmiş" sonucuydu; iki ödeme arasında borç doğduysa o sonucun kendisi yanlış. `soru.mjs` 136/3: 10.000 alınmış, 50.000 ödeme, 30.000 mal, 20.000 ödeme → bugün önce eskisi 0, önce yenisi −10.000 (doğru); öneri ikisini de 0 yapıyordu.
   Neden: eski ödemenin borca giden kısmı, yenisi ölçülürken alınan parayı kapatıyordu. Çare (`ek.patch`, borç sırasında tek koşul): ölçüm sırasında o kısım alınan paraya dokunmaz; ekranların kullandığı sıra değişmez.
3. Unutulan eski ödeme sonradan işaretli yazılınca da yeniden ölçülür (ajan bunu borcun tarihiyle birlikte ölçüp elemişti; tarih dışarıda bırakılınca elenme nedeni kalkıyor).
4. Silmede yalnız bu kuralın değiştirdiği ödeme eski hâline döner (tohum 33, dizi 274: her silmede yeniden ölçmek 0'ı 2.000 yapıyordu).
5. Denendi, elendi: eski ödemeyi TAM tutarıyla ölçmek (`tam`): yalnız alım yapılan kişide 59 / 59 doğru, ama hem alınan hem satılan kişide bağımsız modelden beş bakiyede ayrıldı.

Ölçüm tablosu: SÜREN KOŞU (tohum 31, 33, 51, 53, 56, 57); bitince buraya yazılır.
