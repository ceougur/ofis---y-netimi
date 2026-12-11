"""Seçilen muhasebe mutantlarını (ad öneki) yalnız seçilen elle senaryolarda koşar: her senaryo için kırmızı (elle farkı / hata) mı.
Kullanım: python3 -I mm.py <muhasebe klasörü> <mutant önekleri virgüllü> <senaryo önekleri…>"""
import sys, copy, types
sys.path.insert(0, sys.argv[1])
import mutasyon as MU

src = open(MU.MODEL, encoding="utf-8").read()
mutler = [x for x in MU.MUTANTLAR if any(x[0].startswith(p) for p in sys.argv[2].split(","))]
on = sys.argv[3:]
for ad, deg in mutler:
    msrc = MU.mutant_kaynak(src, deg)
    mod = types.ModuleType("model")
    mod.__file__ = MU.MODEL
    exec(compile(msrc, MU.MODEL, "exec"), mod.__dict__)
    sys.modules["model"] = mod
    for k in ("senaryolar_elle", "test_model"):
        sys.modules.pop(k, None)
    import senaryolar_elle as E, test_model as T
    print("==", ad)
    for s in E.SENARYOLAR:
        if not any(s["ad"].startswith(x) for x in on):
            continue
        x = dict(s)
        x.update(copy.deepcopy(E.TANIM))
        kirmizi = []
        for et in mod.dal_etiketleri(x):
            try:
                r = mod.kos(x, mod.Kurallar.etiketten(et))
            except BaseException as e:
                kirmizi.append("HATA " + repr(e)[:160]); continue
            for yol, bek in s["elle"].get(et, {}).items():
                try:
                    g = T.yol_al(r, yol, bek)
                except Exception as e:
                    g = "YOL HATASI"
                if g != bek:
                    kirmizi.append("%s elle %s model %s" % (yol, str(bek)[:60], str(g)[:80]))
        print("   ", "KIRMIZI" if kirmizi else "yeşil  ", s["ad"], (kirmizi[0] if kirmizi else ""))
