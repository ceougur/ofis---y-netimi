# 2.5.3 Dalga 0 görev metinleri: P0, P3a, P4b, P00 (12.12.2026; kullanıcı AYNEN: "2.5.3 planını onaylıyorum, tek isteğim mümkünse tüm ajanlarla önce
# düzeltme işlerini başlatman, bir birini bekleyen iş yoksa. ajan kapsamlarını özeleştirine uygun başlat").
# Kullanım (depo kökünden): python3 -I docs/devir/2.5.3-DEVAM/istem-uret.py  → docs/devir/2.5.3-DEVAM/<ad>-istem.txt
import os
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "ortak.py"), encoding="utf-8").read())

ONAY = ('Kullanıcı 2.5.3 planını 12.12.2026\'da onayladı (AYNEN: "2.5.3 planını onaylıyorum, tek isteğim mümkünse tüm ajanlarla önce düzeltme '
        'işlerini başlatman, bir birini bekleyen iş yoksa. ajan kapsamlarını özeleştirine uygun başlat"). Planın sekiz sorusu 11.12.2026\'da önerilerle '
        'yanıtlandı (iş listesi D BM-SORU-46). Senin paketin başka hiçbir paketi beklemiyor ve aynı anda koşan paketlerle (P0, P3a, P4b, P00) aynı '
        'dosyaya dokunmuyor — başka paketin alanına (girdi dosyandaki çakışma tablosu) GİRME.')

GOREV = {}

