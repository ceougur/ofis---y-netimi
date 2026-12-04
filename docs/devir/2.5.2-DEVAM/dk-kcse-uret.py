#!/usr/bin/env python3
# 2.5.2 KC-35 (kâhin toplu bakımı: cari 35 + muhasebe 15) + SE2 (sürücü eşlemesi 2: cari koşucu + muhasebe sürücüsü) için TEK dar kontrol görev metni:
# dk-kcse-istem.txt (D BM-KC35-2 (3): "KC-35 + SE2 BİRLİKTE birleşir ... TEK dar kontrol ikisine"; BM-SE2-1 (1)).
# Fark: çalışma dalındaki KC-35 + SE2 birleşim commit'inin birinci ebeveyninden kendisine (BIRLESIM etiketi, birleşimden sonra konur).
# Kararlar 2.5.2 / 2.5.1 iş listelerinden ve CLAUDE.md'den AYNEN (se2-uret.py'nin çekim satırları AYNEN + BM-SE2-1). Düzeltme ajanlarının raporu / görev metni /
# kanıtı, kâhine verilen karar özeti (kc35-kararlar.md) ve ana oturumun yeniden koşu kanıtı VERİLMEZ (prensip §3). Ana oturum, 04.12.2026.
# Çalıştır (birleşimden SONRA): python3 -I docs/devir/2.5.2-DEVAM/dk-kcse-uret.py
import os, subprocess
ANA = '/home/user/ofis---y-netimi'
exec(open(ANA + '/docs/devir/2.5.2-DEVAM/ortak.py', encoding='utf-8').read())
_k = open(ANA + '/docs/devir/2.5.2-DEVAM/se2-uret.py', encoding='utf-8').read()
_son = "TABAN = 't252-se2-taban'"
assert _k.count(_son) == 1
exec(_k[_k.index("IS2 = open("):_k.index(_son)])  # IS2, IS1, CL, satir, BM_KC35_0/1/2, K_KS35, BM_YA1/2, BM_PG, K_PG, BM_K4B0, Q, SSUR1, BM_KS251, ZINCIR, YAPIM
BM_SE2 = satir('— BM-SE2-1 (SÜRÜCÜ EŞLEMESİ 2 RAPORU')
SORULAR = '\n'.join(Q)

AD = 'dk-kcse'
BIRLESIM = 't252-kcse-birlesim'   # çalışma dalındaki KC-35 + SE2 birleşim commit'i (ana oturum birleşimden sonra koyar)
_b = subprocess.run(['git', '-C', ANA, 'rev-parse', '--short=9', BIRLESIM + '^{commit}'], capture_output=True, text=True)
assert _b.returncode == 0, 'birleşim etiketi yok: ' + BIRLESIM + ' — görev metni birleşimden SONRA üretilir'
B_SHA = _b.stdout.strip()
# YENİDEN KOŞU ÖZETİ: ana oturumun birleşim ağacında okuduğu sayılar (yalnız sayılar; kanıt dosyası verilmez) — birleşimden sonra elle yazılır
OZET = os.environ.get('DK_KCSE_OZET', '').strip()
assert OZET, 'DK_KCSE_OZET boş — ana oturumun birleşim ağacındaki kâhin sayıları verilmeden üretilmez'

YASAK = ("düzeltme ajanlarının görev metni, raporu ve tasarımı (`docs/devir/2.5.2-DEVAM/kc35*` — kc35-kararlar.md DAHİL —, `docs/devir/2.5.2-DEVAM/se2*`), kanıtları "
         "(`docs/kanit/2026-12-03/kc35-*`, `docs/kanit/2026-12-03/se2-*`, `docs/kanit/2026-12-04/se2-*`) ve ana oturumun yeniden koşu kanıtı (`docs/kanit/2026-12-04/ana-kcse/`), "
         "ana oturumun not defteri (`" + SP + "/k252-kc35/`, `" + SP + "/k252-se2/`, `" + SP + "/se2/`); iş listesinin KAYIT dosyası; yapım aşaması listesinin fark "
         "dökümleri (`yapim-fark*`). Kâhinlerin kendi klasörleri (`test/bagimsiz/cari/**`, `test/bagimsiz/muhasebe/**`, `test/bagimsiz/muhasebe-surucu/**`) bu incelemenin KONUSUDUR — okunur")
