# KABUL BETİKLERİ — PAKET `para` (taban 4dc6c5185; 23.12.2026)
Koşu: `bash /root/destek-ortam/255-dalga1/kos.sh para <betik> [--bugun]`; sekizi de UTC ve Europe/Istanbul'da `--bugun` çıkış 0. Ortak parça `ortak-kabul.mjs`, devir hücreleri `hucreler-devir.mjs` (koşulmaz).
YÖNTEM SAPMASI: iş emirlerini kendi hesabımdan ÖNCE okudum (istem tersini istiyordu). Bu yüzden hücreler iş emrinin verisini kopyalamaz (tek istisna Ş4: kullanıcının kendi örneği); sayılar S2 ve kararlardan elle.
İkiz (devredilmemiş) dosya elle hesabımı bütün devir hücrelerinde doğruladı. İki elle hatam düzeldi: kasa toplamı (4.970 → 4.620, toplama hatası) ve D12 (S11'i atlamıştım; karardan düzeltildi).
Kart hücreleri için geçici kopyada para-3 §3.1, 3.2, 3.4, 3.5 kabaca uygulandı (silindi): 30 hücrenin 28'i yeşil; kalan ikisi V1, V3 (Ç1).

## ÇELİŞKİ
- Ç1 (para-1 §3.2-5 + §3.4 ↔ para-3 L19). Devirden önce Alacak Yaz / alışla kapanan taksit devirli dosyada 'Tahsil Edilen' görünür (V1: 150, V3: 130). para-1 taksit kapanışını TÜRSÜZ yazar ve olaysız caride geçmişi okumaz → L19 ("Alacak Yaz ile Kapanan 100") tutmaz. Cümle: "3.2-5'in taksit kapanışı türüyle yazılır (tahsilat, iade, Alacak Yaz, alış); geçmişi okunmayan caride de kartın göstergeleri bu türlerden kurulur."
- Ç2 (para-1 §9 ↔ S-255-8 "Devri Yenile düzeltir"). §9 eski kodla yazılmış iadenin kaydı "kendiliğinden düzelmez" der, Yenile'den sonrasını söylemez. D05-yenile Yenile'den sonra doğru sayıyı ister (0 yerine 250). Cümle: "Devri Yenile, yeni yıla taşıdığı iadelerin 'hangi taksiti kapattı' kaydını yeniden kurar." Yapılamıyorsa sınır olarak kullanıcıya yazılır.
- Ç3 (para-1 P30, §3.2-1 ↔ S11). 31.12 kilitliyken Aralık çeki Ocak'ta karşılıksız çıkarsa kapanış değişmez, tutar AYRI borçtur; P30 ayrı borcu "yanlış kod" gibi anlatır. Cümle: "Eş yalnız S11'in kilit kuralını uygulamak için bulunur: 250'lik çekte kart 50 + 300 kalır, 250 ayrı borçtur (Gecikmiş 300 / 600)."

## EKSİK
- E1. Ocak'ta (devirden önce) açığını aşan bağlı tahsilat, şüpheli kısmen başka faturadaysa DEVİR DURUYOR ('Devir Denetimi Tutmadı', 120). Ş3-önce-devirli. İş emri P25'te yalnız −200 / 500 yazar, durduğunu söylemez; §9'un sınırı Aralık tahsilatı içindir. Cümle: "P25'in 800'lük verisi tahsilat devirden önce ve sonra yazılarak devredilir; devir biter, 120 = 0, 128 = 300."
- E2. İkizin 31.12'sinin KİLİTLİ olduğu §5'te yazmıyor (S11 ve S-255-7 kilide bağlı). Cümle: "İkizde Dönem Kilidi 05.01'de 31.12.2026'ya konur."
- E3. para-1'de vade yazılmayan hücreler: P21 (fatura), P24, P25, P25b. Cümle: "Vadesi yazılmayan faturanın vadesi belge günüdür."

## BELİRSİZ
- B1. S-255-7, 2.5.4 ile devredilmiş (geçmişsiz) dosyada da geçerli mi? Devir satırında açık 550 yazılıdır, 750 reddedilir. Cümle: "Geçmişi olmayan devirli dosyada bugünkü 409 sürer; Devri Yenile'den sonra kabul edilir."
- B2. 2.5.4 ile devredilmiş dosyada Alacak Yaz payı 'Tahsil Edilen' mi kalır? Cümle: "Geçmişi olmayan dosyada göstergeler bugünkü gibi kalır (BİLİNEN SINIR), Kalan doğrudur."
- B3. Hareketsiz cariye geçmiş satırı yazılır mı ("her cari için")? Cümle: "≤K hareketi olmayan cariye satır yazılmaz." Betik ikisini de kabul eder.

## AYRIŞMA (iş emrinin "bugün" sayısı ↔ koştuğum)
- P21 §6'da "eski kodda KIRMIZI": aynı adımlarla bugün de TEK satır, 300 → gerileme bekçisi olmalı (L5 de yeşil).
- H14 "bugün 200": aynı adımlarla (400 / 200) iki devirden sonra 05.03.2028'de 400 okundu; Y9 da (450 / 150) bugün doğru. §2'deki ve §9'daki "400 yerine 200" bu ağaçta yeniden üretilemedi.

## KULLANICIYA SORULMALI — yok (Ç2 yapılamazsa sınır olarak gösterilir).
## DENENMEYEN
- Yeni davranış yalnız kart hücrelerinde (geçici kopya) yeşil görüldü; devir hücrelerinin yeşili yok, dayanak ikizdir. G2 ve G8 iş emrinin biçimine ('|' + base64, hata kodu) bağlıdır.
- para-1: P31 (yarıda kesilme), P33–P37 (Yenile'nin durma cümleleri), P38 / P40, 2.5.3 ile devredilmiş dosya, hız ve dosya boyu. para-2: H9, H10, H13, H17, ikinci yılda Devri Yenile. para-3: faturasız stok iadesi (L5, L10, L15), Kartı Kapat (L17), PDF / Excel.
- Şüpheli + kilit sınıfı 2.5.4'ten kalma dosyada koşulmadı (B1). Nakit Akışı ve 'Kapatılacak Fatura' listesinde satırsız kalem okunmadı. Windows koşulmadı.
