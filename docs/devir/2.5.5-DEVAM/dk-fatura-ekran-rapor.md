YÜKSEK / ORTA bulgu VAR — 1 YÜKSEK (kilitli ayda cari türü), 2 ORTA (gün dönümünde pencerenin günü; Yevmiye PDF'inde dönem yazısı kesik), 3 DÜŞÜK.

İncelenen: t255-birlesim-4 (53343c969); önceki kod t255-birlesim-3 (7e184a2b3). Betikler ve çıktılar: /root/destek-ortam/dk-fatura-ekran/b/*.mjs ve *.log; görüntü, PDF, Excel: …/ekran/yeni/.

## Bulgular

**B1 — YÜKSEK (S-MMI-1; eski karar A3'e aykırı): iptal edilmiş faturası olan carinin türü, kilitli aya rağmen değişiyor.**
- Adım: 10.02 satış 5.000 + KDV → 05.03 İptal Et → Dönem Kilidi 28.02 → Cari › Düzenle, tür Müşteri → Tedarikçi.
- Yeni: 200. 05.03 mizanı 120 6.000 / 320 −6.000 (olması gereken 0 / 0); 28.02'de 120 6.000. İkinci örnekte Bilanço'da Ticari Alacaklar 7.200, Ticari Borçlar 6.000 (olması gereken 1.200 / 0). Yevmiye'de asıl kayıt 120'de, ters kayıt 320'de. Mutabakat Testi 'Kural Değişikliği Farkı 6.000' uyarısına düşer.
- Önceki kod: 200, ama defterde iptalin izi olmadığı için 120 1.200, 320 yok, Mutabakat temiz. İptalsiz kontrol carisi iki kodda da 409 period-locked.
- Kök: server/routes/accounts.mjs:1121 `movedThrough` yalnız account_entries ve plans okur; iptalde faturanın cari satırı silinir, defter maddesi kalır.
- Düzeltme: aynı EXISTS'e `invoices WHERE account_id = ?1 AND cancel_date <> '' AND issue_date <= ?2` kolu.
- Betik: b/a2.mjs (eski ↔ yeni), b/a4.mjs (en küçük örnek).

**B2 — ORTA (E1, gün dönümü): pencerede yazan gün ile yazılan gün farklı.**
- Adım: fatura kartı 05.03 23:50'de açık bırakılır, 06.03 08:30'da İptal Et'e basılır.
- Pencere: '05.03.2026 tarihiyle ters kayıt yazılır'; veri tabanı cancel_date 2026-03-06, kart 'ters kayıt 06.03.2026'. Ay sonunda ay da yanlış yazar. Önceki kodda cümle yoktu.
- Kök: cümle kart açılırken gelir (server/routes/invoices.mjs:1582); pencere eldeki bayat belgeyi kullanır (client/assets/hof-invoices.js:3080, 3107).
- Düzeltme: iki pencere açılmadan önce belge yeniden okunur.
- Betik: b/e1.mjs; görüntü gun-donumu-pencere.png.

**B3 — ORTA (E3, PDF = ekran): Yevmiye PDF'inde KDV dönemi kesik.**
- Ekran ve Excel '191 (KDV İndirim Dönemi: Nisan 2026)'; Yevmiye PDF'i '191 (KDV / İndirim / Dönemi: / Nisan…': yıl hiçbir dönemde okunmaz (Nisan 2026, Ağustos 2027, Şubat 2027 denendi). Büyük Defter PDF'i tam yazar.
- Kök: Hesap sütunu dar, hücre dört satırda kesiliyor; metin server/routes/reports-defter.mjs:163.
- Düzeltme: PDF'te kısa yazı ('191 (KDV 04.2026)') ya da sütuna genişlik. Betik: b/e1.mjs, b/e3.mjs; yevmiye.pdf, yevmiye-191.pdf.

**D1 — DÜŞÜK (E2):** 28.12 faturası, Aralık mahsubu yapılmış, 03.01: Sil 'İptal Et'i kullanın … ters kayıt iptal gününe yazılır' der; İptal Et ise 409 verir ve gün 31.12'dir. İptalin iletisi doğru yolu söylediği için çıkmaz değil. invoices.mjs:4764. Betik b/a3.mjs.
**D2 — DÜŞÜK (E1):** Aralık'tan sonra Ocak da mahsup edilmişse iptalin iletisi yalnız Aralık'ı geri almayı söyler; o adım 409 'Önce sonraki ayın (Ocak 2027) mahsubunu geri alın' der, onu izleyince yol sonuç verir. invoices.mjs:4010. Betik b/a1.mjs.
**D3 — DÜŞÜK (E3):** Gelir Tablosu ve Büyük Defter'de 770.90'ın adı 'Sınıflandırılmamış Kasa / Banka Giderleri'; artık türü boş fatura kalemi de orada. Dipnot doğru. financial-statements.mjs:45.

## İddialar
- E1: gün dönümünde ÇÜRÜDÜ (B2). Geçen yıl (2024, 2025, 28.12.2026), bugün, e-Belge ve iki pencere doğru; personel 403, taslakta cümle yok; reddedilen iptalde veri değişmedi. İleri tarihli fatura kaydedilemiyor (400).
- E2: TUTTU, D1 dışında. Dört neden metni kartta okundu; toplu iptal ve silme belge başına doğru; Silinenler'den dönen belge cancel_date '' ile etkisiz, yeniden silinebilir.
- E3: B3 ve D3 dışında TUTTU. KDV Özeti, Stopaj ve Tevkifat, Gider Raporu ekran = PDF = Excel; TOPLAM = satırlar; boş, tek kayıt, kısmi ay ve geçmiş yıl denendi; Kayda Git faturayı açar; 390 pikselde taşma yok. Gelir Tablosu, Bilanço ve Mizan'ın ekranı ile Gelir Tablosu PDF'i okundu.
- E4: TUTTU (düzenle, taslak, kopya, iade, tekrarlayan; stoklu kalemde kutu yok). Tek fark stok satırının iç bağ kimliği; taslakta API ile eksik yollanmış ödeme alanı tamamlandı.
- E5: TUTTU. Cari ekstresi, Kasa, stok kartı yerinde; admin'in faturasını düzenleyen kullanıcı ve anı doğru; ikinci tarayıcının listesi 1.200 → 1.800 yenilendi.
- E6: TUTTU. e-Arşiv, e-SMM, Hata, belirsiz, yarıda kalan (EDM iptal etti, program yazamadı, 9 gün sonra tamamlandı), 8 gün; kutular boş gelir. Geçen yılın belgesinde tamamlanma günü 31.12'ye çekilir (S-255-1).
- E7: TUTTU. İşlem Kartı 'İptal Edildi' ve boş etki, banka satırı yok, Yevmiye'de masraf gününde iki madde, 191 / 320 / 770 net 0.
- E8: TUTTU ekrandan (250 → 900 → 250 → 1.234,56 → 250 → dokunmadan → 900): vade ve not döndü, artan son takside, kart = fatura. Kartın iadeyle küçülmesi ve planın formda değişmesi ekrandan denenmedi.
- T1 (okuyarak; mutasyon koşulmadı): `senaryo-fatura-iptal-255` günü hep kartın açıldığı günde okur → B2'yi, PDF'e bakmadığı için B3'ü geçirir. Hiçbiri iptalden sonra kilit + tür değişikliğini denemez → B1. `gider-turu-255` ekranı kaynaktan düzenli ifadeyle okur; seçeneğin görünmemesini yakalamaz. G3-6 iadeyle küçülmüş kartı ve formda değişmiş planı denemez.

## Karar çelişkisi
B1 dışında çelişki bulunmadı. docs/BANKA-MODULU-PLAN.md:1560 (A3) AYNEN: "Kilitli dönemde **herhangi bir** `account_entries` satırı olan cari silinemez, geri yüklenmez, türü değiştirilemez (nedenli 409)." İptalli faturanın artık satırı yok ama defterde maddesi var; kararın amacı (kilitli dönemin 120 / 320 sınıfı kaymasın) deliniyor. S-MMI-4, C7B-FATURA-TASARIM B-1'in ertelediği iştir, uyumlu.

KULLANICIYA SORULMALI: yok.
SONRAKİ SÜRÜME: aynı günün Yevmiye sırası düzenlenen faturanın peşin satırında hâlâ değişiyor (yazım sırası; önceki kodda da). Toplu İptal penceresi ters kaydı, Toplu Sil penceresi iki yeni nedeni saymıyor (sonuç bildirimi doğru). KDV Özeti'nde TOPLAM Belge sayısı iptali ikinci belge sayar.
DOĞRULANMADI: telefonda Yevmiye tablosu bir görüntüde boş çıktı; iki kodda ayrı koşuda yinelenmedi (12 satır da göründü, b/e5.mjs) → bulgu değil.
DENENMEYEN: 2.5.4 ile devredilmiş dosya (yalnız 2.5.4 ile yazılmış, devirsiz dosya denendi), eşli telefonun mobil özeti, e-Fatura onay kutuları, gelen e-Fatura'dan taslak, dövizli belge, hız.
