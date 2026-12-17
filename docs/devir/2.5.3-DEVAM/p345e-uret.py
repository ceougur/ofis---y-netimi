# 2.5.3 P345e — borç sırası ailesinin SON düzeltme turu (S-DKP345D-FREN = A): dk-p345d'nin üç YÜKSEK bulgusu + devirli ↔ devirsiz İŞLEM MATRİSİ kalıcı testi.
# Kullanım (depo kökünden): python3 -I docs/devir/2.5.3-DEVAM/p345e-uret.py  → docs/devir/2.5.3-DEVAM/p345e-girdi.md, p345e-istem.txt
# Dar kontrolün raporu yedek dalından (claude/ajan-253-dk-p345d ucu fae09bdfe) okunur; 'Kabul'den 'SONRAKİ SÜRÜME'ye AYNEN.
import os, re, subprocess
D = os.path.dirname(os.path.abspath(__file__))
G = {"__name__": "girdi"}
exec(open(os.path.join(D, "girdi-uret.py"), encoding="utf-8").read(), G)
exec(open(os.path.join(D, "ortak.py"), encoding="utf-8").read())
L = G["L"]
TABAN_P = "t253-p345d"
TABAN_NE = "P4a + P3b + P5 + P345b + P345c + P345d birleşim adayı (18d883ebd)"
DK_UC = "fae09bdfe"
DK_C = "050fb73ca"
DK_B = "74cb17b1a"
KANIT = "docs/kanit/2026-12-17/dk-p345d"
def goster(uc, yol):
    r = subprocess.run(["git", "-C", ANA, "show", f"{uc}:{yol}"], capture_output=True, text=True)
    assert r.returncode == 0, r.stderr
    return r.stdout.split("\n")
RAP = goster(DK_UC, f"{DEVAM}/dk-p345d-rapor.md")
i = [k for k, s in enumerate(RAP) if s.startswith("## Kabul (dört bulgu)")]
j = [k for k, s in enumerate(RAP) if s.startswith("## Okunan dosyalar")]
assert len(i) == 1 and len(j) == 1 and i[0] < j[0]
BULGU = "\n".join(RAP[i[0]:j[0]]).strip()
for b in ("## BULGU YÜKSEK-1 (GERİLEME)", "## BULGU YÜKSEK-2 (GERİLEME)", "## BULGU YÜKSEK-3 (GERİLEME)", "## DOĞRULANMADI", "## SONRAKİ SÜRÜME"):
    assert b in BULGU, b
L253 = open(os.path.join(ANA, "docs/devir/2.5.3-IS-LISTESI.md"), encoding="utf-8").read().split("\n")
def tek(bas):
    s = [x for x in L253 if x.startswith(bas)]
    assert len(s) == 1, bas
    return re.sub(r"\s*(;|—)\s*D BM-253-[A-Z0-9-]+", "", s[0])
