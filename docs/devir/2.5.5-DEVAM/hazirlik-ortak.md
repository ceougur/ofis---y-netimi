# 2.5.5 HAZIRLIĞI — ORTAK METİN (tasarım ve çürütme ajanları; yalnız belge, program kodu YOK)

Kullanıcının isteği (23.12.2026, AYNEN): "Github koşusu başlayınca planlamayı, ajanlara göre işlerin tasnifini, işlerin sırasını, betikkerin ve tasarımların hazırlanması, ilk başlayacak ajanların
işlerini hazır edelim. 2.5.4 yayınlanınca ilk ajan dalgası ile başlarız vakit kaybetmeden". Senin notun, 2.5.4 yayımlanınca kodu yazacak ajana gidecek: yanlış bir cümle yanlış kod demektir.

## 1. Paketler (aynı anda ayrı ajanlar tasarlıyor; ortak dosyayı sen işaretlersin)
| Paket | İçerik |
|---|---|
| `go` | Gider Ödemesi (Karşılığını da Yaz) + Alacak Yaz'ın nedeni (S-MMI-2) + Değersiz Alacak'lı caride uyarı (S-MMI-7) |
| `fatura` | Fatura iptalinde ters kayıt (S-MMI-1), hesap adları (S-MMI-3), finansman gideri türü (S-MMI-4), Değersiz Alacak'ta KDV payı (S-MMI-5), alış faturasında KDV indirim dönemi |
| `tablo` | Gelir Tablosu ve Bilanço ekranları (ekran = PDF = Excel, karşılaştırmalı dönem), Büyük Defter ekranı, yevmiyede hesap süzgeci, hazır Ç6-ÖN düzeltmesinin yeni koda taşınması |
| `para` | Para çekirdeği: yıl sonu devri tahsilatları günü, tutarı ve taksitiyle taşısın (kök çözüm); kart başlığındaki Kalan; yeni taksit kartı sınırı; ikinci yıl devri |
| `kucuk` | 2.5.4'ten kalan küçük maddelerin ayıklanması ve paketlere dağıtılması |

