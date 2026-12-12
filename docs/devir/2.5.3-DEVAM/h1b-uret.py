# 2.5.3 H1b küçük düzeltme turu (D BM-253-DKH1-R (7) + S-H1DK2-1 = A — D BM-253-SORU-2) — girdi + görev metni üreticisi (12.12.2026).
# Kapsam (TEK tur — ÖZ ELEŞTİRİ (1)): H1-DK-1 (banka meta önbelleği ayar kaydında / sıfırlamada boşalmıyor), S-H1DK2-1 = A'nın program kısmı
# (Gerçekleştir formunda planın hesabı yazıyla), H1-DK-3 (210-temel test süzgeci). Kaynak metinler AYNEN, çapayla ve sayı denetimiyle alınır.
# Kullanım (depo kökünden): python3 -I docs/devir/2.5.3-DEVAM/h1b-uret.py  → docs/devir/2.5.3-DEVAM/h1b-girdi.md, h1b-istem.txt
import os, subprocess
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "ortak.py"), encoding="utf-8").read())

AD = "h1b"
TABAN_H1B = "t253-d3e"
TABAN_NE = "2.5.2 + Dalga 0 + DZ1 + H1 + KB-2 + sürücü bakımı 9 — 2.5.3 sınama ağacı (H1 bu ağaçta; H1'in yeni e2e senaryosu CI listesinde)"
DKH1 = "def644fac"   # dar kontrol H1'in yedek dalı ucu (rapor + kanıt betikleri)


def satirlar(yol):
    return open(yol, encoding="utf-8").read().split("\n")


def bir_satir(yol, bas):
    bul = [s for s in satirlar(yol) if s.startswith(bas)]
    assert len(bul) == 1, (yol, bas, len(bul))
    return bul[0]


def aralik(yol, a, b, ilk_bas, son_bas=None):
    L = satirlar(yol)
    assert L[a - 1].startswith(ilk_bas), (yol, a, L[a - 1][:80])
    if son_bas is not None:
        assert L[b - 1].startswith(son_bas), (yol, b, L[b - 1][:80])
    return "\n".join(L[a - 1:b])


def git_show(nesne):
    return subprocess.run(["git", "-C", ANA, "show", nesne], capture_output=True, text=True, check=True).stdout


def bolum_metin(metin, bas, bitis_bas):
    L = metin.split("\n")
    i = [k for k, s in enumerate(L) if s.startswith(bas)]
    assert len(i) == 1, (bas, len(i))
    i = i[0]
    j = next(k for k in range(i + 1, len(L)) if L[k].startswith(bitis_bas))
    return "\n".join(L[i:j]).rstrip()


L253 = "docs/devir/2.5.3-IS-LISTESI.md"
C0 = aralik(PLAN, 182, 190, "")
CAKISMA = aralik(PLAN, 347, 360, "### Çakışma tablosu", "| kâhin dizinleri")

DKR = git_show(DKH1 + ":docs/devir/2.5.3-DEVAM/dk-h1-rapor.md")
DK1 = bolum_metin(DKR, "### H1-DK-1 — ORTA", "### H1-DK-2")
DK2 = bolum_metin(DKR, "### H1-DK-2 — ORTA", "### H1-DK-3")
DK3 = bolum_metin(DKR, "### H1-DK-3 — DÜŞÜK", "### H1-DK-4")
assert "saveSettings" in DK1 and "resetSettings" in DK1 and "planRunForm" in DK2 and "select[name=\"gl\"]" in DK3

DKH1_R = bir_satir(L253, "- BM-253-DKH1-R (")
SORU2 = bir_satir(L253, "- BM-253-SORU-2 (")
SH1DK2 = bir_satir(L253, "- S-H1DK2-1 (")
H1_0 = bir_satir(L253, "- BM-253-H1-0 (")
SMMIH1 = bir_satir(L253, "- S-MMI-H1 (")
assert 'önerini uygula' in SORU2 and 'YANITLANDI' in SH1DK2