FREN_D = tek("- S-DKP345D-FREN ")
assert "YANITLANDI" in FREN_D and "MAXIMUM" in FREN_D, FREN_D[:200]
P345D_1 = tek("- S-P345D-1 ")
C1 = tek("- S-DKP345C-1 ")
FREN_C = tek("- S-DKP345C-FREN ")
SORU_B = tek("- S-DKP345B-1 ")
assert L[236 - 1].startswith("- ") and "S-BRLD-2" in L[236 - 1] and L[362 - 1].startswith("- S-BRLD-2") and L[869 - 1].startswith("- BM-SORU-46")
YU = """ANA OTURUM YENİDEN ÜRETTİ (17.12.2026; dar kontrolün senaryo-6 / 8 / 10 / 12a / 12c betikleri ana oturumun KENDİ kopyasında; yeni kod t253-p345d, eski kod t253-p345c, 12a v2.5.2'nin GERÇEK koduyla; TZ=UTC ve Europe/Istanbul; bütün koşular çıkış 0, reddedilen adım yok; iki TZ AYNI). Alacak Yaşlandırma cari satırı [Vadesi Gelmemiş · 1–30 · 31–60 · 61–90 · 90+ · Faturasız · Şüpheli · Toplam]:
- Y1 (1. taksite BAĞLI 400 + Taksit İadesi 400): devirsiz ve eski devirli [1.000 · 0 · 1.000 · 0 · 0 · 0 · 600 · 2.000]; YENİ devirli [600 · 400 · 1.000 · 0 · 0 · 400 · 600 · 2.000]; cari Gecikmiş üçünde 400. Taksit Kartları: devirsiz Ödenen 0 / Kalan 2.000 (taksitler 1.000 · 0 · 1.000 ve 1.000 · 0 · 1.000); YENİ 400 / 1.600 (1. taksit 1.000 · ödenen 400 · kalan 1.000 — Tutar ≠ Ödenen + Kalan); eski 600 / 1.400.
- Y9 (2. taksite BAĞLI 500 + Taksit İadesi 500): devirsiz [1.000 · 0 · 0 · 1.000 · 1.000 · 0 · 1.500 · 3.000]; eski devirli [1.000 · 0 · 0 · 1.500 · 500 · 0 · 1.500 · 3.000]; YENİ [500 · 500 · 0 · 1.000 · 1.000 · 500 · 1.500 · 3.000]; kart devirsiz 0 / 3.000, YENİ 500 / 2.500, eski 1.500 / 1.500.
- K1 (1. taksite BAĞLI çek 400 → karşılıksız): devirsiz ve eski devirli [1.000 · 0 · 1.000 · 0 · 0 · 0 · 600 · 2.000]; YENİ [600 · 400 · 1.000 · 0 · 0 · 400 · 600 · 2.000]; kart devirsiz 0 / 2.000, YENİ 400 / 1.600, eski 600 / 1.400. K2 (aynı çek BAĞSIZ): YENİ = devirsiz.
- Y3 (senaryo-8; devirden sonra 1. taksit 1.000 → 600 + yeni 400'lük taksit 05.12.2026; 03.01.2027'de karta 300): devirsiz ve eski devirli [1.000 · 0 · 700 · 0 · 0 · 0 · 700 · 1.700], Gecikmiş 0; YENİ [1.000 · 100 · 600 · 0 · 0 · 100 · 700 · 1.700], Gecikmiş 0; kart devirsiz 300 / 1.700 (600 · 300 · 300; 400 · 0 · 400; 1.000 · 0 · 1.000), YENİ 400 / 1.600 (600 · 0 · 600; 400 · 400 · 0; 1.000 · 0 · 1.000), eski 1.000 / 1.000.
- Aynı betikte ÖNCEDEN VAR (eski = yeni; gerileme değil): taksit silme — senaryo-8 Y1 devirsiz [1.000 · 0 · 0 · 0 · 700 · 0 · 700 · 1.700] Gecikmiş 0, devirli [700 · 0 · 1.000 · 0 · 0 · 0 · 700 · 1.700] Gecikmiş 300; Y6 devirsiz [0 · 0 · 1.000 · 0 · 700 · 0 · 700 · 1.700], devirli [0 · 0 · 1.700 · 0 · 0 · 0 · 700 · 1.700] (Gecikmiş ikisinde 1.000). Senaryo-8 Y2 (vade değişikliği) eski devirlide farklıydı, YENİ = devirsiz (iyileşme — GERİLEMEMELİ).
- E1–E3 (2.5.2 ile devredilmiş dosya; 2027 işlemleri; ikinci devir 31.12.2027): 2027 ekranları yeni = eski; ikinci devrin şüpheli satırları YENİ ':1k', ESKİ ':1f' (E1 600 · E2 1.100 · E3 600); 2028 Alacak Yaşlandırma 'Faturasız Alacak' YENİ 1.200 (E1 400 · E2 400 · E3 400), ESKİ 3.500 (1.000 · 1.500 · 1.000); dilimler (hepsi 90+), Toplam 6.200, Şüpheli 2.300, bakiye ve Gecikmiş aynı; ön denetim boş, devir tamamlandı."""
KARAR_DOSYA = ("BAŞ MİMAR KARARI (17.12.2026; kullanıcıya gösterildi, değiştirebilir): P345d iki dosyaya daha dokundu ve ikisi kabul edildi — (1) genel defterin devir kimliği ayrıştırması yeni "
               "parça kimliği biçimini (kart payı ':<n>t.<taksit kimliği>'; fatura payı 'k', faturasız pay 'f' aynen) tanıyor, yoksa devir 'Devir Denetimi Tutmadı' ile duruyordu; (2) cari "
               "ekranının vade kalemi okuyucusu devrin kart parçasını atlıyor (parça kartın taksitinde gösterildiği için). Parça kimliği biçimi önceki turda yayımlanmamıştı; 2.5.2 ile "
               "devredilmiş dosyanın eksiz satırı AYNEN (faturasız okunur); göç yok.")
