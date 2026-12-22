# 2.5.3 P345d — dk-p345c'nin YÜKSEK-1 (gerileme), YÜKSEK-2, ORTA-1, ORTA-2 (S-DKP345C-1 = A) düzeltmesi TEK turda (S-DKP345C-FREN = A): girdi (AYNEN) + görev metni.
# Kullanım (depo kökünden): python3 -I docs/devir/2.5.3-DEVAM/p345d-uret.py  → docs/devir/2.5.3-DEVAM/p345d-girdi.md, p345d-istem.txt
# Dar kontrolün raporu yedek dalından (claude/ajan-253-dk-p345c ucu 050fb73ca) okunur; bölümler AYNEN.
import os, subprocess
D = os.path.dirname(os.path.abspath(__file__))
G = {"__name__": "girdi"}
exec(open(os.path.join(D, "girdi-uret.py"), encoding="utf-8").read(), G)
exec(open(os.path.join(D, "ortak.py"), encoding="utf-8").read())
L = G["L"]
TABAN_P = "t253-p345c"
TABAN_NE = "P4a + P3b + P5 + P345b + P345c birleşim adayı (d9d8a93c7)"
DK_UC = "050fb73ca"
DK_ONCE = "74cb17b1a"
def goster(uc, yol):
    r = subprocess.run(["git", "-C", ANA, "show", f"{uc}:{yol}"], capture_output=True, text=True)
    assert r.returncode == 0, r.stderr
    return r.stdout.split("\n")
RAP = goster(DK_UC, f"{DEVAM}/dk-p345c-rapor.md")
RAP_ONCE = goster(DK_ONCE, f"{DEVAM}/dk-p345b-rapor.md")
def bolum(rap, bas, bitis):
    i = [k for k, s in enumerate(rap) if s.startswith(bas)]
    assert len(i) == 1, (bas, len(i))
    j = next(k for k in range(i[0] + 1, len(rap)) if rap[k].startswith(bitis))
    return "\n".join(rap[i[0]:j]).strip()
Y1 = bolum(RAP, "## BULGU YÜKSEK-1", "## BULGU YÜKSEK-2")
Y2 = bolum(RAP, "## BULGU YÜKSEK-2", "## BULGU ORTA-1")
O1 = bolum(RAP, "## BULGU ORTA-1", "## BULGU ORTA-2")
O2 = bolum(RAP, "## BULGU ORTA-2", "## NE ARA")
D59 = bolum(RAP, "## DERS 59", "## BAŞ MİMAR YORUMLARI")
ONCE_ORTA1 = bolum(RAP_ONCE, "## Bulgu ORTA-1", "## Önceden var olan bulgu")
L253 = open(os.path.join(ANA, "docs/devir/2.5.3-IS-LISTESI.md"), encoding="utf-8").read().split("\n")
def tek(bas):
    s = [x for x in L253 if x.startswith(bas)]
    assert len(s) == 1, bas
    return s[0]
SORU_B = tek("- S-DKP345B-1 ").replace(" — D BM-253-DKP345B-R", "")
SORU_FREN = tek("- S-DKP345C-FREN ")
SORU_C1 = tek("- S-DKP345C-1 ")
assert L[236 - 1].startswith("- ") and "S-BRLD-2" in L[236 - 1] and L[362 - 1].startswith("- S-BRLD-2") and L[869 - 1].startswith("- BM-SORU-46")
YANIT = "KULLANICI YANITI (17.12.2026, AYNEN: \"Önerini uygula\") → S-DKP345C-FREN = A ve S-DKP345C-1 = A."
YU = ("ANA OTURUM YENİDEN ÜRETTİ (17.12.2026; dar kontrolün senaryo-1.mjs ve senaryo-5.mjs betikleri ana oturumun kendi kopyasında; yeni kod t253-p345c ve eski kod t253-p345b; "
      "TZ=UTC ve Europe/Istanbul; dört koşu çıkış 0, reddedilen adım yok, iki TZ aynı): R9 devirsiz VG 600 · 31–60 1.000, Gecikmiş 400, kart Ödenen 1.400 / Kalan 600; eski devirli "
      "dilim / Gecikmiş / kart devirsizle aynı; yeni devirli VG 1.000 · 31–60 600, Gecikmiş 0, kart 1.000 / 1.000. R6 devirsiz VG 1.000 · 90+ 800, Gecikmiş 0, kart 1.200 / 1.800; "
      "yeni devirli VG 800 · 61–90 1.000, Gecikmiş 200, kart 2.200 / 800; eski devirli 61–90 1.000 · 90+ 800, Gecikmiş 1.000, kart 3.000 / 0. X2 devirsiz 61–90 500 · 90+ 1.000; "
      "yeni devirli 61–90 1.000 · 90+ 500. R7 devirsiz '2. taksit (kalan) 300', devirli (eski = yeni) 'account Tahsil Edilecek Borç 300'. R8 kart devirsiz 800 / 1.200, eski devirli "
      "1.800 / 200, yeni devirli 1.000 / 1.000. Bakiye ve Mizan bütün verilerde aynı.")
