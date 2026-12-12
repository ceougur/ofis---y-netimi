# 2.5.3 paket girdi dosyaları: planın C.0'ı + paketin kendi bölümü + 2.5.2 iş listesinin B satırları + ilgili C / D kayıtları — hepsi AYNEN
# (satır numarasıyla; numaralar 12.12.2026'da docs/2.5.2-IS-LISTESI.md ve docs/devir/2.5.3-PLAN-TASLAK.md üzerinde doğrulandı).
# Kullanım: python3 -I docs/devir/2.5.3-DEVAM/girdi-uret.py  (depo kökünden)
import os, sys

PLAN = "docs/devir/2.5.3-PLAN-TASLAK.md"
LISTE = "docs/2.5.2-IS-LISTESI.md"
DEVAM = "docs/devir/2.5.3-DEVAM"

P = open(PLAN, encoding="utf-8").read().split("\n")
L = open(LISTE, encoding="utf-8").read().split("\n")

def plan_araligi(a, b):
    return "\n".join(P[a - 1:b])

def liste_satiri(n):
    s = L[n - 1]
    assert s.startswith("- "), (n, s[:60])
    return s

C0 = plan_araligi(182, 190)
CAKISMA = plan_araligi(347, 360)

PAKETLER = {
    "p0": {
        "baslik": "P0 — Dönem Kilidi hızı (İLK İŞ)",
        "plan": [(238, 248)],
        "B": [268, 159],
        "CD": [380, 852, 853, 862],
    },
    "p3a": {
        "baslik": "P3a — Devir ekranı ve Devir Raporu",
        "plan": [(301, 304), (306, 306)],
        "B": [211, 222, 223, 224, 225, 226, 231, 233, 207, 212, 220, 221],
        "CD": [383, 869, 606, 567, 617, 641],
    },
    "p4b": {
        "baslik": "P4b — Devirli Açık Faturalar, Cari Listesi, Stok",
        "plan": [(285, 292)],
        "B": [215, 214, 227, 208, 209],
        "CD": [637, 614, 615, 632, 641],
    },
    "p00": {
        "baslik": "P00 — Belge yolları ve kanıt aracı",
        "plan": [(194, 204), (362, 366)],
        "B": [234, 265, 195, 218, 182, 190, 139],
        "CD": [315, 472, 640, 306, 447, 834, 326, 498],
        "ek": [("docs/devir/2.5.1-PLAN-TASLAK.md", 124, 135, "B 139'un iç işleri (2.5.1 plan §5) — yalnız 'yayın kapısının git ortam değişkenlerini temizlemesi' senin işin")],
    },
}

def uret(ad, p):
    parcalar = [f"# {p['baslik']} — GİRDİ (AYNEN; üretici {DEVAM}/girdi-uret.py)", "",
                f"## 1. Planın ortak kuralları (C.0) — {PLAN} satır 182–190", "", C0, ""]
    for a, b in p["plan"]:
        parcalar += [f"## 2. Planın paket bölümü — {PLAN} satır {a}–{b}", "", plan_araligi(a, b), ""]
    parcalar += [f"## 3. Çakışma tablosu — {PLAN} satır 347–360 (bilgi için; başka paketin dosyasına dokunma)", "", CAKISMA, ""]
    parcalar += [f"## 4. Maddelerin — {LISTE} B bölümü (satır numarasıyla)", ""]
    for n in p["B"]:
        parcalar += [f"### B {n}", liste_satiri(n), ""]
    parcalar += [f"## 5. İlgili soru / karar kayıtları — {LISTE} C ve D bölümleri (satır numarasıyla)", ""]
    for n in p["CD"]:
        parcalar += [f"### Satır {n}", liste_satiri(n), ""]
    for dosya, a, b, not_ in p.get("ek", []):
        E = open(dosya, encoding="utf-8").read().split("\n")
        parcalar += [f"## 6. Ek — {dosya} satır {a}–{b} ({not_})", "", "\n".join(E[a - 1:b]), ""]
    yol = f"{DEVAM}/{ad}-girdi.md"
    open(yol, "w", encoding="utf-8").write("\n".join(parcalar))
    return yol, sum(len(x) for x in parcalar)

if __name__ == "__main__":
    for ad, p in PAKETLER.items():
        yol, boy = uret(ad, p)
        print(yol, boy)