GIRDI = "\n".join([
    f"# P345e — GİRDİ (AYNEN; üretici {DEVAM}/p345e-uret.py)", "",
    f"## 1. Dar kontrol dk-p345d'nin raporu (yedek dalı claude/ajan-253-dk-p345d ucu {DK_UC}; 'Kabul'den 'SONRAKİ SÜRÜME'ye AYNEN; betikler ve ham çıktılar `git show {DK_UC}:{KANIT}/<dosya>`)", "",
    BULGU, "",
    "## 1b. Ana oturumun yeniden üretimi", "", YU, "",
    "## 2. Kullanıcı kararları (sorular ve yanıtlar; AYNEN)", "",
    FREN_D, "", P345D_1, "", C1, "", FREN_C, "", SORU_B, "",
    "KULLANICI YANITI (14.12.2026, AYNEN: \"Önerini uygula\") → S-DKP345B-1 = A.", "",
    "## 3. Önceki turların kararları (bağlam; DEĞİŞMEZ)", "",
    KARAR_DOSYA, "", L[236 - 1], "", L[362 - 1], "", L[869 - 1], ""])
kontrol = GIRDI.replace("dk-p345d-", "dk-?").replace("dk-p345c-", "dk-?")
for yasak in ("BM-253-", "yedek-ana/", "p345d-istem", "p345d-girdi", "p345d-rapor", "p345c-istem", "p345c-girdi"):
    assert yasak not in kontrol, yasak
open(os.path.join(DEVAM, "p345e-girdi.md"), "w", encoding="utf-8").write(GIRDI)

