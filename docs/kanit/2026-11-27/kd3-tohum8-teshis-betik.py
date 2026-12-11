import sys
sys.path.insert(0, sys.argv[1])
import model as M
import uretici as U

t_ = int(sys.argv[2]) if len(sys.argv) > 2 else 8
orj = M.Dosya.kuyruk


def kuyruk(self, c, t, fg=False, fifo=False):
    try:
        return orj(self, c, t, fg, fifo)
    except AssertionError as e:
        if "yakınsamadı" not in str(e):
            raise
        olaylar, _ = self._kuyruk_olaylari(c, t)
        for ev, (an, tur_, x) in enumerate(olaylar[:30]):
            if tur_ == "satir":
                m, ii, s, tut = x
                print(ev, an[0], tur_, m.kaynak, m.tur, "b" if s["b"] else "a", tut, {a: b for a, b in (s["e"] or {}).items() if a in ("k", "link", "vade", "tur")})
            else:
                print(ev, an[0], tur_, x)
        rezerv = {}
        for tur in range(8):
            q = self._oynat(c, olaylar, rezerv, fg, fifo, t=t)
            print("tur", tur, "cakisma", dict(q.cakisma))
            for k_, v in q.cakisma.items():
                rezerv[k_] = rezerv.get(k_, 0) + v
        print("rezerv", rezerv)
        for (b, i), v in sorted(rezerv.items()):
            print(" bağ olayı", b, olaylar[b][1], olaylar[b][0][:2], "öğe", i, olaylar[int(i.split(':')[0])][1], olaylar[int(i.split(':')[0])][0][:2])
            x = olaylar[b][2]
            if olaylar[b][1] == "satir":
                m, ii, s, tut = x
                print("   bağ satırı", m.kaynak, m.tur, s["e"], tut)
            y = olaylar[int(i.split(':')[0])][2]
            if olaylar[int(i.split(':')[0])][1] == "satir":
                m, ii, s, tut = y
                print("   öğe satırı", m.kaynak, m.tur, s["e"], tut)
        raise


M.Dosya.kuyruk = kuyruk
s = U.uret(t_, yogunluk=1)
try:
    M.kos(s)
except AssertionError as e:
    print("HATA", e)
