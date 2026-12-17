# 2.5.3 P1b — P1'in kullanıcı yanıtı bekleyen dalları (KS41–KS44), kf kuralı (S-K32-TEYIT = A), B 259 devirli kart ve WhatsApp {Son Ödeme} devir açılışı.
# Kaynak metinler AYNEN, çapayla ve sayı denetimiyle alınır. P1 raporu P1'in yedek dalı commit'inden (d1a8a0c15), kâhin raporları taban ağacından okunur.
# Kullanım (depo kökünden): python3 -I docs/devir/2.5.3-DEVAM/p1b-uret.py  → docs/devir/2.5.3-DEVAM/p1b-girdi.md, p1b-istem.txt
# Ön koşul: docs/devir/2.5.3-DEVAM/p1b-yapim.md (ana oturumun P1b tabanındaki yapım listesinden P1b'ye ayırdığı kayıtlar) var.
import os, re, subprocess
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "ortak.py"), encoding="utf-8").read())

AD = "p1b2"  # ilk ajan (p1b) taban P1'siz olduğu için durdu — BM-253-P1B-DUR; yedek dalı claude/ajan-253-p1b2
TABAN_P = "t253-p1b-taban2"
TABAN_NE = "çalışma dalı c030d1351 (2.5.3: Dalga 0, H1 / H1b, P2 ailesi, borç sırası ailesi P345a–f) + cari kâhini bakımları 42–45 (KB-1b…e) + P1 (d1a8a0c15; çalışma dalına henüz girmedi, dar kontrolü P1b ile birlikte) + P1'li programla yeniden üretilmiş yapım aşaması listesi"
P1_UC = "d1a8a0c15"
KB1E_UC = "064532442"  # KB-1e'nin ucu; KB-1b…e raporlarının dördü de bu commit'te
L253 = "docs/devir/2.5.3-IS-LISTESI.md"
YAPIM = f"{DEVAM}/p1b-yapim.md"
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
KF = tek("- S-K32-TEYIT ", "408", "YANITLANDI")
P2BR = tek("- BM-253-P2B-R (", "P1b'YE", "kf-guncel-kilit-253.p1b-bekliyor.mjs")
P1R = tek("- BM-253-P1-R (", "B 259")
WA = tek("- BM-253-P345E-WA ", "SON_TAHSILAT_BILINEN")

P1_RAPOR = goster(P1_UC, f"{DEVAM}/p1-rapor.md")
P1_DOSYA = bolum_metin(P1_RAPOR, "## 2. Değişen dosyalar", "## 3. Madde tablosu")
P1_KS41 = bolum_metin(P1_RAPOR, "## 9. KS41 YANITI BEKLİYOR", "## 10. KULLANICIYA SORULMALI")
P1_BM = bolum_metin(P1_RAPOR, "## 11. BAŞ MİMAR KARARI GEREKİYOR", "## 12. SONRAKİ SÜRÜME")
assert "KS41-5" in P1_KS41 and "planOwnRemaining" in P1_BM

KB = {}
for k in ("kb1b", "kb1c", "kb1d", "kb1e"):
    R = goster(KB1E_UC, f"{DEVAM}/{k}-rapor.md")
    sur = bolum_metin(R, "## SÜRÜCÜ İÇİN", "## SUS'tan")
    KB[k] = sur
YAPIM_METIN = open(YAPIM, encoding="utf-8").read().strip()

GIRDI = "\n".join([
    f"# P1b — GİRDİ (AYNEN; üretici {DEVAM}/p1b-uret.py)", "",
    f"## 1. Kullanıcı kararları — para / kapama kuralları (ders 43; YANITLANDI; {L253} AYNEN — senin dayanağın)", "",
    KS41, "", SORU1, "", SORU5, "", SORU7, "", SORU9, "", SORU4, "",
    f"## 2. kf kuralı — S-K32-TEYIT = A ve P2b'nin devri ({L253} AYNEN)", "", KF, "", P2BR, "",
    f"## 3. B 259'un devirli kartı ve P1'in uygulanan okumaları ({L253} AYNEN; P1 raporu {P1_UC} §11 AYNEN)", "", P1R, "", P1_BM, "",
    f"## 4. WhatsApp {{Son Ödeme}} devir açılış satırı ({L253} AYNEN)", "", WA, "",
    f"## 5. P1 raporundan (yedek dalı commit {P1_UC}; AYNEN) — değişen dosyalar ve 'KS41 YANITI BEKLİYOR' tablosu (kodda nereye)", "", P1_DOSYA, "", P1_KS41, "",
    "## 6. Cari kâhini bakımlarının 'SÜRÜCÜ İÇİN' bölümleri (kâhinin karar okuması — MODEL KODU DEĞİL; raporlar taban ağacında, AYNEN)", "",
    "### KB-1b (bakım 42)", "", KB["kb1b"], "", "### KB-1c (bakım 43)", "", KB["kb1c"], "",
    "### KB-1d (bakım 44)", "", KB["kb1d"], "", "### KB-1e (bakım 45)", "", KB["kb1e"], "",
    f"## 7. Kâhin ↔ program farkları — P1b tabanındaki yapım aşaması listesinden P1b'ye ayrılan kayıtlar (ana oturum; {YAPIM}, AYNEN)", "", YAPIM_METIN, "",
])
open(os.path.join(DEVAM, f"{AD}-girdi.md"), "w", encoding="utf-8").write(GIRDI)

