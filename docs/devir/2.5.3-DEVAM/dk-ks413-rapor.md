# dk-ks413 — dar kontrol raporu (KS41-3 = A'nın geri alınması; t253-ks413-taban..t253-ks413-aday)

**SONUÇ.** Kilit yokken yazılan iadede aday, denediğim bütün yollarda v2.5.2'nin bakiye, gecikmiş ve kart sayılarını verdi. v2.5.2'den kalan farkların hepsi başka 2.5.3 kararlarıyla (C.1, C.7, C.8) açıklanıyor; geri alınan kurala dayanan başka çalışan kod bulamadım. Yalnız testlerin dişinde iki boşluk var; ikisi de programın sayılarını etkilemiyor.

**HÜKÜM: KARARA AYKIRI, YARIM GERİ ALMA ya da GERİLEME bulgusu YOK.**

## Bulgular
(i) karara aykırı: yok. (ii) yarım geri alma: yok. (iii) gerileme: yok.

(iv) KARARLA AÇIKLANAN farklar (aday ≠ v2.5.2):

| Fark | aday | v2.5.2 | taban | Karar |
|---|---|---|---|---|
| Kilitli tam iadede iade belgesinin açığı | 0 | 100 | 0 | C.1 KS41-1 = B |
| Kilit kalkınca kalan taksitin vadesi (2 adet iade, bağsız 300) | 01.02 | 01.04 | 01.02 | C.8 S-DKP1-B2 = B (Z5 sınıfı; aday = taban) |
| Ödenmiş görünen taksit, 05.04 hatırlatması (d1 S2) | 0 | 300 | 0 | C.7 |
| Hatırlatmada "Sıradaki taksit" (ekran) | 01.03.2027 | 01.02.2027 | ölçülmedi | C.7 |
| 2.5.2 verisi ilk açılışta Mutabakat Günlüğü raporunun satır sayısı ("Açılış Onarımı") | 6 | 0 | 6 | C.8 (göçün B yolu) |

