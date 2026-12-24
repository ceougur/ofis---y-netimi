# Muhasebe sürücüsü BAKIM 10 (b): devir GERÇEKTEN uygulanır, senaryo yeni yıl dosyasında sürer. Kullanım: python3 -I muh-surucu-10b.py <sürücü ağacı>
import sys
K = sys.argv[1] + "/test/bagimsiz/muhasebe-surucu/"
def degis(ad, ciftler):
    t = open(K + ad, encoding="utf-8").read()
    for eski, yeni in ciftler:
        assert t.count(eski) == 1, (ad, t.count(eski), eski[:140])
        t = t.replace(eski, yeni)
    open(K + ad, "w", encoding="utf-8").write(t)

degis("program.mjs", [
    ("""const sunucuAc = () => startTestServer({
""", """const sunucuAc = (gun = ilkTarih) => startTestServer({
"""),
    ("""  backupDir: path.join(VERI, "backups"),
  now: { time: ilkTarih, fixed: true },
  env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" },
""", """  backupDir: path.join(VERI, "backups"),
  now: { time: gun, fixed: true },
  env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" },
"""),
    ("""async function api(method, url, body, etiket = "") {
  const t0 = performance.now();
""", """// SÜRÜCÜ BAKIMI 10 (b): arşiv dosyası raporu (kâhin `dosya: "arsiv"` / "arsiv:<i>") programın salt okunur arşiv örneğinden okunur (?hofArchive=<yıl>).
let arsivYili = "";
async function api(method, url, body, etiket = "") {
  if (arsivYili && method === "GET" && !url.includes("hofArchive=")) url += `${url.includes("?") ? "&" : "?"}hofArchive=${arsivYili}`;
  const t0 = performance.now();
"""),
    ("""    if (j.data?.state === "done") return { ok: true, status: 200, stale: Boolean(j.data.stale), sonuc: j.data.result };
""", """    if (j.data?.state === "done") return { ok: true, status: 200, id, stale: Boolean(j.data.stale), sonuc: j.data.result };
"""),
    ("""  program.devirKapanis = { no: program.olayNo, ad: v.ad || "" };
  return { durum: "devir", status: 200, devir: v.ad, not: "ön izleme kabul (DURDURUR yok); program devri UYGULAMIYOR — senaryo burada kapanır (sonraki olaylar bekleyen)" };
}
""", """  return devirUygula(v, ana);
}
// SÜRÜCÜ BAKIMI 10 (b) — DEVİR GERÇEKTEN UYGULANIR (2.5.5; önceki sürücü 2.5.1'de, program devri henüz uygulamazken yazılmıştı: devirden sonraki bütün olaylar "bekleyen" kalıyordu).
// Yol yöneticinin Yıl Sonu Devri düğmesininki: ön izleme → POST /api/admin/devir/uygula → iş biter → şirket 001'in takası program yeniden başlarken olur → aynı klasörle yeniden açılır.
// Yeni yıl dosyası canlı şirkettir (aynı kimlikler); K'ye kadarki faturalar arşivdedir: iadede `arsiv:<yıl>:<fatura>` başvurusu, bağda ekranın listesindeki devir kalemi kullanılır.
// Devri Yenile / Devri Geri Al bu sürücüde henüz yok: o olaydan sonrası yine "bekleyen".
const arsivFatura = {}; // kâhin fatura kimliği → { yil, id }
const FATURA_OLAYI = /^(satis_faturasi|alis_faturasi|satis_iade_faturasi|alis_iade_faturasi|esmm|gelen_smm)$/;
async function devirUygula(v, secenek) {
  const red = (status, kod, ileti) => ({ durum: "red", status, kod, ileti: String(ileti || "").slice(0, 400), devir: v.ad, not: "ön izleme kabul etti, UYGULAMA reddetti" });
  const p = await onizleme(v.K, secenek);
  if (!p.ok) return red(p.status, p.kod, p.ileti);
  const r = await api("POST", "/api/admin/devir/uygula", { company: ONIZLEME_SIRKET, cutoff: v.K, option: SECENEK[secenek] || secenek, previewId: p.id }, "devir:uygula");
  if (!r.ok) return red(r.status, r.kod || "devir-uygula-red", r.ileti);
  let is = null;
  for (let i = 0; i < 4000; i += 1) {
    const j = await api("GET", `/api/admin/devir/uygula/${encodeURIComponent(r.data.id)}`, undefined, "devir:uygula-durum");
    if (j.data?.state !== "running") {
      is = j.data;
      break;
    }
    await new Promise(res => setTimeout(res, 30));
  }
  if (is?.state !== "done") return red(500, (is?.nedenler || []).map(x => x.kod).join(",") || "devir-uygula-durdu", (is?.nedenler || []).map(x => `${x.baslik || ""}: ${x.metin || x.ileti || ""}`).join(" | ") || JSON.stringify(is || {}).slice(0, 300));
  await server.app.close();
  server = await sunucuAc(program.saat);
  client = server.client();
  if ((await client.login("admin", ADMIN_PASSWORD)).status !== 200) throw new Error("devirden sonra giriş olmadı");
  saat(program.saat);
  if (WA.bagli) WA.bagli = false; // bağlantı yeni yıl dosyasında yeniden denetlenir
  const yil = v.K.slice(0, 4);
  for (const x of s.olaylar.slice(0, program.olayNo - 1)) {
    if (!FATURA_OLAYI.test(x.tur) || !x.id || !ids.olay[x.id] || arsivFatura[x.id]) continue;
    if ((await api("GET", `/api/workspace/invoices/${encodeURIComponent(ids.olay[x.id])}`, undefined, "devir:fatura")).status === 404) arsivFatura[x.id] = { yil, id: ids.olay[x.id] };
  }
  (program.yeni_yil ||= []).push({ no: program.olayNo, ad: v.ad || "", K: v.K, yil, saat: program.saat, uyarilar: (is.uyarilar || []).map(x => x.kod || x.baslik || "").slice(0, 10) });
  sonOkunan.deger = null; // devrin kendi farkı adım adım karşılaştırılmaz (yeni yıl dosyası); raporlar ve son durum kâhinin yeni yıl dosyasıyla karşılaştırılır
  return { durum: "devir", status: 200, devir: v.ad, not: "devir uygulandı; senaryo yeni yıl dosyasında sürer" };
}
/** Kapatılacak Fatura: canlı faturanın kimliği; arşivdeki faturada ekranın listesindeki devir kalemi (yoksa null). */
async function bagKimligi(fatura, cari, yon) {
  const a = arsivFatura[fatura];
  if (!a) return ids.olay[fatura] || "";
  const r = await api("GET", `/api/workspace/invoices?tab=all&status=issued&pay=open&side=${yon}&account=${encodeURIComponent(ids.cari[cari])}&limit=200`, undefined, "devir:kalemler");
  return (r.data?.devirKalemleri || []).find(x => String(x.id).endsWith(`kalem-inv:${a.id}`) && Number(x.remaining) > 0.004)?.id || null;
}
const asilKimligi = fatura => (arsivFatura[fatura] ? `arsiv:${arsivFatura[fatura].yil}:${arsivFatura[fatura].id}` : ids.olay[fatura]);
"""),
    # iade: arşivdeki asıl fatura
    ("""  const kart = asil ? await api("GET", `/api/workspace/invoices/${asil}`) : null;
""", """  const kart = asil ? await api("GET", `/api/workspace/invoices/${encodeURIComponent(asil)}`) : null;
"""),
    ("""      const asil = ids.olay[v.asil_fatura];
      const is_ = await iadeSatirlari(v, asil);
""", """      const asil = asilKimligi(v.asil_fatura);
      const is_ = await iadeSatirlari(v, asil);
"""),
    # tahsilat / ödeme: arşivdeki faturaya bağ
    ("""      const fatura = v.fatura && ids.olay[v.fatura] ? { invoiceId: ids.olay[v.fatura] } : {};
      // SÜRÜCÜ BAKIMI 9: evrak""", """      const bag = v.fatura && ids.olay[v.fatura] ? await bagKimligi(v.fatura, v.cari, giris ? "sale" : "purchase") : "";
      if (bag === null) return { durum: "red", status: "ekran", kod: "devir-kalem-yok", ileti: `${v.fatura} "Kapatılacak Fatura" listesinde yok (devredilmiş ve kapanmış; istek gönderilmedi)`, yol: "ekran ön koşulu" };
      const fatura = bag ? { invoiceId: bag } : {};
      // SÜRÜCÜ BAKIMI 9: evrak"""),
    # mahsup: canlı fatura ↔ devir kalemi (ekranın Mahsup Et listesindeki satır)
    ("""      const a = ids.olay[v.fatura1];
      const b = ids.olay[v.fatura2];
      if (!a || !b) return apiYok("mahsup edilecek fatura programda yok");
""", """      const a = ids.olay[v.fatura1];
      const b = ids.olay[v.fatura2];
      if (!a || !b) return apiYok("mahsup edilecek fatura programda yok");
      if (arsivFatura[v.fatura1] || arsivFatura[v.fatura2]) {
        const [canli, eski] = arsivFatura[v.fatura1] ? [v.fatura2, v.fatura1] : [v.fatura1, v.fatura2];
        if (arsivFatura[canli]) return apiYok("iki fatura da arşivde: Mahsup Et canlı faturadan açılır");
        const liste = await api("GET", `/api/workspace/invoices/${ids.olay[canli]}/offsets`, undefined, "devir:mahsup-listesi");
        const satir = (liste.data?.entries || []).find(x => String(x.id).endsWith(`kalem-inv:${arsivFatura[eski].id}`));
        if (!satir) return { durum: "red", status: "ekran", kod: "offset-counter-missing", ileti: `${eski} Mahsup Et listesinde yok (devredilmiş ve kapanmış; istek gönderilmedi)`, yol: "ekran ön koşulu" };
        const r = await api("POST", `/api/workspace/invoices/${ids.olay[canli]}/offsets`, { counterType: "entry", counterId: satir.id, amount: tl(v.tutar), date: v.tarih });
        if (r.ok && o.id && r.data?.offsetId) mahsupKimligi[o.id] = { fatura: ids.olay[canli], offsetId: r.data.offsetId };
        return sonuc(o, r, { yol: "Mahsup Et (devir kalemiyle)" });
      }
"""),
    # Devri Yenile / Geri Al devirden sonra: bekleyen
    ("""    if (o.tur === "rapor") {
      const gun = o.tarih || o.son || program.saat;
      const enBuyukGun = program.saat;
""", """    if (program.yeni_yil && (o.tur === "devri_yenile" || o.tur === "devri_geri_al")) {
      program.devirKapanis = { no, ad: program.yeni_yil.at(-1).ad };
      olaylar.push({ ...kayit, durum: "bekleyen", devir: program.devirKapanis.ad, neden: `${o.tur}: sürücü henüz uygulamıyor (sonraki olaylar bekleyen)` });
      continue;
    }
    if (o.tur === "rapor") {
      const arsiv = program.yeni_yil && /^arsiv/.test(o.dosya || "") ? program.yeni_yil.at(o.dosya.includes(":") ? Number(o.dosya.split(":")[1]) : -1) : null;
      if (arsiv) {
        arsivYili = arsiv.yil;
        try {
          program.raporlar[o.ad] = { no, ...(await raporOku(o)), dosya: o.dosya };
        } finally {
          arsivYili = "";
        }
        kayit.durum = "rapor";
        olaylar.push(kayit);
        continue;
      }
      const gun = o.tarih || o.son || program.saat;
      const enBuyukGun = program.saat;
"""),
])
t = open(K + "program.mjs", encoding="utf-8").read()
t = t.replace("neden: `devirden sonra (olay ${program.devirKapanis.no} '${program.devirKapanis.ad}'): program devri uygulamıyor — D4` });", "neden: `olay ${program.devirKapanis.no}'den sonra ('${program.devirKapanis.ad}'): Devri Yenile / Devri Geri Al sürücüde yok` });")
# adım okumaları: devirden sonra taban yeniden kurulur (fark null)
eski = "    if (ADIM && (r.durum === \"yapildi\" || r.durum === \"red\" || r.durum === \"faturada\")) {\n"
assert t.count(eski) == 1
t = t.replace(eski, "    if (ADIM && r.durum === \"devir\" && program.yeni_yil?.at(-1)?.no === no) sonOkunan.deger = await durum(`devir:${no}`);\n" + eski)
open(K + "program.mjs", "w", encoding="utf-8").write(t)

