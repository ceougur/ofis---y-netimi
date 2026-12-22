# 2.5.3 P345b — dk-p345'in YÜKSEK-1 (P4a: taksit kartındaki şüpheli payı) ve ORTA-2 (P3b: kilit reddinin 1. adımı) düzeltmesi: girdi (AYNEN) + görev metni.
# Kullanım (depo kökünden): python3 -I docs/devir/2.5.3-DEVAM/p345b-uret.py  → docs/devir/2.5.3-DEVAM/p345b-girdi.md, p345b-istem.txt
# Dar kontrolün raporu yedek dalından (claude/ajan-253-dk-p345 ucu ff8fbe73f) okunur; bölümler AYNEN.
import os, subprocess
D = os.path.dirname(os.path.abspath(__file__))
G = {"__name__": "girdi"}
exec(open(os.path.join(D, "girdi-uret.py"), encoding="utf-8").read(), G)
exec(open(os.path.join(D, "ortak.py"), encoding="utf-8").read())
L = G["L"]
TABAN_P = "t253-p345"
TABAN_NE = "P2 ailesi birleşim adayı (t253-p2-brl) + P4a + P3b + P5 birleşim adayı (d1e6a4dd3)"
DK_UC = "ff8fbe73f"
r = subprocess.run(["git", "-C", ANA, "show", f"{DK_UC}:{DEVAM}/dk-p345-rapor.md"], capture_output=True, text=True)
assert r.returncode == 0, r.stderr
RAP = r.stdout.split("\n")
def bolum(bas, bitis):
    i = [k for k, s in enumerate(RAP) if s.startswith(bas)]
    assert len(i) == 1, (bas, len(i))
    j = next(k for k in range(i[0] + 1, len(RAP)) if RAP[k].startswith(bitis))
    return "\n".join(RAP[i[0]:j]).strip()
B1 = bolum("## BULGU 1 — YÜKSEK", "## BULGU 2")
B2 = bolum("## BULGU 2 — ORTA", "## BULGU 3")
assert L[236 - 1].startswith("- ") and "S-BRLD-2" in L[236 - 1] and L[362 - 1].startswith("- S-BRLD-2") and L[869 - 1].startswith("- BM-SORU-46")
GIRDI = "\n".join([
    f"# P345b — GİRDİ (AYNEN; üretici {DEVAM}/p345b-uret.py)", "",
    f"## 1. Dar kontrol dk-p345'in bulguları (rapor, yedek dalı claude/ajan-253-dk-p345 ucu {DK_UC}; AYNEN) — ana oturum ikisini de yeni (t253-p345) ve eski (t253-p2-brl) kodda UTC + Europe/Istanbul'da YENİDEN ÜRETTİ (sayılar raporla birebir)", "",
    B1, "", B2, "",
    "## 2. Kullanıcı kararları (docs/2.5.2-IS-LISTESI.md satır 236, 362, 869; AYNEN)", "",
    L[236 - 1], "", L[362 - 1], "", L[869 - 1], ""])
open(os.path.join(DEVAM, "p345b-girdi.md"), "w", encoding="utf-8").write(GIRDI)

