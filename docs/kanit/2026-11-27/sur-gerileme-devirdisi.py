# Devir DIŞI senaryolarda (devir / devri_yenile / devri_geri_al olayı olmayan) taban ↔ yeni sürücü: (1) gerileme.py'nin program.json hükmü, (2) fark.json'un
# karşılaştırma sonucu (ozet + redler + uygulanamayan + adım farkları + rapor satırları) birebir mi. Kullanım: python3 -I <bu> <kök> <taban çıktı> <yeni çıktı>
import glob, json, os, re, subprocess, sys

kok, eski, yeni = sys.argv[1:4]
K = os.path.join(kok, "test", "bagimsiz", "muhasebe", "senaryolar")
devirli = set()
for f in glob.glob(os.path.join(K, "*.json")):
    s = json.load(open(f, encoding="utf-8"))
    if any(o["tur"] in ("devir", "devri_yenile", "devri_geri_al") for o in s["olaylar"]):
        devirli.add(os.path.basename(f)[:-5])
p = subprocess.run([sys.executable, "-I", os.path.join(kok, "test", "bagimsiz", "muhasebe-surucu", "gerileme.py"), eski, yeni], capture_output=True, text=True)
farkli = [l.strip() for l in p.stdout.splitlines() if " FARK: " in l or "ESKİ ÇIKTI YOK" in l]
d_disi_farkli = [l for l in farkli if l.split(" [")[0] not in devirli]
d_ici_farkli = [l for l in farkli if l.split(" [")[0] in devirli]
print(p.stdout.splitlines()[0])
toplam = ayni_f = 0
fark_f = []
for tz in ("UTC", "Europe-Istanbul"):
    for f in sorted(glob.glob(os.path.join(yeni, tz, "*.fark.json"))):
        ad = os.path.basename(f)[:-10]
        if ad in devirli:
            continue
        toplam += 1
        a = json.load(open(os.path.join(eski, tz, ad + ".fark.json"), encoding="utf-8"))
        b = json.load(open(f, encoding="utf-8"))
        for x in (a, b):
            x.pop("bekleyen_olay", None)
        if a == b:
            ayni_f += 1
        else:
            fark_f.append(f"{ad} [{tz}] " + ",".join(k for k in sorted(set(a) | set(b)) if a.get(k) != b.get(k)))
print(f"DEVİR DIŞI program.json (gerileme.py): {toplam} koşu, BİREBİR {toplam - len(d_disi_farkli)}, FARKLI {len(d_disi_farkli)}")
for l in d_disi_farkli:
    print("   ", l[:400])
print(f"DEVİR DIŞI fark.json (karşılaştırma sonucu): {toplam} koşu, BİREBİR {ayni_f}, FARKLI {len(fark_f)}")
for l in fark_f:
    print("   ", l[:400])
print(f"DEVİRLİ (beklenen fark — devir artık ön izlemeyle): {len(d_ici_farkli)} koşu FARKLI / {2 * len(devirli)}")
print(f"\n# tests {toplam * 2}\n# pass {toplam * 2 - len(d_disi_farkli) - len(fark_f)}\n# fail {len(d_disi_farkli) + len(fark_f)}\n# cancelled 0\n# skipped 0\n# todo 0")
sys.exit(1 if d_disi_farkli or fark_f else 0)
