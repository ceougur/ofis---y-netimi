# DAR KONTROL dk-msuxb — RAPOR (21.12.2026)
Fark: t253-msux-aday (790e876ff) .. t253-msux-aday2 (5726afedd). SÜREN KOŞU: yok.

Farkın asıl işi tutuyor: kilit değişen oturumda Bitir artık hiçbir pencereden durmuyor. Donmuş satırlar, koşu toplamları, yeni yılın açılışı ve Mutabakat 10 kilit dizisinde kâhinle aynı; kilit değişmeden yenileme t253-son-aday ile bayt bayt aynı. Bir kusur kaldı: dondurma oturumda beklediği için (a) kilit ikinci kez değişince bekleyen koşu donmuş kartlarıyla birlikte bırakılıyor ve arşivin ara dönem stok değeri / Bilançosu kalıcı olarak farklı çıkıyor; (b) kilit yeniden konduktan sonraki kart fiyatı, Bitir'e kadar oturumun kilitli yıl raporlarını değiştiriyor.
**HÜKÜM: KARARA AYKIRI ya da GERİLEME bulgusu VAR — 1 bulgu, ORTA. YÜKSEK YOK** (yıl sonu, defter satırları, açılış, KDV ve yeni yıl sayıları doğru).

## BULGU 1 — bekleyen dondurmanın değerleme kartları okunmuyor / bırakılıyor (yorum 1 ve 3)
Sınıf: KARARA AYKIRI (C ve F1) ve GERİLEME (790e876ff'te aynı adımlar kâhinle birebir). Önem: ORTA.
Karar C, AYNEN: "kilitli yılın değerlemesi kilit anında DONDURULUR (ürün başına birim maliyet / dayanak saklanır) — kart düzeltmesi kilitli yılı değiştirmez". Karar F1, AYNEN: "Sonuç: devirden önce aynı adımları yapan çalışma yılında arka planda biten dondurmayla aynı defter, aynı değerleme kartları (C)."
Yer: server/lib/ledger-snapshots.mjs:632 (lockChanged: `if (pending) abandon(pending)`), :1348 (frozenValuationCards yalnız `state = 'done'` koşuları okur); server/routes/ledger.mjs:535 (canWrite — oturumda arka plan yazımı yok), :871 (kilit isteği).
Betik: docs/kanit/2026-12-21/dk-msuxb/a1-kilit-dizileri.mjs. Çıktılar: a1-ayay-utc / -istanbul / -790e876ff.txt, a1-diziler-utc / -istanbul / -790e876ff.txt. İki saat diliminde aynı. Veri: alışı olmayan ürün, 10 adet, kart alış fiyatı 100.

| Adımlar | Okunan yer | Kâhin | 790e876ff | aday2 |
|---|---|---|---|---|
| 1a. Kilit 31.10 → Kasım gideri → kilit 30.11 → 15.12 alışı 2 × 150 → kilit 31.12 → Bitir | ARŞİV, 30.11 Bilanço aktifi | 5.949,00 | 5.949,00 | **6.449,00** |
| aynı | ARŞİV, 30.11 stok değeri | 1.300,00 | 1.300,00 | **1.800,00** |
| 1a'. Kilit 29.12 → düzelt → 31.12 → kart fiyatı 150 → kilit 30.12 → gider → 31.12 → Bitir | ARŞİV, 30.12 Bilanço aktifi | 7.489,00 | 7.489,00 | **7.989,00** |
| 1b. Kilit 29.12 → düzelt → 31.12 → kart fiyatı 150 | OTURUM, 31.12 Bilanço aktifi | 7.464,00 | 7.464,00 | **7.964,00** |
| aynı | OTURUM, Gelir Tablosu faaliyet kârı | 2.464,00 | 2.464,00 | **2.964,00** |

- 1a kalıcı: fark arşivde durur. Elle kart düzeltmesi gerekmez; alış hareketi kartın fiyatını kendisi günceller (stock.mjs:490). Veri tabanı: kâhinin koşuları 3 (→ 30.11, kart 100) ve 4 (→ 31.12, kart 150) tamam; oturumda 3 "abandoned", 4 bütün aralığı (31.10 → 31.12) 150 ile tutuyor.
- 1b geçici: Bitir'den sonra arşiv ve yeni yıl kâhinle aynı.
- Görülmesi için: alışı / dönem başı stoku olmayan ürün (değer karttan) + kart fiyatının değişmesi; 1a için ayrıca kilidin oturumda en az iki kez ileri / geri alınması. Kart fiyatı değişmeyen dizilerde fark yok.
- Kilit hiç değişmezse (yalnız kart 150) üç kodda da oturum ve arşiv 7.264,00; doğru.
- Kök neden: kartlar kilit anında donuyor ama okuyucu yalnız tamamlanmış koşuya bakıyor; oturumda koşu Bitir'e kadar tamamlanmıyor, ikinci kilit değişikliği de onu tamamlamadan bırakıyor.
- En küçük düzeltme (ayrı kopyada denendi, a1-oneri-denemesi-utc.txt; üç dizide de fark 0): routes/ledger.mjs:871 PUT period-lock'ta `lockChanged({ …, sync: oturum === true })` — oturumda dondurma kilitle aynı işlemde biter; finishPendingSync yedek kalır. BEDELİ: büyük şirkette kilit isteği dondurma süresince bekler ve ana iş parçacığını tutar (denenen en büyük dönem 5.014 satır; 100 binlik veride ölçülmedi); birim testinin "dondurma BEKLİYOR" ön koşulu değişir; dondurma relockCards'tan önce koşar (fiş yolundaki sıranın aynısı; iadeli kartla ayrıca denenmeli). Yalnız 1b için seçenek: okuyucunun bekleyen koşunun kartlarını da kapsam sayması; 1a'yı kapatmaz.

## KULLANICIYA SORULMALI
Kural sorusu yok (C ve F1 açık). Kapsam kararı istenirse: (A) düzelt — ÖNERİ; bu veride arşiv 30.11 = 5.949,00. (B) Uç durum böyle kalsın (BİLİNEN SINIR olarak yazılır) — arşiv 30.11 = 6.449,00; yıl sonu ve açılış yine doğru.

## NE ARA
- (a) yorum 1–6: DENENDİ — a1 (8 + 2 dizi), a2 (ikinci yıl, büyük dönem), b1, b2, b3, c1, d1, d2, e1.
- (b) kilit isteğiyle aynı anda iki Bitir: DENENDİ (b1-A) — biri 200, öbürü 409 "zaten bitiriliyor"; sonuç doğru.
- (b) Bitir sürerken oturum adresi: DENENDİ (b1-A) — okuma ve yazma 404; satır sızmadı.
- (b) Bitir ortasında süreç ölümü (SIGKILL): DENENDİ (b2) — yenileme farkı, plan ve yeni yıl aşamalarında canlı ve arşiv önceki hâlinde; takasın son adımında yenilenmiş çift; sonra yeni yenileme tamam.
- (b) kilit değiştikten sonra Vazgeç: DENENDİ (b1-B) — arşiv bayt bayt aynı, bakiye 700.
- (b) 001'de yenileme + yeniden başlatma, iki kez, ikisinde kilit: DENENDİ (b2) — 900, sonra 950; Mutabakat temiz.
- (b) arka arkaya üç yenileme, üçünde kilit: DENENDİ (b1-B) — açılış ve arşivin donmuş defteri kâhinle aynı.
- (c) kilit değişmeden eski ↔ yeni: DENENDİ (c1; kilitsiz ve 30.11 kilitli dosya) — açılış, arşiv, oturum ve arşiv raporları, denetim izi sayıları BAYT BAYT AYNI. 31.12'de kilitli dosyada kilit değişmeden kayıt düzeltilemez (betiğin o kolu 409 ile durdu, c1-utc.txt); yerine yalnız kart fiyatı değiştirildi, üç kodda aynı (a2-utc.txt).
- (d) iletiler yan yana: DENENDİ (d1-utc.txt, d2-utc.txt, b1-utc.txt, b2-utc.txt) — Türkçe, uygulanabilir, iç kod yok.

## BAŞ MİMAR YORUMLARI
1. Dondurmayı Bitir tamamlar — KISMEN doğru. Satırlar, toplamlar, kaynak izi ve Mutabakat aynı (geri-ileri tekrarları, başa kadar geri, başka güne, K'den sonrasına, aynı gün yinele, 5.014 satırlık dönem, ikinci yıl, 2.4.9 → 2.5.1 dosyası). Değerleme kartları iddiası kilit birden çok kez değişince tutmuyor (BULGU 1a).
2. Kilit değişmediyse önceki gibi — DOĞRU; bekleyen koşu yokken kaynağın koşuları ve izi t253-son-aday ile aynı.
3. Bekleyen koşuyla oturum — KISMEN. Koşu beklerken fatura, tahsilat, KDV mahsubunu geri alma ve yeniden yazma, kilidi yeniden değiştirme, Mizan ve Mutabakat 200; o dizide ekran sayıları, açılış ve arşiv kâhinle aynı (b3, iki saat dilimi). "Sayılar aynı" iddiası kart fiyatı değişince tutmuyor (BULGU 1b).
4. Durma yolları — DOĞRU. KDV mahsubu yokken durdu, oturum açıldı, kilit geri → mahsup → kilit → Bitir tamam, açılış kâhinle aynı. Disk dolu ve beklenmeyen hata (enjekte): neden doğru cümleyle, canlı aynı, koşu bekliyor, ikinci Bitir tamam.
5. Kilit reddi — DOĞRU. Tek ve iki fiş; hedef düzelttiği günden önce, düzelttiği gün, kaldırma; kilit zaten o gündeyken; ikinci yılın devir tabanı. Çalışma yılı iletileri, kilit kartı, Kural Farkı ve ön denetim dökümü t253-son-aday ile bayt bayt aynı. Fişin gününe kilit → 31.12 kaydı → Bitir sonucu kâhinle aynı.
6. Nereye ve ekran — DOĞRU. Gerçek fişli dosyada ret kartı dört alan + numaralı üç adım; Nereye klavyeyle (odak + Enter) oturumun kartını açtı; kabulde pencere kapandı; Bitir onayı kilit geri konmadan hatırlatıyor, konunca hatırlatmıyor; 390 px'te yatay taşma yok; sayfa hatası yok. Numara kuralı yalnız ileti kartındaki listeye etkili; sihirbazın adım çubuğu ayrı sınıfta (kaynaktan okundu).

## DOĞRULANMADI
- Önerilen düzeltmenin 100 binlik veride kilit isteğini ne kadar beklettiği.

## DENENMEYEN
- Gerçek disk dolması (yalnız hata enjekte edildi); Windows.
- İki etkin fişte ret yolunun baştan sona yürütülmesi: ikinci fiş programın fiş hizmetiyle yazıldı, yalnız iletiler okundu.
- İkinci yılda etkin fişle yenileme; oturumda bekleyen POS varken yeniden kilitleme.
- b1, b2, c, d betikleri yalnız UTC'de (ekran yalnız İstanbul); bulgunun betiği iki dilimde.

## SONRAKİ SÜRÜME
- Oturumda kilidi K'den sonraki güne (02.01.2027) almak yeni yılın kilidine taşınmıyor (kâhinde 02.01.2027, oturumda 31.12.2026); 790e876ff'te de aynı, bu farkın konusu değil.
- Kilit penceresinde ret kartı 1366 px'te dar sütunda uzuyor, "Kilitle" düğmesi için kaydırmak gerekiyor; reddedilen gün yerine şimdiki kilit alana geri yazılıyor (görünüm).

## Okunan dosyalar
CLAUDE.md, docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md, dk-msuxb-istem.txt, dk-msuxb-girdi.md; fark (server, client ve test/msux-oturum-kilidi-253.test.mjs tamamı; test/e2e/senaryo-msux-253.mjs kısmen); server/lib: ledger-snapshots, ledger-freeze-worker, stock-valuation, lock-guide, devir/devir-worker, devir/renew, devir/apply, devir/preflight (kısmen); server/routes: ledger, devir, financial-statements, stock (kısmen); server/app.mjs (kısmen); client/assets/hof-devir.js ve .css (kısmen); test/fixtures: d4c2-yenile-ortak, devir-d4b1 / d4b2 / d4c1-ortak; test/helpers, test/banka-210-ortak (kısmen).
