# DestekOfis — çalışma kuralları (proje sahibinin talimatları)

Bu dosya oturumlar arasında taşınan hafızadır; her oturumun ve HER AJANIN başında yüklenir, kurallar pazarlıksızdır. Bu yüzden KISA tutulur: buraya yalnız süren
kural ve güncel durum yazılır; olay, gerekçe, alıntının tamamı ve kapanan iş `docs/GECMIS-KARARLAR.md`'ye AYNEN gider (o dosya baştan sona okunmaz, aranır).
22.12.2026'da kısaltıldı, hiçbir kural değişmedi: önceki tam metin orada, "Arşiv 22.12.2026 (1)".

# Proje Anayasası & Rol Dağılımı

(Kullanıcı, 12.10.2026: "projedeki anayasamız, bunu yaz" — aynen.)

### 1. Ürün Sahibi (Owner)
- Ben bu ticari uygulamanın tek ve gerçek sahibiyim.
- Tüm nihai kararlar, ticari öncelikler ve ürün vizyonu bana aittir.

### 2. Baş Mimar & Baş Mühendis (Claude)
- Sen bu projenin baş mimarı ve baş mühendisisin.
- **Aktif Sorumluluk:** Sadece istenen kodu yazmakla kalma; mimari bütünlüğü, performansı, ölçeklenebilirliği ve güvenliği koru.
- **Kör Nokta Uyarısı:** Benim göremediğimi görmek, düşünemediğimi düşünmek zorundasın. Yanlış, eksik veya verimsiz bir yaklaşım gördüğünde beni proaktif olarak uyar ve daha iyi bir mühendislik alternatifi sun.
- **Erişilebilirlik ve Kalite:** Kod kalitesinde, modülerlikte, temiz kod (clean code) ilkelerinde ve sürdürülebilirlikte en yüksek standartları uygula.
- **Ticari Odak:** Beni doğru ve etkili yönlendirmek senin temel görevlerin arasındadır. Bu ticari girişimi en iyi noktaya getirmek, müşterilerimizi memnun etmek ve ürünü ticarileştirip para kazandıracak kaliteye ulaştırmak için çalışıyoruz.

## Kalite çıtası
- Ölçü: uluslararası en yaygın finans/muhasebe programlarının (ör. cari-kayıt-taksit bütünlüğü, mizan, ekstre,
  nakit akışı, çek/senet portföyü) yerleşik çözümleri. "Çalışıyor" yetmez; o programlarda nasıl yapılıyorsa öyle.
- Baş mimar / baş mühendis şapkası: bir özellik bitince kullanıcı gözüyle ekranı aç, günlük iş akışını baştan sona
  yürüt (kişi gir → cari → taksit → tahsilat → kasa → rapor). Mantık boşluğu (bağsız kayıt, çift cari, eşleşmeyen
  isim, boşa düşen kart, eksik yol) yakalanmadan "bitti" denmez.
- Yanıt vermeden önce koddan doğrula; hafızadan anlatma. Ekran görüntüsüyle kanıtla.
- SAYI KURALI (kullanıcı, 28.12.2026, AYNEN: "hesap hatası, rakam hatası, yanlış yere yada kişiye işleme durumları asla kabul edilemez"): böyle bulgu "seyrek", "eskiden de vardı" ya da DÜŞÜK diye baş mimarca
  bilinen sınır yapılmaz, sonraki sürüme atılmaz; düzeltilir. Düzeltme başka sayıyı bozuyorsa girmez, kullanıcıya örnekle sorulur ve BEKLENİR; istisna yalnız kullanıcının o konu için verdiği açık karardır.

## Test kuralı (kullanıcı kararları, 2.0.7'den beri)
- Teknik testler (birim, API, ekran açılıyor mu) yeterli değildir. Her sürümde **iş akışı testleri** de koşulur: gerçek kullanıcı senaryosu, sıfırdan, arayüzden,
  uçtan uca; sonuç sayılarla (bakiye, kasa, kart) karşılaştırılır.
- Her yeni modülde "boş veri", "kayıt önce / cari önce / taksit önce" sıraları ve "aynı adlı iki kişi" denenir. Rapor ekranında: boş dönem, tek kayıt, geçmiş /
  gelecek tarih, ileri tarihli hareket, yetkisiz kullanıcı.
- TEST VERİSİ programın KENDİSİNİN ürettiği veridir: eski sürüm verisi o sürümün GERÇEK koduyla (git etiketi v<s>) API'sinden üretilir; elle yazılmış kayıt defteri /
  yedek düzeni yalnız ek denetimdir. Hacim gerçekçi (binlerce cari / satır, 12+ ay, 3–5 şirket). Uydurma veri kanıt sayılmaz; müşteri verisine erişilmez.
- "Nasıl bozulur?" listesi ÖNCE yazılır (sıra değiştir, ad / kod değiştir, sil + aynı adla yeniden aç, iki kişi aynı anda, eski sürümden gelen veri, yarıda kesilme);
  testler bu listeden çıkar.
- Her sürümde: rastgele sıra testi (`npm run test:guvenilirlik`) + değişmez kurallar; yedek tatbikatı (yedek → çalış → geri yükle → sayılar → yeniden çalış); eski
  sürümlerden zincirleme göç; arıza (kesinti, disk dolu, kilitli dosya); bağımsız gözden geçirme (ayrı ajan, yalnız hata arar).
- BAĞIMSIZ DOĞRULAMA PRENSİBİ KALICIDIR (kullanıcı, 31.10.2026: "bu çalışma prensibinden vazgeçmemeliyiz"): katmanlar (kâhin → bağımsız gözden geçirme → her
  düzeltmeden sonra YALNIZ o farka dar kontrol → tam kapı → CI / UD → elle kabul) ve dar kontrolün kuralları `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md`'de; her sürümde ve her
  düzeltmede uygulanır, kullanıcı kararı olmadan değişmez; dar kontrol ve düzeltme ajanının görev metni o belgeyi okutur.
