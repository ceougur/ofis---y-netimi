#!/usr/bin/env python3
# 2.5.2 BAĞIMLILIK ÖZETİ 20 — HIZ: DEVİR ÖN İZLEMESİ + TAKASLI DEVRİN ANA İŞ PARÇACIĞI AŞAMALARI (D BM-F-HIZ (2)(3); S-YER-1 = A: görev metni şimdi hazırlanır).
# H1 adımı: ölçüm + neden + YAZILABİLİR dosyalarda düzeltme + Devri Yenile turunun (D4c TUR 2) dosyalarındaki düzeltmeler için ÖNERİ YAMASI (uygulanmaz;
# D4c TUR 2 birleşince kısa H2 turunda uygulanır). Ajan D4a TUR 13 birleşince boşalan devir yerinde başlar (BM-SORU-11: en az bir devir ajanı).
# Ana oturum, 04.12.2026. Çalıştır: python3 -I docs/devir/2.5.2-DEVAM/hiz20-uret.py   (ÖNCE: etiket t252-hiz20-taban; BASLATMA20 başlatma anında doldurulur)
import sys
ANA = '/home/user/ofis---y-netimi'
exec(open(ANA + '/docs/devir/2.5.2-DEVAM/ortak.py', encoding='utf-8').read())
IS2 = open(ANA + '/docs/2.5.2-IS-LISTESI.md', encoding='utf-8').read()
TABAN_H = 't252-hiz20-taban'


def satir(anahtar, metin=IS2):
    i = metin.find(anahtar); assert i >= 0, anahtar
    assert metin.find(anahtar, i + 1) < 0, 'tekil değil: ' + anahtar
    b = metin.rfind('\n', 0, i) + 1; e = metin.find('\n', i)
    return metin[b:e].strip()


A20 = satir('20. Hız: devir ön izlemesi')
BM_F_HIZ = satir('— BM-F-HIZ ((f) birleşiminin hız kabulü')[2:]
BM_SORU_14 = satir('— S-YER-1 = A / BM-SORU-14')[2:]

BASLATMA20 = {
    'taban_ne': "ana oturumun sınama birleşimi = çalışma dalı f2024c0d7 (D4a TUR 12 + D5 TUR 1 birleşimi 4bc4c795d DAHİL) + D4a TUR 13 ucu 2d58526c3. D4a TUR 13 ana oturumca HENÜZ yeniden koşulmadı (AKIŞ sürüyor; bulgusu senin değil sonraki devir turunun). KİLİT 4b-2 BİRLEŞMEDİ (ajan çalışıyor; dosyaları aşağıda ÇALIŞAN İŞLER'de)",
    'calisan': "KİLİT 4b-2 ajanı (worktree .claude/worktrees/agent-a1c57e0beedb558c7, kopyaları /dev/shm/kilit4b2-*; yazdığı dosyalar: server/lib/obligation-queue.mjs, server/lib/obligation-input.mjs, server/routes/ledger.mjs, client/assets/hof-kural-farki.js, kilit iletisinin tek yer işlevi, kilit testleri) — bitince Devri Yenile turu (D4c TUR 2; kopyaları /dev/shm/d4c2-*, yedek dalı claude/ajan-252-d4c2) ve cari + muhasebe kâhini bakımı (kodu görmeyen ajan; /tmp/kahin-* ve test/bagimsiz/** — DOKUNMA) BAŞLAYACAK; ana oturumun D4a TUR 13 yeniden koşusu /dev/shm/ana-a13 (ölçümleri olcum.lock ile); eski ajan ağacı .claude/worktrees/agent-aa660861cba7cd284 (DOKUNMA)",
    'disk': "Başlarken (05.12 ~00:15 UTC): yük ~1,2 / 4 çekirdek, kullanılabilir bellek 11 GB, disk boş 6,9 GB. 1 M koşusu ANCAK kullanılabilir bellek ≥ 6 GB VE disk boş ≥ 5 GB iken (koşmadan hemen önce ölç, rapora yaz); değilse 1 M'yi 'DENENMEYEN — ortam' diye yaz.",
    'kuru_hedefler': "bitişte `git fetch origin claude/epic-thompson-w0lc2l claude/ajan-252-kilit4b2 claude/ajan-252-d4c2` (sonuncusu yoksa yaz) ile çekilen GÜNCEL uçlar: çalışma dalı, KİLİT 4b-2 yedek dalı, D4c TUR 2 yedek dalı (varsa)",
}

