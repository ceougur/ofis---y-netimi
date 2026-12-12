# 2.5.3 P1 paketi (İadenin kestiği taksit kaydı) — girdi + görev metni üreticisi (12.12.2026).
# Kaynak metinler AYNEN, çapayla (satır numarası kaymasına karşı) ve sayı denetimiyle alınır. KB-1 raporu KB-1'in son commit'inden (36a812c1d) okunur.
# Kullanım (depo kökünden): python3 -I docs/devir/2.5.3-DEVAM/p1-uret.py  → docs/devir/2.5.3-DEVAM/p1-girdi.md, p1-istem.txt
# Ön koşul: docs/devir/2.5.3-DEVAM/p1-yapim.md (ana oturumun d3d yapım listesinden P1'e ayırdığı kayıtlar) var.
import os, re, subprocess
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "ortak.py"), encoding="utf-8").read())

AD = "p1"
TABAN_P1 = "t253-d3d"
TABAN_NE = "2.5.2 + Dalga 0 (P0, P3a, P4b, P00) + DZ1 + KB-1 cari kâhini (bakım 41) ve koşucu eşlemesi — 2.5.3 sınama ağacı"
KB1_COMMIT = "36a812c1d"
GOC_NO = 68

def satirlar(yol):
    return open(yol, encoding="utf-8").read().split("\n")

def bir_satir(yol, bas):
    L = satirlar(yol)
    bul = [s for s in L if s.startswith(bas)]
    assert len(bul) == 1, (yol, bas, len(bul))
    return bul[0]

def aralik(yol, a, b, ilk_bas, son_bas=None):
    L = satirlar(yol)
    assert L[a - 1].startswith(ilk_bas), (yol, a, L[a - 1][:80])
    if son_bas is not None:
        assert L[b - 1].startswith(son_bas), (yol, b, L[b - 1][:80])
    return "\n".join(L[a - 1:b])

def liste_satiri(L, n, bas="- "):
    s = L[n - 1]
    assert s.startswith(bas), (n, s[:60])
    return s

def bolum_metin(metin, bas, bitis_bas):
    L = metin.split("\n")
    i = [k for k, s in enumerate(L) if s.startswith(bas)]
    assert len(i) == 1, (bas, len(i))
    i = i[0]
    j = next(k for k in range(i + 1, len(L)) if L[k].startswith(bitis_bas))
    return "\n".join(L[i:j]).rstrip()

L253 = "docs/devir/2.5.3-IS-LISTESI.md"
L252 = "docs/2.5.2-IS-LISTESI.md"
YAPIM = f"{DEVAM}/p1-yapim.md"
assert os.path.exists(YAPIM), YAPIM

C0 = aralik(PLAN, 182, 190, "")
P1B = aralik(PLAN, 250, 264, "**P1 — İadenin kestiği taksit kaydı**", "- Bağımlılık: P0 birleşmiş, KB-1 birleşmiş, F-5 yanıtı.")
F5 = aralik(PLAN, 469, 477, "**F-5 (ders 43; KÖR NOKTA)", "- C: Uç durum böyle kalsın (BİLİNEN SINIR) — kilitli dönemde iki iade")
CAKISMA = aralik(PLAN, 347, 360, "### Çakışma tablosu", "| kâhin dizinleri")
PLAN_SATIR = "\n".join([
    aralik(PLAN, 46, 48, "### B.1 Para / defter / KDV (P)", "|---"),
    aralik(PLAN, 62, 64, "| 260 |", "| 267 |"), "",
    aralik(PLAN, 79, 81, "### B.3 Görünüm / UX (G)", "|---"),
    aralik(PLAN, 108, 108, "| 263 |"), "",
    aralik(PLAN, 110, 112, "### B.4 Kâhin / sürücü (K)", "|---"),
    aralik(PLAN, 119, 119, "| 213 |"), "",
    aralik(PLAN, 124, 126, "### B.5 Test düzeni / iç iş (T)", "|---"),
    aralik(PLAN, 157, 159, "| 254 |", "| 264 |"),
    aralik(PLAN, 161, 161, "| 269 |"),
])

