# 2.5.5 iş emri (ie-*) ve kabul betiği (ka-*) görev metinleri. Koşu: python3 docs/devir/2.5.5-DEVAM/is-emri-uret.py <taban ağacı> <taban commit'i>
# Ortak kurallar is-emri-ortak.md'de; burada yalnız pakete özgü olan yazılır. Üretilen ortak metin taban ağacını taşır: is-emri-ortak-dolu.md.
import io, os, sys
KOK = os.path.dirname(os.path.abspath(__file__))
TABAN, COMMIT = sys.argv[1], sys.argv[2]
D = "/root/destek-ortam/255-dalga1"
B = "/home/user/ofis---y-netimi/docs/devir/2.5.5-DEVAM"
ORTAK = B + "/is-emri-ortak-dolu.md"

IE = """Sen DestekOfis 2.5.5'in İŞ EMRİNİ yazan mühendissin; program kodu YAZMIYORSUN. Yazdığını, 2.5.4 yayımlanınca kodu yazacak ajan TEK KAYNAK olarak okuyacak.
ÖNCE baştan sona oku ve AYNEN uygula: `{ortak}` (kararlar, kaynaklar, sınırlar, biçim §5).

PAKET `{ad}` — {baslik}
TESLİM (`{d}/{ad}/`): {teslim}
{govde}
SON YANITIN (en çok 25 satır): dosyaların yolu ve satır sayısı; iş emrine tasarımdan FARKLI giren her şey (tek satır, nedeniyle); bölünme ve dosya alanı; KULLANICIYA SORULMALI varsa tam metni; eksik kalan.
"""
KA = """Sen DestekOfis 2.5.5'in KABUL BETİKLERİNİ yazan bağımsız denetçisin; program kodu ve iş emri YAZMIYORSUN. İş emrini başka bir ajan yazdı; sen aynı zamanda onun İLK BAĞIMSIZ OKUYUCUSUSUN: çelişki, eksik ve belirsizlik arar, gerekçesini kabul etmez, karardan ve koddan bakarsın.
ÖNCE baştan sona oku ve AYNEN uygula: `{ortak}` (kararlar, sınırlar, biçim §6).

PAKET `{ad}` — {baslik}
İŞ EMİRLERİ (SALT OKUNUR): {emirler}
TESLİM (`{d}/{ad}/`): {betikler}; `not.md`.
{ka}
YOL: 1. Kararları ve iş emirlerini oku; beklenen sayıları iş emrine BAKMADAN karardan elle hesapla, sonra karşılaştır. 2. Betikleri yaz, bugünkü programda koş (`--bugun` çıkış 0): yeni davranış kırmızı ve nedeni doğru, DEĞİŞMEZ hücreleri yeşil. 3. Her teslim parçasından sonra yedekle. 4. `not.md`.
SON YANITIN (en çok 25 satır): betik · hücre sayısı · bugünkü sonuç; iş emrinde bulduğun ÇELİŞKİ / EKSİK / BELİRSİZ (önerdiğin tek cümleyle); AYRIŞMA; KULLANICIYA SORULMALI; DENENMEYEN.
"""

