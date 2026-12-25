#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""2.5.0 MUHASEBE SÜRÜCÜSÜ — karşılaştırıcı (tek senaryo, tek koşu).

Programın okunan çıktısını (program.mjs → program.json) kodu görmeyen kâhinin modeliyle (test/bagimsiz/muhasebe/model.py) karşılaştırır.
Kâhinin klasörüne YAZMAZ, modeli DEĞİŞTİRMEZ (ders 5, 40): model yalnız içe aktarılır (bayt kodu yazılmaz) ve senaryonun "devirsiz eşdeğeri"
ile koşulur (kâhin README: "devir şirketin durumunu değiştirmez"; program 2.5.0'ın devrini henüz bilmez — D2–D4).

İki görünüm:
  KÂHİN   — kâhinin seçilen dalı (varsayılan "A": kâhin bakımı 1 – 2 ile KG-3 onaylanan metin A dalı oldu, eski "SORU" etiketi kalktı; bütün maddeler A).
  BUGÜN   — aynı model, 2.5.0'da DEĞİŞECEĞİ BELGELİ kuralların bugünkü (2.4.9) karşılığıyla: KG-6=B ve KG-7=B dalları (kitap §9: bugünkü
            davranış B'dir) + aşağıdaki DEGISIM tablosundaki hesap değişimleri; her değişimin dayanağı plan / kitap / iş listesi metnidir.
            BUGÜN görünümü programdan TÜRETİLMEZ; programla tutmazsa fark programın ya da kâhinin ya da kuralın sorunudur (ders 6).
Sınıf: AYNI (program = kâhin) · U (program ≠ kâhin, program = BUGÜN: 2.5.0'da yazılacak işe bağlı fark, etiketiyle) · FARK (program ≠ BUGÜN:
siniflama.json'daki elle yazılmış sınıfı (P / K / R) ya da SINIFLANMADI).

Kullanım: python3 -I karsilastir.py --kok <depo> --senaryo <s.json> --program <program.json> --beklenen <beklenen.json> --cikti <fark.json>
          [--dal A] [--siniflama <siniflama.json>]
"""
import argparse
import json
import os
import sys
from collections import defaultdict

sys.dont_write_bytecode = True  # kâhinin klasörüne __pycache__ yazılmaz

ap = argparse.ArgumentParser()
ap.add_argument("--kok", required=True)
ap.add_argument("--senaryo", required=True)
ap.add_argument("--program", required=True)
ap.add_argument("--beklenen", required=True)
ap.add_argument("--cikti", required=True)
ap.add_argument("--dal", default="A")
ap.add_argument("--siniflama", default="")
ap.add_argument("--boz", default="")   # SÜRÜCÜ BAKIMI 6: öz denetim bozması (devir_karsilastir.boz)
A = ap.parse_args()
sys.path.insert(0, os.path.join(A.kok, "test", "bagimsiz", "muhasebe"))
import model as M  # noqa: E402

S = json.load(open(A.senaryo, encoding="utf-8"))
if A.program.endswith(".gz"):
    import gzip
    P = json.load(gzip.open(A.program, "rt", encoding="utf-8"))
else:
    P = json.load(open(A.program, encoding="utf-8"))
B = json.load(open(A.beklenen, encoding="utf-8"))
SIN = json.load(open(A.siniflama, encoding="utf-8")) if A.siniflama and os.path.exists(A.siniflama) else {"kurallar": []}
# SÜRÜCÜ BAKIMI 6 (2.5.1 devir sürücüsü): devir ön izlemesi ↔ kâhinin devir raporu ayrı modülde (aynı klasör; kâhinin klasörüne yazmaz).
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import devir_karsilastir as DK  # noqa: E402
import mali_karsilastir as MK  # noqa: E402   (Ç6-ÖN, 2.5.2: mali tablo eşlemesi)
BOZMA = DK.boz(P, A.boz) if A.boz else None
if A.boz and not BOZMA:
    print(f"BOZMA YAPILAMADI: {A.boz} (bu senaryoda bozulacak yer yok)")
    sys.exit(3)

ALT_ANALAR = {"101", "102", "108", "121", "300", "309"}       # programın alt hesap mizanında olan ana hesaplar
CARI_HESAP = {"120", "320", "336", "128"}                     # cari kartı = CH + 128 (kâhin modul_defter, program Cari Mizanı)
ACILIS = {"kasa_acilis", "banka_acilis", "kart_acilis", "kredi_acilis", "stok_acilis", "cari_acilis"}

# ------------------------------------------------------------------------------------------------ 0. öz denetim: model = beklenen dosya
def oz_denetim():
    m = M.Model(S, M.Kurallar())
    r = m.kos()
    bek = B["dallar"]["A"]
    esit = json.loads(json.dumps(r["raporlar"], sort_keys=True)) == json.loads(json.dumps(bek["raporlar"], sort_keys=True))
    return {"raporlar_ayni": esit, "redler_ayni": r["redler"] == bek["redler"], "kahin_redler": r["redler"]}

OZ = oz_denetim()
# SÜRÜCÜ BAKIMI 8: devir dışı kâhin redleri (tam koşu; olay no → red) — Izli'nin devirden sonrasını göremediği olay türleri için (yalnız kdv_sirayla_mahsup).
TAM_KAHIN_RED = {int(r_["olay"]): {"kod": r_["kod"], "neden": r_.get("neden", "")} for r_ in OZ.get("kahin_redler") or [] if r_.get("tur") == "kdv_sirayla_mahsup" and r_.get("olay")}

# SÜRÜCÜ BAKIMI 10e — EXCEL KARTININ VADE DÜZENİ: Excel / Sheets yüklemesi kartı "Toplam + Taksit Sayısı + İlk Vade"den AYLIK taksitlerle kurar; düzensiz vadeli kart programa girilemez.
# Modele programa GERÇEKTEN girilen kart verilir (ilk vade + n ay, tutarlar aynı) ve beklenen raporlar modelin kendi koşusundan alınır (öz denetim yukarıda senaryonun kendi hâliyle koştu;
# yalnız bellekteki kopya, kâhinin dosyasına yazılmaz). Önceki bakımlar bu satırları ÖLÇÜLEMEDİ sayıyordu.
def ay_sonrasi(gun, n):
    y, a, g = (int(x) for x in gun.split("-"))
    y, a = y + (a - 1 + n) // 12, (a - 1 + n) % 12 + 1
    son = [31, 29 if y % 4 == 0 and (y % 100 or y % 400 == 0) else 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][a - 1]
    return f"{y:04d}-{a:02d}-{min(g, son):02d}"


VADE_ESLE = {}
for i_, o_ in enumerate(S["olaylar"], start=1):
    t_ = o_.get("taksitler") or []
    y_ = [dict(x_, vade=ay_sonrasi(t_[0]["vade"], n_)) for n_, x_ in enumerate(t_)]
    if o_["tur"] == "taksit_excel" and y_ != t_:
        VADE_ESLE[i_] = {"senaryo": [x_["vade"] for x_ in t_], "programa_girilen": [x_["vade"] for x_ in y_]}
        S["olaylar"][i_ - 1] = dict(o_, taksitler=y_)
if VADE_ESLE:
    for d_ in list(B["dallar"]):
        B["dallar"][d_] = dict(B["dallar"][d_], **json.loads(json.dumps(M.Model(json.loads(json.dumps(S)), M.Kurallar.etiketten(d_)).kos())))

# ------------------------------------------------------------------------------------------------ 1. bugünkü kural değişimleri (DEĞİŞİM tablosu)
# Her satır: etiket → (dayanak metni, iş). Dayanaklar AYNEN plan / kitap / iş listesinden; program kodundan değil.
ETIKET = {
    # SÜRÜCÜ BAKIMI 3 (19.11.2026): programa girmiş kuralların satırları kalktı — C5-ACILIS-519, C5-EVRAK-ACILIS, C5-EVRAK-KARSILIKSIZ, C5-CARI-ACIKLAMA, KG5-EXCEL, KG16-ACIKLAMA
    # (Ç5-K / Ç5-A açılış düzeni), KG15-DUZELTME (Ç5-A tur 2 / 2e / 2f), KG6-POS-TARIH / KG19-YOLDAKI / K14-HESAPSIZ (Ç7a tur 2 / 2b), C1-ALT-90 (program '.90' alt hesaplarını yazar).
    # SÜRÜCÜ BAKIMI 4 (19.11.2026; Ç7b tur 2–2e + kâhin bakımı 13): Ç7b'nin koda giren kuralları (KG-2 belgesiz 600.90 / 610.90, KG-3 kayıt tahsilatı 336.90 + kural geçiş günü,
    # KG-4, KG-7 KDV İndirim Dönemi, KG-8 / F-08 iade KDV'si + geçiş günü + B-6, KG-24 ihracat 601, F-06 / M14 gider türleri, 649.90) programda — KG2-H03, KG3-KAYIT, KG7-INDIRIM,
    # KG8-IADE-KDV, KG24-IHRACAT, F06-GIDER-TURU BUGÜN dönüşümleri kalktı (program = kâhin olmalı; değilse fark önce HATADIR — ders 6). Kalan: Kartı Kapat 'Borçta Kalsın' (Ç7b tur 3).
    # SÜRÜCÜ BAKIMI 5 (20.11.2026; Ç7b tur 3b + taksit küçük turu + kâhin bakımı 14): C7b6-KAPAT dönüşümü KALKTI — Kartı Kapat 'Borçta Kalsın' (karar (6), S205 / S220 = A) programda
    # (Ç7b tur 3b; kartın kapanış kuralı işareti). Kâhinin `eski: true` kartı programda göç 53'ün işaretiyle ('2.4.9') kurulur (program.mjs taksit_kapat). BUGÜN görünümünde Kartı Kapat = kâhin.
    "F06-FINANSMAN-251": ("kitap F-06 / M14 'finansman türü 780'; Ç7b tasarım notu §9 B-1 (BAŞ MİMAR KARARI 19.11 04:03) B-1 = B: '780 türü ve tanınmayan türün 770.90'ı 2.5.1' — programın gider türü listesinde finansman yok, 770'e düşer", "2.5.1 (Ç7b B-1; iş listesi B)"),
    "SURUCU-CARI-ACILIS-YOLU": ("SÜRÜCÜ YOLU (karar değil): programda cari açılışı yalnız cari açılırken (routes/accounts.mjs POST openingBalance); sürücü cariyi açılış olayından ÖNCE başka olayla açmak zorunda kaldıysa açılış Borç / Alacak Yaz satırıdır (602.90 / 770.90)", "sürücü sınırı (eşleme)"),
}

# G5 (iş listesi D, 05.11 21:48): HENÜZ KODA GİRMEMİŞ kurallardan gelen her fark KURAL KİMLİĞİYLE durur. Etiket → kimlik (iş listesi A satırlarındaki
# atamadan; Ç7b: fatura / KDV / taksit / kayıt türetmesi, D4: devir). Kimliksiz etiket = ATANMAMIŞ (rapora).
KIMLIK = {
    "BUGUN-DALI": "BUGÜN-DALI",
    "F06-FINANSMAN-251": "2.5.1-Ç7b-B1 (F-06 finansman 780)",
    "SURUCU-CARI-ACILIS-YOLU": "SÜRÜCÜ-YOLU (açık cariye açılış)",
}
# Tek Yükümlülük Kuyruğu (gecikmiş / hatırlatma / kart / açık fatura) farklarının kimliği: senaryonun kâhin `kapsam`ındaki karar (kullanıcı 21:08 / 21:30)
# + kâhinin gecikmiş ayrıntısındaki kalem türü (bugünkü kural yalnız taksit kartını sayar — iş listesi C "bugün cari 'Geciken' yalnız taksit kartından").
KAPSAM_KIMLIK = {"karar (1)": "Ç5-(1)", "karar (2)": "Ç5-(2)", "karar (3)": "Ç5-(3)", "karar (5)": "Ç5-(5)", "karar (4)": "Ç7b-(4)", "karar (6)": "Ç7b-(6)",
                 "S8": "Ç5-S8", "S3": "Ç5-S7", "S7": "Ç5-S7", "M2": "D4-M2", "M9": "D4-M2", "M13": "Ç5-B1"}
KALEM_KIMLIK = {"kart_kalani": "Ç7b-(6)", "kart_kucult": "Ç7b-(4)"}   # öbür kalemler (fatura, açılış, borç, karşılıksız …): B1 / S1 / S2 ortak gecikmiş → Ç5-B1
SENARYO_KIMLIK = sorted({KAPSAM_KIMLIK[x] for x in S.get("kapsam", []) if x in KAPSAM_KIMLIK})


def kimlikleri(etiketler):
    return sorted({KIMLIK.get(e, "ATANMAMIŞ:" + e) for e in etiketler})


def degistir(m, k, d):
    """Kâhin maddesi → bugünkü (2.4.9) hesaplar. Dönüş: (satırlar, etiketler)."""
    tur = k.tur if k is not None else (m.tur or "")
    v = k.v if k is not None else {}
    et = set()
    out = []
    for s in m.satirlar:
        h = s["h"]
        n = h
        if h == M.G and tur == "cari_acilis" and k is not None and ACIKLAMA_YOLU.get(KAYNAK_NO.get(id(k))):
            # SÜRÜCÜ BAKIMI 3: cari açılışı programda YALNIZ cari açılırken girilir (routes/accounts.mjs POST openingBalance; açık cariye açılış yolu yok). Sürücü cariyi açılışıyla
            # ilk gerektiği olayda açar (program.mjs cariAc); açılış olayından ÖNCE başka bir günle gerekmişse açılış Borç / Alacak Yaz satırıdır — 2.5.0'da açıklama ne olursa olsun
            # 602.90 / 770.90 (KG-16 A: açılış is_opening'den; açıklama yalnız göç adayında). Etiket sürücü yolu (U değil: kimlik SURUCU-YOLU).
            n = "770" if v.get("yon") == "alacak" else "602"
            et.add("SURUCU-CARI-ACILIS-YOLU")
        # SÜRÜCÜ BAKIMI 3 (19.11.2026): Ç5 açılış düzeni programda (Ç5-K, Ç5-A tur 1–2f: bütün modül açılışları 519; açılış evrakı 519; karşılıksız açılış evrakı 519;
        # KG-5 Excel kartı 519; KG-16 'Açılış…' açıklamalı yeni Borç / Alacak Yaz sıradan C-01 / C-02) — C5-ACILIS-519, C5-EVRAK-ACILIS, C5-EVRAK-KARSILIKSIZ, KG16-ACIKLAMA,
        # KG5-EXCEL BUGÜN dönüşümleri kalktı (program = kâhin olmalı; değilse fark önce HATADIR — ders 6). K-14 / K-15 (S179 = A) Ç7a tur 2 ile ve KG-19 = C (S175; kâhin bakımı
        # 12 108.90'ı kaldırdı) programda (14.11.2026): BUGÜN dönüşümleri kalktı.
        # SÜRÜCÜ BAKIMI 4: KG2-H03 / KG3-KAYIT / KG8-IADE-KDV / KG24-IHRACAT / F06-GIDER-TURU dönüşümleri kalktı (Ç7b tur 2–2e programda). Finansman gider türü (780) Ç7b B-1 = B
        # ile 2.5.1'de: BUGÜN görünümünde 770 (U, kimlik 2.5.1-Ç7b-B1).
        # SÜRÜCÜ BAKIMI 10e: tür 2.5.5'te programda (S-MMI-4 = A) → dönüşüm yalnız türü tanımayan sürümde.
        elif h == "780" and tur in ("alis_faturasi", "alis_iade_faturasi") and v.get("gider_turu") == "finansman" and not P.get("finansman"):
            n = "770"
            et.add("F06-FINANSMAN-251")
        # SÜRÜCÜ BAKIMI 3: C1-ALT-90 kalktı — program '.90' alt hesaplarını yazar (general-ledger.mjs 600.90 / 602.90 / 649.90 / 770.90); karşılaştırma ana hesap düzeyinde.
        out.append(dict(s, h=n))
    return out, et


def kg5_excel(m, k):
    """KG-5: bugün Excel kartı = B CH T / A 602 T (kart toplamı) + B 500 P / A CH P (Ödenen, 'Taksit açılışı (devir)')."""
    v = k.v
    c, T, Pd = v["cari"], v["toplam"], v.get("odenen", 0)
    ch = M.CH_HESAP[S["cariler"][c]["tur"]]
    return [M.L(ch, T, c), M.L("602", -T), M.L("500", Pd), M.L(ch, -Pd, c)]

# ------------------------------------------------------------------------------------------------ 2. izli model (olay → kaynak / fiş)
KAYNAK_NO = {}      # kâhin kaynak kimliği → senaryo olay no
EVRAK_ACILIS = {o["evrak"] for o in S["olaylar"] if o["tur"] == "evrak_acilis" and o.get("yon") == "alinan"}
ACIKLAMA_YOLU = {}  # olay no → program bu cari açılışını açıklamalı Borç / Alacak Yaz ile girdi (program.mjs aciklama_ile)


class Izli(M.Model):
    """Kâhin modeli; olayları DIŞARIDAN tek tek uygular (programın uyguladığı olaylarla aynı sıra). Devir olayları devirsiz eşdeğerle."""

    def kaynak(self, o, d):
        k = M.Model.kaynak(self, o, d)
        if k is not None:
            KAYNAK_NO[id(k)] = self.no
        return k

    def adim(self, o, no):
        if o["tur"] in ("devir", "devri_geri_al", "rapor"):
            return None
        self.no = no
        # SÜRÜCÜ BAKIMI 8 (kâhin bakımı 16 İ16-3, s165): Izli devir olayını uygulamaz — devirden sonraki "Sırayla Mahsup Et" kâhinde "yıl devredildi" REDDİ alır (öz denetimin
        # tam koşusu); Izli'de yıl devredilmemiş göründüğünden model senaryo hijyeni iddiasıyla düşüyordu (taban s165 KOŞU HATASI). Bu olayın kararı kâhinin TAM koşusundan alınır
        # (uygulanmaz); kâhin o olayı reddetmediyse Izli eskisi gibi uygular.
        if o["tur"] == "kdv_sirayla_mahsup" and no in TAM_KAHIN_RED:
            return dict(TAM_KAHIN_RED[no])
        try:
            if o["tur"] == "devri_yenile":
                for x in o.get("duzeltmeler", []):
                    self.uygula(x, self.canli)
                return None
            self.uygula(o, self.canli)
        except M.Red as r:
            return {"kod": r.kod, "neden": r.neden}
        return None

    def kopya_bakiye(self):
        """Rapor anı: madde listesi + kaynaklar (sonraki olaylar değiştirmesin diye o andaki hâl)."""
        d = self.canli
        return Anlik(list(d.maddeler()), dict(d.kaynaklar))

    def bakiye(self, ufuk=None, bas=None, ceviri=False):
        return bakiye_hesapla(self.canli.maddeler(), self.canli.kaynaklar, ufuk, bas, ceviri)


class Anlik:
    def __init__(self, maddeler, kaynaklar):
        self.maddeler, self.kaynaklar = maddeler, kaynaklar

    def bakiye(self, ufuk=None, bas=None, ceviri=False):
        return bakiye_hesapla(self.maddeler, self.kaynaklar, ufuk, bas, ceviri)


def bakiye_hesapla(maddeler, kaynaklar, ufuk=None, bas=None, ceviri=False):
        """(hesap, cari) → [devir, borç, alacak] (kuruş); ufuk ≤, bas'tan önce devir. ceviri: bugünkü kural."""
        out = defaultdict(lambda: [0, 0, 0])
        etiketler = defaultdict(set)
        for m in maddeler:
            if ufuk is not None and m.tarih > ufuk:
                continue
            k = kaynaklar.get(m.kaynak)
            tarih = m.tarih
            if ceviri:
                if m.tur == "transfer_valor":   # KG-19 B (bugün): valörde ayrı madde yok, alıcı hesap işlem günü
                    for s in m.satirlar:
                        etiketler[M.ana(s["h"])].add("KG19-YOLDAKI")
                        etiketler[s["h"]].add("KG19-YOLDAKI")
                    continue
                satirlar, et = degistir(m, k, None)   # SÜRÜCÜ BAKIMI 3: KG-5 Excel kartı (519) programda — kg5_excel dönüşümü kalktı
            else:
                satirlar, et = m.satirlar, set()
            for s in satirlar:
                key = (s["h"], s["c"])
                if bas is not None and tarih < bas:
                    out[key][0] += s["b"] - s["a"]
                else:
                    out[key][1] += s["b"]
                    out[key][2] += s["a"]
                for e in et:
                    etiketler[M.ana(s["h"])].add(e)
                    if s["c"]:
                        etiketler["cari:" + s["c"]].add(e)
            if et:  # değişen maddenin ÖZGÜN hesapları da etiketlenir (ör. 519 → 500: iki anahtar)
                for s in m.satirlar:
                    for e in et:
                        etiketler[M.ana(s["h"])].add(e)
                        if s["h"] != M.ana(s["h"]):
                            etiketler[s["h"]].add(e)
        return out, etiketler


def gorunumler(bak):
    """(hesap, cari) bakiyeleri → {ana:{}, alt:{}, cari:{}} (bakiye = devir + borç − alacak)."""
    ana, alt, cari = defaultdict(int), defaultdict(int), defaultdict(int)
    for (h, c), (dv, b, a) in bak.items():
        x = dv + b - a
        ana[M.ana(h)] += x
        if "." in h and M.ana(h) in ALT_ANALAR:
            alt[h] += x
        if c and M.ana(h) in CARI_HESAP:
            cari[c] += x
    return {"ana": {k: v for k, v in ana.items() if v}, "alt": {k: v for k, v in alt.items() if v}, "cari": {k: v for k, v in cari.items() if v}}


def gorunumler_(bak, anlik):
    """gorunumler + (varsa) kâhinin modül bakiyesinden cari görünümü (SÜRÜCÜ BAKIMI 9)."""
    g = gorunumler(bak)
    return {**g, "cari": dict(anlik.modul)} if getattr(anlik, "modul", None) is not None else g


def donem(bak):
    """6 / 7 sınıfı dönem hareketi (borç − alacak, devir hariç)."""
    out = defaultdict(int)
    for (h, c), (dv, b, a) in bak.items():
        if h[0] in "67":
            out[M.ana(h)] += b - a
    return {k: v for k, v in out.items() if v}


ALTMAP = P.get("alt_hesap", {})


def prog_gorunum(d):
    if not d:
        return None
    alt = {}
    for k, v in (d.get("alt") or {}).items():
        alt[ALTMAP.get(k, k)] = alt.get(ALTMAP.get(k, k), 0) + v
    return {"ana": dict(d.get("ana") or {}), "alt": alt, "cari": dict(d.get("cari") or {})}


def topla(a, b, isaret=1):
    out = {}
    for alan in ("ana", "alt", "cari"):
        x = dict(a.get(alan, {}))
        for k, v in (b or {}).get(alan, {}).items():
            x[k] = x.get(k, 0) + isaret * v
        out[alan] = {k: v for k, v in x.items() if v}
    return out


def fark(a, b):
    out = {}
    for alan in ("ana", "alt", "cari"):
        x = {}
        for k in set(a.get(alan, {})) | set(b.get(alan, {})):
            dd = a.get(alan, {}).get(k, 0) - b.get(alan, {}).get(k, 0)
            if dd:
                x[k] = dd
        if x:
            out[alan] = x
    return out

def bek_gorunum(model, ufuk, ceviri):
    b, et = model.bakiye(ufuk=ufuk, ceviri=ceviri)
    return gorunumler(b), et


# ------------------------------------------------------------------------------------------------ 3. adım adım koşu
DAL = M.Kurallar.etiketten(A.dal)
bugun_dal = dict(p.split("=") for p in A.dal.split(",") if "=" in p)
# SÜRÜCÜ BAKIMI 4: KG-7 = B kalktı — KDV İndirim Dönemi programda (Ç7b tur 2d / 2e; invoices.vat_period); BUGÜN dalı = kâhinin dalı. Önceki not: KG-6 = A Ç7a tur 2b ile programda (14.11.2026): BUGÜN görünümü artık KG-6 B değil; SÜRÜCÜ BAKIMI 3: KG-15 = A (Kural Farkı
#                                  Düzeltme Fişi Ç5-A tur 2 / 2e / 2f ile programda — S174 / S180 / S185 = A) — KG15 = B kalktı
BUGUN = M.Kurallar(**bugun_dal)
# SÜRÜCÜ BAKIMI 5 (kâhin bakımı 14 "Sürücü için" A6 — S219 / S221 / S222): Excel kartı kâhine PROGRAMIN EŞLEDİĞİ cariyle verilir (`taksit_excel {cari}`); program.mjs kartın
# bağlandığı cariyi kâhin anahtarına çevirir (`esle_cari`). Programın atladığı satır (durum "atlandi") kâhine uygulanmaz (yalnız "yapildi" uygulanır). Öz denetim (OZ)
# senaryonun kendi hâliyle yukarıda koştu; değişiklik yalnız bellekteki kopyada (kâhinin dosyasına yazılmaz).
EXCEL_ESLE = {}
for x in P["olaylar"]:
    if x.get("tur") == "taksit_excel" and x.get("esle_cari"):
        o_ = S["olaylar"][int(x["no"]) - 1]
        if x["esle_cari"] != o_.get("cari"):
            EXCEL_ESLE[int(x["no"])] = (o_.get("cari"), x["esle_cari"])
            S["olaylar"][int(x["no"]) - 1] = dict(o_, cari=x["esle_cari"])
mk = Izli(S, DAL)        # KÂHİN
mb = Izli(S, BUGUN)      # BUGÜN
olaylar = S["olaylar"]
padim = {str(x["no"]): x for x in P["olaylar"]}
for x in P["olaylar"]:
    if x.get("aciklama_ile"):
        ACIKLAMA_YOLU[int(x["no"])] = True

# Programın faturanın formuna aldığı peşin ödemeler ("faturada"): kâhinde de fatura adımında uygulanır.
faturada = {}
ONCEDEN = {}   # SÜRÜCÜ BAKIMI 3: tetikleyen olay no → program o olayda (cariyi açılışıyla açarken) girdiği cari açılışı olay no'ları (program.mjs "onceden")
for x in P["olaylar"]:
    if x.get("durum") == "onceden" and x.get("ile"):
        ONCEDEN.setdefault(int(x["ile"]), []).append(int(x["no"]))
for x in P["olaylar"]:
    if x.get("durum") == "faturada":
        o = olaylar[int(x["no"]) - 1]
        faturada.setdefault(o.get("fatura"), []).append(int(x["no"]))

adim_farklari = []
onceki_fark = {}
aciklanan = []   # (tarih, {alan: {anahtar: delta}}, sinif, kod) — sınıflanmış adım farkları


def adim_sinifi(adim):
    """Adım farkının kök neden sınıfı: siniflama.json "adim" kuralları farkın BÜTÜN anahtarlarını kapsamalı (yoksa None)."""
    import fnmatch
    adaylar = []
    for k in SIN.get("kurallar", []):
        if k.get("kapsam") != "adim":
            continue
        if k.get("senaryo") and k["senaryo"] != S["ad"]:
            continue
        if k.get("tz") and k["tz"] != P.get("tz"):   # SÜRÜCÜ BAKIMI 3: yalnız bir saat diliminde geçerli kural
            continue
        if k.get("senaryo_onek") and not S["ad"].startswith(k["senaryo_onek"]):
            continue
        turler = k.get("olay_turu") or ["*"]
        if not any(fnmatch.fnmatch(adim["olay_turu"], t) for t in turler):
            continue
        if k.get("idler") and adim.get("id") not in k["idler"] and str(adim["no"]) not in k["idler"]:
            continue
        adaylar.append(k)
    kalan = {f"{alan}:{a}" for alan, x in adim["degisim"].items() for a in x}
    kullanilan = []
    for k in adaylar:
        uyan = {x for x in kalan if any(fnmatch.fnmatch(x, d) for d in k.get("anahtarlar", ["*"]))}
        if uyan:
            kullanilan.append(k)
            kalan -= uyan
    if kalan or not kullanilan:
        return None
    return kullanilan

# ------------------------------------------------------------------------------------------------ 3a. Tek Yükümlülük Kuyruğu raporları (kâhin bakımı 1 – 2)
# KÂHİN: rapor anında, programa uygulanmış olaylarla kurulan devirsiz kâhin dosyasından (Izli; kâhinin kendi Dosya.gecikmis / hatirlatma / kartlar_raporu /
# acik_faturalar / acik_kalemler / kuyruk().notlar işlevleri — kâhine yazılmaz). BUGÜN: belgeli bugünkü kural (iş listesi C: "bugün cari 'Geciken' yalnız
# taksit kartından"; lib/whatsapp/queue.mjs yorumu "{{4}} vadesi geçmiş toplam (cari kartındaki 'Geciken')"): yalnız AÇIK taksit kartlarının vadesi geçmiş
# kalanı; kart taksiti yalnız kartın KENDİ tahsilatıyla (Excel'de Ödenen dahil) vade sırasıyla kapanır; kapatılan kart sayılmaz; iade / iptal kartı küçültmez
# (karar (4) Ç7b'de); şüpheli alacak etiketi yok (S7 Ç5'te). BUGÜN senaryonun olaylarından kurulur, programdan TÜRETİLMEZ.
TYK = {"gecikmis", "gecikmis_tumu", "hatirlatma", "acik_faturalar", "acik_kalemler", "kartlar", "kilit_bag_notu"}


def bugun_olay(o):
    """BUGÜN modeli için olay. SÜRÜCÜ BAKIMI 5: Kartı Kapat 'Borçta Kalsın' (karar (6), S205 / S220 = A) programda (Ç7b tur 3b) — önceki 2.4.9 dönüşümü (kalan 689;
    kâhinin `eski` dalı) KALKTI; olay olduğu gibi (kâhinin `eski: true` kartı iki görünümde de eski kural — program.mjs göç 53 işaretiyle kurar)."""
    return o


def tyk_kahin(d, o):
    r, t = o["rapor"], o.get("tarih")
    if r == "gecikmis":
        return d.gecikmis(o["cari"], t)
    if r == "gecikmis_tumu":
        return {c: d.gecikmis(c, t)["gecikmis"] for c in sorted(S["cariler"])}
    if r == "hatirlatma":
        return d.hatirlatma(t)
    if r == "acik_faturalar":
        return d.acik_faturalar(o["cari"], t)
    if r == "acik_kalemler":
        return [{"k": a["k"], "tur": a["tur"], "kalan": a["kalan"] if a["taraf"] == "b" else -a["kalan"], "vade": a["vade"], "tarih": a["tarih"]} for a in d.acik_kalemler(o["cari"], t)]
    if r == "kartlar":
        return d.kartlar_raporu(o["cari"], t)
    if r == "kilit_bag_notu":
        return [dict(n) for n in d.kuyruk(o["cari"], t).notlar]
    return None


def bugun_kartlar(rno):
    """Rapor olayından (rno) önce programa uygulanmış olaylardan açık / kapalı taksit kartları (BUGÜN kuralı; yukarıdaki not)."""
    kartlar, evrak_kart = {}, {}
    for x in P["olaylar"]:
        if x["tur"] == "gun":
            continue
        no = int(str(x["no"]).rstrip("g"))
        if no >= rno:
            break
        if x.get("durum") not in ("yapildi", "faturada"):
            continue
        o = olaylar[no - 1]
        tur = o["tur"]
        if tur in ("taksit_karti", "taksit_excel"):
            kartlar[o["id"]] = {"cari": o["cari"], "taksitler": [[t["vade"], t["tutar"]] for t in o.get("taksitler", [])], "odenen": o.get("odenen", 0) if tur == "taksit_excel" else 0,
                                "kapali": False, "fatura": o.get("fatura") if o.get("kaynak") == "fatura" else None}
        elif tur == "tahsilat" and o.get("taksit_karti") in kartlar:
            kartlar[o["taksit_karti"]]["odenen"] += o["tutar"]
            if o.get("yol") in ("cek", "senet") and o.get("evrak"):
                evrak_kart[o["evrak"]] = (o["taksit_karti"], o["tutar"])
        elif tur == "evrak_karsiliksiz" and o.get("evrak") in evrak_kart:
            k, t = evrak_kart.pop(o["evrak"])
            kartlar[k]["odenen"] -= t
        elif tur == "taksit_kapat" and o.get("kart") in kartlar:
            kartlar[o["kart"]]["kapali"] = True
        elif tur in ("sil", "iptal"):
            for k in [k for k, v in kartlar.items() if v["fatura"] and v["fatura"] == o.get("kaynak")]:
                del kartlar[k]                             # faturanın kendi kartı faturayla kalkar (silmede programda 404)
        elif tur == "satis_iade_faturasi" and not o.get("para_iadesi"):
            # Bugünkü kural (docs/2.1.0-KANIT.md CH2.4 shrinkPlan: "yalnız ödenmemiş kısım, son taksitten geriye; ödenmiş taksitlere dokunulmaz"): borçtan düşülen
            # iade faturası asıl faturanın KENDİ kartını küçültür. Karar (4) "vadesi en önce gelen açık taksitten" Ç7b'de.
            for v in kartlar.values():
                if v["fatura"] and v["fatura"] == o.get("asil_fatura"):
                    v.setdefault("kesinti", 0)
                    v["kesinti"] += (o.get("M") or 0) + (o.get("K") or 0)
    for v in kartlar.values():
        kalan = max(0, v["odenen"])
        out = []
        for vade, tutar in sorted(v["taksitler"], key=lambda z: z[0]):
            al = min(tutar, kalan)
            kalan -= al
            out.append({"vade": vade, "tutar": tutar, "kalan": tutar - al})
        kes = v.get("kesinti", 0)
        for x in reversed(out):
            if kes <= 0:
                break
            al = min(kes, x["kalan"])
            x["tutar"] -= al
            x["kalan"] -= al
            kes -= al
        v["liste"] = out
    return kartlar


def bugun_gecikmis(kartlar, c, t):
    return sum(x["kalan"] for v in kartlar.values() if v["cari"] == c and not v["kapali"] for x in v["liste"] if x["vade"] < t)


def kalem_kimligi(detay):
    out = set()
    for x in detay or []:
        tur = str(x.get("kalem", x.get("k", ""))).split(":", 1)[0]
        if tur in ("kart", "taksit", "excel_odenen"):
            continue
        out.add(KALEM_KIMLIK.get(tur, "Ç5-B1"))
    return out or {"Ç5-B1"}   # kâhinin kalemi yalnız kart taksiti (TYK kart ↔ alttaki borç / K3 — EK-2 30): ortak gecikmiş tanımı


tyk_anlik = {}   # rapor adı → {kahin, bugun_kartlar}

# SÜRÜCÜ BAKIMI 3 — ARA ADIMDA KÂHİN SUSMASI: kâhin maddelerini dosyanın BÜTÜN kaynaklarından türetir; olay olay koşuda (Izli) türetme o ana kadarki kaynaklarla yapılır.
# Kâhin bakımı 12 (S179 = A, README Ş3 / Ş4) "açılıştan önce"yi açılış olaylarından türettiği için sonradan gelen açılıştan ÖNCE uygulanan hesapsız hareket / Kart Borcuna
# Aktar o ara adımda "senaryo hatası" (kâhin susar) verir (s11, s37: hareket olayı açılış olayından önce sıralanmış). O adım (ve o andaki rapor) KARŞILAŞTIRILMAZ — SUSMA
# sayılır; açılış olayından sonraki adımlar ve son durum karşılaştırılır. Kâhinin klasörüne dokunulmaz.
ARA_SUSMA = []


def guvenli(f):
    try:
        return f(), None
    except AssertionError as e:
        if "senaryo hatası" in str(e):
            return None, str(e)[:400]
        raise


# SÜRÜCÜ BAKIMI 3 — `susmalar` (kâhin bakımı 12 S168, README "Sürücü için"): listelenen carinin o tahsilattan (tarih) sonraki 120 / 128 ayrımı, 128 / 129 kalanları, karşılık
# çözülmesi ve gecikmiş / şüpheli / hatırlatma raporları KARŞILAŞTIRILMAZ (sinif SUSMA); carinin toplamı (120 + 128) ve öbür anahtarlar karşılaştırılır. Devirsiz
# eşdeğerde dosya ayrımı (canli / arsiv-<yıl>) yok: susma o günden sonra her raporda.
# SÜRÜCÜ BAKIMI 5: kâhin bakımı 14'ün `susmalar` "S213" kaydı (Açık Faturalar ↔ Değersiz yazılmış şüpheli fatura; biçimi S192 ile aynı — README bakım 14 "Sürücü için" A3) S192 gibi
# yalnız listelenen raporda; önceki sürücü S192 dışındaki her kaydı S168 sayardı (S213 o günden sonraki BÜTÜN raporlarda 120 / 128'i susturacaktı).
RAPOR_SUSMALARI = ("S192", "S213")
SUSMALAR = [(x["cari"], x["tarih"], x.get("kaynak", ""), x.get("kural", "")) for x in (B["dallar"].get("A", {}).get("susmalar") or []) if x.get("kural") not in RAPOR_SUSMALARI]
# SÜRÜCÜ BAKIMI 4 — `susmalar` S192 (kâhin bakımı 13, README "Sürücü için" A5 / Ü14): {kural: "S192", rapor, cari, tarih, dosya} — o carinin o RAPORU (kalem / vade dağılımı)
# karşılaştırılmaz, toplamlar karşılaştırılır. Yalnız listelenen raporda (S168 gibi o günden sonraki her raporda DEĞİL); atlanan anahtar SUSMA (# skipped) diye sayılır.
# Açık faturalar raporunda carinin açık fatura TOPLAMI ayrıca karşılaştırılır (satır 'fatura_toplam').
S192 = {(x["cari"], x["rapor"]): x for x in (B["dallar"].get("A", {}).get("susmalar") or []) if x.get("kural") in RAPOR_SUSMALARI}


def s192_cariler(rapor_adi):
    return {c for (c, r) in S192 if r == rapor_adi}


def s192_aciklama(c, rapor_adi):
    x = S192.get((c, rapor_adi)) or {}
    if x.get("kural") == "S213":
        return f"kâhin susar (S213; kâhin bakımı 14 `susmalar`): {c} {rapor_adi} {x.get('tarih', '')} — Değersiz yazılmış şüpheli faturalı carinin Açık Faturalar satırları karşılaştırılmaz (toplam karşılaştırılır)"
    return f"kâhin susar (S192; kâhin bakımı 13 `susmalar`): {c} {rapor_adi} {x.get('tarih', '')} — kalem / vade dağılımı karşılaştırılmaz"
SUS_ANA = {"120", "128", "129", "644"}


def sus_cariler(gun):
    return {c for c, t, _, _ in SUSMALAR if gun is None or t <= gun}


def sus_aciklama(cariler):
    return "kâhin susar (S168; kâhin bakımı 12 `susmalar`): " + ", ".join(f"{c} {k} {t}" for c, t, k, _ in SUSMALAR if c in cariler)

prog_kum = prog_gorunum(P.get("baslangic")) or {"ana": {}, "alt": {}, "cari": {}}
raporlar = {}
rapor_sirasi = []


def uygula_ikisi(x, o, i):
    """Programın uyguladığı olayı iki modele de uygula (devri_yenile: yalnız programın yaptığı düzeltmeler; fatura: formdaki peşinler)."""
    if o["tur"] == "devri_yenile":
        alt = x.get("alt") or []
        for j, d in enumerate(o.get("duzeltmeler", [])):
            if j < len(alt) and alt[j].get("durum") == "yapildi":
                mk.adim(d, i)
                mb.adim(bugun_olay(d), i)
        return
    mk.adim(o, i)
    mb.adim(bugun_olay(o), i)
    for j in ONCEDEN.get(i, []):   # SÜRÜCÜ BAKIMI 3: program bu cari açılışını bu olayda (cariyi açarken) girdi
        mk.adim(olaylar[j - 1], j)
        mb.adim(bugun_olay(olaylar[j - 1]), j)
    for j in faturada.get(o.get("id"), []):
        mk.adim(olaylar[j - 1], j)
        mb.adim(bugun_olay(olaylar[j - 1]), j)


# SÜRÜCÜ BAKIMI 10 (b) — YENİ YIL DOSYASI: program devri uyguladıysa (P["yeni_yil"]) devirden SONRAKİ adımlar Izli'yle (devirsiz eşdeğer) karşılaştırılmaz; raporlar, redler ve son durum kâhinin
# KENDİ tam koşusundan (devir uygulanmış, yeni yıl / arşiv dosyaları) okunur. Programa uygulanmayan olaylar o koşudan da çıkarılır (KAHIN_TAM).
YENI_YIL = P.get("yeni_yil") or []
DEVIR_NO = min((int(y["no"]) for y in YENI_YIL), default=None)
devir_sonrasi = []   # devirden sonraki rapor olayları


def kahin_tam():
    uygulandi = {"yapildi", "faturada", "onceden", "rapor", "devir", "red"}
    cikar = {i for i in range(1, len(S["olaylar"]) + 1) if (padim.get(str(i)) or {}).get("durum") not in uygulandi and str(i) in padim}
    s2, fin = (json.loads(json.dumps(S)), 0) if P.get("finansman") else MK.finansman_yok(S)   # SÜRÜCÜ BAKIMI 10e
    sira = [i for i in range(1, len(S["olaylar"]) + 1) if i not in cikar]
    s2["olaylar"] = [s2["olaylar"][i - 1] for i in sira]
    try:
        m = M.Model(s2, DAL)
        r = m.kos()
    except Exception as e:  # noqa: BLE001 — kâhin kısaltılmış senaryoyu koşamıyor → devirden sonrası ÖLÇÜLEMEDİ (nedeni yazılır)
        return {"hata": f"{type(e).__name__}: {str(e)[:300]}", "cikar": sorted(cikar)}
    return {"m": m, "finansman_genel": fin, "raporlar": json.loads(json.dumps(r["raporlar"])), "redler": {sira[int(x["olay"]) - 1]: x for x in r["redler"] if x.get("olay")}, "cikar": sorted(cikar)}


ufuk = P.get("ilk_tarih")
KAHIN_TAM = kahin_tam() if YENI_YIL else None
for x in P["olaylar"]:
    no = x["no"]
    if DEVIR_NO and int(str(no).rstrip("g")) > DEVIR_NO:
        if x.get("durum") == "rapor":
            devir_sonrasi.append(x)
        continue
    if x["tur"] == "gun":
        ufuk = x["tarih"]
        prog_kum = topla(prog_kum, prog_gorunum(x.get("delta")) or {})
    elif x.get("durum") == "rapor":
        ro = olaylar[int(no) - 1]
        if ro["rapor"] in TYK:
            kah_t, hata_t = guvenli(lambda: tyk_kahin(mk.canli, ro))
            tyk_anlik[ro["ad"]] = {"kahin": kah_t, "kartlar": bugun_kartlar(int(no)), **({"susma": hata_t} if hata_t else {})}
        ikili, hata = guvenli(lambda: (mk.kopya_bakiye(), mb.kopya_bakiye()))
        ka, kb_ = ikili if ikili else (None, None)
        # SÜRÜCÜ BAKIMI 9 (2.5.5 S-MMI-1): raporun gününden SONRA iptal edilmiş fatura Ana Defter'de o gün durur, cari kartında (Cari Mizanı) durmaz — kâhin de ikisini ayrı verir
        # (`moduller`). Böyle raporda `cari` alanı kâhinin modül bakiyesiyle karşılaştırılır; iptal yoksa eski karşılaştırma.
        gun_ = ro.get("son") or ro.get("tarih")
        if ikili and gun_ and any(y["tur"] == "iptal" and not y.get("yedekten") and (y.get("tarih") or "") > gun_ and padim.get(str(n_), {}).get("durum") == "yapildi" for n_, y in enumerate(olaylar[: int(no)], start=1)):
            for hedef_, m_ in ((ka, mk), (kb_, mb)):
                hedef_.modul = {k_[1]: v_ for k_, v_ in m_.canli.moduller(gun_).items() if isinstance(k_, tuple) and len(k_) == 2 and k_[0] == "cari" and v_}
        rapor_sirasi.append((x, ka, kb_, list(aciklanan), hata))
        continue
    else:
        i = int(no)
        o = olaylar[i - 1]
        ufuk = x.get("saat") or ufuk
        if x.get("durum") == "yapildi" or (o["tur"] == "devri_yenile" and x.get("alt")):
            uygula_ikisi(x, o, i)
        else:
            for j in ONCEDEN.get(i, []):   # tetikleyen olay reddedilse de cari açılışıyla açıldı
                mk.adim(olaylar[j - 1], j)
                mb.adim(bugun_olay(olaylar[j - 1]), j)
        if x.get("delta"):
            prog_kum = topla(prog_kum, prog_gorunum(x.get("delta")) or {})
    if not x.get("delta"):
        continue
    if x.get("surum"):   # SÜRÜCÜ BAKIMI 3: eski sürümün (göç öncesi) okuması — karşılaştırılmaz; göç adımı ("gun", gecis) bütün farkı birlikte getirir
        continue
    r_, hata = guvenli(lambda: bek_gorunum(mb, ufuk, True))
    if hata:
        ARA_SUSMA.append({"no": no, "tur": x["tur"], "neden": hata})
        continue
    bb, _ = r_
    f_b = fark(prog_kum, bb)
    if f_b != onceki_fark:
        degisim = fark(topla(f_b, {}), onceki_fark)
        kok = olaylar[int(str(no).rstrip("g")) - 1]
        adim_tarihi = x.get("tarih") if x["tur"] == "gun" else (M.ay_sonu(kok["ay"]) if kok["tur"] in ("kdv_mahsup",) else kok.get("tarih") or ufuk)
        kayit = {"no": no, "tur": x["tur"], "olay_turu": ("gun→" + kok["tur"]) if x["tur"] == "gun" else x["tur"], "id": x.get("id", ""), "tarih": adim_tarihi, "degisim": degisim, "durum": x.get("durum")}
        kul = adim_sinifi(kayit)
        sus = sus_cariler(adim_tarihi)
        anah = {f"{a}:{k}" for a, v in degisim.items() for k in v}
        if not kul and sus and anah <= {f"ana:{h}" for h in SUS_ANA} and degisim.get("ana", {}).get("120", 0) + degisim.get("ana", {}).get("128", 0) == 0:
            kayit["sinif"] = "SUSMA"
            kayit["aciklama"] = sus_aciklama(sus)
        elif kul:
            kayit["sinif"] = "/".join(sorted({k["sinif"] for k in kul}))
            kayit["kod"] = ",".join(k["kod"] for k in kul)
            aciklanan.append((kayit["tarih"], degisim, kayit["sinif"], kayit["kod"]))
        else:
            kayit["sinif"] = "SINIFLANMADI"
        adim_farklari.append(kayit)
        onceki_fark = f_b

# SÜRÜCÜ BAKIMI 10 — POS İADESİNİN İADE VALÖRÜ (plan docs/BANKA-MODULU-PLAN.md §4.6, "Valörden sonra", AYNEN: "İade satırı A 108.01 3.000. `refund` kalemi iade valörüne yazılır; o gün B 108.01
# 3.000 / A 102.01 3.000"). Program iade günü 108'i, iade valöründe (sonraki gün adımı) 102'yi azaltır; kâhinin D-04'ü iade günü 102 der (iade valörü dilinde yok). Fark yalnız ARA adımdadır:
# iade adımının farkı {102.B: +t, 108.P: −t} sonraki gün adımında BİREBİR ters dönüyorsa iki adım "AYNI" (kod IADE-VALORU); tutmayan her şey sınıfsız kalır. Önceki sürücü bakımları bunu
# senaryo senaryo elle listeliyordu (OLC-POS-IADE-ADIM/*).
def iade_valoru_esle(liste):
    bekleyen, eslenen = [], 0
    for a in liste:
        d = {alan: dict(x) for alan, x in a["degisim"].items() if x}
        if a["olay_turu"] == "pos_iade" and a["sinif"] == "SINIFLANMADI" and set(d) == {"alt", "ana"} and set(d["ana"]) == {"102", "108"}:
            t = d["ana"]["102"]
            if t > 0 and d["ana"]["108"] == -t and sorted(d["alt"].values()) == [-t, t] and all(k.startswith("102.") if v > 0 else k.startswith("108.") for k, v in d["alt"].items()):
                bekleyen.append(a)
            continue
        if bekleyen and a["tur"] == "gun" and a["sinif"] == "SINIFLANMADI":
            top = {}
            for b in bekleyen:
                top = topla(top, b["degisim"]) if top else topla(b["degisim"], None)
            if topla({alan: d.get(alan, {}) for alan in ("ana", "alt", "cari")}, top) == {"ana": {}, "alt": {}, "cari": {}}:
                for x in [*bekleyen, a]:
                    x["sinif"], x["kod"], x["aciklama"] = "AYNI", "IADE-VALORU", f"POS iadesi iade valörüne kadar 108'de bekler (plan §4.6): iade adımı + {a['no']} birbirini götürür"
                eslenen += len(bekleyen)
                bekleyen = []
    return eslenen


IADE_VALORU = iade_valoru_esle(adim_farklari)

# ------------------------------------------------------------------------------------------------ 4. kâhinin red kararları (tam, devirsiz)
tam = Izli(S, DAL)
tamb = Izli(S, BUGUN)
# BUGÜN dalı kaynaklı red farkının kimliği (KG-7 KDV İndirim Dönemi / KG-6 POS komisyon günü / KG-15): senaryoda hangisi var.
RED_DAL_KIMLIK = ["BUGÜN-DALI"]   # SÜRÜCÜ BAKIMI 4: KG-7 = B kalktı (bugün dalı kâhinin dalı)
kred, bred = {}, {}
for i, o in enumerate(olaylar, start=1):
    r = tam.adim(o, i)
    if r:
        kred[i] = r
    r = tamb.adim(bugun_olay(o), i)
    if r:
        bred[i] = r
# SÜRÜCÜ BAKIMI 6 (2.5.1 devir sürücüsü): kâhinin DEVİR reddi (Izli devir olayını uygulamaz) kâhinin tam koşusundan (öz denetimin redleri; olay no) — program tarafı
# ön izlemenin POST reddi ya da ön denetimin DURDURUR maddeleri (program.mjs devirOnizle). Kodlar eşleme tablosuyla (sur-rapor.md §0.2) çevrilir; AYNI = ikisi de reddetti VE
# programın DURDURUR kodları (eşlenmiş) kâhinin koduyla aynı küme.
# SÜRÜCÜ BAKIMI 7 (kâhin K-D 2 KD2-5 — ret nedenleri KÜMESİ `nedenler`; eşleme docs/devir/2.5.2-DEVAM/sur7-rapor.md §0.2): bir program maddesi birden çok kâhin nedenine eşlenebilir
# (`kural-farki-kilit` = "düzeltilmemiş fark" + "fiş yeni yıla düşer" → DEVIR_KURAL_FARKI + DEVIR_KURAL_FARKI_YENI_YIL). AYNI = ikisi de reddetti VE eşlenmiş program kümesi = kâhinin
# `nedenler` kümesi (sırasız; `nedenler` yoksa tek kod — eski beklenen dosyaları).
DEVIR_KOD = {"acilis-olabilir": ["DEVIR_ACILIS_OLABILIR"], "kural-farki": ["DEVIR_KURAL_FARKI"],
             "kural-farki-kilit": ["DEVIR_KURAL_FARKI", "DEVIR_KURAL_FARKI_YENI_YIL"], "kural-farki-fis-yeni-yilda": ["DEVIR_KURAL_FARKI_YENI_YIL"],
             "kural-farki-alt-defter": ["DEVIR_KURAL_FARKI_ALT_DEFTER"], "devir-yil-devredilmis": ["DEVIR_YIL_DEVREDILDI"],
             "devir-sonraki-yil-devredilmis": ["DEVIR_SONRAKI_YIL_DEVREDILDI"],
             # SÜRÜCÜ BAKIMI 8 (eşleme §0.2; kâhin bakımı 16 İ16-1 + 18 İ18-6 / S-D4A8-2 = B, S-DKD2-2 = A): mahsupsuz ay ve mahsuptan sonra değişmiş ay → DEVIR_KDV_MAHSUBU (aylar ayrıca)
             "kdv-mahsup-yapilmamis": ["DEVIR_KDV_MAHSUBU"], "kdv-mahsup-sonrasi-degisti": ["DEVIR_KDV_MAHSUBU"]}
if DEVIR_NO:   # SÜRÜCÜ BAKIMI 10 (b): devirden sonraki kâhin redleri tam koşudan (yeni yıl dosyasının kuralları: arşiv, taşınan kalem, zincir)
    for i in [i for i in kred if i > DEVIR_NO]:
        del kred[i]
    for i in [i for i in bred if i > DEVIR_NO]:
        del bred[i]
    kred.update({i: {"kod": x["kod"], "neden": x.get("neden", "")} for i, x in (KAHIN_TAM.get("redler") or {}).items() if i > DEVIR_NO})
for r_ in OZ.get("kahin_redler") or []:
    if r_.get("tur") == "devir" and r_.get("olay"):
        kred[int(r_["olay"])] = {"kod": r_["kod"], "neden": r_.get("neden", ""), "nedenler": sorted(set(r_.get("nedenler") or [r_["kod"]])), **({"aylar": sorted(r_["aylar"])} if r_.get("aylar") else {})}


RED_KOD_ESLEME = {"POS_IADE_ASIMI": ["pos-refund-exceeds"],
                  # SÜRÜCÜ BAKIMI 9 (2.5.5 Gider Ödemesi; server/lib/expense-payment.mjs): müşteri carisi · çek / senet · faturaya bağlı ödeme · listede olmayan Gider Türü
                  "GIDER_ODEMESI_MUSTERI": ["expense-customer"], "GIDER_ODEMESI_EVRAK": ["expense-linked-doc"], "GIDER_ODEMESI_BAGLI": ["expense-linked-doc"], "GIDER_TURU_YOK": ["expense-code-invalid"],
                  "KDV_SIRAYLA_YIL_DEVREDILDI": ["vat-sequence-closed"]}   # SÜRÜCÜ BAKIMI 8 (İ16-3): routes/tax.mjs sequenceGate'in 409'u   # SÜRÜCÜ BAKIMI 8: kâhin red kodu → programın 409 `code`'u (server/lib/bank/pos.mjs writeRefund)


def devir_kodlari(x):
    return sorted({k2 for k in str(x.get("kod") or "").split(",") if k for k2 in DEVIR_KOD.get(k, [k])})


def kahin_acik_kalan(i, o):
    """SÜRÜCÜ BAKIMI 10f: modelin o olaydan HEMEN ÖNCEKİ Açık Faturalar'ında bu faturanın kalanı (kuruş; listede yoksa 0)."""
    s2 = json.loads(json.dumps(S))
    s2["olaylar"] = s2["olaylar"][: i - 1] + [{"tur": "rapor", "rapor": "acik_faturalar", "ad": "_liste", "cari": o["cari"], "tarih": o["tarih"]}]
    return sum(x["kalan"] for x in M.Model(s2, DAL).kos()["raporlar"]["_liste"] if x["fatura"] == o["fatura"])


redler = []
for i, o in enumerate(olaylar, start=1):
    x = padim.get(str(i), {})
    if x.get("fatura_listede_yok"):   # SÜRÜCÜ BAKIMI 10f
        kalan_ = kahin_acik_kalan(i, o)
        if kalan_:
            redler.append({"no": i, "tur": o["tur"], "id": o.get("id", ""), "kahin": {"kod": "", "neden": f"{o['fatura']} o gün açık, kalanı {kalan_} kuruş"},
                           "program": {"status": "ekran", "kod": "devir-kalem-yok", "ileti": f"{o['fatura']} \"Kapatılacak Fatura\" listesinde yok; işlem fatura seçmeden girildi"}, "sonuc": "LISTEDE_YOK"})
    pr = x.get("durum") == "red"
    kr = i in kred
    if x.get("durum") in ("uygulanmadi", "api_yok", "bekleyen"):
        continue
    if o["tur"] == "devir":
        if pr or kr:
            pk = devir_kodlari(x) if pr else []
            ayni = pr and kr and (pk == kred[i].get("nedenler", [kred[i]["kod"]]) or (pk == ["DEVIR_K_31_ARALIK"] and kred[i]["kod"] == "DEVIR_K_31_ARALIK"))   # SÜRÜCÜ BAKIMI 10: 31 Aralık olmayan gün istekte reddedilir, öbür nedenler ölçülmez
            # SÜRÜCÜ BAKIMI 8: kâhinin redinde `aylar` varsa (DEVIR_KDV_MAHSUBU) programın KDV maddelerindeki aylar da aynı küme olmalı; değilse AYLAR_FARKLI.
            aylar_farkli = ayni and "aylar" in kred[i] and sorted(x.get("aylar") or []) != kred[i]["aylar"]
            redler.append({"no": i, "tur": "devir", "id": o.get("ad", ""), "kahin": kred.get(i), "program": {"status": x.get("status"), "kod": ",".join(pk), "ileti": (x.get("ileti") or "")[:240], **({"aylar": x["aylar"]} if x.get("aylar") else {})} if pr else None,
                           "sonuc": "AYLAR_FARKLI" if aylar_farkli else "AYNI" if ayni else ("KOD_FARKLI" if pr and kr else "PROGRAM_REDDETTI" if pr else "KAHIN_REDDETTI")})
        continue
    if pr or kr:
        # SÜRÜCÜ BAKIMI 8 (2.5.2 SE2; kâhin bakımı 15 İ15-9): eşlenmiş red kodlarında (RED_KOD_ESLEME) ikisi de reddettiğinde programın KODU da kâhinin koduna eşlenmeli —
        # aşan POS iadesi başka bir 409'la (kilit, satış yok …) "AYNI" sayılmasın; eşleşmezse KOD_FARKLI (sınıfsız → kırmızı).
        kod_farkli = pr and kr and kred[i].get("kod") in RED_KOD_ESLEME and x.get("kod") not in RED_KOD_ESLEME[kred[i]["kod"]]
        redler.append({"no": i, "tur": o["tur"], "id": o.get("id", ""), "kahin": kred.get(i), "program": {"status": x.get("status"), "kod": x.get("kod"), "ileti": (x.get("ileti") or "")[:240]} if pr else None,
                       "sonuc": ("KOD_FARKLI" if kod_farkli else "AYNI") if pr and kr else ("PROGRAM_REDDETTI" if pr else "KAHIN_REDDETTI"),
                       **({"sinif": "U", "kimlik": RED_DAL_KIMLIK, "aciklama": f"BUGÜN dalında ({BUGUN.etiket()}) de {'red' if i in bred else 'kabul'}: programla aynı"} if pr != kr and pr == (i in bred) else {})})

# ------------------------------------------------------------------------------------------------ 5. raporlar (rapor anındaki kâhin durumu: anlık kopya)
def prog_rapor_gorunum(r, donemsel=False):
    """Program raporu → {ana, alt, cari} bakiye (ya da 6/7 dönem hareketi)."""
    if donemsel:
        return {"ana": {x["hesap"]: x["borc"] - x["alacak"] for x in r.get("mizan", []) if x["hesap"][0] in "67" and (x["borc"] - x["alacak"])}}
    ana = {x["hesap"]: x["bakiye"] for x in r.get("mizan", []) if x["bakiye"]}
    alt = {}
    for x in r.get("alt", []):
        k = ALTMAP.get(x["alt"], x["alt"])
        if x["bakiye"]:
            alt[k] = alt.get(k, 0) + x["bakiye"]
    cari = {}
    cm = r.get("cari_mizani") or {}
    h = cm.get("headers") or []
    for row in cm.get("rows") or []:
        c = P.get("cari_no", {}).get(str(row[h.index("Cari No")])) if "Cari No" in h else None
        if c:
            v = para(row[h.index("Bakiye")])
            if v and "Durum" in h and "alacakl" in str(row[h.index("Durum")]).lower():
                v = -abs(v)
            if v:
                cari[c] = v
    return {"ana": ana, "alt": alt, "cari": cari}


def para(m):
    t = str(m or "").replace("₺", "").replace("TL", "").replace(" ", "").replace("−", "-")
    try:
        return round(float(t.replace(".", "").replace(",", ".")) * 100)
    except ValueError:
        return None


def sinifla(senaryo, rapor, alan, anahtar):
    """Elle sınıf (siniflama.json): kapsam 'red' / 'olay' kendi adıyla; rapor anahtarları kapsam 'rapor' kurallarıyla (adım kuralları burada kullanılmaz)."""
    kapsam = rapor if rapor in ("red", "olay") else "rapor"
    for k in SIN.get("kurallar", []):
        if k.get("kapsam") != kapsam:
            continue
        if k.get("senaryo") not in (None, "*", senaryo):
            continue
        if k.get("tz") and k["tz"] != P.get("tz"):
            continue
        if k.get("senaryo_onek") and not senaryo.startswith(k["senaryo_onek"]):
            continue
        if kapsam == "rapor" and k.get("rapor") not in (None, "*", rapor):
            continue
        if k.get("alan") not in (None, "*", alan):
            continue
        if k.get("anahtar") not in (None, "*", anahtar):
            continue
        if k.get("anahtar_onek") and not str(anahtar).startswith(k["anahtar_onek"]):   # Ç6-ÖN: ay ekli Kesin Değil / bilgi kodları (KDV_MAHSUBU_YAPILMAMIS:<ay>)
            continue
        return k
    return None


def bekleyen_kimlik(x):
    """SÜRÜCÜ BAKIMI 6: devirden SONRAKİ olayın (B) kural kimliği + paketi (program devri uygulamıyor). Kimlikler kâhin README K-D tablosundan (KD1 …)."""
    o = olaylar[int(x["no"]) - 1]
    tur = o["tur"]
    dv = (P.get("devirler") or {}).get(x.get("devir") or "") or {}
    K = dv.get("K") or "9999-12-31"
    if tur == "rapor":
        if o.get("dosya", "canli") != "canli":
            return "D4-ARSIV (arşiv dosyası raporu)"
        if o["rapor"] == "bilanco":
            return "D4-YENI-YIL-BILANCO (KD1 / S-1 gösterimi)"
        if o["rapor"] == "hatirlatma":
            return "D4-YENI-YIL-HATIRLATMA (KD7 Ödeme Sözü; Ç5-C)"
        return "D4-YENI-YIL-RAPOR (yeni yıl dosyası)"
    if tur == "devir":
        return "D4-IKINCI-DEVIR (KD2 / KD24; S-1 aktarım)"
    if tur == "devri_yenile":
        return "D4-DEVRI-YENILE (N-14 / M9)"
    if tur == "devri_geri_al":
        return "D4-DEVRI-GERI-AL (N-15 / KD23)"
    if tur == "cari_tur_degistir":
        return "D4-CARI-TURU (KD21)"
    if tur == "defter_turu_degistir":
        return "D4-DEFTER-TURU (KD20)"
    if tur == "odeme_sozu":
        return "D4-ODEME-SOZU (KD7; Ç5-C)"
    if tur in ("duzenle", "iptal", "sil", "geri_yukle"):
        kaynak = next((y for y in olaylar if y.get("id") == o.get("kaynak")), {})
        if (kaynak.get("tarih") or "9999") <= K:
            return "D4-DEVIR-TABANI (KD10 / KD19: arşivdeki kayda dokunma)"
    if (o.get("tarih") or "9999") <= K:
        return "D4-KILITLI-DONEM (KD10: K öncesi yeni kayıt)"
    return "D4-YENI-YIL-KAYIT (yeni yıl dosyasına kayıt)"


def olay_sinifi(x):
    """Uygulanamayan olayın sınıfı: 'uygulanmadi' (2.5.0'da yazılacak) U; api_yok siniflama.json'dan (yoksa SINIFLANMADI)."""
    if x.get("durum") == "uygulanmadi":
        return {"sinif": "U"}
    if x.get("durum") == "bekleyen":
        return {"sinif": "U", "kimlik": bekleyen_kimlik(x)}
    k = sinifla(S["ad"], "olay", x["tur"], str(x["no"]))
    return {"sinif": k["sinif"], "aciklama": k.get("aciklama", "")} if k else {"sinif": "SINIFLANMADI"}


def aciklanan_toplam(liste, son=None, bas=None, donemsel=False):
    """Sınıflanmış adım farklarının birikimi (son ≥ tarih; dönemselde bas ≤ tarih ≤ son ve yalnız 6/7) → (görünüm, sınıf→kodlar)."""
    out = {"ana": {}, "alt": {}, "cari": {}}
    siniflar = defaultdict(set)
    for tarih, d, sinif, kod in liste:
        if son and tarih > son:
            continue
        if donemsel and bas and tarih < bas:
            continue
        for alan, x in d.items():
            for k, v in x.items():
                if donemsel and (alan != "ana" or k[0] not in "67"):
                    continue
                out[alan][k] = out[alan].get(k, 0) + v
                siniflar[(alan, k)].add((sinif, kod))
    return out, siniflar


# BUGÜN dalı (KG-6 = B, KG-7 = B) kaynaklı U satırlarının etiketi: senaryoda POS komisyonu / KDV indirim dönemi var mı.
DAL_ETIKETI = ["BUGUN-DALI"]   # SÜRÜCÜ BAKIMI 4: KG7-INDIRIM kalktı


RAPOR_GUNU = [None]   # o an karşılaştırılan raporun günü (susmalar)


def karsilastir_gorunum(prg, kah, bug, et, rapor_adi, sadece=None, acik_toplam=None):
    satirlar = []
    acik = {}
    ekg, eks = acik_toplam if acik_toplam else ({"ana": {}, "alt": {}, "cari": {}}, {})
    sus = sus_cariler(RAPOR_GUNU[0] if rapor_adi != "son" else None)
    if sus:
        # S168 susması: 120 ve 128 ayrı ayrı değil TOPLAM olarak karşılaştırılır; 129 / 644 (karşılık) farklıysa SUSMA.
        def birlestir(g):
            g = {alan: dict(v) for alan, v in g.items()}
            a = g.setdefault("ana", {})
            top = a.pop("120", 0) + a.pop("128", 0)
            if top:
                a["120+128"] = top
            return g
        prg, kah, bug = birlestir(prg), birlestir(kah), birlestir(bug)
    for alan in ("ana", "alt", "cari"):
        anahtarlar = set(prg.get(alan, {})) | set(kah.get(alan, {})) | set(bug.get(alan, {}))
        for k in sorted(anahtarlar):
            if sadece and not sadece(alan, k):
                continue
            p, kk, bb = prg.get(alan, {}).get(k, 0), kah.get(alan, {}).get(k, 0), bug.get(alan, {}).get(k, 0)
            if alan == "alt" and k.endswith(".00") and p == 0 and kk == 0:
                continue
            if p == kk:
                sinif = "AYNI"
            elif sus and alan == "ana" and k in SUS_ANA:
                sinif = "SUSMA"
                acik[(alan, k)] = sus_aciklama(sus)
            elif p == bb:
                sinif = "U"
            elif ekg.get(alan, {}).get(k) and p == bb + ekg[alan][k]:
                sn = sorted(eks.get((alan, k), set()))
                sinif = "/".join(sorted({x[0] for x in sn}))
                acik[(alan, k)] = "kök neden (adım): " + ", ".join(sorted({x[1] for x in sn}))
            else:
                s = sinifla(S["ad"], rapor_adi, alan, k)
                sinif = s["sinif"] if s else "SINIFLANMADI"
                if s:
                    acik[(alan, k)] = s.get("aciklama", "")
            etk = sorted(et.get(k if alan != "cari" else "cari:" + k, set()) | (et.get(k.split(".")[0], set()) if alan == "alt" else set()))
            if sinif == "U" and not etk:
                etk = DAL_ETIKETI  # hesap değişimi yok: fark BUGÜN dalından (KG-6 / KG-7 B)
            if sinif != "AYNI" or kk != bb:
                satirlar.append({"alan": alan, "anahtar": k, "program": p, "kahin": kk, "bugun": bb, "sinif": sinif, **({"etiket": etk, "kimlik": kimlikleri(etk)} if etk else {}), **({"aciklama": acik[(alan, k)]} if (alan, k) in acik else {})})
            else:
                satirlar.append({"alan": alan, "anahtar": k, "sinif": "AYNI"})
    return satirlar


GECMIS_GUN = {}   # rapor adı → program o rapordan önce daha ileri günlü olay girmişti (kâhin yalnız ≤ t sayar; program as-of okumaz)


MALI_KAHIN = []


def mali_satirlar(o, r, ad, var_olan, kaynak=None):
    """Ç6-ÖN: bir mali tablo raporunun eşleme satırları (sınıflı). Kâhin: programın uyguladığı olaylarla kâhinin kendi koşusu (MK.kahin_raporlari; senaryo başına bir kez)."""
    if not MALI_KAHIN:
        MALI_KAHIN.append(MK.kahin_raporlari(S, P, B, M, DAL, A.dal))
    kr, cikar, hata = kaynak or MALI_KAHIN[0]
    m = r["mali"]
    on = {"gelir_tablosu": "gt", "bilanco": "bil", "degerleme": "deg"}[o["rapor"]]
    if hata:
        return [{"alan": f"{on}_yanit", "anahtar": "-", "program": None, "kahin": None, "bugun": None, "sinif": "OLCULEMEDI", "aciklama": f"kâhin programın uyguladığı olaylarla koşulamadı ({hata}); çıkarılan olaylar {cikar}"}]
    k = kr.get(ad)
    if k is None:
        return [{"alan": f"{on}_yanit", "anahtar": "-", "program": None, "kahin": None, "bugun": None, "sinif": "OLCULEMEDI", "aciklama": f"kâhin bu raporu üretmedi (programın uyguladığı olaylarla; çıkarılan olaylar {cikar})"}]
    if "hata" in m:
        return [tyk_satir(f"{on}_yanit", "-", f"HATA {m.get('hata')} {m.get('kod')}", "rapor", YOK_BUGUN, set(), ad)]
    out = []
    iade = MK.kalemsiz_iade_var(r, P, MK.rapor_sonu(o["rapor"], m))
    for alan, anahtar, p, kv in MK.satirlar(o["rapor"], m, k, P.get("urun_kimlik") or {}):
        x = tyk_satir(alan, anahtar, p, kv, YOK_BUGUN, set(), ad)
        if x["sinif"] == "SINIFLANMADI" and iade and MK.stok_degeri(alan, anahtar):
            x["sinif"], x["aciklama"] = "OLCULEMEDI", MK.IADE_ACIKLAMA
        elif x["sinif"] == "SINIFLANMADI" and alan in MK.HESAP_ALANLAR and not MK.turev_satiri(alan, anahtar):
            t = MK.turev_sinif(alan, anahtar, var_olan)
            if t:
                x["sinif"], x["aciklama"] = t[0], t[1]
                if t[2]:
                    x["kimlik"] = t[2]
        if cikar:
            x["kahin_kosusu"] = f"programın uygulamadığı olaylar çıkarılarak ({len(cikar)} olay)"
        out.append(x)
    # SÜRÜCÜ BAKIMI 10e: arşiv bilançosunda kapanış fişi yazılıdır, dönem sonucu 590 / 591'de HESAP satırıdır; farkı 153'ün kalemsiz iade farkına kuruşu kuruşuna eşitse aynı sınırdır.
    d153 = [x["program"] - x["kahin"] for x in out if x["alan"] == "bil_hesap" and str(x["anahtar"]).endswith("|153") and x["sinif"] == "OLCULEMEDI" and None not in (x["program"], x["kahin"])]
    for x in out:
        if d153 and x["sinif"] == "SINIFLANMADI" and x["alan"] == "bil_hesap" and str(x["anahtar"]).split("|")[-1] in ("590", "591") and None not in (x["program"], x["kahin"]) and x["program"] - x["kahin"] == sum(d153):
            x["sinif"], x["aciklama"] = "OLCULEMEDI", f"{MK.IADE_ACIKLAMA}; arşivde dönem sonucu yazılıdır, farkı 153'ün farkına ({sum(d153)} kuruş) birebir eşit"
    # SÜRÜCÜ BAKIMI 10g: tablo ayın son gününde, O GÜN alınmışsa ay henüz bitmemiştir; program "Biten Ay Mahsupsuz" bilgisini ertesi günden başlayarak yazar. Kâhinin dilinde "bugün" yoktur.
    for x in out:
        if x["sinif"] == "SINIFLANMADI" and x["alan"] == "bil_bilgi" and x["anahtar"] == "biten-ay-mahsupsuz" and x["program"] == "yok" and x["kahin"] == "var" and r.get("saat") == m.get("date"):
            x["sinif"], x["kimlik"], x["aciklama"] = "R", ["TABLO BUGÜNÜN (ay bugün bitiyor)"], f"tablo günü = bugün ({m.get('date')}): ay ertesi gün biter; yalnız bilgi satırı, sayı aynı"
    # İkinci geçiş: türev satırlar (kalem / toplam / hesaplanmış Dönem Net Kârı) önce aynı raporun mali hesap satırlarından, dayanak yoksa var olan karşılaştırmadan.
    for x in out:
        if x["sinif"] == "SINIFLANMADI" and MK.turev_satiri(x["alan"], x["anahtar"]):
            t = MK.mali_turev(x, out, m) or MK.turev_sinif(x["alan"], x["anahtar"], var_olan)
            if t and t[0] != "SINIFLANMADI":
                x["sinif"], x["aciklama"] = t[0], t[1]
                if t[2]:
                    x["kimlik"] = t[2]
            elif t:
                x["aciklama"] = t[1]
    var = {(x["alan"], x["anahtar"]) for x in out}
    for alan, anahtar in sorted(MK.gerekli(o["rapor"], k) - var):
        out.append({"alan": "mali_kapsam", "anahtar": f"{alan}:{anahtar}", "program": None, "kahin": "var", "bugun": None, "sinif": "SINIFLANMADI",
                    "aciklama": "KAPSAM: kâhinin bu çıktısı hiçbir satırla karşılaştırılmadı (sürücü eşlemesi eksik)"})
    return out


def tyk_satir(alan, anahtar, p, k, b, kimlik, rapor_adi, yok=False):
    """Tek satır: AYNI (program = kâhin) · U (program = BUGÜN; kimlikli — yok=True: programda bu görünüm yok, plan işi) · elle sınıf (siniflama.json kapsam
    'rapor') · geçmiş günlü raporda OLCULEMEDI (sürücü sınırı; ayrıca listelenir) · SINIFLANMADI."""
    satir = {"alan": alan, "anahtar": anahtar, "program": p, "kahin": k, "bugun": b}
    if p == k and not yok:
        satir["sinif"] = "AYNI"
        return satir
    if yok and not k:
        satir["sinif"] = "AYNI"
        return satir
    if yok or p == b:
        satir["sinif"] = "U"
        satir["kimlik"] = sorted(kimlik) or ["ATANMAMIŞ:" + alan]
        if yok:
            satir["aciklama"] = "programda bu görünüm yok (planlı iş)"
        return satir
    s_ = sinifla(S["ad"], rapor_adi, alan, anahtar)
    if s_:
        satir["sinif"] = s_["sinif"]
        satir["aciklama"] = s_.get("aciklama", "")
        if s_.get("kimlik"):
            satir["kimlik"] = s_["kimlik"] if isinstance(s_["kimlik"], list) else [s_["kimlik"]]
        return satir
    satir["sinif"] = "OLCULEMEDI" if GECMIS_GUN.get(rapor_adi) else "SINIFLANMADI"
    if GECMIS_GUN.get(rapor_adi):
        satir["aciklama"] = f"geçmiş günlü rapor: program {GECMIS_GUN[rapor_adi]} gününe kadar girilmiş kayıtları da görür (as-of gecikmiş okuması yok)"
    return satir


def kart_metni(kk):
    if kk is None:
        return None
    # SÜRÜCÜ BAKIMI 3: tamamen ödenmiş taksit (kalan 0) iki yanda da yazılmaz — kâhin Excel'de "Ödenen"i taksit tutarından düşüp satırı bırakmıyor (s91 TE1), program satırı
    # tutarıyla ve kalan 0 ile gösteriyor; açık taksitlerin vade / tutar / kalanı karşılaştırılır.
    return ("Kapalı" if kk.get("kapali") else "Açık") + " " + "; ".join(f"{x['vade']} {x['tutar']}/{x['kalan']}" for x in kk.get("taksitler", []) if x["tutar"] and x["kalan"])


# SÜRÜCÜ BAKIMI 3: Ç5-B (Tek Yükümlülük Kuyruğu) ana dalda KAPANDI (14.11) — gecikmiş, bütün carilerin gecikmişi, kartlar ve açık faturalar raporlarının BUGÜN (eski kural)
# karşılığı kalktı (program = kâhin olmalı; değilse önce HATA — ders 6). Ödeme Hatırlatma (WhatsApp alıcı listesinin tutarı / şüpheli etiketi / elle seçimi) Ç5-C'de: ESKİ
# anlamda (BAŞ MİMAR KARARI 06.11 19:26 B1-W "totals.overdue WhatsApp için ESKİ anlamında kalır … Ç5-C'de WhatsApp yeni alana geçer") — U, kimlik Ç5-C.
YOK_BUGUN = "—"   # BUGÜN karşılığı yok (kural programda): hiçbir program değerine eşit değil
BEKLEYEN_ONEK = ("D4", "D2")   # henüz koda girmemiş paketler: bu kimlikli satırda eski kuralın (BUGÜN) karşılığı geçerli kalır (U). SÜRÜCÜ BAKIMI 5: "Ç7b" kalktı —
# Ç7b'nin kuralları (karar (4) kart küçülmesi, S15 = A, karar (6) / S205 / S220 Borçta Kalsın, S210 / S211) sınanan kodda (c7b-aday); fark artık önce HATADIR (ders 6).


def bugun_ya_da_yok(kim, deger):
    return deger if any(str(k).startswith(BEKLEYEN_ONEK) for k in kim) else YOK_BUGUN


def tyk_susma(alan, anahtar, rapor_adi, cariler):
    s192 = [c for c in cariler if (c, rapor_adi) in S192]
    return {"alan": alan, "anahtar": anahtar, "sinif": "SUSMA", "aciklama": "; ".join([s192_aciklama(c, rapor_adi) for c in s192] + ([sus_aciklama(cariler)] if set(cariler) - set(s192) else []))}


def tyk_karsilastir(o, r, an, rapor_adi):
    if r.get("gecmis_gunlu"):
        GECMIS_GUN[rapor_adi] = r["gecmis_gunlu"]
    kah, kartlar, t = an.get("kahin"), an.get("kartlar") or {}, o.get("tarih")
    rr = o["rapor"]
    if an.get("susma"):
        return [{"alan": rr, "anahtar": "-", "sinif": "SUSMA", "aciklama": "kâhin bu ara raporda susar: " + an["susma"]}]
    if kah is None:
        return [{"alan": rr, "anahtar": "-", "sinif": "SINIFLANMADI", "aciklama": "kâhin değeri kurulamadı"}]
    sus = sus_cariler(t) | s192_cariler(rapor_adi)   # SÜRÜCÜ BAKIMI 4: S192 yalnız listelenen raporda
    if rr == "gecikmis":
        if o["cari"] in sus:
            return [tyk_susma("gecikmis", o["cari"], rapor_adi, {o["cari"]})]
        p = (r.get("cari_kart") or {}).get("gecikmis")
        kim = kalem_kimligi(kah.get("detay")) | set(SENARYO_KIMLIK)
        out = [tyk_satir("gecikmis", o["cari"], p, kah["gecikmis"], bugun_ya_da_yok(kim, bugun_gecikmis(kartlar, o["cari"], t)), kim, rapor_adi)]
        if kah.get("kahin_susuyor"):
            out.append({"alan": "kahin_susuyor", "anahtar": o["cari"], "kahin": kah["kahin_susuyor"], "sinif": "SUSMA", "aciklama": "kâhin susuyor (S8 ↔ kilit; S11) — kâhinin kendi susması, karşılaştırılmaz"})
        return out
    if rr == "gecikmis_tumu":
        cariler = r.get("cariler") or {}
        return [tyk_susma("gecikmis", c, rapor_adi, {c}) if c in sus else tyk_satir("gecikmis", c, (cariler.get(c) or {}).get("gecikmis"), v, YOK_BUGUN, {"Ç5-B1"} | set(SENARYO_KIMLIK), rapor_adi) for c, v in sorted(kah.items())]
    if rr == "hatirlatma":
        al = r.get("alicilar") or {}
        tutar = {c: x["gecikmis"] for c, x in al.items() if isinstance(x, dict) and x.get("gecikmis", 0) > 0 and c in S["cariler"]}
        # SÜRÜCÜ BAKIMI 14 (2.5.5 Z7 (7)): otomatik liste ve etiketler programın otomatik gönderim önizlemesinden (eleme nedeni boş = gönderilir); elle listesi yalnız tutarı verir.
        onizleme = r.get("otomatik") or {"hata": "önizleme yok"}
        if "hata" in onizleme:
            return [tyk_satir("otomatik", "önizleme", onizleme, "okunmalı", None, {"Ç5-C"}, rapor_adi)]
        onizleme = {c: x for c, x in onizleme.items() if c in S["cariler"]}
        prg = {c: tutar.get(c, 0) for c, x in onizleme.items() if x["neden"] == ""}
        etiketli = sorted(c for c, x in onizleme.items() if "Şüpheli Alacağı Var" in x["etiketler"])
        bug = {c: g for c in S["cariler"] for g in [bugun_gecikmis(kartlar, c, t)] if g > 0}
        out = []
        for c in sorted(set(prg) | set(kah["otomatik"]) | set(bug)):
            if c in sus:
                out.append(tyk_susma("otomatik", c, rapor_adi, {c}))
                continue
            out.append(tyk_satir("otomatik", c, prg.get(c, 0), kah["otomatik"].get(c, 0), bug.get(c, 0), {"Ç5-C"}, rapor_adi))
        out.append(tyk_satir("supheli_etiketli", "liste", [x for x in etiketli if x not in sus], sorted(x for x in kah.get("supheli_etiketli", []) if x not in sus), None, {"Ç5-C"}, rapor_adi))
        out.append(tyk_satir("elle", "liste", {c: tutar[c] for c in etiketli if c in tutar and c not in sus}, {c: v for c, v in kah.get("elle", {}).items() if c not in sus}, None, {"Ç5-C"}, rapor_adi))
        soz = {c: tutar[c] for c, x in onizleme.items() if "Ödeme Sözü Var" in x["etiketler"] and c not in etiketli and c in tutar and c not in sus}
        if soz or kah.get("odeme_sozu_var"):
            out.append(tyk_satir("odeme_sozu", "liste", soz, {c: v for c, v in (kah.get("odeme_sozu_var") or {}).items() if c not in sus}, None, {"Ç5-C"}, rapor_adi))
        return out
    if rr == "kartlar":
        prg = {k: v for k, v in (r.get("kartlar") or {}).items() if "yok" not in v}
        out = []
        for k in sorted(set(prg) | set(kah) | {k for k, v in kartlar.items() if v["cari"] == o["cari"]}):
            b = kartlar.get(k)
            bm = kart_metni({"kapali": b["kapali"], "taksitler": b["liste"]}) if b and b["cari"] == o["cari"] else None
            kim = set(SENARYO_KIMLIK) or {"Ç5-B1"}
            out.append(tyk_satir("kart", k, kart_metni(prg.get(k)), kart_metni(kah.get(k)), bugun_ya_da_yok(kim, bm), kim, rapor_adi))
        return out
    if rr == "acik_faturalar":
        prg = {}
        for x in r.get("acik_faturalar") or []:
            if not str(x["fatura"]).startswith("?"):
                f = next((y for y in olaylar if y.get("id") == x["fatura"]), None)
                if f and f.get("cari") == o["cari"]:
                    prg[x["fatura"]] = prg.get(x["fatura"], 0) + x["kalan"]
        kahd = {x["fatura"]: x["kalan"] for x in kah}
        if o["cari"] in sus:
            out = [tyk_susma("fatura", f, rapor_adi, {o["cari"]}) for f in sorted(set(prg) | set(kahd))]
            if (o["cari"], rapor_adi) in S192:   # S192: toplam karşılaştırılır
                out.append(tyk_satir("fatura_toplam", o["cari"], sum(prg.values()), sum(kahd.values()), YOK_BUGUN, set(SENARYO_KIMLIK) or {"Ç5-B1"}, rapor_adi))
            return out
        return [tyk_satir("fatura", f, prg.get(f, 0), kahd.get(f, 0), YOK_BUGUN, set(SENARYO_KIMLIK) or {"Ç5-B1"}, rapor_adi) for f in sorted(set(prg) | set(kahd))]
    if rr == "acik_kalemler":
        return [tyk_satir("acik_kalem", o["cari"], None, json.dumps(kah, ensure_ascii=False, sort_keys=True) if kah else None, None, {"GÖRÜNÜM-YOK (açık kalemler: programda okunacak uç yok)"}, rapor_adi, yok=True)]
    if rr == "kilit_bag_notu":
        return [tyk_satir("kilit_bag_notu", o["cari"], None, json.dumps(kah, ensure_ascii=False, sort_keys=True) if kah else None, None, {"GÖRÜNÜM-YOK (kilit bağ notu: programda okunacak uç yok)"}, rapor_adi, yok=True)]
    return []


UYGULANMADI_RAPOR = {
    "gelir_tablosu": "Gelir Tablosu (Ç6): kalemler, tahmini SMM, Kesin Değil yok — yalnız 6/7 hesap hareketleri karşılaştırıldı",
    "bilanco": "Bilanço (Ç6): kalemler, hesaplanmış Dönem Net Kârı, ters bakiye, Kesin Değil yok — yalnız 1–5 sınıfı hesap bakiyeleri karşılaştırıldı",
    "buyuk_defter": "Büyük Defter (Ç6) yok",
    "yevmiye": "Yevmiye karşılaştırması bu sürücüde yalnız bakiye düzeyinde (madde düzeyi Ç2/Ç6 sonrası)",
    "kural_farki": "Kural Farkı (Ç3/KG-15) yok",
    "degerleme": "Dönem sonu değerleme (§5) yok — yalnız stok MİKTARLARI karşılaştırıldı",
}
for x_r, a, b, acik_r, ara_hata in rapor_sirasi:
    rno = int(x_r["no"])
    o = olaylar[rno - 1]
    ad = o["ad"]
    r = P.get("raporlar", {}).get(ad)
    if r is None:
        continue
    out = {"tur": o["rapor"], "dosya": o.get("dosya", "canli"), "satirlar": []}
    if ara_hata and o["rapor"] not in TYK:
        out["satirlar"] = [{"alan": o["rapor"], "anahtar": "-", "sinif": "SUSMA", "aciklama": "kâhin bu ara raporda susar (açılış sonraki olayda): " + ara_hata}]
        out["ozet"] = {s: 0 for s in ("AYNI", "U", "P", "K", "R", "SINIFLANMADI", "OLCULEMEDI")} | {"SUSMA": 1}
        raporlar[ad] = out
        continue
    RAPOR_GUNU[0] = o.get("son") or o.get("tarih")
    if o["rapor"] in UYGULANMADI_RAPOR:
        out["uygulanmadi"] = UYGULANMADI_RAPOR[o["rapor"]]
    if o["rapor"] == "mizan":
        kb, _ = a.bakiye(ufuk=o["son"], bas=o["bas"])
        bb, et = b.bakiye(ufuk=o["son"], bas=o["bas"], ceviri=True)
        out["satirlar"] = karsilastir_gorunum(prog_rapor_gorunum(r), gorunumler_(kb, a), gorunumler_(bb, b), et, ad, acik_toplam=aciklanan_toplam(acik_r, son=o["son"]))
        # öz denetim: kâhinin KENDİ mizanı (beklenen dosya, dal A) — yalnız dal A ve devirsiz senaryoda birebir beklenir
        out["brut"] = {"program": r.get("mizan_toplam"), "kahin": {"borc": sum(x[1] for x in kb.values()), "alacak": sum(x[2] for x in kb.values())}}
        out["program_dengeli"] = r.get("dengeli")
        out["program_mutabakat"] = (r.get("mutabakat") or {}).get("ok")
    elif o["rapor"] in ("bilanco", "degerleme"):
        t = o["tarih"]
        kb, _ = a.bakiye(ufuk=t)
        bb, et = b.bakiye(ufuk=t, ceviri=True)
        out["satirlar"] = karsilastir_gorunum(prog_rapor_gorunum(r), gorunumler_(kb, a), gorunumler_(bb, b), et, ad, sadece=lambda alan, k: alan != "ana" or k[0] in "12345", acik_toplam=aciklanan_toplam(acik_r, son=t))
        out["program_dengeli"] = r.get("dengeli")
        if o["rapor"] == "degerleme":
            st = r.get("stok") or {}
            h = st.get("headers") or []
            kahin_deg = (B["dallar"].get("A", {}).get("raporlar", {}) or {}).get(ad, {})
            out["stok_miktar"] = {"program_basliklar": h, "program_satirlar": (st.get("rows") or [])[:20], "kahin_urunler": kahin_deg.get("urunler")}
    elif o["rapor"] == "gelir_tablosu":
        kb, _ = a.bakiye(ufuk=o["son"], bas=o["bas"])
        bb, et = b.bakiye(ufuk=o["son"], bas=o["bas"], ceviri=True)
        out["satirlar"] = karsilastir_gorunum(prog_rapor_gorunum(r, True), {"ana": donem(kb)}, {"ana": donem(bb)}, et, ad, acik_toplam=aciklanan_toplam(acik_r, son=o["son"], bas=o["bas"], donemsel=True))
    elif o["rapor"] in TYK:
        out["satirlar"] = tyk_karsilastir(o, r, tyk_anlik.get(ad) or {}, ad)
        out["kahin_oz"] = (B["dallar"].get("A", {}).get("raporlar", {}) or {}).get(ad) == json.loads(json.dumps((tyk_anlik.get(ad) or {}).get("kahin"), sort_keys=True))
        if r.get("gecmis_gunlu"):
            out["gecmis_gunlu"] = r["gecmis_gunlu"]
    elif o["rapor"] == "kaynak_durumu":
        kah = (B["dallar"].get("A", {}).get("raporlar", {}) or {}).get(ad)
        d = r.get("durum") or {}
        prg = ("silindi" if d.get("yok") else {"issued": "aktif", "draft": "aktif", "cancelled": "iptal"}.get(d.get("status"), d.get("status"))) if "status" in d or d.get("yok") else ("aktif" if d.get("satir_var") else "silindi" if "satir_var" in d else None)
        out["satirlar"] = [tyk_satir("durum", o["kaynak"], prg, kah, None, set(), ad)]
    elif o["rapor"] == "mutabakat_uyarilari":
        # Ç5-K (S20 = A; kâhin bakımı 4 Y17): Mutabakat Testi uyarısı [{kod KASA_ACILIS_ONCESI_HAREKET, kaynak, tarih, acilis}] ↔ programın cash:before-opening
        # satırları (program kimliği → kâhin kimliği: program.mjs olay_kimlik). Satır başına "tarih|açılış"; programda olmayan satır SINIFLANMADI (bugün yok sayılmaz).
        kah = (B["dallar"].get("A", {}).get("raporlar", {}) or {}).get(ad) or []
        ters = {v: k for k, v in (r.get("olay_kimlik") or {}).items() if v}
        u = r.get("uyarilar") or {}
        prg = {ters.get(x.get("id"), "?" + str(x.get("id"))): f'{x.get("date")}|{u.get("acilis")}' for x in (u.get("satirlar") or [])}
        km = {x["kaynak"]: f'{x["tarih"]}|{x["acilis"]}' for x in kah if x.get("kod") == "KASA_ACILIS_ONCESI_HAREKET"}
        out["satirlar"] = [tyk_satir("kasa_acilis_oncesi", k, prg.get(k), km.get(k), "—", {"Ç5-K"}, ad) for k in sorted(set(prg) | set(km))]
    elif o["rapor"] == "kural_farki":
        kah = (B["dallar"].get("A", {}).get("raporlar", {}) or {}).get(ad) or {}
        kah_ana = defaultdict(int)
        for k, v in kah.items():
            kah_ana[M.ana(k.split("|")[0])] += v
        prg = defaultdict(int)
        dz = r.get("duzeltme")
        # Yazılmış (etkin) düzeltme fişi yokken kalan = ham fark (Mutabakat Testi ledger:rule-diff; ön izlemenin satırları M7 ile 671 / 681'e eşlenmiş olur — kâhinin
        # kural_farki'si hesabın kendi farkıdır); fiş varsa ön izlemenin kalan satırları + alt defter farkı.
        if dz and "lines" in dz and dz.get("vouchers"):
            # SÜRÜCÜ BAKIMI 3: kalan fark = Kural Farkı Düzeltme ön izlemesinin satırları (borç +) + alt defter farkı (program.mjs raporOku)
            for ln in dz["lines"]:
                prg[M.ana(ln["account"])] += int(ln.get("debit") or 0) - int(ln.get("credit") or 0)
            for ex in dz.get("excluded") or []:
                prg[M.ana(ex["account"])] += int(ex.get("minor") or 0)
            out["program_kaynak"] = "rule-diff-correction (kalan)"
        else:
            for d in r.get("denetimler") or []:
                if d.get("code") == "ledger:rule-diff":
                    for b in d.get("breakdown") or []:
                        prg[b["account"]] += int(b.get("differenceMinor") or 0)
        prg = {h: v for h, v in prg.items() if v}
        # SÜRÜCÜ BAKIMI 3: Kural Farkı Düzeltme Fişi programda (KG-15 A; S174 / S180 / S185 = A) — BUGÜN karşılığı (0) kalktı.
        out["satirlar"] = [tyk_satir("kural_farki", h, prg.get(h, 0), kah_ana.get(h, 0), YOK_BUGUN, {"Ç5-KG15"}, ad)
                           for h in sorted(set(prg) | {h for h, v in kah_ana.items() if v})]
        out["program_denetimleri"] = r.get("denetimler")
    elif o["rapor"] == "kdv_ozeti":
        # SÜRÜCÜ BAKIMI 9: KDV Özeti (tek ay) — Hesaplanan KDV (391) ve İndirilecek KDV (191); kâhinin raporu kuruş, mahsup fişleri hariç
        kah = (B["dallar"].get("A", {}).get("raporlar", {}) or {}).get(ad) or {}
        out["satirlar"] = [tyk_satir("kdv_" + k, o["ay"], para((r.get("kdv") or {}).get(k)), kah.get(k), "—", {"KDV-ÖZETİ"}, ad) for k in ("hesaplanan", "indirilecek")]
    elif o["rapor"] == "acilis_fisleri":
        kah = (B["dallar"].get("A", {}).get("raporlar", {}) or {}).get(ad)
        out["satirlar"] = [tyk_satir("acilis_fisleri", o.get("tarih", ""), None, json.dumps(kah, ensure_ascii=False), None, {"D4-(7)"}, ad, yok=True)]
    # Ç6-ÖN (2.5.2): mali tablo eşlemesi — programın Gelir Tablosu / Bilanço / değerleme yanıtı (`mali`) ↔ kâhinin raporu; satırlar AYRI alan adlarıyla (gt_* / bil_* / deg_*)
    # eklenir, yukarıdaki hesap satırları DEĞİŞMEZ. Eşleme: docs/devir/2.5.2-DEVAM/c6on-rapor.md §1; modül mali_karsilastir.py.
    if o["rapor"] in ("bilanco", "gelir_tablosu", "degerleme") and isinstance(r.get("mali"), dict):
        out["satirlar"] = out["satirlar"] + mali_satirlar(o, r, ad, out["satirlar"])
        out["mali_eslesme"] = "Ç6-ÖN: kalemler, tahmini SMM, Kesin Değil, bilgi, değerleme karşılaştırıldı (gt_* / bil_* / deg_* satırları)"
    out["ozet"] = {s: sum(1 for x in out["satirlar"] if (x["sinif"] == s if s in ("AYNI", "U", "SINIFLANMADI", "OLCULEMEDI", "SUSMA") else s in x["sinif"].split("/"))) for s in ("AYNI", "U", "P", "K", "R", "SINIFLANMADI", "OLCULEMEDI", "SUSMA")}
    raporlar[ad] = out

# SÜRÜCÜ BAKIMI 9: Karşılığını Yaz'ın sonucu (yazılan / yazılamayan ödemeler ve nedeni) ↔ kâhinin aynı adlı raporu; programa uygulanmayan (eski sürüm, bekleyen) olayda satır yok
for i_, o in enumerate(olaylar, start=1):
    if o["tur"] == "karsiligini_yaz" and o.get("ad") in (P.get("karsilik") or {}):
        kah, prg = (B["dallar"].get("A", {}).get("raporlar", {}) or {}).get(o["ad"]) or {}, P["karsilik"][o["ad"]]
        sat = [tyk_satir("karsilik_yazilan", o["ad"], prg.get("yazilan"), sorted(kah.get("yazilan") or []), "—", {"GÖ"}, o["ad"]),
               tyk_satir("karsilik_yazilamayan", o["ad"], prg.get("yazilamayan"), sorted(({"odeme": x["odeme"], "kod": x["kod"]} for x in kah.get("yazilamayan") or []), key=lambda x: x["odeme"]), "—", {"GÖ"}, o["ad"])]
        raporlar[o["ad"]] = {"tur": "karsiligini_yaz", "dosya": "canli", "satirlar": sat, "ozet": {s_: sum(1 for x in sat if x["sinif"] == s_) for s_ in ("AYNI", "U", "P", "K", "R", "SINIFLANMADI", "OLCULEMEDI", "SUSMA")}}

# SÜRÜCÜ BAKIMI 10 (b): devirden SONRAKİ raporlar — programın yeni yıl / arşiv dosyası ↔ kâhinin tam koşusundaki aynı adlı rapor
def yeni_yil_raporu(o, r, kah, ad):
    rr = o["rapor"]
    if rr in TYK:
        return tyk_karsilastir(o, r, {"kahin": kah, "kartlar": {}}, ad)
    if rr == "mizan":
        g = {"ana": {k: v["bakiye"] for k, v in kah["ana"].items() if v["bakiye"]}, "alt": {}, "cari": {}}
        for k, v in kah["satirlar"].items():
            h, _, c = k.partition("|")
            if "." in h and M.ana(h) in ALT_ANALAR and v["bakiye"]:
                g["alt"][h] = g["alt"].get(h, 0) + v["bakiye"]
            if c and M.ana(h) in CARI_HESAP and v["bakiye"]:
                g["cari"][c] = g["cari"].get(c, 0) + v["bakiye"]
        g["alt"], g["cari"] = ({k: v for k, v in g[a].items() if v} for a in ("alt", "cari"))
        return karsilastir_gorunum(prog_rapor_gorunum(r), g, g, {}, ad)
    if rr == "kdv_ozeti":
        return [tyk_satir("kdv_" + k, o["ay"], para((r.get("kdv") or {}).get(k)), kah.get(k), "—", {"KDV-ÖZETİ"}, ad) for k in ("hesaplanan", "indirilecek")]
    return None


for x_r in devir_sonrasi:
    o = olaylar[int(x_r["no"]) - 1]
    ad = o["ad"]
    r = P.get("raporlar", {}).get(ad)
    if r is None:
        continue
    out = {"tur": o["rapor"], "dosya": o.get("dosya", "canli"), "yeni_yil": True, "satirlar": []}
    RAPOR_GUNU[0] = o.get("son") or o.get("tarih")
    kah = (KAHIN_TAM.get("raporlar") or {}).get(ad)
    if kah is None:
        out["satirlar"] = [{"alan": o["rapor"], "anahtar": "-", "sinif": "OLCULEMEDI", "aciklama": f"kâhinin tam koşusunda rapor yok: {KAHIN_TAM.get('hata') or 'olay çıkarıldı'}"}]
    else:
        out["satirlar"] = yeni_yil_raporu(o, r, kah, ad) or []
        # SÜRÜCÜ BAKIMI 10h: arşiv Mizan'ında dönem sonu stok fişi; kalemsiz iadenin değeri karşılaştırılamaz (mali_karsilastir IADE_ACIKLAMA). Yalnız 153 ile dönem sonucu (590 / 591) aynı tutarla ayrışıyorsa.
        kalan = [x for x in out["satirlar"] if x["sinif"] == "SINIFLANMADI"]
        farki = {x["anahtar"]: x["program"] - x["kahin"] for x in kalan if x["alan"] == "ana" and x["anahtar"] in ("153", "590", "591")}
        if o["rapor"] == "mizan" and kalan and len(farki) == len(kalan) and farki.get("153") and not sum(farki.values()) and MK.kalemsiz_iade_var(r, P, o["son"]):
            for x in kalan:
                x["sinif"], x["aciklama"] = "OLCULEMEDI", MK.IADE_ACIKLAMA
        if o["rapor"] in ("bilanco", "gelir_tablosu", "degerleme") and isinstance(r.get("mali"), dict):
            out["satirlar"] = out["satirlar"] + mali_satirlar(o, r, ad, out["satirlar"], (KAHIN_TAM.get("raporlar") or {}, KAHIN_TAM["cikar"], KAHIN_TAM.get("hata")))
        if not out["satirlar"]:
            out["satirlar"] = [{"alan": o["rapor"], "anahtar": "-", "sinif": "U", "kimlik": ["GÖRÜNÜM-YOK (yeni yıl: programda okunacak uç ya da eşleme yok)"], "program": "—", "kahin": "—"}]
    out["ozet"] = {s: sum(1 for x in out["satirlar"] if (x["sinif"] == s if s in ("AYNI", "U", "SINIFLANMADI", "OLCULEMEDI", "SUSMA") else s in x["sinif"].split("/"))) for s in ("AYNI", "U", "P", "K", "R", "SINIFLANMADI", "OLCULEMEDI", "SUSMA")}
    raporlar[ad] = out

# SÜRÜCÜ BAKIMI 6: devir ön izlemesi ↔ kâhinin devir raporu (her devir × iki seçenek)
raporlar.update(DK.calistir({"S": S, "P": P, "B": B, "M": M, "A": A, "tyk_satir": tyk_satir, "YOK_BUGUN": YOK_BUGUN}))

for r in redler:
    if r["sonuc"] != "AYNI":
        k = sinifla(S["ad"], "red", r["tur"], str(r["no"]))
        if k:
            r["sinif"], r["aciklama"] = k["sinif"], k.get("aciklama", "")
            if k.get("kimlik"):
                r["kimlik"] = k["kimlik"] if isinstance(k["kimlik"], list) else [k["kimlik"]]
        elif padim.get(str(r["no"]), {}).get("surum"):
            # SÜRÜCÜ BAKIMI 3: olay göçten ÖNCE eski sürümde (program.mjs SON_YEDEK: son `yedekten` olayına / 2.4.9 kurallı kilide kadar) koşuldu — kabul / ret sınanan programın
            # değil eski sürümün kuralıdır (sürücü sınırı: senaryo yedekten olmayan olayı yedekten olandan önce sıralamış). ÖLÇÜLEMEDİ (geçti sayılmaz).
            r["sinif"], r["aciklama"] = "OLCULEMEDI", f"olay eski sürümde ({padim[str(r['no'])]['surum']}) koşuldu — kabul / ret sınanan programın değil"

# ------------------------------------------------------------------------------------------------ 6. son durum (bütün olaylar) ve değişmezler
son_ufuk = P.get("saat")
kb, _ = mk.bakiye(ufuk=son_ufuk)
bb, et = mb.bakiye(ufuk=son_ufuk, ceviri=True)
if YENI_YIL and KAHIN_TAM.get("m"):   # SÜRÜCÜ BAKIMI 10 (b): son durum = yeni yıl dosyası
    kb, _ = bakiye_hesapla(KAHIN_TAM["m"].canli.maddeler(), KAHIN_TAM["m"].canli.kaynaklar, son_ufuk)
    son = karsilastir_gorunum(prog_gorunum(P.get("son")) or {}, gorunumler(kb), gorunumler(kb), {}, "son")
else:
    son = karsilastir_gorunum(prog_gorunum(P.get("son")) or {}, gorunumler(kb), gorunumler(bb), et, "son", acik_toplam=aciklanan_toplam(aciklanan))

# SÜRÜCÜ BAKIMI 3: S12 = A (Kasa açılışından önce tarihli Kasa hareketi reddedilir) Ç5-K ile programda — "kasa_acilistan_once" U satırları kalktı (programın kabul / reddi
# kâhinin red kararıyla RED bölümünde karşılaştırılır; yedekten gelen eski veri S20 = A ile ikisinde de kabul). Kâhinin kendi değişmezleri (kasa_acilis_ilk, s127_tek_yazim)
# programla KARŞILAŞTIRILMAZ (README bakım 12 "Sürücü için": s127_tek_yazim kâhinin kendi değişmezidir).
degismez = {
    "program_her_adimda_dengeli": all(x.get("dengeli", True) for x in P["olaylar"] if "dengeli" in x),
    "program_her_adimda_mutabakat": all(x.get("mutabakat", True) for x in P["olaylar"] if "mutabakat" in x),
    "program_mutabakat_testi": P.get("mutabakat_testi"),
    "program_mizan_toplam_sifir": sum((P.get("son_tum") or {}).get("ana", {}).values()) == 0,
    "kahin_mizan_toplam_sifir": sum(gorunumler(kb)["ana"].values()) == 0,
}
durumlar = defaultdict(int)
for x in P["olaylar"]:
    durumlar[x.get("durum") or "?"] += 1
tum = [x for r in raporlar.values() for x in r["satirlar"]] + son
ozet = {s: sum(1 for x in tum if (x["sinif"] == s if s in ("AYNI", "U", "SINIFLANMADI", "OLCULEMEDI", "SUSMA") else s in x["sinif"].split("/"))) for s in ("AYNI", "U", "P", "K", "R", "SINIFLANMADI", "OLCULEMEDI", "SUSMA")}
ozet["adim_susma"] = sum(1 for a in adim_farklari if a.get("sinif") == "SUSMA")
ozet["ara_susma"] = len(ARA_SUSMA)
ozet["adim_iade_valoru"] = IADE_VALORU   # SÜRÜCÜ BAKIMI 10: iade valöründe birebir kapanan POS iadesi adımları
ozet["adim_sinifsiz"] = sum(1 for a in adim_farklari if a.get("sinif") == "SINIFLANMADI")
sonuc = {
    "senaryo": S["ad"], "tz": P.get("tz"), "dal": A.dal, "bugun_dal": BUGUN.etiket(), "oz_denetim": {k: v for k, v in OZ.items() if k != "kahin_redler"},
    "olay_durumlari": dict(durumlar),
    "uygulanamayan": [dict({"no": x["no"], "tur": x["tur"], "id": x.get("id", ""), "durum": x["durum"], "neden": x.get("neden") or x.get("ileti"), "is": x.get("is")},
                           **olay_sinifi(x)) for x in P["olaylar"] if x.get("durum") in ("api_yok", "uygulanmadi", "surucu_hatasi", "atlandi", "bekleyen")],
    # SÜRÜCÜ BAKIMI 5: "atlandi" = programın Excel'den atladığı satır (kâhine uygulanmadı — kâhin bakımı 14 A6); sessizce geçmez: elle sınıf yoksa SINIFLANMADI (kâhinin her
    # cari anahtarı ayrı kişidir — sürücü her cariye ayrı telefon yazar — S219 = A ile atlanmamalı).
    "uyarilar": [{"no": x["no"], "tur": x["tur"], "uyari": x.get("uyari") or x.get("eksik")} for x in P["olaylar"] if x.get("uyari") or x.get("eksik")],
    **({"vade_esleme": VADE_ESLE} if VADE_ESLE else {}),
    "redler": redler, "adim_farklari": adim_farklari, "raporlar": raporlar, "son": son, "degismezler": degismez, "ozet": ozet,
    "etiketler": {k: {"dayanak": v[0], "is": v[1]} for k, v in ETIKET.items()},
    "bekleyen_olay": sum(1 for x in P["olaylar"] if x.get("durum") == "bekleyen"),
    **({"bozma": BOZMA} if BOZMA else {}),
}
os.makedirs(os.path.dirname(os.path.abspath(A.cikti)), exist_ok=True)
with open(A.cikti, "w", encoding="utf-8") as f:
    json.dump(sonuc, f, ensure_ascii=False, indent=1, sort_keys=True)
red_fark = sum(1 for r in redler if r["sonuc"] != "AYNI" and not r.get("sinif"))
print(f"{S['ad']} [{P.get('tz')}] öz denetim {'TAMAM' if OZ['raporlar_ayni'] else 'BOZUK'} · AYNI {ozet['AYNI']} · U {ozet['U']} · P {ozet['P']} · K {ozet['K']} · R {ozet['R']} · SINIFLANMADI {ozet['SINIFLANMADI']} · ÖLÇÜLEMEDİ {ozet['OLCULEMEDI']} · SUSMA {ozet['SUSMA']} (adım {ozet['adim_susma']}, ara {ozet['ara_susma']}) · red farkı {red_fark} · adım farkı {len(adim_farklari)} (sınıfsız {ozet['adim_sinifsiz']})")
