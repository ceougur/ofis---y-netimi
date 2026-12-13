# 2.5.3 P2b paketi (KDV devir — K−2 azalışı, 2.5.2 ile devredilmiş dosya, kalemsiz iade bölmesi, Kapatılacak Fatura bağının kilidi) — girdi + görev metni üreticisi (13.12.2026).
# Kaynak metinler AYNEN, çapayla (satır başı) alınır. P2 raporu P2'nin son commit'inden (6ef66b7cc), KB-2b / KB-2c raporları kendi uçlarından okunur.
# Kullanım (depo kökünden): python3 -I docs/devir/2.5.3-DEVAM/p2b-uret.py  → docs/devir/2.5.3-DEVAM/p2b-girdi.md, p2b-istem.txt
# Ön koşul: docs/devir/2.5.3-DEVAM/p2b-surucu.md (ana oturumun t253-p2b-taban muhasebe sürücüsü koşusundan P2b'ye ayırdığı kâhin ↔ program farkları).
import os, subprocess
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "ortak.py"), encoding="utf-8").read())

AD = "p2b"
TABAN_P2B = "t253-p2b-taban"
TABAN_NE = ("2.5.3 çalışma dalı (Dalga 0 + DZ1 + KB-1 + H1 + H1b + KB-2 + küçük düzeltme turu 1) + P2 (KDV devir ön denetimi) + muhasebe / devir kâhini bakımı 21–22 — "
            "2.5.3 sınama ağacı")
P2_COMMIT = "6ef66b7cc"
KB2B_COMMIT = "094811db1"
KB2C_COMMIT = "7487e0a26"

def git_show(c, yol):
    return subprocess.run(["git", "show", f"{c}:{yol}"], capture_output=True, text=True, check=True).stdout

def bir_satir(yol, bas):
    L = open(yol, encoding="utf-8").read().split("\n")
    bul = [s for s in L if s.startswith(bas)]
    assert len(bul) == 1, (yol, bas, len(bul))
    return bul[0]

def bolum_metin(metin, bas, bitis_bas):
    L = metin.split("\n")
    i = [k for k, s in enumerate(L) if s.startswith(bas)]
    assert len(i) == 1, (bas, len(i))
    i = i[0]
    j = next(k for k in range(i + 1, len(L)) if L[k].startswith(bitis_bas))
    return "\n".join(L[i:j]).rstrip()

L253 = "docs/devir/2.5.3-IS-LISTESI.md"
SURUCU = f"{DEVAM}/p2b-surucu.md"
assert os.path.exists(SURUCU), SURUCU

KARAR = [bir_satir(L253, b) for b in ("- KB2-1…6 (", "- BM-253-SORU-1 (", "- S-P2-ESKI-B (", "- BM-253-SORU-6 (", "- S-K2DUS-1 (", "- S-K32-TEYIT (",
                                     "- BM-253-SORU-8 (", "- BM-253-P2-OKU (", "- BM-253-P2-R (", "- BM-253-P2-YK (")]
for k, im in zip(KARAR, ("kb2-2 K−2", "hepsinde önerin", "2.5.2'nin taşıması geçerli", "S-P2-ESKI-B = A", "iki yıl önceki Aralık", "s160: A (ÖNERİ",
                         "S-K2DUS-1 = A", "BAŞ MİMAR OKUMASI", "P2 BİTTİ", "P2 ANA OTURUM YENİDEN KOŞUSU")):
    assert im in k, im

P2R = git_show(P2_COMMIT, f"{DEVAM}/p2-rapor.md")
P2_ESKI = bolum_metin(P2R, "## ESKİ VERİ (b)", "## 0. Durum günlüğü")
P2_AYRI = bolum_metin(P2R, "## 1. Mimari not", "## 2. KDV Özeti")
P2_KB22 = bolum_metin(P2R, "## 12. KB2-2 YANITI BEKLİYOR", "## 13. KULLANICIYA SORULMALI")
P2_KOMSU = bolum_metin(P2R, "## 10. KOMŞU LİSTESİ", "## 11. Ekran")
KB2B_SUR = bolum_metin(git_show(KB2B_COMMIT, f"{DEVAM}/kb2b-rapor.md"), "## 3. SÜRÜCÜ İÇİN", "## 4. SUS")
KB2C_SUR = bolum_metin(git_show(KB2C_COMMIT, f"{DEVAM}/kb2c-rapor.md"), "## 3. SÜRÜCÜ İÇİN", "## 4. SUS")
PL = open(PLAN, encoding="utf-8").read().split("\n")
assert PL[181].startswith("### C.0 Her pakette ortak kurallar") and PL[189].startswith("  kodundan ya da kodu görmeyen kâhinden."), (PL[181][:60], PL[189][:60])
C0 = "\n".join(PL[181:190])
SURUCU_METIN = "\n".join(("##" + s) if s.startswith("#") else s for s in open(SURUCU, encoding="utf-8").read().strip().split("\n"))

