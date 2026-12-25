"""Ç6-ÖN (2.5.2; iş listesi A 18) — MALİ TABLO EŞLEMESİ: kâhinin Gelir Tablosu / Bilanço / dönem sonu değerlemesi çıktıları ↔ programın Ç6-HESAP okuma uçlarının yanıtı
(program.mjs raporOku → raporun `mali` alanı). Eşleme tablosu: docs/devir/2.5.2-DEVAM/c6on-rapor.md §1 (koddan ÖNCE yazıldı). Satırlar var olan satırlardan AYRI alan adlarıyla
(`gt_*`, `bil_*`, `deg_*`) eklenir — var olan hesap bakiyesi karşılaştırması DEĞİŞMEZ (gerileme: mali_gerileme.py).

Kâhin tarafı: senaryonun PROGRAMIN UYGULADIĞI olaylarıyla kâhinin kendi koşusu (programın reddettiği / uygulamadığı olay çıkarılır; hiçbiri yoksa beklenen dosyanın kendi dalı AYNEN).
Sınıf: eşit → AYNI; değilse siniflama.json (kapsam 'rapor', alan = satırın alan adı) → yoksa TÜREV (aynı raporun var olan hesap satırlarında sınıflanmış fark varsa ve bu satır o
hesaplara dayanıyorsa o sınıf, 'TÜREV' açıklamasıyla) → yoksa SINIFLANMADI. Kodu GÖRMEYEN kâhinin kuralı burada YORUMLANMAZ; yalnız alan eşlemesi."""
import copy
import re

GT_ALT = {"C": "netSatislar", "BSK": "brutSatisKari", "FK": "faaliyetKari", "OK": "olaganKar", "DK": "donemKari", "DNK": "donemNetKari"}
GT_KALEM = ("A", "B", "C", "D", "BSK", "E", "FK", "F", "G", "H", "OK", "I", "J", "DK", "K", "DNK")
KALEM_ADI = {"V.GY": "V.K"}   # programın hesaplanmış Geçmiş Yıllar — Kapanmamış kalemi ↔ kâhinin V.K'sı (S-1 = A gösterimi)
# Kesin Değil: kâhin kodu (':' öncesi) → program kodu. Programda karşılığı olmayanlar None.
KD = {
    "TAMAMLANMAMIS_ACILIS": "tamamlanmamis-acilis", "SATISLARIN_MALIYETI_TAHMINI": "smm-tahmini", "KAPANMAMIS_ONCEKI_YIL": "kapanmamis-yil", "EKSI_STOK": "eksi-stok",
    "BORCLU_360": "borclu-360", "KURAL_DEGISIKLIGI_FARKI": "kural-farki", "BILGI_AMACLI": "bilgi-amacli", "AKTIF_PASIF_FARKI": "aktif-pasif-farki",
    "EKSI_KASA": "eksi-bakiye", "TERS_BAKIYE": "eksi-bakiye",
    # SÜRÜCÜ BAKIMI 9 (2.5.5 Bilanço ekranı): dört neden artık programda
    "ACILIS_OLABILIR_ONAY_BEKLIYOR": "acilis-onay-bekliyor", "SINIFLANDIRILMAMIS_TAHSILAT": "siniflandirilmamis-tahsilat",
    "ONCEKI_YIL_KDV_MAHSUBU_YAPILMAMIS": "onceki-yil-kdv", "KDV_MAHSUBU_GUNCEL_DEGIL": "kdv-mahsubu-guncel-degil",
}
# Bilgi satırı (Durum'u değiştirmez): kâhin kodu (':' öncesi) → program kodu
BILGI = {"KDV_MAHSUBU_YAPILMAMIS": "biten-ay-mahsupsuz", "KURAL_FARKI_DUZELTILDI": "kural-farki-duzeltildi"}   # ikincisi SÜRÜCÜ BAKIMI 10g (kâhin bakımı 25 İ25-3)
KD_TERS = {}
for _k, _p in KD.items():
    if _p and _p not in KD_TERS:
        KD_TERS[_p] = _k
