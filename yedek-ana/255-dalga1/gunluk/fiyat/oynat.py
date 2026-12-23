# G4 kuralının denemesi (ana oturum; yalnız düşünce modeli, program kodu değil): "belge hiç yazılmamış gibi".
# Tek ürün. İşlemler: al (yeni alış), düz (alışın fiyatı Düzenle ile), el (ürün kartından fiyat), ek (eski belgeye sonradan ürün eklenir), sil (alış silinir).
# Doğru sayı: aynı işlemler, silinen belgeler hiç yazılmadan baştan yürütülür. Karşılaştırma: kart fiyatı ve her iki işlem arasındaki gün için 'K'den sonraki ilk satırın eski fiyatı'.
import random, sys, itertools
E = 0.005
yakin = lambda a, b: abs(a - b) < E
class Dunya:
    def __init__(s, ilk, baslangic=None): s.kart = ilk; s.satir = []; s.belge = {}; s.bas = baslangic
    def yaz(s, t, p):
        if not yakin(s.kart, p):
            if s.bas is None or t >= s.bas: s.satir.append([t, s.kart, p])
            s.kart = p
    def al(s, t, d, p): s.belge[d] = dict(since=t, p=p); s.yaz(t, p)
    def ek(s, t, d, p, eski): s.belge[d] = dict(since=eski, p=p); s.yaz(t, p)
    def duz(s, t, d, p):
        b = s.belge.get(d)
        if not b or yakin(b["p"], p): return
        if yakin(s.kart, b["p"]): s.yaz(t, p)
        b["p"] = p
    def el(s, t, p): s.yaz(t, p)
    def har(s, t, d, p):
        if d in s.belge: s.belge[d]['p'] = p      # Stok › hareketi Düzelt: belge fiyatı değişir, kart izlemez
    def K(s, t):
        for r in sorted(s.satir, key=lambda r: r[0]):
            if r[0] > t: return r[1]
        return s.kart
def geri(w, t, d):
    """kural P: tarihçe yeniden oynatılır."""
    b = w.belge.pop(d); price, since = b["p"], b["since"]
    rows = sorted([r for r in w.satir if r[0] >= since], key=lambda r: r[0])
    enilk = min([r[0] for r in w.satir], default=None) if w.bas is None else w.bas   # tablonun ilk satırı (başka ürünler de olabilir)
    kalan = sorted([(x["since"], x["p"]) for x in w.belge.values()])
    if w.bas is not None and since < w.bas:                      # belge geçmişten eski
        ilk = rows[0][1] if rows else w.kart
        if not yakin(ilk, price): return
        once = [p for (s0, p) in kalan if s0 < since]
        if not once: return
        base = once[-1]
    else:
        if not rows: return                                      # belge fiyatı değiştirmemiş
        base = rows[0][1]
    son = rows[-1][2] if rows else w.kart
    # belgenin kendi satırları: birlikte yazılan ilk satır + fiyatı `price` olan son satıra kadar (arada kalan bir alışın satırı yoksa)
    def baska(r): return any(abs(r[0] - s0) < 1e-9 and s0 != since for (s0, _) in kalan)
    kendi = set()
    if rows and abs(rows[0][0] - since) < 1e-9: kendi.add(0)
    sonki = -1
    for i, r in enumerate(rows):
        if baska(r): 
            if kendi: break
            continue
        if yakin(r[2], price) and not yakin(r[1], r[2]): sonki = i
    if sonki >= 0:
        if 0 in kendi:
            for i in range(0, sonki + 1): kendi.add(i)
        else: kendi.add(sonki)
    # eski zaman çizgisi
    def eski(tt):
        v = rows[0][1] if rows else w.kart
        for r in rows:
            if r[0] <= tt: v = r[2]
        return v
    olay = [(r[0], 1, i, r) for i, r in enumerate(rows)]
    for s0, p in kalan:
        if s0 > since and not any(abs(r[0] - s0) < 1e-9 for r in rows) and yakin(p, eski(s0)): olay.append((s0, 0, -1, p))
    olay.sort(key=lambda o: (o[0], o[1]))
    v = base
    for tt, tur, i, x in olay:
        if tur == 1:
            y = v if i in kendi or (yakin(x[1], x[2]) and not baska(x)) else x[2]   # eskisi = yenisi olan satır olay değildir
            x[1], x[2] = v, y; v = y
        elif not yakin(v, x):
            w.satir.append([tt, v, x]); v = x
    if yakin(w.kart, son): w.kart = v
