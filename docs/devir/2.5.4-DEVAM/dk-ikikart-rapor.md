GERİLEME / KARARA AYKIRI bulgu VAR (1 ORTA; YÜKSEK yok)

# Dar kontrol: 2.5.4 `ikikart` (t254-birlesik4 7ad1981a7 .. t254-ikikart 70496c080)

## BULGU 1 — ORTA, gerileme: ödeme kartların hepsinden SONRA alınmışsa, devirden sonra kart kapatılınca ya da taksitleri yeniden dağıtılınca kartların kalanı artık devirsizden farklı
Aykırı olduğu karar (AYNEN): "devirli dosyanın borç sırası devirsiz dosyanınkiyle AYNIDIR".
Yeniden üretim (r5.mjs, R5): 01.12 satış 900 (3 × 300; 01.02, 01.03, 01.04 = A) → 10.12 satış 600 (2 × 300; 15.01, 15.02 = B) → 25.12 bağsız tahsilat 600 → 05.01 devir → 09.01 B yeniden dağıtılır (tek taksit, 01.05).
| 20.04.2027 | devirsiz | eski devirli | yeni devirli |
|---|---|---|---|
| A / B kalan | 300 / 600 | 300 / 600 | **600 / 300** |
| Gecikmiş (cari kartı) | 300 | 300 | **600** |
| Ödeme Hatırlatma hedefi | 1 taksit, 300 | 1 taksit, 300 | **2 taksit, 600** |
Aynı yanlış Alacak Yaşlandırma, Taksit Kartları ve Geciken Taksitler'de (ekran, Excel, PDF) da var. İkinci yol (kucuk.mjs R1): dağıtma yerine 10.01'de A kapatılır (Borçta Kalsın) → 20.01'de siz = eski A 300 / B 600, hatırlatma 1 / 300;
yeni A 600 / B 300, hatırlatma 0 / 0 (Gecikmiş üçünde de 600). Bakiye hep 900.
Neden: devirsiz dosya K öncesi ödemeyi kartların BUGÜNKÜ vadeleriyle yeniden dağıtır; yeni kod K günündeki dağılımı dondurur (server/lib/obligation-queue.mjs:295-308; yazan server/lib/devir/apply.mjs:696-697).
Eski kural ("en geç vadeden geriye") bugünkü vadeleri okuduğu için bu sınıfta doğruydu.
Ölçüm: 5 taramada bütün alanlar eskide eşitken yenide farklı 7 müşteri (temiz-31: 77, 82; degis-41: 5 müşteri). Devirden sonra kartı dağıtılan / kapatılan müşterilerde (Gecikmiş, kalan, hatırlatma, yaşlandırma): yeni kod 30 müşteriyi düzeltiyor, 8'ini bozuyor.
En küçük düzeltme: güvenli küçük bir yama GÖRMÜYORUM. "Vade değiştiyse eski kurala dön" 8'i kapatır, 30'u geri bozar ve I10'u kırar. Tam çözüm devrin K öncesi bağsız tahsilatları da (gün, tutar) taşıması; şema işidir.

## Baş mimar yorumları
1. Pay yazılır, net önce paya göre dağılır: kod böyle; karar cümlesini yalnız vadeler devirden sonra değişmezse sağlıyor (Bulgu 1).
2. DOĞRU: eski ↔ yeni Mizan (6 hesap) ve Kasa bayt bayt aynı (60 müşteri, devirli); devirsiz 130 müşteride ve K'de tek kartlı 168 müşteride sayı farkı 0 (görülen tek fark, betiğin rastgele verdiği alış fatura numarası).
3. İlk yarı DOĞRU: v2.5.3 ile girilip devredilmiş 60 müşteri, sonrasında aynı adımlar: 3.420 alanda fark 0. "Yenilemeyle doğruya döner" KISMEN: devirsizden farklı müşteri 19 → 11; kalanlar Bulgu 1 ve aşağıdaki önceden var olan sınıflar. v2.5.2 denenmedi.
4. Kodda doğru (apply.mjs:697); kendi betiğimle koşmadım.

## Denenen
- Rastgele 590 müşteri (5 tohum; kilitli 240, kilitsiz 350), devirsiz / eski devirli / yeni devirli, dört gün, 19 alan, her okumada Mutabakat yeşil. Kabul / ret farkı 0. Tohum 11, 12, sup-21'de tam müşteri gerilemesi 0.
  Kalan ≠ devirsiz müşteri × gün, eski → yeni: 111 → 24 (tohum 12), 107 → 31 (sup), 67 → 9 (temiz), 84 → 42 (degis).
  Tohum 11 ve sup-21'de 6 müşteride bir alan eskide rastlantıyla eşitti, yenide farklı; o müşterilerin öbür alanları eskide zaten yanlıştı.
- Yaşam döngüsü (40 müşteri): Geri Al → yeniden devir, düzeltmesiz Yenile × 2, düzeltmeli Yenile, yedek al / geri yükle, ikinci yıl devri: yeni kodda farklı olan her müşteri eski kodda da farklı. Yenile iki kez aynı sonucu veriyor.
- Yüzeyler: Cari Listesi ↔ cari kartı Gecikmiş 104 okumada 0 fark; Taksitler listesi ↔ kart aynı. Kuruşlu tutar ve alacaklı müşteri (81) taramada var.

## KULLANICIYA SORULMALI
Bulgu 1: (A) uç durum böyle kalsın, BİLİNEN SINIR yazılsın — ÖNERİM, çünkü paket net kazanç ve eski kurala dönüş daha çok müşteriyi bozar; (B) devir bağsız tahsilatları da taşısın, ayrı paket / sonraki sürüm.

## SONRAKİ SÜRÜME (eski kodda da aynen var)
- Fatura ile taksitin vadesi aynı günse, Ocak'taki bağsız tahsilat devirlide taksiti, devirsizde faturayı kapatıyor (tohum 11 / 126).
- K'de bağsız parayla kapanmış karta yeni yılda karttan tahsilat (yasam 51 / 16) ya da iade (51 / 15): artan para devirlide başka karta gidiyor.
- plan-reader.mjs: yeni `addCardShares`, `cardsAt`'in açıklama yorumu ile işlevinin arasına girmiş; yorum yanlış işlevin üstünde kaldı.

## DOĞRULANMADI
- test/devir-p345e-matris-253 M74'te Nakit Akış ve takvim eski beklentide devirsizle eşitti, bu farkta BİLİNEN FARK yapılmış (:706-711). Farktan okudum; benzer iki örneğimde (m74.mjs) gerileme çıkmadı.

## DENENMEYEN
Ekran (tarayıcı) ve ekran görüntüsü; Excel'den yüklenmiş kart; tedarikçiye dönmüş cari ve ikinci şirket ayrı hücre olarak; mobil özet; carisiz kart; v2.5.2; TZ=UTC / Istanbul ayrımı; karta sonradan tek taksit ekleme. PDF yalnız R5 / I1 örneğinde.

Betikler: bu klasörde dk-ikikart-betik/ (koşulan yer /root/destek-ortam/dk-ikikart/b, ham çıktı ../tmp). Yedek dalı: claude/ajan-254-dk-ikikart
