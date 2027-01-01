# -*- coding: utf-8 -*-
"""SÜRÜCÜ BAKIMI 6 (2.5.1 devir sürücüsü) — kâhinin DEVİR raporu ↔ programın DEVİR PLANI (ön izleme; program devri henüz UYGULAMIYOR).

Eşleme tablosu: docs/devir/2.5.1-DEVAM/sur-rapor.md §0 (koddan önce yazıldı). Karşılaştırılan yalnız DEVİR ANINDA hesaplananlar (A): arşiv kapanışı, yeni yıl açılışı,
kapanış fişleri (tutar + sıra), açık kalemler ve vadeleri, cari bakiyesi / net satır, ekstre satırları, taksit kartları (kapalı / ödenmiş / iptalle kapanmış dahil),
şüpheli, stok, N-13 (vergi hariç değil: fiş ∪ vergi listesi). Devirden SONRAKİ olaylar (B) karşılaştırılmaz — program.mjs "bekleyen" yazar, karşılaştırıcı U (kimlik).
Kâhinin ikinci seçenekteki beklenenini kâhin modeli bellekte koşarak verir (senaryonun yalnız o devir olayının `secenek` alanı değişir; kâhin klasörüne yazılmaz).
Bu modül karsilastir.py'nin bağlamıyla çağrılır (satir: AYNI / siniflama.json / SINIFLANMADI).

Öz denetim bozmaları (`--boz <ad>`; programın KODU değil, karşılaştırmanın program girdisi bozulur — kabul koşulu C): vade · isaret · sira · aktarim · kart · ondenetim.
"""
import copy
import json
from collections import Counter, defaultdict

SEC_PROG = {"borc_alacak": "borc-alacak", "sadece_bakiye": "sadece-bakiye"}
TOPLAM_ADI = {"borc-toplami": "Borç Toplamı", "alacak-toplami": "Alacak Toplamı", "devir-bakiyesi": "Devir Bakiyesi"}
KAPANIS_SIRASI = ["N-01", "N-02", "N-03", "N-04", "N-05", "N-06", "N-07"]
bos = lambda v: v is None or (not isinstance(v, bool) and v == 0) or v in ("", [], {})   # GÖ geçişinde eksik anahtar: programın boş değeri
GO_IS = "Gider Ödemesi (GÖ)"   # program.mjs ile aynı (uygulanmadi iş adı; cari koşucuda GO_PAKET)


def gun_iso(m):
    m = str(m or "")
    if len(m) == 10 and m[2] == "." and m[5] == ".":
        return f"{m[6:10]}-{m[3:5]}-{m[0:2]}"
    return m


def sayi(x):
    """Kâhinin miktar metni ("7", "10000/3", "-15") → kesirli sayı (karşılaştırma için 6 hane)."""
    t = str(x)
    if "/" in t:
        a, b = t.split("/", 1)
        return round(float(a) / float(b), 6)
    try:
        return round(float(t), 6)
    except ValueError:
        return t


def yilsiz(m):
    """Kâhinin yılsız geçmiş yıl alt hesabı (`570.0000` / `580.0000` — M-11 açılış eşleştirmesinin yılı belirtilmemiş satırı; kâhin README K-D SONRAYA 3) ↔ programın alt
    hesapsız 570 / 580'i (s31): sürücü eşlemesi, ana hesaba çevrilir."""
    out = {}
    for k, v in m.items():
        k2 = k[:-5] if k.endswith(".0000") else k
        out[k2] = out.get(k2, 0) + v
    return out


