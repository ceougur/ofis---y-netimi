"""Ç6-ÖN adım 7: sürücü eşleme mutantları (commit EDİLMEZ). Kullanım: surucu_mutant.py <depo kökü> <çıktı kökü>
Her mutant için <çıktı kökü>/<ad>/test/bagimsiz/muhasebe-surucu (kopya, mali_karsilastir.py değişmiş) + muhasebe → depo kâhin klasörüne bağlantı."""
import sys, os, shutil

KOK, OUT = sys.argv[1], sys.argv[2]
SRC = os.path.join(KOK, "test/bagimsiz/muhasebe-surucu")
s = open(os.path.join(SRC, "mali_karsilastir.py"), encoding="utf-8").read()


def rep(eski, yeni):
    assert s.count(eski) == 1, eski
    return s.replace(eski, yeni)


M = {
    # S1: Gelir Tablosu ara toplam eşlemesi yanlış (Brüt Satış Kârı ← Net Satışlar)
    "S1-gt-alt-yanlis": rep('"BSK": "brutSatisKari"', '"BSK": "netSatislar"'),
    # S2: Bilanço kalem işareti ters
    "S2-bil-isaret-ters": rep('pk[kod] = pk.get(kod, 0) + kal["tutarMinor"]', 'pk[kod] = pk.get(kod, 0) - kal["tutarMinor"]'),
    # S3: Kesin Değil / bilgi satırları hiç üretilmez (kapsam denetimi yakalamalı)
    "S3-kd-atlanir": rep("def kd_satirlari(on, m, k):\n    out = []", "def kd_satirlari(on, m, k):\n    return []\n    out = []"),
    # S4: tahmini SMM işareti satırı üretilmez
    "S4-tahmin-atlanir": rep('    out.append(("gt_tahmini", "smm", bool((m.get("smm") or {}).get("estimated")), bool(k.get("tahmini"))))\n', ""),
    # S5: ters bakiye kaynak eşlemesi kaldırılır (satır kendi hesabıyla — eski eşleme hatası)
    "S5-kaynaklar-yok": rep('for kay in h.get("kaynaklar") or []:', 'for kay in []:'),
    # S6: değerleme miktarı okunmaz (program miktarı yerine 0)
    "S6-deg-miktar-sifir": rep('None if not x else str(x.get("qty"))', 'None if not x else str(0)'),
}
d = open(os.path.join(SRC, "mali_karsilastir.py"), encoding="utf-8").read()
i = d.find("def deg_satirlari")
j = d.find("def satirlar(")
blok = d[i:j]
print("--- deg_satirlari ---")
print(blok)
for ad, t in M.items():
    if t is None:
        continue
    assert t != s, ad
    hedef = os.path.join(OUT, ad, "test/bagimsiz")
    if os.path.exists(os.path.join(OUT, ad)):
        shutil.rmtree(os.path.join(OUT, ad))
    shutil.copytree(SRC, os.path.join(hedef, "muhasebe-surucu"), ignore=shutil.ignore_patterns("__pycache__"))
    os.symlink(os.path.join(KOK, "test/bagimsiz/muhasebe"), os.path.join(hedef, "muhasebe"))
    open(os.path.join(hedef, "muhasebe-surucu", "mali_karsilastir.py"), "w", encoding="utf-8").write(t)
    print(ad, "yazıldı")
