#!/usr/bin/env python3
# 2.5.2 D4a TUR 5 görev metni — DEVİR YERİ'nin sekizinci işi: D4a TUR 4'ün raporu geldi (03.12 ~13:00 UTC) → D4a TUR 5
# (TUR 4'te yetişmeyen 2a / 2b + BM-D4A4-1 (1)(2) + BM-D4A3-1 (5)'in göç gerektirmeyen TUR 5 maddeleri; göçlüler D4a TUR 6'da).
# Kararlar iş listesinden AYNEN (d4a4-uret.py'nin çekim bölümü AYNEN + BM-D4A4-1) + D4a TUR 4 raporunun §7 / §11 / §13 / §15 / §19'u.
# Ana oturum, 03.12.2026. Çalıştır: python3 -I docs/devir/2.5.2-DEVAM/d4a5-uret.py   (ÖNCE: etiket t252-d4a5-taban = t252-d4a234-sinama1; iş listesi D'de BM-D4A4-1)
import subprocess
ANA = '/home/user/ofis---y-netimi'
_d4a4 = open(ANA + '/docs/devir/2.5.2-DEVAM/d4a4-uret.py', encoding='utf-8').read()
_son = "TABAN = 't252-d4a4-taban'"
assert _d4a4.count(_son) == 1, 'd4a4 çekim bölümü bulunamadı'
exec(_d4a4[:_d4a4.index(_son)])  # d4a3 çekimleri (ortak.py, ZINCIR, KARARLAR_D4A2, BM_SORU1, BM_D4A2_1, satir, parca, soru, IS2 …) + BM_D4A2_AK2, BM_D4A3_1, SORU_D4B2, R3_*

BM_D4A4_1 = satir('BM-D4A4-1 (D4a TUR 4 raporu', IS2)
SORU_D4A4 = satir('- S-D4A4-1 (', IS2)
assert 'SORULACAK' in SORU_D4A4 or 'SORULDU' in SORU_D4A4, 'S-D4A4-1 satırı beklenmedik'

_r = subprocess.run(['git', '-C', ANA, 'show', 't252-d4a4-uc:docs/devir/2.5.2-DEVAM/d4a4-rapor.md'], capture_output=True, text=True)
assert _r.returncode == 0, 'd4a4 raporu okunamadı'
_rap4 = _r.stdout
def _bolum4(bas, son):
    a = _rap4.index(bas); b = _rap4.index(son, a)
    return _rap4[a:b].strip()
R4_7 = _bolum4('## §7 100 BİN SINIF TABLOSU', '## §8 ')
R4_11_13 = _bolum4('## §11 DEVİR NEDEN DURDU', '## §14 ')
R4_15 = _bolum4('## §15 DOĞRULANMADI', '## §16 ')
R4_19 = _bolum4("## §19 'D4a TUR 5'E'", '## §20 ')

TABAN = 't252-d4a5-taban'
_uc = subprocess.run(['git', '-C', ANA, 'rev-parse', '--short=9', TABAN], capture_output=True, text=True)
assert _uc.returncode == 0, 'etiket yok: ' + TABAN
UC = _uc.stdout.strip()
_e = subprocess.run(['git', '-C', ANA, 'rev-parse', '--short=9', 't252-d4a234-sinama1'], capture_output=True, text=True)
assert _e.returncode == 0 and _e.stdout.strip() == UC, 't252-d4a5-taban ≠ t252-d4a234-sinama1'

