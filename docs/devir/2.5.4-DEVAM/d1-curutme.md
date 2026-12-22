# D1 + D1b tasarım notu — çürütme

Kod: /root/destek-ortam/ana-yk/son3 (1b62dd023), yollar `server/` altından. Yalnız okuma; program / test KOŞULMADI. "Elle türetildi" = koddan izlendi, koşulup görülmedi.

## SONUÇ
Kök nedenler ve D1b önerisi ayakta. D1 bu hâliyle yazılmamalı: üç yolu bozuyor (mahsup, iadenin künyesi, ikinci devir). B4 ve B6 hücreleri programda kurulamaz.

## (a) Kök neden: çürütülemeyenler
- Şüpheli payda fatura kimliği düşüyor (lib/devir/plan.mjs:251-292); tümü şüpheli faturaya kalem yazılmıyor (:349-350). EK: ikinci devirde kimlik zaten `invoiceId` alanında değil, yalnız anahtarda.
- Dört okuyucu yalnız `kalem-inv` tanıyor (open-items.mjs:24, 59-64; routes/invoices.mjs:4100-4106; routes/accounts.mjs:1283; obligation-queue.mjs:211, 2094).
- Devirden önceki bağ '' + arşiv başvurusu oluyor (plan.mjs:736-758); sonraki iade de '' (routes/invoices.mjs:730-735).
- D1b'nin beş adımı doğru: ≤K süzgeci (plan-reader.mjs:764, 771), kartın bugünkü tutarı (:316), uzantının yalnız kilitli yazılmış iadede çalışması (obligation-queue.mjs:1120-1150). Hazır çıktı (dok.out V1): kalem-inv 300, kart 300.
- Yenile'nin 5. adım kusuru gerçek (devir-worker.mjs:281-295, renew.mjs:331-348).
- 'sema-farki' doğru: iç durak adı `yenile-sema`, routes/devir.mjs:1451 bunu 'sema-farki'ye çevirir. AYRICA başlatmada ikinci denetim var (routes/devir.mjs:1290, user_version): göç eklenirse Yenile hiç BAŞLAMAZ. Not bunu anmıyor; "göç ekleme" sonucunu güçlendiriyor.

## (c) Önerinin bozacağı yollar (elle türetildi)
1. MAHSUP KAYBOLUR. Tümü şüpheli faturada bağ dolu ama satır yok: Mahsup Et 0. adımında taraf null, `devirA` yalnız bağ BOŞSA doğru → `if (!a || !b) continue` (obligation-queue.mjs:945-1000). Mahsup hiç uygulanmaz, karşı fatura açık kalır.
   Bugün '' yazıldığı için S-K4B2-4 = A çalışıyor. Not grubu yalnız invoiceLinks'e (:1098) koyuyor. Grup buraya da taşınırsa DEVIR_ITEM_LINE (:211) `supheli-` satırını tanımaz; o da değişmeli.
2. İADENİN KÜNYESİ KAYBOLUR. Bağ 'acik-kalem' olunca archive_refs yazılmaz (apply.mjs:788, evrak hariç); kalem satırı da yok → archiveRefOfReturn no / tarihi boş döner (routes/invoices.mjs:686-697). Başvuru ayrıca yazılmalı.
3. İKİNCİ DEVİRDE GRUP AYRILIR. Kalem `devir-2027-kalem-inv:devir-2026-kalem-inv:X`, parça eki ise kök X (ek `[^:]+` ister) → hedef mevcut kaleme eşit değil. S15 tümü şüpheli S1'i denediği için yakalamaz; S2'nin ikinci devri gerekir.
4. D1b + ŞÜPHELİ. İadenin payı K kuyruğunda faturayı küçültünce holdDoubtful (obligation-queue.mjs:1689) şüpheliyi başka kaleme / faturasız artığa kaydırır; withReserved payı `doubtful: 0` ekler (plan-reader.mjs:488-520).
   Örnek: S1 + devirden önce Y'ye 600 iade → 600 kalem + 5.400 parça + 600 faturasız artık. Bugünkü mahsup ayırmasında da aynı zayıflık var.
5. Mutabakat denetimleri kalem satırına JOIN'le bakar (integrity.mjs:804-871): satırsız hedef kırmızı verir, devir ve Yenile durur. Dört sorgu tek tek sayılmalı.

## (b) Notta olmayan komşular
- Mahsup Et 0. adımı (obligation-queue.mjs:945-1000).
- archiveRefOfReturn (routes/invoices.mjs:686-697); lib/devir/archive-invoices.mjs (parseKalemInvoiceId, archiveReturnLinksOf).
- linksAfterTwoFiles (plan-reader.mjs:385-430) — Yenile'nin bağ okuyucusu.
- İkinci devirde parçanın şüphesiz kalanı `kalem-line:devir-…-supheli-…` olur (receivable-aging.mjs:24): Açık Faturalar'a yine girmez; hücresi yok.
- 'kalem-yok' cümleleri (lib/devir/iletiler.mjs:776, client/assets/hof-devir.js:293); evrakın arşiv künyesi (routes/cheques.mjs:130).
- Mevcut Borç kartı + devir öncesi iade: notta yok; davranışını ben de göstermedim.

## (d) Kabul hücreleri
- B4 KURULAMAZ: V1 taksitli; Kapatılacak Fatura 409 verir (routes/accounts.mjs:1296), kuyruk da böyle bağı atlar (obligation-input.mjs:110). Taksitsiz fatura gerekir.
- B6 KURULAMAZ: taksitli fatura mahsup edilmez, iki yönde de 409 (routes/invoices.mjs:4977, 5013). Taksitsiz fatura gerekir.
- B3 "bugünkü sayılar AYNEN" program çıktısıdır; dayanak devirsiz eş olmalı. B4, B5, B6'da sayı yok.
- S14'ün "7.400 + cümle"si karar değil, notun kendi sorduğu ve yanıtlanmamış sorunun A seçeneği.
- S1, B1, B2'nin sayıları karar metni / devirsiz çıktıyla aynı. S2-S9'un yıldızlıları elle türetilmiş (not söylüyor); önce devirsizde ölçülmeli. S7 ayırt edici.
- EKLENMELİ: S1 + devirden önce Y'ye 600 iade; tümü şüpheli faturaya devirden önce Mahsup Et; S2'nin ikinci devri; devir öncesi iadenin asıl no / tarihi.

## (e) En küçük mü
- D1b: makul; var olan ayırma yolunu genişletiyor. V1 (600 / 0) ve V7 (300 / 0) elle izlenince tutuyor.
- D1: karşılaştırılmamış seçenek var. Ek kalıbı aynı kalır, parça başına archive_refs satırı yazılır (src_table 'account_entries', archive_id = fatura; tablo hazır, göç yok, Yenile devir_run ile silip yeniden yazar); yalnız doubtfulPieces farklı faturayı birleştirmez. Bedel: kuyruk girdisi ve ikinci devir bu tabloyu okumalı. Koşulmadı; yalnız karşılaştırma önerisi.

## GÖSTERİLEMEDİ
Yenile'nin değişikliksiz Bitir'i; alıştan iadede D1b; Nakit Akış'ın devirsiz karşılığı; 2.5.2 → 2.5.3 göç farkı yokluğu (denetlemedim); Seçenek 2'nin "güvenli sınır bulunamadı" gerekçesi; süre tahminleri.
