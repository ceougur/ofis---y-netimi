# 2.5.5 kâhin eklerinin görev metinleri: kod-kb-3-istem.txt, kod-mb-3-istem.txt (ikinci bakımın metinlerinden; göndermeden önce okunur — ders 56)
# Kullanım: python3 -I kahin-ek-uret.py <kb|mb> <taban commit> <ek girdisinin commit'i>
import os
import sys

kim, taban, girdi = sys.argv[1:4]
B = os.path.dirname(os.path.abspath(__file__))
t = open(os.path.join(B, f"kod-{kim}-2-istem.txt"), encoding="utf-8").read()
ESKI = {"kb": "2b390193d", "mb": "ff0b53021"}[kim]


def bir(a, b, n=1):
    global t
    assert t.count(a) == n, (t.count(a), a[:110])
    t = t.replace(a, b)


bir("Bu, 2.5.5'in ikinci ve SON bakımıdır (TOPLU KÂHİN BAKIMI); ilk bakımın üstüne yalnız girdideki bölümler eklenir.",
    "Bu KÜÇÜK bir ektir: tek karar ve ikinci bakımın maddelerine yanıtlar. İkinci bakımın üstüne yalnız girdideki maddeler eklenir; başka hiçbir şey yeniden yorumlanmaz, yeni alan açılmaz.")
i = t.index("girdin: `git -C"); j = t.index(", sonra kendi belgelerin:")
ek = "kahin-2-ek.md" if kim == "kb" else "kahin-2-ek-muhasebe.md"
onceki = ("ilk bakımın girdisinin yalnız §1.2'si (aynı komutla `docs/devir/2.5.5-DEVAM/kb-1-girdi.md`)" if kim == "kb"
          else "ikinci bakımın girdisinin yalnız §B2'si (aynı komutla `docs/devir/2.5.5-DEVAM/kahin-2-girdi.md`) ve `docs/erp/MUHASEBELESTIRME-KURAL-KITABI.md`nin yalnız §5.1'i")
t = (t[:i] + f"girdin (tamamı): `git show {girdi}:docs/devir/2.5.5-DEVAM/{ek}` (kendi ağacının içinde çalışır; başındaki OKUMA KURALI bağlayıcı); ikinci bakımın raporu kendi ağacında "
     f"`docs/devir/2.5.5-DEVAM/{kim}-2-rapor.md`; {onceki}" + t[j:])
t = t.replace(ESKI, taban).replace(f"{kim}-2-rapor.md`; {onceki[:12]}", f"@@RAPOR@@{onceki[:12]}")
t = t.replace(f"{kim}-2", f"{kim}-3").replace(f"@@RAPOR@@", f"{kim}-2-rapor.md`; ")
if kim == "kb":
    bir("CARİ KÂHİNİ BAKIMI 50", "CARİ KÂHİNİ BAKIMI 51")
    bir("'## 62. 2.5.5 — Cari kâhini bakımı 50'", "'## 63. 2.5.5 — Cari kâhini bakımı 51 (küçük ek)'")
else:
    bir("BAKIMI 24 / K-D 12", "BAKIMI 25 / K-D 13")
    t = t.replace("bakımı 24 / K-D 12", "bakımı 25 / K-D 13")
bir("en az üç yeni mutant", "en az iki yeni mutant")
bir("ANA YANIT ≤ 90 dk", "ANA YANIT ≤ 60 dk")
bir("bash /root/destek-ortam/yuk-yer.sh timeout -k 5 <sn> node tools/kanit.mjs kos", "ONCELIK=6 YER_BEKLE=7000 bash /root/destek-ortam/yuk-yer.sh timeout -k 5 <sn> node tools/kanit.mjs kos")
yol = os.path.join(B, f"kod-{kim}-3-istem.txt")
open(yol, "w", encoding="utf-8").write(t)
print(yol.split("/")[-1], len(t))
