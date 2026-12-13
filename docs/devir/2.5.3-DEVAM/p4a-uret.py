# 2.5.3 P4a — Devirli yaşlandırma dilimleri: girdi (AYNEN) + görev metni.
# Kullanım (depo kökünden): python3 -I docs/devir/2.5.3-DEVAM/p4a-uret.py  → docs/devir/2.5.3-DEVAM/p4a-girdi.md, p4a-istem.txt
# Satır numaraları 13.12.2026'da docs/2.5.2-IS-LISTESI.md ve docs/devir/2.5.3-PLAN-TASLAK.md üzerinde doğrulandı (assert'ler aşağıda).
import os
D = os.path.dirname(os.path.abspath(__file__))
G = {"__name__": "girdi"}
exec(open(os.path.join(D, "girdi-uret.py"), encoding="utf-8").read(), G)
exec(open(os.path.join(D, "ortak.py"), encoding="utf-8").read())

TABAN_P4A = "t253-p2-brl"
TABAN_NE = "çalışma dalı (Dalga 0 + DZ1 + KB-1 + KB-2 + H1 / H1b + küçük tur 1) + P2 ailesi (P2 … P2e) birleşim adayı"

# B 228 / 235 / 236; C 361 / 362 (S-BRLD-1 / -2); D 869 (BM-SORU-46: F-4 = A); D 783 (BM-UD4586-DVR-1 — devirsiz eş)
assert "UX-7" in G["L"][228 - 1] and "S-BRLD-1" in G["L"][235 - 1] and "S-BRLD-2" in G["L"][236 - 1]
assert G["L"][361 - 1].startswith("- S-BRLD-1") and G["L"][362 - 1].startswith("- S-BRLD-2")
assert G["L"][869 - 1].startswith("- BM-SORU-46") and "F-4 = A" in G["L"][869 - 1]
assert G["L"][783 - 1].startswith("- BM-UD4586-DVR-1")
assert G["P"][278 - 1].startswith("**P4a") and G["P"][456 - 1].startswith("**F-4")

p = {"baslik": "P4a — Devirli yaşlandırma dilimleri", "plan": [(278, 283), (456, 466)], "B": [235, 236, 228], "CD": [361, 362, 869, 783]}
yol, boy = G["uret"]("p4a", p)
print(yol, boy)

