# DAR KONTROL dk-msux — RAPOR (t253-son-aday..t253-msux-aday, 790e876ff)

Kilit gidiş gelişinin para sonucu sağlam: dört kilit biçiminde ve KDV mahsuplu akışta yeni yıl, aynı adımları devirden önce yapan kâhinle birebir aynı çıktı; 'Kapatılacak Fatura'nın Kalan'ı da 22 cari biçiminde ekranın gösterdiği satırlarda devirsizle aynı.
Buna karşın kullanıcıya verilen adımın uygulanamadığı iki ORTA bulgu yeniden üretildi: dondurma sürerken Yönetim'deki Bitir düğmesi ve etkin Kural Farkı Düzeltme Fişi olan dosya.
**HÜKÜM: KARARA AYKIRI ya da GERİLEME bulgusu VAR — YÜKSEK 0, ORTA 2 (ikisi de KARARA AYKIRI), GERİLEME 0.**

Betikler ve ham çıktılar: `docs/kanit/2026-12-21/dk-msux/` (ortak yardımcı `ort.mjs`, veri `veri.mjs`).

## BULGU 1 — ORTA, KARARA AYKIRI (yorum 2, 4, 5): dondurma sürerken Yönetim'deki Bitir çıkmaza sokuyor
- **Yol (ekrandan):** oturumda kilit 31.12'ye geri konur, dondurma 5 sn'yi aşar, kullanıcı Yönetim › Yıl Sonu Devri'ndeki İKİNCİ Bitir düğmesine basar. Şeritteki Bitir'in bekletme denetimi (`kilitDurumu`) bu düğmede yok.
- **Sonuç:** Bitir 'Dönem Kilidi Dondurması Sürüyor' nedeniyle durur ve oturum yeniden açılır. Kartın adımı "Düzeltme oturumunun üstündeki şeritte Dönem Kilidi'nde dondurmanın bitmesini bekleyin." Oysa dondurma artık hiç sürmez: koşu `3:freeze:2026-12-15→2026-12-31:pending`, `running:false, active:false`; 7,5 sn boyunca ilerleme yok.
- **Adım aynen uygulanınca** (bekle, yeniden Bitir) aynı kart yine gelir. API'de ve ekranda ikinci deneme de durdu. Çıkış yalnız kilidi yeniden kaydetmek: `kilidi yeniden kaydedip Bitir: done`. Bunu kart söylemiyor, yalnız şeritteki pencere söylüyor ("dondurulmadı; kilidi yeniden kaydedin").
- **'Nereye'** satırı aynı kartta 'Yönetim › Sistem › Dönem Kilidi' yazıyor; bağlantı çalışma yılının kilit kartını açıyor (#system).
- **Şeritteki Bitir de** bekleyen ama sürmeyen koşuda uyarmıyor, onay penceresini açıyor.
- **Karar (A), AYNEN:** "ne oldu (kayıt / cari / tutar / tarih), devir neden duruyor, ne yapmalı, nereye gidilecek".
- **Yeni ↔ eski ↔ kâhin:** yeni kod durur ve bekleyince de durur. Eski kodda oturumda kilit değişmediği için bu durma oluşmuyordu (kod okuması; eski kopyada koşulmadı). Kâhin karşılığı yok; çalışma yılında arka plan yazıcısı açık olduğundan dondurma kendisi sürer.
- **Olasılık:** dondurma 5 sn'den uzun sürmeli. Kaynaktaki nota göre 100.000 satırda ~8 sn (ledger.mjs:731 civarı); ben test kancasıyla uzattım, büyük veride ölçmedim. Küçük şirkette oluşmaz. Veri bozulmuyor.
- **Betik:** `s4-kimlik-dondurma.mjs` (TZ=UTC ve Europe/Istanbul aynı sonuç), `s7-ekran.mjs`; görüntü `ekran/06`–`10`.
- **Kök neden:** `server/routes/ledger.mjs:533` `oturumKilidiDegisti` bellekte. Bitir oturumun örneğini kapatıyor, yeniden açılan örnekte `false`, `canWrite` (538) dondurmayı ve açılış onarımını atlıyor. `client/assets/hof-devir.js:1595` `yenileBitir` `kilitDurumu`'nu çağırmıyor; `kilitDurumu` yalnız `active` iken bekletiyor. `preflight.mjs` `yenileAdimi` adımı çeviriyor, 'nereye'yi (367–371) çevirmiyor.
- **En küçük düzeltme:** (1) oturum örneğinde bekleyen koşu varsa yazma izni açık sayılsın ve dondurma sürdürülsün; bu, kartın "bekleyin" adımını doğru yapar ve iki düğmeyi de kapsar; (2) Yenile bağlamında `donemKilidi` hedefi `oturumKilidi`ne çevrilsin; (3) isteğe bağlı: `yenileBitir` de `kilitDurumu`'nu kullansın.

## BULGU 2 — ORTA, KARARA AYKIRI (yorum 1, 4): etkin Kural Farkı Düzeltme Fişi olan dosyada oturumun kilidi yeterince geriye alınamıyor
- **Veri:** depodaki gerçek 2.4.9→2.5.1 dosyası (`test/fixtures/d4a13-dka611/v249-251.sqlite.gz`), kancasız.
- **Durum 1 (k31):** kilit 31.12'de. Program devirden önce kendi adımlarıyla fişi 31.12.2026'ya yazdırır (2.400,00 TL), kilit 31.12'ye döner, devir tamam. Oturumda 20.12 tarihli kayıt 409 alır ve "19.12.2026 yazıp Kilitle'ye basın" denir. Kilit 19.12 → **409 rule-diff-correction-active**.
- **Durum 2 (kasım):** fiş 01.12.2026; 15.11 tarihli kayıt için kilit 14.11 → aynı 409. Fişin düzelttiği günden sonraki günler (aynı dosyada 20.12 kaydı için 19.12) sorunsuz: 200.
- **Ret iletisinin adımı oturumda yapılamıyor:** "Kural Farkı Düzeltme Fişi'nde … Ters Kaydet'i seçin" → oturumda `POST /api/admin/ledger/vouchers/:id/reverse` **403 devir-renew-read-only**; düzeltme fişi ucu da 403. 'Nereye' Yönetim'e gönderiyor (çalışma yılı, bakımda).
- **Kâhin tarafı:** aynı kilit isteği devirden önce de 409, fakat Ters Kaydet ucu orada açık. Kâhin akışını (ters kayıt → 19.12 → düzelt → yeniden fiş → devir) uçtan uca koşmadım.
- **Karar (E1), AYNEN:** "ret iletisinin iki adımı oturumda uygulanamıyordu; tek çıkış Devri Geri Al'dı." Bu dosyalarda durum sürüyor. BAŞ MİMAR YORUMU (1)'deki "sonuç, aynı adımların devirden önce yapılmış hâliyle aynı" iddiası bu sınıfta kurulamıyor.
- **Eski kod:** kilit ucu oturumda tümüyle kapalıydı, yani gerileme değil.
- **Betik:** `s9-etkin-fis.mjs` (kasim | k31; k31 iki saat diliminde aynı). Kök neden: `renew.mjs:32` `RENEW_WRITE_ALLOWED` fiş uçlarını içermiyor; `lib/lock-guide.mjs` iletisi oturumu bilmiyor.
- **En küçük düzeltme:** oturumda bu ret için uygulanabilir cümle (aşağıda A).

## KULLANICIYA SORULMALI
**Etkin düzeltme fişinin düzelttiği dönemdeki kayıt oturumda nasıl düzeltilsin?** (Bu veride: fiş 31.12.2026, 2.400,00 TL; geç gelen kayıt 20.12.)
- **A (öneri):** kural değişmez, yalnız ileti doğru yolu yazar: "Bu dönem oturumda düzeltilemez; oturumu Vazgeç ile kapatın, Devri Geri Al ile dönün, fişi ters kaydedip düzeltin, yeniden devredin." Sonuç: 20.12 kaydı ancak Devri Geri Al ile girer. Az kod, para yoluna dokunmaz.
- **B:** Ters Kaydet ve Kural Farkı Düzeltme Fişi uçları oturumda açılır. Sonuç: 20.12 kaydı oturumda girebilir, 2.400,00 TL'lik fiş yeniden yazılır. Yeni yazım yolu; kâhin ve dar kontrol ister, bu sürüm için geç.
- **C:** Uç durum böyle kalsın (BİLİNEN SINIR olarak yazılır). Sonuç: kullanıcı yapılamayan adımı okur.

## DÜŞÜK (sonraki sürüm)
1. Yönetim'deki Bitir onayında 'kilit geri konmadı' hatırlatması yok (`hof-devir.js:1597`); sonuç yine kâhinle aynı.
2. Kilit geri konmadan bitirilen yenilemeden sonraki oturum 29.12 kilidiyle açılıyor (kaynak önceki yenilemenin dosyası): `iş kilidi 2026-12-29`, 30.12 kaydı kilit adımı olmadan 200. Pencerenin metni o durumda kilidi "yeniden 29.12.2026 gününe" aldırır. Açılış (795) ve arşiv kilidi (31.12) doğru (`s6-001.txt`).
3. Fatura kartındaki "Silmek / Düzenlemek için dönem kilidi açılmalı." sözleri oturumda da yer söylemiyor (yanlış yere göndermiyor).
4. 'Devir Başlatılmadı' kartı ön izlemeyi programın yeniden hazırladığını söylerken 1. adımı "Ön İzleme'yi yeniden başlatın" diyor.

## NE ARA — tek tek
| Madde | Durum | Betik |
|---|---|---|
| (a) yorum 1–7 için betik | denendi (yorum 5'in Muhasebe kısmı eksik — DENENMEYEN) | s1, s3–s9 |
| Kilidi koymadan Bitir; iki kez değiştir; önceki yıl sonu; K sonrası gün | denendi, kâhinle 0 fark (K sonrasında tek fark canlı kilidin günü: 31.12 ↔ 04.01) | s1 (iki TZ) |
| İki oturum arka arkaya; 001 (yeniden başlatma) | denendi: açılış 700→750→775→785→795, canlı ve arşiv kilidi 31.12 | s6 |
| Oturum sürerken kapanıp açılma | denendi: düzeltme uygulanmadı (785), eski adres 404, çalışma yılına yazım 200 | s6 |
| KDV mahsuplu Aralık'ta geç fatura | denendi; yanlış sırada kart adımı uygulandı, sonra tamam; kâhinle 0 fark | s3 |
| (c) devirli = devirsiz | denendi, 22 cari biçimi | s5 (yeni ve eski kod) |
| (d) iletiler yan yana | denendi: çalışma yılı metni önceki adımlarla aynı düzende, oturum metni şeridi gösterir (Bulgu 1 ve 2 hariç) | s3, s9 |
| (e) kılavuz | denendi: Dönem Kilidi / Son Kapalı Gün (Dahil) / Kilitle / Bitir adları ekranla aynı; PDF'te adım var | s7, pdftotext |

## BAŞ MİMAR YORUMLARI
1. **Oturumda kilit:** para sonucu karara uyuyor. Kendi kart, kapsayan kart, iade, bağsız tahsilat, çek, POS ve alış verisinde dört biçimde bütün Rapor Merkezi raporları (İşlem Geçmişi hariç, satır sırası ve BNK no normalleştirilerek) 0 fark. İstisna: Bulgu 2.
2. **Dondurma:** Bitir'de Bulgu 1. Vazgeç dondurma sürerken 182 ms'de kapandı, kopya silindi, canlı aynı. Kilit değişmeyen oturumda yeni koşu yazılmadı (`1:freeze:→2026-12-31:done`).
3. **Kimlik:** uyuyor. Adressiz istek 503 (bakım), 001'in isteği yalnız 001'i değiştirdi, eski adres 404, canlı ve arşiv kilidi oturum boyunca 31.12.
4. **İletiler:** KDV mahsubu geri alma, fatura girme ve iptal oturumun şeridini gösteriyor; KDV kartının üç adımı doğru çevrildi. Eksik: 'nereye' ve dondurma adımı (Bulgu 1), düzeltme fişi reddi (Bulgu 2).
5. **Ekran:** klavyeyle (Enter → tarih → Enter) çalışıyor; 390 px'te taşma 0, düğmeler görünür; arşiv görüntüsünde düğme yok. İkinci Bitir düğmesi atlanmış (Bulgu 1).
6. **Durma nedeni:** uyuyor. 'Gerekli' yolunda da kart var; bayat neden ile KDV nedeni birlikte okunuyor; Yeniden Denetle ve Vazgeç → yeniden başla sonrası kart 0.
7. **Kalan:** uyuyor. Ham yanıtta 2 satır farklı (kartın bütünüyle kapsadığı fatura 0 ↔ yok; kendi taksitli fatura 500 ↔ yok), ekran ikisini de devirsizde süzüyor (`hof-accounts.js` `!planId && open > 0.004`). Eski kodda 18 satır farklıydı. Seçilmesi gerekip kaybolan fatura bulunmadı.

## DOĞRULANMADI
- `preflight.mjs:439` 'Kilidi Kaldır'ı seçin' adımı Yenile'de şeride çevriliyor, pencerede öyle bir düğme yok. Yenile'de bu nedene ulaşan veri üretilmedi.
- Dondurma hatayla durursa (disk dolu) da Bulgu 1'in çıkmazı beklenir; üretilmedi.

## DENENMEYEN
- Şirkete yetkili Muhasebe kullanıcısının oturum adresi: yetki ucu bakımda 503 verdiği için kurulamadı; yetkisiz Muhasebe 'Arşivi Açılamadı' gördü, düğme yok. (Kodda oturum yalnız açan yöneticiye açılıyor.)
- Süre aşımı ile dondurmanın çakışması; iki ayrı kullanıcıyla E2; şirket değişince kart; ikinci yıl devrinde oturum kilidi; stok kaydının kilit sınıfı; devirli dosyada elle Mahsup Et (betiğimdeki istek 404 aldı, iki tarafta 350 sonucu kendiliğinden kapanmadan) — süre.
- Büyük veride gerçek dondurma süresi ve fatura listesinin hızı — ana oturumda.

## SONRAKİ SÜRÜME
- Oturumda girilen 30.12 POS tahsilatının valörü Ocak'taysa bankaya geçişi hemen yazılıyor ve Bitir 'Düzeltme Yeni Yıla Dokunuyor' ile duruyor (`s2-ksonrasi.mjs`). Kilitten bağımsız; fark POS koduna dokunmuyor (eski kopyada koşulmadı).
- Yukarıdaki dört DÜŞÜK.

## OKUNAN DOSYALAR
Görev metni, dk-msux-girdi.md, CLAUDE.md, BAGIMSIZ-DOGRULAMA-PRENSIBI.md; farkın tamamı (PDF hariç, metni pdftotext ile); ilgili bölümler: server/app.mjs, lib/period, lib/ledger-snapshots, lib/devir/{renew,preflight,iletiler,devir-worker}, lib/bank/pos, routes/{devir,ledger,invoices,report-center}, client/assets/{hof-devir,hof-accounts,hof-invoices,hof-core}.js; test/helpers, test/banka-210-ortak, test/fixtures/{devir-d4b1,d4b2,d4c1,d4c2-yenile,d4a7-bag}, test/{msux-oturum-kilidi-253,g1-tahsilat-siniri-253,devir-d4a7-kural-farki-etkin-fis,devir-d4c4-b1,devir-d3-banka}, test/e2e/senaryo-msux-253.
