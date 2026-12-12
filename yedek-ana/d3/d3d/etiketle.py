# d3d YAPIM-ASAMASI etiketlemesi (ana oturum, D BM-253-YAPIM-D3D). Kullanım: python3 -I etiketle.py <YAPIM-ASAMASI.json>
# Beklenen: tam 9 kayıt — 7 KS41 gecikmiş farkı (P1) + 2 ayrı POS iadesi kaleminin Kalan'ı (G1). Başka kayıt varsa YAZMAZ, çıkış 1.
import json, sys

yol = sys.argv[1]
ham = open(yol, encoding="utf-8").read()
dosya = json.loads(ham)
if json.dumps(dosya, indent=1, ensure_ascii=False) + "\n" != ham:
    sys.exit("✗ gidiş-dönüş aynı değil — biçim korunamaz, YAZILMADI")

P1 = "2.5.3 P1 — iadenin kestiği taksit kaydı (KS41)"
G1 = "2.5.3 G1 — ayrı POS iadesi kaleminin Kalan'ı (plan 212 (3))"
P1_NOT = ("KB-1 bakımı (41) KS41: iadenin kestiği taksit kaydı kâhinin kuyruğunu değiştirdi, gecikmiş farkı bundan; kural metnindeki "
          "S92 / S93 2.5.1'in Ç5-B işaretidir — etiket ana oturumca P1 (D BM-253-YAPIM-D3D)")
G1_NOT = ("KB-1 1.7 (KS39-1 = A) kâhinin Kalan susmasını kaldırdı; ayrı POS iadesi kaleminin hesap satırında Kalan alanı yok — "
          "aynı sınıfın 2.5.2 kayıtları BILINEN'de (BM-KALEM-KALAN); plan 212 (3) G1 kapatır (D BM-253-YAPIM-D3D)")
BEKLENEN = {
    ("k40-22", "k1:cari:PK3:gecikmis"): (P1, P1_NOT),
    ("k40-23", "k1:cari:PK2:gecikmis"): (P1, P1_NOT),
    ("k41-01", "k1:cari:A3:gecikmis"): (P1, P1_NOT),
    ("k41-01", "k2:cari:A3:gecikmis"): (P1, P1_NOT),
    ("k41-01", "k3:cari:A3:gecikmis"): (P1, P1_NOT),
    ("k41-02", "k1:cari:SA:gecikmis"): (P1, P1_NOT),
    ("k41-03", "k3:cari:KR:gecikmis"): (P1, P1_NOT),
    ("d94", "k1:hareket:i2:kalan"): (G1, G1_NOT),
    ("k41-07", "k1:hareket:i2:kalan"): (G1, G1_NOT),
}
if P1 not in dosya.get("paketler", []) or G1 not in dosya.get("paketler", []):
    sys.exit("✗ dosyanın paket listesinde P1 / G1 yok — YAZILMADI")

def onek(senaryo):
    p = senaryo.split("-")
    return "-".join(p[:2]) if p[0].startswith("k") else p[0]

gorulen, beklenmeyen = set(), []
for e in dosya["kayitlar"]:
    ad = (onek(e["senaryo"]), e["anahtar"])
    if ad not in BEKLENEN:
        beklenmeyen.append(f'{e["senaryo"]} {e["anahtar"]} paket={e["paket"]} program={e["program"]!r} kâhin={e["beklenen"]!r}')
        continue
    gorulen.add(ad)
eksik = sorted(set(BEKLENEN) - gorulen)
if beklenmeyen or eksik or len(dosya["kayitlar"]) != len(BEKLENEN):
    for b in beklenmeyen: print("BEKLENMEYEN", b)
    for k in eksik: print("EKSİK", *k)
    sys.exit(f"✗ kayıt kümesi beklenenden farklı ({len(dosya['kayitlar'])} kayıt) — YAZILMADI")

for e in dosya["kayitlar"]:
    paket, not_ = BEKLENEN[(onek(e["senaryo"]), e["anahtar"])]
    print(f'{e["senaryo"]} {e["anahtar"]}: {e["paket"]!r} → {paket!r} (program {e["program"]!r} · kâhin {e["beklenen"]!r})')
    e["paket"] = paket
    e["not"] = not_
open(yol, "w", encoding="utf-8").write(json.dumps(dosya, indent=1, ensure_ascii=False) + "\n")
print(f"✓ {len(dosya['kayitlar'])} kayıt etiketlendi: P1 {sum(e['paket'] == P1 for e in dosya['kayitlar'])}, G1 {sum(e['paket'] == G1 for e in dosya['kayitlar'])}")
