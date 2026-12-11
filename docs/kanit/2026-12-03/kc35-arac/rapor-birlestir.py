"""kc35: rapor parçalarını birleştirir. python3 -I rapor-birlestir.py <not defteri kc35-a> <çıktı>"""
import sys

S, OUT = sys.argv[1:3]


def oku(ad):
    return open(S + "/" + ad, encoding="utf-8").read()


p = [oku("rapor-govde.md"), oku("rapor-son.md"), "\n", oku("sorular.md").replace("\n### ", "\n## ").replace("### ", "## ", 1), "\n",
     oku("son-ortak.md").replace("\n### ", "\n## ").replace("### ", "## ", 1), oku("rapor-ek1.md"), oku("okunan-tablo.md"), oku("rapor-ek2.md"),
     "\n## Commit listesi (taban `t252-kc35-taban` → rapor commit'inden önce; en yeni üstte)\n", oku("commitler.md")]
open(OUT, "w", encoding="utf-8").write("".join(p))
