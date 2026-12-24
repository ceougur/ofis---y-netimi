# mb-2 — Muhasebe kâhini bakımı 24 / K-D 12 raporu
ANA YANIT HAZIR: d098c9c19 (16:43 UTC)
DÜZELTME: 4a08af4'teki `mutasyon.py` BakimB24 sınıfını koşmuyordu; geniş mutant koşusu bir SONRAKİ commit'ten okunmalı (model ve beklenenler aynı).
SÜREN KOŞU: mutant dilimi 517: (B24A … B24F) ve 497:498 (B236b), UTC ve Europe/Istanbul

## Sonuç
Girdinin §B ve §C5 maddeleri işlendi. Geçen yılların kârı / zararı kuralı (S-255-21) kâhinde zaten doğruydu; üçüncü yıl, zarar + kâr ve sonucu 0 olan yıl senaryoyla tutuldu.
İki susma yanıtla kapandı: alış silmede bakılan ay ve Mevcut Borç kartındaki faturanın KDV payı (0). Fiyatı hiç olmayan ürünün devri kararın örneğiyle (250 TL) kuruldu; fiyatsız açılışta kâhin susuyor.
8 yeni elle senaryo, 4 birim testi, 8 yeni mutant var. Eski senaryoların hiçbir beklenen sayısı değişmedi (BEKLENMEYEN 0). Bir soru kaldı.

## Kanıt (`docs/kanit/2026-12-24/mb-2-*`)
| Koşu | Çıkış | Sayı |
|---|---|---|
| Öz test, UTC / Europe/Istanbul (0d72756d8) | 0 / 0 | 474 / 474, atlanan 0 |
| Mutant, dar dilim (8 yeni + B236b × 22 test), UTC / Europe/Istanbul | 0 / 0 | 9 / 9 öldü, 9 / 9 öldü |
| Mutant 517: (8 yeni × bütün öz test), UTC / Europe/Istanbul | @M1@ | @M2@ |
| Mutant B236b (çapası taşındı), UTC / Europe/Istanbul | @N1@ | @N2@ |
| Eski kâhin (ff0b53021 modeli) × bakım 24 testleri | 1 (beklenen) | 12 test: 6 kırmızı, 6 yeşil |

- Öz test kaydındaki "+1 değişmiş dosya" README'dir (koşu sıradayken düzenlendi); testin okuduğu dosyalar 0d72756d8'dedir.
- Elle sayılar modelden önce commit'lendi; yorum eadf2d37a, model 12ee538e0. 5 senaryo (s233, s234, s234t, s235, s238) model hiç değişmeden ilk koşuda geçti.

## Eski kâhinde kırmızı / zaten doğruydu
- **Kırmızı (nedeni kendi susması):** s236 ve `test_alis_silme_ayi` ("mahsup durumu ayrışıyor; kâhin susar"); s237, s237d ve `test_mevcut_borc_kartinda_borc_yaz_ve_fatura` ("KDV payı kararda yok"); `test_fiyatsiz_urun_susmalari` (eski model susmuyor, 0 değer veriyordu). Eski kâhin bu yerlerde yanlış sayı değil, sayı vermiyordu.
- **Zaten doğruydu:** s233, s234, s234t, s235, s238 ve `test_gider_turu_yazilmamis`. Dişleri mutantlarla gösterildi (s235 hariç, aşağıda).

## DEĞİŞEN ANAHTARLARIN TAM LİSTESİ (`mb-2-fark.txt`)
Yeni 8 senaryo (s233, s234, s234t, s235, s236, s237, s237d, s238), kalkan 0, değişen 0 (ortak 304 dosya bayt bayt aynı).

## KULLANICIYA SORULMALI
1. **Kart fiyatı hiç olmayan ürüne aynı yıl iki farklı fiyattan faturasız giriş yapıldıysa yıl sonunda kaç TL?** Örnek: Mart'ta tanesi 25 TL'den 10 halı, Ekim'de 35 TL'den 10 halı; yıl sonunda 20 halı.
   İki metin: kitap §5.1 "ağırlıklı ortalama … faturasız S-02'de tutarın tamamı"; S-255-28 = A "o yıla tarihli son girişin fiyatı".
   (A) Ortalama: 600 TL — **öneri**; tutarı girilmiş alış maliyettir, S-255-28 yalnız maliyeti olmayan ürün içindir. (B) Son giriş: 700 TL. (C) Uç durum böyle kalsın (BİLİNEN SINIR).
   Kâhin bu durumda senaryo kurmadı; model A'yı verir, kanıt sayılmaz.

## BAŞ MİMAR KARARI GEREKİYOR
- **Boş gider türü (İ24-1):** girdi hem "770.90" hem "kâhin değişmez" diyor. Kâhinde türü yazılmamış gider 770'e gider; bunu "ekranda dokunulmayan tür = Diğer Giderler" diye okudum. Gerçekten boş gönderilen tür (770.90) kâhinin dilinde yok. Kâhinin de sınaması istenirse ayrı bir "boş" değeri eklenmeli.

