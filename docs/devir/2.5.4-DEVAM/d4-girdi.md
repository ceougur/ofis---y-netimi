# 2.5.4 `d4` paketi — iş emri: taksit kartının tahsilat formu (para-girdi.md §3 D4'ün ayrı hâli; ana oturum denedi, tuttu)

Taban `t254-d5p1`: 2.5.3 + 2.5.4'ün para taslakları (devir iadesinin ilk turu, şüpheli parça, kart ailesinin iki düzeltmesi: iadenin son taksite kayması; kilit kalkıkken iadeli kart). O taslakların koduna dokunma. Para SAYISI bu pakette değişmez: yalnız formun okuduğu alan, listedeki açıklama, avans notu ve tutar sınırı.

## 1 KARARLAR
- Karar yalnız AVANS içindir: kartın üstündeki not, carinin avansının bu kartın ne kadarını kapattığını söyler; iade ve alış netleşmesi 'avans' diye yazılmaz (çürütme notu; plan B.0).
- 'Hangi Taksite' listesinde iade ya da avansla kapalı görünen taksit yine seçilebilir; yanında nedeni yazar.

## 2 BUGÜN NASIL
- `collectLeft` (karttan en çok ne kadar tahsil edilir) toplamların içinde; dört okuyucudan biri unutulursa form hata vermeden yanlış tutar önerir.
- Zil / Vade Takip'ten açılan formda tutar sınırdan geçmez. Avans notu iadeyi de avans sayıyor.

## 3 YAPILACAK
1. `collectLeft` toplamlardan kartın üst düzeyine: yazan `plans.mjs:592`, `accounts.mjs:321`; okuyan `hof-plans.js:800`, `hof-accounts.js:1637` — TEK commit, eski ad bırakılmaz (unutulan okuyucu hata vermeden 900 önerir).
2. `plans.mjs:2104` `forCase`: `withRoom(plan, withHeld(plan, …))` — kart penceresiyle aynı sıra; `ownRemaining` / `ownNext` de böylece tek kaynaktan.
3. `hof-plans.js:809-821`: `cardAdv = max(0, totals.paid − totals.ownPaid)`; not tutarı `min(covered, cardAdv)`, 0 ise not yok, metin AYNEN "Carinin avansı bu kartın X TL'sini kapatıyor."; `covered`'ın cümle başındaki işi aynen. Satır durumu tek yardımcı `rowState(row)`: fark = kendi kalan − görünen kalan; avans = min(fark, cardAdv, max(0, paid − ownPaid)); iade = min(kalan fark, returned); artan = "carinin alacağıyla" (alış netleşmesi / Alacak Yaz). Tek nedende bugünkü sözler AYNEN; iade + avans "iade / değersiz ve carinin avansıyla".
4. 842 'Hangi Taksite': `rowState` doluysa etiketin sonuna ` (…)`; sıra, değer, `kalan` sayısı değişmez.
5. 808: zil / Vade Takip'ten gelen `amount` da `capText`'ten geçer.
YAZILMAYACAK: `Σ max(0, paid − ownPaid)` (E6'da avans yokken avans yazar), `covered − returned` (E5 bozulur), iade tutarını nota eklemek (karar yalnız avans).

## 4 DOKUNULMAZ
Kapama sırası; cari bakiyesi, Kasa, defter toplamları; kartın Kalan / Gecikmiş sayıları; devirsiz ve devirli dosyanın para yanıtı (alanın YERİ dışında); göç / şema; 409 kuralları ve metinleri.

## 5 KABUL HÜCRELERİ (tutarlar elle; kart 3 × 300)
| No | Adım | Beklenen | Ayırdığı yanlış kod |
|---|---|---|---|
| E1–E6 | not: avans 100 + stok iadesi 300 / yalnız stok / yalnız alış / avans 300 / kilitli iade + avans 100 / avanssız karışık | 100,00 / avans yok / avans yok / 300,00 / 100,00 / avans yok | bütün farka avans diyen; satır satır toplayan |
| E7, E10, E11 | liste etiketi; kayıt sayfası | "… kalan ₺300,00 (₺150,00 kadarı iade / değersiz ile kapalı görünüyor)"; 2. taksit; ₺ yalnız 2. ve 3.'de | yalnız sınıra bakan |
| E12–E16 | dört yoldan tek taksitli 900, iade 300 | önerilen 600,00; 600,01 yazılmaz | okuyucusu unutulan yol |

## 6 TESTLER
- YENİ kalıcı `test/d4-tahsilat-formu-254.test.mjs` (alanın yeri + dört yoldan sınır + `forCase` = kart penceresi: iadeli, kilitli iadeli, avanslı kart); ekran E hücreleri `test/e2e/senaryo-g1-kart-253.mjs`'e adım.
- Beklentisi DEĞİŞECEK (ana oturum gördü): `g1-tahsilat-siniri-253` (11 hücre: `totals.collectLeft` → üst düzey; `formu` kopyası da), `whatsapp-onizleme-olcek-248` (kapsayan kart özetinin alan listesine `collectLeft`), `tyk-tur2b1-250` (`head` istisnası kalkar, `view`'a `collectLeft` eklenir, kilitli iadeli kendi kart verisi girer).
- Değişen alan: `g1-*-253`, `p1*-253`, `p1-ikinci-kesim-254`, `d5-iade-son-taksit-254`, `tyk-*-250`; e2e `senaryo-g1-kart-253`, `senaryo-tyk-tur2a-250`.

## 7 KOMŞULAR
`git grep -nE "collectLeft|withRoom|withHeld|ownRemaining|ownNext|forCase" -- server client bulut test` (bulut, mobil ve araçlar okumuyor — doğrula).

## 8 KILAVUZA GİRECEK CÜMLE (sen yazma)
Taksit tahsilatı: "Hangi Taksite listesinde iade ya da avansla kapalı görünen taksitin yanında nedeni yazar." Görüntüsü değişen ekran: Tahsilat Gir formu.

## 9 BİLİNEN SINIRLAR
2.5.2'nin yazdığı bozuk kart 'Kartı Düzenle' ile düzeltilir.

## 10 DOSYA ALANI
`server/routes/plans.mjs` (withRoom, forCase, kart görünümü) · `server/routes/accounts.mjs` (yalnız kart özetindeki `collectLeft`; `detail` ve `waFacts` AYNI kalır) · `client/assets/hof-plans.js` (800–842) · `client/assets/hof-accounts.js` (collectLeft okuyan yer) · bölüm 6'daki testler. Satır numaraları eski ağaçtan, işlev adıyla ara.
Aynı anda `oh` paketi accounts.mjs'in WhatsApp okumasını (`waOverdueOf` çevresi, `waFacts`) değiştiriyor; o satırlara dokunma.