P = {
 "go": dict(
  baslik="Gider Ödemesi ('Karşılığını da Yaz'), Alacak Yaz'ın nedeni (S-MMI-2 = A), Değersiz Alacak'lı caride uyarı (S-MMI-7 = A)",
  teslim="`go-sozlesme.md` (sunucu ile ekranın ORTAK sözleşmesi: istek / yanıt alanları, türleri, hata kodları ve cümleleri, örnek gövdeler; iki ajan da okur), `go-sunucu-girdi.md`, `go-ekran-girdi.md`",
  govde="""KARARLAR: S-PG-1 … S-PG-8 = A, S-PG-9 = B ve BM-PG-1 … BM-PG-3 (`docs/2.5.2-IS-LISTESI.md` satır 396–397; :446 ve :489'daki dört bağlı karar: S-KS35-3 = A, -4 = A, -5 = B, S-DKKCSE-1 = A); S-MMI-2, S-MMI-7 (`docs/devir/2.5.3-DEVAM/mmi-rapor.md` 269–279, 310–316); S-255-6 = A.
DİKKAT:
- Zemin Z1, Z3, Z5 hazır sayılır: göç, 611 ve `withoutExpensePairs`'ın iki çağrısı vardır; gövdesini `go-sunucu` yazar, borç girdisi dosyasına GİRMEZ.
- Bölünme: `go-sunucu` (kural modülü, istekler, defter dalı, Gider Raporu, kapı / kilit izi, ekstre adı, hatırlatma istisnası) ile `go-ekran` (ödeme formu, Alacak Yaz formu, cari kartı grubu, zil, Vade Takip, mobil) AYNI ANDA yazılır: iki ajan aynı dosyaya girmez; ekran ajanı sunucu bitmeden sözleşmeye göre sahte yanıtla dener.
- Çürütmenin 'Yanlış sayı / çıkmaz' ve 'Karara aykırı / eksik kural' bölümlerindeki HER madde ya iş emrine girer ya da nedeniyle reddedilir (listesi son yanıtta).
- Devir: işaretli çift devredilince ne olduğu (S-PG-9 = B'nin bilgi satırı) `para-1` birleşince girecek SON adımdır; ayrı başlıkta yaz.
- Yeni düzenleme penceresi ya da alanı: DOKUNMADAN KAYDET listesine kendi satırı (docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md §2 2b; test/fixtures/duzenleme-para.mjs).""",
  emirler="`go-sozlesme.md`, `go-sunucu-girdi.md`, `go-ekran-girdi.md`",
  betikler="`kabul-para.mjs` (API: çift, bölme, düzeltme, silme, geri alma, kilit, devir, hatırlatma), `kabul-defter.mjs` (Yevmiye, Mizan, Gider Raporu, 611 / 770.90), `kabul-ekran.mjs` (ödeme formu, Alacak Yaz formu, cari kartı, Vade Takip)",
  ka="""EN AZ ŞU SINIFLAR: borcu olmayan caride ödeme; borcu ödemeden küçük caride bölme (ödeme 12.000, borç 3.000); sonradan tutar, tarih, cari değiştirme; çift silinip geri yüklenince; kilitli dönem; müşteride red; çekle ödemede S-DKKCSE-1'in cümlesi AYNEN; Alacak Yaz 'İndirim / İskonto' ↔ 'Diğer';
Değersiz Alacak'lı caride uyarı + onay; S-255-6 (karşılıksız 9.000 ödeme → hatırlatma listesinde yok, cari kartındaki sayı aynı). DEĞİŞMEZ: işaretsiz ödeme, tedarikçi avansı, faturalı ödeme, ekstre bakiyesi."""),
 "tablo": dict(
  baslik="Gelir Tablosu, Bilanço, Büyük Defter; Yevmiye'de hesap süzgeci",
  teslim="`tablo-m-girdi.md` (ORTAK parça — ilk commit boş iskeletler — + Gelir Tablosu + Bilanço), `tablo-b-girdi.md` (Büyük Defter + Yevmiye süzgeci)",
  govde="""KARARLAR: D BM-254-BILANCO-255 (kullanıcı, AYNEN: "2.5.5 sürümünde bilanço işleri de vardı. Kontrol et o işlerde dahil"); `docs/erp/BILANCO.md` (BM-C6ON-1 (1)–(10), S-C6ON-1 = A). Hesap TANIMLARI (hangi hesap hangi satırda) programda hazırdır; yeniden tartışılmaz.
DİKKAT:
- Zemin Z3, Z4 hazır sayılır (611, 600 / 602 adları, Ç6-ÖN). `tablo-m` hesap kısmına Z4'ten sonra, iskeletlere hemen başlar: iskelet commit'i `tablo-b`nin beklediği tek şeydir → içeriğini (dosya adları, kayıt satırları, stil sınıfları, boş işlevler) KESİN yaz.
- Çürütmenin 'Yanlış sayı' maddeleri (devredilmiş yılda 'Geçen Yıl', arşiv sütunu, Büyük Defter'in Devreden'i üç kilit durumunda, sıra kuralı) iş emrinin 3. bölümünde AÇIK kural olur.
- Ekran = PDF = Excel; alt TOPLAM; ilk açılış 'Bu Yıl', son dönem hatırlanır; boş dönemde ipucu (kalıcı ürün kararları). 'Kesin Değil' nedenleri tutarı değiştirmez; tam cümleleri yaz. Aktif ≠ Pasif olursa kırmızı uyarı cümlesi.
- Yetki: Muhasebe rolü görür. Hız bütçesi (100 bin satır): Gelir Tablosu ≤ 5 sn, Bilanço ≤ 7 sn, Büyük Defter ≤ 3 sn; ikinci açılış önbellekten.""",
  emirler="`tablo-m-girdi.md`, `tablo-b-girdi.md`",
  betikler="`kabul-gelir.mjs`, `kabul-bilanco.mjs`, `kabul-buyuk-defter.mjs` (üçü de sunucudan, istek ve alan adları iş emrindeki gibi), `kabul-ekran.mjs` (üç raporun ekranı, PDF ve Excel'i)",
  ka="""ŞİRKET: küçük ama her gruba dokunan TEK senaryo yaz (açılış, satış, iade, iskonto, alış, stok, maaş, faiz, KDV mahsubu, çek, şüpheli, taksit) ve iki tabloyu ELLE çıkar (döküm betikte yorum). Ayrıca: boş şirket; tek kayıt; gelecek tarih; devredilmiş yılda 'Geçen Yıl'; kilitli / kilitsiz aynı sayı;
Büyük Defter'de aynı gün satış + iade + satış sırası; 200'den çok satır; yetkisiz kullanıcı. DEĞİŞMEZ: Mizan, Yevmiye ve KDV Özeti'nin bugünkü sayıları; her hesapta Büyük Defter = Mizan satırı."""),
 "para": dict(
  baslik="Para çekirdeği: devrin kök çözümü (borç sırasının geçmişi), kartın Kalan'ı, yeni kart sınırı, ikinci yıl devrinin iki durağı",
  teslim="`para-1-girdi.md` (Adım 1 + yaş günü + listede satırsız kalem; ÖNCE ölçüm kapısı), `para-2-girdi.md` (Adım 5: bekleyen POS, ikinci yıl iade sınırı), `para-3-girdi.md` (kartın Kalan'ı, yeni kart sınırı, kartı küçülten kural)",
  govde="""KARARLAR: S-KD3-3 = a ("devirli dosyanın borç sırası devirsiz dosyanınkiyle AYNIDIR"), S-254-KART-KALAN = B, S-C5C-4 = A, SK-57 … SK-59 = A, S-T4-1-K = A, S-255-7 = A, S-255-9 = A; D BM-255-PARA-YOLU (2.5.5 iş listesi: Adım 2 ÇIKARILDI; geçmiş HER devirde yeniden yazılır; satırı olmayan kalem listelerde görünür — ikisi Adım 1'in ŞARTI; ölçüm kapısı).
DİKKAT:
- 2.5.4'ün SON düzeltme turu tasarımdan sonra girdi: eşit vadede sıra kalemin kendi belge gününe bağlı (`markOwnDays`, `devirDay`, `day`), şüpheli payın kartı satırın `source_id` alanında, ikinci devir kalemin kendi gününü taşıyor (`ownDayOf`). Tasarımın 6, 7, 8, 19, 20 sınıflarından hangilerinin KAPANDIĞINI koddan ve kalıcı testten
  (`test/iki-kart-devir-254.test.mjs`: K16, K21–K30f) belirle; sınıf tablosunu güncel hâliyle iş emrine yaz. Bu dosyalardaki 2.5.4 yolu, geçmişi OLMAYAN (2.5.3 / 2.5.4 ile devredilmiş) şirket için aynen kalır.
- ÖLÇÜM KAPISI (plan C): ajan önce yazma + okuma çekirdeğini kurar ve 100 bin satırda ölçer (veri: `docs/devir/2.5.2-DEVAM/ortam/veri-100k.sh`); geçmiş her cariye kısa biçimde YAZILIR, yalnız gereken caride OKUNUR; bütçe: ilk Cari Listesi farkı < 1 sn, dosya büyümesi ≤ %10. Tutmazsa DURUR ve rapor verir; dar yol
  ('taksite yazılmış tahsilat taksitiyle taşınır') ayrı başlıkta tam yazılır ki ana oturum seçince aynı gün uygulanabilsin. 'Gereken cari' ölçütünü KESİN yaz (hangi olay okutur) ve ölçütün kaçıracağı bir müşteri olmadığını hücreyle göster.
- DEVİR NEDEN DURDU kuralı: değişen her durma cümlesi önce → sonra tablosunda. İş listesi B.2'nin 95, 96, 102, 125 (2)–(3) satırlarındaki durma cümleleri `para-1`de.
- 2.5.4'ün mutant listesinde yaşayan satırların hücreleri `para-1`e girer: `d5-bos`, `havuz-biri-yeter`, `fold-vade-*`, `hareket-gunu-yok`, `fatura-payi-gunu-tasinmaz`, `vadeye-bakilmaz`, `en-eskiden-konur` (yalnız test; program değişmez).
- DÖNGÜ FRENİ: her adım ayrı tur; tur sonunda ana oturum tam test koşar. Aile başına en çok iki tur.""",
  emirler="`para-1-girdi.md`, `para-2-girdi.md`, `para-3-girdi.md`",
  betikler="`kabul-devir.mjs` (devirli = devirsiz: taksite yazılmış tahsilat, kapanmış belgeye iade, kapanmış kart, bağsız para + değişen kart, şüpheli + kilit), `kabul-ikinci-yil.mjs`, `kabul-kart.mjs` (Kalan, yeni kart sınırı, alış / Alacak Yaz), `kabul-listeler.mjs` (listedeki satırların toplamı = Gecikmiş; satırsız kalem)",
  ka="""ÖLÇÜ: aynı adımlar iki dosyada (biri devredilir, biri 31.12'si kilitli devam eder); beklenen sayı devirsiz dosyadan DEĞİL, karardan elle hesaplanır (S2 sırası: vade ↑, belge tarihi ↑, kayıt sırası ↑); sonra iki dosya da ona eşit mi bakılır. Her sınıfta en az bir hücre '2.5.4 ile devredilmiş dosyada sayı kendiliğinden değişmez' ve
'Devri Yenile'den sonra doğru' der. Örnek kütüphane: `/root/destek-ortam/255-hazirlik/para/hucre.mjs`, `hucre-b.mjs` (SALT OKUNUR; elle hesaplı 14 örnek). DEĞİŞMEZ: bakiye, kasa, Mutabakat Testi yeşil, Gecikmiş'i bugün doğru olan müşteri. Devirli hücre koşusu ~60–75 sn: betikleri böl."""),
 "fatura": dict(
  baslik="İptalde ters kayıt, finansman gideri türü, KDV indirim dönemi etiketi (F1); Değersiz Alacak'ta KDV payı (F2)",
  teslim="`fatura-1-girdi.md` (F1), `fatura-2-girdi.md` (F2)",
  govde="""KARARLAR: S-MMI-1 = A, S-MMI-4 = A, S-MMI-5 = A (tam metin `docs/devir/2.5.3-DEVAM/mmi-rapor.md` 252–308); S-255-1, -2, -3 = A; EK-3 kural kitabı.
DİKKAT:
- Zemin Z1 (cancel_date, vat_minor, vat_detail) ve Z3 hazır sayılır. `fatura-1`, `go-sunucu` birleşince başlar (aynı defter dosyaları).
- YIL DÖNÜMÜ (S-255-1): 'Aralık açık' = 31.12 kilitli değil VE Aralık'ın KDV mahsubu yapılmamış. Bu iki koşulun dört birleşiminde ne olduğu (ters kaydın günü / red cümlesi / nereye gidilecek) tablo olarak; yıl devredilmişse bugünkü 'geçen yıl kapalı' yolu ve Devri Yenile oturumu.
- Çürütmenin 1.1 – 1.7'si ve 2. bölümü: STOKLU ALIŞ iptali (değerleme okumasının dar düzeltmesi mi, sayısıyla BİLİNEN SINIR mı — ikisini de yaz, birini öner; Gelir Tablosu aynı sürümde çıkıyor), iadeli ve çok oranlı faturada pay, aynı gün iptalde madde sırası, KDV'li banka masrafının ters kaydı, `INVOICE_SQL`'e sütun EKLENMEZ, 'Diğer Giderler' adı.
- EDM (e-Belge) iptal yolları DEĞİŞMEZ: hangi adımda `cancel_date` yazıldığı ve yarıda kalan iptal ayrı satırda.
- S-255-3: 'Sil' engelinin cümlesi ve nereye gidileceği; Silinenler'den dönüşte sütunların taşınması (TUZAK 5).""",
  emirler="`fatura-1-girdi.md`, `fatura-2-girdi.md`",
  betikler="`kabul-iptal.mjs` (Şubat faturası Mart'ta iptal; yıl dönümünün dört birleşimi; aynı gün; eski iptal; Sil), `kabul-kdv.mjs` (KDV Özeti, mahsup, 191 / 391), `kabul-degersiz.mjs` (kutu işaretli / işaretsiz, çok oranlı, iadeli, Borç Yaz karışık), `kabul-ekran.mjs`",
  ka="""EN AZ: S-MMI-1'in örneği AYNEN (10.02 5.000 + 1.000; Şubat mahsubu 600; 05.03 iptal); S-MMI-5'in örneği AYNEN (8.400 + 1.680; karşılık 6.000; pay 1.680, gider 2.400); 780'li fatura; tevkifatlı ve stoklu alış iptali; ekstre ve kasa iptalden sonra bugünkü gibi (S-255-2). DEĞİŞMEZ: güncellemeden önce iptal edilmiş fatura deftere girmez,
taslak silinir, kilitli aydaki fatura iptal edilmez, iade faturası yolu."""),
}

