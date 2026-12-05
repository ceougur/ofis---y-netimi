# KİLİT TUR 4b-4 — tasarım notu ve NASIL BOZULUR listesi (koddan ÖNCE)

Taban: t252-k4b4-taban = t252-snm4b3 = fddd92c56 (çalışma dalı + KİLİT 4b-3 ucu + D4c TUR 2 ucu + H1 ucu + KC-36 ucu). Dayanak: BM-MZ4B3-1 (ana oturum, 05.12.2026 07:56 UTC),
BM-SORU-17 (2) S-K4B3-2 = B (kullanıcı 05.12.2026 07:14 UTC), S-KS35-2 = A, S-KLDK-2 = A, S-K4B2-3 = A, KS35-1 = A (görev metninde AYNEN). Bu not okuma / tasarım; para kuralı YAZMAZ.

## 0a. Olay sırası (teşhis koşusu — programın KENDİSİ, taban kodu t252-k4b4-taban, TZ=UTC; istemcinin yazma istekleri sırayla dökülür, motor değişmez)
Betik: scratchpad/kilit4b4/betik/olay.mjs (motoru aynı ayarla — sahte saat 22.01.2027, 600 işlem, span 38 — sarar). Ham döküm docs/kanit/2026-12-05/kilit4b4-olay-39-taban.txt / -29-taban.txt.
Her iki tohumda TEK dönem kilidi konabildi (21.12.2026, çizelgenin %35'i — gün 28.12 − 7); koşu ilk uyuşmazlıkta durur (%70'teki ikinci kilide ulaşılmadı).
- TOHUM 39: istek #60 satış FIS2026000000001 17.12.2026 8.884,68, taksitli (kendi kartı) → #61 kart 'Kartı Kapat' (kapalı, Borçta Kalsın) → #121 bağlı iade IAD39-2 21.12.2026 7.482,18
  (kilit YOKKEN yazıldı; iadenin günü sonradan kilitli dönemde kalır — 21.12 ≤ 21.12) → 25.12 bağsız tahsilat 1.402,50 (TYK'da faturayı kapatır) → #230 KİLİT 21.12 → #341 İKİNCİ bağlı iade
  04.01.2027 775,54 (41,34 POS ile geri ödendi; mahsup 734,20) — KİLİT VARKEN yazıldı, fatura 17.12 ≤ kilit 21.12, iade kilitten sonra → doğrulama (işlem 320) uyuşmazlık.
- TOHUM 29: #105 satış FIS2026000000004 20.12.2026 956,51 taksitli → #170 Kartı Kapat → 25.12 'Taksit kartından artan ödeme' ×2 (TYK) → #218 KİLİT 21.12 → #267 bağlı iade 31.12.2026 478,26 —
  KİLİT VARKEN yazıldı, fatura 20.12 ≤ 21.12, iade kilitten sonra → doğrulama (işlem 265) uyuşmazlık.

## 0b. Üçlü (program · model · karar metni)
| Tohum / kart | Program (t252-snm4b3) | Model (eski) | Karar metni (S-KS35-2 = A + S-K4B3-2 = B) |
|---|---|---|---|
| 39 · FIS2026000000001 kartı | 1.402,50 (iade 2 kartı küçültmedi) | 668,30 (1.402,50 − 734,20) | kilit varken yazılan, kilitli dönemdeki faturaya bağlı iade kartı KÜÇÜLTMEZ → 1.402,50 |
| 29 · FIS2026000000004 kartı | 956,51 | 478,25 (956,51 − 478,26) | aynı → 956,51 |
| (4b-3 tabanı t252-k4b3-taban, kural yok) | 668,30 / 478,25 | — | — |
SONUÇ: (i) program karar metniyle uyumlu, model ESKİ — iki tohumun iadesi de kilit VARKEN yazılmış; #17 (kilitsiz yazılıp sonra kilitlenen iade) bu tohumlarda kuralı tetiklemiyor (tohum 39'un ilk
iadesi kilitsiz yazıldı ama günü kilitli dönemde — kural dışı, iki kodda da küçültür). Model MODEL KURALI'yla güncellenir (iade yazım anında: kilit dolu ve asıl fatura ≤ kilit → hedefe girmez);
S-K4B3-2 = B ayrıca program tarafında (§2) — motor bu tohumlarda onu ayırt etmez (yeni modelle 4b-3 kodu da yeşil; ayırt eden kalıcı test kilit4b4-iade-kart-252).

