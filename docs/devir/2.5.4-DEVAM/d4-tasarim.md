# D4 + D5 — Taksit kartı tahsilat formu; kapsayan kartta iadenin son taksite kayması (2.5.4 hazırlık okuması)

Okunan kod: `/root/destek-ortam/ana-yk/son3` (2.5.3 son adayı); eski sürüm `git show v2.5.2:`. HİÇBİR ŞEY KOŞULMADI: aşağıdaki davranışlar kod okumasıdır.
Ekrandan / API'den yeniden üretilmeyenler DOĞRULANMADI işaretlidir. Satır numaraları son adayındır.
Kısaltmalar: TYK = server/lib/obligation-queue.mjs · KART = server/routes/plans.mjs · FAT = server/routes/invoices.mjs · FORM = client/assets/hof-plans.js.
SINIF = Mevcut Borç kartı + içine aldığı kilitli faturaya kilit varken yazılmış iade (iade belgesinde `keptCovers`, FAT 3155–3190).

## 1. KÖK NEDEN

### D4-a — "Carinin avansı …" notu iadeyi de avans sayıyor
- Notun tutarı tek çıkarma: `covered = form sınırı − totals.queueRemaining` (FORM 809). Metin farkın tamamına "Carinin avansı bu kartın X TL'sini kapatıyor." der (FORM 821).
- Fark üç ayrı paydan oluşur:
  1. gerçek avans: kart seçilmeden alınan para (satırda `paid − ownPaid`);
  2. faturasız stok iadesi / Değersiz (satırda ve toplamda `returned`);
  3. alış faturası ya da elle Alacak ile netleşme: ne `paid`e ne `returned`a girer (TYK 1925–1976).
- Ayıran alan ZATEN VAR: satırlarda `paid`, `ownPaid`, `returned` (KART 314). Aynı formun 'sıradaki taksit' cümlesi bu ayrımı yapıyor (FORM 815–820); yalnız not yapmıyor.
- Tuzak 1: `totals.accountPaid` avans DEĞİL; bağsız her kapatıcıyı (iade ve netleşme dahil) toplar (KART 349).
- Tuzak 2: `covered − totals.returned` da YANLIŞ: kendi kartında kilitli iadede sınır tutulan payı zaten düşer (KART withHeld 554–567), iade iki kez çıkar.
- Sınıfta sınır = görünen Kalan → `covered` 0 → carinin gerçek avansı olsa da not hiç çıkmaz (BM-253-G1C-0 kaydı; kodla uyumlu).

### D4-b — 'Hangi Taksite' listesi ile 'sıradaki taksit' cümlesi
- Seçilen taksit aynı kaynaktan: ikisi de kartın KENDİ hesabı (`ownNext`, `ownRemaining`; FORM 799, 807). Ayrışan GÖSTERİM: cümle parantezinde kuyruk kalanı okunur
  ("iade / değersiz ile kapalı görünüyor", FORM 820), liste etiketi yalnız kendi kalanını yazar ("1. taksit · … · kalan ₺300,00", FORM `itemId` alanı). Aynı taksit cümlede kapalı, listede 300 açık.
- İKİNCİ, GERÇEK AYRIŞMA (kayıttaki "kaydın Taksit Planı'nda iade payı uygulanmıyor olabilir" kuşkusu KODDAN DOĞRU): kart penceresi `withRoom(withHeld(withQueue))` okur (KART 578–583);
  kayıt sayfasının `forCase`'i `withHeld` ÇAĞIRMAZ (KART 2104–2118). Kendi kart + kilitli iadede kart penceresi 2. taksiti, kayıt sayfası iadesiz hesapla 1. taksiti önerebilir;
  form nesneyi olduğu gibi kullanır (client/assets/hof-workspace.js 106, 184). Sınır iki yolda da doğru (`collectLeft`), yanlış olan sıradaki taksit / önerilen tutar. Ekrandan: DOĞRULANMADI.