UYGULANDI = {"yapildi", "faturada", "onceden", "rapor", "bekleyen", "devir"}


def finansman_yok(S):
    """SÜRÜCÜ BAKIMI 10: programın gider türü listesinde finansman yok (Ç7b B-1 = B: 780 sonraki sürüm; U 2.5.1-Ç7b-B1), sürücü 'other' (770) gönderir. Devirden sonraki raporlarda BUGÜN
    görünümü olmadığından kâhinin tam koşusu da bu türle (genel) yapılır; devirden önceki raporlarda U satırları AYNEN durur."""
    s2 = copy.deepcopy(S)
    n = 0
    for o in s2["olaylar"]:
        if o.get("gider_turu") == "finansman":
            o["gider_turu"] = "genel"
            n += 1
    return s2, n


def kahin_raporlari(S, P, B, M, DAL, dal_etiket):
    """Programın uygulamadığı / reddettiği olaylar çıkarılmış senaryoyla kâhinin raporları (yoksa beklenen dosyanın dalı)."""
    durum = {int(x["no"]): x.get("durum") for x in P.get("olaylar") or [] if str(x.get("no", "")).isdigit()}
    cikar = [i for i, o in enumerate(S["olaylar"], 1) if durum.get(i) is not None and durum[i] not in UYGULANDI]
    if not cikar and dal_etiket in (B.get("dallar") or {}):
        return (B["dallar"][dal_etiket].get("raporlar") or {}), [], None
    s2 = copy.deepcopy(S)
    s2["olaylar"] = [o for i, o in enumerate(S["olaylar"], 1) if i not in set(cikar)]
    try:
        return M.Model(s2, DAL).kos()["raporlar"], cikar, None
    except Exception as e:   # kâhin bu kısaltılmış senaryoyu koşamıyor → bu senaryonun mali satırları ÖLÇÜLEMEDİ (neden yazılır)
        return {}, cikar, f"{type(e).__name__}: {str(e)[:200]}"


def _ana(k):
    m = re.match(r"\d{3}", k)
    return m.group(0) if m else None


def _kd_kanon(kod):
    return kod.split(":")[0]


def gt_satirlari(m, k):
    """(alan, anahtar, program, kâhin) dörtlüleri."""
    out = []
    items = {i["kod"]: i for i in m.get("items") or []}
    sub = m.get("subtotals") or {}
    for kod in GT_KALEM:
        p = sub.get(GT_ALT[kod]) if kod in GT_ALT else (items.get(kod) or {}).get("tutarMinor")
        out.append(("gt_kalem", kod, p, (k.get("kalemler") or {}).get(kod)))
    ph, tah = {}, {}
    for i in m.get("items") or []:
        for h in i.get("hesaplar") or []:
            parts = h.get("altlar") or []
            if parts:
                for a in parts:
                    ph[a["hesap"]] = ph.get(a["hesap"], 0) + a["tutarMinor"]
            else:
                ph[h["hesap"]] = ph.get(h["hesap"], 0) + h["tutarMinor"]
            if h.get("tahmini"):
                tah[h["hesap"]] = True
    kh, ktah = {}, {}
    for key, v in (k.get("hesaplar") or {}).items():
        hesap = key.replace(" (Tahmini)", "")
        kh[hesap] = kh.get(hesap, 0) + v
        if key.endswith(" (Tahmini)"):
            ktah[hesap] = True
    for h in sorted(set(ph) | set(kh)):
        p, kv = ph.get(h, 0), kh.get(h, 0)
        if p or kv:
            out.append(("gt_hesap", h, p, kv))
    for h in sorted(set(tah) | set(ktah)):
        out.append(("gt_tahmini", h, bool(tah.get(h)), bool(ktah.get(h))))
    out.append(("gt_tahmini", "smm", bool((m.get("smm") or {}).get("estimated")), bool(k.get("tahmini"))))
    if k.get("hesaplanmadi"):
        out.append(("gt_hesaplanmadi", "-", None, True))
    out.append(("gt_bilgi_amacli", "-", bool(m.get("bilgiAmacli")), bool(k.get("bilgi_amacli"))))
    out += kd_satirlari("gt", m, k)
    return out


