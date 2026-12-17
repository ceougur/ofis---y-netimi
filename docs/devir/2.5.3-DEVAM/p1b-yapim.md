# P1b — yapım aşaması listesinden P1b'ye ayrılan kayıtlar (ana oturum, 17.12.2026)

Kaynak: t253-p1b-taban'daki test/bagimsiz/cari/YAPIM-ASAMASI.json (100 kayıt). P1b'nin işi aşağıdaki 91 kaydı programda kâhinle aynı yapmak; iş bitince bu kayıtlar listeden çıkar (kâhin koşusu 'kapanan' der). P1'in 7 kaydı girdi §3'e (P1 raporu §11) göre değerlendirilir: KS41–44 yanıtlarıyla kapanıyorsa kapanır, kapanmıyorsa nedeni raporda. G1'in 2 kaydına DOKUNULMAZ (G1 paketi).

## 2.5.3 P1b — KS41–44 iade–taksit kartı (kullanıcı yanıtları 12.12; kâhin bakımları 42–45) — 91 kayıt

| senaryo | anahtar | program | kâhin | sınıf |
|---|---|---|---|---|
| d82-c5c-fazla-odeme-taksitli-fatura-iadesi | k1:fatura:SIR:acik | 30000 | 0 | İNCELE AJAN · 2.5.0 kararıyla değişen |
| d82-c5c-fazla-odeme-taksitli-fatura-iadesi | k1:fatura:SIR:gosterilen | 30000 | 0 | İNCELE AJAN · 2.5.0 kararıyla değişen |
| d82-c5c-fazla-odeme-taksitli-fatura-iadesi | k1:fatura:SIR:liste:gosterilen | 30000 | 0 | İNCELE AJAN · 2.5.0 kararıyla değişen |
| d82-c5c-fazla-odeme-taksitli-fatura-iadesi | k1:kart:fatura:TFP:toplam | 60000 | 90000 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k40-02-c5c-c7b-kilitsiz-iade-15-01 | k1:kart:fatura:FAB2:toplam | 0 | 30000 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k40-02-c5c-c7b-kilitsiz-iade-15-01 | k1:kart:fatura:FAB3:toplam | 0 | 30000 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k40-03-c5c-c7b-kilitsiz-iade-15-02 | k1:kart:fatura:FAB2:toplam | 0 | 30000 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k40-03-c5c-c7b-kilitsiz-iade-15-02 | k1:kart:fatura:FAB3:toplam | 0 | 30000 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k40-04-c5c-c7b-kilitsiz-iade-15-03 | k1:kart:fatura:FAB2:toplam | 0 | 30000 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k40-04-c5c-c7b-kilitsiz-iade-15-03 | k1:kart:fatura:FAB3:toplam | 0 | 30000 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k40-05-c5c-kilitten-sonra-iade-15-01 | k1:fatura:ILB3:acik | 10000 | 0 | İNCELE AJAN · 2.5.0 kararıyla değişen |
| k40-05-c5c-kilitten-sonra-iade-15-01 | k1:fatura:ILB3:gosterilen | 10000 | 0 | İNCELE AJAN · 2.5.0 kararıyla değişen |
| k40-05-c5c-kilitten-sonra-iade-15-01 | k1:fatura:ILB3:liste:gosterilen | 10000 | 0 | İNCELE AJAN · 2.5.0 kararıyla değişen |
| k40-06-c5c-kilitten-sonra-iade-15-02 | k1:fatura:ILB3:acik | 10000 | 0 | İNCELE AJAN · 2.5.0 kararıyla değişen |
| k40-06-c5c-kilitten-sonra-iade-15-02 | k1:fatura:ILB3:gosterilen | 10000 | 0 | İNCELE AJAN · 2.5.0 kararıyla değişen |
| k40-06-c5c-kilitten-sonra-iade-15-02 | k1:fatura:ILB3:liste:gosterilen | 10000 | 0 | İNCELE AJAN · 2.5.0 kararıyla değişen |
| k40-07-c5c-kilitten-sonra-iade-15-03 | k1:fatura:ILB3:acik | 10000 | 0 | İNCELE AJAN · 2.5.0 kararıyla değişen |
| k40-07-c5c-kilitten-sonra-iade-15-03 | k1:fatura:ILB3:gosterilen | 10000 | 0 | İNCELE AJAN · 2.5.0 kararıyla değişen |
| k40-07-c5c-kilitten-sonra-iade-15-03 | k1:fatura:ILB3:liste:gosterilen | 10000 | 0 | İNCELE AJAN · 2.5.0 kararıyla değişen |
| k40-08-c5c-kilitten-sonra-iade-15-04 | k1:fatura:ILB3:acik | 10000 | 0 | İNCELE AJAN · 2.5.0 kararıyla değişen |
| k40-08-c5c-kilitten-sonra-iade-15-04 | k1:fatura:ILB3:gosterilen | 10000 | 0 | İNCELE AJAN · 2.5.0 kararıyla değişen |
| k40-08-c5c-kilitten-sonra-iade-15-04 | k1:fatura:ILB3:liste:gosterilen | 10000 | 0 | İNCELE AJAN · 2.5.0 kararıyla değişen |
| k40-16-c5c-kilit-c-fatura-ile-iade-arasi-15-03 | k1:kart:KM:taksit3:odenen | "okunamadı" | 0 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k40-16-c5c-kilit-c-fatura-ile-iade-arasi-15-03 | k1:kart:KM:toplam | 60000 | 90000 | BULGU PLAN · SINIF DIŞI |
| k40-17-c5c-kilit-c-fatura-ile-iade-arasi-15-04 | k1:kart:KM:taksit3:odenen | "okunamadı" | 0 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k40-17-c5c-kilit-c-fatura-ile-iade-arasi-15-04 | k1:kart:KM:toplam | 60000 | 90000 | BULGU PLAN · SINIF DIŞI |
| k42-01-c5c-ks41-1-kilitli-iade-artani-avans-kilit-kalkar | k1:fatura:ILB3:acik | 10000 | 0 | İNCELE AJAN · 2.5.0 kararıyla değişen |
| k42-01-c5c-ks41-1-kilitli-iade-artani-avans-kilit-kalkar | k1:fatura:ILB3:gosterilen | 10000 | 0 | İNCELE AJAN · 2.5.0 kararıyla değişen |
| k42-01-c5c-ks41-1-kilitli-iade-artani-avans-kilit-kalkar | k1:fatura:ILB3:liste:gosterilen | 10000 | 0 | İNCELE AJAN · 2.5.0 kararıyla değişen |
| k42-01-c5c-ks41-1-kilitli-iade-artani-avans-kilit-kalkar | k2:kart:fatura:FLB3:toplam | 0 | 30000 | BULGU BAŞ MİMAR · 2.5.0 kararıyla değişen |
| k42-01-c5c-ks41-1-kilitli-iade-artani-avans-kilit-kalkar | k2:kart:fatura:FLB4:toplam | 0 | 30000 | BULGU BAŞ MİMAR · 2.5.0 kararıyla değişen |
| k42-01-c5c-ks41-1-kilitli-iade-artani-avans-kilit-kalkar | k3:fatura:ILB3:acik | 10000 | 0 | İNCELE AJAN · 2.5.0 kararıyla değişen |
| k42-01-c5c-ks41-1-kilitli-iade-artani-avans-kilit-kalkar | k3:fatura:ILB3:gosterilen | 10000 | 0 | İNCELE AJAN · 2.5.0 kararıyla değişen |
| k42-01-c5c-ks41-1-kilitli-iade-artani-avans-kilit-kalkar | k3:fatura:ILB3:liste:gosterilen | 10000 | 0 | İNCELE AJAN · 2.5.0 kararıyla değişen |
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
| k42-04-c5c-ks41-3-odenmis-taksit-kartta-kalir | k1:kart:fatura:FAB2:toplam | 0 | 30000 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k42-04-c5c-ks41-3-odenmis-taksit-kartta-kalir | k1:kart:fatura:FAB4:toplam | 0 | 15000 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k42-06-c5c-ks41-5-kapali-ve-duzenlenmis-kendi-kart | adim:t-K1:durum | "ok" | "ret" | BULGU KULLANICI · SINIF DIŞI |
| k42-06-c5c-ks41-5-kapali-ve-duzenlenmis-kendi-kart | adim:t-K1b:durum | "ok" | "ret" | BULGU KULLANICI · SINIF DIŞI |
| k42-06-c5c-ks41-5-kapali-ve-duzenlenmis-kendi-kart | k1:cari:K1:bakiye | -40000 | 90000 | BULGU PLAN · SINIF DIŞI |
| k42-06-c5c-ks41-5-kapali-ve-duzenlenmis-kendi-kart | k1:cari:K1:gecikmis | 0 | 30000 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k42-06-c5c-ks41-5-kapali-ve-duzenlenmis-kendi-kart | k1:fatura:FK1:acik | 0 | 90000 | BULGU KULLANICI · SINIF DIŞI |
| k42-06-c5c-ks41-5-kapali-ve-duzenlenmis-kendi-kart | k1:kart:fatura:FK1:kalan | 0 | 90000 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k42-06-c5c-ks41-5-kapali-ve-duzenlenmis-kendi-kart | k1:kasa | 290000 | 160000 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k42-06-c5c-ks41-5-kapali-ve-duzenlenmis-kendi-kart | k1:kasaRapor:giris | 290000 | 160000 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k42-06-c5c-ks41-5-kapali-ve-duzenlenmis-kendi-kart | k1:mizan:100 | 290000 | 160000 | BULGU PLAN · 2.5.0 kararıyla değişen |
| k42-06-c5c-ks41-5-kapali-ve-duzenlenmis-kendi-kart | k1:mizan:120 | -20000 | 110000 | BULGU PLAN · 2.5.0 kararıyla değişen |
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
| k43-03-c5c-ks42-3-yeniden-acilmis-kendi-kart | adim:t-R1a:durum | "ok" | "ret" | BULGU KULLANICI · SINIF DIŞI |
| k43-03-c5c-ks42-3-yeniden-acilmis-kendi-kart | k1:cari:R1:bakiye | 30000 | 60000 | BULGU PLAN · 2.5.0 kararıyla değişen |
| k43-03-c5c-ks42-3-yeniden-acilmis-kendi-kart | k1:fatura:FR1:acik | 30000 | 60000 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k43-03-c5c-ks42-3-yeniden-acilmis-kendi-kart | k1:kart:fatura:FR1:kalan | 30000 | 60000 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k43-03-c5c-ks42-3-yeniden-acilmis-kendi-kart | k1:kasa | 120000 | 90000 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k43-03-c5c-ks42-3-yeniden-acilmis-kendi-kart | k1:kasaRapor:giris | 120000 | 90000 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k43-03-c5c-ks42-3-yeniden-acilmis-kendi-kart | k1:mizan:100 | 120000 | 90000 | BULGU PLAN · 2.5.0 kararıyla değişen |
| k43-03-c5c-ks42-3-yeniden-acilmis-kendi-kart | k1:mizan:120 | 30000 | 60000 | BULGU PLAN · 2.5.0 kararıyla değişen |
| k44-01-c5c-ks43-2-iade-iptal-baska-acik-borc | k1:cari:P1:gecikmis | 15000 | 5000 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k44-01-c5c-ks43-2-iade-iptal-baska-acik-borc | k1:kart:KP1:kalan | 20000 | 30000 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k44-01-c5c-ks43-2-iade-iptal-baska-acik-borc | k1:kart:KP1:taksit3:odenen | 10000 | 0 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k45-01-c5c-ks44-1-iade-iptal-kart-disi-pay-avans-karta-doner | k1:kart:KQ1:odenen | 80000 | 70000 | BULGU KULLANICI · SINIF DIŞI |

