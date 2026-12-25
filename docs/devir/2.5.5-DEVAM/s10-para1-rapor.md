YÜKSEK / ORTA VAR (3) — üçü de gösterilen sayı yanlışı (YÜKSEK yok); bakiye, Gecikmiş, kasa, stok, KDV, mizan ve Mutabakat her adımda doğru
Aday yerel aday (t255-aday) · mali müşavir gözü (para1) · kod görülmedi · 25.12.2026. Lisanslı SMMM görüşü yerine geçmez.

## BULGULAR
### 1. ORTA · Fatura listesi ve Açık Faturalar raporu: carisi değiştirilip eski carisine döndürülen peşinatlı fatura HİÇ ÖDENMEMİŞ görünür
- Adımlar (ofiste 10 kadar cari ve faturadan sonra her seferinde olur; boş dosyada olmaz): Ali Akın'a satış faturası 1.000 TL, 500 TL nakit peşin, kalan açık. Fatura → Düzenle → cariyi
  Jale Jan yap → Değişiklikleri Kaydet. Fatura listesine bak. Yeniden Düzenle → cariyi Ali Akın'a geri al → Kaydet.
- Beklenen: listede Kısmen Ödendi, Açık 500. Görülen: listede "Açık", Açık 1.000; listenin Açık toplamı ve Raporlar → Açık Faturalar da 500 fazla. Fatura kartı, cari bakiyesi, kasa, mizan doğru (500).
  Çekli, havaleli, POS'lu peşinatta da aynı. Yeniden kendi verimde: 3.259,20 TL'lik fatura, 2.200 ödenmiş; liste 3.259,20 açık, kart 1.059,20.
- Program kapanıp açılınca ya da o cariye yeni bir hareket girilince düzelir (defter bozulmuyor, gösterilen sayı eski kalıyor).
- YALNIZ GERİ DÖNÜŞTE DEĞİL: yanlış seçilmiş cari tek kez düzeltilince de oluyor (hedef carinin daha önce hareketi varsa, her seferinde değil). 19 cari değişikliğinin 10'unda liste yanlış
  kaldı, 6'sı fatura o cariye ilk kez gidiyordu (rep8.mjs, 26.11.2026 saatiyle).
- 2.5.4: AYNI (yayında da var; rep3.mjs iki sürümde). Sıklık: ayda bir (peşinatlı faturada yanlış cari seçilip düzeltildiğinde). Etki: ödenmiş peşinat borç sanılır; müşteriden ikinci kez istenebilir.
- Resim: bulgu1-liste.jpg (listede Açık 1.122,00) ↔ bulgu1-kart.jpg (aynı fatura Ödendi).
- Betik: /root/destek-ortam/s10/para1-255/rep3.mjs <adres> 2026-11-05 n,c,n,c (iki üç kez koş; '<<<FARK' satırı); rep8.mjs <adres> ('FARK' satırları).

### 2. ORTA · Taksit kartı: Borç Yaz satırı taksitlendirildikten sonra düzeltilir ya da silinirse kartın Kalan'ı eski tutarda kalır
- Adımlar (26.11.2026): cariye Borç Yaz 900 TL (vade 05.12). + Taksit Planı → Carinin Mevcut Borcu, 900 TL, 3 taksit. Cari kartında o Borç Yaz satırını ✎ ile 600 yap. Sonra 600 TL tahsilat gir.
- Beklenen: düzeltmeden sonra kart Kalan 600, tahsilattan sonra 0 (cari bakiyesi gibi). Görülen: düzeltmeden sonra Kalan 900 (taksit satırlarının toplamı 600); 600 tahsil edilince bakiye 0,
  kart Biten'de ama Kalan 300, cari kartında "Taksitten Kalan (bakiyeye dahil) 300". Borç satırı silinirse (1.111 TL'lik örneğim) cari 678 alacaklı, kart yine Kalan 433, bütün taksitler "Ödendi".
- Aynı işi faturayla yapınca (tutarı düşür, iade, iptal) kart doğru küçülüyor; eksik olan yalnız Borç Yaz satırı.
- 2.5.4: AYNI. Sıklık: seyrek (yanlış yazılmış veresiyeyi taksitlendirdikten sonra düzeltme). Etki: müşteriye / ekstreye olmayan borç yazılır. Bakiye, Gecikmiş, mizan doğru.
- Betik: /root/destek-ortam/s10/para1-255/rep4.mjs <adres> (saat 26.11.2026; 'C' satırları).