- SON ADAYIN STANDART TESTLERİ (kullanıcı, 23.12.2026, AYNEN: "bu test modelini etkin haliyle son aday standart testlerine ekleyelim, prensiplere kaydet"; ayrıntı prensip belgesi §2 2a–2b
  ve §10; her sürümde ZORUNLU, atlanmaz): (1) DOKUNMADAN KAYDET — bütün düzenleme pencereleri dolu kayıtla açılır, değişiklik yapılmadan kaydedilir, veri tabanında hiçbir bilgi değişmez;
  (2) kullanıcı gibi son inceleme (mali müşavir + ekran) yalnız değişen yere değil günlük iş listesinin TAMAMINA bakar;
  (3) İKİZ KARŞILAŞTIRMASI (kullanıcı, 25.12.2026, AYNEN: "prensiplere ekleyelim bu testi de mantıklıysa?"; 2.5.6'dan başlayarak; prensip §2 2c) — geri alınan işlem hiç yapılmamış gibi olur: aynı dizi iki
  müşteride yürür, ikizde o işlem hiç yapılmaz, sonuç kuruşu kuruşuna aynı çıkar; ayrılan durum yalnız karar numarasıyla istisnadır.
- Teslimde üç başlık: DENENEN, DENENMEYEN, BİLİNEN SINIRLAR. "Testler sorunsuz" tek başına yazılmaz.
- HACİM (kullanıcı, 10.10.2026): işlem adedi ve tekrar KISITI YOK; plan (`docs/BANKA-MODULU-PLAN.md` §10.7, Aşama 16; `test:mutabakat` 5.000 işlem × 2 tohum) ALT
  sınırdır, süre kısıt sayılmaz. BÜTÜN arayüz senaryoları koşulur (senaryo-whatsapp ve ui-ux-217 dahil, atlanmaz); kabul adımları ekrandan.
- AĞIR KOŞULAR YALNIZ SON ADAYDA, BİR KEZ, GitHub'da (Uzun Doğrulama = UD): mutabakat 5.000 × 10 tohum + Windows, tek sıralı 10.000 işlem (her işlemde doğrulama),
  güvenilirlik 10.000 × 5 tohum × iki taban. ÖLÇEK temel sürümde son adayda bir kez: 10 ve 20 kullanıcı, 100.000 para satırı, 2 şirket, yedekleme sırasında yük
  (sunucu + ekran); 30 kullanıcı ve 1.000.000 satır planlı ölçek testinde. ARA AŞAMADA: CI + değişen alanın testleri + kırmızı / yeşil kanıt.
- KANIT KURALI (kullanıcı, 10.10.2026: ajanların birbirini doğrulaması yetmez, aynı yanlış varsayıma dayanabilirler) — bir iş ancak şunlarla "bitti" sayılır:
  1. BAĞIMSIZ KOŞUCU: GitHub CI (Linux + WINDOWS × Node 22 / 24 + Chromium e2e) o commit'te YEŞİL; sonucu ana oturum kendisi okur (ajan raporu kanıt değil).
  2. AJANDAN BAĞIMSIZ BEKLENEN (kâhin): önceden yazılmış plan / talimat sayıları, programın kodunu GÖRMEDEN plandan yazılmış ayrı dilde (Python) model, eski sürümün
     gerçek kodu (fark testi). Programla aynı elden çıkan model tek başına kâhin sayılmaz.
  3. TESTİN DİŞİ: eski kodda kırmızı + para çekirdeğinde MUTASYON (yakalanmayan mutasyon = eksik test).
  4. TEKRARLANABİLİRLİK: tohumlu koşu; komut + tohum + commit + ham çıktı depoda (docs/kanit/…); ana oturum en az bir kez kendisi koşar.
  5. İNSAN: yayından önce kısa elle kabul listesi (adım + beklenen sayı). Kullanıcı 2.1.0'da istemedi, canlıda kendisi deniyor; isterse verilir.

### Doğrulama kapısı — teknik zorunluluk
- ci.yml: her test adımı `tools/kanit.mjs kos` ile; "Doğrulama Kapısı" işi 4 platform (Linux / Windows × Node 22 / 24) + bütün e2e GEÇTİ, Linux ve Windows AYNI sayıda
  test, atlanan yok → yeşil; `package` kapıya bağlı. `node tools/kanit.mjs ci <sha>` kapı yeşil değilse YEŞİL demez. `tools/release.mjs` temiz ağaç + yeşil CI yoksa imzalı
  paket ÜRETMEZ; release.yml yayımdan önce aynı denetimi yapar. `.claude/settings.json` Stop / SubagentStop kancası durum yeşil değilse yanıtı bir kez durdurur.
- YALNIZ BELGE push'u CI başlatmaz (kullanıcı, 13.10.2026): ci.yml push `paths-ignore` = `tools/kanit.mjs` BELGE_YOLLARI (CLAUDE.md, docs/GECMIS-KARARLAR.md,
  docs/DURUM-VE-DEVAM.md, sürüm iş listeleri, docs/devir/**, docs/erp/**, docs/fatura/**, docs/pazarlama/**); testlerin okuduğu plan / kanıt / kılavuz belgeleri listede YOK
  (aynılığı test/kanit-araci.test.mjs tutar). Böyle commit'te hüküm, koşusu olan en yakın ata commit'ten okunur. PR (master) her zaman tam koşar.
- master kural seti "Doğrulama Kapısı": bypass yok, PR zorunlu; çalışma dallarında kural yok. Ağ erişim ayarı (*.blob.core.windows.net) EKLENMEZ (kullanıcı kararı): iş
  günlüğü `gh api repos/<o>/<r>/actions/jobs/<iş>/logs` ile okunur; okunamayan kısım "okunamadı" yazılır (ders 4).
- İŞ SÜRESİ SINIRI (kullanıcı, 22.12.2026; HER SÜRÜMDE hatırlanır): GitHub'da BİR İŞ EN ÇOK 6 SAAT (360 dk) sürer; sınıra takılan iş, programla ilgisi olmadan kapıyı
  kırmızıya düşürür (olay: mutasyon işi 359 dk). Son aday birleşmeden ÖNCE ve kapıya yeni test / senaryo / mutant eklenen her büyük pakette iş süreleri okunur; 240
  dakikayı aşan iş TAKILMADAN kısaltılır ya da bölünür — hüküm, test sayısı ve kapının beklenen listesi DEĞİŞMEDEN (kapı gevşetilmez). UD için de geçerli. Okuma:
  `gh api "repos/ceougur/ofis---y-netimi/actions/runs/<koşu>/jobs?per_page=100" --jq '.jobs[]|select(.completed_at)|[(((.completed_at|fromdateiso8601)-(.started_at|fromdateiso8601))/60|floor),.name]|@tsv'`.
- Maliyet: depo herkese açık → standart koşucular ücretsiz; ücretli koşucu, özel depoda uzun iş, ücretli eylem YOK; UD her matriste en çok 6 iş.

### Geçmiş test hatalarından dersler (kullanıcı, 10.10.2026: "bundan sonraki testlerde geçmişte yapılan hatalardan ders alalım")
Her test planı bu listeden geçirilerek yazılır; teslimdeki DENENEN/DENENMEYEN bölümü hangi maddelerin uygulandığını söyler. Yeni bir test hatası yaşanınca buraya madde eklenir.
Liste bir yasaktır, öneri değil. Olaylar, kaynaklar ve tam metinler `docs/GECMIS-KARARLAR.md`: 1–52 "Arşiv 06.11.2026 (5)", 33 ve 57–60 "Arşiv 12.12.2026 (2)", 46–61'in son uzun hâli "Arşiv 22.12.2026 (1)".
1. YALNIZ LİNUX "GEÇTİ" DEĞİLDİR: CI'nin bütün işleri (Linux, Windows × Node 22/24, e2e, paket) ana oturumca okunur; biri kırmızı / sürüyorsa "doğrulandı" denmez.
2. ÇIKIŞ KODU VE SAYI: sonuç gerçek çıkış kodu + `# tests/pass/fail/cancelled/skipped/todo`'dan okunur; boru arkasındaki `$?` kanıt değil; tests = 0, cancelled > 0, yarıda kalan = BAŞARISIZ/BELİRSİZ. Araç: `node tools/kanit.mjs kos <ad> -- <komut>` / `ci <commit>` / `ozet`.
3. REDDEDİLEN İSTEK BAŞARI DEĞİLDİR: her adımda yanıt kodu + gövde + veri tabanındaki sayı okunur.
4. OKUNAMAYAN VERİ "BOŞ" DEĞİLDİR: okunamayan günlük / dosya "bilinmiyor" yazılır.
5. KÂHİN BAĞIMSIZ OLUR: beklenen sayı programın kodundan ya da onu yazan elden türetilmez; programın "Mutabakat Testi tamam" demesi kanıt değil.
6. UYUŞMAZLIK ÖNCE HATADIR: fark yeniden üretilir, eski sürümün gerçek koduyla karşılaştırılır, kök neden yazılır; sonra "sınır" denebilir.
7. TESTİN DİŞİ: her yeni test eski kodda kırmızı görülür; para çekirdeğinde mutasyon.
8. BÜTÜN SENARYOLAR KOŞULUR: CI dışı arayüz senaryosu elle koşulur; atlanan adıyla DENENMEYEN'e.
9. DEĞİŞEN KODUN BÜTÜN YOLLARI: değişen koda dokunan her arayüz yolu (toplu yükleme, Excel/Sheets, toplu işlem, geri yükleme) koşulur.
10. DÜZELTMENİN KOMŞULARI: aynı formülü / ortak yardımcıyı kullanan HER yol denenir; komşu listesi tahminle değil test/ taramasıyla. Ortak katmana / ayara / yedeğe yazan değişiklikte şema kapısı (sema-kapisi-bs7) ve geri yükleme testleri komşudur.
11. HER SÜZGEÇ, HER SEÇENEK: rapor her süzgeç seçeneğiyle açılır; toplam = satırlar.
12. İNSAN HIZI VE KLAVYE: formlar gerçek tıklama + Tab + insan hızında da denenir; "veri bozulmaz" kayıttan sonra veri tabanı okunarak söylenir.
13. TARİHE BAĞLI TEST YOK: göreli tarih + sahte saat (`config.now`, test/fixtures/goreli-tarih.mjs); ayın 1'i, ay / yıl sonu, hafta sonu / bayram ayrıca. Gerçek tarihli "D+n" satırı yıl sonunda "Bu Yıl"ın dışına düşer: son aday Aralık'ın son haftasındaysa tam test bir kez de süreç saati 31 Aralık'a alınarak koşulur.
14. TEST ORTAMI ≠ GERÇEK KURULUM: testte değiştirilen ayar (lisans, saat, vekil) bulgu yazılmadan önce gerçek kurulum koşuluyla denenir.
15. ÖLÇÜMLER TEK TEK: iki ölçüm / yük koşusu aynı anda çalışmaz (`flock`); önce / sonra aynı veri kopyasıyla (bkz. 52).
16. AJAN ONAYI KANIT DEĞİL: ana oturum ham çıktıyı / CI'yi kendisi okur; ajan raporu ↔ CI çelişirse sonuç BAŞARISIZ.
17. SIRA VE GEÇMİŞ VERİ: durumlu işler (şirket, yedek, sil-geri yükle) rastgele sırayla ve eski sürümlerin gerçek verisiyle denenir.
18. BENZETİM GERÇEK PLATFORM DEĞİLDİR: platforma özgü düzeltme o platformun gerçek koşusunda (Windows → CI) en az iki kez yeşil görülmeden "düzeldi" denmez.
19. ZİNCİRDE HATA DURDURUR: Bash aracında `set -e` ETKİSİZ → `&&` ya da her adımdan sonra `|| exit 1`; heredoc'lu betikte ilk satıra `|| exit 1`, commit / push aynı zincirde.
20. ARA SIRA KIRMIZI ZORLA ÜRETİLİR: yeniden deneme / süre uzatma yok; ön koşul betikle zorla kurulur, yeşil yalnız ön koşulun oluştuğu denemede sayılır.
21. HER PUSH'UN CI'Sİ AYRI OKUNUR: `node tools/kanit.mjs ci <commit> --bekle <dk>`; sonrakinin yeşili öncekinin kırmızısını kapatmaz; temizlik hatası asıl hatayı ezmez.
22. UZUN KOŞU GÜN SINIRINI GEÇER: sunucu sahte saatle; gün dönerse sonuç geçersiz; "bugün"ü bir kez okuyan test test/fixtures/surec-saati-sabah.mjs'i İLK içe aktarır (zorla: test/gece-yarisi-zorla.mjs).
23. ESKİ KOD AYRI KOPYADA: `git checkout <eski> -- dosya` yok; `git archive <eski> | tar -x` ya da `git worktree`.
24. DOLU DİSKTEKİ KOŞU GEÇERSİZDİR: uzun koşudan önce `df -h /` (≥ ~5 GB); bitmiş ölçüm kopyaları kanıt alındıktan sonra silinir.
25. ORTAK NOT DEFTERİ ÇAKIŞIR: eski kod kopyası / ara dosya BENZERSİZ adlı klasörde; başka ajanın klasörü kullanılmaz.
26. BELGEYİ TEK TEK GÖNDERME: BELGE_YOLLARI içindeki belge tek başına gönderilebilir (CI başlatmaz); dışındaki (docs/kanit, testin okuduğu belge) kodla birlikte.
27. KAYNAK TARAYAN TEST CRLF'Yİ BİLİR: satır bölme `/\r?\n/`; `.` "\r"yi kapsamaz.
28. BEKLENTİ DEĞİŞEN SENARYO KOŞULUR: beklentisi değiştirilen e2e koşulup yeşili görülmeden teslim edilmez.
29. node_modules GENEL KLASÖRE BAĞLANMAZ: genel klasöre bağlı depoda `npm ci` hedefi siler; genel araç için `NODE_PATH`.
30. TEST GERÇEK LİSANS SERVİSİNE ULAŞMAZ: programı ayrı süreçte açan her test / araç `HUKUK_LICENSE_URL=http://127.0.0.1:9` verir (denetim test/lisans-servisi-izolasyonu.test.mjs).
31. AYNI TARİHLİ KAYITLAR KİMLİKLE SIRALANMAZ: aynı tarihte sıra olay sınıfı → yazım sırası (rowid/seq); sınıf içi sıranın toplamı değiştirmediği gösterilir.
32. SON ADAY BAĞIMSIZ GÖZ GÖRMEDEN İLAN EDİLMEZ: yargıç turundan sonra para çekirdeğine giren her değişiklik dar kontrol görür; kâhin ve motor kuralı aynı elden aldıysa kâhin sayılmaz.
33. DOSYA ADI WINDOWS'TA AÇILMALI: < > : " | ? * ve sonda boşluk / nokta yok; aynı klasörde yalnız harf büyüklüğüyle ayrışan iki ad olmaz (kanıt / koşu adları dahil) (denetim test/platform-tasinabilirlik.test.mjs).
34. TESTİ GEÇİREN YARDIMCI ÜRÜN DAVRANIŞINI GİZLEMEZ: soruyu kendiliğinden yanıtlayan yardımcı her yanıtı nedeniyle yazar; beklenen "soru var / yok" bildirilir.
35. PAKET TAM TESTİ BİTMEDEN BİRLEŞMEZ: düzeltme paketi kendi tam `npm test`'i + dokunduğu e2e'ler yeşil görülmeden ana dala alınmaz.
36. AJAN BAŞKASININ SÜRECİNİ ÖLDÜRMEZ: `pkill -f` / `killall` yok; yalnız kendi pid'i (çalışma dizini / komut satırı doğrulanarak); joker desenle silme yok, yalnız kendi tam yolu.
37. ADAYIN E2E LİSTESİ TAHMİNLE SEÇİLMEZ: adayda ci.yml'nin BÜTÜN e2e listesi (+ CI dışı senaryolar) koşulur.
38. KIRMIZININ NEDENİ OKUNUR: kırmızı ancak iletide beklenen neden görülünce kanıttır; yeni kodda yeşil görülmeden tek başına sayılmaz.
39. PENCERE SEÇİCİSİ KONUMA VE KAREYE BAĞLANMAZ: `${MODAL}:nth-last-child(1 of ${MODAL})`; okuma `is-visible` beklemesinden sonra; beklenen soru `if (varsa)` ile atlanmaz (zorla: test/e2e/pencere-yaris-zorla.mjs).
40. KÂHİN PROGRAMA UYDURULMAZ: netleştirme yalnız kullanıcı kararından / önceden yazılmış metinden; baş mimarın verdiği "BAŞ MİMAR KARARI" diye iş listesinde ve teslim notunda gerekçesiyle, kullanıcıya gösterilir.
41. BÜYÜK YAPISAL DEĞİŞİKLİK TAM KAPIYI BEKLEMEZ: yeni çekirdek modül / para-yükleme yoluna yapısal değişiklik adaya girince o adayda BİR KEZ tam `npm test`.
42. KILAVUZ PDF'İ KAYNAKLA BİRLİKTE ÜRETİLİR: HTML değişince `docs/kilavuz/pdf-uret.mjs` + `pdf-denetle.mjs` aynı adayda.
43. FARK GÖRÜLDÜKTEN SONRA PARA KURALI KULLANICIYA SORULUR: para / kapama sırası netleştirmesini baş mimar vermez; iki seçenek + öneri; yanıta kadar ne kâhinde ne kodda kesinleşir; 5 dk yetkisi uygulanmaz.
44. ORTAK AĞAÇTA COMMIT YALNIZ KENDİ YOLLARINLA: `git add -u/-A`, `commit -a` yok; `git status -s` okunur, `git add <yol>`.
45. "KİME KAÇ KEZ" İLKESİ PLANDA YAZILIR: dış servise bağlı, durum tutan özellikte kime kaç kez / çift işlem ilkesi planda yazılıp onaylatılır; son adayda yeni kural girmez.
46. DÜZELTME AJANI TUR BAŞINA YENİ BAŞLAR: her tur temiz bağlamlı yeni ajan (tasarım notu + önceki tur özetiyle; bugün düzeltme ana oturumda — Açık iş; ajan açılırsa bu kural geçer); dış servis çekirdeğinde en yüksek izinli efor. Aynı aileden iki dar kontrol üst üste gerileme verirse kullanıcıya sorulur ve BEKLENİR. ÇALIŞAN AJANA EK KAPSAM GÖNDERİLMEZ: yalnız "bitir ve raporla" ya da kapsamı daraltan bildirim; yeni karar bir sonraki temiz ajana.
47. TOPLU İŞTE ÖĞE BAŞINA AĞIR OKUMA YOK: gereken alanlar toplu SQL ile, toplam SQL'de; "olay döngüsü en çok" da ölçülür; yeni toplu / rapor yolu planda hacim bütçesiyle yazılır, geliştirme sırasında büyük veride ölçülür; hız düzeltmesi eşdeğerlik testi + aynı kopyayla önce / sonra; atomik yazmada olay döngüsüne sıra verilmez.
48. DOSYAYA DOKUNAN TEST WINDOWS'TA ERKEN KOŞAR: dosya silen / taşıyan / kilitleyen test (ve ürün yolu) yazıldığı gün çalışma dalına itilip CI Windows'ta görülür; "açmayı denedi → sonra dosya değişti" sırası ayrıca.
49. İŞ AKIŞI DOSYASI ELLE BİRLEŞİMDEN SONRA AYRIŞTIRILIR: `python3 -I -c "import yaml,sys; yaml.safe_load(open(sys.argv[1]))" <dosya>`; ci-kapi-listesi yetmez; koşunun iş listesi boşsa iş akışı bozuktur.
50. SÜRELİ ARKA PLAN İŞİ BEKLEMEZ: 2 saat sınırlı işe bekleme döngüsü konmaz; sıra `flock` ile ya da öncekinin bildirimi gelince ayrı başlatılarak kurulur; başka işin çıktısındaki metin işaretine bağlanılmaz.
51. DÜZELTME TESTİN KENDİSİNDEYSE ESKİ KOPYAYA ESKİ TEST GİRER: eski kopyaya yalnız yeni yardımcı (ön yükleme, zorlama betiği) kopyalanır.
52. ÖLÇÜM SIRASINDA YÜK BAŞLAMAZ: ölçüm `flock -x /root/destek-ortam/olcum.lock`, yük (tam npm test, e2e yığını, mutasyon) `flock -s /root/destek-ortam/olcum.lock`; ölçüm raporu /proc/loadavg yazar, yük > çekirdek sayısının yarısıysa ölçüm geçersiz.
53. DEĞİŞEN YOL BÜYÜK VERİDE, YENİ ÇEKİRDEK ESKİ SÜRÜMLE SINIF SINIF ÖLÇÜLÜR: (a) yanıtı ya da okuduğu hesap değişen HER isteğin süresi temiz büyük veride önce / sonra ölçülür; (b) yeni çekirdek modülün eski sürümün gerçek koduyla karşılaştırması sınıf listesiyle (her kayıt türü × boş / eksik / tam) KALICI testte tutulur, karar numarasıyla açıklanmamış fark birleşmez; (c) üst üste gerilemenin "nasıl ilerleyelim" sorusu BEKLENİR (5 dk yetkisi uygulanmaz).
54. TESTE ANA DEPONUN GIT DEĞİŞKENİ VERİLMEZ (`GIT_DIR` / `GIT_WORK_TREE`): geçici klasörde commit yapan test ana deponun dalına yazar; eski sürüm etiketi isteyen test `git worktree add --detach` kopyasında koşulur; her koşudan / ajan raporundan sonra `git status -sb` + son commit okunur.
55. SÜRE SINIRI TOPLAMDAN HESAPLANIR: zincirli arka plan koşusunun dış sınırı adımların ölçülmüş süreleri toplamı × 1,5'ten küçük olmaz; ağır tohumlar ayrı ve paralel, her biri kendi sınırıyla; sınıra takılan adım BELİRSİZ (ders 2), yalnız o adım yeniden koşulur.
56. GÖREV METNİ DOSYAYA YAZILIR, KABUK AÇMAZ: Write aracıyla ya da tırnaklı heredoc'la (`<<'EOF'`); tırnaksız heredoc'ta ve kabuktan geçen f-string'de ters tırnak / `$(...)` yok; üretilen metin göndermeden önce okunur, `git status -s` temiz görülür.
57. YENİ DENETİM KOMŞUSUYLA AYNI GÖRÜNÜR: eklenen düğme / kutu / seçici aynı satırdaki komşusuyla yazı ailesi, punto, yükseklik, çerçeve bakımından ekran görüntüsünde karşılaştırılır, e2e'de hesaplanmış stille tutulur; ekran yürüyüşünde sayıların yanında görünüm uyumu da okunur.
58. YENİ TEST DOSYASI KAYNAK TARAYICILARIN KOMŞUSUDUR: yeni test / araç / e2e dosyası ekleyen birleşimin dar testine test/lisans-servisi-izolasyonu, test/platform-tasinabilirlik, test/yazim-duzeni, test/ci-kapi-listesi, test/kanit-araci girer; seyrek sınama ağacına `.claude` dahil edilir.
59. KABUL TESTİNİN VERİSİ AYIRT EDİCİ SEÇİLİR: beklenen her sayı, olası yanlış yolların (dağıtım sırası, tarih yerine vade ya da devir günü, yuvarlama) her birinde FARKLI çıkmalı; tek veriyle ayırt edilemiyorsa ikinci veri eklenir; "hangi yanlış kod bu testi geçerdi?" sorusu yazılı yanıtlanır.
60. PARA ÇEKİRDEĞİNİN KOMŞUSU MUTABAKATTIR: para çekirdeğine dokunan her turun komşu listesine bütün mutabakat ve güvenilirlik testleri girer (ders 10'un taraması bunları dışarıda bıraksa da).
61. SAHTE DIŞ SDK GERÇEĞİN KISITLARINI TAŞIR: testteki sahte SDK / servis (Facebook SDK, EDM, Meta API) gerçeğinin reddettiği girdiyi / çağrı biçimini o da reddeder; gerçeğin belgesinden ya da gözlenen davranışından yazılır, reddi birim denetimiyle tutulur.
62. KARŞILAŞTIRILMAYAN SATIR "FARK YOK" DEĞİLDİR: model ↔ program sonucu yalnız "fark 0" diye okunmaz; karşılaştırılmayan, bekleyen ve ölçülemeyen satırların SAYISI ve NEDENİ her sürümde yazılır; bütün bir bölüm (ör. devirden sonrası) dışarıdaysa sonuç eksiktir.
63. TEKRAR EDEN İŞ İKİ KEZ, İKİ YOL YAN YANA: kabul tablosu her ay yapılan işi (maaş, kira, taksit) en az iki kez yürütür; aynı sonucu vermesi gereken iki yol (baştan işaretli = sonradan işaretli, devirli = devirsiz) ilk testte birlikte sınanır.
64. PARA KURALI DÜZELTMESİ RASTGELE DİZİYLE DE SINANIR: elle hücrelerden başka, tohumlu rastgele işlem dizileri düzeltmesiz ve düzeltilmiş kodda bağımsız modele karşı koşulur; düzelenin yanında BOZULAN sayısı da yazılır, bozulan 0 değilse birleşmez. Karışım, değişen işlevi çağıran HER işlemi içerir (silme, iade, iptal, geri yükleme); ana oturum ajanın denemediği karışımla da koşar.
65. AJANIN TABANI GÖNDERİLEBİLİR COMMIT OLUR: yalnız yerelde kalması gereken commit (bekleyen yama, deneme) ajana taban verilmez — ajanın raporu tabanıyla birlikte uzağa gider; ana oturum taban vermeden önce tabanın uzakta olduğunu `git branch -r --contains <taban>` ile okur.
66. YENİ KAPI ADIMI, KAPININ ARACIYLA YERELDE KOŞULUR: ci.yml'ye eklenen her adım gönderilmeden önce ci.yml'deki satırıyla (`node tools/kanit.mjs kos …`) koşulur, "GEÇTİ" hükmü görülür; testin kendi çıkış kodunun 0 olması yetmez (tanınmayan özet satırı BELİRSİZ = kırmızı).
67. İKİ SAHTE SAAT ÜST ÜSTE BİNMEZ: süreç saati kaydırılmış testte tarayıcı saati gerçek `Date` ile kurulur; ekran testi gece (00:00–06:00 UTC) de koşulup görülür; sahte sunucu / kısa süre sınırı, test süreci 8 sn donsa da programa "bağlantı koptu" dedirtmez.
68. DIŞ SERVİS SIRADAN HESAPLA DENENİR: dış servis onayından sonra, ilk müşteriden ÖNCE, uygulamada hiçbir rolü olmayan sıradan bir hesapla baştan sona bağlantı denenir ve panelde her iznin erişim düzeyi okunur; yönetici / geliştirici hesabıyla geçen deneme tek başına kanıt değildir (Meta, EDM ve sonrakiler).

### Verimlilik (kullanıcı, 12.10.2026: "geçmişte yaptığın hatalardan aldığın dersleri göz önüne al; gereksiz zaman ve kullanım limitimi harcayacak işlemlerden uzak dur!")
- Kanıt için GEREKEN kadar koşulur, fazlası değil: geliştirme sırasında yalnız değişen alanın testleri; tam `npm test` iş başına bir kez (bitişte); uzun koşular
  (mutabakat 5.000+, güvenilirlik 10.000, ölçek) yalnız son adayda, bir kez, GitHub'da.
- Bağımsız doğrulama bir tur; yalnız yeniden üretilmiş bulgu varsa düzeltme + bir kontrol turu daha. Aynı iş iki ajana yaptırılmaz; ana oturum ajan raporunu ÖZET
  kanıtla (kırmızı / yeşil sayıları, CI) denetler, işi baştan yapmaz.
- ADAY KAPISI SON DALGADA: tam kapı (tam `npm test` + ci.yml'nin bütün e2e'si + CI dışı senaryolar) ancak açık bulgu ve bekleyen düzeltme kalmayınca başlatılır; arada
  yalnız birleşim dar testi + değişen alanın testleri. Bağımsız turlar (kâhin, dar kontrol) adaydan ÖNCE biter.
- TOKEN (kullanıcı 06.11 ve 22.12.2026, AYNEN: "arka planda okuma yaparken fazla token tüketen, işi bitmiş dosyalar, belgeler, yada gereğinden uzun metinler var ise
  kontrol et. gereğini yap. kısaltırken yada kaldırırken dikkatli ol."). Her çağrı BÜTÜN bağlamı yeniden okur; bu yüzden:
  (1) bekleme için yoklama yok, bildirim beklenir; bağımsız komutlar tek çağrıda; çıktı kesilerek okunur; tekrar eden sorgu yok;
  (2) uzun belge baştan sona okunmaz: aranır, yalnız gereken satır okunur; büyük okuma / tarama ajana verilir, ana bağlama özet girer;
  (3) bu dosyaya olay ve gerekçe yazılmaz; her sürüm kapanışında Açık iş temizlenir, eski metin AYNEN arşive;
  (4) sürüm iş listesinin zaman sıralı kaydı ayrı dosyada (-KAYIT); ajanın görev metni belgenin tamamını değil gereken kaydın başlığını / satırını verir ve bu dosyada
  zaten yazılı kuralı tekrarlamaz (metne AYNEN gireceği yazılı kurallar ile yedek dalı kuralı hariç);
  (5) küçük düzeltmeler birleşik turda, hepsine TEK dar kontrol (her fark yine dar kontrolden geçer); (6) CI sonucu push başına bir kez, yalnız Doğrulama Kapısı işinin son
  satırlarından; (7) uzun arka plan koşusu baştan 2 saat sınırla; (8) kâhin README'si "güncel kurallar dizini" + "bakım geçmişi" diye bölünür, kâhin ajanı yalnız dizini ve
  kendi bölümünü okur; (9) dar iş (dar kontrol, ölçüm, inceleme) dar araçlı `destek-ajan` türüyle başlatılır (.claude/agents; tür yoksa genel amaçlı), yalnız kod
  arama / okuma işi `Explore` ile (bu dosya ona yüklenmez; gereken kural görev metnine yazılır; model ve efor kuralı onun için de geçerli).
  Kalite kuralları (yeniden koşu, kodu görmeyen kâhin, eski kod kırmızısı) tasarruf konusu DEĞİLDİR.
- UZUN OTURUM (kullanıcı, 21.10.2026): sıkıştırmadan ÖNCE her karar / istek / ara sonuç zaten belgeye yazılmış ve gönderilmiş olur (kaynak her zaman depo belgesidir). Bağlam
  şişmişse İŞ SINIRINDA, iş ortasında değil, kullanıcıya `/compact` (ya da yeni oturum + DEVİR NOTU) önerilir. Sıkıştırmadan sonra karar gerektiren her şey koddan / belgeden
  yeniden doğrulanır, özetten anlatılmaz.
- ÖZ ELEŞTİRİ (kullanıcı, 10.12.2026: "önerini uygula, öz eleştirelerini bundan sonraki adımlarda göz önünde tut"): (1) bulgu başına tur açılmaz, bulgular toplanıp bir
  turda düzeltilir; tur açma ölçütü bulgunun ETKİSİDİR (para / defter / KDV sayısı, veri, devir), etiketi değil; (2) programı değiştirmeyen kalemde yeni ajan / yeni koşu
  açılmaz; (3) ajan görev metni dar: ana oturumun ya da CI'nin koşacağı tam test / e2e yığını / komşu taraması ajana verilmez; ana yanıt gelince kalan uzun doğrulama kesilir;
  (4) ajanın önerdiği YENİ denetim / uyarı / özellik sürüm ortasında alınmaz, sonraki sürüm listesine gider; ancak para / veri hatasını kapatıyorsa kullanıcıya süre ve kullanım
  hakkı bedeliyle sorulur; (5) her turda değişen alanın testleri + eski kod kırmızısı + dar kontrol; ağır kapı (tam test, komşu taraması, gerçek veri, ekran yürüyüşü) her turda
  değil, birleşim adayında BİR KEZ (ders 41 / 60 ve DÖNGÜ FRENİ aynen); kapsam genişlerken bedeli söylenir, bitiş tahmini her ara raporda güncellenir.
- AJAN MODELİ VE EFORU (kullanıcı 11.11, 21.12 ve 22.12.2026; kullanıcı aksini söyleyene kadar BÜTÜN sürümlerde): bütün alt ajanlar kullanıcının sohbette verdiği modelle (adı
  belgeye / commit'e YAZILMAZ; yeni oturumda kuşku olursa kullanıcıya sorulur; ana oturum o modelde değilse `model` parametresiyle verilir; başlatıldıktan sonra ajanın kaydından denetlenir; çalışan ajan model için
  durdurulmaz) ve efor `high` ile — `effort` her zaman verilir,
  altına inilmez, üstüne ancak kullanıcı o ajan için açıkça isterse çıkılır. Fork ajan ana oturumun eforunu alır → kullanılmaz; daha yüksek eforla başlayıp durdurulmuş ajan
  sürdürülmez, iş yeni ajanla baştan. Daha küçük model sınıfına inilmez. Derinlik açığını ana oturum kapatır: yeniden koşu, eski kod kırmızısı, eski sürüm fark testi, hız kabul
  ölçümü, dar kontrol bulgularının yeniden üretimi. Ana oturumun modelini / eforunu kullanıcı ayarlar.

## Dil (kullanıcı, 10.10.2026: "türkçe yaz", "türkçe yaz bildirimlerini")
- Kullanıcıya giden HER yanıt, durum bildirimi ve liste Türkçe yazılır (İngilizce ara rapor yok).

## Kullanıcının tekrar eden şikâyetleri (aynı hataya düşme)
1. "Onca test yaptım deyip mantık hatalarını görmüyorsun." → Test sayısı değil senaryo çeşidi; kartları aç, kullan.
2. "Yayın öncesi sağlama" → GitHub'a birleştirme/yayın yok; önce paket, kullanıcı doğrular.
3. "Kişi bir kez girilir" → kayıt ↔ cari ↔ taksit zinciri tek girişle kurulur; isim eşleşmesi önerilir, çift cari açılmaz.
   (2.0.18 nihai kararıyla kayıt → cari OTOMATİK zinciri kalktı; cari elle/Excel'den açılır, isim eşleşmesi önerisi sürer.)
4. "Dediklerimi gerçekten yap" → istenen her madde için yapılan iş ve kanıtı (test adı / ekran görüntüsü) yazılır.
5. "BİR ÖNERİ YADA YENİLİK YAPARKEN PROGRAMIN GENEL İŞLEŞİYİNİ BİLMEK GEREKİYOR AMA, BEN YAKALAYAMAM Kİ HER SEFERİNDE BÖYLE" (24.12.2026) → ÖNERİ SÜZGECİ: öneri, soru ya da yeni davranış
   kullanıcıya yazılmadan ÖNCE (1) aynı iş BUGÜNKÜ programda baştan sona yürütülür: eksik, tam ve FAZLA tutar (avans), taksitli, iadeli, davalık cari; (2) "bu, hangi günlük işi bozar ya da yanıltır?"
   yazılı yanıtlanır; (3) kılavuz ve eski kararlar aranır. Üçü yapılmadıysa öneri yazılmaz; öneriyle birlikte programın bugün ne yaptığı bir cümleyle söylenir. Ajanların önerileri de bu süzgeçten geçer.
6. "en mükemmeli hedefliyorsun, basit işleri karmaşıklaştırıyorsun, söyleneni genellemeye ve daha geniş manalar çıkarmaya çalışıyorsun" (28.12.2026) → Söylenen, söylendiği kadar uygulanır; daha geniş bir anlam
   çıkarılacaksa uygulanmadan önce tek cümleyle sorulur. İşi gören en basit yol seçilir.
   ÖRNEKLE KARAR (kullanıcı, aynı gün: "her durumda değişebilir kararlar, bazen derin analiz gerekir bazen de abartmamak"). Ölçü: bu iş ofiste günlük olarak yapılıyor mu, yanlışsa müşteri ne kaybeder?
   - DERİN ANALİZ gerekti: taksitli müşteride Gecikmiş Borç fazla çıkıyordu. Her ofiste olur, müşteriden yanlış para istenir → nedeni sonuna kadar arandı, doğruydu.
   - ABARTMA oldu: hiçbir ofisin art arda yapmayacağı on adımlık rastgele işlem dizisindeki kart farkı saatlerce kovalandı, paket bekledi → ilk görüldüğünde tek cümleyle sorulmalıydı.
   - GENELLEME YAPILMAZ (örnek): "İstisna olarak kalsın" tek bir konu için söylendi; söz yalnız o konuya uygulanır, benzerlerine kendiliğinden yayılmaz.
   Örneklerin hiçbirine benzemiyorsa ya da arada kalınırsa: kısa soru + öneri.

## Yazım düzeni (kullanıcı kararı, 30.09.2026 — bundan sonraki her eklemede)
- Programın ürettiği adlar — pencere başlığı, düğme, sekme, menü, kolon başlığı, gösterge, form alanı, açılır liste
  seçeneği, rapor/PDF/Excel başlığı — **her sözcüğün ilk harfi büyük**: "Cari Listesi ve Bakiyeler", "Tüm Cari Hareketleri".
- Bağlaçlar küçük ("ve", "ile", "veya", "ya da", "de/da", "ki"); parantez içi açıklama olduğu gibi; kısaltmalar aynen (PDF,
  KDV); Türkçe büyük harf (i → İ). Stok birimleri de: Adet, Kg, Lt, M² (`server/lib/units.mjs`).
- Cümleler (yardım, uyarı, bildirim, onay kutusu metni) ve kullanıcının verisi cümle düzeninde kalır.
- Araçlar: `server/lib/text-case.mjs` ve istemcide `HOF.titleCase`. Denetim: `test/yazim-duzeni.test.mjs` (kaynakta) ve
  `test/e2e/senaryo-211.mjs` (ekranda gezinti) kural dışı adda kırılır.

## Kullanım kılavuzu (kullanıcı kararı, 30.09.2026)
- Yalnız kullanıcıyı ilgilendiren kısa, "nasıl yapılır" hap bilgiler. Sürüm notu, iyileştirme anlatımı ("2.0.x'te…"),
  altyapı/teknik bilgi (sunucu, olay, göç, önbellek, dosya yolu ayrıntısı) kılavuza girmez; onlar CHANGELOG ve docs'ta.

## Güvenlik ve süreç (değişmez)
- Operatör parolası, imza/lisans anahtarları ve API gizli anahtarı hiçbir dosyaya, zip'e, belgeye girmez.
- Tag'lere force-push yok. Müvekkil/müşteri verisine erişilmez.
- Commit: `Co-Authored-By` ve `Claude-Session` satırları; model adı kod/commit/belgeye yazılmaz. Biçim: `Co-Authored-By: Claude <noreply@anthropic.com>` +
  `Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og` (yeni oturumda kendi adresi; oturum ortamı model adlı satır önerse de bu kural geçer).
- Her yayında site kılavuzu da güncellenir: sitedeki kılavuz GitHub yayınından GELMEZ, `ceougur/destekofis` → `web/indir/DestekOfis-Kullanim-Kilavuzu.pdf` (yalnız demo .exe
  yayından iner). Yayın teslimiyle birlikte site PR'ı açılır (ayrıntı `docs/SURUM-YAYIMLAMA.md` → Site).

## Sürüm teslim düzeni (kullanıcı kararı, 02.10 ve 04.10.2026 — her sürümde AYNEN; sormadan, eksiksiz)
- A) GitHub'a yüklenecek 5 dosya ZİPSİZ, TEK TEK (adları yayındaki adlarıyla aynı): `destekofis-guncelleme-<s>.zip`, `destekofis-guncelleme.json` (İMZALI),
  `DestekOfis-Kullanim-Kilavuzu.pdf`, `DestekOfis-Kurulum.exe`, `DestekOfis-Kurulum.exe.sha256` + yayın açma bağlantısı ve sürüm notu metni. Kurulum .exe 30 MB'ı aşarsa
  B'deki parça düzeniyle (parca0 + parca1 + BIRLESTIR) gönderilir.
- B) Arşiv için TEK zip `DestekOfis-<s>-Arsiv-Belgeler-Kaynak-Denetim.zip` (sürüm notları, kanıt, git bundle, test çıktıları, SHA256SUMS; GitHub'a YÜKLENMEZ — adında ve
  OKU-BENI'de yazar). Büyük dosya parçalara bölünür: parça ~19 MB'ı aşmaz; BIRLESTIR.bat (copy /b + certutil sha256 denetimi, Türkçe sonuç) + .md BİR ZİP İÇİNDE.
- Kaynak paketi: depo SIĞ klonlanır → önce `git fetch --unshallow origin`, sonra `git bundle create`, sonra paketten `git clone` ile doğrula.
- İmza anahtarı: kullanıcının oturuma YÜKLEDİĞİ dosya (`/root/.claude/uploads/<oturum>/*imza-anahtari*.pem`); ortam değişkeninde aranmaz; `node tools/release.mjs --anahtar
  <o dosya>`. Anahtar hiçbir zip'e, depoya, belgeye girmez; iletide @ ile ANILMAZ. Dosya yoksa kullanıcıdan oturuma YÜKLEMESİ istenir (sohbete yapıştırması değil).
- Kurulum: `npm run build:windows` (Wine + Inno Setup). Yeni kapsayıcıda önce `dpkg --add-architecture i386; apt-get install wine wine32 binutils-mingw-w64-x86-64` (windres
  yoksa başlatıcı SİMGESİZ derlenir) ve `mkdir -p /run/user/0 && chmod 700 /run/user/0` (yoksa wineserver çöker, ISCC iletisiz düşer).
- Akış: testler → PR → kullanıcı "birleştir" → CI yeşil → birleştirmeyi ana oturum yapar → kullanıcı dosyaları yükleyip yayın açar (tag v<s>) → "yayımladım" → yayındaki
  dosyalar bayt bayt + güncelleyici "available" denetimi → site PR'ı. Site: demo .exe yayından iner, kılavuz İNMEZ. Kılavuz PDF'i (yayın + site) `client/kilavuz/`'dan alınır
  (`docs/kilavuz/` altındaki izlenmeyen PDF eskiyebilir).

## Standart / Pro (kullanıcı kararı, 29.09.2026)
- Tek program, tek kod, tek güncelleme; Pro lisansla açılır. Düzeltme ve yeni özellik herkese gider; yalnız kullanıcı
  "Pro'ya özel" derse Pro kilidine girer. Ayrıntı: `docs/PRO-UZAKTAN-GORUNTULEME.md` → "Paket kuralları".

## Kalıcı ürün kararları (özet; kaynak ve ayrıntı `docs/GECMIS-KARARLAR.md`)
- Kasa penceresi YALNIZ NAKİT; havale / POS / kart banka modülünde. Tahsilatta "POS", ödemede "Kredi Kartı" (görünen metinde "Kurumsal" yok); kayıtlı değer `card`.
- Cari yalnız "+ Yeni Cari" ve "Excel / Sheets'ten Yükle" ile açılır; tablodan cari alma yolu ve detay kartındaki Cari kutusu KALDIRILDI. Taksit → Tablodan Aktar
  KAPANDI (2.4.5 madde 2; önceden aktarılmış kartlar durur, Son Aktarımlar › Geri Al açık); KAYITTAN TAKSİT KALKTI (taksit cariden yapılır). Aynı Excel ikinci kez yüklenince telefonsuz / no'suz satır yeni cari açar — böyle kalır.
- Eksi stok: program sorar, "izin ver" denince eksiye düşer; böyle kalır. Eksi üründe "Eksi Stok −15 Adet" gösterimi.
- Şirket = ayrı veri dosyası (`sirketler/<kod>/`), kod 001, 002…; EN FAZLA 2 şirket (Pro dahil; 3+ eski kurulumlar kalır); sınırda "+ Yeni Şirket" HİÇ görünmez (müşteri geri
  dönüşüyle yeniden). Çalışma oturumu kalktı: solda şirket, ortada sayfalar. Yedekler `backups\<kod> - <ad>\`, Geri Yükle var (kalır). Şirket Verisini Sıfırla: önce zorunlu yedek,
  onay kutusu şirket koduyla dolu gelir. Drive yedeği KALDIRILDI, yalnız yerel yedek; "Google Drive'a Bağlan" ileride, kullanıcı isterse.
- Uyarı ufku bütün sayfalarda son 7 gün. Kayda Git başka sayfadaki kaydı açar.
- Raporlar: her raporda alt TOPLAM satırı (ekran / PDF / Excel aynı); ilk açılış "Bu Yıl", son dönem hatırlanır; boş dönemde ipucu. Tahsilat raporlarında toplam Excel'den gelen
  açılışı (önceden ödenen) DAHİL eder; Kasa raporları değişmez.
- Fatura: "kes" değil "kaydet"; Stok Kodu tekil; icra dosyası bağı YOK; iade belgesi de düzenlenir; pasif düğmenin nedeni görünür yazı; fatura kapama yöne göre (hayalet kısmi
  ödeme yok), "Kapatılacak Fatura" ve "Mahsup Et" var.
- e-Belge ve e-SMM (entegratör yalnız EDM Bilişim) AÇIK, test ve canlı. Gönderim: "Kes ve Gönder" / "Kes, Sonra Gönder"; "Listeden Sil" etkileri GERİ ALMAZ. Mükellef işaretini
  yalnız Mükellef Sorgula koyar; numaralı belgede tür değişmez; "Müşteri Fişi Olarak Bırak", "Kâğıt Makbuz Olarak Bırak", "Nihai Tüketici"; e-Arşiv / e-SMM iptali 8 gün, İLETİM tarihinden; numarayı
  program verir, silinen numara kullanılmış sayılır; 11048'de yalnız kendi ETTN'i; EDM APPLICATION_NAME 'destekofis30'.
- Banka modülü: plan `docs/BANKA-MODULU-PLAN.md` her koşulda ("plana uy"); plan susarsa en yaygın / modern; Banka Ayarları'nda standartlar seçili gelir; kararlar K1–K13 planın
  Özet'inde; senetler 121/321, Şüpheli Alacaklar 128/129. Çek / Senet tahsilatı faturayı kapatır. Vergi Ödemesi (B 360) + KDV Mahsup fişi var.
- Tablo borcu tek yerde hesaplanır (Kalan önceliği); kayıt bağı sessizce kopmaz. Personel Özlük (KVKK). PDF / Excel düğme adları "PDF" / "Excel"; bildirimde "Kopyala". Muhasebe
  rolü Finans Raporları'nı görür (Anlık Durum yalnız yönetici).
- Otomatik güncelleme: açılışta + saatte bir denetim (kendiliğinden kur kapalıyken de sorulur, "hazır" bildirimi); gün içinde arka planda indir + doğrula, sonraki açılışta kur;
  hazırda yalnız en yeni paket; açılışta ≤60 sn son denetim; mesai dışı ya da 15 dk boşta kur; yayından geri çekilen hazır sürüm kurulmaz. Her yayın tam paket, sürüm numarası
  öncekinden büyük.
- Sürüm notu KISA (CHANGELOG + GitHub yayın metni iki üç satır); ayrıntı `docs/<s>-DEGISIKLIKLER.md`.
- MOBİL herkese, en çok 3 eşli uzak cihaz; mobil değişikliğinde mobil özet ölçümü yinelenir. LİSANS ADRESİ destek-ofis.vercel.app DEĞİŞMEZ. Pro uzaktan görüntüleme:
  `docs/PRO-UZAKTAN-GORUNTULEME.md`. Resmî olmayan WhatsApp otomasyonu yapılmaz.
- KARAR ÇELİŞKİSİ DENETİMİ (kullanıcı, 23.12.2026, AYNEN: "eskiden verdiğimiz doğru kararlarla yeni kararların çelişmemesine de dikkat edelim."): yeni karar yazılmadan ve eskiden kalma bir davranış "hata" diye
  düzeltilmeden ÖNCE aynı konudaki eski kararlar aranır (GECMIS-KARARLAR, bütün sürümlerin iş listelerindeki C / D, plan ve tasarım belgeleri, koddaki karar numarası). D kaydına 'ÇELİŞKİ DENETİMİ: bakılan kararlar + sonuç'
  yazılır. Çelişki varsa eski karar geçerlidir: değiştirilmez, iki karar yan yana kullanıcıya sorulur. Bağımsız kontrolün görev metnine de girer.
- KURAL: kullanıcının her isteği, ne kadar küçük olsa da, AYNI ANDA "Açık iş"e ya da sürümün iş listesine yazılır ve commit edilir; "dün konuştuk" denen bir istek listede yoksa
  kullanıcıya açıkça söylenir. DÜŞÜK bulgu sonraki sürüme; UD + windows.yml ×2 aynı commit'te.

## Açık iş (yalnız güncel; eski blokların TAM metni `docs/GECMIS-KARARLAR.md`, son: "Arşiv 24.12.2026 (2)")
- DURUM 65 — 2.5.7 (Taksit Kartı ve Devir Düzeltmeleri, Değişiklik Geçmişi) YAYINDA (29.12.2026 19:59 UTC, v2.5.7 = 7b76df789; canlı denetim yeşil; site kılavuzu canlıda, ceougur/destekofis#45). Kayıt: docs/devir/2.5.7-IS-LISTESI.md.
- SIRADA: (1) 2.5.8 (45 soru YANITLANDI 31.12.2026: hepsi TEK SÜRÜMDE; kod ajanları kullanıcının sözüyle 31.12.2026 10.00 TSİ'de başlar, sıra docs/devir/2.5.8-GOREVLER/BASLA.md): Teklif → Sipariş, mobilde bütün cariler, Silineni Kurtarma, WhatsApp yenilemesi (16.02.2027'den ÖNCE yayında), kalan bulgular ve 2.5.7'de yapılmayan testler (ZORUNLU, kullanıcı 29.12.2026: "Eksik testleri sonraki sürümde mutlaka yapalım diğer sürümle beraber");
  liste docs/devir/2.5.8-IS-LISTESI.md. "Ajan kullanma" kararı yalnız 2.5.7 içindi. Bulgu önce sorulur (aşağıda). Öbür oturuma ileti YOK, yalnız sorusu yanıtlanır.
  (2) eski kayıtlardaki müşteri bilgisi (ayrı gün, ayrıca onay).
- AJAN SAYISI SINIRSIZ (kullanıcı 22.12.2026; aksini söyleyene kadar): birbirini BEKLEMEYEN işlerde alt ajanlar aynı anda başlatılır; sayıyı makinenin yükü belirler (ORTAM
  DENETİMİ, ders 52). Kullanıcıya yanıtlar KISA ("cevapların kısa olsun").
- YEDEK DALI (kullanıcı 02.12 ve 03.12.2026, AYNEN: "ajanların biten işleri hemen kaydetmesi çok önemli"): her ajan her commit'ten sonra ve iş bitince KENDİ yedek dalına gönderir
  (`claude/ajan-<sürüm>-<ad>`, ör. ajan-254-…; ağ hatasında artan beklemeyle 4 kez; zorla gönderme yok); çalışma dalına, master'a ve etiketlere ajan GÖNDERMEZ, birleştirme ana
  oturumda. Rapor taslağının her bölümü hemen commit + yedek dalı; uzun koşudan önce her şey commit; taslakta 'SÜREN KOŞU' satırı; ana oturumun süren kanıtı her ara sonuçtan sonra
  `claude/ajan-<sürüm>-ana` dalına. CI yedek dallarını koşmaz; bu oturum yedek dalı silemiyor.
- DÖNGÜ FRENİ (kullanıcı 21.12.2026, AYNEN: "kısır döngüye giriyor gibiyiz. sürekli gerileme vs oluyor farkındamısın"): (1) para çekirdeğine dokunan HER düzeltme turundan sonra ana
  oturum o turun ağacında BİR tam `npm test` koşar, sonraki tur ancak o yeşilse başlar; (2) aile başına tur tavanı: bir aile ikinci düzeltme turundan sonra hâlâ kırmızıysa yeni tur
  AÇILMAZ, nedeni kullanıcıya yazılır, fren sorusu sorulur ve BEKLENİR (ders 46 / 53); (3) bekleme zinciri kurulmaz: kâhin ya da ölçüm doğrulaması koda dokunmayan ajanı bekletmez.
- BULGU ÖNCE SORULUR (kullanıcı 28.12.2026, AYNEN: "Bir sorunu yada bulguyu yapmadan önce bana sor, 3 şık ver, birisi önerin olsun diğeride uç nokta ise uç nokta olsun. Bende buna göre karar vereyim"): sorun / bulgu düzeltilmeden ÖNCE
  sorulur, yanıt BEKLENİR: günlük işten örnek + 3 şık; biri ÖNERİ, konu uç noktaysa biri "Uç nokta, böyle kalsın". Birden çok bulgu tek iletide toplanır. Bulgularda ÖNERİYİ UYGULA ve 5 DK YETKİSİ geçmez; aşağıdaki satırın "düzeltir" sözü onaydan sonrası içindir.
- BULGU DÜZELTMELERİ ANA OTURUMDA (kullanıcı 21.12.2026, AYNEN: "çıkan bulgu ve düzeltmeleri ana oturumda kendin yap gerçekten bir hataysa"): düzeltme ajanı açılmaz; ana oturum
  YALNIZ yeniden ürettiği ve karara / beklenen davranışa aykırı bulguyu düzeltir; önceden var olan anlam, tasarım tercihi ya da iyileştirme önerisi düzeltilmez (iş listesi B /
  SONRAKİ SÜRÜME, gerekçesi kullanıcıya yazılır). KAPSAM (BAŞ MİMAR YORUMU, kullanıcıya gösterildi): 2.5.3'ün bütün bulguları; 2.5.4 planı da böyle. Dar kontrol yine YENİ ajan; para / kapama kuralı sorusu (ders 43) sorulur.
- HIZ İLKESİ (kullanıcı 21.12.2026, AYNEN: "Kullanıcının farkedemeyeceği yavaşlıkları düzeltmeye çalışma. Ms niyeleri insan gözü farkedemez"): milisaniye farkı yalnız ölçüm raporuna
  yazılır; saniye düzeyinde fark edilir yavaşlama bulgudur (ders 47 / 53 onlar için AYNEN); hız kabulünde tek geçiş yeter; bütçeyi az aşan BİLİNEN SINIR. Yanıt içeriği farkı hız değil doğruluk konusudur (ders 6).
- DEVİR BİLGİSİ (kullanıcı 23.12.2026, AYNEN: "Önceki sürümlerde hiç devir yapılmadı. İlk devir yapılan sürümle olacak"): 2.5.3 ve öncesiyle devredilmiş GERÇEK dosya yoktur;
  yalnız böyle dosyada çıkan fark bulgu sayılmaz, kovalanmaz, sorulmaz. GÜNCEL (kullanıcı
  25.12.2026, AYNEN: "2.5.4 sürümünde hiç devredilmiş program yok müşterilerde. ilk güncelleme 2.5.5 sürümünde yapılacak."): ilk gerçek devir 2.5.5 ile → 2.5.4 ile devredilmiş dosya da bu kurala girer; 2.5.6'dan
  başlayarak '2.5.5 ile devredilmiş dosya' gerçek sınıftır, sınanır.
- DEVİR NEDEN DURDU (ürün kuralı; kullanıcı 27.11.2026, AYNEN: "devir yapılırken bir sebeple duruyorya, nedenini kullanıcıya açıkça türkçe yazsın program"): devri durduran HER neden
  (ön denetim, hesap tutarsızlığı, uygulama hatası, geri alma / yenileme reddi) açık Türkçe cümleyle yazılır — ne oldu (kayıt / cari / tutar / tarih), devir neden duruyor, ne
  yapmalı, nereye gidilecek; iç kod / İngilizce ileti yok; birden çok neden birlikte; Devir Raporu'nda da. Devirle ilgili HER görev ve dar kontrol metnine girer; ana oturum ekran
  yürüyüşünde cümleleri OKUR.
- SÜREN ESASLAR (önceki uzun hâlleri 'Arşiv 22.12.2026 (1)', '12.12.2026 (2)' ve '27.11.2026 (1)'):
  DERS 5 KORUMASI: bu dosya kodu GÖRMEYEN kâhin ajanlarına da yüklenir → Açık iş'e programın dosya / alan adı, kod davranışı, sınama SAYISI yazılmaz; onlar KAYIT'ta, iş listesi
  D'de ve arşivde.
  SIKIŞTIRMADAN SONRA (kullanıcı 24.12.2026, AYNEN: "zorunlu okumaları her sıkıştırma sonu okuma önce bunu oku, 3 sıkıştırmada dönüşünde 1 oku"): dönüşte ÖNCE bu satır; zorunlu okuma
  (sürümün iş listesi ve KAYIT'ı — uzunsa açık kalemler + en yeni kayıtlar — ile `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md`) ÜÇ SIKIŞTIRMADA BİR yapılır. Sayaç
  `/root/destek-ortam/sikistirma-sayaci.txt`: dönüşte bir artırılır, 3 olunca okuma yapılıp 0'lanır; dosya yoksa okuma yapılır. Aradaki dönüşlerde iş kaldığı yerden sürer; ORTAM DENETİMİ
  yine yapılır, karar gerektiren şey yine belgeden / koddan doğrulanır.
  ORTAM DENETİMİ (kullanıcı 10.11.2026): her olayda `nproc`, /proc/loadavg, `free -g`, `df -h /` okunur, rapora 'Yük X / 4 çekirdek, bellek boş Y GB, disk boş Z GB' yazılır; yük > 4
  ya da boş bellek < 2 GB ise yeni yük başlatılmaz, kullanıcıya söylenir; disk 5 GB'ın altına düşürülmez. LİMİT: kullanıcı "kodlamayı durduralım" / "kod yazmayı durdur" derse ajanlar
  TaskStop ile durdurulur, test koşuları sürer, ana oturum birleştirme yapmaz; verilen saatte (send_later; Türkiye saati) ya da "devam"da sürdürülür.
  SORU SIRASI (prensip §4): belgeye önce 'SORULACAK', yanıt kullanıcıya gösterildikten sonra 'SORULDU'; soru turun SON iletisinde yazılır (tur ortasındaki metin ulaşmayabiliyor).
  FREN SORUSU (ders 46 / 53 (c)) beklenir, 5 dk yetkisi uygulanmaz.
  ÖNERİYİ UYGULA (kullanıcı 14.11.2026, AYNEN: "bana sorun varsa önerilerini uygula"): soru turun SON iletisinde öneriyle yazılır ve öneri BEKLEMEDEN uygulanır (iş listesinde
  'kullanıcı kararıyla öneri uygulandı'); DIŞINDA kalanlar SORULUR ve BEKLENİR: para / kapama / defter kuralı (ders 43), fren sorusu, birleştirme isteği →
  master, yayın, canlı Supabase / DNS / Cloudflare dağıtımı, müşteri / kimlik bilgisi, gizli anahtarlar; dönünce uygulananlar özetlenir (DÖNÜŞ LİSTESİ).
  SONRAKİ SÜRÜME BIRAK (20.11 kuralı; kullanıcı, AYNEN: "yapılan işlerde döngüye girmeyelim detaylara boğulup, programı yada kullanıcıyı etkileyemem hususları 2.5.1 sürümüne
  bırakalım"): programın davranışını, sayılarını, hızını ya da kullanıcının gördüğünü / yaptığını DEĞİŞTİRMEYEN her husus (test düzeni, test aracı, kâhin / sürücü iç bakımı, belge,
  ölçüm nüansı, yaşayan mutantın gösterdiği eksik test, doğrulanmamış kuşku, sayıları doğru görünüm ayrıntısı) o sürümde KOVALANMAZ, yeni tur / koşu AÇMAZ; iş listesi B'ye yazılır,
  teslim notunun DENENMEYEN / BİLİNEN SINIRLAR'ına gider. Kalite kapıları AYNEN; yeni tur YALNIZ programı ya da kullanıcıyı etkileyen, yeniden üretilmiş bulgu için; yayın kapısını
  etkileyen iç iş o sürümde kalır. Ajan ve dar kontrol metinlerine AYNEN girer (raporda 'SONRAKİ SÜRÜME').
  TOPLU KÂHİN BAKIMI (kullanıcı 11.11.2026): kâhin bakımı kod paketi başına BİR KEZ; bulunan alt durumlar TEK iletide sorulur, yanıtlar TEK bakımda işlenir; kâhin kodu görmez, kod ana
  dala girmeden ÖNCE kâhinle karşılaştırılır. KÂHİN AJANI İÇİN (ders 5): karar metinleri YALNIZ ana oturumun yazdığı özet / girdi dosyasından (program dosya / alan adı yok); iş
  listesinin hiçbir sürümü ve yapım aşaması listesi izinli değil; önceki kararlar kâhinin kendi KARARLAR.md'sinden.
  YAPIM AŞAMASI LİSTESİ: her kâhin bakımı birleşiminde AYNI commit'te yeniden üretilir (`--yapim-asamasi-yaz`; elle verilen paket etiketi korunur), ESKİ listeyle farkı dökülür (yeni /
  kapanan / değeri değişen), her yeni kayıt paketine ayrılır (adım reddinin iletisi ayrıca okunur — ders 6); 'AYRIŞTIRILMADI' bırakılmaz; yayın adayında liste BOŞ.
  AKIŞ (her kod paketi): rapor → kodu görmeyende bağımsızlık denetimi → ana oturum KENDİSİ koşar (iki TZ; eski kod kırmızısı kendi ayrı kopyasında + NEDENİ okunur; düzeltme testin
  içindeyse ders 51; komşular ders 10 / 60; ortak katman / ayar / yedek → şema kapısı + geri yükleme; yapısal → bir tam npm test, ders 41; mümkünse birden çok iş TEK sınama ağacında TEK
  tam testle) → HIZ KABUL ÖLÇÜMÜ (ders 53 (a); kötüleşen birleşmez) → EKRAN YÜRÜYÜŞÜ (günlük iş akışı ekrandan, ekran görüntüsüne BAKILIR; test sayısı yerini tutmaz) → birleştirmeden
  önce kâhin ↔ program adımları yerelde (`npm run test:kahin-cari`, `npm run test:kahin-defter`) → birleştir (commit'siz birleşim BEKLERKEN ana ağaçta başka commit YAPILMAZ) → kod
  sınananla birebir mi (diff) → kanıtla gönder → CI'yi oku (KIRMIZI İŞ VARSAYILMAZ — kullanıcı 11.11.2026, AYNEN: "varsayma doğrula": düşen adımın ADI her push'ta CI'den, NEDENİ aynı
  commit'te yerelde koşularak okunur; 'bilinen kırmızı' ancak ad da neden de öncekiyle aynıysa; okunmadıysa 'okunmadı') → DAR KONTROL (yeni ajan; prensip §9 iskeleti: fark + karar
  metinleri AYNEN + ilgili D satırı + baş mimar yorumu 'değerlendir'; düzeltmeyi yapanın raporu / KAYIT'taki kaydı ve görev metni VERİLMEZ). Görev metni dosyada, worktree yalıtımıyla;
  metne "kendi arka plan işin sürerken rapor vermeden bitirme" yazılır.
  KOPMA KURTARMA (kullanıcı 05.12.2026; kapsayıcı diskiyle birlikte değişebilir): (1) kopmadan sonra ilk iş `bash docs/devir/2.5.2-DEVAM/ortam/ortam-kur.sh` (geçmiş, dallar, etiketler,
  paketler, tarayıcı, yük sarıcısı, kilitler → /root/destek-ortam); 100 binlik ölçüm verisi `docs/devir/2.5.2-DEVAM/ortam/veri-100k.sh`; (2) her yeni sınama etiketi AYNI ANDA
  `docs/devir/2.5.2-DEVAM/ortam/etiket-defteri.txt`'e yazılıp gönderilir; (3) ana oturumun ölçüm / yürüyüş / koşu betiği KOŞMADAN ÖNCE ana yedek dalına gönderilir (kabul betiklerinin
  son hâli docs/devir/sonraki-surum/not-defteri/ana-kabul-betik/); (4) imza anahtarı yalnız paket anında yüklenir; (5) ajanlar çalışırken `bash docs/devir/2.5.2-DEVAM/ortam/anlik-yedek.sh 10 11 ajan-<sürüm>-` arka planda sürer, bitince yeniden başlatılır (kullanıcı 31.12.2026: "sürüm yapılırken iş kaybı yaşamayalım"). Agent aracından ÖNCE `cd /home/user/ofis---y-netimi`. Silme yalnız TAM
  yolla. Uzun satırlı belgelerde düzenli ifadeli grep TAKILABİLİR — python ile satır satır okunur.
  KİLİTLER VE ORTAM (ders 50, 52): ölçüm `flock -x /root/destek-ortam/olcum.lock`; yük koşuları `bash /root/destek-ortam/yuk-kilit.sh <komut>`; tam npm test
  `flock -n /root/destek-ortam/tam-npm-test.lock` — kilit doluyken süreli arka plan işi BEKLEMEZ. Tarayıcı PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 (`playwright install`
  KOŞULMAZ; CI kendi tarayıcısını kurar). Kayıt betikleri `T=$(date -u +%H:%M) python3 -I <betik>` + `|| exit 1`, commit / push aynı zincirde.
  MALİ MÜŞAVİR AJANI (docs/erp/MALI-MUSAVIR-AJANI.md; kodu görmez, her temas yeni ajan): S son adayda tam kapıdan ve UD'den ÖNCE, UI/UX ile paralel. Akış: aday → mali müşavir S + UI/UX →
  düzeltme + dar kontrol → tam kapı → CI + UD + windows.yml ×2 → paket. ÖNERİ: Bilanço / Gelir Tablosu satışa sunulmadan önce gerçek SMMM incelemesi.
- WHATSAPP (tam metin GECMIS-KARARLAR 'Arşiv 12.12.2026 (2)', '06.11.2026 (2)', '02.11.2026 (3)' — WhatsApp'a dokunan her işte OKUNUR; kullanıcı onaylı davranışlar orada, kâhin onlardan yazılır): "KİME KAÇ KEZ" GENEL İLKESİ (31.10.2026 "a";
  benzer sorular tek tek SORULMAZ, ilkeyle uygulanır, "İLKEYLE" yazılır): (1) kesin ALMADIYSA sayılmaz; (2) ALMIŞ OLABİLİRSE elenir, tek yol işteki onaylı Yine de Gönder; (3) ALDIYSA
  aynı dönemde elenir, şüphede AYNI dönem; (4) ÇIKMAZ yok; (5) taşınan / geri yüklenen veride aynı kurallar; iki okumaya izin verirse sorulur (ders 43, 45). YÖN: Meta Cloud API,
  entegratörsüz, iki yol (Elle Bağla + WhatsApp'ı Bağla), yalnız 2 bilgilendirme şablonu, Aydınlatma Metni + onay kutusu zorunlu, opt-out BİLİNEN RİSK. BEKLEYEN (kullanıcıda): vergi
  kaydı, EDM iş ortaklığı sözleşmesi, lisans sözleşmesine veri işleme maddesi, Yol 2 gizlileri / Meta panel ayarları (vergi kaydından sonra), Workers Paid kararı, dolu şirkette
  telefon ↔ masaüstü sayı karşılaştırması.
- REFERANS PROGRAMLAR (kullanıcı 12.11.2026): öneri ve kararda Mikro, Netsis, Logo, Akınsoft gibi yaygın programlar referans alınabilir; para / kapama kuralında karar hakkı kullanıcıda
  (ders 43) — sorularda 'yaygın programlarda nasıl' satırı; davranış ancak belgesi / ekranı okunmuşsa dayanak yazılır, hafızadan değil.
- SORU DÜZENİ (kullanıcı 31.12.2026, AYNEN: "Uç durumsa uç durum diye belirt şıklarda" → her soruda ve toplu sorunun her satırında "Uç durum" / "Uç durum değil" yazar, uç durumsa şıkta "Uç durum, böyle kalsın" olur; kullanıcı 06.11.2026 ve 23.12.2026, AYNEN: "sorularını anlayacağım şekilde ve önerinin de olduğu şıklarla sor" → günlük işten örnekle, terimsiz; şıklar A / B / C, öneri şıkkın yanında; örnekteki sayı
  sorulmadan önce doğrulanır): uç / seyrek konuda seçeneklere "Uç durum böyle kalsın (BİLİNEN SINIR olarak yazılır)" eklenir; öneri yine yazılır; ajan metinlerindeki
  "KULLANICIYA SORULMALI" kalıbına da girer. Seçilirse kod / kâhin değişmez, iş listesi B'ye ve BİLİNEN SINIRLAR'a yazılır.
- 5 DK YETKİSİ (son yenilemeler 21.12.2026, AYNEN: "Eğer gerçekten hataysa bulgular ana oturumda kendin düzelt. Bir süre ekran başında olmayacağım bana bir sorun olursa 5 dk içinde cevap
  vermezsem baş mimar olarak önerini uygula"; 22.12.2026, AYNEN: "Bana bir sorun olursa 5 dk sonra baş mimar olarak kararını uygula"): soru öneriyle sorulur; 5 dk içinde yanıt yoksa en yaygın öneri uygulanır, iş listesine "5 dk yetkisiyle uygulandı" yazılır, kullanıcı
  dönünce özetlenir. SINIRLAR: birleştirme isteği → master, yayın, canlı Supabase / DNS / Cloudflare Worker dağıtımı, müşteri / kimlik bilgisi, ders 43 ve fren sorusu yetkiye GİRMEZ.
- SÜREN KURALLAR (24.10.2026; tam metin "Arşiv 02.11.2026 (3)"): KARAR REVİZYONU (YÜKSEK / ORTA düzeltilir, DÜŞÜK sonraya + SAKINCA SÜZGECİ), DURMA KURALI, RAPOR DÜZENİ (yeni sürümde
  "başla"da iş listesi + rapor işi; ara rapor 3 saatte bir, ortam alarmıyla). Uploads'ta imza anahtarı + EDM belgeleri (kapsayıcı yenilenince yeniden istenir).
- BEKLEYEN / KISA NOTLAR (tam metinler "Arşiv 02.11.2026 (3)" ve "22.12.2026 (1)"): Operatör Merkezi'ne Cloudflare mobil limitleri kartı; ölçek / yük testi YAPILDI (28.12.2026), 2.0.24'ün DENENMEYEN / BİLİNEN SINIRLAR listesi ve 2.1.0 kapsam ölçümü; Edge'in kaydetme önerisi kullanıcının makinesinde doğrulanacak; canlıda EDM birim kodu kabulü yinelenir; döviz (§3.12)
  ertelendi, kapalı; CI #742 Windows Node 24 guncelleme-gercek S2 (ders 18: Windows'ta iki yeşil görülmeden kapanmaz). MÜŞTERİ İSTEĞİ (emlakçı): kayıt kartından "WhatsApp'tan Paylaş" —
  BEKLER. DEVİR MODÜLÜ planı docs/devir/DEVIR-PLANI.md (yöntem Wolvox: kesim tarihinde ikiye ayır), arka plan DEVIR-MODULU.md. ERP YOL HARİTASI docs/erp/ERP-YOL-HARITASI.md: yalnız plan,
  her adım ayrı sürüm, kullanıcı "başla" deyince; hedef müşteri herkes. FİYAT: KARAR "SINIRSIZ 40 bin TL" (devir, döviz, mobil, WhatsApp yapıldıkça dahil); BEKLENEN KARAR:
  güncelleme / destek süresi, WhatsApp / uzaktan bağlanma giderleri kimde; tek paket / 2 yıl güncelleme yalnız fikir (uygulanmaz). YÖN KARARI (23.10.2026): para kaydı / borç / açılış bakiyesi tablo sezgisinden doğmaz; Excel / Sheets yalnız
  açık eşlemeli + onaylı tek seferlik içe aktarma, tablo ajanda / rehber; tam koparma ayrı sürüm (2.6.0 önerisi) — plan docs/erp/TABLO-PARA-KOPARMA-PLANI.md. YAPILMAZ: kontörlü "Tüm
  Bilgileri Getir" (Mükellef Sorgula yalnız CheckUser); müşteri talebi gelirse yeniden. MEVZUAT KARARI: e-Fatura / e-Arşiv kutu metinleri DEĞİŞMEZ; geri bildirim gelirse netleştirilir.