def boz(P, ad):
    """Öz denetim: programın PLAN girdisini bellekte boz (dosyaya yazılmaz). Dönüş: bozmanın yapıldığı yer (yapılamadıysa None)."""
    # SÜRÜCÜ BAKIMI 7 — üç yeni bozma (görev metni İş 4): redkod (yeni red kodu eşlemesi bozulur: programın `kural-farki-kilit` maddesi tek nedenli `kural-farki` gibi okunur) ·
    # olayatla (yeni olay türü atlanır: `hesapsiz_pos` / `donem_kilidi_ac` / `devir_kapanisi` olayı programa uygulanmamış — api_yok — sayılır) · kayitgunu (s140 sınıfı: K+1 Kayıt
    # Tarihli Excel kartı bir gün kayar — kartın programdaki defter maddesi (olayın kendi farkı) arşivin K kapanışına eklenir, kart K'de sayılmış gibi).
    if ad == "redkod":
        for x in P["olaylar"]:
            if x.get("tur") == "devir" and x.get("durum") == "red" and "kural-farki-kilit" in str(x.get("kod") or "").split(","):
                x["kod"] = ",".join("kural-farki" if k == "kural-farki-kilit" else k for k in str(x["kod"]).split(","))
                return f"olay {x['no']}: programın 'kural-farki-kilit' maddesi 'kural-farki' diye okundu"
        return None
    # SÜRÜCÜ BAKIMI 8 (2.5.2 SE2 — görev metni İş 7): poskod (aşan POS iadesinin program kodu başka bir 409 kodu okunur — POS_IADE_ASIMI eşlemesi bozulur) · olayatla_go
    # (Gider Ödemesi olayı "uygulanmadi / GÖ" yerine sessizce atlanır — api_yok).
    if ad == "poskod":
        for x in P["olaylar"]:
            if x.get("tur") == "pos_iade" and x.get("durum") == "red" and x.get("kod") == "pos-refund-exceeds":
                x["kod"] = "period-locked"
                return f"olay {x['no']}: aşan POS iadesinin kodu 'period-locked' okundu"
        return None
    if ad == "olayatla_go":
        for x in P["olaylar"]:
            if x.get("durum") == "uygulanmadi" and x.get("is") == "Gider Ödemesi (GÖ)":
                x["durum"], x["neden"] = "api_yok", f"öz denetim: Gider Ödemesi olayı sürücüde atlandı ({x['tur']})"
                x.pop("is", None)
                return f"olay {x['no']} {x['tur']} (GÖ) atlandı (api_yok)"
        return None
    # SÜRÜCÜ BAKIMI 8 (2.5.2 — görev metni 4. adım, her yeni eşlemeye bir bozma): kdvaylar (devir reddinin KDV ayları listesine olmayan ay eklenir — DEVIR_KDV_MAHSUBU
    # 'aylar' karşılaştırması) · olayatla_sirayla / olayatla_kaynakpos / olayatla_iadeduzen (Sırayla Mahsup Et / kayıt ya da stoktan POS tahsilatı / iade Düzenle olayı
    # sessizce atlanır — api_yok) · iadekalem (devirde iade belgesinin açık kalemi açıklamasından tanınmaz — tür 'iade' eşlemesi) · altdefter (programın digerAltDefter
    # kalemleri N13'ten düşer) · atlandi (programın atladığı Excel satırı 'yapıldı' okunur — atlanan kartsız kâhin kopyası kullanılmaz).
    if ad == "kdvaylar":
        for x in P["olaylar"]:
            if x.get("tur") == "devir" and x.get("durum") == "red" and x.get("aylar"):
                x["aylar"] = list(x["aylar"]) + ["1999-01"]
                return f"olay {x['no']}: devir reddinin KDV aylarına 1999-01 eklendi"
        return None
    if ad in ("olayatla_sirayla", "olayatla_kaynakpos", "olayatla_iadeduzen"):
        sec = {
            "olayatla_sirayla": lambda x: x.get("tur") == "kdv_sirayla_mahsup",
            "olayatla_kaynakpos": lambda x: x.get("tur") == "tahsilat" and str(x.get("yol") or "").startswith(("kayıt kartı › Tahsilat", "Stok › Çıkış")),
            "olayatla_iadeduzen": lambda x: x.get("tur") == "duzenle" and str(x.get("yol") or "").startswith("iade kartı › Düzenle"),
        }[ad]
        for x in P["olaylar"]:
            if sec(x) and x.get("durum") in ("yapildi", "red"):
                x["durum"], x["neden"] = "api_yok", f"öz denetim: olay sürücüde atlandı ({x['tur']})"
                return f"olay {x['no']} {x['tur']} atlandı (api_yok)"
        return None
    if ad == "iadekalem":
        for dad, d in (P.get("devirler") or {}).items():
            for sec_ in (d.get("sonuclar") or {}).values():
                ny = ((((sec_ or {}).get("sonuc") or {}).get("plan") or {}).get("newYear") or {})
                for c in ny.get("cariler") or []:
                    for s_ in c.get("satirlar") or []:
                        m = str(s_.get("aciklama") or "")
                        # programın iade belgesi kalemi: açıklamada belge no + "İade" (ör. 'Devir: FIS2026000000001 Alıştan İade (05.12.2026)')
                        if s_.get("tur") == "acik-kalem" and m.startswith("Devir: ") and "İade (" in m:
                            s_["aciklama"] = "Devir: BILINMEYEN İade (" + m.rsplit(" (", 1)[-1]
                            return f"{dad}: {c['cari']} iade kaleminin açıklamasındaki belge no '{m}' → tanınmaz"
        return None
    if ad == "altdefter":
        for dad, d in (P.get("devirler") or {}).items():
            for sec_ in (d.get("sonuclar") or {}).values():
                ny = ((((sec_ or {}).get("sonuc") or {}).get("plan") or {}).get("newYear") or {})
                if any(int(x.get("minor") or 0) for x in ny.get("digerAltDefter") or []):
                    ny["digerAltDefter"] = []
                    return f"{dad}: digerAltDefter kalemleri çıkarıldı"
        return None
    if ad == "atlandi":
        for x in P["olaylar"]:
            if x.get("durum") == "atlandi":
                x["durum"] = "yapildi"
                return f"olay {x['no']} {x['tur']}: programın atladığı satır 'yapıldı' okundu"
        return None
    if ad in ("olayatla", "olayatla_kilit", "olayatla_kapanis"):
        # olayatla: ilk yeni olay (senaryodaki sırayla); _kilit / _kapanis: yalnız donem_kilidi_ac / devir_kapanisi (her yeni olay türünün atlanması ayrı yakalanır).
        turler = {"olayatla": ("hesapsiz_pos", "donem_kilidi_ac", "devir_kapanisi"), "olayatla_kilit": ("donem_kilidi_ac",), "olayatla_kapanis": ("devir_kapanisi",)}[ad]
        for x in P["olaylar"]:
            if x.get("tur") in turler and x.get("durum") in ("yapildi", "red"):
                x["durum"], x["neden"] = "api_yok", f"öz denetim: olay türü sürücüde atlandı ({x['tur']})"
                return f"olay {x['no']} {x['tur']} atlandı (api_yok)"
        return None
    if ad == "kayitgunu":
        import datetime
        for dad, d in (P.get("devirler") or {}).items():
            K = d.get("K") or ""
            if not K:
                continue
            k1 = (datetime.date.fromisoformat(K) + datetime.timedelta(days=1)).isoformat()
            ters = {v: k for k, v in ((d.get("kimlik") or {}).get("cari") or {}).items()}
            for x in P["olaylar"]:
                if x.get("tur") == "taksit_excel" and x.get("tarih") == k1 and x.get("delta"):
                    for sec in (d.get("sonuclar") or {}).values():
                        ar = (((sec or {}).get("sonuc") or {}).get("plan") or {}).get("archive") or {}
                        kb = ar.setdefault("kapanisBakiyeleri", [])
                        for hesap, v in (x["delta"].get("ana") or {}).items():
                            if hesap in ("120", "320", "336"):
                                for c, cv in (x["delta"].get("cari") or {}).items():
                                    kb.append({"hesap": hesap, "alt": "", "cari": ters.get(c, c), "minor": cv})
                            else:
                                kb.append({"hesap": hesap, "alt": "", "cari": "", "minor": v})
                    return f"{dad}: {x.get('id')} (Kayıt Tarihi {k1}) bir gün kaydı — maddesi K kapanışına eklendi"
        return None
    for dad, d in (P.get("devirler") or {}).items():
        sonuc = ((d.get("sonuclar") or {}).get(d.get("secenek")) or {}).get("sonuc") or {}
        plan = sonuc.get("plan") or {}
        ny = plan.get("newYear") or {}
        ar = plan.get("archive") or {}
        if ad == "vade":
            for c in ny.get("cariler") or []:
                for s_ in c.get("satirlar") or []:
                    if s_.get("tur") == "acik-kalem" and s_.get("vade"):
                        y, a, g = (int(v) for v in s_["vade"].split("-"))
                        import datetime
                        s_["vade"] = (datetime.date(y, a, g) + datetime.timedelta(days=1)).isoformat()
                        return f"{dad}: {c['cari']} açık kalem {s_.get('kaynakKimlik')} vadesi +1 gün"
        elif ad == "isaret":
            for c in ny.get("cariler") or []:
                for s_ in c.get("satirlar") or []:
                    if s_.get("tur") in TOPLAM_ADI:
                        s_["yon"] = "credit" if s_.get("yon") == "debt" else "debt"
                        return f"{dad}: {c['cari']} '{s_.get('aciklama')}' satırının yönü ters"
        elif ad == "sira":
            f = ar.get("kapanisFisleri") or []
            if len(f) >= 2:
                f[0], f[-1] = f[-1], f[0]
                return f"{dad}: kapanış fişleri {f[-1]['kod']} ↔ {f[0]['kod']} yer değişti"
        elif ad == "aktarim":
            f = ar.get("kapanisFisleri") or []
            for i, x in enumerate(f):
                if x.get("type") == "prior-year-result":
                    del f[i]
                    return f"{dad}: önceki yıl sonucu fişi {x.get('kod')} çıkarıldı"
        elif ad == "kart":
            k = ny.get("kartlar") or []
            for i, x in enumerate(k):
                if x.get("durum") == "kapali" or not any((t.get("kalanMinor") or 0) > 0 for t in x.get("taksitler") or []):
                    del k[i]
                    return f"{dad}: kapalı / ödenmiş kart {x.get('kart')} listeden düştü"
        elif ad == "ondenetim":
            od = sonuc.get("onDenetim") or {}
            if od.get("durdurur"):
                od["durdurur"] = []
                od["gecebilir"] = True
                for x in P["olaylar"]:
                    if x.get("tur") == "devir" and x.get("devir") == dad and x.get("durum") == "red":
                        x["durum"] = "devir"
                        x.pop("kod", None)
                return f"{dad}: DURDURUR maddeleri kaldırıldı (devir geçer)"
    return None


