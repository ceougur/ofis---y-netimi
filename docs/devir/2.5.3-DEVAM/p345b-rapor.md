ANA YANIT HAZIR: d0600b03f (kod + testler; kanıt 5b87315c5) (2026-12-14 00:35 UTC)

# P345b raporu — dar kontrol dk-p345'in iki bulgusu (2.5.3; ajan p345b)

Taban: t253-p345 = d1e6a4dd3 (doğrulandı). Yedek dalı: claude/ajan-253-p345b. Ortam (bitişte): yük 0,94 / 4 çekirdek, bellek boş 12 GB, disk boş 29 GB.

SÜREN KOŞU: yok (bütün koşular bitti; sonuçlar aşağıda).

## 1. Değişen gözlenebilir davranış (önce → sonra)

### Madde 1 — YÜKSEK-1 (P4a; S-BRLD-2 = A, F-4 = A)
- Ekranlar: Raporlar › Tüm Raporlar › Alacak Yaşlandırma (yıl sonu devri yapılmış dosya), Yıl Sonu Devri › Devir Raporu (Şüpheli Alacak satırı), Devri Yenile.
- S1 — girdinin örneği (kart 3.000, Kayıt Tarihi 01.09.2026, taksitler 20.09 / 20.10 / 20.11; şüpheli 2.000 (10.12.2026); K 31.12.2026; rapor günü 05.01.2027):
  - ÖNCE (devirli): 90+ 2.000 · 61–90 0 · 31–60 1.000, Vade Gecikme 126; veri tabanında TEK parça `:1k` 2.000 (Vade 2026-09-01 = kartın kayıt günü); Devir Raporu'nda kırılım yok.
  - SONRA (devirli): 90+ 1.000 · 61–90 1.000 · 31–60 1.000, Vade Gecikme 107 = devirsiz; iki parça `:1k` 1.000 (2026-09-20) + `:2k` 1.000 (2026-10-20);
    Devir Raporu: "Kalemler: 1.000,00 TL (20.09.2026), 1.000,00 TL (20.10.2026)".
