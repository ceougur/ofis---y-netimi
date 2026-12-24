# 2.5.5 `para-2` ve `para-3`ün bağımsız DAR KONTROL metinleri (docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md §9). Çıktı: dk-para2-istem.txt, dk-para3-hesap-istem.txt, dk-para3-ekran-istem.txt
# Kararlar, hücreler ve bilinen sınırlar iş emrinden AYNEN; "nasıl yazıldığı" (iş emrinin 2, 3, 6, 7. bölümleri) incelemeciye VERİLMEZ. Kurallar dk-son-4'ün metninden.
# Kullanım: python3 -I dk-para-uret.py   (göndermeden önce okunur — ders 56)
import os

B = os.path.dirname(os.path.abspath(__file__))


def oku(ad):
    return open(os.path.join(B, ad), encoding="utf-8").read()


def bolum(t, bas, son):
    i = t.index(bas) + len(bas)
    return t[i:t.index(son, i)].strip("\n")


s4 = oku("dk-son-4-istem.txt")
KURAL = s4[s4.index("## Kurallar\n"):s4.index("## Rapor (")].rstrip("\n")
RAPOR = s4[s4.index("## Rapor ("):].rstrip("\n")
SUZGEC = next(x for x in s4.split("\n") if x.startswith("İŞLEYİŞ SÜZGECİ"))

ORTAK_BILINEN = """- 2.5.3 ve öncesiyle devredilmiş gerçek dosya YOKTUR; '2.5.4 ile devredilmiş dosya' GERÇEK sınıftır. Milisaniye farkı bulgu değildir; en az 1 saniye VE en az %20 yavaşlama bulgudur.
- Şüpheli müşteride, faturanın açığını aşan ve Dönem Kilidi'nin kestiği bağlı tahsilat (Şüpheliden Çıkar / Değersiz ile birlikte) ayrı bir iştir, bu farkta YOKTUR: bulgu sayma."""

