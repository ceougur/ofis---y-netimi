#!/usr/bin/env python3
# 2.5.2 BİRLEŞİM (f) — D4b TUR 2 + D4c TUR 1 için TEK dar kontrol görev metni: dk-f-istem.txt — fark t252-kl-birlesim..t252-d4a2-taban (docs dışı).
# Mİ-2 (d) + BKT-1 aynı sınama ağacında ama AYRI dar kontrolde (bu farkın dışında). Kararlar 2.5.1 / 2.5.2 iş listelerinden AYNEN (d4c1-uret.py'nin çekim bölümü AYNEN).
# Düzeltme ajanlarının görev metni / raporu / tasarım notu / kanıtı ve ana oturumun yeniden koşu kanıtı / birleşim notu (BM-F-0) VERİLMEZ (prensip §3; 'iki hazırlık yolu
# ayrışıyor mu' sorusu ana oturumun durağan karşılaştırmasından BAĞIMSIZ değerlendirilsin diye). Ana oturum, 03.12.2026.
# Çalıştır: python3 -I docs/devir/2.5.2-DEVAM/dk-f-uret.py   (ÖNCE: etiketler t252-kl-birlesim = 7ca05f6c, t252-d4a2-taban = f8427f47)
import subprocess
ANA = '/home/user/ofis---y-netimi'
_d4c1 = open(ANA + '/docs/devir/2.5.2-DEVAM/d4c1-uret.py', encoding='utf-8').read()
_son = "TABAN = 't252-d4c1-taban'"
assert _d4c1.count(_son) == 1, 'd4c1 çekim bölümü bulunamadı'
exec(_d4c1[:_d4c1.index(_son)])  # d4b2 çekimi (ortak.py + 2.5.1 çekimleri: ZINCIR, NEDEN, K_0707, K_KD, PD, … ; P15, BM_D4B, YER_252, WA_252, BM_D4B1, Q_D4B1) + BM_D4B2, BM_D4C1_0
BM_D4C1 = satir('BM-D4C1 (D4c TUR 1 raporu', IS2)
Q_D4B2 = satir('S-D4B2-1 (SORULACAK', IS2)
Q_YEN = satir('S-YEN-1 (SORULACAK', IS2)
for _e in ('t252-kl-birlesim', 't252-d4a2-taban'):
    assert subprocess.run(['git', '-C', ANA, 'rev-parse', '--verify', '-q', _e], capture_output=True).returncode == 0, 'etiket yok: ' + _e

AD = 'dk-f'
ARALIK = 't252-kl-birlesim..t252-d4a2-taban'
YASAK = ("düzeltme ajanlarının görev metinleri, raporları ve tasarım notları (`docs/devir/2.5.2-DEVAM/d4b2-*`, `d4c1*`, `d4c-yenile-tasarim.md`, `d4a2-*`, `d4b1-*`, `d4a1-*`), "
         "kanıtları (`docs/kanit/2026-12-02/d4b2*`, `docs/kanit/2026-12-02/d4c1*`, `docs/kanit/2026-12-03/d4c1*`, `docs/kanit/2026-12-03/d4b2*`), ana oturumun yeniden koşu kanıtı ve not defteri "
         "(`docs/kanit/2026-12-03/ana-f/`, `" + SP + "/k252-f/`); iş listesinin KAYIT dosyası; muhasebe kâhininin MODEL kodu `test/bagimsiz/muhasebe/**` (sürücüyü — "
         "`test/bagimsiz/muhasebe-surucu/**` — okuyabilir ve koşabilirsin)")
