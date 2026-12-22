# 2.5.4 — İLK KOD DALGASI (22.12.2026; kullanıcı AYNEN: "2.5.3 ü yayınladığımızda hemen 2.5.4 e başlamak için iş listesi hazırmı, hangi ajanlar ilk başlayacak … ilk kod dalgasını ajanlarla hemen başlatacak şekilde hazır olalım uygunsa")

BAŞLAMA KOŞULU: kullanıcı "yayımladım" der → canlı denetim (yayin-denetle.sh) GEÇER → `bash docs/devir/2.5.4-DEVAM/basla-254.sh` → aşağıdaki ajanlar TEK iletide, aynı anda açılır. O zamana kadar program kodu yazılmaz.

## 1. Kim ne yapar (aynı anda başlayanlar)
| Paket | Kim | Birleştirilen işler | Neden birlikte |
|---|---|---|---|
| `tablo` | ajan | MI-1 sütun sırası + MI-3 'Kayıt Adı' + EH-1 yurt dışı numara + EH-2 boş alanlı kayıt | dördü de tablonun çözümlemesi ve kart / Yeni Kayıt ekranı; ayrı ellerde aynı işlevler çakışır (kişi sütunu kararı K8 dahil) |
| `waresim` | ajan | MI-2 seçilen resimler + kart bilgisi tek görselde ('WhatsApp İçin Kopyala', "WhatsApp'ta Aç") | kendi yeni dosyası; Belgeler penceresi ve kartın WhatsApp düğmesi |
| `ekran` | ajan | EK-5 iki kart kalkar + EK-6 'Görev Ata' Görevler'e girer + S-EK-SEKME + S-OM-BILGI | ana ekranın düzeni ve menü; tek ekran yürüyüşüyle denetlenir |
| `operator` | ajan | OM-1, OM-2, OM-3 + EH-4 kullanım çubuğu (AYRI depo: site) | tek ekran; yayına alma kullanıcı onayıyla |
| `devir` | ajan | D3 metinleri ve 'Devri Geri Al' sonucu + D6 Dönem Kilidi bekleme penceresi | aynı devir ekranı dosyaları |
| `devirwa` | ajan | S-C5C-9 devirde süren WhatsApp gönderimi durur | WhatsApp gönderim kuyruğu; para koduna dokunmaz |
| `kb-1` | ajan (kodu GÖRMEZ) | cari kâhini bakımı 48 (2.5.4'ün tek bakımı) | ders 5, TOPLU KÂHİN BAKIMI |
| PARA | ANA OTURUM | D1b → D1 → D5 → P1 EKİ → D4 → D2 (sırayla); araya EH-3 (sunucunun yurt dışı numara kuralı; `eh3-girdi.md`) | para çekirdeği tek elden; her turdan sonra tam test (DÖNGÜ FRENİ) |

İKİNCİ DALGA: OH (Ödeme Hatırlatma, kendi dalında) — `devirwa` ve D1 birleşince (aynı gönderim kuyruğu ve cari dosyaları). Kılavuz, sürüm notu, MS / UX incelemesi: bütün paketler birleşince.

## 2. Her paketin yolu
iş emri `<paket>-girdi.md` (hazırlık ajanı yazdı, bağımsız göz çürüttü) → kod ajanı (`kod-<paket>-istem.txt`; efor high; worktree) → ana oturum KABUL BETİĞİNİ koşar (kodu yazan görmez: ana yedek `yedek-ana/254-dalga1/<paket>/`) + eski kod kırmızısı → ekran yürüyüşü → dar kontrol
(yeni ajan) → birleşim. Bulgu düzeltmesi ana oturumda (21.12 kararı).

## 3. Birleşme sırası ve ortak dosyalar (iki bağımsız gözün tablosu + ana oturum)
SIRA: `operator` ayrı depo, kimseyi beklemez · ekran paketleri `tablo` → `ekran` → `waresim` · devir paketleri `devirwa` → PARA'nın biten turları → `devir`. İki kol birbirini beklemez; sonra gelen öbürünün üstüne kurulur. Bir paket gecikirse sıra bozulur, beklenmez.
| Dosya | Kim, neresi |
|---|---|
| client/assets/hof-workspace.js | `tablo`: extractPhones, accountFirst, 222 · `ekran`: task 303–330, openTasks, SIDE_ITEMS · `waresim`: whatsapp 331–337, düğme 1242 (`ekran`la BİTİŞİK) |
| client/assets/hof-insight.js | `tablo`: applyDetailTitle · `ekran`: kpiCards, renderKpis, openKpi, openQuality |
| client/assets/hof-plans.js | `tablo`: nameColumn, personOf, 276 · PARA: 800–842 |
| client/assets/hof-core.js | `tablo` ve `devir`: ayrı işlevler, birleşimde bakılır |
| client/assets/hof-ui.css · server/lib/license.mjs | `tablo` (yalnız css), `ekran`, `waresim` |
| server/routes/report-center.mjs | `tablo`: 'Tablo Verisi', caseTitles · PARA: S-254-D1 cümlesi |
| server/routes/devir.mjs · server/lib/devir/preflight.mjs | `devirwa` (567 / 573) · `devir` (404–452, 627) |
| server/lib/devir/plan-reader.mjs | `devirwa`: yalnız yorum 648 · PARA |
| server/routes/invoices.mjs | `devir`: 1225, 4529 (yalnız iki cümle) · PARA |
| test/e2e/run.mjs | `tablo`: 455 · `ekran`: 130, 261, 315, 384, 978, 1027, 1523, 1739 |
| package.json · ci.yml (adım + `--beklenen`) · release.yml · kılavuz HTML + PDF | YALNIZ ANA OTURUM, birleşimde (ders 49, 42); kılavuz ve PDF bütün paketlerden sonra bir kez |

BİRLEŞİMDE AYRICA BAKILIR: `tablo`nun `extractPhones`'u ile `waresim`in numara bloğu aynı örneklerde aynı sonucu verir (8–15 hane; `0500` ve 90'ı unutulmuş `+500 …` ülke kodu değil, `+53 …` ülke kodu); EH-3'ün sunucu kuralı da aynı örneklerle · `ekran`ın Yeni Kayıt hücresi 'Kayıt Adı' kutusundan sonra 4 kutu sayar · tablo başlığı üç paketten sonra ekranda görülür.

