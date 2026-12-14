# DAR KONTROL P345b — KARAR METİNLERİ (AYNEN; üretici docs/devir/2.5.3-DEVAM/dkp345b-uret.py)

Karar metinleri kullanıcıya gösterildi; dayanağın bunlar ve programın kendisi. Kaynaklar: docs/2.5.2-IS-LISTESI.md (L satır no), docs/devir/2.5.3-PLAN-TASLAK.md (plan satır no).

## A. Madde 1 — taksit kartının şüpheli payı

Ana oturumun bulgu kaydı 1 (13.12.2026; eski kod t253-p345'te UTC ve Europe/Istanbul'da yeniden üretildi): bir carinin TAKSİT KARTI (kayıt günü 01.09.2026, taksit vadeleri 20.09 ve 20.10) şüpheliye alınıp devredilince devirli dosyanın Alacak Yaşlandırma'sı 90+ 2.000 · 61–90 0 · 31–60 1.000, Vade Gecikme 126 gösteriyordu; aynı veride devirsiz dosya 90+ 1.000 · 61–90 1.000 · 31–60 1.000, Vade Gecikme 107. Şüpheli pay tek parça ve kartın kayıt günüyle devrediliyordu. Karar: S-BRLD-2 = A ve F-4 = A (aşağıda) — şüpheli devir satırı kalemlere bölünür ve her parça kendi gününü (taksit kartında taksitin vadesini) alır; devirli = devirsiz dilimler. Toplam / bakiye / Mizan değişmez.

### Plan — P4a ve F-4 (plan 278–283, 456–466)
**P4a — Devirli yaşlandırma dilimleri** (F-4 yanıtına bağlı; C seçilirse paket YOK)

- B: 235, 236, 228.

- Alan: `server/lib/receivable-aging.mjs`, `server/lib/devir/apply.mjs` + `renew.mjs` + `report.mjs` (şüpheli devir satırının kalemlere bölünmesi).

- Beklenen: F-4 yanıtı + devirsiz dosya (BM-UD4586-DVR-1 = A); B 235–236 örnek sayıları; KB-2.

- Toplam 4–8 saat (S-BRLD-2 devir uygulamasına dokunur — büyükse ikiye: dilim hesabı / devir satırı bölme).

- Çakışma: P2 (renew), P3a (report), P5 (apply).

