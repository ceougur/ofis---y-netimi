# DAR KONTROL P345e — RAPOR (t253-p345d..t253-p345e)

**SONUÇ (üç cümle):** Bir YÜKSEK GERİLEME var: yeni 'reserve' bloğu şüpheli parçası OLMAYAN her devir kartında da çalışıyor; yıl sonunda kısmen ödenmiş herhangi bir taksit kartında yeni yılda "Hangi Taksite" bağlı tahsilattan sonra Taksit İadesi ya da karşılıksız çek girilince cari kartı Gecikmiş, Alacak Yaşlandırma dilimleri, Taksit Kartları Ödenen / Kalan, Geciken Taksitler ve Nakit Akış devirsizden farklı çıkıyor (eski kodda devirli = devirsiz; şüpheli alacak gerekmiyor, iki saat diliminde aynı, 2.5.2 ile devredilmiş gerçek dosyada da üretildi). Ayrıca iki ÖNCEDEN VAR YÜKSEK / ORTA sınıf kapanmamış: (C) K'de bağlı tahsilatı olan şüpheli kartta iade K parasına inince hayalet 'Faturasız Alacak' 200 ve Gecikmiş farkı; (D) ikinci devir, kalem payının şüphesiz kalanını 2027 ekranlarının izlemediği taksite / vadeye yazıyor (2028 dilimleri hiç devredilmemiş eşten farklı — S-P345D-1 = A'ya aykırı). Farkın düzelttiği sınıflar (dk-p345d YÜKSEK-1/2/3'ün matris hücreleri, kilit hücreleri L01/L02/L04/L05, 2.5.2 dosyasında ':1f') devirli = devirsiz olarak doğrulandı; devirsiz dosya yeni = eski.

SÜREN KOŞU: yok (bütün koşular bitti; son: n4 (N48 / N49 / N53) yeni / eski İstanbul 16:52 UTC, çıkış 0).

Ortam (16:49 UTC): yük 1,16 / 4 çekirdek, bellek boş ~14 GB (kullanılabilir), disk boş 25 GB.

Betik ve çıktılar: `docs/kanit/2026-12-17/dk-p345e/` — `n-matris.mjs` (hücreler N01–N53, L01–L06; devirsiz eş aynı işlemlerle, Dönem Kilidi K; isteğe bağlı ikinci devir), `v252a.mjs` (v2.5.2 GERÇEK koduyla API'den dosya üretir + devirsiz eşini çıkarır), `v252b.mjs` (o dosyayı yeni / eski kodla açar; 2027 işlemleri, ikinci devir, Devri Yenile → Bitir → Geri Al), `kos.sh` (iki TZ koşucusu); ham çıktılar `out/` (n-, n2-, n3-, n53-, l-, v252a, v252b-*; her biri {yeni, eski} × {utc, ist}; durum.txt çıkış kodları — hepsi 0). Eski kod `git worktree add --detach /root/destek-ortam/dk-p345e/eski t253-p345d` (18d883ebd), v2.5.2 `…/v252` (bad65977a). Bütün koşular `HUKUK_LICENSE_URL=http://127.0.0.1:9`, sahte saat `config.now` (NOW 05.01.2027 10:00 +03; ikinci devirde 05.01.2028), `yuk-kilit.sh timeout`. UTC ve Europe/Istanbul çıktıları bütün hücrelerde AYNI (v252b'de yalnız rastgele çalışma kimlikleri farklı).

---

## BULGU YÜKSEK-A (GERİLEME) — yorum (2) / (7), NE ARA (a)(c): şüphesiz devir kartında (K'de kart tahsilatı var, şüpheli parça YOK) yeni yılda bağlı tahsilat + Taksit İadesi / karşılıksız çek — devirli ≠ devirsiz (cari kartı Gecikmiş dahil)
- Dosya:satır: `server/lib/obligation-queue.mjs:1186` `if (targets.length && (devirParts.length || card.payments.some(p => p.line.devirOpening)))` — yeni 'reserve' bloğu parçası OLMAYAN devir kartında da çalışıyor; `:1187` `neg` açılışı (K'de kartın GERÇEK tahsilatı) dışarıda bırakıyor → iade önce bağlı payı (targeted) en yeniden geri alıyor. Devirsizde (lib/plans.mjs allocate kural 3) iade önce bağsız havuzdan (K'deki kart tahsilatı dahil) düşer, yalnız artan eksi bağlı payı keser.
- Kurulum (hepsinde): kart 2.000 (Kayıt 01.10.2026; 20.11.2026 / 20.01.2027, 1.000'er), K'de karta bağsız 500 (01.12.2026); ŞÜPHELİ YOK. Bütün adımlar 200. Çıktılar `out/n2-*` (N45, N47; UTC + İstanbul), `out/n3-*` ve `out/n53-*` (N48, N49, N53; UTC), `out/n4-*` (N48, N49, N53; İstanbul — UTC ile aynı sayılar), `out/l-*` (L03; iki TZ). Eski kodda bu hücrelerde fark YOK (n4-eski-ist fark27 boş).

| Hücre | 2027 işlemleri | Devirsiz (= ESKİ devirli) | YENİ devirli |
|---|---|---|---|
| N45 | 2. taksite bağlı 300 (03.01) + iade 600 (04.01) | Yaşlandırma [VG 800 · 31–60 1.000]; cari Gecikmiş 1.000; taksitler (ödenen/kalan) 0/1.000 · 200/800; Nakit Akış 20.11.2026 1.000 + 20.01.2027 800 | [VG 1.000 · 31–60 800]; Gecikmiş 800; taksitler 200/800 · 0/1.000; Nakit Akış 800 + 1.000; Geciken Taksitler 1. taksit Ödenen 200 |
| N47 | 2. taksite bağlı 400 + 1. taksite bağlı 200 + iade 300 | [VG 600 · 31–60 600]; Gecikmiş 600; 400/600 · 400/600 | [VG 900 · 31–60 300]; Gecikmiş 300; 700/300 · 100/900 |
| N48 | 2. taksite BAĞLI çek 400 → karşılıksız | [VG 600 · 31–60 900]; Gecikmiş 900; 100/900 · 400/600 | [VG 1.000 · 31–60 500]; Gecikmiş 500; 500/500 · 0/1.000 |
| N49 | 1. taksite bağlı nakit 200 + 2. taksite bağlı çek 400 → karşılıksız | [600 · 700]; Gecikmiş 700 | [1.000 · 300]; Gecikmiş 300 |
| N53 | 2. taksite bağlı 300 + iade 300 (eşit) | [VG 700 · 31–60 800]; Gecikmiş 800 | [VG 1.000 · 31–60 500]; Gecikmiş 500 |
| L03 | N53, iade öncesi Dönem Kilidi 03.01.2027 | N53 ile aynı | N53 ile aynı (kilit ilgisiz) |
| N52 | bağsız kart 300 + iade 600 | fark yok | fark yok — yol yalnız BAĞLI tahsilatta açılıyor |

- 2.5.2 ile devredilmiş GERÇEK dosyada da (v252b, hücre E5: 2. taksite bağlı 300 + iade 600): yeni [VG 1.000 · 31–60 800], Gecikmiş 800; devirsiz eş [800 · 1.000], Gecikmiş 1.000; eski kod = eş. (`out/v252b-{yeni,eski}-{utc,ist}.json`.)
- 2028 (ikinci devir 31.12.2027): N45 / N47 Nakit Akış ve takvim günleri hiç ≠ iki (N45 hiç 20.11.2026 1.000 + 20.01.2027 800 · iki 800 + 1.000); eski kodda AYNI.
- Bakiye, Toplam, Mizan 120 / 128 / 129 aynı — fark kapama / yaşlandırma / Gecikmiş'te.
- Kök neden: P345e'nin YÜKSEK-1 düzeltmesi (iade bağlı payı en yeniden geri alır, açılışa dokunulmaz) şüpheli parçası olan kart için yazıldı; `|| card.payments.some(p => p.line.devirOpening)` koşulu yıl sonunda kısmen ödenmiş HER kartı bu yola sokuyor. Parçasız kartta açılış K'deki gerçek tahsilattır; devirsizde iade o havuzdan da düşer.
- Kullanıcıya etkisi: şüpheli alacak gerekmez — yıl sonunda kısmen ödenmiş herhangi bir taksit kartında "Hangi Taksite" seçilerek alınan tahsilattan sonra Taksit İadesi ya da o tahsilatın çekinin karşılıksız çıkması; yaygın iş akışı. Cari kartı Gecikmiş, Alacak Yaşlandırma, Geciken Taksitler, Taksit Kartları, Nakit Akış / takvim devirsizden farklı.
- Eski kodda: YOK (t253-p345d'de devirli = devirsiz, iki TZ) → **GERİLEME**.
- En küçük düzeltme önerisi: 'reserve' bloğunun koşulunu yalnız şüpheli parçası olan karta daralt (`if (targets.length && devirParts.length)`); parçasız devir kartı eski yoldan (net < 0 → kural 3) gitsin. Parçalı kartta da `neg`, açılışın K'deki GERÇEK tahsilat payını havuza katmalı (aşağıdaki YÜKSEK-C ile birlikte). Para çekirdeği → komşulara bütün mutabakat ve güvenilirlik testleri (ders 60). Kural sorusu değil (karar: devirli = devirsiz).

## BULGU YÜKSEK-C (ÖNCEDEN VAR; dk-p345d YÜKSEK-1'in kapanmamış kenarı) — yorum (2), NE ARA (a): K'de bağlı tahsilatı olan şüpheli kartta yeni yıl iadesi K'deki paraya inince hayalet 'Faturasız Alacak' ve Gecikmiş farkı
- Kurulum R3: kart 2.000 (20.11.2026 / 20.01.2027), K'de 1. taksite BAĞLI 300, şüpheli 1.000. Çıktılar `out/n-*` (N31), `out/n2-*` (N38, N39); iki TZ aynı; adımlar 200 (N31'de iade fazla ödeme onayıyla).
- N31 (2027: 1. taksite bağlı 300 + iade 500): devirsiz Yaşlandırma [VG 1.000 · 1–30 0 · 31–60 900 · 61–90 0 · 90+ 0 · Faturasız 0 · Şüpheli 700 · Toplam 1.900], cari Gecikmiş 200, kart Ödenen 100 / Kalan 1.900. YENİ devirli [1.000 · 200 · 700 · 0 · 0 · **Faturasız 200** · 700 · 1.900], Gecikmiş 0, kart 300 / 1.700; Nakit Akış devirsiz 20.11.2026 200 + 20.01.2027 1.000 ↔ devirli 20.01.2027 1.000 + 20.01.2027 200; takvim devirsiz 20.11.2026 200 ↔ devirli BOŞ (gecikmiş 200 takvimden düşüyor). ESKİ devirli: Faturasız 300 (yeni yalnız sayıyı değiştirdi).
- N38 (kart 200 + iade 400): devirsiz Gecikmiş 100; yeni = eski devirli: Faturasız 200, Gecikmiş 0.
- N39 (yalnız iade 200): yeni = eski devirli: Faturasız 200, 1–30 200; devirsizde Faturasız 0 (cari Gecikmiş aynı).
- 2027 rapor toplamı (n-yeni): Faturasız Alacak devirli 200 / devirsiz 0.
- Dosya:satır: `server/lib/obligation-queue.mjs:1186–1187` (aynı kök: `neg` açılışı — K'deki bağlı 300 açılışın içinde — havuzdan dışlıyor; iade bağlı payı keserken K'deki gerçek parayı düşmüyor, açılışla taksitler arasındaki fark faturasız artık olarak çıkıyor).
- Eski kodda: VAR (farklı sayıyla) → ÖNCEDEN VAR; P345e'nin kabul ettiği YÜKSEK-1'in kenarı kapanmadı.
- En küçük düzeltme önerisi: `neg` hesabına açılışın K'deki gerçek tahsilat payı (şüpheliye ayrılan pay hariç) katılsın; iade önce o havuzdan, sonra bağlı paydan düşsün (devirsiz kural 3 ile aynı sıra). YÜKSEK-A ile tek düzeltme.

## BULGU ORTA-D (ÖNCEDEN VAR, sayısı değişti) — yorum (4), NE ARA (c): ikinci devir kalem payının şüphesiz kalanını 2027 ekranlarının izlemediği taksite / vadeye yazıyor
- N33 (R3b: K'de 1. taksite bağlı 300, 2. taksit vadesi 20.12.2027, şüpheli 1.000; 2027: 1. taksite bağlı 500 + iade 500). 2027 ekranlarında yeni devirli = devirsiz: şüphesiz 200 1. taksitte (20.11.2026). İkinci devir (31.12.2027) cari satırı `devir-2027-kalem-line:…:2t` 300'ü vade 20.12.2027 ile yazıyor; yeni `KALEM_PIECE_REST` (receivable-aging.mjs:24 / :109) bunu vadeyle yaşlandırıyor.
- 2028 Alacak Yaşlandırma (hücre N33): hiç devredilmemiş [VG 0 · 1–30 1.000 · 31–60 0 · 61–90 0 · 90+ 700 · Faturasız 0 · Şüpheli 500 · Toplam 1.700]; YENİ iki kez devredilmiş [0 · 1.200 · 0 · 0 · 500 · 0 · 500 · 1.700]; ESKİ [0 · 1.100 · 0 · 0 · 600 · Faturasız 200 · …]. Rapor toplamı 2028 1–30: hiç 3.000 / iki 3.200 (`out/n2-yeni-*.json` ozet28). Bakiye, Toplam, Mizan 2028 aynı.
- N30 / N31 / N32 (aynı aile): 2028'de yalnız Nakit Akış / takvim günleri farklı (hiç 20.11.2026 200 + 20.01.2027 1.000; iki 20.01.2027 300 + 900). N15 / N17: günler farklı (01.11 ↔ 20.11; 01.10 ↔ 20.11).
- Kök neden: ikinci devirin parça payı (`:2t` 300) ilk devrin parçasındaki pay ve vadeyle yazılıyor; 2027'de bağlı tahsilat + iade sonrası şüphesiz kalanın taksiti değişti, plan.mjs doubtfulShares bunu izlemiyor. S-P345D-1 = A ("ikinci devir yılın kendi ekranlarını izler") ile çelişiyor.
- Eski kodda: VAR (farklı sayıyla, hayalet Faturasız 200 de vardı) → ÖNCEDEN VAR; P345e Faturasız'ı kapattı, dilimi kaydırdı.
- En küçük düzeltme önerisi: ikinci devirde kalem payı parçasının kalanını 2027'nin borç sırası çıktısındaki (cari kartı / Yaşlandırma'nın okuduğu) taksit ve vadeyle yaz — `devirRows`'un kullanıldığı kapamadan (assemble) okunsun, ilk devrin parça kimliğinden değil.

## YORUM (5) SINIFI — iki / üç devir kartlı caride vade / taksit değişikliği (ÖNCEDEN VAR; PARA sayısına dokunan biçimler var)
Kural koymuyorum (ders 43); sınıfın başka biçimleri ve para sayısına etkisi (`out/n-*`, iki TZ aynı; eski kodda da fark vardı, ayrıca hayalet Faturasız taşıyordu):
- N40 (üç kart, C öne; A'ya 200): dilimler 31–60 2.300 · 61–90 500 (devirli) ↔ 1.800 · 1.000 (devirsiz); kart B ve kart C Ödenen 500 / Kalan 500 ↔ devirsiz 0 / 1.000 (ikisine 2027'de tahsilat yok).
- N41 (parçasız kart B, A'nın önüne): kart B Ödenen 1.000 "ödendi" görünüyor, oysa B'ye yalnız 300 tahsil edildi; 61–90 0 ↔ 700.
- N42 (A'nın vadesi K'den sonraya, 20.02.2027): satırda VG 500 · 31–60 1.200 ↔ 1.000 · 700; **Alacak Yaşlandırma Toplam Gecikmiş 37.750 ↔ 37.250 (+500)**. Cari kartı Gecikmiş aynı.
- N43 (B'nin taksiti silinir; A'ya 300): 31–60 1.200 · 90+ 500 ↔ 700 · 1.000; kart A 800 / 200 ↔ 300 / 700; taksiti olmayan kart B 500 / 500 ↔ 0 / 1.000; Nakit Akış ve takvim devirli 02.09.2026 300 (B'nin KAYIT günü — taksit yok) + 20.11.2026 200 ↔ devirsiz 20.11.2026 500.
- N44 (B öne + bağsız 300): 31–60 1.200 · 61–90 500 ↔ 1.000 · 700; kartlar 500/500 · 500/500 ↔ 0/1.000 · 300/700.
- Değerlendirme: yorum (5)'in "bakiye, Gecikmiş, Şüpheli, Mizan aynı" saptaması N42'de Alacak Yaşlandırma 'Toplam Gecikmiş' için DOĞRU DEĞİL (+500); N41'de kart, tahsil edilmeyen 700'ü ödenmiş gösteriyor. Bakiye ve Mizan bütün hücrelerde aynı; Faturasız 0 (yeni kodda hayalet Faturasız yok). Soru aşağıda.

## KULLANICIYA SORULMALI
- S-DK345E-1 (yorum 5 sınıfı; ders 43 — kapama / gösterim sırası): Devirden sonra iki devir kartının vadesi yer değiştirince ya da biri silinince, devirde kapanmış sayılan pay hangi karta / taksite düşsün? Seçenek A: devirsiz dosya gibi her yıl GÜNCEL vade sırasıyla yeniden dağıtılsın (Toplam Gecikmiş, kart Ödenen / Kalan, Nakit Akış devirsizle aynı; Mikro / Logo / Netsis'te kapama sıralaması güncel vadeye göre yürür — belgeyle doğrulanmadı, hafızadan). Seçenek B: devirdeki kart eşleşmesi sabit kalsın (devir anındaki kapama korunur; N42'de Toplam Gecikmiş +500, N41'de kart B 'ödendi'). Seçenek C: Uç durum böyle kalsın (BİLİNEN SINIR olarak yazılır). ÖNERİ: A — ortak ilke (devirli = devirsiz) ve N42'deki Toplam Gecikmiş farkı nedeniyle.
- YÜKSEK-A / YÜKSEK-C / ORTA-D için kural sorusu YOK: karar metni (devirli = devirsiz; S-P345D-1 = A) sayıyı belirliyor.

## NE ARA
- (a) DENENDİ — dk-p345d üç bulgusunun hücreleri ve kenarları (N01–N24, N30–N39, L01–L06) iki TZ, eski kod (t253-p345d) ve devirsiz eşle: N01, N03, N04, N06–N10, N14–N18, N20–N24, N30, N32 yeni kodda devirli = devirsiz (eskide farklıydı → düzeldi); kalan: N31 / N38 / N39 (YÜKSEK-C), N45–N53 (YÜKSEK-A, gerileme). N05 (iade > net 400 → 400 "İade tahsil edilenden fazla olamaz"), N12 (kart tutarı değişikliği → 409 kilitli / arşiv cümlesi), N24 (kayıttan önceki vade → 400) iki dosyada aynı reddediliyor. N11 / N35 (taksitler toplamı kart tutarını aşınca) iki dosyada AYNI davranış — devirle ilgisiz. Betik n-matris.mjs.
- (b) DENENDİ — L01–L06 (Dönem Kilidi 03.01.2027): kilitli bağlı tahsilatın düzenlenmesi, silinmesi ve kilitli güne yeni tahsilat iki dosyada 409 ve aynı Türkçe kilit cümlesi (yeni = eski); kilitli kayıt değişmedi (veri tabanı okuması aynı). Sınırın geri alınması (`lockTaken`) kilitli kaydı değiştirmiyor; L01 / L02 / L04 / L05 yeni kodda devirli = devirsiz (eskide farklıydı); L03 / L06 YÜKSEK-A sınıfında (kilit ilgisiz). Betik n-matris.mjs (isle2).
- (c) DENENDİ (kısmen) — `git grep` çağıranları: withDevir → queueOnce (obligation-queue.mjs:382) bütün borç sırası okuyucuları; reconcileReceivables → overview.mjs:448 (Gecikmiş / mobil özet yolu), report-center.mjs:2081 (Alacak Yaşlandırma); doubtfulShares → devir/plan.mjs:554 (ikinci devir). Koşulan: Alacak Yaşlandırma, cari kartı Gecikmiş, Taksit Kartları, Geciken Taksitler, Nakit Akış, takvim, WhatsApp hedefi, Mizan 120 / 128 / 129, ikinci devir, Devri Yenile, Geri Al, 2.5.2 dosyası, devirsiz dosya (yeni = eski, bütün hücrelerde). KOŞULMAYAN: Ekstre, Cari Mizanı, mobil özet, Devir Raporu PDF / Excel (DENENMEYEN).
- (d) DENENDİ (okuma; testi koşmadım — görev metni ÖZ ELEŞTİRİ (3)): ders 59 — matriste şüpheli parçası OLMAYAN devir kartı hücresi YOK (her hücrede şüpheli var) → YÜKSEK-A'nın yanlış kodu testi GEÇİYOR (test bu gerilemeyi yakalamıyor). K'deki paraya inen iade hücresi yok (YÜKSEK-C), ikinci devir kalem payı kalanının taksit değiştirdiği hücre yok (ORTA-D). Testin 2.5.2 bölümü devirsiz eşle karşılaştırmıyor (fikstür sayısıyla). Testin 'BİLİNEN FARK' / 'izinli' sınıflarına güvenmedim; kendi devirsiz eşimle ölçtüm. "Artanı en eski boş paya yazma", "eksiz satırı kalem okuma" yanlış yolları N20–N24 ve 2.5.2 ':1f' ile ayırt ediliyor.

## BAŞ MİMAR YORUMLARI — değerlendirme
- (1) Parçanın güncel taksite eşlenmesi: tutar küçültme / büyütme, bölme, vade öne / geri, taksit silme, yeni taksit, iki parça (N11, N13–N18, N20–N24, N35) yeni kodda devirli = devirsiz; kaybolan ya da iki kez sayılan parça görmedim (Şüpheli / Toplam / bakiye / Mizan 128 aynı). Kart tutarı değişikliği iki dosyada 409. Kart silme: kod okumasıyla devir kartı silinemez (plans.mjs:1089 assertNotDevirRow) ve devirsiz eşte K kilidi reddeder — betikle DENENMEDİ. Kod notu: obligation-queue.mjs farkında `cardOfRef.get(part.ref) || (spare.length === 1 ? spare[0] : "")` — kimliği bulunamayan parça tek boş kartlı caride o karta yazılıyor; bunu zorlayan veri üretmedim (DOĞRULANMADI).
- (2) İade / karşılıksız netlemesi: parçalı kartta UYUYOR (N01–N10, N20, N24); parçasız devir kartında GERİLEME (YÜKSEK-A); K parasına inen iadede kapanmadı (YÜKSEK-C). Kilit reddi değişmedi (b).
- (3) 2.5.2 dosyası (v2.5.2 GERÇEK koduyla üretildi, E1–E7): ikinci devir yeni kodda `:1f` yazıyor (eski `:1k`). 2028 Faturasız Alacak yeni 8.000 (2027'yi aynen izliyor; karar 'eksiz faturasız aynen') · eski 2.400 · devirsiz eş 0 — karar sınıfı, eş ile fark eski kodda da var. Bakiye, Gecikmiş, Mizan eşle aynı; dilimler eşten farklı (karar sınıfı, eskide de). Devri Yenile (düzeltmesiz) → Bitir: bitti, nedenler boş; parçaları yeni biçime yazıyor (`:1t`, `:2k`, `:2t`) ve 2027 ekranları devirsize yaklaşıyor (E1 önce [1.000 · 0 · 0 · 0 · 1.000 · Faturasız 1.000] → sonra [1.000 · 0 · 1.000 · …]) — eski kodda da aynı (ÖNCEDEN VAR, bilgi: Yenile kullanıcının gördüğü 2027 sayılarını değiştiriyor). Geri Al ön bilgi nedenler [], bitti. İkinci devir bitti, durdurur []. E5 → YÜKSEK-A. İki TZ aynı.
- (4) Kalem payı kalanının vadeyle yaşlanması: N50 / N51 (fatura parçası tam kapanır / kart 1.000) yeni kodda 2028'de hiç = iki; kart payı parçasında ORTA-D (taksit değişince yanlış vade). Fatura vadesinin devirden sonra değişmesi DENENMEDİ.
- (5) Yukarıdaki bölüm: sınıf üç kartta, parçasız kartta, vade geri almada ve taksit silmede de var; N42'de PARA sayısı (Toplam Gecikmiş +500) farklı → soru S-DK345E-1.
- (6) WhatsApp {Son Ödeme}: K'den önce son ödemesi olan, 2027'de tahsilatı olmayan caride (N37, N39) devirsiz {25.11.2026, 300} ↔ devirli {01.01.2027, 0} — yeni = eski (ÖNCEDEN VAR) ve testin SON_TAHSILAT_BILINEN sınıfından GENİŞ (yalnız hiç tahsilatı olmayan cari değil). Hedef (sıradaki taksit, gecikmiş) aynı; bakiye aynı.
- (7) Devirsiz dosya: bütün hücrelerde devirsiz yeni = eski; yeni yollar devirParts / devirOpening / hasDevirRows ile korunuyor. Ama "yalnız devir satırı olan carilerde" doğru, "yalnız şüpheli parçalı kartta" değil — YÜKSEK-A.
- (8) Kod okuması: yeni eşleme ve netleme döngüleri bellekte (parça / pay / kapama haritaları; `input.schedules` önceden okunmuş); öğe başına veri tabanı okuması görmedim. receivable-aging yalnız var olan sorguya `due_date` sütunu ekliyor (hasDevirRows iken). plan.mjs tek ifadelik değişiklik. Ölçüm yapmadım.

## DOĞRULANMADI
- obligation-queue.mjs `spare.length === 1` dalı (kimliği bulunamayan parça tek boş karta) — veri üretilmedi.
- YÜKSEK-A'nın Ekstre, Cari Mizanı, mobil özet ve Devir Raporu'ndaki görünümü (aynı borç sırasını okudukları için etkilenmeleri BEKLENİR, koşulmadı).
- "Yaygın programlarda kapama güncel vadeye göre" — belgeyle doğrulanmadı.

## DENENMEYEN
- Ekstre, Cari Mizanı, mobil özet, Devir Raporu PDF / Excel, arayüz ekranları (yalnız API).
- Kart silme (kod okuması), fatura vadesinin devirden sonra değişmesi, kart tutarı değişikliğinin kabul edildiği bir yol.
- Farkın kendi testleri iki TZ / eski kodda (görev metni gereği koşulmadı), mutasyon, tam npm test, kâhin, mutabakat / güvenilirlik, e2e.
- t253-p345c ile karşılaştırma; ölçüm (yorum 8).

## SONRAKİ SÜRÜME
- Aynı gün Nakit Akış satır bölünmeleri (N01, N06, N07, N20, N43 — 2028'de toplam aynı, satır sayısı farklı): DÜŞÜK.
- Devri Yenile'nin 2.5.2 dosyasında 2027 ekran sayılarını değiştirmesi (eski kodda da): bilgi; kullanıcıya duyurulmalı mı karar baş mimarda.
- WhatsApp {Son Ödeme} genişletilmiş sınıfı (yorum 6) — zaten sonraki düzeltme turuna yazılı; kapsam N37 / N39 ile genişletilmeli.

## OKUNAN DOSYALAR
CLAUDE.md; docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md; docs/devir/2.5.3-DEVAM/dk-p345e-istem.txt; docs/devir/2.5.3-DEVAM/dk-p345e-girdi.md; `git diff t253-p345d t253-p345e` (server/lib/devir/plan.mjs, server/lib/obligation-queue.mjs, server/lib/receivable-aging.mjs; test/devir-p345e-matris-253.test.mjs tamamı; test/fixtures/p345e-v252/ başı); server/lib/obligation-queue.mjs 170–330, 860–890, 1100–1300; server/routes/plans.mjs 994–1030, 1078–1100, 1158–1215; test yardımcıları (test/banka-210-ortak.mjs, test/helpers.mjs, test/fixtures/devir-d4a-yeni-yil.mjs, devir-d4b1/d4b2/d4c1/d4a9-ortak.mjs, d4c2-yenile-ortak.mjs, goreli-tarih / surec-saati-sabah); önceki dar kontrol betikleri `git show fae09bdfe:` (dk-p345d senaryo-6, 7, 12a, 12c, kos.sh).

## SON YEDEK COMMIT
Rapor ve kanıtın tamamı a2ff7f4b3e076661629b50606c09800f90d95d2b'de (`git ls-remote origin claude/ajan-253-dk-p345e`, 16:53 UTC); bu satırı ekleyen commit ondan sonraki tek belge commit'idir.
