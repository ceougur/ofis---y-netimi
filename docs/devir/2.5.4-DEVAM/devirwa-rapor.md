ANA YANIT HAZIR: b65d2bea6 (kod); test ve ekran senaryosunun son hâli 52eb6c93a

# devirwa — rapor (2.5.4, S-C5C-9 = A)
Sonuç: devir UYGULANINCA o şirketin süren / duraklatılmış / Meta Bekletti'de bekleyen toplu WhatsApp gönderimi durur; iletisi gitmeyen kişi yeni gönderimle alır, alan kişi elenir.
İş emrinin 21 kabul hücresinin hepsi test edildi. Koşu sonuçları "Kanıt" bölümünde.

## 1 Değişen davranış (önce → sonra)
| Ekran / uç | Önce | Sonra |
|---|---|---|
| WhatsApp → Gönderimler → iş (002; 40 kişi, 15 gitmiş, 25 sınırda; devir) | Sürüyor; 24 saatlik pencere açılınca 25 kişiye ileti gider | Durduruldu; 15 Meta Kabul Etti, 25 Durduruldu; kendiliğinden 0 ileti; yeni gönderimde 25 kişi |
| Aynı ekran, neden cümlesi | yok | "Durduruldu (Devir): yıl sonu devri uygulandı; gönderilmemiş kişilere gönderilmedi. Gerekirse yeni gönderim başlatın." |
| Yıl Sonu Devri → Ön Denetim, "WhatsApp Gönderimi Durdurulacak" → Neden Önemli | "Devir başlarken bu gönderimler Durduruldu (Devir) olur ve kendiliğinden sürmez; iletisi gitmemiş kişiler almamış sayılır." | "Devir uygulanınca bu gönderimler Durduruldu (Devir) olur ve kendiliğinden sürmez; iletisi gitmemiş kişiler almamış sayılır." |
| Devam Et (defterde devirle durmuş, dosyada hâlâ duraklatılmış iş) | iş sürerdi | 409 "Bu toplu gönderim yıl sonu devrinde durduruldu; sürdürülemez. Gerekirse yeni gönderim başlatın." (kod aynı: whatsapp-batch-moved) |
| 001'in devri | açılışta iş sürer | açılışta Durduruldu (Devir); hazırlık sırasında satırlar ve defter aynen |
| Devir → Devri Geri Al | açık iş Durduruldu (Geri Yükleme) | aynı ad; ek olarak devirden Geri Al'a kadar geçen sürede de ileti gitmez |
| Bakım kipi sürerken açılan şirket | kuyruk hiç toparlanmaz, duraklatılmış iş 'Duraklatıldı' kalır | kip kapanırken bir kez toparlanır |
Değişmeyen: Denetle, duran devir, takası kesilen devir, Devri Yenile, öbür şirketin işi, bitmiş iş, Sonucu Belirsiz kişi.

## 2 Değişen dosyalar
server/lib/whatsapp/defter.mjs · server/lib/whatsapp/queue.mjs · server/app.mjs · server/routes/devir.mjs · server/lib/devir/preflight.mjs · server/lib/devir/plan-reader.mjs (yalnız yorum) ·
test/devir-whatsapp-durma-254.test.mjs (YENİ) · test/e2e/senaryo-devirwa-254.mjs (YENİ) · test/devir-d4c1-whatsapp.test.mjs · test/devir-d3-wa.test.mjs. ALAN DIŞI: yok.

## 3 Madde tablosu (iş emri §3)
| Madde | Yapılan | Test (hücre) | Durum |
|---|---|---|---|
| 1 | Neden `devir:<runId>`; "daha önce gönderildi" sorgusu devirle duranı da durmuş sayar | 5 | tamam |
| 2 | registerDevirRoutes'a `whatsapp` | 1 | tamam |
| 3 | swapPhase: ölçümden sonra, rapordan ve meşgul işareti kalkmadan önce durdurma; hata devri düşürmez | 1, 4, 10, 11 | tamam; defter yazılamama dalı denenmedi |
| 4 | 001: açılışta yalnız gerçekten uygulanan devirde; Yenile hariç | 13, 17, 18, 19, 20 | tamam |
| 5 | `ledgerStopText`; Devam Et, işçi ve açılış toparlaması kullanır | adlar testi, 14, 15, 16 | tamam |
| 6 | Ön denetim cümlesi + iki yorum | 12 (devir-d3-wa), ekran | tamam |
| 7 | Kip kapanırken tek seferlik toparlama | 11a, "madde 7" | tamam; toparlama hatası dalı denenmedi |
| 8 | Yeni durum / düğme / göç / ayar yok | 21 | tamam |

