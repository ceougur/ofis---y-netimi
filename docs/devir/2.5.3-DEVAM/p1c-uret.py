# 2.5.3 P1c — P1b'nin kalanı: kapsayan Mevcut Borç kartı (KS41-2 = B, KS42-1 = A, KS42-2 = A, KS42-4 = A, KS43-1 = A), iade iptali (KS43-2 = A, KS44-1 = A), B 259 devirli kart.
# Kaynak metinler AYNEN, çapayla ve sayı denetimiyle alınır. P1b2 raporu P1b2'nin yedek dalı commit'inden (86df2821a), kâhin raporları KB-1e commit'inden okunur.
# Kullanım (depo kökünden): python3 -I docs/devir/2.5.3-DEVAM/p1c-uret.py  → docs/devir/2.5.3-DEVAM/p1c-girdi.md, p1c-istem.txt
# Ön koşul: docs/devir/2.5.3-DEVAM/p1c-yapim.md (ana oturumun P1c tabanındaki yapım listesinden P1c'ye ayırdığı kayıtlar) var.
import os, re, subprocess
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "ortak.py"), encoding="utf-8").read())

AD = "p1c"
TABAN_P = "t253-p1c-taban"
TABAN_NE = "t253-p1b2 (P1b2'nin yedek dalı ucu 86df2821a: çalışma dalı c030d1351 + KB-1b…e + P1 + P1b2'nin KS41-1 / KS41-3 / KS41-5 / KS42-3, kf, WhatsApp {Son Ödeme}) + BİLİNEN'den KS41-3 ile kâhine eşitlenen 6 kayıt çıktı + yapım aşaması listesi yeniden üretildi"
P1_UC = "d1a8a0c15"
P1B2_UC = "86df2821a"
KB1E_UC = "064532442"
TASLAK = "docs/kanit/2026-12-17/p1b2-ks41-2-kapsayan-kart-taslak.patch"
L253 = "docs/devir/2.5.3-IS-LISTESI.md"
YAPIM = f"{DEVAM}/p1c-yapim.md"
assert os.path.exists(YAPIM), YAPIM

L = open(L253, encoding="utf-8").read().split("\n")
def tek(bas, *icerir):
    s = [x for x in L if x.startswith(bas)]
    assert len(s) == 1, (bas, len(s))
    for k in icerir:
        assert k in s[0], (bas, k)
    return s[0]
def bolum_metin(metin, bas, bitis_bas):
    M = metin.split("\n")
    i = [k for k, s in enumerate(M) if s.startswith(bas)]
    assert len(i) == 1, (bas, len(i))
    i = i[0]
    j = next(k for k in range(i + 1, len(M)) if M[k].startswith(bitis_bas))
    return "\n".join(M[i:j]).rstrip()
def goster(uc, yol):
    return subprocess.run(["git", "show", f"{uc}:{yol}"], capture_output=True, text=True, check=True).stdout

KS41 = tek("- KS41-1…5 (", "KS41-2", "KS41-5")
SORU1 = tek("- BM-253-SORU-1 (", "KS41-1 = B", "KS41-2 = B", "KS41-3 = A", "KS41-4 = A", "KS41-5 = A")
SORU5 = tek("- BM-253-SORU-5 (", "KS42-1 = A", "KS42-4 = A")
SORU7 = tek("- BM-253-SORU-7 (", "KS43-1 = A", "KS43-2 = A")
SORU9 = tek("- BM-253-SORU-9 (", "KS44-1 = A")
SORU4 = tek("- BM-253-SORU-4 (", "S-P1-GOC-1 = B")
P1R = tek("- BM-253-P1-R (", "B 259")
P1B2R = tek("- BM-253-P1B2-R (", "KB-1f", "P1c", "S-P1B2-1")
P1B2YK = tek("- BM-253-P1B2-YK (", "32/32")
SP1B21 = tek("- S-P1B2-1 (", "A (ÖNERİ")

