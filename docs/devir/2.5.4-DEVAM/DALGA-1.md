# 2.5.4 — İLK KOD DALGASI (22.12.2026; kullanıcı AYNEN: "2.5.3 ü yayınladığımızda hemen 2.5.4 e başlamak için iş listesi hazırmı, hangi ajanlar ilk başlayacak … ilk kod dalgasını ajanlarla hemen başlatacak şekilde hazır olalım uygunsa")

BAŞLAMA KOŞULU: kullanıcı "yayımladım" der → canlı denetim (yayin-denetle.sh) GEÇER → `bash docs/devir/2.5.4-DEVAM/basla-254.sh` → aşağıdaki ajanlar TEK iletide, aynı anda açılır. O zamana kadar program kodu yazılmaz.

## 1. Kim ne yapar (aynı anda başlayanlar)
| Paket | Kim | Birleştirilen işler | Neden birlikte |
|---|---|---|---|
| `tablo` | ajan | MI-1 sütun sırası + MI-3 'Kayıt Adı' + EH-1 yurt dışı numara + EH-2 boş alanlı kayıt | dördü de tablonun çözümlemesi ve kart / Yeni Kayıt ekranı; ayrı ellerde aynı işlevler çakışır |
| `waresim` | ajan | MI-2 seçilen resimler + kart bilgisi tek görselde ('WhatsApp İçin Kopyala', "WhatsApp'ta Aç") | kendi yeni dosyası; Belgeler penceresi ve kartın WhatsApp düğmesi |
| `ekran` | ajan | EK-5 iki kart kalkar + EK-6 'Görev Ata' Görevler'e girer + S-EK-SEKME + S-OM-BILGI | ana ekranın düzeni ve menü; tek ekran yürüyüşüyle denetlenir |
| `operator` | ajan | OM-1, OM-2, OM-3 (AYRI depo: site) | tek ekran; yayına alma kullanıcı onayıyla |
| `devir` | ajan | D3 metinleri ve 'Devri Geri Al' sonucu + D6 Dönem Kilidi bekleme penceresi | aynı devir ekranı dosyaları |
| `devirwa` | ajan | S-C5C-9 devirde süren WhatsApp gönderimi durur | WhatsApp gönderim kuyruğu; para koduna dokunmaz |
| `kb-1` | ajan (kodu GÖRMEZ) | cari kâhini bakımı 48 (2.5.4'ün tek bakımı) | ders 5, TOPLU KÂHİN BAKIMI |
| PARA | ANA OTURUM | D1b → D1 → D4 + D5 + P1 EKİ → D2 (sırayla) | para çekirdeği tek elden; her turdan sonra tam test (DÖNGÜ FRENİ) |

İKİNCİ DALGA: OH (Ödeme Hatırlatma, kendi dalında) — `devirwa` ve D1 birleşince (aynı gönderim kuyruğu ve cari dosyaları). Kılavuz, sürüm notu, MS / UX incelemesi: bütün paketler birleşince.

## 2. Her paketin yolu
iş emri `<paket>-girdi.md` (hazırlık ajanı yazdı, bağımsız göz çürüttü) → kod ajanı (`kod-<paket>-istem.txt`; efor high; worktree) → ana oturum KABUL BETİĞİNİ koşar (kodu yazan görmez: ana yedek `yedek-ana/254-dalga1/<paket>/`) + eski kod kırmızısı → ekran yürüyüşü → dar kontrol
(yeni ajan) → birleşim. Bulgu düzeltmesi ana oturumda (21.12 kararı).

## 3. Birleşme sırası ve ortak dosyalar
Hazırlık bitince iş emirlerinin 'DOSYA ALANI' bölümlerinden doldurulur (bağımsız gözün tablosu).

## 4. Durum
| Paket | İş emri | Kabul betiği | Bağımsız göz | Kod görev metni |
|---|---|---|---|---|
| `tablo` | hazırlanıyor | hazırlanıyor | bekliyor | üretilecek |
| `waresim` | hazırlanıyor | hazırlanıyor (dizgi ve deneme betikleri hazır) | bekliyor | üretilecek |
| `ekran` | hazırlanıyor | hazırlanıyor | bekliyor | üretilecek |
| `operator` | hazırlanıyor | hazırlanıyor | bekliyor | üretilecek |
| `devir` | hazırlanıyor | hazırlanıyor | bekliyor | üretilecek |
| `devirwa` | hazırlanıyor | hazırlanıyor | bekliyor | üretilecek |
| `kb-1` | HAZIR (kb-1-girdi.md) | — (kâhinin kendisi) | — | üretilecek |
| PARA | hazırlanıyor (D1b hazır) | D1b HAZIR, kalanı hazırlanıyor | ana oturum | — |
