GERİLEME / KARARA AYKIRI bulgu VAR: 1 YÜKSEK (B1), 1 ORTA (B2)

Sınanan: `t254-birlesik7` (312ca06dd); eski: `t254-birlesik4` (7ad1981a7), ayrı ağaçta. Betikler `dk-yenile/`, ham çıktı `dk-yenile/cikti/`.
Koşma: `kos.sh yeni|eski <sn> <betik>` (AGAC'ı kendi kopyana çevir).

## B1 — YÜKSEK: yeni yılda iadesi olan TAKSİTLİ faturanın oturumda iptali / küçültülmesi / fazla iadesi sessizce geçiyor
Aykırı olduğu kararlar: "S-KD3-3 = a: devirli dosya = devirsiz dosya"; iş emri bölüm 4 (dokunulmaz) "çakışma (S-YEN-1) kuralları".
Üretim (`iptal-iade.mjs`, `cift-iade.mjs`): 01.12 taksitli satış 10 × 100 = 1.000 (2 taksit, tahsilatsız, 20 adet alınmış stok) → devir → yeni yılda 04.01 bu faturaya iade → Devri Yenile → oturumda düzeltme → Bitir.

| Yeni yıl iadesi · oturum | Devirsiz dosya | Eski Bitir | Yeni Bitir | Yeni sayılar |
|---|---|---|---|---|
| 3 adet · fatura iptali | 409 "1 iade faturası var" | durur | GEÇER | cari −300 (olmayan satışın iadesi), stok 23 (alınan 20), 610: 300 |
| 3 adet · 10 → 2 adet düzenleme | 409 | durur | GEÇER | cari −100, stok 21 |
| 3 adet · 8 adet iade | 400 "en çok 7 Adet" | durur | GEÇER | cari −100, stok 21; 10'luk faturaya 11 iade |
| 6 adet · 8 adet iade | 400 "en çok 4 Adet" | durur | GEÇER | cari 400 borçlu → 400 alacaklı |

Mutabakat Testi dördünde de YEŞİL: kullanıcı fark etmez. Rastgele koşuda kendiliğinden de çıktı (tohum 909: cari −330, ikizde −130).
Toplamı faturayı aşmayan iadeler (3 + 3, 4 + 6) doğru: ikizle aynı.
Kök neden: eski durak yanlış nedenle (`invoice_id` farkı) duruyordu; `server/lib/devir/renew.mjs:59` `DEVIR_TOUCHED.plans`'a `invoice_id` eklenince kalktı. Yeni yıl iadesi kartın satırını değiştirmez, bağı `archive_refs` (`invoices.original_id`) satırındadır. Çakışma denetimi (`bondsOfNewYear` :208, `renewConflicts` çağrısı :375) yalnız devir kalemine, `heldInstallments` (:309, :319) yalnız kart tahsilatı ve evrakına bakar; taksitli faturanın kalemi yoktur.
En küçük düzeltme: `renewNewYear` 2. adımda, yeni yıldaki geçerli iadelerin arşivdeki asıl satırları için oturum dosyasından "satılan − oturumdaki iade" okunur; fatura iptalse ya da kalan < yeni yılda iade edilense durur (fatura no, cari, iade günü, adet yazılır).

## B2 — ORTA: karta alınan TEK çek, durma iletisinde iki kayıt görünüyor
Aykırı: "nedenini kullanıcıya açıkça türkçe yazsın program" (ne oldu: tutar).
Üretim (`son.mjs`): taksitli satış → devir → yeni yılda karta 300,00 TL tek çek → oturumda fatura iptali → Bitir durur (doğru), ileti: "bu karta yeni yılda 04.01.2027 günü 300,00 TL tahsilat ve 04.01.2027 günü 300,00 TL çek / senet bağlanmış". Kartta ödenen 300,00. Eskide bu ileti yoktu.
Yer: `server/lib/devir/renew.mjs:319` (`heldInstallments`, kart sorgusu): çekin `plan_entries` satırı da `cheques` satırı da alınıyor. Düzeltme: `plan_entries` tarafında `COALESCE(cheque_id, '') = ''`.

## DÜŞÜK
- 'taksit-tahsilati' iletisi oturumda Otomatik Dağıt ya da elle kart silme yapıldığında da "iade / iptal" der (`hedef1.mjs` t3b, t4). Vazgeç yolu yazılı.
- Bitir durunca kilit 31.12'de kalır; ileti 'geri alın' der ama önce kilidin yeniden geriye alınması gerektiğini söylemez. Programın kilit reddi yolu gösteriyor; geriye alınıp iade iptal edilince Bitir geçti (`kilit.mjs` durma).

## BAŞ MİMAR YORUMLARI
1. Taksitli faturada iade / iptal → ikizle aynı: yeni yılda o faturaya iade YOKSA doğru; varsa B1.
2. Kalkan taksit: doğru (bağlı tahsilat, çek, değişmiş taksit durdurur; geri alınca geçer). İleti sayısı B2.
3. Silinen Ocak kaydı: doğru. Ters kayıtlı fiş, iptal edilen Ocak faturası ve iadesi durdurmaya devam ediyor.
4. Kilit: doğru. POS ön adımlı veride program = elle; kaldırılmış / geride / ileride / 30.11 kilitli devir denendi.
5. Yarış ve kapanış: 12 turda 409 + cümle ya da 404 + cümle, 500 yok; program kapanıp açılınca canlı aynı, yeni oturum Bitir'den geçti. Dosya kulpunun serbestliği ayrıca ölçülmedi.

## KULLANICIYA SORULMALI
Yok: B1'de kural devirsiz dosyada zaten var. Baş mimar seçimi: devirsiz dosya iadesi olan faturanın HER düzenlemesini reddeder; düzeltme yalnız aşımda mı, her düzenlemede mi dursun.

## SONRAKİ SÜRÜME (eski kodda da aynı)
- B1'in AÇIK (taksitsiz) ve Mevcut Borç kartlı fatura hâli: fazla iade ve 10 → 2 düzenleme eskide de geçiyordu (açık faturanın iptali durur). B1'in önerilen düzeltmesi bunları da kapatır.
- Yeni yılda Şüpheliye Al 900 + oturumda 500 iade: durur ama ileti yalnız "Mutabakat … (1 denetim)"; cari ve tutar yok.
- Oturumda Ocak tarihli elle açılan taksit kartı durdurmaz, yeni yıla geçer (300,00 borç).
- 'Taşınan kalem' iletisi çek / senedin adını ve tutarını yazmaz.

## DOĞRULANMADI
Yok.

## DENENEN
- Rastgele: sayımı elde olan koşularda 276 oturum (tohum 400–415, 500–515, 700–711, 800–812, 900–911); 181'i geçti, 95'i durdu, geri alınabilen 36'sında geri alınca Bitir geçti ve yeni yıl değişmedi. Her tohumda ikiz + düzeltmesiz son yenileme (üst üste en çok beş). 700–711 v2.5.3'ün devrettiği dosya, 900–911 kilitli dosya. İkizle iki fark: 909 = B1; 902 = ikizin işlem sırası (yeni yılda tahsilat alınan kart oturumda kapatıldı; ikizde kart önce kapandığından tahsilat reddedildi), bulgu değil.
- Öncesinde 112 oturumluk koşu (tohum 100–113, 200–213; günlüğü sonraki koşuda silindi): iki fark, ikisi de betiğimin taksit sırasını yanlış eşlemesiydi; düzeltildi.
- Ekran: `senaryo-msux-253` 24 / 24, çıkış 0; durma ve Bitir onayı görüntülerine bakıldı.

## DENENMEYEN
Windows; v2.5.2'nin devrettiği dosya; büyük veri; Devir Raporu'ndaki metin; kilit geri konurken uzun süren dondurma; KDV'li, dövizli ve alış yönlü taksitli fatura; kart grubu; 001'de Devri Yenile.
