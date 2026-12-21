# 2.5.3 P1e — P1 ailesi kapısının kırmızıları (BM-253-P1-KAPI-TAM): (1) P1'in yazım yolundaki sorgu planı, (2) P1b2'den gelen beş dosyanın kırmızıları (karar mı, hata mı).
# Kaynak metinler AYNEN, çapayla alınır. Kırmızıların ham çıktısı: docs/devir/2.5.3-DEVAM/p1e-kirmizi-ham.txt (ana oturumun 18.12 ayırma koşusu, p1d ağacı, UTC).
# Kullanım (depo kökünden): python3 -I docs/devir/2.5.3-DEVAM/p1e-uret.py  → docs/devir/2.5.3-DEVAM/p1e-girdi.md, p1e-istem.txt
import os
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "ortak.py"), encoding="utf-8").read())

AD = "p1e"
TABAN_P = "t253-p1e-taban"
TABAN_NE = "t253-p1d-b (P1 + P1b2 + P1c + P1d; 71360f6f6) + cari kâhin bakımı 46 (KB-1f, f73cd0280; yalnız test/bagimsiz/cari ve kanıt) + yapım aşaması listesi yeniden üretildi (yalnız G1'in 2 kaydı)"
L253 = "docs/devir/2.5.3-IS-LISTESI.md"
HAM = f"{DEVAM}/p1e-kirmizi-ham.txt"

L = open(L253, encoding="utf-8").read().split("\n")
def tek(bas, *icerir):
    s = [k for k, x in enumerate(L) if x.startswith(bas)]
    assert len(s) == 1, (bas, len(s))
    for k in icerir:
        assert k in L[s[0]], (bas, k)
    return s[0]
def satir(bas, *icerir):
    return L[tek(bas, *icerir)]
def bolum_metin(metin, bas, bitis_bas):
    M = metin.split("\n")
    i = [k for k, s in enumerate(M) if s.startswith(bas)]
    assert len(i) == 1, (bas, len(i))
    i = i[0]
    j = next(k for k in range(i + 1, len(M)) if M[k].startswith(bitis_bas))
    return "\n".join(M[i:j]).rstrip()

# Kapı sonucu: D satırı + girintili devam satırları (AYNEN)
i = tek("- BM-253-P1-KAPI-TAM (", "8.100 test", "7 başarısız")
j = i + 1
while L[j].startswith("  "):
    j += 1
KAPI = "\n".join(L[i:j])
assert "P1 KAYNAKLI" in KAPI and "P1b2 KAYNAKLI" in KAPI, "kapı satırının devamı yok"

KARAR_P1B2 = bolum_metin(open(f"{DEVAM}/p1b2-girdi.md", encoding="utf-8").read(), "## 1. Kullanıcı kararları", "## 2. ")
SP1B21 = satir("- S-P1B2-1 (", "yeniden ileri")
SP1B22 = satir("- S-P1B2-2 (", "S-K32-TEYIT")
SORUP1C = satir("- BM-253-SORU-P1C (", "S-P1C-1 = B", "S-P1B2-2 = A")
P1YK = satir("- BM-253-P1-YK (", "567a44fbc")
P1B2R = satir("- BM-253-P1B2-R (", "86df2821a")
P1B2YK = satir("- BM-253-P1B2-YK (", "32/32")
P1CYK = satir("- BM-253-P1C-YK (", "797/797")
P1DYK = satir("- BM-253-P1D-YK (", "1052/1052")

# Ham çıktıdan 'not ok' blokları (alt test düzeyi) — her biri en çok 40 satır
H = open(HAM, encoding="utf-8").read().split("\n")
bloklar = []
for k, s in enumerate(H):
    if s.lstrip().startswith("not ok ") and "cancelledByParent" not in "\n".join(H[k:k + 8]):
        g = len(s) - len(s.lstrip())
        m = k + 1
        while m < len(H) and m - k < 40 and not (H[m].strip() == "..." and len(H[m]) - len(H[m].lstrip()) == g + 2):
            m += 1
        bloklar.append("\n".join(H[k:m + 1]))
