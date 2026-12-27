# 2.5.5 — SON ADAY KAPISI (sıra ve komutlar; ana oturum, 24.12.2026)

Kural kaynakları: CLAUDE.md (Test kuralı, Doğrulama kapısı, Sürüm teslim düzeni) · `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md` §2, §10 · 2.5.4 iş listesi D BM-254-GITHUB-SIRA (kod GitHub'a ancak yerel kapı ve bağımsız kontrol TEMİZ bitince gider), BM-254-IKI-SAAT (tam test HEM UTC HEM İstanbul), BM-254-STANDART-TEST.
Biten satır ~~üstü çizili~~ olur ve yanına commit / sonuç yazılır.

## 1. Kod biter
1. `para-2` ve `para-3` birleşir → ad denetimi, dar testler (iki saat dilimi), eski kod kırmızısı → etiket.
2. BİR tam `npm test` (DÖNGÜ FRENİ) → bağımsız göz (yeni ajan) → bulgular TOPLU, tek turda → yalnız o farka dar kontrol.
3. İşleyiş süzgecinin son satırları (`isleyis-suzgeci.md`): `para-2`, `para-3`. Kullanıcıya verilen SÖZ.
4. Gizli kabuller birleşik kodda: fatura (`fatura-kabul.sh` + `kabul-degersiz.mjs`), go, para, tablo, gunluk, onizle, kucuk (`/root/destek-ortam/255-dalga1/kos.sh`; `KOK=<ağaç>`).

## 2. Kâhin ve hız (boş makine)
5. İkinci ve son kâhin bakımı (`kahin-2-girdi.md`: cari + muhasebe, kodu görmeyen iki yeni ajan) → `npm run test:kahin-cari`, `npm run test:kahin-defter`, muhasebe sürücüsü iki saat diliminde → yapım aşaması listesi BOŞ.
6. Hız, 100 bin satır, `flock -x`: iptal ters kaydının okunduğu yollar (Mizan, KDV Özeti, Gelir Tablosu, İptal Et, Cari Listesi), Gelir Tablosu ≤ 5 sn, Bilanço ≤ 7 sn, Büyük Defter ≤ 3 sn, Taksitler ve Cari Listesi (`para-3`), yıl sonu devri, Değersiz Alacak formu (kalabalık cari; KDV payı). Karşılaştırma: 2.5.4, aynı veri kopyası.

## 3. Belgeler
7. Kılavuz: metin işlendi (dal `claude/ajan-255-kilavuz-ana`, 954d6d118; betik ana yedekte `255-ara1/kilavuz-uygula.py`) → `para-3`ün taksit cümlesi, iki yeni görüntü (Gelir Tablosu, Gider Ödemesi), `npm run test:kilavuz-metin`, `pdf-uret.mjs` + `pdf-denetle.mjs`, kopya `client/kilavuz/`.
8. `docs/2.5.5-DEGISIKLIKLER.md` ve CHANGELOG (taslak/), son kodla satır satır; sürüm numarası 2.5.5 (package.json ve denetleyen testlerin istediği yerler).
9. PR metni, yayın metni, teslim notu (DENENEN · DENENMEYEN · BİLİNEN SINIRLAR).

## 4. Aday incelemesi (paralel, yeni ajanlar; kullanıcı gibi)
10. DOKUNMADAN KAYDET (`senaryo-dokunmadan-fatura`, `-para`, genel); yeni pencereler listede mi.
11. Günlük iş listesinin TAMAMI (prensip §10; para girilen her satırda eksik, tam, fazla) · mali müşavir S (`mali-musavir` türü; Gelir Tablosu, Bilanço, Büyük Defter, KDV Özeti, devir) · UI/UX.
12. Bulgular ana oturumda, tek turda; dar kontrol.
Görev metinleri HAZIR (24.12.2026; aday etiketi `t255-aday` konunca başlar): `ms-255-istem.txt` (mali-musavir türü), `ux-255-istem.txt`, `s10-{para1,para2,ekran1,ekran2}-255-istem.txt` (destek-ajan; araç `/root/destek-ortam/s10/arac/s10.sh`). Üreten: `son-inceleme-uret.py`; `para-2` / `para-3` kapsamı değiştirirse yeniden üretilir.

## 5. Yerel tam kapı (açık bulgu kalmayınca; iki saat dilimi; gün sınırını geçmez: İstanbul 21:00 UTC, UTC 00:00)
13. `tam-kapi.sh <commit> <etiket> tam` (UTC ve İstanbul). UTC BİTTİ: a16-utc 9.383 / 9.383. İSTANBUL BİTTİ: a16-ist 9.383 / 9.383 (285c4bd35).
14. `adimlar.py` ile `ci-e2e.tsv` yenilenir → `e2e-kapi.sh <ağaç> <etiket> 2 ci-e2e.tsv` ve `dis-e2e.tsv` (gece yarısı aynı komutla sürer). `ci-e2e-255.tsv` BİTTİ (6ece1a08b; 168 / 172, dördünün nedeni okundu ve düzeltildi); `dis-e2e.tsv` BİTTİ (EKRAN-7).
15. Kâhinler, komşu (sema-kapisi, geri yükleme), ~~gerçek veri (v2.5.4, v2.5.3, v2.5.1 zincirleme göç)~~ (BİTTİ, D BM-255-GERCEK-VERI-2), ~~yedek tatbikatı~~ (BİTTİ, D BM-255-TATBIKAT-SON), ~~arıza (disk dolu, kilitli dosya)~~ (BİTTİ, D BM-255-ARIZA), ~~2.5.4 ile devredilmiş dosya~~ (GEREKMEZ: kullanıcı 25.12.2026, ilk gerçek devir 2.5.5 ile).
    DEVİRDEN SONRA YEDEK (kullanıcı sordu, 25.12.2026 05:58 UTC): tatbikat devredilmemiş dosyayla birlikte DEVREDİLMİŞ dosyayla da tek akışta yürütülür (büyük dosya; hem 2.5.5 devri hem 2.5.4 devri + güncelleme):
    devir → yedek → çalış → geri yükle → bütün sayılar yedek anındakiyle aynı → yeniden çalış → Devri Yenile ve ikinci devir. Devir öncesi yedeğin reddi ve Devri Geri Al ayrıca denenir.
    SON BELGE COMMIT'İ HAZIR, duzelt-255'te (11ecff252 banka-210 beklentisi; 8fd1682fd şüpheli kuyruk senaryosu; 963dd229e bildirim senaryosu; 4b06c4401 Büyük Defter'in alt satırı — PROGRAM (stil); bd5415d8f üç ekran senaryosu; 88c7eca10 devirsiz karşılaştırma; 8b0ab1c65 kilit cümlesi + ikinci yıl devri sınırı); ekran kapısı bitince `aday-son`a cherry-pick (`aday-son`un HEAD'i kapı koşarken DEĞİŞMEZ). Teslim notuna sayılar ve BİLİNEN SINIRLAR.
16. (BİTTİ, D BM-255-YURUYUS-1 / -2) Ana oturumun ekran yürüyüşü: resimlere BAKILIR, cümleler OKUNUR.

## 6. GitHub (yerel kapı temizse)
17. Kod çalışma dalına → CI (en uzun iş ≤ 240 dk) → Uzun Doğrulama + windows.yml iki kez, aynı commit'te. Sonuçlar ana oturumca okunur (`node tools/kanit.mjs ci <sha>`).
18. Eski kayıtların temizliği (`gecmis`): yazma günü, kod tamamlanınca ve birleştirmeden hemen önce; o gün AYRICA onay ("Tag'lere force-push yok" ↔ etiketlerin yeniden yazılması yan yana sorulur).

## 7. Teslim (her adım kullanıcı onayıyla)
19a. BİRLEŞTİRME ONAYI VERİLDİ (kullanıcı 25.12.2026 14:13 UTC, AYNEN: "github testleri başarılı geçerse birleştir hemen, belki ekran başında olmam. onayım var"). Yalnız ceougur/ofis---y-netimi#47 ve yalnız 2.5.5 için; sonraki sürüme GEÇMEZ. Koşulları (hepsi birden, ana oturum kendisi okur):
    başı 24701bb56 · CI #1211 (51807804604) ve PR testi #1212 (51807810330) BÜTÜN işleriyle yeşil, `node tools/kanit.mjs ci 24701bb56…` YEŞİL · Uzun Doğrulama #7696 (51807845330) BÜTÜN işleriyle yeşil · Windows #106 (51807847758) ve #107 (51807850191) yeşil; hepsi aynı commit'te · bağımsız dar kontrolde programı ilgilendiren yüksek / orta bulgu yok (TAMAM, 16:10 UTC; test modelindeki üç orta bulgu 2.5.6 B26'da, D BM-255-DK-MOTOR3) · çok kullanıcılı hız 2.5.4 ile yan yana ölçüldü, belirgin yavaşlama yok (kullanıcıya söz, D BM-255-OLCEK-BEKLER) · çakışma ve açık yorum yok. Sonra PR metni + teslim notunun sayıları dolar ve BEKLEMEDEN birleştirilir.
    Bir iş kırmızıysa BİRLEŞTİRİLMEZ; nedeni okunur, kullanıcıya hemen yazılır. Yayını (GitHub'da sürüm açmayı) yine kullanıcı yapar.
    19a EKİ (kullanıcı 25.12.2026 16:46 UTC, AYNEN: "Birleştirmeyi durduracak bir şey olsa bile bana sormadan yapma"): engel çıkarsa birleştirme de, durdurma da, yeni kod gönderip testleri baştan başlatma da SORULMADAN yapılmaz; neden + öneri yazılır, yanıt BEKLENİR (5 dk yetkisi yok).
19b. BİRLEŞTİ (18:59 UTC 25.12.2026): ana dal 829b13f76, D BM-255-BIRLESTI. Ana dal YEŞİL, imzalı paket üretildi ve kullanıcıya gönderildi (D BM-255-PAKET). YAYINDA (06:46 UTC 26.12.2026), canlı denetim yeşil (D BM-255-YAYIN). BEKLENEN: site PR'ının onayı.
19. PR → "birleştir" → CI → imzalı paket (anahtar yalnız paket anında) → Windows kurulumu → dosyalar tek tek + arşiv zip'i.
20. Kullanıcı yayımlar → bayt bayt ve güncelleyici denetimi → site PR'ı: kılavuz + hazır bekleyen Mali Raporlar bölümü (D BM-255-SITE-RAPOR).
21. Yayın ve site bitince HEMEN: 2.5.6 listesinin en üstündeki "İLK İŞ — WHATSAPP YENİLEME DENEMESİ" kullanıcıya hatırlatılır (kapıcıya yükleme o gün ayrıca onayla).
22. BÜYÜK YÜK TESTİ (30 kullanıcı, 1.000.000 satır) yayından SONRA, GitHub'da süren başka koşu kalmayınca (kullanıcı 25.12.2026, AYNEN: "github büyük test koşusunu, sürümü yayına aldıktan sonra başlatırız. github boşalınca"): önce yayının canlı denetimi yeşil →
    `gh api "repos/ceougur/ofis---y-netimi/actions/runs?status=in_progress"` ve `status=queued` boş mu → v2.5.5'in koduyla küçük prova → sayıları okunur → asıl koşu (`claude/ajan-255-olcek-kos` dalına gönderilince başlar; o dal o güne kadar AÇILMAZ).
    22 EKİ (kullanıcı 25.12.2026 16:58 UTC, AYNEN: "Token limitimi çok harcamayacaksa yap önerini"): başlatılmadan ÖNCE üç küçük değişiklik, ana oturumda, ajansız: (1) tempo insana göre (işlemler arası 20–40 sn; bugünkü 0,5–1,5 sn makineyi ölçüyor, kullanıcı uyarısı);
    (2) "HERKES AYNI ANDA AYNI İŞ" bölümü: 30 kişi aynı anda tahsilat, sonra aynı anda rapor; ölçü kişinin beklediği süre + para toplamı; (3) ekran pencereleri ana makineye yük bindirdiğinden sonuç bir de penceresiz verilir. Rapor payı (%16) gerçekte daha düşüktür, raporda söylenir. (4) rapor listesine Cari Mizanı (mizan), Yevmiye, Bilanço, Defter Mutabakatı eklenir; açılan satır sayısı da yazılır (D BM-255-RAPOR-SATIR). (5) RAPOR GERÇEKTEKİ GİBİ (kullanıcı 25.12.2026: "açar inceler çıktı alır"): işlerin küçük payı; aç → 1–3 dk incele → PDF ya da Excel; dönemler karışık (bugün, bu ay, bu yıl); (6) VERİ YILA YAYILIR: bugünkü üretici kayıtların çoğunu son 7 güne yığıyor (banka 37.517 / 46.932), kısa dönem ayırt edilemiyor (D BM-255-RAPOR-DONEM). (7) KULLANICININ GERÇEK YOLU (25.12.2026: cari → Tahsilat → doldur → Kaydet; çok hızlı 5 sn, normal 30 sn üzeri): bir iş tek istek değil bu yolun bütün istekleriyle sayılır, ana sonuç 30 sn temposuyla verilir; 5 sn temposu ayrı ve "SINIR ÖLÇÜMÜ" adıyla yazılır, ofisin hızı diye sunulmaz. (8) biri kayıt girince öbürlerinin açık pencereleri yenilenir (hazır betik: ana yedek 255-ara1/hiz-20/olcek-yol.mjs; D BM-255-HIZ-YOL); 3 gerçek ekran 30 kişiyle AYNI ANDA koşmaz. Deneme küçük veride yerelde bir kez, asıl koşu GitHub'da.
    22 BAŞLADI (27.12.2026; KULLANICI, AYNEN: "github yayın sonrası testleri engel değilse büyük testi başlatalım şimdi") → 30 Aralık beklenmedi. Kod v2.5.6. EK'in sekiz maddesi araca işlendi (dal claude/ajan-255-olcek-kos): dört aşama (insan hızı, aynı anda, SINIR ÖLÇÜMÜ, gerçek ekran), veri yıla yayılı, raporlar üç dönemle ve satır sayısıyla; etikete `veri=<koşu no>` yazılınca hazır veriyle yeniden koşulur (saatlik üretim yinelenmez). Sıra: yerel deneme → GitHub'da 10.000 satırlık prova → asıl koşu.
    ASIL KOŞU 52097907989 (27.12.2026 10:55 UTC; a2e879c18). Provalar: yerel 59 / 59; GitHub 52097084832 ölçüm + devir 19 / 19, yük 59 / 59. Süre hesabı ~8–10 saat (±%50). Ayrıntı ve sonuç: aynı dalda docs/devir/2.5.5-DEVAM/olcek-rapor.md. Yük aracı yeniden koşulursa etikete `veri=52097907989` (dosya 5 gün durur, 01.01.2027).
    BİRİNCİ PARÇA YEŞİL (27.12.2026 15:27 UTC, 272 dk): Şirket 001 759.280 / 1.000.000, Şirket 002 120.263 / 120.000 para satırı; 11 / 11 denetim (kasa, banka, 118 banka hesabı defterle aynı; 525.954 izli yazımın her biri bir kez, eksik / çift yok).
    Yazım başına işlemci 8,8 ms → 61,7 ms (veri büyüdükçe; toplu üretimin ölçüsü, ofisin hızı değil). İkinci parça YEŞİL (19:03 UTC, 12 / 12): 1.000.172 satır, 670.006 izli yazım eksiksiz.
    TEK KULLANICI + YIL SONU DEVRİ YEŞİL (19:32 UTC, 19 / 19): program = defter kuruşu kuruşuna, Mutabakat Testi TAMAM, 5xx 0. Kayıt 0,05–1,4 sn; açılış 77 sn; raporlar 4–19 sn, Defter Mutabakatı 59 sn; Kasa (bu yıl) yanıtı 206 MB; devir 456 sn. Rapor sürerken sunucu başka isteğe yanıt vermiyor → 2.5.7'den sonrası için not (aşağıda, sonuçla birlikte tartılır).
    30 KULLANICI: iş başlamadan durdu — neden test aracı (ilk 200 stok kaleminin hepsi hizmet çıktı), üründe değil; gerçek programda yeniden üretildi, düzeltildi. Hazır veriyle yeniden: koşu 52162455939 (6d3227d71, 19:51 UTC). Ayrıntı dalda olcek-rapor.md.
    SONUÇ, 1.000.000 SATIR × 30 KİŞİ (koşu 52162455939, 20:44 UTC; 151 / 151): DOĞRULUK TAM (eksik / çift kayıt 0, sunucu hatası 0, kopan 0, yedekler sağlam). HIZ BU ÖLÇÜDE YETERSİZ: insan hızında bir işte beklenen toplam ortanca 461 sn, 2.246 isteğin 791'i 30 sn'yi aştı. 30 kişi aynı anda tahsilat: sonuncusu 2,6 sn (yazmak hızlı, okumak yavaş).
    NEDEN: ağır raporların bir bölümü, Kasa penceresi ve yedek ana iş parçacığında (hazırlanırken herkes bekliyor); her kayıt 30 açık pencereyi yeniler. HÜKÜM: BİLİNEN SINIR; ÇELİŞKİ DENETİMİ: 11.10.2026 "benim müşteri portföyüme göre sonraki ölçümler yeterli" (100.000 satır) geçerli.
    KARŞILAŞTIRMA, 100.000 SATIR × 30 KİŞİ (koşu 52169122053, 21:40 UTC; 59 / 59): tek kişi için her tıklama 0,4 sn'nin altında; 30 kişi durmadan çalışınca bir işte beklenen toplam ortanca 19,5 sn (tıklama başına 3–4 sn), 30 sn'yi aşan 25 / 23.698 istek; aynı anda tahsilatta sonuncusu 0,75 sn.
    NEDEN (koddan doğrulandı): her kayıttan sonra herkesin açık penceresi aynı listeyi yeniden istiyor (isteklerin %71'i), sunucu aynı yanıtı her kişi için baştan hesaplıyor. ADAY İŞ: (a) aynı liste herkes için bir kez hesaplanır, (b) kalan ağır raporlar ve yedek ayrı iş parçacığında.
    10 KİŞİ × 100.000 SATIR SÜRÜYOR (koşu 52175763488, 7df443da6, 21:42 UTC). Hız işinin yapılıp yapılmayacağı ve sürümü o sonuçla kullanıcıya sorulur.
