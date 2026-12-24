# 2.5.4 görev metinlerinin ORTAK bölümü (22.12.2026; docs/devir/2.5.3-DEVAM/ortak.py'nin KISA hâli — kullanıcının token isteği, 2.5.3 iş listesi D BM-253-TOKEN).
# İLKE: CLAUDE.md her ajana KENDİLİĞİNDEN yüklenir → orada yazılı kural burada TEKRARLANMAZ, yalnız adıyla / ders numarasıyla anılır. Burada yalnız CLAUDE.md'de
# olmayan ortam ayrıntısı durur. Kural gevşetilmedi: önceki metnin her maddesi ya CLAUDE.md'de ya aşağıda.
# Kullanım: istem-uret.py bu dosyayı exec eder; çıktı docs/devir/2.5.4-DEVAM/<ad>-istem.txt (göndermeden önce okunur — ders 56).
SP = "/root/destek-ortam"
ANA = "/home/user/ofis---y-netimi"
SURUM = "254"
DEVAM = "docs/devir/2.5.4-DEVAM"
TABAN = "t254-taban"

def hazirlik(ad, kod=True, taban=None, prensip=False):
    taban = taban or TABAN
    s = f"""## Hazırlık
1. Kendi ağacında (kendi commit'in YOKKEN) `git reset --hard {taban}`, `git log --oneline -1` ile doğrula; tutmuyorsa DUR ve bildir. HEMEN ardından ağacı küçült (1,5 GB → ~0,1 GB): `git sparse-checkout set --no-cone '/*' '!/docs/kanit/'` (kanıtını `git add --sparse docs/kanit/<bugün>/…` ile eklersin). `ln -s {ANA}/node_modules node_modules` (`npm ci` YOK). Çalışma klasörün `{SP}/{ad}`, geçici klasörün `{SP}/{ad}/tmp` (`/tmp` ve `/dev/shm` KULLANILMAZ).
2. CLAUDE.md bağlamında zaten yüklü; YENİDEN OKUMA, kurallarını (dersler, yazım düzeni, Açık iş'in süren esasları) uygula. Oku: `{DEVAM}/{ad}-girdi.md` (işinin tamamı orada)."""
    if prensip:
        s += " Ayrıca `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md`."
    s += " İş listelerinin, KAYIT'ın ve planın başka bölümlerini okuma; başka paketin işini yapma."
    if kod:
        s += " Kâhin MODEL dosyaları okunmaz, `test/bagimsiz/**` yazılmaz."
    return s

