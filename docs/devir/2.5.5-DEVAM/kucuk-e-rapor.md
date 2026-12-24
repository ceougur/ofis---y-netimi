# 2.5.5 `kucuk-e` — RAPOR

ANA YANIT HAZIR: ccc2fc040 (02:33 UTC) — SIRA 1–6'nın kodu ve çekirdek testleri (`test/kucuk-255.test.mjs`).

## Madde tablosu
| Madde | Önce → sonra (gözlenen) | Dosya | Test |
|---|---|---|---|
| E12 | Yalnız 002'ye yetkili kişi 002 silinince 001'in carilerini görüyor ve 001'e yazıyordu → istek 403 `company-none`, 001'in cari sayısı aynı; masaüstünde 'Şirket Yetkisi Yok' kartı (Tekrar Dene, Çıkış Yap), mobilde aynı cümle, ↻ yetki verilince açar | `server/lib/companies.mjs` `accessOf`, `selectedFor`; `server/app.mjs` `dispatchApp`; `hof-boot.js`; `client/mobil/app.js` | `kucuk-255` E12, `sirketler-217`; ekran E12-E |
| E1 | Başkasının 501 acil görevi varken Derya'nın 'Verdiğim Görevler'i 0 → 2; Açık Görevlerim 3; yönetici Tüm Açık Görevler 500 | `server/routes/workspace.mjs`, `hof-workspace.js` | `kucuk-255` E1 |
| E2 | Sütun ekleme / silme / geri alma öbür ekranda görünmüyordu → 6 sn içinde görünür / kaybolur | `workspace.mjs` (3 uç), `trash.mjs` | `kucuk-255` E2; ekran E2 |
| E3 | Yönetim'de 'Şirket Bakımda' › Nereye bir şey yapmıyordu (0 sekme) → 1 yeni sekme, `#devir`, sayfanın şirketi (002) | `hof-devir.js` | ekran E3 |
| E4 | 'kilidi yeniden <o anki gün> gününe alın' → 'Bitir, kilidi oturumdan önceki gününe kendisi geri alır'; oturumun kilit penceresi 'Bitir, kilidi yeniden 31.12.2026 gününe alır' | `period.mjs`, `hof-devir.js` | `kucuk-255` E4, `msux-oturum-kilidi-253`, `senaryo-msux-253` |
| E5 | '+49 (0) 1512 3456789' → 49015123456789 yerine 4915123456789 (kart, kutu, sunucu); '+90 (0) 500 …' sunucuda geçerli | `alici.mjs`, `hof-doc-share.js`, `hof-workspace.js` | `kucuk-255` E5, `numara-kurali-254`, `eh3-…-254`, `sutun-sirasi-…-254` |
| E7 | DEPOZİTO 25000 → 25.000,00 (seçilen resimler penceresi; tablo paket yamasıyla) | `hof-doc-share.js` `cT` | `wa-resim-254`, `tablo-hucre-bicim` |
| E8 | Sonuç kartında düğmenin üstünde boşluk yoktu → en az 12 piksel | `hof-devir.css` | ekran E8 |
| E9 | Kasa 390 pikselde 318 piksel taşıyor, 1366'da düğme yazısı iki satır (40 px) → taşma 0, tek satır (32 px); Taksitler, Cari, Stok da | `hof-ui.css` | ekran E9 |
| E10 | Dokunmadan Notu Kaydet tablodaki açıklamayı not yazıyordu → yazmaz (paket yaması) | — | ekran E10, `senaryo-dokunmadan-genel` kart-notu |
| E11 | Değer gelmeden Kaydet '' / warn / auto yazıyordu → düğme kapalı, neden yazılı | `admin.html`, `admin.js` | ekran E11 |
| E13 | 'kayıt satir:6205…' / 'kayıt case-…' → 'kayıt Nil Er' / 'kayıt Can Tan' + Kayda Git; silinmiş kayıtta yalnız 'kayıt' | `hof-workspace.js` | ekran E13 |
| E14 | Silme onayı ilk kalın yazıyı söylüyordu → Kayıt Adı ('Lale Apartmanı 5') | `hof-table.js` | ekran E14 |
| E15 | Red bildiriminde dosya adı yoktu → 'bozuk-tapu.jpg: …' | `hof-documents.js` | ekran E15 |
| E16 | Kullanıcının kendi Vazgeç'i 'Neden Duruyor' → 'Açıklama' (oturum penceresi ve Yönetim kartı) | `hof-devir.js` | `kucuk-255` E16; ekran E16 |
| E17 | 0 nedende kırmızı rozet → 'Uyarılar'la aynı renk; 1 nedende kırmızı | `hof-devir.js`, `.css` | `kucuk-255` E17; ekran E17 |
| E18 | 'kurumsal kartlar' → 'kredi kartları' | `admin.html` | ekran E18 |
| E19 | Yeni Muhasebe kullanıcısı '−2' → fark yok; bir kutu kaldırılınca '−1'; ekli `bank.statement` / `bank.reconcile` dokunmadan kaydedince korunur | `admin.js` | ekran E19, `senaryo-dokunmadan-genel` |
| W1 | 'yok vadesi geçmiş ödemeniz…' → 'Sayın …, Güncel borcunuz ₺900,00. Bilginize sunarız.' | `hof-whatsapp.js` | `kucuk-255` W1; ekran W1 |
| W2 | 'Güncel bakiyeniz yok ₺0,00.' → 'Güncel bakiyeniz ₺0,00.' | aynı | aynı |
| W3 | 'Durduruldu: Durduruldu (Devir): …' → bir kez | `hof-whatsapp-api.js` | ekran W3 |
| W4 | Alacaklıya 'Ödemeniz için teşekkür ederiz.' → 'Bilginize sunarız.'; borçluda aynen | `hof-whatsapp.js` | `kucuk-255` W4; ekran W4 |

