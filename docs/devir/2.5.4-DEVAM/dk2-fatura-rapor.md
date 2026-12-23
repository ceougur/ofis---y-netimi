HÜKÜM: GERİLEME / KARARA AYKIRI bulgu VAR — B1, B2 (kabul → ret, seyrek, para sayısı bozmaz) ve B3 (DÜŞÜK, yalnız API'den). Öbür yollarda gerileme bulunmadı.

Taban: yeni = t254-son3 (7b69ed95c), eski = t254-son1 (5671a9c67), 2.5.3 = /root/destek-ortam/ana-yk/son3. Betikler dk2-fatura-betik/ (koşucu uc.sh, ekran.sh, mutant.sh); ham çıktı /root/destek-ortam/dk2-fatura/*.txt, ekran görüntüleri ekran-yeni/ ve ekran-eski/.

## Bulgular
**B1 — YÜKSEK (tanımdaki "kabul / ret farkı"; seyrek).** Çek kartında vadesi fatura tarihinden önceye düzeltilmiş çekin faturası değiştirilmeden kaydedilemiyor. Aykırı: iddia (1) ve prensip §2 2b (dokunmadan kaydet).
- Adım: satış 05.10, faturayla alınan çek 400 TL, vade 15.12 → çek kartında vade 03.10 (200, kabul edilir) → Faturayı Düzenle → Kaydet.
- 2.5.3 ve eski: 200, ama vade sessizce 15.12'ye döner. Yeni: 400 `cheque-due-before-issue` "1. evrakın vadesi (03.10.2026) fatura tarihinden (05.10.2026) önce olamaz."
- Faturada yalnız not düzeltmek isteyen kullanıcı da vadeyi ya da fatura tarihini değiştirmeden çıkamaz. Verilen çekte de aynı (a2b X3). Ekranda da üretildi (u-ekran U8).
- Yer: server/routes/invoices.mjs:2183, server/routes/cheques.mjs:1137. En küçük düzeltme: evrak kimliğiyle eşleşen ve vadesi kayıttakiyle aynı kalan çekte, fatura tarihi de değişmediyse iki denetim atlanır.

**B2 — YÜKSEK (aynı tanım; daha da seyrek).** Çek kartında no'su ya da bankası "Yine de Kaydet" onayıyla başka çekle aynı yapılmış çekin faturası kaydedilemiyor. Aykırı: iddia (1), prensip §2 2b.
- Adım: çek kartında No A2 → ORTAK (409 → Yine de Kaydet → 200) → Faturayı Düzenle → Kaydet.
- 2.5.3 ve eski: 200, ama no sessizce A2'ye döner. Yeni: 409 `cheque-duplicate` "Çek No ORTAK (X Bank) zaten kayıtlı."; fatura formunda "Yine de" yolu yok.
- Hafifleten: aynı ret 2.5.3'te de var, eğer çift no'lu evrak sonradan Çek / Senet'ten girilmişse (a2b X1: üç sürümde 409). Fark, reddin yeni bir sırayı da kapsaması.
- Yer: server/routes/cheques.mjs:1138. En küçük düzeltme: `previous` varsa ve tür, no, banka değişmediyse `assertUnique` atlanır (X1'i de kapatır).

**B3 — DÜŞÜK (yalnız API; ekran bu gövdeyi göndermez, banka kutusu kapalıyken yollanmaz: hof-bank.js attachChequePicker).** Verilen çekte aynı hesapla birlikte `bank` metni gönderilirse banka adı hesaptan ayrışır. Aykırı: iddia (6).
- `PUT /cheques/:id { bank: "", bankAccountId: <aynı> }` → 2.5.3 ve eski "Ziraat Bankası · A", yeni "" ; `bank: "Elle"` → yeni "Elle" (g-kart).
- Yer: server/routes/cheques.mjs:470. En küçük düzeltme: hesabı değişmeyen çekte `bank` kayıttaki değerden alınır.

## İddialar
1. B1 ve B2 dışında doğru: 1–3 evrak, aynı tutar / boş no, silme, ters sıra, no takası, çek ↔ senet ve geri dönüş, üç kez düzelt → kaydet, boşaltılan alan (a-cek A3–A5, u-ekran U2, U3, U5).
2. Doğru: 'Kapatılacak Fatura' çeki forma girmedi, satırı ve olay bağı aynı (A6); ciro dokunmadan kaydette 0 fark (d-dokunma 10).
3. Doğru (b-stok B1–B3): eski alışta 50 → 52 yazılınca kart 60 kaldı (2.5.3: 52). Sınır: 0,005 TL'den küçük farklı fiyatlar aynı sayılır (S2).
4. Doğru (B5): dokunmadan kaydette 20 / 20 / 3 kaldı (2.5.3: 30 / 30 / 5); ürünü değişen kalem yeni ürünün fiyatını aldı.
5. Doğru: havale, kredi kartı ve POS'ta dokunmadan kayıt 0 fark; tutar ve tarih değişince ret cümleleri geldi; yeni satırda pasif hesap 400 (c-hesap C2–C4). Pasif POS'tan etkin POS'a geçiş ekrandan kaydedildi (U7).
6. B3 dışında doğru: evrak kimliği payment_json'a yazılmıyor; iptal sonrası evrak 0, cari farkı 0; Kes, Sonra Gönder → Müşteri Fişi'nde "(gönderilecek)" numaraya döndü (e-belge E1); tahsilde / ciro / karşılıksız ve Dönem Kilidi retleri aynı (f-yol).
7. Doğru: 15 faturanın hepsi kaydedildi; cari satır toplamları, Kasa (500.000), banka (100.230,00) önce = sonra; Mutabakat Testi temiz. Bütün tablolarda tek fark, çek kartı düzeltilmiş faturada cari hareketinin metni ve payment_json kopyası. Kalemlerin maliyet toplamı 553 → 553 (2.5.3: 553 → 719,67).

## Karar çelişkisi
Bulunmadı. Bakılan: GECMIS-KARARLAR, DURUM-VE-DEVAM, 2.* iş listeleri (2.5.4 hariç), BANKA-MODULU-PLAN, docs/fatura, ERP-YOL-HARITASI (anahtar sözcük taraması, baştan sona okuma değil). S236, S5, DURUM-VE-DEVAM:1923 ve 2.2.0:33 ile uyumlu.

## KULLANICIYA SORULMALI
Yok. (Para / kapama kuralı gerektiren bulgu yok.)

## SONRAKİ SÜRÜME
- S1 (eski hata, etkisi büyük olabilir; ana oturum önceliğine baksın): vergi no'su olmayan carili faturada Düzenle ile cari değiştirilince belgenin alıcı bilgisi (party_json) ESKİ carinin adıyla kalıyor; invoices.mjs:1904 ve :2001. Yeni ve eski kodda okundu; 2.5.3'te yalnız çekin keşidecisinin eski adla kaldığı görüldü; ekrandan denenmedi.
- S2: birim fiyatı kuruşun altında olan üründe eski alışın düzeltilmesi son alışın fiyatını eziyor (0,015 → 0,011; 2.5.3'te de aynı).
- S3 (testin dişi): duzenle-korunur-254 testinde üç yanlış kod da 6 / 6 geçti: evrakı kimlik yerine sırayla eşlemek, muafiyeti yalnız pasif hesaba vermek (işareti kaldırılmış hesap dışarıda), kart fiyatı eşiğini 0,005 yerine 5 TL yapmak. Eksik adımlar: evrak silme / sıra değiştirme, işareti kaldırılmış hesap, yakın fiyatlı iki alış.

## DOĞRULANMADI
Yok.

## DENENMEYEN
e-Belge'nin EDM'ye gerçekten gönderilmesi ve ret sonrası düzenleme; gerçek taslak (F2'de istek taslak yerine kaydedildi) ve Kes yolu; fatura silme / geri yükleme; yetkisi dar kullanıcı; kilitli yılın değerlemesi (S236) sayıyla; Stok Hareket Özeti, kârlılık raporu ve Ana Defter ekranları (yalnız Mutabakat Testi ve kalem maliyeti okundu); etkin tek hesap kalmışken kredi kartı; Windows; üç yanlış kodun ekran senaryosunda yakalanıp yakalanmadığı; ekranda 2.5.3 (yalnız yeni ve eski).
