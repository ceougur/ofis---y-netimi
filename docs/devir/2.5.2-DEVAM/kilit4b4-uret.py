#!/usr/bin/env python3
# 2.5.2 KİLİT TUR 4b-4 görev metni — ana oturum yeniden koşusunda yakalanan mutabakat yıl dönümü kırmızısı (BM-MZ4B3-1) + S-K4B3-2 = B kodu (BM-SORU-17).
# Kararlar 2.5.2 iş listesinden AYNEN çekilir. Ana oturum, 05.12.2026.
# Çalıştır: python3 -I docs/devir/2.5.2-DEVAM/kilit4b4-uret.py   (TABAN: t252-k4b4-taban = t252-snm4b3 = fddd92c56 — çalışma dalı + KİLİT 4b-3 + D4c TUR 2 + HIZ H1 + KC-36 sınama birleşimi)
import subprocess
ANA = '/home/user/ofis---y-netimi'
exec(open(ANA + '/docs/devir/2.5.2-DEVAM/ortak.py', encoding='utf-8').read())
IS2 = open(ANA + '/docs/2.5.2-IS-LISTESI.md', encoding='utf-8').read()

def satir(anahtar, metin=IS2):
    i = metin.find(anahtar); assert i >= 0, anahtar
    assert metin.find(anahtar, i + 1) < 0, 'tekil değil: ' + anahtar
    b = metin.rfind('\n', 0, i) + 1; e = metin.find('\n', i)
    return metin[b:e].strip()

for _e in ('t252-k4b4-taban', 't252-k4b3-taban', 't252-k4b3-uc', 't252-d4c2-uc'):
    assert subprocess.run(['git', '-C', ANA, 'rev-parse', '--verify', '-q', _e], capture_output=True).returncode == 0, 'etiket yok: ' + _e

Q_K4B32 = satir('- S-K4B3-2 (SORULACAK')
Q_K4B31 = satir('- S-K4B3-1 (SORULACAK')
Q_KS352 = satir('- S-KS35-2 (SORULACAK')
Q_KLDK2 = satir('- S-KLDK-2 (SORULACAK')
Q_K4B23 = satir('- S-K4B2-3 (SORULACAK')
K_KS35 = satir('S-KS35 (kullanıcı AYNEN: "ÖNERİLERİNİ UYGULA"')
BMSORU17 = satir('— BM-SORU-17 (kullanıcı AYNEN')
BMMZ = satir('BM-MZ4B3-1 (ana oturum')
BMK4B31 = satir('BM-K4B3-1 (KİLİT 4b-3 RAPORU')
BMK4A2 = satir('BM-K4A-2 (KİLİT 4a AKIŞ')

