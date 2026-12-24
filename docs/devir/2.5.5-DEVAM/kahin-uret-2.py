# 2.5.5'in ikinci ve SON kâhin bakımının görev metinleri: kod-kb-2-istem.txt, kod-mb-2-istem.txt. İlk bakımın metninden üretilir; girdi tek dosyadır: kahin-2-girdi.md.
# Kullanım: python3 -I kahin-uret-2.py <girdinin commit'i>   (göndermeden önce okunur — ders 56)
import os
import sys

B = os.path.dirname(os.path.abspath(__file__))
GIRDI = sys.argv[1]
ANA = "/home/user/ofis---y-netimi"
D = "docs/devir/2.5.5-DEVAM"
GOR = f"git -C {ANA} show {GIRDI}:{D}/kahin-2-girdi.md"


def bir(metin, eski, yeni, kac=1):
    assert metin.count(eski) == kac, (metin.count(eski), eski[:100])
    return metin.replace(eski, yeni)


ORTAK = [
    ("Bu, 2.5.5'in TEK bakımıdır (TOPLU KÂHİN BAKIMI).", "Bu, 2.5.5'in ikinci ve SON bakımıdır (TOPLU KÂHİN BAKIMI); ilk bakımın üstüne yalnız girdideki bölümler eklenir."),
]
ISLER = {
    "kb-2": dict(eski="kb-1", taban="2b390193d", bolum="§A ve §C1 – §C4", oteki="§B ve §C5 muhasebe kâhininindir, okunmaz", yerler=[
        ("CARİ KÂHİNİ BAKIMI 49", "CARİ KÂHİNİ BAKIMI 50"),
        ("'## 61. 2.5.5 — Cari kâhini bakımı 49'", "'## 62. 2.5.5 — Cari kâhini bakımı 50'"),
        ("ANA YANIT ≤ 120 dk", "ANA YANIT ≤ 90 dk"),
    ]),
    "mb-2": dict(eski="mb-1", taban="ff0b53021", bolum="§B ve §C5", oteki="§A ve §C1 – §C4 cari kâhininindir, okunmaz", yerler=[
        ("MUHASEBE KÂHİNİ BAKIMI 23 / K-D 11", "MUHASEBE KÂHİNİ BAKIMI 24 / K-D 12"),
        ("'## Kâhin bakımı 23 / K-D 11 (2.5.5)'", "'## Kâhin bakımı 24 / K-D 12 (2.5.5)'"),
        ("ANA YANIT ≤ 150 dk", "ANA YANIT ≤ 60 dk"),
        ("6. `README.md`yi girdinin 2. bölümüne göre ikiye ayır (GÜNCEL KURALLAR DİZİNİ + BAKIM GEÇMİŞİ): hiçbir cümle silinmez, yalnız yeri değişir; AYRI commit.",
         "6. GÜNCEL KURALLAR DİZİNİ bu bakımın maddeleriyle güncellenir (konu — geçerli bölüm — onu değiştiren bölüm); eski cümleler yerinde AYNEN kalır."),
        ("Devredilmiş dosya kuralı girdinin 0. bölümündedir; dilinde devir varsa kullan, yoksa 'devir eşi' cümlesini yaz.", "Dilinde yıl sonu kapanışı varsa kullan; yoksa madde yalnız belgene yazılır (DENENMEYEN)."),
    ]),
}
for ad, k in ISLER.items():
    e = k["eski"]
    t = open(f"{B}/kod-{e}-istem.txt", encoding="utf-8").read()
    for eski, yeni in ORTAK + k["yerler"]:
        t = bir(t, eski, yeni)
    t = bir(t, f"`{D}/{e}-girdi.md` (başındaki OKUMA KURALI bağlayıcı)", f"girdin: `{GOR}` (başındaki OKUMA KURALI bağlayıcı; senin bölümlerin {k['bolum']}, {k['oteki']}); önceki bakımın girdisi ve raporu: aynı biçimde `{D}/{e}-girdi.md` ile kendi ağacında `{D}/{e}-rapor.md` (yalnız girdinin gösterdiği bölümler)")
    t = t.replace("t255-taban", k["taban"]).replace(f"/{e}/", f"/@@AD@@/").replace(f"/{e}`", "/@@AD@@`").replace(f"ajan-255-{e}", "ajan-255-@@AD@@").replace(f"kos {e}-", "kos @@AD@@-").replace(f"<bugün>/{e}-", "<bugün>/@@AD@@-")
    t = t.replace(f"`{D}/{e}-rapor.md`; SON İLETİN", f"`{D}/@@AD@@-rapor.md`; SON İLETİN").replace(f"-*`, `{D}/{e}-rapor.md`.", f"-*`, `{D}/@@AD@@-rapor.md`.")
    t = t.replace("@@AD@@", ad)
    open(f"{B}/kod-{ad}-istem.txt", "w", encoding="utf-8").write(t)
    print(ad, len(t))