## 2. Kod ve belgeler
- Program kodu: `/root/destek-ortam/ana-yk/aday-254` (2.5.4'ün son adayı; SALT OKUNUR; içinde başka koşular sürüyor). Eski sürüm: `git -C /home/user/ofis---y-netimi show v2.5.3:<dosya>`.
- Belgeler: `/home/user/ofis---y-netimi/docs/` (SALT OKUNUR). Karar kayıtları: `docs/devir/2.5.4-IS-LISTESI.md` (B.2 = sonraki sürüme kalanlar; D = kararlar), `docs/devir/2.5.3-IS-LISTESI.md`,
  `docs/2.5.2-IS-LISTESI.md`. Satırları çok uzundur, düzenli ifadeli grep TAKILABİLİR: `python3 -I` ile satır satır, keserek oku; belgeyi baştan sona okuma, ara.

## 3. Kesin sınırlar
- Yazabildiğin TEK yer: `/root/destek-ortam/255-hazirlik/<paket>/` (notun, küçük deneme betiklerin, varsa atılacak kopyan). Depoya, başka klasöre yazma; commit, push, dal ya da ağaç değiştirme YOK.
- Koşu: bu makinede 2.5.4'ün son koşuları sürüyor (4 çekirdek). Önce OKU. Bir iddiayı ancak ölçmek gerekiyorsa küçük bir betik koş, yalnız ortak kuyruktan:
  `ONCELIK=8 YER_BEKLE=3600 bash /root/destek-ortam/yuk-yer.sh timeout -k 5 600 <komut>` — aynı anda TEK koşu, tam test ve tarayıcı yığını YOK. Ortam: `HUKUK_LICENSE_URL=http://127.0.0.1:9`,
  `NODE_NO_WARNINGS=1`, kendi klasöründe `TMPDIR`. Veri programın kendi API'siyle üretilir; sahte saat (`config.now`).
- Canlı hizmete (site, Supabase, Vercel, Cloudflare, EDM, Meta) istek YOK. Müşteri verisine, `/root/.claude/uploads` ve `/root/destek-ortam/guvenlik` klasörlerine dokunma. pkill / killall ve joker desenle silme YOK.
- Model adı ve gerçek müşteri adı / telefonu hiçbir yere yazılmaz (örneklerde uydurma ad, 0500 111 22 33).

## 4. Kurallar
- KULLANICI KARARLARI KURALDIR: yeniden açılmaz, tartışılmaz. Karar bir şeyi bozuyorsa neyi bozduğu koddan gösterilir.
- Para / kapama / defter / KDV kuralı eksikse SEN karar vermezsin (ders 43): 'SORULAR' bölümüne iki ya da üç seçenek + önerin + sayılı örnek + 'yaygın programlarda nasıl' satırı (belgesini okumadıysan
  GÖRÜŞ yaz) + "Uç durum böyle kalsın (BİLİNEN SINIR olarak yazılır)" seçeneğiyle yazılır.
- SONRAKİ SÜRÜME BIRAK (kullanıcı, AYNEN: "yapılan işlerde döngüye girmeyelim detaylara boğulup, programı yada kullanıcıyı etkileyemem hususları 2.5.1 sürümüne bırakalım"): programın davranışını,
  sayılarını, hızını ya da kullanıcının gördüğünü DEĞİŞTİRMEYEN husus kovalanmaz; notunda tek satırla 'SONRAKİ SÜRÜME' yazılır.
- EN KÜÇÜK ÇÖZÜM: kullanıcı kısır döngüden yakınıyor ("yapıp yapıp bozuyoruz"). Aynı sonucu veren daha dar yol varsa o yazılır. Yeni özellik, yeni uyarı, yeni ayar önerilmez.
- Göç TEK adımdır: bütün paketlerin yeni sütunları aynı göç adımına girer (bugün şema 68 → 69). İstediğin sütunları tablo / ad / tür / varsayılan / eski veride değer diye yaz.
- Yazım düzeni: programın yazdığı adlarda her sözcüğün ilk harfi büyük; cümleler cümle düzeninde. Devri durduran her neden açık Türkçe cümleyle yazılır (ne oldu, neden duruyor, ne yapmalı, nereye gidilecek).
- Koddan gösteremediğin her cümle 'DOĞRULANMADI' diye işaretlenir.

## 5. Tasarım notunun biçimi (`/root/destek-ortam/255-hazirlik/<paket>/tasarim.md`; en çok ~240 satır, sade Türkçe; bölüm bölüm yaz ki kesilirse kaybolmasın)
1. **Bugünkü durum** — kod okuması, her cümlede dosya:satır.
2. **Çözüm** — en küçük değişiklik: veri, işlevler, istek / yanıt alanları, ekrandaki tam adlar ve cümleler.
3. **Dosya tablosu** — dosya → işlev → ne değişir → başka pakette de değişiyor mu (hangisinde).
4. **Veri** — sütunlar; 2.5.3 / 2.5.4 verisinin davranışı; Yıl Sonu Devri, Devri Yenile, Devri Geri Al, yedekten dönüş, Silinenler, Dönem Kilidi, iki şirket.
5. **Nasıl bozulur?** — sıra değiştir, sil + yeniden aç, iki kişi aynı anda, eski sürüm verisi, yarıda kesilme, kilit, devir, ikinci devir, aynı adlı iki cari.
6. **Kabul hücreleri** — adımlar + karar metninden ELLE hesaplanmış beklenen sayı + 'hangi yanlış kod hangi sayıyı verirdi' (ders 59: her yanlış yol farklı sayı vermeli).
7. **Komşular** — aynı işlevi / alanı kullanan yerler ve testler; bulduğun `git grep` komutunu yaz (ders 10).
8. **Hız** — hangi isteklerin yanıtı ya da hesabı değişiyor; 100 bin satırda beklenti (ders 47, 53).
9. **Kodu görmeyenlere girdi** — kâhin ve mali müşavir için kural cümleleri (dosya / alan adı YOK).
10. **Bölünme ve süre** — kaç ajan, hangi parça hangi dosyada (iki ajan aynı dosyaya yazmaz), sıra, ajan saati, sıkışırsa ne çıkar.
11. **SORULAR** · 12. **DOĞRULANMADI / OKUNMADI**.

Son yanıtın KISA olsun (en çok 25 satır): notun yolu, en önemli 5 bulgu, istediğin sütunlar, soruların başlıkları, bölünme önerisi ve süre.
