GERİLEME / KARARA AYKIRI bulgu VAR — 1 ORTA (dosya 2.5.4'ün KENDİ devriyle devredilmiş). YÜKSEK yok.
İncelenen: t254-son5 (ace3aad17). Karşılaştırma: hiç devredilmemiş ikiz, 2.5.3 (v2.5.3 kopyası, kendi devri), t254-son4a (kendi devri).

## B1 — ORTA — devirden önce 'Borçta Kalsın' ile kapatılmış kartın şüpheli payı en eski borç sayılıyor
Aykırı: iddia (1); S-KD3-3 = a; sürüm belgesi §5 "borçların kendi tarihine göre dağılır". Belgede sınır olarak yazılı değil.
(a) GERİLEME (KG2): 01.12 kart 100 (vade 12.12) · 02.12 şüpheli 100 · 05.12 ikinci kart 300 (vade 10.01) · 10.12 şüpheli 150 · 15.12 ikinci kart kapatılır · devir · 08.01 ilk kart 10.06'ya yeniden dağıtılır.
    20.01 ve 20.02'de Gecikmiş: ikiz 150 · 2.5.3 150 · son4a 150 · YENİ 50. Bakiye 400, 120 / 128 ve Mutabakat aynı.
(b) DÜZELTMENİN KAPSAMADIĞI EŞ (KAP1; yeniden dağıtma yok): 01.12 fatura 400 (vade 10.06) · 02.12 şüpheli 400 · 05.12 kart 300 (vade 10.01) · 10.12 şüpheli 150 · 15.12 kart kapatılır · devir.
    Gecikmiş: ikiz 150 · 2.5.3 0 · son4a 0 · YENİ 0. (KG5: kart 2 taksit, ikinci kayıt Ocak'ta çıkarılır → ikiz 300 · üçünde de 200.)
Neden: server/lib/obligation-queue.mjs:371 — kapalı kartın payı taksitine konmaz (devirPlaces boş), own "" kalır; :379 kartı yazılı diye 'kesin' sayar; devirHoldDay "" her kayıttan eski olur, ilk kayıt bu payı alır.
En küçük öneri: 371'de `cardDay.get(id)` yoksa payın yazılı kartının günü (cardLines'ta planId = line.sourceId olanın date'i). Kendi kopyamda denendi: KG2 150, KAP1 150, KG5 300; 94 müşterilik seride ve 23 hücrede
yeni Gecikmiş / 120 / 128 farkı yok. Farktaki testler (I12, I15 dahil) öneriyle KOŞULMADI. 2.5.3 payında kart yazılı olmadığından o dosya etkilenmez (kod okuması).
Test boşluğu: K31–K31m'de kapalı kart hücresi yok; KG2 ve KAP1 eklenmeli.

## İddialar
(1) YANLIŞ — B1. Kapalı kart dışında ikizle aynı: 130 + 94 müşterilik iki seri ve yönlü hücreler; kalan farkların hepsi son4a'da da aynen var.
(2) DOĞRU, kod okuması: devir izi yoksa withDevir girdiyi aynen döndürür, holdDay hiç yazılmaz. Eski kodla devirsiz koşu yapılmadı.
(3) DOĞRU — 2.5.3 ile devredilmiş 6 müşteride (F1, F2, C1, C3, B1, X1) iki okuma gününde son4a ile bütün alanlar aynı.
(4) DOĞRU — yeniden dağıtma, taksit silme / vade / tutar, iade, kapatma, kapatıp açma, hareket silmede sıçrama yok. Geri yükleme denenmedi.
(5) Mutabakat bütün koşularda temiz; Ocak kilitli / kaldırılıp konmuşken ay sonu 120 / 128 ikizle aynı, kural farkı uyarısı yok. Kuyruk ile defter aynı dağıtımı okuyor.
(6) DOĞRU — ikinci devir, iki kez Devri Yenile, Devri Geri Al + yeniden devir tamamlandı; Yenile ve Geri Al sonrası 644'er alan düz devirle aynı. İkinci yılda B1'in eşi sürüyor (aşağıda).
(7) 250 / 600 / 150 örneği (150; ilk taksitte 50) ve 30 / 90 örneği (2.5.3'te 30) programda aynen çıktı. §5'in "kendi tarihine göre" cümlesi kapalı kartta doğru değil (B1).
Tedarikçi (7) ve şüphelisi olmayan müşteri (7): devirli dosyada son4a'dan fark yok.
Saat: gece 23.55'te, UTC ve Europe/Istanbul'da 23 hücre × 4 okuma = 1.288'er alan aynı.

## Karar çelişkisi
Taranan (kalıp araması): GECMIS-KARARLAR, DURUM-VE-DEVAM, 2.*-IS-LISTESI (2.5.4 hariç), docs/fatura. Kurala aykırı eski karar bulunmadı; B1 S-KD3-3 = a'nın eksik uygulanmasıdır.

## KULLANICIYA SORULMALI
Yok (yeni para kuralı gerekmiyor; ikizin sayısı kararla belli).

## SONRAKİ SÜRÜME
- İkinci devir, ilk devirden önce kapatılmış kartın payını kartsız yazar (server/lib/devir/plan.mjs:272, `kept` varken kart yok) → müşteri 'kesin değil' olur. P1, 20.01.2028: ikiz 150 · 2.5.3 0 · son4a 0 · yeni 0; B1 önerisiyle de 0.
- Kapalı kartlı müşteride Vade Takip'te ikizde olmayan ek satır, kart kalanında fark (son4a'da da aynı).

## DOĞRULANMADI
- B1 (a)'nın yeniden dağıtma dışında bir yolla da çıkıp çıkmadığı: 94 müşterilik seride (kapalı kartlı 25, iki ve daha çok kayıtlısı 6) başka örnek çıkmadı.

## DENENMEYEN
Taksite bağlı tahsilat, havale / POS yolu, senet, yurt dışı müşteri, uzun belge adı (kodda açıklamayı kısaltan yer görülmedi), Mahsup Et bağlı pay, silinen hareketin geri yüklenmesi, ekran, 2.5.2 dosyası, mutasyon koşusu, farktaki testler.
Test dişi (f) yalnız B1 üzerinden gösterildi; K31–K31m, I12, I15 için ayrı yanlış kod denenmedi.

## Betikler
/root/destek-ortam/dk5-supheli/betik: kosucu.mjs, uret.mjs (tohum 11 / 130 müşteri; KAPA=1 tohum 77 / 80 + 14), yon.mjs, yon2.mjs, yon3.mjs, yon4.mjs, karsi.mjs; çıktılar …/cikti. Örnek: `bash betik/kos.sh son5 li yon2 yeni`.
Tohum 11 serisinde sürücünün 'şüpheliden çıkar' adımı iki dosyada farklı kaydı seçebiliyordu (007, 093, toplam 120 / 128 farkı bundan); sonraki koşularda düzeltildi.
