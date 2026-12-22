# CARİ KÂHİNİ BAKIMI 47 (kb1g, 2.5.3) — RAPOR

ANA YANIT HAZIR: 68b102ed6 (04:23 UTC) — öz test iki saat diliminde GEÇTİ (21.773 / 21.773; UTC ve Europe/Istanbul), yeni mutantlar 11 / 11, eski kâhin kırmızısı 13 / 13.
SÜREN KOŞU: yok.

## 1. Sonuç
- KS41-3 = A ('ödenmiş taksit kartta kalır') modelden kalktı. Taksitli satışa yazılan iade kendi kartını iade tutarı kadar küçültür; kart SEÇİLMEDEN alınmış para bu hesapta taksiti kapatmış sayılmaz, serbest kalır (öbür açık borca, yoksa
  avansa). KARTTAN alınmış para kartta kalır.
- Aynı kural kilit varken yazılıp kilidi sonradan kalkmış iadede de geçerli: önce kayıt, sonra kaydın dışındaki artan.
- 12 senaryoda 16 elle anahtar değişti; HEPSİ kendi kartın Toplam'ı. Elle tablolarda bakiye, gecikmiş, Kalan ve açıklar değişmedi.
- Yeni senaryo k47-01: ödeme iadeden SONRA kalkarsa (silme / karşılıksız çek) iade edilmiş mal yeniden borç olmuyor. Eski kural burada Kalan 300 ve gecikmiş 700 veriyordu; doğrusu 0 ve 1.000.
- İki nokta kullanıcıya gitmeli (§7). KS47-2, girdinin "iade anında gecikmiş AYNI" cümlesinden seyrek bir dizilimde SAPMADIR; kod şıkkın "bağsız sayılır" sözünü izler.

## 2. Madde yorumları (KARARLAR §59)
- **1.1 (a)** Y47-1 — tek okuma. İade önce taksitlerin kuyrukta açık kısmını keser; aşan tutar, kart seçilmeden alınmış paranın kapattığı kısımları vadesi en önce gelenden karttan çıkarır.
- **1.1 (b)** Y47-2 — k42-04 AB5 Toplam 300, parası geri verilen iade, kilitliyken 900 ve başlangıç taksiti AYNEN. "Gecikmiş iade anında AYNI" elle tabloların hepsinde doğru; genel olarak değil (KS47-2).
- **1.1 (c)** Y47-3 — seçilen şıkkın cümlesiyle ÇELİŞKİ YOK, kodlandı. Sınır iki anın (iadenin yazıldığı, kilidin kalktığı) küçüğü: araya giren kart tahsilatı kartta kalsın. Kilit yeniden konunca aynı taksitlere geri büyür (k42-01 k3 900).
- **1.1 (d)** Y47-4 — bugünkü değerinde kalan alt hâller: (i) faturaya bağlanmış ama karttan alınmamış tahsilat / çek; (ii) para dışı kapatıcılar (faturasız stok iadesi, Değersiz, başka iadenin avansı, Düzenle fazlası) ve alacak kayıtları;
  (iii) başka kartın / bağın fazlası; (iv) Düzenle ile azaltma; (v) faturayı içine alan Mevcut Borç kartı.
- **§2** k47-01 yazıldı; dilde karşılıksız çek adımı var, üçüncü cari (XC) eklendi.
- **§3** muhasebe kâhini, üretici, devirli dosya dokunulmadı. **§4** dil değişmedi.

## 3. Değişen anahtarların TAM listesi (kuruş)
| Senaryo | Anahtar | Eski | Yeni |
|---|---|---|---|
| d82 | `k1:kart:fatura:TFP:toplam` | 90000 | 60000 |
| k40-02, k40-03, k40-04 | `k1:kart:fatura:FAB2:toplam`, `k1:kart:fatura:FAB3:toplam` | 30000 | 0 |
| k40-09, -10, -11, -12, -13, -14 | `k1:kart:fatura:FUB2:toplam` | 30000 | 0 |
| k42-01 | `k2:kart:fatura:FLB3:toplam` | 30000 | 0 |
| k42-04 | `k1:kart:fatura:FAB2:toplam` | 30000 | 0 |
| k42-04 | `k1:kart:fatura:FAB4:toplam` | 15000 | 0 |

Toplam 16 anahtar, 12 senaryo. k41-08'in sayıları AYNEN, yalnız açıklaması değişti (476'yı artık ayırmıyor). §59'un ön yorumunda "17" yazıyordu; toplama hatasıydı, aynı bölümde düzeltildi (liste değişmedi).

**SÜRÜCÜ İÇİN:** yeni adım / alan YOK. `kart:fatura:<F>:toplam`'ın anlamı aynı (faturanın kendi kartının o anki tutarı); yalnız yukarıdaki sınıfta beklenen değer değişti.

