GERİLEME / KARARA AYKIRI bulgu VAR: 1 ORTA (A, Mahsup Et). B'de (eksi kasa) bulgu YOK. YÜKSEK yok.

Ağaç t254-d1b4 (735a6be26), eski t254-d1b3 (fecd94e01), devirli dosyalar v2.5.3'ün gerçek kodundan. Betikler ve ham çıktılar: /root/destek-ortam/dk-d1b3 (betik/, *.log, *.json).

## ORTA-1 — kalkan kalem sonraki yenilemede GERİ GELİNCE Mahsup Et kaleme dönmez
Aykırı olduğu kararlar: "devirli = devirsiz" (S-KD3-3 = a) · "Devri Yenile, kullanıcının devirden SONRA değiştirdiği bağı korur" (S-YEN-1 = A).
Üretim (a1-hazirla.mjs + a1.mjs + planA.mjs; Gm-yeni / Gm-eski / Gm-siz):
1. v2.5.3: 01.12 fatura f 900 (3 taksit), 10.12 bağsız tahsilat 900, 11.12 fatura f2 300 (vade 20.01), 02.01 elle borç 500, 03.01 f'den iade 300; 05.01 devir.
2. Yeni sürüm, 06.01: 300'lük alış faturası f2'nin devir kalemiyle Mahsup Et.
3. 10.01 Devri Yenile (düzeltmesiz): kalem sürüm farkıyla kalkar; bağ '' + künye.
4. Devri Yenile: Aralık tahsilatı 900 → 600. f2 kalemi 300 ile geri gelir, mahsubun bağı '' kalır.
| | Bakiye | Gecikmiş | Açık Faturalar |
|---|---|---|---|
| t254-d1b4 | 500 | 200 | f2, 300 açık |
| devirsiz eş | 500 | 500 | boş |
| t254-d1b3 | 4. adım durur (Mutabakat kırmızı) | | |
Mutabakat yeni sürümde yeşil: fark sessiz. Üçüncü yenileme düzeltmez; ikinci yıl devrinde f2 300 açık olarak 2028'e geçer (Gm2-yeni).
Denetim (planK): aynı düzeltme İLK yenilemede yapılırsa kalem hiç kalkmaz, bağ korunur, sonuç 500 / 500 / boş. Yani sayı yenileme sırasına bağlı.
Kök neden: renew.mjs 5. adım yalnız kalkan kalemin bağını çevirir (`kullanici: true`); kullanıcı künyesinin belgesi yeni planda yeniden açık kalemse bağı geri kuran yol yok.
En küçük düzeltme önerisi: aynı adımda, alanı '' olan ve devir_run = '' künyesinin belgesi newPlanItems'ta bulunan satır için bağı kaleme yönelt. DİKKAT: kullanıcı ara yerde bağı kendisi kaldırdıysa künye bugün yine duruyor (B-yeni, O hücresi) → o satır bağlanmamalı; bağ elle değişince künye de silinmeli.
Aynı kök neden tahsilat, sonradan bağlanan tahsilat, iade ve çekte de var (Gecikmiş 200 ↔ 500, f2 300 açık); t254-d1b3 aynı sayıları verdiği için gerileme değil, düzeltme ortak.

## BAŞ MİMAR YORUMLARI
- (A) "künye silinmez, ikinci satır açılmaz, Mutabakat yeşil": DOĞRU (5 bağ türü, 4 yenilemeye kadar; araya bağ değiştirme / kaldırma, tahsilat ve çek silme, iade iptali, karşılıksız çek).
- (A) "Üst üste kaç yenileme olursa olsun sayılar aynı": düzeltmesiz yenilemede DOĞRU; kalem geri gelirse YANLIŞ (ORTA-1).
- (B) DOĞRU (aşağıda).
- BİLİNEN SINIR "yalnız kart ile fatura payı ayrılabilir, bakiye aynı": EKSİK; Gecikmiş ve Açık Faturalar da ayrılabiliyor (ORTA-1).

## B — denenen, sorun çıkmayan
- 64 rapordan 63'ü (cari-ekstre okunmadı) × 4 dönem, Kasa, Nakit Akış, Mizan, Yevmiye, Genel Bakış, Mutabakat: devirli ↔ devirsiz; YALNIZ eksi kasada çıkan fark 0 (artı kasa denetim çifti, b2.log). Eksi açılış dönem çıkışına girmiyor: Devir −1.194,49, giriş 350, çıkış 30.
- −987.654.321,13 + eksi banka (−250,55) + kilitli Aralık + Ocak'ta artıya dönen; öbür şirket artı: devir tamam, 519 = 0, gider yok (b3-yeni.log).
- Yenile eksi → artı 0,01 → sıfır → eksi 700,35 → düzeltmesiz; Devri Geri Al; ikinci yıl devri (−1.372,15) ve onun geri alınması: Kasa = Mizan 100 = Genel Bakış, Mutabakat yeşil.
- Açılış formu: eksi satırda boş / −1 / 5 → 409, tutar "-987.654.321,13 TL" yazılı; aynı tutar → değişiklik yok. Artı kasada elle açılışın 13 yolu ve devrin satırının 5 yolu t254-d1b3 ile aynı kod ve cümle.

## KULLANICIYA SORULMALI
ORTA-1: (a) künyeli bağ, kalem geri gelince yeniden kurulsun (öneri; S-YEN-1 = A'nın devamı) · (b) uç durum böyle kalsın (BİLİNEN SINIR olarak yazılır). Koşulu dar: 2.5.3 ve öncesinin devri + devirden önce yazılmış Ocak iadesi + ilk yenilemeden sonra Aralık düzeltmesi. Yaygın programlarda nasıl: okunmadı.

## SONRAKİ SÜRÜME
- Tahsilat / iade / çekte aynı kök neden (ORTA-1 düzeltilirse birlikte kapanır).
- Eksi açılışta "değişiklik yok" yanıtının gövdesi kind "in" + eksi tutar döndürüyor (cash.mjs); ekranda etkisi görülmedi.
- Kalkan kalemin faturasına devirden sonra yazılan iade Açık Faturalar'da "Borç (Satıştan İade) 300" gösteriyor; t254-d1b3'te de aynı.

## DOĞRULANMADI
Yok.

## DENENMEYEN
Ekran yürüyüşü ve ekran görüntüsü; PDF / Excel çıktıları; mobil özet; Anlık Durum ayrıca; yedekten geri yükleme (yalnız yedek alındı); 'Kasa Açılışından Önce Tarihli Hareket' uyarısının eksi açılışla tetiklenmesi; tahsilat kartındaki 'Arşiv 2026 · Fatura No' metni (künye veri tabanından okundu); iadede kalan miktar; v2.5.2 devri; ödeme (tedarikçi) yönünde kalkan kalem; mahsubun araya giren silinmesi; silinen tahsilat / çekin Silinenler'den dönüşü (çöp listesi 0 okundu, geri yükleme koşulmadı); TZ=Europe/Istanbul.
Süre: ana yanıt 40 dakikayı birkaç dakika aştı (koşu yeri bekleme).