### D4-c — `totals.collectLeft`
- Yazan iki yer: KART 589–593 (`withRoom`) ve server/routes/accounts.mjs 315–323 (cari kartı özeti). Okuyan iki yer: FORM 800 ve client/assets/hof-accounts.js 1637. Alan `totals` içinde ama
  gösterge değil, izin sınırı; yalnız bazı kartlarda var → toplamların eşitliğini denetleyen testlerde istisna gerektiriyor (test/tyk-tur2b1-250 69–73).
- Mobil (client/mobil/yazma.js 64), bulut/ ve kâhin (test/bagimsiz) OKUMUYOR.
- FORM 800'deki `??` zinciri SESSİZ: alan taşınıp bir okuyucu unutulursa hata çıkmaz, form 900 önerir, sunucu 409 verir. Taşımanın asıl riski budur.

### D5 — S-1: iade ilk taksite mi, son taksite mi
Ortak düzen: fatura F 900 (01.12), Mevcut Borç kartı 3 × 300 (15.01 / 15.02 / 15.03), kilit 31.12, 10.01'de kilitli F'ye iade 300.
- **(1) Sabit saat eşitliği.** Bozan karşılaştırma olay sınıfı ya da sıra değil, KAYIT ANI: TYK 556 `lines.filter(line => born(line) <= at)`; iadenin anı `issued_at`
  (server/lib/obligation-input.mjs 100, 343), kartınki `createdAt` (server/lib/accounts.mjs 162). Sabit saatte iki damga aynı → iade "kart açılırken biliniyordu" sayılır →
  kartın tuttuğu kısım ölçülmez (TYK 557 `continue`, 1027–1046 boş) → iade F'yi 600'e indirir → kart 600 taşır, artan 300 SON taksitten kırpılır (TYK 1454–1536) → 20.01 Gecikmiş 300.
  Akan saatte kart F'nin 900'ünü tutar, iade bağsız dağılır, ilk taksiti kapatır → Gecikmiş 0.
- **(2) Akan saat + kart tahsilatı** (kayıttaki "tahsilat 100 → iade 3. taksitte" örneği): neden (1) DEĞİL, ayrı kusur. İlk geçiş kilit sınırı OLMADAN koşar → iade F'yi kapatır →
  kartın karşılıksız 300'ü `trim` ölçülür. `prepaidOf` bunu YALNIZ kart tahsilatı olan kartta saklar (TYK 591, `card.payments.length`). Kilit sınırlı geçiş o ölçümle başlar (`let capped = prepaid`)
  ve ölçüm kendini besler: `trim = overhang + preDebt + leftover`, preDebt = bir önceki kırpma. Sınırlı geçişte iade F'yi artık kapatmaz ama 300 hiç silinmez, `samePrepaid` "kararlı" der. Son taksit kırpık kalır.
  Aynı dosya, 1 TL'lik kart tahsilatının varlığına göre iadeyi ilk ↔ son taksite taşır. Kayıttaki gözlemle birebir uyumlu; ara değerler izlenmedi: DOĞRULANMADI.
- **(3) v2.5.2 verisinde 15.02'nin silinmesi: AYRI neden.** v2.5.2 `retarget` sınıf iadesinde `trimCovers`'ı yine çağırır (v2.5.2 FAT 2792–2793). Kesilecek taksit kuyruğun kalanından
  seçilir (`open: queue.get(...)`, v2.5.2 KART 856 ve sonrası; `cutTargets` 760). O anda iade yazılmıştır ve kuyrukta 15.01'i KAPATMIŞTIR → ilk "açık" 15.02 → 15.02 silinir. Kesimden sonra iade F'ye
  bağlanabildiği için 15.01 yeniden açılır: 20.01'de Gecikmiş 300 beklenir (2B-S3 = A'ya göre 0). Sonuç koşulmadı: DOĞRULANMADI.
  2.5.3'te bu yol kapalı: sınıftaki kart `keep` ile kırpılmaz (FAT 3171–3172; KART `trimCovers` keep). Yeni veri oluşmaz; eski dosyadaki kart 15.01 + 15.03 olarak kalır.

