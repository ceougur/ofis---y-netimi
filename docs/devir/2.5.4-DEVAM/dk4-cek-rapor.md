**GERİLEME / KARARA AYKIRI bulgu YOK** (t254-son4b = 7155d1512; bu farkta YÜKSEK / ORTA / DÜŞÜK bulgu üretilemedi).

## Kanıt
- Fark testi (`dk4-cek/fark.mjs`, tek tohum, 340 senaryo: 170 satış + 170 alış; 2–3 evrak, komşu fatura, ciro, 13 işlem türü; başlangıç dört sürümde birebir aynı). 2.5.3 / son3 / eski / yeni:

| | satış | alış |
|---|---|---|
| 200 / 200 / 200 / 200 | 138 | 123 |
| 409 / 409 / 409 / 409 | 10 | 18 |
| 409 / 409 / **200** / 409 (eskinin açığı, kapanmış) | 19 | 17 |
| 409 / 409 / 200 / **200** (yalnız değişmeyen onaylı ikiz) | 3 | 12 |

  Karar metninden yazılmış beklenen: yeni 0, eski 36 uyuşmazlık. Kabul edilenlerde yazılan evrak 2.5.3 ve son3 ile aynı (0 fark). Mutabakat dört sürümde tamam.
- Ret: yeni sürümün 64 reddinde oturum / denetim / istek kimliği dışındaki bütün tablolar önce = sonra; ayrıca 8 elle durumda BÜTÜN tablolar aynı, yayımlanan olay 0.
- Elle durumlar (`elle.mjs`) 2.5.3, son3, yeni: çıkış 0.

## İddialar
1. DOĞRU, bir ender istisnayla (aşağıda SONRAKİ SÜRÜME 1; bu farktan önce de vardı). Tutar, vade ve cari değişince onaylı ikiz sorulmaz; no / tür / banka / hesap değişince sorulur.
2. DOĞRU.
3. DOĞRU: [I9, I1] kabul, aynı no'lu ikinci satır 409. Vadesi önceye alınmış çekin ikinci satırı 400 (son3 ile aynı hüküm).
4. DOĞRU: yeni fatura, taslağı kaydet, Seçilenleri Kaydet (ikizli 2 taslak kaldı, 1 kesildi), başka faturanın çek kimliğiyle gelen satır → 2.5.3 ile aynı. Tekrarlayan yalnız koddan.
5. DOĞRU: +1.000 açık fatura Toplam Alacak'ı 1.000 artırır (fatura cariden gelir, ayrıca sayılmaz). Alıcı düzeltme yolu vergi no'lu / no'suz ara cari × çekli / çeksiz ve taslakta belgeyi, listeyi, keşideciyi düzeltir. Bağlı tahsilat varken 400 `invoice-bonded`; ileti ne yapılacağını söyler. Devir Raporu: Muhasebe arşiv şeridinde düğmeyi görür, rapor 200 (ekrandan: senaryo-p3a-devir-253, 30 / 0).

## Karar çelişkisi
GECMIS-KARARLAR, DURUM-VE-DEVAM, 2.5.4 / 2.5.5 dışındaki iş listeleri, docs/fatura ve sürüm belgeleri anahtar sözcükle tarandı (37 dosya): aykırı karar bulunmadı.

## KULLANICIYA SORULMALI
Yok.

## SONRAKİ SÜRÜME
1. Çek Hesabı'nın ADI değiştirilmişse, Düzenle'de aynı hesaptan aynı no ile eklenen satır sorulmaz: 2.5.3 409, son3 / eski / yeni 200 (`ad.mjs`: K7/Ziraat · Yeni Ad + K7/Ziraat · Üçüncü Ad). Bu farkta doğmadı, 2.5.4'te doğdu: değişmeyen çek eski hesap adını koruyor (invoices.mjs:3712), denetim ise ada bakıyor (cheques.mjs:487-493). Yayındaki 2.5.3 de aynı durumda ikinci bir YENİ faturayı kabul ediyor. Öneri: hesaplı çekte denetim hesap kimliğine de baksın.
2. K7'nin dişi: üç mutant yaşadı (duzenle-korunur-254 + cheques-overview 30 / 30 geçti): `same()`'ten "bank" çıkarılınca; denetim yalnız Düzenle'de kalınca; denetim alışta kapatılınca. Eksik testler: yalnız banka / hesap değişen satır, yeni faturada ikiz no, alış tarafı. Tür, aynı kimlik ve son satır mutantları K7'de beklenen nedenle yakalandı (iletileri okundu: beklenen 409 yerine 200).

## DOĞRULANMADI
Yok.

## DENENMEYEN
Fatura ve çek formu ekrandan (yalnız API); tekrarlayan faturanın zamanlanmış üretimi; e-Belge açıkken; Windows; tam npm test. Yaşayan üç mutant öbür testlerle koşulmadı.
Sapma: `git worktree add` ortamın yalıtım kuralınca engellendi; eski kod kendi ağacımdan `git archive` ile düz kopya çıkarıldı. Ana yanıt 25 dakikayı aştı (yük sırası).