- S2 — ikinci veri (kart 2.000, Kayıt 01.06.2026, elle taksitler 10.07 / 25.11 (1.000'er) + satış faturası 1.000 (belge 01.09, vade 20.10); şüpheli 2.500 (10.12.2026)):
  - ÖNCE (devirli): 90+ 1.500 · 61–90 1.000 · 31–60 500, Vade Gecikme 218; parçalar 1.500 (01.06.2026) + 1.000 (20.10.2026).
  - SONRA (devirli): 90+ 1.000 · 61–90 1.000 · 31–60 1.000, Vade Gecikme 179 = devirsiz; parçalar 1.000 (10.07) + 1.000 (20.10, fatura) + 500 (25.11);
    Devir Raporu: "Kalemler: 1.000,00 TL (10.07.2026), 1.000,00 TL (20.10.2026), 500,00 TL (25.11.2026)".
- Değişmeyen (testte): Toplam, Toplam Gecikmiş, Şüpheli sütunu, cari kartı bakiye / gecikmiş, Mizan 120 / 128 / 129 devirli = devirsiz.
- Hangi taksitin şüpheli payına girdiği programın KENDİ borç sırasındaki payından (kalemin `doubtful` payı) okunur — ajan seçmedi; kod yalnız payın GÜNÜNÜ değiştirir. Göç yok (gün satırın Vade Tarihi'nde; 2. devirde taşınan parça zaten vadeyle okunuyordu).
- Ekran: aynı veri devirsiz ve devirli dosyada Alacak Yaşlandırma EKRANDA birebir (S1 107 · 31–60 1.000 · 61–90 1.000 · 90+ 1.000; S2 179 · 1.000 · 1.000 · 1.000; TOPLAM satırı 2.000 / 2.000 / 2.000 · Şüpheli 4.500 · 6.000).

### Madde 2 — ORTA-2 (P3b; yalnız ileti)
- Ekran: dönem kilidi reddi (409 period-locked) gelen her yol — yeni kayıt, fatura iptali, kart aktarımı, Silinenler'den geri getirme, düzenleme, silme; faturada ön hesap uyarısı (Toplamlar kutusu).
- ÖNCE: "Yapılacaklar: (1) Kaydı 08.06.2026 ya da sonraki bir tarihle girin. (2) Kilitli dönemde değişiklik gerekiyorsa …"
- SONRA: "Yapılacaklar: (1) Yeni bir kayıt giriyorsanız tarihini 08.06.2026 ya da sonraki bir gün seçin. (2) Kilitli dönemde değişiklik gerekiyorsa …"
- 2. adım, Gidilecek yer ("Yönetim › Sistem › Dönem Kilidi"), "Verileriniz değişmedi." AYNEN. Bağlı tahsilat (period-locked-bond) iletisi DEĞİŞMEDİ (zaten 1. adımı yoktu).
- Yanıt kodu 409, `code`, `lockedUntil`, ret kararları ve veri tabanı eski = yeni (kilit-iletileri-p3b-253 Y4: code period-locked, lockedUntil 2027-01-03, kasa satırı yazılmadı; silinenler-donem-kilidi-244: 409 + Silinenler'de kalır).
- Tek yardımcıda (server/lib/period.mjs periodLockedIletisi); yol başına bayrak YOK.
- DEVİR NEDEN DURDU: devrin kendi iletileri DEĞİŞMEDİ. (Komşu not: devrin 'devir-closed' iletisinde aynı kalıp duruyor — bkz. §11.)

## 2. Değişen dosyalar
- server/lib/devir/plan.mjs — doubtfulShares: taksit kartı kalemi (`planId` — taksit, kart kalanı, taksit iadesi) de kalemin vadesiyle (`item.vade || item.date`).
- server/lib/period.mjs — periodLockedIletisi: 1. adım nötr.
- test/devir-p4a-yaslandirma-253.test.mjs — yeni describe "2.5.3 P345b" (S1 + S2; dilimler + Vade Gecikme, veri tabanı parçaları, Devir Raporu, Mizan, Devri Yenile).
- Beklentisi BİLEREK güncellenen (ders 28; `git grep -n "sonraki bir tarihle girin" -- test` ile bulundu):
  test/kilit-iletileri-p3b-253.test.mjs (Y4), test/devir-d4a9-ileti.test.mjs, test/fatura-244-numara-tarih-onay.test.mjs, test/silinenler-donem-kilidi-244.test.mjs, test/e2e/gg244-numara-tarih-onay.mjs.
  DOKUNULMAYAN: test/kilit-iletileri-p3b-253.test.mjs:78 (Y1) ve test/devir-d4a1-taban.test.mjs:28 — bunlar devrin 'devir-closed' iletisi (server/lib/devir/kurallar.mjs), kapsam dışı.

## 3. Madde tablosu
| B satırı | Yapılan | Test | Durum |
|---|---|---|---|
| YÜKSEK-1 (P4a, B 236 / S-BRLD-2 = A) | doubtfulShares gün koşuluna `planId` | devir-p4a-yaslandirma-253 › "2.5.3 P345b" (6 test) | YAPILDI — yeni iki TZ yeşil, eski kırmızı, 4/4 mutant öldü |
| ORTA-2 (P3b, B 219 / B 230) | 1. adım nötr cümle | kilit-iletileri-p3b-253 Y4, devir-d4a9-ileti, fatura-244, silinenler-244, e2e gg244 | YAPILDI — yeni iki TZ yeşil, eski kırmızı (eski cümle) |

## 4. Yeni / değişen testlerin eski kodda kırmızısı (t253-p345, AYRI kopya `git worktree add --detach`) ve yeni kodda yeşili
- Madde 1 (p345b-eski-m1-UTC): 2/6 geçti, 4 başarısız. NEDEN (okundu): "devirli S1 dilimleri" — gelen [0,0,1000,0,2000,…] / '126', beklenen [0,0,1000,1000,1000,…] / '107'; veri tabanı S1 tek parça; Devir Raporu S1 kırılımsız, S2 "1.500,00 TL (01.06.2026)"; Devri Yenile S1 tek parça 1.500 (2026-09-01). Devirsiz satırı ve Mizan yeşil (değişmeyenler).
- Madde 2 (p345b-eski-m2-UTC): 26/32 geçti, 6 başarısız — hepsi eski cümle: Y4 "Input: 'Kaydı 04.01.2027 ya da sonraki bir tarihle girin.'", d4a9 kart metni, fatura-244 ön hesap, silinenler-244 üç test (LOCK_TEXT kalıbı).
- e2e gg244 (p345b-eski-e2e-gg244-UTC): 39/40 — yalnız "dönem kilidi uyarısı" düştü (eski cümle).
- Yeni kod: çekirdek (5 dosya) UTC 49/49, Europe/Istanbul 49/49; e2e gg244 UTC 40/40, Europe/Istanbul 40/40.

## 5. Değişen alanın testleri (test/devir*.test.mjs + test/*kilit*.test.mjs + test/*yaslandirma*.test.mjs = 180 dosya; 4 parça × iki TZ)
| Parça | UTC | Europe/Istanbul |
|---|---|---|
| p1 (45 dosya) | 305/305 | 305/305 |
| p2 | 283/283 | 283/283 |
| p3 | 489/489 | 489/489 |
| p4 | 472/472 | 472/472 |
Toplam 1.549 / 1.549, iki TZ, 0 başarısız / iptal / atlanan. Not: p1 UTC'nin İLK koşusu 3 iptal verdi (BELİRSİZ — ders 2): test/c7b-goc52-kilit-izi-250 v2.4.9 kodunu boş TMPDIR önbelleğine iki süreç aynı anda çıkarırken ENOENT (test/guvenilirlik/surumler.mjs checkoutTag — önbellek yarışı; ürünle ilgisi yok); önbellek dolunca yeniden koşu 305/305 (ilk koşunun kanıtı `p345b-alan-p1-UTC-ilk-onbellek-yarisi`). Kaynak tarayıcılar (ders 58 listesi) 78/78.

## 6. Kabul koşullarının sayıları (girdi §BULGU 1 ile birebir)
- Devirsiz S1: 90+ 1.000 · 61–90 1.000 · 31–60 1.000, Vade Gecikme 107 (veri tabanından değil, yanıt gövdesinden; ekranda da aynı).
- Devirli S1 bugün (eski) 90+ 2.000 · 61–90 0 · 31–60 1.000, VG 126 → yeni = devirsiz.
- Toplam 3.000, bakiye 3.000, gecikmiş 1.000; Mizan (devirli = devirsiz, iki cari birlikte) 120 = 1.500, 128 = 4.500, 129 boş.

## 7. DERS 59 TABLOSU
| Test | Beklenen | Ayırt ettiği yanlış yollar (gelen) | Ayırt edemediği |
|---|---|---|---|
| S1 dilimler + VG | 90+ 1.000 · 61–90 1.000 · 31–60 1.000 · VG 107 | kartın kayıt günü: 90+ 2.000 / VG 126 · ilk taksit: 90+ 2.000 / VG 107 · şüpheli paylı son taksit: 61–90 2.000 / VG 77 · kartın son taksiti (20.11): 31–60 3.000 · tek parça (en eski gün): 90+ 2.000 | S1'de 'ilk taksit' = 'tek parça' (aynı dilim, aynı VG) → S2 ayırır |
| S2 dilimler + VG | 90+ 1.000 · 61–90 1.000 · 31–60 1.000 · VG 179 | kayıt günü: 90+ 1.500 / 61–90 1.000 / 31–60 500 / VG 218 · ilk taksit: aynı dilim / VG 179 · son taksit: 61–90 1.000 / 31–60 2.000 / VG 77 · tek parça: 90+ 2.500 / 31–60 500 · fatura payını faturasız sayan: Faturasız sütunu dolu | S2'de 'ilk taksit' ile 'kayıt günü' dilimleri aynı → VG (179 / 218) ayırır |
| Veri tabanı parçaları | S1 [1.000 20.09, 1.000 20.10]; S2 [1.000 10.07, 1.000 20.10, 500 25.11] | tek parça, kayıt günü, ilk / son taksit, sıra değişikliği (programın kendi borç sırası) | — |
| Devir Raporu kırılımı | "Kalemler: …" yukarıdaki gün / tutarlarla | kırılımsız tek parça, kayıt günü | — |
| Devri Yenile (S1 Aralık tahsilatı 500) | yenilenmiş parçaların günü ∈ {20.09, 20.10, 20.11}, toplam = devirsiz şüpheli; yaşlandırma devirsiz eşle birebir; S2 değişmez | yenilemede eski yol (01.09) | hangi taksitin payının küçüldüğü programın borç sırasına bırakıldı (elle yazılmadı) |
| Madde 2 cümlesi | "(1) Yeni bir kayıt giriyorsanız tarihini <kilit+1> ya da sonraki bir gün seçin." | eski cümle; günü kilit yerine kilit+1 yazmayan | bond iletisi (1. adım yok) bu testlerle ayrıca sınanmadı — değişmedi |

## 8. Mutant tablosu (para çekirdeği; mutant copy b2a9addbc; `--test-name-pattern P345b`, UTC)
| Mutant | Değişiklik | Sonuç | Gelen (devirli S1 / S2) |
|---|---|---|---|
| M1 | taksit kartı payı kartın kayıt gününden (eski yol) | ÖLDÜ (4/6 kırmızı) | S1 90+ 2.000, VG 126 / S2 90+ 1.500, 31–60 500, VG 218 |
| M2 | kart payı ilk şüpheli taksitin vadesinde | ÖLDÜ (4/6) | S1 90+ 2.000, VG 107 / S2 90+ 1.500, 31–60 500, VG 179 |
| M3 | kart payı son şüpheli taksitin vadesinde | ÖLDÜ (4/6) | S1 61–90 2.000, VG 77 / S2 61–90 1.000, 31–60 2.000, VG 77 |
| M4 | kaydın payı tek parçada birleşir (ilk günle) | ÖLDÜ (4/6) | S1 90+ 2.000, VG 107 / S2 90+ 2.500, 31–60 500 |
Fark dosyaları docs/kanit/2026-12-14/p345b-mutant-M*-fark.txt.

## 9. KOMŞU LİSTESİ (ana oturum koşacak — ders 10 / 60)
- Madde 1 (para çekirdeği komşusu): `git grep -l -E "DOUBTFUL_PIECE_LINE|devir-%-supheli|Kalemler: " -- test` →
  test/birlesik-d-ktb-supheli-252.test.mjs, test/devir-d4a5-supheli.test.mjs, test/devir-d4a9-kg17.test.mjs, test/devir-p4a-yaslandirma-253.test.mjs, test/kilit2-pos-olcum.mjs;
  + BÜTÜN mutabakat ve güvenilirlik testleri (ders 60; `npm run test:mutabakat`, `npm run test:guvenilirlik`) + kâhin ↔ program (`npm run test:kahin-cari`, `npm run test:kahin-defter`; test/bagimsiz/cari/model.py şüpheli parçasını okur — ajan OKUMADI)
  + e2e: test/e2e/senaryo-supheli-230.mjs, senaryo-d5t3-b5.mjs, senaryo-d5-devir-252.mjs (Alacak Yaşlandırma / devir ekranı).
- Madde 2: `git grep -l -E "period-locked|Yapılacaklar: |neYapmali" -- test ':!test/bagimsiz'` (57 + 56 dosya; çoğu yalnız kod / ilk cümle okur). Beklentisi cümleyi içerenlerin TAMAMI güncellendi (`git grep -n "sonraki bir tarihle girin" -- test` artık yalnız devir-closed satırlarını döker: kilit-iletileri-p3b-253:78, devir-d4a1-taban:28).
  e2e: test/e2e/gg244-numara-tarih-onay.mjs (koşuldu), test/e2e/senaryo-kilit-iletileri-253.mjs, senaryo-kilit*-25x.mjs (cümleyi beklemiyor; koşulmadı).
- Ajanın koştuğu alan testi listesi (180 dosya) §5'te; tam `npm test` ve e2e yığını ana oturumda.

## 10. Ekran görüntüleri (BAKILDI)
- docs/kanit/2026-12-14/p345b-alacak-yaslandirma-devirsiz.png, p345b-alacak-yaslandirma-devirli.png — iki dosyada tablo ve özet kutuları birebir (S1 107, S2 179; TOPLAM 2.000 / 2.000 / 2.000; Şüpheli 4.500).
- docs/kanit/2026-12-14/p345b-kilit-iletisi-fatura.png (+ -tam) — faturanın Toplamlar kutusunda yeni 1. adım; cümle düzeninde, kutu taşmıyor. Yeni denetim / düğme yok (ders 57 karşılaştırması gerekmedi).
- Betikler: p345b-ekran-betigi.mjs.txt (depoya test olarak girmedi), p345b-gg244-ekran-farki.txt (gg244'e eklenen iki ekran görüntüsü satırı).

## 11. KULLANICIYA SORULMALI
- Yok (madde 1 kullanıcı kararıyla — S-BRLD-2 = A; madde 2 ÖNERİ uygulandı).

## 12. BAŞ MİMAR KARARI GEREKİYOR
- Devrin 'devir-closed' reddi (server/lib/devir/kurallar.mjs:48, kapsam DIŞI — Alan'da yok, dokunulmadı) aynı kalıbı taşıyor: "Kaydı 01.01.2027 ya da sonraki bir tarihle girin" + devir düzeltme adımları; devredilmiş güne ait VAR OLAN kaydı değiştiren yollarda (iptal, aktarım, geri getirme, düzenleme, silme) ORTA-2 ile aynı yanlış yön. ÖNERİ: aynı nötr cümle ("Yeni bir kayıt giriyorsanız tarihini 01.01.2027 ya da sonraki bir gün seçin"); dokunan testler kilit-iletileri-p3b-253:78 (Y1) ve devir-d4a1-taban:28 + DEVİR NEDEN DURDU katalog testleri. Para / kural değişmez. Ana oturum bu turda mı (dar kontrol farkına girer) sonraki turda mı karar verir.

## 13. SONRAKİ SÜRÜME
- test/guvenilirlik/surumler.mjs checkoutTag önbellek yarışı (boş TMPDIR'de iki test dosyası aynı etiketi aynı anda çıkarınca ENOENT → iptal). Test aracı; ürünü etkilemez (20.11 kuralı).

## 14. DOĞRULANMADI
- Madde 2'nin değiştirme yollarından fatura İPTALİ ve kart AKTARIMI ekranda (dk-p345 s4 betiği) yeniden koşulmadı; yardımcı tek olduğu için aynı cümleyi alır (silinenler-244 geri getirme yolu ve d4a9 kart yolu testte yeşil).

## 15. DENENMEYEN
- Tam `npm test`, e2e yığını, komşu taraması, mutabakat / güvenilirlik, kâhin karşılaştırması, hız ölçümü (görev gereği ana oturumda).
- Eski kod kırmızısı yalnız UTC'de (yeni kod iki TZ).
- Windows (dosyaya dokunan yeni test yok; CI'de ana oturum).

## 16. CI listesine eklenecek
- Yok (yeni e2e dosyası açılmadı; gg244 zaten listede).

## 17. Kılavuz metni önerisi (kılavuza dokunulmadı)
- "Kilitli döneme ait bir kaydı değiştiremiyorsanız: yeni kayıt giriyorsanız tarihini kilidin ertesi günü ya da sonrası seçin; var olan kaydı değiştirmeniz gerekiyorsa yöneticiniz Yönetim › Sistem › Dönem Kilidi'nden kilidi geçici olarak geri alır, değişiklikten sonra yeniden kilitler."

## 18. Commit listesi
- b2a9addbc 2.5.3 P345b: taksit kartındaki şüpheli payı taksit vadesiyle bölünür; kilit iletisinin 1. adımı nötr
- d0600b03f 2.5.3 P345b: ders 59 yorumu mutant sonuçlarıyla (son taksit yolu)
- 5b87315c5 Kanıt: eski kod kırmızısı, yeni çekirdek iki TZ, dört mutant
- c6634e6d7 rapor taslağı (ANA YANIT HAZIR)
- 61590abce Kanıt: alan testleri 4 × 2 TZ, gg244 e2e, ekran görüntüleri, kaynak tarayıcılar
- (bu rapor commit'i)

## 19. Ana oturumun yeniden koşacağı komutlar
```
# yeni kod (iki TZ)
TZ=UTC HUKUK_LICENSE_URL=http://127.0.0.1:9 node tools/kanit.mjs kos p345b-yeni -- node --test test/devir-p4a-yaslandirma-253.test.mjs test/kilit-iletileri-p3b-253.test.mjs test/devir-d4a9-ileti.test.mjs test/fatura-244-numara-tarih-onay.test.mjs test/silinenler-donem-kilidi-244.test.mjs
TZ=Europe/Istanbul … (aynı)
PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 npm run test:gg244-numara-tarih-onay
# eski kod kırmızısı: git worktree add --detach <kopya> t253-p345; yukarıdaki 6 test dosyasını kopyaya al; aynı komutlar (madde 1 için --test-name-pattern "P345b")
# komşular: §9
```