## Koşular
| Koşu | Sonuç (kanıt `docs/kanit/2026-12-24/kucuk-e-*`) |
|---|---|
| `test/kucuk-255.test.mjs` TZ=UTC / Europe/Istanbul | 17 / 17, 17 / 17 |
| aynı dosya eski kodda (`t255-taban`) | 14 kırmızı, 3 yeşil (yeşiller 'değişmez' hücreler: E12-8, E1-5, değişken düğmeleri); nedenler aşağıda |
| dar liste (iş emri §6 + `p1f-whatsapp-gecikmis-253`), UTC | 563 / 563 |
| dar liste, TZ=Europe/Istanbul | 563 / 563 |
| `senaryo-kucuk-255` | 63 / 63; eski kodda 28 kırmızı (20 / 48) + E14, E15, E18, E17, E16 (iki yer), E8 ayrı koşuda kırmızı |
| `senaryo-dokunmadan-genel` (sistem, sirket, kart-notu) | 67 / 67 (2026/13'te hiçbir bilgi değişmez) |
| `senaryo-dokunmadan-genel` (kullanici, kisiye-ozel-yetki, rol) | 34 / 34 |
| `senaryo-devir-254` 25 / 25 · `senaryo-msux-253` 24 / 24 · `senaryo-odeme-hatirlatma-254` 39 / 39 · `senaryo-ekran-254` 115 / 115 | yeşil |
| `senaryo-wa-resim-254` | 130 / 130 (önce 4 kırmızı: DEPOZİTO beklentisi '25000' / '18000' → '25.000,00' / '18.000,00', E7'nin sonucu) |

Eski kodda kırmızının nedeni (iletiden): E12 cari listesi 200 · E1 Verdiğim 0 · E2 olay `source` · E5 49015123456789 · E4 'yeniden 31.12.2026 gününe alın' · E16 'Neden Duruyor' · E17 `is-bos` yok / kırmızı · W1 'yok vadesi geçmiş' · W2 'bakiyeniz yok ₺0,00' · W4 alacaklıya teşekkür · W3 çift 'Durduruldu' · E3 0 sekme · E8 0 piksel · E9 40 / 52 px, taşma 318 · E10 not 'kapatıldı' yazıldı · E11 4 istek, ayarlar '' / warn / auto · E12-E kart yok (program 001'i açtı) · E13 `satir:` / `case-` · E14 "2026/13" · E15 dosya adı yok · E18 'kurumsal kartlar' · E19 −2 / −3, ekli iki yetki silindi.

HIZ (10.000 görev, ölçüm kilidiyle, yük 1,70 / 4; önce → sonra ortanca): rozet `mine=1` 8,1–9,7 → 21,4 ms; `status=completed` Derya 7,5 → 20,3 ms (önce 50, şimdi 500 satır: doğrusu), yönetici 9,6 → 9,3 ms; Tüm Açık 9,3 → 9,1 ms. Bütçe 200 ms.

## DERS 59 (kabul verisi)
| Test | Beklenen | Ayırt ettiği yanlış yol |
|---|---|---|
| E1 | 2 · 3 · 1 · 500 | sınır süzgeçten önce: 0; `given` okunmaz: 4; sınır hiç yok: yönetici 500'den çok |
| E12 | 403 ve 001'de 2 cari; boş kutulu 001'de | yalnız okuma kapalı: 001'de 3 cari; `[]`'ı da kapatan: boş kutulu 403 |
| E5 | 4915123456789 · 390612345678 | '(0)' atılmaz: 49015123456789; her 0 atılır: 39612345678 |
| E9 | 1366'da 32 px, 390'da taşma 0 | yalnız `nowrap`: 390'da taşar; yalnız `flex-wrap`: 1366'da yazı kırılır |
| E16 | pencere ve kart 'Açıklama' | yalnız kart düzeltilirse pencerede 'Neden Duruyor' |
| E17 | 0'da nötr, 1'de kırmızı | rengi hep kaldıran 1'i de nötr yapar |
| E19 / E19b | fark yok, '−1'; `add` üçü de durur | yalnız `remove` düzeltilirse son ikisi silinir |
| W1 / W4 | ₺900 gecikmesiz; 200 + 300 gecikmiş, bakiye 900; −1.250; 0 | gecikmişi bakiyeden alan 900 yazar; hep teşekkür eden alacaklıya da yazar |

## Mutantlar (`test/kucuk-255` + `numara-kurali-254`)
11 / 11 yakalandı: erişimde 001'e düşme; boş kutuluyu dışarıda bırakma; 403'ü kaldırma; sınırı süzgeçten önce uygulama; sınırı kaldırma; `given`'i okumama; sunucuda her parantezli 0'ı atma; kartta bütün '(0)'ları atma; kapanışı alacaklıya da yazma; silinen sütunda `source`; kilit adımında o anki gün.

## KOMŞU LİSTESİ (ana oturum koşar; iş emri §7 taramasının test dosyaları, dar listede olmayanlar)
`cheques-overview devir-d2-bakim-250 devir-d5t3-saf devir-whatsapp-durma-254 kayit-bag-31e names sessions whatsapp-t-durum-karar-tablosu-248 whatsapp-t1-b3-248 whatsapp-t2-7-248 whatsapp-t2-8-248 whatsapp-t2dk-orta1-248 whatsapp-t6-e2-248 whatsapp-w1a-belirtec-suresi-250 whatsapp-w2-cekirdek-248 whatsapp-w2-veri-248 whatsapp-wt2-kod0-250`; e2e: `run.mjs senaryo-210 senaryo-213 senaryo-d5-devir-252 senaryo-entegrator-240 senaryo-mobil-247 senaryo-whatsapp senaryo-sutun-sirasi-254 ui-ux-217 uiux-ui11-244 form-izolasyon-b4-yaris`.

## CI LİSTESİNE EKLENECEK
`test/e2e/senaryo-kucuk-255.mjs` (≈ 4 dk; ayrı süreç, sahte lisans adresi).

## KULLANICIYA SORULMALI
Yok.

## BAŞ MİMAR KARARI GEREKİYOR
Yok.

## İŞ EMRİ EKSİK / YORUM
- E4 hücresi '25.12.2026 geçmez': 'Ne Yapmalı' adımlarında geçmez. 'Ne Oldu' cümlesi o anki kilidi ('25.12.2026 ve öncesi kapatılmış (kilitli) dönemdir') bugünkü gibi yazar; iş emri onu değiştirmeyi istemiyor.
- `test/e2e/senaryo-wa-resim-254.mjs` iş emrinin 'beklentisi değişen' listesinde yoktu; dört DEPOZİTO beklentisi E7'ye göre değiştirildi.
- E3 hedefinin sunucudaki adı `devir:wizard` (Yönetim › Yıl Sonu Devri).
- E11 ek: Ofis Adı kutusu değer gelmeden seçilmişse (bugünkü kod seçili kutuya yazmıyordu) İLK okumada, kutu boşsa yine yazılır; yoksa düğme boş kutuyla açılırdı.

## ALAN DIŞI
Yok.

## SONRAKİ SÜRÜME
- Taksitler penceresi 390 pikselde: süzgeç sekmeleri (Devam Eden … Tümü, `.hof-tabs`) 7 piksel taşar; 2.5.4'te 83 pikseldi. `.hof-cash-add` dışında olduğu için dokunulmadı.
- E10'un bilgi bildirimi (derlenmiş paketin kendi bildirimi) sağ altta vade uyarı kartıyla üst üste gelebiliyor (`e10-dokunmadan.png`); paketin bütün bildirimlerinde böyle.
- Mobilde şirketsiz hesapta üstteki şirket kutusu boş görünür.

## DENENMEYEN / DOĞRULANMADI
- Tam `npm test`, e2e yığını, komşu taraması, Windows: ana oturum / CI.
- E4-3 ekrandan değil sunucu testiyle (`msux-oturum-kilidi-253`, 'kilidi yeniden ileri almadan Bitir engellenmez': 900 + 200, arşiv kilidi 31.12).
- W3'te gönderim işi gerçek Meta akışıyla değil, sunucunun iki cümlesi yanıt olarak verilerek ekranda sınandı.
- E19b göç kaydı 2.1.0'ın kendi göçüyle değil, aynı yetkiler API'den verilerek kuruldu.

## Ekran görüntüleri
Bakıldı (masaüstü 1366 ve telefon 390): E3, E8, E9 (dört pencere), E10, E11, E12 (masaüstü, dar, mobil), E13–E17, E19, W1, W3, W4. Yeni düğme ve yazılar komşularıyla aynı görünümde. `EKRAN_DIR=<klasör> node test/e2e/senaryo-kucuk-255.mjs` yeniden üretir.

## Commit'ler (yedek dalı `claude/ajan-255-kucuk-e`)
50cca8fea E12 · aca4e07ad E1, E2, E13–E15 · 869f2bb46 E5, E7, E18, E19, W1–W4 · 05b5db10d E3, E4, E8, E11, E16, E17 · ccc2fc040 E9 (yalnız `hof-ui.css`) · 1598e7803, e4199fff6, e82b883e3 ekran senaryoları ve rapor · 814a52847 kanıt.