## 4. Yeni senaryo ve DERS 59
`test/bagimsiz/cari/senaryolar/k47-01-c5c-ks41-3-geri-alindi-odeme-sonradan-kalkar.json` (bugün 20.01.2027; altı cari). ELLE, kâhin koşulmadan yazıldı; XL ve XK'nin D 200'ü ilk mutant koşusundan SONRA, 475 / 483'ün ayırıcısı kalmadığı
görülünce eklendi (sayılar yine elle).

| Cari | Hâl | Önce | Ödeme kalkınca / kilit kalkınca |
|---|---|---|---|
| XA | kilitsiz, tahsilat silinir | Toplam 0, Kalan 0, bakiye 700, gecikmiş 700 | 0, 0, 1.000, 1.000 |
| XC | kilitsiz, çek karşılıksız | aynı | aynı |
| XB | kilit varken yazılmış → kalkar → tahsilat silinir | k3 Toplam 900; k4 0, 0, 700, 700 | k5 0, 0, 1.000, 1.000 |
| XL | kilitsiz, kendi kartına 300, D 200 | Toplam 300, Kalan 0, bakiye −100, iade açık 0 | — |
| XK | XL'nin kilidi kalkmış hâli | k3 Toplam 900 | k4 Toplam 300, bakiye −100, iade açık 0 |
| XP | 1 adet iade, kayıt t1 | k4 Toplam 600, Kalan 300, gecikmiş 0 | k5 Kalan 600, bakiye 600, gecikmiş 0 |

| Hangi yanlış kod geçerdi? | Nerede kırmızı |
|---|---|
| Ödenmiş taksiti kilitsiz iadede kartta tutan (499) | XA / XC k1 Toplam 300; k2 Kalan 300, D 700, gecikmiş 700 |
| Aynısını yalnız kilidi kalkmış iadede sürdüren (500) | XB k4 Toplam 300; k5 Kalan 300, gecikmiş 700 |
| Karttan alınmış parayı da çıkaran (487 kilitsiz, 501 kilit kalkınca) | XL k1 Toplam 0; XK k4 Toplam 0 |
| Aşan kısmı iade belgesinde açık gösteren (475, 483) | IXL k1 100; IXK k4 100 |
| Küçülmeyi kayıt yerine kilitsiz plandan / kalkış anından kuran (476, 469) | XP k5 gecikmiş 300 |
| 'Bugün'ü bir gün ileri okuyan (gece yarısı UTC ↔ İstanbul) | XP k5 gecikmiş 300 (t2 vadesi 20.01 = bugün) |
| AYIRMAZ | bakiye her okumada aynı; açığı aşmayan iadede hangi taksitin kaldığı (KS47-1) ve paranın dağıldığı gün (KS47-2) burada kurulmaz |

## 5. Mutantlar (iki TZ, her biri ayrı, DEĞERLE; iletileri okundu)
Koşu kb1g-yeni-mutant-{utc,ist}: 11 / 11 yakalandı, iki saat diliminde çıktı aynı.

| Mutant | Anlamı | Yakalayan |
|---|---|---|
| 499 (yeni, a) | geri alınan kural, kilitsiz iadede | 6 senaryo: d82, k40-02 … 04, k42-04, k47-01 — Toplam 300 ↔ 0 |
| 500 (yeni, b) | geri alınan kural, yalnız kilidi kalkmış iadede | 8 senaryo: k40-09 … 14, k42-01, k47-01 |
| 501 (yeni) | kilit kalkınca artan karttan alınmış parayı da çıkarır | k47-01 XK k4 |
| 487 (KALDI, c) | karttan alınmış para da çıkar; formül kuralın kendisi olmadığı için numara kaldı, yalnız açıklaması düzeltildi | k42-04 AB5, k47-01 XL |
| 443 | kilitliyken küçülten | 29 senaryo |
| 466 | fazlayı kaybeden | k42-04, k47-01 |
| 469, 476 | plan kalkış anından / kilitsiz plandan | 469: k41-01, k43-04, k47-01; 476: YALNIZ k47-01 (k41-08 artık ayırmaz) |
| 475, 483 | fazla iade belgesinde açık | YALNIZ k47-01 (eski ayırıcılarında fazla kalmadı) |
| 482 | kilitli iadenin artanı belgede açık | 7 senaryo |

## 6. Eski kâhin kırmızısı (taban bakım 46 = f73cd0280, ayrı kopya; iki TZ; her senaryo ayrı süreç)
kb1g-eski-kirmizi-{utc,ist}: 13 / 13 senaryo eski kâhinde DEĞER farkıyla kırmızı (12 değişen + k47-01), beklenen nedenle: Toplam 300 / 150 / 900 ↔ yeni; k47-01'de 18 anahtar (Toplam, Kalan, F ve D açığı, gecikmiş). SUS'tan doğan kırmızı yok.

