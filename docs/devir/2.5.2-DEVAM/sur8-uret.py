#!/usr/bin/env python3
# 2.5.2 MUHASEBE SÜRÜCÜ BAKIMI 8 görev metni: sur8-istem.txt — muhasebe kâhininin bakımları 15–18 (KC-35 … KC-38) sürücüde EŞLENMEDİ; 7. adım ağacında (t252-s7-d)
# ana oturumun TAM koşusu (s7-c, aynı sürücü ve aynı kâhin; 10.12 15:22–15:45 UTC): 226 senaryo, SINIFLANMADI 496 — ders 6 gereği her fark sınıflanır.
# BM-KTA2-PAKET (7): 7. adımın birleşik ağacında, TEK dar kontrolle AYNI ANDA. Girdiler: BM-KC36-1 (6), BM-KC37-R 'SÜRÜCÜ BAKIMI 8 GİRDİSİ', BM-KTB-R (6), BM-KC38-R (5),
# BM-KTAPOS2-R (kayıt / stok POS 404), BM-G1-R (s181a / s181b). Kararlar 2.5.1 sürücü görev metninden (Kararlar bölümü) ve 2.5.2 iş listesinden AYNEN.
# Kâhin ajanı DEĞİL (programı görür); kâhin MODEL dosyaları okunmaz. Ana oturum, 10.12.2026.
# Çalıştır: python3 -I docs/devir/2.5.2-DEVAM/sur8-uret.py   (etiket t252-s7-d; iş listesi D'de BM-S7D yazılmış olmalı)
import subprocess
ANA = '/home/user/ofis---y-netimi'
exec(open(ANA + '/docs/devir/2.5.2-DEVAM/ortak.py', encoding='utf-8').read())
IS2 = open(ANA + '/docs/2.5.2-IS-LISTESI.md', encoding='utf-8').read()


def satir(anahtar, metin=IS2):
    i = metin.find(anahtar); assert i >= 0, anahtar
    assert metin.find(anahtar, i + 1) < 0, 'tekil değil: ' + anahtar
    b = metin.rfind('\n', 0, i) + 1; e = metin.find('\n', i)
    return metin[b:e].strip()


_eski = open(ANA + '/docs/devir/2.5.1-DEVAM/sur-istem.txt', encoding='utf-8').read()
_a = _eski.index('## Kararlar\n') + len('## Kararlar\n'); _b = _eski.index('\n## İş')
KARAR_251 = _eski[_a:_b].strip()
# 2.5.2'nin sürücüyü ilgilendiren kullanıcı kararları (C — AYNEN)
KARAR_252 = '\n'.join(satir(k) for k in (
    '- S-SUR7-1 (', '- S-SUR7-2 (', '- KS36-1 (', '- KS36-2 (', '- S-DKD1-1 (', '- S-K4B3-2 (', '- S-D4A11-1 (', '- S-D4A11-2 (', '- S-D4A11-3 (',
    '- S-DKA611-1 (', '- S-DKD2-1 (', '- S-DKD2-2 (', '- S-DKD2-3 (', '- S-KTAH-1 (', '- S-KTAH-2 (', '- S-KTAX-1 (', '- S-KC37-1 (', '- S-KTB-1 (',
    '- S-KTA2-1 (', '- S-KTAPOS-1 (', '- S-KTAPOS-2 (', '- KS38-1 (', '- KS38-2 (', '- KS38-3 (', '— BM-SORU-25 (kullanıcı AYNEN', '- S7B1-B (', '— BM-SORU-26 (kullanıcı AYNEN'))
# Sürücü bakımı 7'nin sonucu ve 8'in girdileri (D — AYNEN)
BM_SUR7_2 = satir('— BM-SUR7-2 (')
GIRDI = '\n'.join(satir(k) for k in (
    '— BM-KC36-1 (', 'UTC — BM-KC37-R (KC-37 RAPORU', 'UTC — BM-KTB-R (KTB RAPORU', 'UTC — BM-KC38-R (KC-38 RAPORU', '— BM-KTAPOS2-R (', '— BM-G1-R (',
    'UTC — BM-S7B1-R (', 'UTC — BM-S7C-KAHIN (', 'UTC — BM-D82 (', 'UTC — BM-KALEM-KALAN (', 'UTC — BM-S7D ('))

