"""fark251 çıktısının sınıflandırıcısı (ana oturum, 11.12.2026). Her istisna dışı fark ilk görüldüğü adımda, carinin o ana kadarki işlem geçmişinden sınıflanır:
  CIDDI — işlem sonucu ya da bakiye farkı (yeni sınıf; hemen incelenir)
  C     — F / D açığı farkı ve o anki kilit carinin etkin bir iadesinin tarihini kapsıyor (kilit ileri alındı)
  A1    — yalnız kart Toplam / Tahsil Edilen, kilit F'yi kapsamıyor (kilit kalkık): iadeden sonra karta tahsilat yazılmış
  B     — açık taksitler / gecikmiş / kart Kalan (F / D açığı aynı): iadenin kapanış yeri kaydı (iadeden önce ya da sonra yazılmış tahsilat silinmiş / iade sonrası tahsilat + kilit değişti)
  DIGER — yukarıdakilere uymayan (elle incelenir)
Kullanım: python3 -I siniflandir.py <jsonl>...
"""
import json, sys, collections

def sinifla(o):
    plan = o["plan"]
    out = []
    goruldu = set()
    for f in o["farklar"]:
        c = f.get("cari")
        anahtar = (c, f["alan"] if f["alan"] in ("sonuç", "bakiye") else "x")
        if f["alan"] == "sonuç":
            out.append(("CIDDI", f)); continue
        if (c, "ilk") in goruldu and f["alan"] not in ("bakiye",):
            continue
        goruldu.add((c, "ilk"))
        adim = f["adim"]
        k = adim if isinstance(adim, int) else len(plan["adimlar"])
        gecmis = [op for op in plan["adimlar"][:k + 1] if op.get("c") == c or op["tur"] == "kilit"]
        alanlar = {g["alan"] for g in o["farklar"] if g.get("cari") == c and g["adim"] == adim}
        kilit = f.get("kilit")
        y = o["yeni"]
        # carinin o adımdaki etkin iadeleri (yeni koşunun durum kaydı yok — plan + sonuçtan)
        etkin = {}
        for j, op in enumerate(plan["adimlar"][:k + 1]):
            if op.get("c") != c: continue
            sonuc = (y[j + 1].get("sonuc") or {}).get("durum")
            if op["tur"] == "iade" and sonuc == "2xx": etkin[op["no"]] = op["tarih"]
            if op["tur"] == "iptal" and sonuc == "2xx": etkin.pop(op["hedef"], None)
        if "bakiye" in alanlar:
            s = "CIDDI"
        elif alanlar & {"F açığı", "D açığı"}:
            s = "C" if kilit and any(t <= kilit for t in etkin.values()) else "DIGER"
        elif alanlar == {"kart Toplam / Tahsil Edilen"}:
            s = "A1" if not (kilit and kilit >= "2026-12-01") else "DIGER"
        elif alanlar & {"açık taksitler", "gecikmiş", "kart Kalan"}:
            s = "B"
        else:
            s = "DIGER"
        out.append((s, {**f, "alanlar": sorted(alanlar), "gecmis": [f"{op['tur']}{'#' + str(op.get('no', op.get('hedef', ''))) if op['tur'] != 'kilit' else ' ' + str(op.get('gun'))}" + (f" {op.get('tarih', '')}" if op.get('tarih') else '') for op in gecmis]}))
    return out

toplam = collections.Counter()
ornek = {}
for yol in sys.argv[1:]:
    for satir in open(yol, encoding="utf-8"):
        o = json.loads(satir)
        if not o["fark"]: continue
        for s, f in sinifla(o):
            toplam[s] += 1
            ornek.setdefault(s, []).append((o["tohum"], o["tz"], f))
print(dict(toplam))
for s, liste in ornek.items():
    print("==", s, len(liste))
    for t, tz, f in liste[:6]:
        print(f"  tohum {t} {tz} adım {f['adim']} {f.get('op', '')} kilit {f.get('kilit')} cari {f.get('cari')} alanlar {f.get('alanlar', f['alan'])} yeni {f['yeni']} v251 {f['v251']}")
        if f.get("gecmis"): print("     geçmiş:", " | ".join(f["gecmis"]))