H1IST = open(os.path.join(DEVAM, "h1-istem.txt"), encoding="utf-8").read()
H1_MADDE = bolum_metin(H1IST, "## Maddeler (yalnız bunlar)", "## YAPILMAZ (dar kapsam)")
H1_MADDE = H1_MADDE.replace("## Maddeler (yalnız bunlar)", "### H1'in maddeleri (h1-istem.txt — AYNEN; KORUNUR)", 1)
assert H1_MADDE.startswith("### H1'in maddeleri")

GIRDI = "\n".join([
    f"# H1b — banka önbelleği (H1-DK-1) + Gerçekleştir'de planın hesabı (S-H1DK2-1 = A) + 210-temel süzgeci (H1-DK-3) — GİRDİ (AYNEN; üretici {DEVAM}/h1b-uret.py)", "",
    f"## 1. Planın ortak kuralları (C.0) — {PLAN} satır 182–190", "", C0, "",
    f"## 2. Dar kontrol H1'in bulguları — `git show {DKH1}:docs/devir/2.5.3-DEVAM/dk-h1-rapor.md` (AYNEN; H1-DK-4 d3e'de kapandı)", "",
    DK1, "", DK2, "", DK3, "",
    f"## 3. Ana oturumun kayıtları — {L253} (AYNEN)", "",
    "### Dar kontrolün okunması, yeniden üretim ve baş mimar kararları (senin kapsamın: (7))", DKH1_R, "",
    "### Soru ve kullanıcının yanıtı (S-H1DK2-1 = A — senin dayanağın)", SH1DK2, "", SORU2, "",
    "### Eski kayıtlar kararı (S-MMI-H1 = A — eski kayıtlar ve plan yükleri DEĞİŞMEZ)", SMMIH1, "",
    "### H1 paketinin kararı (H1'in kapsamı)", H1_0, "",
    "## 4. H1'in kuralları — bu turda BOZULMAZ", "", H1_MADDE, "",
    f"## 5. Çakışma tablosu — {PLAN} satır 347–360 (bilgi için; başka paketin dosyasına dokunma)", "", CAKISMA, "",
])

ONAY = ('Kullanıcı 2.5.3 planını 12.12.2026\'da onayladı (AYNEN: "2.5.3 planını onaylıyorum, tek isteğim mümkünse tüm ajanlarla önce düzeltme işlerini '
        'başlatman, bir birini bekleyen iş yoksa. ajan kapsamlarını özeleştirine uygun başlat"). S-H1DK2-1 = A kullanıcı kararıdır (12.12.2026, D BM-253-SORU-2, '
        'AYNEN: "önerini uygula"). Bu tur baş mimar kararıyla (D BM-253-DKH1-R (7)) TEK turdur: bulgu başına tur açılmaz.')

