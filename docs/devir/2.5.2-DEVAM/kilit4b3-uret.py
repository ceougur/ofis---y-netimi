#!/usr/bin/env python3
# 2.5.2 KİLİT TUR 4b-3 görev metni — BM 1 (devir planı okuyucusu, S-K4B2-4 = A) + BM 2 (iade yazma yolu, S-KS35-2 = A; S-K4B2-3 = A) + S-K4B2-1 / -2 = A'nın kalıcı testleri.
# Kararlar 2.5.2 iş listesinden AYNEN çekilir. Ana oturum, 05.12.2026 (BM-SORU-15'ten sonra).
# Çalıştır: python3 -I docs/devir/2.5.2-DEVAM/kilit4b3-uret.py   (TABAN etiketi: t252-k4b3-taban = çalışma dalı 58901d464 + KİLİT 4b-2 ucu 799841471 sınama birleşimi)
import subprocess
ANA = '/home/user/ofis---y-netimi'
exec(open(ANA + '/docs/devir/2.5.2-DEVAM/ortak.py', encoding='utf-8').read())
IS2 = open(ANA + '/docs/2.5.2-IS-LISTESI.md', encoding='utf-8').read()

def satir(anahtar, metin=IS2):
    i = metin.find(anahtar); assert i >= 0, anahtar
    assert metin.find(anahtar, i + 1) < 0, 'tekil değil: ' + anahtar
    b = metin.rfind('\n', 0, i) + 1; e = metin.find('\n', i)
    return metin[b:e].strip()

for _e in ('t252-k4b3-taban', 't252-k4b2-taban', 't252-k4b2-uc'):
    assert subprocess.run(['git', '-C', ANA, 'rev-parse', '--verify', '-q', _e], capture_output=True).returncode == 0, 'etiket yok: ' + _e

Q_K31 = satir('- S-K3-1 (SORULACAK')
Q_KLDK2 = satir('- S-KLDK-2 (SORULACAK')
Q_KS352 = satir('- S-KS35-2 (SORULACAK')
Q_KS356 = satir('- S-KS35-6 (SORULACAK')
Q_K4B21 = satir('- S-K4B2-1 (SORULACAK')
Q_K4B22 = satir('- S-K4B2-2 (SORULACAK')
Q_K4B23 = satir('- S-K4B2-3 (SORULACAK')
Q_K4B24 = satir('- S-K4B2-4 (SORULACAK')
K_KS35 = satir('S-KS35 (kullanıcı AYNEN: "ÖNERİLERİNİ UYGULA"')
BMSORU15 = satir('/ BM-SORU-15 (kullanıcı AYNEN')
BMK4B20 = satir('BM-K4B2-0 (KİLİT TUR 4b-2 GÖREV METNİNİN OKUMASI')
BMK4B21 = satir('BM-K4B2-1 (KİLİT 4b-2 RAPORU')
BMK4A2 = satir('BM-K4A-2 (KİLİT 4a AKIŞ')

