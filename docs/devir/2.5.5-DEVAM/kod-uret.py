# 2.5.5 ilk kod dalgasının KOD görev metinleri (docs/devir/2.5.5-DEVAM/DALGA-1.md). Çıktı: kod-<ad>-istem.txt. Ortak bölüm ortak.py; işin kendisi <ad>-girdi.md.
# Kullanım: python3 -I kod-uret.py   (göndermeden önce okunur — ders 56)
import os
B = os.path.dirname(os.path.abspath(__file__))
exec(open(f"{B}/ortak.py", encoding="utf-8").read())
YOL = """## Yol
1. İş emrinin KABUL HÜCRELERİ'nden kalıcı testini ÖNCE yaz, bugünkü kodda KIRMIZI ve nedenini gör (ders 7, 38); 'değişmez' hücreler bugün de yeşildir. 2. En dar kod, iş emrinin SIRA bölümündeki adımlarla (her adım ayrı commit). 3. Test yeşil (iki TZ), değişen alanın testleri, beklentisi değişen testler (ders 28). 4. {son} 5. Rapor."""
EKRANLI = "Ekranı kullanıcı gibi baştan sona kullan, ekran görüntüsüne BAK (masaüstü ve telefon genişliği; ders 57)."
SUNUCULU = "Yanıtları gerçek programda (API) kullanıcı sırasıyla yürüt: her adımda yanıt kodu + gövde + veri tabanındaki sayı (ders 3); Mutabakat Testi yeşil."
P = {
    "kucuk-e": dict(taban=TABAN, dal="t255-kucuk", son=EKRANLI, dk=120,
        ne="ekran küçükleri, WhatsApp / hatırlatma cümleleri ve şirket yetkisi (E1–E5, E7–E19, W1–W4)",
        ek="Para sayısı değişmez. İlk iş E12: tek yetkili olduğu şirket kapatılmış kullanıcı başka şirkete düşmez, 'yetkiniz yok' görür. İş emrinin 13. bölümündeki paket yaması ana oturumca uygulanmıştır: başladığın `t255-kucuk` = `t255-taban` + yalnız o yama; derlenmiş pakete dokunma."),
    "gunluk": dict(taban=TABAN, son=SUNUCULU + " " + EKRANLI, dk=180,
        ne="günlük iş incelemesinin on bulgusu (G1–G10): faturadan POS ile tahsilat, aynı faturayı iki kişinin düzenlemesi, silinen alışın fiyatı, izleyen vade, çekin yazısı, iade açıklaması, banka özeti, açılıştan önceki tarih, beş küçük düzeltme, taksitli faturanın kartı",
        ek="Bu dosyalara ilk dalgada senden başkası girmez; `fatura-1` senin birleşmeni bekler. G4'ün hesabı saf işlevde ve rastgele dizi testiyle yazılır; öbürlerinde en küçük değişiklik. SIRA kesindir: her iş ayrı commit, bitince kendi yedek dalına; süre yetmezse son sıradakiler kalır, ilk işler yarım bırakılmaz."),
    "onizle": dict(taban=TABAN, son=EKRANLI, dk=45,
        ne="e-Belge görünümü önizlemesi güncel tarayıcıda açılsın (XSLT işlemcisi olmadan)",
        ek="Yeni tek istemci dosyası ve iki test. Şablon, sunucu ve `hof-invoices.js` DEĞİŞMEZ; çağrı satırını ana oturum yazar. Beklenen her sonuç SaxonJS'ten gelir, çizicinin kendisinden değil."),
    "go-ekran": dict(taban=TABAN, son=EKRANLI, dk=150, oku=("go-sozlesme.md",),
        ne="Gider Ödemesi, Alacak Yaz'ın nedeni ve Değersiz Alacak'lı caride uyarı — EKRAN ve MOBİL; ayrıca çek penceresine geçen tarih ve açıklama ile dört küçük yazı (3.11, 3.12)",
        ek="Sunucuyu `go-sunucu` aynı anda yazar: sen `server/` klasörüne girmezsin, istek / yanıt / hata cümlesini sözleşmeden AYNEN alır, sahte yanıtla (sözleşme §10) denersin; uçtan uca deneme iki paket birleşince ana oturumda."),
    "go-sunucu": dict(taban=ZEMIN, son=SUNUCULU, dk=180, oku=("go-sozlesme.md",),
        ne="Gider Ödemesi, Alacak Yaz'ın nedeni ve Değersiz Alacak'lı caride uyarı — SUNUCU (kural, istekler, defter, raporlar)",
        ek="Defter ve gider kuralı iş emrindeki kararlardır; para çekirdeğine (`obligation-*.mjs`) girmezsin. Ekranı `go-ekran` yazar: `client/` klasörüne girmezsin. Son adım (devir bilgi satırı) yalnız ana oturum `para-1` birleşti deyince; o söylenmeden rapor verilir."),
    "tablo-m": dict(taban=TABAN, son=EKRANLI, dk=60,
        ne="ortak rapor iskeleti, sonra Gelir Tablosu ve Bilanço; en sonda üç eski rapora yön başına TOPLAM satırı (3.10)",
        ek=f"İLK COMMIT yalnız 3.1'in iskeletidir ve `tablo-b` onu bekler: 60 dakikada gönder, rapor taslağının başına 'İSKELET HAZIR: <commit>' yaz, beklemeden sürdür. 3.5–3.9 zemini ister: `git rev-parse -q --verify refs/tags/{ZEMIN}` etiketi görünce `git merge --no-edit {ZEMIN}` ile kendi dalına al; görünmüyorsa 3.2–3.4'ü bitir, sonra yeniden bak. Tutar hesabı DEĞİŞMEZ; yalnız iş emrinin saydığı yerler."),
    "tablo-b": dict(taban=ISKELET, son=SUNUCULU, dk=90,
        ne="Büyük Defter raporu ve Yevmiye'de hesap süzgeci",
        ek="Yalnız iskeletin boş gövdelerini yazarsın: iki dosya ve iki yeni test. İskeletin adları ve biçimleri kesindir; değişmesi gerekiyorsa yazma, raporda 'İŞ EMRİ EKSİK' de."),
    "fatura-1": dict(taban="t255-fatura", son=SUNUCULU + " " + EKRANLI, dk=150,
        ne="düzenlenen faturanın yeri, iptalde ters kayıt, finansman gideri türü, KDV indirim dönemi etiketi",
        ek="Para, defter ve KDV'ye dokunan tek paketsin ve bu paket TEK turdur (DÖNGÜ FRENİ): SIRA bölümündeki her adım kendi testiyle ayrı commit ve hemen yedek dalına; adım 0 (§3.0) bitince rapor taslağına 'ADIM 0 HAZIR: <commit>' yaz ve BEKLEMEDEN sürdür. Adım 1'in altı maddesi bölünmez. Aynı anda ana oturum `go` ve `para-1`in düzeltmelerini yazıyor: DOSYA ALANI'nın dışına çıkma, birleştirmeyi ana oturum yapar. Devirli dosya için DEVİR BİLGİSİ: 2.5.4 ile devredilmiş dosya gerçek sınıftır. " + DEVIR_NEDEN),
    "fatura-2": dict(taban="t255-birlesim-4", son=SUNUCULU + " " + EKRANLI, dk=150,
        ne="Değersiz Alacak'ta KDV payı (KDVK 29/4)",
        ek="Defter ve KDV'ye dokunan tek paketsin ve bu paket TEK turdur (DÖNGÜ FRENİ): SIRA bölümündeki her adım kendi testiyle ayrı commit ve hemen yedek dalına. `fatura-1` tabanında birleşiktir; göç 69'un iki kolonu hazırdır, göç yazmazsın. Aynı anda iki bağımsız göz `fatura-1`i inceliyor ve ana oturum onun düzeltmelerini yazabilir: DOSYA ALANI'nın dışına çıkma, birleştirmeyi ana oturum yapar. Borç sırasına (`server/lib/obligation-*.mjs`) ve devir çekirdeğine girmezsin; yalnız dışa açık işlevlerini okursun. '2.5.4 ile devredilmiş dosya' gerçek sınıftır (hücre 14, 16b, 19): onu 2.5.4'ün GERÇEK koduyla kur (`test/guvenilirlik/surumler.mjs` `bootVersion`, etiket `v2.5.4`)."),
    "para-2": dict(taban="t255-birlesim-5", son=SUNUCULU, dk=180,
        ne="ikinci yıl devri: bekleyen POS, iade sınırı, faturanın adı ve tutarı, geçen yılın kârı, bankadaki çek",
        ek="DEVİR ÇEKİRDEĞİNDE TEK AJANSIN ve bu paket TEK turdur (DÖNGÜ FRENİ): SIRA bölümündeki her parça kendi testiyle ayrı commit ve hemen yedek dalına. Aynı anda `para-3` kartların Kalan'ını ve yeni kart sınırını, `fatura-2` Değersiz Alacak'ın KDV payını yazıyor: DOSYA ALANI'nın dışına çıkma, birleştirmeyi ana oturum yapar. Kuyruğa (`server/lib/obligation-*.mjs`) girmezsin. İki yıl devredilmiş dosya her hücrede HİÇ devredilmemiş ikizle karşılaştırılır; '2.5.4 ile devredilmiş dosya' gerçek sınıftır (H17, H18, H25, H27, H33): onu 2.5.4'ün GERÇEK koduyla kur (`test/guvenilirlik/surumler.mjs` `bootVersion`, etiket `v2.5.4`). H34 ve H35'i önce yeniden üret; iki kuralla açıklanamayan farkta DUR ve raporla. CLAUDE.md 'DEVİR NEDEN DURDU' kuralı AYNEN: değişen her cümle raporda önce → sonra yazılır."),
    "para-3": dict(taban="t255-birlesim-5", son=SUNUCULU + " " + EKRANLI, dk=150,
        ne="taksit kartının Kalan'ı, mevcut borca açılan yeni kartın sınırı, kartı küçülten kural, geçen yılın çeki ve Mahsup Et'te devrin özet satırı",
        ek="Bu paket TEK turdur (DÖNGÜ FRENİ): her madde kendi testiyle ayrı commit ve hemen yedek dalına. Aynı anda `para-2` ikinci yıl devrini, `fatura-2` Değersiz Alacak'ın KDV payını yazıyor: DOSYA ALANI'nın dışına çıkma, birleştirmeyi ana oturum yapar. Kuyruğun KAPAMA SIRASI hiçbir maddede değişmez; L7'nin sayıları çıkmazsa kuyruğa dokunma, DUR ve raporla. 3.6 ve 3.7 (L21, L22) geçmişi okur, sırayı değiştirmez: ikizle (hiç devredilmemiş dosya) karşılaştır."),
    "para-1": dict(taban=ZEMIN, son=SUNUCULU, dk=120,
        ne="devredilmiş dosyanın borç sırası devredilmemiş dosyayla aynı olsun (devir geçmişi, yaş günü, satırı olmayan kalem, durma cümleleri)",
        ek="PARA ÇEKİRDEĞİNDE TEK AJANSIN ve bu paket TEK turdur (DÖNGÜ FRENİ). ÖNCE üç ayrı teslim: (0) 3.0a sıra düzeltmesi, kendi commit'i; (0b) 3.0b kapatılmış kartın payı, kendi commit'i; (1) 3.1–3.4'ün çekirdeği ve ÖLÇÜM KAPISI — ölçüyü ana oturum koşar: 'ÖLÇÜM KAPISI HAZIR: <commit>' yazıp gönder, sonucu gelene kadar 3.5'ten sonrasına geçme, bu arada testleri yaz; tutmazsa yalnız ana oturum 'dar yol' derse 13. bölüm. Karşılaştırma HER ZAMAN üç dosyayladır: hiç devredilmemiş ikiz · bu kodun devri · 2.5.4'ün gerçek koduyla devredilmiş dosya (ilk gerçek devirler onunla yapılacak; CLAUDE.md DEVİR BİLGİSİ); kilitli ve kilitsiz. " + DEVIR_NEDEN),
}
BASLIK = "Sen DestekOfis 2.5.5'in ilk kod dalgasında `{ad}` paketini YAZAN ajansın: {ne}.\nİşin tamamı iş emrinde. Kararlar verilmiştir; yeniden tartışılmaz, yeni özellik eklenmez. {ek}"

