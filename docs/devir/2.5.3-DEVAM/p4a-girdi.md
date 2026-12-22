# P4a — Devirli yaşlandırma dilimleri — GİRDİ (AYNEN; üretici docs/devir/2.5.3-DEVAM/girdi-uret.py)

## 1. Planın ortak kuralları (C.0) — docs/devir/2.5.3-PLAN-TASLAK.md satır 182–190

### C.0 Her pakette ortak kurallar (görev metnine AYNEN)
- AJAN KOŞAR, yalnız: değişen alanın testleri; eski kodda kırmızı (ders 7; eski kod AYRI kopyada — ders 23 / 51); para çekirdeğinde 3–5 mutant.
- AJANA VERİLMEZ (ana oturum / CI): tam `npm test`, uçtan uca yığını, komşu taraması, ikinci saat diliminde geniş koşu, tohum / mutabakat,
  kâhin karşılaştırması, gerçek veri, hız ölçümü.
- ANA YANIT ≤ 90 dk: düzeltme + çekirdek testler + eski kod kırmızısı commit'lenip yedek dalına (`claude/ajan-253-<ad>`) gönderilir; ana oturum o
  commit'ten yeniden koşuya paralel başlar; kalan maddeler süre hedefiyle; gerekince "bitir ve raporla" (ders 46).
- Model / efor: kuruluş modeli sınıfı, efor high (BM-SORU-45); worktree yalıtımı; her tur yeni ajan (ders 46).
- Ders 5 / 40: kâhin ve program aynı elden kural almaz — beklenen sayı kullanıcı kararından, 2.5.1'in (v2.5.1 = 2525b2f98) ya da 2.5.2'nin gerçek
  kodundan ya da kodu görmeyen kâhinden.

## 2. Planın paket bölümü — docs/devir/2.5.3-PLAN-TASLAK.md satır 278–283

**P4a — Devirli yaşlandırma dilimleri** (F-4 yanıtına bağlı; C seçilirse paket YOK)
- B: 235, 236, 228.
- Alan: `server/lib/receivable-aging.mjs`, `server/lib/devir/apply.mjs` + `renew.mjs` + `report.mjs` (şüpheli devir satırının kalemlere bölünmesi).
- Beklenen: F-4 yanıtı + devirsiz dosya (BM-UD4586-DVR-1 = A); B 235–236 örnek sayıları; KB-2.
- Toplam 4–8 saat (S-BRLD-2 devir uygulamasına dokunur — büyükse ikiye: dilim hesabı / devir satırı bölme).
- Çakışma: P2 (renew), P3a (report), P5 (apply).

## 2. Planın paket bölümü — docs/devir/2.5.3-PLAN-TASLAK.md satır 456–466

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

## 3. Çakışma tablosu — docs/devir/2.5.3-PLAN-TASLAK.md satır 347–360 (bilgi için; başka paketin dosyasına dokunma)

### Çakışma tablosu (aynı dosya → aynı anda koşmaz)
| Dosya / alan | Paketler |
|---|---|
| `server/routes/invoices.mjs` (kart kurma, Kapatanlar) | P0, P1, G1, GÖ-1 |
| `server/lib/migrations.mjs` (göç numarası ana oturumdan) | P1, P6b, GÖ-1 |
| `server/routes/ledger.mjs` | P0, P3b, GÖ-1 |
| `server/lib/devir/preflight.mjs`, `iletiler.mjs` | P2, P3b (kilit iletisi devir sözlüğündeyse — DOĞRULANMADI), GÖ-1 (S-PG-9) |
| `server/lib/devir/renew.mjs`, `apply.mjs`, `report.mjs` | P2 (renew), P4a (üçü), P3a (report), P5b (apply) |
| `server/routes/tax.mjs`, `client/assets/hof-tax.js` | P2, P9 |
| `server/routes/report-center.mjs` | P4b, P6a, P10, GÖ-1 |
| `server/routes/doubtful.mjs` | P7, P11 |
| `server/routes/accounts.mjs`, `client/assets/hof-accounts.js` | P4b (silme denetimi), G1, P11, GK1, GÖ-1, GÖ-2 |
| `tools/kanit.mjs`, `ci.yml`, kaynak tarayıcı testler | P00 (yalnız) |
| kâhin dizinleri (`test/bagimsiz/**`) | KB-1, KB-2, KB-GÖ (ayrı alt dizinler; ana oturum sırayla birleştirir) |