GOREV["p0"] = f"""# Görev: P0 — Dönem Kilidi hızı (2.5.3 İLK İŞ; ajan adı: p0)
Sen DestekOfis'in 2.5.3 sürümünde P0 paketini yapan düzeltme ajanısın (para çekirdeği). {ONAY}

## Amaç (girdi: plan P0, B 268 + B 159, D BM-HIZ-K8-1 / BM-SORU-43)
2.5.2'de Dönem Kilidi'ne göre kart yeniden kurma, kilit HER değiştiğinde ve program HER açıldığında kilit altında yazılmış iadesi olan BÜTÜN taksitli
faturaları baştan kuruyor (100 bin satırlık deneme verisi, 742 fatura: kilit değişimi ~27–34 sn ve o sürede program yanıt vermiyor, açılış ~44–59 sn;
önceki aday 0,3–5 sn ve 14–16 sn; para DOĞRU). 2.5.3: kilit değişiminde YALNIZ durumu değişen kartlar yeniden kurulur; açılışta kilit ve kartların girdisi
değişmediyse HİÇBİR kart yeniden kurulmaz. PARA SONUCU HİÇBİR KOŞULDA DEĞİŞMEZ.

## Alan
`server/routes/invoices.mjs` (relockOwnCards, ownCard, lockKeptReturns), `server/routes/ledger.mjs` (relockCards çağrısı), `server/app.mjs` (openRepairs).
Başka dosya gerekirse gerekçesiyle rapora. Göç (migrations) YASAK: 'hangi kart neye göre kuruldu' bilgisini kalıcı tutman gerekirse ÖNCE göçsüz yolu dene
(veri tabanının İÇİNDE var olan bir alan / ayar; ayrı dosya YOK — yedekle birlikte taşınmalı); olmuyorsa göçsüz kısmı bitir ve raporda 'BAŞ MİMAR KARARI
GEREKİYOR' (seçenekler + öneri; göç numarasını ana oturum verir). Ortak ayar / yedek alanına yazıyorsan raporda söyle (ana oturum şema kapısı + geri
yükleme koşar — ders 10).

## Beklenen (kâhin — ders 5 / 40)
2.5.2'nin KENDİ para sonucu: aynı veri + aynı işlem sırası → her kartın taksit tutarları, ödenen, kalan, gecikmiş ve cari bakiyesi taban kodla (t253-taban;
AYRI kopya) BİREBİR. Taban kod her kilit değişiminde ve açılışta her işaretli kartı baştan kurduğu için eşdeğerliğin kaynağıdır.

## Testler (yalnız bunlar; hız ölçümü YOK — ana oturum ölçer)
1. EŞDEĞERLİK (ayırt edici veri — ders 59): kilit altında yazılmış iadesi olan birkaç taksitli fatura (bir faturada iki iade dahil) + iadesi olmayanlar; adımlar:
   kilit ileri, kilit kaldır, kilit yeniden koy (aynı güne ve başka güne), program kapan / açıl (kilit değişmemiş VE kapalıyken değişmiş iki hâl). Her adımdan
   sonra BÜTÜN kartların durumu VERİ TABANINDAN okunur, taban kodun aynı adımlarının sonucuyla karşılaştırılır. Ek olarak YENİDEN KURULAN KART SAYISI
   (testin okuyabildiği sayaç ya da günlük) beklenen küçük kümeyle karşılaştırılır — taban kodda sayaç 'hepsi' olduğundan test orada BEKLENEN NEDENLE
   (sayaç) kırmızı, para tarafı yeşil.
2. TOHUMLU RASTGELE EŞDEĞERLİK (B 159 iskeleti): tohumlu rastgele dizi (fatura, kilit altında / dışında iade, iade iptali, tahsilat, tahsilat silme, kilit
   ileri / kaldır / yeniden koy, açılış) — her adımdan sonra artımlı sonuç = baştan kurma sonucu (aynı kodda baştan kurmayı zorlayan test kapısıyla ya da
   taban kopyasıyla). KISA: birkaç tohum × birkaç yüz işlem; uzun tohum koşusu ANA OTURUMUN.
3. MUTANTLAR (3–5): (a) durumu değişmiş bir kart yeniden kurulmaz; (b) açılışta kapalıyken değişmiş kilit atlanır; (c) yanlış küme (komşu kart, tarih
   sınırında bir gün kayması); gerekirse (d) durum işareti kart yeniden kurmadan ÖNCE yazılır. Her mutant en az bir testle ÖLMELİ; ölmeyen mutant = eksik
   test (test ekle). Mutant tablosu: mutant · öldüren test · ileti.

## Kenar durumlar ("nasıl bozulur?" — testler buradan)
kilit aynı güne yeniden konur; kilit geri çekilip eski güne döner; kilit dururken iade silinir / iptal edilir; aynı faturada iki iade; 2.5.1'den gelen dosya
(işaretli iade 0 — açılışta iş yok); kilit değişiminin ORTASINDA kesilme (durum işareti kart yeniden kurmayla AYNI veri tabanı işleminde yazılır; yarıda
kesilen değişim açılışta doğru tamamlanır — nasıl sağlandığını ve testini yaz); iki kullanıcı aynı anda (biri kilit değiştirirken öteki iade yazar); yedekten
geri yükleme (işaret verinin içinde, yedekle birlikte döner).

## Tasarım (ders 47)
Öğe başına ağır okuma yok; 'hangi kartlar değişti' tek geçişte / toplu SQL ile; kilit değişiminde iş O(değişen kart), açılışta değişmemiş kilitte hafif
denetim. Karmaşıklığı ve nedenini raporda yaz. Atomik yazımın ortasında olay döngüsüne sıra VERİLMEZ (ders 47) — hız küçük kümeyle sağlanır, yazımı
bölerek değil; ölçüm ana oturumda.

## Para çekirdeği komşuları
Ders 60: mutabakat ve güvenilirlik testleri KOMŞUDUR — sen KOŞMAZSIN; KOMŞU LİSTESİNE yaz (ana oturum koşar). Kart / kilit / iade yolunu kullanan
testleri `git grep` ile çıkar (ders 10).
"""

