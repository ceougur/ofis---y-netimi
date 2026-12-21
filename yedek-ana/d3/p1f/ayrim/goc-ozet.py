# 2.5.3 P1f AYRIM 2 — kos-goc.sh çıktılarının özeti: her kurgu × her koşu × her evre için kart Kalan, F açığı, bakiye, gecikmiş (yeni / eski anlam), iade kayıtları.
# Kullanım: python3 -I goc-ozet.py <ayrim klasörü>
import json
import sys
from pathlib import Path

A = Path(sys.argv[1])
KOSULAR = ["v252-v252", "goc-v252-p1f1", "goc-v252-p1f", "yerli-c030", "yerli-p1f1", "yerli-b2", "yerli-p1f"]
EVRELER = ["1-acilis-1502", "2-ikinci-acilis-1503", "3-kilit-kalkti-1503", "4-kilit-yeniden-1503"]
veri = {}
for k in KOSULAR:
    f = A / f"goc-{k}-UTC.json"
    try:
        veri[k] = json.loads(f.read_text(encoding="utf-8"))
    except Exception as e:  # okunamayan "bilinmiyor" (ders 4)
        veri[k] = {"HATA": f"okunamadı: {e}"}
for k in KOSULAR:
    if "HATA" in veri[k]:
        print(f"!! {k}: {str(veri[k]['HATA'])[:300]}")
kurgular = []
for k in KOSULAR:
    for e in EVRELER:
        for ad in (veri[k].get("phases", {}).get(e) or {}):
            if not ad.startswith("_") and ad not in kurgular:
                kurgular.append(ad)
for ad in kurgular:
    print(f"\n=== {ad}")
    for e in EVRELER:
        print(f"  -- {e}")
        for k in KOSULAR:
            r = (veri[k].get("phases", {}).get(e) or {}).get(ad)
            if r is None:
                print(f"    {k:15s} yok")
                continue
            iade = "; ".join(f"{i.get('durum')} açık {i.get('acik')} kayıt {i.get('kayit')}" + (f" legacy {i.get('legacy')}" if i.get("legacy") else "") for i in r.get("iade", []))
            print(f"    {k:15s} kalan {r.get('kalan')} · F {r.get('F')} · bakiye {r.get('bakiye')} · gecikmiş {r.get('gecikmisBorc')} / eski {r.get('gecikmisEski')} · taksit {r.get('taksit')} · iade [{iade}]")
