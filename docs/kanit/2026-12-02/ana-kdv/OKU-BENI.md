# 2.5.2 ana oturum — KDV-7 + KDV-7 tur 2 birlikte yeniden koşu, hız kabulü, ekran yürüyüşü

Sınama ağacı (bellekte, /dev/shm/sa-kdv): çalışma dalı 54d558e3 + `git merge --no-ff t252-kdv7t2-uc` (ab9689b3; KDV-7 ucu ca796460 + tur 2 ucu 76c9299b)
+ e2e listesi commit'i 451a5681. Her adım `tools/kanit.mjs kos` ile (`kanit-araci/` json + günlük; `*.konsol` tam çıktı; `ADIMLAR.txt`). Betikler `betik/`.
NOT: betiğin adım satırındaki 'çıkış' sayısı `echo "$(date …) … $?"` yüzünden tarih komutunun kodunu gösterir (hep 0) — hüküm her adımda aracın [kanit] satırından okundu.

| Adım | UTC | Europe/Istanbul | Ajanın sayısı |
|---|---|---|---|
| deterministik `test/kdv-ozeti-kayitsiz-atlama-252.test.mjs` | 22 / 22 | 22 / 22 | 22 / 22 |
| ekran `senaryo-kdv-kayitsiz-atlama-252` | 22 / 22 | 22 / 22 | 22 / 22 |
| 40 komşu dosya (KDV-7 raporu §3 taraması `git grep` ile yeniden — `betik/komsu-40.txt`) | 438 / 438 | 438 / 438 | 438 / 438 |
| rastgele dosyanın tamamı `test/kdv-ozeti-rastgele-251.test.mjs` | 3 / 3 | 3 / 3 | 3 / 3 |
| V1–V6 yeniden üretim (`kdv7-uretim/yeniden-uretim.mjs`) ↔ `bsecenek-UTC.txt` | aynı (47 V satırı) | aynı | aynı |
| KDV'ye dokunan dokuz ekran senaryosu (hepsi ci.yml'de) | hepsi yeşil (banka-210 429 / 429, mobil-247 77 / 77, ui251-gorunum 72 / 72, kdv-mahsup-sonrasi-251 57 / 57, c7b-kabul-250 39 / 39, defter-243 33 / 33, kdv-donemi-250 23 / 23, kdv-devreden-251 14 / 14, kdv-zincir-251 12 / 12) | — | aynı |
| ci-kapi-listesi (yeni e2e ci.yml + release.yml + package.json; iki iş akışı yaml ayrıştırıldı — ders 49) | 4 / 4 | 4 / 4 | — |

`kdv-uretim-*.fark` dosyalarındaki satırlar yalnız Node'un SQLite deney uyarısıdır; uyarı süzülünce çıktı `bsecenek-UTC.txt` ile satır satır aynı.

TABAN KIRMIZISI (ayrı kopyalar `git archive` ile, docs/kanit hariç; kopyaya yalnız yeni test dosyaları — ders 23, 51; nedenler konsolda okundu — ders 38):

| Kopya | deterministik | rastgele KDV-7 sınıfı (60 tohum) | ekran |
|---|---|---|---|
| tur 2 tabanı t252-kdv7t2-taban = KDV-7 ucu + tur 2'nin üç test dosyası | 14 / 22 iki TZ (8 kırmızı: V3 / V6 / A2 / Y1 / S1 satırları ve notları) | 37 sapma iki TZ | 19 / 22 (V3 ay satırları, V3 notu, V3 Temmuz tek ay) |
| KDV-7 tabanı t252-kdv7-taban = 9f560d9f + KDV-7'nin üç test dosyası | 3 / 11 iki TZ (8 kırmızı: Temmuz 0 / 500 / 0, azalış Temmuz'da, notlar yok, satır adı) | 60 sapma iki TZ | 5 / 16 (11 kırmızı — ay satırları, notlar, Bu Yıl 3.300, ders 57 stil denetimleri) |

HIZ KABUL ÖLÇÜMÜ (`betik/olc-kdv.sh` + `betik/olc-kdv-252.mjs`; temiz-100k'nın her koşuda taze kopyası — 34.026 fatura, 61.162 kalem, 102.295 cari satırı; `flock -x`; yük ölçüm boyunca 1,04–1,71 — GEÇERLİ; iki tur; ılık ortanca ms, 5 tekrar):

| Yol | taban (9f560d9f) | KDV-7 ucu | birleşik (KDV-7 + tur 2) |
|---|---|---|---|
| KDV Özeti yıllık | 2115 / 2430 | 2308 / 2065 | 2255 / 1980 |
| KDV Özeti Bu Yıl | 2164 / 1985 | 2029 / 2188 | 2217 / 2070 |
| KDV Özeti Tüm Zamanlar | 2064 / 2324 | 2174 / 2185 | 2136 / 2215 |
| KDV Özeti tek ay (Eylül) | 2120 / 2060 | 2343 / 2048 | 2009 / 2038 |
| KDV Mahsup ön izlemesi (Eylül) | 4153 / 3992 | 4249 / 4033 | 3905 / 3718 |
| KDV Özeti tek ay (Ağustos) | 2169 / 1996 | 1958 / 2016 | 2111 / 2025 |

Sonuç: kötüleşme YOK (farklar iki turun kendi saçılması içinde). 'Olay döngüsü en çok' üç kodda da isteğin süresi kadar (~2 sn; ön izleme ~4 sn) — tabanda da aynı, bu paketin getirdiği değil.

EKRAN YÜRÜYÜŞÜ (`ekran/`, UTC; senaryo 22 / 22 ekran görüntüleriyle): V3 Temmuz–Eylül (Temmuz satırı yok, Ağustos 200 = fiş, azalış 500 ve Ödenecek 500 Eylül'de; not kartları 'KDV Mahsup Fişi' + 'İndirilecek KDV Azalışı Düşülen Ay'), Tüm Zamanlar 31.08 (Ödenecek 3.300; yeni not kartı 'İndirilecek KDV Azalışı Düşülecek Ay' komşu 'Mahsuptan Sonra Değişen Ay' kartıyla aynı yazı / punto / tam genişlik — ders 57) — görüntülere BAKILDI.