GOREV = f"""# Görev: H1b — banka önbelleği (H1-DK-1) + Gerçekleştir formunda planın hesabı (S-H1DK2-1 = A) + 210-temel test süzgeci (H1-DK-3) (2.5.3; ajan adı: h1b)
Sen DestekOfis'in 2.5.3 sürümünde H1b küçük düzeltme turunu yapan düzeltme ajanısın (deftere giden hesap — kural DEĞİŞMEZ; ekran yolu kurala uydurulur). {ONAY}

## Hatalar ve karar (girdi §2–§3 — ana oturum H1-DK-1 ve H1-DK-2'yi yeniden üretti)
1. H1-DK-1 (ORTA): Banka Ayarları → Hesap Eşlemeleri'nde Diğer Gider / Diğer Gelir varsayılanı değiştirilip kaydedilince AYNI SEKMEDE açılan + Diğer İşlem
   (ve aynı kullanıcının ÖBÜR sekmesi) eski varsayılanı kurar; kayıt deftere o hesapla gider. Kök neden (girdi §2): istemcideki banka meta önbelleği ayar
   kaydında ve sıfırlamada boşaltılmıyor; canlı ayar bildirimi değişikliği yapan kullanıcının kendisine gitmiyor. v2.5.2'de de var (gerileme değil).
2. S-H1DK2-1 = A (kullanıcı kararı): 2.5.2'den kalan aylık planlı 'Diğer Gider' işlemleri DEĞİŞMEZ; Gerçekleştir formunda planın hesabı YAZIYLA görünür.
3. H1-DK-3 (DÜŞÜK, test düzeni): `senaryo-banka-210-temel` adım 4'teki gevşetme seçilmemiş seçenekleri BÜTÜN açılır listelerden siliyor; hesap kutusuyla
   sınırlanmalı.

## Maddeler (yalnız bunlar)
1. ÖNBELLEK (H1-DK-1): Banka Ayarları kaydı ve ayarların sıfırlanması BAŞARIYLA dönünce banka meta önbelleği (ve aynı ayardan beslenen öbür istemci
   önbellekleri — `git grep` ile çıkar) boşalır; aynı sekmede SAYFA YENİLENMEDEN açılan + Diğer İşlem ve + Planlı İşlem formu AYARDAKİ varsayılanı kurar
   (Gelir ve Gider kutusu ikisi de). Aynı kullanıcının ÖBÜR sekmesi: ayar başka sekmede değişmişse form açılırken ayardaki değer gelir — yolu sen seç (form
   açılırken meta tazelenir ya da canlı bildirim kendi kullanıcının öbür sekmelerinde de önbelleği boşaltır), ama SUNUCUYA DOKUNMADAN; yalnız sunucu
   değişikliğiyle çözülebiliyorsa DUR — 'BAŞ MİMAR KARARI GEREKİYOR'. Form açılışına istek eklersen sayısını ve yükünü rapora yaz (ana oturum büyük veride
   önce / sonra ölçer — ders 53). Komşu (girdi §2 H1-DK-1 son cümlesi): Masraf / Faiz formunun Gelişmiş notundaki hesap da aynı önbellekten — düzeltmeden
   sonra güncel hesabı göstermeli (testle göster).
2. GERÇEKLEŞTİR'DE HESAP (S-H1DK2-1 = A): Planlı İşlemler → Gerçekleştir formunda, planın kayıtlı yükünde hesap varsa (Diğer Gelir / Diğer Gider; hesap
   taşıyan öbür plan türleri varsa onlar da — `git grep` ile çıkar, listesini rapora yaz) planın hesabı formun girişinde 'Hesap: <kod> · <hesap planındaki
   adı>' biçiminde YAZIYLA görünür (düzenlenemez; açılır kutu değil). Plan yükü, gerçekleşen kaydın hesabı ve sunucu DEĞİŞMEZ (göç YOK): 653 taşıyan plan
   Gerçekleştir'de 'Hesap: 653 · Komisyon Giderleri' gösterir ve defter B 653 yazar (kullanıcı yanlışsa planı Sil + yeniden planlar — S-H1DK2-1 A'nın sözü).
   Hesap taşımayan türlerin Gerçekleştir formunda bu satır GÖRÜNMEZ. Etiket yazım düzenine uyar (her sözcüğün ilk harfi büyük).
3. TEST SÜZGECİ (H1-DK-3): `test/e2e/senaryo-banka-210-temel.mjs` adım 4'te seçilmemiş seçeneklerin silinmesi YALNIZ hesap kutusuyla sınırlanır (girdi §2
   H1-DK-3'ün en küçük düzeltmesi); İşlem Türü ve öbür açılır listelerin seçenekleri yine sayılır, adımın amacı (Standart pakette ertelenen adlar formda
   görünmez) aynen korunur. Testin dişi (ders 7): İşlem Türü listesine ertelenen bir adın (ör. 'Avans') eklendiği bir KOPYADA dar süzgeçli adım kırmızı,
   eski geniş süzgeçli adım yeşil — iki koşunun iletisi rapora.

## YAPILMAZ (dar kapsam)
Sunucu (`server/**`), plan yüklerinin ya da eski kayıtların göçü (S-MMI-H1 = A, S-H1DK2-1 = A), hesap listeleri ve varsayılanları, Banka Ayarları'nın
alanları, H1'in maddeleri (girdi §4 — AYNEN korunur; bozulursa o senin hatandır), sürüm notu ve kılavuz (cümleleri ana oturum yazar; önerin rapora).
Bunlardan biri gerekirse DUR, raporda 'BAŞ MİMAR KARARI GEREKİYOR'.

## Alan
`client/assets/hof-bank.js` (ve gerekiyorsa aynı formun stil dosyası); önbelleği boşaltan satır başka bir istemci dosyasındaysa o dosya (`git grep` ile;
rapora gerekçesiyle); `test/e2e/senaryo-banka-210-temel.mjs`, `test/e2e/senaryo-banka-h1-253.mjs` (yeni adımlar TERCİHEN buraya — CI listesinde) ve
beklentisi değişen öbür testler. YASAK: `server/**`, `test/bagimsiz/**`, `tools/**`, `.github/**`, `package.json`, göçler, `client/assets/hof-tax.js`
(başka paketin alanı — girdi §5).

## Kabul (kâhin — ders 5 / 40: beklenen kural metninden, programdan değil)
Her adımda deftere giden hesap VERİ TABANINDAN okunur (banka hareketinin gider / gelir satırı) ve kayıt isteğinin gövdesiyle birlikte rapora yazılır:
(a) Ayarlar → Diğer Gider 770, Diğer Gelir 642 → kaydet → SAYFA YENİLENMEDEN + Diğer İşlem: Gelir kutusu 642; tür Diğer Gider → 770; Kaydet → defter 770
(önbellek daha önce DOLMUŞ olmalı: ayardan önce form bir kez açılıp kapatılır — yoksa adım hatayı göremez; ders 59).
(b) Aynı veride ayarlar sıfırlanır → yenilemeden + Diğer İşlem: Gelir 649 / Gider 659 (sıfırlanmış ayarın değerleri).
(c) Aynı kullanıcı İKİ sekme (aynı tarayıcı bağlamında iki sayfa): sekme 1'de form bir kez açılır; sekme 2'de Diğer Gider 770 kaydedilir; sekme 1'de
yenilemeden + Diğer İşlem → Diğer Gider 770, defter 770.
(d) + Planlı İşlem formunda (a)'nın aynısı → Planla → Gerçekleştir → defter 770 ve Gerçekleştir formunda 'Hesap: 770 · <adı>'.
(e) Masraf / Faiz formunun Gelişmiş notu: ayar değişince yenilemeden güncel hesap.
(f) Planın hesabı: ekrandan 653 elle seçilerek kurulmuş aylık Diğer Gider planı (bilinçli 653 — S-MMI-H1'e göre ayırt edilemez) → Gerçekleştir formunda
'Hesap: 653 · Komisyon Giderleri', defter B 653, sonraki dönemin planı yine 653; 659'lu Diğer Gider planında 'Hesap: 659 · <adı>', defter 659; ayar 649
iken elle 642 seçilerek kurulmuş Diğer Gelir planında 'Hesap: 642 · <adı>', defter 642; hesap taşımayan bir tür planında satır YOK.
(g) ESKİ SÜRÜMÜN GERÇEK VERİSİ (ders 17; bir kez, kanıt için — kalıcı teste girmez): v2.5.2'nin GERÇEK koduyla (`t253-taban`; AYRI kopya — `git worktree add
--detach`) ekrandan kaydedilmiş aylık Diğer Gider planı (yük 653) yeni kodla açılınca (f)'deki gibi görünür ve yazar. Dar kontrolün betiği yol gösterir:
`git show {DKH1}:docs/kanit/2026-12-12/dk-h1/eski-veri.mjs` (FAZ=1 eski kodla veri, FAZ=2 kopyayla yeni kod) — kendi klasörüne al, gerekeni uyarla.
Ders 59 TABLOSU: önbelleği yalnız sayfa yenilemede boşaltan, yalnız Gider kutusunu tazeleyen, yalnız aynı sekmeyi düzelten, Gerçekleştir'de ayardaki
varsayılanı (planın hesabı yerine) gösteren, 659'u sabit yazan yanlış kodların her biri en az bir adımda kırmızı — satır satır yazılı yanıt.
ESKİ KOD KIRMIZISI: aynı senaryolar eski kopyada ({TABAN_H1B}; AYRI kopya) (a)'da Gider 659 / defter 659 ile ve (f)'de hesap satırı yok ile BEKLENEN NEDENLE
kırmızı (iletisi okunur — ders 38).
GÖRÜNÜM (ders 57): Gerçekleştir formundaki hesap satırı komşu satırla (planın özeti) yazı ailesi / punto / renk bakımından karşılaştırılır; masaüstü ve 390 px
ekran görüntüleri ÖNCE / SONRA alınır ve BAKILIR; e2e'de hesaplanmış stil denetimi. Klavye (ders 12): (a)'da tür değişikliği klavyeyle de.

## Etkilenen mevcut testler
`test/e2e/senaryo-banka-h1-253.mjs`, `test/e2e/senaryo-banka-210-temel.mjs`, `test/e2e/senaryo-banka-210.mjs` ve banka formunu / Planlı İşlem'i / Banka
Ayarları'nı süren öteki e2e / birim testleri (`git grep` ile çıkar): beklentisi değişen her senaryoyu güncelle ve KENDİN KOŞ (ders 28 — yalnız değişen
senaryolar; uçtan uca yığını ana oturumun). Yeni e2e dosyası açarsan ci.yml'ye EKLEME — raporda 'CI listesine eklenecek'.

## Kılavuz ve sürüm notu
Kılavuza ve sürüm notuna DOKUNMA; Gerçekleştir formundaki hesap satırı için kısa 'nasıl yapılır' cümlesi ve S-MMI-H1 sürüm notu cümlesine eklenecek
'planlı işlemler' eki için öneri metnini rapora yaz.
"""