## 6b. Öz test ve G3
- Öz test (commit 68b102ed6, iki TZ): 21.773 / 21.773 geçti. Y40-3 değişmezindeki "kilitsiz ↔ kilidi kalkmış farklı olabilir" istisnası KALDIRILDI: iki hâl artık bütün anahtarlarda eşit olmak zorunda (rastgele k40 kümesinde 155 kendi kart Toplam'ı
  istisnasız karşılaştırıldı; sayının > 0 olduğu da denetleniyor).
- G3 (taban f73cd0280 ↔ yeni; 242 senaryo × 5 kip = 1.210 koşu): fark 31 senaryoda ve YALNIZ 2.5.0 kipinde. k47-01 dışındaki her fark kendi kartın Toplam'ı (12 elle senaryo 17 fark + 18 rastgele dizi 92 fark); BEKLENMEYEN 0. k47-01'de Toplam, Kalan,
  F / D açığı, gecikmiş, takvim. ÇÖKÜŞ 0, SUS'a DÖNEN 0. Araç fark gördüğü satırı 'not ok' yazdığı için kanıt aracının özeti kırmızı görünür — döküm aracıdır, sonuç sınıf satırından okunur.
- Elle senaryolardaki 17 farkın 16'sı elle anahtar; 17.'si k42-01 `k2:kart:fatura:FLB4:toplam` (elle tabloda yok, 30000 → 0, aynı sınıf).
- KS47-2 dizilimi rastgele kümede hiç oluşmadı (gecikmiş farkı 0) → seyrek.

## 7. KULLANICIYA SORULMALI
1. **KS47-1 — iade taksitlerin AÇIK kısmını aşmıyorsa hangi taksit karttan çıkar?** 900'lük satış (3 × 300; 01.02, 01.03, 01.04), kart seçilmeden alınmış 300 1. taksiti kapatmış, 1 adet (300) iade. Bugün 2. taksit çıkar (ilk açık taksit); kart Toplam 600,
   Kalan 300, bakiye 300. Ödeme sonradan silinirse 1. ve 3. taksit açık kalır: Kalan 600, bakiye 600, 15.02'de gecikmiş 300. Kural (a)'nın cümlesi tek başına okunsa 1. taksit çıkardı: 15.02'de gecikmiş 0; öbür sayılar aynı.
   A) Bugünkü sıra kalsın (ÖNERİ — girdi (b) "hangi taksitten başlayarak küçülttüğü değişmez" der). B) 1. taksitten başlasın. C) Uç durum böyle kalsın (BİLİNEN SINIR — sayılar A ile aynı). Kodda: A.
