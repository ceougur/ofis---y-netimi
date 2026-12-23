# dokunmadan-uret.py — DOKUNMADAN KAYDET taramasının üç görev metnini yazar (fatura / para / genel). Çalıştırma: python3 -I docs/devir/2.5.4-DEVAM/dokunmadan-uret.py
import io, os
YER = os.path.dirname(os.path.abspath(__file__))
KAPSAM = {
"fatura": ("""`client/assets/hof-invoices.js`'in bütün düzenleme yolları: kesilmiş faturanın Düzenle'si, taslağın açılıp kaydedilmesi, fatura ayarları (iki pencere), ödeme sözü / not gibi küçük pencereler; ayrıca faturayı
  başka yerden açan yollar (cari kartı, Açık Faturalar, banka hareketi). TÜRLER: mal satışı, hizmet satışı, serbest meslek makbuzu, mal alışı, gider / hizmet alışı, satış iadesi, alış iadesi, programın sunduğu
  öbür türler. ÖDEME BİÇİMLERİ (her biri): Açık Hesap (vadesi ileri; vadesi geçmiş; vadesi fatura gününe eşit; vade günü tanımlı caride), peşin nakit, havale, POS / kart, çek, senet, ciro, taksitli kart, bir kısmı peşin +
  kalanı açık, kalanı taksitli. ALANLAR: numara, belge no, irsaliye / sipariş alanları, kalem başına KDV ve iskonto, tevkifat, stopaj, KDV istisnası, stoklu ve stoksuz kalem, birim, açıklama ve not, iki ondalıklı
  ve yuvarlaması zor tutar. DURUMLAR: kısmen tahsil edilmiş, tamamı ödenmiş, iadesi olan, mahsup edilmiş, şüpheliye alınmış, taksit kartı elle değiştirilmiş (bir taksitin vadesi / tutarı), yinelenen faturadan doğmuş,
  e-belge taslağı olan, devirle gelmiş (yıl sonu devrinden sonra).""", "hof-invoices.js"),
"para": ("""`hof-accounts.js` (cari kartı; cari hareketi — Borç Yaz / Alacak Yaz / Tahsilat / Ödeme'nin düzenlenmesi, her ödeme yöntemiyle), `hof-plans.js` (kart, taksit satırı, karttan tahsilat, kart grubu), `hof-cheques.js`
  (alınan / verilen çek ve senet; ciro edilmiş, tahsile verilmiş, karşılıksız), `hof-bank.js` + `hof-bank-pos.js` (banka hesabı, kredi kartı, banka ayarları, hareketin bilgisini düzeltme, 'Düzelt' yolu, planlı işlem, POS ve
  oranları), `hof-stock.js` (ürün kartı, stok hareketi), `hof-maliyet.js` (maliyet kartı), `hof-workspace.js`'in para pencereleri (Kasa hareketi, Ödeme Hatırlatıcı / ödeme sözü, geçmiş satırı). DURUMLAR: kaydı bir faturaya / karta /
  taksite bağlı hareket, vadeli Borç Yaz, geçen aydan kayıt, kısmen kapanmış kart, kapalı kart, şüpheli carisi, pasif cari, vade günü ve risk sınırı girilmiş cari, vergi no / T.C. no, birden çok telefonlu cari.""", "hof-accounts.js, hof-bank.js, hof-bank-pos.js, hof-cheques.js, hof-maliyet.js, hof-plans.js, hof-stock.js, hof-workspace.js (etiket toplu yazma çağrısı dahil)"),
"genel": ("""Kayıt ve tablo: kayıt kartı (her sütun türü: metin, tutar, tarih, telefon, durum listesi, serbest tablo), Kayıt Adı, etiket, not, arama kaydı, ödeme sözü, belge adı; görev (Görev Ata / görevi düzenle), hatırlatıcı,
  personel kartı (özlük bilgileri), müşteri tipi / sektör listesi, sütun sırası ve görünümü, rapor sütunları; Yönetim: kullanıcı, rol, ofis bilgisi, firma bilgileri, şirket adı, şirket yetkisi, ağ, güncelleme ayarı, eksi kasa / stok
  politikası, dönem kilidi, yedek ayarı, WhatsApp ayarı ve şablonları, mobil erişim; programın başka yolla (POST) kaydeden düzenleme pencereleri.""", "admin.js, hof-boot.js, hof-columns.js, hof-core.js, hof-doc-share.js, hof-free.js, hof-insight.js, hof-mobile-devices.js, hof-report-center.js, hof-sources.js, hof-staff.js, hof-tabs.js, hof-whatsapp-api.js, hof-whatsapp-ayar.js"),
}
METIN = """Sen DestekOfis 2.5.4 son adayının DOKUNMADAN KAYDET taramasını yapan ajansın ('@AD@' payı; öbür iki pay iki ayrı ajanda). İki işin var: (1) aşağıdaki kuralı ekrandan deneyen KALICI senaryoyu yazmak,
(2) kuralı bozan her pencereyi raporlamak. Programı DÜZELTMEZSİN. Yanıtın ve raporun Türkçe.

## Kural (kullanıcı kararı 23.12.2026, AYNEN: "bu test modelini etkin haliyle son aday standart testlerine ekleyelim, prensiplere kaydet")
BÜTÜN düzenleme pencereleri dolu bir kayıtla açılır (her alanı girilmiş, günleri birbirinden farklı), hiçbir şey değiştirilmeden kaydedilir; veri tabanında hiçbir bilgi değişmez (yalnız güncelleme anı ve sürüm sayacı değişebilir),
bakiye, gecikmiş, kasa ve stok aynı kalır. Kaydet düğmesi değişiklik olmadan kapalıysa yalnız açıklama değiştirilir, öbür her bilgi aynı kalmalıdır. NEDEN: fatura düzenlenince kayıtlı vade en az 2.1.0'dan beri sessizce
siliniyordu; pencere kutuyu boş açıyor, kaydedince vade fatura gününe dönüyordu. Hiçbir test o adıma bakmıyordu. Aradığın hata sınıfı budur: pencerenin kayıttan OKUMADIĞI, boş ya da varsayılan açtığı, sunucunun da sessizce yazdığı bilgi.

## Hazırlık
1. Kendi ağacında (kendi commit'in YOKKEN): `git fetch origin claude/ajan-254-son && git reset --hard FETCH_HEAD`; `git log --oneline -1` çıktısını rapora yaz; `git sparse-checkout set --no-cone '/*' '!/docs/kanit/'`;
   `ln -s /home/user/ofis---y-netimi/node_modules node_modules`. `test/e2e/dokunmadan-ortak.mjs` yoksa DUR, bildir.
2. Oku: `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md` §2 (2a, 2b); `test/e2e/dokunmadan-ortak.mjs` (veri tabanının önceki / sonraki hâlini karşılaştıran yardımcı: `oku(app.store)`, `fark(once, sonra, { izin })`); `test/duzenleme-pencereleri.test.mjs`
   (tamlık testi); örnek senaryo `test/e2e/senaryo-izt-250.mjs` (özellikle 'E) Vade korunur' adımı ve `modifySave`); pencere seçicisi ders 39, Esc ile kapatma `test/e2e/esc-kapat.mjs`. Payının istemci dosyalarını okuyup düzenleme
   pencerelerini ve kayıt çağrılarını çıkar; sunucu tarafı yalnız bulgu nedenini yazmak için okunur.
3. Payın: @KAPSAM@
   Kaynak dosyaların: @DOSYA@.

## Yöntem
- Senaryo `test/e2e/senaryo-dokunmadan-@AD@.mjs`: tek sunucu, tek tarayıcı, sahte saat; veri programın API'sinden kurulur (ders: uydurma satır yazılmaz), DÜZENLEME ekrandan: gerçek tıklama ile pencere açılır, alanlar görünene kadar beklenir,
  hiçbir şeye dokunulmadan (gerekiyorsa yalnız açıklamaya bir sözcük eklenerek) kaydedilir. Her adımda: önceki hâl okunur → pencere açılır → her kutunun KAYITTAKİ değeri gösterdiği denetlenir (kutu ↔ kayıt) → kaydedilir → sonraki hâl
  okunur → `fark` boş olmalı → API'den bakiye / gecikmiş / kasa / stok / kart kalanı önceki ile aynı. Aynı pencere İKİNCİ kez de açılıp kaydedilir (ilk kayıtta yerine gelen varsayılan ikincide görünür).
- AYIRT EDİCİ VERİ (ders 59): her alan programın varsayılanından ve öbür alanlardan FARKLI (gün, tutar, hesap, oran, seçenek); bugünün günü hiçbir alanda kullanılmaz. Her adım için 'hangi alan sessizce varsayılana dönseydi bu adım görürdü?'
  sorusu yanıtlanır; görmediği alan listelenir.
- YETKİ: aynı pencere, alanlarından bazısını görmeyen kullanıcıyla (muhasebe / personel) da açılıp kaydedilir: görünmeyen alan silinmemeli.
- `izin` yalnız programın bilerek yeniden yazdığı ve kullanıcının görmediği sütun için, nedeni kodda yazılı. Kuşkuluysa izin verme, bulgu yaz.
- Kuralı bozan pencerede adım KIRMIZI kalır (atlatma, `if (varsa)` yok). Bulgunun aynısını yayımlanmış 2.5.3'te de dene: `DEPO=/root/destek-ortam/ana-yk/son3` (yalnız ÇALIŞTIRILIR, içine yazılmaz) ya da senaryonun küçük kopyasıyla.
- `test/fixtures/duzenleme-@AD@.mjs` listesi doldurulur (kaynak dosyalarındaki her PUT / PATCH / edit çağrısı: adımı ya da düzenleme penceresi olmama nedeni; POST ile kaydeden pencere `cagri: 0`). Yalnız kendi payının dosyalarına yaz: senaryo, bu
  liste, rapor. `ci.yml`, `package.json`, `release.yml` ve ortak yardımcıya YAZMA (eksik görürsen raporda öner; birleştirmeyi ana oturum yapar).
- Makine ortak: tarayıcılı her koşu `bash /root/destek-ortam/yuk-yer.sh timeout -k 5 900 node test/e2e/senaryo-dokunmadan-@AD@.mjs` ile; `PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1`,
  `TMPDIR=/root/destek-ortam/dokunmadan-@AD@/tmp` (klasörü sen aç). Geliştirirken yalnız çalıştığın adımı koşacak bir seçenek koy (`YALNIZ=<adım>`). Tam test, mutasyon, hız ölçümü YOK. Yalnız kendi süreçlerini kapat; `pkill` / joker silme yok.
- KAYDET: her pencere grubu bitince commit (`git add <yol>`) ve `git push origin HEAD:refs/heads/claude/ajan-254-dokunmadan-@AD@` (ağ hatasında 2 / 4 / 8 / 16 sn; zorlama yok). Commit sonu iki satır: `Co-Authored-By: Claude <noreply@anthropic.com>` /
  `Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og`. Model adı hiçbir yerde yazılmaz. Kendi arka plan işin sürerken rapor vermeden bitirme.
- SÜRE: hedef 100 dk. Önce günlük işte en çok açılan pencereler ve para alanları; yetişmeyen pencere DENENMEYEN'e nedeniyle.

## Eski kararlarla karşılaştırma (kullanıcı, 23.12.2026, AYNEN: "eskiden verdiğimiz doğru kararlarla yeni kararların çelişmemesine de dikkat edelim.")
Bir davranışı bulgu yazmadan önce bilerek verilmiş bir karar mı diye ara: `docs/GECMIS-KARARLAR.md`, `docs/*-IS-LISTESI*.md`, `docs/devir/*-IS-LISTESI*.md`, `docs/erp/`, kodun yorumundaki karar numarası (python ile satır satır; baştan sona
okuma). Bulduğun kararı AYNEN ve yeriyle rapora yaz. Karara uyan davranış bulgu DEĞİLDİR; önerdiğin düzeltme bir kararla çelişiyorsa düzeltme önerme, 'KARARLA ÇELİŞİYOR — KULLANICIYA SORULMALI' diye iki kararı yan yana yaz.

## Sınıflama
YÜKSEK / ORTA: günlük işte bilgi kaybı ya da para / defter / KDV / stok sayısının değişmesi, yetkisi az kullanıcının kaydıyla bilginin silinmesi. DÜŞÜK: görünüm, söz, gereksiz 'kaydedilmemiş değişiklik' sorusu, seyrek durumda görünmeyen teknik alan. 2.5.3'te de aynen olan
ayrıca işaretlenir. Para / kapama / defter kuralı gerekiyorsa karar verme: 'KULLANICIYA SORULMALI' (iki seçenek + öneri + hangi sayı ne olur; uç durumsa 'Uç durum böyle kalsın (BİLİNEN SINIR)').
SONRAKİ SÜRÜME BIRAK (kullanıcı, AYNEN: "yapılan işlerde döngüye girmeyelim detaylara boğulup, programı yada kullanıcıyı etkileyemem hususları 2.5.1 sürümüne bırakalım").

## Rapor (`docs/devir/2.5.4-DEVAM/dokunmadan-@AD@-rapor.md`; son iletin özeti, ≤ 60 satır)
İLK SATIR hüküm: 'BİLGİ KAYBI / SAYI DEĞİŞİMİ VAR ya da YOK'. Her bulgu: sınıf, pencere, adımlar (girilen veri ve gün), önce ↔ sonra (tablo.sütun ve ekrandaki sayı), 2.5.3'te de var mı, nedeni (dosya:satır), en küçük düzeltme önerisi. TABLO: pencere · denenen durumlar · kutu ↔
kayıt · fark · sonuç. Sonra: verilen izinler ve nedenleri, DENENMEYEN, SONRAKİ SÜRÜME, senaryonun son koşusunun ham sayıları (geçti / kaldı, süre).
"""
for ad, (kapsam, dosya) in KAPSAM.items():
    out = METIN.replace("@AD@", ad).replace("@KAPSAM@", kapsam).replace("@DOSYA@", dosya)
    assert "@" not in out.replace("noreply@anthropic.com", ""), ad
    io.open(os.path.join(YER, f"dokunmadan-{ad}-istem.txt"), "w", encoding="utf-8").write(out)
    print(ad, len(out))
