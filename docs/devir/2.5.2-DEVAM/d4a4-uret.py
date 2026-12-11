#!/usr/bin/env python3
# 2.5.2 D4a TUR 4 görev metni — DEVİR YERİ'nin yedinci işi: D4a TUR 3'ün raporu geldi (03.12 ~09:00 UTC) → D4a TUR 4
# (D4a TUR 2'nin ana oturum tam testinde çıkan 8 kırmızısı + 100 bin satırlık gerçekçi veride takaslı devrin geçmesi, sınıf sınıf).
# Kararlar iş listesinden AYNEN (d4a3-uret.py'nin çekim bölümü AYNEN + BM-D4A2-AK-2 (ekleriyle), BM-D4A3-1, S-D4B2-1) + D4a TUR 3 raporunun §7a / §9 / §11 / §13 / §17 / §18'i.
# Ana oturum, 03.12.2026. Çalıştır: python3 -I docs/devir/2.5.2-DEVAM/d4a4-uret.py   (ÖNCE: etiket t252-d4a4-taban = t252-d4a3-uc; iş listesi D'de BM-D4A3-1)
import subprocess
ANA = '/home/user/ofis---y-netimi'
_d4a3 = open(ANA + '/docs/devir/2.5.2-DEVAM/d4a3-uret.py', encoding='utf-8').read()
_son = "TABAN = 't252-d4a3-taban'"
assert _d4a3.count(_son) == 1, 'd4a3 çekim bölümü bulunamadı'
exec(_d4a3[:_d4a3.index(_son)])  # ortak.py + 2.5.1 çekimleri (ZINCIR, NEDEN …) + KARARLAR_D4A2, BM_SORU1, BM_D4A2_1, RAPOR_13_19, soru, satir, parca, IS2

BM_D4A2_AK2 = satir("BM-D4A2-AK-2 (D4a TUR 2 AKIŞ", IS2)
BM_D4A3_1 = satir('BM-D4A3-1 (D4a TUR 3 raporu', IS2)
SORU_D4B2 = soru('S-D4B2-1', 'hesabı atanmamış 102.00 / 108.00 bakiyesinin devri — plan / ön denetim / devir uygulayıcısı; Devir Raporu')
assert 'YANITLANDI' in satir('- S-D4B2-1 (', IS2), 'S-D4B2-1 yanıtlanmamış görünüyor'

_r = subprocess.run(['git', '-C', ANA, 'show', 't252-d4a3-uc:docs/devir/2.5.2-DEVAM/d4a3-rapor.md'], capture_output=True, text=True)
assert _r.returncode == 0, 'd4a3 raporu okunamadı'
_rap = _r.stdout
def _bolum(bas, son):
    a = _rap.index(bas); b = _rap.index(son, a)
    return _rap[a:b].strip()
R3_100K = _bolum('100 BİN VERİDE KURU KOŞUNUN DEĞİŞMEZLERİ', '## 8. ')
R3_9_11 = _bolum('## 9. Yapılmayan işler', '## 12. ')
R3_13 = _bolum('## 13. DOĞRULANMADI', '## 14. ')
R3_17_18 = _bolum('## 17. DEVİR NEDEN DURDU', '## 19. ')

TABAN = 't252-d4a4-taban'
_uc = subprocess.run(['git', '-C', ANA, 'rev-parse', '--short=9', TABAN], capture_output=True, text=True)
assert _uc.returncode == 0, 'etiket yok: ' + TABAN
UC = _uc.stdout.strip()