degis("karsilastir.py", [
    ("""ufuk = P.get("ilk_tarih")
for x in P["olaylar"]:
    no = x["no"]
    if x["tur"] == "gun":
""", """# SÜRÜCÜ BAKIMI 10 (b) — YENİ YIL DOSYASI: program devri uyguladıysa (P["yeni_yil"]) devirden SONRAKİ adımlar Izli'yle (devirsiz eşdeğer) karşılaştırılmaz; raporlar, redler ve son durum kâhinin
# KENDİ tam koşusundan (devir uygulanmış, yeni yıl / arşiv dosyaları) okunur. Programa uygulanmayan olaylar o koşudan da çıkarılır (KAHIN_TAM).
YENI_YIL = P.get("yeni_yil") or []
DEVIR_NO = min((int(y["no"]) for y in YENI_YIL), default=None)
devir_sonrasi = []   # devirden sonraki rapor olayları


def kahin_tam():
    import copy
    uygulandi = {"yapildi", "faturada", "onceden", "rapor", "devir", "red"}
    cikar = {i for i in range(1, len(S["olaylar"]) + 1) if (padim.get(str(i)) or {}).get("durum") not in uygulandi and str(i) in padim}
    s2 = copy.deepcopy(S)
    sira = [i for i in range(1, len(S["olaylar"]) + 1) if i not in cikar]
    s2["olaylar"] = [s2["olaylar"][i - 1] for i in sira]
    try:
        m = M.Model(s2, DAL)
        r = m.kos()
    except Exception as e:  # noqa: BLE001 — kâhin kısaltılmış senaryoyu koşamıyor → devirden sonrası ÖLÇÜLEMEDİ (nedeni yazılır)
        return {"hata": f"{type(e).__name__}: {str(e)[:300]}", "cikar": sorted(cikar)}
    return {"m": m, "raporlar": json.loads(json.dumps(r["raporlar"])), "redler": {sira[int(x["olay"]) - 1]: x for x in r["redler"] if x.get("olay")}, "cikar": sorted(cikar)}


ufuk = P.get("ilk_tarih")
KAHIN_TAM = kahin_tam() if YENI_YIL else None
for x in P["olaylar"]:
    no = x["no"]
    if DEVIR_NO and int(str(no).rstrip("g")) > DEVIR_NO:
        if x.get("durum") == "rapor":
            devir_sonrasi.append(x)
        continue
    if x["tur"] == "gun":
"""),
    ("""for r_ in OZ.get("kahin_redler") or []:
    if r_.get("tur") == "devir" and r_.get("olay"):
""", """if DEVIR_NO:   # SÜRÜCÜ BAKIMI 10 (b): devirden sonraki kâhin redleri tam koşudan (yeni yıl dosyasının kuralları: arşiv, taşınan kalem, zincir)
    for i in [i for i in kred if i > DEVIR_NO]:
        del kred[i]
    for i in [i for i in bred if i > DEVIR_NO]:
        del bred[i]
    kred.update({i: {"kod": x["kod"], "neden": x.get("neden", "")} for i, x in (KAHIN_TAM.get("redler") or {}).items() if i > DEVIR_NO})
for r_ in OZ.get("kahin_redler") or []:
    if r_.get("tur") == "devir" and r_.get("olay"):
"""),
    ("""# SÜRÜCÜ BAKIMI 6: devir ön izlemesi ↔ kâhinin devir raporu (her devir × iki seçenek)
""", """# SÜRÜCÜ BAKIMI 10 (b): devirden SONRAKİ raporlar — programın yeni yıl / arşiv dosyası ↔ kâhinin tam koşusundaki aynı adlı rapor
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
        if o["rapor"] in ("bilanco", "gelir_tablosu", "degerleme") and isinstance(r.get("mali"), dict):
            out["satirlar"] = out["satirlar"] + mali_satirlar(o, r, ad, out["satirlar"])
        if not out["satirlar"]:
            out["satirlar"] = [{"alan": o["rapor"], "anahtar": "-", "sinif": "U", "kimlik": ["GÖRÜNÜM-YOK (yeni yıl: programda okunacak uç ya da eşleme yok)"], "program": "—", "kahin": "—"}]
    out["ozet"] = {s: sum(1 for x in out["satirlar"] if (x["sinif"] == s if s in ("AYNI", "U", "SINIFLANMADI", "OLCULEMEDI", "SUSMA") else s in x["sinif"].split("/"))) for s in ("AYNI", "U", "P", "K", "R", "SINIFLANMADI", "OLCULEMEDI", "SUSMA")}
    raporlar[ad] = out

# SÜRÜCÜ BAKIMI 6: devir ön izlemesi ↔ kâhinin devir raporu (her devir × iki seçenek)
"""),
    ("""son = karsilastir_gorunum(prog_gorunum(P.get("son")) or {}, gorunumler(kb), gorunumler(bb), et, "son", acik_toplam=aciklanan_toplam(aciklanan))
""", """if YENI_YIL and KAHIN_TAM.get("m"):   # SÜRÜCÜ BAKIMI 10 (b): son durum = yeni yıl dosyası
    kb, _ = bakiye_hesapla(KAHIN_TAM["m"].canli.maddeler(), KAHIN_TAM["m"].canli.kaynaklar, son_ufuk)
    son = karsilastir_gorunum(prog_gorunum(P.get("son")) or {}, gorunumler(kb), gorunumler(kb), {}, "son")
else:
    son = karsilastir_gorunum(prog_gorunum(P.get("son")) or {}, gorunumler(kb), gorunumler(bb), et, "son", acik_toplam=aciklanan_toplam(aciklanan))
"""),
])
