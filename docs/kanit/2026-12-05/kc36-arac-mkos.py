"""Seçili mutantları (dizin listesi) koşar; her ölü mutant için kırmızı testlerin adı + iletinin son satırı (ders 38: nedeni okunur). Kullanım: mkos.py <muhasebe dizini> i [i ...]"""
import contextlib
import io
import multiprocessing
import os
import sys
import unittest

D = os.path.abspath(sys.argv[1])
sys.path.insert(0, D)
os.chdir(D)
import mutasyon as M  # noqa: E402


def kos(i):
    ad, deg = M.MUTANTLAR[i]
    src = M.mutant_kaynak(open(M.MODEL, encoding="utf-8").read(), deg)
    tm = M.yukle(src)
    suite = unittest.TestSuite()
    for sinif in (tm.Yardimci, tm.OlayMaddeleri, tm.Bakim12, tm.Bakim13, tm.Bakim14, tm.BakimKD, tm.BakimKD2, tm.BakimKD3, tm.BakimB16, tm.ElleSenaryolar, tm.Rastgele,
                  tm.DegismezDenetcileri):
        suite.addTests(unittest.defaultTestLoader.loadTestsFromTestCase(sinif))
    with contextlib.redirect_stderr(io.StringIO()), contextlib.redirect_stdout(io.StringIO()):
        r = unittest.TextTestRunner(stream=io.StringIO(), verbosity=0).run(suite)
    out = []
    for t, tb in r.failures + r.errors:
        son = [x for x in tb.strip().splitlines() if x.strip()][-1][:400]
        out.append((t.id().split(".")[-1], son))
    return i, ad, r.testsRun, out


if __name__ == "__main__":
    idx = [int(x) for x in sys.argv[2:]]
    with multiprocessing.get_context("fork").Pool(int(os.environ.get("MUTASYON_PARALEL", "3"))) as p:
        sonuc = list(p.imap(kos, idx))
    sag = 0
    for i, ad, n, out in sonuc:
        print(f"[{i}] {ad} — {'ÖLDÜ' if out else 'SAĞ KALDI'} ({len(out)}/{n})")
        sag += not out
        for a, s in out[:6]:
            print(f"     {a}: {s}")
    print(f"# tests {len(sonuc)}\n# pass {len(sonuc) - sag}\n# fail {sag}")
    sys.exit(1 if sag else 0)
