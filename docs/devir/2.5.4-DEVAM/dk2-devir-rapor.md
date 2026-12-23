GERİLEME / KARARA AYKIRI bulgu: bu farkın getirdiği YOK. AMA 2.5.4'ün getirdiği, bu farktan ÖNCE de var olan (eski = yeni) 1 ORTA bulgu VAR (B-1): 2.5.3 doğru, 2.5.4 yanlış.

## B-1 — ORTA (sürüm gerilemesi, farkın dışında): iki Şüpheliye Al kaydı olan müşteride TEK devirden sonra Gecikmiş 150 yerine 0
Aykırı olduğu karar: S-KD3-3 = a "devirli dosyanın borç sırası devirsiz dosyanınkiyle AYNIDIR"; iddia (1)'in "şüphelinin payı devredilmemiş dosyadaki gibi olur" cümlesi bu sınıfta tutmuyor.
Adımlar: 01.10.2026 satış faturası 400 (vade 10.06.2028) → 10.10 Şüpheliye Al 400 → 01.11 satış faturası 300 (vade 10.01.2027) → 10.12 Şüpheliye Al 150 → 31.12.2026 devri → 20.01.2027 cari kartı.
| | devredilmemiş | 2.5.3 | eski (t254-son1) | yeni (t254-son3) |
|---|---|---|---|---|
| Gecikmiş | 150 | 150 | **0** | **0** |
| Takvim / Vade Takip | 10.01.2027 150 | 10.01.2027 150 | takvim boş, Vade Takip 10.06.2028 150 | takvim boş, Vade Takip 10.06.2028 150 |
Bakiye 700, Şüpheli 550, 120 / 128, Alacak Yaşlandırma ve Mutabakat dördünde aynı. İlk borç Borç Yaz ya da kart olunca ve ikinci devirde de aynı (N_ikiYil* hücreleri: 20.02.2028'de 150 / 150 / 0 / 0). Rastgele seride 118 müşteriden 2'si (tohum 3 Cari 006: 150 → 0; tohum 4 Cari 013: 400 → 100).
Kök (koddan okundu, onarımla sınanmadı): server/lib/obligation-queue.mjs:1712 holdDoubtful, kayıt gününden sonra doğan borcu ilk geçişte atlar (item.born > record.date); devirden sonra her kalemin doğumu devrin günüdür (:923). 2.5.4 fatura payını
kalemiyle birleştirince (:232 joinInvoiceShares) ilk kaydın 400'ü vadesi önce gelen 300'lük faturanın tamamını tutar. En küçük öneri: devirden gelen kayıt önce KENDİ paylarının (satır kimliğindeki kayıt + kalem) durduğu kalemi tutsun, artanı bugünkü sırayla.
Bilinen sınırlardaki cümle (docs/2.5.4-DEGISIKLIKLER.md:137) yalnız "bağlı tahsilat öbür kaydı düşürebilir" der; burada tahsilat yok, Gecikmiş yanlış.
Betik: dk2-devir-betik/seri.mjs --ozel 1 --yalniz N_ --devir 0|2 --kod yeni|son3|eski.

## İddialar
1. DOĞRU (B-1 sınıfı dışında). 4 tohum × 25 müşteri iki devir + 18 müşteri üç devir + 34 elle hücre: tutar, sıra, kart, 120 / 128'de "ikiz = eski, yeni farklı" yok. Elle hücrelerde eski 128 = 6.380 ↔ ikiz ve yeni 6.230 (düzeldi).
   Tek "ikiz = eski, yeni farklı" sayı tohum 6 Cari 008'in gecikmiş kalem ADEDİ (5 / 5 / 6; 2.5.3 de 6): kısmen şüpheli Borç Yaz iki satır; eskide kartın 1. taksiti yanlış kapandığı için adet rastlantıyla 5'ti. Tutar aynı (1.390), dağılım yenide ikizle aynı → gerileme saymadım.
2. DOĞRU, bir istisnayla: müşteriye geri ödemesi olan caride Vade Gecikme günü ikizle aynı değil (tohum 1 Cari 023, 20.01.2028: ikiz 399, 2.5.3 ve eski 384, yeni 516). Yeni sayı açık borcun kendi günü; dilim ve tutarlar aynı. Aynı sınıf tek devirde de var (tohum 4 Cari 003: 198 ↔ 259, eski = yeni) → DÜŞÜK, SONRAKİ SÜRÜME.
3. DOĞRU. Hiç devredilmemiş (tohum 1) bütün okumalar eski = yeni; bir kez devredilmiş (tohum 1, 2, 3, 4, 6; 118 müşteri) devir satırları metin + yazım sırasıyla, Devir Raporu ve 20.01.2027 okuması eski = yeni.
4. DOĞRU. İlk devri 2.5.3'ün gerçek koduyla: tohum 1 + 21 elle hücre; ikinci devir durmadı. Günü bilinmeyen pay (`k`) eski metniyle kaldı ("Devir: Borç Yaz (10.12.2026)", iki kodda aynı), günü bilinen `f` payı kendi gününü aldı (01.11.2026).
5. DOĞRU. İkinci devirden sonra Devri Yenile: devir satırları ve bütün okumalar önce = sonra (tohum 1 [2.5.3 dosyası], tohum 3, 21 elle hücre). Devri Geri Al 'done', Mutabakat TAMAM, bakiyeler 2028 kayıtları düşülmüş ikizle aynı (tohum 1). İkinci yılda arşiv başvurulu iade, 2028 tahsilatı, Mahsup Et adayları doğru belgeyi buldu; İPTAL denenmedi.
6. DENENMEDİ: M45 hücresini ayrıca kurmadım (ana oturumun koştuğu test).

## (c) Günü okuyanlar
Koddan: ekstre / Açık Faturalar / Kapatılacak Fatura / Vade Takip / Alacak Yaşlandırma günü açıklamadan okur; Devri Yenile bağları kimlik ve tutarla kurar, günle değil (renew.mjs); planın belge.tarih alanını okuyan yer bulamadım. Yanlış belgeye bağlanan görülmedi.
## (e) Testin dişi (K30–K30g, mutasyon; program ağacına yazılmadı)
Yakalanan: doubtfulShares günü (1 kırmızı). YAŞAYAN üç: geri ödeme / karşılıksız / kart kalanı metninde önceki devrin günü; Alacak Yaz (tedarikçi) metninde aynı; accountRows sıralamasında item.date. İlk ikisi eksik test (SONRAKİ SÜRÜME); üçüncünün görünür etkisini üretmedim.
## KARAR ÇELİŞKİSİ
Bulunmadı. Uyumlu: S-D4A11-3 = A ("devir kalemine asıl hareket günü", docs/2.5.2-IS-LISTESI.md:495), S-P345D-1 = A, EK-1 M12 (koddaki anlatımıyla). 2.5.4 iş listesi yasak olduğu için okunmadı.
## KULLANICIYA SORULMALI
Yeni para kuralı yok. B-1 bu sürümün getirdiği hata olduğundan "uç nokta 2.5.5'e" kararının dışında kalıyor; şimdi mi düzeltileceği ana oturumun / kullanıcının kararı.
## DOĞRULANMADI
B-1'in hangi 2.5.4 commit'iyle geldiği (yalnız t254-son1'de var olduğu görüldü).
## DENENMEYEN
Karşılıksız çek ve POS'lu kalem; ikinci yılda fatura iptali; PDF / Excel dosyaları ve WhatsApp iletisi (yalnız aynı verinin API yanıtı okundu); Dönem Kilidi; ikinci şirket; ilk devri 2.5.2; Europe/Istanbul saat dilimi; ekran. Tohum 2'nin ve geri ödemeli elle hücrelerin 2.5.3 karşılaştırması yok: 2.5.3'ün kendi devri "Devir Denetimi Tutmadı" (519 / 770.90) ile durdu, 2.5.4 geçti.
Mutabakat koşan her dosyada, her okumada TAMAM. Yedek dalı: claude/ajan-254-dk2-devir.