def kd_satirlari(on, m, k):
    out = []
    pk = {}
    for x in m.get("kesinDegil") or []:
        kanon = KD_TERS.get(x["kod"], "p:" + x["kod"])
        pk[kanon] = True
    kk = {}
    for c in k.get("kesin_degil") or []:
        kk[_kd_kanon(c)] = True
    for c in sorted(set(pk) | set(kk)):
        out.append((f"{on}_kd", c, "var" if pk.get(c) else "yok", "var" if kk.get(c) else "yok"))
    if on == "bil":
        pb = {x.get("kod"): True for x in m.get("bilgi") or []}
        kb = {BILGI.get(_kd_kanon(str(x)), str(x)): True for x in k.get("bilgi") or []}
        for c in sorted(set(pb) | set(kb)):
            out.append(("bil_bilgi", c, "var" if pb.get(c) else "yok", "var" if kb.get(c) else "yok"))
    return out


def bil_satirlari(m, k):
    out = []
    pk, ph = {}, {}
    gy = None
    for side in ("aktif", "pasif"):
        for g in (m.get(side) or {}).get("gruplar") or []:
            for kal in g.get("kalemler") or []:
                kod = KALEM_ADI.get(kal["kod"], kal["kod"])
                pk[kod] = pk.get(kod, 0) + kal["tutarMinor"]
                if kal["kod"] == "V.GY":
                    gy = kal
                for h in kal.get("hesaplar") or []:
                    if kal["kod"] == "V.GY":
                        key = "GY"
                    elif h.get("hesaplanmis") and not h.get("hesap"):
                        key = "DNK"
                    elif h.get("yil") and str(h.get("ad") or "").startswith("Önceki Yıl"):
                        key = "OY:" + str(h["ad"])   # SÜRÜCÜ BAKIMI 10: yeni yıl dosyasında dağıtılmamış geçen yıl kârı / zararı — iki tarafın satır ADI aynı (590 / 591'in yılı)
                    else:
                        key = _ana(h.get("hesap") or "") or ("?" + str(h.get("hesap")))
                    # Ters bakiye brütleştirmesi (kitap §7.3): program satırı karşı kalemin hesabıyla adlandırır (ör. alacaklı 120 → III.D '340') ve kaynağı `kaynaklar`da verir;
                    # kâhinin `detay` anahtarı KAYNAK hesaptır (III.D '120'). Eşleme kaynak hesapla (anlamıyla); kaynaklarla açıklanmayan kalan satırın kendi hesabında.
                    kalan = h["tutarMinor"]
                    for kay in h.get("kaynaklar") or []:
                        kk_ = _ana(kay.get("hesap") or "") or ("?" + str(kay.get("hesap")))
                        ph[(kod, kk_)] = ph.get((kod, kk_), 0) + kay["tutarMinor"]
                        kalan -= kay["tutarMinor"]
                    if kalan or not h.get("kaynaklar"):
                        ph[(kod, key)] = ph.get((kod, key), 0) + kalan
    kk = {}
    for side in ("aktif", "pasif"):
        for kod, v in (k.get(side) or {}).items():
            kk[kod] = kk.get(kod, 0) + v
    for kod in sorted(set(pk) | set(kk)):
        p, kv = pk.get(kod, 0), kk.get(kod, 0)
        if p or kv:
            out.append(("bil_kalem", kod, p, kv))
    kh = {}
    for kal, d in (k.get("detay") or {}).items():
        for key, v in d.items():
            if key.startswith("Dönem Net Kârı"):
                a = "DNK"
            elif key.startswith("Geçmiş Yıllar — Kapanmamış"):
                a = "GY"
            elif key.startswith("Önceki Yıl"):
                a = "OY:" + key
            else:
                a = _ana(key) or ("?" + key)
            kh[(kal, a)] = kh.get((kal, a), 0) + v
    for key in sorted(set(ph) | set(kh)):
        p, kv = ph.get(key, 0), kh.get(key, 0)
        if p or kv:
            out.append(("bil_hesap", f"{key[0]}|{key[1]}", p, kv))
    t = m.get("toplamlar") or {}
    hs = m.get("hesaplanmis") or {}
    gy_h = {h.get("hesap"): h["tutarMinor"] for h in (gy or {}).get("hesaplar") or []}
    prog = {
        "aktif": t.get("aktifMinor"), "pasif": t.get("pasifMinor"), "fark": t.get("farkMinor"),
        "donem_net_kari": (hs.get("donemNetKari") or {}).get("tutarMinor", 0) if hs.get("donemNetKari") else 0,
        "gecmis_yillar_kapanmamis": (gy or {}).get("tutarMinor", 0),
        "gecmis_yillar_kar": gy_h.get("570", 0),
        "gecmis_yillar_zarar": -gy_h.get("580", 0),
    }
    kah = {"aktif": k.get("aktif_toplam"), "pasif": k.get("pasif_toplam"), "fark": k.get("fark"), "donem_net_kari": k.get("donem_net_kari", 0),
           "gecmis_yillar_kapanmamis": k.get("gecmis_yillar_kapanmamis", 0), "gecmis_yillar_kar": k.get("gecmis_yillar_kar", 0), "gecmis_yillar_zarar": k.get("gecmis_yillar_zarar", 0)}
    for a in prog:
        out.append(("bil_toplam", a, prog[a], kah[a]))
    out.append(("bil_bilgi_amacli", "-", bool(m.get("bilgiAmacli")), bool(k.get("bilgi_amacli"))))
    out += kd_satirlari("bil", m, k)
    return out


