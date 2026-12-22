# 2.5.3 P345f — S-DKP345E-FREN = A: dk-p345e YÜKSEK-A (GERİLEME) tek satırlık dar düzeltme + matrise parçasız devir kartı hücreleri.
# Kullanım (depo kökünden): python3 -I docs/devir/2.5.3-DEVAM/p345f-uret.py  → docs/devir/2.5.3-DEVAM/p345f-girdi.md, p345f-istem.txt
# Dar kontrolün raporu yedek dalından (claude/ajan-253-dk-p345e ucu 6fa9ebcca) okunur; bulgu bölümleri ve NE ARA AYNEN.
import os, re, subprocess
D = os.path.dirname(os.path.abspath(__file__))
G = {"__name__": "girdi"}
exec(open(os.path.join(D, "girdi-uret.py"), encoding="utf-8").read(), G)
exec(open(os.path.join(D, "ortak.py"), encoding="utf-8").read())
L = G["L"]
TABAN_P = "t253-p345e"
TABAN_NE = "P345e turu (dc8ab2e08; kod 11d8965f2, test 22401d5f4)"
DK_UC = "6fa9ebcca"
KANIT = "docs/kanit/2026-12-17/dk-p345e"
def goster(uc, yol):
    r = subprocess.run(["git", "-C", ANA, "show", f"{uc}:{yol}"], capture_output=True, text=True)
    assert r.returncode == 0, r.stderr
    return r.stdout.split("\n")
RAP = goster(DK_UC, f"{DEVAM}/dk-p345e-rapor.md")
def bolum(bas, son):
    i = [k for k, s in enumerate(RAP) if s.startswith(bas)]
    j = [k for k, s in enumerate(RAP) if s.startswith(son)]
    assert len(i) == 1 and len(j) == 1 and i[0] < j[0], (bas, son)
    return "\n".join(RAP[i[0]:j[0]]).strip()
BAS = "\n".join(RAP[0:[k for k, s in enumerate(RAP) if s.startswith("## BULGU YÜKSEK-A")][0]]).strip()
BULGU = bolum("## BULGU YÜKSEK-A", "## KULLANICIYA SORULMALI")
NEARA = bolum("## NE ARA", "## BAŞ MİMAR YORUMLARI")
for b in ("## BULGU YÜKSEK-C", "## BULGU ORTA-D", "## YORUM (5) SINIFI", "| N45 |", "| N53 |", "E5"):
    assert b in BULGU, b
L253 = open(os.path.join(ANA, "docs/devir/2.5.3-IS-LISTESI.md"), encoding="utf-8").read().split("\n")
def tek(bas):
    s = [x for x in L253 if x.startswith(bas)]
    assert len(s) == 1, bas
    return re.sub(r"\s*(;|—)\s*D BM-253-[A-Z0-9-]+", "", s[0])
