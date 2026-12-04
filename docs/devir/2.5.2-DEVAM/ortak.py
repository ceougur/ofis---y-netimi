# 2.5.2 görev metinlerinin ORTAK bölümleri (02.12.2026; 2.5.1-DEVAM/istem-uret.py'nin ortak bölümünden uyarlandı — kurallar AYNEN, yalnız sürüm / yol / ders sayısı güncel).
# Kullanım: her üretici bu dosyayı exec eder; çıktı docs/devir/2.5.2-DEVAM/<ad>-istem.txt
import os

SP = "/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad"
ANA = "/home/user/ofis---y-netimi"
DEVAM = "docs/devir/2.5.2-DEVAM"
TABAN = "t252-taban"

KURALLAR_KULLANICI = """KULLANICI KURALI — ÖNERİYİ UYGULA (14.11, AYNEN: "bana sorun varsa önerilerini uygula"): soru öneriyle yazılır; para / kapama / "kime kaç kez" kuralı dışındaki sorularda öneri uygulanır. Para / kapama / defter kuralı ayrışması KODLANMAZ, sorulur (ders 43).
KULLANICI KURALI — SORU DÜZENİ (06.11, AYNEN: "bana soru sorduğunda eğer çok uç durumsa konu; seçeneklere uç durum böyle kalmasında sorun yok maddesi de ekle"): uç / seyrek durumda üçüncü seçenek 'Uç durum böyle kalsın (BİLİNEN SINIR)'.
KULLANICI KURALI — DÖNGÜYE GİRME (20.11, AYNEN: "yapılan işlerde döngüye girmeyelim detaylara boğulup, programı yada kullanıcıyı etkileyemem hususları 2.5.1 sürümüne bırakalım"): programın davranışını, sayılarını, hızını ya da kullanıcının gördüğünü DEĞİŞTİRMEYEN her husus (test düzeni, araç, ölçüm nüansı, doğrulanmamış kuşku, sayıları doğru görünüm ayrıntısı) KOVALANMAZ; raporun 'SONRAKİ SÜRÜME' başlığına yazılır (2.5.2'de de aynen). Kalite kapıları AYNEN.
KULLANICI KURALI — REFERANS PROGRAMLAR (12.11): yaygın muhasebe programları referans alınabilir; bir programın davranışı ancak belgesi / ekranı okunmuşsa dayanak yazılır, hafızadan 'şu program böyle yapar' denmez.
DERS 57 (kullanıcı 30.11.2026 onayı): yeni ya da değişen her düğme / kutu / seçici aynı satırdaki komşusuyla yazı ailesi, punto, yükseklik, çerçeve bakımından ekran görüntüsünde karşılaştırılır ve e2e'de hesaplanmış stil denetimiyle tutulur."""

def hazirlik(kod=True, taban=None, taban_ne="2.5.2 başlangıç commit'i (çalışma dalı = 2.5.1 master + yalnız belge commit'leri)"):
    taban = taban or TABAN
    s = f"""## Hazırlık
1. Kendi ağacında (kendi commit'in YOKKEN) `git reset --hard {taban}`; `git log --oneline -1` ile doğrula (etiket {taban} = {taban_ne}); değilse DUR ve bildir. `ln -s {ANA}/node_modules node_modules` (`npm ci` YOK). Tarayıcı gerekiyorsa `PLAYWRIGHT_BROWSERS_PATH={SP}/pw-1194` (`playwright install` YOK).
2. ÖNCE oku: `CLAUDE.md` (anayasa, test kuralı, dersler 1–57, yazım düzeni, kalıcı ürün kararları), `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md`, `docs/2.5.2-IS-LISTESI.md` (A tablosunda yalnız kendi satırın) ve `docs/devir/SONRAKI-SURUM-AKTARIM.md` (yalnız kendi işinin maddesi)."""
    if kod:
        s += " Kâhin MODEL dosyaları OKUNMAZ, `test/bagimsiz/**` YAZILMAZ."
    return s

