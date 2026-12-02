# Gider Ödemesi (Karşılığını da Yaz) — 2.5.2 PLAN (PG; yalnız belge)

Taban: `t252-pg-taban` = 9f560d9f. Kod YAZILMADI; aşağıdaki her "bugün" satırı koddan okundu (dosya:satır taban commit'inde). Para / defter / kapama
kuralı gerektiren her nokta §5'te KULLANICIYA SORULMALI (ders 43); yanıta kadar ne kâhinde ne kodda kesinleşir. Program bu turda ÇALIŞTIRILMADI —
neden ve yerine konan kanıt §2'de (DOĞRULANMADI).

Kullanıcının onayladığı yedi madde (28.11 18:53 UTC "önerin uygun") ve yeri (28.11 19:03 UTC: cari kartındaki '− Ödeme' penceresi, Ödeme Yolu'nun
altında onay kutusu; işaretlenince Gider Türü) bu planın girdisidir; plan onları DEĞİŞTİRMEZ, koda karşı nasıl uygulanacağını yazar.

---

## 1. YOLLAR TABLOSU — cariye ödeme yapılan her yol (koddan)

### 1.1 Tarama (ders 10; tahminle değil)
```
git grep -n 'kind: "out"' -- server/routes server/lib
  server/lib/bank/pos.mjs:924, 925          POS komisyon kesintisi / tahsili (sağlayıcı carisine, kaynak 'bank')
  server/lib/mobile-write.mjs:62            mobil /odeme → cari hareket ucu
  server/routes/accounts.mjs:2165           cari "POS İadesi" (Banka → POS İşlemleri → İade)
  server/routes/tax.mjs:157                 Vergi Ödemesi (Kasa satırı; cari yok)
git grep -n '/api/workspace/accounts/:id/entries' -- server
  server/routes/accounts.mjs:1246 POST · 1286 PUT · 1390 DELETE   (cari kartı Tahsilat / Ödeme / Borç Yaz / Alacak Yaz)
git grep -n 'kind === "issue"\|kind === "endorse"' -- server/lib/cheques.mjs
  77 issue  → cariye 'debt' satırı (kaynak 'cheque')     78 endorse → ciro edilen cariye 'debt' satırı
git grep (istemci) — Ödeme penceresini açanlar:
  client/assets/hof-accounts.js:532    cari kartı araç çubuğu "− Ödeme" (data-entry="out")
  client/assets/hof-accounts.js:2095   HOF.accounts.pay (zil / Vade Takip / takvim "Ödeme Gir" → hof-promises.js:196)
  client/assets/hof-accounts.js:1293   Ödeme Yolu = Çek / Senet → evrak formu (HOF.cheques.newFor)
  client/assets/hof-invoices.js:2888   fatura kartı "Ödeme Yap" (faturaya bağlı)
  client/assets/hof-plans.js:1424      taksit kartı "Taksit İadesi" (kart satırı; cari hareketi değil)
Cari tutmayan gider yolları (karşılaştırma için):
  server/routes/cash.mjs:366           Kasa "− Ödeme" (cash_entries; cari alanı YOK)
  server/lib/bank/event-types.mjs:62   Banka Fişi türleri (fee, other_out …; cari alanı YOK)
Banka → Hareketler → Ters Kaydet modül satırına (Cari Ödemesi) UYGULANMAZ: server/lib/bank/movements.mjs:157–159 (409 bank-event-module).
Cari silme: hareketi olan cari silinmez (server/routes/accounts.mjs:853–854, 409 account-has-movements).
```

### 1.2 Tablo

Defter sütunu kural kitabı numarasıyla (CH = carinin kontrol hesabı: müşteri 120, tedarikçi 320, diğer 336) ve `server/lib/general-ledger.mjs`'in o satırı.
"Kalem" = tek borç sırasında oluşan kalem; "avans kalemi" = netleşmemiş borç yönlü bağsız ödeme (S93 / S96 = A): alacak tarafında, ödeme gününde vadeli,
etiketi "Tahsil Edilecek Borç".

| # | Yol (ekran) | Sunucu / istemci | Bugün defter | Tek borç sırası | Vade Takip / zil / Bildirimler / WhatsApp |
|---|---|---|---|---|---|
| Y1 | Cari kartı "− Ödeme", Nakit | POST accounts.mjs:1246 → addEntry :918 (kind 'out', source '') · hof-accounts.js:1192 editEntry | T-05 B CH / A 100 (general-ledger.mjs:557) | açık "Ödenecek" kalemi yoksa (ya da aşan kısım) AVANS KALEMİ (obligation-queue.mjs:485–491; accounts.mjs:2215–2223 RECEIVABLE_ITEM_ORIGINS 'account') | Vade Takip satırı "Tahsil Edilecek Borç", tarih = ödeme günü; ertesi gün zilde "Tahsilat alınmadı · N gün gecikti" (hof-alerts.js:579); nakit akışında giriş kalemi; cari kartında Gecikmiş Borç; Cari Listesi "Gecikmiş Borcu Olanlar"; WhatsApp: aşağıda W |
| Y2 | aynı, Havale / EFT | aynı; banka hesabı seçici (refOf :1196) | T-05 B CH / A 102.NN | Y1 ile aynı | Y1 ile aynı (+ Banka Hareketleri "Cari Ödemesi") |
| Y3 | aynı, Kredi Kartı | aynı; kurumsal kart (corporateOf :1232) | T-06 B CH / A 309.NN | Y1 ile aynı | Y1 ile aynı |
| Y4 | aynı, Çek / Senet | istemci evrak formuna geçer (hof-accounts.js:1293) → POST /api/workspace/cheques (cheques.mjs:536) → olay 'issue' → cariye 'debt' (cheques.mjs:77, kaynak 'cheque') | T-07 B CH / A 103 ya da 321 (general-ledger.mjs:507–520) | AVANS KALEMİ (origin 'cheque' — S96; test/tyk-tur2b2-250.test.mjs:290) | Y1 ile aynı + çekin kendi vadesi ayrı "out" satırı |
| Y5 | Çek / Senet → Portföyden Ciro (cariye) | cheques.mjs:619 actions 'endorse' → cheques.mjs:78 | T-08 B CH / A 101.01 ya da 121.01 | AVANS KALEMİ (origin 'cheque') | Y1 ile aynı |
| Y6 | Fatura kartı "Ödeme Yap" | hof-invoices.js:2888 → POST entries (invoiceId dolu) | T-05/T-06 | faturayı kapatır; fatura açığını aşan kısım S255 = A ile en eski açık borca, yoksa AVANS KALEMİ | aşan kısım Y1 gibi |
| Y7 | Zil / Vade Takip / takvim "Ödeme Gir" | hof-promises.js:196 → HOF.accounts.pay → editEntry(kind 'out', preset) | Y1–Y4 | Y1–Y4 | Y1–Y4 (yalnız ÖDENECEK kalemden açılır; tutar kalemin Kalan'ı) |
| Y8 | Mobil "Ödeme" | mobile-write.mjs:58–65 → aynı POST; izinli alanlar amount, method (cash/bank/card), bankAccountId, note, similarOk, cashForce; tarih = sunucunun bugünü; Kapatılacak Fatura yok | Y1–Y3 | Y1 | Y1 |
| Y9 | Cari "POS İadesi" (müşteriye kartına iade) | accounts.mjs:2165 posEntry.refund; Banka → POS İşlemleri → İade | B CH / A 108.NN ya da 102.NN (D-04) | bağsızsa AVANS KALEMİ (müşteriye para iadesi) | Y1 ile aynı |
| Y10 | POS komisyon tahsili (banka kaynaklı, sağlayıcı carisine) | bank/pos.mjs:924–925 writeFee | sağlayıcı carisi | AVANS KALEMİ (origin 'pos-fee'; S96) — kullanıcı ödemesi DEĞİL | Y1 ile aynı |
| Y11 | Düzeltme (Ödemeyi Düzelt) | PUT accounts.mjs:1286 (tutar, tarih, yol, cari — S54 / S79, bağ) | yeniden türetilir (G-7) | yeniden kurulur | yeniden kurulur |
| Y12 | Silme | DELETE accounts.mjs:1390 → Silinenler 'account-entry' (:1415) | madde düşer | kalem düşer | kalem düşer |
| Y13 | Silinenler'den geri alma | routes/trash.mjs:520 → accounts.restoreEntry | madde geri | kalem geri | kalem geri |
| Y14 | Devir (D4) | lib/devir/plan.mjs:250–300 | ≤K arşivde | ≤K'de açık avans yeni yılın dosyasına "acik-kalem" satırı, rol 'odeme', vade = asıl tarih | yeni yılda Y1 gibi |
| — | Kasa "− Ödeme" (carisiz) | cash.mjs:366 | K-02 B 770.90 / A 100 (general-ledger.mjs:499–501) | kalem yok | kalem yok |
| — | Banka "+ Diğer İşlem → Diğer Gider" / "+ Planlı İşlem" (Gerçekleştir) | bank.mjs:264 / 389–397; voucher.mjs:208 | K-12 B seçilen gider hesabı (653, 656, 659, 770, 780; VARSAYILAN 659 — bank/settings.mjs:151) / A 102.NN | kalem yok | Planlı İşlem gerçekleşene kadar Vade Takip'te "Planlı" satırı |
| — | Taksit kartı "Taksit İadesi" | hof-plans.js:1424 → plans entries | kart satırı | kart kalemi | kart — bu özelliğin dışı |

W — WhatsApp Ödeme Hatırlatma bugün (lib/whatsapp/queue.mjs:145–150): kişi YALNIZ etkin taksit kartının vadesi geçmiş taksiti varsa listeye girer; tutar
carinin "Geciken" toplamıdır — bu toplam avans kalemini de içerir. Yani yalnız avansı olan cari (ev sahibi) bugün hatırlatma ALMAZ ("Gecikmiş Borç Yok"),
ama gecikmiş taksiti de olan bir carinin hatırlatma tutarına avans eklenir. Ödeme Hatırlatma'nın tek borç sırasına geçişi (Ç5-C; ilke taslağı §2.1)
tedarikçiyi zaten eler. WhatsApp ekstresi (statement) satırları cari ekstresiyle aynıdır.

---

## 2. BUGÜNKÜ DAVRANIŞIN ÖLÇÜMÜ

ÇALIŞTIRILMADI — ORTAM: ajan başlarken `df -h /` boş 1,5 GB (kural: 5 GB'ın altına düşürülmez — zaten altında; yeni veri dosyası ve geçici kopya
yazılmadı), yük 8,26 / 4 çekirdek (kural: yük > 4 iken yeni yük başlatılmaz). Ana oturuma ayrıca bildirildi (rapor). Yerine konan kanıt:

| Yol | Avans kalemi oluşur mu (borcu olmayan cariye ödeme) | Kanıt |
|---|---|---|
| Y1–Y3, Y7, Y8 (aynı uç) | EVET — ödeme gününde "Tahsil Edilecek Borç", ertesi gün zilde gecikmiş | kod: accounts.mjs:2215–2245 (origin 'account'); kâhin senaryoları d17, d18, d22, d23 (S93 / S96); KULLANICININ KENDİ GÖZLEMİ 28.11 18:27 (16.10 ev sahibine 9.000 havale → gecikmiş) |
| Y4, Y5 | EVET | programın kendi testi test/tyk-tur2b2-250.test.mjs:290 (verilen çek 700 → Vade Takip / zil / nakit akışı "Tahsil Edilecek Borç" 700, ödeme günü) |
| Y6 | YALNIZ aşan kısım | S255 = A (C7B §22); obligation-queue.mjs bağlı ödeme sıra 3 |
| Y9, Y10 | EVET (bağsızsa) | accounts.mjs:2223 ('pos-fee' origin) |
| Kasa / Banka Diğer Gider | HAYIR (cari yok) | cash.mjs:366, voucher.mjs:208 |

DOĞRULANMADI: yolların her birinin programda uçtan uca koşusu (ana oturum ya da kod turu, disk açılınca; betik iskeleti §7.3).

---

## 3. TASARIM (onaylı yedi maddenin koda karşı uygulanışı)

### 3.0 Veri biçimi (BAŞ MİMAR KARARI GEREKİYOR — §6 BM-PG-1)
- Karşılık AYRI bir cari satırıdır: `kind 'credit'` (Alacak Yaz), kaynak `'expense'`, kaynak kimliği = ödemenin satır kimliği. Ekstrede iki satır görünür
  (kullanıcının istediği "karşılığını yazıp sıfırlasın"). Ödeme satırı bugünkü gibi kalır (makbuz, İşlem No, banka / kart bağı değişmez).
- Karşılık ÖDEMEDEN ÖNCE yazılır (aynı işlem, aynı tarih): aynı günün sırası yazım sırasıdır (lib/accounts.mjs:182), ekstrenin Bakiye sütunu
  "Alacaklı 9.000 → 0" okunur (önce borç doğar, sonra ödenir); ara satırda "Borçlu 9.000" görünmez.
- Gider türü kodu karşılık satırında saklanır (yeni kolon) — GÖÇ GEREKİR (numarayı ana oturum verir). Gereksinim: `account_entries`'e gider türü
  kodu (boş = belirtilmedi); `accounts`'a "Gider Ödemesi varsayılanı" (boş = kapalı, dolu = işaretli gelir + son tür). Tek göçte iki kolon; varsayılan
  boş → eski veri değişmez. Komşu: şema kapısı (sema-kapisi-bs7), yedek geri yükleme, eski sürüm verisiyle zincirleme göç (ders 10, 17).

### 3.1 Görünürlük kuralı (madde 2)
Kutu (ad: **Gider Ödemesi (Karşılığını da Yaz)**) yalnız şu durumda görünür:
- yeni ya da düzeltilen ÖDEME (kind 'out'), cari türü Tedarikçi ya da Diğer (öneri — §5.10 madde 1; müşteriye ödeme iade / avanstır ve şüpheli alacak yalnız müşteride);
- Ödeme Yolu Nakit / Havale-EFT / Kredi Kartı (Çek / Senet S-PG-4);
- Kapatılacak Fatura "Otomatik" (fatura ya da iade seçiliyse gizli: fatura ödemesi gider değildir, gider faturada yazılıdır);
- POS İadesi değil.
Kutu işaretlenince altında **Gider Türü** (açılır liste) ve "Bu caride hep işaretli gelsin" (onay kutusu; cümle düzeni) açılır.
Karşılık tutarı — S-PG-3'ün yanıtına bağlı:
- A (öneri): karşılık = ödeme − carinin ödeme tarihinde açık "Ödenecek" kalemlerinin toplamı (alt sınır 0). Formda bilgi satırı: "Bu caride açık borcunuz
  3.000,00 TL; ödemenin 9.000,00 TL'si gider karşılığı yazılır." Sunucu yazım anında yeniden hesaplar (form değeri yalnız gösterimdir).
- B: açık "Ödenecek" kalemi varken kutu görünmez.
Kısmi bölünmenin görünüşü (A): ekstrede Ödeme 12.000 (Borç) + Gider Karşılığı · Kira 9.000 (Alacak); 3.000 açık borcu kapatır; bakiye 0; defter:
T-05 B CH 12.000 / A 102 12.000 + karşılık B 770 9.000 / A CH 9.000 → net B CH 3.000 (borç kapandı) + B 770 9.000 / A 102 12.000.

### 3.2 Cari başına hatırlanma (madde 3)
Yeri: `accounts` satırında (yedekle, devirle, şirket kopyasıyla birlikte taşınır; tarayıcıya ya da kullanıcı ayarına DEĞİL — iki bilgisayarda aynı).
Kaydedilen ödemede kutu işaretli ve "Bu caride hep işaretli gelsin" işaretliyse cari varsayılanı = { açık, Gider Türü }; işaretsiz kaydedilirse kapanır.
Form açılışında varsayılan açıksa kutu işaretli ve tür seçili gelir — yalnız §3.1 koşulları sağlanıyorsa (açık borç varken bile A'da bölünerek).
Mobil: S-PG-7.

### 3.3 TEK İŞLEM — bağsız kayıt kalmaz (madde 4; anayasa)
| İşlem | Davranış (öneri) | Bağsız kayıt kalmaz çünkü |
|---|---|---|
| Kaydet (POST) | karşılık + ödeme TEK veri tabanı işleminde; biri reddedilirse (Kasa eksi, banka K7, kilitli dönem, Değersiz denetimi) ikisi de yazılmaz | tek işlem (bank.post write geri çağrısı) |
| Düzelt — tutar | S-PG-8'in yanıtıyla karşılık tutarı yeniden kurulur | ödemenin düzeltmesiyle aynı işlem |
| Düzelt — tarih | karşılığın tarihi ödemeninkiyle aynı kalır (iki tarih de açık dönemde olmalı; değilse 409 — bugünkü kilitli dönem iletisi) | aynı işlem |
| Düzelt — cari (S54) | karşılık ödemeyle birlikte yeni cariye taşınır | aynı işlem |
| Düzelt — yol (Nakit ↔ Havale ↔ Kart) | karşılık değişmez | — |
| Düzelt — kutu kaldırıldı | karşılık silinir (Silinenler'e AYRI düşmez; ödemenin denetim kaydına yazılır); ödeme bundan sonra bugünkü gibi avans | aynı işlem |
| Düzelt — kutu sonradan işaretlendi | karşılık yazılır (= tek kalemlik "Karşılığını Yaz") | aynı işlem |
| Karşılığı TEK BAŞINA düzeltme / silme | 409 + ileti: "Bu satır bir gider ödemesinin karşılığı; ödemeyi açıp Gider Ödemesi kutusundan değiştirin." (requireEntryRight'a 'expense' dalı) | yol kapalı |
| Ödemeyi silme | karşılık ile birlikte; Silinenler'de TEK öğe (öğenin yükü iki satırı taşır; başlık "Cari Hareketi · Gider Ödemesi") | tek öğe |
| Silinenler'den geri alma | iki satır birlikte, aynı kimlik / tarih / tutarla; dönem kilitliyse ya da ≤K ise ikisi de reddedilir (bugünkü kural) | tek öğe |
| Mahsup Et (fatura) | karşılık satırı mahsup adayı OLMAZ | aday listesinden süzülür |
| Banka → Ters Kaydet | uygulanmaz (modül satırı; movements.mjs:157) — değişmez | — |
| Cari silme | hareketli cari silinmez — değişmez | — |
| Yedek geri yükleme / şirket kopyası | satırlar ve bağ (kaynak kimliği) dosyanın içinde | veri dosyası bütün |
| Devir | §3.7 | — |
Değersiz Alacak bakiye denetimi (accounts.mjs:1240 WRITE_OFF_GUARDED): çift birlikte yazılıp silindiği için net bakiye değişimi 0 — denetim çiftin
İKİ satırı da yazıldıktan / silindikten SONRA koşar (bugün her satırda ayrı koşuyor; çift için bir kez).

Tek borç sırasında (BM-PG-1): karşılık kendi ödemesinin karşılık tutarı kadar kısmını kapatır, başka hiçbir kalemle netleşmez; ödemenin kalan kısmı
bugünkü bağsız ödeme kuralıyla dağılır. Neden bağ şart (koddan): bağsız bırakılırsa (i) S97 = A gereği aynı günün kalemleri önce kendi aralarında netleşir —
aynı gün bir Borç Yaz varsa karşılık onunla netleşir, ödeme yine avans olur (test/tyk-tur2b2-250.test.mjs:51 deseni); (ii) sonradan ödemenin tarihinden
önceye girilen bir alış faturası / Alacak Yaz'ı ödeme FIFO ile kapatır, karşılık "Ödenecek Borç" olarak açık kalır. Fatura kapaması da aynı girdiyi
okur (obligation-input.mjs başlığı) → bağ girdide kurulursa iki hesap da tutarlı kalır.

### 3.4 Gider Türü ve hesabı (madde 5)
Programda bugün olan liste (server/lib/invoice-math.mjs:65–85, Hizmet ve Gider Alışı faturası):

| Kod | Ad | Hesap |
|---|---|---|
| rent | Kira | 770 |
| utilities | Elektrik, Su ve Doğalgaz | 770 |
| telecom | İnternet ve Telefon | 770 |
| office | Kırtasiye ve Ofis Malzemesi | 770 |
| fuel | Yakıt ve Ulaşım | 770 |
| repair | Bakım ve Onarım | 770 |
| advisory | Danışmanlık, Muhasebe ve Hukuk | 770 |
| food | Yemek ve İkram | 770 |
| insurance | Sigorta | 770 |
| software | Yazılım ve Abonelik | 770 |
| cleaning | Temizlik ve Güvenlik | 770 |
| marketing | Reklam ve Pazarlama | 760 |
| freight | Nakliye ve Kargo | 760 |
| asset | Demirbaş (Bilgisayar, Mobilya, Cihaz) | 255 (varlık) |
| bank | Banka Masrafları | 770 |
| commission | POS ve Ödeme Kuruluşu Komisyonları | 653 |
| other | Diğer Giderler | 770 |
Listede "Maaş" YOK. Bugünkü Alacak Yaz karşılığı 770.90 "Sınıflandırılmamış" (general-ledger.mjs:45, 254; KG-4 = A). Fatura satırı ana hesaba (770)
yazar (lineAccount :90–95). Gelir Tablosu'nda 770 ve 770.90 aynı satırda (632 Genel Yönetim Giderleri, 7/A yansıtma), 760 ayrı satırda (631).
Öneri ve seçenekler S-PG-1. Banka Diğer Gider'in varsayılanı 659'dur — aynı ekonomik olay (kira) üç yoldan üç hesaba düşebilir (Kasa 770.90, Banka Diğer
Gider 659, Gider Ödemesi 770 / 770.90): KÖR NOKTA UYARISI, S-PG-1 ve kılavuz taslağında (§8) ele alındı.
Gider Raporu (Türüne Göre; report-center.mjs:2365) bugün YALNIZ faturayı okur — S-PG-2.

### 3.5 Maaş / kira stopajı (madde 6)
Kutu net ödemeyi kaydeder. Brüt ücret, SGK, gelir / damga vergisi stopajı, kira stopajı (muhtasar) bu kutunun işi değildir: kira stopajlı kiralar için
doğru yol Hizmet ve Gider Alışı faturasında stopaj alanı (F-06, 360) ya da mali müşavirin bordrosu. Formda Gider Türü "Kira" ya da "Maaş ve Personel"
seçilince yardım satırı (cümle düzeni): "Net ödemeyi kaydeder; stopaj ve bordro için mali müşavirinize danışın." Kılavuz §8.

### 3.6 Eski açıkta kalan ödemeler — toplu "Karşılığını Yaz" (madde 7)
- Kaynak: Vade Takip (Anlık Durum → Raporlar) ve zil; avans kaleminde (ödeme rolündeki alacak kalemi, kaynağı cari satırı / evrak) yeni düğme
  **Karşılığını Yaz** (yetki: Borç / Alacak girişi — accounts.manage). Vade Takip'e süzgeç seçeneği **Verilen Avanslar** + toplu düğme **Seçilenlerin
  Karşılığını Yaz**: açılan pencerede liste (cari, ödeme tarihi, kalan tutar, Gider Türü seçimi — varsayılan carinin varsayılanı ya da "Diğer Giderler"),
  toplam, ve ayrı başlıkta YAZILAMAYANLAR (neden cümlesiyle: "Dönem kilitli (31.10.2026'ya kadar)", "Devirden önceki yıl", "Çek / senetle ödeme").
  Cari kartının hareket satırında da (Ödeme satırının araçlarında) tek kalemlik "Karşılığını Yaz".
- Tutar: kalemin KALANI (ödemenin sonradan bir faturayla kısmen kapanmış kısmı karşılığa girmez).
- Tarih ve kilitli dönem: S-PG-5.
- Defter: karşılık satırı §3.4'teki hesaba; KDV yok.
- Tek işlem: seçilen bütün kalemler tek veri tabanı işleminde (biri reddedilirse hiçbiri yazılmaz ve ileti hangi kalemin neden reddedildiğini söyler)
  — ders 47: uygunluk bir kez toplu okunur, kalem başına ağır okuma yok.
- Sonradan: karşılığı toplu yazılmış ödeme §3.3'teki gibi çifttir (ödeme silinince karşılık da).

### 3.7 Dönem Kilidi ve devir
- Kilitli döneme karşılık yazılmaz (addEntry → period.assertOpen, accounts.mjs:923). Yeni ödemede ödeme de aynı tarihte olduğundan bu bugünkü kuralla
  örtüşür. Eski ödemede S-PG-5.
- Devir: ≤K arşivdeki çift arşivde kalır; tek borç sırasından çıktığı için yeni yıla açık kalem taşımaz (bakiye 0). ≤K'deki karşılığı girilmemiş eski avans
  bugünkü D4 planıyla yeni yıla "acik-kalem" (rol ödeme) gider — S-PG-9. D4a-1 tabanı (≤K yazım reddi, ≤K'den Silinenler geri alma reddi) çifte de
  uygulanır (iki satır birlikte reddedilir).

### 3.8 KDV
Faturasız gider ödemesi KDV taşımaz (karşılık satırında KDV alanı yok). KDV'li belge varsa doğru yol Hizmet ve Gider Alışı faturasıdır (191 indirimi);
formdaki yardım satırı: "KDV'li faturanız varsa Fatura → Hizmet ve Gider Alışı ile girin; bu kutu KDV indirmez."

### 3.9 Ekstre, PDF, Excel, WhatsApp ekstresi — satırların görünüşü
| Ekran | Ödeme satırı | Karşılık satırı |
|---|---|---|
| Cari kartı Hareketler | "Ödeme" · yol · Makbuz (bugünkü) | "Gider Karşılığı · Kira" (İşlem sütunu), Alacak sütununda; Açıklama ödemeninkiyle aynı; satırda düzelt / sil düğmesi YOK, yerine "Ödemeyi Aç" |
| Cari Ekstre PDF / Excel (accounts.mjs:1430–1446 kalıbı) | aynı | "Gider Karşılığı · Kira" — TOPLAM satırı iki satırı da sayar (Borç ve Alacak toplamı ikisi de +9.000; bakiye değişmez) |
| Dönemli ekstre (WhatsApp penceresi, statement-pdf) | aynı | aynı ad |
| Tüm Cari Hareketleri raporu | "Ödeme" | "Gider Karşılığı" (tür sütunu) |
| Yevmiye / Büyük Defter | "Cari ödeme" maddesi | "Cari (gider karşılığı)" maddesi — B 770 (ya da S-PG-1) / A CH |
| Banka / Kasa | ödeme bugünkü gibi | karşılık para satırı DEĞİL (Kasa ve banka değişmez) |

### 3.10 Yazım düzeni (CLAUDE.md "Yazım düzeni")
Adlar (her sözcük büyük): **Gider Ödemesi (Karşılığını da Yaz)** (kullanıcının onayladığı ad; parantez içi olduğu gibi), **Gider Türü**, seçenekler
(§3.4 adları aynen + "Maaş ve Personel"), **Karşılığını Yaz**, **Seçilenlerin Karşılığını Yaz**, **Verilen Avanslar** (süzgeç), **Gider Karşılığı**
(ekstre İşlem adı), **Ödemeyi Aç**. Cümle düzeni: "Bu caride hep işaretli gelsin", formdaki bilgi / yardım satırları, ret iletileri.
Ders 57: yeni onay kutusu ve Gider Türü seçicisi aynı penceredeki komşularıyla ("Kredi Kartına İade" onay kutusu, "Ödeme Yolu" seçicisi) yazı ailesi,
punto, yükseklik, çerçeve bakımından ekran görüntüsünde karşılaştırılır; e2e'de hesaplanmış stil denetimi.

---

## 4. KARŞILIKSIZ ÖDEME ÖNERİLERİ (a) / (b) / (c)

| Öneri | Gider Ödemesi kutusuyla birlikte gerekir mi | Gerekçe |
|---|---|---|
| (a) borcu kapatmayan ödemede soru | EVET ama SORU PENCERESİ DEĞİL, bilgi satırı | Kutu sorunun kendisidir; ayrıca bir pencere iki kez sordurur. Açık "Ödenecek" kalemi yokken Ödeme penceresinde kutunun üstünde (cümle düzeni): "Bu ödeme açık bir borcu kapatmıyor. Gider ise kutuyu işaretleyin; işaretlemezseniz cari size borçlu (verilen avans) yazılır." Tedarikçi / Diğer'de; müşteride (kutu yok) "Müşteriye ödeme iade ya da avans olarak yazılır." |
| (b) avans kaleminin etiketi | EVET (öneri) — sayı değişmez, METİN değişir | Kullanıcının şikâyeti metindi ("tahsilat düşüyor"). Kalem sayısı / tutarı / günü aynen (S96 = A); yalnız ödeme rolündeki kalemin etiketi "Verilen Avans (Karşılığı Girilmedi)", zil grubu "Karşılığı Girilmedi", düğmesi "Karşılığını Yaz" + "Cariyi Aç". Borç Yaz / açılış / stok kalemleri "Tahsil Edilecek Borç" KALIR. S96'nın etiketi karar metninde yazılı olduğu için kullanıcıya sorulur (S-PG-6). |
| (c) kılavuz hap bilgisi | EVET | §8 taslağı. |

(b) etkisi (koddan liste): etiket üretimi tek yerde — server/routes/accounts.mjs:2245 (Vade Takip / zil / nakit akışı aynı kalemi okur); zil grubu
client/assets/hof-alerts.js:579. "Tahsil Edilecek Borç" metnini okuyan 46 dosya (`git grep -ln "Tahsil Edilecek Borç" -- test server client docs/kilavuz`):
kâhin (test/bagimsiz/cari/model.py, KARARLAR.md ve 25 senaryo — d7, d10, d12–d26, d30, d33–d37, d39–d43, d61; yalnız avans kalemi içerenler
değişir: d17, d18, d22, d23, d25 ve ödeme rolü içeren öbürleri — kâhin bakımı sayar), program testleri (cari-vade-245, goc-245-cari-vade,
kalan-metin-246, projeksiyon-vade-246, takvim-pil-kaynak, tyk-iade-geri-odeme-ud3-250, tyk-tur2b1-250, tyk-tur2b2-250, guvenilirlik/goc245-tatbikat,
fixtures/tyk-fark-v249), ekran senaryoları (senaryo-cari-vade-245, senaryo-pil-karti-245, senaryo-tyk-tur2a-250; run.mjs:1352 zil grubu). WhatsApp
metni ETKİLENMEZ (şablon etiketi okumaz; queue.mjs:1793 tarih + tutar + bakiye). Yeni alan önerisi: kaleme ayırt edici alan ("avans: true") eklenir,
etiket ondan türer — kâhin ve testler alanı okur, metin kararı ayrı kalır.

---

## 5. KULLANICIYA SORULMALI (numaralı; her biri öneriyle; para / defter kuralı olduğu için 5 dk yetkisi YOK — ders 43)

Ortak örnek: ev sahibi "Ahmet Yılmaz" (Diğer), açık borcu yok; 16.10'da 9.000 TL havale (kira). Bugün (kutusuz) sonuç: bakiye Borçlu 9.000, Vade Takip
"Tahsil Edilecek Borç 9.000 · 16.10", zil "Tahsilat alınmadı · 47 gün gecikti", defter B 336 9.000 / A 102 9.000, Gelir Tablosu'nda gider 0.

**S-PG-1 — Gider Türü → hesap.**
- A (öneri): Gider Türü listesi faturadaki liste ile aynı, ŞU DEĞİŞİKLİKLERLE: + "Maaş ve Personel" (770); Demirbaş (255), Banka Masrafları ve POS ve
  Ödeme Kuruluşu Komisyonları listede YOK (demirbaş varlıktır / faturalıdır; banka masrafı ve komisyon Banka'dan); karşılık türün hesabına (770 / 760),
  "Diğer Giderler" ve tür seçilmemişse 770.90 (Sınıflandırılmamış). Örnekte (Kira): B 770 9.000 / A 336 9.000 + ödeme → net B 770 / A 102; Gelir Tablosu
  Genel Yönetim Giderleri +9.000; bakiye 0; Vade Takip 0. Reklam 2.000 seçilirse B 760 → Pazarlama Satış ve Dağıtım Giderleri +2.000.
- B: ilk adımda tür yalnız açıklamaya yazılır, hesap HER ZAMAN 770.90 (bugünkü Alacak Yaz). Örnekte B 770.90 9.000; Gelir Tablosu Genel Yönetim
  Giderleri +9.000 (aynı satır); Reklam 2.000 de 770.90 → Pazarlama satırı 0, Genel Yönetim +2.000.
- Yaygın programlarda nasıl: belgesi bu turda okunmadı (REFERANS PROGRAMLAR kuralı — dayanak yazılmadı).
- EK (kör nokta, bilgi): Banka "Diğer Gider"in varsayılan hesabı 659 (Diğer Olağan Gider); kira bu yoldan girilirse 659'a düşer. Kılavuz taslağı (§8)
  "Hesap: 770 Genel Yönetim Giderleri seçin" der; varsayılanı değiştirmek AYRI karar (bu planın kapsamı değil — istenirse sorulur).

**S-PG-2 — Gider Raporu (Türüne Göre) Gider Ödemelerini gösterir mi.**
- A (öneri): evet — fatura satırlarına ek olarak Gider Ödemesi karşılıkları türüyle (Belge sayısı ayrı, KDV 0). Örnekte Ekim satırı "Kira · 770 · 9.000".
- B: hayır — rapor yalnız fatura (bugünkü); örnekte Kira 0 (gider yalnız mizan / Gelir Tablosu'nda görünür).

**S-PG-3 — Açık borç varken (aşan kısım).** Örnek: ev sahibine 01.10'da elle Alacak Yaz 3.000 (Eylül kirası), 16.10'da 12.000 ödeme, kutu işaretli.
- A (öneri): otomatik bölme — 3.000 Eylül'ü kapatır, karşılık 9.000 (form bunu yazar); bakiye 0, Vade Takip 0; defter: 770 +9.000 (Eylül'ün 3.000'i
  zaten Alacak Yaz'la 770.90'a yazılmıştı).
- B: açık borç varken kutu görünmez; kullanıcı iki ödeme girer (3.000 normal + 9.000 kutulu) ya da kutusuz girerse 9.000 avans ("Tahsil Edilecek
  Borç 9.000"), bakiye Borçlu 9.000.

**S-PG-4 — Çek / Senetle ödemede kutu.** Örnek: kirayı 9.000'lik verilen çekle ödemek.
- A (öneri): ilk adımda kutu Çek / Senet'te GÖRÜNMEZ; formda cümle: "Çekle gider ödemesinde önce Alacak Yaz ile borcu girin, sonra çeki verin."
  Kutusuz sonuç bugünkü gibi avans 9.000 (Alacak Yaz girilmişse 0). Gerekçe: evrakın geri alma / silme / karşılıksız dönme / ciro geri alma yolları
  (cheques.mjs:698 undo, :734 sil, karşılıksız) çiftin bağını beş yeni yerde korumayı gerektirir.
- B: kutu evrak formunda da; karşılık evrak olayına bağlı (evrak silinince / geri alınınca karşılık da silinir; verilen çek karşılıksız dönerse
  karşılık KALIR — gider gerçekleşti, borç yeniden doğar). Sonuç: bakiye 0, avans yok.
- C: Uç durum böyle kalsın (BİLİNEN SINIR — çekle gider ödemesi seyrek; A ile aynı davranış, kılavuz cümlesi olmadan).

**S-PG-5 — Toplu "Karşılığını Yaz"ın tarihi ve kilitli dönem.** Örnek: 16.10 ödemesi, Dönem Kilidi 31.10'a kadar, bugün 02.12.
- A (öneri): karşılık ÖDEMENİN tarihiyle (gider kendi ayında — dönemsellik); kilitli dönemdeki kalem "Dönem kilitli (31.10.2026'ya kadar) — önce
  Dönem Kilidi'ni kaldırın" diye YAZILAMAYANLAR'da kalır. Örnekte: kilit sürerken yazılmaz, Vade Takip 9.000 kalır; kilit kaldırılıp yazılınca Ekim
  gideri +9.000, Ekim mizanındaki 336 borçlu 9.000 → 0.
- B: karşılık BUGÜNÜN tarihiyle (her zaman yazılır). Örnekte: Aralık gideri +9.000; Ekim (kilitli) mizanında 336 borçlu 9.000 KALIR; 02.12'den itibaren
  bakiye 0, Vade Takip 0.
- (A'nın karması — istenirse: kilitli kalem için "İlk Açık Günle Yaz" — 01.11; gider Kasım'a.)

**S-PG-6 — Karşılıksız ödeme önerileri (a) / (b) / (c)** (§4).
- A (öneri): (a) bilgi satırı (pencere değil) + (b) avans kaleminin etiketi "Verilen Avans (Karşılığı Girilmedi)", zil grubu "Karşılığı Girilmedi",
  düğme "Karşılığını Yaz" + (c) kılavuz. Sayılar AYNEN (örnekte Vade Takip 9.000, zil 1 kalem, 47 gün) — yalnız metin; S96 = A'nın "Tahsil Edilecek Borç"
  metni bu kalem için değişir (kâhin bakımı + 46 dosyanın avans içerenleri).
- B: yalnız (a) + (c); etiket "Tahsil Edilecek Borç" / zil "Tahsilat alınmadı" kalır (kullanıcının 28.11 gözlemindeki metin aynen).

**S-PG-7 — Mobil Ödeme.** Örnek: ev sahibine telefondan 9.000 ödeme, cari varsayılanı "hep işaretli · Kira".
- A (öneri): mobil Ödeme formunda da aynı kutu ve Gider Türü (yalnız Tedarikçi / Diğer; carinin varsayılanıyla gelir, görünür — sessiz uygulanmaz);
  sonuç bakiye 0. Mobil sözleşmesine iki alan (mobile-write.mjs ROUTES 'odeme').
- B: mobilde kutu yok; mobil ödeme her zaman avans (9.000 "Tahsil Edilecek Borç"), masaüstünde "Karşılığını Yaz" ile kapatılır.

**S-PG-8 — Düzeltmede karşılık tutarı.** Örnek: S-PG-3 A örneği (12.000; 3.000 açık borca, karşılık 9.000), ödeme 10.000'e düzeltildi.
- A (öneri): kayıttaki bölünme korunur — açık borca giden kısım (3.000) sabit, karşılık = yeni tutar − 3.000 = 7.000 (alt sınır 0); kutu tam gider
  ödemesindeyse karşılık = yeni tutar. Sonuç bakiye 0.
- B: düzeltmede bölünme o anki açık borca göre yeniden hesaplanır. Arada 2.000'lik yeni Alacak Yaz girilmişse karşılık 10.000 − 5.000 = 5.000; bakiye 0;
  gider 9.000 → 5.000 (Alacak Yaz'ın 770.90'ı +2.000).
- C: Uç durum böyle kalsın (BİLİNEN SINIR — düzeltmede tutar değişimi seyrek; A uygulanır, B'nin durumu belgelenir).

**S-PG-9 — Devirden önceki (≤K) karşılığı girilmemiş avans.** Örnek: 2026'da 16.10 ödemesi; 2027 devri yapılırsa avans yeni yıla açık kalem gider.
- A: devirli dosyada açık kalem satırında "Karşılığını Yaz" yeni yılın açılış gününün tarihiyle (gider 2027 Ocak'ına — dönemsellik bozulur).
- B (öneri): devir ön izlemesine BİLGİ satırı (devir DURMAZ): "Ahmet Yılmaz: 16.10.2026 tarihli 9.000,00 TL ödemenin karşılığı girilmemiş; gider ise devirden
  önce Vade Takip'te Karşılığını Yaz ile kapatın." Devirden sonra yeni yılda bu kalem için Karşılığını Yaz YOK (arşiv yılı kapalı).
- C: Uç durum böyle kalsın (BİLİNEN SINIR — devirli dosyada Karşılığını Yaz yok, bilgi satırı da yok).

### 5.11 Öneriyle uygulanacaklar (para / kapama / "kime kaç kez" kuralı DEĞİL — kullanıcı kuralı 14.11 "önerilerini uygula"; kullanıcıya bilgi diye gösterilir)
1. Kutu yalnız Tedarikçi ve Diğer türlü caride (müşteride yok; müşteriye ödeme iade / avanstır, şüpheli alacak yalnız müşteridedir).
2. Fatura ya da iade seçiliyken, POS İadesi'nde kutu gizli.
3. Cari varsayılanı `accounts` satırında; "Bu caride hep işaretli gelsin" onay kutusuyla açılır / kapanır.
4. Karşılık ödemeden önce yazılır (ekstre bakiyesi Alacaklı → 0).
5. Ekstre adı "Gider Karşılığı · <Tür>"; karşılık satırında düzelt / sil yok, "Ödemeyi Aç" var.
6. Toplu Karşılığını Yaz tek işlem; yazılamayanlar nedenle ayrı listelenir.

---

## 6. BAŞ MİMAR KARARI GEREKİYOR
- **BM-PG-1 (mimari): karşılığın tek borç sırasındaki bağı.** Seçenek 1 (öneri): bağ girdide kurulur — karşılık ile ödemenin karşılık tutarı kadar kısmı
  sıranın / fatura kapamasının girdisinden birlikte çıkar (ikisi de 0'a iner, ödemenin kalanı bugünkü kural). Kuyruğun kapama sırasına yeni bağ türü
  eklenmez; Σ kalem = bakiye değişmezi korunur. Seçenek 2: kuyruğa yeni bağ sırası (iade geri ödemesi bağı gibi, sıra 1). Seçenek 3: bağ yok (FIFO) —
  §3.3'teki iki bozulma yolu BİLİNEN SINIR olur. Her iki bağlı seçenek TEK BORÇ SIRASI ZİNCİRİ'ne girer (§7).
- **BM-PG-2 (sıra): GÖ kod turunun yeri.** Öneri: TEK BORÇ SIRASI ZİNCİRİ'nin SONUNA (KİLİT → D4a-2 → Ç5-C (+ yeni kart sınırı) → GÖ), Ç5-C'nin ana
  dala girmiş hâlinden. Alternatif (takvim sıkışırsa): GÖ-A (zincir dışı: form, çift yazım / silme / geri alma, mobil, ekstre, yalnız 770.90; bağsız —
  BM-PG-1 seçenek 3) erken + GÖ-B (bağ + gider hesabı) zincirde. Öneri tek tur: GÖ-A'nın bağsız ara hâli müşteriye çıkarsa sonradan düzeltilecek
  veri bırakır.
- **BM-PG-3 (göç):** iki kolon tek göçte (§3.0); numara ana oturumdan.

---

## 7. KOD TURU PAKETLEMESİ

### 7.1 Dosyalar (bugünkü koddan)
| Dosya | Değişiklik | Tek borç sırası / defter zinciri |
|---|---|---|
| server/lib/migrations.mjs | göç (iki kolon) | — |
| server/routes/accounts.mjs | entryInput (gider alanları), POST / PUT / DELETE çifti, requireEntryRight 'expense' dalı, restoreEntry çifti, Değersiz denetimi çifte bir kez, toplu Karşılığını Yaz ucu, openDueItems etiket / avans alanı (S-PG-6), mahsup adayından süzme, ekstre / PDF / Excel satır adı | etiket satırı kuyruk DIŞI (yalnız okur) |
| server/lib/obligation-input.mjs / server/lib/account-lines.mjs | BM-PG-1 seçenek 1: çiftin girdiden çıkması | ZİNCİRDE (tek borç sırası girdisi — kilit paketi de buraya dokundu) |
| server/lib/obligation-queue.mjs | BM-PG-1 seçenek 2'de | ZİNCİRDE |
| server/lib/general-ledger.mjs + server/routes/ledger.mjs (satırlar) | karşılık maddesi türün hesabına (S-PG-1 A) | ZİNCİRDE (defter rotası — D4a-2 ≤K bastırma ile aynı dosya) |
| server/routes/invoices.mjs | Mahsup Et aday listesi (karşılık süzülür) | — |
| server/routes/report-center.mjs | Gider Raporu (S-PG-2 A), Tüm Cari Hareketleri adı | — |
| server/lib/mobile-write.mjs | S-PG-7 A | — |
| server/routes/trash.mjs | çift öğe başlığı | — |
| server/lib/devir/plan.mjs, preflight.mjs | S-PG-9 B bilgi satırı | devir zinciri (D4b/D5 sonrası) |
| client/assets/hof-accounts.js | kutu, Gider Türü, bilgi satırı, varsayılan, karşılık satırı görünümü, "Karşılığını Yaz" | — |
| client/assets/hof-promises.js, hof-alerts.js, hof-overview.js | Karşılığını Yaz düğmesi, zil grubu (S-PG-6), Vade Takip süzgeci + toplu pencere | — |
| client/mobil/app.js | S-PG-7 A | — |
| docs/kilavuz (HTML + PDF — ders 42) | §8 | — |

### 7.2 Ekran senaryosu listesi (yeni e2e `senaryo-gider-odemesi-252` + komşular)
1. Ev sahibi (Diğer) — "− Ödeme" Havale 9.000, kutu + Kira → bakiye 0; Vade Takip / zil 0; Yevmiye B 770 / A 336, B 336 / A 102; Gelir Tablosu +9.000.
2. Aynı caride ikinci ödeme: kutu işaretli ve Kira seçili gelir (hatırlama); kutu kaldırılıp kaydedilince varsayılan kapanır.
3. S-PG-3: 3.000 açık + 12.000 ödeme → bilgi satırı, karşılık 9.000.
4. Düzelt: tutar (S-PG-8), tarih, cari (S54), yol; kutuyu kaldır / sonradan işaretle.
5. Sil → Silinenler'de TEK öğe → Geri Al → iki satır; karşılık satırına doğrudan düzelt / sil 409 iletisi okunur.
6. Kilitli dönem: kilitli tarihli ödeme + kutu → ret (ikisi de yok); toplu Karşılığını Yaz'da kilitli kalem YAZILAMAYANLAR'da.
7. Vade Takip "Verilen Avanslar" süzgeci + "Seçilenlerin Karşılığını Yaz" (3 eski ödeme: biri kısmen faturayla kapanmış — kalan kadar; biri kilitli).
8. Müşteri türünde kutu yok; Çek / Senet seçilince kutu gizli (S-PG-4 A); fatura / iade seçilince gizli.
9. Mobil Ödeme (S-PG-7).
10. Aynı adlı iki cari (Cari No ile); iki şirket (biri kutulu ödeme) — şirket değişince varsayılan karışmaz.
11. Ekstre PDF / Excel / dönemli WhatsApp ekstresi satır adları ve TOPLAM.
12. Ders 57: kutu ve Gider Türü seçicisinin hesaplanmış stili komşusuyla (Kredi Kartına İade kutusu, Ödeme Yolu seçicisi) aynı.
13. İnsan hızı + Tab (ders 12); kayıttan sonra veri tabanı okunur.
Komşu (ders 10; `git grep -ln "Tahsil Edilecek Borç\|Tahsilat alınmadı" -- test` + entries ucu kullanan e2e'ler): senaryo-cari-vade-245, senaryo-pil-karti-245,
senaryo-tyk-tur2a-250, run.mjs (zil), senaryo-211 (yazım düzeni gezintisi), mobil senaryoları, şema kapısı + geri yükleme testleri, devir ön izleme testleri.
"Nasıl bozulur?" listesi (test kuralı): sıra değiştir (önce Alacak Yaz sonra kutulu ödeme; önce kutulu ödeme sonra geriye tarihli fatura), aynı gün Borç Yaz
(S97), sil + aynı adla yeniden aç, iki kişi aynı ödemeyi aynı anda düzeltir (iyimser kilit), eski sürüm (2.5.1) verisinde karşılıksız ödemeler + göç,
yarıda kesilme (çiftin tek işlemi), Değersiz Alacak'lı cari (müşteri — kutu yok; tür sonradan Müşteri'ye çevrilirse çift durur).

### 7.3 Hız bütçesi (ders 47, 53)
- Form açılışı: ek istek YOK (açık "Ödenecek" toplamı carinin zaten okunan görünümünden); bütçe bugünkü Ödeme penceresi.
- Kaydet (POST / PUT / DELETE): iki satır tek işlem; bütçe bugünkü Ödeme yazımı + %10 (temiz 100 bin satırlık veride önce / sonra).
- Toplu Karşılığını Yaz: uygunluk tek toplu okumayla; 200 kalem ≤ 3 sn, olay döngüsü en çok ölçülür; atomik yazım.
- Değişen okuma yolları (ders 53 (a)): cari kartı, Cari Listesi (dönemli), Vade Takip, zil (dues), nakit akışı, Yevmiye / Mizan / Gelir Tablosu, Gider Raporu
  (S-PG-2 A), Tüm Cari Hareketleri, devir ön izlemesi (S-PG-9 B) — önce / sonra aynı kopyayla.
- Ölçüm betiği iskeleti (DOĞRULANMADI §2 için de): ana oturum düzeneği `scratchpad/ana-kabul` (temiz-100k) + her yol için API çağrısı ve Vade Takip /
  zil / cari kartı okuması; disk ≥ 5 GB iken.

### 7.4 Mali müşavir
- P-ek (kısa temas, kâhin bakımından ÖNCE, kodu görmez): kural kitabına yeni olay satırı (C-04 "Gider Ödemesi karşılığı") + S-PG-1'in yanıtına göre gider
  türü → hesap tablosunun mevzuat görüşü (maaş 770 / 760 ayrımı, demirbaşın dışarıda kalması, stopaj notu).
- S (son aday): ekrandan senaryo 1, 3, 6, 7 + Gelir Tablosu / Mizan.

### 7.5 Önerilen sıra
PG soruları kullanıcıya (bu rapor) → yanıtlar → mali müşavir P-ek → KC-35 (cari kâhini 35 — TOPLU; muhasebe kâhini bakımı aynı paket) → GÖ kod turu
(BM-PG-2: zincirin sonunda) → ana oturum yeniden koşu / hız / ekran yürüyüşü → dar kontrol.

---

## 8. KILAVUZ hap bilgisi taslağı (kullanıcıyı ilgilendiren "nasıl yapılır"; sürüm / teknik bilgi yok)

**Faturasız gider ödemesi (kira, maaş vb.) nasıl girilir?**
- Ödediğiniz kişiyi cari olarak izlemeyecekseniz: nakit ödemede Kasa → − Ödeme; bankadan ödemede Banka → + Diğer İşlem → Diğer Gider (Hesap olarak
  "770 Genel Yönetim Giderleri"ni seçin). Her ay tekrarlanan kira için Banka → + Planlı İşlem.
- Kişiyi cari olarak izliyorsanız (ev sahibi, personel): cari kartında − Ödeme'yi açın, Ödeme Yolu'nu seçin, **Gider Ödemesi (Karşılığını da Yaz)**
  kutusunu işaretleyip Gider Türü'nü seçin. Program gideri ve ödemeyi birlikte yazar; cari bakiyesi sıfır kalır. "Bu caride hep işaretli gelsin"
  derseniz sonraki ödemelerde kutu hazır gelir.
- Kutuyu işaretlemeden yapılan ödeme, karşılığında bir borç yoksa "verilen avans" sayılır: cari size borçlu görünür ve Vade Takip'te izlenir. Gider
  olduğunu sonradan fark ederseniz Vade Takip'te o satırda **Karşılığını Yaz**'a basın.
- KDV'li bir faturanız varsa ödemeden önce Fatura → Hizmet ve Gider Alışı ile faturayı girin (KDV indirimi için); sonra ödemeyi faturadan yapın.
- Bu kutu net ödemeyi kaydeder; maaşta SGK / vergi kesintileri ve kirada stopaj için mali müşavirinize danışın.
(Seçeneklere bağlı cümleler — Çek / Senet, mobil, tarih — yanıtlardan sonra kesinleşir.)

---

## 9. KÂHİN BAKIMINA GİRDİ (kodu görmeyen ajana verilecek dil — program dosya / alan adı YOK, ders 5)

Bu bölüm ana oturumun kâhin girdi dosyasına (kararlar özeti) TAŞINACAK metnin taslağıdır; kullanıcı yanıtları gelince "[S-PG-n yanıtı]" yerleri
yanıtın AYNEN metniyle doldurulur. Yanıt gelmeden kâhin bu satırları İKİ DALLI kurar (kural kitabı KG düzeni), seçilmeyen dal kanıt sayılmaz.

### 9.1 Cari kâhini (bakım 35 — TOPLU, POS iadesi dil adımıyla aynı pakette)
- G1. "Gider Ödemesi" işaretli ödeme iki hareket yazar: aynı tarihli bir Alacak (karşılık) ve Ödeme. Karşılık önce, ödeme sonra (aynı günün sırası).
- G2. Karşılık tutarı: [S-PG-3 yanıtı] — A: ödeme − ödeme tarihinde carinin açık "ödenecek" kalemlerinin toplamı (alt sınır 0); B: açık ödenecek kalem varken
  işaret konamaz (karşılık = ödeme).
- G3. Karşılık ve ödemenin karşılık tutarı kadar kısmı hiçbir borç kalemiyle netleşmez, hiçbir kalemi kapatmaz, avans sayılmaz; ödemenin kalan kısmı
  bugünkü bağsız ödeme kuralıyla dağılır. Cari bakiyesine ikisi de bugünkü gibi girer (net etki: kalan kısım kadar).
- G4. Sonuç (açık borcu olmayan caride tam gider ödemesi): bakiye değişmez; Vade Takip / takvim / zil / nakit akışında kalem YOK; gecikmiş borç değişmez.
- G5. Ödeme silinince karşılık da silinir; geri alınınca ikisi birlikte döner; karşılık tek başına silinemez / düzeltilemez (ret).
- G6. Ödeme düzeltmesi: tarih ve cari karşılığa taşınır; tutar değişince [S-PG-8 yanıtı]; işaret kaldırılınca karşılık silinir, ödeme bağsız ödeme olur.
- G7. Sonradan "Karşılığını Yaz": karşılığı girilmemiş verilen avans kaleminin KALAN tutarı kadar karşılık yazılır; tarih [S-PG-5 yanıtı]; kilitli dönem
  davranışı [S-PG-5 yanıtı].
- G8. Kalemin etiketi: [S-PG-6 yanıtı] — A: ödeme rolündeki alacak kalemi "Verilen Avans (Karşılığı Girilmedi)", öbür alacak kalemleri "Tahsil Edilecek
  Borç"; B: bugünkü gibi hepsi "Tahsil Edilecek Borç". Tutar, gün ve durum HER İKİ dalda aynı.
- G9. İşaret yalnız Tedarikçi ve Diğer türlü caride; Çek / Senetle ödemede [S-PG-4 yanıtı]; faturaya ya da iadeye bağlı ödemede yok.
- G10. Mahsup adayı olmaz.
- Senaryo önerileri (kâhin kendi kurar): tam gider ödemesi; açık Alacak Yaz + aşan ödeme; aynı gün Borç Yaz + gider ödemesi (aynı gün netleşme kuralı
  karşılığa dokunmaz); gider ödemesinden SONRA girilen, ödemeden önceye tarihli alış faturası (fatura açık kalır, karşılık kapalı kalır); silme / geri alma;
  düzeltme (tutar, tarih, cari); eski avansa sonradan Karşılığını Yaz (kısmen faturayla kapanmış olanı dahil); kilitli dönem.

### 9.2 Muhasebe kâhini
- M1. Karşılık maddesi: B gider hesabı / A carinin kontrol hesabı; tarih karşılığın tarihi; KDV yok. Gider hesabı [S-PG-1 yanıtı] — A: türün hesabı
  (Kira, Elektrik …, Maaş ve Personel → 770; Reklam, Nakliye → 760), "Diğer Giderler" / türsüz → 770.90; B: her zaman 770.90.
- M2. Ödeme maddesi değişmez (nakit B CH / A 100; havale B CH / A 102.NN; kredi kartı B CH / A 309.NN).
- M3. Gelir Tablosu: 770 / 770.90 → Genel Yönetim Giderleri; 760 → Pazarlama Satış ve Dağıtım Giderleri. Kasa / banka bakiyesi karşılıktan etkilenmez.
- M4. Silinen çiftin iki maddesi de yok sayılır; kilitli dönem dondurması çifte uygulanır (kilitli döneme karşılık yazılmaz, oradan silinmez).
- M5. Devir: ≤K'deki çift arşivde; yeni yıla açık kalem taşımaz.

### 9.3 WhatsApp kâhini
- Kural DEĞİŞMEZ (yeni "kime kaç kez" kuralı yok). Etki yalnız sayıda: karşılığı yazılan avans carinin gecikmiş toplamından düşer → Ödeme Hatırlatma'nın
  tutarı ve "gecikmiş borç yok" elemesi bu yeni sayıyla. Ekstre (statement) iletisinde bakiye karşılıkla birlikte. Kâhinde ayrı senaryo: gecikmiş taksiti olan
  ve ayrıca karşılığı girilmemiş avansı olan cari → Karşılığını Yaz'dan önce / sonra hatırlatma tutarı.
