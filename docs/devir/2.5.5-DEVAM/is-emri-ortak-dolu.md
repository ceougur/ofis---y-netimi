# 2.5.5 — İŞ EMİRLERİ VE KABUL BETİKLERİ: ORTAK METİN (iş emri yazan `ie-*` ve kabul betiği yazan `ka-*` ajanlar; program kodu YAZILMAZ)

2.5.4 yayımlanınca kodu BAŞKA ajanlar yazacak ve YALNIZ iş emrini okuyacak (tasarım ve çürütme notlarını görmeyecek). Ana oturum kabul betiğini onların koduna karşı koşacak; kodu yazan betiği görmez. Yanlış bir cümle yanlış kod demektir.

## 1. Yanıtlanmış kararlar (kullanıcı, 23.12.2026, yedi soruya AYNEN: "Hepsinde öneri" → hepsi A). KURALDIR, yeniden açılmaz.
- S-255-1 = A: 28 Aralık'ta kesilen fatura 3 Ocak'ta iptal edilirse 2026'dan düşer: Aralık açıksa (kilitsiz, KDV mahsubu yapılmamış) ters kayıt 31 Aralık'a yazılır; Aralık'ın KDV mahsubu yapılmışsa program iptali kabul etmez: 'mahsubu geri alın ya da iade faturası kesin' der.
- S-255-2 = A: iptalin izi yalnız Ana Defter'dedir (Yevmiye, Büyük Defter, Mizan, mali tablolar, KDV Özeti). Cari ekstresi, formda girilmiş peşin tahsilat ve kilitli ay kuralı (kilitli aydaki fatura iptal edilmez) BUGÜNKÜ GİBİ.
- S-255-3 = A: iptali deftere yazılmış belge ve KDV'si mahsup edilmiş aydaki kaydedilmiş fatura 'Sil' ile silinmez; ilki 'İptal Edildi' diye kalır, ikincisinde 'İptal Et'i kullanın' denir. Taslak ve etkisiz belge bugünkü gibi silinir.
- S-255-6 = A: karşılığı girilmemiş ödeme ('Verilen Avans') Ödeme Hatırlatma'ya ve toplu gecikmiş borç iletisine sayılmaz; cari kartındaki Gecikmiş Borç sayısı DEĞİŞMEZ (S-C5C-2 = A ve OH-1'e TEK istisna).
- S-255-7 = A: şüpheli müşteride faturanın açığını aşan bağlı tahsilat, Dönem Kilidi varken de kilitsizdeki gibi sıradaki borçtan düşer (fatura açığı 600, tahsilat 800, ikinci fatura 500 → 300 kalır). S-255-19 = A (24.12.2026): ilk faturada iade olsa da olmasa da aynı; kayıt reddedilmez.
- S-255-9 = A: carinin alışıyla kapanan taksit kartın Kalan'ından da düşer (kart 900, alış 100 → Kalan 800; Alacak Yaz'da da böyle: S-254-KART-KALAN = B).
- S-255-10 = A: para, go ve fatura bulgularını ana oturum düzeltir; rapor ve ekran paketlerininkini yeni ajan; her düzeltmeye ayrı bağımsız göz.
SORULMADAN VERİLEN (plan F, teslim notunda gösterilir): Değersiz Alacak'ta fazla karşılık 644'e gelir (S-MMI-5'in onaylı metni) · faturaya bağlı ödemenin fazlası gider yazılmaz, cümle 'Otomatik'e yönlendirir · eski sürümle devretmiş şirketin sayısı kendiliğinden değişmez,
Devri Yenile düzeltir · 'Yeni Borç' kartının borcu ikinci kez taksitlendirilmez (SK-57 = A) · defter kuralının sürüm numarası hiçbir pakette yükselmez.

## 2. Kaynaklar (çelişirse SIRA bu)
1. Yukarıdaki kararlar ve paketin kullanıcı kararları (metinde adıyla) · 2. `docs/devir/2.5.5-PLAN-TASLAK.md` (B, C, C.1, D, F, G) · 3. `docs/devir/2.5.5-DEVAM/<paket>-curutme.md` (itiraz haklıysa tasarımı DEĞİŞTİRİR) · 4. `docs/devir/2.5.5-DEVAM/<paket>-tasarim.md` ·
5. `docs/erp/MUHASEBELESTIRME-KURAL-KITABI-EK-3.md` (defter / KDV kuralı; sorusu olan yer yukarıdaki kararla kapandı) · 6. `docs/devir/2.5.5-DEVAM/zemin-girdi.md` (ORTAK ZEMİN: bu işler ajanlardan ÖNCE ana oturumca girer; adları sabittir).
Belge kökü `/home/user/ofis---y-netimi/` (SALT OKUNUR). Satırlar çok uzundur, düzenli ifadeli grep TAKILABİLİR: `python3 -I` ile satır satır, keserek oku.
Program (SALT OKUNUR): `/root/destek-ortam/ana-yk/taban-255` = 2.5.4'ün son hâli (4dc6c5185). Tasarımların dosya:satırları bir önceki adaya göredir → iş emrine giren HER dosya:satırı bu ağaçta KENDİN açıp doğrula; işlev adı da yazılır (satır kayabilir).

## 3. Çalışma yeri, koşu, kayıt
- Yazabildiğin TEK yer: `/root/destek-ortam/255-dalga1/<paket>/`. Depoya, program ağacına, başka klasöre yazma; commit / push yalnız `bash /root/destek-ortam/255-dalga1/yedekle.sh <paket>` ile (kendi yedek dalın; her biten parçadan sonra).
- Betik koş: `bash /root/destek-ortam/255-dalga1/kos.sh <paket> <betik.mjs> [--bugun]` (ortamı kurar, ortak kuyruktan geçer, çıktı `<betik>.out`; başka program kökü için başına `KOK=<yol>`). Bash aracına `timeout: 600000` ver. Aynı anda TEK koşu;
  makinede 2.5.4'ün son testleri önceliklidir, bekleme uzayabilir: beklerken yaz. Tam test, tarayıcı yığını, `npm ci`, `playwright install` YOK.
- Veri programın kendi API'siyle üretilir; saat sahte (`config.now`; test/fixtures/para-254-ortak.mjs, test/helpers.mjs örnek). Uydurma ad, telefon 0500 111 22 33. Canlı hizmete istek, müşteri verisi, `/root/.claude/uploads`, `/root/destek-ortam/guvenlik` YOK. pkill / killall / joker silme YOK. Dosya `mv … /dev/null` ile ATILMAZ (aygıtın yerine geçer, makinedeki bütün koşuları bozar): kendi dosyanı tam yoluyla `rm` ile sil.
- Kendi arka plan işin sürerken rapor verip bitirme. HEDEF 45 dk; 70. dakikada bitmemişse elindekini teslim et, kalanı DENENMEYEN'e yaz.

## 4. Sınır
- Yeni özellik, yeni uyarı, yeni ayar önerilmez; EN KÜÇÜK çözüm. Para / kapama / defter / KDV kuralı EKSİKSE uydurma: notta 'KULLANICIYA SORULMALI' (örnekle, terimsiz; A / B / C, öneri şıkkın yanında; "Uç durum böyle kalsın (BİLİNEN SINIR olarak yazılır)" da bir şık).
- KARAR ÇELİŞKİSİ (kullanıcı, AYNEN: "eskiden verdiğimiz doğru kararlarla yeni kararların çelişmemesine de dikkat edelim."): eski kararla çelişen madde bulursan iş emrine YAZMA, iki kararı yan yana notuna yaz.
- SONRAKİ SÜRÜME BIRAK (kullanıcı, AYNEN: "yapılan işlerde döngüye girmeyelim detaylara boğulup, programı yada kullanıcıyı etkileyemem hususları 2.5.1 sürümüne bırakalım"): programı ya da kullanıcının gördüğünü değiştirmeyen husus notta tek satır 'SONRAKİ SÜRÜME'.
- Model adı hiçbir dosyaya yazılmaz.

## 5. İŞ EMRİNİN BİÇİMİ (`<ajan>-girdi.md`; en çok ~170 satır; sade Türkçe; kodu yazacak ajanın TEK kaynağı)
"Tasarıma bak" YAZILMAZ; kabul betiğinden söz edilmez. Bölümler:
1 KARARLAR (kullanıcının sözü tırnakta; baş mimar kararı öyle işaretli) · 2 BUGÜN NASIL (yalnız kod için gereken; dosya:satır + işlev) · 3 YAPILACAK (numaralı ve KESİN: işlev adları, istek / yanıt alanları, hata kodları, ekrandaki tam adlar ve cümleler; bir adımın sırası önemliyse yazılır) ·
4 DOKUNULMAZ · 5 KABUL HÜCRELERİ (no · adım · beklenen sayı · 'hangi yanlış kod hangi sayıyı verirdi'; beklenen KARARDAN elle hesaplanır, ders 59) · 6 TESTLER (yeni kalıcı test dosyasının adı; beklentisi değişecek testler ve hangi karardan; koşulacak dar liste) ·
7 KOMŞULAR (kendi `git grep` aramanla; komutunu yaz) · 8 KILAVUZA GİRECEK CÜMLE (en çok üç hap bilgi) ve görüntüsü değişen ekranlar · 9 BİLİNEN SINIRLAR · 10 DOSYA ALANI (dosya → işlev; plan C.1 sırasına uyar; aynı anda yazılan iki ajan aynı dosyaya girmez) · 11 HIZ (hangi istek ölçülecek, bütçe) ·
12 SIRA (ajanın adımları: hangi parça önce commit edilir ki öbür ajan bekleyebilsin).

## 6. KABUL BETİKLERİNİN BİÇİMİ (`kabul-<konu>.mjs`; her dosya ≤ 100 sn)
- Program kökü `process.env.KOK`; betiğe ağaç yolu gömülmez. Her hücre bir satır: `<no> | <kısa ad> | beklenen … | görülen … | TUTTU` ya da `TUTMADI`; hata fırlatan hücre öbürlerini durdurmaz (`HATA: …`). Son satır `hücre N · tuttu A · tutmadı B · hata C`; hepsi tuttuysa çıkış 0, yoksa 1.
- `--bugun`: betikteki `BUGUN_TUTMAZ` listesiyle karşılaştırır; birebir aynıysa 0, değilse farkı yazıp 1. Yeni davranışın hücreleri bugün KIRMIZI ve nedeni doğru (özellik yok — ders 38); 'DEĞİŞMEZ' hücreleri (kodun bozabileceği komşu davranış) bugün YEŞİL.
- BEKLENEN SAYI KARARDAN, ELLE: hesabın dökümü betikte yorum satırıdır; programın bugünkü çıktısından ya da tasarımın sayısından KOPYALANMAZ. Tasarımın / iş emrinin sayısıyla ayrışırsan önce kendi hesabını denetle, sonra notuna 'AYRIŞMA' diye yaz (ders 6).
- Her sayı, olası yanlış yolların her birinde farklı çıkmalı (ders 59). Sıra çeşitleri: aynı adlı iki cari, boş veri, ileri tarih, geri al / geri yükle, kilitli dönem, devir (paketi ilgilendiriyorsa).
- Ekranda: öğeyi görünen adıyla bul, gerçekten tıkla / yaz; sonucu ekrandan VE API / veri tabanından oku; sabit bekleme yok. Göreli ya da sahte saat.
- `not.md` (≤ 50 satır): iş emrinde bulduğun ÇELİŞKİ / EKSİK / BELİRSİZ (her biri için önerdiğin tek cümle) · AYRIŞMA · KULLANICIYA SORULMALI · DENENMEYEN.