L2 = satirlar(L252)
B_SIRA = [260, 267, 261, 263, 259, 264, 257, 254, 213, 269]
CD_SIRA = [294, 301, 351, 377, 379, 381, 384, 822, 824, 832, 841, 850, 869, 871, 872]
B_METIN = "\n\n".join(f"### B {n}\n{liste_satiri(L2, n)}" for n in B_SIRA)
CD_METIN = "\n\n".join(f"### Satır {n}\n{liste_satiri(L2, n)}" for n in CD_SIRA)
assert "S-DKUD4586E-1" in liste_satiri(L2, 377) and "S-FARK251-1" in liste_satiri(L2, 379) and "BM-SORU-46" in liste_satiri(L2, 869)

KB1R = bir_satir(L253, "- BM-253-KB1-R (")
F5OKU = bir_satir(L253, "- BM-253-F5-OKU (")
KS41 = bir_satir(L253, "- KS41-1…5 (")

KB1_RAPOR = subprocess.run(["git", "show", f"{KB1_COMMIT}:docs/devir/2.5.3-DEVAM/kb1-rapor.md"], capture_output=True, text=True, check=True).stdout
KB1_MADDE = bolum_metin(KB1_RAPOR, "## 1.1–1.8 madde madde", "## SÜRÜCÜ İÇİN")
KB1_SURUCU = bolum_metin(KB1_RAPOR, "## SÜRÜCÜ İÇİN", "## SUS'tan / etiketten ÇIKAN")
KB1_SORU = bolum_metin(KB1_RAPOR, "## KULLANICIYA SORULMALI", "## BAŞ MİMAR KARARI GEREKİYOR")
YAPIM_METIN = open(YAPIM, encoding="utf-8").read().strip()

GIRDI = "\n".join([
    f"# P1 — İadenin kestiği taksit kaydı — GİRDİ (AYNEN; üretici {DEVAM}/p1-uret.py)", "",
    f"## 1. Planın ortak kuralları (C.0) — {PLAN} satır 182–190", "", C0, "",
    f"## 2. Planın P1 bölümü — {PLAN} satır 250–264", "", P1B, "",
    f"## 3. Planın F-5 sorusu (satır 469–477; YANITI A — §6 satır 869 BM-SORU-46) ve ana oturumun okunabilirlik okuması", "", F5, "", F5OKU, "",
    f"## 4. Planın B tablolarındaki P1 satırları (başlıklarıyla)", "", PLAN_SATIR, "",
    f"## 5. Maddelerin — {L252} B bölümü (satır numarasıyla, AYNEN)", "", B_METIN, "",
    f"## 6. İlgili soru / karar kayıtları — {L252} C ve D bölümleri (satır numarasıyla, AYNEN; KULLANICI KARARLARI senin dayanağın)", "", CD_METIN, "",
    f"## 7. KB-1 (cari kâhini bakımı 41) — ana oturumun doğrulaması ({L253} D, AYNEN)", "", KB1R, "",
    f"## 8. KB-1 raporundan (commit {KB1_COMMIT}, docs/devir/2.5.3-DEVAM/kb1-rapor.md; AYNEN) — kâhinin karar okuması (MODEL KODU DEĞİL)", "",
    KB1_MADDE, "", KB1_SURUCU, "",
    f"## 9. YANITI BEKLENEN kullanıcı soruları — KS41-1…5 (SENİN KODLAYACAĞIN DALLAR DEĞİL; {L253} C satırı ve KB-1 raporu, AYNEN)", "", KS41, "", KB1_SORU, "",
    f"## 10. Kâhin ↔ program farkları — d3d yapım aşaması listesinden P1'e ayrılan kayıtlar (ana oturum; {YAPIM}, AYNEN)", "", YAPIM_METIN, "",
    f"## 11. Çakışma tablosu — {PLAN} satır 347–360 (bilgi için; başka paketin dosyasına dokunma)", "", CAKISMA, "",
])