ISLER = {
    "dk-para2": dict(
        paket="para-2", girdi="para-2-girdi.md",
        ne="ikinci yıl devrini: bankaya geçmemiş POS, geçen yılın faturasına iade sınırı, iki yıl taşınan faturanın adı ve tutarı, geçen yılın kârının Geçmiş Yıllar Kârları'na aktarımı, bankadaki çek",
        iddia="""(Y1) İLK YILIN DEVRİ BAYT BAYT AYNI: bir kez devredilen dosyada bu fark hiçbir sayıyı, satırı, açıklamayı, fişi, raporu, Ön Denetim cümlesini ve arşivi değiştirmez (2.5.5'i kullanacak herkes önce bunu yaşar; en ağır iddia budur). Devri Geri Al ve Devri Yenile de.
(Y2) Tablodaki her hücre gerçek programda tutar; iki kez devredilmiş dosya, hiç devredilmemiş ikizle cari cari aynıdır (bakiye, Gecikmiş, Açık Faturalar'da ad / tutar / kalan, taksitler, Alacak Yaşlandırma, Mutabakat Testi).
(Y3) Defter: her fiş dengeli; ikinci devrin açılışı = önceki yılın kapanışı hesap hesap; 570.Y / 580.Y ve 590 / 591 karardaki gibi; Bilanço'da Aktif = Pasif, Dönem Net Kârı yalnız o yılın; Gelir Tablosu değişmez; Büyük Defter = Mizan.
(Y4) Geçen yılın faturasına iade: miktar hiçbir sırada fatura miktarını aşmaz (iade, iade iptali, Silinenler'den geri yükleme, Devri Yenile oturumu, arşiv okunamazken); reddeden cümle nedeni ve yolu söyler.
(Y5) 2.5.4'ün GERÇEK koduyla devredilmiş dosya bu kodla ikinci kez devredilir; sonuç Y2 ve Y3'teki gibidir.
(Y6) Devir yarıda kesilir ya da hata alırsa dosya devir öncesindeki hâlindedir; durduran neden açık Türkçedir.
(T1) Farktaki yeni / değişen testlerin dişi: hangi yanlış kodu geçirirlerdi?""",
        ara="""(a) Y1: t255-birlesim-6 ile bu fark, AYNI dosyada yan yana: en az üç gerçekçi yıl (açık / kısmi / taksitli / iadeli fatura, çek portföyde ve bankada, bekleyen POS, şüpheli alacak, avans, stok, KDV mahsubu); devirden sonra bütün tabloların satır satır karşılaştırması (rastgele kimlik ve zaman hariç), Devir Raporu ve arşiv dahil. (b) Y2, Y3: KENDİ hesabın (programdan türetmeden) + tohumlu rastgele üreteç: iki yıl, iki devir ↔ hiç devredilmemiş ikiz. (c) Y5. (d) Y4. (e) Y6: devir sırasında hata zorlanarak. (f) Açık Faturalar, Bilanço ve Devir Raporu ekranda ve PDF / Excel'de, resme BAKILIR.""",
        bilinen="""- İki kez devredilmiş dosya en erken Ocak 2028'de oluşur; üçüncü devir yalnız tablodaki kâr hücresi için sınanır."""),
    "dk-para3-hesap": dict(
        paket="para-3", girdi="para-3-girdi.md",
        ne="taksit kartının hesabını: kartın Kalan'ı, mevcut borca açılan yeni kartın sınırı, iadenin kartı küçültmesi, geçen yılın iadesi ve çeki, Mahsup Et'te devrin özet satırı. Sen HESAP gözüsün (API, veri tabanı, defter); ekranı başka göz inceler",
        iddia="""(K1) Kartın Kalan'ı hiçbir sırada yanlış değildir: Toplam = Tahsil Edilen + İade ile Kapanan + Alacak Yaz ile Kapanan + Alış ile Kapanan + Kalan (fazla tahsilat hariç); Kalan = taksitlerin kalanı + bölünmemiş açık kısım; dört yerde (kart penceresi, Taksitler listesi, cari kartı, Cari Listesi) ve raporlarda / PDF / Excel / mobil özette aynı sayı.
(K2) BU FARK YALNIZ GÖSTERGEYİ VE SINIRI DEĞİŞTİRİR: carinin bakiyesi, Gecikmiş, taksitlerin hangi sırayla kapandığı, defter, KDV, tahsilat formunun sınırı ve önerisi (S118 = B), Kartı Kapat'ın sonucu hiçbir caride t255-birlesim-6'dan ayrılmaz.
(K3) Yeni kartın sınırı: aynı borç iki kez taksitlendirilemez; taksitlendirilebilecek gerçek borç ise reddedilmez (her iki yön). Düzenleme, silip geri yükleme, toplu kart, Borçta Kalsın ile kapatılmış kart ve yeniden açma dahil.
(K4) İade iki kartlı müşteride kartları tam iadenin tutarı kadar küçültür; tek kartta davranış DEĞİŞMEZ.
(K5) Devredilmiş dosya = hiç devredilmemiş ikiz (geçen yılın faturasından Ocak iadesi; taksite sayılmış çekin Ocak'ta karşılıksız çıkması ya da tahsil edilmesi; Alacak Yaz / alışla kapanmış taksit); '2.5.4 ile devredilmiş dosya' Devri Yenile'den önce ve sonra.
(K6) Mahsup Et devrin özet satırını aday göstermez ve istekle de kabul etmez; devreden açık kalem ve eski mahsup kayıtları etkilenmez.
(T1) Farktaki yeni / değişen testlerin dişi: hangi yanlış kodu geçirirlerdi?""",
        ara="""(a) K1 ve K2: KENDİ Python ya da ayrı betik hesabın (programın kodundan türetmeden) + tohumlu rastgele üreteç: bir caride 1–3 kart ("Yeni Borç", Mevcut Borç, taksitli fatura), bağlı / bağsız tahsilat, Alacak Yaz, alış, iade, silme / geri yükleme, kart kapatma / açma / yeniden dağıtma, kısmi şüpheli; her adımdan sonra t255-birlesim-6 ile yan yana ve kendi hesabınla. (b) K3: sınırın bir kuruş altı ve üstü, her kart türü ve sırayla. (c) K5 rastgele ikizle. (d) K4, K6. (e) Hız: 100 kartlı carinin kartı ve Taksitler listesi t255-birlesim-6 ile.""",
        bilinen=""),
    "dk-para3-ekran": dict(
        paket="para-3", girdi="para-3-girdi.md",
        ne="taksit kartının EKRANINI ve günlük işi: yeni kutular (Alacak Yaz ile Kapanan, Alış ile Kapanan), Kalan'ın göründüğü her yer, mevcut borca kart açma ve ret cümleleri, yeniden taksitlendirme, Mahsup Et penceresi. Sen EKRAN ve GÜNLÜK İŞ gözüsün; hesabı başka göz inceler",
        iddia="""(E1) Yeni kutular yalnız sıfırdan büyükse görünür, adları ve alt yazıları yazım düzenindedir, komşu kutuyla aynı yazı ailesi, punto, yükseklik ve çerçevededir (ders 57); 390, 1.366 ve 1.920 genişlikte, %100 / %125 / %150 ölçekte taşma ve kayma yoktur.
(E2) Kart penceresi, Taksitler listesi, cari kartı, Cari Listesi, tablodaki kayıt penceresi, Rapor Merkezi Taksit Kartları, kart PDF'i ve Excel'i, mobil özet, WhatsApp / Ödeme Hatırlatma önizlemesi, makbuz ve ekstre AYNI Kalan'ı söyler; kartın taksit satırlarının toplamı kartın üstündeki sayıyla tutar.
(E3) Tahsilat formu: önerilen tutar ve sınır karardaki gibidir (S118 = B); eksik, tam ve FAZLA tutarda kullanıcı ne olduğunu ekrandan anlar.
(E4) Mevcut borca kart açarken reddeden cümle nedeni, tutarı ve ne yapılacağını söyler; söylediği yol AYNEN yürününce sonuç verir (Borçta Kalsın ile kapatılmış kart → Yeniden Aç → Otomatik Dağıt dahil); toplu kart ekranında da.
(E5) GÜNLÜK İŞ: taksitli satış → tahsilat → aynı kişiden mal alma → Alacak Yaz (indirim) → iade → kartı kapatma → yeniden anlaşma; hiçbir adımda 2.5.4'te yapılabilen meşru bir iş yolsuz kalmaz.
(E6) Dokunmadan kaydet: kart ve taksit düzenleme pencereleri dolu açılır, değiştirilmeden kaydedilince hiçbir bilgi değişmez.
(T1) Farktaki yeni / değişen ekran senaryosunun dişi: hangi yanlış ekranı geçirirdi?""",
        ara="""(a) E5'i müşteri gibi, gerçek tıklama, Tab / Enter ve insan hızıyla, iki kart ve üç müşteriyle; her adımda resim AL ve BAK; aynı işi 2.5.4'te de yürü ve farkı yaz. (b) E2'yi tabloyla: ekran · sayı · 2.5.4 · doğru mu. (c) E4. (d) E1 hesaplanmış stil tablosuyla. (e) E3, E6.""",
        bilinen=""),
}
for ad, k in ISLER.items():
    g = oku(k["girdi"])
    kararlar = bolum(g, "## 1. KARARLAR\n", "\n## 2.")
    hucreler = bolum(g, "## 5. KABUL HÜCRELERİ\n", "\n## 6.")
    sinirlar = bolum(g, "## 9. BİLİNEN SINIRLAR\n", "\n## 10.")
    kural = KURAL.replace("dk-son-4", ad)
    rapor = RAPOR.replace("dk-son-4", ad)
    metin = f"""Sen DestekOfis 2.5.5'te bağımsız DAR KONTROL incelemecisisin. Bir paketin yeni kodunu incelersin: {k['ne']}. Yalnız HATA ararsın; iddiaları GERÇEK programda çürütmeye çalışırsın. Kodu yazan ajanın raporunu, notlarını ve iletisini OKUMAZSIN.

## Kapsam (yalnız bu fark)
Kendi ağacın: `git fetch origin claude/ajan-255-{k['paket']}`, `git reset --hard FETCH_HEAD`, `git log --oneline -1` çıktısını rapora yaz; `git sparse-checkout set --no-cone '/*' '!/docs/kanit/'`, `ln -s /home/user/ofis---y-netimi/node_modules node_modules` (`npm ci` YOK).
FARK: `git diff t255-birlesim-6..FETCH_HEAD -- server client test` (tamamını oku). Önceki kod: etiket `t255-birlesim-6` (ayrı kopyada). Yayındaki sürüm: etiket `v2.5.4` (`test/guvenilirlik/surumler.mjs` `bootVersion("v2.5.4", …)` gerçek kodunu açar).

## Kararlar (AYNEN / baş mimar; BAŞ MİMAR KARARI olanları DEĞERLENDİR)
{kararlar}

## Elle hesaplanmış hücreler (iş emrinden AYNEN; programdan türetilmedi; "bugün" = t255-birlesim-6)
{hucreler}

## İddialar (her birine hüküm ver)
{k['iddia']}

## Bilinenler (bulgu sayma)
{sinirlar}
{k['bilinen'] + chr(10) if k['bilinen'] else ''}{ORTAK_BILINEN}

## Ne ara (öncelik sırasıyla)
{k['ara']}
{SUZGEC}
ANA OTURUM KOŞTU ya da KOŞACAK (yeniden koşma): paketin kendi testleri ve eski kod kırmızısı, komşu birim ve ekran testleri, tam `npm test`, büyük veri hızı.

{kural}

{rapor}
"""
    open(os.path.join(B, f"{ad}-istem.txt"), "w", encoding="utf-8").write(metin)
    print(ad, len(metin))