KUCUK = """Sen DestekOfis 2.5.5'in `kucuk` paketinin İŞ EMRİNİ ve KABUL BETİKLERİNİ yazan mühendissin; program kodu YAZMIYORSUN.
ÖNCE baştan sona oku ve AYNEN uygula: `{ortak}` (kararlar, kaynaklar, biçim §5 ve §6). Tasarım: `{b}/kucuk-tasarim.md` (ayıklanmış maddeler; çürütmesi yok → HER maddeyi kodda sen doğrula).
TESLİM (`{d}/kucuk/`): `kucuk-e-girdi.md` (E1–E5, E7–E9, W1–W3 + aşağıdaki ekler), `kucuk-o-girdi.md` (O1, O2; ayrı depo: `/home/user/destekofis`, SALT OKUNUR), `kabul-ekran.mjs`, `kabul-api.mjs`, `kabul-operator.mjs`, `not.md`.
EKLER (2.5.4'ün son taramasından; `docs/devir/2.5.4-DEVAM/dokunmadan-genel-rapor.md` B4, B5):
- E10: haciz takipli sektörde, not yazılmamış kaydın not kutusu tablodaki açıklamayı gösterir; 'Notu Kaydet' dokunmadan basılınca bu açıklama not olarak yazılır ve tablodaki sonraki değişiklik görünmez olur. En küçük çözüm: kutu DEĞİŞMEDİYSE yazma. Kod derlenmiş ana paketin içindeyse yama yolu `tools/patch-bundle.mjs` (o dosya yalnız ana oturumundur → yamayı iş emrine tam metin yaz) ya da köprü (`client/assets/hof-boot.js`); hangisi daha dar?
- E11: Yönetim › Sistem kartları, sunucudaki değer ekrana gelmeden 'Kaydet'e basılırsa varsayılanı yazar (`client/assets/admin.js`; raporda satırlar). En küçük çözüm: değer gelene kadar düğme kapalı.
- E12 (S-255-SIRKET-YETKI; öneriyle uygulanır): yetkili olduğu tek şirket silinen kullanıcı ilk şirkete düşmez; 'Yetkili olduğunuz şirket yok; yöneticinize başvurun.' görür. Yönetici ve ana şirkete yetkili kullanıcı etkilenmez.
- İş listesi 2.5.4 B.2 satır 125'in (4) numaralı DÜŞÜK maddelerinden yalnız yazı / görünüm olanlar (ms-254-rapor.md, ux-254-rapor.md): hangisi alınır, hangisi alınmaz, tek satır neden.
DİKKAT: iki ajan aynı dosyaya girmez; E5 (numara kuralı) sunucudaki toplu gönderimin numarasını da değiştirir → 'KİME KAÇ KEZ' ilkesine dokunuyor mu, iş emrinde yaz. `kabul-operator.mjs` kökü `process.env.KOK` (site deposu), koşusu `kos.sh kucuk kabul-operator.mjs` + `KOK=/home/user/destekofis`.
SON YANITIN (en çok 25 satır): dosyalar; hücre sayısı ve bugünkü sonuç; alınmayan madde ve nedeni; KULLANICIYA SORULMALI; DENENMEYEN.
"""

def yaz(ad, metin):
    io.open(os.path.join(KOK, ad), "w", encoding="utf-8").write(metin)
    print(ad, len(metin.encode()))

ortak = io.open(os.path.join(KOK, "is-emri-ortak.md"), encoding="utf-8").read()
assert ortak.count("{taban}") == 1 and ortak.count("{commit}") == 1
yaz("is-emri-ortak-dolu.md", ortak.replace("{taban}", TABAN).replace("{commit}", COMMIT))
for ad, p in P.items():
    yaz(f"ie-{ad}-istem.txt", IE.format(ortak=ORTAK, ad=ad, d=D, **p))
    yaz(f"ka-{ad}-istem.txt", KA.format(ortak=ORTAK, ad=ad, d=D, **p))
yaz("ie-kucuk-istem.txt", KUCUK.format(ortak=ORTAK, b=B, d=D))
