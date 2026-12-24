# Muhasebe sürücüsü bakım 9, ikinci bölüm (2.5.5): iki oranlı fatura, kapalı KDV payı kutusu, sonradan açılan fatura kartı, iptalden önceki gün için cari görünümü, yeni Kesin Değil nedenleri.
import sys, json
A=sys.argv[1]; K=f"{A}/test/bagimsiz/muhasebe-surucu/"
def ac(p): return open(K+p,encoding="utf-8").read()
def yaz(p,s): open(K+p,"w",encoding="utf-8").write(s)
def d(s,e,y,n=1):
    assert s.count(e)==n,(s.count(e),e[:100]); return s.replace(e,y)
s=ac("program.mjs")
# (1) iki oranlı fatura
s=d(s,'''  const k = kdvOrani(M, K);
  if (k.oran === null) return { eslenemez: k.neden };
  const kalemler = o.kalemler || [];
''','''  const k = kdvOrani(M, K);
  // SÜRÜCÜ BAKIMI 9: tek oran tutmuyorsa kalemsiz, tevkifatsız belge İKİ satırla girilir (s216 F4: 1.000 × %20 + 500 × %10; s226 F2: 4.000 × %20 + 1.000 × %10). Bölünme tekse yazılır.
  const iki = k.oran === null && !T && !S && !(o.kalemler || []).length ? ikiOran(M, K) : null;
  if (k.oran === null && !iki) return { eslenemez: k.neden };
  const kalemler = o.kalemler || [];
''')
s=d(s,'''// Tevkifat: oran pay/10''','''/** Matrahı iki standart orana böler (%20 + %10; olmazsa %20 + %1, %10 + %1, %x + %0): kuruşu tutan ilk bölünme. */
function ikiOran(M, K) {
  for (const [a, b] of [[20, 10], [20, 1], [10, 1], [20, 0], [10, 0], [1, 0]]) {
    const M1 = (K * 100 - M * b) / (a - b);
    if (Number.isInteger(M1) && M1 > 0 && M1 < M && Math.round((M1 * a) / 100) + Math.round(((M - M1) * b) / 100) === K) return [{ oran: a, M: M1 }, { oran: b, M: M - M1 }];
  }
  return null;
}
// Tevkifat: oran pay/10''')
s=d(s,'''    lines.push({ name: kind === "sale" || kind === "smm" ? "Hizmet" : "Gider", qty: M, unitPrice: "0,01", ...ortak, ...(kind === "purchase" && gider ? { expenseCode: gider } : {}) });
''','''    for (const x of iki || [{ oran: k.oran, M }]) {
      const satir = iki ? { ...ortak, vatRate: x.oran, ...(x.oran === 0 ? { exemptionCode: "351" } : {}) } : ortak;
      lines.push({ name: kind === "sale" || kind === "smm" ? "Hizmet" : "Gider", qty: x.M, unitPrice: "0,01", ...satir, ...(kind === "purchase" && gider ? { expenseCode: gider } : {}) });
    }
''')
# iki oranlı faturanın kalemsiz iadesi: iadenin oranını taşıyan satır
s=d(s,'''  const satirlar = kart?.data?.lines || [];
  let lines;
  if (v.kalemler?.length && satirlar.length) {''','''  const hepsi = kart?.data?.lines || [];
  // SÜRÜCÜ BAKIMI 9: asıl faturada birden çok KDV oranı varsa kalemsiz iade, kendi oranını taşıyan satırlardan seçilir (s226 I2: %10'luk satır)
  const iadeOrani = !v.kalemler?.length && new Set(hepsi.map(x => Number(x.vatRate))).size > 1 ? kdvOrani(v.M, v.K || 0).oran : null;
  const satirlar = iadeOrani === null ? hepsi : hepsi.filter(x => Number(x.vatRate) === iadeOrani);
  let lines;
  if (v.kalemler?.length && satirlar.length) {''')
# (2) kapalı KDV payı kutusu
s=d(s,'''      return sonuc(o, await api("POST", `/api/workspace/accounts/${ids.cari[v.cari]}/doubtful/${rec.id}/${yol}`, body), { ...(o.tur === "degersiz_yaz" ?''','''      let r = await api("POST", `/api/workspace/accounts/${ids.cari[v.cari]}/doubtful/${rec.id}/${yol}`, body);
      // SÜRÜCÜ BAKIMI 9: payı olmayan alacakta (Borç Yaz'dan, Mevcut Borç kartından) formun KDV kutusu kapalıdır ve nedeni yazılır; kullanıcı kutusuz kaydeder. Yanıt kaydedilir (ders 34).
      if (body.vatShare && r.kod === "doubtful-vat-share") {
        (program.yanitlanan_sorular ||= []).push({ no, id: o.id || "", kod: r.kod, ileti: String(r.ileti || "").slice(0, 160), yanit: "KDV kutusu kapalı: kutusuz kaydedildi" });
        const { vatShare, ...kutusuz } = body;
        r = await api("POST", `/api/workspace/accounts/${ids.cari[v.cari]}/doubtful/${rec.id}/${yol}`, kutusuz);
      }
      return sonuc(o, r, { ...(o.tur === "degersiz_yaz" ?''')
