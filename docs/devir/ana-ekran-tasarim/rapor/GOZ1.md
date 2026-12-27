# BİRİNCİ GÖZ: ana ekrandan yürüyüş (2.5.5 ile 76a97de67)

- Taranan: 1.729 döküm satırı (2.5.5 ekranındaki düğme / ipucu / yazı; 6 ofis + arşiv, 4 yetki) + 276 tıklama adımı. 251 adım iki sürümde de çalıştı ve karşılaştırıldı; 25 adım benim seçicim tutmadığı için düştü, bunların 19'u başka adımla yeniden koşuldu, 3'ü arşivde bilerek olmayan düğme, 3'ü BAKILMADI listesinde.
- EKSİK: 3 (hepsi DÜŞÜK, bilgi yazısı). FARKLI: 3 (DÜŞÜK). YENİ EKRANDA KUSUR: 5 (2 ORTA, 3 DÜŞÜK).
- Kayıp düğme, sekme, modül, ayar yok. Açılan bütün pencereler satır satır aynı; tek yazı farkı Ayarlar'daki "ortadaki şeritten" → "tablonun başındaki sayfa düğmesinden". Sayılar kuruşuna aynı.

## EKSİK
| No | Eskide | Yenide | Adım | Resim | Etki |
|---|---|---|---|---|---|
| E1 DÜŞÜK | En alttaki "Arayüz tabloya göre inşa edildi / Yeni bir Excel veya Sheets kaynağı yüklediğinizde…" kutusu | yok | Giriş, sayfanın altına in | g/02-tam-genel-admin-eski.jpg ; g/02-tam-genel-admin-yeni.jpg | Yalnız bilgi yazısı |
| E2 DÜŞÜK | "Kaynak özeti: Dosya No · Müşteri" kutusu ve oku | yok (kod notuna göre ok Ayarlar'ı açıyordu; Ayarlar menüde) | aynı | aynı | Anahtar iki kolonun adı artık yazmıyor |
| E3 DÜŞÜK | Boş / Excel'siz ofiste "Senkron bekliyor · 0 kayıt · 0 kolon" | yok ("Henüz Sayfa Yok" yazıyor; sayfa menüsü boş ofiste açılmıyor) | bos ofisi aç | g/02-bos-admin-1920-eski.jpg ; g/02-bos-admin-1920-yeni.jpg | Önemsiz |

## FARKLI
| No | Eskide | Yenide | Adım | Resim | Etki |
|---|---|---|---|---|---|
| F1 DÜŞÜK | Resim belgesinin altında "Resim · boyut · ekleyen · tarih" açık yazı | küçük resimde yalnız ad; öbürü ipucunda (fareyle) | 2026/101 kartı, Belgeler | g/02-tam-genel-admin-eski.jpg ; g/16-foto-ustu.jpg | Kim, ne zaman ekledi ilk bakışta görünmüyor (PDF satırında duruyor) |
| F2 DÜŞÜK | Ödenen Toplamı yanında "44 kayıtta tutar" | 1920'de var; 1536 ve 1366'da yalnız ipucunda | genel, 1536×864 | g/06-genel-1536-eski.jpg ; g/06-genel-1536-yeni.jpg | Küçük |
| F3 DÜŞÜK | Sayfa adını değiştirince büyük başlık eski adda kalıyor | sayfa düğmesi yeni adı gösteriyor | Sayfa kalemi, ad yaz, Kaydet | g/a16-genel-admin-1920-sayfa-ad-kaydet-eski.jpg ; …-yeni.jpg | Olumlu |

## YENİ EKRANDA KUSUR
| No | Kusur | Adım | Resim |
|---|---|---|---|
| K1 ORTA | Simge yerine DOLU KARE. (a) Kart Özeti'nde türü tanınmayan her alan (Sıra No, Bilgi 1…36, Adet, İş); (b) Bugün › Son Tarihler satırları. Neden: `--home-simge` adı iki işte kullanılmış; hof-home.css:1190 (36px) ve 1196–1329 aynı ada ÖLÇÜ yazıyor, 3687 ve 4197'deki yedek simge bu yüzden devreye girmiyor (ölçülen maske: none) | genel ofis, "Geniş Liste" ya da "Şantiye" sekmesi; Bugün sekmesinin altı. 5 ayrı koşuda aynı | g/12-simge-genis-yeni.jpg ; g/12-simge-santiye-yeni.jpg ; g/16-bugun.jpg (eskide simge yok: g/a6-genel-admin-1920-sekme-GenişListe-eski.jpg) |
| K2 ORTA | Sekmeler sığmadığı hâlde ‹ › okları ARA SIRA çıkmıyor ve 15 sn sonra da gelmiyor; başka sekmeye tıklayınca geliyor. Fare tekerleği için kod var (denenmedi). Eskide ok hiç yoktu | genel, 1536×864 ya da 1440×864, makine meşgulken ilk açılış. Üç tarayıcı birlikte: 2/2 koşuda 1536 ve 1440 oksuz, 1366 oklu. Tek tarayıcıda 14 yüklemede 0 | g/10-oksuz-1536.jpg ; g/06-genel-1536-yeni.jpg |
| K3 DÜŞÜK | Kolon başlığına gelince çıkan "+ Ekle / Sırala / Sil" balonu başlık yazısının üst yarısını örtüyor (eskide başlık okunuyordu) | fareyi "Müşteri" başlığına getir | g/05-th-eski.jpg ; g/05-th-yeni.jpg |
| K4 DÜŞÜK | Üst kutularda soluk büyük simge alt satır yazısının arkasına giriyor ("Banka Hesabı Tanımlanmadı", "₺40.200 vadesi geçmiş") | Giriş | g/02-icra-admin-1920-yeni.jpg ; g/06-genel-1536-yeni.jpg |
| K5 DÜŞÜK | 1536 ve 1366'da Taksit Planı tablosunda DURUM başlığı yok, durum vadenin altına iniyor (bilgi duruyor) | 2026/101 kartı | g/06-genel-1536-yeni.jpg |

## 2.5.5'te de var
- İcra ofisinde Tutar kolonu dar yerde "10.000,…" diye kesiliyor (eskide 1920'de, yenide 1366'da; 1920'de yenide tam). g/02-tam-icra-admin-1920-eski.jpg ; g/06-icra-1366-yeni.jpg
- Sağ alttaki tahsilat / kurtarma anahtarı bildirimi detay kartının altını örtüyor. g/a12-genel-admin-1920-basliklar-eski.jpg ; …-yeni.jpg
- Hızlı Arama kişi adı bulmuyor ("mehmet" → sonuç yok); normal tabloda sağ tık menüsü yok.

## Eskide var | yenide nerede | aynı bilgi | aynı sonuç
| Eskide var | Yenide nerede | Bilgi | Sonuç |
|---|---|---|---|
| 12 menü düğmesi + rozetler + icrada Haciz Uyarıları | sol şerit | aynı | aynı |
| Operasyon Merkezi başlığı ve ad kalemi | fare sol şeride gelince kalem; başlık değiştirildiyse yazıyor | aynı | aynı |
| Ayarlar | sol şeridin altı | aynı | aynı |
| Kullanıcı kartı: Profil, Parola, Yönetim, Başlarken, Çıkış | sol altta kullanıcı düğmesinin menüsü | aynı | aynı (Çıkış'a basılmadı) |
| Şirket seçici, + Yeni Şirket, Şirketleri Yönet, arşiv | üst şerit | aynı | aynı |
| Tarih, zil, Hızlı Arama, Ctrl+K | üst şerit | aynı | aynı |
| Anlık Durum 5 kutu, canlı saati, Rapor Al, küçült | üst kutular (3 yeni kutu eklendi) | aynı | aynı |
| 2 özet kartı | tablonun alt satırı | aynı (F2) | aynı |
| Tahsilat Takvimi, 16 kalem | üst şeridin altı + Bugün sekmesi | aynı | aynı |
| Sayfalar şeridi, + Sayfa (3 yol), ad kalemi, sil | tablonun başındaki sayfa düğmesinin menüsü | aynı | aynı |
| Senkron kartı (kaynak, kayıt, kolon) | aynı menü | aynı | – |
| Sayfa / Tablo başlığı kalemleri, Tablo Açıklaması | aynı menü, Başlıkları Düzenle | aynı | kayıt sonucu görünüyor |
| 13 sekme, alt tablolar, sekme kalemi | tablo başında tek satır | aynı | aynı |
| Yeni Kayıt, Dışa Aktar, Sağlık, Yenile, Sık Görünüm | tablo başı (Dışa Aktar dar yerde yalnız simge) | aynı | aynı |
| Tabloda arama, Ctrl+Shift+F, icrada Filtrele | tablo başı (dar yerde büyüteç) | aynı | aynı satırlar |
| Kolon + Ekle / Sırala / Sil, hücre kalemi, satır × | aynı yerde | aynı | aynı |
| Sayfalama, "Gösterilen X / Y", "Kaynak" | tablonun altı; kaynak sayfa menüsünde | aynı | aynı |
| Detay: 6–7 düğme, Taksit Planı, alanlar, Belgeler, Yan Yana Gör, notlar, Dosyanın Son Durumu, Akıllı Denetim, İşlem Geçmişi, Sheet'te aç | sağda Kart Özeti (Toplam / Ödenen / Kalan ayrı kutuda) | aynı | aynı |
| Boş ofis karşılama + Başlarken 5 adım, taslak, kılavuz, Gizle | orta + sağda Başlarken | aynı | aynı |
| Serbest sayfa: araçlar, sağ tık, formül, yazma | aynı yerde | aynı | aynı |
| Arşiv şeridi ve salt okunur hâl; lisans şeridi | en üst; en alt | aynı | aynı |
Yeni gelen: "+ Yeni" menüsündeki 10 işlem ve 3 yeni kutu doğru pencereyi açtı; personel ve muhasebede "+ Yeni" yetkiye göre kısalıyor; arşivde yok.

## BAKILMADI
birlesim/veri ofisleri (dolu, serbest, genis, alt, tek); muhasebe / personel / avukat ile her düğme (muhasebe ve personelde 9–13 pencere, avukatta yalnız ekran dökümü); icra, Sheets, boş ofis ve arşivde küçük ekran tıklaması; WhatsApp'ın gerçek penceresi (wa.me ortamda kapalı) ve Google'ın gerçek sayfası; yazdırma çıktısı ve indirilen dosyaların içi; sürükle bırak (dosya, kolon genişletme); toplu belge işlemi; silme onaylarının sonuna kadar gitmek; Akıllı Denetim'de "Uygula"; arşivde Devir Raporu PDF ve Çalışma Yılına Dön; Çıkış; Tabloyu Genişlet (serbest sayfa); Başlarken gizlendikten sonra menüden yeniden açma; Kaynak özeti oku; iki kullanıcı aynı anda canlı mesaj / rozet; kayıt seçili değil hâli (program hep bir kayıt seçiyor, üretemedim); Pro lisans.