def yaz():
    os.makedirs(DEVAM, exist_ok=True)
    g = os.path.join(DEVAM, f"{AD}-girdi.md")
    open(g, "w", encoding="utf-8").write(GIRDI + "\n")
    metin = "\n\n".join([GOREV.rstrip(), hazirlik(AD, kod=True, taban=TABAN_H1B, taban_ne=TABAN_NE), KURALLAR_KULLANICI,
                         kurallar(AD, kod=True, taban=TABAN_H1B, ana_yanit_dk=90), rapor(True)])
    i = os.path.join(DEVAM, f"{AD}-istem.txt")
    open(i, "w", encoding="utf-8").write(metin + "\n")
    for yol in (g, i):
        t = open(yol, encoding="utf-8").read()
        for y in ("Opus", "Sonnet", "Haiku", "Fable", "claude-opus", "claude-sonnet", "opus 5", "xhıgh"):
            assert y not in t, (yol, y)
    t = open(i, encoding="utf-8").read()
    for y in ("mmi-istem", "mmi-girdi", "kb1-rapor", "kb1b-", "kb2b-", "p1-istem", "p2-istem", "IS-LISTESI-KAYIT", "dkh1-uret", "dk-h1-istem"):
        assert y not in t, (i, y)
    return (g, len(GIRDI)), (i, len(metin))


if __name__ == "__main__":
    for yol, boy in yaz():
        print(yol, boy)
