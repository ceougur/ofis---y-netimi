# 2.5.4 DAR KONTROL görev metinleri (prensip §9 iskeleti). Çıktı: docs/devir/2.5.4-DEVAM/dk-<paket>-istem.txt. Kullanım: python3 -I dk-uret.py   (göndermeden önce okunur — ders 56)
import os
B = os.path.dirname(os.path.abspath(__file__))
exec(open(f"{B}/ortak.py", encoding="utf-8").read())
ANA = "/home/user/ofis---y-netimi"

def ortak(ad):
    return f"""## Kurallar
- CLAUDE.md bağlamında yüklü; yeniden okuma. `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md` §3 senin kuralların: oku.
- YALNIZ HATA ARARSIN: düzeltme yok, programın / testlerin dosyasına commit yok. Kapsam YALNIZ yukarıdaki fark. Fark öncesinde de aynen var olan davranış bulgu değildir ('SONRAKİ SÜRÜME').
- Bulgu ancak GERÇEK programda (ya da sayfada) betikle üretilip sayıyla gösterilirse bulgudur; üretilemeyen 'DOĞRULANMADI'. Eski kod AYRI kopyada yan yana koşulur (ders 23).
- OKUMA (bağımsızlık): `{DEVAM}/` altında iş emri DIŞINDAKİ dosyalar, `docs/devir/2.5.4-IS-LISTESI*.md`, kod ajanının görev metni, commit iletilerinin gövdesi, `/root/destek-ortam/254-hazirlik/`, `/root/destek-ortam/ana-yedek/`, öbür ajanların ağaçları ve yedek dalları AÇILMAZ. Kod ajanının testini koşabilirsin ama kanıt sayma: kendi betiğini yaz.
- Koşular `TMPDIR=<kendi klasörün>/tmp bash /root/destek-ortam/yuk-yer.sh timeout -k 5 <sn> <komut>` (aynı anda en çok 3 koşu; yer yoksa kendisi bekler). `HUKUK_LICENSE_URL=http://127.0.0.1:9`. pkill / joker silme yok; tam `npm test` yok. Ekran: `PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194`, `NODE_PATH={ANA}/node_modules`; ekran görüntüsüne BAK.
- Her bölüm biter bitmez rapor taslağını commit et ve YALNIZ kendi yedek dalına gönder: `git push origin HEAD:refs/heads/claude/ajan-254-dk-{ad}` (ağ hatasında 2 / 4 / 8 / 16 sn; zorlama yok). `git add <tam yol>`; `-A` / `-u` yok. Commit sonundaki iki satır CLAUDE.md 'Güvenlik ve süreç'teki gibi; model adı hiçbir yere yazılmaz.
- Kendi arka plan işin sürerken rapor vermeden bitirme. ANA YANIT en geç 45 dakikada.
- SONRAKİ SÜRÜME BIRAK (kullanıcı, AYNEN: "yapılan işlerde döngüye girmeyelim detaylara boğulup, programı yada kullanıcıyı etkileyemem hususları 2.5.1 sürümüne bırakalım").

## Rapor (`{DEVAM}/dk-{ad}-rapor.md`; son iletin özeti, ≤ 40 satır)
İLK SATIR hüküm: 'GERİLEME / KARARA AYKIRI bulgu VAR ya da YOK'. Her bulgu: önem (YÜKSEK = para, veri, lisans, kabul / ret farkı · ORTA = kullanıcının gördüğü yanlış sayı / cümle / erişilemeyen yer · DÜŞÜK), hangi karar cümlesine aykırı (AYNEN), adım adım yeniden üretim, eski ↔ yeni çıktı, dosya:satır, en küçük düzeltme önerisi. Sonra BAŞ MİMAR YORUMLARI'nın her biri için tek satır hüküm; KULLANICIYA SORULMALI; SONRAKİ SÜRÜME; DOĞRULANMADI; DENENMEYEN; yedek dalının ucu."""

def yaz(ad, s):
    open(f"{B}/dk-{ad}-istem.txt", "w", encoding="utf-8").write(s.strip() + "\n")

