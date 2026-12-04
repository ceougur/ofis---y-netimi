"""Y35-7 (G8) etiketli GÖ kayıtlarının carisinin türü (S-PG-6 / Y35-7: etiket yalnız Tedarikçi / Diğer carinin ödeme kaleminde).
kullanım: python3 -I etiket-tur.py <kök> <yapım listesi>"""
import json, os, sys, collections
kok, liste = sys.argv[1:3]
Y = json.load(open(liste))["kayitlar"]
say = collections.Counter()
for r in Y:
    b = r["beklenen"]
    if not (isinstance(b, dict) and b.get("label") == "Verilen Avans (Karşılığı Girilmedi)"):
        continue
    s = json.load(open(os.path.join(kok, "test/bagimsiz/cari/senaryolar", r["senaryo"] + ".json")))
    turler = {a["ad"]: a.get("tur", "<yok: varsayılan>") for a in s["adimlar"] if a.get("islem") == "cari_ac"}
    # tablo_yukle ile gelen cariler
    cari = b.get("cari")
    hid = r["anahtar"].split(":")[-1]
    adim = next((a for a in s["adimlar"] if str(a.get("id")) == hid), None)
    t = turler.get(cari, "<cari_ac yok>")
    say[t] += 1
    print(r["senaryo"][:28], r["anahtar"], "cari", cari, "tür", t, "| adım", json.dumps(adim, ensure_ascii=False)[:140])
print(say)