## SÜRÜCÜ İÇİN
- Yeni işlem türü, rapor ya da red kodu yok. Türü yazılmamış gider alışında `diger` gönderilir.
- Eşler: s237 ↔ s237d (yalnız `devir` farkı, devir günü 05.01.2027); s234 ↔ s234t (31.12.2026 devri yok). s233, s234, s238 aynı şirkette üç, s234t iki devir ister.
- s235: U3'ün kart fiyatı BOŞ olmalı; 05.01.2027 girişi 20.12.2026 girişinden önce yazılır. Program girişle birlikte karta fiyat yazıyorsa ürün "fiyatsız" sınıfından çıkar; adımdan önce kart okunmalı.
- s236'da `sil` yanıtları: A1 ve A2 ret (FATURA_SIL_KDV_MAHSUPLU), A3 kabul, mahsup geri alınınca A1 kabul.

## DERS 59 ve mutantlar
Senaryo başına tablo README bakım 24'te.
| Mutant | Öldüren test | Neden |
|---|---|---|
| B24A belge ayına bakar | s236, `test_alis_silme_ayi` | mz1 191 = −120 (beklenen 0): A1 silindi |
| B24A2 biri mahsupluysa ret | s236, `test_alis_silme_ayi` | A3 için üçüncü red |
| B24B karttaki faturanın KDV'si pay olur | s237, s237d, `test_mevcut_borc_kartinda_…` | Şubat indirilecek 400 (beklenen 200) |
| B24C, B24C2 fiyatsız üründe susmaz | `test_fiyatsiz_urun_susmalari` | beklenen susma gelmedi |
| B24D zarar 570'e yazılır | s234 | 2028 açılışında 580.2026 yok |
| B24E üçüncü devirde aktarım yok | s233, s234, s234t | `devir28/kapanis/aktarim` yok |
| B24F geçmiş yıllar tek satırda | s233, s234, s234t, s238 | 570.<yıl> satırı yok |
| B236b (çapası yeni koşula taşındı) | s219, s236, `test_alis_silme_ayi` | red gelmedi |

Ayrıntı `mb-2-mutant-nedenleri.txt`. Betiğin ilk hâli değiştirilmemiş modülü koşup dokuzunu da "SAĞ" gösterdi; betik düzeltildi, yalnız düzeltilmiş koşu kanıttır.
- s235 ortalama ile son girişi AYIRMAZ (yukarıdaki soru); 0 değeri, ertesi yılın girişini (400) ve iki yılın ortalamasını (325) ayırır. Bu üç yanlış için ayrı mutant yazılmadı.

## DOĞRULANMADI
- Hiçbir sayı programla karşılaştırılmadı (iş gereği).
- Senaryo dili tablosundaki "yazılmazsa → 770.90" sözü modelle uyuşmuyordu; yanına düzeltme notu kondu, eski cümle duruyor.

## DENENMEYEN
- TAM mutasyon, `test:kahin-defter`, `test:surucu-muhasebe`, tohum taraması (ana oturumun).
- Dilde yok: boş gönderilen gider türü, kart fiyatının gün gün değişmesi, deftere tutarı yazılmayan fiyatlı stok girişi.
- Kâhin susuyor: iptal ayı mahsuplu fatura (bilinen sınır), e-SMM'de KDV payı, faturanın yalnız bir kısmını almış Mevcut Borç kartı, fiyatsız açılış stoğu.
- İkinci devirden sonra Devri Yenile / Geri Al ile geçmiş yıl kârının yeniden kurulması sınanmadı.

## Okunan dosyalar beyanı
- Okunan: görev metni; `kahin-2-girdi.md` (başı, §B, §C5 ve başlık satırları); `mb-1-girdi.md` (başı, §1.1, §1.4 – §1.7); `mb-1-rapor.md`; kural kitabı ile EK-1 / EK-2 / EK-3'te stok ve gider türü satırları (arama); `test/bagimsiz/muhasebe/**`; `yuk-yer.sh`. CLAUDE.md oturum bağlamında geldi.
- **Kural kaymaları:** (1) görev metnini okumak için verilen `git -C <ana depo> show` komutu ortamca reddedildi; aynı nesneleri kendi ağacımdan okudum. (2) Girdinin başlıklarını listelerken §A ve §C1 – §C4'ün yalnız BAŞLIK satırları göründü; metinleri okunmadı, kullanılmadı. (3) Ağaç küçültülürken `test/` klasörünün dosya ADLARI göründü.
- `server/`, `client/`, `bulut/`, `packaging/`, sürücü, iş listeleri ve `docs/erp/BILANCO.md` açılmadı.