### 3. ORTA · Mevcut Borç taksit kartı açıldıktan sonra faturaya peşin ya da çek eklenince kart Kalan'ı düşmez (ÇEK BÖLÜMÜNÜ BU SÜRÜM GETİRDİ)
- Adımlar (26.11.2026): cariye 900 TL hizmet faturası, açık hesap, vade 05.12. Cari kartında + Taksit Planı → Carinin Mevcut Borcu 900, 3 taksit, ilk vade 05.12. Sonra faturada Düzenle →
  (a) + Çek / Senet 120 TL ekle, kaydet; ya da (b) + Nakit 70 TL ekle, kaydet.
- Beklenen: (a) bakiye 780, kart Kalan 780; (b) bakiye 830, Kalan 830. Görülen 2.5.5: (a) bakiye 780, taksit satırları toplamı 780, kart üstünde Kalan 900; (b) bakiye 830, satırlar 830, Kalan 900.
  Kalan ödenince ((b)'de 830) bakiye 0, kart Biten'de, Kalan 70.
- 2.5.4: (a) DOĞRU (Tahsil Edilen 120, Kalan 780) → bu sürüm bozdu; (b) aynı yanlış yayında da var. Peşini 200 → 300 yapmak da (b) gibi.
- (a) sürerse: eklenen çek karşılıksız çıkınca bakiye 900, kart Kalan 900 ama taksit satırları 780'de kalıyor (2.5.4: 900 / 900 / 900). Ekrandan da görüldü (20.12, Rana Rüzgar; bulgu3-kart.jpg).
- Aynı parayı Çek / Senet Al (fatura seçili ya da değil), Alacak Yaz, cariden tahsilat ya da fatura kartında + Tahsilat Ekle ile girince kart doğru düşüyor.
- Sıklık: ayda bir / seyrek (veresiyeyi taksitlendirdikten sonra müşteri çek getirir ve faturaya işlenir). Etki: müşteriye verilen Taksit Ekstresi PDF'inde satırlar 300 + 300 + 180, altındaki Toplam Kalan 900,00 yazıyor; borç fazla söylenir. Bakiye, Gecikmiş, mizan doğru.
- Bulgu 2 ile aynı aile: kartın Kalan'ı, taksit satırlarının toplamından ayrılıyor. En küçük öneri: karttaki Kalan, taksitlenmemiş tutar + satırların kalanı olarak yazılsın.
- Betik: /root/destek-ortam/s10/para1-255/rep5.mjs ve rep9.mjs <adres>.

## §10 SATIRLARI (02.11 – 20.12.2026; 17 cari ve deneme carileri, 28 belge, 6 evrak)
| Satır | Yürünen adımlar | Elle hesap ↔ ekran | Dokunmadan kaydet |
|---|---|---|---|
| 2 Cari | Yeni cari, kart düzenle; Borç Yaz / Alacak Yaz (vade, beklenen gün, indirim); tahsilat nakit / havale / POS; ödeme nakit / havale / kart; tutar, gün, yol değiştir; sil, geri yükle; ekstre PDF; Gider Ödemesi iki ay (borçsuz, borcu olan, borç vermiş, hem alış hem satış; baştan ve sonradan işaretli aynı sonuç); şüpheli + tahsilat + iade | Tuttu (ör. Cem 1.111 − 666 − 45 = 400; Nur 10.000 ödeme → 3.000 borç, 7.000 gider, bakiye 0) | Cari kartı 17, stok kartı 4; hareket satırları 05.11, 16.11, 20.12: değişen yok |
| 3 Taksit | Yeni borç ve mevcut borç kartı, dağıtım, vade / tutar / not düzenle, + Taksit, karttan ve cariden tahsilat (eksik, tam, fazla), Fazlasını Avans Yaz, Kartı Kapat / Yeniden Aç, sil / geri yükle, ikinci kart, faturanın 5 → 6 → 2 → 5 adede değişmesi (420 · 420 söz verdi · 672 → … → ilk hâli) | Tuttu; TUTMAYAN bulgu 2 ve 3 | Kart Düzenle ve taksit ✎ (16.11, 20.12): değişen yok |
| 4 Fatura | Satış, alış, iki yönde iade, hizmet, serbest meslek (stopaj %20), taslak (nakit + POS + çek + 4 taksit); peşin / çekli / taksitli / vadeli; tutar, gün, cari, peşin düzenle; iptal (bir ay sonra, taksitli, alış + kart + ciro), sil, geri yükle; Kapatılacak Fatura, Mahsup Et (3.200; altına indirme reddi açık yazıyor) | Tuttu (Aralık'ta iptal: Kasım KDV'si 263,50 değişmedi, Aralık −434); TUTMAYAN bulgu 1 | 05.11, 16.11 ve 20.12'de açılabilen bütün belgeler (son turda 17 belge): vade, POS, provizyon, banka, evrak no, not aynı. Düzenlenemeyenlerin nedeni yazıyor |
| 5 Çek / senet | Çek al / ver, senet al, ciro, ciro geri al, ciro edilen çekin karşılıksızı, portföyde karşılıksız, tahsile ver, tahsil, ödeme, no / vade düzenle, sil / geri yükle, alışta portföyden ciro ve iptali | Tuttu (101 = portföy 300; karşılıksız 1.234 → Gecikmiş ertesi gün büyüdü) | 7 evrak: portföyde, ödenmiş, tahsil edilmiş, karşılıksız, ciro edilmiş: değişen yok |

Kapanış 20.12: Mutabakat Tutarlı; mizan 363.430,70 = 363.430,70; 120 8.274,50 − 320 17.840,00 − 336 55.000,00 = Cari Listesi −64.565,50; 100 = kasa 19.155,00; 102 = 41.972,20; KDV Özeti ayları elle aynı; stok Un 12, Bulgur 3, Deterjan 19.
GÜNCELLEME (2.5.4'te 08.10 – 03.12.2026 kurulan 17 carili veri, `cp -a`, yeni kod): bakiye, Gecikmiş, kasa, banka, stok, KDV, mizan aynı. Değişen yalnız belgede yazılı kart Kalan'ı (Alacak Yaz 1.801 → 1.701; alış 504 → 394) ve iki hesap adı.
İKİ SÜRÜM FARKI: aynı rastgele sıra (16 tohum × 45–50 adım, API) iki sürümde yürütüldü; mutabakat hep tutarlı; baktığım farklar belgede yazılı düzeltmelerle uyumlu (düzenlenen faturada kapama yerinde kalıyor, kart Kalan'ı, ikinci kart sınırı); farklı adımların hepsi tek tek açıklanmadı.

## DÜŞÜK
- Kart Kalan'ı 1.301 iken karttan 1.500 tahsilat sorusuz alındı (500'ü cariden "taksit dışı" alınmıştı); Kalanı Aşan Tutar sorusu yalnız kartın kendi tahsilatına bakıyor. Fazla 199 avans oldu, sayı doğru.
- "Yeni Borç" kartında Kayıt Tarihi carinin kayıt gününden geliyor: 16.11'de açılan 1.801 TL'lik kartın borcu ve geliri 02.11'e yazıldı; eski carilerde borç geçmiş aya düşer (2.5.4'te denenmedi).
- Düzeltme penceresinde Gider Ödemesi kutusu, ödeme borcu aşmasa da görünüyor (yeni ödemede görünmüyor).

## KULLANICIYA SORULMALI
Yok. Bulgu 2 ve 3'te kural zaten yazılı: kartın Kalan'ı taksit satırlarının toplamıyla aynıdır (2.5.5-DEGISIKLIKLER §5).

## DOĞRULANMADI
- İki sürüm farkında 33, 37 ve 46 numaralı tohumlarda taksitin hangisinin kapandığı değişiyor; nedeni düzenleme sırası ya da sürücünün kart seçimi sanılıyor, kesinleştirilmedi (bakiyeler 46 dışında aynı).
- Bulgu 1'in tek yönlü hâli (rep8) 2.5.4'te koşulmadı; geri dönüşlü hâli (rep3) iki sürümde koşuldu.
- Bulgu 1'de hangi cari değişikliğinin yanlış kaldığının tam koşulu (kod görülmedi); 19 değişikliğin 10'unda oldu.

## DENENMEYEN
- e-Belge gönderimi, Ödeme Hatırlatma, yıl sonu devri, telefon (öbür incelemecilerin satırları). Döviz, tevkifat, istisna: süre. Fiyat Farkı Faturası, Nihai Tüketici, Tekrarla: süre.
- Fatura "Taksite Say", Bankadan Geri Al, senet verme, stok penceresinden giriş / çıkış, KDV Mahsup Fişi, Toplu Taksitlendir: süre.
- Excel'de yalnız Mizan indirildi (içeriği satır satır okunmadı); PDF'te Cari Ekstre, Taksit Ekstresi, Mizan, Açık Faturalar okundu.
- Cari yetkisi kısıtlı kullanıcı, iki kişi aynı anda: bu satırların dışında.

## Okunan dosyalar
Görev metni, docs/2.5.5-DEGISIKLIKLER.md, kılavuz PDF'i (7–25. sayfalar), docs/erp/MALI-MUSAVIR-AJANI.md §2 §3 §5, s10/arac (s10.sh, yard.js, kit.mjs, repl.mjs). Yasak klasör açılmadı.
Betikler /root/destek-ortam/s10/para1-255/: an.mjs (anlık görüntü + fark), rep3 – rep9.mjs, fuzz.mjs, fark.mjs, tur.sh, g254.mjs.
