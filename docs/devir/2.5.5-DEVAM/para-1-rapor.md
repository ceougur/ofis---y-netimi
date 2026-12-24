# para-1 raporu (TASLAK)

SÜREN: 3.1-3.5 çekirdeği yazıldı, ilk koşuları sırada; ölçüm kapısı HENÜZ HAZIR DEĞİL.

## Commit'ler
- 3.0a = 08113eb5d (iletisi kabuk hatasıyla bozuk, içeriği doğru; doğru açıklama f662a006b'nin iletisinde).
- 3.0b = f662a006b.

## Kanıt (şimdiye kadar)
- 3.0a eski kod (822052f80): 8/17, 9 kırmızı; devredilmemiş dosyada taksitlere bölünmemiş kalan gecikmiş görünüyor (P42 "150 · 50,150", beklenen "0 · 200,150").
- 3.0a yeni kod UTC: 17/17.
- 3.0b eski kod: 24/36, 12 kırmızı; neden P48 50 / 150, P49 0 / 150, P48b 250 / 300, P49b 0 / 150, P50 200 / 300 (gelen / beklenen Gecikmiş 20.01).
- 3.0b yeni kod (f662a006b) UTC ve Istanbul: 52/53; tek kırmızı testin kendi süzgecindeydi (elle kurulmuş girdi, kartın satırı da listeye giriyordu), sonraki commit'te düzeltildi.
- 3.0b kuyruk komşuları (11 dosya): 357/357, beklentisi değişen test yok.

## Komşular: bizden bağımsız kırmızılar
- ZEMİNİN BİLİNEN KIRMIZISI (hesap adı 600 / 602; ana oturumun bilgisi, düzeltmesi claude/ajan-255-zemin'de): acilis-isareti-246, goc-246-iade-bagi, banka-210-goc-zinciri, c6on-surum-sinif, c6on-bulgu1; kapi-para-245 ayrıca denetleniyor. Dosyalara dokunulmadı. Ad dışında fark görülürse para-1'in bulgusu olarak buraya yazılır.
