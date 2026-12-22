# P1c — yapım aşaması listesinden P1c'ye ayrılan kayıtlar (ana oturum, 18.12.2026)

Kaynak: t253-p1c-taban'daki test/bagimsiz/cari/YAPIM-ASAMASI.json (49 kayıt). P1c'nin işi '2.5.3 P1c' başlığındaki kayıtları programda kâhinle aynı yapmak. 'KB-1f' başlığındaki d78 kayıtlarına ve G1'in 2 kaydına DOKUNULMAZ (program 408'de kalır; kâhin tarafı kullanıcı kararıyla).

## 2.5.3 KB-1f — d78 kâhin beklentisi (S-K32-TEYIT ↔ S-K3-2; S-P1B2-2 kullanıcıda) — programa DOKUNULMAZ — 6 kayıt

| senaryo | anahtar | program | kâhin | sınıf |
|---|---|---|---|---|
| d78-c5c-s-k3-2-geri-alinmamis-kilit-gunu | k2:cari:T:gecikmis | 40800 | 28000 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| d78-c5c-s-k3-2-geri-alinmamis-kilit-gunu | k2:fatura:TF2:acik | 40800 | 28000 | İNCELE AJAN · 2.5.0 kararıyla değişen |
| d78-c5c-s-k3-2-geri-alinmamis-kilit-gunu | k2:fatura:TF2:gosterilen | 40800 | 28000 | İNCELE AJAN · 2.5.0 kararıyla değişen |
| d78-c5c-s-k3-2-geri-alinmamis-kilit-gunu | k2:fatura:TF2:liste:gosterilen | 40800 | 28000 | İNCELE AJAN · 2.5.0 kararıyla değişen |
| d78-c5c-s-k3-2-geri-alinmamis-kilit-gunu | k2:hareket:tb:kalan | 111740 | 124540 | İNCELE AJAN · 2.5.0 kararıyla değişen |
| d78-c5c-s-k3-2-geri-alinmamis-kilit-gunu | k2:takvim:fatura:TF2 | {"amount": 40800, "direction": "in"} | {"amount": 28000, "direction": "in"} | İNCELE YAYGIN · 2.5.0 kararıyla değişen |

## 2.5.3 G1 — ayrı POS iadesi kaleminin Kalan'ı (plan 212 (3)) — 2 kayıt

| senaryo | anahtar | program | kâhin | sınıf |
|---|---|---|---|---|
| d94-c5c-ks38-2-kilit-geri-sonra-ileri | k1:hareket:i2:kalan | "alan yok" | 10000 | BULGU BAŞ MİMAR · SINIF DIŞI |
| k41-07-c5c-ks39-1-kilit-geri-sonra-tahsilat-ile-iade-arasina | k1:hareket:i2:kalan | "alan yok" | 10000 | BULGU BAŞ MİMAR · SINIF DIŞI |

## 2.5.3 P1c — kapsayan Mevcut Borç kartı + iade iptali (KS41-2, KS42-1/2/4, KS43-1/2, KS44-1) — 41 kayıt

