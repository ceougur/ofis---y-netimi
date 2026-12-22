# goz-a — bağımsız göz: `tablo`, `waresim`, `ekran` (22.12.2026)
SONUÇ: üç iş emrinin yönü kararlarla uyumlu. 14 kabul betiği son3'te `--bugun` ile koşuldu, hepsi çıkış 0 ve hücre hücre yazılanla aynı (kosular.txt). Kodu yanlışa götürecek 9 nokta düzeltildi. Kod yok: yeni hücrelerin yeşili waresim'de HİÇ görülmedi; tablo ve ekran'da yalnız hazırlayanın kendi deneme yamasında.
Önceki hâller bu klasörde `*.once.*`.

## tablo
1. **İki taraflı tablonun tarifi hatayı ÜRETMİYORDU.** §5 "SATICI'da tekrar var" diyordu; kişi puanı tekillik × 1.000.000 + dolu hücre (server/lib/insight/columns.mjs:504) → tekrar varsa ALICI zaten kazanır. Koşu t-tekrar.out: tekrarlı veride boş alanlı kayıttan sonra yine ALICI, tekrarsızda SATICI. Kodu yazanın testi eski kodda yeşil çıkardı (ders 7). Düzeltildi → "iki sütun eşit dolu, HER İKİSİNDE de tekrar yok" (betik zaten böyleydi).
2. **"Beklentisi değişecek test BULUNMADI" yanlış.** test/e2e/run.mjs:455 Yeni Kayıt'ta 8 alan bekliyor; 'Kayıt Adı' kutusuyla 9. Koşu t-form: son3 8, deneme yaması 9. Düzeltildi: 455 → 9 (dayanak K4); sütun kutularının `c0, c1…` adı korunur (run.mjs:458-459, senaryo-218, e2e-not-yaris bu adlarla yazıyor), ad kutusu `recordName`.
3. **`+0500 111 22 33`** eski metinle yabancı sayılıp 05001112233 açılırdı; bugün 905001112233 (tel.mjs). Karar: "Türk numaralarının bütün yazılışları bugünkü sonuçla birebir". Düzeltildi: `+` / `00` ardından 1–9 gelmeli; 222'ye eklendi.
4. **`Tel:0049 1512 …`** "önünde iki nokta olan 00 ülke kodu değildir" yüzünden yanlış Türk numarasını (905123456789) açmaya devam ederdi. Düzeltildi: engel yalnız rakam ya da rakam + `, . :`; 221'e eklendi. Düzeltilmiş kural tel2.mjs'te 8/8 (saat ve tutar tuzakları dahil).
5. **EMNİYET kuralı ekranda eksikti** (plan B.6: "satırda olup listede olmayan sütun SONA eklenir"). Madde 14'e yazıldı; CSV aynı listeden.
6. **Planın iki cümlesi düşmüştü:** Sheets onayı (kılavuz) ve güncellemede sıranın Excel'e dönmesi (sürüm notu). §8'e eklendi.
- Açılıp doğru bulunan yerler: dataset.mjs 159, 219–230, 486–506, 1089, 1240–1241; hof-workspace.js:25; hof-insight.js:243; hof-plans.js:276; hof-colops.js:25–46; docs/2.4.5-IS-LISTESI.md:66.
- Betik: kabul-ekran-2 yeniden koşuldu, `--bugun` çıkış 0 (19 hücre, 7 / 12). Deneme yamasında 18/19: 221 yeni örnek yüzünden, beklenen.
- Kullanıcı sorusu (Sheets onayı) GEREKMEZ: plan B.6 onu BİLİNEN SINIR yazmış.

## waresim
7. **3.6 d'de cümle bozuktu:** "sağdan taşmaz: bilgi yoksa `ekran = 1.9`…" — uzun değerin bölünmesi dizgi ölçüsüne bağlanmış okunuyordu. Ayrıldı; bölmenin karar beklediği yazıldı. Ölçüler onaylı çizimle aynı (deneme2-uret.mjs:62-64).
8. **İşaretler sekmenin GÖRÜNEN adıyla saklanıyordu.** `HOF.tabOfKey` `__sheet` verir (hof-core.js:1804); kalemle ad değişince asıl ad `__hofSheet`'te kalır (dataset.mjs:551-561). Karar "o kullanıcı ve o tablo için hatırlar" → 3.9 d asıl ada bağlandı; hücre 16 ve betik K6'ya sekme adı değişimi eklendi. Yeniden koşu: `--bugun` çıkış 0 (15 hücre, 2 / 13), hazırlık adımı 200.
- "`extractPhones` değişmez" cümlesi `tablo` ile çelişik okunuyordu → "bu pakette".
- Doğru bulunan yerler: yerlesim.mjs 5–40; http.mjs:25; static.mjs:75; app.mjs:1448; hof-documents.js 48, 91, 100, 131, 491–494, 513, 517, 545–555, 584, 588, 675; hof-table.js:250.

