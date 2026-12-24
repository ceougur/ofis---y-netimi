# 2.5.4 dar kontrol — şüpheli tutarın dağıtımı (t254-son4a..t254-son4b)

**GERİLEME / KARARA AYKIRI bulgu VAR** — 2.5.3 ile devredilmiş dosyada (bu sürümün kendi devrinde bir ender durum dışında yok).
Sayılar TL. Betikler `dk4-supheli-betik/` (kök: /root/destek-ortam/dk4-supheli; ham çıktı `cikti/`).

## ORTA-1 — 2.5.3 ile devredilmiş dosyada iki şüpheli kaydı olan müşterinin Gecikmiş'i bozuluyor (kararın kendi örneği)
Aykırı: S-254-IKI-SUPHELI = A; iddia (4) "yayındaki sürümün doğru gösterdiği hiçbir sayı bozulmaz".
Adımlar (K31): 01.12 fatura 400 (vade 10.06) · 02.12 400 şüpheli · 05.12 fatura 300 (vade 10.01) · 10.12 150 şüpheli · 05.01 devir 2.5.3'ün gerçek koduyla · dosya yeni kodla açılır; Ocak'ta işlem gerekmez.
| Gecikmiş 28.01 | ikiz | 2.5.3 | eski | yeni | yeni + Devri Yenile |
|---|---|---|---|---|---|
| K31 | 150 | 150 | 150 | **0** | 150 |
| N1: 1.000 (10.05) · 300 ş. · 200 (10.01) · 120 ş. | 80 | 80 | 80 | **0** | 80 |
| N2: 1.000 · 1.000 ş. · 200 (10.01) · 120 ş. · 80 (15.01) | 160 | 160 | 160 | **80** | 160 |
| N3: N1, ilk borç taksit kartı 3×100 | 80 | 80 | 80 | **0** | 80 |
| H1: 400 (10.06) · 100 ş. · Borç Yaz 50 (01.04) · 50 ş. · 12.01 ikinci kayıt Şüpheliden Çıkar | 0 | 0 | 0 | **50** | 0 |

Kök neden: server/lib/obligation-queue.mjs:1724. 2.5.3'ün şüpheli payı (`k`) faturasını yazmaz, `day` "" olur ("en eski"): ilk kayıt, ikinci kaydın payını da alır; ikinci kayıt, belge günü artık bilinen
şüphesiz faturayı tutar. Eski kodda pay KAYDIN gününde (`born`; obligation-input.mjs:210-223), kalem devrin gününde doğduğundan her kayıt önce kendi payını buluyordu.