ONAY_P1 = ('Kullanıcı 2.5.3 planını 12.12.2026\'da onayladı (AYNEN: "2.5.3 planını onaylıyorum, tek isteğim mümkünse tüm ajanlarla önce düzeltme '
           'işlerini başlatman, bir birini bekleyen iş yoksa. ajan kapsamlarını özeleştirine uygun başlat"). F-5 = A ve öbür plan soruları 11.12.2026\'da '
           'önerilerle yanıtlandı (girdi §6 satır 869, BM-SORU-46, AYNEN: "önerilerinin hepsini uygun"). P1\'in ön koşulları tamam: P0 ve KB-1 tabanında '
           f'birleşik ({TABAN_P1}). Aynı anda koşabilecek paketler (H1: banka formu; P2: KDV devir ön denetimi) senin dosyalarına dokunmaz — başka paketin '
           'alanına (girdi §11) GİRME.')

GOREV = f"""# Görev: P1 — İadenin kestiği taksit kaydı (2.5.3 çekirdek; ajan adı: p1; PARA ÇEKİRDEĞİ)
Sen DestekOfis'in 2.5.3 sürümünde P1 paketini yapan düzeltme ajanısın. {ONAY_P1}

## Amaç (girdi §2 ve §5; kullanıcı kararları §6)
Dönem Kilidi'nden SONRA yazılmış (işaretli) satış iadesi, YAZILDIĞI ANDA kestiği taksitleri kalıcı bir KESİM KAYDINA yazar; sonraki iade iptali, karttan
tahsilat silme, kilit kaldırma / yeniden koyma, kilit geri alma / ileri alma ve devirli dosya bu kayda göre çalışır — 2.5.1'in sonucu (v2.5.1'in GERÇEK kodu:
hayalet7 örneğinde 15.02'de gecikmiş 1.300; 2.5.2 bugün 1.000 gösteriyor — B 260, satır 832). Kullanıcı kararları (girdi §6): S-DKUD4586E-1 (2.5.3'te öneri A
kuralı — satır 377 ve plan satırı), S-FARK251-1 = B (üç tetikleyicide kayıt DEĞİŞMEZ — satır 379 / 850), S-KS35-2 = A (satır 301), S-KLDK-2 = A (satır 294),
S-KTA2-1 = B (2.5.1'den gelen işaretsiz iadeye kural uygulanmaz — satır 351), S-UD4932-2 = A (B 269 — satır 384 / 871 / 872), F-5 = A (2.5.2 verisinin
göçü — §3), S-D82-1 = A (B 213).

## Maddeler (girdi §4 / §5; her biri raporda madde tablosunda)
1. ÇEKİRDEK (ANA YANIT — B 260, B 267): kesim kaydı (hangi iade, hangi taksitler, ne kadar; yazılış anı) iade yazılırken AYNI veri tabanı işleminde yazılır;
   iptal / tahsilat silme / kilit kaldır + koy / kilit geri al + ileri al KAYDI DEĞİŞTİRMEZ (S-FARK251-1 = B); kilit kalkınca kart iadenin KAYDETTİĞİ taksitler
   kadar küçülür (KB-1 'SÜRÜCÜ İÇİN', girdi §8); kilitsiz yazılmış iadenin küçülme fazlası carinin avansı (S-D82-1 = A — iade belgesinde açık görünmez).
2. GÖÇ (sürüm {GOC_NO} — numarayı ana oturum verdi; `server/lib/migrations.mjs`'e YALNIZ bu sürüm): kesim kaydının yeri + F-5 = A: 2.5.2'nin yazdığı
   işaretli (kilit bilinçli) iadelerin kaydı OLAY SIRASINDAN (yazılış / iptal / düzenleme anları, o andaki kart tahsilatları — girdi §3'teki okuma)
   yeniden kurulur → hayalet7'de 1.300. Okunamayan dosyada / faturada B'ye düşülür (bugünkü dağıtım kayıt olarak donar) ve kullanıcıya AÇIK TÜRKÇE
   cümleyle söylenir (ne oldu — fatura no / cari / tarih; neden yeniden kurulamadı; sonucu ne; ne yapmalı). Okunabilirliği önce KODDAN doğrula (§3'ün
   (a)–(d) adayları; DOĞRULANMADI yazanlar senin işin); cümlenin nerede gösterileceği için programın var olan güncelleme / bildirim düzenini bul — yoksa
   'BAŞ MİMAR KARARI GEREKİYOR' (seçenekler + öneri). Göç: tek seferlik, yarıda kesilirse açılışta tamamlanır, 2.5.1'den gelen dosyada (işaretli iade 0)
   iş yapmaz, büyük veride hızlı (ders 47: yalnız işaretli iadesi olan faturalar, toplu SQL; ana oturum 100 bin satırlık veride ölçer).
3. B 261 — devirli dosyada K8 (kartın kalanını aşan tahsilat eski borcu kapatmasın) ve arşiv bağı (`server/lib/devir/archive-invoices.mjs`; DOĞRULANMADI —
   önce yeniden üret, sonra düzelt).
4. B 263 — kilit yeniden konunca geri gelen taksitte çift sıra no (görünüm; sunucu verisiyle çözülüyorsa).
5. B 259 — carinin kart listesinde kartın kendi kalanı ↔ kalan ayrışması (satırdaki kurguyla yeniden üret; kararın söylediği sonuca getir).
6. TESTLER: B 264 (iki iadeli kurgu kalıcı hücre: ilkinin iptali; kilit dururken ve kilit kaldırılıp), B 257 (alış iadesi + kendi kartı + kilit — dişli),
   B 254 (m4; (2) kapanmış karta kart tahsilatı; (4) banka / POS geri ödemeli iade), B 213 (alış iadesi yazım anı işareti testi; arşiv iadesinde işaret
   ölçümü — DOĞRULANMADI → ölç, yaz).
7. B 269 — mutabakat MOTORUNUN taksit-tahsil K8 dalı kilitli hâlde kartın KENDİ kalanını (toplam − tutulan iade payı − ödenen) kullanır (kural karar
   metninden — satır 822 / 824 / 871 / 872; motor kâhin SAYILMAZ — ders 5 / 32): motor değişikliği + küçük hedefli motor testi (tam iadeli kart, kalanı
   aşan / aşmayan tahsilat) + mutant (programda pay düşülmezse kırmızı). Motor dosyasını `git grep` ile bul. Tohum 9 × 5.000 koşusu ANA OTURUMUN.

## YANITI BEKLENEN DALLAR — KS41-1…5 (girdi §9): KODLAMA
Bu beş dal kullanıcıda (ders 43). 2.5.2'nin bugünkü davranışı AYNEN korunur, testleri yazılmaz. Rapora 'KS41 YANITI BEKLİYOR' tablosu: dal · bugünkü
davranış (örnek sayıyla) · seçeneklerin her birinde ne değişir · kodda nereye dokunulacağı (yanıt gelince P1b). Yanıt sürerken çekirdeğin kalan kısmı
bu dalları etkiliyorsa DUR ve raporda yaz.

## Beklenen (kâhin — ders 5 / 40; birbirini tutmazsa KODLAMA, raporda 'KULLANICIYA SORULMALI')
(a) Kullanıcı kararları (§6); (b) v2.5.1'in GERÇEK kodu — `git worktree add --detach {SP}/{AD}/v251 v2.5.1` (DİSKTE; ders 23); 2.5.1 sonucu olan her
hücre v2.5.1'de YEŞİL, t253-taban'da (2.5.2; AYRI kopya) BEKLENEN NEDENLE KIRMIZI, yeni kodda yeşil; (c) KB-1 cari kâhininin değerleri — yalnız girdi
§10'daki kayıtlar (kâhin MODELİNİ okuma; kâhin ↔ program karşılaştırmasını ana oturum koşar); §10'da 'program' ↔ 'kâhin' değeri verilen her kayıt
senin kabul hedefin: düzeltmeden sonra program değeri kâhin değerine eşit olmalı — eşitleyemediğin ya da kararla çeliştiğini düşündüğün kayıt raporda
gerekçesiyle; (d) BM-FARK251-1'in 22 farklı tohumu (satır 841): düzeltmeden sonra yalnız E1 / E2 / E6 açıklanmış farkı kalır (tohum koşusu ana oturumun).

## Alan
`server/routes/invoices.mjs` (kesim, lockKeptReturns / keptParts / ownTarget, ownCardHeld, relockOwnCards, splitCuts, kart dağıtımı), `server/lib/migrations.mjs`
(YALNIZ sürüm {GOC_NO}), `server/lib/devir/archive-invoices.mjs` (B 261), `server/routes/plans.mjs` (YALNIZ kartın kendi hesabı kesim kaydını okuyacaksa),
mutabakat motoru (B 269), testler `test/**` (kâhin dizinleri `test/bagimsiz/**` HARİÇ — okuma da yazma da YOK). `client/**` YASAK (B 263 sunucu verisiyle
çözülmüyorsa 'BAŞ MİMAR KARARI GEREKİYOR'). P0'ın Dönem Kilidi hızı düzeni (artımlı yeniden kurma — tabanda) KORUNUR: kesim kaydı yeniden kurmanın
GİRDİSİNE girer (aksi hâlde açılışta / kilit değişiminde gereken kart atlanır) — testle göster. Ortak ayar / yedek alanına yazıyorsan raporda söyle
(ana oturum şema kapısı + geri yükleme koşar — ders 10).

## Testler ve mutantlar
- Hücre testleri (yukarıdaki 6. madde + çekirdek): kilit dururken / kaldırılıp / yeniden konup; iptal; tahsilat silme; kilit geri al + ileri al; devirli
  dosya; göç (2.5.2 verisi taban kodun GERÇEK API'siyle üretilir — test kuralı; elle yazılmış satır kanıt değil). Sayılar VERİ TABANINDAN / yanıttan
  (ders 3, 12); DERS 59: her beklenen sayı dağıtım sırası / tarih yerine vade / yuvarlama / yanlış seçenek dalı yanlışlarının her birinde FARKLI çıksın.
- MUTANTLAR (5): (a) kesim yazılış anı yerine güncel durumdan okunur; (b) iptal kaydı yeniden dağıtır; (c) tahsilat silme kaydı değiştirir; (d) göçte
  iptal anı yok sayılır (hayalet7'de 1.000); (e) motor K8 tutulan iade payını düşmez. Ölmeyen mutant = eksik test (test ekle). Tablo: mutant · öldüren
  test · ileti.

## Kenar durumlar ("nasıl bozulur?" — testler buradan; karar söylemiyorsa KODLAMA, sor)
aynı gün iki iade; iade düzenlenir (tutar değişir); kilit dururken iade silinir; 2.5.1'den gelen dosya (işaretsiz — kural uygulanmaz); 2.5.2 dosyası
(göç); yarıda kesilen göç ve yarıda kesilen iade yazımı (kayıt ile kart AYNI işlemde); iki kullanıcı aynı anda (biri iade yazarken öteki tahsilat
siler); yedekten geri yükleme (kesim kaydı yedekle gelir); devirle arşive taşınan iade.

## Bölme ve süre
ANA YANIT ≤ 90 dk = çekirdek (1. madde) + hücre testlerinin ilk üçü + eski kod kırmızısı + 3 mutant. Sonra göç, B 261, B 263, B 259, B 269 ve kalan
testler. Toplam hedef 6–10 saat; aşacaksa ana oturuma raporda P1a (çekirdek + göç) / P1b (devirli K8 + KS41 yanıtları) bölünmesini öner."""

ISTEM = "\n\n".join([
    GOREV,
    hazirlik(AD, kod=True, taban=TABAN_P1, taban_ne=TABAN_NE),
    KURALLAR_KULLANICI,
    DEVIR_NEDEN,
    kurallar(AD, kod=True, taban=TABAN_P1, ana_yanit_dk=90),
    rapor(kod=True),
])

YASAK_ADLAR = ("Opus", "Sonnet", "Haiku", "Fable", "claude-opus", "claude-sonnet")
for metin in (GIRDI, ISTEM):
    for y in YASAK_ADLAR:
        assert y not in metin, y
for y in ("IS-LISTESI-KAYIT", "kb1-istem", "kb1-kararlar", "mmi-istem", "h1-istem"):
    assert y not in ISTEM, y

open(f"{DEVAM}/{AD}-girdi.md", "w", encoding="utf-8").write(GIRDI)
open(f"{DEVAM}/{AD}-istem.txt", "w", encoding="utf-8").write(ISTEM)
print(f"{DEVAM}/{AD}-girdi.md", len(GIRDI))
print(f"{DEVAM}/{AD}-istem.txt", len(ISTEM))