GIRDI = "\n".join([
    f"# P2b — KDV devir: K−2 azalışı, 2.5.2 ile devredilmiş dosya, kalemsiz iade bölmesi, Kapatılacak Fatura bağının kilidi — GİRDİ (AYNEN; üretici {DEVAM}/p2b-uret.py)", "",
    f"## 0. Planın ortak kuralları (C.0) — {PLAN} satır 182–190", "", C0, "",
    f"## 1. Kullanıcı kararları ve kayıtları — {L253} C ve D (AYNEN; KULLANICI KARARLARI senin dayanağın)", "", "\n\n".join(KARAR), "",
    f"## 2. P2 raporundan (commit {P2_COMMIT}, {DEVAM}/p2-rapor.md; AYNEN) — ESKİ VERİ (b) ölçümü ve S-P2-ESKI-B seçenekleri", "", P2_ESKI, "",
    "## 3. P2 raporundan — ayrı satırın saklanması (P2'nin uyguladığı yol; BM-253-P2-R (1) ile B kesinleşti: göçsüz türetme)", "", P2_AYRI, "",
    "## 4. P2 raporundan — KB2-2 dalı (P2'de kodlanmadı; kullanıcı KB2-2 = A ve S-K2DUS-1 = A dedi → tablonun 'B' satırının yolu)", "", P2_KB22, "",
    "## 5. P2 raporundan — komşu listesi", "", P2_KOMSU, "",
    f"## 6. Kâhinin sürücüye notları — KB-2b (commit {KB2B_COMMIT}) ve KB-2c (commit {KB2C_COMMIT}) raporlarının 'SÜRÜCÜ İÇİN' bölümleri (AYNEN; MODEL KODU DEĞİL)", "",
    KB2B_SUR, "", KB2C_SUR, "",
    f"## 7. Kâhin ↔ program farkları — ana oturumun muhasebe sürücüsü özeti ({SURUCU}, AYNEN; başlık düzeyleri iki alta indirildi; P2b'nin kabul hedefi)", "", SURUCU_METIN, "",
])

ONAY = ('Kullanıcı 2.5.3 planını 12.12.2026\'da onayladı (AYNEN: "2.5.3 planını onaylıyorum, tek isteğim mümkünse tüm ajanlarla önce düzeltme işlerini başlatman, '
        'bir birini bekleyen iş yoksa. ajan kapsamlarını özeleştirine uygun başlat"). P2b\'nin bütün kural soruları kullanıcı tarafından yanıtlandı (girdi §1: '
        'KB2-1…6 → BM-253-SORU-1; S-P2-ESKI-B → BM-253-SORU-6; S-K2DUS-1 ve S-K32-TEYIT → BM-253-SORU-8; hepsi AYNEN "hepsinde önerin"). P2 (KDV devir ön denetimi) '
        f've muhasebe / devir kâhininin bakım 21–22\'si tabanında ({TABAN_P2B}). Şu an başka kod ajanı ÇALIŞMIYOR; P1 (iade / taksit) ayrı dalda bekliyor ve SONRA '
        'birleşecek — P1\'in dosyalarına (aşağıda Alan) DOKUNMA.')