P1_RAPOR = goster(P1_UC, f"{DEVAM}/p1-rapor.md")
P1_BM = bolum_metin(P1_RAPOR, "## 11. BAŞ MİMAR KARARI GEREKİYOR", "## 12. SONRAKİ SÜRÜME")
R = goster(P1B2_UC, f"{DEVAM}/p1b2-rapor.md")
R_DAV = bolum_metin(R, "## 1. Davranış değişiklikleri", "## 2. Değişen dosyalar")
R_DOS = bolum_metin(R, "## 2. Değişen dosyalar", "## 3. Madde tablosu")
R_MAD = bolum_metin(R, "## 3. Madde tablosu", "## 4. Kırmızı / yeşil")
R_BM = bolum_metin(R, "## 9. BAŞ MİMAR KARARI GEREKİYOR", "## 10. KULLANICIYA SORULMALI")
R_DM = bolum_metin(R, "## 11. DOĞRULANMADI", "## 12. SONRAKİ SÜRÜME")
assert "KS41-2" in R_BM and "shrinkPlan" in R_BM, "P1b2 raporu §9 beklenen içerikte değil"
goster(P1B2_UC, TASLAK)  # yama tabanda var mı (yoksa durur)

KB = {}
for k in ("kb1b", "kb1c", "kb1d", "kb1e"):
    KB[k] = bolum_metin(goster(KB1E_UC, f"{DEVAM}/{k}-rapor.md"), "## SÜRÜCÜ İÇİN", "## SUS'tan")
YAPIM_METIN = open(YAPIM, encoding="utf-8").read().strip()

GIRDI = "\n".join([
    f"# P1c — GİRDİ (AYNEN; üretici {DEVAM}/p1c-uret.py)", "",
    f"## 1. Kullanıcı kararları — para / kapama kuralları (ders 43; YANITLANDI; {L253} AYNEN — senin dayanağın)", "",
    KS41, "", SORU1, "", SORU5, "", SORU7, "", SORU9, "", SORU4, "",
    f"## 2. P1b2'nin sonucu ve ana oturum kararları ({L253} AYNEN)", "", P1B2R, "", P1B2YK, "", SP1B21, "",
    f"## 3. P1b2 raporundan (yedek dalı commit {P1B2_UC}; AYNEN) — yapılanlar, değişen dosyalar, madde tablosu, taslağın neden geri alındığı, doğrulanmayanlar", "",
    R_DAV, "", R_DOS, "", R_MAD, "", R_BM, "", R_DM, "",
    f"## 4. B 259'un devirli kartı ({L253} AYNEN; P1 raporu {P1_UC} §11 AYNEN)", "", P1R, "", P1_BM, "",
    "## 5. Cari kâhini bakımlarının 'SÜRÜCÜ İÇİN' bölümleri (kâhinin karar okuması — MODEL KODU DEĞİL; AYNEN)", "",
    "### KB-1b (bakım 42)", "", KB["kb1b"], "", "### KB-1c (bakım 43)", "", KB["kb1c"], "",
    "### KB-1d (bakım 44)", "", KB["kb1d"], "", "### KB-1e (bakım 45)", "", KB["kb1e"], "",
    f"## 6. Kâhin ↔ program farkları — P1c tabanındaki yapım aşaması listesinden P1c'ye ayrılan kayıtlar (ana oturum; {YAPIM}, AYNEN)", "", YAPIM_METIN, "",
])
open(os.path.join(DEVAM, f"{AD}-girdi.md"), "w", encoding="utf-8").write(GIRDI)

