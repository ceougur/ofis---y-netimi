ANA YANIT HAZIR: 406329cd2 (17:38 UTC, 22.12.2026)

# oh — Ödeme Hatırlatma cari kartının Gecikmiş Borç'unu okur (2.5.4) — paket raporu

Taban 5d1f90d79 (t254-dalga1b) · yedek dalı `claude/ajan-254-oh`. Şema 68 değişmedi; yeni tablo / sütun, bağımlılık, kılavuz, iş akışı dosyası değişikliği yok.

## 1 Gözlenebilir değişiklikler (önce → sonra)
| Konu | Önce | Sonra |
|---|---|---|
| Kime gider | yalnız vadesi geçmiş açık TAKSİT | cari kartında Gecikmiş Borç > 0 olan herkes (fatura, borç kaydı, açılış, taksitsiz kart kalanı, kapatılmış kartın kalanı) |
| Tutar / vade | taksit gecikmişi, kartın sıradaki taksit günü | {{4}} = Gecikmiş Borç, {{3}} = en eski gecikmiş vade; ör. 900 borcun 300'ü şüpheli → 600 / 05.09.2026, bakiye 900 |
| Kendiliğinden elenen | — (sözlü, şüpheli, tedarikçi kartlı kişiye 600 gidiyordu) | Tedarikçi → Şüpheli Alacağı Var → Ödeme Sözü Var → Gecikmiş Borç Yok (sıra), sonra bugünkü üç neden |
| Yine de Ekle | yok | etiketli kişinin satırında kutu; yalnız işaretlendiği andaki etiketler aşılır |
| Yine de Gönder (hatırlatma) | ilk iletinin tutarı aynen (1.000) | gönderim anındaki tutar (400 ödendiyse 600); pencerede etiket ve güncel tutar yazar. Ekstre'de değişmedi |
| Elle (wa.me) metin | "Vadesi geçen: 2 taksit, 600,00 TL" · hazır metin "Geciken Taksit" | "Vadesi geçen: 2 kalem, 600,00 TL" · "Gecikmiş Borç"; tedarikçide satır yok |
| Okunamayan alan | "Gecikmiş Borç Yok" gibi elenirdi | yalnız o kişi "Gecikmiş Borç Okunamadı" |