GOREV = f"""# Görev: P2b — KDV devir: K−2 azalışı, 2.5.2 ile devredilmiş dosya, kalemsiz iade bölmesi, Kapatılacak Fatura bağının kilidi (2.5.3; ajan adı: p2b; PARA / KDV ÇEKİRDEĞİ)
Sen DestekOfis'in 2.5.3 sürümünde P2b paketini yapan düzeltme ajanısın. {ONAY}

## Amaç (kullanıcı kararları girdi §1; kâhin ↔ program farkları girdi §7 — AYNEN uygula)
P2 devredilen yılın (K) ve bir önceki yılın (K−1) KDV azalışını yeni kurala bağladı. P2b dört kalan dalı kapatır: (1) K−2 ve öncesinin mahsuplu ayında
düşülmemiş İndirilecek KDV azalışı da devri durdurur, ret ayı = azalışın ayı, K'nin Aralık mahsubu onu AYRI satırla düşer (KB2-2 = A, S-K2DUS-1 = A);
(2) 2.5.2 ile ZATEN devredilmiş dosyada devirden önce yapılmış, devredilen yılın azalışını taşımış Ocak mahsubu geçerli sayılır (S-P2-ESKI-B = A);
(3) kalemsiz iadede KDV dahil tutar bölünürken matrah önce yuvarlanır (KB2-4 = A); (4) Kapatılacak Fatura bağı GÜNCEL kilitle ölçülür (KB2-6 = B,
S-K32-TEYIT = A). P2'nin kurduğu K / K−1 davranışı, YIL İÇİ S4 taşıması ve ayrı satırın saklanma biçimi (göçsüz türetme — BM-253-P2-R (1)) DEĞİŞMEZ.

## Maddeler (her biri raporun madde tablosunda)
1. ÇEKİRDEK — K−2 (ANA YANIT; KB2-2 = A, S-K2DUS-1 = A; girdi §4 'B' satırının yolu, §7 s206): (a) ön denetim K−2 ve öncesinin mahsuplu ayında mahsuptan
   sonra düşülmemiş azalışı K−1 gibi yakalar: ret, ay listesi = azalışın ayı (s206: ["2024-12"]), ileti azalışın ayını ve TAM tutarını söyler ('ya da önceki
   aylara' genel cümlesi değil); (b) K'nin Aralık mahsubu bu artığı AYRI satırla düşer (191 borç, dönem etiketi = azalışın ayı; fişte '191 İndirilecek KDV
   (Aralık 2024)' gibi); kilitli ara yıla (K−1) dokunulmaz, kilit açılmaz; (c) ileti adımları Aralık K'nin Geri Al + yeniden mahsubunu söyler; K'nin Aralık
   mahsubu yoksa 'Aralık mahsubunu yapın' (KB2-5 = A'nın aynısı); (d) K−1 ve K−2 artığı birlikteyse ikisi de kendi etiketli satırıyla.
2. ESKİ VERİ (S-P2-ESKI-B = A; girdi §2): 2.5.2 ile devredilmiş yeni yıl dosyasında, devir açılışındaki dönem etiketli 191 artığı (dönem ≤ K) yılın ilk
   mahsubunun taşıması sayılır — Ocak 'Mahsuptan Sonra Değişti' GÖRÜNMEZ; Geri Al + yeniden mahsupta artık yine Ocak'a taşınır (Ocak 100). Sayılar bugünkü
   hâliyle: 191 0, 360 −340 (= devirsiz eş). 2.5.3'ün kendi devrinde bu durum zaten DURUR (açılışta dönem etiketli artık doğmaz) — o yol DEĞİŞMEZ (testle göster).
   Veri v2.5.2'nin GERÇEK koduyla (P2'nin ölçüm betiği docs/kanit/2026-12-12/p2-eski-veri-b-betik-olc.mjs.txt taban olabilir).
3. KALEMSİZ İADE BÖLMESİ (KB2-4 = A; girdi §7 s207, §6 örnekleri): ÖNCE koddan bak — programda KDV DAHİL tutarın matrah + KDV'ye bölündüğü bir iade / belge
   yolu var mı (iade formu, tutarla iade, Excel / içe aktarma, devir)? VARSA orada matrah önce yuvarlanır, KDV = toplam − matrah (999,99 / %20 → 833,33 +
   166,66; 100,01 / %10 → 90,92 + 9,09; 1,00 / %1 → 0,99 + 0,01) ve testlenir; YOKSA kod YAZMA — raporda 'DOĞRULANMADI: programda KDV dahil bölme yolu yok;
   s207 farkı sürücünün eşlemesinden (miktar oranı)' + hangi dosyalara baktığın. Satır bazlı (miktar × birim fiyat) faturanın KDV hesabı DEĞİŞMEZ.
4. KAPATILACAK FATURA BAĞININ KİLİDİ (KB2-6 = B, S-K32-TEYIT = A; girdi §7 s160): Kapatılacak Fatura / kart tahsilatı bağı GÜNCEL kilitle ölçülür (kilit
   geri alınıp sonra ileri alınırsa güncel kilit); iade küçültmesi (S-K4B3-2 = B) ve Mahsup Et (S-T2-1 = B (ii)) YAZILIŞ kilidinde KALIR. s160'ta Açık
   Faturalar TF2 408,00, Gecikmiş 408,00 (bugün 280,00). ÖNCE koddan bak; düzeltme P1'in dosyalarından birine düşüyorsa (Alan) KODLAMA — raporda 'P1b'YE:
   <dosya · işlev · yapılacak>' + bugünkü davranışın testi (beklenen 408 ile, `todo` DEĞİL; kırmızı kalırsa DUR ve yaz).
5. TESTLER ve KABUL TABLOSU (aşağıda) — devirli VE devirsiz eşler; Devri Yenile ile yinelenen devirde aynı (girdi §5 komşuları).

## Beklenen (kâhin — ders 5 / 40; birbirini tutmazsa KODLAMA, raporda 'KULLANICIYA SORULMALI')
(a) Kullanıcı kararları (girdi §1); (b) kâhinin değerleri — girdi §7 (kâhin kodu görmeden yalnız kararlardan hesapladı; kâhin MODELİNİ okuma): §7'nin §1–§3
'Kâhin' satırları senin kabul hedefin, §5 gerileme bekçisi; (c) ana oturumun elle hesabı — aşağıdaki KABUL TABLOSU; (d) v2.5.2'nin GERÇEK kodu (eski kod
kırmızısı + ESKİ VERİ): `git worktree add --detach {SP}/{AD}/v252 v2.5.2` (DİSKTE; ders 23). Kâhin ↔ program karşılaştırmasını ve muhasebe sürücüsünü ANA
OTURUM koşar.

KABUL TABLOSU (ana oturumun elle hesabı — kararlardan; programın kodundan TÜRETİLMEDİ). Veri = girdi §7 s206 (K = 31.12.2026, devir günü 05.02.2027, 'Borç ve
Alacakları Aktar'):
- d1 RET, ay listesi ["2024-12"], iletide azalışın ayı Aralık 2024 ve tutarı 10,00 TL (60 → 50 cümlesi DEĞİL); adım: Aralık 2026 Geri Al → Aralık 2026 yeniden
  mahsup → Ön İzleme.
- Aralık 2026 yeniden mahsubu: Hesaplanan 100, İndirilecek 60, 2024-12 artığı AYRI satır 10 (191 borç, dönem 2024-12) → ödenecek 50. d2 GEÇER. Yeni yıl açılışında
  dönem etiketli 191 YOK (191 @ 2024-12 0, 191 @ 2026-12 0); 360 = Kasım 160 + Aralık 50 + Aralık 2024'ün ödenmemiş 10 → devirli = devirsiz.
- K−2 artığı + K−1 artığı birlikte (s206'ya 2025-12 mahsuplu ayda 2025 alışı iptali, KDV 5 ekle): d1 ay listesi ["2024-12", "2025-12"]; Aralık 2026 yeniden
  mahsubunda İKİ ayrı satır (10 ve 5) → ödenecek 55.
- A00 iptalinden SONRA dönem 31.12.2025'e kilitlenir, sonra aynı adımlar: 2024 / 2025'in hiçbir kaydı / mahsubu değişmez, kilit AÇILMAZ, sayılar yukarıdakiyle
  aynı.
- ESKİ VERİ (b) (girdi §2 tablosu): 2.5.2'nin devriyle kurulan yeni yıl dosyasında Ocak 2027 'Mahsuptan Sonra Değişti' = HAYIR; Ocak Geri Al + yeniden mahsup →
  Ödenecek 100; mizan 191 0 / 190 0 / 360 −340. 2.5.3 ile sıfırdan aynı veride devir: d1 RET (P2'nin kuralı — değişmez).
- s160 (girdi §7 §3): Açık Faturalar TF2 408,00; Gecikmiş C1 408,00; kilit 30.06'ya geri alınmadan (yalnız 31.03 + 31.12) 280,00 (iki ayrı test).
DERS 59 TABLOSU: her beklenen sayının hangi yanlış kodda FARKLI çıktığı yazılır (ret ayı mahsubun ayı / tek satır / Aralık dışı düşme / kilit açma / KDV önce
yuvarlama / yazılış kilidi). Aynı sayıyı veren iki yanlış yol varsa ikinci veri eklenir.

DEĞİŞEN BEKLENTİ: K−2'nin bugünkü 'ya da önceki aylara' davranışını iddia eden testler (`git grep` ile bul) ve 2.5.2 ile devredilmiş dosyada 'Değişti'
iddiası. Her biri raporda test · önce → sonra · dayanak kararı. Beklentisi değişmeyecek bir testi kırmızıya düşürüyorsan DUR, nedenini raporda yaz.

## Alan
`server/lib/devir/preflight.mjs`, `server/lib/devir/iletiler.mjs`, `server/lib/vat-carry.mjs`, `server/routes/tax.mjs` (KDV taşıması, Aralık'ın ayrı
satırları, liste), `client/assets/hof-tax.js` (yalnız ayrı satır etiketi gerekiyorsa), `server/lib/general-ledger.mjs` (YALNIZ KDV mahsup fişinin satırları),
madde 3 ve 4 için koddan bulduğun YALNIZ ilgili işlev (raporda gerekçesiyle), testler `test/**` (kâhin ve sürücü dizinleri `test/bagimsiz/**` HARİÇ — okuma da
yazma da YOK). YASAK: P1'in dosyaları (`server/routes/invoices.mjs`, `server/routes/plans.mjs`, `server/routes/accounts.mjs`, `server/lib/migrations.mjs`,
`server/lib/obligation-queue.mjs`, `server/lib/obligation-input.mjs`, `server/lib/held-replay.mjs`, `server/app.mjs`) — gerekiyorsa 'P1b'YE' (madde 4);
`apply.mjs`, `report.mjs`, `archive-invoices.mjs`; göç (gerekiyorsa DUR — 'BAŞ MİMAR KARARI GEREKİYOR'); `.github/**` (CI listesine ekleme ana oturumda — raporda
yeni test dosyalarının adları). Ortak ayar / yedek alanına yazıyorsan raporda söyle (ana oturum şema kapısı + geri yükleme koşar — ders 10).

## Testler ve mutantlar
- Hücre testleri: KABUL TABLOSU'nun her satırı (devirli VE devirsiz; Devri Yenile ile bir kez) + madde 2 + madde 3 (kod varsa) + madde 4. Veri programın API'siyle;
  2.5.2 verisi v2.5.2'nin GERÇEK koduyla (test kuralı). Sayılar VERİ TABANINDAN / yanıttan (ders 3, 12).
- MUTANTLAR (5): (a) K−2 ret ayı = yeniden yapılacak ay (azalışın ayı yerine); (b) K−2 artığı Aralık mahsubunda TEK satır / etiketsiz; (c) K−2 artığı K−1'in
  kilitli Aralık'ında düşülür; (d) 2.5.2 dosyasında açılış artığı taşıma sayılmaz ('Değişti' görünür); (e) madde 4'te bağ yazılış kilidiyle ölçülür (kod
  sende değilse bugünkü testinle) ya da madde 3'te KDV önce yuvarlanır. Ölmeyen mutant = eksik test. Tablo: mutant · öldüren test · ileti.

## Kenar durumlar ("nasıl bozulur?" — testler buradan; karar söylemiyorsa KODLAMA, sor)
K−2'nin Aralık DIŞI mahsuplu ayında azalış (etiket = o ay); K−3; aynı ayda iki azalış; K−2 artığı var ama K'nin Aralık'ında hareket yok; K'nin Aralık mahsubu
yokken K−2 artığı; K−1 kilitli / kilitsiz; 2.5.2 dosyasında Ocak mahsubu Geri Al edilmiş hâlde gelir; 2.5.1'den 2.5.2'ye zincirleme göçle gelen dosya; 01.01 /
31.12 tarihli belge (ders 13); iki kullanıcı aynı anda (biri Geri Al, öteki Ön İzleme); yarıda kesilen yeniden mahsup.

## Bölme ve süre
ANA YANIT ≤ 90 dk = madde 1 (a)–(c) + KABUL TABLOSU'nun ilk iki satırı + eski kod kırmızısı + mutant (a) ve (b). Sonra madde 2, 3, 4 ve kalan testler. Toplam hedef
4–6 saat; aşacaksa raporda bölünme öner."""

