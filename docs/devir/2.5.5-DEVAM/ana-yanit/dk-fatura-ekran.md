<!-- dk-fatura-ekran ajanının ana oturuma gönderdiği son ileti, AYNEN (2026-12-24T14:04:22 UTC) -->

**YÜKSEK / ORTA bulgu VAR: 1 YÜKSEK, 2 ORTA, 3 DÜŞÜK.** İncelenen t255-birlesim-4 (53343c969), önceki kod t255-birlesim-3 (7e184a2b3).

**B1 — YÜKSEK (S-MMI-1): iptal edilmiş faturası olan carinin türü kilitli aya rağmen değişiyor.**
- Adım: 10.02 satış 5.000 + KDV → 05.03 İptal Et → Dönem Kilidi 28.02 → tür Müşteri'den Tedarikçi'ye: yanıt 200.
- Yeni: 05.03 mizanı 120 6.000 / 320 −6.000 (olması gereken 0 / 0). İkinci bir satış faturası olan örnekte Bilanço 7.200 / 6.000 gösteriyor (olması gereken 1.200 / 0). Mutabakat Testi uyarıya düşüyor.
- Önceki kod: tür değişse de defter ve Mutabakat temiz. İptalsiz kontrol carisi yeni kodda 409 aldı.
- Kök: server/routes/accounts.mjs:1121 `movedThrough` faturalara bakmıyor. Öneri: `invoices … cancel_date <> '' AND issue_date <= ?2` kolu eklensin.
- Betik: b/a2.mjs, b/a4.mjs.

**B2 — ORTA (E1, gün dönümü): pencerede yazan gün ile yazılan gün farklı.**
- Kart 05.03 23:50'de açıldı, 06.03 08:30'da İptal Et'e basıldı. Pencere '05.03.2026 tarihiyle ters kayıt yazılır' dedi, yazılan gün 06.03.
- Kök: invoices.mjs:1582, hof-invoices.js:3080 ve 3107 (pencere eski belgeyi kullanıyor). Öneri: pencere açılmadan belge yeniden okunsun. Betik: b/e1.mjs.

**B3 — ORTA (E3): Yevmiye PDF'inde '191 (KDV İndirim Dönemi: Nisan…' kesiliyor, yıl okunmuyor.**
- Ekran, Excel ve Büyük Defter PDF'i tam. Metin reports-defter.mjs:163. Öneri: PDF'te kısa yazı ya da geniş sütun. Betik: b/e1.mjs, b/e3.mjs.

**DÜŞÜK**
- D1: Aralık mahsubu yapılmışken Sil 'İptal Et'i kullanın, ters kayıt iptal gününe yazılır' diyor; İptal Et ise 409 veriyor ve gün 31.12.
- D2: Ocak da mahsup edilmişse iptal iletisi yalnız Aralık'ı geri almayı söylüyor; önce Ocak gerekiyor. O adımın iletisi bunu söylüyor, yol sonuç veriyor.
- D3: 770.90'ın adı 'Sınıflandırılmamış Kasa / Banka Giderleri', oysa artık fatura kalemi de orada.

**İddialar**
- E1 gün dönümünde çürüdü (B2), kalanı tuttu.
- E2 tuttu (D1 dışında).
- E3 tuttu (B3 ve D3 dışında).
- E4, E5, E6, E7 tuttu. E6'da geçen yılın belgesinde gün 31.12'ye çekiliyor (S-255-1).
- E8 ekrandan tuttu; iadeyle küçülmüş kart ve formda değişmiş plan denenmedi.
- T1 (okuyarak, mutasyon koşulmadı): paketin testleri B1, B2 ve B3'ü geçirir. `gider-turu-255` ekranı kaynaktan okuyor. G3-6 iadeyle küçülmüş kartı ve değişmiş planı denemiyor.

**Karar çelişkisi:** yalnız B1. docs/BANKA-MODULU-PLAN.md:1560 (A3) AYNEN: "Kilitli dönemde **herhangi bir** `account_entries` satırı olan cari silinemez, geri yüklenmez, türü değiştirilemez (nedenli 409)."

**KULLANICIYA SORULMALI:** yok.

**SONRAKİ SÜRÜME**
- Düzenlenen faturanın peşin satırı Yevmiye'de gün içinde yer değiştiriyor; önceki kodda da böyle olduğu yalnız koddan okundu, koşulmadı.
- Toplu İptal penceresi ters kaydı, Toplu Sil penceresi iki yeni nedeni yazmıyor.
- KDV Özeti'nin TOPLAM Belge sayısı iptali ikinci belge sayıyor.

**DOĞRULANMADI:** telefonda Yevmiye tablosu bir görüntüde boş çıktı; iki kodda da yinelenmedi.

**DENENMEYEN:** 2.5.4 ile devredilmiş dosya (yalnız 2.5.4 ile yazılmış devirsiz dosya denendi), eşli telefonun mobil özeti, e-Fatura onay kutuları, gelen e-Fatura'dan taslak, dövizli belge, hız.

Açık koşum yok. Rapor /home/user/ofis---y-netimi/.claude/worktrees/agent-a04ea1f6e1233622d/docs/devir/2.5.5-DEVAM/dk-fatura-ekran-rapor.md içinde; betik, çıktı ve görüntüler /root/destek-ortam/dk-fatura-ekran altında. Eski kod kopyası `/root/destek-ortam/dk-fatura-ekran/eski` git worktree olarak duruyor, silmedim. Yedek dalı claude/ajan-255-dk-fatura-ekran, ucu 98f8de581.

Son okuma: Yük 4,72 / 4 çekirdek, bellek boş 0 GB (kullanılabilir 13 GB), disk boş 8,2 GB.
