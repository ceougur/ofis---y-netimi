# 2.5.5 birleşik ağacın (dal claude/ajan-255-aday-ana) dört bağımsız DAR KONTROL metni: dk-para2, dk-para3-hesap, dk-para3-ekran, dk-son-6. (docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md §9)
# dk-para-uret.py'nin yerine geçer: kapsam birleşik ağaca göre, ana oturumun ekleri (Mahsup Et, aynı gün, bölünmemiş kalan, kapalı kart) ve uç durum süzgeci eklendi. Kararlar, hücreler, bilinen sınırlar iş emrinden AYNEN;
# "nasıl yazıldığı" incelemeciye VERİLMEZ. Kurallar dk-son-5'in metninden. Kullanım: python3 -I dk-para-uret-2.py <birleşik ağacın commit'i>   (göndermeden önce okunur — ders 56)
import os
import sys

B = os.path.dirname(os.path.abspath(__file__))
UC = sys.argv[1]


def oku(ad):
    return open(os.path.join(B, ad), encoding="utf-8").read()


def bolum(t, bas, son):
    i = t.index(bas) + len(bas)
    return t[i:t.index(son, i)].strip("\n")


s5 = oku("dk-son-5-istem.txt")
KURAL = s5[s5.index("## Kurallar\n"):s5.index("## Rapor (")].rstrip("\n")
# Kullanıcı, 24.12.2026 19:00 UTC, AYNEN: "Bu nasıl bir küçük ekmiş bu kadar uzun sürüyor?" (ajan işini 27 dakikada bitirip bir saatten uzun koşu sırası beklemişti)
ESKI_BEKLE = "- Kendi arka plan işin sürerken rapor vermeden bitirme."
assert KURAL.count(ESKI_BEKLE) == 1
KURAL = KURAL.replace(ESKI_BEKLE, "- SIRA İÇİN BEKLEME: hükümlerin hazırsa, sırada bekleyen ya da süren uzun koşunu DURDUR (yalnız kendi sürecin), rapora 'ana oturuma bırakıldı: <komut>' yaz ve bitir. Hükmü değiştirecek koşu sürüyorsa bitirmeden bekle.")
RAPOR = s5[s5.index("## Rapor ("):].rstrip("\n").replace("Her bulgu: önem (", "Her bulgu: KAÇ ŞART gerektirdiği (madde madde), önem (")
SUZGEC = next(x for x in s5.split("\n") if x.startswith("İŞLEYİŞ SÜZGECİ"))
UCDURUM = """- UÇ DURUM SÜZGECİ (kullanıcı, 24.12.2026, AYNEN: "Bence bunlar uç durum sence değil mi?"; "Bu üç durum bilinen sınır olarak kabul edilsin, zorlamak anlamsız"): her bulguda KAÇ ŞARTIN bir araya gelmesi gerektiğini madde madde yaz.
  Borç, Kasa ve defter doğruysa, çıkış yolu varsa ve dört ya da daha çok seyrek şart gerekiyorsa 'BİLİNEN SINIR önerisi' diye işaretle. Para sayısını, veriyi ya da deviri bozan bulgu elemeye GİRMEZ."""
ORTAK_BILINEN = """- 2.5.3 ve öncesiyle devredilmiş gerçek dosya YOKTUR; '2.5.4 ile devredilmiş dosya' GERÇEK sınıftır. Milisaniye farkı bulgu değildir; en az 1 saniye VE en az %20 yavaşlama bulgudur.
- Davalık (şüpheli) müşteri + iadeli fatura + o faturaya kalanından fazla tahsilat + ardından kilit: BİLİNEN SINIR, bu sınıfta yeni hata ARAMA.
""" + UCDURUM