GIRDI = "\n".join([
    f"# P345d — GİRDİ (AYNEN; üretici {DEVAM}/p345d-uret.py)", "",
    f"## 1. Dar kontrol dk-p345c'nin bulguları (rapor, yedek dalı claude/ajan-253-dk-p345c ucu {DK_UC}; AYNEN)", "",
    Y1, "", Y2, "", O1, "", O2, "", D59, "", YU, "",
    "## 2. Kullanıcı kararları (sorular ve yanıt; AYNEN)", "", SORU_FREN, "", SORU_C1, "", YANIT, "",
    "## 3. Önceki turların kararları ve bulgusu (bağlam; DEĞİŞMEZ)", "",
    SORU_B, "", "KULLANICI YANITI (14.12.2026, AYNEN: \"Önerini uygula\") → S-DKP345B-1 = A.", "",
    f"Önceki dar kontrolün (dk-p345b, yedek dalı ucu {DK_ONCE}) bulgusu ORTA-1 — P345c'de düzeltildi, bu turda GERİLEMEMELİ:", "", ONCE_ORTA1, "",
    L[236 - 1], "", L[362 - 1], "", L[869 - 1], ""])
for yasak in ("BM-253-", "yedek-ana/", "p345c-rapor", "p345c-istem", "p345c-girdi"):
    assert yasak not in GIRDI.replace("dk-p345c-rapor", "dk-?"), yasak
open(os.path.join(DEVAM, "p345d-girdi.md"), "w", encoding="utf-8").write(GIRDI)

