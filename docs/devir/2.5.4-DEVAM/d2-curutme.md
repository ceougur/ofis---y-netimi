# D2 tasarım notunun çürütmesi (yalnız okuma; kod son3 = 1b62dd023)

Hiçbir program / test / betik koşulmadı. "Üretilmiş" denenler dk-msuxc'nin ham çıktısıdır (claude/ajan-253-dk-msuxc, docs/kanit/2026-12-21/dk-msuxc).

## HÜKÜM
Kök nedenler (S2, S3, kapanış) doğru. Not olduğu gibi uygulanamaz: beş yeri düzelmeli.

## A. Düzelmesi gerekenler (ağırlık sırasıyla)

1. **Yeni yılda taksiti yeniden dağıtılmış kart SESSİZ yanlış olur (notta yok).** renew.mjs:255-260: oturumda değişen satır yeni yılda YOKSA durmaz, 'yeni-yilda-silinmis' listesine yazılıp geçilir; listeyi kimse okumaz.
   Yeni yılda Otomatik Dağıt taksitleri silip yeni kimlikle yazar (plans.mjs:812-818, 1330); toplam değişmediyse plans satırına dokunmaz (:1315-1328), faturalı ve devirli kartta serbesttir (:1318, :1322 yalnız toplam değişince reddeder).
   Örnek: kart 1.000; yeni yılda 4 × 250 dağıtılmış; oturumda 300 iade bir taksiti yalnız KÜÇÜLTÜR. invoice_id listeye girince plans satırı karşılaştırmadan geçer, toplam 700 olur, altında 4 × 250 = 1.000 kalır. Bugün durak bunu örtüyor.
   Notun 3. maddesi yalnız oturumda SİLİNEN satırı ele alıyor. Gereken: `plan_items` için 'yeni yılda yok' da iki-yerde durağı. Yeni kabul hücresi ister.

2. **Hücre 5'in beklentisi karardan ya da devirsiz dosyadan gelmiyor.** Ocak'ta 'Hangi Taksite' seçilerek alınmış tahsilat gündelik iştir; not orada durmayı seçiyor ve ileti yine yanlış olur ('kart yeni yılda değiştirilmiş').
   Programın kendi kuralı bağlı taksiti silmez, 0'a indirir (cutPlan, plans.mjs:903-905). Devirsiz dosyada iade durmadan yazılır.
   İki kâhin ayrı sayı verir: 'iade önce' → yalnız Şubat 300; 'iade Ocak tahsilatından sonra' → Ocak'ın açığı 650, dağılım 50 / 250. Ders 43: hangi sonucun beklendiği kullanıcıya sorulmalı ya da durak BİLİNEN SINIR diye yazılmalı.

3. **Kilidi Bitir'in koyması anlatıldığı yerde yapılamaz.** `finishSessionFreeze` iş parçacığında `servicesFor` ile çalışır (devir-worker.mjs:52-63): defter hizmeti `invoices` ve POS verilmeden kurulur → `relockCards` içindeki `invoices?.relockOwnCards` SESSİZCE hiçbir şey yapmaz (ledger.mjs:712-719).
   `job.kilit` de iş parçacığına gitmiyor (devir.mjs:1472 workerJob'da yok). Seçenek A oturum örneği kapanmadan ÖNCE, o örneğin kendi kilit yoluyla yapılmalı (devir.mjs:1466'dan önce). Hücre 12 bunu yakalamaz: '10.12 kaydı düzeltilir' kart yeniden kurmaya girmez; iade içeren ikinci veri gerekir.

4. **S3'ün ölü iz listesi eksik.** Silinince satırı duran ve notta olmayanlar: `doubtful_receivables` / `doubtful_provisions` status='cancelled' (doubtful.mjs:1357, 1363, 1375) ve `bank_plans` status='cancelled' (vouchers.mjs:981). Üçü de A sınıfı ve tarihli (plan-reader.mjs:69-71).
   Faturada sorun yok: Sil satırı kaldırır (invoices.mjs:4572-4573).

5. **Hücre 10 ve 11 notun kendi kuralıyla çelişiyor.** Valörü bugün ya da öncesiyse POS satışı girilirken gün fişi AYNI işlemde yazılır (pos.mjs:606), silinince ters kaydedilir (:775, :782-800) → Ocak tarihli iki gerçek fiş kalır → 'ters kayıtlı fiş durdurur' kuralıyla Bitir yine DURUR.
   Yenile her zaman yeni yılda yapıldığından bu sık hâldir. Hücre 10'a 'valör > bugün' yazılmalı ya da beklenti 'durur' olmalı. Hücre 11'de gün fişi `fin_events` / `bank_lines`'ta da 'geç' sayılır; yalnız POS satırını yeniden adlandırmak eski iletiyi kaldırmaz.

