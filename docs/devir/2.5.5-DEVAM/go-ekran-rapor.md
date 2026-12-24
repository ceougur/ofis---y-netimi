# go-ekran — RAPOR (2.5.5)
ANA YANIT HAZIR: 9314c3ea0 (02:12 UTC) — SIRA 1–6 · SIRA 7: a6c9c0037 + 97476a2ad.
SONUÇ: iş emrinin 3.1–3.12 maddeleri yazıldı. Ekran yalnız SAHTE sunucu yanıtıyla (sözleşme §10) denendi; gerçek `go-sunucu` ile uçtan uca deneme YAPILMADI.

## Değişen davranış (önce → sonra)
| Ekran | Önce | Sonra |
|---|---|---|
| Cari › Ödeme (Tedarikçi, Diğer) | yalnız ödeme; 9.000 kira cariyi 9.000 borçlu bırakır | "Gider Ödemesi (Karşılığını da Yaz)", Gider Türü, "Bu caride hep işaretli gelsin"; 9.000 Kira → iki satır, bakiye 0 |
| Aynı form, bilgi satırı | yok | açık borç 3.000 iken 12.000 ödeme: "…ödemenin 9.000 TL'si gider karşılığı yazılır." (ödemenin TARİHİNE göre okunur) |
| Müşteride Ödeme | açıklama yok | kutu yok; "Müşteriye ödeme iade ya da avans olarak yazılır." |
| Ödemeyi Düzelt | gider bilgisi yok | kutu ve tür KAYITTAN (carinin varsayılanından değil) |
| Cari kartı › Hareketler | — | "Gider Karşılığı" satırında yalnız Ödemeyi Aç; avansı kalan ödemede Karşılığını Yaz |
| Karşılığını Yaz (yeni pencere) | yok | tek ödeme ya da toplu; yazılamayanlar nedeniyle ayrı listede |
| Zil, takvim | ödeme avansı "Tahsilat alınmadı" / Tahsilat Gir | "Karşılığı Girilmedi" / Karşılığını Yaz; müşteri kalemi aynı |
| Vade Takip | — | Verilen Avanslar seçeneği, Seçilenlerin Karşılığını Yaz |
| Alacak Yaz (Müşteri) | neden sorulmaz | Neden: Diğer, İndirim / İskonto |
| Alacak Yaz, Değersiz Alacak'lı müşteri | sorusuz yazar | "Değersiz Alacak Var" sorusu; Vazgeç'te hiçbir şey yazılmaz, onayda bir kez yazılır |
| Tahsilat / Ödeme → Çek / Senet | tarih bugün, açıklama boş | formdaki tarih ve açıklama geçer (02.11.2026, "kapora"); Vade boş kalır |
| Çek / Senet Ver | — | "Çekle gider ödemesinde önce Alacak Yaz ile borcu girin, sonra çeki verin." |
| Anlık Durum, Toplam Borç | "₺1.720 çek 7 gün içinde" | "₺1.720 çek vadesi geçmiş ya da 7 gün içinde" |
| Nakit Akış, kaynak adı | "pos", "posFee" | "POS", "Blokeli POS", "Komisyon Tahsili" |
| Cari ve taksit kartı, Kayda Git | yazı tıklanmaz | tıklanınca pencere kapanır, kayıt açılır |
| Devredilmiş dosyada Faturalar boş cümlesi | "Bu carinin faturası yok." | faturası devreden caride "Bu yıl faturası yok. Geçen yıldan devreden faturası Hareketler'deki devir satırında." |
| Mobil › Ödeme | — | kutu ve Gider Türü (varsayılan değiştirilemez) |