GOREV = f"""# Görev: P345e — borç sırası ailesinin SON düzeltme turu: dk-p345d'nin üç YÜKSEK bulgusu + devirli ↔ devirsiz İŞLEM MATRİSİ (2.5.3; ajan adı: p345e)
Sen DestekOfis'in 2.5.3 sürümünde P345e düzeltme turunu yapan ajansın. Şu an başka ajan çalışmıyor. Bu ailede (devirli borç sırası / şüpheli parça) dar kontrol ÜÇ KEZ üst üste gerileme buldu (dk-p345b, dk-p345c, dk-p345d): her turda bir bulgu kapanırken komşu bir yol bozuldu, çünkü kabul tek tek veriyle yapıldı. Kullanıcı SON bir tur istedi (girdi §2: S-DKP345D-FREN = A): üç bulgu düzeltilir VE devirli ↔ devirsiz eşitliği İŞLEM MATRİSİYLE kalıcı teste bağlanır. Bu turun dar kontrolü de gerileme bulursa kullanıcının kararıyla bu turun kodu ATILIR, yalnız tek satırlık YÜKSEK-3 düzeltmesi alınır ve YÜKSEK-1 / 2 BİLİNEN SINIR olur (B). Asıl iş: GERİLEME GETİRMEYEN düzeltme; matris bunun kanıtı. Başka bir şey yapma (ÖZ ELEŞTİRİ (3) / (4); DÜŞÜK bulgu ve kilitli dönemde taksit silme SONRAKİ SÜRÜME — girdi §1).

## Çalışma sırası (zorunlu)
1. MATRİSİ ÖNCE kur (aşağıda) ve TABAN kodda ({TABAN_P}) koş: hangi hücreler kırmızı? Aynı matrisi t253-p345c'de de koş ve her kırmızı hücreyi 'GERİLEME (p345d ile geldi)' / 'ÖNCEDEN VAR' diye sınıfla — tablo rapora ve commit'e (kanıt). Üç bulgunun hücreleri tabanda BEKLENEN NEDENLE kırmızı olmalı (girdi §1b sayıları); değilse matris yanlış kuruldu — düzelt.
2. Kök nedenleri çöz (girdi §1'in kök neden / öneri satırları yalnız ÖNERİ — kendin doğrula). Yapısal çözüm serbest (ör. parça ↔ taksit eşlemesini devirde donmuş tutar yerine kartın GÜNCEL taksitleri üzerinde devirsizin kapama sırasıyla kurmak) — ölçüt yalnız matris + mevcut testler; tercihini ve gerekçesini raporla.
3. Her değişiklikten sonra matrisin TAMAMI (devirsiz yarısı dahil) + `test/devir-p4a-yaslandirma-253.test.mjs` (P345c / P345d bölümleri) yeşil mi? Bir hücreyi kapatırken öbürü kırmızıya dönerse geri al ve yeniden düşün — gerileme bu ailenin asıl sorunu.
4. Mutantlar (aşağıda), sonra rapor.

## Ortak ilke (KULLANICI KARARLARI S-BRLD-2 = A, F-4 = A, S-DKP345B-1 = A, S-DKP345C-1 = A, S-P345D-1 = A — girdi §2 / §3; yeniden sorulmaz)
Devirli dosya devirsiz eşiyle AYNI görünür ve AYNI kapanır: Alacak Yaşlandırma (her dilim, Faturasız, Şüpheli, Toplam ve rapor toplamları), cari kartı (bakiye, Gecikmiş), Nakit Akış (satır, tarih, tutar, tür / kaynak / ad), takvim / Vade Takip, Geciken Taksitler, Taksit Kartları (Ödenen / Kalan / taksit satırları), Mizan 120 / 128 / 129. DEVİRSİZ dosyanın davranışı DEĞİŞMEZ. Bakiye, Mizan ve cari Gecikmiş bugün de doğru — DEĞİŞMEMELİ. İkinci devir yılın kendi ekranlarını izler (S-P345D-1 = A). 2.5.2 ile devredilmiş dosyanın eksiz şüpheli satırı faturasız okunur (girdi §3 BAŞ MİMAR KARARI).

## Madde 1 — YÜKSEK-1 (GERİLEME; girdi §1 / §1b)
'Hangi Taksite' bağlı tahsilattan sonra Taksit İadesi ya da bağlı çekin karşılıksız çıkması: yeni kod hayalet 'Faturasız Alacak' + 1–30 Gün, fazla Toplam Gecikmiş, Nakit Akış'ta fazladan satır, kartta tutarsız taksit satırı gösteriyor. BEKLENEN = devirsiz eş: Y1 [1.000 · 0 · 1.000 · 0 · 0 · 0 · 600 · 2.000], Gecikmiş 400, Nakit Akış '1. taksit (kalan) 400' + '2. taksit 1.000', kart 0 / 2.000; Y9 [1.000 · 0 · 0 · 1.000 · 1.000 · 0 · 1.500 · 3.000], kart 0 / 3.000; K1 [1.000 · 0 · 1.000 · 0 · 0 · 0 · 600 · 2.000], kart 0 / 2.000; rapor geneli Toplam Gecikmiş ve Faturasız devirsizle aynı. Bağsız yol (R1 / R2 / K2) bugün doğru — GERİLEMEMELİ.

## Madde 2 — YÜKSEK-2 (GERİLEME; girdi §1 / §1b)
Şüpheliye alınmış taksit devirden sonra değişince (tutar küçült + yeni taksit ekle) parçanın bir kısmı hiçbir kalemde görünmüyor. BEKLENEN = devirsiz eş: Y3 [1.000 · 0 · 700 · 0 · 0 · 0 · 700 · 1.700], Gecikmiş 0, kart 300 / 1.700 (600 · 300 · 300; 400 · 0 · 400; 1.000 · 0 · 1.000). Aynı aileden (matrise girer): kartın taksitlere bölünmemiş kalanının (`t.<kart>` parçası) yeni yılda taksite dağıtılması / küçülmesi (girdi §1 DOĞRULANMADI); takvim / Vade Takip'te parçanın kaybı (DOĞRULANMADI); taksit SİLME (girdi §1b — ÖNCEDEN VAR; aynı kök nedenle kapanıyorsa kapat, kapanmıyorsa aşağıdaki 'ÖNCEDEN VAR' kuralı).

## Madde 3 — YÜKSEK-3 (GERİLEME; girdi §1 / §1b)
2.5.2 ile devredilmiş dosyada (eksiz şüpheli satırı) İKİNCİ devir parçayı kalem (`:1k`) yazıyor; 2028 'Faturasız Alacak' 3.500 yerine 1.200. BEKLENEN = eski kod: ikinci devrin şüpheli satırları `:1f` (E1 600 · E2 1.100 · E3 600); 2028 Faturasız 3.500 (E1 1.000 · E2 1.500 · E3 1.000). Parça kimliğini okuyan HER yolu (`git grep -n "supheli" server/` ile çıkar: devir planı, plan okuyucusu, yaşlandırma, borç sırası girdisi, genel defter ayrıştırması, Devir Raporu, Devri Yenile / Geri Al) üç biçim için sına: eksiz (2.5.2), `:<n>k` / `:<n>f`, `:<n>t.<taksit kimliği>` (ve `t.<kart>`); kimlik ayrıştırmasını TEK yardımcıda toplamak serbest (yalnız bu dosyalarda).

## Kalıcı test — İŞLEM MATRİSİ (yeni dosya `test/devir-p345e-matris-253.test.mjs`; ders 58 — kaynak tarayan beş test de koşulur)
- İKİ DOSYA, AYNI İŞLEMLER: DEVİRSİZ (2026 verisi, devir yok) ve DEVİRLİ (aynı 2026 verisi + 31.12.2026 devri; programın kendi devir yolu — mevcut yardımcılar `test/fixtures/devir-d4a-yeni-yil.mjs`, `test/fixtures/devir-d4b1-ortak.mjs`, `test/banka-210-ortak.mjs`); K'den sonraki işlemler iki dosyada AYNI sırayla ve AYNI tarihlerle, programın API'sinden (her yanıtın kodu okunur — ders 3; reddedilen işlem hücreyi geçersiz kılar). Her hücre AYRI cari; tek sunucu çifti; göreli tarih + sahte saat (ders 13; mevcut fikstürlerin NOW / K düzeni). Süre: dosya bu makinede tek TZ ~3 dakikayı geçerse iki dosyaya böl.
- SATIRLAR (2026 durumu): kartın tek taksiti şüpheli; iki taksiti şüpheli; kısmen ödenmiş + şüpheli; kart + aynı vadeli fatura (şüpheli fatura payında — R9 / W3); iki kart aynı vade; kart + Borç Yaz + fatura; kartın taksitlere bölünmemiş kalanı şüpheli (`t.<kart>`); K öncesi bağsız tahsilatla kapanmış taksit; parçadan ESKİ vadeli şüphesiz kalem (RA / X1 — 'program reddeder' DEĞİL); yalnız fatura (kart yok).
- SÜTUNLAR (2027 işlemleri): işlem yok; bağsız tahsilat (parçadan küçük / eşit / büyük); 'Hangi Taksite' bağlı tahsilat (şüpheli taksite / şüphesiz taksite / en eski olmayan parçaya; parçadan küçük / büyük); bağlı tahsilat + Taksit İadesi (tam / kısmi); bağsız tahsilat + iade; bağlı çek → karşılıksız; bağsız çek → karşılıksız; aynı gün tahsilat + iade (ders 31: aynı gün sıra olay sınıfı → yazım sırası); taksit tutarı küçült; taksit böl (küçült + yeni taksit); taksit sil (şüpheli taksit / öbür taksit); vade değiştir; kart kapat; Kapatılacak Fatura ile fatura tahsilatı; tahsilatı düzenle / sil.
  Her satır × her sütun gerekmez — anlamlı ve AYIRT EDİCİ birleşimler (ders 59); hücre listesi testin başında tablo olarak. ÖNCEKİ dar kontrollerin BÜTÜN verileri matrise ya da var olan test bölümlerine girer: dk-p345b A–F (`git show {DK_B}:docs/kanit/2026-12-14/dk-p345b/p1-taksit-kenar.mjs`), dk-p345c R1–RA / X1–X3 (`git show {DK_C}:docs/kanit/2026-12-17/dk-p345c/senaryo-1.mjs`, `senaryo-5.mjs`), dk-p345d Y1–Y9 / K1–K2 / senaryo-8 Y1–Y6 / E1–E3 (`git show {DK_UC}:{KANIT}/senaryo-6.mjs`, `senaryo-8.mjs`, `senaryo-10.mjs`, `senaryo-12a.mjs`, `senaryo-12c.mjs`).
- KARŞILAŞTIRILAN (her hücre, iki TZ): Alacak Yaşlandırma cari satırı (her dilim, Faturasız, Şüpheli, Toplam) ve rapor toplamları (Toplam Gecikmiş, Faturasız, Şüpheli, Toplam); cari kartı bakiye + Gecikmiş; Nakit Akış satırları (cari, tarih, tutar — çoklu küme eşitliği; tür / kaynak / ad da eşit — YALNIZ önceden var olan 'K öncesi fatura kalemi account / Tahsil Edilecek Borç' sınıfı izinli fark: izin testte AÇIK liste, hücre + gerekçe; liste dışı her ad farkı kırmızı); Vade Takip / takvim kalemleri (tarih, tutar); Geciken Taksitler; Taksit Kartları (Ödenen / Kalan; her taksitte vade · tutar · ödenen · kalan · durum; ayrıca her kartın her taksitinde Tutar = Ödenen + Kalan DEĞİŞMEZİ — iki dosyada); Mizan 120 / 128 / 129; WhatsApp / taksit hatırlatmasının hedefleri (sonraki / gecikmiş / son ödeme). Mobil özet borç sırasını okuyorsa (`git grep` ile bak) bir hücre grubunda o da.
- ELLE SAYILAR: üç bulgunun hücrelerinde (Y1, Y9, K1, Y3, E1–E3) girdi §1b'nin DEVİRSİZ sayıları testte AYRICA sayıyla yazılır — devirli = devirsiz karşılaştırması iki tarafın birlikte bozulmasını göremez.
- İKİNCİ DEVİR: matrisin bir alt kümesinde (en az: R9 / W3 benzeri, bağlı + iade, taksit böl, `t.<kart>`) 2027 işlemlerinden sonra ikinci devir (31.12.2027) UYGULANIR; 2028 ekranları: iki kez devredilmiş dosya = hiç devredilmemiş dosya (aynı işlemler) — Alacak Yaşlandırma (dilim, Faturasız, Şüpheli), Gecikmiş, bakiye, Mizan; ön denetim boş, devir durmaz (durursa cümle DEVİR NEDEN DURDU kuralına uygun mu — aşağıda).
- 2.5.2 DOSYASI: eksiz satırlı dosya v2.5.2'nin GERÇEK koduyla üretilir (dar kontrolün senaryo-12a / 12c yolu; kendi kopyan `git worktree add --detach /root/destek-ortam/p345e/v252 v2.5.2` — dar kontrolün /root/destek-ortam/dk-p345d/ altındaki kopyaları SİLİNDİ). Kalıcı testte CI'de v2.5.2 kökü yoksa (depodaki düzeni `git grep -n "D5_V251\\|v2.5.1\\|v2.5.2" test/ .github/` ile oku) hücre ATLANMAZ: 2.5.2 biçimindeki satır programın 2.5.3 devriyle üretilip kimliği 2.5.2 biçimine çevrilen EK denetimle tutulur (elle biçim yalnız ek denetim — CLAUDE.md test kuralı) VE gerçek v2.5.2 koşusu iki TZ'de bir kez koşulur (komut + çıktı kanıtta). Hangi yolu seçtiğini ve gerekçesini raporla.
- DEVİRSİZ DEĞİŞMEZ: matrisin devirsiz yarısı yeni kodda ve tabanda ({TABAN_P}) AYNI çıktıyı verir — bir kez koş, farkı (boş olmalı) kanıta yaz.

## Kabul
- Matris tabanda ({TABAN_P}) üç bulgunun hücrelerinde BEKLENEN NEDENLE kırmızı (Y1 / Y9 / K1 hayalet Faturasız 400 / 500 / 400; Y3 Faturasız 100; E1–E3 `:1k` ve 2028 Faturasız 1.200) — ders 7, 38; t253-p345c sınıflama tablosu raporda.
- Yeni kodda matrisin TAMAMI iki TZ yeşil; `test/devir-p4a-yaslandirma-253.test.mjs` (bütün bölümler) iki TZ yeşil; değişen alanın testleri (`test/devir*.test.mjs`, `test/*yaslandirma*.test.mjs`, `test/*supheli*.test.mjs`, `test/*taksit*.test.mjs`, `test/*obligation*.test.mjs`, Taksit Kartları ve vade / takvim testleri — `git grep` ile) iki TZ yeşil — 30 dakikayı aşan koşuyu parçala.
- ÖNCEDEN VAR çıkan hücre (ör. taksit silme): düzeltmen aynı kök nedenle kapatıyorsa kapat ve raporda 'ÖNCEDEN VAR — kapandı' yaz; kapatmıyorsa hücre testte açık adı ve gerekçesiyle 'bilinen fark' diye İDDİA edilir (sessiz atlama YOK — ders 34) ve raporda 'BAŞ MİMAR KARARI GEREKİYOR' altında sayılarıyla yazılır; yeni kural koyma.
- MUTANTLAR (para çekirdeği; bu turda ortak kuralların '3–5 mutant'ı yerine EN AZ 8; her biri matriste ya da mevcut testte kırmızı): üç kök neden (eksiz kimliği kalem say; bağlı payı iade / karşılıksızla netleme; kısmen eşlenen parçayı bütünüyle gizle) + önceki turların yanlış yolları (parçayı yalnız vadeyle eşle; 'Hangi Taksite' seçimini yok say; artanı kapanmış taksite yaz; kartta parçaya giden tahsilatı gösterme; parçayı her zaman öne al; belge tarihine göre sırala). Yaşayan mutant = eksik hücre → hücre ekle; eşdeğerse gerekçe. Mutant tablosu raporda.
- Kilit: Dönem Kilidi altında (≤ K) tahsilat düzenleme / silme reddi DEĞİŞMEZ (dar kontrolün senaryo-9'u, `git show {DK_UC}:{KANIT}/senaryo-9.mjs`: eski = yeni).
- HIZ (ders 47 / 53): borç sırası Alacak Yaşlandırma, Nakit Akış, takvim ve cari kartının sıcak yolu — öğe başına yeni veri tabanı okuması / SQL YOK, karmaşıklık artmaz; yeni döngü eklediysen raporda yaz (hız ölçümünü ana oturum yapar; kötüleşen birleşmez).

## Alan
`server/lib/obligation-queue.mjs` (borç sırası / parça eşlemesi / tahsilatın kapattığı kalem), `server/lib/receivable-aging.mjs`, `server/lib/devir/plan.mjs` (parça kimliği / şüpheli satırın yazımı), `server/lib/obligation-input.mjs` (ayrıştırma), `server/lib/general-ledger.mjs` (YALNIZ devir kimliği ayrıştırması), `server/routes/accounts.mjs` (YALNIZ vade kalemi okuyucusu), Taksit Kartları satırını hesaplayan sunucu kodu (`git grep` ile bul; yalnız sunucu). Devirsiz kapama yolunu taşıyan ortak koda dokunursan 'DEVİRSİZ DEĞİŞMEZ' kanıtı zorunlu. PARA ÇEKİRDEĞİ → komşuları bütün mutabakat ve güvenilirlik testleri (ders 60) — onları ANA OTURUM koşar. YASAK: `server/lib/devir/apply.mjs`, `server/lib/period.mjs`, `server/lib/devir/kurallar.mjs`, `server/lib/vat-carry.mjs`, `server/routes/invoices.mjs`, `client/**`, `tools/**`, `.github/**`, `test/bagimsiz/**`, göç dosyaları — gerekiyorsa DUR → 'BAŞ MİMAR KARARI GEREKİYOR'. Muhasebe fişi (120 / 128 / 129 hareketi) DEĞİŞMEZ; değişmesi gerekiyorsa DUR → 'KULLANICIYA SORULMALI' (ders 43).

## Süre
Kullanıcıya söylenen bedel ~3–4 saat; 5 saati aşma. ANA YANIT (aşağıdaki kurallar) = matrisin ilk hâli + tabandaki kırmızı tablosu + üç bulgunun düzeltmesi ve onların hücreleri yeşil; matrisin geri kalanı ve mutantlar ANA YANIT'tan sonra sürer. Ana oturum birleştirmeyi SON rapordan sonra yapar (yeniden koşu, komşular, kâhin iki TZ, tam test, hız, ekran yürüyüşü, sonra yeni dar kontrol).

{DEVIR_NEDEN}
"""
metin = "\n\n".join([GOREV.rstrip(), hazirlik("p345e", taban=TABAN_P, taban_ne=TABAN_NE), KURALLAR_KULLANICI,
                      kurallar("p345e", taban=TABAN_P, ana_yanit_dk=90), rapor(True)])
yol2 = os.path.join(DEVAM, "p345e-istem.txt")
open(yol2, "w", encoding="utf-8").write(metin + "\n")
print(os.path.join(DEVAM, "p345e-girdi.md"), len(GIRDI), yol2, len(metin))