def dene(rnd, n, turler, fiyatlar, eskiTablo):
    ops = []; belgeler = []; t = 0
    for k in range(n):
        t += 1
        tur = rnd.choice(turler)
        if tur == "al" or not belgeler: d = f"B{len(belgeler)}"; belgeler.append((d, t)); ops.append(("al", t, d, rnd.choice(fiyatlar)))
        elif tur == "duz": ops.append(("duz", t, rnd.choice(belgeler)[0], rnd.choice(fiyatlar)))
        elif tur == "har": ops.append(("har", t, rnd.choice(belgeler)[0], rnd.choice(fiyatlar)))
        elif tur == "el": ops.append(("el", t, rnd.choice(fiyatlar)))
        elif tur == "ek": d = f"B{len(belgeler)}"; belgeler.append((d, t)); ops.append(("ek", t, d, rnd.choice(fiyatlar), rnd.randint(0, t - 1) + 0.3))   # eski belge ürünü taşımıyordu: anı benzersiz
    silinen = rnd.sample([d for d, _ in belgeler], rnd.randint(1, min(3, len(belgeler))))
    bas = rnd.randint(1, n) + 0.5 if eskiTablo else None
    return ops, silinen, bas
def yurut(ops, silinen, bas, ilk=43.25, kural=geri):
    w = Dunya(ilk, bas)
    for o in ops: getattr(w, o[0])(*o[1:])
    T = ops[-1][1]
    for i, d in enumerate(silinen): kural(w, T + 1 + i, d)
    g = Dunya(ilk, bas)
    for o in ops:
        if o[0] != "el" and o[2] in silinen: continue
        getattr(g, o[0])(*o[1:])
    kart = yakin(w.kart, g.kart)
    kler = [tt + 0.5 for tt in range(0, T + 1)]
    kk = [tt for tt in kler if (bas is None or tt >= bas) and not yakin(w.K(tt), g.K(tt))]
    return kart, kk, w, g

def hicbiri(w, t, d): w.belge.pop(d)
if __name__ == "__main__":
    N = int(sys.argv[1]) if len(sys.argv) > 1 else 20000
    az = [43.25, 61.40, 512.50, 530.0, 47.80, 498.0, 120.0]
    cok = [round(40 + 7.13 * i, 2) for i in range(400)]
    for adF, F in (("fiyatlar rastgele (çakışma seyrek)", cok), ("yedi fiyat (çakışma çok)", az)):
        print("==", adF)
        for ad, turler, eskiT in [("yalnız alış", ["al"], False), ("+ elle fiyat", ["al", "al", "el"], False), ("+ Düzenle", ["al", "al", "duz"], False), ("+ sonradan ürün", ["al", "al", "ek"], False), ("+ hareket düzeltme", ["al", "al", "har"], False), ("hepsi", ["al", "al", "al", "el", "duz", "ek"], False), ("geçmişten eski belge", ["al", "al", "el"], True)]:
            rnd = random.Random(7); bugunKart = kart_ = bugunK = K_ = zararKart = zararK = 0; ornek = None
            for _ in range(N):
                ops, sil, bas = dene(rnd, rnd.randint(2, 6), turler, F, eskiT)
                k1, kk1, w, g = yurut(ops, sil, bas)
                k0, kk0, _, _ = yurut(ops, sil, bas, kural=hicbiri)
                bugunKart += not k0; kart_ += not k1; bugunK += bool(kk0); K_ += bool(kk1)
                z = (k0 and not k1); zk = bool(set(kk1) - set(kk0))
                zararKart += z; zararK += zk
                if (z or zk) and (ornek is None or len(ops) + len(sil) < len(ornek[0]) + len(ornek[1])): ornek = (ops, sil, bas, w.kart, g.kart, kk0, kk1)
            print(f"{ad}: {N} dizi · kart yanlış bugün {bugunKart} → kural {kart_} (doğruyken bozulan {zararKart}) · gün fiyatı yanlış bugün {bugunK} → kural {K_} (bozulan {zararK}) · örnek {ornek}")