**Gerçek kullanımda oluşur mu?**

| Durum | Oluşur mu | Dayanak |
|---|---|---|
| (1) elle kullanım | Pratikte hayır: kart ve iade ayrı istek, aynı milisaniye gerekir | KART 47, FAT 238 (`clock().toISOString()`) |
| (1) bilgisayar saati geriye alınmış | Olabilir (`<=`): iade karttan "önce" doğmuş görünür | TYK 556; DOĞRULANMADI |
| (1) yedek geri yükleme | Beklenmez (damga veri dosyasında saklanır) | DOĞRULANMADI |
| (1) toplu işlem | Sınıf iadesini kartla aynı istekte yazan yol aramada görülmedi | DOĞRULANMADI |
| (1)/(2) devirli dosya | Kart kapsayan sayılmaz (TYK 338 `covers: false`) → iade bağsız, ilk taksit | devirsiz (2) ile AYRIŞIR; DOĞRULANMADI |
| (2) | EVET: kapsayan kartta tahsilat + kilit + iade olağan akış | TYK 591 |

**HÜKÜM:** (1) "yalnız sabit saatli test" (ürün hatası değil; test düzeni akan saate geçmeli). (2) "HATA": karar metni sırayı açıkça veriyor.
Dayanak: KS41-2 = B'nin kullanıcıya gösterilen örneği (docs/devir/2.5.3-DEVAM/kb1b-kararlar.md 1.2): 3 × 300, iade 300, "15.03 gecikmiş 300 (2. taksit)" → iade 1. taksiti kapatmış; son taksiti kapatsaydı 600 olurdu.
S-KLDK-2 = A da "iadenin tutarı bağsız gibi en eski borca" der. Kart tahsilatının sırayı değiştireceğine dair karar yok. (3) "eski sürümün yazdığı veri"; 2.5.3'te yeniden oluşmaz.

## 2. EN KÜÇÜK DÜZELTME

**D4-a (FORM 809–821).** Not, satırların avans payını toplar: `Σ max(0, paid − ownPaid)` (cümledeki `nextAdv` ölçüsü), `covered` ile sınırlı. `covered`'ın öbür işi
(cümle başındaki "Kartın kendi tahsilatlarına göre kalanı") AYNEN kalır.
- Seçenek 1 (ÖNERİ): not her payı adıyla yazar — "Carinin avansı bu kartın 100,00 TL'sini, iade / değersiz 300,00 TL'sini kapatıyor."; kalan pay (netleşme) varsa "carinin alacağıyla kapanan …". Avans yoksa 'avans' sözü geçmez.
  Yalnız avans varsa metin bugünküyle AYNEN (iki e2e beklentisi korunur).
- Seçenek 2: yalnız avans payı yazılır, gerisi susar. Daha küçük; ama ön ek 'kendi hesabı' derken farkın kalanı açıklanmaz.
- Sınıfta avans varken not (BM-253-G1C-0): aynı ölçü `covered`'dan bağımsız kullanılırsa not çıkar. ÖNERİ: 2.5.4'te alınmasın; sınır avansı zaten düşmüştür, not ikinci kez düşülecekmiş izlenimi verebilir.

**D4-b.** (i) 815–820'deki durum metni tek yardımcıya alınır; cümle ve liste etiketi onu okur: "1. taksit · 15.01.2027 · kalan ₺300,00 (iade / değersiz ile kapalı görünüyor)". Listenin sırası, değeri, süzgeci ve
kalan sayısı DEĞİŞMEZ (S118 = B). (ii) `forCase` kart penceresiyle aynı sırayı kullanır: `withRoom(withHeld(...))` (KART 2104–2118); kopya yazılmaz, `detailView`'ın yardımcısı çağrılır.
`withHeld` tutulan iade yoksa hemen döner (KART 554–556: `ownCardHeld` boşsa aynı görünüm); ucuz olduğu ölçülmedi (ders 47).

