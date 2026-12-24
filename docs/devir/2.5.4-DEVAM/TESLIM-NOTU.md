# DestekOfis 2.5.4 — Teslim notu

TASLAK (23.12.2026). Köşeli ayraçlı satırlar son adayın koşusundan sonra doldurulur; doldurulmamış satır teslim edilmez. Bu dosya arşiv içindir; GitHub yayınına YÜKLENMEZ.

## DENENEN (son aday)

- Bütün birim ve API testleri: [son ağaçta tam test: sayı, kırmızı 0].
- GitHub'da Linux ve Windows, Node 22 ve 24; ekran senaryoları; Windows kurulumu iki koşu: [CI, windows.yml ×2].
- Uzun Doğrulama: [UD koşusu, iş sayısı, sonuç].
- Programı görmeden yazılmış hesap modelleri: cari, defter, tutar, muhasebe, maliyet, e-Belge ve mobil yazma, toplam 83.636 denetim, fark 0 [son ağaçta yinelenir].
- 2.5.3'ün gerçek koduyla üretilip devredilmiş dosyalar 2.5.4'le açıldı; Devri Yenile, ikinci yıl devri, Devri Geri Al ve Dönem Kilidi'yle birlikte. (Gerçekte önceki sürümlerle hiç devir
  yapılmadı — kullanıcı, 23.12.2026; ilk gerçek devir bu sürümle olacak.)
- Yıl sonu devri, 440 rastgele müşteride aynı adımların hiç devredilmemiş ikiziyle ve 2.5.3'ün kendi devriyle yan yana: 2.5.3'ün doğru gösterdiği hiçbir sayı bozulmadı; Gecikmiş 176,
  bakiye 122, taksit dağılımı 163 okumada düzeldi.
- Dokunmadan kaydet: bütün düzenleme pencereleri dolu kayıtla açılıp hiçbir şey değiştirilmeden kaydedildi, veri tabanında hiçbir bilgi değişmedi: [son aday: fatura, para, genel].
- İki taksit kartlı müşteri: devredilmiş dosya ile hiç devredilmemiş ikizi gün gün karşılaştırıldı (19 rastgele seri, 4.380 müşteri-gün; bakiye, defter ve Mutabakat Testi farksız).
- Bağımsız kontroller: her paketin farkını ayrı gözle okuyan ve yayındaki 2.5.3 ile yan yana koşan yirmiye yakın kontrol; yeniden üretilen YÜKSEK ve ORTA bulgular bu sürümde kapatıldı
  ya da aşağıda BİLİNEN SINIR olarak yazıldı.
- Ekrandan günlük iş akışı (13 adım): Excel yükle → cari → taksitli fatura → tahsilat → şüpheli alacak → WhatsApp metni → görev → raporlar → Dönem Kilidi → KDV mahsubu → yıl sonu devri →
  yeni yılda tahsilat → Devri Yenile; her sayı elle hesapla karşılaştırıldı, ekran görüntülerine bakıldı: [son aday, 46 denetim].
- Hız: 100.000 hareketli dosyada 2.5.3 ile iki kez, ters sırayla; [ikinci ölçümün sonucu].
- Güvenlik: yönetim sayfasının girişi ve veritabanı işlevleri, program sunucusunun yetki denetimleri; depoda gizli anahtar ya da parola kalıntısı taraması (bulunmadı).
- Mali müşavir gözüyle ve arayüz gözüyle son inceleme: [ms-254, ux-254].

## DENENMEYEN

- Çok kullanıcı ve büyük ölçek: 30 eşzamanlı kullanıcı, 1.000.000 satır (planlı ayrı test).
- Gerçek WhatsApp: seçilen resimlerin gerçek sohbete yapıştırılması yalnız kullanıcının kendi denemesinde; canlı Ödeme Hatırlatma gönderimi, geç gelen teslim bildirimi.
- Canlı e-Fatura / e-Arşiv iptali; dövizli ve peşin bölümlü faturada Devri Yenile.
- 2.5.2 ile devredilmiş dosyada Devri Yenile (program reddeder, neden yazar); üçüncü ve sonraki devirler.
- İki şirketli kurulumda, iki taksit kartlı müşteride düzeltmeli Devri Yenile; Excel'den yüklenmiş taksit kartı; carisi olmayan kart.
- Dakikalarca süren gerçek kilit beklemesi ve gerçek disk dolması (yalnız kurularak denendi).
- Yönetim sayfası ve Operatör Merkezi: Firefox, Safari, ekran okuyucu, gerçek telefon.
- Koyu görünüm, bağlantısı kesilmiş lisansla kart bilgileri; yalnız klavyeyle Sütunları Sırala dışındaki yeni pencereler.

## BİLİNEN SINIRLAR

Ayrıntı: `docs/2.5.4-DEGISIKLIKLER.md` → Teslim notu.
1. Bu sürümde yok: Gider Ödemesi, mali müşavir incelemesinin kural değişiklikleri, Gelir Tablosu ve Bilanço ekranları.
2. Taksit kartının üstündeki Kalan, cariye yazılmış Alacak Yaz'ı düşmez; taksit satırları, tahsilat sınırı ve bakiye doğrudur.
3. Devirden sonra taksit kartı DEĞİŞTİRİLEN müşteride seyrek durumlar (kart seçilmeden alınmış ödeme bir taksiti kapatmışken kart ileri güne dağıtılırsa ödeme başka karta ya da faturaya
   geçmeyebilir): Gecikmiş ya da taksitlerin dağılımı farklı görünebilir; bakiye, şüpheli alacak ve defter doğrudur.
