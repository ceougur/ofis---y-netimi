# 2.5.3 P5 — İkinci devir: önceki yılın açılışla gelen dönem sonucu (590 / 591): girdi (AYNEN) + görev metni.
# Kullanım (depo kökünden): python3 -I docs/devir/2.5.3-DEVAM/p5-uret.py  → docs/devir/2.5.3-DEVAM/p5-girdi.md, p5-istem.txt
# Satır numaraları 13.12.2026'da doğrulandı (assert'ler aşağıda).
import os
D = os.path.dirname(os.path.abspath(__file__))
G = {"__name__": "girdi"}
exec(open(os.path.join(D, "girdi-uret.py"), encoding="utf-8").read(), G)
exec(open(os.path.join(D, "ortak.py"), encoding="utf-8").read())

TABAN_P5 = "t253-p4a"
TABAN_NE = "P2 ailesi birleşim adayı (t253-p2-brl) + P4a (devirli yaşlandırma) — yedek dalı claude/ajan-253-p4a ucu"

DP = "docs/devir/DEVIR-PLANI.md"
IL = "docs/devir/2.5.3-IS-LISTESI.md"
dp = open(DP, encoding="utf-8").read().split("\n")
il = open(IL, encoding="utf-8").read().split("\n")
assert dp[432 - 1].startswith("## 11. Kararlar") and dp[434 - 1].startswith("1. **Sermaye / dönem sonucu:**")
assert G["L"][290 - 1].startswith("- S-DKDV-1")
assert il[183 - 1].startswith("- BM-253-P4A-R")

p = {"baslik": "P5 — İkinci devir: önceki yılın dönem sonucu", "plan": [], "B": [], "CD": [290],
     "ek": [(DP, 432, 436, "devir planı §11 karar 1 — kullanıcı 20.10.2026 onayı başlıkta"),
            (IL, 183, 183, "2.5.3 iş listesi D BM-253-P4A-R — bulgunun kaydı ve baş mimar okuması")]}
yol, boy = G["uret"]("p5", p)
print(yol, boy)

