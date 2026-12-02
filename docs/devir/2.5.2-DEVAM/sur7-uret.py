#!/usr/bin/env python3
# 2.5.2 DEVİR SÜRÜCÜSÜ BAKIMI 7 görev metni — muhasebe kâhininin devir bakımları 2–3'ün 25 YENİ devirli senaryosu sürücüde ilk kez koşuldu (ana oturum, 02.12 18:02–18:16 UTC):
# eski 44 senaryoda SINIFLANMADI 0 (2.5.1 sürücü raporuyla tutarlı), yeni 25'in 14'ünde SINIFLANMADI (UTC 279 / İstanbul 246) — ders 6 gereği her fark sınıflanır.
# Kararlar 2.5.1 sürücü görev metninden (Kararlar bölümü) ve 2.5.2 iş listesinden AYNEN. Kâhin ajanı DEĞİL (programı görür); kâhin MODEL dosyaları okunmaz. Ana oturum, 02.12.2026.
# Çalıştır: python3 -I docs/devir/2.5.2-DEVAM/sur7-uret.py   (etiket t252-sur7-taban = sınama ağacı: çalışma dalı + sur + D4a tur 1 + D4b tur 1 + birleşim düzeltmesi + kilit tur 1–3)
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
K_D4A1 = satir('KULLANICI KARARI 02.12.2026 14:23 UTC (AYNEN: "önerilerini uygula") — S-D4A1-1 = A')
BM_D4A1 = satir('BAŞ MİMAR KARARI 02.12.2026 14:20 UTC (kullanıcıya gösterilir, değiştirebilir) — (1) BM-D4A1-1')
BM_D4B1 = satir('BM-D4B1 (D4b TUR 1 raporu')
Q_D4B1 = satir('S-D4B1-1 (SORULACAK')
Q_K31 = satir('S-K3-1 (SORULACAK')
Q_K32 = satir('S-K3-2 (SORULACAK')
BM_K3 = satir('BM-KILIT3 (kilit paketi tur 3 raporu')

TABAN = 't252-sur7-taban'
_uc = subprocess.run(['git', '-C', ANA, 'rev-parse', '--short=8', TABAN], capture_output=True, text=True)
assert _uc.returncode == 0, 'etiket yok: ' + TABAN
UC = _uc.stdout.strip()
KD = SP + '/k252-dv'

