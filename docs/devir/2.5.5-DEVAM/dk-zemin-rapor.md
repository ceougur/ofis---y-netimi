YÜKSEK bulgu YOK · ORTA bulgu VAR (2)

# Dar kontrol — ORTAK ZEMİN (t255-taban..f9bf72e01)

Betikler ve ham çıktı: /root/destek-ortam/dk-zemin/s1 … s11 (.mjs / .log), kapi.mjs. Eski kod = ace3aad17'nin gerçek kodu.

## ORTA-1 — Devri Yenile `devir_history`'yi işlemiyor (iddia 2'ye aykırı; bu farkta kullanıcıya görünmez, yazan paketle ortaya çıkar)
- Adımlar: 2.5.4 koduyla devredilmiş dosya (001, 002) yeni programda açılır → canlıya devrin kendi çalışma kimliğiyle iki satır konur → Devri Yenile, Aralık'a 11,00 TL tahsilat, Bitir = done, Mutabakat yeşil.
- Sonuç (s3): kayıt 002'de `devir-2026-b475c252`, canlıdaki iki satır hâlâ `devir-2026-a9fc65b1`; 001'de `devir-2026-04893718` ↔ `devir-2026-293adf6b`. Hiçbir denetim fark etmez.
- Yazan kod benzetimi (s6; yalnız kendi kopyamda, writeOpenings cari başına bir satır yazar): devir done (4 satır) → Yenile Bitir DURUR: 'Beklenmeyen Hata … Program bu durumu öngörmüyordu' (anahtar (account_id, year) dolu). Aşağıdaki tek satır eklenince Yenile done, 4 satır yeni çalışma kimliğiyle.
- Yer: server/lib/devir/renew.mjs:529 (önceki devrin satırlarını silen liste). Sütun `run_id` olduğu için `devir_run`'a bakan ortak yollar tabloyu görmez; `renewDevirDiff` de karşılaştırmaz.
- En küçük düzeltme: 4. adıma `del("devir_history", "DELETE FROM main.devir_history WHERE run_id = ?", oldRunId);`. Satır writeOpenings yerine budama aşamasında yazılacaksa ayrıca n'den kopya (renew.mjs:582 vat_invoice_openings örneği).
- Test açığı: goc69-255 yalnız iki budama işlevini sınar; satır varken Yenile / Geri Al / sıfırlama hiçbir testte yok.