## 4. Maddelerin — docs/2.5.2-IS-LISTESI.md B bölümü (satır numarasıyla)

### B 235
- BİLİNEN SINIR (S-BRLD-1 = C; kullanıcı 11.12.2026 03:47 UTC, AYNEN: "önerilerini uygula"; D BM-SORU-32): Yıl Sonu Devri'nden sonra K'de açık kalan ALIŞTAN İADE belgesi Alacak Yaşlandırma'da devirli dosyada '1–30 Gün', devirsiz dosyada 'Vadesi Gelmemiş' görünür (örnek: 16.12.2026 açık alıştan iade 120, rapor günü 05.01.2027; devirsiz dosyanın cari kartı 120'yi gecikmiş gösterir); bakiye, kart, Açık Faturalar ve defter devirli = devirsiz. 2.5.3'te A önerisiyle (belge günü esas — devirsiz de '1–30 Gün') yeniden sorulur; mali müşavir: A yönü, 2.5.2 için C kabul edilebilir.

### B 236
- BİLİNEN SINIR (S-BRLD-2 = C; kullanıcı 11.12.2026 03:47 UTC, AYNEN: "önerilerini uygula"; D BM-SORU-32): şüpheli alacak payı birden çok kaleme düşen caride devirden sonra Alacak Yaşlandırma dilimleri farklı dağılır (örnek: 1.000 (20.08) + 1.000 (20.11), şüpheli 1.500, rapor günü 05.01.2027 — devirsiz 90+ 1.000 / 31–60 1.000; devirli 90+ 1.500 / 31–60 500: şüpheli devir satırı en eski kalemin günüyle); toplam, Toplam Gecikmiş, Şüpheli sütunu, kart bakiyesi ve gecikmiş devirli = devirsiz. 2.5.3'te A önerisiyle (şüpheli devir satırı kalemlere bölünür — devir, Devir Raporu, Yenile) yeniden sorulur; mali müşavir: VUK 323 A'yı destekler, 2.5.2 için C kabul edilebilir.

### B 228
- [BİLİNEN SINIR — 2.5.3] UX-7 (MS/UX son aday): Alacak Yaşlandırma'da şüpheli alacak devirlide 'Faturasız Alacak' sütununda da görünüyor (toplam aynı).

## 5. İlgili soru / karar kayıtları — docs/2.5.2-IS-LISTESI.md C ve D bölümleri (satır numarasıyla)