GOREV = f"""# Görev: P5 — İkinci devir: önceki yılın dönem sonucu (2.5.3; ajan adı: p5)
Sen DestekOfis'in 2.5.3 sürümünde P5 paketini yapan düzeltme ajanısın. Aynı anda P3b ajanı çalışıyor (Dönem Kilidi iletileri: `server/lib/lock-guide.mjs`, `server/routes/ledger.mjs`, `server/lib/devir/iletiler.mjs`, `server/lib/devir/preflight.mjs`, Dönem Kilidi kartı istemcisi) — o dosyalara DOKUNMA.

## Bulgu (ana oturum İKİ TZ'de yeniden üretti — eski kod t253-p2-brl; P4a'dan önce de var)
Bir yılı DÖNEM KÂRI (ya da zararı) ile kapanmış ve devredilmiş dosyada, bir SONRAKİ yılın devri (ikinci devir; ör. ilk devir K = 31.12.2026, ikinci K = 31.12.2027, bugün 05.01.2028)
'Devir Denetimi Tutmadı' ile DURUYOR. İleti: "… arşivin dönem kârı / zararı beklenenden farklı çıktı. Fark: Arşivde 590 / 591 Dönem Net Kârı / Zararı: beklenen 0,00 TL, bulunan alacak
yönünde 5.000,00 TL …" (2026 kârı 5.000; 2027 sonucu 0). Aynı veride 2026 sonucu sıfırlanınca ikinci devir tamamlanıyor. Yani her kârlı / zararlı şirkette ikinci yılın devri yapılamaz.
Ana oturumun yeniden üretim testi: P4a'nın `test/devir-p4a-yaslandirma-253.test.mjs` dosyasındaki 'ikinci devir' bölümü, 2026 sonucunu SIFIRLAMADAN (sıfırlama satırı atlanarak).

## Kural (KULLANICI KARARI — girdi dosyasında AYNEN; yeniden sorulmaz, değiştirilmez — ders 43)
DEVİR PLANI §11 karar 1 (kullanıcı 20.10.2026): arşivde 6xx → 690 → 590 / 591; YENİ YIL AÇILIŞ FİŞİ 590 / 591'i OLDUĞU GİBİ açar; 570 / 580'e aktarım ve kâr dağıtımı MALİ MÜŞAVİRİN işidir,
program YAPMAZ; değişmez 'her bilanço hesabı kapanış = açılış'. S-DKDV-1 = B (kullanıcı 03.12.2026, girdi): Açılış Eşleştirme fişiyle yıl içinde 590 / 591'e yazılan tutar YILIN kârının parçasıdır.
Buna göre ikinci yılın arşivinde 590 / 591 = (yeni yıl açılışıyla gelen önceki yıl sonucu) + (yıl içinde fişle — ör. mali müşavirin 590 → 570 virmanı — yapılan 590 / 591 hareketleri) + (bu yılın
dönem sonucu). Programın yeni yıl açılışında 570 / 580'e kendiliğinden aktarım YAPMASI bu karara AYKIRIDIR — YAPILMAZ.

## İş
1. Kök nedeni koddan oku ve raporda yaz (devrin son denetimi 'Arşiv 590 / 591 = Planın Dönem Sonucu' — `server/lib/devir/apply.mjs` `measureInvariants`; aynı denetim Devri Yenile ve
   Geri Al yollarında da kullanılıyor mu — `renew.mjs` vb. — oku). Önce bu düzeltmeyle aynı formülü kullanan HER yolu listele (ders 10).
2. Denetimi kurala göre düzelt: denetim YALNIZ bu devrin kapanış fişinin 590 / 591'e yazdığı tutarın planın dönem sonucuna eşit olduğunu (ve Açılış Eşleştirme kuralının — S-DKDV-1 = B —
   sürdüğünü) ölçsün; önceki yılın açılışla gelen 590 / 591'i ve yıl içinde fişle yapılan 590 / 591 / 570 / 580 hareketlerini 'bu yılın sonucu' saymasın. Denetimin DİŞİ KORUNUR: kapanış fişi
   yanlış tutar yazarsa devir YİNE durur (mutantla göster).
3. Yeni yıl açılış fişi (590 / 591 olduğu gibi), arşivin ve yeni yılın bakiyeleri, Mizan, Bilanço, Gelir Tablosu ve Devir Raporu'nun 'Dönem Sonucu' satırı bu düzeltmeyle DEĞİŞMEZ (eski = yeni,
   testle) — yalnız denetim.

## Alan
`server/lib/devir/apply.mjs` (denetim), gerekirse `server/lib/devir/renew.mjs` aynı denetimin çağrısı. YASAK: yukarıdaki P3b dosyaları; `server/lib/vat-carry.mjs`, `server/lib/receivable-aging.mjs`,
`server/lib/obligation-queue.mjs`, `server/routes/invoices.mjs`, `client/**` (ileti metni değişmez; değişmesi gerekirse DUR → 'BAŞ MİMAR KARARI GEREKİYOR'), `tools/**`, `.github/**`,
`test/bagimsiz/**`. Göç gerekmez; gerekirse DUR → 'BAŞ MİMAR KARARI GEREKİYOR'.

## Kabul (kâhin = kullanıcı kararı §11.1 + programın KENDİ devirsiz Mizan'ı — ders 5 / 40 / 59). Her biri ESKİ kod ({TABAN_P5}, AYRI kopya — ders 23) ve yeni kodda, iki TZ:
- V1 KÂR: 2026 kârı 5.000 (gelir − gider; programın kendi 2026 Mizan'ından oku), 2027'de ayrıca kâr 1.200 → ikinci devir TAMAMLANIR; 2027 arşivi 590 = 6.200 alacak; 2028 açılışı 590 = 6.200 alacak;
  eski kodda DURUR (beklenen iletiyle kırmızı — nedeni oku, ders 38).
- V2 ZARAR: 2026 zararı 3.000 (591), 2027 kârı 1.000 → tamamlanır; arşiv ve 2028 açılışı 591 borç 3.000 + 590 alacak 1.000 (ya da programın 590 / 591 gösterim kuralı neyse — ÖNCE ilk
  devrin arşivinden oku, raporda yaz; uydurma).
- V3 MALİ MÜŞAVİR VİRMANI: V1 verisi + 2027 içinde elle fiş 590 borç 5.000 / 570 alacak 5.000 → tamamlanır; arşiv ve 2028 açılışı 590 = 1.200, 570 = 5.000 alacak.
- V4 ÜÇÜNCÜ DEVİR: V1'in 2028'inde bir satış + K = 31.12.2028 devri tamamlanır (590 birikir ya da virmanla azalır — veriye göre, sayıyı raporda yaz).
- V5 DİŞ: kapanış fişinin 590 tutarını bozan mutant → devir DURUR (iletisi okunarak); 'önceki yıl açılışını hiç saymayan' ve 'bütün 590 hareketini sayan' iki yanlış denetim de V1 / V3'ten
  en az birinde FARKLI sonuç vermeli (DERS 59 TABLOSU raporda).
- V6 S-DKDV-1 = B KORUNUR: Açılış Eşleştirme ile 590'a dağıtım yapılmış ilk yıl devri yine tamamlanır (mevcut testi bul ve koş; yoksa ekle).
- Devri Yenile ve Geri Al ikinci yılda çalışır (V1 üzerinde bir kez).
- Para çekirdeği komşusu: devir testlerinin tamamı (`test/devir*.test.mjs`, `test/*kilit*.test.mjs`) iki TZ yeşil (ders 10 / 60).

{DEVIR_NEDEN}
"""

metin = "\n\n".join([GOREV.rstrip(), hazirlik("p5", taban=TABAN_P5, taban_ne=TABAN_NE), KURALLAR_KULLANICI,
                      kurallar("p5", taban=TABAN_P5, ana_yanit_dk=90), rapor(True)])
yol2 = os.path.join(DEVAM, "p5-istem.txt")
open(yol2, "w", encoding="utf-8").write(metin + "\n")
print(yol2, len(metin))