assert len(bloklar) >= 10, len(bloklar)
OZET_HAM = [s for s in H if s.startswith("# tests") or s.startswith("# pass") or s.startswith("# fail") or s.startswith("# cancelled")]

GIRDI = "\n".join([
    "# P1e girdisi (ana oturum üretti; metinler AYNEN)", "",
    f"## 1. P1 ailesi kapısının sonucu ({L253} AYNEN)", "", KAPI, "",
    f"## 2. Kırmızıların ham çıktısı (UTC, p1d ağacı = t253-p1d-b; {HAM}; yalnız 'not ok' blokları, iptal edilen alt testler hariç)", "",
    "```", *OZET_HAM, "```", "",
    *[f"```\n{b}\n```\n" for b in bloklar],
    f"## 3. Kullanıcı kararları — para / kapama kuralları (ders 43; YANITLANDI; AYNEN — senin dayanağın)", "",
    KARAR_P1B2, "", SP1B21, "", SP1B22, "", SORUP1C, "",
    f"## 4. P1 / P1b2 / P1c / P1d — sonuçlar ve ana oturum yeniden koşuları ({L253} AYNEN)", "",
    P1YK, "", P1B2R, "", P1B2YK, "", P1CYK, "", P1DYK, "",
    f"## 5. Önceki girdiler (oku): {DEVAM}/p1-girdi.md, p1b2-girdi.md, p1c-girdi.md, p1d-girdi.md — kararların ve kâhin okumasının tamamı (KB-1b…e 'SÜRÜCÜ İÇİN').", "",
])
open(os.path.join(DEVAM, f"{AD}-girdi.md"), "w", encoding="utf-8").write(GIRDI)