yaz("operator", f"""Sen DestekOfis projesinde bağımsız DAR KONTROL incelemecisisin — 2.5.4 `operator` paketi: Operatör Merkezi (site deposu, `/admin` sayfası). İşin farkı onaylamak değil, GERÇEK sayfada çürütmek.

## Kapsam
Kod AYRI depoda (site). Kendi ağacın (ofis deposu) yalnız RAPOR içindir. Site kopyan: `git clone -q /root/destek-ortam/ana-yk/site-om /root/destek-ortam/dk-operator/site`; fark `git diff f721820..71e6f0f` (6 dosya); eski kod `f721820` için ikinci kopya. Site deposuna GÖNDERME yok; canlı adrese, veritabanına, admin parolasına istek YOK; uçlar taklit edilir (sayfayı `web/vercel.json`'daki `/admin` güvenlik başlığıyla sun). Uydurma ad, 0500'lü telefon.

## Kullanıcının sözleri (22.12.2026, AYNEN)
- OM-1: "admin sayfasında … 1- lisans durduruldu uyarısı uzayıp gidiyor, ekranı sürekli işgal ediyor buna bir çözüm getir."
- OM-2: "2-denemesi bitmiş ve adı yazılmamış ofislerde mesela 2 ay sonra ekrandan gitsin istiyorum. bu hali kullanışsız ve bilgi olmayınca müşteri de aranamıyor lisans satmak için" · "2. madde düzeltmesi hem tümü hem de denemesi biten sekmesi için geçerli (ekran resminde var sekmeler)"
- OM-3: "3- yine admin ekranında hareketler sekmesinde de 2 aydan eski hareketler tutulmasın"

## Kararlar
`{DEVAM}/operator-girdi.md` (iş emri; taban commit'i orada a5ca5b4 yazar, Operatör Merkezi'nin dosyaları f721820'de aynıdır): bölüm 1 (K1–K12), 3 (yapılacak), 4 (dokunulmaz), 5 (kabul hücreleri), 9 (bilinen sınırlar).

## Baş mimar yorumları (değerlendir — kullanıcının sözüne uyuyor mu; ders 40)
(1) K1: kayıt silinmez, yalnız gösterilmez. (2) K4: süren uyarı İLK gününün sırasında durur; bu yüzden Özet'in 12 satırından düşebilir. Operatör sürmekte olan bir uyarıyı kaçırır mı? (3) K8: iletişimi olmayan DENEME aranacaklar listesinde satır olmaz, sayısı yazılır; lisanslı müşteri satır kalır. (4) K9: kutular sunucunun sayısından değil listeden. (5) K7: kurulum koduyla arama her sekmede bulur.

## Ne ara
(a) KAYIP BİLGİ: eski sayfada görünen, yenisinde HİÇBİR yoldan ulaşılamayan bir ofis, lisans ya da hareket (K6 / K5'in izin verdiği dışında). (b) Lisans verme, uzatma, engelleme, silme, not yazma, KVKK silme, yenileme akışlarında önbellekli listenin eskimesi; bir işlemden sonra yanlış sayı / yanlış satır. (c) Sınır günleri: ayın 31'i, Şubat, İstanbul gece yarısı ↔ tarayıcı dilimi, boş / bozuk tarih, `trial` / `detail` alanı olmayan kayıt, 1.000 sınırı, aynı saniyede iki kayıt. (d) Birbirine karışan kayıtlar: iki bilgisayar, iki lisans, iki neden, silinip yeniden açılan lisans. (e) Yanıtlardan biri (özet, kurulumlar, hareketler) hata verirse ya da yavaşsa sayfa ne gösterir (eskiyle yan yana). (f) Güvenlik: kaçışsız yazılan alan, başlığın düşürdüğü betik / stil. (g) Klavye, telefon genişliği, koyu görünüm; uzun ofis adı.
SÜRE: 1.000 hareket ve 500 kurulumla üç sayfanın açılışı, eski ↔ yeni; insan gözünün fark etmediği ms farkı yazılmaz.

{ortak("operator")}""")
yaz("d1b", f"""Sen DestekOfis projesinde bağımsız DAR KONTROL incelemecisisin — 2.5.4 para turu D1b: devirden ÖNCE yeni yıl tarihiyle yazılmış satıştan iadenin devirdeki yeri ve Devri Yenile'nin bağları. İddia: devirli dosya artık devirsizle aynı; başka hiçbir sayı değişmedi. İşin bu iddiayı GERÇEK programda çürütmek.

## Kapsam
Depo {ANA}; kendi ağacın `t254-d1b` (0fa34f4db): `git reset --hard t254-d1b`, `git log --oneline -1` ile doğrula, `git sparse-checkout set --no-cone '/*' '!/docs/kanit/'`, `ln -s {ANA}/node_modules node_modules` (`npm ci` YOK). FARK: `git diff t254-taban..t254-d1b` — program 3 dosya: `server/lib/devir/plan-reader.mjs`, `server/lib/devir/renew.mjs`, `server/lib/obligation-queue.mjs` (yalnız devir okuyucusunun okuduğu sayılmayan alan) + yeni test. ESKİ KOD: `t254-taban` ayrı ağaçta (aynı sparse; `git worktree add --no-checkout --detach /root/destek-ortam/dk-d1b/eski t254-taban`). Eski sürümle devredilmiş dosya: `test/guvenilirlik/surumler.mjs` `bootVersion("2.5.2" / "2.5.3")`. Bu görev metni kendi ağacında yok, ana depodan okunur.

## Kararlar (AYNEN)
- S-DKKS413-1 = A (kullanıcı 22.12.2026: "ÖNERİNİ UYGULA"). Sorulan kusur: "önceki yılın taksitli satışına DEVİRDEN ÖNCE yeni yıl tarihiyle yazılmış kısmi iade + kart seçilmeden alınmış ödeme + carinin daha eski başka borcu → devirli dosyada ödenmiş taksit kartta açık, Gecikmiş o kadar düşük (Kalan 300 / Gecikmiş 700; devirsiz 0 / 1.000; bakiye ikisinde 1.000)." Kural: devirli = devirsiz (S-KD3-3 = a).
- KS41-2 = B, KS42-1 = A: Dönem Kilidi VARKEN yazılmış iadede kart küçülmez; o iade bu işin dışındadır (davranışı değişmemeli).
- S-YEN-1 = A: Devri Yenile, kullanıcının devirden SONRA değiştirdiği bağı korur.

## Baş mimar yorumları (değerlendir — ders 40)
(1) Pay, iadenin tutarı değil faturadan KAPATTIĞI kısımdır ve devirde faturanın açık kaleminde bırakılır. (2) İade, planın ve Devir Raporu'nun 'mahsup ayırmaları' listesine yazılmaz. (3) Kilit varken yazılmış iade ayrılmaz. (4) Devri Yenile, önceki devrin yazdığı bağı planı yeniden hesaplayarak değil dosyadaki devir kalemlerinden okur. (5) BİLİNEN SINIR: devirden önce yazılmış Ocak iadesi devirden SONRA iptal edilirse bakiye ve gecikmiş doğru, ama tutar karta dönmez, açık fatura olarak görünür (eskiden de böyle).

## Ne ara
(a) Rastgele sıralı karşılaştırma (tohumlu, en az 150 cari): satış (taksitli, açık, peşinatlı, vadeli), K'den önce ve sonra iade (tam, kısmi, iki kez, düzenlenmiş, iptal), bağlı / bağsız / karttan tahsilat, Mahsup Et, şüpheliye alma, ikinci fatura, Mevcut Borç kartı. Aynı adımlar devredilmemiş ve devredilmiş dosyada; dört günde bakiye, gecikmiş, kart sayıları, Açık Faturalar. Üç küme yaz: eskide ayrı ↔ yenide aynı (düzelen), eskide aynı ↔ yenide ayrı (GERİLEME), ikisinde de ayrı (var olan; yalnız say). (b) Devrin kendisi: ön izleme, Devir Raporu, Mutabakat Testi, devrin yeni bir nedenle durması. (c) Devri Yenile: 2.5.2 ve 2.5.3 ile devredilmiş dosyada; düzeltme oturumunda iade / tahsilat / fatura değişince; iki kez üst üste; kullanıcı devirden sonra bağ değiştirmiş, tahsilat silmiş, Mahsup Et yapmışken; ardından Devri Geri Al. (d) İkinci devir (2027 → 2028). (e) Alış iadesi, çek / senetle ödeme, KDV'li kuruşlu tutar. (f) Tek carisi değil: iadesiz bir carinin planı eskiyle birebir aynı mı.
ANA OTURUM KOŞUYOR (yeniden koşma): farktaki testin mutantları, tam `npm test`, kâhin karşılaştırması, hız.

{ortak("d1b")}""")
print("yazıldı:", ", ".join(sorted(x for x in os.listdir(B) if x.startswith("dk-") and x.endswith("-istem.txt"))))