**D4-c.** Alan `totals`'tan kartın üst düzeyine: `plan.collectLeft`.
- Seçenek 1 (ÖNERİ): iki yazan ve iki okuyan tek commit'te; eski ad bırakılmaz; bir test `totals.collectLeft`'in hiçbir yanıtta kalmadığını denetler.
- Seçenek 2: bir sürüm iki ad birden. Yayından sonra açık kalmış eski sekmeyi korur ama test istisnasını yaşatır. Eski sekmenin zararı: 900 önerir, sunucu 409 ile reddeder; yanlış kayıt oluşmaz.

**D5-(2) (TYK `runQueue`, kilit dalı).**
- Seçenek A (ÖNERİ): sınırlı geçişlerin ölçümü sınırsız geçişin KIRPMASINI devralmaz: `capped` boş ön ödemeyle başlar, var olan döngü yakınsatır. Kilit bağı olmayan caride (`state.lockLinks` boş) kod yolu hiç değişmez.
- Seçenek B: yalnız sınıftaki kartın kırpması sıfırlanır. Etki dar; ama özel dal eklenir ve aynı kusur öbür kilit bağlarında (sıra 3 bağlı ödeme) kalır.
- DİKKAT: A ölçümü sınıf dışındaki kilitli carilerde de yeniden başlatır. Yorumlardaki iki olay (mutabakat tohum 2 / 3 ve tohum 6; "kalemler toplamı = cari bakiyesi") bu döngüden doğmuştu. Geçiş sayısı artabilir → hız ölçülür (ders 53).
- DİKKAT: 'Fazlasını Avans Yaz' hücreleri (test/p1c-kapsayan-kart-253 K3 M5, K5; taksit3 Ödenen 0) bugün kısmen bu kırpmaya dayanıyor olabilir. Kırpma kalkınca 700'ün 100'ü 3. taksite yazılabilir (KS42-2 = A'ya aykırı).
  Bölünmenin kayıttan okunduğu yol (KS43-2) bunu karşılıyor mu: DOĞRULANMADI; ilk koşulacak testler bunlar.

**D5-(1).** Ürün kodu DEĞİŞMEZ (ÖNERİ). `<=` yerine `<` YAPILMAZ: stok satışıyla aynı anda açılan kart eşitliğe muhtaç. Kabul testleri akan saatle yazılır, tek hücre sabit saat sonucunu belgeler.
Seçenek: iadenin `keptCovers`'ı bu kartı taşıyorsa damgaya bakılmadan "karttan sonra" sayılır; saati geri alınmış makineyi de kapatır, ama para çekirdeğine ikinci kural ekler.

**Güncellenen / devredilmiş dosya, göç.** D4: yanıt alanı ve metin; göç yok. D5-(2): dağıtım her okumada hesaplanır, saklanmaz → güncellemeden sonra bu düzendeki kartların taksit dağılımı ve Gecikmiş sayısı
KENDİLİĞİNDEN düzelir (200 → 0); kart toplamı, bakiye, Kasa değişmez. Göç yok; sürüm notuna bir satır yazılmalı. Devirli dosyada kart kapsayan sayılmadığı için değişiklik beklenmez; arşivdeki yıl salt okunur ama gösterimi yeni kodla hesaplanır.
İadenin kesim kaydı (`keptCoverItems`, FAT 3162–3168) kartın KENDİ hesabından yazılır; D5'ten etkilenmez.
D5-(3): eski dosyada kart 15.01 + 15.03 kalır; kendiliğinden onarım ÖNERİLMEZ (bkz. bölüm 5).

## 3. KOMŞULAR

Yapılan aramalar: `grep -rn` ile `collectLeft`, `ownRemaining`, `ownNext`, `queueRemaining`, `withHeld`, `withRoom`, `roomOf`, `trimCovers(`, `keptCovers`, `prepaidOf`, `coverForcing`, `linkHolds`, `issued_at` (server, client, bulut, test).

- Aynı alanı okuyan ürün yolları: Taksitler sayfası ₺ düğmesi ve satır düğmesi (FORM 1443–1457), zil / Vade Takip (FORM 1486–1493), cari kartı '+ Tahsilat' seçicisi (hof-accounts.js 1637, 1655), kayıt sayfası (hof-workspace.js 77, 106, 119, 184),
  Ödeme Sözü (hof-promises.js 169), PDF (KART 1706, 1714), WhatsApp özeti (accounts.mjs 303–309, 373–376).
- `trimCovers` çağıranları: fatura iptali (KART 2329), faturasız stok iadesi (server/routes/stock.mjs 418), satış iadesi (FAT 3172), fatura düzenleme (FAT 3388). D5'te DEĞİŞMEZ, ama kesilecek taksiti kuyruktan okur → D5-(2) onların seçimini dolaylı değiştirebilir.
- Dağıtımı okuyan her ekran: Gecikmiş, Vade Takip, takvim, projeksiyon, mobil özet, Finans Raporları.

Koşulacak testler:
- D4: test/g1-tahsilat-siniri-253, tyk-tur2b1-250 (`head` istisnası KALKAR), whatsapp-onizleme-olcek-248, tyk-tur2a-250, tyk-tur2b2-250, ud4586e-kilit-kaydi-252, p1f-tutulan-kart-hiz-253, dkfix-s234-kapali-kart-250, tyk-birlesik8-ekranlar-250, yazim-duzeni;
  e2e senaryo-g1-kart-253 (315, 358–392) ve senaryo-tyk-tur2a-250 (314–315, 386–388).
- D5: p1c-kapsayan-kart-253, p1b-iade-taksit-253, p1-iade-kesim-kaydi-253, g1-iade-kapanan-253, p1c-b259-devirli-253, t3hiz-esdegerlik-250, tyk-250, tyk-api-250, tyk-son-250, tyk-kapanis-250, tyk-mutasyon-250, tyk-goc-249-250, c7bfix-kart-kapat-kuyruk-250, bulgu-223.
- Zorunlu (ders 60): `test:mutabakat` (5.000 × 2; tohum 2, 3, 6 ayrıca), `test:guvenilirlik`, `test:kahin-cari`, `test:kahin-defter`, devir testleri; para çekirdeği olduğu için turdan sonra bir tam `npm test` (DÖNGÜ FRENİ).

Kırılması beklenen: g1-tahsilat-siniri-253 (alanı `totals`'tan okuyan hücreler), tyk-tur2b1-250'nin istisnası. Kırılmaması gereken: iki e2e'deki "Carinin avansı bu kartın 300,00 TL'sini kapatıyor." metni.
Sabit saatli testler (1)'in sonucunu taşıyor olabilir: test/e2e/senaryo-g1-kart-253 Sunucu A / C (`fixed: true`).

## 4. KABUL HÜCRELERİ

Ortak: F 900 (01.12.2026), kart 3 × 300 (15.01 / 15.02 / 15.03.2027), kilit 31.12, bugün 20.01.2027, AKAN saat (`now` sabitlenmeden), aksi yazılmadıkça.

| No | Veri | Beklenen (dayanak) | Hangi yanlış kod bunu geçerdi? |
|---|---|---|---|
| 1 | Kendi kart; bağsız tahsilat 100 + faturasız stok iadesi 300; + Tahsilat formu | Not: avans 100,00, iade / değersiz 300,00 (S-G1C-NOT-1 = B, S151 = B) | Hepsine avans diyen 400 yazar → kırmızı. İki tutar farklı olduğundan yer değiştirme de yakalanır |
| 2 | Yalnız stok iadesi 300 | Metinde 'avans' geçmez | Avans 0 iken cümleyi basan → "0,00" ile kırmızı |
| 3 | Yalnız alış faturası 250 netleşmesi | 'avans' ve 'iade' geçmez | Farkın kalanını iadeye yazan; 1 ve 2'yi geçer, burada kırmızı |
| 4 | Kendi kart + kilitli iade 300 + avans 100 | Not avans 100,00; sınır 600 (K8) | `covered − returned` kullanan 0 / eksi bulur → kırmızı |
| 5 | Sınıf, iade 150 | Liste 1. taksit etiketi ile cümle aynı durumu yazar ("₺150,00 kadarı iade / değersiz …"); liste sırası ve kalan 300 aynı (S118 = B) | Etikete kuyruk kalanını (150) yazan durum metnini geçer, kalan sayısında kırmızı |
| 6 | Kayda bağlı kendi kart + kilitli iade 300; aynı kart iki yoldan | Kart penceresi = kayıt sayfası: sıradaki 2. taksit, önerilen 300,00 | Yalnız `collectLeft` eşitliğine bakan test geçer; bu yüzden taksit NUMARASI denetlenir |
| 7 | Sınıf, tek taksit 900, iade 300; form kart penceresi, Taksitler ₺, cari kartı seçicisi, kayıt sayfasından | Hepsinde önerilen 600,00 (KS41-2 = B); 600,01 → 409 | Okuyucusu unutulan yol 900 önerir → yalnız o yol kırmızı; dördü de ekrandan |
| 8 | 7'nin verisi, bütün yanıtlar | `totals.collectLeft` hiçbir yanıtta yok, `collectLeft` 600 | İki adı birden yazan → kırmızı |
| 9 | Sınıf, iade 300, kart tahsilatı YOK | Taksit 1 iadeyle kapalı; Gecikmiş 0; 20.02'de 300 (KS41-2 = B örneğinin düzeni) | Son taksite yazan 300 / 600 → kırmızı; bugün YEŞİL (koruma) |
| 10 | 9 + kart tahsilatı 100 (15.01) | Taksit 1: ödenen 100 + iade 200; taksit 2: iade 100, kalan 200; taksit 3: kalan 300; Kalan 500; Gecikmiş 0; 20.02'de 200 | Bugün iade 3. taksitte → Gecikmiş 200, 20.02'de 500: KIRMIZI. İadeyi 2. taksitten başlatan 20.01'de 200 verir → kırmızı |
| 11 | 10'un tahsilatı 1,00 TL | Gecikmiş 0; Kalan 599 | "Yalnız büyük tahsilatta düzelt" diyen kod → kırmızı (sıçrama eşiği yok) |
| 12 | 10, iadeden ÖNCE tahsilat (05.01) | 10 ile aynı dağılım | Tahsilat gününe bağlı sıra kuran kod → kırmızı |
| 13 | 10'un devirli eşi (yıl kapanışı 31.12) | Bakiye 500, Gecikmiş 0 (devirli = devirsiz) | Yalnız canlı yolu düzelten geçer; bugün iki taraf AYRIŞMALI (önce ölçülür) |
| 14 | 10 + kilit kalkar | Kart 600; kesilen taksitler iadenin KAYDINDAN (KS42-4 = A) | Kesimi yeni dağıtımdan okuyan kod: kayıt anında tahsilat yokken 1. taksit (300) yazılıysa ayrışır |
| 15 | 700 'Fazlasını Avans Yaz' (p1c K5'in A1 düzeni) | Taksit 300 / 300 / 0, Tahsil Edilen 700, avans 100 (KS42-2 = A) | Kırpmayı bütünüyle kaldıran kod taksit3'e 100 yazar → kırmızı |
| 16 | Kilit YOK; kart 900, iade 300, tahsilat 100 | v2.5.2 ile taksit taksit AYNI | Bütün geçişleri yeniden başlatan kod → fark; gerileme koruması |
| 17 | 9'un sabit saat eşi | Ürün kodu değişmezse Gecikmiş 300; açıklamasıyla belgelenir | Karar gereği; `<=` yanlışlıkla değişirse uyarır |

Eski kod kırmızısı: 1, 2, 3, 5, 6, 8, 10, 11, 12 (son adayda). 4, 7, 9, 14, 15, 16, 17 korumadır. 13'ün bugünkü rengi okunamadı.
Kâhin: 10–12'nin düzeni (sınıf + KISMİ kart tahsilatı, taksit taksit) elle senaryolarda aranmadı; yoksa kâhine eklenmeli (kod görmeyen elden).

## 5. RİSK

- D4: düşük. Tek gerçek tehlike sessiz `??` geri düşüşü (hücre 7, 8).
- D5-(2): orta / yüksek. Para çekirdeği; kilitli bağı olan her carinin yakınsama yolu değişebilir. Etki: taksit dağılımı ve Gecikmiş; bakiye ve Kasa değil. Bir düzeltme turu tavanı baştan konmalı.
- D4 ile D5 ayrı commit, D4 önce: D5 takılırsa D4 tek başına çıkabilir.
- Müşteri görünümü: güncellemeden sonra bazı kartlarda Gecikmiş azalır. Kullanıcı bunu tahsilat sanmasın diye sürüm notunda yazılır.

KULLANICIYA SORULMALI (uç durum; para görünümü, ders 43):
- **S-D5-1 — 2.5.2'nin yazdığı kartlar.** 2.5.2'de kilitliyken iade yazılınca Mevcut Borç kartının 2. taksiti (15.02) silinmiş, 15.01 ve 15.03 kalmış. Örnek: kart 600, 20.01'de Gecikmiş 300 görünür; 1. taksit silinseydi 0 olurdu.
  A (ÖNERİ): Uç durum böyle kalsın (BİLİNEN SINIR); müşteriyle konuşulmuş vade kendiliğinden değişmez, isteyen Kartı Düzenle ile vadeyi elle değiştirir.
  B: güncellemede program bu kartları bulup 1. taksiti çıkarsın (göç + yedek; hangi kartın etkilendiği iade belgesinin kesim kaydından okunur). Etkilenen dosya sayısı bilinmiyor.

D5-(2) için ayrı para sorusu GEREKMİYOR: KS41-2 = B'nin örnek sayısı ve S-KLDK-2 = A tek okuma veriyor. Yine de Gecikmiş değişeceği için kullanıcıya BİLGİ verilmeli (200 → 0 örneğiyle).

## 6. SÜRE TAHMİNİ

- D4: yaklaşık 1 gün (dört dosya, iki test uyarlaması, yeni hücreler, dört yoldan ekran).
- D5: yaklaşık 1–1,5 gün. Kod birkaç satır; süreyi yeniden üretim, tohumlu karşılaştırma, tam test, kâhin adımı ve dar kontrol belirler.
- Toplam 2–2,5 gün. Dayanak: dokunulan satır sayısı ve zorunlu koşular; ölçüm değil. Hücre 15 bozulursa +0,5–1 gün.
- İlk adım: hücre 9, 10, 15 ve 13 yazılıp son adayda koşulur; 10 kırmızı çıkmazsa D5-(2) teşhisi yanlıştır, düzeltme yazılmaz.

OKUNMADI / DOĞRULANMADI:
- D5-(1), (2), (3)'ün sayıları koşulmadı; TYK 1213–1395 (kart tahsilatının taksitlere yazımı) satır satır izlenmedi.
- v2.5.2'nin bugünkü D5-(2) davranışı: ilgili satırlar orada da var, sayı bilinmiyor.
- server/lib/bank/doubtful.mjs'nin `ownRemaining` okuması; `withHeld`'in kayıt sayfasındaki maliyeti.
- Yedek geri yükleme ve devirde `plans.created_at`; saati geri alınmış makine.
- 'Tahsilatı Düzelt' formunun Kalan'ı (kayıttaki ayrı gözlem) incelenmedi.

ÖNERİ (kapsam dışı):
- Mobil kart seçicisi `totals.remaining > 0` okur (client/mobil/yazma.js 64); avansla kapalı görünen kart mobilde önerilmez, masaüstünde önerilir.
- Zil / Vade Takip'ten açılan formda önerilen tutar sınırla kırpılmaz (FORM 808 `amount` dalı).
- Kart listesi ve cari özetindeki `ownRemaining` tutulan iade payını düşmez (KART 456–460, 679, 2027, 2083); kart penceresi düşer.
