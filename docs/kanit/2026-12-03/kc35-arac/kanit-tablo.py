"""kc35: kanıt klasöründeki kc35-*.json özet tablosu (Markdown).
python3 -I kanit-tablo.py <klasör>"""
import glob
import json
import os
import sys

print("| Koşu | TZ | Commit | Başladı (UTC) | Süre (s) | Çıkış | Test / geçen / başarısız / iptal / atlanan | Hüküm |")
print("|---|---|---|---|---|---|---|---|")
for p in sorted(glob.glob(os.path.join(sys.argv[1], "kc35-*.json"))):
    d = json.load(open(p, encoding="utf-8"))
    o = d.get("ozet") or {}
    ad = d["ad"]
    tz = "İstanbul" if ad.endswith("-ist") else ("UTC" if ad.endswith("-utc") else "?")
    print("| %s | %s | %s | %s | %s | %s | %s / %s / %s / %s / %s | %s |" % (
        ad[:-4] if tz != "?" else ad, tz, d["commit"][:9], d["basladi"][11:19], d["sure_sn"], d["cikis_kodu"],
        o.get("toplam"), o.get("gecen"), o.get("basarisiz"), o.get("iptal"), o.get("atlanan"), d["hukum"]))
