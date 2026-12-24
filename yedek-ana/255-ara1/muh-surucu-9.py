# Muhasebe sürücüsü bakım 9 (2.5.5, ana oturum 24.12.2026): modelin yeni alanları programa gönderilir. Kullanım: python3 -I muh-surucu-9.py <kahin ağacı>
import sys
A=sys.argv[1]; p=f"{A}/test/bagimsiz/muhasebe-surucu/program.mjs"; s=open(p,encoding="utf-8").read()
def d(e,y,n=1):
    global s
    assert s.count(e)==n,(s.count(e),e[:90]); s=s.replace(e,y)
# --- (a) Gider Ödemesi: program özelliği varsa gönderilir
d('''const GO_IS = "Gider Ödemesi (GÖ)";
''','''// SÜRÜCÜ BAKIMI 9 (2.5.5): özellik programa girdi → olaylar GÖNDERİLİR (kutu, düzeltme, silme, Karşılığını Yaz); aday listesi ucu olmayan eski sürümde (--program) yukarıdaki kural sürer.
const GO_IS = "Gider Ödemesi (GÖ)";
let goAdaylari = null;
async function goOku() {
  const r = await api("GET", "/api/workspace/accounts/expense-candidates", undefined, "gider-adaylari");
  return r.ok ? r.data || {} : null;
}
/** Gider Türü'nün adı → programın kodu (programın kendi listesinden; listede yoksa ad olduğu gibi gider → programın reddi). */
const giderKodu = ad => (ad === undefined ? {} : { expenseCode: (goAdaylari?.types || []).find(x => x.label === ad)?.code ?? ad });
const EVRAK_YOLU = new Set(["cek", "senet", "ciro"]);
''')
d('''  const go = goOlayi(o);
  if (go) return uygulanmadi(GO_IS, `program özelliği yok — ${GO_IS}: ${go}`);
''','''  const go = goOlayi(o);
  if (go) goAdaylari = await goOku();
  if (go && !goAdaylari) return uygulanmadi(GO_IS, `program özelliği yok — ${GO_IS}: ${go}`);
''')
d('''      if (v.yol === "cek" || v.yol === "senet") {
        const r = await evrakAl({ ...v, evrak_turu: v.yol }, giris ? "in" : "out");
''','''      // SÜRÜCÜ BAKIMI 9: evrak formunda (Çek / Senet Ver, Ciro Et) Gider Ödemesi kutusu yok → ekran ön koşulu reddi (istek gönderilmez — ders 3)
      if (v.gider_odemesi && EVRAK_YOLU.has(v.yol)) return { durum: "red", status: "ekran", kod: "expense-linked-doc", ileti: "çek / senet formunda Gider Ödemesi kutusu yok (istek gönderilmedi)", yol: "ekran ön koşulu" };
      if (v.yol === "cek" || v.yol === "senet") {
        const r = await evrakAl({ ...v, evrak_turu: v.yol }, giris ? "in" : "out");
''')
d('''...(giris && v.yol === "kart" ? { cardRefund: true } : {}) };
      const r = plan ?''','''...(giris && v.yol === "kart" ? { cardRefund: true } : {}), ...(!giris && v.gider_odemesi ? { expense: true, ...giderKodu(v.gider_adi) } : {}) };
      const r = plan ?''')
d('''...(giris ? { doubtfulSkip: yeni.normal_cari === true } : {}), ...(cariDegisti ? { accountId: ids.cari[yeni.cari] } : {}), ...benzer });''',
  '''...(giris ? { doubtfulSkip: yeni.normal_cari === true } : {}), ...(cariDegisti ? { accountId: ids.cari[yeni.cari] } : {}), ...(!giris && "gider_odemesi" in degisiklik ? { expense: degisiklik.gider_odemesi === true, ...(degisiklik.gider_odemesi ? giderKodu(degisiklik.gider_adi) : {}) } : {}), ...benzer });''')
