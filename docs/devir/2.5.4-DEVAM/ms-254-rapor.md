HÜKÜM: YÜKSEK YOK; ORTA VAR (3; üçü de yayındaki 2.5.3'te AYNEN var, 2.5.4'ün getirdiği YÜKSEK / ORTA bulunmadı).

# 2.5.4 son aday — mali müşavir S denetimi (etiket t254-aday = 2ea74165c)

Koşu 23.12.2026 10:56–11:55 UTC; 2.5.3 karşılaştırması yayındaki kodla. Bu rapor lisanslı bir SMMM'nin görüşü yerine geçmez.

BAĞIMSIZLIK NOTU (karar ana oturumun): `/root/destek-ortam/ms-ux-son/arac/baslat.mjs` dosyasının İÇERİĞİ okundu (38 satır, yalnız başlatma bayrakları). Görev metni bu
aracı "yalnız ÇALIŞTIRILIR" diye sınıflıyordu; bu bir ihlaldir. Ayrıca 2.5.3 kod kopyasının kök klasörü listelendi (içerik okunmadı). İkisinde de program mantığı görülmedi.

YÖNTEM: iki şirket, aynı kayıtlar (001 devirsiz, 002 devirli). Ana veri 58 kayıt (2026) + 6 (Ocak, devirden önce) + 16 (Şubat); ek veri 54 + 2 + 2, 2.5.3 ile kurulup
2.5.3 ile devredildi. Veri girişinin çoğu kullanıcıya açık API'den; devir, Devri Yenile, düzeltme, iptal, silme, geri yükleme, tahsilat formu ve raporlar ekrandan.

## ORTA

### O-1. Fatura düzenlenince vade tarihi sessizce fatura tarihine döner — 2.5.3'te de AYNEN
- Ekran: Fatura kartı › Düzenle › Değişiklikleri Kaydet (satış ve alış).
- Adımlar (16.02.2027): Z6'ya 10.02.2027 tarihli 333,00 TL hizmet faturası, Vade Tarihi 15.04.2027. Kartta VADE 15.04.2027. Düzenle: Vade Tarihi kutusu BOŞ açılır.
  Hiçbir şey değiştirmeden Değişiklikleri Kaydet. Onay penceresi vadeden söz etmez.
- Beklenen: vade 15.04.2027 kalır. Görülen: VADE 10.02.2027, fatura aynı anda "Vadesi Geçti".
- Yineleme (hepsi aynı): 870 TL (16.12.2026 → 16.11.2026); 500 TL, 120 peşin (20.05.2027 → 11.02.2027); yalnız Not yazılan satış 415 TL (25.01.2027 → 30.12.2026); alış TED9
  245 TL (12.03.2027 → 12.02.2027). Aynı formda peşin ödeme ve taksit planı (5 taksit, ilk 25.04.2027, 2 ayda bir) KORUNUR; yalnız açık hesabın vadesi kaybolur.
