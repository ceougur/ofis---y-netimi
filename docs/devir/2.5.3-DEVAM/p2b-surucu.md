# P2b — kâhin ↔ program farkları (ANA OTURUMUN ÖZETİ, 13.12.2026)

Kaynak: ana oturumun muhasebe sürücüsü koşusu, sınama ağacı t253-p2b-taban (= çalışma dalı + P2 + muhasebe / devir kâhini bakımı 22). Sürücü her senaryoyu UTC ve
Europe/Istanbul'da koşar; aşağıdaki farklar iki saat diliminde AYNI. "Kâhin" = programın kodunu görmeden yalnız kullanıcı kararlarından yazılmış bağımsız muhasebe /
devir modeli (CLAUDE.md ders 5). Kâhinin ve sürücünün dosyalarını (`test/bagimsiz/**`) OKUMA — gereken her şey bu dosyada. Kâhin ↔ program karşılaştırmasını ana
oturum koşar; §1–§3'teki satırlar P2b birleşince AYNI olmalı (P2b'nin kabul hedefi), §4 bilgi içindir, §5 gerileme bekçisidir.

Gösterim: tutarlar TL; "191 @ 2024-12" = 191 hesabının o KDV dönemi etiketli bakiyesi. d1 = devir denemesi (K = kesim, "devir günü" = devrin yapıldığı gün).
P2'nin kapattığı farklar (s198a1, s199b1, s199b2, s200, s202e4) bu tabanda 0 fark.

## 1. s206 — iki yıl önceki (K−2) mahsuplu ayda mahsuptan sonra İndirilecek KDV azalışı (KB2-2 = A, S-K2DUS-1 = A)
Olaylar: 2024: 01.12 alış A0 (gider) 100 (KDV 0); 10.12 satış F0 100 + KDV 20; 11.12 alış A00 (gider) 50 + KDV 10; Aralık 2024 KDV mahsubu.
2026: 10.11 satış F1 1.000 + 200; 12.11 alış A1 (gider) 200 + 40; Kasım 2026 mahsubu; 05.12 satış F2 500 + 100; 06.12 alış A2 (gider) 300 + 60; Aralık 2026
mahsubu. SONRA A00 iptal (Aralık 2024 İndirilecek KDV 10 → 0; 191 @ 2024-12 −10). d1: K 31.12.2026, devir günü 05.02.2027. 2025'te kayıt yok.
- Kâhin: d1 RET, neden "KDV mahsubundan sonra değişen ay", aylar ["2024-12"] (AZALIŞIN AYI).
- Program (p2b-taban): d1 RET (409, aynı neden kodu) ama aylar ["2026-12"]; ileti AYNEN (başı): "Mahsuptan Sonra Değişen KDV Ayı Var: Aralık 2026 KDV mahsubundan
  sonra bu aya ya da önceki aylara İndirilecek KDV'yi azaltan kayıt girildi ya da değişti (ör. alış faturası silindi ya da iptal edildi): İndirilecek KDV 60,00 TL
  iken 50,00 TL " — azalışın ayı (Aralık 2024) ve tutarı (10,00) adıyla yok.
- Son mizan (120, 191, 320, 360, 600, 770, cariler) AYNI (devir durduğu için).
- Kâhinin kuralı (bakım 22, S-K2DUS-1 = A; KB-2c raporu "SÜRÜCÜ İÇİN", girdi §6): K'nin Aralık mahsubu (ay = K-12) K−2 ve öncesinin düşülmemiş azalışını da AYRI
  satırla düşer (191 borç, kendi dönem etiketi); kilitli ara yıla dokunulmaz. Kâhinin s206'sı adımları koşmuyor — adımların sayıları için girdi / görev metnindeki
  KABUL TABLOSU (ana oturumun elle hesabı).

## 2. s207 — kalemsiz iadede bölme yuvarlaması (KB2-4 = A)
Olaylar: 10.11.2026 satış F1 1.000 + KDV 200; Kasım 2026 mahsubu; 01.12 satış F2 1.000 + 200; 05.12 satış iadesi I1 (asıl fatura F1; kalemsiz; kâhinde KDV dahil
999,99 → matrah 833,33 + KDV 166,66); mizan 01.12–05.12; Aralık 2026 mahsubu; d1: K 31.12.2026, devir günü 05.01.2027.
- Kâhin: iade 999,99 = 833,33 + 166,66 (matrah önce: 999,99 / 1,20 = 833,325 → 833,33; KDV = 999,99 − 833,33). Cari C1 1.400,01; 120 1.400,01; 360 −233,34; devirde
  açık kalem F1 200,01 (F2 1.200,00).
