#!/usr/bin/env python3
# 2.5.2 CI KARARLILIK ajanı (CIK; BM-CI-4, 10.12.2026): CI #1166'nın (c5579a16e, DALGA 2 birleşimi) Windows Node 22 işindeki iki ara sıra kırmızısı.
# CI iletileri ana oturumun indirdiği iş günlüğünden AYNEN alınır (elle yazılmaz); kararlar CLAUDE.md'den AYNEN.
# Ana oturum. Çalıştır: python3 -I docs/devir/2.5.2-DEVAM/cik-uret.py <win22.txt yolu>
import subprocess
import sys
ANA = '/home/user/ofis---y-netimi'
exec(open(ANA + '/docs/devir/2.5.2-DEVAM/ortak.py', encoding='utf-8').read())  # SP, DEVAM, hazirlik, kurallar, rapor, KURALLAR_KULLANICI


def _git(*a):
    r = subprocess.run(['git', '-C', ANA, *a], capture_output=True, text=True)
    assert r.returncode == 0, ('git', a, r.stderr)
    return r.stdout


TABAN = 't252-d2-birlesim'
UC = _git('rev-parse', '--short=9', TABAN + '^{commit}').strip()
assert UC == 'c5579a16e', UC
ONCESI = _git('rev-parse', '--short=9', 't252-d2-oncesi^{commit}').strip()

GUNLUK = open(sys.argv[1], encoding='utf-8', errors='replace').read().split('\n')


def satirlar(desen, en_cok=None):
    s = [l.rstrip() for l in GUNLUK if desen in l]
    assert s, desen
    return s[:en_cok] if en_cok else s


EDM_SATIR = [l for l in GUNLUK if 'ya-eszamanli-kayit: A' in l and 'ASKIDA' in l and l.lstrip().startswith('ya-eszamanli-kayit')]
assert len(EDM_SATIR) == 19, len(EDM_SATIR)
EDM_OZET = satirlar('✖ --eszamanli: kuru koşu (sahte EDM) › testin dişi')[0].strip()
MOBIL = [l.strip() for l in GUNLUK if 'mobil-ozet-olcek-247' in l and '✖' in l]
assert MOBIL, 'mobil satırı yok'
MOBIL_TANI = [l.strip() for l in GUNLUK if 'en uzun kesintisiz' in l and 'oran' in l]
assert MOBIL_TANI, 'mobil tanı satırı yok'

CLAUDE = open(ANA + '/CLAUDE.md', encoding='utf-8').read().split('\n')


def ders(n):
    s = [l for l in CLAUDE if l.startswith(f'{n}. ')]
    assert len(s) == 1, n
    return s[0]


DERSLER = '\n'.join(ders(n) for n in (18, 20, 34, 38, 43, 45, 47, 52, 55))

