<!-- fatura-2 ajanının ana oturuma gönderdiği son ileti, AYNEN (2026-12-24T16:15:10 UTC) -->

fatura-2 (Değersiz Alacak'ta KDV payı) bitti. İş emrinin bütün hücreleri yeşil. Karar bekleyen bir para sorusu var: aynı caride iki şüpheli kayıt.

- **Yedek dalı:** `claude/ajan-255-fatura-2`, ucu 7b1a1ac22. Program kodu 1cc2f9255'ten beri değişmedi.
- **Rapor:** /home/user/ofis---y-netimi/.claude/worktrees/agent-a971564e99c374cc0/docs/devir/2.5.5-DEVAM/fatura-2-rapor.md
- **Kanıt:** aynı ağaçta docs/kanit/2026-12-24/fatura-2-*

## Değişen davranış
Örnek: 8.400 + 1.680 fatura, karşılık 6.000, değersiz 10.080.
- **Değersiz Alacak Yaz:** işaretsiz gelen "KDV Payını İndirilecek KDV'ye Al (KDVK 29/4)" kutusu, altında "KDV payı: 1.680,00 TL" ve VUK 322 uyarısı. Pay yoksa kutu kapalı ve nedeni yazılı.
- **Defter, kutu işaretliyse:** 659 4.080 yerine 659 2.400 + 191 1.680. Karşılığın fazlası 644'e gelir. Kutuya dokunulmazsa defter eskisi gibi.
- **KDV Özeti:** ayında "Değersiz Alacak KDV İndirimi (KDVK 29/4)" satırı ve alt toplamı.
- **Silinenler'den dönen satır** payını korur; Devri Yenile'den sonra da aynı kalır.

## Kanıt
| Koşu | Sonuç |
|---|---|
| Yeni üç test dosyası, TZ=UTC ve TZ=Europe/Istanbul | 53 / 53, iki koşuda da |
| Eski kod (t255-birlesim-4) | 45 sınama, 42 kırmızı. Asıl neden: 191 yok, pay 0, işaretli istek 200. "Bu kodun devri" ve "ikinci devir" kümeleri eski kodda kurulumda düşüyor; asıl neden 2.5.4 devri kümesinde okunuyor. Hücre 1 ve 19 beklendiği gibi yeşil |
| Mutant | 8 / 8 yakalandı |
| Dar liste (66 dosya, UTC) | 707 / 707, atlanan yok; beklentisi değişen test yok |
| Ekran, yeni senaryo | 34 / 34; masaüstü ve 390 px görüntülere bakıldı |
| Ekran, senaryo-degersiz-siniri-m2-251 | GEÇTİ |
| Ekran, senaryo-degersiz-iptal-m2t2-251 | 39 geçti, 2 kaldı |

- **Kalan 2 kırmızı bu paketten değil:** taban kodunda da aynı iki satır düşüyor. 4. adımdaki, Düzenle ile tutar düşürme reddinin "Değersiz silmek yetmez" ve "ne yapmalı" cümleleri.
- **Devirli hücreler** (14, 15, 16b) hem bu kodun devriyle hem v2.5.4'ün gerçek koduyla devredilmiş dosyada yeşil. İkinci devir yalnız bu kodla koşuldu.

## KULLANICIYA SORULMALI — aynı caride iki şüpheli kayıt
Fatura A 5.000 + 1.000, fatura B 5.000 + 500; ikisi ayrı ayrı şüpheliye alınmış, ikisi de değersiz yazılıyor. Olması gereken A 1.000, B 500. İş emrindeki sıra kuralıyla ölçülen:

| Durum | Önce yazılan | B'nin payı | A'nın payı | Toplam |
|---|---|---|---|---|
| Vadeler kayıt sırasında | A | 500 | 1.000 | 1.500 |
| Vadeler kayıt sırasında | B | 500 | 83,33 | 583,33 |
| A'nın vadesi B'den sonra | A | 916,67 | 583,33 | 1.500 |
| A'nın vadesi B'den sonra | B | 916,67 | 83,33 | 1.000 |

- **A)** Uç durum böyle kalsın (BİLİNEN SINIR). A'nın vadesi sonraysa ve yalnız B'nin kaydı yazılırsa 500 yerine 916,67 indirilir.
- **B)** Pay, kaydın alındığı gün tuttuğu faturadan bulunsun: her sırada 1.000 ve 500. Borç sırasından bir işlevin dışa açılmasını gerektirir; bu paketin alanı dışı.
- **C)** Birden çok açık şüpheli kayıt ve farklı KDV oranı varsa kutu kapansın.

Önerim B, yetişmezse A; fazla KDV indirimi vergi riskidir.

## İŞ EMRİ EKSİK (en dar hâliyle tamamladım, onay ister)
1. Yeni yılın iadesi yalnız `original_id`'den aranırsa taksitli satışta 500 yerine 717,39 indiriliyor. `archive_refs` bağı da okunuyor.
2. Faturası bilinmeyen payın kapalı kutu cümlesi iş emrinde yoktu. Yazdığım: "Bu alacağın faturası bulunamadığı için KDV payı ayrılamaz."
3. Yazılabilecek tutar 0 iken: "Bu tarihle değersiz yazılabilecek tutar yok." Sınırı aşan tutarda form, sınıra kadar olan payı gösterir.
4. Hücre 17b'nin makbuzu stopajsız kuruldu.

## Ana oturuma notlar
- **CI listesine eklenecek:** test/e2e/senaryo-degersiz-kdv-payi-255.mjs
- **SIRA:** 2 ve 4 aynı işlevlerin içinde olduğu için tek commit'te (5e73c9da2).
- **Görünüm:** pay iş emrindeki gibi "1.680,00 TL", yanındaki tutar programın eski biçimiyle "₺10.080,00".
- **Komşular (koşmadım):** kapama-ks7-245, kapama-tek-gecis-245, tyk-birlesik8-iade-250, vade-takip-soz-b7-250, odeme-hatirlatma-254 ailesi, test/mutabakat, kâhin.
- **BAŞ MİMAR KARARI GEREKİYOR:** yok. **ALAN DIŞI:** yok.

## DENENMEDİ
Tam `npm test`, e2e yığını, Windows, hız (§11), kâhin karşılaştırması, 2.5.3 ve öncesiyle devredilmiş dosya, KDV Özeti'nin PDF ve Excel çıktısı.

Süren koşum yok; çalışma klasörüm ve kopyalarım silindi.