- Program: iade adımında 120 ve cari 0,01 fazla düşer, 191 0,01 fazla (iade toplamı 1.000,00 / KDV 166,67); Aralık mahsubunda 191 / 360 0,01 kayar; cari C1 1.400,00;
  360 −233,33; devirde açık kalem F1 200,00, ekstre satırları ve arşiv / yeni yıl açılışı aynı 0,01 ile.
- ANA OTURUM NOTU: sürücü programda kalemsiz iadeyi asıl faturanın satırından MİKTAR seçerek kuruyor (programda iade belgesi asıl faturadan kalem + miktar seçilerek
  yapılır; kâhinin kalemsiz iadesi KDV dahil tutardır). Programda KDV DAHİL TUTARIN bölündüğü bir iade / belge yolu VARSA KB2-4 = A orada uygulanır; YOKSA fark sürücünün
  eşlemesinden doğar (programın kuralı değil) — önce koddan bak, raporda hangi yol olduğunu yaz (kod yoksa DOĞRULANMADI + sürücü bakımı önerisi; uydurma kod YAZMA).
- Kararın örnekleri (KB-2b raporu "SÜRÜCÜ İÇİN", girdi §6 AYNEN): 999,99 / %20 → 833,33 + 166,66; 100,01 / %10 → 90,92 + 9,09; 1,00 / %1 → 0,99 + 0,01.

## 3. s160 — Kapatılacak Fatura bağı ve GÜNCEL kilit (KB2-6 = B, S-K32-TEYIT = A)
Olaylar: 01.03.2026 satış TF 350,40; 05.03 Borç Yaz TB 1.245,40 (vade 19.02.2027); 10.03 satış iadesi TI (asıl TF) 175,20; 15.03 bağsız havale tahsilatı 175,20;
22.03 satış TF2 408,00; 31.03 dönem kilidi; 15.05 havale tahsilatı 128,00 (Kapatılacak Fatura = TF); 31.12 dönem kilidi; SONRA kilit 30.06'ya geri alınır (güncel
kilit 30.06 — bağın günü 15.05'i KAPSAR); raporlar 15.01.2027: Açık Faturalar ve Gecikmiş (C1).
- Kâhin: Açık Faturalar TF2 açığı 408,00; Gecikmiş C1 408,00 (S-K32-TEYIT = A: "güncel kilit bağın gününü kapsar; s160 408,00").
- Program: TF2 280,00; Gecikmiş 280,00 (S-K32-TEYIT'in B şıkkındaki eski sayı — bağı 31.03 kilidiyle ölçen hâl).
- Öbür bütün satırlar (102, 120, 600, 602, 610, cari) AYNI.

## 4. Bu tabanda süren, P2b'nin DOKUNMAYACAĞI farklar (bilgi — ana oturumda)
- POS iadesi adım farkları (s191b, s192b, s193a–d, s194b; son durum AYNI) ve s195a / s195b (aynı POS'a aynı güne iki valör): kökleri 2.5.2'de yazılı, sürücü /
  sınıflama bakımı; program değişmez.
- s159 Açık Faturalar alış MHA (kâhin şüphesi sınıfı, 2.5.2'den); s174a, s14, s103 (program sınırı, sınıflı); s141 (ret nedeni kümesi, sınıflı); s169, s181a, s181b
  (ölçülemedi, sınıflı) — d3e'den beri aynı.

## 5. Gerileme bekçisi (ana oturum koşar)
P2'nin kapattığı s198a1 / s199b1 / s199b2 / s200 / s202e4 ve P2 sürücü özetinin §3 komşuları AYNI kalır; KDV Mahsup Fişi listesi ile devir ön denetimi tek hesap;
YIL İÇİ S4 taşıması değişmez; K−1 kuralları (KB2-1 / KB2-5 / S-O1K-1) değişmez.
