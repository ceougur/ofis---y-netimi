# teklif-sunucu — RAPOR

## 1. SONUÇ
Teklif ve Sipariş'in sunucu tarafı bitti: göç 71, `/api/workspace/offers` uçları (teklif, teklifsiz sipariş, kabul, ret, kapat / aç, kopya, liste, PDF / Excel), kalanın faturadan hesabı (arşiv yılları dahil), öbür modüllerle bağlar ve "Siparişte" miktarı. Fatura tarafına (`order_line_id`'nin yazılması) dokunulmadı; o iş teklif-fatura paketinde. Taban `5e0fc9d3e`; dal `ajan-258-teklif-sunucu`, yedek `claude/ajan-258-teklif-sunucu`. Uç sözleşmesi: aynı klasörde `SOZLESME.md`.

## 2. Kabul tablosu (beklenen sayılar elle yazıldı)
| Örnek | Eski | Yeni | Beklenen |
|---|---|---|---|
| 4 × 500 (%10 iskonto, KDV %20) + 3 × 100 (KDV %10) | uç yok | 2.100,00 + 390,00 = 2.490,00 | aynı |
| 120,00 KDV dahil %20 | uç yok | 100,00 + 20,00 | aynı |
| Kabulde 10 kapı → 6, montaj 0 | uç yok | 9.100,00 + 1.720,00 = 10.820,00; teklifin aslı aynı | aynı |
| 10'luk sipariş: 4 kesin, 3 taslak | uç yok | Kalan 6, Taslakta 3 | aynı |
| 4 + 6 kesin, sonra 6'lık iptal | uç yok | Tamamlandı → Kalan 6 | aynı |
| 2026'da 4'ü faturalanan sipariş, devirden sonra | uç yok | Kalan 6; arşiv dosyası yoksa "Kalan Hesaplanamıyor" | aynı |
| 8'lik sipariş, 3'ü faturalı: Siparişte | alan yok | 5; kapatılınca alan yok | aynı |
| Bütün uçlar çağrıldı: para, stok, defter, banka tabloları | — | her satır aynı; tek yeni satır kabulde açılan cari; Mutabakat Testi geçti | aynı |
| 10.000 teklif + 10.000 sipariş: liste | uç yok | teklif 137 ms, sipariş 349 ms, arama 436 ms (ortanca; yük 1,3) | ≤ 1 sn |