## Madde · test · durum
| Madde | Test | Durum |
|---|---|---|
| 3.1–3.5 form, kart, pencere | gider-formu-255; senaryo-gider-odemesi-255 hücre 1–11, 14, 19 | yeşil (sahte) |
| 3.6–3.7 Vade Takip, zil, takvim | aynı senaryo hücre 11–13 | yeşil (sahte); hücre 12'nin PDF / Excel içeriği DENENMEDİ |
| 3.8 Neden, Değersiz sorusu, çek cümlesi | gider-formu-255; senaryo-alacak-nedeni-255 hücre 15–17, 20 | yeşil (sahte); hücre 15'in 611 sayısı DENENMEDİ |
| 3.9 mobil | hücre 18, 19 | yeşil (sahte); 770 = 10.250 DENENMEDİ |
| 3.10 görünüm | hesaplanmış stil + ekran görüntüsü | yeşil |
| 3.11–3.12 | senaryo-alacak-nedeni-255 hücre 20–25 | yeşil; hücre 25 gerçek devirle (`takas`), sahte katman olmadan |
| DOKUNMADAN KAYDET | duzenleme-para.mjs iki satır; senaryo-dokunmadan-para iki adım | adımlar yazıldı, YEŞİLİ GÖRÜLMEDİ (sunucuyu bekliyor) |

## Koşular
- Birim `test/gider-formu-255.test.mjs`: eski kod (t255-taban) 0/22, çıkış 1; yeni kod 22/22, TZ=UTC ve Europe/Istanbul.
- Dar liste (komşu birimler dahil): 341/341, iki TZ, çıkış 0.
- senaryo-gider-odemesi-255 (GIDER_SAHTE=1): yeni 79 geçti / 0 kaldı / 2 denenmedi, çıkış 0; eski kod 7 geçti / 28 kaldı, çıkış 1.
- senaryo-alacak-nedeni-255 (GIDER_SAHTE=1): yeni 36 / 0 / 1 denenmedi, çıkış 0; eski kod 11 / 14, çıkış 1.
- Eski kodda kırmızının nedeni: kutu / Neden alanı / düğme / Verilen Avanslar yok; zilde müşteriyle karışık 4 kalem; evrak penceresi "2026-11-05", ""; "pos" / "posFee"; "Bu carinin faturası yok.". Hücre 24 eski kodda bağlantı yazısı bulunamadığı için düşer.
- senaryo-dokunmadan-para, YALNIZ dört adım, bugünkü sunucuyla: 97 geçti / 7 kaldı, çıkış 1. Yedi kırmızının hepsi yeni iki adımda ve nedeni sunucunun tür listesini / `reason`'ı vermemesi; var olan hareket-odeme ve hareket-borc-alacak adımları yeşil.
- Var olan e2e: senaryo-cari-vade-245 45/45, senaryo-pil-karti-245 85/85 (bugünkü sunucuyla). senaryo-tyk-tur2a-250 51/51, senaryo-211 60/60, senaryo-mobil-yazma-247 74/74.

