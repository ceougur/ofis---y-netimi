# teklif-devir — RAPOR

## 1. SONUÇ
Teklif ve sipariş devirden, Devri Yenile'den, Devri Geri Al'dan, ikinci devirden, yedekten ve eski sürümden doğru geçiyor. Kalan hesabı zaten doğruydu, para yoluna dokunulmadı. Dört küçük eksik kapandı (bölüm 3). Arama sırasında v2.5.7'de de olan iki devir hatası bulundu (7.1, 7.2); düzeltilmedi, kullanıcıya sorulacak. Taban 23d041078, göç yok.

## 2. Kabul tablosu (100 sandalye × 30 TL; sayılar elle yazıldı; devirli = devredilmemiş ikizi, bütün ekran ve raporlarda)
| Örnek | Beklenen = bulunan |
|---|---|
| 60'ı Aralık'ta, 30'u Ocak'ta | kalan 10, borç 2.700 |
| 25'i 31 Aralık'ta, 15'i 1 Ocak'ta | kalan 60 |
| Tamamı Aralık'ta, Ocak'ta 10 iade | Tamamlandı kalır, borç 2.700 |
| Aralık'ta kapatılan / iptal edilen | Kapatıldı 30 / 70 · İptal Edildi; yeniden açılınca 70 faturalanır |
| Kapora 1.000 Aralık'ta, 5 taksitli fatura Ocak'ta | 5 × 400, borç 2.000 |
| Kaporalı taksitli fatura Aralık'ta, 300'lük iadesi Ocak'ta | 100 + 4 × 400, borç 1.700; iade iptalinde 5 × 400 |
| Eski borcu 300 olan müşterinin 1.000 kaporası | 5 × 460, borç 2.300 |
| Devri Yenile'de Aralık faturası iptal / 60'tan 20'ye | kalan 30 → 90 · 10 → 50 |
| İkinci devir: 20 + 30 + 10 üç yılda | kalan 40; 41 yazılamaz |
| Arşiv dosyası yok / bozuk (iki yıl için ayrı) | "Kalan Hesaplanamıyor", fatura 409; dosya dönünce 40 |
| Numara | SIP2027000001, TKF2027000001; eski belge numarasını korur; silinen SIP2026000003'ün yerine 4 verilir |
| v2.5.5, v2.5.6, v2.5.7'nin gerçek dosyası, o sürümün kendi devriyle | bakiye aynı; sipariş 70 / 30; Yenile, Geri Al ve yeniden devir tamam |

## 3. Değişen dosyalar
- `server/lib/devir/{plan-reader,plan,report}.mjs`: Devir Raporu › Listeler'e "Yeni Yıla Geçen Teklif ve Sipariş" satırı (silinenler sayılmaz; hiç yoksa satır yok).
- `server/app.mjs`: oturumda Silinenler'den geri yüklemenin reddi yolu söyler.
- `server/lib/invoice-order.mjs`: oturumda siparişli faturanın miktarı artırılınca kendi cümlesi (azaltma ve iptal serbest).
- `client/assets/hof-teklif.js`: arşiv açılamayınca kart "Bu siparişten fatura kesilmedi" diyordu, yanlıştı; aynı neden dört kez yazıyordu, bir kez yazar.
- Sınama: `test/siparis-devir-258`, `test/siparis-guncelleme-258`, iki fixture, `senaryo-devir-fatura-258`'e 8. adım (yeni CI işi yok).
- Komşu ajanların dosyalarına dokunulmadı.

## 4. Beklentisi değişen test
Yok.