D4A5 = f"""Sen DestekOfis projesinde 2.5.2'nin D4a TUR 5 kod ajanısın (DEVİR YERİ — kullanıcı 02.12.2026: "devir işine hep bir ajan çalışacak şekilde yapalım"; devir: gerçekçi büyük veride takaslı devrin önündeki engellerin kaldırılması; PARA / DEFTER ÇEKİRDEĞİ; eforun high). Senin TABANIN = çalışma dalı (KİLİT TUR 4a DAHİL) + D4a TUR 2 / 3 / 4'ün birleşimi (tek çakışma Dönem Kilidi kart yanıtında, devir engeli öncelikli + kural farkı engelinde en erken gün AYNEN). Ana oturum aynı commit'te D4a TUR 2 + 3 + 4'ün AKIŞ'ını (yeniden koşu, hız, tam test, dar kontrol) AYRI ağaçta yapıyor; bulgusu sonraki tura girer (sana GÖNDERİLMEZ — ders 46). SENİN TURUN AYRI birleşir.

{hazirlik(taban=TABAN, taban_ne=f"t252-d4a234-sinama1 = {UC} (çalışma dalı 2fb556708 + D4a TUR 4'ün yedek dalı ucu t252-d4a4-uc = 0b6318acd)")}
3. Sonra oku: `{DEVAM}/d4a4-rapor.md` (TAMAMI — özellikle §0, §3, §7, §11–§19, §22) ve `{DEVAM}/d4a4-tasarim.md`; `{DEVAM}/d4a3-rapor.md` (§7 / §7a, §9–§13) ve `{DEVAM}/d4a3-tasarim.md`; D4a TUR 4'ün betikleri `docs/kanit/2026-12-03/d4a4/betik-*.txt` (100 bin veride sınıf tablosu, hız, kâhin, tam test — OKU, kendi kopyanla çalıştır). KOD: `server/lib/devir/*.mjs` (özellikle plan okuyucu ve bağ listesi), `server/lib/ledger-opening.mjs`, `server/lib/doubtful-gl.mjs`, `server/lib/bank/doubtful.mjs`, `server/lib/integrity.mjs`, `server/routes/ledger.mjs` (türetme ve kapı kısmı), evrağın fatura bağı ve düzenleme kilidi (`git grep -n "invoice_id" server/routes server/lib | grep -i cheque` ile bul), `server/lib/obligation-queue.mjs` (yalnız oku).

## DOSYA SINIRI
YAZAR: `server/lib/devir/*.mjs` (plan, plan okuyucu / bağ listesi, ön denetim, uygulayıcı, takas — Devri Geri Al / Devri Yenile HARİÇ); `server/lib/ledger-opening.mjs` (atanmamış 102.00 / 108.00 açılışı ve 519 karşılığı — STOK açılış kısmı HARİÇ); `server/lib/doubtful-gl.mjs` + `server/lib/bank/doubtful.mjs` (şüpheli ≤K); `server/routes/ledger.mjs`'in türetme / kapı kısmındaki devir okumaları (Dönem Kilidi kısmı HARİÇ); `server/lib/integrity.mjs` (YALNIZ evrak tahsilatları denetimi ve 2a / 2b'nin gerektirdiği yerler — STOK bloğu HARİÇ); evrağın fatura bağı kilidi ve ekran metni (BM-D4A4-1 (1) için gereken DAR yer; istemcide yalnız o metin); testler (`test/**`, `test/bagimsiz/**` HARİÇ).
GÖÇ: bu turda göç YAZILMAZ (336.90, BM-6, KDV Özeti detayı ve v2.5.1 zincirleme göçü D4a TUR 6'da — BM-D4A4-1 (3)(5)). Bir işin düzeltmesi göç gerektirirse O İŞ için DUR → raporda 'BAŞ MİMAR KARARI GEREKİYOR' (kural + gerekçe + önerilen tablo / sütun).
BU TURDA DEĞİŞTİRİLMEZ (yalnız OKU): Devri Geri Al / Devri Yenile (D4c TUR 2); Dönem Kilidi'nin kilit uçları ve kilit kartı yanıtı (KİLİT TUR 4a tabanında; KİLİT TUR 4b sırada — dokunursan birleşim bozulur); `server/routes/accounts.mjs` (Cari Listesi / Grup Özeti / hareket düzeltme — Rapor Merkezi işi (BKT-2) ana oturumda birleşmeyi bekliyor; BM-D4A4-1 (4)'ün B1 düzeltmesi D4c TUR 2'de); stok açılışı ve stok denetimi (S-D4A4-1 kullanıcıya soruldu — yanıt D4a TUR 6'da; bu turda stok sınıfı AÇIK kalır); kâhin; `.github/**`, `package.json`, `tools/**`, göç dosyaları.
TEK BORÇ SIRASI ZİNCİRİ (KULLANICI KARARIYLA KURULDU, AYNEN): {ZINCIR}
ZİNCİRİN SONRAKİ HALKASI: Ödeme Hatırlatma kod turu ve KİLİT TUR 4b, D4a'nın ANA DALA girmiş hâlinden başlar — değişikliklerin DAR ve gerekçeli olsun; devirsiz dosyada hiçbir sayı değişmez (eşdeğerlik testiyle gösterilir).
ÇALIŞAN ÖBÜR İŞLER (dokunma): ana oturumun sınama ağacı `/dev/shm/sa-d4a234` ve kopyaları `/dev/shm/d4a234-*`, `/dev/shm/sa-bkt2`, `/dev/shm/bkt2-*`; kâhin bakımı ajanı (`test/bagimsiz/**`). Ölçüm kilidi ortak: `{SP}/olcum.lock`.

## Kararlar (AYNEN)
D4a TUR 4 RAPORUNUN BAŞ MİMAR KARARLARI VE TUR BÖLÜMÜ (2.5.2 iş listesi D, AYNEN — bu turun kapsamı (5)'te): {BM_D4A4_1}
STOK DEĞERİ SORUSU (2.5.2 iş listesi C, AYNEN — SORULDU, yanıt BEKLENİYOR; bu turda KODLANMAZ, stok sınıfı açık kalır): {SORU_D4A4}
D4a TUR 3 RAPORUNUN BAŞ MİMAR KARARLARI VE TUR BÖLÜMÜ (2.5.2 iş listesi D, AYNEN — (5)'in TUR 5 maddeleri BM-D4A4-1 (5)'e göre: göç gerektirmeyenler bu turda): {BM_D4A3_1}
D4a TUR 2'NİN ANA OTURUM TAM TESTİ (2.5.2 iş listesi D, AYNEN — D4a TUR 4 kapattı; bilgi ve gerileme koruması için): {BM_D4A2_AK2}
{SORU_D4B2}
D4a TUR 2'NİN KARAR BLOĞU (D4a TUR 2 / 3 / 4'ün görev metinlerinde de AYNEN; tek borç sırası / defter rotası / 519 / şüpheli kuralları buradan):
{KARARLAR_D4A2}
D4a TUR 2 RAPORUNUN BAŞ MİMAR KARARLARI (2.5.2, AYNEN): {BM_D4A2_1}
YANITLANAN DÖRT SORU — KULLANICI KARARI (2.5.2 BM-SORU-1, AYNEN; S-D4B2-1 bu turun 2a'sı; S-D4B1-1, S-SUR7-1, S-DKDV-1 bu turun 5. işi): {BM_SORU1}
S-D4A2-1 (KDV mahsubu yapılmamış ay devri durdurur — kullanıcı kararı A): D4c TUR 2'de kodlanır; bu turda ön denetimin o kısmına DOKUNMA.
KİLİT: KİLİT TUR 4a (S-KLDK-1 = A) tabanında; kilit kuralı sorularının hiçbiri senin işin DEĞİL (KİLİT TUR 4b sırada).
DEVİR NEDEN DURDU: yukarıdaki karar bloğundaki kullanıcı kararı bu turda eklediğin / değiştirdiğin / kaldırdığın HER durma nedeni için geçerli (açık Türkçe cümle: ne oldu, neden duruyor, ne yapmalı, nereye gidilecek; iç kod / İngilizce yok).

D4a TUR 4 RAPORU — 100 BİN SINIF TABLOSU (AYNEN):
{R4_7}

D4a TUR 4 RAPORU — DEVİR NEDEN DURDU, SORU VE BAŞ MİMAR KARARI GEREKENLER (AYNEN; kararları BM-D4A4-1 verdi, soru kullanıcıda):
{R4_11_13}

{R4_15}

{R4_19}

D4a TUR 3 RAPORU — YAPILMAYANLAR (AYNEN; İş 6 bu turun 5. işinde, İş 9 D4a TUR 6'da):
{R3_9_11}

## İşler (SIRA ÖNEMLİ: 0 → 1 → 2 → 3 → 4 → 5; zaman yetmezse 5'in kalanı D4a TUR 6'ya yazılır, ama 1 ve 2 ve kanıtı MUTLAKA biter)
0. İLK İŞ — YENİDEN ÜRET + NASIL BOZULUR + KISA TASARIM (koddan ÖNCE, commit; `{DEVAM}/d4a5-tasarim.md`): (a) 100 bin veride sınıf tablosunu TABANINDA yeniden çıkar (D4a TUR 4 §7 yöntemi; ana oturumun temiz verisi `{SP}/ana-kabul/temiz-100k` — OKUNUR, YAZILMAZ; kopyası kendi benzersiz klasöründe; taslak faturalar programın KENDİ API'siyle silinir; ileti tam okunur) — taban satırları TUR 4 §7'nin 'Bu tur' sütunuyla aynı olmalı, değilse nedeni (KİLİT TUR 4a birleşimi?) yazılır; (b) her iş için küçük senaryoda yeniden üretim + kök neden (dosya / işlev / sorgu); (c) nasıl bozulur listesi (sıra değiştir, ad / kod değiştir, sil + aynı adla yeniden aç, eski sürümden gelen veri, yarıda kesilme, Devri Geri Al → yeniden devir, devirli ↔ devirsiz).
1. 2a — S-D4B2-1 = A: hesabı atanmamış 102.00 / 108.00 bakiyesi yeni yılda AYNI atanmamış alt hesaba K+1 tarihli açılış, karşı hesap 519; takas başlatma reddi ('hesabı atanmamış banka / POS bakiyesi var') KALKAR; Devir Raporu'nda görünür; devirli = devirsiz (yeni yılda 102.00 / 108.00 bakiyesi, Hesabı Atanmamış Eski Hareketler ekranı ve 'Bu Hesaba Ata' / 'Bankaya Geçmiş Say' / 'Kart Borcuna Aktar' sonrası sayılar devirsizle aynı). Açılış satırı atanınca ne olur — nasıl bozulur listesinde.
2. 2b — ŞÜPHELİ ALACAK ≤K (D4a TUR 3 İş 7; TUR 4 §19-2): yeni yılda ≤K 'Al' / karşılık maddesi üretilmez; açık kısım 128 / 129 açılışı; devirde yazılan şüpheli açılış alanlarını BÜTÜN okuyucular okur (ilk yükleyici + SQL ikizi + defter); ≤K bastırması iki yükleyicide; devirli şüpheli senaryosu (128 / 129 + karşılık) devirli = devirsiz; 100 bin verideki bekleyen 120'deki −1.690,70, yeni-k-oncesi-madde 2, doubtful:balance / records / ledger:rule-diff kapanır.
3. BM-D4A4-1 (1) — FATURA ↔ EVRAK BAĞI (invoice:cheque): bağ listesi evrağın fatura bağını kapsar (açık kalem → devir kalemi; ≤K kapanmış → arşiv başvurusu); evrağın 'faturaya bağlı' düzenleme kilidi yeni yılda AYNEN; ekran metni 'Arşiv <yıl> · Fatura No …'; kilidin nedeni açık Türkçe. Ekran değişirse ekran görüntüsü + ders 57.
4. BM-D4A4-1 (2) — EVRAK TAHSİLATLARI 'bekleyen' (cheque:collections pending): K'de bankada tahsilde olan evrağın verilme kaydı yeni yıl dosyasında K+1'e taşınır, başlığı devir olayına bağlanır (Ana Defter'in türettiği tarihle aynı); arşivde AYNEN; tutar değişmez. 'K'de bankada tahsilde evrak' olan şirkette 'Devir Denetimi Tutmadı' artık bu sınıftan çıkmaz.
5. BM-D4A3-1 (5)'in göç gerektirmeyen TUR 5 maddeleri — S-D4B1-1, S-SUR7-1, S-DKDV-1 (yanıtları BM-SORU-1'de AYNEN), D4a TUR 3 İş 6, BM-D4A3-1 (4) devir test yardımcısı (programın kimlik kalıbı ya da programın devri; ölçüm şartı atlama kancası kalkar). Her biri için önce küçük senaryoda kırmızı test. Göç gerektiren çıkarsa DUR (yukarıda).
Her iş için ÖNCE küçük senaryoda kırmızı test (tabanda BEKLENEN NEDENLE kırmızı — iletisi okunur), sonra düzeltme, sonra 100 bin veride ölçüm.
KABUL (1–4): 100 bin veride sınıf tablosunda 102.00 / 108.00, 120 (Şüpheli B T11), yeni-k-oncesi-madde, doubtful:*, ledger:rule-diff, invoice:cheque, cheque:collections → 0 (iki TZ); takas başlatma reddi yok; yeni yılın Mutabakat'ında kalan yalnız 336.90 (D4a TUR 6) ve stok / 519'un −7,97'si (S-D4A4-1) — devir bunlar yüzünden 'Devir Denetimi Tutmadı' ile durursa programın cümlesi AYNEN rapora; ölçüm için takas şartı yalnız TANI amacıyla zorlanabilir (TUR 4'teki yöntem; kanca ürün koduna girmez). Tablo: değişmez / sınıf · taban · bu tur · kök neden.
6. KÂHİN KARŞILAŞTIRMASI (kâhin DEĞİŞMEZ): `npm run test:kahin-cari`, `npm run test:kahin-defter` ve devir sürücüsü (`test/bagimsiz/muhasebe-surucu/kos.mjs`, devirli senaryolar, iki TZ — TEST BÖLME) tabanda ve sende; fark satırları birebir mi, değişen her satırın nedeni (S-D4B2-1 / şüpheli / evrak kararlarına bağlı olanlar ayrı listede — kâhinin toplu bakımına girdi).
7. HIZ (ders 47, 52, 53 (a)): değişen HER yol 100 bin veride eski ↔ yeni (`flock -x {SP}/olcum.lock`; ölçümden hemen önce `cat /proc/loadavg` — 1 dk yük 2'nin üstündeyse o ölçüm GEÇERSİZ, rapora 'DOĞRULANMADI' + betik yolu yazılır, ana oturum ölçer; iki sıra — UTC'de eski önce, İstanbul'da yeni önce): ön izleme / kuru koşu / takaslı devir, yeni yılın Ana Defter / Mizan / Mutabakat'ı, değiştirdiğin her okuma / yazma yolu; "olay döngüsü en çok" ayrıca. Kötüleşen yol birleşmez — nedeni ve önerisi rapora.
8. MUTASYON: her düzeltilen kural için en az bir mutant (iki TZ; ayrı kopyada); yaşayan mutant = eksik test → test eklenir, yeniden koşulur.
9. TAM `npm test` (ders 41): bitişte BİR KEZ, DÖRT PARÇA (sıralı dosya listesinin dörtte biri her parça, `--test-concurrency=1`, her parça ≤ ~30 dk, UTC); her kırmızının tabanda da olup olmadığı ve nedeni tabloda.

## Kabul
Her iş: eski kodda (taban; ayrı SEYREK kopya — /dev/shm bellektir: `git worktree add --detach --no-checkout <yer> {TABAN}` → `git -C <yer> sparse-checkout set server client test tools package.json package-lock.json` → `git -C <yer> checkout` → `ln -s {ANA}/node_modules <yer>/node_modules`; yer `/dev/shm/d4a5-<kısa>/…`; iş bitince `git worktree remove --force <yer>`) BEKLENEN NEDENLE kırmızı, sende yeşil, iki TZ. Devirsiz dosyada hiçbir gözlenebilir sayı değişmez: değişen her okuma yolunun yanıtı 100 bin veride eski ↔ yeni bayt bayt (zaman alanları hariç) — D4a TUR 4 §4'ün yöntemi.
KESİNTİYE DAYANIKLILIK: her koşu parçası ≤ ~10–15 dk; her bitmiş parçanın ham çıktısı ve her kod adımı HEMEN commit edilip yedek dalına gönderilir; rapor taslağı adım adım.
BEKLEME (ders 50 — D4a TUR 4'te bir bekleme döngüsü bir çekirdeği boşuna tam kullandı): arka plan koşusunu `sleep` / `while` döngüsüyle YOKLAMA; koşuyu arka planda başlat, bitiş bildirimini bekle ya da ön planda süre sınırıyla koş.

{KURALLAR_KULLANICI}
{kurallar('d4a5', taban=TABAN)}
{rapor()}
Rapora AYRICA: 100 BİN SINIF TABLOSU (değişmez / sınıf · taban · bu tur · kök neden); devirsiz eşdeğerlik tablosu (okuma yolu · eski = yeni); TAM TEST parça tablosu (parça · geçti / toplam · kırmızılar · tabanda da mı); DEVİR NEDEN DURDU (eklenen / değişen / kaldırılan her neden — programın cümlesiyle AYNEN); 'D4a TUR 6'YA' listesi (yetişmeyen maddeler dahil); D4c TUR 2 ile D4a TUR 6'nın sırası için önerin (gerekçeli — karar baş mimarda).
"""

if __name__ == '__main__':
    yol = ANA + '/' + DEVAM + '/d4a5-istem.txt'
    open(yol, 'w', encoding='utf-8').write(D4A5)
    print('yazıldı', yol, len(D4A5))