4. Aralık'ta "Hangi Taksite" ile sonraki bir taksite yazılmış tahsilat, devirden sonra en eski taksiti kapatmış görünür.
5. Dönem Kilidi varken iki taksit kartına da iade yazılıp kilit sonradan kaldırılırsa arada alınan tahsilat eski karttan düşülür; toplam borç aynıdır.
6. Şüpheli müşterinin geçen yıl faturasına, faturanın açığından fazla tahsilat bağlanmışsa devir durabilir; tahsilat ikiye bölünerek yazılır.
7. Para taksit kartı açılmadan önce alınmış ve kartın bir bölümü taksitlere bölünmemişse kart o bölüm kadar gecikmiş görünebilir (2.5.3'te de); kart taksitlere tam bölününce sorun kalmaz.
   Şüpheli alacağı olan müşteride Kayıt Tarihi, kapsadığı borçtan eskiye yazılmış Mevcut Borç kartında Gecikmiş devirden sonra fazla görünebilir. İkisinde de bakiye doğrudur.
8. İki yıl üst üste devirden sonra: faturanın numarası yerine "Borç Yaz" görünür, ikinci yılın iade sınırı birinci yılın iadesini görmez; 31.12.2027'de bankaya geçmemiş, geçen yılın faturasına
   bağlı POS tahsilatı devri durdurur (sonraki sürümde, Aralık 2027'den önce düzeltilir).
9. Yıl sonunda aynı carinin alışı ile satışı devirde netleşir (kararlaştırılmış tasarım).
10. Yurt dışı numara yalnız + ile yazılınca tanınır.
11. Devirli dosyada elle WhatsApp metnindeki kalem sayısı devirsizdekinden farklı olabilir (tutar ve vade aynı).
12. Dönem Kilidi büyük dosyada (100.000 hareket) 20–40 saniye sürer; ekran bekler ve sonucu yazar.
13. Fatura düzenlenirken: aynı gün kesilmiş aynı vadeli iki faturadan biri yeniden kaydedilince fatura seçilmeden alınmış ödeme öbür faturada görünebilir (toplam aynı); belgenin satıcı bilgisi
    bugünkü firma bilgisiyle yenilenir. İadeyi Düzelt, sonradan tahsilat alınmış Mevcut Borç kartının açık taksitlerini yeniden bölebilir. Üçü de 2.5.3'te var; sonraki sürümde sorulup düzeltilir.
14. Borcu girilmeden ödeme yapılmış "Diğer" türündeki cariye (ör. ev sahibi) Ödeme Hatırlatma gidebilir; sonraki sürümde düzelir (kullanıcı kararı S-255-6 = A).

## BAŞ MİMAR KARARLARI (kullanıcıya gösterilir)

- + ile başlayan ama ülke kodu yazılmamış numara (ör. +500 111 22 33) Türk cebi sayılır; yurt dışı numara yalnız + ile tanınır.
- Excel'deki KAYIT ADI sütunu kart başlığını verir, Yeni Cari'nin adına dolmaz.
- Taksit kartının tahsilat formunda, kalan zaten doğru yazıyorsa ayrıca neden yazılmaz.
- "N kişiye bu dönem daha önce gönderildi" sayısına yalnız gönderilebilecek kişiler girer.
- Birleşik Rapor, Finans Raporları yetkisi ister; muhasebe yalnız yetkili olduğu şirketi görür.
- Devredilmiş dosyada borç sırası, şüpheli payın yeri ve Ocak tahsilatının bağı devredilmemiş dosyadaki gibi okunur (devirli = devirsiz).
- İptal edilmiş belge ve silinmiş çek / senet Devri Yenile'yi durdurmaz.
- Raporlardaki Geciken sütunu cari kartındaki Gecikmiş Borç ile aynı sayıdır.
- Veri tabanı sürüm numarası değişmez: 2.5.3 ile yapılmış devir güncellemeden sonra da yenilenebilir.
- 2.5.3 ile devredilmiş dosyada tahmin gerektiren kart payı tahmin edilmez; Devri Yenile düzeltir.
- Aynı gün vadeli borçların sırası belgenin kendi gününe göredir (onaylı kural: vade, belge tarihi, kayıt sırası).
- Faturada cari değiştirilince belgedeki alıcı adı, adresi ve vergi no'su da yeni cariden alınır; aynı caride belgede yazılı bilgi korunur.
- Fatura değiştirilmeden kaydedilince önceden kabul edilmiş çek vadesi ve çek no'su yeniden sorulmaz; yeni ya da değişen satır sorulur.
- Pasife alınmış banka hesabı ve POS, eski kaydın düzenleme penceresinde "Pasif" notuyla durur; yeni kayıtta sunulmaz.
- Fatura düzenlenince önceden seçilmiş vade korunur; vade ancak kullanıcı değiştirirse değişir.
