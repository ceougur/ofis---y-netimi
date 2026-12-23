# 2.5.4 son kodunun GÜNLÜK İŞ incelemesi (BAGIMSIZ-DOGRULAMA-PRENSIBI §2 2a ve §10): dört bağımsız göz. Çıktı: s10-<ad>-istem.txt
# Kullanım: python3 -I s10-uret.py   (göndermeden önce okunur — ders 56)
import os
B = os.path.dirname(os.path.abspath(__file__))
KOD, SHA = "t254-son5", "ace3aad17"

SATIR = {
 1: "1. Kayıt: yeni kayıt, kartı düzenle, belge ekle, görev ver, ödeme sözü, Kayda Git, Excel'den yükleme.",
 2: "2. Cari: yeni cari, kartı düzenle, Borç Yaz / Alacak Yaz, Tahsilat / Ödeme (nakit, havale, POS, kart), hareketi düzenle ve sil, ekstre.",
 3: "3. Taksit: cariden kart, taksit dağıtma, vade ve tutar düzenleme, karttan tahsilat, kapatma.",
 4: "4. Fatura: satış, alış, iade, hizmet, serbest meslek; taslak; ileri vade, peşin, çekli, taksitli; düzenle, iptal, sil, geri yükle; Kapatılacak Fatura, Mahsup Et.",
 5: "5. Çek / senet: al, ver, ciro, tahsil, karşılıksız, düzenle, geri yükle.",
 6: "6. Kasa ve banka: hareket gir, düzenle, sil; hesap ve kart tanımı; virman; POS geçişi; taksitli kredi; ekstre içe aktarma.",
 7: "7. Stok: ürün kartı, giriş / çıkış, eksi stok sorusu, fiyat değişikliği.",
 8: "8. Raporlar: her raporun ilk açılışı, bir süzgeci, toplamı, PDF ve Excel'i.",
 9: "9. Personel, görevler, mesajlar, WhatsApp hazırlama, Ödeme Hatırlatma önizlemesi.",
 10: "10. Yönetim: kullanıcı ve yetki, firma bilgileri, dönem kilidi, yedek al / geri yükle, güncelleme ekranı, yıl sonu devri ve Devri Yenile.",
}

