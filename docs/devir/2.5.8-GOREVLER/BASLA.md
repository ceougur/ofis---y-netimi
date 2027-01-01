# "Başla" denince — ana oturumun adımları

Kullanıcı (30.12.2026, AYNEN): "Ben başla dediğimde ilk kod dalgası ile başlarız." YANIT 31.12.2026 07.47: 45 soru yanıtlandı, S-258-6 = B (tek sürüm), "Teklif ajanlarının ilk dalgasını saat 10 da başlat" · "Şuan başlatma ajanları 10 da başlat" → bölüm 2 ve 2b birlikte, 31.12.2026 10.00 TSİ.

## 1. Başlamadan (5 dakika)
- `cd /home/user/ofis---y-netimi`; ağaç temiz, yerel = uzak; ortam denetimi (yük, bellek, disk ≥ 5 GB).
- Yanıtlar iş listesine AYNEN, ilgili D1'in "YANITLAR" bölümüne kısa ve numarasıyla yazılmış, commit + gönderilmiş. Yanıtı olmayan soru "yanıt yok, dokunulmaz" diye yazılır.
- TABAN = bu son commit (`git branch -r --contains <sha>` ile uzakta olduğu görülür). Ürün kodu v2.5.7 ile aynıdır: `git diff --stat v2.5.7 <sha> -- client server bulut tools package.json` boş çıkar.

## 2. İlk dalga: burada dört ajan (whatsapp, devir, devir-sayi, kart), aynı iletide; MOBİL ve STOK-BANKA öbür oturumda (OBUR-OTURUM.md, 31.12.2026 09.21)
Agent aracı · tür `destek-ajan` · efor `high` · `isolation: worktree` · arka planda.

| Ad | Görev metni | Şart |
|---|---|---|
| whatsapp | D1-whatsapp.md | yok (20, ET-39, ET-51 yanıtlıysa) |
| mobil — ÖBÜR OTURUMDA | D1-mobil.md | burada başlatılmaz |
| devir | D1-devir.md | yok (ET-58, ET-27, ET-47, ET-57 yanıtlıysa) |
| devir-sayi | D1-devir-sayi.md | S-258-11 ya da S-258-13 onaylı; ikisi de değilse başlatılmaz |
| kart | D1-kart.md, yalnız PARÇA A | yok (ET-60, 1-İ, 1-K yanıtlıysa) |
| stok-banka — ÖBÜR OTURUMDA | D1-stok-banka.md | burada başlatılmaz |

Ajanın metni (aynen; `<…>` doldurulur):

> Adınız `<ad>`. Göreviniz `docs/devir/2.5.8-GOREVLER/<dosya>`; önce aynı klasördeki `ORTAK-KOD.md` okunur ve bağlayıcıdır. Taban commit `<sha>`; dalınız `ajan-258-<ad>`, yedek dalınız `claude/ajan-258-<ad>`. "YANITLAR" bölümünde onayı yazılı olmayan parçaya dokunmayın. Her commit'ten sonra yedek dalınıza gönderin. Kendi arka plan işiniz sürerken rapor verip bitirmeyin. Son iletiniz en çok 15 satır: sonuç, sayılar, son commit, açık kalan.

Başlattıktan sonra ajanların kaydından model ve efor bir kez okunur.
ANLIK YEDEK hemen başlatılır (arka planda, 2 saat sınırıyla; bitince ajan çalışıyorsa yeniden): `bash docs/devir/2.5.2-DEVAM/ortam/anlik-yedek.sh 10 11 ajan-258-`. Çıktısında "GÖNDERİLEMEDİ" varsa bakılır.

## 2b. Teklif ajanları (aynı anda, 10.00)
| Ad | Görev metni | Şart |
|---|---|---|
| teklif-sunucu | T1-teklif-sunucu.md | yok (yanıtlandı; "Geri kalanını böyle yapacağım" tablosuna itiraz gelmedi) |
| teklif-okuma (yalnız okur) | T0-teklif-okuma.md | yok |
| teklif-ekran | T1-teklif-ekran.md | sunucunun SÖZLEŞME commit'i uzakta; S-258-47 yanıtlı |

Teklif planını bağımsız göz daha okumadı: aynı anda yeni bir `destek-ajan` (efor `high`, yalnız okur) TEKLIF-PLANI ile iki T1 metnini çürütmeye çalışır: hangi günlük işte yanlış sayı çıkar; hangi mevcut yol (fatura düzenleme ve silme, Mahsup Et, stok, e-Belge, yıl sonu devri, yedek, yetki, telefon) plana girmemiş? Koddan gösterdiği eksik plana işlenir; çalışan teklif-sunucu'ya ek kapsam gönderilmez (ders 46), eklenen iş sonraki teklif ajanınındır; kural isteyen kullanıcıya sorulur.

Makine 4 çekirdek: saat kullanıcının kararıdır, hepsi 10.00'da başlar; yük ORTAK-KOD'daki "YÜK" kuralıyla ajanlarda, ağır koşularda ana oturumda tutulur. Fatura bağı ve devir ajanlarının metni T2-*; kâhinin girdisi ayrı dosyada (2.5.8-TEKLIF-PLANI.md bölüm 6).

