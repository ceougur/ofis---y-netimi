# 2.5.2 ana oturum — YAPIM AŞAMASI LİSTESİ farkı (SÜREN ESASLAR 'YAPIM AŞAMASI LİSTESİ KURALI'): eski ↔ yeni; yeni / kapanan / değeri değişen + paket sayıları.
# Kullanım: python3 -I yapim-fark.py <eski.json> <yeni.json>
import json, sys, collections
eski = json.load(open(sys.argv[1], encoding="utf-8"))
yeni = json.load(open(sys.argv[2], encoding="utf-8"))
key = lambda k: (k["senaryo"], k["anahtar"])
E = {key(k): k for k in eski["kayitlar"]}
Y = {key(k): k for k in yeni["kayitlar"]}
print(f"eski {len(E)} · yeni {len(Y)}")
print("paket sayıları (yeni):", collections.Counter(k.get("paket") for k in yeni["kayitlar"]).most_common())
print("paket sayıları (eski):", collections.Counter(k.get("paket") for k in eski["kayitlar"]).most_common())
kapanan = [E[x] for x in E if x not in Y]
yeniler = [Y[x] for x in Y if x not in E]
degisen = [(E[x], Y[x]) for x in Y if x in E and (E[x].get("beklenen") != Y[x].get("beklenen") or E[x].get("program") != Y[x].get("program") or E[x].get("sinif") != Y[x].get("sinif"))]
etiket = [(E[x], Y[x]) for x in Y if x in E and E[x].get("paket") != Y[x].get("paket")]
def kisa(k): return f'{k["senaryo"]} · {k["anahtar"]} · beklenen {json.dumps(k.get("beklenen"), ensure_ascii=False)[:160]} · program {json.dumps(k.get("program"), ensure_ascii=False)[:160]} · {k.get("sinif")} · paket {k.get("paket")}'
print(f"\nKAPANAN {len(kapanan)} (paket: {collections.Counter(k.get('paket') for k in kapanan).most_common()})")
for k in kapanan: print("  -", kisa(k))
print(f"\nYENİ {len(yeniler)} (paket: {collections.Counter(k.get('paket') for k in yeniler).most_common()})")
for k in yeniler: print("  +", kisa(k), "· kural", (k.get("kural") or "")[:200], "· not", (k.get("not") or "")[:200])
print(f"\nDEĞERİ / SINIFI DEĞİŞEN {len(degisen)}")
for a, b in degisen: print("  ~", kisa(a), "\n    →", kisa(b))
print(f"\nPAKET ETİKETİ DEĞİŞEN {len(etiket)}")
for a, b in etiket[:40]: print("  ≠", a["senaryo"], a["anahtar"], ":", a.get("paket"), "→", b.get("paket"))
print("\nAYRIŞTIRILMADI (yeni):", sum(1 for k in yeni["kayitlar"] if k.get("paket") == "AYRIŞTIRILMADI"))
