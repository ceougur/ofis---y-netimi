# 2.5.3 P345c — dk-p345b'nin ORTA-1 (gerileme: kısmen şüpheli taksitte devirli borç sırası) ve ÖNCE-1 (S-DKP345B-1 = A: devirden sonra karta gelen taksit tahsilatı önce şüpheliye
# alınmış taksit parçasını kapatır) düzeltmesi: girdi (AYNEN) + görev metni.
# Kullanım (depo kökünden): python3 -I docs/devir/2.5.3-DEVAM/p345c-uret.py  → docs/devir/2.5.3-DEVAM/p345c-girdi.md, p345c-istem.txt
# Dar kontrolün raporu yedek dalından (claude/ajan-253-dk-p345b ucu 74cb17b1a) okunur; bölümler AYNEN.
import os, subprocess
D = os.path.dirname(os.path.abspath(__file__))
G = {"__name__": "girdi"}
exec(open(os.path.join(D, "girdi-uret.py"), encoding="utf-8").read(), G)
exec(open(os.path.join(D, "ortak.py"), encoding="utf-8").read())
L = G["L"]
TABAN_P = "t253-p345b"
TABAN_NE = "P4a + P3b + P5 + P345b birleşim adayı (e2689048a)"
DK_UC = "74cb17b1a"
r = subprocess.run(["git", "-C", ANA, "show", f"{DK_UC}:{DEVAM}/dk-p345b-rapor.md"], capture_output=True, text=True)
assert r.returncode == 0, r.stderr
RAP = r.stdout.split("\n")
def bolum(bas, bitis):
    i = [k for k, s in enumerate(RAP) if s.startswith(bas)]
    assert len(i) == 1, (bas, len(i))
    j = next(k for k in range(i[0] + 1, len(RAP)) if RAP[k].startswith(bitis))
    return "\n".join(RAP[i[0]:j]).strip()
B1 = bolum("## Bulgu ORTA-1", "## Önceden var olan bulgu")
B2 = bolum("## Önceden var olan bulgu", "## NE ARA")
L253 = open(os.path.join(ANA, "docs/devir/2.5.3-IS-LISTESI.md"), encoding="utf-8").read().split("\n")
SORU = [s for s in L253 if s.startswith("- S-DKP345B-1 ")]
assert len(SORU) == 1
assert L[236 - 1].startswith("- ") and "S-BRLD-2" in L[236 - 1] and L[362 - 1].startswith("- S-BRLD-2") and L[869 - 1].startswith("- BM-SORU-46")
YANIT = "KULLANICI YANITI (14.12.2026, AYNEN: \"Önerini uygula\") → S-DKP345B-1 = A."
GIRDI = "\n".join([
    f"# P345c — GİRDİ (AYNEN; üretici {DEVAM}/p345c-uret.py)", "",
    f"## 1. Dar kontrol dk-p345b'nin bulguları (rapor, yedek dalı claude/ajan-253-dk-p345b ucu {DK_UC}; AYNEN) — ana oturum ikisini de yeni ({TABAN_P}) ve eski (t253-p345) kodda UTC + Europe/Istanbul'da YENİDEN ÜRETTİ (dar kontrolün betiği p1-taksit-kenar.mjs; sayılar raporla birebir)", "",
    B1, "", B2, "",
    "## 2. Kullanıcı kararları (S-DKP345B-1 sorusu ve yanıtı; docs/2.5.2-IS-LISTESI.md satır 236, 362, 869; AYNEN)", "",
    SORU[0].replace(" — D BM-253-DKP345B-R", ""), "", YANIT, "", L[236 - 1], "", L[362 - 1], "", L[869 - 1], ""])
for yasak in ("BM-253-", "yedek-ana/", "p345b-rapor", "p345b-istem"):
    assert yasak not in GIRDI.replace("dk-p345b-rapor", "dk-?"), yasak
open(os.path.join(DEVAM, "p345c-girdi.md"), "w", encoding="utf-8").write(GIRDI)