## 2c. Sonraki dalgalar (şartı dolan başlar; metinler hazır)
Her birinin tabanı, şartındaki paketleri içeren ortak ağaçtır (31.12.2026 18.45'ten beri `claude/ajan-258-birlesim3`; önceden "çalışma dalına birleşmiş ve CI'si okunmuş commit" yazıyordu — paketler birbirini beklemesin diye değişti; ortak ağacın tam testi koşar, CI çalışma dalına alınınca okunur). Aynı satırdakiler aynı anda koşabilir; yer, makinenin yüküne göre açılır.
Kullanıcı (31.12.2026 18.25, AYNEN): "yeni kod dalgası başlatacaksan saat 19 dan sonra  başlat" → 31.12.2026 19.00'dan önce yeni kod ajanı başlatılmaz.

DURUM (01.01.2027 08.03 TSİ): yirmi bir A ortak ağaçta (`claude/ajan-258-y7`, 4f43716fd); yedinci tam test bu uçta koşacak, yanında yalnız bu farklara bağımsız kontrol. `degersiz` bitmek üzere (taban 23d041078). `kurtarma`nın kalanı bu uçtan başladı. Raporların görünümü ve hazır rapor ÖBÜR OTURUMDA. Sırada: gorunum-ekran (Pay 2) → iki-yonlu-iade + gider-sirasi (yalnız çözüm).
DURUM (01.01.2027 14.45 TSİ): kullanıcı sordu (AYNEN: "bunları ajanlara vermek için testin bitmesini mi bekliyoruz?" · "sırada: ekranların görüntü işleri, iki yönlü iade") → beklenmez: `gorunum-ekran` (Pay 2'nin kalanının tamamı, taban 71aa37856) ve `iki-yonlu-iade` (taban be60a8e70) BİRLİKTE başladı. `gider-sirasi` (yalnız çözüm) ikisinden biri ya da dokuzuncu tam test bitince. İkinci dalganın öbür paketleri ve kurtarma bitti; hazir-rapor ile gorunum-rapor teslim alındı.
SIRA (4 çekirdek; aynı anda en çok iki kod ajanı, yanında bağımsız kontrol koşmuyorsa üç): önce degersiz + teklif-devir (göç 72 ve yıl sonu devri; en uzun ikisi) → kurtarma'nın kalanı + hazir-rapor → gorunum-rapor + gorunum-ekran → iki-yonlu-iade + gider-sirasi (yalnız çözüm). Bağımsız kontrolün üçüncü dalgası (metinler `docs/devir/2.5.8-DEVAM/ana-kabul/dar4/`, `metin.py` ile üretilir) kart-c ve teklif-fatura birleşince, kod ajanlarından ÖNCE başlar; yalnız okuma ağırlıklıdır.

| Sıra | Ad | Görev metni | Şart (birleşmiş) |
|---|---|---|---|
| 2 | devir-fatura | D2-devir-fatura.md | devir |
| 2 | kart (B), sonra kart (C) | D1-kart.md | kart A; sonra kart B |
| 2 | rapor · ekran | D2-rapor · D2-ekran | kendi metinlerindeki taban |
| 2 | yetki — ÖBÜR OTURUMDA (31.12.2026) | D2-yetki | burada başlatılmaz; OBUR-OTURUM.md "ÜÇÜNCÜ İŞ" |
| 2 | kurtarma, YALNIZ 1. ADIM | D3-kurtarma.md | yok (Silinenler listesi; para değil) |
| 2 | teklif-kahin (kodu görmez) | T2-teklif-kahin.md (kural metni yalnız T2-teklif-kahin-girdi.md) | teklif-okuma'nın bulguları girdiye işlenmiş |
| 3 | teklif-fatura, ardından teklif-devir | T2-teklif-fatura.md · T2-teklif-devir.md | teklif-sunucu, kart B, devir, stok-banka |
| 3 | kurtarma, kalanı | D3-kurtarma.md | kart C, devir-fatura, teklif-fatura |
| 3 | degersiz | D3-degersiz.md | kart C, devir-sayi, devir-fatura, ekran, rapor |
| 3 | iki-yonlu-iade · gider-sirasi (yalnız çözüm) | D3-iki-yonlu-iade.md · D3-gider-sirasi.md | degersiz |
| 3 | hazir-rapor — ÖBÜR OTURUMDA (01.01.2027) | D3-hazir-rapor.md | burada başlatılmaz; OBUR-OTURUM.md "DÖRDÜNCÜ İŞ" |
| 3 | gorunum-rapor — ÖBÜR OTURUMDA · gorunum-ekran burada | D3-gorunum.md | ekran, rapor, yetki (birleşti) |

## 3. Aynı anda ana oturum
D0-test-duzeni.md (TD-1, Z-3 düzeltmesi, ardından GitHub eylem sürümleri): commit → CI okunur.

## 4. Bir paket bitince (sırayla)
Rapor okunur → fark okunur → yeni testler ve eski kod kırmızısı ana oturumda koşulur (iki saat dilimi) → komşu testler ve mutabakat → para paketinde bir tam `npm test` → değişen yolun 100 binlik ölçümü → ekran yürüyüşü, görüntüye bakılır → birleştir → gönder → CI okunur → dar kontrol (yeni ajan; raporu ve görev metnini görmez).
Birleşme sırası, aynı dosyaya dokunanlar için: devir → devir-sayi → devir-fatura → kart A → kart B → kart C → ekran. Rapor ve yetki kendi şartları dolunca; öbürleri bittiği sırayla.
YENİ BULGU düzeltilmez: toplanır, tek iletide üç şıkla sorulur, beklenir.
