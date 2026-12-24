YÜKSEK / ORTA bulgu VAR (1 YÜKSEK, 1 ORTA, 1 DÜŞÜK; ikisi P1'de)

# Dar kontrol — `gunluk` sunucu / para yarısı (348032878 ↔ t255-taban)
Betikler ve ham çıktı: /root/destek-ortam/dk-gunluk-para/{betik/*.mjs, *-yeni.txt, *-eski.txt}; koşucu kos.sh (yeni | eski ağaç).

## B1 — YÜKSEK (P1; GERİLEME): Düzenle ile iki kez fiyatı değişen alış iptal edilince kart ARA fiyata geçer
Halı kartı 100 TL, stok 20. 28 Aralık: alış 100 TL'den (kartın fiyatıyla aynı) → Düzenle, yanlışlıkla 1.000 → Düzenle, geri 100 (kart 100) → fatura iptal.

| | eski kod | yeni kod | doğrusu |
|---|---|---|---|
| kart / stok değeri | 100 / 2.000 | **1.000 / 20.000** | 100 / 2.000 |
| 100 → 1.000 → 900, iptal | 900 | **1.000** | 100 |
| ürün belgeye sonradan 1.000 ile eklendi → 900, iptal | 900 | **1.000** | 100 |
| yıl sonu açılışı (kart 100, 20 Adet fiyatsız Giriş; ilk satırdaki adımlar, 5 Ocak'ta iptal) | 2.000 | **20.000** | 2.000 |

- Neden: server/lib/stock-price.mjs:39-49 — belgenin ilk yazılışı fiyat satırı düşürmemişse (fiyat karttakiyle aynı ya da ürün sonradan eklendi) yalnız SON kendi satırı belgenin sayılır; önceki Düzenle satırı elle
  fiyat gibi kalır, son satır da ona bağlanır. Aynı kökten: kart doğru dönse de ARA GÜNLERİN fiyatı yanlış kalabiliyor (p1 tohum 1002, dizi 43 ve 150).
- Bilinenler (1)–(5) bunu kapsamıyor (elle fiyat, araya alış, iki kalem yok). Kanıt: p1b.mjs a / b / h, p1d.mjs; rastgele dizide de çıktı (tohum 2003, dizi 184: 252,32 yerine 464,70 olmalı).
- En küçük düzeltme: belgenin kendi satırları fiyattan tahmin edilmesin; Düzenle'nin yazım anları `invoice.edited` izinden (invoices.mjs:1409) okunup o andaki satırlar da belgenin sayılsın. Sınama: yukarıdaki üç dizi.

## B2 — ORTA (P1): yanlış alış dururken düzeltilen DOĞRU alışın yeni fiyatı kaybolur
Kart 90. Doğru alış 100 → yanlış alış 1.000 → doğru alış 110'a düzeltilir (kart 1.000 olduğundan yazılmaz) → yanlış iptal: kart **100**, stok değeri 2.100; yanlış hiç yazılmasaydı 110. Eski kod 1.000 (gerileme değil, eksik).
- P1'in "Düzenle ile fiyatı değişen … fark etmez" sözüne aykırı. Rastgele 560 dizinin 21'i farklıydı; 12'si yalnız bu sınıf.
- Neden: yeniden yürütme öbür alışların Düzenle'sini olay saymıyor (stock-price.mjs:51-54 yalnız `since` sonrası yazılan alışlar). Düzeltme: B1'deki Düzenle anları öbür alışlar için de olay olsun; olmazsa BİLİNEN SINIR diye yazılsın.

## B3 — DÜŞÜK (P8): portal taslağında EDM'ye sorulurken çekin kendi kartından yapılan düzeltme silinir
Düzenle EDM'yi beklerken çekin vadesi 31.03'e alınır (200); Düzenle de 200 döner, vade 17.02'ye döner. Eski kodda da aynı. invoices.mjs POST /:id/edit: sürüm yalnız `confirmDraft`'tan ÖNCE denetleniyor.
Düzeltme: `assertInvoiceVersion(body, params.id)` `confirmDraft`'tan sonra bir kez daha (taslağı kesme yolunda zaten var).

## Hükümler
- P1 **TUTMUYOR** (B1, B2). Kalanı tuttu: 560 dizi (tohum 71 / 1002 / 2003; faturalı ve faturasız alış, Düzenle, çıkarma, elle fiyat, tek / toplu silme, geri yükleme), 539'u ikiziyle aynı; 21 farkın 12'si B2, 3'ü B1 kökü (dizi 43, 150, 184), 4'ü Bilinen (2), 2'si B2 + Bilinen (2)
  (sınıfı betik etiketledi, tek tek açılmadı). Toplu Kaydet'ten art arda üç alış doğru döndü (120 / 110 / 100).
- P2 tuttu: mizan ve miktarlar eski kodla birebir; satış maliyetleri ve kilit izi aynı; geri yüklenen fatura İptal Edildi, fiyat yazmadı.
- P3 tuttu: 23 deneme (12 / 123, no'suz, bankasız, 113 karakterlik banka, 300 sınırı, notta aynı kalıp, ciro, karşılıksız, tahsile verme, verilen çek, kilitli dönem); 12 tablonun yazı dışı alanları aynı, kilit izi aynı.
- P4 tuttu: 15 iade faturası + 4 stok iadesi + kilitten sonra yazılan 2 iade ikiziyle aynı, sonraki iptal / sil / geri yükleme dahil; eski kodda aynı betik kırmızı (iade faturasında 8 fark).
- P5 tuttu: 58 gün × 2 tohum rastgele banka işlemi, 232 karşılaştırmada özet = Banka Bakiye Raporu (eski kod 116'da 77 fark); 81 POS geçişi, 22 ters kaydı.
- P6 tuttu: 900 → 960 → 840 → 900, yuvarlanan tutar, çek + peşin, iki kart, silinmiş tahsilat, iptal edilmiş iade, cari değişimi, kilit; kart = kalan = taksit toplamı = bakiye. (Soru S1.)
- P7 tuttu: 350,54 ret, 350,55 / 350,56 kabul; iki yönde ve Alacak Yaz mahsubunda; cümle tutarı ve yolu söylüyor.
- P8 tuttu (B3 dışında): gerçekten aynı anda 6 fatura + 4 taslak + e-Belge taslağı: hep tek kazanan; stok sorusunun ikinci isteği geçti.
- P9 tuttu: tutarlar mahsup ekranıyla uyumlu, öneriyle yapılan mahsup 200; liste ve toplu yanıtta alan yok. Yetki kolu yalnız koddan okundu.
- 2.5.4 ile devredilmiş dosya (eski kodla kurulup devredildi, yeni kodla açıldı): fiyat, taksit, arşivdeki faturaya iade, taşınan çek, ipucu doğru; Mutabakat açılışta ve sonda temiz (dv.mjs).
- KARAR ÇELİŞKİSİ: yok. S246 = B / S249 = A yalnız dokunulmamış kartta sürüyor; S-D4B1-1 = A (faturasız girişli ürünün 31.12 değeri 31.12'deki kart fiyatıyla) B1 yüzünden yanlış fiyat alıyor. Arama anahtar sözcükle yapıldı, belgeler baştan sona okunmadı.

## KULLANICIYA SORULMALI
S1 (P6). 900 TL'lik fatura 3 taksit; ikinci taksiti elle 25 Ocak yaptınız. Tutarı yanlışlıkla 250 yazıp sonra yeniden 900 yaptınız. Bugün kart TEK taksit olur: 12 Aralık 900 TL (müşteri 12 Aralık'ta 900 TL gecikmiş görünür).
Önceki sürüm 3 × 300 kuruyordu (25 Ocak kaybolarak).
A (ÖNERİM): silinen taksitler eski vadesi ve notuyla geri gelsin: 300, 300 (25 Ocak), 300. B: böyle kalsın (BİLİNEN SINIR); taksitleri kullanıcı Yeniden Dağıt ile kurar.

## SONRAKİ SÜRÜME
- Tahsilatsız Kartı Kapat görmüş, elle vadeli kartta tutar değişince yeni eşit plan kurulur (25 Ocak kaybolur; eski davranış).
- TESTLERİN DİŞİ: (1) test/gunluk-255.test.mjs'in rastgele dizisi Düzenle içermiyor ve "iki kez düzeltilmiş" örneği karttan farklı fiyatla başlıyor → B1'i geçiriyor (düzeltmeyle birlikte eklenmeli); (2) [G4-11..13] açılış
  tutarları ayırt etmiyor: ürünler fiyatlı açılışla kurulduğu için açılış değeri kart fiyatını hiç okumaz, eski kodda da 2.000 çıkıyor (p1d). Fiyatsız Giriş'li ürün gerekir (orada eski 20.000, yeni 2.000).
## DOĞRULANMADI
- Yok.
## DENENMEYEN
- Yarıda kesilen kayıt (süreç ölümü), iki şirket, yedek geri yükleme, Windows, dövizli alış, stock.manage yetkisi olmayan kullanıcının girişini yöneticinin silmesi, mutasyon koşusu. Geri yüklenen Stok › Giriş fiyatı rastgele diziye girmedi.
