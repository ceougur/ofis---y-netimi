# Muhasebe sürücüsü BAKIM 10 (d): ikinci yıl devri, geçen yılın POS iadesi, defter türü, finansman türü ve öbür yeni yıl eşlemeleri. Kullanım: python3 -I muh-surucu-10d.py <sürücü ağacı>
import json, sys
K = sys.argv[1] + "/test/bagimsiz/muhasebe-surucu/"
def degis(ad, ciftler):
    t = open(K + ad, encoding="utf-8").read()
    for eski, yeni in ciftler:
        assert t.count(eski) == 1, (ad, t.count(eski), eski[:140])
        t = t.replace(eski, yeni)
    open(K + ad, "w", encoding="utf-8").write(t)

degis("program.mjs", [
    ("""      const sale = (satis.data?.sales || []).find(x => x.kind === "sale") || (satis.data?.sales || [])[0];
      if (!sale) return apiYok("POS satışı bulunamadı");
""", """      const sale = (satis.data?.sales || []).find(x => x.kind === "sale") || (satis.data?.sales || [])[0];
      // SÜRÜCÜ BAKIMI 10: devredilmiş yılda bankaya geçmiş satış arşivdedir; yeni yılda iadenin yolu cari kartı › Ödeme › Kredi Kartı › POS İadesi › Kaynaksız (Eski Satış)
      // (test/kta2-kc37-pos-iade-252 ile aynı yol; S-KC37-1 = B: ayrı kalem). Asıl satışı görmeyen bu yolda aşım denetimi programda yoktur.
      const asilOlay = s.olaylar.find(x => x.id === v.tahsilat);
      if (!sale && program.yeni_yil && v.cari && (asilOlay?.tarih || "9999") <= program.yeni_yil.at(-1).K) {
        const r = await api("POST", `/api/workspace/accounts/${ids.cari[v.cari]}/entries`, { kind: "out", method: "card", amount: tl(v.tutar), date: v.tarih, posId: ids.pos[asilOlay?.pos || "POS1"], posRefund: true, posSourceless: true, note: "POS İadesi", ...benzer });
        if (r.ok && o.id) {
          ids.olay[o.id] = r.data?.entryId || r.data?.id;
          ids.satir[o.id] = `account_entries:${ids.olay[o.id]}`;
        }
        return sonuc(o, r, { yol: "cari kartı › POS İadesi › Kaynaksız (Eski Satış)" });
      }
      if (!sale) return apiYok("POS satışı bulunamadı");
"""),
    ("""    case "devri_geri_al":
      return uygulanmadi("D4-GERI-AL", "Devri Geri Al");
""", """    case "devri_geri_al":
      return uygulanmadi("D4-GERI-AL", "Devri Geri Al");
    case "defter_turu_degistir": {
      // SÜRÜCÜ BAKIMI 10 (KD20): Fatura Ayarları › Firma Bilgisi › Defter Türü.
      const yeni = v.yeni || v.defter_turu || v.tur_yeni;
      const kod = { bilanco: "balance", serbest_meslek: "professional", isletme: "operating" }[yeni];
      if (!kod) return apiYok(`defter türü eşlenmedi: ${JSON.stringify(v)}`);
      const r = await api("PUT", "/api/workspace/invoices/settings", { bookType: kod });
      if (r.ok) program.defter_turu = { senaryo: yeni, kod, status: r.status };
      return sonuc(o, r, { yol: "Fatura Ayarları › Defter Türü" });
    }
"""),
])

degis("mali_karsilastir.py", [
    ("""    pe = {urun_kimlik.get(i, "?" + str(i)) for i in m.get("negative") or []}
""", """    pe = {urun_kimlik.get(i, "?" + str(i)) for i in ((x.get("id") or x.get("itemId") or x.get("productId")) if isinstance(x, dict) else x for x in m.get("negative") or [])}
"""),
    ("""def kahin_raporlari(S, P, B, M, DAL, dal_etiket):""", """def finansman_yok(S):
    \"\"\"SÜRÜCÜ BAKIMI 10: programın gider türü listesinde finansman yok (Ç7b B-1 = B: 780 sonraki sürüm; U 2.5.1-Ç7b-B1), sürücü 'other' (770) gönderir. Devirden sonraki raporlarda BUGÜN
    görünümü olmadığından kâhinin tam koşusu da bu türle (genel) yapılır; devirden önceki raporlarda U satırları AYNEN durur.\"\"\"
    s2 = copy.deepcopy(S)
    n = 0
    for o in s2["olaylar"]:
        if o.get("gider_turu") == "finansman":
            o["gider_turu"] = "genel"
            n += 1
    return s2, n


def kahin_raporlari(S, P, B, M, DAL, dal_etiket):"""),
])