HIZ20 = f"""Sen DestekOfis projesinde HIZ AJANISIN (2.5.2, BAĞIMLILIK ÖZETİ 20 — H1 adımı): devir ön izlemesinin ve takaslı (iki dosyalı) devrin ANA İŞ PARÇACIĞINI durduran aşamaları. Program kodunu yazarsın (yalnız aşağıdaki DOSYA SINIRI içinde). Eforun high. Yanıtın Türkçe. Temiz bağlamla YALNIZ bu işi yaparsın (ders 46).

{KURALLAR_KULLANICI}

{hazirlik(taban=TABAN_H, taban_ne=BASLATMA20['taban_ne'])}
3. Sonra oku: iş listesi D'nin şu satırları (AYNEN aşağıda — bu işin tanımı bunlardır):
   - A tablosu satırı: {A20}
   - {BM_F_HIZ}
   - {BM_SORU_14}
   Ve CLAUDE.md dersleri 15, 47, 52, 53 (hız işinin kuralları — TAMAMI).

## AMAÇ (kabul ölçütü — BM-F-HIZ (2)(3))
(a) 100 bin satırlık şirkette (001 düzeni) devir ön izlemesi ve takaslı devrin HER aşamasında (ön izleme, başlat, kopya, yeni yıl, bitiş / takas) ANA İŞ PARÇACIĞININ olay döngüsü en çok gecikmesi ≤ 50 ms (bugün ölçülen: ön izleme 125, başlat 119, KOPYA 650, yeni yıl 243 ms). (b) 1 M para satırlı şirkette devrin toplam süresi ≤ 5 dk (ölçülmedi; tahmin 8–9 dk). (c) SONUÇ DEĞİŞMEZ: devirli dosyanın sayıları, arşiv, yeni yıl dosyası, Devir Raporu (ekran = PDF = Excel) eski ↔ yeni AYNI (zaman / kimlik alanları hariç) — eşdeğerlik testi (ders 47). (d) Var olan hiçbir yol kötüleşmez (ders 53 (a)): Devri Geri Al, devirsiz açılış, yedek / geri yükleme süreleri önce / sonra aynı kopyayla.
Ölçüt tutturulamıyorsa KODLAMAYI ZORLAMA: ölçülen en iyi değer + kalan engel + seçenekler raporun 'KULLANICIYA SORULMALI' bölümüne (BM-F-HIZ (3): BİLİNEN SINIR olarak kullanıcıya sorulur; hız bütçesi ürün kararıdır).

## İŞ (sırayla)
1. ÖLÇÜM (ÖNCE, kod değişmeden — ders 47, 52): 100 bin veri ana oturumun hazır kopyasından: `{SP}/ana-kabul/temiz-100k` (YALNIZ OKU — kendi `/dev/shm/hiz20-veri/` kopyana al; aslına yazma). Her aşamanın süresi + ana iş parçacığı olay döngüsü en çok / ortanca (ör. `perf_hooks.monitorEventLoopDelay`, 10 ms çözünürlük) + aşamanın içindeki alt adımlar (hangi çağrı ana iş parçacığında kaç ms — profil ya da ince zaman damgası). 650 ms'lik KOPYA durmasının NEDENİ ölçümle bulunur (BM-F-HIZ (2): "önce ölçümle bulunur"); tahminle düzeltme yazılmaz. Her ölçüm: `flock -x -w 3600 {SP}/olcum.lock <komut>` altında, başta ve sonda `cat /proc/loadavg` rapora; 1 dk ortalama yük 2'nin (çekirdek sayısının yarısı) üstündeyse ölçüm GEÇERSİZ, yinele (ders 52). Her yol en az 3 kez, ortanca.
2. 1 M VERİ: programın KENDİ ölçek aracıyla üretilir (test kuralı: test verisi programın kendi ürettiği veridir; `tools/` altındaki ölçek / sürüm verisi araçlarından hangisinin 1 M para satırı ürettiğini koddan bul — `tools/**` YALNIZ ÇALIŞTIRILIR, değiştirilmez). Önce küçük örnekle (ör. 100 bin) üretim süresini ve dosya boyutunu ölç, 1 M'yi tahmin et. 1 M kopyası YALNIZ `free -g` kullanılabilir ≥ 6 GB ve disk ≥ 5 GB iken açılır; aynı anda en çok BİR büyük kopya; takaslı devir kopyayı ikiye katlar — hesabını önceden yaz. Koşullar sağlanmazsa 1 M ölçümünü YAPMA: raporda DENENMEYEN + ana oturumun koşacağı tek satırlık komut (veriyi üretme + ölçme) + tahmini süre / boyut. 1 M ölçümü 30 dk'yı aşacaksa parçalara böl (üretim / ön izleme / devir ayrı parçalar).
3. DÜZELTME (yalnız DOSYA SINIRI'nın YAZILIR kısmında): ana iş parçacığını durduran işi iş parçacığına taşı ya da parçala (olay döngüsüne sıra veren dilimler — AMA atomik yazmada olay döngüsüne sıra VERİLMEZ, ders 47: işlem (transaction) yarıda bırakılıp başka isteğe yol verilmez); büyük sonucu ana iş parçacığına bir kerede aktarma yerine özet + sayfalı okuma; senkron dosya kopyası yerine iş parçacığında / akışla kopya — hangisi ölçümle gerekçelendiyse. Her düzeltme: önce küçük senaryoda eşdeğerlik testi (eski ↔ yeni aynı sonuç), sonra 100 bin veride aynı kopyayla önce / sonra ölçüm.
4. ÖNERİ YAMASI (DOSYA SINIRI'nın YAZILMAZ kısmı — Devri Yenile turunun dosyaları): gereken düzeltme orada ise KODA UYGULAMA. `docs/kanit/<bugünün tarihi>/hiz20-oneri/` altına: (i) `git diff` biçiminde öneri yaması (taban {TABAN_H}'a uygulanır hâli), (ii) neden + ölçüm (önce / sonra — yamayı KENDİ ayrı kopyanda uygulayıp ölçtüğün sayılar; kopya `/dev/shm/hiz20-oneri/`, ana ağacına girmez), (iii) yamanın eşdeğerlik testi (test dosyası olarak yazılır; YAZILIR alandaysa ağacına commit'lenir, değilse öneri klasöründe). Bu yamalar Devri Yenile turu birleşince kısa H2 turunda uygulanır (ana oturumun kararı) — yamanın dokunduğu işlev / satır aralıklarını rapora yaz ki H2 yeniden tabana oturtabilsin.
5. EŞDEĞERLİK + KOMŞULAR: değişen her yol için eşdeğerlik testi (100 bin veride arşiv + yeni yıl dosyası + Devir Raporu eski ↔ yeni; sayılar veri tabanından okunur — ders 3, 12); komşular `git grep` taramasıyla (ders 10: aynı yardımcıyı kullanan her yol — Devri Geri Al, ön izleme raporunun PDF / Excel'i, şirket kopyası / yedek yardımcıları kullanılıyorsa yedek / geri yükleme testleri ve şema kapısı).
6. HIZ TABLOSU (rapora): her yol × (önce, sonra) × (toplam süre ortanca, olay döngüsü en çok, yük) — 100 bin; 1 M ölçüldüyse o da. Kötüleşen yol varsa düzeltmeyi GERİ AL ya da DUR (ders 53 (a): kötüleşen birleşmez).

## DOSYA SINIRI
YAZILIR: `server/lib/devir/plan.mjs`, `plan-reader.mjs`, `plan-worker.mjs`, `kurallar.mjs`, `report.mjs` YALNIZ rapor üretiminin hızı (satır / sütun / metin DEĞİŞMEZ), `server/lib/devir/preflight.mjs` (kural farkı fişi bloğu HARİÇ — o Devri Yenile turunun); yeni dosya açabilirsin (`server/lib/devir/` altında, adı `hiz-` ya da işini anlatan); yeni testler `test/` altında (yeni dosya, adı `devir-hiz-…`).
YAZILMAZ (yalnız OKU; düzeltme gerekirse İŞ 4'teki ÖNERİ YAMASI): Devri Yenile turunun (D4c TUR 2) dosyaları — `server/lib/devir/apply.mjs`, `swap.mjs`, `devir-worker.mjs`, `undo.mjs`, `iletiler.mjs`, `renew.mjs`, `archives.mjs`, `archive-open.mjs`, `server/routes/devir.mjs`, `server/app.mjs`, `server/lib/ledger-vouchers.mjs`, `server/lib/ledger-snapshots.mjs`, `server/lib/companies.mjs`; tek borç sırası ve para çekirdeği (`server/lib/obligation-*.mjs`, `server/lib/general-ledger.mjs`, `server/lib/ledger-opening.mjs`, `server/lib/integrity.mjs`, `server/lib/accounts.mjs`); `client/**` (ekran Devri Yenile ekran turunun); kâhin ve sürücü (`test/bagimsiz/**`); göç dosyaları; `.github/**`, `package.json`, `tools/**`.
SAYILARI DEĞİŞTİREN düzeltme YASAK: bir hız düzeltmesi herhangi bir tutarı, satır sayısını, sırayı ya da iletiyi değiştiriyorsa DUR — 'BAŞ MİMAR KARARI GEREKİYOR' (para / defter kuralı ise 'KULLANICIYA SORULMALI', ders 43).
BİTİŞTE KURU BİRLEŞİM (ZORUNLU, rapora): `git merge-tree --write-tree HEAD <hedef>` — {BASLATMA20['kuru_hedefler']} için ÇAKIŞMASIZ; çakışma varsa senin tarafını daralt ve rapora yaz.

ÇALIŞAN ÖBÜR İŞLER (dokunma): {BASLATMA20['calisan']} Kendi kopyaların `/dev/shm/hiz20-*` ve not defterinde `{SP}/hiz20/`. {BASLATMA20['disk']} Büyük veriyi DİSKE AÇMA, `/dev/shm` kullan (bellektir: kopma ve yenilemede silinir — ölçüm sonucunu hemen commit'le); bitmiş kopyayı TAM yolla sil. BELLEK: `free -g` kullanılabilir < 2 GB iken yeni 100 bin kopyası açma; aynı anda en çok BİR büyük kopya. Ölçüm kilidi ortak (`{SP}/olcum.lock`); başka bir ajan ölçüm yapıyorsa sıranı bekle, kilidi zorlama. Ölçümlerin ÜÇ ajanın çalıştığı makinede yapılır: yükü 2'nin altına inen anı bekle (tek seferlik `timeout 1800 bash -c 'until [ "$(cut -d" " -f1 /proc/loadavg | cut -d. -f1)" -lt 2 ]; do sleep 30; done'`, kilidi ALMADAN önce); 30 dk içinde inmezse ölçümü ana oturuma bırak (DENENMEYEN + komut).

{kurallar('hiz20', kod=True, taban=TABAN_H)}

{rapor(kod=True)}
Bu işe özel ek (raporun başında): ölçülen neden (aşama aşama, hangi çağrı ana iş parçacığında kaç ms); yapılan düzeltmeler ve ÖNERİ YAMALARI (yol, işlev, satır aralığı, ölçülen kazanç); hız tablosu; kabul ölçütü (a)–(d) TUTTU / TUTMADI / ÖLÇÜLMEDİ; H2 için kısa görev listesi.
"""

if __name__ == '__main__':
    taslak = '--taslak' in sys.argv
    if not taslak:
        assert '[doldurulacak' not in HIZ20, 'BASLATMA20 doldurulmadı (taslak için --taslak)'
    ad = 'hiz20-istem-taslak.txt' if taslak else 'hiz20-istem.txt'
    yol = ANA + '/' + DEVAM + '/' + ad
    open(yol, 'w', encoding='utf-8').write(HIZ20)
    print('yazıldı', yol, len(HIZ20))