## ORTA-2 — aynı kök: kilitli Ocak'ta yeni 'Kural Değişikliği Farkı', Mutabakat Testi kırmızı
Aykırı: iddia (3) (uyarı eskisinden fazla olmaz; kilit arkasındaki aylar değişmez). Adımlar: K31 + 08.01 ikinci faturaya bağlı tahsilat 100 · 2.5.3'te Ocak kilitlenir · yeni kodla açılır.
02.02: 2.5.3 ve eski kod uyarı 0, Mutabakat tamam; **yeni kod 1 uyarı (120 ↔ 128, 100), Mutabakat Testi bozuk**. Kilit kaldırılıp yeniden konunca uyarı gider ama Ocak sonu 120 / 128 500 / 2.100 → 600 / 2.000 olur.
(Yeni sayı ikizinkidir: 2.5.3'ün kaydı düşürmemesi yanlıştı; sorun kapanmış aya dokunması ve uyarı.)

## ORTA-1 / 2 için en küçük öneri (kendi kopyamda denendi, `oneri.diff.txt`)
Müşterinin önceki sürümden payı varsa (`k`, eksiz, kartını yazmayan `t`) şüpheli dağılımı `born` ile (eskisi gibi); yoksa yeni kural. Sonuç: K31, N1–N3, H1 doğru; kilit uyarısı 0; 2.5.4'ün kendi devrinde
75 müşterinin hepsi ikizle aynı. BEDELİ: K10 düzelmesi geri gider (130, yine BİLİNEN SINIR; K10 hücresi bu öneriyle koşulmadı) ve 2.5.3 dosyasında yeni kodun rastlantıyla düzelttiği 2 müşteri (6, 13) 2.5.3'teki gibi kalır; hepsi Devri Yenile ile düzelir.
Yalnız payın `born`'una dönmek YETMEZ (K31 yine 0).

## DÜŞÜK-1 — geriye tarihli Mevcut Borç kartı (2.5.4'ün kendi devri)
Aykırı: iddia (1). 01.12 fatura 100 (20.01) · 07.12 60 şüpheli · 08.12 fatura 200 (12.01) · 09.12 ikisi Mevcut Borcu Taksitlendir ile karta, Kayıt Tarihi 05.12, ilk taksit 15.02 · 10.12 fatura 90 (08.01) · devir.
Gecikmiş 28.01: ikiz 30 · 2.5.3 30 · eski 30 · yeni **90** ('sadece-bakiye' devrinde de). Kart devirsizde kapsadığı son borcun gününde (08.12), devirde Kayıt Tarihi'nde doğmuş sayılıyor. Çok ender; öneri: SONRAKİ SÜRÜM / BİLİNEN SINIR.

## İddialar
1. Devirli = devirsiz: DOĞRU (2.5.4'ün devri; DÜŞÜK-1 hariç). Tohum 1, 75 müşteri × 3 gün × 8 alan: ikizden fark 0 (eski kodda 40). İkizle eskide aynı, yenide farklı: 0. Kilitli seri (60 müşteri): yeni gerileme 0.
2. Devirsiz dosya: DOĞRU — eski ↔ yeni fark 0 (75 müşteri + 11 elle örnek; kabul / ret dahil).
3. Kuyruk = defter, kilit: 2.5.4'ün devrinde DOĞRU (120 / 128 ve ay sonları ikizle aynı, Mutabakat hep temiz); 2.5.3 dosyasında YANLIŞ (ORTA-2). 60 müşterilik rastgele kilitli seride uyarı eski 0, yeni 0.
4. 2.5.3 dosyası: YANLIŞ (ORTA-1). Rastgele seride 2.5.3'ün doğru, yeninin yanlış gösterdiği 5 hücre: Gecikmiş 1 (müşteri 58: 0 → 40; bu fark), öbür 4'ü eski kodda da var (31, 40; bu farkın işi değil).
5. İkinci yıl, Devri Yenile ×2, Devri Geri Al: DOĞRU — 60 müşteri, hiçbiri durmadı; devir günü ve yenileme sonrası ikizle eskide aynı, yenide farklı: 0. Geri Al sonrası bakiye, şüpheli, kayıt, kart 05.01.2028 ikiziyle aynı.
6. Belge: kapanan iki sınır 2.5.4'ün devrinde kapandı. Eklenen sınır cümlesi (320 / 220) DENENMEDİ. 2.5.3 ile devredilmiş dosyanın Devri Yenile gerektirdiği yazmıyor (düzeltme alınmazsa yazılmalı).

## Karar çelişkisi — VAR
Koddaki eski karar, server/lib/obligation-input.mjs:210-213 (2.5.2 D4a TUR 6 — İş 5), AYNEN: "devrin ŞÜPHELİ açılış satırı … kuyrukta şüpheli kaydın GÜNÜNDE doğmuş sayılır (M13 holdDoubtful 'kayıt gününe kadar doğmuş kalemler önce')";
:217 (2.5.3 P4a, S-BRLD-2 = A): "her parça kaydın gününde doğmuş sayılır". Yeni satır bunu `day` ile eziyor. 2.5.4'ün kendi devrinde sonuç ikizle aynı; 2.5.3'ün dosyasında bozuyor. Öneri iki kararı da korur.

## Testin dişi
K31–K31i yalnız 2.5.4'ün KENDİ devrini, yalnız ilk yılı (`ilkYil: true`) ve kilitsiz dener. Geçirdiği yanlış kod: bugünkü kod (ORTA-1, 2). Eksik: 2.5.3 ile devredilmiş K31; aynısı Ocak kilitli + ikinci faturaya bağlı tahsilat.
I12'nin 2.5.3 dosyasında iki şüpheli kaydı olan müşteri görmedim (okunan hücre adları; K31 ailesi listede yok).

## KULLANICIYA SORULMALI
Yeni para kuralı yok. Yalnız öneri alınırsa K10'un yeniden BİLİNEN SINIR olması gösterilmeli.
## SONRAKİ SÜRÜME
DÜŞÜK-1; devirden sonra Alacak Yaşlandırma dilimi (tohum 2 müşteri 37: 110 / 137 yerine 83 / 164; tohum 3 müşteri 5) — ikisi de eski kodda aynı.
## DOĞRULANMADI
`day` / `born` okuyan öbür yerlerin hepsi tek tek okunmadı; 2.5.4'ün devrinde ikizden fark 0 olması dolaylı kanıttır.
## DENENMEYEN
Karşılıksız çek, faturasız stok, alıştan iade, 2.5.2 ile devredilmiş dosya, 2.5.3 devrinden sonra 2.5.4 ile ikinci yıl devri, 2.5.3 dosyasında Devri Geri Al, ikinci yılda kilit, iki saat dilimi, ekran, Windows. Devirsiz eski ↔ yeni yalnız tohum 1 ve elle listede.