## 2.5.3 G1 — ayrı POS iadesi kaleminin Kalan'ı (plan 212 (3)) — 2 kayıt

| senaryo | anahtar | program | kâhin | sınıf |
|---|---|---|---|---|
| d94-c5c-ks38-2-kilit-geri-sonra-ileri | k1:hareket:i2:kalan | "alan yok" | 10000 | BULGU BAŞ MİMAR · SINIF DIŞI |
| k41-07-c5c-ks39-1-kilit-geri-sonra-tahsilat-ile-iade-arasina | k1:hareket:i2:kalan | "alan yok" | 10000 | BULGU BAŞ MİMAR · SINIF DIŞI |

## 2.5.3 P1 — iadenin kestiği taksit kaydı (KS41) — 7 kayıt

| senaryo | anahtar | program | kâhin | sınıf |
|---|---|---|---|---|
| k40-22-c5c-s-dkud4586e-1-iki-iade-ilki-iptal-15-02 | k1:cari:PK3:gecikmis | 100000 | 130000 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k40-23-c5c-s-dkud4586e-1-iki-iade-ilki-iptal-15-03 | k1:cari:PK2:gecikmis | 100000 | 130000 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k41-01-c5c-s-dkud4586e-1-iki-iade-kilit-kaldir-yeniden-02-02 | k1:cari:A3:gecikmis | 100000 | 130000 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k41-01-c5c-s-dkud4586e-1-iki-iade-kilit-kaldir-yeniden-02-02 | k2:cari:A3:gecikmis | 100000 | 130000 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k41-01-c5c-s-dkud4586e-1-iki-iade-kilit-kaldir-yeniden-02-02 | k3:cari:A3:gecikmis | 100000 | 130000 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k41-02-c5c-s-fark251-1-kart-tahsilati-silinir-02-02 | k1:cari:SA:gecikmis | 0 | 30000 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k41-03-c5c-s-fark251-1-kilit-kaldir-tahsilat-sil-yeniden-02-02 | k3:cari:KR:gecikmis | 0 | 30000 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
