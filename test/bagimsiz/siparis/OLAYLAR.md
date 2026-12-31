# Olay dili ve beklenen çıktı (teklif / sipariş kâhini, 2.5.8)

Programı süren koşucu ve ikinci göz yalnız bu belgeyi okur. Model: `model.py`. Kurallar: `KARARLAR.md`.

```
python3 -I test/bagimsiz/siparis/uretici.py --tohum 3 --islem 120 > s.json             # rastgele dizi (--devirsiz: devirsiz ikizi)
python3 -I test/bagimsiz/siparis/model.py s.json > beklenen.json                       # her olaydan sonra beklenen (--son: yalnız sonuncusu)
python3 -I test/bagimsiz/siparis/model.py test/bagimsiz/siparis/senaryolar/e06-parca-fatura.json --denetle
python3 -I test/bagimsiz/siparis/oz-test.py                                            # modelin kendi testi
```

## 1. Senaryo dosyası
`{"ad": "...", "aciklama": "...", "kural": [...], "olaylar": [ ... ]}`. Koşucu yalnız `olaylar`'ı sırayla uygular. Elle senaryolarda olayın içindeki `bekle` elle hesaplanmış beklenendir (yalnız yazılı
alanlar); koşucu onu olaya katmaz, isterse ayrıca karşılaştırır. Rastgele dosyada `tohum`, `islem`, `alinmayanOlay` (modelin susacağı için diziye alınmamış deneme sayısı) da vardır.

Ortak biçim:
- `olay`: olayın adı. `bugun`: işlemin yapıldığı gün (`"2026-10-05"`); programın saati o güne kurulur, dizide geriye gitmez. `tarih`: belgenin / kaydın tarihi; `bugun`'den ileri olmaz.
- Belgeler takma adla anılır (`T1`, `S1`, `F1`, `P1`…). Koşucu takma ad ↔ programdaki kayıt eşlemesini tutar; reddedilen olayın adı boşa çıkar.
- Miktar metindir, nokta ondalıklı, en çok 3 hane (`"39.999"`). Tutar metindir, 2 hane (`"5000.00"`). TL.
- `birimFiyat` KDV DAHİL fiyattır. Bütün satır fiyatları 120'nin katıdır: %20 KDV'de her binde birlik miktar kuruşa tam oturur, yuvarlama doğmaz; satır ve genel iskonto yoktur. Koşucu faturayı KDV dahil,
  %20, iskontosuz yazar.
- `toplam` faturanın KDV dahil toplamıdır; model onu hazır alır. Programın yazdığı toplam bundan ayrıysa bu kâhinin konusu değildir: koşucu bunu ayrı bir uyarı olarak SAYIYLA yazar, olaydaki toplamı sessizce değiştirmez.
- `onay: true`: program soru sorarsa ("Süresi doldu", "Yine de Kaydet") evet denir. `onay` yoksa ve model `red` diyorsa program kaydetmemiş, soruyu sormuş olmalıdır.

## 2. Olaylar
`?` = verilmeyebilir.

