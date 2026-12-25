# para-1 raporu (TASLAK)

İKİNCİ ÖLÇÜM HAZIR: ecf2080f3

ÖLÇÜM KAPISI HAZIR: 6bcc7e036 (önceki: 2d6c01699; aradaki tek program farkı ikinci devrin yazım anındaki kilit, 2d6c01699'da başlanmış ölçü geçerlidir)
Ölçülecek (iş emri 3.0): (a) devirden sonra programın açılışından sonraki İLK Cari Listesi, bugünkü koda göre fark < 1 sn · (b) yeni yıl dosyası en çok %10 büyür · (c) devrin toplam süresi (yalnız yazılır).
Taban: t255-zemin (822052f80). Devrin iş sonucu `gecmis: { satir, isaretli }` alanında kaç carinin geçmişinin yazıldığını ve işaretlendiğini verir. Sonuç gelene kadar 3.6-3.11'e geçilmedi.

## Açılış işi (ikinci ölçüm)
100 bin satırlık verinin kendi kopyamda (temiz-100k; taslak faturalar silinip, KDV mahsubu ön denetimi yalnız ölçüm betiğinde geçilerek; işçi doğrudan çağrıldı) `+` nedenleri: fatura durumu 1.060, fatura durumunun kalanı 106; sıra, kalem kimliği, vade, kalan, şüpheli, avans, kapsanan 0. Ayrışan satırların hepsi (i) Borç Yaz kalemlerinin fatura durumu (hiçbir ekran okumaz) ya da (ii) devirle taşınan Mevcut Borç kartının kapsadığı pay idi (gösterilen açık = kalan - kapsanan, iki yolda aynı). Düzeltmeden sonra işaretli 0 / 1.484.
Yazım süresi: aynı betikte profil collectHistory 3,3 sn + writeHistory 14,9 sn (cari başına üç kuyruk koşusu; ölçütün kendisi). Ucuz kısaltma bulunmadı, ayrı tur açılmadı.

## Commit'ler
- 3.0a = 08113eb5d (iletisi kabuk hatasıyla bozuk, içeriği doğru; doğru açıklama f662a006b'nin iletisinde).
- 3.0b = f662a006b.

## Kanıt (şimdiye kadar)
- 3.0a eski kod (822052f80): 8/17, 9 kırmızı; devredilmemiş dosyada taksitlere bölünmemiş kalan gecikmiş görünüyor (P42 "150 · 50,150", beklenen "0 · 200,150").
- 3.0a yeni kod UTC: 17/17.
- 3.0b eski kod: 24/36, 12 kırmızı; neden P48 50 / 150, P49 0 / 150, P48b 250 / 300, P49b 0 / 150, P50 200 / 300 (gelen / beklenen Gecikmiş 20.01).
- 3.0b yeni kod (f662a006b) UTC ve Istanbul: 52/53; tek kırmızı testin kendi süzgecindeydi (elle kurulmuş girdi, kartın satırı da listeye giriyordu), sonraki commit'te düzeltildi.
- 3.0b kuyruk komşuları (11 dosya): 357/357, beklentisi değişen test yok.

- P40 (8 tohum, 504 cari): yeni kod 8/8, fark a 0 · b 0 · c 0; eski kod 0/8, (a) 137 fark. Karşılaştırma dışı (iki kodda aynı davranış): kapanmış faturaya bağ (iş emri §9), devirden önce kapatılmış kart, Mevcut Borç kartını Ocak iadesinin küçültmesi.
- P01-P22, P30, P38, P47: iki dosyada elle hesaba eşit. Hâlâ kırmızı (kodu yazılmadı): P02 (3.9), P24 / P25 (3.8), P29 (3.10a).
- Beklentisi değişecekler (iş emri §6, henüz değiştirilmedi): devir-p345e-matris-253 M45, P01, KODLAR_2028; iki-kart-devir-254 K31j. Dördü de artık elle hesaba eşit.
- P40 ikinci yıl devrini de karşılaştırır (2028-01-20): fark 0. iki-kart-devir-254: 101/102, tek kırmızı K31j (beklentisi değişecek).

## Komşular: bizden bağımsız kırmızılar
- ZEMİNİN BİLİNEN KIRMIZISI (hesap adı 600 / 602; ana oturumun bilgisi, düzeltmesi claude/ajan-255-zemin'de): acilis-isareti-246, goc-246-iade-bagi, banka-210-goc-zinciri, c6on-surum-sinif, c6on-bulgu1; kapi-para-245 ayrıca denetleniyor. Dosyalara dokunulmadı. Ad dışında fark görülürse para-1'in bulgusu olarak buraya yazılır.
