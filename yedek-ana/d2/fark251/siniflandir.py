"""fark251 çıktısının sınıflandırıcısı (ana oturum, 11.12.2026; hayalet8'in hedefli yeniden üretiminden sonra). Her carinin İLK istisna dışı farkı, o ana kadarki işlem
geçmişinden (planın adımları + YENİ koşunun işlem sonuçları) sınıflanır. Sınıflar:
  CIDDI  — işlem sonucu ya da bakiye farkı (yeni sınıf; hemen incelenir)
  E6-D   — caride hiç etkin iade yok; açık taksit / gecikmiş farkı: Dönem Kilidi bir kart tahsilatını kapsıyor (2.5.1'de kilit, kilitten önceki tahsilatın taksit dağılımını değiştiriyordu)
  E6-C   — F / D açığı farkı ve o anki kilit carinin etkin bir iadesinin TARİHİNİ kapsıyor (kilit sonradan ileri alındı)
  A1     — yalnız kart Toplam / Tahsil Edilen, kilit faturayı kapsamıyor, iadeden sonra karta tahsilat yazılmış
  B      — açık taksit / gecikmiş / kart Kalan (F / D açığı aynı), etkin ya da iptal edilmiş iade var: iadenin karttaki kapanış yeri (S-DKUD4586E-1 ailesi)
  DIGER  — yukarıdakilere uymayan (elle incelenir)
Kullanım: python3 -I siniflandir.py <jsonl>...
"""
import json, sys, collections

def gecmis_of(o, c, k):
    plan, y = o["plan"], o["yeni"]
    iadeler, kilit_gunleri, tahsil_tarih, ops = {}, [], [], []
    iade_var = False
    for j, op in enumerate(plan["adimlar"][: k + 1]):
        sonuc = (y[j + 1].get("sonuc") or {}).get("durum")
        if op["tur"] == "kilit":
            ops.append(f"kilit {op['gun']}:{sonuc}")
            continue
        if op.get("c") != c:
            continue
        ops.append(f"{op['tur']}#{op.get('no', op.get('hedef'))} {op.get('tarih', '')}:{sonuc}")
        if sonuc != "2xx":
            continue
        if op["tur"] == "iade":
            iadeler[op["no"]] = op["tarih"]
            iade_var = True
        elif op["tur"] == "iptal":
            iadeler.pop(op["hedef"], None)
        elif op["tur"] == "tahsil":
            tahsil_tarih.append(op["tarih"])
    return iadeler, iade_var, tahsil_tarih, ops

def sinifla(o):
    plan = o["plan"]
    n = len(plan["adimlar"])
    out, goruldu = [], set()
    for f in o["farklar"]:
        c = f.get("cari")
        if f["alan"] == "sonuç":
            out.append(("CIDDI", {**f, "alanlar": ["sonuç"], "gecmis": []}))
            continue
        if c in goruldu:
            continue
        goruldu.add(c)
        adim = f["adim"]
        k = adim if isinstance(adim, int) else (-1 if adim == "kurulum" else n - 1)
        iadeler, iade_var, tahsil_tarih, ops = gecmis_of(o, c, k)
        alanlar = {g["alan"] for g in o["farklar"] if g.get("cari") == c and g["adim"] == adim}
        kilit = f.get("kilit") if adim != "kurulum" else plan["ilkKilit"]
        cfg = plan["cariler"][c]
        on_tahsil = ["2026-12-10"] if cfg["onTahsil"] else []
        if "bakiye" in alanlar:
            s = "CIDDI"
        elif alanlar & {"F açığı", "D açığı"}:
            s = "E6-C" if kilit and any(t <= kilit for t in iadeler.values()) else "DIGER"
        elif not iade_var:
            s = "E6-D" if kilit and any(t <= kilit for t in on_tahsil + tahsil_tarih) else "DIGER"
        elif alanlar == {"kart Toplam / Tahsil Edilen"}:
            s = "A1" if not (kilit and kilit >= "2026-12-01") else "DIGER"
        elif alanlar & {"açık taksitler", "gecikmiş", "kart Kalan"}:
            s = "B"
        else:
            s = "DIGER"
        out.append((s, {**f, "alanlar": sorted(alanlar), "gecmis": ops, "cfg": cfg}))
    return out

toplam = collections.Counter()
ornek = collections.defaultdict(list)
tohumlar = collections.defaultdict(set)
sayi = 0
for yol in sys.argv[1:]:
    for satir in open(yol, encoding="utf-8"):
        o = json.loads(satir)
        sayi += 1
        if not o["fark"]:
            continue
        for s, f in sinifla(o):
            toplam[s] += 1
            tohumlar[s].add((o["tohum"], o["tz"]))
            ornek[s].append((o["tohum"], o["tz"], f))
print("koşu (tohum × TZ):", sayi, "| sınıf başına cari:", dict(toplam), "| sınıf başına tohum:", {s: len(v) for s, v in tohumlar.items()})
for s in ("CIDDI", "DIGER", "E6-C", "E6-D", "A1", "B"):
    liste = ornek.get(s, [])
    if not liste:
        continue
    print("==", s, len(liste))
    for t, tz, f in liste[: (20 if s in ("CIDDI", "DIGER") else 3)]:
        print(f"  tohum {t} {tz} adım {f['adim']} {f.get('op', '')} kilit {f.get('kilit')} cari {f.get('cari')} alanlar {f['alanlar']} yeni {f['yeni']} v251 {f['v251']}")
        print("     geçmiş:", " | ".join(f["gecmis"]))
