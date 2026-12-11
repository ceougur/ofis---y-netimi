# son-mm1 — rapor (MM-1 + UX-13; S-MS-1 = A)

Ajan: son-mm1 · taban `t252-b2` (04fa11d18) · yedek dalı `claude/ajan-252-son-mm1` · tasarım notu `docs/devir/2.5.2-DEVAM/son-mm1-tasarim.md`.
SÜREN KOŞU: yok. Bütün koşular bitti.

## 1. Değişen gözlenebilir davranışlar (önce → sonra)

1. **Devri Yenile › Bitir ön denetimde durunca** (Yönetim › Yıl Sonu Devri; örnek: oturumda 28.12.2026 tarihli alış faturası 500,00 + 100,00 KDV, Aralık KDV'si mahsuptan sonra değişti):
   - Önce: iş `stopped`, düzeltme oturumu kapanır, çalışma klasörü silinir, bakım kipi kalkar; oturuma girilen fatura KAYBOLUR (eski oturum adresi 404, yeni Yenile oturumunda fatura 0). İleti "Verileriniz değişmedi" der.
   - Sonra: iş `oturum` kalır, oturum adresi açılır (aynı adres, fatura **1**), çalışma klasörü ve oturum dosyası (`yenile-kaynak.sqlite`) yerinde, bakım kipi ve tek devir işlemi kilidi sürer, arşiv satırı `suruyor`, oturum süresi TAM süreyle yeniden başlar. Oturumda Aralık mahsubu Geri Al + yeniden mahsup → Bitir → **Devir Yenilendi**; yeni yılın açılışları (cari, kasa, stok, KDV, fiş, KDV ayrıntısı — 6 anahtar) aynı düzeltmenin devirden ÖNCE girildiği eşin programın kendi devriyle ürettiği açılışlarla birebir; tedarikçinin açılışı **600,00** (bir kez), indirilecek KDV **100,00**; arşivde 28.12 faturası **1**. 001 ve 002'de aynı.
2. **Aynı durumda ekran**: önce kapanmış iş kartı "Devri Yenileme Durdu — 2026 yılının yenilenmesi tamamlanmadı. Şirketin verisi değişmedi.", başlık "Devri Durduran Nedenler 2", devrin cümleleriyle özet ve yalnız **Duruma Dön** (oturuma dönüş yok); sonra oturum açıkken **"Devri Yenileme Durdu"** kartı: "2026 yılının yenilenmesi tamamlanmadı; düzeltme oturumunuz açık ve girdiğiniz düzeltmeler duruyor. Aşağıdaki nedenleri oturumda giderip Bitir'e yeniden basın. Şirketin verisi değişmedi.", oturumun kapanacağı saat, nedenler, çakışma listesi ve düğmeler **Düzeltme Oturumuna Dön** (Düzeltme Oturumuna Git ile aynı adres, aynı birincil düğme görünümü ve yer), Bitir, Vazgeç, Duruma Dön.
3. **İleti (Yenile, oturum açık)**: özet "Ön Denetim Devri Yenilemeyi Durdurdu" — Ne Oldu "Devri yenileme ön denetimde durdu: düzeltilmiş yılda devri durduran 1 neden var (her biri aşağıda ayrıca yazılı).", Neden "Bu nedenler giderilmeden yeniden üretilen yılın açılış bakiyeleri yanlış kurulur; yenileme uygulanmadı.", Ne Yapmalı "Yıl Sonu Devri'nde Düzeltme Oturumuna Dön ile oturuma girin / Aşağıdaki her nedeni oturumda giderin / Düzeltme oturumunda Bitir'e yeniden basın", Nereye "Yönetim › Yıl Sonu Devri › Düzeltme Oturumuna Dön", güvence "Canlı veriniz ve arşiv değişmedi; düzeltme oturumunuz açık, girdiğiniz düzeltmeler duruyor." Önce: devrin cümleleri ("devir başlatılmadı, yedek de alınmadı", "Ön İzleme'yi yeniden başlatın", "devri yeniden onaylayın", "Verileriniz değişmedi."). Neden satırlarında YALNIZ RESTART adımı ("Yıl Sonu Devri'ne dönüp Ön İzleme'yi yeniden başlatın.") → "Düzeltme oturumunda Bitir'e yeniden basın."; nedenin geri kalanı (ay, tutar, nereye) AYNEN. Değişmez / disk / yazım reddi / Yenile denetimi / RENEW_STOP (K sonrası, çakışma, taşınan kalem, iki yerde, fiş ters, Mutabakat, şema) / kesinti iletileri de oturumun açık olduğunu ve oturumda ne yapılacağını söyler; kodlar (`yenile:<kod>`, `on-denetim` …) değişmedi.
4. **Takas aşamasında durma** (kilitli dosya, takas kesildi, bekleyen 001 hazırlığı): davranış AYNEN (oturum kapanır, canlı ve arşiv yenilemeden önceki hâlinde); ileti dürüst: Neden sonuna "; düzeltme oturumunda girdiğiniz düzeltmeler yeni yıla aktarılamadı ve oturum kapandı", adım "Devri Yenile'yi yeniden başlatıp düzeltmeleri yeniden girin", güvence "Canlı veriniz ve arşiv değişmedi (yenilemeden önceki hâlinde); düzeltme oturumu kapandı, düzeltmeleriniz uygulanmadı." Önce: "Devri Yenile'yi yeniden başlatın." + "Şirketin verisi ve arşivi yenilemeden önceki hâlinde." (bekleyen hazırlıkta "Verileriniz değişmedi.").
5. **UX-13 (Devri Durduran Nedenler başlığı)**: özet satırı sayılmaz, listenin üstünde sırasız durur. Örnek: önce başlık **2**, metin "1 neden" → sonra başlık **1** = metin 1 = sıralı neden 1. Aynı bileşeni kullanan olağan devrin kopyada ön denetim ekranında da aynı kural (özet + 2 neden: önce 3 → sonra 2). Olağan devrin ön izleme ekranında özet listede yoktu — sayı değişmez.
6. **Üst üste durma**: ikinci Bitir'den önce önceki koşunun iş parçacığı çıktıları silinir (taban ve oturum dosyası kalır); nedenler birikmez (iki durmadan sonra 2, 4 değil). Vazgeç / süre aşımının nedeni durma nedenlerinin YERİNE yazılır.
7. **Durmadan sonra süre aşımı**: 'sure-doldu' ile bugünkü kapanış (oturum kapanır, klasör silinir, bakım kalkar); süre durma anından TAM süreyle sayılır.
8. **Durmadan sonra yeniden başlatma**: bugünkü davranış AYNEN — oturum bulunamaz (404), bakım kalkar, canlı ve arşiv aynı, Yenile yeniden açılır (`hazir`).
9. **(Ek — bu turda bulunup düzeltildi)** Oturum yeniden açılırken iş parçacığı çıktıları silinemezse (dosya başka programda açık) iş `running`de asılı kalmaz: uyarı günlüğe yazılır, oturum açılır; sonraki Bitir silmeyi en başta yeniden dener, yine olmazsa "beklenmeyen" (oturum açık) ile durur; engel kalkınca Bitir olağan sürer. (İlk kodumda bu hata catch bloğundan kaçıyordu — mutasyon m7 ile tutulur.)

## 2. Değişen dosyalar (`git diff t252-b2 --stat`, kanıt hariç — hepsi DOSYA SINIRI içinde)

| Dosya | Değişiklik |
|---|---|
| `server/routes/devir.mjs` | Yalnız Yenile Bitir / iptal: `runRenew` (`st.takas`, yeniden açma, çıktı temizliği), `cancelRenew` (nedenler yerine), Bitir başında nedenlerin temizlenmesi, `clearRenewOutputs` / `reopenRenew` / `renewFilesKept`; test kancası `testOps.rm` yalnız `yenile-cikti` etiketinde zorla EPERM (öbür etiketler aynen) |
| `server/lib/devir/iletiler.mjs` | `devirYenileIletisi`'ne `oturumAcik` / `takas` bağlamı; `devirYenileDurmaIletileri`, `yenileOturumundaNeden`, `YENILE_BITIR_ADIMI` (yalnız Yenile iletileri) |
| `server/lib/devir/preflight.mjs` | Yalnız `yenileAdimi(step)` (RESTART → Yenile adımı; tam eşitlik) + içe aktarım. Ön denetimin koşulları / kodları / sayıları değişmedi |
| `client/assets/hof-devir.js` | `nedenlerHtml` sayımı (UX-13), Yenile 'durdu' kartı + Düzeltme Oturumuna Dön |
| `test/son-mm1-yenile-durma.test.mjs`, `test/son-mm1-ileti.test.mjs`, `test/e2e/senaryo-son-mm1.mjs` | yeni |
| `test/devir-d4c2-yenile.test.mjs`, `test/devir-d4c4-cakisma.test.mjs`, `test/devir-d4c4-neden.test.mjs`, `test/devir-ktapos2.test.mjs`, `test/e2e/senaryo-d5t2-yenile.mjs` | İŞ 5: beklentisi değişen mevcut testler ('stopped' → 'oturum' + Vazgeç; takas iletisinin yeni metni; e2e 'durdu' kartı + Vazgeç) |
| `docs/devir/2.5.2-DEVAM/son-mm1-*`, `docs/kanit/2026-12-11/son-mm1-*` | tasarım, rapor, kanıt |

## 3. TARAMA tablosu (etkilenen yollar ve testleri)

| Yol / tüketici | Nasıl bulundu | Sonuç |
|---|---|---|
| Yenile birim testleri (26 dosya) | `git grep -l -E "devir/yenile\|yenileBaslat\|Devri Yenile" test` (yalnız *.test.mjs; e2e, fikstür, `test/bagimsiz` hariç — kâhin dosyaları OKUNMADI) | İlk koşu (UTC) 11 beklenen kırmızı (d4c2-yenile 5, d4c4-cakisma 1, d4c4-neden 3, ktapos2 1 + ilk koşuda d4c2-yenile 10 dk asılı kaldı, kendi sürecimi durdurdum — açık kalan oturumla sonraki testler 503; nedeni ayrıca okunmadı, açık oturumla `app.close()` ayrı denemede asılı KALMADI). Dört test güncellendi → iki TZ: parça 1 96/96, parça 2 217/217 |
| İleti testleri (27 dosya, Yenile listesinde olmayanlar) | `git grep -l -E "iletiDenetimi\|devirYenileIletisi\|devirUygulamaIletisi" test` | iki TZ 332/332 (olağan devrin iletileri değişmedi) |
| Yenile / durma ekranı e2e (6 + kendi) | `git grep -l -E "Devri Yenile\|Devri Yenileme Durdu\|Devri Durduran Nedenler\|Düzeltme Oturumu" test/e2e` | d5t2-yenile 75, d5t3-001 72, d5t3-bekleme 21, d5t2-v251 24, d5t3-v251 20, d5t2-devirsiz 23 (ESKI = t252-b2: devirsiz DOM aynı), son-mm1 25 — iki TZ hepsi 0 başarısız |
| Neden listesi bileşenini okuyan öbür e2e (UX-13 komşusu) | `git grep -l -E "devir/yenile\|data-devir-yenile\|hof-devir-sayi\|data-devir-nedenler" test/e2e` | d5-devir-252 76, d5-v251-devir-252 17, kta-x-pos-devir-252 23, kta2-ileti-252 13, ktapos-devir-252 18 — iki TZ 0 başarısız |
| Test kancası (`kilitli`) kullananlar | `testOps` çağıranları | d4c4-neden, d4c2-yenile-kesinti, d4c3-001-yenile-kesinti son kodda UTC 25/25 |
| Kaynak tarayıcılar (ders 58) | lisans-servisi-izolasyonu, platform-tasinabilirlik, yazim-duzeni, ci-kapi-listesi, kanit-araci | son kodda UTC 73/73 |

Listeler: `docs/kanit/2026-12-11/son-mm1-komsu-listeleri.txt`.

## 4. Yeni / değişen testler — kırmızı nedeni (eski kod `t252-b2`, ayrı kopya) + yeşil (iki TZ)

| Test | Eski kodda (iki TZ) | Yeni kodda (iki TZ) |
|---|---|---|
| `son-mm1-yenile-durma` + `son-mm1-ileti` (a)–(i) | 3/16 geçti, 13 başarısız — nedenler: `devirYenileDurmaIletileri` yok; `preflight.yenileAdimi is not a function`; takas metni yok; olağan sayım 3 !== 2; "oturum açık kalmalı (stopped kopya)"; (f) eski takas metni; (i) 'stopped' !== 'oturum' | 16/16 (e14d0e4), (j) eklenince 17/17 (c7181dd) |
| (j) çıktı bırakan durma üst üste | 0/1 — `expected 'oturum', actual 'stopped'` | 1/1 |
| d4c2-yenile, d4c4-cakisma, d4c4-neden, ktapos2 (değişen) | 52/59, 7 başarısız — 'stopped' (beklenen 'oturum') ve takas iletisinin eski metni | 59/59 |
| e2e `senaryo-son-mm1` | çıkış 1 — `data-devir-yenile-durum="durdu"` 180 sn'de gelmedi (eski 'stopped' kartı; başlık 2 / metin 1 — `son-mm1-ekran/eski-*-hata.png`) | 25/25 |
| e2e `senaryo-d5t2-yenile` (değişen) | çıkış 1 — 52 geçti, `[data-devir-yenile-durum="durdu"]` beklenirken düştü | 75/75 |

Kanıt (komut + çıktı): `docs/kanit/2026-12-11/son-mm1-{yeni,eski,son,son2,degisen,degisen-eski,j-eski}-*.{json,log,out}`, `son-mm1-e2e-*.out`.

## 5. Kabul koşulları

- 4 (a)–(i) (+ (j)) iki TZ YEŞİL, tabanda beklenen nedenle KIRMIZI — yukarıda.
- 6'daki mutantların hepsi ÖLDÜ (aşağıda; görevdeki m1–m6 + kendi eklediğim m7, m8).
- 5'teki mevcut testler iki TZ YEŞİL — yukarıda.
- Ekran görüntüleri (masaüstü + 390 px) ve komşu stil karşılaştırması: e2e'de Dön ↔ Git hesaplanmış stil (yazı ailesi, punto, kalınlık, yükseklik, köşe, çerçeve, zemin, renk) birebir; 390 px'te Dön'ün sağ kenarı 234 ≤ 390, sayfa genişliği 390 (yatay kaydırma yok).
- `git diff t252-b2 --stat` yalnız DOSYA SINIRI içinde (bölüm 2).

## 6. Mutant tablosu (ayrı kopya `/root/destek-ortam/son-mm1/mut`, commit c7181dd; `son-mm1-yenile-durma` + `son-mm1-ileti`, 17 sınama)

| Mutant | UTC | Europe/Istanbul | Öldüren sınamalar |
|---|---|---|---|
| m1 durmada çalışma klasörü yine silinir | ÖLDÜ 4 başarısız | ÖLDÜ 4 | (a) "çalışma klasörü SİLİNMEDİ", (e)+(c), (b), (j) |
| m2 iş 'stopped' kalır | ÖLDÜ 7 | ÖLDÜ 7 | (a) "oturum açık kalmalı", (e), (d), K sonrası, (i), (b), (j) |
| m3 oturum süresi yeniden başlamaz | ÖLDÜ 5 | ÖLDÜ 5 | (d) + ardından açık kalan oturum yüzünden K sonrası, (f), (i), (b) |
| m4 Yenile iletisi devrin cümlesine döner | ÖLDÜ 7 | ÖLDÜ 7 | (a) ilk Bitir iletisi, (e), (d), K sonrası, (f), (i), (b) |
| m5 başlık özet satırını sayar | ÖLDÜ 2 | ÖLDÜ 2 | (h) Yenile 2 !== 1, olağan devir 3 !== 2 |
| m6 takas aşamasında da oturum açık | ÖLDÜ 3 | ÖLDÜ 3 | (f), (i), (b) |
| m7 (ek) çıktı silme hatası yutulmaz | ÖLDÜ 1 | ÖLDÜ 1 | (j) — EPERM yakalama bloğundan kaçar |
| m8 (ek) çıktılar hiç silinmez | ÖLDÜ 8 | ÖLDÜ 8 | (a) arsiv.sqlite + yeni-yil.sqlite kaldı, (e) ikinci Bitir 'beklenmeyen', (j) … |

Mutant metinleri: `docs/kanit/2026-12-11/son-mm1-mutant.py.txt`, betik `son-mm1-mutasyon.sh.txt`; ham çıktılar `son-mm1-mut-<m>-<tz>.*`. m5 için ayrıca e2e koşulmadı (birim (h) iki TZ öldürdü).

## 7. Hız

Değişen yol yalnız Yenile Bitir'in durma kolu, iş durumu okuması ve durma ekranı; liste / rapor yolu değişmedi → hız ölçümü GEREKMEDİ (görev 7). Durmadan sonra eklenen iş: çalışma klasöründeki 2–3 çıktı dosyasının silinmesi (yalnız durma yolunda).

## 8. Ekran görüntüleri (bakıldı — ders 57)

`docs/kanit/2026-12-11/son-mm1-ekran/`: `{UTC,Europe-Istanbul}-01-oturum-acik.png`, `-02-durdu-masaustu.png`, `-02b-durdu-masaustu-tam.png`, `-03-durdu-390-tam.png`, `-04-oturuma-donuldu.png`, `-05-yenilendi.png`; eski kod: `eski-UTC-hata.png`, `eski-Europe-Istanbul-hata.png` (başlık 2 / metin 1, "Duruma Dön" tek düğme).

## KULLANICIYA SORULMALI

Yok.

## BAŞ MİMAR KARARI GEREKİYOR

1. **Test kancası** `testOps.rm` (`server/routes/devir.mjs`, ortak test kancası) — yalnız yeni `yenile-cikti` etiketinde zorla EPERM verir; öbür etiketlerde davranış aynen. Ek (j) sınamasını mümkün kılmak için; görev "Yenile Bitir / iptal / durum kısmı" diyordu — kancanın kendisi bu kısma hizmet ediyor ama ortak fonksiyonda. Değerlendirin (geri alınırsa m7'yi tutan sınama kalmaz).
2. **Madde 9 (çıktı silinemezse asılı kalmama)** görevde yazılı değildi; kendi kodumun hata yolunu kapatıyor (yeni yol). Kabul edilmezse tek satır (`.catch`) geri alınır.

## SONRAKİ SÜRÜME (2.5.3)

- KDV neden satırının 'Nereye' bağlantısı (Raporlar › KDV Özeti › KDV Mahsup Fişi Oluştur) yönetim ekranından CANLI şirkete gider (şirket bakımda) — oturum içinden açılmaz; Yenile bağlamında oturum adresine yönlendirme.
- Neden metinlerindeki 'bu yüzden devir duruyor' ve RESTART dışındaki devir adımları ('Dondurma bitince Ön İzleme'yi…', 'Düzeltmeden sonra Ön İzleme'yi…', 'Ön İzleme'yi yeniden başlatın ve devri yeniden onaylayın' — ör. atanmamış banka) Yenile'de aynen kaldı (görev: YALNIZ RESTART).
- Oturum şeridi başka bir sekmede açıksa: Bitir'i izleyen o sekme 'running'i görünce 'Düzeltme Oturumu Bitirildi' kipine geçer; oturum yeniden açıldığında o sekme sayfa yenilenene kadar kapalı sayar (veri kaybı yok; yenileyince düzelir).
- Sunucu günlüğünde her durmada "Devri Yenile tamamlanamadı … Error: on-denetim" WARN (tabanda da vardı).

## DOĞRULANMADI

- Yenile (26) ve ileti (27) listelerinin iki TZ koşusu e14d0e4'te; c7181dd'nin farkı (yalnız durma yolunda çıktı silme hatasının yakalanması + `yenile-cikti` test kancası) sonrası kancayı kullanan üç test (UTC 25/25), kendi testlerim (iki TZ 17/17), mutasyonlar, değişen dört test ve bütün etkilenen e2e (iki TZ) yeniden koşuldu; 26 + 27'lik listeler yeniden koşulmadı.
- Gerçekten kilitli dosya (Windows'ta virüs tarayıcısı) — yalnız zorla EPERM kancasıyla; Windows CI'de görülmedi.
- Kesinti (iş parçacığı süre aşımı / çöküş) yolunda oturumun yeniden açılması — kodla 'beklenmeyen' (oturum açık) iletisine gider; sınaması yok. Süre aşımında `worker.terminate()` beklenmeden çıktılar silinir (Linux'ta silme sorun değil; Windows'ta silinemezse madde 9'un yolu).
- İlk Yenile koşusunda d4c2-yenile'nin 10 dk asılı kalmasının nedeni okunmadı (açık kalan oturumla `app.close()` ayrı denemede 2 kipte asılı kalmadı; testler güncellenince dosya asılı kalmadan geçti).

## DENENMEYEN

- Tam `npm test`, bütün e2e listesi, komşu taraması, d3 gerçek veri — görev gereği ana oturumda.
- Windows (CI'de görülecek; dosyaya dokunan yol — ders 48).
- 1 milyon / 100 bin satırlık veride Bitir durma süresi (hız ölçümü gerekmedi).

## BİLİNEN SINIRLAR

- Oturum açıkken program yeniden başlarsa oturum ve oturumda girilen düzeltmeler bugünkü gibi kaybolur (görev 6: değiştirilmedi; (i) ile kayıt altında).
- Takas aşamasındaki durmada düzeltmeler yeniden girilmelidir (ileti bunu açıkça söyler).

## CI listesine eklenecek

- `test/e2e/senaryo-son-mm1.mjs` — package.json'a `"test:senaryo-son-mm1-252": "node --disable-warning=ExperimentalWarning test/e2e/senaryo-son-mm1.mjs"` ve ci.yml'ye `node tools/kanit.mjs kos e2e-senaryo-son-mm1-252 npm run test:senaryo-son-mm1-252` + Doğrulama Kapısı `--beklenen` listesine `e2e-senaryo-son-mm1-252` (ana oturum ekler; ci-kapi-listesi bugün yeşil).
- Yeni birim testler `npm test` deseni (`test/**/*.test.mjs`) ile zaten koşar.

## Kılavuz metni önerisi (Yıl Sonu Devri › Devri Yenile)

"Bitir'e bastığınızda yenileme durursa düzeltme oturumunuz açık kalır ve girdiğiniz düzeltmeler kaybolmaz. Yıl Sonu Devri'nde 'Devri Yenileme Durdu' kartındaki nedenleri okuyun, **Düzeltme Oturumuna Dön** ile oturuma girip nedenleri giderin ve Bitir'e yeniden basın. Vazgeçmek isterseniz **Vazgeç**'e basın; şirketin verisi ve arşiv değişmez."

## Commit listesi (`git log --oneline t252-b2..HEAD`)

Raporun commit'i en üstte; öncekiler:
3b002d931 İŞ 5 + İŞ 6 kanıt · 5f32ade17 (yorum) ders 59 notu · c7181dd8c İŞ 1 eki (çıktı silinemezse asılı kalmaz; (j)) · 7ed472eea İŞ 5 kanıt (eski kod kırmızısı) · 661491280 İŞ 5 kanıt (listeler) · e14d0e4dc kanıt (yeni testler / e2e) · 3dfc9ec45 İŞ 5 (1) mevcut testler · 2aa2f12b4 taslak · 060f249d1 İŞ 4 testler · 6f0c4d76c İŞ 3 ekran · 2897cc27f İŞ 1 kod · f6f3c6659 İŞ 2 ileti · b6e12bd04 tasarım · 0b9e675ea taban kanıtı.

## Dal ucu

`git ls-remote origin claude/ajan-252-son-mm1` → raporun commit'i (SubagentHandback iletisinde yazılı).

## Ana oturumun yeniden koşacağı komutlar

```
# kod: claude/ajan-252-son-mm1 ucu; eski kod: git worktree add --detach <yol> t252-b2 (yeni testleri o kopyaya kopyalayın — ders 51)
for tz in UTC Europe/Istanbul; do
  TZ=$tz HUKUK_LICENSE_URL=http://127.0.0.1:9 node tools/kanit.mjs kos son-mm1-$tz -- node --test test/son-mm1-yenile-durma.test.mjs test/son-mm1-ileti.test.mjs
  TZ=$tz HUKUK_LICENSE_URL=http://127.0.0.1:9 node tools/kanit.mjs kos son-mm1-degisen-$tz -- node --test test/devir-d4c2-yenile.test.mjs test/devir-d4c4-cakisma.test.mjs test/devir-d4c4-neden.test.mjs test/devir-ktapos2.test.mjs
  TZ=$tz LANG=tr_TR.UTF-8 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 node test/e2e/senaryo-son-mm1.mjs
  TZ=$tz LANG=tr_TR.UTF-8 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 node test/e2e/senaryo-d5t2-yenile.mjs
done
# eski kod kırmızısı: aynı komutlar DEPO=<t252-b2 kopyası> (e2e) / kopyanın içinden (birim)
# mutasyon: docs/kanit/2026-12-11/son-mm1-mutant.py.txt (python3 <dosya> <kopya kökü> m1..m8)
```

## DERS 59 TABLOSU (hangi yanlış kod hangi sayıyla ayırt edilir)

| Yanlış kod | Ayırt eden beklenti |
|---|---|
| Durmada düzeltmeyi kaybeden (klasör silinir / iş stopped) | oturum adresinde 28.12 faturası 1 (0 olurdu); yeni yılın tedarikçi açılışı 600,00 ve indirilecek KDV 100,00 kâhinle birebir (düzeltmesiz açılış kâhinden FARKLI — testte ayrıca iddia) |
| Düzeltmeyi iki kez uygulayan (birikmiş çıktı) | tedarikçi 600,00 (1.200,00 olurdu) |
| Süreyi kalan süreyle kuran / hiç kurmayan | oturum 6 sn, Bitir 4. sn'de; durmadan 3,5 sn sonra hâlâ 'oturum' (kalan süreyle kapanmış olurdu), sonra 'sure-doldu' (zamanlayıcısız hiç kapanmazdı) |
| Nedenleri biriktiren | iki durmadan sonra nedenler 2 (4 olurdu) |
| Çıktıları silmeyen | ön denetim durması arsiv.sqlite + yeni-yil.sqlite bırakır: (a) yalnız taban + oturum dosyası, (e) ikinci durma yine ön denetim ('beklenmeyen' olurdu), (j) çakışma dört kez |
| Takasta da oturumu açık bırakan | (f) 'stopped', oturum adresi 404, bakım kapalı |
| Başlıkta özeti sayan | özet + 1 neden → 1 (2); özetsiz 2 neden → 2 (her şeyi bir eksik sayan 1 derdi); olağan devir özet + 2 → 2 (3) |
| RESTART dışındaki adımları da değiştiren / hiç değiştirmeyen | 'Dondurma bitince Ön İzleme'yi…' AYNEN; neden satırının son adımı "Düzeltme oturumunda Bitir'e yeniden basın." |
| Olağan devrin iletisini değiştiren | taban metinleri birebir (`son-mm1-taban-*`) |
| Silme hatasını yutmayan | (j) ilk Bitir 'oturum' + ikinci 'beklenmeyen' (iş 'running'de kalır / yakalanmamış hata) |
