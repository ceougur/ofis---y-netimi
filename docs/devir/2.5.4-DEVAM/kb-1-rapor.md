ANA YANIT HAZIR: 8f520f801 (13:40 UTC)

# kb-1 — cari kâhini bakım 48 raporu (2.5.4)

## Sonuç
- Dört karar da kural değiştirmedi; 11 yeni elle senaryo (k48-01 … k48-11, 540 denetim) farksız. Eski kâhinde 10'u zaten doğruydu.
- BİR KÂHİN HATASI bulundu ve düzeltildi (k48-10): aynı caride kilit varken iki iade yazılınca, kilit kalkınca kart sayıları tek kartta yanlış (600; doğrusu 300), iki kartta hiç yazılmıyordu.
- Tabandaki 198 senaryonun hiçbir beklenen sayısı değişmedi (BEKLENMEYEN 0); `--kural 2.4.9` farksız.
- Öz test iki saat diliminde 22.447 / 22.447. Mutant 502 – 506 ve eski kâhin beklenen nedenle kırmızı.

## Kanıt (docs/kanit/2026-12-22/)
| Koşu | Çıkış | Sayı |
|---|---|---|
| kb-1-oz-test-utc, kb-1-oz-test-europeistanbul | 0, 0 | 22.447 / 22.447, 0 atlanan (ikisi de) |
| kb-1-kirmizi-utc, kb-1-kirmizi-europeistanbul | 0, 0 | 7 / 7 (mutantsız yeşil, 5 mutant ve eski kâhin beklenen değerle kırmızı) |
| kb-1-fark-2.5.0.txt (eski ↔ yeni, 209 senaryo, 34.481 anahtar) | 1 | 89 fark, hepsi k48-10'un k2 anında |
| kb-1-fark-2.4.9.txt (209 senaryo, 24.169 anahtar) | 0 | 0 fark |

Öz testlerin damgası 59e817a (İstanbul) ve 53923d3 (UTC): model, öz test ve senaryolar 59e817a'dan beri aynı; sonraki commit'ler yalnız belge ve kanıt.

## Mutantlar
| No | Yanlış kural | Kırmızı anahtar | Elle → mutant |
|---|---|---|---|
| 502 | Kilit kalkınca kart ikinci kez küçülür | k48-10 k2 K1PA Toplam | 600 → 300 |
| 503 | Kilitli iade taksitlere kart tahsilatından önce yerleşir | k48-07 KMB taksit 1 Ödenen | 100 → 0 |
| 504 | Şüpheliye alınan tutar belge açığından düşer | k48-05 XSA açık | 3.600 → 0 |
| 505 | Yeni yıl tarihli iade faturasına bağlanmaz | k48-01 A gecikmiş | 1.000 → 400 |
| 506 | Önceki kilitli iade yok sayılır (eski kâhinin hâli) | k48-10 k2 K1PE Toplam | 300 → 600 |

502 – 505'i eski senaryolar da yakalıyor; 506'yı yalnız k48-10.

## DERS 59 (tam metin her senaryonun açıklamasında)
| Senaryo | Ayırdığı yanlış yol | Ayırt EDEMEDİĞİ |
|---|---|---|
| k48-01 / 02 | İadeyi bağsız dağıtan (505), iki kez sayan, kartı büyük tutan | 01: küçülmenin hangi taksitten başladığı; 02: bağsız dağıtımın gecikmişi (Toplam ayırır) |
| k48-03 / 04 | Kilitli 300'ü D'ye kaydıran, 04.01 ödemesini D'ye yazan | Bağı düşüren yol (d66 ayırır) |
| k48-05 | Belge açığından düşen (504), bağlı ödemeyi en eskiden dağıtan | SI'de iki faturanın kendi arasındaki sıra |
| k48-06 / 09 | Kilitsiz iadede kartı küçültmeyen; son taksitten kesen (09) | 06: avans payı cümlesi (elle, sürücüde) |
| k48-07 / 08 | İadeyi tahsilattan önce yerleştiren (503), iki kez küçülten (502) | — |
| k48-10 / 11 | İki kez küçülten, iki iadeyi tek sayan, yeniden kilitte büyütmeyen | — |

## Değişen anahtarlar (tam liste: kb-1-fark-2.5.0.txt)
- Tabandaki senaryolarda değişen, yeni ya da kalkan: YOK. Yeni: k48-01 … k48-11'in anahtarları.
- Eski ↔ yeni kâhin farkı yalnız k48-10 k2: PC, PD, PE carilerinin gecikmişi, faturaları, kartları ve takvim kalemleri.
- YAPIM-ASAMASI.json okunmadı / yazılmadı; yeniden üretimi ana oturumda.