FREN_E = tek("- S-DKP345E-FREN ")
assert "YANITLANDI" in FREN_E and "Önerini uygula" in FREN_E, FREN_E[:200]
P345E_1 = tek("- S-P345E-1 ")
assert "YANITLANDI" in P345E_1
SINIR_1 = tek("- BİLİNEN SINIR (S-P345E-1 ")
SINIR_2 = tek("- BİLİNEN SINIR (S-DKP345E-FREN ")
FREN_D = tek("- S-DKP345D-FREN ")
P345D_1 = tek("- S-P345D-1 ")
C1 = tek("- S-DKP345C-1 ")
SORU_B = tek("- S-DKP345B-1 ")
assert L[236 - 1].startswith("- ") and "S-BRLD-2" in L[236 - 1] and L[362 - 1].startswith("- S-BRLD-2")
YU = """ANA OTURUM YENİDEN ÜRETTİ (17.12.2026; dar kontrolün n-matris.mjs betiği ana oturumun KENDİ kopyasında; yeni kod t253-p345e, eski kod t253-p345d; SADECE=N31,N38,N45,N47,N48,N49,N52,N53, ikinci devir kapalı; TZ=UTC ve Europe/Istanbul; bütün adımlar 200, reddedilen adım yok; iki TZ AYNI). Alacak Yaşlandırma cari satırı [Vadesi Gelmemiş · 1–30 · 31–60 …]:
- Yeni kodda devirli ≠ devirsiz hücreler: N31, N38, N45, N47, N48, N49, N53. Eski kodda (t253-p345d) yalnız N31, N38. N52 iki kodda da fark yok.
- N45: devirsiz [800 · 0 · 1.000], cari Gecikmiş 1.000; YENİ devirli [1.000 · 0 · 800], Gecikmiş 800.
- N53: devirsiz [700 · 0 · 800], Gecikmiş 800; YENİ [1.000 · 0 · 500], Gecikmiş 500.
- N48: devirsiz [600 · 0 · 900], Gecikmiş 900; YENİ [1.000 · 0 · 500], Gecikmiş 500.
- N31: 'Faturasız Alacak' YENİ 200, ESKİ 300, devirsiz 0 (YÜKSEK-C ÖNCEDEN VAR).
- ORTA-D ve yorum (5) biçimleri ana oturumca yeniden üretilmedi (ÖNCEDEN VAR; kullanıcı kararıyla BİLİNEN SINIR — §2).
- Aynı gün ana oturum: P345e matrisi yeni kodda iki TZ 17 / 17, eski kodda (t253-p345d) 6 / 11 beklenen nedenle; dk-p345d senaryoları yeni kodda devirli = devirsiz (yalnız önceden var 'account' adı)."""
GIRDI = "\n".join([
    f"# P345f — GİRDİ (AYNEN; üretici {DEVAM}/p345f-uret.py)", "",
    f"## 1. Dar kontrol dk-p345e'nin raporu (yedek dalı claude/ajan-253-dk-p345e ucu {DK_UC}; başlık, bulgu bölümleri ve NE ARA AYNEN; betikler ve ham çıktılar `git show {DK_UC}:{KANIT}/<dosya>`)", "",
    BAS, "", BULGU, "", NEARA, "",
    "## 1b. Ana oturumun yeniden üretimi", "", YU, "",
    "## 2. Kullanıcı kararları (sorular ve yanıtlar; AYNEN)", "",
    FREN_E, "", P345E_1, "", SINIR_1, "", SINIR_2, "",
    "NOT: dar kontrolün önerdiği S-DK345E-1 (yorum (5) sınıfında yeniden dağıtım) SORULMADI — kullanıcının S-P345E-1 = A + D ve S-DKP345E-FREN = A (EK) kararları bu sınıfı BİLİNEN SINIR yaptı; yeniden dağıtım (C) müşteri bildirirse 2.5.4.", "",
    "## 3. Önceki turların kararları (bağlam; DEĞİŞMEZ)", "",
    FREN_D, "", P345D_1, "", C1, "", SORU_B, "", L[236 - 1], "", L[362 - 1], ""])
kontrol = GIRDI.replace("dk-p345e-", "dk-?").replace("dk-p345d-", "dk-?")
for yasak in ("BM-253-", "yedek-ana/", "p345e-istem", "p345e-girdi", "p345e-rapor", "p345d-istem", "p345d-girdi"):
    assert yasak not in kontrol, yasak