## 1. Kök neden hipotezi (koşudan önce; §0a ile doğrulanır)
Ana oturumun iletisi (tohum 39): fatura FIS2026000000001 17.12.2026, kapatanlar 21.12 bağlı iade 7.482,18 + 25.12 bağsız tahsilat 1.402,50; kart program 1.402,50 · model 668,30.
Çizelge 15.12 → 22.01, ilk kilit çizelgenin %35'inde 'gün − 7' = 18.12. Fatura 17.12 ≤ 18.12, iade 21.12 > 18.12. Motor işlemleri tarih sırasıyla yürür: iade (21.12) yazılırken kilit
YOKTU, kilit sonra kondu. 4b-3 kodu her 2.5.2 iadesini işaretler ve kuralı 'iadenin günü + GÜNCEL kilit' ile değerlendirir → sonraki ilk yeniden hesapta (kart tahsilatı / iade düzenlemesi /
bağsız ödeme) kart iadenin kapattığı kadar GERİ BÜYÜR. Bu NASIL BOZULUR #17'nin (4b-3 raporu) ta kendisi; kullanıcı S-K4B3-2 = B ile karar verdi: kural YALNIZ iade kilit VARKEN yazıldıysa.
Hipotez: (ii) program karar metnine (S-K4B3-2 = B) aykırı; model DEĞİŞMEZ. Ama motor kilitten SONRA da iade yazıyorsa (fatura ≤ kilit) yeni kod kartı korur, model küçültür → o
durumda (iii) model de S-KS35-2 = A + S-K4B3-2 = B'den güncellenir. Teşhis koşusu (yeni kodla, iki tohum) hangisi olduğunu söyler.

## 2. Tasarım — S-K4B3-2 = B (yalnız routes/invoices.mjs, iade ↔ kart yolu; şema DEĞİŞMEZ)
(a) İşaret YAZIM ANINDA verilir: yeni satıştan iadede `lockAwareReturn` = true YALNIZ o anda kural içindeyse (L = bondLockOf(güncel kilit zinciri)(iadenin günü) dolu ve asıl fatura ≤ L);
    değilse false (2.5.2 yazdı, kural dışı). 2.5.1'in yazdığı iadede alan YOK (null) — S-K4B2-3 = A AYNEN.
(b) Yeniden hesap (kart tahsilatı kaydı / düzenlemesi / silmesi → syncOwnCard; iade Düzenle / İptal → retarget / undo): kural = işaret true VE güncel kilit zinciri hâlâ kapsıyor
    (kilit kaldırılır / geri alınırsa kural düşer — KS35-1 = A ve 4b-3 #12 AYNEN). İşaret false / null → eski formül (kart küçülür, geri büyümez).
(c) Düzenle: işaret ESKİ belgeden taşınır (ilk yazılış). Karar metni Düzenle'yi ayrıca anmıyor; görev metni 'iade düzenlenince yeniden hesap AYNI ölçüyü kullanır' diyor ve 4b-3 / S-K4B2-3
    çizgisi aynı (işaret taşınır, yeni eklenmez) → KULLANICIYA SORULMALI (uç; seçenek 'Uç durum böyle kalsın') olarak rapora; kod ilk yazılışı tutar (4b-3'ün taşıma yolu — yeni kural yok).
(d) Sil + yeniden gir: yeni belge → yeni yazım anı.
(e) Alıştan iade: kural ve işaret yalnız satıştan iadede (retarget yalnız sale_return); alıştan iade DEĞİŞMEZ (testte sabitlenir).

## 3. NASIL BOZULUR (testler buradan)
| # | Durum | Beklenen | Nerede |
|---|---|---|---|
| 1 | #17: iade kilitsiz yazıldı, kilit sonra, kart tahsilatı düzenlenir | kart 600 (300 · 300), 01.03 geri gelmez, bakiye 150 | kilit4b4-iade-kart (yeni) |
| 2 | Kilit öne çekilir: yazım anında kilit 30.11 (fatura 01.12 dışarıda), sonra 31.12 | kart 600 (yazım anı) | yeni |
| 3 | Kilitsiz yazılan iade kilitten sonra Düzenle (1 → 2) | ilk yazılış → kart 300, bakiye 0 | yeni (+ SORU) |
| 4 | Kilit varken yazılan iade (kontrol) | kart 900, tahsilat düzenlemesinden sonra da | yeni + 4b-3 |
| 5 | Kilit varken yazıldı, kilit geri alındı (30.11) | kural düşer, kart 600 | yeni |
| 6 | Kilit kaldırıldı | kural düşer (4b-3 #12) | 4b-3 testi |
| 7 | #17 iadesi iptal; sil + aynı tutarla yeniden gir (kilit varken) | iptal → 900; yeni iade true → 900 | yeni |
| 8 | Aynı gün: iade, kilit konmadan hemen önce / sonra | yazım sırası belirler (gün değil) | 1 ve 4 |
| 9 | 2.5.1'in kilitsiz yazdığı iade, kilit 2.5.1'de sonra konmuş | eski ↔ yeni AYNI (işaretsiz) | yeni fark bloğu (v2.5.1) |
| 10 | 2.5.1'in kilitten sonra yazdığı iade | eski ↔ yeni AYNI (4b-3 bloğu) | 4b-3 testi |
| 11 | Alıştan iade | işaret yok, değişmez | yeni |
| 12 | Mutabakat motoru (yıl dönümü, iki dönem kilidi, iki tohum) | yeşil, ön koşul aynen | mutabakat-yil-donumu |
| 13 | Devirli dosya: devir kilidi K'de; iade devirden ÖNCE kilitsiz yazılmış | devirli = devirsiz | denenebilirse yeni; değilse DENENMEYEN |
| 14 | Kapsayan Mevcut Borç kartı (S-KLDK-2): kilitsiz yazılan iade | eskisi gibi keser (keptReturn işarete bağlı) | 4b-3 kapsayan satırı + mutabakat |