2. **KS47-2 — karttan çıkan taksitteki para hangi günün parası sayılsın?** Kurgu (bugün 20.01.2027): satış 900 (ilk taksit 01.02), D1 borç 300 (05.12, vadesi 10.03), 10.12 kart seçilmeden 300, D2 borç 300 (05.01, vadesi 05.01), 10.01 tam iade.
   A) Paranın KENDİ günü 10.12 (kodlanan — şık "bağsız sayılır" der): D1'i kapatır; D2 açık, gecikmiş 300. B) İADENİN günü 10.01 (geri alınan kuralda böyleydi): vadesi önce gelen D2'yi kapatır; D1 açık, gecikmiş 0. Bakiye 300 ve kart
   (Toplam 0) iki okumada aynı. C) Uç durum böyle kalsın (BİLİNEN SINIR — A'nın sayılarıyla). ÖNERİ: A — kart seçilmeden alınan her para bugün kendi günüyle dağılır.

'Yaygın programlarda nasıl' satırı: belgesi okunmadı.

## 8. BAŞ MİMAR KARARI GEREKİYOR
- KS47-2 girdinin (b) maddesindeki "gecikmiş … iade anında AYNI" cümlesini bu seyrek dizilimde tutmaz. Okuma kuralı gereği şıkkın sözü öne alındı, SUS KONMADI. Kullanıcı B derse model ve belki k47-01 değişir; öbür elle tablolar iki okumada aynı.
- Yan sonuç: serbest parayla ödenmiş taksitli satışın tam iadesinden sonra o faturanın KENDİ kartına yazılacak Taksit Tahsilatı artık 'Kalanı Aşan Tutar' (iadeden sonra 300 tahsilat: eski kâhin KABUL, yeni RET — tek sefer sondayla görüldü). S118 B + S165 A'nın sınırı aynen, tutar küçüldü.
  Elle senaryosu yok.

## 9. SONRAKİ SÜRÜME
- k42-04'ün dosya adı ('odenmis-taksit-kartta-kalir') artık tarihçe; ad değiştirilmedi (istem gereği).
- Üretici, iadeden sonra ödeme silme dizilimini özel olarak üretmiyor.

## 10. DOĞRULANMADI
- KS47-1'in B okumasındaki "gecikmiş 0" elle hesaptır, modelde koşulmadı. KS47-1 A ve KS47-2 A / B'nin sayıları yeni ve eski modelle tek seferlik sondada görüldü (kalıcı senaryo değil).
- Programın 2.5.2'deki gerçek davranışı bu kuralla karşılaştırılmadı (kodu görmem yasak; ana oturumun kâhin ↔ program koşusu gösterir).

## 11. DENENMEYEN
- TAM mutasyon (bütün mutantlar) — ana oturumun. Öz testin kendi mutasyon bölümü 290 mutantı iki saat diliminde yakaladı.
- `npm run test:kahin-cari`, tam `npm test`, yapım aşaması listesi — ana oturumun. Beklenti değişen 16 anahtarda program eski kuralı uyguluyorsa bu koşuda kırmızı çıkar (yapım aşaması listesine dokunulmadı).
- KS47-1 ve KS47-2 için elle senaryo; Y47-4 alt hâlleri için yeni elle senaryo; araya giren kart tahsilatı + kaydı aşan artan birlikte; kilidin ikinci kez kalkması; tam iadeden sonra kendi karta tahsilat RET'i.
- Dersler: 5, 6, 7, 13, 22, 23, 28, 38, 40, 43, 58, 59 uygulandı. Tam ders 60 (mutabakat komşuları) program tarafında, burada yok.

Komşu: ders 58 kaynak tarayan testler (yalnız çalıştırıldı, okunmadı) 73 / 73 geçti (kb1g-ders58-kaynak-tarayan).

## 12. Commit'ler (yedek dal `claude/ajan-253-kb1g`)
- 4f13dd698 — KARARLAR §59 yorum (KODDAN ÖNCE), §54 / §55 notları
- adf5115ba — model, mutantlar 499–501, 13 senaryo, k47-01
- 68b102ed6 — öz test (istisna kalktı) + §59 "kod sırasında netleşen" → ANA YANIT kodu
- f5b6d723e — rapor taslağı, kanıt araçları
- 5d39bff4b — kanıt dosyaları, rapor (G3)
- bu commit — DENENMEYEN / BİLİNEN SINIRLAR, ders 58 kanıtı, rapor sonu
Kâhin dosyaları 68b102ed6'dan sonra yalnız KARARLAR.md'de değişti (belge).

## 13. Ana oturumun yeniden koşacağı komutlar
```
S=test/bagimsiz/cari/senaryolar; N=docs/kanit/2026-12-22
TZ=UTC python3 -I -B test/bagimsiz/cari/oz-test.py              # ve TZ=Europe/Istanbul; ~14 dk, beklenen 21773/21773
TZ=UTC python3 -I -B $N/kb1g-yeni-mutant.py test/bagimsiz/cari/model.py $S 443 466 469 475 476 482 483 487 499 500 501   # 11/11
mkdir -p <klasör> && git archive f73cd0280 test/bagimsiz/cari | tar -x -C <klasör>
python3 -I -B $N/kb1g-eski-kirmizi.py <klasör>/test/bagimsiz/cari/model.py $S/d82-*.json $S/k40-0[2349]-*.json $S/k40-1[0-4]-*.json $S/k42-0[14]-*.json $S/k47-01-*.json   # 13/13
python3 -I -B $N/kb1g-g3.py <klasör>/test/bagimsiz/cari/model.py test/bagimsiz/cari/model.py $S test/bagimsiz/cari/uretici.py   # SINIF satırı
TAM mutasyon: docs/kanit/2026-12-18/kb1f-tam-mutasyon.py (KB-1f'nin aracı)
```

## 14. Okunan dosyalar (ders 5 beyanı)
kb1g-istem.txt, kb1g-kararlar.md, CLAUDE.md (kendiliğinden yüklendi), docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md (kısmen), `test/bagimsiz/cari/` içinden KARARLAR.md (§5'in bir kısmı, §36, §52–§55, §58), model.py ve oz-test.py bölümleri,
senaryolar; docs/kanit/2026-12-18/kb1f-*.py ve .json araçları; yuk-kilit.sh. Program kodu, program testleri, iş listeleri, öbür kâhinler, YAPIM-ASAMASI.json / BILINEN.json, kos.mjs OKUNMADI.
Beyan: docs/devir/2.5.3-DEVAM/kb1f-rapor.md'nin yalnız bayt sayısına bakıldı (`wc -c`), içeriği okunmadı.

Süre: başlangıç 03:58, ANA YANIT 04:23 UTC (25 dk).