# (3) faturanın sonradan açılan kendi kartı (yalnız KDV payı senaryosunda; arada carinin başka olayı yoksa)
s=d(s,'''  return s.olaylar.find(x => x.tur === "taksit_karti" && x.kaynak === "fatura" && x.fatura === fatura.id && x.tarih === fatura.tarih && x.cari === fatura.cari);
''','''  const kart = s.olaylar.find(x => x.tur === "taksit_karti" && x.kaynak === "fatura" && x.fatura === fatura.id && x.cari === fatura.cari);
  // SÜRÜCÜ BAKIMI 9 (s237 / s237d; İ24-4 "faturanın KENDİ kartında pay aynen"): kartı daha sonra açılmış faturada kart da fatura formunda açılır — yalnız Değersiz'in KDV payı sınanan caride ve
  // arada carinin başka olayı yoksa (kartın günü paya, deftere ve bakiyeye girmez). Öbür senaryolarda eski eşleme (aynı gün) sürer.
  const sonraki = kart && kart.tarih > fatura.tarih && s.olaylar.some(x => x.tur === "degersiz_yaz" && x.kdv_payi && x.cari === fatura.cari) && !s.olaylar.slice(s.olaylar.indexOf(fatura) + 1, s.olaylar.indexOf(kart)).some(x => x.cari === fatura.cari);
  return kart && (kart.tarih === fatura.tarih || sonraki) ? kart : undefined;
''')
yaz("program.mjs",s)
# --- karşılaştırıcı
s=ac("karsilastir.py")
s=d(s,'''        ka, kb_ = ikili if ikili else (None, None)
''','''        ka, kb_ = ikili if ikili else (None, None)
        # SÜRÜCÜ BAKIMI 9 (2.5.5 S-MMI-1): raporun gününden SONRA iptal edilmiş fatura Ana Defter'de o gün durur, cari kartında (Cari Mizanı) durmaz — kâhin de ikisini ayrı verir
        # (`moduller`). Böyle raporda `cari` alanı kâhinin modül bakiyesiyle karşılaştırılır; iptal yoksa eski karşılaştırma.
        gun_ = ro.get("son") or ro.get("tarih")
        if ikili and gun_ and any(y["tur"] == "iptal" and not y.get("yedekten") and (y.get("tarih") or "") > gun_ and padim.get(str(n_), {}).get("durum") == "yapildi" for n_, y in enumerate(olaylar[: int(no)], start=1)):
            for hedef_, m_ in ((ka, mk), (kb_, mb)):
                hedef_.modul = {k_[1]: v_ for k_, v_ in m_.canli.moduller(gun_).items() if isinstance(k_, tuple) and len(k_) == 2 and k_[0] == "cari" and v_}
''')
s=d(s,'''def donem(bak):
''','''def gorunumler_(bak, anlik):
    """gorunumler + (varsa) kâhinin modül bakiyesinden cari görünümü (SÜRÜCÜ BAKIMI 9)."""
    g = gorunumler(bak)
    return {**g, "cari": dict(anlik.modul)} if getattr(anlik, "modul", None) is not None else g


def donem(bak):
''')
s=d(s,'''karsilastir_gorunum(prog_rapor_gorunum(r), gorunumler(kb), gorunumler(bb), et, ad''','''karsilastir_gorunum(prog_rapor_gorunum(r), gorunumler_(kb, a), gorunumler_(bb, b), et, ad''',2)
yaz("karsilastir.py",s)
s=ac("devir_karsilastir.py")
s=d(s,'''sorted(c for c, v in pc.items() if v.get("satirlar")), sorted(kah.get("acilis", {}).get("ekstre_cariler") or []))''','''sorted(c for c, v in pc.items() if any(not gizli(s_) for s_ in v.get("satirlar") or [])), sorted(kah.get("acilis", {}).get("ekstre_cariler") or []))''')
yaz("devir_karsilastir.py",s)
s=ac("mali_karsilastir.py")
s=d(s,'''    "ACILIS_OLABILIR_ONAY_BEKLIYOR": None, "SINIFLANDIRILMAMIS_TAHSILAT": None, "ONCEKI_YIL_KDV_MAHSUBU_YAPILMAMIS": None, "KDV_MAHSUBU_GUNCEL_DEGIL": None,
''','''    # SÜRÜCÜ BAKIMI 9 (2.5.5 Bilanço ekranı): dört neden artık programda
    "ACILIS_OLABILIR_ONAY_BEKLIYOR": "acilis-onay-bekliyor", "SINIFLANDIRILMAMIS_TAHSILAT": "siniflandirilmamis-tahsilat",
    "ONCEKI_YIL_KDV_MAHSUBU_YAPILMAMIS": "onceki-yil-kdv", "KDV_MAHSUBU_GUNCEL_DEGIL": "kdv-mahsubu-guncel-degil",
''')
s=d(s,'''KD_TERS = {}
''','''# Bilgi satırı (Durum'u değiştirmez): kâhin kodu (':' öncesi) → program kodu
BILGI = {"KDV_MAHSUBU_YAPILMAMIS": "biten-ay-mahsupsuz"}
KD_TERS = {}
''')
s=d(s,'''        kb = {str(x): True for x in k.get("bilgi") or []}''','''        kb = {BILGI.get(_kd_kanon(str(x)), str(x)): True for x in k.get("bilgi") or []}''')
yaz("mali_karsilastir.py",s)
# --- kapanan üç program bulgusu elle sınıf listesinden çıkar
m=ac("siniflama.json"); once=m
for kod in ("P-C6ON-S47-ONAY-BEKLIYOR","P-C6ON-KG3-SINIFLANDIRILMAMIS-TAHSILAT","P-C6ON-S4-KDV-GUNCEL-DEGIL"):
    sat=[x for x in m.split("\n") if f'"kod": "{kod}"' in x]; assert len(sat)==1 and sat[0].strip().startswith("{") and sat[0].rstrip().endswith("},"),(kod,len(sat),sat[0][-20:] if sat else "")
    m=m.replace(sat[0]+"\n","")
json.loads(m); yaz("siniflama.json",m)
print("tamam")