GOREV = f"""# Görev: P4a — Devirli yaşlandırma dilimleri (2.5.3; ajan adı: p4a)
Sen DestekOfis'in 2.5.3 sürümünde P4a paketini yapan düzeltme ajanısın. Kullanıcı 2.5.3 planını 12.12.2026'da onayladı; planın F-4 sorusu ÖNERİYLE yanıtlandı (iş listesi D BM-SORU-46, AYNEN: "önerilerinin hepsini uygun" — F-4 = A: S-BRLD-1 = A belge günü esas; S-BRLD-2 = A şüpheli devir satırı kalemlere bölünür). Bu iki kural KULLANICI KARARIDIR (ders 43) — yeniden sorulmaz, değiştirilmez. Şu an başka ajan çalışmıyor; ama başka paketin alanına (girdi dosyandaki çakışma tablosu) GİRME.

## Maddeler (girdi dosyasında AYNEN; yalnız bunlar)
1. B 235 / S-BRLD-1 = A — BELGE GÜNÜ ESAS: K'de (devir kesim günü) açık kalan ALIŞTAN İADE belgesi Alacak Yaşlandırma'da belge gününe göre dilimlenir —
   DEVİRSİZ dosya da devirli dosya da aynı dilimi gösterir. Örnek (girdi): 16.12.2026 açık alıştan iade 120, rapor günü 05.01.2027 → İKİ dosyada '1–30 Gün'
   (bugün devirsiz 'Vadesi Gelmemiş', devirli '1–30 Gün'; bakiye ve defter ikisinde de aynı — DEĞİŞMEZ). Yani bu maddede devirsiz dosyanın raporu DEĞİŞİR;
   önce bugünkü devirsiz davranışın nereden geldiğini koddan oku (iade belgesinin vadesi / günü hangi alandan okunuyor) ve yalnız alış iadesinin dilimini
   değiştir — satış faturası, satıştan iade, ödeme / tahsilat dilimleri DEĞİŞMEZ (testle göster).
2. B 236 / S-BRLD-2 = A — ŞÜPHELİ DEVİR SATIRI KALEMLERE BÖLÜNÜR: şüpheli alacak payı birden çok kaleme düşen caride devir (ve Devri Yenile, Devir Raporu)
   şüpheli açılışı kalemlere böler; devirli yaşlandırma = devirsiz. Örnek (girdi): 1.000 (20.08) + 1.000 (20.11), şüpheli 1.500, rapor günü 05.01.2027 →
   devirsiz 90+ 1.000 / 31–60 1.000; bugün devirli 90+ 1.500 / 31–60 500 → yeni kodda devirli = devirsiz. Toplam, gecikmiş, bakiye, defter (128 / 129 / 120)
   DEĞİŞMEZ. Şüpheli payın kalemlere hangi sırayla düştüğünü ÖNCE devirsiz programın kendi hesabından oku (devirsiz dosya beklenendir — ders 5) — sırayı sen
   seçme; devirsiz hesabın okunamadığı bir durum çıkarsa KODLAMA → 'KULLANICIYA SORULMALI'.
3. B 228 (UX-7): Alacak Yaşlandırma'da şüpheli alacak devirlide 'Faturasız Alacak' sütununda da görünüyor (toplam aynı) → devirsizdeki sütunda görünsün.
   Madde 2 bunu kendiliğinden kapatıyorsa ayrıca kod yazma; kapattığını testle göster.

## Alan
`server/lib/receivable-aging.mjs`, `server/lib/devir/apply.mjs` + `renew.mjs` + `report.mjs` (yalnız şüpheli devir satırının kalemlere bölünmesi ve onun
rapor satırı). YASAK: `server/routes/invoices.mjs`, `server/lib/obligation-queue.mjs` (P1 / P1b / G1), `server/routes/ledger.mjs`, `server/lib/lock-guide.mjs`,
`server/lib/devir/preflight.mjs` / `iletiler.mjs` (P3b), `server/lib/vat-carry.mjs` ve KDV yolu (P2 — kapandı), `client/assets/hof-devir*.js` (P3a — kapandı;
Devir Raporu'nda yeni satır gerekiyorsa yalnız sunucunun rapor verisi), `tools/**`, `.github/**`, `test/bagimsiz/**`. Göç (migration) gerekiyorsa DUR →
'BAŞ MİMAR KARARI GEREKİYOR' (gerekçe + seçenekler). Devirli dosyanın DEFTER içeriği (fiş tutarları, hesap bakiyeleri) DEĞİŞMEZ — yalnız şüpheli açılışın
kalem kırılımı ve yaşlandırma okuması.

## Kabul (kâhin — ders 5 / 40 / 59)
Beklenen = DEVİRSİZ dosya + kullanıcı kararı: aynı veriyle iki kopya kurulur — birinde devir yapılır, öbüründe yapılmaz; ESKİ kod ({TABAN_P4A}, AYRI kopya) ve
yeni kod her ikisinde koşar.
- Madde 1: yeni kodda devirli = devirsiz = '1–30 Gün' 120; eski kodda devirsiz 'Vadesi Gelmemiş' (BEKLENEN NEDENLE kırmızı). Aynı veride bir SATIŞTAN İADE ve
  bir açık satış faturası da olsun — onların dilimi eski = yeni.
- Madde 2: yeni kodda devirli 90+ 1.000 / 31–60 1.000 = devirsiz; eski kodda devirli 90+ 1.500 / 31–60 500 (kırmızı). İkinci veri (ders 59): üç kalem ve şüpheli payı
  bir kalemi tam, birini kısmen kapsayan durum + K'den sonra şüpheliden tahsilat; 'en eski kaleme yığma', 'en yeni kaleme yığma', 'orantılı dağıtma' yanlış
  yollarının her biri bu verilerin en az birinde FARKLI sayı vermeli — DERS 59 TABLOSU raporda.
- Devri Yenile sonrası ve Devir Raporu'nda şüpheli satırları aynı kırılımla; İKİNCİ devir (yeni yıl → bir sonraki yıl) durmaz ve kırılım taşınır.
- 2.5.2 ile devredilmiş dosya: 2.5.2'nin GERÇEK koduyla (v2.5.2 etiketi, AYRI kopya) devredilmiş dosyayı yeni kodla aç — devir yeniden yapılmadan yaşlandırma ne
  gösteriyor, yaz (kullanıcı: 2.5.2 ile devir yapan müşteri yok; bu yüzden yalnız 'çökmüyor, sayılar tutarlı' yeter, devirsizle aynılık ARANMAZ).
- Toplam, gecikmiş, bakiye, Mizan (120 / 128 / 129) iki kopyada AYNI ve eski = yeni (testle). Ekrana dokunan değişiklikte ekran görüntüsü ÖNCE / SONRA, BAKILIR.
- Para çekirdeği: 3–5 mutant (bölme sırası, dilim sınırı günü, alış iadesi ↔ satıştan iade karışması).

{DEVIR_NEDEN}
"""

metin = "\n\n".join([GOREV.rstrip(), hazirlik("p4a", taban=TABAN_P4A, taban_ne=TABAN_NE), KURALLAR_KULLANICI,
                      kurallar("p4a", taban=TABAN_P4A, ana_yanit_dk=90), rapor(True)])
yol2 = os.path.join(DEVAM, "p4a-istem.txt")
open(yol2, "w", encoding="utf-8").write(metin + "\n")
print(yol2, len(metin))