GOREV["p3a"] = f"""# Görev: P3a — Devir ekranı ve Devir Raporu (2.5.3; ajan adı: p3a)
Sen DestekOfis'in 2.5.3 sürümünde P3a paketini yapan düzeltme ajanısın (görünüm paketi — SAYI DEĞİŞMEZ; kabul = eşdeğerlik + ekran). {ONAY}

## Maddeler (girdi dosyasında AYNEN; yalnız bunlar)
1. B 211: (1) devir SON DENETİMDE durunca Devir Raporu özet kutusu 'Devri Durduran Neden: Yok' göstermesin — son denetimin reddini de saysın, nedeni açık
   Türkçe cümleyle (DEVİR NEDEN DURDU kuralı); (2) Devir Raporu 'Hareketler' bölümünün Kod sütununda iç tablo adları yerine Türkçe adlar.
2. B 222 (UX-1): Yıl Sonu Devri kartı 390 px'te taşmasın (sayfa yana kaymasın); Devir Raporu tablosu dar ekranda okunur olsun.
3. B 223 (UX-2): ham yedek adı yerine okunur ad (öneri: '11.12.2026 03:21 — Devir Öncesi Yedek (2026)').
4. B 224 (UX-3): Devri Geri Al'dan sonra durum bandının etiketi doğru olsun ('Devri Yenile: …' değil).
5. B 225 (UX-4): Geri Al penceresinde aynı yedek iki saatle (UTC ve yerel) görünmesin — TZ=Europe/Istanbul'da da dene (ders 14; test ortamı UTC idi).
6. B 226 (UX-5): 'Sadece Bakiye' seçeneğinin metni davranışla uyuşsun (açık faturalar tek tek, asıl vadeyle — S-T5-1 = A doğru davranıştır, DEĞİŞMEZ);
   ekstre devir etiketleri tutarlı; 'Devir — Borç / Alacak Toplamı' adı yanıltmasın (toplamlar doğru, DEĞİŞMEZ).
7. B 231 (UX-10): 'Devir · evrak No' → yazım düzeni ('Evrak No').
8. B 233 (UX-12): salt okunur arşiv görünümünde ödeme hatırlatma bandı çıkmasın.
9. B 207 (1): yönetici gözündeki devir kaleminin etiketi devirsizdekiyle birleşsin (yalnız görünüm).
10. B 212 (3) YALNIZ son parça: yetkisiz gözdeki devir fatura kaleminde '(kalan)' eki (BM-KTB-R (5)). B 212'nin (1), (2), (4) ve (3)'ün ilk iki parçası SENİN DEĞİL.
11. B 220 — F-8 (a) = A (kullanıcı kararı, BM-SORU-46, AYNEN: "devirde defter türü şirket ayarından arşive"): devirde arşivin defter türü şirket ayarından
    yazılır ('Defter Türü (Arşivin): Seçilmedi' kalmasın). Daha önce oluşmuş arşivler için ne gösterileceği kararlarda yoksa KODLAMA → 'KULLANICIYA
    SORULMALI' (öneriyle). MM-3'ün öbür parçaları (envanter / bilanço özeti, madde no) SENİN DEĞİL.
12. B 221 — F-8 (b) = A (AYNEN: "Muhasebe rolü Devir Raporu'nu okur"): Muhasebe rolü Devir Raporu'nu YALNIZ OKUR (bugün 403); devir başlatma / geri alma /
    yenileme ve yedek işlemleri yine yasak — izin testi: okuma 200, yazma uçları 403 (iki rol × uç tablosu).

## Alan
`client/assets/hof-devir.js`, `client/assets/hof-devir-yedekleri.js`, `server/lib/devir/report.mjs`, `server/lib/devir/devir-backups.mjs`; izin için rol /
yol denetiminin bulunduğu yer; madde 8–10 için o görünümün dosyası. YASAK: `server/routes/accounts.mjs` (P4b'nin), `server/lib/devir/open-items.mjs`,
`server/lib/stock-valuation.mjs`, `server/routes/report-center.mjs` (P4b), `server/routes/invoices.mjs`, `server/routes/ledger.mjs`, `server/app.mjs` (P0),
`tools/**`, `.github/**` (P00). Madde 9 / 10 `client/assets/hof-accounts.js`'e dokunmayı gerektirirse küçük ve ayrı commit'le yap, raporda söyle.
`server/lib/devir/apply.mjs`'e dokunman gerekirse (madde 11) yalnız arşive ayar yazan satırlar — para / devir satırlarına DOKUNMA.

## Kabul
Sayı değişmez: Devir Raporu'nun ve devir ekranının bütün tutarları taban kodla (t253-taban) aynı veride BİREBİR (eşdeğerlik testi: değişen her rapor /
ekran için tutar alanları karşılaştırılır). Görünüm: 390 px ve masaüstü ekran görüntüleri ÖNCE / SONRA (taban kopyada ve yeni kodda) alınır ve BAKILIR;
yeni / değişen her düğme / kutu komşusuyla aynı görünür, hesaplanmış stil denetimi e2e'de (ders 57). Yazım düzeni testi yeşil. DEVİR NEDEN DURDU
cümleleri bozulmaz (değişen cümle önce → sonra). Yeni ekran senaryosu açabilirsin (yalnız onu koşarsın; uçtan uca YIĞINI ana oturumun).

{DEVIR_NEDEN}
"""