**F-4 (ders 43) — devirden sonraki iki yaşlandırma dilimi (S-BRLD-1, S-BRLD-2 — B'de "2.5.3'te yeniden sorulur").**

- S-BRLD-1. Örnek: 16.12.2026'da açık alıştan iade 120; rapor günü 05.01.2027 → devirli dosyada "1–30 Gün", devirsiz dosyada "Vadesi Gelmemiş"

  (devirsizin cari kartı 120'yi gecikmiş gösteriyor; bakiye ve defter ikisinde de aynı).

  - **A (öneri):** belge günü esas — devirsiz de "1–30 Gün" (rapor kartla uyumlu). Mali müşavir görüşü: A yönü.

  - B: devirli de "Vadesi Gelmemiş" (devirsizin bugünkü hâli).

  - C: Uç durum böyle kalsın (BİLİNEN SINIR).

- S-BRLD-2. Örnek: 1.000 (20.08) + 1.000 (20.11), şüpheli 1.500, rapor 05.01.2027 → devirsiz 90+ 1.000 / 31–60 1.000; devirli 90+ 1.500 /

  31–60 500 (toplam, gecikmiş, bakiye aynı).

  - **A (öneri):** şüpheli devir satırı kalemlere bölünür (devir, Devir Raporu, Devri Yenile) — devirli = devirsiz. Mali müşavir: VUK 323 A'yı

    destekler. Bedeli P4a'nın büyük kısmı (devir uygulamasına dokunur).

  - B: devirsiz de şüpheliyi en eski kaleme yığar.

### İş listesi B 236 ve kararlar S-BRLD-2 / BM-SORU-46 (F-4 = A) (L 236, 362, 869)
- BİLİNEN SINIR (S-BRLD-2 = C; kullanıcı 11.12.2026 03:47 UTC, AYNEN: "önerilerini uygula"; D BM-SORU-32): şüpheli alacak payı birden çok kaleme düşen caride devirden sonra Alacak Yaşlandırma dilimleri farklı dağılır (örnek: 1.000 (20.08) + 1.000 (20.11), şüpheli 1.500, rapor günü 05.01.2027 — devirsiz 90+ 1.000 / 31–60 1.000; devirli 90+ 1.500 / 31–60 500: şüpheli devir satırı en eski kalemin günüyle); toplam, Toplam Gecikmiş, Şüpheli sütunu, kart bakiyesi ve gecikmiş devirli = devirsiz. 2.5.3'te A önerisiyle (şüpheli devir satırı kalemlere bölünür — devir, Devir Raporu, Yenile) yeniden sorulur; mali müşavir: VUK 323 A'yı destekler, 2.5.2 için C kabul edilebilir.

- S-BRLD-2 (YANITLANDI 11.12.2026 03:47 UTC = C (öneri — uç durum: böyle kalır, BİLİNEN SINIR; A 2.5.3'te yeniden sorulur) — kullanıcı AYNEN: "önerilerini uygula"; D BM-SORU-32, iş listesi B; en son 11.12.2026 03:30 UTC ara raporun son iletisinde yeniden gösterilmişti; SORULDU 11.12.2026 00:29 UTC; en son 11.12.2026 ~01:30 UTC turun son iletisinde S-MS-1 ile birlikte yeniden gösterildi — mali müşavir: VUK 323 A'yı (kalem bazlı) destekler, 2.5.2 için C kabul edilebilir; yanıt beklendi, ders 43 — 5 dk yetkisi uygulanmadı — 3 saatlik ara raporun (ortam alarmı 00:22) SON iletisinde beş soru birlikte [DÜZELTME: 00:24 UTC'de kaydedilmişti, ama o ileti kapsayıcı ~00:24 UTC'de yeniden başlayınca kullanıcıya GİTMEDİ; soruluş anı 00:29 UTC, 5 dk yetkisi bu andan sayılır] (S-DKSON-1, S-BRLD-1, S-BRLD-2, KS39-1, S-HIZ-BRL-1), her biri seçenekler ve öneriyle; ders 43 — 5 dk yetkisi UYGULANMAZ, yanıt beklenir; ÖNCE SORULACAK 10.12.2026 21:54 UTC — turun son iletisinde sorulacak; ders 43, 5 dk yetkisi UYGULANMAZ; D BM-BIRLESIK-D-R): şüpheli alacak payı birden çok kaleme düşen caride devirden sonra Alacak Yaşlandırma dilimleri. Veri: 1.000 (20.08) + 1.000 (20.11), şüpheli 1.500, rapor 05.01.2027. Devirsiz: 90+ 1.000 / 31–60 1.000; devirli: 90+ 1.500 / 31–60 500 (şüpheli devir satırı en eski kalemin günüyle — bu turun 'asıl gün' düzeltmesi; tur öncesinde şüpheli 1.500 1–30'a düşüyordu). Toplam, Toplam Gecikmiş, Şüpheli sütunu, kart bakiyesi ve gecikmiş: devirli = devirsiz. A: şüpheli devir satırı kalemlere bölünerek yazılır (devir satırı yapısı değişir — devir, Devir Raporu, Yenile; 2.5.3). B: en eski gün (programın bugünkü davranışı) kural olarak kalır. C (ÖNERİ — uç durum): böyle kalsın, BİLİNEN SINIR; A 2.5.3'te yeniden sorulur. Yaygın programlarda: okunmadı. Yanıt birleşik ağacı BEKLETMEZ.

- BM-SORU-46 (KULLANICI KARARI 11.12.2026 19:56 UTC; AYNEN: "önerilerinin hepsini uygun"): 2.5.3 plan taslağının sekiz sorusu ÖNERİYLE yanıtlandı — F-1 = B (Gider Ödemesi kodu Ödeme Hatırlatma ile 2.5.4'te, BM-PG-2 sırasıyla; 2.5.3'te yalnız kılavuz hap bilgisi), F-2 = A (2.5.4 Ödeme Hatırlatma + Gider Ödemesi, 2.5.5 Gelir Tablosu / Bilanço), F-3 = A (2.5.3 = ÇEKİRDEK: P00, KB-1, KB-2, P0, P1, P2, G1, P3a, P3b, P4a, P4b; kalan paketler kesme sırasıyla 2.5.4 listesine; çekirdek bitince bitiş çizgisi kuralları 2.5.3'e de), F-4 = A (S-BRLD-1 = A belge günü esas; S-BRLD-2 = A şüpheli devir satırı kalemlere bölünür — ders 43, kullanıcının kendi iletisi), F-5 = A (2.5.2'de yazılmış iadelerin kestiği taksit kaydı güncellemede olay sırasından yeniden kurulur, sonuç 2.5.1 ile aynı; okunamayan dosyada B'ye düşülür ve söylenir — ders 43), F-6 = A (mali müşavir kör noktaları 2.5.3'te yalnız inceleme), F-7 = A (Diğer Gider varsayılanı 659 kalır, formda 770 ipucu — ders 43), F-8 (a) = A (devirde defter türü şirket ayarından arşive), (b) = A (Muhasebe rolü Devir Raporu'nu okur). BAŞ MİMAR YORUMU (kullanıcıya gösterilir, değiştirebilir): bu ileti F-3 = A ile kapsamı da onayladığı için 2.5.3 PLANI ONAYLI sayılır; kod yine 2.5.2 PR'ı birleşip Açık iş 2.5.3'e geçince başlar. H-2 kör noktası (2.5.2 ile devredilmiş, S-KDVB-1 yoluna düşmüş dosyayı tanıyan uyarı) plan onayından önceki iletide gösterildi; 2.5.3'te ayrı soru olarak açılır.

## B. Madde 2 ve 3 — kilit / devredilmiş yıl iletisinin 1. adımı

Ana oturumun bulgu kaydı 2 (13.12.2026): Dönem Kilidi reddinin dört alanlı iletisinin 'Ne yapmalı' 1. adımı ('Kaydı <kilit+1> ya da sonraki bir tarihle girin') var olan kaydı değiştiren yollarda da (fatura iptali, kart aktarımı) görünüyor ve kullanıcıyı yanlış yöne gönderiyordu. BAŞ MİMAR KARARI (kullanıcıya gösterildi, değiştirebilir): 1. adım nötr — 'Yeni bir kayıt giriyorsanız tarihini <kilit+1> ya da sonraki bir gün seçin'; 2. adım (yöneticinin kilidi açması), 'Nereye', güvence cümlesi, yanıt kodu, ret kararı ve ret alanları AYNEN. Aynı kökten ikinci BAŞ MİMAR KARARI: devredilmiş yıl reddinin (devir-closed) 1. adımı da aynı nötr cümle; o iletinin öbür adımları, ret ve kodu AYNEN.

### Plan — P3b (plan 307, 542)
| **P3b** Dönem Kilidi iletileri | 219, 229, 230, 186, 232 (kilit kutusu), 212 (4) "Fiş", 208 (ileti), 190 (d) | `server/lib/lock-guide.mjs`, `server/routes/ledger.mjs` (kilit iletisi), Dönem Kilidi kartı | 3–5 s | P2'den sonra (devir sözlüğü); P0 ile ledger.mjs |

- Kilit iletilerinin (P3b) devir sözlüğünde mi kilit rehberinde mi olduğu (P2 ↔ P3b sırası bunun için ihtiyatlı).