def kurallar(ad, kod=True, taban=None):
    TABAN = taban or globals()["TABAN"]
    s = f"""## Ortak kurallar
- Yanıtın ve raporun TÜRKÇE. Her bitmiş adımı (kod + testi + kanıtı) HEMEN commit et; commit'e yalnız kendi yolların (`git add <yol>`; `-A` / `-u` / `commit -a` YOK — ders 44). Zamanlanmış görev KURMA. Kendi arka plan işin sürerken rapor vermeden BİTİRME — turun biterse ajan DURUR; arka plan işi bitince kendiliğinden yeniden uyanman GARANTİ DEĞİL ve o arada raporun yarım görünür ('bildirim gelince tamamlarım' deyip durma; 02.12'de bir devir ajanı raporunu böyle yarım bıraktı). Uzun koşuyu arka planda başlattıysan bitişini ÖN PLANDA bekle: `timeout 580 tail --pid=<pid> -f /dev/null` (gerekirse art arda; bu boş döngü sayılmaz), sonra sonucu oku; bekleme için `sleep`li boş döngü kurma.
- YEDEK DALI (kullanıcı 02.12.2026, AYNEN: "ortam kopmasına karşı çalışacak ajanlar iş bitince hep yüklesin"): HER commit'ten sonra ve iş bitince (rapor commit'i dahil) KENDİ yedek dalına gönder: `git push origin HEAD:refs/heads/claude/ajan-252-{ad}`; ağ hatasında 2 / 4 / 8 / 16 sn bekleyip en çok 4 kez yeniden dene; reddedilirse ZORLAMA (`-f` / `--force` YOK) — raporda yaz. Çalışma dalına (`claude/epic-thompson-w0lc2l`), master'a ve etiketlere PUSH YOK; birleştirme ana oturumda (yedek dalında CI koşmaz — ci.yml bu dalları dışarıda bırakır). Commit iletisine `[uzun-dogrulama]` YAZILMAZ. Raporda yedek dalının son commit'i (`git ls-remote origin claude/ajan-252-{ad}`) yazılır.
- KESİNTİYE KARŞI (kullanıcı 03.12.2026, AYNEN: "oertam kopması tam bir baş belası, bu yüzden ajanların biten işleri hemen kaydetmesi çok önemli değil mi"; iş listesi D BM-YEDEK-1; 03.12 15:03 kopmasında bir ajanın rapor taslağının 41 satırı commit'siz, /dev/shm'deki eski kod kopyası ve 2.5.1 verisi silindi): (a) rapor taslağına yazdığın HER bölüm / tablo hemen commit + yedek dalı — taslak commit'siz beklemez; (b) /dev/shm kopmada SİLİNİR: orada yalnız etiketten yeniden kurulabilen kopya (eski kod, sınama ağacı) durur; üretmesi uzun süren veri (eski sürümün gerçek koduyla üretilmiş veri, ölçüm verisi) ve her koşunun ham çıktısı not defterindeki kendi klasörüne yazılır, kanıt olacak olanı biter bitmez commit edilir; (c) uzun koşu (≤ ~30 dk'lık parça) başlatmadan ÖNCE o ana kadarki her şey commit + yedek dalında olur; (d) rapor taslağında 'SÜREN KOŞU' satırı (koşu adı, başlangıç saati, kanıt yolu) koşu başlarken yazılır, bitince sonuçla değiştirilir — kesilirse devam ajanı neyin yarım kaldığını buradan okur.
- GEÇİCİ DOSYA BELLEĞE (kullanıcı 04.12.2026 06:18 UTC, S-DISK-3 = A, AYNEN: "önerini uygula"; iş listesi D BM-SORU-5): testlerin geçici klasörleri koşu sonunda silinmiyor, kök diskte birikip onu dolduruyordu (04.12: ~10.090 klasör / ~7,5 GB). Her test / araç / sunucu koşusunu `TMPDIR=/dev/shm/{ad}-tmp` ile başlat (klasörü önce aç); kök diskteki `/tmp`'ye test artığı bırakma; işin bitince yalnız KENDİ `/dev/shm/{ad}-tmp` klasörünü TAM yoluyla sil. Başkasının geçici klasörüne dokunma.
- GIT_DIR / GIT_WORK_TREE VERME (ders 54). `pkill` / `killall` / joker `rm` YOK; yalnız kendi oluşturduğun TAM yol silinir (ders 36). Disk 5 GB'ın altına düşmez (`df -h /`).
- Para / kapama / defter kuralı ayrışması ya da kararların söylemediği durum çıkarsa KODLAMA — raporda 'KULLANICIYA SORULMALI' (iki seçenek + öneri + her okumada hangi sayı ne olur; uç durumsa üçüncü seçenek). Mimari seçimse 'BAŞ MİMAR KARARI GEREKİYOR'.
- Rapor taslağını adım adım `{DEVAM}/{ad}-rapor.md`'ye yaz ve commit et; SON İLETİN bu raporun kendisidir.
- Commit iletisi sonunda TAM olarak şu iki satır (model adı HİÇBİR yerde yazılmaz — kod, yorum, commit, belge):
  Co-Authored-By: Claude <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og"""
    if kod:
        s += f"""
- Her yeni test: eski kodda (taban; AYRI kopya — `git worktree add --detach /dev/shm/{ad}-<kısa>/eski {TABAN}`; ders 23, 25, 51) BEKLENEN NEDENLE kırmızı (iletisi okunur — ders 7, 38), yeni kodda yeşil; iki saat diliminde (TZ=UTC ve TZ=Europe/Istanbul); göreli tarih + sahte saat (ders 13; "bugün"ü okuyan ekran testi `test/fixtures/surec-saati-sabah.mjs`'i İLK içe aktarır — ders 22). Sayılar VERİ TABANINDAN / yanıt gövdesinden okunur (ders 3, 12). Eski kopyaya yalnız YENİ test dosyaları girer.
- Koşular `HUKUK_LICENSE_URL=http://127.0.0.1:9 KANIT_DIR=<kendi not defteri klasörün> node tools/kanit.mjs kos {ad}-<ad> -- <komut>`; BÜTÜN test koşuların `bash {SP}/yuk-kilit.sh <komut...>` sarıcısıyla (ölçüm kilidini PAYLAŞILAN alır; ölçüm kilidinde ÖZEL kilit BEKLEYEN varsa ona yol verir, en çok 3600 sn bekler, süre dolarsa çıkış 75 — düz `flock -s -w 3600` KULLANMA: Linux flock bekleyen ölçüme öncelik vermez, 03.12'de art arda alınan paylaşılan kilitler bir ölçümü ~30 dk aç bıraktı; ölçüm yapan özel kilidi görünür biçimde BEKLEYEREK ister — `flock -x -w <sn> {SP}/olcum.lock` — ki sarıcılar yol versin); her arka plan koşusu `timeout -k 5 <sn>` (parçanın ölçülen süresinin 1,5 katından kısa olmasın — ders 55); önce `cat /proc/loadavg`, 4'ün üstündeyse tek seferlik bekle. Tam `npm test` YOK (ana oturum koşar); yalnız değişen alanın testleri + KOMŞULAR (`git grep` taramasıyla — ders 10).
- TEST BÖLME (kullanıcı 02.12.2026, AYNEN: "kapsayıcı kopmasına önlem olarak sen ve ajanlar 30 dakikayı geçecek testleri bölerek yapın"): tahmini süresi 30 dakikayı aşacak HER koşu (test dosyası kümesi, e2e listesi, mutasyon, tohum dizisi, ölçüm) ≤ ~30 dk'lık PARÇALARA bölünür; her parça kendi `kanit.mjs kos` kaydıyla (adın sonunda `-p<n>`) AYRI koşulur, biter bitmez kanıtı commit edilip yedek dalına gönderilir — kopma olursa yalnız yarım kalan parça yeniden koşulur. Süresi bilinmeyen koşu önce küçük bir örnekle ölçülür (birkaç dosya / bir tohum), parça sayısı ölçüme göre seçilir. Parçalar birlikte tek koşunun yerini tutar: raporda parça tablosu (parça, kapsam, sayılar, çıkış) + toplam; eksik ya da yarım parça varsa sonuç BELİRSİZ (ders 2).
- Kanıt (ham çıktılar) `docs/kanit/<bugünün tarihi>/{ad}-*` altında, ayrı 'Kanıt:' commit'iyle. Dosya adında Windows'ta açılmayan karakter olmaz (ders 33). Kaynak tarayan test `/\\r?\\n/` ile böler (ders 27).
- Dosyaya dokunan (silen / taşıyan / kilitleyen) her yeni test Windows'ta da geçecek biçimde yazılır (ders 48); Windows koşusu ana oturumda CI ile okunur.
- Kılavuza DOKUNMA (son adayda toplu güncellenir); kılavuz için önerdiğin kısa 'nasıl yapılır' metnini rapora yaz. `.github/**`, `package.json`, `tools/**`, göç dosyaları (migrations) YASAK (görev metnin açıkça izin vermedikçe) — gerekiyorsa DUR, raporda 'BAŞ MİMAR KARARI GEREKİYOR'. Yeni ekran senaryosu açabilirsin; ci.yml'ye EKLEME — raporda 'CI listesine eklenecek'.
- Kullanıcıya görünen adlar YAZIM DÜZENİ'ne uyar (pencere / düğme / sütun / seçenek adlarında her sözcüğün ilk harfi büyük; cümleler cümle düzeninde); ekran = PDF = Excel; raporda alt TOPLAM satırı. Ekrana dokunan her değişiklikte ekran görüntüsü alınır ve BAKILIR (ders 57)."""
    return s

def rapor(kod=True):
    if kod:
        return """## Rapor (son iletin; Türkçe)
EN BAŞTA değişen her gözlenebilir davranış (önce → sonra; ekran adıyla, örnek sayılarla); değişen dosyalar; TARAMA tablosu; yeni / değişen testlerin kırmızı nedeni + yeşili (iki TZ); kabul koşullarının sayıları; mutant tablosu; hız tablosu (varsa); ekran görüntülerinin yolları; KULLANICIYA SORULMALI; BAŞ MİMAR KARARI GEREKİYOR; SONRAKİ SÜRÜME; DOĞRULANMADI; DENENMEYEN; 'CI listesine eklenecek'; kılavuz metni önerisi; commit listesi; dal ucu; ana oturumun yeniden koşacağı komutlar."""
    return """## Rapor (son iletin; Türkçe)
EN BAŞTA üç-beş cümlelik sonuç; yazdığın belgelerin yolları; KULLANICIYA SORULMALI (numaralı); BAŞ MİMAR KARARI GEREKİYOR; planın eskiyen yerleri; önerilen paketleme ve sıra; kâhin bakımına girdi listesi; DOĞRULANMADI; commit listesi; dal ucu."""