def deg_satirlari(m, k, urun_kimlik):
    out = []
    pu = {}
    for x in m.get("products") or []:
        u = urun_kimlik.get(x["id"], "?" + x["id"])
        pu[u] = x
    ku = k.get("urunler") or {}
    for u in sorted(set(pu) | set(ku)):
        x, y = pu.get(u) or {}, ku.get(u) or {}
        out.append(("deg_deger", u, x.get("valueMinor"), y.get("deger")))
        out.append(("deg_miktar", u, None if not x else str(x.get("qty")), y.get("miktar")))
        kb = None
        if y.get("birim") is not None:
            pay, _, payda = str(y["birim"]).partition("/")
            kb = round(int(pay) / int(payda or 1) / 100, 4)
        out.append(("deg_birim", u, None if not x else round(float(x.get("unitCost") or 0), 4), kb))
    out.append(("deg_toplam", "-", (m.get("totals") or {}).get("dssMinor"), k.get("toplam")))
    pe = {urun_kimlik.get(i, "?" + str(i)) for i in ((x.get("id") or x.get("itemId") or x.get("productId")) if isinstance(x, dict) else x for x in m.get("negative") or [])}
    ke = set(k.get("eksi") or [])
    for u in sorted(pe | ke):
        out.append(("deg_eksi", u, u in pe, u in ke))
    pw = set()
    for w in m.get("warnings") or []:
        pw.add(("KG10_ALIS_FIYATI_YOK" if w.get("type") == "fiyat-yok" else "p:" + str(w.get("type"))) + ":" + urun_kimlik.get(w.get("id") or w.get("productId") or "", "?"))
    kw = set(k.get("uyarilar") or [])
    for w in sorted(pw | kw):
        out.append(("deg_uyari", w, w in pw, w in kw))
    return out


def satirlar(tur, mali, kahin, urun_kimlik):
    if tur == "gelir_tablosu":
        return gt_satirlari(mali, kahin)
    if tur == "bilanco":
        return bil_satirlari(mali, kahin)
    if tur == "degerleme":
        return deg_satirlari(mali, kahin, urun_kimlik)
    return []


TUREV_ALANLAR = {"gt_kalem", "gt_hesap", "bil_kalem", "bil_hesap", "bil_toplam"}