DK = f"""Sen DestekOfis projesinde bağımsız DAR KONTROL incelemecisisin — 2.5.2 BİRLEŞİM (f)'nin DEVİR kısmı: D4b TUR 2 (takaslı devir + 001 hazırlığı + Windows taşıma) ve D4c TUR 1 (Devri Geri Al + WhatsApp kabul testi) (eforun high); yalnız HATA ararsın, düzeltme / commit / push YAPMAZSIN, çalışma ağacının izlenen dosyalarına dokunmazsın. Yanıtın Türkçe. Kendi arka plan işin sürerken rapor vermeden BİTİRME — uzun koşuyu arka planda başlattıysan bitişini ön planda bekle (`timeout 580 tail --pid=<pid> -f /dev/null`).

ÖNCE oku: `CLAUDE.md` (anayasa, test kuralı, dersler 1–57, DEVİR NEDEN DURDU), `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md` (TAMAMI — §3 senin kuralların); tasarım ve plan (kararların dayanağı — okunur): `docs/devir/DEVIR-PLANI.md`, `docs/devir/D3-D4-TASARIM.md` (§4 — devrin uygulanması, takas, 001 hazırlığı, §4.7 Devri Geri Al), `docs/devir/D2-ALTYAPI-TASARIM.md` (bakım kipi, yedek, şirket dosyaları). OKUMA (bağımsızlık — prensip §3): {YASAK}.
KAPSAM (DURMA KURALI — yalnız bu fark): depo {ANA}; kendi ağacında `git reset --hard t252-d4a2-taban` ve `git log --oneline -1` ile doğrula; `git diff {ARALIK} -- . ':!docs'`. Fark iki devir turunun birleşimidir: (1) D4b TUR 2 — devrin takaslı uygulanması (kopyada üretilen yeni yıl dosyasının canlı dosyayla yer değiştirmesi, eski yılın arşive taşınması), 001 (ana şirket dosyası) için yeniden başlatmalı hazırlık, bakım kipi, Windows'ta kilitli dosyada yeniden denemeli taşıma, yarıda kesilme noktaları; (2) D4c TUR 1 — Devri Geri Al (zorunlu 'Devri Geri Al Öncesi' yedeği, devirden sonra girilen kayıtların sayımı ve ikinci onay, 001'de kendi hazırlığıyla yeniden başlatma, açılışta uygulanma) + WhatsApp'ın devirli dosyada bugünkü kurallarla sürdüğünün kabul testi. Aynı sınama ağacındaki Mİ-2 (rapor) ve BKT-1 (tarih kutuları) bu farkın DIŞINDA (ayrı dar kontrol). Eski kod = `t252-kl-birlesim` (D4b TUR 1 dahil, D4b TUR 2 / D4c TUR 1 yok).
KULLANICI KARARLARI VE BAŞ MİMAR KARARLARI (AYNEN):
- TEK BORÇ SIRASI ZİNCİRİ: {ZINCIR}
- DEVİR NEDEN DURDU: {NEDEN}
- {K_0707}
- {K_KD}
- P-D BAŞ MİMAR KARARLARI: {PD}
- D4 ÖN KOŞULLARINDAN D4b'YE KALAN: {P15}
- {YER_252}
- DEVİR YERİ SIRASI: {BM_D4B}
- WHATSAPP DEVİRDE: {WA_252}
- D4b TUR 1: {BM_D4B1}
BU FARKA ÖZGÜ (2.5.2, AYNEN):
{BM_D4B2}
{BM_D4C1_0}
{BM_D4C1}
AÇIK SORULAR (yanıtlanmadı — bugünkü davranış KODDA kalır; bunları bulgu sayma, yalnız soruyla tutarlı mı ve farkın sorunun DIŞINA taşan bir etkisi var mı bak):
{Q_D4B1}
{Q_D4B2}
{Q_YEN}
{KURALLAR_KULLANICI}
BAŞ MİMAR YORUMLARI (DEĞERLENDİR — karar metnine uyuyor mu; uymuyorsa ya da iki okuma çıkıyorsa raporda 'KULLANICIYA SORULMALI'): (a) BM-D4C1 (1)'in ŞARTI: üç hazırlık yolu — bugünkü genel geri yükleme, devrin 001 takası, Devri Geri Al'ın 001 hazırlığı — işaret dosyasının alanlarında, açılıştaki uygulamada (üç türün ayrıştırılması), bakım izinin temizlenmesinde, WhatsApp'ın durdurulup durdurulmamasında ve yarıda kesilmede AYRIŞIYOR mu; ayrışma varsa hangisi kararla (Geri Al = bugünkü geri yükleme gibi; WHATSAPP DEVİRDE kararı) çelişiyor — GERÇEK programda üçünü de yeniden başlatmayla uçtan uca koş, sayıyla karşılaştır; (b) BM-D4B2-2'nin gerekçeli sapması (001 hazırlığında devir denetimi AÇIK): kapalıyken hazırlık yazılıp süreç ölünce K yılının hiçbir dosyada kalmaması gerçekten yeniden üretilebiliyor mu, açıkken yeni bir kilitlenme / çıkışsız durum doğuyor mu; (c) kilit paketinin dar kontrolünde DOĞRULANMADI kalan yorum: devir uygulayıcısının kilit tarihini iz bırakmadan yazdığı yerler — takaslı devirde ve Devri Geri Al'da Dönem Kilidi'nin iz zinciri (kilit geçmişi) kopuyor mu; kopuyorsa ekranda ya da hesapta görünür bir etkisi var mı (Kilit kartı, Kural Farkı ekranı, kilit sonrası açık kalem okuması) — uçtan uca kurgula, sayıyla; (d) 'devirden sonra girilen kayıt' sayımının (BM-D4C1 (2)) tanımı: eklenen / değişen / silinen kayıtlar doğru sayılıyor mu (ayar, iz, arşiv, Mutabakat Günlüğü sayılmamalı); sayım yanlışsa kullanıcı yanlış bir uyarıyla onay veriyor demektir; (e) Devri Geri Al'dan sonra yeniden devir: BM-D4B2-1'in takas şartı (bekleyen sınıfı durdurur) Geri Al → yeniden devirde de aynı mı.
NE ARA: (1) TAKAS VE HAZIRLIK — yarıda kesilme her adımda (yeni dosya yazıldı / taşındı / arşive alındı / işaret yazıldı / yeniden başlatma öncesi ve sonrası): veri kaybı, iki yılın aynı anda canlı kalması, çıkışsız bakım kipi; kilitli dosya (Windows'u benzetemezsin — kodun yeniden deneme yolunu ve vazgeçme iletisini oku, Linux'ta zorlanabilen kısmını zorla); disk dolu; aynı anda iki istek (çift tıklama, iki sekme, iki kullanıcı); 002'de ve 001'de ayrı ayrı; yedekleme sırasında devir; (2) DEVRİ GERİ AL — geri alınan dosyanın sayıları devirden ÖNCEKİ hâliyle birebir mi (cari bakiyeleri, kasa, banka, stok, defter); zorunlu yedek alınamazsa ne oluyor; iki kez Geri Al; Geri Al'dan sonra yeniden devir; devirden sonra girilen kayıtlar 'Devri Geri Al Öncesi' yedeğinde gerçekten duruyor mu (yedekten açıp say); 001'de yeniden başlatmalı yol; (3) DEVİR NEDEN DURDU — her ret / durma nedeninin iletisi dört alanlı açık Türkçe mi (ne oldu / neden / ne yapmalı / nereye; iç kod / İngilizce yok), birden çok neden birlikte mi listeleniyor; (4) WHATSAPP — devirden sonra ve Geri Al'dan sonra 'kime kaç kez' bugünkü kurallarla mı (gönderilmiş hatırlatmanın yeniden gitmemesi, kuyruktaki işin akıbeti); (5) KOMŞULAR (ders 10, 17) — bugünkü genel geri yükleme, şirket verisini sıfırlama, yedek → geri yükle, şema sürüm kapısı, eski sürüm verisi (v2.4.9 / v2.5.0 GERÇEK koduyla üretilmiş — `git worktree add --detach`) üzerinde devir + Geri Al; (6) TESTLERİN DİŞİ — farkın yeni testleri eski kodda (t252-kl-birlesim) kırmızı mı ve kırmızının NEDENİ beklenen mi (ders 38); yakalanmayan bir bozma (mutant) bulursan eksik test olarak yaz.
YÖNTEM: prensip §3 — her bulgu GERÇEK programda betikle zorla üretilir (`HUKUK_LICENSE_URL=http://127.0.0.1:9`; gerçek dış servis YOK), çıktıda sayı; eski kod AYRI SEYREK kopyada (/dev/shm bellektir: `git worktree add --detach --no-checkout /dev/shm/{AD}-eski t252-kl-birlesim` → `git -C <yer> sparse-checkout set server client test tools package.json package-lock.json` → `git -C <yer> checkout`; ders 23, 54; işin bitince `git worktree remove` zorlamasız); not defterin BENZERSİZ: `{SP}/{AD}/` (ders 25). Koşular `flock -s -w 3600 {SP}/olcum.lock timeout -k 5 <sn> <komut>`; önce `cat /proc/loadavg`, 4'ün üstündeyse tek seferlik bekle; 30 dakikayı aşacak koşu ≤ 30 dk'lık parçalara bölünür (kullanıcı 02.12, AYNEN: "kapsayıcı kopmasına önlem olarak sen ve ajanlar 30 dakikayı geçecek testleri bölerek yapın"). `node_modules` için `ln -s {ANA}/node_modules node_modules` (`npm ci` YOK); tarayıcı `PLAYWRIGHT_BROWSERS_PATH={SP}/pw-1194`. Tam `npm test` YOK; hız ölçümü YOK (ana oturum ölçer — BM-D4B2 (7)). 100 bin satırlık temiz veri: `{SP}/ana-kabul/temiz-100k` (OKUNUR, YAZILMAZ; kopyası kendi klasöründe). `pkill` / `killall` / joker `rm` YOK; yalnız kendi tam yolun silinir (ders 36). GIT_DIR / GIT_WORK_TREE VERME (ders 54). Disk 5 GB'ın altına düşmez.
RAPOR (son iletin): her bulgu için sınıf (YÜKSEK / ORTA / DÜŞÜK), dosya:satır, betik yolu + çıktı (sayılarla), kök neden, eski kodda durum (gerileme mi, önceden var mı), en küçük düzeltme önerisi ve hangi devir turuna girmesi gerektiği (D4b DÜZELTMESİ / D4c TUR 2 / ayrı küçük tur); para / kapama / defter kuralı gerekiyorsa 'KULLANICIYA SORULMALI' (iki seçenek + öneri + sayılar; uç durumsa 'Uç durum böyle kalsın (BİLİNEN SINIR)'); her baş mimar yorumu (a)–(e) için ayrı hüküm; sonra DOĞRULANMADI ve DENENMEYEN; 'SONRAKİ SÜRÜME' (programı / kullanıcıyı etkilemeyenler — 20.11 kuralı). Bulgu yoksa açıkça 'YÜKSEK / ORTA YOK'. Okuduğun dosyaların listesi (bağımsızlık denetimi için). Betiklerini ve ham çıktılarını not defterinde bırak (ana oturum yeniden üretir).
"""

if __name__ == '__main__':
    yol = ANA + '/' + DEVAM + '/dk-f-istem.txt'
    open(yol, 'w', encoding='utf-8').write(DK)
    print('yazıldı', yol, len(DK))
