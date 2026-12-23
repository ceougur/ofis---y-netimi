import random, importlib.util
sp = importlib.util.spec_from_file_location("oynat", "/root/destek-ortam/255-dalga1/gunluk/fiyat/oynat.py"); o = importlib.util.module_from_spec(sp); sp.loader.exec_module(o)
F = [round(40 + 7.13 * i, 2) for i in range(400)]
rnd = random.Random(7); n = 0
for _ in range(12000):
    ops, sil, bas = o.dene(rnd, rnd.randint(2, 6), ["al", "al", "ek"], F, False)
    k1, kk1, w, g = o.yurut(ops, sil, bas)
    if k1 and not kk1: continue
    if len(ops) <= 3 and n < 3:
        n += 1
        print(ops, sil, "kart", w.kart, "doğru", g.kart, kk1)
        x = o.Dunya(43.25)
        for p in ops: getattr(x, p[0])(*p[1:])
        print("  satırlar", x.satir)
        for i, d in enumerate(sil): o.geri(x, 10 + i, d); print("  sil", d, x.kart, sorted(x.satir))