### Satır 361
- S-BRLD-1 (YANITLANDI 11.12.2026 03:47 UTC = C (öneri — uç durum: böyle kalır, BİLİNEN SINIR; kural 2.5.3'te A önerisiyle yeniden sorulur) — kullanıcı AYNEN: "önerilerini uygula"; D BM-SORU-32, iş listesi B; en son 11.12.2026 03:30 UTC ara raporun son iletisinde yeniden gösterilmişti; SORULDU 11.12.2026 00:29 UTC; en son 11.12.2026 ~01:30 UTC turun son iletisinde S-MS-1 ile birlikte yeniden gösterildi — mali müşavir: A yönü (belge günü), 2.5.2 için C kabul edilebilir; yanıt beklendi, ders 43 — 5 dk yetkisi uygulanmadı — 3 saatlik ara raporun (ortam alarmı 00:22) SON iletisinde beş soru birlikte [DÜZELTME: 00:24 UTC'de kaydedilmişti, ama o ileti kapsayıcı ~00:24 UTC'de yeniden başlayınca kullanıcıya GİTMEDİ; soruluş anı 00:29 UTC, 5 dk yetkisi bu andan sayılır] (S-DKSON-1, S-BRLD-1, S-BRLD-2, KS39-1, S-HIZ-BRL-1), her biri seçenekler ve öneriyle; ders 43 — 5 dk yetkisi UYGULANMAZ, yanıt beklenir; ÖNCE SORULACAK 10.12.2026 21:54 UTC — turun son iletisinde sorulacak; para / yaşlandırma okuması — ders 43, 5 dk yetkisi UYGULANMAZ; D BM-BIRLESIK-D-R): Yıl Sonu Devri'nden sonra K'de AÇIK kalan ALIŞTAN İADE belgesinin Alacak Yaşlandırma dilimi. Veri: tedarikçiden alış, 16.12.2026'da açık alıştan iade 120, rapor günü 05.01.2027. Devirsiz dosya: Alacak Yaşlandırma 'Vadesi Gelmemiş 120' (iade belgesi hareket sayılmıyor, rapor gününe düşüyor); aynı dosyanın cari kartı 120'yi gecikmiş gösteriyor. Devirli dosya: '1–30 Gün 120' (devir kalemi asıl günüyle yaşlanıyor). Bakiye, kart, Açık Faturalar, defter: devirli = devirsiz. Bu turun değiştirdiği yol değil (devirli dilim tur öncesinde de 1–30). A: belge günü esas — devirsiz yaşlandırma da 1–30 Gün olur (kartla tutarlı; kod 2.5.3). B: devirli de devirsiz gibi 'Vadesi Gelmemiş'. C (ÖNERİ — uç durum): böyle kalsın, BİLİNEN SINIR; kural 2.5.3'te A önerisiyle yeniden sorulur. Yaygın programlarda: okunmadı. Yanıt birleşik ağacı BEKLETMEZ.

### Satır 362
- S-BRLD-2 (YANITLANDI 11.12.2026 03:47 UTC = C (öneri — uç durum: böyle kalır, BİLİNEN SINIR; A 2.5.3'te yeniden sorulur) — kullanıcı AYNEN: "önerilerini uygula"; D BM-SORU-32, iş listesi B; en son 11.12.2026 03:30 UTC ara raporun son iletisinde yeniden gösterilmişti; SORULDU 11.12.2026 00:29 UTC; en son 11.12.2026 ~01:30 UTC turun son iletisinde S-MS-1 ile birlikte yeniden gösterildi — mali müşavir: VUK 323 A'yı (kalem bazlı) destekler, 2.5.2 için C kabul edilebilir; yanıt beklendi, ders 43 — 5 dk yetkisi uygulanmadı — 3 saatlik ara raporun (ortam alarmı 00:22) SON iletisinde beş soru birlikte [DÜZELTME: 00:24 UTC'de kaydedilmişti, ama o ileti kapsayıcı ~00:24 UTC'de yeniden başlayınca kullanıcıya GİTMEDİ; soruluş anı 00:29 UTC, 5 dk yetkisi bu andan sayılır] (S-DKSON-1, S-BRLD-1, S-BRLD-2, KS39-1, S-HIZ-BRL-1), her biri seçenekler ve öneriyle; ders 43 — 5 dk yetkisi UYGULANMAZ, yanıt beklenir; ÖNCE SORULACAK 10.12.2026 21:54 UTC — turun son iletisinde sorulacak; ders 43, 5 dk yetkisi UYGULANMAZ; D BM-BIRLESIK-D-R): şüpheli alacak payı birden çok kaleme düşen caride devirden sonra Alacak Yaşlandırma dilimleri. Veri: 1.000 (20.08) + 1.000 (20.11), şüpheli 1.500, rapor 05.01.2027. Devirsiz: 90+ 1.000 / 31–60 1.000; devirli: 90+ 1.500 / 31–60 500 (şüpheli devir satırı en eski kalemin günüyle — bu turun 'asıl gün' düzeltmesi; tur öncesinde şüpheli 1.500 1–30'a düşüyordu). Toplam, Toplam Gecikmiş, Şüpheli sütunu, kart bakiyesi ve gecikmiş: devirli = devirsiz. A: şüpheli devir satırı kalemlere bölünerek yazılır (devir satırı yapısı değişir — devir, Devir Raporu, Yenile; 2.5.3). B: en eski gün (programın bugünkü davranışı) kural olarak kalır. C (ÖNERİ — uç durum): böyle kalsın, BİLİNEN SINIR; A 2.5.3'te yeniden sorulur. Yaygın programlarda: okunmadı. Yanıt birleşik ağacı BEKLETMEZ.

### Satır 869
- BM-SORU-46 (KULLANICI KARARI 11.12.2026 19:56 UTC; AYNEN: "önerilerinin hepsini uygun"): 2.5.3 plan taslağının sekiz sorusu ÖNERİYLE yanıtlandı — F-1 = B (Gider Ödemesi kodu Ödeme Hatırlatma ile 2.5.4'te, BM-PG-2 sırasıyla; 2.5.3'te yalnız kılavuz hap bilgisi), F-2 = A (2.5.4 Ödeme Hatırlatma + Gider Ödemesi, 2.5.5 Gelir Tablosu / Bilanço), F-3 = A (2.5.3 = ÇEKİRDEK: P00, KB-1, KB-2, P0, P1, P2, G1, P3a, P3b, P4a, P4b; kalan paketler kesme sırasıyla 2.5.4 listesine; çekirdek bitince bitiş çizgisi kuralları 2.5.3'e de), F-4 = A (S-BRLD-1 = A belge günü esas; S-BRLD-2 = A şüpheli devir satırı kalemlere bölünür — ders 43, kullanıcının kendi iletisi), F-5 = A (2.5.2'de yazılmış iadelerin kestiği taksit kaydı güncellemede olay sırasından yeniden kurulur, sonuç 2.5.1 ile aynı; okunamayan dosyada B'ye düşülür ve söylenir — ders 43), F-6 = A (mali müşavir kör noktaları 2.5.3'te yalnız inceleme), F-7 = A (Diğer Gider varsayılanı 659 kalır, formda 770 ipucu — ders 43), F-8 (a) = A (devirde defter türü şirket ayarından arşive), (b) = A (Muhasebe rolü Devir Raporu'nu okur). BAŞ MİMAR YORUMU (kullanıcıya gösterilir, değiştirebilir): bu ileti F-3 = A ile kapsamı da onayladığı için 2.5.3 PLANI ONAYLI sayılır; kod yine 2.5.2 PR'ı birleşip Açık iş 2.5.3'e geçince başlar. H-2 kör noktası (2.5.2 ile devredilmiş, S-KDVB-1 yoluna düşmüş dosyayı tanıyan uyarı) plan onayından önceki iletide gösterildi; 2.5.3'te ayrı soru olarak açılır.

### Satır 783
- BM-UD4586-DVR-1 (BAŞ MİMAR KARARI = A, 11.12.2026 10:25 UTC; kullanıcıya turun son iletisinde gösterilir, DEĞİŞTİREBİLİR): (1) KARAR: devirli dosyada aynı uzantı AYNI TURDA, temiz devam ajanıyla (ud4586c; ders 46): arşiv başvurulu (geçen yılın faturasına devirden sonra yazılmış) ve kuralına giren iade, faturanın yeni yıla taşınan KENDİ kartının açık taksitlerini ownReturnLinks'in AYNI kuralıyla kapatır; beklenen sayılar devirli = devirsiz (devir ilkesi; S-D4A11-3 = A emsali) — YENİ PARA KURALI DEĞİL (ders 40 / 43): S-UD4586-1 = A'nın soru metni 'kilitten / devirden sonra … devirli her dosyada açılabilir (uç durum değil)' diyordu ve kullanıcı AYNEN 'başka hatalarda çıkarsa onları da yapalım' dedi. (2) NEDEN ŞİMDİ: para sayısı (gecikmiş borç eksik, kartta hayalet açık taksit) — S-BITIS-1 = A'nın (2) sınıfı; devirsiz düzelince devirli ↔ devirsiz karşılaştıran kâhin / mutabakat senaryoları ayrışır → birleşimden önce kapanmalı. (3) ÖTEKİ SEÇENEKLER: B (BİLİNEN SINIR + 2.5.3) devirli her dosyada gecikmişi eksik gösterir ve devir ilkesini bozar; C ('uç durum') değil — her devirli dosyada açılabilir. (4) BEDEL: ajan ~2–2,5 saat (ANA YANIT ~60–90 dk) + ana oturum yeniden koşusu + bütün UD4586 farkına TEK dar kontrol → yeni aday ~2–3 saat kayar. (5) KAPSAM: yalnız bu bağ; devir iş parçacığı, plan okuyucu, takas, Devri Yenile / Geri Al koduna dokunulmaz (yalnız gerekirse gerekçeyle iadenin arşiv yolu); 1 M bellek sorusu (S-1M-1) bundan bağımsız.
