# OM — GİRDİ (plan bölümü ve kullanıcı kararları AYNEN)

### B.4 OM'nin içeriği — Operatör Merkezi (site deposu ceougur/destekofis; kullanıcının 22.12.2026 iletileri D BM-254-OM-1 / -2'de AYNEN)
- YER: `web/assets/admin.js` (ekran), `supabase/lisans.sql` (veritabanı işlevleri). Programın para paketlerine dokunmaz. Yayını site PR'ı + kullanıcı onayıdır; 2.5.4 programını beklemeden de yayına
  alınabilir. Tasarım YALNIZ EKRAN tarafında kalır (veri bugünkü uçlardan gelir); canlı veritabanı işlevi değişecekse ayrıca sorulur.
- **OM-1 — uzayıp giden 'durduruldu' uyarısı.** Neden (koddan okundu): lisansı taşınmış eski bilgisayarda program hâlâ açılıyor; lisans servisi aynı lisans + aynı bilgisayar için GÜNDE BİR hareket yazıyor
  (`check_impl`, bir günlük sınır). Özet'in 'Son hareketler' kutusu son 12 hareketi gösterdiği için neredeyse tamamı aynı olay oluyor; 'Hareketler' sayfası ve lisans ayrıntısındaki geçmiş de.
  Çözüm: aynı olay + aynı ofis + aynı bilgisayar TEK satır — kaç gün sürdüğü, ilk ve son tarihi yazılır; satır İLK görüldüğü günün sırasında durur, yeni hareketler geldikçe aşağı iner (her sabah en üste
  çıkmaz); 'Günleri Göster' ile tek tek açılır. Aynı kural öbür tekrar eden uyarılarda da (başka bilgisayardaki lisans denendi, tanınmayan lisans, yeniden istenen deneme). Kayıt SİLİNMEZ.
  Kutu, gruplamadan sonra da 12 satırı başka hareketlerle doldurur.
- **OM-2 — bilgisi yazılmamış, denemesi bitmiş ofisler.** Kural: durum 'Denemesi bitti' + ofis adı, yetkili, telefon ve e-posta DÖRDÜ DE boş + deneme bitişi 2 aydan eski → 'Tümü' ve 'Denemesi biten'
  sekmelerinde görünmez (kullanıcının üçüncü iletisi). Sekme sayıları ve Özet'teki 'Programı kullanan' / 'Denemesi biten' kutuları aynı kuralı okur (sayı = liste; ders 11). Listenin altında
  'Gizlenen N eski deneme · Göster'; kurulum koduyla arayınca bulunur.
  KAYIT SİLİNMEZ (kör nokta): deneme hakkı kurulum koduyla tutuluyor; satır silinirse aynı bilgisayar yeniden ücretsiz deneme alır. Ofis sonradan bilgi yazar ya da lisans alırsa kendiliğinden geri gelir.
  'Sürüm 9.0.0' yazan iki satır müşteri değil, Ekim'deki GitHub testlerimizin kalıntısı (GECMIS-KARARLAR, 15.10.2026); beklemeden gizlenir.
- **OM-3 — 'Hareketler' sekmesinde 2 aydan eskisi tutulmaz.** Koddan okundu: lisans servisinin hiçbir kuralı 1 günden eski harekete bakmıyor (sıklık sınırları 15 dakika / 1 saat / 1 gün); taşınan lisansın eski
  bilgisayarını tanıyan bilgi hareketlerde değil AYRI tabloda → eski hareketler kalkınca lisanslar etkilenmez. Tek okuyan: ofis ve lisans kartındaki 'Geçmiş' kutusu.
  Tasarım: sekme (ve süzgeç sayıları) yalnız son 2 ayı gösterir. Lisans İŞLEMLERİ (oluşturuldu, etkinleştirildi, bitişi değiştirildi, taşındı, engellendi, silindi) lisans kartındaki 'Geçmiş'te durur: kime ne zaman
  lisans verildiğinin tek kaydı onlar. Gürültü (durduruldu, yeniden istendi, hatalı anahtar, tanınmayan lisans, operatör girişi, sıklık sınırı) 2 aydan eskiyse veritabanından da SİLİNİR — bu adım canlı veritabanına
  dokunur ve geri alınamaz → site yayını sırasında ayrıca onay istenir; onaya kadar yalnız ekrandan kalkar.
