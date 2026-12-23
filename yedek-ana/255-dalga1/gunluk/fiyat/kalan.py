import random, collections, importlib.util, sys
sp = importlib.util.spec_from_file_location("oynat", "/root/destek-ortam/255-dalga1/gunluk/fiyat/oynat.py"); o = importlib.util.module_from_spec(sp); sp.loader.exec_module(o)
F = [round(40 + 7.13 * i, 2) for i in range(400)]
for ad, turler, eskiT in [("+ Düzenle", ["al", "al", "duz"], False), ("+ sonradan ürün", ["al", "al", "ek"], False), ("geçmişten eski", ["al", "al", "el"], True)]:
    rnd = random.Random(7); say = collections.Counter(); orn = {}
    for _ in range(12000):
        ops, sil, bas = o.dene(rnd, rnd.randint(2, 6), turler, F, eskiT)
        k1, kk1, w, g = o.yurut(ops, sil, bas)
        if k1 and not kk1: continue
        # imza: silinen / kalan belgelerin sırası
        ad2 = {}
        im = []
        for x in ops:
            if x[0] == "el": im.append("el"); continue
            im.append(x[0] + ("S" if x[2] in sil else "K") + str(ad2.setdefault(x[2], len(ad2))))
        key = " ".join(im) + (f" bas {bas}" if bas else "")
        if len(ops) <= 4: say[key] += 1; orn.setdefault(key, (ops, sil, w.kart, g.kart, kk1))
    print("==", ad)
    for k, n in sorted(say.items(), key=lambda kv: (len(kv[0]), -kv[1]))[:9]: print(n, k, "→ kart", orn[k][2], "doğru", orn[k][3], "günler", orn[k][4])