- Etkisi: vadesi gelmemiş borç Gecikmiş Borç'a girer (Z5: doğrusu 870, ekranda 1.250). Cari Listesi TOPLAM'ı, Alacak Yaşlandırma, Vade Takip, Anlık Durum, Birleşik Rapor aynı sayıyı
  okur. 2.5.4'te Ödeme Hatırlatma da Gecikmiş Borç'u okuduğundan vadesi gelmemiş müşteriye hatırlatma gidebilir (2.5.3'te yalnız taksite gidiyordu): etkisi bu sürümde BÜYÜR.
  Bakiye, KDV ve defter doğru.
- En küçük öneri: düzenleme formu kayıtlı vadeyi kutuya getirsin.
- Resim: ms-254-kanit/1-vade-duzenlemeden-once.jpg, 1-vade-duzenle-formu-bos.jpg, 1-vade-gecikmis-oldu.jpg

### O-2. Devirden ÖNCE yazılmış yeni yıl iadesi iptal edilse bile geçen yıl faturası Devri Yenile'de iptal edilemez; ekranın yazdığı yol bitmez — 2.5.3'te de
- Veri: Z3, fatura FIS2026000000006 (08.11.2026, 840 TL); iadesi IAD2027000000001 (07.01.2027, 210 TL) devirden önce yazıldı; devir 15.01.2027.
- Adımlar: (1) canlıda iadeyi İptal Et; (2) Devri Yenile; (3) oturumda faturayı aç.
- Görülen: iade oturumda hâlâ "İade" duruyor; İptal Et, Düzenle ve Sil kapalı, "önce iadeleri iptal edin" yazıyor. İade oturumda iptal edilip fatura iptal edilince Bitir "Düzeltme Yeni
  Yıla Dokunuyor: … tarihli 1 kayıt" diye durur; hangi kayıt, cari, tutar yazmaz. Önerdiği "Vazgeç, yeniden başlat" aynı duvara döner.
- Beklenen (karar BM-254-OLU-BAG: "geçerliliği kalmamış kayıt (iptal edilmiş belge …) bağ sayılmaz"; görev kapsamı 2: "yazdığı yolu AYNEN yürü, sonunda bitmeli"): Bitir tamamlanır.
  İade devirden SONRA yazılmışsa karar çalışıyor (S7: Devir Yenilendi).
- Etkisi: 2026 satışı ve KDV'si 2026'da düzeltilemez. Kaçış yolu denendi: yeni yılda tam iade (840 → bakiye 0, Gecikmiş 0) çalışıyor ama iade 2027'ye düşer; öbür yol Devri Geri Al'dır, devirden sonraki
  kayıtlar yalnız yedekte kalır. Ekran bu iki yolu yazmıyor.
- En küçük öneri: ileti kaydı adıyla yazsın ve yolu göstersin ("iadeyi canlıda iptal ettiyseniz faturayı yeni yıldan iade edin ya da Devri Geri Al"). Kuralın kendisi: KULLANICIYA SORULMALI 1.
- Resim: 2-z3-iptal-kapali.jpg, 2-z3-bitir-durdu.jpg

### O-3. Şüpheliye alınmış fatura oturumda iptal edilince durma nedeni kaydı, cariyi, tutarı ve yolu yazmıyor — 2.5.3'te de
- Adımlar: Z4 (950 + 410, şüpheli 1.000); Devri Yenile; oturumda 950'lik fatura İptal Et (izin veriyor); Bitir. Ana veride S3 ile de aynı.
- Görülen: "Devir Denetimi Tutmadı … Şüpheli Alacak — Carinin Normal Alacağı Eksi Değil (120 = kart − açık şüpheli ≥ 0) maddesi 1 kayıtta tutmadı … bu iletiyi destek ekibine iletin". Oturumda Şüpheliden
  Çıkar da denendi; Bitir bu kez "bu sürümde Devri Yenile ile yapılamaz" diye durdu (bu ikinci ileti açık ve doğru).
- Beklenen (DEVİR NEDEN DURDU: kayıt / cari / tutar / tarih, neden, ne yapmalı; iç kod yok): "Z4 Şüpheli İptal: FIS2026000000004 (950,00 TL) iptal edildi; carinin borcu 410,00 TL, şüphelideki 1.000,00 TL".
- Durmanın kendisi DOĞRU. Aynı iptali canlı şirket anında ve açık cümleyle reddediyor ("borç 0,00 TL, açık şüpheli 530,00 TL; … önce şüpheli kaydını düzeltin"); oturum reddetmiyor.
- S3'te aynı faturanın yeni yıl iadesi de vardı; o neden birlikte yazılmadı.
- Etkisi: kullanıcı hangi düzeltmenin durdurduğunu bulamaz, Vazgeç ile oturumdaki bütün düzeltmeleri kaybeder. Sayı bozulmaz.
- En küçük öneri: oturumda da canlıdaki ret cümlesi. Resim: 3-supheli-fatura-bitir.jpg, 3-supheli-fatura-bitir-253.jpg

## DÜŞÜK (söz / görünüm; sayılar doğru)
| No | Bulgu | 2.5.3'te |
|---|---|---|
| D-1 | Şüpheliden Çıkar yapılmış caride şüpheliden düşmüş eski tahsilat silinemiyor, iade iptal edilemiyor: "kayıt = başlık = karşılık … yöneticinize bildirin". Çıkış var (şüpheli kaydını × ile sil, sonra iptal et: denendi) ama yazmıyor. 4-cikar-sonra-tahsilat-sil.jpg | tahsilat denenmedi; iade var |
| D-2 | Kısmi şüphelisi olan devirli caride Borç / Alacak Toplamı şişkin: S3 2.800 / 1.070 (devirsiz 1.730 / 0); Cari Listesi TOPLAM 32.917 / 19.779 (devirsiz 29.407 / 16.269). Bakiye aynı. 5-devirli-cari-toplam-siskin.jpg | var |
| D-3 | "Düzeltme Yeni Yıla Dokunuyor" iletisi yalnız kayıt SAYISI yazar (O-2'nin parçası, başka kayıtlarda da) | var |
| D-4 | Vade Takip'te "Devir: FIS… · Kayıt 01.01.2027 · 0,00 TL"; kartta satır tutarı 660 iken "Kalan 820" | bakılmadı |
| D-5 | Çek formunda "Otomatik (En Eski Açık Fatura)", tahsilat formunda "Vadesi En Önce Gelen" | bakılmadı |
| D-6 | Devir Raporu Listeler bölümünde iç kimlikler (aentry-…, cevent-…) | bakılmadı |
| D-7 | Oturumda yeni fatura ve iade tarihi bugünle (2027) açılıyor; kullanıcı 2026'ya elle çekmeli | bakılmadı |
| D-8 | Kullanıcının kendi Vazgeç'inden sonra sonuçta "Neden Duruyor" başlığı | bakılmadı |
| D-9 | Oturumdaki Dönem Kilidi penceresi "düzeltmeden sonra yeniden 31.12.2026 gününe alın" diyor; Bitir bunu kendisi yapıyor (denendi). 15-oturum-kilit.jpg | — |

## DEVİRLİ = DEVİRSİZ
| Rapor / ekran | İkiz (001) | Devirli (002) | Aynı mı |
|---|---|---|---|
| Cari kartı: bakiye, Gecikmiş, en eski vade, şüpheli, açık fatura (13 cari; devir günü, 16.02, Şubat sonrası, Devri Yenile sonrası) | 13 | 13 | evet |
| Gecikmiş Borç TOPLAM (16.02.2027) | 13.583,00 | 13.583,00 | evet |
| Alacak Yaşlandırma TOPLAM (16.02.2027) | 18.738,00 | 18.738,00 | evet |
| Mizan 100 / 120 / 128 / 320 (Şubat sonrası) | −340 / 14.363 / 2.995 / −4.220 | aynı | evet |
| Açık Faturalar, Şüpheli Alacaklar, Taksit Kartları, Geciken Taksitler, Stok, KDV Özeti, Çek portföyü, Aylık Kasa | — | satır satır | evet |
| Nakit Akış geçmiş alacak | 13.963,00 | 13.963,00 | evet |
| Oturumda 29.12 iadesi 342,00 ve 1.030 → 1.000 düzenlemesi: M1 / S2 bakiye | 4.263 / 1.625 | 4.263 / 1.625 | evet |
| Aynı düzeltmede stok; 190 + 191 | 540 + 2.550; 345 + 57 | 540 + 2.550; 402 | evet |
| T3, T4: iki kart da şüpheli paylı + ödeme + İKİSİ yeniden dağıtıldı (T4 Kalan) | 815, Gecikmiş 0 | 680, Gecikmiş 135 | HAYIR — yazılı BİLİNEN SINIR |

## AÇILIŞ = KAPANIŞ
| Hesap | 31.12.2026 (elle) | 01.01.2027 açılış | Fark |
|---|---|---|---|
| 100 Kasa (eksi) | −3.240,00 | B 519 / A 100 3.240,00 | 0 |
| 101 / 102 | 1.150,00 / 7.715,40 | aynı | 0 |
| 120 / 128 | 15.925,00 / 5.450,00 | aynı | 0 |
| 190 Devreden KDV | 345,00 | 345,00 | 0 |
| 320 | −4.220,00 | aynı | 0 |
| Stok | 2.940,00 | 2.940,00 | 0 |
| Dönem net kârı | 19.065,40 | 19.065,40 | 0 |

Eksi kasa: Kasa ekranında "Devreden Kasa −3.240,00"; günlük, aylık ve hareket raporu iki şirkette aynı; 3.500,00 tahsilattan sonra 1.040,00 (elle aynı).
Devri Geri Al (yenilemeden sonra): 13 cari ve 12 raporun tamamı devir öncesiyle birebir.

## KARAR ÖRNEKLERİ
| Karar | Kararın sayısı | Ekran |
|---|---|---|
| Dönem Kilidi + iade, Mevcut Borç kartı 900, iade 300; kilitli / kaldırılmış / geri konmuş | 600 | 600 (üç hâlde) |
| Aynı, ikinci iade (1.200, 2 × 400; kilit 13.02 / 11.02 / 15.02 / yok) | 400 | 400 (dört hâlde) |
| Tek taksitli 900, iade 300: nedeni yazılmaz (BM-254-D4-SOZ) | "kalan 600" | "kalan ₺600,00", neden yok |
| Kapalı taksitin nedeni; 600 kalana 650 yazmak | neden; ret | "iade / değersiz ile kapalı görünüyor"; açık ret |
| İki kart: T1 885, T5 625, T6 825, T7 585; aynı güne alma, kapatma, yeniden dağıtma | ikizle aynı | aynı |
| 2.5.3 ile devredilmiş dosyada rapor cümlesi | bir cümle | "2026'dan devreden 3.580,00 TL şüpheli alacağın faturaları bu listede yok …" (elle: 1.000 + 1.130 + 930 + 520 = 3.580) |
| Yeni yılda bağlı tahsilat + yeni yıl iadesi birlikte durdurur | iki neden | ikisi de cari, tutar, tarihle; yol yürününce bitti |
| Oturumda KDV'li iade (Aralık mahsubu yapılmış) | durur, yol yazar | "0,00 iken 57,00 oldu"; Geri Al + yeniden mahsup → devreden 402,00 (elle 345 + 57); bitti |
| Çek / tahsilat geri yükleme (fatura iptal / başka cariye taşınmış) | "31.12.2026 itibarıyla artık açık olmadığı için" / "artık bu hareketle kapatılamadığı için" | ikisi de böyle, DOĞRU |
| Kilitli yılda (31.12) oturum: kilit 28.12'ye alındı; taksitli 690 faturaya 230 iade, öbür taksitli 930 fatura iptal; kilit geri konmadan Bitir | biter, kilidi kendisi alır; ikizle aynı | bitti; arşiv kilidi 31.12.2026; U1 460 (2 × 230), U2 0, net kâr 19.525,40 (elle 19.065,40 + 690 − 230); 15 cari aynı |
| Hatırlatma dayanağı: Gecikmiş Borç, şüpheli hariç | H4 1.010 − 340 = 670; H1 330 + 180 = 510; H3 sözlü 640 | kart = ekstre metni = Gecikmiş Borç metni |
| Tedarikçiye "Vadesi geçen" satırı yok (OH-3) | yok | yok |
| Gecikmiş aynı sayı: kartların toplamı = Cari Listesi = Anlık Durum = Birleşik Rapor | 6.275 / 6.360 (T4'ün 330'u yalnız 002'ye girildi) | aynı; Birleşik TOPLAM 12.635 |

## 2.5.3 → 2.5.4 (ek veri, 15.01.2027)
| Rapor | 2.5.3 | 2.5.4 açılınca | Devri Yenile (düzeltmesiz) sonra |
|---|---|---|---|
| Cari bakiyesi, Mizan, Mutabakat | — | değişmedi (sessiz para hareketi yok) | değişmedi, Tutarlı |
| Cari Listesi Gecikmiş sütunu (yalnız taksit → bütün vadesi geçen) T4 / T5 / T7 / Z1 | 1.040 / 810 / 560 / boş | 260 / 220 / 250 / 610 | aynı |
| Açık Faturalar (002) | 9 satır | 9 satır + açıklama cümlesi | 12 satır; ikizle aynı (yalnız H2'nin netleşen alışı yok: yazılı sınır) |
| T5 kart Kalan (iki kart yeniden dağıtılınca, doğrusu 1.290) | 700 | — | 1.290 |
| T4 kart Kalan (doğrusu 815) | 680, Gecikmiş 135 | — | 680, Gecikmiş 135 (BİLİNEN SINIR) |

## KULLANICIYA SORULMALI
1. O-2: iadesi devirden önce yazılıp sonra iptal edilen geçen yıl faturası.
   A (ÖNERİ): kural değişmez, yalnız ileti düzelir; fatura yeni yıldan iade edilir (840 → 0; 2026 satışı ve KDV'si 2026'da kalır). B: canlıda iptal edilmiş iade oturumda iptal sayılır, fatura 2026'da
   iptal edilir (2026 kârı 840 azalır). C: uç durum böyle kalsın (BİLİNEN SINIR olarak yazılır).
O-1 para kuralı değildir (kayıtlı bilginin kaybı); soru gerektirmez.

## GÖRÜŞ — BİLİNEN SINIRLAR'ın etkisi
- "Yıl sonunda aynı carinin alışı ile satışı devirde netleşir": günlük izlemede kabul edilebilir. Ancak TTK m. 72/2 "Aktif kalemler pasif kalemlerle … mahsup edilemez" der (Resmî Gazete 14.02.2011, m. 72,
  https://www.resmigazete.gov.tr/eskiler/2011/02/20110214-1-1.htm, erişim 23.12.2026; sonraki değişiklikler DOĞRULANMADI). Örnek H2: 1.200 alacak ve 980 borç, devirden sonra yalnız 220. Bilanço ekranı gelmeden önce
  yeniden ele alınmalı; bugünkü sürümde bilanço olmadığı için bulgu DEĞİL.
- "İki kart da yeniden dağıtılırsa Kalan şüpheli tutar kadar eksik": etkisi yazılandan büyük değil; bakiye ve kart tahsilat sınırı ödemeyi engellemedi (330 alındı). Dikkat: kart "Tamamlandı" olurken cari 85 TL
  gecikmiş gösterir; müşteriye giden metin de bunu yazar (devirsizde 0). GÖRÜŞ.
- Eksi kasanın devri: aktif karakterli hesabın alacak bakiyesi vergi incelemesinde kayıt dışı gelir sorusu doğurabilir (GÖRÜŞ; tebliğ metni DOĞRULANMADI). Program uyarıyor; durdurmaması kullanıcı kararı.
- Öbür para satırları (kilit altında iki kart, ikinci yıl sonu, fazla bağlanmış tahsilat): bakiye ve defteri değiştirmediği sürece etki yazıldığı gibi. Yaygın program belgesiyle karşılaştırılmadı; GÖRÜŞ.

## SONRAKİ SÜRÜME
D-1 … D-9. (Hız: fark edilir yavaşlama görülmedi.)

## DOĞRULANMADI
VUK m. 323 (şüpheli alacak) ve Tekdüzen Hesap Planı 100 hesap açıklaması resmî siteden okunamadı (mevzuat.gov.tr zaman aşımı; aramada yalnız ikincil kaynak). Bu maddelere dayanan bulgu yazılmadı.

## DENENMEYEN
- Otomatik Ödeme Hatırlatma önizlemesi (Yine de Ekle, elenme nedenleri): gerçek Meta bağlantısı ister, yasak. Yerine karttaki sayı ve elle metin / ekstre metni karşılaştırıldı.
- Üç ve daha çok kart; ikinci yıl sonu devri; Windows; e-Fatura / e-Arşiv'li fatura; muhasebe rolüyle Birleşik Rapor; sınırsız kombinasyonda şüpheli + iki iade. Süre önceliği nedeniyle.
- 2.5.3 sütununda "bakılmadı" yazan DÜŞÜK'ler.

## Okunan dosyalar
ms-254-istem.txt, ms-ux-kararlar.md, MALI-MUSAVIR-AJANI.md, CLAUDE.md, docs/2.5.4-DEGISIKLIKLER.md, docs/2.5.3-DEGISIKLIKLER.md (yalnız "vade" araması), kılavuz PDF'i, kendi ms-254-* dosyalarım ve yukarıdaki
ihlal dosyası.