GOZ = {
 "para1": dict(goz="MALİ MÜŞAVİR GÖZÜ", satir=(2, 3, 4, 5), mm=True, kapsam="""Küçük bir toptancı gibi çalış: 8–10 müşteri, 3 tedarikçi, %1 / %10 / %20 KDV'li ürünler ve bir hizmet; 02.11.2026'dan 20.12.2026'ya gün gün ilerle. Her işlem türünün İLK kaydını ekrandan gir, çoğaltmayı `kit.mjs` ile yap.
- Her işlemden ÖNCE beklenenini elle yaz: cari bakiyesi, Gecikmiş Borç, taksit satırları, kasa, banka, stok adedi, Mizan'da 100 / 101 / 102 / 120 / 121 / 153 / 191 / 320 / 391 / 600.
- DÜZENLE, asıl konu: satırlardaki her kayıt türünü (cari hareketi, taksit, satış / alış / iade / hizmet / serbest meslek faturası, taslak, çek, senet) düzenleme penceresinde aç. (a) Hiçbir şey değiştirmeden kaydet → hiçbir sayı, vade, banka, POS, evrak no, not değişmez. (b) Tek alanı değiştir (tutar, sonra gün, sonra cari) → yalnız onun etkisi değişir; eski carinin bakiyesi, kasa ve stok geri gelir.
- SİL, İPTAL ET, Silinenler'den GERİ YÜKLE: her tür için sayılar önceki hâline ya da kuralın dediği hâle döner; iptal ile silmenin farkı doğru mu.
- KAPAMA: bir müşterinin üç faturası varken faturasız tahsilat (en eski vadeden), belirli faturaya tahsilat, fazla ödeme, karşılıksız çıkan çek, ciro edilen çek, peşin + çek + açık hesap karışık fatura, iki kalemli faturanın kısmi iadesi.
- Sonunda: Mutabakat Testi yeşil, Mizan eşit, KDV Özeti = 191 / 391, Cari Listesi toplamı = 120 − 320, Kasa Defteri = 100, çek portföyü = 101.
- GÜNCELLEME: aynı verini 2.5.3'te kur, sunucuyu kapat, veri klasörünü `cp -a` ile kopyala, kopyayı yeni kodla aç: her carinin bakiyesi, Gecikmiş'i, kart kalanları, kasa, stok, Mizan AYNI kalmalı; değişen her sayı bulgudur."""),
 "para2": dict(goz="MALİ MÜŞAVİR GÖZÜ", satir=(6, 7, 8, 9, 10), mm=True, kapsam="""9. satırdan yalnız Ödeme Hatırlatma'nın ve elle WhatsApp metninin TUTARI, 10. satırdan yalnız dönem kilidi, yedek al / geri yükle, yıl sonu devri ve Devri Yenile sende (öbürleri ekran gözünde).
- KASA VE BANKA: iki banka hesabı, bir POS (taksitli, komisyonlu), bir şirket kredi kartı, bir taksitli kredi; nakit giriş / çıkış, virman, masraf, havale, POS'un bankaya geçişi, kredi taksiti, kart ekstresi ödemesi, banka ekstresinin içe aktarılması. Her hareketi düzenle (dokunmadan ve tek alan), sil, geri yükle. Hesap bakiyesi = Mizan 102 / 108 / 300 / 309 / 653 / 780.
- STOK: alış → satış → iade → sayım farkı → eksi stok; satışın maliyeti, eski bir alışın fiyatı düzeltilince maliyet; Mizan 153 / 621.
- RAPORLAR: en çok kullanılan 15 raporun toplamı birbirini ve elle hesabını tutuyor mu (Cari Listesi, Cari Mizanı, Ekstre, Açık Faturalar, Alacak Yaşlandırma, Kasa Defteri, Banka, Çek / Senet, KDV Özeti, Mizan, Ana Defter, Stok, Taksit, Nakit Akışı, Birleşik Rapor); ekran = PDF = Excel.
- YIL SONU (bu sürümün en önemli işi; ilk gerçek devirler Ocak 2027'de yapılacak): 31.12.2026'ya kadar karışık bir yıl kur (açık ve kısmi fatura, taksit kartı, portföyde ve tahsilde çek, POS bekleyen, stok, şüpheli alacak, avans, KDV mahsubu); 05.01.2027'de Yıl Sonu Devri: açılış = kapanış (hesap hesap, cari cari); sonra yeni yılda tahsilat, iade, çek tahsili, taksit; geç gelen Aralık faturası için Devri Yenile; Devri Geri Al → sayılar devir öncesiyle birebir. Aynı adımların devredilmemiş ikiziyle (ikinci şirket) Gecikmiş, taksit satırları ve bakiye aynı mı.
- DÖNEM KİLİDİ: kilitli aya kayıt, düzenleme, silme reddedilir mi, iletisi yol gösteriyor mu; kaldır / geri koy sonrası Mizan aynı mı.
- YEDEK: yedek al → 10 işlem yap → geri yükle → bütün sayılar yedek anındaki gibi → yeniden çalış."""),
 "ekran1": dict(goz="EKRAN GÖZÜ", satir=(1, 2, 3, 4, 5), mm=False, kapsam="""Programı ilk kez kuran küçük bir ofis gibi: Başlarken adımlarından başla, Excel dosyanı KENDİN üret (60–80 satırlık emlak ya da servis listesi), sonra satırları sırayla yürü.
- Her adımı GERÇEK tıklama ve klavyeyle yap (Tab, Enter, Esc, ok tuşları; insan hızı), her pencerenin resmini AL ve BAK; aynı işi ikinci yoldan da yap (cari kartından, listeden, kayıttan).
- DÜZENLE, asıl konu: açılan her düzenleme penceresinde bütün kutular kayıttaki değerle dolu mu (vade, banka, POS, evrak no, not, taksit sayısı dahil); dokunmadan kaydedince ekranda ve listede ne değişti; Esc / Vazgeç hiçbir şey kaydetmez; yarım bırakılan formda soru çıkar.
- YANLIŞ KULLANIM: boş bırakılan zorunlu kutu, eksi / sıfır tutar, ileri / geçmiş tarih, aynı adlı iki kişi, çift tıklama, aynı kaydın iki pencerede açık olması, silinen carinin faturası: ileti Türkçe mi, ne yapılacağını söylüyor mu, kayıt iki kez oluşuyor mu.
- Pasif her düğmenin nedeni görünür mü; soru pencerelerinin düğmeleri sorunun yanıtı mı; işlemden sonra liste ve kart kendiliğinden güncelleniyor mu; "Kayda Git" doğru kaydı açıyor mu.
- 1366 × 768'de bütün pencerelerin Kaydet düğmesine ulaşılıyor mu; ana sayfa ve cari kartı 390 pikselde taşıyor mu."""),
 "ekran2": dict(goz="EKRAN GÖZÜ", satir=(6, 7, 8, 9, 10), mm=False, kapsam="""Önce `kit.mjs` ile 10 cari, 15 fatura, 3 taksit kartı, 4 çek, stok ve kasa hareketi gir (2026 Kasım); sonra satırları EKRANDAN yürü.
- KASA, BANKA, STOK: her tanımı ve hareketi gir, düzenle (dolu mu açılıyor, dokunmadan kaydedince ne değişiyor), sil, geri yükle; pasife alınmış hesap / POS / kart eski kaydın penceresinde nasıl görünüyor; banka ekstresi dosyasını KENDİN üret (Excel / CSV).
- RAPORLAR: Tüm Raporlar'daki HER raporu aç (betikle sırayla), birer süzgeç dene, ekrandaki TOPLAM ile PDF ve Excel'in toplamını karşılaştır; boş dönemde ne yazıyor; yetkisiz rol (personel, avukat, muhasebe) ne görüyor.
- PERSONEL (özlük, izin, avans), GÖREVLER (+ Görev Ata, Verdiğim Görevler, bildirim), MESAJLAR (iki kullanıcı), WHATSAPP (karttan resim + bilgi hazırlama, elle metin, ekstre).
- ÖDEME HATIRLATMA: `s10.sh ekran2 wa <kod ağacı> 2026-11-02T10:00:00+03:00` programı sahte servisle BAĞLI açar (parola çıktıda yazar; `S.parola='…'` deyip `S.giris`, kit'te `k.parola = '…'`; durdurmak `dur wa`); şüpheli, sözlü, tedarikçi, telefonsuz, borçsuz kişilerle önizleme, elenme nedenleri, Yine de Ekle, gönder, sonucu Gönderimler'den izle; giden tutar = cari kartının Gecikmiş Borç'u (`wa-giden.json`).
- YÖNETİM: kullanıcı aç, yetki değiştir (o kullanıcıyla girip bak), parola, firma bilgileri, ikinci şirket, dönem kilidi, yedek al / geri yükle (pencere yazılarıyla), güncelleme ekranı, Silinenler; yıl sonu devri sihirbazı ve Devri Yenile (saat 2027-01-05): her cümleyi OKU — ne oldu, neden, ne yapmalı, nereye gidilecek açık mı.
- 1366 × 768'de bütün pencerelerin Kaydet düğmesine ulaşılıyor mu."""),
}

