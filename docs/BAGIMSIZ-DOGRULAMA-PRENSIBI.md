# Bağımsız Doğrulama Prensibi (dar kontrol ve katmanlı doğrulama)

Kullanıcı kararı, 31.10.2026: "bu çalışma prensibinden vazgeçmemeliyiz. gerekirse bir md dosyası olmalı bu çalışma prensibi".
Bu belge KALICIDIR. Her sürümde, her düzeltmede uygulanır. Anayasa (CLAUDE.md) ve dersler 1–44 ile birlikte okunur; çelişkide
anayasa geçer. Değiştirmek için kullanıcı kararı gerekir.

## 1. Neden
Testi yazan el, kodu yazan elle aynı varsayımı taşır (ders 5, 16). 2.4.8'de WhatsApp gönderim çekirdeğindeki ince hatalar
(ay sonunda aynı ekstrenin iki kez gitmesi, "Yeniden Dene" ile gidenin sonraki seçimde görünmemesi, yalnız UTC'de dişli test)
ancak kodu yazan ajandan BAĞIMSIZ, yalnız hata arayan ajanların zorla yeniden ürettiği senaryolarla bulundu. Her düzeltme kendi
gerilemesini getirebildi; bu yüzden tek tur yetmez, düzeltmeden sonra yalnız o farka yeni bir tur gelir.

## 2. Katmanlar (hiçbiri tek başına yetmez)
1. **Kâhin (temiz oda):** programın kodunu GÖRMEYEN ayrı ajan, plandan ve kullanıcı kararlarından, ayrı dilde (Python) model yazar;
   program senaryo senaryo karşılaştırılır (ör. 2.4.8 K0/T1, 145 senaryo). Kâhin programa uydurulmaz (ders 40).
1a. **Mali müşavir (kodu görmeyen uzman; kullanıcı kararı 05.11.2026: "kodu bilmeyen bir uzman mali müşavir ajanını da baştan yazalım. son adayı uzun koşuya
   göndermeden ondan geçsin"):** muhasebe / defter / devir işlerinde planı ve kararları mevzuata ve yaygın uygulamaya göre inceler ve kâhinin kurulacağı
   MUHASEBELEŞTİRME KURAL KİTABI'nı yazar (P, kâhinden önce); çekirdek bitince ara kabul (A); son adayı tam kapıdan ve Uzun Doğrulama'dan ÖNCE kullanıcı gibi
   ekrandan denetler (S). Görev tanımı `docs/erp/MALI-MUSAVIR-AJANI.md`, ajan `.claude/agents/mali-musavir.md`; efor high (EFOR TAVANI, kullanıcı 11.11.2026; önce xhigh idi); her temas noktası yeni ajan.
   Kâhin programı plana karşı, mali müşavir planı ve çıktıyı mevzuata karşı denetler. Lisanslı SMMM görüşü yerine geçmez.
2. **Bağımsız gözden geçirme:** son adayın tamamına bir tur, yalnız hata arar (ör. 2.4.8 T2).
2a. **Kullanıcı gibi son inceleme GÜNLÜK İŞİN TAMAMINA bakar** (kullanıcı kararı 23.12.2026, AYNEN: "bu test modelini etkin haliyle son aday standart testlerine ekleyelim,
   prensiplere kaydet"): mali müşavir gözü ve ekran gözü yalnız o sürümde değişen yere değil, HER SÜRÜMDE §10'daki günlük iş listesinin her satırına bakar. Liste görev metnine AYNEN
   konur; yürünmeyen satır DENENMEYEN'e nedeniyle yazılır, "değişmedi" neden sayılmaz.
2b. **Dokunmadan kaydet taraması** (aynı karar): BÜTÜN düzenleme pencereleri dolu bir kayıtla açılır (her alanı girilmiş, günleri birbirinden farklı), hiçbir şey değiştirilmeden
   kaydedilir; veri tabanında hiçbir bilgi değişmez (yalnız güncelleme anı ve sürüm sayacı değişebilir), bakiye, gecikmiş, kasa ve stok aynı kalır. Kaydet düğmesi değişiklik olmadan
   kapalıysa yalnız açıklama değiştirilir, öbür her bilgi aynı kalmalıdır. Kalıcı testtir; son aday kapısında ve GitHub'da ZORUNLUDUR, atlanamaz. Yeni düzenleme penceresi ekleyen paket
   kendi satırını da ekler; listede olmayan pencere testi kırmızıya düşürür. Neden: fatura düzenlenince kayıtlı vade en az 2.1.0'dan beri sessizce siliniyordu, hiçbir test o adıma
   bakmıyordu (2.5.4'te bulundu).
2c. **İkiz karşılaştırması** (kullanıcı kararı 25.12.2026, AYNEN: "2.5.6 son adayında koşulsun bu doğru test olmazmı?" ve "prensiplere ekleyelim bu testi de mantıklıysa?"): GERİ ALINAN İŞLEM
   HİÇ YAPILMAMIŞ GİBİ OLUR. Aynı rastgele işlem dizisi iki müşteride birebir yürütülür; birinde bir işlem yapılıp geri alınır, ikizinde o işlem hiç yapılmaz; sonunda bakiye, taksit kartı
   (tutar ve Kalan), gecikmiş, Kasa, stok ve Ana Defter kuruşu kuruşuna aynı çıkar. Kapsam: "geri al" denen her yol (iptal, silme, iade iptali, çek / senet geri alma, Kartı Yeniden Aç,
   silip geri yükleme), devredilmiş dosyada da. Yeni bir geri alma yolu ekleyen paket kendi ikizini de ekler.
   (1) İKİ KOŞU: kısası (sabit tohum, yaklaşık bir dakika) kalıcı testtir, her sürümde kendiliğinden koşar; uzunu (en az 1.000 dizi) son aday kapısında ZORUNLUDUR, atlanamaz.
   (2) İSTİSNA YALNIZ KARARLA: ikizinden bilerek ayrılan durum (ör. iptal edilen faturayı içine almış taksit kartı kapanır — S206 / S210 = A; kilitli dönemde ters kayıt bugünün gününe yazılır; silinen belge
   numarası kullanılmış sayılır) karar numarasıyla listelenir. Listede olmayan fark önce HATADIR (ders 6). İstisna yüzünden karşılaştırılmayan dizinin SAYISI yazılır (ders 62).
   (3) DİŞİ: her sürümde en az bir bozuk programla (tutarı 1 kuruş eksik geri alan) kırmızı görülür.
   Neden: beklenen sayı elle ya da modelle hesaplanmaz, bu yüzden modelin yanlışı programın yanlışını gizleyemez. 2.5.5'te bilerek bozulmuş programın, mutabakat modelinin göremediği 1 kuruşluk eksiğini yakaladı.
   Yerine geçmez: iki müşteride de aynı yanlışı yapan programı göremez; kâhin ve mutabakat modeli sürer.
3. **Dar kontrol:** her düzeltmeden SONRA, YALNIZ o düzeltmenin farkına (`git diff <önceki>..<düzeltme>`) yeni bir incelemeci (§3).
4. **Tam kapı:** tam `npm test` + ci.yml'nin bütün e2e'leri + CI dışı senaryolar (ders 8, 35, 37, 41).
5. **Bağımsız koşucu:** GitHub CI — Linux + Windows × Node 22/24 + e2e; Uzun Doğrulama + windows.yml ×2 aynı commit'te (ders 1, 18, 21).
6. **İnsan:** teslimde kısa elle kabul listesi (KANIT KURALI 5).

## 3. Dar kontrol ajanının kuralları
- **Bağımsızlık:** düzeltmeyi yapan ajan incelemez. İncelemeci düzeltenin gerekçesini/raporunu görmez; eline yalnız fark (commit aralığı),
  kullanıcı kararlarının AYNEN metni, anayasa + dersler ve iş listesindeki ilgili satır verilir. Kararın baş mimar yorumu ayrıca
  "değerlendir, karar metnine uyuyor mu" diye verilir.
- **Efor:** her zaman `high` (anayasa: AJAN EFORU + EFOR TAVANI — kullanıcı kararı 11.11.2026, AYNEN: "bundan sonra hıgh eforun üzerinde ajan başlatma çünkü sen zaten daha üst model olarak koordine ediyorsun herşeyi"; "tavan efor hıgh kalsın"; önce `xhigh` idi). Derinlik açığını ana oturum kapatır: bulguların yeniden üretimi, eski kod kırmızısı, eski sürüm fark testi, hız kabul ölçümü.
- **Yalnız hata arar:** kod değiştirmez, commit/push yapmaz, çalışma ağacına dokunmaz.
- **Zorla yeniden üretme:** her bulgu bir betikle GERÇEK programda (sahte dış servisle — sahte Meta, `HUKUK_LICENSE_URL=http://127.0.0.1:9`)
  üretilir; çıktıda sayı vardır ("B'ye 2 ileti", "ikinci iş 200"). Üretilemeyen kuşku ayrı başlıkta "DOĞRULANMADI" yazılır, bulgu sayılmaz.
- **Eski kodla karşılaştırma:** aynı betik eski commit'te, `git archive <commit> | tar -x` ile ayrı kopyada koşulur (ders 23); gerilemenin
  hangi commit'le geldiği yazılır. Kopyalar benzersiz not defteri klasöründe (ders 25), iş bitince yalnız kendi tam yoluyla silinir (ders 36).
- **Ne aranır:** kararın yanlış/eksik uygulanması; değişen yardımcıyı kullanan HER çağıran (ders 10); gün/ay/yıl dönümü ve saat dilimi
  (ders 13, 22 — gerekirse TZ=UTC ve TZ=Europe/Istanbul); yarıda kesilme / yazım düşmesi; eski veri ve göç; iki şirket / yedek geri yükleme
  (ders 17); dış istekten iç alanın enjekte edilmesi; testin dişi — yeni test eski kodda BEKLENEN NEDENLE kırmızı mı (ders 7, 38),
  mutasyonda rastlantıyla geçen test var mı.
- **Rapor:** her bulgu için sınıf (YÜKSEK / ORTA / DÜŞÜK), dosya:satır, betik yolu + çıktı, kök neden, en küçük düzeltme önerisi; "kime kaç kez"
  ya da para/kapama kuralı gerekiyorsa ayrıca "KULLANICIYA SORULMALI"; sonra DOĞRULANMADI ve DENENMEYEN. Bulgu yoksa açıkça "YÜKSEK/ORTA YOK".

## 4. Bulgudan sonra
- **YÜKSEK / ORTA düzeltilir; DÜŞÜK sonraki sürüme** (KARAR REVİZYONU + sakınca süzgeci; kuşkuda "müşteriye sorun" sayılır). Yalnız teste
  dokunan, ürün riski olmayan DÜŞÜK (dişsiz test) aynı turda düzeltilebilir.
- **Kural kullanıcınındır:** "kime kaç kez", para / kapama sırası gibi netleştirmeler baş mimarca kesinleştirilmez; kullanıcıya iki seçenekli
  (öneriyle) sorulur, yanıt gelene kadar ne kodda ne kâhinde kesinleşir, 5 dk yetkisi uygulanmaz (ders 43). Soru ÖNCE kullanıcıya iletilir,
  belgeye "SORULDU" ancak iletildikten sonra yazılır.
- **Baş mimar kararları** (karar metninin yorumları) iş listesinde "BAŞ MİMAR KARARI" diye listelenir, kullanıcıya gösterilir (ders 40);
  bir yorum "kime kaç kez" kuralına dokunuyorsa bilgi diye geçilmez, soru olarak sorulur (öz denetim 2, 31.10.2026).

## 5. Düzeltme ajanının kuralları
- Ayrı worktree ve dalda çalışır; commit yalnız kendi yollarıyla (ders 44); çalışma dalına / master'a / etiketlere PUSH YOK (ana oturum birleştirir).
  YEDEK DALI (2.5.2'den; kullanıcı 02.12.2026, AYNEN: "ortam kopmasına karşı çalışacak ajanlar iş bitince hep yüklesin"): ajan her commit'ten sonra ve iş
  bitince YALNIZ kendi yedek dalına gönderir (`claude/ajan-<sürüm>-<ad>`; zorla gönderme yok; CI bu dalları koşmaz) — birleştirme, yeniden koşu ve dar kontrol yine ana oturumda.
- Her yeni test: eski kodda (ayrı kopya) beklenen nedenle kırmızı + yeni kodda yeşil; mutasyonda kırmızı (ders 7, 38).
- Her koşu `tools/kanit.mjs kos` ile; ham çıktılar `docs/kanit/<gün>/` ve ayrı "Kanıt:" commit'i (KANIT KURALI 4).
- Bitişte değişen alanın dar listesi + o davranışa dokunan e2e'ler; tam `npm test` adayda.
- Efor işin sınıfına göre (anayasa: AJAN EFORU) — küçük tek dosya düzeltmesi medium.

## 6. Ana oturumun görevi
- Ajan raporu kanıt değildir (ders 16): yeni testleri ana oturum kendisi yeniden koşar (gerekiyorsa iki saat diliminde), sayıları okur.
- Her tur sonucu ve kararı AYNI ANDA iş listesine yazılır ve gönderilir; sıkıştırmadan önce belge her şeyi taşır.
- Disk ders 24'e göre izlenir; bitmiş eski kod kopyaları tam yolla silinir.

## 7. Durma kuralı
Düzeltme → yalnız o farka yeni dar kontrol → YÜKSEK/ORTA yoksa adaya geçilir. Yeni tur YALNIZ yeniden üretilmiş bulgu varsa açılır
(Verimlilik: tur sayısı sınırlı). Adayda kalan DÜŞÜK'ler ve DOĞRULANMADI maddeleri teslim notunun BİLİNEN SINIRLAR / DENENMEYEN bölümüne gider.

## 8. Bilinen sınır
İncelemeci de kaçırır: 2.4.8 dar kontrol 3, kendi kapsamındaki "Yeniden Dene" gerilemesini görmedi; dar kontrol 4 yakaladı. Bu yüzden
katmanlar birbirinin yerine geçmez ve her düzeltmeden sonra tur yinelenir.

## 9. Görev metni iskeleti (dar kontrol)
```
Sen DestekOfis projesinde bağımsız DAR KONTROL <n> incelemecisisin; yalnız HATA ararsın, düzeltme/commit/push YAPMAZSIN. Yanıtın Türkçe.
ÖNCE oku: CLAUDE.md (anayasa + dersler), docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md, iş listesinde ilgili satır.
KAPSAM (DURMA KURALI — yalnız bu fark): <depo>, `git diff <önceki>..<düzeltme>`; bu farktaki işler: <liste>.
KULLANICI KARARLARI (aynen): <metin>. BAŞ MİMAR YORUMLARI (değerlendir): <liste>.
NE ARA: <alana özgü riskler> + §3 genel liste.
YÖNTEM: §3 (zorla üret, eski kod ayrı kopyada, benzersiz not defteri klasörü, gerçek servis yok, pkill/joker rm yok, tam npm test yok).
RAPOR: §3 rapor biçimi.
```

## 10. Günlük iş listesi (son incelemenin zorunlu kapsamı; §2 2a)
Para girilen her satırda üç tutar denenir: EKSİK, TAM ve FAZLA (fazlası öbür borca, borç yoksa avansa gider; kullanıcı 24.12.2026). Her satır ekrandan, gerçek tıklamayla yürünür; sayı elle hesapla karşılaştırılır, resme bakılır. "Düzenle" yazan her yerde kayıt dolu açılır ve dokunmadan da kaydedilir (2b).
1. Kayıt: yeni kayıt, kartı düzenle, belge ekle, görev ver, ödeme sözü, Kayda Git, Excel'den yükleme.
2. Cari: yeni cari, kartı düzenle, Borç Yaz / Alacak Yaz, Tahsilat / Ödeme (nakit, havale, POS, kart), hareketi düzenle ve sil, ekstre.
3. Taksit: cariden kart, taksit dağıtma, vade ve tutar düzenleme, karttan tahsilat, kapatma.
4. Fatura: satış, alış, iade, hizmet, serbest meslek; taslak; ileri vade, peşin, çekli, taksitli; düzenle, iptal, sil, geri yükle; Kapatılacak Fatura, Mahsup Et.
5. Çek / senet: al, ver, ciro, tahsil, karşılıksız, düzenle, geri yükle.
6. Kasa ve banka: hareket gir, düzenle, sil; hesap ve kart tanımı; virman; POS geçişi; taksitli kredi; ekstre içe aktarma.
7. Stok: ürün kartı, giriş / çıkış, eksi stok sorusu, fiyat değişikliği.
8. Raporlar: her raporun ilk açılışı, bir süzgeci, toplamı, PDF ve Excel'i.
9. Personel, görevler, mesajlar, WhatsApp hazırlama, Ödeme Hatırlatma önizlemesi.
10. Yönetim: kullanıcı ve yetki, firma bilgileri, dönem kilidi, yedek al / geri yükle, güncelleme ekranı, yıl sonu devri ve Devri Yenile.