## 3b. Durum (14:50 UTC, 22.12.2026)
Beş paket, EH-3 ve Operatör Merkezi'nin kodu bitti; birleşik ağaç t254-dalga1 (112c03d62), kabul yeşil, altı dar kontrol sürüyor. kb-1 bitti (D1b ile birlikte birleşir). PARA: D1b tam testte, D1 taslağı hazır. Ayrıntı: iş listesi D BM-254-DALGA1-KOD, -DK1.

## 4. Başlangıç durumu (22.12.2026, UTC 12:22)
| Paket | İş emri | Kabul betiği (bugünkü programda beklenen kırmızı) | Bağımsız göz | Kod görev metni |
|---|---|---|---|---|
| `tablo` | HAZIR | 4 betik, ana oturum yeniden koştu: aynı | goz-a | HAZIR |
| `waresim` | HAZIR (dizgi: waresim-dizgi/) | 4 betik; numara kuralı düzeltildi, yeniden koşuldu | goz-a | HAZIR |
| `ekran` | HAZIR | 6 betik, aynı | goz-a | HAZIR |
| `operator` | HAZIR | 3 betik (biri EH-4, ana oturum yazdı) | goz-b | HAZIR |
| `devir` | HAZIR | 7 betik, aynı | goz-b | HAZIR |
| `devirwa` | HAZIR | 4 betik, aynı | goz-b | HAZIR |
| `kb-1` | HAZIR | — (kâhinin kendisi) | — | HAZIR |
| PARA | HAZIR; D1b yöntemi ürün dışı kopyada denendi ve tuttu | D1b + Devri Yenile + 5 betik (197 hücre), aynı | ana oturum; kod sonrası dar kontrol | — (ana oturum yazar) |
| EH-3 | HAZIR (`eh3-girdi.md`) | 1 betik (`eh3/kabul.mjs`), ana oturum yazdı | kod sonrası dar kontrol | — (ana oturum yazar) |

Kabul betikleri, notlar ve gözlerin raporları ana yedekte: dal `claude/ajan-253-ana`, klasör `yedek-ana/254-dalga1/` (koşu: `kos.sh`, `hepsi.sh`; yeni kodda `BAYRAK= KOK=<ağaç>`).