## NE ARA
- **(a) denendi.** `ownCard` (server/routes/invoices.mjs:2659) v2.5.2 ile yalnız yorumda ayrılıyor. Geri alınan kuralın yardımcısı ve parametresi server/client'ta kalmamış. accounts.mjs ve obligation-queue.mjs'te yalnız yorum değişmiş.
- **(b) denendi** (`c1`, `b1`, `b2`, `b3`, `g1-kur`+`g1`, `d1`, `d2`): iade Düzenle, kart Düzenle, Otomatik Dağıt, Taksit Ekle, Kartı Kapat / Yeniden Aç, tahsilat Düzenle, geri ödemeli iade, KDV'li kuruşlu (7 × 142,85 + %20), 2.5.2 verisinin açılışı (16 cari), yeniden açılış, yedekten geri yükleme, raporlar, mobil özet, Mutabakat Testi. Kilitsiz kipte bakiye, gecikmiş ve kart sayılarında v2.5.2 farkı 0 (05.04 hatırlatması C.7 ile ayrılıyor). Taksitli ALIŞ üç kodda da 400 ile reddediliyor (yol yok).
- **(c) denendi** (`c1`, `c2`; c1 iki TZ'de aynı): aşağıda Yorum 2 ve 3.
- **(d) denendi** (`d1` 16 cari × devirsiz / kilitli / devirli × üç kod, iki TZ'de aynı; `d2` Devri Yenile): kart Toplam / Kalan, gecikmiş ve bakiye 05.04'e kadar bütün adımlarda v2.5.2 ile aynı; tek fark 05.04 hatırlatması (C.7) ve d2'de kilit kalkınca kalan taksitin vadesi (C.8). Devirli = devirsiz-kilitli 16 carinin 15'inde sağlanıyor; istisna S4 v2.5.2'de de var (SONRAKİ SÜRÜME 1). S3'te taban devirli ≠ devirsizdi (gecikmiş 400 ↔ 700), geri alma bunu kapattı (ikisi de 700).
- **(e) denendi** (`ekran.mjs`, aday ve v2.5.2): fatura, tahsilat, iade arayüzden; diğer borç ve tahsilat silme API'den. 22 pencerenin metni karşılaştırıldı, tek fark C.7 ("Sıradaki taksit"). Kart 0/0/0, "Taksit kurulmadı", bakiye 1.000 = Gecikmiş 1.000, hatırlatma "₺1.000,00". Aday'in 5 görüntüsüne (kart, Taksitler, cari, Vade Takip, hatırlatma) ve v2.5.2'nin kart penceresine yan yana baktım: kırık ya da çelişen sayı yok. Sayfa hatası yok.
- **(f) denendi** (`mutant.py`, `cikti/mutant*.txt`, `cikti/motor-*.txt`): aşağıda Yorum 4 ve 5.

## BAŞ MİMAR YORUMLARI
1. **Uyuyor.** Geri alma tam. C.8'in gerekçesinde KS41-3 = A da sayılıyor, ama yanında S-DKUD4586E-1 ve F-5 = A duruyor; kod bunlara dayanıyor, KS41-3'e değil. KARARLAR metninde bu gerekçenin düzeltilmesi yalnız belge işi.
2. **Uyuyor.** Bağsız 300 + tam iade: kilitliyken Toplam 900; kilit kalkınca 0/0/0 (v2.5.2 0, taban 300); kilit yeniden konunca 900; tekrar kalkınca 0. Ödeme silinince kart 0, gecikmiş 1.000 = bakiye.
3. **Uyuyor.** Karttan + bağsız birlikte (150+150, 300+300, 500+200, yalnız 300), kısmi ve ikinci iade, silme, başka borca kayma, iptal: kilitsiz kipte bakiye, gecikmiş ve kart sayıları v2.5.2 ile aynı. Karttan 150 + bağsız 150 → Toplam 150; 300 + 300 → Toplam 300.
4. **Kısmen: sınıf gereğinden geniş, ama başka kalıcı test tutuyor.**
   - Görünen Kalan'ı ve ret sınırını birlikte 100 TL DÜŞÜK veren kod (M6) motoru 5.000 işlem / tohum 1'de geçti (çıkış 0). Büyük gösteren kod kırpma nedeniyle motorca yakalanır (denenmedi, koddan okuma).
   - Aynı M6'yı p1c-kapsayan-kart (K1, K4, K7) ve g1-tahsilat-siniri (a1, a2, a3, C, D) kırmızı yaptı.
   - Genişlik: tohum 1'de Mevcut Borç kartına 138 tahsilatın 14'ü sınıfa girdi, yalnız 3'ünde sınır gerçekten küçüktü; 11'inde istisna gereksizdi.
5. **Beklenenler karardan geliyor; dişi iki yolda eksik.** İki dosya (11 test) koşuldu:
   - M2 (eski kural yalnız kilit kalkınca) → KIRMIZI (ks413 (3)). M4 (karttan alınanı da silen) → KIRMIZI (p1b (A) AB5).
   - M1 (eski kural yalnız faturada açık kalmışken ya da kart önceden küçülmüş / tahsilat almışken) → YEŞİL. M3 (eski kural yalnız ikinci iadede) → YEŞİL.
   - İkisi eşdeğer değil: `c1`'de "kart 150 + bağsız 150, 2. iade 600" adımında kart 300 (doğrusu 150), bağsız silinince gecikmiş 700 (doğrusu 850).
   - M1 ayrıca 16 komşu test dosyasını (156 test) ve mutabakat-cekirdek'i de geçti; uzun mutabakat (tohum 1) işlem 1.600'de yakaladı. M3 5 komşu dosya ile mutabakat-cekirdek'i geçti; uzun mutabakatta denenmedi.

## KULLANICIYA SORULMALI
Yok.

## SONRAKİ SÜRÜME (20.11 kuralı, AYNEN: "yapılan işlerde döngüye girmeyelim detaylara boğulup, programı yada kullanıcıyı etkileyemem hususları 2.5.1 sürümüne bırakalım")
1. **Devirli ≠ devirsiz, 2.5.2'den beri aynı (d1 S4).** 900 taksitli, bağsız 300 (10.12), borç 1.000 (11.12), devirden önce 03.01'de 2 adet iade. Devirden sonra devirli: gecikmiş 700, kart Kalan 300, 05.04'te gecikmiş 1.000 ve hatırlatma 300. Devirsiz: gecikmiş 1.000, kart Kalan 0, 05.04'te hatırlatma 0. Bakiye ikisinde 1.000. Üç kod aynı; bu fark dokunmuyor. Bu madde iç iş DEĞİL, kullanıcının gördüğü sayıdır; kapsama alınıp alınmayacağına ana oturum karar vermeli.
2. Test: kısmi + ikinci iade hücresi (karttan 150 + bağsız 150, 1 adet iade, sonra 2 adet → kart 150/150/0; bağsız silinince 850 = 850). M1 ve M3'ü kırmızı yapar.
3. Motor: `heldCover` için alt sınır (Kalan ≥ kartın kendi kalanı − kilitliyken yazılmış iadelerin toplamı − karta kart dışından düşen para); M6 gibi kodu motorda da yakalar.
4. Kart 0'ken "Otomatik Dağıt ile toplamı eşit taksitlere bölün" ve "Devam Ediyor" yazısı; 2.5.2'de aynı, sayılar doğru.
5. Kuruşlu kartta kilitli yazılmış iadeler ters sırayla iptal edilince kart ilk dağılımına dönmüyor (son taksit 271,43); 2.5.2'de de aynı sınıf, toplam aynı.

## DOĞRULANMADI
- `heldCover`'ın 11 gereksiz eşleşmesinin hangi alt sınıflardan geldiği.
- S4'ün kök nedeni; yalnız üç kodda aynı olduğu ölçüldü.

## DENENMEYEN
- Ekranda karşılıksız çek ve kilit yolu, ekranda devirli dosya (yalnız API'den; süre).
- Yalnız tahsilatın ve iadenin PDF metni; ekstre PDF'inin yalnız açıldığı (200) denetlendi.
- `b1`, `b2`, `b3`, `c2`, `d2`, `g1`, mutant ve ekran koşularının ikinci TZ'si (bulgu iddiası olmadığı için).
- Devri Yenile oturumunda iade girme (Z4), 2.5.2'den gelen devirli dosya, alış iadesi.
- Mutantların iki dosya dışındaki bütün test paketiyle koşusu: 53 dosyalık deneme 280 sn sınırında kesildi (BELİRSİZ), 16 dosyaya indirildi.
- Z1–Z5'in kapsamı istem gereği yeniden koşulmadı.

## Okunan dosyalar
İstem ve girdi dosyası; farkın 8 dosyası; server/routes/{invoices,plans,accounts}.mjs ve server/lib/obligation-queue.mjs (ilgili bölümler); test/mutabakat/{motor,kos}.mjs, test/mutabakat-cekirdek, ks413 / p1b / p1c / p1d / g1 testleri; test/helpers.mjs, test/banka-210-ortak.mjs, test/fixtures/{devir-d4b2-ortak,d4c2-yenile-ortak,devir-d4c1-ortak}.mjs, test/devir-kta-yenile-geri-al; test/e2e/{senaryo-215,senaryo-224,senaryo-g1-kart-253,senaryo-whatsapp-donem-248}.mjs; client/assets/hof-{invoices,accounts,plans,overview,whatsapp}.js (arama).

Kanıt: docs/kanit/2026-12-22/dk-ks413/ (betikler, `cikti/`, `ekran/`). Yeniden koşu: `bash kos.sh <senaryo> [TZ]` (kopyalar kaldırıldı: v = v2.5.2, t = t253-ks413-taban). SÜREN KOŞU: yok.