| Olay | Alanlar | Anlamı |
|---|---|---|
| `gun_gecti` | – | Yalnız gün ilerler, ekran okunur |
| `cari_ac` | `cari` | Boş müşteri kartı |
| `teklif_yaz` | `ad, cari` (`null` = yalnız yazılmış alıcı bilgisi, kart açılmaz)`, tarih, gecerlilik` (`null` = süresiz)`, satirlar` | Yeni teklif |
| `teklif_duzenle` | `teklif, tarih?, gecerlilik?, cari?, satirlar?` | Verilen alan değişir; `satirlar` tam yeni listedir |
| `teklif_sil`, `teklif_geri_yukle`, `teklif_reddet`, `ret_geri_al` | `teklif` | |
| `teklif_kabul` | `teklif, siparis` (doğacak siparişin adı)`, tarih, miktarlar?, cari?, yeniCari?, onay?` | `miktarlar`: `{satır: miktar}`, yazılmayan satır teklifteki gibi. `cari` yalnız teklifin carisi yoksa; `yeniCari: true` = kabulde açılır, yoksa var olan seçilir |
| `siparis_yaz` | `ad, cari, tarih, satirlar` | Teklifsiz sipariş. `cari` `null` ya da açılmamış bir ad olabilir (red beklenir) |
| `siparis_duzenle` | `siparis, tarih?, cari?, paraBirimi?, satirlar?` | `satirlar` tam yeni listedir; listede olmayan satır silinmiştir, yeni satır adı eklenmiştir |
| `siparis_sil`, `siparis_geri_yukle`, `kalani_kapat`, `yeniden_ac` | `siparis` | |
| `fatura_yaz` | `ad, tur?` (`fatura` / `taslak`; yoksa `fatura`)`, siparis` (`null` = siparişsiz)`, cari?` (siparişsizde zorunlu)`, tarih, satirlar, toplam, pesin?, taksit?, onceAvansiDus?, vade?, onay?` | Satış faturası |
| `taslagi_kaydet` | `fatura, onay?` | Taslak faturaya çevrilir, tarihi taslağın tarihi kalır |
| `fatura_duzenle` | `fatura, satirlar? + toplam, tarih?, cari?, pesin?, taksit?` (`null` = taksitsize döner)`, onceAvansiDus?, vade?, onay?` | Verilmeyen alan olduğu gibi. `satirlar` tam yeni listedir |
| `fatura_iptal`, `fatura_sil` | `fatura` | `fatura_sil` taslağa da uygulanır |
| `fatura_geri_yukle` | `fatura, onay?` | |
| `fatura_kopyala` | `fatura` (kaynak)`, ad` (yeni)`, tarih, yol?` (`kopya` / `tekrar`; yoksa `kopya`)`, tur?, taksit?, onceAvansiDus?, onay?` | Satırlar ve toplam kaynağınkidir. Peşin ve taksit planı KOPYALANMAZ: olayda yazılı değilse yoktur; koşucu ekranda dolu gelirse temizler |
| `iade` | `ad, fatura, tarih, satirlar` | Faturadan satış iadesi; satırlar siparişin satır adıyla |
| `iade_iptal` | `iade` | |
| `tahsilat` | `ad, cari, tarih, tutar` | Karta ya da faturaya BAĞLANMADAN nakit tahsilat (kapora da budur) |
| `tahsilat_degistir`, `tahsilat_sil` | `tahsilat, tutar?, tarih?` | |
| `borc` | `ad, cari, tarih, tutar, vade?` | Taksitsiz borç; `vade` yoksa kendi günü |
| `borc_degistir`, `borc_sil` | `borc, tutar?, tarih?, vade?` | |
| `taksit_karti` | `ad, cari, tarih, tutar, taksit` | Süren taksit kartı. Kart kendi borcunu TAŞIR: cari borcu `tutar` kadar artar (ayrıca `borc` olayı yazılmaz) |
| `yil_sonu_devri` | `kesim` | `kesim` gününe kadar devir; sonraki olaylar yeni yılın dosyasındadır |
| `yenileme_baslat`, `yenileme_bitir` | – | Devri yenileme çalışması. Aradaki `fatura_iptal` geçen yılın faturasıdır ve çalışma dosyasında yapılır |

Satır biçimi
- Teklif / sipariş: `{"satir": "1", "urun": "A", "miktar": "100", "birimFiyat": "120", "birim"?: "Adet"}`. `urun: null` serbest satırdır. Kabulde sipariş satırı teklif satırının adını alır.
- Fatura: `{"satir": "1", "miktar": "60"}` siparişin 1. satırından; ürün, birim ve fiyat yazılı değilse siparişinkidir. `urun` ya da `birim` yazılı ve siparişinkinden başkaysa o satırın ürünü / birimi
  DEĞİŞTİRİLMİŞTİR (bağ kopar). `{"satir": null, "urun": ..., "miktar": ..., "birimFiyat": ...}` siparişe bağlı olmayan satırdır. Satırda `"siparis": "S2"` başka siparişin satırını katma denemesidir (red beklenir; program
  buna hiç yol vermiyorsa koşucu olayı "yol yok = red" sayar ve bunu ayrıca sayar).
- `taksit`: `{"adet": 5, "ilkVade": "2026-11-10", "aralik": 1}`; aralık ay. Vade günü en çok 28'dir.
- `onceAvansiDus`: "Önce Avansı Düş". Yazılı değilse koşucu ekranın getirdiği hâle DOKUNMAZ (siparişten kesilende işaretli, siparişsizde işaretsiz gelmesi beklenir). Taksitsiz faturada anlamı yoktur.

Örnekler
```json
{"olay":"teklif_kabul","bugun":"2026-10-11","teklif":"T1","siparis":"S1","tarih":"2026-10-11","cari":"M1","yeniCari":true,"onay":true,"miktarlar":{"1":"60.25","2":"0"}}
{"olay":"fatura_yaz","bugun":"2026-10-05","ad":"F1","siparis":"S1","tarih":"2026-10-05","satirlar":[{"satir":"1","miktar":"250"}],"toplam":"30000.00","taksit":{"adet":5,"ilkVade":"2026-11-10","aralik":1}}
{"olay":"fatura_duzenle","bugun":"2026-10-03","fatura":"F1","satirlar":[{"satir":"1","urun":"C","miktar":"60","birimFiyat":"120"}],"toplam":"7200.00"}
{"olay":"tahsilat","bugun":"2026-10-01","ad":"P1","cari":"M1","tarih":"2026-10-01","tutar":"5000.00"}
```

