HÜKÜM: GERİLEME / KARARA AYKIRI bulgu VAR (1 YÜKSEK, 3 ORTA). Sorulan kusurun kendisi (bakiye / gecikmiş) düzeliyor; para sayısında gerileme 0.

# 2.5.4 D1b dar kontrol — t254-d1b (0fa34f4db) ↔ t254-taban (0643dcaa1)
Betikler `docs/devir/2.5.4-DEVAM/dk-d1b-betik/` (çalışan kopya ve ham çıktı `/root/destek-ortam/dk-d1b/betik`, `/cikti`). Koşum: `tek.sh <yeni|eski> <betik> <sn> <çıktı>`.

## Rastgele karşılaştırma (tohum 1,2,3,5–11 × 60 = 600 cari; 418'i Ocak iadeli; dört gün; `toplam.mjs`)
| | düzelen | GERİLEME | ikisinde ayrı | aynı |
|---|---|---|---|---|
| bakiye / gecikmiş / şüpheli | 10 | 0 | 7 | 583 |
| kart Toplam / Tahsil / İade / Kalan | 4 | 4 (S2-001, S2-054, S7-039, S9-001) | 27 | 565 |
| Açık Faturalar satırları | 38 | 8 (S1-008, S1-054, S5-012, S6-038, S7-024, S9-006, S9-048, S10-009) | 112 (5'i yenide daha uzak, 4'ü daha yakın) | 442 |
Devir 20 koşunun hiçbirinde durmadı, Mutabakat Testi hepsinde TAMAM, mahsup ayırması sayısı eski = yeni. Devredilmemiş dosyada eski ↔ yeni fark 0. Ocak iadesiz 182 caride devrin yazdığı satırlar ve okumalar eskiyle aynı (fark 0).

## B1 — YÜKSEK (kabul / ret farkı): 2.5.3 ile devredilmiş dosyada Devri Yenile, kullanıcı hiçbir şey düzeltmeden DURUYOR; eski kodda tamamlanıyordu
Aykırı olduğu cümle: "Devri Yenile, kullanıcının devirden SONRA değiştirdiği bağı korur" (S-YEN-1 = A) ve iddia "başka hiçbir sayı değişmedi".
Adımlar (`senaryo.mjs` Z1): 01.12 taksitli satış 900 → 10.12 bağsız tahsilat 900 → 11.12 ikinci açık fatura 1.000 → 03.01 satıştan iade 300 → 05.01 2.5.3 ile devir → 06.01 ikinci faturanın devir kalemine bağlı 1.000 tahsilat → Devri Yenile → Bitir (oturumda değişiklik yok).
- ESKİ: Yenile 1 ve 2 tamam. YENİ: `yenile:cakisma` "Düzeltme … bağlı tutarın altına indiriyor … tahsilat 1.000,00 TL, düzeltilen kalem 700,00 TL (önceki 1.000,00 TL)".
- Aynı sonuç: tahsilat devirden ÖNCE bağlanmışsa (Z2); tahsilat yerine 1.000'lik Ocak alışıyla Mahsup Et (Z3). Bu carilerin sayıları yenilemeden önce de devirsizle aynıydı (bakiye −300, gecikmiş 0). Bir cari bütün şirketin Yenile'sini durdurur. Bağlı tutar 700 ise tamamlanıyor (Z5).
- İleti kullanıcıyı yanlış yönlendiriyor: yapmadığı "Aralık düzeltmesini" değiştirmesini söylüyor; tek çıkış doğru bağlanmış tahsilatın bağını çözmek.
Yer: `server/lib/devir/renew.mjs:159` (ölçü), `:227` (çağrı).
Neden: yeni kural bağsız tahsilatın iadeye kalan 300'ünü ikinci faturaya geçirir, kalem 1.000 → 700; `renew.mjs` renewConflicts 'tutar-dustu' (dosyadaki eski kalemle karşılaştırır) bunu kullanıcının düzeltmesi sanır.
Öneri (denenmedi): düşüşü, bugünkü kodla kurulan önceki planın kalemine göre ölçmek (`oldPlanItems` zaten elde) — yalnız oturumdaki düzeltme indirdiyse durmak.

## B2 — ORTA: Açık Faturalar'da devirsizde ve eskide olmayan "Borç (Satıştan İade)" satırı
Aykırı: "Kural: devirli = devirsiz (S-KD3-3 = a)".
Adımlar (`ozel.mjs` M1): 01.12 taksitli satış 900 → 23.12 bağsız tahsilat 600 → 26.12 karttan 600 → 03.01 iade 600 → devir. Rapor 05.02: devirsiz satır yok, Açık Borç 0,00 · eski satır yok, 0,00 · YENİ iade 600,00 / kalan 300,00, Açık Borç 300,00. Bakiye (−900) ve kart üçünde aynı. M2 (peşinatlı, iki iade) aynı. Rastgelede 6 cari.
Neden: `plan-reader.mjs` offsetReservations payı NET geçişten (`returnShares`) alıyor (300); devirsiz rapor iadeyi fatura durumu geçişinden tam kapanmış gösteriyor. Eskiden fatura K'de kapalıydı, iade arşiv başvurusuna dönüp listeden çıkıyordu. Karttan 600 tek başınayken (M6) satır eskide de var.
Öneri (denenmedi): açık iade satırını fatura durumu payıyla göstermek; payın kaynağını değiştirmek bakiye / gecikmişi etkileyebilir.