## BAĞIMSIZ GÖZ BAKSIN — elle beklentisi modelden SONRA düzeltilen yerler
- k48-10 PC / PD, kilitli hâl: ilk elle tablom Kalan 600 / 600 (PD 500 / 600) idi, model 300 / 900 (PD 200 / 900) verdi. Beklentiyi §47 Y35-13 (a) metniyle düzelttim: kilitli iadenin faturada kapatacağı açık yoksa
  tutar bağsızdır ve vadesi en önce gelen taksite gider. Metin iki kartlı hâli örneklemiyor. Bakiye, Toplam (900 / 900) ve gecikmiş (0) iki okumada aynı. Program 600 / 600 verirse fark buradan okunur.
- k48-06: FVA / FVB'de kart toplamı yerine fatura açığı (500 / 600) denetlenir; VC gecikmişi (elle 50) eski SK-15 susmasında.

## KULLANICIYA SORULMALI
- Yeni soru yok.

## BAŞ MİMAR KARARI GEREKİYOR
- PC / PD kilitli hâl okumasının onayı (yukarıdaki madde). Onaylanmazsa para kuralı sorusudur (ders 43).

## SÜRÜCÜ İÇİN
- Devir eşi 31.12.2026: k48-01, k48-02 (iade adımlarından sonra); k48-03, k48-04 (t2-T'den sonra); k48-05 (cari cari, senaryonun açıklamasında). Adımların tamamı senaryo dosyalarında.
- Kâhin dilinde kurulamayan 1.3, elle: (a) Toplam 900, Kalan 500, taksitler 400 / 100 / 400, bakiye 500; (b) 700 iade 300 / 300, 800 iade 200 / 200; (c) bakiye 0 ve −400.
- 1.4 avans payı, elle: VA 100, VB 0, VC 0, VD 100, VE 0 (çıktı anahtarı yok).

## README yerine KARARLAR dizini
- test/bagimsiz/cari/README.md tabanda ve geçmişte yok; girdinin §2'si uygulandı. KARARLAR.md'nin başında 44 satırlık "GÜNCEL KURALLAR DİZİNİ" (commit c56bd588f); taban metninin aynen durduğu betikle doğrulandı.
- Tohum 48 ile seçilen on satır bölüm metninin ilk cümleleriyle karşılaştırıldı: 10 / 10 uyuştu. Öbür 34 satırda yalnız bölüm ve madde numarasının varlığı denetlendi.
- KARARLAR.md'nin satır numaraları kaydı; satır numarasıyla atıf yapan belge varsa eskir (aranmadı).

## DOĞRULANMADI / DENENMEDİ
- Programla karşılaştırma (kos.mjs, test:kahin-cari), tam mutasyon, tohum taraması, tam npm test, e2e: ana oturumda.
- 1.1 (e) (girdide ikinci faturanın yönü / tutarı ve mahsup belgeleri yok); 1.2 (l) (Y33-5 susması); 1.2 (c) (e) (f) (g) (h) gecikmişi (S138 = C susması).
- k48-03 / k48-04 bağı düşüren yolu ayırt etmez; onu d66 ayırır.

## Komşular (git grep, ana oturum koşacak; içerikleri okunmadı)
- test/: izt-izleyen-tur-250, p1b-iade-taksit-253, p1c-kapsayan-kart-253, p1d-kilit-kalkar-kayit-253, supheli-degersiz-s264-250, supheli-degersiz-siniri-m2-251, yapim-asamasi-kapisi; ayrıca
  test/fixtures/kilit3-zincir.mjs, test/fixtures/m2-degersiz-senaryo.mjs, test/mutabakat/motor.mjs, test/r2-249/komsu-zincir.sh. Yeni dosyalar için ders 58 tarayıcıları.

## Okunan dosyalar
- Görev metni, kb-1-girdi.md, CLAUDE.md, KARARLAR.md (bölümler), model.py ve oz-test.py (ilgili yerler), eski kb1g kanıt adları (yalnız liste). Program kodu, öbür kâhinler ve kos.mjs içeriği okunmadı.
- KURAL KAYMASI: komşu listesi için `git grep -l` program testlerinin ve öbür kâhinlerin ADLARINI gösterdi; içerik açılmadı.