- OM-2 eki (BAŞ MİMAR KARARI; kullanıcıya gösterilir): Özet → 'Aranması gerekenler' yalnız telefonu ya da e-postası olanları listeler; bilgisi olmayanlar altta tek satırda sayılır.
- **S-OM-BILGI (SORULACAK) — asıl neden: bilgi neden boş?** Program firma adını ve telefonu ancak denemenin 3. gününde, yalnız yöneticiye, 'Daha Sonra' düğmesiyle soruyor; ilk iki gün deneyip bırakan ofis hiç bilgi
  bırakmıyor. A (öneri): aynı pencere İLK açılışta da sorulur, 'Daha Sonra' kalır, yazılana kadar 3 günde bir yinelenir. B: ilk açılışta zorunlu (telefon ya da e-posta yazılmadan deneme başlamaz) — daha çok bilgi,
  bir kısım ofis denemeden bırakır. C: bugünkü gibi. (A ve B programın değişikliğidir → 2.5.4 programı.)
- KABUL HÜCRELERİ: aynı bilgisayardan 10 günlük kayıt + araya giren iki başka olay → 1 + 2 satır, sayı 10, ilk / son doğru; iki AYRI bilgisayar → iki satır (birleştiren yanlış kod burada düşer);
  deneme bitişi 2 ay − 1 gün → görünür, 2 ay + 1 gün → görünmez, aynı tarihte telefonu yazılı → görünür, lisansı var → görünür; sekme sayısı = satır sayısı; Özet kutusu = sekme sayısı; ayın 31'i; 'Hareketler'de 2 ay + 1 gün önceki satır yok, 2 ay − 1 gün önceki var; aynı eski
  'Lisans oluşturuldu' satırı lisans kartının 'Geçmiş'inde duruyor.

## Kayıtlar

- BM-254-OM-1 (06:40 UTC 22.12.2026; KULLANICI, AYNEN: "2.5.4 e eklemeni istediğim bir kaç iş var admin sayfasında bunlarıda ekleyelim; 1- lisans durduruldu uyarısı uzayıp gidiyor, ekranı sürekli işgal ediyor buna bir çözüm getir."): Operatör Merkezi'ndeki tekrar eden uyarı tek satırda toplanır. Neden ve tasarım 2.5.4 planı B.4 OM-1. Kod 2.5.3 yayımlanınca (kullanıcıya böyle söylendi). Ekran görüntüsündeki müşteri adları belgeye YAZILMAZ (depo herkese açık).

- BM-254-OM-2 (06:40 UTC 22.12.2026; KULLANICI, AYNEN: "2-denemesi bitmiş ve adı yazılmamış ofislerde mesela 2 ay sonra ekrandan gitsin istiyorum. bu hali kullanışsız ve bilgi olmayınca müşteri de aranamıyor lisans satmak için"; ardından AYNEN: "2. madde düzeltmesi hem tümü hem de denemesi biten sekmesi için geçerli (ekran resminde var sekmeler)"): deneme bitişinden 2 ay sonra iki sekmeden de kalkar; kayıt silinmez (silinirse aynı bilgisayar yeniden ücretsiz deneme alır). Tasarım 2.5.4 planı B.4 OM-2. Bilginin neden boş kaldığı ayrı soru: S-OM-BILGI (SORULACAK).

- BM-254-OM-3 (06:42 UTC 22.12.2026; KULLANICI, AYNEN: "3- yine admin ekranında hareketler sekmesinde de 2 aydan eski hareketler tutulmasın"): 'Hareketler' sekmesi yalnız son 2 ayı gösterir; lisans kartındaki 'Geçmiş'te lisans işlemleri kalır (BAŞ MİMAR KARARI — kime ne zaman lisans verildiğinin tek kaydı; kullanıcıya gösterilir). Eski gürültü kayıtlarının canlı veritabanından silinmesi site yayını sırasında ayrıca onaya sunulur. Tasarım 2.5.4 planı B.4 OM-3.