def gerekli(tur, k):
    """KAPSAM DENETİMİ (yukarıdaki satır üreticilerinden BAĞIMSIZ, yalnız kâhin çıktısından): kâhinin her kalemi / Kesin Değil kodu / bilgi satırı / tahmin işareti / ürünü bir
    satırla karşılaştırılmış olmalı — eksikse sessiz kaybolmaz (karsilastir.py 'mali_kapsam' SINIFLANMADI satırı yazar)."""
    req = set()
    if tur == "gelir_tablosu":
        req |= {("gt_kalem", c) for c in (k.get("kalemler") or {})}
        req |= {("gt_hesap", h.replace(" (Tahmini)", "")) for h, v in (k.get("hesaplar") or {}).items() if v}
        req |= {("gt_tahmini", "smm"), ("gt_bilgi_amacli", "-")}
        req |= {("gt_kd", c.split(":")[0]) for c in k.get("kesin_degil") or []}
    elif tur == "bilanco":
        req |= {("bil_kalem", c) for side in ("aktif", "pasif") for c, v in (k.get(side) or {}).items() if v}
        req |= {("bil_toplam", c) for c in ("aktif", "pasif", "fark", "donem_net_kari", "gecmis_yillar_kapanmamis", "gecmis_yillar_kar", "gecmis_yillar_zarar")}
        req |= {("bil_kd", c.split(":")[0]) for c in k.get("kesin_degil") or []}
        req |= {("bil_bilgi", BILGI.get(_kd_kanon(str(c)), str(c))) for c in k.get("bilgi") or []}
        req.add(("bil_bilgi_amacli", "-"))
    elif tur == "degerleme":
        for u in k.get("urunler") or {}:
            req |= {("deg_deger", u), ("deg_miktar", u), ("deg_birim", u)}
        req.add(("deg_toplam", "-"))
        req |= {("deg_eksi", u) for u in k.get("eksi") or []}
        req |= {("deg_uyari", w) for w in k.get("uyarilar") or []}
    return req


# ---- Ç6-ÖN sınıflama yardımcıları (yalnız alan eşlemesi; kâhinin kuralı yorumlanmaz) ----
HESAP_ALANLAR = {"gt_hesap", "bil_hesap"}
IADE_ACIKLAMA = ("kalemsiz iade programda asıl satırdan MİKTARLA seçilir ve stoğa döner (kâhinin kalemsiz iadesi miktarsız) — dönem sonu stok değeri / tahmini satışların maliyeti "
                 "karşılaştırılamaz (sürücü eşleme sınırı; devir karşılaştırmasının §0.4 sınırının aynısı: kapanis DSS / N01 ÖLÇÜLEMEDİ)")


def turev_satiri(alan, anahtar):
    """Başka satırların toplamından türeyen satır: kalem, toplam, Bilanço'nun hesaplanmış Dönem Net Kârı / Geçmiş Yıllar satırı."""
    return alan in ("gt_kalem", "bil_kalem", "bil_toplam") or (alan == "bil_hesap" and anahtar.split("|")[-1] in ("DNK", "GY"))


def stok_degeri(alan, anahtar):
    """Değeri dönem sonu stok değerlemesine bağlı hesap satırı: Gelir Tablosu 621 (tahmini satışların maliyeti), Bilanço 153 (tahmini değerleme)."""
    return (alan == "gt_hesap" and _ana(anahtar) == "621") or (alan == "bil_hesap" and anahtar.split("|")[-1] == "153")


def rapor_sonu(tur, m):
    return m.get("to") if tur == "gelir_tablosu" else m.get("date")


def kalemsiz_iade_var(r, P, son):
    """Raporun gününe kadar kalemsiz iade var mı (programın sürücüye bildirdiği; rapor kaydında yoksa devir kayıtlarındaki liste)."""
    liste = r.get("kalemsiz_iade")
    if liste is None:
        gor = {}
        for dv in (P.get("devirler") or {}).values():
            for x in dv.get("kalemsiz_iade") or []:
                gor[(x.get("olay"), x.get("urun"))] = x
        liste = list(gor.values())
    return any(son and str(x.get("tarih", "9999")) <= son and abs(float(x.get("miktar") or 0)) > 1e-9 for x in liste)