EK_KARAR_3 = """- Mahsup Et ve aynı gün (BAŞ MİMAR KARARI, S-254-KART-KALAN = B ve S-255-9 = A'nın devamı): kartın açıldığı gün sonradan yazılan Alacak Yaz / alış ile Mahsup Et de kartın Kalan'ından düşer, kendi adıyla ("Alacak Yaz ile Kapanan" / "Alış ile Kapanan") durur. YALNIZ GÖSTERİM: kapama sırası, taksitlerin kalanı, bakiye, Gecikmiş değişmez; bir kalem kartlara toplam tutarından fazla sayılmaz.
- Geçen yıl kapatılmış kart (BAŞ MİMAR KARARI): kural değişmez, kart yeni yılda açılmaz (2.5.2'den beri). Yeni karta giden istek reddedilir; cümle çalışan yolu söyler (Yıl Sonu Devri → Devri Yenile → kartta Yeniden Aç, Otomatik Dağıt → Bitir).
- Bölünmemiş kalan (BAŞ MİMAR KARARI): bir taksiti silinmiş kartta hiç para alınmadıysa devirden sonra da "Tahsil Edilen" 0'dır.
- S-255-22 = A (kullanıcı): karttan alınan para geri ödenince vadesi en geç olan ödenmiş taksit açılır.
"""
EK_HUCRE_3 = """| L27 (elle hesap) | fatura 900; aynı gün Mevcut Borç kartı 900; aynı gün Alacak Yaz 100; sonra 500'lük yeni fatura | kartın Kalan'ı 800, Alacak Yaz ile Kapanan 100, taksitler toplamı 800; bakiye 1.300; yeni kart 500 KABUL, 500,01 RET | bugün Kalan 900, sınır 400 |
| L28 (elle hesap) | fatura 700; Mevcut Borç kartı 700; aynı kişiden alış 110; alışın Mahsup Et'i 110 | mahsuptan önce ve sonra Kalan 590, Alış ile Kapanan 110; bakiye 590 | bugün ikisinde de Kalan 700 |
| L29 (elle hesap) | fatura 1.000 iki Mevcut Borç kartına bölünmüş (600 ve 400); faturaya bağlı tahsilat 300 | iki kartın Kalan'ı toplamı 700 = taksitlerin toplamı = bakiye | bugün de doğru: bekçi |
| L30 (elle hesap) | "Yeni Borç" kartı 900 (01.12.2026), karttan 200, 09.12 Kartı Kapat (Borçta Kalsın); DEVİR; 08.01.2027 Mevcut Borç kartı 700 denenir | RET; cümlede 2026, kart adı, 700,00 TL ve Devri Yenile yolu; yol (Otomatik Dağıt, 5 taksit, ilk vade 01.02.2027) yürününce kartın Kalan'ı 700: 0 · 160 · 180 · 180 · 180, Gecikmiş 0 | bugün KABUL görünür, yeni kartın taksitleri 0 kalır, Gecikmiş 700 |
| L31 (elle hesap) | fatura 900; aynı gün iki Mevcut Borç kartı (600 ve 300); aynı gün Alacak Yaz 100 ve alış 50 | iki kartın "Alacak Yaz ile Kapanan" toplamı 100, "Alış ile Kapanan" toplamı 50, Kalan toplamı 750 | aynı kalemi iki karta da yazan kod 200 / 100 |
| BOS (elle hesap) | fatura 900; Mevcut Borç kartı 3 × 300; üçüncü taksit silinir; DEVİR | Tahsil Edilen 0, Kalan 900 (devredilmemiş ikiz gibi) | bugün Tahsil Edilen 300, Kalan 600 |"""
EK_SINIR_3 = """- Dönem Kilidi varken kilitli aydaki TAKSİTLİ faturaya yazılan iadenin payı, devirden sonra kartta "İade ile Kapanan" yerine "Tahsil Edilen"de görünür; ilk taksitin tahsilat formu iadeyi düşmeden önerir (bakiye, Kalan, Gecikmiş doğru).
- Mevcut Borç kartında taksitlere bölünmemiş tutar varken kart seçmeden alınan para o tutarı kapatırsa kartın üstündeki Kalan düşmez (2.5.4'te de); Otomatik Dağıt düzeltir.
- Davalık kartta Mutabakat uyarısının üç seyrek sırası (sürüm belgesinde yazılı)."""

