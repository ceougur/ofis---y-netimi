# 2.5.2 Mİ-2 (d) — Rapor Merkezi'nde Gruba Göre Rapor: Tasarım Notu (koddan ÖNCE)

Kaynak: görev metni `mi2d-istem.txt` (kullanıcı metni AYNEN + 2.5.1 plan taslağı §3 (d) + KURALLAR). (a)–(c) 2.5.1'de yapıldı (Cari ekranı Grup Özeti,
`lib/account-collections.mjs`); bu not yalnız (d)'nin uygulama ayrıntısıdır. RAPOR / OKUMA YOLU — para yazımı, tek borç sırası, defter DEĞİŞMEZ.

## 1. Ne yapılır
1. **Yeni rapor** Rapor Merkezi → Cari → "Grup Bazında Tahsilat ve Gecikme" (`grup-tahsilat-gecikme`). Süzgeç: dönem (Rapor Merkezi'nin dönem
   seçicisi) + Cari Türü. Her grup bir satır, altında alt grupları (`   › Alt Grup`, Grup Özeti'nin PDF / Excel düzeni), grubu olmayanlar "Grupsuz",
   altta TOPLAM (yalnız grup satırlarından; alt grup satırları kırılımdır, iki kez toplanmaz).
2. **Grup / Alt Grup süzgeci** üç mevcut rapora: Cari Bazında Tahsilat, Geciken Taksitler, Taksit Tahsilatları. "Tüm Gruplar" varsayılan; "Grupsuz" seçeneği
   (Grup Özeti'nin `__none`'ı); Alt Grup seçicisi seçilen grubun alt gruplarını gösterir (grubu daraltır). Seçim alt başlığa (ekran, PDF, Excel) yazılır.
   Son seçim tarayıcıda rapor başına hatırlanır (dönem hafızasıyla aynı düzen; silinmiş grup hatırlanmışsa "Tüm Gruplar"a döner).
3. **Mİ-1 tek numara:** Rapor Merkezi'nde taksit numarası gösteren her yer (Geciken Taksitler, Taksit Vade Listesi, Taksit Tahsilatları, Tüm Cari Hareketleri,
   Cari Ekstre) 2.5.1'de `lib/plan-item-no.mjs`'e geçti — bu turda TARANIR, test eklenir (silinmiş taksitli kartta boşluksuz numara), kod değişmez (gerekmiyorsa).

