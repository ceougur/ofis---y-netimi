# RAPOR — waresim (2.5.4, MI-2)

ANA YANIT HAZIR: 74c8d477f (13:59 UTC)

SÜREN KOŞU: `komsu` (birim iki saat dilimi + komşu testler + sözdizimi), `ekran` (iki saat dilimi + eski kod kırmızısı), `mutant` — ortak koşu yeri sırasında. Betikler docs/kanit/2026-12-22/waresim-araclar/ (kopmada oradan yeniden başlatılır: `bash toplu.sh komsu|ekran|mutant`). run.mjs ve senaryo-211 KAPSAM DIŞI bırakıldı (ana oturum / CI koşacak).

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