## ORTA-2 — Gerçekten dolu diskte Devri Yenile hâlâ 'Beklenmeyen Hata' der (iddia 3'ün 'Diskte Yer Yok' cümlesi; DEVİR NEDEN DURDU). Eski kodda da aynı: bu fark o yolu kapatmamış
- Adımlar (s11; 60 MB'lık gerçek küçük disk, test kancası yok, veri ~1,3 MB): boş yer 0,1 / 0,6 / 1,3 / 2,7 MB → yeni kod 500 `yenile:beklenmeyen` 'Program bu durumu öngörmüyordu … yeniden deneyin' (eski kod aynı). 4 ve 7 MB → yeni kod 'Diskte Yer Yok' (eski kod 'Beklenmeyen Hata').
- Neden: server/routes/devir.mjs:1369 güvenlik yedeği, 1373'teki boş yer denetiminden ÖNCE alınır; yedek alınamayınca gelen hata disk hatası olarak tanınmaz (isDiskFull yakalamaz) ve durum kodu taşıdığı için günlüğe de yazılmaz.
- Yan etki: cümledeki 'var' sayısı yedekten SONRAKİ boş yerdir (4,0 MB boşken '0,68 MB var') ve her başarısız deneme bir kalıcı yedek daha bırakır (yer daha da azalır; eskide de öyle).
- Veri güvende: canlı, arşiv ve eski yedekler aynı, çalışma klasörü boş, şirket yazmaya açık.
- Hazır doğru ileti atılıyor: server/lib/devir/devir-backups.mjs:188 'Devir yedeği alınamadı: <neden> …' Türkçe cümlesini üretir; Yenile onu yok sayar, Devri Geri Al ise (server/routes/devir.mjs:1114) `yedek-alinamadi` ile gösterir.
- En küçük düzeltme: boş yer denetimini yedekten önceye almak (gereken yere yedeğin boyunu katarak) ya da yedek hatasını Geri Al'daki gibi kendi cümlesiyle göstermek. Test açığı: iki disk hücresi de kancayla (bosBayt, diskDolu) yapay hata üretir, yedek adımını sınamaz.

## DÜŞÜK-1 — Borç sırasına benzer üçüncü girdi yolu kancadan geçmez (iddia 6)
- server/routes/accounts.mjs:209 `withPosRefunds(obligationInput.withExtras({ lines }, …))` ham satırları verir; yalnız cari kartında POS İadesi satırının Kalan'ını hesaplar. Okuyarak bulundu; bugün kanca satırları aynen döndürdüğü için etkisi yok. Gider Ödemesi POS terminaline yazılamıyorsa ileride de etkisizdir; yazan paket bakmalı.

## İddialar
1. GÖÇ — DOĞRU. Devredilmemiş 2.5.4 dosyası 244 uç × 2 şirket fark 0; 2.5.4 ile devredilmiş dosya canlı 237 + arşiv 244 uç × 2 şirket fark 0 (yalnız iki hesap adı eşlenerek); 2.5.3 dosyası 2.5.4 kodu ↔ yeni kod fark 0. Donmuş 13 satır aynı. Yarım göç yeniden koşunca ve sıfırdan kurulan dosyada şema aynı. 2.5.4'ün aldığı yedek 001 ve 002'ye geri yüklendi: tek fark 'geri yüklendi' bildirimi / işlem geçmişi. Göç etmemiş 002'ye 6 eşzamanlı ilk istek: hepsi 200.
2. devir_history — YENİLE DIŞINDA DOĞRU (ORTA-1). Satır varken: ikinci yıl devri (2027) done, satır arşiv 2027'de, yeni yılda yok, sonuç 2.5.4'ünkiyle aynı; Geri Al sayımı 1 → 1; Geri Al sonrası dosya devredilmemiş hâliyle aynı; iki sıfırlamada kalan 0, Mutabakat yeşil.
3. DEVRİ YENİLE — sonuç DOĞRU, disk cümlesi EKSİK (ORTA-2). Aynı beş Aralık düzeltmesi iki sürümde: 237 + 245 uç × 2 şirket, fark yalnız kimlik / saat / işlem geçmişi. Eski yedekler bayt bayt aynı. Göç sırasında 9 gerçek süreç ölümü: kalan dosya açılışta silindi, yedek değişmedi, yeniden Yenile açıldı. Aynı anda ikinci Yenile 409; süre dolması güvenli; ikinci Yenile saklanan kaynaktan açıldı. 2.5.3 devri açılır, 2.5.2 devri 'Devir Kaynağı Eski Sürümde' ile durur.
4. HESAP ADLARI — DOĞRU. Ada göre eşleyen yer bulunmadı; dondurulmuş eski kural (ledger-rule-249) eski adları korur; 611 eşleştirme hedefi listesine girmez (yalnız 1–5 sınıfı).
5. GELİR TABLOSU — DOĞRU. 10 dönem × 7 durum × 2 defter türü: tutar farkı 0; kilit yok / fiş yok / kalan 0 / ters kayıt durumlarında birebir; kalan varken fişi içeren dönemler Bilanço'nun 681 satırını yazar (Bilanço'daki 255 Gelir Tablosu hesabı değildir).
6. BOŞ KANCA — davranış DOĞRU; üçüncü yol için DÜŞÜK-1. Süre ölçülmedi (ana oturumda).
7. TEST İŞİ — yanlış yeşil BULUNAMADI. 939 dosya = 470 + 469, ortak 0, depo listesiyle aynı; 17 bozuk kayıt düzeninin 15'i kırmızı; yeşil kalan ikisi: dört platformda da aynı sayıda az test (eski kapıda da öyle; dosya listesi yine denetlenir) ve zaten geçmiş 'p01' adlı fazladan kayıt. Komut satırı ~16.100 karakter (sınır 30.000). release.yml `npm test`'i bütün koşar.

## Baş mimar kararları (değerlendirme)
- BM-255-ZEMIN-1 (1), (2), (3) ve 'şema ≥ 68 yenilenir' kararı: davranış karara uyuyor, itirazım yok; (1)'in tamamlanması ORTA-1'e bağlı.

## Karar çelişkisi
GECMIS-KARARLAR, 2.4.4–2.5.3 iş listeleri ve kural kitabı (EK-1, 2, 2B, 3) anahtar sözcükle tarandı: çelişki bulunmadı. İlgili eski karar, docs/2.5.2-IS-LISTESI.md:252: "Windows'ta test dosyaları iki parçaya; Doğrulama Kapısı'nın 'aynı sayı' ve 'atlanan yok' denetimleri parçaların toplamıyla korunur" — uygulama toplam yerine parça parça denetler, daha sıkıdır.

## KULLANICIYA SORULMALI
Yok.

## SONRAKİ SÜRÜME
- Başarısız Yenile denemesinin bıraktığı kalıcı yedekler (eskide de var; ORTA-2 düzeltmesi sıra değişikliğiyle yapılırsa kapanır).

## DOĞRULANMADI
- 611'in / kancanın sonraki paketlerdeki davranışı.

## DENENMEYEN
- Gerçek Windows koşusu (bölünmüş test işi, Yenile'nin dosya işleri): CI yedek dalını koşmaz; ders 18 gereği ilk push'ta okunmalı.
- GitHub'da tek işin yeniden koşulması (aynı adlı kanıt dosyası). Ekrandan yürüyüş, PDF / Excel çıktıları, Mobil ve uzaktan görüntüleme.
- Kasa eksi, süren WhatsApp işi ya da düzeltme fişi olan dosyada Yenile; devredilmiş dosyada Kural Farkı Düzeltme Fişi'yle Gelir Tablosu; büyük dosyada süre; TZ=Europe/Istanbul. Yeni testlerin kendisi (ana oturum koşuyor).