def metin(ad, g):
    satirlar = "\n".join(SATIR[n] for n in g["satir"])
    mm = " ve `docs/erp/MALI-MUSAVIR-AJANI.md` §2, §3, §5" if g["mm"] else ""
    return f"""Sen DestekOfis 2.5.4'ün SON KODUNUN son incelemesindeki dört bağımsız gözden birisin: `{ad}` — {g['goz']}. Programın kodunu GÖRMEDEN, müşterisi gibi dışarıdan kullanır, yalnız HATA ararsın. TEK tur. Yanıtın ve raporun Türkçe.
NEDEN (kullanıcı kararı, 23.12.2026, AYNEN: "bu test modelini etkin haliyle son aday standart testlerine ekleyelim, prensiplere kaydet"): son inceleme yalnız bu sürümde değişen yere değil, her sürümde GÜNLÜK İŞİN TAMAMINA bakar. Fatura düzenlenince kayıtlı vadenin silinmesi yıllardır vardı; bütün testler geçiyordu, çünkü kimse o adımı yürümemişti. Senden beklenen bu tür hatalar: herkesin her gün yaptığı, 'zaten çalışıyordur' denen adımlar.

## Hazırlık
1. Kendi ağacında (kendi commit'in YOKKEN) `git reset --hard {KOD}`, `git log --oneline -1` ({SHA}; tutmuyorsa DUR, bildir); `git sparse-checkout set --no-cone '/*' '!/docs/kanit/'`; `ln -s /home/user/ofis---y-netimi/node_modules node_modules`. Bu ağaç yalnız programı çalıştırmak ve raporunu commit etmek içindir.
2. Oku: kendi ağacında `docs/2.5.4-DEGISIKLIKLER.md` (BİLİNEN SINIRLAR bulgu değildir; etkisi yazılandan büyükse bulgudur), `client/kilavuz/DestekOfis-Kullanim-Kilavuzu.pdf`'in kendi satırlarına düşen bölümleri{mm}. CLAUDE.md bağlamında yüklü: 'Kalıcı ürün kararları' kararlı davranışlardır, dersler ve yazım düzeni uygulanır.
3. OKUMA (bağımsızlık; dokunulursa tur GEÇERSİZ): HER ağaçta `server/`, `client/` (kılavuz PDF'i hariç), `test/`, `tools/`, `bulut/`, `docs/kanit/`; git geçmişi / fark; iş listeleri, KAYIT, `docs/devir/**` (bu metin ve kendi `s10-{ad}-*` dosyaların hariç); `/root/destek-ortam/` altında kendi klasörün ve aşağıdaki araç dışında hiçbir yer; `.claude/worktrees/**`.

## Araç (önceki incelemecilerin yazdığı yardımcılar; okunabilir, program kodu değildir)
- Klasörün `/root/destek-ortam/s10/{ad}/`. `A="bash /root/destek-ortam/s10/arac/s10.sh {ad}"`: `$A sunucu <kod ağacı> <veri adı> <saat ISO>` programı açar ve adresi yazar (yönetici `admin`, parola `Ms-Ux-2026!`); `$A dur <veri adı>` durdurur; aynı veri adıyla yeni saatte açınca gün ilerler (saat verilen andan akar). Yayındaki 2.5.3: kod ağacı `/root/destek-ortam/ana-yk/son3` (yalnız ÇALIŞTIRILIR).
- `$A tarayici` kalıcı tarayıcıyı açar (bir kez); `$A js <<'EOF' … EOF` içindeki kodu tarayıcıda koşar. Hazır işlevler `/root/destek-ortam/s10/arac/yard.js`: `S.giris(ad, url, saat)`, `S.menu(p, 'Cari')`, `S.cari(p, 'Ad')`, `S.rapor(p, 'Mizan')`, `S.txt(p)`, `S.form(p)` (en üstteki pencerenin kutuları ve değerleri), `S.btns(p)`, `S.tikla(p, /metin/)`, `S.res(p, 'ad')` (resim `resim/ad.png`; Read ile BAK). Program saati ilerleyince tarayıcıda da `S.giris`'i yeni saatle yap. Kopan oturumda `$A kapat`, `$A tarayici`.
- `/root/destek-ortam/s10/arac/kit.mjs`: veriyi hızlı girmek için küçük istemci (`new K(url).giris()`, `cari`, `fatura`, `iade`, `tahsil`, `borc`, `supheli`, `cek`, `kart`; başka adresleri tarayıcının ağ isteklerinden — `S.<ad>.net` — öğren). SONUÇ ekrandan ve PDF / Excel'den okunur. Reddedilen istek başarı değildir (ders 3). Uydurma telefon 0500 111 22 33 …; gerçek EDM / GİB / Meta / lisans çağrısı yok.
- Makine ortak: aynı anda bir program sunucusu (karşılaştırmada iki) + bir tarayıcı; tam test, mutasyon, ölçüm YOK. `pkill` / joker silme yok; işin bitince `$A kapat` ve sunucularını durdur.

## Kapsam — bu satırların HEPSİ yürünür (prensip §10, AYNEN); 'değişmedi' yürümemek için neden sayılmaz
{satirlar}
Her satır ekrandan, gerçek tıklamayla yürünür; sayı elle hesapla karşılaştırılır, resme bakılır. "Düzenle" yazan her yerde kayıt dolu açılır ve dokunmadan da kaydedilir.
{g['kapsam']}
Verin AYIRT EDİCİ olsun (ders 59): her müşteride ve belgede farklı tutar, farklı gün, vadesi belge gününden farklı.

## Sınıflama
YÜKSEK / ORTA yalnız: para / defter / KDV / stok sayısı yanlışı, veri kaybı ya da sessiz değişme, yetkisiz erişim, devrin yapılamaması ya da geri alınamaması, günlük işin yapılamaması. Gerisi (söz, görünüm, klavye, dar ekran, öneri) DÜŞÜK. Bulguyu 2.5.3'te de dene ve yaz: 'yayında da var' ya da 'bu sürüm getirdi'. ESKİ HATA DA BULGUDUR (kullanıcı kararı): günlük işte bilgi ya da sayı bozuyorsa bu sürümde düzeltilir — bu yüzden her bulguya NE SIKLIKTA karşılaşılacağını yaz (her gün / ayda bir / çok seyrek). Para / kapama / defter kuralı gerekiyorsa karar verme: 'KULLANICIYA SORULMALI' (iki seçenek + öneri + hangi sayı ne olur). HIZ: insanın fark edemeyeceği yavaşlık bulgu değildir.
ZATEN YAZILI, yeniden raporlama: İadeyi Düzelt'in açık taksitleri yeniden bölmesi; aynı gün aynı vadeli iki faturadan birinin yeniden kaydedilmesi; belgenin satıcı bilgisinin yenilenmesi; ayarlardan kaldırılmış masraf türü; POS İadesi satırının düzenlenememesi; ciro edilen çekin Faturayı Düzenle'de görünmemesi; eksi stokta yinelenen soru; açılış stoku satırına tutar; 'Taksite Say'ın iki köşesi; kartın üstündeki Kalan'ın Alacak Yaz'ı düşmemesi; vergi no'su olmayan carinin kartı düzeltilince eski belgedeki ad.

## Süre ve kayıt
- ANA YANIT ≤ 75 dk: önce bütün satırları bir kez yürü, derine sonra in. YÜKSEK / ORTA kuşkusunu gördüğün AN raporun BULGULAR bölümüne yaz, commit et, gönder — ana oturum oradan okuyup sen sürerken yeniden üretir. Süre biterken kalan satır DENENMEYEN'e nedeniyle.
- Raporun `docs/devir/2.5.4-DEVAM/s10-{ad}-rapor.md`, resimler `docs/devir/2.5.4-DEVAM/s10-{ad}-kanit/` (en çok 12 küçük jpg; müşteri verisi yok). Her bölüm bitince `git add <yol>`, commit, `git push origin HEAD:refs/heads/claude/ajan-254-s10-{ad}` (ağ hatasında 2 / 4 / 8 / 16 sn; zorlama yok). Commit sonu iki satır: `Co-Authored-By: Claude <noreply@anthropic.com>` / `Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og`. Model adı hiçbir yerde yazılmaz. Commit yalnız kendi raporun ve resimlerindir (ajan tanımındaki 'commit yapma' program dosyalarını anlatır). Kendi arka plan işin sürerken rapor vermeden bitirme.
- SONRAKİ SÜRÜME BIRAK (kullanıcı, AYNEN: "yapılan işlerde döngüye girmeyelim detaylara boğulup, programı yada kullanıcıyı etkileyemem hususları 2.5.1 sürümüne bırakalım").

## Rapor (≤ 120 satır; son iletin özeti ≤ 45 satır)
İLK SATIR hüküm: 'YÜKSEK / ORTA VAR (n)' ya da 'YOK'. BULGULAR: sınıf · ekran · adımlar (girilen veri ve gün, baştan yapılabilecek açıklıkta) · beklenen (elle hesap) ↔ görülen · 2.5.3'te · ne sıklıkta · etkisi · en küçük öneri · resim. Sonra tablo '§10 SATIRLARI': satır · yürünen adımlar · elle hesap ↔ ekran (tutan / tutmayan) · dokunmadan kaydet (pencere adları, değişen var mı). Sonra DÜŞÜK (tek satırlık), DOĞRULANMADI, DENENMEYEN (nedeniyle), okuduğun dosyalar.{' Lisanslı SMMM görüşü yerine geçmezsin; emin olmadığın yerde söyle.' if g['mm'] else ''}
"""

for ad, g in GOZ.items():
    s = metin(ad, g)
    open(f"{B}/s10-{ad}-istem.txt", "w", encoding="utf-8").write(s)
    print(ad, len(s))
