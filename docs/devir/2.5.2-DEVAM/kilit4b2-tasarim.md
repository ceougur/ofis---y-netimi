# KİLİT TUR 4b-2 — kısa tasarım notu ve NASIL BOZULUR listesi (koddan ÖNCE)

Taban: t252-k4b2-taban (2ba45eee1). Kararlar AYNEN görev metninde (S-KLDK-2 = A, S-KS35-2 = A, S-K3-1 = A, S-KS35-6 = A, S-SONDA-K1 = A, BM-K4B2-0, BM-SE2-1 (2), BM-DKKCSE-1, BM-DY3-2 (3)(a), BM-D4A11-1 (6)).
Kısaltmalar: **L** = bağın (iade / Mahsup Et) TARİHİNDEN önceki son kilit zinciri günü (`bondLockOf` — S-T4-1-K = A, SK-65 = A; DEĞİŞMEZ). **Kilit anındaki kapanış** = belgenin L gününe kadar
bağsız parayla / (NET görünümde) netleşmeyle / Mevcut Borç kartıyla kapanmış kısmı (runQueue'nun ölçüm geçişi).

## 1. Bugünkü davranış (taban; programın API'si; bugün sahte saat; ham çıktı docs/kanit/2026-12-04/kilit4b2-sonda-taban.txt)

| Karar | Örnek | Taban (bugün) | Karar (A) |
|---|---|---|---|
| S-KLDK-2 | SKF 01.12 900 · KSK 02.12 600 (3 × 200, 01.02) · 10.12 bağsız 300 · kilit 31.12 · SKF2 05.01 300 · 10.01 SKF'ye bağlı iade 300 (15.01) | SKF2 300 açık, gecikmiş 300, KSK ödenen 300 / kalan 300 | SKF2 0, gecikmiş 0, KSK ödenen 0 / kalan 600, bakiye 600 |
| S-KS35-2 | F 01.12 900 kendi kartı 3 × 300 (01.02 / 01.03 / 01.04) · 10.12 tahsilat 300 · kilit · 10.01 iade 300 | kart 600'e İNDİ (yazma yolu — iade kaydında `routes/invoices.mjs` ownCard → shrinkPlan); bakiye 300 | kart 900, taksit 1–2 ödenmiş, taksit 3 (01.04) 300 açık |
| S-K3-1 | d75 MH (MHF1 10.000 · mb 10.000 vade 31.03 · MHF3 05.01 · MHA 06.01 · 07.01 Mahsup MHF1 ↔ MHA · sonra 20.11 bağsız · kilit 31.12) | Mahsup iki belgede de 0 — MHA 10.000 açık, MHF3 10.000 açık (fatura durumu); NET: mb 10.000, gecikmiş 0 | MHA 0, MHF3 0, Borç 10.000 (net aynı) |
| S-KS35-6 | S1 05.12 400 (vade 20.12) · A1 alış 10.12 150 · kilit · S2 10.01 300 (vade 30.01) · 17.01 Mahsup S2 ↔ A1 150 (01.02) | S1 400, S2 150, A1 0 (iki görünümde); gecikmiş 550 | NET: S1 250, S2 150, Verilen Avans 150 (17.01); faturalardan gecikmiş 400; bakiye 550 |

Ek gözlem (kök neden): Mahsup Et'te kilit sınırı YALNIZ `offset.invoiceId` tarafında denetleniyor (`a.date <= lock`) — aynı mahsup karşı belgenin sayfasından girilince kural hiç çalışmıyor
(S-K3-1 MHA'nın sayfasından: MHF1 karşı taraf, kural yok → mahsup MHF1'i kapatıyor, bağsız 20.11 mb'ye kayıyor). Kesilen kısım iki belgede birlikte kırpılıyor (B).

## 2. Tasarım

### 2.1 İade (S-KLDK-2 = A) — tek borç sırası
İade → asıl fatura bağı (sıra 4, `ret:`) kilit duyarlı; kilit sınırı `linkCap` faturanın TAMAMINDAN ölçülüyor (kartın tuttuğu kısım düşülmüyor — S255 düzeltmesi yalnız sıra 3'te).
Değişiklik: sıra 4'ün kilit sınırına kartın tuttuğu kısım (sıra 3 ile AYNI ölçü `linkHolds`) girer → kilit anında kart + bağsız ile kapanmış SKF'ye iade 0 yazar, iadenin tutarı bağsız
gibi (`lockFreed`) en eski açık borca (SKF2) gider. Kilitten ÖNCE yazılan iade (L yok) ve kilitsiz dosya AYNEN.

### 2.2 İade taksitli faturanın kendi kartında (S-KS35-2 = A) — YAZMA YOLU
Kartın küçülmesi iade KAYDEDİLİRKEN `routes/invoices.mjs` (retarget → ownCard / shrinkPlan; kart taksitleri veri tabanında küçülür) — görev metninde YALNIZ OKU. Tek borç sırası
küçülmüş kartı görür; "kart 900" yalnız yazma yolu kilit kuralını tanırsa olur → **BAŞ MİMAR KARARI GEREKİYOR** (öneri yaması + öneri testi kanıtta). Aynı yol S-KLDK-2'nin kartın
tuttuğu kısmı da kesen iadede (iade > gösterilen açık) Mevcut Borç kartını küçültür (retarget → coverState fark → shrinkPlan) — aynı öneriye girer.

### 2.3 Mahsup Et (S-K3-1 = A, S-KS35-6 = A) — iki yön, iki giriş sayfası
- Kilit sınırı İKİ taraf için: X ∈ {a, b}, X.date ≤ L (L = bondLock(mahsup günü)). YALNIZ BİR taraf kilitli dönemdeyse (kararların söylediği sınıf) yeni kural:
  kilitsiz taraf Y mahsubun tamamını alır (min(tutar, Y.açık)); kilitli taraf X yalnız kilit anındaki açığını alır; kesilen kısım X'in tarafında bağsız para gibi bir kalem olur — satış
  yönünde (X alacak — fatura / Borç Yaz) bağsız TAHSİLAT, alış yönünde (X borç — alış / Alacak Yaz) bağsız ÖDEME; günü mahsubun günü; en eski açık kaleme gider, yoksa avans.
- Kilit anındaki kapanış NET görünümde netleşmeyi de sayar (KS35-6'nın örneği: A1 S1'le netleşmişti) — FATURA DURUMU'nda netleşme yok (karar (5)) → orada sınır yalnız bağsız para.
  Bu yüzden KS35-6'da fatura durumu bugünküyle aynı (A1 0, S2 150, S1 400), NET görünüm değişir; S-K3-1'de net aynı, fatura durumu değişir — iki kararın "ayrışma yeri" ile tutarlı.
- Kesilen kısmın kalemi kilitli dönemdeki netleşmeyi GERİ ALMAZ (S95'in geri alması yalnız L'den sonraki netleşmelere; "kilit anındaki kapanış yerinde kalır").
- İKİ taraf kilitli dönemdeyse (devir-d3-mahsup-borc B4 sınıfı; S-T2-1 = B'nin sınandığı sıra) kararlar söylemiyor → bugünkü davranış AYNEN (yalnız `a` ölçülür) — rapor KULLANICIYA SORULMALI.
- S-KSEML-1 = A (bağsız tahsilatla ÖNCEDEN kapanmış faturaya sonradan girilen Mahsup Et REDDİ — s159) DEĞİŞMEZ: ret yazım anında (routes/invoices.mjs açık tutar denetimi). İki sıranın ayrımı:
  | Sıra | Program |
  |---|---|
  | s159: MHF1 → bağsız 20.11 → … → kilit → MHA → Mahsup Et 07.01 | RET 409 (Mahsup anında MHF1 açığı 0) — değişmez |
  | d75 (S-K3-1): MHF1 → … → MHA → Mahsup Et 07.01 (KABUL) → geriye tarihli bağsız 20.11 → kilit | kabul edilmiş mahsup; kilit kuralı tek borç sırasında (A) |

### 2.4 Devirli dosya (BM-K4B2-0 (1))
Devir kalemleri K+1 tarihli (plan `tarih: nextDay`), kilit K (devir uygulayıcısı). Devir planı K sonrası mahsubun ≤K belgesini o mahsuba AYIRIR (S-T2-1 = B; `plan-reader.mjs`
offsetReservations — tek borç sırasının fatura durumu kapatanından ölçülür). Ölçüt devirli = devirsiz; ölçülür (iki yön × devirli / devirsiz × iki TZ). Devir dosyasına yazmadan
sağlanamıyorsa DUR → BAŞ MİMAR KARARI / KULLANICIYA SORULMALI (rapor).

### 2.5 Kural Farkı Düzeltme ön izlemesi (S-SONDA-K1 = A)
Ölçü (BM-K4B2-0 (2)): kilitli dönemde düzeltilecek kural farkı 0 ve etkin fiş var → fişin TAMAMI fazla. Mutabakat Testi'nin "artık fazla" ipucuyla AYNI hesap. Tam fazlada kilit hangi
günde olursa olsun yeni fiş önerilmez; fazla fiş adıyla (Fiş 2026-000001) gösterilir, Ters Kaydet'e yönlendirilir; kilitsizken de adıyla. Kısmi fazlada bugünkü fark fişi önerisi AYNEN.
4b-1'in tek yer işlevinden (sunucu); istemci yalnız gösterir.

### 2.6 Mahsup Et ret kodu
Her ret yanıtına `code` alanı (iletinin METNİ AYNEN). Cari koşucu nedeni koddan okur.

## 3. NASIL BOZULUR (testler buradan)
1. İade sırası: iade kilitten ÖNCE yazılmış (L yok) → bugünkü (S234 küçülmesi / bağ) AYNEN — kalıcı test (kanıt: aynı örnek, iade 20.12).
2. Bağsız tahsilat kilitten SONRA (geriye tarihli, kilit öncesi günle — kilit buna izin vermez; kilitten sonra kilitsiz güne yazılır) → kilit anında açık → iade faturayı kapatır (değişmez).
3. Kilit kaldırılır / geri alınır (SK-65): kural kalkar (KS35-1 = A) — iade faturayı kapatır, bugünkü sayılar.
4. Kilit İLERİ alınır (iadenin günü de kilitli): L = iadenin gününden önceki son zincir günü → kural sürer (S-T4-1-K-İ = A).
5. Mahsup Et iki giriş sayfası (a ↔ b yer değiştirir) → aynı sayılar (bugün farklı).
6. Mahsup kısmi (tutar < kilitsiz tarafın açığı), kesilen kısım > 0 ve kilit anındaki açık > 0 (kısmen kesilir) — ikinci veri (ders 59: tam kesilmeyle aynı sonucu veren yanlış kod ayrışsın).
7. Kesilen kısmın gideceği yer: en eski açık kalem (vade sırası) — iki açık kalem farklı vadeli (MHF3 05.01 ↔ mb 31.03) → yanlış sıra MHF3 yerine mb'yi kapatır (ders 59).
8. Alış yönü: açık ödenecek kalem varsa ona gider, yoksa Verilen Avans (kalem tarihi = mahsup günü, vade = mahsup günü).
9. Kesilen kalem kilitli dönemdeki netleşmeyi geri alırsa (S95) KS35-6'da S1 400 → test S1 250.
10. Fatura durumu ↔ net görünüm: KS35-6'da fatura durumu bugünkü (A1 0, S1 400), net değişir; S-K3-1'de tersi.
11. İki taraf kilitli dönemde (B4 sınıfı) → bugünkü sayılar (devir-d3-mahsup-borc, devir-d3-mahsup) yeşil kalır.
12. Mahsup Et silinince kesilen kalem de kalkar (girdiden türer — saklanmaz).
13. Devirli = devirsiz (iki yön; S-KLDK-2 de) — iki TZ.
14. 2.5.1'den gelen veri: v2.5.1'in GERÇEK koduyla kurulmuş dosya (kilit + kilitten sonra iade / Mahsup Et) yeni kodda açılınca sayılar (eski ↔ yeni) — tablo testi (c).
15. Kural Farkı: kilitsiz / 30.09 / 30.12 / 31.12.2025 (S-SONDA-K1 verisi) — ekran = Mutabakat; 31.12'de ikinci fiş YOK; kısmi fazla (fark ≠ 0) → fark fişi önerisi sürer (ikinci veri).
16. Mahsup Et ret kodu: her ret yolunda kod (açık tutarı aşma, kilitli dönem, tür uyuşmazlığı, cari farkı …); metin değişmez.
17. Hız: tek borç sırası ek geçiş eklemez (aynı ölçüm geçişinde); Kural Farkı ön izlemesi ek okuma yapmaz (ders 47).

## 4. DERS 59 — hangi yanlış kod bu testi geçerdi?
- S-KLDK-2: "iade yine faturayı kapatır, kart kesilmez" → SKF2 300 (kırmızı); "iade kartın taksitine gider" → kart ödenen 300 (kırmızı); örnekte SKF2 (05.01) kartın ilk taksitinden (01.02)
  önce gelir → "en eski açık borç" ile "kartı öde" ayrışır.
- S-K3-1: "kesilen kısım mb'ye gider" (vade sırası yerine yazım sırası) → mb 0, MHF3 10.000 (kırmızı — MHF3 vadesi 05.01, mb 31.03).
- S-KS35-6: "kesilen kalem netleşmeyi geri alır" → S1 400 (kırmızı); "kesilen kısım yok sayılır" → bakiye ≠ kalemler (kırmızı); kısmi veri (6) ikinci veri.
