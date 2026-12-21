# aday-belge girdisi (2.5.3 son aday — belge ve sürüm; ana oturum 21.12.2026)

Bu dosyadaki metinler kaynaklarından AYNEN alındı. Kaynak: plan `docs/devir/2.5.3-PLAN-TASLAK.md` ve 2.5.2 iş listesi (plan commit'i 4728d9403 — planın "B n" numaraları o commit'teki satırlardır).

## 1. Plan — kılavuz paketi (L)

### B.7 Kılavuz (L)
| B | Kısa ad | Paket |
|---|---|---|
| 238 | Yeni madde başları düz yazı (kalın istenirse denetime istisna) | L |
| 239 | Koddan doğrulanamayan dört öneri | L |
| 247 | "Devir durursa"ya azalış notu (P2 sonrası metin değişir) | L |

| **L** Kılavuz | 238, 239, 247, 171 (c), GÖ hap (alınırsa) | `docs/kilavuz` HTML + PDF (ders 42) | koddan doğrulanmış metin | 2–4 s (son adayda, tek sefer) |

## 2. Maddelerin metni (2.5.2 iş listesi, commit 4728d9403, satır 171, 238, 239, 247 — AYNEN)

B 171:
- (28.11 18:27 UTC; KULLANICI GÖZLEMİ — kendi verisinden, AYNEN: "16 ekimde ev sahibine 9 bin lira bankadan ödeme yapmıştım. şimdi gecikmiş ödeme olarak program önüme getiriyor. bu benim kira ödememdi. ben mi yanlış işledim acaba? neden tahsilat düşüyor ki şimdi?") Koddan doğrulandı: cariye karşılığı (Alacak Yaz / alış faturası) olmadan yapılan ödeme 'verilen avans' sayılır ve S96 = A (10.11 kullanıcı kararı) gereği ödeme gününde vadeli 'Tahsil Edilecek Borç' kalemi olur → zil / Bildirimler / Vade Takip'te 'Tahsilat alınmadı · N gün gecikti'. Program kurala uygun; kullanıcı kira yükümlülüğünü (Alacak Yaz) girmemişti — yanıtta Alacak Yaz yolu anlatıldı. SONRAKİ SÜRÜM ÖNERİSİ (karar kullanıcıda, ders 43 — para / kalem kuralı): (a) açık alacağı (bizim borcumuz) olmayan cariye Ödeme girilirken 'Bu ödeme bir borcu kapatmıyor; avans olarak mı yazılsın, yoksa önce borcu (Alacak Yaz) mı girelim?' sorusu; (b) verilen avans kaleminin bildirim / zil metni 'Tahsilat alınmadı · gecikti' yerine 'Verilen Avans (karşılığı girilmedi)' — kâhin ve testler etiketi okur, kapsamlı iş; (c) kılavuza 'faturasız gider ödemesi (kira vb.) nasıl girilir' hap bilgisi. EK (18:33 UTC; kullanıcı AYNEN: "her yapılan ödemeyi önce alacaklandırıp sonra borçlandırmak doğru bir davranış mı bilemedim. muhasebe bilgimde pek yok ama program önceden yapmıordu bunu. ödeme yapınca kasadan düüyordu sadece. muhasebe çekirdeği gereği böyle mi olmalı bunuda bilmiyorum"): koddan doğrulandı — cari bakiyesinde ödeme 2.0'dan beri borç tarafına yazılır (v2.4.9'da da 'Borçlu 9.000' görünürdü; Toplam Alacak şişerdi); 2.4.9'da gecikmiş kalem yalnız vadeli Borç / Alacak Yaz'dı, karşılıksız ödemenin 'Tahsil Edilecek Borç' kalemi olması 2.5.0'da (S91 / S96 = A). Yanıtta iki doğru yol anlatıldı: cari tutulmayacaksa Banka '+ Diğer İşlem → Diğer Gider' (tekrarlayan kira için '+ Planlı İşlem'), cari tutulacaksa önce yükümlülük (Hizmet ve Gider Alışı faturası ya da Alacak Yaz) sonra Ödeme; kılavuz hap bilgisi (c) bu iki yolu yazmalı. Yaygın programlarda nasıl: belgesi okunmadı.

B 238:
- [2.5.3'E (20.11 kuralı) — kılavuz] Kılavuzun yeni madde başları (Tarih kutuları, Gruba göre tahsilat…, Geçen yılın faturasına iade, Geçen yılda hareketi olan cari, Geçen yılı düzeltmek, Devir durursa) düz yazı: kalın yazılınca kılavuz metin denetimi onları ekran adı sanıyor — kalın istenirse denetime istisna (aday-belge raporu; BAŞ MİMAR KARARI 03:56 UTC: 2.5.2'de düz kalır, program değişmez).

B 239:
- [2.5.3'E — kılavuz] aday-belge ajanının koddan doğrulayamadığı için kılavuza EKLEMEDİĞİ dört öneri: devir gününden geriye Dönem Kilidi reddi ve Şirket Verisini Sıfırla'nın kilidi devir gününe indirmesi; Excel / Sheets'ten yüklemede devredilen yıla düşen çek ve taksit satırlarının atlanması; faturası geçen yılda kalan çek / senedin silinememesi; kilit3 raporunun iki cümlesi — program bu durumlarda ret iletisiyle nedeni yazıyor; kılavuz 2.5.3'te koddan doğrulanarak tamamlanır.

B 247:
- [2.5.3'E — kılavuz, dar kontrol dk-duz (k)] 'Devir durursa' maddesine not: mahsuptan sonra azalan İndirilecek KDV, KDV Mahsup Fişi listesinde 'Mahsuptan Sonra Değişti' görünmez; devir iletisi ayı ve tutarı söyler (bilgi; kılavuzun bugünkü adımları doğru).

## 3. Kullanıcı kararı — planın sekiz sorusu (2.5.2 iş listesi D BM-SORU-46, AYNEN)

- BM-SORU-46 (KULLANICI KARARI 11.12.2026 19:56 UTC; AYNEN: "önerilerinin hepsini uygun"): 2.5.3 plan taslağının sekiz sorusu ÖNERİYLE yanıtlandı — F-1 = B (Gider Ödemesi kodu Ödeme Hatırlatma ile 2.5.4'te, BM-PG-2 sırasıyla; 2.5.3'te yalnız kılavuz hap bilgisi), F-2 = A (2.5.4 Ödeme Hatırlatma + Gider Ödemesi, 2.5.5 Gelir Tablosu / Bilanço), F-3 = A (2.5.3 = ÇEKİRDEK: P00, KB-1, KB-2, P0, P1, P2, G1, P3a, P3b, P4a, P4b; kalan paketler kesme sırasıyla 2.5.4 listesine; çekirdek bitince bitiş çizgisi kuralları 2.5.3'e de), F-4 = A (S-BRLD-1 = A belge günü esas; S-BRLD-2 = A şüpheli devir satırı kalemlere bölünür — ders 43, kullanıcının kendi iletisi), F-5 = A (2.5.2'de yazılmış iadelerin kestiği taksit kaydı güncellemede olay sırasından yeniden kurulur, sonuç 2.5.1 ile aynı; okunamayan dosyada B'ye düşülür ve söylenir — ders 43), F-6 = A (mali müşavir kör noktaları 2.5.3'te yalnız inceleme), F-7 = A (Diğer Gider varsayılanı 659 kalır, formda 770 ipucu — ders 43), F-8 (a) = A (devirde defter türü şirket ayarından arşive), (b) = A (Muhasebe rolü Devir Raporu'nu okur). BAŞ MİMAR YORUMU (kullanıcıya gösterilir, değiştirebilir): bu ileti F-3 = A ile kapsamı da onayladığı için 2.5.3 PLANI ONAYLI sayılır; kod yine 2.5.2 PR'ı birleşip Açık iş 2.5.3'e geçince başlar. H-2 kör noktası (2.5.2 ile devredilmiş, S-KDVB-1 yoluna düşmüş dosyayı tanıyan uyarı) plan onayından önceki iletide gösterildi; 2.5.3'te ayrı soru olarak açılır.

## 4. Plan F-1 (Gider Ödemesi ↔ Ödeme Hatırlatma; yanıt B — kılavuz hap bilgisi), AYNEN

**F-1 (ZORUNLU i) — Gider Ödemesi ↔ Ödeme Hatırlatma sırası.**
Bağlam: BM-PG-2'ye göre Gider Ödemesi (GÖ) kodu, tek borç sırasına dokunan işlerin sonunda, Ödeme Hatırlatma'nın yeni "gecikmiş" anlamından
(Ç5-C) SONRA gelir; Ç5-C bu planın dışında. Örnek (B 171): ev sahibine 16.10'da 9.000 TL havale → bugün zilde "Tahsilat alınmadı · gecikti";
GÖ ile "Karşılığını da Yaz" işaretlenince bakiye 0, zil 0, 770'e 9.000 gider. Bugün de doğru yol var (önce Alacak Yaz, sonra Ödeme; ya da Banka
"Diğer Gider").
- A: GÖ 2.5.3'te, Ç5-C'yi beklemeden (2.5.3'ün tek borç sırası işlerinin sonunda); Ç5-C 2.5.4'te GÖ'nün üstüne planlanır. Bedeli +20–35 ajan
  saati, +3–5 gün.
- **B (öneri):** GÖ kodu Ödeme Hatırlatma ile aynı sürümde (2.5.4), BM-PG-2 sırasıyla (Ç5-C → GÖ); 2.5.3'te yalnız kılavuza "kira gibi gider
  ödemesi nasıl girilir" hap bilgisi (B 171 (c)).
- C: GÖ'nün bağsız ara sürümü önce (GÖ-A) — BM-PG-2 bunu reddetmişti (müşteride düzeltilecek veri bırakır); önerilmez.
- Gerekçe: tek borç sırasına iki ayrı sürümde iki kez dokunulmaz (her biri ayrı kâhin bakımı ve mutabakat komşuluğu); 2.5.3 para / devir
  çekirdeğinde kalır; müşterinin bugün kullanabileceği yol kılavuzla anlatılır. Bedeli: karşılıksız ödeme 2.5.4'e kadar zilde gecikmiş görünür.

