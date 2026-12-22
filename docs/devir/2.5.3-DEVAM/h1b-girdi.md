# H1b — banka önbelleği (H1-DK-1) + Gerçekleştir'de planın hesabı (S-H1DK2-1 = A) + 210-temel süzgeci (H1-DK-3) — GİRDİ (AYNEN; üretici docs/devir/2.5.3-DEVAM/h1b-uret.py)

## 1. Planın ortak kuralları (C.0) — docs/devir/2.5.3-PLAN-TASLAK.md satır 182–190

### C.0 Her pakette ortak kurallar (görev metnine AYNEN)
- AJAN KOŞAR, yalnız: değişen alanın testleri; eski kodda kırmızı (ders 7; eski kod AYRI kopyada — ders 23 / 51); para çekirdeğinde 3–5 mutant.
- AJANA VERİLMEZ (ana oturum / CI): tam `npm test`, uçtan uca yığını, komşu taraması, ikinci saat diliminde geniş koşu, tohum / mutabakat,
  kâhin karşılaştırması, gerçek veri, hız ölçümü.
- ANA YANIT ≤ 90 dk: düzeltme + çekirdek testler + eski kod kırmızısı commit'lenip yedek dalına (`claude/ajan-253-<ad>`) gönderilir; ana oturum o
  commit'ten yeniden koşuya paralel başlar; kalan maddeler süre hedefiyle; gerekince "bitir ve raporla" (ders 46).
- Model / efor: kuruluş modeli sınıfı, efor high (BM-SORU-45); worktree yalıtımı; her tur yeni ajan (ders 46).
- Ders 5 / 40: kâhin ve program aynı elden kural almaz — beklenen sayı kullanıcı kararından, 2.5.1'in (v2.5.1 = 2525b2f98) ya da 2.5.2'nin gerçek
  kodundan ya da kodu görmeyen kâhinden.

## 2. Dar kontrol H1'in bulguları — `git show def644fac:docs/devir/2.5.3-DEVAM/dk-h1-rapor.md` (AYNEN; H1-DK-4 d3e'de kapandı)