CIK = f"""Sen DestekOfis projesinde 2.5.2'nin CI KARARLILIK ajanısın (CIK; eforun high). İŞİN: CI #1166'da (commit {UC} = DALGA 2 birleşimi) Windows Node 22 işinde `npm test` 7525 testin 2'si KIRMIZI; aynı commit'te Linux Node 22 / 24 ve Windows Node 24 YEŞİL, ana oturumun yerel (Linux) koşusunda ikisi de YEŞİL. 'Doğrulama Kapısı' bu yüzden kırmızı ve son aday ancak kapı yeşilken açılır — iki kırmızının NEDENİ bulunup sağlam biçimde kapanmalı. 'Ara sıra' demek yetmez (ders 20, 38): kırmızı Linux'ta ZORLA üretilir, kök neden zaman çizelgesiyle gösterilir, sonra ya ürün bulgusu olarak raporlanır ya da test dişini KORUYARAK sağlamlaştırılır. AYNI ANDA üç ajan (kâhin bakımı ve iki devir kod ajanı) çalışıyor — onların dosyalarına dokunma (DOSYA SINIRI aşağıda).

{hazirlik(taban=TABAN, taban_ne=f"{UC} — DALGA 2 birleşimi; CI #1166 bu commit'te kırmızı")} A'da ve SONRAKI-SURUM-AKTARIM'da maddesin YOK; iş listesi D'de 'BM-CI-4' satırını oku. Ayrıca `docs/GECMIS-KARARLAR.md` içinde 'Dersler 1–52 tam metin' bölümünden 20, 34, 38, 45, 47'nin TAM metinlerini oku (dersin olayı tasarımını belirler).

{KURALLAR_KULLANICI}

## İLGİLİ DERSLER (CLAUDE.md, AYNEN)
{DERSLER}

## İŞ 1 — EDM ASKI: `test/edm-gercek-duzenek.test.mjs` 'testin dişi: sahte EDM'ye enjekte edilen her hata düzeneği KIRMIZI yapar …' (aski durumu: `--kuru --eszamanli --ariza aski --zaman-asimi 3000`); araç `tools/edm-gercek.mjs`, sahte EDM `test/esmm-mock.mjs`
CI #1166 Windows Node 22 iletisi (iş günlüğünden AYNEN; 19 satır):
{chr(10).join(EDM_SATIR)}
Kapı özeti satırı (AYNEN, kısaltılmış hâli günlükte böyle):
{EDM_OZET}

ANA OTURUMUN OKUMASI (DOĞRULANMADI — yol göstericidir, sonuç DEĞİL; her maddeyi kendin doğrula):
(a) Beklenen 1 askı yerine 19: A02–A20'nin hepsi 3031–3038 ms'de zaman aşımına düştü ve süre A sırasıyla AZALIYOR → 19 zamanlayıcı aynı olay döngüsü turunda patlamış görünüyor: A01 dışında HİÇBİR 'Kaydet ve Gönder' 3 sn içinde yanıt almadı. B'ler (Kes, Sonra Gönder — EDM'ye gitmez) kırmızı listesinde yok. Numaralar A sırasıyla ardışık; e-Belge durumu sonunda 'sent' (belgeler sonunda iletildi, kayıp yok).
(b) Askı düzeneği: bu adımdaki k. SendSMM (k = sendCount + 5) 'zaman aşımı + 3000 ms' tutulur; adım soğuk başlar (programın EDM oturum + sözleşme önbelleği boşaltılır, tek uçuş giriş).
(c) Aynı alt test aynı nedenle 2.5.0'da CI #1078'de (Linux Node 22) 1 yerine 4 askıyla düşmüş, o zaman yerelde ÜRETİLEMEMİŞTİ — ara sıra kırmızı, 'bilinen' sayılmaz.
(d) DALGA 2'nin sunucu farkı e-Belge / EDM yollarına dokunmuyor (doğrula: `git diff {ONCESI} {UC} --stat -- server tools test/esmm-mock.mjs`). Ana oturum aynı commit'te Linux'ta 17 / 17 yeşil gördü.
SORU: 19 istek neden askıdaki tek SendSMM'yle aynı anda süre aşımına düştü? İki okuma:
(i) ÜRÜN — gönderim yolunda bir sıralama noktası (tek uçuş giriş, numara verme, şirket / oturum başına sıra, EDM istemcisinin bağlantı havuzu, eşzamanlı SQLite yazması) askıdaki TEK EDM çağrısının öbür kullanıcıların gönderimini bekletmesine yol açıyor. Gerçek kurulumda EDM bir çağrıda askıda kalırsa (gerçek kipte EDM istemcisinin süre sınırları onlarca saniye) bütün kullanıcıların 'Kaydet ve Gönder'i o kadar bekler → ÜRÜN BULGUSU.
(ii) TEST — yavaş makinede 20 eşzamanlı kaydın kendisi (askı olmadan da) 3 sn'yi aşıyor; 3 sn düzeneğin kendi seçimi, makine hızına bağlı.
YAPILACAK:
1. ZORLA ÜRET (ders 20): Linux'ta Windows yavaşlığını benzet — önce askı OLMADAN aynı adımın her isteğinin süresini ölç (taban); sonra CPU kısıtı (`taskset -c <tek çekirdek>` + aynı çekirdekte süreli yük üretici; ya da `nice`), olay döngüsü engelleme (geçici kanca), sahte EDM'nin `delay` kancasıyla gecikme. 1 yerine N askının hangi koşulda çıktığını tabloyla göster (koşul · koşu · kırmızı · gelen askı sayısı · ileti). Ön koşul oluşmayan deneme sayılmaz.
2. KÖK NEDEN: zaman çizelgesi — her isteğin aşamaları (istek geliş, kayıt, giriş bekleme / bitiş, numara, SendSMM başlangıç / bitiş, yanıt). Askıdaki çağrı hangisi, öbürleri hangi noktada bekledi? (i) mi (ii) mi, kanıtla.
3. (i) ÇIKARSA KODLAMA: e-Belge gönderimi dış servise bağlı, durum tutan yol (ders 45; numara / çift gönderim). Raporda 'KULLANICIYA SORULMALI' (iki seçenek + öneri + her seçenekte kullanıcının ne göreceği; uç durumsa üçüncü seçenek 'Uç durum böyle kalsın (BİLİNEN SINIR)') ve gereken ürün değişikliğinin taslağı (DENENMEMİŞ diye işaretli). Testi ürün davranışını gizleyecek biçimde DEĞİŞTİRME (ders 34); düzeneğin tanı alanlarını (aşama zamanları) ekleyebilirsin.
4. (ii) ÇIKARSA TEST SAĞLAMLAŞTIRMA, DİŞİ KORUYARAK: 'askıda yalnız o istek kalır' iddiasını makine hızından bağımsız kıl (örnek yol — zorunlu değil: askıdaki isteğin kimliği kesin belirlenir; öbür isteklerin 'askıdaki çağrı bitmeden yanıt aldığı' denetlenir; zaman aşımı mutlak 3 sn yerine askının tutulma süresine bağlanır). DİŞ: (1) 'aski' arızası yine KIRMIZI ve neden iletide; (2) MUTASYON — ürüne geçici olarak 'askıdaki çağrı öbür gönderimleri bekletir' sıralaması enjekte et (ayrı kopyada) → yeni test KIRMIZI olmalı (yakalamıyorsa test eksik); (3) zorla yavaşlatılmış makinede (1. adımın ön koşulu oluşmuş hâlde) yeni test YEŞİL. Gerçek kip (`--gercek`) davranışı DEĞİŞMEZ.

## İŞ 2 — MOBİL ORAN: `test/mobil-ozet-olcek-247.test.mjs` 'en uzun kesintisiz çalışma yüklemenin toplam süresinin küçük bir parçası (iç istekler arasında masaüstüne sıra)' (M-H2)
CI #1166 Windows Node 22 iletisi (iş günlüğünden AYNEN):
{chr(10).join(MOBIL_TANI[:2])}
{chr(10).join(MOBIL[:2])}
ANA OTURUMUN ÖLÇÜMÜ (ölçüm kilidi özel, yük 0,22 → 0,57, GEÇERLİ; ham çıktı yedek dalı `claude/ajan-252-ana` → `d2/ci1166/`): {UC}: en uzun 3–4 ms / yükleme 171–255 ms (oran 0,01–0,02) × 5; {ONCESI} (DALGA 2 öncesi): aynı → DALGA 2 oranı değiştirmedi. M-H2 öncesi kod (a3a5f814) 'olay döngüsü 132 ms kesintisiz meşgul (yükleme toplam 158 ms)' — oran 0,79–0,84 — ile KIRMIZI (testin bugünkü dişi; kaynak `docs/2.4.7-IS-LISTESI.md` 'M-H1 + M-H2 DÜZELTİLDİ' satırı: düzeltme mobil özet üreticisinin iç isteğinde her çağrıda setImmediate). a3a5f814 çalışma dalının ATASI DEĞİL (2.4.7 tek commit'le birleşti): eski kopya `git archive a3a5f814 | tar -x` ile ayrı klasöre, test dosyası o commit'te yok → yeni test eski kopyaya girer (ders 23, 51).
ANA OTURUMUN OKUMASI (DOĞRULANMADI): Windows'ta toplam yalnız ~2 kat, en uzun blok ~40 kat → CPU işi gibi durmuyor; büyük olasılıkla Windows'a özgü eşzamanlı (Sync) dosya işlemi (virüs taraması, yeniden adlandırma, fsync) ya da tek seferlik GC / sanal makine duraklaması.
YAPILACAK:
1. Yükleme yolunda (`uploadNow`) olay döngüsünü tutan her eşzamanlı çağrıyı say (dosya, şifreleme, sıkıştırma, JSON; geçici izleme kancası — ürün koduna kalıcı iz koyma) ve süresini ölç.
2. ZORLA ÜRET: o çağrılara (tek tek) 150 ms eşzamanlı bekleme enjekte et (Windows benzetimi; ayrı kopyada) → test KIRMIZI mı? Ayrıca tek seferlik 150–300 ms eşzamanlı duraklama (GC benzetimi) yüklemenin rastgele bir anına → KIRMIZI mı? Tablo: enjeksiyon yeri · koşu · kırmızı · en uzun / toplam.
3. Ürün yolunda iç isteklerin dışında olay döngüsünü tutan ve Windows'ta uzayabilen eşzamanlı dosya işlemi varsa: ders 47'nin tam metnine bak (atomik yazmada olay döngüsüne sıra verilmez — o işlemin atomik yazma olup olmadığını yaz). Atomik yazma DEĞİLSE ve eşzamansıza çevrilebiliyorsa küçük ürün değişikliği YAPABİLİRSİN; koşulları: eşdeğerlik testi (yüklenen özet ve yazılan dosyalar bayt bayt aynı), aynı veri kopyasıyla önce / sonra ölçüm (`flock -x -w 1800 {SP}/olcum.lock`, /proc/loadavg rapora; yük > 2 ise ölçüm geçersiz — ders 52), dosyaya dokunan değişiklik ders 48'e göre Windows'ta da geçecek biçimde. Atomik yazmaysa ürün DEĞİŞMEZ.
4. TEST SAĞLAMLAŞTIRMA, DİŞİ KORUYARAK: M-H2'nin asıl iddiası 'iç istekler arasında masaüstüne sıra verilir'; tek 'en uzun boşluk' ölçüsü makinenin tek seferlik duraklamasına kırılgan. Örnek yol (zorunlu değil): yükleme sırasında olay döngüsü tur sayısı ≥ iç istek sayısı, ve / veya GC duraklamaları (`PerformanceObserver` 'gc') ve enjekte edilmiş tek seferlik duraklama dışarıda bırakılmış en uzun boşluk. Hangi tasarım seçilirse: (1) M-H2 öncesi kod (a3a5f814'ün ilgili dosyası; AYRI kopya — ders 23) KIRMIZI ve neden iletide; (2) 'sıra vermeyi kaldır' mutasyonu KIRMIZI; (3) 2. adımın tek seferlik 150–300 ms duraklaması YEŞİL (ön koşulun oluştuğu koşuda sayılır — ders 20); (4) kırmızıda ileti nedeni söyler (tur sayısı, iç istek sayısı, GC çakışması, en uzun boşluk — ders 38).

## ORTAK
- WINDOWS (ders 18): platforma özgü düzeltme Windows'un GERÇEK koşusunda (CI) en az iki kez yeşil görülmeden 'düzeldi' denmez. Windows koşusu ANA OTURUMDA (CI ve windows.yml); senin işin Linux'ta zorla üretim + kök neden + sağlam tasarım + diş kanıtı. Raporda 'WINDOWS'TA OKUNACAK' başlığı: ana oturumun Windows CI'sinde hangi satırlara / sayılara bakacağı.
- Yük: CPU kısıtı / yük üretici denemeleri `bash {SP}/yuk-kilit.sh` sarıcısıyla, `timeout -k 5 <sn>` ile, tek çekirdeğe bağlı (`taskset`) ve süreli; önce `cat /proc/loadavg` (4'ün üstündeyse bekle). Yük üretici kendi pid'inle durdurulur (ders 36).
- KOMŞULAR (ders 10; `git grep` taramasıyla, tahminle değil): `test/esmm-mock.mjs` ya da `tools/edm-gercek.mjs` kullanan bütün testler; `uploadNow` / mobil özet yolunu kullanan bütün testler; ürün değişikliği yaparsan o dosyayı içe aktaran testler; ders 58 tarayıcıları. İki saat dilimi (TZ=UTC ve TZ=Europe/Istanbul).
- Bir iş ötekini beklemez: ikisi ayrı commit'lerde; biri ürün sorusuna takılırsa öbürünü bitir.

## DOSYA SINIRI
YAZAR: `test/edm-gercek-duzenek.test.mjs`, `test/esmm-mock.mjs`, `tools/edm-gercek.mjs` (bu görev metni `tools/` için AÇIK İZİN verir — YALNIZ kuru kip: askı ölçümü, aşama zamanları, tanı alanları; `--gercek` kipinin davranışı ve gerçek EDM'ye giden istekler DEĞİŞMEZ), `test/mobil-ozet-olcek-247.test.mjs`, yeni yardımcı test dosyaları (`test/**`; `test/bagimsiz/**` ve `test/e2e/**` HARİÇ); ürün kodu YALNIZ İŞ 2 / 3. adımın koşullarıyla mobil özet yükleme yolunda.
YAZILMAZ: e-Belge / EDM ürün kodu (`server/lib/einvoice/**`, fatura / e-SMM rotaları — İŞ 1'de yalnız oku, rapora yaz); `test/e2e/senaryo-d4a11-rapor-merkezi-252.mjs` (ana oturumun düzeltmesi); devir yolları (`server/lib/devir/**`, `server/routes/devir.mjs`, `server/routes/ledger.mjs`, `server/lib/general-ledger.mjs`, `server/lib/obligation-queue.mjs`, `server/routes/accounts.mjs` — devir kod ajanları); `client/**`; `test/bagimsiz/**`; `.github/**`, `package.json`, göçler.

{kurallar('cik', taban=TABAN)}

{rapor()}
EK TABLOLAR (ZORUNLU): ZORLA ÜRETİM TABLOSU (iki iş için ayrı: koşul · koşu · kırmızı · ileti); KÖK NEDEN (zaman çizelgesi; (i) / (ii) hükmü ve kanıtı); DİŞ TABLOSU (eski kod / mutasyon / zorla duraklama · beklenen · gelen); EŞDEĞERLİK ve HIZ (ürün değişikliği yaptıysan); KOMŞU tablosu (parça listeleriyle); WINDOWS'TA OKUNACAK; KULLANICIYA SORULMALI; BAŞ MİMAR KARARI GEREKİYOR; SONRAKİ SÜRÜME.
"""

if __name__ == '__main__':
    assert '[doldurulacak]' not in CIK
    yol = ANA + '/' + DEVAM + '/cik-istem.txt'
    open(yol, 'w', encoding='utf-8').write(CIK)
    print('yazıldı', yol, len(CIK), 'taban', UC, 'öncesi', ONCESI)