TABAN = 't252-s7-d'
_uc = subprocess.run(['git', '-C', ANA, 'rev-parse', '--short=9', TABAN + '^{commit}'], capture_output=True, text=True)
assert _uc.returncode == 0 and _uc.stdout.strip() == 'c319431b4', 'etiket yok ya da beklenen commit değil: ' + TABAN
UC = _uc.stdout.strip()
_oncesi = subprocess.run(['git', '-C', ANA, 'rev-parse', '--short=9', 't252-s7-oncesi^{commit}'], capture_output=True, text=True).stdout.strip()
assert _oncesi == '476cae1d2', 't252-s7-oncesi beklenen commit değil'
SURUCU_CIKTI = '/root/destek-ortam/ana-yedek/yedek-ana/d2/s7c/s7c-surucu-UTC.out'
import os
assert os.path.isfile(SURUCU_CIKTI), SURUCU_CIKTI

SUR8 = f"""Sen DestekOfis projesinde 2.5.2'nin MUHASEBE SÜRÜCÜ BAKIMI 8 ajanısın (muhasebe sürücüsü: kodu görmeyen muhasebe kâhininin senaryolarını programın dışa açık uçlarıyla koşup karşılaştıran köprü; eforun high). Sen KÖPRÜSÜN: ne kâhini ne programı DEĞİŞTİRİRSİN — yalnız sürücüyü (`test/bagimsiz/muhasebe-surucu/**`) yazar, farkı SINIFLAR ve raporlarsın. Program hatası bulursan DÜZELTMEZSİN (birleşik düzeltme turu düzeltir); kâhin şüphesi bulursan kâhini DÜZELTMEZSİN (ayrı kâhin bakımı). Temiz bağlamla yalnız aşağıdaki işler (ders 46). Aynı anda aynı ağaçta bağımsız bir DAR KONTROL ajanı programın farkını inceliyor (sürücüye yazmaz) — onun klasörüne ve dalına bakma.

{hazirlik(kod=False, taban=TABAN, taban_ne=f"{UC} — 2.5.2 SÜRDÜRME PLANI 7. adımın yerel sınama ağacı: çalışma dalı (t252-s7-oncesi = {_oncesi}) + KTB + KTA-X + KTA-HAZIR + KTA-2 + KTA-POS + KTA-IADE + KTA-POS2 + G1 + kâhin bakımı KC-38 + ana oturumun üç yerel commit'i (CI listesi, cari kâhin koşucusu, yapım aşaması listesi); çalışma dalına HENÜZ girmedi — dar kontrolden sonra girer")}
Kâhin MODEL dosyaları OKUNMAZ; kâhin klasörü (`test/bagimsiz/muhasebe/**`) ve öbür kâhinler (`test/bagimsiz/cari/**`) YAZILMAZ. Yazdığın yer YALNIZ `test/bagimsiz/muhasebe-surucu/**` + raporun + kanıt.
3. Sonra oku: son sürücü raporu `docs/devir/2.5.2-DEVAM/sur7-rapor.md` (TAMAMI — eşleme tablosu eki, sınıflar, bekleyen kurallar, öz denetim, gerileme, komutlar) ve 2.5.1 sürücü raporu `docs/devir/2.5.1-DEVAM/sur-rapor.md` (eşleme tablosu, sınıf tanımları); sürücünün kendisi (`test/bagimsiz/muhasebe-surucu/` — `kos.mjs` başındaki açıklama TAMAMI, `program.mjs`, `karsilastir.py`, `siniflama.json`, `gerileme.py`, `devir_oz_denetim.py`, `devir_yeniden_uret.py`); kâhinin README'sinde (`test/bagimsiz/muhasebe/README.md`) YALNIZ 'güncel kurallar dizini', 'sürücü için çıktı sözleşmesi' ve dört bölüm 'SÜRÜCÜ İÇİN (bakım 15)', '(bakım 16)', '(bakım 17)', '(bakım 18)' (bakım 15–18 = kâhin bakımları KC-35 … KC-38; sürücü bunların HİÇBİRİYLE eşlenmedi); kâhin bakımlarının raporlarında YALNIZ 'SÜRÜCÜ İÇİN' bölümleri (`docs/devir/2.5.2-DEVAM/kc36-rapor.md`, `kc37-rapor.md` §3, `kc38-rapor.md` 'Yeni dil adımları / SÜRÜCÜ İÇİN'); programın yeni uçları ve planı için program turlarının raporlarında YALNIZ uç / plan / ön denetim / DEVİR NEDEN DURDU bölümleri (`ktb-rapor.md` — Sırayla Mahsup Et ucu, yeni Mutabakat satırı; `kta-x-rapor.md`, `ktapos-rapor.md`, `ktapos2-rapor.md` — POS devri, kayıt / stok kaynaklı POS tahsilatının uçları; `ktaiade-rapor.md` — devirden sonra geçen yılın faturasına iade; `kta2-rapor.md`, `kta-hazir-rapor.md`, `g1-rapor.md`) — ajanların test ayrıntısı karşılaştırmanın kuralı DEĞİLDİR, kural kâhinden. Kâhinin MODEL kodunu inceleme; çıktısını (senaryolar + beklenen + karşılaştırma aracının sonucu) kullan.

## Durum (bilmen gereken)
- Sürücü bakımı 7 (03.12) devirli 69 senaryoda iki TZ SINIFLANMADI 0 ile bitti (karar satırı aşağıda). Sonra muhasebe kâhini dört bakım geçirdi (15 = KC-35, 16 = KC-36, 17 = KC-37, 18 = KC-38): yeni olaylar (örn. `kdv_sirayla_mahsup`, kayıt / stok kaynaklı POS tahsilatı, iade Düzenle, devir / POS / Kural Farkı adımları), yeni rapor alanları (red kayıtlarındaki aylar / çakışmalar, Devir Raporu bilgisi, `kural_farki_onerisi`, açık iade kalemi), yeni senaryolar (s141 … s181) ve değişen kurallar (S-KC37-1 = B: bağlı tahsilatın kilitten sonraki POS iadesi faturayı açmaz, ayrı kalem; S-DKD2-2 / -3, S-KTAH-1, S-KTAX-1 …). Sürücü bunlarla HİÇ eşlenmedi; aynı dönemde program da 7. adımın turlarıyla değişti.
- ANA OTURUMUN KOŞUSU (10.12 15:22–15:45 UTC; ağaç t252-s7-c = senin tabanının programı ve kâhini AYNI — s7-c → s7-d farkı yalnız CI / yayın / paket listesi, cari kâhin koşucusu, yapım aşaması listesi ve belgeler; sürücüye ve muhasebe kâhinine dokunmaz): `npm run test:surucu-muhasebe` TZ=UTC — 24.546 test, 23.356 geçti, 696 başarısız, 494 atlanan; sınıf toplamları AYNI 22.334 · U 1.022 · P 18 · K 94 · R 2 · SINIFLANMADI 496 · ÖLÇÜLEMEDİ 472 · SUSMA 22 · red farkı 26 · uygulanamayan olay 16 · sınıfsız adım farkı 42 · koşu hatası 2 (her senaryo iki program saat diliminde). SINIFLANMADI satırları en çok s174a (32), s176a (26), s170a (14), s144 (8) ve tek tük s175, s169, s163, s149c, s138b, s130, s04'te (ilk 200 farkın dökümünden). Ham çıktı OKUNUR (kanıtın kendi koşundur): `{SURUCU_CIKTI}`.
- Bilinen program hataları ve açık sorular (aşağıdaki D / C satırlarında): d82 (kilit yokken yazılan iadenin belgesi açık görünmüyor — birleşik düzeltme turunda), ayrı POS iadesi kaleminin Kalan'ı (görünüm), S7-B1 (yeni Mutabakat denetiminin üç sınıfı; Excel kartının 'ters sırası' S7B1-B = C — YANITLANDI 10.12 16:23 UTC: BİLİNEN SINIR, program değişmez; sürücüde böyle fark 'R (S7B1-B = C — BİLİNEN SINIR)' diye yazılır, KODLANMAZ), KS38-1 = A / KS38-2 = B / KS38-3 = A (YANITLANDI 10.12 16:03 UTC — program bugünkü gibi kalır, iki kâhin sonraki toplu bakımda öğrenir; muhasebe kâhininin KS38-2 sınıfındaki bugünkü 'kalem kalır' okuması B'ye dönecek: o sınıftaki fark 'R (KS38-2 = B; kâhin bakımı bekliyor)' diye yazılır, KODLANMAZ). Bunlarla örtüşen fark YENİ soru açmaz: P ise 'P (bilinen: BM-D82 …)', R ise 'R (S7B1-B = C …)' ya da 'R (KS38-2 = B …)' diye yazılır.

## Kararlar (AYNEN)
2.5.1 SÜRÜCÜ GÖREV METNİNİN KARARLAR BÖLÜMÜ (AYNEN):
{KARAR_251}
SÜRÜCÜ BAKIMI 7'NİN SONUCU (AYNEN):
{BM_SUR7_2}
2.5.2 KULLANICI KARARLARI (AYNEN — kâhin bunları uyguluyor; programın uyması beklenir):
{KARAR_252}
SÜRÜCÜ BAKIMI 8'İN GİRDİLERİ VE 7. ADIMIN SINAMASI (AYNEN, sırayla):
{GIRDI}
{KURALLAR_KULLANICI}

## İş (her adım bitince commit)
0. EŞLEME TABLOSU EKİ (rapor taslağının başına, koddan ÖNCE, commit): bakım 15–18'in her yeni OLAY TÜRÜ, çıktı / rapor alanı ve red kodu ↔ programın DIŞA AÇIK ucu / plan alanı / 409 kodu (anlamıyla — ad benzerliği yetmez); eşlenemeyen 'ÖLÇÜLEMEDİ' + neden. Özellikle: `kdv_sirayla_mahsup` (Sırayla Mahsup Et ucu), red kayıtlarındaki aylar / çakışmalar, Devir Raporu bilgisi, `kural_farki_onerisi`, bakım 17'nin 1–5 maddesi, bakım 18'in yeni adımları ve açık iade kalemi; kayıt / stok kaynaklı POS tahsilatı (KTA-POS2'nin notu: sürücü bugün bu olayı programa YAZAMIYOR — 404; programın gerçek ucunu bul).
1. SÜRÜCÜ EŞLEMESİ: eksikleri programın dışa açık uçlarıyla kodla; programda karşılığı olmayan olay → U (paket adıyla) ya da ÖLÇÜLEMEDİ (neden). Gereken bir uç yoksa DUR — 'BAŞ MİMAR KARARI GEREKİYOR'. BM-KTB-R (6)'nın üç maddesi: `gerileme.py`'nin dizi sırasına duyarlılığı ve `chqcol-` kimliğini tanımaması; mahsupsuz ay iletisinin iki adımlı 'ne yapmalı'sı; Sırayla Mahsup Et, yeni Mutabakat satırı ve Nakit Akış yetkisiz göz.
2. SINIFLAMA: HER farkı bir sınıfa (AYNI / U / P / K / R / SUSMA / ÖLÇÜLEMEDİ); SINIFLANMADI = 0, iki saat diliminde (sürücüyü TZ=UTC ve TZ=Europe/Istanbul ile AYRI koş). 'koşu hatası 2', 'uygulanamayan olay 16', 'sınıfsız adım farkı 42' ve 'red farkı 26' de sınıflanır (koşu hatası sürücüdeyse düzelt). Her P için EN KÜÇÜK yeniden üretim (senaryo, adım, kâhin ↔ program sayısı, planın / raporun alanı) + DOĞDUĞU YER (ders 6): 7. adımdan önceki programda (t252-s7-oncesi — `git worktree add --detach {SP}/sur8/oncesi t252-s7-oncesi` + node_modules bağlantısı, DİSKTE; sürücüyü `--program <o kopya>` ile) da var mı, yoksa 7. adımın hangi parçası getirdi (parça uçları: KTB 171c5ccf7, KTA-2 bfa7d0816, KTA-POS 8b792e41c, KTA-IADE b3f69c1e5, KTA-POS2 54553459a, G1 068f98305; gerekirse ikiye bölme); bilinen bir P'yle (d82, S7-B1, KALEM-KALAN) örtüşüyorsa onu yaz, YENİ ise raporda EN ÜSTTE. Her K gerekçesiyle (kâhinin hangi kuralı, neden şüpheli); her R → açık soruyla örtüşmüyorsa 'KULLANICIYA SORULMALI' (iki seçenek + öneri + her okumada hangi sayı ne olur; uç durumsa 'Uç durum böyle kalsın (BİLİNEN SINIR)'). P / K / R kararını SEN VERMEZSİN — önerirsin; `siniflama.json`'a elle kayıt ancak kanıtıyla ve raporda tek tek listelenerek.
3. s181a / s181b (G1): sürücünün 'cari C2' farkı G1'den sonra kapandı mı (G1 raporu: kâhin 2.400 = G1 2.400); kapanmadıysa neden.
4. ÖZ DENETİM (sürücünün dişi — ders 7): var olan bozmalar aynen kırmızı + YENİ bozmalar: her yeni olay eşlemesi atlanınca / bozulunca, her yeni red kodu eşlemesi bozulunca, yeni rapor alanı kayınca KIRMIZI. (Bozmalar sürücünün karşılaştırma girdisinde; programın kodu DEĞİŞTİRİLMEZ.)
5. GERİLEME: sürücü değişikliğinin önceki eşlemeleri bozmadığı — senin TABANINDAKİ sürücüyle (t252-s7-d) bu sürücü aynı programda karşılaştırılır (var olan gerileme aracıyla; dizi sırası sorunu çözüldükten sonra); eski senaryoların sayıları aynı ya da yalnız yeni eşlemenin beklenen sonucu kadar değişti (sayılarıyla).
6. SONUÇ TABLOSU: senaryo × sınıf (iki TZ), bekleyen kurallar kimlik → paket → senaryo / denetim sayısı; ana oturumun s7-c sayılarıyla karşılaştırma (nedenleriyle).
7. DEVİR NEDEN DURDU: programın DURDURDUĞU her devir için ürettiği cümleyi raporda AYNEN listele (madde → cümle → gidilecek yer); cümlesi olmayan, iç kod / İngilizce gösteren ya da ne yapılacağını söylemeyen maddeyi 'EKSİK İLETİ' diye işaretle (düzeltmezsin — birleşik düzeltme turunun girdisi).

## Kabul koşulları
A. Kâhin klasörleri değişmedi: `git diff --stat {TABAN} -- test/bagimsiz/muhasebe test/bagimsiz/cari` BOŞ. B. Programın kodu değişmedi: `git diff --stat {TABAN} -- server client tools package.json .github` BOŞ. C. Öz denetimin bütün bozmaları (eski + yeni) kırmızı. D. Gerileme yok (ya da her değişen sayı nedeniyle). E. SINIFLANMADI = 0 iki TZ'de (her fark bir sınıfta, gerekçesiyle).

## Dosya sınırı
YALNIZ `test/bagimsiz/muhasebe-surucu/**` + rapor (`{DEVAM}/sur8-rapor.md`) + kanıt (`docs/kanit/<bugünün tarihi>/sur8-*`). `server/**`, `client/**`, `test/bagimsiz/muhasebe/**` (kâhin), `test/bagimsiz/cari/**`, öbür testler, `package.json`, `.github/**`, `tools/**` YASAK. Sürücü programın yalnız DIŞA AÇIK uçlarını kullanır.

{kurallar('sur8', kod=False, taban=TABAN)}
- Koşular `HUKUK_LICENSE_URL=http://127.0.0.1:9 KANIT_DIR=<kendi not defteri klasörün> node tools/kanit.mjs kos sur8-<ad> -- <komut>`; BÜTÜN koşuların `bash {SP}/yuk-kilit.sh timeout -k 5 <sn> <komut...>` sarıcısıyla (ölçüm kilidini paylaşılan alır; çıkış 75 = bir ölçüm sürdü, sonra yeniden koş); süre sınırı parçanın ölçülen süresinin 1,5 katından kısa olmasın (ders 55 — ana oturumun TAM koşusu bir TZ'da ~23 dk sürdü); önce `cat /proc/loadavg` ve `free -g`, yük 4'ün üstündeyse ya da kullanılabilir bellek 2 GB'ın altındaysa tek seferlik bekle; sürücüyü en çok 2 paralel süreçle koş; aynı makinede dar kontrol ajanı ve ana oturumun sınama koşuları da çalışıyor — yükü kendin artırma. Geçici veri `TMPDIR={SP}/sur8/tmp`. TEST BÖLME (kullanıcı 02.12.2026, AYNEN: "kapsayıcı kopmasına önlem olarak sen ve ajanlar 30 dakikayı geçecek testleri bölerek yapın"): 30 dakikayı aşacak her koşu ≤ ~30 dk'lık parçalara (saat dilimi başına ayrı koşu; gerekirse senaryo kümelerine) bölünür, her parçanın kanıtı biter bitmez commit edilip yedek dalına gönderilir. Tam `npm test` YOK. Dosya adında Windows'ta açılmayan karakter olmaz (ders 33).

## Rapor (son iletin; Türkçe)
EN BAŞTA beş-altı cümlelik sonuç (kaç senaryo, kaç denetim, sınıf sayıları iki TZ, YENİ program hatası önerisi var mı); eşleme tablosu eki; sonuç tablosu; P önerileri (yeniden üretimleri + doğduğu yer; bilinenlerle örtüşenler ayrı); K önerileri; R / KULLANICIYA SORULMALI (numaralı; iki seçenek + öneri + sayılar) — açık sorularla örtüşenler ayrı listede; bekleyen kurallar (kimlik → paket); DEVİR NEDEN DURDU cümleleri ve EKSİK İLETİ'ler; öz denetim tablosu; gerileme; ÖLÇÜLEMEDİ; DOĞRULANMADI; DENENMEYEN; SONRAKİ SÜRÜME; kâhin bakımına girdi listesi; 'BİRLEŞİK DÜZELTME TURUNA' (programın yapması gerekenler, kural kimliğiyle); commit listesi; dal ucu; ana oturumun yeniden koşacağı komutlar.
"""

if __name__ == '__main__':
    yol = ANA + '/' + DEVAM + '/sur8-istem.txt'
    open(yol, 'w', encoding='utf-8').write(SUR8)
    print('yazıldı', yol, len(SUR8))