open(os.path.join(DEVAM, "p345f-girdi.md"), "w", encoding="utf-8").write(GIRDI)
GOREV = f"""# Görev: P345f — dk-p345e YÜKSEK-A (GERİLEME) dar düzeltmesi + matrise parçasız devir kartı hücreleri (2.5.3; ajan adı: p345f)
Sen DestekOfis'in 2.5.3 sürümünde P345f düzeltme turunu yapan ajansın. Şu an başka ajan çalışmıyor. Borç sırası / şüpheli parça ailesinde dar kontrol DÖRT KEZ üst üste gerileme buldu; sonuncusu (dk-p345e, girdi §1 YÜKSEK-A): P345e'nin iade / karşılıksız netleme bloğu şüpheli parçası OLMAYAN devir kartında da çalışıyor. Kullanıcı kararı (girdi §2, S-DKP345E-FREN = A): taban {TABAN_P} kalır, YALNIZ bu blok şüpheli parçalı karta daraltılır, matrise parçasız devir kartı hücreleri eklenir, tek dar kontrol koşulur; o da gerileme bulursa bu turun kodu ATILIR (B). Bu yüzden iş DAR ve KÜÇÜK: başka bulgu kapatma, yeniden yapılandırma, yardımcı birleştirme YOK (ÖZ ELEŞTİRİ (3) / (4)).

## Çalışma sırası (zorunlu)
1. Matris dosyası `test/devir-p345e-matris-253.test.mjs`'i oku (kendi düzenini, devirsiz eş kurulumunu, ELLE SAYILAR ve BİLİNEN FARK bölümlerini). Yeni hücreleri ÖNCE yaz ve TABANDA ({TABAN_P}) koş: YÜKSEK-A hücreleri girdi §1 tablosundaki YENİ devirli sayılarla (BEKLENEN NEDEN: devirli ≠ devirsiz, ör. N45 Gecikmiş 800 ≠ 1.000) kırmızı olmalı; aynı hücreler t253-p345d'de (AYRI kopya) yeşil olmalı — ikisi de değilse hücre yanlış kuruldu, düzelt. Tablo rapora ve kanıta.
2. Düzeltme: `server/lib/obligation-queue.mjs` içindeki netleme bloğunun koşulu (dar kontrol: `:1186` `if (targets.length && (devirParts.length || card.payments.some(p => p.line.devirOpening)))`) yalnız şüpheli parçası olan kartta çalışacak biçimde daraltılır (öneri: `targets.length && devirParts.length`); parçasız devir kartı t253-p345d'deki yoldan (devirsiz kural 3 ile aynı sonuç) gider. Koşulun öbür sonuçlarını `git grep` + okuma ile çıkar (aynı koşula bağlı kilit sınırı geri alma vb.) ve raporda yaz. Kod farkı tek satırı belirgin aşıyorsa DUR → raporda 'BAŞ MİMAR KARARI GEREKİYOR' (neden, önerdiğin fark).
3. YÜKSEK-C İÇİN `neg` HESABINA DOKUNULMAZ (girdi §1'in YÜKSEK-A öneri cümlesinin ikinci yarısı ve YÜKSEK-C önerisi bu turda UYGULANMAZ — kullanıcı kararıyla BİLİNEN SINIR). ORTA-D, yorum (5), WhatsApp {{Son Ödeme}} ve S-P345E-1 sınıfı bu turda YOK.
4. Matrisin TAMAMI (eski 17 test + yeni hücreler) ve `test/devir-p4a-yaslandirma-253.test.mjs` iki TZ yeşil; mutantlar; rapor.

## Ortak ilke (KULLANICI KARARLARI S-BRLD-2 = A, S-DKP345B-1 = A, S-DKP345C-1 = A, S-P345D-1 = A — girdi §2 / §3; yeniden sorulmaz)
Devirli dosya devirsiz eşiyle AYNI görünür ve AYNI kapanır: Alacak Yaşlandırma (her dilim, Faturasız, Şüpheli, Toplam ve rapor toplamları), cari kartı (bakiye, Gecikmiş), Nakit Akış, takvim / Vade Takip, Geciken Taksitler, Taksit Kartları (Ödenen / Kalan / taksit satırları), Mizan 120 / 128 / 129. DEVİRSİZ dosyanın davranışı DEĞİŞMEZ. İstisna yalnız girdi §2'deki BİLİNEN SINIR'lar.

## Kalıcı test — matrise ek (aynı dosya; ders 58 — kaynak tarayan beş test de koşulur)
- PARÇASIZ DEVİR KARTI hücreleri (şüpheli YOK; kart 2.000, Kayıt 01.10.2026, 20.11.2026 / 20.01.2027 1.000'er, K'de karta bağsız 500): girdi §1 tablosunun N45, N47, N48, N49, N52, N53 ve L03 (Dönem Kilidi) hücreleri, devirsiz eşiyle. Ayrıca AYIRT EDİCİ komşular (ders 59): K'de bağsız yerine 'Hangi Taksite' BAĞLI tahsilatlı parçasız kart + 2027 bağlı tahsilat + iade; K'de hiç tahsilatı olmayan (devir açılışı olmayan) kart + aynı işlem (fark beklenmez — eski kod yolu); parçasız kart + bağlı tahsilat + iade + ikinci devir (31.12.2027; 2028 ekranları hiç devredilmemiş eşle).
- KARŞILAŞTIRILAN: matrisin mevcut karşılaştırma kümesi AYNEN (Alacak Yaşlandırma cari satırı + rapor toplamları, cari kartı bakiye + Gecikmiş, Nakit Akış, takvim, Geciken Taksitler, Taksit Kartları + Tutar = Ödenen + Kalan değişmezi, Mizan 120 / 128 / 129, WhatsApp hedefleri).
- ELLE SAYILAR: N45 / N48 / N53 hücrelerinde girdi §1 / §1b'nin DEVİRSİZ sayıları testte AYRICA sayıyla (N45 [800 · 0 · 1.000] Gecikmiş 1.000; N48 [600 · 0 · 900] Gecikmiş 900; N53 [700 · 0 · 800] Gecikmiş 800; taksit Ödenen / Kalan tablodaki gibi).
- 2.5.2 DOSYASI (girdi §1 E5: 2. taksite bağlı 300 + iade 600): fikstür `test/fixtures/p345e-v252/` v2.5.2'nin GERÇEK koduyla üretildi (`uret.mjs.txt`). Parçasız kart hücresini fikstüre v2.5.2'nin GERÇEK koduyla yeniden üreterek ekle (kendi kopyan `git worktree add --detach {SP}/p345f/v252 v2.5.2`; elle biçim yalnız ek denetim) ve devirsiz eşle karşılaştır; mevcut fikstür hücrelerinin sayıları DEĞİŞMEZ (değişirse DUR, raporla). Yeniden üretim olmuyorsa E5'i iki TZ bir kez koş (komut + çıktı kanıtta) ve gerekçeyi yaz.
- BİLİNEN FARK (girdi §2 kullanıcı kararları): YÜKSEK-C (N31 / N38 / N39), ORTA-D (N33, ikinci devir), yorum (5) biçimleri (N40–N44, N42 rapor Toplam Gecikmiş +500 dahil) testte AÇIK listede, hücre + bugünkü sayı + gerekçe ('BİLİNEN SINIR — kullanıcı kararı S-DKP345E-FREN / S-P345E-1') ile İDDİA edilir; sessiz atlama YOK (ders 34). Bu hücrelerin bugünkü sayıları ({TABAN_P}) senin düzeltmenle DEĞİŞMEMELİ — değişirse raporda önce → sonra yaz (koşul daralmasının etkisi).
- DEVİRSİZ DEĞİŞMEZ: matrisin devirsiz yarısı yeni kodda ve tabanda AYNI çıktı (fark boş — kanıtta).

## Kabul
- Yeni hücreler tabanda ({TABAN_P}) BEKLENEN NEDENLE kırmızı, t253-p345d'de yeşil (iletiler okunur — ders 7, 38); yeni kodda matrisin TAMAMI iki TZ yeşil; `test/devir-p4a-yaslandirma-253.test.mjs` iki TZ yeşil; değişen alanın testleri (`test/*obligation*.test.mjs`, `test/devir*.test.mjs`, `test/*yaslandirma*.test.mjs`, `test/*supheli*.test.mjs`, `test/*taksit*.test.mjs`, iade / karşılıksız çek testleri — `git grep` ile) iki TZ yeşil — 30 dakikayı aşan koşuyu parçala.
- dk-p345d'nin üç bulgusunun hücreleri (Y1, Y9, K1, Y3, E1–E3 — matrisin mevcut ELLE SAYILAR'ı) yeni kodda yeşil KALIR — şüpheli parçalı kartta blok çalışmaya devam eder.
- MUTANTLAR (en az 4; her biri yeni hücrelerde ya da matriste kırmızı): koşulun eski hâli (`|| …devirOpening`); koşulu tümden kaldır (blok hiç çalışmasın → Y1 / Y9 / K1 kırmızı olmalı); koşulu `devirOpening`'e çevir; bağlı payı iade ile netlemeyi parçasız kartta da yap (başka yoldan). Yaşayan mutant = eksik hücre → hücre ekle; eşdeğerse gerekçe. Tablo raporda.
- HIZ: sıcak yolda yeni okuma / döngü yok (koşul daralması hızı düşürmez; yazdığın her ek raporda).

## Alan
YALNIZ `server/lib/obligation-queue.mjs` (koşul) ve test dosyaları (`test/devir-p345e-matris-253.test.mjs`, `test/fixtures/p345e-v252/**`, gerekirse yeni yardımcı test dosyası). Öbür her üretim dosyası YASAK (`receivable-aging.mjs`, `devir/plan.mjs`, `devir/apply.mjs`, `period.mjs`, `general-ledger.mjs`, `routes/**`, `client/**`, `tools/**`, `.github/**`, `test/bagimsiz/**`, göç dosyaları) — gerekiyorsa DUR → 'BAŞ MİMAR KARARI GEREKİYOR'. Muhasebe fişi DEĞİŞMEZ. PARA ÇEKİRDEĞİ → komşular (bütün mutabakat ve güvenilirlik testleri — ders 60) ANA OTURUMCA koşulur; sen komşu listesini `git grep` ile çıkarıp rapora yaz.

## Süre
Kullanıcıya söylenen bedel ~2 saat (ana oturumun yeniden koşusu ve dar kontrol dahil); senin payın ~1–1,5 saat, 2 saati aşma. ANA YANIT = yeni hücreler + tabanda kırmızı tablosu + tek satırlık düzeltme + hücreler yeşil (iki TZ); mutantlar ve 2.5.2 fikstürü ANA YANIT'tan sonra. Ana oturum birleştirmeyi SON rapordan sonra yapar (yeniden koşu, komşular, kâhin iki TZ, tam test, hız, ekran yürüyüşü, sonra yeni dar kontrol).

{DEVIR_NEDEN}
"""
metin = "\n\n".join([GOREV.rstrip(), hazirlik("p345f", taban=TABAN_P, taban_ne=TABAN_NE), KURALLAR_KULLANICI,
                      kurallar("p345f", taban=TABAN_P, ana_yanit_dk=60), rapor(True)])
yol2 = os.path.join(DEVAM, "p345f-istem.txt")
open(yol2, "w", encoding="utf-8").write(metin + "\n")
print(os.path.join(DEVAM, "p345f-girdi.md"), len(GIRDI), yol2, len(metin))