degis("karsilastir.py", [
    ("""    import copy
    uygulandi = {"yapildi", "faturada", "onceden", "rapor", "devir", "red"}
    cikar = {i for i in range(1, len(S["olaylar"]) + 1) if (padim.get(str(i)) or {}).get("durum") not in uygulandi and str(i) in padim}
    s2 = copy.deepcopy(S)
""", """    uygulandi = {"yapildi", "faturada", "onceden", "rapor", "devir", "red"}
    cikar = {i for i in range(1, len(S["olaylar"]) + 1) if (padim.get(str(i)) or {}).get("durum") not in uygulandi and str(i) in padim}
    s2, fin = MK.finansman_yok(S)
"""),
    ("""    return {"m": m, "raporlar": json.loads(json.dumps(r["raporlar"])),""", """    return {"m": m, "finansman_genel": fin, "raporlar": json.loads(json.dumps(r["raporlar"])),"""),
    ("""def mali_satirlar(o, r, ad, var_olan):
""", """def mali_satirlar(o, r, ad, var_olan, kaynak=None):
"""),
    ("""    kr, cikar, hata = MALI_KAHIN[0]
""", """    kr, cikar, hata = kaynak or MALI_KAHIN[0]
"""),
    ("""        if o["rapor"] in ("bilanco", "gelir_tablosu", "degerleme") and isinstance(r.get("mali"), dict):
            out["satirlar"] = out["satirlar"] + mali_satirlar(o, r, ad, out["satirlar"])
        if not out["satirlar"]:
""", """        if o["rapor"] in ("bilanco", "gelir_tablosu", "degerleme") and isinstance(r.get("mali"), dict):
            out["satirlar"] = out["satirlar"] + mali_satirlar(o, r, ad, out["satirlar"], (KAHIN_TAM.get("raporlar") or {}, KAHIN_TAM["cikar"], KAHIN_TAM.get("hata")))
        if not out["satirlar"]:
"""),
    # yıl sonu olmayan kesim günü: program ilk nedende durur (istek baştan reddedilir), kâhin bütün nedenleri sayar
    ("""            ayni = pr and kr and pk == kred[i].get("nedenler", [kred[i]["kod"]])
""", """            ayni = pr and kr and (pk == kred[i].get("nedenler", [kred[i]["kod"]]) or (pk == ["DEVIR_K_31_ARALIK"] and kred[i]["kod"] == "DEVIR_K_31_ARALIK"))   # SÜRÜCÜ BAKIMI 10: 31 Aralık olmayan gün istekte reddedilir, öbür nedenler ölçülmez
"""),
])

degis("devir_karsilastir.py", [
    ("""                    for y, v in sorted(kap["aktarim"].items()):
                        ekle("kapanis", f"aktarim {y}", None, v)
""", """                    # SÜRÜCÜ BAKIMI 10 (S-1 = A): geçen yılın kârının 570.Y / 580.Y'ye aktarımı — Önceki Yıl Sonucu Fişi (aktarim-Y): 590 borç (kâr +) / 591 alacak (zarar −)
                    for y, v in sorted(kap["aktarim"].items()):
                        ekle("kapanis", f"aktarim {y}", fis_tutar(f"aktarim-{y}", "590") + fis_tutar(f"aktarim-{y}", "591") if any(f.get("kod") == f"aktarim-{y}" for f in fisler) else None, v)
"""),
    ("""                onceki = sorted(k for k in kodlar if str(k).startswith("onceki-yil-"))
""", """                onceki = sorted(k for k in kodlar if str(k).startswith(("onceki-yil-", "aktarim-")))
"""),
])