def kurallar(ad, kod=True, taban=None, ana_yanit_dk=90):
    taban = taban or TABAN
    s = f"""## Ortak kurallar (CLAUDE.md'ye EK)
- KAYDET: bitmiş her adımı ve rapor taslağının her bölümünü hemen commit et (`git add <yol>`) ve gönder: `git push origin HEAD:refs/heads/claude/ajan-{SURUM}-{ad}` (ağ hatasında 2 / 4 / 8 / 16 sn, zorlama yok). Çalışma dalına, master'a, etiketlere gönderme. Commit sonundaki iki satır CLAUDE.md 'Güvenlik ve süreç'teki gibi.
- ANA YANIT ≤ {ana_yanit_dk} dk: düzeltme + çekirdek testleri + eski kod kırmızısı gönderilince rapor taslağının başına 'ANA YANIT HAZIR: <commit> (<saat UTC>)' yaz; ana oturum oradan yeniden koşar. 'Bitir ve raporla' gelirse yarım kalanı DENENMEYEN'e yazıp raporla.
- SEN KOŞARSIN: değişen alanın testleri, eski kodda kırmızı, para çekirdeğinde 3–5 mutant, kendi yeni / değişen ekran senaryon. ANA OTURUM / CI KOŞAR: tam `npm test`, e2e yığını, komşu taraması (listesini `git grep` ile çıkarıp rapora yaz), tohum, kâhin karşılaştırması, gerçek veri, hız.
- KOŞU: `HUKUK_LICENSE_URL=http://127.0.0.1:9 TMPDIR={SP}/{ad}/tmp KANIT_DIR=<kendi klasörün> bash {SP}/yuk-yer.sh timeout -k 5 <sn> node tools/kanit.mjs kos {ad}-<ad> -- <komut>` (makinede aynı anda en çok 3 koşu; yer yoksa KENDİSİ bekler, bekleme süre sınırına girmez; çıkış 75 = koşulmadı); tarayıcı `PLAYWRIGHT_BROWSERS_PATH={SP}/pw-1194`; uzun koşu arka planda. Bitişini ÖN PLANDA bekle: `timeout 580 tail --pid=<pid> -f /dev/null`; arka plan işin sürerken rapor verip bitirme (turun biterse yeniden uyanman garanti değil). 30 dakikayı aşacak koşuyu parçalara böl; eksik parça = BELİRSİZ.
- BELLEK / DİSK: bütün ajanlar tek bellek grubunu paylaşır; öldürülen koşu ('Killed', sinyal 9) BELİRSİZ, yeniden koşulur. Disk 5 GB'ın altına düşmez. İşin bitince yalnız kendi klasörlerini TAM yoluyla sil, kopyalarını `git worktree remove --force <tam yol>` ile kaldır.
- Para / kapama / defter kuralı ayrışması KODLANMAZ: raporda 'KULLANICIYA SORULMALI' (seçenekler + öneri + her okumada hangi sayı ne olur). Mimari seçim: 'BAŞ MİMAR KARARI GEREKİYOR'.
- Rapor taslağı `{DEVAM}/{ad}-rapor.md`; SON İLETİN o raporun özetidir (en çok 60 satır), ayrıntı dosyada kalır."""
    if kod:
        s += f"""
- TEST: eski kod kopyası `git worktree add --no-checkout --detach {SP}/{ad}/eski {taban}`, sonra o klasörde aynı `sparse-checkout set` ve `git checkout` (tam kopya diski doldurur), içine yalnız YENİ test dosyaları; yeni / değişen testler TZ=UTC ve TZ=Europe/Istanbul; "bugün"ü okuyan ekran testi `test/fixtures/surec-saati-sabah.mjs`'i İLK içe aktarır. Kabul verisi için DERS 59 TABLOSU (test · beklenen sayı · ayırt ettiği yanlış yollar).
- Kanıt `docs/kanit/<bugün>/{ad}-*`, ayrı 'Kanıt:' commit'iyle.
- YASAK (metnin açıkça izin vermedikçe): kılavuz, `.github/**`, `package.json`, `tools/**`, göç dosyaları. Yeni ekran senaryosu ci.yml'ye eklenmez; raporda 'CI listesine eklenecek'."""
    return s

DEVIR_NEDEN = "Devire dokunan işte CLAUDE.md 'DEVİR NEDEN DURDU' kuralı AYNEN: değişen her cümle raporda önce → sonra yazılır."

def rapor(kod=True):
    if kod:
        return """## Rapor
Değişen her gözlenebilir davranış (önce → sonra, ekran adı ve örnek sayıyla); değişen dosyalar; madde tablosu (madde · yapılan · test · durum); eski kodda kırmızı NEDENİ + yeni kodda yeşil (iki TZ); DERS 59 ve mutant tabloları; KOMŞU LİSTESİ; ekran görüntüleri; KULLANICIYA SORULMALI; BAŞ MİMAR KARARI GEREKİYOR; SONRAKİ SÜRÜME; DENENMEYEN / DOĞRULANMADI; commit'ler ve yedek dalının ucu."""
    return """## Rapor
Önce sonuç (3–5 cümle), sonra kanıt; KULLANICIYA SORULMALI; BAŞ MİMAR KARARI GEREKİYOR; DOĞRULANMADI; yedek dalının ucu."""
