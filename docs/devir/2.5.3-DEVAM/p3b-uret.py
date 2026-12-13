# 2.5.3 P3b — Dönem Kilidi iletileri: girdi (AYNEN) + görev metni.
# Kullanım (depo kökünden): python3 -I docs/devir/2.5.3-DEVAM/p3b-uret.py  → docs/devir/2.5.3-DEVAM/p3b-girdi.md, p3b-istem.txt
# Satır numaraları 13.12.2026'da doğrulandı (assert'ler aşağıda).
import os
D = os.path.dirname(os.path.abspath(__file__))
G = {"__name__": "girdi"}
exec(open(os.path.join(D, "girdi-uret.py"), encoding="utf-8").read(), G)
exec(open(os.path.join(D, "ortak.py"), encoding="utf-8").read())

TABAN_P3B = "t253-p2-brl"
TABAN_NE = "çalışma dalı (Dalga 0 + DZ1 + KB-1 + KB-2 + H1 / H1b + küçük tur 1) + P2 ailesi (P2 … P2e) birleşim adayı"
L, P = G["L"], G["P"]
assert "MM-2" in L[219 - 1] and "UX-8" in L[229 - 1] and "UX-9" in L[230 - 1] and "UX-11" in L[232 - 1]
assert "KİLİT TUR 4a" in L[186 - 1] and "(4) BM-SUR8-R" in L[212 - 1] and "BM-KTAPOS2-19" in L[208 - 1] and "KİLİT 4a DAR KONTROLÜ" in L[190 - 1]
assert "BM-MSUX-R" in L[641 - 1][:40] and "BM-SUR8-R" in L[620 - 1][:40] and L[306 - 1].startswith("- S-DKK4A-1")
assert P[307 - 1].startswith("| **P3b**") and P[542 - 1].startswith("- Kilit iletilerinin (P3b)")

p = {"baslik": "P3b — Dönem Kilidi iletileri", "plan": [(307, 307), (542, 542)], "B": [219, 230, 229, 186, 232, 212, 208, 190], "CD": [641, 620, 306]}
yol, boy = G["uret"]("p3b", p)
print(yol, boy)

