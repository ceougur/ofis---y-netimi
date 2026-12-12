# P2 — kâhin ↔ program farkları (ANA OTURUMUN ÖZETİ, 12.12.2026)

Kaynak: ana oturumun muhasebe sürücüsü koşusu, sınama ağacı t253-d3e (5ec8fb376 = t253-d3d + KB-2 muhasebe / devir kâhini bakımı 20 + H1). UTC ve
Europe/Istanbul çıktıları AYNI. "Kâhin" = programın kodunu görmeden yalnız kullanıcı kararlarından yazılmış bağımsız muhasebe / devir modeli (CLAUDE.md
ders 5); beklenen sayıları ELLE hesaplanmıştır. Kâhinin model / senaryo dosyalarını (`test/bagimsiz/**`) OKUMA — gereken her şey bu dosyada. Kâhin ↔
program karşılaştırmasını ana oturum koşar; aşağıdaki satırların HEPSİ P2 birleşince AYNI olmalı (P2'nin kabul hedefi).

Gösterim: tutarlar TL; "191 @ 2025-12" = 191 hesabının o KDV dönemi etiketli bakiyesi (devrin yeni yıl açılışında dönem etiketiyle taşınan satır).
Devir: K (kesim) 31.12.2026, devir günü 05.02.2027, seçenek "Borç ve Alacakları Aktar". d1 = ilk Ön İzleme / devir denemesi, d2 = adımlardan sonraki.

## 1. Ortak veri (s198 / s199 aileleri)
- Kasım 2026: 10.11 satış F1 1.000 + KDV 200 → Kasım KDV mahsubu (ödenecek 200).
- Aralık 2026: 05.12 satış F2 500 + KDV 100; 06.12 alış A1 (gider) 300 + KDV 60 → Aralık KDV mahsubu (ödenecek 40).
- Ocak 2027: 10.01 satış F3 200 + KDV 40.
- "İPTAL" = A1 alış faturası iptal edilir (Aralık İndirilecek KDV'si 60 → 0; Aralık mahsup fişinin A 191 60'ı kalır → 191 @ 2026-12 −60).
- "Dört adım" (S-KDVB-1 = A'nın ileti adımları): Ocak 2027 mahsubunu Geri Al → Aralık 2026 mahsubunu Geri Al → Aralık 2026 yeniden mahsup → Ocak 2027 yeniden mahsup → Ön İzleme.

## 2. Senaryolar

### s198a1 — Ocak mahsubundan SONRA Aralık azalışı + Ocak'a BÜYÜK alış (karşılama istisnası)
Olaylar: ortak veri → Ocak mahsubu (ödenecek 40) → İPTAL → 20.01.2027 alış A2 400 + KDV 80 → d1 → dört adım → d2 → mizan 01.01–05.02.2027.
- Kâhin: d1 RET (KDV mahsubundan sonra değişen ay), aylar ["2026-12"]. Adımlarda Aralık yeniden ödenecek 100; Ocak yeniden Hesaplanan 40, İndirilecek 80 →
  devreden 40, ödenecek 0. d2 GEÇER. Yeni yılda (devirli = devirsiz): 360 −300, 190 +40, 191 0, 391 0; 120 C1 2.040; 320 T1 −480.
- Program (d3e): d1 GEÇİYOR — ön denetim A2'nin 80'ini Aralık'ın 60 azalışını "karşıladı" sayıyor (2.5.2 S-DKDUZ-1 = C bilinen sınırı; S-KDVB-1 = A ile
  kalkacak). Devir geçtiği için sonraki adımlar koşulmadı.
- Eşleri: s198a2 (A2 100 + KDV 20 < 60) bugün de RET (AYNI) — adımlardan sonra Ocak ödenecek 20, 360 −320, 190 0, 320 T1 −120; s198a1d / s198a2d
  (devirsiz eşler, iptal Ocak mahsubundan SONRA olduğu için Ocak taşıma yapmamış) AYNI.

### s199b1 — Aralık azalışı Ocak mahsubundan ÖNCE (Ocak mahsubu azalışı "taşıyor")
Olaylar: Kasım + Aralık (mahsuplarıyla) → İPTAL → 10.01 F3 → Ocak mahsubu → d1 → dört adım → d2 → mizan.
- Kâhin: Ocak mahsubu Hesaplanan 40, İndirilecek 0 → ödenecek 40 — Aralık'ın −60'ını DÜŞMEZ (KB2-1 = A); d1 RET ["2026-12"]. d1 anında 191 −60 (191 @ 2026-12),
  360 −280. Adımlardan sonra Aralık 100, Ocak 40 → 360 −340, 191 0, 190 0, 120 C1 2.040. d2 GEÇER.
- Program (d3e): Ocak mahsubu ödenecek 100 (Aralık'ın 60'ını Ocak'ta düşüyor: adım farkı Ocak mahsubunda 191 +60 / 360 −60); d1 GEÇİYOR ("yeni yıl mahsubu
  karşıladı" istisnası). d1 anında 191 0, 360 −340.
- s199b1d (devirsiz eş; adımlar aynı, devir yok): program Ocak mahsubunda +60 / −60 fazladan düşüyor, Ocak Geri Al'da geri alıyor (iki adım farkı); adımların
  sonunda sayılar AYNI. = KB2-1 = A'nın devirsiz farkı (adımsız devirsiz dosyada Ocak 40 / Aralık 191 −60 açık kalmalı — ana oturumun bakım 21 kâhiniyle ek senaryosu gelecek).

### s199b2 — s199b1 + Ocak mahsubundan SONRA 01.01.2027 tarihli alış A2 100 + KDV 20 (ay / yıl dönümü günü)
- Kâhin: d1 RET ["2026-12"]; d1 anında 191 −40, 360 −280. Adımlardan sonra Ocak Hesaplanan 40, İndirilecek 20 → ödenecek 20; 360 −320, 191 0, 190 0, 320 T1 −120.
- Program (d3e): d1 GEÇİYOR; d1 anında 191 +20, 360 −340; Ocak mahsubunda aynı +60 / −60 adım farkı. s199b2d (devirsiz eş) s199b1d ile aynı iki adım farkı.

### s200 — Önceki yılın (K−1) mahsuplu ayında azalış, K'nin mahsuplarından SONRA (S-O1K-1 = A + KB2-5 = A)
Olaylar: 2025: 01.12 alış A0 gider 100 (KDV 0); 10.12 satış F0 100 + KDV 20; 11.12 alış A00 gider 50 + KDV 10; Aralık 2025 mahsubu (ödenecek 10).
2026: 10.11 F1 1.000 + 200; 12.11 alış A1 200 + KDV 40; Kasım mahsubu (ödenecek 160); 05.12 F2 500 + 100; 06.12 alış A2 300 + KDV 60; Aralık 2026 mahsubu
(ödenecek 40). SONRA A00 İPTAL (Aralık 2025 İndirilecek 10 → 0; 191 @ 2025-12 −10). d1 → Aralık 2026 Geri Al → Aralık 2026 yeniden mahsup → d2.
- Kâhin: d1 RET, aylar ["2025-12"] (AZALIŞIN AYI — S-O1K-1 = A karar metni: "ileti azalışın ayını ve tutarını söyler"). Aralık 2026 yeniden mahsubu: Hesaplanan
  100, İndirilecek 60, 2025-12 artığı (−10) AYRI satırla düşülür (B 191 10, dönem etiketi 2025-12) → ödenecek 50. d2 GEÇER, bilgi satırı yok. Yeni yıl
  açılışı: 120 C1 1.920, 320 T1 −700, 360 −220, 590 −1.000; dönem etiketli 191 YOK (191 @ 2025-12 0, 191 @ 2026-12 0).
- Program (d3e): d1 RET ama aylar ["2026-12"]; ileti AYNEN: "Mahsuptan Sonra Değişen KDV Ayı Var: Aralık 2026 KDV mahsubundan sonra bu aya ya da önceki aylara
  İndirilecek KDV'yi azaltan kayıt girildi ya da değişti (ör. alış faturası silindi ya da iptal edildi): İndirilecek KDV 60,00 TL iken 50,00 TL oldu (10,00 TL
  azaldı)" — azalışın ayı (Aralık 2025) adıyla yok. Aralık 2026 yeniden mahsubu TEK satır (A 191 50, dönem 2026-12) → d2 geçiyor ama yeni yıl açılışında
  191 @ 2025-12 −10 ve 191 @ 2026-12 +10 (net 0, etiket başına açık; kâhin ikisini de 0 bekler). Not: KB2-2 = A (K−2 ve öncesi de devri durdurur) yürürlüğe
  girince bu −10'luk etiket artığı bir sonraki devirde devri GEREKSİZ durdururdu.
- s200d (devirsiz eş; Aralık 2026 Geri Al + yeniden, mizan 2026): AYNI.

### s202e4 — K−1 azalışı K'nin mahsuplarından ÖNCE (Aralık dışı mahsup önceki yılın artığını DÜŞMEZ — KB2-1 / KB2-5 = A)
Olaylar: s200'ün 2025'i (Aralık 2025 mahsubuyla) → A00 İPTAL (2026 Kasım mahsubundan ÖNCE) → 2026 Kasım (F1, A1, mahsup) → Aralık (F2, A2, mahsup) → d1.
- Kâhin: Kasım mahsubu 2025-12 artığını DÜŞMEZ (Hesaplanan 200, İndirilecek 40 → ödenecek 160); Aralık mahsubu düşer (İndirilecek 60, artık −10 ayrı satırla
  dönem 2025-12 → ödenecek 50); d1 GEÇER, bilgi yok; yeni yıl açılışı s200 ile aynı (360 −220), dönem etiketli 191 YOK.
- Program (d3e): Kasım mahsubu artığı düşüyor (İndirilecek 30 → ödenecek 170; adım farkı 191 +10 / 360 −10), Aralık mahsubu 40 (adım farkı 191 −10 / 360 +10);
  yıl toplamı AYNI (360 −220) ama yeni yıl açılışında 191 @ 2025-12 −10 / 191 @ 2026-11 +10.

## 3. Bugün AYNI olan ve AYNI KALMASI gereken komşu sınıflar (gerileme bekçisi — ana oturum koşar)
- Aralık mahsubundan sonra Aralık alışı iptal, Ocak mahsubu YOK → d1 RET ["2026-12"]; Aralık Geri Al + yeniden (ödenecek 100) → d2 geçer (s201a).
- 31.12.2026 tarihli alıştan iade (A1'e bağlı) Aralık mahsubundan SONRA → d1 RET ["2026-12"]; yeniden mahsup İndirilecek 40, ödenecek 60, 360 −260 (s201b).
- Aralık mahsubundan sonra 31.12 alış 100 + KDV 20 (İndirilecek ARTIŞI) → d1 RET ["2026-12"] (S-DKD2-2 = A); adımlardan sonra 360 −220 (s202e1).
- Azalış mahsuptan ÖNCE (iptal → sonra Aralık mahsubu) → devir GEÇER (s202e2).
- Mahsupsuz önceki yıl ayı (2025-12 satış + alış, mahsup YOK) → devir geçer, yalnız bilgi "önceki yıl KDV mahsubu yapılmamış" ["2025-12"]; açılışta 391 −20 dönem
  etiketli (s202e3).
- K−1'in mahsuplu ayında mahsuptan sonra Hesaplanan değişimi ya da İndirilecek ARTIŞI → yalnız bilgi (KB2-3 = B; bugünkü gibi).
- YIL İÇİ S4 taşıması (aynı yıl içinde, bir ayın mahsubundan sonra girilen İndirilecek azalışı girildiği ayın — sonraki ayın — mahsubunda düşülür; ör. Mart'ın
  faturalı masrafı 05.04'te Ters Kaydet → Nisan mahsubu düşer, 191 = 0) — sürücüdeki bütün yıl içi senaryolar bugün AYNI; P2 bu davranışı ve satır etiketini
  DEĞİŞTİRMEZ.

## 4. Henüz kâhinde olmayan (bakım 21 — KB-2b — yazıyor; ana oturum P2'nin ana yanıtından sonra karşılaştırır)
- KB2-1 adımsız devirsiz: Ocak mahsubu Aralık artığını düşmez → Ocak 40, Aralık 191 −60 açık kalır (Aralık yeniden yapılana kadar).
- KB2-5: K−1 artığı var, K'nin yalnız Aralık DIŞI mahsubu var → devir RET (aylar = azalışın ayı); Aralık hareketi OLMADAN Aralık mahsubu yapılınca → devir geçer.
- KB2-2: K−2'nin mahsuplu ayında düşülmemiş azalış → devir RET (kesin); düşen fiş / adım yolu bakım 21'in okumasına bağlı (P2'de YANITI BEKLENEN dal).