### H1-DK-1 — ORTA — Banka Ayarları → Hesap Eşlemeleri'nde Diğer Gider / Diğer Gelir varsayılanı AYNI SEKMEDE değiştirilince + Diğer İşlem eski varsayılanı kurar; kayıt deftere o hesapla gider
- Madde: KAPSAM (1) — D BM-253-H1-0 (c) "Banka Ayarları'nda değiştirilmişse ayardaki"; NE ARA (a), (g).
- Dosya:satır: `client/assets/hof-bank.js` 1492–1498 (`voucherMeta` modül önbelleği `metaCache`), 747–758 (`saveSettings` önbelleği boşaltmaz), ~778 (`resetSettings` aynı), 2164 (H1: tür değişiminde değer `meta.defaults`'tan), 2368 / 3382 (önbellek yalnız banka yazımında ve BAŞKA kullanıcının canlı değişikliğinde boşalır — sunucu yayını `except: user.id`).
- Betik: `docs/kanit/2026-12-12/dk-h1/dar-h1.mjs` BOLUM=A (ekrandan: form bir kez açılır → Ayarlar → Gelişmiş Ayarları Göster → Diğer Gider 770, Diğer Gelir 642 → Ayarları Kaydet → + Diğer İşlem).
- Çıktı (yeni kod, `yeni-A-X.txt`): sunucuda ayar 770 / 642; formda Gelir kutusu **649** (beklenen 642), Gider kutusu **659** (beklenen 770); defter **BNK-2026-000006 B 659 4.321,00** (gövde gl=659). Bir banka yazımından sonra açılan formda 770. Aynı kullanıcının ikinci sekmesinden ayar değişince de aynı (`yeni-diger2.txt` [W]/[M]: ayar 653 iken kutu 659).
- Ekran: `docs/kanit/2026-12-12/dk-h1/ekran-yeni/ayardan-sonra-diger-gider.png`, `ayar-kaydedildi.png`.
- Eski kodda (t253-d3c, `eski-hepsi.txt` [A]): Gelir 649, Gider **653**, defter 653 — önbellek sorunu ÖNCEDEN VAR (hof-bank.js t253-taban..t253-d3c arasında değişmedi → v2.5.2'de de var); H1 yeni bir yol açmadı ama "ayardaki" kuralı bu yolda karşılanmıyor. Etki: kutu artık görünür (kullanıcı 659'u görür, değiştirebilir); kayıt kendiliğinden düzelmez. Dar: ayar değişikliği ile o sekmedeki ilk banka yazımı / sayfa yenilemesi arası.
- En küçük düzeltme: `saveSettings` ve `resetSettings` başarıyla dönünce `metaCache = null` (gerekirse `choicesCache = null`); aynı kullanıcının öbür sekmeleri için canlı yayında `settings: true` iken kendi kullanıcıya da önbellek boşaltma (ya da formu açarken `voucherMeta(true)`). Kalıcı test: ayarı EKRANDAN değiştir → yenilemeden + Diğer İşlem → Gelir 642 / Gider 770, defter 770 (yeni senaryonun E adımı `page.reload` yaptığı için bu yolu görmüyor). Komşu (görünüm, DÜŞÜK): Masraf / Faiz formunun Gelişmiş notu da aynı önbellekten ("Hesap: 770 …") — sunucu ayardaki hesabı yazar, not eski kalır.

### H1-DK-2 — ORTA — KULLANICIYA SORULMALI — Eski hatalı ekranla kaydedilmiş AYLIK planlı Diğer Gider, düzeltmeden sonra her Gerçekleştir'de 653'e yazar; Gerçekleştir formu hesabı göstermez
- Madde: KAPSAM (5) / (1) komşusu (Planlı İşlem → Gerçekleştir); S-MMI-H1'in kapsamadığı yol (S-MMI-H1 "ESKİ kayıtlar"ı soruyor; bu ise düzeltmeden SONRA tarihli YENİ defter kaydı üretiyor).
- Betik: `docs/kanit/2026-12-12/dk-h1/eski-veri.mjs` — FAZ=1 v2.5.2'nin GERÇEK koduyla (t253-taban, `git worktree`) ekrandan Planlı İşlem: Diğer Gelir → Diğer Gider, Tekrar Aylık, 2.500 → plan yükü **gl=653** (`eski-veri-faz1.txt`); FAZ=2 aynı veri klasörünün KOPYASI yeni kodla: Hareketler → Planlı İşlemler → Gerçekleştir.
- Çıktı (`eski-veri-faz2.txt`): Gerçekleştir formu metni "Ziraat Bankası · Ana TL Hesabı · ₺2.500,00 · planlı tarih 19.03.2026 … İşlem Tarihi * Tutar * Açıklama" — hesap YOK; defter **BNK-2026-000006 2026-03-19 B 653 2.500,00**; plan sonraki **2026-04-19, yük gl=653** (her ay yeniden 653). Ekran: `ekran-yeni/eski-plan-gerceklestir.png`.
- Kök neden: plan yükü kayıt anındaki hesabı saklar (sunucu, doğru); plan düzenleme yolu yok; Gerçekleştir formu (`hof-bank.js` `planRunForm` ~2413) hesabı göstermez — MM-İ Konu 6 (d)(2) "kullanıcı hangi hesaba yazıldığını görmüyor" gerekçesi bu yolda sürüyor. Hatalı plan ancak klavyeyle (Masraf'tan ok tuşlarıyla Diğer Gelir'den geçerek) ya da önce Diğer Gelir seçilerek oluşur (eski kodda fare ile Masraf → Diğer Gider doğrudan 659 — `eski-hepsi.txt` [T]).
- Eski kodda: aynı (653). GERİLEME DEĞİL.
- KULLANICIYA SORULMALI (ders 43 — geçmiş veriden doğan yeni defter kaydı; ÖZ ELEŞTİRİ (4) — yeni görünüm):
  - A (öneri): plan yükleri değişmez; Gerçekleştir formunun girişine planın hesabı yazılır ("Hesap: 653 · Komisyon Giderleri") + S-MMI-H1'in sürüm notu cümlesine "planlı işlemler" eklenir (kullanıcı yanlışsa planı Sil + yeniden planlar). Bedel: tek istemci satırı + bir test adımı.
  - B: Diğer Gider planlarının 653 yükü 659'a taşınır (göç; bilinçli 653 planları da taşınır).
  - C: Uç durum böyle kalsın (BİLİNEN SINIR) — yalnız sürüm notu cümlesi.

### H1-DK-3 — DÜŞÜK — `senaryo-banka-210-temel` adım 4 gevşetmesi İşlem Türü seçeneklerini de denetim dışı bırakıyor (H1-b)
- Dosya:satır: `test/e2e/senaryo-banka-210-temel.mjs` 501–513: seçilmemiş seçenekler YALNIZ hesap kutusundan değil BÜTÜN `select`'lerden siliniyor.
- Betik: `dar-h1.mjs` BOLUM=F. Çıktı (`yeni-diger2.txt` [F]): eski süzgeç (innerText) metninde "Diğer Gider, Kart Borcu Ödemesi, Kredi Kullanımı, Kredi Geri Ödemesi" (İşlem Türü seçenekleri) ve ikinci banka hesabı vardı; yeni süzgeçte YOK. Yani ileride Standart'ta Diğer İşlem türlerine ertelenen bir ad (Avans, Kambiyo, Elle Banka Fişi, Ekstre) girerse bu adım görmez (Planlı İşlem adımı yalnız /Döviz|Değerleme|POS|Tahsile/ arar). Seçili değer hâlâ sayılıyor; Standart'ta 646 / 656 kendiliğinden seçili gelmiyor (varsayılan 649 / 659; 646 yalnız kullanıcı ayarda seçerse).
- En küçük düzeltme: seçenek silmeyi `select[name="gl"]` ile sınırla. Programı etkilemez → prensip §4: aynı turda düzeltilebilir ya da SONRAKİ SÜRÜME.

## 3. Ana oturumun kayıtları — docs/devir/2.5.3-IS-LISTESI.md (AYNEN)

### Dar kontrolün okunması, yeniden üretim ve baş mimar kararları (senin kapsamın: (7))
- BM-253-DKH1-R (08:15 UTC; ANA OTURUM OKUMASI + YENİDEN ÜRETİM + BAŞ MİMAR KARARLARI — kullanıcıya turun son iletisinde gösterilir, değiştirebilir): dk-h1 bitti 08:09 UTC (yedek dalı ucu def644fac; rapor docs/devir/2.5.3-DEVAM/dk-h1-rapor.md; kaynak tarayıcılar 26 / 26; yeni senaryo eski kodda 20 adımda beklenen nedenle kırmızı). YÜKSEK YOK — H1 uyuyor: 24 tür geçişi doğru, İşlemi Düzelt 8 hesapta kaydın kendi hesabı, kira 9.000 → B 659 (eski kodda 653). (1) H1-DK-1 ORTA — YENİDEN ÜRETİLDİ (ajanın iki betiği sha256 kayıtlı; d3e 73765e6e8 ve v2.5.2 kopyası p0-eski 2b3282a3a; 08:11–08:13 UTC; kanıt ana yedek dalı 46d4ee93a yedek-ana/d3/dkh1-yu/): Banka Ayarları'nda Diğer Gider 770 / Diğer Gelir 642 kaydedilip aynı sekmede + Diğer İşlem açılınca kutular 659 / 649, defter BNK-2026-000005 B 659; bir kayıttan sonra yeniden açılan formda 770. v2.5.2'de aynı yol 653 / 649 (ayar hiç okunmuyordu) → GERİLEME DEĞİL; H1'in getirdiği ayar okumasında bayat önbellek (istemcide banka meta önbelleği ayar kaydı ve sıfırlamada boşaltılmıyor). Düzeltme H1b'de. (2) H1-DK-2 ORTA — YENİDEN ÜRETİLDİ: v2.5.2 ekranından kaydedilmiş aylık Diğer Gider planı (yük gl=653) yeni kodla Gerçekleştir → BNK-2026-000006 2026-03-19 B 653 2.500,00; sonraki plan 19.04.2026 yine gl=653; Gerçekleştir formu metninde hesap yok. Aynı veride 2.5.2'nin 5 kaydı yeni kodla açılınca satırlar ve mizan AYNI; Düzelt eski 653 kirada 653 (kaydın kendi hesabı — H1 kuralı). Defter kuralı (ders 43) → C S-H1DK2-1 (öneri A), yanıt BEKLENİR. (3) H1-DK-3 DÜŞÜK (test düzeni: senaryo-banka-210-temel adım 4'teki gevşetme bütün açılır listelerde seçili olmayan seçenekleri siliyor; hesap kutusuyla sınırlanmalı) — BAŞ MİMAR KARARI: H1b'ye girer (H1b aynı senaryoları zaten koşar, yeni ajan / koşu açmaz — ÖZ ELEŞTİRİ (2)). (4) H1-DK-4 DÜŞÜK (yeni senaryo CI'de yok) — d3e'de kapandı (ci.yml + package.json; 73765e6e8). (5) Baş mimar yorumları: H1-a uygun (liste dışı hesap DOĞRULANMADI — sunucu reddeder, yolu yok; B 'H1 SONRAKİ SÜRÜME' (b) zaten var); H1-b kısmen (H1-DK-3); H1-c / H1-d / H1-e uygun. (6) Raporun SONRAKİ SÜRÜME maddesi B'ye (uygulama geneli). (7) H1b (küçük düzeltme turu; yeni ajan, efor high, kuruluş modelinin sınıfı, worktree): H1-DK-1 (önbellek ayar kaydı ve sıfırlamada boşalır + e2e: ayarı değiştir → aynı sekmede İLK açılış; Gelir kutusu da) + H1-DK-3 + S-H1DK2-1 yanıtının program kısmı — TEK tur, yanıt gelince başlar (ÖZ ELEŞTİRİ (1): bulgu başına tur açılmaz).

