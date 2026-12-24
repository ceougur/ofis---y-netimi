<!-- dk-son-4 ajanının ana oturuma gönderdiği son ileti, AYNEN (2026-12-24T16:25:54 UTC) -->

YÜKSEK / ORTA bulgu VAR (2 YÜKSEK, 2 ORTA, 2 DÜŞÜK)

**Y1 (YÜKSEK; D1, D3): Birden çok faturalı müşteride KDV payı kayboluyor.**
- Örnek: 8.400 + 1.680'lik iki fatura, tek şüpheli kayıt 20.160. İki kutulu Değersiz 10.080 yazılır, ilki silinip yeniden yazılır. Kutu kapanır: "Bu tutarın KDV payı bir kuruşun altında."; kutulu istek 400 döner. Kutusuz yazınca 191 = 1.680 (doğrusu 3.360).
- İki şüpheli kaydın ikincisi önce yazılınca da aynı. Hücre 8–9'un faturalarında toplam 583,33 çıkıyor (doğrusu 1.500). Devirli dosyada da var (bu kod ve v2.5.4).
- Programın kendi iade reddi "Değersiz satırını silin … yeniden yazın" dediği için günlük işte karşılaşılır.
- Kök neden: `server/lib/bank/doubtful-vat.mjs` `writeOffPieces` kalemi borç sırasının o anki hâlinden okuyor, önceki paylar ise `vat_detail`'den geliyor; ikisi ayrışıyor.
- Öneri: kalem, "faturanın şüpheli tutarı − o faturaya yazılmış Değersiz" kalanından seçilsin; kutusuz satır da dökümünü saklasın.

**Y2 (YÜKSEK; "Borç Yaz'dan doğan alacakta pay 0"): Pay yanlış şüpheli kayda gidiyor.**
- Örnek: Borç Yaz 3.000 (vade 31.12) 01.09'da şüpheli. 15.09'da kesilen 10.080'lik fatura (vade 20.09) 01.10'da şüpheli. Yalnız birinci kayıt değersiz: program 500,00 pay yazıyor (beklenen 400 reddi). Yalnız ikincisi: 1.180 (beklenen 1.680).
- Öneri: `lib/obligation-queue.mjs` `holdDoubtful`'un `byRecord` dökümü kullanılsın.
- Karşı görüş: ikisi de yazılırsa toplam doğru; yıl sonu devri de kaydı aynı biçimde faturaya bağlıyor.

**O1 (ORTA; D3):** 11.500'lük karma oranlı faturanın 5.000'i değersiz (pay 652,17), sonra %20'lik kalem iade ediliyor (200). Beyanda kalan KDV 500; 152,17 fazla indirilmiş, uyarı yok.

**O2 (ORTA; D5):** Borcu taksitlendirilmiş faturalı müşteride "Bu alacak faturadan doğmadığı için KDV payı yok." yazıyor. Payın 0 olması karar; cümle yanıltıcı.

**DÜŞÜK:**
- Devirle bölünen satırlarda 1 kuruş aşım: 5,01 + 15,00 = 20,01, beyan 20,00.
- Karışık alacakta kutu işaretliyken tutar yeniden yazılırsa işaret ara değerde sessizce kalkıyor (180 ms'de iki koşunun birinde, 320 ms'de ikisinde).

**İddialar:**
- D1 ve D3 ÇÜRÜDÜ. Satırlar sırayla yazılınca tutuyor: kendi modelim ↔ program, 4 tohum, 135 cari, 321 yazım, fark 0.
- D2 ve P1 TUTAR. D4 (Devri Yenile, kilit) TUTAR; Y1, Y2 ve kuruş farkı dışında.
- D5: O2 ve işaret dışında TUTAR. G1, İ1, K1 denenen adımlarda TUTAR.
- T1: Y1'i yakalayan test yok; hücre 9 yalnız ikinci kaydı yazıyor, hücre 12 tek faturalı.

**Karar çelişkisi:** yalnız Y2 (S-MMI-5 ve koddaki S-254-IKI-SUPHELI notu).

**KULLANICIYA SORULMALI:** (1) O1'de iade "önce Değersiz satırını silin" diye dursun mu? A (öneri) dursun / B BİLİNEN SINIR. (2) Y2'de faturadan önce açılan şüpheli kayda pay verilsin mi? A (öneri) hayır / B bugünkü gibi.

**SONRAKİ SÜRÜME:** + Taksit Planı formu taksitlendirilebilecek 3.000 yerine bütün bakiyeyi (9.000) öneriyor; bu farkta değişen kod değil.

**DOĞRULANMADI:** `senaryo-fatura-iptal-255.mjs` D3 adımı isteği sorgusuz adresle yakalıyor; benim kurulumumda adres `?hofCompany=…` ekiyle gidiyordu. O senaryoyu koşmadım.

**DENENMEYEN:** hücrelerin tamamı tek tek (4, 10, 13, 15, 17–19 yalnız paket testinden okundu), Bilanço ve Gelir Tablosu sayıları, cari ekstresinin v2.5.4 karşılaştırması, POS / havale ile P1, mobil ödeme, G1'de seçimi kendi kutusundan kapatma, yalnız programda iptal, saat dilimi, hız.

Not: aramada yasak klasördeki iki dosyanın adı ve satır başı çıktıda göründü; açılmadılar.

Yedek dalı `claude/ajan-255-dk-son-4`, uç 49d2e63fd. Rapor: `/home/user/ofis---y-netimi/.claude/worktrees/agent-a6331fdcd2886bf4a/docs/devir/2.5.5-DEVAM/dk-son-4-rapor.md`. Betik, günlük ve ekranlar: `/root/destek-ortam/dk-son-4/`.
