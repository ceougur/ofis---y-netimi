# DZ1 — 2.5.3 Dalga 0 TEK DÜZELTME TURU (P3a alanı) — GİRDİ

Ana oturum yazdı (12.12.2026; üretici `docs/devir/2.5.3-DEVAM/dz1-uret.py` — metinler iş listesi D'den AYNEN kesildi).

## 1. Dayanak (AYNEN)

- KULLANICI KURALI — ÖZ ELEŞTİRİ (1) (10.12.2026, AYNEN: "önerini uygula, öz eleştirelerini bundan sonraki adımlarda göz önünde tut"): bulgu başına tur
  açılmaz — bulgular toplanır, bir turda düzeltilir.
- Dar kontrol A (P0 + P4b) kararı: "KARAR: P0 ve P4b için düzeltme GEREKMEZ; TEK DÜZELTME TURU yalnız P3a'nın dört maddesiyle (P3A-YU-1, DKB DÜŞÜK-1 / -2 / -3) açılır (D BM-253-DZ1-0)."

## 2. Maddeler — kaynak metinler (AYNEN)

### M1 — P3A-YU-1 (iş listesi D BM-253-D0-R)
(2) P3A-YU-1 (YENİDEN ÜRETİLDİ — ana oturum, iki TZ; ürün yarışı, sayı değişmez): yeni uçtan uca senaryo (senaryo-p3a-devir-253) ana oturumda iki TZ'de 24/25 — 'ikinci Denetle tamam → rapordan eski neden kalktı' düştü (ajanın koşusunda 25/25: sonuç zamanlamaya bağlı). Kök neden (kod okundu — client/assets/hof-devir.js denetim yoklaması): denetim bitince ekran önce ESKİ önizlemeyle çiziliyor (durma raporu hâlâ içinde), önizleme SONRA eşzamansız tazeleniyor → 'Denetim Tamam' görünürken eski 'Devir Denetimi Tutmadı' nedeni bir an ekranda kalıyor. Sınıf: ürün için DÜŞÜK (bir an eski neden; tazelenince düzeliyor) + test kararsızlığı (bu senaryo CI listesine girecek — ders 20) → TEK DÜZELTME TURUNA (dar kontrol bulgularıyla birlikte; ÖZ ELEŞTİRİ (1)): önizleme tazelenmeden çizilmez; test raporun eski nedeni bırakmasını bekler; kırmızı önizleme yanıtı geciktirilerek ZORLA üretilir (ders 20). Senaryo ci.yml'ye düzeltmeden SONRA girer (P3a CI LİSTESİ).

### M2 — dar kontrol B DÜŞÜK-1 (2.5.2 ile yapılmış devrin SAKLI Devir Raporu yeni kodla açılınca 'Hareketler' Kod sütununda 32 iç tablo adı; PDF'te de — ham çıktı okundu; önceden de vardı) → TEK DÜZELTME TURUNA: rapor OKUNURKEN iç tablo adı Türkçe ada çevrilir (veri aynen; P3a'nın B 211 (2) maddesinin tamamlanması — devirli her müşteri bu raporu görür).

### M3 — dar kontrol B DÜŞÜK-2 (P3a GERİLEMESİ, yalnız görünüm: Geri Al penceresinin 'Dönülecek Yedek' satırında yedeği ALAN KİŞİ artık yok — sunucu başlığı 'Devir Öncesi Yedek · 2026 · 12.12.2026 08:29 · Ofis yöneticisi', pencere '12.12.2026 08:29 — Devir Öncesi Yedek (2026)'; saat iki TZ'de doğru — ham çıktı okundu) → TEK DÜZELTME TURUNA (kişi adı geri gelir).

### M4 — dar kontrol B DÜŞÜK-3 (Devir Raporu 'Modüller'de Stok Kodu olmayan ürünün Kod hücresi 'Stok · stock-<kimlik>'; iki kodda da) → TEK DÜZELTME TURUNA — BAŞ MİMAR KARARI: iç kimlik kullanıcıya görünüyor (kalite çıtası), aynı dosya, tek satır, tur zaten açılıyor (ÖZ ELEŞTİRİ (1): bulgular toplanır; ajan SONRAKİ SÜRÜM önermişti).

### Ana oturumun yeniden üretimi (iş listesi D BM-253-DKB-R)
YENİDEN ÜRETİLDİ (05:52 UTC, ana oturum — ders 16; ajanın iki betiği git nesnesinden, eski = t253-taban, yeni = t253-d3b, iş klasörü git dışında): DÜŞÜK-1 — 2.5.2 ile uygulanmış devrin saklı raporu yeni kodla açılınca Hareketler Kod sütununda 32 iç tablo adı, PDF'te de var (çıkış 0); DÜŞÜK-2 — iki TZ'de sunucu başlığında alan kişi ('Ofis yöneticisi') VAR, Geri Al penceresinin metninde YOK; saat iki TZ'de doğru (pencere metni istemci işlevinin betikte çalıştırılmasıyla okundu — gerçek tarayıcı ekranı birleşim adayının ekran yürüyüşünde). Kanıt: claude/ajan-253-ana yedek-ana/d3/dkb-yu (c0e95d3c9).

## 3. BAŞ MİMAR KARARLARI (bu tur için; kullanıcıya gösterilir, değiştirebilir)

- K1 — SAKLI RAPOR: 2.5.2 ile yapılmış devirlerin saklı Devir Raporu OKUMA ANINDA çevrilir (ekran, PDF, Excel aynı); saklı veri DEĞİŞMEZ (yeniden yazılmaz).
  Çeviri yeni raporların kullandığı TEK eşleme tablosundan yapılır (iki ayrı liste YOK).
- K2 — M4 GÖSTERİMİ: Kod hücresinde iç kimlik HİÇBİR yerde görünmez. Programın öbür stok raporlarında (Stok Özeti, Stok Değerleme) Stok Kodu olmayan ürün
  için kullanılan gösterim neyse o kullanılır; öyle bir gösterim yoksa ürün adı. Saklı raporlarda aynı satırın açıklamasındaki ürün adından (açıklamanın
  ' — ' öncesi) alınır — veri tabanı araması YOK.
- K3 — M3: yedeği alan kişi sunucu yanıtının YAPILANDIRILMIŞ bir alanından gelir (yanıtta yoksa eklenir); başlık metni ayrıştırılmaz. Okunur ad ve saat
  P3a'nın B 223 biçiminde kalır; iki saat diliminde doğru saat korunur (B 225).
- K4 — TEST VERİSİ (test kuralı: test verisi programın kendisinin ürettiği veridir): M2 / M4'ün saklı rapor kanıtı GERÇEK 2.5.2 koduyla (t253-taban =
  yayındaki 2.5.2'nin kodu) üretilir — aşağıdaki betikle; kalıcı testin (CI'de koşan) saklı rapor biçimi bu koşunun ham çıktısından AYNEN alınır (32 iç
  tablo adı, stok satırı biçimi); biçim elle uydurulmaz.