GOREV = f"""# Görev: P345c — dar kontrol dk-p345b'nin iki bulgusu (2.5.3; ajan adı: p345c)
Sen DestekOfis'in 2.5.3 sürümünde P345c düzeltme turunu yapan ajansın. Şu an başka ajan çalışmıyor. Girdi dosyandaki iki bulgu ana oturumca yeniden üretildi; İKİSİNİ de düzelt — başka bir şey yapma (ÖZ ELEŞTİRİ (2) / (4): yeni denetim / özellik ekleme). Dar kontrolün betiği (girdi §1'de anılan p1-taksit-kenar.mjs) yedek dalında: `git show {DK_UC}:docs/kanit/2026-12-14/dk-p345b/p1-taksit-kenar.mjs` — onu KENDİ klasörüne kopyalayıp kullanabilirsin (ROOT=<kod ağacı> TZ=<tz> SONDA=A,B,C,E node …).

## Ortak ilke (KULLANICI KARARLARI S-BRLD-2 = A, F-4 = A, S-DKP345B-1 = A — girdi §2; yeniden sorulmaz)
Devirli dosya devirsiz eşiyle AYNI görünür ve AYNI kapanır: Alacak Yaşlandırma, Vade Gecikme, cari kartı (bakiye, Gecikmiş), Nakit Akış (satır türü ve adı: kart taksiti 'N. taksit'), takvim / Vade Takip, Geciken Taksitler, Taksit Kartları, Mizan 120 / 128 / 129. DEVİRSİZ dosyanın davranışı DEĞİŞMEZ (testle göster: devirsiz çıktılar eski = yeni).

## Madde 1 — ORTA-1 (GERİLEME; girdi §1 ilk bölüm)
Kısmen şüpheli taksitte (cari A: kart 3.000, taksitler 20.09 / 20.10 / 20.11; 25.09 tahsilat 500; 10.12 şüpheli 2.000; K 31.12.2026; rapor günü 05.01.2027) yeni yılın borç sırası şüpheli payı devir parçası (:3k) yerine KARTIN 3. taksitine koyuyor → Nakit Akış / takvimde 'A kart 20.11 500 3. taksit (kalan)' yerine 'A 20.11 500 Tahsil Edilecek Borç'. Beklenen = devirsiz eş ('A kart 2026-11-20 500 plan 3. taksit (kalan)'). Dar kontrolün önerdiği en küçük düzeltme (eşit vadede devir şüpheli parça satırı kart taksitinden önce tutulsun, ya da parçanın sıralama belge tarihi kartınkinden sonra olmasın) yalnız ÖNERİ — kök nedeni kendin doğrula, en dar doğru düzeltmeyi seç. Aynı vadeli iki taksitten biri şüpheli öbürü şüphesizse de aynı.

## Madde 2 — ÖNCE-1 (S-DKP345B-1 = A; girdi §1 ikinci bölüm)
Devirden sonra karta gelen taksit tahsilatı ÖNCE şüpheliye (128) alınmış taksit parçasını kapatır — devirsiz eşte olduğu gibi. Veri (cari C): kart 2.000, taksitler 20.11.2026 / 20.01.2027; 1. taksit şüpheli 1.000; 04.01.2027 karta taksit tahsilatı 400. BEKLENEN (devirsiz eşin kendi sonucu): VG 1.000 · 31–60 600, Gecikmiş 0; Nakit Akış'ta 400 'Tahsil Edilecek Borç' YOK, 'C kart 2027-01-20 1000 2. taksit'. Bugün devirli: VG 600 · 31–60 1.000, Gecikmiş 400. Toplam 1.600 eski = yeni. Kapama yalnız TAKSİT KARTINA gelen tahsilatta değişir; bağsız tahsilat / fatura tahsilatı / şüpheliden tahsilat yolları eski = yeni (testle). Göç gerekiyorsa DUR → 'BAŞ MİMAR KARARI GEREKİYOR'. Muhasebe fişi (120 / 128 hesap hareketi) değişiyorsa ya da devirsiz eşten farklı bir fiş doğuyorsa DUR → 'KULLANICIYA SORULMALI' (ders 43; iki seçenek + öneri).

## Kalıcı test
`test/devir-p4a-yaslandirma-253.test.mjs`'e 'P345c' bölümü: cari A (madde 1) ve cari C (madde 2) — iki dosya (devirli / devirsiz) yan yana; Nakit Akış satırları, takvim, Yaşlandırma, cari kartı, Mizan. Ders 59: 'eski sıra (belge tarihi)', 'parçayı her zaman öne al (şüphesiz taksiti de geçer)', 'tahsilat önce gelecek taksidi kapatır', 'tahsilat parçayı ve taksidi ikisini de kapatır (çift sayım)' yanlış yollarının her biri FARKLI sonuç vermeli — gerekirse ikinci veri (aynı vadeli şüphesiz taksit; tahsilat parçadan büyük) ekle; tablo raporda.

## Alan
`server/lib/obligation-queue.mjs` (borç sırası / holdDoubtful / tahsilatın kapattığı kalem), gerekirse `server/lib/devir/plan.mjs`, `server/lib/obligation-input.mjs`. PARA ÇEKİRDEĞİ → komşuları bütün mutabakat ve güvenilirlik testleri (ders 60) — onları ANA OTURUM koşar; sen değişen alanın testlerini koşarsın. YASAK: `server/lib/devir/apply.mjs`, `server/lib/period.mjs`, `server/lib/devir/kurallar.mjs`, `server/lib/vat-carry.mjs`, `server/routes/invoices.mjs`, `client/**`, `tools/**`, `.github/**`, `test/bagimsiz/**`.

## Kabul
Her yeni / değişen test: yeni kodda iki TZ yeşil; ESKİ kodda ({TABAN_P}, AYRI kopya — ders 23) BEKLENEN NEDENLE kırmızı (madde 1: 'Tahsil Edilecek Borç'; madde 2: Gecikmiş 400). Para çekirdeği: her maddeye 2–3 mutant (ders 59 listesinden). Değişen alanın testleri (`test/devir*.test.mjs`, `test/*yaslandirma*.test.mjs`, `test/*supheli*.test.mjs`, `test/*taksit*.test.mjs`, `test/*obligation*.test.mjs`) iki TZ — 30 dakikayı aşan koşuyu parçala.

{DEVIR_NEDEN}
"""
metin = "\n\n".join([GOREV.rstrip(), hazirlik("p345c", taban=TABAN_P, taban_ne=TABAN_NE), KURALLAR_KULLANICI,
                      kurallar("p345c", taban=TABAN_P, ana_yanit_dk=60), rapor(True)])
yol2 = os.path.join(DEVAM, "p345c-istem.txt")
open(yol2, "w", encoding="utf-8").write(metin + "\n")
print(os.path.join(DEVAM, "p345c-girdi.md"), len(GIRDI), yol2, len(metin))
