# Muhasebe sürücüsü BAKIM 10 (a): 2.5.3'ten beri kalan farkların sürücü kısmı. Kullanım: python3 -I muh-surucu-10a.py <sürücü ağacı>
import sys
K = sys.argv[1] + "/test/bagimsiz/muhasebe-surucu/"
def degis(ad, ciftler):
    t = open(K + ad, encoding="utf-8").read()
    for eski, yeni in ciftler:
        assert t.count(eski) == 1, (ad, t.count(eski), eski[:120])
        t = t.replace(eski, yeni)
    open(K + ad, "w", encoding="utf-8").write(t)

degis("program.mjs", [
    # (1) banka / kart / kredi / POS tanımı kilitli güne açılmaz
    ("""async function bankaAc(b, acilis = null) {
  if (ids.banka[b]) return ids.banka[b];
  const tutar = acilis ? acilis.tutar : 0;
  const tarih = acilis ? acilis.tarih : ilkTarih;
""", """// SÜRÜCÜ BAKIMI 10 (s209k): tanım Dönem Kilidi'nden sonra gerekiyorsa açılış günü kilidin ertesi günüdür (kullanıcı kilitli güne hesap açamaz: 409 period-locked). Önceki sürücü hesabı
// ilk olay gününe açmayı deniyor, ret alıyor, tahsilat hesapsız bankaya (102.00) düşüyordu.
const tanimGunu = () => (program.kilit && ilkTarih <= program.kilit ? ertesiGun(program.kilit) : ilkTarih);
async function bankaAc(b, acilis = null) {
  if (ids.banka[b]) return ids.banka[b];
  const tutar = acilis ? acilis.tutar : 0;
  const tarih = acilis ? acilis.tarih : tanimGunu();
"""),
    ("""  if (ids.kart[k]) return ids.kart[k];
  const tarih = acilis ? acilis.tarih : ilkTarih;
""", """  if (ids.kart[k]) return ids.kart[k];
  const tarih = acilis ? acilis.tarih : tanimGunu();
"""),
    ("""  if (ids.kredi[k]) return ids.kredi[k];
  const tarih = acilis ? acilis.tarih : ilkTarih;
""", """  if (ids.kredi[k]) return ids.kredi[k];
  const tarih = acilis ? acilis.tarih : tanimGunu();
"""),
    # (2) aynı gün iki ayrı valör / oran: ikinci POS tanımı
    ("""const posDurum = {};
async function posAc(p) {
  if (ids.pos[p]) return ids.pos[p];
  const b = s.poslar?.[p]?.banka || "B1";
""", """// SÜRÜCÜ BAKIMI 10 (s195a / s195b): programda bir POS'un aynı günkü oranı ve valör günü tektir (pos-rate-exists). Kâhinin aynı POS'ta aynı güne verdiği ikinci oran / valör İKİNCİ bir POS
// tanımıyla kurulur ("POS1#2", aynı banka); iki tanımın 108 alt hesabı kâhinin tek anahtarında (108.POS1) toplanır.
const posDurum = {};
const posAdi = p => p.split("#")[0];
async function posAc(p) {
  if (ids.pos[p]) return ids.pos[p];
  const tanim = s.poslar?.[posAdi(p)];
  const b = tanim?.banka || "B1";
"""),
    ("""  const body = { name: s.poslar?.[p]?.ad || p, bankAccountId: bankaId, providerKind""", """  const body = { name: `${tanim?.ad || posAdi(p)}${p.includes("#") ? ` ${p.split("#")[1]}` : ""}`, bankAccountId: bankaId, providerKind"""),
    ("""async function posOraniAyarla(o) {
  const p = o.pos || "POS1";
  const posId = await posAc(p);
  const d = posDurum[p];
""", """async function posOraniAyarla(o, p = o.pos || "POS1") {
  const posId = await posAc(p);
  const d = posDurum[p];
"""),
    ("""    if (d.gun === o.tarih) return { posId, uyari: `aynı gün (${o.tarih}) ikinci oran yazılamaz: ${d.ppm} ppm / ${d.valor} gün kaldı (kâhin ${ppm} ppm / ${valorGun} gün)` };
""", """    if (d.gun === o.tarih) return posOraniAyarla(o, `${posAdi(p)}#${Number(p.split("#")[1] || 1) + 1}`);
"""),
    ("""    for (const [k, id] of Object.entries(ids.pos)) if (id === t.id && sub) altHesap[sub] = `108.${k}`;
""", """    for (const [k, id] of Object.entries(ids.pos)) if (id === t.id && sub) altHesap[sub] = `108.${posAdi(k)}`;
"""),
    # (3) kalemsiz iadenin KDV dahil bölmesi
    ("""const fiyat = k => (Number.isInteger(k) ? tl(k) : String(Math.round(k * 100) / 10000).replace(".", ","));
""", """const fiyat = k => (Number.isInteger(k) ? tl(k) : String(Math.round(k * 100) / 10000).replace(".", ","));
// SÜRÜCÜ BAKIMI 10 (s207, KB2-4 = A "matrah önce yuvarlanır, KDV = toplam − matrah"): programda KDV dahil tutarı bölen yol "Fiyatlar KDV Dahil" belgesidir; iade asıl faturanın ayarını alır
// (test/p2b-kalemsiz-iade-bolme-253). Kalemsiz iadesinin KDV'si matrahtan değil toplamdan geliyorsa (833,33 + 166,66; matrahtan 166,67 olurdu) asıl satış faturası KDV dahil girilir.
const toplamdanKdv = (M, K, oran) => oran > 0 && Math.round((M * oran) / 100) !== K && Math.round(((M + K) * 100) / (100 + oran)) === M;
const kdvDahilFatura = (o, oran) => o.tur === "satis_faturasi" && !(o.kalemler || []).length && !o.T && s.olaylar.some(x => x.tur === "satis_iade_faturasi" && x.asil_fatura === o.id && !(x.kalemler || []).length && toplamdanKdv(x.M, x.K || 0, oran));
"""),
    ("""  const lines = [];
  if (kalemler.length && mal) {
    const toplamMiktar""", """  const lines = [];
  const dahil = !iki && kdvDahilFatura(o, k.oran);
  if (kalemler.length && mal) {
    const toplamMiktar"""),
    ("""      lines.push({ name: kind === "sale" || kind === "smm" ? "Hizmet" : "Gider", qty: x.M, unitPrice: "0,01", ...satir,""", """      lines.push({ name: kind === "sale" || kind === "smm" ? "Hizmet" : "Gider", qty: x.M + (dahil ? K : 0), unitPrice: "0,01", ...satir,"""),
    ("""    ...(stopaj ? { stoppageRate: stopaj } : {}),
    force: true,
  };
  return { body };
""", """    ...(stopaj ? { stoppageRate: stopaj } : {}),
    ...(dahil ? { pricesIncludeVat: true } : {}),
    force: true,
  };
  return { body };
"""),
    ("""    lines = [];
    let kalan = v.M;
    // Birim fiyat kuruş""", """    lines = [];
    // SÜRÜCÜ BAKIMI 10: asıl fatura "Fiyatlar KDV Dahil" ise satırın birim fiyatı KDV dahildir → iade edilecek tutar da KDV dahil.
    let kalan = v.M + (kart?.data?.pricesIncludeVat ? v.K || 0 : 0);
    // Birim fiyat kuruş"""),
])

