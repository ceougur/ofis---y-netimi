# 2.5.3 P1 — d3d yapım aşaması listesinden P1'e ayrılan kâhin ↔ program farklarını p1-yapim.md'ye yazar (ana oturum).
# Kullanım: python3 -I docs/devir/2.5.3-DEVAM/p1-yapim-uret.py <d3d ağacı> <üretim saati UTC>
# Okur: <ağaç>/test/bagimsiz/cari/YAPIM-ASAMASI.json (paketi P1 olan kayıtlar) ve o kayıtların senaryo dosyaları (açıklama + adımlar AYNEN).
import json, os, sys

AGAC, SAAT = sys.argv[1], sys.argv[2]
PAKET = "2.5.3 P1 — iadenin kestiği taksit kaydı (KS41)"
DEVAM = os.path.dirname(os.path.abspath(__file__))
yapim = json.load(open(os.path.join(AGAC, "test/bagimsiz/cari/YAPIM-ASAMASI.json"), encoding="utf-8"))
kayitlar = [k for k in yapim["kayitlar"] if k["paket"] == PAKET]
assert kayitlar, "P1 paketli kayıt yok"
assert not [k for k in yapim["kayitlar"] if k["paket"] == "AYRIŞTIRILMADI"], "AYRIŞTIRILMADI kayıt var (ayrıştırılmadan yazılmaz)"
diger = sorted({k["paket"] for k in yapim["kayitlar"]} - {PAKET})

s = [f"# P1 — d3d yapım aşaması listesinden P1'e ayrılan kâhin ↔ program farkları (ana oturum, 12.12.2026 {SAAT} UTC)", "",
     "Kaynak: t253-d3d ağacında `node test/bagimsiz/cari/kos.mjs --yapim-asamasi-yaz` (TZ=Europe/Istanbul, varsayılan koşu: bütün elle senaryolar + rastgele tohum 1–2) "
     f"→ test/bagimsiz/cari/YAPIM-ASAMASI.json; bu dosya o listenin paketi \"{PAKET}\" olan {len(kayitlar)} kaydını AYNEN verir.",
     f"Listenin öbür paketleri (P1'in işi DEĞİL; dokunma): {', '.join(diger) if diger else 'yok'}.", "",
     "Nasıl kapanır: P1'in kodu her kaydı kâhinle aynı sayıya getirir; kapanan kayıt YAPIM listesinden SİLİNİR (koşucu 'YAPIM AŞAMASI KAPANDI — listeden silin' der; "
     "liste yalnız küçülür). Değeri değişen ya da listede olmayan yeni fark BAŞARISIZ'dır (yeni farkı listeye eklemek YASAK — ana oturuma raporla). "
     "Kâhinin beklentisi, senaryo dosyaları ve BILINEN.json DEĞİŞMEZ (test/bagimsiz/** yasak). Doğrulama: `npm run test:kahin-cari` (iki TZ).", "",
     "## Kayıtlar", ""]
for i, k in enumerate(kayitlar, 1):
    s += [f"{i}. `{k['senaryo']}` · `{k['anahtar']}` — kâhin {json.dumps(k['beklenen'], ensure_ascii=False)} · program {json.dumps(k['program'], ensure_ascii=False)} · sınıf {k['sinif']}",
          f"   - kâhinin kuralı: {k['kural']}"]
    if k.get("not"):
        s.append(f"   - not: {k['not']}")
s += ["", "## Senaryolar (kâhinin senaryo dosyasından AYNEN: açıklama, dayanak, adımlar)", ""]
for ad in sorted({k["senaryo"] for k in kayitlar}):
    d = json.load(open(os.path.join(AGAC, "test/bagimsiz/cari/senaryolar", f"{ad}.json"), encoding="utf-8"))
    s += [f"### {ad} (bugün {d.get('bugun')})", "", d.get("aciklama", ""), "", f"dayanak: {json.dumps(d.get('dayanak'), ensure_ascii=False)}", "", "adımlar:"]
    s += [f"- `{json.dumps(a, ensure_ascii=False)}`" for a in d["adimlar"]]
    s.append("")
open(os.path.join(DEVAM, "p1-yapim.md"), "w", encoding="utf-8").write("\n".join(s).rstrip() + "\n")
print(f"p1-yapim.md: {len(kayitlar)} kayıt, {len({k['senaryo'] for k in kayitlar})} senaryo; öbür paketler: {diger}")