## 5. Eski kod, mutasyon, rastgele dizi
- Eski kod (taban kopyası): rapor satırı yok, Silinenler'in reddi genel cümle, ekranda 8. adımın 2 denetimi kırmızı ("kesilmedi", 4 kez). Öbür hücreler tabanda da yeşildir (koruma sınaması); dişleri mutasyonla ölçüldü.
- Mutasyon 11 / 11 yakalandı: arşivi okuma · kesim günü bir gün kayık · kesim günü arşivini kapalı sayma · oturumda siparişten fatura · oturumda teklif ucu · yalnız son arşiv · sütunsuz arşivi okunamadı sayma · açılamayan arşivi atlama · Geri Al sayımı · raporda silineni sayma · arşivde iptali sayma.
- Rastgele ikiz (sipariş, parça fatura, taslak, düzenleme, iptal, silme, geri yükleme, iade, iade iptali, stoktan iade, kapora, borç silme, kart ve çek tahsilatı; iki devir + Devri Yenile): 11 tohum × 300 (3'ü İstanbul saatiyle) ve 5 tohum × 400 işlem; ayrılan 0. Her adımın yanıtı da karşılaştırılır.
- Tohum 25 ilk koşuda durdu, nedeni 7.2'dir; o gün işlenen çek üreteçten çıkarıldı, yeniden koşuda fark 0.

## 6. DENENEN / DENENMEYEN / BİLİNEN SINIRLAR
- DENENEN: komşu 230 test dosyası (bütün `*devir*`, sipariş, teklif, kapora, ikiz, yetki, arşiv, kaynak tarayıcılar) tek tek: 2.443 test, 0 kırmızı, 0 atlanan · iki yeni dosya İstanbul saatiyle 27 / 27 · e2e `kanit.mjs kos` GEÇTİ: devir-fatura-258 23, siparis-fatura-258 57, teklif-258 151 (ham çıktı `docs/kanit/2027-01-01`) · ekran 1366 × 768 ve 390 × 844: yeni yıl, arşiv yılı, oturum, rapor, arşiv yokken; görüntülere bakıldı, ret cümleleri ekrandan okundu.
- DENENMEYEN: tam `npm test`, bütün e2e yığını, Windows, kâhin koşuları, 100 binlik ölçüm. Arşivi yeniden adlandıran sınamalar Windows'ta ilk kez CI'de koşacak. Devir 002'de denendi; ilk şirketin (001) devri `siparis-fatura-258` ve `teklif-baglar-258`'de.
- BİLİNEN SINIR: oturumda siparişten yeni fatura yazılmaz (kural 14); unutulan Aralık faturası siparişe bağlı yazılacaksa yol Devri Geri Al'dır.
- Oturumda Yenile, yeni yılda kartına tahsilat ya da iade bağlanmış Aralık faturasının iptalinde nedenini yazıp durur (eski kural); rastgele dizi bu faturaları seçmez.

## 7. Yeni bulgular (düzeltilmedi; ikisi de v2.5.7'nin gerçek koduyla üretildi)
1. **Uç durum değil · Devirden sonra tekrarlayan fatura durur.** Kiracıya 10 Aralık'ta 5.000'lik fatura kestiniz, "her ay tekrarla" dediniz. Devredilmeyen dosyada Ocak, Şubat, Mart taslakları hazırlanır; devirli dosyada hiçbiri gelmez ve program bir şey söylemez. Ön denetim ise "tekrar yeni yılda bu taslaktan sürer" diyor. Neden: şablon fatura arşive ayrılıyor, `routes/invoices.mjs` `runRepeats` şablonu bulamayınca sessizce geçiyor; plandaki taslak kopya hiç yazılmamış.
   - A (ÖNERİ): Tekrar yeni yılda da sürsün; program kalemleri arşivdeki faturadan okusun.
   - B: Sürmesin; ön denetim "tekrarı yeni yılda yeniden kurun" desin, listeyi versin.
   - C: Böyle kalsın.
2. **Uç durum · 1 Ocak'ta işlenen devreden çek, ERTESİ yılın devrini durdurur.** 600'lük müşteri çeki 31 Aralık'ta elinizde; 1 Ocak tarihiyle tahsil edildi ya da karşılıksız çıktı. İlk devir olur, Mutabakat yeşildir. Ocak 2028'deki devir "Alınan Çekler 600 TL tutmuyor" diye durur; yazdığı yol sonuç vermez. 2 Ocak tarihli işlemde olmaz. Neden: `plan-reader.mjs` `chequesAt`, aynı günün olaylarında devrin kendi satırını en son sayıyor.
   - A (ÖNERİ): Düzeltilsin (devrin satırı o günün ilk olayı sayılır).
   - B: Çek işleminde 1 Ocak tarihi uyarılsın.
   - C: Uç durum, böyle kalsın.
3. **Uç durum · Arşiv dosyası kaybolunca gösterilen yol ekranda yok.** İletiler "Devir Yedekleri'nden 2026 arşivini geri yükleyin" diyor; o listede yalnız Doğrula düğmesi var, geri yükleme düğmesi yok (`hof-devir-yedekleri.js:31`).
   - A (ÖNERİ): Cümle "destek ekibini arayın; arşiv devir yedeğinde duruyor" desin.
   - B: Listeye "Arşivi Geri Yükle" düğmesi eklensin (sonraki sürüm).
   - C: Uç durum, böyle kalsın.

## 8. Ekranda değişen sözler
- Devir Raporu: "Yeni Yıla Geçen Teklif ve Sipariş" · "1 teklif, 2 sipariş — kendi numarasıyla arşivde de yeni yılda da durur".
- Sipariş kartı, arşiv açılamazken: "Arşivi açılamayan yılda kesilen faturalar burada görünmez."
- Oturum: "SIP… siparişinden yazılan faturanın miktarı devir düzeltme oturumunda artırılmaz: … Miktar burada azaltılır, fatura iptal edilir; fazlası için oturumu bitirip siparişten çalışma yılında yeni fatura yazın." · "… oturumunda Silinenler'den geri yükleme yapılmaz; …"
- Kılavuz (öneri, tek cümle): "Yıl sonunda teklif ve siparişleriniz kendi numarasıyla yeni yıla geçer; siparişin kalanı geçen yıl kesilen faturalar düşülmüş gelir."