# --- (b) Karşılığını Yaz
d('''    case "kayit_tahsilati": {
''','''    case "karsiligini_yaz": {
      // SÜRÜCÜ BAKIMI 9: Cariler › Karşılığı Yazılmamış Ödemeler › Karşılığını Yaz. Kalan programın KENDİ aday listesinden; adayda yoksa 0 gider ve nedeni programın "yazılamayanlar"ından okunur.
      const satirAd = Object.fromEntries(v.odemeler.map(x => [ids.olay[x], x]));
      const items = v.odemeler.map(x => ({ entryId: ids.olay[x], amount: String((goAdaylari.items || []).find(y => y.entryId === ids.olay[x])?.amount ?? 0).replace(".", ","), ...giderKodu(v.gider_adi) }));
      const evrakli = v.odemeler.filter(x => !ids.olay[x] || EVRAK_YOLU.has(s.olaylar.find(y => y.id === x)?.yol));
      const r = await api("POST", "/api/workspace/accounts/expense-offsets", { items: items.filter((x, i) => !evrakli.includes(v.odemeler[i])) });
      if (r.ok) {
        program.karsilik ||= {};
        program.karsilik[v.ad] = {
          yazilan: (r.data?.written || []).map(x => satirAd[x.entryId] ?? `?${x.entryId}`).sort(),
          // Çek / senet ödemesi ekranın listesinde yoktur (evrakın kendi satırı; istek gönderilmez) → CEK_SENET
          yazilamayan: [...(r.data?.skipped || []).map(x => ({ odeme: satirAd[x.entryId] ?? `?${x.entryId}`, kod: { locked: "DONEM_KILITLI" }[x.code] ?? `kod:${x.code}` })), ...evrakli.map(x => ({ odeme: x, kod: "CEK_SENET" }))].sort((a, b) => (a.odeme < b.odeme ? -1 : 1)),
        };
      }
      return sonuc(o, r, { yol: "Karşılığı Yazılmamış Ödemeler › Karşılığını Yaz" });
    }
    case "kayit_tahsilati": {
''')
# --- (c) Değersiz Alacak: kısmi tutar ve KDV payı kutusu
d('''o.tur === "degersiz_yaz" ? { amount: tl(kalan) } : {}), ...benzer };''','''o.tur === "degersiz_yaz" ? { amount: tl(v.tutar ?? kalan), ...(v.kdv_payi ? { vatShare: true } : {}) } : {}), ...benzer };''')
# --- (d) Alacak Yaz: Neden ve onay sorusu
d('''...(v.vade ? { dueDate: v.vade } : {}) };
      const r = await cariGiris(v.cari, body);
      if (r.ok && o.id) ids.olay[o.id] = r.data?.entryId;''','''...(v.vade ? { dueDate: v.vade } : {}), ...(v.neden === "indirim" ? { reason: "discount" } : {}) };
      let r = await cariGiris(v.cari, body);
      // SÜRÜCÜ BAKIMI 9 (S-MMI-7 = A): Değersiz Alacak'lı cariyi alacaklı yapan yeni Alacak Yaz önce sorulur, onayla aynı deftere yazılır. Yalnız bu kod yanıtlanır, yanıt kaydedilir (ders 34).
      if (o.tur === "alacak_yaz" && r.status === 409 && r.kod === "credit-over-write-off") {
        (program.yanitlanan_sorular ||= []).push({ no, id: o.id || "", kod: r.kod, ileti: String(r.ileti || "").slice(0, 160), yanit: "Yine de Kaydet" });
        r = await cariGiris(v.cari, { ...body, writeOffOk: true });
      }
      if (r.ok && o.id) ids.olay[o.id] = r.data?.entryId;''')
d('''note: yeni.aciklama || (kaynak.tur === "borc_yaz" ? "Borç" : "Alacak"), ...(yeni.vade ? { dueDate: yeni.vade } : {}), ...benzer });''',
  '''note: yeni.aciklama || (kaynak.tur === "borc_yaz" ? "Borç" : "Alacak"), ...(yeni.vade ? { dueDate: yeni.vade } : {}), ...("neden" in (v.degisiklik || {}) ? { reason: v.degisiklik.neden === "indirim" ? "discount" : "" } : {}), ...benzer });''')