SUR7 = f"""Sen DestekOfis projesinde 2.5.2'nin DEVİR SÜRÜCÜSÜ BAKIMI 7 ajanısın (muhasebe sürücüsü: kodu görmeyen muhasebe kâhininin DEVİR senaryolarını programın DEVİR PLANI ile karşılaştıran köprü; eforun high). Sen KÖPRÜSÜN: ne kâhini ne programı DEĞİŞTİRİRSİN — yalnız sürücüyü (`test/bagimsiz/muhasebe-surucu/**`) yazar, farkı SINIFLAR ve raporlarsın. Program hatası bulursan DÜZELTMEZSİN (sonraki devir turu düzeltir); kâhin şüphesi bulursan kâhini DÜZELTMEZSİN (ayrı kâhin bakımı). Temiz bağlamla yalnız aşağıdaki işler (ders 46).

{hazirlik(kod=False, taban=TABAN, taban_ne=f"{UC} — ana oturumun sınama ağacı: çalışma dalı 94aef13c + devir sürücüsü (t251-sur) + D4a tur 1 + D4b tur 1 + birleşim düzeltmesi (37893ab8) + kilit paketi tur 1–3 (t252-kilit3-uc); ana dala HENÜZ girmedi — ana oturumun yeniden koşusu sürüyor")}
Kâhin MODEL dosyaları OKUNMAZ; kâhin klasörü (`test/bagimsiz/muhasebe/**`) ve öbür kâhinler YAZILMAZ. Yazdığın yer YALNIZ `test/bagimsiz/muhasebe-surucu/**` + raporun + kanıt.
3. Sonra oku: 2.5.1 sürücü raporu `docs/devir/2.5.1-DEVAM/sur-rapor.md` (TAMAMI — eşleme tablosu, sınıflar, bekleyen kurallar, öz denetim, komutlar); sürücünün kendisi (`test/bagimsiz/muhasebe-surucu/` — `kos.mjs` başındaki açıklama TAMAMI, `program.mjs`, `karsilastir.py`, `siniflama.json`, `gerileme.py`, `devir_oz_denetim.py`, `devir_yeniden_uret.py`); kâhinin README'sinde YALNIZ 'güncel kurallar dizini', devir bakımlarının bölümleri (bakım 1 = K-D ve devir bakımı 2–3'ün eklediği kurallar / senaryolar) ve 'sürücü için çıktı sözleşmesi' (red kodları, devir raporu alanları, olay türleri, susulan girişler); programın devir planı ve uçları: `docs/devir/2.5.1-DEVAM/d3-rapor.md` (§12 plan biçimi, ön izleme uçları), `d3t2-rapor.md` §1, `docs/devir/2.5.2-DEVAM/d4a1-rapor.md` ve `d4b1-rapor.md` (yalnız plan / uç / ön denetim / DEVİR NEDEN DURDU bölümleri — ajanların test ayrıntısı karşılaştırmanın kuralı DEĞİLDİR, kural kâhinden), tasarım `docs/devir/D3-D4-TASARIM.md` §3. Kâhinin MODEL kodunu inceleme; çıktısını (senaryolar + beklenen + karşılaştırma aracının sonucu) kullan.

## Durum (bilmen gereken)
- 2.5.1'in sürücü bakımı 6'sı (t251-sur) kâhinin o günkü 44 devirli senaryosunda SINIFLANMADI 0 ile bitti. Sonra muhasebe kâhininin devir bakımları 2 ve 3 (t251-kd2 / t251-kd3) 25 YENİ devirli senaryo ekledi (s136a … s156) ve eski senaryoların beklenenlerini genişletti; sürücü bu senaryolarla HİÇ karşılaştırılmadı.
- ANA OTURUMUN KOŞUSU (02.12 18:02–18:16 UTC; ağaç = senin tabanın, kilit HARİÇ — 37893ab8): ESKİ 44 senaryoda SINIFLANMADI 0 (AYNI satır sayıları arttı; U yeni: rastgele-1/2/3/7 ve s04'te 4'er, s132 1, s56 3, s63 7, s66 6, s73 5; 2.5.1'in P-1 / R-1 satırları artık AYNI); YENİ 25 senaryonun 14'ünde SINIFLANMADI — UTC 279, İstanbul 246 satır; red farkı 15; rastgele-7'de sınıfsız ADIM farkı 2; s140 SAAT DİLİMİNE BAĞLI (UTC'de 33 SINIFLANMADI — örn. bil_K cari C2 program 500,00 · kâhin 0; İstanbul'da 0). Örnek nedenler: sürücüde olmayan olay türleri (`donem_kilidi_ac`, `hesapsiz_pos` — 'api_yok'), eşlenmemiş red kodları (kâhin DEVIR_KURAL_FARKI_YENI_YIL ↔ program 409 `kural-farki-fis-yeni-yilda`; kâhin DEVIR_KURAL_FARKI ↔ program 409 `kural-farki-kilit`; kâhin 'kabul' ↔ program 409), tutar farkları (s143a / s143b 108.00 ve 120; s137d açık kalemin bölünmesi). Kilit paketi tur 1–3 eklenince (senin tabanın) s137d / s139a / s139b / s140 / s148a / s148b sayıları DEĞİŞMEDİ. Ana oturumun ham çıktıları OKUNUR (kanıtın kendi koşundur): `{KD}/kanit/dv-sur-devirli-UTC.konsol`, `dv-sur-devirli-Istanbul.konsol`, `dv-sur-kilitli-ornek.konsol`, karşılaştırma betiği `{KD}/sur-karsilastir.py`, çıktılar `{KD}/sur-devir/`.
- Programda devir bugün: D3 (plan + ön denetim + Devir Raporu; yönetici API'si), D4a TUR 1 (devirli dosyanın kuralları; göçler 55–59), D4b TUR 1 (kopyada üret → doğrula: `POST /api/admin/devir/uygula-dene` — canlı dosya DEĞİŞMEZ). YOK: TAKAS (D4b TUR 2 — sürüyor), Devri Geri Al / Devri Yenile (D4c), tek borç sırası içindeki devir kuralları + KDV açılışının dönem boyutu (G-3) + arşiv başvurusu (G-4) (D4a TUR 2). Bunlara bağlı beklenen U (bekleyen) — KURAL KİMLİĞİ + paket adıyla ('D4a TUR 2', 'D4b TUR 2', 'D4c', 'kilit — S-K3-1' …); sessiz geçilmez.

## Kararlar (AYNEN)
2.5.1 SÜRÜCÜ GÖREV METNİNİN KARARLAR BÖLÜMÜ (AYNEN; NOT — 2.5.1'de kâhin S-KD-1 … S-KD-3 durumlarında SUSUYORDU, devir bakımları 2–3 bunları işlediyse artık KARŞILAŞTIRILIR, susma değil; README'den hangi senaryonun hangisi olduğunu yaz):
{KARAR_251}
2.5.2 KARARLARI (AYNEN):
{K_D4A1}
{BM_D4A1}
{BM_D4B1}
AÇIK SORULAR (AYNEN — yanıtlanmadı; bunlarla örtüşen fark YENİ soru AÇMAZ, 'R (açık soru S-…)' diye yazılır, KODLANMAZ):
{Q_D4B1}
{Q_K31}
{Q_K32}
KİLİT PAKETİ TUR 3 BAŞ MİMAR KARARI (AYNEN — bağlam): {BM_K3}
{KURALLAR_KULLANICI}

## İş (her adım bitince commit)
0. EŞLEME TABLOSU EKİ (rapor taslağının başına, koddan ÖNCE, commit): yeni senaryoların kullandığı her OLAY TÜRÜ ve çıktı alanı ↔ programın DIŞA AÇIK ucu / plan alanı; yeni RED KODLARI ↔ ön denetimin DURDURUR maddeleri ve 409 kodları (anlamıyla — ad benzerliği yetmez); eşlenemeyen 'ÖLÇÜLEMEDİ' + neden.
1. SÜRÜCÜ EŞLEMESİ: eksik olay türleri (`donem_kilidi_ac`, `hesapsiz_pos` ve bulduğun öbürleri) programın dışa açık uçlarıyla; yeni red kodları; kâhinin devir çıktısının yeni alanları. Programda karşılığı olmayan olay → U (paket) ya da ÖLÇÜLEMEDİ (neden). Gereken bir uç yoksa DUR — 'BAŞ MİMAR KARARI GEREKİYOR'.
2. SINIFLAMA: 25 yeni senaryonun ve rastgele-7'nin HER farkı bir sınıfa (AYNI / U / P / K / R / SUSMA / ÖLÇÜLEMEDİ); SINIFLANMADI = 0, iki saat diliminde. Her P için EN KÜÇÜK yeniden üretim (senaryo, adım, kâhin ↔ program sayısı, planın alanı) + DOĞDUĞU YER (ders 6): çalışma dalının 94aef13c kodunda da var mı (devir sürücüsüyle `--program <94aef13c'nin git archive kopyası>`), yoksa D4a tur 1 / D4b tur 1 / kilit mi getirdi; her K gerekçesiyle (kâhinin hangi kuralı, neden şüpheli); her R → 'KULLANICIYA SORULMALI' (iki seçenek + öneri + her okumada hangi sayı ne olur; uç durumsa 'Uç durum böyle kalsın (BİLİNEN SINIR)'). P / K / R kararını SEN VERMEZSİN — önerirsin; `siniflama.json`'a elle kayıt ancak kanıtıyla ve raporda tek tek listelenerek.
3. s140 SAAT DİLİMİ FARKI: kök neden (sürücünün tarih çevirisi mi, programın Excel 'Kayıt Tarihi' okuması mı, kâhinin mi) — iki TZ'de en küçük yeniden üretim. Programdaysa P ve raporda EN ÜSTTE (saat dilimine bağlı para farkı); sürücüdeyse düzelt ve öz denetimle tut.
4. ÖZ DENETİM (sürücünün dişi — ders 7): var olan 12 bozma aynen kırmızı + YENİ bozmalar: yeni red kodu eşlemesi bozulunca, yeni olay türü atlanınca, s140 sınıfında tarih bir gün kayınca KIRMIZI. (Bozmalar sürücünün karşılaştırma girdisinde; programın kodu DEĞİŞTİRİLMEZ.)
5. GERİLEME: devir DIŞI senaryolarda sürücünün sonucu tabanla AYNI (var olan gerileme aracıyla; sayılarıyla) — sürücü değişikliğinin devir dışı karşılaştırmayı bozmadığı.
6. SONUÇ TABLOSU: senaryo × sınıf (iki TZ; yeni ve eski ayrı), bekleyen kurallar kimlik → paket → senaryo / denetim sayısı; ESKİ 44 senaryonun sayıları ana oturumun koşusuyla aynı mı (değiştiyse neden).
7. DEVİR NEDEN DURDU: yeni senaryolarda programın DURDURDUĞU her devir için ürettiği cümleyi raporda AYNEN listele (madde → cümle → gidilecek yer); cümlesi olmayan, iç kod / İngilizce gösteren ya da ne yapılacağını söylemeyen maddeyi 'EKSİK İLETİ' diye işaretle (düzeltmezsin — sıradaki devir turunun girdisi).

## Kabul koşulları
A. Kâhin klasörü değişmedi: `git diff --stat {TABAN} -- test/bagimsiz/muhasebe` BOŞ. B. Programın kodu değişmedi: `git diff --stat {TABAN} -- server client` BOŞ. C. Öz denetimin bütün bozmaları (eski 12 + yeni) kırmızı. D. Devir dışı senaryolarda gerileme yok. E. SINIFLANMADI = 0 iki TZ'de (her fark bir sınıfta, gerekçesiyle).

## Dosya sınırı
YALNIZ `test/bagimsiz/muhasebe-surucu/**` + rapor (`{DEVAM}/sur7-rapor.md`) + kanıt (`docs/kanit/<bugünün tarihi>/sur7-*`). `server/**`, `client/**`, `test/bagimsiz/muhasebe/**` (kâhin), öbür kâhinler, `package.json`, `.github/**`, `tools/**` YASAK. Sürücü programın yalnız DIŞA AÇIK uçlarını kullanır.

{kurallar('sur7', kod=False, taban=TABAN)}
- Koşular `HUKUK_LICENSE_URL=http://127.0.0.1:9 KANIT_DIR=<kendi not defteri klasörün> node tools/kanit.mjs kos sur7-<ad> -- <komut>`; BÜTÜN koşuların `flock -s -w 3600 {SP}/olcum.lock` altında; her arka plan koşusu `timeout -k 5 <sn>` (parçanın ölçülen süresinin 1,5 katından kısa olmasın — ders 55); önce `cat /proc/loadavg`, 4'ün üstündeyse tek seferlik bekle; sürücüyü en çok 2 paralel süreçle koş; geçici veri `TMPDIR` kendi benzersiz klasörün. TEST BÖLME (kullanıcı 02.12.2026, AYNEN: "kapsayıcı kopmasına önlem olarak sen ve ajanlar 30 dakikayı geçecek testleri bölerek yapın"): 30 dakikayı aşacak her koşu ≤ ~30 dk'lık parçalara (örn. saat dilimi başına ayrı koşu) bölünür, her parçanın kanıtı biter bitmez commit edilip yedek dalına gönderilir. Tam `npm test` YOK. Dosya adında Windows'ta açılmayan karakter olmaz (ders 33).

## Rapor (son iletin; Türkçe)
EN BAŞTA beş-altı cümlelik sonuç (kaç senaryo, kaç denetim, sınıf sayıları iki TZ, program hatası önerisi var mı — s140 ne çıktı); eşleme tablosu eki; sonuç tablosu; P önerileri (yeniden üretimleri + doğduğu yer); K önerileri; R / KULLANICIYA SORULMALI (numaralı; iki seçenek + öneri + sayılar) — açık sorularla örtüşenler ayrı listede; bekleyen kurallar (kimlik → paket); DEVİR NEDEN DURDU cümleleri ve EKSİK İLETİ'ler; öz denetim tablosu; gerileme; ÖLÇÜLEMEDİ; DOĞRULANMADI; DENENMEYEN; SONRAKİ SÜRÜME; kâhin bakımına girdi listesi; 'D4a TUR 2'YE', 'D4b TUR 2'YE', 'D4c'YE' (programın yapması gerekenler, kural kimliğiyle); commit listesi; dal ucu; ana oturumun yeniden koşacağı komutlar.
"""

if __name__ == '__main__':
    yol = ANA + '/' + DEVAM + '/sur7-istem.txt'
    open(yol, 'w', encoding='utf-8').write(SUR7)
    print('yazıldı', yol, len(SUR7))
