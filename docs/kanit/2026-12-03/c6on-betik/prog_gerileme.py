"""Ç6-ÖN: gerileme.py'nin program.json farklarının SINIFLANMASI. Kullanım: prog_gerileme.py <depo kökü> <taban çıktı> <yeni çıktı> <TZ klasörü>
gerileme.py'nin norm / farklar işlevleriyle; ek olarak (1) sıra: sözlük listeleri çoklu küme olarak (json sıralı) karşılaştırılır, (2) süre (zamanlama), (3) Defter Türü
(sürücünün ilk mali okumadan önce koyduğu ayar: plan/meta/defterTuru, veriSurumu) ayrı sayılır. Kalan her fark GERÇEK fark olarak listelenir."""
import sys, os, re, json, glob, collections

KOK, T, Y, TZ = sys.argv[1:5]
src = open(os.path.join(KOK, "test/bagimsiz/muhasebe-surucu/gerileme.py"), encoding="utf-8").read().split("toplam = ayni = 0")[0]
ns = {"__name__": "g"}
sys_argv = sys.argv
sys.argv = ["g", T, Y, TZ]
exec(compile(src, "gerileme.py", "exec"), ns)
sys.argv = sys_argv
SURE = {"zamanlama"}
DEFTER = {"defterTuru", "veriSurumu"}


AYAR_OZET = {"Defter Türü (Arşivin)", "Veri Sürümü"}   # Devir Raporu özet satırları: Defter Türü ayarı ve verinin özeti (ayar yazıldığı için değişir)
EV = re.compile(r"^ev-[0-9a-z]+-[0-9a-f-]+$")          # sürücünün kimlik eşlemesinde programın rastgele olay kimliği (gerileme.py KIMLIK deseni kapsamıyor)


def sirasiz(x):
    if isinstance(x, dict):
        if x.get("table") in ("audit_events", "settings"):   # budama: denetim kaydı / ayar satırı sayısı (Defter Türü ayarı ayar + denetim kaydı yazar)
            return {"table": x.get("table")}
        ev = sorted(json.dumps(sirasiz(v), sort_keys=True, ensure_ascii=False) for k, v in x.items() if EV.match(k))
        out = {k: sirasiz(v) for k, v in x.items() if k not in SURE and k not in DEFTER and not EV.match(k)}
        if ev:
            out["<ev>"] = ev
        return out
    if isinstance(x, list):
        y = [sirasiz(v) for v in x if not (isinstance(v, list) and len(v) == 2 and v[0] in AYAR_OZET)]
        if y and all(isinstance(v, (dict, list)) for v in y):
            return sorted(y, key=lambda v: json.dumps(v, sort_keys=True, ensure_ascii=False))
        return y
    return x


top = birebir = sadece = 0
kalan = []
tur = collections.Counter()
for yol in sorted(glob.glob(os.path.join(Y, TZ, "*.program.json"))):
    ad = os.path.basename(yol).split(".program.json")[0]
    y = ns["yukle"](yol)
    e = ns["yukle"](os.path.join(T, TZ, ad + ".program.json"))
    top += 1
    a, b = ns["norm"](e), ns["norm"](y)
    fk = list(ns["farklar"](a, b))
    if not fk:
        birebir += 1
        continue
    for p, _, _ in fk:
        if "/zamanlama/" in p:
            tur["süre (zamanlama)"] += 1
        elif p.endswith("/defterTuru") or p.endswith("/veriSurumu"):
            tur["Defter Türü ayarı (meta defterTuru / veriSurumu)"] += 1
        else:
            tur["sıra ya da gerçek"] += 1
    gk = list(ns["farklar"](sirasiz(a), sirasiz(b)))
    if not gk:
        sadece += 1
    else:
        kalan.append(f"{ad} [{TZ}] {len(gk)} GERÇEK FARK: " + " · ".join(f"{p}: {json.dumps(x, ensure_ascii=False)[:90]} → {json.dumps(z, ensure_ascii=False)[:90]}" for p, x, z in gk[:8]))
print(f"PROGRAM ÇIKTISI GERİLEMESİ [{TZ}]: {top} koşu; BİREBİR {birebir}; yalnız sıra / süre / Defter Türü ayarı {sadece}; GERÇEK FARK {len(kalan)}")
print("fark türleri (gerileme.py yolları):", dict(tur))
for x in kalan:
    print("  " + x)