D4A4 = f"""Sen DestekOfis projesinde 2.5.2'nin D4a TUR 4 kod ajanısın (DEVİR YERİ — kullanıcı 02.12.2026: "devir işine hep bir ajan çalışacak şekilde yapalım"; devir: D4a TUR 2'nin gerilemelerinin düzeltilmesi ve gerçekçi büyük veride takaslı devrin geçmesi; PARA / DEFTER ÇEKİRDEĞİ; eforun high). Senin TABANIN = D4a TUR 3'ün yedek dalı ucu (D4a TUR 2 + D4a TUR 3 + birleşim (f) kodu; çalışma dalının kodu bunun içinde — fark yalnız belge). D4a TUR 2 + D4a TUR 3 + SENİN TURUN çalışma dalına BİRLİKTE girer (BM-D4A2-AK-2): ana oturumun D4a TUR 2 tam testinde çıkan 8 kırmızı sen düzeltene kadar hiçbiri birleşmez. Ana oturum D4a TUR 3'ün yeniden koşusunu ayrı ağaçta yapıyor; bulgusu sonraki tura girer (sana GÖNDERİLMEZ — ders 46).

{hazirlik(taban=TABAN, taban_ne=f"t252-d4a3-uc = {UC} (D4a TUR 3'ün yedek dalı ucu; DEVİR YERİ kuralı: 'öncekinin dal ucu')")}
3. Sonra oku: `{DEVAM}/d4a3-rapor.md` (TAMAMI — özellikle §0, §6, §7 / §7a, §9–§18) ve `{DEVAM}/d4a3-tasarim.md`, `{DEVAM}/d4a2-rapor.md` (§1, §3, §10–§22) ve `{DEVAM}/d4a2-tasarim.md`; D4a TUR 2'nin değiştirdiği dosyalar: `git diff --stat t252-d4a2-taban t252-d4a2-uc -- server` (8 kırmızının kaynağı bu farkta); D4a TUR 3'ün ölçüm betiği `docs/kanit/2026-12-03/d4a3/olc-devir.mjs.txt` (100 bin veride ön izleme → kuru koşu → takas; OKU, kendi kopyanla çalıştır). KOD: `server/lib/integrity.mjs`, `server/lib/doubtful-gl.mjs`, `server/lib/bank/doubtful.mjs`, `server/lib/devir/*.mjs`, `server/lib/ledger-opening.mjs`, `server/routes/ledger.mjs`, defter türetmesi ve donmuş defterin iş parçacığı yolu (`git grep -n "analysisWorker\\|runPending" server` ile bul), `server/lib/obligation-queue.mjs` (yalnız oku; değişiklik gerekirse dar ve gerekçeli).

## DOSYA SINIRI
YAZAR: D4a TUR 2'nin eklediği devir satırı korumaları ve defter türetmesindeki devir okumaları (yukarıdaki farkın dosyaları); donmuş defterin iş parçacığı yolu; `server/lib/integrity.mjs` (YALNIZ fatura kapama bağı ve mahsup fişleri denetimi — BM-D4A3-1 (1)); `server/lib/doubtful-gl.mjs` + `server/lib/bank/doubtful.mjs` (şüpheli ≤K); `server/lib/devir/*.mjs` (plan, ön denetim, uygulayıcı, takas — Geri Al / Devri Yenile HARİÇ); defter kaynak izi / devir damgası listeleri (gerekçeli); testler (`test/**`, `test/bagimsiz/**` HARİÇ).
GÖÇ: bu turda göç YAZILMAZ (BM-6 ve KDV Özeti detayının göçleri D4a TUR 5'te — BM-D4A3-1 (2)(3)). Bir sınıfın düzeltmesi göç gerektirirse O SINIF için DUR → raporda 'BAŞ MİMAR KARARI GEREKİYOR' (kural + gerekçe + önerilen tablo / sütun).
BU TURDA DEĞİŞTİRİLMEZ (yalnız OKU): Devri Geri Al / Devri Yenile (D4c TUR 2); Dönem Kilidi'nin kilit uçları ve kilit kartı yanıtı (`server/routes/ledger.mjs`'in kilit kısmı — KİLİT TUR 4a ana oturumda ayrı birleşiyor; çakışma çözümü hazır, dokunursan çözüm bozulur); Cari Listesi / Grup Özeti / Rapor Merkezi (`server/routes/accounts.mjs` list / groupSummary, `server/lib/account-groups.mjs`, Rapor Merkezi dosyaları — ÇALIŞAN ÖBÜR AJAN BKT-2 orada); istemci ekranları (DEVİR NEDEN DURDU cümlesi dışında gerekmez).
TEK BORÇ SIRASI ZİNCİRİ (KULLANICI KARARIYLA KURULDU, AYNEN): {ZINCIR}
ZİNCİRİN SONRAKİ HALKASI: Ödeme Hatırlatma kod turu ve KİLİT TUR 4b, D4a'nın ANA DALA girmiş hâlinden başlar — değişikliklerin DAR ve gerekçeli olsun; devirsiz dosyada hiçbir sayı değişmez (eşdeğerlik testiyle gösterilir).

## Kararlar (AYNEN)
D4a TUR 2'NİN ANA OTURUM TAM TESTİ — 8 KIRMIZI (2.5.2 iş listesi D, BAŞ MİMAR KARARI, ekleriyle AYNEN): {BM_D4A2_AK2}
D4a TUR 3 RAPORUNUN BAŞ MİMAR KARARLARI VE TUR BÖLÜMÜ (2.5.2 iş listesi D, AYNEN): {BM_D4A3_1}
{SORU_D4B2}
D4a TUR 2'NİN KARAR BLOĞU (D4a TUR 2 ve TUR 3'ün görev metinlerinde de AYNEN; tek borç sırası / defter rotası / 519 / şüpheli kuralları buradan):
{KARARLAR_D4A2}
D4a TUR 2 RAPORUNUN BAŞ MİMAR KARARLARI (2.5.2, AYNEN): {BM_D4A2_1}
YANITLANAN DÖRT SORU — KULLANICI KARARI (2.5.2 BM-SORU-1, AYNEN; bu turda YALNIZ S-D4B2-1 kodlanır, öbür üçü D4a TUR 5'te — BM-D4A3-1 (5)): {BM_SORU1}
S-D4A2-1 (KDV mahsubu yapılmamış ay devri durdurur — kullanıcı kararı A): D4c TUR 2'de kodlanır; bu turda ön denetime DOKUNMA (yalnız kendi sınıfların için gerekeni).
{K3_D4A3}
DEVİR NEDEN DURDU: yukarıdaki karar bloğundaki kullanıcı kararı bu turda eklediğin / değiştirdiğin / kaldırdığın HER durma nedeni için geçerli.

D4a TUR 3 RAPORU — 100 BİN VERİNİN KURU KOŞUSU (AYNEN):
{R3_100K}

D4a TUR 3 RAPORU — YAPILMAYANLAR VE BAŞ MİMAR KARARI GEREKENLER (AYNEN; kararları BM-D4A3-1 verdi):
{R3_9_11}

{R3_13}

{R3_17_18}

## İşler (SIRA ÖNEMLİ: 0 → 1 → 2; zaman yetmezse 2'nin kalan sınıfları D4a TUR 5'e yazılır, ama 1 ve kanıtı MUTLAKA biter)
0. İLK İŞ — YENİDEN ÜRET + NASIL BOZULUR + KISA TASARIM (koddan ÖNCE, commit; `{DEVAM}/d4a4-tasarim.md`): (a) 8 kırmızıyı TABANINDA iki TZ'de yeniden üret (dosyalar BM-D4A2-AK-2'de adıyla: banka kapı süzgeci sorgu planı testi, defter kaynak izi testi, devir damgası kaynak testi, donmuş defter bellek testi B3 / B4) ve her birinin iletisini oku; (b) 100 bin veride kuru koşunun sınıf tablosunu TABANINDA yeniden çıkar (D4a TUR 3 yöntemi: ana oturumun temiz verisi `{SP}/ana-kabul/temiz-100k` — OKUNUR, YAZILMAZ; kopyası kendi benzersiz klasöründe; taslak faturalar programın KENDİ API'siyle silinir; ileti 300 karakterde KESİLMEZ — tam okunur); (c) her kırmızı / sınıf için kök neden (yer: dosya / işlev / sorgu), düzeltme, devirsiz dosyada davranışın neden DEĞİŞMEDİĞİ, nasıl bozulur listesi (sıra değiştir, ad / kod değiştir, sil + aynı adla yeniden aç, eski sürümden gelen veri, yarıda kesilme, iş parçacığı ↔ canlı).
1. D4a TUR 2'NİN 8 KIRMIZISI (BM-D4A2-AK-2 (a)–(e)): (a) + (d) devir satırı sorguları devirsiz dosyada BÜTÜN dizini taramaz ve belleğe toptan okuma yolundan geçmez (Ç3 kuralı: satır satır; devir izi yoksa sorgu hiç koşmayabilir — ama devirli dosyada sonuç aynı); (b) yeni devir sütunları kilit izinde ya da gerekçeli istisna listesinde; (c) Dönem Kilidi'nin donmuş defteri İŞ PARÇACIĞI kipinde canlı türetmeyle BİREBİR (2.4.9 verisinde 500 / 519 ve fazladan Kasa satırı — kök neden: iş parçacığının D4a TUR 2'nin yeni durumunu görmemesi mi, başka mı — okunarak yazılır); (e) KDV devir açılışı tablosu damgada sayılır ya da gerekçesi yazılır. KABUL: her biri tabanında BEKLENEN NEDENLE kırmızı, sende yeşil, iki TZ; (c) için ayrıca 2.4.9 + 2.5.1 verisinde (programın gerçek eski sürüm verisi — `test/guvenilirlik/surumler.mjs` fikstürleri) iş parçacığı ↔ canlı birebir, iki TZ, devirli VE devirsiz dosyada; (a) için sorgu planı testinin kendisi + 100 bin veride bu yazımların süresi eski ↔ yeni.
2. 100 BİN VERİDE TAKASLI DEVİR — SINIF SINIF (BM-D4A3-1 (5)); her sınıf için ÖNCE küçük senaryoda kırmızı test (eski kodda beklenen nedenle kırmızı), sonra düzeltme, sonra 100 bin veride ölçüm:
   2a. S-D4B2-1 = A (atanmamış 102.00 / 108.00 → yeni yılda AYNI atanmamış alt hesaba K+1 açılış, karşı 519; devir durmaz; Devir Raporu'nda görünür; devirli = devirsiz).
   2b. ŞÜPHELİ ALACAK ≤K (D4a TUR 3 İş 7 — §9'da ölçüldü): devirde yazılan şüpheli açılış alanlarını okuyucular (ilk yükleyici + SQL ikizi + defter) okur; ≤K bastırması iki yükleyicide; devirli şüpheli senaryosu (128 / 129 + karşılık) devirli = devirsiz; 100 bin verideki doubtful:* / ≤K `doubtful-take:` maddeleri / ledger:rule-diff 1.690,70 / bekleyen 120'deki −1.690,70 kapanır.
   2c. 'BEKLEYEN' SINIFI (BM-D4A3-1 (1) = A): tutarlılık denetiminin fatura kapama bağı ve mahsup fişleri denetimi devir kalemi hedefini tanır ve BM-T4-1'in yeniden uygulanmayan mahsubunu saymaz; devirsiz dosyada denetimin sonucu DEĞİŞMEZ (eşdeğerlik testi — eski kodla, devirsiz fikstürlerde birebir); sınıf boşalınca takas şartından KALDIRILIR (kaldırılamıyorsa nedeni + kalan farklar tasarım notunda).
   2d. KALAN SINIFLAR: 336.90, stok açılışı (stock:opening), fatura ↔ çek (invoice:cheque), çek tahsilatları (cheque:collections), 519'un −7,97'si — her biri için ÖNCE kök neden (küçük senaryoda yeniden üretim); kök neden bir para / kapama / stok değeri KURALI ayrışmasıysa KODLAMA → 'KULLANICIYA SORULMALI' (iki seçenek + öneri + her okumada hangi sayı ne olur; uç durumsa üçüncü seçenek 'uç durum böyle kalsın'); program hatasıysa düzelt.
   KABUL (2): 100 bin veride kuru koşunun BÜTÜN değişmezleri yeşil, takaslı devir UYGULANIR (409 yok), yeni yılda Mutabakat yeşil, iki TZ; tablo: değişmez / sınıf · taban · bu tur. Takas reddedilmeye devam ederse programın KENDİ cümlesi (DEVİR NEDEN DURDU) AYNEN rapora.
3. KÂHİN KARŞILAŞTIRMASI (kâhin DEĞİŞMEZ): `npm run test:kahin-cari`, `npm run test:kahin-defter` ve devir sürücüsü (`test/bagimsiz/muhasebe-surucu/kos.mjs`, devirli senaryolar, iki TZ — TEST BÖLME) tabanda ve sende; fark satırları birebir mi, değişen her satırın nedeni (S-D4B2-1 / şüpheli kararına bağlı olanlar ayrı listede — kâhinin toplu bakımına girdi).
4. HIZ (ders 47, 52, 53 (a)): değişen HER yol 100 bin veride eski ↔ yeni (`flock -x {SP}/olcum.lock`, tur başı yük ≤ 2, iki sıra — UTC'de eski önce, İstanbul'da yeni önce): banka kapı yazımları ((a)'nın dört yazımı), Ana Defter / Mizan / Mutabakat / Dönem Kilidi'nin donmuş defter yazımı (iş parçacığı kipi), ön izleme / kuru koşu / takaslı devir; "olay döngüsü en çok" ayrıca. Kötüleşen yol birleşmez — nedeni ve önerisi rapora.
5. MUTASYON: her düzeltilen kural için en az bir mutant (iki TZ; ayrı kopyada); yaşayan mutant = eksik test → test eklenir, yeniden koşulur.
6. TAM `npm test` (ders 41 — D4a TUR 2'nin 8 kırmızısı tam test koşulmadığı için birleşimde çıktı): bitişte BİR KEZ, DÖRT PARÇA (sıralı dosya listesinin dörtte biri her parça, `--test-concurrency=1`, her parça ≤ ~30 dk, UTC); her kırmızının tabanda da olup olmadığı (taban parçası yalnız kırmızı dosyalar için) ve nedeni tabloda.

## Kabul
Her iş: eski kodda (taban; ayrı SEYREK kopya — /dev/shm bellektir: `git worktree add --detach --no-checkout <yer> {TABAN}` → `git -C <yer> sparse-checkout set server client test tools package.json package-lock.json` → `git -C <yer> checkout` → `ln -s {ANA}/node_modules <yer>/node_modules`; iş bitince `git worktree remove --force <yer>`) BEKLENEN NEDENLE kırmızı, sende yeşil, iki TZ. Devirsiz dosyada hiçbir gözlenebilir sayı değişmez: değişen her okuma yolunun yanıtı 100 bin veride eski ↔ yeni bayt bayt (zaman alanları hariç) — D4a TUR 3 §7'nin yöntemi.
KESİNTİYE DAYANIKLILIK (03.12 sabahı kapsayıcı 25 dakikada iki kez yenilendi): her koşu parçası ≤ ~10–15 dk; her bitmiş parçanın ham çıktısı ve her kod adımı HEMEN commit edilip yedek dalına gönderilir; rapor taslağı adım adım.

{KURALLAR_KULLANICI}
{kurallar('d4a4', taban=TABAN)}
{rapor()}
Rapora AYRICA: 8 KIRMIZI TABLOSU (test · kök neden · düzeltme · tabanda kırmızı nedeni · sende yeşil · iki TZ); 100 BİN SINIF TABLOSU (değişmez / sınıf · taban · bu tur · kök neden); devirsiz eşdeğerlik tablosu (okuma yolu · eski = yeni); TAM TEST parça tablosu (parça · geçti / toplam · kırmızılar · tabanda da mı); DEVİR NEDEN DURDU (eklenen / değişen / kaldırılan her neden — programın cümlesiyle AYNEN); 'D4a TUR 5'E' listesi (yetişmeyen sınıflar dahil).
"""

if __name__ == '__main__':
    yol = ANA + '/' + DEVAM + '/d4a4-istem.txt'
    open(yol, 'w', encoding='utf-8').write(D4A4)
    print('yazıldı', yol, len(D4A4))
