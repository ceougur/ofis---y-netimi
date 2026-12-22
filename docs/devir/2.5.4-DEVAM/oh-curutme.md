# 2.5.4 — Ödeme Hatırlatma tasarımı: ÇÜRÜTME NOTU
Yalnız okuma; program, test, ölçüm KOŞULMADI. Kod: `/root/destek-ortam/ana-yk/son4`. Kısaltma: Q = server/lib/whatsapp/queue.mjs, A = server/routes/accounts.mjs, W = server/routes/whatsapp.mjs, T = docs/devir/C5C-ILKE-TASLAK.md.
Tasarım = docs/devir/2.5.4-DEVAM/oh-tasarim.md. "ÇIKARIM" yazan cümle koddan okunan adımların sonucudur, çalıştırılıp görülmedi.

## 1. DÜZELTİLMESİ GEREKENLER (önem sırasıyla)
1. **S-W21-3 = A çözümde yok, tasarım tersini yazıyor (yanlış sayı).** §2.4: "prepared_at dolu işin metni donuk kalır … T 5.2'ye uygun". Karar (2.5.1-DEVAM/c5c2-kararlar.md:16, :21): Meta'nın beklettiği iletinin
   2. denemesinden önce iş elle sayılmışsa şüpheli tutar iletide YER ALMAZ (250 / 200; 650 / 400 değil). Kod: Q:1777-1785 `prepared_at` doluysa eski değişkenleri aynen gönderir; "Meta Bekletti" yalnız durum ve süreyi değiştirir (Q:1951-1955).
   → iş elle sayıldığı anda hatırlatmanın hazır içeriği geçersiz sayılsın, gönderim anında yeniden hazırlansın; öbür 2. denemeler 5.2 ile donuk kalır.
2. **S23 = A için kod işi yok (çıkmaz).** Karar (docs/2.5.0-IS-LISTESI.md:1096-1097): bekleyen Yine de Gönder işi varken şüpheli kaydı açılır, kullanıcı YENİDEN basarsa bekleyen iş elle sayılır, yeni iş açılmaz, "Zaten Kuyrukta" uygulanmaz.
   Kod: `sendAnyway` (Q:941-953) → `createBatch` (Q:806) → yalnız Sonucu Belirsiz elemesi aşılır, "Zaten Kuyrukta" aşılmaz → istek geri döner; bekleyen iş de gönderim anında "Şüpheli Alacağı Var" ile atlanır (ÇIKARIM). Tasarım S23'ü yalnız numarayla anıyor.
   → `sendAnyway` hatırlatmada önce o işin bekleyen çocuğunu arasın; varsa o anki etiketleri ona yazıp dönsün.
3. **Elle seçim izi "Başarısızları Yeniden Dene"de kayboluyor.** T 6.1: "Devam Et ve aynı işin yeniden denemesi bu izi taşır"; T 5.3 (öneri A) bu düğmeyi de denetime sokar, "elle seçilmişse gider" der. Kod: `retryFailed` (Q:913-923) YENİ toplu iş açar, aynı elemeden geçer, yalnız dönem ve zincir taşır. "Yine de Ekle" ile gidip Başarısız olan kişi
   yeniden denemede "Şüpheli Alacağı Var" ile elenir. → aşılan etiketler başarısız işten yeni işe kopyalansın (S-W21-2: yalnız o etiketler). ("Aynı iş" sözü yeni açılan işi kapsıyor mu, metin açık değil; kapsamıyorsa BİLİNEN SINIR diye yazılsın.)
4. **Gönderim anındaki şüpheli denetimi yanlış alanı okuyabilir.** Tasarım yalnız "`detail().doubtful`" diyor. O özetin `count`'u KAPANMIŞ kayıtları da sayar (server/lib/bank/doubtful.mjs:971-985); toplu okuma ise yalnız kalanı olanı verir (:1001-1003).
   `count` okunursa şüphelisi tahsil edilmiş müşteri önizlemede "gider", gönderim anında "Atlandı" olur. → `openMinor > 0` yazılsın, hücre eklensin.
5. **"Aynen yeşil kalacak" listesinde yanlış dosya: `test/devir-p345e-matris-253.test.mjs`.** M74 / M75'te WhatsApp gecikmişi SAYIYLA yazılı: "2 2000" ve "2 1800" (:706, :711), devirli eşte "2 1000" / "2 800" (:707, :712); aynı satırda Gecikmiş Borç 1.500.
   W:145 yeni sayıya geçince dört beklenti de değişir → kırmızı. → "beklentisi değişecek" listesine alınsın; yeni beklenti elle hesaplansın (tutar 1.500; kalem sayısı ayrıca).
6. **Daha yeni bir kullanıcı kararıyla ilişkisi yazılmamış.** S-P1-FREN = A (21.12.2026; aynı test :696-697): "WhatsApp / Ödeme Hatırlatma'nın eski anlam gecikmişi kartın görünen dağılımını kullanır". Tasarım 27.11 kararlarını uyguluyor, bu cümle fiilen kalkıyor.
   Kodun yorumu "Ç5-C'ye kadar" diyor (A:333-336), yani çelişki değil geçici düzen; ama kullanıcıya bir satırla söylenmeli. Elle metinde "Sıradaki Taksit" kart dağılımında kalır (W:144), "Vadesi geçen" borç sırasından gelir: iki satır farklı hesaptan olur.