### Soru ve kullanıcının yanıtı (S-H1DK2-1 = A — senin dayanağın)
- S-H1DK2-1 (SORULACAK 08:15 UTC → SORULDU 09:15 UTC turun son iletisinde; ders 43 — defter kuralı (hangi hesaba yazılır): YANITA KADAR kodda kesinleşmez, 5 dk yetkisi YOK; dar kontrol H1-DK-2, ana oturum yeniden üretti — D BM-253-DKH1-R (2)): 2.5.2 ile kaydedilmiş aylık planlı 'Diğer Gider' işlemi hesabını planın içinde 653 olarak taşıyor; yeni kodla Gerçekleştir → defter B 653 (örnek 2.500,00 TL, 19.03.2026); sonraki dönemin planı (19.04.2026) yine 653; Gerçekleştir formu hesabı göstermiyor, planlı işlem düzenlenemiyor (silinip yeniden kurulabilir). A (ÖNERİ): planlar değişmez; Gerçekleştir formunda planın hesabı yazıyla görünür; S-MMI-H1 = A sürüm notu cümlesine 'planlı işlemler' eklenir (aynı ilke: bilinçli 653 seçimi ayırt edilemez). B: 2.5.2'den kalan bütün 'Diğer Gider' planları 653 → 659 taşınır (bilinçli 653 seçimleri de taşınır; gerçekleşmiş kayıtlar değişmez). C: Uç durum böyle kalsın (BİLİNEN SINIR olarak yazılır) — form hesabı göstermez, plan 653'te sürer. Yaygın programlarda nasıl: belgesi okunmadı (dayanak yazılmaz). → YANITLANDI 09:18 UTC, kullanıcı AYNEN: "önerini uygula" → A (D BM-253-SORU-2).

