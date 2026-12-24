# Muhasebe sürücüsü BAKIM 10 (c): devirden sonraki eşlemeler (ilk gerçek devir koşusunun sürücü farkları). Kullanım: python3 -I muh-surucu-10c.py <sürücü ağacı>
import sys
K = sys.argv[1] + "/test/bagimsiz/muhasebe-surucu/"
def degis(ad, ciftler):
    t = open(K + ad, encoding="utf-8").read()
    for eski, yeni in ciftler:
        assert t.count(eski) == 1, (ad, t.count(eski), eski[:140])
        t = t.replace(eski, yeni)
    open(K + ad, "w", encoding="utf-8").write(t)

degis("program.mjs", [
    # defter türü devirden önce yazılır (arşiv dosyası da taşısın)
    ("""  const mali = async yol => {
    // Senaryonun `defter_turu`'su""", """  const mali = async yol => {
    await defterTuruYaz();
    const r = await api("GET", `/api/workspace/financial-statements/${yol}`, undefined, `rapor:mali-${o.rapor}`);
    return r.ok ? r.data : { hata: r.status, kod: r.kod, ileti: r.ileti };
  };
  if (o.rapor === "gelir_tablosu") out.mali = await mali(`income-statement?${new URLSearchParams({ from: bas, to: son }).toString()}`);
  if (o.rapor === "bilanco") out.mali = await mali(`balance-sheet?${new URLSearchParams({ date: son }).toString()}`);
  if (o.rapor === "degerleme") out.mali = await mali(`stock-valuation?${new URLSearchParams({ date: son }).toString()}`);
/*ESKI
    // Senaryonun `defter_turu`'su"""),
    ("""  if (o.rapor === "degerleme") out.mali = await mali(`stock-valuation?${new URLSearchParams({ date: son }).toString()}`);
  if (out.mali) program.urun_kimlik""", """  if (o.rapor === "degerleme") out.mali = await mali(`stock-valuation?${new URLSearchParams({ date: son }).toString()}`);
ESKI*/
  if (out.mali) program.urun_kimlik"""),
    ("""async function raporOku(o) {
""", """// Senaryonun `defter_turu`'su (kâhin dili) ↔ programın Defter Türü (Fatura Ayarları › Firma Bilgisi; lib/book-type.mjs — yalnız mali tabloların Bilgi Amaçlı / serbest meslek dipnotunu
// değiştirir). İlk mali tablo okumasından ÖNCE bir kez (eski sürüm aşamasında bu ayar yok); SÜRÜCÜ BAKIMI 10: devir olan senaryoda devirden de önce — ayar arşivlenen yılın dosyasına da yazılsın
// (kullanıcı Defter Türü'nü firma bilgisiyle baştan girer). Sonuç `defter_turu` alanında.
async function defterTuruYaz() {
  if (program.defter_turu || !s.defter_turu) return;
  const kod = { bilanco: "balance", serbest_meslek: "professional", isletme: "operating" }[s.defter_turu] || null;
  const r = kod ? await api("PUT", "/api/workspace/invoices/settings", { bookType: kod }, "kurulum:defter-turu") : null;
  program.defter_turu = { senaryo: s.defter_turu, kod, status: r ? r.status : null, ...(r && !r.ok ? { ileti: r.ileti } : {}) };
}
async function raporOku(o) {
"""),
    ("""  const red = (status, kod, ileti) => ({ durum: "red", status, kod, ileti: String(ileti || "").slice(0, 400), devir: v.ad, not: "ön izleme kabul etti, UYGULAMA reddetti" });
""", """  const red = (status, kod, ileti) => ({ durum: "red", status, kod, ileti: String(ileti || "").slice(0, 400), devir: v.ad, not: "ön izleme kabul etti, UYGULAMA reddetti" });
  if (s.olaylar.some(x => ["gelir_tablosu", "bilanco", "degerleme"].includes(x.rapor))) await defterTuruYaz();
"""),
    # Karşılığını Yaz: devredilmiş yılın ödemesi ekranın listesinde yok
    ("""      const evrakli = v.odemeler.filter(x => !ids.olay[x] || EVRAK_YOLU.has(s.olaylar.find(y => y.id === x)?.yol));
""", """      const K_ = program.yeni_yil?.at(-1)?.K || "";
      const eskiYil = v.odemeler.filter(x => K_ && (s.olaylar.find(y => y.id === x)?.tarih || "9999") <= K_ && !(goAdaylari.items || []).some(y => y.entryId === ids.olay[x]));
      const evrakli = v.odemeler.filter(x => eskiYil.includes(x) || !ids.olay[x] || EVRAK_YOLU.has(s.olaylar.find(y => y.id === x)?.yol));
      // SÜRÜCÜ BAKIMI 10 (S-PG-9 = B): devredilmiş yılın ödemesi ekranın listesinde yoktur; geriye ödeme kalmıyorsa istek gönderilmez (düğme pasif).
      if (evrakli.length === v.odemeler.length && eskiYil.length) {
        (program.karsilik ||= {})[v.ad] = { yazilan: [], yazilamayan: evrakli.map(x => ({ odeme: x, kod: eskiYil.includes(x) ? "DEVIR_ONCESI" : "CEK_SENET" })).sort((a, b) => (a.odeme < b.odeme ? -1 : 1)) };
        return { durum: "yapildi", status: 0, yol: "Karşılığı Yazılmamış Ödemeler listesinde yok (istek gönderilmedi)" };
      }
"""),
    ("""...evrakli.map(x => ({ odeme: x, kod: "CEK_SENET" }))].sort(""", """...evrakli.map(x => ({ odeme: x, kod: eskiYil.includes(x) ? "DEVIR_ONCESI" : "CEK_SENET" }))].sort("""),
])
# eski gövdeyi (yorum bloğu) kaldır
t = open(K + "program.mjs", encoding="utf-8").read()
a = t.index("/*ESKI\n"); b = t.index("ESKI*/\n") + len("ESKI*/\n")
t = t[:a] + t[b:]
open(K + "program.mjs", "w", encoding="utf-8").write(t)

degis("mali_karsilastir.py", [
    ("""                    else:
                        key = _ana(h.get("hesap") or "") or ("?" + str(h.get("hesap")))
""", """                    elif h.get("yil") and str(h.get("ad") or "").startswith("Önceki Yıl"):
                        key = "OY:" + str(h["ad"])   # SÜRÜCÜ BAKIMI 10: yeni yıl dosyasında dağıtılmamış geçen yıl kârı / zararı — iki tarafın satır ADI aynı (590 / 591'in yılı)
                    else:
                        key = _ana(h.get("hesap") or "") or ("?" + str(h.get("hesap")))
"""),
])
