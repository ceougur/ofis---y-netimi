#!/usr/bin/env python3
# 2.5.4 SON ADAY — iki inceleme metni: ms-254 (mali müşavir S) ve ux-254 (arayüz ve kullanılabilirlik); ikisi de kodu GÖRMEZ, aynı anda çalışır (kullanıcı 22.12.2026: ajan sayısı sınırsız).
# Karar özeti ms-ux-kararlar.md: iş listesi C + D'nin aşağıda adıyla seçilen kayıtları AYNEN. python3 -I ms-ux-uret.py  (yerel etiket t254-aday gerekir; DENEME=1 → etiketsiz yazar)
import io, os, re, subprocess
ANA = "/home/user/ofis---y-netimi"; D = ANA + "/docs/devir/2.5.4-DEVAM"
L = io.open(ANA + "/docs/devir/2.5.4-IS-LISTESI.md", encoding="utf-8").read().split("\n")
def bolum(bas):
    a = next(i for i, l in enumerate(L) if l.startswith(bas)); b = next((i for i in range(a + 1, len(L)) if L[i].startswith("## ")), len(L)); return [l for l in L[a + 1:b] if l.strip()]
C, KD = bolum("## C."), bolum("## D.")
def yol(l):  # ana oturumun kanıt / ağaç yolları ve commit kimlikleri çıkarılır; kalan metin AYNEN
    l = re.sub(r"`?(server|client|test|tools)/[^\s;,)`]+`?", "(kod yolu)", l); l = re.sub(r"(yedek-ana|ana-yk|/root/destek-ortam)/[^\s;,)]+", "(ana oturumun kanıtı)", l); return re.sub(r"\b(?=[0-9a-f]*\d)[0-9a-f]{9}\b", "(commit)", l)
def sec(adlar):
    o = []
    for a in adlar:
        k = [l for l in KD if re.match(r"- \**" + re.escape(a) + r"[ *(=:]", l)]; assert k, a; o += [yol(x) for x in k]
    return o
PARA = ["S-DKKS413-1", "S-P1-IKIKEZ", "BM-253-SORU-MSUX1", "BM-254-P1UC-KARAR", "BM-254-SORU-FREN", "BM-254-SORU-UC", "BM-254-B4-SINIR", "BM-254-EKSI-KASA", "BM-254-EKSI-KASA-2", "BM-254-D1B3-SINIR", "BM-254-D2-KABUL", "BM-254-IK-KABUL",
  "BM-254-OCAK-SUPHELI", "BM-254-BAG-OLCUTU", "BM-254-IKI-KOSE", "BM-254-KILITLI-OCAK", "BM-254-NET-KALAN", "BM-254-DK-YENILE", "BM-254-DK-IKIKART", "BM-254-GECIKMIS-SUPHELI", "BM-254-PARCA-SIRASI", "BM-254-OLU-BAG", "BM-254-IK-KOK", "BM-254-IK-KOK-2", "BM-254-IK-KOK-3", "BM-254-UC-255", "BM-254-NEDEN-CUMLESI", "BM-254-UC-DUZELTME", "BM-254-UC-SIRA", "BM-254-GECIKMIS-TEK-AD"]
EKRAN = ["BM-254-SORU-F3", "BM-254-EK-5", "BM-254-EK-5B", "BM-254-EK-6", "BM-254-MUSTERI-1", "S-254-MUSTERI-1", "BM-254-SORU-M12", "BM-254-MUSTERI-2", "S-254-MUSTERI-2", "BM-254-MUSTERI-2-YER", "BM-254-MUSTERI-2-KURULUMSUZ", "BM-254-MUSTERI-2-KLASORSUZ",
  "BM-254-MUSTERI-2-SART", "BM-254-MUSTERI-2-ONAY", "BM-254-MUSTERI-2-YERLESIM", "BM-254-MUSTERI-2-YERLESIM-2", "BM-254-MUSTERI-2C-YANIT", "BM-254-MUSTERI-2-KOPYALA", "BM-254-MUSTERI-2D-YANIT", "BM-254-MUSTERI-3", "S-254-MUSTERI-3", "BM-254-SORU-M3",
  "BM-254-MI-KARARLAR", "BM-254-DALGA-KARARLAR", "BM-254-NUMARA-90", "BM-254-NUMARA-TEK", "BM-254-YURTDISI", "BM-254-KAYIT-ADI", "BM-254-D4-SOZ", "BM-254-OH-KABUL", "BM-254-OH-SAYI", "BM-254-SIRKET-YETKI", "BM-254-RAPOR-YETKI", "BM-254-KILAVUZ-HAP", "BM-254-KILAVUZ-VERI-SAGLIGI"]