# --- (e) KDV Özeti
d('''  if (o.rapor === "yevmiye") out.yevmiye''','''  // SÜRÜCÜ BAKIMI 9: KDV Özeti (Beyanname Hazırlığı), tek ay — özetin Hesaplanan KDV (391) ve İndirilecek KDV (191) satırları (ekrandaki yazısı; mahsup fişleri hariç). Satır yoksa null (ders 4).
  if (o.rapor === "kdv_ozeti") {
    const ayinSonu = new Date(Date.UTC(Number(o.ay.slice(0, 4)), Number(o.ay.slice(5, 7)), 0)).toISOString().slice(0, 10);
    const r = await rapor("kdv-ozeti", { from: `${o.ay}-01`, to: ayinSonu });
    const satir = kod => (r.summary || []).find(x => String(x[0]).includes(`(${kod})`))?.[1];
    out.kdv = { ay: o.ay, hesaplanan: satir("391") ?? null, indirilecek: satir("191") ?? null, ...(r.hata ? { hata: r.hata, ileti: r.ileti } : {}) };
  }
  if (o.rapor === "yevmiye") out.yevmiye''')
open(p,"w",encoding="utf-8").write(s)
# --- karşılaştırıcı
p=f"{A}/test/bagimsiz/muhasebe-surucu/karsilastir.py"; s=open(p,encoding="utf-8").read()
d('''RED_KOD_ESLEME = {"POS_IADE_ASIMI": ["pos-refund-exceeds"],
''','''RED_KOD_ESLEME = {"POS_IADE_ASIMI": ["pos-refund-exceeds"],
                  # SÜRÜCÜ BAKIMI 9 (2.5.5 Gider Ödemesi; server/lib/expense-payment.mjs): müşteri carisi · çek / senet · faturaya bağlı ödeme · listede olmayan Gider Türü
                  "GIDER_ODEMESI_MUSTERI": ["expense-customer"], "GIDER_ODEMESI_EVRAK": ["expense-linked-doc"], "GIDER_ODEMESI_BAGLI": ["expense-linked-doc"], "GIDER_TURU_YOK": ["expense-code-invalid"],
''')
d('''    elif o["rapor"] == "acilis_fisleri":
''','''    elif o["rapor"] == "kdv_ozeti":
        # SÜRÜCÜ BAKIMI 9: KDV Özeti (tek ay) — Hesaplanan KDV (391) ve İndirilecek KDV (191); kâhinin raporu kuruş, mahsup fişleri hariç
        kah = (B["dallar"].get("A", {}).get("raporlar", {}) or {}).get(ad) or {}
        out["satirlar"] = [tyk_satir("kdv_" + k, o["ay"], para((r.get("kdv") or {}).get(k)), kah.get(k), "—", {"KDV-ÖZETİ"}, ad) for k in ("hesaplanan", "indirilecek")]
    elif o["rapor"] == "acilis_fisleri":
''')
d('''# SÜRÜCÜ BAKIMI 6: devir ön izlemesi ↔ kâhinin devir raporu (her devir × iki seçenek)
''','''# SÜRÜCÜ BAKIMI 9: Karşılığını Yaz'ın sonucu (yazılan / yazılamayan ödemeler ve nedeni) ↔ kâhinin aynı adlı raporu; programa uygulanmayan (eski sürüm, bekleyen) olayda satır yok
for i_, o in enumerate(olaylar, start=1):
    if o["tur"] == "karsiligini_yaz" and o.get("ad") in (P.get("karsilik") or {}):
        kah, prg = (B["dallar"].get("A", {}).get("raporlar", {}) or {}).get(o["ad"]) or {}, P["karsilik"][o["ad"]]
        sat = [tyk_satir("karsilik_yazilan", o["ad"], prg.get("yazilan"), sorted(kah.get("yazilan") or []), "—", {"GÖ"}, o["ad"]),
               tyk_satir("karsilik_yazilamayan", o["ad"], prg.get("yazilamayan"), sorted(({"odeme": x["odeme"], "kod": x["kod"]} for x in kah.get("yazilamayan") or []), key=lambda x: x["odeme"]), "—", {"GÖ"}, o["ad"])]
        raporlar[o["ad"]] = {"tur": "karsiligini_yaz", "dosya": "canli", "satirlar": sat, "ozet": {s_: sum(1 for x in sat if x["sinif"] == s_) for s_ in ("AYNI", "U", "P", "K", "R", "SINIFLANMADI", "OLCULEMEDI", "SUSMA")}}

# SÜRÜCÜ BAKIMI 6: devir ön izlemesi ↔ kâhinin devir raporu (her devir × iki seçenek)
''')
open(p,"w",encoding="utf-8").write(s)
print("tamam")
