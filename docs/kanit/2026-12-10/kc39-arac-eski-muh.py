"""Yeni elle senaryoları (yeni senaryolar_elle.py) ESKİ muhasebe modeliyle koşar; elle ↔ eski model farklarını basar.
Kullanım: python3 -I m1e.py <eski muhasebe klasörü> <yeni muhasebe klasörü> <önek>…"""
import sys, copy, json, importlib.util

eski, yeni = sys.argv[1], sys.argv[2]
sys.path.insert(0, eski)
import model as M  # eski model


def yukle(ad, yol):
    sp = importlib.util.spec_from_file_location(ad, yol)
    m = importlib.util.module_from_spec(sp)
    sp.loader.exec_module(m)
    return m


E = yukle("senaryolar_elle_yeni", yeni + "/senaryolar_elle.py")
T = yukle("test_model_yeni", yeni + "/test_model.py")
assert M.__file__.startswith(eski), M.__file__

on = sys.argv[3:]
for s in E.SENARYOLAR:
    if not any(s["ad"].startswith(x) for x in on):
        continue
    x = dict(s)
    x.update(copy.deepcopy(E.TANIM))
    for et in M.dal_etiketleri(x):
        try:
            r = M.kos(x, M.Kurallar.etiketten(et))
        except Exception as e:
            print("KIRMIZI(HATA)", s["ad"], et, type(e).__name__, str(e)[:300]); continue
        kotu = []
        for yol, bek in s["elle"].get(et, {}).items():
            try:
                g = T.yol_al(r, yol, bek)
            except Exception as e:
                g = "YOL HATASI " + repr(e)[:100]
            if g != bek:
                kotu.append((yol, bek, g))
        dg = M.tumu_tuttu(r["degismezler"]) and all(M.tumu_tuttu(d["degismezler"]) for d in r["devirler"])
        print(("YESIL " if not kotu and dg else "KIRMIZI ") + s["ad"], et, "" if dg else "DEĞİŞMEZ BOZUK")
        if kotu: print("    susmalar(eski):", json.dumps(r.get("susmalar"), ensure_ascii=False, default=str)[:300])
        for yol, bek, g in kotu[:6]:
            print("    ", yol, "elle", json.dumps(bek, ensure_ascii=False, default=str)[:200], "\n       eski", json.dumps(g, ensure_ascii=False, default=str)[:200])