def mali_turev(x, out, m):
    """Türev satırın sınıfı aynı raporun hesap satırlarından: dayanak = AYNI olmayan hesap satırları (kalem satırında önce o kalemin hesapları). Dayanaklardan biri SINIFLANMADI ise
    SINIFLANMADI kalır; ÖLÇÜLEMEDİ varsa ÖLÇÜLEMEDİ; yoksa sınıfların birleşimi. Dayanak yoksa None (var olan karşılaştırmadan TÜREV denenir)."""
    hes = [y for y in out if y["alan"] in HESAP_ALANLAR and not turev_satiri(y["alan"], y["anahtar"]) and y["sinif"] != "AYNI"]
    dayanak = hes
    if x["alan"] == "bil_kalem":
        dayanak = [y for y in hes if y["alan"] == "bil_hesap" and y["anahtar"].split("|")[0] == x["anahtar"]] or hes
    elif x["alan"] == "gt_kalem" and x["anahtar"] not in GT_ALT:
        item = next((i for i in m.get("items") or [] if i.get("kod") == x["anahtar"]), None)
        hs = {_ana(h.get("hesap") or "") for h in (item or {}).get("hesaplar") or []} - {None}
        dayanak = [y for y in hes if y["alan"] == "gt_hesap" and _ana(y["anahtar"]) in hs] or hes
    if not dayanak:
        return None
    siniflar = {s_ for y in dayanak for s_ in str(y["sinif"]).split("/")}
    if "SINIFLANMADI" in siniflar:
        return "SINIFLANMADI", "TÜREV YOK: dayanak hesap satırlarından biri sınıflanmadı", []
    sinif = "OLCULEMEDI" if "OLCULEMEDI" in siniflar else "/".join(sorted(siniflar))
    ack = "TÜREV (mali): aynı raporun hesap satırlarından (" + ", ".join(sorted({f"{y['alan']}:{y['anahtar']}={y['sinif']}" for y in dayanak}))[:300] + ")"
    return sinif, ack, sorted({k for y in dayanak for k in (y.get("kimlik") or [])})


def turev_sinif(alan, anahtar, var_olan):
    """TÜREV: aynı raporun var olan hesap satırlarında (alan ana / alt / cari) sınıflanmış (AYNI olmayan) fark varsa ve bu mali satır o hesaplardan türüyorsa o sınıf(lar)."""
    farkli = [x for x in var_olan if x.get("sinif") not in ("AYNI", None, "SINIFLANMADI")]
    if not farkli:
        return None
    def ana_of(x):
        return _ana(str(x.get("anahtar"))) if x.get("alan") != "cari" else None
    hesaplar = {ana_of(x) for x in farkli} - {None}
    cari_var = any(x.get("alan") == "cari" for x in farkli)
    ilgili = []
    if alan in ("gt_hesap", "bil_hesap"):
        a = _ana(anahtar.split("|")[-1]) if alan == "bil_hesap" else _ana(anahtar)
        if a and (a in hesaplar or (cari_var and a in ("120", "320", "336", "128", "340", "159"))):
            ilgili = [x for x in farkli if ana_of(x) == a or (x.get("alan") == "cari" and a in ("120", "320", "336", "128", "340", "159"))]
    else:
        ilgili = farkli   # kalem / toplam / Kesin Değil satırı: raporun hesap farklarının tamamından türer
    if not ilgili:
        return None
    sinif = "/".join(sorted({c for x in ilgili for c in str(x["sinif"]).split("/")}))
    ack = "TÜREV: aynı raporun hesap satırlarındaki sınıflanmış farktan (" + ", ".join(sorted({f"{x['alan']}:{x['anahtar']}={x['sinif']}" for x in ilgili}))[:300] + ")"
    kimlik = sorted({k for x in ilgili for k in (x.get("kimlik") or [])})
    return sinif, ack, kimlik
