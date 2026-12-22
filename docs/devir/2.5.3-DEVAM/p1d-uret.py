# 2.5.3 P1d — P1c'nin kâhinin yakaladığı gerilemesi (KS42-4 = A: kilit kalkınca kart iade KAYDINA göre küçülür) + S-P1C-1 = B (kilit yeniden alınınca kart ilk kilitteki hâline döner).
# Kaynak metinler AYNEN, çapayla ve sayı denetimiyle alınır. P1c raporu P1c'nin yedek dalı commit'inden (dcbf3dc44) okunur.
# Kullanım (depo kökünden): python3 -I docs/devir/2.5.3-DEVAM/p1d-uret.py  → docs/devir/2.5.3-DEVAM/p1d-girdi.md, p1d-istem.txt
# Ön koşul: docs/devir/2.5.3-DEVAM/p1d-yapim.md (ana oturumun P1d tabanındaki yapım listesinden P1d'ye ayırdığı kayıtlar) var.
import os, subprocess
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "ortak.py"), encoding="utf-8").read())

AD = "p1d"
TABAN_P = "t253-p1d-taban"
TABAN_NE = "t253-p1c-b (P1c'nin yedek dalı ucu dcbf3dc44: P1 + P1b2 + P1c — kapsayan Mevcut Borç kartı, iade iptali, B 259) + BİLİNEN'den 13 kayıt çıktı + yapım aşaması listesi yeniden üretildi (11 kayıt; P1d 3)"
P1C_UC = "dcbf3dc44"
L253 = "docs/devir/2.5.3-IS-LISTESI.md"
YAPIM = f"{DEVAM}/p1d-yapim.md"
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

SORU5 = tek("- BM-253-SORU-5 (", "KS42-4 = A")
SP1C1 = tek("- S-P1C-1 (SORULDU", "küçülmüş kalır")
SORUP1C = tek("- BM-253-SORU-P1C (", "S-P1C-1 = B", "S-P1B2-2 = A")
P1CR = tek("- BM-253-P1C-R (", "15c963f36")
P1CYK = tek("- BM-253-P1C-YK (", "797/797")
P1CYK2 = tek("- BM-253-P1C-YK2 (", "k40-10", "130/130")

R = goster(P1C_UC, f"{DEVAM}/p1c-rapor.md")
R_MAD = bolum_metin(R, "## 1. Madde tablosu", "## 2. Taban kırmızısı")
R_DAV = bolum_metin(R, "## 4. Değişen gözlenebilir davranış", "## 5. Değişen dosyalar")
R_DOS = bolum_metin(R, "## 5. Değişen dosyalar", "## 6. B 259")
R_HIZ = bolum_metin(R, "## 9. HIZ", "## 10. KULLANICIYA SORULMALI")
R_BM = bolum_metin(R, "## 11. BAŞ MİMAR KARARI GEREKİYOR", "## 12. SONRAKİ SÜRÜME")
R_KOM = bolum_metin(R, "## 14b. KOMŞU LİSTESİ", "## 15. CI listesine")
YAPIM_METIN = open(YAPIM, encoding="utf-8").read().strip()

GIRDI = "\n".join([
    "# P1d girdisi (ana oturum üretti; metinler AYNEN)", "",
    f"## 1. Kullanıcı kararları — para / kapama kuralları (ders 43; YANITLANDI; {L253} AYNEN — senin dayanağın)", "",
    SORU5, "", SP1C1, "", SORUP1C, "",
    f"## 2. P1c'nin sonucu ve ana oturumun yeniden koşusu ({L253} AYNEN)", "", P1CR, "", P1CYK, "", P1CYK2, "",
    f"## 3. P1c raporundan (yedek dalı commit {P1C_UC}; AYNEN) — madde tablosu, davranış, dosyalar, hız, baş mimar kararları, komşu listesi", "",
    R_MAD, "", R_DAV, "", R_DOS, "", R_HIZ, "", R_BM, "", R_KOM, "",
    f"## 4. Kâhin ↔ program farkları — P1d tabanındaki yapım aşaması listesinden P1d'ye ayrılan kayıtlar (ana oturum; {YAPIM}, AYNEN)", "", YAPIM_METIN, "",
    f"## 5. Önceki kararların ve kâhin okumasının tamamı: {DEVAM}/p1c-girdi.md (§1 KS41–KS44 kararları, §5 KB-1b…e 'SÜRÜCÜ İÇİN' bölümleri) — oku.", "",
])
open(os.path.join(DEVAM, f"{AD}-girdi.md"), "w", encoding="utf-8").write(GIRDI)