- BM-253-SORU-2 (KULLANICI KARARI 12.12.2026 09:18 UTC; AYNEN: "önerini uygula" — 09:15 UTC turun son iletisinde sorulan S-H1DK2-1'in yanıtı; ders 43 sorusu, yanıt beklendi): S-H1DK2-1 = A — 2.5.2'den kalan aylık planlı 'Diğer Gider' işlemleri DEĞİŞMEZ (plan kendi hesabını taşır; bilinçli 653 seçimi ayırt edilemez); Gerçekleştir formunda planın hesabı YAZIYLA görünür; S-MMI-H1 = A sürüm notu cümlesine 'planlı işlemler' eklenir. SONUÇ (BAŞ MİMAR — sıra / kapsam, yeni kural değil): program kısmı H1b turunda (BM-253-DKH1-R (7): H1-DK-1 önbellek + H1-DK-3 test düzeni + bu yanıtın form metni — TEK tur); sürüm notu cümlesi yayın metninde (A 'Yayın notu'). H1b ilk boşalan ajan yerinde başlar (çalışan 4 / 4: P1, KB-2b, P2, KB-1b). Aynı iletide gösterilen baş mimar kararlarına (BM-253-P2-OKU, BM-253-KB1B-0, BM-253-KB2B-0, BM-253-DKH1-R) itiraz yok.

### Eski kayıtlar kararı (S-MMI-H1 = A — eski kayıtlar ve plan yükleri DEĞİŞMEZ)
- S-MMI-H1 (SORULACAK 06:22 UTC → SORULDU 07:54 UTC turun son iletisinde (EK BİLGİ ile); ders 43 — geçmiş defter kaydı): H-1 düzeltmesi (2.5.3 H1 paketi — D BM-253-H1-0; önce GK2 — D BM-253-MMI-R (4b)) yeni kayıtlar içindir. Ekrandan 653'e yazılmış ESKİ 'Diğer Gider' kayıtları: A (öneri) değişmez — kullanıcının bilinçli 653 seçiminden ayırt edilemez; sürüm notunda tek cümle ('Banka → Diğer Gider ile girilmiş eski giderler Komisyon Giderleri (653) hesabında görünebilir; mali müşavirinizle kontrol edin'); B hepsi 659'a taşınır (bilinçli 653 seçimleri de taşınır; kilitli dönem değişmez). EK BİLGİ (07:24 UTC; H1 raporu, eski kod kırmızısı (g) — ana oturum yeniden koşusunda okunacak): eski kodda İşlemi Düzelt, Diğer Gelir / Diğer Gider kaydını KENDİ hesabıyla değil türün varsayılanıyla açıyordu (653 kaydı 659'a, 646 kaydı 649'a dönüyordu) → Düzelt ile kaydedilmiş eski kayıtların hesabı da kullanıcı fark etmeden değişmiş olabilir. ÖNERİ: A'nın sürüm notu cümlesine 'İşlemi Düzelt ile düzeltilmiş eski kayıtların hesabını da kontrol edin' eklenir. → YANITLANDI 07:57 UTC (kullanıcı AYNEN: "hepsinde önerin" — her soruda ÖNERİ; D BM-253-SORU-1).

### H1 paketinin kararı (H1'in kapsamı)
- BM-253-H1-0 (06:51 UTC; BAŞ MİMAR KARARI — sıra / kapsam; YENİ PARA KURALI DEĞİL; kullanıcıya turun son iletisinde gösterilir, değiştirebilir): H-1 (D BM-253-H1-YU) ve F-7 = A ipucu GK2'den çıkarılıp AYRI KÜÇÜK PAKET 'H1' olur, boşalan ilk yerde başlar. GEREKÇE: (a) H-1 deftere YANLIŞ HESAP yazıyor (MM sınıfı ORTA; Gelir Tablosu satırı); GK1–GK5 planın kesme çizgisinde İLK sırada (plan G.1) — GK2'de kalırsa sessizce kesilme riski; (b) form dosyası 2.5.3'te başka hiçbir paketin alanında değil (plan çakışma tablosu) → paralel, çakışmasız; (c) kural zaten kararlı: F-7 = A (BM-SORU-46) ve kural kitabı K-12 — Diğer Gider varsayılanı 659, Diğer Gelir 649, Banka Ayarları'nda değiştirilmişse ayardaki; ipucu metni plan F-7 A'daki AYNEN ('Kira, elektrik gibi genel giderlerde 770 seçin'). H1 çekirdek listeye (KALIR) girer: kesme gerekirse kullanıcıya sorulmadan çıkmaz. GK2'nin öteki maddeleri GK2'de kalır. KAPSAM: (1) tür değişince hesap kutusu yeni türün varsayılanına döner (her yön, grubun her türü; Planlı İşlem dahil); (2) Düzelt eski kaydın kendi hesabıyla açılır; (3) Diğer Gelir / Diğer Gider'de hesap kutusu ve ipucu 'Gelişmiş Seçenekler'in DIŞINDA, görünür; (4) Kasa'daki benzer form: aynı hata varsa aynı düzeltme, yoksa testle 'yok'; (5) sunucu ve eski kayıtlar DEĞİŞMEZ (eski 653 kayıtları S-MMI-H1; göç YOK). Sorulmadan kodlanmayan: S-MMI-H1'in B seçeneği.

## 4. H1'in kuralları — bu turda BOZULMAZ

### H1'in maddeleri (h1-istem.txt — AYNEN; KORUNUR)
1. TÜR DEĞİŞİNCE HESAP: kullanıcı İşlem Türü'nü değiştirdiğinde hesap kutusu YENİ türün ayardaki varsayılanına kurulur — her yönde (Gelir → Gider, Gider → Gelir,
   Gider → Kart Borcu Ödemesi → Gider, Gelir → Kredi türü → Gider …) ve formun bütün açılış yollarında: '+ Diğer İşlem', '+ Planlı İşlem' (bütün türler tek formda),
   Planlı İşlem'in 'Gerçekleştir'i ve formu türü verili açan öteki yollar (`git grep` ile çıkar). Kullanıcı aynı tür içinde hesabı elle değiştirdiyse ve türe
   dokunmadıysa seçimi KORUNUR (Kaydet'e kadar).
2. DÜZELT VE KAYITLI DEĞER: 'İşlemi Düzelt' (türü değişmez) eski kaydın KENDİ hesabıyla açılır — eski bir 653 kaydı Düzelt'te 653 gelir, sessizce 659'a
   dönmez (eski kayıtlar S-MMI-H1'in konusu; sen DEĞİŞTİRMEZSİN). Planlı İşlem'in kayıtlı hesabı Gerçekleştir'de aynen gelir.
3. GÖRÜNÜRLÜK (girdi §4 Konu 6 (d) — F-7 = A'nın yeterlilik koşulu): 'Diğer Gelir' / 'Diğer Gider'de hesap kutusu ve F-7 ipucu 'Gelişmiş Seçenekler'in DIŞINDA,
   formun ana alanları arasında görünür. İpucu metni F-7 A'daki AYNEN: "Kira, elektrik gibi genel giderlerde 770 seçin" — yalnız Diğer Gider'de görünür (Diğer
   Gelir'de gösterilmez). Kutunun adı 'Gider Hesabı' / 'Gelir Hesabı' (bugünkü adlar; yazım düzeni). Öteki türlerde bu kutu ve ipucu görünmez. Gelişmiş
   Seçenekler'de başka alan kalmıyorsa bölmenin kendisi boş görünmemeli (boşsa gizle; dolu kalıyorsa olduğu gibi kalsın) — ekran görüntüsüyle göster.
4. KOMŞU — KASA (girdi §4: MM denemedi): Kasa'nın diğer gelir / gider girişinde benzer bir hesap kutusu var mı, koddan ve ekrandan oku. Aynı hata varsa AYNI
   düzeltme (aynı kural: tür değişince türün ayardaki varsayılanı); kutu yoksa ya da hata yoksa raporda gerekçesiyle 'yok' yaz (testle gösterebiliyorsan göster).

## 5. Çakışma tablosu — docs/devir/2.5.3-PLAN-TASLAK.md satır 347–360 (bilgi için; başka paketin dosyasına dokunma)

### Çakışma tablosu (aynı dosya → aynı anda koşmaz)
| Dosya / alan | Paketler |
|---|---|
| `server/routes/invoices.mjs` (kart kurma, Kapatanlar) | P0, P1, G1, GÖ-1 |
| `server/lib/migrations.mjs` (göç numarası ana oturumdan) | P1, P6b, GÖ-1 |
| `server/routes/ledger.mjs` | P0, P3b, GÖ-1 |
| `server/lib/devir/preflight.mjs`, `iletiler.mjs` | P2, P3b (kilit iletisi devir sözlüğündeyse — DOĞRULANMADI), GÖ-1 (S-PG-9) |
| `server/lib/devir/renew.mjs`, `apply.mjs`, `report.mjs` | P2 (renew), P4a (üçü), P3a (report), P5b (apply) |
| `server/routes/tax.mjs`, `client/assets/hof-tax.js` | P2, P9 |
| `server/routes/report-center.mjs` | P4b, P6a, P10, GÖ-1 |
| `server/routes/doubtful.mjs` | P7, P11 |
| `server/routes/accounts.mjs`, `client/assets/hof-accounts.js` | P4b (silme denetimi), G1, P11, GK1, GÖ-1, GÖ-2 |
| `tools/kanit.mjs`, `ci.yml`, kaynak tarayıcı testler | P00 (yalnız) |
| kâhin dizinleri (`test/bagimsiz/**`) | KB-1, KB-2, KB-GÖ (ayrı alt dizinler; ana oturum sırayla birleştirir) |