## ekran
9. **S5 `tablo` birleşince YANLIŞ KIRMIZI olurdu:** 4 alan sayıyor ve ilk kutuya yazıyordu; ilk kutu 'Kayıt Adı' olacak. Koşu (`KOK=tablo/yama`): eski betik 5 alan TUTMADI, düzeltilmişi 4 alan TUTTU. son3'te `--bugun` çıkış 0 (11 hücre, 4 / 7).
- `actions.task()` 303–333 → 303–330 (331'de `whatsapp()` başlar).
- Planın "salt okunurda düğme görünür" cümlesi yanlış, iş emri doğru: `tasks.create` WRITE_PERMISSIONS'ta (license.mjs:51), sunucu süzüyor; A6 ve L10 yeşil.
- Çürütme denemesi tutmadı: "Sekme › Alt Tablo"lu tek Excel sekmesinde kutu gizlenmiyor (t-alt.out: iki etiket, CSS'ten önce ve sonra 158 px).
- Çürütme denemesi tutmadı: ilk gün sorusu öbür e2e'leri örtmez. Lisans kilidi açık senaryolar (whatsapp-ayar-248, mobil-ozet-247, mobil-iphone-248) `kind: "license"` belirteciyle açılıyor (test/kapi-ortak.mjs:16); deneme yalnız run.mjs'in ana sunucusunda (koddan, koşulmadı).

## BAŞ MİMAR KARARI GEREKİYOR
- **tablo K8 / madde 13:** kişi, kaynak satırların doluluğuyla. Plandaki düzeltme tek başına yetmez (SATICI 5, ALICI 4 dolu). Öneri: onayla; reddedilirse hücre 31 ve 32 düşer.
- **Yurt dışı numarada hane: tablo 8–15, waresim 11–15.** Norveç / Danimarka cebi ülke koduyla 10 hane: kart düğmesi açar, 'Kime?' "eksik haneli" der. Öneri: ikisinde 8–15. A) 8–15 · B) 11–15 · C) böyle kalsın (BİLİNEN SINIR). Seçime kadar metinler değiştirilmedi.
- waresim: salt okunurda işaret kaydı açık; pencere kapanınca seçim durur; uzun bilgi uyarısı; uzun değerin harften bölünmesi (hepsinde öneri: iş emrindeki gibi).
- tablo: KAYIT ADI sütunu kart başlığında okunur; sunucudaki `alici.mjs` yurt dışı hatası WhatsApp paketine (öneriler tablo-not.md'de).
- ekran: BM-1…BM-4 (ekran-not.md; öneri: yazıldığı gibi).
KULLANICIYA SORULMALI: yok.

## Çakışma ve birleşme sırası: tablo → ekran → waresim
| Dosya | tablo | ekran | waresim | Not |
|---|---|---|---|---|
| hof-workspace.js | extractPhones, accountFirst, 222 | task 303–330, openTasks, SIDE_ITEMS, arama | whatsapp 331–337, düğme 1242 | task ile whatsapp BİTİŞİK → metin çakışması olası |
| hof-insight.js | applyDetailTitle | kpiCards, renderKpis, openKpi, openQuality | – | işlevler ayrı |
| hof-ui.css | .hof-colops, başlık kalemi | .hof-summary, .category-bar, düğme | dosya sonu, .hof-doc-list | yeni kurallar ayrı bloklarda |
| server/lib/license.mjs | – | contactAfterDays, yorum | READ_ONLY_ALLOWED | iki notta da yazmıyordu |
| test/e2e/run.mjs | 455 | 130, 261, 315, 384, 978, 1027, 1523, 1739 | – | satırlar ayrı |
| package.json, ci.yml, release.yml | + | + | + | `--beklenen` listesi her birleşimde; ders 49 |
| Tablo başlığı (ekran) | sütun başlığı çubuğu | Veri Sağlığı düğmesi, tek sekme adı | – | üçü birlikte ekran görüntüsünde görülmeli |
| Kılavuz k04, k05 | + | k04 | + | görüntü ve PDF üç paketten sonra BİR kez |
Neden bu sıra: `tablo` formu ve paket dosyasını değiştirir, öbür ikisi üstüne yazılır; plan B.6 MI-2'yi kendi dalında, sona bırakıyor. Birlikte koşu (`KOK=tablo/yama`): waresim ekran3, ekran kart ve görev `--bugun` çıkış 0.

## OKUNMADI / DENENMEDİ
- Okunmadı: tasarım notlarının tamamı (tablo'da yalnız arama satırları), waresim kabul-ekran2 ile ekran görev / api / lisans2 betiklerinin kodu (yalnız çıktıları), planın B.4 bölümünün tamamı.
- Denenmedi: düzeltilen hücrelerin ürün koduyla yeşili, ekran + waresim birlikte, npm test, e2e, Windows, gerçek WhatsApp, büyük veri.
- SONRAKİ SÜRÜME: `00500 …` ve `+500 …` yabancı sayılır; `+49 (0)1512…` sıfırıyla açılır; `0500 001 22 33 0500 111 22 33` (yalnız boşlukla ayrılmış) hiç numara vermez.
