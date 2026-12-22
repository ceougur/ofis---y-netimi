# DAR KONTROL dk-motor — KARAR METİNLERİ (AYNEN; ana oturum belgelerden çekti, 22.12.2026)

Fark: 2e0391cf5 → b7ca1a90a (üç TEST dosyası; program kodu değişmedi). Karar metinleri aşağıda AYNEN; içlerindeki örnekler ölçüttür. Seçilmeyen şıkkın cümlesi kural DEĞİLDİR.

## 1. S118 = B — tahsilat sınırı kural olarak kartın KENDİ kalanından (2.5.0)
S118 (PARA KURALI — ders 43; Ç5-B tur 2b-1; UÇ DURUM DEĞİL — carinin başka yerden avansı varken karta tahsilat girilince oluşur): taksit tahsilatında 'Kalanı Aşan Tutar' / 'Kart Ödendi' SINIRI ve formda önerilen tutar hangi kalandan? Örnek: kart 1.000, karta 300 tahsil edildi (kartın kendi kalanı 700); carinin başka karttan 100 avansı var ve tek kuyruk bu 100'ü bu kartın taksitine sayıyor (taksit satırlarında kalan 600) — A: kuyruk kalanı (600): 600'den fazlası 'Kalanı Aşan Tutar' sorusuyla avansa yazılır; para kuralı DEĞİŞİR (mutabakat motoru, banka planı §3.10/3 ve kâhinin K8 modeli birlikte değişir; ayrıca önce avans alınmış taksitli faturada fatura açık görünürken karta tahsilat reddedilen bir durum çıkıyor) / B (öneri): kartın KENDİ kalanı (700; bugünkü kural, 2.4.9 ile aynı): sınır, soru ve formda önerilen tutar aynı sayıdan; taksit satırlarındaki 600 'cari avansı düşülmüş' gösterimi olarak kalır ve forma tek satırlık bilgi notu eklenir ('carinin avansı bu kartın 100 TL'sini kapatıyor'). İki seçenekte aynı tutar girilince cari bakiyesi aynıdır; fark sınırın ve önerinin nereden geldiği. NOT: baş mimarın 10.11 kararı ('CI #1059' (2): formda tek kalan = kuyruk kalanı) bir para kuralını kendisi kesinleştirmişti — ders 43'e aykırıydı, GERİ ALINDI; karar kullanıcının. ~~SORULDU~~ YANITLANDI (06:14) — SORULDU 11.11 06:1x (yanıtta gösterildi; kayıt 06:13).

Yanıt satırı: - 11.11 06:14 UTC — KULLANICI (AYNEN): "önerilerini uygula" → S118 = B, S119 = C (D'de AYNEN; B'de BİLİNEN SINIR + aday işi). Tur 2b-2'nin kapsamı netleşti: S95–S99 + S101–S105 + S110 kodu + S118 (form önerisi kendi kalandan + bilgi notu) + ekran yürüyüşü 1'in Y2 / Y4'ü. Kâhin bakımı 8 raporu ve iki yeniden koşu bekleniyor.

## 2. KS41-2 = B — istisna: faturayı içine alan Mevcut Borç kartı + kilit varken yazılan iade
**KS41-2 — Faturanın tamamını içine alan Mevcut Borç kartı, kilit varken yazılan iade ve karttan Taksit Tahsilatı sınırı** (para / kapama — ders 43; BAŞ MİMAR'ın 1.5 değerlendirmesi kullanıcının S-KLDK-2 = A örneğiyle çelişiyor, kâhin değiştirilmedi)
En küçük örnek (k40-16 M): satış F 900 TL (01.12.2026), F'nin tamamını içine alan Mevcut Borç kartı 900 TL (02.12; 3 × 300, vade 01.02 / 01.03 / 01.04.2027), Dönem Kilidi 31.12, 10.01.2027 F'nin 1 adedi iade (300 TL), kilit sürerken 20.01 karttan Taksit Tahsilatı 700 TL.
- A (kâhin bugün; S-KLDK-2 = A'nın kendi cümlesi + "kartın kendi kalanı = kart tutarı − karttan alınan para" sınırı): kart küçülmez (Toplam 900, iade kartın 300'ünü kapatır, Kalan 600); 700 KABUL (sınır 900); bakiye −100, 15.03 gecikmiş 0, Kasa +700.
- B (ÖNERİ): kart küçülmez (Toplam 900, Kalan 600 — S-KLDK-2 = A'nın örneği "kart ödenen 0 / kalan 600" AYNEN) ama tahsilat sınırı görünen Kalan'dır (600; K8 "kilitli hâlde tahsilat sınırı 2.5.1'deki gibi" bu karta da) → 700 "Kalanı Aşan Tutar", yanıtsız RET; bakiye 600, 15.03 gecikmiş 300 (2. taksit), Kasa 0. Programla para sonuçları AYNI, yalnız kart Toplam'ı 900 (program 600).
- C (BAŞ MİMAR / program / 2.5.1): kart 2.5.1'deki gibi küçülür (Toplam 600, Kalan 600); 700 RET; bakiye 600, gecikmiş 300, Kasa 0. S-KLDK-2 = A'nın örneğiyle (kart küçülmez) çelişir.
- D (uç durum): böyle kalsın (BİLİNEN SINIR).
YANIT: B (öneri).

## 3. KS42-1 = A — aynı sınıfta kart seçilmeden alınan paranın payı
1. **KS42-1 — Kapsayan Mevcut Borç kartında, kart seçilmeden alınan paranın karta düşen payı varken Taksit Tahsilatı sınırı.**
   Örnek (k42-03 M4): satış F 900 (3 × 300), Mevcut Borç kartı 900, Dönem Kilidi 31.12; 05.01 kart seçilmeden 100 tahsilat (kartın 1.
   taksitine düşer); 10.01 F'ye 300 iade (kilit varken; kart küçülmez). Kartın görünen Kalan'ı 900 − 100 − 300 = **500**; "2.5.1'deki gibi"
   sınır (kart dışı pay sınırı küçültmez) 900 − 300 = **600**. 20.01 karttan 550 Taksit Tahsilatı:
   - A) Görünen Kalan sınırdır (500) → 550 'Kalanı Aşan Tutar', RET; bakiye 500.
   - B) Kart dışı pay sınırı küçültmez (600) → 550 KABUL; bakiye −50 (50 avans).
   - C) Uç durum böyle kalsın (BİLİNEN SINIR olarak yazılır) — kâhin susar.
   ÖNERİ: A (kullanıcının KS41-2'de seçtiği "görünen Kalan" cümlesi; ekranda görünen sayıyla tutarlı). Yaygın programlarda nasıl: okunmadı.
YANIT: A (öneri).

## 4. ÖLÇÜLEN İKİ KIRMIZI (Uzun Doğrulama #6003; commit 2e0391cf5; eski motorla)
- Tohum 3, işlem 2749 (GitHub günlüğü ve yerel iz aynı): Mevcut Borç kartı (kayıt 03.10.2026, toplam 6.734, karttan ödenen 5.530,17) — kendi kalanı 1.203,83, görünen Kalan 0, kart penceresinin tahsilat
  sınırı 1.203,83. Program 1.263,92'yi 'plan-overpay' ile reddetti; motor 'plan-paid' bekliyordu. Kilit varken yazılmış iki iade var: 05.10'da 20.674,11 (19.09 tarihli, kesilirken çekle TAMAMI ödenmiş
  fatura) ve 22.10'da 1.054,00 (29.08 tarihli, 31.08'de — kart açılmadan önce — kapanmış fatura). İki iade belgesinde de kartın kapsam kaydı yok.
- Tohum 2, işlem 3223 (GitHub günlüğü): Mevcut Borç kartına (toplam 7.431,68) 3.636,44 tahsilatı program KABUL etti; motor 'plan-overpay' bekliyordu.