Liste sorgu sayısı sabittir (teklif 4, sipariş 7; 1 satırda da 5.000'de de).

## 3. Değişen dosyalar
- Yeni: `server/routes/offers.mjs` (uçlar), `server/lib/offer-input.mjs` (form → belge), `order-remaining.mjs` (kalan, Siparişte), `offer-output.mjs` (PDF / Excel), `offer-grants.mjs` (göçte özel rol yetkisi).
- `migrations.mjs` göç 71 · `permissions.mjs`, `license.mjs` iki yetki · `devir/plan-reader.mjs`, `devir/apply.mjs`, `devir/undo.mjs` sınıf "aynen" ve Geri Al sayımı · `devir/archive-invoices.mjs` yalnız `cutoffOf` dışa açıldı.
- `invoice-pdf.mjs` isteğe bağlı belge metinleri (`texts`) · `audit-catalog.mjs`, `audit-log.mjs`, `support-file.mjs` · `row-version.mjs` yalnız yorum.
- `app.mjs` kayıt, sıfırlama listesi, Devri Yenile oturumunda nedeni yazan ret · `accounts.mjs` silme engeli, `createFromOffer` · `stock.mjs` silme engeli, `ordered` · `invoices.mjs` ürün araması ortak işleve çıktı, `ordered` · `trash.mjs` iki tür · `plan-transfer.mjs` yüklemeyi Geri Al teklifi olan cariyi silmez.
- `client/admin.html` TEK seçenek (İşlem Türü › Teklif ve Sipariş): `gecmis-turleri-257` her süzgecin ekranda olmasını ister.

## 4. Beklentisi değişen testler
| Test | Eski → yeni | Karar |
|---|---|---|
| devir-d4a1-goc, devir-d4a2-goc, devir-d4a6-v251-zincir, devir-d4c3-v251, devir-ktapos2-goc, devir-yenile-surum-255, donmus-defter-250, donmus-defter-yasam-250, gecmis-yasam-257, kural-farki-kapi-disi-250 | şema 70 → 71 | plan bölüm 4 (göç 71) |
| license | okuma yetkileri listesine `offers.view` | plan kural 19 |
| devir-d3-damga-kaynak | "veri dışı" listesine `offer.`, `order.` | plan bölüm 4 (`DATA_AUDIT_TYPES`) |

## 5. Eski kod, mutasyon, rastgele dizi
- Taban commit'in ayrı kopyasında dört dosya: yaşam 19 / 19, kabul 11 / 11, çıktı 6 / 7, bağlar 14 / 14 kırmızı; neden "Endpoint bulunamadı" (404) "no such table: trade_docs", yetki / göç testlerinde yetkinin ve göç 71'in olmaması. Yeşil kalan tek test fatura PDF özetidir (değişmediğinin kanıtı; ayrıca 7 örnek belge eski ve yeni kodda bayt bayt aynı).
- Elle mutasyon 12 / 12 yakalandı: taslak kalanı düşürür · arşiv okunmaz · düzenlenen fatura kendini sayar · son gün süresi dolar · silinen numara yeniden verilir · satır sil-yaz · faturalananın altına iner · görülmeyen aday atlanır · kabulde miktar artar · kabul sürüme bakmaz · TL ve döviz tek toplam · kapalı sipariş Siparişte sayılır.
- Rastgele dizi: 160 işlem × 2 tohum, testin kendi sayımına karşı; ayrılan 0. Eski kodda uç olmadığı için düzelen / bozulan sayısı yoktur.

## 6. DENENEN / DENENMEYEN / BİLİNEN SINIRLAR
DENENEN (her dosya ayrı süreç, TZ=UTC, `HUKUK_LICENSE_URL` kapalı adres): 94 test dosyası; son hâlde hepsi çıkış 0, atlanan 0.
- Yeni: teklif-258 19 / 19, teklif-kabul-258 11 / 11, teklif-cikti-258 7 / 7, teklif-baglar-258 14 / 14 (Europe/Istanbul'da da).
- Komşular (90 dosya): haritadaki 17 ad, ders 58'in beşi, göç 71'in on dosyası, yetki, geri yükleme / yedek, devir ve Devri Yenile, fatura-215 / 216 / 217, e-Belge PDF, Silinenler, İşlem Geçmişi, stok, mobil, kaynak tarayıcılar, mutabakat-213, mutabakat-model-255.
- İlk koşuda 5 dosya kırmızıydı, nedeni okunup düzeltildi: `trace` adlı yardımcı iz tarayıcısıyla çakışıyordu (adı değişti); `offers.view` okuma listesinde yoktu (bölüm 4); "Nerede Geçiyor"da bölüm sırası (sona alındı, beklenti değişmedi); ikisi yeni testlerin kendi kurulumu.
- Bu 5 düzeltmeden önce yeşil olan komşular düzeltmeden sonra bütünüyle yinelenmedi; dokunulan yerin testleri yinelendi.
- Belge PDF'leri ve liste PDF'i görüntüye çevrilip gözle okundu.

DENENMEYEN: tam `npm test`, e2e, Windows, kâhin (hepsi ana oturumun / CI'nin) · ekran (teklif-ekran paketi) · gerçek fatura ekranından dönüşüm (bağ testte veri tabanına elle konuldu) · çok yıllı arşivle hız.

BİLİNEN SINIRLAR: Şirket Verisini Sıfırla'dan sonra teklif numarası 1'den başlar (fiş gibi). Yönetim › Silinenler'in tür süzgecinde Teklif / Sipariş seçeneği yok; "Tümü"nde görünür (`client/assets/admin.js`, ekran paketi). Arşiv yılında ekranın açılması için `offers.view`, `hof-core.js` `ARCHIVE_READ_PERMISSIONS`'a eklenmeli (ekran görevinde yazılı).

Baş mimar yorumu istenen küçük kararlar: (a) cari adayında bakiye yazılmaz, teklifi yazanın bakiye görme yetkisi olmayabilir; (b) Siparişi silinmiş teklif düzenlenebilir ve reddedilebilir; (c) sipariş geri yüklenince teklifi yeniden Kabul Edildi olur; (d) teklif listesinde her para birimi ayrı TOPLAM satırıdır.

## 7. Yeni bulgular
Yok.

## 8. Kılavuz ve sürüm notu sözleri
- Yetkiler (Fatura grubu): Teklifleri Görme · Teklif Yönetimi. İşlem Geçmişi süzgeci: Teklif ve Sipariş. Silinenler: Teklif · Sipariş.
- Durumlar: Bekliyor · Süresi Doldu · Kabul Edildi · Kabul Edildi, Siparişi Yok · Reddedildi / Açık · Kısmen Faturalandı · Tamamlandı · Kapatıldı · İptal Edildi · Kalan Hesaplanamıyor.
- Belgeler: FİYAT TEKLİFİ · SİPARİŞ FORMU ("Bu teklif 25.01.2027 tarihine kadar geçerlidir."); Teklif Listesi · Sipariş Listesi.
- Cari ve ürün silinirken: "Bu carinin açık teklifi var (TKF…); cari silinmez." · "“Vida” açık siparişte (SIP…); ürün silinmez."
- Sürüm notu: "Teklif yazın, kabul edilince siparişe çevirin; siparişten faturalanan ve kalan miktarı görün."
