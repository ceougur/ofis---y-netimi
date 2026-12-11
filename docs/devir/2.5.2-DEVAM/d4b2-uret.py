#!/usr/bin/env python3
# 2.5.2 D4b TUR 2 görev metni — DEVİR YERİ'nin üçüncü işi: D4b tur 1 bitti, kilit paketi çalışma dalında DEĞİL (kilit tur 3 sürüyor) → D4a tur 2 başlayamaz →
# iş listesi A 'Sıradakiler' DEVİR YERİ SIRASI satırındaki BAŞ MİMAR KARARI gereği D4b'nin tek borç sırasına DOKUNMAYAN ikinci turu: TAKAS (tasarım §4.1 8–9) + 001 hazırlığı +
# Windows'ta yeniden denemeli dosya işlemleri + tur 1 raporunun 'D4b TUR 2'YE' maddeleri. Kararlar iş listelerinden AYNEN (d4b1-uret.py'nin çekim bölümü AYNEN kullanılır). Ana oturum, 02.12.2026.
# Çalıştır: python3 -I docs/devir/2.5.2-DEVAM/d4b2-uret.py   (TABAN etiketi: t252-d4b2-taban = D4b tur 1'in yedek dalı ucu 0dbe74ab)
ANA = '/home/user/ofis---y-netimi'
_d4b1 = open(ANA + '/docs/devir/2.5.2-DEVAM/d4b1-uret.py', encoding='utf-8').read()
_son = "TABAN = 't252-d4b1-taban'"
assert _d4b1.count(_son) == 1, 'd4b1 çekim bölümü bulunamadı'
exec(_d4b1[:_d4b1.index(_son)])  # ortak.py + 2.5.1 çekimleri (ZINCIR, K_0707, K_KD, PD, K_UZ1, UZ_UYG, UZMAN, UZ_EKSIK, KD_OKUMA, KD28, SUR5, BM_10, T5_DOG, K_T51) + P15, BM_D4B, YER_252, WA_252
BM_D4B1 = satir('BM-D4B1 (D4b TUR 1 raporu', IS2)
Q_D4B1 = satir('S-D4B1-1 (SORULACAK', IS2)