ISTEM = "\n\n".join([
    GOREV,
    hazirlik(AD, kod=True, taban=TABAN_P2B, taban_ne=TABAN_NE),
    KURALLAR_KULLANICI,
    DEVIR_NEDEN,
    kurallar(AD, kod=True, taban=TABAN_P2B, ana_yanit_dk=90),
    rapor(kod=True),
])

YASAK_ADLAR = ("Opus", "Sonnet", "Haiku", "Fable", "claude-opus", "claude-sonnet")
for metin in (GIRDI, ISTEM):
    for y in YASAK_ADLAR:
        assert y not in metin, y
for y in ("IS-LISTESI-KAYIT", "kb2-istem", "kb2-kararlar", "kb2b-istem", "kb2c-istem", "p1-istem", "h1-istem", "mmi-istem", "BM-253-EFOR-P2"):
    assert y not in ISTEM, y
assert "BM-253-EFOR-P2" not in GIRDI

open(f"{DEVAM}/{AD}-girdi.md", "w", encoding="utf-8").write(GIRDI)
open(f"{DEVAM}/{AD}-istem.txt", "w", encoding="utf-8").write(ISTEM)
print(f"{DEVAM}/{AD}-girdi.md", len(GIRDI))
print(f"{DEVAM}/{AD}-istem.txt", len(ISTEM))