AGAC = f"""Kendi ağacın: `git fetch origin claude/ajan-255-aday-ana`, `git reset --hard {UC}`, `git log --oneline -1` ile doğrula, `git sparse-checkout set --no-cone '/*' '!/docs/kanit/'`, `ln -s /home/user/ofis---y-netimi/node_modules node_modules` (`npm ci` YOK). Ağaç bütün 2.5.5 kodunu taşır (yayımlanacak program budur); yalnız aşağıdaki fark senin."""
YAYIN = """Yayındaki sürüm: etiket `v2.5.4` (`test/guvenilirlik/surumler.mjs` `bootVersion("v2.5.4", …)` gerçek kodunu açar)."""

ISLER = {
    "dk-para2": dict(
        girdi="para-2-girdi.md", dakika="75",
        fark="""FARK (paketin kendisi): `git diff t255-birlesim-6..aaa74fe77 -- server client test` (tamamını oku). ÖNCEKİ kod: etiket `t255-birlesim-6` (ayrı kopyada).
İddia (Y1) `t255-birlesim-6` ↔ `aaa74fe77` arasında (yalnız bu paketin farkı), öbür iddialar birleşik ağaçta denenir.""",
        ne="ikinci yıl devrini: bankaya geçmemiş POS, geçen yılın faturasına iade sınırı, iki yıl taşınan faturanın adı ve tutarı, geçen yılın kârının Geçmiş Yıllar Kârları'na aktarımı, bankadaki çek",
        iddia="""(Y1) İLK YILIN DEVRİ BAYT BAYT AYNI: bir kez devredilen dosyada bu fark hiçbir sayıyı, satırı, açıklamayı, fişi, raporu, Ön Denetim cümlesini ve arşivi değiştirmez (2.5.5'i kullanacak herkes önce bunu yaşar; en ağır iddia budur). Devri Geri Al ve Devri Yenile de. Bilinen tek ayrık: 2.5.4 ile devredilmiş dosyanın Bilanço'sunda geçmiş yıl satırı yıl yıl ayrılır (H27, H28).
(Y2) Tablodaki her hücre gerçek programda tutar; iki kez devredilmiş dosya, hiç devredilmemiş ikizle cari cari aynıdır (bakiye, Gecikmiş, Açık Faturalar'da ad / tutar / kalan, taksitler, Alacak Yaşlandırma, Mutabakat Testi).
(Y3) Defter: her fiş dengeli; ikinci devrin açılışı = önceki yılın kapanışı hesap hesap; 570.Y / 580.Y ve 590 / 591 karardaki gibi; Bilanço'da Aktif = Pasif, Dönem Net Kârı yalnız o yılın; Gelir Tablosu değişmez; Büyük Defter = Mizan.
(Y4) Geçen yılın faturasına iade: miktar hiçbir sırada fatura miktarını aşmaz (iade, iade iptali, Silinenler'den geri yükleme, Devri Yenile oturumu, arşiv okunamazken); reddeden cümle nedeni ve yolu söyler.
(Y5) 2.5.4'ün GERÇEK koduyla devredilmiş dosya bu kodla ikinci kez devredilir; sonuç Y2 ve Y3'teki gibidir.
(Y6) Devir yarıda kesilir ya da hata alırsa dosya devir öncesindeki hâlindedir; durduran neden açık Türkçedir.
(B1) `docs/2.5.5-DEGISIKLIKLER.md` §8'in "İkinci yıl devri" ve "Geçen yılın kârı ya da zararı" satırları programın yaptığıyla birebirdir.
(T1) Farktaki yeni / değişen testlerin dişi: hangi yanlış kodu geçirirlerdi?""",
        ara="""(a) Y1: AYNI dosyada yan yana, en az üç gerçekçi yıl (açık / kısmi / taksitli / iadeli fatura, çek portföyde ve bankada, bekleyen POS, şüpheli alacak, avans, stok, KDV mahsubu); devirden sonra bütün tabloların satır satır karşılaştırması (rastgele kimlik ve zaman hariç), Devir Raporu ve arşiv dahil. (b) Y2, Y3: KENDİ hesabın (programdan türetmeden) + tohumlu rastgele üreteç: iki yıl, iki devir ↔ hiç devredilmemiş ikiz. (c) Y5. (d) Y4. (e) Y6: devir sırasında hata zorlanarak. (f) Açık Faturalar, Bilanço ve Devir Raporu ekranda ve PDF / Excel'de, resme BAKILIR.""",
        ek_karar="""- Kendiliğinden aktarımın sınırı (BAŞ MİMAR KARARI, değerlendir): müşavirin fişle 590 / 591'den 570 / 580'e aldığı tutar ikinci kez aktarılmaz, yalnız kalan aktarılır.
""", ek_hucre="", ek_sinir="""- İki kez devredilmiş dosya en erken Ocak 2028'de oluşur; üçüncü devir yalnız tablodaki kâr hücresi için sınanır.
- Devirden sonra karşılıksız çıkan ve HİÇBİR taksite / faturaya sayılmamış çekin borcu faturanın değil çekin kalemidir (H32); bakiye aynı. 
- Kilitli aydaki faturaya yazılan iadenin payı devirden sonra kartta "Tahsil Edilen"de görünür (BİLİNEN SINIR)."""),
    "dk-para3-hesap": dict(
        girdi="para-3-girdi.md", dakika="75",
        fark="""FARK: `git diff t255-birlesim-6..c4a177cd7 -- server client test` ve `git show f968fb887 -- server test` (tamamını oku). ÖNCEKİ kod: etiket `t255-birlesim-6` (ayrı kopyada).
İddia (K2) `t255-birlesim-6` ↔ `c4a177cd7` arasında (yalnız bu fark), öbür iddialar birleşik ağaçta denenir.""",
        ne="taksit kartının hesabını: kartın Kalan'ı, mevcut borca açılan yeni kartın sınırı, iadenin kartı küçültmesi, geçen yılın iadesi ve çeki, Mahsup Et'te devrin özet satırı, bölünmemiş kalan. Sen HESAP gözüsün (API, veri tabanı, defter); ekranı başka göz inceler",
        iddia="""(K1) Kartın Kalan'ı hiçbir sırada yanlış değildir: Toplam = Tahsil Edilen + İade ile Kapanan + Alacak Yaz ile Kapanan + Alış ile Kapanan + Kalan (fazla tahsilat hariç); Kalan = taksitlerin kalanı + bölünmemiş açık kısım; dört yerde (kart penceresi, Taksitler listesi, cari kartı, Cari Listesi) ve raporlarda / PDF / Excel / mobil özette aynı sayı. Aynı kalem iki kartta iki kez sayılmaz; "… ile Kapanan" adı yanlış yazılmaz (Alacak Yaz'ı alış, alışı Alacak Yaz, tahsilatı mahsup diye göstermez).
(K2) BU FARK YALNIZ GÖSTERGEYİ VE SINIRI DEĞİŞTİRİR: carinin bakiyesi, Gecikmiş, taksitlerin hangi sırayla kapandığı, defter, KDV, tahsilat formunun sınırı ve önerisi (S118 = B), Kartı Kapat'ın sonucu hiçbir caride önceki koddan ayrılmaz.
(K3) Yeni kartın sınırı: aynı borç iki kez taksitlendirilemez; taksitlendirilebilecek gerçek borç ise reddedilmez (her iki yön). Düzenleme, silip geri yükleme, toplu kart, Borçta Kalsın ile kapatılmış kart ve yeniden açma dahil.
(K4) İade iki kartlı müşteride kartları tam iadenin tutarı kadar küçültür; tek kartta davranış DEĞİŞMEZ.
(K5) Devredilmiş dosya = hiç devredilmemiş ikiz (geçen yılın faturasından Ocak iadesi; taksite sayılmış çekin Ocak'ta karşılıksız çıkması ya da tahsil edilmesi; Alacak Yaz / alışla / Mahsup Et ile kapanmış taksit; bölünmemiş kalan); '2.5.4 ile devredilmiş dosya' Devri Yenile'den önce ve sonra.
(K6) Mahsup Et devrin özet satırını aday göstermez ve istekle de kabul etmez; devreden açık kalem ve eski mahsup kayıtları etkilenmez.
(T1) Farktaki yeni / değişen testlerin dişi: hangi yanlış kodu geçirirlerdi?""",
        ara="""(a) K1 ve K2: KENDİ Python ya da ayrı betik hesabın (programın kodundan türetmeden) + tohumlu rastgele üreteç: bir caride 1–3 kart ("Yeni Borç", Mevcut Borç, taksitli fatura), bağlı / bağsız tahsilat, Alacak Yaz, alış, Mahsup Et, iade, silme / geri yükleme, kart kapatma / açma / yeniden dağıtma, taksit silme, kısmi şüpheli, AYNI GÜN ve geriye tarihli kayıtlar; her adımdan sonra önceki kodla yan yana ve kendi hesabınla. (b) K3: sınırın bir kuruş altı ve üstü, her kart türü ve sırayla. (c) K5 rastgele ikizle. (d) K4, K6. (e) Hız: 100 kartlı carinin kartı ve Taksitler listesi önceki kodla.""",
        ek_karar=EK_KARAR_3, ek_hucre=EK_HUCRE_3, ek_sinir=EK_SINIR_3),
    "dk-para3-ekran": dict(
        girdi="para-3-girdi.md", dakika="75",
        fark="""FARK: `git diff t255-birlesim-6..c4a177cd7 -- server client test` (tamamını oku). ÖNCEKİ kod: etiket `t255-birlesim-6`; asıl karşılaştırman müşterinin bugün kullandığı `v2.5.4`.""",
        ne="taksit kartının EKRANINI ve günlük işi: yeni kutular (Alacak Yaz ile Kapanan, Alış ile Kapanan), Kalan'ın göründüğü her yer, mevcut borca kart açma ve ret cümleleri, yeniden taksitlendirme, Mahsup Et penceresi. Sen EKRAN ve GÜNLÜK İŞ gözüsün; hesabı başka göz inceler",
        iddia="""(E1) Yeni kutular yalnız sıfırdan büyükse görünür, adları ve alt yazıları yazım düzenindedir, komşu kutuyla aynı yazı ailesi, punto, yükseklik ve çerçevededir (ders 57); 390, 1.366 ve 1.920 genişlikte, %100 / %125 / %150 ölçekte taşma ve kayma yoktur.
(E2) Kart penceresi, Taksitler listesi, cari kartı, Cari Listesi, tablodaki kayıt penceresi, Rapor Merkezi Taksit Kartları, kart PDF'i ve Excel'i, mobil özet, WhatsApp / Ödeme Hatırlatma önizlemesi, makbuz ve ekstre AYNI Kalan'ı söyler; kartın taksit satırlarının toplamı kartın üstündeki sayıyla tutar.
(E3) Tahsilat formu: önerilen tutar ve sınır karardaki gibidir (S118 = B); eksik, tam ve FAZLA tutarda kullanıcı ne olduğunu ekrandan anlar.
(E4) Mevcut borca kart açarken reddeden cümle nedeni, tutarı ve ne yapılacağını söyler; söylediği yol AYNEN yürününce sonuç verir (bu yıl kapatılmış kart → Yeniden Aç → Otomatik Dağıt; geçen yıl kapatılmış kart → Devri Yenile yolu); toplu kart ekranında da.
(E5) GÜNLÜK İŞ: taksitli satış → tahsilat → aynı kişiden mal alma → Mahsup Et → Alacak Yaz (indirim) → iade → kartı kapatma → yeniden anlaşma; hiçbir adımda 2.5.4'te yapılabilen meşru bir iş yolsuz kalmaz.
(E6) Dokunmadan kaydet: kart ve taksit düzenleme pencereleri dolu açılır, değiştirilmeden kaydedilince hiçbir bilgi değişmez.
(B1) `docs/2.5.5-DEGISIKLIKLER.md` §5'in taksit kartı satırları, BİLİNEN SINIRLAR'ın kart maddeleri ve kılavuzun (`docs/kilavuz/DestekOfis-Kullanim-Kilavuzu.html`) "10. Taksitler" bölümü programın yaptığıyla birebirdir.
(T1) Farktaki yeni / değişen ekran senaryosunun dişi: hangi yanlış ekranı geçirirdi?""",
        ara="""(a) E5'i müşteri gibi, gerçek tıklama, Tab / Enter ve insan hızıyla, iki kart ve üç müşteriyle; her adımda resim AL ve BAK; aynı işi 2.5.4'te de yürü ve farkı yaz. (b) E2'yi tabloyla: ekran · sayı · 2.5.4 · doğru mu. (c) E4. (d) E1 hesaplanmış stil tablosuyla. (e) E3, E6.""",
        ek_karar=EK_KARAR_3, ek_hucre=EK_HUCRE_3, ek_sinir=EK_SINIR_3),
}
for ad, k in ISLER.items():
    g = oku(k["girdi"])
    kararlar = bolum(g, "## 1. KARARLAR\n", "\n## 2.")
    hucreler = bolum(g, "## 5. KABUL HÜCRELERİ\n", "\n## 6.")
    if k["ek_hucre"]:  # ek hücreler tablonun sonuna, "Hangi yanlış kod" sorusundan önce
        i = hucreler.index('\n"Hangi yanlış kod')
        hucreler = hucreler[:i] + "\n" + k["ek_hucre"] + hucreler[i:]
    hucreler = "\n".join(x for x in hucreler.split("\n") if not x.startswith(("| H34 ", "| H35 ")))  # H34 BİLİNEN SINIR, H35 dk-para3-hesap'ın işi
    sinirlar = bolum(g, "## 9. BİLİNEN SINIRLAR\n", "\n## 10.")
    kural = KURAL.replace("dk-son-5", ad).replace("ANA YANIT en geç 45 dakikada", f"ANA YANIT en geç {k['dakika']} dakikada")
    rapor = RAPOR.replace("dk-son-5", ad)
    metin = f"""Sen DestekOfis 2.5.5'te bağımsız DAR KONTROL incelemecisisin. Bir paketin yeni kodunu incelersin: {k['ne']}. Yalnız HATA ararsın; iddiaları GERÇEK programda çürütmeye çalışırsın. Kodu yazan ajanın raporunu, notlarını ve iletisini OKUMAZSIN.

## Kapsam (yalnız bu fark)
{AGAC}
{k['fark']}
{YAYIN}

## Kararlar (AYNEN / baş mimar; BAŞ MİMAR KARARI olanları DEĞERLENDİR)
{kararlar.rstrip()}
{k['ek_karar']}
## Elle hesaplanmış hücreler (programdan türetilmedi; "bugün" = t255-birlesim-6)
{hucreler}

## İddialar (her birine hüküm ver)
{k['iddia']}

## Bilinenler (bulgu sayma)
{sinirlar}
{k['ek_sinir']}
{ORTAK_BILINEN}

## Ne ara (öncelik sırasıyla)
{k['ara']}
{SUZGEC}
ANA OTURUM KOŞTU ya da KOŞACAK (yeniden koşma): paketin kendi testleri ve eski kod kırmızısı, komşu birim ve ekran testleri, tam `npm test`, büyük veri hızı.

{kural}

{rapor}
"""
    open(os.path.join(B, f"{ad}-istem.txt"), "w", encoding="utf-8").write(metin)
    print(ad, len(metin))

