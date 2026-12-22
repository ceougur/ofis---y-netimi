ANA YANIT HAZIR: 161a6b5f2 (14:20 UTC)

# 2.5.4 `devir` paketi — yazan ajanın raporu (22.12.2026)

Taban t254-taban (0643dcaa1). İş emri docs/devir/2.5.4-DEVAM/devir-girdi.md. Yedek dal `claude/ajan-254-devir`. Devir hesabı, para satırı, kilit / dondurma kuralı ve göç DEĞİŞMEDİ.

## 1. Değişen davranış (önce → sonra)

### 1.1 Adım cümleleri (DEVİR NEDEN DURDU) — P = "Yıl Sonu Devri'ne dönüp Ön Denetim adımında Yeniden Denetle'ye basın"
| Nerede çıkar | Önce | Sonra |
|---|---|---|
| Ön Denetim nedenlerinin son adımı (preflight RESTART) | Yıl Sonu Devri'ne dönüp Ön İzleme'yi yeniden başlatın | P |
| Kilitli dönemin defteri nedenleri (3 yer) | Dondurma bitince Ön İzleme'yi yeniden başlatın | Dondurma bitince Ön Denetim adımında Yeniden Denetle'ye basın |
| Plan sorunu nedenleri | Düzeltmeden sonra Ön İzleme'yi yeniden başlatın | Düzeltmeden sonra Ön Denetim adımında Yeniden Denetle'ye basın |
| Uygulama iletileri (iletiler 234, 509) | Yıl Sonu Devri'nde Ön İzleme'yi yeniden başlatın | P |
| Ön izlemesiz başlatma (254) | Yıl Sonu Devri'nde Ön İzleme'yi başlatın | P |
| Özet ve bayat / bulunamayan ön izleme (iletiler 200, 215, 262, 352; routes/devir 425, 436) | Ön İzleme'yi yeniden başlatın | P |
| iletiler 316, 319 | Ön İzleme'yi yeniden başlatıp devri yeniden deneyin | Ön Denetim adımında Yeniden Denetle'ye basıp devri yeniden deneyin |
| Atanmamış banka hareketi (391) | Ön İzleme'yi yeniden başlatın ve devri yeniden onaylayın | Ön Denetim adımında Yeniden Denetle'ye basın ve devri yeniden onaylayın |
| POS bekleyen (430) | Sonra Ön İzleme'yi yeniden başlatın ve devri yeniden onaylayın | Sonra Ön Denetim adımında Yeniden Denetle'ye basın ve devri yeniden onaylayın |
| iletiler 444 | Sonra Ön İzleme'yi yeniden başlatıp devri yeniden onaylayın | Sonra Ön Denetim adımında Yeniden Denetle'ye basıp devri yeniden onaylayın |
| Devri Yenile oturumunda aynı adımlar (yenileAdimi) | (yeni cümle tanınmazdı) | "Düzeltme oturumunda Bitir'e yeniden basın" / "Dondurma bitince düzeltme oturumunda Bitir'e yeniden basın" / "Sonra düzeltme oturumunda Bitir'e yeniden basın"; saklı kayıtlardaki eski sözler aynı sonucu verir |
| Yeniden başlatma bekleniyor, bekleyen iş Devri Geri Al | Açılışta Yıl Sonu Devri'nde sonucu ve Devir Raporu'nu kontrol edin | Açılışta Yıl Sonu Devri'nde geri almanın sonucunu kontrol edin |
| Düzeltme oturumunda kilitli fatura, Düzenle / Sil nedeni | Düzenlemek (Silmek) için dönem kilidi açılmalı. | Düzenlemek (Silmek) için bu oturumun üstündeki şeritte Dönem Kilidi'ni geriye alın. (çalışma yılında eski cümle aynen) |
| YENİ: Geri Almanın Sonucu Okunamadı | — | "2026 yılının devrini geri alma işinin sonucu okunamadı (program yeniden başlamış olabilir)" + neden, üç adım, Nereye: Yıl Sonu Devri |

### 1.2 Devir Raporu (ekran = PDF = Excel)
- Kapanış satırının adı "… — Kapanış Öncesi / Sonrası" → "… — Kapanış Öncesi / Kapanış Sonrası / Kapanış Tutarı"; saklı eski raporlar okunurken aynı ad (dosya yazılmaz). Sayılar aynen: satış 10.000, gider 4.000 → 602 −10.000 / 0 / −10.000; 770 4.000 / 0 / 4.000; 590 0 / −6.000 / 6.000.
- Özet Not "590 / 591 vergi öncesi dönem sonucudur." → "Kâr / zarar vergi öncesidir."
- Bütün rapor PDF'leri: özet kutusunda 7 puntoda da sığmayan değer "…" ile kesilmez, ikinci satıra iner; böyle değer yoksa çizim aynı.

