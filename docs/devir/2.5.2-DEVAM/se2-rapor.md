# SE2 — KC-35 köprüsü (cari koşucu + muhasebe sürücüsü) — rapor taslağı

Taban: `t252-se2-taban` = d207d1d20. Yedek dalı: `claude/ajan-252-se2`. Kâhinin beklentisine ve programın koduna DOKUNULMADI.

SÜREN KOŞU: (yok — her koşu bitince bu satır güncellenir)

## 0. NASIL BOZULUR (koddan ÖNCE yazıldı)

| # | Bozulma | Nasıl yakalanır |
|---|---|---|
| NB-1 | Adım yanlış kayda eşlenir: aynı caride iki POS tahsilatı (`tahsilat_iade` yanlış satışı iade eder) | POS satışı tahsilat adımının KENDİ hareket kimliğinden (`account_entries:<id>`, not = adım id) aranır, cari / tutar ile değil; d76'da p1 / p2 ayrı carilerde, d77'de üç tahsilat — iade sonrası her tahsilatın kalanı kâhinle karşılaştırılır; mutant M3 (POS tahsilatı havale ucuna) ve kimlik karışması kırmızı vermeli |
| NB-2 | Aynı adlı iki cari: adım ad ile eşlenir | koşucu cariyi senaryodaki ANAHTARLA (`ids.cari[a.cari]`) tutar, adla aramaz (değişmedi); c14d aynı ad senaryosu tabanla aynı sayı vermeli |
| NB-3 | Program reddeder ama koşucu başarı sayar (ders 3) | `durum()` HTTP kodundan yazılır (200 → ok, 409 → ret); iade adımında satış bulunamazsa adım "hata" + okuma hatası yazılır, "ok" YAZILMAZ; mutant M2 (aşan iade reddi başarı sayılır) kırmızı vermeli |
| NB-4 | Ret nedeni ileti METNİNDEN okunur, metin değişince kayar (KİLİT TUR 4b-1 Dönem Kilidi iletisini değiştiriyor) | neden YALNIZ yanıtın `code` alanından (`pos-refund-exceeds` → "S-SUR-1", `doubtful-writeoff-balance` → "S-DKM2-2"); kodsuz ret → "kod:yok" (metne bağlanmaz — BAŞ MİMAR KARARI GEREKİYOR'a yazılır); mutant M5 (neden yanlış alandan) kırmızı vermeli |
| NB-5 | 'program özelliği yok' işareti gerçek eşleme hatasını gizler | işaret YALNIZ Gider Ödemesi adımlarına (`odeme {gider: true}`, `odeme_duzenle`, `karsiligini_yaz`, `<ödeme>:k` hedefli ve GÖ ödemesini hedefleyen silme / düzeltme / geri yükleme); işaretli adım programa GÖNDERİLMEZ ve çıktıda senaryo / adım / paket görünür; GÖ paketi etiketi yalnız o senaryoda ilk GÖ adımından SONRAKİ farka ya da Y35-7 etiketine verilir; mutant M4 (işaret GÖ olmayan adıma) kırmızı vermeli |
| NB-6 | Aşan POS iadesi: program kabul eder, kâhin RET | d76 i3 (180 > kalan 179) — program `pos-refund-exceeds` 409 vermeli; vermezse PROGRAM BULGUSU |
| NB-7 | Kilitli dönemde adım | d77 (kilitli tahsilatın > L iadesi — kâhin SUSAR); kilitli tarihli iade programda `period-locked` 409 → "ret" yazılır, başarı sayılmaz |
| NB-8 | İki saat dilimi | her koşu UTC + Europe/Istanbul; gün sınırında POS satış günü / iade günü kayması iki TZ'de aynı sayıyı vermeli |
| NB-9 | Sunucu yeniden başlatma / yedek geri yükleme sonrası kimlik eşlemesi | POS / banka kimliği senaryo başına bir kez kurulur ve `ids` içinde tutulur; yeniden başlatmada (yedek geri yükleme adımları) satış yine hareket kimliğinden aranır (önbellekte satış kimliği TUTULMAZ) |
| NB-10 | GÖ adımı sonraki adımların kimliğini kaydırır | GÖ adımı gönderilmediği için `ids.hareket[<gö>]` YOK; ona dayanan adım (sil / düzelt / geri yükle / `:k`) da GÖ işaretlenir (zincir) — "okuma hatası" ya da yanlış hareketi silme olmaz |
| NB-11 | Muhasebe: yeni olay türü sürücüde atlanır ya da düz ödeme gönderilir | `odeme {gider_odemesi}`, `duzenle`, `karsiligini_yaz` olay türleri ayrı durumla ("bekleyen", kimlik `GÖ …`) yazılır; öz denetim bozması "yeni olay türü atlanır" kırmızı vermeli |
| NB-12 | Muhasebe: `POS_IADE_ASIMI` reddi programın başka bir 409'uyla AYNI sayılır | ikisi de ret olduğunda kâhin kodu `POS_IADE_ASIMI` ise program kodu `pos-refund-exceeds` olmalı; değilse KOD_FARKLI (kırmızı); bozma "eşleme bozulur" kırmızı vermeli |