## 4 Eski kodda kırmızının nedeni
İş 'running' / 'paused' kalıyor (beklenen 'stopped', 'devir', neden cümlesi): 1, 6, 7, 11 (iki nokta), 11a, 13-14, 16, 17, 13 (001). Adlar testi: Devam Et eski iletiyi veriyor.
5, 8: ilk koşuda kırmızı YANLIŞ nedendeydi (testin ön koşulu 'Daha Önce Gönderildi' bekliyordu, program 'Zaten Kuyrukta' der); ön koşul düzeltildi, sonra yeniden koşuldu.
Eski kodda da yeşil (değişmemesi gerekenler): 10, 15, 18, "madde 7".
Beklentisi değişen testler (iş emri §6): devir-d4c1-whatsapp (E'nin iletisi 1 → 0; defter `stop:devir:<runId>`), devir-d3-wa (yeni cümle).

## 5 DERS 59 — hangi yanlış kod geçerdi?
| Test | Beklenen | Ayırdığı yanlış yol |
|---|---|---|
| 1-3 | 15 / 25; pencere sonrası 0; sonunda 40 kişide 1'er | hiç durdurmayan (25 ileti); yalnız adı değiştiren; herkese gönderen (15 kişide 2) |
| 5 | Meta Bekletti kişisi 'gönderilecek' | defter listesini unutan ('Daha Önce Gönderildi') |
| 6 | 1 ve 1 ileti | kabul edileni almamış sayan (2) |
| 7 | 'gönderilecek' | belirsiz bırakan |
| 10 | dört duran / deneme yolunda 1'er ileti | bakım kipine girişte durduran (0) |
| 16 | ilk iş Devir, ikinci Geri Yükleme; önceki devrin nedeni Devir | yalnız "devir" sözcüğüne ya da yalnız son devre bakan |
| 18 / 13 (001) | 1 ileti | uygulanmayan hazırlıkta / Yenile'de durduran (0) |

## 6 Mutantlar (9 / 9 yakalandı)
| Mutant | Düşen test |
|---|---|
| m1 defter listesinde devir yok | 5, 8 |
| m2 dosyanın devrine bakmaz | adlar, 15, 16, 17-20 |
| m3 yalnız son devre bakar | 16 |
| m4 001 Yenile'de de durdurur | 13 (001) |
| m5 kip çıkışında toparlamaz | 11a |
| m6 her kip çıkışında toparlar | madde 7 |
| m7 uygulanamayan hazırlıkta durdurur | 18 |
| m8 takastan önce durdurur | 10 |
| m9 bütün şirketleri durdurur | 1-4 |

## 7 Ekran (hücre 12 ve 21)
Senaryo 002'de baştan sona yürür: 3 kişilik ekstre (1 gider, 2 sınırda) → Yıl Sonu Devri → Gönderimler → iş ayrıntısı → Yeni Gönderim → Gönder (2 Kişi) → 3 kişide 1'er ileti.
Baktığım görüntüler: 02-on-denetim, 05-is-ayrintisi, 06-yeni-gonderim (UTC koşusu). Öbür dördü üretildi, bakılmadı. CI listesine eklenecek: test/e2e/senaryo-devirwa-254.mjs.

## 8 KOMŞU LİSTESİ
Koştuğum (iş emri §7 + tarayıcılar) "Kanıt"ta. `git grep` ile çıkan, KOŞMADIKLARIM (ana oturum): devir-d4a3-takas, devir-d4a6-iletiler, devir-d4a7-bekleyen-sinifi, devir-d4b1-durma, devir-d4b2-dosya,
devir-d4c2-geri-al-sayim, devir-d4c3-yaris, devir-d4c4-neden, devir-p3a-rapor-253, kta2-devir-denetimi-ileti-252, son-mm1-yenile-durma, whatsapp-b3-goc-249, whatsapp-dk4-yeniden-dene, whatsapp-dk6-saat-kaymasi,
whatsapp-dk8-h-ozel-aralik, whatsapp-dk8-i-tasinan, whatsapp-dk8-iki-bekletti, whatsapp-dk9-acilis-gunu, whatsapp-dk9-m-kanca-tasinan, whatsapp-dk10-son3-ozel, whatsapp-dk13-arka-plan-kilit,
whatsapp-onizleme-olcek (sorgu planı), whatsapp-q1, -q2, -q4, -q5, whatsapp-t2-1, whatsapp-t2dk-d1, whatsapp-t2dk2-d1, whatsapp-tur2-bildirim-yolu-250, whatsapp-tur2-kvkk-250, whatsapp-u5, whatsapp-w9-kanca.
e2e: senaryo-d5t3-bekleme, senaryo-kta2-ileti-252, senaryo-p3a-devir-253, senaryo-tarih-248, senaryo-whatsapp-gonder-248.

## 9 Sorular ve sonraya kalanlar
KULLANICIYA SORULMALI: yok. BAŞ MİMAR KARARI GEREKİYOR: yok. İŞ EMRİ EKSİK: yok.
SONRAKİ SÜRÜME: iş ayrıntısında "Durduruldu: Durduruldu (Devir): …" diye söz iki kez yazılıyor (Geri Yükleme'de de aynı kalıp; istemci önek ekliyor).

## 10 DENENMEYEN / DOĞRULANMADI
- Windows ve Node 24 (yalnız Linux, Node 22). Tam `npm test`, e2e yığını, kâhin karşılaştırması, büyük veride hız: ana oturum.
- Defter yazılamadığında devrin tamam kalması ve kip çıkışında toparlama hatasının yutulması: kodda var, testi yok.
- 001 ekrandan yürütülmedi (yalnız API + gerçek kapat / aç). İş emri §9'daki bilinen sınırlar denenmedi.
- Eski sürümün (2.5.3) gerçek verisiyle denenmedi; veri bu sürümün API'sinden üretildi.

## 11 Kanıt (docs/kanit/2026-12-22/devirwa-*; Linux, Node 22; her satır gerçek çıkış kodu ve sayı)
| Koşu | Kod | Sonuç |
|---|---|---|
| son-utc / son-ist (yeni testin son hâli) | 8764cf95b (kod b65d2bea6 ile aynı) | çıkış 0 · 16/16 · iki TZ |
| son-eski (aynı test, taban 0643dcaa1) | eski | çıkış 1 · 4/16; 12 kırmızının nedeni okundu (§4) |
| yeni-utc / yeni-ist (yeni test + devir-d4c1-whatsapp + devir-d3-wa) | b65d2bea6 | çıkış 0 · 22/22 · iki TZ |
| eski-ist (aynı üç dosya) | eski | çıkış 1 · 7/22 |
| komsu-wa (iş emri §7'nin WhatsApp testleri + 5 tarayıcı) | b65d2bea6 | çıkış 0 · 270/270 |
| komsu-devir (iş emri §7'nin devir testleri + şema kapısı) | b65d2bea6 | çıkış 0 · 146/146 |
| tarayici (yeni ekran senaryosu eklendikten sonra 5 tarayıcı) | 8764cf95b | çıkış 0 · 78/78 |
| ekran-utc / ekran-ist | dc2bce777 / 52eb6c93a | çıkış 0 · 15/15 ve 16/16 (ikincide "program dışına istek yok" denetimi eklendi) |
| m1–m9 (mutant betiği devirwa-mutant.py.txt) | 52eb6c93a + mutant | dokuzu da çıkış 1 |
Not: son-utc / son-ist / son-eski ilk denemede yer bulunamadığı için KOŞULMADI (çıkış 75); sonradan tek sırada koşuldu.
Komşu testler ve üç dosyalık koşu, sonradan yalnız test dosyalarının değiştiği b65d2bea6'da koştu; sunucu kodu o commit'ten beri aynı.
