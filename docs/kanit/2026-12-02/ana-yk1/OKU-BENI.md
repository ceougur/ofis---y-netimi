# 2.5.2 ana oturum — kâhin birleşimi kanıtı (cari kâhini 31–34 + sürücü eşlemesi, muhasebe kâhini 2–3)

Sınama ağacı (bellekte, /dev/shm/sa252): çalışma dalı 62f4d078 + `git merge --no-ff t251-kc34` (52571263) + `git merge --no-ff t251-kd3` (956e030f)
+ yapım aşaması listesinin yeniden üretimi ve paket etiketleri (5650d46d) + 2.5.1 BM-KS-2 etiketi (781cad52). Her adım `tools/kanit.mjs kos` ile koşuldu
(`kanit-araci/` = aracın json + günlük kayıtları; `*.konsol` = tam konsol çıktısı; `ADIMLAR*.txt` = adım başına aracın çıkış kodu). Betikler `betik/`.
Saat dilimleri: her adım TZ=UTC ve TZ=Europe/Istanbul; iki dilimin sayıları her adımda AYNI.

| Betik | Adım | Sonuç |
|---|---|---|
| kos.sh | cari kâhini öz test (kc-oz) | 17.255 / 17.255 GEÇTİ |
| kos.sh | cari kâhini elle senaryolar (kc-elle) | 370 / 370 GEÇTİ |
| kos.sh | eski cari kâhini (t251-kc33) + yeni senaryolar (kc-eski-kirmizi) | 287 / 370 — 83 kırmızı, BEKLENEN (yeni dil adımlarında 'ANAHTAR YOK'); araç 'ÇELİŞKİ' der: iç komut çıkışı 0, özette 83 başarısız |
| kos.sh | G3 ham (kc-g3) | 146 / 147, BEKLENMEYEN 255 (ajanın ham G3'ü de aynı) → sınıflama kos2'de |
| kos.sh | muhasebe kâhini test (kd-test) | 298 / 298 GEÇTİ |
| kos.sh | muhasebe beklenen dosyaları (kd-denetle) | 'güncel' — iç komut çıkışı 0; araç 'BELİRSİZ (özet satırı tanınmadı)' (biçim) |
| kos.sh | muhasebe eski model (kd-eski-kirmizi) | YANLIŞ KURGU — eski klasör eski senaryoları taşıdı (282 test, 12 kırmızı); KANIT SAYILMAZ (ders 38), doğru kurgu kos2'de |
| kos2.sh | G3 sınıflaması (kc-g3-neden, kc-g3-sinif) | g3-neden 5 / 5 doğrulandı; 'sınıflanan 255 · BEKLENMEYEN 0' |
| kos2.sh | muhasebe eski model, DOĞRU kurgu (kd-eski-model: yeni klasör + yalnız t251-kd2 model.py) | 264 / 298 — 34 kırmızı, BEKLENEN; kırmızı test adları ajanınkiyle birebir (betik/ajan.txt ↔ betik/benim.txt) |
| kos3.sh | kâhin ↔ program (kahin-cari, kahin-defter) | defter 187 / 187; cari 29.141 / 29.211 — 70 kırmızının hepsi 'YAPIM AŞAMASI KAPANDI', yeni fark 0 |
| kos4.sh | yapım aşaması listesinin yeniden üretimi (yapim-yaz, `--yapim-asamasi-yaz --mutasyonsuz`) | 577 → 507 kayıt: YENİ 0, KAPANAN 70, DEĞİŞEN 0 (yapim-eski.json ↔ yapim-yeni.json, betik/yapim-fark.py); araç 'BELİRSİZ' (liste yazıcısının özet satırı yok — biçim) |
| — | paket ayrımı (betik/etiket-ekle.py, etiket-252.py, d75-etiket.py, etiket-252b.py) | AYRIŞTIRILMADI 0 |
| kos5.sh | d75 kilit zinciri, kilit paketi tur 2 kodunda (ölçüm kopyası d3c574a3; d75-kilit2/) | 375 / 423 — 36 kayıt KAPANIYOR, 12 YENİ fark (kilit paketinin sonraki turuna); iki dilimde fark dosyaları bayt bayt aynı |
| kos6.sh | etiketli listeyle kâhin ↔ program | kahin-cari 29.211 / 29.211 ('121 senaryo, 29718 denetim, 0 fark, 507 yapım aşaması, 0 okuma hatası, 0 yakalanmayan mutasyon'); kahin-defter 187 / 187 |
| kos6.sh | d71 (2.5.1 BM-KS-2) kilit paketi tur 2 kodunda (d71-kilit2/) | 328 / 357; 29 yapım kaydı bugünkü kodla AYNEN (kapanan 0, yeni fark 0) → d71 taksit kartı Toplam / Ödenen 'K1–K5 birleşik tur' |
| kos7.sh | BM-KS-2 etiketinden sonra (781cad52): d71 tek senaryo (d71-k15/) + yapım aşaması kapısı testi | d71 328 / 328 (29 yapım: K1–K5 birleşik tur 6, Kilit paketi 22, eşleme 1; 0 fark); kapı 13 / 13 |

Yapım aşaması listesinin dağılımı (507): Ç5-C 353, Kilit paketi 134, eşleme 11, K1–K5 birleşik tur 6, Cari kâhini 35 3. Kararlar: iş listesi D (BM-252-YA-1, BM-252-YA-2; 2.5.1 BM-KS-1 / BM-KS-2).