GOREV = f"""# Görev: P3b — Dönem Kilidi iletileri (2.5.3; ajan adı: p3b)
Sen DestekOfis'in 2.5.3 sürümünde P3b paketini yapan düzeltme ajanısın (iletiler ve görünüm — PARA / DEFTER / KİLİT KURALI DEĞİŞMEZ). Kullanıcı 2.5.3 planını 12.12.2026'da onayladı; 13.12.2026'da P4a ile AYNI ANDA başlatılmanı istedi (AYNEN: "başlat"). P4a aynı anda çalışıyor (alanı: `server/lib/receivable-aging.mjs`, `server/lib/devir/apply.mjs` / `renew.mjs` / `report.mjs`) — o dosyalara DOKUNMA.

## Maddeler (girdi dosyasında AYNEN; yalnız bunlar)
1. B 219 (MM-2) + B 230 (UX-9): Dönem Kilidi reddi iletilerinin yönlendirmesi tutarlı olsun — girdi dosyasındaki ÖNERİ uygulanır (ÖNERİYİ UYGULA kuralı;
   para yok): devredilmiş kilitli güne kayıt reddinde ve kilidi kaldırma reddinde önce 'Devri Yenile' (geç gelen belge), sonra 'Devri Geri Al' (yapısal hata)
   sırası; devir gününden ileri alınan kilidin reddi ve yeni yıldaki kilit reddi de DÖRT ALANLI biçimde (eski kısa biçim kalmaz). Önce bütün kilit reddi
   yollarını `git grep` ile çıkar (rapor: yol · bugünkü biçim · yeni biçim); hangisinin dört alanlı olduğunu koddan oku, biçimi taklit etme — aynı yardımcıyı kullan.
2. B 229 (UX-8): devir ön denetim iletisinin 'Nereye' yolunda 'Tüm Raporlar' basamağı ve raporun TAM adı (programdaki menü / pencere adıyla birebir — ekrandan oku).
3. B 186 (a)(b)(c): (a) Dönem Kilidi kartında ret yazısı ile Kilidi Kaldır nedeni birlikte görününce birbirine çok benzeyen iki uzun paragraf → tek, ayırt edilir
   anlatım; (b) Mutabakat 'Bilgi' satırı izinli geri almadan sonra dönemi o fişin DÜZELTTİĞİ günle yazsın (girdi örneği: fişin düzelttiği gün 31.12.2025 iken
   'Kilitli Dönem: 31.01.2026 ve Öncesi' yazıyor; fark sayısı DEĞİŞMEZ); (c) Dönem Kilidi tarih kutusu programın öbür tarih kutularıyla aynı biçimde.
4. B 232 — YALNIZ Dönem Kilidi tarih kutusu boyutu (46 px → komşuları 40–44 px, yazı 13–14 px; ders 57 tablosu + e2e hesaplanmış stil denetimi). KDV Mahsup
   dönem seçicisi SENİN DEĞİL.
5. B 212 (4) — YALNIZ 'Kural Farkı Düzeltme Fişi Fiş …' iletisindeki 'Fiş' yinelenmesi. Sürücü / kâhin maddeleri SENİN DEĞİL.
6. B 208 — YALNIZ kilit reddinde stok izi için 'devir açılış satırıdır' cümlesi (iz açılış değil, bekleyen POS izi — ileti netleştirme). Stok sütunu ve ölü cümleler
   SENİN DEĞİL (P4b / P2 — kapandı).
7. B 190 (d): 'başka türde bir hata gelince Dönem Kilidi kartında eski ret yazısı kalabilir' (DOĞRULANMADI) — önce ekranda yeniden üret; üretilirse düzelt +
   e2e; üretilemezse nasıl denediğini yaz, kod yazma.
Planın açık sorusu (girdi §2, satır 542): kilit iletileri devir sözlüğünde mi kilit rehberinde mi — önce koddan oku, rapora yaz; değişikliği iletinin BULUNDUĞU yerde yap.

## Alan
`server/lib/lock-guide.mjs`, `server/routes/ledger.mjs` (yalnız kilit iletisi / ret gövdesi), Dönem Kilidi kartı ve Mutabakat 'Bilgi' satırının istemci
dosyaları, kilit reddini üreten öbür yollar (yalnız ileti metni / biçimi), `server/lib/devir/iletiler.mjs` (yalnız madde 2'nin 'Nereye' metni ve kilit iletisi
oradaysa o). YASAK: `server/lib/receivable-aging.mjs`, `server/lib/devir/apply.mjs` / `renew.mjs` / `report.mjs` (P4a), `server/routes/invoices.mjs`,
`server/lib/obligation-queue.mjs` (P1b / G1), `server/lib/vat-carry.mjs`, `tools/**`, `.github/**`, `test/bagimsiz/**`. Kilidin KURALI (hangi gün, kim, neye
izin) DEĞİŞMEZ — yanıt kodu, red / izin kararı, defter ve fark sayıları eski = yeni (testle). Göç YOK.

## Kabul (ders 5 / 40 / 57 / 59)
Beklenen = girdi dosyasındaki MS/UX önerisi ve B metinleri (kodu görmeden yazılmış) + eski kod: her red yolu için ESKİ kod ({TABAN_P3B}, AYRI kopya) ve yeni kodda
aynı istek → yanıt kodu ve red kararı AYNI, ileti yeni biçimde (eski kodda yeni beklentinin BEKLENEN NEDENLE kırmızısı). Ders 59: madde 1'in testleri her red
yolunu ayrı ayrı sınar (yalnız birini düzeltip öbürünü eski bırakan kod geçmemeli); madde 3 (b)'nin verisinde fişin düzelttiği gün ile şimdiki kilit günü FARKLI
ay. Ekranda: önce / sonra ekran görüntüleri (Dönem Kilidi kartı, kilit reddi penceresi, Mutabakat), BAKILIR; iletiler YAZIM DÜZENİ'ne uyar (cümleler cümle
düzeninde, adlar programdaki adla birebir). Kullanıcıya iç kod / İngilizce ileti gösterilmez.

{DEVIR_NEDEN}
"""

metin = "\n\n".join([GOREV.rstrip(), hazirlik("p3b", taban=TABAN_P3B, taban_ne=TABAN_NE), KURALLAR_KULLANICI,
                      kurallar("p3b", taban=TABAN_P3B, ana_yanit_dk=90), rapor(True)])
yol2 = os.path.join(DEVAM, "p3b-istem.txt")
open(yol2, "w", encoding="utf-8").write(metin + "\n")
print(yol2, len(metin))
