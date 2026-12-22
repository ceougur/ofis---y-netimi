# P1 — d3d yapım aşaması listesinden P1'e ayrılan kâhin ↔ program farkları (ana oturum, 12.12.2026 07:35 UTC)

Kaynak: t253-d3d ağacında `node test/bagimsiz/cari/kos.mjs --yapim-asamasi-yaz` (TZ=Europe/Istanbul, varsayılan koşu: bütün elle senaryolar + rastgele tohum 1–2) → test/bagimsiz/cari/YAPIM-ASAMASI.json; bu dosya o listenin paketi "2.5.3 P1 — iadenin kestiği taksit kaydı (KS41)" olan 7 kaydını AYNEN verir.
Listenin öbür paketleri (P1'in işi DEĞİL; dokunma): 2.5.3 G1 — ayrı POS iadesi kaleminin Kalan'ı (plan 212 (3)).

Nasıl kapanır: P1'in kodu her kaydı kâhinle aynı sayıya getirir; kapanan kayıt YAPIM listesinden SİLİNİR (koşucu 'YAPIM AŞAMASI KAPANDI — listeden silin' der; liste yalnız küçülür). Değeri değişen ya da listede olmayan yeni fark BAŞARISIZ'dır (yeni farkı listeye eklemek YASAK — ana oturuma raporla). Kâhinin beklentisi, senaryo dosyaları ve BILINEN.json DEĞİŞMEZ (test/bagimsiz/** yasak). Doğrulama: `npm run test:kahin-cari` (iki TZ).

## Kayıtlar

1. `k40-22-c5c-s-dkud4586e-1-iki-iade-ilki-iptal-15-02` · `k1:cari:PK3:gecikmis` — kâhin 130000 · program 100000 · sınıf BULGU KULLANICI · 2.5.0 kararıyla değişen
   - kâhinin kuralı: C16.4 B1 gecikmiş = Σ net kuyrukta vadesi < bugün olan açık borç yönlü kalemler — karşı yönlü kalemler kendi belge tarihinde netleşir (S92 A + (5) A), verilen avans ödeme gününün ertesinden (S93 A), Ödeme Sözü değiştirmez (S52 A), vadesiz kalem belge günü (S1 A)
   - not: KB-1 bakımı (41) KS41: iadenin kestiği taksit kaydı kâhinin kuyruğunu değiştirdi, gecikmiş farkı bundan; kural metnindeki S92 / S93 2.5.1'in Ç5-B işaretidir — etiket ana oturumca P1 (D BM-253-YAPIM-D3D)
2. `k40-23-c5c-s-dkud4586e-1-iki-iade-ilki-iptal-15-03` · `k1:cari:PK2:gecikmis` — kâhin 130000 · program 100000 · sınıf BULGU KULLANICI · 2.5.0 kararıyla değişen
   - kâhinin kuralı: C16.4 B1 gecikmiş = Σ net kuyrukta vadesi < bugün olan açık borç yönlü kalemler — karşı yönlü kalemler kendi belge tarihinde netleşir (S92 A + (5) A), verilen avans ödeme gününün ertesinden (S93 A), Ödeme Sözü değiştirmez (S52 A), vadesiz kalem belge günü (S1 A)
   - not: KB-1 bakımı (41) KS41: iadenin kestiği taksit kaydı kâhinin kuyruğunu değiştirdi, gecikmiş farkı bundan; kural metnindeki S92 / S93 2.5.1'in Ç5-B işaretidir — etiket ana oturumca P1 (D BM-253-YAPIM-D3D)
3. `k41-01-c5c-s-dkud4586e-1-iki-iade-kilit-kaldir-yeniden-02-02` · `k1:cari:A3:gecikmis` — kâhin 130000 · program 100000 · sınıf BULGU KULLANICI · 2.5.0 kararıyla değişen
   - kâhinin kuralı: C16.4 B1 gecikmiş = Σ net kuyrukta vadesi < bugün olan açık borç yönlü kalemler — karşı yönlü kalemler kendi belge tarihinde netleşir (S92 A + (5) A), verilen avans ödeme gününün ertesinden (S93 A), Ödeme Sözü değiştirmez (S52 A), vadesiz kalem belge günü (S1 A)
   - not: KB-1 bakımı (41) KS41: iadenin kestiği taksit kaydı kâhinin kuyruğunu değiştirdi, gecikmiş farkı bundan; kural metnindeki S92 / S93 2.5.1'in Ç5-B işaretidir — etiket ana oturumca P1 (D BM-253-YAPIM-D3D)
4. `k41-01-c5c-s-dkud4586e-1-iki-iade-kilit-kaldir-yeniden-02-02` · `k2:cari:A3:gecikmis` — kâhin 130000 · program 100000 · sınıf BULGU KULLANICI · 2.5.0 kararıyla değişen
   - kâhinin kuralı: C16.4 B1 gecikmiş = Σ net kuyrukta vadesi < bugün olan açık borç yönlü kalemler — karşı yönlü kalemler kendi belge tarihinde netleşir (S92 A + (5) A), verilen avans ödeme gününün ertesinden (S93 A), Ödeme Sözü değiştirmez (S52 A), vadesiz kalem belge günü (S1 A)
   - not: KB-1 bakımı (41) KS41: iadenin kestiği taksit kaydı kâhinin kuyruğunu değiştirdi, gecikmiş farkı bundan; kural metnindeki S92 / S93 2.5.1'in Ç5-B işaretidir — etiket ana oturumca P1 (D BM-253-YAPIM-D3D)
5. `k41-01-c5c-s-dkud4586e-1-iki-iade-kilit-kaldir-yeniden-02-02` · `k3:cari:A3:gecikmis` — kâhin 130000 · program 100000 · sınıf BULGU KULLANICI · 2.5.0 kararıyla değişen
   - kâhinin kuralı: C16.4 B1 gecikmiş = Σ net kuyrukta vadesi < bugün olan açık borç yönlü kalemler — karşı yönlü kalemler kendi belge tarihinde netleşir (S92 A + (5) A), verilen avans ödeme gününün ertesinden (S93 A), Ödeme Sözü değiştirmez (S52 A), vadesiz kalem belge günü (S1 A)
   - not: KB-1 bakımı (41) KS41: iadenin kestiği taksit kaydı kâhinin kuyruğunu değiştirdi, gecikmiş farkı bundan; kural metnindeki S92 / S93 2.5.1'in Ç5-B işaretidir — etiket ana oturumca P1 (D BM-253-YAPIM-D3D)
6. `k41-02-c5c-s-fark251-1-kart-tahsilati-silinir-02-02` · `k1:cari:SA:gecikmis` — kâhin 30000 · program 0 · sınıf BULGU KULLANICI · 2.5.0 kararıyla değişen
   - kâhinin kuralı: C16.4 B1 gecikmiş = Σ net kuyrukta vadesi < bugün olan açık borç yönlü kalemler — karşı yönlü kalemler kendi belge tarihinde netleşir (S92 A + (5) A), verilen avans ödeme gününün ertesinden (S93 A), Ödeme Sözü değiştirmez (S52 A), vadesiz kalem belge günü (S1 A)
   - not: KB-1 bakımı (41) KS41: iadenin kestiği taksit kaydı kâhinin kuyruğunu değiştirdi, gecikmiş farkı bundan; kural metnindeki S92 / S93 2.5.1'in Ç5-B işaretidir — etiket ana oturumca P1 (D BM-253-YAPIM-D3D)
7. `k41-03-c5c-s-fark251-1-kilit-kaldir-tahsilat-sil-yeniden-02-02` · `k3:cari:KR:gecikmis` — kâhin 30000 · program 0 · sınıf BULGU KULLANICI · 2.5.0 kararıyla değişen
   - kâhinin kuralı: C16.4 B1 gecikmiş = Σ net kuyrukta vadesi < bugün olan açık borç yönlü kalemler — karşı yönlü kalemler kendi belge tarihinde netleşir (S92 A + (5) A), verilen avans ödeme gününün ertesinden (S93 A), Ödeme Sözü değiştirmez (S52 A), vadesiz kalem belge günü (S1 A)
   - not: KB-1 bakımı (41) KS41: iadenin kestiği taksit kaydı kâhinin kuyruğunu değiştirdi, gecikmiş farkı bundan; kural metnindeki S92 / S93 2.5.1'in Ç5-B işaretidir — etiket ana oturumca P1 (D BM-253-YAPIM-D3D)

## Senaryolar (kâhinin senaryo dosyasından AYNEN: açıklama, dayanak, adımlar)

### k40-22-c5c-s-dkud4586e-1-iki-iade-ilki-iptal-15-02 (bugün 2027-02-15)

2.5.2 bakım 40 (KARARLAR §52 Y40-6; S-DKUD4586E-1 = B — BİLİNEN SINIF, beklenen A): kilit 31.12; aynı taksitli faturaya kilitten sonra iki iade (10.01, 12.01; 1'er adet), 14.01 ilki iptal. A (yazıldığı anki taksit) ↔ B (o anki en eski açık): PK3 15.02 1.300 ↔ 1.000 (SUS), 15.03 1.300 = 1.300 (değer); PK2 15.02 1.000 = 1.000 (değer), 15.03 1.300 ↔ 1.000 (SUS). Bakiye / kart / fatura açığı iki okumada aynı (değer). Ders 59: SUS'u kaldıran (468) → `elleYok` kırmızı. Kurgu (KARARLAR §52 Y40-10): F 01.12.2026 900 (3 × 300; vade 01.02 / 01.03 / 01.04.2027); 'kart tahsilatı 300' dilde YOK → 10.12 bağsız 300 + eski borç D 11.12 (tahsilsiz kurguda D 01.11); iade 10.01.2027 F'ye bağlı. Beklenenler ELLE (§52 'Elle sayılar'), kâhin koşulmadan. · Bakım 41 (KARARLAR §53 Y41-1; S-DKUD4586E-1 → A'nın kuralı TEK beklenti — iade başına kayıt, iptalde geri yazma): PK3'te iade2'nin kaydı t2 → iade1 iptal edilince t1 geri açılır, iade2 t2'de kalır → açık D 1.000 + t1 300 + t3 300; 15.02 gecikmiş D 1.000 + t1 300 = 1.300 (B'nin en eski açık okuması 1.000 verirdi → bu gün ayırt eder). SUS ve etiket kalktı. Ders 59: iade2'yi en eski açığa kaydıran kod (470) 1.000 → kırmızı.

dayanak: "KARARLAR §52 Y40-6; §53 Y41-1"

adımlar:
- `{"id": "c-PK3", "islem": "cari_ac", "ad": "PK3", "isim": "Kc40 PK3", "tarih": "2026-09-01"}`
- `{"id": "c-PK2", "islem": "cari_ac", "ad": "PK2", "isim": "Kc40 PK2", "tarih": "2026-09-01"}`
- `{"id": "d-PK3", "islem": "fatura", "ad": "DPK3", "cari": "PK3", "tutar": "1000", "tarih": "2026-11-01"}`
- `{"id": "f-PK3", "islem": "fatura", "ad": "FPK3", "cari": "PK3", "tutar": "900", "adet": 3, "tarih": "2026-12-01", "taksit": {"sayi": 3, "ilkVade": "2027-02-01"}}`
- `{"id": "f-PK2", "islem": "fatura", "ad": "FPK2", "cari": "PK2", "tutar": "900", "adet": 3, "tarih": "2026-12-01", "taksit": {"sayi": 3, "ilkVade": "2027-02-01"}}`
- `{"id": "t-PK2", "islem": "tahsilat", "cari": "PK2", "tutar": "300", "tarih": "2026-12-10"}`
- `{"id": "d-PK2", "islem": "fatura", "ad": "DPK2", "cari": "PK2", "tutar": "1000", "tarih": "2026-12-11"}`
- `{"id": "kilit", "islem": "donem_kilitle", "tarih": "2026-12-31"}`
- `{"id": "i-PK3a", "islem": "iade", "ad": "IPK3a", "fatura": "FPK3", "adet": 1, "tarih": "2027-01-10"}`
- `{"id": "i-PK2a", "islem": "iade", "ad": "IPK2a", "fatura": "FPK2", "adet": 1, "tarih": "2027-01-10"}`
- `{"id": "i-PK3b", "islem": "iade", "ad": "IPK3b", "fatura": "FPK3", "adet": 1, "tarih": "2027-01-12"}`
- `{"id": "i-PK2b", "islem": "iade", "ad": "IPK2b", "fatura": "FPK2", "adet": 1, "tarih": "2027-01-12"}`
- `{"id": "x-PK3", "islem": "fatura_iptal", "fatura": "IPK3a", "tarih": "2027-01-14"}`
- `{"id": "x-PK2", "islem": "fatura_iptal", "fatura": "IPK2a", "tarih": "2027-01-14"}`
- `{"id": "k1", "islem": "kontrol", "gecikmis": true}`

### k40-23-c5c-s-dkud4586e-1-iki-iade-ilki-iptal-15-03 (bugün 2027-03-15)

2.5.2 bakım 40 (KARARLAR §52 Y40-6; S-DKUD4586E-1 = B — BİLİNEN SINIF, beklenen A): kilit 31.12; aynı taksitli faturaya kilitten sonra iki iade (10.01, 12.01; 1'er adet), 14.01 ilki iptal. A (yazıldığı anki taksit) ↔ B (o anki en eski açık): PK3 15.02 1.300 ↔ 1.000 (SUS), 15.03 1.300 = 1.300 (değer); PK2 15.02 1.000 = 1.000 (değer), 15.03 1.300 ↔ 1.000 (SUS). Bakiye / kart / fatura açığı iki okumada aynı (değer). Ders 59: SUS'u kaldıran (468) → `elleYok` kırmızı. Kurgu (KARARLAR §52 Y40-10): F 01.12.2026 900 (3 × 300; vade 01.02 / 01.03 / 01.04.2027); 'kart tahsilatı 300' dilde YOK → 10.12 bağsız 300 + eski borç D 11.12 (tahsilsiz kurguda D 01.11); iade 10.01.2027 F'ye bağlı. Beklenenler ELLE (§52 'Elle sayılar'), kâhin koşulmadan. · Bakım 41 (KARARLAR §53 Y41-1; S-DKUD4586E-1 → A'nın kuralı TEK beklenti — iade başına kayıt, iptalde geri yazma): PK2'de (10.12 bağsız 300 t1'i kapatır) iade1 kaydı t2, iade2 kaydı t3 → iade1 iptal: t2 geri açılır, iade2 t3'te kalır → açık D 1.000 + t2 300; 15.03 gecikmiş 1.300. Ders 59: iade2'yi en eski açığa (t2) kaydıran kod (470 — B'nin cümlesi) açık t3 (vade 01.04) → 15.03 gecikmiş 1.000 → kırmızı (bu gün PK2'de AYIRT EDER; PK3'te etmez — k40-22'nin 15.02'si eder). SUS kalktı.

dayanak: "KARARLAR §52 Y40-6; §53 Y41-1"

adımlar:
- `{"id": "c-PK3", "islem": "cari_ac", "ad": "PK3", "isim": "Kc40 PK3", "tarih": "2026-09-01"}`
- `{"id": "c-PK2", "islem": "cari_ac", "ad": "PK2", "isim": "Kc40 PK2", "tarih": "2026-09-01"}`
- `{"id": "d-PK3", "islem": "fatura", "ad": "DPK3", "cari": "PK3", "tutar": "1000", "tarih": "2026-11-01"}`
- `{"id": "f-PK3", "islem": "fatura", "ad": "FPK3", "cari": "PK3", "tutar": "900", "adet": 3, "tarih": "2026-12-01", "taksit": {"sayi": 3, "ilkVade": "2027-02-01"}}`
- `{"id": "f-PK2", "islem": "fatura", "ad": "FPK2", "cari": "PK2", "tutar": "900", "adet": 3, "tarih": "2026-12-01", "taksit": {"sayi": 3, "ilkVade": "2027-02-01"}}`
- `{"id": "t-PK2", "islem": "tahsilat", "cari": "PK2", "tutar": "300", "tarih": "2026-12-10"}`
- `{"id": "d-PK2", "islem": "fatura", "ad": "DPK2", "cari": "PK2", "tutar": "1000", "tarih": "2026-12-11"}`
- `{"id": "kilit", "islem": "donem_kilitle", "tarih": "2026-12-31"}`
- `{"id": "i-PK3a", "islem": "iade", "ad": "IPK3a", "fatura": "FPK3", "adet": 1, "tarih": "2027-01-10"}`
- `{"id": "i-PK2a", "islem": "iade", "ad": "IPK2a", "fatura": "FPK2", "adet": 1, "tarih": "2027-01-10"}`
- `{"id": "i-PK3b", "islem": "iade", "ad": "IPK3b", "fatura": "FPK3", "adet": 1, "tarih": "2027-01-12"}`
- `{"id": "i-PK2b", "islem": "iade", "ad": "IPK2b", "fatura": "FPK2", "adet": 1, "tarih": "2027-01-12"}`
- `{"id": "x-PK3", "islem": "fatura_iptal", "fatura": "IPK3a", "tarih": "2027-01-14"}`
- `{"id": "x-PK2", "islem": "fatura_iptal", "fatura": "IPK2a", "tarih": "2027-01-14"}`
- `{"id": "k1", "islem": "kontrol", "gecikmis": true}`

### k41-01-c5c-s-dkud4586e-1-iki-iade-kilit-kaldir-yeniden-02-02 (bugün 2027-02-02)

2.5.3 bakım 41 (KARARLAR §53 Y41-1; S-DKUD4586E-1 → A'nın kuralı TEK beklenti): Kurgu (girdi SENARYO AİLESİ): F 01.12.2026 900 (3 adet × 300, 'Bu Satışı Taksitlendir'; t1 01.02, t2 01.03, t3 01.04.2027); Dönem Kilidi 31.12.2026; iade F'ye bağlı; 'eski borç' D 01.11.2026 açık hesap satış faturası. Beklenenler ELLE (KARARLAR §53 'Elle sayılar'), kâhin koşulmadan. K3 (D 1.000, kart tahsilatı yok): 10.01 iade1 → t1 (kayıt t1), 12.01 iade2 → t2 (kayıt t2 — o anda t1 iade1'le kapalı), 14.01 iade1 iptal → t1 yeniden açık, iade2 t2'de KALIR. k1 (kilitli): açık D 1.000 + t1 300 + t3 300; bakiye 1.000 + 900 − 300 = 1.600; 02.02 gecikmiş D 1.000 + t1 300 (vade 01.02 < 02.02) = 1.300; F açık 600; kart Toplam 900, Kalan 600. 15.01 kilit kaldırılır → k2: kart iade2'nin KAYDINDAN (t2) küçülür → Toplam 600, Kalan 600 (t1 + t3), gecikmiş 1.300. 16.01 kilit yeniden 31.12 → k3 = k1. Ders 59 — hangi yanlış kod geçerdi: iade2'yi o anki en eski açığa kaydıran kod (S-DKUD4586E-1 C'nin cümlesi — mutant 470) açık t2 + t3 → 02.02 gecikmiş 1.000 (t2 vadesi 01.03) → kırmızı; iptal edilen iadenin kestiğini geri yazmayan kod (471) t1 kapalı → 1.000 → kırmızı; kilit kalkınca kayıttan değil en eskiden küçülten kod Toplam aynı ama t1 kalkar → k2 gecikmiş 1.000 → kırmızı. 02.02 seçildi: t1'in vadesinin ERTESİ (vade günü gecikmiş değildir — 01.02'de iki okuma aynı çıkardı; gece yarısı İstanbul ↔ UTC kayması bir gün öne alırsa 01.02 olur → kırmızı).

dayanak: "KARARLAR §53 Y41-1 (a)–(e); girdi 1.1 KÂHİNE DÜŞEN"

adımlar:
- `{"id": "c-A3", "islem": "cari_ac", "ad": "A3", "isim": "Kb41 A3", "tarih": "2026-09-01"}`
- `{"id": "f-DA3", "islem": "fatura", "ad": "DA3", "cari": "A3", "tutar": "1000", "tarih": "2026-11-01"}`
- `{"id": "f-FA3", "islem": "fatura", "ad": "FA3", "cari": "A3", "tutar": "900", "adet": 3, "tarih": "2026-12-01", "taksit": {"sayi": 3, "ilkVade": "2027-02-01"}}`
- `{"id": "kilit", "islem": "donem_kilitle", "tarih": "2026-12-31"}`
- `{"id": "i1", "islem": "iade", "ad": "IA3a", "fatura": "FA3", "adet": 1, "tarih": "2027-01-10"}`
- `{"id": "i2", "islem": "iade", "ad": "IA3b", "fatura": "FA3", "adet": 1, "tarih": "2027-01-12"}`
- `{"id": "x1", "islem": "fatura_iptal", "fatura": "IA3a", "tarih": "2027-01-14"}`
- `{"id": "k1", "islem": "kontrol", "gecikmis": true}`
- `{"id": "kilit0", "islem": "donem_kilitle", "tarih": ""}`
- `{"id": "k2", "islem": "kontrol", "gecikmis": true}`
- `{"id": "kilit2", "islem": "donem_kilitle", "tarih": "2026-12-31"}`
- `{"id": "k3", "islem": "kontrol", "gecikmis": true}`

### k41-02-c5c-s-fark251-1-kart-tahsilati-silinir-02-02 (bugün 2027-02-02)

2.5.3 bakım 41 (KARARLAR §53 Y41-1 (c), Y41-2 (a) / (c) / (ç); S-FARK251-1 tetikleyici (1) — kart tahsilatının silinmesi; DİL EKİ `kart_tahsilat {fatura}` + `kart_tahsilat_sil`): Kurgu (girdi SENARYO AİLESİ): F 01.12.2026 900 (3 adet × 300, 'Bu Satışı Taksitlendir'; t1 01.02, t2 01.03, t3 01.04.2027); Dönem Kilidi 31.12.2026; iade F'ye bağlı; 'eski borç' D 01.11.2026 açık hesap satış faturası. Beklenenler ELLE (KARARLAR §53 'Elle sayılar'), kâhin koşulmadan. SA (iadeden ÖNCE yazılmış tahsilat silinir): 05.01 F'nin kendi kartına kart tahsilatı 300 (> L bağ; t1'in L açığı 300 → t1), 10.01 iade → o anda t1 kapalı → kayıt t2; 20.01 tahsilat silinir (Kasa −300) → t1 açık, t2 iadeyle kapalı, t3 açık: bakiye 900 − 300 = 600, gecikmiş 300 (t1), F açık 600. SB (iadeden SONRA yazılmış tahsilat silinir): 10.01 iade → t1 (kayıt), 20.01 kart tahsilatı 300 → t2, 25.01 silinir → açık t2 + t3: bakiye 600, gecikmiş 0 (t2 vadesi 01.03), F açık 600. SC (sıra — kayıtlı iade tahsilattan önce): D 1.000; 10.01 iade → t1 (kayıt); 20.01 kart tahsilatı 300 → t2 (t1 iadenin) → açık D 1.000 + t3 300: bakiye 1.000 + 900 − 300 − 300 = 1.300, gecikmiş 1.000, F açık 300. Kasa: SA 0, SB 0, SC 300 → 300. Ders 59 — hangi yanlış kod geçerdi: silinince kaydı en eski açığa kaydıran (472) SA'da iade t1'e → gecikmiş 0 → kırmızı; tahsilatı kayıtlı iadeden ÖNCE dağıtan (481) SC'de tahsilat t1'i alır, iadenin 300'ü bağsız kalıp D'yi kapatır → gecikmiş 700, F açık 600 → kırmızı; kendi kart hedefini yok sayan (474) SC'de tahsilat bağsız → D 700 → kırmızı. SB yalnız tetikleyicinin kendisi (kayıt korunur; ayırt etmez — bkz. rapor DERS 59 TABLOSU).

dayanak: "KARARLAR §53 Y41-1 (c), Y41-2 (a) / (c) / (ç); girdi 1.2 KÂHİNE DÜŞEN (a), §3 (a) / (b)"

adımlar:
- `{"id": "c-SA", "islem": "cari_ac", "ad": "SA", "isim": "Kb41 SA", "tarih": "2026-09-01"}`
- `{"id": "c-SB", "islem": "cari_ac", "ad": "SB", "isim": "Kb41 SB", "tarih": "2026-09-01"}`
- `{"id": "c-SC", "islem": "cari_ac", "ad": "SC", "isim": "Kb41 SC", "tarih": "2026-09-01"}`
- `{"id": "f-DSC", "islem": "fatura", "ad": "DSC", "cari": "SC", "tutar": "1000", "tarih": "2026-11-01"}`
- `{"id": "f-FSA", "islem": "fatura", "ad": "FSA", "cari": "SA", "tutar": "900", "adet": 3, "tarih": "2026-12-01", "taksit": {"sayi": 3, "ilkVade": "2027-02-01"}}`
- `{"id": "f-FSB", "islem": "fatura", "ad": "FSB", "cari": "SB", "tutar": "900", "adet": 3, "tarih": "2026-12-01", "taksit": {"sayi": 3, "ilkVade": "2027-02-01"}}`
- `{"id": "f-FSC", "islem": "fatura", "ad": "FSC", "cari": "SC", "tutar": "900", "adet": 3, "tarih": "2026-12-01", "taksit": {"sayi": 3, "ilkVade": "2027-02-01"}}`
- `{"id": "kilit", "islem": "donem_kilitle", "tarih": "2026-12-31"}`
- `{"id": "ta", "islem": "kart_tahsilat", "cari": "SA", "fatura": "FSA", "tutar": "300", "tarih": "2027-01-05"}`
- `{"id": "ia", "islem": "iade", "ad": "ISA", "fatura": "FSA", "adet": 1, "tarih": "2027-01-10"}`
- `{"id": "ib", "islem": "iade", "ad": "ISB", "fatura": "FSB", "adet": 1, "tarih": "2027-01-10"}`
- `{"id": "ic", "islem": "iade", "ad": "ISC", "fatura": "FSC", "adet": 1, "tarih": "2027-01-10"}`
- `{"id": "sa", "islem": "kart_tahsilat_sil", "tahsilat": "ta"}`
- `{"id": "tb", "islem": "kart_tahsilat", "cari": "SB", "fatura": "FSB", "tutar": "300", "tarih": "2027-01-20"}`
- `{"id": "tc", "islem": "kart_tahsilat", "cari": "SC", "fatura": "FSC", "tutar": "300", "tarih": "2027-01-20"}`
- `{"id": "sb", "islem": "kart_tahsilat_sil", "tahsilat": "tb"}`
- `{"id": "k1", "islem": "kontrol", "gecikmis": true}`

### k41-03-c5c-s-fark251-1-kilit-kaldir-tahsilat-sil-yeniden-02-02 (bugün 2027-02-02)

2.5.3 bakım 41 (KARARLAR §53 Y41-1 (d), Y41-2 (a); S-FARK251-1 tetikleyici (2) — kilit kaldır + yeniden koy, arada kart tahsilatı silinir): Kurgu (girdi SENARYO AİLESİ): F 01.12.2026 900 (3 adet × 300, 'Bu Satışı Taksitlendir'; t1 01.02, t2 01.03, t3 01.04.2027); Dönem Kilidi 31.12.2026; iade F'ye bağlı; 'eski borç' D 01.11.2026 açık hesap satış faturası. Beklenenler ELLE (KARARLAR §53 'Elle sayılar'), kâhin koşulmadan. KR: 05.01 F'nin kendi kartına kart tahsilatı 300 → t1; 10.01 iade → kayıt t2; 12.01 kilit kaldırılır → k1: kart KAYITTAN (t2) küçülür → Toplam 600, tahsilat t1'i kapatır → açık t3: Kalan 300, F açık 300, bakiye 900 − 300 − 300 = 300, gecikmiş 0, Kasa 300. 14.01 tahsilat silinir (kilit yok — kilitli dönemde değil) → k2: açık t1 + t3: Kalan 600, bakiye 600, gecikmiş 300 (t1), Kasa 0. 16.01 kilit yeniden 31.12 → k3: kart AYNI taksite (t2) geri büyür → Toplam 900; iade kaydı t2 → açık t1 + t3: Kalan 600, bakiye 600, gecikmiş 300. Ders 59 — hangi yanlış kod geçerdi: yeniden konunca kaydı yeniden hesaplayan (473) k3'te iade t1'e → açık t2 + t3 → gecikmiş 0 → kırmızı; geri büyümeyen (464) k3 Toplam 600 → kırmızı; geri büyümeyi son taksite yazan (465) k3'te t2 kapalı kalmaz → Kalan 900 − … → kırmızı.

dayanak: "KARARLAR §53 Y41-1 (d), Y41-2 (a); §52 Y40-3 / Y40-4"

adımlar:
- `{"id": "c-KR", "islem": "cari_ac", "ad": "KR", "isim": "Kb41 KR", "tarih": "2026-09-01"}`
- `{"id": "f-FKR", "islem": "fatura", "ad": "FKR", "cari": "KR", "tutar": "900", "adet": 3, "tarih": "2026-12-01", "taksit": {"sayi": 3, "ilkVade": "2027-02-01"}}`
- `{"id": "kilit", "islem": "donem_kilitle", "tarih": "2026-12-31"}`
- `{"id": "t1", "islem": "kart_tahsilat", "cari": "KR", "fatura": "FKR", "tutar": "300", "tarih": "2027-01-05"}`
- `{"id": "i1", "islem": "iade", "ad": "IKR", "fatura": "FKR", "adet": 1, "tarih": "2027-01-10"}`
- `{"id": "kilit0", "islem": "donem_kilitle", "tarih": ""}`
- `{"id": "k1", "islem": "kontrol", "gecikmis": true}`
- `{"id": "s1", "islem": "kart_tahsilat_sil", "tahsilat": "t1"}`
- `{"id": "k2", "islem": "kontrol", "gecikmis": true}`
- `{"id": "kilit2", "islem": "donem_kilitle", "tarih": "2026-12-31"}`
- `{"id": "k3", "islem": "kontrol", "gecikmis": true}`
