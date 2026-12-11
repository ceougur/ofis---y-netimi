#!/usr/bin/env python3
# 2.5.2 D4b TUR 1 görev metni — DEVİR YERİ'nin ikinci işi: D4a tur 1 bitince kilit paketi çalışma dalında DEĞİLSE (iş listesi A 'Sıradakiler',
# DEVİR YERİ SIRASI satırındaki BAŞ MİMAR KARARI). Kapsam: tasarım §4.1'in 0–7. adımları (kopyada üret → doğrula); TAKAS (8–9) D4b tur 2'de.
# Kararlar 2.5.1 ve 2.5.2 iş listelerinden AYNEN çekilir (2.5.1 d4a1 üreticisinin çekim satırları AYNEN kullanılır). Ana oturum, 02.12.2026.
# Çalıştır: python3 -I docs/devir/2.5.2-DEVAM/d4b1-uret.py   (TABAN etiketi ajan başlarken konur: t252-d4b1-taban = D4a tur 1'in yedek dalı ucu)
ANA = '/home/user/ofis---y-netimi'
exec(open(ANA + '/docs/devir/2.5.2-DEVAM/ortak.py', encoding='utf-8').read())
_eski = open(ANA + '/docs/devir/2.5.1-DEVAM/d4a1-uret.py', encoding='utf-8').read()
_bas = "IS = open('/home/user/ofis---y-netimi/docs/2.5.1-IS-LISTESI.md', encoding='utf-8').read()"
_son = "TABAN = 't251-d4a-taban'"
assert _eski.count(_bas) == 1 and _eski.count(_son) == 1, 'çekim bölümü bulunamadı'
exec(_eski[_eski.index(_bas):_eski.index(_son)])  # satir, parca, ZINCIR, K_0707, K_KD, PD, K_UZ1, UZ_UYG, UZMAN, UZ_EKSIK, KD_OKUMA, KD28, SUR5, BM_10, T5_DOG, K_T51

IS2 = open(ANA + '/docs/2.5.2-IS-LISTESI.md', encoding='utf-8').read()
P15 = parca('BAŞ MİMAR KARARI 27.11 06:50 UTC (P-D RAPORU', "(15) P-D'nin D4-ÖK", ' (16) Devir planı')
BM_D4B = parca('| DEVİR YERİ SIRASI |', 'BAŞ MİMAR KARARI: D4a-1', ' |', IS2)
YER_252 = satir('KULLANICI KARARI 02.12.2026 (AYNEN: "2.5.1 den diğer sürüme', IS2)
WA_252 = parca('BAŞ MİMAR KARARI 02.12.2026 08:33 UTC (aynı iletide kullanıcı yetkisiyle', '(2) WHATSAPP', None, IS2)