### 1.3 Devri Geri Al
- Pencere: "Devir geri alındı." yalnız sonuç şirketin dosyasından okununca. 001'de program kendiliğinden başlayamıyorsa "Devri geri alma hazırlandı. Programı kapatıp yeniden açın; …" (önce: iş bitince "Devir geri alındı." yazıyordu). Yarıda kesilen / açılışta uygulanamayan geri alma nedeniyle yazılır.
- Yıl Sonu Devri › Durum: seçili şirketin son geri alması ("2026 yılının devri … tarihinde geri alındı; …" ya da "Son Devri Geri Alma Uygulanamadı" kartı). Yeniden devir, yenileme, şirket sıfırlama ve yedekten geri yüklemeden sonra görünmez.
- Yeni uç GET /api/admin/devir/geri-al/sonuc (yetki system.manage).

### 1.4 Ekran
- Onay adımında sayfa yenilenince şirket kodu kutusu dolu gelir.
- 'Nereye' (Yönetim dışında): yeni sekmede açılır, sayfa yerinde kalır; oturumda oturumun adresiyle; yetkisiz kullanıcıda ve kapanmış oturumda düz yazı (önce: düzeltme oturumunun penceresi dışında tıklanınca bir şey olmuyordu; orada aynı sekmeyi Yönetim'e götürüyordu).
- Dönem Kilidi (Yönetim › Sistem ve oturum penceresi): süre 30 sn → 3 dk; "Kilit uygulanıyor… / Kilit kaldırılıyor… Büyük dosyada bir dakikayı bulabilir; bu sırada program geç yanıt verebilir. Pencereyi kapatsanız da işlem sürer."; üç denetim kapalı, ikinci istek gitmez; ret yazılan günü silmez; yanıt gelmezse gün sunucudan okunur ("Sunucudan yanıt alınamadı; …" / "Kilit durumu okunamadı; …"); Mutabakat Testi beklenmez.

## 2. Değişen dosyalar
server/lib/devir/{iletiler,preflight,report}.mjs, server/routes/devir.mjs, server/lib/company-backups.mjs, server/lib/report-pdf.mjs, server/lib/period.mjs, server/routes/invoices.mjs (iki cümle), client/assets/{hof-core,hof-devir,admin}.js.
Yeni testler: test/devir-metin-254.test.mjs, test/devir-geri-al-sonuc-254.test.mjs, test/e2e/senaryo-devir-254.mjs, test/e2e/senaryo-kilit-bekleme-254.mjs.
Beklentisi değişen: iş emri §6'daki 14 dosya (yalnız adım cümlesi) + LİSTEDE OLMAYAN iki dosya: test/devir-dz1-253.test.mjs (saklı raporda Kapanış adı — 3.3-2 gereği), test/e2e/senaryo-msux-253.mjs ('Nereye' yeni sekmede — 3.6-2 gereği).

## 3. Madde tablosu
| Madde | Durum | Test |
|---|---|---|
| 3.1 tek düğme adı | yapıldı | devir-metin-254 (3; 2 ve 16), senaryo-devir-254 (16) |
| 3.2 yenileAdimi | yapıldı | devir-metin-254 (4: yeni 6 + eski 4 + ilgisiz 1 cümle) |
| 3.3 rapor / PDF | yapıldı | devir-metin-254 (5–8) |
| 3.4 geri almanın sonucu | yapıldı | devir-geri-al-sonuc-254 (9–14b), senaryo-devir-254 (9–13, 14a) |
| 3.5 onay kutusu | yapıldı | senaryo-devir-254 (15) |
| 3.6 Nereye | yapıldı | senaryo-devir-254 (17), senaryo-msux-253 |
| 3.7 kilit beklemesi | yapıldı | senaryo-kilit-bekleme-254 (18–24) |
| 3.8 oturumda fatura nedeni | yapıldı | devir-metin-254 (25) |

## 4. Kırmızı → yeşil
- Birim (devir-metin-254 + devir-geri-al-sonuc-254): eski kod (0643dcaa1) 25 testin 19'u KIRMIZI, 6'sı yeşil (4 eski kalıp + 1 ilgisiz cümle + hücre 8: eşdeğerlik testleri, eskide yeşil olmaları beklenir). Nedenler: eski cümle; `sonuc` ucu yok (404 "İstenen devri geri alma işi bulunamadı"); Kapanış adı eski; PDF'te "Borç ve Alacak Ayrı Ayrı Devre…"; oturumda "dönem kilidi açılmalı". Yeni kod 25/25, TZ=UTC ve Europe/Istanbul.
- senaryo-devir-254: eski kod 3 kırmızı (15 kutu boş, 16 eski cümle, 9 Durum satırı yok → bekleme doldu; sonraki adımlar eski kodda KOŞULMADI). Yeni kod 24/24.
- senaryo-kilit-bekleme-254: eski kod 3 kırmızı (18: yazı yok, denetimler açık; aynı kilit için 2 istek; bekleme doldu; 19–24 eski kodda KOŞULMADI). Yeni kod 28/28.

## 5. Ders 59
| Hücre | Beklenen | Ayırt ettiği yanlış yol |
|---|---|---|
| 5 | 602 −10.000/0/−10.000; 770 4.000/0/4.000; 590 0/−6.000/6.000; Net Kâr 6.000/6.000/0 | işareti ya da sütunu değiştiren (üç sütun üç ayrı değer) |
| 6 | saklı raporda 9 Kapanış satırı yeni adla, tutarlar ve girdi aynı | saklıyı yazan / çevirmeyen |
| 8 | 4 çizim parmak izi 2.5.3'ün koduyla ölçülen değer | kutuyu herkese yükselten, küçülme yolunu bozan |
| 9 / 14b | 002'de satır var 001'de yok; 002 sıfırlanınca 001'inki durur | yalnız 001'e bakan; izi şirkete göre süzmeyen |
| 10 / 11 / 12 / 14a | uygulanamadi (kesinti) / bekliyor / uygulanamadi (açılış) / Diskte Yer Yok | iş bitti, 404 ya da yeniden başladı = geri alındı diyen; nedeni ezen |
| 18 / 24 | 1 istek | çift gönderen, durumu pencerede tutan |
| 21 | yeni / yeni / eski + yazı / okunamadı | kopmayı 'olmadı' ya da 'oldu' sayan |
| 22 | 31,5. sn'de bekleme | 30 sn sınırını bırakan |

## 6. Mutant (7 / 7 yakalandı)
ok:false iz "tamam" sayılır → 10, 12 · sıfırlama izi şirkete göre süzülmez → 14b · eski tam cümle tanınmaz → 4 · kutu herkese yükselir → 8 · durmuş iş "bilinmiyor" → 14a · geri yüklemede iz silinmez → 13 · bekleyen yeniden başlatma "tamam" → 11. Ekran koduna mutant uygulanmadı.

## 7. Koşulan
- Beklentisi değişenler + yeni testler (17 dosya): 183/183, iki TZ. Komşu (001 yenile, P3a rapor, yazım düzeni, kilit iletileri, D4b2 ileti): 31/31.
- devir-d4c1-*, d4c2-*, d5*, yedek-220*, sema-kapisi-bs7, banka-210-altin, bulgu-223, cheques-overview, tablo-raporlari-u3-244, dz1, yazim-duzeni, lisans-servisi, platform, ci-kapi-listesi, kanit-araci: 467/468; tek kırmızı devir-d4c1-ileti'nin katalog testi (yeni neden listede yoktu) → beklenti eklendi, son koşuda yeşil.
- Ekran: senaryo-devir-254 24/24 ve senaryo-kilit-bekleme-254 28/28 (TZ=UTC ve Europe/Istanbul); TZ=UTC: msux-253 18/18, d5-devir-252 76/76, d5t2-yenile 75/75, d5t3-001 72/72, d5t3-b5 28/28, d5t3-bekleme 21/21, 213 64/64, 224 69/69, donem-kilidi-ilerleme-250 39/39. d5t3-v251 BAŞLAMADI (çıkış 2: v2.5.1 kopyası, D5_V251, verilmedi).

## 8. KOMŞU LİSTESİ (ana oturum; `git grep -l`, test/)
- lastUndo / geri-al sonucu: devir-d4c1-geri-al(-yollar), devir-d4c1-kesinti, devir-d4c2-d5-girdileri, senaryo-d5-devir-252, senaryo-d5t2-yenile (koşuldu).
- yeniden-baslatma-bekliyor: devir-d4c3-001-yenile, devir-p3a-rapor-253, devir-d5t2/d5t3-saf, senaryo-d5t3-001 (koşuldu); devir-d4c3-v251 (KOŞULMADI).
- prepareRestoreFile / backups/restore (koşulmayanlardan başlıcaları): guvenilirlik-221-*, geri-yukleme-uyari-244, devir-d2-yedek-250, devir-d4c3-g, donmus-defter-yasam-250, fis-defteri-yasam-250, whatsapp-*-248/249/250, createapp-acilis-geri-alma-249, sheets-yedek.
- period-lock ucunu ekrandan kullanan, KOŞULMAYAN e2e: gg243-banka-kart-aciklama, gg244-numara-tarih-onay, senaryo-226, senaryo-acilis-eslestirme-250, senaryo-acilis-olabilir-250, senaryo-banka-210, senaryo-c7b-kabul-250, senaryo-d5t2-v251, senaryo-g1-kart-253, senaryo-kdv-kayitsiz-atlama-252, senaryo-kilit3-takvim-252, senaryo-kilit4b3-252, senaryo-tablodan-aktar.
- reportPdf / tablePdf: bulgu-223, tablo-raporlari-u3-244 (koşuldu); bütün rapor PDF'leri aynı yazıcıyı kullanır.

## 9. Ekran görüntüleri (docs/kanit/2026-12-22/devir-ekran-*.png; bakıldı)
Onay kutusu, bayat kart, disk dolu, geri alındı, Durum satırı, yarıda kesildi, hazırlandı, bakım penceresi (yönetici düğme / personel düz yazı), oturumda Fatura yeni sekmede, kapanmış oturum, kilit uygulanıyor, belirsiz, oturum penceresi. Bakarken düzeltilen: oturum penceresindeki belirsiz yazısı sağa yaslı kırmızıydı → uyarı kutusu; geri alma nedeni üstünde "Devri Durduran Nedenler 1" başlığı vardı → yalnız ileti kartı (durmuş işte bugünkü görünüm aynen).

## 10. KULLANICIYA SORULMALI
Yok.
## 11. BAŞ MİMAR KARARI GEREKİYOR
Yok. Yorumlarım (değerlendirilsin): (a) kilit reddinde yazılan gün `ledger-cleanup-running` için de korunur; (b) belirsiz yazısı dondurma yoklamasında yalnız kilit günü değişince silinir, yoksa yarım saniyede kaybolurdu; (c) oturum kapanınca açık pencerelerdeki 'Nereye' düğmeleri de düz yazıya çevrilir.
## 12. CI LİSTESİNE EKLENECEK
test/e2e/senaryo-devir-254.mjs (36 sn), test/e2e/senaryo-kilit-bekleme-254.mjs (112 sn; içinde bilerek 33 sn bekleme ve okuma aralıkları var). Birim testleri: test/devir-metin-254.test.mjs, test/devir-geri-al-sonuc-254.test.mjs.
## 13. SONRAKİ SÜRÜME
- iletiler.mjs ve preflight.mjs'te yorum satırlarında eski 'Ön İzleme'yi yeniden başlatın' sözü duruyor (kullanıcı görmez).
- Bakım penceresinin kartında başlık yerine "Devri Durduran Neden" yazıyor (önceden var; geri alma beklerken de).
- Kapanmış oturum penceresinin ardında kalan Dönem Kilidi penceresinde Kilitle düğmesi açık görünür (ekran görüntüsünde; basılışı denenmedi).
## 14. DENENMEYEN / DOĞRULANMADI
- İş emri §6 listesindeki şu ekran senaryoları KOŞULMADI (ana oturumun 'kapsam daraltma' bildirimi; birleşik ağaçta ana oturum ve CI koşacak): senaryo-kilit-iletileri-253, senaryo-kilit-kural-farki-251, senaryo-kilit4a-252, senaryo-kilit4b1-252, senaryo-kilit4b2-252, senaryo-p3a-devir-253; senaryo-d5t3-v251 ön koşulu eksik olduğu için başlamadı. Bunların çoğu değişen Dönem Kilidi kartını kullanır: birleşimde önce bunlar koşulmalı.
- Tam npm test, kâhin, gerçek veri, hız ölçümü, Windows: koşulmadı (ana oturum / CI). Eski kodda ekran senaryolarının ilk beklemeden sonraki adımları. Dondurma sürerken kaldırma (19) gerçek büyük dosyada değil, dondurma görünümü zorlanarak denendi. "bilinmiyor" penceresi ekranda üretilmedi (yalnız uç, hücre 14). Sıfırlama ve geri yüklemeden sonra satırın gizlenmesi yalnız API'den; ekranda yeniden devir denendi.
- Kapanmış oturumun ardındaki Kilitle basılışı denenmedi.
- Süresi dolup durdurulan bir arka plan komutum oldu (sırada bekleyen DZ1 koşusu, KOŞULMADI); DZ1 sonradan ayrı koşuldu, yeşil.

## 15. Commit'ler ve kanıt
Kod: 896299ac6, 9453b45 ve sonrası; son kod commit'i f4d84a3 (yedek dal `claude/ajan-254-devir`; ucu bu raporun ve 'Kanıt:' commit'inin üstünde). Kanıt: docs/kanit/2026-12-22/devir-*; mutant çıktısı devir-mutant.log (özeti kanit aracınca tanınmaz, çıkış 1; satırları okunur). devir-e2e-devir / -kilit kayıtları son koşunundur, önceki kırmızı ara koşular (senaryonun kendi hataları) üzerine yazıldı.