GOREV = f"""# Görev: P1c — P1b'nin kalanı: kapsayan Mevcut Borç kartı, iade iptali, B 259 devirli kart (2.5.3; ajan adı: p1c; PARA ÇEKİRDEĞİ)
Sen DestekOfis'in 2.5.3 sürümünde P1c paketini yapan düzeltme ajanısın. Şu an başka ajan çalışmıyor. Önceki ajan (P1b2) kullanıcının KS41–KS44 yanıtlarının bir kısmını kodladı (girdi §3; ana oturum yeniden koştu — girdi §2); kapsayan Mevcut Borç kartı (KS41-2 / KS42-1 / KS42-2 ve onlara bağlı KS42-4 / KS43-1 hâlleri) ile iade iptalini (KS43-2 / KS44-1) bitiremedi. Bir taslak yazdı, üç sayı tutmadığı için geri aldı (girdi §3 '9. BAŞ MİMAR KARARI GEREKİYOR'). Senin işin kalan kâhin ↔ program farklarını (girdi §6) PROGRAMDA kapatmak. ÖZ ELEŞTİRİ (kullanıcı 10.12.2026): TEK tur; kapsam dışına taşma, yeniden yapılandırma, yardımcı birleştirme YOK.

## Maddeler (her biri raporda madde tablosunda; sıra = öncelik)
1. ÇEKİRDEK (ANA YANIT) — KAPSAYAN MEVCUT BORÇ KARTI: KS41-2 = B, KS42-1 = A, KS42-2 = A; kilit kalkınca KS42-4 = A (kart iade KAYDINA göre küçülür — ödenmiş tutarın altına inmesi gerekiyorsa da); 'Fazlasını Avans Yaz'lı kartta KS43-1 = A (girdi §1 AYNEN). BAŞLANGIÇ: taslak yama `{TASLAK}` (tabanda; `git apply` ile), sonra taslağın tutmayan üç noktası (girdi §3 §9: kilit kalkınca kart 900 / kâhin 600; Tahsil Edilen 600 / kâhin 700; k43-02 A2 iade belgesi açığı 100). Kartı ödenmişin altına küçültmeye `shrinkPlan` izin vermiyorsa: önce bu sınırın NEDEN konduğunu koddan ve testlerden oku; kaldırmak başka bir yolun sayısını değiştiriyorsa DUR → 'BAŞ MİMAR KARARI GEREKİYOR' (değişen yolların listesi + örnek sayılar); değiştirmiyorsa yalnız bu sınıfta (iade kaydına göre küçülen kendi kartı) gevşet ve komşu testlerle göster.
2. İADE İPTALİ — KS43-2 = A, KS44-1 = A (girdi §1 AYNEN; girdi §6'daki k44-01 / k45-01 kayıtları).
3. B 259 DEVİRLİ KART (girdi §4): Cari Listesi / kart listesinde kartın kendi kalanı devirli kartta da devirsiz kuralla. ÖNCE testle yeniden üret (devirli + devirsiz eş, aynı işlemler); üretilemezse DOĞRULANMADI yaz, kod yazma.
DOKUNMA: (a) cari kâhininin d78 senaryosundaki farklar (girdi §2 karar (1): kâhin bakımı KB-1f'e) — program 408'de KALIR; (b) kilit geri alınıp yeniden ileri alınma ara durumu (S-P1B2-1 kullanıcıda): programın bugünkü davranışı DEĞİŞMEZ; (c) P1b2'nin kodladığı dallar (KS41-1 / KS41-3 / KS41-5 / KS42-3, kf, WhatsApp) ve testleri — değişirse önce → sonra yaz ve DUR.

## Ortak ilkeler (DEĞİŞMEZ)
- Her dal için ÖNCE kalıcı test hücresi (girdi §1'in örnek sayılarıyla; kâhinin değeri girdi §6'daki 'kâhin' sütunu — kuruş, 100 = 1,00 TL) yazılır ve TABANDA ({TABAN_P}) BEKLENEN NEDENLE kırmızı görülür; sonra düzeltme. Girdi §6'daki HER kayıt bir teste bağlanır (senaryo adı + anahtar test adında ya da yorumunda); kapanmayan kayıt raporda nedeniyle.
- DEVİRSİZ dosyada KS dallarının DIŞINDA davranış değişmez; devirli dosya devirsiz eşiyle aynı görünür ve aynı kapanır (F-4 = A; borç sırası ailesinin BİLİNEN SINIR'ları — P01 / M45 / D02 — ve testteki BİLİNEN FARK listesi DEĞİŞMEZ; değişirse önce → sonra yaz ve DUR).
- KS41-2 / KS42-1 ret iletisi açık Türkçe cümle (ne oldu, kartın görünen Kalan'ı, ne yapmalı); iç kod / İngilizce yok. Ekranda yeni düğme / alan YOK.
- Kilit / iade kaydı (P1'in kesim kaydı) kuralları AYNEN: S-FARK251-1 = B; S-P1-GOC-1 = B (göç 68 değişmez — girdi §1).
- Muhasebe fişi DEĞİŞMEZ; bir dal fişi değiştirmeyi gerektirirse DUR → 'BAŞ MİMAR KARARI GEREKİYOR'.

## Kabul
- Girdi §6'daki HER kayıt için test hücresi tabanda kırmızı (nedeni okunmuş) → yeni kodda yeşil, iki TZ. Ana oturum kâhin ↔ program koşusunda bu kayıtların kapanmasını görecek.
- `test/p1b-iade-taksit-253.test.mjs`, `test/kf-guncel-kilit-253.test.mjs`, `test/p1-*.test.mjs`, `test/p0-kilit-artimli-253.test.mjs`, `test/devir-p345e-matris-253.test.mjs`, `test/devir-p4a-yaslandirma-253.test.mjs`, değişen alanın testleri (`git grep -l` ile: plans / invoices / obligation-queue / obligation-input / accounts yolları) iki TZ yeşil; 30 dakikayı aşan koşuyu parçala.
- MUTANTLAR (en az 5, her biri en az bir hücrede kırmızı): KS41-2 sınırını kartın Toplam'ına geri çevir; KS42-1'de sınırı görünen Kalan'a çevir; KS42-4'te küçülmeyi ödenmişte durdur; KS43-1'de Tahsil Edilen'i karttan alınanın tamamı yap; KS44-1'de iade iptalinde avansı karta döndürme. Yaşayan mutant = eksik hücre → hücre ekle; eşdeğerse gerekçe.
- HIZ: sıcak yolda (cari kartı, Cari Listesi, kart listesi, kuyruk) yeni toplu okuma / döngü yok; eklediğin her okuma raporda (ana oturum ABBA ölçer — ders 53).

## Alan
`server/routes/plans.mjs`, `server/routes/invoices.mjs`, `server/routes/accounts.mjs`, `server/lib/obligation-queue.mjs`, `server/lib/obligation-input.mjs`, test dosyaları. Öbür üretim dosyaları YASAK (`receivable-aging.mjs`, `devir/**`, `period.mjs`, `general-ledger.mjs`, `migrations.mjs`, `held-replay.mjs`, `whatsapp.mjs`, `client/**`, `tools/**`, `.github/**`, `test/bagimsiz/**`) — gerekiyorsa DUR → 'BAŞ MİMAR KARARI GEREKİYOR'. PARA ÇEKİRDEĞİ → komşular (bütün mutabakat ve güvenilirlik testleri — ders 60), kâhin ↔ program, tam test, hız ve ekran yürüyüşü ANA OTURUMCA; sen komşu listesini `git grep` ile çıkarıp rapora yaz.

## Süre
Senin payın ~3 saat, 4 saati aşma. ANA YANIT = madde 1'in hücreleri + tabanda kırmızı tablosu + düzeltme + hücreler yeşil (iki TZ); madde 2, madde 3 ve mutantlar ANA YANIT'tan sonra. Dar kontrol P1 + P1b2 + P1c farkını BİRLİKTE görecek.
"""

metin = "\n\n".join([GOREV.rstrip(), DEVIR_NEDEN, hazirlik(AD, taban=TABAN_P, taban_ne=TABAN_NE), KURALLAR_KULLANICI,
                      kurallar(AD, taban=TABAN_P, ana_yanit_dk=90), rapor(True)])
yol2 = os.path.join(DEVAM, f"{AD}-istem.txt")
open(yol2, "w", encoding="utf-8").write(metin + "\n")
print(os.path.join(DEVAM, f"{AD}-girdi.md"), len(GIRDI), yol2, len(metin))