TABAN = 't252-k4b4-taban'
AD = 'kilit4b4'
KILIT4B4 = f"""Sen DestekOfis projesinde 2.5.2'nin KİLİT TUR 4b-4 kod ajanısın (TEK BORÇ SIRASI, DÖNEM KİLİDİ, İADE ↔ TAKSİT KARTI — para çekirdeği; eforun high). İki işin var: (A) ana oturumun yeniden koşusunda yakalanan KIRMIZI — `test/mutabakat-yil-donumu.test.mjs` iki tohumda (39, 29) düşüyor ve kaynağı KİLİT 4b-3'ün iade ↔ kart kuralı (aşağıda BM-MZ4B3-1, AYNEN); (B) kullanıcının S-K4B3-2 = B yanıtının kodu (kural YALNIZ iade kilit VARKEN yazıldıysa uygulanır). Bu turun sonunda KİLİT 4b-3 + 4b-4 BİRLİKTE yeşil ve birleşmeye hazır olmalı (tam testi ana oturum koşar — ders 41). Temiz bağlamla YALNIZ bu işi yaparsın (ders 46). Kullanıcı şu an 2.5.1'i kullanıyor (kullanıcı 04.12.2026, AYNEN: "2.5.1 son sürüm"): değişen her kural 2.5.1'in GERÇEK koduyla üretilmiş veride de denenir — eski ↔ yeni sayılar raporun en başına.

KULLANIM (kullanıcının haftalık kullanım hakkı — S-252-HIZ-1 = A): gereksiz okuma / koşu yok; belgeleri yalnız işine gereken bölümüyle oku; her bitmiş adımı hemen commit edip yedek dalına gönder.

{hazirlik(kod=False, taban=TABAN, taban_ne="t252-snm4b3 = fddd92c56: çalışma dalı + KİLİT 4b-3 ucu fa2172cd2 + D4c TUR 2 ucu 90ff61890 + HIZ H1 ucu a00fc426a + KC-36 ucu 8a8592ef6 sınama birleşimi — çakışmasız; ÇALIŞMA DALINDA DEĞİL")} Kâhin MODEL dosyaları OKUNMAZ; `test/bagimsiz/**` YAZILMAZ.
3. Sonra oku (yalnız gereken bölümler): `docs/devir/2.5.2-DEVAM/kilit4b3-rapor.md` (önceki turun raporu — BM 2: kart hedefi ve işaret; NASIL BOZULUR #17; sonda kanıtı `docs/kanit/2026-12-05/kilit4b3-sonda17.txt`) ve `kilit4b3-tasarim.md`; `test/mutabakat-yil-donumu.test.mjs` başındaki açıklama (sahte saat 22.01.2027, çizelge 15.12.2026 → 22.01.2027, iki dönem kilidi); mutabakat motoru `test/mutabakat/` (motor ve fatura modeli — İADE ↔ TAKSİT KARTI ve DÖNEM KİLİDİ bölümleri).
4. Ana oturumun ham çıktısı (yeniden üretim, UTC): `{SP}/ana-snm/cikti/tam-p06.out` (tam test parçası 06; kırmızının tam iletisi) ve `{SP}/ana-snm/cikti/mzyil-*.out` (aynı dosya — sınama ağacı ve k4b3 ucu KIRMIZI, k4b3 tabanı / d4c2 ucu / d4c2 tabanı YEŞİL). OKUNUR, YAZILMAZ.

## DOSYA SINIRI
YAZABİLİRSİN: `server/routes/invoices.mjs` YALNIZ iade ↔ kart yolu (ownTarget / ownCard / retarget / lockKeptReturns / lockKeptAmount / bondLockNow ve iade yazma yolunda işaretin yazıldığı yer); `server/lib/obligation-queue.mjs` ve `server/lib/obligation-input.mjs` (yalnız gerekiyorsa; `withDevir` sarmalının KENDİSİ değişmeden); `test/mutabakat/**` (motorun modeli — YALNIZ aşağıdaki MODEL KURALI'yla); yeni / değişen testler `test/kilit4b4-*.test.mjs`, `test/kilit4b3-*.test.mjs`, `test/mutabakat-yil-donumu.test.mjs` (tohum / ön koşul açıklaması dahil; tohum DEĞİŞTİRİLMEZ — aşağıda), `test/kilit-mutasyon-251.mjs`; e2e `test/e2e/senaryo-kilit4b3-252.mjs` (gerekirse); belgeler `docs/devir/2.5.2-DEVAM/kilit4b4-*`, `docs/kanit/2026-12-05/kilit4b4-*`.
YAZAMAZSIN: `server/lib/devir/**`, `server/routes/devir*`, `server/lib/insight/receivable-aging*` (D4c TUR 3 çalışıyor — yedek dalı claude/ajan-252-d4c3; kopyaları `/dev/shm/d4c3-*`); `client/**` (D5 TUR 2 çalışıyor — yedek dalı claude/ajan-252-d5t2; kopyaları `/dev/shm/d5t2-*`); iki kâhinin ve muhasebe kâhininin her dosyası (`test/bagimsiz/**`); `.github/**`, `tools/**`, kılavuz. Başka ajanın kopyasına / dalına dokunma (ders 25, 36).
DOSYA SINIRI DIŞINDA KALIRSA KODLAMA: bir iş YAZAMAZSIN dosyalarından birine dokunmadan yapılamıyorsa DUR — 'BAŞ MİMAR KARARI GEREKİYOR' (neden, hangi satır, en küçük değişiklik önerisi + öneri yaması ve öneri testi kanıta); öbür işlere geç.
BİTİŞTE KURU BİRLEŞİM (ZORUNLU, rapora): `git fetch origin claude/epic-thompson-w0lc2l claude/ajan-252-d4c3 claude/ajan-252-d5t2` ile çekilen GÜNCEL uçlar için `git merge-tree --write-tree HEAD <uç>` — ÇAKIŞMASIZ; çakışma varsa senin tarafını daralt ve rapora yaz.

## Kararlar (AYNEN)
ANA OTURUMUN BULGUSU VE KARARI (2.5.2 D BM-MZ4B3-1, AYNEN — bu turun dayanağı): {BMMZ}
KULLANICI KARARI (2.5.2 D BM-SORU-17, AYNEN — (2)'deki 'D4a TUR 14' BM-MZ4B3-1 ile KİLİT 4b-4'e TAŞINDI): {BMSORU17}
S-K4B3-2 (2.5.2 C, AYNEN — soru, seçenekler, yanıt): {Q_K4B32}
S-K4B3-1 (2.5.2 C, AYNEN — yanıt C: bu turda GÖSTERİM DEĞİŞMEZ; yalnız bilgi): {Q_K4B31}
S-KS35-2 (2.5.2 C, AYNEN): {Q_KS352}
S-KLDK-2 (2.5.2 C, AYNEN): {Q_KLDK2}
S-K4B2-3 (2.5.2 C, AYNEN): {Q_K4B23}
KULLANICI KARARI (2.5.2 D S-KS35, AYNEN): {K_KS35}
2.5.1 VERİSİ (2.5.2 D BM-K4A-2, AYNEN): {BMK4A2}
ÖNCEKİ TURUN RAPORUNUN OKUMASI (2.5.2 D BM-K4B3-1, AYNEN): {BMK4B31}

## MODEL KURALI (ders 5, 40 — mutabakat motorunun modeli programa UYDURULMAZ)
Motorun modeli yalnız YUKARIDAKİ KARAR METİNLERİNDEN güncellenebilir: modele eklenen her satırın yorumunda dayandığı kararın kimliği ve cümlesi (AYNEN) durur; programın kodundan formül / koşul kopyalanmaz. Model güncellemesinin dişi (ders 7): güncellenmiş model 4b-3 TABANINDA (t252-k4b3-taban — kural yok) BEKLENEN NEDENLE kırmızı (iade kartı küçültmüş; model küçültmemiş), yeni kodda yeşil. Karar metni bir durumu iki okumaya açık bırakıyorsa model YAZILMAZ — 'KULLANICIYA SORULMALI' (iki seçenek + öneri; uç durumsa üçüncü seçenek 'Uç durum böyle kalsın (BİLİNEN SINIR)'; yaygın programlarda nasıl — belgesiyle okunmadıysa 'okunmadı').

## İşler
0. NASIL BOZULUR listesi + kısa tasarım notu (koddan ÖNCE, commit; `{DEVAM}/kilit4b4-tasarim.md`): (a) tohum 39 ve 29'daki kırmızının OLAY SIRASI — iki dönem kilidinin konduğu işlemler, faturanın (17.12.2026) ve bağlı iadenin (21.12) yazıldığı işlemler, kartın açıldığı / tahsilatın girildiği işlemler, ilk ayrışan işlem (motorun 'işlem 320 (satis, 2027-01-04)' satırından GERİYE) — koddan VE programı çalıştırarak, sayılarla; (b) her ayrışan kartta programın sayısı ↔ modelin sayısı ↔ karar metninin söylediği sayı (üçü yan yana); (c) S-K4B3-2 = B'nin 'kilit VARKEN yazıldı' ölçüsü: iadenin yazıldığı ANDAKİ kilit (iadenin tarihi değil; sonradan konan / kaldırılan / öne çekilen kilit; aynı gün; iade Düzenle'de ilk yazılış mı son düzenleme mi — karar metni susuyorsa KULLANICIYA SORULMALI, kodlanmaz) ve 2.5.1 verisindeki işaretsiz iade (S-K4B2-3 = A — değişmez).
1. MZ — KÖK NEDEN VE ÇÖZÜM (MUTLAKA; yayın kapısı): 0'daki üçlüye göre: (i) program karar metniyle uyumlu, model eski → MODEL KURALI'yla model güncellenir; (ii) program karar metnine aykırı → program düzeltilir (kart hedefi / işaret / yeniden hesap yolu), model DEĞİŞMEZ; (iii) ikisi birlikte → ikisi ayrı ayrı gerekçeli; (iv) karar metni susuyor → DUR, KULLANICIYA SORULMALI. Kabul: `test/mutabakat-yil-donumu.test.mjs` iki tohumda iki TZ YEŞİL ve testin kendi ön koşul denetimi (yıl dönümü sayaçları, iki yılın serileri — ders 20) GEÇER; TOHUM DEĞİŞTİRİLMEZ (tohum değiştirmek kırmızıyı saklar — ders 20; ön koşul kaybolursa nedeniyle rapora, karar ana oturumda); `test/mutabakat-cekirdek.test.mjs` ve bütün `test/mutabakat*` dosyaları iki TZ yeşil; aynı kırmızıyı yakalayan KÜÇÜK ve deterministik bir kabul testi (`test/kilit4b4-*.test.mjs`) — olay sırasını yeniden kurar, ayırt edici veriyle (ders 59: 'hangi yanlış kod bu testi geçerdi?' yazılı yanıtla), tabanda (t252-k4b3-taban) ve 4b-3 ucunda (t252-k4b3-uc) nasıl davrandığı rapora.
2. S-K4B3-2 = B (MUTLAKA): kilitten sonraki iadenin kilitli faturanın kartını küçültmeme kuralı YALNIZ iade kilit VARKEN yazıldıysa (yazıldığı anda iadenin günü için geçerli kilit ve asıl fatura ≤ o kilit) uygulanır; kilitsizken yazılan iade (sonradan kilit konsa da) eskisi gibi kartı küçültür; sonradan kart tahsilatı düzenlenince ya da iade düzenlenince yeniden hesap AYNI ölçüyü kullanır (NASIL BOZULUR #17: 01.02'de 300 + 01.04'te 600 iki taksitli 900 kart ve geri gelmeyen 01.03 taksiti ORTADAN KALKAR — kart tabandaki gibi 600 kalır; kanıt kilit4b3-sonda17.txt'nin yeni hâli). Şema DEĞİŞMEZ (işaret ödeme alanında — 4b-3'ün yolu); 2.5.1 verisi (işaretsiz) DEĞİŞMEZ. Kabul testleri iki yön (satış iadesi / alış iadesi — kod alış iadesine dokunmuyorsa testte 'değişmez' diye sabitlenir), iki TZ, devirli ve devirsiz, iade Düzenle / İptal, kilit kaldırma / öne çekme.
3. ÖBÜR YENİDEN KOŞU SONUÇLARI: ana oturumun tam testinde başka kırmızı YOK (parça 00–05 ve 07–08 yeşil; 09 yeşil — 10 parçada 7.355 testin 7.353'ü geçti, düşen yalnız İş 1'deki iki; kâhin İstanbul koşusu sürüyor — sonuç sonradan gelirse ana oturum ayrıca bildirir, ÇALIŞAN AJANA KAPSAM EKLENMEZ — ders 46).
4. MUTASYON (`test/kilit-mutasyon-251.mjs`): yeni mutantlar — işareti 'yazıldığı andaki kilit' yerine 'güncel kilit'le yaz, işareti kilitsizken de yaz, yeniden hesapta işareti yok say, modeli (MZ) karar dışı bir dalla değiştir (testin yakaladığı gösterilir) — her biri YAKALANIR (kırmızı sayısı + neden); 4b-3'ün mutantları da yeniden koşulur.
5. KOMŞULAR (ders 10; `git grep` ile, tahminle değil): ownTarget / ownCard / retarget / lockKeptReturns'ü çağıran her yol (iade kaydı / düzenleme / iptal, kart tahsilatı kaydı / düzenleme / silme, Mahsup Et, taksit kartı, Faturalar listesi, Vade Takip, takvim, zil, gecikmiş, Alacak Yaşlandırma) + BÜTÜN `test/mutabakat*` + `test/guvenilirlik*` (kısa varsayılanla) + 4b-3'ün komşu listesi (kilit4b3-rapor.md) iki TZ. DERS: 4b-3'ün komşu listesinde mutabakat testleri YOKTU — kırmızı ancak ana oturumun tam testinde göründü; kart / iade kuralına dokunan her turda mutabakat testleri komşudur (rapora 'ders adayı' diye yaz).
6. YAPIM AŞAMASI LİSTESİ (CLAUDE.md YAPIM AŞAMASI LİSTESİ KURALI): `--yapim-asamasi-yaz` ile yeniden üretilir, ESKİ listeyle farkı (yeni / kapanan / değeri değişen / paketi değişen); AYRIŞTIRILMADI 0.
7. KÂHİN ↔ PROGRAM (birleşimden önce ana oturum da koşar): `npm run test:kahin-cari` ve `npm run test:kahin-defter` iki TZ; muhasebe sürücüsü senaryo grubuyla İKİ parçaya bölünerek; yeni fark PROGRAM BULGUSU ya da KÂHİN ŞÜPHESİ diye ayrıştırılır (ders 6) — kâhin değişmez.
8. TAM TEST (ders 41): ANA OTURUM koşar (ortak kurallardaki 'Tam npm test YOK' AYNEN — sen yalnız 5'teki komşuları ve değişen alanın testlerini koşarsın); rapora ana oturumun yeniden koşacağı komut listesini yaz.
9. HIZ (ders 47, 53 (a)): değişen her yol — iade kaydı / düzenlemesi, kart tahsilatı düzenlemesi, Açık Faturalar, taksit kartı, devir ön izlemesi (100 bin) — temiz-100k'da (`{SP}/ana-kabul/temiz-100k` — OKUNUR, YAZILMAZ; her koşu kendi benzersiz TAZE kopyan, `/dev/shm`'de), `flock -x {SP}/olcum.lock` ile, yük ≤ 2'de önce (taban) / sonra (aynı kopya; ders 15 / 52); kötüleşen birleşmez.
10. EKRAN (ders 57): 2'nin taksit kartı sayıları (kilitsizken yazılan iade → kart küçülür; kilit varken yazılan → küçülmez) ekranda, İstanbul saatiyle, ekran görüntüsü BAKILARAK.

## Kabul
A yeni ve beklentisi değişen testler tabanda ({TABAN}; ayrı kopya `/dev/shm/{AD}-eski`, `git worktree add --detach`) BEKLENEN NEDENLE kırmızı (NEDEN okunur, ders 38), yenide yeşil, iki TZ; B `test/mutabakat-yil-donumu.test.mjs` iki tohum iki TZ yeşil, tohum değişmedi, ön koşul denetimi geçti; C model değiştiyse her yeni satırın karar kimliği + cümlesi yorumda ve 4b-3 tabanında beklenen nedenle kırmızı; D 2.5.1'in GERÇEK koduyla üretilmiş veride eski ↔ yeni sayılar raporun başında (S-K4B2-3 = A: işaretsiz iade verisinde sayı DEĞİŞMEDİ); E komşular + kâhinler yeşil ya da her kırmızı nedeniyle; F kuru birleşim çakışmasız.

{KURALLAR_KULLANICI}

{kurallar(AD, taban=TABAN)}

{rapor()}
"""

if __name__ == '__main__':
    yol = ANA + '/' + DEVAM + '/kilit4b4-istem.txt'
    open(yol, 'w', encoding='utf-8').write(KILIT4B4)
    print('yazıldı', yol, len(KILIT4B4))