## B3 — ORTA: şüpheli alacağı olan caride satış faturasının Açık Faturalar kalanı şüpheli kadar düşük
Aykırı: aynı cümle. Adımlar (`ozel.mjs` W2): 01.12 açık satış 900 → 14.12 açık satış 1.000 → 22.12 şüpheliye 200 → 03.01 birinci faturanın tam iadesi → devir. İkinci faturanın kalanı: devirsiz 1.000 · eski 1.000 · YENİ 800 (bakiye ve gecikmiş üçünde 1.000). W4 (şüpheli 500, iade 600): Açık Alacak 1.300 / 1.000 / 800. Rastgelede S5-012, S6-038.
Neden: birinci fatura iadeye ayrılınca şüpheli pay ikinci faturanın kaleminden bölünüyor. Bölünen payın raporda eksik görünmesi iadesiz caride de var (W5: 1.900 / 1.700 / 1.700); yeni kod bunu doğru görünen carilere taşıyor.

## B4 — ORTA: alış faturası da olan caride kartın Tahsil Edilen / Kalan'ı devirsizden ayrılıyor (eskide aynıydı)
Aykırı: aynı cümle. Adımlar (`ozel.mjs` N2): taksitli satış 900 → 10.12 alış 200 → 11.12 borç 1.000 → 21.12 karttan 100 → 03.01 iade 600 → devir. Kart Tahsil / Kalan: devirsiz 100 / 200 · eski 100 / 200 · YENİ 300 / 0. Aynı caride gecikmiş DÜZELİYOR (1.000 · 800 · 1.000).
Neden: alışın K'deki netleşmesi devirli dosyada karta tahsilat olarak yazılıyor. İadesiz (N4, N6) ve Aralık iadeli (N5) caride eskiden beri böyle; Ocak iadesi bu sınıfa katıldı. Bu yüzden ayrı düzeltme yerine sınıfın kendisi ele alınmalı.

## Baş mimar yorumları
1. Pay = iadenin faturadan kapattığı kısım: bakiye / gecikmiş için UYGUN; rapor satırında B2'ye yol açıyor.
2. İade mahsup ayırmalarına yazılmaz: UYGUN (ayırma sayısı her koşuda eskiyle aynı).
3. Kilit varken yazılmış iade ayrılmaz: UYGUN (kilit 01.01'de kondu, 60 cari / 42 iadeli: devir satırları eskiyle birebir). Kilit iadelerden SONRA konunca (04.01, 60 cari) kural çalışıyor: para 1 düzelen, gerileme 0.
4. Bağ dosyadaki kalemden okunur: UYGUN (kaldırılan Y12, taşınan Y3, silinen Y4 korunuyor; iki kez üst üste aynı). Ama aynı dosya karşılaştırması tutar çakışmasında B1'i doğuruyor.
5. Bilinen sınır (iade devirden sonra iptal): DOĞRULANDI (Y8: bakiye 1.600, gecikmiş 1.000; tutar açık faturada, kartta değil; eskiyle aynı).

## Devri Yenile, Geri Al, ikinci devir
- 2.5.3 ile devredilmiş 3 × 60 cari: Yenile × 3 → bakiye, kart ve Açık Faturalar taze devirle aynı; Geri Al sonrası devir öncesiyle farklı cari 0.
- 2.5.2 ile devredilmiş dosyada Yenile `yenile:sema-farki` ile açılmıyor; eski kodda da böyle. 2.5.2 dosyaları bu düzeltmeyi Yenile ile ALAMAZ.
- İkinci devir (tohum 4, 50 cari): iki devir de tamam, Mutabakat TAMAM; para ayrı 5 → 1 (S4-040, eskide de ayrı), kart ayrı 17 → 15; yeni ayrışan cari yok.

## KULLANICIYA SORULMALI
Yok. (B1 için kural sorusu değil: Yenile'nin durma ölçüsü.)

## SONRAKİ SÜRÜME (eskide de var)
- DİKKAT, para etkisi var: kendi taksit kartı olan fatura + ayrıca Mevcut Borç kartı + ikinci fatura (X3): gecikmiş devirsiz 666,66 · eski 366,66 · yeni 500; ödenmiş taksit kartta hâlâ açık (Kalan 300 ↔ 0). Kararın anlattığı belirti bu düzende sürüyor. Aralık iadesinde de aynı (X2: 666,66 / 500 / 500), yani Ocak iadesine özgü değil.
- B3 ve B4'ün iadesiz hâlleri; M6.
- Oturumda ≤K iade eklemek, kart yeni yılda değişmemişken de 'iki yerde değişti' ile durduruyor (Y7, eski = yeni).

## DOĞRULANMADI
- B1'in 'kalem-yok' biçimi (ikinci fatura bütünüyle kapanırsa): aynı koddan beklenir, üretilmedi.

## DENENMEYEN
Ekran ve ekran görüntüsü; Devir Raporu'nun PDF / Excel metni (yalnız plan alanları ve sayıları okundu); alıştan iadede tek küçük vaka + rastgelenin az sayıda carisi (AL1 üçünde aynı); çek yalnız iki küçük vakada (C1, C2 düzelen), senet yok; stok iadesi tek vakada (ST1 aynı); Yenile'de kilitli dosya; TZ yalnız UTC, küçük vakalar ayrıca Europe/Istanbul (sonuç aynı).
Süre: ana yanıt 45 dakikayı aştı; koşular ortak yer sırasında yaklaşık 55 dakika bekledi.
