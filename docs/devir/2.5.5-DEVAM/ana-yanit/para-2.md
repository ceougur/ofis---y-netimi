<!-- para-2 ajanının ana oturuma gönderdiği son ileti, AYNEN (2026-12-24T18:05:37 UTC) -->

# para-2: ikinci yıl devri, rapor özeti
SIRA 1–8 yazıldı ve yedek dalında: `claude/ajan-255-para-2`, uç `aaa74fe77`, son kod `aab36339f`. H34 ve H35 yeniden üretildi ama KODLANMADI.
Rapor: /home/user/ofis---y-netimi/.claude/worktrees/wf_56f3f9bc-d0f-1/docs/devir/2.5.5-DEVAM/para-2-rapor.md
Kanıt: aynı ağaçta docs/kanit/2026-12-24/para-2-*

## Sonuç
İki kez devredilmiş dosya, H1–H33 ve H36'da beklenen sayıları veriyor. İkizli hücrelerde hiç devredilmemiş ikiziyle aynı; tek istisna H32'de çek borcunun görünümü (SONRAKİ SÜRÜME). İlk devri v2.5.4'ün gerçek koduyla yapılmış dosyada da öyle (H17, H18, H25, H27, H28, H33).

**Dalda 5 kırmızı var, bilerek bırakıldı:** `test/devir-p5-ikinci-devir-253.test.mjs` V1, V4, V2, Yenile, Geri Al. Eski kuralı bekliyorlar (590 birikir); S-255-21 = A bunu değiştirdi. İş emri "başka beklenti değişecekse DUR" dediği için dokunmadım. Hazır yama: `docs/devir/2.5.5-DEVAM/para-2-p5-beklenti.patch` (kopyada 12 / 12).

## Koşular (aab36339f)
| Koşu | Sonuç |
|---|---|
| Kabul testi, UTC ve Europe/Istanbul | 43 / 43, 43 / 43 |
| Aynı test, eski kod (59d5c7281) | 34 kırmızı, 9 yeşil; nedenler okundu |
| Dar liste | 616 / 616 |
| Mali tablo ve kart | 214 / 214 |
| Çekli devir dosyaları ve kaynak tarayıcılar | 168 / 168 |
| p5, depodaki hâliyle | 7 / 12 (yukarıdaki 5) |
| `test:kahin-defter` | 177 / 187; tabanda da aynı 10 satır (Eylül–Kasım KDV: 190, 360, 391), neden araştırılmadı |
| Mutant | 11 / 11 yakalandı; Mahsup Fişi kuralı mutantlardan sonra eklendi |

## Değişen davranış (önce → sonra)
- **Bekleyen POS (faturaya bağlı):** ikinci devir "Devir Denetimi Tutmadı" ile duruyordu → biter. Fatura 500, POS 300 → açık 200.
- **Bankada tahsildeki çek:** "beklenmeyen bir sorun" ile duruyordu → biter. Bankadan geri alınmış çekte Ön Denetim'in iki yanlış nedeni kalktı.
- **İade sınırı:** 3 Adetlik faturada 4. Adet kabul ediliyordu (bakiye −300) → "en çok 0 Adet iade edilebilir (faturada 3, önce iade edilen 3)". 2027 arşivi açılamazsa 2026 faturasına iade 503 ile durur.
- **Açık Faturalar:** "Borç Yaz", 300 / 300 → kendi numarası, 800 / 300. Açık satıştan iade satırı da kalır.
- **Geçen yılın kârı:** tek satır "(2027) 180.000" → 570.2026 100.000 ve 590 80.000; Devir Raporu'nda aktarım satırı var.
- **2.5.4 ile devredilmiş dosyanın Bilanço'su:** "(2026) 15.000" → "(2025) 10.000" ve "(2026) 5.000". Arşiv yoksa "(2026 ve Öncesi)".
- DEVİR NEDEN DURDU: hiçbir durma cümlesi değişmedi. Eksik, tam, fazla, taksitli, iadeli ve davalık cari sonuçları rapordaki tabloda (2.5.4 sütunu koşuldu).

## BAŞ MİMAR KARARI GEREKİYOR
1. **H34:** 2027 iadesinin payı 2028'de "Tahsil Edilen"de görünüyor, taksitin kendi kalanı 100 yerine 200. Bakiye, Kalan ve Gecikmiş aynı.
   - Neden: `obligation-queue.mjs:43` iadeyi tahsilat sayıyor; `routes/plans.mjs` `withHeld` yalnız açık dosyadaki iadeleri okuyor.
   - Kilit konduktan sonra yazılan iadede İLK devirde de var. Düzeltme ilk yılın çıktısını değiştirir ve `para-3`'ün alanına girer.
2. **H35:** taksitlere bölünmemiş kalanı olan Mevcut Borç kartında Kalan 550 yerine 250.
   - Neden: `routes/plans.mjs:427` `shownTotals`. Bu da ilk devirde var.
   - Önerim: 1 ve 2'yi `para-3` birleştikten sonra tek turda düzeltmek.
3. **Uygulandı, onay ister:** kullanıcının Mahsup Fişi'yle 590'dan alınmış kâr ikinci kez aktarılmaz, yalnız kalan aktarılır.
   - İş emri bu durumu yazmıyor. Bu kural olmadan var olan V3 testinde 570, 5.000 yerine 10.000 oluyordu.
   - Bu fişin bugün ekranı yok, yalnız defterin iç yolundan yazılıyor.
4. **p5 yaması uygulansın mı?** Önerim: evet, dayanak S-255-21 = A.

KULLANICIYA SORULMALI: yok.

## ALAN DIŞI
`financial-statements.mjs` `rowIn` / `place` ("ve Öncesi" satır adı) ve `plan.mjs` `closingVouchers` (madde 3.8'in kendisi).

## SONRAKİ SÜRÜME
- Ön İzleme ikinci kez devreden faturayı "Açık Fatura" yerine öbür açık kalemlerde sayıyor (koddan okundu, denenmedi).
- `iki-kart-devir-254` :577'deki `belgeAdi` artık gereksiz.
- Devirden sonra karşılıksız çıkan çekin borcu faturanın değil çekin kalemi (H32). İlk yılda da böyle; bakiye aynı.

## DENENMEYEN
- 100 bin satırlık dosyada iade araması hızı (ana oturum).
- Tam `npm test`, e2e, Windows, gerçek veri, mutabakat ve güvenilirlik testleri.
- Ekran görüntüsü, PDF ve Excel gözle bakılmadı; ekran kodu değişmedi.
- 2026 arşivi ulaşılmazken ikinci devrin kendisi.
- "Sadece Bakiyeyi Aktar" ile iki yıl.
- Kâhinin ikinci yıl senaryoları (s134, s135, s156) 590'ı eski kuralla bekliyor olabilir; model okunmadı.

## Commit'ler
- `67c0e382f` test. `3085d9f5f`…`729880820` SIRA 2–6; bu ara commit'ler tek başına çalışmaz (parça parça alırken satırlar kaydı), `45e69bb00` düzeltir. Birleştirirken dalın ucu alınmalı.
- `dc2b40a6d` SIRA 7. `aab36339f` Mahsup Fişi kuralı. `0f5b2f342` rapor. `aaa74fe77` kanıt.

Komşu listesi ve DERS 59 tablosu raporda. Geçici klasörlerim ve eski kod kopyalarım silindi. Son ortam okuması: yük 4,5 / 4 çekirdek, bellek boş 1 GB (kullanılabilir 12), disk boş 12 GB.
