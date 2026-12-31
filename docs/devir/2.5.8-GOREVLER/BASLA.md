# "Başla" denince — ana oturumun adımları

Kullanıcı (30.12.2026, AYNEN): "Ben başla dediğimde ilk kod dalgası ile başlarız." YANIT 31.12.2026 07.47: 45 soru yanıtlandı, S-258-6 = B (tek sürüm), "Teklif ajanlarının ilk dalgasını saat 10 da başlat" · "Şuan başlatma ajanları 10 da başlat" → bölüm 2 ve 2b birlikte, 31.12.2026 10.00 TSİ.

## 1. Başlamadan (5 dakika)
- `cd /home/user/ofis---y-netimi`; ağaç temiz, yerel = uzak; ortam denetimi (yük, bellek, disk ≥ 5 GB).
- Yanıtlar iş listesine AYNEN, ilgili D1'in "YANITLAR" bölümüne kısa ve numarasıyla yazılmış, commit + gönderilmiş. Yanıtı olmayan soru "yanıt yok, dokunulmaz" diye yazılır.
- TABAN = bu son commit (`git branch -r --contains <sha>` ile uzakta olduğu görülür). Ürün kodu v2.5.7 ile aynıdır: `git diff --stat v2.5.7 <sha> -- client server bulut tools package.json` boş çıkar.

## 2. İlk dalga: altı ajan, aynı iletide
Agent aracı · tür `destek-ajan` · efor `high` · `isolation: worktree` · arka planda.

| Ad | Görev metni | Şart |
|---|---|---|
| whatsapp | D1-whatsapp.md | yok (20, ET-39, ET-51 yanıtlıysa) |
| mobil | D1-mobil.md | yok (18/3, 18/2 yanıtlıysa) |
| devir | D1-devir.md | yok (ET-58, ET-27, ET-47, ET-57 yanıtlıysa) |
| devir-sayi | D1-devir-sayi.md | S-258-11 ya da S-258-13 onaylı; ikisi de değilse başlatılmaz |
| kart | D1-kart.md, yalnız PARÇA A | yok (ET-60, 1-İ, 1-K yanıtlıysa) |
| stok-banka | D1-stok-banka.md | yok (ET-64, 3-p2.6, 3-p2.10 yanıtlıysa) |

Ajanın metni (aynen; `<…>` doldurulur):

> Adınız `<ad>`. Göreviniz `docs/devir/2.5.8-GOREVLER/<dosya>`; önce aynı klasördeki `ORTAK-KOD.md` okunur ve bağlayıcıdır. Taban commit `<sha>`; dalınız `ajan-258-<ad>`, yedek dalınız `claude/ajan-258-<ad>`. "YANITLAR" bölümünde onayı yazılı olmayan parçaya dokunmayın. Her commit'ten sonra yedek dalınıza gönderin. Kendi arka plan işiniz sürerken rapor verip bitirmeyin. Son iletiniz en çok 15 satır: sonuç, sayılar, son commit, açık kalan.

Başlattıktan sonra ajanların kaydından model ve efor bir kez okunur.

## 2b. Teklif ajanları (aynı anda, 10.00)
| Ad | Görev metni | Şart |
|---|---|---|
| teklif-sunucu | T1-teklif-sunucu.md | yok (yanıtlandı; "Geri kalanını böyle yapacağım" tablosuna itiraz gelmedi) |
| teklif-okuma (yalnız okur) | T0-teklif-okuma.md | yok |
| teklif-ekran | T1-teklif-ekran.md | sunucunun SÖZLEŞME commit'i uzakta; S-258-47 yanıtlı |

Teklif planını bağımsız göz daha okumadı: aynı anda yeni bir `destek-ajan` (efor `high`, yalnız okur) TEKLIF-PLANI ile iki T1 metnini çürütmeye çalışır: hangi günlük işte yanlış sayı çıkar; hangi mevcut yol (fatura düzenleme ve silme, Mahsup Et, stok, e-Belge, yıl sonu devri, yedek, yetki, telefon) plana girmemiş? Koddan gösterdiği eksik plana işlenir; çalışan teklif-sunucu'ya ek kapsam gönderilmez (ders 46), eklenen iş sonraki teklif ajanınındır; kural isteyen kullanıcıya sorulur.

Makine 4 çekirdek: saat kullanıcının kararıdır, hepsi 10.00'da başlar; yük ORTAK-KOD'daki "YÜK" kuralıyla ajanlarda, ağır koşularda ana oturumda tutulur. Fatura bağı, devir ve kâhin ajanlarının görev metni sunucu paketi birleşince yazılır (2.5.8-TEKLIF-PLANI.md bölüm 6).

## 3. Aynı anda ana oturum
D0-test-duzeni.md (TD-1, Z-3 düzeltmesi, ardından GitHub eylem sürümleri): commit → CI okunur.

## 4. Bir paket bitince (sırayla)
Rapor okunur → fark okunur → yeni testler ve eski kod kırmızısı ana oturumda koşulur (iki saat dilimi) → komşu testler ve mutabakat → para paketinde bir tam `npm test` → değişen yolun 100 binlik ölçümü → ekran yürüyüşü, görüntüye bakılır → birleştir → gönder → CI okunur → dar kontrol (yeni ajan; raporu ve görev metnini görmez).
Birleşme sırası, aynı dosyaya dokunanlar için: devir → devir-sayi → devir-fatura → kart A → kart B → kart C → ekran. Rapor ve yetki kendi şartları dolunca; öbürleri bittiği sırayla.
YENİ BULGU düzeltilmez: toplanır, tek iletide üç şıkla sorulur, beklenir.