## 2. Sütunlar ve tanımları (yeni rapor)
| Sütun | Tanım | Kaynağı (ortak yardımcı — ders 10) | Eşit olması gereken |
|---|---|---|---|
| Cari | gruptaki cari sayısı (aktif + pasif, silinmemiş) | `accounts.groupSummary` (Grup Özeti'nin hesabı, durum = Tümü) | Grup Özeti "Cari" (Durum: Tümü) |
| Bakiye | borçlu +, alacaklı − toplamı | aynı | Grup Özeti "Bakiye" |
| Taksitlerden Kalan | | aynı | Grup Özeti |
| Gecikmiş Borç | vadesi geçmiş açık borç (taksit + fatura + borç kaydı; cari kartının "Gecikmiş Borç"u) | aynı | Grup Özeti "Gecikmiş Borç" |
| Geciken Taksit | geciken taksit SAYISI | Geciken Taksitler raporunun satır üreticisi (paylaşılan `installmentRows`) | Geciken Taksitler satır sayısı (aynı grup süzgeciyle); Grup Özeti "Geciken Taksit" |
| Geciken Taksit Tutarı | geciken taksitlerin Kalan'ı | aynı üretici | Geciken Taksitler TOPLAM "Kalan" (aynı grup süzgeciyle) |
| Tahsilat | dönem tahsilatı (beş yol + Diğer; açılış HARİÇ) | `collectionsByAccount` (Grup Özeti üzerinden) | Grup Özeti "Tahsilat"; Cari Bazında Tahsilat "Toplam" − "Önceden Ödenen (Açılış)" |
| Nakit / POS / Havale / EFT / Çek / Senet / (Diğer) | kırılım | aynı | toplamı = Tahsilat |
| Önceden Ödenen (Açılış) | dönemde Excel'den gelen önceden ödenen (AYRI sütun — 03.10 kararı) | aynı | Cari Bazında Tahsilat "Önceden Ödenen (Açılış)" |
"Diğer" ve "Önceden Ödenen (Açılış)" sütunları Grup Özeti'ndeki gibi yalnız değer varsa görünür.

BAŞ MİMAR YORUMU (görev metni: plan (a)'daki "Geciken Tutar" + çapraz denetim "Geciken Tutar = Geciken Taksitler raporunun toplamı" + "Grup Özeti ile aynı
sayılar"): 2.5.1 Grup Özeti "Geciken Tutar"ı cari kartının **Gecikmiş Borç**'u (fatura / borç kaydı dahil) olarak uyguladı; Geciken Taksitler raporu YALNIZ
taksitleri sayar — iki tanım farklı veride ayrışır. İkisi de istendiği için iki ayrı ADLI sütun: "Gecikmiş Borç" (= Grup Özeti) ve "Geciken Taksit Tutarı"
(= Geciken Taksitler). Raporda 'BAŞ MİMAR KARARI GEREKİYOR' altında (öneri uygulandı; tek sütuna inilebilir).

## 3. Kurallar
- Grup = carinin BUGÜNKÜ grubu (grup geçmişi tutulmuyor — BAŞ MİMAR KARARI 27.11; teslim notuna). Taksit raporlarında da KARTIN değil CARİNİN grubu
  ("o grubun carilerinden geciken taksitler" — kullanıcı metni); kartın kendi grup alanı (Taksit Kartları raporundaki "Grup") süzgeçte kullanılmaz.
- "Grupsuz" = görünen grubu olmayan cari (grubu silinmişse de) — Cari ekranının kuralı; tek kaynak yeni `lib/account-groups.mjs` (Cari ekranının
  `rowMatches`'i de buna geçer).
- Carisiz taksit kartı (eski veride; 2.4.4'ten beri kart cariden açılır): hiçbir cari grubuna girmez → grup süzgeci seçiliyken (Grupsuz dahil) görünmez,
  yalnız "Tüm Gruplar"da; yeni raporda ayrı "Carisiz Taksit Kartları" satırında (yalnız taksit sütunları; varsa ve Cari Türü süzgeci yokken). Böylece
  satırların toplamı = Geciken Taksitler'in "Tüm Gruplar" toplamı.
- Silinmiş cari sayılmaz (Grup Özeti ve tahsilat yardımcısıyla aynı); silinmiş carinin kartı da carisiz gibi davranır (yalnız "Tüm Gruplar").
- Toplam = satırlar (ders 11), her süzgeç ve dönem seçeneğiyle. Ekran = PDF = Excel (aynı `run()` modeli; TOPLAM `footers` ile — alt grup satırları toplanmaz).
- Yetki: Rapor Merkezi'nin yetkisi (Finans Raporları, `overview.view`); yetkisize rapor listede yok, uç 403.
- Hız (ders 47): yeni rapor = Grup Özeti'nin tek `list()` geçişi + Geciken Taksitler'in toplu okuması; grup süzgeci tek SQL (cari → grup haritası). Bütçe 2.000
  cari / 100 bin satırda ≤ 2 sn; süzgeçsiz üç raporun süresi önce / sonra.
- Dönem seçicisi: Rapor Merkezi'nin dönem düğmeleri; tahsilat raporlarına (yeni rapor, Cari Bazında Tahsilat, Taksit Tahsilatları) "Bugün", "Dün", "Bu Hafta"
  düğmeleri EKLENİR (mevcutların üst kümesi; hatırlanan dönemler geçerli kalır) — müşterinin ilk sorusu "bugün". İlk açılış "Bu Yıl" (kalıcı ürün kararı).
  Tarih kutularına DOKUNULMAZ (BKT-1).

## 4. NASIL BOZULUR (testler buradan)
1. Grubu olmayan cari → "Grupsuz" satırı / süzgeci; grubu silinmiş cari de Grupsuz.
2. Alt grubu olan / olmayan cari: alt gruplu grupta alt grubu olmayan cari "Alt Grupsuz" kırılımında; alt grupların toplamı = grup satırı.
3. Grubu sonradan değişen cari: eski tahsilatı ve geciken taksiti YENİ grubunda; kartın eski grup alanı süzgeci etkilemez.
4. Silinen cari: hiçbir satırda yok; Silinenler'den geri alınınca bugünkü grubunda geri gelir.
5. İki şirket: 002'deki grup / tahsilat 001 raporuna karışmaz.
6. Boş dönem: satırlar 0 (gruplar yine görünür), TOPLAM tutarlı; tek kayıt.
7. İleri tarihli tahsilat: dönem dışında kalır, dönem ileri alınınca girer.
8. İptal / iade: silinen tahsilat yok; taksit iadesi (kind out) tahsilat sayılmaz.
9. Excel'den gelen önceden ödenen: ayrı sütun, Tahsilat'a karışmaz; Cari Bazında Tahsilat Toplam'ı = Tahsilat + Önceden Ödenen.
10. Her ödeme yolu: Nakit, POS, Havale / EFT, Çek, Senet (cari tahsilatı + taksit tahsilatı + evrak).
11. Geciken taksit tanımı Geciken Taksitler raporuyla aynı (kuyruk görünümü; kart seçilmeden alınan tahsilatın kapattığı taksit geciken değil).
12. Yetkisiz kullanıcı: rapor katalogda yok, uç 403.
13. Her süzgeç seçeneği × her dönem seçeneği: toplam = satırlar; grup süzgeçlerinin (gruplar + Grupsuz) toplamı = Tüm Gruplar (carisiz kart hariç).
14. Silinmiş / başka şirketin grup kimliği süzgeçte: açık Türkçe hata (404), sessiz boş liste değil; alt grup başka grubun alt grubuysa 400.
15. Aynı adlı iki cari, aynı adlı iki grup: kimlikle ayrılır.
16. Saat dilimi: UTC ve Europe/Istanbul'da aynı sayılar (sahte saat).
17. Mİ-1: silinmiş taksitli kartta Geciken Taksitler numarası kart penceresiyle aynı (boşluksuz).