# Dördüncü göz: birleşmeden sonra giren iki küçük fark (kutu, uyarı yazısı). Gövdesi dk-son-5'in kararlarından; kod düzeltmesinin nasıl yazıldığı verilmez.
SON6 = f"""Sen DestekOfis 2.5.5'te bağımsız DAR KONTROL incelemecisisin. İki KÜÇÜK farkı incelersin: (A) Değersiz Alacak Yaz penceresinde KDV payı kutusunun işareti, (B) Mutabakat Testi uyarısının yazısı. Yalnız HATA ararsın; iddiaları GERÇEK programda çürütmeye çalışırsın.

## Kapsam (yalnız bu iki fark)
{AGAC}
(A) `git diff 46e427aef..6d5918538 -- server client test`   (B) `git diff 05b38aaab..b759a64b8 -- server client test`
ÖNCEKİ kod: (A) için 46e427aef, (B) için 05b38aaab (ayrı kopyada). {YAYIN}

## Kararlar
- S-MMI-5 = A (kullanıcı, onaylı metin): "Kutu varsayılan İŞARETSİZ; işaretlenince pay faturadan orantılı (değersiz tutar × faturanın KDV'si / KDV dahil toplamı), yalnız faturalı alacakta. … Borç Yaz / açılıştan doğan alacakta pay 0 (KDV beyan edilmemiş)."
- S-255-36 = A (kullanıcı, 24.12.2026, AYNEN: "A"): kutu işaretlenip SONRA tarih yavaş yazılınca da işaret durur. Payı olmayan güne geçilirse işaret kalkar; karar tarih alanından çıkınca, o günün payıyla verilir.
- KULLANICI (24.12.2026, AYNEN): "Hatayı ve çıkış yolunu program söylüyor mu kullanıcıya" → (B) bu soruya yanıttır.
- BAŞ MİMAR KARARLARI (değerlendir): (1) (B) yalnız YAZIDIR: hiçbir denetimin sonucu, sayısı, rengi, kapının kabulü / reddi değişmez. (2) Uyarı bozuk satırda da müşterinin adını ve ÇALIŞAN yolu yazar, iç kod yazmaz, üçten çok müşteride kalanını sayısıyla söyler.

## Elle hesaplanmış hücreler (tutarlar TL)
| No | Adım | Beklenen | Önceki kod |
|---|---|---|---|
| 1 | Fatura 5.000 + 1.000 KDV, tamamı şüpheli; Değersiz Alacak Yaz; kutu işaretlenir; sonra Tarih elle, tuş arası 0,18 / 0,60 / 0,80 / 1 / 2 sn | hepsinde işaret durur, onayda ve kayıtta pay 1.000 | 0,8 sn ve üstünde işaret kalkar, pay 0 |
| 2 | 1, tarih faturadan ÖNCEKİ bir güne yazılıp alandan çıkılır | işaret kalkar, neden yazar | — |
| 3 | 2'den sonra tarih yeniden geçerli güne alınır | kutu açılır ve İŞARETSİZDİR (kullanıcı yeniden işaretler) | aynı |
| 4 | 1; tarih yazılırken ALANDAN ÇIKMADAN Enter / Kaydet'e tıklama | yazılan gün ile gösterilen pay aynı gününkidir; sessizce paysız ya da yanlış paylı kayıt oluşmaz | — |
| 5 | Kalanı aşan bozuk Değersiz satırı (yalnız dışarıdan yazımla oluşur; veri tabanına elle konur), 1 ve 5 müşteride | müşterinin adı, satırın günü ve tutarı, ne yapılacağı; 5 müşteride üçü adıyla, "ve 2 cari daha" | "(S270)", ad yok |

## İddialar (her birine hüküm ver)
(K1) Formda insan hızı: tarih, tutar ve kutu hangi sırayla yazılırsa yazılsın (Tab, Enter, takvimden seçme, yapıştırma, geri silme, yavaş ağ, pencereyi kapatıp açma) kullanıcının işareti sessizce kaybolmaz; onayda görünen pay yazılan paydır; form donmaz, gereksiz istek yağmuru olmaz.
(K2) Aynı tarih yardımcısını kullanan ÖBÜR formların (tahsilat, ödeme, Borç / Alacak Yaz, taksit, fatura, çek) davranışı değişmez.
(K3) (B)'de hiçbir denetimin sonucu değişmez; önceden yeşil dosya yeşil, sarı sarı, kırmızı kırmızı kalır. Yazan yol gerçekten uygulanınca uyarı kalkar. Cümlede iç kimlik, İngilizce sözcük, yanlış müşteri adı yoktur.
(T1) Farktaki yeni testlerin dişi: hangi yanlış kodu geçirirlerdi?

## Bilinenler (bulgu sayma)
- Payın bilindiği hâlde hesaplanmadığı durum (müşterinin birden çok şüpheli kaydı + birine devirden önce Değersiz) BİLİNEN SINIR'dır.
{ORTAK_BILINEN}
{SUZGEC}
ANA OTURUM KOŞTU (yeniden koşma): farktaki yeni testler ve önceki koddaki kırmızıları, komşu testler, tam `npm test`.

{KURAL.replace('dk-son-5', 'dk-son-6')}

{RAPOR.replace('dk-son-5', 'dk-son-6')}
"""
open(os.path.join(B, "dk-son-6-istem.txt"), "w", encoding="utf-8").write(SON6)
print("dk-son-6", len(SON6))