GOREV = f"""# Görev: P1d — P1c'nin gerilemesi (KS42-4 = A) ve S-P1C-1 = B (2.5.3; ajan adı: p1d; PARA ÇEKİRDEĞİ)
Sen DestekOfis'in 2.5.3 sürümünde P1d paketini yapan düzeltme ajanısın. Şu an başka ajan çalışmıyor. Önceki ajan (P1c) kapsayan Mevcut Borç kartını ve iade iptalini kodladı (girdi §3); ana oturum yeniden koştu (girdi §2). Bağımsız cari kâhini iki şey gösterdi (girdi §4): (1) GERİLEME — kilitliyken yazılmış iade, kilit KALKINCA kartı P1c'nin yeni küçültme yolu SONDAN küçültüyor; kullanıcı kararı KS42-4 = A ise kartın iade KAYDINA göre küçülmesidir (kayıt kartı vadesi en önce gelen açık taksitten küçültür) — k40-10 / k40-13'te cari gecikmiş 600,00 çıkıyor, P1c tabanında ve kâhinde 300,00; (2) S-P1C-1 = B (kullanıcı kararı, girdi §1) — kilit kalkınca küçülen kart, kilit yeniden aynı / ileri bir güne alınınca ilk kilitteki hâline döner (d71: k1 900, k2 600, k3 900); sonuç kilidin geçmişine bağlı olmaz. Senin işin bu üç kaydı PROGRAMDA kapatmak, P1c'nin kapattığı 41 kaydı ve testlerini BOZMADAN. ÖZ ELEŞTİRİ (kullanıcı 10.12.2026; 17.12.2026 "döngüye girdik, yapıp yapıp bozuyoruz"): TEK tur, dar kapsam; yeniden yapılandırma, yardımcı birleştirme YOK.

## Maddeler (her biri raporda madde tablosunda; sıra = öncelik)
1. ÇEKİRDEK (ANA YANIT) — GERİLEME (k40-10, k40-13): kilit kalkınca küçülme iade KAYDININ taksit dağılımıyla (kaydın yazıldığı andaki küçültme; P1c tabanındaki davranış). ÖNCE: P1c tabanında (`git worktree add --detach <klasör> t253-p1c-taban` — ders 23) iki senaryonun sayılarını kalıcı test hücresine çevir (fatura 900 / 3 adet, Mevcut Borç kartı 900 / 3 taksit ilk vade 01.02.2027, kilit 31.12.2026, 10.01.2027 tek adet iade, kilit kaldırılır, bugün 15.03.2027 → cari gecikmiş 300,00; k40-13'te kilit faturadan önceki gün); hücre P1c'de ({TABAN_P}) BEKLENEN NEDENLE kırmızı, P1c tabanında yeşil olmalı. Sonra düzeltme: P1c'nin `shrinkTail` yolu kaydın dağılımını izlesin ya da yalnız kaydın karşılamadığı sınıfta çalışsın — hangisi P1c'nin 41 kaydını ve 9 + 2 hücresini bozmuyorsa. İkisi de bozuyorsa DUR → 'BAŞ MİMAR KARARI GEREKİYOR' (hangi hücre, hangi sayı).
2. S-P1C-1 = B (d71 k3): kilit yeniden aynı / ileri güne alınınca kart, ilk kilitteki hâliyle aynı (Toplam, Ödenen, taksitler, Kalan, gecikmiş). Kalıcı hücre: kilit 31.12 → kaldır → yeniden 31.12 → kartın her alanı ilk kilitteki değere eşit; kaldır → 30.11 gibi daha erken güne alma ayrıca (kâhin kuralı girdi §4). Küçülme kalıcı bir yazımsa (veri tabanına yazılan değişiklik), kilit yeniden alınınca geri dönmesi gereken yolu ve veriyi raporda yaz; geri yükleme (yedek) ile aynı sonucu ver.
DOKUNMA: d78 farkları (kâhin bakımı KB-1f — program 408'de KALIR); P1b2 / P1c'nin öbür dalları ve testleri (değişirse önce → sonra yaz ve DUR); muhasebe fişi.

## Ortak ilkeler (DEĞİŞMEZ)
- Her dal için ÖNCE kalıcı test hücresi, TABANDA ({TABAN_P}) BEKLENEN NEDENLE kırmızı; sonra düzeltme. Girdi §4'teki HER kayıt bir teste bağlanır (senaryo adı + anahtar test adında ya da yorumunda).
- DEVİRSİZ dosyada bu iki dalın DIŞINDA davranış değişmez; devirli dosya devirsiz eşiyle aynı (F-4 = A; borç sırası ailesinin BİLİNEN SINIR'ları — P01 / M45 / D02 — ve testteki BİLİNEN FARK listesi DEĞİŞMEZ).
- Kilit / iade kaydı kuralları AYNEN: S-FARK251-1 = B; S-P1-GOC-1 = B (göç 68 değişmez); yeni göç YOK — gerekiyorsa DUR.
- KABUL KOMŞULARI (zorunlu — P1c'nin kaçırdığı): `test/p1c-kapsayan-kart-253.test.mjs`, `test/p1c-b259-devirli-253.test.mjs` ve P1c'nin komşu listesi (girdi §3 '14b'; 72 dosya) iki TZ; ek olarak kilit kaldırma / iade kaydı testleri (`git grep -l` ile `ud4586`, `kilit`, `k40`, `shrink`). Cari kâhin koşusu ana oturumda; sen kâhin senaryolarını (test/bagimsiz/**) DEĞİŞTİRME, yalnız OKU (k40-10, k40-13, d71 senaryo dosyaları — sayıları test hücrene taşımak için).

## Kabul
- Üç kayıt için hücre tabanda kırmızı (nedeni okunmuş) → yeni kodda yeşil, iki TZ; P1c tabanında k40 hücreleri yeşil (gerilemenin kanıtı).
- P1c'nin 9 + 2 hücresi ve 72 dosyalık komşu listesi iki TZ yeşil; 30 dakikayı aşan koşuyu parçala.
- MUTANTLAR (en az 4, her biri en az bir hücrede kırmızı): küçülmeyi yeniden sondan yap; kilit yeniden alınınca küçülmüş kalsın; küçülmeyi hiç yapma; kaydın dağılımını yok say ve eşit böl. Yaşayan mutant = eksik hücre → hücre ekle; eşdeğerse gerekçe.
- HIZ: sıcak yolda yeni toplu okuma / döngü yok; eklediğin her okuma raporda (ana oturum ABBA ölçer — ders 53).

## Alan
`server/routes/plans.mjs`, `server/routes/invoices.mjs`, `server/lib/obligation-queue.mjs`, `server/lib/obligation-input.mjs`, test dosyaları. Öbür üretim dosyaları YASAK (`accounts.mjs`, `receivable-aging.mjs`, `devir/**`, `period.mjs`, `general-ledger.mjs`, `migrations.mjs`, `held-replay.mjs`, `whatsapp.mjs`, `client/**`, `tools/**`, `.github/**`, `test/bagimsiz/**`) — gerekiyorsa DUR → 'BAŞ MİMAR KARARI GEREKİYOR'. PARA ÇEKİRDEĞİ → bütün mutabakat ve güvenilirlik testleri (ders 60), kâhin ↔ program, tam test, hız ve ekran yürüyüşü ANA OTURUMCA.

## Süre
Senin payın ~2 saat, 3 saati aşma. ANA YANIT = madde 1'in hücreleri + tabanda kırmızı + düzeltme + hücreler yeşil (iki TZ); madde 2 ve mutantlar ANA YANIT'tan sonra. Dar kontrol P1 + P1b2 + P1c + P1d farkını BİRLİKTE görecek.
"""

metin = "\n\n".join([GOREV.rstrip(), DEVIR_NEDEN, hazirlik(AD, taban=TABAN_P, taban_ne=TABAN_NE), KURALLAR_KULLANICI,
                      kurallar(AD, taban=TABAN_P, ana_yanit_dk=60), rapor(True)])
yol2 = os.path.join(DEVAM, f"{AD}-istem.txt")
open(yol2, "w", encoding="utf-8").write(metin + "\n")
print(os.path.join(DEVAM, f"{AD}-girdi.md"), len(GIRDI), yol2, len(metin))