7. **"Alan yoksa hata verir" kimin için hata, yazılmamış (bozulan kullanım).** `plan()` cari okumasını try içinde yapar (Q ~:578-590), `eligibility`'yi dışında (Q:632) → tek kişide atılan hata 5.000 kişilik önizlemeyi düşürür (ÇIKARIM); gönderim anında iş "yerel erteleme"
   ile tekrar tekrar denenir (Q step catch). Alan ayrıca test kipinde (`legacyClosing`) hiç yok (server/routes/invoices.mjs:918). → kişi bazında açık neden ya da isteğin tamamı için tek açık ileti: biri seçilip yazılsın.
   (Hareketi olmayan cari tetiklemez: `ledgerLinesOf` her silinmemiş cariye satır açar, server/lib/account-lines.mjs:31-35.)
8. **Yine de Gönder penceresinde etiket adı küçük iş değil.** Pencere metni sabit (client/assets/hof-whatsapp-api.js:479); sunucunun 409 metni de sabit (Q:945); iş görünümünde etiket yok. S16 ve S-W21-1 adı istiyor. → sunucu o anki etiketleri ve güncel tutarı döndürsün; süreye yazılsın.
9. **Toplu şüpheli okuması ölçüsüz (ders 47).** "plan() başında" denmiş; `parties` verilmezse bütün şirketin ayırıcısı koşar (doubtful.mjs:996-1000) — Ekstre önizlemesinde ve tek kişilik Yine de Gönder'de bile.
   → yalnız hatırlatmada ve `{ parties: ids }` ile.
10. **Elle (wa.me) metin: soru yalnız tedarikçiyi kapsıyor.** `/whatsapp/targets` eleme yapmaz (W:128-170; yalnız istemiyor / pasif / numara). Yeni sayıyla icradaki ve söz vermiş kişinin elle ekstresinde de "Vadesi geçen" satırı çıkar. → Soru 3'e bu iki durum eklensin.
11. **K2 / K3 beklentisi iki yönlü değişir.** test/p1f-whatsapp-gecikmis-253: yalnız "gider" değil, elle metinde "Vadesi geçen satırı YOK" beklentisi de döner. Tasarım yalnız ilkini yazmış.

## 2. ATLANAN KOMŞULAR (arama: grep "inherit|retryFailed|createBatch|held|prepared_at" Q; "overdue" client/assets/hof-whatsapp*.js, server/routes/overview.mjs; "reminder" test)
- `retryFailed` ve zincir işleri (Q:913-923); "Meta Bekletti"nin iki girişi: anında yanıt (Q:1951) ve sonradan gelen bildirim (Q:2569-2598).
- KVKK silmesi ve 1 yıl dolumu (`eraseJobs` UPDATE listesi, Q ~:1003) ile devir arşivinin temizliği (server/lib/devir/apply.mjs:282): yeni sütun "Şüpheli / Söz" bilgisini kişiye bağlı bırakır → iki listeye de girmeli ya da kalma gerekçesi yazılmalı.
- Elle şablon: hof-whatsapp.js:27 metni "{Vadesi Geçen} vadesi geçmiş ödemeniz" → kayıt yoksa "yok vadesi geçmiş…" yazar; tedarikçiye satır yazılmazsa daha sık görülür (:40).
- Geri yüklenen yedekte ve devredilmiş yeni yılda (wa tabloları "aynen", apply.mjs:50) elle izli bekleyen iş.
- `test/whatsapp-dk8-g-ek-248`, `dk8-g-son-248`, `w3-saklama-250` (:401), `tur3-250` (:223) hatırlatmada Yine de Gönder kullanıyor: içerik devralma kalkınca KOŞULMALI (tasarım "aynen yeşil" diyor; doğrulanmadı).
- Devir ön denetim cümlesi (server/lib/devir/preflight.mjs:573) — tasarımın Soru 2'si doğru yakalamış.

