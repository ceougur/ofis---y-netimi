# 2.5.5 görev metinlerinin ORTAK bölümü (23.12.2026; docs/devir/2.5.4-DEVAM/ortak.py'den). İLKE: CLAUDE.md her ajana KENDİLİĞİNDEN yüklenir → orada yazılı kural burada TEKRARLANMAZ.
# Kullanım: kod-uret.py bu dosyayı exec eder; çıktı docs/devir/2.5.5-DEVAM/kod-<ad>-istem.txt (göndermeden önce okunur — ders 56).
SP = "/root/destek-ortam"
ANA = "/home/user/ofis---y-netimi"
SURUM = "255"
DEVAM = "docs/devir/2.5.5-DEVAM"
TABAN = "t255-taban"
ZEMIN = "t255-zemin"
ISKELET = "t255-iskelet"

def hazirlik(ad, taban, okunacak=()):
    ek = "".join(f", `{DEVAM}/{x}`" for x in okunacak)
    return f"""## Hazırlık
1. Kendi ağacında (kendi commit'in YOKKEN) `git reset --hard {taban}`, `git log --oneline -1` ile doğrula; tutmuyorsa DUR ve bildir. HEMEN ardından ağacı küçült (1,5 GB → ~0,1 GB): `git sparse-checkout set --no-cone '/*' '!/docs/kanit/'` (kanıtını `git add --sparse docs/kanit/<bugün>/…` ile eklersin). `ln -s {ANA}/node_modules node_modules` (`npm ci` YOK). Çalışma klasörün `{SP}/{ad}`, geçici klasörün `{SP}/{ad}/tmp` (`/tmp` ve `/dev/shm` KULLANILMAZ).
2. CLAUDE.md bağlamında zaten yüklü; YENİDEN OKUMA, kurallarını (dersler, yazım düzeni, Açık iş'in süren esasları) uygula. Oku: `{DEVAM}/{ad}-girdi.md`{ek} (işinin tamamı orada). İş listelerinin, KAYIT'ın ve planın başka bölümlerini okuma; başka paketin işini yapma. Kâhin MODEL dosyaları okunmaz, `test/bagimsiz/**` yazılmaz."""