GOREV = f"""# Görev: P1b — P1'in yanıtlanan dalları (KS41–KS44), kf kuralı, B 259 devirli kart, WhatsApp {{Son Ödeme}} (2.5.3; ajan adı: p1b; PARA ÇEKİRDEĞİ)
Sen DestekOfis'in 2.5.3 sürümünde P1b paketini yapan düzeltme ajanısın. Şu an başka ajan çalışmıyor. P1 (iadenin kestiği taksit kaydı) tabanında birleşik; P1, kullanıcıya sorulan beş dalı (KS41-1…5) KODLAMADI ve 2.5.2 davranışını korudu (girdi §5). Kullanıcı bu dalları ve onlardan doğan alt hâlleri (KS42–KS44) YANITLADI (girdi §1); cari kâhini dört bakımla (42–45) bu yanıtları değere çevirdi (girdi §6) ve kâhin ↔ program farkları yapım aşaması listesinde P1b'ye ayrıldı (girdi §7). Senin işin bu farkları PROGRAMDA kapatmak ve aynı turda üç küçük kalemi (kf kuralı, B 259 devirli kart, WhatsApp {{Son Ödeme}}) bitirmek. ÖZ ELEŞTİRİ (kullanıcı 10.12.2026): bulgular toplanıp TEK turda düzeltilir; kapsam dışına taşma, yeniden yapılandırma, yardımcı birleştirme YOK.

## Maddeler (her biri raporda madde tablosunda; sıra = öncelik)
1. ÇEKİRDEK (ANA YANIT) — KS41-1 = B, KS41-2 = B, KS41-3 = A, KS41-4 = A, KS41-5 = A; KS42-1…3 = A (KS42-4 = A: iş YOK); KS43-1 = A, KS43-2 = A; KS44-1 = A (girdi §1 AYNEN). Kodun yeri girdi §5'in 'Kodda nereye (P1b)' sütunu (başlangıç noktası; koddan doğrula). Her dal için ÖNCE kalıcı test hücresi (girdi §1'in örnek sayılarıyla; kâhinin değeri girdi §7'deki 'beklenen' sütunu — kuruş, 100 = 1,00 TL) yazılır ve TABANDA ({TABAN_P}) BEKLENEN NEDENLE kırmızı görülür; sonra düzeltme. Girdi §7'deki HER kayıt bir teste bağlanır (senaryo adı + anahtar test adında ya da yorumunda); kapanmayan kayıt raporda nedeniyle.
2. kf KURALI — S-K32-TEYIT = A (girdi §2): kilit geri alınmışsa ve bağın günü GÜNCEL kilidin içindeyse güncel kilit esas (s160: fatura açığı 408,00, gecikmiş 408,00). Test hazır: `test/kf-guncel-kilit-253.p1b-bekliyor.mjs` (tabanda 408 kırmızı / 280 yeşil) → `git mv` ile `test/kf-guncel-kilit-253.test.mjs` (npm deseni içine — BM kararı girdi §2), düzeltmeyle yeşil.
3. B 259 DEVİRLİ KART (girdi §3, P1 okuması (4)): Cari Listesi / kart listesinde kartın kendi kalanı devirli kartta da devirsiz kuralla. ÖNCE testle yeniden üret (devirli + devirsiz eş, aynı işlemler); üretilemezse DOĞRULANMADI yaz, kod yazma.
4. WhatsApp {{Son Ödeme}} (girdi §4, öneri A — kullanıcı kararıyla ÖNERİYİ UYGULA): son tahsilat okuyucusu devir açılış satırını (tutar 0) SAYMAZ; `test/devir-p345e-matris-253.test.mjs`'teki SON_TAHSILAT_BILINEN istisnası kalkar ve o hücreler devirli = devirsiz yeşil olur. Tutarı 0 olmayan devir açılış satırının bugünkü gösterimi DEĞİŞMEZ (iki hücre: tutar 0 / tutar > 0).

## Ortak ilkeler (DEĞİŞMEZ)
- DEVİRSİZ dosyada KS dallarının DIŞINDA davranış değişmez; devirli dosya devirsiz eşiyle aynı görünür ve aynı kapanır (F-4 = A; borç sırası ailesinin BİLİNEN SINIR'ları — P01 / M45 / D02 — olduğu gibi kalır, testteki BİLİNEN FARK listesi DEĞİŞMEZ; değişirse önce → sonra yaz ve DUR).
- KS41-2 / KS42-1 ret iletisi açık Türkçe cümle (ne oldu, kartın görünen Kalan'ı, ne yapmalı); iç kod / İngilizce yok. Ekranda yeni düğme / alan YOK.
- Kilit / iade kaydı (P1'in kesim kaydı) kuralları AYNEN: S-FARK251-1 = B (üç tetikleyicide kayıt değişmez); KS42-4 = A (kilit kalkınca kart iade KAYDINA göre küçülür); S-P1-GOC-1 = B (göç 68 değişmez — girdi §1).
- Muhasebe fişi DEĞİŞMEZ (bu paket cari / taksit görünümü ve sınırıdır); bir dal fişi değiştirmeyi gerektirirse DUR → 'BAŞ MİMAR KARARI GEREKİYOR'.

## Kabul
- Girdi §7'deki HER kayıt için test hücresi tabanda kırmızı (nedeni okunmuş) → yeni kodda yeşil, iki TZ. Ana oturum kâhin ↔ program koşusunda bu kayıtların kapanmasını görecek; yeni fark çıkarsa senin değişikliğine bağlanır.
- P1'in testleri (`test/p1-*.test.mjs`), `test/p0-kilit-artimli-253.test.mjs`, `test/devir-p345e-matris-253.test.mjs`, `test/devir-p4a-yaslandirma-253.test.mjs`, değişen alanın testleri (`git grep -l` ile: plans / invoices / obligation-queue / accounts / whatsapp yolları) iki TZ yeşil; 30 dakikayı aşan koşuyu parçala.
- MUTANTLAR (en az 5, her biri en az bir hücrede kırmızı): KS41-2 sınırını kartın Toplam'ına geri çevir; KS41-3'te kartı 0'a küçült; KS41-1'de artanı iade belgesine açık yaz; kf'de bağ kilidini eski kilide çevir; WhatsApp'ta devir açılış satırını say. Yaşayan mutant = eksik hücre → hücre ekle; eşdeğerse gerekçe.
- HIZ: sıcak yolda (cari kartı, Cari Listesi, kart listesi, kuyruk) yeni toplu okuma / döngü yok; eklediğin her okuma raporda (ana oturum ABBA ölçer — ders 53).

## Alan
`server/routes/plans.mjs`, `server/routes/invoices.mjs`, `server/routes/accounts.mjs`, `server/lib/obligation-queue.mjs`, `server/lib/obligation-input.mjs`, WhatsApp son tahsilat okuyucusu (yerini `git grep` ile bul; tek dosya), test dosyaları. Öbür üretim dosyaları YASAK (`receivable-aging.mjs`, `devir/**`, `period.mjs`, `general-ledger.mjs`, `migrations.mjs`, `held-replay.mjs`, `client/**`, `tools/**`, `.github/**`, `test/bagimsiz/**`) — gerekiyorsa DUR → 'BAŞ MİMAR KARARI GEREKİYOR'. PARA ÇEKİRDEĞİ → komşular (bütün mutabakat ve güvenilirlik testleri — ders 60), kâhin ↔ program, tam test, hız ve ekran yürüyüşü ANA OTURUMCA; sen komşu listesini `git grep` ile çıkarıp rapora yaz.

## Süre
Kullanıcıya söylenen bedel ~5–6 saat (ana oturumun yeniden koşusu, kâhin, hız, ekran ve dar kontrol dahil); senin payın ~3 saat, 4 saati aşma. ANA YANIT = KS41 / KS42 / KS43 / KS44 hücreleri + tabanda kırmızı tablosu + düzeltme + hücreler yeşil (iki TZ); kf, B 259, WhatsApp ve mutantlar ANA YANIT'tan sonra. Dar kontrol P1 + P1b farkını BİRLİKTE görecek (P1'in dar kontrolü bekliyordu).

{DEVIR_NEDEN}
"""
metin = "\n\n".join([GOREV.rstrip(), hazirlik(AD, taban=TABAN_P, taban_ne=TABAN_NE), KURALLAR_KULLANICI,
                      kurallar(AD, taban=TABAN_P, ana_yanit_dk=90), rapor(True)])
yol2 = os.path.join(DEVAM, f"{AD}-istem.txt")
open(yol2, "w", encoding="utf-8").write(metin + "\n")
print(os.path.join(DEVAM, f"{AD}-girdi.md"), len(GIRDI), yol2, len(metin))