## DERS 59
Her iki senaryonun ve birim testin başında "beklenen ↔ yanlış kod" satırı yazılı. Örnek: açık borç 3.000 / ödeme 12.000 → 9.000 (12.000 ve 3.000 yanlış yollar); tarih 16.10'da yok, 25.10'da 3.000; değersiz 200 → −300 (çift kayıtta −800, Vazgeç'te 200).

## Mutant (birim test; 8 mutant, 7 yakalandı)
Yakalanan: düzeltmede tür varsayılandan · "hep" her zaman gider · kutu varsayılandan · kısım açık borçtan · geç gelen yanıt ezer · Neden borçta da gider · onayda `writeOffOk` gitmez.
YAŞAYAN: mobilde açılış türü varsayılandan değil "Diğer" (`client/mobil/yazma.js:141`). Birim test bunu görmüyor; senaryonun 18. hücresi "rent" bekliyor ama bu mutantla koşulmadı.

## Komşu listesi (ana oturum koşar)
- `Kayda Git`: senaryo-225, senaryo-iz5-230, senaryo-pil-karti-245, takvim-pil-kaynak. `cheques.newFor`: senaryo-form-izolasyon-243, senaryo-ux18-244, tarih-form-tarama-252. `ROW_LABELS`: yok.
- `7 gün içinde`, `faturası yok`: değişen cümleyi bekleyen ekran testi bulunmadı (senaryo-ekran-254:98, qa-fatura:356, raporlar-210-banka:906, senaryo-224:333 başka metin).
- `Tahsilat alınmadı`: e2e/run.mjs, senaryo-pil-karti-245. `Tahsilat Gir`: senaryo-211, cari-vade-245, g1-kart-253, kayit-tahsilat-244, mobil-247, mobil-yazma-247, pil-karti-245, sutun-sirasi-254, tablodan-aktar; birim kayit-tahsilat-244, takvim-pil-kaynak.
- Cari ödeme düğmesi: senaryo-bkt1-cari-252, mi2-251, ux18-244, dokunmadan-para. Beklentisi S-PG-6 ile değişecek e2e ancak sunucu birleşince görülür; `item.avans` gelmeden ekran eskisi gibidir.

## Bakılan ekran görüntüleri
Form (işaretli), dar form, cari kartı, tek ve toplu Karşılığını Yaz, dar pencere, zil, Vade Takip, telefon; Neden, Değersiz sorusu, Çek / Senet Ver, Anlık Durum, Nakit Akış (üst kısmı), devredilmiş cari. Görülüp düzeltilen: Anlık Durum uyarısı iki satıra sarınca simgesi küçülüyordu.

## BAŞ MİMAR KARARI GEREKİYOR (benim yorumlarım; ayrı düşünülürse değişir)
1. Türü sonradan Müşteri olmuş, işaretli ödemede fatura seçilirse sözleşme istisnasıyla `expense: false` gider; iş emri "hiçbir alan gönderilmez" diyor.
2. Karşılığı 0 olan işaretli ödeme silinirken de "Gider karşılığı da birlikte silinir." yazılır (iş emri böyle).
3. Ödemeyi Aç yalnız ödeme düzenlenebiliyorsa görünür (kilitli dönemde yok).
4. Düzelt'te kutu kaldırılınca gizlenen "hep" kutusu gönderilmez; carinin varsayılanı değişmez.
5. İş emrinde olmayan iki metin: sağ alt bildirimin "KARŞILIĞI GİRİLMEDİ" başlığı ve Karşılığını Yaz penceresinin tek cümlelik açıklaması.
6. Tarih klavyeyle yazılınca açık borç satırı ~0,7 sn sonra gelir (`HOF.dateEntry`); kabul betikleri beklemeli.

## Öbür başlıklar
- KULLANICIYA SORULMALI: yok. İŞ EMRİ EKSİK: yok.
- ALAN DIŞI: yok. `hof-ui.css`'te kendi bölümümden var olan `.hof-pulse-flag svg` için bir satır eklendi.
- CI LİSTESİNE EKLENECEK: senaryo-gider-odemesi-255, senaryo-alacak-nedeni-255 (sunucu birleşince GIDER_SAHTE'siz).
- SONRAKİ SÜRÜME: 390 px genişlikte Karşılığını Yaz tablosunda Gider Türü yatay kaydırmayla tam görünür. Kredi Kartına İade kutusu uzun yazı yüzünden 15 px'e sıkışıyor (2.5.4'te de).
- Takvim kartında "Tahsil Edilecek" tutar etiketi ve "Yaklaşan tahsilatlar" başlığı değişmedi (iş emrinde yok).
- /dev/null 02:15–02:30 UTC arası düz dosyaydı; o aralığa değen senaryo-gider-odemesi-255 onarımdan sonra, commit'li kodla yeniden koşuldu (79 / 0); öbür sayılan koşular 02:30'dan sonra başladı (ilk eski-kod birim koşusu dahil 02:46'da yinelendi).

## DENENMEYEN / DOĞRULANMADI
Gerçek sunucuyla gider akışı; 611 ve 770 sayıları; Verilen Avanslar PDF / Excel içeriği; iki dokunmadan-kaydet adımının yeşili; tam `npm test`; e2e yığını; hız; Windows.