kararlar = "\n\n".join(["# 2.5.4 SON ADAY — karar özeti (mali müşavir ve arayüz incelemesi için; kararlar iş listesinden AYNEN)",
 "Kod, dosya adı ve iç kısaltmalar yalnız karar metninin parçasıdır; KOD OKUMA. 'KULLANICI KARARI / AYNEN' ürün sahibinin sözüdür; 'BAŞ MİMAR KARARI' ona gösterilen yorumdur (değerlendir). Aynı konuda SONRAKİ tarihli olan geçerlidir. "
 "Temel kural S-KD3-3 = a: 'devirli dosyanın borç sırası devirsiz dosyanınkiyle AYNIDIR' (devirli = devirsiz). Önceki sürümlerin süren para kararları: docs/devir/2.5.3-DEVAM/ms-ux-son-kararlar.md (gerekince ARA, baştan sona okuma). Bilinen sınırların kullanıcı dilindeki hâli: docs/2.5.4-DEGISIKLIKLER.md.",
 "## 1. Sorular ve yanıtları", *[yol(x) for x in C], "## 2. Para, devir, Dönem Kilidi", *sec(PARA), "## 3. Ekran, müşteri istekleri, WhatsApp, yetki", *sec(EKRAN)]) + "\n"
io.open(D + "/ms-ux-kararlar.md", "w", encoding="utf-8").write(kararlar)