GOREV["p4b"] = f"""# Görev: P4b — Devirli Açık Faturalar, Cari Listesi, Stok (2.5.3; ajan adı: p4b)
Sen DestekOfis'in 2.5.3 sürümünde P4b paketini yapan düzeltme ajanısın. Amaç: devirli dosya bu raporları devirsizle AYNI göstersin. {ONAY}

## Maddeler (girdi dosyasında AYNEN; yalnız bunlar)
1. B 215 (D-1): aynı cari, aynı gün ve aynı tutarda İKİ açık iade belgesi varsa devirli dosyada ikisi de Açık Faturalar'da görünsün (bugün: Açık Borç
   devirli 190 ↔ devirsiz 430; bakiye, gecikmiş ve defter zaten aynı). B 215'in (D-2), (B-1) ve dar kontrol notu SENİN DEĞİL.
2. B 214: devirli dosyada Açık Faturalar'ın 'Fatura Tutarı' sütunu K'de kısmen ödenmiş faturada ÖZGÜN tutarı göstersin (örnek 800'lük fatura, 500'ü
   K'den önce POS'la ödenmiş → devirli 300, devirsiz 800; TOPLAM 400 ↔ 900). B 214'ün kendi metni: 'özgün tutar arşivden okunur ya da neden cümlesi
   yazılır' — önce devirli dosyanın özgün tutarı arşive bakmadan taşıyıp taşımadığını koddan oku; okuma yolu seç, gerekçesini yaz (ders 47: öğe başına arşiv
   açılmaz). Aynı sütun Yaşlandırma raporunda ortak açık kalem yardımcısından geliyorsa birlikte düzelir; `server/lib/receivable-aging.mjs`'e DOKUNMA (P4a'nın
   alanı) — gerekiyorsa raporda yaz.
3. B 227 (UX-6): Cari Listesi Borç / Alacak sütunları devirlide açılış satırlarından geliyor (bakiye aynı). ÖNCE devirsiz Cari Listesi'nin bu sütunlarda
   neyi topladığını koddan ve ekrandan oku; devirlide arşive bakmadan aynı sayı üretilemiyorsa KODLAMA → 'KULLANICIYA SORULMALI' (seçenekler + öneri + iki
   dosyada örnek sayılar).
4. B 208 (sütun parçası): devirli dosyada Stok Özeti / Stok Değerleme'de devir açılışı 'Giriş / Açılış' sütununda değil, devirsizdeki gibi 'Dönem Başı'
   sütununda görünsün (toplam, dönem sonu ve maliyet zaten aynı — DEĞİŞMEZ). B 208'in ileti parçası SENİN DEĞİL (P3b).
5. B 209: devredilen yılda yalnız iptal edilmiş faturası olan cari yeni yılda devirsizdeki gibi SİLİNEMESİN (cari silme denetimi). Aynı satırdaki 'eski göç
   numarası yazan test iletisi' düzeltmesi de senin (yalnız test metni).

## Alan
`server/lib/devir/open-items.mjs`, `server/lib/stock-valuation.mjs`, Açık Faturalar raporu (`server/routes/report-center.mjs`), cari silme denetimi
(`server/routes/accounts.mjs`). YASAK: `server/lib/receivable-aging.mjs`, `server/lib/devir/apply.mjs` / `renew.mjs` / `report.mjs` (P4a / P3a),
`server/routes/invoices.mjs`, `server/routes/ledger.mjs`, `server/app.mjs` (P0), `client/assets/hof-devir*.js` (P3a), `tools/**`, `.github/**` (P00).
Devir uygulamasının yazdığı veriyi DEĞİŞTİRME (devirli dosyanın içeriği aynı kalır; yalnız okuma / gösterim yolları).

## Kabul (kâhin — ders 5 / 40)
Beklenen = DEVİRSİZ dosya: aynı veriyle iki kopya kurulur — birinde devir yapılır, öbüründe yapılmaz; taban kod (t253-taban) ve yeni kod her ikisinde koşar.
Yeni kodda devirli = devirsiz (değişen her hücre: Açık Faturalar satırları + TOPLAM, Fatura Tutarı, Açık Borç / Alacak; Stok sütunları; silme yanıtı);
taban kodda devirli ≠ devirsiz (BEKLENEN NEDENLE kırmızı: B 214 / 215 örnek sayıları — 800 ↔ 300, TOPLAM 900 ↔ 400, Açık Borç 430 ↔ 190). Ayırt edici veri
(ders 59): kısmen ödenmiş + tam açık + K'den sonra ödenen faturalar, aynı gün aynı tutarlı iki iade, iki ayrı cari; 'hangi yanlış kod geçerdi' yazılı.
Bakiye, gecikmiş ve defter iki kopyada AYNI kalmalı (değişmediğini testle göster). Ekrana dokunan değişiklikte ekran görüntüsü ÖNCE / SONRA, BAKILIR.

{DEVIR_NEDEN}
"""

