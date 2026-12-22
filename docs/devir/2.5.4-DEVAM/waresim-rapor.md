# RAPOR — waresim (2.5.4, MI-2)

ANA YANIT HAZIR: 74c8d477f (13:59 UTC)

SÜREN KOŞU: yok. Kod ve testlerin son commit'i 74c8d477f; sonrası yalnız kanıt ve belge.

## 1. Kullanıcının gördüğü değişiklikler (önce → sonra)
| Ekran | Önce | Sonra |
|---|---|---|
| Kayıt kartı, Belgeler listesi | satırda seçim yok | her satırın başında tik; resim tikliyken başlıkta "3 Resim Seçili" ve 'Seçimi Temizle' |
| Kayıt kartı, WhatsApp düğmesi | hep "WhatsApp", kişinin sohbetini açar | resim tikliyken "WhatsApp (3 Resim)" ve 'WhatsApp İçin Hazırla' penceresi; tikli resim yoksa (yalnız PDF tikliyken de) eskisi gibi |
| 'Belgeler' (Yan Yana Gör) | İndir, Yazdır; seçim pencereyle birlikte unutulur | sağda 'WhatsApp'; seçim kartla ortak ve pencere kapanınca durur; yalnız PDF seçiliyken düğme pasif, nedeni yazılı |
| YENİ 'WhatsApp İçin Hazırla' | yok | giden görselin kendisi, 'Ekranı Doldur', Kart Bilgileri, 'WhatsApp İçin Kopyala', 'Kime?', 'Karttaki Numaralar', 'WhatsApp'ta Aç' |
| Fiyat | kartta "4750000" | görselde ve pencerede tablodaki gibi "4.750.000,00" (kartın kendisi değişmedi) |

Kart değişince ve sayfa yenilenince seçim boşalır. İşaretlenen alanlar kişi + tablo + şirket başına hatırlanır; hiçbir alan kendiliğinden işaretli gelmez.

## 2. Değişen dosyalar
YENİ: client/assets/hof-doc-share.js, test/wa-resim-254.test.mjs, test/fixtures/wa-resim-dizgi-254.mjs, test/e2e/senaryo-wa-resim-254.mjs.
DEĞİŞEN: client/assets/hof-documents.js, client/assets/hof-workspace.js, client/assets/hof-ui.css, client/index.html, server/lib/http.mjs, server/lib/static.mjs, server/lib/license.mjs, server/routes/documents.mjs.
ALAN DIŞI: yok. Göç, iz, canlı olay, yeni yetki yok. Derlenmiş pakete, `extractPhones`, `openWhatsApp`, `waNumber`, `HTML_CSP`, `KEEP_SETTINGS`'e dokunulmadı.