## 3. Beklenen çıktı (olay başına bir kayıt)
`{"sira": 7, "olay": "...", "sonuc": "kabul|red|sus", "nedenler": [...], "durum": {...}}`

`red`: program işlemi yapmamış olmalı, hiçbir sayı değişmez. `nedenler` aynı anda geçerli bütün nedenlerdir; programın gösterdiği tek neden bunlardan biriyse yeterlidir. Sınıflar:

| Neden | Anlamı |
|---|---|
| `sure_onayi` · `fazla_onayi` | Soru soruldu, onaylanmadı (`onay: true` ile kabul edilir) |
| `siparise_donmus` · `reddedilmis_teklif` · `reddedilmis_degil` | Teklifin durumu izin vermiyor |
| `miktar_artisi` · `bos_kabul` | Kabulde miktar artırılmış · bütün satırlar sıfır |
| `cari_zorunlu` · `cari_yok` | Teklifsiz siparişte cari seçilmemiş · öyle bir cari yok |
| `siparis_kapali` · `siparis_silinmis` · `durum_uygun_degil` | Kapatılmış siparişe yazma · siparişi silinmiş · bu durumda kapatılamaz / açılamaz |
| `faturalananin_altinda` · `faturali_satir_silinemez` · `cari_degistirilemez` · `para_birimi_degistirilemez` | Sipariş (ya da bağlı fatura) düzenleme sınırları |
| `yasayan_fatura` · `baska_siparis_yasiyor` | Sipariş silinemez · eski sipariş geri yüklenemez |
| `karisik_siparis` · `zaten_iptal` · `yenileme` | İki siparişin satırı tek faturada · ikinci iptal · yenileme çalışması sürüyor |

`sus`: girdi bu durumu söylemiyor (KARARLAR.md SORU listesi). Program ne yaparsa yapsın karşılaştırılmaz; dokunulan belge ve komşuları o andan sonra `{"sus": neden}` olur, değeri `null` olan alan karşılaştırılmaz.
Koşucu `sus` ve `null` SAYISINI yazar. Üretici böyle olay üretmez; yalnız `e30` senaryosunda vardır.

`durum`
```json
{"teklifler": {"T1": {"durum": "Bekliyor", "no": {"yil": 2026, "sira": 1}}},
 "siparisler": {"S1": {"durum": "Kısmen Faturalandı", "no": {"yil": 2026, "sira": 1},
   "satirlar": {"1": {"miktar": "100", "faturalanan": "60", "taslakta": "10", "kalan": "40"}}}},
 "sipariste": {"A": "40"},
 "faturalar": {"F1": {"durum": "Fatura", "siparis": "S1", "dusenAvans": "5000.00", "taksitlenecek": "25000.00", "dusenKisimKalan": "0.00",
                      "taksitler": [{"vade": "2026-11-10", "tutar": "5000.00", "kalan": "5000.00"}]},
               "F2": {"durum": "Fatura", "siparis": null, "kalan": "1200.00"}},
 "digerBorclar": {"B1": {"kalan": "0.00"}, "TK1": {"taksitler": [{"vade": "...", "tutar": "...", "kalan": "..."}]}},
 "cariler": {"M1": {"borc": "25000.00", "avans": "0.00"}}}
```
- Teklif durumu: `Bekliyor`, `Süresi Doldu`, `Reddedildi`, `Kabul Edildi`, `Kabul Edildi, Siparişi Yok`, `Silindi`. Sipariş durumu: `Açık`, `Kısmen Faturalandı`, `Tamamlandı`, `Kapatıldı`, `İptal Edildi`, `Silindi`.
  Fatura durumu: `Taslak`, `Fatura`, `İptal`, `Silindi`. `Silindi` = listede görünmez (Silinenler'dedir); koşucu silinmiş belgenin satır sayılarını karşılaştırmaz.
- `sipariste`: ürün başına "Siparişte"; listede olmayan ürün 0'dır. `faturalar[].siparis`: yaşayan bağ; bütün satırları kopmuşsa `null`.
- Taksitli faturada: `dusenAvans` = kaporadan düşen; `taksitlenecek` = kart tutarı (0 ise kart YOKTUR, `taksitler` boştur); `dusenKisimKalan` = düşen kısmın sonradan yeniden açılmış borcu (vadesi fatura günü).
  `taksitler[].kalan` ve `kalan`: tahsilatlar sıraya göre dağıtıldıktan sonra açık kalan. Taksitsiz faturada yalnız `kalan`. Peşin alınan, `kalan`'ın ve cari borcunun dışındadır.
- `cariler[].borc` = borçların toplamı − tahsilatların toplamı (eksi = müşteri alacaklı); `avans` = hiçbir borca gitmemiş para.
- Yenileme çalışması sürerken `durum` = `{"sus": "yenileme çalışması sürüyor"}`; yalnız `sonuc` karşılaştırılır.
