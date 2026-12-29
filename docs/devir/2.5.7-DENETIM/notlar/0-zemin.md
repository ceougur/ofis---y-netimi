# ZEMİN — test düzeni (2.5.7)
Taban: f2f4f013d + 5bb3b4897 (yerelde 741774e56). Son commit: c9fedf212 (4 commit: 7676450a7 sayfa saati, 82dcc2e2a sahte EDM, 73c3e8908 E2 ikiz aracı, c9fedf212 B26 + E1 + üreteçler). Yama: 0-zemin.patch. Göç yok, paket yok; server/** ve client/** değişmedi.

## Yapılanlar ve kabul
| Kart | Yapılan | Kabul | Komut |
|---|---|---|---|
| B26, E1 | Mutabakat motoru: para üst sınırı, küçülen kart, stok iadesi; ölçülemeyen küçülme "ölçülemedi" diye sayılır | 4 tohum × 1.000 işlem, fark 0 | `npm run test:mutabakat` |
| E2 (araç) | `test/ikiz/kos.mjs` + `test/fixtures/ikiz-257.mjs`: aynı dizi iki dosyada, birinde işlem yapılıp geri alınır; bakiye, `totals.overdueDebt`, kartın dört sayısı, Kasa, stok, Ana Defter karşılaştırılır; `npm test`te kısa hâli | tohum 2, 1.001 dizi: 1.001 aynı. `--kapsam hepsi` tohum 1, 1.105 dizi: 1.019 aynı, 62 farklı (A41 sınıfı: fatura iptal 18, sil 19, peşin + taksitli iptal 25), 1 karar istisnası, 23 programın reddi | `npm run test:ikiz -- --tohum 2 --adet 1001` |
| Üreteçler | Peşin parçalı taksitli satış, nakit iade, stok kartından alıştan iade mutabakat motoruna eklendi | aynı koşu | aynı |
| Sayfa saati | `installPageClock` / `moveClock` ortak yardımcıda gerçek saatle | gece 01.07 zorlanınca eski yardımcıda 3 / 4 kırmızı, yenide yeşil | sayfa saati sınaması |
| Sahte EDM | Boştaki bağlantı koparılmaz | 7 sn donma: eski düzenekte kırmızı, yenide yeşil | giriş testleri |

## Beklentisi değişen test
`mutabakat-model-255` "yarısı kadar" satırı: E1'in listede yazılı kuralı (2.5.6 listesi :470).

## G16, G18 önerisi (`.github/workflows` bana kapalı)
- G16: checkout v6, setup-node v6, upload-artifact v6, download-artifact v7, setup-go v6.
- G18: sürüm şimdilik aynı kalsın, sonraki sürümde 1.64.
- Öneri: `uzun-dogrulama.yml`ye `npm run test:ikiz -- --tohum 1 --adet 1000`.

## Baş mimarın bilmesi gereken
- B26'ya E1 metninde olmayan bir ek var: iadede para başka karta geçince motor onu `returnMovedMoney` olarak tanır ve sayar.
- `gider-hakem-255` üreteci bu pakette genişletilmedi: `test/bagimsiz/cari/model.py` gerekir, dokunulmaz.
- Yeni bulgu, düzeltilmedi (A35 / G9 ile, 2.5.8): 600'lük kart, 100 bağsız tahsilat (ya da Alacak Yaz), kart silinip geri yüklenince 409 `cover-exceeds` (`plans.mjs` assertRestorable). İkiz aracında `kart-sil-geri` yolu bu yüzden kapalı.

## DENENMEYEN / BİLİNEN SINIRLAR
- Tarayıcı yok: sayfa saatini kullanan ekran senaryoları koşulmadı.
- Yaklaşık 22 ekran testi sayfa saatini hâlâ doğrudan kurar; ortak yardımcıya taşınmadı.
- ZEMİN'e ayrı bağımsız göz bakmadı.
- Tam `npm test` ZEMİN için ayrıca koşulmadı; K1 ile birlikte koşuldu (K1 notu).