## 2 Dosyalar
`server/lib/whatsapp/queue.mjs` · `server/routes/accounts.mjs` (waFacts'e `overdueUndated` + yorumlar; `collectLeft` satırına dokunulmadı) · `server/routes/whatsapp.mjs` · `client/assets/hof-whatsapp-api.js`, `hof-whatsapp.js`, `hof-ui.css` · testler (bölüm 4, 5). Ç6: 2.5.3'ün "eski anlam" düzeni bu paketle bitti; `totals.overdue` alanı durur, tek okuyanı "bu seçimde N cari yeni" satırı.

## 3 Madde tablosu
Testler: T = `odeme-hatirlatma-254`, L = `-elle`, G = `-gonderim`, D = `-devir`, E = `e2e/senaryo-odeme-hatirlatma-254`.
| Madde | Yapılan | Test | Durum |
|---|---|---|---|
| 3.1 tutar, vade, okunamayan | overdueDebt / overdueSince | T H1–H12, "okunamayan"; değişmez kural | tamam |
| 3.2 eleme sırası | eligibility | T önizleme; L E8; E E1 | tamam |
| 3.3 şüpheli açık = kalan > 0 | önizlemede tek toplu okuma, gönderimde kart özeti | T E5, E8 | tamam |
| 3.4 Yine de Ekle | `labels`, `manual`; kutu | L H10, E6, E8; E E2 | tamam |
| 3.5 iz | dizinin sonunda `{"elle":[…]}` | L H10, KVKK / 1 yıl, geri yükleme; D arşiv + devredilen yıl | tamam |
| 3.6 Yine de Gönder | içerik devralınmaz; 409'da `labels`, `overdue` + ek `skip` | G H15, E9, E3, H8; E E4, E5 | tamam |
| 3.7 S23 / S22 | bekleyen iş yeniden kullanılır | G E2 | tamam |
| 3.8 S-W21-3 | hazır içerik silinir | G E1 (250 / 200), E10 donuk | tamam |
| 3.9 Yeniden Dene | iz aynen | L E4, E4 eki | tamam |
| 3.10 bilgi satırları | `notes`, `whatsapp.reminder.scopeSeen` | T notes; E E1, E6 | tamam |
| 3.11 elle metin | kalem | T wa.me; E E8 | tamam |
| 3.12 hepsi elendi iletisi | "Yine de Ekle" yolu (sunucu + ekran) | L H10; E E6 | tamam |
| H18 devirli = devirsiz | — | D (tutar, vade, kalem, neden, etiket) + matris | tamam; M75 için bölüm 8 |
| H19 eski sürüm verisi | eski kopyanın gerçek koduyla üretilen klasör | elle betik, 6 / 6 (bölüm 5) | tamam |
| H20 (W1 / W2) | — | p1f-whatsapp-gecikmis-253 | tamam |
| E14 hız | kişi başı yeni okuma yok (yapı testi: tam kart 0, sorgu 1) | whatsapp-onizleme-olcek-248 | süre ÖLÇÜLMEDİ (ana oturum) |
| Açıklama 1: Gecikmiş Borç Yok gönderim anında; basınca iş açılır | evet | G E3; E E5 | tamam |
| Açıklama 2: izde olmayan ilk etiket yazılır | evet | L H16, E8 | tamam |
| Açıklama 3: `undated` tanımı | gecikmişin TAMAMI vadesiz kalemden, gidecek kişilerden | T notes; E E1 | tamam |
| Açıklama 4: yeni etiket yoksa "Zaten Kuyrukta" | koşul: etiket izde yoksa S23 | G E2 (etiketsiz ve üçüncü basış) | tamam |
| Açıklama 5: kutu işaretli kalır, geri alınır | evet | L H10; E E2 | tamam |
| Açıklama 6: `{Vadesi Geçen}` biçimi `HOF.formatMoney` | değişmedi | E E8 "1 kalem (₺450,00)" | tamam |

## 4 Beklentisi karardan değişen testler (S-C5C-1 = B; metin OH-1)
p1f K2 0 → 1 / 800, K3 0 → 2 / 600, W2 "taksit" → "kalem" · w2-cekirdek "Taksitsiz Borçlu" elenir → 500 gider · onizleme-olcek üç kişi elenir → gider · elle-alici Olağan Bir 0 → 1 / 1.250, Olağan İki 0 → 2 / 1.000 + metin satırı · whatsapp-213 "1 taksit" → "1 kalem, 300,00 TL" · devir-p345e M74 2.000 / 1.000 → 1.500 / 1.500, M75 1.800 / 800 → 1.500 / 1.500 · e2e is-akisi S10 yalnız C3 → C1–C6, Gecikmiş Borç Yok ≥ 4 → 1.
`senaryo-whatsapp-gonder-248` DEĞİŞMEDİ: carilerin borcu o senaryonun bugünü tarihli, gecikmiş değil (189 / 189).

## 5 Kanıt (docs/kanit/2026-12-22/oh-*)
| Koşu | Sonuç |
|---|---|
| yeni üç test dosyası, son hâl | UTC 29 / 29 (`oh-son`), Istanbul 29 / 29 (`oh-son-tr`) |
| devir testi | UTC 1 / 1, Istanbul 1 / 1 |
| eski kodda (t254-dalga1b kopyası) | 29'un 29'u kırmızı (`oh-son-kirmizi`), devir 1 kırmızı |
| beklentisi değişen dört test + whatsapp-213 | UTC 32 / 32 (`oh-degisen-utc`); dördü Istanbul 27 / 27 |
| devir matrisi, son kodda | 23 / 23 (`oh-matris2`) |
| whatsapp-* (+213) komşuları | A 359 / 360 (kalan whatsapp-213 metni, düzeltildi: `oh-wa213`), B 273 / 273 |
| devir-d4c1 / d3-wa, tyk-api, beş tarayıcı | 101 / 102; kalan bizim değil, bölüm 10 |
| e2e yeni senaryo | 39 / 39 |
| e2e kvkk-250 · donem-248 · senaryo-whatsapp | 20 / 20 · 37 / 37 · 45 / 45 |
| e2e gonder-248 · is-akisi-248 | 189 / 189 · 186 / 186 (ilk koşuda S6'da "beklenmeyen soru" bir kez çıktı, ikinci koşuda yok; neden okunmadı) |
Eski kod kırmızısının NEDENİ: kişiler "Gecikmiş Borç Yok" ile elendiği için ön koşul gönderimi açılmıyor (19 test); eleme nedeni / etiket farkı (öbürleri). Bu 19'da asıl davranış eski kodda SINANAMADI; o yüzden taksit kartlı ayrı test yazıldı: eski kod sözlü, şüpheli ve tedarikçiye 600,00 TL yolluyor (`oh-kirmizi-kart`), yeni kod yalnız olağana.
H19 betiği `docs/kanit/2026-12-22/oh-h19-*.mjs.txt` (eski kopya ister, kalıcı test değil): eski belirsiz → 600 güncel; başarısız → 1.000; bekleyen → 600; Meta Bekletti 2. deneme 1.000 donuk; eski iş ekranda 5 değişken, iz yok.

### Mutantlar
| | Mutant | Sonuç |
|---|---|---|
| M1 | gönderim anında etiket okunmaz | 4 kırmızı |
| M2 | tutar = bütün bakiye | 9 kırmızı |
| M3 | S23'te hazır içerik silinmez | E1 kırmızı |
| M4 | hatırlatmada içerik devralınır | 5 kırmızı |
| M5 | izi evet / hayır tutan kod | 3 kırmızı |
| M6 | yeniden denemede iz yerine o anki etiket | İLK KOŞUDA YAŞADI → "E4 eki" yazıldı → kırmızı |

### DERS 59
Her dosyanın başında yazılı; özü: H10'da şüphelinin vadesi 05.08, kalanın 05.09, bakiye 900 → 900 / 300 / 05.08 yazan her yanlış ayrışır; E1 650 → 250 ve 400 → 200 iki veri; H15 1.000 → 600.

## 6 KİME KAÇ KEZ
| Durum | Önizleme / yeni iş | Yeniden Dene | Yine de Gönder | Gönderim anı | Test |
|---|---|---|---|---|---|
| Gecikmiş var, etiket yok | gider | gider | gider | gider, o anki tutar | T, G H13 |
| Şüpheli ya da söz | elenir; Yine de Ekle → gider | izde varsa gider, yeniyse elenir | gider | izde olmayan etiket → Atlandı | L, G H13, E9 |
| Tedarikçi | elenir, kutu yok | elenir | 400, gitmez | Atlandı | G H8, H13 |
| Şüphesiz gecikmiş yok | elenir (kutuyla da) | elenir | iş açılır | yoksa Atlandı, doğduysa gider | L E6, G E3 |
| Kuyrukta | Zaten Kuyrukta (kutu aşmaz) | aynı | yeni etiket varsa aynı iş; yoksa Zaten Kuyrukta | tek ileti | L, G E2 |
| Sonucu Belirsiz | elenir (kutu aşmaz) | elenir | tek yol | — | L, G H15 |
| Aynı gün almış | elenir (saat geri alınsa da) | elenir | — | — | G H14, L geri yükleme |
| Atlandı | ALMAMIŞ: aynı gün yeniden gider | — | — | — | G H13 |
| Meta Bekletti 2. deneme | Zaten Kuyrukta | — | elle sayılırsa yeniden hazırlanır | donuk; yeni etiket → Atlandı | G E1, E10 |

## 7 KULLANICIYA SORULMALI
Yok (para / kapama kuralı değişmedi; paket yalnız okur).

## 8 BAŞ MİMAR KARARI GEREKİYOR
- M75 (2.5.3'ten beri BİLİNEN FARK hücresi): tutar iki dosyada 1.500, kalem sayısı devirsiz 2, devirli 3 (devirli dosyada Nakit Akış da üç satır). İş emri "devirli = devirsiz" diyordu; yalnız elle iletideki "N kalem" etkilenir, otomatik iletide sayı yok. ÖNERİ: BİLİNEN SINIR.
- 409 gövdesine iş emrinde olmayan `skip` eklendi (pencere "Tedarikçi" ya da "Gecikmiş Borç Yok" diyebilsin diye).

## 9 SONRAKİ SÜRÜME / BİLİNEN SINIRLAR
- Vadesi belge günüyle AYNI yazılmış kalem de "vadesi yazılmamış" sayılır (saklanan veri ikisini ayırmıyor); yalnız bilgi satırının sayısı.
- "Bu seçimde N cari yeni" elle eklenenleri de sayar (kutu işaretlenince sayı artar).
- Tedarikçide Yine de Gönder penceresi "Şu an gönderilemez: Tedarikçi" der ama düğme basılabilir; basınca sunucu reddeder.

## 10 ALAN DIŞI
- TABANDA KIRMIZI: `test/lisans-servisi-izolasyonu` t254-dalga1b'de de kırmızı (eski kopyada 4 / 5, `oh-eski-lisans`): `test/e2e/senaryo-sutun-sirasi-254.mjs:48` ve `:350` createApp çağrıları lisans zamanlayıcısını kapatmıyor. Dokunulmadı; CI'yi düşürür.
- `whatsapp-213` iş emrinin listesinde "KOŞ" idi, metni değiştiği için güncellendi.

## 11 KOMŞU LİSTESİ (ana oturum için; iş emri 7'nin `git grep`'i)
Koşulan: bütün `whatsapp-*`, devir-d4c1-whatsapp, devir-d3-wa, tyk-api-250, p1f, matris. KOŞULMAYAN: cheques-overview, devir-d4a3-kuyruk, devir-d4b1-sinif, devir-whatsapp-durma-254, iade-210, iade-210-onarim, iade-kesinti-tarama-249, ks413-iade-taksit-253, mi2-grup-ozeti-251, mi2d-grup-raporu-252, plans, raporlar-210-banka, raporlar-224, s229-acik-fatura-kart-payi-250, tyk-tur2b2-250; `test/bagimsiz/**` (kâhin; okunmadı). Sunucuda aynı alanı okuyan öbür dosyalar (account-lines, plan-report, invoices, plans, report-center, reports) DEĞİŞMEDİ. Mobil eşitleme (`server/lib/mobile-sync.mjs`) bu alanları okumuyor (grep boş).

## 12 Kılavuza girecek cümleler
1. Ödeme Hatırlatma, cari kartında Gecikmiş Borç'u olan herkese gider; iletideki tutar ve vade kartta gördüğünüzdür.
2. Tedarikçilere, şüpheli alacağı olanlara ve ödeme sözü verenlere kendiliğinden gitmez.
3. Şüpheli ya da sözlü kişiye göndermek için satırındaki "Yine de Ekle" kutusunu işaretleyin.
4. Şüpheliye alınan tutar iletiye yazılmaz.
5. "Yine de Gönder" o anki güncel tutarla gönderir.

## 13 CI listesine eklenecek
`test/e2e/senaryo-odeme-hatirlatma-254.mjs` (25 sn).

## 14 DENENMEYEN / DOĞRULANMADI
Tam npm test, e2e yığını, Windows, kâhin karşılaştırması, büyük veride süre (E14), gerçek Meta, iki kullanıcının aynı anda işaretlemesi; `preparing` anına denk gelen S23 basışı.