ESKI = "/root/destek-ortam/ana-yk/son3"
def bas(ad, kim): return f"Sen DestekOfis 2.5.4 SON ADAYININ {kim} incelemecisisin: programın kodunu GÖRMEDEN, müşterisi gibi dışarıdan kullanır, yalnız HATA ararsın. TEK tur. Yanıtın ve raporun Türkçe.\n"
def ortam(ad, dk): return f"""## Hazırlık
1. Kendi ağacında (kendi commit'in YOKKEN) `git reset --hard t254-aday`, `git log --oneline -1` (tutmuyorsa DUR, bildir); `git sparse-checkout set --no-cone '/*' '!/docs/kanit/'`; `ln -s /home/user/ofis---y-netimi/node_modules node_modules`. Bu ağaç YALNIZ programı çalıştırmak içindir.
2. Oku: `/home/user/ofis---y-netimi/docs/devir/2.5.4-DEVAM/ms-ux-kararlar.md` (kendi ağacında YOK, ana depodan okunur), kendi ağacında `docs/2.5.4-DEGISIKLIKLER.md` (bilinen sınırlar dahil), `client/kilavuz/DestekOfis-Kullanim-Kilavuzu.pdf` (ilgili bölümler){', `docs/erp/MALI-MUSAVIR-AJANI.md` §2, §3, §5' if ad == 'ms-254' else ''}. CLAUDE.md bağlamında yüklü (dersler, yazım düzeni, DEVİR NEDEN DURDU).
3. OKUMA (bağımsızlık; dokunulursa tur GEÇERSİZ): HER ağaçta `server/`, `client/` (kılavuz PDF'i hariç), `test/`, `tools/`, `bulut/`, `docs/kanit/`; git geçmişi / fark; iş listeleri ve KAYIT; `docs/devir/2.5.4-DEVAM/` altında yukarıdakiler ve kendi `{ad}-*` dosyaların dışındakiler; `/root/destek-ortam/` altında kendi klasörün dışındakiler (adı aşağıda geçen araçlar yalnız ÇALIŞTIRILIR); `.claude/worktrees/**`.

## Ortam
- Klasörün `/root/destek-ortam/{ad}/` (veri, betik, resim, indirilen PDF / Excel, hesap çizelgesi). Programı başlat: `mkdir -p /root/destek-ortam/{ad}/tmp && TMPDIR=/root/destek-ortam/{ad}/tmp KOD=<ağacın mutlak yolu> nohup node /root/destek-ortam/ms-ux-son/arac/baslat.mjs --veri /root/destek-ortam/{ad}/<veri> --port 0 --saat <ISO, ör. 2026-11-02T09:00:00+03:00> > /root/destek-ortam/{ad}/sunucu-<ad>.log 2>&1 &` → günlükteki `HAZIR` satırında adres, kullanıcı, parola. Saat verilen andan akar; gün değiştirmek için KENDİ sürecini `kill <pid>` ile durdur, aynı `--veri` ile yeni `--saat` ver.
- YAYINDAKİ SÜRÜM (2.5.3): aynı başlatıcı, `KOD={ESKI}` (yalnız ÇALIŞTIRILIR, içine yazılmaz). Güncelleme denemesi: 2.5.3'te veri gir, sunucuyu kapat, veri klasörünü `cp -a` ile kopyala, kopyayı adayla aç.
- Tarayıcı Playwright, `PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194` (`playwright install` YOK); sayfa açılmadan `page.clock.install({{ time }})` sunucunun saatiyle aynı ana. Pencere seçicisi ders 39. Veri girişini hızlandırmak için programın API'si kara kutu olarak kullanılabilir (adresleri tarayıcının ağ isteklerinden öğren); SONUÇ ekrandan ve PDF / Excel'den okunur. Müşteri verisi yok; telefon yalnız uydurma (0500 111 22 33 …). Gerçek EDM / GİB / Meta / lisans çağrısı yok.
- Makine ortak: aynı anda en çok bir program sunucusu + bir tarayıcı (karşılaştırmada iki sunucu); tam test, mutasyon, hız ölçümü YOK. İşin bitince yalnız kendi süreçlerini kapat; `pkill` / joker silme yok; disk 5 GB'ın altına inmez.
- KAYDET: rapor taslağının her bölümü biter bitmez commit (`git add <yol>`) ve `git push origin HEAD:refs/heads/claude/ajan-254-{ad}` (ağ hatasında 2 / 4 / 8 / 16 sn; zorlama yok). Commit sonu iki satır: `Co-Authored-By: Claude <noreply@anthropic.com>` / `Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og`. Model adı hiçbir yerde yazılmaz. Commit yalnız kendi raporun ve kanıtın içindir (ajan tanımındaki 'commit yapma' program dosyalarını anlatır). Kendi arka plan işin sürerken rapor vermeden bitirme.
- SÜRE: hedef {dk} dk. Süre biterken listeyi alttan kes; yetişmeyen madde DENENMEYEN'e nedeniyle.
"""
def rapor(ad, tablolar): return f"""
## Sınıflama (kullanıcı kararı S-BITIS-1 = A: etkiye göre)
YÜKSEK / ORTA yalnız: para / defter / KDV sayısı yanlışı, veri kaybı, yetkisiz erişim, devrin yapılamaması ya da geri alınamaması, kullanıcının kararının ekranda uygulanmaması, günlük işin yapılamaması. Gerisi (söz, görünüm, klavye, dar ekran, kılavuz, öneri) DÜŞÜK — hepsini ayrı başlıkta yaz. 2.5.3'te de aynen olan davranış ayrıca işaretlenir. Bilinen sınırlar bulgu değildir; etkisi yazılandan büyükse bulgudur. Para / kapama / defter kuralı gerekiyorsa karar verme: 'KULLANICIYA SORULMALI' (iki seçenek + öneri + hangi sayı ne olur; uç durumsa 'Uç durum böyle kalsın (BİLİNEN SINIR)').
SONRAKİ SÜRÜME BIRAK (kullanıcı, AYNEN: "yapılan işlerde döngüye girmeyelim detaylara boğulup, programı yada kullanıcıyı etkileyemem hususları 2.5.1 sürümüne bırakalım"). HIZ (AYNEN): "Kullanıcının farkedemeyeceği yavaşlıkları düzeltmeye çalışma. Ms niyeleri insan gözü farkedemez".

## Rapor (`docs/devir/2.5.4-DEVAM/{ad}-rapor.md`; son iletin özeti, ≤ 60 satır)
İLK SATIR hüküm: 'YÜKSEK / ORTA VAR ya da YOK'. Her bulgu: sınıf, ekran, adımlar (girilen veri ve gün), beklenen (kendi hesabın ya da kararın satırı) ↔ görülen, 2.5.3'te de var mı, etkisi, en küçük öneri, resim / PDF yolu (`docs/devir/2.5.4-DEVAM/{ad}-kanit/`, en çok 25 küçük resim). {tablolar} Sonra SONRAKİ SÜRÜME, DOĞRULANMADI, DENENMEYEN, okuduğun dosyalar.
"""
ms = bas("ms-254", "MALİ MÜŞAVİR S (son aday denetimi)") + ortam("ms-254", 150) + """
## Kapsam (öncelik sırasıyla; 2.5.4'ün değiştirdiği yerler — 2.5.3'ün tam yıllık denetimi kendi son adayında yapıldı)
YÖNTEM: iki şirket kur, ikisine AYNI kayıtları gir; yalnız birini devret (Yönetim → Yıl Sonu Devri). İkizde aynı kural, aynı sayı beklenir. Her sayı önce kendi elle hesabın, sonra ekran, sonra PDF / Excel. Verin ayırt edici olsun (ders 59: her müşteride farklı tutar ve vade).
1. ŞÜPHELİ ALACAK VE DEVİR: Aralık'ta Şüpheliye Al (tam, kısmi, iki ayrı kayıt), Ocak'ta devirden ÖNCE ve SONRA faturaya bağlı / bağsız tahsilat, küçük çek, iade, Şüpheliden Çıkar, Değersiz Yaz; yeni yılda şüpheliye alma. Karşılaştır: cari kartı (borç, Gecikmiş), Açık Faturalar, + Tahsilat'ın Kapatılacak Fatura listesi, Alacak Yaşlandırma, Nakit Akışı, Mizan 120 / 128 / 129 / 654, Mutabakat Testi.
2. DEVRİ YENİLE: geç gelen Aralık faturası; oturumda iade, iptal, düzenleme; yeni yılda iadesi olan geçen yıl faturası (durmalı, nedeni ve yolu yazmalı — yazdığı yolu AYNEN yürü, sonunda bitmeli); yeni yıldaki iade iptal edildikten sonra aynı iptal; Vazgeç; Devri Geri Al → sayılar devir öncesiyle birebir. Geçen yıl faturasına bağlı bir tahsilatı / çeki sil, faturayı oturumda iptal et ya da başka cariye taşı, Bitir'den sonra Silinenler'den geri yükle: programın yazdığı neden doğru mu.
3. İKİ TAKSİT KARTLI MÜŞTERİ: kartların arasında, öncesinde ve sonrasında alınmış ödeme; devirden sonra yeniden dağıtma (iki kart da), kapatma, vade değiştirme (iki kartın taksiti AYNI güne gelsin), kısmi şüpheli. Kart Kalan'ları, taksit satırları, Gecikmiş.
4. EKSİ KASA İLE DEVİR: açılış fişi, Kasa Defteri, Mizan, nakit akış; yeni yılın ilk tahsilatından sonra.
5. DÖNEM KİLİDİ + İADE: Mevcut Borcu Taksitlendir kartı, kilit altında iade, kilidi kaldır / geri koy (900 TL'lik kartta doğrusu 600); karttan tahsilat formunun nedenleri ve sınırı.
6. GÜNCELLEME: 2.5.3'te kurulmuş ve 2.5.3 ile DEVREDİLMİŞ dosyayı adayla aç: sessiz para hareketi yok mu; Devri Yenile'yi bir kez çalıştırınca Açık Faturalar ve kart payları kararların dediği gibi mi.
7. GECİKMİŞ BORÇ ↔ ÖDEME HATIRLATMA: cari kartındaki tutar ve en eski vade ↔ WhatsApp hatırlatma önizlemesi ↔ elle metin; tedarikçi, şüpheli, sözlü müşteri. Aynı sayı şu raporlarda da: Cari Listesi ve Bakiyeler'in Gecikmiş Borç sütunu (ekran, PDF, Excel) ve TOPLAM'ı, Cari Mizanı'nın 'Gecikmiş Borcu Olanlar' süzgeci, Anlık Durum, Birleşik Rapor.
8. KISA YIL: iki KDV oranlı satış / alış, iade, çek, POS, stok, KDV Mahsup → ay sonu Mizan eşit, KDV Özeti = Mizan 191 / 391, devir sonrası açılış = kapanış.
9. GÖRÜŞ: docs/2.5.4-DEGISIKLIKLER.md 'BİLİNEN SINIRLAR' içindeki para satırlarının etkisi mevzuat ve yaygın uygulama açısından yazılandan büyük mü (resmî kaynak ya da yaygın program belgesi: bağlantı + tarih; yoksa 'GÖRÜŞ').
""" + rapor("ms-254", "Tablolar: DEVİRLİ = DEVİRSİZ (rapor · ikiz · devirli · aynı mı), AÇILIŞ = KAPANIŞ, KARAR ÖRNEKLERİ (karar · kararın sayısı · ekran), 2.5.3 → 2.5.4 (rapor · önce · sonra). Lisanslı SMMM görüşü yerine geçmezsin; emin olmadığın yerde söyle.")
ux = bas("ux-254", "ARAYÜZ VE KULLANILABİLİRLİK") + ortam("ux-254", 150) + """
## Kapsam (öncelik sırasıyla; her adımda resim AL ve BAK; gerçek tıklama, Tab / Enter / Esc, insan hızı)
1. MÜŞTERİNİN ÜÇ İSTEĞİ, müşteri gibi: (a) Excel'den yüklenmiş tabloda sütun sırası — yönetici ⇄ Sırala ile dizer, başka kullanıcı bozamaz; yeni kayıt, boş alan, yeniden yükleme, silme + geri alma, program yeniden açılınca sıra aynı; (b) karttan 1, 2, 3, 6, 10 resim seç (yatay, dikey, çok büyük, bozuk dosya, PDF karışık) + kart bilgileri → WhatsApp İçin Hazırla → Kopyala / WhatsApp'ta Aç: görselin yerleşimi (bilgiler en altta, resimler sayfayı doldurur), en çok bir Ctrl+V, numarasız kayıt, 390 px; Belgeler penceresinden aynı yol; (c) Kayıt Adı: yeni kayıt, ✎ ile değiştirme, boş bırakma, aynı ad iki kez, Excel'de KAYIT ADI sütunu; listelerde, aramada, raporda, WhatsApp görselinde aynı ad.
2. KULLANICININ İKİ İSTEĞİ: tablonun üstündeki kartlar (iki ince kart, tablo yukarı kaydı; dar ve geniş ekran, boş dosya, tutar / tarih sütunu olmayan tablo, tek ve çok sekmeli dosya); Görevler penceresinde + Görev Ata, Verdiğim Görevler, bildirim; Görev Ata'ya giden eski yol kalmış mı.
3. ÖDEME HATIRLATMA: kişi seçimi, nedenler, Yine de Ekle, Yine de Gönder, 'N kişiye … daha önce gönderildi' sayısı, önizleme; bağlı değilken görünen yol. (Gerçek gönderim yok.)
4. YIL SONU DEVRİ VE DEVRİ YENİLE EKRANI: sihirbaz, durma nedenleri (açık Türkçe, ne oldu / neden / ne yapmalı / nereye), geri alma sonucu, Devir Raporu, düzeltme oturumunun şeridi, Dönem Kilidi'nin bekleme yazısı, iki sekme aynı anda.
5. TAKSİT KARTI: + Tahsilat'ta Hangi Taksite listesinin nedenleri, sınır, avans notu; Açık Faturalar ve + Tahsilat listesi.
6. YETKİ: muhasebe, avukat, personel ve yalnız bir şirkete yetkili kullanıcı: Birleşik Rapor, Yönetim, devir, Sütunları Sırala, şirket değiştirme; adres çubuğuna yazılan adres dahil.
7. İLK KULLANIM: boş kurulum, deneme sürümü penceresi (Daha Sonra → üç gün), ilk Excel, ilk kayıt, ilk cari; 2.5.3 verisinin adayla ilk açılışı.
8. GENEL: her pencere başlığı, düğme, sütun adı yazım düzeninde mi; iç kod, İngilizce, ISO tarih görünen ileti; ders 57 (yeni ya da değişen her denetim komşusuyla aynı yazı ailesi, punto, yükseklik, çerçeve — hesaplanmış stille tablo); 390 px ve 1366 × 768; kılavuz bu sürümde BAŞTAN SONA kısaltıldı (33 sayfa): her bölümündeki ad, adım ve resim ekranla aynı mı, eksik kalan günlük iş var mı.
""" + rapor("ux-254", "Tablolar: İSTEK (istek · ekranda var mı · resim), DERS 57 (denetim · komşu · punto / yükseklik / çerçeve · uyuyor mu), KILAVUZ (cümle · ekran · aynı mı).")
if os.environ.get("DENEME") != "1": subprocess.run(["git", "-C", ANA, "rev-parse", "--verify", "-q", "t254-aday^{commit}"], check=True)
for ad, m in (("ms-254", ms), ("ux-254", ux)): io.open(f"{D}/{ad}-istem.txt", "w", encoding="utf-8").write(m)
print(len(kararlar), len(ms), len(ux))