TABAN = 't252-d4b1-taban'
D4B1 = f"""Sen DestekOfis projesinde 2.5.2'nin D4b TUR 1 kod ajanısın (DEVİR YERİ — kullanıcı 02.12.2026: "devir işine hep bir ajan çalışacak şekilde yapalım"; devir: devri UYGULAYAN kodun birinci yarısı — KOPYADA ÜRET → DOĞRULA; TAKAS YOK; PARA / DEFTER ÇEKİRDEĞİNE YAKIN; eforun high). Durum: devir saf hesabı (D3 tur 1–6: plan, ön izleme, Devir Raporu, ön denetim, DEVİR NEDEN DURDU iletileri — yalnız sunucu / yönetici API'si) ve D4 ön koşulları (devir yedeğinin Windows'ta yeniden denemeli taşınması, belge temizliğinin arşiv başvurularını görmesi) çalışma dalında; D4a TUR 1 (devirli dosyanın kuralları — tek borç sırası / defter rotası / şüpheli defter türetmesi DIŞI; göçler 55–59) senin TABANINDA ama henüz ana oturumca birleştirilmedi (tasarımı `docs/devir/2.5.2-DEVAM/d4a1-tasarim.md`, raporu `d4a1-rapor.md`). Devri UYGULAYAN kod YOK. Senin işin: tasarım §4.1'in 0–7. adımları — bakım kipi altında kalıcı devir yedeği, boş alan denetimi, TEK tutarlı kopyadan iki çalışma dosyası, kopyada planın yeniden hesabı, ARŞİV kopyasının (≤K) ve YENİ YIL kopyasının (>K + açılışlar) hazırlanması, iki kopyada DEĞİŞMEZLER; biri tutmazsa kopyalar silinir, CANLI DOSYA AYNEN kalır. 8. adım (TAKAS: arşivin yerleşmesi, yeni yıl dosyasının canlının yerine geçmesi, 001 hazırlığı, yeniden başlatma) ve 9. adım D4b TUR 2'de — bu turda canlı şirket dosyası HİÇBİR koşulda değişmez (her testte sha256 ile okunur). Temiz bağlamla yalnız aşağıdaki işler (ders 46).

{hazirlik(taban=TABAN, taban_ne="D4a TUR 1'in yedek dalı ucu (claude/ajan-252-d4a1) — DEVİR YERİ kuralı: sıradaki devir adımı öncekinin dal ucundan başlar; ana oturumun D4a tur 1 yeniden koşusu ve dar kontrolü sürer, bulgusu sonraki tura girer; ana oturum ajanı başlatırken koyar")}
3. Sonra oku: `docs/devir/D3-D4-TASARIM.md` (§1.2, §1.3, §2 tablo sınıflaması, §3.1, §3.5, §3.6 kapanış fişi, §3.7 açılış, §3.9, §3.10 hacim bütçesi, §4.1–§4.2, §4.5, §4.8–§4.13, §6.1 D4b satırı, §6.2), `docs/devir/D2-ALTYAPI-TASARIM.md` (§2 sıra şartı, §12 sözleşmesi), `docs/devir/DEVIR-PLANI.md` (başındaki 2.5.1 OKUMA NOTU + G bölümü), D4 ön koşulları raporları (`docs/devir/2.5.1-DEVAM/d4on-rapor.md`, `d4ont2-rapor.md`), D3 ileti kataloğu (`docs/devir/2.5.1-DEVAM/d3t5-iletiler.md`, `d3t6-iletiler.md`), D4a tur 1'in tasarımı ve raporu (yukarıda). Kod: `server/lib/devir/*.mjs` (bakım kipi, devir yedekleri, arşivler, plan, ön denetim, rapor, iletiler), `server/lib/company-backups.mjs` (devir yedeği; `swapInRestoredFile` bu turda yalnız OKU), `server/lib/ledger-vouchers.mjs`, `server/lib/ledger-snapshots.mjs`, `server/lib/integrity.mjs` (Mutabakat).

## DOSYA SINIRI
YAZAR (yalnız İLK İŞ — aşağıda): D4a tur 1'in değişikliğinin kırdığı komşu TEST dosyalarında fikstür / bilerek değişen beklenti satırları (ürün kodu DEĞİL). YAZAR: YENİ `server/lib/devir/apply.mjs` (kopya, budama, açılış yazımı, değişmezler), YENİ `server/lib/devir/devir-worker.mjs` (iş parçacığı — §4.11: ana iş parçacığı tek büyük işlem açmaz), `server/lib/ledger-vouchers.mjs` (yalnız yeni dar işlev `pruneVouchersThrough` — C2 §11 kısıtları), `server/lib/ledger-snapshots.mjs` (yalnız `pruneThrough` — C3 §11 kısıt (2), arşiv kuralı), `server/routes/devir.mjs` (yalnız YÖNETİCİ API'si: 'kopyada üret + doğrula' (kuru koşu — takassız) başlat / durum; takas ucu YOK), `server/lib/devir/iletiler.mjs` (yalnız bu turun yeni durma nedenlerinin cümleleri), YENİ testler `test/devir-d4b1-*`.
BU TURDA DEĞİŞTİRİLMEZ (yalnız OKU): TEK BORÇ SIRASI ZİNCİRİ'nin dosyaları — `server/lib/obligation-queue.mjs`, `server/lib/obligation-input.mjs`, `server/routes/ledger.mjs`, `server/lib/doubtful-gl.mjs`; devir saf hesabı (`server/lib/devir/plan*.mjs`, `preflight.mjs`, `report.mjs`); D4a tur 1'in dosyaları (`server/lib/migrations.mjs`, `server/lib/period.mjs`, `server/routes/tax.mjs`, çek modülü, `server/lib/bank/accounts.mjs`, devir satırı koruması); takas yolları (`server/app.mjs`, `server/lib/company-backups.mjs`, `server/lib/companies.mjs` — D4b TUR 2). Bir kural bu dosyalarda değişiklik gerektiriyorsa KODLAMA — raporun 'D4a TUR 2'YE', 'D4b TUR 2'YE' ya da 'D4a DÜZELTMESİNE' başlığına (kural + gerekçe + önerilen yer + sınayan test). GÖÇ YOK (gerekiyorsa DUR → 'BAŞ MİMAR KARARI GEREKİYOR'; numarayı ana oturum verir).
TEK BORÇ SIRASI ZİNCİRİ (KULLANICI KARARIYLA KURULDU, AYNEN): {ZINCIR}
DEVİR YERİ — bu turun neden şimdi ve bu sınırla açıldığı (2.5.2 iş listesi A, BAŞ MİMAR KARARI, AYNEN): {BM_D4B}

## Kararlar (AYNEN)
{YER_252}
WHATSAPP DEVİRDE (2.5.2, AYNEN): {WA_252}
{K_0707}
{K_KD}
P-D BAŞ MİMAR KARARLARI (AYNEN; kullanıcıya gösterildi): {PD}
D4 ÖN KOŞULLARINDAN D4b'YE KALAN (AYNEN): {P15}
{K_UZ1}
UYGULAMASI (AYNEN): {UZ_UYG}
UZMAN GÖRÜŞÜ (kullanıcının sorusu, AYNEN): {UZMAN}
ONDAN ÇIKAN BAŞ MİMAR KARARLARI (AYNEN): {UZ_EKSIK}
MUHASEBE KÂHİNİNİN OKUMALARI (AYNEN; kâhinle program karşılaştırılacak): {KD_OKUMA} {KD28}
KARŞILAŞTIRMA AJANININ BOŞLUKLARI (AYNEN): {SUR5}
D3 TUR 1 (AYNEN): {BM_10}
D3 TUR 5 (AYNEN): {T5_DOG}
{K_T51}

## İLK İŞ — D4a TUR 1'DEN KALAN KOMŞU KIRMIZILARI (ana oturumun okuması; kendi koduna başlamadan, ayrı commit)
D4a tur 1 ajanı komşu koşusunu bitirmeden durdu; parçaların kanıtı ana oturumun not defterinde (`{SP}/d4a1/kanit/2026-12-02/d4a1-komsu-*.log` / `.json`; dosya listesi tabanındaki `docs/kanit/2026-12-02/d4a1-komsu-liste.txt`). Şimdiye kadar okunan kırmızı: `test/mi2-grup-ozeti-251.test.mjs` '(d) dönem sınırı …' testi — testin bellek içi küçük veri tabanındaki `fin_events` tablosunda D4a tur 1'in eklediği `devir_run` kolonu yok ('no such column: e.devir_run'; `server/lib/account-collections.mjs` içindeki tahsilat toplayıcısı artık devir satırlarını süzüyor). Bu ürün hatası DEĞİL, TEST FİKSTÜRÜ: fikstüre kolonu göçteki tanımla aynı ekle, testin amacına ve beklenen sayılarına dokunma; eski hâlinde kırmızı (aynı ileti), düzeltilmiş hâlinde yeşil, iki TZ. Ana oturum kalan parçaları da okuyor; yeni kırmızı çıkarsa bu metne EKLENMEZ — senin kendi komşu koşun (Kabul) aynı dosyaları kapsar: D4a tur 1'in değişikliğinin kırdığı her komşu testi AYNI ilkeyle (yalnız fikstür / bilerek değişen beklenti; nedeni commit iletisinde ve raporda) düzelt; ürün davranışı değişikliği gerektiren kırmızıyı KODLAMA — raporun 'D4a DÜZELTMESİNE' başlığına yaz (dosya:satır, ileti, neden).

## İşler
0. NASIL BOZULUR listesi + kısa tasarım notu (koddan ÖNCE, commit; `{DEVAM}/d4b1-tasarim.md`): §4.1 0–7 adımlarının modül / işlev sınırı; her adımın kesme noktası (§4.2 — D2'nin `step` (YALNIZ TEST) deseniyle zorla, ders 20); disk dolu (boş alan denetimi, VACUUM INTO, kopya, budama); kilitli / açık dosya (Windows — ders 48); ön izlemeden sonra kayıt girilmesi (`dataVersion`); 001 ile 002+ farkı (§4.10; bu turda yalnız kopya tarafı); bakımdayken gelen istek; aynı anda ikinci devir isteği; önceki kesintiden kalan çalışma klasörü (`lastAborted`); ≤K / K / K+1 sınırındaki satır ve aynı gün birden çok satır (ders 31); her tablonun §2 sınıfı (budanır / kalır / açılışla yazılır / dokunulmaz); D3 planının yazım kümesindeki her tür (modül açılışları, açık kalemler, çek 'devir' olayları, N-13, bağ yönlendirmeleri, şablon taslakları, ayarlar); değişmezlerin hangilerinin TEK BORÇ SIRASININ devirli dosyadaki okumasına bağlı olduğu (4. madde).
1. KOPYA (§4.1 0–4): şirket önce açılır (bekleyen göç), sonra bakım kipine alınır; ön denetimin DURDURUR maddesi varsa uygulayıcı BAŞLAMAZ (neden cümlesiyle); kalıcı devir yedeği; boş alan denetimi; `VACUUM INTO` ile TEK tutarlı kopya, ondan iki çalışma dosyası (`<şirket klasörü>/devir-calisma/<runId>/arsiv.sqlite` ve `yeni-yil.sqlite`); iş parçacığında kopyada D3 planı yeniden hesaplanır, ön izlemeyle fark varsa rapor bunu söyler.
2. ARŞİV KOPYASI (§4.1 5): >K satırlar §2 sınıf tablosuna göre budanır (dokunulmaz tablolara dokunulmaz); kapanış fişleri; arşiv işareti; oturum / mobil tabloları boşaltılır; örnek kimliği yenilenir (G8); WhatsApp içerik kararı (rapor B-1) ve yukarıdaki 2.5.2 WhatsApp kararı; günlük kipi; son şema.
3. YENİ YIL KOPYASI (§4.1 6): ≤K budama (dar işlevler `pruneVouchersThrough`, `pruneThrough`); açılış yazımı D3 planının yazım kümesinden TEK işlemle — D4a tur 1'in devir satırı tanıma alanı ve göçleri kullanılır; ayarlar (`ledger.lockedUntil` = K, `devir.years`, fatura numarası tabanı).
4. DEĞİŞMEZLER (§4.1 7; iki kopyada, iş parçacığında): kitap §6 (1–6); EK-1 §4 devir maddeleri; plan ↔ ölçüm farkı 0 (Devir Raporu); yeni yılda ≤K tarihli madde yok; tablo sayıları (sınıf tablosuna göre); iki dosyada tam Mutabakat. TEK BORÇ SIRASININ devirli dosyadaki okumasına bağlı olanlar (cari bakiye / açık kalem / gecikmiş / Mutabakat'ın tek borç sırası bölümü — D4a TUR 2 bekleniyor) bu turda ÖLÇÜLÜR ve sonucu raporlanır ama kabul koşulu DEĞİLDİR; kırmızıysa NEDENİ okunup 'D4a TUR 2'YE' yazılır — kodla (bayrak, istisna, atlama) GEÇİŞTİRİLMEZ. Biri tutmazsa: kopyalar silinir (yalnız kendi tam yolu), canlı dosya aynen, Devir Raporu nedeni DEVİR NEDEN DURDU cümlesiyle gösterir, kip kapanır.
5. YARIDA KESİLME (§4.2, 1–7. adımlar): her kesme noktası zorla üretilir; canlı dosya bayt bayt aynı (sha256); çalışma klasörü bir sonraki açılışta silinir; disk dolu zorla üretilir (yeniden deneme ya da süre uzatmayla geçiştirilmez — ders 20).
6. TABLO SINIFLAMASI TESTİ: şemadaki her tablo §2 sınıfında; sınıfsız yeni tablo eklenince test KIRMIZI (kırmızı kanıtı 'sınıfsız tablo eklenmiş şema' zorlamasıyla; ders 38 — nedeni okunur).
7. HIZ (ders 47, 52, 53): 100 bin satırlık temiz veride (ana oturumun düzeneği `{SP}/ana-kabul/temiz-100k` — OKUNUR, YAZILMAZ; kopyası kendi benzersiz klasöründe, ölçüm `flock -x {SP}/olcum.lock`) kopya + budama + açılış + değişmezler süresi ve 'olay döngüsü en çok'; yük ortalaması rapora. 1 M tam devir ≤ 5 dk bütçesinin ölçümü D4b TUR 2'de (tam akışla).

## Kabul
Her iş: eski kodda (taban — D4a tur 1 ucu; ayrı kopya) BEKLENEN NEDENLE kırmızı (uygulayıcı yok → uç / işlev yok; ileti okunur — ders 7, 38), yenide yeşil, iki TZ; sayılar veri tabanından (iki çalışma dosyası + canlı dosyanın sha256'sı); değişmezler iki kopyada yeşil (tek borç sırasına bağlılar ayrı tabloda, sonucuyla); her kesme noktasında canlı dosya aynen; mutasyon (budama sınırı K ↔ K+1, açılış tutarı, kopyanın silinmemesi, değişmez denetiminin atlanması, kesintide canlıya yazım — en az 8 mutant; yaşayan mutant = eksik test); dosyaya dokunan testler Windows'ta da geçecek biçimde (ders 48 — Windows koşusu ana oturumda CI ile). DEVİR NEDEN DURDU: bu turda eklenen her durma nedeni (ön denetim durdurdu, disk dolu, değişmez tutmadı, kesinti, ikinci devir isteği, bakımdaki şirket) iletiler kataloğunda açık Türkçe cümleyle (ne oldu — kayıt / cari / tutar / tarih; devir neden duruyor; ne yapmalı; nereye gidilecek) — iç kod / İngilizce ileti yok; raporda cümlelerin listesi. İş bitince /dev/shm ya da not defterindeki KENDİ kopyaların (eski kod ağacı `git worktree remove` ile, zorlamasız; veri kopyaları tam yolla) kaldırılır.
{KURALLAR_KULLANICI}
{kurallar('d4b1', taban=TABAN)}
{rapor()}
Rapora AYRICA: 'D4a TUR 2'YE', 'D4b TUR 2'YE', 'D4a DÜZELTMESİNE' başlıkları; değişmez tablosu (değişmez, arşiv kopyasında sonuç, yeni yıl kopyasında sonuç, tek borç sırasına bağlı mı); tablo sınıflaması tablosu (tablo, sınıf, arşiv kopyasında satır, yeni yıl kopyasında satır); kesme noktası tablosu (nokta, canlı sha256 aynı mı, çalışma klasörü temizlendi mi); hız tablosu; DEVİR NEDEN DURDU cümleleri.
"""
open(ANA + '/docs/devir/2.5.2-DEVAM/d4b1-istem.txt', 'w', encoding='utf-8').write(D4B1)
print(len(D4B1), 'WA_252 sonu:', WA_252[-160:])
