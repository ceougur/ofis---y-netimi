<!-- mb-1 ajanının ana oturuma gönderdiği son ileti, AYNEN (2026-12-24T03:06:28 UTC) -->

**mb-1 — Muhasebe kâhini bakımı 23 / K-D 11: BİTTİ**
- Yedek dalı `claude/ajan-255-mb-1`, uç **ff0b53021** (gönderildi, uzak uç aynı). ANA YANIT: 57d59a7b4 (02:29 UTC).
- Tam rapor: `/home/user/ofis---y-netimi/.claude/worktrees/agent-a9346bb34fb5cc999/docs/devir/2.5.5-DEVAM/mb-1-rapor.md`. Ham kanıt aynı ağaçta `docs/kanit/2026-12-24/mb-1-*`.

## Sonuç
Girdinin 1.1 – 1.11 maddeleri işlendi. Tek istisna boş gider türü: eski kararla çeliştiği için atlandı ve soruldu. 26 yeni elle senaryo modelden önce commit'lendi (8a7cd681b) ve ilk koşuda geçti. Tabana göre 8 eski senaryonun sayıları değişti, hepsi açıklı; BEKLENMEYEN 0.

## Kanıt
| Koşu | Çıkış | Sayı |
|---|---|---|
| Öz test, UTC / Europe/Istanbul (57d59a7b4) | 0 / 0 | 462 / 462, atlanan 0 |
| Yeni mutantlar, iki saat diliminde | 0 / 0 | 32 / 32 öldü |
| Eski kâhin × 48 test | 1 (beklenen) | 30 kırmızı, 18 yeşil |

- **Mutant nedenleri:** `mb-1-mutant-nedenleri.txt`. Orada B235c 0 kırmızı görünür; onu o dar dilimde olmayan s129 öldürür. Çapası taşınan B41 yalnız bu dar dilimde koşuldu, öldü. Çapa denetimi 517'de 0 kopuk.
- **Eski kâhinde kırmızı:** 20 yeni senaryo, s07, s121 ve 8 birim testi. s228'de eski kâhin yanlış sayı vermiyor, susuyordu. Eski kopyaya yalnız `kdv_ozeti` okuma raporu eklendi; kırmızı rapor adından değil kuraldan çıksın diye.
- **Zaten doğruydu:** s229b, s230 / s230d, s231, s232 / s232d.
- **Sayısı değişenler:**
  - s07, s44, s58, s69, s119: mizanda yalnız borç / alacak toplamı arttı, bakiyeler aynı.
  - s121: kapalı karta tahsilat artık reddediliyor.
  - s30, s90: Kural Farkı nedeni eklendi.
- **README ikiye bölündü** (ayrı commit 00f80e535): GÜNCEL KURALLAR DİZİNİ + BAKIM GEÇMİŞİ. Satır kümesi denetiminde silinen satır 0.

## KULLANICIYA SORULMALI (kâhin 2 – 4'te susuyor, 1'de 770'te kalıyor)
1. **Türü boş gider hangi hesaba?** EK-2 md. 38: "boş → 770"; S-MMI-4 = A şıkkı: "boş tür 770.90'a (önceki karar)". (A) 770, öneri; (B) 770.90. Kâr aynı.
2. **Alış faturasını silme:** faturanın ayı mahsuplu, KDV'sinin indirileceği ay mahsupsuz (ya da tersi). (A) indirim ayına bakılır, öneri; (B) faturanın ayına; (C) biri mahsupluysa silinmez.
3. **İptalin KDV'sinin düşeceği ay zaten mahsupluysa** (31 Aralık dışında): (A) iptal reddedilir, "önce mahsubu geri alın", öneri; (B) kabul edilir, KDV o mahsubun dışında kalır.
4. **Mevcut Borcu Taksitlendir kartındaki fatura Değersiz yazılırsa KDV payı:** (A) pay 0, uç durum böyle kalsın, öneri; (B) içindeki faturanın KDV'sinden (1.200 TL'de 200 TL).

## BAŞ MİMAR KARARI GEREKİYOR (kâhinin okuması)
- Yıl sınırında alış iptalinin ters 191'i Aralık'a yazılır.
- Devirden sonra eski yıl faturasının iptalinde Devri Yenile kabul edilir, ters madde 31.12'de. Kitap burayı "açık nokta" sayıyor.
- KDV kutusu işaretsiz yazılmış Değersiz parça sonraki parçanın pay birikimine girmez (1 kuruşluk fark).
- Gider Ödemesi sonradan işaretlenince ölçü ödemenin şimdiki kalanıdır (s228: 7.000; ödeme günüyle 9.000 olurdu).
- KDV'siz fatura da mahsuplu ayda silinemez.

## SÜRÜCÜ İÇİN
- **Yeni / değişen adımlar:** `iptal {tarih}` (faturada zorunlu), `iptal {yedekten: true}`, `alacak_yaz {neden}`, `gider_turu: "diger"`, `degersiz_yaz {tutar, kdv_payi}`, `duzenle {gider_odemesi: true}`, rapor `kdv_ozeti {ay}`, madde türü `fatura_iptal`.
- **Yeni redler:** IPTAL_KDV_MAHSUPLU, IPTAL_IADELI, IPTAL_DEGERSIZ, FATURA_SIL_IPTAL_EDILMIS, FATURA_SIL_KDV_MAHSUPLU, KART_KAPALI, DEGERSIZ_FAZLA.
- **Devir eşleri:** s218, s227, s230, s232 ↔ aynı adın `d`'lisi.
- **Dikkat:** 20 senaryo `iptal {yedekten: true}` kullanıyor. Bunlar yeni programda API'den kurulamaz, eski sürümün gerçek koduyla üretilmiş dosya ister (liste raporda).
- **Programda aranmalı:** devirden gelen kapalı karta tahsilat reddi ve devir ekstresinin toplamlarına iptal edilmiş faturanın girmesi. Kâhin ikisini de ilk yazımda kaçırmıştı.

## DOĞRULANMADI / DENENMEYEN
- Hiçbir sayı programla karşılaştırılmadı. TAM mutasyon, `test:kahin-defter`, `test:surucu-muhasebe` ve tohum taraması koşulmadı (ana oturumun).
- Dilde yok: madde numarası (1.10; yalnız Büyük Defter toplamları), Düzenle görmüş kartın sınırı, düzeltmeyle kapalı karta bağlama.
- SONRAKİ SÜRÜME: rastgele üreticiye yeni adımlar eklenmedi; şüpheli kaydı açık caride iptal edilen iade faturasında kâhin susuyor.

## Okuma beyanı (iki kural kayması)
- Yasak listedeki `test/lisans-servisi-izolasyonu.test.mjs`'yi bir komutum açmaya çalıştı; dosya bu ağaçta yok, içerik okunmadı.
- Bir `git grep`, öbür kâhinlerin `.py` dosyalarından "README.md" geçen on satır gösterdi; kural ya da sayı taşımıyorlar, kullanılmadı.
- Program kodu, sürücü ve iş listeleri açılmadı.

Geçici klasörüm silindi, süren koşum yok; disk boş 15 GB.