## 3. KABUL HÜCRELERİ
Beklenenler karar metninden gelmiş; H2, H7, H8, H10, H15 iyi ayırıyor. Zayıf: H18 kalem sayısını karşılaştırmıyor; H12 "başka 200" için vade vermiyor; H13 üç ayrı neden için tek hücre; H20 eski sayıların aynı kaldığını gösterir, yeni hesabı ayırmaz.
EKSİK:
- E1 Meta Bekletti → 2. denemeden önce iş elle sayıldı → 250 / 200 (S-W21-3). Yanlış kod: donuk içerik → 650 / 400.
- E2 Bekleyen Yine de Gönder + şüpheli açıldı + yeniden basıldı → aynı iş, tek ileti, şüphesiz tutar (S23); basılmazsa Atlandı (S22).
- E3 Basmada şüphesiz tutar yok, gönderime kadar doğdu → gider (S29, S34).
- E4 Yine de Ekle ile Başarısız → Başarısızları Yeniden Dene → gider (T 6.1); arada YENİ etiket gelmişse Atlandı (S-W21-2).
- E5 Şüpheli kaydı tamamen tahsil / değersiz ile kapanmış müşteri → önizleme ve gönderim aynı: gider.
- E6 Elle seçilen şüphelide şüphesiz gecikmiş yok → "Gecikmiş Borç Yok" (S7-a).
- E7 Şüphesiz gecikmiş, şüpheli hariç net borçtan büyük olabilecek veri (elle Alacak kaydı) → net borçla sınırlı (S17); tasarım S17'yi anıyor, sınırı ayrıca denemiyor.
- E8 İki etiket birlikte (şüpheli + söz) Yine de Ekle → gider; tedarikçi + Yine de Ekle → gitmez.
- E9 Sözlü kişiye Yine de Gönder → gider, pencerede "Ödeme Sözü Var" (S-W21-1).
- E10 Hazırlanmış iş, elle sayılmamış, ara ödeme → donuk tutar (T 5.2) — E1'in karşıtı; ikisi birlikte olmadan "hep yeniden hazırla" diyen yanlış kod geçer.
- E11 Aynı telefonlu iki cari → iki ileti (T 9.1); iki şirkette aynı kişi.
- E12 Saat geri alınırsa (gün geri) aynı güne ikinci hatırlatma yok.
- E13 Geri yüklemeden / Devri Geri Al'dan sonra bugün almış kişi → "Daha Önce Gönderildi".
- E14 5.000 cari, şüpheli kullanılan dosyada önizleme: süre ve "olay döngüsü en çok" (ders 47); tasarım 2.000 kişi yazıyor.

## 4. ÇÜRÜTÜLEMEYENLER
- Kök neden: Q:145-150 yalnız kart taksitini okur; A:171-182 ve A:333-336 bunu doğrular. Doğru sayı iki okuma yolunda da hazır (A:97-101; A:365-379).
- `eligibility` (Q:541-550) türe, şüpheliye, söze bakmıyor; "yalnız tutarı değiştir" yaması tedarikçi avansını da yollar (server/lib/obligation-queue.mjs:2042-2049 avansı açık kalem sayar).
- Aynı gün ikinci ileti: dönem anahtarı cari + gün, kuyruk anahtarı günsüz (server/lib/whatsapp/donem.mjs `periodKeysOf`, `queueKeysOf`) — fatura eklenmesi bunu değiştirmez.
- Söz günü dahil (A:99 `>= day`), Gecikmiş Borç şüpheliyi düşüyor; devirde vade ve söz tarihi taşınıyor (server/lib/devir/plan.mjs:391-392, apply.mjs:566-584).
- Meta şablonunda ve aydınlatma metninde "taksit" yok (templates.mjs:54) → yeni şablon onayı gerekmez. {{5}} bütün bakiye.
- Devir süren gönderimi durdurmuyor (server/app.mjs:346-347), ön denetim durduracağını söylüyor: tasarım haklı.
- Son göç 68 (server/lib/migrations.mjs:1972). DAR yol S16 / S-W21-1 ile çelişir; TAM önerisi bu yüzden doğru.

## 5. GÖSTERİLEMEDİ / OKUNMADI
- Devirli dosyada KALEM SAYISI ("N kalem") devirsizle aynı mı — kod okuması yetmez; M74 / M75 koşulunca görülür. Kilitli dönemli ve iadeli kartta tutar: WhatsApp aynı alanı okuyacağı için cari kartıyla aynı çıkmalı (ÇIKARIM).
- "Alan yok" durumunun gerçek kullanımda oluştuğu bir yol bulunamadı (yalnız işlem içi okuma ve test kipi).
- 5.000 kişilik önizlemenin bugünkü ve sonraki süresi ölçülmedi. Mutabakat, WhatsApp kâhini koşulmadı. Q'nun defter (geri yükleme / saat geri alma) bölümü tam okunmadı; E12 ve E13 bu yüzden hücre olarak istendi.

## 6. SÜRE
2–2,5 gün iyimser. Sayılmayan işler: S23 ve S-W21-3 kodu, yeniden denemede iz, pencere için sunucu yanıtı, KVKK / arşiv sütunu, devir matrisinin yeni beklentileri, göç + şema + geri yükleme testleri, iki uçtan uca senaryo, elle koşulan WhatsApp kâhini,
kılavuz PDF. Tahmin (ölçüm değil): ~3–3,5 gün. Bu yüzden "hazırsa biner" kararı 2.5.4'te sıkışabilir.
Daha dar ama kararlara uygun yol bulunamadı: elle iz ile Yine de Gönder ayrılırsa S16 / S23 karşılanmaz. Ayrılabilecek tek parça bilgi satırları ("N cari yeni" gibi).

## ÖNERİ (kapsam dışı)
- "{Vadesi Geçen}" boşken elle şablon cümlesi düzgün kapansın ("yok vadesi geçmiş ödemeniz" çıkmasın).
- WhatsApp kâhini sürücüsü CI'ye alınsın.