def calistir(ctx):
    """ctx: karsilastir.py'nin değişkenleri (S, P, B, M, A, tyk_satir, YOK_BUGUN, OZ). Dönüş: {rapor_adi: rapor} (raporlar'a eklenir)."""
    S, P, B, M, A = ctx["S"], ctx["P"], ctx["B"], ctx["M"], ctx["A"]
    tyk_satir, YOK = ctx["tyk_satir"], ctx["YOK_BUGUN"]
    cikti = {}
    alt_model = {}
    ham = json.load(open(A.senaryo, encoding="utf-8"))
    for i_, o_ in enumerate(ham["olaylar"]):   # SÜRÜCÜ BAKIMI 10e: Excel kartı modele programa girilen vadeleriyle (karsilastir.py VADE_ESLE)
        if o_["tur"] == "taksit_excel":
            ham["olaylar"][i_] = dict(o_, taksitler=S["olaylar"][i_].get("taksitler"))

    # SÜRÜCÜ BAKIMI 8 (s181a / s181b — İ17-8): programın ATLADIĞI Excel satırları (durum "atlandi"; ör. v2.4.9'un aynı adlı ikinci kişinin kartını atlaması — 2.5.0 Ç7b P7
    # (S219 = A) düzeltti) karsilastir.py'nin adım koşusunda kâhine uygulanmaz; devir raporu ise beklenen dosyasının TAM koşusundan geliyordu → atlanan kartın carisi (C1)
    # her devir satırında fark veriyordu. Atlanan olay varsa kâhinin devir raporu o olaylar çıkarılmış kopyada (ve programın bağladığı cariyle — esle_cari) yeniden koşulur
    # (bellekte; kâhin klasörüne yazılmaz). Atlanan olayın kendisi uygulanamayan olay olarak ayrıca sınıflanır.
    atla_no = {int(x["no"]) for x in P.get("olaylar") or [] if x.get("durum") == "atlandi" and str(x.get("no", "")).isdigit()}
    esle = {int(x["no"]): x["esle_cari"] for x in P.get("olaylar") or [] if x.get("tur") == "taksit_excel" and x.get("esle_cari") and str(x.get("no", "")).isdigit()}

    def senaryo_kopyasi(no, sec, cikar=()):
        s2 = copy.deepcopy(ham)
        if sec is not None:
            s2["olaylar"][no - 1] = dict(s2["olaylar"][no - 1], secenek=sec)
        if atla_no:
            for i, c in esle.items():
                if s2["olaylar"][i - 1].get("cari") != c:
                    s2["olaylar"][i - 1] = dict(s2["olaylar"][i - 1], cari=c)
        cikan = set(cikar) | atla_no
        if cikan:
            s2["olaylar"] = [o for i, o in enumerate(s2["olaylar"], start=1) if i not in cikan]
        return s2

    def kahin_raporu(ad, sec, no):
        bek = (B["dallar"].get("A", {}).get("raporlar", {}) or {}).get(ad)
        if bek is not None and bek.get("secenek") == sec and not atla_no:
            return bek, "beklenen dosyası"
        if (no, sec) not in alt_model:
            alt_model[(no, sec)] = M.Model(senaryo_kopyasi(no, sec), M.Kurallar()).kos()
        not_ = "; programın atladığı olaylar çıkarıldı: " + ",".join(str(i) for i in sorted(atla_no)) if atla_no else ""
        return (alt_model[(no, sec)].get("raporlar") or {}).get(ad), "kâhin modeli (bellekte, seçenek değişik kopya" + not_ + ")"

    # SÜRÜCÜ BAKIMI 8 (2.5.2 SE2): programın uygulamadığı GÖ olayları (program.mjs "uygulanmadi", iş "Gider Ödemesi (GÖ)") — numaraları
    go_no = {int(x["no"]) for x in P.get("olaylar") or [] if x.get("durum") == "uygulanmadi" and x.get("is") == GO_IS and str(x.get("no", "")).isdigit()}
    go_var = bool(go_no)
    go_model = {}

    def kahin_go(ad, sec, no, kaynak):
        """GÖ olayları çıkarılmış senaryo kopyasında kâhin modelinin devir raporu (bellekte; kâhin klasörüne yazılmaz). Seçenek yalnız asıl rapor
        modelden geldiyse değişir (kahin_raporu ile aynı)."""
        if (no, sec) not in go_model:
            s3 = senaryo_kopyasi(no, sec if kaynak != "beklenen dosyası" else None, go_no)
            go_model[(no, sec)] = M.Model(s3, M.Kurallar()).kos()
        return (go_model[(no, sec)].get("raporlar") or {}).get(ad)

    for ad, d in (P.get("devirler") or {}).items():
        no = next((i for i, o in enumerate(S["olaylar"], start=1) if o["tur"] == "devir" and (o.get("ad") or f"devir-{i}") == ad), None)
        if no is None:
            continue
        km = d.get("kimlik") or {}
        cari_k = km.get("cari") or {}
        urun_k = km.get("urun") or {}
        olay_k = km.get("olay") or {}
        taksit_k = km.get("taksit") or {}
        alt_k = km.get("alt") or {}
        fno = km.get("faturaNo") or {}
        for sec, son in (d.get("sonuclar") or {}).items():
            rapor_adi = ad if sec == d.get("secenek") else f"{ad}@{sec}"
            out = {"tur": "devir", "dosya": "canli", "secenek": sec, "satirlar": []}
            cikti[rapor_adi] = out
            kah, kaynak = kahin_raporu(ad, sec, no)
            out["kahin_kaynak"] = kaynak
            plan = ((son or {}).get("sonuc") or {}).get("plan")
            od = ((son or {}).get("sonuc") or {}).get("onDenetim") or {}
            out["on_denetim"] = {"durdurur": [{k: x.get(k) for k in ("kod", "baslik", "metin", "git")} for x in od.get("durdurur") or []],
                                 "uyarir": [x.get("kod") for x in od.get("uyarir") or []]}
            if not son or not son.get("ok"):
                out["program_red"] = {k: son.get(k) for k in ("status", "kod", "ileti")} if son else None
            if kah is None or plan is None:
                # kâhin reddetti (rapor yok) ya da program planı üretmedi (POST reddi) → yalnız red karşılaştırması (redler bölümü)
                out["karsilastirilmadi"] = "kâhin raporu yok (kâhin reddi)" if kah is None else f"program planı yok ({(son or {}).get('kod')})"
                out["ozet"] = {s_: 0 for s_ in ("AYNI", "U", "P", "K", "R", "SINIFLANMADI", "OLCULEMEDI", "SUSMA")}
                continue
            # SÜRÜCÜ BAKIMI 8 (2.5.2 SE2): programın uygulamadığı Gider Ödemesi (GÖ) olayları varsa satırlar iki geçişte kurulur — önce GÖ olayları çıkarılmış kâhin
            # kopyasıyla (değerleri gomap'e), sonra asıl kâhinle; asıl geçişte gomap değeri tyk_satir'ın BUGÜN karşılığıdır.
            kah_go = kahin_go(ad, sec, no, kaynak) if go_var else None
            gomap = None
            kah_asil = kah
            for gecis, kah in ((("go", kah_go),) if kah_go is not None else ()) + (("asil", kah_asil),):
                sat = [] if gecis == "go" else out["satirlar"]

                def ekle(alan, anahtar, p, k, yok_go=False):
                    # SÜRÜCÜ BAKIMI 8 (2.5.2 SE2): GÖ'lü senaryoda ikinci geçişin (GÖ olayları çıkarılmış kâhin) değeri BUGÜN karşılığıdır — program = GÖ'süz kâhin ≠ kâhin
                    # → U kimlik "Gider Ödemesi (GÖ)"; başka her fark sınıflanır ya da SINIFLANMADI kalır (joker sınıf yok). yok_go: programda karşılığı olmayan GÖ görünümü.
                    if yok_go:
                        sat.append(tyk_satir(alan, anahtar, p, k, YOK, {GO_IS}, rapor_adi, yok=True))
                        return
                    b, km = YOK, set()
                    q = gomap.get((alan, anahtar)) if gomap is not None else None
                    if q:
                        b, km = q.pop(0), {GO_IS}
                    elif gomap is not None and q is None and bos(p):
                        # GÖ geçişinde bu anahtarın satırı yok: program tarafı iki geçişte AYNI olduğundan anahtarı yalnız asıl kâhin getirdi — GÖ'süz kâhin de bu
                        # anahtara bir şey yazmıyor. Program da BOŞ ise (0 / boş liste / boş sözlük / None) ikisi uyuşur → BUGÜN karşılığı program değeri. Program
                        # DOLU ise uyuşma kanıtlanamaz: b YOK kalır (SINIFLANMADI — joker yok).
                        b, km = p, {GO_IS}
                    sat.append(tyk_satir(alan, anahtar, p, k, b, km, rapor_adi))

                def olc(alan, anahtar, p, k, neden):
                    sat.append({"alan": alan, "anahtar": anahtar, "program": p, "kahin": k, "bugun": YOK, "sinif": "OLCULEMEDI", "aciklama": neden})

                ar = plan.get("archive") or {}
                ny = plan.get("newYear") or {}
                ckey = lambda c: cari_k.get(c, "?" + str(c))
                ekle("secenek", "meta", (plan.get("meta") or {}).get("secenek"), SEC_PROG.get(kah.get("secenek"), kah.get("secenek")))
                # Y35-7 / İ15-x: karşılığı girilmemiş avans bilgisi GÖ planının görünümü (programda yok) — U GÖ; kâhin yazmıyorsa AYNI
                ga = [x for x in kah.get("bilgi") or [] if x.get("kod") == "KARSILIGI_GIRILMEMIS_AVANS"]
                if ga or go_var:
                    ekle("bilgi", "KARSILIGI_GIRILMEMIS_AVANS", None, ga, yok_go=True)

                # ---- arşiv kapanışı (kapanıştan SONRA K bakiyeleri)
                def anahtar(hesap, alt, cari):
                    if cari:
                        return f"{hesap}|{ckey(cari)}"
                    if alt:
                        return alt_k.get(alt, alt)
                    return hesap

                def ana_topla(m):
                    o_ = defaultdict(int)
                    for k, v in m.items():
                        o_[k.split("|")[0].split(".")[0]] += v
                    return {k: v for k, v in o_.items() if v}

                def hucre_karsilastir(alan, prg, kah_m):
                    # 129: program CARİSİZ (d3t2 H5) — ana düzeyde; öbürleri ayrıntı düzeyinde + ana düzeyde toplam
                    prg = {k: v for k, v in prg.items() if v}
                    kah_m = yilsiz({k: v for k, v in kah_m.items() if v})
                    ayr = lambda m: {k: v for k, v in m.items() if not k.startswith("129")}
                    for k in sorted(set(ayr(prg)) | set(ayr(kah_m))):
                        ekle(alan, k, ayr(prg).get(k, 0), ayr(kah_m).get(k, 0))
                    pa, ka = ana_topla(prg), ana_topla(kah_m)
                    for k in sorted(set(pa) | set(ka)):
                        ekle(alan + "_ana", k, pa.get(k, 0), ka.get(k, 0))

                prg_ar = defaultdict(int)
                for x in ar.get("kapanisBakiyeleri") or []:
                    prg_ar[anahtar(x["hesap"], x.get("alt"), x.get("cari"))] += int(x.get("minor") or 0)
                hucre_karsilastir("arsiv", prg_ar, kah.get("arsiv_kapanis") or {})

                # ---- yeni yıl açılışı (plandan toplanır — eşleme §0.3)
                prg_ny = defaultdict(int)
                if ny.get("kasa"):
                    prg_ny["100"] += int(ny["kasa"].get("minor") or 0)
                for x in ny.get("banka") or []:
                    prg_ny[anahtar(x.get("hesap"), x.get("alt"), "")] += int(x.get("minor") or 0)
                for c in ny.get("cariler") or []:
                    t = sum((1 if s_.get("yon") == "debt" else -1) * int(s_.get("tutarMinor") or 0) for s_ in c.get("satirlar") or [])
                    prg_ny[f"{c['hesap']}|{ckey(c['cari'])}"] += t
                for x in ny.get("supheli") or []:
                    prg_ny[f"128|{ckey(x['cari'])}"] += int(x.get("kalanMinor") or 0)
                    prg_ny["129"] -= int(x.get("karsilikMinor") or 0)
                for x in ny.get("evraklar") or []:
                    if x.get("hesap"):
                        prg_ny[anahtar(x["hesap"], x.get("alt"), "")] += int(x.get("minor") or 0) * (-1 if x["hesap"] in ("103", "321") else 1)
                for x in ny.get("stok") or []:
                    prg_ny["153"] += int(x.get("degerMinor") or 0)
                for x in ny.get("vergi") or []:
                    prg_ny[x["hesap"]] += int(x.get("minor") or 0)
                for x in ny.get("digerAltDefter") or []:
                    prg_ny[anahtar(x.get("hesap"), x.get("alt"), "")] += int(x.get("minor") or 0)
                fis = ny.get("acilisFisi") or {}
                for ln in fis.get("lines") or []:
                    if ln["account"] == "519":
                        continue
                    prg_ny[anahtar(ln["account"], ln.get("sub"), ln.get("party"))] += int(ln.get("debit") or 0) - int(ln.get("credit") or 0)
                prg_ny["519"] = -sum(v for k, v in prg_ny.items() if k != "519")
                hucre_karsilastir("yeni", prg_ny, kah.get("yeni_acilis") or {})
                out["plan_gecici_hesap"] = next((x for x in plan.get("degismezler") or [] if x.get("kod") == "gecici-hesap"), None)

                # ---- kapanış (tutarlar + sıra)
                kap = kah.get("kapanis") or {}
                fisler = ar.get("kapanisFisleri") or []
                yil = str((plan.get("meta") or {}).get("yil") or kah.get("K", "")[:4])

                def fis_tutar(kod, hesap):
                    t = 0
                    for f in fisler:
                        if f.get("kod") == kod:
                            for ln in f.get("lines") or []:
                                if ln["account"] == hesap or (ln.get("sub") or "") == hesap:
                                    t += int(ln.get("debit") or 0) - int(ln.get("credit") or 0)
                    return t
                ekle("kapanis", "N01", fis_tutar("N-01", "621"), int((kap.get("N01") or {}).get(yil, 0)))
                ekle("kapanis", "R (Ç6 dönem sonucu)", ar.get("donemSonucuMinor"), (kap.get("R") or {}).get(yil, kap.get("sonuc")))
                ekle("kapanis", "sonuc (N-07 590 − 591)", -(fis_tutar("N-07", "590") + fis_tutar("N-07", "591")), kap.get("sonuc"))
                ekle("kapanis", "DSS", sum(int(x.get("degerMinor") or 0) for x in ny.get("stok") or []), kap.get("DSS"))
                prg_oy = {str(x["yil"]): {"R": x.get("tutarMinor"), "SMM": x.get("smmMinor")} for x in ar.get("oncekiYillar") or []}
                kah_oy = {str(k): {"R": v.get("R"), "SMM": v.get("SMM")} for k, v in (kap.get("onceki_yil") or {}).items()}
                for y in sorted(set(prg_oy) | set(kah_oy)):
                    ekle("kapanis", f"onceki_yil {y} R", (prg_oy.get(y) or {}).get("R"), (kah_oy.get(y) or {}).get("R"))
                    ekle("kapanis", f"onceki_yil {y} SMM", (prg_oy.get(y) or {}).get("SMM"), (kah_oy.get(y) or {}).get("SMM"))
                    pf = -sum(fis_tutar(f"onceki-yil-{y}", h) for h in (f"570.{y}", f"580.{y}"))
                    ekle("kapanis", f"onceki_yil {y} fiş (570 / 580.{y})", pf if f"onceki-yil-{y}" in {f.get('kod') for f in fisler} else None, (kah_oy.get(y) or {}).get("R"))
                if kap.get("aktarim"):
                    # SÜRÜCÜ BAKIMI 10 (S-1 = A): geçen yılın kârının 570.Y / 580.Y'ye aktarımı — Önceki Yıl Sonucu Fişi (aktarim-Y): 590 borç (kâr +) / 591 alacak (zarar −)
                    for y, v in sorted(kap["aktarim"].items()):
                        ekle("kapanis", f"aktarim {y}", fis_tutar(f"aktarim-{y}", "590") + fis_tutar(f"aktarim-{y}", "591") if any(f.get("kod") == f"aktarim-{y}" for f in fisler) else None, v)
                kodlar = [f.get("kod") for f in fisler]
                onceki = sorted(k for k in kodlar if str(k).startswith(("onceki-yil-", "aktarim-")))
                beklenen_sira = onceki + [k for k in KAPANIS_SIRASI if k in kodlar]
                ekle("kapanis", "fiş sırası", kodlar, beklenen_sira if set(beklenen_sira) == set(kodlar) else kodlar + ["?bilinmeyen kod"])
                dengesiz = [f.get("kod") for f in fisler if sum(int(ln.get("debit") or 0) - int(ln.get("credit") or 0) for ln in f.get("lines") or []) != 0 or f.get("date") != kah.get("K")]
                ekle("kapanis", "fişler dengede ve K tarihli", dengesiz, [])

                # ---- açık kalemler (carinin içinde çoklu küme) + tür sınıfı
                def kalem_metin(belge, vade, kalan):
                    return f"{belge}>{vade}:{kalan}"
                prg_k = defaultdict(list)
                prg_tur = defaultdict(Counter)
                # SÜRÜCÜ BAKIMI 8 (kâhin bakımı 17 madde 2 — İ17-7): kâhinin açık İADE kalemi (`iade:<belge>`, tür "iade"). Programın planında açık iade belgesi carinin
                # hareket satırından gelen kalemdir (rol "odeme", kalemSinifi "diger"; açıklama "Devir: <belge no> Alıştan / Satıştan İade (<gün>)") — belge numarası
                # programın faturaNo eşlemesiyle kâhinin İADE faturası kimliğine çıkıyorsa tür "iade" sayılır (yalnız tür adı; tutar / vade ayrıca karşılaştırılır).
                iade_idleri = {o.get("id") for o in S["olaylar"] if o.get("tur") in ("satis_iade_faturasi", "alis_iade_faturasi") and o.get("id")}

                def iade_kalemi(s_):
                    m = str(s_.get("aciklama") or "")
                    if not (m.startswith("Devir: ") and " (" in m):
                        return False
                    belge = m[7:].split(" (", 1)[0].split(" ", 1)[0]
                    return fno.get(belge) in iade_idleri

                # SÜRÜCÜ BAKIMI 14 (2.5.5 Z7 (7)): tamamı şüpheliye alınmış faturanın 0,00 TL'lik kalem satırı (S-MSUX-1 = A) yalnız şüpheli payı faturasına bağlar; ekranda, ekstrede ve PDF'te
                # gizlidir → karşılaştırılmaz. Yalnız FATURA kalemi: başka türde 0,00 satır fark olarak kalır.
                def gizli(s_):
                    return s_.get("tur") == "acik-kalem" and s_.get("kalemSinifi") == "fatura" and int(s_.get("tutarMinor") or 0) == 0
                for c in ny.get("cariler") or []:
                    for s_ in c.get("satirlar") or []:
                        if s_.get("tur") != "acik-kalem" or gizli(s_):
                            continue
                        kalan = (1 if s_.get("yon") == "debt" else -1) * int(s_.get("tutarMinor") or 0)
                        prg_k[ckey(c["cari"])].append(kalem_metin((s_.get("belge") or {}).get("tarih"), s_.get("vade"), kalan))
                        sinif = s_.get("kalemSinifi")
                        prg_tur[ckey(c["cari"])][("iade" if iade_kalemi(s_) else "odeme" if s_.get("rol") == "odeme" else sinif)] += 1
                # SÜRÜCÜ BAKIMI 15 (2.5.8, kâhin bakımı 27 — s244): kâhin Şüpheliden Çıkar'la dönen tutarı aynı faturanın AYRI açık kalemi yazar (M13 / J-06); programda (ekran, ekstre,
                # PDF) bir fatura tek satırdır. Yalnız Şüpheliden Çıkar geçen caride ve YALNIZ kâhin tarafında aynı kalemin (kimlik, gün, vade, tür) parçaları toplanır: program faturayı
                # ikiye bölerse ya da parçaların toplamı tutmazsa fark olarak kalır.
                cikar_cari = {o.get("cari") for o in S["olaylar"] if o.get("tur") == "supheliden_cikar"}

                def kalem_parcalari(liste):
                    toplu = {}
                    for x_ in liste or []:
                        k_ = (x_.get("cari"), x_.get("k"), x_.get("belge_tarihi"), x_.get("vade"), x_.get("tur"), None if x_.get("cari") in cikar_cari and x_.get("k") else len(toplu))
                        if k_ in toplu:
                            toplu[k_]["kalan"] += x_.get("kalan") or 0
                        else:
                            toplu[k_] = dict(x_)
                    return list(toplu.values())

                def ekstre_parcalari(c_, liste):
                    if c_ not in cikar_cari:
                        return list(liste or [])
                    toplu = []
                    for x_ in liste or []:
                        son = toplu[-1] if toplu else None
                        if son and str(x_.get("aciklama") or "").startswith("Devir: ") and all(son.get(a_) == x_.get(a_) for a_ in ("aciklama", "tarih", "vade")):
                            son.update(borc=(son.get("borc") or 0) + (x_.get("borc") or 0), alacak=(son.get("alacak") or 0) + (x_.get("alacak") or 0), bakiye=x_.get("bakiye"))
                        else:
                            toplu.append(dict(x_))
                    return toplu
                kah_kalemler = kalem_parcalari(kah.get("acilis", {}).get("acik_kalemler"))
                kah_k = defaultdict(list)
                kah_tur = defaultdict(Counter)
                TUR = {"fatura": "fatura", "borc_yaz": "elle", "acilis": "elle", "kart_kalani": "kart-kalani", "odeme": "odeme", "karsiliksiz": "karsiliksiz"}
                for x in kah_kalemler:
                    kah_k[x["cari"]].append(kalem_metin(x.get("belge_tarihi"), x.get("vade"), x.get("kalan")))
                    kah_tur[x["cari"]][TUR.get(x.get("tur"), x.get("tur"))] += 1
                for c in sorted(set(prg_k) | set(kah_k)):
                    ekle("acik_kalem", c, sorted(prg_k.get(c, [])), sorted(kah_k.get(c, [])))
                    ekle("acik_kalem_turu", c, dict(sorted(prg_tur.get(c, Counter()).items())), dict(sorted(kah_tur.get(c, Counter()).items())))

                # ---- cari: K bakiyesi (CH; 128 hariç) ve net satır
                pc = {ckey(c["cari"]): c for c in ny.get("cariler") or []}
                kc = kah.get("acilis", {}).get("cariler") or {}
                for c in sorted(set(kc) | {k for k, v in pc.items() if v.get("kBakiyeMinor") or v.get("netMinor") or v.get("satirlar")}):
                    ekle("cari_bakiye", c, (pc.get(c) or {}).get("kBakiyeMinor", 0), (kc.get(c) or {}).get("bakiye", 0))
                    # Kâhinin `acilis`'i (README "net kalan satırı") açık taksit kartının tükettiği payı İÇERMEZ (s27: bakiye 60.000, açık kart 60.000 → acilis 0; ekstre satırları
                    # Borç Toplamı 90.000 / Alacak Toplamı 30.000 programla aynı); planın `netMinor`'ı kartın payını içerir (tasarım §3.5 madde 5: "kartın karşıladığı kısım net satıra
                    # girer"). Eşleme: kâhin acilis + carinin AÇIK kartlarının kâhin kalanı ↔ plan netMinor (sürücü eşlemesi — eşleme tablosu §0.3 notu).
                    kart_payi = sum(int(t_.get("kalan") or 0) for kx_ in (kah.get("acilis", {}).get("kartlar") or {}).values() if kx_.get("cari") == c for t_ in kx_.get("acik_taksitler") or [])
                    ekle("cari_net", c, (pc.get(c) or {}).get("netMinor", 0), (kc.get(c) or {}).get("acilis", 0) + kart_payi)

                # ---- ekstre (K+1 satırları; iki seçenek)
                ke = kah.get("acilis", {}).get("ekstre") or {}
                ekle("ekstre_cariler", "küme", sorted(c for c, v in pc.items() if any(not gizli(s_) for s_ in v.get("satirlar") or [])), sorted(kah.get("acilis", {}).get("ekstre_cariler") or []))
                for c in sorted(set(ke) | {c for c, v in pc.items() if v.get("satirlar")}):
                    satirlar = [s_ for s_ in (pc.get(c) or {}).get("satirlar") or [] if not gizli(s_)]
                    ptop = {}
                    for s_ in satirlar:
                        if s_.get("tur") in TOPLAM_ADI:
                            ptop[TOPLAM_ADI[s_["tur"]]] = (1 if s_.get("yon") == "debt" else -1) * int(s_.get("tutarMinor") or 0) * (1 if s_["tur"] == "devir-bakiyesi" else (1 if s_["tur"] == "borc-toplami" else -1))
                    kx = ke.get(c) or {}
                    ktop = {k: kx[k] for k in ("Borç Toplamı", "Alacak Toplamı", "Devir Bakiyesi") if k in kx and (kx[k] or k == "Devir Bakiyesi")}
                    ktop = {k: v for k, v in ktop.items() if v}
                    ptop = {k: v for k, v in ptop.items() if v}
                    ekle("ekstre_toplam", c, dict(sorted(ptop.items())), dict(sorted(ktop.items())))
                    k_satirlar = ekstre_parcalari(c, kx.get("satirlar"))
                    ekle("ekstre_acik_kalem_sayisi", c, (pc.get(c) or {}).get("acikKalemSayisi", 0), kx.get("acik_kalemler", 0) - (len(kx.get("satirlar") or []) - len(k_satirlar)))
                    bak = 0
                    ps = []
                    for s_ in satirlar:
                        b_ = int(s_.get("tutarMinor") or 0) if s_.get("yon") == "debt" else 0
                        a_ = int(s_.get("tutarMinor") or 0) if s_.get("yon") == "credit" else 0
                        bak += b_ - a_
                        ps.append([s_.get("tarih"), b_, a_, s_.get("vade") or None, bak])
                    ks = [[x.get("tarih"), x.get("borc"), x.get("alacak"), x.get("vade") or None, x.get("bakiye")] for x in k_satirlar]
                    ekle("ekstre_satirlar", c, ps, ks)
                    # açıklama: programın belge numarası → kâhin kimliği, gün GG.AA.YYYY → ISO (eşleme §0.3)
                    # Fatura dışı kalemde belge adı iki tarafta farklı dilde (kâhin kendi kayıt kimliği "BY1" / "TK2", program kayıt türü "Borç Yaz" / "Taksit Kartı Kalanı") →
                    # yalnız fatura numarası kâhin kimliğine çevrilir, öbürü "<kayıt>" olur; GÜN her iki tarafta karşılaştırılır (sürücü eşleme sınırı — §0.3).
                    faturalar = set(fno.values())

                    def acik(m, program_tarafi):
                        m = str(m or "")
                        if m.startswith("Devir: ") and m.endswith(")") and " (" in m:
                            belge, tarih = m[7:-1].rsplit(" (", 1)
                            # SÜRÜCÜ BAKIMI 8: programın açıklaması belge numarasından sonra belge türünü de yazabilir ("FIS2026000000001 Alıştan İade") — ilk sözcük numaradır.
                            b_ = (fno.get(belge) or fno.get(belge.split(" ", 1)[0])) if program_tarafi else (belge if belge in faturalar else None)
                            return f"Devir: {b_ or '<kayıt>'} ({gun_iso(tarih)})"
                        return m
                    ekle("ekstre_aciklama", c, [acik(s_.get("aciklama"), True) for s_ in satirlar], [acik(x.get("aciklama"), False) for x in k_satirlar])

                # ---- taksit kartları (KD8: kapalı / ödenmiş / S15 dahil hepsi yeni yılda)
                pk = {}
                for x in ny.get("kartlar") or []:
                    pk[taksit_k.get(x.get("kart"), "?" + str(x.get("kart")))] = x
                kk = kah.get("acilis", {}).get("kartlar") or {}
                for k in sorted(set(pk) | set(kk)):
                    p_ = pk.get(k)
                    ekle("kart_var", k, p_ is not None, k in kk)
                    if p_ is not None and k in kk:
                        ekle("kart_cari", k, ckey(p_.get("cari")) if p_.get("cari") else "", kk[k].get("cari") or "")
                        # Kapalı kartın (Kartı Kapat) planda taksit dağılımı ham kalanlarıyla durur ("dağılım korunur"); kartın kalanı 0 (`kalanMinor`), kalan carinin açık kalemindedir
                        # (Borçta Kalsın) → açık taksit listesi kapalı kartta BOŞ sayılır; kart düzeyi kalan ayrıca karşılaştırılır.
                        kapali = p_.get("durum") == "kapali"
                        # NOT: planın kart düzeyi `kalanMinor`'ı (kart toplamı − kartın kendi tahsilatı) kâhinde karşılığı olmayan bir sayıdır — carinin kart dışı tahsilatı (avans) taksitleri
                        # kuyrukta kapatınca taksitlerin kalanı 0, kart düzeyi kalan > 0 kalır (rastgele-1 TK5: 61.000 − 34.400 = 26.600, taksit kalanları 0; kâhin açık taksit yok).
                        # Karşılaştırılan: taksit düzeyi açık kalanlar (kuyruğun görünümü).
                        ekle("kart_acik_taksitler", k, [] if kapali else [[t.get("vade"), int(t.get("kalanMinor") or 0)] for t in p_.get("taksitler") or [] if int(t.get("kalanMinor") or 0) > 0],
                             [[t.get("vade"), t.get("kalan")] for t in kk[k].get("acik_taksitler") or []])

                # ---- şüpheli (N-12): cari başına kalan; kalem dökümü planda yok
                ps_ = defaultdict(int)
                for x in ny.get("supheli") or []:
                    ps_[ckey(x["cari"])] += int(x.get("kalanMinor") or 0)
                ks_ = {c: v.get("tutar", 0) for c, v in (kah.get("acilis", {}).get("supheli") or {}).items()}
                for c in sorted(set(ps_) | set(ks_)):
                    ekle("supheli", c, ps_.get(c, 0), ks_.get(c, 0))
                    if c in ks_:
                        olc("supheli_kalemler", c, None, (kah["acilis"]["supheli"][c] or {}).get("kalemler"), "planda şüpheli kaydın fatura kalemi dökümü yok (kayıt başına kalan) — eşleme §0.4")

                # ---- stok
                iade = defaultdict(float)
                for x in d.get("kalemsiz_iade") or []:
                    if x.get("tarih", "9999") <= kah.get("K", ""):
                        iade[x["urun"]] += float(x["miktar"])
                pst = {urun_k.get(x["urun"], "?" + x["urun"]): x for x in ny.get("stok") or []}
                kst = kah.get("acilis", {}).get("stok") or {}
                for u in sorted(set(pst) | set(kst)):
                    # Kalemsiz iade (kâhin: miktarsız) programda asıl satırdan miktarla seçilir ve stoğa döner (sürücü eşleme sınırı — §0.4): kâhinin miktarına sürücünün
                    # GÖNDERDİĞİ iade miktarı eklenerek karşılaştırılır (beklenen hesaplanmaz; yalnız sürücünün kendi girdisi). Kalan her fark kırmızı.
                    iade_q = round(iade.get(u, 0), 6)
                    ekle("stok_miktar" + (" (kalemsiz iade miktarı eklenmiş)" if iade_q else ""), u, sayi((pst.get(u) or {}).get("miktar", 0)), round(sayi((kst.get(u) or {}).get("miktar", 0)) + iade_q, 6))
                    ekle("stok_deger", u, int((pst.get(u) or {}).get("degerMinor") or 0), int((kst.get(u) or {}).get("deger") or 0))
                ekle("eksi_stok", "küme", sorted(u for u, x in pst.items() if x.get("eksi")), sorted(kah.get("acilis", {}).get("eksi_stok") or []))

                # ---- N-13 (519 dışı: fiş ∪ vergi listesi; 519 satırı ÖLÇÜLEMEDİ — eşleme §0.3)
                pn = defaultdict(int)
                for ln in fis.get("lines") or []:
                    if ln["account"] != "519":
                        pn[anahtar(ln["account"], ln.get("sub"), ln.get("party"))] += int(ln.get("debit") or 0) - int(ln.get("credit") or 0)
                for x in ny.get("vergi") or []:
                    pn[f"{x['hesap']}@{x['donem']}" if x.get("donem") else x["hesap"]] += int(x.get("minor") or 0)
                # SÜRÜCÜ BAKIMI 8 (s187a — İ18-5 kayıt tahsilatı POS'u): programın planı kayıt tahsilatı / öbür alt defter açılışlarını (336.90 …) açılış fişinin satırında DEĞİL
                # newYear.digerAltDefter listesinde taşır (karşısı 519 — vergi listesi gibi); kâhinin N13'ü açılış fişi satırı olarak verir → aynı yoldan eklenir.
                alt_defter = [x for x in ny.get("digerAltDefter") or [] if int(x.get("minor") or 0)]
                for x in alt_defter:
                    pn[x.get("alt") or x.get("hesap")] += int(x.get("minor") or 0)
                kn = yilsiz({k: v for k, v in (kah.get("acilis", {}).get("N13") or {}).items() if k != "519"})
                pn = {k: v for k, v in pn.items() if v}
                for k in sorted(set(pn) | set(kn)):
                    ekle("N13", k, pn.get(k, 0), kn.get(k, 0))
                if "519" in (kah.get("acilis", {}).get("N13") or {}) or fis.get("lines"):
                    # kâhinin N13'ü vergi satırlarını da taşır; programın fişi taşımaz (vergi listesi) → programın karşılığı: fişin 519'u − Σ vergi açılışı (her vergi açılışının karşısı 519)
                    f519 = sum(int(ln.get("debit") or 0) - int(ln.get("credit") or 0) for ln in fis.get("lines") or [] if ln["account"] == "519")
                    ekle("N13", "519 (fiş − Σ vergi)", f519 - sum(int(x.get("minor") or 0) for x in (ny.get("vergi") or []) + alt_defter), (kah.get("acilis", {}).get("N13") or {}).get("519", 0))
                if any(abs(v) > 1e-9 for v in iade.values()) and not any(x["sinif"] == "SINIFLANMADI" and x["alan"].startswith("stok_miktar") for x in sat):
                    # stok miktarının bütün farkı kalemsiz iadeden: değere bağlı satırlar (153 / DSS / N-01 / dönem sonucu / 590–591 / 519 / stok değeri) ÖLÇÜLEMEDİ
                    deger = {("arsiv", "153"), ("arsiv_ana", "153"), ("yeni", "153"), ("yeni_ana", "153"), ("arsiv", "590"), ("arsiv_ana", "590"), ("yeni", "590"), ("yeni_ana", "590"),
                             ("arsiv", "591"), ("arsiv_ana", "591"), ("yeni", "591"), ("yeni_ana", "591"), ("N13", "590"), ("N13", "591"), ("N13", "519 (fiş − Σ vergi)"),
                             ("kapanis", "N01"), ("kapanis", "R (Ç6 dönem sonucu)"), ("kapanis", "sonuc (N-07 590 − 591)"), ("kapanis", "DSS")}
                    for x in sat:
                        if x["sinif"] == "SINIFLANMADI" and ((x["alan"], x["anahtar"]) in deger or x["alan"] == "stok_deger"):
                            x["sinif"] = "OLCULEMEDI"
                            x["aciklama"] = ("kalemsiz iade programda asıl satırdan MİKTARLA seçilir ve stoğa döner (kâhinin kalemsiz iadesi miktarsız); stok miktarlarının bütün farkı "
                                             "bu iadelerden (stok_miktar satırları AYNI) — değere bağlı satır karşılaştırılamaz (sürücü eşleme sınırı; eşleme §0.4)")
                out["program_degismezleri_tutmayan"] = [x for x in plan.get("degismezler") or [] if not x.get("ok")]
                out["program_sorunlari"] = plan.get("sorunlar") or []
                if gecis == "go":
                    gomap = {}
                    for x in sat:
                        gomap.setdefault((x["alan"], x["anahtar"]), []).append(x["kahin"])
            out["ozet"] = {s_: sum(1 for x in sat if (x["sinif"] == s_ if s_ in ("AYNI", "U", "SINIFLANMADI", "OLCULEMEDI", "SUSMA") else s_ in x["sinif"].split("/")))
                           for s_ in ("AYNI", "U", "P", "K", "R", "SINIFLANMADI", "OLCULEMEDI", "SUSMA")}
    return cikti