## B. İddia iddia
| İddia | Hüküm | Kanıt |
|---|---|---|
| S2 kök nedeni (invoice_id listede yok) | DOĞRU | renew.mjs:57, 172-178, 242, 261; apply.mjs:785-786; a6 ham çıktısı (taban dolu, canlı boş) |
| İade bağı değiştirmez, toplamı küçültür | DOĞRU | plans.mjs:899-911, 917-926 |
| Listede eksik tek alan plans.invoice_id | DOĞRU | apply.mjs UPDATE'leri + linksAfter (plan-reader.mjs:351-381): D / kart tablolarında başka yazım yok |
| Yalnız ekleme bağı diriltmez | DOĞRU | renew.mjs:241-242, 265 aynı `compare` |
| Yazmada bırakan kod: 1'i geçer, bağ KALICI olur | YANLIŞ | integrity.mjs:873-875 (fatura yok → kırmızı), devir-worker.mjs:332-335 durdurur; hücre 1 de kırılır |
| Silinen taksit yeni yılda kalır; denetim görmez | DOĞRU | renew.mjs:268; integrity.mjs:624-640. 'Üretilmedi' eksik: a6'da iadeden sonra orta taksit (15.11) oturumda silinmiş, canlıda duruyor |
| S3 kök nedeni | DOĞRU | event-copy.mjs:77-81; renew.mjs:95-101; tek neden olduğu koşulmadı |
| Ocak tarihli yaşayan HER kayıt durdurur | YANLIŞ | renew.mjs:95: `plans` / `plan_items` geç sayılmaz; oturumda açılan Ocak kartı :252'de yeni yıla eklenir |
| Kilit geri konmazsa arşiv etkilenmez | GÖSTERİLEMEDİ | Kartın boyu güncel kilide bağlı (invoices.mjs:2427-2439, 3004); not §2'de 'sayı değiştirebilir' diyor (çelişki) |
| D-1 | DOĞRU (düştüğü satır gösterilemedi) | ledger.mjs:854; devir.mjs:1466; b1 s5 |
| Kapanışta oturum örneği unutulmuş | DOĞRU | app.mjs:978, 1681-1683 |
| Göç gerekmez | DOĞRU | v2.5.2 renew.mjs:54 aynı liste; şema değişmiyor |

## C. Kabul hücreleri
- 1, 2, 3, 6: KİLİTSİZ dosya olduğu yazılmalı. Kilit 31.10'dayken yazılan 18.11 iadesi kartı küçültmez ve Bitir bugün de geçer (a3 'kilitli' satırları) → kilitli veride hücre ayırt etmez.
- 1: aritmetik doğru (400 / 100 / 400; kalan 500). Yalnız UPDATE yolunu sınar.
- 2: 'hangi yanlış kod geçer' gerekçesi yanlış (B tablosu); hücre yine değerli.
- 3: doğru ve ayırt edici. 5: beklentisi dayanaksız (A2). 10, 11: A5. 12: A3.
- 4: iade 700 Şubat taksitine dokunmaz; hücreyi üretecek iade tutarı (ör. 800) yazılmalı.
- 9: 'tabana bakmayan kod (b)'de sessiz geçer' YANLIŞ: silinen `cash_entries` satırı tabanda Ocak tarihiyle durduğundan ayrıca geç sayılır (renew.mjs:90, 96) → Bitir yine durur; hücre o yanlış kodu YAKALAMAZ (beklentisi doğru).
- EKSİK: yeni yılda yeniden dağıtılmış kart (A1); şüpheli kaydı ve planlı işlem gir + sil (A4).

## D. En küçük mü?
- S2: tek alan + silinen taksit + 'yeni yılda yok' birlikte en küçük güvenli bütün. (b) şartındaki 'devrin kendi bağı ayrılsın' için gerekli olduğu bir yol GÖSTERİLEMEDİ: oturumda K sonrası tahsilatın bağı değişirse k-sonrasi zaten durdurur; tek aday, POS izi satırıdır.
- S3: fin_events koşulu tek başına bulguyu kapatır; öbür tablolar eklenecekse A4'tekiler de girmeli.
- Kilidi Bitir'in koyması en küçük değil; ayrı parça ya da B (hatırlatma).