TABAN = 't252-d4b2-taban'
D4B2 = f"""Sen DestekOfis projesinde 2.5.2'nin D4b TUR 2 kod ajanısın (DEVİR YERİ — kullanıcı 02.12.2026: "devir işine hep bir ajan çalışacak şekilde yapalım"; devir: devri UYGULAYAN kodun ikinci yarısı — TAKAS; canlı şirket dosyasını DEĞİŞTİREN ilk tur; eforun high). Durum: devir saf hesabı (D3), D4 ön koşulları ve D2 altyapısı çalışma dalında; D4a TUR 1 (devirli dosyanın kuralları; göçler 55–59) ve D4b TUR 1 (kopyada üret → doğrula — `server/lib/devir/apply.mjs`, `devir-worker.mjs`, yönetici ucu `POST /api/admin/devir/uygula-dene`; canlı dosya hiçbir yolda değişmiyor) senin TABANINDA ama henüz ana oturumca birleştirilmedi (raporları `docs/devir/2.5.2-DEVAM/d4a1-rapor.md`, `d4b1-rapor.md`; tasarımları `d4a1-tasarim.md`, `d4b1-tasarim.md`). Senin işin: tasarım §4.1'in 8–9. adımları (TAKAS: arşiv dosyasının yerleşmesi, yeni yıl dosyasının canlının yerine geçmesi, arşiv kaydı, 001'de hazırlık + yeniden başlatma, kipin kapanması, Devir Raporu'nun kalıcı olması), §4.2'nin takas kesme noktaları, §4.9 Windows dosya işlemleri, §4.10 001 / 002 farkı ve tur 1 raporunun 'D4b TUR 2'YE' maddeleri. Devri Geri Al ve Devri Yenile D4c'de (bu turda YOK). Temiz bağlamla yalnız aşağıdaki işler (ders 46).

{hazirlik(taban=TABAN, taban_ne="D4b TUR 1'in yedek dalı ucu 0dbe74ab (claude/ajan-252-d4b1) — DEVİR YERİ kuralı: sıradaki devir adımı öncekinin dal ucundan başlar; ana oturumun D4a tur 1 + D4b tur 1 yeniden koşusu ve dar kontrolü sürer, bulgusu sonraki tura girer")}
3. Sonra oku: `docs/devir/2.5.2-DEVAM/d4b1-rapor.md` (TAMAMI — özellikle değişmez tablosu, kesme noktası tablosu, 'D4b TUR 2'YE', 'D4a TUR 2'YE', §20 komutlar) ve `d4b1-tasarim.md`; `docs/devir/D3-D4-TASARIM.md` (§2 tablo sınıflaması, §3.7 açılış, §3.10 hacim bütçesi, §4.1–§4.2, §4.5, §4.8–§4.13, §6.1 D4b satırı, §6.2), `docs/devir/D2-ALTYAPI-TASARIM.md` (§2 sıra şartı, §5.3 servis yöneticisi, §7 hazırlık denetimi, §12 sözleşmesi), `docs/devir/DEVIR-PLANI.md` (başındaki 2.5.1 OKUMA NOTU + G bölümü), D4 ön koşulları raporları (`docs/devir/2.5.1-DEVAM/d4on-rapor.md`, `d4ont2-rapor.md`), D3 ileti kataloğu (`docs/devir/2.5.1-DEVAM/d3t5-iletiler.md`, `d3t6-iletiler.md`). Kod: `server/lib/devir/*.mjs`, `server/lib/company-backups.mjs` (`swapInRestoredFile`, `stageRootRestore`, `transplantCommon`, `applyStagedRestore`), `server/lib/devir/archive-open.mjs` (moveIntoPlace deseni), `server/lib/companies.mjs`, `server/app.mjs` (açılış, bakım kapısı).

## DOSYA SINIRI
YAZAR: `server/lib/devir/apply.mjs`, YENİ `server/lib/devir/swap.mjs` (takas, 001 hazırlığı), `server/lib/devir/devir-worker.mjs`, `server/lib/devir/iletiler.mjs` (bu turun durma nedenlerinin cümleleri), `server/lib/devir/report.mjs` (yalnız Devir Raporu'nun 'plan ↔ ölçüm' sütunu), `server/lib/devir/preflight.mjs` (yalnız BM-D4B1 (1)'in YENİ durdurma maddesi — kilit paketi tur 3 aynı dosyada yalnız ileti ADIM METİNLERİNE dokunabilir; mevcut maddelerin metnine DOKUNMA), `server/routes/devir.mjs` (yalnız YÖNETİCİ API'si: takaslı devir başlat / durum; ekran YOK — D5), `server/lib/company-backups.mjs` (yalnız `swapInRestoredFile`'ın yeniden denemeli taşıması ve devir takasının 001 hazırlık çağrısı), `server/lib/devir/devir-backups.mjs` (yalnız yeniden denemeli taşımanın kalanı), `server/lib/companies.mjs` (yalnız takas sonrası yeniden açılış gerekiyorsa), `server/app.mjs` (yalnız takas sonrası açılış + bakım kapısının (D2'nin 503'ü) iletisinin DEVİR NEDEN DURDU'nun dört alanına çevrilmesi), `server/lib/ledger-vouchers.mjs` / `server/lib/ledger-snapshots.mjs` (yalnız tur 1'in dar işlevleri), D3'ün ileti tarama testi (yalnız BM-D4B1 (5)), YENİ testler `test/devir-d4b2-*`.
BU TURDA DEĞİŞTİRİLMEZ (yalnız OKU): TEK BORÇ SIRASI ZİNCİRİ'nin dosyaları — `server/lib/obligation-queue.mjs`, `server/lib/obligation-input.mjs`, `server/routes/ledger.mjs`, `server/lib/doubtful-gl.mjs` (kilit paketi tur 3 şu an bu dosyalarda çalışıyor); devir saf hesabı `server/lib/devir/plan*.mjs` (plan okuyucu D4a TUR 2'nin şartı — BM-K2-1); D4a tur 1'in dosyaları (`server/lib/migrations.mjs`, `server/lib/period.mjs`, `server/routes/tax.mjs`, çek modülü, `server/lib/bank/accounts.mjs`, devir satırı koruması). Bir kural bu dosyalarda değişiklik gerektiriyorsa KODLAMA — raporun 'D4a TUR 2'YE' ya da 'D4c'YE' başlığına (kural + gerekçe + önerilen yer + sınayan test). GÖÇ YOK (gerekiyorsa DUR → 'BAŞ MİMAR KARARI GEREKİYOR'; numarayı ana oturum verir).
TEK BORÇ SIRASI ZİNCİRİ (KULLANICI KARARIYLA KURULDU, AYNEN): {ZINCIR}
DEVİR YERİ — bu turun neden şimdi ve bu sınırla açıldığı (2.5.2 iş listesi A, BAŞ MİMAR KARARI, AYNEN): {BM_D4B}
ÇALIŞAN ÖBÜR AJAN: kilit paketi tur 3 (tek borç sırası + Dönem Kilidi'nin kilit okuması + ön denetimin yalnız adım metinleri) — dosyaları ayrık; preflight.mjs'de ÇAKIŞMA olursa DUR, raporda yaz.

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
D4b TUR 1 RAPORUNUN BAŞ MİMAR KARARLARI (2.5.2, AYNEN): {BM_D4B1}
AÇIK SORU (2.5.2, AYNEN — KODLAMA; yanıt sana GÖNDERİLMEZ, kodu sonraki devir turunda): {Q_D4B1}

## İşler
0. NASIL BOZULUR listesi + kısa tasarım notu (koddan ÖNCE, commit; `{DEVAM}/d4b2-tasarim.md`): takasın adım sırası (002+: closeCompany → arşiv `arsiv/<yıl>/`'a → `swapInRestoredFile` → `addArchive` + yan dosya; 001: hazırlık + arşiv yerleştirme + `addArchive` yeniden başlatmadan ÖNCE); her adım arası kesme noktası ve yeniden denemedeki sonucu; tutamaklar (şirket örneği, arşiv örnekleri, iş parçacığı bağlantıları, -wal / -shm); Windows kilitli dosya; güncelleme tutması; iki şirket (yalnız seçilen devredilir; arşiv şirket sınırına sayılmaz); ikinci devir isteği; bakımda başka istek.
1. TAKAS (§4.1 8–9; D2 §2 sıra şartı + §12): onaylı ön izleme + başarılı kopya (tur 1'in akışı) → takas; 002+ canlı (yeniden başlatma yok; şirket ve arşiv örnekleri kapanır, takastan sonra yeniden açılır); 001 hazırlık (`stageRootRestore` deseni, `devirCheck: false`; ortak katman canlıdan `transplantCommon`) + arşiv yerleştirme + `addArchive` yeniden başlatmadan ÖNCE, kullanıcıya 'program yeniden başlatılacak' (DEVİR NEDEN DURDU düzeninde açık cümle); Devir Raporu kalıcı (`arsiv/<yıl>/devir-raporu.json` + denetim izi `devir.completed`); kip kapanır. Yönetici ucu: takaslı devir başlat / durum (ekran YOK).
2. KESİNTİ (§4.2 — takas adımları): 8(a)–8(b) arası → sahipsiz arşiv; yeniden denemede aynı yılın SAHİPSİZ arşivi (başka runId) `arsiv/silinen/<zaman>/`'a TAŞINIR (silinmez), sonra baştan; 8(b)–8(c) arası → `reconcileArchives` tanır (işaret + `devir.years` aynı runId); 001'de hazırlık yazıldı, yeniden başlatma olmadı → sonraki açılışta `applyStagedRestore` uygular; hazırlık yazılamadıysa kayıt eklenmez. Her nokta D2'nin `step` (YALNIZ TEST) deseniyle ZORLA üretilir (ders 20); her birinde 'canlı ya eski hâlinde ya yeni yılda — ara durum yok' sha256 + `devir.years` + arşiv kaydıyla okunur.
3. WINDOWS DOSYA İŞLEMLERİ (§4.9; ders 18, 48): arşivin taşınması, `swapInRestoredFile`, `arsiv/silinen/`'e taşıma, çalışma klasörünün silinmesi, -wal / -shm — hepsi `archive-open.mjs` moveIntoPlace deseniyle (EPERM / EBUSY / EACCES, 6 deneme, artan bekleme, olay döngüsü tutulmaz, her denemeden önce bakım denetimi); tutamaklar kapalı doğrulanarak; 'açmayı denedi → sonra dosya değişti' sırası ayrı test. Windows koşusu ana oturumda CI ile (sen yalnız yedek dalına gönderirsin; testler Windows'ta da geçecek biçimde yazılır).
4. TUR 1'İN 'D4b TUR 2'YE' MADDELERİ (BM-D4B1, yukarıda): (a) hesabı atanmamış 102.00 / 108.00 ve bekleyen POS açılışları — kararlar açık okuma veriyorsa yazılır, vermiyorsa ön denetim DEVİR NEDEN DURDU cümlesiyle durdurur ('KULLANICIYA SORULMALI' gerekiyorsa KODLAMA); (b) KDV açılışı (göç 58'in alanıyla); (c) öbür alt defter; (d) şablon taslakları; (e) mahsup ayırımları; (f) G-4 arşiv başvurusu; (g) bakım kapısı iletisinin dört alana çevrilmesi; (h) Devir Raporu'na 'plan ↔ ölçüm' sütunu. BM-D4B1 (1): ÖNCE ÖLÇ (K'den sonra ters kaydedilmiş ≤K fiş yeni yılda 'ters kaydın asıl fişi yok' veriyor mu), veriyorsa ön denetime DURDURUR maddesi; (5): D3'ün ileti taraması bu turun ve tur 1'in kataloğunu da okur.
5. OLAY DÖNGÜSÜ (ders 47): tur 1'de devirde 'olay döngüsü en çok' 108–159 ms (bütçe 50 ms) — hangi adımın ana iş parçacığında tuttuğu ÖLÇÜLÜR (adım adım), düzeltilir; 100 bin veride önce / sonra (aynı veri kopyası — ders 15).
6. HIZ (ders 47, 52, 53): 100 bin satırlık temiz veride (ana oturumun düzeneği `{SP}/ana-kabul/temiz-100k` — OKUNUR, YAZILMAZ; kopyası kendi benzersiz klasöründe, ölçüm `flock -x {SP}/olcum.lock`, yük ≤ 2) TAM AKIŞ (kopya → değişmezler → takas → yeniden açılış) süresi ve 'olay döngüsü en çok'; 100 bin veride değişmezler D4a TUR 2'ye bağlı nedenle tutmuyorsa takas ölçümü değişmezleri tutan bir veriyle yapılır ve raporda hangisi olduğu yazılır; 1 M tam devir ≤ 5 dk bütçesi (§6.1) ölçülemiyorsa 'ÖLÇÜLMEDİ' + nedeni.

## Kabul
Her iş: eski kodda (taban — D4b tur 1 ucu; ayrı SEYREK kopya — /dev/shm bellektir: `git worktree add --detach --no-checkout <yer> {TABAN}` → `git -C <yer> sparse-checkout set server client test tools package.json package-lock.json` → `git -C <yer> checkout`) BEKLENEN NEDENLE kırmızı (takas yok → uç / işlev yok; ileti okunur — ders 7, 38), yenide yeşil, iki TZ; sayılar veri tabanından (canlı dosya + arşiv dosyası + arşiv kaydı + `devir.years`); DEĞİŞMEZLER takastan SONRA canlı dosyada (yeni yıl) ve arşivde yeşil (tek borç sırasına bağlı olanlar ayrı tabloda, sonucuyla); her kesme noktasında 'eski hâl ya da yeni yıl'; disk dolu; 001 (yeniden başlatmalı) ve 002 (canlı) ikisi de; iki şirkette yalnız seçilen; tablo sınıflaması testi; mutasyon (takas sırası, `addArchive` atlanması, sahipsiz arşivin silinmesi (taşınmaması), yeniden deneme kaldırılması, 001 hazırlığının atlanması, kipin kapanmaması, tutamağın kapanmaması, Devir Raporu'nun yazılmaması — en az 8 mutant; yaşayan mutant = eksik test; mutasyon iki TZ); dosyaya dokunan testler Windows'ta da geçecek biçimde (ders 48). DEVİR NEDEN DURDU: bu turda eklenen her durma nedeni (takas sırasında kesinti, kilitli dosya, yer yok, yeniden başlatma gerekiyor, sahipsiz arşiv bulundu, ikinci devir isteği, bakımdaki şirket) iletiler kataloğunda açık Türkçe cümleyle (ne oldu — kayıt / cari / tutar / tarih; devir neden duruyor; ne yapmalı; nereye gidilecek) — iç kod / İngilizce ileti yok; raporda cümlelerin listesi. İş bitince KENDİ kopyaların (eski kod ağacı `git worktree remove` ile, zorlamasız; veri kopyaları tam yolla) kaldırılır.
{KURALLAR_KULLANICI}
{kurallar('d4b2', taban=TABAN)}
{rapor()}
Rapora AYRICA: 'D4a TUR 2'YE', 'D4c'YE', 'D4b DÜZELTMESİNE' başlıkları; değişmez tablosu (değişmez, arşivde, yeni yılda — takastan sonra, tek borç sırasına bağlı mı); kesme noktası tablosu (nokta, 001 / 002, sonuç — eski hâl / yeni yıl, yeniden denemede ne oldu); Windows dosya işlemleri tablosu (işlem, yeniden denemeli mi, test adı); hız tablosu; DEVİR NEDEN DURDU cümleleri.
"""

if __name__ == '__main__':
    yol = ANA + '/' + DEVAM + '/d4b2-istem.txt'
    open(yol, 'w', encoding='utf-8').write(D4B2)
    print('yazıldı', yol, len(D4B2))