TABAN = 't252-k4b3-taban'
AD = 'kilit4b3'
KILIT4B3 = f"""Sen DestekOfis projesinde 2.5.2'nin KİLİT TUR 4b-3 kod ajanısın (TEK BORÇ SIRASI, DÖNEM KİLİDİ ve DEVİR PLANI OKUYUCUSU — para çekirdeği; eforun high). KİLİT 4b-2'nin (tabanında) bıraktığı iki BAŞ MİMAR KARARI GEREKİYOR işini — BM 1 (devirli dosyada Mahsup Et: devir planı okuyucusu) ve BM 2 (kilitten sonra yazılan iadenin kart küçültmesi: yazma yolu) — kullanıcının dört yanıtıyla (S-K4B2-1 / -2 / -3 / -4 = A; aşağıda AYNEN) kodlarsın ve bu dört yanıtı kalıcı testlerle sabitlersin. 4b-2 bu hâliyle birleşmiyordu (devir testlerinde 6 kırmızı — BM 1); bu turun sonunda 4b-2 + 4b-3 BİRLİKTE yeşil ve birleşmeye hazır olmalı. Temiz bağlamla YALNIZ bu işi yaparsın (ders 46). Kullanıcı şu an 2.5.1'i kullanıyor (kullanıcı 04.12.2026, AYNEN: "2.5.1 son sürüm"): değişen her kural 2.5.1'in GERÇEK koduyla üretilmiş veride de denenir — o veride sayıların nasıl değiştiği (eski ↔ yeni) raporun en başına yazılır; S-K4B2-3 = A gereği 2.5.1'in yazdığı iade verisinde sayı DEĞİŞMEMELİ.

KULLANIM (kullanıcının haftalık kullanım hakkı — S-252-HIZ-1 = A): gereksiz okuma / koşu yok; belgeleri yalnız işine gereken bölümüyle oku; her bitmiş adımı hemen commit edip yedek dalına gönder.

{hazirlik(kod=False, taban=TABAN, taban_ne="çalışma dalı 58901d464 (D4a TUR 2–13, D5 TUR 1, KC-35 + SE2, KİLİT 4a / 4b-1 dahil) + KİLİT 4b-2 ucu 799841471 (etiket t252-k4b2-uc; yalnız yedek dalında, ÇALIŞMA DALINDA DEĞİL) sınama birleşimi — çakışmasız")} Kâhin MODEL dosyaları OKUNMAZ; `test/bagimsiz/**` YALNIZ aşağıdaki DOSYA SINIRI'nda sayılan dosyalarda yazılır.
3. Sonra oku (yalnız gereken bölümler): `docs/devir/2.5.2-DEVAM/kilit4b2-rapor.md` (önceki turun raporu — ÖZELLİKLE §0, §3, §6, §10 'KULLANICIYA SORULMALI', §11 'BAŞ MİMAR KARARI GEREKİYOR', §13, §17, §19) ve `kilit4b2-tasarim.md`; öneri yamaları ve öneri testleri `docs/kanit/2026-12-04/kilit4b2-bm1-oneri-yamasi.txt` ve `kilit4b2-bm2-oneri-yamasi.txt` (öneridir — doğruluğunu sen sınarsın, körü körüne uygulama); `docs/devir/DEVIR-PLANI.md`'de S-T2-1 = B'nin bölümü (`grep -n "S-T2-1"`); kod: `server/lib/devir/plan-reader.mjs` (offsetReservations), `server/lib/obligation-queue.mjs` + `server/lib/obligation-input.mjs` (tek borç sırası; devirli dosyanın `withDevir` sarmalı), `server/routes/invoices.mjs` (ownTarget / ownCard / retarget; iade kaydı / düzenleme / iptal ve kart tahsilatı düzenlemesi yolları), testler `test/devir-d3-bag*`, `test/devir-d3-tarih*`, `test/devir-d3-mahsup*`, 4b-2'nin testleri ve tablo testi, `test/kilit-mutasyon-251.mjs`, `test/guvenilirlik/surumler.mjs` (eski sürümün GERÇEK kodunu açma yolu); araçlar `test/bagimsiz/cari/kos.mjs`, `test/bagimsiz/cari/YAPIM-ASAMASI.json`, `test/bagimsiz/muhasebe-surucu/siniflama.json` + `kos.mjs`.

## DOSYA SINIRI
YAZABİLİRSİN: `server/lib/devir/plan-reader.mjs` YALNIZ `offsetReservations` ve yalnız onun kullandığı yardımcılar (HIZ H1 ajanı aynı dosyanın ÖBÜR işlevlerine yazıyor — onlara dokunma, yeniden düzenleme); `server/lib/obligation-queue.mjs` ve `server/lib/obligation-input.mjs` (arşivdeki karşı belge için tek taraflı kural; `withDevir` sarmalının KENDİSİ değişmeden); `server/routes/invoices.mjs` YALNIZ `ownTarget` / `ownCard` / `retarget` ve bunları çağıran iade kaydı / düzenleme / iptal ve kart tahsilatı düzenlemesi noktaları (Mahsup Et ucu, ret kodu ve Kapatılacak Fatura / Mahsup Et seçicisinin listesi DEĞİŞMEZ — o liste D4c TUR 2'nin); `test/kilit-mutasyon-251.mjs`; `test/bagimsiz/cari/YAPIM-ASAMASI.json` YALNIZ `--yapim-asamasi-yaz` çıktısı + elle paket etiketi (her elle etiket raporda tek tek); `test/bagimsiz/muhasebe-surucu/siniflama.json` YALNIZ s137d'nin 'SORU S-K3-1 (açık)' kimliğini taşıyan R kurallarının KİMLİK METNİ (S-K3-1 artık yanıtlı) ve 'KİLİT TUR 4b-2' / 'KİLİT TUR 4b-3' kuralları; testler (`test/**`; `test/bagimsiz/**` yukarıdaki dosyalar DIŞINDA HARİÇ), kanıt, rapor.
YAZAMAZSIN: iki kâhinin modeli, öz testi, kararları, senaryoları, üreticisi, mutasyonu ve README'si; HIZ H1'in dosyaları (`server/lib/devir/plan.mjs`, `plan-reader.mjs`'in offsetReservations DIŞI, `plan-worker.mjs`, `kurallar.mjs`, `report.mjs`, `preflight.mjs`, `server/lib/devir/hiz-*`); D4c TUR 2'nin dosyaları (`server/lib/devir/apply.mjs`, `swap.mjs`, `devir-worker.mjs`, `undo.mjs`, `iletiler.mjs`, `renew.mjs`, `archives.mjs`, `archive-open.mjs`, `server/routes/devir.mjs`, `server/app.mjs`, `server/lib/ledger-vouchers.mjs`, `server/lib/ledger-snapshots.mjs`, `server/lib/companies.mjs`, `server/routes/accounts.mjs`, `server/routes/cheques.mjs`); `server/routes/ledger.mjs`; `server/lib/integrity.mjs`, `server/lib/ledger-opening.mjs`, `server/lib/general-ledger.mjs`, `server/lib/accounts.mjs`, `server/lib/receivable-aging.mjs`, `server/lib/bank/**`; göç dosyaları (GÖÇ GEREKİRSE DUR — 'BAŞ MİMAR KARARI GEREKİYOR': neden, en küçük şema, öneri yaması; göç numarası ana oturumdan); `client/**` (ekran değişikliği gerekiyorsa öneri olarak rapora); Gider Ödemesi ve Ödeme Hatırlatma (SONRAKİ SÜRÜM); kılavuz, `.github/**`, `package.json`, `tools/**`.
ÇALIŞAN ÖBÜR AJANLAR (dosyaları ayrık; ÇAKIŞMA OLURSA DUR, raporda yaz): HIZ H1 (devir ön izlemesinin hızı; yedek dalı claude/ajan-252-hiz20; kopyaları `/dev/shm/hiz20-*`) ve D4c TUR 2 (Devri Yenile; yedek dalı claude/ajan-252-d4c2; kopyaları `/dev/shm/d4c2-*`) — ikisinin görev metninde offsetReservations ve ownTarget / ownCard / retarget SENİN diye yazılı. Devir planı okuyucusu devir ön izlemesinde, Devri Uygula'da ve Devri Yenile'de ÇAĞRILIR: devirli = devirsiz değişmezi senin kabulündedir. Ana oturumun ağaçları (`/dev/shm/ana-*`, not defterindeki `ana-*`) ve eski ajan ağacı `.claude/worktrees/agent-aa660861cba7cd284` — DOKUNMA.
DOSYA SINIRI DIŞINDA KALIRSA KODLAMA: bir iş yukarıdaki YAZAMAZSIN dosyalarından birine dokunmadan yapılamıyorsa DUR — 'BAŞ MİMAR KARARI GEREKİYOR' (neden, hangi satır, en küçük değişiklik önerisi + öneri yaması ve öneri testi kanıta); öbür işlere geç.
BİTİŞTE KURU BİRLEŞİM (ZORUNLU, rapora): `git fetch origin claude/epic-thompson-w0lc2l claude/ajan-252-hiz20 claude/ajan-252-d4c2` ile çekilen GÜNCEL uçlar için `git merge-tree --write-tree HEAD <uç>` — ÇAKIŞMASIZ; çakışma varsa senin tarafını daralt ve rapora yaz.

## Kararlar (AYNEN)
KULLANICI KARARI (2.5.2 D BM-SORU-15, AYNEN — bu turun dayanağı): {BMSORU15}
S-K4B2-1 (2.5.2 C, AYNEN — soru, seçenekler, yanıt): {Q_K4B21}
S-K4B2-2 (2.5.2 C, AYNEN): {Q_K4B22}
S-K4B2-3 (2.5.2 C, AYNEN): {Q_K4B23}
S-K4B2-4 (2.5.2 C, AYNEN): {Q_K4B24}
S-K3-1 (2.5.2 C, AYNEN): {Q_K31}
S-KLDK-2 (2.5.2 C, AYNEN): {Q_KLDK2}
S-KS35-2 (2.5.2 C, AYNEN): {Q_KS352}
S-KS35-6 (2.5.2 C, AYNEN): {Q_KS356}
KULLANICI KARARI (2.5.2 D S-KS35, AYNEN): {K_KS35}
2.5.1 VERİSİ (2.5.2 D BM-K4A-2, AYNEN): {BMK4A2}
ÖNCEKİ TURUN GÖREV OKUMASI (2.5.2 D BM-K4B2-0, AYNEN): {BMK4B20}
ÖNCEKİ TURUN RAPORUNUN OKUMASI (2.5.2 D BM-K4B2-1, AYNEN): {BMK4B21}

## İşler
0. NASIL BOZULUR listesi + kısa tasarım notu (koddan ÖNCE, commit; `{DEVAM}/kilit4b3-tasarim.md`): BM 1 ve BM 2 için bugünkü davranış (koddan VE programı çalıştırarak, örnek sayılarla) ↔ kararın sayısı; iki yön (satış / alış); devirli / devirsiz; K'den önce / sonra yazılan mahsup ve iade; arşivdeki karşı belge; aynı gün iki belge; iadeyi düzenle / iptal et; kart tahsilatını düzenle / sil; sil + aynı tutarla yeniden gir; kilidi kaldır / ileri al; Devri Geri Al + yeniden devir; Devri Yenile; Geri Yükle; iki şirket; 2.5.1'den gelen veri (S-K4B2-3 = A: 2.5.1'in yazdığı iadeyi 2.5.2'de yazılandan NASIL ayırt ettiğini yaz — şema değişikliği gerekirse DUR). 'Hangi yanlış kod bu testi geçerdi?' her kabul verisi için YAZILI (ders 59): örnek sayılar payın hangi kapatandan okunduğunu, iade yazımının hangi sürümde yapıldığını ve yönü ayırt etmiyorsa ikinci veri eklenir.
1. BM 1 — S-K4B2-4 = A (devirli dosyada Mahsup Et): devir planı okuyucusunda her ≤K belgenin payı KENDİ kapatanından; tek borç sırasında arşivdeki karşı belge için tek taraflı kural. Kabul: `devir-d3-bag` (2), `devir-d3-tarih` (3), `devir-d3-mahsup` (1) — 4b-2'de kırmızı olan 6 test — iki TZ YEŞİL; `devir-d3-mahsup`'ın S-T2-1 = B örneğindeki 01.01 beklentisi KULLANICI KARARIYLA (BM-SORU-15 (4)) 400 → 250 değişir, 01.02 = 550 AYNI — testin yorumunda karar kimliği yazılır (ders 40: beklenti programa uydurulmaz, kaynak kullanıcı kararı); bu değişiklik DIŞINDA hiçbir devir testinin beklentisi DEĞİŞMEZ (değişen her beklenti raporda gerekçesiyle tek tek — gerekçesi kullanıcı kararı değilse DUR). İki yön × devirli = devirsiz (iki TZ; kalıcı testte). Devir ön izlemesi / Devri Uygula / Devri Yenile aynı payı okur (komşu).
2. BM 2 — S-KS35-2 = A yazma yolu + S-K4B2-3 = A: kilitten SONRA yazılmış, kilitli faturaya bağlı iadenin mahsubu kart hedefinden DÜŞÜLMEZ (kart küçülmez); iade kaydı, iade düzenleme / iptal ve kart tahsilatı değişince yeniden hesap (~4b-2 raporu §11'deki yol) AYNI kuralı uygular. S-K4B2-3 = A: 2.5.1'in GERÇEK koduyla kilitten sonra yazılmış iadenin küçülttüğü kart OLDUĞU GİBİ kalır — 2.5.2'de tahsilat düzenlemesi / iade düzenlemesi sonrası kart GERİ BÜYÜMEZ. Kabul: öneri testinin verisi (kart 90.000 / ödenen 60.000 / taksit 3 30.000 açık; tahsilat düzenlemesi ayırt edici adım) ve S-KS35-2'nin örneği (kart 900, taksit 3 300 açık vade 01.04, bakiye 300) ekranlarda (taksit kartı, fatura kartı, Açık Faturalar, cari kartı / ekstre, Vade Takip) ve API'de; 2.5.1'in GERÇEK koduyla üretilmiş iade verisinde aynı adımlardan sonra eski ↔ yeni sayılar AYNI (tablo). Kilitten ÖNCE yazılan iadenin bugünkü davranışı DEĞİŞMEZ (kanıtla). d71'in 6 KIK yapım kaydı kapanır ya da nedeniyle raporda.
3. S-K4B2-1 = A (kalıcı test): kâhin bakımı 35 / S-KS35-6 örneğinde 01.02'de Gecikmiş Borç 550, bakiye 550, açık kalemler S1 250 · S2 150 · Verilen Avans 150 — iki yön, iki TZ, devirli ve devirsiz; testin yorumunda kararın örnek metnindeki 400'ün neden geçmediği (BM-SORU-15 (1)). Kod DEĞİŞMEZ; değişmesi gerekiyorsa DUR.
4. S-K4B2-2 = A (kalıcı test): Mahsup Et'in iki belgesi de kilitli dönemde (yalnız mahsubun tarihi kilitten sonra) — bugünkü davranış sabitlenir (yalnız mahsubun girildiği taraf ölçülür); 4b-2 tabanında ve bu turda AYNI sayı. Kod DEĞİŞMEZ.
5. SÜRÜCÜ SINIFLAMASI: s137d'nin 'SORU S-K3-1 (açık)' kimlikli R kurallarının kimlik metni yanıtlı karara çevrilir (değer / sınıf DEĞİŞMEZ); 'KİLİT TUR 4b-2' sınıfında kalan satırlar bu turda kapanır ya da 'KİLİT TUR 4b-3' paketine nedeniyle.
6. MUTASYON (`test/kilit-mutasyon-251.mjs`): yeni mutantlar — payı mahsubun girildiği faturanın kapatanından oku (4b-2'nin hâli), arşivdeki karşı belgeyi iki taraflı say, ownTarget'te kilit duyarlılığını kaldır, 2.5.1 kartını yeniden hesapta büyüt, iade düzenlemesinde kuralı atla, alış yönünü atla, < ↔ ≤ (K sınırı) — her biri testlerde YAKALANIR (kırmızı sayısı tabloda; 'tests 0' BELİRSİZ; yaşayan mutant = eksik test). 4b-2'nin mutantları bu turun kodunda yeniden koşulur.
7. YAPIM AŞAMASI LİSTESİ (CLAUDE.md YAPIM AŞAMASI LİSTESİ KURALI): `--yapim-asamasi-yaz` ile yeniden üretilir, ESKİ listeyle farkı dökülür (yeni / kapanan / değeri değişen / paketi değişen); AYRIŞTIRILMADI 0; 'KİLİT TUR 4b-2' ve 'Kilit paketi' paketli kayıtlar kapanır ya da her biri nedeniyle raporda.
8. KOMŞULAR (ders 10; `git grep` ile, tahminle değil): offsetReservations'ı çağıran her yol (devir ön izlemesi, Devri Uygula yerinde / takaslı, Devri Yenile, Devir Raporu) ve ownTarget / ownCard / retarget'i çağıran her yol (iade kaydı / düzenleme / iptal, kart tahsilatı kaydı / düzenleme / silme, Mahsup Et, taksit kartı, Faturalar listesi, Vade Takip, takvim, zil, gecikmiş, Alacak Yaşlandırma, mobil özet, Geri Yükle, şirket sıfırlama); 4b-2'nin bütün testleri ve tablo testi; kaynak tarayan testler (yazım düzeni, platform taşınabilirlik, lisans servisi izolasyonu, CI kapı listesi, kanıt aracı — ders 58); devir testlerinin TAMAMI (`test/devir-*`) — ≤ 30 dk parçalarla, her parçanın kanıtı biter bitmez commit.
9. KÂHİN ↔ PROGRAM (birleşimden önce ana oturum da koşar): `npm run test:kahin-cari` ve `npm run test:kahin-defter` iki TZ; muhasebe sürücüsü senaryo grubuyla İKİ parçaya bölünerek; yeni fark PROGRAM BULGUSU ya da KÂHİN ŞÜPHESİ diye ayrıştırılır (ders 6) — kâhin değişmez (kâhin bakımı KC-36 bu yanıtları ayrıca işleyecek; senin işin değil).
10. HIZ (ders 47, 53 (a)): değişen her yol — devir ön izlemesi (100 bin, devirsiz ve takaslı devirli), iade kaydı, kart tahsilatı düzenlemesi, Açık Faturalar, taksit kartı — temiz-100k'da (`{SP}/ana-kabul/temiz-100k` — OKUNUR, YAZILMAZ; her koşu kendi benzersiz TAZE kopyan, `/dev/shm`'de), `flock -x {SP}/olcum.lock` ile, yük ≤ 2'de önce (taban) / sonra (aynı kopya; ders 15 / 52); HIZ H1 aynı makinede ölçüm yapıyor — kilidi zorlama, sıranı bekle (30 dk'da alamazsan 'ÖLÇÜLMEDİ — kilit' yaz, ana oturum ölçer). Kötüleşen yol birleşmez.
11. EKRAN (ders 57): 2'deki taksit kartı / fatura kartı sayıları ekranda, İstanbul saatiyle, ekran görüntüsü BAKILARAK; 4b-2'nin ekran senaryosu ve komşuları İstanbul saatiyle de (4b-2 raporu §13: yalnız UTC koşulmuştu).

## Kabul
A yeni ve beklentisi değişen testler tabanda ({TABAN}; ayrı kopya `/dev/shm/{AD}-eski`, `git worktree add --detach`) BEKLENEN NEDENLE kırmızı (NEDEN okunur, ders 38), yenide yeşil, iki TZ; B 4b-2'de kırmızı olan 6 devir testi iki TZ yeşil ve öbür devir testlerinin beklentisi değişmedi; C 2.5.1'in GERÇEK koduyla üretilmiş veride eski ↔ yeni sayılar raporun başında (S-K4B2-3 = A: iade verisinde fark 0); D MUTASYON tablosu — yaşayan yok ya da her biri nedeniyle; E kâhin ↔ program iki TZ: yeni fark ayrıştırıldı; F devirli = devirsiz (iki yön, iki TZ); G ekran görüntüleri okundu (İstanbul); H hız tablosu; I bitişte kuru birleşim üç uçla çakışmasız.

{KURALLAR_KULLANICI}

{kurallar(AD, taban=TABAN)}

{rapor()}
"""

if __name__ == '__main__':
    yol = ANA + '/' + DEVAM + '/kilit4b3-istem.txt'
    open(yol, 'w', encoding='utf-8').write(KILIT4B3)
    print('yazıldı', yol, len(KILIT4B3))