DK = f"""Sen DestekOfis projesinde bağımsız DAR KONTROL KC-35 + SE2 incelemecisisin (2.5.2; eforun high); yalnız HATA ararsın, düzeltme / commit / push YAPMAZSIN, çalışma ağacının izlenen dosyalarına dokunmazsın. Yanıtın Türkçe. Kendi arka plan işin sürerken rapor vermeden BİTİRME — uzun koşuyu arka planda başlattıysan bitişini ön planda bekle (`timeout 580 tail --pid=<pid> -f /dev/null`).

ÖNCE oku: `CLAUDE.md` (anayasa, test kuralı, dersler 1–58), `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md` (TAMAMI — §3 senin kuralların). OKUMA (bağımsızlık — prensip §3): {YASAK}.
KAPSAM (DURMA KURALI — yalnız bu fark): depo {ANA}; kendi ağacında `git reset --hard {BIRLESIM}` ve `git log --oneline -1` ile {B_SHA}'u doğrula (bu, çalışma dalına giren hâldir). İnceleyeceğin fark: `git diff {BIRLESIM}^1 {BIRLESIM} -- . ':!docs'` (birleşimin birinci ebeveyni = KC-35 + SE2'siz çalışma dalı). İki iş BİRLİKTE girdi:
  (1) KC-35 — KÂHİN TOPLU BAKIMI: cari kâhini (`test/bagimsiz/cari/`) ve muhasebe kâhini (`test/bagimsiz/muhasebe/`) yeni kullanıcı kararlarına göre (Gider Ödemesi, POS iadesi, Dönem Kilidi / Kural Farkı, KİLİT TUR 4b soruları). Kâhin programın kodunu GÖRMEDEN plandan / karar metninden yazılır (ders 5) — sen ikisini de görebilirsin.
  (2) SE2 — SÜRÜCÜ EŞLEMESİ 2: kâhinin yeni adımlarını programa uygulayan köprüler — cari koşucu (`test/bagimsiz/cari/kos.mjs` ve yardımcıları) ve muhasebe sürücüsü (`test/bagimsiz/muhasebe-surucu/` — program / karşılaştırma / devir karşılaştırma / devir öz denetim / sınıflama); cari YAPIM AŞAMASI listesi (`test/bagimsiz/cari/YAPIM-ASAMASI.json`: programın kâhinden bilerek farklı olduğu, ileride bir paketin kapatacağı kayıtlar — CI'nin kâhin-cari adımı listede olmayan, değeri değişen ya da kapanan farkta KIRMIZI olur) yeniden üretildi.
  Program (server / client) DEĞİŞMEDİ olmalı — `git diff --stat {BIRLESIM}^1 {BIRLESIM} -- server client` boş değilse bu başlı başına bulgu.
  Ana oturumun birleşim ağacındaki yeniden koşu sayıları (yalnız sayılar): {OZET}
KULLANICI KARARLARI VE KAYNAKLAR (AYNEN):
- {K_KS35}
- {K_PG}
- 2.5.1 (S-SUR-1, aşan POS iadesi): {SSUR1}
- 2.5.1 (TEK BORÇ SIRASI ZİNCİRİ): {ZINCIR}
- CLAUDE.md: {YAPIM}
SORULAR VE YANITLARI (iş listesi C'den AYNEN; 'YANITLANDI' olan her birinin yanıtı kâhinde ve köprüde uygulanmış olmalı):
{SORULAR}
BAŞ MİMAR KARARLARI (DEĞERLENDİR — karar metnine / kullanıcı kararına uyuyor mu; uymuyorsa ya da iki okuma çıkıyorsa raporda 'KULLANICIYA SORULMALI'):
- {BM_KC35_0}
- {BM_KC35_1}
- {BM_KC35_2}
- {BM_SE2}
- {BM_PG}
- {BM_K4B0}
- {BM_YA1}
- {BM_YA2}
- 2.5.1: {BM_KS251}
{KURALLAR_KULLANICI}
NE ARA:
(A) KÂHİN ↔ KARAR: her yeni / değişen kâhin kuralı yukarıdaki kullanıcı kararının METNİNE uyuyor mu (S-KS35-2 / 3 / 4 / 6 = A, S-KS35-5 = B; S-PG-1 … 9; S-K3-1 / 2; S-KLDK-1 / 2; S-SUR7-1; S-SUR-1 — hangisi yanıtlandıysa); karar metninin söylemediği bir şeyi kâhin kendi mi seçmiş (ders 40 — kâhin programa UYDURULMAZ; programdan türetilmiş beklenen = bulgu); aynı kuralın cari ve muhasebe kâhininde iki ayrı okuması var mı (ör. aynı Gider Ödemesi / POS iadesi olayının cari bakiyesi ↔ yevmiye satırı tutarlı mı — iki kâhinin aynı senaryodaki sayılarını karşılaştır). Kâhinin yeni mutantları (kendi testlerinin dişi) — rastlantıyla geçen test var mı (ders 7).
(B) KÖPRÜ GİZLİYOR MU (en önemli): cari koşucu ve muhasebe sürücüsü programın GERÇEK davranışını kâhine doğru mu taşıyor — (b1) ret nedenini yanıtın kod / neden alanından okuma: gerçek bir program hatası (500, beklenmeyen ret, yanlış kodla ret) 'beklenen ret' sayılıp susturuluyor mu; ret kodu olmayan yanıt (Mahsup Et — BM-SE2-1 (2)) nasıl sınıflanıyor; (b2) 'program özelliği yok — Gider Ödemesi (GÖ)' işareti YALNIZ Gider Ödemesi adımlarına mı uygulanıyor, başka bir adımı da kapsıyor mu, işaretlenen adımın ARDINDAN gelen adımların farkları da GÖ paketine mi yazılıyor (yazılıyorsa GÖ'den bağımsız bir program hatası o pakette saklanabilir — örnekle göster); (b3) POS tahsilatı / POS İşlemleri › İade programın kendi ekran uçlarından mı, aşan iade S-SUR-1'e göre mi; (b4) SK-63 sınıfında 'kâhinin yazmadığı alan karşılaştırılmaz' kuralı fazla geniş mi (kâhinin yazdığı alanı da atlıyor mu); (b5) muhasebe sürücüsünün sınıflama / devir karşılaştırma / devir öz denetim değişiklikleri bir farkı yanlışlıkla 'beklenen' (P / K / R / U) sınıfına mı koyuyor, devirde 'normalize' karşılaştırma gerçek bir farkı eziyor mu; (b6) koşucu ya da sürücü kâhinin bir adımını SESSİZCE atlıyor mu (adım sayısı kâhin ↔ koşucu).
(C) YAPIM AŞAMASI LİSTESİ (640 kayıt; önceki liste 385): her YENİ kayıt gerçekten ileride bir paketin kapatacağı bilinen fark mı, yoksa bugünkü programın HATASI mı (liste hatayı CI'den gizler — YÜKSEK); kaydın paketi doğru mu (KİLİT TUR 4b-2: S-KLDK-2 / S-K3-1 / S-KS35-2 / S-KS35-6; Gider Ödemesi (GÖ); Ç5-C; 'eşleme'; K1–K5 birleşik tur …); 'AYRIŞTIRILMADI' 0 mı; KAPANAN 9 ve DEĞERİ DEĞİŞEN 9 kaydın her biri neden kapandı / değişti (kod mu değişti, kâhin mi — çalışma dalının KC-35 + SE2'siz kodu ile karşılaştır); d71 KIK toplam kayıtlarının iki pakete bölünmüş açıklaması (BM-SE2-1 (4)) sayılarla doğru mu. ÖRNEKLEME: her paketten en az iki kaydı GERÇEK programda (koşucunun ürettiği veride ya da elle kurulmuş küçük veride, ekran ucu / API ile) yeniden üret ve kaydın 'program' değerini gör; programın değeri kullanıcı kararına AYKIRIYSA (kararın uygulandığı paket henüz gelmediği için değil, bugünkü kodun yanlışlığı yüzünden) bulgu.
(D) CI: kâhin-cari ve kâhin-defter adımları birleşim ağacında iki TZ YEŞİL mi (koş; TZ=UTC ve TZ=Europe/Istanbul — ders 13, 22); liste birleşik koda AYNEN uyuyor mu; Linux ↔ Windows'a özgü yol / satır sonu (ders 27, 33) — koşucu dosya yolu / CRLF okuması.
(E) s157: BM-SE2-1 (8) — beklenen 'KİLİT TUR 4b-2: S-KLDK-1' farkı çıkmadı; sınıflama kuralı eskimiş mi (S-KLDK-1 KİLİT 4a ile programa girdi), eskimişse başka bir farkı yanlış sınıflayabilir mi.
(F) DERS 59 (yukarıdaki satır; kullanıcı kararı BM-SORU-6): kâhinin / koşucunun / sürücünün yeni ya da değişen kabul testlerinin ve sınıflama kurallarının verisi yanlış yolu ayırt ediyor mu — örn. bir ret kodu ya da olay türü yanlış eşlense de aynı sonucu veren veri; ayırt etmeyen testte yanlış eşlemeyi betikle dene.
Komşular (ders 10 — `git grep` ile, tahminle değil): kâhinin / koşucunun / sürücünün yardımcılarını kullanan HER test ve araç (`test/kahin-*.test.mjs`, `tools/` altındaki kâhin karşılaştırma betikleri, `npm run test:kahin-*` betikleri) + kaynak tarayıcılar (ders 58: `test/lisans-servisi-izolasyonu.test.mjs test/platform-tasinabilirlik.test.mjs test/yazim-duzeni.test.mjs test/ci-kapi-listesi.test.mjs test/kanit-araci.test.mjs`).
YÖNTEM: prensip §3 — her bulgu GERÇEK programda / gerçek kâhinde betikle zorla üretilir (`HUKUK_LICENSE_URL=http://127.0.0.1:9`; gerçek dış servis YOK), çıktıda sayı. Eski kod (çalışma dalının KC-35 + SE2'siz hâli) AYRI SEYREK kopyada (/dev/shm bellektir: `git worktree add --detach --no-checkout /dev/shm/{AD}-eski {BIRLESIM}^1` → `git -C <yer> sparse-checkout set server client test tools package.json package-lock.json` → `git -C <yer> checkout` → `ln -s {ANA}/node_modules <yer>/node_modules`; ders 23, 54; işin bitince `git worktree remove` zorlamasız); test geçici dosyaları `TMPDIR=/dev/shm/{AD}-tmp`; not defterin BENZERSİZ: `{SP}/{AD}/` (ders 25). BÜTÜN test koşuların `bash {SP}/yuk-kilit.sh timeout -k 5 <sn> <komut...>` sarıcısıyla (düz `flock -s` KULLANMA — bekleyen ölçüme yol verir; çıkış 75 = kilit alınamadı, BELİRSİZ — yeniden koş); önce `cat /proc/loadavg`, 4'ün üstündeyse tek seferlik bekle; 30 dakikayı aşacak koşu ≤ 30 dk'lık parçalara bölünür (kullanıcı 02.12; kâhin-cari TZ başına ~25 dk). Kendi ağacında `ln -s {ANA}/node_modules node_modules` (`npm ci` YOK); tarayıcı gerekirse `PLAYWRIGHT_BROWSERS_PATH={SP}/pw-1194`. Tam `npm test` YOK. `pkill` / `killall` / joker `rm` YOK; yalnız kendi tam yolun silinir (ders 36). GIT_DIR / GIT_WORK_TREE VERME (ders 54). Disk `df -h /` 5 GB'ın altına düşmez (büyük kopyayı diske AÇMA, /dev/shm kullan); `free -g` boş < 2 GB iken yeni koşu başlatma. ÇALIŞAN ÖBÜR İŞLER (dokunma): devir yeri ajanı (`/dev/shm/d4a10-*`, `/dev/shm/d4a11-*`), doğrulama yardımcıları (`/dev/shm/dy1-*`, `/dev/shm/dy2-*`), D4a TUR 9 (`/dev/shm/d4a9-*`), ana oturumun kopyaları (`/dev/shm/bkt3-*`, `/dev/shm/k252-*`, `/dev/shm/se2-*`, `/dev/shm/kcse-*`, `/dev/shm/c6on-*`).
RAPOR (son iletin): her bulgu için sınıf (YÜKSEK / ORTA / DÜŞÜK), dosya:satır, betik yolu + çıktı (sayılarla), kök neden, eski kodda durum (GERİLEME mi, önceden var mı), en küçük düzeltme önerisi; para / kapama / rapor toplamı kuralı gerekiyorsa 'KULLANICIYA SORULMALI' (iki seçenek + öneri + sayılar; uç durumsa üçüncü seçenek 'Uç durum böyle kalsın (BİLİNEN SINIR)'); sonra DOĞRULANMADI ve DENENMEYEN; 'SONRAKİ SÜRÜME' (programı / kullanıcıyı etkilemeyenler — 20.11 kuralı; ama listenin bir program hatasını gizlemesi programı etkiler, sonraki sürüme BIRAKILMAZ). Bulgu yoksa açıkça 'YÜKSEK / ORTA YOK'. Okuduğun dosyaların listesi (bağımsızlık denetimi için). Betiklerini ve ham çıktılarını not defterinde bırak (ana oturum yeniden üretir).
"""

if __name__ == '__main__':
    yol = ANA + '/' + DEVAM + '/dk-kcse-istem.txt'
    open(yol, 'w', encoding='utf-8').write(DK)
    print('yazıldı', yol, len(DK))