## 3. Madde tablosu
B = test/wa-resim-254.test.mjs, E = test/e2e/senaryo-wa-resim-254.mjs.
| Madde | Test (hücre) | Durum |
|---|---|---|
| 3.1 güvenlik satırı yalnız ana sayfada | B; E 21 | yapıldı |
| 3.2 ortak seçim, kart kutuları, başlık | E 1, 7, 8, 12, 19 | yapıldı |
| 3.3 kart düğmesi | E 1, 7, 8 | yapıldı |
| 3.4 'Belgeler' düğmesi | E 7, 8, 22 | yapıldı |
| 3.5 pencere | E 1, 3, 4, 14 | yapıldı |
| 3.6 hazırlama (a-k) | E 1, 3, 6, 9-12, uzun değer; B dizgi | yapıldı |
| 3.7 kopyalama, 3.8 'WhatsApp'ta Aç' | E 1, 2, 4, 5 | yapıldı |
| 3.9 kart bilgileri, uçlar, hatırlama | B (15, 17, 20, 400'ler, eşlik); E 13-16, 18 | yapıldı |
| 3.10 numaralar | B tablo; E 4, 19 | yapıldı |
| 3.11 görünüm | E 1 (1366×900'de iki düğme görünür), dar ekran | yapıldı |

## 4. İş emrinin susup kodda seçilen yerler (değerlendirilsin)
1. İŞ EMRİ EKSİK — "3+1 0500 111 22 33": `+` işaretinin hemen önünde rakam varsa ülke kodu sayılmadı. Sayılsaydı numara 105001112233 (başkasının numarası) olurdu. `tablo` paketindeki aynı kurala da gerekir; ona bakılmadı.
2. İŞ EMRİ EKSİK — 5 ile başlayan on haneli yabancı numara (Küba): düğme kutuya "+5350011122" yazsaydı kutu onu, iş emrindeki 90'ı unutulmuş kuralıyla, 905350011122 diye okurdu. Düğme "+53 50011122" yazar.
3. Yabancı numara sekiz haneden sonra tam bir yerel numara, iki boşluk, satır sonu ya da " - " gelince biter; 15 haneyi aşan dizi düğme olmaz (kesip tahmin edilmez).
4. Görsel tarayıcıda üretilemezse (toBlob boş dönerse) yazı iş emrinde yoktu: "Görsel hazırlanamadı. Pencereyi kapatıp yeniden açın."
5. Pencere açıkken arkadaki kart başka karta dönerse (kayıt silindi) pencere kapanır: bilgiler artık o kartın değildir.
6. İki kez hızlı basış tek işlem sayılır (iki sekme açılmaz).
7. Kart alanları, saklı işaretler okunana kadar kapalıdır; yoksa erken tik eski işaretleri ezerdi.

## 5. Koşular (docs/kanit/2026-12-22/waresim-*)
| Koşu | Yeni kod | Eski kod (t254-taban, 0643dcaa1) |
|---|---|---|
| birim, TZ=UTC ve Europe/Istanbul | 12/12 ve 12/12 | 0/12 (12 testlik son hâl tek saat diliminde; 11 testlik hâl iki saat diliminde 0/11) |
| ekran senaryosu, TZ=UTC ve Europe/Istanbul | 115/115 ve 115/115 (65,5 sn) | 5/21, 16 kırmızı |
| 13 komşu test dosyası | 158/158 | koşulmadı |
| npm run check | 1783/1783 | koşulmadı |

Eski koddaki kırmızının nedeni: satırda seçim kutusu yok, pencere yok, uçlar 404, `frame-src` yok, salt okunurda kayıt 403, hof-doc-share.js yok. Ekran senaryosunda ilk neden seçim kutusunun olmaması, sonraki kırmızıların çoğu bunun zinciridir.
Komşu dosyalar: static, documents, license, baslarken-244, mobil-247, whatsapp-213, tablo-hucre-bicim, form-izolasyon, yazim-duzeni, lisans-servisi-izolasyonu, platform-tasinabilirlik, ci-kapi-listesi, kanit-araci. Hiçbirinin beklentisi değişmedi.
İlk ekran koşusunda 9 kırmızı vardı (91/100); hepsi senaryonun kendi kusuruydu (yuvarlama, not alanının adı, zaten tikli belge ve bunların zinciri), ürün kodu bu yüzden değişmedi. Birim testi ise gerçek bir hata buldu: Küba numarası (bölüm 4, madde 2).

## 6. Mutantlar: 10 / 10 yakalandı
| Mutant | Düşen | İlk neden |
|---|---|---|
| u1 `+` önünde rakama bakmaz | birim 1 | "3+1 0500 111 22 33" |
| u2 bitişik rakama bakmaz | birim 1 | "15001112233" |
| u3 Küba yazılışı bitişik | birim 1 | 'Kime?' kutusu |
| u4 güvenlik satırı her sayfada | birim 1 | /admin.html |
| u5 anahtarda kullanıcı yok | birim 1 | "başka kullanıcı" |
| u6 anahtar korunan önekte | birim 1 | Tümünü Sıfırla silmiyor |
| u7 salt okunur istisnası geniş | birim 1 | .../fields/x açık |
| e1 tıklama sırası | ekran 3 | resimler 4, 1, 2 dizildi |
| e2 düğmeler geç pasif | ekran 2 | [false,false], beklenen [true,true] |
| e3 eskimiş hazırlık atılmaz | ekran 8 | hücre 6'da kopyalama tamamlanmadı (zaman aşımı); kalan kırmızılar zincirleme |

KOŞULMADI (betikte yazılı): e4 kopya sonucuna bakmayan, e5 'self'siz güvenlik satırı, e6 görünen sekme adıyla saklama, e7 adlı sekme, e8 kart değişince seçim boşalmaz. Bu beşi için testin dişi mutantla gösterilmedi.

## 7. Hangi yanlış kod bu testi geçerdi? (ders 59)
| Veri | Ayırdığı yanlış |
|---|---|
| tik sırası 4, 1, 2; her resmin rengi farklı | tıklama sırası / belge sırası (e1) |
| 1600×900 ve farklı oranlı resimler | kırpma payı, ortalama, boşluk bırakma |
| 4.000 rastgele karışım, onaylı dosyayla birebir | dizgide herhangi bir sapma |
| EXIF yön 6, iki renkli jpg | yönü yok sayan çizim |
| fiyat 4750000 → 4.750.000,00; depozito 25000 olduğu gibi | bütün sayıları biçimleyen ya da hiçbirini biçimlemeyen kod |
| iki kullanıcı, iki tablo, iki şirket | eksik anahtar (u5) |

## 8. Komşu listesi (git grep; ana oturum / CI koşar)
- Belgeler, seçim: test/form-izolasyon; e2e run, senaryo-211, 212, 214, 221, 225-uyari, banka-210-temel, banka-210, is-akisi-248, whatsapp-donem-248, whatsapp-gonder-248.
- Güvenlik satırı: test/static, documents, mobil-247, kapi-247, whatsapp-w7-bagla-248, whatsapp-w7-tasinma-248; e2e senaryo-whatsapp-ayar-248.
- Salt okunur: test/baslarken-244, license.
- wa.me: test/whatsapp-213, mi2-tek-numara-251, p1f-whatsapp-gecikmis-253, whatsapp-elle-alici-249, whatsapp-w2-veri-248, w3-ekstre-248, w3-saklama-250, w4-gonderim-248; e2e senaryo-213, cari-243, whatsapp.
- Ayarların sıfırlanması: test/defter-turu-c4, guvenilirlik-221-bulgular, whatsapp-w1-baglanti; e2e senaryo-225.
- Çerçeve açan yollar: hof-documents.js:381, 448, 514; hof-invoices.js:3711; hof-reports.js:157.

## 9. Bakılan ekran görüntüleri
Kart (3 tikli), pencere, Belgeler penceresi, girmeyenler, bilgili, uzun bilgi, ofis ağı, dar ekran, PDF önizleme, yalnız PDF. Beşi docs/kanit/2026-12-22/waresim-*.png. 'Ekranı Doldur' açıklamasının hizası görüntüde kayık görüldü ve düzeltildi. PDF önizlemesi görüntüde boş: sınama dosyası 193 baytlık boş PDF ve başsız tarayıcı; yalnız çerçevenin açıldığı ve güvenlik satırının engellemediği görüldü, PDF içeriği görülmedi.

## 10. DENENMEYEN / DOĞRULANMADI
- Gerçek WhatsApp Web / masaüstüne yapıştırma ve gerçek Edge / Chrome. Yapıştırma, sınama sayfasına Ctrl+V ile görüldü; wa.me açılışı sahte yanıtla.
- Windows ve CI. Tam npm test, run.mjs ve senaryo-211 (ana oturumun kararıyla bu paketten çıkarıldı). Bölüm 8'in burada koşulmayanları.
- Güvenlik satırı değiştikten sonra belge yazdırma, fatura ve rapor yazdırma çerçeveleri elle denenmedi. Bunlar srcdoc çerçeveleridir.
- Koşulmayan beş mutant (bölüm 6).

## 11. Kararlar ve sonraki işler
- KULLANICIYA SORULMALI: yok. BAŞ MİMAR KARARI GEREKİYOR: yok; bölüm 4'teki yedi yorum değerlendirilmeli.
- SONRAKİ SÜRÜME: "+44 (0)20 ..." yazılışında parantez içindeki 0 düşürülmez.
- SONRAKİ SÜRÜME: ağ hatasıyla okunamayan resim de "açılamadı (dosya bozuk olabilir)" yazısını alır.
- CI LİSTESİNE EKLENECEK: test/e2e/senaryo-wa-resim-254.mjs (yaklaşık 65 sn). Bu sürüm yayımlanırken kılavuza da konu eklenmeli; kılavuz bu pakette yasaktı.

## 12. Commit'ler (yedek dalı claude/ajan-254-waresim)
4b96563db, 09960c53d, b4245e98e, 74c8d477f (kod ve test); 23591a4c8, ae82e00d4, ad8102c00, 21303957b ve bu raporun commit'i (kanıt ve belge).