GOREV = f"""# Görev: P345b — dar kontrolün iki bulgusu (2.5.3; ajan adı: p345b)
Sen DestekOfis'in 2.5.3 sürümünde P345b düzeltme turunu yapan ajansın. Şu an başka ajan çalışmıyor. Girdi dosyandaki iki bulgu ana oturumca yeniden üretildi; İKİSİNİ de düzelt — başka bir şey yapma (ÖZ ELEŞTİRİ (2) / (4): yeni denetim / özellik ekleme).

## Madde 1 — YÜKSEK-1 (P4a; KULLANICI KARARI S-BRLD-2 = A, F-4 = A — girdi §2; yeniden sorulmaz)
Taksit kartındaki (plan) şüpheli alacak payı devirde kalemlere BÖLÜNSÜN ve her parça kendi TAKSİT VADESİNİ alsın — devirli Alacak Yaşlandırma = devirsiz (kartın kayıt günü DEĞİL).
Girdi verisi: kart 3.000 (Kayıt Tarihi 01.09.2026; taksitler 20.09 / 20.10 / 20.11, 1.000'er), şüpheli 2.000 (10.12.2026), K 31.12.2026, rapor günü 05.01.2027 → BEKLENEN (devirsiz programın
kendi sonucu): 90+ 1.000 · 61–90 1.000 · 31–60 1.000, Vade Gecikme 107; bugün devirli 90+ 2.000 · 61–90 0 · 31–60 1.000, Vade Gecikme 126. Toplam, bakiye, gecikmiş, Mizan 120 / 128 eski = yeni.
Hangi taksitlerin şüpheli payına girdiğini SEN seçme: devirsiz programın kendi borç sırasındaki payından oku (P4a'nın faturalı / borç kalemleri için kullandığı yol). Kalıcı teste bu veriyi ekle
(`test/devir-p4a-yaslandirma-253.test.mjs`); ders 59: 'kartın kayıt günü', 'ilk taksit', 'son taksit', 'tek parçaya birleştirme' yanlış yollarının her biri FARKLI dilim vermeli (tablo raporda).
İkinci veri: aynı caride bir taksit kartı + bir fatura, şüpheli payı ikisine yayılıyor. Devri Yenile ve Devir Raporu'nda aynı kırılım.

## Madde 2 — ORTA-2 (P3b; ileti — PARA / DEFTER / KİLİT KURALI DEĞİŞMEZ)
Dönem kilidi reddinin dört alanlı iletisinde 1. adım 'Kaydı <kilit+1> ya da sonraki bir tarihle girin' var olan kaydı DEĞİŞTİREN yollarda (fatura iptali, kart aktarımı, Silinenler'den geri getirme,
düzenleme, silme) yanlış yöne gönderiyor. ÖNERİ UYGULANIR (ÖNERİYİ UYGULA; baş mimar kararı): 1. adım NÖTR yazılır — 'Yeni bir kayıt giriyorsanız tarihini <kilit+1> ya da sonraki bir gün seçin.'
(tek yardımcıda; yol başına bayrak YOK); 2. adım, gidilecek yer ve 'Verileriniz değişmedi.' AYNEN. Yanıt kodu, `code`, `lockedUntil` ve ret kararları eski = yeni (testle). Beklentisi bu cümleyi
içeren testleri (`git grep` ile bul — birim ve e2e) BİLEREK güncelle (ders 28; listesi raporda), değişen e2e'leri koş.

## Alan
Madde 1: `server/lib/devir/plan.mjs` (şüpheli payın kalemlere bölünmesi), gerekirse `server/lib/obligation-input.mjs` / `server/lib/receivable-aging.mjs` (yalnız kart parçasının okunması).
Madde 2: `server/lib/period.mjs` (dört alanlı kilit iletisi yardımcısı). YASAK: `server/lib/devir/apply.mjs` (P5 — kapandı), `server/lib/vat-carry.mjs`, `server/lib/obligation-queue.mjs`,
`server/routes/invoices.mjs`, `client/**`, `tools/**`, `.github/**`, `test/bagimsiz/**`. Göç gerekiyorsa DUR → 'BAŞ MİMAR KARARI GEREKİYOR'.

## Kabul
Her yeni / değişen test: yeni kodda iki TZ yeşil; ESKİ kodda ({TABAN_P}, AYRI kopya — ders 23) BEKLENEN NEDENLE kırmızı (madde 1: 90+ 2.000; madde 2: eski cümle). Para çekirdeği: madde 1'e 2–3 mutant
(kayıt günü / ilk taksit / tek parça). Değişen alanın testleri (`test/devir*.test.mjs`, `test/*kilit*.test.mjs`, `test/*yaslandirma*.test.mjs`, beklentisi güncellenen testler) iki TZ.

{DEVIR_NEDEN}
"""
metin = "\n\n".join([GOREV.rstrip(), hazirlik("p345b", taban=TABAN_P, taban_ne=TABAN_NE), KURALLAR_KULLANICI,
                      kurallar("p345b", taban=TABAN_P, ana_yanit_dk=60), rapor(True)])
yol2 = os.path.join(DEVAM, "p345b-istem.txt")
open(yol2, "w", encoding="utf-8").write(metin + "\n")
print(os.path.join(DEVAM, "p345b-girdi.md"), len(GIRDI), yol2, len(metin))
