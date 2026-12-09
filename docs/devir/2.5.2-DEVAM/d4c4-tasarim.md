# D4c TUR 4 — İş 0: yeniden üretim, kök nedenler, nasıl bozulur, ders 59 (kısa tasarım notu)

Taban: t252-d4a14-taban = 5f07e01df. Kanıt not defteri: scratchpad/d4c4/ (ham çıktılar docs/kanit/2026-12-05/d4c4-*'a kopyalanır).

## (a) B1 — Kural Farkı Düzeltme Fişi'nden sonra kuru koşu 519 ayna farkı (BM-D4A13-1 (3))
YENİDEN ÜRETİLDİ (taban, UTC; test/fixtures/d4a13-dka611/v249-251.sqlite.gz — v2.4.9 ccf0b0cab → v2.5.1 2525b2f98 gerçek koduyla üretilmiş, sha256 ef74dd5c…): fiş 200 (Fiş 2026-000001,
tarih 01.12.2026, 519 A 2.400 / 602 B 2.400), Mutabakat yeşil, ön izleme done, kuru koşu stopped 'Devir Denetimi Tutmadı'. Bozuk değişmezler (iş çıktısı sonuc.degismezler):
- arsiv-sonuc-sifir: 602 bakiyesi +2.400 (borç) — planın kapanış fişi YOK (plan 6 / 7'yi 0 görüyor);
- arsiv-kapanis-bakiyeleri: 519 beklenen −1.800 / bulunan −4.200;
- devirli-devirsiz-bekleyen: 519 beklenen −4.200 / bulunan −1.800 (ayna).
KÖK (satırla): değişmezlerin defteri ile planın defteri AYRI türetiliyor.
- Plan: server/lib/devir/plan-reader.mjs:653–654 `ledger.book({ to: K, live })` — KARMA yevmiye (kilitli dönem DONMUŞ satırlardan: 2.4.9 kuralı 15.06 120 / 602; + fiş 602 B / 519 A ⇒ 602 = 0, 519 = −1.800).
- Değişmezler: server/lib/devir/devir-worker.mjs:92 (`live` — `ps.ledger.build()`) ve :152 (`measure` — `services.ledger.build()`) — GÜNCEL KURALLA baştan türetme, donmuş satırlara bakmaz
  (15.06 kartı güncel kuralla 120 / 519) + aynı fiş ⇒ fişin düzelttiği fark İKİ KEZ: 602 = +2.400, 519 = −4.200. Donmuş defter = güncel türetme olan her dosyada iki yol aynıdır;
  ayrışma yalnız kilitli dönemi eski kuralla donmuş + Kural Farkı Düzeltme Fişi'yle düzeltilmiş dosyada (bu bulgunun sınıfı).
- Fişin 519 satırı alt hesaba / cariye bağlı DEĞİL (519||, iki tarafta aynı anahtar) — TUR 13'ün 'farklı alt hesaba bağlıyor' kuşkusu DEĞİL.
DÜZELTME: değişmezler de Ana Defter'in kullanıcıya gösterdiği karma yevmiyeyi okur — devir-worker.mjs iki satır (`book({ live: build() })`, `book()`); plan ile aynı kaynak.
DOSYA SINIRI: devir-worker.mjs görev metninin YAZAR listesinde adıyla yok (YAZILMAZ listesinde de yok; D4a TUR 14'ün listesinde yok) — B1'in kökü burada; iki satırlık değişiklik
'B1'in kökü' izniyle yazılır, raporda 'sınır dışı yazım — gerekçeli' diye ayrıca bildirilir (BM-D4A13-1 (2) emsali).
İLETİ: düzeltmeden sonra bu dosyada ileti çıkmaz; gerçek tutmayan değişmez için 'Devir Denetimi Tutmadı' iletisinin dört alanı İş 1'de okunur (DEVİR NEDEN DURDU).

## (b) Yanlış neden — 'Devir Dosyası Kullanımda' (BM-D5T3-1 (3))
YENİDEN ÜRETİLDİ (taban, UTC; D5 TUR 3 betiği iki-yenile-deneme.mjs, donmuş saat): TUR 1 done; TUR 2 stopped asama 'yenile-takas-hazirlik', nedenler ['Devir Dosyası Kullanımda'].
KÖK: server/routes/devir.mjs runRenew catch (~1415) `RENEW_STOP[error.devirNeden] || (error.devirTakas ? "kilitli-dosya" : "")` — takasStop'un KENDİ kodu (devirTakas: 'kilitli-dosya' /
'takas-kesildi') okunmuyor, her takas kesilmesi 'kilitli-dosya'. Somut tetik: çöp klasörü `${at}-yenile` (devir.mjs ~1458 ve ~1552) saatle adlanıyor, sırayla eklenen '-n' yok
(swap.mjs / undo.mjs'te var) — donmuş saatte ikinci yenileme eski arşivi aynı `<at>-yenile/<yıl>` klasörüne taşımaya çalışıyor, rename ENOTEMPTY / EEXIST (geçici değil) → takas-kesildi → 'kilitli-dosya'.
TETİKLER (takas-kesildi): (1) ad çakışması (ENOTEMPTY / EEXIST — düzeltmeyle oluşmaz), (2) bekleyen başka 001 hazırlığı (~1570), (3) test kancası takasKes, (4) bakım kipi kapandı (devrin
uygulama yolu ~654 — yenilemede yok), (5) geri dönüşteki başka dosya hatası (ENOENT vb.). 'kilitli-dosya' yalnız TRANSIENT_FILE_ERRORS (EPERM / EBUSY / EACCES) yeniden denemeden sonra.
DÜZELTME: catch takasStop kodunu okur: kilitli-dosya → 'kilitli-dosya'; bekleyen 001 hazırlığı → var olan 'bekleyen-hazirlik' iletisi; öbür takas kesilmesi → yeni 'takas-kesildi' (Devri Yenile
diliyle, virüs önerisi YOK, veriniz değişmedi güvencesi); çöp klasörü sabit saatte de benzersiz ('-n' eki, swap.mjs ile aynı desen).

## (c) F — devirli sıfırlamanın kilit yanıtı (BM-DKA1213-1 (F))
server/app.mjs resetData: `unlocked = lockedUntil()` her durumda yanıta ve 'ledger.period.unlocked' olayına (lockedUntil: devirBase) yazılır; devirli dosyada kilit sonra devirBase'e konur.
Sonuç (taban — kırmızı testte yeniden gösterilir): devirli 03.01.2027 → yanıt unlocked '2027-01-03', olay 'unlocked'; devirli 31.12.2026 → olay yine 'unlocked' (kilit değişmedi).
DİKKAT (kök okuması): tek borç sırasının kilit geçmişi (obligation-queue.mjs lockHistory, YALNIZ OKUNDU) 'ledger.period.unlocked'u kilit '' sayar — devirli sıfırlamadan sonra iz 'kilit yok'
derken kilit devir tabanında. DÜZELTME: yanıta `kilit: { onceki, sonraki, devirTabani }`; devirli dosyada kilit değiştiyse olay 'ledger.period.locked' { previous, lockedUntil: devirBase }
(Dönem Kilidi'nin PUT'unun kilidi indirirken yazdığı AYNI olay — 'indirildi'), değişmediyse olay YOK, `unlocked` ''; devirsiz dosyada var olan alanlar ve olay AYNEN.

## (d) K / K1
K: preflight.mjs reverseFirst / lockSteps (~349–360) kilit kuralının kendi kopyası (lockTo < dayBefore(tarih); 'kilit geriye alınır' her zaman) ↔ ledger.mjs lockGuide (725–795). Taşıma
d4c3 §10'daki yama AYNEN; tek tablo testi iki cümleyi karşılaştırır (taban kırmızı = bugünkü fark).
K1: money-lines.mjs summary 'Bugün' CASE'lerinde devir süzgeci yok; overview.mjs'teki geçici K1 bloğu Genel Bakış'ı düzeltiyor, Kasa ekranını değil (taban kırmızı: 1 Ocak devrinde Kasa Bugün).

## (e) KDV — §15 1. ve 3. maddeler: kırmızı testlerle tabanda gösterilir (yanıtta alan yok; arşiv döneminde mahsup isteğinin yanıt kodu + gövde + fiş sayısı).

## (f) NASIL BOZULUR (her iş)
- B1: kilit fişin düzelttiği günden önce / sonra; fiş K yılında / K'de; iki fiş; devirsiz dosya (book = build — eşdeğer); Devri Yenile (aynı worker yolu — runApplyDry); 001 ve 002; iki TZ.
- Yanlış neden: donmuş saat iki yenileme; bekleyen başka 001 hazırlığı; test kancası; gerçek açık tutulan dosya (Linux'ta rename kilitlenmez — DOĞRULANMADI, Windows CI); 002 (renewSwap) ve 001.
- F: devirli kilit > taban / = taban / taban yok; iki kip; v2.5.1 verisi; sıfırlamadan sonra Kilidi Kaldır (409 devir-base-lock aynen); iki şirket.
- K: kilit fişin önünde / arasında / ardında / fiş gününde × bir / iki fiş × iki TZ × 2.5.1 verisi.
- K1: devir 1 Ocak / 2 Ocak; devirsiz; gece yarısı İstanbul ↔ UTC.
- KDV: önceki yıl mahsupsuz var / yok; arşiv dönemi (≤ taban) / taban sonrası; devirsiz.
- Çakışma: aynı adlı iki cari (belge no ile ayrışır).

## (g) DERS 59 — her kalıcı kabul testinin 'hangi yanlış kod geçerdi?' yanıtı raporun DERS 59 TABLOSU'nda (test başında kısa yorum).