GOREV["p00"] = f"""# Görev: P00 — Belge yolları ve kanıt aracı (2.5.3; ajan adı: p00)
Sen DestekOfis'in 2.5.3 sürümünde P00 paketini yapan ajansın (araç / CI / test altyapısı — program KODU DEĞİŞMEZ). {ONAY}

## İZİN (yalnız bu pakette; ortak kuraldaki yasağın istisnası)
`tools/**`, `.github/workflows/ci.yml` (yalnız paths-ignore ve kanıt adımları), `test/**` (kâhin dizinleri `test/bagimsiz/**` HARİÇ), test yardımcıları /
fikstürleri. `server/**`, `client/**`, `package.json`, göçler YASAK (gerekirse DUR, 'BAŞ MİMAR KARARI GEREKİYOR').

## Maddeler (girdi dosyasında AYNEN; yalnız bunlar)
1. BELGE YOLLARI — BAŞ MİMAR KARARI (12.12.2026; kullanıcıya gösterilir, değiştirebilir): planın 'BELGE_YOLLARI += docs/2.5.3-IS-LISTESI.md ve
   -KAYIT.md' maddesi GENEL DESENLE yapılır — sürüm iş listeleri `docs/<sürüm>-IS-LISTESI.md` ve `docs/<sürüm>-IS-LISTESI-KAYIT.md` (her yeni sürümde kod
   değişikliği + CI gerekmesin). Önce `git grep` ile hiçbir test / aracın bu dosyaları OKUMADIĞINI göster (okuyan varsa desen YOK, yalnız 2.5.3'ün iki
   adı eklenir). ci.yml push `paths-ignore` aynı deseni taşır; `tools/kanit.mjs` 'yalnız belge' kararı aynı eşleyiciyle; `test/kanit-araci.test.mjs` liste
   aynılığı desenle; desenin YANLIŞ dosyayı (ör. `docs/2.5.3-IS-LISTESI-ESKI.md`, `docs/kanit/...`) kapsamadığı testle gösterilir. Ders 49: ci.yml'yi
   değiştirdikten sonra `python3 -I -c "import yaml,sys; yaml.safe_load(open(sys.argv[1]))" .github/workflows/ci.yml`.
2. B 234: `tools/kanit.mjs ci` ata araması 30 adımla sınırlı — sınırsız (koşusu olan ilk ataya kadar; sayfalama + makul üst sınır, sınıra varınca BELİRSİZ
   ve nedeni yazılır). Kırmızı kanıt: 31 ardışık yalnız belge commit'i kurgusu eski kodda 'BELİRSİZ', yenide doğru ata.
3. B 265: 'atlanan' denetimi grup (describe) düzeyinde atlamayı görsün (TAP'taki '# SKIP' grup satırları sayılır). Kırmızı kanıt: v2.5.1'in git'siz kopya
   örneği (75 → 73, eski araç 'atlanan 0', yeni araç atlananı gösterir ve sonucu BAŞARISIZ / BELİRSİZ sayar — ders 2).
4. B 195: testlerin geçici klasörleri ('destekofis-test-…') koşu sonunda silinsin (test yardımcısı kapanışta siler; başarısız koşuda inceleme için bırakma
   seçeneği; Windows'ta kilitli dosyaya karşı yeniden deneme — ders 48). Kanıt: örnek bir test kümesinden önce / sonra klasör sayısı.
5. B 218: komşu listesi üreticisi yalnız `*.test.mjs` dosyalarını alsın (elle denetim, üretici, mutasyon koşucusu girmesin). Kırmızı kanıt eski kodda.
6. B 182 (a) ve B 190 (a): `test/ci-kapi-listesi*` — package.json betiğinin ve senaryo dosyasının VARLIĞI denetlensin; ci.yml'den adım ile kapı listesindeki
   ad BİRLİKTE silinince de yakalansın (girdi dosyandaki metinlere göre). Kırmızı kanıt eski kodda (kurgu ağaçta).
7. B 139 / 2.5.1 plan §5: 'yayın kapısının git ortam değişkenlerini temizlemesi' — önce HÂLÂ AÇIK mı koddan oku (`tools/release.mjs` ve yayın kapısı); kapalıysa
   kanıtıyla 'kapanmış' yaz, açıksa düzelt (alt süreçlere GIT_DIR / GIT_WORK_TREE / GIT_INDEX_FILE geçmesin) + test.

## Kurallar (bu pakete özel)
Ders 58: dar testine kaynak tarayan testlerin hepsi girer. Ders 48: dosya silen test yardımcısı Windows'ta da geçecek biçimde (CI Windows'u ana oturum
okur). `tools/kanit.mjs` Doğrulama Kapısı'nın ve Stop kancasının aracıdır — çıktı biçimini ve çıkış kodlarını DEĞİŞTİRME (yalnız madde 2 / 3'ün hükmü);
bütün `test/kanit-araci*.test.mjs` yeşil. 20.11 kuralı: bunlar program dışı işlerdir; bu listedeki maddeler planlı olduğu için yapılır, YENİ araç işi açılmaz
(önerin → SONRAKİ SÜRÜME).
"""

def yaz(ad, kod=True, ana_yanit_dk=90):
    metin = "\n\n".join([GOREV[ad].rstrip(), hazirlik(ad, kod=kod), KURALLAR_KULLANICI, kurallar(ad, kod=kod, ana_yanit_dk=ana_yanit_dk), rapor(kod)])
    yol = os.path.join(DEVAM, f"{ad}-istem.txt")
    open(yol, "w", encoding="utf-8").write(metin + "\n")
    return yol, len(metin)

if __name__ == "__main__":
    for ad, dk in [("p0", 90), ("p3a", 90), ("p4b", 90), ("p00", 60)]:
        print(*yaz(ad, ana_yanit_dk=dk))