- K5 — M1'in kırmızısı ZORLA üretilir (ders 20): ön izleme yanıtı TEST İÇİNDEN geciktirilir (istek yakalama); ürün koduna test kancası eklemek
  gerekiyorsa DUR — 'BAŞ MİMAR KARARI GEREKİYOR'. Süre uzatma / yeniden deneme YOK.
- K6 — CI LİSTESİ: `test/e2e/senaryo-p3a-devir-253.mjs` bu turdan SONRA ana oturumca ci.yml'ye eklenir (P3a CI LİSTESİ; dar kontrol B DÜŞÜK-4) — ajan
  EKLEMEZ.

## 4. Kaynaklar (okuması serbest)

- Dar kontrol B'nin iki yeniden üretim betiği ve ana oturumun ham çıktıları (ana yedek dalında):
  `git fetch origin claude/ajan-253-ana` → `git show FETCH_HEAD:yedek-ana/d3/dkb-yu/<dosya>` — dosyalar: `eski-rapor-tablo-adi.mjs`,
  `geri-al-yedek-adi.mjs`, `eski-rapor-tablo-adi-utc.out`, `geri-al-yedek-adi-UTC.out`, `geri-al-yedek-adi-Europe-Istanbul.out`. O dalın BAŞKA dosyası
  okunmaz. Kullanım: `node eski-rapor-tablo-adi.mjs <eski kök: t253-taban kopyası> <yeni kök> <iş klasörü (git DIŞINDA)>`; ardından
  `node geri-al-yedek-adi.mjs <yeni kök> <aynı iş klasörü>`.
- P3a paketinin girdisi `docs/devir/2.5.3-DEVAM/p3a-girdi.md` (B 211 (2), B 223, B 225 bağlamı).