GOREV = f"""# Görev: P1e — P1 ailesi kapısının kırmızıları: yazım yolundaki sorgu planı + P1b2 kırmızıları (2.5.3; ajan adı: p1e; PARA ÇEKİRDEĞİ)
Sen DestekOfis'in 2.5.3 sürümünde P1e paketini yapan düzeltme ajanısın. Şu an başka ajan çalışmıyor. P1 ailesi (P1 iade kesim kaydı, P1b2 KS41 dalları, P1c kapsayan Mevcut Borç kartı + iade iptali, P1d kilit kalkınca küçülme) dört ayrı turda yapıldı; her tur kendi dar testinde yeşildi. Ana oturumun BİR tam `npm test`i (ders 41) 6 dosyada 7 kırmızı buldu (girdi §1, ham çıktı girdi §2); ana oturum dört ağaçta ayırdı: (1) `banka-210-kapi-plan` P1'den geliyor, (2) öbür beş dosya P1b2'den geliyor; P1c / P1d yeni kırmızı getirmedi. Senin işin bu 7 kırmızıyı kapatmak — DOĞRU yoldan. ÖZ ELEŞTİRİ (kullanıcı 10.12.2026; 17.12.2026 AYNEN: "Önerini uygula zaten girdik döngüye yapıp yapıp bozuyoruz"): TEK tur, dar kapsam; yeniden yapılandırma, yardımcı birleştirme YOK; P1 / P1b2 / P1c / P1d'nin kapattığı kayıtlar ve testleri BOZULMAZ.

## Maddeler (her biri raporda madde tablosunda; sıra = öncelik)
1. HIZ — `test/banka-210-kapi-plan.test.mjs` (4 alt test + 'kapı süzgeci — sorgu planı veriyle büyümez'): P1'in yazım yollarına (cari havale tahsilatı, Bu Hesaba Ata, Banka Fişi, Bankaya Tahsile Ver) eklediği iade sorgusu süzgeç yolunda bütün iade kümesini tarıyor (girdi §1 (1)). Düzeltme: sorgu yazılan kaydın kendi faturası / planı üzerinden mevcut indekslerle dar okunsun (ders 47: öğe başına ağır okuma yok, toplam SQL'de); davranış (hangi plan / fatura etkilenir) AYNEN kalır. ÖNCE davranışı sabitleyen hücre (aynı veri, eski sorgu ↔ yeni sorgu aynı plan kümesi — eşdeğerlik). YENİ İNDEKS / GÖÇ gerekiyorsa YAZMA → DUR → 'BAŞ MİMAR KARARI GEREKİYOR' (hangi indeks, neden, EXPLAIN önce / sonra). Test dosyasının bütçesi / beklentisi GEVŞETİLMEZ.
2. P1b2 KIRMIZILARI — beş dosya: `banka-210-gg2-hiz`, `banka-210-hiz-esdegerlik` (tohum 21: motorun tutarlılık denetimi — fatura açık 0 ama bağlı taksit kartı açık / model ile program farklı), `birlesik-tur2-yaris-250` (kapalı karta tahsilat 409, test 200 bekliyor), `iade-kapama-k1` N15 (iade açıkları test 1.000 / 700 bekliyor, gelen 0 / 0), `izt-izleyen-tur-250` P2o (kendi kartı: test 300 bekliyor, gelen 0). Her biri için ÖNCE SINIFLA (ders 6: uyuşmazlık önce hatadır):
   (a) TESTİN BEKLENTİSİ KULLANICI KARARINDAN ESKİ: kırmızı, kullanıcının SONRAKİ bir kararının (girdi §3 — KS41–KS44, S-P1B2-x, S-P1C-1, S-K32-TEYIT) doğrudan sonucu. Kanıt: kararın metni AYNEN + kararın bu veride verdiği sayı (elle hesap) + programın sayısı = o sayı. Yalnız o zaman testin beklentisi kararın sayısına çevrilir; test yorumuna karar kimliği yazılır; eski beklenti silinmez, yorum olarak 'önce' kalır. Bir testi 'kararla değişti' diye gevşetmek (assert silmek, aralığa çevirmek) YASAK — yeni beklenti TEK sayıdır.
   (b) PROGRAM HATASI: hiçbir karar bu sayıyı vermiyor ya da iki kayıt birbiriyle çelişiyor (ör. fatura kapalı, bağlı kart açık; tutarlılık denetimi bozuk). ÖNCE kalıcı hücre (tabanda BEKLENEN NEDENLE kırmızı), sonra düzeltme. Motor (`test/mutabakat/motor.mjs`) programın kendi tutarlılık denetimidir, kâhin değil: modelin değişmesi gerekiyorsa yalnız karar metninden gelir, programa uydurulmaz (ders 40); model değişikliğini ayrı satırda gerekçesiyle yaz.
   (c) KARAR SUSUYOR / İKİ KARAR ÇELİŞİYOR: KODLAMA → DUR → raporda 'KULLANICIYA SORULMALI' (ders 43): soru, iki seçenek + öneri + 'Uç durum böyle kalsın (BİLİNEN SINIR olarak yazılır)' seçeneği, her seçeneğin bu veride verdiği sayı; o dosya kırmızı kalır, öbür maddelere devam.
   Sınıflama tablosu raporda: dosya · alt test · eski beklenti · gelen · sınıf (a / b / c) · dayanak (karar kimliği + AYNEN cümle ya da hata açıklaması) · hangi yanlış kod bu yeni beklentiyi geçerdi (ders 59).
DOKUNMA: d78 (kâhin bakımı 46 ile kapandı; program 408'de KALIR); G1'in 2 kaydı (ayrı paket); muhasebe fişi; borç sırası ailesinin BİLİNEN SINIR'ları (P01 / M45 / D02) ve testlerdeki BİLİNEN FARK listeleri.

## Ortak ilkeler (DEĞİŞMEZ)
- Program değişikliği için ÖNCE kalıcı test hücresi, TABANDA ({TABAN_P}) BEKLENEN NEDENLE kırmızı (iletiyi oku — ders 38); sonra düzeltme. Beklenti değişikliği (sınıf a) için: kararın sayısı elle hesaplanır, hücre eski kodda (P1b2 öncesi: `t253-p1b-taban2`) eski sayıyı, yeni kodda kararın sayısını verir — iki ağaç ayrı kopyada (ders 23).
- DEVİRSİZ dosyada bu maddeler DIŞINDA davranış değişmez; devirli dosya devirsiz eşiyle aynı (F-4 = A).
- Kilit / iade kaydı kuralları AYNEN: S-FARK251-1 = B; S-P1-GOC-1 = B (göç 68 değişmez); YENİ GÖÇ YOK — gerekiyorsa DUR.
- KABUL KOMŞULARI (zorunlu): bu 6 dosya + P1 / P1b2 / P1c / P1d'nin eklediği ve beklentisini değiştirdiği bütün testler (`git diff --name-only t253-d3d..{TABAN_P} -- test/` ile listele; `test/bagimsiz/**` hariç) iki TZ; mutabakat ve güvenilirlik testleri (ders 60) ana oturumda. Cari kâhin koşusu ana oturumda; sen kâhin klasörünü (test/bagimsiz/**) DEĞİŞTİRME, yalnız OKU.

## Kabul
- Madde 1: kapı planı dosyası iki TZ yeşil; eşdeğerlik hücresi yeşil; EXPLAIN önce / sonra raporda.
- Madde 2: her alt test sınıflanmış; (a) ve (b) iki TZ yeşil; (c) varsa soru raporda, dosya kırmızı ve nedeni yazılı.
- Kabul komşuları iki TZ yeşil; 30 dakikayı aşan koşuyu parçala.
- MUTANTLAR (her program düzeltmesi için en az 2; her biri en az bir hücrede kırmızı): ör. eski sorguyu geri koy (tam tarama — plan testi yakalamalı); kart ↔ fatura bağını güncellemeyi atla. Yaşayan mutant = eksik hücre → hücre ekle; eşdeğerse gerekçe.
- HIZ: sıcak yolda yeni toplu okuma / döngü yok; eklediğin her okuma raporda (ana oturum ABBA ölçer — ders 53).

## Alan
`server/routes/plans.mjs`, `server/routes/invoices.mjs`, `server/routes/accounts.mjs` (yalnız madde 1'in sorgusu oradaysa), `server/lib/obligation-queue.mjs`, `server/lib/obligation-input.mjs`, `test/mutabakat/motor.mjs` (yalnız karar metninden), test dosyaları. Öbür üretim dosyaları YASAK (`receivable-aging.mjs`, `devir/**`, `period.mjs`, `general-ledger.mjs`, `migrations.mjs`, `held-replay.mjs`, `whatsapp.mjs`, `client/**`, `tools/**`, `.github/**`, `test/bagimsiz/**`) — gerekiyorsa DUR → 'BAŞ MİMAR KARARI GEREKİYOR'. PARA ÇEKİRDEĞİ → bütün mutabakat ve güvenilirlik testleri (ders 60), kâhin ↔ program, tam test, hız ve ekran yürüyüşü ANA OTURUMCA.

## Süre
Senin payın ~2,5 saat, 3,5 saati aşma. ANA YANIT = madde 2'nin sınıflama tablosu + madde 1'in düzeltmesi ve yeşili (iki TZ); madde 2'nin (a) / (b) düzeltmeleri ve mutantlar ANA YANIT'tan sonra. Dar kontrol P1 + P1b2 + P1c + P1d + P1e farkını BİRLİKTE görecek.
"""

metin = "\n\n".join([GOREV.rstrip(), DEVIR_NEDEN, hazirlik(AD, taban=TABAN_P, taban_ne=TABAN_NE), KURALLAR_KULLANICI,
                      kurallar(AD, taban=TABAN_P, ana_yanit_dk=75), rapor(True)])
yol2 = os.path.join(DEVAM, f"{AD}-istem.txt")
open(yol2, "w", encoding="utf-8").write(metin + "\n")
print(os.path.join(DEVAM, f"{AD}-girdi.md"), len(GIRDI), yol2, len(metin), "blok", len(bloklar))