KANIT = "docs/kanit/2026-12-17/dk-p345c"
GOREV = f"""# Görev: P345d — dar kontrol dk-p345c'nin dört bulgusu TEK turda (2.5.3; ajan adı: p345d)
Sen DestekOfis'in 2.5.3 sürümünde P345d düzeltme turunu yapan ajansın. Şu an başka ajan çalışmıyor. Bu ailede (devirli borç sırası / şüpheli parça) iki dar kontrol üst üste gerileme buldu; kullanıcı TEK bir düzeltme turu daha istedi (girdi §2: S-DKP345C-FREN = A). Girdi dosyandaki dört bulgu ana oturumca yeniden üretildi; DÖRDÜNÜ de düzelt — başka bir şey yapma (ÖZ ELEŞTİRİ (2) / (4): yeni denetim / özellik ekleme). Dar kontrolün betikleri yedek dalında: `git show {DK_UC}:{KANIT}/senaryo-1.mjs` (R1–RA), `senaryo-5.mjs` (X1–X3), `senaryo-2.mjs` (Dönem Kilidi), `senaryo-3.mjs` (2.5.2 ile devredilmiş dosya), `senaryo-4.mjs` (ikinci devir), `ozet.py` — KENDİ klasörüne kopyalayıp kullan (ROOT=<kod ağacı> TZ=<tz> TMPDIR=<kendi klasörün>/tmp HUKUK_LICENSE_URL=http://127.0.0.1:9 node …). Önceki dar kontrolün betiği: `git show {DK_ONCE}:docs/kanit/2026-12-14/dk-p345b/p1-taksit-kenar.mjs` (A–F carileri).

## Ortak ilke (KULLANICI KARARLARI S-BRLD-2 = A, F-4 = A, S-DKP345B-1 = A, S-DKP345C-1 = A — girdi §2 / §3; yeniden sorulmaz)
Devirli dosya devirsiz eşiyle AYNI görünür ve AYNI kapanır: Alacak Yaşlandırma, Vade Gecikme, cari kartı (bakiye, Gecikmiş), Nakit Akış (satır türü, kaynağı ve adı: kart taksiti 'N. taksit', fatura 'Satış faturası … (kalan)'), takvim / Vade Takip, Geciken Taksitler, Taksit Kartları (Ödenen / Kalan / taksit satırları), Mizan 120 / 128 / 129. DEVİRSİZ dosyanın davranışı DEĞİŞMEZ (testle göster: devirsiz çıktılar eski = yeni). Bakiye ve Mizan bugün de doğru — DEĞİŞMEMELİ.

## Madde 1 — YÜKSEK-1 (GERİLEME; girdi §1)
Parça karta yalnız VADEYLE eşleniyor: aynı vadeli bir FATURANIN şüpheli parçası kartın 'tutulmayan' payına yazılıyor ve karta gelen taksit tahsilatı faturanın 128 payını kapatıyor (R9; ikinci devirde W3 ile yıla taşınıyor). BEKLENEN = devirsiz eş: R9 VG 600 · 31–60 1.000, Gecikmiş 400, Nakit Akış'ta fatura kalanı 400 + 2. taksit 600, kart 1.400 / 600. Eşleme parçanın HANGİ kalemin (kart + taksit) payı olduğuna göre yapılmalı; fatura / Borç Yaz payının parçası karta eşlenmez. K'de bağsız parayla kapanmış kart payı 'tutulmayan' sayılmaz.

## Madde 2 — YÜKSEK-2 (karar eksik; girdi §1)
'Hangi Taksite' bağlı tahsilatın kendi parçasından artanı kartın devirde zaten kapanmış taksitine yazılıyor; yaşlandırma parçayı veri tabanı tutarıyla alıp fazlayı en eski kalemden düşüyor. BEKLENEN = devirsiz eş: R6 VG 1.000 · 90+ 800, Gecikmiş 0, kart 1.200 / 1.800; X2 61–90 500 · 90+ 1.000. Dar kontrolün önerisi (artan önce kartın öbür parçalarına; yaşlandırmada parça, kuyruğun o parça için hesapladığı kalanla) yalnız ÖNERİ — kök nedeni kendin doğrula.

## Madde 3 — ORTA-1 (önceden de var; girdi §1)
Parçanın şüphesiz kalan kısmı takvim / Nakit Akış'ta 'taksit' yerine 'Tahsil Edilecek Borç' (cari) görünüyor (R7, X1). BEKLENEN = devirsiz eş: R7 'R7 kart 2026-10-20 300 plan 2. taksit (kalan)', takvim '2. taksit'; X1 '1. taksit (kalan)'. Parçanın adı ve kaynağı ait olduğu kalemden (kart taksiti / fatura) gelsin. Tutarlar DEĞİŞMEZ.

## Madde 4 — ORTA-2 (S-DKP345C-1 = A; girdi §1 / §2)
Devirden sonra şüpheliye alınmış taksitine tahsilat gelen kart Taksit Kartları'nda DEVİRSİZ gibi görünür: R8 Ödenen 800 / Kalan 1.200 (bugün 1.000 / 1.000); R9 1.400 / 600; R6 1.200 / 1.800; önceki dar kontrolün C carisi (400 tahsilat) 400 / 1.600. Taksit satırları (vade, tutar, ödenen, kalan) ve 'Gecikmiş / Açık' durumu da devirsizle aynı. Kartın tahsilat listesi, 'Hangi Taksite' seçimi, Geciken Taksitler ve WhatsApp / taksit hatırlatmasının okuduğu sayı aynı kaynaktan geliyorsa onlar da devirsizle aynı olmalı — bunu sına ve raporla. Muhasebe fişi (120 / 128 hareketi) DEĞİŞMEZ; değişmesi gerekiyorsa DUR → 'KULLANICIYA SORULMALI' (ders 43; iki seçenek + öneri). Göç gerekiyorsa DUR → 'BAŞ MİMAR KARARI GEREKİYOR'.

## Kalıcı test
`test/devir-p4a-yaslandirma-253.test.mjs`'e 'P345d' bölümü: R9, R6, R7, R8, X1, X2 (ve P345c bölümünün verileri yeşil kalır) — iki dosya (devirli / devirsiz) yan yana; Nakit Akış satırları, takvim, Yaşlandırma, cari kartı, Taksit Kartları, Mizan. Ders 59 (girdi §1 'DERS 59'): 'parçayı yalnız vadeyle eşle', 'Hangi Taksite seçimini yok say', 'parçayı her zaman öne al', 'artanı kapanmış taksite yaz', 'kartta parçaya giden tahsilatı gösterme' yanlış yollarının her biri FARKLI sonuç vermeli; ayırt eden veri tablosu raporda. Testteki 'program bu veriyi reddeder' yorumu YANLIŞ (dar kontrol RA / X1 ile kurdu) — düzelt ve o veriyi teste ekle.

## Alan
`server/lib/obligation-queue.mjs` (borç sırası / parça eşlemesi / tahsilatın kapattığı kalem), `server/lib/receivable-aging.mjs` (parçanın kalanı), Taksit Kartları satırını hesaplayan sunucu kodu (`git grep` ile bul; yalnız sunucu), gerekirse `server/lib/devir/plan.mjs`, `server/lib/obligation-input.mjs`. PARA ÇEKİRDEĞİ → komşuları bütün mutabakat ve güvenilirlik testleri (ders 60) — onları ANA OTURUM koşar; sen değişen alanın testlerini koşarsın. YASAK: `server/lib/devir/apply.mjs`, `server/lib/period.mjs`, `server/lib/devir/kurallar.mjs`, `server/lib/vat-carry.mjs`, `server/routes/invoices.mjs`, `client/**`, `tools/**`, `.github/**`, `test/bagimsiz/**`.

## Kabul
Her yeni / değişen test: yeni kodda iki TZ yeşil; ESKİ kodda ({TABAN_P}, AYRI kopya — ders 23) BEKLENEN NEDENLE kırmızı (madde 1: R9 Gecikmiş 0; madde 2: R6 Gecikmiş 200; madde 3: R7 'Tahsil Edilecek Borç'; madde 4: R8 kart 1.000 / 1.000). Dar kontrolün senaryo-1 … 5'i yeni kodda: devirli ≠ devirsiz fark listesi yalnız bilinen ve gerekçeli kalemler (önceden var 'account' türü K öncesi fatura gösterimi ve sıra farkları; tablo raporda); senaryo-2 (kilit) ve senaryo-3 (2.5.2 dosyası) eski = yeni. Para çekirdeği: her maddeye 2–3 mutant (ders 59 listesinden). Değişen alanın testleri (`test/devir*.test.mjs`, `test/*yaslandirma*.test.mjs`, `test/*supheli*.test.mjs`, `test/*taksit*.test.mjs`, `test/*obligation*.test.mjs`, Taksit Kartları testleri) iki TZ — 30 dakikayı aşan koşuyu parçala.

{DEVIR_NEDEN}
"""
metin = "\n\n".join([GOREV.rstrip(), hazirlik("p345d", taban=TABAN_P, taban_ne=TABAN_NE), KURALLAR_KULLANICI,
                      kurallar("p345d", taban=TABAN_P, ana_yanit_dk=60), rapor(True)])
yol2 = os.path.join(DEVAM, "p345d-istem.txt")
open(yol2, "w", encoding="utf-8").write(metin + "\n")
print(os.path.join(DEVAM, "p345d-girdi.md"), len(GIRDI), yol2, len(metin))