def yaz(ad, s):
    open(f"{B}/kod-{ad}-istem.txt", "w", encoding="utf-8").write(s.strip() + "\n")

for ad, p in P.items():
    yaz(ad, "\n\n".join([BASLIK.format(ad=ad, ne=p["ne"], ek=p["ek"]), hazirlik(ad, p.get("dal", p["taban"]), p.get("oku", ())), YOL.format(son=p["son"]), kurallar(ad, p["taban"], p["dk"]), RAPOR]))

SITE = "/home/user/destekofis"
yaz("kucuk-o", f"""Sen DestekOfis 2.5.5'in ilk kod dalgasında `kucuk-o` paketini YAZAN ajansın: Operatör Merkezi'nin iki küçük maddesi (O1, O2). Kod AYRI depoda (site). İşin tamamı iş emrinde; kararlar yeniden tartışılmaz, yeni özellik eklenmez.

## Hazırlık
1. Kendi ağacın (ofis deposu) yalnız RAPOR ve YAMA içindir: `git reset --hard {TABAN}`, `git log --oneline -1` ile doğrula, `git sparse-checkout set --no-cone '/*' '!/docs/kanit/'`. Site kodu için `git -C {SITE} worktree add --detach {SP}/kucuk-o/site origin/main` (çalışma klasörün `{SP}/kucuk-o`, geçici klasörün `{SP}/kucuk-o/tmp`). `{SITE}` ağacının kendisine YAZMA.
2. CLAUDE.md bağlamında zaten yüklü; yeniden okuma. Oku: `{DEVAM}/kucuk-o-girdi.md`.

## Kurallar
- SİTE DEPOSUNA GÖNDERME (push YOK; her dal önizleme yayını başlatır). Her bitmiş adımda sitede yerel commit, sonra `git -C {SP}/kucuk-o/site format-patch origin/main -o <ofis ağacın>/{DEVAM}/kucuk-o-yama` ve ofis ağacında commit + `git push origin HEAD:refs/heads/claude/ajan-{SURUM}-kucuk-o` (ağ hatasında 2 / 4 / 8 / 16 sn, zorlama yok). Commit sonundaki iki satır CLAUDE.md 'Güvenlik ve süreç'teki gibi.
- CANLI SERVİS YOK: gerçek adrese, veritabanına, admin parolasına istek yapılmaz; uçlar taklit edilir. `supabase/` ve `api/` DEĞİŞMEZ. Gerçek ofis adı / telefonu yazılmaz.
- `node --test` ile birim testi (UTC ve Europe/Istanbul; ayın 31'i, 28 / 29 Şubat). Koşular `TMPDIR={SP}/kucuk-o/tmp bash {SP}/yuk-yer.sh timeout -k 5 <sn> <komut>` ile. Ekranı Chromium ile aç (`PLAYWRIGHT_BROWSERS_PATH={SP}/pw-1194`, `NODE_PATH={ANA}/node_modules`), telefon ve masaüstü genişliğinde ekran görüntüsüne BAK.
- Önce testi yaz, bugünkü sayfada KIRMIZI ve nedenini gör; sonra en dar kod.
- BAĞIMSIZLIK: `{SP}/255-*/`, `{SP}/ana-yedek/`, `{SP}/guvenlik/` ve `claude/ajan-255-hd-*` dallarını AÇMA. İş emri eksikse uydurma: 'İŞ EMRİ EKSİK' yaz, o maddeyi atla.
- ANA YANIT ≤ 60 dk: rapor taslağının başına 'ANA YANIT HAZIR: <commit> (<saat UTC>)'. Rapor `{DEVAM}/kucuk-o-rapor.md`; son iletin özetidir (≤ 40 satır).

{RAPOR}""")
print("yazıldı:", ", ".join(sorted(x for x in os.listdir(B) if x.startswith("kod-") and x.endswith(".txt"))))