| senaryo | anahtar | program | kâhin | sınıf |
|---|---|---|---|---|
| k40-16-c5c-kilit-c-fatura-ile-iade-arasi-15-03 | k1:kart:KM:taksit3:odenen | "okunamadı" | 0 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k40-16-c5c-kilit-c-fatura-ile-iade-arasi-15-03 | k1:kart:KM:toplam | 60000 | 90000 | BULGU PLAN · SINIF DIŞI |
| k40-17-c5c-kilit-c-fatura-ile-iade-arasi-15-04 | k1:kart:KM:taksit3:odenen | "okunamadı" | 0 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k40-17-c5c-kilit-c-fatura-ile-iade-arasi-15-04 | k1:kart:KM:toplam | 60000 | 90000 | BULGU PLAN · SINIF DIŞI |
| k42-02-c5c-ks41-2-kapsayan-kart-gorunen-kalan-siniri | k1:kart:KM1:taksit3:odenen | "okunamadı" | 0 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k42-02-c5c-ks41-2-kapsayan-kart-gorunen-kalan-siniri | k1:kart:KM1:toplam | 60000 | 90000 | BULGU PLAN · SINIF DIŞI |
| k42-02-c5c-ks41-2-kapsayan-kart-gorunen-kalan-siniri | k1:kart:KM2:taksit3:odenen | "okunamadı" | 0 | BULGU KULLANICI · SINIF DIŞI |
| k42-02-c5c-ks41-2-kapsayan-kart-gorunen-kalan-siniri | k1:kart:KM2:toplam | 60000 | 90000 | BULGU PLAN · SINIF DIŞI |
| k42-02-c5c-ks41-2-kapsayan-kart-gorunen-kalan-siniri | k1:kart:KM3:taksit3:odenen | "okunamadı" | 0 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k42-02-c5c-ks41-2-kapsayan-kart-gorunen-kalan-siniri | k1:kart:KM3:toplam | 60000 | 90000 | BULGU PLAN · SINIF DIŞI |
| k42-03-c5c-ks42-sus-siniflari | k1:cari:M4:gecikmis | 40000 | 20000 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k42-03-c5c-ks42-sus-siniflari | k1:kart:KM4:odenen | 0 | 10000 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k42-03-c5c-ks42-sus-siniflari | k1:kart:KM4:taksit1:odenen | 0 | 10000 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k42-03-c5c-ks42-sus-siniflari | k1:kart:KM4:toplam | 50000 | 90000 | BULGU PLAN · SINIF DIŞI |
| k42-03-c5c-ks42-sus-siniflari | k1:kart:KM5:taksit3:odenen | "okunamadı" | 0 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k42-03-c5c-ks42-sus-siniflari | k1:kart:KM5:toplam | 60000 | 90000 | BULGU PLAN · SINIF DIŞI |
| k43-01-c5c-ks42-1-gorunen-kalan-kart-disi-pay | k1:cari:N1:gecikmis | 40000 | 20000 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k43-01-c5c-ks42-1-gorunen-kalan-kart-disi-pay | k1:cari:N3:gecikmis | 40000 | 20000 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k43-01-c5c-ks42-1-gorunen-kalan-kart-disi-pay | k1:cari:N4:gecikmis | 40000 | 20000 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k43-01-c5c-ks42-1-gorunen-kalan-kart-disi-pay | k1:kart:KN1:odenen | 0 | 10000 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k43-01-c5c-ks42-1-gorunen-kalan-kart-disi-pay | k1:kart:KN1:taksit1:odenen | 0 | 10000 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k43-01-c5c-ks42-1-gorunen-kalan-kart-disi-pay | k1:kart:KN1:toplam | 50000 | 90000 | BULGU PLAN · SINIF DIŞI |
| k43-01-c5c-ks42-1-gorunen-kalan-kart-disi-pay | k1:kart:KN2:odenen | 50000 | 60000 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k43-01-c5c-ks42-1-gorunen-kalan-kart-disi-pay | k1:kart:KN2:taksit2:odenen | 10000 | 30000 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k43-01-c5c-ks42-1-gorunen-kalan-kart-disi-pay | k1:kart:KN2:taksit3:odenen | 10000 | 0 | BULGU KULLANICI · SINIF DIŞI |
| k43-01-c5c-ks42-1-gorunen-kalan-kart-disi-pay | k1:kart:KN2:toplam | 50000 | 90000 | BULGU PLAN · SINIF DIŞI |
| k43-01-c5c-ks42-1-gorunen-kalan-kart-disi-pay | k1:kart:KN3:odenen | 0 | 10000 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k43-01-c5c-ks42-1-gorunen-kalan-kart-disi-pay | k1:kart:KN3:taksit1:odenen | 0 | 10000 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k43-01-c5c-ks42-1-gorunen-kalan-kart-disi-pay | k1:kart:KN3:toplam | 50000 | 90000 | BULGU PLAN · SINIF DIŞI |
| k43-01-c5c-ks42-1-gorunen-kalan-kart-disi-pay | k1:kart:KN4:odenen | 0 | 10000 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k43-01-c5c-ks42-1-gorunen-kalan-kart-disi-pay | k1:kart:KN4:taksit1:odenen | 0 | 10000 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k43-01-c5c-ks42-1-gorunen-kalan-kart-disi-pay | k1:kart:KN4:toplam | 50000 | 90000 | BULGU PLAN · SINIF DIŞI |
| k43-02-c5c-ks42-2-fazla-gorunen-kalandan-avans | k1:kart:KA1:taksit3:odenen | "okunamadı" | 0 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k43-02-c5c-ks42-2-fazla-gorunen-kalandan-avans | k1:kart:KA1:toplam | 60000 | 90000 | BULGU PLAN · SINIF DIŞI |
| k43-02-c5c-ks42-2-fazla-gorunen-kalandan-avans | k1:kart:KA2:taksit2:odenen | 10000 | 30000 | BULGU KULLANICI · SINIF DIŞI |
| k43-02-c5c-ks42-2-fazla-gorunen-kalandan-avans | k1:kart:KA2:taksit3:odenen | 10000 | 0 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k43-02-c5c-ks42-2-fazla-gorunen-kalandan-avans | k1:kart:KA2:toplam | 50000 | 90000 | BULGU PLAN · SINIF DIŞI |
| k44-01-c5c-ks43-2-iade-iptal-baska-acik-borc | k1:cari:P1:gecikmis | 15000 | 5000 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k44-01-c5c-ks43-2-iade-iptal-baska-acik-borc | k1:kart:KP1:kalan | 20000 | 30000 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k44-01-c5c-ks43-2-iade-iptal-baska-acik-borc | k1:kart:KP1:taksit3:odenen | 10000 | 0 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k45-01-c5c-ks44-1-iade-iptal-kart-disi-pay-avans-karta-doner | k1:kart:KQ1:odenen | 80000 | 70000 | BULGU KULLANICI · SINIF DIŞI |