def kurallar(ad, taban, ana_yanit_dk=90):
    return f"""## Ortak kurallar (CLAUDE.md'ye EK)
- KAYDET: bitmiş her adımı ve rapor taslağının her bölümünü hemen commit et (`git add <yol>`) ve gönder: `git push origin HEAD:refs/heads/claude/ajan-{SURUM}-{ad}` (ağ hatasında 2 / 4 / 8 / 16 sn, zorlama yok). Çalışma dalına, master'a, etiketlere gönderme. Commit sonundaki iki satır CLAUDE.md 'Güvenlik ve süreç'teki gibi.
- ANA YANIT ≤ {ana_yanit_dk} dk: kod + çekirdek testleri + eski kod kırmızısı gönderilince rapor taslağının başına 'ANA YANIT HAZIR: <commit> (<saat UTC>)' yaz; ana oturum oradan yeniden koşar. Daha uzun süren işte biten her SIRA adımını aynı satıra ekle. 'Bitir ve raporla' gelirse yarım kalanı DENENMEYEN'e yazıp raporla.
- SEN KOŞARSIN: değişen alanın testleri, eski kodda kırmızı, para / defter kuralında 3–5 mutant, kendi yeni / değişen ekran senaryon. ANA OTURUM / CI KOŞAR: tam `npm test`, e2e yığını, komşu taraması (listesini `git grep` ile çıkarıp rapora yaz), tohum, kâhin karşılaştırması, gerçek veri, hız.
- KOŞU: `HUKUK_LICENSE_URL=http://127.0.0.1:9 TMPDIR={SP}/{ad}/tmp KANIT_DIR=<kendi klasörün> bash {SP}/yuk-yer.sh timeout -k 5 <sn> node tools/kanit.mjs kos {ad}-<ad> <komut>` (makinede aynı anda en çok 3 koşu; yer yoksa KENDİSİ bekler, bekleme süre sınırına girmez; çıkış 75 = koşulmadı → yeniden başlat); tarayıcı `PLAYWRIGHT_BROWSERS_PATH={SP}/pw-1194`; uzun koşu arka planda. Bitişini ÖN PLANDA bekle: `timeout 580 tail --pid=<pid> -f /dev/null`; arka plan işin sürerken rapor verip bitirme. 30 dakikayı aşacak koşuyu parçalara böl; eksik parça = BELİRSİZ.
- BELLEK / DİSK: bütün ajanlar tek bellek grubunu paylaşır; öldürülen koşu ('Killed', sinyal 9) BELİRSİZ, yeniden koşulur. Disk 5 GB'ın altına düşmez. İşin bitince yalnız kendi klasörlerini TAM yoluyla sil, kopyalarını `git worktree remove --force <tam yol>` ile kaldır. Dosya `mv … /dev/null` ile ATILMAZ (aygıtın yerine geçer, makinedeki bütün koşuları bozar): kendi dosyanı tam yoluyla `rm` ile sil.
- Para / kapama / defter kuralı ayrışması KODLANMAZ: raporda 'KULLANICIYA SORULMALI' (seçenekler + öneri + her okumada hangi sayı ne olur). Mimari seçim: 'BAŞ MİMAR KARARI GEREKİYOR'.
- KARAR ÇELİŞKİSİ (CLAUDE.md): eskiden kalma bir davranışı 'hata' diye düzeltmeden ÖNCE koddaki karar numarasına ve `docs/GECMIS-KARARLAR.md`'ye bak; iş emrine aykırı eski karar bulursan DURMA, o maddeyi atla ve raporda iki metni yan yana yaz.
- TEST: eski kod kopyası `git worktree add --no-checkout --detach {SP}/{ad}/eski {taban}`, sonra o klasörde aynı `sparse-checkout set` ve `git checkout` (tam kopya diski doldurur), içine yalnız YENİ test dosyaları; yeni / değişen testler TZ=UTC ve TZ=Europe/Istanbul; "bugün"ü okuyan ekran testi `test/fixtures/surec-saati-sabah.mjs`'i İLK içe aktarır. Kabul verisi için DERS 59 TABLOSU (test · beklenen sayı · ayırt ettiği yanlış yollar).
- DOKUNMADAN KAYDET: yeni ya da değişen düzenleme penceresi `test/fixtures/duzenleme-*.mjs` listesine kendi satırıyla girer; dolu kayıt açılıp değiştirilmeden kaydedilince veri tabanı aynı kalır.
- Kanıt `docs/kanit/<bugün>/{ad}-*`, ayrı 'Kanıt:' commit'iyle.
- YASAK (metnin açıkça izin vermedikçe): kılavuz, CHANGELOG, `.github/**`, `package.json`, `tools/**`, göç dosyaları, `client/assets/app-*.js` (derlenmiş paket). Yeni ekran senaryosu ci.yml'ye eklenmez; raporda 'CI listesine eklenecek'.
- BAĞIMSIZLIK: `{SP}/255-*/`, `{SP}/254-hazirlik/`, `{SP}/ana-yedek/`, `{SP}/ana-yk/`, `{SP}/guvenlik/` ve `claude/ajan-253-ana` / `claude/ajan-254-*` / `claude/ajan-255-hd-*` dallarını AÇMA — kabul betikleri orada; ana oturum onları senin koduna karşı koşar. Tasarım ve çürütme notlarını (`*-tasarim.md`, `*-curutme.md`) da okuma: gereken her şey iş emrinde. İş emri eksik ya da çelişkiliyse uydurma: rapora 'İŞ EMRİ EKSİK' diye yaz, o maddeyi atla, kalanını bitir.
- DOSYA SINIRI: yalnız iş emrinin DOSYA ALANI bölümündeki dosyalar ve kendi yeni testlerin. Aynı anda başka paketler de yazılıyor; listede olmayan dosya zorunluysa en dar hâliyle değiştir ve raporun 'ALAN DIŞI' satırına yaz.
- SONRAKİ SÜRÜME BIRAK (kullanıcı, AYNEN: "yapılan işlerde döngüye girmeyelim detaylara boğulup, programı yada kullanıcıyı etkileyemem hususları 2.5.1 sürümüne bırakalım"): programı ya da kullanıcının gördüğünü değiştirmeyen husus kovalanmaz; raporda 'SONRAKİ SÜRÜME' tek satır.
- Rapor taslağı `{DEVAM}/{ad}-rapor.md`; SON İLETİN o raporun özetidir (en çok 60 satır), ayrıntı dosyada kalır."""

DEVIR_NEDEN = "Devire dokunan yerde CLAUDE.md 'DEVİR NEDEN DURDU' kuralı AYNEN: değişen her cümle raporda önce → sonra yazılır."

RAPOR = """## Rapor
Değişen her gözlenebilir davranış (önce → sonra, ekran adı ve örnek sayıyla); değişen dosyalar; madde tablosu (madde · yapılan · test · durum); eski kodda kırmızı NEDENİ + yeni kodda yeşil (iki TZ); DERS 59 ve mutant tabloları; KOMŞU LİSTESİ; ekran görüntüleri; KULLANICIYA SORULMALI; BAŞ MİMAR KARARI GEREKİYOR; İŞ EMRİ EKSİK; ALAN DIŞI; SONRAKİ SÜRÜME; DENENMEYEN / DOĞRULANMADI; commit'ler ve yedek dalının ucu."""
