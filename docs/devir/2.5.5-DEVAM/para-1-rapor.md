ANA YANIT HAZIR: d7c98298b (09:05 UTC)

# para-1 raporu

ÖLÇÜM KAPISI: 6bcc7e036 (ana oturum koştu, geçti). İKİNCİ ÖLÇÜM HAZIR: ecf2080f3 (ana oturumda; sonucu bana bildirilmedi).
Taban t255-zemin = 822052f80.

## 1. Sonuç
Devredilmiş dosyada müşterinin borç sırası hiç devredilmemiş ikizininkiyle aynı: P40 (8 tohum, 504 cari, ikinci yıl devri dahil) fark 0; iş emrinin hücreleri iki dosyada elle hesaba eşit. Para / kapama kuralı değişmedi, kullanıcıya soru yok.
Baş mimardan iki beklenti kararı bekleniyor (bölüm 7): I12 / K14 ve devir-d4a7-bekleyen-sinifi 'Mahsup İki'. İkisinde de tutarlar doğru; test dosyalarına dokunulmadı, KIRMIZI duruyorlar.

## 2. Değişen gözlenebilir davranış
| Ekran | Önce | Sonra |
|---|---|---|
| Taksit kartı, cari kartı, Cari Listesi (devredilmiş dosya; 900 = 3 x 300, 300'ü 3. taksite yazılmış) | açık taksitler 2. ve 3.; Gecikmiş 20.02'de 0 | açık taksitler 1. ve 2.; Gecikmiş 300 (P01) |
| Aynı kart, 1. taksite Tahsilat | "Seçilen 1. taksit ödendi" (409) | kabul (P02) |
| Aynı kart penceresi, satırdaki tahsilat düğmesi | ödenmiş 3. taksitte var, açık 1. taksitte yok | açık 1. ve 2. taksitte (ekran görüntüsü P01-kart-devirli) |
| Yeni yılda yeniden açılan fatura (31.12'de kapalı) | bakiye ve Gecikmiş'te var; Açık Faturalar, Vade Takip, takvim, cari kartının hareketlerinde yok | hepsinde; cari kartında 0,00 TL satırı, "Vade 15.01.2027 · Kalan 300,00" (P23). Cari Ekstre PDF'ine girmez |
| Alacak Yaşlandırma, faturasız borç | devir satırının günü | asıl hareketin günü |
| Dönem kilidiyle faturadan kesilen tahsilat, şüpheli kayıt varken | 120 eksiye düşer, devir "Devir Denetimi Tutmadı" | 120 = 0, 128 = 300 (P24, P25) |
| Taksitlere bölünmemiş kalanı olan kart + bekleyen avans (devredilmemiş dosyada da) | bölünmemiş kalan gecikmiş görünür (P42: 150 / 50,150) | önce o kapanır (0 / 200,150) |
| Devirden önce Borçta Kalsın ile kapatılmış kartın şüpheli payı (2.5.4 ile devredilmiş dosyada Yenile'siz de) | Gecikmiş 50 (P48), 0 (P49) | 150, 150 |
| Devri Yenile: yeni yılda iptal edilmiş Ocak iadesi / karşılıksız çıkmış çek | faturanın iptalini durdurur | durdurmaz (P33, P34) |
| Devri Yenile: oturumda Kayıt Tarihi kesimden sonra taksit kartı | sessizce yeni yıla geçer | durur, kartın adıyla (P35) |
| Devri Yenile: yeni yıl iadesinin "hangi taksiti kapattı" kaydı | yanlış kayıt kalır (100 / 200) | yeniden kurulur (300; P27 / P16) |

Durma cümleleri (hepsi iletiDenetimi'nden geçer, test/devir-yenile-cumle-255):
| Neden | Önce | Sonra |
|---|---|---|
| taksit-tahsilati | bu kartı küçülten düzeltmeyi (iade / iptal) yapmadan ... · Bu iadeyi ya da iptali yeni yılda girin | bu kartın taksitlerini azaltan düzeltmeyi (iade, iptal, taksitleri yeniden dağıtma, kartı silme) yapmadan ... · Bu düzeltmeyi yeni yılda girin |
| aynı neden, açık oturum | bu kartı küçülten düzeltmeyi (iade / iptal) geri alın | bu kartın taksitlerini azaltan düzeltmeyi (iade, iptal, taksitleri yeniden dağıtma, kartı silme) geri alın |
| oturuma dönülen her neden | (kilitten söz etmez) | ek adım: "Dönem Kilidi yeniden 31.12.2026 gününde duruyor; şeritteki Dönem Kilidi'nden onu düzelteceğiniz günden bir gün öncesine alın" |
| tasinan-kalem | Düzeltme yeni yıla taşınan açık çek / senet kümesini değiştiriyor | Düzeltme yeni yıla taşınan kaydı değiştiriyor: “Cari ABC” carisinin 15.03.2027 vadeli 5.000,00 TL çeki (no 123456) · şüphelide: “Cari ABC” carisinin 10.12.2026 tarihli 900,00 TL şüpheli alacağı |
| k-sonrasi | ... 1 kayıt eklendi, değiştirildi ya da silindi | aynı cümle + ": “Cari ABC” carisinin 05.01.2027 tarihli 500,00 TL tahsilatı" (en çok 5, sonra "ve N kayıt daha") |
| degismez, şüphelideki fatura iptal / iade | Devir Denetimi Tutmadı ... destek ekibine iletin | Şüphelideki Tutar Borçtan Büyük Kaldı: “Cari Z4”: <no> (950,00 TL) iptal edildi; carinin borcu 410,00 TL, şüphelideki 1.000,00 TL. Adım: Oturumu Vazgeç ile kapatın; yeni yılda önce şüpheli alacağı azaltın, sonra bu faturanın iadesini girin |
| on-denetim / degismez + iadeli fatura | yalnız ilk neden | iki neden aynı listede (P36) |

## 3. Maddeler
| Madde | Yapılan | Test | Durum |
|---|---|---|---|
| 3.0a | kart kalemlerinin alt sırası S2 sırasıyla | kart-avans-sirasi-255 (17) | tamam |
| 3.0b | kapatılmış kartın şüpheli payı kartının gününde | kapali-kart-payi-255 (36) | tamam |
| 3.1-3.5 | devir geçmişi: yaz, gerekince oku, birleştir, geri çevir | devir-gecmis-255, devir-gecmis-rastgele-255 (P40) | tamam |
| açılış işi | işaret yalnız gösterilen sayı değişecekse; 100 binlik kopyada 1.166 -> 0 | P38, P40 | tamam; açılış süresi bende ÖLÇÜLMEDİ |
| 3.6 | yeniden açılan kalem bütün listelerde | P23 (11) | tamam |
| 3.7 | faturasız borcun yaşı asıl günden | P22, P23 | tamam |
| 3.8 | kilit kesiği en eski şüpheli kayıttan | P24, P25, P25b | tamam |
| 3.9 | taksit seçerek tahsilat + kart penceresinin satır düğmesi / önerisi | P02 ve "kart penceresi" | tamam |
| 3.10 a-f | Devri Yenile | P27, P29, P33-P36 | tamam |
| 3.11 | durma cümleleri | P37 | tamam |
| 5b | 9 mutant hücresi (d5-bos dahil) | devir-eski-yol-mutant-255 (7) | tamam |

Açılış işinin sayımı (100 bin satır, 1.484 cari, işçi doğrudan çağrıldı): `+` nedeni fatura durumu 1.060, fatura durumunun kalanı 106; sıra, kalem, vade, kalan, şüpheli, avans, kapsanan 0. Fatura durumu yalnız fatura ve iade kalemlerinde karşılaştırılıyor; devirle taşınan Mevcut Borç kartının payı devir kalemine yazılmıyor (2.5.4'teki gibi). Taksit kapanışları ölçüte girdi (P40 tohum 6). Hâlâ 0.
Yazım süresi kısaltılmadı: collectHistory 3,3 sn + writeHistory 14,9 sn (cari başına üç kuyruk koşusu, ölçütün kendisi); ucuz yol bulunmadı.

## 4. Eski kodda kırmızı, yeni kodda yeşil
Son kod 2bf8999d2 (b3799f87b yalnız rapor). Ham çıktı docs/kanit/2026-12-24/para-1-*.
| Koşu | Eski kod (822052f80) | Yeni, UTC | Yeni, Europe/Istanbul |
|---|---|---|---|
| beş yeni test dosyası | aşağıda | 135/135 | 135/135 |
| P40 (8 tohum) | 0/8, (a) 137 fark | 8/8 | 8/8 |
| matris-253 + iki-kart-254 | - | 124/125 (yalnız I12 / K14, bölüm 7) | 124/125 (aynı) |
| iş emrinin dar listesi (11 dosya) | - | 214/214 | 214/214 |
| kaynak tarayıcılar (5 dosya) | - | 79/79 | - |
| güvenilirlik (kısa) · mutabakat 1.500 işlem, tohum 3 · kâhin defter | - | 2/2 · 1/1 · 187/187 | - |
| kâhin cari | - | 37960/37960, fark 0, 616 bilinen sınır | - |
Eski kodda kırmızı nedenleri (gelen, beklenen):
- P01 0/0 · 0,300,300 (300 · 300,300,0) · P02 409 "Seçilen 1. taksit ödendi" · P03 0,200,300 (0,300,200) · P04 100,0,300 (0,100,300) · P05 200 · 0 (0 · 200) · P06 550 · 0/150/400 (400 · 150/0/400) · P10 100 · 0/0 (50 · 0/50) · P12 300 · 0,300,300 (600 · 300,300,0) · P13 50 (150) · P47 90 (30).
- P23: P05, P06, P10'da Vade Takip eski sayı; satırsız iki kalem takvimde 0 (300), cari kartında yok. P24, P25: "120 = -200,00", 409 "Normal cari hesaba işlenecek kısım", devirde "Devir Denetimi Tutmadı". P27: P48 50 (150); P49b 120/128 100/300 (150/250). P29, P32, P38: geçmiş yok.
- P33 409 "Bu faturanın 1 iade faturası var" · P34 "devir kalemini bağlı tutarın altına indiriyor" · P35 durmadı · P36 yalnız KDV nedeni · P37 beş hücre eski cümle. İlk koşuda bu dosyanın hücreleri iptal oldu (hazırlık adımı 409 aldı); eski kopyada hazırlık hataya dayanıklı yapılıp 0/9 ayrı ayrı okundu.
- 3.0a 8/17 (P42 150 · 50,150; beklenen 0 · 200,150) · 3.0b 24/36 (P48 50, P49 0, P48b 250, P49b 0, P50 200; beklenen 150, 150, 300, 150, 300).
- İş emrinin kırmızı beklediği P07 ve P16 eski kodda bu tabanda YEŞİL: P16'da yanlış olan taksit sayısı değil iadenin kaydı (P27'de 100 / 200, beklenen 300); P07'nin iş emrindeki 100 / 300'ü eski kodda üç koşuda da çıkmadı (nedeni araştırılmadı). İkisi gerileme bekçisi olarak kaldı.

## 5. DERS 59 ve mutantlar (kopyada, tek tek; eklenen satır bozuldu, test koşuldu, geri alındı)
| Mutant | Kırmızı hücre |
|---|---|
| havuz-biri-yeter · hareket-gunu-yok · fatura-payi-gunu-tasinmaz · en-eskiden-konur · vadeye-bakilmaz | kendi adını taşıyan hücre, 1'er |
| fold-vade-satirdan · fold-vade-yok · fold-sira-ters | ortak hücre, 1'er |
| d5-bos | tohumlu arama (tohum 255, 20.000 girdi; 9'unda fark), en küçük girdi: beklenen F2 150, kart 0 · mutant F2 100, kart 50 |
| kapatılmış kartın günü yok (3.0b) | P48, P49, P48b, P49b, P50 + birim: 6 |
| alt sıra S2 değil (3.0a) | 15 |
| taksit kapanışları okunmaz | P01, P02, P13, P38, P29, P27: 6 |
| kart değişikliği görülmez | P05, P06, P23 x 4, P27, cari kartı: 8 |
| devrin kendi kilidi sayılmaz | P30 |
| şüpheli kayıt okuma gerekçesi değil | P47 |
| eski yılın satış / alış netleşmesi bilinmez | P40: 8 tohumun 4'ü (hücrelerde yaşıyordu) |
| kilit kesiği yok (3.8) | P24 x 2, P25 x 3 |
| taksit geçmişi okunmaz (3.9) | P02 |
| yaşlandırma geçmişi yok (3.7) | P22, P23 SATIRSIZB |
| yeniden açılan kalem yok (3.6) | P23 SATIRSIZF |
Hücrelerin "yanlış kod ne verir" sayıları test/devir-gecmis-255'in `yanlis` alanında.

## 6. KOMŞULAR (git grep)
- `waitJob|devir/uygula`: 36 dosya · `DEVIR_TABLE_CLASSES|APPLY_RULES|LATEST_VERSION`: 54 · `doubtfulBefore|linkedShares|doubtful-normal-exceeds`: 18 · `iletiDenetimi|YENILE_ACIK`: 45. Devirli, şüpheli ve ileti olanlar koşuldu (78 test dosyası, bir kısmı dar listeyle ortak):
  - komsu-devir (19 dosya) 167/168: tek kırmızı 'Mahsup İki' (bölüm 7) · komsu-ileti (22) 174/174 · komsu-kuyruk (15) 244/244 · Yenile (13) 106/106 · şüpheli / yaşlandırma (9) 212/212.
- tyk-api-250 ve kasa-acilis-once-250 (S81, S56) AYNEN yeşil.
- ZEMİNİN BİLİNEN KIRMIZISI (hesap adı 600 / 602): acilis-isareti-246, goc-246-iade-bagi, banka-210-goc-zinciri, c6on-surum-sinif, c6on-bulgu1; koşmadım, dosyalara dokunmadım.

## 7. BAŞ MİMAR KARARI GEREKİYOR (iş emri 6: "bunun dışında bir beklenti değişecekse DUR ve rapor et"; test dosyaları değiştirilmedi)
1. test/iki-kart-devir-254 I12 / K14 (KIRMIZI): 1. Devri Yenile'den sonra kart taksitleri beklenen 0/100/100, gelen 20/100/100; bakiye 220, şüpheli 70 aynı. Eski beklentinin kendi açıklaması: "bağlı payın kalan 20'si carinin kalemidir, kartın taksitinde görünmez" (BİLİNEN SINIR). Yenile geçmişi yazınca sınır kapanıyor, kart bakiyeyle eşit. ÖNERİ: beklenti 20/100/100 yapılsın, sınır cümlesi kalksın.
2. test/devir-d4a7-bekleyen-sinifi 'Mahsup İki' (KIRMIZI): bakiye 550 ve Gecikmiş 400 aynı; Cari Listesi'nde gecikmiş KALEM SAYISI beklenen 1, gelen 2. Testin devredilmemiş dosyası kilitsiz, devir ise 31.12'yi kilitler. Aynı kayıtlar devredilmemiş dosyada 31.12 kilitliyken İKİ kodda da 2 veriyor (250 + 150; ayrı betikle koştum). Yani yeni davranış kilitli ikizle aynı. Sayaç dışında testin öbür karşılaştırmaları (belgeler, çekler) 9/9 yeşil (geçici kopyada). ÖNERİ: testin devredilmemiş dosyasında 31.12 kilitlensin.
KULLANICIYA SORULMALI: yok.

## 8. ALAN DIŞI
server/app.mjs, kanca satırı (cancelRenewInvoices): 3.10 (c) iadeyi programın kendi iptal işleviyle oturum kopyasında iptal eder; o işleve yalnız oturumun açık örneğinden ulaşılıyor. İki satır.

## 9. İŞ EMRİ EKSİK
- 3.9 yalnız sunucu reddini yazıyordu; kart penceresinin satır düğmesi ve önerdiği taksit de aynı tek açılış satırından okunuyordu, ekrandan 1. taksit seçilemiyordu. Aynı işlevle düzeltildi (routes/plans.mjs).
- 3.6'nın cari kartı satırı, 0,00 TL'lik fatura kalemlerini gizleyen süzgece takılıyordu; satır yalnız ekrandaki tabloya eklendi.

## 10. SONRAKİ SÜRÜME
- İki kez devreden açık fatura ikinci yılda Açık Faturalar'da belge numarasıyla değil "Borç Yaz" adıyla görünür; tutar, gün, vade doğru. 2.5.4'ün kodunda da böyle (iki kodda koştum). Neden plan.mjs itemText; iş emri fatura numarasını para-2'ye veriyor. K31j bu yüzden 2028 okumalarında fatura adını karşılaştırmıyor.
- P40'ın karşılaştırmadığı, iki kodda aynı üç köşe: kapanmış faturaya bağ (iş emri 9), devirden önce kapatılmış karta Taksit İadesi reddi, Mevcut Borç kartını yeni yıl iadesinin küçültmesi.
- (f) Kartın toplamı değişecekse iade kaydı aynen kalır; yalnız kilit 31.12 ya da sonrasındaysa kurulur.

## 11. DENENMEYEN / DOĞRULANMADI
- Açılış süresi, 3.6-3.9 ekranlarının 100 binlik veride önce / sonrası, olay döngüsü: ölçülmedi (ana oturumda). Kart penceresi artık devirle gelen kartta bir geçmiş satırı daha okur.
- Tam npm test, e2e yığını, Windows, komşu dosyaların tamamı, 5.000 x 2 mutabakat: koşulmadı ya da bitmedi (mutabakat 20 dakika sınırına takıldı, BELİRSİZ; yerine 1.500 işlem koştum). Devri Yenile'nin yeni cümleleri ekranda görülmedi, API yanıtından okundu.
- Uygulama sırasında birkaç ms'lik birim denemesi yük sırası dışında koşuldu. 3.0a commit'inin (08113eb5d) iletisi kabuk hatasıyla bozuk; doğru açıklama f662a006b iletisinde.

## 12. Ekran görüntüleri
docs/kanit/2026-12-24/para-1-ekran/: P01-kart (devirli, devirsiz), YENIDEN-hareket (devirli, devirsiz). Baktım: taksitler ve düğmeler iki dosyada aynı; yeniden açılan fatura satırı Vade ve Kalan'la görünüyor, bakiyeyi değiştirmiyor. Betik para-1-ekran.mjs (CI listesine eklenecek yeni senaryo YOK).

## 13. Değişen dosyalar
server/lib/devir/{history (yeni), devir-worker, iletiler, open-items, plan-reader, renew}.mjs · server/lib/{obligation-input, obligation-queue, receivable-aging}.mjs · server/lib/bank/doubtful.mjs · server/routes/{accounts, devir, invoices, plans}.mjs · server/app.mjs (ALAN DIŞI) · test: 7 yeni dosya + devir-p345e-matris-253, iki-kart-devir-254 beklentileri.

## 14. Commit'ler (yedek dalı claude/ajan-255-para-1)
08113eb5d 3.0a · f662a006b 3.0b · 250f43d9b, 614d2a2e7, 6a2d7a3ab, 2d6c01699, 6bcc7e036 3.1-3.5 · ecf2080f3 açılış işi · 6524f49e1, 0548a860e 3.6 · 976af05aa, 2bf8999d2 3.7 ve 3.9 · 02cfc84d7 3.8 · 5b25fecff, 7e3ffd93b 3.10, 3.11 · ecfe3408e P27, P28 · bec6b2a16 5b
