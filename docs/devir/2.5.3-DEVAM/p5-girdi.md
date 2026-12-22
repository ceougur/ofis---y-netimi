# P5 — İkinci devir: önceki yılın dönem sonucu — GİRDİ (AYNEN; üretici docs/devir/2.5.3-DEVAM/girdi-uret.py)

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

## 5. İlgili soru / karar kayıtları — docs/2.5.2-IS-LISTESI.md C ve D bölümleri (satır numarasıyla)

### Satır 290
- S-DKDV-1 (SORULACAK 03.12.2026 00:45 UTC; SORULDU 00:45 UTC turunun son iletisinde; YANITLANDI 03.12.2026 03:57 UTC = B (öneri) — D BM-SORU-1 — devir birleşiminin dar kontrolü ORTA-6; DEFTER kuralı → ders 43, 5 dk yetkisi YOK; KODLANMADI — yanıta kadar bugünkü davranış: devir DURUR; uç durum): Açılış Eşleştirme'de 'Eşleştirilecek Açılış Bakiyeleri'ni 590 Dönem Net Kârı'na dağıtmak programda serbest; böyle bir fiş varken yıl sonu devrinin denetimi durduruyor. Örnek: program 01.02.2026'da kullanılmaya başlanmış, açılış eşleştirmesinde 519'daki 50.000,00 → 500'e 40.000,00 + 590'a 10.000,00 (Mutabakat yeşil); devirde arşivin 590 / 591'i 22.373,00, planın dönem sonucu 12.373,00 → 'Arşiv 590 / 591 = Planın Dönem Sonucu' tutmuyor, ileti 'Mutabakat Testi'ni çalıştırın' diyor ama Mutabakat zaten yeşil (çıkmaz). A: eşleştirmeyle 590'a yazılan tutar ÖNCEKİ dönemin kârıdır — devirde 570 Geçmiş Yıllar Kârları'na aktarılır; arşivin dönem sonucu yalnız programdaki ayların sonucu (12.373,00). B (ÖNERİ): fiş 2026 içinde olduğu için tutar YILIN kârının parçasıdır (yıl ortasında programa geçen işletmenin önceki ayların kârı) — arşivde 590 = 22.373,00; devir denetimi planın dönem sonucunu 590 / 591 açılışıyla birlikte karşılaştırır; yeni yıla 22.373,00 geçmiş yıl kârı olarak aktarılır. C: Açılış Eşleştirme'de 590 hedef olamaz; var olan fiş için ön denetim açık cümleyle durdurur ('fişi K öncesi tarihle Ters Kaydet edip 570'e yazın'). D: uç durum böyle kalsın (BİLİNEN SINIR olarak yazılır; devir bu durumda durur). Yaygın programlarda nasıl: belgesi okunmadı (dayanak yazılmaz). Yanıt D4a TUR 2'ye (ya da D4b'nin sıradaki turuna) girer.

## 6. Ek — docs/devir/DEVIR-PLANI.md satır 432–436 (devir planı §11 karar 1 — kullanıcı 20.10.2026 onayı başlıkta)

## 11. Kararlar (kullanıcı, 20.10.2026: "verilecek bu 5 kararı en yaygın ve uygun hali neyse öyle yapalım")
Her biri yerli programların (Logo, Mikro, Netsis, Wolvox) yaygın uygulaması ve TDHP'ye göre baş mimarca seçildi.
1. **Sermaye / dönem sonucu:** Arşivde 6xx → 690 → 590 (kâr) / 591 (zarar). Yeni yıl açılış fişi bilanço hesaplarını AYNEN taşır; 590/591 de
   olduğu gibi açılır. 570 Geçmiş Yıllar Kârları / 580 Geçmiş Yıllar Zararları'na aktarım ve kâr dağıtımı mali müşavirin işidir (yaygın uygulama:
   genel kurul / beyanname sonrası); program bunu YAPMAZ. Gerekçe: değişmez "her bilanço hesabı kapanış = açılış" kuruşu kuruşuna korunur.

## 6. Ek — docs/devir/2.5.3-IS-LISTESI.md satır 183–183 (2.5.3 iş listesi D BM-253-P4A-R — bulgunun kaydı ve baş mimar okuması)

- BM-253-P4A-R (17:14 UTC): P4a BİTTİ (yedek dalı claude/ajan-253-p4a ucu 6ab9a4963; ana yanıt e1dbfa8e3; rapor docs/devir/2.5.3-DEVAM/p4a-rapor.md ajan ağacında). Ajan beyanı (ana oturum yeniden koşusu SIRADA): B 235 açık alıştan iade belge gününden dilimlenir (devirsiz T1 1–30 120); B 236 şüpheli devir satırı programın kalem payıyla bölünür (D1 90+ 1.000 / 31–60 1.000; devir, Devri Yenile, Devir Raporu 'Kalemler: …'); B 228 Faturasız Alacak düzeldi; Mizan / bakiye değişmez. Yeni kod iki TZ 17/17, alan 78 dosya 1.008/1.008 (UTC), eski kod (t253-p2-brl) 13/17 kırmızı nedenleriyle; mutant M2/M1b/M3b/M4/M5 öldü, M1/M3 eşdeğer. İzin dışı dokunulan dosyalar: devir/plan.mjs, general-ledger.mjs, obligation-input.mjs, routes/overview.mjs (Nakit Akış doubtfulInBalance:false) — baş mimar gözden geçirir. 2.5.2 ile devredilmiş dosya bölünmez (ancak Devri Yenile ile) — teslim notuna BİLİNEN SINIR adayı. P4a DIŞI BULGU (YÜKSEK adayı, ana oturum yeniden üretiyor — ders 6): 2026 dönem kârı olan dosyada ikinci devir (K 31.12.2027) 'Devir Denetimi Tutmadı' — arşiv 590 / 591 beklenen 0, bulunan alacak 6.320 (önceki yılın açılışla gelen 590'ı denetimde sayılıyor); eski kodda da aynı. Baş mimar okuması: DEVIR-PLANI §11.1 (kullanıcı 20.10.2026) '590 / 591 yeni yılda olduğu gibi açılır, 570 / 580 aktarımı mali müşavirin işi, program yapmaz' — ajanın (a) seçeneği bu karara aykırı; denetimin açılıştan gelen 590 / 591'i ayırması (b) kararın kendisi. Yeniden üretim sonrası kullanıcıya bildirilir.