degis("karsilastir.py", [
    ("""# ------------------------------------------------------------------------------------------------ 4. kâhinin red kararları (tam, devirsiz)
tam = Izli(S, DAL)
""", """# SÜRÜCÜ BAKIMI 10 — POS İADESİNİN İADE VALÖRÜ (plan docs/BANKA-MODULU-PLAN.md §4.6, "Valörden sonra", AYNEN: "İade satırı A 108.01 3.000. `refund` kalemi iade valörüne yazılır; o gün B 108.01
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
"""),
    ("""ozet["ara_susma"] = len(ARA_SUSMA)
""", """ozet["ara_susma"] = len(ARA_SUSMA)
ozet["adim_iade_valoru"] = IADE_VALORU   # SÜRÜCÜ BAKIMI 10: iade valöründe birebir kapanan POS iadesi adımları
"""),
])

# Elle sınıflar: iade valörü artık doğrulanıyor
import json
p = K + "siniflama.json"
d = json.load(open(p, encoding="utf-8"))
once = len(d["kurallar"])
kalkan = [k["kod"] for k in d["kurallar"] if k["kod"].startswith("OLC-POS-IADE-ADIM/") or k["kod"] == "OLC-R7-SAAT-K-SONRASI/ADIM-POS-IADESI"]
d["kurallar"] = [k for k in d["kurallar"] if k["kod"] not in kalkan]
bas = [f'  {json.dumps(k, ensure_ascii=False)}: {json.dumps(v, ensure_ascii=False)}' for k, v in d.items() if k != "kurallar"]
sat = ",\n".join("  " + json.dumps(k, ensure_ascii=False) for k in d["kurallar"])
open(p, "w", encoding="utf-8").write("{\n" + ",\n".join(bas) + ',\n  "kurallar": [\n' + sat + "\n ]\n}\n")
print("elle sınıf", once, "→", len(d["kurallar"]), kalkan)
